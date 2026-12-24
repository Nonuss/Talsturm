// Fahrer und Rad aus Blender (public/models/rider.glb, tools/blender_rider.py). Lage kommt wie bisher aus DebugBike
// (Kippen um die Aufstandslinie); dessen Grundkörper bleiben Ersatz, bis das Modell geladen ist.
// Teile folgen der Physik: Federweg vorn entlang der Gabel, Hinterbau um den Drehpunkt, Räder, Lenker, Kurbel.
// Der Fahrer wird über Knochen gestellt (pose.js); beim Sturz löst er sich als Puppe vom Rad.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fabricPatch, loadFabric } from '../render/fabric.js';
import { DebugBike } from './debugbike.js';
import { BikeModels, FORM_TEILE, GLEICH } from './bikemodel.js';
import { trikotBild, helmNetz, armNetz, helmMuster, helmWerte } from './kleidbild.js';
import { restFromNodes, solveRide, solveRag, bodyPose, Crank, Ragdoll, ragJoints, BONES, qinv, qmul } from './pose.js';

// Ego-Sicht (seit v29 über die Knochen): vom Fahrer bleiben nur Schultern, Arme und Hände im Bild, wie man sie selbst sieht. Rumpf,
// Beine, Hals und Helm fallen weg, dazu alles in einer Kugel um die Kamera (Schulterenden). Nur im Bild: der Schatten
// zeichnet mit eigenem Material und bleibt ganz. w = 0 schaltet ab.
const EGO_CLIP = { value: new THREE.Vector4(0, 0, 0, 0) }, EGO_ARM = { value: new Array(BONES.length).fill(0) };
function egoClip(sh) {
  sh.uniforms.uEgo = EGO_CLIP; sh.uniforms.uArm = EGO_ARM;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vEgoW;\nvarying float vArm;\nuniform float uArm[${BONES.length}];`)
    .replace('#include <project_vertex>', `#include <project_vertex>
vEgoW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vArm = skinWeight.x * uArm[int(skinIndex.x)] + skinWeight.y * uArm[int(skinIndex.y)] + skinWeight.z * uArm[int(skinIndex.z)] + skinWeight.w * uArm[int(skinIndex.w)];`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vEgoW;\nvarying float vArm;\nuniform vec4 uEgo;')
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uEgo.w > 0.0 && (vArm < 0.5 || distance(vEgoW, uEgo.xyz) < uEgo.w)) discard;');
}

/** Material mit Rauheit und Metall je Eckpunkt (_rm: 0 Stoff, 0.1 Gummi, 0.45 Kunststoff, 0.7 Lack, 1 Metall);
 *  clip: Ego-Schnitt (nur für den Fahrer) */
function riderMaterial(clip = false, helm = null) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _rm;\nvarying float vRm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = _rm;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRm;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.92, 0.32, smoothstep(0.0, 1.0, vRm));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = smoothstep(0.55, 1.0, vRm) * 0.6;');
    if (clip) egoClip(sh);
    if (helm) helmMuster(sh, helm);
  };
  m.customProgramCacheKey = () => (clip ? 'talsturm-rider-ego' : 'talsturm-rider') + (helm ? '-helm' : '');
  return m;
}

/** Reifen: dunkles Gummi, auf der Lauffläche und den Stollen fleckig Staub, Flanken sauberer (Rauheit nach Staub).
 *  c: Mitte, r: Außenradius, w: halbe Breite des Reifens im Modellraum, staub: 0 frisch aus dem Laden */
function tireMaterial(c, r, w, staub = 1) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  const uni = { uTC: { value: c }, uTR: { value: r }, uTW: { value: w }, uTS: { value: staub } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTP;
uniform vec3 uTC; uniform float uTR; uniform float uTW; uniform float uTS;
float tHash(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.71))) * 43758.55); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 tq = vTP - uTC;
float tRel = uTR - length(tq.yz);
float tTread = 1.0 - smoothstep(0.01, 0.04, tRel);
float tN = 0.55 * tHash(vTP * 160.0) + 0.45 * tHash(vTP * 37.0);
float tDust = clamp((tTread * 0.26 + (1.0 - smoothstep(0.02, 0.07, tRel)) * 0.1) * (0.35 + tN), 0.0, 0.6) * uTS;
diffuseColor.rgb = mix(vec3(0.02, 0.0195, 0.019), vec3(0.3, 0.235, 0.17), tDust);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.68, 0.97, tDust);');
  };
  m.customProgramCacheKey = () => 'talsturm-tire';
  return m;
}

/** Körper mit Kleidung aus Bildern (v28, tools/blender_koerper.py): Trikot, Hose, Schuhe und Haut in einem Bild */
function bodyMaterial(map, clip = true) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.84, metalness: 0 });
  m.onBeforeCompile = (sh) => { fabricPatch(sh, 'position.y > 0.08 && uv.x < 0.75 ? 0.66 : 1.0'); if (clip) egoClip(sh); };
  m.customProgramCacheKey = () => (clip ? 'talsturm-koerper' : 'talsturm-koerper-laden');
  return m;
}

const helmU = () => ({ uMuster: { value: 0 }, uFleck: { value: new THREE.Color() }, uMitte: { value: new THREE.Vector3() } });
export const helmAn = (U, w) => { for (const k in w) U[k].value = w[k]; };
const V = (a) => new THREE.Vector3().fromArray(a);

/** Abwurf je Sturzart: über den Lenker mit Salto nach vorn, nach hinten vom Rad, seitlich mit Abrollen */
function launch(p, c) {
  const v0 = p.crashV0 || p.vel, sp = v0.length(), h = Math.hypot(v0.x, v0.z);
  const f = h > 0.5 ? [v0.x / h, 0, v0.z / h] : [Math.sin(p.heading), 0, -Math.cos(p.heading)];
  const r = [-f[2], 0, f[0]], sg = (p.lean || 0) >= 0 ? 1 : -1, k = Math.min(1, sp / 12);
  const V = (a, b, cc, d) => [v0.x * a + r[0] * cc + f[0] * d, v0.y * a + b, v0.z * a + r[2] * cc + f[2] * d];
  let vel, w;
  if (p.crashKind === 'over') { vel = V(0.92, 1.4 + 1.6 * k, 0, 0.5); w = r.map((x) => -x * (3 + 4 * k)); }
  else if (p.crashKind === 'back') { vel = V(0.55, 0.7, 0, -0.4); w = r.map((x) => x * (2.5 + 1.5 * k)); }
  else { vel = V(0.8, 0.8 + 0.8 * k, 1.4 * sg, 0); w = f.map((x) => x * sg * (2.5 + 3 * k)); }
  return { vel, spin: { c, w } };
}
export const EYE = [0, 0.13, 0.2];   // Ego-Sicht: über und hinter dem Kopfgelenk (Modellraum, -z vorn)
const EYE_REST = new THREE.Vector3(0, 1.26, -0.56), EYE_R = [0.06, 0.05, 0.03];   // gemessen beim ruhigen Rollen, Modellraum in m
const smoothTo = (cur, tgt, dt, tau) => cur + (tgt - cur) * (1 - Math.exp(-dt / tau));

/** Gruppe mit Drehpunkt: Inhalt in Modellkoordinaten, Gruppe dreht um pivot */
function pivotGroup(pivot, parts) {
  const g = new THREE.Group(), inner = new THREE.Group();
  g.position.copy(pivot);
  inner.position.copy(pivot).negate();
  g.add(inner);
  for (const p of parts) if (p) inner.add(p);
  g.userData.inner = inner;
  return g;
}

export class RiderBike {
  constructor(B, terrain) {
    this.B = B;
    this.T = terrain;
    this.debug = new DebugBike(B);
    this.root = this.debug.root;
    this.ready = false;
    this.crank = new Crank();
    this.st = { weight: 0, crouch: 0, pump: 0, pumpD: 0, air: 0, hop: 0, lean: 0, steer: 0, man: 0, absorb: 0, absorbV: 0, landT: 9, trick: { kind: null, k: 0 } };
    this.rag = null;
    this.models = new BikeModels();
    this.tmp = { m: new THREE.Matrix4(), v: new THREE.Vector3(), q: new THREE.Quaternion() };
  }

  async load(base = import.meta.env.BASE_URL) {
    try {
      const [gltf, map] = await Promise.all([new GLTFLoader().loadAsync(base + 'models/rider.glb'), new THREE.TextureLoader().loadAsync(`${base}models/menschen/fahrer.webp`)]);
      map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      this.build(gltf.scene, map);
      if (this.want) await this.setBike(...this.want);
      if (this.wantKleid) await this.setKleid(...this.wantKleid);
    } catch (e) {
      console.warn('Fahrermodell fehlt, Ersatz bleibt', e);
    }
    return this.ready;
  }

  build(scene, map) {
    const get = (n) => scene.getObjectByName(n);
    const P = {};
    scene.traverse((o) => { if (o.name.startsWith('P_')) P[o.name.slice(2)] = o.position.clone(); });
    const mat = riderMaterial(), body = riderMaterial(true), man = bodyMaterial(map);
    const neu = {};   // Reifen für den Laden, ohne Staub
    loadFabric();
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.material = /RiderMensch/.test(o.name) ? man : o.isSkinnedMesh ? body : mat;
      o.castShadow = true;
      if (o.isSkinnedMesh) { o.frustumCulled = false; EGO_ARM.value = BONES.map((_, i) => (/Shoulder|Arm|Hand/.test(o.skeleton.bones[i]?.name || '') ? 1 : 0)); }
      if (/^Tire/.test(o.name)) {   // eigenes Gummi je Reifen (Mitte und Radius aus dem Modell)
        o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox, c = b.getCenter(new THREE.Vector3());
        o.material = tireMaterial(c, (b.max.y - b.min.y) / 2, (b.max.x - b.min.x) / 2);
        neu[o.name] = tireMaterial(c, (b.max.y - b.min.y) / 2, (b.max.x - b.min.x) / 2, 0.15);
      }
    });
    this.P = P;
    this.haut = { helm: get('RiderHelmet'), arm: get('RiderArms'), mensch: get('RiderMensch') };
    this.helmU = helmU(); this.haut.helm.material = riderMaterial(true, this.helmU);
    this.ur = { helm: this.haut.helm.geometry, arm: this.haut.arm.geometry, bild: map };
    // Teile, die ein anderes Rad aus dem Shop austauscht
    this.teile = {};
    for (const n of [...FORM_TEILE, ...GLEICH]) this.teile[n] = get(n);
    this.models.setShared(get, { rad: mat, reifen: neu });
    const mg = new THREE.Group();
    mg.name = 'riderbike';
    // Rahmen fest; Hinterbau, Dämpfer, Lenkung, Gabel, Räder, Kurbel mit eigenen Drehpunkten
    this.swing = pivotGroup(P.Pivot, [get('Swingarm')]);
    this.wheelR = pivotGroup(P.AxleR, [get('WheelR'), get('TireR')]);
    this.shockB = pivotGroup(P.ShockF, [get('ShockBody')]);
    this.shockS = pivotGroup(P.ShockS, [get('ShockShaft')]);
    this.slide = new THREE.Group();
    this.wheelF = pivotGroup(P.AxleF, [get('WheelF'), get('TireF')]);
    this.slide.add(get('ForkLower'), this.wheelF);
    this.steer = pivotGroup(P.HeadTop, [get('ForkUpper'), get('Cockpit'), this.slide]);
    this.crankG = pivotGroup(P.BB, [get('Crank')]);
    this.pedL = get('PedalL'); this.pedR = get('PedalR');
    this.pedL0 = this.pedL.position.clone(); this.pedR0 = this.pedR.position.clone();
    // ganzes Rad in einer Gruppe um das Steuerrohr (Tailwhip: der Rahmen dreht, der Lenker bleibt in den Händen)
    this.bikeG = pivotGroup(P.HeadTop, [get('Frame'), this.swing, this.wheelR, this.shockB, this.shockS, this.steer, this.crankG, this.pedL, this.pedR]);
    // Wiegen im Tritt: das ganze Rad kippt um die Aufstandslinie, der Fahrer folgt über die Griffe und Pedale
    this.G0 = new THREE.Vector3(0, P.AxleR.y - this.B.r, (P.AxleR.z + P.AxleF.z) / 2);
    this.rockG = pivotGroup(this.G0, [this.bikeG]);
    this.rockQ = new THREE.Quaternion();
    mg.add(this.rockG);
    this.axis = P.HeadTop.clone().sub(P.HeadBot).normalize();
    this.shockDir0 = P.ShockS.clone().sub(P.ShockF).normalize();
    // Fahrer: Knochen und Ruhelage
    const arm = get('Rider');
    mg.add(arm);
    this.bones = {};
    for (const n of BONES) this.bones[n] = arm.getObjectByName(n);
    this.rest = restFromNodes(BONES.map((n) => {
      const b = this.bones[n];
      return { name: n, parent: b.parent && b.parent.isBone ? b.parent.name : null, t: b.position.toArray(), r: b.quaternion.toArray() };
    }));
    this.bikeRest = { gripL: P.GripL.toArray(), gripR: P.GripR.toArray(), pedalL: this.pedL0.toArray(), pedalR: this.pedR0.toArray() };
    // Grundkörper des Ersatzrads ausblenden, Modell an ihre Stelle
    for (const c of this.debug.inner.children) c.visible = false;
    this.debug.inner.add(mg);
    this.mg = mg;
    this.ready = true;
  }

  /** Netze und Bild für Helm h (Farbe hf) und Trikot t (Farbe tf); die letzten Trikotbilder bleiben liegen */
  async kleid(h, hf, t, tf) {
    const K = this.kleidCache ||= { helm: new Map(), arm: new Map(), bild: new Map() }, U = this.ur;
    const kh = h.id + hf, kt = t.id + tf;
    if (!K.helm.has(kh)) K.helm.set(kh, h.price === 0 && hf === 0 ? U.helm : helmNetz(h, hf, U.helm));
    if (!K.arm.has(kt)) K.arm.set(kt, t.id === 'passe' && tf === 0 ? U.arm : armNetz(t.farben[tf][3], U.arm));
    if (!K.bild.has(kt)) {
      K.bild.set(kt, t.id === 'passe' && tf === 0 ? Promise.resolve(U.bild) : trikotBild(t, tf, U.bild.image).then((c) => {
        const q = new THREE.CanvasTexture(c); q.flipY = false; q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
      }));
      for (const [k, p] of K.bild) { if (K.bild.size <= 6) break; if (k !== kt && k !== this.anBild) { K.bild.delete(k); p.then((q) => q !== U.bild && q.dispose()); } }
    }
    return { werte: helmWerte(h, hf, U.helm), helm: K.helm.get(kh), arm: K.arm.get(kt), bild: await K.bild.get(kt), kt };
  }
  /** Helm und Trikot anziehen (shop.outfit) */
  async setKleid(...o) {
    this.wantKleid = o;
    if (!this.ready) return;
    try {
      const k = await this.kleid(...o);
      if (this.wantKleid !== o) return;
      this.haut.helm.geometry = k.helm; helmAn(this.helmU, k.werte); this.haut.arm.geometry = k.arm; this.haut.mensch.material.map = k.bild; this.anBild = k.kt;
    } catch (e) { console.warn('Kleidung nicht geladen:', e.message || e); }
  }
  /** Fahrer in Fahrhaltung ohne Knochen, für den Laden */
  puppe() {
    const G = new THREE.Group(), glatt = riderMaterial(), H = this.haut, U = helmU();
    const t = { helm: new THREE.Mesh(this.ur.helm, riderMaterial(false, U)), arm: new THREE.Mesh(this.ur.arm, glatt), mensch: new THREE.Mesh(H.mensch.geometry, bodyMaterial(this.ur.bild, false)) };
    G.add(t.helm, t.arm, t.mensch); G.userData.t = t; G.userData.helmU = U;
    return G;
  }

  /** Rad aus dem Shop (bikes.js) mit Farbe f einbauen: Form, Lack, Felgen, Schriftzug, Lage des Dämpfers */
  async setBike(def, f) {
    this.want = [def, f];
    if (!this.ready) return;
    try { await this.models.load(); } catch (e) { console.warn('Räder fehlen, Startrad bleibt', e); return; }
    if (this.want[0] !== def || this.want[1] !== f) return;   // inzwischen anders gewählt
    const M = this.models, F = def.farben[f];
    for (const n in this.teile) this.teile[n].geometry = M.netz(n, def.model, F);
    if (!this.coil) { this.coil = new THREE.Mesh(undefined, this.teile.Frame.material); this.coil.castShadow = true; this.teile.Frame.parent.add(this.coil); }
    this.coil.visible = !!M.geo[`ShockCoil_${def.model}`];
    if (this.coil.visible) this.coil.geometry = M.netz('ShockCoil', def.model, F);
    this.model = def.model;
    if (!this.decal) { this.decal = new THREE.Mesh(); this.teile.Frame.parent.add(this.decal); }
    this.decal.geometry = M.geo[`Decal_${def.model}`]; this.decal.material = M.decalMaterial(def, F);
    for (const [k, g] of [['ShockF', this.shockB], ['ShockS', this.shockS]]) {
      const q = this.P[k] = M.P[`${k}_${def.model}`].clone();
      g.position.copy(q); g.userData.inner.position.copy(q).negate();
    }
    this.shockDir0 = this.P.ShockS.clone().sub(this.P.ShockF).normalize();
  }

  /** Lage aus der Physik, Teile und Haltung; inp (optional) für Hop-Vorspannen; sx: Spezialtrick (specials.js) */
  update(p, dt = 1 / 60, inp, sx = null) {
    this.debug.update(p);
    if (sx && p.crashed <= 0) {   // Drehung im Körper um den Schwerpunkt, die Physik behält ihre Lage
      const r = this.debug.root, T = this.tmp, B = this.B;
      const hC = B.H - (p.w[0].s + p.w[1].s) / 2 + B.r - 0.02;
      r.quaternion.multiply(T.q.set(sx.q[0], sx.q[1], sx.q[2], sx.q[3]));
      r.position.copy(p.pos).add(T.v.set(0, -hC, 0).applyQuaternion(r.quaternion));
    }
    if (!this.ready) return;
    const B = this.B, st = this.st, P = this.P, T = this.tmp;
    dt = Math.min(Math.max(dt, 0), 0.1);
    // Modell: Ursprung Hinterachse (ausgefedert) unter dem Schwerpunkt, Gewicht schiebt den Rahmen
    const a = B.com + B.shift * (p.weight || 0);
    this.mg.position.set(0, -B.H, a);
    const s0 = p.w[0].s, s1 = p.w[1].s;
    // Hinterbau: Achse steigt um s1, Drehung um den Drehpunkt
    const vy = -P.Pivot.y, vz = -P.Pivot.z, L = Math.hypot(vy, vz), al = Math.atan2(vz, vy);
    const c = Math.min(1, Math.max(-1, (s1 - P.Pivot.y) / L));
    const th1 = Math.acos(c) - al, th2 = -Math.acos(c) - al;
    const th = Math.abs(th1) < Math.abs(th2) ? th1 : th2;
    this.swing.rotation.x = th;
    const ax = new THREE.Vector3(0, vy * Math.cos(th) - vz * Math.sin(th), vy * Math.sin(th) + vz * Math.cos(th)).add(P.Pivot);
    this.wheelR.position.copy(ax);
    this.wheelR.rotation.x = -p.w[1].angle;
    // Dämpfer zwischen festem Auge vorn und mitdrehendem Auge am Hinterbau
    const sS = P.ShockS.clone().sub(P.Pivot).applyAxisAngle(T.v.set(1, 0, 0), th).add(P.Pivot);
    T.q.setFromUnitVectors(this.shockDir0, sS.clone().sub(P.ShockF).normalize());
    this.shockB.quaternion.copy(T.q);
    this.shockS.position.copy(sS);
    this.shockS.quaternion.copy(T.q);
    if (this.coil?.visible) this.models.feder(this.coil, this.model, P.ShockF, sS);   // Feder staucht sich mit
    // Lenkung: langsam aus der Gierrate (echter Einschlag in Kehren), bei Tempo sichtbar aus der Eingabe
    // (rund 15 Grad bei 10 km/h, 7 Grad bei 40 km/h); in der Luft dreht der Lenker beim Whip leicht mit
    const sp = Math.max(p.speed || 0, 1.5);
    const kin = -(p.yawRate || 0) * B.wheelbase / sp, sIn = p.crashed > 0 || !inp ? 0 : inp.steer || 0;
    const bl = Math.min(1, Math.max(0, (sp - 2) / 3)), gain = 0.27 - 0.15 * Math.min(1, Math.max(0, (sp - 3) / 8));
    // Gegenlenken: zum Einlenken zuckt der Lenker kurz gegen die Kurve, wie beim echten Rad
    const lr = (p.lean - (st.leanP ?? p.lean)) / Math.max(dt, 1e-3); st.leanP = p.lean;
    st.leanR = smoothTo(st.leanR || 0, lr, dt, 0.05);
    const cs = Math.max(-0.08, Math.min(0.08, st.leanR * 0.05)) * bl;
    const want = p.crashed > 0 ? st.steer : !p.grounded ? (inp && inp.trick ? 0 : -sIn * 0.12)
      : Math.max(-0.55, Math.min(0.55, kin * (1 - bl) + (kin * 0.3 - sIn * gain) * bl + cs));
    st.steer = smoothTo(st.steer, want, dt, 0.06);
    const whip = sx ? sx.whip : 0;
    this.bikeG.quaternion.setFromAxisAngle(this.axis, whip);
    this.steer.quaternion.setFromAxisAngle(this.axis, st.steer - whip);
    this.slide.position.copy(this.axis).multiplyScalar(s0 / Math.max(0.3, this.axis.y));
    this.wheelF.rotation.x = -p.w[0].angle;
    // Kurbel und Pedale (Pedale bleiben waagrecht)
    const pedalling = p.crashed <= 0 && inp && inp.pedal > 0;
    const ca = this.crank.update(dt, pedalling && p.grounded, p.speed || 0);
    st.crank = ca; st.pedE = this.crank.eff;
    st.rock = p.crashed > 0 || sx ? 0 : this.crank.rock(p.speed || 0);
    this.rockG.quaternion.setFromAxisAngle(T.v.set(0, 0, 1), st.rock);
    this.rockQ.copy(this.rockG.quaternion);
    this.crankG.rotation.x = -ca;
    const qc = T.q.setFromAxisAngle(T.v.set(1, 0, 0), -ca);
    this.pedR.position.set(0, 0, -0.17).applyQuaternion(qc).add(P.BB);
    this.pedL.position.set(0, 0, 0.17).applyQuaternion(qc).add(P.BB);
    if (p.crashed > 0) { this.crashPose(p, dt); return; }
    this.rag = null;
    // Haltung aus dem Fahrzustand, geglättet
    const t0 = B.travel[0], t1 = B.travel[1];
    const comp = (s0 / t0 + s1 / t1) / 2;
    const air = !p.grounded && (p.airTime || 0) > 0.12 ? 1 : 0;
    st.weight = smoothTo(st.weight, p.weight || 0, dt, 0.08);
    st.crouch = smoothTo(st.crouch, Math.min(1, Math.max(0, comp * 1.4 - 0.35)), dt, 0.1);
    const svA = ((p.w[0].sv || 0) + (p.w[1].sv || 0)) / 2;
    st.pump = smoothTo(st.pump, Math.max(-0.04, Math.min(0.05, svA * 0.035)), dt, 0.06);
    st.air = smoothTo(st.air, air, dt, 0.18);
    st.hop = smoothTo(st.hop, Math.max(p.preload || 0, p.pumpHold ? 0.2 : 0), dt, 0.07);   // Vorspannen, Pumpbereitschaft
    st.pumpD = smoothTo(st.pumpD, p.pumpD || 0, dt, 0.06);   // Pumpen: vorn einfedern, hinten drücken
    // Trick-Pose aus der Physik (die Physik hält sie schon weich, hier nur gegen Sprünge geglättet)
    // Flip oder Drehung ohne Pose: Körper geht in die Hocke und zieht die Drehung mit
    const flipping = air && !p.poseKind && (Math.abs(p.pitchV || 0) > 2.5 || Math.abs(p.yawRate || 0) > 4);
    if (sx) { st.trick.kind = sx.pose; st.trick.k = sx.k; }
    else if (p.poseKind && (p.pose || 0) > 0.02) { st.trick.kind = p.poseKind; st.trick.k = smoothTo(st.trick.k, p.pose || 0, dt, 0.05); }
    else if (flipping || st.trick.kind === 'tuck') { st.trick.kind = 'tuck'; st.trick.k = smoothTo(st.trick.k, flipping ? 0.8 : 0, dt, 0.12); }
    else st.trick.k = smoothTo(st.trick.k, 0, dt, 0.05);
    st.lean = smoothTo(st.lean, p.lean || 0, dt, 0.1);
    // Landung abfangen: Arme und Beine geben nach und strecken sich wieder (gedämpfte Feder, rund 2,5 Hz)
    const lt = p.landT ?? 9;
    if (lt < st.landT && p.lastLand) st.absorbV += Math.min(2.2, 0.25 + 0.32 * Math.max(0, p.lastLand.impact || 0));
    st.landT = lt;
    for (let t = dt; t > 1e-6; t -= 1 / 120) {   // in kleinen Schritten, sonst schwingt die Feder auf
      const h = Math.min(t, 1 / 120);
      st.absorbV += (-245 * st.absorb - 22 * st.absorbV) * h;
      st.absorb = Math.max(-0.15, Math.min(1, st.absorb + st.absorbV * h));
    }
    st.man = smoothTo(st.man, p.manual || 0, dt, 0.12);   // Manual-Haltung
    const bike = this.bikeNow(whip);
    this.sol = solveRide(this.rest, this.bikeRest, bike, bodyPose(st));
    this.apply(this.sol);
    // Barspin: Lenker dreht erst nach dem Stellen der Hände (die schweben über den Griffen)
    if (sx && sx.bars) this.steer.quaternion.setFromAxisAngle(this.axis, st.steer - whip + sx.bars);
  }

  /** Kamerapunkt für die Ego-Sicht (Welt): über und hinter dem Kopfgelenk. Das Auge bleibt nahe seiner ruhigen Lage am
   *  Rad (EYE_REST, höchstens EYE_R davon weg): geht der Körper im Salto oder Manual weit nach hinten, blieben sonst Lenker
   *  und Hände klein vor einem stehen, und man sähe die Enden der Ärmel. */
  eye(out) {
    if (!this.ready) return null;
    this.mg.updateWorldMatrix(true, true);
    this.bones.Head.getWorldPosition(out);
    this.mg.worldToLocal(out); out.x += EYE[0]; out.y += EYE[1]; out.z += EYE[2];
    out.sub(EYE_REST);
    ['x', 'y', 'z'].forEach((k, i) => { out[k] = Math.tanh(out[k] / EYE_R[i]) * EYE_R[i] + EYE_REST[k]; });
    return this.mg.localToWorld(out);
  }

  /** Alle beweglichen Teile für die Wiederholung (ohne Modell: null) */
  teileBewegt() {
    if (!this.ready) return null;
    if (!this.coil) { this.coil = new THREE.Mesh(undefined, this.teile.Frame.material); this.coil.castShadow = true; this.coil.visible = false; this.teile.Frame.parent.add(this.coil); }
    return [this.debug.root, this.debug.inner, this.mg, this.rockG, this.bikeG, this.swing, this.wheelR, this.shockB, this.shockS, this.slide, this.wheelF, this.steer, this.crankG, this.pedL, this.pedR, this.coil, ...BONES.map((n) => this.bones[n])];
  }

  /** Ego-Schnitt: nur Arme und Hände, ohne alles im Umkreis r um den Kamerapunkt p (r = 0: ganzer Fahrer) */
  egoClip(p, r) { EGO_CLIP.value.set(p.x, p.y, p.z, r); }

  /** aktuelle Griff- und Pedalpunkte im Modellraum */
  bikeNow(whip = 0) {
    const P = this.P, v = new THREE.Vector3(), q = this.tmp.q.setFromAxisAngle(this.axis, whip);
    const grip = (g) => v.copy(g).sub(P.HeadTop).applyQuaternion(this.steer.quaternion).applyQuaternion(q).add(P.HeadTop).sub(this.G0).applyQuaternion(this.rockQ).add(this.G0).toArray();
    const ped = (o) => v.copy(o.position).sub(P.HeadTop).applyQuaternion(q).add(P.HeadTop).sub(this.G0).applyQuaternion(this.rockQ).add(this.G0).toArray();
    return { gripL: grip(P.GripL), gripR: grip(P.GripR), pedalL: ped(this.pedL), pedalR: ped(this.pedR) };
  }

  /** Lösung (Drehung je Knochen im Modellraum) auf die Knochen schreiben */
  apply(sol) {
    const R = this.rest;
    for (const n of R.order) {
      const b = this.bones[n], par = R.bones[n].parent;
      const q = par ? qmul(qinv(sol.q[par]), sol.q[n]) : sol.q[n];
      b.quaternion.set(q[0], q[1], q[2], q[3]);
      if (!par) b.position.fromArray(sol.head[n]);
    }
  }

  /** Kopf der Puppe beim Sturz (Welt), sonst null; fwd bekommt die Blickrichtung des Oberkörpers */
  ragHead(out, fwd) {
    const r = this.rag;
    if (!r) return null;
    const P = r.p, I = r.idx, h = P[I.HeadT], n = P[I.Neck], l = P[I.HipL], q = P[I.HipR], c = P[I.HipC];
    if (fwd) {
      const rx = q[0] - l[0], ry = q[1] - l[1], rz = q[2] - l[2], ux = n[0] - c[0], uy = n[1] - c[1], uz = n[2] - c[2];
      fwd.set(uy * rz - uz * ry, uz * rx - ux * rz, ux * ry - uy * rx).normalize();
    }
    return out.set(h[0], h[1], h[2]);
  }

  /** Mitte des Körpers beim Sturz (Welt), sonst null */
  ragCenter(out) { return this.rag ? out.fromArray(this.rag.p[0]) : null; }

  /** Aufschläge seit dem letzten Aufruf (Fahrer und Rad): { x, y, z, v } */
  hits(p) {
    const h = this.rag ? this.rag.hits.splice(0) : [];
    if (p.tumble) h.push(...p.tumble.hits.splice(0));
    return h;
  }

  /** Sturz: Fahrer fliegt als Puppe weiter, Punkte in Weltkoordinaten, Knochen im Modellraum */
  crashPose(p, dt) {
    const T = this.tmp;
    this.mg.updateWorldMatrix(true, false);
    const M = T.m.copy(this.mg.matrixWorld), Mi = M.clone().invert();
    if (!this.rag) {
      const sol = this.sol || solveRide(this.rest, this.bikeRest, this.bikeNow(), bodyPose({}));
      const J = ragJoints(sol), Jw = {};
      for (const k in J) Jw[k] = T.v.fromArray(J[k]).applyMatrix4(M).toArray();
      const { vel, spin } = launch(p, Jw.HipC);
      this.rag = new Ragdoll(Jw, vel, spin);
      this.ragT = 0;
    }
    const ground = (x, z, y) => this.T.ground(x, z, y);
    this.ragT += dt;
    while (this.ragT > 1 / 120) { this.rag.step(1 / 120, ground); this.ragT -= 1 / 120; }
    const J = this.rag.joints(), Jm = {};
    for (const k in J) Jm[k] = T.v.fromArray(J[k]).applyMatrix4(Mi).toArray();
    this.apply(solveRag(this.rest, Jm));
  }
}

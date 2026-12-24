// Siegerehrung der Rennserie (v46): Podest im Tal mit den drei Besten, Pokal, Banner, Publikum und einer Kamera, die langsam
// herumschwenkt. Wird erst gebaut, wenn die erste Serie zu Ende ist; danach bleibt alles stehen und wird nur ausgeblendet.
import * as THREE from 'three';
import { GuestView } from './guests.js';
import { SEEDS, schild } from './ghosts.js';
import { PEOPLE_U, POSES, BONES, faerben, personMaterial, poseMatrices, skinnedPerson } from './people.js';
import { mulberry32 } from '../mathutil.js';

/** Platz im Tal neben dem Talrestaurant: eben, frei von Wegen und Liften. Die Front zeigt talwärts zur Sonne. */
export const PLATZ = { x: 39, z: -3488 };
const FONT = '"Big Shoulders Stencil Display", Impact, sans-serif';
export const METALL = { 1: ['#e2a92f', '#5a3a06'], 2: ['#cfd5d8', '#33393c'], 3: ['#c07a44', '#4a2510'] };
const BUEHNE = 0.85;   // Bühne über dem Gras
const STUFE = { 1: [0, 1.05], 2: [1.45, 0.72], 3: [-1.45, 0.46] };   // Platz: [x, Höhe]
// Platz 1 hebt den Pokal, Platz 4 steht daneben und klatscht
const HEBEN = [{ y: 2.02, z: 0.14 }, { y: 1.86, z: 0.26 }].map((p) => ({ hips: [0, 0.935, 0], rot: { Neck: [-0.16, 0, 0], Chest: [-0.06, 0, 0] }, foot: { L: [0.15, 0.085, 0.04], R: [-0.14, 0.085, -0.02] }, hand: { L: [0.13, p.y, p.z], R: [-0.13, p.y, p.z] } }));
const KLATSCHEN = [0.05, 0.16].map((x) => ({ hips: [0, 0.935, 0], rot: { Neck: [0, 0.5, 0], Chest: [0, 0.2, 0] }, foot: { L: [0.13, 0.085, 0.02], R: [-0.12, 0.085, -0.03] }, hand: { L: [x, 1.28, 0.36], R: [-x, 1.28, 0.36] } }));

/** Pokal: Kelch mit zwei Henkeln auf einem dunklen Sockel, rund 0,5 m hoch, Ursprung unten am Sockel. */
export function pokalMesh(platz) {
  const [farbe, schatten] = METALL[platz], g = new THREE.Group();
  const metall = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.24, metalness: 0.62, emissive: schatten, emissiveIntensity: 0.55, side: THREE.DoubleSide });
  const holz = new THREE.MeshStandardMaterial({ color: 0x1d1512, roughness: 0.5 });
  const L = [[0, 0.075], [0.075, 0.075], [0.07, 0.095], [0.028, 0.125], [0.02, 0.17], [0.032, 0.195], [0.02, 0.215], [0.05, 0.24], [0.105, 0.29], [0.138, 0.36], [0.15, 0.45], [0.158, 0.475], [0.146, 0.475], [0.136, 0.44], [0.12, 0.36], [0.08, 0.29], [0, 0.262]];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(L.map(([r, y]) => new THREE.Vector2(r, y)), 40), metall));
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.075, 28), holz); s.position.y = 0.0375; g.add(s);
  for (const x of [-1, 1]) {
    const k = new THREE.CatmullRomCurve3([[0.142, 0.43], [0.215, 0.44], [0.235, 0.37], [0.18, 0.31], [0.1, 0.295]].map(([a, y]) => new THREE.Vector3(x * a, y, 0)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(k, 20, 0.0115, 8), metall));
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function tafel(w, h, malen) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const neu = (...a) => { malen(c.getContext('2d'), w, h, ...a); t.needsUpdate = true; };
  return { t, neu };
}
const text = (g, s, x, y, max, px, farbe) => { g.fillStyle = farbe; g.textAlign = 'center'; g.textBaseline = 'middle'; do g.font = `800 ${px}px ${FONT}`; while (g.measureText(s).width > max && (px -= 4) > 20); g.fillText(s, x, y); };

const lerp = (a, b, k) => a + (b - a) * k;
/** Haltung zwischen A und B */
function misch(P, k, out) {
  const [A, B] = P; out.hips = A.hips; out.foot = A.foot; out.rot = {}; out.hand = {};
  for (const n of new Set([...Object.keys(A.rot || {}), ...Object.keys(B.rot || {})])) out.rot[n] = [0, 1, 2].map((i) => lerp(A.rot?.[n]?.[i] || 0, B.rot?.[n]?.[i] || 0, k));
  for (const s of ['L', 'R']) if (A.hand[s] && B.hand[s]) out.hand[s] = A.hand[s].map((v, i) => lerp(v, B.hand[s][i], k));
  return out;
}

export class Siegerehrung {
  constructor(scene, terrain, Q, parts) {
    this.Q = Q; this.parts = parts; this.t = 0; this.on = false; this.figs = {}; this.scene = scene;
    const y = this.y = terrain.height(PLATZ.x, PLATZ.z) + BUEHNE, R = this.root = new THREE.Group(), sh = Q.shadow > 0;
    R.position.set(PLATZ.x, y, PLATZ.z); R.rotation.y = Math.PI; R.visible = false; scene.add(R);
    this.mitte = new THREE.Vector3(PLATZ.x, y + 1.7, PLATZ.z);
    const box = new THREE.BoxGeometry(1, 1, 1), holz = new THREE.MeshLambertMaterial({ color: 0x9a7a55 }), dunkel = new THREE.MeshLambertMaterial({ color: 0x17211b }), farn = new THREE.MeshLambertMaterial({ color: 0xc6d64a });
    const teil = (m, sx, sy, sz, px, py, pz) => { const o = new THREE.Mesh(box, m); o.scale.set(sx, sy, sz); o.position.set(px, py, pz); o.castShadow = sh; o.receiveShadow = true; R.add(o); return o; };
    teil(dunkel, 9, 1.3, 3.7, 0.0, -0.58, 0.1); teil(holz, 9.2, 0.1, 3.9, 0, 0.08, 0.1);
    for (const x of [-3.7, 3.7]) for (const [i, h] of [0.2, 0.45].entries()) teil(holz, 1.2, 0.08, 0.36, x, h - BUEHNE + 0.05, 2.55 - i * 0.32);
    for (const p of [1, 2, 3]) {
      const [x, h] = STUFE[p];
      teil(dunkel, 1.42, h, 1.3, x, 0.13 + h / 2, 0); teil(farn, 1.46, 0.05, 1.34, x, 0.13 + h, 0);
      const z = tafel(256, 256, (g, w, hh) => { g.fillStyle = '#17211b'; g.fillRect(0, 0, w, hh); text(g, String(p), w / 2, hh * 0.54, w, 250, METALL[p][0]); }); z.neu();
      const s = Math.min(0.9, h * 0.86), zahl = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshLambertMaterial({ map: z.t })); zahl.position.set(x, 0.13 + h / 2, 0.656); R.add(zahl);
    }
    // Rückwand mit dem Namen des Cups
    this.wand = tafel(1024, 448, (g, w, h, name) => {
      g.fillStyle = '#17211b'; g.fillRect(0, 0, w, h); g.fillStyle = '#c6d64a'; g.fillRect(0, h - 18, w, 18);
      text(g, name.toUpperCase(), w / 2, h * 0.36, w * 0.9, 230, '#eee9dd'); text(g, 'SCIROTRAIL', w / 2, h * 0.72, w * 0.8, 92, '#c6d64a');
    });
    teil(dunkel, 7, 3.1, 0.1, 0, 2.55, -1.5);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 3.02), new THREE.MeshLambertMaterial({ map: this.wand.t })); w.position.set(0, 2.55, -1.44); w.receiveShadow = true; R.add(w);
    for (const x of [-3.5, 3.5]) teil(dunkel, 0.14, 4.3, 0.14, x, 2.1, -1.5);
    // Publikum links und rechts im Halbkreis, die Mitte bleibt für die Kamera frei
    const rnd = mulberry32(46), groups = [], KIND = ['gast', 'biker', 'wanderer', 'gast', 'kind'], POSE = ['jubeln', 'jubeln', 'foto', 'jubeln', 'stehen', 'zeigen'];
    for (const side of [-1, 1]) for (let r = 0; r < (Q.lowq ? 2 : 3); r++) {
      const list = [], n = 6 + r;
      for (let i = 0; i < n; i++) {
        const a = side * (0.86 + (i + rnd() * 0.5) / n * 0.62), d = 5.6 + r * 0.95 + rnd() * 0.3, lx = Math.sin(a) * d, lz = Math.cos(a) * d, x = PLATZ.x - lx, z = PLATZ.z - lz;
        list.push({ x, z, y: terrain.height(x, z), rot: Math.atan2(PLATZ.x - x, PLATZ.z - z) + (rnd() - 0.5) * 0.3, kind: KIND[Math.floor(rnd() * 5)], pose: POSE[Math.floor(rnd() * 6)], seed: 7000 + side * 100 + r * 20 + i, scale: 0.94 + rnd() * 0.12 });
      }
      groups.push({ x: list.reduce((q, p) => q + p.x, 0) / n, z: list.reduce((q, p) => q + p.z, 0) / n, list });
    }
    this.leute = new GuestView(parts, { groups, knocked: [] }, { list: [], update() {} }, [], Q, sh); this.leute.group.visible = false; scene.add(this.leute.group);
    this.pokale = {}; this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.tmp = {};
  }

  /** Figur eines Fahrers; Trikot und Hose des Spielers in seinen Farben */
  _fig(x, trikot) {
    const o = this.figs[x.id] ||= {}, key = x.du ? trikot.join() : '';
    if (o.key === key) return o;
    if (o.mesh) { this.root.remove(o.mesh); o.mesh.geometry.dispose(); }
    // Burgi ohne Helm, damit sich die beiden Frauen unterscheiden; der Spieler auf einem hellen Shirt, das jede Trikotfarbe annimmt
    const fig = (n) => this.parts.figs.find((f) => f.name === n), burgi = fig('Female_Adult_17'), ich = fig('Male_Adult_01');
    const farbe = x.du ? (f) => faerben(ich || f, ...trikot) : x.id === 'bronze' && burgi ? () => faerben(burgi, '#b8763f', '#6f7f8c', '#eee9dd') : null;
    const mat = personMaterial(this.parts), p = skinnedPerson(this.parts, 'biker', SEEDS[x.id] || 902, mat, false, true, farbe);
    Object.assign(o, p, { key, M: p.list.map((b) => b.matrix) });
    p.mesh.castShadow = p.mesh.receiveShadow = true; this.root.add(p.mesh);
    if (!o.schild) { o.schild = schild(x.name, x.farbe || '#c6d64a'); o.schild.scale.set(0.95, 0.266, 1); this.root.add(o.schild); }
    return o;
  }

  /** gesamt: Tabelle aus serie.js, name: Cup, trikot: [Hauptfarbe, Hose, Helm] des Spielers */
  zeigen(gesamt, name, trikot) {
    this.on = this.root.visible = this.leute.group.visible = true; this.t = 0;
    this.wand.neu(name); this.L = gesamt.map((x) => ({ ...x, fig: this._fig(x, trikot) }));
    const ich = gesamt.find((x) => x.du).platz;
    this.metall = Math.min(3, ich);
    for (const [p, m] of Object.entries(this.pokale)) m.visible = +p === 1;
    if (!this.pokale[1]) { this.pokale[1] = pokalMesh(1); this.pokale[1].scale.setScalar(1.25); this.root.add(this.pokale[1]); }
  }
  weg() { this.on = this.root.visible = this.leute.group.visible = false; PEOPLE_U.uJubel.value = 0; }

  update(dt, camera, schmal) {
    this.t += dt; const t = this.t;
    PEOPLE_U.uJubel.value = 0.55 + 0.45 * Math.sin(t * 0.7) ** 2;
    this.leute.update(dt, camera, null);
    for (const x of this.L) {
      const f = x.fig, erster = x.platz === 1, vier = x.platz === 4, P = erster ? HEBEN : vier ? KLATSCHEN : POSES.jubeln;
      const k = erster ? 0.5 - 0.5 * Math.cos(Math.min(t, 1e3) * 1.5) : 0.5 + 0.5 * Math.sin(t * (vier ? 9 : 4.2) + x.platz * 2);
      const hoch = vier ? 0 : Math.max(0, Math.sin(t * 5.2 + x.platz * 1.7)) * (erster ? 0.03 : 0.1), [px, h] = STUFE[x.platz] || [-3.75, -0.13];
      f.mesh.position.set(px, 0.155 + h + hoch, vier ? 0.9 : 0.05); f.mesh.rotation.y = vier ? 0.9 : px * -0.08;
      poseMatrices(misch(P, k, this.tmp), f.J, f.M);
      for (const b of f.list) b.matrixWorldNeedsUpdate = true;
      f.schild.position.set(px, 0.155 + h + (erster ? 3 : 2.45), vier ? 0.9 : 0.05);
      if (erster) {   // Pokal zwischen den Handflächen
        const hand = (n, v) => v.copy(f.J[n]).applyMatrix4(f.M[BONES.indexOf(n)]);
        hand('HandL', this.v); hand('HandR', this.w); this.v.add(this.w).multiplyScalar(0.5);
        const c = this.pokale[1]; c.position.set(px + this.v.x, 0.155 + h + hoch + this.v.y - 0.09, 0.05 + this.v.z + 0.06); c.rotation.y = Math.sin(t * 0.8) * 0.5;
      }
    }
    // Kamera: aus der Weite heran, dann langsames Pendeln; die Mitte rückt zur Seite, damit die Karte nichts verdeckt
    const nah = 1 - Math.exp(-t * 0.55), a = 0.3 * Math.sin(t * 0.17 + 0.5), d = lerp(17, schmal ? 11.5 : 8.2, nah), hy = lerp(6.5, 2.1, nah);
    camera.position.set(PLATZ.x - Math.sin(a) * d, this.y + hy, PLATZ.z - Math.cos(a) * d);
    const q = schmal ? 0 : d * 0.2;
    camera.lookAt(this.mitte.x - Math.cos(a) * q, this.mitte.y + (schmal ? -d * 0.16 : 0.25), this.mitte.z + Math.sin(a) * q);
    if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix(); }
  }
}

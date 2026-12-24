// Winter (Noah, 24.12.): Schneedecke auf Gelände, Bäumen, Dächern und Holz, Schneefall, Reifenspur, Schneemänner und Lichterbäume.
// Nur Bild und Ton, das Fahrgefühl bleibt gleich. Die Decke steckt als #ifdef in den Bausteinen von THREE: ohne SCHNEE wird nichts übersetzt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M } from '../game/mood.js';

const C = THREE.ShaderChunk;
if (!C.common.includes('SCHNEE')) {
  C.common += `
#ifdef SCHNEE
float snH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float snN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(snH(i), snH(i + vec3(1, 0, 0)), f.x), mix(snH(i + vec3(0, 1, 0)), snH(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(snH(i + vec3(0, 0, 1)), snH(i + vec3(1, 0, 1)), f.x), mix(snH(i + vec3(0, 1, 1)), snH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
#endif
`;
  // vor dem Licht: was nach oben schaut, wird weiß, mit unruhigem Rand
  C.emissivemap_fragment = `
#ifdef SCHNEE
{ vec3 snW = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
  float snU = dot(normal, viewMatrix[1].xyz);
  float snK = SCHNEE * smoothstep(SCHNEE_AB, SCHNEE_AB + 0.3, snU + (snN(snW * SCHNEE_F) - 0.5) * 0.5);
#ifdef SCHNEE_BLATT
  float snB = snN(snW * vec3(3.4, 5.0, 3.4)) * 0.62 + snN(snW * 15.0) * 0.38; snK *= smoothstep(0.34, 0.56, snB);   // Zweige: Schnee in Polstern, dazwischen Grün
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.79, 0.87) * (0.72 + 0.4 * snB), snK); snK = 0.0;
#endif
#ifdef SCHNEE_BRAUN
  snK *= mix(1.0, 0.42, smoothstep(0.0, 0.03, diffuseColor.r - diffuseColor.g));
#endif
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.79, 0.87), snK); }
#endif
` + C.emissivemap_fragment;
}

/** Schneedecke für ein Material (Lambert oder Standard). k: Stärke, ab: ab welcher Neigung (1 = waagrecht), f: Feinheit des Rands je Meter, art: BRAUN lässt Erde durchscheinen, BLATT für Zweige. */
export function beschneien(mat, k = 0.95, ab = 0.3, f = 3, art = '') {
  if (!M.schnee || !mat) return mat;
  const z = (v) => v.toFixed(3);
  mat.defines = { ...(mat.defines || {}), SCHNEE: z(k), SCHNEE_AB: z(ab), SCHNEE_F: z(f), ...(art ? { ['SCHNEE_' + art]: '' } : {}) };
  mat.needsUpdate = true;
  return mat;
}

const hash = (x, k = 0) => { const s = Math.sin(x * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Schneefall: weiche Flocken in einem Würfel um die Kamera, ganz im Shader; bei Tempo ziehen sie als kurze Striche vorbei. */
export class Schneefall {
  constructor(scene, n) {
    const p = new Float32Array(n * 12), e = new Float32Array(n * 8), I = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = Math.random(), y = Math.random(), z = Math.random();
      for (let j = 0; j < 4; j++) { p.set([x, y, z], (i * 4 + j) * 3); e.set([j & 1 ? 1 : -1, j >> 1 ? 1 : -1], (i * 4 + j) * 2); }
      I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uNah: { value: 0.8 }, uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() } },
      vertexShader: `attribute vec2 aE; varying float vA; varying vec2 vE; uniform float uTime; uniform float uNah; uniform vec3 uCam; uniform vec3 uVel;
        void main(){ vec3 B = vec3(30.0, 20.0, 30.0); float r = fract(position.x * 91.7), r2 = fract(position.z * 57.3);
          vec3 fall = vec3(0.7, -1.1 - 0.9 * r, 0.35);
          vec3 w = position * B + fall * uTime + vec3(sin(uTime * (0.6 + r) + r2 * 40.0), 0.0, cos(uTime * (0.5 + r2) + r * 40.0)) * 0.45;
          w = mod(w - uCam, B) - B * 0.5 + uCam;
          vec3 rel = fall - uVel; float D = distance(w, uCam), size = 0.012 + 0.016 * r2 + D * 0.0006;
          vec3 d = normalize(rel), s = normalize(cross(d, w - uCam));
          w += s * aE.x * size + d * aE.y * (size + length(rel) * 0.0045);
          vE = aE; vA = smoothstep(uNah, uNah + 2.0, D) * (1.0 - smoothstep(10.0, 15.0, D));
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: 'varying float vA; varying vec2 vE; void main(){ float d = dot(vE, vE); if (d > 1.0) discard; gl_FragColor = vec4(vec3(0.93, 0.95, 1.0), vA * (1.0 - d) * 0.85); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh);
    this.vel = this.mat.uniforms.uVel.value;
  }
  update(cam, vel, time, dt, innen = false) {
    const u = this.mat.uniforms; u.uNah.value = innen ? 3 : 0.8; u.uTime.value = time % 600; u.uCam.value.copy(cam);
    if (vel) this.vel.lerp(vel, 1 - Math.exp(-dt * 6)); else this.vel.multiplyScalar(Math.exp(-dt * 3));
  }
}

/** Reifenspur: Band aus einzelnen Vierecken hinter dem Hinterrad, die ältesten werden überschrieben (rund 250 m). */
export class Reifenspur {
  constructor(scene, terrain, n = 1000) {
    this.terrain = terrain; this.n = n; this.i = 0; this.a = null; this.weg = 0;
    this.P = new Float32Array(n * 12); const uv = this.uv = new Float32Array(n * 8), N = new Float32Array(n * 12), I = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) { I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6); for (let j = 0; j < 4; j++) N[(i * 4 + j) * 3 + 1] = 1; }
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    const v = x.createLinearGradient(0, 0, 64, 0);   // aufgeworfener Rand hell, Rinne dunkel
    for (const [o, f] of [[0, 'rgba(255,255,255,0)'], [0.14, 'rgba(250,252,255,.6)'], [0.24, 'rgba(150,162,190,.55)'], [0.5, 'rgba(132,142,168,.62)'], [0.76, 'rgba(150,162,190,.55)'], [0.86, 'rgba(250,252,255,.6)'], [1, 'rgba(255,255,255,0)']]) v.addColorStop(o, f);
    x.fillStyle = v; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(92,100,124,.45)';
    for (let k = 0; k < 4; k++) { x.fillRect(27, k * 16 + 2, 10, 8); x.fillRect(17, k * 16 + 9, 7, 6); x.fillRect(40, k * 16 + 9, 7, 6); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    this.mat = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; scene.add(this.mesh);
  }
  /** Aufstandspunkt des Hinterrads; p null: in der Luft oder auf Holz, die Spur reißt ab. */
  zeichne(p, breit = 0) {
    if (!p) { this.a = null; return; }
    const a = this.a, d = a ? Math.hypot(p.x - a.x, p.z - a.z) : 9;
    if (a && d < 0.25) return;
    if (!a || d > 2.5) { this.a = { x: p.x, z: p.z, L: null }; return; }
    const w = 0.05 + Math.min(0.07, breit * 0.03), nx = -(p.z - a.z) / d * w, nz = (p.x - a.x) / d * w, T = this.terrain, H = (x, z) => T.height(x, z) + 0.014;
    const L = [p.x + nx, H(p.x + nx, p.z + nz), p.z + nz, p.x - nx, H(p.x - nx, p.z - nz), p.z - nz], Q = a.L || [a.x + nx, H(a.x + nx, a.z + nz), a.z + nz, a.x - nx, H(a.x - nx, a.z - nz), a.z - nz];
    const i = this.i, v0 = this.weg, v1 = this.weg += d / 0.3; this.i = (i + 1) % this.n;
    this.P.set(Q, i * 12); this.P.set(L, i * 12 + 6); this.uv.set([0, v0, 1, v0, 0, v1, 1, v1], i * 8);
    if (this.weg > 500) this.weg -= Math.floor(this.weg);
    for (const [k, s] of [['position', 12], ['uv', 8]]) { const at = this.g.attributes[k]; at.addUpdateRange(i * s, s); at.needsUpdate = true; }
    this.a = { x: p.x, z: p.z, L };
  }
}

const farbe = (g, r, gg, b) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([r, gg, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
function schneemann() {
  const K = (r, y, s = 1) => farbe(new THREE.SphereGeometry(r, 18, 13).scale(1, s, 1).translate(0, y, 0), 0.76, 0.8, 0.87), T = [K(0.42, 0.34, 0.9), K(0.3, 0.86, 0.92), K(0.21, 1.27)];
  const pkt = (r, x, y, z) => T.push(farbe(new THREE.SphereGeometry(r, 7, 5).translate(x, y, z), 0.02, 0.02, 0.025));
  pkt(0.026, -0.075, 1.32, 0.19); pkt(0.026, 0.075, 1.32, 0.19); for (const y of [0.74, 0.87, 1]) pkt(0.028, 0, y, 0.285 - Math.abs(y - 0.86) * 0.18);
  for (let i = -2; i <= 2; i++) pkt(0.014, i * 0.034, 1.205 + i * i * 0.007, 0.197 - i * i * 0.004);
  T.push(farbe(new THREE.ConeGeometry(0.032, 0.23, 8).rotateX(Math.PI / 2).translate(0, 1.265, 0.3), 0.85, 0.27, 0.04));
  for (const s of [-1, 1]) { T.push(farbe(new THREE.CylinderGeometry(0.011, 0.018, 0.58, 5).rotateZ(-s * 1.05).translate(s * 0.48, 1.03, 0), 0.09, 0.055, 0.03), farbe(new THREE.CylinderGeometry(0.007, 0.01, 0.17, 4).rotateZ(-s * 0.35).translate(s * 0.64, 1.18, 0), 0.09, 0.055, 0.03)); }
  // Radhelm in Farnlicht mit dunklen Rippen und ein Schal
  T.push(farbe(new THREE.SphereGeometry(0.232, 20, 9, 0, 6.2832, 0, 1.45).scale(1, 0.92, 1.14).translate(0, 1.33, -0.015), 0.56, 0.67, 0.07));
  for (const x of [-0.09, 0, 0.09]) T.push(farbe(new THREE.TorusGeometry(0.232, 0.014, 5, 16, 2.5).rotateZ(0.32).rotateY(Math.PI / 2).scale(1, 0.95, 1.12).translate(x, 1.33 - Math.abs(x) * 0.22, -0.015), 0.03, 0.06, 0.04));
  T.push(farbe(new THREE.TorusGeometry(0.2, 0.048, 8, 20).rotateX(Math.PI / 2).translate(0, 1.09, 0), 0.6, 0.05, 0.04), farbe(new THREE.BoxGeometry(0.1, 0.36, 0.035).rotateX(-0.14).translate(0.12, 0.92, 0.27), 0.6, 0.05, 0.04));
  return mergeGeometries(T);
}

/** Lichterkette: kleine Birnen mit hellem Kern, deckend statt addiert, sonst verschwinden sie vor weißem Schnee. */
const birnenMat = (c) => new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 }, uTime: { value: 0 }, uCol: { value: new THREE.Color().setRGB(...c) } },
  vertexShader: `attribute vec4 aK; varying float vA; varying float vP; uniform float uScale; uniform float uTime;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z; vP = 0.7 + 0.3 * sin(uTime * (1.2 + aK.y * 2.0) + aK.x * 40.0);
      vA = smoothstep(0.5, 2.0, d) * (1.0 - smoothstep(190.0, 260.0, d)); gl_PointSize = clamp(aK.w * uScale / max(0.1, d), 2.2, 60.0); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float vA; varying float vP; uniform vec3 uCol;
    void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float k = smoothstep(0.42, 0.26, d);
      gl_FragColor = vec4(mix(uCol * 1.25, min(uCol + 0.55, vec3(1.6)), smoothstep(0.3, 0.0, d)) * vP, vA * max(k, 0.5 * exp(-d * d * 3.5) * (1.0 - d))); }`,
  transparent: true, depthWrite: false });

const FELD = 90;
/** Wo im Feld k ein Schneemann steht: fest je Welt, knapp neben dem Fahrbereich, nie an Sprüngen. */
export function schneemannPlatz(path, k, seed) {
  if (hash(k, seed % 991 + 3) > 0.62) return null;
  const s = (k + 0.2 + 0.6 * hash(k, 5)) * FELD;
  if (s < 40 || s > (path.fin ?? Infinity) - 25 || (path.features || []).some((f) => s > f.s0 - 9 && s < f.s1 + 14)) return null;
  const p = path.at(s), side = hash(k, 8) < 0.5 ? -1 : 1, u = side * (p.width / 2 + 0.35 + 0.8 * hash(k, 12));
  return { x: p.x + Math.cos(p.heading) * u, z: p.z + Math.sin(p.heading) * u, s, h: p.heading, side };
}

/** Schneemänner mit Radhelm (zerfallen, wenn man hineinfährt) und Lichterketten auf Fichten am Weg. */
export class Winterdeko {
  constructor(scene, terrain, Q) {
    Object.assign(this, { terrain, felder: new Map(), t: 0, sicht: { ultra: 230, high: 190, mid: 150, low: 110, minimal: 80 }[Q.tier] || 150, weg: new Set() });
    this.n = 10; this.o = new THREE.Object3D();
    this.mann = new THREE.InstancedMesh(schneemann(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), this.n);
    this.mann.frustumCulled = false; this.mann.castShadow = Q.shadow > 0; this.mann.count = 0; scene.add(this.mann);
    // Lichter: vier Farben als eigene Punktwolken, Plätze werden je Baum neu belegt
    this.je = Q.tier === 'minimal' ? 24 : 44; this.max = 7;
    this.licht = [[1, 0.62, 0.22], [1, 0.12, 0.06], [0.2, 0.9, 0.25], [0.2, 0.45, 1]].map((c, j) => {
      const m = this.max * this.je, g = new THREE.BufferGeometry(), k = new Float32Array(m * 4);
      for (let i = 0; i < m; i++) k.set([hash(i, j), hash(i, j + 9), 0, 0.42], i * 4);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m * 3).fill(1e6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aK', new THREE.BufferAttribute(k, 4));
      const p = new THREE.Points(g, birnenMat(c)); p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return p;
    });
    this.baeume = new Array(this.max).fill(null);
  }
  /** Lichterkette um den Baum t (Lage, Höhe h, Kronenradius r) auf Platz j. */
  _kette(j, t) {
    this.baeume[j] = t;
    this.licht.forEach((p, c) => {
      const A = p.geometry.attributes.position;
      for (let i = 0; i < this.je; i++) {
        const q = (i * 4 + c + 0.5) / (this.je * 4), a = q * 6.2832 * 8, y = 0.16 + 0.8 * q, r = t.r * (1 - y) * 1.02 + 0.08;
        A.setXYZ(j * this.je + i, t.x + Math.cos(a) * r, t.y + y * t.h, t.z + Math.sin(a) * r);
      }
      A.needsUpdate = true;
    });
  }
  /** trees: Bäume in Trailnähe; je rund 70 m bekommt höchstens einer Lichter. */
  baum(t) {
    if (this.baeume.some((b) => b && Math.hypot(b.x - t.x, b.z - t.z) < 55)) return false;
    let j = this.baeume.indexOf(null);
    if (j < 0) { let d = 90; this.baeume.forEach((b, i) => { const e = b.z - this.z; if (e > 25 || Math.hypot(b.x - this.x, b.z - this.z) > 260) { if (Math.abs(e) > d || j < 0) { d = Math.abs(e); j = i; } } }); }
    if (j < 0) return false;
    this._kette(j, t); return true;
  }
  /** Liefert den gerade umgefahrenen Schneemann oder null. */
  update(dt, pos, path, ps, vel, scale) {
    this.t += dt; this.x = pos.x; this.z = pos.z;
    for (const p of this.licht) { p.material.uniforms.uTime.value = this.t % 1000; p.material.uniforms.uScale.value = scale; }
    if (!path) return null;
    const id = path.id || path.sFork || 0, seed = path.seed || path.line?.seed || 1, k0 = Math.max(0, Math.floor((ps - 40) / FELD)), k1 = Math.floor((ps + this.sicht) / FELD);
    for (const [k, f] of this.felder) if (f && Math.hypot(f.x - pos.x, f.z - pos.z) > this.sicht * 1.3) this.felder.delete(k);
    for (let k = k0; k <= k1; k++) {
      const key = `${id}:${k}`; if (this.felder.has(key)) continue;
      const f = schneemannPlatz(path, k, seed);
      if (f) { f.y = this.terrain.height(f.x, f.z); const S = this.terrain.sample?.(f.x, f.z); if (!Number.isFinite(f.y) || S?.wet || S?.plaza) { this.felder.set(key, null); continue; } }
      this.felder.set(key, f && { ...f, key });
    }
    let n = 0, hit = null; const o = this.o;
    for (const f of this.felder.values()) {
      if (!f || this.weg.has(f.key) || n >= this.n) continue;
      if (vel && Math.hypot(f.x - pos.x, f.z - pos.z) < 0.75 && pos.y - f.y < 2.1 && Math.hypot(vel.x, vel.z) > 1.5) { this.weg.add(f.key); hit = f; continue; }
      o.position.set(f.x, f.y - 0.05, f.z); o.rotation.set(0, -f.h + f.side * 0.5, 0); o.scale.setScalar(0.92 + 0.25 * hash(f.s)); o.updateMatrix(); this.mann.setMatrixAt(n++, o.matrix);
    }
    this.mann.count = n; this.mann.visible = n > 0; this.mann.instanceMatrix.needsUpdate = true;
    return hit;
  }
  /** Neue Fahrt: alle Schneemänner stehen wieder. */
  neu() { this.weg.clear(); }
}

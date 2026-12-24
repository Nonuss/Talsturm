// Menschen (v28): Gäste, Arbeiter und andere Radfahrer aus Microsoft Rocketbox (MIT, public/models/QUELLEN.md), umgewandelt
// mit tools/blender_figuren.py: 24 Figuren nah und fern, alle Bilder in einem Bogen (public/models/menschen).
// Blick nach +z, Füße bei y = 0, Arme hängen. Wer sitzt oder steht, wird einmal im Rechner in zwei Haltungen gebracht
// (A und B), der Shader blendet dazwischen: so bewegen sich viele Menschen mit einem Zeichenaufruf je Gruppe.
// Arbeiter und nahe Radfahrer bekommen ein echtes Skelett.
import * as THREE from 'three';
import { FABRIC, fabricPatch } from './fabric.js';
import { Q } from '../quality.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mulberry32 } from '../mathutil.js';
import { fixNormals } from './normals.js';

const PARENT = { Hips: null, Spine: 'Hips', Chest: 'Spine', Neck: 'Chest', Head: 'Neck' };
for (const s of ['L', 'R']) Object.assign(PARENT, { [`UpperArm${s}`]: 'Chest', [`ForeArm${s}`]: `UpperArm${s}`, [`Hand${s}`]: `ForeArm${s}`, [`Thigh${s}`]: 'Hips', [`Shin${s}`]: `Thigh${s}`, [`Foot${s}`]: `Shin${s}` });
export const BONES = Object.keys(PARENT);
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };   // Hex nach linear
const pick = (r, a) => a[Math.floor(r() * a.length)];
const SHIRT = ['#2f5d62', '#a63d2f', '#d8c9a3', '#3b4a6b', '#7b8f4b', '#e0dcd2', '#c7832e', '#54343f', '#7fa3b0', '#5f6d3a'];
const PANTS = ['#39404a', '#5a5040', '#7b6a4f', '#454b3a', '#8d8778'];
const HELM = ['#eee9dd', '#1c2321', '#c6d64a', '#a63d2f', '#2f5d8a', '#e08a2c'];
const FRAME = ['#b5653a', '#1f3f35', '#2f5d8a', '#c6d64a', '#8f8f8f', '#7a1f2b', '#e3ded2'];

// Kleidung umfärben: Zielfarbe durch mittlere Farbe der Vorlage, nur abdunkeln (Muster und Falten bleiben)
const dye = (mean, hex) => { const t = lin(hex), k = t.map((v, i) => v / Math.max(mean[i], 0.02)), m = Math.max(...k, 1); return k.map((v) => Math.max(0.12, v / m)); };
/** Feste Farben für Trikot, Hose und Helm einer Figur (Hexwerte) */
export const faerben = (fig, top, legs, helm) => ({ fig, helm: lin(helm), top: dye(fig.mean[0], top), legs: dye(fig.mean[1], legs) });
/** Figur und Farben eines Menschen. kind: gast, wanderer, biker, kellner, bau, lift, kind. figs: Verzeichnis der Figuren. */
export function person(figs, kind, seed) {
  const r = mulberry32(seed * 7919 + 13), L = figs.filter((f) => f.kind === kind || (kind === 'gast' && f.kind === 'wanderer'));
  const fig = L[Math.floor(r() * L.length)] || figs[0], one = [1, 1, 1];
  const free = kind === 'gast' || kind === 'biker' || kind === 'wanderer' || kind === 'kind';
  const lum = (m) => m[0] * 0.3 + m[1] * 0.6 + m[2] * 0.1;
  return {
    fig, helm: lin(pick(r, HELM)),
    top: free && lum(fig.mean[0]) > 0.09 && r() < 0.6 ? dye(fig.mean[0], pick(r, SHIRT)) : one,
    legs: free && lum(fig.mean[1]) > 0.07 && r() < 0.5 ? dye(fig.mean[1], pick(r, PANTS)) : one,
  };
}

// Haltungen: hips = Lage der Hüfte, rot = Winkel je Gelenk (x vor und zurück, positiv kippt den Oberkörper nach vorn und
// ein hängendes Glied nach hinten), hand/foot = Ziel (IK). Je Haltung A und B, der Shader blendet dazwischen.
const GRIP = [[0.325, 1.12, 0.83], [-0.325, 1.12, 0.83]];   // Handgelenk, der Griff liegt in der Handfläche
const sit = (o) => ({ hips: [0, 0.6, 0], rot: { Hips: [-0.06, 0, 0], ...o.rot }, foot: { L: [0.12, 0.085, 0.34], R: [-0.12, 0.085, 0.3] }, hand: { L: [0.16, 0.85, 0.36], R: [-0.17, 0.85, 0.36], ...o.hand } });
const stand = (o) => ({ hips: [0, 0.935, 0], rot: { ...o.rot }, foot: { L: [0.13, 0.085, 0.02], R: [-0.12, 0.085, -0.03] }, hand: o.hand || {} });
const ride = (h, lean, dy) => ({ hips: [0, h, 0.2], rot: { Hips: [lean, 0, 0], Spine: [0.12, 0, 0], Neck: [-0.42, 0, 0], Head: [-0.45, 0, 0] },
  hand: { L: GRIP[0], R: GRIP[1] }, foot: { L: [0.125, 0.44, 0.52 + dy], R: [-0.125, 0.44, 0.2 - dy] }, kneeOut: 0.2 });
export const POSES = {
  sitzen: [sit({ rot: { Neck: [0.1, 0.15, 0] } }), sit({ rot: { Neck: [0.05, -0.35, 0], Spine: [0.05, 0, 0] } })],
  trinken: [sit({ rot: { Neck: [0.1, 0.3, 0] } }), sit({ rot: { Neck: [-0.2, 0, 0] }, hand: { R: [-0.06, 1.13, 0.22] } })],
  reden: [sit({ rot: { Neck: [0, 0.5, 0], Spine: [0, 0.12, 0] }, hand: { L: [0.3, 1.02, 0.33] } }), sit({ rot: { Neck: [0.05, 0.35, 0], Spine: [0.06, 0.1, 0] }, hand: { L: [0.2, 1.1, 0.42] } })],
  stehen: [stand({ rot: { Neck: [0, 0.4, 0], UpperArmL: [0.05, 0, 0.1], UpperArmR: [0.05, 0, -0.1] } }), stand({ rot: { Neck: [0.05, -0.3, 0], Spine: [0, -0.08, 0.02], UpperArmL: [0.05, 0, 0.1], UpperArmR: [0.05, 0, -0.1] } })],
  huefte: [stand({ hand: { L: [0.17, 1.0, 0.06], R: [-0.17, 1.0, 0.06] }, rot: { Neck: [0, -0.3, 0] } }), stand({ hand: { L: [0.17, 1.0, 0.06], R: [-0.17, 1.0, 0.06] }, rot: { Neck: [0.05, 0.4, 0], Spine: [0, 0.06, 0] } })],
  glas: [stand({ hand: { R: [-0.14, 1.12, 0.3] }, rot: { Neck: [0, 0.3, 0], UpperArmL: [0.05, 0, 0.1] } }), stand({ hand: { R: [-0.05, 1.42, 0.2] }, rot: { Neck: [-0.15, 0, 0], UpperArmL: [0.05, 0, 0.1] } })],
  foto: [stand({ hand: { L: [0.09, 1.5, 0.38], R: [-0.09, 1.5, 0.38] }, rot: { Neck: [0.05, 0, 0] } }), stand({ hand: { L: [0.09, 1.53, 0.38], R: [-0.09, 1.53, 0.38] }, rot: { Neck: [0, 0.05, 0], Spine: [0, 0.05, 0] } })],
  jubeln: [stand({ hand: { L: [0.3, 1.86, 0.1], R: [-0.3, 1.9, 0.1] }, rot: { Neck: [-0.05, 0.1, 0] } }), stand({ hand: { L: [0.42, 1.7, 0.2], R: [-0.44, 1.72, 0.2] }, rot: { Neck: [0, -0.1, 0], Spine: [0.05, 0, 0] } })],
  zeigen: [stand({ hand: { R: [-0.35, 1.42, 0.5] }, rot: { Neck: [0, -0.3, 0], UpperArmL: [0.05, 0, 0.1] } }), stand({ hand: { R: [-0.3, 1.2, 0.35] }, rot: { Neck: [0, 0.5, 0], UpperArmL: [0.05, 0, 0.1] } })],
  neben: [stand({ hand: { R: [-0.33, 1.06, 0.3] }, rot: { Neck: [0, -0.2, 0], UpperArmL: [0.05, 0, 0.12] } }), stand({ hand: { R: [-0.33, 1.06, 0.3] }, rot: { Neck: [0, 0.6, 0], UpperArmL: [0.05, 0, 0.12] } })],   // rechts steht das Rad
  fahren: [ride(1.13, 0.72, 0), ride(1.03, 0.86, 0)],
  gondel: [{ ...sit({ rot: {}, hand: { L: [0.12, 0.68, 0.3], R: [-0.12, 0.68, 0.3] } }) }, { ...sit({ rot: { Neck: [0, 0.6, 0] }, hand: { L: [0.12, 0.68, 0.3], R: [-0.12, 0.68, 0.3] } }) }],
};

const q1 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), eul = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), mT = new THREE.Matrix4();
const aim = (qOut, parentQ, rest, dir) => { v3.copy(rest).applyQuaternion(parentQ).normalize(); qOut.setFromUnitVectors(v3, v1.copy(dir).normalize()).multiply(parentQ); };

/** Matrizen je Knochen (Weltlage mal Rückweg aus dem Stand) für eine Haltung; J: Gelenke der Figur. out: vorhandene Matrizen. */
export function poseMatrices(pose, J, out) {
  const Q = {}, P = {}, leg = J.ThighL.distanceTo(J.ShinL) + J.ShinL.distanceTo(J.FootL), sole = J.FootL.y - 0.085;
  const foot = (f) => V3([f[0], f[1] + sole, f[2]]);
  let hips = null;
  if (pose.hips) {   // Hüfte nicht höher, als die Beine reichen (Figuren sind verschieden groß)
    hips = V3(pose.hips);
    if (pose.foot) hips.y = Math.min(hips.y, Math.max(...Object.values(pose.foot).map((f) => f[1])) + sole + leg * 0.998 + J.Hips.y - J.ThighL.y);
  }
  const fk = (n) => {
    const p = PARENT[n], e = pose.rot?.[n];
    Q[n] = p ? Q[p].clone() : new THREE.Quaternion();
    if (e) Q[n].multiply(q1.setFromEuler(eul.set(e[0], e[1], e[2], 'YXZ')));
    P[n] = p ? v2.subVectors(J[n], J[p]).applyQuaternion(Q[p]).add(P[p]).clone() : (hips || J.Hips.clone());
  };
  for (const n of BONES) fk(n);
  /** Zwei Glieder auf ein Ziel: a Schulter/Hüfte, b Ellbogen/Knie, c Hand/Fuß. */
  const ik = (a, b, c, target, pole, flat) => {
    const l1 = J[a].distanceTo(J[b]), l2 = J[b].distanceTo(J[c]), d = v2.copy(target).sub(P[a]);
    const L = Math.min(Math.max(d.length(), 0.12), (l1 + l2) * 0.999);
    d.normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const po = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), dir = d.clone();
    const mid = P[a].clone().addScaledVector(dir, x).addScaledVector(po, h), end = P[a].clone().addScaledVector(dir, L);
    const base = Q[PARENT[a]];
    aim(Q[a], base, new THREE.Vector3().subVectors(J[b], J[a]), new THREE.Vector3().subVectors(mid, P[a]));
    P[b] = mid;
    aim(Q[b], Q[a], new THREE.Vector3().subVectors(J[c], J[b]), new THREE.Vector3().subVectors(end, mid));
    P[c] = end; Q[c] = flat ? new THREE.Quaternion() : Q[b].clone();
  };
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    const h = pose.hand?.[s], f = pose.foot?.[s];
    if (h) ik(`UpperArm${s}`, `ForeArm${s}`, `Hand${s}`, V3(h), new THREE.Vector3(x * 0.9, -0.6, -0.6));
    if (f) ik(`Thigh${s}`, `Shin${s}`, `Foot${s}`, foot(f), new THREE.Vector3(x * (pose.kneeOut ?? 0.06), 0.25, 1), true);
  }
  return BONES.map((n, i) => (out ? out[i] : new THREE.Matrix4()).compose(P[n], Q[n], ONE).multiply(mT.makeTranslation(-J[n].x, -J[n].y, -J[n].z)));
}

let loading = null;
/** Figuren, Bildbogen und Rad einmal laden. Rückgabe { figs, white, map, bike } oder null bei Fehler. */
export function loadPeople(base = import.meta.env.BASE_URL) {
  const dir = `${base}models/menschen/`;
  return loading ||= Promise.all([
    fetch(`${dir}figuren.json`).then((r) => r.json()), fetch(`${dir}figuren.bin`).then((r) => r.arrayBuffer()),
    new THREE.TextureLoader().loadAsync(`${dir}${Q.lowq ? 'bogen_klein' : 'bogen'}.webp`), new GLTFLoader().loadAsync(`${base}models/mitrad.glb`),
  ]).then(([dirc, bin, map, g]) => {
    map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const order = dirc.bones.map((n) => BONES.indexOf(n));
    const figs = dirc.figs.map((f) => {
      const lod = {};
      for (const [k, r] of Object.entries(f.lod)) {
        let o = f.off + r.off;
        const take = (T, n) => { const a = new T(bin, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a; };
        const p16 = take(Int16Array, r.n * 3), uv = take(Uint16Array, r.n * 2), nr = take(Int8Array, r.n * 4), si = take(Uint8Array, r.n * 4), sw = take(Uint8Array, r.n * 4), idx = take(Uint16Array, r.i);
        const p = new Float32Array(r.n * 3);
        for (let i = 0; i < p.length; i++) p[i] = p16[i] / 16000;
        fixNormals(p, idx, nr);
        lod[k] = { n: r.n, p, uv, nr, si: si.map((v) => order[v]), sw, idx };
      }
      return { name: f.name, kind: f.kind, mean: f.mean, near: lod.nah, far: lod.fern, J: Object.fromEntries(Object.entries(f.joint).map(([k, v]) => [k, V3(v)])) };
    });
    // Rad: Teile in Spielachsen (x links, z vorn), Reifen stehen auf y = 0
    const bike = {};
    g.scene.traverse((o) => {
      if (o.name.startsWith('P_')) bike[o.name] = new THREE.Vector3(-o.position.x, o.position.y + 0.37, -o.position.z);
      if (!o.isMesh) return;
      const A = o.geometry.attributes, n = A.position.count, p = new Float32Array(n * 3), nr = new Int8Array(n * 4), c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        p[i * 3] = -A.position.getX(i); p[i * 3 + 1] = A.position.getY(i) + 0.37; p[i * 3 + 2] = -A.position.getZ(i);
        nr[i * 4] = -A.normal.getX(i) * 127; nr[i * 4 + 1] = A.normal.getY(i) * 127; nr[i * 4 + 2] = -A.normal.getZ(i) * 127;
        c[i * 3] = A.color.getX(i); c[i * 3 + 1] = A.color.getY(i); c[i * 3 + 2] = A.color.getZ(i);
      }
      bike[o.name] = { n, p, nr, c, idx: o.geometry.index.array };
      o.geometry.dispose();
    });
    return { figs, white: dirc.white.map((v) => Math.round(v * 65535)), map, bike };
  }).catch((e) => { console.warn('Menschen nicht geladen:', e.message || e); return null; });
}

/** Eckpunktfarben einer Figur (Umfärben und Stoffkennzahl im Alphakanal). */
function paint(q, w, C, o = 0) {
  const T = [[1, 1, 1], w.top, w.legs, w.helm, [0.012, 0.014, 0.013]], F = [FABRIC.keiner, FABRIC.jersey, FABRIC.jeans, FABRIC.keiner, FABRIC.keiner];
  for (let i = 0; i < q.n; i++) {
    const f = q.nr[i * 4 + 3], t = T[f];
    for (let k = 0; k < 3; k++) C[(o + i) * 4 + k] = 65535 * t[k];
    C[(o + i) * 4 + 3] = 65535 * F[f];
  }
}
/** Radteil in Farbe (Rahmenlack umgefärbt) */
function paintBike(q, f, C, o = 0) {
  const k0 = lin('#b5653a');
  for (let i = 0; i < q.n; i++) {
    const r = q.c[i * 3], g = q.c[i * 3 + 1], b = q.c[i * 3 + 2], lack = r > 2.2 * g && r > 0.1;
    for (let k = 0; k < 3; k++) C[(o + i) * 4 + k] = 65535 * Math.min(1, lack ? f[k] * r / k0[0] : [r, g, b][k]);
    C[(o + i) * 4 + 3] = 65535;
  }
}
const frameColor = (seed) => { const r = mulberry32(seed * 131 + 7); r(); r(); return lin(pick(r, FRAME)); };

/** Sammelt Menschen und Räder einer Gruppe zu einer Geometrie mit zwei Haltungen. */
export class PeopleBatch {
  constructor(parts, low) { this.parts = parts; this.low = low; this.G = []; this.nv = 0; this.ni = 0; }
  /** g: { x, y, z, rot, scale, kind, seed, pose, gid, bike: false | 'neben' | 'fahren' } */
  add(g) {
    const w = person(this.parts.figs, g.kind, g.seed), q = this.low ? w.fig.far : w.fig.near;
    const pose = POSES[g.pose], MA = poseMatrices(pose[0], w.fig.J), MB = poseMatrices(pose[1], w.fig.J);
    const rnd = mulberry32(g.seed * 131 + 7), info = [g.x, g.z, g.y], anim = [0.25 + rnd() * 0.5, rnd() * 6.28, g.gid ?? -1];
    const c = Math.cos(g.rot), s = Math.sin(g.rot), sc = g.scale ?? 1;
    const out = (P, i, x, y, z) => { P[i] = g.x + (x * c + z * s) * sc; P[i + 1] = g.y + y * sc; P[i + 2] = g.z + (-x * s + z * c) * sc; };
    const nor = (N, i, x, y, z) => { const l = 127 / (Math.hypot(x, y, z) || 1); N[i] = (x * c + z * s) * l; N[i + 1] = y * l; N[i + 2] = (-x * s + z * c) * l; };
    const block = (q, fill) => {
      const b = { n: q.n, idx: q.idx, a: new Float32Array(q.n * 3), b: new Float32Array(q.n * 3), nr: new Int8Array(q.n * 4), c: new Uint16Array(q.n * 4), uv: q.uv, info, anim };
      fill(b); this.G.push(b); this.nv += q.n; this.ni += q.idx.length;
    };
    block(q, (B) => {
      paint(q, w, B.c);
      for (let i = 0; i < q.n; i++) {
        const x = q.p[i * 3], y = q.p[i * 3 + 1], z = q.p[i * 3 + 2], nx = q.nr[i * 4], ny = q.nr[i * 4 + 1], nz = q.nr[i * 4 + 2];
        for (const [M, P] of [[MA, B.a], [MB, B.b]]) {
          let X = 0, Y = 0, Z = 0, NX = 0, NY = 0, NZ = 0;
          for (let k = 0; k < 4; k++) {
            const w = q.sw[i * 4 + k] / 255;
            if (!w) continue;
            const e = M[q.si[i * 4 + k]].elements;
            X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
            if (M === MA) { NX += w * (e[0] * nx + e[4] * ny + e[8] * nz); NY += w * (e[1] * nx + e[5] * ny + e[9] * nz); NZ += w * (e[2] * nx + e[6] * ny + e[10] * nz); }
          }
          out(P, i * 3, X, Y, Z);
          if (M === MA) nor(B.nr, i * 4, NX, NY, NZ);
        }
      }
    });
    if (g.bike) for (const name of ['Rahmen', 'RadV', 'RadH', 'Kurbel']) {
      const q = this.parts.bike[this.low ? `${name}_L` : name], side = g.bike === 'neben';
      block(q, (B) => {
        paintBike(q, frameColor(g.seed), B.c);
        for (let i = 0; i < q.n; i++) {
          // neben: das Rad steht rechts, leicht zum Menschen geneigt, Lenker auf Höhe der Hand
          let x = q.p[i * 3], y = q.p[i * 3 + 1], z = q.p[i * 3 + 2];
          if (side) { x = x - 0.62 - y * -0.1; z -= 0.62; }
          out(B.a, i * 3, x, y, z); out(B.b, i * 3, x, y, z);
          nor(B.nr, i * 4, q.nr[i * 4], q.nr[i * 4 + 1], q.nr[i * 4 + 2]);
        }
      });
    }
  }
  geometry() {
    const a = new Float32Array(this.nv * 3), b = new Float32Array(this.nv * 3), n = new Int8Array(this.nv * 4), c = new Uint16Array(this.nv * 4), uv = new Uint16Array(this.nv * 2), W = this.parts.white;
    const info = new Float32Array(this.nv * 3), anim = new Float32Array(this.nv * 3), idx = new Uint32Array(this.ni);
    let v = 0, k = 0;
    for (const B of this.G) {
      a.set(B.a, v * 3); b.set(B.b, v * 3); n.set(B.nr, v * 4); c.set(B.c, v * 4);
      if (B.uv) uv.set(B.uv, v * 2); else for (let i = 0; i < B.n; i++) { uv[(v + i) * 2] = W[0]; uv[(v + i) * 2 + 1] = W[1]; }
      for (let i = 0; i < B.n; i++) { info.set(B.info, (v + i) * 3); anim.set(B.anim, (v + i) * 3); }
      for (let i = 0; i < B.idx.length; i++) idx[k + i] = B.idx[i] + v;
      v += B.n; k += B.idx.length;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    g.setAttribute('posB', new THREE.BufferAttribute(b, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
    g.setAttribute('foot', new THREE.BufferAttribute(info, 3));
    g.setAttribute('anim', new THREE.BufferAttribute(anim, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    this.G = [];
    return g;
  }
}

// Gemeinsame Werte aller Gruppen: Zeit und bis zu vier umgestoßene Gäste (Kennung, Neigung, Richtung)
export const PEOPLE_U = { uT: { value: 0 }, uJubel: { value: 0 }, uKnock: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(-9, 0, 0, 1)) } };
const patch = (sh) => {
  Object.assign(sh.uniforms, PEOPLE_U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    attribute vec3 posB; attribute vec3 foot; attribute vec3 anim; uniform float uT; uniform float uJubel; uniform vec4 uKnock[4];`)
    .replace('#include <begin_vertex>', `
    float mk = sin(uT * anim.x * 2.0 + anim.y); mk = smoothstep(-0.35, 0.6, mk + 0.25 * sin(uT * anim.x * 5.3 + anim.y * 2.0));
    vec3 transformed = mix(position, posB, mk);
    transformed.y += 0.004 * sin(uT * 1.7 + anim.y) * step(0.6, transformed.y - foot.z);
    transformed.y += uJubel * 0.24 * abs(sin(uT * (4.6 + anim.x * 2.0) + anim.y));   // hüpft beim Jubeln
    for (int i = 0; i < 4; i++) if (uKnock[i].y > 0.0 && abs(anim.z - uKnock[i].x) < 0.5) {   // umgestoßen: um die Füße kippen
      vec3 o = vec3(foot.x, foot.z, foot.y), d = transformed - o, w = vec3(uKnock[i].z, 0.0, uKnock[i].w);
      float a = uKnock[i].y * 1.52, l = dot(d, w);
      transformed = o + d - w * l + w * (l * cos(a) + d.y * sin(a)); transformed.y = o.y + max(0.05, d.y * cos(a) - l * sin(a) * 0.3 + 0.12 * uKnock[i].y);
    }`);
};
/** Material der Menschen: Bildbogen mal Eckpunktfarbe, Haare und Wimpern ausgeschnitten, Gewebe auf der Kleidung. */
function skinMaterial(map, extra) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.78, alphaTest: 0.45, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    fabricPatch(sh, 'color.a');   // Gewebe zuerst, extra ersetzt begin_vertex
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a = texture2D(map, vMapUv).a;\n#include <alphatest_fragment>');
    extra?.(sh);
  };
  m.customProgramCacheKey = () => `menschen-${extra ? 'gruppe' : 'einzeln'}`;
  return m;
}
/** Material für PeopleBatch, dazu das Schattenmaterial mit derselben Bewegung. */
export function peopleMaterial(parts) {
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = patch;
  return { m: skinMaterial(parts.map, patch), depth };
}
export const personMaterial = (parts) => skinMaterial(parts.map);

/** Geometrie eines Radteils für bewegte Räder, Ursprung in at. */
export function bikePart(parts, name, seed, at) {
  const q = parts.bike[name], g = new THREE.BufferGeometry(), p = q.p.slice(), c = new Uint16Array(q.n * 4), uv = new Uint16Array(q.n * 2);
  paintBike(q, frameColor(seed), c);
  for (let i = 0; i < q.n; i++) { p[i * 3] -= at.x; p[i * 3 + 1] -= at.y; p[i * 3 + 2] -= at.z; uv[i * 2] = parts.white[0]; uv[i * 2 + 1] = parts.white[1]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.nr, 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
  g.setIndex(new THREE.BufferAttribute(q.idx, 1));
  return g;
}

/** Mensch mit echtem Skelett: SkinnedMesh, Knochen ohne Drehung im Stand; bones[name] zum Bewegen, J: Gelenke.
 *  farbe: (fig) => feste Farben (faerben). flat: Knochen nebeneinander statt als Kette, ihre Matrizen kommen aus poseMatrices (list). */
export function skinnedPerson(parts, kind, seed, mat, low = false, flat = false, farbe = null) {
  let w = person(parts.figs, kind, seed);
  if (farbe) w = farbe(w.fig);
  const q = low ? w.fig.far : w.fig.near, J = w.fig.J, c = new Uint16Array(q.n * 4);
  paint(q, w, c);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.nr, 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(q.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(q.sw, 4, true));
  g.setIndex(new THREE.BufferAttribute(q.idx, 1));
  const mesh = new THREE.SkinnedMesh(g, mat), bones = {};
  const list = BONES.map((n) => {
    const b = new THREE.Bone(), p = PARENT[n]; b.name = n; bones[n] = b;
    if (flat) { b.matrixAutoUpdate = false; mesh.add(b); return b; }
    b.position.copy(J[n]); if (p) { b.position.sub(J[p]); bones[p].add(b); }
    return b;
  });
  if (!flat) mesh.add(bones.Hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(list), new THREE.Matrix4());
  mesh.frustumCulled = false;
  return { mesh, bones, list, J };
}

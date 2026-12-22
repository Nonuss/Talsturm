// Menschen (v26): Gäste, Arbeiter und andere Radfahrer aus public/models/people.glb (tools/blender_people.py).
// Das Modell besteht aus Teilen (Kopf, Hemd, Hose, Helm ...). Farben je Teil setzt dieses Modul, die Eckpunktfarbe des
// Modells enthält nur Schatten (r), Maske Zweitfarbe (g) und Maske dunkel (b). Blick nach +z, Füße bei y = 0.
// Wer sitzt oder steht, wird einmal im Rechner in zwei Haltungen gebracht (A und B), der Shader blendet dazwischen:
// so bewegen sich viele Menschen mit einem Zeichenaufruf je Gruppe. Arbeiter bekommen ein echtes Skelett.
import * as THREE from 'three';
import { fabricOf, fabricPatch } from './fabric.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mulberry32 } from '../mathutil.js';

/** Gelenke im Stand (Spielachsen: x links positiv, y oben, z vorn) und Elternknochen. */
const JOINT = { Hips: [0, 0.94, 0], Spine: [0, 1.02, 0], Chest: [0, 1.2, 0], Neck: [0, 1.465, -0.005], Head: [0, 1.53, 0.005] };
const PARENT = { Hips: null, Spine: 'Hips', Chest: 'Spine', Neck: 'Chest', Head: 'Neck' };
for (const [s, x] of [['L', 1], ['R', -1]]) {
  Object.assign(JOINT, {
    [`UpperArm${s}`]: [x * 0.178, 1.415, 0], [`ForeArm${s}`]: [x * 0.226, 1.13, -0.012], [`Hand${s}`]: [x * 0.246, 0.878, 0.03],
    [`Thigh${s}`]: [x * 0.09, 0.92, 0], [`Shin${s}`]: [x * 0.1, 0.5, 0.012], [`Foot${s}`]: [x * 0.105, 0.085, -0.015],
  });
  Object.assign(PARENT, { [`UpperArm${s}`]: 'Chest', [`ForeArm${s}`]: `UpperArm${s}`, [`Hand${s}`]: `ForeArm${s}`, [`Thigh${s}`]: 'Hips', [`Shin${s}`]: `Thigh${s}`, [`Foot${s}`]: `Shin${s}` });
}
export const BONES = Object.keys(PARENT);
const INDEX = Object.fromEntries(BONES.map((n, i) => [n, i]));
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const J = Object.fromEntries(Object.entries(JOINT).map(([k, v]) => [k, V3(v)]));

const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };   // Hex nach linear
const pick = (r, a) => a[Math.floor(r() * a.length)];
const SKIN = ['#e3b596', '#d9a583', '#c98f6a', '#a86f4b', '#7d4f35', '#563424', '#ecc4a8'];
const HAIR = ['#2a1d15', '#4a3120', '#7a5330', '#b48a4e', '#8f8a84', '#15110f', '#8a3f1f'];
const SHIRT = ['#2f5d62', '#a63d2f', '#d8c9a3', '#3b4a6b', '#7b8f4b', '#e0dcd2', '#c7832e', '#54343f', '#1f2a2c', '#7fa3b0', '#5f6d3a'];
const PANTS = ['#39404a', '#5a5040', '#23282b', '#7b6a4f', '#454b3a', '#8d8778'];
const SHOE = ['#1d1c1b', '#5b4a3a', '#d6d3cc', '#33454a'];
const HELM = ['#eee9dd', '#1c2321', '#c6d64a', '#a63d2f', '#2f5d8a', '#e08a2c'];
const FRAME = ['#b5653a', '#1f3f35', '#2f5d8a', '#c6d64a', '#8f8f8f', '#7a1f2b', '#e3ded2'];

/** Kleidung: Liste [Teil, Grundfarbe, Zweitfarbe]. kind: gast, wanderer, biker, kellner, bau, lift, kind. */
export function outfit(kind, seed) {
  const r = mulberry32(seed * 7919 + 13), skin = pick(r, SKIN), hair = pick(r, HAIR), shirt = pick(r, SHIRT), pants = pick(r, PANTS), shoe = pick(r, SHOE);
  const o = [['Kopf', skin], ['Augen', '#e8e4dc'], ['Arme', skin], ['Hemd', shirt, shirt], ['Hose', pants, pants], ['Schuhe', shoe, r() < 0.5 ? '#d6d3cc' : '#2a2623']];
  const long = r() < 0.45, set = (n, a, b) => { const q = o.find((x) => x[0] === n); q[1] = a; q[2] = b ?? a; };
  const legs = (l, c = pants) => (l ? o.push(['HoseLang', c, c]) : o.push(['Waden', skin, r() < 0.5 ? '#e2dfd6' : '#33383a']));
  const hairs = () => o.push([pick(r, ['HaarKurz', 'HaarKurz', 'HaarLang', 'HaarZopf']), hair]);
  if (kind === 'biker') {
    set('Hemd', shirt, pick(r, SHIRT));
    legs(false);
    if (r() < 0.75) o.push(['Radhelm', pick(r, HELM), '#1c2321']); else hairs();
    if (r() < 0.45) o.push(['Rucksack', pick(r, ['#23282b', '#3d4a35', '#5a2f28']), '#15181a']);
    if (r() < 0.5) o.push(['Brille', '#111']);
    if (r() < 0.3) o.push(['AermelLang', shirt]);
  } else if (kind === 'wanderer') {
    legs(r() < 0.7);
    if (r() < 0.5) o.push(['Kappe', pick(r, SHIRT), '#2a2f2c']); else hairs();
    if (r() < 0.7) o.push(['Rucksack', pick(r, ['#a63d2f', '#3b4a6b', '#3d4a35']), '#1d2022']);
    if (r() < 0.4) o.push(['AermelLang', shirt]);
  } else if (kind === 'kellner') {
    set('Hemd', '#eeeae0'); set('Hose', '#1e1f21'); set('Schuhe', '#151413', '#151413');
    legs(true, '#1e1f21'); hairs();
    o.push(['Schuerze', '#22392c', '#c6d64a'], ['AermelLang', '#eeeae0']);
  } else if (kind === 'bau') {
    set('Hemd', '#34413a'); set('Hose', '#3a3f3c'); set('Schuhe', '#33261b', '#1a1410');
    legs(true, '#3a3f3c');
    o.push(['Weste', '#ff6a13', '#dfe3dc'], ['Bauhelm', pick(r, ['#f2c230', '#eeeae0'])]);
    if (r() < 0.6) o.push(['AermelLang', '#34413a']);
  } else if (kind === 'lift') {
    set('Hemd', '#1d3a28', '#c6d64a'); set('Hose', '#2b2f2d'); set('Schuhe', '#1d1c1b', '#1d1c1b');
    legs(true, '#2b2f2d');
    o.push(['Weste', '#1d3a28', '#c6d64a'], ['AermelLang', '#1d3a28'], ['Kappe', '#c6d64a', '#1d3a28']);
  } else {
    legs(long); hairs();
    if (r() < 0.25) o.push(['Brille', '#111']);
    if (r() < 0.3) o.push(['AermelLang', shirt]);
  }
  if (kind !== 'kind' && r() < 0.22 && !o.some((x) => x[0] === 'HaarLang' || x[0] === 'HaarZopf')) o.push(['Bart', hair]);
  return o;
}

// Haltungen: hips = Lage der Hüfte, rot = Winkel je Gelenk (x vor und zurück, positiv kippt den Oberkörper nach vorn und
// ein hängendes Glied nach hinten), hand/foot = Ziel (IK). Je Haltung A und B, der Shader blendet dazwischen.
const GRIP = [[0.323, 1.078, 0.905], [-0.323, 1.078, 0.905]];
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

const q1 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), eul = new THREE.Euler();
const aim = (qOut, parentQ, rest, dir) => { v3.copy(rest).applyQuaternion(parentQ).normalize(); qOut.setFromUnitVectors(v3, v1.copy(dir).normalize()).multiply(parentQ); };

/** Matrizen je Knochen (Weltlage mal Rückweg aus dem Stand) für eine Haltung. */
export function poseMatrices(pose) {
  const Q = {}, P = {};
  const fk = (n) => {
    const p = PARENT[n], e = pose.rot?.[n];
    Q[n] = p ? Q[p].clone() : new THREE.Quaternion();
    if (e) Q[n].multiply(q1.setFromEuler(eul.set(e[0], e[1], e[2], 'YXZ')));
    P[n] = p ? v2.subVectors(J[n], J[p]).applyQuaternion(Q[p]).add(P[p]).clone() : (pose.hips ? V3(pose.hips) : J.Hips.clone());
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
    if (f) ik(`Thigh${s}`, `Shin${s}`, `Foot${s}`, V3(f), new THREE.Vector3(x * (pose.kneeOut ?? 0.06), 0.25, 1), true);
  }
  return BONES.map((n) => new THREE.Matrix4().compose(P[n], Q[n], new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-J[n].x, -J[n].y, -J[n].z)));
}

const HAND = new Set(['ForeArmL', 'HandL', 'ForeArmR', 'HandR'].map((n) => INDEX[n])), UPPER = new Set([INDEX.UpperArmL, INDEX.UpperArmR]);
/** Rumpfteile hängen nie an Unterarm oder Hand (im Stand liegen die Hände am Saum), an der Seite auch nicht am Oberarm. */
function freeHem(q) {
  for (let i = 0; i < q.n; i++) {
    const x = Math.abs(q.p[i * 3]), y = q.p[i * 3 + 1], side = y < 1.31 && x < 0.178;
    const body = INDEX[y < 0.98 ? 'Hips' : y < 1.14 ? 'Spine' : 'Chest'], arm = q.p[i * 3] > 0 ? INDEX.UpperArmL : INDEX.UpperArmR;
    for (let k = i * 4; k < i * 4 + 4; k++) {
      if (HAND.has(q.si[k])) q.si[k] = side || y < 1.12 ? body : arm;
      else if (UPPER.has(q.si[k]) && (side || y < 1.08)) q.si[k] = body;
    }
  }
}

let loading = null;
/** Modell einmal laden: Teile mit Knochennummern dieses Moduls, schon in Spielachsen gedreht. null bei Fehler. */
export function loadPeople(base = import.meta.env.BASE_URL) {
  return loading ||= new GLTFLoader().loadAsync(`${base}models/people.glb`).then((g) => {
    const parts = {};
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const A = o.geometry.attributes, n = A.position.count;
      const p = new Float32Array(n * 3), nr = new Float32Array(n * 3), c = new Float32Array(n * 3);
      const bike = o.name.startsWith('RadFern');
      for (let i = 0; i < n; i++) {
        p[i * 3] = -A.position.getX(i); p[i * 3 + 1] = A.position.getY(i) + (bike ? 0.37 : 0); p[i * 3 + 2] = -A.position.getZ(i);
        nr[i * 3] = -A.normal.getX(i); nr[i * 3 + 1] = A.normal.getY(i); nr[i * 3 + 2] = -A.normal.getZ(i);
        c[i * 3] = A.color.getX(i); c[i * 3 + 1] = A.color.getY(i); c[i * 3 + 2] = A.color.getZ(i);
      }
      const part = { n, p, nr, c, idx: o.geometry.index.array };
      if (o.isSkinnedMesh) {
        const map = o.skeleton.bones.map((b) => INDEX[b.name]);
        part.si = new Uint8Array(n * 4); part.sw = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const w = A.skinWeight.getComponent(i, k); part.sw[i * 4 + k] = w; part.si[i * 4 + k] = w > 0 ? map[A.skinIndex.getComponent(i, k)] : 0; }
        if (/^(Hemd|Weste|Schuerze|Rucksack|Hose(?!Lang))/.test(o.name)) freeHem(part);
      }
      parts[o.name] = part;
      o.geometry.dispose();
    });
    return parts;
  }).catch((e) => { console.warn('Menschen nicht geladen:', e.message || e); return null; });
}

/** Farbe eines Eckpunkts aus Schatten und Masken. */
function tint(c, i, a, b, out, o) {
  const ao = c[i * 3], g = c[i * 3 + 1], d = c[i * 3 + 2];
  for (let k = 0; k < 3; k++) out[o + k] = Math.min(65535, Math.round(65535 * ao * ((a[k] + (b[k] - a[k]) * g) * (1 - d) + 0.006 * d)));
}

/** Sammelt Menschen und Räder einer Gruppe zu einer Geometrie mit zwei Haltungen. */
export class PeopleBatch {
  constructor(parts, low) { this.parts = parts; this.low = low; this.G = []; this.nv = 0; this.ni = 0; }
  _part(name) { return (this.low && this.parts[`${name}_L`]) || this.parts[name]; }
  /** g: { x, y, z, rot, scale, kind, seed, pose, gid, bike: false | 'neben' | 'fahren' } */
  add(g) {
    const pose = POSES[g.pose], MA = poseMatrices(pose[0]), MB = poseMatrices(pose[1]);
    const rnd = mulberry32(g.seed * 131 + 7), info = [g.x, g.z, g.y], anim = [0.25 + rnd() * 0.5, rnd() * 6.28, g.gid ?? -1];
    const c = Math.cos(g.rot), s = Math.sin(g.rot), sc = g.scale ?? 1;
    const out = (P, i, x, y, z) => { P[i] = g.x + (x * c + z * s) * sc; P[i + 1] = g.y + y * sc; P[i + 2] = g.z + (-x * s + z * c) * sc; };
    const nor = (N, i, x, y, z) => { const l = 127 / (Math.hypot(x, y, z) || 1); N[i] = (x * c + z * s) * l; N[i + 1] = y * l; N[i + 2] = (-x * s + z * c) * l; };
    const block = (q, fill) => {
      const b = { n: q.n, idx: q.idx, a: new Float32Array(q.n * 3), b: new Float32Array(q.n * 3), nr: new Int8Array(q.n * 4), c: new Uint16Array(q.n * 4), info, anim };
      fill(b); this.G.push(b); this.nv += q.n; this.ni += q.idx.length;
    };
    for (const [name, ca, cb] of outfit(g.kind, g.seed)) {
      const q = this._part(name);
      if (!q) continue;
      const a = lin(ca), b = lin(cb ?? ca), fab = Math.round(65535 * fabricOf(name));
      block(q, (B) => {
        for (let i = 0; i < q.n; i++) {
          const x = q.p[i * 3], y = q.p[i * 3 + 1], z = q.p[i * 3 + 2], nx = q.nr[i * 3], ny = q.nr[i * 3 + 1], nz = q.nr[i * 3 + 2];
          for (const [M, P] of [[MA, B.a], [MB, B.b]]) {
            let X = 0, Y = 0, Z = 0, NX = 0, NY = 0, NZ = 0;
            for (let k = 0; k < 4; k++) {
              const w = q.sw[i * 4 + k];
              if (!w) continue;
              const e = M[q.si[i * 4 + k]].elements;
              X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
              if (M === MA) { NX += w * (e[0] * nx + e[4] * ny + e[8] * nz); NY += w * (e[1] * nx + e[5] * ny + e[9] * nz); NZ += w * (e[2] * nx + e[6] * ny + e[10] * nz); }
            }
            out(P, i * 3, X, Y, Z);
            if (M === MA) nor(B.nr, i * 4, NX, NY, NZ);
          }
          tint(q.c, i, a, b, B.c, i * 4); B.c[i * 4 + 3] = fab;
        }
      });
    }
    if (g.bike) {
      const q = this._part('RadFern'), f = lin(pick(rnd, FRAME)), side = g.bike === 'neben', k0 = lin('#b5653a');
      block(q, (B) => {
        for (let i = 0; i < q.n; i++) {
          // neben: das Rad steht rechts, leicht zum Menschen geneigt, Lenker auf Höhe der Hand
          let x = q.p[i * 3], y = q.p[i * 3 + 1], z = q.p[i * 3 + 2];
          if (side) { x = x - 0.62 - y * -0.1; z -= 0.62; }
          out(B.a, i * 3, x, y, z); out(B.b, i * 3, x, y, z);
          nor(B.nr, i * 4, q.nr[i * 3], q.nr[i * 3 + 1], q.nr[i * 3 + 2]);
          const r = q.c[i * 3], gg = q.c[i * 3 + 1], b = q.c[i * 3 + 2], paint = r > 2.2 * gg && r > 0.1;   // Rahmenlack umfärben
          for (let k = 0; k < 3; k++) { const v = [r, gg, b][k]; B.c[i * 4 + k] = 65535 * Math.min(1, paint ? f[k] * r / k0[0] : v); }
          B.c[i * 4 + 3] = 65535;
        }
      });
    }
  }
  geometry() {
    const a = new Float32Array(this.nv * 3), b = new Float32Array(this.nv * 3), n = new Int8Array(this.nv * 4), c = new Uint16Array(this.nv * 4);
    const info = new Float32Array(this.nv * 3), anim = new Float32Array(this.nv * 3), idx = new Uint32Array(this.ni);
    let v = 0, k = 0;
    for (const B of this.G) {
      a.set(B.a, v * 3); b.set(B.b, v * 3); n.set(B.nr, v * 4); c.set(B.c, v * 4);
      for (let i = 0; i < B.n; i++) { info.set(B.info, (v + i) * 3); anim.set(B.anim, (v + i) * 3); }
      for (let i = 0; i < B.idx.length; i++) idx[k + i] = B.idx[i] + v;
      v += B.n; k += B.idx.length;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    g.setAttribute('posB', new THREE.BufferAttribute(b, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    g.setAttribute('foot', new THREE.BufferAttribute(info, 3));
    g.setAttribute('anim', new THREE.BufferAttribute(anim, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    this.G = [];
    return g;
  }
}

// Gemeinsame Werte aller Gruppen: Zeit und bis zu vier umgestoßene Gäste (Kennung, Neigung, Richtung)
export const PEOPLE_U = { uT: { value: 0 }, uKnock: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(-9, 0, 0, 1)) } };
const patch = (sh) => {
  Object.assign(sh.uniforms, PEOPLE_U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    attribute vec3 posB; attribute vec3 foot; attribute vec3 anim; uniform float uT; uniform vec4 uKnock[4];`)
    .replace('#include <begin_vertex>', `
    float mk = sin(uT * anim.x * 2.0 + anim.y); mk = smoothstep(-0.35, 0.6, mk + 0.25 * sin(uT * anim.x * 5.3 + anim.y * 2.0));
    vec3 transformed = mix(position, posB, mk);
    transformed.y += 0.004 * sin(uT * 1.7 + anim.y) * step(0.6, transformed.y - foot.z);
    for (int i = 0; i < 4; i++) if (uKnock[i].y > 0.0 && abs(anim.z - uKnock[i].x) < 0.5) {   // umgestoßen: um die Füße kippen
      vec3 o = vec3(foot.x, foot.z, foot.y), d = transformed - o, w = vec3(uKnock[i].z, 0.0, uKnock[i].w);
      float a = uKnock[i].y * 1.52, l = dot(d, w);
      transformed = o + d - w * l + w * (l * cos(a) + d.y * sin(a)); transformed.y = o.y + max(0.05, d.y * cos(a) - l * sin(a) * 0.3 + 0.12 * uKnock[i].y);
    }`);
};
/** Material für PeopleBatch, dazu das Schattenmaterial mit derselben Bewegung. */
export function peopleMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { fabricPatch(sh, 'color.a'); patch(sh); };   // Gewebe zuerst, patch ersetzt begin_vertex
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = patch;
  return { m, depth };
}

/** Mensch mit echtem Skelett (Arbeiter): SkinnedMesh, Knochen ohne Drehung im Stand; bones[name] zum Bewegen. */
export function skinnedPerson(parts, kind, seed, mat, low = false) {
  const L = outfit(kind, seed).map(([n, a, b]) => [(low && parts[`${n}_L`]) || parts[n], lin(a), lin(b ?? a), Math.round(65535 * fabricOf(n))]).filter((x) => x[0]);
  const nv = L.reduce((s, x) => s + x[0].n, 0), ni = L.reduce((s, x) => s + x[0].idx.length, 0);
  const p = new Float32Array(nv * 3), nr = new Float32Array(nv * 3), c = new Uint16Array(nv * 4), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint16Array(ni);
  let v = 0, k = 0;
  for (const [q, a, b, fab] of L) {
    p.set(q.p, v * 3); nr.set(q.nr, v * 3); si.set(q.si, v * 4); sw.set(q.sw, v * 4);
    for (let i = 0; i < q.n; i++) { tint(q.c, i, a, b, c, (v + i) * 4); c[(v + i) * 4 + 3] = fab; }
    for (let i = 0; i < q.idx.length; i++) idx[k + i] = q.idx[i] + v;
    v += q.n; k += q.idx.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  const bones = {}, list = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; bones[n] = b; const q = PARENT[n]; b.position.copy(J[n]); if (q) { b.position.sub(J[q]); bones[q].add(b); } return b; });
  const mesh = new THREE.SkinnedMesh(g, mat);
  mesh.add(bones.Hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(list), new THREE.Matrix4());
  mesh.frustumCulled = false;
  return { mesh, bones };
}

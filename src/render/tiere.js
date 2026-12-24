// Modelle für das Leben am Berg (v44): Hirsch, Hirschkuh, Kuh, Vögel, Schmetterling, Gleitschirm, Heißluftballon.
// Körper aus weichen Schläuchen entlang einer Linie (schlauch), alles ein Netz je Art. Bewegung im Shader über das
// Attribut aJ: x, y = Drehpunkt (Höhe, Tiefe), z = Art (0 fest, 1 Bein, 2 bis 3 Hals und Kopf mit Anteil), w = Versatz im Schritt.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

class Netz {
  constructor() { this.p = []; this.c = []; this.j = []; this.i = []; this.J = [0, 0, 0, 0]; }
  punkt(x, y, z, c, w = 1) { this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); const J = this.J; this.j.push(J[0], J[1], J[2] === 2 ? 2 + w : J[2], J[3]); return this.p.length / 3 - 1; }
  /** Schlauch durch die Punkte [x, y, z, Breite, Höhe]; farbe(x, y, z, oben, t) in linear; hals: Anteil der Halsdrehung längs. */
  schlauch(P, seg, farbe, { teile = 3, hals = null } = {}) {
    const n = (P.length - 1) * teile, at = (f) => { const i = Math.min(P.length - 2, Math.floor(f)), t = f - i, g = (k) => P[Math.max(0, Math.min(P.length - 1, k))]; return P[0].map((_, q) => cr(g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q], t)); };
    const quer = P.some((q, i) => i && Math.abs(q[0] - P[i - 1][0]) > 0.7 * Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1], q[2] - P[i - 1][2]));   // läuft seitlich: Ring nach oben ausrichten, sonst nach x
    let vor = -1;
    for (let k = 0; k <= n; k++) {
      const f = k / teile, a = at(f), b = at(Math.min(P.length - 1, f + 0.05)), c = at(Math.max(0, f - 0.05)), T = V(b[0] - c[0], b[1] - c[1], b[2] - c[2]).normalize();
      const S = (quer ? (Math.abs(T.y) > 0.95 ? V(0, 0, 1) : V(0, 1, 0).cross(T)) : V(1, 0, 0).addScaledVector(T, -T.x)).normalize(), U = T.clone().cross(S).normalize(), base = this.p.length / 3, w = hals ? hals(k / n) : 1;
      for (let s = 0; s < seg; s++) {
        const q = s / seg * 6.2832, x = Math.cos(q) * Math.max(0.002, a[3]), y = Math.sin(q) * Math.max(0.002, a[4]);
        const X = a[0] + S.x * x + U.x * y, Y = a[1] + S.y * x + U.y * y, Z = a[2] + S.z * x + U.z * y;
        this.punkt(X, Y, Z, farbe(X, Y, Z, Math.sin(q), k / n), w);
      }
      if (vor >= 0) for (let s = 0; s < seg; s++) { const s1 = (s + 1) % seg; this.i.push(vor + s, vor + s1, base + s, vor + s1, base + s1, base + s); }
      else { const m = this.punkt(a[0], a[1], a[2], farbe(a[0], a[1], a[2], 0, 0), w); for (let s = 0; s < seg; s++) this.i.push(m, base + (s + 1) % seg, base + s); }
      vor = base;
      if (k === n) { const m = this.punkt(a[0], a[1], a[2], farbe(a[0], a[1], a[2], 0, 1), w); for (let s = 0; s < seg; s++) this.i.push(m, base + s, base + (s + 1) % seg); }
    }
    return this;
  }
  kugel(x, y, z, rx, ry, rz, c) { return this.schlauch([[x, y, z - rz, 0.004, 0.004], [x, y, z - rz * 0.6, rx * 0.8, ry * 0.8], [x, y, z, rx, ry], [x, y, z + rz * 0.6, rx * 0.8, ry * 0.8], [x, y, z + rz, 0.004, 0.004]], 8, () => c, { teile: 2 }); }
  flaeche(pts, c) { const b = this.p.length / 3; for (const q of pts) this.punkt(...q, c); for (let k = 1; k < pts.length - 1; k++) this.i.push(b, b + k, b + k + 1); return this; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aJ', new THREE.Float32BufferAttribute(this.j, 4));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.shared = true;
    return g;
  }
}

/** Vierbeiner, Blick +z, Hufe bei y = 0. art: hirsch, hirschkuh, kuh. */
export function vierbeiner(art) {
  const B = new Netz(), kuh = art === 'kuh', H = kuh ? 1.38 : art === 'hirsch' ? 1.2 : 1.05, L = kuh ? 0.86 : 0.62;   // Schulterhöhe, halbe Länge
  const fell = lin(kuh ? '#8a4a26' : '#8c5a34'), hell = lin(kuh ? '#efe9dc' : '#c9a47c'), dunkel = lin(kuh ? '#5c2f1a' : '#4a3220'), huf = lin('#241c16'), spiegel = lin('#e6d3ae');
  const fleck = (x, y, z) => Math.sin(z * 4.1 + x * 2.2 + 0.6) + Math.sin(y * 5.3 - z * 2.3 + (x > 0 ? 1.7 : 0)) * 0.8;
  const rumpf = (x, y, z, o) => {
    if (kuh) return y < H * 0.62 || fleck(x, y, z) > 0.75 ? hell : fell;
    if (z < -L * 0.98 && y > H * 0.62) return spiegel;
    return mix(mix(fell, dunkel, o > 0.75 ? 0.35 : 0), hell, Math.max(0, Math.min(1, -o * 1.1 - 0.35)));
  };
  const by = H * (kuh ? 0.74 : 0.79), w = kuh ? 0.33 : 0.17, h = kuh ? 0.37 : 0.215;
  B.schlauch([[0, by + 0.06, -L * 1.12, w * 0.35, h * 0.4], [0, by + 0.02, -L * 0.95, w * 0.85, h * 0.85], [0, by, -L * 0.45, w, h * 0.98], [0, by - 0.02, 0.05, w * 1.05, h * (kuh ? 1.08 : 0.95)], [0, by - 0.01, L * 0.55, w * 0.98, h * 1.05], [0, by + 0.03, L * 0.92, w * 0.72, h * 0.85], [0, by + 0.07, L * 1.08, w * 0.4, h * 0.5]], 14, rumpf);
  // Beine: Vorderbeine gerade, Hinterbeine mit Sprunggelenk
  const bein = (x, z, hinten, ph) => {
    const q = H * 0.68; B.J = [q, z, 1, ph];
    const r = kuh ? 0.1 : 0.058, dk = kuh ? 0 : 0.55, fb = (X, Y) => (Y < H * 0.065 ? huf : kuh ? (Y > H * 0.56 && fleck(X, Y, z) <= 0.75 ? fell : hell) : mix(fell, dunkel, Y < H * 0.35 ? dk : 0.1));
    if (hinten) B.schlauch([[x, q + 0.05, z, r * 1.35, r * 2.1], [x, H * 0.52, z + 0.03, r * 1.15, r * 1.6], [x, H * 0.37, z - 0.07, r * 0.62, r * 0.85], [x, H * 0.29, z - 0.1, r * 0.5, r * 0.66], [x, H * 0.12, z - 0.05, r * 0.42, r * 0.48], [x, H * 0.05, z - 0.03, r * 0.52, r * 0.62], [x, 0, z, r * 0.6, r * 0.82]], 8, fb);
    else B.schlauch([[x, q + 0.05, z, r * 1.2, r * 1.8], [x, H * 0.5, z, r * 0.85, r * 1.1], [x, H * 0.33, z + 0.01, r * 0.62, r * 0.68], [x, H * 0.27, z, r * 0.5, r * 0.55], [x, H * 0.11, z, r * 0.42, r * 0.46], [x, H * 0.05, z + 0.015, r * 0.52, r * 0.62], [x, 0, z + 0.03, r * 0.6, r * 0.82]], 8, fb);
  };
  for (const s of [-1, 1]) { bein(s * w * 0.62, L * 0.68, false, s > 0 ? 0 : 0.5); bein(s * w * 0.62, -L * 0.72, true, s > 0 ? 3.0 : 3.5); }
  // Hals und Kopf: drehen am Halsansatz
  const ny = by + h * 0.35, nz = L * 0.9; B.J = [ny, nz, 2, 0];
  const ky = kuh ? H * 1.08 : H * 1.36, kz = nz + (kuh ? 0.5 : 0.3), kopf = kuh ? 1.55 : 1, kl = kuh ? 1.2 : 1;
  const gesicht = (x, y, z) => (kuh ? (z > kz + 0.29 ? lin('#d9a794') : hell) : z > kz + 0.235 ? huf : mix(fell, hell, y < ky - 0.03 ? 0.5 : 0.05));
  B.schlauch([[0, by - 0.02, nz - 0.18, w * 0.62, h * 0.85], [0, ny + 0.05, nz + 0.02, w * 0.52, h * 0.66], [0, (ny + ky) / 2, nz + (kz - nz) * 0.55, w * 0.4, h * 0.44], [0, ky, kz, w * 0.36, h * 0.36]], 12, (x, y, z, o) => (kuh ? (y > ky - 0.1 ? hell : fell) : art === 'hirsch' ? mix(fell, dunkel, o < 0 ? 0.75 : 0.35) : mix(fell, hell, Math.max(0, -o * 0.6))), { hals: (t) => Math.min(1, t * 1.6) });
  B.schlauch([[0, ky + 0.015, kz - 0.1, 0.035 * kopf, 0.045 * kopf], [0, ky + 0.025, kz - 0.02, 0.074 * kopf, 0.082 * kopf], [0, ky, kz + 0.1, 0.064 * kopf, 0.072 * kopf], [0, ky - 0.055 * kopf, kz + 0.2 * kl, 0.042 * kopf * kl, 0.046 * kopf * kl], [0, ky - 0.09 * kopf, kz + 0.275 * kl, 0.036 * kopf * kl, 0.034 * kopf * kl], [0, ky - 0.1 * kopf, kz + 0.3 * kl, 0.014, 0.014]], 12, gesicht);
  for (const s of [-1, 1]) {
    B.schlauch([[s * 0.05 * kopf, ky + 0.06 * kopf, kz - 0.05, 0.012, 0.02], [s * 0.13 * kopf, ky + (kuh ? 0.05 : 0.13), kz - 0.07, 0.03 * kopf, 0.012], [s * 0.2 * kopf, ky + (kuh ? 0.02 : 0.19), kz - 0.08, 0.005, 0.004]], 6, () => (kuh ? fell : mix(fell, dunkel, 0.3)));
    B.kugel(s * 0.062 * kopf, ky + 0.028 * kopf, kz + 0.055 * kopf, 0.014 * kopf, 0.015 * kopf, 0.018 * kopf, [0.006, 0.005, 0.004]);
    if (kuh) B.schlauch([[s * 0.08, ky + 0.11, kz - 0.06, 0.028, 0.028], [s * 0.2, ky + 0.16, kz - 0.05, 0.022, 0.022], [s * 0.25, ky + 0.28, kz - 0.01, 0.006, 0.006]], 6, () => lin('#cfc4a8'));
    if (art === 'hirsch') {
      const g = lin('#6d5236'), spitz = lin('#d8c7a4'), fg = (x, y) => (y > ky + 0.62 ? spitz : g), st = (a, m, b) => B.schlauch([[...a, 0.018, 0.018], [...m, 0.014, 0.014], [...b, 0.004, 0.004]], 5, fg, { teile: 2 });
      B.schlauch([[s * 0.04, ky + 0.08, kz - 0.03, 0.024, 0.024], [s * 0.16, ky + 0.28, kz - 0.14, 0.02, 0.02], [s * 0.3, ky + 0.52, kz - 0.13, 0.017, 0.017], [s * 0.27, ky + 0.78, kz + 0.02, 0.006, 0.006]], 6, fg);
      st([s * 0.055, ky + 0.12, kz - 0.05], [s * 0.1, ky + 0.16, kz + 0.1], [s * 0.12, ky + 0.3, kz + 0.17]); st([s * 0.18, ky + 0.32, kz - 0.14], [s * 0.24, ky + 0.36, kz + 0.02], [s * 0.26, ky + 0.5, kz + 0.08]); st([s * 0.29, ky + 0.55, kz - 0.12], [s * 0.36, ky + 0.64, kz - 0.2], [s * 0.37, ky + 0.78, kz - 0.2]);
    }
  }
  if (kuh) { B.schlauch([[0.13, ny + 0.02, nz + 0.12, 0.02, 0.03], [0.17, ny - 0.14, nz + 0.2, 0.012, 0.03], [0, ny - 0.24, nz + 0.26, 0.012, 0.03], [-0.17, ny - 0.14, nz + 0.2, 0.012, 0.03], [-0.13, ny + 0.02, nz + 0.12, 0.02, 0.03]], 6, () => lin('#4a2416')); B.schlauch([[0, ny - 0.22, nz + 0.27, 0.05, 0.045], [0, ny - 0.32, nz + 0.27, 0.07, 0.06], [0, ny - 0.38, nz + 0.27, 0.095, 0.08], [0, ny - 0.39, nz + 0.27, 0.02, 0.02]], 9, () => lin('#c79a3a')); }
  // Schwanz (Kuh: lang mit Quaste, Hirsch: kurz), Euter
  B.J = [0, 0, 0, 0];
  if (kuh) { B.schlauch([[0, by + 0.24, -L * 1.06, 0.035, 0.035], [0.02, by + 0.02, -L * 1.2, 0.022, 0.022], [0.03, H * 0.42, -L * 1.2, 0.016, 0.016], [0.03, H * 0.32, -L * 1.2, 0.045, 0.045], [0.03, H * 0.2, -L * 1.2, 0.006, 0.006]], 6, (x, y) => (y < H * 0.4 ? hell : fell)); B.kugel(0, by - 0.37, -L * 0.5, 0.15, 0.11, 0.17, lin('#d9a794')); }
  else B.schlauch([[0, by + 0.13, -L * 1.06, 0.035, 0.025], [0, by + 0.03, -L * 1.17, 0.03, 0.022], [0, by - 0.06, -L * 1.17, 0.006, 0.006]], 6, () => mix(fell, dunkel, 0.4));
  return B.geo();
}

const GELENK = `attribute vec4 aJ; attribute vec4 aS;
vec3 gelenk(vec3 p, bool ort){ float a = 0.0; float t = aS.x + aJ.w;
  if (aJ.z > 1.5) a = aS.z * (aJ.z - 2.0);
  else if (aJ.z > 0.5) { a = aS.y * sin(t) * 0.85; if (ort) { float k = clamp(1.0 - p.y / (aJ.x * 0.62), 0.0, 1.0); p.y += aS.y * max(0.0, cos(t)) * 0.22 * k; p.z -= aS.y * max(0.0, cos(t)) * 0.25 * k; } }
  if (a == 0.0) return p; vec2 q = ort ? vec2(p.y - aJ.x, p.z - aJ.y) : p.yz; float c = cos(a), s = sin(a);
  q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); return vec3(p.x, ort ? q + aJ.xy : q); }`;
/** Material mit Gelenken; aS je Tier: Schrittlage, Lauf 0 bis 1, Kopfwinkel (positiv nach unten). */
export function tierMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const p = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${GELENK}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = gelenk(objectNormal, false);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = gelenk(transformed, true);'); };
  m.onBeforeCompile = p; m.customProgramCacheKey = () => 'tier';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${GELENK}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = gelenk(transformed, true);'); };
  return { m, depth };
}

/** Vogel mit zwei Gliedern je Flügel; art: greif (breite Schwingen) oder klein. Spannweite rund 2 (wird skaliert), Blick +z. */
export function vogel(art) {
  const B = new Netz(), g = art === 'greif', o = lin(g ? '#4a3524' : '#2c2a28'), u = lin(g ? '#b98f5c' : '#8d8478'), sp = lin('#1c1512');
  B.schlauch([[0, 0, -0.42, 0.03, 0.02], [0, 0.01, -0.2, 0.075, 0.07], [0, 0, 0.08, 0.1, 0.1], [0, 0.03, 0.3, 0.06, 0.065], [0, 0.03, 0.4, 0.045, 0.045], [0, 0.0, 0.5, 0.004, 0.004]], 7, (x, y, z, q) => (z > 0.42 ? lin('#d8a53a') : q < -0.2 ? u : o), { teile: 2 });
  B.flaeche([[0, 0.02, -0.25], [0.14, 0.02, -0.62], [0, 0.02, -0.58], [-0.14, 0.02, -0.62]], g ? lin('#8a4b2a') : o);
  const fl = (s) => { for (const [a, b, z0, z1, z2, z3, c0, c1] of [[0.05, 0.5, 0.16, -0.17, 0.2, -0.19, o, mix(o, u, 0.35)], [0.5, 1.0, 0.2, -0.19, 0.03, g ? -0.16 : -0.1, mix(o, u, 0.35), sp]]) { const n = B.p.length / 3; B.punkt(s * a, 0.03, z0, c0); B.punkt(s * a, 0.03, z1, c0); B.punkt(s * b, 0.03, z2, c1); B.punkt(s * b, 0.03, z3, c1); B.i.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); } };
  fl(1); fl(-1);
  return B.geo();
}
/** Schmetterling: vier Flügel, Muster über Eckpunktfarben hell (die Farbe kommt je Tier dazu). */
export function falter() {
  const B = new Netz(), w = [1, 1, 1], d = [0.05, 0.04, 0.04];
  B.schlauch([[0, 0, -0.5, 0.03, 0.03], [0, 0, 0, 0.06, 0.06], [0, 0, 0.4, 0.02, 0.02]], 5, () => d, { teile: 1 });
  for (const s of [-1, 1]) for (const P of [[[0.03, 0.2], [0.55, 0.75], [1, 0.72], [0.92, 0.2], [0.4, 0]], [[0.03, 0], [0.55, 0.02], [0.78, -0.3], [0.5, -0.72], [0.12, -0.4]]]) {
    const m = B.punkt(s * 0.42, 0, P[0][1] > 0.1 ? 0.35 : -0.25, w), n = B.p.length / 3; P.forEach(([x, z], i) => B.punkt(s * x, 0, z, i > 0 && i < 4 ? d : w));
    for (let i = 0; i < 5; i++) B.i.push(m, n + i, n + (i + 1) % 5);
  }
  return B.geo();
}
/** Flügelschlag im Shader: aF je Tier = Lage im Schlag, Ausschlag (Bogenmaß), Grundstellung; glieder: äußerer Flügel hängt nach. */
export function flatterMat(glieder) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aF;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float x = abs(transformed.x); if (x > ${glieder ? '0.045' : '0.025'}) { float sg = sign(transformed.x); float a = aF.z + aF.y * sin(aF.x);
  ${glieder ? 'float b = a + aF.y * 0.9 * sin(aF.x - 1.1); float i = min(x, 0.5), e = max(0.0, x - 0.5); transformed.y += sin(a) * i + sin(b) * e; transformed.x = sg * (cos(a) * i + cos(b) * e);' : 'transformed.y += sin(a) * x; transformed.x = sg * cos(a) * x;'} } }`);
  };
  m.customProgramCacheKey = () => `flatter${glieder}`;
  return m;
}

const FARBEN = [['#c6d64a', '#17211b', '#eee9dd'], ['#d64933', '#f2efe6', '#22405e'], ['#e0a92e', '#7a1f2b', '#eee9dd'], ['#2f7d8a', '#eee9dd', '#e07a3a'], ['#6a4a8c', '#e8c84a', '#eee9dd']];
/** Heißluftballon, 21 m hoch, Korbboden bei y = 0. Rückgabe { huelle, korb }. */
export function ballon(k) {
  const F = FARBEN[k % FARBEN.length].map(lin), P = [], I = [], n = 48, prof = [[1.3, 4.4], [2.5, 6.3], [4.6, 8.7], [6.6, 11.3], [7.75, 14], [7.7, 16.4], [6.6, 18.7], [4.4, 20.4], [2, 21.1], [0.01, 21.25]], m = 36;
  const at = (f, q) => { const i = Math.min(prof.length - 2, Math.floor(f)), g = (j) => prof[Math.max(0, Math.min(prof.length - 1, j))][q]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), f - i); };
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
    const f = j / m * (prof.length - 1), a = i / n * 6.2832, bauch = 1 + 0.022 * Math.abs(Math.sin(a * 12)), r = Math.max(0.01, at(f, 0)) * bauch, y = at(f, 1);
    P.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  let h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setIndex(I); h.computeVertexNormals(); h = h.toNonIndexed();
  // Farbe je Dreieck, damit die Bahnen scharf bleiben: senkrecht oder als Spirale entlang der Diagonale
  const C = new Float32Array(h.attributes.position.count * 3);
  for (let j = 0, t = 0; j < m; j++) for (let i = 0; i < n; i++) for (let d = 0; d < 2; d++, t++) { const f = j > m - 5 ? F[1] : F[Math.floor((k % 2 ? i : i + j + d + 2 * m) / 4) % 3]; for (let q = 0; q < 3; q++) C.set(f, (t * 3 + q) * 3); }
  h.setAttribute('color', new THREE.BufferAttribute(C, 3)); h.computeBoundingSphere();
  const B = new Netz(), korb = lin('#8a6236'), seil = lin('#3a332c');
  B.schlauch([[0, 0, 0, 0.62, 0.62], [0, 0.55, 0, 0.72, 0.72], [0, 1.1, 0, 0.78, 0.78], [0, 1.14, 0, 0.7, 0.7]], 12, (x, y) => (y > 1.02 ? lin('#4a2c18') : korb));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, c = Math.cos(a), s = Math.sin(a); B.schlauch([[c * 0.72, 1.1, s * 0.72, 0.02, 0.02], [c * 1.3, 4.45, s * 1.3, 0.02, 0.02]], 4, () => seil, { teile: 1 }); }
  for (const [x, z, c] of [[0.25, 0.1, '#a63d2f'], [-0.25, -0.15, '#2f5d62']]) B.kugel(x, 1.45, z, 0.2, 0.38, 0.16, lin(c)).kugel(x, 1.92, z, 0.11, 0.14, 0.12, lin('#d9a582'));
  B.schlauch([[0, 2.5, 0, 0.14, 0.14], [0, 2.8, 0, 0.18, 0.18]], 8, () => lin('#9a9a98'), { teile: 1 });
  return { huelle: h, korb: B.geo() };
}
/** Gleitschirm mit Pilot, Spannweite 11 m, Pilot bei y = 0, Blick +z. */
export function schirm(k) {
  const F = FARBEN[(k * 2 + 1) % FARBEN.length].map(lin), B = new Netz(), n = 28, prof = [[0.75, 0], [0.62, 0.2], [0.2, 0.3], [-0.6, 0.18], [-1.25, 0.02], [-0.6, -0.02], [0.2, -0.06], [0.62, -0.07]], m = prof.length;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2 - 1, a = t * 0.98, R = 6.2, tief = Math.sqrt(Math.max(0.02, 1 - t * t * 0.9)), dick = 1 + 0.25 * Math.cos(i * Math.PI);
    prof.forEach(([z, y], q) => { const r = R + y * tief * dick; B.punkt(Math.sin(a) * r, Math.cos(a) * r + 0.6, z * tief - t * t * 0.35, q > 4 ? mix(F[0], F[2], 0.5) : Math.abs(t) > 0.72 ? F[1] : z > 0.4 ? F[2] : F[0]); });
    if (i) for (let q = 0; q < m; q++) { const q1 = (q + 1) % m, a0 = (i - 1) * m, b0 = i * m; B.i.push(a0 + q, b0 + q, a0 + q1, a0 + q1, b0 + q, b0 + q1); }
  }
  for (const t of [-0.9, -0.6, -0.3, 0.3, 0.6, 0.9]) for (const z of [0.4, -0.7]) { const a = t * 0.98; B.schlauch([[Math.sign(t) * 0.25, 0.55, 0, 0.012, 0.012], [Math.sin(a) * 6.15, Math.cos(a) * 6.15 + 0.6, z, 0.012, 0.012]], 3, () => lin('#c9c6bd'), { teile: 1 }); }
  B.schlauch([[0, 0.55, -0.35, 0.1, 0.12], [0, 0.35, -0.2, 0.24, 0.3], [0, 0.15, 0.2, 0.22, 0.22], [0, 0.1, 0.8, 0.14, 0.14], [0, 0.12, 1.25, 0.05, 0.08]], 8, (x, y, z) => (z > 0.3 ? lin('#22262a') : F[1])).kugel(0, 0.86, -0.12, 0.14, 0.16, 0.16, F[2]);
  return B.geo();
}
export { FARBEN };

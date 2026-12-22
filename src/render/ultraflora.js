// Ultra-Bäume aus Fotokarten (CC0, ambientCG LeafSet019 Nadelzweige, LeafSet023 Blätter), im Spiel gebaut:
// Fichte: Stamm, dunkler Kern gegen Durchblick, Quirle aus hängenden Zweigkarten (je zwei gekreuzt), unten länger.
// Buche: Stamm mit Hauptästen, dunkler Kern, Blattbüschel als Karten auf einer Kronenhülle. Die Büscheltextur wird
// beim Laden aus einzelnen Blättern zusammengesetzt. Normalen der Karten zeigen halb von der Kronenmitte weg,
// so wirkt die Krone wie ein Volumen. Maße wie die bisherigen Modelle (Kollision und Abstände bleiben).
import * as THREE from 'three';

const DIMS = { TreeA: [11.6, 2.9], TreeB: [8.6, 2.6], TreeC: [14.6, 3.3], BeechA: [16.9, 7.2], BeechB: [14.2, 6.0] };
const BARK = [0.3, 0.22, 0.16], CORE_F = [0.012, 0.026, 0.016], CORE_B = [0.02, 0.04, 0.012];
// Zweige im Nadelbild (u0, v0, u1, v1), Ansatz rechts, Spitze links
const SPRAYS = [[0.15, 0.13, 0.86, 0.38], [0.17, 0.41, 0.84, 0.65], [0.32, 0.70, 0.68, 0.87]];
// einzelne Blätter im Blattbild (x0, y0, x1, y1 in Bildkoordinaten), Stiel links
const LEAVES = [[0.12, 0.1, 0.48, 0.34], [0.52, 0.08, 0.92, 0.36], [0.12, 0.37, 0.48, 0.62], [0.5, 0.37, 0.92, 0.63], [0.12, 0.64, 0.48, 0.9], [0.52, 0.64, 0.92, 0.9]];

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** Farbe und Deckkraft zu einem Bild verbinden */
function rgba(col, alpha, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(alpha, 0, 0, w, h);
  const a = cx.getImageData(0, 0, w, h).data;
  cx.drawImage(col, 0, 0, w, h);
  const im = cx.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) d[i + 3] = a[i];
  cx.putImageData(im, 0, 0);
  return cv;
}

/** Blattbüschel: 34 Blätter strahlenförmig um einen Zweig, dazu dünne Zweige */
function cluster(leafCv) {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const cx = cv.getContext('2d'), r = rng(7), W = leafCv.width, H = leafCv.height;
  cx.strokeStyle = '#4a3a28'; cx.lineWidth = 4; cx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = -0.4 + i * 0.75 + r() * 0.3; cx.beginPath(); cx.moveTo(S / 2, S / 2); cx.lineTo(S / 2 + Math.cos(a) * S * 0.38, S / 2 + Math.sin(a) * S * 0.38); cx.stroke(); }
  for (let i = 0; i < 34; i++) {
    const L = LEAVES[i % LEAVES.length], a = r() * Math.PI * 2, d = S * (0.08 + 0.3 * Math.sqrt(r())), sz = S * (0.16 + 0.07 * r());
    cx.save();
    cx.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d);
    cx.rotate(a + (r() - 0.5) * 0.9);
    const sw = (L[2] - L[0]) * W, sh = (L[3] - L[1]) * H;
    cx.globalAlpha = 1;
    cx.filter = `brightness(${0.7 + 0.45 * r()}) saturate(${0.8 + 0.3 * r()})`;
    cx.drawImage(leafCv, L[0] * W, L[1] * H, sw, sh, -sz * 0.1, -sz * 0.5 * sh / sw, sz, sz * sh / sw);
    cx.restore();
  }
  return cv;
}

/** Texturen der Bäume aus den geladenen Bildern */
export function floraTextures(imgs, aniso) {
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const nadel = rgba(imgs.nadelCol, imgs.nadelAlpha, 1024, 1024), laub = rgba(imgs.laubCol, imgs.laubAlpha, 1024, 1024);
  return { nadel: tex(nadel), laub: tex(cluster(laub)) };
}

// ---------- Geometrie ----------
class Builder {
  constructor(uv = false) { this.p = []; this.n = []; this.c = []; this.uv = uv ? [] : null; this.i = []; }
  vert(p, n, c, uv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); if (this.uv) this.uv.push(uv[0], uv[1]); return this.p.length / 3 - 1; }
  geo(cls) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (cls != null) {   // Klassen je Eckpunkt wie ultra.js (Stamm 5, Kern 6)
      const a = new Float32Array(this.p.length / 3);
      for (let i = 0; i < a.length; i++) { const r = this.c[i * 3], g = this.c[i * 3 + 1]; a[i] = r > g ? 5 : r + g < 0.1 ? 0 : 6; }   // Kern ohne Durchleuchten
      g.setAttribute('mcls', new THREE.BufferAttribute(a, 1));
    }
    g.setIndex(this.i);
    g.computeBoundingSphere();
    g.userData.shared = true;
    return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Kegelstumpf von a nach b (Stamm, Ast, Kern) */
function tube(B, a, b, ra, rb, seg, col) {
  const ax = b.clone().sub(a), up = ax.clone().normalize(), t = Math.abs(up.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(up, t).normalize(), w = new THREE.Vector3().crossVectors(up, u);
  const base = B.p.length / 3;
  for (let i = 0; i <= seg; i++) {
    const f = (i / seg) * Math.PI * 2, d = u.clone().multiplyScalar(Math.cos(f)).addScaledVector(w, Math.sin(f));
    B.vert(a.clone().addScaledVector(d, ra), d, col); B.vert(b.clone().addScaledVector(d, rb), d, col);
  }
  for (let i = 0; i < seg; i++) { const k = base + i * 2; B.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
}

/** Ellipsoid (dunkler Kern einer Krone) */
function blob(B, c, rx, ry, rz, col, seg = 10) {
  const base = B.p.length / 3, rows = 6;
  for (let j = 0; j <= rows; j++) {
    const th = (j / rows) * Math.PI;
    for (let i = 0; i <= seg; i++) {
      const f = (i / seg) * Math.PI * 2, n = V(Math.sin(th) * Math.cos(f), Math.cos(th), Math.sin(th) * Math.sin(f));
      B.vert(V(c.x + n.x * rx, c.y + n.y * ry, c.z + n.z * rz), n, col);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const k = base + j * (seg + 1) + i, k2 = k + seg + 1; B.i.push(k, k2, k + 1, k + 1, k2, k2 + 1); }
}

/** Karte: Ansatz p, Richtung d (Länge L), Breite W quer in Richtung s, Bildausschnitt r; Normale halb zur Kronenmitte hinaus */
function card(B, p, d, s, L, W, r, center, flipU = false, bend = 0) {
  const tip = p.clone().addScaledVector(d, L);
  const mid = p.clone().addScaledVector(d, L * 0.5); mid.y -= bend * 0.5;
  tip.y -= bend;
  const cn = new THREE.Vector3().crossVectors(d, s).normalize();
  const nrm = (q) => { const o = q.clone().sub(center); o.y *= 0.6; return o.normalize().multiplyScalar(0.75).addScaledVector(cn, cn.dot(o) >= 0 ? 0.25 : -0.25).normalize(); };
  const base = B.p.length / 3, hw = W / 2, col = B.cardCol || [1, 1, 1];
  const [u0, v0, u1, v1] = r, uA = flipU ? u0 : u1, uB = flipU ? u1 : u0, um = (u0 + u1) / 2;
  const pts = [[p, uA], [mid, um], [tip, uB]];
  for (const [q, u] of pts) {
    B.vert(q.clone().addScaledVector(s, -hw), nrm(q), col, [u, 1 - v1]);
    B.vert(q.clone().addScaledVector(s, hw), nrm(q), col, [u, 1 - v0]);
  }
  for (let k = 0; k < 2; k++) { const a = base + k * 2; B.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}

function fir(name, seed) {
  const [H, R] = DIMS[name], r = rng(seed), T = new Builder(), L = new Builder(true), C = V(0, H * 0.45, 0);
  tube(T, V(0, -0.4, 0), V(0, H * 0.96, 0), 0.22 * H / 12, 0.03, 7, BARK);
  // Kern: dunkler Kegel aus zwei Stufen gegen Durchblick
  tube(T, V(0, 1.4, 0), V(0, H * 0.55, 0), R * 0.42, R * 0.24, 8, CORE_F);
  tube(T, V(0, H * 0.55, 0), V(0, H * 0.9, 0), R * 0.24, 0.05, 8, CORE_F);
  const y0 = 0.9, n = Math.round((H - y0) / 0.42);
  for (let w = 0; w < n; w++) {
    const y = y0 + (w + r() * 0.4) * (H - y0) / n, h = (y - y0) / (H - y0);
    const len = Math.max(0.35, R * 1.05 * Math.pow(1 - h, 0.85) + 0.25);
    const cnt = h > 0.85 ? 4 : 6, a0 = r() * Math.PI * 2;
    for (let i = 0; i < cnt; i++) {
      const a = a0 + (i / cnt) * Math.PI * 2 + (r() - 0.5) * 0.5, out = V(Math.cos(a), 0, Math.sin(a));
      const droop = -0.15 - 0.35 * (1 - h) * r(), d = out.clone().setY(droop).normalize();
      const p = V(out.x * 0.12, y, out.z * 0.12), side = V(-out.z, 0, out.x), sp = SPRAYS[(w + i) % 3];
      const W = len * (0.55 + 0.2 * r()), sh = 0.6 + 0.24 * r() + 0.16 * h;
      L.cardCol = [sh * 1.12, sh * 1.06, sh * 0.9];   // Fichte: dunkles, natürliches Grün
      card(L, p, d, side, len, W, sp, C, false, len * 0.18);
      const s2 = side.clone().multiplyScalar(0.5).add(V(0, 0.85, 0)).normalize();   // gekreuzt, leicht aufgestellt
      card(L, p, d, s2, len * 0.92, W * 0.8, SPRAYS[(w + i + 1) % 3], C, true, len * 0.15);
    }
  }
  return { trunk: T.geo(true), leaf: L.geo() };
}

function beech(name, seed) {
  const [H, R] = DIMS[name], r = rng(seed), T = new Builder(), L = new Builder(true);
  const c = V(0, H * 0.62, 0), ry = H * 0.36, bole = H * 0.32;
  tube(T, V(0, -0.35, 0), V(0, bole, 0), 0.38 * H / 16, 0.3 * H / 16, 9, BARK);
  const limbs = 4 + Math.floor(r() * 2), tips = [];
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * Math.PI * 2 + r() * 0.6, rr = R * (0.45 + 0.25 * r());
    const tip = V(Math.cos(a) * rr, c.y + ry * (0.1 + 0.5 * r()), Math.sin(a) * rr);
    const mid = V(tip.x * 0.4, bole + (tip.y - bole) * 0.45, tip.z * 0.4);
    tube(T, V(0, bole - 0.3, 0), mid, 0.2 * H / 16, 0.13 * H / 16, 6, BARK);
    tube(T, mid, tip, 0.13 * H / 16, 0.04, 5, BARK);
    tips.push(tip);
  }
  blob(T, c, R * 0.58, ry * 0.62, R * 0.58, CORE_B);
  const FULL = [0, 0, 1, 1];
  for (let i = 0; i < 230; i++) {
    // Punkt auf der Hülle, oben dichter; unten offen (Stamm sichtbar)
    let x, y, z;
    do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1 || y < -0.75);
    const k = 0.72 + 0.28 * Math.sqrt(r()), q = V(x, y, z).normalize().multiplyScalar(k);
    const p = V(c.x + q.x * R, c.y + q.y * ry, c.z + q.z * R);
    const out = q.clone().normalize(), d = V(r() - 0.5, r() - 0.5, r() - 0.5).addScaledVector(out, 0.6).normalize();
    const side = new THREE.Vector3().crossVectors(d, V(r() - 0.5, 1, r() - 0.5)).normalize();
    const sz = 1.9 + 1.1 * r(), sh = 0.62 + 0.3 * r() + 0.25 * (q.y * 0.5 + 0.5);
    L.cardCol = [sh, sh, sh * 0.92];
    card(L, p.clone().addScaledVector(d, -sz * 0.5), d, side, sz, sz, FULL, c, r() < 0.5);
  }
  return { trunk: T.geo(true), leaf: L.geo() };
}

/** Alle Ultra-Bäume: { TreeA: { trunk, leaf }, ... } */
export function floraModels() {
  const out = {};
  for (const [k, s] of [['TreeA', 11], ['TreeB', 23], ['TreeC', 37]]) out[k] = fir(k, s);
  for (const [k, s] of [['BeechA', 51], ['BeechB', 67]]) out[k] = beech(k, s);
  return out;
}

/** Material der Karten (Nadeln oder Laub): Ausschnitt per Alphatest, beidseitig, Licht scheint im Gegenlicht durch */
export function leafMaterial(map, sunDir, sunCol = new THREE.Color(1.0, 0.86, 0.66)) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, vertexColors: true });
  const uni = { uSunDir: { value: sunDir.clone().normalize() }, uSunCol: { value: sunCol } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 lw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n lw = instanceMatrix * lw;\n#endif\n vLW = (modelMatrix * lw).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;\nuniform vec3 uSunDir;\nuniform vec3 uSunCol;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 vd = normalize(vLW - cameraPosition); float tr = pow(max(0.0, dot(vd, uSunDir)), 4.0);
  totalEmissiveRadiance += diffuseColor.rgb * uSunCol * (0.32 * tr + 0.05); }`);
  };
  m.customProgramCacheKey = () => 'ultraLeaf';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.45 });
  return { mat: m, depth };
}

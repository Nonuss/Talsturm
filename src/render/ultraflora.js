// Ultra-Bäume aus Fotokarten (CC0, ambientCG LeafSet019 Nadelzweige, LeafSet023 Blätter), im Spiel gebaut:
// Fichte: Stamm, dunkler Kern gegen Durchblick, Quirle aus hängenden Zweigkarten (je zwei gekreuzt), unten länger.
// Laubbäume stehen in laubbaum.js, ihre Büscheltextur wird hier aus einzelnen Blättern zusammengesetzt. Normalen der Karten zeigen halb von der Kronenmitte weg,
// so wirkt die Krone wie ein Volumen. Maße wie die bisherigen Modelle (Kollision und Abstände bleiben).
import { M } from '../game/mood.js';
import * as THREE from 'three';
import { Builder, V, tube, card, rng, DIMS, BARK } from './florakit.js';

const CORE_F = [0.014, 0.034, 0.016];
// Zweige im Nadelbild (u0, v0, u1, v1), Ansatz rechts, Spitze links
const SPRAYS = [[0.03, 0.02, 0.94, 0.36], [0.06, 0.38, 0.91, 0.69], [0.28, 0.72, 0.72, 0.94]];
// einzelne Blätter im Blattbild (x0, y0, x1, y1 in Bildkoordinaten), Stiel links
const LEAVES = [[0.12, 0.1, 0.48, 0.34], [0.52, 0.08, 0.92, 0.36], [0.12, 0.37, 0.48, 0.62], [0.5, 0.37, 0.92, 0.63], [0.12, 0.64, 0.48, 0.9], [0.52, 0.64, 0.92, 0.9]];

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

/** Das Nadelfoto ist farblos: Helligkeit bleibt, Farbe wird Fichtengrün, helle Spitzen gelblicher. */
function gruen(cv) {
  const cx = cv.getContext('2d'), im = cx.getImageData(0, 0, cv.width, cv.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const l = d[i + 1] / 96, h = Math.max(0, l - 0.9); d[i] = 50 * l + 26 * h; d[i + 1] = 80 * l + 14 * h; d[i + 2] = 44 * l; }
  cx.putImageData(im, 0, 0);
  return cv;
}

/** Blattbüschel: 72 Blätter strahlenförmig um einen Zweig, dazu dünne Zweige */
function cluster(leafCv) {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const cx = cv.getContext('2d'), r = rng(7), W = leafCv.width, H = leafCv.height;
  cx.strokeStyle = '#4a3a28'; cx.lineWidth = 4; cx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = -0.4 + i * 0.75 + r() * 0.3; cx.beginPath(); cx.moveTo(S / 2, S / 2); cx.lineTo(S / 2 + Math.cos(a) * S * 0.38, S / 2 + Math.sin(a) * S * 0.38); cx.stroke(); }
  for (let i = 0; i < 72; i++) {
    const L = LEAVES[i % LEAVES.length], a = r() * Math.PI * 2, d = S * (0.06 + 0.34 * Math.sqrt(r())), sz = S * (0.11 + 0.05 * r());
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
  const nadel = gruen(rgba(imgs.nadelCol, imgs.nadelAlpha, 1024, 1024)), laub = rgba(imgs.laubCol, imgs.laubAlpha, 1024, 1024);
  return { nadel: tex(nadel), laub: tex(cluster(laub)) };
}

/** Fichte aus Zweigkarten; sprays: Bildausschnitte. fern: halb so viele Quirle, breitere Karten, nicht gekreuzt (rund 300 Dreiecke). */
function fir(name, seed, sprays = SPRAYS, fern = false) {
  const [H, R] = DIMS[name], r = rng(seed), T = new Builder(), L = new Builder(true), C = V(0, -H * 0.1, 0);
  L.innen = 0.42;
  tube(T, V(0, -0.4, 0), V(0, H * 0.96, 0), 0.22 * H / 12, 0.03, fern ? 5 : 7, BARK);
  // Kern: dunkler Kegel aus zwei Stufen gegen Durchblick
  tube(T, V(0, 1.4, 0), V(0, H * 0.55, 0), R * (fern ? 0.36 : 0.24), R * 0.17, 8, CORE_F);
  tube(T, V(0, H * 0.55, 0), V(0, H * 0.9, 0), R * 0.17, 0.04, 8, CORE_F);
  const y0 = 0.9, n = Math.round((H - y0) / (fern ? 0.58 : 0.42));
  for (let w = 0; w < n; w++) {
    const y = y0 + (w + r() * 0.4) * (H - y0) / n, h = (y - y0) / (H - y0);
    const len = Math.max(0.35, R * 1.14 * Math.pow(1 - h, 0.85) + 0.25);
    const cnt = h > 0.85 ? 4 : fern ? 7 : 6, a0 = r() * Math.PI * 2;
    for (let i = 0; i < cnt; i++) {
      const a = a0 + (i / cnt) * Math.PI * 2 + (r() - 0.5) * 0.5, out = V(Math.cos(a), 0, Math.sin(a));
      const droop = -0.15 - 0.35 * (1 - h) * r(), d = out.clone().setY(droop).normalize();
      const aus = 0.78 + 0.34 * r();   // Äste ungleich lang, sonst wird die Krone zur Säule
      const p = V(out.x * 0.06, y, out.z * 0.06), side = V(-out.z, 0, out.x), sp = sprays[(w + i) % sprays.length];
      const W = len * (0.55 + 0.2 * r()) * (fern ? 1.7 : 1), sh = 0.6 + 0.24 * r() + 0.16 * h;
      L.cardCol = [sh * 1.12, sh * 1.06, sh * 0.9];   // Fichte: dunkles, natürliches Grün
      card(L, p, d, side, len * aus, W, sp, C, false, len * 0.2);
      if (fern) continue;
      const s2 = side.clone().multiplyScalar(0.88).add(V(0, 0.48, 0)).normalize();   // gekreuzt, leicht aufgestellt
      card(L, p, d.clone().setY(d.y - 0.22).normalize(), s2, len * aus * 0.86, W * 0.8, sprays[(w + i + 1) % sprays.length], C, true, len * 0.15);
    }
  }
  return { trunk: T.geo(true), leaf: L.geo() };
}

/** Alle Fichten: { TreeA: { trunk, leaf, fern: { trunk, leaf } }, ... }; foto: Ausschnitte des Nadelfotos (Ultra), sonst der gezeichneten Zweige */
export function floraModels(foto = true) {
  const out = {}, sp = foto ? SPRAYS : ZWEIGE;
  for (const [k, s] of [['TreeA', 11], ['TreeB', 23], ['TreeC', 37]]) out[k] = { ...fir(k, s, sp), fern: fir(k, s, sp, true) };
  return out;
}

// Gezeichnete Fichtenzweige (Hoch bis Sparsam): drei Stück untereinander, Ansatz rechts, Spitze links
const ZWEIGE = [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 2 / 3], [0, 2 / 3, 1, 1]];
export function nadelTextur(aniso = 4) {
  const W = 1024, H = 1024, cv = document.createElement('canvas'), r = rng(31); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.lineCap = 'round';
  const GRUEN = ['#243d25', '#2d4b2b', '#385a33', '#466a3b', '#597c45'];
  // Zweig von (x, y) in Richtung a: dichte kurze Nadeln beidseits, zur Spitze heller
  const zweig = (x, y, a, L, nl) => {
    const c = Math.cos(a), s = Math.sin(a);
    g.strokeStyle = '#4b3a26'; g.lineWidth = Math.max(2, L * 0.012); g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * L * 0.96, y + s * L * 0.96); g.stroke();
    for (let d = 0; d < L; d += 2.1) for (const q of [-1, 1]) {
      const t = d / L, w = a + q * (0.95 - 0.35 * t + (r() - 0.5) * 0.6), l = nl * (0.75 + 0.45 * r()) * (1 - 0.35 * t * t);
      g.strokeStyle = GRUEN[Math.min(4, Math.floor(r() * 3 + t * 2.2))]; g.lineWidth = 2.2;
      const px = x + c * d, py = y + s * d; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(w) * l, py + Math.sin(w) * l); g.stroke();
    }
  };
  for (let k = 0; k < 3; k++) {
    const hh = H / 3, y0 = hh * (k + 0.5), LL = W * 0.93;
    g.save(); g.beginPath(); g.rect(0, hh * k + 3, W, hh - 6); g.clip();
    const n = 16 + 2 * k;
    for (let i = 0; i < n; i++) for (const q of [-1, 1]) {
      const t = (i + 0.5 * r()) / n, L = hh * 0.62 * Math.pow(1 - t, 0.6) * (0.5 + 0.6 * r()) + 26;
      zweig(W * 0.98 - LL * t, y0, Math.PI + q * (0.95 - 0.3 * t + (r() - 0.5) * 0.35), L, 21);
    }
    zweig(W * 0.98, y0, Math.PI, LL, 21);
    g.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/** Büscheltextur ohne Fotos (Hoch bis Sparsam): Blätter mit Mittelrippe gezeichnet, gleiche Anordnung wie auf Ultra. */
export function laubTextur(aniso = 4) {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  LEAVES.forEach(([x0, y0, x1, y1], i) => {
    const w = (x1 - x0) * S, h = (y1 - y0) * S;
    g.save(); g.translate(x0 * S, (y0 + y1) / 2 * S);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w * 0.25, -h * 0.62, w * 0.72, -h * 0.5, w, 0); g.bezierCurveTo(w * 0.72, h * 0.5, w * 0.25, h * 0.62, 0, 0);
    const v = g.createLinearGradient(0, -h / 2, 0, h / 2); v.addColorStop(0, ['#6f9a3a', '#7da63f', '#648f36'][i % 3]); v.addColorStop(0.5, '#5a8431'); v.addColorStop(1, '#4b7229');
    g.fillStyle = v; g.fill();
    g.strokeStyle = 'rgba(190,210,120,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.95, 0); g.stroke();
    g.lineWidth = 2.5; for (let k = 1; k < 6; k++) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(w * k * 0.15, 0); g.lineTo(w * (k * 0.15 + 0.13), q * h * 0.3 * Math.sin(Math.PI * (k * 0.15 + 0.1))); g.stroke(); }
    g.restore();
  });
  const t = new THREE.CanvasTexture(cluster(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/** Alles näher als 0,8 m an der Kamera fällt weg, bis 3 m gepunktet */
export const NAH = '{ float nd = distance(vLW, cameraPosition); if (nd < 3.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.8, 3.0, nd) + 0.02) discard; }';

/** Material der Karten (Nadeln oder Laub): Ausschnitt per Alphatest, beidseitig, Licht scheint im Gegenlicht durch */
export function leafMaterial(map, sunDir, sunCol = new THREE.Color(1.0, 0.86, 0.66), dicht = false) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.78, metalness: 0, vertexColors: true });
  const uni = { uSunDir: { value: sunDir.clone().normalize() }, uSunCol: { value: sunCol.clone().multiply(new THREE.Color().setRGB(...M.licht)) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 lw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n lw = instanceMatrix * lw;\n#endif\n vLW = (modelMatrix * lw).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;\nuniform vec3 uSunDir;\nuniform vec3 uSunCol;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 vd = normalize(vLW - cameraPosition); float tr = pow(max(0.0, dot(vd, uSunDir)), 4.0);
  totalEmissiveRadiance += diffuseColor.rgb * uSunCol * (0.32 * tr + 0.05); }`);
    // direkt vor der Kamera lösen sich Zweige gepunktet auf, sonst füllt eine Krone das ganze Bild
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n${NAH}`);
    // Laub: kleinere Bildstufen werden beim Ausschneiden dünner, das gleicht die Deckkraft aus (Krone bleibt in der Ferne voll)
    // Leere Bildpunkte sind schwarz und mischen sich in die Ränder: durch die Deckkraft teilen holt die Blattfarbe zurück
    if (dicht) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `diffuseColor.rgb /= clamp(diffuseColor.a, 0.25, 1.0);
{ vec2 tx = vMapUv * vec2(textureSize(map, 0)), ax = dFdx(tx), ay = dFdy(tx);
  diffuseColor.a *= 1.0 + 0.3 * max(0.0, 0.5 * log2(max(max(dot(ax, ax), dot(ay, ay)), 1e-6))); }
#include <alphatest_fragment>`);
    // Blätter glänzen kaum: ohne das werden Kronen im Gegenlicht weiß statt grün
    if (dicht) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.12; material.specularF90 = 0.08;\nmaterial.specularColorBlended *= 0.12;');
  };
  m.customProgramCacheKey = () => (dicht ? 'laub' : 'ultraLeaf');
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.45 });
  return { mat: m, depth };
}

// Helm und Trikot umfärben (v43). Trikot: Muster auf eine Zeichenfläche in der Aufteilung des Kleidungsbilds, darüber die
// Falten aus falten.webp (tools/falten.py), so sitzt jedes Muster wie gedruckt. Helm: neue Eckpunktfarben.
import * as THREE from 'three';

const N = 1536;   // Punkte des Körperbilds (linkes oberes Dreiviertel des Kleidungsbilds)
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/* ---------- Muster ---------- alle in Einheiten von 1024 je Bildbreite. Rumpf: Ursprung am Hals, y zum Bund (rund 415),
   x von -180 bis 180, gilt für vorn und hinten. Ärmel: Ursprung an der Schulter, y zum Bündchen (rund 400), x -150 bis 150. */
const W = 190, H = 430;
const flaeche = (x, c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
const grund = (x, c) => { x.fillStyle = c; x.fillRect(-W, -40, 2 * W, H + 80); };
const bund = (x, c) => { x.fillStyle = c; x.fillRect(-W, 372, 2 * W, 60); };   // Bündchen am Ärmel
const zufall = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
function kette(x, c, y, h, s, grob = 9) {   // Bergkette
  const p = [[-W, H + 60], [-W, y]];
  for (let i = 0; i <= grob * 2; i++) p.push([-W + (i / (grob * 2)) * 2 * W, y - (i % 2 ? h * (0.55 + 0.45 * zufall(s + i)) : h * 0.12 * zufall(s + i))]);
  p.push([W, y], [W, H + 60]); flaeche(x, c, p);
}
function linien(x, c, hinten, dick = 2.2) {   // Höhenlinien um zwei Kuppen
  x.strokeStyle = c;
  for (const [cx, cy, s] of hinten ? [[-70, 130, 3], [95, 300, 8]] : [[85, 150, 5], [-80, 310, 1]]) for (let r = 14, k = 0; r < 420; r += 21, k++) {
    x.lineWidth = k % 5 === 4 ? dick * 1.9 : dick; x.beginPath();
    for (let i = 0; i <= 60; i++) { const w = (i / 60) * Math.PI * 2, q = r * (1 + 0.16 * Math.sin(w * 2 + s) + 0.09 * Math.sin(w * 3 + s * 2) + 0.04 * Math.sin(w * 5 + s)); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(w) * q, cy + Math.sin(w) * q * 0.8); }
    x.stroke();
  }
}
const schrift = (x, t, y, h, c, breit = 300) => { x.font = `800 ${h}px "Big Shoulders Stencil Display", "Arial Narrow", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(t, 0, y, breit); };
const MUSTER = {
  passe: {
    rumpf(x, [m, d, a]) { grund(x, m); flaeche(x, d, [[-W, -40], [W, -40], [W, 128], [0, 160], [-W, 128]]); flaeche(x, a, [[-W, 128], [0, 160], [W, 128], [W, 142], [0, 175], [-W, 142]]); x.fillStyle = d; x.fillRect(-W, 0, 52, H + 40); x.fillRect(W - 52, 0, 52, H + 40); },
    arm(x, [m, d, a]) { grund(x, m); x.fillStyle = d; x.fillRect(-W, -40, 2 * W, 232); x.fillStyle = a; x.fillRect(-W, 192, 2 * W, 16); bund(x, a); },
  },
  ringel: {
    rumpf(x, [m, d, a]) { grund(x, m); x.fillStyle = d; for (let y = 62; y < H + 40; y += 56) x.fillRect(-W, y, 2 * W, 28); x.fillStyle = a; x.fillRect(-W, 48, 2 * W, 7); },
    arm(x, [m, d]) { grund(x, m); x.fillStyle = d; for (let y = 34; y < 370; y += 56) x.fillRect(-W, y, 2 * W, 28); bund(x, d); },
  },
  karo: {
    rumpf(x, [m, d, a], arm) {
      grund(x, m); x.globalAlpha = 0.62; x.fillStyle = d;
      for (let y = -40; y < H + 40; y += 72) x.fillRect(-W, y, 2 * W, 34);
      for (let k = -216; k < W; k += 72) x.fillRect(k + 1, -40, 34, H + 80);
      x.globalAlpha = 0.75; x.fillStyle = a;
      for (let y = 11; y < H + 40; y += 72) x.fillRect(-W, y, 2 * W, 4);
      for (let k = -165; k < W; k += 72) x.fillRect(k + 1, -40, 4, H + 80);
      x.globalAlpha = 1; if (arm) bund(x, d);
    },
  },
  punkte: {
    rumpf(x, [m, d, a], arm) { grund(x, m); x.fillStyle = d; for (let j = 0, y = 26; y < H + 40; y += 52, j++) for (let k = -180 + (j % 2 ? 30 : 0); k < W + 20; k += 60) { x.beginPath(); x.arc(k, y, 17, 0, 7); x.fill(); } if (arm) bund(x, a); },
  },
  schwung: {
    rumpf(x, [m, d, a], arm, hinten) {
      grund(x, m); const s = hinten ? -1 : 1;
      for (const [y, b, c] of [[150, 58, d], [218, 26, a], [254, 12, d]]) flaeche(x, c, [[-W * s, y + 130], [W * s, y - 95], [W * s, y - 95 + b], [-W * s, y + 130 + b]]);
      if (!hinten) return; schrift(x, 'TALSTURM', 52, 40, d, 220);
    },
    arm(x, [m, d, a]) { grund(x, m); for (const [y, b, c] of [[150, 58, d], [218, 26, a], [254, 12, d]]) { x.fillStyle = c; x.fillRect(-W, y, 2 * W, b); } bund(x, d); },
  },
  nummer: {
    rumpf(x, [m, d, a], arm, hinten) {
      grund(x, m); x.fillStyle = a; x.fillRect(-W, -40, 2 * W, hinten ? 104 : 96); x.fillStyle = d; x.fillRect(-W, hinten ? 64 : 56, 2 * W, 9);
      x.fillStyle = a; x.fillRect(-W, 380, 2 * W, 90);
      schrift(x, '21', hinten ? 238 : 250, hinten ? 250 : 170, d); if (hinten) schrift(x, 'TALSTURM', 98, 34, d, 200);
    },
    arm(x, [m, d, a]) { grund(x, m); x.fillStyle = a; x.fillRect(-W, -40, 2 * W, 150); x.fillStyle = d; x.fillRect(-W, 110, 2 * W, 9); bund(x, a); },
  },
  gipfel: {
    rumpf(x, [m, d, a], arm, hinten) {
      const g = x.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, d); g.addColorStop(0.35, m); g.addColorStop(0.85, a); x.fillStyle = g; x.fillRect(-W, -40, 2 * W, H + 80);
      if (!arm) { x.fillStyle = a; x.globalAlpha = 0.9; x.beginPath(); x.arc(hinten ? -40 : 48, 205, 44, 0, 7); x.fill(); x.globalAlpha = 1; }
      const M = (k) => { const p = rgb(m), q = rgb(d); return `rgb(${p.map((v, i) => Math.round(v * 0.75 * (1 - k) + q[i] * k))})`; }, s = hinten ? 40 : 0;
      kette(x, M(0.45), 285, 92, 3 + s, 7); kette(x, M(0.75), 335, 84, 21 + s, 8); kette(x, d, 392, 82, 47 + s, 9); if (arm) bund(x, d);
    },
  },
  karte: {
    rumpf(x, [m, d, a], arm, hinten) { grund(x, m); linien(x, d, hinten); if (arm) { bund(x, a); return; } x.fillStyle = a; x.beginPath(); const k = hinten ? [95, 300] : [85, 150]; x.moveTo(k[0], k[1] - 13); x.lineTo(k[0] + 12, k[1] + 9); x.lineTo(k[0] - 12, k[1] + 9); x.fill(); },
  },
  meister: {
    rumpf(x, [m, d, a], arm, hinten) {
      grund(x, m); x.globalAlpha = 0.28; linien(x, d, hinten, 1.6); x.globalAlpha = 1;
      if (arm) { x.fillStyle = a; x.fillRect(-W, 180, 2 * W, 10); x.fillRect(-W, 198, 2 * W, 5); bund(x, a); return; }
      const y = hinten ? 210 : 190; flaeche(x, a, [[-96, y + 60], [-34, y - 38], [-10, y - 6], [22, y - 66], [100, y + 60]]); flaeche(x, m, [[-34, y - 14], [-10, y + 18], [22, y - 40], [44, y - 4], [26, y + 14], [10, y + 2], [-8, y + 34], [-30, y + 12]]);
      schrift(x, hinten ? 'BERGMEISTER' : 'TALSTURM', y + 88, hinten ? 46 : 36, a, 260);
    },
  },
};

let falten = null, basis = null;
const lade = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const flaecheNeu = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };

/** Kleidungsbild mit Trikot t in Farbe f; bild: fahrer.webp */
export async function trikotBild(t, f, bild, base = import.meta.env.BASE_URL) {
  falten ||= lade(`${base}models/menschen/falten.webp`);
  const K = await falten; await document.fonts?.load('800 60px "Big Shoulders Stencil Display"').catch(() => {});
  const F = t.farben[f], C = F.slice(1), M = MUSTER[t.muster], arm = M.arm || ((x, c) => M.rumpf(x, c, true, false));
  const [A, a] = flaecheNeu(N, N), k = N / 1024;
  const stueck = (x0, y0, x1, y1, cx, cy, dreh, fn) => { a.save(); a.scale(k, k); a.beginPath(); a.rect(x0, y0, x1 - x0, y1 - y0); a.clip(); a.translate(cx, cy); if (dreh) a.rotate(Math.PI); fn(a); a.restore(); };
  stueck(330, 468, 695, 910, 512, 468, false, (x) => M.rumpf(x, C, false, false));
  stueck(330, 20, 695, 468, 512, 468, true, (x) => M.rumpf(x, C, false, true));
  stueck(0, 440, 330, 900, 152, 462, false, (x) => arm(x, C)); stueck(695, 440, 1024, 900, 872, 462, false, (x) => arm(x, C));
  a.fillStyle = C[2]; a.fillRect(470 * k, 910 * k, 150 * k, 114 * k);   // Bündchen
  const [, fx] = flaecheNeu(N, N), [G, g] = flaecheNeu(2048, 2048);
  fx.drawImage(K, 0, 0, 1024, 1024, 0, 0, N, N); const S = fx.getImageData(0, 0, N, N).data;
  fx.drawImage(K, 1024, 0, 1024, 1024, 0, 0, N, N); const Q = fx.getImageData(0, 0, N, N).data;
  g.drawImage(bild, 0, 0, 2048, 2048);
  const O = g.getImageData(0, 0, N, N), o = O.data, D = a.getImageData(0, 0, N, N).data, hose = rgb(C[3]);
  for (let i = 0; i < o.length; i += 4) {
    const q = Q[i]; if (q < 60) continue;
    const s = S[i] / 128, w = q > 190 ? 1 : 0;   // Trikot oder Hose
    for (let j = 0; j < 3; j++) o[i + j] = (w ? D[i + j] : hose[j]) * s;
  }
  g.putImageData(O, 0, 0);
  return G;
}

/* ---------- Helm ---------- */
const PAPIER = [1, 0.95, 0.83], FARN = [0.8, 1, 0.1], GRUEN = [0.33, 1, 0.6];
const linear = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Punkte und Kuhflecken je Bildpunkt (scharf aus jeder Nähe): kopf = eingebackene Verdeckung im Kopfteil, sonst 0 */
export function helmMuster(sh, U) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kopf;\nvarying float vKopf;\nvarying vec3 vHelm;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKopf = kopf; vHelm = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vKopf; varying vec3 vHelm; uniform int uMuster; uniform vec3 uMitte, uFleck;
float hW(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float hN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hW(i), hW(i + vec3(1,0,0)), f.x), mix(hW(i + vec3(0,1,0)), hW(i + vec3(1,1,0)), f.x), f.y), mix(mix(hW(i + vec3(0,0,1)), hW(i + vec3(1,0,1)), f.x), mix(hW(i + vec3(0,1,1)), hW(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
if (uMuster > 0 && vKopf > 0.02) {
  float t;
  if (uMuster == 1) { vec3 d = normalize(vHelm - uMitte); float b = asin(clamp(d.x, -1.0, 1.0)), j = floor(b / 0.46 + 0.5), c = cos(j * 0.46), n = max(1.0, floor(6.2832 * c / 0.46 + 0.5)); float a = atan(d.z, d.y) / 6.2832 * n + 0.5 * mod(j, 2.0); a -= floor(a + 0.5); t = 0.31 - length(vec2(a * 6.2832 * c / n / 0.46, b / 0.46 - j)); }
  else t = hN(vHelm * 15.0 + 4.0) + 0.18 * hN(vHelm * 42.0) - 0.62;
  float w = clamp(fwidth(t), 1e-4, 0.08);
  diffuseColor.rgb = mix(diffuseColor.rgb, uFleck * vKopf, smoothstep(-w, w, t));
}`);
}
const MUSTERZAHL = { punkte: 1, flecken: 2 };
/** Werte für helmMuster an Helm h, Farbe f; g: Netz des Helms */
export const helmWerte = (h, f, g) => { g.computeBoundingBox(); return { uMuster: MUSTERZAHL[h.muster] || 0, uFleck: new THREE.Color(h.farben[f][2]), uMitte: g.boundingBox.getCenter(new THREE.Vector3()) }; };

/** Zonen je Eckpunkt einmal bestimmen: Anteil Kopfteil, Streifen, Unterteil und die eingebackene Verdeckung */
function zonen(g) {
  if (g.userData.zonen) return g.userData.zonen;
  const c = g.attributes.color, n = c.count, Z = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = [c.getX(i), c.getY(i), c.getZ(i)], m = Math.max(...v); if (m < 0.035) continue;
    const u = v.map((x) => x / m), d = [PAPIER, FARN, GRUEN].map((p) => Math.hypot(u[0] - p[0], u[1] - p[1], u[2] - p[2]));
    const k = d.indexOf(Math.min(...d)); if (d[k] > 0.5 || u[2] > u[1]) continue;   // Glas, Haut, Polster bleiben
    const ref = [0.85, 0.66, 0.147][k]; if (k === 0 && m < 0.12) continue;
    const w = d.map((x) => 1 / (x * x + 0.004)), s = w[0] + w[1] + w[2];
    for (let j = 0; j < 3; j++) Z[i * 4 + j] = w[j] / s;
    Z[i * 4 + 3] = Math.min(1.25, m / ref);
  }
  return (g.userData.zonen = Z);
}
/** Helmnetz h in Farbe f; g: Netz aus rider.glb. Alles außer Farbe und Glanz bleibt geteilt. */
export function helmNetz(h, f, g) {
  const Z = zonen(g), c = g.attributes.color.clone(), rm = g.attributes._rm.clone(), p = g.attributes.position, [A, B, C] = h.farben[f].slice(1).map(linear);
  g.computeBoundingBox(); const b = g.boundingBox, L = b.max.z - b.min.z, H0 = b.max.y - b.min.y, K = new Float32Array(c.count);
  for (let i = 0; i < c.count; i++) {
    const ao = Z[i * 4 + 3]; if (!ao) continue;
    let q = [0, 1, 2].map((j) => A[j] * Z[i * 4] + B[j] * Z[i * 4 + 1] + C[j] * Z[i * 4 + 2]);
    const y = p.getY(i), z = p.getZ(i), kopf = Z[i * 4] > 0.5;
    if (h.muster === 'verlauf') { const t = Math.max(0, Math.min(1, 0.62 * (1 - (z - b.min.z) / L) + 0.62 * (1 - (y - b.min.y) / H0) - 0.1)), s = t * t * (3 - 2 * t); q = s < 0.5 ? A.map((v, j) => v + (B[j] - v) * s * 2) : B.map((v, j) => v + (C[j] - v) * (s - 0.5) * 2); }
    K[i] = kopf ? ao : 0;
    c.setXYZ(i, q[0] * ao, q[1] * ao, q[2] * ao);
    if (h.muster === 'metall' && (kopf || Z[i * 4 + 2] > 0.5)) rm.setX(i, 1);
  }
  const n = new THREE.BufferGeometry();
  for (const k in g.attributes) n.setAttribute(k, k === 'color' ? c : k === '_rm' ? rm : g.attributes[k]);
  n.setAttribute('kopf', new THREE.BufferAttribute(K, 1));
  n.setIndex(g.index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere;
  return n;
}
/** Handschuhe: der Farnstreifen nimmt die Akzentfarbe des Trikots an */
export function armNetz(akzent, g) {
  const Z = zonen(g), c = g.attributes.color.clone(), B = linear(akzent);
  for (let i = 0; i < c.count; i++) if (Z[i * 4 + 1] > 0.5) c.setXYZ(i, B[0], B[1], B[2]);
  const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, k === 'color' ? c : g.attributes[k]); n.setIndex(g.index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere;
  return n;
}

// Scirotrail: Trailkarte als Bild (Canvas), wie eine gedruckte Panoramakarte aus dem Tal: Gipfel oben, Tal unten, der Berg wird
// nach unten breiter. Lage und Beschriftung kommen aus maplayout.js (dort ist sichergestellt, dass sich nichts überschneidet).
import { parkHill, forestDensity } from '../terrain/parkterrain.js';
import { mulberry32 } from '../mathutil.js';
import { axisY } from '../trail/park/park.js';
import { MAP_W, MAP_H, BAND, TOP, FONT, toMap, fromMap, kxAt, trailLines, mapLabels } from './maplayout.js';

export { MAP_W, MAP_H };
export const DIFF = {
  gruen: { c: '#2F8A43', t: 'Leicht' },
  blau: { c: '#2A67C9', t: 'Mittel' },
  rot: { c: '#CB3528', t: 'Schwer' },
  schwarz: { c: '#16191A', t: 'Sehr schwer' },
};
const PAPER = '#EEE9DD', INK = '#17211B', FERN = '#C6D64A', CREME = '#FFFDF5', LEHM = '#A8552C';

/** Karte zeichnen. Rückgabe: { cv, labels } (labels mit Flächen für den Klick). */
export function drawParkMap(line, lifts, pois = []) {
  const cv = document.createElement('canvas');
  cv.width = MAP_W; cv.height = MAP_H;
  const g = cv.getContext('2d');
  const { labels, marks } = mapLabels(line, lifts, pois, (font, text) => { g.font = font; return g.measureText(text).width; });
  himmel(g);
  berg(g, line);
  wald(g, line, lifts, marks, labels);
  for (const P of Object.values(line.plazas)) platz(g, P);
  // erst alle hellen Ränder, dann die Farben: so bleiben Kreuzungen sauber
  g.lineCap = g.lineJoin = 'round';
  for (const [w, farbe] of [[17, () => 'rgba(255,253,245,0.96)'], [9.5, (t) => DIFF[t.diff].c]]) for (const [t, pts] of trailLines(line)) { g.strokeStyle = farbe(t); g.lineWidth = w; zug(g, pts); g.stroke(); }
  for (const L of lifts) lift(g, L);
  for (const l of labels) if (l.strich) for (const [w, c] of [[9, CREME], [4, INK]]) { g.strokeStyle = c; g.lineWidth = w; zug(g, [l.at, l.strich]); g.stroke(); }
  for (const m of marks) zeichen(g, m);
  for (const l of labels) schild(g, l);
  titel(g);
  leiste(g);
  papier(g);
  return { cv, labels };
}

function zug(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); }

/** Gratlinie über die ganze Breite: Höhe y0, Ausschlag h, fest je Zahl. */
function grat(g, seed, y0, h, farbe) {
  const r = mulberry32(seed), P = Array.from({ length: 5 }, () => [r() * 6.28, r()]);
  g.beginPath(); g.moveTo(0, MAP_H);
  for (let x = 0; x <= MAP_W; x += 12) { let y = 0; P.forEach(([p, a], i) => { const f = 2 ** i * 0.0021; y += (1 - Math.abs(Math.sin(x * f + p)) * 1.5) * (0.6 + 0.4 * a) / 1.75 ** i; }); g.lineTo(x, y0 - y * h * 0.5); }
  g.lineTo(MAP_W, MAP_H); g.closePath(); g.fillStyle = farbe; g.fill();
}

function himmel(g) {
  const v = g.createLinearGradient(0, 0, 0, 900); v.addColorStop(0, '#B9D3DC'); v.addColorStop(0.55, '#E3E7DF'); v.addColorStop(1, PAPER);
  g.fillStyle = v; g.fillRect(0, 0, MAP_W, MAP_H);
  grat(g, 11, 430, 190, '#BECDCF'); grat(g, 23, 560, 170, '#A6BBB6'); grat(g, 37, 800, 190, '#8FAA93'); grat(g, 52, 1180, 210, '#7E9E74');
}

/** Umriss des Bergs: Kuppe über dem Gipfel, Flanken etwas außerhalb der äußersten Trails. */
function umriss(g) {
  const r = mulberry32(8), z = Array.from({ length: 40 }, () => (r() - 0.5) * 16), rand = (s) => { const q = Math.max(0, s) / 230, i = Math.floor(q), f = (q - i) * (q - i) * (3 - 2 * (q - i)); return 264 + (z[i % 40] * (1 - f) + z[(i + 1) % 40] * f) * 1.3; };
  g.beginPath(); g.moveTo(MAP_W / 2, TOP - 78);
  const seite = (q) => { const P = []; for (let s = 40; s <= 4100; s += 20) P.push([toMap(q * rand(s), -s)[0], toMap(0, -s)[1]]); return P; };
  g.bezierCurveTo(MAP_W / 2 + 230, TOP - 70, seite(1)[0][0] - 190, TOP - 30, ...seite(1)[0]);
  for (const p of seite(1)) g.lineTo(...p);
  for (const p of seite(-1).reverse()) g.lineTo(...p);
  g.bezierCurveTo(seite(-1)[0][0] + 190, TOP - 30, MAP_W / 2 - 230, TOP - 70, MAP_W / 2, TOP - 78);
  g.closePath();
}

/** Bergkörper mit Relief: Licht von links oben, oben karg und gelblich, unten saftig, unter Wald dunkler. */
function berg(g, line) {
  const C = 6, y0 = TOP - 84, nx = Math.ceil(MAP_W / C), ny = Math.ceil((MAP_H - y0) / C), W1 = nx + 1;
  let h = new Float32Array(W1 * (ny + 1)); const wood = new Float32Array(W1 * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const [x, s] = fromMap(i * C, y0 + j * C), k = j * W1 + i;
    if (Math.abs(x) > 330) continue;
    h[k] = parkHill(x, -s) - axisY(s);   // ohne das Gefälle der Achse, nur Rücken und Mulden
    wood[k] = Math.min(1, forestDensity(line, x, Math.max(0, s)) * 30);
  }
  // zweimal glätten: große Formen statt Streifen
  for (const F of [h, h, wood, wood]) { const o = F.slice(); for (let j = 1; j < ny; j++) for (let i = 2; i < nx - 1; i++) { const k = j * W1 + i; F[k] = (o[k] * 2 + o[k - 1] + o[k + 1] + o[k - 2] + o[k + 2] + o[k - W1] + o[k + W1]) / 8; } }
  const img = new ImageData(nx, ny), d = img.data;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * W1 + i, [x, s] = fromMap(i * C, y0 + j * C), hx = (h[k + 1] - h[k]) * kxAt(s) / C, hs = (h[k + W1] - h[k]) / 16;
    const f = Math.max(0.86, Math.min(1.09, 1 - hx * 0.55 - hs * 1.1)), t = Math.max(0, Math.min(1, s / 3500)), w = wood[k], o = (j * nx + i) * 4;
    const fels = Math.min(1, Math.max(0, (Math.abs(x) - 222) / 34)) * 0.75 * (1 - t * 0.6);
    let r = 216 - 34 * t, gg = 214 - 6 * t, b = 160 - 22 * t;
    r += (146 - r) * w * 0.62; gg += (176 - gg) * w * 0.62; b += (112 - b) * w * 0.62;
    r += (176 - r) * fels; gg += (176 - gg) * fels; b += (166 - b) * fels;
    d[o] = r * f; d[o + 1] = gg * f; d[o + 2] = b * f; d[o + 3] = 255;
  }
  const tmp = document.createElement('canvas'); tmp.width = nx; tmp.height = ny; tmp.getContext('2d').putImageData(img, 0, 0);
  g.save(); g.shadowColor = 'rgba(40,55,40,0.4)'; g.shadowBlur = 34; g.shadowOffsetX = 8; umriss(g); g.fillStyle = '#9DB37C'; g.fill(); g.restore();
  g.save(); umriss(g); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(tmp, 0, y0, nx * C, ny * C); g.restore();
  g.save(); umriss(g); g.strokeStyle = 'rgba(60,75,50,0.35)'; g.lineWidth = 3; g.stroke(); g.restore();
}

/** Kleine Fichten mit Schatten; frei bleiben Trails, Lifte, Plätze und Schilder. */
function wald(g, line, lifts, marks, labels) {
  const cv = document.createElement('canvas'); cv.width = MAP_W / 4; cv.height = MAP_H / 4;
  const m = cv.getContext('2d', { willReadFrequently: true }); m.scale(0.25, 0.25); m.lineCap = m.lineJoin = 'round';
  m.lineWidth = 34; for (const pts of trailLines(line).values()) { zug(m, pts); m.stroke(); }
  m.lineWidth = 26; for (const L of lifts) { zug(m, seil(L)); m.stroke(); }
  for (const P of Object.values(line.plazas)) { const [x, y] = toMap(P.x, -P.s); m.beginPath(); m.ellipse(x, y, P.r * kxAt(P.s) + 20, 52, 0, 0, 7); m.fill(); }
  for (const l of labels) m.fillRect(l.box[0] - 8, l.box[1] - 4, l.box[2] - l.box[0] + 16, l.box[3] - l.box[1] + 30);
  for (const q of marks) m.fillRect(q.at[0] - 40, q.at[1] - 34, 80, 90);
  const mask = m.getImageData(0, 0, cv.width, cv.height).data, r = mulberry32(77), list = [];
  for (let py = TOP + 20; py < BAND - 8; py += 15) for (let px = 60; px < MAP_W - 60; px += 21) {
    const x = px + (r() - 0.5) * 20, y = py + (r() - 0.5) * 14, [wx, s] = fromMap(x, y);
    if (Math.abs(wx) > 246 || r() > Math.min(0.92, forestDensity(line, wx, s) * 30)) continue;
    if (mask[(Math.floor(y / 4) * cv.width + Math.floor(x / 4)) * 4 + 3] > 0) continue;
    list.push([x, y, 0.8 + r() * 0.55, r()]);
  }
  list.sort((a, b) => a[1] - b[1]);
  for (const [x, y, k, v] of list) {
    const w = 9.5 * k, h = 25 * k;
    g.fillStyle = 'rgba(30,45,28,0.26)'; g.beginPath(); g.ellipse(x + 6, y, w * 0.95, 4, 0, 0, 7); g.fill();
    g.fillStyle = v < 0.5 ? '#2F5A35' : '#3A6B41'; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x - w, y); g.closePath(); g.fill();
    g.fillStyle = 'rgba(240,248,200,0.2)'; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y); g.lineTo(x - w, y); g.closePath(); g.fill();
  }
}

const seil = (L) => Array.from({ length: 21 }, (_, i) => toMap(L.A.x + (L.B.x - L.A.x) * i / 20, L.A.z + (L.B.z - L.A.z) * i / 20));

function lift(g, L) {
  const P = seil(L), gondel = L.def.kind === 'gondel';
  for (const [w, c] of [[gondel ? 11 : 9, 'rgba(255,253,245,0.85)'], [gondel ? 5 : 4, INK]]) { g.strokeStyle = c; g.lineWidth = w; zug(g, P); g.stroke(); }
  // Kabinen am Seil
  for (let i = gondel ? 2 : 3; i < 20; i += gondel ? 4 : 3) { const [x, y] = P[i]; g.fillStyle = CREME; g.fillRect(x - 11, y - 8, 22, 20); g.fillStyle = INK; g.fillRect(x - 8, y - 5, 16, 14); }
}

function platz(g, P) {
  const [x, y] = toMap(P.x, -P.s);
  g.fillStyle = 'rgba(222,206,172,0.97)'; g.strokeStyle = 'rgba(120,100,70,0.55)'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(x, y, P.r * kxAt(P.s) * 0.8, 26, 0, 0, 7); g.fill(); g.stroke();
}

/** Station: dunkles Feld mit Gondel. Hütte oder Übungsfläche: Punkt. */
function zeichen(g, m) {
  const [x, y] = m.at;
  if (m.art === 'ort') { g.fillStyle = CREME; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.fillStyle = LEHM; g.beginPath(); g.arc(x, y, 10.5, 0, 7); g.fill(); return; }
  g.fillStyle = CREME; g.fillRect(x - 27, y - 27, 54, 54); g.fillStyle = INK; g.fillRect(x - 23, y - 23, 46, 46);
  g.strokeStyle = FERN; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 15, y - 12); g.lineTo(x + 15, y - 16); g.moveTo(x, y - 14); g.lineTo(x, y - 5); g.stroke();
  g.fillStyle = FERN; g.fillRect(x - 12, y - 5, 24, 19); g.fillStyle = INK; g.fillRect(x - 8, y - 1, 7, 7); g.fillRect(x + 1, y - 1, 7, 7);
}

function schild(g, l) {
  const [x0, y0, x1, y1] = l.box, w = x1 - x0, h = y1 - y0, my = (y0 + y1) / 2 + 2;
  g.save(); g.shadowColor = 'rgba(20,30,20,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
  g.fillStyle = l.art === 'station' ? INK : l.art === 'trail' ? DIFF[l.diff].c : CREME; g.fillRect(x0, y0, w, h); g.restore();
  g.textBaseline = 'middle'; g.font = FONT[l.art];
  if (l.art === 'station') {
    g.fillStyle = FERN; g.fillRect(x0, y0, 62, h);
    g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 46px "Instrument Sans", sans-serif'; g.fillText(l.key, x0 + 31, my);
    g.fillStyle = PAPER; g.textAlign = 'left'; g.font = FONT.station; g.fillText(l.text.toUpperCase(), x0 + 81, my + 1);
    return;
  }
  if (l.art === 'trail') { g.strokeStyle = CREME; g.lineWidth = 3; g.strokeRect(x0 + 1.5, y0 + 1.5, w - 3, h - 3); }
  g.fillStyle = l.art === 'trail' ? CREME : l.art === 'ort' ? '#6B3A1F' : INK; g.textAlign = 'center'; g.fillText(l.text, (x0 + x1) / 2, my);
}

function titel(g) {
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = INK;
  g.font = '800 168px "Big Shoulders Stencil Display", sans-serif'; g.fillText('SCIROTRAIL', 72, 178);
  g.fillStyle = FERN; g.fillRect(76, 204, 90, 10);
  g.fillStyle = INK; g.font = '600 38px "Instrument Sans", sans-serif'; g.fillText('Trailkarte', 188, 222);
}

/** Leiste unten: Farben der Trails, Pfeil des Spielers, Bedienung. */
function leiste(g) {
  g.fillStyle = INK; g.fillRect(0, BAND, MAP_W, MAP_H - BAND); g.fillStyle = FERN; g.fillRect(0, BAND, MAP_W, 8);
  const y = (BAND + 8 + MAP_H) / 2; let x = 76;
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '600 36px "Instrument Sans", sans-serif'; g.lineCap = 'round';
  for (const d of Object.values(DIFF)) {
    for (const [w, c] of [[18, CREME], [10, d.c]]) { g.strokeStyle = c; g.lineWidth = w; zug(g, [[x, y], [x + 54, y]]); g.stroke(); }
    g.fillStyle = PAPER; g.fillText(d.t, x + 78, y + 2); x += 78 + g.measureText(d.t).width + 48;
  }
  youMark(g, x + 22, y, -Math.PI / 2, 0.95); g.fillStyle = PAPER; g.fillText('Du bist hier', x + 62, y + 2);
  g.textAlign = 'right'; g.fillStyle = FERN; g.fillText('Station anklicken oder 1 bis 5: hinspringen', MAP_W - 76, y + 2);
}

/** Papier: feine Faser, Rand, eine Mittelfalte und zwei Querfalten. */
function papier(g) {
  const r = mulberry32(31);
  for (let i = 0; i < 12000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,75,50,0.05)' : 'rgba(255,255,255,0.10)'; g.fillRect(r() * MAP_W, r() * MAP_H, 1 + r() * 3, 1.5); }
  const falz = (a, b, quer) => { const v = quer ? g.createLinearGradient(0, a, 0, b) : g.createLinearGradient(a, 0, b, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.49, 'rgba(50,40,20,0.13)'); v.addColorStop(0.53, 'rgba(255,255,255,0.16)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; if (quer) g.fillRect(0, a, MAP_W, b - a); else g.fillRect(a, 0, b - a, MAP_H); };
  falz(MAP_W / 2 - 16, MAP_W / 2 + 16, false);
  for (const y of [MAP_H / 3, (2 * MAP_H) / 3]) falz(y - 9, y + 9, true);
}

/** Pfeil „Du bist hier“, a = Richtung auf der Karte (0 nach rechts). */
function youMark(g, x, y, a, k = 1.9) {
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(a);
  g.lineJoin = 'round'; g.beginPath(); g.moveTo(18, 0); g.lineTo(-12, 12); g.lineTo(-5, 0); g.lineTo(-12, -12); g.closePath();
  g.strokeStyle = CREME; g.lineWidth = 9; g.stroke(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = FERN; g.fill();
  g.restore();
}

/** Pfeil als eigenes Bild, Spitze nach rechts (liegt als kleines Blatt über der Karte). */
export function drawYou() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = 'rgba(198,214,74,0.35)'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
  youMark(g, 64, 64, 0, 2.1);
  return cv;
}

/** Rahmen um ein Stationsschild unter dem Mauszeiger. */
export function drawRahmen(w, h) {
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h);
  const g = cv.getContext('2d'); g.strokeStyle = INK; g.lineWidth = 16; g.strokeRect(8, 8, cv.width - 16, cv.height - 16); g.strokeStyle = FERN; g.lineWidth = 10; g.strokeRect(8, 8, cv.width - 16, cv.height - 16);
  return cv;
}

/** Umschlag (Rückseite der rechten Hälfte, im gefalteten Zustand vorn). */
export function drawCover() {
  const cv = document.createElement('canvas');
  cv.width = MAP_W / 2; cv.height = MAP_H;
  const g = cv.getContext('2d'), W = cv.width, K = 1.9;
  g.fillStyle = INK; g.fillRect(0, 0, W, MAP_H);
  g.save(); g.translate(W / 2 - 315 * K, -560); g.scale(K, K);
  // Bergumriss in Farnlicht
  g.strokeStyle = FERN; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(30, 1150); g.lineTo(160, 900); g.lineTo(230, 980); g.lineTo(330, 700); g.lineTo(430, 880); g.lineTo(500, 820); g.lineTo(600, 1150); g.stroke();
  g.lineWidth = 3; g.setLineDash([12, 12]);
  g.beginPath(); g.moveTo(330, 700); g.bezierCurveTo(260, 820, 380, 900, 280, 1000); g.bezierCurveTo(200, 1080, 300, 1110, 250, 1150); g.stroke();
  g.restore();
  g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '800 230px "Big Shoulders Stencil Display", sans-serif';
  g.fillText('SCIRO', W / 2, 330); g.fillText('TRAIL', W / 2, 545);
  g.font = '600 60px "Instrument Sans", sans-serif'; g.fillText('Trailkarte', W / 2, 1800);
  g.fillStyle = FERN; g.fillRect(0, MAP_H - 60, W, 16);
  return cv;
}

// Scirotrail: Trailkarte als Bild (Canvas), wie eine Panoramakarte aus dem Tal: Gipfel oben, Tal unten,
// die Länge gestaucht, die Breite gestreckt. Grund einmal zeichnen (Relief, Wald, Trails, Lifte, Plätze),
// darüber je Aufruf der Punkt „Du bist hier“.
import { parkHill, forestDensity } from '../terrain/parkterrain.js';
import { mulberry32 } from '../mathutil.js';
import { axisY } from '../trail/park/park.js';

export const MAP_W = 1200, MAP_H = 2000;
const TOP = 210, BOT = 1760, S0 = -40, S1 = 3540, KX = 2.15, CX = MAP_W / 2;
const KS = (BOT - TOP) / (S1 - S0);
export const DIFF = {
  gruen: { c: '#3E9B4F', t: 'Leicht' },
  blau: { c: '#2E6FD0', t: 'Mittel' },
  rot: { c: '#D23B2E', t: 'Schwer' },
  schwarz: { c: '#16191A', t: 'Sehr schwer' },
};
const PAPER = '#EEE9DD', INK = '#17211B', FERN = '#C6D64A';
const TITLE = '800 120px "Big Shoulders Stencil Display", sans-serif';

/** Weltpunkt (x, z) auf die Karte. */
export const toMap = (x, z) => [CX + x * KX, TOP + (-z - S0) * KS];

/** Grund der Karte: Papier, Relief, Wald, Lifte, Trails, Plätze, Schrift, Legende. */
export function drawParkMap(line, lifts, pois = []) {
  const cv = document.createElement('canvas');
  cv.width = MAP_W; cv.height = MAP_H;
  const g = cv.getContext('2d');
  paper(g);
  relief(g, line);
  const mask = trailMask(line, lifts);
  forest(g, line, mask);
  for (const t of line.trails) trail(g, t);
  plazas(g, line);
  for (const L of lifts) lift(g, L);
  labels(g, line, lifts, pois);
  header(g);
  legend(g);
  folds(g);
  return cv;
}

function paper(g) {
  g.fillStyle = PAPER;
  g.fillRect(0, 0, MAP_W, MAP_H);
  // Papierfaser: feines Rauschen
  const rnd = mulberry32(31);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(120,100,70,0.05)' : 'rgba(255,255,255,0.18)';
    g.fillRect(rnd() * MAP_W, rnd() * MAP_H, 1 + rnd() * 2, 1);
  }
}

/** Relief: Licht von links oben, Wiesen hell, Flanken grau; in kleinem Raster gerechnet, weich hochskaliert. */
function relief(g, line) {
  const C = 4, nx = Math.ceil(MAP_W / C), ny = Math.ceil((BOT - TOP + 60) / C);
  const img = new ImageData(nx, ny), d = img.data;
  const h = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = (i * C - CX) / KX, s = (TOP - 30 + j * C - TOP) / KS + S0;
    h[j * (nx + 1) + i] = parkHill(x, -s) - axisY(s);   // ohne das Gefälle der Achse, nur Rücken und Mulden
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i * C - CX) / KX, s = (j * C - 30) / KS + S0;
    const k = j * (nx + 1) + i, hx = (h[k + 1] - h[k]) / (C / KX), hs = (h[k + nx + 1] - h[k]) / (C / KS);
    // Hang fällt mit s; Licht aus Richtung (-1, -1) auf der Karte
    const slope = Math.hypot(hx, hs);
    const lit = 1 + 3.2 * (-hx * 0.75 - hs * 0.45);
    const rock = Math.min(1, Math.max(0, (Math.abs(x) - 225) / 30)) * Math.min(1, slope * 0.8);
    const dens = forestDensity(line, x, s) * 30;
    const wood = Math.min(1, dens);
    let r = 196 - 40 * wood, gg = 206 - 26 * wood, b = 150 - 30 * wood;
    r += (178 - r) * rock; gg += (176 - gg) * rock; b += (168 - b) * rock;
    const f = Math.max(0.84, Math.min(1.1, lit));
    const o = (j * nx + i) * 4;
    d[o] = r * f; d[o + 1] = gg * f; d[o + 2] = b * f;
    // Rand der Karte läuft ins Papier aus
    const fx = Math.min(i * C, MAP_W - i * C) / 70;
    d[o + 3] = 255 * Math.max(0, Math.min(1, fx)) * Math.max(0, Math.min(1, Math.min(j * C, ny * C - j * C) / 40));
  }
  const tmp = document.createElement('canvas');
  tmp.width = nx; tmp.height = ny;
  tmp.getContext('2d').putImageData(img, 0, 0);
  g.save();
  g.imageSmoothingEnabled = true;
  g.globalAlpha = 0.92;
  g.drawImage(tmp, 0, TOP - 30, nx * C, ny * C);
  g.restore();
}

/** Wo Trails, Lifte und Plätze liegen (dort keine Bäume), als Bild in Kartengröße. */
function trailMask(line, lifts) {
  const cv = document.createElement('canvas');
  cv.width = MAP_W; cv.height = MAP_H;
  const g = cv.getContext('2d');
  g.strokeStyle = '#000'; g.fillStyle = '#000'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 22;
  for (const t of line.trails) { g.beginPath(); path(g, t); g.stroke(); }
  g.lineWidth = 16;
  for (const L of lifts) { const [a, b] = [toMap(L.A.x, L.A.z), toMap(L.B.x, L.B.z)]; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  for (const P of Object.values(line.plazas)) { const [x, y] = toMap(P.x, -P.s); g.beginPath(); g.ellipse(x, y, P.r * KX + 14, P.r * KS + 14, 0, 0, 7); g.fill(); }
  return g.getImageData(0, 0, MAP_W, MAP_H).data;
}

/** Wald als kleine Bäume mit Schatten, Dichte aus dem Gelände. */
function forest(g, line, mask) {
  const rnd = mulberry32(77), step = 13;
  const list = [];
  for (let py = TOP - 10; py < BOT + 20; py += step * 0.8) for (let px = 20; px < MAP_W - 20; px += step) {
    const x = px + (rnd() - 0.5) * step, y = py + (rnd() - 0.5) * step;
    const wx = (x - CX) / KX, s = (y - TOP) / KS + S0;
    if (Math.abs(wx) > 245 || y < TOP + 6) continue;
    const p = Math.min(0.95, forestDensity(line, wx, s) * 30);
    if (rnd() > p) continue;
    const mi = (Math.round(y) * MAP_W + Math.round(x)) * 4 + 3;
    if (mask[mi] > 0) continue;
    list.push([x, y, 0.8 + rnd() * 0.5, rnd()]);
  }
  list.sort((a, b) => a[1] - b[1]);
  for (const [x, y, k, v] of list) {
    const w = 6 * k, h = 15 * k;
    g.fillStyle = 'rgba(30,40,25,0.25)';
    g.beginPath(); g.ellipse(x + 4, y + 1, w * 0.9, 2.5, 0, 0, 7); g.fill();
    g.fillStyle = v < 0.5 ? '#2F5A35' : '#386940';
    g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x - w, y); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,220,0.18)';
    g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y); g.lineTo(x - w, y); g.closePath(); g.fill();
  }
}

function path(g, t) {
  for (let i = 0; i <= t.end; i += 3) { const [x, y] = toMap(t.X[i], t.Z[i]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  const [x, y] = toMap(t.X[t.end], t.Z[t.end]);
  g.lineTo(x, y);
}

function trail(g, t) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(255,253,245,0.95)'; g.lineWidth = 9;
  g.beginPath(); path(g, t); g.stroke();
  g.strokeStyle = DIFF[t.diff].c; g.lineWidth = 5;
  if (t.diff === 'schwarz') g.setLineDash([]);
  g.beginPath(); path(g, t); g.stroke();
}

function lift(g, L) {
  const [ax, ay] = toMap(L.A.x, L.A.z), [bx, by] = toMap(L.B.x, L.B.z);
  g.strokeStyle = INK; g.lineWidth = L.def.kind === 'gondel' ? 3 : 2;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny);
  for (const T of L.towers) {
    const [x, y] = toMap(T.x, T.z);
    g.beginPath(); g.moveTo(x - nx / nl * 6, y - ny / nl * 6); g.lineTo(x + nx / nl * 6, y + ny / nl * 6); g.stroke();
  }
  for (const [x, y] of [[ax, ay], [bx, by]]) { g.fillStyle = INK; g.fillRect(x - 9, y - 7, 18, 14); g.fillStyle = FERN; g.fillRect(x - 9, y - 7, 18, 4); }
}

function plazas(g, line) {
  for (const P of Object.values(line.plazas)) {
    const [x, y] = toMap(P.x, -P.s);
    g.fillStyle = 'rgba(214,196,160,0.95)';
    g.strokeStyle = 'rgba(120,100,70,0.6)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, y, P.r * KX * 0.75, Math.max(9, P.r * KS * 1.6), 0, 0, 7); g.fill(); g.stroke();
  }
}

/** Beschriftung ohne Überlappung: Trails, Plätze, Lifte, Hütten. */
function labels(g, line, lifts, pois) {
  const boxes = [];
  const free = (b) => b[0] > 10 && b[2] < MAP_W - 10 && !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  // Plätze zuerst, groß
  g.textBaseline = 'middle';
  for (const P of Object.values(line.plazas)) {
    const [x, y] = toMap(P.x, -P.s);
    g.font = '700 30px "Big Shoulders Stencil Display", sans-serif';
    const w = g.measureText(P.name.toUpperCase()).width + 20, b = [x - w / 2, y - 40, x + w / 2, y - 10];
    boxes.push([x - P.r * KX * 0.75, y - 12, x + P.r * KX * 0.75, y + 12]);
    if (!free(b)) b[1] += 54, b[3] += 54;
    boxes.push(b);
    g.fillStyle = INK; g.fillRect(b[0], b[1], w, 30);
    g.fillStyle = PAPER; g.textAlign = 'center'; g.fillText(P.name.toUpperCase(), x, b[1] + 16);
  }
  for (const L of lifts) {
    const [ax, ay] = toMap(L.A.x, L.A.z), [bx, by] = toMap(L.B.x, L.B.z);
    const x = ax + (bx - ax) * 0.42, y = ay + (by - ay) * 0.42;
    g.font = '600 20px "Instrument Sans", sans-serif';
    const name = L.def.name, w = g.measureText(name).width + 16;
    let b = [x + 10, y - 13, x + 10 + w, y + 13];
    if (!free(b)) b = [x - 10 - w, y - 13, x - 10, y + 13];
    boxes.push(b);
    g.fillStyle = 'rgba(255,253,245,0.92)'; g.fillRect(b[0], b[1], w, 26);
    g.fillStyle = INK; g.textAlign = 'left'; g.fillText(name, b[0] + 8, b[1] + 14);
  }
  for (const p of pois) {
    const [x, y] = toMap(p.x, p.z);
    g.fillStyle = '#B5653A'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
    g.strokeStyle = PAPER; g.lineWidth = 2.5; g.stroke();
    g.font = '600 19px "Instrument Sans", sans-serif';
    const w = g.measureText(p.name).width + 14;
    let b = [x + 14, y - 12, x + 14 + w, y + 12];
    if (!free(b)) b = [x - 14 - w, y - 12, x - 14, y + 12];
    boxes.push(b);
    g.fillStyle = 'rgba(255,253,245,0.9)'; g.fillRect(b[0], b[1], w, 24);
    g.fillStyle = '#6B3A1F'; g.textAlign = 'left'; g.fillText(p.name, b[0] + 7, b[1] + 13);
  }
  // Trails: Schild mit Farbe auf der Linie, erste freie Stelle
  g.font = '700 21px "Instrument Sans", sans-serif';
  for (const t of line.trails) {
    const w = g.measureText(t.name).width + 18;
    for (const f of [0.5, 0.38, 0.62, 0.28, 0.72, 0.2, 0.8, 0.45, 0.55]) {
      const i = Math.round(t.end * f), [x, y] = toMap(t.X[i], t.Z[i]), b = [x - w / 2, y - 14, x + w / 2, y + 14];
      if (!free(b)) continue;
      boxes.push(b);
      g.fillStyle = DIFF[t.diff].c; g.fillRect(b[0], b[1], w, 28);
      g.strokeStyle = 'rgba(255,253,245,0.95)'; g.lineWidth = 2; g.strokeRect(b[0], b[1], w, 28);
      g.fillStyle = '#FFFDF5'; g.textAlign = 'center'; g.fillText(t.name, x, y + 1);
      break;
    }
  }
}

function header(g) {
  g.fillStyle = INK; g.fillRect(0, 0, MAP_W, 150);
  g.fillStyle = FERN; g.fillRect(0, 150, MAP_W, 8);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = PAPER; g.font = TITLE; g.fillText('SCIROTRAIL', 60, 122);
  g.font = '600 26px "Instrument Sans", sans-serif'; g.fillStyle = FERN; g.textAlign = 'right';
  g.fillText('Bikepark', MAP_W - 60, 72);
  g.fillStyle = PAPER; g.fillText('Trailkarte', MAP_W - 60, 110);
}

function legend(g) {
  const y0 = BOT + 60;
  g.fillStyle = 'rgba(23,33,27,0.06)'; g.fillRect(40, y0 - 30, MAP_W - 80, MAP_H - y0 - 10);
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '600 24px "Instrument Sans", sans-serif';
  Object.values(DIFF).forEach((d, i) => {
    const x = 80 + (i % 2) * 330, y = y0 + 10 + Math.floor(i / 2) * 50;
    g.strokeStyle = '#FFFDF5'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 56, y); g.stroke();
    g.strokeStyle = d.c; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 56, y); g.stroke();
    g.fillStyle = INK; g.fillText(d.t, x + 74, y);
  });
  const x = 760;
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y0 + 10); g.lineTo(x + 56, y0 + 10); g.stroke();
  g.fillStyle = INK; g.fillRect(x - 6, y0 + 3, 14, 14); g.fillText('Lift', x + 74, y0 + 10);
  youMark(g, x + 26, y0 + 60, -Math.PI / 2, 1);
  g.fillStyle = INK; g.fillText('Du bist hier', x + 74, y0 + 60);
}

/** Falzkanten: eine Mittelfalte und zwei Querfalten, leicht schattiert. */
function folds(g) {
  const v = (x, w) => { const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(60,40,20,0.16)'); gr.addColorStop(0.52, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - w, 0, 2 * w, MAP_H); };
  v(MAP_W / 2, 14);
  for (const y of [MAP_H / 3, (2 * MAP_H) / 3]) { const gr = g.createLinearGradient(0, y - 8, 0, y + 8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(60,40,20,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y - 8, MAP_W, 16); }
}

/** Pfeil „Du bist hier“, a = Richtung auf der Karte (0 nach rechts). */
function youMark(g, x, y, a, pulse) {
  g.save();
  g.translate(x, y);
  g.scale(1.35, 1.35);
  g.fillStyle = `rgba(198,214,74,${0.25 * pulse})`;
  g.beginPath(); g.arc(0, 0, 26 + 8 * (1 - pulse), 0, 7); g.fill();
  g.rotate(a);
  g.fillStyle = FERN; g.strokeStyle = INK; g.lineWidth = 3.5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(18, 0); g.lineTo(-12, 12); g.lineTo(-5, 0); g.lineTo(-12, -12); g.closePath(); g.fill(); g.stroke();
  g.restore();
}

/** Karte mit Punkt: base kopieren, Pfeil an Weltposition (x, z) mit Fahrtrichtung (dx, dz). */
export function drawYou(out, base, x, z, dx, dz, pulse = 1) {
  const g = out.getContext('2d');
  g.drawImage(base, 0, 0);
  const [px, py] = toMap(x, z), [qx, qy] = toMap(x + dx, z + dz);
  youMark(g, px, py, Math.atan2(qy - py, qx - px), pulse);
}

/** Umschlag (Rückseite der rechten Hälfte, im gefalteten Zustand vorn). */
export function drawCover() {
  const cv = document.createElement('canvas');
  cv.width = MAP_W / 2; cv.height = MAP_H;
  const g = cv.getContext('2d'), W = cv.width;
  g.fillStyle = INK; g.fillRect(0, 0, W, MAP_H);
  // Bergumriss in Farnlicht
  g.strokeStyle = FERN; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(30, 1150); g.lineTo(160, 900); g.lineTo(230, 980); g.lineTo(330, 700); g.lineTo(430, 880); g.lineTo(500, 820); g.lineTo(W - 30, 1150); g.stroke();
  g.lineWidth = 3; g.setLineDash([12, 12]);
  g.beginPath(); g.moveTo(330, 700); g.bezierCurveTo(260, 820, 380, 900, 280, 1000); g.bezierCurveTo(200, 1080, 300, 1110, 250, 1150); g.stroke();
  g.setLineDash([]);
  g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '800 104px "Big Shoulders Stencil Display", sans-serif';
  g.fillText('SCIRO', W / 2, 420); g.fillText('TRAIL', W / 2, 520);
  g.font = '600 30px "Instrument Sans", sans-serif'; g.fillStyle = FERN;
  g.fillText('Bikepark', W / 2, 590);
  g.fillStyle = PAPER; g.fillText('Trailkarte', W / 2, 1300);
  g.fillStyle = FERN; g.fillRect(0, MAP_H - 60, W, 16);
  return cv;
}

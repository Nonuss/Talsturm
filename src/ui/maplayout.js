// Trailkarte, Teil ohne Zeichnen (läuft in Node): Lage auf der Karte, vereinfachte Trails und Beschriftung, die sich nie überschneidet.
// Panorama aus dem Tal gesehen: Gipfel oben und schmal, Tal unten und breit.
import { mulberry32 } from '../mathutil.js';
import { STOPS } from '../trail/park/stops.js';

export const MAP_W = 2400, MAP_H = 2000, BAND = 1868;   // ab BAND die Leiste mit der Legende
export const TOP = 330, BOT = 1640, S0 = 0, S1 = 3500;
const CX = MAP_W / 2, K0 = 2.5, K1 = 4.05;
const tOf = (s) => (s - S0) / (S1 - S0);
export const kxAt = (s) => K0 + (K1 - K0) * Math.min(1.15, Math.max(-0.1, tOf(s)));

/** Weltpunkt (x, z) auf die Karte und zurück. */
export const toMap = (x, z) => [CX + x * kxAt(-z), TOP + (BOT - TOP) * tOf(-z)];
export const fromMap = (px, py) => { const s = S0 + (S1 - S0) * (py - TOP) / (BOT - TOP); return [(px - CX) / kxAt(s), s]; };

/** Trails wie auf gedruckten Karten: Richtung und Kehren bleiben, der Ausschlag ist kleiner und die Ecken sind rund. */
const LINES = new WeakMap();
export function trailLines(line) {
  if (LINES.has(line)) return LINES.get(line);
  const out = new Map();
  for (const t of line.trails) {
    const n = t.end + 1, sum = new Float64Array(n + 1), pts = [];
    for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + t.X[i];
    const mean = (i, w) => { const a = Math.max(0, i - w), b = Math.min(n - 1, i + w); return (sum[b + 1] - sum[a]) / (b - a + 1); };
    for (let i = 0; i < n; i += 3) {
      const ende = Math.min(1, Math.min(i, n - 1 - i) / 70), breit = mean(i, 130), x = breit + (mean(i, 7) - breit) * (1 - 0.42 * ende);
      pts.push(toMap(x * ende + mean(i, 7) * (1 - ende), t.Z[i]));
    }
    out.set(t, pts);
  }
  LINES.set(line, out);
  return out;
}

/** Lage des Spielers: auf einem Trail genau auf der gezeichneten Linie, sonst am echten Ort. you: { x, z, path, s }. */
export function youPoint(line, you) {
  const pts = you.path && trailLines(line).get(you.path);
  if (pts) {
    const i = Math.max(0, Math.min(you.path.end, Math.round(you.s)));
    if (Math.hypot(you.path.X[i] - you.x, you.path.Z[i] - you.z) < 14) { const f = Math.min(pts.length - 1.001, i / 3), k = Math.floor(f), g = f - k; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * g, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * g]; }
  }
  return toMap(you.x, you.z);
}

export const FONT = {
  station: '700 54px "Big Shoulders Stencil Display", sans-serif', trail: '700 42px "Instrument Sans", sans-serif',
  ort: '600 38px "Instrument Sans", sans-serif', lift: '600 38px "Instrument Sans", sans-serif',
};
const HOEHE = { station: 74, trail: 58, ort: 50, lift: 50 }, RAND = { station: 102, trail: 36, ort: 28, lift: 28 };   // Station: links das Feld mit der Zahl
const TITEL = [0, 0, 900, 250], LUFT = 7;
export const overlap = (a, b, d = 0) => a[0] < b[2] + d && a[2] > b[0] - d && a[1] < b[3] + d && a[3] > b[1] - d;

/**
 * Alle Schilder mit fertigem Platz: { art, text, box, at, strich, key, id, diff }. measure(font, text) liefert die Breite.
 * Jedes Schild sucht rund um seinen Punkt die Stelle, die nichts berührt und am wenigsten Trail verdeckt.
 */
export function mapLabels(line, lifts, pois, measure) {
  const out = [], trailPts = [...trailLines(line).values()].flat();
  // Zeichen der Stationen und Punkte der Hütten sind selbst Sperrflächen
  const marks = [];
  STOPS.forEach((S, i) => { const [x, y] = toMap(S.x, S.z); marks.push({ art: 'station', id: S.id, text: S.name, key: String(i + 1), at: [x, y], r: 27 }); });
  for (const p of pois) marks.push({ art: 'ort', text: p.name, at: toMap(p.x, p.z), r: 15 });
  // Punkte, die sich berühren würden (im Tal liegt alles dicht), ein Stück auseinanderrücken; Stationen bleiben, wo sie sind
  for (let it = 0; it < 60; it++) for (const m of marks) if (m.art === 'ort') for (const o of marks) if (o !== m) {
    const dx = m.at[0] - o.at[0], dy = m.at[1] - o.at[1], d = Math.hypot(dx, dy) || 1, soll = (m.r + o.r) * 1.42 + 12;
    if (d < soll) { const f = (soll - d) * 0.5 / d; m.at = [m.at[0] + dx * f, m.at[1] + dy * f]; }
  }
  const punkte = marks.map((m) => [m.at[0] - m.r, m.at[1] - m.r, m.at[0] + m.r, m.at[1] + m.r]);
  let sperre = [];
  const frei = (b) => b[0] > 40 && b[2] < MAP_W - 40 && b[1] > 24 && b[3] < BAND - 16 && !sperre.some((o) => overlap(b, o, LUFT));
  const deckt = (b) => { let k = 0; for (const p of trailPts) if (p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) k++; return k; };
  // Strich vom Punkt zum Schild: Stücke davon dürfen kein anderes Schild treffen und werden selbst gesperrt
  const strich = (at, b, r) => {
    const q = [Math.max(b[0], Math.min(b[2], at[0])), Math.max(b[1], Math.min(b[3], at[1]))], d = Math.hypot(q[0] - at[0], q[1] - at[1]), S = [];
    for (let l = r + 8; l < d - 6; l += 8) { const f = l / d, x = at[0] + (q[0] - at[0]) * f, y = at[1] + (q[1] - at[1]) * f; S.push([x - 3, y - 3, x + 3, y + 3]); }
    return { q, d, S };
  };
  let fertig = [];
  const setze = (m) => {
    const w = Math.ceil(measure(FONT[m.art], m.art === 'station' ? m.text.toUpperCase() : m.text)) + RAND[m.art], h = HOEHE[m.art];
    let best = null;
    for (const d of [10, 34, 62, 100, 150, 210, 280, 360]) {
      for (let k = 0; k < 36; k++) {
        const a = k / 36 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a);
        const cx = m.at[0] + ux * (m.r + d + w / 2 * Math.min(1, Math.abs(ux) * 1.6)), cy = m.at[1] + uy * (m.r + d + h / 2), b = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
        if (!frei(b)) continue;
        const L = strich(m.at, b, m.r);
        if (L.S.some((s) => sperre.some((o, i) => i !== m.eigen && overlap(s, o)))) continue;
        const cost = deckt(b) * 3 + L.d * 0.5 + (Math.abs(uy) > 0.5 ? 6 : 0);
        if (!best || cost < best.cost) best = { cost, b, L };
      }
      if (best && best.cost < 40) break;
    }
    if (!best) return 1e4;
    sperre.push(best.b, ...best.L.S);
    fertig.push({ ...m, box: best.b, strich: best.L.d > m.r + 26 ? best.L.q : null });
    return best.cost;
  };
  marks.forEach((m, i) => { m.eigen = 1 + i; });
  // Hütten in mehreren Reihenfolgen probieren (Stationen zuerst) und die beste nehmen
  const st = marks.filter((m) => m.art === 'station'), orte = marks.filter((m) => m.art === 'ort'), rnd = mulberry32(5);
  let top = null;
  for (let v = 0; v < 24 && !(top && v > 8 && top.sum < 1e4); v++) {
    const folge = v ? orte.map((m) => [rnd(), m]).sort((a, b) => a[0] - b[0]).map((q) => q[1]) : orte;
    sperre = [TITEL, ...punkte]; fertig = [];
    let sum = 0;
    for (const m of [...st, ...folge]) sum += setze(m);
    if (!top || sum < top.sum) top = { sum, sperre, fertig };
  }
  sperre = top.sperre; out.push(...top.fertig);
  const lift = lifts.find((L) => L.def.id === 'gondel1');   // ein Schild am langen Seil reicht
  if (lift) for (const f of [0.5, 0.42, 0.58, 0.35, 0.65, 0.28, 0.72]) {
    const at = toMap(lift.A.x + (lift.B.x - lift.A.x) * f, lift.A.z + (lift.B.z - lift.A.z) * f), w = Math.ceil(measure(FONT.lift, lift.def.name)) + RAND.lift, b = [at[0] - w / 2, at[1] - 25, at[0] + w / 2, at[1] + 25];
    if (!frei(b)) continue;
    sperre.push(b); out.push({ art: 'lift', text: lift.def.name, at, box: b, strich: null });
    break;
  }
  for (const [t, pts] of trailLines(line)) {
    const w = Math.ceil(measure(FONT.trail, t.name)) + RAND.trail, h = HOEHE.trail;
    for (let j = 0; j < 180; j++) {
      const jj = j % 60, seit = [0, 60, -60][Math.floor(j / 60)], f = 0.45 + (jj % 2 ? 1 : -1) * Math.ceil(jj / 2) * 0.013, p = pts[Math.round((pts.length - 1) * f)], q = [0, 0];
      // in der Mitte des Zickzacks, damit das Schild über seinem Trail sitzt
      const i0 = Math.round((pts.length - 1) * f); let n = 0;
      for (let i = Math.max(0, i0 - 12); i <= Math.min(pts.length - 1, i0 + 12); i++) { q[0] += pts[i][0]; q[1] += pts[i][1]; n++; }
      const cx = q[0] / n + seit, cy = p[1], b = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
      if (!frei(b)) continue;
      sperre.push(b); out.push({ art: 'trail', text: t.name, diff: t.diff, id: t.id, at: [cx, cy], box: b, strich: null });
      break;
    }
  }
  return { labels: out, marks };
}

/** Station unter einem Kartenpunkt (Schild oder Zeichen), sonst null. */
export function stationAt(labels, px, py) {
  for (const l of labels) if (l.art === 'station' && ((px > l.box[0] - 8 && px < l.box[2] + 8 && py > l.box[1] - 8 && py < l.box[3] + 8) || Math.hypot(px - l.at[0], py - l.at[1]) < l.r + 14)) return l;
  return null;
}

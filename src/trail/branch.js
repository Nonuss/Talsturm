// Gabelungen im Endlos-Trail (Stufe 3, Noah 8.12.): Der Trail teilt sich für 160 bis 300 m. Ein Weg ist eine
// Sprunglinie mit großen Tables, der andere Flow oder Technik: in Flow- und Technik-Abschnitten ist der Zweig die
// Sprunglinie, in Sprung-Abschnitten ist er ein Wellenweg zum Umfahren. Zwischen beiden steht Wald (bis rund 25 m).
// Der Zweig fällt wie die Hauptlinie streng in z und liegt auf demselben Hang (Höhe aus der Hauptlinie bei gleichem z,
// geglättet), deshalb ändert er am Hang nichts. Er hat dieselbe Schnittstelle wie TrailLine (at, nearest, features ...);
// vor der Gabel und hinter der Zusammenführung setzt er die Hauptlinie fort.
import { mulberry32, clamp, smoothstep } from '../mathutil.js';
import { placeFeatures, skyFeature } from './features.js';

const DEG = Math.PI / 180;
const KINDS = new Set(['flow', 'holz', 'alm', 'wald', 'platten', 'drop', 'sprung']);   // nicht in Kehren
// mittleres Gefälle der Sprunglinie (sonst zu langsam oder zu schnell für große Tables); flache Linien: große Tables schon ab
// 6,8 m/s an der Kante, dafür 45 m Anlauf zum Treten dazwischen (vBig, gapBig)
const GRADE = [0.078, 0.175], GRADE_FLOW = [0.04, 0.25];
export const FORK_WIN = 40;     // so lange laufen Haupt- und Zweiglinie an Gabel und Zusammenführung nebeneinander

export class Branch {
  constructor(main, o) {
    Object.assign(this, o);   // X Z Y H K, sFork sMerge side zone width
    this.main = main;
    this.seed = main.seed;
    this.fin = this.X.length - 1;
    this.end = this.fin;
    this.features = [];
    this.isBranch = true;
    const n = this.X.length;
    if (!this.XS) this.XS = new Array(n).fill(0);
    this.BK = new Array(n).fill(0);
    // Strecke der Hauptlinie bei gleicher Höhe z (Fortschritt, Stücke der Welt)
    this.SM = this.Z.map((z) => main.sAtZ(z));
  }
  ensure() {}
  zoneAt(t) { return t < 0 || t > this.end ? this.main.zoneAt(this._ms(t)) : this.zone; }
  _ms(t) { return t < 0 ? this.sFork + t : this.sMerge + (t - this.end); }
  // Breite: an Gabel und Zusammenführung wie die Hauptlinie, nach 15 m die eigene
  widthAt(t) {
    if (t < 0 || t > this.end) return this.main.widthAt(this._ms(t));
    const k = smoothstep(0, 15, Math.min(t, this.end - t));
    return this.main.widthAt(this.mainS(t)) * (1 - k) + this.width * k;
  }
  reliefAt(t) { return this.main.reliefAt(this.mainS(t)); }
  gradeAt(t) {
    if (t < 0 || t > this.end - 1) return this.main.gradeAt(this._ms(t));
    const i = Math.max(0, Math.floor(t) - 5), j = Math.min(this.end, Math.floor(t) + 5);
    return (this.Y[i] - this.Y[j]) / (j - i);
  }
  /** Strecke der Hauptlinie auf derselben Höhe z. */
  mainS(t) {
    if (t <= 0) return this.sFork + t;
    if (t >= this.end) return this.sMerge + (t - this.end);
    const i = Math.floor(t), f = t - i;
    return this.SM[i] + (this.SM[i + 1] - this.SM[i]) * f;
  }
  at(t) {
    if (t < 0 || t > this.end) return this.main.at(this._ms(t));
    const i = Math.min(Math.floor(t), this.end - 1), f = t - i, j = i + 1;
    const L = (A) => A[i] + (A[j] - A[i]) * f;
    return { s: t, x: L(this.X), z: L(this.Z), y: L(this.Y), heading: L(this.H), width: this.widthAt(t), bank: 0, xs: L(this.XS), zone: this.zone };
  }
  /** Strecke t, bei der der Zweig die Höhe z erreicht (auf 0 bis Ende begrenzt). */
  sAtZ(z) {
    const Z = this.Z;
    if (z >= Z[0]) return 0;
    if (z <= Z[this.end]) return this.end;
    let lo = 0, hi = this.end;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Z[m] > z) lo = m; else hi = m; }
    return lo + (Z[lo] - z) / (Z[lo] - Z[hi]);
  }
  nearest(x, z) {
    const n = nearestOn(this, x, z);
    n.s = clamp(n.s, 0, this.end);
    return n;
  }
}

/** Nächster Punkt auf einem Weg (gleiches Verfahren wie TrailLine.nearest, ohne nachzuerzeugen). */
export function nearestOn(P, x, z) {
  const R = 15, sA = Math.max(0, Math.floor(P.sAtZ(z + R))), sB = Math.min(P.fin, Math.ceil(P.sAtZ(z - R)));
  let best = sA, bd = Infinity;
  for (let i = sA; i <= sB; i++) { const dx = P.X[i] - x, dz = P.Z[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
  let s = best, bdd = Infinity;
  for (const i of [best - 1, best]) {
    if (i < 0 || i + 1 > P.fin) continue;
    const ax = P.X[i], az = P.Z[i], ex = P.X[i + 1] - ax, ez = P.Z[i + 1] - az;
    const t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1);
    const px = ax + ex * t - x, pz = az + ez * t - z, d = px * px + pz * pz;
    if (d < bdd) { bdd = d; s = i + t; }
  }
  const i = Math.min(Math.floor(s), P.fin - 1), f = s - i;
  const px = P.X[i] + (P.X[i + 1] - P.X[i]) * f, pz = P.Z[i] + (P.Z[i + 1] - P.Z[i]) * f, h = P.H[i] + (P.H[i + 1] - P.H[i]) * f;
  const along = (x - px) * Math.sin(h) - (z - pz) * Math.cos(h);
  return { s: s + along, u: (x - px) * Math.cos(h) + (z - pz) * Math.sin(h) };
}

/** Plant den Zweig eines Abschnitts oder null. Braucht die Hauptlinie bis zum Abschnittsende (ensure). */
export function planBranch(line, zone) {
  if (!KINDS.has(zone.kind) || zone.i < 1) return null;
  const jumps = zone.kind !== 'sprung';   // Zweig ist die Sprunglinie, sonst der Wellenweg neben den Sprüngen
  const prev = line.branches[line.branches.length - 1];
  const rnd = mulberry32(line.seed * 2909 + zone.i * 31337 + 17);
  rnd();
  const next = line.zones[zone.i + 1];
  // Hochpfade in Holz-Abschnitten gehen vor (Gabel und Zusammenführung nie darauf), im Wald weicht der Hochpfad der Gabel
  const skies = [zone, next].filter((z) => z?.kind === 'holz').map((z) => skyFeature(line, z)).filter(Boolean);
  const L0 = 200 + rnd() * 100, D = 18 + rnd() * 7, w = 2.5 + rnd() * 0.5, side0 = rnd() < 0.5 ? -1 : 1;
  // Gabel im Abschnitt, Zusammenführung darf im nächsten liegen; erst die gewürfelte Länge, dann kürzer
  let tries = 0;
  for (const L of L0 > 190 ? [L0, L0 - 40] : [L0]) {
    for (let a = Math.max(zone.s0 + 30, prev ? prev.sMerge + 80 : 0); a <= zone.s1 - 20 && a + L <= (next.kind === 'mega' ? zone.s1 - 20 : next.s1 - 40); a += 4) {
      const b = a + L;
      if (!straight(line, a - 4, a + 12) || !straight(line, b - 12, b + 4)) continue;
      // an der Gabel und nach der Zusammenführung keine enge Kurve: man kommt mit Tempo (an der Gabel bis 10 m/s)
      let tight = false;
      for (let q = Math.floor(a - 15); q < a + 15 && !tight; q++) tight = Math.abs(line.K[q] || 0) > 1 / 25;
      for (let q = Math.floor(b); q < b + 30 && !tight; q++) tight = Math.abs(line.K[q] || 0) > 1 / 14;
      if (tight) continue;
      for (const side of [side0, -side0]) {
        const o = shape(line, a, b, side, D, w, jumps ? GRADE : GRADE_FLOW);
        if (!o) continue;
        const len = o.X.length - 1, z0 = { i: zone.i + 10000, s0: 0, s1: len, len, branch: true };
        const br = new Branch(line, { ...o, sFork: a, sMerge: b, side, width: w, D, jumps,
          zone: jumps ? { ...z0, kind: 'sprung', diff: 'rot', name: 'Sprunglinie', vBig: 6.8, gapBig: 45, onlyBig: true, ped: 0.82 } : { ...z0, kind: 'flow', diff: 'blau', name: 'Wellenweg' } });
        if (skies.length) { const blk = branchFeatures(line, br); if (skies.some((f) => blk.some(([p, q]) => f.s1 + 4 > p && f.s0 - 4 < q))) continue; }
        // nur eine echte Sprunglinie: mindestens zwei große Tables
        br.features = placeFeatures(br, br.zone);
        if (!jumps || br.features.length >= 2) return br;
        if (++tries >= 3) return null;
      }
    }
  }
  return null;
}

/** Hauptlinie ohne Anlieger (Querneigung): dort dürfen sich die Wege überlagern. */
function straight(line, s0, s1) {
  for (let s = Math.floor(s0); s <= s1; s++) if (Math.abs(line.XS[s] || 0) > 0.01) return false;
  return true;
}

// seitlicher Abstand: zweigt im ersten Drittel ab, läuft D Meter neben der Hauptlinie, kehrt im letzten Drittel zurück
const bump = (q) => smoothstep(0, 0.3, q) * smoothstep(1, 0.7, q);

/** Form des Zweigs: geglättete Hauptlinie plus seitlicher Abstand bump. */
function shape(line, a, b, side, D, w, grade) {
  const A = line.at(a), B = line.at(b), za = A.z, Dz = za - B.z;
  // Grundlinie: Hauptlinie bei gleichem z, in der Mitte über ±15 m geglättet (folgt ihren Bögen, ohne jeden Schlenker)
  const n = Math.ceil(Dz / 0.25), mx = [], P = [0], R = 60;
  for (let k = 0; k <= n; k++) { mx.push(line.at(line.sAtZ(za - k / n * Dz)).x); P.push(P[k] + mx[k]); }
  const xAt = (k) => {
    const q = k / n, lo = Math.max(0, k - R), hi = Math.min(n, k + R), w = smoothstep(0, 0.12, q) * smoothstep(1, 0.88, q);
    return mx[k] + w * ((P[hi + 1] - P[lo]) / (hi - lo + 1) - mx[k]) + side * D * bump(q);
  };
  // fein abtasten, dann auf 1 m Bogenlänge umrechnen
  const px = [], pz = [], cum = [0];
  for (let k = 0; k <= n; k++) { px.push(xAt(k)); pz.push(za - k / n * Dz); if (k) cum.push(cum[k - 1] + Math.hypot(px[k] - px[k - 1], pz[k] - pz[k - 1])); }
  const len = cum[n], X = [], Z = [];
  for (let t = 0, k = 0; t <= len; t++) {
    while (k < n - 1 && cum[k + 1] < t) k++;
    const f = (t - cum[k]) / (cum[k + 1] - cum[k]);
    X.push(px[k] + (px[k + 1] - px[k]) * f); Z.push(pz[k] + (pz[k + 1] - pz[k]) * f);
  }
  X[X.length - 1] = B.x; Z[Z.length - 1] = B.z;
  const m = X.length, H = [], K = [], yh = [], Y = [], XS = [];
  const g = (A.y - B.y) / (m - 1);   // Enden liegen genau auf der Hauptlinie
  if (g < grade[0] || g > grade[1]) return null;
  for (let i = 0; i < m; i++) { const j = Math.min(i, m - 2); H.push(Math.atan2(X[j + 1] - X[j], -(Z[j + 1] - Z[j]))); }
  H[0] = A.heading; H[m - 1] = B.heading;
  for (let i = 0; i < m; i++) K.push((H[Math.min(m - 1, i + 1)] - H[Math.max(0, i - 1)]) / 2);
  // Prüfen: nicht zu quer, im Tal, nie über die Hauptlinie, in der Mitte durch Wald getrennt
  const wm = line.widthAt((a + b) / 2);
  for (let i = 0; i < m; i++) if (Math.abs(H[i]) > 55 * DEG || Math.abs(X[i]) > 110) return null;
  for (let i = 0; i < m; i += 2) {
    const q = i / (m - 1);
    if (q < 0.06 || q > 0.94) continue;
    const u = side * line.nearest(X[i], Z[i]).u;
    const need = Math.max(0.6 * D * bump(q), q > 0.3 && q < 0.7 ? Math.max(12, (wm + w) / 2 + 6) : 0);
    if (u < need || u > D + 8) return null;   // getrennt, aber nicht weit weg (Hauptlinie biegt ab)
    if (Math.abs(X[i] - line.at(line.sAtZ(Z[i])).x) > 45) return null;
  }
  // Höhe: Hang bei gleichem z, über bis zu ±15 m geglättet. Wo sich die Wege überlagern, gilt die Fläche der
  // Hauptlinie (quer eben, bei schräg laufendem Trail nicht gleich dem Hang bei z), sonst entstünde eine Stufe
  for (let i = 0; i < m; i++) yh.push(line.at(line.sAtZ(Z[i])).y);
  const u0 = (wm + w) / 2;
  for (let i = 0; i < m; i++) {
    const r = Math.min(15, i, m - 1 - i);
    let s = 0;
    for (let j = i - r; j <= i + r; j++) s += yh[j];
    // Fläche der Hauptlinie samt Querneigung (Anlieger) an einem Punkt
    const surf = (q) => { const a = line.at(q.s); return a.y + a.xs * clamp(q.u, -a.width / 2, a.width / 2); };
    const n = line.nearest(X[i], Z[i]), k = smoothstep(u0, u0 + 8, Math.abs(n.u)), y = surf(n);
    Y.push(y * (1 - k) + k * s / (2 * r + 1));
    // Querneigung wie die Fläche der Hauptlinie (der Zweig läuft schräg zu ihr), außerhalb eben
    const c = line.nearest(X[i] + Math.cos(H[i]), Z[i] + Math.sin(H[i]));
    XS.push((surf(c) - y) * (1 - k));
  }
  return { X, Z, Y, H, K, XS };
}

/** Stellen der Hauptlinie, an denen keine Hindernisse stehen dürfen (der Zweig hat seine schon). */
export function branchFeatures(line, br) {
  // Hauptlinie frei, wo der Zweig näher als 10 m ist (Gabel, Zusammenführung)
  const block = [];
  for (let i = 0; i <= br.end; i++) {
    if (Math.abs(line.nearest(br.X[i], br.Z[i]).u) >= 10) continue;
    const s = br.SM[i], last = block[block.length - 1];
    if (last && s - last[1] < 8) last[1] = s; else block.push([s, s]);
  }
  for (const k of block) { k[0] -= 15; k[1] += 15; }
  if (block.length) block[0][0] = Math.min(block[0][0], br.sFork - 45);   // Anfahrt zur Gabel frei (dort wird gewählt)
  return block;
}

/** Zweige, die bei Höhe z liegen (mit Rand). */
export function branchesAt(line, z, margin = 20) {
  const B = line.branches, out = [];
  if (!B) return out;
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i];
    if (b.Z[b.end] - margin > z) break;   // älter und weiter oben: alle weiteren auch
    if (z <= b.Z[0] + margin) out.push(b);
  }
  return out;
}

/** Auf welchem Weg fährt man bei x, z? Hauptlinie oder Zweig; prev bleibt bei Gleichstand (0,5 m Spielraum). */
export function locate(line, x, z, prev = line) {
  if (line.virtual) return locatePark(line, x, z, prev);
  const n = line.nearest(x, z);
  // Maß: Abstand zur Mitte des Wegs (nicht zum Rand, sonst zöge ein breiter Zweig schon an der Gabel)
  let best = { path: line, s: n.s, u: n.u, sMain: n.s }, score = Math.abs(n.u) - (prev === line ? 0.5 : 0);
  if (line.branches) {
    line.ensure(n.s + 30);
    for (const b of branchesAt(line, z)) {
      const m = b.nearest(x, z);
      if (m.s <= 0 || m.s >= b.end) continue;
      const sc = Math.abs(m.u) - (prev === b ? 0.5 : 0);
      if (sc < score) { score = sc; best = { path: b, s: m.s, u: m.u, sMain: b.mainS(m.s) }; }
    }
  }
  return best;
}

/** Bikepark: nächster Trail (Mitte); vor Anfang oder hinter Ende zählt der Abstand zum Endpunkt (auf den Plätzen). */
function locatePark(line, x, z, prev) {
  let best = null, score = Infinity;
  for (const t of line.trailsAt(z, 40)) {
    const m = t.nearest(x, z), sc0 = m.s < 0 ? Math.hypot(t.X[0] - x, t.Z[0] - z) : m.s > t.end ? Math.hypot(t.X[t.end] - x, t.Z[t.end] - z) : Math.abs(m.u);
    const sc = sc0 - (prev === t ? 0.5 : 0), s = clamp(m.s, 0, t.end);
    if (sc < score) { score = sc; best = { path: t, s, u: m.u, sMain: t.mainS(s) }; }
  }
  if (best) return best;
  const t = prev && !prev.virtual ? prev : line.trails[0], s = clamp(t.nearest(x, z).s, 0, t.end);
  return { path: t, s, u: 0, sMain: t.mainS(s) };
}

/** Weg zum Lenken und Tempo: ab 40 m vor einer Gabel schon der gewünschte Weg (Sprunglinie oder nicht; Strecke ab der Gabel genähert). */
export function steerPath(line, path, ps, wantJumps) {
  if (path !== line || !line.branches) return { path, ps };
  for (const b of line.branches) if (b.jumps === wantJumps && ps > b.sFork - 40 && ps < b.sFork + 25) return { path: b, ps: ps - b.sFork };
  return { path, ps };
}

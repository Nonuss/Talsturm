// Netze des Graumodells, ohne THREE und ohne Browser berechenbar (Tests in Node).
// Trail-Streifen: fein (rund 0,25 m), folgt dem Trail samt Umfahrungen und Böschung, Farbe nach Bodenart.
// Gelände-Stück: grob (1 m), unter dem Trail-Streifen etwas abgesenkt, damit der feine Streifen immer oben liegt.
import { clamp, smoothstep, vnoise } from '../mathutil.js';
import { bypassAt } from '../trail/features.js';
import { BIOMES } from '../trail/biome.js';
import { SKILL_BOXES, skillAt } from '../trail/park/skillpark.js';

const SANDL = [0.88, 0.68, 0.48];   // heller Sand (sRGB wie die Bodenfarben)
const MOSS = [0.25, 0.37, 0.13];   // Moospolster auf Waldboden und Fels
// Flussufer: Kies, in Sandstein-Welten rötlich; Flussbett dunkel (durchs Wasser gesehen)
const KIES = [0.58, 0.56, 0.52], KIES_R = [0.62, 0.52, 0.44], BETT = [0.26, 0.25, 0.21];
// Sandsteinschichten an steilen Wänden in Rotfels: Creme, Orange, Rotbraun nach der Höhe
const STRATA = [[0.9, 0.7, 0.52], [0.8, 0.45, 0.26], [0.56, 0.25, 0.15]];
const PLATZ = [0.55, 0.5, 0.43];   // Kies auf den Plätzen des Bikeparks

const NC = 57;          // Spalten quer über den Streifen
const SIDE = 2.5;       // Böschung je Seite (wie terrain.js)
const COL = {
  'Erde fest': [0.46, 0.39, 0.31], 'Erde lose': [0.5, 0.43, 0.34], Wurzeln: [0.3, 0.24, 0.18],
  Fels: [0.43, 0.42, 0.39], Holz: [0.5, 0.33, 0.18], Gras: [0.37, 0.44, 0.23],
};
const GRASS = COL.Gras;
// Bodengewichte [erde, wald, gras, fels] je Bodenart auf der Fahrlinie
const MIX = { 'Erde fest': [1, 0, 0, 0], 'Erde lose': [1, 0, 0, 0], Wurzeln: [0.4, 0.6, 0, 0], Fels: [0, 0, 0, 1], Holz: [1, 0, 0, 0], Gras: [0, 0, 1, 0] };
const FOREST = new Set(['wald', 'kehren']);
const PAL0 = BIOMES.sommer;

function grid(rows, cols) {
  const index = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let k = 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
    // Reihen laufen talwärts, Spalten nach rechts: so zeigt die Vorderseite nach oben
    index[k++] = a; index[k++] = b; index[k++] = d;
    index[k++] = b; index[k++] = e; index[k++] = d;
  }
  return index;
}

/** Grobes Dreiecksfeld über dieselben Eckpunkte: jede sr-te Reihe, jede sc-te Spalte. Erste und letzte Reihe behalten alle
 *  Spalten, damit zum feinen Nachbarstück keine Löcher entstehen. */
export function gridLod(rows, cols, sr, sc) {
  const pick = (n, s) => { const a = []; for (let i = 0; i < n - 1; i += s) a.push(i); a.push(n - 1); return a; };
  const R = pick(rows, sr), C = pick(cols, sc), out = [];
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < C.length - 1; j++) {
    const a = R[i] * cols, d = R[i + 1] * cols, c0 = C[j], c1 = C[j + 1], m = (c0 + c1) >> 1;
    const top = i === 0, bot = i === R.length - 2;
    if (top && !bot) {
      for (let c = c0; c < c1; c++) out.push(a + c, a + c + 1, d + (c < m ? c0 : c1));
      out.push(a + m, d + c1, d + c0);
    } else if (bot && !top) {
      for (let c = c0; c < c1; c++) out.push(a + (c < m ? c0 : c1), d + c + 1, d + c);
      out.push(a + c0, a + c1, d + m);
    } else out.push(a + c0, a + c1, d + c0, a + c1, d + c1, d + c0);
  }
  return new Uint32Array(out);
}

/** Feiner Streifen über Trail, Umfahrungen und Böschung von s0 bis s1. line darf auch ein Zweig sein (branch.js);
 *  under(x, z): dort liegt schon der Streifen der Hauptlinie, der Zweig-Streifen kommt 5 cm darunter (kein Flimmern). */
export function buildTrailStrip(terrain, line, s0, s1, step = 0.25, under = null) {
  const rows = Math.max(2, Math.ceil((s1 - s0) / step) + 1);
  const positions = new Float32Array(rows * NC * 3), colors = new Float32Array(rows * NC * 3), mix = new Float32Array(rows * NC * 4), lane = new Float32Array(rows * NC);
  let k = 0, q = 0;
  for (let r = 0; r < rows; r++) {
    const s = Math.min(s1, s0 + r * step), p = line.at(s), w = p.width / 2;
    const edge = FOREST.has(terrain.park ? terrain.zoneKindAt(p.z) : p.zone.kind) ? 1 : 2;   // Böschung läuft im Wald in Waldboden aus, sonst in Gras
    const P = terrain.palAt ? terrain.palAt(p.z) : PAL0, sand = P.sand;   // Welt (biome.js)
    const b = bypassAt(line, s);
    let ul = Math.max(w, b ? b.left : 0) + SIDE, ur = Math.max(w, b ? b.right : 0) + SIDE;
    // auf der Innenseite enger Kurven nicht über den Kurvenmittelpunkt hinaus
    const kap = line.at(s + 0.5).heading - line.at(Math.max(0, s - 0.5)).heading;
    if (Math.abs(kap) > 1e-4) { const lim = 0.8 / Math.abs(kap); if (kap > 0) ur = Math.min(ur, lim); else ul = Math.min(ul, lim); }
    const cs = Math.cos(p.heading), sn = Math.sin(p.heading);
    for (let c = 0; c < NC; c++) {
      const u = -ul + ((ul + ur) * c) / (NC - 1);
      const x = p.x + cs * u, z = p.z + sn * u, S = terrain.sample(x, z), y = S.h - (under && under(x, z) ? 0.05 : 0), d = S.d;
      positions[k] = x; positions[k + 1] = y; positions[k + 2] = z;
      let col = COL[S.surf.name] || COL['Erde fest'];
      const W = MIX[S.surf.name] || MIX['Erde fest'];
      const rock = d > 0 && S.surf.name === 'Fels';   // Stirn eines Felsbands reicht über die Böschung hinaus
      if (d <= 0 || rock) { mix[q] = W[0]; mix[q + 1] = W[1]; mix[q + 2] = W[2]; mix[q + 3] = W[3]; }
      else { const t = smoothstep(0, SIDE, d); mix[q] = 1 - t + (edge === 2 ? t * sand : 0); mix[q + 1] = edge === 1 ? t : 0; mix[q + 2] = edge === 2 ? t * (1 - sand) : 0; mix[q + 3] = 0; }
      q += 4;
      if (S.plaza) { col = PLATZ.map((v) => v * (0.92 + 0.14 * vnoise(x * 0.8, z * 0.8))); mix[q - 4] = 0.75; mix[q - 3] = 0; mix[q - 2] = 0; mix[q - 1] = 0.25; }
      else if (d <= 0 || rock) {
        const sh = S.surf.name === 'Fels' ? 0.72 + 0.5 * vnoise(x * 1.3 + y * 0.9, z * 1.3 + y * 1.4) : 0.94 + 0.12 * vnoise(x * 1.7, z * 1.7);   // Fels fleckig, auch an der Stirn
        const tn = S.surf.name === 'Fels' ? P.fels.map((v, i) => v / COL.Fels[i]) : S.surf.name === 'Gras' ? P.grass.map((v, i) => v / GRASS[i]) : P.erde;
        // Fahrlinie festgefahren und heller, zum Rand hin lose, dunkler und mit Nadelstreu; dazu feuchte Stellen (v27)
        const erde = W[0] > 0.3, wob = (vnoise(s * 0.07 + 3, 1.7) - 0.5) * w * 0.7;
        const ln = erde ? smoothstep(0.3, 0.95, Math.abs(u - wob * (1 - Math.min(1, Math.abs(u) / w))) / w + (vnoise(x * 0.6, z * 0.6) - 0.5) * 0.5) : 0;
        const damp = erde ? 1 - 0.24 * smoothstep(0.58, 0.8, vnoise(x * 0.08 + 40, z * 0.08)) : 1, st = edge === 1 ? 0.4 * ln * vnoise(x * 1.1 + 7, z * 1.1) : 0;
        lane[k / 3] = ln;
        col = col.map((v, i) => { const c = v * tn[i] * sh * (erde ? (1.08 - 0.2 * ln) * damp : 1); return c + (P.wald[i] - c) * st; });
      } else {
        const t = smoothstep(0, SIDE, d);
        // Waldboden trägt dieselben Moospolster wie das Gelände daneben, sonst endet der Streifen als harte Kante
        const mk = edge === 1 && P.moss ? P.moss * t * smoothstep(0.42, 0.64, vnoise(x * 0.09 + 5, z * 0.09 - 3) * 0.75 + vnoise(x * 0.4, z * 0.4) * 0.25) : 0;
        const E = edge === 1 ? P.wald.map((v, i) => v + (MOSS[i] - v) * mk * 0.85) : P.grass;
        if (mk) { const g = Math.min(mix[q - 3], mk * 0.7); mix[q - 3] -= g; mix[q - 2] += g; }
        lane[k / 3] = 1;
        col = COL['Erde fest'].map((v, i) => v * P.erde[i] + (E[i] - v * P.erde[i]) * t);
      }
      colors[k] = col[0]; colors[k + 1] = col[1]; colors[k + 2] = col[2];
      k += 3;
    }
  }
  return { positions, colors, mix, lane, index: grid(rows, NC), lod: gridLod(rows, NC, 4, 2) };
}

/** Bikepark: feines Netz über Pumptrack oder Übungslinie (Feld B aus skillpark.js), Erde auf den Hügeln, sonst Kies des Platzes. */
export function buildSkillMesh(terrain, B, step = 0.2) {
  const cols = Math.ceil((B.x1 - B.x0) / step) + 1, rows = Math.ceil((B.s1 - B.s0) / step) + 1;
  const positions = new Float32Array(rows * cols * 3), colors = new Float32Array(rows * cols * 3), mix = new Float32Array(rows * cols * 4);
  const P = terrain.palAt ? terrain.palAt(-(B.s0 + B.s1) / 2) : PAL0, E = COL['Erde fest'];
  let k = 0, q = 0;
  for (let r = 0; r < rows; r++) {
    const sv = B.s0 + ((B.s1 - B.s0) * r) / (rows - 1), z = -sv;
    for (let c = 0; c < cols; c++) {
      const x = B.x0 + ((B.x1 - B.x0) * c) / (cols - 1), on = skillAt(x, sv).on;
      positions[k] = x; positions[k + 1] = terrain.height(x, z); positions[k + 2] = z;
      const n = 0.92 + 0.14 * vnoise(x * 0.8, z * 0.8), sh = 0.94 + 0.12 * vnoise(x * 1.7, z * 1.7);
      for (let i = 0; i < 3; i++) colors[k + i] = PLATZ[i] * n + (E[i] * P.erde[i] * sh - PLATZ[i] * n) * on;
      mix[q] = 0.75 + 0.25 * on; mix[q + 1] = 0; mix[q + 2] = 0; mix[q + 3] = 0.25 * (1 - on);
      k += 3; q += 4;
    }
  }
  return { positions, colors, mix, lane: new Float32Array(rows * cols), index: grid(rows, cols), lod: gridLod(rows, cols, 3, 3) };
}

/** Zwei Netze zu einem zusammenfügen (gleiche Felder). */
export function mergeMesh(a, b) {
  const cat = (A, B) => { const C = new A.constructor(A.length + B.length); C.set(A); C.set(B, A.length); return C; };
  const off = a.positions.length / 3;
  const idx = (A, B) => { const C = new Uint32Array(A.length + B.length); C.set(A); for (let i = 0; i < B.length; i++) C[A.length + i] = B[i] + off; return C; };
  return { positions: cat(a.positions, b.positions), colors: cat(a.colors, b.colors), mix: cat(a.mix, b.mix), lane: cat(a.lane, b.lane), index: idx(a.index, b.index), lod: idx(a.lod, b.lod) };
}

/** Teil eines Zweigs, dessen Höhe z zu den Strecken s0 bis s1 der Hauptlinie gehört (Zweigstrecken t0, t1). */
export function branchSpan(b, s0, s1) {
  const T = (s) => {
    if (s <= b.SM[0]) return 0;
    if (s >= b.SM[b.end]) return b.end;
    let lo = 0, hi = b.end;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (b.SM[m] <= s) lo = m; else hi = m; }
    return lo + (s - b.SM[lo]) / (b.SM[hi] - b.SM[lo]);
  };
  return [T(s0), T(s1)];
}

/** Trail-Streifen der Hauptlinie von s0 bis s1 samt den Zweigen auf dieser Höhe. */
export function buildStripWithBranches(terrain, line, s0, s1, step = 0.25) {
  // Bikepark: die Achse ist kein Trail; Streifen der Trails enden am Rand der Plätze
  let m = line.virtual ? null : buildTrailStrip(terrain, line, s0, s1, step);
  for (const b of line.branches || []) {
    if (b.SM[b.end] < s0 || b.SM[0] >= s1) continue;
    let [t0, t1] = branchSpan(b, s0, s1);
    if (b.isPark) { t0 = Math.max(t0, b.stripA); t1 = Math.min(t1, b.stripB); }
    if (t1 - t0 < 0.5) continue;
    if (!m) { m = buildTrailStrip(terrain, b, t0, t1, step); continue; }
    if (t1 - t0 < 0.5) continue;
    const under = (x, z) => { const n = line.nearest(x, z); return Math.abs(n.u) < line.widthAt(n.s) / 2 + SIDE + 0.3; };
    m = mergeMesh(m, buildTrailStrip(terrain, b, t0, t1, step, line.virtual ? null : under));
  }
  // Bikepark: Pumptrack und Übungslinie im Stück, in dem ihr Feld beginnt
  if (line.park) for (const B of SKILL_BOXES) if (B.s0 >= s0 && B.s0 < s1) { const k = buildSkillMesh(terrain, B); m = m ? mergeMesh(m, k) : k; }
  return m || { positions: new Float32Array(9), colors: new Float32Array(9), mix: new Float32Array(12), lane: new Float32Array(3), index: new Uint32Array(0), lod: new Uint32Array(0) };
}

/** Spalten quer: im Band [a, b] (rund um den Trail) mit step, außerhalb mit outer, Ränder genau bei xC ± halfW. */
export function columns(xC, halfW, step = 1, outer = step, band = null) {
  const L = xC - halfW, R = xC + halfW;
  if (!band || outer <= step) { const n = Math.max(2, Math.ceil((2 * halfW) / step) + 1); return Array.from({ length: n }, (_, c) => L + (2 * halfW * c) / (n - 1)); }
  const a = clamp(band[0], L, R), b = clamp(band[1], a, R), xs = [];
  const seg = (x0, x1, st) => { const n = Math.max(1, Math.ceil((x1 - x0) / st - 1e-9)); for (let i = 0; i < n; i++) xs.push(x0 + ((x1 - x0) * i) / n); };
  if (a > L) seg(L, a, outer);
  if (b > a) seg(a, b, step);
  if (R > b) seg(b, R, outer);
  xs.push(R);
  return xs;
}

const BEND = 0.3;   // m
const PROBE = [[0.5, 0.5], [0.5, 0], [0, 0.5], [0.25, 0.25], [0.75, 0.75]];
/** Das grobe Netz schneidet zwischen seinen Eckpunkten durch Mulden des feinen Streifens (Innenseite von Anliegern) und stach
 *  dort als grüner Fleck durch. Je Masche am Trail nachmessen und nur Eckpunkte unter dem Streifen so weit senken wie nötig. */
export function sinkUnderStrip(terrain, P, dist, nz, nx) {
  // Nur wo sich der Boden zwischen den Eckpunkten merklich krümmt; sonst reichen die 0,3 m (spart Suchen beim Nachladen)
  const H = new Float32Array(nz * nx);
  for (let i = 0; i < H.length; i++) H[i] = P[i * 3 + 1] + (dist[i] < SIDE ? 0.3 * (1 - dist[i] / SIDE) : 0);
  const bend = (r, c) => {
    const i = r * nx + c;
    return Math.max(c > 0 && c < nx - 1 ? Math.abs(H[i - 1] - 2 * H[i] + H[i + 1]) : 0, r > 0 && r < nz - 1 ? Math.abs(H[i - nx] - 2 * H[i] + H[i + nx]) : 0);
  };
  for (let r = 0; r < nz - 1; r++) for (let c = 0; c < nx - 1; c++) {
    const a = r * nx + c, I = [a, a + 1, a + nx, a + nx + 1];
    if (!I.some((i) => dist[i] < SIDE)) continue;
    if (Math.max(bend(r, c), bend(r, c + 1), bend(r + 1, c), bend(r + 1, c + 1)) < BEND) continue;
    for (const [fx, fz] of PROBE) {
      // Dreiecke wie in grid(): Diagonale von a + 1 nach a + nx
      const W = fx + fz <= 1 ? [1 - fx - fz, fx, fz, 0] : [0, 1 - fz, 1 - fx, fx + fz - 1];
      let x = 0, y = 0, z = 0, w = 0;
      for (let j = 0; j < 4; j++) { const o = I[j] * 3; x += W[j] * P[o]; y += W[j] * P[o + 1]; z += W[j] * P[o + 2]; if (dist[I[j]] < SIDE) w += W[j]; }
      if (w < 0.2) continue;
      const S = terrain.sample(x, z);
      if (S.d >= SIDE - 0.2) continue;
      const e = Math.min(1.5, (y - S.h + 0.08) / w);
      if (e > 0) for (let j = 0; j < 4; j++) if (W[j] && dist[I[j]] < SIDE) P[I[j] * 3 + 1] -= e;
    }
  }
}

/** Grobes Gelände-Stück zwischen z0 und z1, quer von xC - halfW bis xC + halfW; opts.outer und opts.band siehe columns. */
export function buildTerrainChunk(terrain, z0, z1, xC, halfW, step = 1, opts = {}) {
  const xs = columns(xC, halfW, step, opts.outer, opts.band);
  const nz = Math.max(2, Math.ceil(Math.abs(z1 - z0) / step) + 1), nx = xs.length;
  const positions = new Float32Array(nz * nx * 3), colors = new Float32Array(nz * nx * 3), mix = new Float32Array(nz * nx * 4);
  const dist = new Float32Array(nz * nx), wet = new Uint8Array(nz * nx), forest = new Float32Array(nz), pals = [];
  let k = 0;
  for (let r = 0; r < nz; r++) {
    const z = z0 + ((z1 - z0) * r) / (nz - 1);
    forest[r] = FOREST.has(terrain.zoneKindAt ? terrain.zoneKindAt(z) : '') ? 1 : 0;
    pals[r] = terrain.palAt ? terrain.palAt(z) : PAL0;
    for (let c = 0; c < nx; c++) {
      const x = xs[c];
      const S = terrain.sample(x, z), h = S.h, d = S.d;
      const y = d < SIDE ? h - 0.3 * (1 - d / SIDE) : h;
      positions[k] = x; positions[k + 1] = y; positions[k + 2] = z;
      dist[k / 3] = d; wet[k / 3] = S.plaza ? 3 : S.wet || 0;
      k += 3;
    }
  }
  // Gewichte: Waldboden im Wald bis 40 m neben dem Trail, Fels auf steilen Stellen, sonst Gras; Farbe als Tönung danach
  for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
    const i = r * nx + c, o = i * 3;
    const ia = r > 0 ? i - nx : i, ib = r < nz - 1 ? i + nx : i, ja = c > 0 ? i - 1 : i, jb = c < nx - 1 ? i + 1 : i;
    const dzx = positions[jb * 3] - positions[ja * 3], dyx = positions[jb * 3 + 1] - positions[ja * 3 + 1];
    const dzz = positions[ib * 3 + 2] - positions[ia * 3 + 2], dyz = positions[ib * 3 + 1] - positions[ia * 3 + 1];
    const gx = dzx ? dyx / dzx : 0, gz = dzz ? dyz / dzz : 0, ny = 1 / Math.sqrt(1 + gx * gx + gz * gz);
    const fels = smoothstep(0.85, 0.75, ny), wald = (1 - fels) * forest[r] * (1 - smoothstep(30, 50, dist[i])), gras = 1 - fels - wald;
    const P = pals[r];
    mix[i * 4] = gras * P.sand; mix[i * 4 + 1] = wald; mix[i * 4 + 2] = gras * (1 - P.sand); mix[i * 4 + 3] = fels;
    const x = positions[o], z = positions[o + 2];
    const n = 0.85 + 0.25 * vnoise(x * 0.11, z * 0.11) + 0.08 * vnoise(x * 0.7, z * 0.7);
    // Rotfels: helle Sandflecken und dunkle Rinnen statt einer gleichmäßig roten Fläche
    const sp = P.sand ? P.sand * gras * smoothstep(0.5, 0.72, vnoise(x * 0.03 + 31, z * 0.03 - 7)) : 0;
    const dk = P.sand ? 1 - 0.22 * P.sand * smoothstep(0.62, 0.8, vnoise(x * 0.06 - 13, z * 0.018)) : 1;
    // Schichten nach der Weltlage y, leicht gewellt; nur an Fels in Sandstein-Welten
    let fc = P.fels;
    if (P.sand && fels > 0.01) {
      const yy = positions[o + 1] + 2.2 * Math.sin(x * 0.021 + z * 0.013) + 1.2 * vnoise(x * 0.05, z * 0.05);
      const b1 = Math.sin(yy * 0.55), b2 = Math.sin(yy * 1.7 + 1.3), t = 0.5 + 0.35 * b1 + 0.15 * b2;
      const a = t < 0.5 ? STRATA[2] : STRATA[1], b = t < 0.5 ? STRATA[1] : STRATA[0], f = t < 0.5 ? t * 2 : t * 2 - 1;
      fc = [0, 1, 2].map((j) => P.fels[j] + ((a[j] + (b[j] - a[j]) * f) - P.fels[j]) * P.sand);
    }
    // Moos in Polstern auf Waldboden, im Nebelwald auch auf Fels (Grastextur statt Nadeln)
    const mk = P.moss ? P.moss * (wald + 0.5 * fels * P.moss) * smoothstep(0.42, 0.64, vnoise(x * 0.09 + 5, z * 0.09 - 3) * 0.75 + vnoise(x * 0.4, z * 0.4) * 0.25) : 0;
    if (mk) { const t = Math.min(wald, mk * 0.7); mix[i * 4 + 1] -= t; mix[i * 4 + 2] += t; }
    for (let j = 0; j < 3; j++) {
      const c = (P.grass[j] * gras + P.wald[j] * wald + fc[j] * fels) * (1 - sp * 0.7) + SANDL[j] * sp * 0.7;
      colors[o + j] = clamp((c + (MOSS[j] - c) * mk * 0.85) * n * dk, 0, 1);
    }
    if (wet[i]) {
      // Kiesufer und Bett: Erdtextur mit Kieseln, eigene Farbe
      mix[i * 4] = 0.7; mix[i * 4 + 1] = 0; mix[i * 4 + 2] = 0; mix[i * 4 + 3] = 0.3;
      const nk = 0.88 + 0.24 * vnoise(x * 0.9, z * 0.9);
      for (let j = 0; j < 3; j++) colors[o + j] = clamp((wet[i] === 3 ? PLATZ[j] : wet[i] === 2 ? BETT[j] : KIES[j] + (KIES_R[j] - KIES[j]) * P.sand) * nk, 0, 1);
    }
  }
  sinkUnderStrip(terrain, positions, dist, nz, nx);
  return { positions, colors, mix, index: grid(nz, nx), lod: gridLod(nz, nx, 2, 2) };
}

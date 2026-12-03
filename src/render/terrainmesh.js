// Netze des Graumodells, ohne THREE und ohne Browser berechenbar (Tests in Node).
// Trail-Streifen: fein (rund 0,25 m), folgt dem Trail samt Umfahrungen und Böschung, Farbe nach Bodenart.
// Gelände-Stück: grob (1 m), unter dem Trail-Streifen etwas abgesenkt, damit der feine Streifen immer oben liegt.
import { clamp, smoothstep, vnoise } from '../mathutil.js';
import { bypassAt } from '../trail/features.js';

const NC = 57;          // Spalten quer über den Streifen
const SIDE = 2.5;       // Böschung je Seite (wie terrain.js)
const COL = {
  'Erde fest': [0.46, 0.39, 0.31], 'Erde lose': [0.5, 0.43, 0.34], Wurzeln: [0.3, 0.24, 0.18],
  Fels: [0.63, 0.63, 0.61], Holz: [0.5, 0.33, 0.18], Gras: [0.36, 0.45, 0.3],
};
const GRASS = COL.Gras;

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

/** Feiner Streifen über Trail, Umfahrungen und Böschung von s0 bis s1. */
export function buildTrailStrip(terrain, line, s0, s1, step = 0.25) {
  const rows = Math.max(2, Math.ceil((s1 - s0) / step) + 1);
  const positions = new Float32Array(rows * NC * 3), colors = new Float32Array(rows * NC * 3);
  let k = 0;
  for (let r = 0; r < rows; r++) {
    const s = Math.min(s1, s0 + r * step), p = line.at(s), w = p.width / 2;
    const b = bypassAt(line, s);
    let ul = Math.max(w, b ? b.left : 0) + SIDE, ur = Math.max(w, b ? b.right : 0) + SIDE;
    // auf der Innenseite enger Kurven nicht über den Kurvenmittelpunkt hinaus
    const kap = line.at(s + 0.5).heading - line.at(Math.max(0, s - 0.5)).heading;
    if (Math.abs(kap) > 1e-4) { const lim = 0.8 / Math.abs(kap); if (kap > 0) ur = Math.min(ur, lim); else ul = Math.min(ul, lim); }
    const cs = Math.cos(p.heading), sn = Math.sin(p.heading);
    for (let c = 0; c < NC; c++) {
      const u = -ul + ((ul + ur) * c) / (NC - 1);
      const x = p.x + cs * u, z = p.z + sn * u, y = terrain.height(x, z);
      positions[k] = x; positions[k + 1] = y; positions[k + 2] = z;
      const d = terrain.trailDist(x, z);
      let col = COL[terrain.surface(x, z).name] || COL['Erde fest'];
      if (d <= 0) {
        const sh = 0.94 + 0.12 * vnoise(x * 1.7, z * 1.7);
        col = Math.abs(u) > w ? col.map((v) => v * 1.12 * sh) : col.map((v) => v * sh);
      } else {
        const t = smoothstep(0, SIDE, d);
        col = COL['Erde fest'].map((v, i) => v + (GRASS[i] - v) * t);
      }
      colors[k] = col[0]; colors[k + 1] = col[1]; colors[k + 2] = col[2];
      k += 3;
    }
  }
  return { positions, colors, index: grid(rows, NC) };
}

/** Grobes Gelände-Stück zwischen z0 und z1, quer von xC - halfW bis xC + halfW. */
export function buildTerrainChunk(terrain, z0, z1, xC, halfW, step = 1) {
  const nz = Math.max(2, Math.ceil(Math.abs(z1 - z0) / step) + 1), nx = Math.max(2, Math.ceil((2 * halfW) / step) + 1);
  const positions = new Float32Array(nz * nx * 3), colors = new Float32Array(nz * nx * 3);
  let k = 0;
  for (let r = 0; r < nz; r++) {
    const z = z0 + ((z1 - z0) * r) / (nz - 1);
    for (let c = 0; c < nx; c++) {
      const x = xC - halfW + (2 * halfW * c) / (nx - 1);
      const h = terrain.height(x, z), d = terrain.trailDist(x, z);
      const y = d < SIDE ? h - 0.3 * (1 - d / SIDE) : h;
      positions[k] = x; positions[k + 1] = y; positions[k + 2] = z;
      const n = 0.85 + 0.25 * vnoise(x * 0.11, z * 0.11) + 0.08 * vnoise(x * 0.7, z * 0.7);
      colors[k] = clamp(GRASS[0] * n, 0, 1); colors[k + 1] = clamp(GRASS[1] * n, 0, 1); colors[k + 2] = clamp(GRASS[2] * n, 0, 1);
      k += 3;
    }
  }
  return { positions, colors, index: grid(nz, nx) };
}

// Netzbau je Teil eines Stücks als reine Felder (ohne THREE): läuft im Hintergrund-Thread (meshworker.js) oder direkt.
// Farben werden hier von sRGB nach linear gewandelt, Normalen hier gerechnet, damit im Hauptthread nichts mehr zu tun ist.
import { buildStripWithBranches, buildTerrainChunk } from './terrainmesh.js';

export const CHUNK = 64, HALF_W = 170;

/** Normalen je Eckpunkt als Summe der Flächennormalen (wie THREE.computeVertexNormals), normiert. */
export function computeNormals(P, index) {
  const N = new Float32Array(P.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) { N[o] += nx; N[o + 1] += ny; N[o + 2] += nz; }
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l; N[i + 1] /= l; N[i + 2] /= l;
  }
  return N;
}

export const BAND = 36;   // so weit neben dem Trail (und seinen Zweigen) bleibt das Gelände fein

/** Trail-Streifen ('strip') oder Gelände ('land') des Stücks k. q: Grafikstufe mit land [nah, draußen] und strip. */
export function buildPartArrays(terrain, line, k, part, q = null) {
  const s0 = k * CHUNK, s1 = s0 + CHUNK;
  line.ensure(s1 + 20);
  let m;
  if (part === 'strip') m = buildStripWithBranches(terrain, line, s0, s1, q?.strip || 0.25);
  else if (line.park) {   // Bikepark: ganze Breite gleich fein (Trails liegen überall), etwas gröber als nah am Endlos-Trail
    const [near, far] = q?.land || [1, 1], st = Math.max(near * 1.5, Math.min(far, 2));
    m = buildTerrainChunk(terrain, line.at(s0).z, line.at(s1).z, 0, line.halfW, st);
  } else {
    let xMin = Infinity, xMax = -Infinity;
    for (let s = s0; s <= s1; s += 4) { const x = line.at(s).x; xMin = Math.min(xMin, x); xMax = Math.max(xMax, x); }
    const [near, far] = q?.land || [1, 1];
    m = buildTerrainChunk(terrain, line.at(s0).z, line.at(s1).z, (xMin + xMax) / 2, HALF_W + (xMax - xMin) / 2, near, { outer: far, band: [xMin - BAND, xMax + BAND] });
  }
  for (let i = 0; i < m.colors.length; i++) m.colors[i] = m.colors[i] ** 2.2;
  m.normals = computeNormals(m.positions, m.index);
  return m;
}

// Netze des Graumodells: Trail-Streifen (fein) und Gelände (grob), ohne Browser berechnet.
import { test } from 'node:test';
import { biomeAt } from '../src/trail/biome.js';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { buildTrailStrip, buildTerrainChunk, gridLod } from '../src/render/terrainmesh.js';

const L = new TrailLine(3); L.ensure(400);
const T = makeTerrain(L);

function checkMesh(m, heightOk) {
  const P = m.positions, n = P.length / 3;
  assert.ok(n > 100);
  assert.equal(m.colors.length, P.length);
  for (let i = 0; i < P.length; i++) assert.ok(Number.isFinite(P[i]) && Number.isFinite(m.colors[i]));
  for (const k of m.index) assert.ok(k >= 0 && k < n);
  assert.equal(m.index.length % 3, 0);
  for (let i = 0; i < n; i++) heightOk(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
}

test('Trail-Streifen liegt genau auf dem Gelände', () => {
  for (let s0 = 0; s0 < 300; s0 += 64) {
    const m = buildTrailStrip(T, L, s0, s0 + 64);
    checkMesh(m, (x, y, z) => assert.ok(Math.abs(y - T.height(x, z)) < 0.001, `Höhe ${y} statt ${T.height(x, z)}`));
  }
});

test('Gelände-Stück liegt neben dem Trail genau auf dem Gelände, darunter tiefer', () => {
  const a = L.at(0), b = L.at(64);
  const m = buildTerrainChunk(T, a.z, b.z, a.x, 120);
  let under = 0;
  checkMesh(m, (x, y, z) => {
    const h = T.height(x, z);
    if (T.trailDist(x, z) >= 2.5) assert.ok(Math.abs(y - h) < 0.001);
    else { assert.ok(y <= h + 0.001); under++; }
  });
  assert.ok(under > 0);
});

test('Netze zeigen mit der Vorderseite nach oben', () => {
  const L = new TrailLine(3), T = makeTerrain(L);
  for (const m of [buildTrailStrip(T, L, 100, 130), buildTerrainChunk(T, L.at(100).z, L.at(130).z, L.at(115).x, 40)]) {
    const P = m.positions, I = m.index;
    let up = 0;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
      const ux = P[b] - P[a], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vz = P[c + 2] - P[a + 2];
      if (uz * vx - ux * vz > 0) up++;   // y-Anteil des Kreuzprodukts (b-a) x (c-a)
    }
    assert.ok(up / (I.length / 3) > 0.99, `nur ${up} von ${I.length / 3} Dreiecken zeigen nach oben`);
  }
});

test('Netzbau sucht je Gitterpunkt höchstens einmal den nächsten Trailpunkt (Befund 3: Stocken beim Nachladen)', () => {
  const L = new TrailLine(3), T = makeTerrain(L);
  L.ensure(400);
  const near = L.nearest.bind(L);
  let calls = 0;
  L.nearest = (x, z) => { calls++; return near(x, z); };
  const strip = buildTrailStrip(T, L, 128, 192);
  const nS = strip.positions.length / 3;
  assert.ok(calls <= nS * 1.05, `Streifen: ${calls} Suchen für ${nS} Punkte`);
  calls = 0;
  const a = L.at(128), b = L.at(192), land = buildTerrainChunk(T, a.z, b.z, a.x, 120);
  const nL = land.positions.length / 3;
  assert.ok(calls <= nL * 1.05, `Gelände: ${calls} Suchen für ${nL} Punkte`);
});

test('Gelände weit weg vom Trail braucht keine Suche nach dem nächsten Trailpunkt (Nachladen unter 8 ms)', () => {
  const L = new TrailLine(3), T = makeTerrain(L);
  L.ensure(400);
  const near = L.nearest.bind(L);
  let calls = 0;
  L.nearest = (x, z) => { calls++; return near(x, z); };
  const a = L.at(128), b = L.at(192), land = buildTerrainChunk(T, a.z, b.z, a.x, 170);
  const P = land.positions;
  let close = 0;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - L.at(L.sAtZ(P[i + 2])).x) <= 60) close++;
  assert.ok(calls <= close * 1.05, `${calls} Suchen, nur ${close} Punkte nah am Trail`);
});

test('Schnellweg weit weg liefert dieselbe Höhe wie die genaue Rechnung', () => {
  const L = new TrailLine(9), T = makeTerrain(L);
  L.ensure(1500);
  for (let s = 0; s < 1400; s += 7) {
    const p = L.at(s);
    for (const dx of [-400, -150, -61, 61, 90, 300]) {
      const S = T.sample(p.x + dx, p.z);
      assert.ok(Math.abs(S.h - T.height(p.x + dx, p.z)) < 1e-9);
      assert.ok(S.d >= 15 && S.surf.name === 'Gras');
    }
  }
});

// Bodengewichte [erde, wald, gras, fels] je Eckpunkt für das Bodenmaterial
const sums1 = (m) => { for (let i = 0; i < m.mix.length; i += 4) { const s = m.mix[i] + m.mix[i + 1] + m.mix[i + 2] + m.mix[i + 3]; assert.ok(Math.abs(s - 1) < 1e-4, `Summe ${s}`); for (let j = 0; j < 4; j++) assert.ok(m.mix[i + j] >= 0); } };
const centerCol = (m, L, s0, step, r, NC) => {
  const p = L.at(Math.min(s0 + r * step)), P = m.positions;
  let best = 0, bd = Infinity;
  for (let c = 0; c < NC; c++) { const o = (r * NC + c) * 3, d = Math.hypot(P[o] - p.x, P[o + 2] - p.z); if (d < bd) { bd = d; best = c; } }
  return r * NC + best;
};

test('Bodengewichte summieren zu 1', () => {
  const L = new TrailLine(3), T = makeTerrain(L);
  const strip = buildTrailStrip(T, L, 64, 128), a = L.at(64), b = L.at(128), land = buildTerrainChunk(T, a.z, b.z, a.x, 170);
  for (const m of [strip, land]) { assert.equal(m.mix.length, (m.positions.length / 3) * 4); sums1(m); }
});

test('Fahrlinie ist Erde, Böschungsrand ist Gras', () => {
  const L = new TrailLine(5), T = makeTerrain(L);   // Seed 5 beginnt im Sommerwald
  L.ensure(2000);
  let checked = 0;
  for (let s0 = 0; s0 < 1900 && checked < 4; s0 += 64) {
    const kind = L.zoneAt(s0 + 32).kind;
    if (['wald', 'kehren', 'platten'].includes(kind) || biomeAt(L, s0 + 32) === 'rotfels' || L.zoneAt(s0).kind !== L.zoneAt(s0 + 64).kind) continue;   // Rotfels: Rand Sand; Zonengrenze überspringen
    if (L.features.some((f) => ['slab', 'roots', 'deck'].includes(f.type) && f.s1 > s0 - 5 && f.s0 < s0 + 69)) continue;
    const m = buildTrailStrip(T, L, s0, s0 + 64), NC = m.positions.length / 3 / 257;
    for (const r of [10, 128, 240]) {
      const i = centerCol(m, L, s0, 0.25, r, NC);
      assert.ok(m.mix[i * 4] > 0.8, `Mitte Erde ${m.mix[i * 4]}`);
      for (const c of [0, NC - 1]) assert.ok(m.mix[(r * NC + c) * 4 + 2] > 0.8, `Rand Gras ${m.mix[(r * NC + c) * 4 + 2]}`);
    }
    checked++;
  }
  assert.ok(checked >= 2);
});

test('Platten-Abschnitt zeigt Fels', () => {
  for (let seed = 1; seed < 40; seed++) {
    const L = new TrailLine(seed), T = makeTerrain(L);
    L.ensure(3000);
    const f = L.features.find((f) => f.type === 'slab');
    if (!f) continue;
    const m = buildTrailStrip(T, L, f.s0, f.s1), rows = Math.ceil((f.s1 - f.s0) / 0.25) + 1, NC = m.positions.length / 3 / rows;
    const i = centerCol(m, L, f.s0, 0.25, Math.floor(rows / 2), NC);
    assert.ok(m.mix[i * 4 + 3] > 0.5, `Fels ${m.mix[i * 4 + 3]}`);
    return;
  }
  assert.fail('kein Platten-Abschnitt gefunden');
});

test('grobes Dreiecksfeld deckt dieselbe Fläche und behält die Randreihen', () => {
  for (const [rows, cols, sr, sc] of [[33, 57, 4, 2], [12, 20, 2, 2], [9, 9, 3, 3], [2, 5, 4, 2]]) {
    const I = gridLod(rows, cols, sr, sc), used = new Set(I);
    let area = 0;
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map((v) => [v % cols, Math.floor(v / cols)]);
      const A = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      assert.ok(A >= 0, 'Vorderseite zeigt nach oben');
      area += A / 2;
    }
    assert.equal(area, (rows - 1) * (cols - 1));
    if (rows > sr + 1) for (let c = 0; c < cols; c++) assert.ok(used.has(c) && used.has((rows - 1) * cols + c));
  }
});

test('Gelände sticht nicht durch den Trail-Streifen', () => {
  const m = buildTerrainChunk(T, L.at(64).z, L.at(192).z, L.at(128).x, 60, 2), P = m.positions, I = m.index;
  let n = 0, bad = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [x, y, z] = [0, 1, 2].map((j) => (P[I[i] * 3 + j] + P[I[i + 1] * 3 + j] + P[I[i + 2] * 3 + j]) / 3), S = T.sample(x, z);
    if (S.d < 1.8) { n++; if (y > S.h) bad++; }
  }
  assert.ok(n > 100 && bad <= n * 0.005, `${bad} von ${n}`);
});

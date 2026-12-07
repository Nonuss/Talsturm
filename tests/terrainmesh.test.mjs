// Netze des Graumodells: Trail-Streifen (fein) und Gelände (grob), ohne Browser berechnet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { buildTrailStrip, buildTerrainChunk } from '../src/render/terrainmesh.js';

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

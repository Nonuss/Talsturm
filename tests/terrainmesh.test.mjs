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

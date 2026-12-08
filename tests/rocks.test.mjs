// Steine (Noah, 8.12.): nie im Fahrbereich, auch nicht mit ihrem Rand, und man fährt nicht durch sie hindurch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { scatter } from '../src/terrain/scatter.js';

const FULL = { trees: 1, plants: 45 };

test('Steine liegen mit ihrem ganzen Umriss neben dem Fahrbereich', () => {
  let n = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const L = new TrailLine(seed), T = makeTerrain(L);
    L.ensure(1100);
    for (let s0 = 0; s0 < 1000; s0 += 64) {
      for (const r of scatter(T, L, s0, s0 + 64, FULL).rocks) {
        n++;
        assert.ok(r.r > 0, 'Stein ohne Umriss');
        // Rand an acht Punkten prüfen (auch gegen andere Kehrenschenkel)
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, x = r.x + Math.cos(a) * r.r, z = r.z + Math.sin(a) * r.r;
          const d = T.trailDist(x, z);
          assert.ok(d >= 0.25, `Seed ${seed}: ${r.m} ragt in den Fahrbereich (${d.toFixed(2)} m)`);
        }
      }
    }
  }
  assert.ok(n > 100, `nur ${n} Steine`);
});

test('jeder Stein ist ein Hindernis für die Physik', () => {
  const L = new TrailLine(4), T = makeTerrain(L);
  L.ensure(700);
  const rocks = [];
  for (let s0 = 0; s0 < 640; s0 += 64) rocks.push(...scatter(T, L, s0, s0 + 64, FULL).rocks);
  assert.ok(rocks.length > 5);
  for (const r of rocks) {
    let hit = null;
    T.colliders(r.z, (c) => { if (c.type === 'fels' && Math.hypot(c.x - r.x, c.z - r.z) < 0.01) hit = c; }, r.x);
    assert.ok(hit, `Stein bei ${r.x.toFixed(1)} ${r.z.toFixed(1)} ohne Kollision`);
    assert.ok(hit.r > 0.2 && hit.top > T.height(r.x, r.z), 'Kollision ohne Größe');
  }
});

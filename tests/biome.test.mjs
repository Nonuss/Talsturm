// Welten im Endlos-Berg (Noah, 9.12.): alle drei kommen vor, Übergänge weich, Rennstrecke bleibt Sommerwald.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeLine } from '../src/trail/make.js';
import { biomeWeights, biomeAt, paletteAt, BIOME_IDS } from '../src/trail/biome.js';

test('Jede Welt kommt vor, keine dauert ewig', () => {
  const seen = new Set();
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const L = new TrailLine(seed); L.ensure(8000);
    let run = 0, last = '';
    for (let s = 0; s < 8000; s += 20) {
      const b = biomeAt(L, s); seen.add(b);
      run = b === last ? run + 20 : 0; last = b;
      assert.ok(run < 3500, `Seed ${seed}: ${b} seit ${run} m`);
    }
  }
  assert.deepEqual([...seen].sort(), [...BIOME_IDS].sort());
});

test('Übergang weich: Gewichte ändern sich je Meter höchstens um 1/150', () => {
  const L = new TrailLine(3); L.ensure(6000);
  let prev = biomeWeights(L, 0);
  for (let s = 1; s < 6000; s++) {
    const w = biomeWeights(L, s);
    for (const id of BIOME_IDS) assert.ok(Math.abs(w[id] - prev[id]) <= 1 / 150 + 1e-9, `Sprung bei s=${s} (${id})`);
    const sum = BIOME_IDS.reduce((a, id) => a + w[id], 0);
    assert.ok(Math.abs(sum - 1) < 1e-9);
    prev = w;
  }
});

test('Rennstrecke Grathang bleibt Sommerwald', () => {
  const L = makeLine({ course: 'grathang' });
  for (let s = 0; s < 3000; s += 50) assert.equal(paletteAt(L, s).sand, 0);
  assert.equal(biomeAt(L, 1000), 'sommer');
});

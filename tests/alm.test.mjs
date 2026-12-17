// Almen (15.12.): Heumandl und Zäune neben dem Trail, als Hindernisse, nie in Rotfels.
// Heustadel und Almhütten stehen seit 16.12. nur noch in den Dörfern (tests/village.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { paletteAt } from '../src/trail/biome.js';
import { almForms } from '../src/render/almforms.js';

const runs = [3, 7, 12].map((seed) => {
  const L = new TrailLine(seed), T = makeTerrain(L);
  for (let s = 0; s < 6000; s += 20) T.treesNear(L.at(s).z);
  return { L, T, alm: T.rocks.filter((r) => r.m && r.m.startsWith('Alm')) };
});

test('Almen kommen vor: Heumandl und Zäune auf 18 km, keine freien Almgebäude mehr', () => {
  const all = runs.flatMap((r) => r.alm), n = (m) => all.filter((r) => r.m === m).length;
  assert.equal(n('AlmStadel') + n('AlmHuette'), 0);
  assert.ok(n('AlmHeu') >= 20, `Heumandl ${n('AlmHeu')}`);
  assert.ok(n('AlmZaun') >= 15, `Zaunstücke ${n('AlmZaun')}`);
});

test('Almen halten Abstand zum Fahrbereich und stehen nicht in Rotfels', () => {
  for (const { L, T, alm } of runs) for (const r of alm) {
    const out = T.trailDist(r.x, r.z), min = r.m === 'AlmZaun' ? 2.5 : r.m === 'AlmHeu' ? 3 : 4;
    assert.ok(out >= r.R + min - 0.01, `${r.m} bei z ${r.z.toFixed(0)}: ${out.toFixed(2)} m`);
    assert.ok(paletteAt(L, L.sAtZ(r.z)).sand < 0.3, `${r.m} in Rotfels`);
  }
});

test('kein Baum steht in einem Gebäude, Gebäude sind Hindernisse', () => {
  for (const { T, alm } of runs) {
    for (const b of alm.filter((r) => r.bld)) {
      for (const t of T.trees) assert.ok(Math.hypot(t.x - b.x, t.z - b.z) >= b.R + 1.1, `Baum in ${b.m}`);
      let hit = null;
      T.colliders(b.z, (c) => { if (Math.abs(c.x - b.x) < 1e-6 && Math.abs(c.z - b.z) < 1e-6) hit = c; }, b.x);
      assert.ok(hit && hit.type === 'huette' && hit.top > b.y, `${b.m} ohne Kollision`);
    }
  }
});

test('Almmodelle sind gültig', () => {
  for (const [name, g] of Object.entries(almForms())) {
    const p = g.attributes.position.array;
    assert.ok(p.length > 90 && p.every(Number.isFinite), name);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y > -0.3 && g.boundingBox.max.y < 7, `${name} Höhe`);
  }
});

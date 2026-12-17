// Dörfer (16.12.): vereinzelte Höfe, Weiler und seltene Dörfer mit Kirche, auf ebenen Flächen, nie in Rotfels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { paletteAt } from '../src/trail/biome.js';
import { DORF } from '../src/terrain/forms.js';

const KM = 12;
const runs = [3, 7, 12, 21].map((seed) => {
  const L = new TrailLine(seed), T = makeTerrain(L);
  for (let s = 0; s < KM * 1000; s += 20) T.treesNear(L.at(s).z);
  return { L, T, dorf: T.rocks.filter((r) => r.dorf) };
});

test('Dörfer sind selten, aber es gibt alle Arten, auch Kirchen', () => {
  const sites = runs.flatMap((r) => r.T.villages.sites.filter((v) => v.s < KM * 1000));
  const n = (k) => sites.filter((v) => v.kind === k).length;
  const km = runs.length * KM;
  assert.ok(sites.length >= km / 3 && sites.length <= km, `${sites.length} Stellen auf ${km} km`);
  assert.ok(n('hof') > 0 && n('weiler') > 0 && n('dorf') > 0, `Höfe ${n('hof')}, Weiler ${n('weiler')}, Dörfer ${n('dorf')}`);
  const kirchen = runs.flatMap((r) => r.dorf).filter((r) => r.m === 'DorfKirche').length;
  assert.ok(kirchen >= 1, 'keine Kirche');
  for (const { T } of runs) {
    const ss = T.villages.sites.map((v) => v.s).sort((a, b) => a - b);
    for (let i = 1; i < ss.length; i++) assert.ok(ss[i] - ss[i - 1] > 400, `Stellen ${ss[i - 1]} und ${ss[i]} zu nah`);
  }
});

test('Gebäude halten Abstand zum Trail, stehen nicht in Rotfels und auf ebener Fläche', () => {
  for (const { L, T, dorf } of runs) for (const r of dorf) {
    assert.ok(T.trailDist(r.x, r.z) >= 3, `${r.m} am Trail`);
    assert.ok(paletteAt(L, L.sAtZ(r.z)).sand < 0.3, `${r.m} in Rotfels`);
    if (!DORF[r.m].bld) continue;
    for (const [dx, dz] of [[0, 0], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) {
      const h = T.height(r.x + dx, r.z + dz);
      assert.ok(Math.abs(h - r.y) < 0.06, `${r.m} schief: ${(h - r.y).toFixed(2)} m`);
    }
  }
});

test('kein Baum in Gebäuden, Gebäude sind Hindernisse', () => {
  for (const { T, dorf } of runs) for (const b of dorf.filter((r) => DORF[r.m].bld)) {
    for (const t of T.trees) assert.ok(!T.villages.blocked(t.x, t.z, 0), `Baum bei ${b.m}`);
    let hit = null;
    T.colliders(b.z, (c) => { if (Math.hypot(c.x - b.x, c.z - b.z) < 6 && c.type === 'huette') hit = c; }, b.x);
    assert.ok(hit && hit.top > b.y + 3, `${b.m} ohne Kollision`);
  }
});

test('gleiche Dörfer, egal in welcher Reihenfolge gefragt wird', () => {
  const L = new TrailLine(7), T = makeTerrain(L);
  for (let s = KM * 1000; s >= 0; s -= 400) T.treesNear(L.at(s).z);
  for (let s = 0; s < KM * 1000; s += 20) T.treesNear(L.at(s).z);
  const a = runs[1].T.villages.sites.filter((v) => v.s < KM * 1000).map((v) => `${v.kind}@${v.s.toFixed(1)}`);
  const b = T.villages.sites.filter((v) => v.s < KM * 1000).map((v) => `${v.kind}@${v.s.toFixed(1)}`);
  assert.deepEqual(b, a);
});

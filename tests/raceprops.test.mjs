// Lage der Rennausstattung (ohne THREE): Pflöcke beidseits, nie im Fahrbereich, Bögen, Starthaus, Forstweg.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propLayout } from '../src/render/raceprops.js';
import { makeLine } from '../src/trail/make.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { GRATHANG as P } from '../src/trail/courses/grathang.js';

const line = makeLine({ course: 'grathang' }), terrain = makeTerrain(line), L = propLayout(line, P, terrain);

test('Pflöcke beidseits über die ganze Strecke, Abstand 4 m', () => {
  for (const side of [-1, 1]) {
    const st = L.stakes.filter((k) => k.side === side).sort((a, b) => a.s - b.s);
    assert.ok(st[0].s < P.start + 8, `erster Pflock bei ${st[0].s}`);
    assert.ok(st[st.length - 1].s > P.finish + 20, 'bis in die Zielarena');
    const gaps = st.slice(1).map((k, i) => k.s - st[i].s);
    const ok = gaps.filter((g) => Math.abs(g - 4) <= 0.5).length;
    assert.ok(ok / gaps.length >= 0.97, `${ok} von ${gaps.length} Abständen 4 m`);
    assert.ok(gaps.every((g) => g <= 12.5), 'keine lange Lücke im Band');
  }
});

test('kein Pflock im Fahrbereich, auch nicht in Kehren und an Umfahrungen', () => {
  for (const k of L.stakes) assert.ok(terrain.trailDist(k.x, k.z) > 0.2, `Pflock bei ${k.s.toFixed(1)} Seite ${k.side}`);
});

test('Bögen bei den Zwischenzeiten und im Ziel, Starthaus am Start', () => {
  assert.deepEqual(L.arches.filter((a) => a.kind === 'split').map((a) => a.s), P.splits);
  assert.deepEqual(L.arches.filter((a) => a.kind === 'finish').map((a) => a.s), [P.finish]);
  assert.equal(L.start.s, P.start);
  for (const a of [...L.arches, L.start]) assert.ok(a.half > line.widthAt(a.s) / 2, 'Bogen breiter als der Trail');
});

test('Forstweg unter dem Road Gap, Prallschutz nur an trailnahen Stämmen', () => {
  const gap = line.features.find((f) => f.road);
  assert.ok(L.road && L.road.s > gap.sLip && L.road.s < gap.sLip + gap.p.T, 'Forstweg in der Lücke');
  for (const p of L.pads) assert.ok(terrain.trailDist(p.x, p.z) < 4);
  assert.ok(L.nets.length > 10, 'Fangnetz in der Zielarena');
});

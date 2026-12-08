// Sprünge mit vorgegebenem Tempo (Rennstrecke), Endlos bleibt Bit für Bit gleich.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TrailLine } from '../src/trail/line.js';
import { designJump, designDrop } from '../src/trail/features.js';
import { mulberry32 } from '../src/mathutil.js';

const snap = (seed) => {
  const L = new TrailLine(seed);
  L.ensure(3000);
  return JSON.parse(JSON.stringify(L.features.map((f) => ({ type: f.type, s0: f.s0, s1: f.s1, sLip: f.sLip, sLand0: f.sLand0, sLand1: f.sLand1, vDesign: f.vDesign, height: f.height }))));
};

test('Endlos unverändert', () => {
  const ref = JSON.parse(readFileSync(new URL('./fixtures/endless-features.json', import.meta.url)));
  for (const seed of [1, 7, 12]) assert.deepStrictEqual(snap(seed), ref[seed]);
});

test('vorgegebenes Tempo wird übernommen', () => {
  const f = designJump('table', 100, 0.2, mulberry32(1), 'schwarz', true, { v: 13, h: 2.2, phi: 38 });
  assert.ok(f);
  assert.equal(f.vDesign, 13);
  assert.ok(Math.abs(f.height - 2.2) < 1e-9);
  assert.ok(f.sLand1 > f.sLand0);
});

test('Stepdown mit tiefer Landung', () => {
  const f = designJump('stepdown', 100, 0.2, mulberry32(2), 'schwarz', true, { v: 13, h: 3.0, hl: 1.0, phi: 36, D: 0.3, tol: 0.7 });
  assert.ok(f);
  assert.equal(f.p.hl, 1.0);
});

test('Drop mit Tempo', () => {
  assert.equal(designDrop('drop', 100, 0.19, 2.0, 11).vDesign, 11);
});

test('Abhebetempo kv: volles Kantentempo gibt längere Lücke', () => {
  const o = { v: 9.9, h: 2.2, phi: 38, D: 0.6, tol: 0.8 };
  const a = designJump('table', 100, 0.27, mulberry32(1), 'schwarz', true, o);
  const b = designJump('table', 100, 0.27, mulberry32(1), 'schwarz', true, { ...o, kv: 1 });
  assert.ok(a && b && b.p.T > a.p.T + 0.5, `${a?.p.T} ${b?.p.T}`);
});

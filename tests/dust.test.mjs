import test from 'node:test';
import assert from 'node:assert/strict';
import { dustRate } from '../src/render/dust.js';
import { TIERS } from '../src/quality.js';

const q = TIERS.high;

test('Kein Staub auf Fels, Holz, Gras und im Stand', () => {
  for (const s of ['Fels', 'Holz', 'Gras', 'Wurzeln']) assert.equal(dustRate(10, 3, s, q), 0, s);
  assert.equal(dustRate(0, 0, 'Erde fest', q), 0);
  assert.equal(dustRate(3, 0, 'Erde fest', q), 0);
});

test('Bremsrutschen auf loser Erde staubt mehr als dreimal so viel wie Rollen', () => {
  const roll = dustRate(8, 0, 'Erde lose', q), slide = dustRate(8, 8, 'Erde lose', q);
  assert.ok(roll > 0);
  assert.ok(slide > 3 * roll, `${slide} gegen ${roll}`);
  assert.ok(dustRate(8, 0, 'Erde lose', q) > dustRate(8, 0, 'Erde fest', q));
});

test('Ohne Staub in der Grafikstufe kein Staub', () => {
  assert.equal(dustRate(12, 8, 'Erde fest', TIERS.low), 0);
});

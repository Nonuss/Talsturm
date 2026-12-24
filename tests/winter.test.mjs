import test from 'node:test';
import assert from 'node:assert/strict';
import { MOODS, pickMood } from '../src/game/mood.js';
import { schneemannPlatz } from '../src/render/schnee.js';
import { feldArt } from '../src/render/leben.js';
import { makeLine } from '../src/trail/make.js';

test('Winter: nur eine Stimmung hat Schnee, wählbar, aber nie von selbst gegen die Uhr', () => {
  assert.deepEqual(Object.keys(MOODS).filter((k) => MOODS[k].schnee), ['schnee']);
  assert.equal(pickMood(null, 'schnee', true), 'schnee');
  for (let i = 0; i < 200; i++) assert.notEqual(pickMood(null, 'wechsel', true, () => i / 200), 'schnee');
});
test('Schneemänner stehen fest neben dem Fahrbereich, nie an Sprüngen', () => {
  const t = makeLine({ park: 'scirotrail' }).trails[2]; let n = 0;
  for (let k = 0; k < 40; k++) {
    const f = schneemannPlatz(t, k, 7); if (!f) continue;
    n++; assert.deepEqual(f, schneemannPlatz(t, k, 7));
    const q = t.nearest(f.x, f.z);
    assert.ok(Math.abs(q.u) > t.widthAt(q.s) / 2 + 0.2, JSON.stringify([f, q.u]));
    assert.ok(!t.features.some((g) => f.s > g.s0 && f.s < g.s1));
  }
  assert.ok(n >= 5, `${n} Schneemänner`);
});
test('Im Winter stehen keine Kühe auf der Alm', () => {
  for (let k = 0; k < 60; k++) assert.notEqual(feldArt(k, 7, true, 1), 'kuh');
});

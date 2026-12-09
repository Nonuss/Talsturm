// Abschnitte des endlosen Trails: Art, Schwierigkeit, Länge und die Wechselregeln.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, DIFFS, zoneSequence, isRest } from '../src/trail/zones.js';

test('deterministisch', () => {
  assert.deepEqual(zoneSequence(7, 40), zoneSequence(7, 40));
});

test('Präfix bleibt gleich, wenn mehr Abschnitte erzeugt werden', () => {
  assert.deepEqual(zoneSequence(7, 30), zoneSequence(7, 40).slice(0, 30));
});

test('Start ist ruhig (blauer Flow oder Alm), aber nicht immer gleich', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const z = zoneSequence(seed, 1)[0];
    kinds.add(z.kind);
    assert.ok(z.kind === 'flow' || z.kind === 'alm');
    assert.equal(z.diff, 'blau');
    assert.equal(z.s0, 0);
  }
  assert.equal(kinds.size, 2);
});

test('Längen, Schwierigkeiten und Wechselregeln', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const zs = zoneSequence(seed, 60);
    let run = 0;
    zs.forEach((z, i) => {
      assert.equal(z.i, i);
      assert.ok(z.len >= 150 && z.len <= 400, `Länge ${z.len}`);
      assert.equal(z.s1, z.s0 + z.len);
      if (i > 0) assert.equal(z.s0, zs[i - 1].s1);
      assert.ok(DIFFS[z.kind].includes(z.diff), `${z.kind} ${z.diff}`);
      assert.ok(z.name.length > 0 && !/[–—]/.test(z.name), z.name);
      if (i > 0) {
        assert.notEqual(z.kind, zs[i - 1].kind, `Art doppelt bei ${seed}/${i}`);
        assert.ok(!(z.diff === 'schwarz' && zs[i - 1].diff === 'schwarz'), `zweimal schwarz bei ${seed}/${i}`);
      }
      run = isRest(z) ? 0 : run + 1;
      assert.ok(run <= 3, `mehr als drei anspruchsvolle bei ${seed}/${i}`);
    });
  }
});

test('jede Art kommt über 20 Trails je 3000 m mindestens fünfmal vor', () => {
  const n = Object.fromEntries(KINDS.map((k) => [k, 0]));
  for (let seed = 1; seed <= 20; seed++) for (const z of zoneSequence(seed, 30)) if (z.s0 < 3000) n[z.kind]++;
  for (const k of KINDS) assert.ok(n[k] >= 5, `${k}: ${n[k]}`);
});

test('Ruhezonen', () => {
  assert.equal(isRest({ kind: 'alm', diff: 'blau' }), true);
  assert.equal(isRest({ kind: 'flow', diff: 'blau' }), true);
  assert.equal(isRest({ kind: 'flow', diff: 'rot' }), false);
  assert.equal(isRest({ kind: 'holz', diff: 'blau' }), false);
});

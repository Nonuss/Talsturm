import test from 'node:test';
import assert from 'node:assert/strict';
import { MOODS, MOOD_IDS, pickMood, loadMood, saveMood, useMood, M, heben } from '../src/game/mood.js';
import { laternenPlaetze } from '../src/render/moodfx.js';
import { makeLine } from '../src/trail/make.js';

const laden = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('Stimmung: Adresse vor Einstellung vor Wechsel', () => {
  assert.equal(pickMood('nacht', 'regen'), 'nacht');
  assert.equal(pickMood(null, 'regen'), 'regen');
  assert.equal(pickMood('quatsch', 'wechsel', false, () => 0), 'tag');
});
test('Wechsel bringt alle Stimmungen, gegen die Uhr und im Titel nur helle', () => {
  const alle = new Set(), hell = new Set();
  for (let i = 0; i < 500; i++) { alle.add(pickMood(null, 'wechsel', false, () => i / 500)); hell.add(pickMood(null, 'wechsel', true, () => i / 500)); }
  assert.deepEqual([...alle].sort(), [...MOOD_IDS].sort());
  assert.deepEqual([...hell].sort(), ['abend', 'morgen', 'tag']);
});
test('Einstellung wird gemerkt, Unsinn im Speicher fällt auf Wechsel zurück', () => {
  const s = laden(); assert.equal(loadMood(s), 'wechsel'); saveMood(s, 'abend'); assert.equal(loadMood(s), 'abend'); saveMood(s, 'x'); assert.equal(loadMood(s), 'wechsel'); assert.equal(loadMood(null), 'wechsel');
});
test('Nachmittag bleibt wie vor v39, jede Stimmung ist vollständig', () => {
  assert.deepEqual([MOODS.tag.sun, MOODS.tag.sunK, MOODS.tag.hemiK, MOODS.tag.exp, MOODS.tag.fog], [[-0.5, 0.4, -0.77], 1, 1, 1, 1]);
  for (const id of MOOD_IDS) for (const k of Object.keys(MOODS.tag)) { assert.ok(k in MOODS[id], id + k); assert.ok(MOODS[id].sun[1] > 0.1 && MOODS[id].sun[2] < 0); }
  assert.equal(useMood('nacht').id, 'nacht'); assert.equal(useMood('weg').id, 'tag'); assert.equal(M.nacht, 0);
  assert.deepEqual(heben([1, 0.04], false), [1, 0.04]); assert.ok(heben([0.04], true)[0] > 0.15);
});
test('Laternen stehen neben dem Fahrbereich, gleich egal wie die Stücke geschnitten sind', () => {
  const t = makeLine({ park: 'scirotrail' }).trails[2], a = laternenPlaetze(t, 100, 600), b = [...laternenPlaetze(t, 100, 333), ...laternenPlaetze(t, 333, 600)];
  assert.deepEqual(a, b); assert.ok(a.length > 15);
  for (const l of a) { const n = t.nearest(l.x, l.z); assert.ok(Math.abs(n.u) > t.widthAt(n.s) / 2 + 0.4, JSON.stringify(l)); }
});

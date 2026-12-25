// Rufe: Jubel nach guten Tricks, kurzes Woah bei manchen Stürzen, nicht zu oft. Alle Tondateien liegen bereit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { shout, UMWELT } from '../src/game/sound.js';

const land = (o = {}) => ({ type: 'land', clean: true, airTime: 0.8, ...o });

test('Rufe: großer Trick jubelt, kleiner Hüpfer nicht, wacklig nicht', () => {
  assert.equal(shout(land(), 1500, 10, 9, 0.3), 'ja');
  assert.equal(shout(land(), 1500, 10, 9, 0.9), 'juhu');
  assert.equal(shout(land(), 400, 10, 9, 0.3), 'ja');
  assert.equal(shout(land(), 0, 10, 99, 0.1), null);
  assert.equal(shout(land({ clean: false }), 1500, 10, 9, 0.3), null);
  assert.equal(shout(land(), 400, 10, 1, 0.3), null, 'nicht zweimal kurz hintereinander');
  assert.equal(shout(land({ airTime: 1.5 }), 0, 10, 30, 0.2), 'juhu');
});

test('Rufe: Schreck nur bei manchen Stürzen mit Tempo, nicht beim Umfallen im Stand', () => {
  assert.equal(shout({ type: 'crash' }, 0, 9, 0, 0.3), 'schreck');
  assert.equal(shout({ type: 'crash' }, 0, 9, 0, 0.9), null);
  assert.equal(shout({ type: 'crash' }, 0, 1, 0, 0.3), null);
});

test('Während eines Lieds schweigt die Umwelt, Rad und Fahrer bleiben', () => {
  assert.deepEqual(UMWELT, ['wind', 'voegel', 'glocken']);
  for (const n of ['reifen_erde', 'reifen_kies', 'freilauf', 'rutschen']) assert.ok(!UMWELT.includes(n), n);
  // Rauschstöße, Muhen, Publikum und Wetter hängen am Kanal der Umwelt
  const src = fs.readFileSync(new URL('../src/game/sound.js', import.meta.url), 'utf8');
  assert.equal((src.match(/connect\(this\.umwelt\)/g) || []).length, 2);
  assert.equal((src.match(/, this\.umwelt\);/g) || []).length, 2);
});

test('Ton: jede genannte Datei ist da', () => {
  const src = fs.readFileSync(new URL('../src/game/sound.js', import.meta.url), 'utf8');
  const names = [...src.match(/const SETS = \{[\s\S]*?\};/)[0].matchAll(/'(\w+)'/g)].map((m) => m[1]).concat([...src.match(/const LOOPS = .*/)[0].matchAll(/(\w+): [\d.]/g)].map((m) => m[1]));
  assert.ok(names.length > 20);
  for (const n of names) assert.ok(fs.statSync(new URL(`../public/audio/${n}.mp3`, import.meta.url)).size > 2000, n);
});

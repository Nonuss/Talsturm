// Musik: beim freien Fahren nur zeitweise, im Rennen durchgehend, in Pause und Menü still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MusikPlan, LIEDER, RUHE } from '../src/game/music.js';

const lauf = (P, s, o = {}) => { let z; for (let t = 0; t < s; t += 0.1) z = P.tick(0.1, { still: false, rennen: false, ...o }); return z; };

test('Musik: beim freien Fahren erst Ruhe, dann das Lied, nach dem Ende wieder Ruhe', () => {
  const P = new MusikPlan(() => 0);
  assert.equal(lauf(P, RUHE.start[0] - 1).lied, null);
  const z = lauf(P, 6);
  assert.equal(z.lied, 'fahrt'); assert.equal(z.pegel, 1);
  P.ende();
  assert.equal(lauf(P, RUHE.lied[0] - 1).lied, null, 'nicht dauernd Musik');
  assert.equal(lauf(P, 3).lied, 'fahrt');
});

test('Musik: Rennen wechselt sofort zum Rennlied, danach blendet es aus und es ist Ruhe', () => {
  const P = new MusikPlan(() => 0);
  lauf(P, RUHE.start[0] + 5);
  assert.equal(lauf(P, 2, { rennen: true }).lied, 'rennen');
  P.ende();
  assert.equal(P.lied, 'rennen', 'läuft im Rennen als Schleife');
  P.neu();
  assert.equal(P.tick(0.1, { still: false, rennen: true }).von, true, 'neues Rennen von vorn');
  assert.equal(lauf(P, 4).lied, null);
  assert.equal(lauf(P, RUHE.rennen[0] - 5).lied, null);
});

test('Musik: Pause blendet aus, danach geht es an derselben Stelle weiter; Ruhe zählt dabei nicht', () => {
  const P = new MusikPlan(() => 0);
  lauf(P, 500, { still: true });
  assert.equal(P.lied, null, 'im Menü kommt kein Lied');
  lauf(P, RUHE.start[0] + 5);
  let z = lauf(P, 1, { still: true });
  assert.equal(z.spielt, false); assert.equal(z.lied, 'fahrt');
  z = lauf(P, 0.1);
  assert.equal(z.spielt, true); assert.equal(z.von, false);
});

test('Musik: Dateien liegen bereit und sind klein genug', () => {
  for (const n in LIEDER) {
    const g = fs.statSync(new URL(`../public/audio/${LIEDER[n].datei}.mp3`, import.meta.url)).size;
    assert.ok(g > 1e6 && g < 4e6, `${n}: ${g}`);
  }
});

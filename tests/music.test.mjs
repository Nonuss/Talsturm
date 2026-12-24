// Musik: eigenes Lied je Strecke, Überspringen, nie zu früh dasselbe Lied, in Pause und Menü still.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MusikPlan, LIEDER, TITEL, RUHE, ABSTAND } from '../src/game/music.js';
import { mulberry32 as rnd } from '../src/mathutil.js';

const TEST = { a: {}, b: {}, c: {}, d: {}, e: { strecke: 'eins' }, f: { strecke: 'zwei' } };
const plan = (z = () => 0) => new MusikPlan(z, TEST);
const lauf = (P, s, o = {}) => { let z; for (let t = 0; t < s; t += 0.1) z = P.tick(0.1, { still: false, rennen: false, ...o }); return z; };
const abstandOk = (V, n = ABSTAND) => V.every((x, i) => !V.slice(Math.max(0, i - n), i).includes(x));

test('Musik: beim freien Fahren erst Ruhe, dann ein Lied, nach dem Ende wieder Ruhe, dann ein anderes', () => {
  const P = plan();
  assert.equal(lauf(P, RUHE.start[0] - 1).lied, null);
  const z = lauf(P, 5), erstes = z.lied;
  assert.ok(erstes); assert.equal(z.pegel, 1);
  P.ende();
  assert.equal(lauf(P, RUHE.lied[0] - 1).lied, null, 'nicht dauernd Musik');
  assert.ok(lauf(P, 3).lied); assert.notEqual(P.lied, erstes);
});

test('Musik: im Rennen läuft das Lied der Strecke, danach ohne Pause das nächste', () => {
  const P = plan();
  assert.equal(lauf(P, 1, { rennen: true, strecke: 'eins' }).lied, 'e');
  P.ende();
  assert.ok(P.lied && P.lied !== 'e', 'gleich ein anderes');
});

test('Musik: Neustart desselben Rennens lässt das Lied weiterlaufen, neue Strecke wechselt', () => {
  const P = plan();
  lauf(P, 10, { rennen: true, strecke: 'eins' });
  lauf(P, 0.5, { rennen: false, strecke: 'eins' });
  let von = false; for (let i = 0; i < 20; i++) von ||= P.tick(0.1, { still: false, rennen: true, strecke: 'eins' }).von;
  assert.equal(P.lied, 'e'); assert.equal(von, false);
  assert.equal(lauf(P, 4, { rennen: false, strecke: 'zwei' }).lied, 'f');
  assert.equal(P.verlauf.length, 2);
});

test('Musik: ein Lied kommt erst nach drei anderen wieder, auch mit Überspringen, Rennen und Streckenwechsel', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const z = rnd(seed), P = plan(z);
    for (let i = 0; i < 400; i++) {
      const r = z();
      if (r < 0.25) P.weiter(); else if (r < 0.4) P.ende();
      lauf(P, 1 + z() * 12, { still: z() < 0.1, rennen: z() < 0.4, strecke: [null, 'eins', 'zwei', 'drei'][Math.floor(z() * 4)] });
    }
    assert.ok(P.verlauf.length > 20); assert.ok(abstandOk(P.verlauf), `Seed ${seed}: ${P.verlauf.join(' ')}`);
  }
});

test('Musik: Überspringen startet auch aus der Ruhe sofort ein Lied', () => {
  const P = plan();
  assert.ok(P.weiter()); const a = P.lied;
  assert.notEqual(P.weiter(), a);
});

test('Musik: Pause blendet aus, danach geht es an derselben Stelle weiter; Ruhe zählt dabei nicht', () => {
  const P = plan();
  lauf(P, 500, { still: true });
  assert.equal(P.lied, null, 'im Menü kommt kein Lied');
  lauf(P, RUHE.start[0] + 5);
  let z = lauf(P, 1, { still: true });
  assert.equal(z.spielt, false); const n = z.lied; assert.ok(n);
  z = lauf(P, 0.1);
  assert.equal(z.spielt, true); assert.equal(z.von, false); assert.equal(z.lied, n);
});

test('Musik: im Hauptmenü läuft das Titellied, beim Fahren nie', () => {
  const P = plan();
  assert.equal(lauf(P, 0.2, { titel: true }).lied, 'titel');
  assert.equal(lauf(P, 300, { titel: true }).pegel, 1, 'läuft weiter, auch in Untermenüs');
  assert.equal(lauf(P, 1, { titel: true, still: true }).spielt, false, 'Musik aus: still');
  lauf(P, 3, { titel: true });
  assert.equal(lauf(P, 2, { rennen: true, strecke: 'eins' }).lied, 'e', 'Rennstart: Lied der Strecke');
  lauf(P, 2, { titel: true });
  assert.equal(P.lied, 'titel', 'zurück im Menü');
  assert.equal(lauf(P, 2).lied, null, 'freies Fahren: blendet aus, dann Ruhe');
  assert.ok(lauf(P, RUHE.start[0] + 2).lied);
  for (let i = 0; i < 50; i++) assert.notEqual(P.weiter(), 'titel');
  assert.ok(!P.verlauf.includes('titel'));
});

test('Musik: genug Lieder für den Abstand, Dateien liegen bereit und sind klein genug', () => {
  assert.ok(Object.keys(LIEDER).length > ABSTAND);
  const A = { ...LIEDER, ...TITEL };
  for (const n in A) {
    const g = fs.statSync(new URL(`../public/audio/musik_${n}.mp3`, import.meta.url)).size;
    assert.ok(g > 1e6 && g < 4e6, `${n}: ${g}`); assert.ok(A[n].titel);
  }
});

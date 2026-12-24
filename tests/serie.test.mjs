// Rennserie (v46), ohne DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUPS, Serie, Serien, feld, PUNKTE, LOHN_POKAL, LOHN_FERTIG } from '../src/game/serie.js';
import { MEDALS } from '../src/trail/medals.js';

const speicher = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };

test('Cups: jeder Trail genau einmal, zu jedem gibt es eine Aufnahmezeit', () => {
  const L = CUPS.flatMap((c) => c.rennen);
  assert.equal(L.length, 10); assert.equal(new Set(L).size, 10);
  for (const id of L) assert.ok(MEDALS[id].bot > 0, id);
});

test('Gegner: gleich bei gleichem Zufallswert, nie schneller als der Rennfahrer, kein Einzelner gewinnt alles', () => {
  for (const c of CUPS) {
    const sieger = new Set();
    for (let seed = 1; seed < 60; seed++) for (let i = 0; i < c.rennen.length; i++) {
      const F = feld(c, i, seed);
      assert.deepEqual(F, feld(c, i, seed));
      for (const g of F) assert.ok(g.k > 1.01 && g.k < 1.28, `${c.id} ${g.k}`);
      sieger.add([...F].sort((a, b) => a.t - b.t)[0].id);
    }
    assert.ok(sieger.size >= 2, c.id);
  }
  assert.ok(CUPS[0].basis > CUPS[1].basis && CUPS[1].basis > CUPS[2].basis);
});

test('Wertung: Punkte nach Platz, Summe stimmt, wer immer gewinnt, holt den Pokal', () => {
  const S = new Serie('alm', 7);
  while (!S.fertig) {
    S.ziel(MEDALS[S.trail].gold);
    const R = S.rennen(S.i - 1);
    assert.equal(R[0].id, 'du'); assert.deepEqual(R.map((x) => x.punkte), PUNKTE);
  }
  const G = S.gesamt();
  assert.equal(G.reduce((a, x) => a + x.punkte, 0), 25 * 3);
  assert.equal(S.platz, 1); assert.equal(G[0].punkte, 30); assert.equal(S.trail, null);
  S.ziel(1); assert.equal(S.i, 3);
  const L = new Serie('gipfel', 7); while (!L.fertig) L.ziel(900);
  assert.equal(L.platz, 4);
});

test('Gleichstand: die kürzere Gesamtzeit liegt vorn', () => {
  for (let seed = 1; seed < 200; seed++) {
    const S = new Serie('wald', seed); while (!S.fertig) S.ziel(MEDALS[S.trail].bot * 1.13);
    const G = S.gesamt();
    for (let i = 1; i < G.length; i++) assert.ok(G[i - 1].punkte > G[i].punkte || G[i - 1].t <= G[i].t);
  }
});

test('Speicher: angefangene Serie geht weiter, Pokal wird nur besser, kaputte Daten stören nicht', () => {
  const st = speicher(), A = new Serien(st), S = new Serie('wald', 3);
  assert.equal(A.offen(), null);
  S.ziel(200); A.merke(S);
  const B = new Serien(st).offen(); assert.equal(B.i, 1); assert.equal(B.trail, 'sprunglinie'); assert.deepEqual(B.feld(), S.feld());
  while (!S.fertig) S.ziel(200); A.merke(S); assert.equal(A.offen(), null);
  assert.equal(A.pokal('wald', 4), LOHN_FERTIG); assert.deepEqual(A.pokale, {});
  assert.equal(A.pokal('wald', 3), LOHN_FERTIG + LOHN_POKAL[3]);
  assert.equal(A.pokal('wald', 1), LOHN_FERTIG + LOHN_POKAL[1] - LOHN_POKAL[3]);
  assert.equal(A.pokal('wald', 2), LOHN_FERTIG); assert.equal(A.pokale.wald, 1); assert.equal(A.alleGold, false);
  A.pokal('alm', 1); A.pokal('gipfel', 1); assert.equal(A.alleGold, true);
  st.setItem('talsturm_serie', '{kaputt'); st.setItem('talsturm_pokale', '[9]'); assert.equal(A.offen(), null); assert.deepEqual(A.pokale, {});
  assert.deepEqual(new Serien(null).pokale, {}); new Serien(null).merke(S);
});

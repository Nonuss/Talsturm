// Aufgaben, Helme und Trikots (v43), ohne DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Aufgaben, REIHEN, GESAMT } from '../src/game/aufgaben.js';
import { Shop } from '../src/game/shop.js';
import { HELME, TRIKOTS } from '../src/bike/kleidung.js';

const mem = (m = {}) => ({ m, getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } });
const P = (o = {}) => ({ crashed: 0, grounded: true, speed: 10, airTime: 0, manual: 0, manualT: 0, ...o });

test('Aufgaben: geschafft bringt die nächste der Reihe und wird gespeichert', () => {
  const st = mem(), A = new Aufgaben(st), fertig = [];
  A.onFertig = (a) => fertig.push(a);
  for (let i = 0; i < 150; i++) A.fahren(1, P());
  assert.equal(fertig[0].feld, 'meter'); assert.equal(A.n[0], 1); assert.match(A.liste()[0].text, /45 km\/h/);
  const B = new Aufgaben(st);
  assert.deepEqual(B.n, A.n);
  for (const k in st.m) assert.ok(k.startsWith('talsturm_'));
});

test('Aufgaben: Sturz setzt nur die sturzfreie Strecke zurück, Tricks zählen richtig', () => {
  const A = new Aufgaben(mem()); A.n[0] = 2;
  for (let i = 0; i < 90; i++) A.fahren(1, P());
  A.fahren(1, P({ crashed: 1 }));
  for (let i = 0; i < 90; i++) A.fahren(1, P());
  assert.equal(A.n[0], 2); assert.equal(Math.round(A.w[0]), 900);
  A.n[1] = 1; A.trick('Doppelter Backflip'); assert.equal(A.n[1], 2, 'zwei Flips');
  A.n[1] = 3; A.trick('720'); A.trick('360'); assert.equal(A.n[1], 4);
});

test('Aufgaben: alle zu schaffen, danach frei; jedes Feld wird irgendwo gemeldet', () => {
  const A = new Aufgaben(mem()), quelle = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/game/aufgaben.js', import.meta.url), 'utf8');
  for (const [, L] of REIHEN) for (const a of L) { assert.ok(quelle.includes(`melde('${a.feld}'`), a.feld); assert.ok(!/[–—]/.test(a.text)); }
  for (let i = 0; i < 40 && !A.alle; i++) for (const [j, [, L]] of REIHEN.entries()) { const a = L[A.n[j]]; if (a) A.melde(a.feld, a.ziel); }
  assert.ok(A.alle); assert.equal(A.geschafft, GESAMT); assert.ok(A.liste().every((x) => x.fertig));
  A.melde('meter', 100);
});

test('Aufgaben: kaputter Speicher beginnt neu', () => {
  assert.equal(new Aufgaben(mem({ talsturm_aufgaben: '{"n":[-3,"x",9999],"w":null}' })).n[0], 0);
  assert.equal(new Aufgaben(mem({ talsturm_aufgaben: 'nix' })).geschafft, 0);
});

test('Helme und Trikots: kaufen, färben, anziehen, speichern; Geschenk erst mit allen Aufgaben', () => {
  for (const L of [HELME, TRIKOTS]) { assert.equal(new Set(L.map((x) => x.id)).size, L.length); assert.equal(L[0].price, 0); for (const x of L) for (const f of x.farben) for (const c of f.slice(1)) assert.match(c, /^#[0-9a-f]{6}$/); }
  let alle = false; const st = mem(), s = new Shop(st, () => false, () => alle), h = s.regal('helm'), t = s.regal('trikot');
  assert.equal(h.kaufen('gold'), false); s.earn(5000); const m = s.muenzen;
  assert.ok(h.kaufen('gold')); assert.equal(s.muenzen, m - 3000); assert.equal(h.kaufen('gold'), false);
  assert.equal(t.kaufen('meister'), false); alle = true; assert.ok(t.kaufen('meister')); assert.equal(s.muenzen, m - 3000);
  t.faerben('meister', 2); t.faerben('karo', 1);
  const n = new Shop(st), [he, hf, tr, tf] = n.outfit;
  assert.deepEqual([he.id, hf, tr.id, tf], ['gold', 0, 'meister', 2]);
  assert.equal(n.regal('trikot').nehmen('karo'), false);
  new Shop(mem({ talsturm_kleider: '{"helm":{"own":5,"an":"x","farben":7}}' }));
});

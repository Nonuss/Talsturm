// Feste Rennstrecke Grathang: deterministisch, fällt streng, Abschnitte und Sprünge wie geplant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLine } from '../src/trail/make.js';
import { TrailLine } from '../src/trail/line.js';
import { GRATHANG } from '../src/trail/courses/grathang.js';

const DEG = Math.PI / 180;
const L = makeLine({ course: 'grathang' }), P = GRATHANG;

test('Strecke ist fest', () => {
  const M = makeLine({ course: 'grathang' });
  const n = P.finish + 100;
  assert.deepStrictEqual(M.X.slice(0, n), L.X.slice(0, n));
  assert.deepStrictEqual(M.Y.slice(0, n), L.Y.slice(0, n));
  assert.deepStrictEqual(M.Z.slice(0, n), L.Z.slice(0, n));
  assert.deepStrictEqual(JSON.stringify(M.features), JSON.stringify(L.features));
  assert.deepStrictEqual(L.desc, { course: 'grathang' });
});

test('fällt streng und bleibt im Winkel', () => {
  for (let s = 0; s < P.finish + 200; s++) {
    assert.ok(L.Z[s + 1] < L.Z[s], `z steigt bei ${s}`);
    assert.ok(Math.abs(L.H[s]) <= 60 * DEG, `Richtung bei ${s}`);
  }
});

test('Abschnitte und Zwischenzeiten', () => {
  assert.equal(L.zoneAt(500).kind, 'platten');
  assert.equal(L.zoneAt(900).kind, 'schneise');
  for (let i = 1; i < P.splits.length; i++) assert.ok(P.splits[i] > P.splits[i - 1]);
  assert.ok(P.splits[P.splits.length - 1] < P.finish);
});

test('Sprungschneise und Zielsprung', () => {
  const sch = L.features.filter((f) => f.sLip !== undefined && L.zoneAt(f.sLip).kind === 'schneise');
  assert.equal(sch.length, 6);
  // Kantentempo vom Bot gemessen (rund 35 km/h), Lücke mindestens 8 m, daneben eine Umfahrung
  for (const f of sch) {
    assert.ok(f.vDesign >= 9.5 && f.p.T >= 8, `Kante ${f.sLip}: ${f.vDesign} m/s, Lücke ${f.p.T}`);
    assert.ok(f.bypass, `Kante ${f.sLip} ohne Umfahrung`);
  }
  const gap = L.features.find((f) => f.road);
  assert.ok(gap && gap.type === 'double' && gap.p.T >= 6 && gap.bypass, 'Road Gap fehlt oder zu kurz');
  const last = L.features.find((f) => f.type === 'stepdown' && f.sLip > P.splits[2]);
  assert.ok(last && last.height >= 2, 'Zielsprung fehlt');
  assert.ok(last.s1 < P.finish, 'Zielsprung endet vor der Ziellinie');
});

test('Drop mit Umfahrung an der Felskante', () => {
  const d = L.features.find((f) => f.type === 'drop');
  assert.ok(d.bypass);
  assert.equal(L.zoneAt(d.sLip).kind, 'platten');
});

test('Sprünge liegen auf geraden Stücken', () => {
  for (const f of L.features) if (f.sLip !== undefined) {
    for (let s = Math.floor(f.s0 - 8); s <= f.s1; s++) assert.ok(Math.abs(L.K[s]) < 1 / 40, `${f.type} ${Math.round(f.sLip)}: Kurve bei ${s}`);
  }
});

test('Auslauf geht weiter', () => {
  const p = L.at(P.finish + 500);
  assert.ok(Number.isFinite(p.y));
  assert.equal(L.zoneAt(P.finish + 500).kind, 'ziel');
});

test('Endlos über makeLine gleich', () => {
  const A = makeLine({ seed: 7 }), B = new TrailLine(7);
  A.ensure(500); B.ensure(500);
  assert.deepStrictEqual(A.X.slice(0, 500), B.X.slice(0, 500));
  assert.deepStrictEqual(A.desc, { seed: 7 });
});

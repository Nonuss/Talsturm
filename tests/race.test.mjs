// Rennlogik ohne DOM: Countdown, Uhr, Zwischenzeiten, Ziel, Bestzeit, Absperrband.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race, tapeOffset, offCourse, formatTime, medal } from '../src/game/race.js';
import { makeLine } from '../src/trail/make.js';
import { GRATHANG } from '../src/trail/courses/grathang.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';
import { GameLoop } from '../src/game/loop.js';
import { approachSpeed } from '../src/trail/features.js';

const KEY = 'talsturm_rennen_grathang';
const mem = (init = {}) => {
  const m = { ...init };
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m };
};
const PLAN = { ...GRATHANG, medals: { gold: 100, silber: 110, bronze: 120 } };

/** Fährt das Rennen mit gleichmäßigem Tempo bis zum Ziel. */
function ride(r, v = 20, dt = 0.1) {
  let s = 0;
  r.start();
  for (let i = 0; i < 100000 && r.state !== 'done'; i++) { r.tick(dt, s); if (r.state === 'run') s += v * dt; }
  return r;
}

test('Countdown 3 s, erst dann läuft die Uhr', () => {
  const r = new Race(PLAN, mem());
  r.start();
  assert.equal(r.state, 'countdown');
  for (let i = 0; i < 29; i++) r.tick(0.1, 0);
  assert.equal(r.state, 'countdown');
  assert.equal(r.t, 0);
  r.tick(0.1, 0); r.tick(0.1, 0);
  assert.equal(r.state, 'run');
  r.tick(0.5, 1);
  assert.ok(r.t > 0.49 && r.t < 0.71, String(r.t));
});

test('Zwischenzeiten genau einmal, auch wenn s nach einem Neustart zurückspringt', () => {
  const r = new Race(PLAN, mem());
  r.start();
  for (let i = 0; i < 30; i++) r.tick(0.1, 0);
  assert.equal(r.state, 'run');
  r.tick(1, 470); r.tick(1, 490);
  assert.equal(r.splits.length, 1);
  r.tick(1, 480); r.tick(1, 470); r.tick(1, 485);   // Sturz, 10 m zurück, wieder drüber
  assert.equal(r.splits.length, 1);
  assert.ok(Math.abs(r.splits[0].t - 2) < 1e-9);
});

test('Ziel: Uhr steht, Bestzeit gespeichert', () => {
  const st = mem(), r = ride(new Race(PLAN, st));
  assert.equal(r.state, 'done');
  const t = r.t;
  r.tick(1, PLAN.finish + 50); r.tick(1, 10);
  assert.equal(r.t, t);
  const saved = JSON.parse(st.m[KEY]);
  assert.equal(saved.v, 1);
  assert.equal(saved.best, t);
  assert.equal(saved.splits.length, PLAN.splits.length);
  assert.equal(r.result().newBest, true);
});

test('Bestzeit nur bei schnellerer Zeit, Abstand je Zwischenzeit', () => {
  const st = mem();
  const fast = ride(new Race(PLAN, st), 20).t;
  const slow = ride(new Race(PLAN, st), 15);
  assert.equal(JSON.parse(st.m[KEY]).best, fast);
  assert.equal(slow.result().newBest, false);
  assert.ok(slow.splits.every((x) => x.delta > 0));
  const faster = ride(new Race(PLAN, st), 25);
  assert.ok(faster.splits.every((x) => x.delta < 0));
  assert.equal(faster.result().newBest, true);
  assert.ok(JSON.parse(st.m[KEY]).best < fast);
});

test('Kaputter oder fremder Speicher: keine Bestzeit, kein Fehler', () => {
  for (const bad of ['{kaputt', JSON.stringify({ v: 2, best: 50, splits: [] }), JSON.stringify({ v: 1, best: 'x' }), 'null']) {
    const r = new Race(PLAN, mem({ [KEY]: bad }));
    assert.equal(r.best, null);
    ride(r);
    assert.equal(r.state, 'done');
  }
  const r = new Race(PLAN, undefined);
  assert.equal(r.best, null);
  ride(r);
  assert.equal(r.state, 'done');
  const throwing = { getItem() { throw new Error('gesperrt'); }, setItem() { throw new Error('voll'); } };
  assert.equal(ride(new Race(PLAN, throwing)).state, 'done');
});

test('Neustart des Rennens setzt Uhr und Zwischenzeiten zurück', () => {
  const r = ride(new Race(PLAN, mem()));
  r.start();
  assert.equal(r.state, 'countdown');
  assert.equal(r.t, 0);
  assert.equal(r.splits.length, 0);
});

test('Absperrband: Mitte drin, 3 m außerhalb raus, Umfahrung der Felskante drin', () => {
  const L = makeLine({ course: 'grathang' });
  const s = 500;
  assert.equal(offCourse(L, s, 0), false);
  assert.equal(offCourse(L, s, tapeOffset(L, s, 1) + 3.1), true);
  assert.equal(offCourse(L, s, -(tapeOffset(L, s, -1) + 3.1)), true);
  const d = L.features.find((f) => f.type === 'drop');
  const sb = d.sLip, b = d.bypass;
  assert.ok(tapeOffset(L, sb, b.side) > b.offset + b.width / 2, 'Band schließt die Umfahrung ein');
  assert.equal(offCourse(L, sb, b.side * b.offset), false);
});

test('Zeit und Medaille', () => {
  assert.equal(formatTime(83.456), '1:23,46');
  assert.equal(formatTime(5.004), '0:05,00');
  assert.equal(formatTime(59.999), '1:00,00');
  assert.equal(medal(99, PLAN), 'gold');
  assert.equal(medal(105, PLAN), 'silber');
  assert.equal(medal(120, PLAN), 'bronze');
  assert.equal(medal(121, PLAN), null);
  // Grenzen aus der harten Bot-Zeit 4:19,96 (8.12.2026, nach den leichteren Kehren): mal 1,03, 1,10 und 1,20
  assert.deepEqual(GRATHANG.medals, { gold: 267.76, silber: 285.96, bronze: 311.95 });
  assert.equal(medal(260.26, GRATHANG), 'gold');
  assert.equal(medal(300, GRATHANG), 'bronze');
  assert.equal(medal(320, GRATHANG), null);
  assert.equal(medal(50, { medals: { gold: 0 } }), null);   // ohne Grenzen keine Medaille
});

test('GameLoop ruft onTick je Schritt mit s und u; Neustart vor einem Sprung der Strecke rollt mit Anlauftempo', () => {
  const line = makeLine({ course: 'grathang' }), terrain = makeTerrain(line), phys = new BikePhysics(terrain);
  const loop = new GameLoop(phys, line, terrain), got = [];
  loop.onTick = (s, u) => got.push([s, u]);
  loop.place(GRATHANG.start);
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  for (let i = 0; i < 12; i++) loop.tick(inp);
  assert.equal(got.length, 12);
  assert.ok(got.every(([s, u]) => Number.isFinite(s) && Number.isFinite(u)));
  const f = line.features.find((q) => q.type === 'table');
  loop.place(f.sLip - 5, true);
  assert.ok(loop.s < f.bypass.s0 - 5, 'vor der Gabelung');
  assert.ok(Math.abs(phys.speed - approachSpeed(line, f)) < 0.3, `Tempo ${phys.speed}`);
});

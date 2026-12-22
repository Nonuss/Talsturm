// Shop: Räder, Münzen, Kauf, Speicher, Rekorde (ohne DOM).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BIKES, STATS, trickMul } from '../src/bike/bikes.js';
import { BIKE, BikePhysics, GROUND, bikeParams } from '../src/bike/physics.js';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { Shop, Rekorde, START, LOHN } from '../src/game/shop.js';

const mem = (m = {}) => ({ m, getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } });

test('Räder: eindeutig, Werte 1 bis 10, Startrad ist genau das bisherige Rad', () => {
  assert.equal(new Set(BIKES.map((b) => b.id)).size, BIKES.length);
  for (const b of BIKES) { for (const [k] of STATS) assert.ok(b.st[k] >= 1 && b.st[k] <= 10, `${b.id} ${k}`); assert.ok(b.farben.length >= 2); }
  const p = bikeParams(BIKES[0].st);
  for (const k in BIKE) assert.deepEqual(p[k], BIKE[k], k);
  assert.equal(BIKES[0].price, 0); assert.equal(trickMul(BIKES[0]), 1);
});

test('Rad wechseln und zurück: Physik wieder genau wie vorher, BIKE bleibt unberührt', () => {
  const T = makeTerrain(new TrailLine(3)), vor = JSON.stringify(BIKE), P = new BikePhysics(T), B = P.B;
  P.setBike(BIKES.find((b) => b.klasse === 'downhill').st);
  assert.ok(P.B.travel[0] > BIKE.travel[0] && P.B.leanTau > BIKE.leanTau && P.B.hard > BIKE.hard && P.B.spin < BIKE.spin);
  P.setBike(BIKES[0].st);
  assert.equal(P.B, B); assert.deepEqual({ ...P.B }, { ...BIKE }); assert.equal(JSON.stringify(BIKE), vor);
});

test('Kaufen: zu wenig Münzen geht nicht, danach gehört es und bleibt gespeichert', () => {
  const st = mem(), s = new Shop(st), b = BIKES[1];
  assert.equal(s.muenzen, START);
  assert.equal(s.kaufen(b.id), false);
  s.earn(b.price);
  assert.equal(s.kaufen(b.id), true); assert.equal(s.muenzen, START); assert.equal(s.rad, b.id);
  assert.equal(s.kaufen(b.id), false, 'nicht doppelt');
  s.faerben(b.id, 2);
  const n = new Shop(st);
  assert.equal(n.rad, b.id); assert.equal(n.muenzen, START); assert.equal(n.farbe, 2); assert.ok(n.hat(b.id));
  assert.equal(n.nehmen('floh'), false); assert.equal(n.nehmen('wegwart'), true);
  for (const k in st.m) assert.ok(k.startsWith('talsturm_'), k);
});

test('Legende nur mit Gold in allen Rennen', () => {
  let gold = false; const s = new Shop(mem(), () => gold); s.earn(10000);
  assert.equal(s.kaufen('legende'), false); gold = true; assert.equal(s.kaufen('legende'), true);
});

test('Münzen: Bruchteile gehen nicht verloren, Kombi gedeckelt, rollen zählt, Sturz und Luft nicht', () => {
  const s = new Shop(mem()), P = { grounded: true, crashed: 0, speed: 8 };
  for (let i = 0; i < 60 * 60; i++) s.fahren(1 / 60, P);
  assert.equal(Math.round(s.muenzen - START), Math.round(8 * 60 / LOHN.meter));
  const m = s.muenzen;
  for (let i = 0; i < 600; i++) { s.fahren(1 / 60, { ...P, grounded: false }); s.fahren(1 / 60, { ...P, crashed: 1 }); }
  assert.equal(s.muenzen, m);
  assert.ok(s.tricks(1e6) <= LOHN.hoechstens + 1);
  assert.ok(s.rennen({ newBest: true, medal: 'gold' }) > s.rennen({ newBest: false, medal: 'gold' }));
});

test('kaputter oder gesperrter Speicher: Startwerte statt Absturz', () => {
  const s = new Shop(mem({ talsturm_muenzen: '-5', talsturm_raeder: '{"a":1}', talsturm_rad: '"x"', talsturm_rekorde: 'nix' }));
  assert.equal(s.muenzen, START); assert.equal(s.rad, 'wegwart');
  const zu = { getItem() { throw new Error('zu'); }, setItem() { throw new Error('zu'); } };
  const t = new Shop(zu); t.earn(400); assert.ok(t.kaufen('eichkatz'));
  const r = new Rekorde(zu); r.melde({ punkte: 5 }); r.save();
});

test('Rekorde: je Modus, nur besser, Meldung einmal je Fahrt und nicht beim ersten Mal', () => {
  const st = mem(), r = new Rekorde(st);
  r.start('endlos');
  assert.equal(r.melde({ punkte: 900, kombi: 400, weite: 1200 }), false, 'erste Fahrt ohne Meldung');
  r.start('endlos');
  assert.equal(r.melde({ punkte: 500, kombi: 500, weite: 100 }), false);
  assert.equal(r.melde({ punkte: 901, kombi: 0, weite: 0 }), true);
  assert.equal(r.melde({ punkte: 950, kombi: 0, weite: 0 }), false);
  r.save();
  assert.deepEqual(new Rekorde(st).r, { endlos: { punkte: 950, kombi: 500, weite: 1200 }, park: { punkte: 0, kombi: 0, weite: 0 } });
});

test('kein Rad stürzt allein durch volles Lenken, auf keinem Boden', () => {
  const idle = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
  for (const b of BIKES) for (const g in GROUND) for (const v of [4, 9, 14]) {
    const P = new BikePhysics({ ground: () => 0, normal: (x, z, y, o) => o.set(0, 1, 0), surface: () => GROUND[g], edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0 });
    P.setBike(b.st); P.reset(0, 0, 0);
    for (let i = 0; i < 60; i++) P.step(1 / 120, idle);
    P.vel.set(0, 0, -v);
    for (let i = 0; i < 240; i++) { P.step(1 / 120, { ...idle, steer: i < 120 ? 1 : -1 }); assert.ok(!(P.crashed > 0), `${b.name} auf ${g} bei ${v} m/s: ${P.events.map((e) => e.why)}`); }
  }
});

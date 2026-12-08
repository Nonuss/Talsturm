// Fahrer und Rad sinken nirgends in den Boden: beim Fahren auf und neben dem Trail, im Stand, beim Sturz (Noah, 8.12.).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';
import { mulberry32 } from '../src/mathutil.js';

const ZERO = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };

/** Fährt mit Zufallseingaben (Trail, quer ins Gelände, Stop and Go) und meldet die tiefsten Werte. */
function ride(seed, runs) {
  const L = new TrailLine(seed), T = makeTerrain(L), P = new BikePhysics(T), rnd = mulberry32(seed);
  const low = { wheel: 9, lying: 9, crashes: 0, offTrail: 0 };
  for (let run = 0; run < runs; run++) {
    const s0 = 50 + run * 180; L.ensure(s0 + 400);
    const p = L.at(s0);
    P.reset(-p.z, p.x, p.heading);
    let steer = 0;
    const mode = run % 3;
    for (let i = 0; i < 120 * 20; i++) {
      if (i % 30 === 0) steer = (rnd() * 2 - 1) * (mode === 1 ? 1 : 0.5);
      const stop = mode === 2 && i % 400 > 200;
      const inp = { steer, weight: rnd() * 2 - 1, pedal: stop ? 0 : rnd() < 0.6 ? 1 : 0, brakeF: stop ? 1 : 0, brakeR: stop ? 1 : 0, hop: rnd() < 0.01 };
      const was = P.crashed > 0;
      P.step(1 / 120, was ? ZERO : inp);
      if (!was && P.crashed > 0) low.crashes++;
      const respawn = P.events.some((e) => e.type === 'respawn');
      P.events.length = 0;
      if (respawn) { const q = L.at(Math.max(0, L.nearest(P.pos.x, P.pos.z).s - 10)); P.reset(-q.z, q.x, q.heading); continue; }
      if (P.crashed > 0) {
        // liegendes Rad: Darstellung kippt um die Aufstandslinie, die muss auf dem Boden liegen
        const k = P.B.H + P.B.r, x = P.pos.x - P.frameUp.x * k, y = P.pos.y - P.frameUp.y * k, z = P.pos.z - P.frameUp.z * k;
        low.lying = Math.min(low.lying, y - T.ground(x, z, y + 1));
      } else {
        if (T.trailDist(P.pos.x, P.pos.z) > 3) low.offTrail++;
        for (const W of P.w) low.wheel = Math.min(low.wheel, W.ay - P.B.r - T.ground(W.ax, W.az, W.ay));
      }
    }
  }
  return low;
}

test('Sturz: das liegende Rad bleibt auf dem Boden, nicht darin', () => {
  let crashes = 0;
  for (const seed of [2, 6]) {
    const r = ride(seed, 9);
    crashes += r.crashes;
    assert.ok(r.lying > -0.06, `Seed ${seed}: liegt ${(-r.lying * 100).toFixed(0)} cm im Boden`);
  }
  assert.ok(crashes >= 5, `nur ${crashes} Stürze geprüft`);
});

test('Fahren auf und neben dem Trail und im Stand: Räder höchstens 20 cm im Boden (Kante, Stufe)', () => {
  let off = 0;
  for (const seed of [3, 6]) {
    const r = ride(seed, 9);
    off += r.offTrail;
    assert.ok(r.wheel > -0.2, `Seed ${seed}: Rad ${(-r.wheel * 100).toFixed(0)} cm im Boden`);
  }
  assert.ok(off > 2000, `nur ${off} Schritte neben dem Trail`);
});

test('Sturz: das liegende Rad rutscht aus und bleibt liegen (keine Gleitfahrt hangab)', () => {
  const zero = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  for (const [seed, d] of [[4, 200], [2, 650], [3, 300]]) {
    const L = new TrailLine(seed), T = makeTerrain(L), P = new BikePhysics(T);
    L.ensure(d + 200);
    P.reset(d);
    P.vel.set(Math.sin(P.heading) * 9, 0, -Math.cos(P.heading) * 9);
    for (let i = 0; i < 30; i++) P.step(1 / 120, zero);
    P.crash('Test');
    for (let i = 0; i < 240; i++) P.step(1 / 120, zero);
    // aus 9 m/s: vorher nach 2 s noch rund 8 m/s (glitt knapp über dem Boden), jetzt deutlich gebremst
    assert.ok(P.speed < 6.5, `Seed ${seed}: nach 2 s noch ${P.speed.toFixed(1)} m/s`);
  }
});

// Leichtere Kehren (Noah, 8.12.): weiter, flacher, breiter, dazu eine Lenkhilfe bei langsamer Fahrt in engen Kurven.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine, KIND_SPEC } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics, BRAKE_KEYS } from '../src/bike/physics.js';
import { GameLoop } from '../src/game/loop.js';
import { SteerRamp } from '../src/game/input.js';
import { steerAssist } from '../src/game/assist.js';

test('Kehren: Radius mindestens 7 m, Gefälle höchstens 17 Prozent, Breite ab 2 m', () => {
  const K = KIND_SPEC.kehren;
  assert.ok(K.radius >= 7, `Radius ${K.radius}`);
  assert.ok(K.grade[1] <= 0.17, `Gefälle ${K.grade[1]}`);
  assert.ok(K.width[0] >= 2, `Breite ${K.width[0]}`);
});

/** Mensch mit Tastatur: lenkt voll, wenn der Trail voraus deutlich abweicht, sonst nicht; hält 5 m/s. */
function kehrenRide(seed, assist) {
  const line = new TrailLine(seed), T = makeTerrain(line), P = new BikePhysics(T), loop = new GameLoop(P, line, T);
  line.ensure(4000);
  const z = line.zones.find((q) => q.kind === 'kehren' && q.s0 > 50);
  line.ensure(z.s1 + 50);
  loop.place(z.s0 - 15);
  const ramp = new SteerRamp();
  let off = 0, crashes = 0, t = 0;
  loop.onEvent = (e) => { if (e.type === 'crash') crashes++; };
  while (loop.s < z.s1 && t < 120) {
    const a = line.at(loop.s + 5);
    let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    const inp = { steer: ramp.shape(Math.abs(e) > 0.35 ? Math.sign(e) : 0, 1 / 120, P.grounded), weight: 0,
      pedal: P.speed < 5 ? 1 : 0, brakeF: P.speed > 5.6 ? BRAKE_KEYS.both[0] : 0, brakeR: P.speed > 5.6 ? BRAKE_KEYS.both[1] : 0, hop: false, trick: false };
    if (assist) steerAssist(inp, P, line, loop.s);
    inp.steer = ramp.smooth(inp.steer, 1 / 120, P.grounded);   // wie im Spiel: Haltedauer, Lenkhilfe, weich
    loop.tick(inp);
    const n = line.nearest(P.pos.x, P.pos.z);
    if (Math.abs(n.u) > line.widthAt(n.s) / 2 + 0.3) off += 1 / 120;
    t += 1 / 120;
  }
  return { off, crashes, t };
}

test('Lenkhilfe: ein Mensch mit Tastatur bleibt in den Kehren auf dem Trail', () => {
  let offA = 0, offB = 0;
  const seeds = [];
  for (let k = 1; seeds.length < 3; k++) { const L = new TrailLine(k); L.ensure(4000); if (L.zones.some((q) => q.kind === 'kehren' && q.s0 > 50 && q.s1 < 3900)) seeds.push(k); }
  for (const seed of seeds) {
    const a = kehrenRide(seed, false), b = kehrenRide(seed, true);
    offA += a.off; offB += b.off;
    assert.equal(b.crashes, 0, `Seed ${seed}: ${b.crashes} Stürze`);
    console.log(`Seed ${seed}: ohne Hilfe ${a.off.toFixed(1)} s daneben (${a.crashes} Stürze), mit ${b.off.toFixed(1)} s`);
  }
  // seit den Übergangsbögen (10.12.) bleibt man auch ohne Hilfe meist drin; die Hilfe darf nie schaden
  assert.ok(offB < 2 && offB <= offA + 0.2, `neben dem Trail ohne Hilfe ${offA.toFixed(1)} s, mit ${offB.toFixed(1)} s`);
});

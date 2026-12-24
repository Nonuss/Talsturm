// Wheelie am Controller (Noah, 23.12.): Stick zurück halten hält ihn, auch am Steilhang, über Wellen und beim Mitlenken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BikePhysics, GROUND } from '../src/bike/physics.js';
import { Pad } from '../src/game/gamepad.js';

const DT = 1 / 120, F = 1 / 60;
const ground = (h) => {
  const H = (x, z) => h(-z);
  return { ground: H,
    normal: (x, z, y, out) => { const e = 0.12; return out.set(0, 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)).normalize(); },
    surface: () => GROUND.erde, edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0 };
};
const stick = (x, y) => ({ id: 'Xbox', index: 0, connected: true, mapping: 'standard', axes: [x, y, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
/** Fährt mit dem Stick; ax(t, P) gibt [x, y]. Liefert die Zeit mit Wheelie ab 0,8 s. */
function ride(h, ax, { v = 7, slope = 0, sec = 3 } = {}) {
  const P = new BikePhysics(ground(h)), pad = new Pad(); P.reset(0, 0, 0); P.vel.set(0, -slope * v, -v);
  let man = 0, air = 0, why = '', flip = 0;
  for (let t = 0, i = 0; t < sec; t += DT, i++) {
    if (i % 2 === 0) pad.poll(F, [stick(...ax(t, P))]);
    P.step(DT, pad.ride(P.grounded, P.manual > 0));
    if (t > 0.8 && P.manual === 1) man += DT;
    if (!P.grounded) { air = Math.max(air, P.airTime); flip = Math.max(flip, P.airFlip); }
    for (const e of P.events) if (e.type === 'crash') why = e.why; P.events.length = 0;
    if (P.crashed > 0) break;
  }
  return { P, man, air, why, flip };
}
const back = (t) => [0, t > 0.4 ? 1 : 0];

test('Wheelie hält auf steilem Trail (30 Prozent)', () => {
  const r = ride((d) => -0.3 * d, back, { slope: 0.3 });
  assert.ok(r.man > 2 && !r.why, `${r.man.toFixed(2)} s ${r.why}`);
});

test('Wheelie übersteht Wellen, bei denen das Rad kurz abhebt, ohne Flip', () => {
  const r = ride((d) => -0.12 * d + (d > 6 ? 0.15 * Math.sin((d - 6) * 1.05) : 0), back, { v: 9, slope: 0.12 });
  assert.ok(r.air > 0.1, `hebt nicht ab, ${r.air.toFixed(2)} s`);
  assert.ok(r.man > 2 && !r.why, `${r.man.toFixed(2)} s ${r.why}`);
});

test('Mitlenken und etwas Nachlassen beendet den Wheelie nicht, Loslassen schon', () => {
  const r = ride(() => 0, (t) => t < 0.4 ? [0, 0] : t < 1 ? [0, 1] : [0.6, 0.5]);
  assert.ok(r.man > 2 && !r.why, `${r.man.toFixed(2)} s ${r.why}`);
  assert.equal(ride(() => 0, (t) => [0, t > 0.4 && t < 1.5 ? 1 : 0]).P.manual, 0);
});

test('Beim Bremsen mit Gewicht hinten startet nach dem Loslassen der Bremse kein Wheelie', () => {
  const P = new BikePhysics(ground(() => 0)); P.reset(0, 0, 0); P.vel.set(0, 0, -10);
  for (let t = 0; t < 1; t += DT) P.step(DT, { steer: 0, weight: -1, pedal: 0, brakeF: t < 0.5 ? 0.4 : 0, brakeR: t < 0.5 ? 0.4 : 0, hop: false });
  assert.equal(P.manual, 0);
});

test('Großer Sprung aus dem Wheelie: Stick zurück dreht weiter den Backflip', () => {
  const r = ride((d) => d < 6 ? 0 : d < 11 ? 0.06 * (d - 6) ** 2 : -8, back, { v: 11, sec: 2.2 });
  assert.ok(r.flip > 3, `${r.flip.toFixed(1)} rad`);
});

// Noah, 24.12.: Im Sprung bleibt das Rad nicht oben stehen, es dreht weiter; wer nicht loslässt, stürzt.
const table = (d) => d < 16 ? 0 : d < 20 ? 0.075 * (d - 16) ** 2 : d < 25 ? 1.2 : d < 33 ? 1.2 - 1.2 * (d - 25) / 8 : 0;
test('Sprung aus dem Wheelie: Stick weiter hinten dreht weiter und endet im Sturz', () => {
  const r = ride(table, back, { v: 11, sec: 4 });
  assert.ok(r.man > 0.8, `Wheelie davor ${r.man.toFixed(2)} s`);
  assert.ok(r.air > 0.4 && r.why, `${r.air.toFixed(2)} s Luft, Sturz: ${r.why || 'keiner'}`);
});

test('Sprung aus dem Wheelie: wer in der Luft gleich loslässt, landet', () => {
  let off = 0;
  const r = ride(table, (t, P) => { if (!P.grounded && P.airTime > 0.15) off = 1; return [0, t > 0.4 && !off ? 1 : 0]; }, { v: 11, sec: 4 });
  assert.ok(off && r.air > 0.4 && !r.why, `${r.air.toFixed(2)} s Luft, ${r.why}`);
});

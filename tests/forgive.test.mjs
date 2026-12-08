// Verzeihende Stürze (Noah, 8.12.): annähernd gut gelandet heißt nie Sturz, auch nicht bei hartem Aufprall.
// Sturz nur bei Aufprall an Hindernis oder Wand, Landung ganz quer oder ganz schief, halb gedrehtem Flip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BikePhysics, GROUND } from '../src/bike/physics.js';

const DT = 1 / 120, DEG = Math.PI / 180;
const IDLE = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
function ground(h, cols = []) {
  const H = (x, z) => h(x, -z);
  return {
    ground: (x, z) => H(x, z),
    normal: (x, z, y, out) => { const e = 0.12; return out.set(-(H(x + e, z) - H(x - e, z)) / (2 * e), 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)).normalize(); },
    surface: () => GROUND.erde, edge: () => 0, colliders: (z, cb) => { for (const c of cols) cb(c); },
    bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0,
  };
}
const slope = (p) => ground((x, d) => -p * d);
function run(b, inp, secs) {
  let crash = null;
  for (let t = 0; t < secs; t += DT) {
    b.step(DT, typeof inp === 'function' ? inp(t, b) : inp);
    for (const e of b.events) if (e.type === 'crash') crash = crash || e;
    b.events.length = 0;
  }
  return crash;
}
/** Rad in der Luft über einem Hang, Nicken und Gieren zur Fläche vorgegeben, Fallhöhe h */
function airLand(p, relPitch, yaw, speed, h = 0.35, vy = -1.5) {
  const b = new BikePhysics(slope(p));
  b.reset(0, 0, 0);
  b.pos.y += h;
  b.pitch += relPitch * DEG;
  b.heading += yaw * DEG;
  b.vel.set(0, -p * speed + vy, -speed);
  b.pitchV = 0; b.grounded = false; b.airTime = 0.5;
  return run(b, IDLE, 2);
}

test('annähernd gut gelandet: kein Sturz, auch Nase 45 Grad unten oder 40 Grad quer', () => {
  for (const [rp, yw] of [[-45, 0], [45, 0], [0, 40], [-35, 30]]) {
    const c = airLand(0.2, rp, yw, 9);
    assert.equal(c, null, `Nicken ${rp}, Gieren ${yw}: ${c?.why}`);
  }
});

test('harter Aufprall aus großer Höhe, sauber ausgerichtet: kein Sturz', () => {
  for (const [h, vy] of [[3, -6], [5, -9], [2, -11]]) {
    const c = airLand(0.1, 0, 0, 10, h, vy);
    assert.equal(c, null, `Höhe ${h}, ${vy} m/s: ${c?.why}`);
  }
});

test('ganz quer oder ganz schief gelandet: Sturz', () => {
  // knapp über dem Boden, damit der Fahrer in der Luft nicht mehr ausrichten kann
  assert.ok(airLand(0.2, 0, 80, 9, 0.08, -3), 'quer 80 Grad');
  assert.ok(airLand(0.2, -80, 0, 9, 0.08, -3), 'Nase 80 Grad unten');
});

test('volle Vorderbremse mit Gewicht vorn: Hinterrad hebt, aber kein Überschlag', () => {
  const b = new BikePhysics(slope(0));
  b.reset(0, 0, 0); b.vel.set(0, 0, -30 / 3.6);
  const c = run(b, { ...IDLE, weight: 1, brakeF: 1 }, 4);
  assert.equal(c, null, c?.why);
  assert.ok(b.speed < 1, `steht nicht, ${b.speed.toFixed(1)} m/s`);
});

test('Vorderrad blockiert in Schräglage auf losem Boden: rutscht, kein Sturz', () => {
  const T = slope(0.15); T.surface = () => GROUND.lose;
  const b = new BikePhysics(T);
  b.reset(0, 0, 0); b.vel.set(0, 0, -10);
  const c = run(b, (t) => ({ ...IDLE, steer: 1, brakeF: t > 0.6 ? 1 : 0 }), 3);
  assert.equal(c, null, c?.why);
});

test('zu weit zurückgezogen (Manual überzogen): Rad fällt nach vorn zurück, kein Sturz', () => {
  const b = new BikePhysics(slope(0));
  b.reset(0, 0, 0); b.vel.set(0, 0, -6);
  run(b, IDLE, 0.5);
  b.pitch = 66 * DEG; b.pitchV = 1;
  const c = run(b, IDLE, 2);
  assert.equal(c, null, c?.why);
  assert.ok(b.pitch < 20 * DEG, `Nicken ${(b.pitch / DEG).toFixed(0)}`);
});

test('gegen einen Felsen gefahren: Sturz bleibt', () => {
  const b = new BikePhysics(ground((x, d) => 0, [{ x: 0, z: -6, r: 0.5, type: 'fels', top: 0.8 }]));
  b.reset(0, 0, 0); b.vel.set(0, 0, -7);
  const c = run(b, { ...IDLE, pedal: 1 }, 2);
  assert.ok(c && /Felsen/.test(c.why), c?.why || 'kein Sturz');
});

test('Flip nicht fertig gedreht (kopfüber): Sturz bleibt', () => {
  const c = airLand(0.2, 180, 0, 9, 0.9, -2);
  assert.ok(c, 'kein Sturz');
});

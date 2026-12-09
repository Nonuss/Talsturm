// Driften nur mit Shift (Noah, 9.12.): ohne Shift hält das Rad in der Kurve, mit Shift kommt das Hinterrad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BikePhysics, GROUND } from '../src/bike/physics.js';

const H = (x, z) => 0.06 * z;   // 6 % Gefälle, z = -d
const T = {
  ground: H,
  normal: (x, z, y, out) => out.set(0, 1, -0.06).normalize(),
  surface: () => GROUND.erde, edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0,
};
function turn(drift) {
  const b = new BikePhysics(T);
  b.reset(2, 0, 0); b.vel.set(0, 0, -10);
  for (let i = 0; i < 60; i++) b.step(1 / 120, { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false });
  let slip = 0, yaw = 0;
  for (let i = 0; i < 120; i++) {
    b.step(1 / 120, { steer: 1, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, drift });
    slip = Math.max(slip, Math.abs(b.slip)); yaw = Math.max(yaw, Math.abs(b.yawRate));
    assert.ok(!b.crashed, `Sturz (drift ${drift})`);
  }
  return { slip: slip * 180 / Math.PI, yaw };
}

test('ohne Shift kaum Querrutschen, mit Shift driftet das Hinterrad und das Rad dreht schneller ein', () => {
  const a = turn(false), b = turn(true);
  if (process.env.V) console.log({ ohne: a, mit: b });
  assert.ok(a.slip < 4, `ohne Shift ${a.slip.toFixed(1)}° Rutschwinkel`);
  assert.ok(b.slip > 8, `mit Shift nur ${b.slip.toFixed(1)}°`);
  assert.ok(b.yaw > a.yaw * 1.1, `Drehrate mit ${b.yaw.toFixed(2)}, ohne ${a.yaw.toFixed(2)}`);
});

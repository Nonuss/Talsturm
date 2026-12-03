// Rauchtest: die Fahrradphysik läuft ohne den alten Ski-Code und bleibt auf flachem Boden ruhig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BikePhysics, GROUND } from '../src/bike/physics.js';

const flat = {
  ground: () => 0,
  normal: (x, z, y, out) => out.set(0, 1, 0),
  surface: () => GROUND.erde,
  edge: () => 0,
  colliders: () => {},
  bounds: () => ({ c: 0, u: 1e6 }),
  meshEnd: () => 1e6,
  centerX: () => 0,
};
const IDLE = () => ({ steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false });

test('Physik braucht ein Gelände (kein Standard aus course.js)', () => {
  assert.equal(BikePhysics.length, 1);
  assert.throws(() => new BikePhysics());
});

test('Rad steht auf flachem Boden ruhig', () => {
  const b = new BikePhysics(flat);
  b.reset(0, 0, 0);
  for (let i = 0; i < 120; i++) b.step(1 / 120, IDLE());
  assert.equal(b.crashed, 0);
  assert.ok(Number.isFinite(b.pos.y));
});

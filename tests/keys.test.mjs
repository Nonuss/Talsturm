// Tastenbelegung (Noah, 8.12.): W treten, S bremsen, A D lenken, Pfeile für Manual, Flips und Drehungen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readInput } from '../src/game/input.js';
import { BRAKE_KEYS } from '../src/bike/physics.js';

const K = (...c) => new Set(c);

test('W tritt, S bremst beide Räder', () => {
  assert.equal(readInput(K('KeyW')).pedal, 1);
  assert.equal(readInput(K('KeyW')).weight, 0);
  const b = readInput(K('KeyS'));
  assert.deepEqual([b.brakeF, b.brakeR], BRAKE_KEYS.both);
  assert.equal(b.weight, 0);
});

test('A D und Pfeil links rechts lenken', () => {
  assert.equal(readInput(K('KeyA')).steer, -1);
  assert.equal(readInput(K('ArrowRight')).steer, 1);
  assert.equal(readInput(K('ArrowLeft'), false).steer, -1);
  assert.equal(readInput(K('ArrowLeft', 'ArrowRight')).brakeF, 0, 'Pfeile bremsen nicht mehr');
});

test('Pfeil runter: Gewicht zurück (Manual, Backflip), Pfeil hoch: Gewicht vor', () => {
  assert.equal(readInput(K('ArrowDown')).weight, -1);
  assert.equal(readInput(K('ArrowDown')).brakeF, 0);
  assert.equal(readInput(K('ArrowUp')).weight, 1);
  assert.equal(readInput(K('ArrowUp')).pedal, 0);
});

test('Pfeil hoch am Boden ist Nose Manual (Trick), in der Luft Frontflip ohne Pose', () => {
  assert.equal(readInput(K('ArrowUp'), true).trick, true);
  assert.equal(readInput(K('ArrowUp'), false).trick, false);
  assert.equal(readInput(K('ShiftLeft', 'ArrowUp'), false).trick, true, 'Shift plus Pfeil ist eine Pose');
});

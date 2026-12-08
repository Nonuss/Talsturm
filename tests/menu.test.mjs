// Menü-Logik ohne DOM: Rennabbruch, Countdown-Ton, Autopilot für den Menühintergrund.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../src/game/race.js';
import { countdownTone } from '../src/game/beep.js';
import { autopilot } from '../src/game/autopilot.js';
import { makeLine } from '../src/trail/make.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';
import { GameLoop, STEP } from '../src/game/loop.js';
import { GRATHANG } from '../src/trail/courses/grathang.js';

const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; };

test('Rennen abbrechen: zurück auf idle, Uhr steht, kein zweiter Countdown, Bestzeit bleibt', () => {
  const r = new Race({ ...GRATHANG, medals: { gold: 0 } }, mem());
  r.start();
  for (let i = 0; i < 10; i++) r.tick(0.1, 0);
  r.stop();
  assert.equal(r.state, 'idle');
  assert.equal(r.t, 0);
  assert.equal(r.splits.length, 0);
  for (let i = 0; i < 50; i++) r.tick(0.1, 3000);
  assert.equal(r.state, 'idle', 'idle tickt nicht weiter');
  assert.equal(r.best, null);
});

test('Countdown-Ton: drei kurze bei 660 Hz, Start 990 Hz, jeder nur einmal', () => {
  const seq = [3, 3, 3, 2, 2, 1, 1, 0, 0, null];
  const tones = [];
  let prev = null;
  for (const n of seq) { const f = countdownTone(prev, n); if (f) tones.push(f); prev = n; }
  assert.deepEqual(tones, [660, 660, 660, 990]);
  assert.equal(countdownTone(0, null), null);
});

test('Autopilot fährt den Grathang bis ins Ziel, höchstens zwei Stürze', () => {
  const line = makeLine({ course: 'grathang' }), T = makeTerrain(line), P = new BikePhysics(T), loop = new GameLoop(P, line, T);
  let crashes = 0;
  loop.onEvent = (e) => { if (e.type === 'crash') crashes++; };
  loop.place(GRATHANG.start);
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: true };
  let t = 0;
  while (loop.s < GRATHANG.finish && t < 360) { autopilot(inp, P, line, loop.s); loop.tick(inp); t += STEP; }
  assert.ok(loop.s >= GRATHANG.finish, `nur bis ${Math.round(loop.s)} m in ${Math.round(t)} s`);
  assert.ok(crashes <= 2, `${crashes} Stürze`);
  assert.equal(inp.hop, false, 'setzt alle Eingaben');
});

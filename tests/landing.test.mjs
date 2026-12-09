// Landungen (Noah, 9.12.): weich, kein Durchschlagen bei normalen Sprüngen, Schwung bleibt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLine } from '../src/trail/make.js';
import { GRATHANG } from '../src/trail/courses/grathang.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';
import { GameLoop, STEP } from '../src/game/loop.js';
import { autopilot } from '../src/game/autopilot.js';

test('Grathang: Landungen federn im Mittel unter 75 %, ohne Tempoverlust', () => {
  const line = makeLine({ course: 'grathang' }), T = makeTerrain(line), P = new BikePhysics(T), loop = new GameLoop(P, line, T);
  const res = [];
  let cur = null;
  loop.onEvent = (e) => { if (e.type === 'land' && e.airTime > 0.4) cur = { v0: P.speed, t: 0, comp: 0 }; };
  loop.place(GRATHANG.start);
  const inp = {};
  for (let t = 0; t < 300 && loop.s < GRATHANG.finish; t += STEP) {
    Object.assign(inp, { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false });
    autopilot(inp, P, line, loop.s, loop);
    if (cur) { inp.brakeF = inp.brakeR = inp.pedal = 0; }
    loop.tick(inp);
    if (cur) {
      cur.t += STEP; cur.comp = Math.max(cur.comp, P.w[0].s / P.B.travel[0], P.w[1].s / P.B.travel[1]);
      if (cur.t >= 0.5) { res.push({ ...cur, v1: P.speed }); cur = null; }
    }
  }
  assert.ok(res.length >= 8, `nur ${res.length} Landungen`);
  const comp = res.reduce((a, r) => a + r.comp, 0) / res.length, loss = res.reduce((a, r) => a + (r.v0 - r.v1) / r.v0, 0) / res.length;
  assert.ok(comp < 0.75, `Einfedern ${(comp * 100).toFixed(0)} %`);
  assert.ok(loss <= 0, `Tempoverlust ${(loss * 100).toFixed(1)} %`);
});

// Spielschleife: Neustart vor Sprüngen (Befund 1 der Gesamtprüfung).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';
import { GameLoop } from '../src/game/loop.js';

const GAPS = new Set(['double', 'stepdown', 'drop']);

function world(seed) {
  const line = new TrailLine(seed), terrain = makeTerrain(line), phys = new BikePhysics(terrain);
  line.ensure(3000);
  return { line, terrain, phys, loop: new GameLoop(phys, line, terrain) };
}

/** Nur lenken (kein Treten, keine Bremse, kein Gewicht) bis zur Kante; gibt das Tempo an der Kante zurück. */
function rollToLip(W, f) {
  const { loop, phys: P, line } = W, inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  for (let i = 0; i < 120 * 30 && loop.s < f.sLip - 0.2; i++) {
    const a = line.at(loop.s + 2 + P.speed * 0.4);
    let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    inp.steer = Math.max(-1, Math.min(1, e * 4 - P.yawRate * 0.35));
    loop.tick(inp);
    if (P.crashed > 0) return -1;
  }
  return P.speed;
}

test('Neustart vor einem Sprung mit Lücke liegt vor der Gabelung', () => {
  let n = 0;
  for (const seed of [3, 8, 11]) {
    const W = world(seed);
    for (const f of W.line.features.filter((q) => GAPS.has(q.type) && q.bypass && q.sLip < 1500)) {
      W.loop.place(f.sLip - 5, true);
      assert.ok(W.loop.s <= f.bypass.s0 - 10, `Seed ${seed} ${f.type} bei ${f.sLip.toFixed(0)}: Neustart bei ${W.loop.s.toFixed(1)}, Gabelung ${f.bypass.s0.toFixed(1)}`);
      n++;
    }
  }
  assert.ok(n >= 5, `nur ${n} Hindernisse geprüft`);
});

test('Neustart vor einem Sprung erreicht die Kante nur mit Lenken nah am Auslegungstempo', () => {
  const fails = [];
  let n = 0;
  for (const seed of [3, 8, 11]) {
    const W = world(seed);
    for (const f of W.line.features.filter((q) => GAPS.has(q.type) && q.sLip < 1500)) {
      W.loop.place(f.sLip - 5, true);
      const v = rollToLip(W, f);
      n++;
      // 0,8: ab diesem Kantentempo müssen Sprünge sicher landen (Befund 2); in Ketten kostet das Hindernis davor Schwung
      if (v < 0.8 * f.vDesign || v > 1.2 * f.vDesign) fails.push(`Seed ${seed} ${f.type} bei ${f.sLip.toFixed(0)}: ${v.toFixed(2)} statt ${f.vDesign.toFixed(2)} m/s`);
    }
  }
  assert.ok(n >= 5, `nur ${n} Hindernisse geprüft`);
  assert.deepEqual(fails, []);
});

test('Dreimal an derselben Stelle gestürzt: Neustart hinter dem Hindernis', () => {
  const W = world(3);
  const f = W.line.features.find((q) => GAPS.has(q.type) && q.sLip > 200);
  for (let k = 0; k < 3; k++) {
    W.loop.place(f.sLip + 1);   // Sturzstelle auf dem Hindernis
    W.loop.s = f.sLip + 1;
    W.phys.events.push({ type: 'crash', why: 'Test' }, { type: 'respawn' });
    W.loop.tick({ steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false });
    if (k < 2) assert.ok(W.loop.s < f.sLip, `Neustart ${k + 1} vor dem Hindernis`);
  }
  assert.ok(W.loop.s > f.s1, `nach dem dritten Sturz bei ${W.loop.s.toFixed(1)}, Hindernis endet bei ${f.s1.toFixed(1)}`);
});

test('Bild zwischen zwei Schritten: Lage gemischt, danach unverändert', () => {
  const { loop, phys: P } = world(3);
  loop.place(40, true);
  const inp = { steer: 0, weight: 0, pedal: 1, brakeF: 0, brakeR: 0, hop: false };
  for (let i = 0; i < 60; i++) loop.frame(1 / 60, inp);
  loop.frame(1.5 / 120, inp);   // ein Schritt plus halber Rest
  const cur = P.pos.clone(), prev = loop.prev.pos.clone();
  let seen = null;
  loop.lerpView(() => { seen = P.pos.clone(); });
  const mid = prev.clone().lerp(cur, loop.acc * 120);
  assert.ok(seen.distanceTo(mid) < 1e-9 && cur.distanceTo(prev) > 0.01);
  assert.ok(P.pos.equals(cur));
  loop.place(80);
  loop.lerpView(() => { seen = P.pos.clone(); });
  assert.ok(seen.equals(P.pos));   // nach dem Versetzen nicht gemischt
});

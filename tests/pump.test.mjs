// Pumpen (Leertaste): an der Vorderseite einfedern (halten), an der Rückseite strecken (loslassen) bringt Tempo;
// dauernd gehalten bringt es nichts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BikePhysics, GROUND } from '../src/bike/physics.js';

// Wellenbahn mit 4 % Gefälle: 0,4 m hohe Wellen alle 9 m, z = -d
const H = (x, z) => { const d = -z; return -0.04 * d + (d > 10 && d < 120 ? 0.4 * Math.sin((Math.PI * (d - 10)) / 9) ** 2 : 0); };
const T = {
  ground: H,
  normal: (x, z, y, out) => { const e = 0.12; return out.set(-(H(x + e, z) - H(x - e, z)) / (2 * e), 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)).normalize(); },
  surface: () => GROUND.erde, edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0,
};
/** fährt mit 7 m/s über die Wellen; mode: 'nie', 'immer' (Leertaste dauernd), 'richtig' (vorn halten, hinten los) */
function ride(mode) {
  const b = new BikePhysics(T);
  b.reset(2, 0, 0); b.vel.set(0, 0, -7);
  let pumps = 0;
  for (let i = 0; i < 120 * 20 && -b.pos.z < 118; i++) {
    const d = -b.pos.z, back = Math.sin((2 * Math.PI * (d - 10)) / 9) < 0;   // Höhe fällt: Rückseite
    const hop = mode === 'immer' || (mode === 'richtig' && !back && d > 10);
    b.step(1 / 120, { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop });
    for (const e of b.events) if (e.type === 'pump') pumps++;
    b.events.length = 0;
    assert.ok(!b.crashed, `Sturz (${mode})`);
  }
  return { v: b.speed, pumps };
}

test('Pumpen mit der Leertaste: getimt schneller, dauernd gehalten kein Vorteil', () => {
  const nie = ride('nie').v, immer = ride('immer').v, r = ride('richtig');
  if (process.env.V) console.log({ nie, immer, richtig: r.v, pumps: r.pumps });
  assert.ok(r.pumps >= 8, `nur ${r.pumps} Pumpstöße`);
  assert.ok(r.v > nie + 2, `richtig ${r.v.toFixed(2)} gegen ${nie.toFixed(2)}`);
  assert.ok(immer < nie + 0.3, `immer ${immer.toFixed(2)} gegen ${nie.toFixed(2)}`);
});

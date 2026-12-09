// Pumpen (Shift am Boden): richtig getimt bringt es Tempo, dauernd gedrückt keinen Vorteil, falsch getimt kostet es.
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
/** fährt mit 7 m/s über die Wellen; mode: 'nie', 'immer', 'richtig' (Rückseite), 'falsch' (Vorderseite) */
function ride(mode) {
  const b = new BikePhysics(T);
  b.reset(2, 0, 0); b.vel.set(0, 0, -7);
  for (let i = 0; i < 120 * 20 && -b.pos.z < 118; i++) {
    const d = -b.pos.z, back = Math.sin((2 * Math.PI * (d - 10)) / 9) < 0;   // Höhe fällt: Rückseite
    const pump = mode === 'immer' || (mode === 'richtig' && back) || (mode === 'falsch' && !back);
    b.step(1 / 120, { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, pump });
    assert.ok(!b.crashed, `Sturz (${mode})`);
  }
  return b.speed;
}

test('Pumpen: getimt schneller, dauernd kein Vorteil, falsch langsamer', () => {
  const nie = ride('nie'), immer = ride('immer'), richtig = ride('richtig'), falsch = ride('falsch');
  if (process.env.V) console.log({ nie, immer, richtig, falsch });
  assert.ok(richtig > nie + 3, `richtig ${richtig.toFixed(2)} gegen ${nie.toFixed(2)}`);
  assert.ok(immer < nie + 0.3, `immer ${immer.toFixed(2)} gegen ${nie.toFixed(2)}`);
  assert.ok(falsch < nie - 1, `falsch ${falsch.toFixed(2)} gegen ${nie.toFixed(2)}`);
});

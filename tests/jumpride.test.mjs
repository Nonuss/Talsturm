// Doubles und Stepdowns mit echter Physik fahren (Befund 2 der Gesamtprüfung): auch mit 80 Prozent des
// Auslegungstempos an der Kante darf niemand stürzen, ob man in der Luft nichts tut oder das Rad zur Landung neigt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';

const DT = 1 / 120, G = 9.81;
const clamp1 = (v) => Math.max(-1, Math.min(1, v));

/** Von 6 m vor dem Hindernis mit Starttempo v0 über das Hindernis; luft: Rad in der Luft zur Landung neigen. */
function ride(line, P, f, v0, luft) {
  const r = line.at(f.s0 - 6);
  P.reset(-r.z, r.x, r.heading); P.vel.copy(P.frameFwd).multiplyScalar(v0); P.out();
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  let s = f.s0 - 6, vLip = null, crash = null;
  for (let i = 0; i < 120 * 8 && s < f.s1 + 8 && !crash; i++) {
    s = line.nearest(P.pos.x, P.pos.z).s;
    const a = line.at(s + 2 + P.speed * 0.4);
    let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    inp.steer = clamp1(e * 4 - P.yawRate * 0.35);
    // wie ein Fahrer: zur Landeneigung drehen und die Drehung rechtzeitig abfangen (Dämpfung auf die Drehgeschwindigkeit)
    inp.weight = luft && !P.grounded && P.airTime > 0.08 ? clamp1((P.pitch - P.landingSlope()) * 3 + P.pitchV * 0.6) : 0;
    P.step(DT, inp);
    if (vLip === null && s >= f.sLip) vLip = P.speed;
    for (const ev of P.events) if (ev.type === 'crash') crash = ev.why ?? 'Sturz';
    P.events.length = 0;
  }
  return { vLip, crash };
}

test('Doubles und Stepdowns: mit 80 bis 100 Prozent Kantentempo kein Sturz', () => {
  const fails = [];
  let n = 0;
  for (const seed of [3, 8, 11, 21, 34]) {
    const line = new TrailLine(seed), P = new BikePhysics(makeTerrain(line));
    line.ensure(3000);
    for (const f of line.features.filter((q) => (q.type === 'double' || q.type === 'stepdown') && q.sLip < 2900)) {
      const climb = Math.max(0, f.p.h - line.gradeAt(f.sLip) * f.p.Lr);
      for (const luft of [false, true]) for (const k of [0.8, 0.9, 1]) {
        // Starttempo nachstellen, bis die Kante mit k·vD erreicht wird
        let v0 = Math.sqrt((k * f.vDesign) ** 2 + 2 * G * climb), res;
        for (let it = 0; it < 4; it++) { res = ride(line, P, f, v0, luft); if (!res.vLip) break; v0 *= (k * f.vDesign) / res.vLip; }
        n++;
        if (res.crash) fails.push(`Seed ${seed} ${f.type} bei ${f.sLip.toFixed(0)} k=${k}${luft ? ' Luft' : ''}: ${res.crash}`);
      }
    }
  }
  assert.ok(n >= 60, `nur ${n} Fahrten`);
  assert.deepEqual(fails, []);
});

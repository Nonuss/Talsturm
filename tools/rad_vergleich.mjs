// Vergleich der Räder aus dem Shop mit der echten Physik: node tools/rad_vergleich.mjs
// Endtempo rollend auf 15 % Gefälle, Zeit bis 90 % Schräglage, engster Radius bei 6 m/s, Drehung in 1 s Luft, Aufprallgrenze.
import { BikePhysics, GROUND } from '../src/bike/physics.js';
import { BIKES } from '../src/bike/bikes.js';
const DT = 1 / 120, DEG = Math.PI / 180, IDLE = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
const flat = (g = 0) => ({ ground: (x, z) => z * g, normal: (x, z, y, o) => o.set(0, 1, -g).normalize(), surface: () => GROUND.erde, edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0 });
const mk = (b, g, v) => { const P = new BikePhysics(flat(g)); P.setBike(b.st); P.reset(0, 0, 0); for (let i = 0; i < 60; i++) P.step(DT, IDLE); P.vel.set(0, -g * v, -v); return P; };
export function messen(b) {
  let P = mk(b, 0.15, 5); for (let t = 0; t < 40; t += DT) P.step(DT, IDLE);
  const roll = P.speed * 3.6;
  P = mk(b, 0, 8); const L = []; for (let t = 0; t < 1.2; t += DT) { P.step(DT, { ...IDLE, steer: 1 }); L.push(Math.abs(P.lean)); }
  const mx = Math.max(...L), lean = (L.findIndex((x) => x >= 0.9 * mx) + 1) * DT;
  P = mk(b, 0, 6); let yaw = 0, n = 0, v = 0; for (let t = 0; t < 2; t += DT) { P.step(DT, { ...IDLE, steer: 1, pedal: P.speed < 6 ? 1 : 0 }); if (t > 1.5) { yaw += Math.abs(P.yawRate); v += P.speed; n++; } }
  const rad = v / yaw;
  P = mk(b, 0, 8); P.pos.y += 40; P.grounded = false; P.step(DT, IDLE); const s0 = P.airSpin || 0; for (let t = 0; t < 1; t += DT) P.step(DT, { ...IDLE, steer: 1 });
  const spin = Math.abs((P.airSpin || 0) - s0) / DEG;
  return { roll, lean, rad, spin, hart: P.B.hard, weg: P.B.travel[0] * 1000 };
}
if (process.argv[1]?.endsWith('rad_vergleich.mjs')) for (const b of BIKES) { const m = messen(b); console.log(`${b.name.padEnd(15)} rollt ${m.roll.toFixed(1)} km/h  legt um ${m.lean.toFixed(2)} s  Radius ${m.rad.toFixed(1)} m  dreht ${m.spin.toFixed(0)}° je s  Federweg ${m.weg.toFixed(0)} mm  hart ab ${m.hart.toFixed(1)} m/s`); }

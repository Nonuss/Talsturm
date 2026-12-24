import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Recorder, RATE, regie, kamera, sicht } from '../src/game/replay.js';

const vec = (n) => ({ a: Array(n).fill(0), toArray(D, o) { this.a.forEach((v, i) => { D[o + i] = v; }); }, set(...v) { this.a = v; return this; }, normalize() { const l = Math.hypot(...this.a) || 1; this.a = this.a.map((x) => x / l); return this; } });
const teil = () => { const q = { position: vec(3), quaternion: vec(4), scale: vec(3) }; q.quaternion.set(0, 0, 0, 1); q.scale.set(1, 1, 1); return q; };
const flach = { ground: () => 0, colliders: () => {} };
/** Fahrt mit 10 m/s bergab nach -z; Sprung von t1 bis t2 */
function fahrt(sek, { cap = 18, sprung = [3, 4.2], sprungort = null } = {}) {
  const R = new Recorder(cap), q = teil(); R.setNodes([q]);
  for (let t = 0, i = 0; t <= sek; t += 1 / 60, i++) {
    const z = -10 * t - (sprungort && t > sprungort ? 200 : 0), luft = t > sprung[0] && t < sprung[1] ? 1 : 0;
    q.position.set(0, 1, z);
    R.push(1 / 60, () => ({ x: 0, y: 1, z, vx: 0, vy: 0, vz: -10, heading: 0, s: 10 * t, luft }));
  }
  return { R, q };
}

test('Aufnahme behält nur die letzten Sekunden und mischt dazwischen', () => {
  const { R, q } = fahrt(30);
  assert.ok(Math.abs(R.dauer - (18 - RATE)) < 1e-9);
  const a = R.at(2), b = R.at(2 + RATE / 2), c = R.at(2 + RATE);
  assert.ok(Math.abs((a.z + c.z) / 2 - b.z) < 1e-3);
  R.apply(2 + RATE / 2); assert.ok(Math.abs(q.position.a[2] - b.z) < 1e-2);
  assert.ok(Math.abs(R.at(R.dauer).z + 300) < 1);
});

test('Neustart wird ein Schnitt: kein Gleiten über die Karte', () => {
  const { R } = fahrt(8, { sprungort: 5 });
  const c = R.schnitt(0, R.dauer); assert.ok(c > 4.5 && c < 5.5);
  const v = R.at(c - RATE), m = R.at(c - RATE / 2); assert.ok(Math.abs(m.z - v.z) < 1e-6);
  assert.ok(regie(R, flach).some((q) => Math.abs(q.a - c) < 1e-6));
});

test('Regie: lückenlos, der Sprung bekommt eine eigene Einstellung', () => {
  const { R } = fahrt(12), P = regie(R, flach);
  assert.equal(P[0].a, 0); assert.ok(Math.abs(P[P.length - 1].b - R.dauer) < 1e-6);
  for (let i = 1; i < P.length; i++) assert.ok(Math.abs(P[i].a - P[i - 1].b) < 1e-6);
  const s = P.find((q) => q.sprung); assert.ok(s.a <= 3 && s.b >= 4.2);
  for (const q of P) assert.ok(q.b - q.a > 0.5);
});

test('Kamera bleibt über dem Boden und beim Fahrer', () => {
  const { R } = fahrt(12), P = regie(R, flach), frei = { az: 1, el: -0.3, dist: 6, fov: 46 };
  for (let t = 0; t < R.dauer; t += 0.1) for (const q of [P.find((x) => t < x.b), ...['seite', 'vorn', 'drohne', 'kreis', 'frei'].map((art) => ({ art, a: 0, b: 6, seite: 1 }))]) {
    const c = kamera(R, flach, t, q, frei), m = R.at(t);
    assert.ok(c.y >= 0.24, `${q.art} unter dem Boden`); assert.ok(Math.hypot(c.x - m.x, c.z - m.z) < 40); assert.ok(c.fov >= 14 && c.fov <= 62);
  }
});

test('Sicht: ein Stamm dazwischen verdeckt, einer daneben nicht', () => {
  const baum = (x) => ({ ground: () => 0, colliders: (z, cb) => cb({ x, z: -5, r: 0.3, type: 'baum' }) });
  const c = { x: 0, y: 1.5, z: 0 }, p = { x: 0, y: 1, z: -10 };
  assert.equal(sicht(baum(0), c, p), false); assert.equal(sicht(baum(4), c, p), true); assert.equal(sicht({ ...flach, ground: () => 3 }, c, p), false);
});

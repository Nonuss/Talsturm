// Handling nach Descenders-Prinzip: Schräglage passt zu Tempo und Boden, Lenken allein wirft nie ab,
// Tastatur lenkt am Boden weich an.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BikePhysics, GROUND } from '../src/bike/physics.js';
import { SteerRamp } from '../src/game/input.js';

const DT = 1 / 120, DEG = Math.PI / 180;
const IDLE = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
function flat(surf = GROUND.erde, grade = 0) {
  return { ground: (x, z) => z * grade, normal: (x, z, y, out) => out.set(0, 1, -grade).normalize(),
    surface: () => surf, edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0 };
}
/** fährt mit fester Lenkung; hält das Tempo mit Treten oder Bremsen */
function ride(v0, steer, secs, surf, hold = true) {
  const P = new BikePhysics(flat(surf));
  P.reset(0, 0, 0); P.vel.set(0, 0, -v0);
  for (let i = 0; i < 60; i++) P.step(DT, IDLE);
  P.vel.set(Math.sin(P.heading) * v0, P.vel.y, -Math.cos(P.heading) * v0);
  let crash = null, leanMax = 0, yaw = 0, n = 0;
  for (let t = 0; t < secs; t += DT) {
    const sp = P.speed;
    P.step(DT, { ...IDLE, steer, pedal: hold && sp < v0 ? 1 : 0, brakeR: hold && sp > v0 + 0.3 ? 0.3 : 0 });
    for (const e of P.events) if (e.type === 'crash') crash = crash || e;
    P.events.length = 0;
    if (P.crashed > 0) break;
    leanMax = Math.max(leanMax, Math.abs(P.lean));
    if (t > secs - 0.5) { yaw += Math.abs(P.yawRate); n++; }
  }
  return { crash, lean: leanMax / DEG, radius: P.speed / Math.max(1e-3, yaw / Math.max(1, n)), P };
}

test('langsam: volle Eingabe gibt enge Kurve mit wenig Schräglage, keine Steilkurve', () => {
  const r = ride(4, 1, 2.5);
  assert.equal(r.crash, null);
  assert.ok(r.lean < 26, `Schräglage ${r.lean.toFixed(0)} Grad bei 4 m/s`);
  assert.ok(r.radius < 5, `Radius ${r.radius.toFixed(1)} m bei 4 m/s`);
});

test('Schräglage wächst mit dem Tempo und bleibt unter der Haftgrenze', () => {
  const a = ride(6, 1, 2).lean, b = ride(10, 1, 2).lean, c = ride(14, 1, 2).lean;
  assert.ok(a < b && b <= c + 0.5, `${a.toFixed(0)} ${b.toFixed(0)} ${c.toFixed(0)}`);
  assert.ok(c < 40, `bei 14 m/s ${c.toFixed(0)} Grad`);
});

test('Lenken allein wirft auf keinem Boden ab', () => {
  for (const k of ['erde', 'lose', 'wurzel', 'gras', 'fels', 'holz']) {
    for (const v of [3, 5, 8, 11, 14]) {
      const r = ride(v, 1, 3, GROUND[k]);
      assert.equal(r.crash, null, `${k} bei ${v} m/s: ${r.crash?.why}`);
      const l = ride(v, -1, 3, GROUND[k]);
      assert.equal(l.crash, null, `${k} bei ${v} m/s links: ${l.crash?.why}`);
    }
  }
});

test('auf rutschigem Boden flacher als auf fester Erde', () => {
  const erde = ride(10, 1, 2, GROUND.erde).lean, wurzel = ride(10, 1, 2, GROUND.wurzel).lean;
  assert.ok(wurzel < erde - 5, `Erde ${erde.toFixed(0)}, Wurzeln ${wurzel.toFixed(0)}`);
});

test('Lenkwechsel links rechts bei Tempo ohne Sturz', () => {
  const P = new BikePhysics(flat());
  P.reset(0, 0, 0); P.vel.set(0, 0, -10);
  for (let t = 0; t < 6; t += DT) {
    P.step(DT, { ...IDLE, steer: Math.sin(t * 5) > 0 ? 1 : -1, pedal: P.speed < 10 ? 1 : 0 });
    assert.ok(!P.events.some((e) => e.type === 'crash'), P.crashWhy);
    P.events.length = 0;
  }
});

test('Tastatur: Einschlag wächst mit der Haltedauer, weich ohne Knick, in der Luft direkt', () => {
  const r = new SteerRamp();
  let v = 0;
  for (let i = 0; i < 12; i++) v = r.update(1, 1 / 60, true);   // 0,2 s antippen: sanft
  assert.ok(v > 0.2 && v < 0.5, `nach 0,2 s ${v.toFixed(2)}`);
  for (let i = 0; i < 48; i++) v = r.update(1, 1 / 60, true);   // 1 s gehalten: voll
  assert.ok(v > 0.95, `nach 1 s ${v.toFixed(2)}`);
  for (let i = 0; i < 12; i++) v = r.update(0, 1 / 60, true);
  assert.ok(v < 0.1, `0,2 s nach Loslassen ${v.toFixed(2)}`);
  assert.equal(new SteerRamp().update(-1, 1 / 60, false), -1);
  // Richtungswechsel geht über null, ohne Sprung
  const q = new SteerRamp();
  for (let i = 0; i < 60; i++) q.update(1, 1 / 60, true);
  const w = q.update(-1, 1 / 60, true);
  assert.ok(w > 0.8, `direkt nach Wechsel ${w.toFixed(2)}`);
  // weich: Änderung je Schritt ändert sich nur wenig, kein Überschwingen
  const k = new SteerRamp(); let p0 = 0, d0 = 0, worst = 0, top = 0;
  for (let i = 0; i < 200; i++) { const x = k.update(i < 120 ? 1 : 0, 1 / 120, true), d = x - p0; if (i > 0) worst = Math.max(worst, Math.abs(d - d0)); d0 = d; p0 = x; top = Math.max(top, x); }
  assert.ok(worst < 0.03 && top <= 1, `Knick ${worst.toFixed(3)}, höchster Wert ${top.toFixed(3)}`);
});

test('Antippen bei Tempo ändert die Richtung nur leicht', () => {
  const P = new BikePhysics(flat());
  P.reset(0, 0, 0); P.vel.set(0, 0, -9);
  const r = new SteerRamp(), h0 = P.heading;
  for (let t = 0; t < 1.2; t += DT) {
    const st = r.update(t < 0.1 ? 1 : 0, DT, true);
    P.step(DT, { ...IDLE, steer: st }); P.events.length = 0;
  }
  const d = Math.abs(P.heading - h0) / DEG;
  assert.ok(d < 8, `Richtung um ${d.toFixed(1)} Grad`);
});

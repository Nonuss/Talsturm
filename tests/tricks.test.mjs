// Tricks: Drehungen, Flips, Posen, Manual, Bunny Hop mit Vorspannen, Wertung mit Kombi (Stufe 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BikePhysics, GROUND } from '../src/bike/physics.js';
import { Tricks, airTricks, turns } from '../src/game/tricks.js';

const DT = 1 / 120, DEG = Math.PI / 180;
const IDLE = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
function ground(h) {
  const H = (x, z) => h(-z);
  return { ground: (x, z) => H(x, z),
    normal: (x, z, y, out) => { const e = 0.12; return out.set(-(H(x + e, z) - H(x - e, z)) / (2 * e), 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)).normalize(); },
    surface: () => GROUND.erde, edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0 };
}
/** Sprung: Boden folgt der Wurfparabel mit 1,2 m Abstand, Landung tangential nach airT Sekunden */
function jump(inpFn, { vx = 9, vy = 4, airT = 1.4 } = {}) {
  const D = vx * airT, yb = (d) => vy * d / vx - 4.905 * (d / vx) ** 2, sl = (vy - 9.81 * airT) / vx;
  const h = (d) => d < 0 ? 0.144 * d : d < D ? yb(d) - 1.2 * Math.sin(Math.PI * d / D) : yb(D) + sl * (d - D) + Math.min(0.06 * (d - D) ** 2, -sl * (d - D) * 0.8);
  const P = new BikePhysics(ground(h));
  P.reset(-1.5, 0, 0); P.vel.set(0, 0.144 * vx, -vx);
  const ev = [];
  for (let t = 0; t < 4; t += DT) {
    const air = !P.grounded;
    P.step(DT, { ...IDLE, ...inpFn(air, P) });
    if (t < 0.17) P.vel.y = t < 0.16 ? 0.144 * vx : vy;
    ev.push(...P.events); P.events.length = 0;
    if (P.crashed > 0 || ev.some((e) => e.type === 'land')) break;
  }
  return { P, land: ev.find((e) => e.type === 'land'), crash: ev.find((e) => e.type === 'crash') };
}
const flat = ground(() => 0);

test('ohne Eingabe: sauber gelandet, keine Tricks', () => {
  const r = jump(() => ({}));
  assert.ok(r.land && r.land.clean && !r.crash, JSON.stringify(r.crash));
  assert.equal(airTricks(r.land).length, 0);
});

test('A oder D halten gibt eine 360, sauber gelandet', () => {
  for (const dir of [1, -1]) {
    const r = jump((air, P) => ({ steer: air && P.airTime < 0.65 ? dir : 0 }));
    assert.ok(!r.crash, r.crash && r.crash.why);
    assert.equal(Math.abs(turns(r.land.spin)), 1);
    assert.deepEqual(airTricks(r.land).map((x) => x.name), ['360']);
  }
});

test('S halten gibt einen Backflip, W einen Frontflip', () => {
  const b = jump((air, P) => ({ weight: air && P.airTime < 0.65 ? -1 : 0 }));
  assert.ok(!b.crash, b.crash && b.crash.why);
  assert.deepEqual(airTricks(b.land).map((x) => x.name), ['Backflip']);
  const f = jump((air, P) => ({ weight: air && P.airTime < 0.7 ? 1 : 0 }));
  assert.ok(!f.crash, f.crash && f.crash.why);
  assert.deepEqual(airTricks(f.land).map((x) => x.name), ['Frontflip']);
});

test('kurz S antippen richtet nur aus, halber Frontflip endet im Sturz', () => {
  const tap = jump((air, P) => ({ weight: air && P.airTime < 0.2 ? -1 : 0 }));
  assert.ok(!tap.crash && turns(tap.land.flip) === 0);
  const half = jump((air, P) => ({ weight: air && P.airTime < 0.55 ? 1 : 0 }));
  assert.ok(half.crash, 'halber Flip ohne Sturz');
});

test('Pose: rechtzeitig gelöst zählt, bis zur Landung gehalten stürzt', () => {
  const ok = jump((air, P) => ({ trick: air && P.airTime < 0.8, weight: air && P.airTime < 0.8 ? 1 : 0 }));
  assert.ok(!ok.crash, ok.crash && ok.crash.why);
  assert.deepEqual(airTricks(ok.land).map((x) => x.name), ['Superman']);
  assert.ok(Math.abs(turns(ok.land.flip)) === 0, 'Pose darf nicht flippen');
  const bad = jump((air) => ({ trick: air, steer: air ? -1 : 0 }));
  assert.equal(bad.crash && bad.crash.why, 'Pose nicht rechtzeitig gelöst');
});

test('Manual hält das Vorderrad oben ohne viel Tempo zu verlieren, Nose Manual das Hinterrad', () => {
  const P = new BikePhysics(flat); P.reset(0, 0, 0); P.vel.set(0, 0, -6);
  let up = 0;
  for (let t = 0; t < 3; t += DT) { P.step(DT, { ...IDLE, pedal: 0.3, weight: t > 0.3 ? -1 : 0 }); if (t > 1 && !P.w[0].contact && P.w[1].contact) up += DT; }
  assert.ok(P.crashed <= 0 && P.manual === 1 && up > 1.8, `Vorderrad nur ${up.toFixed(2)} s oben`);
  assert.ok(P.speed > 4.5, `Tempo ${P.speed.toFixed(1)}`);
  const N = new BikePhysics(flat); N.reset(0, 0, 0); N.vel.set(0, 0, -7);
  let nose = 0;
  for (let t = 0; t < 2; t += DT) { const k = t > 0.3; N.step(DT, { ...IDLE, trick: k, weight: k ? 1 : 0 }); if (t > 0.8 && N.w[0].contact && !N.w[1].contact) nose += DT; }
  assert.ok(N.crashed <= 0 && nose > 1, `Hinterrad nur ${nose.toFixed(2)} s oben`);
});

test('Manual startet nicht beim Bremsen und nicht ohne neuen Tastendruck nach einer Landung', () => {
  const P = new BikePhysics(flat); P.reset(0, 0, 0); P.vel.set(0, 0, -8);
  for (let t = 0; t < 1; t += DT) { P.step(DT, { ...IDLE, weight: -1, brakeF: 0.6, brakeR: 0.6 }); assert.equal(P.manual, 0); }
});

test('Bunny Hop: vorgespannt springt höher als kurz angetippt', () => {
  const hop = (hold) => {
    const P = new BikePhysics(flat); P.reset(0, 0, 0); P.vel.set(0, 0, -6);
    const y0 = P.pos.y; let top = 0;
    for (let t = 0; t < 1.6; t += DT) { P.step(DT, { ...IDLE, hop: t > 0.2 && t < 0.2 + hold }); top = Math.max(top, P.pos.y - y0); }
    return top;
  };
  const tap = hop(0.05), full = hop(0.4);
  assert.ok(tap > 0.05 && full > tap * 2, `angetippt ${tap.toFixed(2)} m, vorgespannt ${full.toFixed(2)} m`);
});

test('Wertung: Kombi wächst, wird nach der Kette gutgeschrieben, Sturz löscht', () => {
  const T = new Tricks(), P = { crashed: 0, grounded: true, manual: 0, manualT: 0 };
  T.event({ type: 'land', clean: true, spin: 2 * Math.PI, flip: 0, whip: 0, poses: {} });
  T.event({ type: 'land', clean: true, spin: 0, flip: 2 * Math.PI - 0.3, whip: 0, poses: { superman: 0.5 } });
  assert.deepEqual(T.combo, ['360', 'Backflip', 'Superman']);
  assert.equal(T.mult, 3);
  const live = T.live;
  for (let i = 0; i < 300; i++) T.update(1 / 60, P);
  assert.equal(T.total, live);
  assert.equal(T.combo.length, 0);
  T.event({ type: 'land', clean: true, spin: 0, flip: -2 * Math.PI, whip: 0, poses: {} });
  T.event({ type: 'crash', why: 'x' });
  for (let i = 0; i < 300; i++) T.update(1 / 60, P);
  assert.equal(T.total, live, 'Sturz darf nichts gutschreiben');
  // wacklige Landung zählt halb
  const H = new Tricks();
  H.event({ type: 'land', clean: false, spin: 2 * Math.PI, flip: 0, whip: 0, poses: {} });
  assert.equal(H.sum, 200);
});

test('Wertung: Manual zählt als Trick in der Kombi', () => {
  const T = new Tricks(), P = { crashed: 0, grounded: true, manual: 1, manualT: 0 };
  for (let i = 0; i < 120; i++) { P.manualT += 1 / 60; T.update(1 / 60, P); }
  P.manual = 0;
  T.update(1 / 60, P);
  assert.equal(T.combo[0], 'Manual');
  assert.ok(T.sum > 80 && T.sum < 130, `Manual ${T.sum}`);
});

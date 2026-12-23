// Controller (v32): Abbildung der Knöpfe und Sticks, Hocke und Sprung am rechten Stick, Tricks, Zusammenspiel mit der Physik.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pad, sector, groundWeight, padKind, padHelp, POSE_DIR, BIG_DIR, LB_KEYS } from '../src/game/gamepad.js';
import { BikePhysics, GROUND, BRAKE_KEYS, POSES } from '../src/bike/physics.js';
import { SPECIALS } from '../src/game/specials.js';
import { airTricks } from '../src/game/tricks.js';

const I = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, view: 8, menu: 9, up: 12, down: 13, left: 14, right: 15 };
/** Schein-Controller: { a: 1, rt: 0.5 } und Achsen [lx, ly, rx, ry] */
const gp = (b = {}, axes = [0, 0, 0, 0], o = {}) => {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  for (const [k, v] of Object.entries(b)) buttons[I[k]] = { pressed: v > 0.5, value: v };
  return { id: 'Xbox Wireless Controller', index: 0, connected: true, mapping: 'standard', buttons, axes, ...o };
};
const F = 1 / 60;
const hold = (p, g, sec = F) => { let r; for (let t = 0; t < sec - 1e-9; t += F) r = p.poll(F, [g]); return r; };

test('Trigger treten und bremsen stufenlos', () => {
  const p = new Pad();
  hold(p, gp({ rt: 0.5 })); const h = p.ride();
  assert.ok(h.pedal > 0.4 && h.pedal < 0.6);
  hold(p, gp({ rt: 1, lt: 1 })); const v = p.ride();
  assert.equal(v.pedal, 1);
  assert.deepEqual([v.brakeF, v.brakeR], BRAKE_KEYS.both);
});

test('Linker Stick: Totzone, feine Mitte, voll am Rand; Rauschen lenkt nicht', () => {
  const p = new Pad();
  hold(p, gp({}, [0.1, -0.08, 0, 0])); assert.equal(p.ride().steer, 0); assert.equal(p.on, false, 'Rauschen übernimmt nicht');
  hold(p, gp({}, [0.5, 0, 0, 0])); const m = p.ride().steer; assert.ok(m > 0.15 && m < 0.45, `${m}`);
  hold(p, gp({}, [-1, 0, 0, 0])); assert.equal(p.ride().steer, -1);
});

test('Manual erst weit hinten, nicht beim Lenken; ganz vor ist Nose Manual', () => {
  assert.ok(groundWeight(0.55) < 0.3 && groundWeight(0.75) > 0.3);
  const p = new Pad();
  hold(p, gp({}, [0, 1, 0, 0])); assert.ok(p.ride(true).weight <= -0.9);
  hold(p, gp({}, [0.95, 0.4, 0, 0])); assert.equal(p.ride(true).weight, 0);
  hold(p, gp({}, [0, -1, 0, 0])); assert.equal(p.ride(true).trick, true); assert.equal(p.ride(false).trick, false);
});

test('Luft: Salto bleibt gerade, auch wenn der Stick leicht schief steht', () => {
  const p = new Pad();
  hold(p, gp({}, [0.3, 0.95, 0, 0]));
  const r = p.ride(false); assert.equal(r.steer, 0); assert.ok(r.weight < -0.9);
});

test('Rechter Stick: halten hockt, loslassen pumpt, hochschnippen springt, nur hoch ist ein kurzer Hüpfer', () => {
  const p = new Pad(), dn = gp({}, [0, 0, 0, 1]), up = gp({}, [0, 0, 0, -1]), mi = gp({ rt: 1 });
  hold(p, dn, 0.4); assert.equal(p.hop, true);
  hold(p, mi, 0.2); assert.equal(p.hop, false); assert.equal(p.ride().hopOnly, 'pump');
  hold(p, dn, 0.4); hold(p, mi, 0.05); hold(p, up); assert.equal(p.hop, false); assert.equal(p.ride().hopOnly, 'hop');
  hold(p, mi, 0.3); hold(p, up); assert.equal(p.hop, true); hold(p, up, 0.2); assert.equal(p.hop, false, 'oben halten springt nicht dauernd');
});

test('A aus dem Menü springt nicht, erst neu gedrückt', () => {
  const p = new Pad(), a = gp({ a: 1 });
  assert.deepEqual(p.poll(F, [a]).press, ['a']); p.swallow();
  hold(p, a, 0.2); assert.equal(p.hop, false);
  hold(p, gp({ rt: 1 })); hold(p, a); assert.equal(p.hop, true); assert.equal(p.ride().hopOnly, null);
});

test('Posen und Tricks: Richtungen, einmal je Bewegung, alle zehn Spezialtricks erreichbar', () => {
  assert.deepEqual([sector(0, -1), sector(1, 0), sector(0, 1), sector(-1, 0), sector(-0.7, -0.7), sector(0.1, 0.1)], [0, 2, 4, 6, 7, -1]);
  const p = new Pad();
  hold(p, gp({ lb: 1 }, [0, 0, 0, 1]), 0.1); assert.equal(p.ride(false).pose, 'superman'); assert.equal(p.special(), null); assert.equal(p.hop, false);
  hold(p, gp({ lb: 1 }, [0, 0, 0, 0])); assert.equal(p.ride(false).pose, null);
  hold(p, gp({ lb: 1, rb: 1 }, [0, 0, 0, 1]), 0.1); assert.equal(p.ride(false).pose, null); assert.equal(p.special(), 'Digit5'); assert.equal(p.special(), null);
  assert.equal(p.special(['y']), 'Digit8');
  const all = new Set([...POSE_DIR, ...BIG_DIR, ...Object.values(LB_KEYS)]);
  for (const s of SPECIALS) assert.ok(all.has(s.key), s.name);
  for (const k of Object.keys(POSES)) assert.ok(all.has(k), k);
});

test('Hilfe nennt jeden Trick an seiner Richtung', () => {
  const name = (k) => POSES[k] || SPECIALS.find((s) => s.key === k).name.replace(' 360', '');
  const H = padHelp(new Pad()), txt = (i) => H.find(([k]) => k.startsWith(i))[1];
  const pose = txt('LB plus rechter'), big = txt('LB und RB');
  assert.ok(pose.includes(`: hoch ${name(POSE_DIR[0])}`) && pose.includes(`schräg hoch ${name(POSE_DIR[1])}`) && pose.includes(`seitlich ${name(POSE_DIR[2])}`) && pose.includes(`schräg runter ${name(POSE_DIR[3])}`) && pose.endsWith(name(POSE_DIR[4])));
  assert.ok(big.includes(`: hoch ${name(BIG_DIR[0])}`) && big.includes(`rechts hoch ${name(BIG_DIR[1])}`) && big.includes(`links hoch ${name(BIG_DIR[7])}`) && big.includes(`seitlich ${name(BIG_DIR[2])}`) && big.includes(`schräg runter ${name(BIG_DIR[3])}`) && big.endsWith(name(BIG_DIR[4])));
  assert.ok(!H.flat().join(' ').match(/[–—]/), 'keine Gedankenstriche');
});

test('Verbinden, Trennen, Bauart, unbekannte Belegung', () => {
  const p = new Pad(), ps = gp({ a: 1 }, undefined, { id: 'DualSense Wireless Controller (Vendor: 054c)' });
  assert.equal(p.poll(F, [null, ps]).connected, true); assert.equal(p.on, true); assert.equal(p.label('a'), 'Kreuz');
  assert.equal(p.poll(F, [null]).connected, false); assert.equal(p.on, false);
  assert.equal(p.poll(F, [gp({ a: 1 }, undefined, { mapping: '' })]).odd, true); assert.equal(p.on, false);
  assert.equal(padKind('Pro Controller (Vendor: 057e)'), 'switch');
  assert.doesNotThrow(() => { p.poll(F, null); p.rumble(1, 1, 100); });
});

test('Menü: Richtung wiederholt sich beim Halten', () => {
  const p = new Pad(), d = gp({ down: 1 }); let n = 0;
  for (let t = 0; t < 1; t += F) if (p.poll(F, [d]).nav === 'down') n++;
  assert.ok(n >= 4 && n <= 7, `${n}`);
});

// ---- mit der Physik
const DT = 1 / 120, IDLE = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
const world = (h) => { const H = (x, z) => h(-z); return { ground: H,
  normal: (x, z, y, out) => { const e = 0.12; return out.set(0, 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)).normalize(); },
  surface: () => GROUND.erde, edge: () => 0, colliders: () => {}, bounds: () => ({ c: 0, u: 1e6 }), meshEnd: () => 1e6, centerX: () => 0 }; };
function hop(only) {
  const P = new BikePhysics(world(() => 0)); P.reset(0, 0, 0); P.vel.set(0, 0, -7);
  let j = null;
  for (let i = 0; i < 120; i++) { P.step(DT, { ...IDLE, hop: i > 30 && i < 80, hopOnly: only }); j ||= P.events.find((e) => e.type === 'jump'); P.events.length = 0; }
  return j;
}
test('Loslassen ohne Hochschnippen springt nicht, mit schon, Tasten wie bisher', () => {
  assert.ok(!hop('pump')); assert.ok(hop('hop')); assert.ok(hop(undefined)); assert.ok(hop(null));
});

/** Sprung über eine Wurfparabel wie in tricks.test.mjs */
function jump(fn, airT = 1.4, vx = 9, vy = 4) {
  const D = vx * airT, yb = (d) => vy * d / vx - 4.905 * (d / vx) ** 2, sl = (vy - 9.81 * airT) / vx;
  const P = new BikePhysics(world((d) => d < 0 ? 0.144 * d : d < D ? yb(d) - 1.2 * Math.sin(Math.PI * d / D) : yb(D) + sl * (d - D) + Math.min(0.06 * (d - D) ** 2, -sl * (d - D) * 0.8)));
  P.reset(-1.5, 0, 0); P.vel.set(0, 0.144 * vx, -vx);
  const ev = [];
  for (let t = 0; t < 4; t += DT) {
    P.step(DT, { ...IDLE, ...fn(!P.grounded, P) });
    if (t < 0.17) P.vel.y = t < 0.16 ? 0.144 * vx : vy;
    ev.push(...P.events); P.events.length = 0;
    if (P.crashed > 0 || ev.some((e) => e.type === 'land')) break;
  }
  return { land: ev.find((e) => e.type === 'land'), crash: ev.find((e) => e.type === 'crash') };
}
test('Whip am rechten Stick: legt quer, kommt zurück, landet', () => {
  for (const s of [1, -1]) {
    const r = jump((air, P) => ({ tweak: air && P.airTime < 0.8 ? s : 0 }));
    assert.ok(!r.crash, r.crash?.why); assert.ok(r.land.clean);
    assert.deepEqual(airTricks(r.land).map((x) => x.name), ['Whip']);
    assert.ok(r.land.whip < 60 * Math.PI / 180, 'nie über die Sturzgrenze');
  }
});
test('Pose während des Saltos: beides zählt', () => {
  const r = jump((air, P) => ({ weight: air && P.airTime < 0.65 ? -1 : 0, pose: air && P.airTime > 0.15 && P.airTime < 0.8 ? 'superman' : null }));
  assert.ok(!r.crash, r.crash?.why);
  const n = airTricks(r.land).map((x) => x.name).join(' ');
  assert.match(n, /Backflip/); assert.match(n, /Superman/);
});

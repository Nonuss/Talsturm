// Spezialtricks auf 1 bis 0 (Noah, 9.12.: coole Tricks mit Rundum-Animation wie in Gipfelsturm).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIALS, Specials, specialPose } from '../src/game/specials.js';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';
import { GameLoop } from '../src/game/loop.js';
import { TRICK } from '../src/bike/pose.js';

const TAU = Math.PI * 2;
const modT = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

test('zehn Tricks auf Digit1 bis Digit0, jeder mit Kamera, Zeitlupe, Punkten und bekannter Haltung', () => {
  assert.deepEqual(SPECIALS.map((d) => d.key), ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']);
  assert.equal(new Set(SPECIALS.map((d) => d.name)).size, 10);
  for (const d of SPECIALS) {
    assert.ok(['orbit', 'side', 'hero', 'bullet'].includes(d.cam), d.name);
    assert.ok(d.slow >= 0.35 && d.slow < 1 && d.Tmin < d.T && d.pts > 0, d.name);
    assert.ok(TRICK[d.pose], `${d.name}: Haltung ${d.pose}`);
  }
});

test('jeder Trick beginnt und endet in der Ausgangslage, dreht dazwischen sichtbar', () => {
  for (const d of SPECIALS) for (const u of [0, 1]) {
    const p = specialPose(d, u);
    assert.ok(Math.abs(Math.abs(p.q[3]) - 1) < 1e-6, `${d.name} u ${u}: Drehung ${p.q}`);
    assert.ok(modT(p.whip) < 1e-6 && modT(p.bars) < 1e-6, `${d.name} u ${u}: Tailwhip oder Barspin offen`);
    assert.ok(p.k < 0.05, `${d.name} u ${u}: Haltung ${p.k}`);
  }
  for (const d of SPECIALS) {
    const p = specialPose(d, 0.5);
    const turned = [0.25, 0.5, 0.75].some((u) => { const q = specialPose(d, u); return 2 * Math.acos(Math.min(1, Math.abs(q.q[3]))) > 0.5 || modT(q.whip) > 0.5 || modT(q.bars) > 0.5; });
    assert.ok(turned, `${d.name} dreht in der Mitte nicht`);
    assert.ok(p.k > 0.5, `${d.name}: Haltung in der Mitte nur ${p.k}`);
  }
});

/** Endlos-Welt bis zur Kante eines großen Sprungs rollen; gibt Physik und Schleife zurück */
function toLip(seed, minH = 2.6) {
  const line = new TrailLine(seed), terrain = makeTerrain(line), P = new BikePhysics(terrain);
  line.ensure(4000);
  const loop = new GameLoop(P, line, terrain);
  const f = line.features.find((q) => q.height >= minH && q.sLip > 300);
  loop.place(f.sLip - 5, true);
  return { line, terrain, P, loop, f };
}
const steerTo = (W, inp) => {
  const { loop, P, line } = W, a = line.at(loop.s + 2 + P.speed * 0.4);
  let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  inp.steer = Math.max(-1, Math.min(1, e * 4 - P.yawRate * 0.35));
};

test('Flugzeit: am Boden kein Trick, auf einem großen Sprung reicht sie für die großen Tricks', () => {
  const W = toLip(3), S = new Specials();
  assert.equal(S.start(SPECIALS[0], W.P, W.terrain), null, 'am Boden gestartet');
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  let left = 0;
  for (let i = 0; i < 600 && !left; i++) { steerTo(W, inp); W.loop.tick(inp); if (!W.P.grounded && W.P.airTime > 0.1) left = Specials.airLeft(W.P, W.terrain); }
  assert.ok(left > 1.4, `restliche Flugzeit nur ${left.toFixed(2)} s`);
});

test('Spezialtrick auf großem Sprung: sauber gelandet, gezählt, Zeitlupe kommt und geht', () => {
  for (const idx of [0, 4, 9]) {
    const W = toLip(3), S = new Specials(), d = SPECIALS[idx];
    const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
    let msg = null, land = null, minScale = 1;
    W.loop.onEvent = (e) => { if (e.type === 'land' && e.airTime > 0.3 && !land) land = e; };
    for (let i = 0; i < 120 * 6 && !land; i++) {
      steerTo(W, inp);
      if (!msg && !W.P.grounded && W.P.airTime > 0.06) msg = S.start(d, W.P, W.terrain);
      if (S.cur) inp.steer = 0;   // während des Tricks keine eigene Drehung
      W.loop.tick(inp); S.step(1 / 120, W.P); S.frame(1 / 120);
      minScale = Math.min(minScale, S.scale);
    }
    assert.equal(msg, d.name);
    assert.ok(land && land.clean, `${d.name}: Landung ${JSON.stringify(land && { clean: land.clean, impact: land.impact })}`);
    for (let i = 0; i < 6; i++) S.step(1 / 120, W.P);
    assert.equal(S.take(), d, `${d.name} nicht gezählt`);
    assert.ok(minScale < d.slow + 0.1, `${d.name}: Zeitlupe nur ${minScale.toFixed(2)}`);
    for (let i = 0; i < 240; i++) S.frame(1 / 60);
    assert.equal(S.scale, 1);
    assert.equal(S.camW, 0);
  }
});

test('zu früh gelandet heißt Sturz, zu wenig Höhe heißt Meldung', () => {
  const S = new Specials(), d = SPECIALS[9];
  const P = { grounded: false, crashed: 0, airTime: 0.2, pos: { x: 0, y: 1.5, z: 0 }, vel: { x: 0, y: 0, z: -8 } };
  const flat = { height: () => 0 };
  assert.match(S.start(d, P, flat), /Zu wenig Höhe/);
  P.pos.y = 30;
  assert.equal(S.start(d, P, flat), d.name);
  for (let i = 0; i < 30; i++) S.step(1 / 120, P);
  P.grounded = true;
  S.step(1 / 120, P);
  assert.ok(S.fail && !S.take(), 'unfertiger Trick zählt');
});

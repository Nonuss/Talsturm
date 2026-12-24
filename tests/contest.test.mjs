// Slopestyle-Wettbewerb: Noten, Wiederholung, Sturz, Auslassen, Endnote, Bestwert.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Contest, richten, contestMedal, FELD } from '../src/game/contest.js';
import { SPECIALS } from '../src/game/specials.js';
import { makeLine } from '../src/trail/make.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { SLOPESTYLE } from '../src/trail/courses/slopestyle.js';
import { arenaPlan } from '../src/trail/courses/arena.js';

const mem = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, m }; };
const LIPS = [100, 200, 300], PLAN = { id: 'probe', finish: 380 };
const los = (st) => { const c = new Contest(PLAN, LIPS, st || mem()); c.start(); for (let i = 0; i < 31; i++) c.tick(0.1, 0); return c; };
const flug = (c, lip, trick, clean = true) => { c.tick(0.1, lip + 1); if (trick) c.special(trick, SPECIALS.find((x) => x.name === trick).pts); c.event({ type: 'land', airTime: 1.4, clean, poses: {} }, lip + 15); for (let i = 0; i < 6; i++) c.tick(0.1, lip + 16 + i); };
const mittel = (n) => (n[0] + n[1] + n[2]) / 3;

test('Schwerer ist besser, wacklig und wiederholt ist schlechter', () => {
  const a = mittel(richten([{ name: 'Backflip', pts: 600 }], true)), b = mittel(richten([{ name: 'Cork 720', pts: 3400 }], true));
  assert.ok(b > a + 3 && b <= 10);
  assert.ok(mittel(richten([{ name: 'Backflip', pts: 600 }], false)) < a * 0.7);
  assert.ok(mittel(richten([{ name: 'Backflip', pts: 600 }], true, new Set(['Backflip']))) < a - 1);
  assert.ok(mittel(richten([], true)) < 2);
});

test('Sturz und Auslassen geben null, jeder Sprung zählt nur einmal', () => {
  const c = los();
  flug(c, 100, 'Cork 720');
  const n = c.cards[0].note; assert.ok(n > 8);
  flug(c, 100, 'Doppel-Backflip'); assert.equal(c.cards[0].note, n);
  c.event({ type: 'land', airTime: 1.4, clean: true, poses: {} }, 215); c.tick(0.1, 216); c.event({ type: 'crash' }, 217);   // hält nicht
  assert.equal(c.cards[1].note, 0); assert.equal(c.cards[1].text, 'Sturz');
  c.tick(0.1, 346); assert.equal(c.cards[2].text, 'Ausgelassen');
  c.tick(0.1, 381); assert.equal(c.state, 'done');
  assert.ok(Math.abs(c.result().p - n / 4 * 10) < 0.06);   // drei Sprünge, der letzte doppelt
});

test('Bestwert bleibt, Platz und Medaille passen zur Tafel, kaputter Speicher stört nicht', () => {
  const st = mem(), c = los(st);
  for (const [i, t] of ['Cork 720', 'Backflip Tailwhip', 'Doppel-Backflip'].entries()) flug(c, LIPS[i], t);
  c.tick(0.1, 381);
  const r = c.result();
  assert.ok(r.newBest && r.p > 85 && r.platz === 1 && r.medal === 'gold');
  assert.equal(new Contest(PLAN, LIPS, st).best, r.p);
  assert.equal(new Contest(PLAN, LIPS, mem({ talsturm_wettbewerb_probe: '{x' })).best, null);
  assert.equal(contestMedal(FELD[0][1]), 'silber'); assert.equal(contestMedal(10), null);
});

test('Strecke: sechs Sprünge, sechs verschiedene Spezialtricks reichen gerade für Gold', () => {
  const line = makeLine({ course: 'slopestyle' }); line.ensure(760);
  const lips = line.features.filter((f) => f.sLip).map((f) => f.sLip);
  assert.equal(lips.length, 6);
  const c = new Contest(SLOPESTYLE, lips, mem()); c.start(); for (let i = 0; i < 31; i++) c.tick(0.1, 0);
  const top = [...SPECIALS].sort((a, b) => a.pts - b.pts).slice(-6);
  lips.forEach((x, i) => flug(c, x, top[i].name));
  c.tick(0.1, 670);
  assert.ok(c.result().p > FELD[0][1] && c.result().p < 92, String(c.result().p));
});

test('Publikum steht hinter dem Absperrband und nie auf dem Trail', () => {
  const line = makeLine({ course: 'slopestyle' }), T = makeTerrain(line), A = arenaPlan(line, SLOPESTYLE, T), alle = A.groups.flatMap((g) => g.list);
  assert.ok(alle.length > 120, String(alle.length));
  for (const p of alle) assert.ok(Number.isFinite(p.y) && T.trailDist(p.x, p.z) > 1.5, `${p.x} ${p.z}`);
  assert.ok(A.stands.length === 2 && A.screen);
});

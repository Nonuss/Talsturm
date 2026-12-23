// Scirotrail v26: Gäste, andere Radfahrer, Zeitrennen und Fundstücke (ohne Browser).
import { MEDALS } from '../src/trail/medals.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLine } from '../src/trail/make.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { Riders } from '../src/trail/park/riders.js';
import { ParkRaces, parkPlan, parkBests } from '../src/game/parkraces.js';
import { Eggs, EGGS, loadFound } from '../src/trail/eggs.js';

const mem = (m = {}) => ({ getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m });
const line = makeLine({ park: 'scirotrail' }), T = makeTerrain(line);

test('Gäste: viele, am meisten an der Mittelstation, niemand auf einem Trail', () => {
  const G = T.guests(), n = (id) => G.list.filter((g) => T.plazaAt(g.x, g.z)?.name === id).length;
  assert.ok(G.list.length > 220, `${G.list.length}`);
  assert.ok(n('Mittelstation') > 60);
  for (const g of G.list) assert.ok(T.trailDist(g.x, g.z) > 2, `${g.x} ${g.z}`);
});

test('Gast umgefahren: fällt um, ist kurz kein Hindernis, steht wieder auf', () => {
  const G = T.guests(), g = G.list.find((q) => !q.sit), hits = () => { let c = 0; G.colliders(g.z, () => c++, g.x); return c; };
  const vorher = hits();
  assert.ok(vorher >= 1);
  G.knock(g.id, 3, 0);
  for (let i = 0; i < 60; i++) G.update(1 / 60);
  assert.equal(G.knocked[0].down, 1); assert.equal(hits(), vorher - 1);
  for (let i = 0; i < 300; i++) G.update(1 / 60);
  assert.equal(G.knocked.length, 0);
});

test('Radfahrer: weichen dem Spieler aus, machen die Mitte frei und fahren dabei weiter', () => {
  const R = new Riders(line, T.ground, 10), r = R.list[1], t = r.t;
  for (let i = 0; i < 60; i++) R.update(1 / 60, null);
  let sP = r.s - 55, slow = 9;
  const roll = r.roll, crank = r.crank;
  for (let i = 0; i < 60 * 14; i++) {   // Spieler kommt mit 10 m/s von hinten
    sP += 10 / 60; const p = t.at(sP);
    R.update(1 / 60, { x: p.x, z: p.z, path: t, s: sP, u: 0 });
    slow = Math.min(slow, r.v);
    if (Math.abs(sP - r.s) < 1.5) assert.ok(Math.abs(r.u) > p.width / 2 + 0.4, `u ${r.u}`);
  }
  assert.ok(sP > r.s, 'Spieler ist vorbei');
  assert.ok(slow > 1.5, `bleibt nicht stehen, ${slow}`);
  assert.ok(r.roll !== roll && r.crank > crank, 'Räder drehen, Beine treten');
  for (let i = 0; i < 60 * 12; i++) R.update(1 / 60, null);
  assert.ok(Math.abs(r.u) < 0.1, 'zurück auf der Linie');
});

test('Zeitrennen: Uhr startet am Bogen, zählt bis ins Ziel, merkt die Bestzeit', () => {
  const S = mem(), P = new ParkRaces(line, S), q = P.list[1], t = q.trail, log = [];
  P.on = (a) => log.push(a);
  for (let s = q.plan.start - 5; s < q.plan.finish + 5; s += 0.1) P.tick(0.01, t, s);
  assert.deepEqual(log, ['start', 'split', 'split', 'ziel']);
  const best = parkBests(line.trails, S).find((x) => x.id === t.id).best;
  assert.ok(Math.abs(best - (q.plan.finish - q.plan.start) * 0.1) < 0.1, `${best}`);
  assert.ok(Object.keys(S.m).every((k) => k.startsWith('talsturm_')));
});

test('Zeitrennen: anderer Trail oder Lift bricht ab, Sprung ins Ziel zählt nicht', () => {
  const P = new ParkRaces(line, mem()), q = P.list[0], log = [];
  P.on = (a) => log.push(a);
  P.tick(0.01, q.trail, q.plan.start - 1); P.tick(0.01, q.trail, q.plan.start + 0.5);
  P.tick(0.01, q.trail, q.plan.finish + 1);
  assert.deepEqual(log, ['start']);
  for (let i = 0; i < 400; i++) P.tick(0.01, line.trails[3], 200);
  assert.deepEqual(log, ['start', 'ab']);
});

test('Gold ist knapp, aber möglich: höchstens 3 Prozent über der gemessenen Bestzeit', () => {
  for (const id in MEDALS) { const M = MEDALS[id]; assert.ok(M.gold > M.bot && M.gold <= M.bot * 1.03, id); }
});

test('Jeder Trail hat Medaillen und ein Ziel vor dem Platz', () => {
  for (const t of line.trails) { const p = parkPlan(t); assert.ok(p.medals.gold < p.medals.silber && p.medals.silber < p.medals.bronze); assert.ok(p.finish < t.end && p.start < p.splits[0]); }
});

test('Fundstücke: jedes steht im Scirotrail, neben dem Trail, Fund wird gemerkt', () => {
  const S = mem(), E = new Eggs(line, T, S);
  assert.equal(E.list.length, EGGS.length);
  for (const e of E.list) { const d = T.trailDist(e.x, e.z); assert.ok(d > 1.5 && d < 14, `${e.id} ${d}`); }
  let neu = 0; E.onFound = (e, n, f) => { if (f) neu++; };
  const e = E.list[0], t = line.trails.find((q) => q.id === e.trail), p = t.at(e.s);
  E.update(e.s, p.x, p.z);
  assert.equal(neu, 1); assert.ok(loadFound(S).has(e.id));
  assert.equal(loadFound(mem({ talsturm_funde: 'kaputt{' })).size, 0);
});

test('Fundstücke im Endlos: alle paar hundert Meter, je Welt gleich', () => {
  const run = () => { const l = makeLine({ seed: 11 }), t = makeTerrain(l), E = new Eggs(l, t, mem()), L = []; E.onFound = (e) => L.push(`${e.id}${Math.round(e.s)}`); for (let s = 0; s < 4000; s += 5) { const p = l.at(s); E.update(s, p.x, p.z); } return L; };
  const a = run();
  assert.ok(a.length >= 6, `${a.length}`); assert.deepEqual(a, run());
});

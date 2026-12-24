import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Ghost, GhostRec, GEGNER, gegnerFuer, ladeGeist, merkeGeist, stand } from '../src/game/ghost.js';
import { MEDALS } from '../src/trail/medals.js';

const B = { H: 0.6, r: 0.37 }, w = [{ s: 0 }, { s: 0 }];
const fahrt = (T = 20) => {
  const R = new GhostRec(), f = (t) => ({ pos: { x: 300 + 9 * t, y: 50 - 2 * t + Math.sin(t), z: -9000 - 5 * t }, pitch: 0.2 * Math.sin(t), heading: 3 + t * 0.05, lean: 0.3 * Math.cos(t), B, w });
  for (let i = 0; i <= T * 120; i++) R.tick(i / 120, f(i / 120), 10 * i / 120);
  return { rec: R.ende(T), f };
};
test('Aufnahme spielt weich und genau ab, auch über die Drehung bei 180 Grad', () => {
  const { rec, f } = fahrt(), G = new Ghost(JSON.parse(JSON.stringify(rec)));
  for (let t = 0.3; t < 19.5; t += 0.037) {
    const o = G.at(t), P = f(t);
    assert.ok(Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < 0.35 && Math.abs(o.y - (P.pos.y - 0.95 * Math.cos(P.pitch))) < 0.05, `${t}`);
    assert.ok(Math.abs(Math.sin(o.heading - P.heading)) < 0.01 && Math.abs(o.s - 10 * t) < 0.2);
  }
  assert.equal(G.at(20.1).da, false);
});
test('Dehnung: derselbe Weg, spätere Zeit', () => {
  const { rec } = fahrt(), a = new Ghost(rec), b = new Ghost(rec, 1.1);
  assert.ok(Math.abs(a.at(5).x - b.at(5.5).x) < 0.02); assert.ok(Math.abs(b.zeitBei(100) - 11) < 0.05); assert.ok(Math.abs(a.zeitBei(100) - 10) < 0.05);
});
test('Speicher: nur zur gleichen Strecke und Bestzeit', () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, plan = { id: 'x', start: 1, finish: 200 }, { rec } = fahrt();
  assert.ok(merkeGeist(store, plan, rec)); assert.ok([...m.keys()][0].startsWith('talsturm_'));
  assert.ok(ladeGeist(store, plan, 20)); assert.equal(ladeGeist(store, plan, 19), null); assert.equal(ladeGeist(store, { ...plan, finish: 210 }, 20), null);
  m.set('talsturm_geist_x', 'kaputt'); assert.equal(ladeGeist(store, plan, 20), null);
});
test('Gegner: alle noch zu schlagenden, mit Gold bleibt Vroni', () => {
  const plan = { medals: { gold: 100, silber: 110, bronze: 120 } }, ids = (b) => gegnerFuer(plan, b).map((g) => g.id);
  assert.deepEqual(ids(null), ['gold', 'silber', 'bronze']); assert.deepEqual(ids(115), ['gold', 'silber']); assert.deepEqual(ids(99), ['gold']); assert.deepEqual(gegnerFuer({}, null), []);
});
test('Stand: Platz und Abstand', () => {
  const { rec } = fahrt(), L = [{ name: 'A', ghost: new Ghost(rec) }, { name: 'B', ghost: new Ghost(rec, 1.2) }], q = stand(L, 11, 100);
  assert.equal(q.platz, 2); assert.equal(q.vor.name, 'A'); assert.ok(Math.abs(q.vor.d - 1) < 0.1); assert.equal(q.hinter.name, 'B');
});
test('Mitgelieferte Gegner passen zu den Medaillenzeiten', { skip: !existsSync(new URL('../public/ghosts/grathang.json', import.meta.url)) }, () => {
  for (const [id, m] of Object.entries(MEDALS)) {
    const r = JSON.parse(readFileSync(new URL(`../public/ghosts/${id}.json`, import.meta.url)));
    assert.ok(Math.abs(r.t - m.bot) < 0.03, `${id} ${r.t} ${m.bot}`);
    for (const g of GEGNER) assert.ok(Math.abs(new Ghost(r, g.k).t - m[g.id]) < 0.05, id + g.id);
  }
});

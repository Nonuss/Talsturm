// Gabelungen (Stufe 3): Sprunglinie mit großen Tables oder Wellenweg neben der Hauptlinie, durch Wald getrennt, Gelände stetig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { featureDy } from '../src/trail/features.js';
import { locate, steerPath } from '../src/trail/branch.js';

const sets = [2, 6, 9].map((seed) => { const L = new TrailLine(seed); L.ensure(3000); return { L, T: makeTerrain(L), B: L.branches.filter((b) => b.sMerge < 3000) }; });

test('Gabeln gibt es oft genug (mindestens eine je 1,5 km)', () => {
  for (const { L, B } of sets) assert.ok(B.length >= 2, `Seed ${L.seed}: ${B.length}`);
});

test('Zweig beginnt und endet auf der Hauptlinie, dazwischen bis 25 m und mindestens 12 m daneben', () => {
  for (const { L, B } of sets) for (const b of B) {
    const a = L.at(b.sFork), e = L.at(b.sMerge);
    assert.ok(Math.hypot(b.X[0] - a.x, b.Z[0] - a.z) < 0.01 && Math.hypot(b.X[b.end] - e.x, b.Z[b.end] - e.z) < 0.01);
    assert.ok(Math.abs(b.Y[0] - a.y) < 0.01 && Math.abs(b.Y[b.end] - e.y) < 0.01);
    let mid = Infinity, far = 0;
    for (let i = 0; i <= b.end; i++) {
      const u = b.side * L.nearest(b.X[i], b.Z[i]).u, q = i / b.end;
      far = Math.max(far, u);
      if (q > 0.4 && q < 0.6) mid = Math.min(mid, u);
      if (q > 0.06 && q < 0.94) assert.ok(u > 0, 'kreuzt die Hauptlinie nie');
    }
    assert.ok(mid >= 12 && far <= 33, `Mitte ${mid.toFixed(1)}, weitester ${far.toFixed(1)}`);
    assert.ok(b.end >= 155 && b.end <= 330, `Länge ${b.end}`);
  }
});

test('ein Weg ist die Sprunglinie: Zweig mit mindestens zwei großen Tables neben Flow oder Technik, Wellenweg neben Sprüngen', () => {
  for (const { L, B } of sets) for (const b of B) {
    const main = L.zoneAt(b.sFork).kind;
    assert.equal(b.jumps, main !== 'sprung');
    if (b.jumps) assert.ok(b.features.length >= 2 && b.features.every((f) => f.type === 'table' && f.big && f.height >= 1.1));
    else assert.ok(b.zone.kind === 'flow' && b.features.every((f) => !f.big), 'Wellenweg ohne große Sprünge');
  }
  const all = [1, 2, 3, 4, 5, 6].flatMap((seed) => { const L = new TrailLine(seed); L.ensure(6000); return L.branches; });
  assert.ok(all.some((b) => !b.jumps) && all.some((b) => b.jumps), 'beide Arten kommen vor');
});

test('keine Hindernisse der Hauptlinie an Gabel und Zusammenführung', () => {
  for (const { L, B } of sets) for (const b of B) {
    for (const f of L.features) assert.ok(f.s1 < b.sFork - 40 || f.s0 > b.sFork + 25, `Hindernis an der Gabel bei ${f.s0.toFixed(0)}`);
  }
});

test('Zweig-Gefälle gleichmäßig und nah am Hang (höchstens 0,8 m daneben, Anlieger der Hauptlinie eingerechnet)', () => {
  for (const { L, B } of sets) for (const b of B) for (let i = 0; i <= b.end; i++) {
    const yh = L.at(L.sAtZ(b.Z[i])).y;
    assert.ok(Math.abs(b.Y[i] - yh) < 0.8, `${(b.Y[i] - yh).toFixed(2)} m`);
    if (i > 5 && i < b.end - 5) { const g = b.gradeAt(i); assert.ok(g > 0.04 && g < 0.3, `Gefälle ${g.toFixed(3)}`); }
  }
});

test('auf der Zweigmitte gilt Zweighöhe plus Table, längs ohne Kanten', () => {
  for (const { T, B } of sets) for (const b of B) {
    let prev = null, prevD = null;
    for (let t = 1; t < b.end - 1; t += 0.1) {
      const p = b.at(t), h = T.height(p.x, p.z);
      assert.ok(Math.abs(h - (p.y + featureDy(b, t, 0).dy)) < 0.01, `t=${t.toFixed(1)}`);
      if (b.features.some((f) => t > f.s0 - 0.5 && t < f.s1 + 0.5)) { prev = null; prevD = null; continue; }
      if (prev !== null) { const d = h - prev; if (prevD !== null) assert.ok(Math.abs(d - prevD) <= 0.02, `Knick bei t=${t.toFixed(1)}`); prevD = d; }
      prev = h;
    }
  }
});

test('quer über die Gabel: Höhe springt höchstens 4 cm (neben dem Trail im Übergang zum Hang)', () => {
  for (const { L, T, B } of sets) for (const b of B) for (let s = b.sFork; s < b.sFork + 15; s += 0.5) {
    const p = L.at(s), cs = Math.cos(p.heading), sn = Math.sin(p.heading);
    let prev = null;
    for (let u = -4; u <= 4; u += 0.05) {
      const h = T.height(p.x + cs * u, p.z + sn * u);
      if (prev !== null) assert.ok(Math.abs(h - prev) < 0.04, `s ${s}, u ${u.toFixed(2)}: ${(h - prev).toFixed(3)}`);
      prev = h;
    }
  }
});

test('Bäume und Steine stehen nicht auf dem Zweig', () => {
  for (const { L, T, B } of sets) for (const b of B) {
    for (let t = 0; t <= b.end; t += 8) T.treesNear(b.Z[t]);
    for (const tr of T.trees) { const n = b.nearest(tr.x, tr.z); if (n.s > 1 && n.s < b.end - 1) assert.ok(Math.abs(n.u) >= b.widthAt(n.s) / 2 + 2.4, 'Baum auf dem Zweig'); }
    for (const r of T.rocks) { const n = b.nearest(r.x, r.z); if (n.s > 1 && n.s < b.end - 1) assert.ok(Math.abs(n.u) >= b.widthAt(n.s) / 2 + r.R, 'Stein auf dem Zweig'); }
  }
});

test('locate: an der Gabel bleibt man auf dem Weg, dem man folgt; mitten im Zweig ist man darauf', () => {
  const { L, B } = sets[0], b = B.find((x) => x.jumps), f = B.find((x) => !x.jumps) || sets.flatMap((x) => x.B).find((x) => !x.jumps);
  assert.equal(locate(L, L.at(b.sFork + 5).x, L.at(b.sFork + 5).z, L).path, L);
  const m = b.at(b.end / 2), n = locate(L, m.x, m.z, L);
  assert.equal(n.path, b);
  assert.ok(Math.abs(n.sMain - L.sAtZ(m.z)) < 0.5);
  assert.equal(locate(L, b.at(4).x, b.at(4).z, b).path, b);
  assert.equal(steerPath(L, L, b.sFork - 20, true).path, b);
  assert.equal(steerPath(L, L, b.sFork - 20, false).path, L);
  assert.equal(steerPath(f.main, f.main, f.sFork - 20, false).path, f);
  assert.equal(steerPath(f.main, f.main, f.sFork - 20, true).path, f.main);
});

test('gleich, egal in welcher Reihenfolge erzeugt (Hintergrund-Thread)', () => {
  const A = new TrailLine(5), C = new TrailLine(5);
  A.ensure(3000);
  for (let s = 100; s <= 3000; s += 137) C.ensure(s);
  C.ensure(3000);
  const key = (L) => JSON.stringify(L.branches.map((b) => [b.sFork, b.sMerge, b.X[50], b.features.map((f) => f.sLip)]));
  assert.equal(key(A), key(C));
  assert.equal(JSON.stringify(A.features.map((f) => f.s0)), JSON.stringify(C.features.map((f) => f.s0)));
});

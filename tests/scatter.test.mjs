// Streuen von Bäumen, Steinen und Pflanzen: nie im Fahrbereich, deterministisch, Grafikstufe dünnt aus, Speicher begrenzt.
import { test } from 'node:test';
import { biomeAt } from '../src/trail/biome.js';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { scatter } from '../src/terrain/scatter.js';

const FULL = { trees: 1, plants: 45 };

test('nichts im Fahrbereich', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const L = new TrailLine(seed), T = makeTerrain(L);
    L.ensure(1100);
    const all = [];
    for (let s0 = 0; s0 < 1000; s0 += 64) {
      const r = scatter(T, L, s0, s0 + 64, FULL);
      for (const it of r.trees) all.push([it, 0.8]);
      for (const it of [...r.rocks, ...r.plants]) all.push([it, 0.3]);
    }
    assert.ok(all.length > 200, `Seed ${seed}: nur ${all.length} Gegenstände`);   // Mega-Linien sind breit und licht
    for (const [it, min] of all) {
      for (const k of ['x', 'z', 'y', 'rot', 'scale']) assert.ok(Number.isFinite(it[k]), `${k} nicht endlich`);
      const d = T.trailDist(it.x, it.z);
      assert.ok(d >= min, `Seed ${seed}: ${it.m} bei ${d.toFixed(2)} m am Fahrbereich`);
      const n = L.nearest(it.x, it.z);
      const f = L.features.find((f) => n.s >= f.s0 - 2 && n.s <= f.s1 + 2);
      // Felsbrocken an Kanten und Steinfeldern rahmen das Hindernis gewollt ein (v25)
      const frame = /^Rock/.test(it.m) && ['drop', 'step', 'chute', 'rocks'].includes(f?.type);
      if (f && !frame) assert.ok(d >= 2, `Seed ${seed}: ${it.m} ${d.toFixed(2)} m neben ${f.type}`);
    }
  }
});

test('gleich bei gleichem Startwert', () => {
  const a = scatter(makeTerrain(new TrailLine(7)), new TrailLine(7), 128, 192, FULL);
  const b = scatter(makeTerrain(new TrailLine(7)), new TrailLine(7), 128, 192, FULL);
  assert.deepEqual(a, b);
});

test('Sparsam streut weniger', () => {
  const L = new TrailLine(5), T = makeTerrain(L);
  let full = { t: 0, p: 0 }, low = { t: 0, p: 0 };
  for (let s0 = 0; s0 < 640; s0 += 64) {
    const a = scatter(T, L, s0, s0 + 64, FULL), b = scatter(T, L, s0, s0 + 64, { trees: 0.35, plants: 0 });
    full.t += a.trees.length; full.p += a.plants.length; low.t += b.trees.length; low.p += b.plants.length;
  }
  assert.ok(full.p > 0);
  assert.equal(low.p, 0);
  assert.ok(low.t < full.t * 0.6, `${low.t} Bäume statt weniger als ${full.t * 0.6}`);
});

test('Buchen in Flow-, Sprung- und Alm-Abschnitten, Fichten im Wald', () => {
  const count = { beech: 0, fir: 0, beechWald: 0, firWald: 0 };
  for (const seed of [11, 2, 5, 1, 3]) for (let s0 = 0, L = new TrailLine(seed), T = makeTerrain(L); s0 < 4000; s0 += 64) {
    for (const it of scatter(T, L, s0, s0 + 64, FULL).trees) {
      const sT = L.sAtZ(it.z), kind = L.zoneAt(sT).kind, beech = it.m.startsWith('Beech');
      if (kind === 'wald') beech ? count.beechWald++ : count.firWald++;
      else if (biomeAt(L, sT) !== 'sommer') continue;   // Buchenanteil nur im Sommerwald gemessen
      else if (['flow', 'sprung', 'alm'].includes(kind)) beech ? count.beech++ : count.fir++;
    }
  }
  assert.ok(count.beechWald === 0 && count.firWald > 0);
  const share = count.beech / (count.beech + count.fir);
  assert.ok(share > 0.25 && share < 0.55, `Buchenanteil ${share.toFixed(2)}`);
});

test('Speicher wächst nicht', () => {
  const L = new TrailLine(4), T = makeTerrain(L);
  for (let s = 0; s < 10000; s += 20) {
    const z = L.at(s).z;
    T.treesNear(z);
    if (s % 500 === 0) T.prune(z + 200);
  }
  assert.ok(T.trees.length < 4000, `${T.trees.length} Bäume im Speicher`);
});

test('Kronen ragen kaum in den Fahrbereich (Kamera bleibt frei)', () => {
  // Kronenradius bei Größe 1, gemessen an den Modellen
  const R = { TreeA: 3.09, TreeB: 2.75, TreeC: 3.57, BeechA: 7.94, BeechB: 6.99 };
  let n = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const L = new TrailLine(seed), T = makeTerrain(L);
    L.ensure(700);
    for (let s0 = 0; s0 < 640; s0 += 64) for (const t of scatter(T, L, s0, s0 + 64, FULL).trees) {
      const over = R[t.m] * t.scale - T.trailDist(t.x, t.z), max = t.m.startsWith('Beech') ? 2.2 : 0.4;
      assert.ok(over <= max, `Seed ${seed} ${t.m} ragt ${over.toFixed(2)} m hinein`);
      n++;
    }
  }
  assert.ok(n > 500);
});

test('Jeder Stamm nahe am Trail ist sichtbar, auch auf schwachen Stufen (keine unsichtbaren Hindernisse)', () => {
  const L = new TrailLine(1), T = makeTerrain(L);   // Seed 1 beginnt im Wald (Rotfels hat kaum Bäume)
  L.ensure(1350);
  const shown = new Set();
  for (let s0 = 0; s0 < 1280; s0 += 64) for (const t of scatter(T, L, s0, s0 + 64, { trees: 0.35, plants: 0 }).trees) shown.add(t.x + ',' + t.z);
  const zTop = L.at(0).z, zBot = L.at(1280).z;
  let near = 0;
  for (const t of T.trees) {
    if (!(t.z <= zTop && t.z > zBot) || T.trailDist(t.x, t.z) > 6) continue;
    near++;
    assert.ok(shown.has(t.x + ',' + t.z), `Stamm bei ${t.x.toFixed(1)}, ${t.z.toFixed(1)} fehlt`);
  }
  assert.ok(near > 30);
});

test('Freier Streifen: kein Stamm näher als 2,5 m am Fahrbereich, Waldrand bis 6 m licht (Noah, 8.12.)', () => {
  let near = 0, edge = 0, deep = 0, len = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const L = new TrailLine(seed), T = makeTerrain(L);
    L.ensure(1600);
    for (let s0 = 0; s0 < 1500; s0 += 64) for (const t of scatter(T, L, s0, s0 + 64, FULL).trees) {
      const d = T.trailDist(t.x, t.z);
      assert.ok(d >= 2.5, `Seed ${seed}: ${t.m} ${d.toFixed(2)} m am Fahrbereich`);
      if (d < 6) edge++; else if (d < 12) deep++;
    }
    len += 1500;
  }
  // Waldrand (2,5 bis 6 m, 3,5 m breit) deutlich lichter als der Wald dahinter (6 bis 12 m, 6 m breit)
  const rEdge = edge / 3.5, rDeep = deep / 6;
  assert.ok(rEdge < rDeep * 0.6, `Rand ${rEdge.toFixed(0)} je m Breite, dahinter ${rDeep.toFixed(0)}`);
  assert.ok(deep > 1000, `nur ${deep} Bäume dahinter`);
});

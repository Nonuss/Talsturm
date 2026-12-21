// Gelände um den Trail und Schnittstelle zur Physik.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TrailLine } from '../src/trail/line.js';
import { featureDy } from '../src/trail/features.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { GROUND } from '../src/bike/physics.js';
import { mulberry32 } from '../src/mathutil.js';
import { canyonAt } from '../src/terrain/canyon.js';

const sets = [1, 2, 3, 4, 5].map((seed) => { const L = new TrailLine(seed); L.ensure(3000); return { L, T: makeTerrain(L) }; });
const pt = (L, s, u) => { const p = L.at(s); return [p.x + Math.cos(p.heading) * u, p.z + Math.sin(p.heading) * u]; };
const grad = (T, x, z) => { const e = 0.25; return Math.hypot(T.height(x + e, z) - T.height(x - e, z), T.height(x, z + e) - T.height(x, z - e)) / (2 * e); };
const inFeature = (L, s, pad = 0) => L.features.some((f) => s >= f.s0 - pad && s <= f.s1 + pad);

test('GROUND kennt alle Bodenarten', () => {
  for (const [k, mu] of [['erde', 0.95], ['lose', 0.65], ['wurzel', 0.55], ['fels', 0.85], ['holz', 0.8], ['gras', 0.6]]) {
    assert.equal(GROUND[k].mu, mu, k);
    assert.ok(GROUND[k].name && GROUND[k].muWet > 0 && GROUND[k].crr > 0);
  }
});

test('auf der Mittellinie gilt Trailhöhe plus Hindernis', () => {
  for (const { L, T } of sets) for (let s = 3; s < 2990; s += 2.7) {
    const p = L.at(s), f = featureDy(L, s, 0), h = p.y + f.dy;
    const want = f.cut ? h - f.cut * Math.max(0, h - f.fy) : h;   // Schlucht oder Fluss unter einer Lücke
    assert.ok(Math.abs(T.height(p.x, p.z) - want) < 0.01, `s=${s}`);
  }
});

test('längs der Mittellinie keine Kanten außerhalb von Hindernissen', () => {
  for (const { L, T } of sets) {
    let prev = null, prevD = null;
    for (let s = 3; s < 2990; s += 0.1) {
      if (inFeature(L, s, 0.5)) { prev = null; continue; }
      const p = L.at(s), h = T.height(p.x, p.z);
      if (prev !== null) {
        const d = h - prev;
        if (prevD !== null) assert.ok(Math.abs(d - prevD) <= 0.02, `Knick ${(d - prevD).toFixed(3)} bei s=${s.toFixed(1)}`);
        prevD = d;
      }
      prev = h;
    }
  }
});

test('Kehren: Hang zwischen den Schenkeln höchstens 50 Grad', () => {
  const rnd = mulberry32(4);
  let n = 0;
  for (const { L, T } of sets) for (const z of L.zones) {
    if (z.kind !== 'kehren' || z.s1 > 2990) continue;
    for (let k = 0; k < 2000 / 5; k++) {
      const s = z.s0 + rnd() * z.len, u = (rnd() * 2 - 1) * 10;
      const [x, zz] = pt(L, s, u);
      if (T.trailDist(x, zz) < 0.3) continue;
      assert.ok(grad(T, x, zz) <= Math.tan((50 * Math.PI) / 180), `Steigung ${grad(T, x, zz).toFixed(2)} s=${s.toFixed(1)} u=${u.toFixed(1)}`);
      n++;
    }
  }
  assert.ok(n > 500);
});

test('neben dem Trail: höchstens 45 Grad, keine tiefen Löcher (dichtes Raster)', () => {
  for (const { L, T } of [sets[0], sets[2]]) for (let s = 10; s < 2950; s += 1.3) for (let u = -25; u <= 25; u += 0.5) {
    const [x, z] = pt(L, s, u);
    const d = T.trailDist(x, z);
    if (d <= 3 || d > 25) continue;
    // Canyonwände und Schluchten unter Lücken sind gewollt steil (Rotfels)
    // ebenso die Felsbänder an Drops, Stufen und Rinnen (v25)
    if (canyonAt(L, L.sAtZ(z)) || L.features.some((f) => (f.gap || ['drop', 'step', 'chute'].includes(f.type)) && s >= f.s0 - 2 && s <= f.s1 + 2)) continue;
    assert.ok(grad(T, x, z) <= 1, `Steigung ${grad(T, x, z).toFixed(2)} s=${s.toFixed(1)} u=${u.toFixed(1)}`);
    const h = T.height(x, z), m = (T.height(x + 2, z) + T.height(x - 2, z) + T.height(x, z + 2) + T.height(x, z - 2)) / 4;
    assert.ok(h >= m - 1.5, 'Loch');
  }
});

test('normal() liefert Einheitsvektoren nach oben', () => {
  const { L, T } = sets[0], n = new THREE.Vector3();
  for (let s = 5; s < 2990; s += 13) for (const u of [-6, 0, 6]) {
    const [x, z] = pt(L, s, u);
    T.normal(x, z, T.ground(x, z, 1e9), n);
    assert.ok(Math.abs(n.length() - 1) < 1e-6 && n.y > 0);
  }
});

test('Fahrbereich mit Umfahrung ist stetig', () => {
  for (const { L, T } of sets) for (const f of L.features) {
    if (!f.bypass) continue;
    let prev = null;
    for (let s = f.s0 - 14; s <= f.s1 + 14; s += 0.1) {
      const p = L.at(s), u = f.bypass.side * 3.5, x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
      const d = T.trailDist(x, z);
      if (prev !== null) assert.ok(Math.abs(d - prev) < 0.2, `Sprung im Fahrbereich bei s=${s.toFixed(1)}`);
      prev = d;
    }
  }
});

test('Bäume halten Abstand zu Trail und Umfahrung', () => {
  for (const { L, T } of sets) {
    T.colliders(-1500, () => {}, 0);
    for (let s = 0; s < 2900; s += 20) { const p = L.at(s); T.colliders(p.z, () => {}, p.x); }
    assert.ok(T.trees.length > 200);
    for (const t of T.trees) assert.ok(T.trailDist(t.x, t.z) >= 0.8 - 1e-6, `Baum bei ${t.x},${t.z}`);
  }
});

test('Bodenarten', () => {
  const { L, T } = sets[0];
  for (const f of L.features) {
    const s = (f.s0 + f.s1) / 2, [x, z] = pt(L, s, 0);
    const want = { roots: 'wurzel', slab: 'fels', deck: 'holz' }[f.type] || 'erde';
    // Steinfelder, Drops und Stufen zeigen je nach Stelle Erde oder Fels (v25)
    if (['rocks', 'drop', 'step', 'chute'].includes(f.type)) assert.ok([GROUND.erde, GROUND.fels].includes(T.surface(x, z)), f.type);
    else assert.equal(T.surface(x, z), GROUND[want], f.type);
  }
  const [x, z] = pt(L, 500, 12);
  assert.equal(T.surface(x, z), GROUND.gras);
});

test('Holzsteg trägt nur von oben', () => {
  for (const { L, T } of sets) {
    const f = L.features.find((g) => g.type === 'deck');
    if (!f) continue;
    const s = (f.s0 + f.s1) / 2, p = L.at(s), top = p.y + featureDy(L, s, 0).deck;
    assert.ok(Math.abs(T.ground(p.x, p.z, top + 0.5) - top) < 0.01);
    assert.ok(Math.abs(T.ground(p.x, p.z, top - 1) - T.height(p.x, p.z)) < 0.01);
    return;
  }
  assert.fail('kein Holzsteg');
});

test('Respawn nie auf einem Hindernis', () => {
  for (const { L, T } of sets) for (let s = 0; s <= 2900; s += 7) {
    const r = T.respawnAt(s), sky = L.features.find((f) => f.type === 'sky' && s >= f.s0 - 4.5 && s <= f.s1 + 4.5);
    assert.ok(r.s >= (sky ? sky.s0 - 30 : s - 80) && r.s <= s + 40, `s ${r.s} für ${s}`);   // Wellengruppen sind lang, Hochpfad: vor den Steg
    assert.ok(Math.abs(L.nearest(r.x, r.z).u) < 0.3);
    for (let q = r.s - 4; q <= r.s + 4; q += 0.25) for (const u of [-0.5, 0, 0.5]) {
      const f = featureDy(L, q, u);
      assert.ok(f.dy === 0 && f.deck === null, `Hindernis bei Respawn ${r.s}`);
    }
  }
});

test('100.000 Aufrufe ground() unter 300 ms', () => {
  const { L, T } = sets[2], rnd = mulberry32(8), pts = [];
  for (let i = 0; i < 100000; i++) pts.push(pt(L, 10 + rnd() * 2900, (rnd() * 2 - 1) * 8));
  for (let i = 0; i < 2000; i++) T.ground(pts[i][0], pts[i][1], 1e9);
  const t0 = performance.now();
  let acc = 0;
  for (const [x, z] of pts) acc += T.ground(x, z, 1e9);
  const ms = performance.now() - t0;
  assert.ok(Number.isFinite(acc));
  assert.ok(ms < 300, `${ms.toFixed(0)} ms`);
});

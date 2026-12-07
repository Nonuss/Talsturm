// Talflanken: mitwanderndes Netz links und rechts, schließt ohne Lücke an das Gelände-Stück an.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { VALLEY } from '../src/terrain/valley.js';
import { buildFlankStrip } from '../src/render/flanks.js';

const trailX = (L, z) => L.at(L.sAtZ(z)).x;

test('Flanke schließt ohne Lücke an das Gelände an', () => {
  for (const seed of [3, 9]) {
    const L = new TrailLine(seed), T = makeTerrain(L);
    const zTop = L.at(0).z;
    for (const side of [-1, 1]) {
      for (let z0 = zTop; z0 > zTop - 1500; z0 -= 256) {
        const m = buildFlankStrip(L, z0, z0 - 256, side, { flankStep: 6 });
        const P = m.positions;
        // innerste Spalte je Zeile liegt im Gelände-Stück (höchstens 170 m vom Trail)
        let rowStart = new Map();
        for (let i = 0; i < P.length; i += 3) {
          const x = P[i], y = P[i + 1], z = P[i + 2], tx = trailX(L, z), d = side * (x - tx);
          const k = z.toFixed(3);
          rowStart.set(k, Math.min(rowStart.get(k) ?? Infinity, d));
          const h = T.height(x, z);
          assert.ok(y <= h + 0.05, `Seed ${seed}: Flanke ${y.toFixed(2)} über Gelände ${h.toFixed(2)} bei d=${d.toFixed(1)}`);
          if (d >= 190) assert.ok(Math.abs(y - h) <= 0.05, `Seed ${seed}: Flanke weicht ab ${(y - h).toFixed(3)} bei d=${d.toFixed(1)}`);
          else assert.ok(y >= h - 0.55, `Seed ${seed}: Flanke zu tief ${(y - h).toFixed(3)} bei d=${d.toFixed(1)}`);
        }
        for (const d of rowStart.values()) assert.ok(d <= 170 && d >= 150, `innerste Spalte bei d=${d.toFixed(1)}`);
      }
    }
  }
});

test('Flankennetz ist endlich und zeigt nach oben', () => {
  const L = new TrailLine(3);
  for (const side of [-1, 1]) for (const far of [false, true]) {
    const m = buildFlankStrip(L, -300, -556, side, { flankStep: 8 }, far);
    for (const v of m.positions) assert.ok(Number.isFinite(v));
    for (const v of m.colors) assert.ok(Number.isFinite(v) && v >= 0 && v <= 1.5);
    const P = m.positions, I = m.index, n = P.length / 3;
    for (const k of I) assert.ok(k >= 0 && k < n);
    let up = 0;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
      const ux = P[b] - P[a], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vz = P[c + 2] - P[a + 2];
      if (uz * vx - ux * vz > 0) up++;
    }
    assert.ok(up / (I.length / 3) > 0.99, `Seite ${side}: nur ${up} von ${I.length / 3} Dreiecken oben`);
    // reicht bis an den oberen Rand des Tals
    let xMax = 0;
    for (let i = 0; i < P.length; i += 3) xMax = Math.max(xMax, side * P[i]);
    assert.ok(xMax >= VALLEY.top - 1);
  }
});

test('Flanke wird talwärts dünner', () => {
  const L = new TrailLine(3);
  const cols = (step) => {
    const m = buildFlankStrip(L, -300, -556, 1, { flankStep: step });
    const z = m.positions[2];
    let n = 0;
    for (let i = 2; i < m.positions.length; i += 3) if (m.positions[i] === z) n++;
    return { n, verts: m.positions.length / 3 };
  };
  const fine = cols(6), coarse = cols(18);
  assert.ok(coarse.n < fine.n, `Spalten ${coarse.n} statt weniger als ${fine.n}`);
  assert.ok(coarse.verts < fine.verts / 2);
});

test('Fernmodus deckt den Talboden mit ab: beide Seiten treffen sich am Trail, liegen dort unter dem Gelände', () => {
  const L = new TrailLine(9), T = makeTerrain(L);
  for (const side of [-1, 1]) {
    const m = buildFlankStrip(L, -900, -1156, side, { flankStep: 10 }, true);
    const P = m.positions;
    for (let i = 0; i < P.length; i += 3) {
      const d = side * (P[i] - trailX(L, P[i + 2]));
      assert.ok(d >= -0.01, `Spalte auf der falschen Seite d=${d}`);
      if (d < 1) { assert.ok(d < 0.01); assert.ok(P[i + 1] <= T.height(P[i], P[i + 2]) + 0.05); }
    }
  }
});

// Talform: Talsohle um die Achse x = 0 bleibt flach, links und rechts steigen Bergflanken an.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VALLEY, valleyRise, valleyBaseY } from '../src/terrain/valley.js';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';

test('Talsohle bleibt flach', () => {
  for (let i = 0; i < 1000; i++) {
    const x = -VALLEY.inner + (2 * VALLEY.inner * i) / 999, z = -i * 13.7;
    assert.equal(valleyRise(x, z), 0);
  }
});

test('Flanken steigen auf 400 bis 1200 m', () => {
  for (const side of [-1, 1]) {
    let sum = 0, max = 0, n = 0;
    for (let z = -5000; z <= 0; z += 25) { const h = valleyRise(side * VALLEY.top, z); sum += h; max = Math.max(max, h); n++; }
    assert.ok(sum / n >= 400 && sum / n <= 1200, `Mittel ${sum / n}`);
    assert.ok(max < 1500, `Maximum ${max}`);
  }
});

test('Flanken ohne Stufen', () => {
  for (let j = 0; j < 50; j++) {
    const z = -j * 97.3;
    for (const side of [-1, 1]) for (let x = VALLEY.inner; x < VALLEY.top - 4; x += 2) {
      const a = valleyRise(side * x, z), b = valleyRise(side * (x + 2), z), c = valleyRise(side * (x + 4), z);
      assert.ok(Math.abs(a - 2 * b + c) < 3, `Knick ${a - 2 * b + c} bei x ${side * x}, z ${z}`);
    }
  }
});

test('Trail liegt immer in der Talsohle', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const L = new TrailLine(seed); L.ensure(3000);
    for (let s = 0; s < 3000; s++) { const p = L.at(s); assert.ok(Math.abs(p.x) + p.width / 2 + 8 < VALLEY.inner, `Seed ${seed} s ${s} x ${p.x}`); }
  }
});

test('Trailhöhe unverändert', () => {
  const L = new TrailLine(3); L.ensure(500);
  const T = makeTerrain(L);
  for (const [x, z, h] of JSON.parse(readFileSync(new URL('./fixtures/heights-seed3.json', import.meta.url)))) assert.ok(Math.abs(T.height(x, z) - h) < 1e-9);
});

test('Gelände steigt zu den Flanken an', () => {
  const L = new TrailLine(3); L.ensure(800);
  const T = makeTerrain(L);
  for (let s = 100; s < 600; s += 50) {
    const p = L.at(s);
    for (const side of [-1, 1]) assert.ok(T.height(side * 600, p.z) > valleyBaseY(L, p.z) + 50, `s ${s} Seite ${side}`);
  }
});

test('Hanghöhe jenseits der erzeugten Linie ohne Nachladen', () => {
  const L = new TrailLine(3); L.ensure(300);
  const fin = L.fin, zEnd = L.at(L.fin - 1).z;
  const y = valleyBaseY(L, zEnd - 1000);
  assert.equal(L.fin, fin);
  assert.ok(Math.abs(y - (L.at(L.fin - 1).y - 0.13 * 1000)) < 1);
});

test('Endlos: jede Welt hat andere Talflanken, die Rennstrecke immer dieselben', async () => {
  const { hillRelief } = await import('../src/terrain/terrain.js');
  const { makeLine } = await import('../src/trail/make.js');
  const far = (L) => { L.ensure(300); const p = L.at(200); return hillRelief(L, p, 900, p.z); };
  const a = far(new TrailLine(11)), b = far(new TrailLine(4242));
  assert.ok(Math.abs(a - b) > 5, `Flanken gleich: ${a} ${b}`);
  assert.equal(makeLine({ course: 'grathang' }).valleyOff, 0);
});

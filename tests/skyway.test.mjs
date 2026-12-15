// Hochpfad über die Bäume (14.12.): Holzsteg steigt über die Kronen, steile Abfahrt, Kicker, großer Sprung, Umfahrung am Boden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { featureDy } from '../src/trail/features.js';
import { skyY, skyRise, SKY } from '../src/trail/skyway.js';

const KM = 3;
const lines = [];
for (let seed = 1; seed <= 20; seed++) { const L = new TrailLine(seed); L.ensure(KM * 1000 + 100); lines.push(L); }
const skies = lines.flatMap((L) => L.features.filter((f) => f.type === 'sky' && f.s1 < KM * 1000).map((f) => ({ L, f })));

test('Hochpfade kommen vor (rund einer je 6 km), nur in Wald und Holz, nie in Rotfels', () => {
  assert.ok(skies.length >= 8, `${skies.length} auf ${lines.length * KM} km`);
  for (const { L, f } of skies) {
    const z = L.zoneAt(f.s0);
    assert.ok((z.kind === 'holz' || z.kind === 'wald') && z.biome !== 'rotfels', `${z.kind} ${z.biome}`);
  }
});

test('die Linie läuft auf dem Hochpfad gerade', () => {
  for (const { L, f } of skies) {
    let k = 0;
    for (let s = Math.floor(f.s0 - 5); s <= f.s1; s++) k = Math.max(k, Math.abs(L.K[s] || 0));
    assert.ok(k < 0.006, `Seed ${L.seed} ${Math.round(f.s0)}: Krümmung ${k.toFixed(4)}`);
  }
});

test('Steg beginnt am Boden, steigt 7 bis 11 m über den Trail und bleibt bis zur Kante darüber', () => {
  for (const { L, f } of skies) {
    assert.ok(Math.abs(skyY(f, f.s0) - L.at(f.s0).y) < 0.01, 'Einstieg auf dem Trail');
    let top = 0, prev = skyY(f, f.s0);
    for (let s = f.s0 + 0.5; s <= f.sLip; s += 0.5) {
      const y = skyY(f, s), r = y - L.at(s).y;
      assert.ok(Math.abs(y - prev) < 0.4, 'ohne Sprung in der Höhe');
      assert.ok(r >= (s >= f.p.sk[3][0] ? SKY.hMin - 0.05 : -0.01), `Seed ${L.seed} bei ${s.toFixed(1)}: ${r.toFixed(2)} m über dem Boden`);
      top = Math.max(top, r); prev = y;
    }
    assert.ok(top >= 7 && top <= 11.2, `Höhe ${top.toFixed(1)}`);
    assert.ok(f.p.h >= 2 && f.p.h <= 3.7, `Kante ${f.p.h.toFixed(2)} m`);
  }
});

test('auf dem Steg Holz, daneben am Boden die Umfahrung', () => {
  for (const { L, f } of skies.slice(0, 5)) {
    const s = f.p.sCrest;
    const on = featureDy(L, s, 0);
    assert.equal(on.surface, 'holz');
    assert.ok(Math.abs(on.deck - skyRise(L, f, s)) < 1e-9);
    assert.equal(featureDy(L, s, f.p.wd / 2 + 0.5).deck, null, 'neben dem Steg kein Steg');
    assert.ok(f.bypass && Math.abs(f.bypass.offset) > f.p.wd / 2 + 1, 'Umfahrung neben dem Steg');
    assert.ok(f.bypass.s0 <= f.s0 && f.bypass.s1 >= f.s1);
  }
});

test('Physik steht auf dem Steg: ground liefert die Stegoberkante, darunter den Boden', () => {
  for (const { L, f } of skies.slice(0, 3)) {
    const T = makeTerrain(L), s = f.p.sCrest, p = L.at(s), top = skyY(f, s);
    assert.ok(Math.abs(T.ground(p.x, p.z, top + 0.2) - top) < 0.05, 'oben auf dem Steg');
    assert.ok(T.ground(p.x, p.z, top - 3) < top - 5, 'unter dem Steg der Boden');
  }
});

test('Bäume neben dem Steg bleiben unter seiner Höhe, keine Stämme direkt darunter', () => {
  let n = 0;
  for (const { L, f } of skies.slice(0, 4)) {
    const T = makeTerrain(L), s = f.p.sCrest;
    T.treesNear(L.at(s).z);
    for (const t of T.trees) {
      const q = L.nearest(t.x, t.z);
      if (Math.abs(q.s - s) > 15 || Math.abs(q.u) > 12) continue;
      assert.ok(Math.abs(q.u) > f.p.wd / 2 + 1, 'kein Stamm unter dem Steg');
      const deck = skyY(f, q.s);
      const crown = T.height(t.x, t.z) + t.h;
      assert.ok(crown < deck + 1.5 + Math.max(0, Math.abs(q.u) - 6) * 0.9,   // weiter weg dürfen sie höher sein
        `Krone ${crown.toFixed(1)} über Steg ${deck.toFixed(1)}`);
      n++;
    }
  }
  assert.ok(n >= 10, `nur ${n} Bäume geprüft`);
});

test('Neustart auf dem Steg setzt vor den Steg', () => {
  const { L, f } = skies[0];
  const T = makeTerrain(L), r = T.respawnAt(f.p.sCrest);
  assert.ok(r.s < f.s0, `Neustart bei ${r.s.toFixed(1)}, Steg ab ${f.s0.toFixed(1)}`);
});

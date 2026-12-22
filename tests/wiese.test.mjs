// Wiese und Baumvorrat (v27): Dichte, Ringe und Feinheitsstufen, ohne Browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RINGS, meadowDensity } from '../src/render/meadow.js';
import { DIST, treeLevel } from '../src/render/treepool.js';
import { BIOMES } from '../src/trail/biome.js';
import { FABRIC, fabricOf } from '../src/render/fabric.js';

const mean = (kind, pal, d) => { let s = 0; for (let i = 0; i < 400; i++) s += meadowDensity(kind, pal, d, 0, i * 3.7, i * 1.9)[0]; return s / 400; };

test('auf Strecke und Wasser wächst nichts, auf der Alm viel mehr als im Wald und im Sandstein', () => {
  assert.deepEqual(meadowDensity('alm', BIOMES.sommer, 0, 0, 5, 5), [0, 0]);
  assert.deepEqual(meadowDensity('alm', BIOMES.sommer, 5, 1, 5, 5), [0, 0]);
  const alm = mean('alm', BIOMES.sommer, 8), wald = mean('wald', BIOMES.sommer, 8), fels = mean('alm', BIOMES.rotfels, 8);
  assert.ok(alm > 0.7 && wald < alm * 0.6 && fels < alm * 0.4, `${alm} ${wald} ${fels}`);
  assert.equal(meadowDensity('alm', BIOMES.sommer, 0.3, 0, 5, 5)[1], 0);   // keine Blumen direkt am Rand
});

test('Ringe der Wiese schließen aneinander an und werden je Stufe leichter', () => {
  const last = (R) => R[R.length - 1].r1, tuft = (R) => R[0].dens * R[0].b;
  for (const R of Object.values(RINGS)) for (let i = 1; i < R.length; i++) assert.ok(R[i].r0 < R[i - 1].r1);
  assert.ok(last(RINGS.ultra) > last(RINGS.high) && last(RINGS.high) > last(RINGS.mid) && last(RINGS.mid) > last(RINGS.low));
  assert.ok(tuft(RINGS.ultra) > tuft(RINGS.high) && tuft(RINGS.high) > tuft(RINGS.mid) && tuft(RINGS.mid) > tuft(RINGS.low));
});

test('Bäume werden mit dem Abstand nur gröber', () => {
  for (const D of Object.values(DIST)) {
    let v = 0;
    for (let d = 0; d < 600; d += 5) { const l = treeLevel(d, D); assert.ok(l >= v); v = l; }
    assert.equal(v, 3);
  }
});

test('Stoffe: Hemden Jersey, Hosen Jeansstoff, Haut und Helm ohne', () => {
  assert.equal(fabricOf('Hemd'), FABRIC.jersey); assert.equal(fabricOf('HoseLang'), FABRIC.jeans);
  for (const n of ['Kopf', 'Arme', 'Bauhelm', 'Radhelm', 'Schuhe']) assert.equal(fabricOf(n), FABRIC.keiner);
});

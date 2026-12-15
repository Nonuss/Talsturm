// Vergleichsdaten für tests/coursejumps.test.mjs und tests/valley.test.mjs neu schreiben.
// Nur aufrufen, wenn sich der Endlos-Trail gewollt ändert: node tools/make_fixtures.mjs (Gelände dazu mit --hoehen)
import { writeFileSync } from 'node:fs';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';

const dir = new URL('../tests/fixtures/', import.meta.url);

const feats = {};
for (const seed of [1, 7, 12]) {
  const L = new TrailLine(seed);
  L.ensure(3000);
  feats[seed] = JSON.parse(JSON.stringify(L.features.map((f) => ({ type: f.type, s0: f.s0, s1: f.s1, sLip: f.sLip, sLand0: f.sLand0, sLand1: f.sLand1, vDesign: f.vDesign, height: f.height }))));
}
writeFileSync(new URL('endless-features.json', dir), JSON.stringify(feats));

// Gelände Seed 3: Punkte auf und neben dem Trail in den ersten 500 m
if (process.argv.includes('--hoehen')) {
const L = new TrailLine(3);
L.ensure(500);
const T = makeTerrain(L), pts = [];
for (let s = 0; s <= 480; s += 40) {
  const p = L.at(s);
  for (const u of [-40, -12, -3, 0, 2, 9, 30]) {
    const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
    pts.push([x, z, T.height(x, z)]);
  }
}
writeFileSync(new URL('heights-seed3.json', dir), JSON.stringify(pts));
console.log(pts.length, 'Höhenpunkte');
}
console.log('geschrieben:', Object.keys(feats).length, 'Seeds');

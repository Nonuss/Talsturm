// Trail-Bausteine (Noah, 9.12.: Terrain langweilig, viel größere Sprünge): Mega-Linie, Wellengruppen, gerade Stücke.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';

const lines = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => { const L = new TrailLine(seed); L.ensure(6000); return L; });

test('Mega-Linie: steil, fast gerade, mindestens zwei Sprünge um 3 m mit 7 m Lücke und mehr', () => {
  let zones = 0, jumps = 0;
  for (const L of lines) for (const z of L.zones.filter((q) => q.kind === 'mega' && q.s1 < 6000)) {
    zones++;
    const fs = L.features.filter((f) => f.s0 >= z.s0 && f.s1 <= z.s1);
    assert.ok(fs.length >= 2, `Seed ${L.seed} Mega bei ${z.s0}: nur ${fs.length} Sprünge`);
    for (const f of fs) {
      assert.ok(f.type === 'table' || f.type === 'double', f.type);
      assert.ok(f.height >= 2.6 && f.p.T >= 7, `Höhe ${f.height.toFixed(1)}, Lücke ${f.p.T.toFixed(1)}`);
      assert.ok(f.height <= 2.6 || f.bypass, 'großer Sprung ohne Umfahrung');
      jumps++;
    }
    assert.ok(L.gradeAt((z.s0 + z.s1) / 2) >= 0.23, 'Mega-Linie zu flach');
  }
  assert.ok(zones >= 8 && jumps >= 25, `${zones} Mega-Linien, ${jumps} Sprünge`);
});

test('Wellen kommen in Gruppen zum Pumpen (mindestens vier, höchstens 3 m Abstand)', () => {
  let groups = 0;
  for (const L of lines) {
    let run = 1;
    for (let i = 1; i < L.features.length; i++) {
      const a = L.features[i - 1], f = L.features[i];
      if (a.type === 'roller' && f.type === 'roller' && f.s0 - a.s1 <= 3) run++;
      else { if (run >= 4) groups++; run = 1; }
    }
  }
  assert.ok(groups >= 40, `nur ${groups} Wellengruppen`);
});

test('nicht nur Kurven: mindestens die Hälfte des Trails fast gerade, höchstens ein Viertel Anlieger', () => {
  let n = 0, straight = 0, berm = 0;
  for (const L of lines) for (let s = 0; s < 6000; s++) { n++; if (Math.abs(L.K[s]) < 0.01) straight++; if (L.BK[s] > 0.15) berm++; }
  assert.ok(straight / n > 0.5, `gerade ${(100 * straight / n).toFixed(0)} %`);
  assert.ok(berm / n < 0.25, `Anlieger ${(100 * berm / n).toFixed(0)} %`);
});

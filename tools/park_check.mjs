// Prüft die Trails des Scirotrail: Länge, Richtung, Gefälle, Bahn, Abstand zu anderen Trails, Hindernisse.
import { ParkLine } from '../src/trail/park/park.js';
import { PLAZAS, PARK_W } from '../src/trail/park/plan.js';
const L = new ParkLine(), DEG = 180 / Math.PI, FEAT = process.argv.includes('--feat');
const near = (x, s, pad) => Object.values(PLAZAS).some((P) => Math.hypot(x - P.x, s - P.s) < P.r + pad);
let bad = 0;
for (const t of L.trails) {
  let hMax = 0, gMin = 9, gMax = 0, xMin = 1e9, xMax = -1e9, mono = true, dMin = 1e9, dWho = '';
  for (let i = 0; i <= t.end; i++) {
    hMax = Math.max(hMax, Math.abs(t.H[i]) * DEG);
    if (i && t.Z[i] >= t.Z[i - 1]) mono = false;
    xMin = Math.min(xMin, t.X[i]); xMax = Math.max(xMax, t.X[i]);
    if (near(t.X[i], t.SM[i], 25)) continue;
    if (i >= 10 && i <= t.end - 10) { const g = (t.Y[i - 10] - t.Y[i + 10]) / 20; gMin = Math.min(gMin, g); gMax = Math.max(gMax, g); }
    if (i % 3) continue;
    for (const o of L.trails) {
      if (o === t) continue;
      const n = o.nearest(t.X[i], t.Z[i]);
      if (n.s < 0 || n.s > o.end) continue;
      const d = Math.abs(n.u);
      if (d < dMin) { dMin = d; dWho = `${o.id}@${Math.round(t.SM[i])}`; }
    }
  }
  const z0 = t.zones.map((z) => `${z.kind}:${z.s1 - z.s0}`).join(' ');
  const ok = mono && hMax < 70 && gMin > 0 && gMax < 0.39 && Math.max(-xMin, xMax) <= PARK_W + 6 && dMin > 12;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FEHL'} ${t.id.padEnd(12)} ${String(t.end).padStart(5)} m  h≤${hMax.toFixed(0)}°  Gefälle ${gMin.toFixed(2)}–${gMax.toFixed(2)}  x ${xMin.toFixed(0)}..${xMax.toFixed(0)}  Abstand ${dMin.toFixed(1)} (${dWho})${mono ? '' : ' z nicht fallend'}`);
  if (process.argv.includes('-v')) console.log('     ' + z0);
  if (FEAT) {
    const t0 = performance.now();
    t.ensure(t.end);
    const by = {};
    for (const f of t.features) by[f.type] = (by[f.type] || 0) + 1;
    console.log(`     Hindernisse ${t.features.length} in ${(performance.now() - t0).toFixed(0)} ms: ${JSON.stringify(by)}`);
  }
}
console.log(Object.values(PLAZAS).map((P) => `${P.name} s ${P.s} Höhe ${P.y.toFixed(0)}`).join(', '));
process.exit(bad ? 1 : 0);

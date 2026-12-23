// Laubbaum aus Ästen und Blattkarten: keine Kugel im Inneren, sparsam, bleibt in den alten Maßen, jeder Ast hängt am Baum.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { laubbaum, laubPlan } from '../src/render/laubbaum.js';

const RADIUS = { BeechA: 7.94, BeechB: 6.99 };   // wie in terrain/scatter.js
for (const [name, seed] of [['BeechA', 51], ['BeechB', 67]]) test(`${name}: Maße, Dreiecke, gültige Richtungen`, () => {
  for (const fern of [false, true]) {
    const { trunk, leaf } = laubbaum(name, seed, fern), P = leaf.attributes.position, N = leaf.attributes.normal, T = trunk.attributes.position;
    let r = 0, y0 = 99, y1 = 0;
    for (let i = 0; i < P.count; i++) { r = Math.max(r, Math.hypot(P.getX(i), P.getZ(i))); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); assert.ok(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-3); }
    const tri = (trunk.index.count + leaf.index.count) / 3;
    assert.ok(tri < (fern ? 700 : 3600), `${tri} Dreiecke`);
    assert.ok(r <= RADIUS[name] + 0.6 && r > RADIUS[name] * 0.75, `Kronenradius ${r.toFixed(2)}`);
    assert.ok(y0 > 2.2, `unterste Blätter ${y0.toFixed(2)} m`);
    // Holz ist überall dünn: kein Punkt des Stammnetzes liegt weiter als 0,8 m neben einer Astlinie (keine Füllkugel)
    const A = laubPlan(name, seed).aeste;
    for (let i = 0; i < T.count; i += 7) {
      let d = 99;
      for (const a of A) for (let k = 0; k < a.p.length - 1; k++) { const p = a.p[k], q = a.p[k + 1], v = q.clone().sub(p), w = p.clone().set(T.getX(i), T.getY(i), T.getZ(i)).sub(p), t = Math.max(0, Math.min(1, w.dot(v) / v.lengthSq())); d = Math.min(d, w.addScaledVector(v, -t).length()); }
      assert.ok(d < 0.8, `Punkt ${d.toFixed(2)} m neben dem Ast`);
    }
  }
});

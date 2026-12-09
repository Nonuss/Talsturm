// Trail-Linie: Mittellinie mit Abtastwerten je Meter, Gefälle, Breite, Kurvenradien, Suche des nächsten Punkts.
import { test } from 'node:test';
import { GRADE_K } from '../src/trail/biome.js';
import assert from 'node:assert/strict';
import { TrailLine, KIND_SPEC } from '../src/trail/line.js';
import { mulberry32 } from '../src/mathutil.js';

const DEG = Math.PI / 180;
const lines = [1, 2, 3, 4, 5].map((seed) => { const L = new TrailLine(seed); L.ensure(3000); return L; });
// Abstand zur nächsten Abschnittsgrenze
const edgeDist = (L, s) => { const z = L.zoneAt(s); return Math.min(s - z.s0, z.s1 - s); };

test('z streng fallend, Richtung höchstens 80 Grad, Punktabstand rund 1 m', () => {
  for (const L of lines) {
    let p = L.at(0);
    for (let s = 1; s <= 3000; s++) {
      const q = L.at(s);
      assert.ok(q.z < p.z, `z steigt bei s=${s}`);
      assert.ok(Math.abs(q.heading) <= 80 * DEG);
      const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
      assert.ok(d >= 0.9 && d <= 1.1, `Abstand ${d} bei s=${s}`);
      p = q;
    }
  }
});

test('Gefälle, Breite und Radius liegen im Band der Art', () => {
  for (const L of lines) {
    for (let s = 2; s <= 2998; s++) {
      const e = edgeDist(L, s), z = L.zoneAt(s), K = KIND_SPEC[z.kind];
      const a = L.at(s - 1), b = L.at(s + 1);
      if (e > 22) {   // Wellen gleiten über ±20 m
        const g = (a.y - b.y) / 2, gk = GRADE_K[z.biome] || 1, u = K.undul || 0;   // Nebelwald steiler, Wellen im Gefälle
        assert.ok(g >= K.grade[0] * gk * (1 - u) - 1e-6 && g <= K.grade[1] * gk * (1 + u) + 1e-6, `Gefälle ${g} ${z.kind} s=${s}`);
        assert.ok(g > 0.04, `Trail steigt nie an: ${g} s=${s}`);
      }
      if (e > 6) {
        const w = L.at(s).width;
        assert.ok(w >= K.width[0] - 1e-6 && w <= K.width[1] + 1e-6, `Breite ${w} ${z.kind}`);
      }
      if (e > 3 && s >= 3) {
        const p0 = L.at(s - 2), p1 = L.at(s), p2 = L.at(s + 2);
        const A = Math.hypot(p1.x - p0.x, p1.z - p0.z), B = Math.hypot(p2.x - p1.x, p2.z - p1.z), C = Math.hypot(p2.x - p0.x, p2.z - p0.z);
        const cross = Math.abs((p1.x - p0.x) * (p2.z - p0.z) - (p1.z - p0.z) * (p2.x - p0.x));
        const R = cross < 1e-9 ? Infinity : (A * B * C) / (2 * cross);
        assert.ok(R >= K.radius * 0.9, `Radius ${R.toFixed(1)} < ${K.radius} ${z.kind} s=${s}`);
      }
    }
  }
});

test('nearest findet Strecke und seitlichen Abstand', () => {
  const rnd = mulberry32(99);
  for (const L of lines) {
    let checked = 0;
    for (let i = 0; i < 500; i++) {
      const s = 5 + rnd() * 2990, u = (rnd() * 2 - 1) * 3;
      const p = L.at(s);
      const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
      // eindeutig? Kein anderer Trailpunkt näher als |u|
      let other = false;
      for (let t = Math.max(0, s - 80); t <= s + 80; t += 0.5) {
        if (Math.abs(t - s) < 6) continue;
        const q = L.at(t);
        if (Math.hypot(q.x - x, q.z - z) < Math.abs(u) + 0.3) { other = true; break; }
      }
      if (other) continue;
      const n = L.nearest(x, z);
      assert.ok(Math.abs(n.s - s) <= 0.5, `s ${n.s} statt ${s}`);
      assert.ok(Math.abs(n.u - u) <= 0.05, `u ${n.u} statt ${u}`);
      checked++;
    }
    assert.ok(checked > 400);
  }
});

test('sAtZ ist die Umkehrung von z(s)', () => {
  const L = lines[0];
  for (let s = 0; s < 3000; s += 37.3) assert.ok(Math.abs(L.sAtZ(L.at(s).z) - s) < 0.01);
});

test('Präfix: erst kurz, dann lang erzeugt ergibt dieselben Werte', () => {
  const A = new TrailLine(3); A.ensure(1000); A.ensure(3000);
  const B = new TrailLine(3); B.ensure(3000);
  for (let s = 0; s <= 1000; s++) assert.deepEqual(A.at(s), B.at(s));
  assert.deepEqual(A.features.filter((f) => f.s1 < 1000), B.features.filter((f) => f.s1 < 1000));
});

test('Anlieger: enge Kurven im Flow sind geneigt, höchstens 35 Grad', () => {
  let banked = 0;
  for (const L of lines) for (let s = 0; s <= 3000; s++) {
    const p = L.at(s);
    assert.ok(p.bank >= 0 && p.bank <= 35 * DEG + 1e-9);
    if (p.zone.kind === 'flow' && p.bank > 10 * DEG) banked++;
  }
  assert.ok(banked > 50, `nur ${banked} Meter Anlieger`);
});

test('sAtZ auf einer frischen Linie (noch nichts erzeugt) liefert eine Zahl', () => {
  const L = new TrailLine(9);
  const s = L.sAtZ(-900);
  assert.ok(Number.isFinite(s) && s > 900, `s = ${s}`);
  assert.ok(Math.abs(L.at(s).z + 900) < 0.01);
});

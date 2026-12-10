// Rotfels (10.12.): Sandsteintürme, Tafelblöcke und Wüstenbüsche, ganz aus Code (keine Dateien).
// Türme aus gestapelten Schichten mit Bändern in Creme, Orange und Rot, Deckstein dunkler; flach schattiert.
// Maße (Fußradius R, Höhe H) stehen in terrain/forms.js, die Kollision nutzt dieselben Werte.
import * as THREE from 'three';
import { mulberry32 } from '../mathutil.js';

import { FORM_NAMES } from '../terrain/forms.js';

const lin = (c) => c.map((v) => v ** 2.2);
const BAND = [lin([0.88, 0.7, 0.52]), lin([0.8, 0.45, 0.26]), lin([0.66, 0.3, 0.18]), lin([0.74, 0.38, 0.22])];
const CAP = lin([0.42, 0.22, 0.15]);

// Profil: [Höhe, Radius, Farbe] von unten nach oben, Farbe -1 = Deckstein. Steile Wände, kleine Absätze.
const PROFILES = {
  SpireA: [[-1, 2.0, 0], [1.5, 1.8, 1], [3.2, 1.5, 0], [4.8, 1.3, 2], [6.2, 1.05, 1], [7.0, 0.9, 0], [7.3, 1.45, -1], [8.3, 1.4, -1], [9, 0.9, -1]],
  SpireB: [[-1, 3.2, 1], [2.5, 3.0, 0], [4.5, 2.8, 2], [4.8, 2.4, 2], [8, 2.3, 1], [10.5, 2.1, 0], [10.8, 1.8, 3], [13.6, 1.7, 1], [14.6, 1.6, 2], [15, 1.1, 2]],
  SpireC: [[-1, 4.0, 0], [2, 3.9, 2], [3.4, 3.8, 1], [3.6, 3.5, 1], [6.6, 3.4, 0], [7.2, 3.3, 3], [7.5, 2.9, 3]],
  SpireD: [[-1, 2.4, 2], [1.6, 2.3, 1], [1.9, 1.9, 1], [3.6, 1.8, 0], [3.9, 1.5, 3], [4.7, 1.4, 3], [5, 0.9, 3]],
};
const ELL = { SpireA: [1, 0.9], SpireB: [1, 0.85], SpireC: [1.35, 0.8], SpireD: [1.15, 0.9] };

function spire(name, seed) {
  const [ex, ez] = ELL[name], N = 16, rnd = mulberry32(seed);
  // Grundriss mit Rippen und Rinnen, die senkrecht durchlaufen (Wasser hat sie ausgewaschen)
  const lobe = Array.from({ length: N }, (_, i) => 0.78 + rnd() * 0.36 + 0.08 * Math.sin(i * 2.4));
  const prof = [];
  PROFILES[name].forEach((q, j, A) => {
    prof.push(q);
    const n = A[j + 1];   // weiche Schicht dazwischen: leicht eingezogen
    if (n && n[0] - q[0] > 1.2 && q[2] >= 0) prof.push([(q[0] + n[0]) / 2 + (rnd() - 0.5) * 0.4, Math.min(q[1], n[1]) * (0.88 + rnd() * 0.06), q[2]]);
  });
  let ox = 0, oz = 0;
  const pos = [], col = [];
  const ring = prof.map(([y, r, c]) => {
    ox += (rnd() - 0.5) * 0.12 * r; oz += (rnd() - 0.5) * 0.12 * r;   // leichtes Ausbauchen und Neigen
    const pts = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, k = r * lobe[i] * (0.95 + rnd() * 0.1);
      pts.push([Math.cos(a) * k * ex + ox, y + (rnd() - 0.5) * 0.12, Math.sin(a) * k * ez + oz]);
    }
    return { pts, c: c < 0 ? CAP : BAND[c] };
  });
  const tri = (a, b, d, c) => { for (const p of [a, b, d]) { pos.push(...p); col.push(...c); } };
  for (let j = 0; j < ring.length - 1; j++) {
    const A = ring[j].pts, B = ring[j + 1].pts, c = ring[j].c;
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N, sh = 0.9 + rnd() * 0.18, cc = c.map((v) => v * sh);
      tri(A[i], B[i], A[i2], cc); tri(A[i2], B[i], B[i2], cc);
    }
  }
  const T = ring[ring.length - 1], top = T.pts.reduce((s, p) => [s[0] + p[0] / N, s[1] + p[1] / N, s[2] + p[2] / N], [0, 0, 0]);
  top[1] += 0.12;
  for (let i = 0; i < N; i++) tri(T.pts[i], top, T.pts[(i + 1) % N], T.c);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Wüstenbusch: niedrige Kuppel aus wenigen Kugeln, Salbeigrün bis Oliv. */
function shrub(seed) {
  const rnd = mulberry32(seed), parts = [];
  for (let k = 0; k < 5; k++) {
    const r = 0.28 + rnd() * 0.22, a = rnd() * Math.PI * 2, d = k ? 0.25 + rnd() * 0.25 : 0;
    const s = new THREE.IcosahedronGeometry(r, 0).toNonIndexed();
    s.scale(1, 0.7, 1).translate(Math.cos(a) * d, r * 0.55, Math.sin(a) * d);
    const c = lin(k % 2 ? [0.5, 0.52, 0.34] : [0.42, 0.45, 0.3]), n = s.attributes.position.count, cs = [];
    for (let i = 0; i < n; i++) { const h = 0.85 + rnd() * 0.3; cs.push(c[0] * h, c[1] * h, c[2] * h); }
    s.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    s.deleteAttribute('uv');
    parts.push(s);
  }
  const pos = [], col = [];
  for (const p of parts) { pos.push(...p.attributes.position.array); col.push(...p.attributes.color.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Alle Formen als Modelle (Name zu Geometrie), passend zu forest.js. */
export function rockForms() {
  const out = {};
  FORM_NAMES.forEach((n, i) => { out[n] = spire(n, 101 + i * 17); });
  out.Shrub = shrub(7);
  return out;
}

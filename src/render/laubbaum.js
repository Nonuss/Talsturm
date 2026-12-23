// Laubbaum (v30): Stamm mit Leittrieb, geschwungene Hauptäste, die sich teilen, und an jedem Astende ein lockeres Büschel aus
// Blattkarten. Keine Füllkugel im Inneren: dort sitzen einzelne dunkler getönte Karten, dazwischen sieht man Äste und Himmel.
// Gilt für alle Grafikstufen; nah rund 1.500, fern rund 300 Dreiecke. Maße wie bisher (Abstände und Kollision bleiben).
import * as THREE from 'three';
import { Builder, V, tube, card, rng, DIMS, BARK } from './florakit.js';

const FULL = [0, 0, 1, 1];

/** Aufbau eines Baums ohne Netz: Äste als Punktfolgen mit Radien, Büschel mit Mitte und Halbmesser. */
export function laubPlan(name, seed) {
  const [H, R] = DIMS[name], r = rng(seed), K = H / 16, c = V(0, H * 0.62, 0), ry = H * 0.37, aeste = [], bueschel = [];
  const top = V((r() - 0.5) * 1.2, H * 0.84, (r() - 0.5) * 1.2), knick = V((r() - 0.5) * 0.7, H * 0.42, (r() - 0.5) * 0.7);
  aeste.push({ p: [V(0, -0.35, 0), V(0, 0.5, 0), knick, top], r: [0.5 * K, 0.34 * K, 0.22 * K, 0.04], seg: 9 });
  const ast = (von, bis, r0, r1, seg, heben) => { const m = von.clone().lerp(bis, 0.5); m.y += heben; aeste.push({ p: [von, m, bis], r: [r0, (r0 + r1) / 2, r1], seg }); return m; };
  const n = 9;
  for (let i = 0; i < n; i++) {
    const h = i / (n - 1), a = i * 2.39996 + r() * 0.5, y0 = H * (0.27 + 0.43 * h), an = y0 < knick.y ? V(0, 0.5, 0).lerp(knick, (y0 - 0.5) / (knick.y - 0.5)) : knick.clone().lerp(top, (y0 - knick.y) / (top.y - knick.y));
    // Ziel auf der Kronenhülle: unten weit ausladend, oben steil
    const yq = -0.45 + 1.15 * h + (r() - 0.5) * 0.15, rr = Math.sqrt(Math.max(0.12, 1 - yq * yq)) * (0.62 + 0.12 * r());
    const gabel = V(Math.cos(a) * rr * R * 0.62, c.y + ry * (yq - 0.16), Math.sin(a) * rr * R * 0.62);
    ast(an, gabel, 0.15 * K * (1.15 - 0.6 * h), 0.075 * K, 6, 0.35);
    const k = i < n - 2 ? 3 : 2;
    for (let j = 0; j < k; j++) {
      const b = a + (j - (k - 1) / 2) * (0.72 + 0.2 * r()), q = Math.min(1, rr * 1.18) * R * (0.78 + 0.08 * r());
      const end = V(Math.cos(b) * q, c.y + ry * Math.min(0.8, yq + 0.05 + (j % 2 ? 0.22 : -0.02) + 0.1 * r()), Math.sin(b) * q);
      ast(gabel, end, 0.06 * K, 0.025, 4, 0.2);
      bueschel.push({ c: end, r: R * (0.27 + 0.05 * r()) });
    }
    bueschel.push({ c: gabel.clone().lerp(an, 0.12).add(V(0, 0.5, 0)), r: R * 0.27, innen: true });
  }
  bueschel.push({ c: V(top.x, H * 0.88, top.z), r: R * 0.3 }, { c: V(top.x * 0.8 + 1, H * 0.76, top.z * 0.8 - 0.8), r: R * 0.32 });
  return { H, R, c, ry, aeste, bueschel };
}

/** Netze: { trunk, leaf }. fern: wenige große Karten, Äste nur grob. */
export function laubbaum(name, seed, fern = false) {
  const P = laubPlan(name, seed), { R, c, ry } = P, r = rng(seed * 7 + 5), T = new Builder(), L = new Builder(true);
  P.aeste.forEach((A, i) => {
    if (fern && A.seg < 6) return;
    for (let k = 0; k < A.p.length - 1; k++) tube(T, A.p[k], A.p[k + 1], A.r[k], A.r[k + 1], fern ? (i ? 3 : 5) : A.seg, BARK);
  });
  for (const B of P.bueschel) {
    const n = fern ? (B.innen ? 1 : 2) : B.innen ? 7 : 11;
    for (let i = 0; i < n; i++) {
      let x, y, z;
      do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
      const m = fern ? 0.35 : 1, p = V(B.c.x + x * B.r * m, B.c.y + y * B.r * 0.72 * m, B.c.z + z * B.r * m);
      const aus = p.clone().sub(c).divide(V(R, ry, R)), tief = Math.min(1, aus.length()), hoch = Math.max(0, Math.min(1, aus.y * 0.5 + 0.5));
      // Karte liegt eher flach nach außen wie Laub, das Licht sucht
      const d = V(r() - 0.5, (r() - 0.6) * 0.8, r() - 0.5).addScaledVector(V(aus.x, 0, aus.z), 0.55).normalize();
      const side = new THREE.Vector3().crossVectors(d, V((r() - 0.5) * 1.6, 1, (r() - 0.5) * 1.6)).normalize();
      const sz = fern ? R * (0.62 + 0.14 * r()) : (1.75 + 0.95 * r()) * R / 7.2;
      const rand = Math.hypot(p.x, p.z), max = R * 1.08 - sz * 0.5; if (rand > max) { p.x *= max / rand; p.z *= max / rand; }   // bleibt im alten Kronenmaß
      // innen und unten dunkler (Schatten der eigenen Krone), dazu leichte Farbunterschiede je Karte
      const sh = (0.34 + 0.42 * tief ** 1.4 + 0.26 * hoch) * (0.9 + 0.2 * r()), w = r() - 0.5;
      L.cardCol = [sh * (1 + 0.14 * w), sh, sh * (0.9 - 0.12 * w)];
      const mitte = B.c.clone().lerp(c, 0.45); mitte.y -= B.r * 0.7;   // Licht wie auf einem Büschel in einer Krone
      card(L, p.addScaledVector(d, -sz * 0.5), d, side, sz, sz, FULL, mitte, r() < 0.5);
    }
  }
  return { trunk: T.geo(true), leaf: L.geo() };
}

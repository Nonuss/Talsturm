// Scirotrail Stufe 4: Pumptrack und Übungslinie auf dem Talplatz. Höhen als Zuschlag auf den ebenen Platz (m),
// dazu ein Gewicht „Erde“ für Boden und Farbe. Ohne THREE, läuft im Spiel, im Netz-Thread und in Node.
import { smoothstep } from '../../mathutil.js';

// Pumptrack: zwei Geraden (s = sA und sB) von x0 bis x1, an den Enden Steilkurven mit Radius (sB - sA) / 2
export const PUMP = { x0: 13, x1: 23, sA: 3465, sB: 3473, w: 1.1, base: 0.3, roll: 0.35, bank: 0.55 };
// Übungslinie talwärts bei x: zwei kleine Tables (Absprung, Plateau, Landung in m; Höhe h)
export const LANE = { x: -12, s0: 3457, s1: 3493, w: 1.2, tables: [{ s: 3464, up: 2.5, top: 2, down: 3, h: 0.45 }, { s: 3475, up: 3, top: 2, down: 3.5, h: 0.7 }] };
// Felder für den feinen Netzbau und die Karte
export const SKILL_BOXES = [
  { id: 'pump', name: 'Pumptrack', x0: 4.5, x1: 31.5, s0: 3460.5, s1: 3477.5 },
  { id: 'lane', name: 'Übungslinie', x0: -16.5, x1: -7.5, s0: 3456, s1: 3494 },
];

const OUT = { h: 0, on: 0 };
/** Abfall neben der Bahn: Kantenhöhe he, Abstand v über die Kante hinaus; Böschung um 30 Grad. */
const fall = (he, v, out) => {
  const sh = 0.6 + he * 1.6;
  if (v >= sh) return OUT;
  out.h = he * (1 - smoothstep(0, sh, v)); out.on = 1 - smoothstep(sh - 0.2, sh, v);
  return out;
};

function pump(x, s, out) {
  const P = PUMP, R = (P.sB - P.sA) / 2, sc = P.sA + R;
  let u, k, l = 0, straight = x >= P.x0 && x <= P.x1;
  if (straight) {
    u = s < sc ? P.sA - s : s - P.sB;   // nach außen positiv
    const e = Math.min(x - P.x0, P.x1 - x);
    k = 0.5 * (1 - smoothstep(0, 2, e));
    l = x - P.x0;
  } else {
    const cx = x < P.x0 ? P.x0 : P.x1;
    u = Math.hypot(x - cx, s - sc) - R;
    k = 0.5 + 0.5 * smoothstep(0, 2, Math.abs(x - cx));
  }
  // Wellen auf den Geraden: zwei Rollen mit 3 m Abstand
  const roll = straight && l > 2 && l < 8 ? P.roll * Math.sin(Math.PI * (l - 2) / 3) ** 2 : 0;
  const top = (uu) => P.base + roll * (1 - 2 * k) + k * (0.2 + P.bank * (uu + P.w));
  if (Math.abs(u) <= P.w) { out.h = top(u); out.on = 1; return out; }
  return fall(top(Math.sign(u) * P.w), Math.abs(u) - P.w, out);
}

function lane(x, s, out) {
  const L = LANE, u = Math.abs(x - L.x);
  if (s < L.s0 || s > L.s1) return OUT;
  let h = 0;
  for (const t of L.tables) {
    const a = t.s, b = a + t.up, c = b + t.top, d = c + t.down;
    if (s < a || s > d) continue;
    h = s < b ? t.h * ((s - a) / t.up) ** 2 : s < c ? t.h : t.h * (1 - smoothstep(0, 1, (s - c) / t.down));
  }
  // Enden der Linie laufen weich aus
  const end = Math.min(smoothstep(L.s0, L.s0 + 2, s), 1 - smoothstep(L.s1 - 2, L.s1, s));
  if (u <= L.w) { out.h = h; out.on = end; return out; }
  const r = fall(h, u - L.w, out);
  if (r === OUT) return OUT;
  r.on *= end;
  return r;
}

const tmp = { h: 0, on: 0 };
/** Zuschlag auf die Platzhöhe und Erde-Gewicht an x, s (s talwärts). */
export function skillAt(x, s) {
  if (s < 3455 || s > 3495 || x < -17 || x > 32) return OUT;
  if (x > 4) return pump(x, s, tmp);
  return lane(x, s, tmp);
}

/** Gewicht 1 im Feld (0,5 m innen), 0 ab 1 m außerhalb: dort liegt das feine Netz, das grobe Gelände sinkt etwas ab. */
export function skillBoxK(x, s) {
  let k = 0;
  for (const B of SKILL_BOXES) {
    const d = Math.max(B.x0 - x, x - B.x1, B.s0 - s, s - B.s1);
    if (d < 1) k = Math.max(k, 1 - smoothstep(-0.5, 1, d));
  }
  return k;
}

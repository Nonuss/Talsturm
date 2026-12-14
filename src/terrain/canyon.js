// Canyons in Rotfels (Noah, 10.12.): Manche Abschnitte führen in eine Schlucht. Die Wände wachsen über rund 50 m
// aus dem Boden, stehen 3,5 bis 7,5 m neben dem Fahrbereich, sind 22 bis 52 m hoch und haben einen Absatz auf halber
// Höhe; oben liegt eine Hochfläche, die nach rund 100 m wieder in den Hang übergeht (vor den Talflanken).
// Reine Rechnung, gleich in Node, im Spiel und im Hintergrund-Thread.
import { smoothstep, vnoise, mulberry32 } from '../mathutil.js';

const KINDS = new Set(['flow', 'sprung', 'mega', 'drop', 'platten', 'alm']);
const RAMP = 50;   // Ein- und Ausfahrt (m)

/** Canyon des Abschnitts an Strecke s der Hauptlinie oder null (je Abschnitt einmal bestimmt). */
function spec(line, s) {
  if (!line.zones || !line.zones.length || !line.zones[0].biome) return null;   // Rennstrecke: keine
  const z = line.zoneAt(s);
  const cache = line._canyon || (line._canyon = new Map());
  if (cache.has(z.i)) return cache.get(z.i);
  line.ensure(z.s1 + 1);   // Krümmung des ganzen Abschnitts liegt vor
  let c = null;
  const r = mulberry32(line.seed * 7717 + z.i * 3571 + 13);
  const pick = r(), H = 22 + r() * 30, c0 = 3.5 + r() * 2.5;
  if (z.biome === 'rotfels' && KINDS.has(z.kind) && z.s1 - z.s0 >= 150 && pick < 0.62) {
    let k = 0;
    for (let q = Math.floor(z.s0); q < z.s1; q++) k = Math.max(k, Math.abs(line.K[q] || 0));
    // engere Kurven: breitere Sohle, damit die Kamera hinter dem Fahrer frei bleibt
    if (k < 1 / 12) c = { s0: z.s0 + 10, s1: z.s1 - 10, H, c0: c0 + (k > 1 / 20 ? 1.5 : 0), seed: z.i };
  }
  cache.set(z.i, c);
  return c;
}

/** Stärke 0 bis 1 des Canyons an Strecke s (weich ein- und ausgeblendet) samt Maßen, oder null. */
export function canyonAt(line, s) {
  const c = spec(line, s);
  if (!c) return null;
  const k = smoothstep(c.s0, c.s0 + RAMP, s) * (1 - smoothstep(c.s1 - RAMP, c.s1, s));
  return k > 0 ? { k, ...c } : null;
}

/** Zusätzliche Höhe der Canyonwand an x, z, out Meter neben dem Fahrbereich; dx = Abstand quer zum Trailpunkt
 *  gleicher Höhe z (für das Auslaufen der Hochfläche, gleich in Gelände-Stücken und Flanken). */
export function canyonRise(line, s, out, dx, x, z) {
  if (out <= 0) return 0;
  const C = canyonAt(line, s);
  if (!C) return 0;
  // Buchten und Vorsprünge entlang der Wand, aus dem Ort gerechnet (stetig über alle Wege)
  const bay = C.c0 + 2.5 * (vnoise(x / 22 + C.seed * 3.1, z / 22) - 0.35);
  const d = out - bay;
  if (d <= 0) return 0;
  const rim = 0.82 + 0.36 * vnoise(x / 60 - C.seed * 1.7, z / 60);
  // Steilwand, Absatz, zweite Steilwand; die Hochfläche läuft vor den Talflanken (ab 160 m) aus
  const t = 0.5 * smoothstep(0, 3.2, d) + 0.5 * smoothstep(6, 10 + C.H * 0.06, d);
  return C.H * C.k * rim * t * (1 - smoothstep(75, 125, Math.abs(dx)));
}

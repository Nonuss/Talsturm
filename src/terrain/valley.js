// Talform (Entwurf 7.4): Der Trail läuft in einem breiten Tal um die Achse x = 0. Bis VALLEY.inner bleibt die Sohle,
// wie sie ist; danach steigen links und rechts Bergflanken auf 400 bis 1.200 m an (bei VALLEY.top).
// Relief nur in Falllinie der Flanke gestreckt (Gipfelsturm-Erkenntnis): Rippen und Rinnen laufen quer zum Tal.
import { clamp, smoothstep, vnoise, fbm } from '../mathutil.js';

export const VALLEY = { inner: 140, foot: 260, top: 2200 };
const GRADE = 0.13;   // mittleres Gefälle jenseits der erzeugten Linie

/** Höhe über dem Hang (m) an x, z; 0 in der Talsohle. off verschiebt das Relief entlang des Tals (je Welt anders). */
export function valleyRise(x, z, off = 0, inner = VALLEY.inner) {
  z += off;
  const ax = Math.abs(x);
  if (ax <= inner) return 0;
  const side = x < 0 ? -1 : 1;
  const H = 450 + 700 * clamp((fbm(z / 1800 + side * 37, side * 11) - 0.25) / 0.5, 0, 1);
  const t = (ax - inner) / (VALLEY.top - inner);
  const macro = H * Math.pow(t, 1.4);
  const rib = 1 - Math.abs(2 * vnoise(z / 90 + side * 5, ax / 600) - 1);
  return smoothstep(inner, inner + VALLEY.foot - VALLEY.inner, ax) * (macro + 0.12 * H * t * rib * smoothstep(40, 200, macro));
}

/** Hanghöhe an z (gleich der Trailhöhe); jenseits der erzeugten Linie mit mittlerem Gefälle fortgesetzt, ohne nachzuladen. */
export function valleyBaseY(line, z) {
  const f = line.fin;
  if (z >= line.Z[f]) return line.at(line.sAtZ(z)).y;
  return line.Y[f] + GRADE * (z - line.Z[f]);
}

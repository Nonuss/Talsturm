// Felsen an Kanten und Steinfeldern (Noah, 19.12.: Downhill braucht Drops und Steine, die wie echter Fels aussehen).
// An Drops und Stufen liegen Brocken beidseits an der Stirn des Felsbands (Oberkante etwa auf Höhe der Kante),
// an Steinfeldern große Brocken am Rand. Nie auf dem Fahrbereich oder der Umfahrung; Kollision wie andere Steine.
import { clamp } from '../mathutil.js';

const WIDE = [1, 4, 5, 0];   // breite, flache Modelle zuerst (RockB, RockE, RockF, RockA)

/** Vorschläge für Felsen an Hindernissen, deren Kante (oder Mitte) in [a, b) liegt.
 *  Gibt { x, z, v, sc } zurück; prüfen und setzen muss das Gelände (Abstand zum Fahrbereich, Wände, Häuser). */
export function featureRocks(path, a, b, rnd, height, ROCK_R, ROCK_TOP) {
  const out = [];
  path.ensure(b + 5);
  for (const f of path.features) {
    const e = f.sLip ?? f.sTop ?? (f.s0 + f.s1) / 2;
    if (e < a || e >= b) continue;
    const ledge = (f.type === 'drop' || f.type === 'step') && f.height >= 0.4, garden = f.type === 'rocks' && f.height >= 0.15;
    if (!ledge && !garden) continue;
    const n = ledge ? 2 + Math.round(f.height * 1.5) : 2 + Math.floor(rnd() * 2);
    for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
      const v = WIDE[Math.floor(rnd() * WIDE.length)], s = ledge ? e + 0.2 + rnd() * 0.6 : f.s0 + rnd() * (f.s1 - f.s0);
      const p = path.at(s), w = p.width / 2;
      let sc = ledge ? 0.6 + rnd() * 0.5 : 0.45 + rnd() * 0.6;
      let d = w + ROCK_R[v] * sc + 0.25 + (ledge ? k * 1.8 * sc + rnd() * 1.5 : rnd() * 1.5);
      const B = f.bypass;
      if (B && B.side === side) d = Math.max(d, B.offset + B.width / 2 + ROCK_R[v] * sc + 0.6);   // hinter der Umfahrung
      let x = p.x + Math.cos(p.heading) * side * d, z = p.z + Math.sin(p.heading) * side * d;
      if (ledge) {   // Oberkante auf Höhe der Kante, Brocken steckt im Hang; danach mit neuer Größe neben den Trail
        const top = path.at(e).y + (f.p.A || 0), y = height(x, z), sc0 = sc;
        sc = clamp((top - y + 0.25) / (ROCK_TOP[v] * 0.9), 0.4, 3.2);
        d += ROCK_R[v] * (sc - sc0);
        x = p.x + Math.cos(p.heading) * side * d; z = p.z + Math.sin(p.heading) * side * d;
      }
      out.push({ x, z, v, sc, R: ROCK_R[v] * sc, ledge });
    }
  }
  return out;
}

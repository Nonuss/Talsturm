// Haltepunkte an den Lift-Stationen: hier steht man nach der Liftfahrt und nach dem Sprung über die Trailkarte.
// Oben und in der Mitte neben der Station mit Blick zum ersten Trail, im Tal vor dem Einstieg mit Blick den Berg hinauf.
import { STATIONS } from './lifts.js';

/** Reihenfolge wie auf der Karte von oben nach unten (Tasten 1 bis 5). */
export const STOPS = [['gondelGipfel', 'Gipfel'], ['gondelMittel', 'Mittelstation'], ['sesselLichtung', 'Waldlichtung'], ['gondelTal', 'Talstation'], ['sesselTal', 'Sessellift']]
  .map(([id, name]) => ({ id, name, x: STATIONS[id].x, z: STATIONS[id].z }));

/** { x, z, heading, trail, s } für eine Station. */
export function stopAt(line, id) {
  const S = STATIONS[id], trail = line.trails.find((t) => t.from === S.plaza);
  if (!trail) {   // Tal: kein Trail beginnt hier, man will hinauf
    const x = S.x, z = S.z + S.l + 5, ziel = line.trails.filter((t) => t.to === S.plaza).map((t) => ({ t, n: t.nearest(x, z) })).sort((a, b) => Math.abs(a.n.u) - Math.abs(b.n.u))[0];
    return { x, z, heading: Math.PI, trail: ziel.t, s: ziel.n.s };
  }
  // von der Station zum Einstieg des ersten Trails hin, so weit draußen, dass auch die Verfolgerkamera nicht im Gebäude steht
  const e = trail.at(trail.stripA + 4), dl = Math.hypot(e.x - S.x, e.z - S.z) || 1, dx = (e.x - S.x) / dl, dz = (e.z - S.z) / dl;
  const reach = Math.min(Math.max(S.w, S.l) + 8, dl - 8), x = S.x + dx * reach, z = S.z + dz * reach;
  return { x, z, heading: Math.atan2(e.x - x, -(e.z - z)), trail, s: trail.nearest(x, z).s };
}

// Linie aus einer Beschreibung bauen (auch im Hintergrund-Thread): { seed } Endlos-Trail, { course } feste Rennstrecke,
// { park } Bikepark.
import { TrailLine } from './line.js';
import { CourseLine } from './course.js';
import { GRATHANG } from './courses/grathang.js';
import { SLOPESTYLE } from './courses/slopestyle.js';
import { ParkLine } from './park/park.js';

export const COURSES = { grathang: GRATHANG, slopestyle: SLOPESTYLE };

export function makeLine(desc) {
  if (desc.park) return new ParkLine();   // Bikepark Scirotrail
  if (desc.course) {
    const plan = COURSES[desc.course];
    if (!plan) throw new Error(`Strecke ${desc.course} unbekannt`);
    return new CourseLine(plan);
  }
  return new TrailLine(desc.seed);
}

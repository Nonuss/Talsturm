// Linie aus einer Beschreibung bauen (auch im Hintergrund-Thread): { seed } Endlos-Trail, { course } feste Rennstrecke.
import { TrailLine } from './line.js';
import { CourseLine } from './course.js';
import { GRATHANG } from './courses/grathang.js';

export const COURSES = { grathang: GRATHANG };

export function makeLine(desc) {
  if (desc.course) {
    const plan = COURSES[desc.course];
    if (!plan) throw new Error(`Strecke ${desc.course} unbekannt`);
    return new CourseLine(plan);
  }
  return new TrailLine(desc.seed);
}

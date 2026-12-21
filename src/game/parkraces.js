// Zeitrennen im Scirotrail (v26): jeder Trail ist ein Rennen. Die Uhr startet fliegend beim Durchfahren des Startbogens und
// stoppt im Zielbogen vor dem nächsten Platz. Trail verlassen, Lift oder Neustart am Gipfel brechen ab. Ohne DOM und THREE.
import { Race } from './race.js';
import { PARK_MEDALS } from '../trail/park/medals.js';

const TWICE = { wiesenflow1: 'Wiesenflow oben', wiesenflow2: 'Wiesenflow unten', wurzelwerk1: 'Wurzelwerk oben', wurzelwerk2: 'Wurzelwerk unten', downhill1: 'Downhill oben', downhill2: 'Downhill unten' };

/** Rennplan je Trail: Start hinter der Einfahrt, Ziel vor dem Platz, zwei Zwischenzeiten. */
export function parkPlan(t) {
  const start = Math.round((t.stripA ?? 0) + 15), finish = Math.round((t.stripB ?? t.end) - 14), L = finish - start;
  return { id: `park_${t.id}`, trail: t.id, name: TWICE[t.id] || t.name, diff: t.diff, start, finish, splits: [Math.round(start + L / 3), Math.round(start + L * 2 / 3)], medals: PARK_MEDALS[t.id] };
}

export class ParkRaces {
  constructor(line, store) {
    this.store = store;
    this.list = line.trails.map((t) => ({ trail: t, plan: parkPlan(t) }));
    for (const q of this.list) q.race = new Race(q.plan, store);
    this.cur = null; this.last = { path: null, s: 0 }; this.out = 0;
    this.on = null;   // (art, eintrag, daten): 'start' | 'split' | 'ziel' | 'ab'
  }
  get running() { return this.cur ? this.cur.race : null; }
  /** Ein Schritt: path und s des Fahrers, live: fährt selbst (nicht im Lift). */
  tick(dt, path, s, live = true) {
    const L = this.last, same = path === L.path;
    if (this.cur) {
      const R = this.cur.race, n = R.splits.length;
      if (!live || (path !== this.cur.trail && (this.out += dt) > 2.5)) { this.abort(); }
      else {
        if (path === this.cur.trail) this.out = 0;
        // ohne eigene Strecke läuft nur die Uhr weiter
        R.tick(dt, path === this.cur.trail && (!same || Math.abs(s - L.s) < 3) ? s : this.cur.plan.start);
        if (R.splits.length > n) this.on?.('split', this.cur, { i: n, ...R.splits[n] });
        if (R.state === 'done') { const c = this.cur; this.cur = null; this.on?.('ziel', c, R.result()); }
      }
    }
    if (live && same) {
      const q = this.list.find((x) => x.trail === path);
      if (q && L.s < q.plan.start && s >= q.plan.start && s - L.s < 3) {
        if (this.cur) this.cur.race.stop();
        this.cur = q; this.out = 0;
        q.race.start(); q.race.state = 'run'; q.race.cd = 0;
        this.on?.('start', q);
      }
    }
    L.path = path; L.s = s;
  }
  abort() { if (!this.cur) return; const c = this.cur; c.race.stop(); this.cur = null; this.out = 0; this.on?.('ab', c); }
}

/** Bestzeiten fürs Menü, auch ohne gebauten Berg: aus dem Speicher. */
export function parkBests(trails, store) {
  return trails.map((t) => { const r = new Race({ id: `park_${t.id}`, splits: [] }, store); return { id: t.id, name: TWICE[t.id] || t.name, diff: t.diff, best: r.best, medals: PARK_MEDALS[t.id] }; });
}

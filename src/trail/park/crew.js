// Scirotrail Stufe 4: Arbeiter im Bikepark. Jeder geht immer denselben Weg hin und zurück und arbeitet an den Enden
// (rechen, schaufeln, bedienen, schauen). Wer hineinfährt, stürzt, und der Arbeiter fällt um, bleibt kurz liegen
// und steht wieder auf. Ohne THREE: Lage und Zustand für Physik (Hindernis „person“) und Darstellung (render/crew.js).
import { STATIONS } from './lifts.js';
import { HOUSES, toWorld, aisle } from './places.js';
import { PUMP, LANE } from './skillpark.js';

const WALK = 1.15;            // Gehtempo m/s
const R = 0.32, TOP = 1.8;    // Kollision: Radius, Höhe
const FALL = 0.55, LIE = 3.2, UP = 1.1;   // Umfallen, Liegen, Aufstehen in s

const house = (id) => HOUSES.find((H) => H.id === id);
const st = (id, dx, dz) => ({ x: STATIONS[id].x + dx, z: STATIONS[id].z + dz });
const front = (id, lx, a) => toWorld(house(id), lx, a);
const way = (id) => aisle(house(id));

/** Wege der Arbeiter: kind = Kleidung (bau: Warnweste, lift: Jacke des Parks, kellner), act = Arbeit an den Enden. */
function plan(line) {
  const W = [];
  const add = (kind, act, a, b, stay, t0) => W.push({ kind, act, a, b, stay, t0 });
  // Gipfel: Liftwart neben der Bergstation, Kellner vor der Gipfelhütte
  add('lift', 'schauen', st('gondelGipfel', 7, -6), st('gondelGipfel', 7, 5), 5, 0);
  add('kellner', 'bedienen', ...way('gipfelhuette'), 4, 3);
  // Mittelstation: Liftwart, Kellner am Bergrestaurant
  add('lift', 'schauen', st('gondelMittel', 7, -6), st('gondelMittel', 7, 6), 6, 2);
  add('kellner', 'bedienen', ...way('bergrestaurant'), 4, 1);
  // Waldlichtung: Trailbauer an der Werkzeughütte
  add('bau', 'schaufeln', front('werkzeug', 0, 5.3), front('werkzeug', -3.5, 8), 6, 0);
  // Tal: Liftwart am Sessellift, Kellner, ein Arbeiter quer über den Platz, einer recht am Pumptrack
  add('lift', 'schauen', st('sesselTal', 6, -4), st('sesselTal', 6, 4), 5, 4);
  add('kellner', 'bedienen', ...way('talrestaurant'), 4, 2);
  add('bau', 'schauen', { x: 6, z: -3480 }, { x: -6, z: -3466 }, 3, 5);
  add('bau', 'rechen', { x: (PUMP.x0 + PUMP.x1) / 2 - 2, z: -(PUMP.sA + PUMP.sB) / 2 }, { x: (PUMP.x0 + PUMP.x1) / 2 + 2, z: -(PUMP.sA + PUMP.sB) / 2 }, 7, 0);
  add('bau', 'rechen', { x: LANE.x + 3.4, z: -(LANE.s0 + 4) }, { x: LANE.x + 3.4, z: -(LANE.s0 + 14) }, 6, 3);
  // Am Trail: Trailbauer neben der Fahrbahn auf grünem, rotem und schwarzem Trail (Schulter, weit genug für den Bot)
  for (const [id, s, side, act] of [['wiesenflow1', 260, 1, 'rechen'], ['wurzelwerk1', 180, -1, 'schaufeln'], ['downhill1', 420, 1, 'schauen'], ['kuhweide', 520, -1, 'rechen']]) {
    const t = line.trails.find((q) => q.id === id);
    if (!t) continue;
    t.ensure(s + 60);
    // freie Stelle ohne Hindernis oder Umfahrung in der Nähe
    let q = s;
    while (q < t.end - 40 && t.features.some((f) => q + 14 >= f.s0 - 10 && q - 14 <= (f.bypass ? Math.max(f.s1, f.bypass.s1) : f.s1) + 10)) q += 5;
    const at = (qq) => { const p = t.at(qq), u = side * (p.width / 2 + 1.35); return { x: p.x + Math.cos(p.heading) * u, z: p.z + Math.sin(p.heading) * u }; };
    add('bau', act, at(q - 5), at(q + 5), 6, 1);
  }
  return W;
}

export class Crew {
  /** height(x, z): Bodenhöhe. */
  constructor(line, height) {
    this.height = height;
    this.list = plan(line).map((w, i) => {
      const len = Math.hypot(w.b.x - w.a.x, w.b.z - w.a.z);
      return { ...w, id: i, len, T: 2 * (len / WALK + w.stay), clock: w.t0, x: w.a.x, z: w.a.z, y: 0, heading: 0, moving: false, gait: 0, work: 0, down: 0, fall: -1, fx: 0, fz: 1 };
    });
    this.update(0);
  }

  /** Zeit weiter: liegende Arbeiter bleiben stehen, die anderen gehen ihren Weg. */
  update(dt) {
    for (const w of this.list) {
      if (w.fall >= 0) {
        w.fall += dt;
        const t = w.fall;
        w.down = t < FALL ? (t / FALL) ** 2 : t < FALL + LIE ? 1 : t < FALL + LIE + UP ? 1 - (t - FALL - LIE) / UP : 0;
        if (t >= FALL + LIE + UP) { w.fall = -1; w.down = 0; }
        continue;
      }
      w.clock += dt;
      // hin (gehen, arbeiten am Ende b), zurück (gehen, arbeiten am Ende a)
      const go = w.len / WALK, c = ((w.clock % w.T) + w.T) % w.T;
      let f, back = false;
      if (c < go) f = c / go;
      else if (c < go + w.stay) { f = 1; w.work = c - go; }
      else if (c < 2 * go + w.stay) { f = 1 - (c - go - w.stay) / go; back = true; }
      else { f = 0; w.work = c - 2 * go - w.stay; }
      w.moving = f > 0 && f < 1;
      w.x = w.a.x + (w.b.x - w.a.x) * f; w.z = w.a.z + (w.b.z - w.a.z) * f;
      if (w.moving) {
        const dx = (w.b.x - w.a.x) * (back ? -1 : 1), dz = (w.b.z - w.a.z) * (back ? -1 : 1);
        w.heading = Math.atan2(dx, dz);   // wie rotation.y: Blick nach (sin, cos)
        w.gait = (w.clock * WALK) / 0.75;   // Schritte (je Schritt rund 0,75 m)
      }
      w.y = this.height(w.x, w.z);
    }
  }

  /** Hindernisse für die Physik: stehende oder gehende Arbeiter. */
  colliders(z, cb, x) {
    for (const w of this.list) if (w.fall < 0 && Math.abs(w.z - z) < 3 && Math.abs(w.x - x) < 3) cb({ x: w.x, z: w.z, r: R, type: 'person', id: w.id, top: w.y + TOP });
  }

  /** Angefahren: fällt in Fahrtrichtung (vx, vz) um. */
  knock(id, vx, vz) {
    const w = this.list[id];
    if (!w || w.fall >= 0) return;
    const l = Math.hypot(vx, vz) || 1;
    w.fall = 0; w.fx = vx / l; w.fz = vz / l; w.moving = false;
  }

  /** Nächster Arbeiter an x, z (für Ereignisse ohne Kennung). */
  nearest(x, z) {
    let best = null, d = 1e9;
    for (const w of this.list) { const e = Math.hypot(w.x - x, w.z - z); if (e < d) { d = e; best = w; } }
    return best;
  }
}

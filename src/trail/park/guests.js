// Gäste im Scirotrail (v26): volle Terrassen, Grüppchen auf den Plätzen, Wartende an den Liften und Zuschauer an großen
// Sprüngen und Drops. Feste Lage (gleicher Zufall bei jedem Start), nie auf einem Trail. Ohne THREE: Lage, Hindernis und Umfallen.
import { mulberry32 } from '../../mathutil.js';
import { HOUSES, toWorld, terrace } from './places.js';
import { DORF } from '../../terrain/forms.js';
import { STATIONS } from './lifts.js';

const FALL = 0.55, LIE = 3, UP = 1, R = 0.3;
export const GUEST_ID = 1000;   // Kennung der Hindernisse: ab hier Gäste, darunter Arbeiter

/** terrain: height, trailDist, plazaAt. Rückgabe: Gruppen { x, z, list: [{ x, y, z, rot, kind, pose, seed, bike }] }. */
export function planGuests(line, terrain) {
  const rnd = mulberry32(line.seed * 77 + 2612), groups = [];
  let seed = 1;
  const person = (x, z, rot, kind, pose, more) => ({ x, z, y: terrain.height(x, z), rot, kind, pose, seed: seed++, scale: kind === 'kind' ? 0.68 + rnd() * 0.12 : 0.95 + rnd() * 0.1, ...more });
  const group = (list) => { if (list.length) groups.push({ x: list.reduce((s, g) => s + g.x, 0) / list.length, z: list.reduce((s, g) => s + g.z, 0) / list.length, list }); };
  const kinds = ['gast', 'gast', 'biker', 'wanderer', 'biker', 'gast'];
  const any = () => kinds[Math.floor(rnd() * kinds.length)];
  const free = (x, z, d = 2.2) => terrain.trailDist(x, z) > d;

  // Terrassen: je Tisch bis zu sechs Plätze, das Bergrestaurant ist am vollsten
  for (const H of HOUSES) {
    if (!H.tables) continue;
    const full = H.id === 'bergrestaurant' ? 0.86 : 0.62;
    for (const T of terrace(H)) {
      const list = [];
      for (const side of [-1, 1]) for (const lx of [-0.72, 0, 0.72]) {
        if (rnd() > full) continue;
        const p = toWorld(H, T.lx + lx + (rnd() - 0.5) * 0.12, T.lz + side * 0.66);
        list.push(person(p.x, p.z, H.rot + (side > 0 ? Math.PI : 0), rnd() < 0.1 ? 'kind' : any(), ['sitzen', 'trinken', 'reden', 'reden'][Math.floor(rnd() * 4)], { sit: true }));
      }
      for (const g of list) if (g.kind === 'kind') g.scale = 0.82;   // Hände noch auf Tischhöhe
      group(list);
    }
    // Stehend neben der Terrasse: am Radständer und mit Glas vor der Hütte
    const D = DORF[H.m], z1 = D.z1;
    for (const [lx, lz] of [[-D.hx - 2.4, z1 + 1], [-D.hx - 2.6, z1 + 5.2], [D.hx + 3.6, z1 + 4.4], [0, z1 + 9.6], [5.5, z1 + 9.8]]) circle(toWorld(H, lx, lz), 2 + Math.floor(rnd() * 3), H.id === 'bergrestaurant' ? 0.5 : 0.3);
  }

  /** Kreis aus n Menschen, die miteinander reden; mit Anteil bikes haben sie ihr Rad dabei. */
  function circle(c, n, bikes) {
    const list = [], a0 = rnd() * 6.28, r = 0.62 + n * 0.12;
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * 6.28 + (rnd() - 0.5) * 0.4, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, b = rnd() < bikes;
      if (!free(x, z) || !terrain.plazaAt(x, z)) continue;
      list.push(person(x, z, a + Math.PI + (b ? 0.5 : 0), b ? 'biker' : any(), b ? 'neben' : ['stehen', 'huefte', 'glas', 'zeigen', 'stehen'][Math.floor(rnd() * 5)], { bike: b ? 'neben' : false }));
    }
    group(list);
  }

  // Lifte: eine kurze Schlange mit Rädern neben der Einfahrt (nicht im Weg des Einstiegs)
  for (const [id, side] of [['gondelTal', -1], ['gondelMittel', 1], ['sesselTal', -1]]) {
    const S = STATIONS[id], list = [];
    for (let i = 0; i < 5; i++) {
      const x = S.x + side * (S.w + 1.6 + (rnd() - 0.5) * 0.5), z = S.z - S.l + 2 + i * 2.1;
      if (free(x, z)) list.push(person(x, z, (rnd() - 0.5) * 0.5 + (side > 0 ? 0 : Math.PI), 'biker', 'neben', { bike: 'neben' }));
    }
    group(list);
  }

  // Plätze: Grüppchen, am Gipfel wird fotografiert. Einstiege der Trails und die Mitte bleiben frei.
  for (const [id, n, foto] of [['gipfel', 5, 3], ['mittel', 5, 0], ['lichtung', 3, 1], ['tal', 7, 0]]) {
    const P = line.plazas[id], ps = P.s ?? -P.z;
    for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
      const a = rnd() * 6.28, d = P.r * (0.5 + 0.42 * rnd()), c = { x: P.x + Math.sin(a) * d, z: -ps + Math.cos(a) * d };
      if (!free(c.x, c.z, 4.5) || blocked(c.x, c.z)) continue;
      if (k < foto) group([person(c.x, c.z, a, 'wanderer', 'foto'), person(c.x + Math.cos(a) * 0.9, c.z - Math.sin(a) * 0.9, a, 'wanderer', 'zeigen')]);
      else circle(c, 2 + Math.floor(rnd() * 3), 0.55);
      k++;
    }
  }
  function blocked(x, z) {
    for (const S of Object.values(STATIONS)) if (Math.abs(x - S.x) < S.w + 2.5 && Math.abs(z - S.z) < S.l + 2.5) return true;
    if (-z > 3452 && (x > 1 || x < -5)) return true;   // Pumptrack und Übungslinie im Tal
    return HOUSES.some((H) => { const D = DORF[H.m], c = Math.cos(H.rot), s = Math.sin(H.rot), dx = x - H.x, dz = z + H.s, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < D.hx + 2.5 && lz > D.z0 - 2 && lz < D.z1 + (H.tables ? 11 : 3); });
  }

  // Zuschauer an den größten Sprüngen und Drops: 2 bis 4 m neben dem Fahrbereich, Blick zum Hindernis
  for (const t of line.trails) {
    t.ensure(t.end);
    const big = t.features.filter((f) => f.sLip !== undefined && (f.big || f.type === 'drop' || f.type === 'double' || f.type === 'stepdown')).sort((a, b) => (b.p?.h ?? b.p?.H ?? 1) - (a.p?.h ?? a.p?.H ?? 1));
    let n = 0, last = [];
    for (const f of big) {
      if (n >= 3) break;
      if (last.some((s) => Math.abs(s - f.sLip) < 220)) continue;
      const side = rnd() < 0.5 ? -1 : 1, list = [], m = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < m; i++) {
        const s = f.sLip + 3 + i * 1.1, p = t.at(s), u = side * (p.width / 2 + 3.1 + rnd() * 1.2 + (f.bypass ? 4 : 0));
        const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u, q = t.at(f.sLip - 6);
        if (terrain.trailDist(x, z) < 2.4 || Math.abs(terrain.height(x, z) - p.y) > 4) continue;
        list.push(person(x, z, Math.atan2(q.x - x, q.z - z), rnd() < 0.7 ? 'biker' : 'gast', ['jubeln', 'foto', 'huefte', 'jubeln'][Math.floor(rnd() * 4)]));
      }
      if (list.length > 1) { group(list); last.push(f.sLip); n++; }
    }
  }
  return groups;
}

export class Guests {
  constructor(line, terrain) {
    this.groups = planGuests(line, terrain);
    this.list = this.groups.flatMap((g) => g.list);
    this.list.forEach((g, i) => { g.id = i; });
    this.knocked = [];   // { id, t, fx, fz, down }
  }
  colliders(z, cb, x) {
    for (const g of this.list) if (Math.abs(g.z - z) < 2.5 && Math.abs(g.x - x) < 2.5 && !g.sit && !this.knocked.some((k) => k.id === g.id)) cb({ x: g.x, z: g.z, r: R, type: 'person', id: GUEST_ID + g.id, top: g.y + 1.75, wer: 'einen Gast' });
  }
  knock(id, vx, vz) {
    if (this.knocked.length >= 4 || this.knocked.some((k) => k.id === id)) return;
    const l = Math.hypot(vx, vz) || 1;
    this.knocked.push({ id, t: 0, fx: vx / l, fz: vz / l, down: 0 });
  }
  update(dt) {
    for (const k of this.knocked) { k.t += dt; const t = k.t; k.down = t < FALL ? (t / FALL) ** 2 : t < FALL + LIE ? 1 : Math.max(0, 1 - (t - FALL - LIE) / UP); }
    this.knocked = this.knocked.filter((k) => k.t < FALL + LIE + UP);
  }
}

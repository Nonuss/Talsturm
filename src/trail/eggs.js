// Fundstücke (Easter Eggs, v26): kleine Szenen rund ums Rad neben den Trails. Im Scirotrail steht jedes an einem festen
// Platz, im Endlos kommt rund alle 400 m ein zufälliges. Wer nah vorbeifährt, hat es gefunden (gemerkt im Browser).
// Ohne THREE: Lage, Hindernis und Sammlung. Aussehen in render/eggs.js.
import { mulberry32 } from '../mathutil.js';

/** id, Name, Radius des Platzes (m), low: niedrig, r: Hindernis (0 = keins), top: Höhe des Hindernisses. */
export const EGGS = [
  ['baumrad', 'Rad im Baum', 0.9, 0.35, 5], ['hochrad', 'Hochrad auf dem Fels', 1.3, 1.1, 1.6], ['zwerg', 'Gartenzwerg auf Tour', 0.8, 0.45, 1],
  ['schlauch', 'Schlauchfriedhof', 1.8, 0.6, 1], ['kuh', 'Kuh mit Helm', 1.5, 0.75, 1.7], ['murmeltier', 'Murmeltier mit Helm', 0.6, 0.35, 0.9],
  ['schneemann', 'Schneemann im Sommer', 0.9, 0.6, 1.8], ['ski', 'Gruß vom Gipfelsturm', 0.8, 0.45, 1.9], ['steinkreis', 'Steinkreis der Radfahrer', 2.4, 0, 0],
  ['ritzel', 'Das goldene Ritzel', 0.8, 0.5, 1.7], ['nest', 'Nest im Helm', 0.7, 0.35, 1.4], ['ufo', 'Ufo mit Fahrgast', 2.2, 0, 0],
  ['skelett', 'Wartet noch auf den Shuttle', 1.1, 0.7, 1.2], ['picknick', 'Bärenpicknick', 1.7, 1.0, 1.2], ['automat', 'Schlauchautomat', 0.9, 0.6, 2],
  ['ente', 'Quietscheente', 1.3, 1.0, 1.8], ['schild', 'Achtung Schwerkraft', 0.7, 0.12, 2.4], ['windrad', 'Windrad aus Laufrädern', 1.3, 0.2, 5],
  ['angler', 'Guter Fang', 1.4, 0.4, 1.7], ['biber', 'Biber mit Luftpumpe', 0.9, 0.5, 0.9], ['dreirad', 'Dreirad im Rennmodus', 0.8, 0.45, 0.9],
  ['tandem', 'Tandem für fünf', 2.4, 0.9, 1], ['sattel', 'Sattel im Stein', 0.9, 0.65, 1.3], ['fuchs', 'Fuchs im Anhänger', 1.5, 0.75, 1],
  ['leine', 'Trikots an der Leine', 2.2, 0, 0], ['thron', 'Thron mit Lenker', 0.9, 0.5, 1.3],
].map(([id, name, size, r, top]) => ({ id, name, size, r, top }));
const BY = Object.fromEntries(EGGS.map((e) => [e.id, e]));

/** Freier Platz neben dem Weg bei s: 3,5 bis 9 m neben dem Fahrbereich, kein Baum, kein anderer Trail, nicht zu steil. */
function spot(path, terrain, s, size, rnd, taken) {
  for (let i = 0; i < 40; i++) {
    const q = s + (rnd() - 0.5) * Math.min(120, 20 + i * 5), side = rnd() < 0.5 ? -1 : 1;
    if (q < 30) continue;
    path.ensure?.(q + 12);
    if (path.end !== undefined && q > path.end - 12) continue;
    if (path.features.some((f) => f.s0 - 4 < q && f.s1 + 4 > q && (f.bypass || f.sLip !== undefined))) continue;
    const p = path.at(q), u = side * (p.width / 2 + 2.4 + size + rnd() * 3.2), x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
    if (terrain.trailDist(x, z) < 1.6 + size) continue;
    const y = terrain.height(x, z);
    if (Math.abs(y - p.y) > 2.6) continue;
    const e = size * 0.8, tilt = Math.max(Math.abs(terrain.height(x + e, z) - terrain.height(x - e, z)), Math.abs(terrain.height(x, z + e) - terrain.height(x, z - e))) / (2 * e);
    if (tilt > 0.55 || taken.some((t) => Math.hypot(t.x - x, t.z - z) < 25)) continue;
    let hit = false;
    terrain.colliders(z, (c) => { if (Math.hypot(c.x - x, c.z - z) < c.r + size + 0.5) hit = true; }, x);
    if (hit) continue;
    // nicht unter einer Krone: Fichten reichen unten rund 2,5 m weit
    terrain.treesNear(z);
    if (terrain.trees.some((t) => Math.abs(t.z - z) < 6 && Math.hypot(t.x - x, t.z - z) < size + 2.7)) continue;
    // Blick zum Fahrer, der von oben kommt; Füße am tiefsten Rand, damit nichts schwebt
    const a = path.at(Math.max(0, q - 9));
    return { x, z, y: y - tilt * size * 0.35, s: q, rot: Math.atan2(a.x - x, a.z - z) };
  }
  return null;
}

/** Scirotrail: jedes Fundstück einmal, gleichmäßig auf alle Trails verteilt. */
export function planParkEggs(line, terrain) {
  const rnd = mulberry32(line.seed * 53 + 26), out = [], n = line.trails.length;
  EGGS.forEach((e, i) => {
    for (let k = 0; k < n; k++) {
      const t = line.trails[(i * 3 + k) % n], len = t.end;
      const lap = Math.floor(i / n), at = spot(t, terrain, len * (0.18 + 0.29 * lap + 0.16 * rnd()), e.size, rnd, out);
      if (at) { out.push({ ...e, ...at, trail: t.id }); break; }
    }
  });
  return out;
}

const STEP = 400;
export class Eggs {
  constructor(line, terrain, store = globalThis.localStorage) {
    this.line = line; this.terrain = terrain; this.store = store;
    this.park = !!line.trails;
    this.list = this.park ? planParkEggs(line, terrain) : [];
    this.k = 0;
    this.found = loadFound(store);
    this.onFound = null;   // (ei, Zahl gefunden, neu)
  }
  /** Endlos: voraus auslegen, hinten vergessen. Je Welt andere Reihenfolge, ohne Wiederholung in einer Runde. */
  update(s, x, z) {
    if (!this.park) {
      while (this.k * STEP < s + 420) {
        const k = this.k++, rnd = mulberry32((this.line.seed ?? 1) * 97 + k * 7 + 5);
        const round = Math.floor(k / EGGS.length), r0 = mulberry32((this.line.seed ?? 1) + round * 31), order = EGGS.map((e) => [r0(), e]).sort((a, b) => a[0] - b[0]);
        const e = order[k % EGGS.length][1], at = spot(this.line, this.terrain, 160 + k * STEP + rnd() * 120, e.size, rnd, this.list);
        if (at) this.list.push({ ...e, ...at });
      }
      if (this.list.length && this.list[0].s < s - 200) this.list.shift();
    }
    for (const e of this.list) if (!e.seen && Math.hypot(e.x - x, e.z - z) < 8.5 + e.size) {
      e.seen = true;
      const neu = !this.found.has(e.id);
      if (neu) { this.found.add(e.id); saveFound(this.store, this.found); }
      this.onFound?.(e, this.found.size, neu);
    }
  }
  colliders(z, cb, x) {
    for (const e of this.list) if (e.r && Math.abs(e.z - z) < 4 && Math.abs(e.x - x) < 4) cb({ x: e.x, z: e.z, r: e.r, type: 'fund', top: e.y + e.top, wer: 'ein Fundstück' });
  }
}

const KEY = 'talsturm_funde';
export function loadFound(store) {
  try { const a = JSON.parse(store?.getItem(KEY) ?? '[]'); return new Set(Array.isArray(a) ? a.filter((id) => BY[id]) : []); } catch { return new Set(); }
}
function saveFound(store, set) { try { store?.setItem(KEY, JSON.stringify([...set])); } catch { /* Speicher gesperrt: zählt nur für diese Fahrt */ } }

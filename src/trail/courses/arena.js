// Lage von Publikum, Tribünen, Anzeigetafel, Jury und Werbebanden der Slopestyle-Strecke (reine Rechnung, ohne THREE).
import { mulberry32 } from '../../mathutil.js';
import { tapeOffset } from '../../game/race.js';

const POSE = ['jubeln', 'jubeln', 'foto', 'jubeln', 'stehen', 'glas', 'jubeln', 'zeigen'], KIND = ['gast', 'biker', 'wanderer', 'gast', 'biker'];
export const STUFEN = 4, STUFE_H = 0.45, STUFE_T = 0.9, TRIB_L = 15;

/** Punkt neben dem Trail: s längs, u quer (positiv rechts). */
export function neben(line, terrain, s, u) {
  const p = line.at(s), x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
  return { s, u, x, z, y: terrain.height(x, z), heading: p.heading };
}
/** Drehung eines Menschen, der von Seite side zum Trail und etwas bergauf schaut. */
const blick = (h, side, auf = 0.6) => Math.atan2(-side * Math.cos(h) - auf * Math.sin(h), -side * Math.sin(h) + auf * Math.cos(h));

export function arenaPlan(line, plan, terrain) {
  const rnd = mulberry32(plan.seed * 7 + 41), groups = [], banden = [];
  line.ensure(plan.finish + 80);
  for (let s = 0; s < plan.finish + 80; s += 20) terrain.treesNear(line.at(s).z);
  const frei = (x, z, r = 1.1) => terrain.trailDist(x, z) > 1.5 && !terrain.trees.some((t) => Math.hypot(t.x - x, t.z - z) < r + t.r);
  let seed = 9000;
  const mensch = (k, side, y = k.y) => ({ x: k.x, z: k.z, y, rot: blick(k.heading, side) + (rnd() - 0.5) * 0.5, kind: KIND[Math.floor(rnd() * KIND.length)], pose: POSE[Math.floor(rnd() * POSE.length)], seed: seed++, scale: 0.94 + rnd() * 0.12 });
  const gruppe = (list) => { if (list.length) groups.push({ x: list.reduce((a, p) => a + p.x, 0) / list.length, z: list.reduce((a, p) => a + p.z, 0) / list.length, list }); };
  const jumps = line.features.filter((f) => f.sLip && f.sLip < plan.finish);
  jumps.forEach((f, i) => {
    for (const side of [-1, 1]) {
      // Zuschauer in zwei Reihen neben Flug und Landung
      const list = [], a = f.sLip + 1, b = f.sLand1;
      for (let s = a; s < b; s += 0.95 + rnd() * 0.7) for (const reihe of [0, 1]) {
        if (rnd() < (reihe ? 0.4 : 0.14)) continue;
        const k = neben(line, terrain, s + rnd() * 0.5, side * (tapeOffset(line, s, side) + 0.9 + reihe * 0.95 + rnd() * 0.25));
        if (frei(k.x, k.z)) list.push(mensch(k, side));
      }
      for (let q = 0; q < list.length; q += 9) gruppe(list.slice(q, q + 9));
      for (const [n, s] of [f.sLip - 7, f.sLip + 5].entries()) { const k = neben(line, terrain, s, side * (tapeOffset(line, s, side) + 0.35)); if (frei(k.x, k.z, 0.4)) banden.push({ ...k, side, marke: (i + n + (side > 0 ? 1 : 0)) % 3 }); }
    }
  });
  // zwei Tribünen in der Zielarena
  const stands = [-1, 1].map((side) => {
    const s = plan.finish + 14, u = side * (Math.max(tapeOffset(line, s - 7, side), tapeOffset(line, s + 7, side)) + 2.2), k = neben(line, terrain, s, u);
    let y = -Infinity;
    for (const ds of [-TRIB_L / 2, 0, TRIB_L / 2]) for (const du of [0, STUFEN * STUFE_T]) y = Math.max(y, neben(line, terrain, s + ds, u + side * du).y);
    const st = { ...k, y, side };
    for (let r = 0; r < STUFEN; r++) for (const teil of [-1, 1]) {
      const list = [];
      for (let q = 0; q < 6; q++) {
        if (rnd() < 0.14) continue;
        const p = neben(line, terrain, s + teil * (0.8 + q * 1.1 + rnd() * 0.3), u + side * (r + 0.5) * STUFE_T);
        list.push(mensch(p, side, y + (r + 1) * STUFE_H));
      }
      gruppe(list);
    }
    return st;
  });
  const L = jumps[jumps.length - 1], js = L.sLand1 - 2, jury = neben(line, terrain, js, tapeOffset(line, js, 1) + 5.2);
  gruppe([-1, 0, 1].map((q) => ({ ...mensch(neben(line, terrain, js + q * 1.1, jury.u + 0.35), 1, jury.y + 0.6), pose: 'huefte' })));
  const ss = plan.finish + 38, screen = neben(line, terrain, ss, -(tapeOffset(line, ss, -1) + 5));
  return { groups, banden, stands, jury, screen, jumps };
}

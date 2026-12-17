// Dörfer (16.12., Noah: „nicht überall Dörfer und Häuser, sondern vereinzelt, teilweise größere Dörfer mit Kirche“).
// Rund alle 0,7 bis 1,6 km eine Stelle: Einzelhof (die Hälfte), Weiler mit Kapelle (drei Zehntel) oder Dorf mit Kirche,
// Gasthof und Maibaum (ein Fünftel). Nie in Rotfels, nur auf Wiese, nie auf der Rennstrecke; passt die Stelle nicht,
// rückt sie bis 500 m weiter oder fällt aus. Unter jedem Gebäude wird der Hang eben (Fläche mit 5 m weichem Rand), damit
// nichts schwebt. Alles hängt nur von der Linie ab, nicht von der Reihenfolge der Anfragen. Modelle: tools/blender_dorf.py.
import { mulberry32, smoothstep } from '../mathutil.js';
import { paletteAt } from '../trail/biome.js';
import { DORF } from './forms.js';

const OK = { alm: 1, flow: 1, sprung: 1, forstweg: 1, mega: 1, drop: 1, platten: 1 };   // Abschnitte mit Wiese
const FADE = 5;          // Rand der ebenen Fläche (m)
const PB = 16;           // Eimergröße der Flächen nach z (m)
const SPAN = { hof: 34, weiler: 80, dorf: 120 }, SPREAD = { hof: 18, weiler: 26, dorf: 38 };
for (const D of Object.values(DORF)) D.R = Math.hypot(D.hx, Math.max(-D.z0, D.z1));   // Umkreis

/** Welche Teile eine Stelle bekommt, große zuerst (die brauchen den meisten Platz). */
function kit(kind, r) {
  const ab = () => (r() < 0.5 ? 'DorfHausA' : 'DorfHausB');
  if (kind === 'hof') return ['DorfHof', r() < 0.7 && 'DorfStadel', r() < 0.6 && 'DorfBrunnen', r() < 0.5 && 'DorfHolz', r() < 0.45 && 'DorfKreuz', 'DorfBank'].filter(Boolean);
  if (kind === 'weiler') return ['DorfHof', ab(), r() < 0.6 && ab(), 'DorfKapelle', 'DorfStadel', r() < 0.5 && 'DorfStadel', 'DorfBrunnen', 'DorfHolz', 'DorfBank'].filter(Boolean);
  const L = ['DorfKirche', 'DorfGasthof', 'DorfHof', 'DorfHausA', 'DorfHausB'];
  for (let k = 2 + Math.floor(r() * 3); k > 0; k--) L.push(ab());
  if (r() < 0.5) L.push('DorfHof');
  L.push('DorfStadel', 'DorfStadel', 'DorfMaibaum', 'DorfBrunnen', 'DorfKreuz', 'DorfBank', 'DorfBank', 'DorfHolz');
  return L;
}

/** Rechteck im Modellraum (hx, z0..z1, gedreht um rot) in die Welt; Ecken und Kantenmitten */
function outline(D, x, z, rot, grow = 0) {
  const c = Math.cos(rot), s = Math.sin(rot), P = [];
  const hx = D.hx + grow, z0 = D.z0 - grow, z1 = D.z1 + grow;
  for (const [lx, lz] of [[-hx, z0], [hx, z0], [hx, z1], [-hx, z1], [0, z0], [0, z1], [-hx, (z0 + z1) / 2], [hx, (z0 + z1) / 2], [0, (z0 + z1) / 2]]) {
    P.push([x + lx * c + lz * s, z - lx * s + lz * c]);
  }
  return P;
}

/** Abstand eines Punkts außerhalb eines Rechtecks (0 innen) */
function rectOut(R, x, z) {
  const dx = x - R.x, dz = z - R.z, lx = dx * R.c - dz * R.s, lz = dx * R.s + dz * R.c;
  const ex = Math.max(0, Math.abs(lx) - R.hx), ez = Math.max(0, lz - R.z1, R.z0 - lz);
  return Math.hypot(ex, ez);
}

/** Überschneiden sich zwei Rechtecke (mit Abstand m)? Trennachsen-Test. */
function overlap(A, B, m) {
  for (const Q of [A, B]) {
    for (const [ax, az] of [[Q.c, -Q.s], [Q.s, Q.c]]) {   // lokale x- und z-Achse in der Welt
      const proj = (R) => {
        let lo = Infinity, hi = -Infinity;
        for (const [px, pz] of R.pts) { const v = px * ax + pz * az; lo = Math.min(lo, v); hi = Math.max(hi, v); }
        return [lo, hi];
      };
      const [a0, a1] = proj(A), [b0, b1] = proj(B);
      if (a1 + m < b0 || b1 + m < a0) return false;
    }
  }
  return true;
}

/**
 * T: { rawHill(x, z, out), where(x, z), onWall(x, z, out), wet(x, z, out), addRock(r) }
 * Liefert flat(x, z, h) für die Höhe, blocked(x, z, m) für Bäume und Steine, sites zum Prüfen.
 */
export function makeVillages(line, T) {
  const sites = [], pads = new Map();
  if (line.plan) return { flat: (x, z, h) => h, blocked: () => false, sites, need() {} };   // Rennstrecke ohne
  const rs = mulberry32(line.seed * 7477 + 17);
  let next = 450 + rs() * 650, zLim = 1, busy = false;

  const addPad = (P) => {
    const R = Math.hypot(P.hx, Math.max(-P.z0, P.z1)) + FADE + 1;
    for (let k = Math.floor((P.z - R) / PB); k <= Math.floor((P.z + R) / PB); k++) {
      if (!pads.has(k)) pads.set(k, []);
      pads.get(k).push(P);
    }
  };

  /** Höhe mit ebenen Flächen: innerhalb einer Fläche ihre Höhe, im Rand weich übergeblendet */
  const flatRaw = (x, z, h) => {
    const list = pads.get(Math.floor(z / PB));
    if (!list) return h;
    let acc = h;
    for (const P of list) {
      const d = rectOut(P, x, z);
      if (d <= 0) return P.y;
      if (d < FADE) acc += (P.y - acc) * (1 - smoothstep(0, FADE, d));
    }
    return acc;
  };

  function place(kind, sc, r) {
    line.ensure(sc + 260);
    const side0 = r() < 0.5 ? -1 : 1, placed = [];
    for (const m of kit(kind, r)) {
      const D = DORF[m];
      for (let a = 0; a < 18; a++) {
        const s = Math.max(5, sc + (r() - 0.5) * SPAN[kind] * (a < 9 ? 1 : 1.5)), p = line.at(s);
        if (paletteAt(line, s).sand > 0.25) continue;   // Rand einer Rotfels-Welt
        const side = kind === 'dorf' && D.bld && r() < 0.2 ? -side0 : side0;
        const gap = D.bld ? 7 : 3;
        const u = side * (p.width / 2 + gap + D.R + Math.pow(r(), 1.3) * SPREAD[kind] * (D.bld ? 1 : 0.6));
        const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
        // Vorderseite (Modell +z) zeigt ungefähr zum Trail, kleine Teile beliebig
        const rot = D.bld ? Math.atan2(-side * Math.cos(p.heading), -side * Math.sin(p.heading)) + (r() - 0.5) * 0.7 : r() * 6.283;
        const pts = outline(D, x, z, rot);
        let ok = true, lo = Infinity, hi = -Infinity, sum = 0;
        for (const [px, pz] of pts) {
          const W = T.where(px, pz);
          if (W.out < gap || T.onWall(px, pz, W.out) || T.wet(px, pz, W.out)) { ok = false; break; }
          const h = D.bld ? T.rawHill(px, pz, W.out) : 0;
          lo = Math.min(lo, h); hi = Math.max(hi, h); sum += h;
        }
        if (!ok || (D.bld && hi - lo > D.drop)) continue;
        const R = { x, z, c: Math.cos(rot), s: Math.sin(rot), hx: D.hx, z0: D.z0, z1: D.z1, pts: outline(D, x, z, rot, 0) };
        if (placed.some((q) => overlap(R, q, q.bld && D.bld ? 4.5 : 0.6))) continue;
        R.bld = D.bld;
        R.y = D.bld ? sum / pts.length - 0.02 : 0;
        R.m = m; R.rot = rot; R.D = D;
        placed.push(R);
        if (D.bld) addPad({ x, z, c: R.c, s: R.s, hx: D.hx + 1, z0: D.z0 - 1, z1: D.z1 + 1, y: R.y });
        break;
      }
    }
    // kleine Teile stehen auf dem (schon ebenen) Boden; dann alle als Hindernisse eintragen
    for (const R of placed) {
      if (!R.bld) { const W = T.where(R.x, R.z); R.y = flatRaw(R.x, R.z, T.rawHill(R.x, R.z, W.out)) - 0.03; }
      const D = R.D, top = R.y + D.H;
      T.addRock({ m: R.m, v: 0, x: R.x, z: R.z, y: R.y, rot: R.rot, scale: 1, R: Math.hypot(D.hx, Math.max(-D.z0, D.z1)), cr: 0, top, bld: true, type: D.bld ? 'huette' : 'zaun', dorf: true });
      // Kollision: Kreise, die den Körper decken (je höchstens 4,5 m, weil terrain.js in Eimern zu 8 m sucht)
      const b = D.body || D, nx = Math.max(1, Math.ceil((2 * b.hx) / 6)), nz = Math.max(1, Math.ceil((b.z1 - b.z0) / 5));
      const ax = b.hx / nx, az = (b.z1 - b.z0) / nz / 2, cr = Math.min(4.5, Math.hypot(ax, az));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const lx = -b.hx + ax * (2 * i + 1), lz = b.z0 + az * (2 * j + 1);
        T.addRock({ m: '', x: R.x + lx * R.c + lz * R.s, z: R.z - lx * R.s + lz * R.c, y: R.y, rot: 0, scale: 1, R: cr, cr, top, type: D.bld ? 'huette' : 'zaun', hidden: true });
      }
    }
    return placed;
  }

  function planSite(s0) {
    const r = mulberry32(line.seed * 9173 + Math.floor(s0) * 31 + 7), u = r();
    const kind = u < 0.5 ? 'hof' : u < 0.8 ? 'weiler' : 'dorf';
    for (let k = 0; k < 12; k++) {
      const s = s0 + k * 45, pal = paletteAt(line, s);
      if (!OK[line.zoneAt(s).kind] || pal.sand > 0.25 || pal.meadow < 0.35) continue;
      const placed = place(kind, s, r);
      if (placed.some((q) => q.bld)) { sites.push({ kind, s, placed }); return; }
    }
  }

  /** Stellen bis zur Höhe z planen (z fällt mit der Strecke) */
  function need(z) {
    if (z >= zLim || busy) return;
    busy = true;
    const sT = line.sAtZ(z) + 300;
    while (next <= sT) { planSite(next); next += 700 + rs() * 900; }
    zLim = line.at(Math.max(0, next - 160)).z + 90;
    busy = false;
  }

  return {
    sites,
    need,
    flat(x, z, h) { need(z); return flatRaw(x, z, h); },
    /** Liegt x, z auf einer ebenen Fläche (plus m Meter)? Dort keine Bäume, Steine und Heumandl. */
    blocked(x, z, m = 0) {
      need(z);
      const list = pads.get(Math.floor(z / PB));
      if (!list) return false;
      for (const P of list) if (rectOut(P, x, z) < m) return true;
      return false;
    },
  };
}

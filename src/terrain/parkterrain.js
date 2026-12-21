// Gelände des Bikeparks Scirotrail (Entwurf 2026-12-17-scirotrail-design.md), gleiche Schnittstelle wie terrain.js.
// Hang: Achsenhöhe (Profil des Bergs) bei gleichem s, dazu Relief abseits der Trails, ebene Plätze und ab INNER die Flanken.
// Die Trails sind wie Zweige flach in den Hang geschnitten; es gilt immer der nächste Trail (wie an einer Gabel).
// Wald über die ganze Breite nach Bereichen der Achse (Alm oben, Bergwald, Talwald, Wiesen im Tal), mit Lichtungen.
import { clamp, smoothstep, fbm, mulberry32 } from '../mathutil.js';
import { featureDy, bypassAt, nearFeature } from '../trail/features.js';
import { GROUND } from '../bike/physics.js';
import { valleyRise } from './valley.js';
import { paletteAt } from '../trail/biome.js';
import { axisY, plazaFlat } from '../trail/park/park.js';
import { PLAZAS, INNER, HALF } from '../trail/park/plan.js';
import { LIFTS, STATIONS, buildLift, liftDist } from '../trail/park/lifts.js';
import { skillAt, skillBoxK } from '../trail/park/skillpark.js';
import { HOUSES, toWorld, terrace } from '../trail/park/places.js';
import { Crew } from '../trail/park/crew.js';
import { Guests } from '../trail/park/guests.js';
import { DORF } from './forms.js';
import { featureRocks } from './ledgerocks.js';

const BLEND = 2.5, CLEAR = 2.5, EDGE = 8;
const CELL = 16, BUCKET = 8, FAR = 40;
const LIFT = 14;   // Schneise der Gondel: keine Bäume
const PL = Object.values(PLAZAS);
// Sessellift: Schneise ohne Bäume (die Gondel fährt in der Schneise der Achse); Stationen ohne Bäume und Steine
const SESSEL = (() => { const A = STATIONS.sesselTal, B = STATIONS.sesselLichtung, dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz); return { ax: A.x, az: A.z, ux: dx / len, uz: dz / len, len }; })();
const SL = Object.values(STATIONS);
const nearStation = (x, z, pad) => SL.some((S) => Math.abs(x - S.x) < S.w + pad && Math.abs(z - S.z) < S.l + pad);
const HOUSE_R = HOUSES.map((H) => { const D = DORF[H.m], c = toWorld(H, 0, (D.z0 + D.z1 + (H.tables ? 6 : 0)) / 2); return { x: c.x, z: c.z, r: Math.hypot(D.hx, (D.z1 - D.z0 + (H.tables ? 6 : 0)) / 2) }; });
const nearHouse = (x, z, pad = 0) => HOUSE_R.some((h) => Math.hypot(x - h.x, z - h.z) < h.r + pad);
const inLane = (x, z, pad = 0) => Math.abs(x) < LIFT + pad || liftDist(SESSEL, x, z) < 7 + pad || nearStation(x, z, 4 + pad);
// Bäume je m² nach Bereich der Achse (ParkLine.zones), dazu Felsbrocken je Stück auf der Gipfel-Alm
const DENS = { Gipfel: 1 / 2600, Bergwald: 1 / 40, Mittelstation: 1 / 500, Talwald: 1 / 36, Tal: 1 / 420 };
const ROCKS = ['RockA', 'RockB', 'RockC', 'RockD', 'RockE', 'RockF'];
const ROCK_R = [1.47, 2.04, 1.09, 1.06, 1.65, 2.4], ROCK_TOP = [0.94, 1.45, 0.81, 1.53, 1.06, 1.02];
const ROCK_N = { wald: 4, kehren: 6, drop: 8, platten: 14, holz: 3, flow: 2, sprung: 2, mega: 1, alm: 3 };   // je 64 m Trail

/** Anteil eines Platzes an x, s (1 innen, 0 ab 25 m außerhalb) und der Platz selbst. */
function plazaK(x, s) {
  let k = 0, P = null;
  for (const Q of PL) {
    const d = Math.hypot(x - Q.x, s - Q.s);
    if (d > Q.r + 25) continue;
    const v = 1 - smoothstep(Q.r, Q.r + 25, d);
    if (v > k) { k = v; P = Q; }
  }
  return { k, P };
}
const onPlaza = (x, s, pad = 0) => PL.find((Q) => Math.hypot(x - Q.x, s - Q.s) < Q.r + pad) || null;

/** Relief abseits der Trails (m): sanfte Wellen und große Rücken, auf Plätzen keins. */
// Rücken (1) und Rinnen (0) entlang der Falllinie: in s gestreckt, wie Wasser einen Hang formt (v25, wilder Berg)
const ridge = (x, s) => 1 - Math.abs(fbm(x / 62 + 31, s / 420 + 9) * 2 - 1);
const WIDE_ROCK = [1, 4, 5, 0, 2];
const relief = (x, s) => 2.2 * (fbm(x / 50 + 100, s / 50) * 2 - 1) + 6 * (fbm(x / 230 + 7, s / 260 + 3) * 2 - 1) + 5 * (ridge(x, s) * 2 - 1);

/** Flanken: am Gipfel niedrig (Rundblick), zum Tal hin volle Höhe. */
const flank = (x, z) => valleyRise(x, z, 0, INNER) * (0.12 + 0.88 * smoothstep(250, 1600, -z));

/** Hang weit weg von Trails (ohne Platz-Rücksicht auf Trails): für Flanken und Fernsicht. */
export function parkHill(x, z) {
  const s = -z, { k } = plazaK(x, s);
  return plazaFlat(x, s, axisY(s) + relief(x, s) * (1 - k)) + flank(x, z);
}

/** Für die Karte: Baumdichte (je m²) bei x, s nach Bereich und Lichtungen, ohne Rücksicht auf Trails. */
export function forestDensity(line, x, s) {
  const zone = line.zoneAt(s), f = fbm(x / 110 + 40, s / 110 - 9);
  const keep = zone.kind === 'wald' ? (f < 0.36 ? 0.15 : 1) : (f < 0.55 ? 0 : 1);
  return (DENS[zone.name] || 1 / 60) * paletteAt(line, s).trees * keep;
}

export function makeParkTerrain(line) {
  const trails = line.trails;
  const whereOn = (path, n) => {
    const p = path.at(n.s), w = p.width / 2;
    let uL = -w, uR = w;
    const b = bypassAt(path, n.s);
    if (b) { uR = Math.max(w, b.right); uL = -Math.max(w, b.left); }
    const out = n.u > uR ? n.u - uR : n.u < uL ? uL - n.u : 0;
    return { s: n.s, u: n.u, p, uL, uR, out, path };
  };
  const NONE = { out: 99, path: null };
  const where = (x, z) => {
    let W = NONE;
    for (const t of line.trailsAt(z, 25)) {
      const n = t.nearest(x, z);
      if (n.s < 0 || n.s > t.end) continue;
      const B = whereOn(t, n);
      if (B.out < W.out || (B.out === 0 && W.out === 0 && Math.abs(B.u) < Math.abs(W.u))) W = B;
    }
    return W;
  };
  // Hang an x, z mit Abstand out zum nächsten Trail: Relief erst ab 3 m, voll ab 20 m
  const hill = (x, z, out) => {
    const s = -z, { k } = plazaK(x, s);
    return plazaFlat(x, s, axisY(s) + relief(x, s) * (1 - k) * smoothstep(3, 20, out)) + flank(x, z);
  };
  const heightAt = (x, z, W, F) => {
    if (!W.path) return hill(x, z, 99) + skillAt(x, -z).h;
    const uc = clamp(W.u, W.uL, W.uR);
    const P = W.p.y + W.p.xs * clamp(uc, -W.p.width / 2, W.p.width / 2) + F.dy;
    let h = W.out <= 0 ? P : P + (hill(x, z, W.out) + (F.hdy || 0) - P) * smoothstep(0, BLEND, W.out);   // Kante als Felsband
    // auf dem Platz eben: Trail läuft weich in die Fläche aus
    const s = -z, Q = onPlaza(x, s, 4);
    if (Q) h += (Q.y - h) * (1 - smoothstep(Q.r - 4, Q.r + 4, Math.hypot(x - Q.x, s - Q.s)));
    return h + skillAt(x, s).h;   // Pumptrack und Übungslinie im Tal
  };
  const height = (x, z) => { const W = where(x, z); return heightAt(x, z, W, W.path ? featureDy(W.path, W.s, W.u) : null); };
  const ground = (x, z, y) => {
    const W = where(x, z);
    if (W.path && (W.out <= 0 || (W.out <= 1 && W.uR - W.uL > W.p.width + 0.01))) {
      const f = featureDy(W.path, W.s, W.u);
      if (f.deck !== null) { const top = W.p.y + f.deck; if (y >= top - 0.3) return top; }
    }
    return height(x, z);
  };

  // Schnellweg für Netze: je Zeile z die x-Bereiche der Trails in ±60 m; weiter als FAR davon gilt reiner Hang
  let memoZ = NaN, spans = [];
  const farFrom = (x, z) => {
    if (z !== memoZ) {
      memoZ = z; spans = [];
      for (const t of line.trailsAt(z, 60)) {
        const a = Math.max(0, Math.floor(t.sAtZ(z + 60))), b = Math.min(t.end, Math.ceil(t.sAtZ(z - 60)));
        let lo = Infinity, hi = -Infinity;
        for (let i = a; i <= b; i++) { lo = Math.min(lo, t.X[i]); hi = Math.max(hi, t.X[i]); }
        spans.push(lo, hi);
      }
    }
    let d = Infinity;
    for (let i = 0; i < spans.length; i += 2) d = Math.min(d, Math.max(0, spans[i] - x, x - spans[i + 1]));
    return d;
  };

  const trees = [], buckets = new Map(), cells = new Set(), rocks = [], rBuckets = new Map();
  const put = (map, o) => { const key = Math.floor(o.z / BUCKET); if (!map.has(key)) map.set(key, []); map.get(key).push(o); };
  const outAt = (x, z) => (farFrom(x, z) > FAR ? 99 : where(x, z).out);
  const placeOk = (x, z, min) => {
    const W = where(x, z);
    return W.out >= min && (W.out >= 2 || !W.path || !nearFeature(W.path, W.s, 2)) && !onPlaza(x, -z, 2);
  };
  function cell(c) {
    if (cells.has(c)) return;
    cells.add(c);
    const rnd = mulberry32(line.seed * 4099 + c * 2654435 + 11), s0 = c * CELL;
    const zone = line.zoneAt(s0 + CELL / 2), pal = paletteAt(line, s0 + CELL / 2);
    const n = Math.round(CELL * 2 * HALF * (DENS[zone.name] || 1 / 60) * pal.trees);
    for (let k = 0; k < n; k++) {
      const s = s0 + rnd() * CELL, x = (rnd() * 2 - 1) * (HALF - 2), z = -s, keep = rnd(), hr = rnd(), rr = rnd();
      if (inLane(x, z) || onPlaza(x, s, 8) || nearHouse(x, z, 3)) continue;
      // Lichtungen im Wald, Baumgruppen auf den Wiesen
      const f = fbm(x / 110 + 40, s / 110 - 9);
      if (zone.kind === 'wald' ? f < 0.36 && keep < 0.85 : f < 0.55) continue;
      const out = outAt(x, z);
      if (out < CLEAR || keep > 0.1 + 0.9 * smoothstep(CLEAR, EDGE, out)) continue;
      const t = { x, z, r: 0.18 + rr * 0.22, h: (14 + hr * 16) * pal.treeH * (zone.kind === 'alm' ? 0.75 : 1) };
      trees.push(t); put(buckets, t);
    }
    // Steine neben den Trails, ganzer Umriss mindestens 0,3 m neben jedem Fahrbereich
    const rr = mulberry32(line.seed * 6151 + c * 7919 + 5);
    const addRock = (x, z, v, sc, R) => {
      const W = where(x, z);
      if (W.out < R + 0.3 || (W.path && W.out < R + 2 && nearFeature(W.path, W.s, 8)) || onPlaza(x, -z, R + 3) || inLane(x, z, R - 4) || nearHouse(x, z, R + 2)) return;
      for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; if (where(x + Math.cos(a) * R, z + Math.sin(a) * R).out < 0.3) return; }
      const y = height(x, z), r = { m: ROCKS[v], v, x, z, y, rot: rr() * Math.PI * 2, scale: sc, R, cr: R * 0.75, top: y + ROCK_TOP[v] * sc * 0.9 };
      rocks.push(r); put(rBuckets, r);
    };
    for (const t of line.trailsAt(-s0, 0)) {
      const a = t.sAtZ(-s0), b = t.sAtZ(-s0 - CELL);
      if (b - a < 1) continue;
      const kind = t.zoneAt((a + b) / 2).kind, nR = (ROCK_N[kind] ?? 2) * (b - a) / 64;
      const cnt = Math.floor(nR) + (rr() < nR % 1 ? 1 : 0);
      for (let k = 0; k < cnt; k++) {
        const v = Math.floor(rr() * 6), sc = 0.35 + rr() * 0.75, R = ROCK_R[v] * sc;
        const p = t.at(a + rr() * (b - a)), u = (rr() < 0.5 ? -1 : 1) * (p.width / 2 + R + 0.5 + Math.pow(rr(), 1.5) * 7);
        addRock(p.x + Math.cos(p.heading) * u, p.z + Math.sin(p.heading) * u, v, sc, R);
      }
    }
    // Felsen an Kanten und Steinfeldern der Trails (eigener Zufall)
    const rq = mulberry32(line.seed * 7333 + c * 31337 + 21);
    for (const t of line.trailsAt(-s0, 0)) {
      const a = t.sAtZ(-s0), b = t.sAtZ(-s0 - CELL);
      if (b - a < 1) continue;
      for (const q of featureRocks(t, a, b, rq, height, ROCK_R, ROCK_TOP)) {
        const W = where(q.x, q.z);
        if (W.out < q.R * 0.75 + 0.3 || onPlaza(q.x, -q.z, q.R + 3) || inLane(q.x, q.z, q.R - 4) || nearHouse(q.x, q.z, q.R + 2)) continue;
        let ok = true;
        for (let j = 0; j < 8 && ok; j++) { const an = j * Math.PI / 4; ok = where(q.x + Math.cos(an) * q.R, q.z + Math.sin(an) * q.R).out >= 0.15; }
        if (!ok) continue;
        const y = height(q.x, q.z) - (q.ledge ? 0.15 * q.sc : 0);
        const r = { m: ROCKS[q.v], v: q.v, x: q.x, z: q.z, y, rot: rq() * Math.PI * 2, scale: q.sc, R: q.R, cr: q.R * 0.75, top: y + ROCK_TOP[q.v] * q.sc * 0.9 };
        rocks.push(r); put(rBuckets, r);
      }
    }
    // Felsgruppen auf den Rücken des Hangs (eigener Zufall), nicht am Gipfel und nicht im Talboden
    const ro = mulberry32(line.seed * 9173 + c * 4421 + 33);
    if (s0 > 120 && s0 < 3380) for (let k = 0; k < 6; k++) {
      const x = (ro() * 2 - 1) * (HALF - 8), s = s0 + ro() * CELL, n = 2 + Math.floor(ro() * 3);
      if (ridge(x, s) < 0.8 || ro() < 0.35) continue;
      for (let j = 0; j < n; j++) {
        const v = WIDE_ROCK[Math.floor(ro() * WIDE_ROCK.length)], sc = 0.7 + ro() * 1.3, R = ROCK_R[v] * sc;
        addRock(x + (ro() * 2 - 1) * 4, -(s + (ro() * 2 - 1) * 6), v, sc, R);
      }
    }
    housesGet();
    // Gipfel-Alm: verstreute Felsbrocken
    if (zone.name === 'Gipfel') for (let k = 0; k < 7; k++) {
      const v = Math.floor(rr() * 6), sc = 0.5 + rr() * 1.1, R = ROCK_R[v] * sc;
      addRock((rr() * 2 - 1) * (HALF - 5), -(s0 + rr() * CELL), v, sc, R);
    }
  }
  // Hütten (places.js): auf die tiefste Ecke gestellt (der Sockel reicht nach unten), Kern als Kreise wie in village.js
  let houses = null;
  const hBuckets = new Map();
  function housesGet() {
    if (houses) return houses;
    houses = [];
    for (const H of HOUSES) {
      const D = DORF[H.m], b = D.body || D, list = [];
      let lo = Infinity;
      for (const [lx, lz] of [[-D.hx, D.z0], [D.hx, D.z0], [-D.hx, D.z1], [D.hx, D.z1], [0, 0]]) { const p = toWorld(H, lx, lz); lo = Math.min(lo, height(p.x, p.z)); }
      const c = toWorld(H, 0, 0), y = lo - 0.02, top = y + D.H;
      list.push({ m: H.m, v: 0, x: c.x, z: c.z, y, rot: H.rot, scale: 1, R: Math.hypot(D.hx, Math.max(-D.z0, D.z1)), cr: 0, top, bld: true, type: 'haus', dorf: true });
      const nx = Math.max(1, Math.ceil((2 * b.hx) / 6)), nz = Math.max(1, Math.ceil((b.z1 - b.z0) / 5));
      const ax = b.hx / nx, az = (b.z1 - b.z0) / nz / 2, cr = Math.min(4.5, Math.hypot(ax, az));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const p = toWorld(H, -b.hx + ax * (2 * i + 1), b.z0 + az * (2 * j + 1));
        list.push({ m: '', x: p.x, z: p.z, y, rot: 0, scale: 1, R: cr, cr, top, type: 'haus', hidden: true });
      }
      for (const T of terrace(H)) list.push({ m: '', x: T.x, z: T.z, y: height(T.x, T.z), rot: 0, scale: 1, R: 1.2, cr: 1.2, top: height(T.x, T.z) + 0.9, type: 'tisch', hidden: true });
      houses.push({ H, s: H.s, list });
      // bleiben immer stehen (prune lässt sie liegen), eigene Eimer für die Kollision
      for (const r of list) { r.fixed = true; rocks.push(r); put(hBuckets, r); }
    }
    return houses;
  }
  // Arbeiter (crew.js): Zeit stellt ParkPlay weiter; in Node bleiben sie stehen
  let crew = null;
  const crewGet = () => crew || (crew = new Crew(line, (x, z) => height(x, z)));
  let guests = null;
  const guestsGet = () => guests || (guests = new Guests(line, api));
  const treesNear = (z) => {
    const s = -z;
    for (let c = Math.max(0, Math.floor((s - 45) / CELL)); c <= Math.ceil((s + 45) / CELL); c++) cell(c);
  };
  // Lifte: Stützen nur neben den Trails und Plätzen; Stationen und Stützen sind Hindernisse
  let lifts = null, blocks = null;
  const liftsGet = () => lifts || (lifts = LIFTS.map((d) => buildLift(d, (x, z) => height(x, z), (S) => height(S.x, S.z), (x, z) => outAt(x, z) > 4 && !onPlaza(x, -z, 6))));
  const blocksGet = () => {
    if (blocks) return blocks;
    blocks = [];
    for (const S of SL) for (let o = -(S.l - S.w); o <= S.l - S.w + 0.01; o += Math.max(1, S.w * 0.8)) blocks.push({ x: S.x, z: S.z + o, r: S.w, type: 'haus' });
    for (const L of liftsGet()) for (const T of L.towers) blocks.push({ x: T.x, z: T.z, r: L.def.kind === 'gondel' ? 0.6 : 0.45, type: 'mast' });
    return blocks;
  };
  const surfaceW = (W, x, z) => {
    if (skillAt(x, -z).on > 0.5) return GROUND.erde;
    if (!W.path) return onPlaza(x, -z) ? GROUND.lose : GROUND.gras;
    if (W.out > 0.3 && W.out <= 1) { const F = featureDy(W.path, W.s, W.u); if (F.deck !== null) return GROUND.holz; }
    const F = featureDy(W.path, W.s, W.u);
    if (F.face) return GROUND.fels;   // Stirn eines Felsbands
    if (W.out > 0.3) return onPlaza(x, -z) ? GROUND.lose : GROUND.gras;
    return GROUND[F.surface];
  };

  const api = {
    park: true,
    height,
    ground,
    normal: (x, z, y, out) => {
      const e = 0.1;
      const hx = (ground(x + e, z, y) - ground(x - e, z, y)) / (2 * e), hz = (ground(x, z + e, y) - ground(x, z - e, y)) / (2 * e);
      return out.set(-hx, 1, -hz).normalize();
    },
    surface: (x, z) => surfaceW(where(x, z), x, z),
    edge: (x, z) => (where(x, z).out > 0 ? 1 : 0),
    /** Höhe, Abstand zum Fahrbereich, Bodenart und ob auf einem Platz (für den Netzbau). */
    sample: (x, z) => {
      const dx = farFrom(x, z), plaza = !!onPlaza(x, -z);
      if (dx > FAR && !onPlaza(x, -z, 30)) { const d = dx - 10; return { h: hill(x, z, d), d, surf: GROUND.gras, wet: plaza ? 3 : 0, plaza }; }
      const W = where(x, z), F = W.path ? featureDy(W.path, W.s, W.u) : null, k = skillBoxK(x, -z);
      const h = heightAt(x, z, W, F) - (k > 0 ? skillAt(x, -z).h + 0.08 * k : 0);
      return { h, d: plaza ? Math.max(W.out, 3) : W.out, surf: surfaceW(W, x, z), wet: plaza ? 3 : 0, plaza };
    },
    colliders: (z, cb, x) => {
      treesNear(z);
      const k = Math.floor(z / BUCKET);
      for (let j = k - 1; j <= k + 1; j++) {
        const list = buckets.get(j);
        if (list) for (const t of list) if (Math.abs(t.z - z) < 3 && Math.abs(t.x - x) < 3) cb({ x: t.x, z: t.z, r: t.r, type: 'baum' });
        const rl = rBuckets.get(j);
        if (rl) for (const r of rl) if (r.cr && Math.abs(r.z - z) < r.cr + 3 && Math.abs(r.x - x) < r.cr + 3) cb({ x: r.x, z: r.z, r: r.cr, type: r.type || 'fels', top: r.top });
        const hl = hBuckets.get(j);
        if (hl) for (const r of hl) if (r.cr && Math.abs(r.z - z) < r.cr + 3 && Math.abs(r.x - x) < r.cr + 3) cb({ x: r.x, z: r.z, r: r.cr, type: r.type, top: r.top });
      }
      for (const b of blocksGet()) if (Math.abs(b.z - z) < b.r + 3 && Math.abs(b.x - x) < b.r + 3) cb(b);
      crewGet().colliders(z, cb, x);
      guestsGet().colliders(z, cb, x);
    },
    crew: crewGet,
    guests: guestsGet,
    houses: () => housesGet().map((h) => h.H),
    lifts: liftsGet,
    bounds: () => ({ c: 0, u: HALF }),
    meshEnd: () => Infinity,
    centerX: () => 0,
    trees,
    rocks,
    villages: { flat: (x, z, y) => y, blocked: () => false },
    rivers: null,
    treesNear,
    trailDist: (x, z) => outAt(x, z),
    placeOk,
    where,
    plazaAt: (x, z, pad = 0) => onPlaza(x, -z, pad),
    zoneKindAt: (z) => line.zoneAt(-z).kind,
    palAt: (z) => paletteAt(line, -z),
    palAtS: (s) => paletteAt(line, s),
    /** Bäume und Steine weiter als 400 m entfernt freigeben (Lift fährt zurück nach oben: Stücke entstehen gleich neu). */
    prune(zBehind) {
      const far = (o) => o.z > zBehind;
      let n = 0;
      for (const t of trees) if (!far(t)) trees[n++] = t;
      trees.length = n;
      n = 0;
      for (const r of rocks) if (!far(r) || r.fixed) rocks[n++] = r;
      rocks.length = n;
      for (const k of buckets.keys()) if (k * BUCKET > zBehind) buckets.delete(k);
      for (const k of rBuckets.keys()) if (k * BUCKET > zBehind) rBuckets.delete(k);
      for (const c of cells) if ((c + 1) * CELL < -zBehind) cells.delete(c);
    },
    /** Startplatz auf einem Trail: Mitte ohne Hindernis im Umkreis von 4 m, lieber zurück als vor. */
    respawnAt(s, ahead = false, path = trails[0]) {
      if (!path || path.virtual) { path = trails[0]; s = 5; }
      path.ensure(s + 60);
      const clear = (q) => !path.features.some((f) => q + 4.5 >= f.s0 && q - 4.5 <= f.s1);
      let back = clamp(s, 0, path.end);
      while (!ahead && back > Math.max(0, s - 80) && !clear(back)) back -= 0.5;
      let r = back;
      if (!clear(back)) { r = s; while (!clear(r) && r < path.end) r += 0.5; }
      const p = path.at(r);
      return { s: r, x: p.x, z: p.z, heading: p.heading, path };
    },
  };
  return api;
}

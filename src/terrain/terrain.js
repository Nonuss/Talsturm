// Gelände um den Trail (Entwurf 5.1) mit der Schnittstelle, die src/bike/physics.js erwartet.
// Aufbau: Der Hang fällt nur mit z und folgt der Trailhöhe (so liegen alle Kehrenschenkel auf demselben Hang).
// Der Trail ist flach in den Hang geschnitten (plus Anlieger-Neigung und Hindernisse), Umfahrungen verbreitern ihn.
// Außerhalb geht die Fläche über 2,5 m weich in den Hang über; weiter weg kommt sanftes Relief dazu, ab 140 m von der
// Talachse steigen die Flanken an (valley.js).
import { clamp, smoothstep, fbm, mulberry32 } from '../mathutil.js';
import { featureDy, bypassAt, nearFeature } from '../trail/features.js';
import { skyRise } from '../trail/skyway.js';
import { GROUND } from '../bike/physics.js';
import { valleyRise } from './valley.js';
import { branchesAt } from '../trail/branch.js';
import { paletteAt } from '../trail/biome.js';
import { FORMS, FORM_NAMES, ALM, ALM_K } from './forms.js';
import { canyonRise } from './canyon.js';
import { makeRivers } from './river.js';
import { makeVillages } from './village.js';
import { featureRocks } from './ledgerocks.js';
import { makeParkTerrain, parkHill } from './parkterrain.js';

const BLEND = 2.5;        // Böschung: Übergang vom Trail in den Hang (m)
const FAR = 60;          // ab hier quer zum Trail kein Suchen mehr (sample)
const CELL = 16;         // Bäume werden je 16 m Trail erzeugt
const BUCKET = 8;        // Bäume nach z einsortiert (m)
const CLEAR = 2.5;       // freier Streifen neben dem Fahrbereich (kein Stamm), Noah 8.12.
const EDGE = 8;          // bis hierhin wird der Waldrand nach außen dichter
const TREES = { wald: 1.6, kehren: 1.0, drop: 0.7, platten: 0.5, holz: 1.2, flow: 0.6, sprung: 0.4, alm: 0.08,
  grat: 0, schneise: 0.25, forstweg: 0.6, ziel: 0.02 };   // grat bis ziel: Rennstrecke
// Steine (seit 8.12. hier statt in scatter.js, damit sie Hindernisse sind): Modell, Umriss und Höhe bei Größe 1 aus models.glb
const ROCKS = ['RockA', 'RockB', 'RockC', 'RockD', 'RockE', 'RockF'];
const ROCK_R = [1.47, 2.04, 1.09, 1.06, 1.65, 2.4], ROCK_TOP = [0.94, 1.45, 0.81, 1.53, 1.06, 1.02];
const ROCK_N = { wald: 4, kehren: 6, drop: 8, platten: 14, holz: 3, flow: 2, sprung: 2, alm: 3, grat: 12, schneise: 2, forstweg: 3, ziel: 2 };   // je 64 m

/** Relief des Hangs abseits des Trails über der Trailhöhe p.y (p = Trailpunkt auf Höhe z): sanfte Wellen
 *  (in Kehren schwächer, weich über ±20 m) plus Talflanken. Weit weg vom Trail ist die Höhe p.y + hillRelief. */
export function hillRelief(line, p, x, z) {
  if (line.park) return parkHill(x, z) - p.y;   // Bikepark: eigener Berg (parkterrain.js)
  const o = line.valleyOff || 0, pal = paletteAt(line, p.s);
  let v = valleyRise(x, z, o) * pal.flankH;
  // Rotfels (Noah, 10.12.): höhere Flanken, in Stufen wie Tafelberge (flache Bänke, steile Wände)
  if (pal.sand > 0.05 && v > 0) v += (terrace(v, 70) - v) * pal.sand;
  return 1.5 * line.reliefAt(p.s) * (fbm(x / 45 + 100, (z + o) / 45) * 2 - 1) + v;
}
const terrace = (v, S) => { const q = v / S, f = q - Math.floor(q); return (Math.floor(q) + smoothstep(0.55, 1, f)) * S; };

export function makeTerrain(line) {
  if (line.park) return makeParkTerrain(line);
  // Lage zum Trail: Strecke, seitlicher Abstand, Abstand außerhalb des Fahrbereichs (Trail plus Umfahrung)
  // Mit Gabelungen gilt der nähere Weg (Hauptlinie oder Zweig); W.path ist der Weg, s und u gelten auf ihm
  const whereOn = (path, n) => {
    const p = path.at(n.s), w = p.width / 2;
    let uL = -w, uR = w;
    const b = bypassAt(path, n.s);
    if (b) { uR = Math.max(w, b.right); uL = -Math.max(w, b.left); }
    const out = n.u > uR ? n.u - uR : n.u < uL ? uL - n.u : 0;
    return { s: n.s, u: n.u, p, uL, uR, out, path };
  };
  const where = (x, z) => {
    const n = line.nearest(x, z);
    let W = whereOn(line, n);
    if (!line.branches) return W;
    line.ensure(n.s + 30);   // Zweige dieses Abschnitts sind geplant, bevor jemand nach ihnen fragt
    for (const br of branchesAt(line, z)) {
      const m = br.nearest(x, z);
      if (m.s <= 0 || m.s >= br.end) continue;
      const B = whereOn(br, m);
      // außerhalb: der nähere Weg; auf beiden (Gabel): der, dessen Mitte näher ist (wie locate in branch.js)
      if (B.out < W.out || (B.out === 0 && W.out === 0 && Math.abs(B.u) < Math.abs(W.u))) { B.alt = W; W = B; }
      else if (!W.alt) W.alt = B;
    }
    return W;
  };
  // Hang: Trailhöhe als Funktion von z, dazu Relief abseits des Trails (in steilen Kehren schwächer) und Canyonwände
  const rawHill = (x, z, out) => {
    const p = line.at(line.sAtZ(z)), c = canyonRise(line, p.s, out, x - p.x, x, z);
    if (out < 3) return p.y + c;
    return p.y + hillRelief(line, p, x, z) * smoothstep(3, 15, out) + c;
  };
  // unter Dorfgebäuden wird der Hang eben (village.js); Flüsse rechnen mit dem Hang ohne Dörfer
  const hill = (x, z, out) => villages.flat(x, z, rawHill(x, z, out));
  const rivers = makeRivers(line, where, rawHill);
  /** Steht x, z an oder auf einer Canyonwand oder im Fluss? (dort keine Bäume, Steine, Türme) */
  const onWall = (x, z, out) => { const p = line.at(line.sAtZ(z)); return canyonRise(line, p.s, out, x - p.x, x, z) > 0.3 || rivers.inside(x, z); };
  const villages = makeVillages(line, {
    rawHill, where, onWall,
    wet: (x, z, out) => { rivers.carve(x, z, 0, out); return rivers.out.wet > 0; },
    addRock: (r) => addRock(r),
  });
  const heightAt = (x, z, W, F) => {
    const uc = clamp(W.u, W.uL, W.uR);
    const P = W.p.y + W.p.xs * clamp(uc, -W.p.width / 2, W.p.width / 2) + F.dy;
    // Kanten (Drops, Stufen, Rinnen) tragen den Hang daneben mit (F.hdy), so entsteht ein Felsband statt eines Grabens
    const h = W.out <= 0 ? P : P + (hill(x, z, W.out) + (F.hdy || 0) - P) * smoothstep(0, BLEND, W.out);
    const hr = rivers.carve(x, z, h, W.out);   // Flussbett abseits der Wege
    return F.cut ? Math.min(hr, h - F.cut * Math.max(0, h - F.fy)) : hr;   // Schlucht oder Fluss unter einer Lücke
  };
  // an der Gabel springt die Wahl des Wegs: dort beide Höhen weich mischen, sonst bleibt eine kleine Kante
  const height = (x, z) => {
    const W = where(x, z), h = heightAt(x, z, W, featureDy(W.path, W.s, W.u)), A = W.alt;
    if (!A || (W.out === 0) !== (A.out === 0)) return h;   // auf dem gewählten Weg bleibt seine Höhe
    const on = W.out === 0, gap = on ? Math.abs(A.u) - Math.abs(W.u) : A.out - W.out;
    if (gap >= 0.6) return h;
    const k = 0.5 * (1 - smoothstep(0, 0.6, gap)) * (on ? 1 : smoothstep(0, 0.3, W.out));
    return h + (heightAt(x, z, A, featureDy(A.path, A.s, A.u)) - h) * k;
  };
  const ground = (x, z, y) => {
    const W = where(x, z);
    // Brücken über Lücken reichen bis 1 m über den Fahrbereich hinaus (nur wo eine Umfahrung liegt), der Hochpfad 0,7 m
    if (W.out <= 0 || (W.out <= 1 && W.uR - W.uL > W.p.width + 0.01)) {
      const f = featureDy(W.path, W.s, W.u);
      if (f.deck !== null) {
        const top = W.p.y + f.deck;
        if (y >= top - 0.3) return top;
      }
    }
    return height(x, z);
  };

  // Bäume: je Trailstück zufällig gestreut, mindestens CLEAR neben dem Fahrbereich, nach z einsortiert
  const trees = [], buckets = new Map(), cells = new Set(), rocks = [], rBuckets = new Map();
  const trailDist = (x, z) => where(x, z).out;
  /** Freier Platz für Bäume, Steine, Pflanzen: min Meter außerhalb des Fahrbereichs, an Hindernissen mindestens 2 m. */
  const placeOk = (x, z, min) => {
    const W = where(x, z);
    return W.out >= min && (W.out >= 2 || !nearFeature(W.path, W.s, 2)) && !onWall(x, z, W.out) && !villages.blocked(x, z, 0.5);
  };
  let memoZ = NaN, memoX = 0;
  /** Hochpfad, dessen Steg bei s liegt (Hauptlinie), sonst null. */
  const skyAt = (s) => {
    line.ensure(s);
    const F = line.features;
    let lo = 0, hi = F.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (F[m].s0 <= s) lo = m + 1; else hi = m; }
    const f = F[lo - 1];
    return f && f.type === 'sky' && s <= f.sLip + 3 ? f : null;
  };
  function cell(c) {
    if (cells.has(c)) return;
    cells.add(c);
    const rnd = mulberry32(line.seed * 4099 + c * 2654435 + 11);
    const s0 = c * CELL, kind = line.zoneAt(s0 + CELL / 2).kind, pal = paletteAt(line, s0 + CELL / 2);
    const n = Math.round(CELL * TREES[kind] * pal.trees * (0.6 + rnd() * 0.8));
    for (let k = 0; k < n; k++) {
      const s = s0 + rnd() * CELL, p = line.at(s);
      const u = (rnd() < 0.5 ? -1 : 1) * (p.width / 2 + CLEAR + Math.pow(rnd(), 1.3) * 35);
      const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u, keep = rnd();
      // Abstand zum ganzen Fahrbereich (auch zu anderen Kehrenschenkeln und Umfahrungen), Waldrand licht
      const out = where(x, z).out;
      if (out < CLEAR || keep > 0.1 + 0.9 * smoothstep(CLEAR, EDGE, out) || onWall(x, z, out)) continue;
      if (inBuilding(x, z) || villages.blocked(x, z, 9)) continue;   // Höfe stehen auf einer Lichtung
      const t = { x, z, r: 0.18 + rnd() * 0.22, h: (14 + rnd() * 16) * pal.treeH };
      const sk = skyAt(s);
      if (sk) {   // Hochpfad: daneben junge Bäume, deren Kronen unter dem Steg bleiben, weiter weg wieder höhere
        if (out < 4) continue;
        const H = skyRise(line, sk, s);
        t.h = Math.min(t.h, Math.max(3.5 + rnd() * 1.5, H - 0.6 + Math.max(0, out - 6) * 0.9));
        t.r = Math.min(t.r, 0.06 + t.h * 0.025);
      }
      trees.push(t);
      const key = Math.floor(z / BUCKET);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(t);
    }
    // Steine: ganzer Umriss mindestens 0,3 m neben dem Fahrbereich (auch neben anderen Kehrenschenkeln), Kollision wie Fels
    const rr = mulberry32(line.seed * 6151 + c * 7919 + 5), nR = (ROCK_N[kind] ?? 2) * pal.rocks * CELL / 64;
    const cnt = Math.floor(nR) + (rr() < nR % 1 ? 1 : 0);
    for (let k = 0; k < cnt; k++) {
      const v = Math.floor(rr() * 6), sc = 0.35 + rr() * 0.75, R = ROCK_R[v] * sc;
      const s = s0 + rr() * CELL, p = line.at(s), side = rr() < 0.5 ? -1 : 1;
      const u = side * (p.width / 2 + R + 0.5 + Math.pow(rr(), 1.5) * 7), rot = rr() * Math.PI * 2;
      const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
      const W = where(x, z);
      // nahe Hindernissen und Umfahrungs-Ausfahrten sowie in und 30 m nach Mega-Linien (schnell) 2 m Platz
      const fast = kind === 'mega' || line.zoneAt(s).kind === 'mega' || line.zoneAt(Math.max(0, s - 30)).kind === 'mega';
      if (W.out < R + 0.3 || (W.out < R + 2 && (fast || nearFeature(W.path, W.s, 8))) || onWall(x, z, W.out) || villages.blocked(x, z, R + 0.5)) continue;
      let ok = true;
      for (let j = 0; j < 8 && ok; j++) { const a = j * Math.PI / 4; ok = where(x + Math.cos(a) * R, z + Math.sin(a) * R).out >= 0.3; }
      if (!ok) continue;
      const y = height(x, z);
      const r = { m: ROCKS[v], v, x, z, y, rot, scale: sc, R, cr: R * 0.75, top: y + ROCK_TOP[v] * sc * 0.9 };
      rocks.push(r);
      const key = Math.floor(z / BUCKET);
      if (!rBuckets.has(key)) rBuckets.set(key, []);
      rBuckets.get(key).push(r);
    }
    // Felsen an Kanten und Steinfeldern (eigener Zufall, die übrigen Steine bleiben gleich)
    const rq = mulberry32(line.seed * 7333 + c * 31337 + 21);
    for (const q of featureRocks(line, s0, s0 + CELL, rq, height, ROCK_R, ROCK_TOP)) {
      const W = where(q.x, q.z);
      if (W.out < q.R * 0.75 + 0.3 || onWall(q.x, q.z, W.out) || villages.blocked(q.x, q.z, q.R + 0.5)) continue;
      let ok = true;
      for (let j = 0; j < 8 && ok; j++) { const a = j * Math.PI / 4; ok = where(q.x + Math.cos(a) * q.R, q.z + Math.sin(a) * q.R).out >= 0.15; }
      if (!ok) continue;
      const y = height(q.x, q.z) - (q.ledge ? 0.15 * q.sc : 0);
      addRock({ m: ROCKS[q.v], v: q.v, x: q.x, z: q.z, y, rot: rq() * Math.PI * 2, scale: q.sc, R: q.R, cr: q.R * 0.75, top: y + ROCK_TOP[q.v] * q.sc * 0.9 });
    }
    // Rotfels: Sandsteintürme und Tafelblöcke abseits des Trails (eigener Zufall, Steine bleiben gleich), Hindernis wie Fels
    if (pal.sand > 0.3) {
      const rf = mulberry32(line.seed * 3301 + c * 104729 + 9), nF = 4.5 * pal.sand * CELL / 64;
      const cntF = Math.floor(nF) + (rf() < nF % 1 ? 1 : 0);
      for (let k = 0; k < cntF; k++) {
        const v = Math.floor(rf() * FORM_NAMES.length), m = FORM_NAMES[v], F = FORMS[m], sc = 0.8 + rf() * 0.9, R = F.R * sc;
        const s = s0 + rf() * CELL, p = line.at(s), side = rf() < 0.5 ? -1 : 1, rot = rf() * Math.PI * 2;
        const u = side * (p.width / 2 + R + 6 + Math.pow(rf(), 1.4) * 50);
        const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
        const oF = where(x, z).out;
        if (oF < R + 5 || onWall(x, z, oF)) continue;
        let ok = true, y = height(x, z);
        for (let j = 0; j < 8 && ok; j++) {
          const a = j * Math.PI / 4, qx = x + Math.cos(a) * R * 1.5, qz = z + Math.sin(a) * R * 1.5;
          ok = where(qx, qz).out >= 3;
          if (j % 2 === 0) y = Math.min(y, height(x + Math.cos(a) * R, z + Math.sin(a) * R));
        }
        if (!ok) continue;
        const r = { m, v, x, z, y, rot, scale: sc, R, cr: Math.min(4.5, R * 0.9), top: y + F.H * sc };
        rocks.push(r);
        const key = Math.floor(z / BUCKET);
        if (!rBuckets.has(key)) rBuckets.set(key, []);
        rBuckets.get(key).push(r);
      }
    }
    // Almen (15.12.): Heustadel, Hütten, Heumandl und Schrägzäune auf Wiesen, nicht in Rotfels; Hindernis wie Fels
    const ak = ALM_K[kind] || 0;
    if (ak > 0 && pal.sand < 0.3 && pal.meadow > 0.4) almCell(c, s0, ak);
  }
  const addRock = (r) => {
    rocks.push(r);
    const key = Math.floor(r.z / BUCKET);
    if (!rBuckets.has(key)) rBuckets.set(key, []);
    rBuckets.get(key).push(r);
  };
  const inBuilding = (x, z) => {
    const k = Math.floor(z / BUCKET);
    for (let j = k - 1; j <= k + 1; j++) for (const r of rBuckets.get(j) || []) if (r.bld && Math.hypot(r.x - x, r.z - z) < r.R + 1.2) return true;
    return false;
  };
  const clearTrees = (x, z, R) => {
    const k = Math.floor(z / BUCKET);
    for (let j = k - 1; j <= k + 1; j++) {
      const list = buckets.get(j);
      if (!list) continue;
      for (let i = list.length - 1; i >= 0; i--) {
        const t = list[i];
        if (Math.hypot(t.x - x, t.z - z) < R + 1.2) { list.splice(i, 1); const a = trees.indexOf(t); if (a >= 0) trees.splice(a, 1); }
      }
    }
  };
  function almCell(c, s0, ak) {
    const ra = mulberry32(line.seed * 2753 + c * 15485863 + 3);
    const spot = (R, u0, spread) => {
      const s = s0 + ra() * CELL, p = line.at(s), side = ra() < 0.5 ? -1 : 1;
      const u = side * (p.width / 2 + R + u0 + Math.pow(ra(), 1.3) * spread);
      return { s, p, side, u, x: p.x + Math.cos(p.heading) * u, z: p.z + Math.sin(p.heading) * u };
    };
    const free = (x, z, R, min) => {
      const W = where(x, z);
      if (W.out < R + min || onWall(x, z, W.out) || inBuilding(x, z) || villages.blocked(x, z, R + 1)) return false;
      for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; if (where(x + Math.cos(a) * R, z + Math.sin(a) * R).out < min) return false; }
      return true;
    };
    const ground0 = (x, z, R) => {
      let y = height(x, z), m = y;
      for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + 0.6; m = Math.min(m, height(x + Math.cos(a) * R * 0.7, z + Math.sin(a) * R * 0.7)); }
      return (y + m) / 2 - 0.1;
    };
    // Heustadel und Almhütten stehen seit 16.12. nur noch in den Dörfern (village.js, Noah: „vereinzelt“)
    ra(); ra();
    if (ra() < 0.15 * ak) {   // zwei bis vier Heumandl beieinander
      const A = ALM.AlmHeu, P = spot(1, 4, 22), n = 2 + Math.floor(ra() * 3);
      for (let k = 0; k < n; k++) {
        const x = P.x + (ra() - 0.5) * 6, z = P.z + (ra() - 0.5) * 6;
        if (!free(x, z, A.R, 3)) continue;
        const y = height(x, z) - 0.05;
        clearTrees(x, z, A.R);
        addRock({ m: 'AlmHeu', v: 0, x, z, y, rot: ra() * 6.28, scale: 0.85 + ra() * 0.3, R: A.R, cr: A.cr, top: y + A.H, bld: true, type: 'huette' });
      }
    }
    if (ra() < 0.1 * ak) {   // Schrägzaun entlang des Trails, Stück für Stück zu 3 m
      const side = ra() < 0.5 ? -1 : 1, off = 3.5 + ra() * 2, n = 3 + Math.floor(ra() * 5);
      let s = s0 + ra() * CELL;
      for (let k = 0; k < n; k++, s += 3) {
        const p = line.at(s), u = side * (p.width / 2 + off), x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
        if (!free(x, z, 1.5, 2.5)) continue;
        const y = height(x, z) - 0.05;
        addRock({ m: 'AlmZaun', v: 0, x, z, y, rot: Math.PI / 2 - p.heading, scale: 1, R: 1.5, cr: 1.5, top: y + 1.2, type: 'zaun' });
      }
    }
  }
  const treesNear = (z) => {
    const sA = Math.max(0, Math.floor(line.sAtZ(z + 45) / CELL)), sB = Math.ceil(line.sAtZ(z - 45) / CELL);
    for (let c = sA; c <= sB; c++) cell(c);
  };

  return {
    height,
    ground,
    normal: (x, z, y, out) => {
      const e = 0.1;
      const hx = (ground(x + e, z, y) - ground(x - e, z, y)) / (2 * e), hz = (ground(x, z + e, y) - ground(x, z - e, y)) / (2 * e);
      return out.set(-hx, 1, -hz).normalize();
    },
    surface: (x, z) => {
      const W = where(x, z);
      if (W.out > 0.3 && W.out <= 1) { const F = featureDy(W.path, W.s, W.u); if (F.deck !== null) return GROUND.holz; }   // breiter Steg
      const F = featureDy(W.path, W.s, W.u);
      return W.out > 0.3 && !F.face ? GROUND.gras : GROUND[F.surface];
    },
    edge: (x, z) => (where(x, z).out > 0 ? 1 : 0),
    /** Höhe, Abstand außerhalb des Fahrbereichs und Bodenart mit einer einzigen Suche (für den Netzbau). */
    sample: (x, z) => {
      // Schnellweg: Die Linie weicht höchstens 60 Grad von bergab ab, also liegt ein Punkt mehr als 60 m quer neben dem
      // Trailpunkt gleicher Höhe z mindestens 30 m vom Trail weg; dort gilt reiner Hang ohne Suche.
      if (z !== memoZ) { memoZ = z; memoX = line.at(line.sAtZ(z)).x; }   // Netze fragen zeilenweise mit gleichem z
      const dx = Math.abs(x - memoX);
      if (dx > FAR) { const d = dx / 2 - 12; return { h: rivers.carve(x, z, hill(x, z, d), d), d, surf: GROUND.gras, wet: rivers.out.wet }; }
      const W = where(x, z), F = featureDy(W.path, W.s, W.u), h = heightAt(x, z, W, F);
      return { h, d: W.out, surf: F.cut > 0.5 || F.face ? GROUND.fels : W.out > 0.3 ? GROUND.gras : GROUND[F.surface], wet: rivers.out.wet };
    },
    colliders: (z, cb, x) => {
      treesNear(z);
      const k = Math.floor(z / BUCKET);
      for (let j = k - 1; j <= k + 1; j++) {
        const list = buckets.get(j);
        if (list) for (const t of list) if (Math.abs(t.z - z) < 3 && Math.abs(t.x - x) < 3) cb({ x: t.x, z: t.z, r: t.r, type: 'baum' });
        const rl = rBuckets.get(j);
        if (rl) for (const r of rl) if (r.cr && Math.abs(r.z - z) < r.cr + 3 && Math.abs(r.x - x) < r.cr + 3) cb({ x: r.x, z: r.z, r: r.cr, type: r.type || 'fels', top: r.top });
      }
    },
    bounds: (d) => ({ c: line.at(line.sAtZ(-d)).x, u: 120 }),
    meshEnd: () => Infinity,
    centerX: (d) => line.at(line.sAtZ(-d)).x,
    trees,
    rocks,
    villages,
    treesNear,
    trailDist,
    placeOk,
    rivers,
    zoneKindAt: (z) => line.zoneAt(line.sAtZ(z)).kind,
    palAt: (z) => paletteAt(line, line.sAtZ(z)),
    palAtS: (s) => paletteAt(line, s),
    /** Bäume, Eimer und Zellen hinter zBehind (größeres z = bergauf) freigeben. */
    prune(zBehind) {
      let n = 0;
      for (const t of trees) if (t.z <= zBehind) trees[n++] = t;
      trees.length = n;
      n = 0;
      for (const r of rocks) if (r.z <= zBehind) rocks[n++] = r;
      rocks.length = n;
      for (const k of buckets.keys()) if (k * BUCKET > zBehind) buckets.delete(k);
      for (const k of rBuckets.keys()) if (k * BUCKET > zBehind) rBuckets.delete(k);
      const sCut = line.sAtZ(zBehind) - CELL;
      for (const c of cells) if ((c + 1) * CELL < sCut) cells.delete(c);
    },
    /** Startplatz nach Sturz oder Neustart: Trailmitte ohne Hindernis im Umkreis von 4 m, lieber zurück als vor. */
    respawnAt(s, ahead = false, path = line) {   // ahead: nur vorwärts suchen (hinter ein Hindernis); path: Hauptlinie oder Zweig
      line.ensure((path.mainS ? path.mainS(s) : s) + 60);
      const clear = (q) => !path.features.some((f) => q + 4.5 >= f.s0 && q - 4.5 <= f.s1);
      let back = s;
      const long = path.features.find((f) => f.type === 'sky' && s >= f.s0 - 4.5 && s <= f.s1 + 4.5);   // Hochpfad: vor den Steg
      while (!ahead && back > Math.max(0, long ? long.s0 - 30 : s - 80) && !clear(back)) back -= 0.5;   // Wellengruppen sind lang
      let r = back;
      if (!clear(back)) { r = s; while (!clear(r)) r += 0.5; }
      const p = path.at(r);
      return { s: r, x: p.x, z: p.z, heading: p.heading, path };
    },
  };
}

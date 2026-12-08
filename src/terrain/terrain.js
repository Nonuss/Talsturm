// Gelände um den Trail (Entwurf 5.1) mit der Schnittstelle, die src/bike/physics.js erwartet.
// Aufbau: Der Hang fällt nur mit z und folgt der Trailhöhe (so liegen alle Kehrenschenkel auf demselben Hang).
// Der Trail ist flach in den Hang geschnitten (plus Anlieger-Neigung und Hindernisse), Umfahrungen verbreitern ihn.
// Außerhalb geht die Fläche über 2,5 m weich in den Hang über; weiter weg kommt sanftes Relief dazu, ab 140 m von der
// Talachse steigen die Flanken an (valley.js).
import { clamp, smoothstep, fbm, mulberry32 } from '../mathutil.js';
import { featureDy, bypassAt, nearFeature } from '../trail/features.js';
import { GROUND } from '../bike/physics.js';
import { valleyRise } from './valley.js';

const BLEND = 2.5;        // Böschung: Übergang vom Trail in den Hang (m)
const FAR = 60;          // ab hier quer zum Trail kein Suchen mehr (sample)
const CELL = 16;         // Bäume werden je 16 m Trail erzeugt
const BUCKET = 8;        // Bäume nach z einsortiert (m)
const CLEAR = 2.5;       // freier Streifen neben dem Fahrbereich (kein Stamm), Noah 8.12.
const EDGE = 8;          // bis hierhin wird der Waldrand nach außen dichter
const TREES = { wald: 1.6, kehren: 1.0, drop: 0.7, platten: 0.5, holz: 1.2, flow: 0.6, sprung: 0.4, alm: 0.08,
  grat: 0, schneise: 0.25, forstweg: 0.6, ziel: 0.02 };   // grat bis ziel: Rennstrecke

/** Relief des Hangs abseits des Trails über der Trailhöhe p.y (p = Trailpunkt auf Höhe z): sanfte Wellen
 *  (in Kehren schwächer, weich über ±20 m) plus Talflanken. Weit weg vom Trail ist die Höhe p.y + hillRelief. */
export function hillRelief(line, p, x, z) {
  return 1.5 * line.reliefAt(p.s) * (fbm(x / 45 + 100, z / 45) * 2 - 1) + valleyRise(x, z);
}

export function makeTerrain(line) {
  // Lage zum Trail: Strecke, seitlicher Abstand, Abstand außerhalb des Fahrbereichs (Trail plus Umfahrung)
  const where = (x, z) => {
    const n = line.nearest(x, z), p = line.at(n.s), w = p.width / 2;
    let uL = -w, uR = w;
    const b = bypassAt(line, n.s);
    if (b) { uR = Math.max(w, b.right); uL = -Math.max(w, b.left); }
    const out = n.u > uR ? n.u - uR : n.u < uL ? uL - n.u : 0;
    return { s: n.s, u: n.u, p, uL, uR, out };
  };
  // Hang: Trailhöhe als Funktion von z, dazu Relief abseits des Trails (in steilen Kehren schwächer)
  const hill = (x, z, out) => {
    const p = line.at(line.sAtZ(z));
    if (out < 3) return p.y;
    return p.y + hillRelief(line, p, x, z) * smoothstep(3, 15, out);
  };
  const heightAt = (x, z, W, F) => {
    const uc = clamp(W.u, W.uL, W.uR);
    const P = W.p.y + W.p.xs * clamp(uc, -W.p.width / 2, W.p.width / 2) + F.dy;
    if (W.out <= 0) return P;
    return P + (hill(x, z, W.out) - P) * smoothstep(0, BLEND, W.out);
  };
  const height = (x, z) => { const W = where(x, z); return heightAt(x, z, W, featureDy(line, W.s, W.u)); };
  const ground = (x, z, y) => {
    const W = where(x, z);
    if (W.out <= 0) {
      const f = featureDy(line, W.s, W.u);
      if (f.deck !== null) {
        const top = W.p.y + f.deck;
        if (y >= top - 0.3) return top;
      }
    }
    return height(x, z);
  };

  // Bäume: je Trailstück zufällig gestreut, mindestens CLEAR neben dem Fahrbereich, nach z einsortiert
  const trees = [], buckets = new Map(), cells = new Set();
  const trailDist = (x, z) => where(x, z).out;
  /** Freier Platz für Bäume, Steine, Pflanzen: min Meter außerhalb des Fahrbereichs, an Hindernissen mindestens 2 m. */
  const placeOk = (x, z, min) => {
    const W = where(x, z);
    return W.out >= min && (W.out >= 2 || !nearFeature(line, W.s, 2));
  };
  let memoZ = NaN, memoX = 0;
  function cell(c) {
    if (cells.has(c)) return;
    cells.add(c);
    const rnd = mulberry32(line.seed * 4099 + c * 2654435 + 11);
    const s0 = c * CELL, kind = line.zoneAt(s0 + CELL / 2).kind, n = Math.round(CELL * TREES[kind] * (0.6 + rnd() * 0.8));
    for (let k = 0; k < n; k++) {
      const s = s0 + rnd() * CELL, p = line.at(s);
      const u = (rnd() < 0.5 ? -1 : 1) * (p.width / 2 + CLEAR + Math.pow(rnd(), 1.3) * 35);
      const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u, keep = rnd();
      // Abstand zum ganzen Fahrbereich (auch zu anderen Kehrenschenkeln und Umfahrungen), Waldrand licht
      const out = where(x, z).out;
      if (out < CLEAR || keep > 0.1 + 0.9 * smoothstep(CLEAR, EDGE, out)) continue;
      const t = { x, z, r: 0.18 + rnd() * 0.22, h: 14 + rnd() * 16 };
      trees.push(t);
      const key = Math.floor(z / BUCKET);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(t);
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
      return W.out > 0.3 ? GROUND.gras : GROUND[featureDy(line, W.s, W.u).surface];
    },
    edge: (x, z) => (where(x, z).out > 0 ? 1 : 0),
    /** Höhe, Abstand außerhalb des Fahrbereichs und Bodenart mit einer einzigen Suche (für den Netzbau). */
    sample: (x, z) => {
      // Schnellweg: Die Linie weicht höchstens 60 Grad von bergab ab, also liegt ein Punkt mehr als 60 m quer neben dem
      // Trailpunkt gleicher Höhe z mindestens 30 m vom Trail weg; dort gilt reiner Hang ohne Suche.
      if (z !== memoZ) { memoZ = z; memoX = line.at(line.sAtZ(z)).x; }   // Netze fragen zeilenweise mit gleichem z
      const dx = Math.abs(x - memoX);
      if (dx > FAR) { const d = dx / 2 - 12; return { h: hill(x, z, d), d, surf: GROUND.gras }; }
      const W = where(x, z), F = featureDy(line, W.s, W.u);
      return { h: heightAt(x, z, W, F), d: W.out, surf: W.out > 0.3 ? GROUND.gras : GROUND[F.surface] };
    },
    colliders: (z, cb, x) => {
      treesNear(z);
      const k = Math.floor(z / BUCKET);
      for (let j = k - 1; j <= k + 1; j++) {
        const list = buckets.get(j);
        if (list) for (const t of list) if (Math.abs(t.z - z) < 3 && Math.abs(t.x - x) < 3) cb({ x: t.x, z: t.z, r: t.r, type: 'baum' });
      }
    },
    bounds: (d) => ({ c: line.at(line.sAtZ(-d)).x, u: 120 }),
    meshEnd: () => Infinity,
    centerX: (d) => line.at(line.sAtZ(-d)).x,
    trees,
    treesNear,
    trailDist,
    placeOk,
    zoneKindAt: (z) => line.zoneAt(line.sAtZ(z)).kind,
    /** Bäume, Eimer und Zellen hinter zBehind (größeres z = bergauf) freigeben. */
    prune(zBehind) {
      let n = 0;
      for (const t of trees) if (t.z <= zBehind) trees[n++] = t;
      trees.length = n;
      for (const k of buckets.keys()) if (k * BUCKET > zBehind) buckets.delete(k);
      const sCut = line.sAtZ(zBehind) - CELL;
      for (const c of cells) if ((c + 1) * CELL < sCut) cells.delete(c);
    },
    /** Startplatz nach Sturz oder Neustart: Trailmitte ohne Hindernis im Umkreis von 4 m, lieber zurück als vor. */
    respawnAt(s, ahead = false) {   // ahead: nur vorwärts suchen (hinter ein Hindernis)
      line.ensure(s + 60);
      const clear = (q) => !line.features.some((f) => q + 4.5 >= f.s0 && q - 4.5 <= f.s1);
      let back = s;
      while (!ahead && back > Math.max(0, s - 30) && !clear(back)) back -= 0.5;
      let r = back;
      if (!clear(back)) { r = s; while (!clear(r)) r += 0.5; }
      const p = line.at(r);
      return { s: r, x: p.x, z: p.z, heading: p.heading };
    },
  };
}

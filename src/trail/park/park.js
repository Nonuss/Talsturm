// Scirotrail: Achse des Bergs (ParkLine, unsichtbar, x = 0, zugleich Gondeltrasse) und Trails (ParkTrail).
// Die Achse hat die Schnittstelle von TrailLine, damit Gelände-Stücke, Fernsicht und Welt an ihr entlang laufen.
// Ein Trail hat die Schnittstelle eines Zweigs (branch.js): X Z Y H K XS je Meter, Abschnitte aus den Etappen des Plans,
// Hindernisse werden je Abschnitt erst gesetzt, wenn jemand dort fragt (featureDy ruft ensure).
import { clamp, smoothstep, mulberry32 } from '../../mathutil.js';
import { easeTurn, KIND_SPEC } from '../line.js';
import { placeFeatures, vEq } from '../features.js';
import { nearestOn } from '../branch.js';
import { PROFILE, END, PLAZAS, TRAILS, INNER, HALF } from './plan.js';

const DEG = Math.PI / 180;
// größte Abweichung von der Falllinie und Kurvenradius je Art
const HMAX = { alm: 66, flow: 62, sprung: 50, mega: 44, wald: 60, kehren: 62, platten: 56, drop: 52, holz: 52 };
const RAD = { alm: 18, flow: 13, sprung: 22, mega: 30, wald: 8, kehren: 7, platten: 12, drop: 12, holz: 14 };
const WIDTH = { alm: 3.2, flow: 2.6, sprung: 3.0, mega: 3.6, wald: 1.5, kehren: 2.2, platten: 2.4, drop: 1.8, holz: 1.3 };

/** Gefälle der Achse bei s. Zwischen Steilstufe und Bank fließt es über ±75 m und mit weniger Gegensatz
 *  (Noah, 19.12.: ein wilder Berg, der gezähmt wurde, nicht steil, gerade, steil); an Plätzen bleibt der Übergang kurz.
 *  Jedes Teilstück zwischen zwei Plätzen fällt so viel wie vorher, damit Plätze und Lifte ihre Höhe behalten. */
const soft = (g) => (g >= 0.15 ? 0.25 + (g - 0.25) * 0.6 : g);   // 0,38 wird 0,33, 0,17 wird 0,2 (danach je Teilstück skaliert)
function rawGrade(s, tame) {
  let i = 0;
  while (s > PROFILE[i][0]) i++;
  const val = (k) => (tame ? soft(PROFILE[k][1]) : PROFILE[k][1]);
  const hw = (a, b) => (tame && PROFILE[a][1] >= 0.15 && PROFILE[b][1] >= 0.15 ? 75 : 25);
  const g = val(i);
  if (i > 0) { const w = hw(i - 1, i), e = PROFILE[i - 1][0]; if (s < e + w) return val(i - 1) + (g - val(i - 1)) * smoothstep(e - w, e + w, s); }
  if (i < PROFILE.length - 1) { const w = hw(i, i + 1), e = PROFILE[i][0]; if (s > e - w) return g + (val(i + 1) - g) * smoothstep(e - w, e + w, s); }
  return g;
}
const LEGS = [PLAZAS.gipfel.s, PLAZAS.mittel.s, PLAZAS.lichtung.s, PLAZAS.tal.s];
const LEGK = LEGS.slice(1).map((b, k) => {
  let o = 0, n = 0;
  for (let s = LEGS[k]; s < b; s += 0.5) { o += rawGrade(s, false); n += rawGrade(s, true); }
  return o / n;
});
export function profileGrade(s) {
  let k = 0;
  while (k < LEGK.length - 1 && s >= LEGS[k + 1]) k++;
  return rawGrade(s, true) * (s >= LEGS[0] && s < LEGS[3] ? LEGK[k] : 1);
}

// Höhe der Achse je Meter (s = 0 ist der Gipfel, Höhe 0)
const AY = new Float64Array(END + 2);
for (let s = 1; s <= END + 1; s++) AY[s] = AY[s - 1] - profileGrade(s - 0.5);
export function axisY(s) {
  if (s <= 0) return -0.35 * Math.pow(Math.max(0, -s - 10), 1.15);   // hinter dem Gipfel fällt der Grat ab
  if (s >= END) return AY[END] - 0.03 * (s - END);
  const i = Math.floor(s), f = s - i;
  return AY[i] + (AY[i + 1] - AY[i]) * f;
}

/** Ebene Plätze: Höhe der Achse in ihrer Mitte, weicher Rand über 25 m. Gibt die Hanghöhe y an x, s geändert zurück. */
export function plazaFlat(x, s, y) {
  for (const P of Object.values(PLAZAS)) {
    const d = Math.hypot(x - P.x, s - P.s);
    if (d > P.r + 25) continue;
    y += (P.y - y) * (1 - smoothstep(P.r, P.r + 25, d));
  }
  return y;
}
for (const P of Object.values(PLAZAS)) P.y = axisY(P.s);

/** Grundhang ohne Relief (nahe den Trails gilt er genau): Achsenhöhe bei gleichem s, Plätze eben. */
export const baseHill = (x, s) => plazaFlat(x, s, axisY(s));

export class ParkTrail {
  constructor(def, idx) {
    Object.assign(this, { id: def.id, name: def.name, diff: def.diff, from: def.from, to: def.to });
    this.seed = 7001 + idx * 131;
    this.isPark = true;
    this.features = [];
    this.featZone = -1;
    this._placing = false;
    this._build(def);
  }

  _build(def) {
    const P0 = PLAZAS[def.from], P1 = PLAZAS[def.to];
    const X = [P0.x], S = [P0.s], H = [0], zoneOf = [0];
    const pts = [];
    def.legs.forEach(([kind, list], li) => { for (const p of list) pts.push({ x: p[0], s: p[1], li, kind }); });
    pts.push({ x: P1.x, s: P1.s, li: def.legs.length - 1, kind: def.legs[def.legs.length - 1][0], last: true });
    const c = { kk: 0 };
    let k = 0, x = P0.x, s = P0.s;
    let h = clamp(Math.atan2(pts[0].x - x, pts[0].s - s), -HMAX[pts[0].kind] * DEG, HMAX[pts[0].kind] * DEG);
    H[0] = h;
    for (let n = 0; n < 20000; n++) {
      const T = pts[k], kind = T.kind;
      // Ziel erreicht: vorbei (in s) oder nah genug; die letzte Etappe endet in der Mitte des Zielplatzes
      if (T.last ? Math.hypot(T.x - x, T.s - s) < P1.r * 0.45 || s >= T.s : s >= T.s - 2 || Math.hypot(T.x - x, T.s - s) < RAD[kind] * 0.7) {
        if (T.last) break;
        k++; continue;
      }
      const lim = HMAX[kind] * DEG;
      const want = clamp(Math.atan2(T.x - x, Math.max(0.5, T.s - s)), -lim, lim);
      const h1 = h + easeTurn(c, want - h, RAD[kind]), hm = (h + h1) / 2;
      x += Math.sin(hm); s += Math.cos(hm); h = h1;
      X.push(x); S.push(s); H.push(h); zoneOf.push(pts[k].li);
    }
    const n = X.length;
    this.X = X; this.Z = S.map((v) => -v); this.H = H; this.SM = S;
    this.fin = this.end = n - 1;
    // Abschnitte aus den Etappen
    this.zones = []; this.zp = [];
    for (let i = 0; i < n; i++) {
      const li = zoneOf[i], last = this.zones[this.zones.length - 1];
      if (last && last.li === li) { last.s1 = i + 1; continue; }
      if (last) last.s1 = i;
      const kind = def.legs[li][0];
      this.zones.push({ i: this.zones.length, li, kind, diff: def.diff === 'gruen' ? 'blau' : def.diff, name: def.name, trail: this, s0: i, s1: i + 1 });
      this.zp.push({ width: WIDTH[kind] * (def.diff === 'gruen' ? 1.2 : 1), relief: 1 });
    }
    for (const z of this.zones) z.len = z.s1 - z.s0;
    // Höhe: Grundhang bei gleichem x, s, über ±12 m geglättet (die Enden liegen auf den Plätzen)
    const yb = X.map((xx, i) => baseHill(xx, S[i])), Y = [];
    for (let i = 0; i < n; i++) {
      const r = Math.min(12, i, n - 1 - i);
      let sum = 0;
      for (let j = i - r; j <= i + r; j++) sum += yb[j];
      Y.push(sum / (2 * r + 1));
    }
    this.Y = Y;
    this.K = H.map((_, i) => (H[Math.min(n - 1, i + 1)] - H[Math.max(0, i - 1)]) / 2);
    // Anlieger: Querneigung aus Krümmung und Tempo, über ±4 m gemittelt
    const raw = H.map((_, i) => this._bankRaw(i)), XS = [], BK = [];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = -4; j <= 4; j++) sum += raw[clamp(i + j, 0, n - 1)];
      const bk = clamp(sum / 9, -35 * DEG, 35 * DEG);
      BK.push(Math.abs(bk)); XS.push(-Math.tan(bk));
    }
    this.XS = XS; this.BK = BK;
    // Auf den Plätzen keine Hindernisse
    const onPlaza = (i, P) => Math.hypot(X[i] - P.x, S[i] - P.s) < P.r + 12;
    let a = 0, b = n - 1;
    while (a < n - 1 && onPlaza(a, P0)) a++;
    while (b > 0 && onPlaza(b, P1)) b--;
    this.blocks = [[-50, a + 15], [b - 15, n + 50]];
    // Trail-Streifen beginnen und enden 3 m im Platz (der Platz selbst ist Kies im Gelände)
    const inP = (i, P) => Math.hypot(X[i] - P.x, S[i] - P.s) < P.r - 3;
    let sa = 0, sb = n - 1;
    while (sa < n - 1 && inP(sa, P0)) sa++;
    while (sb > 0 && inP(sb, P1)) sb--;
    this.stripA = sa; this.stripB = sb;
  }

  _bankRaw(i) {
    const z = this.zoneAt(i), K = KIND_SPEC[z.kind];
    if (!K.berm) return 0;
    const kap = this.K[i], v = z.kind === 'kehren' ? 4 : clamp(vEq(this.gradeAt(i)), 5, 9);
    return Math.sign(kap) * Math.min(Math.atan((v * v * Math.abs(kap)) / 9.81), 35 * DEG) * smoothstep(0.03, 0.05, Math.abs(kap));
  }

  _zoneIdx(t) {
    const Z = this.zones;
    let lo = 0, hi = Z.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (Z[m].s1 <= t) lo = m + 1; else hi = m; }
    return lo;
  }
  zoneAt(t) { return this.zones[this._zoneIdx(clamp(t, 0, this.end))]; }
  /** Breite mit weichem Übergang über ±5 m an Abschnittsgrenzen. */
  widthAt(t) {
    t = clamp(t, 0, this.end);
    const i = this._zoneIdx(t), z = this.zones[i], v = this.zp[i].width;
    if (i > 0 && t < z.s0 + 5) return this.zp[i - 1].width + (v - this.zp[i - 1].width) * smoothstep(z.s0 - 5, z.s0 + 5, t);
    if (i < this.zones.length - 1 && t > z.s1 - 5) return v + (this.zp[i + 1].width - v) * smoothstep(z.s1 - 5, z.s1 + 5, t);
    return v;
  }
  reliefAt() { return 1; }
  gradeAt(t) {
    const i = clamp(Math.floor(t) - 5, 0, this.end), j = clamp(Math.floor(t) + 5, 0, this.end);
    return j > i ? (this.Y[i] - this.Y[j]) / (j - i) : 0.05;
  }
  slopeAt(t) { return this.gradeAt(t); }
  mainS(t) {
    t = clamp(t, 0, this.end);
    const i = Math.min(Math.floor(t), this.end - 1), f = t - i;
    return this.SM[i] + (this.SM[i + 1] - this.SM[i]) * f;
  }
  at(t) {
    t = clamp(t, 0, this.end);
    const i = Math.min(Math.floor(t), this.end - 1), f = t - i, j = i + 1;
    const L = (A) => A[i] + (A[j] - A[i]) * f, xs = L(this.XS);
    return { s: t, x: L(this.X), z: L(this.Z), y: L(this.Y), heading: L(this.H), width: this.widthAt(t), bank: Math.atan(Math.abs(xs)), xs, zone: this.zoneAt(t) };
  }
  sAtZ(z) {
    const Z = this.Z;
    if (z >= Z[0]) return 0;
    if (z <= Z[this.end]) return this.end;
    let lo = 0, hi = this.end;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Z[m] > z) lo = m; else hi = m; }
    return lo + (Z[lo] - z) / (Z[lo] - Z[hi]);
  }
  /** Nächster Punkt (s ungekürzt: außerhalb 0 bis end liegt man vor oder hinter dem Trail). */
  nearest(x, z) { return nearestOn(this, x, z); }
  /** Hindernisse aller Abschnitte bis t setzen (in Reihenfolge, gleich bei jeder Abfrage-Reihenfolge). */
  ensure(t) {
    if (this._placing) return;
    const zi = this._zoneIdx(clamp(t, 0, this.end));
    if (this.featZone >= zi) return;
    this._placing = true;
    while (this.featZone < zi) {
      const z = this.zones[++this.featZone];
      const fresh = placeFeatures(this, z, this.blocks);
      // dicht folgende Umfahrungen auf dieselbe Seite und im selben Abschnitt zu einer verbinden (kein Zickzack am Drop)
      let prev = null;
      for (let k = this.features.length - 1; k >= 0 && !prev; k--) if (this.features[k].bypass) prev = this.features[k];
      for (const f of fresh) {
        if (!f.bypass) continue;
        if (prev && f.bypass.s0 - prev.bypass.s1 < 20) {
          f.bypass.side = prev.bypass.side;
          if (fresh.includes(prev)) { prev.bypass.s1 = f.bypass.s0; f.bypass.offset = Math.max(f.bypass.offset, prev.bypass.offset); prev.bypass.offset = f.bypass.offset; }
        }
        prev = f;
      }
      this.features.push(...fresh);
    }
    this._placing = false;
  }
}

/** Achse des Bergs: gerade in der Falllinie bei x = 0, Höhe aus PROFILE. Unsichtbar (kein Trail). */
export class ParkLine {
  constructor() {
    this.park = true; this.virtual = true;
    this.seed = 7777; this.desc = { park: 'scirotrail' };
    this.worldSeed = 0; this.valleyOff = 0;
    this.inner = INNER; this.halfW = HALF;
    const n = END + 1;
    this.X = new Float64Array(n); this.Z = Float64Array.from({ length: n }, (_, s) => -s); this.Y = Float64Array.from({ length: n }, (_, s) => axisY(s));
    this.H = new Float64Array(n); this.K = new Float64Array(n); this.XS = new Float64Array(n); this.BK = new Float64Array(n);
    this.fin = END;
    // Bereiche der Achse für Welt und Bäume: oben Alm über der Baumgrenze, Mitte Wald, Plätze offen, unten Wiesen
    const R = [[0, 380, 'alm', 'Gipfel'], [380, 1640, 'wald', 'Bergwald'], [1640, 1780, 'alm', 'Mittelstation'], [1780, 3150, 'wald', 'Talwald'], [3150, 1e9, 'alm', 'Tal']];
    this.zones = R.map(([s0, s1, kind, name], i) => ({ i, kind, diff: 'blau', name, s0, s1, len: s1 - s0 }));
    this.zp = this.zones.map(() => ({ grade: 0.3, width: 0, relief: 1, undul: 0 }));
    this.features = []; this.blocks = [];
    this.trails = TRAILS.map((d, i) => new ParkTrail(d, i));
    // nach Ende sortiert (bergab zuletzt): so findet branchesAt die Trails auf einer Höhe
    this.branches = [...this.trails].sort((a, b) => a.SM[a.end] - b.SM[b.end]);
    this.plazas = PLAZAS;
  }
  ensure() {}
  _zoneIdx(s) { let i = 0; while (this.zones[i].s1 <= s) i++; return i; }
  zoneAt(s) { return this.zones[this._zoneIdx(Math.max(0, s))]; }
  widthAt() { return 0; }
  reliefAt() { return 1; }
  gradeAt(s) { return profileGrade(s); }
  slopeAt(s) { return profileGrade(s); }
  at(s) {
    s = Math.max(0, s);
    return { s, x: 0, z: -s, y: axisY(s), heading: 0, width: 0, bank: 0, xs: 0, zone: this.zoneAt(s) };
  }
  sAtZ(z) { return Math.max(0, -z); }
  nearest(x, z) { return { s: Math.max(0, -z), u: x }; }
  /** Trails, die bei Höhe z liegen (mit Rand). */
  trailsAt(z, margin = 20) {
    const out = [];
    for (const t of this.trails) if (z <= t.Z[0] + margin && z >= t.Z[t.end] - margin) out.push(t);
    return out;
  }
}

export const parkSeedRnd = (k) => mulberry32(7777 * 131 + k);

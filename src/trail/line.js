// Trail-Linie (Entwurf 5.1): Mittellinie mit Abtastwerten je Meter waagrechter Strecke s.
// Je Abschnitt eigene Werte für Gefälle, Breite, Kurvenradius und Richtungswechsel; Anlieger in engen Kurven.
// Die Linie fällt in z streng (Richtung höchstens 60 Grad von bergab), Kehren entstehen als Zickzack.
// Erzeugung lazy und deterministisch: mehr erzeugen ändert nie, was schon da ist.
import { GRADE_K } from './biome.js';
import { mulberry32, clamp, smoothstep } from '../mathutil.js';
import { zoneSequence } from './zones.js';
import { placeFeatures, vEq } from './features.js';
import { planBranch, branchFeatures } from './branch.js';

const DEG = Math.PI / 180;
// Gefälle (Anteil), Breite (m), kleinster Radius (m), Zielrichtungen (Grad) und wie lange sie gelten (m)
// Seit 9.12. (Noah: schneller, keine langen Geraden): steiler, öfter Richtungswechsel; gerade nur die steile
// Sprunglinie mit großen Tables. undul: Wellen im Gefälle (Steilstufen und flachere Bänke), Anteil am Gefälle.
/** Übergangsbogen wie auf echten Wegen (10.12.): die Krümmung wächst und fällt höchstens um 1/(R·EASE) je Meter,
 *  statt von gerade sofort auf vollen Radius zu springen; die Richtung kommt ohne Überschwingen an. c.kk hält die Krümmung. */
export const EASE = 6;
export function easeTurn(c, e, R) {
  const dk = 1 / (R * EASE), a = Math.abs(e), lim = 1 / R;
  if (Math.abs(c.kk || 0) > lim) c.kk = Math.sign(c.kk) * Math.max(lim, Math.abs(c.kk) - 4 * dk);   // aus engerem Abschnitt: rasch auf den neuen Radius
  const w = Math.sign(e) * Math.min(1 / R, Math.sqrt(2 * dk * a) * 0.95, a * 0.5);
  c.kk = (c.kk || 0) + clamp(w - (c.kk || 0), -dk, dk);
  return c.kk;
}

export const KIND_SPEC = {
  flow:    { grade: [0.14, 0.19], width: [2.2, 2.8], radius: 13,  head: [25, 55], seg: [16, 30], berm: true, undul: 0.2, straight: 0.3 },
  sprung:  { grade: [0.17, 0.21], width: [2.6, 3.0], radius: 25,  head: [0, 12],  seg: [50, 80], berm: true, straight: 0.3 },
  wald:    { grade: [0.15, 0.2], width: [1.2, 1.6], radius: 7,   head: [20, 50], seg: [10, 20], undul: 0.25 },
  drop:    { grade: [0.18, 0.23], width: [1.5, 2.0], radius: 15,  head: [10, 30], seg: [30, 45], straight: 0.3 },
  holz:    { grade: [0.11, 0.15], width: [1.0, 1.4], radius: 15,  head: [10, 30], seg: [25, 40] },
  kehren:  { grade: [0.14, 0.17], width: [2.0, 2.6], radius: 7,   head: [52, 52], seg: [20, 28], berm: true, zigzag: true },
  platten: { grade: [0.17, 0.22], width: [2.0, 3.0], radius: 15,  head: [15, 40], seg: [16, 30], undul: 0.25, straight: 0.25 },
  alm:     { grade: [0.13, 0.17], width: [3.0, 4.0], radius: 20,  head: [25, 50], seg: [22, 38], berm: true, undul: 0.4, straight: 0.35 },
  mega:    { grade: [0.24, 0.27], width: [3.2, 4.0], radius: 35,  head: [0, 8],   seg: [60, 100], berm: true, straight: 0.5 },
};
const LAG = 12;       // so weit hinter der Erzeugung gelten Werte als fest (Glättung von Anliegern)

export class TrailLine {
  constructor(seed) {
    this.seed = seed;
    this.desc = { seed };   // Beschreibung für den Hintergrund-Thread (makeLine)
    // Endlos: jede Welt mit eigenen Talflanken und Fernbergen (die Rennstrecke setzt 0)
    this.worldSeed = seed;
    this.valleyOff = 5000 + (seed % 1009) * 997;
    this.zones = [];
    this.zp = [];           // Werte je Abschnitt: grade, width
    this.X = [0]; this.Z = [0]; this.Y = [0]; this.H = [0]; this.K = [0]; this.XS = []; this.BK = [];
    this.raw = 0;           // letzter erzeugter Meter
    this.fin = -1;          // letzter fester Meter
    this.features = [];
    this.featZone = -1;     // Hindernisse bis zu diesem Abschnitt gesetzt
    this.branches = [];     // Gabelungen (branch.js), nach Strecke sortiert
    this.blocks = [];       // Stellen der Hauptlinie ohne Hindernisse (Gabel, Zusammenführung)
    this._placing = false;
    this.ctl = { target: 0, left: 0, sign: 1, zone: -1, rnd: null };
    this._zonesTo(1);
  }

  _zonesTo(n) {
    if (this.zones.length >= n) return;
    this.zones = zoneSequence(this.seed, Math.max(n, this.zones.length * 2, 8));
    for (let i = this.zp.length; i < this.zones.length; i++) {
      const z = this.zones[i], K = KIND_SPEC[z.kind], r = mulberry32(this.seed * 1000003 + i * 7919 + 1);
      // Hochpfad über die Bäume (Noah, 14.12.): in langen Holz- und Waldabschnitten der Wälder, eigener Zufall; dort läuft der Trail gerade
      const sk = mulberry32(this.seed * 7411 + i * 131 + 5)();
      const sky = (z.kind === 'holz' || z.kind === 'wald') && z.biome !== 'rotfels' && z.len >= 230 && sk < (z.kind === 'holz' ? 0.75 : 0.9) ? { w0: z.s0 + 10, w1: Math.min(z.s1 - 5, z.s0 + 260) } : null;
      this.zp.push({ grade: Math.min(0.28, (K.grade[0] + r() * (K.grade[1] - K.grade[0])) * (GRADE_K[z.biome] || 1)), width: K.width[0] + r() * (K.width[1] - K.width[0]), relief: z.kind === 'kehren' ? 0.4 : 1, undul: K.undul || 0, sky });
    }
  }
  _zoneIdx(s) {
    while (this.zones[this.zones.length - 1].s1 <= s) this._zonesTo(this.zones.length + 1);
    let lo = 0, hi = this.zones.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.zones[m].s1 <= s) lo = m + 1; else hi = m; }
    return lo;
  }
  zoneAt(s) { return this.zones[this._zoneIdx(Math.max(0, s))]; }

  /** Gefälle mit weichem Übergang über ±10 m an Abschnittsgrenzen, Breite über ±5 m. */
  _blend(s, key, w) {
    const i = this._zoneIdx(s), z = this.zones[i], v = this.zp[i][key];
    if (i > 0 && s < z.s0 + w) return this.zp[i - 1][key] + (v - this.zp[i - 1][key]) * smoothstep(z.s0 - w, z.s0 + w, s);
    if (s > z.s1 - w) { this._zoneIdx(z.s1 + 1); return v + (this.zp[i + 1][key] - v) * smoothstep(z.s1 - w, z.s1 + w, s); }
    return v;
  }
  gradeAt(s) { return this._blend(s, 'grade', 10); }
  /** Gefälle mit Wellen (Steilstufen und Bänke, rund 70 und 37 m lang); daraus entsteht die Höhe der Linie. */
  slopeAt(s) {
    const a = this._blend(s, 'undul', 20);
    if (!a) return this.gradeAt(s);
    const ph = (this.seed % 997) * 0.37;
    return this.gradeAt(s) * (1 + a * (0.65 * Math.sin(s * 0.0898 + ph) + 0.35 * Math.sin(s * 0.17 + ph * 2.3)));
  }
  widthAt(s) { return this._blend(s, 'width', 5); }
  /** Stärke des Geländereliefs neben dem Trail (in steilen Kehren schwächer), weich über ±20 m. */
  reliefAt(s) { return this._blend(s, 'relief', 20); }

  /** Richtungsregler: neue Zielrichtung je Teilstück, Drehrate höchstens 1/Radius, mit Übergangsbogen. */
  _stepHeading(s, h, x) {
    const zi = this._zoneIdx(s), z = this.zones[zi], K = KIND_SPEC[z.kind], c = this.ctl;
    if (c.zone !== zi) { c.zone = zi; c.rnd = mulberry32(this.seed * 3301 + zi * 104729 + 7); c.left = 0; }
    const r = c.rnd, sky = this.zp[zi].sky;
    if (sky && s >= sky.w0 && s < sky.w1) {   // Hochpfad: gerade Linie in der Richtung, die der Trail gerade hat (höchstens 12 Grad schräg)
      if (!c.sky) { c.sky = true; c.target = clamp(h, -12 * DEG, 12 * DEG); }
      c.left = 0;
      return h + easeTurn(c, c.target - h, K.radius);
    }
    c.sky = false;
    if (c.left <= 0) {
      c.left = K.seg[0] + r() * (K.seg[1] - K.seg[0]);
      if (K.zigzag) c.sign = h > 0 ? -1 : 1;
      else {
        c.sign = r() < 0.75 ? -c.sign : c.sign;
        if (x > 60) c.sign = -1; else if (x < -60) c.sign = 1;
      }
      c.target = K.straight && r() < K.straight && Math.abs(x) < 40 ? clamp(h, -12 * DEG, 12 * DEG) : c.sign * (K.head[0] + r() * (K.head[1] - K.head[0])) * DEG;
    }
    c.left -= 1;
    return h + easeTurn(c, c.target - h, K.radius);
  }

  _generate(n) {
    for (let k = 0; k < n; k++) {
      const s = this.raw, h0 = this.H[s];
      const h1 = this._stepHeading(s, h0, this.X[s]);
      const hm = (h0 + h1) / 2;
      this.X.push(this.X[s] + Math.sin(hm));
      this.Z.push(this.Z[s] - Math.cos(hm));
      this.Y.push(this.Y[s] - this.slopeAt(s + 0.5));
      this.H.push(h1);
      this.raw = s + 1;
    }
    // Krümmung und Anlieger festschreiben, bis LAG Meter hinter der Erzeugung
    const upto = this.raw - LAG;
    for (let s = this.fin + 1; s <= upto; s++) {
      const a = this.H[Math.max(0, s - 1)], b = this.H[s + 1];
      this.K[s] = (b - a) / (s === 0 ? 1 : 2);
      let sum = 0;
      for (let j = -4; j <= 4; j++) sum += this._bankRaw(Math.max(0, s + j));
      const bk = clamp(sum / 9, -35 * DEG, 35 * DEG);
      this.BK[s] = Math.abs(bk);
      this.XS[s] = -Math.tan(bk);
      this.fin = s;
    }
  }
  /** Ungeglättete Querneigung mit Vorzeichen der Kurve (rechts positiv). */
  _bankRaw(s) {
    const z = this.zoneAt(s), K = KIND_SPEC[z.kind];
    if (!K.berm) return 0;
    const kap = (this.H[s + 1] - this.H[Math.max(0, s - 1)]) / (s === 0 ? 1 : 2);
    const v = z.kind === 'kehren' ? 4 : clamp(vEq(this.gradeAt(s)), 5, 9);
    const b = Math.min(Math.atan((v * v * Math.abs(kap)) / 9.81), 35 * DEG) * smoothstep(0.03, 0.05, Math.abs(kap));
    return Math.sign(kap) * b;
  }

  /** Erzeugt Linie und Hindernisse mindestens bis sMax (und bis zum Ende des Abschnitts dort). */
  ensure(sMax) {
    const zi = this._zoneIdx(Math.max(0, sMax));
    const need = this.zones[zi].s1 + 2;
    while (this.fin < need) this._generate(64);
    if (this._placing) return;   // Aufruf aus dem Setzen heraus: nur Linie erzeugen, Reihenfolge der Hindernisse bleibt
    this._placing = true;
    while (this.featZone < zi) {
      const i = ++this.featZone, z = this.zones[i];
      // Gabelung zuerst, dann die Hindernisse der Hauptlinie außerhalb der Stellen, wo der Zweig nah ist
      this._zonesTo(i + 2);
      while (this.fin < this.zones[i + 1].s1 + 80) this._generate(64);
      const br = planBranch(this, z);
      if (br) { this.branches.push(br); this.blocks.push(...branchFeatures(this, br)); }
      this.features.push(...placeFeatures(this, z, this.blocks));
    }
    this._placing = false;
  }

  /** Abtastwert bei s (linear zwischen den Metern). */
  at(s) {
    if (s < 0) s = 0;
    if (s > this.fin - 1) this.ensure(s + 1);
    const i = Math.floor(s), t = s - i, j = i + 1;
    const L = (A) => A[i] + (A[j] - A[i]) * t;
    const xs = L(this.XS);
    return {
      s, x: L(this.X), z: L(this.Z), y: L(this.Y), heading: L(this.H), width: this.widthAt(s),
      bank: Math.atan(Math.abs(xs)), xs, zone: this.zoneAt(s),
    };
  }

  /** Strecke s, bei der die Linie die Höhe z erreicht (z fällt streng). */
  sAtZ(z) {
    if (z >= 0) return 0;
    if (this.fin < 1) this.ensure(1);
    while (this.Z[this.fin] > z) this.ensure(this.fin + 200);
    let lo = 0, hi = this.fin;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.Z[m] > z) lo = m; else hi = m; }
    return lo + (this.Z[lo] - z) / (this.Z[lo] - this.Z[hi]);
  }

  /** Nächster Punkt der Mittellinie: s und seitlicher Abstand u (rechts positiv). Sucht im Umkreis von 15 m. */
  nearest(x, z) {
    const R = 15;
    const sA = Math.floor(this.sAtZ(z + R)), sB = Math.ceil(this.sAtZ(z - R));
    let best = -1, bd = Infinity;
    for (let i = sA; i <= sB; i++) {
      const dx = this.X[i] - x, dz = this.Z[i] - z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = i; }
    }
    // Feinsuche auf den beiden Nachbarstücken, dann Nachiteration auf der glatten Kurve (stetig in x, z)
    let s = best;
    let bdd = Infinity;
    for (const i of [best - 1, best]) {
      if (i < 0) continue;
      const ax = this.X[i], az = this.Z[i], ex = this.X[i + 1] - ax, ez = this.Z[i + 1] - az;
      const t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1);
      const px = ax + ex * t - x, pz = az + ez * t - z, d = px * px + pz * pz;
      if (d < bdd) { bdd = d; s = i + t; }
    }
    let u = 0;
    for (let it = 0; it < 4; it++) {
      const i = Math.min(Math.floor(s), this.fin - 1), f = s - i;
      const px = this.X[i] + (this.X[i + 1] - this.X[i]) * f, pz = this.Z[i] + (this.Z[i + 1] - this.Z[i]) * f;
      const h = this.H[i] + (this.H[i + 1] - this.H[i]) * f, kap = this.H[i + 1] - this.H[i];
      const along = (x - px) * Math.sin(h) - (z - pz) * Math.cos(h);
      u = (x - px) * Math.cos(h) + (z - pz) * Math.sin(h);
      if (it === 3) break;
      s = Math.max(0, s + clamp(along / Math.max(0.3, 1 - kap * u), -2, 2));
    }
    return { s, u };
  }
}

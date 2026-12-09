// Spezialtricks auf den Tasten 1 bis 0 (Prinzip der SPECIALS aus Gipfelsturm, aufs Rad übertragen; ohne DOM, in Node testbar).
// Ein Spezialtrick ist ein fester Ablauf über die Zeit: Drehung von Rad und Fahrer um eine Achse im Körper, dazu Tailwhip
// (Rahmen dreht um das Steuerrohr), Barspin (Lenker dreht frei) und eine Haltung. Er endet immer in der Ausgangslage, die
// Flugbahn und die Landung rechnet weiter die Physik. Er startet nur, wenn die restliche Flugzeit reicht, mit Zeitlupe und
// eigener Kamera. Wer landet, bevor er fertig gedreht hat, stürzt.
const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** weich an- und ausdrehen, nie ganz still */
export const ezSpin = (u) => u - Math.sin(TAU * u) / TAU * 0.6;
const bump = (u, p = 0.6) => Math.pow(Math.max(0, Math.sin(Math.PI * u)), p);
/** Haltung in der Mitte des Tricks */
const mid = (a, b, c, d) => (u) => sstep(a, b, u) * (1 - sstep(c, d, u));
/** Achse im Körper (x rechts, y oben, z hinten), kippt mit bump(u) um bis zu deg Grad in Richtung (x, z) */
const tilt = (deg, x, z, p = 0.75) => { const l = Math.hypot(x, z) || 1; x /= l; z /= l; return (u) => { const k = bump(u, p) * deg * Math.PI / 180; return [Math.sin(k) * x, Math.cos(k), Math.sin(k) * z]; }; };
const AX = { back: () => [1, 0, 0], up: () => [0, 1, 0] };
const zero = () => 0;

// Kameras: orbit (fährt halb um den Fahrer), side (von der Seite), hero (tief von vorn), bullet (ganz herum, Zeitlupe)
export const SPECIALS = [
  // 1 Tailwhip: Füße weg, das Rad dreht einmal um das Steuerrohr unter dem Körper durch
  { key: 'Digit1', name: 'Tailwhip', T: 0.85, Tmin: 0.55, slow: 0.6, cam: 'orbit', pts: 900,
    whip: (u) => TAU * ezSpin(sstep(0.12, 0.88, u)), pose: 'tailwhip', k: mid(0.02, 0.15, 0.85, 0.98) },
  // 2 Barspin: Hände kurz hoch, der Lenker dreht einmal ganz herum
  { key: 'Digit2', name: 'Barspin', T: 0.7, Tmin: 0.45, slow: 0.65, cam: 'hero', pts: 700,
    bars: (u) => TAU * ezSpin(sstep(0.15, 0.85, u)), pose: 'barspin', k: mid(0.05, 0.18, 0.82, 0.95) },
  // 3 Tabletop: Rad flach zur Seite gelegt, Körper bleibt oben
  { key: 'Digit3', name: 'Tabletop', T: 0.9, Tmin: 0.6, slow: 0.6, cam: 'hero', pts: 800,
    roll: (u) => 1.15 * bump(u, 0.55), yaw: (u) => 0.45 * bump(u, 0.7), pose: 'table', k: (u) => bump(u, 0.5) },
  // 4 360 Superman: eine Drehung um die Hochachse, in der Mitte die Beine nach hinten gestreckt
  { key: 'Digit4', name: '360 Superman', T: 1.05, Tmin: 0.75, slow: 0.55, cam: 'orbit', pts: 1600,
    axis: AX.up, ang: (u) => -TAU * ezSpin(u), pose: 'superman', k: mid(0.18, 0.35, 0.65, 0.82) },
  // 5 Backflip No-Hander: Salto rückwärts, oben die Hände weg
  { key: 'Digit5', name: 'Backflip No-Hander', T: 1.15, Tmin: 0.85, slow: 0.5, cam: 'side', pts: 1800,
    axis: AX.back, ang: (u) => TAU * ezSpin(u), pose: 'nohander', k: mid(0.3, 0.45, 0.6, 0.75), tuck: mid(0.05, 0.25, 0.8, 0.95) },
  // 6 Flatspin 360: flach gekippt wie ein Teller, ohne Kopfüber
  { key: 'Digit6', name: 'Flatspin 360', T: 1.0, Tmin: 0.75, slow: 0.55, cam: 'orbit', pts: 1500,
    axis: tilt(48, 0.3, 1), ang: (u) => TAU * ezSpin(u), pose: 'tuck', k: mid(0.1, 0.3, 0.7, 0.9) },
  // 7 Frontflip Can-Can: Salto vorwärts, in der Mitte das rechte Bein über das Oberrohr
  { key: 'Digit7', name: 'Frontflip Can-Can', T: 1.2, Tmin: 0.9, slow: 0.5, cam: 'side', pts: 2000,
    axis: AX.back, ang: (u) => -TAU * ezSpin(u), pose: 'cancan', k: mid(0.3, 0.45, 0.6, 0.75), tuck: mid(0.05, 0.25, 0.8, 0.95) },
  // 8 Backflip Tailwhip: Salto rückwärts, oben dreht der Rahmen einmal herum
  { key: 'Digit8', name: 'Backflip Tailwhip', T: 1.35, Tmin: 1.05, slow: 0.45, cam: 'bullet', pts: 3000,
    axis: AX.back, ang: (u) => TAU * ezSpin(u), whip: (u) => TAU * ezSpin(sstep(0.3, 0.75, u)), pose: 'tailwhip', k: mid(0.22, 0.32, 0.74, 0.84) },
  // 9 Cork 720: zwei Umdrehungen um eine schräge Achse, der Kopf taucht seitlich ab
  { key: 'Digit9', name: 'Cork 720', T: 1.45, Tmin: 1.15, slow: 0.45, cam: 'orbit', pts: 3400,
    axis: tilt(58, 0.8, 0.6), ang: (u) => -2 * TAU * ezSpin(u), pose: 'tuck', k: mid(0.08, 0.25, 0.75, 0.92) },
  // 0 Doppel-Backflip: zwei Salti rückwärts, eng gehockt, Kamera ganz herum
  { key: 'Digit0', name: 'Doppel-Backflip', T: 1.6, Tmin: 1.3, slow: 0.4, cam: 'bullet', pts: 4500,
    axis: AX.back, ang: (u) => 2 * TAU * ezSpin(u), pose: 'tuck', k: mid(0.05, 0.2, 0.8, 0.95) },
];
export const SPECIAL_KEYS = Object.fromEntries(SPECIALS.map((d) => [d.key, d]));

// Quaternionen als [x, y, z, w]
const qAxis = (a, t) => { const l = Math.hypot(a[0], a[1], a[2]) || 1, s = Math.sin(t / 2) / l; return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; };
const qMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];

/** Lage eines Tricks bei u (0 bis 1): Drehung im Körper, Tailwhip, Barspin, Haltung */
export function specialPose(d, u) {
  let q = d.axis ? qAxis(d.axis(u), d.ang(u)) : [0, 0, 0, 1];
  if (d.yaw) q = qMul(q, qAxis([0, 1, 0], d.yaw(u)));
  if (d.roll) q = qMul(q, qAxis([0, 0, 1], -d.roll(u)));
  const k = d.k ? d.k(u) : 0, tk = d.tuck ? d.tuck(u) : 0;
  // zwei Haltungen nacheinander (Hocke, dann Pose): die stärkere zeigt der Fahrer
  const pose = tk > k ? 'tuck' : d.pose, pk = Math.max(k, tk);
  return { q, whip: (d.whip || zero)(u), bars: (d.bars || zero)(u), pose, k: pk };
}

export class Specials {
  constructor() { this.cur = null; this.done = null; this.scale = 1; this.camW = 0; this.cam = { mode: 'orbit', u: 0, a0: 0 }; this.fail = false; }

  /** Restliche Flugzeit (s) entlang der Wurfbahn bis zum Boden unter dem Rad (Schwerpunkt rund 0,95 m darüber) */
  static airLeft(P, T, G = 9.81) {
    const p = P.pos, v = P.vel;
    for (let t = 0.02; t < 4; t += 0.02) {
      const x = p.x + v.x * t, z = p.z + v.z * t, y = p.y + v.y * t - 0.5 * G * t * t;
      if (y - 0.95 <= T.height(x, z)) return t;
    }
    return 4;
  }

  /** Trick starten; Rückgabe Meldung für die Anzeige oder null. camA: Winkel der Kamera um den Fahrer beim Start */
  start(d, P, T, camA = 0) {
    if (this.cur || !d || P.grounded || P.crashed > 0 || P.airTime < 0.05) return null;
    const tl = Specials.airLeft(P, T) - 0.08;
    if (tl < d.Tmin) return `Zu wenig Höhe für ${d.name}`;
    this.cur = { d, t: 0, T: Math.min(d.T, tl) };
    this.cam = { mode: d.cam, u: 0, a0: camA };
    this.done = null; this.fail = false;
    return d.name;
  }

  get u() { return this.cur ? Math.min(1, this.cur.t / this.cur.T) : 0; }

  /** je Physikschritt: Ablauf weiter; landet das Rad vorher, zählt der Trick ab 90 Prozent, sonst Sturz */
  step(dt, P) {
    const c = this.cur;
    if (!c) return;
    if (P.crashed > 0) { this.cur = null; this.done = null; return; }
    if (P.grounded) {
      if (this.u >= 0.9) this.done = c.d; else { this.fail = true; this.done = null; }
      this.cur = null;
      return;
    }
    c.t += dt;
    this.cam.u = this.u;
    if (c.t >= c.T) { this.done = c.d; this.cur = null; }
  }

  /** je Bild in echter Zeit: Zeitlupe und Kamera weich ein- und ausblenden */
  frame(dtReal) {
    const on = !!this.cur, want = on ? this.cur.d.slow : 1;
    this.scale += (want - this.scale) * (1 - Math.exp(-dtReal * (on ? 8 : 4)));
    this.camW += ((on ? 1 : 0) - this.camW) * (1 - Math.exp(-dtReal * (on ? 6 : 2.2)));
    if (!on && this.camW < 0.01) this.camW = 0;
    if (!on && Math.abs(this.scale - 1) < 0.01) this.scale = 1;
  }

  /** Lage für Fahrer und Rad (null, wenn kein Trick läuft) */
  pose() { return this.cur ? specialPose(this.cur.d, this.u) : null; }

  /** fertigen Trick abholen (einmal) */
  take() { const d = this.done; this.done = null; return d; }
  reset() { this.cur = null; this.done = null; this.fail = false; this.scale = 1; this.camW = 0; }
}

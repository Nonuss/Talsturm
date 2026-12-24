// Trick-Wertung (ohne DOM, in Node testbar): erkennt Drehungen, Flips, Whip, Posen und Manuals aus der Physik,
// sammelt sie in einer Kombi und schreibt die Punkte erst gut, wenn die Kombi sauber endet. Ein Sturz löscht sie.
import { POSES } from '../bike/physics.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** volle Umdrehungen in einer aufsummierten Drehung (die Landung gleicht den Rest aus) */
export const turns = (a) => Math.round((a - wrap(a)) / TAU);
export const CHAIN = 1.6;      // so lange (s) nach einer Landung läuft die Kombi weiter
export const MAX_MULT = 5;

const PTS = { spin: 400, back: 600, front: 700, whip: 150, pose: 250, manual: 60, nose: 90 };

/** Tricks eines Sprungs aus dem Landeereignis der Physik */
export function airTricks(e) {
  const out = [];
  const s = turns(e.spin || 0), f = turns(e.flip || 0);
  if (s) out.push({ name: `${Math.abs(s) * 360}`, pts: PTS.spin * Math.abs(s) * (Math.abs(s) > 1 ? 1.5 : 1) });
  if (f > 0) out.push({ name: f > 1 ? (f === 2 ? 'Doppelter Backflip' : `${f}-fach Backflip`) : 'Backflip', pts: PTS.back * f * (f > 1 ? 1.5 : 1) });
  if (f < 0) out.push({ name: f < -1 ? (f === -2 ? 'Doppelter Frontflip' : `${-f}-fach Frontflip`) : 'Frontflip', pts: PTS.front * -f * (f < -1 ? 1.5 : 1) });
  if (!s && (e.whip || 0) > 35 * DEG) out.push({ name: 'Whip', pts: Math.round(PTS.whip * Math.min(2, e.whip / (45 * DEG))) });
  for (const k in e.poses || {}) {
    const t = e.poses[k];
    if (t >= 0.2) out.push({ name: POSES[k], pts: Math.round(PTS.pose * (0.6 + Math.min(1.4, t))) });
  }
  return out;
}

export class Tricks {
  constructor() { this.mul = 1; this.onBank = null; this.total = 0; this.best = 0; this.reset(); this.flash = null; this.spec = ''; }
  reset() { this.combo = []; this.sum = 0; this.chainT = 0; this.manPts = 0; this.manKind = 0; this.lost = 0; }
  get mult() { return Math.min(MAX_MULT, Math.max(1, this.combo.length)); }
  get live() { return Math.round(this.sum * this.mult); }
  /** neue Fahrt: auch die gesicherten Punkte auf null */
  restart() { this.total = 0; this.best = 0; this.reset(); }
  /** mul: Trickwert des Rads aus dem Shop */
  add(name, pts) { this.combo.push(name); this.sum += Math.round(pts * this.mul); this.chainT = CHAIN; }

  /** Ereignis aus der Physik (land, crash) */
  event(e) {
    if (e.type === 'crash') {
      if (this.combo.length || this.manPts) { this.lost = this.live + Math.round(this.manPts); this.flash = { text: 'Sturz, Kombi verloren', t: 2 }; }
      this.reset();
    } else if (e.type === 'land') {
      const t = airTricks(e);
      // wacklige Landung zählt halb
      for (const x of t) this.add(x.name, e.clean ? x.pts : x.pts * 0.5);
      if (this.onTrick) for (const x of t) this.onTrick(x.name);
      if (t.length && !e.clean) this.flash = { text: 'Wacklig gelandet', t: 1.2 };
    }
  }

  /** je Bild: Manual mitzählen, Kombi nach Ablauf gutschreiben. P ist die Physik. */
  update(dt, P) {
    if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
    if (P.crashed > 0) return;
    if (P.manual && P.manualT > 0.4) {
      this.manKind = P.manual;
      this.manPts += (P.manual > 0 ? PTS.manual : PTS.nose) * dt;
      this.chainT = CHAIN;
      return;
    }
    if (this.manPts > 0) {   // Manual beendet: als ein Trick in die Kombi
      this.add(this.manKind > 0 ? 'Manual' : 'Nose Manual', Math.round(this.manPts));
      this.manPts = 0;
    }
    if (!this.combo.length) return;
    if (P.grounded && (this.chainT -= dt) <= 0) {
      const pts = this.live;
      this.total += pts;
      this.best = Math.max(this.best, pts);
      this.onBank?.(pts);
      this.flash = { text: `+${pts.toLocaleString('de-AT')}`, t: 1.6 };
      this.reset();
    }
  }

  /** Name des Tricks, der gerade läuft (für die Anzeige) */
  current(P) {
    if (P.crashed > 0) return '';
    if (this.spec) return this.spec;   // laufender Spezialtrick
    if (P.manual && P.manualT > 0.4) return P.manual > 0 ? 'Manual' : 'Nose Manual';
    if (P.grounded) return '';
    const parts = [];
    const s = Math.floor(Math.abs(P.airSpin) / (TAU * 0.85)), f = P.airFlip / (TAU * 0.85);
    if (s) parts.push(`${s * 360}`);
    if (Math.abs(f) >= 1) parts.push(f > 0 ? 'Backflip' : 'Frontflip');
    if (P.pose > 0.5 && P.poseKind) parts.push(POSES[P.poseKind]);
    return parts.join(' + ');
  }
}

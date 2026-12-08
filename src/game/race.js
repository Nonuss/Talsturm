// Rennen ohne DOM (in Node getestet): Countdown, Uhr in den festen Schritten der Spielschleife, Zwischenzeiten,
// Ziel, Abstand zur Bestzeit, Medaille. Gewertet wird nur die Zeit; bei Sturz und Zurücksetzen läuft die Uhr weiter.
import { bypassAt } from '../trail/features.js';

const COUNTDOWN = 3, VERSION = 1, OUT = 3;

export class Race {
  constructor(plan, store = globalThis.localStorage) {
    this.plan = plan;
    this.store = store;
    this.key = `talsturm_rennen_${plan.id}`;
    this.saved = this._load();
    this.state = 'idle';
    this.t = 0; this.cd = COUNTDOWN; this.splits = []; this.newBest = false;
  }

  /** Bestzeit der gespeicherten Bestfahrt oder null. */
  get best() { return this.saved ? this.saved.best : null; }

  _load() {
    try {
      const o = JSON.parse(this.store?.getItem(this.key) ?? 'null');
      const ok = o && o.v === VERSION && Number.isFinite(o.best) && o.best > 0 && Array.isArray(o.splits) && o.splits.every(Number.isFinite);
      return ok ? { best: o.best, splits: o.splits } : null;
    } catch { return null; }
  }

  _save() {
    try { this.store?.setItem(this.key, JSON.stringify({ v: VERSION, best: this.saved.best, splits: this.saved.splits })); } catch { /* Speicher voll oder gesperrt: Rennen läuft trotzdem */ }
  }

  /** Neuer Lauf: Countdown von vorn, Uhr und Zwischenzeiten leer. */
  start() {
    this.state = 'countdown';
    this.t = 0; this.cd = COUNTDOWN; this.splits = []; this.newBest = false;
  }

  /** Abbruch (Menü): zurück auf idle, ohne Wertung. */
  stop() {
    this.state = 'idle';
    this.t = 0; this.cd = COUNTDOWN; this.splits = []; this.newBest = false;
  }

  /** Ein Schritt der Spielschleife mit der Strecke s des Fahrers. */
  tick(dt, s) {
    if (this.state === 'countdown') {
      this.cd -= dt;
      if (this.cd <= 1e-9) { this.cd = 0; this.state = 'run'; }
      return;
    }
    if (this.state !== 'run') return;
    this.t += dt;
    const P = this.plan.splits;
    // Zwischenzeiten der Reihe nach, jede genau einmal (ein Neustart weiter hinten setzt nichts zurück)
    while (this.splits.length < P.length && s >= P[this.splits.length]) {
      const i = this.splits.length, ref = this.saved?.splits[i];
      this.splits.push({ s: P[i], t: this.t, delta: ref !== undefined ? this.t - ref : null });
    }
    if (s >= this.plan.finish && this.splits.length === P.length) this._finish();
  }

  _finish() {
    this.state = 'done';
    this.prevBest = this.best;
    this.newBest = this.best === null || this.t < this.best;
    if (this.newBest) { this.saved = { best: this.t, splits: this.splits.map((x) => x.t) }; this._save(); }
  }

  /** Ergebnis für das Ergebnisbild. */
  result() {
    return {
      t: this.t, best: this.best, prevBest: this.prevBest ?? null, newBest: this.newBest,
      delta: this.prevBest != null ? this.t - this.prevBest : null, medal: medal(this.t, this.plan), splits: this.splits,
    };
  }
}

/** Abstand des Absperrbands von der Trailmitte auf einer Seite (side -1 links, 1 rechts), schließt Umfahrungen ein. */
export function tapeOffset(line, s, side) {
  let off = line.widthAt(s) / 2 + 1.2;
  const b = bypassAt(line, s);
  if (b) off = Math.max(off, (side > 0 ? b.right : b.left) + 1.0);
  return off;
}

/** Mehr als 3 m außerhalb des Absperrbands. */
export function offCourse(line, s, u) {
  return u > tapeOffset(line, s, 1) + OUT || u < -(tapeOffset(line, s, -1) + OUT);
}

/** 83.456 -> '1:23,46' (Minuten, Sekunden, Hundertstel). */
export function formatTime(sec) {
  const c = Math.round(Math.max(0, sec) * 100), m = Math.floor(c / 6000), s = Math.floor((c % 6000) / 100), h = c % 100;
  return `${m}:${String(s).padStart(2, '0')},${String(h).padStart(2, '0')}`;
}

/** Medaille aus den Grenzen der Strecke; ohne gesetzte Grenzen keine. */
export function medal(t, plan) {
  const M = plan.medals;
  if (!M || !(M.gold > 0)) return null;
  return t <= M.gold ? 'gold' : t <= M.silber ? 'silber' : t <= M.bronze ? 'bronze' : null;
}

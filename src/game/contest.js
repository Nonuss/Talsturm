// Slopestyle-Wettbewerb (ohne DOM, in Node testbar): Eine Fahrt über sechs große Sprünge, drei Richter geben je Sprung 0 bis 10
// Punkte für Schwierigkeit, Landung und Abwechslung. Der letzte Sprung zählt doppelt, die Endnote geht bis 100.
// Gleiche Schnittstelle wie Race (state, cd, t, splits, best, start, stop, tick, result), damit main.js beides gleich behandelt.
import { airTricks } from './tricks.js';

const COUNTDOWN = 3, VERSION = 1, WAIT = 0.45, MIN_AIR = 0.5, REACH = 45, REPEAT = 0.35;
export const RICHTER = ['Schwierigkeit', 'Landung', 'Vielfalt'];
/** Erfundene Starter. Gold, Silber und Bronze gibt es für einen Sieg über Vroni, Xaver und Burgi wie in den Rennen. */
export const FELD = [['Vroni', 78.4], ['Flori', 70.9], ['Xaver', 61.7], ['Nanni', 54.2], ['Burgi', 42.6], ['Seppl', 33.8], ['Lisl', 21.5]];
const GRENZE = { gold: 78.4, silber: 61.7, bronze: 42.6 };
export const note = (x) => x.toFixed(1).replace('.', ',');
export const contestMedal = (p) => Object.keys(GRENZE).find((k) => p > GRENZE[k]) || null;
const r1 = (x) => Math.round(Math.min(10, Math.max(0, x)) * 10) / 10;

/** Noten der drei Richter für einen Sprung. tricks: [{ name, pts }], used: schon gezeigte Tricks (Set). */
export function richten(tricks, clean, used = new Set()) {
  let sum = 0, neu = 0;
  const seen = new Set();
  for (const t of tricks) { const alt = used.has(t.name) || seen.has(t.name); seen.add(t.name); sum += t.pts * (alt ? REPEAT : 1); if (!alt) neu++; }
  const s = 1.5 + 8.5 * (1 - Math.exp(-sum / 1700)), l = clean ? 1 : 0.6;
  // jeder Richter schaut auf etwas anderes, im Mittel bleibt es bei der Grundnote
  const v = tricks.length ? (neu === tricks.length ? 0.3 : -0.8) : -0.5;
  return [r1(s * l), r1(s * l + (clean ? 0.3 : -0.8)), r1(s * l + v)];
}

export class Contest {
  /** jumps: Kanten der gewerteten Sprünge der Reihe nach (sLip), der letzte zählt doppelt. */
  constructor(plan, jumps, store = globalThis.localStorage) {
    this.plan = plan; this.store = store; this.key = `talsturm_wettbewerb_${plan.id}`;
    this.lips = jumps; this.saved = this._load(); this.onScore = null; this.mul = 1;
    this.stop();
  }
  get best() { return this.saved ? this.saved.best : null; }
  _load() {
    try { const o = JSON.parse(this.store?.getItem(this.key) ?? 'null'); return o && o.v === VERSION && o.best >= 0 && o.best <= 100 ? { best: o.best } : null; } catch { return null; }
  }
  _reset(state) {
    this.state = state; this.t = 0; this.cd = COUNTDOWN; this.splits = []; this.newBest = false;
    this.cards = this.lips.map(() => null); this.used = new Set(); this.spec = []; this.pend = null; this.s = 0;
  }
  start() { this._reset('countdown'); }
  stop() { this._reset('idle'); }

  /** Endnote bisher: noch offene Sprünge zählen null. */
  get score() {
    const n = this.lips.length;
    let a = 0;
    this.cards.forEach((c, i) => { if (c) a += c.note * (i === n - 1 ? 2 : 1); });
    return Math.round((a / (n + 1)) * 100) / 10;
  }
  get offen() { return this.cards.filter((c) => !c).length; }
  _at(s) { return this.lips.findIndex((x) => s > x - 4 && s < x + REACH); }

  /** Fertig gedrehter Spezialtrick dieses Sprungs. */
  special(name, pts) { if (this.state === 'run') (this.pend ? this.pend.tricks : this.spec).push({ name, pts: pts * this.mul }); }

  /** Ereignis der Physik (land, crash); s ist die Strecke des Fahrers. */
  event(e, s = this.s) {
    if (this.state !== 'run') return;
    if (e.type === 'crash') {
      const i = this.pend ? this.pend.i : this._at(s);
      this.pend = null; this.spec = [];
      if (i >= 0) this._karte(i, [], [0, 0, 0], 'Sturz');
    } else if (e.type === 'land' && e.airTime > MIN_AIR) {
      const i = this._at(s), tricks = [...airTricks(e).map((t) => ({ name: t.name, pts: t.pts * this.mul })), ...this.spec];
      this.spec = [];
      if (i >= 0 && !this.cards[i]) this.pend = { i, tricks, clean: e.clean !== false, t: WAIT };
    }
  }

  _karte(i, tricks, noten, grund = '') {
    if (this.cards[i]) return;
    const c = this.cards[i] = { i, noten, note: (noten[0] + noten[1] + noten[2]) / 3, text: grund || tricks.map((t) => t.name).join(' + ') || 'Ohne Trick' };
    for (const t of tricks) this.used.add(t.name);
    this.onScore?.(c, this.score);
  }
  _fertig() { const p = this.pend; this.pend = null; if (p) this._karte(p.i, p.tricks, richten(p.tricks, p.clean, this.used)); }

  tick(dt, s) {
    this.s = s;
    if (this.state === 'countdown') { if ((this.cd -= dt) <= 1e-9) { this.cd = 0; this.state = 'run'; } return; }
    if (this.state !== 'run') return;
    this.t += dt;
    // kurz warten, ob die Landung hält; fällt der Fahrer noch, gibt es null Punkte
    if (this.pend && (this.pend.t -= dt) <= 0) this._fertig();
    const ziel = s >= this.plan.finish;
    if (ziel) this._fertig();
    this.lips.forEach((x, i) => { if (!this.cards[i] && !(this.pend && this.pend.i === i) && (ziel || s > x + REACH)) this._karte(i, [], [0, 0, 0], 'Ausgelassen'); });
    if (ziel) this._finish();
  }
  _finish() {
    this.state = 'done';
    this.prevBest = this.best;
    this.newBest = this.score > 0 && (this.best === null || this.score > this.best);
    if (this.newBest) { this.saved = { best: this.score }; try { this.store?.setItem(this.key, JSON.stringify({ v: VERSION, best: this.score })); } catch { /* ohne Speicher */ } }
  }
  result() {
    const p = this.score, tafel = [...FELD.map(([name, n]) => ({ name, n })), { name: 'Du', n: p, du: true }].sort((a, b) => b.n - a.n || (a.du ? 1 : -1));
    return { contest: true, p, best: this.best, prevBest: this.prevBest ?? null, newBest: this.newBest, medal: contestMedal(p), cards: this.cards, tafel, platz: tafel.findIndex((x) => x.du) + 1 };
  }
}

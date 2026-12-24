// Rennserie (v46): drei Cups im Scirotrail, je drei oder vier Rennen gegen Vroni, Xaver und Burgi mit Punkten und Pokal.
// Die drei fahren Aufnahmen des Rennfahrers, je Rennen anders gedehnt: jeder hat seine Lieblingsstrecken und eine Tagesform.
// Ohne DOM und THREE, in Node testbar.
import { GEGNER } from './ghost.js';
import { MEDALS } from '../trail/medals.js';
import { mulberry32 } from '../mathutil.js';

/** basis: Dehnung des Schnellsten gegen den Rennfahrer (kleiner ist schwerer) */
export const CUPS = [
  { id: 'alm', name: 'Almcup', diff: 'gruen', basis: 1.15, rennen: ['wiesenflow1', 'kuhweide', 'wiesenflow2'], text: 'Drei Rennen über Wiesen und Weiden' },
  { id: 'wald', name: 'Waldcup', diff: 'rot', basis: 1.09, rennen: ['wurzelwerk1', 'sprunglinie', 'wurzelwerk2'], text: 'Drei Rennen über Wurzeln und Sprünge' },
  { id: 'gipfel', name: 'Gipfelcup', diff: 'schwarz', basis: 1.04, rennen: ['grosselinie', 'downhill1', 'freeride', 'downhill2'], text: 'Vier Rennen auf den schwersten Strecken' },
];
export const PUNKTE = [10, 7, 5, 3];
export const POKAL = [null, 'gold', 'silber', 'bronze'];
export const LOHN_POKAL = [0, 500, 250, 120], LOHN_FERTIG = 40;
const ABSTAND = [0, 0.045, 0.095], FORM = 0.018;
/** Wer auf welcher Strecke stark ist, vom Schnellsten zum Langsamsten */
const STARK = {
  wiesenflow1: ['gold', 'silber', 'bronze'], kuhweide: ['silber', 'gold', 'bronze'], wiesenflow2: ['gold', 'bronze', 'silber'],
  wurzelwerk1: ['silber', 'bronze', 'gold'], sprunglinie: ['gold', 'bronze', 'silber'], wurzelwerk2: ['silber', 'gold', 'bronze'],
  grosselinie: ['gold', 'silber', 'bronze'], downhill1: ['bronze', 'silber', 'gold'], freeride: ['gold', 'bronze', 'silber'], downhill2: ['bronze', 'gold', 'silber'],
};
const KEY = { lauf: 'talsturm_serie', pokale: 'talsturm_pokale' };
const lesen = (store, k) => { try { return JSON.parse(store?.getItem(k) ?? 'null'); } catch { return null; } };
const schreiben = (store, k, v) => { try { if (v === null) store?.removeItem(k); else store?.setItem(k, JSON.stringify(v)); } catch { /* gilt nur für diese Sitzung */ } };
const cupById = (id) => CUPS.find((c) => c.id === id) || null;

/** Gegner im Rennen i: [{ id, name, farbe, seite, start, k, t }], k dehnt die Aufnahme, t ist die Zielzeit. */
export function feld(cup, i, seed) {
  const id = cup.rennen[i], rnd = mulberry32(seed * 31 + i * 977 + 5);
  return GEGNER.map((g) => { const k = cup.basis + ABSTAND[STARK[id].indexOf(g.id)] + (rnd() * 2 - 1) * FORM; return { ...g, k, t: MEDALS[id].bot * k }; });
}

export class Serie {
  constructor(cup, seed, alt = null) {
    this.cup = typeof cup === 'string' ? cupById(cup) : cup; this.seed = seed;
    this.zeiten = alt || [];   // eigene Zielzeiten der gefahrenen Rennen
  }
  get i() { return this.zeiten.length; }
  get n() { return this.cup.rennen.length; }
  get fertig() { return this.i >= this.n; }
  /** Trail des nächsten Rennens oder null */
  get trail() { return this.cup.rennen[this.i] || null; }
  feld(i = this.i) { return feld(this.cup, i, this.seed); }
  /** Wertung eines gefahrenen Rennens: [{ id, name, t, punkte, du }] nach Platz */
  rennen(i) {
    const L = [...this.feld(i).map(({ id, name, farbe, t }) => ({ id, name, farbe, t })), { id: 'du', name: 'Du', t: this.zeiten[i], du: true }];
    return L.sort((a, b) => a.t - b.t).map((x, p) => ({ ...x, platz: p + 1, punkte: PUNKTE[p] }));
  }
  /** Gesamtwertung: mehr Punkte, bei Gleichstand die kürzere Gesamtzeit */
  gesamt() {
    const S = {};
    for (let i = 0; i < this.i; i++) for (const x of this.rennen(i)) { const o = S[x.id] ||= { ...x, t: 0, punkte: 0 }; o.t += x.t; o.punkte += x.punkte; }
    return Object.values(S).sort((a, b) => b.punkte - a.punkte || a.t - b.t).map((x, p) => ({ ...x, platz: p + 1 }));
  }
  ziel(t) { if (!this.fertig) this.zeiten.push(t); }
  get platz() { return this.gesamt().find((x) => x.du)?.platz || null; }
}

/** Angefangene Serie und gewonnene Pokale im Speicher */
export class Serien {
  constructor(store) { this.store = store; }
  get pokale() { const o = lesen(this.store, KEY.pokale), P = {}; for (const c of CUPS) if ([1, 2, 3].includes(o?.[c.id])) P[c.id] = o[c.id]; return P; }
  get alleGold() { const P = this.pokale; return CUPS.every((c) => P[c.id] === 1); }
  /** Pokal eintragen; Rückgabe: Münzen (nur der Zuwachs zum bisherigen Pokal, sonst ein kleiner Lohn) */
  pokal(id, platz) {
    const P = this.pokale, alt = P[id] || 0;
    if (platz > 3 || (alt && alt <= platz)) return LOHN_FERTIG;
    schreiben(this.store, KEY.pokale, { ...P, [id]: platz });
    return LOHN_FERTIG + LOHN_POKAL[platz] - LOHN_POKAL[alt];
  }
  /** Stand merken, null löscht ihn */
  merke(S) { schreiben(this.store, KEY.lauf, S && !S.fertig ? { cup: S.cup.id, seed: S.seed, zeiten: S.zeiten } : null); }
  /** Angefangene Serie oder null */
  offen() {
    const o = lesen(this.store, KEY.lauf), c = o && cupById(o.cup);
    if (!c || !Number.isFinite(o.seed) || !Array.isArray(o.zeiten) || !o.zeiten.length || o.zeiten.length >= c.rennen.length || !o.zeiten.every((t) => Number.isFinite(t) && t > 0)) return null;
    return new Serie(c, o.seed, [...o.zeiten]);
  }
}

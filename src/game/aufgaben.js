// Aufgaben (v43): immer drei zugleich, eine aus jeder Reihe (Fahren, Tricks, Rennen und Berg). Geschafft bringt Münzen,
// danach kommt die nächste derselben Reihe. Ohne DOM, gespeichert unter talsturm_aufgaben.
// art 'summe' zählt seit Beginn der Aufgabe, 'max' nimmt den besten Einzelwert.
const KEY = 'talsturm_aufgaben';
const s = (feld, ziel, lohn, text) => ({ feld, ziel, lohn, text, art: 'summe' }), m = (feld, ziel, lohn, text) => ({ feld, ziel, lohn, text, art: 'max' });
export const REIHEN = [
  ['Fahren', [
    s('meter', 1500, 30, 'Fahr 1.500 Meter'), m('tempo', 45, 40, 'Werde 45 km/h schnell'), m('sturzfrei', 1000, 50, 'Fahr 1.000 Meter ohne Sturz'),
    s('nacht', 1500, 60, 'Fahr 1.500 Meter bei Nacht'), m('tempo', 60, 80, 'Werde 60 km/h schnell'), s('regen', 1500, 80, 'Fahr 1.500 Meter im Regen'),
    m('weite', 3000, 100, 'Komm im Endlos 3.000 Meter weit'), m('sturzfrei', 3000, 140, 'Fahr 3.000 Meter ohne Sturz'), s('meter', 20000, 160, 'Fahr 20 Kilometer'),
    m('tempo', 70, 180, 'Werde 70 km/h schnell'), m('weite', 8000, 260, 'Komm im Endlos 8.000 Meter weit'), m('sturzfrei', 6000, 320, 'Fahr 6.000 Meter ohne Sturz'),
  ]],
  ['Tricks', [
    s('whip', 3, 30, 'Zeig 3 Whips'), s('flip', 2, 50, 'Lande 2 Flips'), s('manual', 10, 50, 'Halte Manuals, zusammen 10 Sekunden'), s('dreh', 3, 60, 'Lande drei 360er'),
    s('spezial', 3, 70, 'Lande 3 Spezialtricks'), m('kombi', 3000, 90, 'Schaff eine Kombi mit 3.000 Punkten'), s('pose', 8, 100, 'Zeig 8 Posen in der Luft'), m('luft', 1.6, 120, 'Bleib 1,6 Sekunden in der Luft'),
    s('flip', 15, 150, 'Lande 15 Flips'), m('kombi', 9000, 200, 'Schaff eine Kombi mit 9.000 Punkten'), s('spezial', 20, 260, 'Lande 20 Spezialtricks'), m('kombi', 20000, 340, 'Schaff eine Kombi mit 20.000 Punkten'),
  ]],
  ['Rennen und Berg', [
    s('ziel', 1, 40, 'Komm in einem Rennen ins Ziel'), s('lift', 1, 30, 'Fahr mit einer Gondel oder dem Sessellift'), m('fund', 3, 50, 'Finde 3 Fundstücke'), s('medaille', 1, 80, 'Hol eine Medaille'),
    s('foto', 1, 40, 'Mach ein Foto in der Wiederholung'), m('note', 45, 100, 'Hol im Slopestyle 45 Punkte'), m('strecken', 4, 120, 'Hab auf 4 Strecken eine Bestzeit'), m('fund', 10, 150, 'Finde 10 Fundstücke'),
    s('silber', 2, 200, 'Fahr zweimal auf Silber oder besser'), m('note', 75, 240, 'Hol im Slopestyle 75 Punkte'), s('gold', 1, 300, 'Hol Gold in einem Rennen'), m('strecken', 11, 400, 'Hab auf allen 11 Strecken eine Bestzeit'),
  ]],
];
export const GESAMT = REIHEN.reduce((a, r) => a + r[1].length, 0);
const zahl = (v, feld) => (feld === 'luft' ? v.toFixed(1).replace('.', ',') : Math.floor(v).toLocaleString('de-AT'));
const EINHEIT = { meter: 'm', nacht: 'm', regen: 'm', sturzfrei: 'm', weite: 'm', tempo: 'km/h', manual: 's', luft: 's', kombi: 'Punkte', note: 'Punkte' };

export class Aufgaben {
  constructor(store) {
    this.store = store; this.onFertig = null; this.lauf = 0; this.offen = false;
    let o = null; try { o = JSON.parse(store?.getItem(KEY) ?? 'null'); } catch { /* kaputt: neu beginnen */ }
    const ok = (v, max) => Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0;
    this.n = REIHEN.map((r, i) => Math.floor(ok(o?.n?.[i], r[1].length)));   // geschaffte je Reihe
    this.w = REIHEN.map((_, i) => ok(o?.w?.[i], 1e9));                        // Stand der laufenden
  }
  get geschafft() { return this.n.reduce((a, b) => a + b, 0); }
  get alle() { return this.geschafft >= GESAMT; }
  /** laufende Aufgabe je Reihe, null wenn die Reihe fertig ist */
  liste() {
    return REIHEN.map(([reihe, L], i) => {
      const a = L[this.n[i]]; if (!a) return { reihe, fertig: true };
      const e = EINHEIT[a.feld]; return { reihe, text: a.text, lohn: a.lohn, stand: a.ziel > 1 ? `${zahl(Math.min(this.w[i], a.ziel), a.feld)} von ${zahl(a.ziel, a.feld)}${e ? ` ${e}` : ''}` : 'noch offen' };
    });
  }
  /** Wert melden: bei 'summe' dazuzählen, bei 'max' den besten nehmen */
  melde(feld, v) {
    if (!(v > 0)) return;
    REIHEN.forEach(([, L], i) => {
      const a = L[this.n[i]]; if (!a || a.feld !== feld) return;
      const neu = a.art === 'max' ? Math.max(this.w[i], v) : this.w[i] + v; if (neu === this.w[i]) return;
      this.w[i] = neu; this.offen = true;
      if (neu >= a.ziel - 1e-9) { this.n[i]++; this.w[i] = 0; this.save(); this.onFertig?.(a, this.alle); }
    });
  }
  /** Trick aus der Wertung (tricks.js) */
  trick(name) {
    if (/flip/i.test(name)) this.melde('flip', /^Doppel/.test(name) ? 2 : Number(/^\d/.exec(name)?.[0]) || 1);
    else if (/^\d+$/.test(name)) this.melde('dreh', Number(name) / 360);
    else if (name === 'Whip') this.melde('whip', 1);
    else if (!/Manual/.test(name)) this.melde('pose', 1);
  }
  /** je Bild gefahrenes; P: Physik, o: { nacht, regen, weite } */
  fahren(dt, P, o = {}) {
    if (P.crashed > 0) { this.lauf = 0; return; }
    if (!P.grounded) { this.melde('luft', P.airTime); return; }
    const d = P.speed > 1 ? P.speed * dt : 0; this.lauf += d;
    this.melde('meter', d); if (o.nacht) this.melde('nacht', d); if (o.regen) this.melde('regen', d);
    this.melde('sturzfrei', this.lauf); this.melde('tempo', P.speed * 3.6); if (o.weite) this.melde('weite', o.weite);
    if (P.manual && P.manualT > 0.4) this.melde('manual', dt);
  }
  /** Rennen im Ziel; strecken: Zahl der Strecken mit Bestzeit */
  rennen(r, strecken) {
    this.melde('ziel', 1); if (r.medal) this.melde('medaille', 1); if (r.medal === 'gold') this.melde('gold', 1); if (r.medal === 'gold' || r.medal === 'silber') this.melde('silber', 1);
    if (r.contest) this.melde('note', r.p); this.melde('strecken', strecken);
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ n: this.n, w: this.w.map((x) => Math.round(x * 10) / 10) })); } catch { /* gilt nur für diese Sitzung */ } this.offen = false; }
}

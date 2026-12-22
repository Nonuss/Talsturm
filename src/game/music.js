// Musik (v29, Lieder von Noah): „Sun Over The Ridge“ ab und zu beim freien Fahren, dazwischen Ruhe, nur Rad und Wind.
// „Apex Momentum“ läuft durchgehend im Rennen. Eigener Schalter in den Einstellungen, gemerkt unter talsturm_musik; ist der
// Ton aus, schweigt auch die Musik. In Pause, Menü und Hintergrund blendet sie aus und läuft danach an derselben Stelle weiter.
import { audioCtx } from './beep.js';

const KEY = 'talsturm_musik';
export const LIEDER = {
  fahrt: { datei: 'musik_fahrt', laut: 0.26 },
  rennen: { datei: 'musik_rennen', laut: 0.36, schleife: true },
};
/** Ruhe in Sekunden vor dem ersten Lied, nach einem Rennen und nach jedem Lied beim freien Fahren: [mindestens, dazu Zufall] */
export const RUHE = { start: [15, 15], rennen: [40, 40], lied: [90, 90] };

export function musicOn() {
  try { return localStorage.getItem(KEY) !== 'aus'; } catch { return true; }
}

/** Ablauf ohne Ton (in Node getestet): sagt je Bild, welches Lied mit welcher Lautstärke (0 bis 1) laufen soll. */
export class MusikPlan {
  constructor(zufall = Math.random) { this.zufall = zufall; this.lied = null; this.pegel = 0; this.von = false; this.warte('start'); }
  warte(art) { const [a, b] = RUHE[art]; this.ruhe = a + b * this.zufall(); }
  /** das laufende Lied ist zu Ende (nur beim freien Fahren) */
  ende() { if (this.lied === 'fahrt') { this.lied = null; this.pegel = 0; this.warte('lied'); } }
  /** neues Rennen: das Lied beginnt von vorn */
  neu() { if (this.lied === 'rennen') this.von = true; }
  /**
   * still: Pause, Menü, Hintergrund oder Ton aus; rennen: Uhr oder Countdown läuft.
   * Rückgabe { lied, pegel, spielt, von }: von heißt an den Anfang springen
   */
  tick(dt, { still, rennen }) {
    const soll = rennen ? 'rennen' : this.lied === 'fahrt' ? 'fahrt' : null;
    if (!still && this.lied !== soll) {   // Wechsel: erst ausblenden, dann das neue Lied von vorn
      this.pegel = Math.max(0, this.pegel - dt / (rennen ? 0.7 : 2.5));
      if (this.pegel === 0) { if (this.lied === 'rennen') this.warte('rennen'); this.lied = soll; this.von = !!soll; }
    } else if (still) this.pegel = Math.max(0, this.pegel - dt / 0.6);
    else if (this.lied) this.pegel = Math.min(1, this.pegel + dt / (this.lied === 'rennen' ? 0.6 : 3));
    else if ((this.ruhe -= dt) <= 0) { this.lied = 'fahrt'; this.von = true; }
    const von = this.von && !still; if (von) this.von = false;
    return { lied: this.lied, pegel: this.pegel, spielt: !!this.lied && (!still || this.pegel > 0), von };
  }
}

export class Musik {
  constructor() { this.on = musicOn(); this.plan = new MusikPlan(); this.el = {}; }

  toggle() {
    this.on = !this.on;
    try { localStorage.setItem(KEY, this.on ? 'an' : 'aus'); } catch { /* privat */ }
    return this.on;
  }
  neu() { this.plan.neu(); }

  /** Lied erst laden, wenn es gebraucht wird; es strömt über ein Audio-Element, liegt also nie ganz im Speicher */
  _lied(n) {
    if (this.el[n]) return this.el[n];
    const ctx = audioCtx(), a = new Audio(`${import.meta.env.BASE_URL}audio/${LIEDER[n].datei}.mp3`), g = ctx.createGain();
    a.loop = !!LIEDER[n].schleife; g.gain.value = 0;
    a.addEventListener('ended', () => this.plan.ende());
    ctx.createMediaElementSource(a).connect(g).connect(ctx.destination);
    return this.el[n] = { a, g, laeuft: false };
  }

  /** je Bild mit echter Bildzeit, auch in Pause und Menü */
  update(dt, still, rennen) {
    const ctx = audioCtx();
    if (!ctx) return;
    const z = this.plan.tick(Math.min(dt, 0.25), { still: still || !this.on, rennen });
    for (const n in this.el) if (n !== z.lied) this._stopp(this.el[n]);
    if (!z.lied || (!z.spielt && !this.el[z.lied])) return;
    const L = this._lied(z.lied);
    if (z.von) L.a.currentTime = 0;
    L.g.gain.setTargetAtTime(LIEDER[z.lied].laut * z.pegel * z.pegel, ctx.currentTime, 0.05);
    if (!z.spielt) this._stopp(L);
    else if (!L.laeuft) { L.laeuft = true; L.a.play().catch(() => { L.laeuft = false; }); }
  }
  _stopp(L) { if (L.laeuft) { L.laeuft = false; L.g.gain.value = 0; L.a.pause(); } }
  /** Seite im Hintergrund: dort laufen keine Bilder, deshalb sofort anhalten */
  halt() { for (const n in this.el) this._stopp(this.el[n]); }
}

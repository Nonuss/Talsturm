// Musik: Strecken können ein eigenes Lied haben (LIEDER, Feld strecke), die übrigen laufen überall. Im Rennen läuft durchgehend Musik, beim freien
// Fahren mit Pausen, nur Rad und Wind. Ein Lied kommt frühestens wieder, wenn ABSTAND andere liefen, auch beim Überspringen.
// Schalter gemerkt unter talsturm_musik; ist der Ton aus, schweigt auch die Musik. In Pause und Hintergrund blendet
// sie aus und läuft danach an derselben Stelle weiter. Im Hauptmenü läuft das Titellied (TITEL) in Schleife, beim Fahren nie.
import { audioCtx } from './beep.js';

const KEY = 'talsturm_musik';
/** strecke: Trail (park/plan.js) oder Rennstrecke, zu der das Lied gehört */
export const LIEDER = {
  fahrt: { titel: 'Sun Over The Ridge', laut: 0.26 },
  rennen: { titel: 'Apex Momentum', laut: 0.36 },
  grathang: { titel: 'The Ridge Between Clouds', laut: 0.34, strecke: 'grathang' },
  wiesenflow1: { titel: 'Wheels On The Trail', laut: 0.32, strecke: 'wiesenflow1' },
  kuhweide: { titel: 'Switchback Swagger', laut: 0.32, strecke: 'kuhweide' },
  grosselinie: { titel: 'Apex Of The Ridge', laut: 0.32, strecke: 'grosselinie' },
  freeride: { titel: 'Copper Canyon Gravity', laut: 0.32, strecke: 'freeride' },
  sprunglinie: { titel: 'Curb Jump', laut: 0.32, strecke: 'sprunglinie' },
  wurzelwerk1: { titel: 'Root And Bone', laut: 0.32, strecke: 'wurzelwerk1' },
  downhill1: { titel: 'Gravity’s Edge', laut: 0.32, strecke: 'downhill1' },
  downhill2: { titel: 'Iron Teeth', laut: 0.32, strecke: 'downhill2' },
  wiesenflow2: { titel: 'Meadow at Twilight', laut: 0.32, strecke: 'wiesenflow2' },
  wurzelwerk2: { titel: 'Boots in the Mire', laut: 0.32, strecke: 'wurzelwerk2' },
  duality: { titel: 'Alpine Duality', laut: 0.32 },
};
export const TITEL = { titel: { titel: 'Gravity and Gold', laut: 0.3 } };
export const ABSTAND = 3;
/** Ruhe in Sekunden vor dem ersten Lied und nach jedem Lied beim freien Fahren: [mindestens, dazu Zufall] */
export const RUHE = { start: [8, 8], lied: [40, 50] };

export function musicOn() {
  try { return localStorage.getItem(KEY) !== 'aus'; } catch { return true; }
}

/** Ablauf ohne Ton (in Node getestet): sagt je Bild, welches Lied mit welcher Lautstärke (0 bis 1) laufen soll. */
export class MusikPlan {
  constructor(zufall = Math.random, lieder = LIEDER) {
    this.zufall = zufall; this.lieder = lieder; this.lied = null; this.next = null; this.pegel = 0; this.von = false;
    this.verlauf = [];   // zuletzt gespielte Lieder, das neueste hinten
    this.strecke = null; this.rennen = false; this.warte('start');
  }
  warte(art) { const [a, b] = RUHE[art]; this.ruhe = a + b * this.zufall(); }
  frei(n) { return !this.verlauf.slice(-ABSTAND).includes(n); }
  /** Lied der Strecke, falls es wieder dran sein darf */
  eigenes(strecke) { return Object.keys(this.lieder).find((n) => this.lieder[n].strecke === strecke && strecke && this.frei(n)) || null; }
  /** nächstes Lied: das der Strecke, sonst zufällig aus der länger nicht gespielten Hälfte */
  waehle() {
    const e = this.eigenes(this.strecke);
    if (e) return e;
    const L = Object.keys(this.lieder).filter((n) => this.frei(n)).sort((a, b) => this.verlauf.lastIndexOf(a) - this.verlauf.lastIndexOf(b));
    return L[Math.floor(this.zufall() * Math.max(1, Math.ceil(L.length / 2)))] ?? null;
  }
  starte(n) { this.lied = n; this.next = null; this.pegel = 0; this.von = !!n; if (n && !TITEL[n]) this.verlauf.push(n); if (this.verlauf.length > 40) this.verlauf.shift(); }
  /** das laufende Lied ist zu Ende: im Rennen gleich das nächste, sonst Ruhe */
  ende() { if (!this.lied) return; if (this.rennen) this.starte(this.waehle()); else { this.lied = this.next = null; this.pegel = 0; this.warte('lied'); } }
  /** Überspringen: sofort das nächste Lied, auch aus der Ruhe heraus. Rückgabe: Name des neuen Lieds */
  weiter() { this.starte(this.waehle()); return this.lied; }
  /**
   * still: Pause, Hintergrund oder Musik aus; rennen: Uhr oder Countdown läuft; strecke: Trail unter den Rädern; titel: Hauptmenü offen.
   * Rückgabe { lied, pegel, spielt, von }: von heißt an den Anfang springen
   */
  tick(dt, { still, rennen, strecke = null, titel = false }) {
    if (!still && titel) {
      this.rennen = false;
      if (!this.lied) this.starte('titel');
      if (this.lied === 'titel') { this.next = null; this.pegel = Math.min(1, this.pegel + dt / 1.5); }
      else if ((this.pegel -= dt / 0.7) <= 0) this.starte('titel');
    } else if (!still) {
      const start = rennen && !this.rennen, neu = strecke && strecke !== this.strecke;
      this.rennen = !!rennen;
      if (strecke) this.strecke = strecke;
      // neue Strecke oder Rennstart: ihr Lied, außer es läuft schon oder lief gerade erst
      if ((start || neu) && this.lieder[this.lied]?.strecke !== this.strecke) {
        const e = this.eigenes(this.strecke);
        if (e) { if (this.lied) this.next = e; else if (rennen) this.starte(e); else this.ruhe = Math.min(this.ruhe, 4); }
      }
      // aus dem Hauptmenü: das Titellied blendet aus, danach gilt der normale Ablauf
      if (this.lied === 'titel' && !this.next && (this.pegel -= dt / 0.7) <= 0) { this.lied = null; this.pegel = 0; this.warte('start'); }
      if (rennen && !this.lied) this.starte(this.waehle());
      if (this.next) { if ((this.pegel -= dt / (rennen ? 0.7 : 2)) <= 0) this.starte(this.next); }
      else if (this.lied === 'titel') { /* blendet oben aus */ } else if (this.lied) this.pegel = Math.min(1, this.pegel + dt / (rennen ? 0.6 : 2.5));
      else if ((this.ruhe -= dt) <= 0) this.starte(this.waehle());
    } else this.pegel = Math.max(0, this.pegel - dt / 0.6);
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
  /** nächstes Lied, schaltet die Musik bei Bedarf ein; Rückgabe: Titel */
  weiter() { if (!this.on) this.toggle(); const n = this.plan.weiter(); return n ? LIEDER[n].titel : ''; }

  /** Lied erst laden, wenn es gebraucht wird; es strömt über ein Audio-Element, liegt also nie ganz im Speicher */
  _lied(n) {
    if (this.el[n]) return this.el[n];
    const ctx = audioCtx(), a = new Audio(`${import.meta.env.BASE_URL}audio/musik_${n}.mp3`), g = ctx.createGain();
    g.gain.value = 0; a.loop = !!TITEL[n];
    a.addEventListener('ended', () => { if (this.plan.lied === n) { this.el[n].laeuft = false; this.plan.ende(); } });
    ctx.createMediaElementSource(a).connect(g).connect(ctx.destination);
    return this.el[n] = { a, g, laeuft: false };
  }

  /** je Bild mit echter Bildzeit, auch in Pause und Menü */
  update(dt, still, rennen, strecke, titel = false) {
    const ctx = audioCtx();
    if (!ctx || ctx.state !== 'running') return;   // vor der ersten Eingabe sperrt der Browser den Ton
    const z = this.plan.tick(Math.min(dt, 0.25), { still: still || !this.on, rennen, strecke, titel });
    for (const n in this.el) if (n !== z.lied) this._stopp(this.el[n]);
    if (!z.lied || (!z.spielt && !this.el[z.lied])) return;
    const L = this._lied(z.lied);
    if (z.von) L.a.currentTime = 0;
    L.g.gain.setTargetAtTime((LIEDER[z.lied] || TITEL[z.lied]).laut * z.pegel * z.pegel, ctx.currentTime, 0.05);
    if (!z.spielt) this._stopp(L);
    else if (!L.laeuft) { L.laeuft = true; L.a.play().catch(() => { L.laeuft = false; }); }
  }
  _stopp(L) { if (L.laeuft) { L.laeuft = false; L.g.gain.value = 0; L.a.pause(); } }
  /** Wie laut gerade ein Lied zu hören ist, 0 (keines) bis 1 */
  get pegel() { return this.el[this.plan.lied]?.laeuft ? this.plan.pegel : 0; }
  /** Seite im Hintergrund: dort laufen keine Bilder, deshalb sofort anhalten */
  halt() { for (const n in this.el) this._stopp(this.el[n]); }
}

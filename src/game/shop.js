// Münzen, gekaufte Räder und Rekorde (v28), alles nur im Browser gespeichert (Schlüssel talsturm_). Ohne DOM, in Node testbar.
// Münzen gibt es nur fürs Spielen: Fahren, Tricks, Rennen, neue Fundstücke; rund 20 je Minute guten Fahrens. Kein echtes Geld.
import { BIKES, bikeById, trickMul } from '../bike/bikes.js';
import { KLEIDER, kleidById } from '../bike/kleidung.js';

const KEY = { muenzen: 'talsturm_muenzen', raeder: 'talsturm_raeder', rad: 'talsturm_rad', rekorde: 'talsturm_rekorde', kleider: 'talsturm_kleider' };
export const START = 150;
export const LOHN = { meter: 40, punkte: 150, hoechstens: 40, ziel: 10, bestzeit: 10, gold: 30, silber: 20, bronze: 10, fund: 15 };

const num = (v) => Number.isFinite(v) && v >= 0;
function read(store, k, ok, d) { try { const v = JSON.parse(store?.getItem(k) ?? 'null'); return v !== null && ok(v) ? v : d; } catch { return d; } }
function write(store, k, v) { try { store?.setItem(k, JSON.stringify(v)); } catch { /* gesperrt oder voll: gilt nur für diese Sitzung */ } }

export class Shop {
  /** goldFrei: () => alle Rennen mit Gold (für die Legende) */
  constructor(store, goldFrei = () => false, aufgabenFrei = () => false, serienFrei = () => false) {
    this.store = store; this.goldFrei = goldFrei; this.aufgabenFrei = aufgabenFrei; this.serienFrei = serienFrei; this.onChange = null;
    this.muenzen = read(store, KEY.muenzen, num, START);
    const own = read(store, KEY.raeder, Array.isArray, []);
    this.own = new Set([BIKES[0].id, ...own.filter((id) => BIKES.some((b) => b.id === id))]);
    const r = read(store, KEY.rad, (v) => typeof v === 'object', {});
    this.farben = {};
    for (const b of BIKES) { const f = r.farben?.[b.id]; this.farben[b.id] = Number.isInteger(f) && b.farben[f] ? f : 0; }
    this.rad = this.own.has(r.id) ? r.id : BIKES[0].id;
    // Helme und Trikots (v43): dieselbe Ablage je Art
    const k = read(store, KEY.kleider, (v) => typeof v === 'object', {});
    this.kleid = {};
    for (const art in KLEIDER) {
      const L = KLEIDER[art], o = k[art] || {}, hab = Array.isArray(o.own) ? o.own.filter((id) => L.some((x) => x.id === id)) : [];
      const own = new Set([L[0].id, ...hab]), farben = {};
      for (const x of L) { const f = o.farben?.[x.id]; farben[x.id] = Number.isInteger(f) && x.farben[f] ? f : 0; }
      this.kleid[art] = { own, farben, an: own.has(o.an) ? o.an : L[0].id };
    }
    this.rest = 0; this.offen = false;   // Bruchteile einer Münze, ungespeicherte Münzen
  }
  get bike() { return bikeById(this.rad); }
  get farbe() { return this.farben[this.rad]; }
  get trickMul() { return trickMul(this.bike); }
  save() { write(this.store, KEY.muenzen, Math.floor(this.muenzen)); write(this.store, KEY.raeder, [...this.own]); write(this.store, KEY.rad, { id: this.rad, farben: this.farben });
    write(this.store, KEY.kleider, Object.fromEntries(Object.entries(this.kleid).map(([a, k]) => [a, { own: [...k.own], an: k.an, farben: k.farben }]))); this.offen = false; this.onChange?.(); }
  /** Münzen gutschreiben; Rückgabe: ganze Münzen */
  earn(n, sofort = true) {
    if (!(n > 0)) return 0;
    this.rest += n;
    const g = Math.floor(this.rest + 1e-9);
    this.rest -= g; this.muenzen += g;
    if (g) { this.offen = true; if (sofort) this.save(); }
    return g;
  }
  /** je Bild: gefahrene Strecke zählt nur am Boden und ohne Sturz; gespeichert wird gesammelt (main.js) */
  fahren(dt, P) { if (P.grounded && !(P.crashed > 0) && P.speed > 2) this.earn(P.speed * dt / LOHN.meter, false); }
  tricks(punkte) { return this.earn(Math.min(LOHN.hoechstens, punkte / LOHN.punkte)); }
  rennen(r) { return this.earn(LOHN.ziel + (r.newBest ? LOHN.bestzeit + (r.medal ? LOHN[r.medal] : 0) : 0)); }
  hat(id) { return this.own.has(id); }
  frei(b) { return (b.req !== 'gold' || this.goldFrei()) && (b.req !== 'aufgaben' || this.aufgabenFrei()) && (b.req !== 'serien' || this.serienFrei()); }
  kaufen(id) {
    const b = BIKES.find((x) => x.id === id);
    if (!b || this.hat(id) || !this.frei(b) || this.muenzen < b.price) return false;
    this.muenzen -= b.price; this.own.add(id); this.rad = id;
    this.save();
    return true;
  }
  nehmen(id) { if (!this.hat(id)) return false; this.rad = id; this.save(); return true; }
  /** Farbe wählen; bei einem fremden Rad nur als Vorschau (wird nicht gespeichert) */
  faerben(id, f) { const b = bikeById(id); if (b.id !== id || !b.farben[f]) return false; this.farben[id] = f; if (this.hat(id)) this.save(); return true; }
  /** angezogen: [Helm, Farbe, Trikot, Farbe] */
  get outfit() { return ['helm', 'trikot'].flatMap((a) => { const k = this.kleid[a]; return [kleidById(a, k.an), k.farben[k.an]]; }); }
  /** Regal im Laden für 'rad', 'helm' oder 'trikot' mit denselben Handgriffen */
  regal(art) {
    if (art === 'rad') return { liste: BIKES, an: this.rad, farben: this.farben, hat: (id) => this.hat(id), kaufen: (id) => this.kaufen(id), nehmen: (id) => this.nehmen(id), faerben: (id, f) => this.faerben(id, f) };
    const k = this.kleid[art], L = KLEIDER[art], hat = (id) => k.own.has(id);
    return {
      liste: L, an: k.an, farben: k.farben, hat,
      kaufen: (id) => {
        const x = L.find((q) => q.id === id);
        if (!x || hat(id) || !this.frei(x) || this.muenzen < x.price) return false;
        this.muenzen -= x.price; k.own.add(id); k.an = id; this.save(); return true;
      },
      nehmen: (id) => { if (!hat(id)) return false; k.an = id; this.save(); return true; },
      faerben: (id, f) => { const x = L.find((q) => q.id === id); if (!x?.farben[f]) return false; k.farben[id] = f; if (hat(id)) this.save(); return true; },
    };
  }
}

/** Rekorde je Modus: Punkte einer Fahrt, beste Kombi, Weite im Endlos (Bestzeiten der Rennen speichert race.js) */
export class Rekorde {
  constructor(store) {
    this.store = store;
    const o = read(store, KEY.rekorde, (v) => typeof v === 'object', {});
    this.r = {};
    for (const m of ['endlos', 'park']) { this.r[m] = {}; for (const k of ['punkte', 'kombi', 'weite']) this.r[m][k] = num(o[m]?.[k]) ? o[m][k] : 0; }
    this.start('endlos');
  }
  start(modus) { this.modus = modus; this.alt = { ...this.r[modus] }; this.gemeldet = false; this.offen = false; }
  /** Stand der laufenden Fahrt; true, wenn sie gerade den alten Punkterekord überholt hat */
  melde(werte) {
    const R = this.r[this.modus];
    for (const k in werte) if (werte[k] > R[k]) { R[k] = Math.round(werte[k]); this.offen = true; }
    if (!this.gemeldet && this.alt.punkte > 0 && werte.punkte > this.alt.punkte) { this.gemeldet = true; return true; }
    return false;
  }
  save() { if (this.offen) { write(this.store, KEY.rekorde, this.r); this.offen = false; } }
}

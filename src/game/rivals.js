// Gegnerfeld eines Rennens (v40): lädt die Aufnahmen, nimmt die eigene Fahrt auf und sagt, wer vorn liegt.
import { Ghost, GhostRec, gegnerFuer, ladeGeist, merkeGeist, stand } from './ghost.js';

const KEY = 'talsturm_gegner';

export class Rivals {
  /** holen(id): Aufnahme des Rennfahrers einer Strecke als Objekt (Promise). */
  constructor(store, holen) {
    this.store = store; this.holen = holen; this.akte = new Map();
    this.rec = new GhostRec(); this.plan = null; this.L = []; this.s = 0; this.lauf = 0; this.neu = null;
    try { this.an = store?.getItem(KEY) !== 'aus'; } catch { this.an = true; }
  }
  schalten() { this.an = !this.an; try { this.store?.setItem(KEY, this.an ? 'an' : 'aus'); } catch { /* ohne Speicher */ } if (!this.an) this.zeigen([]); return this.an; }
  zeigen(L) { this.L = L; this.neu?.(L); }

  /** Aufnahme schon vor dem Start holen, damit alle rechtzeitig dastehen. */
  bereit(id) { if (!this.akte.has(id)) this.akte.set(id, Promise.resolve(this.holen(id)).catch(() => null)); return this.akte.get(id); }

  /** id: Strecke der Aufnahme, best: eigene Bestzeit oder null, feld: feste Gegner der Rennserie (dann ohne eigenen Geist). */
  async start(plan, id, best, feld = null) {
    const lauf = ++this.lauf;
    this.plan = plan; this.rec.start(); this.s = 0;
    this.zeigen([]);
    if (!this.an) return;
    const du = feld ? null : ladeGeist(this.store, plan, best), r = await this.bereit(id);
    if (lauf !== this.lauf) return;
    const L = [];
    try { if (r) for (const g of feld || gegnerFuer(plan, best)) L.push({ ...g, ghost: new Ghost(r, g.k) }); } catch { /* Aufnahme unlesbar: Rennen läuft ohne Gegner */ }
    if (du) L.push({ id: 'du', name: 'Bestfahrt', farbe: '#c6d64a', seite: 0, start: 0, ghost: du });
    this.zeigen(L);
  }
  /** In jedem festen Schritt des Rennens; s null: gerade neben der Strecke. */
  tick(t, phys, s) { if (s !== null) this.s = s; if (this.plan) this.rec.tick(t, phys, this.s); }
  /** Ziel: Bestfahrt merken. */
  ziel(t, bestzeit) { const p = this.plan; this.plan = null; if (p && bestzeit) merkeGeist(this.store, p, this.rec.ende(t)); }
  /** Abbruch: alle weg. */
  stop() { this.lauf++; this.plan = null; this.zeigen([]); }
  /** Platz und Abstand oder null (ohne Gegner, in den ersten zwei Sekunden). */
  stand(t) { return this.plan && this.L.length && t > 2 ? stand(this.L, t, this.s) : null; }
}

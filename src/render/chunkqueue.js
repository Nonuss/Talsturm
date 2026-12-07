// Reihenfolge beim Nachladen der Welt: Stücke von 64 m mit drei Teilen (Trail-Streifen, Gelände, Wald).
// Beim Fahrer (sein Stück und die Nachbarn) kommt alles sofort, sonst höchstens ein Teil je Bild, nächstes Stück zuerst.
export const PARTS = ['strip', 'land', 'forest'];
const MAX_WAIT = 2;

export class ChunkQueue {
  constructor({ chunk = 64, back = 150, ahead = 700 } = {}) {
    this.chunk = chunk; this.back = back; this.ahead = ahead;
    this.map = new Map();   // k -> Menge fertiger Teile
    this.wait = new Set();  // beim Hintergrund-Bau angeforderte Teile ("k:teil")
  }
  /** Teil wurde beim Hintergrund-Bau angefordert: nicht nochmal ausgeben, bis done kommt. Höchstens MAX_WAIT zugleich. */
  pending(k, part) { this.wait.add(`${k}:${part}`); }
  isPending(k, part) { return this.wait.has(`${k}:${part}`); }
  get size() { return this.map.size; }
  has(k, part) { return !!this.map.get(k)?.has(part); }
  done(k, part) { this.wait.delete(`${k}:${part}`); if (!this.map.has(k)) this.map.set(k, new Set()); this.map.get(k).add(part); }

  /** Was in diesem Bild zu tun ist: Stücke zum Freigeben und Teile zum Bauen. */
  plan(d) {
    const C = this.chunk, kA = Math.max(0, Math.floor((d - this.back) / C)), kB = Math.floor((d + this.ahead) / C), kR = Math.floor(Math.max(0, d) / C);
    const drop = [];
    for (const k of this.map.keys()) if (k < kA || k > kB) { drop.push(k); this.map.delete(k); }
    for (const w of this.wait) { const k = +w.split(':')[0]; if (k < kA || k > kB) this.wait.delete(w); }
    const build = [];
    const missing = (k) => PARTS.filter((p) => !this.has(k, p));
    for (let k = kR - 1; k <= kR + 1; k++) if (k >= kA && k <= kB) for (const part of missing(k)) build.push({ k, part });
    if (this.wait.size >= MAX_WAIT) return { drop, build };
    const open = (k) => missing(k).filter((p) => !this.isPending(k, p));
    for (let i = 2; i <= kB - kA; i++) {
      const k = [kR + i, kR - i].find((q) => q >= kA && q <= kB && open(q).length);
      if (k !== undefined) { build.push({ k, part: open(k)[0] }); break; }
    }
    return { drop, build };
  }
}

// Geister im Rennen (v40): Aufnahme einer Fahrt mit 10 Bildern je Sekunde, dicht verpackt (Text für den Speicher, rund 40 kB
// für vier Minuten), und Abspielen mit weichen Zwischenlagen. Ohne DOM und THREE, in Node prüfbar.
// Je Bild 7 Zahlen: Aufstandspunkt x, y, z (cm, als Schritt zum vorigen), Nicken, Richtung, Schräglage (1/10000), Strecke (dm).
export const HZ = 10;
const N = 7, VERSION = 1;

const zuText = (a) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const ausText = (t) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer, 0, b.length >> 1); };
const eng = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Aufnahme: start() beim Losfahren, tick() in jedem festen Schritt mit der Rennuhr t. */
export class GhostRec {
  constructor() { this.start(); }
  start() { this.d = []; this.p = null; this.o = null; }
  tick(t, phys, s) {
    if (t < this.d.length / N / HZ - 1e-9) return;
    const P = phys.pos, c = Math.cos(phys.pitch), k = phys.B.H - (phys.w[0].s + phys.w[1].s) / 2 + phys.B.r - 0.02, q = [P.x, P.y - k * c, P.z];
    // Achse des Rahmens: beim Salto liegt der Aufstandspunkt über dem Schwerpunkt
    q[0] += Math.sin(phys.heading) * Math.sin(phys.pitch) * k; q[2] += -Math.cos(phys.heading) * Math.sin(phys.pitch) * k;
    if (!this.p) { this.o = q.map((v) => Math.round(v * 100)); this.p = [...this.o]; }
    const e = [];
    for (let i = 0; i < 3; i++) { const v = eng(q[i] * 100 - this.p[i]); this.p[i] += v; e.push(v); }
    this.d.push(...e, eng(wrap(phys.pitch) * 1e4), eng(wrap(phys.heading) * 1e4), eng(wrap(phys.lean || 0) * 1e4), eng(s * 10));
  }
  /** Fertige Aufnahme mit Endzeit. */
  ende(t) { return { v: VERSION, t: Math.round(t * 1000) / 1000, o: this.o || [0, 0, 0], d: zuText(Int16Array.from(this.d)) }; }
}

/** Abspielen; dehnung: 1,02 fährt zwei Prozent langsamer als aufgenommen (Medaillenzeiten aus derselben Fahrt). */
export class Ghost {
  constructor(rec, dehnung = 1) {
    const a = ausText(rec.d), n = Math.floor(a.length / N);
    if (rec.v !== VERSION || n < 2) throw new Error('Geist nicht lesbar');
    this.n = n; this.k = dehnung; this.t = rec.t * dehnung;
    this.x = new Float32Array(n * N);
    const p = [...rec.o];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) { p[j] += a[i * N + j]; this.x[i * N + j] = p[j] / 100; }
      for (let j = 3; j < 6; j++) this.x[i * N + j] = a[i * N + j] / 1e4;
      this.x[i * N + 6] = a[i * N + 6] / 10;
    }
    this.out = { x: 0, y: 0, z: 0, pitch: 0, heading: 0, lean: 0, s: 0, v: 0, da: true };
  }
  /** Lage zur Rennzeit t; da: false, sobald er im Ziel ist. */
  at(t) {
    const X = this.x, O = this.out, f = Math.max(0, Math.min(this.n - 1.001, t / this.k * HZ)), i = Math.floor(f), u = f - i;
    const g = (j, o) => X[Math.max(0, Math.min(this.n - 1, i + o)) * N + j];
    const weit = Math.hypot(g(0, 1) - g(0, 0), g(2, 1) - g(2, 0)) > 4;   // nach einem Sturz versetzt: nicht hinüberziehen
    ['x', 'y', 'z'].forEach((k, j) => {
      const a = g(j, -1), b = g(j, 0), c = g(j, 1), d = g(j, 2);
      O[k] = weit ? b : b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    });
    ['pitch', 'heading', 'lean'].forEach((k, j) => { const a = g(3 + j, 0); O[k] = a + wrap(g(3 + j, 1) - a) * u; });
    O.s = g(6, 0) + (g(6, 1) - g(6, 0)) * u;
    O.v = weit ? 0 : Math.hypot(g(0, 1) - g(0, 0), g(1, 1) - g(1, 0), g(2, 1) - g(2, 0)) * HZ / this.k;
    O.da = t < this.t;
    return O;
  }
  /** Zu welcher Rennzeit war er an Strecke s? (für den Abstand in Sekunden) */
  zeitBei(s) {
    let i = this.h || 0; const S = (k) => this.x[k * N + 6];
    if (S(i) > s) i = 0;
    while (i < this.n - 2 && S(i + 1) < s) i++;
    this.h = i;
    const d = S(i + 1) - S(i);
    return (i + (d > 0 ? Math.max(0, Math.min(1, (s - S(i)) / d)) : 0)) / HZ * this.k;
  }
}

const KEY = (plan) => `talsturm_geist_${plan.id}`, SIG = (plan) => `${plan.start}_${plan.finish}`;
/** Eigene Bestfahrt laden; passt sie nicht mehr zur Strecke oder zur Bestzeit, zählt sie nicht. */
export function ladeGeist(store, plan, best) {
  try { const o = JSON.parse(store?.getItem(KEY(plan)) ?? 'null'); return o && o.sig === SIG(plan) && best && Math.abs(o.t - best) < 0.05 ? new Ghost(o) : null; } catch { return null; }
}
export function merkeGeist(store, plan, rec) { try { store?.setItem(KEY(plan), JSON.stringify({ ...rec, sig: SIG(plan) })); return true; } catch { return false; } }

// Gegner: drei erfundene Fahrer, die genau die Medaillenzeiten fahren
export const GEGNER = [
  { id: 'gold', name: 'Vroni', k: 1.02, seite: 0.45, start: 1, farbe: '#d9a52b' },
  { id: 'silber', name: 'Xaver', k: 1.1, seite: -0.45, start: -1, farbe: '#b9c2c6' },
  { id: 'bronze', name: 'Burgi', k: 1.22, seite: 0.1, start: 1.9, farbe: '#b8763f' },
];
/** Wer fährt mit? Nur Gegner, die noch zu schlagen sind; hast du Gold, fährt Vroni trotzdem weiter mit. */
export function gegnerFuer(plan, best) {
  const M = plan.medals;
  if (!M) return [];
  const L = GEGNER.filter((g) => !best || best > M[g.id]);
  return L.length ? L : [GEGNER[0]];
}
/** Platz und Abstand zum nächsten Fahrer vor dir (oder hinter dir, wenn du führst). L: [{ name, ghost }]. */
export function stand(L, t, s) {
  const d = L.map((g) => ({ name: g.name, d: t - g.ghost.zeitBei(s) })).sort((a, b) => a.d - b.d);   // d > 0: er war früher hier
  const vor = d.filter((g) => g.d > 0), hinter = d.filter((g) => g.d <= 0);
  return { platz: vor.length + 1, von: L.length + 1, vor: vor[0] || null, hinter: hinter[hinter.length - 1] || null };
}

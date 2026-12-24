// Wiederholung: nimmt die letzten Sekunden als Lagen aller beweglichen Teile auf (Rad, Knochen des Fahrers, auch im Sturz)
// und sucht dazu Kameras am Streckenrand. Alles hängt nur von der Zeit ab, so kann man beliebig vor und zurück springen.
export const RATE = 1 / 40, DAUER = 18;
const N = 10;   // Werte je Teil: Ort, Drehung, Größe
// Werte je Bild neben den Teilen
export const FELD = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'heading', 's', 'luft', 'sturz', 'uhr', 'staub', 'hx', 'hy', 'hz', 'skid', 'schnitt'];
const F = FELD.length;

export class Recorder {
  constructor(sek = DAUER) { this.cap = Math.ceil(sek / RATE); this.n = 0; this.head = 0; this.acc = 0; this.nodes = null; }
  /** nodes: Objekte mit position, quaternion, scale (three.js), Reihenfolge fest */
  setNodes(nodes) {
    this.nodes = nodes; this.data = new Float32Array(this.cap * nodes.length * N); this.meta = new Float64Array(this.cap * F); this.clear();
  }
  clear() { this.n = 0; this.head = 0; this.acc = RATE; }
  get dauer() { return Math.max(0, this.n - 1) * RATE; }
  /** Je Bild mit der gespielten Zeit dt; get() liefert die Werte aus FELD, nur wenn ein Bild fällig ist. */
  push(dt, get) {
    if (!this.nodes) return;
    this.acc += dt;
    if (this.acc < RATE) return;
    this.acc = Math.min(this.acc - RATE, RATE);
    const i = this.head, m = get(), M = this.meta, v = this.n ? this._row(this.n - 1) : null;
    FELD.forEach((k, j) => { M[i * F + j] = m[k] ?? 0; });
    // Neustart oder Sprung über die Karte: dort nicht dazwischen mischen
    if (v !== null && Math.hypot(m.x - M[v * F], m.y - M[v * F + 1], m.z - M[v * F + 2]) > 2.5 + Math.hypot(m.vx, m.vy, m.vz) * 0.12) M[i * F + F - 1] = 1;
    const D = this.data; let o = i * this.nodes.length * N;
    for (const q of this.nodes) { q.position.toArray(D, o); q.quaternion.toArray(D, o + 3); q.scale.toArray(D, o + 7); o += N; }
    this.head = (i + 1) % this.cap; this.n = Math.min(this.n + 1, this.cap);
  }
  _row(k) { return (this.head - this.n + k + this.cap * 2) % this.cap; }
  /** Werte zur Zeit t (0 bis dauer), ohne Teile */
  at(t, out = {}) {
    const f = Math.max(0, Math.min(this.n - 1, t / RATE)), k = Math.min(this.n - 1, Math.floor(f)), k2 = Math.min(this.n - 1, k + 1), M = this.meta;
    const a = this._row(k) * F, b = this._row(k2) * F, w = M[b + F - 1] ? 0 : f - k;
    for (let j = 0; j < F; j++) out[FELD[j]] = M[a + j] + (M[b + j] - M[a + j]) * w;
    const dh = M[b + 6] - M[a + 6]; out.heading = M[a + 6] + Math.atan2(Math.sin(dh), Math.cos(dh)) * w;
    out.luft = M[a + 8]; out.sturz = M[a + 9]; out.schnitt = M[a + F - 1]; out.k = k; out.k2 = k2; out.w = w;
    return out;
  }
  /** Teile auf die Lage zur Zeit t stellen */
  apply(t, m = this.at(t)) {
    const D = this.data, L = this.nodes.length * N; let a = this._row(m.k) * L, b = this._row(m.k2) * L; const w = m.w;
    for (const q of this.nodes) {
      const l = (j) => D[a + j] + (D[b + j] - D[a + j]) * w;
      q.position.set(l(0), l(1), l(2));
      let dot = 0; for (let j = 3; j < 7; j++) dot += D[a + j] * D[b + j];
      const s = dot < 0 ? -1 : 1, lq = (j) => D[a + j] + (s * D[b + j] - D[a + j]) * w;
      q.quaternion.set(lq(3), lq(4), lq(5), lq(6)).normalize();
      q.scale.set(l(7), l(8), l(9));
      a += N; b += N;
    }
    return m;
  }
  /** Fahrtrichtung um t herum, über 1,2 s gemittelt (ruhig genug für Kameras); fällt auf die Rahmenrichtung zurück */
  dir(t, out = {}) {
    const A = this.at(t - 0.6), B = this.at(t + 0.6), C = this.at(t);
    let x = B.x - A.x, z = B.z - A.z; const l = Math.hypot(x, z);
    if (l < 0.6 || l > 40) { x = Math.sin(C.heading); z = -Math.cos(C.heading); } else { x /= l; z /= l; }
    out.x = x; out.z = z; return out;
  }
  /** Schnitt (Neustart) zwischen a und b? */
  schnitt(a, b) { for (let k = Math.ceil(a / RATE) + 1; k <= b / RATE && k < this.n; k++) if (this.meta[this._row(k) * F + F - 1]) return k * RATE; return null; }
}

/** Freie Sicht von c auf den Punkt p: kein Hügel, kein Stamm und kein Haus dazwischen. T: terrain */
export function sicht(T, c, p) {
  const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, L = Math.hypot(dx, dz) || 1e-6, n = Math.max(2, Math.ceil(L / 1.5));
  for (let i = 0; i < n; i++) { const u = i / n; if (T.ground(c.x + dx * u, c.z + dz * u, c.y + dy * u + 3) > c.y + dy * u - 0.05) return false; }
  let frei = true;
  const cb = (o) => {
    if (!frei) return;
    const u = Math.max(0, Math.min(1, ((o.x - c.x) * dx + (o.z - c.z) * dz) / (L * L))), d = Math.hypot(c.x + dx * u - o.x, c.z + dz * u - o.z);
    if (o.top !== undefined && o.top < c.y + dy * u - 0.2) return;   // darüber hinweg
    if (d < (o.r || 0.3) + (o.type === 'baum' ? 1.5 : 0.3)) frei = false;   // Äste mitgerechnet
  };
  for (let i = 0; i <= Math.ceil(L / 6); i++) { const u = Math.min(1, i * 6 / L); T.colliders(c.z + dz * u, cb, c.x + dx * u); }
  return frei;
}

const ORT = [[1, 6, 1.5], [-1, 6, 1.5], [1, 9, 2.4], [-1, 9, 2.4], [1, 5, 3.2], [-1, 5, 3.2], [1, 13, 4], [-1, 13, 4]];   // Seite, Abstand, Höhe
/** Standplatz am Rand für die Zeit a bis b: der mit der besten Sicht; null, wenn keiner taugt. minH: über Zuschauer hinweg */
export function standplatz(R, T, a, b, minH = 0, start = 0) {
  const mitte = R.at(a + (b - a) * 0.62), d = R.dir(a + (b - a) * 0.62); let best = null, bs = 0;
  for (let i = 0; i < ORT.length; i++) {
    const [s, q, h] = ORT[(i + start) % ORT.length], x = mitte.x - d.z * s * q, z = mitte.z + d.x * s * q;
    const c = { x, z, y: T.ground(x, z, mitte.y + 4) + Math.max(h, minH) };
    let n = 0; for (let k = 0; k <= 6; k++) if (sicht(T, c, R.at(a + (b - a) * k / 6))) n++;
    if (n > bs + (i ? 0.5 : 0)) { bs = n; best = c; }
    if (bs === 7) break;
  }
  return bs >= 4 ? best : null;
}

/** Schnittliste für die Kamera „Regie“: [{ a, b, art, c, seite }]. Sprünge ab 0,5 s bekommen eine eigene Einstellung. */
export function regie(R, T, minH = 0) {
  const D = R.dauer, luft = []; let a = null;
  for (let t = 0; t <= D; t += RATE) { const m = R.at(t); if (m.luft && !m.sturz) a ??= t; else if (a !== null) { if (t - a > 0.5) luft.push([Math.max(0, a - 0.9), Math.min(D, t + 0.8)]); a = null; } }
  if (a !== null && D - a > 0.5) luft.push([Math.max(0, a - 0.9), D]);
  const teile = []; let t = 0;
  const strecke = (von, bis) => { const n = Math.max(1, Math.round((bis - von) / 3)); for (let i = 0; i < n; i++) teile.push({ a: von + (bis - von) * i / n, b: von + (bis - von) * (i + 1) / n }); };
  for (const [u, v] of luft) {
    const w = Math.max(u, t); if (v - w < 0.8) continue;
    if (w - t > 1.1) strecke(t, w); else if (teile.length) teile[teile.length - 1].b = w;
    teile.push({ a: teile.length ? w : 0, b: v, sprung: true }); t = v;
  }
  if (D - t > 1.1 || !teile.length) strecke(t, D); else teile[teile.length - 1].b = D;
  // Neustarts sind immer auch Kameraschnitte: naher Wechsel rückt dorthin, sonst kommt ein neuer dazu
  for (let c = R.schnitt(0, D); c; c = R.schnitt(c, D)) {
    const n = teile.findIndex((q, i) => i && Math.abs(q.a - c) < 0.5);
    if (n > 0) { teile[n - 1].b = c; teile[n].a = c; continue; }
    const k = teile.findIndex((q) => c > q.a && c < q.b);
    if (k >= 0 && teile[k].b - c > 0.05) { teile.splice(k + 1, 0, { ...teile[k], a: c }); teile[k].b = c; }
  }
  const fahrt = ['vorn', 'seite', 'stand', 'drohne'], sprung = ['stand', 'kreis', 'stand', 'vorn']; let i = 0, j = 0;
  for (const q of teile) {
    q.art = q.sprung ? sprung[j++ % 4] : fahrt[i++ % 4];
    if (q.art === 'stand') { q.c = standplatz(R, T, q.a, q.b, minH, j * 3); if (!q.c) q.art = q.sprung ? 'kreis' : 'drohne'; }
    q.seite = offen(R, T, q.a, q.b);
  }
  return teile;
}

/** Seite (1 rechts, -1 links) mit freierer Sicht für mitfahrende Kameras */
export function offen(R, T, a, b) {
  const z = [0, 0];
  for (let k = 0; k <= 5; k++) { const t = a + (b - a) * k / 5, m = R.at(t), d = R.dir(t); [1, -1].forEach((s, i) => { const x = m.x - d.z * s * 5, zz = m.z + d.x * s * 5; if (sicht(T, { x, z: zz, y: Math.max(m.y + 0.8, T.ground(x, zz, m.y + 4) + 0.6) }, m)) z[i]++; }); }
  return z[1] > z[0] ? -1 : 1;
}

/** Kamera zur Zeit t: { x, y, z, lx, ly, lz, fov }. frei: { az, el, dist, zoom } für die eigene Kamera. */
export function kamera(R, T, t, q, frei, minH = 0) {
  const m = R.at(t), d = R.dir(t), s = q.seite || 1, o = { lx: m.x, ly: m.y + 0.1, lz: m.z, fov: 46 }, rx = -d.z, rz = d.x;
  const um = (vor, quer, hoch) => { o.x = m.x + d.x * vor + rx * quer; o.z = m.z + d.z * vor + rz * quer; o.y = m.y + hoch; };
  if (q.art === 'stand' && q.c) { o.x = q.c.x; o.y = q.c.y; o.z = q.c.z; o.fov = 0; }
  else if (q.art === 'seite') um(0.8, s * 4.6, 0.35);
  else if (q.art === 'vorn') um(4.8, s * 1.5, 0.1);
  else if (q.art === 'drohne') { um(-6.5, s * 1.5, 3.4); o.fov = 58; }
  else if (q.art === 'kreis') { const u = (t - q.a) / Math.max(0.5, q.b - q.a), w = (s * (0.35 + 1.5 * u)) * Math.PI; um(Math.cos(w) * -4.8, Math.sin(w) * 4.8, 0.9 - 0.7 * u); }
  else if (q.art === 'frei') { const c = Math.cos(frei.el) * frei.dist, w = frei.az; um(-Math.cos(w) * c, Math.sin(w) * c, Math.sin(frei.el) * frei.dist); o.fov = frei.fov; }
  const g = T.ground(o.x, o.z, o.y + 2) + (q.art === 'frei' || q.art === 'vorn' ? 0.25 : 0.5);
  o.y = Math.max(o.y, g, q.art === 'frei' ? -1e9 : T.ground(o.x, o.z, o.y + 2) + minH);
  if (!o.fov) o.fov = Math.max(14, Math.min(62, 2 * Math.atan(2.5 / Math.hypot(o.x - m.x, o.y - m.y, o.z - m.z)) * 180 / Math.PI));   // zoomt mit: der Fahrer bleibt gleich groß
  return o;
}

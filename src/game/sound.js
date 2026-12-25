// Fahrgeräusche und Rufe aus echten Aufnahmen (v28, CC0, Quellen in public/audio/QUELLEN.md): Fahrtwind, Reifen auf Erde und
// Kies, Freilauf, Rutschen, Landungen, Kette, Stürze, dazu Jubel nach Tricks und kurze Schrecklaute beim Sturz (seit v29 keine Schreie mehr).
// Zwei Kanäle: Rad und Fahrer (master) sowie die Umwelt (umwelt: Wind, Tiere, Wetter, Publikum, Raketen). Läuft ein Lied, ist die
// Umwelt stumm: dann hört man nur Lied, Rad, Sprünge, Stürze und Rufe (Noah, 25.12.).
// Taste T schaltet den Ton, gemerkt unter talsturm_ton. In Pause, Menü und Hintergrund verstummt alles.
import { audioCtx, beepStumm } from './beep.js';
import { M } from './mood.js';

const KEY = 'talsturm_ton', PAD = 0.12;   // Rand der Schleifen (tools/ton_schneiden.py)
const LOOPS = { wind: 8, reifen_erde: 7, reifen_kies: 7, freilauf: 5, rutschen: 0.85, voegel: 24, glocken: 16 };
/** Dauerklänge der Umwelt; alle übrigen gehören zum Rad */
export const UMWELT = ['wind', 'voegel', 'glocken'];
const SETS = {
  landung: ['landung1', 'landung2', 'landung3'], aufprall: ['aufprall1', 'aufprall2', 'aufprall3'], kette: ['kette1', 'kette2', 'kette3'],
  ja: ['ja1', 'ja2', 'ja3', 'ja4'], juhu: ['juhu1', 'juhu2'], schreck: ['schreck1', 'schreck2'], au: ['au1', 'au2'], muh: ['muh1', 'muh2'],
};
// Reifen je Boden: Anteil Kies, Klangfarbe (Tiefpass Hz), Lautstärke, Tonhöhe
const TIRE = {
  'Erde fest': [0.12, 5200, 0.8, 1], 'Erde lose': [0.75, 9000, 1, 1], Wurzeln: [0.2, 3000, 1, 0.82], Fels: [0.45, 8000, 0.75, 1.15],
  Holz: [0, 1300, 1.25, 0.62], Gras: [0, 2300, 0.6, 0.9],
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function soundOn() {
  try { return localStorage.getItem(KEY) !== 'aus'; } catch { return true; }
}

/**
 * Welcher Ruf passt? (ohne Ton, in Node getestet) e: Ereignis der Physik, pts: Punkte der Tricks dieses Sprungs,
 * since: Sekunden seit dem letzten Ruf, r: Zufall 0 bis 1. Rückgabe: 'ja' | 'juhu' | 'schreck' | null
 */
export function shout(e, pts, speed, since, r) {
  if (e.type === 'crash') return speed > 4 && r < 0.65 ? 'schreck' : null;   // nicht bei jedem Sturz
  if (e.type !== 'land' || !e.clean) return null;
  if (pts >= 1200) return since > 2 ? (r < 0.65 ? 'ja' : 'juhu') : null;   // großer Trick: fast immer
  if (pts >= 350) return since > 4 && r < 0.8 ? 'ja' : null;
  return (e.airTime || 0) > 1.2 && since > 14 && r < 0.45 ? 'juhu' : null;   // weiter Sprung ohne Trick: selten
}

export class BikeSound {
  constructor() { this.on = soundOn(); this.ready = false; this.musik = false; this.quiet = false; this.last = {}; this.voiceT = -99; this.slapT = 0; }

  /** Lautstärke-Ziel weich setzen (gegen Knacken). */
  _set(param, v, k = 0.06) { param.setTargetAtTime(v, this.ctx.currentTime, k); }

  _build() {
    const ctx = audioCtx();
    if (!ctx || this.ready) return !!this.ready;
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = this.on && !this.quiet ? 0.9 : 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;   // Schläge übersteuern nicht
    this.master.connect(comp).connect(ctx.destination);
    this.umwelt = ctx.createGain(); this.umwelt.gain.value = this.musik ? 0 : 1; this.umwelt.connect(this.master);
    this.loops = {}; this.buf = {};
    const base = `${import.meta.env.BASE_URL}audio/`;
    const load = (n) => fetch(`${base}${n}.mp3`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b));
    for (const n of Object.keys(LOOPS)) {
      const fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = 'lowpass'; fl.frequency.value = 12000; g.gain.value = 0;
      fl.connect(g).connect(UMWELT.includes(n) ? this.umwelt : this.master);
      const L = this.loops[n] = { fl, g, src: null };
      load(n).then((b) => {
        const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LOOPS[n];
        s.connect(fl); s.start(0, PAD + Math.random() * LOOPS[n] * 0.9); L.src = s;
      }).catch((e) => console.warn('Ton fehlt:', e.message || e));
    }
    for (const n of Object.values(SETS).flat()) load(n).then((b) => { this.buf[n] = b; }).catch((e) => console.warn('Ton fehlt:', e.message || e));
    this._umgebung(ctx);
    this.ready = true;
    return true;
  }

  /** Klang der Stimmung aus Rauschen und Tönen: Regen als Schleife, in der Nacht einzelne Grillen links und rechts. */
  _umgebung(ctx) {
    if (!M.regen && !M.nacht && !M.schnee) return;
    const n = ctx.sampleRate * 6, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const D = b.getChannelData(c);
      if (M.regen) {
        for (let i = 0; i < n; i++) D[i] = (Math.random() * 2 - 1) * 0.16;
        for (let k = 0; k < 900; k++) { const o = Math.floor(Math.random() * (n - 700)), a = 0.1 + Math.random() ** 4 * 0.7, f = 0.05 + Math.random() * 0.16; for (let i = 0; i < 500; i++) D[o + i] += Math.sin(i * f) * a * Math.exp(-i / 70); }   // einzelne Tropfen
      } else if (M.schnee) {   // Winterwind: tiefes, langsam atmendes Rauschen
        let a = 0; for (let i = 0; i < n; i++) { a += ((Math.random() * 2 - 1) - a) * 0.035; const q = i / n * 6.2832; D[i] = a * 1.5 * (0.5 + 0.28 * Math.sin(q * 2 + c) + 0.2 * Math.sin(q * 5 + 2)); }
      } else for (let g = 0; g < 3; g++) {
        const f = 3900 + g * 370 + c * 140, a = 0.05 / (1 + g), takt = 0.62 + g * 0.21 + c * 0.08, ph = Math.random();
        for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate, p = (t / takt + ph) % 1; if (p < 0.34) D[i] += Math.sin(6.2832 * f * t) * a * Math.sin(Math.PI * p / 0.34) * (0.5 + 0.5 * Math.sin(6.2832 * 33 * t)); }
      }
      for (let i = 0; i < 2000; i++) { const k = i / 2000; D[i] = D[i] * k + D[n - 2000 + i] * (1 - k); }   // Naht der Schleife
    }
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; s.loop = true; s.loopEnd = (n - 2000) / ctx.sampleRate; fl.type = 'lowpass'; fl.frequency.value = M.regen ? 5200 : M.schnee ? 900 : 9000; g.gain.value = M.regen ? 0.5 : 0.4;
    s.connect(fl).connect(g).connect(this.umwelt); s.start();
  }

  /** Je Bild, auch in Menü und Siegerehrung: Läuft ein Lied? Dann schweigen die Umwelt und die Pieptöne. */
  lied(an) {
    if (an === this.musik) return;
    this.musik = an; beepStumm(an);
    if (this.ready) this._set(this.umwelt.gain, an ? 0 : 1, an ? 0.12 : 0.8);   // nach dem Lied kommt die Umwelt sanft zurück
  }

  /** Rauschstoß der Umwelt: Dauer, Anstieg, Mittenfrequenz, Lautstärke. */
  _stoss(dauer, an, freq, q, vol, delay = 0) {
    if (!this.ready || !this.on || this.quiet) return;
    const ctx = this.ctx, n = ctx.sampleRate * 2;
    if (!this.rausch) { this.rausch = ctx.createBuffer(1, n, ctx.sampleRate); const D = this.rausch.getChannelData(0); for (let i = 0; i < n; i++) D[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + delay;
    s.buffer = this.rausch; s.loop = true; f.type = q ? 'bandpass' : 'lowpass'; f.frequency.value = freq; if (q) f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + an); g.gain.exponentialRampToValueAtTime(0.0006, t + dauer);
    s.connect(f).connect(g).connect(this.umwelt); s.start(t, Math.random()); s.stop(t + dauer + 0.05);
  }
  /** Jubel vieler Menschen, k 0 bis 1: Rauschen im Bereich der Stimmen, dazu einzelne Rufe. */
  publikum(k) {
    if (!this.ready) return;
    this._stoss(1.6 + 2.4 * k, 0.25, 950, 0.7, 0.16 * k + 0.03); this._stoss(1.2 + 2 * k, 0.15, 2300, 1.1, 0.06 * k + 0.01, 0.1);
    for (let i = 0; i < Math.round(k * 5); i++) this._play(i % 3 ? 'ja' : 'juhu', 0.12 + 0.1 * Math.random(), 0.85 + Math.random() * 0.35, 0.1 + Math.random() * 1.1, this.umwelt);
  }
  /** Rakete: dumpfer Knall, wenn sie aufgeht, danach leises Knistern. */
  knall() {
    this._stoss(0.9, 0.006, 260, 0, 0.5, 1.1);
    for (let i = 0; i < 7; i++) this._stoss(0.05, 0.002, 4200, 2, 0.07, 1.9 + Math.random() * 1.1);
  }

  toggle() {
    this.on = !this.on;
    try { localStorage.setItem(KEY, this.on ? 'an' : 'aus'); } catch { /* privat */ }
    if (this.ready) this._set(this.master.gain, this.on && !this.quiet ? 0.9 : 0, 0.05);
    return this.on;
  }

  /** stumm (Pause, Menü, Hintergrund) oder wieder hörbar */
  mute(q) {
    if (q === this.quiet) return;
    this.quiet = q;
    if (this.ready) this._set(this.master.gain, this.on && !q ? 0.9 : 0, 0.08);
  }

  /** Einzelton aus einer Gruppe, nie zweimal derselbe hintereinander; Rückgabe { src, g } zum Abbrechen */
  _play(set, vol, rate = 1, delay = 0, ziel = this.master) {
    const L = SETS[set].filter((n) => this.buf[n] && (n !== this.last[set] || SETS[set].length < 2));
    if (!L.length || !this.on || this.quiet) return null;
    const n = this.last[set] = L[Math.floor(Math.random() * L.length)], ctx = this.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = this.buf[n]; src.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = vol;
    src.connect(g).connect(ziel); src.start(ctx.currentTime + delay);
    return { src, g };
  }

  /** Je Bild: Dauerklänge nach Tempo, Boden und Rutschen. surf: Name der Bodenart unter dem Hinterrad. */
  update(phys, pedal, surf) {
    if (!this._build()) return;
    const v = phys.speed, grounded = phys.w[0].contact || phys.w[1].contact, roll = grounded && phys.crashed <= 0, S = this.loops;
    const loop = (n, vol, rate, k = 0.06) => { this._set(S[n].g.gain, vol, k); if (S[n].src) this._set(S[n].src.playbackRate, rate, 0.12); };
    this.speed = v;
    // Fahrtwind: ab rund 15 km/h hörbar, wächst mit dem Quadrat; in der Luft allein zu hören
    loop('wind', clamp((v - 3) / 17, 0, 1) ** 1.6 * (roll ? 0.8 : 1.05), 0.85 + v / 45, 0.12);
    const T = TIRE[surf] || TIRE['Erde fest'], a = roll ? clamp(v / 11, 0, 1) ** 1.2 * T[2] : 0, rate = (0.72 + v / 32) * T[3];
    const shake = Math.min(1, (Math.abs(phys.w[0].sv || 0) + Math.abs(phys.w[1].sv || 0)) / 3);   // unruhiger Boden ist lauter
    loop('reifen_erde', a * (1 - T[0]) * (0.75 + 0.6 * shake), rate, 0.04); this._set(S.reifen_erde.fl.frequency, T[1], 0.05);
    loop('reifen_kies', a * T[0] * (0.7 + 0.5 * shake), rate, 0.04);
    loop('rutschen', roll ? clamp((phys.skid - 0.6) / 3, 0, 1) * 0.9 : 0, 0.8 + v / 40, 0.04);
    // Freilauf: surrt, sobald nicht getreten wird, Tonhöhe folgt der Raddrehung
    loop('freilauf', !pedal && v > 1 && phys.crashed <= 0 ? 0.1 + 0.12 * clamp(v / 12, 0, 1) : 0, clamp(0.45 + v / 13, 0.5, 1.7), 0.05);
    // Kette schlägt an den Rahmen, wenn es ruppig wird
    this.slapT -= 1 / 60;
    if (roll && shake > 0.45 && this.slapT <= 0) { this._play('kette', 0.1 + 0.2 * shake); this.slapT = 0.22 + Math.random() * 0.3; }
  }

  /** Klang der Natur (v44): Vogelstimmen, im Fahrtwind leiser; Kuhglocken und ab und zu ein Muhen nach dem Abstand der nächsten Kuh. */
  natur(kuhD) {
    if (!this.ready) return;
    const S = this.loops, v = this.speed || 0, still = M.regen || M.nacht || M.schnee;
    this._set(S.voegel.g.gain, still ? 0 : 0.2 * (1 - 0.75 * clamp((v - 3) / 14, 0, 1)) * (M.id === 'morgen' ? 1.4 : 1), 0.5);
    const n = clamp(1 - kuhD / 75, 0, 1);
    this._set(S.glocken.g.gain, M.nacht || M.schnee ? 0 : 0.5 * n * n, 0.25);
    this.muhT = (this.muhT ?? 4) - 1 / 60;
    if (n > 0.55 && this.muhT < 0) { this._play('muh', 0.16 + 0.3 * n * n, 0.92, 0, this.umwelt); this.muhT = 9 + Math.random() * 16; }
  }

  /** Ereignis: Landung, harte Landung, Aufprall, Sturz, Körper schlägt auf (koerper). pts: Punkte der Tricks dieses Sprungs. */
  event(e, pts = 0) {
    if (!this.ready || !this.on || this.quiet) return;
    const now = this.ctx.currentTime, i = e.impact || 0;
    if (e.type === 'land' && i > 0.6) {
      const k = clamp(i / 6, 0.12, 1);
      this._play('landung', 0.25 + 0.75 * k, 1.1 - 0.25 * k);
      if (k > 0.3) this._play('kette', 0.45 * k, 1, 0.03);
    } else if (e.type === 'hardland') { this._play('landung', 1, 0.8); this._play('kette', 0.6, 1, 0.03); }
    else if (e.type === 'hit') { this._play('aufprall', 1); this._play('kette', 0.7, 0.9, 0.05); }
    else if (e.type === 'koerper') {
      this._play('aufprall', clamp(i / 7, 0.25, 1), 1.05);
      // der erste harte Aufschlag: ein kurzes Uff oder Au
      if (this.fall && i > 3) { this.fall = false; if (now - this.voiceT > 0.5) { this._play('au', 0.42, 1, 0.05); this.voiceT = now; } }
    }
    if (e.type === 'crash') this.fall = true;
    const w = shout(e, pts, this.speed || 0, now - this.voiceT, Math.random());
    if (!w) return;
    if (this._play(w, w === 'schreck' ? 0.45 : 0.7, 1, w === 'schreck' ? 0 : 0.12)) this.voiceT = now;
  }
}

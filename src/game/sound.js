// Fahrgeräusche, ganz aus Web Audio erzeugt (keine Dateien): Fahrtwind, Reifen je Boden, Freilauf-Surren,
// Rutschen, Landungen und Aufprall. Taste M schaltet den Ton, gemerkt unter talsturm_ton.
// Im Hintergrund (Tab nicht sichtbar) und in der Pause verstummt alles.
import { audioCtx } from './beep.js';

const KEY = 'talsturm_ton';
// Reifenklang je Boden: Filterfrequenz (Hz), Güte, Lautstärke
const TIRE = {
  'Erde fest': [380, 0.7, 1], 'Erde lose': [700, 0.6, 1.25], Wurzeln: [300, 1.2, 1.1], Fels: [1500, 0.9, 0.9],
  Holz: [520, 2.5, 1.2], Gras: [260, 0.5, 0.55],
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function soundOn() {
  try { return localStorage.getItem(KEY) !== 'aus'; } catch { return true; }
}

export class BikeSound {
  constructor() { this.on = soundOn(); this.ready = false; this.quiet = false; }

  /** Lautstärke-Ziel weich setzen (gegen Knacken). */
  _set(param, v, k = 0.06) { param.setTargetAtTime(v, this.ctx.currentTime, k); }

  _build() {
    const ctx = audioCtx();
    if (!ctx || this.ready) return !!this.ready;
    this.ctx = ctx;
    // eine Sekunde weißes Rauschen als Schleife für alle Rauschquellen
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.9 : 0;
    this.master.connect(ctx.destination);
    const chain = (type, f, q) => {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      src.playbackRate.value = 0.7 + Math.random() * 0.6;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(fl).connect(g).connect(this.master); src.start();
      return { fl, g };
    };
    this.wind = chain('lowpass', 400, 0.3);
    this.tire = chain('bandpass', 380, 0.7);
    this.skid = chain('bandpass', 1300, 1.4);
    // Freilauf: Rechteckton durch Hochpass, Tonhöhe folgt der Raddrehung (Sperrklinken)
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 60;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    this.hub = { o, g: ctx.createGain() }; this.hub.g.gain.value = 0;
    o.connect(hp).connect(this.hub.g).connect(this.master); o.start();
    this.ready = true;
    return true;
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

  /** Je Bild: Dauerklänge nach Tempo, Boden und Rutschen. surf: Name der Bodenart unter dem Hinterrad. */
  update(phys, pedal, surf) {
    if (!this._build()) return;
    const v = phys.speed, grounded = phys.w[0].contact || phys.w[1].contact, crashed = phys.crashed > 0;
    // Fahrtwind: ab rund 15 km/h hörbar, heller mit Tempo
    this._set(this.wind.g.gain, clamp((v - 4) / 16, 0, 1) ** 2 * 0.5);
    this._set(this.wind.fl.frequency, 300 + v * 45, 0.15);
    // Reifen: nur am Boden, Klang je Bodenart
    const T = TIRE[surf] || TIRE['Erde fest'];
    this._set(this.tire.fl.frequency, T[0] * (0.8 + v / 40), 0.1);
    this.tire.fl.Q.value = T[1];
    this._set(this.tire.g.gain, grounded && !crashed ? clamp(v / 14, 0, 1) * 0.35 * T[2] : 0, 0.04);
    // Rutschen und Bremsspur
    this._set(this.skid.g.gain, grounded && !crashed ? clamp((phys.skid - 0.6) / 3, 0, 1) * 0.4 : 0, 0.05);
    // Freilauf surrt, wenn nicht getreten wird (rund 36 Klinken je Umdrehung)
    const rev = v / (2 * Math.PI * (phys.B.r || 0.37));
    this._set(this.hub.o.frequency, clamp(rev * 36, 20, 900), 0.03);
    this._set(this.hub.g.gain, !pedal && v > 1 && !crashed ? clamp(v / 10, 0, 1) * 0.035 : 0, 0.05);
  }

  /** Ereignis aus der Physik: Landung, harte Landung, Aufprall, Sturz. */
  event(e) {
    if (!this.ready || !this.on || this.quiet) return;
    if (e.type === 'land') this._thud(clamp((e.impact || 1) / 5, 0.15, 1), 80);
    else if (e.type === 'hardland') { this._thud(1, 60); this._clank(0.5); }
    else if (e.type === 'hit' || e.type === 'crash') { this._thud(1, 50); this._clank(0.8); }
  }

  /** dumpfer Schlag: fallender Sinus plus kurzes Rauschen */
  _thud(k, f0) {
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f0 * 2, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.18);
    g.gain.setValueAtTime(0.5 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.3);
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900;
    const gn = ctx.createGain(); gn.gain.setValueAtTime(0.35 * k, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    n.connect(fl).connect(gn).connect(this.master); n.start(t, Math.random() * 0.5); n.stop(t + 0.15);
  }

  /** Kette und Rahmen klappern */
  _clank(k) {
    const ctx = this.ctx, t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.035 + Math.random() * 0.02;
      o.type = 'triangle'; o.frequency.value = 1800 + Math.random() * 1600;
      g.gain.setValueAtTime(0.08 * k, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.06);
      o.connect(g).connect(this.master); o.start(s); o.stop(s + 0.08);
    }
  }
}

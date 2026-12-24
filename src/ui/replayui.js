// Bedienung der Wiederholung: Zeitleiste, Kamera, Tempo, Foto und Video. Die eigene Kamera (Frei) dreht man mit der Maus.
import { regie, kamera, offen } from '../game/replay.js';

export const KAMERAS = [['regie', 'Regie'], ['seite', 'Seite'], ['vorn', 'Vorn'], ['drohne', 'Drohne'], ['kreis', 'Kreisen'], ['frei', 'Frei']];
const TEMPO = [['auto', 'Zeitlupe im Sprung'], ['1', 'Normal'], ['0.5', 'Halb'], ['0.2', 'Superzeitlupe']];
const el = (tag, cls, p, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; p?.append(e); return e; };
const SVG = (d) => `<svg viewBox="0 0 256 256" aria-hidden="true">${d}</svg>`;
const PLAY = SVG('<path d="M72 40v176l144-88z"/>'), HALT = SVG('<path d="M88 48v160M168 48v160"/>');

export class ReplayUI {
  /** R: Recorder, T: terrain, minH: Mindesthöhe der Kameras (über Zuschauer), rufe: { foto, video, zu } */
  constructor(R, T, canvas, rufe, minH = 0) {
    Object.assign(this, { R, T, canvas, rufe, minH, on: false, t: 0, spielt: false, art: 'regie', tempo: 'auto', aufnahme: false });
    this.frei = { az: 2.4, el: 0.18, dist: 4.6, fov: 46 };
    const b = this.root = el('div', 'rep', document.body); b.hidden = true; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Wiederholung');
    const z = el('div', 'rep-zeile', b);
    this.play = this._knopf(z, '', () => this.schalten()); this.play.classList.add('rep-play');
    this.leiste = el('input', 'rep-zeit', z); Object.assign(this.leiste, { type: 'range', min: 0, step: 0.01 }); this.leiste.setAttribute('aria-label', 'Zeit');
    this.leiste.addEventListener('input', () => { this.t = Number(this.leiste.value); this.halt(); });
    const y = el('div', 'rep-zeile rep-wahl', b);
    this.kam = KAMERAS.map(([id, name]) => { const k = this._knopf(y, name, () => this.kamera(id)); k.dataset.id = id; return k; });
    el('span', 'rep-luft', y);
    this.tmp = this._knopf(y, '', () => { const i = TEMPO.findIndex((q) => q[0] === this.tempo); this.tempo = TEMPO[(i + 1) % TEMPO.length][0]; this._zeigen(); });
    this._knopf(y, 'Foto', () => this.rufe.foto());
    if (this.rufe.video) this.vid = this._knopf(y, 'Video', () => this.rufe.video());
    this._knopf(y, 'Zurück', () => this.zu());
    addEventListener('keydown', (e) => this._taste(e), true);
    let px = 0, py = 0, zieht = false;
    canvas.addEventListener('pointerdown', (e) => { if (!this.on || this.aufnahme) return; zieht = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!zieht || !this.on) return; this.drehen((e.clientX - px) * 0.006, (e.clientY - py) * 0.005); px = e.clientX; py = e.clientY; });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { zieht = false; });
    canvas.addEventListener('wheel', (e) => { if (!this.on || this.aufnahme) return; e.preventDefault(); this.zoomen(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  }
  _knopf(p, text, act) { const b = el('button', '', p, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); act(); }); return b; }
  auf(zurueck) {
    this.on = true; this.zurueck = zurueck; this.t = 0; this.art = 'regie'; this.spielt = true; this.aufnahme = false;
    this.plan = regie(this.R, this.T, this.minH); this.s1 = offen(this.R, this.T, 0, this.R.dauer);
    this.leiste.max = this.R.dauer; this.root.hidden = false; document.body.classList.add('replay'); this._zeigen();
  }
  zu() { if (!this.on) return; if (this.aufnahme) this.abbruch?.(); this.on = false; this.aufnahme = false; this.root.hidden = true; document.body.classList.remove('replay', 'filmt'); this.rufe.zu(this.zurueck); }
  halt() { this.spielt = false; this._zeigen(); }
  schalten() { if (this.t >= this.R.dauer - 0.02) this.t = 0; this.spielt = !this.spielt; this._zeigen(); }
  kamera(id) { this.art = id; this._zeigen(); }
  drehen(a, b) { this._frei(); this.frei.az += a; this.frei.el = Math.max(-0.35, Math.min(1.45, this.frei.el + b)); }
  zoomen(k) { this._frei(); this.frei.dist = Math.max(1.6, Math.min(22, this.frei.dist * k)); }
  _frei() { if (this.art !== 'frei') this.kamera('frei'); }
  _zeigen() {
    this.play.innerHTML = this.spielt ? HALT : PLAY; this.play.setAttribute('aria-label', this.spielt ? 'Anhalten' : 'Abspielen');
    for (const k of this.kam) k.setAttribute('aria-pressed', String(k.dataset.id === this.art));
    this.tmp.textContent = TEMPO.find((q) => q[0] === this.tempo)[1];
  }
  _taste(e) {
    if (!this.on) return;
    e.stopImmediatePropagation();
    if (e.code === 'Tab' || (e.code === 'Enter' && document.activeElement?.closest('.rep'))) return;
    e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyV') { this.zu(); return; }
    if (this.aufnahme) return;
    if (e.code === 'Space') this.schalten();
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') this.spulen(e.code === 'ArrowRight' ? 0.1 : -0.1);
    else if (e.code === 'KeyC') this.naechste();
    else if (e.code === 'KeyP') this.rufe.foto();
  }
  spulen(d) { this.t = Math.max(0, Math.min(this.R.dauer, this.t + d)); this.halt(); }
  naechste(d = 1) { const i = KAMERAS.findIndex((k) => k[0] === this.art), n = KAMERAS.length; this.kamera(KAMERAS[(i + d + n) % n][0]); }
  /** Ein Bild weiter; liefert die Kamera und die gespielte Zeit. */
  bild(dt) {
    const R = this.R, D = R.dauer, m = R.at(this.t);
    // Zeitlupe im Sprung: ab dem Absprung weich langsamer
    const z = this.tempo === 'auto' ? (m.luft && !m.sturz ? 0.42 : m.sturz ? 0.6 : 1) : Number(this.tempo);
    this.k = (this.k ?? 1) + (z - (this.k ?? 1)) * Math.min(1, dt * 7);
    const vor = this.t;
    if (this.spielt) { this.t = Math.min(D, this.t + dt * this.k); if (this.t >= D) { this.spielt = false; this._zeigen(); this.ende?.(); } }
    this.leiste.value = this.t; this.leiste.style.setProperty('--p', `${(this.t / D) * 100}%`);
    let q = { art: this.art, a: 0, b: Math.max(6, D), seite: this.s1 };
    if (this.art === 'regie') q = this.plan.find((x) => this.t < x.b) || this.plan[this.plan.length - 1];
    else if (this.art === 'kreis') q = { ...q, a: Math.floor(this.t / 6) * 6, b: Math.floor(this.t / 6) * 6 + 6 };
    return { c: kamera(R, this.T, this.t, q, this.frei, this.minH), dt: this.t - vor };
  }
}

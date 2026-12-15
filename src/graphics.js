// Grafikwahl wie bei Gipfelsturm: „Auto“ passt sich dem Rechner an, eine von Hand gewählte Stufe bleibt fest.
// Auto startet mit der gemerkten Stufe (sonst einer Schätzung aus der Grafikkarte), regelt die Auflösung nach der
// Bildrate und senkt die Stufe, wenn selbst die kleinste Auflösung zu langsam ist; das wird für den nächsten Start gemerkt.
// Die Automatik wählt Ultra nie. Läuft in Node (Tests), ohne DOM.
import { ORDER, TIERS } from './quality.js';

export const KEY = 'talsturm_grafik', AUTO_KEY = 'talsturm_grafik_auto';
const CHOICES = ['auto', 'ultra', ...ORDER];

function read(store, k) { try { return store?.getItem(k) ?? null; } catch (e) { return null; } }
function write(store, k, v) { try { store?.setItem(k, v); } catch (e) { /* Speicher voll oder gesperrt */ } }

/** Schätzung aus der Grafikkarte (Text aus WEBGL_debug_renderer_info), Kernen und Speicher. Nie Ultra. */
export function guessTier({ gpu = '', cores = 8, mem = 8, touch = false } = {}) {
  const g = gpu.toLowerCase();
  let t = 'mid';
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) t = 'minimal';
  else if (/mali|adreno|powervr|videocore/.test(g)) t = 'low';
  else if (/apple m\d|nvidia|geforce|rtx|radeon (rx|pro)|quadro/.test(g)) t = 'high';
  else if (/intel/.test(g)) t = /iris\(r\) xe|iris xe|arc/.test(g) ? 'mid' : 'low';
  else if (/apple/.test(g)) t = touch ? 'mid' : 'high';
  const cap = (c) => { if (ORDER.indexOf(t) < ORDER.indexOf(c)) t = c; };
  if (cores <= 4) cap('low');
  else if (mem && mem <= 4) cap('mid');
  return t;
}

/** Welche Stufe gilt: ?q= in der Adresse vor der gespeicherten Wahl; bei Auto die gemerkte Stufe oder die Schätzung. */
export function initialTier(store, url = null, hw = {}) {
  if (url && TIERS[url]) return { choice: url, tier: url, fromUrl: true };
  const saved = read(store, KEY);
  const choice = CHOICES.includes(saved) ? saved : 'auto';
  if (choice !== 'auto') return { choice, tier: choice };
  const mem = read(store, AUTO_KEY);
  return { choice, tier: ORDER.includes(mem) ? mem : guessTier(hw) };
}

/** Wahl speichern; bei Auto die gemerkte Stufe vergessen, damit neu geschätzt wird. */
export function saveChoice(store, choice) {
  if (!CHOICES.includes(choice)) return;
  write(store, KEY, choice);
  if (choice === 'auto') { try { store?.removeItem(AUTO_KEY); } catch (e) { /* egal */ } }
}

/**
 * Regelt bei Auto je Sekunde: Auflösung zwischen minPR und pr, Stufe tiefer, wenn es mit kleinster Auflösung ruckelt.
 * frame(dt) liefert null oder { scale } (neue Auflösung), { tier } (neue Stufe, schon gemerkt) oder { hint } (Text).
 */
export class AutoTuner {
  constructor({ choice, tier, store = null }) {
    this.choice = choice; this.tier = tier; this.store = store;
    this.scale = TIERS[tier].pr;
    this.t = 0; this.n = 0; this.warm = 3;   // erste Sekunden nach Start oder Wechsel nicht werten (Laden, Bauen)
    this.slow = 0; this.stable = 0; this.upBlock = 0; this.good = 0; this.hinted = false; this.raised = false;
  }
  get auto() { return this.choice === 'auto'; }
  /** dt in Sekunden; active = es wird wirklich gefahren oder das Menü läuft sichtbar. */
  frame(dt, active = true) {
    if (!active || dt <= 0 || dt > 0.2) return null;   // Ruckler beim Nachladen oder Tab im Hintergrund zählen nicht
    this.t += dt; this.n++;
    if (this.t < 1) return null;
    const fps = this.n / this.t;
    this.t = 0; this.n = 0;
    if (this.warm > 0) { this.warm--; return null; }
    if (!this.auto) {
      // Von Hand gewählt: nie still ändern, bei Ultra einmal ein Hinweis
      if (this.tier === 'ultra' && !this.hinted) {
        this.slow = fps < 28 ? this.slow + 1 : 0;
        if (this.slow >= 6) { this.hinted = true; return { hint: 'Ultra läuft hier langsam. Unter Grafik gibt es leichtere Stufen.' }; }
      }
      return null;
    }
    const T = TIERS[this.tier];
    if (this.upBlock > 0) this.upBlock--;
    if (fps < 50) {
      const s = Math.max(T.minPR, this.scale * (fps < 38 ? 0.8 : 0.9));
      this.stable = 0; this.upBlock = 12; this.good = 0;
      const floor = this.scale <= T.minPR + 0.01;
      this.slow = floor && fps < (this.tier === 'low' ? 26 : 40) ? this.slow + 1 : 0;
      if (this.slow >= (this.tier === 'low' ? 6 : 5)) return this._down();
      if (Math.abs(s - this.scale) > 0.01) { this.scale = s; return { scale: s }; }
      return null;
    }
    this.slow = 0;
    if (fps > 58) {
      this.stable++;
      if (this.stable > 4 && this.upBlock <= 0 && this.scale < T.pr - 0.01) {
        this.stable = 0;
        this.scale = Math.min(T.pr, this.scale * 1.07);
        return { scale: this.scale };
      }
      // Lange flüssig mit voller Auflösung: beim nächsten Start eine Stufe höher versuchen (höchstens Hoch)
      if (this.scale >= T.pr - 0.01 && ++this.good >= 40 && !this.raised) {
        const i = ORDER.indexOf(this.tier);
        if (i > 0) { this.raised = true; write(this.store, AUTO_KEY, ORDER[i - 1]); }
      }
    } else this.good = 0;
    return null;
  }
  _down() {
    const i = ORDER.indexOf(this.tier);
    if (i < 0 || i >= ORDER.length - 1) { this.slow = 0; return null; }
    this.tier = ORDER[i + 1];
    write(this.store, AUTO_KEY, this.tier);
    this.scale = TIERS[this.tier].pr; this.slow = 0; this.warm = 3; this.upBlock = 12; this.raised = true;
    return { tier: this.tier };
  }
}

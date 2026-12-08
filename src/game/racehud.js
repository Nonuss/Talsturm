// Anzeige im Rennen: Countdown, Uhr in Monoschrift, Zwischenzeit mit Abstand zur Bestzeit, kurzes Ergebnis.
// Grün = schneller als die Bestzeit, Rot = langsamer. Das Ergebnisbild mit Knöpfen kommt aus dem Menü (ui/menu.js).
import { formatTime } from './race.js';

const MEDAL = { gold: 'Gold', silber: 'Silber', bronze: 'Bronze' };

/** Abstand als „+1,23“ oder „−0,45“ (Minuszeichen, kein Gedankenstrich). */
export function formatDelta(d) {
  const a = Math.abs(d), txt = a >= 60 ? formatTime(a) : (Math.round(a * 100) / 100).toFixed(2).replace('.', ',');
  return `${d < 0 ? '−' : '+'}${txt}`;
}

export class RaceHud {
  constructor(root = document.getElementById('hud')) {
    const el = (cls, parent = root) => { const d = document.createElement('div'); d.className = cls; parent.append(d); return d; };
    this.box = el('race');
    this.cd = el('race-cd', this.box);
    this.clock = el('race-clock', this.box);
    this.splitEl = el('race-split', this.box);
    this.res = el('race-res', this.box);
    this.splitT = 0; this.lastClock = ''; this.lastCd = null;
    root.classList.add('is-race');
  }
  /** n = verbleibende ganze Sekunden, 0 = Los, null = aus */
  countdown(n) {
    if (n === this.lastCd) return;
    this.lastCd = n;
    this.cd.textContent = n === null ? '' : n > 0 ? String(n) : 'Los';
    this.cd.classList.toggle('on', n !== null);
  }
  time(t) {
    const s = formatTime(t);
    if (s !== this.lastClock) { this.lastClock = s; this.clock.textContent = s; }
  }
  /** Zwischenzeit i (0-basiert) mit Abstand zur Bestfahrt, null ohne Bestzeit */
  split(i, t, delta) {
    const E = this.splitEl;
    E.innerHTML = '';
    const a = document.createElement('span'); a.textContent = `Zwischenzeit ${i + 1}`;
    const b = document.createElement('b'); b.textContent = formatTime(t);
    E.append(a, b);
    if (delta !== null && delta !== undefined) {
      const c = document.createElement('em'); c.textContent = formatDelta(delta);
      c.className = delta < 0 ? 'faster' : 'slower';
      E.append(c);
    }
    E.classList.add('on');
    this.splitT = 4;
  }
  result(r) {
    this.res.innerHTML = '';
    const t = document.createElement('b'); t.textContent = formatTime(r.t);
    const info = document.createElement('span');
    info.textContent = [r.medal ? MEDAL[r.medal] : '', r.newBest ? 'Neue Bestzeit' : r.best ? `Bestzeit ${formatTime(r.best)}` : ''].filter(Boolean).join(' · ');
    const hint = document.createElement('small'); hint.textContent = 'Eingabetaste: nochmal';
    this.res.append(t, info, hint);
    this.res.classList.add('on');
  }
  clear() { this.res.classList.remove('on'); this.splitEl.classList.remove('on'); this.countdown(null); this.time(0); }
  update(dt) { if (this.splitT > 0 && (this.splitT -= dt) <= 0) this.splitEl.classList.remove('on'); }
}

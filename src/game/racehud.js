// Anzeige im Rennen: Countdown, Uhr in Monoschrift, Zwischenzeit mit Abstand zur Bestzeit.
// Grün = schneller als die Bestzeit, Rot = langsamer. Das Ergebnisbild kommt aus dem Menü (ui/menu.js).
import { formatTime } from './race.js';
import { GEGNER } from './ghost.js';

/** Abstand als „+1,23“ oder „−0,45“ (Minuszeichen, kein Gedankenstrich). */
export function formatDelta(d) {
  const a = Math.abs(d), txt = a >= 60 ? formatTime(a) : (Math.round(a * 100) / 100).toFixed(2).replace('.', ',');
  return `${d < 0 ? '−' : '+'}${txt}`;
}

export class RaceHud {
  constructor(always = true, root = document.getElementById('hud')) {
    const el = (cls, parent = root) => { const d = document.createElement('div'); d.className = cls; parent.append(d); return d; };
    this.box = el('race');
    this.cd = el('race-cd', this.box);
    this.clock = el('race-clock', this.box);
    this.splitEl = el('race-split', this.box);
    this.pos = el('race-pos', this.box); this.posB = document.createElement('b'); this.posS = document.createElement('span'); this.pos.append(this.posB, this.posS); this.posT = 0;
    this.splitT = 0; this.lastClock = ''; this.lastCd = null;
    this.root = root;
    this.done = el('race-done', root); this.doneT = 0;
    if (always) root.classList.add('is-race');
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
  /** Platz im Feld und Abstand zum Nächsten, viermal je Sekunde neu; q null blendet aus. */
  platz(q, dt = 0) {
    if ((this.posT -= dt) > 0 && q) return;
    this.posT = 0.25;
    this.pos.classList.toggle('on', !!q);
    if (!q) return;
    const n = q.vor || q.hinter, d = n ? Math.abs(n.d).toFixed(1).replace('.', ',') : '';
    this.posB.textContent = `${q.platz}. von ${q.von}`;
    this.posS.textContent = q.vor ? `${n.name} ${d} s vor dir` : n ? `${n.name} ${d} s hinter dir` : '';
    this.pos.dataset.vorn = q.vor ? '' : 'ja';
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
  clear() { this.platz(null); this.splitEl.classList.remove('on'); this.countdown(null); this.time(0); }
  /** Uhr nur während eines Zeitrennens zeigen (Scirotrail). */
  show(on) { this.root.classList.toggle('is-race', on); if (!on) { this.splitEl.classList.remove('on'); this.platz(null); } }
  /** Ergebnis als Zettel, ohne das Spiel anzuhalten. */
  finish(name, r, muenzen = 0) {
    const mk = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
    const M = { gold: 'Gold', silber: 'Silber', bronze: 'Bronze' }[r.medal], info = [];
    if (M) info.push(`${M}, ${GEGNER.find((g) => g.id === r.medal).name} geschlagen`);
    if (r.serie) info.push(r.serie);
    else if (r.newBest) info.push(r.prevBest ? `Neue Bestzeit, ${formatDelta(r.t - r.prevBest)}` : 'Neue Bestzeit');
    else info.push(`Bestzeit ${formatTime(r.best)}, ${formatDelta(r.t - r.best)}`);
    if (muenzen) info.push(`${muenzen} Münzen`);
    this.done.replaceChildren(mk('small', name), mk('b', formatTime(r.t)), mk('span', info.join(' · ')));
    this.done.dataset.medal = r.medal || '';
    this.done.classList.add('on'); this.doneT = 8;
  }
  /** Zettel vom letzten Ziel wegnehmen */
  weg() { this.doneT = 0; this.done.classList.remove('on'); }
  update(dt) {
    if (this.doneT > 0 && (this.doneT -= dt) <= 0) this.done.classList.remove('on');
    if (this.splitT > 0 && (this.splitT -= dt) <= 0) this.splitEl.classList.remove('on');
  }
}

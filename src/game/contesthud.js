// Anzeige im Slopestyle: Noten der Richter nach jedem Sprung, Punktestand, Platz im Feld.
import { FELD, RICHTER, note } from './contest.js';

export class ContestHud {
  constructor(rhud, root = document.getElementById('hud')) {
    const mk = (tag, cls, p) => { const e = document.createElement(tag); if (cls) e.className = cls; p.append(e); return e; };
    this.r = rhud; this.box = mk('div', 'jury', root); this.name = mk('small', '', this.box);
    const row = mk('div', 'jury-noten', this.box);
    this.felder = RICHTER.map((n) => { const d = mk('div', '', row), b = mk('b', '', d); mk('span', '', d).textContent = n; return b; });
    this.t = 0; this.last = '';
  }
  karte(c) {
    this.name.textContent = c.text; c.noten.forEach((n, i) => { this.felder[i].textContent = note(n); });
    this.box.dataset.gut = c.note >= 7 ? 'ja' : ''; this.box.classList.add('on'); this.t = 3.2;
  }
  stand(C) {
    const n = C.lips.length, f = n - C.offen, p = C.score, key = `${f}|${p}`;
    if (key === this.last) return;
    this.last = key;
    this.r.clock.textContent = note(p); this.r.lastClock = '';
    this.r.pos.classList.add('on'); this.r.posB.textContent = `Platz ${FELD.filter((x) => x[1] >= p).length + 1}`;
    this.r.posS.textContent = f < n ? `Sprung ${f + 1} von ${n}${f === n - 1 ? ', zählt doppelt' : ''}` : 'Alle Sprünge gewertet';
    this.r.pos.dataset.vorn = p > FELD[0][1] ? 'ja' : '';
  }
  weg() { this.t = 0; this.last = ''; this.box.classList.remove('on'); }
  update(dt) { if (this.t > 0 && (this.t -= dt) <= 0) this.box.classList.remove('on'); }
}

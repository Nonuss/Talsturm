// Anzeige: Tempo, Strecke, Schild beim Eintritt in einen Abschnitt (Name und Schwierigkeit), Tricks und Punkte.
const DIFF = { gruen: ['#2E8B46', 'Grün'], blau: ['#2F6FD6', 'Blau'], rot: ['#D33A2C', 'Rot'], schwarz: ['#1A1A1A', 'Schwarz'] };

export class Hud {
  constructor(root = document.getElementById('hud')) {
    this.root = root;
    this.speed = root.querySelector('[data-speed]');
    this.dist = root.querySelector('[data-dist]');
    this.sign = root.querySelector('[data-sign]');
    this.signT = 0;
    const t = root.querySelector('[data-trick]');
    this.tNow = t.querySelector('.now'); this.tChain = t.querySelector('.chain'); this.tPts = t.querySelector('.pts'); this.tFlash = t.querySelector('.flash');
    this.score = root.querySelector('[data-score]');
    this.last = {};
  }
  /** nur schreiben, was sich geändert hat (kein Layout je Bild) */
  set(el, key, text) { if (this.last[key] !== text) { this.last[key] = text; el.textContent = text; } }
  /** Trickname, Kombi mit Faktor, laufende Punkte, gesicherte Gesamtpunkte */
  tricks(T, P) {
    this.set(this.tNow, 'now', T.current(P));
    const n = T.combo.length;
    this.set(this.tChain, 'chain', n ? T.combo.slice(-4).join(' + ') + (n > 4 ? ' …' : '') : '');
    const live = T.live + Math.round(T.manPts * T.mult);
    this.set(this.tPts, 'pts', live > 0 ? `${live.toLocaleString('de-AT')}${T.mult > 1 ? `  ×${T.mult}` : ''}` : '');
    const f = T.flash ? T.flash.text : '';
    this.set(this.tFlash, 'flash', f);
    this.tFlash.classList.toggle('lost', f.startsWith('Sturz'));
    this.set(this.score, 'score', T.total.toLocaleString('de-AT'));
  }
  /** Kurze Meldung unten (Grafik automatisch gesenkt, Hinweis zu Ultra). */
  /** Meldung sofort wegnehmen (vor einer Karte) */
  still() { clearTimeout(this.toastT); this.toastEl?.classList.remove('on'); }
  toast(text, sec = 5) {
    if (!this.toastEl) { this.toastEl = document.createElement('div'); this.toastEl.className = 'toast'; this.toastEl.setAttribute('role', 'status'); document.body.append(this.toastEl); }
    this.toastEl.textContent = text;
    this.toastEl.classList.add('on');
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => this.toastEl.classList.remove('on'), sec * 1000);
  }
  zone(z) {
    const [col, word] = DIFF[z.diff] || DIFF.blau;
    this.sign.innerHTML = '';
    const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = col;
    const name = document.createElement('b'); name.textContent = z.name;
    const diff = document.createElement('small'); diff.textContent = word;
    this.sign.append(dot, name, diff);
    this.sign.classList.add('on');
    this.signT = 3.5;
  }
  update(dt, phys, s) {
    this.speed.textContent = Math.round(phys.speed * 3.6);
    this.dist.textContent = Math.max(0, Math.round(s)).toLocaleString('de-AT');
    if (this.signT > 0 && (this.signT -= dt) <= 0) this.sign.classList.remove('on');
  }
}

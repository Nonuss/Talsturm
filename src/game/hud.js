// Anzeige: Tempo, Strecke, Schild beim Eintritt in einen Abschnitt (Name und Schwierigkeit).
const DIFF = { blau: ['#2F6FD6', 'Blau'], rot: ['#D33A2C', 'Rot'], schwarz: ['#1A1A1A', 'Schwarz'] };

export class Hud {
  constructor(root = document.getElementById('hud')) {
    this.root = root;
    this.speed = root.querySelector('[data-speed]');
    this.dist = root.querySelector('[data-dist]');
    this.sign = root.querySelector('[data-sign]');
    this.signT = 0;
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

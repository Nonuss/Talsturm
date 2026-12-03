// Debug-Anzeige der Fahrradphysik (Phase 1): Reibkreis je Rad, Radlasten, Federweg, Schräglage, Sturzgrund in Klartext.
// Taste I blendet sie aus und ein.

const DEG = 180 / Math.PI;

export class BikeHud {
  constructor() {
    const c = document.createElement('canvas');
    c.id = 'bikeHud';
    c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { position: 'fixed', left: '12px', top: '112px', width: '340px', height: '232px', zIndex: 30, pointerEvents: 'none', borderRadius: '10px', background: 'rgba(14,18,22,0.72)' });
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = 340 * dpr; c.height = 232 * dpr;
    document.body.appendChild(c);
    this.c = c; this.x = c.getContext('2d'); this.dpr = dpr;
    this.why = ''; this.whyT = 0; this.note = ''; this.noteT = 0;
    this.visible = true;
  }
  setVisible(v) { this.visible = v; this.c.style.display = v ? 'block' : 'none'; }
  /** Ereignisse merken, die länger lesbar bleiben sollen */
  event(e) {
    if (e.type === 'crash') { this.why = e.why; this.whyT = 5; }
    else if (e.type === 'hardland') { this.note = e.why ? `Harte Landung: ${e.why}` : 'Harte Landung'; this.noteT = 2.5; }
    else if (e.type === 'land') { this.note = `${e.clean ? 'Saubere' : 'Unsaubere'} Landung, Aufprall ${e.impact.toFixed(1).replace('.', ',')} m/s, Nicken ${e.dPitch.toFixed(0)}°, Gieren ${e.dYaw.toFixed(0)}°`; this.noteT = 2.5; }
  }
  update(dt, p, inp) {
    this.whyT -= dt; this.noteT -= dt;
    if (!this.visible) return;
    const x = this.x, d = this.dpr, B = p.B, Mg = B.mass * 9.81;
    x.setTransform(d, 0, 0, d, 0, 0);
    x.clearRect(0, 0, 340, 232);
    x.font = '600 11px system-ui, sans-serif';
    x.textBaseline = 'middle';
    // Reibkreise: Punkt = (Seitenkraft, Längskraft) durch Haftgrenze; rot über 1, gelb blockiert
    const names = ['Vorderrad', 'Hinterrad'];
    for (let i = 0; i < 2; i++) {
      const W = p.w[i], cx = 52 + i * 104, cy = 58, R = 38;
      x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1;
      x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
      const lim = Math.max(1, W.lim || 1);
      const fx = W.contact ? (W.Fy || 0) / lim : 0, fy = W.contact ? -(W.Fx || 0) / lim : 0;
      const u = W.utilS || 0;
      x.fillStyle = W.lock ? '#ffd23f' : u > 1 ? '#ff5a4e' : '#7fe3a0';
      x.beginPath(); x.arc(cx + Math.max(-1.3, Math.min(1.3, fx)) * R, cy + Math.max(-1.3, Math.min(1.3, fy)) * R, 5, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#e8ecef'; x.textAlign = 'center';
      x.fillText(names[i], cx, 106);
      x.fillStyle = W.lock ? '#ffd23f' : '#b9c2c9';
      x.fillText(W.lock ? 'blockiert' : !W.contact ? 'in der Luft' : u > 1 ? 'rutscht' : '', cx, 119);
    }
    // Radlasten und Federweg als Balken
    x.textAlign = 'left';
    const bar = (y, label, v, max, col) => {
      x.fillStyle = '#b9c2c9'; x.fillText(label, 204, y);
      x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(204, y + 7, 124, 6);
      x.fillStyle = col; x.fillRect(204, y + 7, 124 * Math.max(0, Math.min(1, v / max)), 6);
    };
    bar(18, `Last vorn ${(p.w[0].N / Mg).toFixed(2).replace('.', ',')} g`, p.w[0].N, Mg * 1.5, '#8fc3ff');
    bar(42, `Last hinten ${(p.w[1].N / Mg).toFixed(2).replace('.', ',')} g`, p.w[1].N, Mg * 1.5, '#8fc3ff');
    bar(66, `Feder vorn ${(p.w[0].s * 1000).toFixed(0)} mm`, p.w[0].s, B.travel[0], p.w[0].bottom ? '#ff5a4e' : '#f0c060');
    bar(90, `Feder hinten ${(p.w[1].s * 1000).toFixed(0)} mm`, p.w[1].s, B.travel[1], p.w[1].bottom ? '#ff5a4e' : '#f0c060');
    // Zahlen
    x.fillStyle = '#e8ecef';
    const kmh = (p.speed * 3.6).toFixed(0);
    x.fillText(`${kmh} km/h   Schräglage ${(p.lean * DEG).toFixed(0)}°   Nicken ${(p.pitchRel || 0).toFixed(0)}°`, 12, 138);
    x.fillText(`Gewicht ${p.weight > 0.15 ? 'vorn' : p.weight < -0.15 ? 'hinten' : 'Mitte'}   Bremse vorn ${Math.round(p.lev[0] * 100)} %, hinten ${Math.round(p.lev[1] * 100)} %${inp.pedal > 0 ? '   tritt' : ''}`, 12, 155);
    x.fillText(`${p.grounded ? 'am Boden' : `in der Luft ${p.airTime.toFixed(1).replace('.', ',')} s`}   Boden: Erde fest`, 12, 172);
    if (this.noteT > 0) { x.fillStyle = '#f0c060'; x.fillText(this.note, 12, 188); }
    if (this.whyT > 0 || p.crashed > 0) {
      x.fillStyle = '#ff7a6e'; x.font = '700 13px system-ui, sans-serif';
      x.fillText(`Sturz: ${this.why || p.crashWhy}`, 12, 212);
    }
  }
}

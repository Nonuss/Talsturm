// Spielschleife: feste Schritte von 1/120 s, je Bild höchstens 0,25 s aufholen (nach einer Pause kein Zeitraffer).
// Sturz: nach Ablauf der Sturzzeit Neustart 10 m vor der Sturzstelle; R setzt sofort an der aktuellen Stelle neu auf.
// Ein Neustart beginnt rollend: vor einem Sprung oder Drop vor dessen Gabelung und mit Anlauftempo, sonst gemächlich.
// Dreimal innerhalb von 30 m gestürzt: Neustart hinter dem Hindernis, damit niemand festhängt.
// Gabelungen: path ist der Weg, auf dem man fährt (Hauptlinie oder Zweig), ps die Strecke darauf; s bleibt die Strecke
// der Hauptlinie (auf dem Zweig die bei gleicher Höhe), danach richten sich Welt, Anzeige und Rennen.
import { approachSpeed, vEq } from '../trail/features.js';
import { locate } from '../trail/branch.js';
const LOOP_R = 30, LOOP_N = 3;
export const STEP = 1 / 120;
const VIEW = ['pitch', 'heading', 'lean', 'weight'];   // für weiche Bilder gemischte Werte
export const MAX_ACC = 0.25;
const ZERO = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };

export class GameLoop {
  constructor(phys, line, terrain) {
    this.phys = phys; this.line = line; this.terrain = terrain;
    this.acc = 0; this.s = 0; this.crashS = 0; this.zone = null;
    this.path = line; this.ps = 0; this.crashPath = line;
    this.anchor = -1e9; this.crashN = 0;   // Sturzschleife: erste Sturzstelle und Zahl der Stürze dort
    this.onEvent = null;   // (ereignis) für Anzeige
    this.onZone = null;    // (abschnitt) beim Eintritt
    this.onTick = null;    // (s, u) nach jedem Schritt
  }

  /** Auf den Trail an Strecke s setzen (Mitte, ohne Hindernis in der Nähe); rolling: mit Schwung statt im Stand. */
  place(s, rolling = false, ahead = false, path = this.line) {
    // auf dem Zweig nahe der Gabel: auf die Hauptlinie davor
    if (path !== this.line && path.sFork !== undefined && s < 3) { s = path.sFork + s; path = this.line; }
    let r = this.terrain.respawnAt(Math.max(0, s), ahead, path);
    path = r.path || path;   // Bikepark: die Achse ist kein Weg, der Startplatz liegt auf einem Trail
    const next = (q) => path.features.find((f) => f.sLip !== undefined && f.sLip > q && f.sLip < q + 80);
    let lip = rolling ? next(r.s) : null;
    // vor die Gabelung zurück, außer beim Setzen hinter ein Hindernis (sonst landet man wieder davor)
    if (!ahead && lip?.bypass && r.s > lip.bypass.s0 - 10) { r = this.terrain.respawnAt(Math.max(0, lip.bypass.s0 - 12), false, path); lip = next(r.s); }
    this.phys.reset(-r.z, r.x, r.heading);
    this.path = path; this.ps = r.s;
    this.s = path.mainS ? path.mainS(r.s) : r.s;
    this.acc = 0;
    if (this.prev) this.prev.ok = false;   // nach dem Versetzen nicht über den Sprung hinweg mischen
    if (rolling) {
      const v0 = lip ? approachSpeed(path, lip) : Math.min(6, 0.8 * vEq(path.gradeAt(r.s)));
      this.phys.vel.copy(this.phys.frameFwd).multiplyScalar(v0);
      this.phys.out();
    }
  }

  /** Nach einem Sturz: normal 10 m zurück, nach dem dritten Sturz an derselben Stelle hinter das Hindernis. */
  respawn() {
    if (this.crashN >= LOOP_N) {
      const a = this.anchor, P = this.crashPath, f = P.features.find((q) => q.s1 >= a && q.s0 - LOOP_R <= a);
      this.anchor = -1e9; this.crashN = 0;
      if (f) { this.place(f.s1 + 5, true, true, P); return; }
    }
    this.place(this.crashS - 10, true, false, this.crashPath);
  }

  /** Ein Bild mit echter Bildzeit; gibt die Zahl der gerechneten Schritte zurück. */
  frame(dtReal, inp) {
    this.acc += Math.min(Math.max(0, dtReal), MAX_ACC);
    let n = 0;
    while (this.acc >= STEP) { this.snap(); this.tick(inp); this.acc -= STEP; n++; }
    return n;
  }

  /** Lage vor dem Schritt merken (für weiche Bilder zwischen zwei Schritten). */
  snap() {
    const P = this.phys, o = this.prev || (this.prev = { pos: P.pos.clone(), cur: P.pos.clone(), w: [0, 0], a: [0, 0], c: {} });
    o.pos.copy(P.pos);
    for (const k of VIEW) o[k] = P[k];
    for (let i = 0; i < 2; i++) { o.w[i] = P.w[i].s; o.a[i] = P.w[i].angle; }
    o.ok = true;
  }

  /** fn mit der Lage zwischen letztem und vorletztem Schritt (Anteil acc/STEP) zeichnen, danach zurücksetzen.
   *  Ohne das ruckelt das Bild, wenn die Bildrate nicht genau zu 120 Schritten je Sekunde passt. */
  lerpView(fn) {
    const P = this.phys, o = this.prev;
    if (!o || !o.ok || P.crashed > 0) return fn();
    const t = Math.min(1, this.acc / STEP), c = o.c, mix = (a, b) => a + (b - a) * t;
    o.cur.copy(P.pos);
    for (const k of VIEW) c[k] = P[k];
    const cw = [P.w[0].s, P.w[1].s], ca = [P.w[0].angle, P.w[1].angle];
    P.pos.lerpVectors(o.pos, o.cur, t);
    for (const k of VIEW) P[k] = k === 'heading' ? o[k] + Math.atan2(Math.sin(c[k] - o[k]), Math.cos(c[k] - o[k])) * t : mix(o[k], c[k]);
    for (let i = 0; i < 2; i++) { P.w[i].s = mix(o.w[i], cw[i]); P.w[i].angle = mix(o.a[i], ca[i]); }
    try { fn(); } finally {
      P.pos.copy(o.cur);
      for (const k of VIEW) P[k] = c[k];
      for (let i = 0; i < 2; i++) { P.w[i].s = cw[i]; P.w[i].angle = ca[i]; }
    }
  }

  tick(inp) {
    const P = this.phys;
    P.step(STEP, P.crashed > 0 ? ZERO : inp);
    const n = locate(this.line, P.pos.x, P.pos.z, this.path);
    this.path = n.path; this.ps = n.s; this.s = n.sMain;
    let respawn = false;
    for (const e of P.events) {
      if (e.type === 'crash') {
        // Sturzstelle auf dem eigenen Weg (Strecke ps), damit der Neustart auf dem Zweig bleibt
        if (this.crashPath !== this.path) this.anchor = -1e9;
        this.crashS = this.ps; this.crashPath = this.path;
        if (Math.abs(this.ps - this.anchor) > LOOP_R) { this.anchor = this.ps; this.crashN = 0; }
        this.crashN++;
      }
      if (e.type === 'respawn') respawn = true;
      if (this.onEvent) this.onEvent(e);
    }
    P.events.length = 0;
    if (respawn) this.respawn();
    const z = this.path.zoneAt(this.ps);
    if (z !== this.zone) { this.zone = z; if (this.onZone) this.onZone(z); }
    if (this.onTick) this.onTick(this.s, n.u);   // Rennuhr und Absperrung
  }
}

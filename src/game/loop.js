// Spielschleife: feste Schritte von 1/120 s, je Bild höchstens 0,25 s aufholen (nach einer Pause kein Zeitraffer).
// Sturz: nach Ablauf der Sturzzeit Neustart 10 m vor der Sturzstelle; R setzt sofort an der aktuellen Stelle neu auf.
// Ein Neustart beginnt rollend: vor einem Sprung oder Drop vor dessen Gabelung und mit Anlauftempo, sonst gemächlich.
// Dreimal innerhalb von 30 m gestürzt: Neustart hinter dem Hindernis, damit niemand festhängt.
import { approachSpeed, vEq } from '../trail/features.js';
const LOOP_R = 30, LOOP_N = 3;
export const STEP = 1 / 120;
export const MAX_ACC = 0.25;
const ZERO = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };

export class GameLoop {
  constructor(phys, line, terrain) {
    this.phys = phys; this.line = line; this.terrain = terrain;
    this.acc = 0; this.s = 0; this.crashS = 0; this.zone = null;
    this.anchor = -1e9; this.crashN = 0;   // Sturzschleife: erste Sturzstelle und Zahl der Stürze dort
    this.onEvent = null;   // (ereignis) für Anzeige
    this.onZone = null;    // (abschnitt) beim Eintritt
    this.onTick = null;    // (s, u) nach jedem Schritt
  }

  /** Auf den Trail an Strecke s setzen (Mitte, ohne Hindernis in der Nähe); rolling: mit Schwung statt im Stand. */
  place(s, rolling = false, ahead = false) {
    let r = this.terrain.respawnAt(Math.max(0, s), ahead);
    const next = (q) => this.line.features.find((f) => f.sLip !== undefined && f.sLip > q && f.sLip < q + 40);
    let lip = rolling ? next(r.s) : null;
    // vor die Gabelung zurück, außer beim Setzen hinter ein Hindernis (sonst landet man wieder davor)
    if (!ahead && lip?.bypass && r.s > lip.bypass.s0 - 10) { r = this.terrain.respawnAt(Math.max(0, lip.bypass.s0 - 12)); lip = next(r.s); }
    this.phys.reset(-r.z, r.x, r.heading);
    this.s = r.s;
    this.acc = 0;
    if (rolling) {
      const v0 = lip ? approachSpeed(this.line, lip) : Math.min(6, 0.8 * vEq(this.line.gradeAt(r.s)));
      this.phys.vel.copy(this.phys.frameFwd).multiplyScalar(v0);
      this.phys.out();
    }
  }

  /** Nach einem Sturz: normal 10 m zurück, nach dem dritten Sturz an derselben Stelle hinter das Hindernis. */
  respawn() {
    if (this.crashN >= LOOP_N) {
      const a = this.anchor, f = this.line.features.find((q) => q.s1 >= a && q.s0 - LOOP_R <= a);
      this.anchor = -1e9; this.crashN = 0;
      if (f) { this.place(f.s1 + 5, true, true); return; }
    }
    this.place(this.crashS - 10, true);
  }

  /** Ein Bild mit echter Bildzeit; gibt die Zahl der gerechneten Schritte zurück. */
  frame(dtReal, inp) {
    this.acc += Math.min(Math.max(0, dtReal), MAX_ACC);
    let n = 0;
    while (this.acc >= STEP) { this.tick(inp); this.acc -= STEP; n++; }
    return n;
  }

  tick(inp) {
    const P = this.phys;
    P.step(STEP, P.crashed > 0 ? ZERO : inp);
    const n = this.line.nearest(P.pos.x, P.pos.z);
    this.s = n.s;
    let respawn = false;
    for (const e of P.events) {
      if (e.type === 'crash') {
        this.crashS = this.s;
        if (Math.abs(this.s - this.anchor) > LOOP_R) { this.anchor = this.s; this.crashN = 0; }
        this.crashN++;
      }
      if (e.type === 'respawn') respawn = true;
      if (this.onEvent) this.onEvent(e);
    }
    P.events.length = 0;
    if (respawn) this.respawn();
    const z = this.line.zoneAt(this.s);
    if (z !== this.zone) { this.zone = z; if (this.onZone) this.onZone(z); }
    if (this.onTick) this.onTick(this.s, n.u);   // Rennuhr und Absperrung
  }
}

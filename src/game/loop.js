// Spielschleife: feste Schritte von 1/120 s, je Bild höchstens 0,25 s aufholen (nach einer Pause kein Zeitraffer).
// Sturz: nach Ablauf der Sturzzeit Neustart 10 m vor der Sturzstelle; R setzt sofort an der aktuellen Stelle neu auf.
// Ein Neustart beginnt rollend: vor einem Sprung oder Drop mit dessen Auslegungstempo, sonst gemächlich.
import { vEq } from '../trail/features.js';
export const STEP = 1 / 120;
export const MAX_ACC = 0.25;
const ZERO = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };

export class GameLoop {
  constructor(phys, line, terrain) {
    this.phys = phys; this.line = line; this.terrain = terrain;
    this.acc = 0; this.s = 0; this.crashS = 0; this.zone = null;
    this.onEvent = null;   // (ereignis) für Anzeige
    this.onZone = null;    // (abschnitt) beim Eintritt
  }

  /** Auf den Trail an Strecke s setzen (Mitte, ohne Hindernis in der Nähe); rolling: mit Schwung statt im Stand. */
  place(s, rolling = false) {
    const r = this.terrain.respawnAt(Math.max(0, s));
    this.phys.reset(-r.z, r.x, r.heading);
    this.s = r.s;
    this.acc = 0;
    if (rolling) {
      const lip = this.line.features.find((f) => f.sLip !== undefined && f.sLip > r.s && f.sLip < r.s + 40);
      const v0 = lip ? lip.vDesign : Math.min(6, 0.8 * vEq(this.line.gradeAt(r.s)));
      this.phys.vel.copy(this.phys.frameFwd).multiplyScalar(v0);
      this.phys.out();
    }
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
      if (e.type === 'crash') this.crashS = this.s;
      if (e.type === 'respawn') respawn = true;
      if (this.onEvent) this.onEvent(e);
    }
    P.events.length = 0;
    if (respawn) this.place(this.crashS - 10, true);
    const z = this.line.zoneAt(this.s);
    if (z !== this.zone) { this.zone = z; if (this.onZone) this.onZone(z); }
  }
}

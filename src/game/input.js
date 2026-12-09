// Tastatur: gedrückte Tasten als Menge. Belegung seit 8.12. (Noah): W treten, S bremsen, A D lenken,
// Pfeil runter Gewicht zurück (Manual, Backflip), Pfeil hoch Gewicht vor (Nose Manual, Frontflip),
// Pfeil links rechts lenken und drehen wie A D, Shift plus Richtung Pose, Shift am Boden driften,
// Leertaste halten federt ein, loslassen springt oder pumpt (Rückseite einer Welle).
// Bei Fokusverlust werden alle Tasten gelöscht, sonst tritt der Fahrer nach einem Fensterwechsel endlos weiter.
import { BRAKE_KEYS } from '../bike/physics.js';

/** Eingaben für die Physik aus den gedrückten Tasten; grounded: Pfeil hoch am Boden startet den Nose Manual. */
export function readInput(keys, grounded = true) {
  const brake = keys.has('KeyS') ? BRAKE_KEYS.both : [0, 0];
  const up = keys.has('ArrowUp'), shift = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const right = keys.has('KeyD') || keys.has('ArrowRight'), left = keys.has('KeyA') || keys.has('ArrowLeft');
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    weight: (up ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0),
    pedal: keys.has('KeyW') ? 1 : 0,
    brakeF: brake[0],
    brakeR: brake[1],
    hop: keys.has('Space'),
    trick: (shift && !grounded) || (grounded && up),   // Pose in der Luft, Nose Manual am Boden
    drift: shift && grounded,                           // Shift am Boden: Hinterrad driftet
  };
}

/** Tastatur-Lenkung wie eine Hand am Lenker (10.12.): Tasten kennen nur ganz oder gar nicht, deshalb wächst der
 *  Einschlag mit der Haltedauer: kurz tippen lenkt sanft (rund ein Drittel), gehalten wird die Kurve in 0,7 s
 *  voll eng. Dahinter eine kritisch gedämpfte Feder: ohne Knick und ohne Überschwingen, Loslassen schneller.
 *  Läuft nach der Lenkhilfe, damit auch deren Korrekturen weich ankommen. In der Luft direkt (Drehungen, Whips). */
export const TAP = 0.35, HOLD = 0.7;
export class SteerRamp {
  constructor() { this.v = 0; this.r = 0; this.held = 0; this.dir = 0; }
  /** Taste (-1, 0, 1) zu Einschlag nach Haltedauer */
  shape(raw, dt, grounded) {
    const d = Math.sign(raw);
    this.held = grounded && d !== 0 && d === this.dir ? this.held + dt : 0;
    this.dir = d;
    if (!grounded) return raw;
    const x = Math.min(1, this.held / HOLD);
    return raw * (TAP + (1 - TAP) * x * x * (3 - 2 * x));
  }
  /** weiche Hand: Feder zum Ziel */
  smooth(tgt, dt, grounded) {
    if (!grounded) { this.r = 0; return (this.v = tgt); }
    const w = tgt * this.v < 0 || Math.abs(tgt) < Math.abs(this.v) - 0.02 ? 22 : 14;
    for (let t = dt; t > 1e-9; t -= 1 / 240) {
      const h = Math.min(t, 1 / 240);
      this.r += (w * w * (tgt - this.v) - 2 * w * this.r) * h;
      this.v += this.r * h;
    }
    return (this.v = Math.max(-1, Math.min(1, this.v)));
  }
  update(raw, dt, grounded) { return this.smooth(this.shape(raw, dt, grounded), dt, grounded); }
}

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

/** Hört auf Tastatur und Fokus; onPress(code) bekommt einzelne Tastendrücke (R, C, I). */
export function attachKeys(keys, onPress, target = window) {
  const clear = () => keys.clear();
  target.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat && onPress) onPress(e.code);
    keys.add(e.code);
  });
  target.addEventListener('keyup', (e) => keys.delete(e.code));
  target.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
}

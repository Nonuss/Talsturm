// Tastatur: gedrückte Tasten als Menge, Belegung nach Entwurf 5.4. Bei Fokusverlust werden alle Tasten gelöscht,
// sonst tritt der Fahrer nach einem Fensterwechsel endlos weiter.
import { BRAKE_KEYS } from '../bike/physics.js';

/** Eingaben für die Physik aus den gedrückten Tasten. */
export function readInput(keys) {
  const both = keys.has('ArrowDown') ? BRAKE_KEYS.both : [0, 0];
  return {
    steer: (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
    weight: (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0),
    pedal: keys.has('ArrowUp') ? 1 : 0,
    brakeF: Math.max(both[0], keys.has('ArrowRight') ? BRAKE_KEYS.front[0] : 0),
    brakeR: Math.max(both[1], keys.has('ArrowLeft') ? BRAKE_KEYS.rear[1] : 0),
    hop: keys.has('Space'),
    trick: keys.has('ShiftLeft') || keys.has('ShiftRight'),   // Pose in der Luft, Nose Manual am Boden
  };
}

/** Tastatur-Lenkung: am Boden weich an (rund 0,25 s bis voll), Loslassen und Gegenlenken schneller (0,1 s),
 *  in der Luft direkt, damit Drehungen und Whips sofort kommen. Joystick und Bots lenken ohne Rampe. */
export class SteerRamp {
  constructor() { this.v = 0; }
  update(raw, dt, grounded) {
    if (!grounded) return (this.v = raw);
    const back = raw === 0 || raw * this.v < 0 || Math.abs(raw) < Math.abs(this.v);
    const rate = back ? 10 : 4, d = raw - this.v, m = rate * dt;
    this.v += Math.abs(d) <= m ? d : Math.sign(d) * m;
    return this.v;
  }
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

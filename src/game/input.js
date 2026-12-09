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

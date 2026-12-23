// Controller (v32): Belegung nach dem Prinzip von Zwei-Stick-Bikespielen. Linker Stick ist das Rad (lenken, Gewicht,
// in der Luft drehen und Salto), rechter Stick der Fahrer: runter halten geht in die Hocke, loslassen pumpt, hochschnippen
// springt, in der Luft seitlich legt er das Rad quer. LB plus rechter Stick sind die Posen, LB und RB zusammen die großen Tricks.
// Reine Abbildung ohne DOM (in Node getestet); poll() bekommt je Bild die Liste aus navigator.getGamepads().
import { BRAKE_KEYS } from '../bike/physics.js';

const NAMES = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right'];
/** Beschriftung je Bauart; die Lage der Knöpfe ist überall gleich. */
const LABELS = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', view: 'Ansicht', menu: 'Menü' },
  ps: { a: 'Kreuz', b: 'Kreis', x: 'Quadrat', y: 'Dreieck', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', view: 'Create', menu: 'Options' },
  switch: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', view: 'Minus', menu: 'Plus' },
};
export function padKind(id = '') {
  if (/054c|sony|dualsense|dualshock|playstation/i.test(id)) return 'ps';
  if (/057e|nintendo|joy-?con|switch/i.test(id)) return 'switch';
  return 'xbox';
}

// Rechter Stick in acht Richtungen, im Uhrzeigersinn ab oben. Posen halten, solange man drückt; die übrigen sind
// Spezialtricks (Taste aus specials.js) und laufen von selbst ab.
export const POSE_DIR = ['nohander', 'Digit3', 'nacnac', 'cancan', 'superman', 'cancan', 'nacnac', 'Digit3'];
export const BIG_DIR = ['Digit7', 'Digit9', 'Digit2', 'Digit1', 'Digit5', 'Digit1', 'Digit2', 'Digit6'];
export const LB_KEYS = { x: 'Digit4', y: 'Digit8', b: 'Digit0' };

const DEAD = 0.14, HOP_WAIT = 0.1, HOP_TAP = 0.08, SECT_T = 0.05, REP0 = 0.42, REP = 0.13;
/** Stick mit Totzone und weicher Kurve: kleine Ausschläge fein, ganz außen voll. */
export function curve(x, dead = DEAD, p = 1.5) {
  const a = Math.min(1, Math.max(0, (Math.abs(x) - dead) / (0.96 - dead)));
  return Math.sign(x) * a ** p;
}
/** Gewicht am Boden: bis 60 Prozent nur verlagern, erst darüber Manual (die Physik schaltet bei 0,3). */
export function groundWeight(y) {
  const a = Math.abs(y);
  if (a < 0.2) return 0;
  return Math.sign(y) * (a < 0.6 ? 0.28 * (a - 0.2) / 0.4 : Math.min(1, 0.4 + 0.6 * (a - 0.6) / 0.35));
}
/** Richtung 0 bis 7 des Sticks (0 oben, 2 rechts, 4 unten), -1 in der Mitte. */
export function sector(x, y, r = 0.6) {
  if (Math.hypot(x, y) < r) return -1;
  return (Math.round(Math.atan2(x, -y) / (Math.PI / 4)) + 8) % 8;
}

export class Pad {
  constructor() { this.on = false; this.kind = 'xbox'; this.gp = null; this.vib = true; this.clear(); this.down = {}; this.block = new Set(); this.navT = 0; this.navD = ''; }

  /** Zustand der Sticks vergessen (Neustart, Menü, Karte). */
  clear() { this.hop = false; this.only = null; this.flick = 0; this.wait = 0; this.held = false; this.sect = -1; this.sectT = 0; this.used = false; this.stickHop = false; this.upWas = false; this.lean = false; }
  /** Gehaltene Knöpfe erst nach dem Loslassen wieder werten (A im Menü löst sonst beim Fahren einen Sprung aus). */
  swallow() { for (const n of NAMES) if (this.down[n]) this.block.add(n); this.clear(); }
  label(n) { return LABELS[this.kind][n] || n; }

  /**
   * Ein Bild einlesen. Rückgabe: { press: [Knöpfe neu gedrückt], nav: 'up'|'down'|'left'|'right'|'' (mit Wiederholung),
   * connected: true/false nur beim Wechsel, odd: true, wenn der Browser die Belegung nicht kennt }
   */
  poll(dt, list) {
    const all = [...(list || [])].filter((g) => g && g.connected !== false), std = all.filter((g) => g.mapping === 'standard');
    const out = { press: [], nav: '' };
    // der zuletzt benutzte bleibt; meldet sich ein anderer, übernimmt er
    const busy = (g) => g.buttons.some((b) => b.pressed) || g.axes.some((a) => Math.abs(a) > 0.5);
    const gp = std.find((g) => this.gp && g.index === this.gp.index && busy(g)) || std.find(busy) || std.find((g) => this.gp && g.index === this.gp.index) || std[0] || null;
    if (!!gp !== !!this.gp) out.connected = !!gp;
    if (!gp && all.length) out.odd = true;
    if (!gp) { this.gp = null; if (this.on) { this.on = false; this.down = {}; this.clear(); } return out; }
    if (!this.gp || this.gp.index !== gp.index) { this.kind = padKind(gp.id); this.block.clear(); }
    this.gp = gp;
    const ax = (i) => gp.axes[i] || 0, val = (i) => gp.buttons[i]?.value ?? 0;
    this.lx = ax(0); this.ly = ax(1); this.rx = ax(2); this.ry = ax(3); this.lt = val(6); this.rt = val(7);
    NAMES.forEach((n, i) => {
      const b = gp.buttons[i], d = !!b && (b.pressed || b.value > 0.5);
      if (d && !this.down[n]) out.press.push(n);
      if (!d) this.block.delete(n);
      this.down[n] = d;
    });
    if (busy(gp)) this.on = true;
    // Auswahl in Menüs: Steuerkreuz oder linker Stick, gehalten wiederholt es sich
    const D = this.down;
    const nav = D.up || this.ly < -0.6 ? 'up' : D.down || this.ly > 0.6 ? 'down' : D.left || this.lx < -0.6 ? 'left' : D.right || this.lx > 0.6 ? 'right' : '';
    if (nav && nav !== this.navD) { out.nav = nav; this.navT = REP0; }
    else if (nav && (this.navT -= dt) <= 0) { out.nav = nav; this.navT = REP; }
    this.navD = nav;
    this._hop(dt);
    // Trickrichtung zählt erst, wenn der Stick kurz steht (sonst löst der Weg dorthin den falschen Trick aus)
    const s = D.lb ? sector(this.rx, this.ry) : -1;
    if (s !== this.sect) { this.sect = s; this.sectT = 0; if (s < 0) this.used = false; } else this.sectT += dt;
    return out;
  }

  /** Hocke und Sprung: Stick runter halten, loslassen pumpt nur, hochschnippen springt; nur hochschnippen ist ein kleiner Hüpfer. */
  _hop(dt) {
    const lb = this.down.lb, dn = !lb && this.ry > 0.5 && this.ry > Math.abs(this.rx) * 0.8, up = !lb && this.ry < -0.5 && -this.ry > Math.abs(this.rx) * 0.8;
    const flick = up && !this.upWas;
    this.upWas = up;
    if (this.flick > 0) this.flick -= dt;
    if (dn) { this.held = true; this.wait = HOP_WAIT; this.only = 'pump'; }
    else if (this.held) {
      if (flick) { this.held = false; this.only = 'hop'; }
      else if ((this.wait -= dt) <= 0) this.held = false;   // Stick losgelassen: nur pumpen
    } else if (flick) { this.flick = HOP_TAP; this.only = 'hop'; }
    const a = this.down.a && !this.block.has('a');
    if (a) this.only = null;   // Knopf wie die Leertaste: pumpt an der Kuppe, springt sonst
    this.hop = this.held || this.flick > 0 || a;
  }

  /** Spezialtrick, der jetzt starten soll (Taste aus specials.js) oder null; einmal je Stickbewegung. */
  special(press = []) {
    if (!this.down.lb) return null;
    for (const n of press) if (LB_KEYS[n]) return LB_KEYS[n];
    if (this.sect < 0 || this.used || this.sectT < SECT_T) return null;
    const t = (this.down.rb ? BIG_DIR : POSE_DIR)[this.sect];
    if (!t.startsWith('Digit')) return null;
    this.used = true;
    return t;
  }

  /** Eingaben für die Physik wie readInput() in input.js; grounded wie dort. manual: Wheelie läuft, auch über kurze Hüpfer. */
  ride(grounded = true, manual = false) {
    const D = this.down, r = { steer: 0, weight: 0, pedal: curve(this.rt, 0.06, 1), brakeF: 0, brakeR: 0, hop: this.hop, hopOnly: this.only, trick: false, drift: false, pose: null, tweak: 0 };
    const br = curve(this.lt, 0.06, 1);
    r.brakeF = BRAKE_KEYS.both[0] * br; r.brakeR = BRAKE_KEYS.both[1] * br;
    const x = this.lx, y = this.ly;
    // Wheelie halten: einmal hinten, bleibt er beim Mitlenken und Nachlassen, bis der Stick deutlich zurückgeht
    if (y < 0.35) this.lean = false; else if (y > 0.6 && y > Math.abs(x) * 0.7) this.lean = true;
    if (manual && this.lean) {
      r.steer = curve(x);
      r.weight = Math.min(-0.4, -groundWeight(y));
      r.drift = grounded && !!D.rb && !D.lb;
    } else if (grounded) {
      r.steer = curve(x);
      r.weight = Math.abs(y) > Math.abs(x) * 0.7 ? -groundWeight(y) || 0 : 0;   // beim Lenken kein Manual aus Versehen
      r.trick = r.weight > 0.3;   // Stick ganz vor: Nose Manual
      r.drift = !!D.rb && !D.lb;
    } else {
      // die schwächere Richtung zählt nur, wenn sie deutlich ist: ein Salto soll nicht schief werden
      if (Math.abs(x) > Math.abs(y) * 0.45) r.steer = curve(x, 0.25, 1.2);
      if (Math.abs(y) > Math.abs(x) * 0.45) r.weight = -curve(y, 0.3, 1) || 0;
      if (D.lb) { const t = this.sect >= 0 && this.sectT >= SECT_T && !D.rb ? POSE_DIR[this.sect] : null; r.pose = t && !t.startsWith('Digit') ? t : null; }
      else if (Math.abs(this.rx) > Math.abs(this.ry)) r.tweak = curve(this.rx, 0.25, 1);
    }
    return r;
  }

  /** Vibration, wenn Controller und Browser sie können: strong tief, weak hell (0 bis 1), ms Dauer. */
  rumble(strong, weak, ms) {
    if (!this.on || !this.vib) return;
    try { this.gp?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {}); } catch { /* ohne Vibration */ }
  }
}

/** Zeilen für die Ansicht „Steuerung“, mit den Namen des angeschlossenen Controllers. */
export function padHelp(p) {
  const L = (n) => p.label(n), T = `${L('lb')} plus rechter Stick`, G = `${L('lb')} und ${L('rb')} plus rechter Stick`;
  return [
    [L('rt'), 'Treten'],
    [L('lt'), 'Bremsen'],
    ['Linker Stick', 'Lenken, ganz zurück Manual, ganz vor Nose Manual'],
    ['Linker Stick, Luft', 'seitlich drehen, zurück Backflip, vor Frontflip'],
    ['Rechter Stick runter', 'halten geht in die Hocke, loslassen pumpt, hochschnippen springt'],
    ['Rechter Stick, Luft', 'seitlich legt das Rad quer (Whip)'],
    [T, 'Pose in der Luft: hoch No-Hander, schräg hoch Tabletop, seitlich Nac-Nac, schräg runter Can-Can, runter Superman'],
    [G, 'großer Trick: hoch Frontflip Can-Can, links hoch Flatspin, rechts hoch Cork 720, seitlich Barspin, schräg runter Tailwhip, runter Backflip No-Hander'],
    [`${L('lb')} plus Knopf`, `${L('x')} 360 Superman, ${L('y')} Backflip Tailwhip, ${L('b')} Doppel-Backflip`],
    [L('rb'), 'Driften'],
    [L('a'), 'halten und loslassen springt, an der Station in den Lift einsteigen'],
    [L('x'), 'neu aufsetzen'],
    [L('y'), 'Kamera wechseln'],
    [L('view'), 'Trailkarte im Scirotrail'],
    ['Steuerkreuz', 'links Musik an oder aus, rechts nächstes Lied'],
    [L('menu'), 'Pause'],
  ];
}

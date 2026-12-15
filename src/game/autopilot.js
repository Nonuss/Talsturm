// Autopilot für den Menühintergrund: fährt wie der harte Bot (tools/trail_bot.mjs) auf der Trailmitte,
// Tempo nach Abschnitt, vor Sprüngen das Anlauftempo, in der Luft Gewicht zur Landefläche. Nur Darstellung, keine Wertung.
import { approachSpeed, vEq } from '../trail/features.js';
import { BRAKE_KEYS } from '../bike/physics.js';
import { steerPath } from '../trail/branch.js';

const JUMPS = new Set(['table', 'double', 'stepdown', 'drop', 'step', 'sky']);
const CRUISE = { flow: 9, sprung: 10, wald: 4.6, drop: 7, holz: 6, kehren: 4.5, platten: 6.5, alm: 10, mega: 11, grat: 9, schneise: 10, forstweg: 9, ziel: 10 };
const LA0 = 2, LA1 = 0.4, GAIN = 4, DAMP = 0.35, AIR_K = 3;

function nextLip(line, s, dist) {
  for (const f of line.features) if (f.sLip !== undefined && f.sLip > s - 0.5 && f.sLip < s + dist) return f;
  return null;
}

/** Setzt alle Felder von inp für einen Schritt. loop (falls da): fährt auf dem eigenen Weg und an Gabeln in die Sprunglinie. */
export function autopilot(inp, P, main, s0, loop) {
  const { path: line, ps: s } = loop ? steerPath(main, loop.path, loop.ps, true) : { path: main, ps: s0 };
  const v = P.speed, zone = line.zoneAt(s);
  const a = line.at(s + LA0 + v * LA1);
  let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  inp.steer = Math.max(-1, Math.min(1, e * GAIN - P.yawRate * DAMP));
  let lip = nextLip(line, s, 40);
  if (!lip && zone.kind === 'sprung') { const far = nextLip(line, s, 90); if (far?.big) lip = far; }
  if (!lip) { const far = nextLip(line, s, 160); if (far?.type === 'sky' && s >= far.s0 - 5) lip = far; }   // Hochpfad: auf dem ganzen Steg
  let vT = CRUISE[zone.kind] ?? 7, free = false;
  if (lip && JUMPS.has(lip.type)) {
    const vApp = lip.vDesign ? approachSpeed(line, lip) : vEq(line.gradeAt(s));
    // kurz vor der Kante rollen lassen; nach einem Neustart im Stand darf er antreten
    if (lip.sLip - s >= (lip.freeRun ?? (lip.big ? 10 : 25)) || v < 0.8 * vApp) vT = vApp; else free = true;
  }
  inp.pedal = !free && v < vT - 0.7 ? 1 : 0;
  const br = !free && v > vT + 0.8;
  inp.brakeF = br ? BRAKE_KEYS.both[0] : 0; inp.brakeR = br ? BRAKE_KEYS.both[1] : 0;
  inp.weight = !P.grounded && P.airTime > 0.08 && P.crashed <= 0 ? Math.max(-1, Math.min(1, (P.pitch - P.landingSlope()) * AIR_K)) : 0;
  inp.hop = false;
  inp.trick = false;
  return inp;
}

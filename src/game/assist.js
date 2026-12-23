// Lenkhilfe (Noah, 8.12.: enge Kehren waren zu schwer): langsam in engen Kurven zieht sie die Tastatur-Lenkung
// zur Trailmitte voraus; bei jedem Tempo glättet sie eine Taste in Kurvenrichtung zur Linie hin (9.12.). Lenkt man gegen die Kurve, gewinnt die eigene Eingabe; schnell oder neben dem Trail wirkt sie nicht.
const LA0 = 2, LA1 = 0.4, GAIN = 4, DAMP = 0.35, K_TURN = 0.6;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ändert inp.steer; kTurn: Stärke in Kurvenrichtung (am Stick schwächer als mit Tasten); P Physik, line Weg des Fahrers (Hauptlinie oder Zweig), s Strecke darauf. */
export function steerAssist(inp, P, line, s, kTurn = K_TURN) {
  if (!P.grounded || P.crashed > 0) return inp;
  const v = P.speed;
  const n = line.nearest(P.pos.x, P.pos.z);
  if (Math.abs(n.u) > line.widthAt(n.s) / 2 + 0.6) return inp;   // auf einer Umfahrung oder daneben: keine Hilfe
  const h0 = line.at(s).heading, h1 = line.at(s + 8).heading;
  const kap = Math.abs(h1 - h0) / 8;                               // Krümmung voraus (1/m)
  const k = sm(1 / 30, 1 / 14, kap) * (1 - sm(7, 11, v));
  const a = line.at(s + LA0 + v * LA1);
  let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  const need = Math.max(-1, Math.min(1, e * GAIN - P.yawRate * DAMP));
  const own = inp.steer || 0;
  if (own * need < 0 && Math.abs(own) > 0.3) return inp;           // bewusst dagegen: eigene Eingabe
  // Taste in Kurvenrichtung: das Rad folgt der Linie weich (Tasten kennen nur ganz oder gar nicht)
  const kc = own * need > 0 ? Math.max(k, kTurn) : k;
  inp.steer = own + (need - own) * kc;
  return inp;
}

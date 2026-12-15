// Hochpfad über die Bäume (Noah, 14.12.): ein Holzsteg fällt flacher als der Hang und steigt so bis rund 8 m über den Boden
// (die Bäume daneben bleiben niedriger, man fährt über ihre Kronen), dann eine steile Holzabfahrt, ein Kicker aus Holz
// und ein großer Sprung auf eine Landung aus Erde. Daneben läuft eine Umfahrung am Boden.
// Der Steg ist stückweise beschrieben: je Stück Länge und Neigung am Anfang und Ende (linear dazwischen), daraus die absolute Höhe.
import { designJump, jumpProfile } from './features.js';
import { BIKE, GROUND } from '../bike/physics.js';

const G = 9.81, DEG = Math.PI / 180;
export const SKY = {
  wd: 2.4,      // Stegbreite (m)
  gd: 0.03,     // Gefälle des Stegs beim Hochfahren (flacher als der Hang, deshalb steigt er über den Boden)
  vTop: 6.5,    // Auslegungstempo oben (m/s), mit Treten gut zu halten
  Le: 8,        // Übergang vom Trail auf den Steg
  Lc: 10,       // Kuppe oben
  sr: 0.55,     // Gefälle der Abfahrt (29 Grad)
  Lk: 12,       // Kicker: Übergang von der Abfahrt zur Kante
  hMin: 0.9,    // der Steg bleibt bis zur Kante mindestens so hoch über dem Boden (Kicker steht auf Stützen)
};

/** Absolute Höhe des Stegs an Strecke s (null außerhalb). P: Stücke [s, Länge, Neigung Anfang, Neigung Ende, Höhe Anfang]. */
export function skyY(f, s) {
  const P = f.p.sk;
  if (s < P[0][0] || s > f.sLip) return null;
  for (const [a, L, n0, n1, y0] of P) {
    const t = s - a;
    if (t <= L) return y0 + n0 * t + ((n1 - n0) * t * t) / (2 * L);
  }
  return null;
}
/** Höhe des Stegs über der Grundlinie des Trails (0 außerhalb). */
export function skyRise(line, f, s) {
  const y = skyY(f, s);
  return y === null ? 0 : Math.max(0, y - line.at(s).y);
}

function pieces(line, s0, La, Lr, sl) {
  const g0 = (line.at(s0 - 2).y - line.at(s0 + 2).y) / 4, K = SKY;
  const spec = [[K.Le, -g0, -K.gd], [La, -K.gd, -K.gd], [K.Lc, -K.gd, -K.sr], [Lr, -K.sr, -K.sr], [K.Lk, -K.sr, sl]];
  const out = [];
  let s = s0, y = line.at(s0).y;
  for (const [L, n0, n1] of spec) { out.push([s, L, n0, n1, y]); y += ((n0 + n1) / 2) * L; s += L; }
  return { P: out, sLip: s, yLip: y };
}

/** Tempo an der Kante aus dem Tempo oben (gleiche Verluste wie vEq, Rollwiderstand auf Holz). */
function speedAt(f, s0, s1, v) {
  const crr = BIKE.crr * GROUND.holz.crr, A = BIKE.cda / BIKE.mass;
  for (let s = s0; s < s1; s += 0.25) {
    const n = (skyY(f, s + 0.25) - skyY(f, s)) / 0.25, th = Math.atan(n), ds = 0.25 * Math.hypot(1, n);
    const a = G * (-Math.sin(th) - crr * Math.cos(th)) - A * v * v - BIKE.trailLoss * v;
    v = Math.sqrt(Math.max(1, v * v + 2 * a * ds));
  }
  return v;
}

/** Hochpfad ab Strecke s0 auslegen; null, wenn er nicht passt (zu flach, zu kurz). */
export function designSky(line, s0, zone, rnd) {
  const K = SKY, g = line.gradeAt(s0 + 40);
  const hTop = Math.min(10, Math.max(7, (g - K.gd) * 110)) + rnd() * 0.5;
  // Hochfahren, bis der Steg oben hTop über dem Boden liegt
  let La = 20, d = null;
  for (; La <= 130; La += 1) {
    d = pieces(line, s0, La, 0, 0);
    const sc = d.P[2][0];
    if (d.P[2][4] - line.at(sc).y >= hTop) break;
  }
  if (La > 130) return null;
  // tiefster Punkt des Stegs über dem Boden auf Abfahrt und Kicker
  const low = (q) => { let m = Infinity; for (let s = q.P[3][0]; s <= q.sLip; s += 0.5) m = Math.min(m, skyY({ sLip: q.sLip, p: { sk: q.P } }, s) - line.at(s).y); return m; };
  for (const hl0 of [3.6, 3.2]) {
    // Kante: Rampenwinkel 24 bis 28 Grad zur Grundlinie (flacher als große Tables: der Flug ist so schon lang), daraus die Neigung des Kickers
    const phi = 24 + rnd() * 4, sL = (line.at(s0 + 150).y - line.at(s0 + 160).y) / 10;
    let sl = Math.tan(phi * DEG) - sL, best = null;
    // Abfahrt so lang wie möglich, solange der Steg über dem Boden bleibt und die Kante nicht zu hoch ist
    for (let Lr = 4; Lr <= 40; Lr += 0.25) {
      const q = pieces(line, s0, La, Lr, sl), h = q.yLip - line.at(q.sLip).y;
      if (low(q) < K.hMin) break;
      if (h <= hl0) best = { ...q, h, Lr };
    }
    if (!best) continue;
    const { sLip, h } = best, gL = (line.at(sLip - 5).y - line.at(sLip + 5).y) / 10;
    // Kante genau auf die Auslegung von designJump setzen: Neigung der Rampe dort zur Grundlinie
    const probe = designJump('stepdown', sLip, gL, rnd, 'schwarz', false, { v: 12, h, phi, hl: h - 0.6, lt: 16, tMax: 26, lrMax: 9, D: 0.35 });
    if (!probe) continue;
    sl = (jumpProfile(probe, 0) - jumpProfile(probe, -0.15)) / 0.15 - gL;
    const q = pieces(line, s0, La, best.Lr, sl);
    const f = { type: 'sky', sLip: q.sLip, p: { sk: q.P } };
    const sCrest = q.P[2][0], v = speedAt(f, sCrest, q.sLip, K.vTop);
    const hh = q.yLip - line.at(q.sLip).y;
    const J = designJump('stepdown', q.sLip, gL, rnd, 'schwarz', false, { v, h: hh, phi, hl: hh - 0.6, lt: 16, tMax: 26, lrMax: 9, D: 0.35 });
    if (!J || Math.abs(J.height - hh) > 1e-9) continue;
    return {
      type: 'sky', s0, s1: J.s1, sLip: q.sLip, sLand0: J.sLand0, sLand1: J.sLand1, vDesign: v, height: hTop, big: true,
      freeRun: q.sLip - sCrest, p: { ...J.p, sk: q.P, vTop: K.vTop, sCrest, wd: K.wd, hTop },
    };
  }
  return null;
}

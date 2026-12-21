// Hindernisse auf dem Trail (Entwurf 5.2): Tables, Doubles, Step-downs, Drops, Stufen, Wellen, Wurzeln, Steine,
// Felsplatten und Holzstege. Jede harte Stelle bekommt eine flache Umfahrung daneben.
// Höhen sind relativ zur Grundlinie des Trails; x = s - sLip (waagrechte Strecke ab der Absprungkante).
import { mulberry32, clamp, smoothstep } from '../mathutil.js';
import { faceRel, faceLength } from '../jumps.js';
import { BIKE } from '../bike/physics.js';
import { designSky, skyRise } from './skyway.js';

const G = 9.81, DEG = Math.PI / 180;
// Abgleich mit der Physik (Trail-Bot, Task 9): ein rollendes Rad kommt mit 76 bis 94 Prozent des geschätzten Tempos
// an die Kante (Mittel 84) und hebt um 55 bis 70 Prozent des Rampenwinkels ab (Federung, Radstand; Mittel 60).
// Die Auslegung verlangt, dass die langsame und die schnelle Wurfbahn beide auf der Landung aufsetzen.
// Die langsame Bahn (0,72) deckt ein Kantentempo von 80 Prozent ab: so weit fliegt das Rad mit Radstand und Federung
// wirklich (Gesamtprüfung, Befund 2).
export const LAUNCH = { kv: 0.85, ka: 0.62, lo: [0.72, 0.55], hi: [0.92, 0.7] };
// Bei Lücken muss die langsame Bahn hinter der 1 m langen Rundung der Landekante aufsetzen; die schnelle darf bis kurz vor das Ende.
const GAP_PAST = 1.4, HI_FRAC = 0.95;

/** Anlauftempo vor einem Hindernis: Kantentempo plus Verlust beim Hochrollen der Rampe (Schwerkraft allein). */
export function approachSpeed(line, f) {
  if (f.type === 'sky') return f.p.vTop;   // Hochpfad: Tempo oben auf dem Steg, den Rest gibt die Abfahrt
  if (!f.vDesign) return vEq(line.gradeAt(f.sLip ?? f.s0));
  const climb = f.p?.Lr ? Math.max(0, f.p.h - line.gradeAt(f.sLip) * f.p.Lr) : 0;
  return Math.sqrt(f.vDesign ** 2 + 2 * G * climb);
}

/** Tempo, bei dem sich ein rollendes Rad auf diesem Gefälle einpendelt (gleiche Verluste wie physics.js). */
export function vEq(grade) {
  const th = Math.atan(grade);
  const a = G * (Math.sin(th) - BIKE.crr * Math.cos(th));
  if (a <= 0) return 2;
  const A = BIKE.cda / BIKE.mass, Bk = BIKE.trailLoss;
  return (-Bk + Math.sqrt(Bk * Bk + 4 * A * a)) / (2 * A);
}

// ---------------------------------------------------------------- Profile entlang der Hauptlinie
export function jumpProfile(f, x) {
  const P = f.p;
  if (x < -P.Lr) return 0;
  if (x <= 0) return P.h * Math.pow((x + P.Lr) / P.Lr, P.pw);
  if (x < P.T) return f.type === 'table' ? P.h : 0;
  return faceRel(x - P.T, P.hl, P.D, P.Lk, P.Lt);
}
// Drop, Stufe und Rinne als Kante im Hang (Noah, 19.12.: kein Graben mehr): oben läuft der Trail flacher auf die Kante
// zu (um A gehoben), fällt senkrecht (hv) und über den Landehang (D) ab und läuft unten flacher wieder in den Hang.
// Seitlich reicht die Kante weit in den Hang wie ein Felsband (ledgeShare), nur zur Umfahrung hin bleibt eine Lücke.
const LEDGE_A = { drop: 0.45, step: 0.5, chute: 0.45 };
export function ledgeLens(type, h, g) {
  const A = LEDGE_A[type] * h, gg = Math.max(0.1, g);
  return { A, Lin: clamp((1.5 * A) / (0.35 * gg), 3, 60), Lout: clamp((1.5 * (h - A)) / (0.5 * gg), 4, 60) };
}
function dropProfile(f, x) {
  const P = f.p;
  if (x <= 0) return P.A * smoothstep(-P.Lin, 0, x);
  const ramp = (f.height - P.hv) / P.D;
  if (x < ramp) return P.A - P.hv - P.D * x;
  return (P.A - f.height) * (1 - smoothstep(ramp, ramp + P.Lout, x));
}
/** Seitlicher Anteil einer Kante: im Trail 1, zum Hang hin weich über WF (Felsband läuft aus); zur Umfahrung hin
 *  0 auf der Umfahrung, dahinter setzt das Band wieder ein. */
function ledgeShare(f, u, w) {
  const WF = 5 + 2.5 * f.height, b = f.bypass, d = Math.abs(u);
  if (b && b.side * u > 0) {
    const bo = b.offset + b.width / 2;
    const kOut = smoothstep(bo + 0.8, bo + 3, d) * (1 - smoothstep(bo + 3, bo + 3 + WF, d));
    return Math.max(1 - smoothstep(w / 2, b.offset - b.width / 2, d), kOut);
  }
  return 1 - smoothstep(w / 2 + 0.5, w / 2 + 0.5 + WF, d);
}
function deckHeight(f, x) {
  const P = f.p;
  if (x < 0 || x > P.L) return 0;
  return f.height * Math.min(1, x / P.Lu, (P.L - x) / P.Lu);
}
function slabProfile(f, x) {
  const P = f.p;
  let a = 0;
  for (const l of P.ledges) { if (x < l.x) return (l.e * (x - a)) / (l.x - a); a = l.x; }
  return 0;
}
function rootsDy(f, x, u) {
  let m = 0;
  for (const r of f.p.roots) {
    const d = (x - r.x - u * r.t) * r.c;
    const q = 1 - (d * d) / (r.hw * r.hw);
    if (q > 0) m = Math.max(m, r.h * q);
  }
  return m;
}
function rocksDy(f, x, u) {
  let m = 0;
  for (const r of f.p.rocks) {
    const dx = x - r.x, du = u - r.u, q = 1 - (dx * dx + du * du) / (r.r * r.r);
    if (q > 0) m = Math.max(m, r.h * q);
  }
  return m;
}
const edgeFade = (u, w) => 1 - smoothstep(w / 2 - 0.1, w / 2 + 0.5, Math.abs(u));
const rollerDy = (f, x) => (x < 0 || x > f.p.L ? 0 : f.height * Math.sin((Math.PI * x) / f.p.L) ** 2);

// ---------------------------------------------------------------- Abfrage
function findFeature(line, s) {
  const F = line.features;
  let lo = 0, hi = F.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (F[m].s1 < s) lo = m + 1; else hi = m; }
  return lo < F.length && F[lo].s0 <= s ? F[lo] : null;
}

/** Liegt s innerhalb von margin Metern vor, auf oder hinter einem Hindernis? */
export function nearFeature(line, s, margin) {
  const F = line.features;
  let lo = 0, hi = F.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (F[m].s1 + margin < s) lo = m + 1; else hi = m; }
  return lo < F.length && F[lo].s0 - margin <= s;
}

/** Seitlicher Anteil der Hauptlinie: 1 im Trail, 0 auf der Umfahrung bzw. 1,5 m neben dem Trail. */
function mainShare(f, u, w) {
  const b = f.bypass;
  if (b && b.side * u > 0) return 1 - smoothstep(w / 2, b.offset - b.width / 2, b.side * u);
  return 1 - smoothstep(w / 2, w / 2 + 1.5, Math.abs(u));
}

/** Höhe des Hindernisses über der Trail-Grundfläche an (s, u), Bodenart und Oberkante eines Holzstegs. */
export function featureDy(line, s, u) {
  line.ensure(s);
  const f = findFeature(line, s);
  if (!f) return { dy: 0, surface: 'erde', deck: null };
  const w = line.widthAt(s), inMain = Math.abs(u) <= w / 2 + 0.3, x = s - (f.sLip ?? f.sTop ?? f.s0);
  switch (f.type) {
    case 'table': case 'double': case 'stepdown': {
      const dy = jumpProfile(f, x) * mainShare(f, u, w);
      return f.gap && x > 0 && x < f.p.T ? gapDy(line, f, x, u, w, dy) : { dy, surface: 'erde', deck: null };
    }
    case 'drop': case 'step': case 'chute': {
      // Kante als Felsband: die Hangfläche daneben trägt die Kante mit (hdy), die Stirn ist Fels
      const k = ledgeShare(f, u, w), dy = dropProfile(f, x) * k, P = f.p, ramp = (f.height - P.hv) / P.D;
      const face = k > 0.3 && f.type !== 'chute' && x > -0.8 - 0.4 * f.height && x < Math.min(ramp, 0.6 + 0.5 * f.height);
      return { dy, hdy: dy, surface: face ? 'fels' : 'erde', face, deck: null };
    }
    case 'roller': return { dy: rollerDy(f, x) * mainShare(f, u, w), surface: 'erde', deck: null };
    case 'slab': return { dy: slabProfile(f, x) * mainShare(f, u, w), surface: inMain ? 'fels' : 'erde', deck: null };
    // Wurzeln und Steine laufen am Trailrand weich aus (keine 20-cm-Wand an der Kante)
    case 'roots': return { dy: rootsDy(f, x, u) * edgeFade(u, w), surface: inMain ? 'wurzel' : 'erde', deck: null };
    case 'rocks': { const dy = rocksDy(f, x, u) * edgeFade(u, w); return { dy, surface: dy > 0.07 ? 'fels' : 'erde', deck: null }; }
    case 'deck': {
      const h = deckHeight(f, x), on = h > 0 && Math.abs(u) <= w / 2 && !(f.bypass && f.bypass.side * u > w / 2);
      return { dy: 0, surface: on ? 'holz' : 'erde', deck: on ? h : null };
    }
    case 'sky': {   // Hochpfad: Steg bis zur Kante, dahinter Lücke und Landung aus Erde wie beim Stepdown
      if (x > 0) return { dy: jumpProfile(f, x) * mainShare(f, u, w), surface: 'erde', deck: null };
      const h = skyRise(line, f, s), on = h > 0 && Math.abs(u) <= f.p.wd / 2;
      return { dy: 0, surface: on ? 'holz' : 'erde', deck: on ? h : null };
    }
  }
  return { dy: 0, surface: 'erde', deck: null };
}

/** Lücke über Schlucht oder Fluss: cut 0 bis 1 zieht den Boden auf die ebene Sohle fy (absolute Höhe);
 *  auf der Umfahrung trägt eine Brücke (Holz) in Höhe des Trails. */
function gapDy(line, f, x, u, w, dy) {
  const G = f.gap, T = f.p.T, b = f.bypass;
  if (G.fy === undefined) G.fy = line.at(f.sLip + T).y - G.depth;
  // erst knapp hinter der Kante: die Physik misst beim Absprung bis 0,6 m voraus (Sturzregel)
  const cut = smoothstep(0.8, 1.3, x) * (1 - smoothstep(T - 1.3, T - 0.8, x)) * (1 - smoothstep(G.half, G.half + G.fade, Math.abs(u)));
  const on = b && b.side * u >= G.b0 && b.side * u <= G.b1;   // Brücke vom Trailrand bis über die Umfahrung
  return { dy, surface: on ? 'holz' : 'erde', deck: on ? line.at(f.sLip + x).xs * clamp(u, -w / 2, w / 2) : null, cut, fy: G.fy };
}

/** Aktive Umfahrungen bei s (weich ein- und ausgefädelt über 8 m). Liefert die Ausdehnung des Fahrbereichs
 *  nach links und rechts (m, ab Trailmitte) und je Umfahrung Seite, Mitte und Breite; null, wenn keine aktiv ist. */
export function bypassAt(line, s) {
  // Brücken über Lücken beginnen 12 m vor dem Hindernis, Rampe 8 m davor: 20 m Fenster
  line.ensure(s + 20);
  const F = line.features;
  let lo = 0, hi = F.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (F[m].s1 + 12 < s) lo = m + 1; else hi = m; }
  let left = 0, right = 0;
  const items = [];
  for (let i = lo; i < F.length && F[i].s0 - 20 <= s; i++) {
    const b = F[i].bypass;
    if (!b) continue;
    const k = smoothstep(b.s0 - 8, b.s0, s) * (1 - smoothstep(b.s1, b.s1 + 8, s));
    if (k <= 0) continue;
    const it = { side: b.side, center: b.side * b.offset * k, width: b.width, k, feature: F[i] };
    items.push(it);
    const e = b.offset * k + b.width / 2;
    if (b.side > 0) right = Math.max(right, e); else left = Math.max(left, e);
  }
  return items.length ? { left, right, items } : null;
}

// ---------------------------------------------------------------- Entwurf einzelner Hindernisse
/** Flugbahn gegen ein Profil über einer Grundlinie mit Gefälle g; gibt die Aufsetzstelle x zurück.
 *  hmax: höchster Punkt des Profils über der Grundlinie; darüber wird das Profil nicht ausgewertet (gleiches Ergebnis, schneller). */
function flight(prof, v, slope0, g, y0, hmax = Infinity) {
  return landX(trajectory(v, slope0, g, y0, hmax), prof, g);
}
/** Wurfbahn in Schritten von 2 ms (bis 4 s) und erster Schritt, ab dem das Profil (höchstens hmax) erreichbar ist.
 *  Einmal rechnen, gegen viele Profile prüfen (gleiche Zahlen wie Schritt für Schritt). */
function trajectory(v, slope0, g, y0, hmax) {
  const ang = Math.atan(slope0), X = [], Y = [];
  let vx = v * Math.cos(ang), vy = v * Math.sin(ang), x = 0, y = y0 + 0.02, k0 = -1;
  for (let t = 0; t < 4; t += 0.002) {
    x += vx * 0.002; vy -= G * 0.002; y += vy * 0.002;
    X.push(x); Y.push(y);
    if (k0 < 0 && x > 0.2 && y <= -g * x + hmax) k0 = X.length - 1;
  }
  return { X, Y, k0 };
}
function landX(tr, prof, g) {
  if (tr.k0 < 0) return null;
  for (let k = tr.k0; k < tr.X.length; k++) { const x = tr.X[k]; if (tr.Y[k] <= -g * x + prof(x)) return x; }
  return null;
}

/** opts (feste Strecke): v Kantentempo, h Höhe, phi Kantenwinkel in Grad, hl Landehöhe beim Stepdown, lt längste Landung.
 *  Ohne opts genau der Rechenweg des Endlos-Trails (gleiche Zufallszüge). */
export function designJump(type, sLip, g, rnd, diff, big = false, opts = {}) {
  const vE = vEq(g), fixed = opts.v !== undefined;
  // tol < 1: engere Tempospanne beim Auslegen (feste Strecke, Ankunftstempo bekannt); 1 = Endlos
  // kv: Abhebetempo im Verhältnis zum Kantentempo (feste Strecke: am Bot gemessen); Spanne LO bis HI wandert mit
  const tol = opts.tol ?? 1, k = LAUNCH, kv0 = opts.kv ?? k.kv, sc = (e) => [kv0 + (e[0] - k.kv) * tol, k.ka + (e[1] - k.ka) * tol];
  const same = tol === 1 && opts.kv === undefined, LO = same ? k.lo : sc(k.lo), HI = same ? k.hi : sc(k.hi);
  // bei mehr Tempo höher, sonst reicht die Landung nicht für die Tempospanne
  let h = opts.h !== undefined ? opts.h : (type === 'table' && diff === 'blau' ? 0.5 + rnd() * 0.2 : diff === 'schwarz' && type === 'table' ? 1.0 + rnd() * 0.4 : 0.8 + rnd() * 0.3) + clamp((vE - 9) * 0.45, 0, 1);
  if (type !== 'table' && opts.h === undefined) h = Math.min(h, 1.7);   // Lücken nie höher: auch ohne Eingabe landbar
  // große Table: höher, damit die Landung lang genug für die Tempospanne wird; auf steilen Sprunglinien bis 2,4 m
  if (big && opts.h === undefined) h = 1.4 + rnd() * 0.4 + clamp((vE - 10) * 0.3, 0, 0.6);
  // Sprunglinie (Stufe 3): steilere Kante und mehr Tempo, rund eine Sekunde Luft für Flips und Drehungen
  // Tempo, das man mit Treten auf diesem Gefälle sicher erreicht (gemessen: 7,5 m/s bei 4 %, 9,7 m/s bei 12 %), mit Rand;
  // Zweig-Sprunglinie: kurzer Anlauf, deshalb weniger (ped) und nach dem Gefälle der 40 m davor (gRun)
  const phi = opts.phi !== undefined ? opts.phi * DEG : (big ? 34 + rnd() * 5 : 24 + rnd() * 6) * DEG, vPed = (opts.ped ?? 0.93) * Math.min(10.5, 6.6 + 26 * Math.max(0, Math.min(g, opts.gRun ?? g)));
  for (; h >= 0.4; h -= 0.1) {
    const Lr = clamp((h * 1.7) / Math.tan(phi), 2.5, opts.lrMax ?? 5);
    const pw = Math.max(1.2, (Math.tan(phi) * Lr) / h);
    const climb = 2 * G * Math.max(0, h - g * Lr);
    const v = fixed ? opts.v : Math.sqrt(Math.max(9, (big ? Math.max(opts.gRun !== undefined ? vEq(Math.min(g, opts.gRun)) : vE, vPed) ** 2 : vE * vE) - climb));
    // zu flach für viel Luft: normale Table; in der Sprunglinie eines Zweigs erst etwas niedriger, dann keine
    if (!fixed && big && v < (opts.vBig ?? 8)) { if (opts.onlyBig && h > 1.2) continue; return opts.onlyBig ? null : designJump(type, sLip, g, rnd, diff); }
    const hl = type !== 'stepdown' ? h : opts.hl !== undefined ? Math.min(opts.hl, h - 0.2) : Math.max(0.4, h - 0.3 - rnd() * 0.2);
    // Stepdown: tiefere Landung, deshalb flacher (0,35), damit sie lang genug für langsame und schnelle Bahn wird
    const D = opts.D ?? (type === 'stepdown' ? 0.35 : 0.5), Lk = 1, Lt = Math.min(opts.lt ?? (big ? 10 : 4.5 + clamp((vE - 9) * 1.8, 0, 5.5)), (2.2 * hl) / D);
    const fl = faceLength({ Lk, hk: hl, D, Lt });
    let best = null;
    const lip = (f) => (jumpProfile(f, 0) - jumpProfile(f, -0.15)) / 0.15 - g;
    // Absprung hängt nur von der Rampe ab (nicht von T): drei Wurfbahnen einmal rechnen
    const f0 = { type, p: { h, Lr, pw, T: 1, hl, D, Lk, Lt } }, lip0 = Math.atan(lip(f0));
    const TR = [[kv0, LAUNCH.ka], LO, HI].map(([kv, ka]) => trajectory(v * kv, Math.tan(ka * lip0), g, h, h + 1e-9));
    for (let T = type === 'table' ? 1.5 : 1.2; T <= (opts.tMax ?? 11); T += 0.05) {
      const f = { type, p: { h, Lr, pw, T, hl, D, Lk, Lt } }, prof = (xx) => jumpProfile(f, xx);
      const xm = landX(TR[0], prof, g), xl = landX(TR[1], prof, g), xh = landX(TR[2], prof, g);
      if (xm === null || xl === null || xh === null) continue;
      const frac = (xm - T) / fl;
      // langsam: hinter der Rundung der Landekante (Table: auch auf dem letzten Meter des Plateaus); schnell: vor dem Ende
      if ((type === 'table' ? (xl - T) / fl < -1 / fl : xl - T < GAP_PAST) || (xh - T) / fl > HI_FRAC) continue;
      if (!best || Math.abs(frac - 0.4) < Math.abs(best.frac - 0.4)) best = { T, frac, x: xm };
    }
    if (!best) continue;
    const p = { h, Lr, pw, T: best.T, hl, D, Lk, Lt };
    return {
      type, s0: sLip - Lr - 0.5, s1: sLip + best.T + fl + 0.5, sLip,
      sLand0: sLip + best.T - (type === 'table' ? 1 : 0), sLand1: sLip + best.T + fl + 1, vDesign: v, height: h, p, big,
    };
  }
  return null;
}

export function designDrop(type, sLip, g, h, v = vEq(g)) {
  const slope0 = -g, L = ledgeLens(type, h, g);
  let f, xs, ramp;
  // Landehang so wählen, dass mit Auslegungstempo noch auf dem Hang gelandet wird (nicht im Auslauf, das wäre
  // eine Landung ins Flache): erst den Hang flacher und länger, dann den senkrechten Teil kürzer.
  // Hohe Drops (ab 2,5 m) dürfen einen steileren Landehang haben, wie echte Downhill-Drops.
  const Ds = h >= 2.5 ? [0.7, 0.55, 0.4, 0.3, 0.25, 0.2] : [0.4, 0.3, 0.25, 0.2, 0.15];
  search: for (let q = type === 'step' ? 1 : 0.6; q >= 0.29; q -= 0.05) for (const D of Ds) {
    f = { type, height: h, p: { hv: h * q, D, ...L } }; ramp = (h - h * q) / D;
    xs = [0.6, 1, 1.3].map((k) => flight((xx) => dropProfile(f, xx) - L.A, v * k, slope0, g, 0));
    if (type === 'step' || (xs[1] !== null && xs[1] < ramp - 0.5)) break search;
  }
  const len = ramp + L.Lout;
  return {
    type, s0: sLip - L.Lin, s1: sLip + len, sLip, sLand0: sLip + Math.max(0.3, (xs[0] ?? 0.5) - 0.5),
    // hinter einer Stufe ist der ganze Abfall landbar (Hang läuft gleich weiter)
    sLand1: sLip + (type === 'step' ? Math.max((xs[2] ?? 0) * 1.2, len) + 1.5 : xs[2] ?? len) + 2.5, vDesign: v, height: h, p: f.p,
  };
}

// ---------------------------------------------------------------- Setzen je Abschnitt
const STRAIGHT = { table: 1 / 40, double: 1 / 40, stepdown: 1 / 40, drop: 1 / 30, step: 1 / 15, chute: 1 / 25, deck: 1 / 25, sky: 1 / 40 };
const LEDGE = new Set(['drop', 'step', 'chute']);
const A_CORNER = 6.5;   // Querbeschleunigung, die ein Fahrer in Kurven sicher nutzt (m/s², knapp unter der Haftung auf Erde)

/** Reicht der Anlauf nach der letzten engen Kurve, um ohne Treten aufs Auslegungstempo zu kommen (mit 15 % Rand)? */
function runInOk(line, f) {
  if (!f.vDesign) return true;
  const vNeed = 0.85 * approachSpeed(line, f), A = BIKE.cda / BIKE.mass;
  for (let s = Math.floor(f.sLip - 40); s < f.s0; s++) {
    const k = Math.abs(line.K[s] || 0);
    if (k < 1e-4) continue;
    let v = Math.sqrt(A_CORNER / k);
    if (v >= vNeed) continue;
    for (let x = s; x < f.s0 && v < vNeed; x++) {   // ausrollen bis zum Rampenfuß, Verluste wie vEq
      const th = Math.atan((line.at(x).y - line.at(x + 1).y));
      const a = G * (Math.sin(th) - BIKE.crr * Math.cos(th)) - A * v * v - BIKE.trailLoss * v;
      v = Math.sqrt(Math.max(1, v * v + 2 * a));
    }
    if (v < vNeed) return false;
  }
  return true;
}

function pickType(kind, diff, rnd, biome) {
  const r = rnd();
  // Rotfels: mehr Doubles, denn dort springen sie über Schlucht oder Fluss
  if (biome === 'rotfels' && kind === 'sprung') return r < (diff === 'schwarz' ? 0.3 : 0.45) ? 'table' : r < 0.88 || diff !== 'schwarz' ? 'double' : 'stepdown';
  if (biome === 'rotfels' && (kind === 'flow' || kind === 'alm') && r > 0.8) return 'double';   // Bach queren
  switch (kind) {
    case 'flow': return diff === 'blau' ? (r < 0.7 ? 'roller' : 'table') : r < 0.5 ? 'roller' : r < 0.8 ? 'table' : r < 0.9 ? 'drop' : 'step';
    case 'sprung': return diff === 'schwarz' ? (r < 0.4 ? 'table' : r < 0.75 ? 'double' : 'stepdown') : r < 0.8 ? 'table' : 'double';
    case 'wald': return diff === 'schwarz' ? (r < 0.15 ? 'step' : r < 0.25 ? 'chute' : r < 0.55 ? 'roots' : r < 0.8 ? 'rocks' : 'drop')
      : r < 0.2 ? 'drop' : r < 0.6 ? 'roots' : r < 0.85 ? 'rocks' : 'drop';
    case 'drop': return diff === 'schwarz' ? (r < 0.6 ? 'drop' : r < 0.75 ? 'chute' : r < 0.88 ? 'rocks' : 'step') : r < 0.8 ? 'drop' : 'step';
    case 'holz': return 'deck';
    case 'platten': return diff === 'schwarz' && r < 0.3 ? 'step' : r < 0.75 ? 'slab' : 'drop';
    case 'alm': return r < 0.65 ? 'roller' : 'table';
    case 'mega': return r < 0.55 ? 'table' : 'double';
    default: return null;
  }
}

/** Ein Hindernis an Strecke s bauen; opts reicht feste Maße an Sprünge und Drops durch (Rennstrecke). */
export function buildFeature(type, s, line, zone, rnd, opts = {}) {
  const g = (line.at(s - 5).y - line.at(s + 5).y) / 10, w = line.widthAt(s), diff = zone.diff;
  switch (type) {
    case 'table': case 'double': case 'stepdown': if (zone.kind === 'mega' && !opts.h) return designJump(type, s + 6, g, rnd, 'schwarz', true, { h: 2.8 + rnd() * 0.7, tMax: 20, lt: 14, lrMax: 9 });
      return designJump(type, s + 6, g, rnd, zone.kind === 'flow' && diff === 'blau' ? 'blau' : diff, (zone.kind === 'sprung' && (type === 'table' || (type === 'double' && zone.biome === 'rotfels'))) || !!opts.big, zone.vBig ? { ...opts, vBig: zone.vBig, onlyBig: zone.onlyBig, ped: zone.ped, gRun: (line.at(s - 40).y - line.at(s).y) / 40 } : opts);
    // Downhill (Noah, 19.12.): in schwarzen Drop-Zonen Riesendrops 3 bis 5,5 m, sonst wie echte Felskanten
    case 'drop': case 'step': {
      const big = zone.kind === 'drop' && diff === 'schwarz';
      const h = opts.h ?? (type === 'step' ? (diff === 'blau' ? 0.3 + rnd() * 0.15 : 0.4 + rnd() * 0.3)
        : big ? (rnd() < 0.55 ? 3 + rnd() * 2.5 : 1.5 + rnd()) : diff === 'schwarz' ? 1 + rnd() : diff === 'rot' && zone.kind === 'drop' ? 1 + rnd() * 0.8 : 0.5 + rnd() * 0.5);
      // der Plan nennt bei festen Strecken die Kante (3 m nach s), sonst beginnt der Anlauf bei s
      return designDrop(type, s + (opts.kv !== undefined ? 3 : ledgeLens(type, h, g).Lin), g, h, opts.v);
    }
    case 'chute': {   // steile Rinne: kein senkrechter Teil, 24 bis 31 Grad steiler als der Hang
      const h = 2.5 + rnd() * 2, D = 0.45 + rnd() * 0.15, L = ledgeLens('chute', h, g), sTop = s + L.Lin;
      return { type, s0: s, s1: sTop + h / D + L.Lout, sTop, height: h, p: { hv: 0, D, ...L } };
    }
    case 'roller': { const A = 0.25 + rnd() * 0.25, L = 6 + rnd() * 6; return { type, s0: s, s1: s + L, height: A, p: { L } }; }
    case 'deck': {
      const h = diff === 'blau' ? 0.3 + rnd() * 0.3 : diff === 'rot' ? 0.5 + rnd() * 0.5 : 0.9 + rnd() * 0.6;
      const Lu = h / 0.3, L = 2 * Lu + 8 + rnd() * 14;
      return { type, s0: s, s1: s + L, height: h, p: { L, Lu } };
    }
    case 'roots': {   // schwarz: langer, dichter Wurzelteppich mit dickeren Wurzeln
      const dh = diff === 'schwarz', L = dh ? 14 + rnd() * 12 : 8 + rnd() * 7, roots = [];
      for (let x = 0.5; x < L - 0.5; x += (dh ? 0.3 : 0.4) + rnd() * (dh ? 0.6 : 0.9)) {
        const a = (rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 40) * DEG;
        roots.push({ x, t: Math.tan(a), c: Math.cos(a), h: (dh ? 0.07 : 0.05) + rnd() * (dh ? 0.08 : 0.07), hw: (dh ? 0.08 : 0.07) + rnd() * 0.04 });
      }
      return { type, s0: s, s1: s + L, height: Math.max(...roots.map((r) => r.h)), p: { roots } };
    }
    case 'rocks': {   // Steinfeld: rund und überrollbar, keine Wand; rot und schwarz mit großen Brocken (Fels)
      const big = diff !== 'blau', L = big ? 10 + rnd() * 8 : 6 + rnd() * 6, rocks = [];
      for (let k = 0; k < L * 0.8; k++) rocks.push({ x: 0.5 + rnd() * (L - 1), u: (rnd() * 2 - 1) * w * 0.45, r: 0.3 + rnd() * 0.25, h: 0.08 + rnd() * 0.1 });
      if (big) for (let k = 0; k < L * 0.35; k++) rocks.push({ x: 1 + rnd() * (L - 2), u: (rnd() * 2 - 1) * w * 0.5, r: 0.55 + rnd() * 0.35, h: diff === 'schwarz' ? 0.16 + rnd() * 0.14 : 0.12 + rnd() * 0.1 });
      return { type, s0: s, s1: s + L, height: Math.max(...rocks.map((r) => r.h)), p: { rocks } };
    }
    case 'slab': {
      const L = 10 + rnd() * 10, ledges = [];
      for (let x = 3 + rnd() * 2; x < L - 1; x += 3 + rnd() * 3) ledges.push({ x, e: 0.15 + rnd() * 0.15 });
      return { type, s0: s, s1: s + L, height: Math.max(...ledges.map((l) => l.e)), p: { ledges } };
    }
  }
  return null;
}

/** Hochpfad eines Abschnitts (ausgelegt und gemerkt), sonst null. Die Gabelung (branch.js) richtet sich nach seinem Ende. */
export function skyFeature(line, zone) {
  const zp = line.zp?.[zone.i], sky = zp?.sky;
  if (!sky) return null;
  if (zp.skyF === undefined) {
    const f = designSky(line, sky.w0 + 25, zone, mulberry32(line.seed * 3571 + zone.i * 7 + 1));
    zp.skyF = f && f.s1 < zone.s1 - 15 && f.s1 < sky.w1 ? f : null;
  }
  return zp.skyF;
}

/** Setzt die Hindernisse eines Abschnitts (deterministisch aus Startwert und Abschnittsnummer). */
export function placeFeatures(line, zone, block = []) {
  const rnd = mulberry32(line.seed * 6151 + zone.i * 92821 + 3);
  const out = [];
  let cur = zone.s0 + 15 + rnd() * 8, tries = 0, rh = 0, want = null, stick = 0;
  // Hochpfad zuerst (die Linie läuft dort gerade, line.js); passt er nicht, bleibt der Abschnitt wie sonst
  const f0 = !zone.branch && skyFeature(line, zone);
  if (f0) {
    const hit = (g) => block.some(([a, b]) => g.s1 + 4 > a && g.s0 - 4 < b);
    let f = { ...f0 };
    // liegt eine Gabel darauf (Wald), weiter hinten im geraden Stück versuchen
    for (let d = 45, sky = line.zp[zone.i].sky; hit(f) && d < 200; d += 20) {
      const g = designSky(line, sky.w0 + d, zone, mulberry32(line.seed * 3571 + zone.i * 7 + 1));
      if (!g || g.s1 >= zone.s1 - 15 || g.s1 >= sky.w1) break;
      f = g;
    }
    if (!hit(f)) {
      const bw = 1.2;
      f.bypass = { side: rnd() < 0.5 ? -1 : 1, offset: f.p.wd / 2 + 1.8 + bw / 2, width: bw, s0: f.s0 - 4, s1: f.s1 + 4 };
      f.surface = 'holz';
      out.push(f);
      cur = f.s1 + 10 + rnd() * 15;
    }
  }
  // Rotfels: ein Double, das hier nicht passt, wird ein paar Meter weiter noch einmal versucht (Lücken über Schlucht und Fluss)
  const miss = (type) => { want = type === 'double' && zone.biome === 'rotfels' && zone.kind !== 'mega' && stick++ < 10 ? 'double' : null; if (!want) stick = 0; cur += 3; };
  while (cur < zone.s1 - 25 && tries < 200) {
    tries++;
    let type = rh > 0 ? 'roller' : want || pickType(zone.kind, zone.diff, rnd, zone.biome);
    want = null;
    if (zone.branch && zone.kind === 'sprung') type = 'table';   // Sprunglinie eines Zweigs: nur große Tables
    if (!type) break;
    const f = buildFeature(type, cur, line, zone, rnd);
    if (!f || f.s0 < zone.s0 + 15) { miss(type); continue; }
    // Sprünge und Drops brauchen Anlauf im eigenen Abschnitt (der vorige kann langsamer sein, etwa Kehren)
    if (f.sLip !== undefined && f.sLip < zone.s0 + (zone.kind === 'mega' ? 70 : 45)) { cur += 3; continue; }   // Mega: Anlauf auf rund 50 km/h
    if (f.s1 > zone.s1 - 15) break;
    if (block.some(([a, b]) => f.s1 > a && f.s0 < b)) { cur += 3; continue; }   // Gabel oder Zusammenführung
    // hohe Sprünge (ab 1,2 m) brauchen 25 m Anlauf nach dem vorigen Hindernis, sonst kommt man nicht auf Tempo
    if (f.p?.T !== undefined && f.height >= 1.2 && out.length && f.s0 - out[out.length - 1].s1 < (f.vDesign < 8 && zone.gapBig ? zone.gapBig : 25)) { cur += 3; continue; }
    // lange Flüge (Mega-Linien): unter der Flugbahn zieht der Trail höchstens rund 1 m seitlich weg
    const fl = f.sLip !== undefined && !LEDGE.has(type) ? f.s1 - f.sLip : 0, lim = STRAIGHT[type] && (fl > 14 ? Math.min(STRAIGHT[type], 2 / (fl * fl)) : STRAIGHT[type]);
    if (lim) {
      let ok = true;
      // Kanten: gerade nur um Kante und Landung (An- und Auslauf sind lang und dürfen kurven)
      const e = f.sLip ?? f.sTop, a0 = LEDGE.has(type) ? e - 12 : f.s0 - 8, a1 = LEDGE.has(type) ? Math.min(f.s1 + 2, e + 25) : f.s1 + 2;
      for (let s = Math.floor(a0); s <= a1 && ok; s++) if (Math.abs(line.K[s]) > lim) ok = false;
      if (!ok) { miss(type); continue; }
    }
    // nach einer engen Kurve muss der Anlauf fürs Auslegungstempo reichen
    if (!runInOk(line, f)) { miss(type); continue; }
    const w = line.widthAt(f.sLip ?? f.s0);
    const hard = (type === 'drop' && f.height > 0.5) || type === 'double' || type === 'stepdown' || (type === 'table' && f.height > 2.6)
      || (type === 'step' && f.height > 0.3) || (type === 'deck' && f.height > 1.0);
    const bw = 1.2;
    f.bypass = hard ? { side: rnd() < 0.5 ? -1 : 1, offset: w / 2 + 1.8 + bw / 2, width: bw, s0: f.s0 - 4, s1: f.s1 + 4 } : null;
    // Rotfels (Noah, 10.12.): Doubles springen über eine Schlucht (immer auf Mega-Linien) oder einen Fluss,
    // die Umfahrung wird zur Brücke; eigener Zufall, damit die Reihenfolge der übrigen Ziehungen gleich bleibt
    if (type === 'double' && zone.biome === 'rotfels' && f.bypass && f.p.T >= 3.2) {
      const hz = mulberry32(line.seed * 5003 + Math.round(f.sLip * 10) + 17)(), chasm = zone.kind === 'mega' || hz < 0.35;
      f.gap = { chasm, depth: chasm ? 9 + hz * 6 : 2.4, half: chasm ? 20 : 22, fade: 10 };
      f.bypass.width = 2; f.bypass.offset = w / 2 + 2.2 + 1; f.bypass.s0 = f.s0 - 12;   // früher einfädeln
      f.gap.b0 = w / 2 + 0.6; f.gap.b1 = f.bypass.offset + 1.8;
      if (!chasm) { f.gap.half = f.gap.b1 + 2.5; f.gap.fade = 2; }   // weiter draußen gräbt river.js das Flussbett
    }
    f.surface = { roots: 'wurzel', slab: 'fels', deck: 'holz' }[type] || 'erde';
    out.push(f); stick = 0;
    // Wellen kommen in Gruppen von vier bis sechs dicht hintereinander (zum Pumpen), dann Pause
    if (type === 'roller') {
      if (rh > 0) rh--; else rh = 3 + Math.floor(rnd() * 3);
      cur = rh > 0 ? f.s1 + 1 + rnd() * 2 : f.s1 + 10 + rnd() * 15;
      continue;
    }
    cur = f.s1 + 10 + rnd() * (zone.kind === 'sprung' ? 4 : 15);
  }
  return out;
}

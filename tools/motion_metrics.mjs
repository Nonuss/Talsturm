// Messstand Bewegung (10.12.2026, Noah: Bewegungen wirken abgehackt): ein Tastaturfahrer wie ein Mensch
// (A und D nur ganz oder gar nicht, mit Reaktionszeit und Mindestdruckdauer), durch Lenkrampe und Lenkhilfe
// wie im Spiel. Misst, wie ruckig Gierrate, Schräglage und Bahnkrümmung sich ändern.
// Aufruf: node tools/motion_metrics.mjs [seeds=6] [m=1200]
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics, BRAKE_KEYS } from '../src/bike/physics.js';
import { GameLoop, STEP } from '../src/game/loop.js';
import { SteerRamp } from '../src/game/input.js';
import { steerAssist } from '../src/game/assist.js';
import { steerPath } from '../src/trail/branch.js';

const SEEDS = Number(process.argv[2]) || 6, LEN = Number(process.argv[3]) || 1200, STICK = !!process.env.STICK;   // STICK=1: stufenlos wie ein Stick
const CRUISE = { flow: 9, sprung: 10, wald: 4.6, drop: 7, holz: 6, kehren: 4.5, platten: 6.5, alm: 10, mega: 11 };
const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))] || 0; };
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / Math.max(1, a.length));

export function ride(seed, len = LEN) {
  const line = new TrailLine(seed), T = makeTerrain(line), P = new BikePhysics(T), loop = new GameLoop(P, line, T);
  line.ensure(len + 100);
  loop.place(5);
  const ramp = new SteerRamp();
  let key = 0, hold = 0, react = 0, want = 0, t = 0, crashes = 0;
  loop.onEvent = (e) => { if (e.type === 'crash') crashes++; };
  const S = { yawAcc: [], leanRate: [], dKap: [], flick: 0, gTrans: 0, keyPress: 0, n: 0 };
  let pY = null, pL = null, pK = null, pG = null, pKey = 0;
  while (loop.s < len && t < len / 2) {
    const { path, ps: s } = steerPath(line, loop.path, loop.ps, false), v = P.speed;
    const a = path.at(s + 2 + v * 0.4);
    let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    const need = e * 4 - P.yawRate * 0.35;
    // Mensch: sieht den Bedarf mit 0,12 s Verzögerung, drückt ab 0,35, lässt unter 0,12 los, hält mindestens 0,1 s
    react += STEP; if (react >= 0.12) { want = need; react = 0; }
    hold += STEP;
    const nk = Math.abs(want) > 0.35 ? Math.sign(want) : Math.abs(want) < 0.12 ? 0 : key;
    if (nk !== key && hold >= 0.1) { key = nk; hold = 0; }
    if (key !== pKey && key !== 0) S.keyPress++;
    pKey = key;
    const inp = { steer: STICK ? Math.max(-1, Math.min(1, need)) : ramp.shape(key, STEP, P.grounded || P.airTime < 0.12), weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
    steerAssist(inp, P, loop.path, loop.ps);   // wie im Spiel: Haltedauer, Lenkhilfe, dann weich
    inp.steer = ramp.smooth(inp.steer, STEP, P.grounded || P.airTime < 0.12);
    const vT = CRUISE[path.zoneAt(s).kind] ?? 7;
    inp.pedal = v < vT - 0.7 ? 1 : 0;
    if (v > vT + 0.8) { inp.brakeF = BRAKE_KEYS.both[0]; inp.brakeR = BRAKE_KEYS.both[1]; }
    loop.tick(inp);
    t += STEP;
    if (P.crashed > 0) { pY = pL = pK = null; continue; }
    const g = P.grounded, kap = g && v > 2 ? P.yawRate / v : null;
    if (pG !== null && g !== pG) S.gTrans++;
    if (g && pG && pY !== null) {
      const ya = (P.yawRate - pY) / STEP;
      S.yawAcc.push(ya);
      if (Math.abs(ya) > 15) S.flick++;
      S.leanRate.push((P.lean - pL) / STEP);
      if (kap !== null && pK !== null && v > 2) S.dKap.push((kap - pK) / (v * STEP));
      S.n++;
    }
    pY = P.yawRate; pL = P.lean; pK = kap; pG = g;
  }
  const km = loop.s / 1000;
  return {
    seed, km, crashes,
    yawAccRms: rms(S.yawAcc), yawAcc99: q(S.yawAcc.map(Math.abs), 0.99), flickPerS: S.flick / (S.n * STEP),
    leanRateRms: rms(S.leanRate), leanRate99: q(S.leanRate.map(Math.abs), 0.99),
    dKapRms: rms(S.dKap), dKap99: q(S.dKap.map(Math.abs), 0.99),
    gTransPerKm: S.gTrans / km, pressPerKm: S.keyPress / km, t,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rs = [];
  for (let seed = 1; seed <= SEEDS; seed++) rs.push(ride(seed));
  const avg = (k) => rs.reduce((s, r) => s + r[k], 0) / rs.length;
  console.log('Seed  Gierbeschl. rms/99%   Sprünge>15/s   Schräglage °/s rms/99%   dKrümmung rms/99%   Boden-Wechsel/km  Stürze');
  for (const r of rs) console.log(`${String(r.seed).padStart(4)}  ${r.yawAccRms.toFixed(2).padStart(6)} / ${r.yawAcc99.toFixed(1).padStart(5)}   ${r.flickPerS.toFixed(2).padStart(6)}        ${(r.leanRateRms * 57.3).toFixed(0).padStart(5)} / ${(r.leanRate99 * 57.3).toFixed(0).padStart(4)}           ${r.dKapRms.toFixed(4)} / ${r.dKap99.toFixed(3)}      ${r.gTransPerKm.toFixed(0).padStart(5)}          ${r.crashes}`);
  console.log(`Mittel ${avg('yawAccRms').toFixed(2)} / ${avg('yawAcc99').toFixed(1)}   ${avg('flickPerS').toFixed(2)}   ${(avg('leanRateRms') * 57.3).toFixed(0)} / ${(avg('leanRate99') * 57.3).toFixed(0)}   ${avg('dKapRms').toFixed(4)} / ${avg('dKap99').toFixed(3)}   ${avg('gTransPerKm').toFixed(0)}   Stürze ${rs.reduce((s, r) => s + r.crashes, 0)}`);
}

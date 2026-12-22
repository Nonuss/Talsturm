// Bikepark-Bot: fährt jeden Scirotrail-Trail einmal vorsichtig von oben bis zum nächsten Platz (echte Physik in Node).
// Aufruf: node tools/park_bot.mjs. Rückgabewert 1, wenn ein Trail nicht durchfahrbar ist.
import { makeLine } from '../src/trail/make.js';
import { bypassAt, vEq } from '../src/trail/features.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics, BRAKE_KEYS } from '../src/bike/physics.js';
import { bikeById } from '../src/bike/bikes.js';
import { GameLoop, STEP } from '../src/game/loop.js';
import { isMainThread, serve, runAll } from './pool.mjs';

const CRUISE = { flow: 8, sprung: 9, wald: 4.6, drop: 6, holz: 6, kehren: 4.5, platten: 6, alm: 9, mega: 10 };
const line = makeLine({ park: 'scirotrail' }), T = makeTerrain(line);
function ride(i) {
  const tr = line.trails[i];
  const P = new BikePhysics(T), loop = new GameLoop(P, line, T);
  if (process.env.RAD) P.setBike(bikeById(process.env.RAD).st);   // Rad aus dem Shop (bikes.js)
  const end = tr.stripB ?? tr.X.length - 1;
  tr.ensure?.(end);
  loop.place(Math.max(5, (tr.stripA ?? 0) + 2), false, false, tr);
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  let t = 0, crashes = 0, slow = 0, off = 0, vmax = 0; const why = [];
  loop.onEvent = (e) => { if (e.type === 'crash') { crashes++; why.push(`${Math.round(loop.ps)} m ${e.why}`); } };
  while (t < 1200) {
    const path = tr, s = loop.path === tr ? loop.ps : tr.nearest(P.pos.x, P.pos.z).s;
    if (s >= end - 2) break;
    const v = P.speed, zone = path.zoneAt(s), sT = s + 2 + v * 0.4, a = path.at(sT);
    const b = bypassAt(path, sT), u = b ? b.items[0].center : 0;
    const tx = a.x + Math.cos(a.heading) * u, tz = a.z + Math.sin(a.heading) * u;
    let e = Math.atan2(tx - P.pos.x, -(tz - P.pos.z)) - P.heading; e = Math.atan2(Math.sin(e), Math.cos(e));
    inp.steer = Math.max(-1, Math.min(1, e * 4 - P.yawRate * 0.35));
    let vT = CRUISE[zone.kind] ?? 7;
    const lip = path.features.find((f) => f.vDesign && f.s0 > s - 1 && f.s0 < s + 40 && !f.bypass);
    if (lip) vT = Math.min(vT, lip.vDesign);
    inp.pedal = v < vT - 0.7 ? 1 : 0;
    const br = v > vT + 0.8; inp.brakeF = br ? BRAKE_KEYS.both[0] : 0; inp.brakeR = br ? BRAKE_KEYS.both[1] : 0;
    if (process.env.TR && tr.id === process.env.TR && s > 470 && s < 535 && Math.round(t / STEP) % 12 === 0) { const n = tr.nearest(P.pos.x, P.pos.z); console.log(`s ${s.toFixed(1)} u ${n.u.toFixed(2)} ziel ${u.toFixed(2)} v ${v.toFixed(1)} Boden ${P.grounded} ${P.crashed > 0 ? "STURZ" : ""}`); }
    loop.tick(inp); t += STEP; vmax = Math.max(vmax, P.speed);
    if (loop.path !== tr) off += STEP;
    slow = P.speed < 0.3 && P.crashed <= 0 ? slow + STEP : 0;
    if (slow > 8) { why.push(`steckt bei ${Math.round(s)} m`); break; }
  }
  const s = tr.nearest(P.pos.x, P.pos.z).s, done = s >= end - 3;
  const ok = done && crashes === 0;
  return { ok, text: `${ok ? 'ok  ' : 'FEHL'} ${tr.name.padEnd(18)} ${tr.diff.padEnd(8)} ${Math.round(end - (tr.stripA ?? 0))} m in ${t.toFixed(0)} s, bis ${Math.round(vmax * 3.6)} km/h, Stürze ${crashes}, fremder Weg ${off.toFixed(1)} s${why.length ? '  ' + why.join('; ') : ''}` };
}
// jeder Trail auf einem eigenen Kern (tools/pool.mjs)
if (!isMainThread) serve(ride);
else {
  const R = await runAll(new URL(import.meta.url), line.trails.map((t, i) => i));
  for (const r of R) console.log(r.text);
  process.exit(R.every((r) => r.ok) ? 0 : 1);
}

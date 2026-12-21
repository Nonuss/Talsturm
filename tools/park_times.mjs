// Medaillen der Zeitrennen im Scirotrail: schneller Autopilot fährt jeden Trail, Gold 1,03-fach, Silber 1,10, Bronze 1,20.
// Aufruf: node tools/park_times.mjs (schreibt src/trail/park/medals.js)
import { writeFileSync } from 'node:fs';
import { makeLine } from '../src/trail/make.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics } from '../src/bike/physics.js';
import { GameLoop, STEP } from '../src/game/loop.js';
import { autopilot } from '../src/game/autopilot.js';
import { ParkRaces } from '../src/game/parkraces.js';
import { isMainThread, serve, runAll } from './pool.mjs';

const line = makeLine({ park: 'scirotrail' }), T = makeTerrain(line);
function ride(i) {
  const tr = line.trails[i], P = new BikePhysics(T), loop = new GameLoop(P, line, T), races = new ParkRaces(line, null), plan = races.list[i].plan;
  tr.ensure(tr.end);
  loop.place(plan.start - 10, false, false, tr);
  let crashes = 0, res = null, t = 0;
  loop.onEvent = (e) => { if (e.type === 'crash') crashes++; };
  races.on = (a, c, d) => { if (a === 'ziel') res = d; };
  const inp = {};
  while (!res && t < 900) { autopilot(inp, P, line, loop.s, { path: tr, ps: loop.path === tr ? loop.ps : tr.nearest(P.pos.x, P.pos.z).s }); loop.tick(inp); races.tick(STEP, loop.path, loop.ps); t += STEP; }
  return { id: tr.id, t: res ? res.t : null, crashes, s: Math.round(loop.ps), end: plan.finish };
}
if (!isMainThread) serve(ride);
else {
  const R = await runAll(new URL(import.meta.url), line.trails.map((t, i) => i));
  for (const r of R) console.log(r.id.padEnd(14), r.t ? r.t.toFixed(2) : `kein Ziel, bei ${r.s} von ${r.end}`, 'Stürze', r.crashes);
  if (R.some((r) => !r.t)) process.exit(1);
  const f = (v) => +v.toFixed(2);
  writeFileSync(new URL('../src/trail/park/medals.js', import.meta.url), `// Medaillenzeiten der Zeitrennen in Sekunden, erzeugt mit tools/park_times.mjs aus der Zeit des schnellen Autopiloten.\nexport const PARK_MEDALS = {\n${R.map((r) => `  ${r.id}: { gold: ${f(r.t * 1.03)}, silber: ${f(r.t * 1.1)}, bronze: ${f(r.t * 1.2)} },`).join('\n')}\n};\n`);
}

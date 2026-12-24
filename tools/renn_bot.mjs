// Rennfahrer (v31): misst mit der echten Physik, welche Zeiten möglich sind. Tritt immer, bremst nur so spät wie nötig vor
// Kurven (Tempo aus Krümmung und Querhaftung) und vor Sprüngen (Auslegungstempo mal Faktor).
// Jede Strecke wird mit mehreren Fahrstilen gefahren, die beste sturzfreie Zeit zählt. Daraus die Medaillen: Gold 1,02-fach,
// Silber 1,10, Bronze 1,22. Gefahren wird mit dem Startrad; bessere Räder und Pumpen bringen noch etwas.
// GEISTER=1 legt die beste Fahrt jeder Strecke als Aufnahme nach public/ghosts/ (Gegner im Rennen, src/game/ghost.js).
// Aufruf: node tools/renn_bot.mjs [strecke ...]; MEDAILLEN=1 schreibt src/trail/medals.js (rund 3 Minuten)
import { mkdirSync, writeFileSync } from 'node:fs';
import { makeLine, COURSES } from '../src/trail/make.js';
import { approachSpeed, vEq } from '../src/trail/features.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics, BRAKE_KEYS } from '../src/bike/physics.js';
import { bikeById } from '../src/bike/bikes.js';
import { GameLoop, STEP } from '../src/game/loop.js';
import { ParkRaces } from '../src/game/parkraces.js';
import { isMainThread, serve, runAll } from './pool.mjs';
import { GhostRec } from '../src/game/ghost.js';

const G = 9.81, JUMPS = new Set(['table', 'double', 'stepdown', 'drop', 'step', 'sky']);
const welt = {};
function bau(park) { const line = makeLine(park ? { park: 'scirotrail' } : { course: 'grathang' }); return { line, T: makeTerrain(line) }; }

/** quer: erlaubte Querbeschleunigung in g, sprung: Faktor aufs Anlauftempo, brems: Verzögerung in m/s² */
export function fahr(strecke, { quer, sprung, brems, rad, geist }) {
  const park = strecke !== 'grathang', { line, T } = (welt[park] ??= bau(park)), P = new BikePhysics(T), loop = new GameLoop(P, line, T);
  if (rad) P.setBike(bikeById(rad).st);
  const tr = park ? line.trails.find((t) => t.id === strecke) : line;
  let races = null, plan = COURSES.grathang, res = null, t = 0, crashes = 0;
  const orte = [], rec = new GhostRec();
  if (park) { tr.ensure(tr.end); races = new ParkRaces(line, null); plan = races.list.find((q) => q.trail === tr).plan; races.on = (a, c, d) => { if (a === 'ziel') res = d.t; }; loop.place(plan.start - 10, false, false, tr); }
  else { line.ensure(plan.finish + 100); loop.place(plan.start); }
  // Krümmung je Meter einmal
  const N = Math.ceil(plan.finish) + 60, K = new Float32Array(N);
  for (let s = 0; s < N; s++) { const a = tr.at(Math.max(0, s - 1.5)), b = tr.at(s + 1.5); K[s] = Math.abs(Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading))) / 3; }
  loop.onEvent = (e) => { if (e.type === 'crash') { crashes++; orte.push(`${Math.round(loop.path === tr ? loop.ps : loop.s)}:${e.why}`); } };
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
  while (res === null && t < 600) {
    const s = loop.path === tr ? loop.ps : tr.nearest(P.pos.x, P.pos.z).s, v = P.speed;
    const a = tr.at(s + 1.8 + v * 0.36);
    let e = Math.atan2(a.x - P.pos.x, -(a.z - P.pos.z)) - P.heading; e = Math.atan2(Math.sin(e), Math.cos(e));
    inp.steer = Math.max(-1, Math.min(1, e * 4 - P.yawRate * 0.35));
    let vT = 30;
    for (let d = 0; d < 45; d++) { const k = K[Math.min(N - 1, Math.max(0, Math.round(s) + d))]; if (k > 0.004) vT = Math.min(vT, Math.sqrt(quer * G / k + 2 * brems * Math.max(0, d - 1.5))); }
    let free = false;
    for (const f of tr.features) {
      if (f.sLip === undefined || !JUMPS.has(f.type) || f.sLip < s - 0.5 || f.sLip > s + 60) continue;
      const va = (f.vDesign ? approachSpeed(tr, f) : vEq(tr.gradeAt(f.sLip))) * sprung, d = f.sLip - s;
      vT = Math.min(vT, Math.sqrt(va * va + 2 * brems * Math.max(0, d - 6)));
      if (d < 2) free = true;
    }
    inp.pedal = !free && v < vT ? 1 : 0;
    const br = free ? 0 : Math.max(0, Math.min(1, (v - vT) / 0.8));
    inp.brakeF = br * BRAKE_KEYS.both[0]; inp.brakeR = br * BRAKE_KEYS.both[1];
    inp.weight = !P.grounded && P.airTime > 0.08 && P.crashed <= 0 ? Math.max(-1, Math.min(1, (P.pitch - P.landingSlope()) * 3)) : 0;
    loop.tick(inp); t += STEP;
    if (races) races.tick(STEP, loop.path, loop.ps); else if (loop.s >= plan.finish) res = t;
    if (geist) { const u = races ? races.running?.t : t; if (u !== undefined) rec.tick(u, P, loop.path === tr ? loop.ps : loop.s); }
  }
  return { strecke, quer, sprung, brems, t: res, crashes, orte: orte.slice(0, 6), geist: geist && res ? rec.ende(res) : null };
}

if (!isMainThread) serve(([s, o]) => fahr(s, o));
else {
  const alle = ['grathang', 'wiesenflow1', 'kuhweide', 'grosselinie', 'freeride', 'wiesenflow2', 'sprunglinie', 'wurzelwerk1', 'downhill1', 'wurzelwerk2', 'downhill2'];
  const S = process.argv.slice(2).length ? process.argv.slice(2) : alle, st = JSON.parse(process.env.STILE || '[[0.5,1,4],[0.5,1.1,6],[0.7,1.1,5],[0.7,1.1,6],[1.1,1.2,6],[1.5,1.3,7],[3.5,1.4,9]]');
  const R = await runAll(new URL(import.meta.url), S.flatMap((s) => st.map(([quer, sprung, brems]) => [s, { quer, sprung, brems, rad: process.env.RAD }])));
  const beste = {}, stil = {};
  for (const s of S) {
    const L = R.filter((r) => r.strecke === s), b = L.filter((r) => r.t && !r.crashes).sort((x, y) => x.t - y.t)[0];
    console.log(s.padEnd(12), b ? `beste ${b.t.toFixed(2)} (${b.quer}/${b.sprung}/${b.brems}, ohne Sturz)` : 'kein sturzfreier Lauf', '|', L.map((r) => `${r.quer}/${r.sprung}/${r.brems}: ${r.t ? r.t.toFixed(1) : '-'} x${r.crashes}`).join('  '));
    if (b) { beste[s] = b.t; stil[s] = b; }
    if (process.env.DBG) for (const r of L) console.log('   ', r.orte.join(' | '));
  }
  if (process.env.MEDAILLEN) {
    if (alle.some((s) => !beste[s])) { console.log('Medaillen nicht geschrieben: es fehlt ein sturzfreier Lauf.'); process.exit(1); }
    const f = (v) => v.toFixed(2);
    writeFileSync(new URL('../src/trail/medals.js', import.meta.url), `// Medaillenzeiten aller Rennen in Sekunden, erzeugt mit MEDAILLEN=1 node tools/renn_bot.mjs:\n// beste sturzfreie Zeit des Rennfahrers (bot) mal 1,02, 1,10 und 1,22.\nexport const MEDALS = {\n${alle.map((s) => `  ${s}: { bot: ${f(beste[s])}, gold: ${f(beste[s] * 1.02)}, silber: ${f(beste[s] * 1.1)}, bronze: ${f(beste[s] * 1.22)} },`).join('\n')}\n};\n`);
  }
  if (process.env.GEISTER) {
    mkdirSync(new URL('../public/ghosts/', import.meta.url), { recursive: true });
    const L = await runAll(new URL(import.meta.url), Object.values(stil).map(({ strecke, quer, sprung, brems }) => [strecke, { quer, sprung, brems, geist: true }]));
    for (const r of L) writeFileSync(new URL(`../public/ghosts/${r.strecke}.json`, import.meta.url), JSON.stringify(r.geist));
    console.log('Geister:', L.map((r) => `${r.strecke} ${r.t.toFixed(2)}`).join(', '));
  }
}

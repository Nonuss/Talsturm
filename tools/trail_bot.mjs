// Trail-Bot (Phase A, Task 9): fährt mit der echten Physik in Node über den endlosen Trail und prüft die Hindernisse.
// Stile: vorsichtig (alle Umfahrungen, Kehren langsam, sonst höchstens Auslegungstempo, an Gabeln die Hauptlinie)
//        hart (keine Umfahrung, ab 25 m vor Sprung oder Drop weder Bremse noch Treten, an Gabeln die Sprunglinie).
// Aufruf: node tools/trail_bot.mjs [seeds=20] [km=3]. Rückgabewert 1, wenn eine Prüfung fehlschlägt.
import { TrailLine } from '../src/trail/line.js';
import { makeLine, COURSES } from '../src/trail/make.js';
import { KINDS } from '../src/trail/zones.js';
import { approachSpeed, bypassAt, vEq } from '../src/trail/features.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { BikePhysics, BRAKE_KEYS } from '../src/bike/physics.js';
import { bikeById } from '../src/bike/bikes.js';
import { GameLoop, STEP } from '../src/game/loop.js';
import { steerPath } from '../src/trail/branch.js';
import { isMainThread, serve, runAll } from './pool.mjs';

const TRACE = process.env.TRACE ? process.env.TRACE.split(',').map((x, i) => (i < 2 ? Number(x) : x)) : null;
const SEEDS = Number(process.argv[2]) || 20, KM = Number(process.argv[3]) || 3;
const JUMPS = new Set(['table', 'double', 'stepdown', 'drop', 'step', 'sky']);
const LA0 = Number(process.env.LA0 ?? 2), LA1 = Number(process.env.LA1 ?? 0.4), GAIN = Number(process.env.GAIN ?? 4), DAMP = Number(process.env.DAMP ?? 0.35);
const AIR_K = Number(process.env.AIR_K ?? 3);   // Gewicht je Radiant Nickfehler in der Luft (harter Stil)
const CRUISE = { flow: 9, sprung: 10, wald: 4.6, drop: 7, holz: 6, kehren: 4.5, platten: 6.5, alm: 10, mega: 11, grat: 9, schneise: 10, forstweg: 9, ziel: 10 };
// COURSE=grathang: feste Rennstrecke einmal je Stil bis zur Ziellinie, mit Tabelle je Sprung und Zielzeit
const COURSE = process.env.COURSE ? COURSES[process.env.COURSE] : null;

/** Nächstes Hindernis mit Absprungkante voraus (innerhalb von dist m). */
function nextLip(line, s, dist) {
  for (const f of line.features) if (f.sLip !== undefined && f.sLip > s - 0.5 && f.sLip < s + dist) return f;
  return null;
}

function ride(seed, style) {
  const line = COURSE ? makeLine({ course: COURSE.id }) : new TrailLine(seed), T = makeTerrain(line), P = new BikePhysics(T), loop = new GameLoop(P, line, T);
  if (process.env.RAD) P.setBike(bikeById(process.env.RAD).st);   // Rad aus dem Shop (bikes.js)
  const end = COURSE ? COURSE.finish : KM * 1000;
  line.ensure(end + 100);
  const r = { seed, style, forks: 0, forksJ: 0, onJ: 0, onF: 0, onBranch: 0, branchFlights: 0, branchClean: 0, crashes: 0, why: [], flights: 0, clean: 0, inWin: 0, rolled: 0, lips: 0, lipOk: 0, stuck: false, bad: [], byType: {}, jumps: [], time: null };
  let flight = null, lipSeen = new Set(), slowT = 0, t = 0, lastCrash = -99, loopN = 0, anchor = -99;
  loop.onEvent = (e) => {
    if (e.type === 'crash') { if (Math.abs(loop.s - anchor) < 30) loopN++; else { loopN = 0; anchor = loop.s; } lastCrash = loop.s; r.crashes++; const LP = loop.path, nf = LP.features.find((f) => loop.ps >= f.s0 - 3 && loop.ps <= f.s1 + 3);
      r.why.push(`${Math.round(loop.s)} m ${LP !== line ? '(Sprunglinie) ' : ''}${e.why || '(ohne Grund)'}${nf ? ` [${nf.type} ${nf.height.toFixed(2)} m, ${LP.zoneAt(nf.s0).kind}]` : ''}`); if (!e.why) r.bad.push('Sturz ohne Grund'); flight = null; }
    if (e.type === 'land' && flight && flight.off) {
      // Fenster gilt für den Schwerpunkt (Wurfbahn eines Punkts); im Fenster, wenn ein Rad hineinreicht (halber Radstand)
      // erste Bodenberührung nach dem Abheben zählt, nicht ein kurzer Hüpfer danach
      const s = flight.touch ?? flight.path.nearest(P.pos.x, P.pos.z).s, f = flight.f, HALF_WB = 0.62;
      if (s > f.sLand1 + 15) { flight = null; return; }   // gehört nicht mehr zu diesem Sprung
      // schon auf der Rampe kurz abgehoben und gleich hinter der Kante auf dem Tisch: wie hinuntergerollt, kein Flug
      if (f.type === 'table' && s < Math.min(f.sLip + 1.5, f.sLand0 - 0.62) && e.airTime < 0.3) { r.rolled++; flight = null; return; }
      r.flights++;
      r.jumps.push({ f, v: flight.v, air: e.airTime, clean: e.clean, s });
      if (process.env.DBG) console.log(`  Landung ${f.type} ${f.sLip.toFixed(1)}: Schwerpunkt bei ${s.toFixed(2)}, Fenster ${f.sLand0.toFixed(2)} bis ${f.sLand1.toFixed(2)}, Luft ${e.airTime.toFixed(2)} s, Nicken ${e.dPitch.toFixed(0)}°, Aufprall ${e.impact.toFixed(1)}, ${e.clean ? 'sauber' : 'unsauber'}`);
      if (e.clean) r.clean++;
      if (flight.path !== line) { r.branchFlights++; if (e.clean) r.branchClean++; }
      const bt = (r.byType[f.type] ??= { flights: 0, clean: 0 });   // je Sprungart, damit eine Art nicht im Mittel verschwindet
      bt.flights++; if (e.clean) bt.clean++;
      if (s >= f.sLand0 - HALF_WB && s <= f.sLand1 + HALF_WB) r.inWin++;
      else r.bad.push(`${f.type} bei ${Math.round(f.sLip)} m: Aufsetzen bei ${s.toFixed(1)} statt ${f.sLand0.toFixed(1)} bis ${f.sLand1.toFixed(1)}`);
      flight = null;
    }
  };
  // Kanten, vor denen das Rad (Start, Neustart) im 25-m-Fenster stand: dort darf es antreten, sie zählen nicht
  const fresh = new Set();
  const markFresh = () => { for (const f of loop.path.features) if (f.sLip !== undefined && f.sLip > loop.ps && f.sLip - loop.ps < 25) { fresh.add(f); lipSeen.add(f); } };
  const place0 = loop.place.bind(loop);
  loop.place = (...a) => { place0(...a); flight = null; markFresh(); };
  loop.place(COURSE ? COURSE.start : 5);
  const inp = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false };
  const forks = new Set(), seenB = new Set();
  while (loop.s < end && t < end / 1.2) {
    // Weg: an Gabeln fährt der harte Stil die Sprunglinie, der vorsichtige den anderen Weg
    const { path, ps: s } = steerPath(line, loop.path, loop.ps, style === 'hart'), v = P.speed, zone = path.zoneAt(s);
    for (const b of line.branches || []) if (b.sFork < end - 30 && loop.s > b.sFork) forks.add(b);   // Gabel kurz vor Schluss zählt nicht
    if (loop.path !== line && loop.path.sFork < end - 30) seenB.add(loop.path);   // wie oben: Gabel kurz vor Schluss zählt nicht
    // Lenken: Zielpunkt voraus auf der Trailmitte (vorsichtig: Mitte der Umfahrung), Vorausschau wächst mit dem Tempo
    const sT = s + LA0 + v * LA1, a = path.at(sT);
    let u = 0;
    if (style === 'vorsichtig') { const b = bypassAt(path, sT); if (b) u = b.items[0].center; }
    const tx = a.x + Math.cos(a.heading) * u, tz = a.z + Math.sin(a.heading) * u;
    let e = Math.atan2(tx - P.pos.x, -(tz - P.pos.z)) - P.heading;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    inp.steer = Math.max(-1, Math.min(1, e * GAIN - P.yawRate * DAMP));
    // Tempo
    // große Tables brauchen wie in echt einen langen Antritt: in der Sprunglinie schon 90 m vorher Schwung holen
    let lip = nextLip(path, s, 40);
    if (!lip && zone.kind === 'sprung') { const far = nextLip(path, s, 90); if (far?.big) lip = far; }
    if (!lip) { const far = nextLip(path, s, 160); if (far?.type === 'sky' && s >= far.s0 - 5) lip = far; }   // Hochpfad: auf dem ganzen Steg
    let vT = CRUISE[zone.kind], free = false;
    if (style === 'hart' && lip && JUMPS.has(lip.type)) {
      // Anlauftempo: so schnell, dass nach dem Hochrollen der Rampe vDesign an der Kante bleibt (wie designJump rechnet)
      const vApp = lip.vDesign ? approachSpeed(path, lip) : vEq(path.gradeAt(s));
      if (lip.sLip - s >= (lip.freeRun ?? (lip.big ? 10 : 25))) vT = vApp;
      else if (fresh.has(lip)) vT = vApp;   // nach Neustart im Fenster: darf antreten
      else free = true;
    } else if (lip && lip.vDesign && !(style === 'vorsichtig' && lip.bypass)) vT = Math.min(vT, lip.vDesign);
    // flache Sprunglinie: der Schwung kommt nur vom Treten, also bis zum Anlauftempo voll treten (wie ein Fahrer)
    const hard = style === 'hart' && lip?.big && vT > vEq(path.gradeAt(s)) + 0.5;
    inp.pedal = !free && v < vT - (hard ? 0 : 0.7) ? 1 : 0;
    const br = !free && v > vT + 0.8;
    inp.brakeF = br ? BRAKE_KEYS.both[0] : 0; inp.brakeR = br ? BRAKE_KEYS.both[1] : 0;
    inp.weight = 0;
    // harter Stil in der Luft: Rad mit Gewicht zur Landefläche drehen, wie es ein Fahrer tut
    if (style === 'hart' && !P.grounded && P.airTime > 0.08 && P.crashed <= 0) inp.weight = Math.max(-1, Math.min(1, (P.pitch - P.landingSlope()) * AIR_K));
    // Anlauf an der Kante messen, Flug einem Hindernis zuordnen
    if (lip && JUMPS.has(lip.type) && !lipSeen.has(lip) && s >= lip.sLip - 0.2 && P.crashed <= 0) {
      lipSeen.add(lip);
      const onMain = style === 'hart' || !lip.bypass;
      if (onMain && lip.vDesign) { r.lips++; if (Math.abs(v - lip.vDesign) <= (COURSE ? 0.15 : 0.25) * lip.vDesign) r.lipOk++; else if (style === 'hart') r.bad.push(`${lip.type} bei ${Math.round(lip.sLip)} m: Anlauf ${v.toFixed(1)} statt ${lip.vDesign.toFixed(1)} m/s`); }
      if (onMain) flight = { f: lip, off: false, v, path };
      if (process.env.DBG && onMain) console.log(`  Kante ${lip.type} ${lip.sLip.toFixed(1)}: v ${v.toFixed(2)} (Auslegung ${lip.vDesign?.toFixed(2)}), Steigung Flugbahn ${(Math.atan2(P.vel.y, Math.hypot(P.vel.x, P.vel.z)) * 57.3).toFixed(1)}°, Rampe oben ${(Math.atan(lip.p.h * lip.p.pw / lip.p.Lr - line.gradeAt(lip.sLip)) * 57.3).toFixed(1)}°, Boden ${P.grounded}`);
    }
    loop.tick(inp);
    t += STEP;
    if (COURSE && r.time === null && loop.s >= end) r.time = t;
    if (TRACE && style === TRACE[2] && (!TRACE[3] || r.seed === +TRACE[3]) && loop.s > TRACE[0] && loop.s < TRACE[1] && Math.round(t / STEP) % 3 === 0) {
      const nn = line.nearest(P.pos.x, P.pos.z);
      console.log(`s ${nn.s.toFixed(2)} u ${nn.u.toFixed(2)} v ${P.speed.toFixed(1)} Nicken ${(P.pitch * 57.3).toFixed(0)} Bezug ${(P.refSlope() * 57.3).toFixed(0)} Räder ${+P.w[0].contact}${+P.w[1].contact} Luft ${P.airTime.toFixed(2)} Lenk ${inp.steer.toFixed(2)} Lage ${(P.lean * 57.3).toFixed(0)} y ${P.pos.y.toFixed(2)} ${P.crashed > 0 ? 'GESTÜRZT ' + P.crashWhy : ''}`);
    }
    // Sturzschleife: dreimal im selben 30-m-Abschnitt, dann 40 m weiter (als Fehler gemeldet)
    if (loopN >= 2 && P.crashed <= 0) { r.bad.push(`Sturzschleife bei ${Math.round(lastCrash)} m`); loop.place(Math.max(lastCrash, anchor) + 40, true); loopN = 0; lastCrash = anchor = -99; flight = null; }
    // Flug zählt nur, wenn das Rad bis 1,5 m nach der Kante abhebt; sonst ist es hinuntergerollt
    const fps = flight ? (flight.path === loop.path ? loop.ps : flight.path.nearest(P.pos.x, P.pos.z).s) : 0;
    if (flight && !flight.off) { if (!P.grounded) flight.off = true; else if (fps > flight.f.sLip + 1.5) { flight = null; r.rolled++; } }
    else if (flight && flight.touch === undefined) {   // erste Berührung nach mindestens 0,08 s Luft (nicht das Hinterrad an der Kante)
      if (!P.grounded) flight.air = (flight.air || 0) + STEP; else if (flight.air >= 0.08) flight.touch = fps; }
    slowT = P.speed < 0.3 && P.crashed <= 0 ? slowT + STEP : 0;
    if (slowT > 8) { r.stuck = true; r.bad.push(`steckt bei ${Math.round(loop.s)} m fest`); break; }
  }
  if (loop.s < end && !r.stuck) r.bad.push(`nur ${Math.round(loop.s)} m in ${Math.round(t)} s`);
  r.zones = line.zones.filter((z) => z.s0 < end).map((z) => ({ kind: z.kind, diff: z.diff }));
  r.forks = forks.size; r.onBranch = seenB.size;
  r.forksJ = [...forks].filter((b) => b.jumps).length;
  r.onJ = [...seenB].filter((b) => b.jumps).length; r.onF = r.onBranch - r.onJ;
  if (process.env.DBG) for (const b of forks) if (b.jumps && !seenB.has(b)) console.log(`  Sprunglinie ausgelassen: Seed ${seed} ${style} Gabel ${Math.round(b.sFork)}`);
  return r;
}

// Fahrten laufen auf mehreren Kernen (tools/pool.mjs), die Auswertung bleibt im Hauptthread
if (!isMainThread) serve(([seed, style]) => ride(seed, style));
else if (COURSE) {
  const fmt = (t) => (t === null ? '-' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
  const res = {}, runs = await runAll(new URL(import.meta.url), [[0, 'vorsichtig'], [0, 'hart']]);
  for (const style of ['vorsichtig', 'hart']) {
    const r = (res[style] = runs[style === 'hart' ? 1 : 0]);
    console.log(`\nStil ${style}: Ziel ${fmt(r.time)}, Stürze ${r.crashes}`);
    for (const w of r.why) console.log(`  Sturz: ${w}`);
    console.log('  Art       Kante   Kante gemessen/Auslegung   Luft     sauber  Fenster');
    for (const j of r.jumps) console.log(`  ${j.f.type.padEnd(9)} ${String(Math.round(j.f.sLip)).padStart(5)}   ${j.v.toFixed(1).padStart(5)} / ${j.f.vDesign.toFixed(1).padEnd(14)}  ${j.air.toFixed(2)} s   ${j.clean ? 'ja    ' : 'NEIN  '}  ${j.s >= j.f.sLand0 - 0.62 && j.s <= j.f.sLand1 + 0.62 ? 'ja' : `NEIN (${j.s.toFixed(1)} statt ${j.f.sLand0.toFixed(1)} bis ${j.f.sLand1.toFixed(1)})`}`);
    for (const b of r.bad) console.log(`  ! ${b}`);
  }
  const V = res.vorsichtig, H = res.hart;
  const checks = [
    ['vorsichtig: 0 Stürze, im Ziel', V.crashes === 0 && V.time !== null],
    ['hart: 0 Stürze, im Ziel', H.crashes === 0 && H.time !== null],
    ['hart: alle Landungen sauber', H.flights > 0 && H.clean === H.flights, `${H.clean} von ${H.flights}`],
    ['hart: Aufsetzen im Landefenster', H.inWin === H.flights, `${H.inWin} von ${H.flights}`],
    ['hart: Anlauf ±15 % der Auslegung', H.lipOk === H.lips, `${H.lipOk} von ${H.lips}`],
    ['hart: jeder Sprung geflogen', H.rolled === 0, `${H.rolled} gerollt`],
  ];
  let bad = false;
  console.log('\nPrüfung');
  for (const [n, ok, info] of checks) { console.log(`${ok ? 'ok  ' : 'FEHL'}  ${n}${info ? `  (${info})` : ''}`); if (!ok) bad = true; }
  console.log(`Zielzeit hart ${fmt(H.time)}, vorsichtig ${fmt(V.time)}`);
  process.exit(bad ? 1 : 0);
}
else {
let fail = false;
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)} %` : '-');
const all = { vorsichtig: [], hart: [] };
const S0 = Number(process.env.SEED0 || 1), jobs = [];
for (const style of ['vorsichtig', 'hart']) for (let seed = S0; seed <= SEEDS; seed++) jobs.push([seed, style]);
const runs = await runAll(new URL(import.meta.url), jobs);
for (const style of ['vorsichtig', 'hart']) {
  console.log(`\nStil ${style}`);
  console.log('Seed  Stürze  Flüge  gerollt  sauber  im Fenster  Anlauf ±25 %  Gabeln  gefahren  Sprunglinie sauber');
  for (let seed = S0; seed <= SEEDS; seed++) {
    const r = runs.shift();
    all[style].push(r);
    console.log(`${String(seed).padStart(4)}  ${String(r.crashes).padStart(6)}  ${String(r.flights).padStart(5)}  ${String(r.rolled).padStart(7)}  ${pct(r.clean, r.flights).padStart(6)}  ${pct(r.inWin, r.flights).padStart(10)}  ${pct(r.lipOk, r.lips).padStart(12)}  ${String(r.forks).padStart(6)}  ${String(r.onBranch).padStart(8)}  ${`${r.branchClean}/${r.branchFlights}`.padStart(18)}`);
    for (const w of r.why) console.log(`        Sturz: ${w}`);
  }
}
// Prüfungen
const V = all.vorsichtig, H = all.hart, sum = (a, k) => a.reduce((x, r) => x + r[k], 0);
const checks = [
  ['vorsichtig: 0 Stürze', sum(V, 'crashes') === 0, `${sum(V, 'crashes')} Stürze`],
  ['vorsichtig: alle Strecken geschafft', V.every((r) => !r.bad.some((b) => /fest|nur/.test(b))), V.flatMap((r) => r.bad.filter((b) => /fest|nur/.test(b)).map((b) => `Seed ${r.seed}: ${b}`)).join('; ')],
  ['hart: jeder Sturz mit Grund', H.every((r) => !r.bad.includes('Sturz ohne Grund')), ''],
  ['hart: mindestens 90 % saubere Landungen', sum(H, 'clean') >= 0.9 * sum(H, 'flights'), `${sum(H, 'clean')} von ${sum(H, 'flights')}`],
  ['hart: Aufsetzen im Landefenster', sum(H, 'inWin') === sum(H, 'flights'), `${sum(H, 'inWin')} von ${sum(H, 'flights')}`],
  ['hart: Anlauf ±25 % der Auslegung', sum(H, 'lipOk') === sum(H, 'lips'), `${sum(H, 'lipOk')} von ${sum(H, 'lips')}`],
  ['hart: alle Strecken geschafft', H.every((r) => !r.stuck), ''],
  ['Gabelungen: mindestens eine je 1,5 km', sum(H, 'forks') >= (SEEDS - Number(process.env.SEED0 || 1) + 1) * KM / 1.5, `${sum(H, 'forks')} Gabeln`],
  ['hart: jede Sprunglinie gefahren, kein Wellenweg', sum(H, 'onJ') === sum(H, 'forksJ') && sum(H, 'onF') === 0, `${sum(H, 'onJ')} von ${sum(H, 'forksJ')}, ${sum(H, 'onF')} Wellenwege`],
  ['vorsichtig: jeder Wellenweg gefahren, keine Sprunglinie', sum(V, 'onF') === sum(V, 'forks') - sum(V, 'forksJ') && sum(V, 'onJ') === 0, `${sum(V, 'onF')} von ${sum(V, 'forks') - sum(V, 'forksJ')}, ${sum(V, 'onJ')} Sprunglinien`],
  ['hart: Sprunglinien mindestens 90 % sauber', sum(H, 'branchClean') >= 0.9 * sum(H, 'branchFlights') && sum(H, 'branchFlights') > 0, `${sum(H, 'branchClean')} von ${sum(H, 'branchFlights')}`],
];
// Je Sprungart: mindestens 90 % saubere Landungen (Gesamtprüfung, Befund 2: Doubles waren im Mittel versteckt)
const types = {};
for (const r of H) for (const [k, v] of Object.entries(r.byType)) { const o = (types[k] ??= { flights: 0, clean: 0 }); o.flights += v.flights; o.clean += v.clean; }
for (const [k, o] of Object.entries(types).sort()) checks.push([`hart: ${k} mindestens 90 % sauber`, o.clean >= 0.9 * o.flights, `${o.clean} von ${o.flights}`]);
// Abwechslung: Zählung je Art und Regeln
const count = Object.fromEntries(KINDS.map((k) => [k, 0]));
let rules = true;
for (const r of V) {
  const Z = r.zones;
  Z.forEach((z, i) => {
    count[z.kind]++;
    if (i && Z[i - 1].kind === z.kind) rules = false;
    if (i && Z[i - 1].diff === 'schwarz' && z.diff === 'schwarz') rules = false;
  });
}
checks.push(['jede Art mindestens 5 mal', KINDS.every((k) => count[k] >= 5), KINDS.map((k) => `${k} ${count[k]}`).join(', ')]);
checks.push(['Abwechslungsregeln', rules, '']);
console.log('\nPrüfung');
for (const [name, ok, info] of checks) { console.log(`${ok ? 'ok  ' : 'FEHL'}  ${name}${info ? `  (${info})` : ''}`); if (!ok) fail = true; }
const bad = H.flatMap((r) => r.bad.map((b) => `Seed ${r.seed}: ${b}`));
if (bad.length) { console.log('\nAuffälligkeiten hart (erste 25)'); for (const b of bad.slice(0, 25)) console.log('  ' + b); }
process.exit(fail ? 1 : 0);
}

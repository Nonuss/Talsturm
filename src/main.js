// Talsturm: Trail-Welt mit Fahrradphysik, Verfolgerkamera, Anzeige, Titelmenü und Rennen „Grathang“.
// Ohne ?mode Titelmenü mit dem Grathang im Hintergrund; ?mode=rennen und ?mode=endlos überspringen das Menü.
import '@fontsource/big-shoulders-stencil-display/latin-700';
import '@fontsource/big-shoulders-stencil-display/latin-800';
import '@fontsource/instrument-sans/latin-400';
import '@fontsource/instrument-sans/latin-600';
import '@fontsource/jetbrains-mono/latin-500';
import '@fontsource/jetbrains-mono/latin-700';
import './ui/ui.css';
import * as THREE from 'three';
import { Q, setTier, NAMES } from './quality.js';
import { initialTier, saveChoice, AutoTuner } from './graphics.js';
import { loadUltra } from './render/ultra.js';
import { Post } from './render/post.js';
import { TrailLine } from './trail/line.js';
import { makeTerrain } from './terrain/terrain.js';
import { BikePhysics, BRAKE_KEYS } from './bike/physics.js';
import { RiderBike } from './bike/rider.js';
import { BikeHud } from './bike/debughud.js';
import { GreyWorld } from './render/scene.js';
import { loadModels } from './render/models.js';
import { loadPeople } from './render/people.js';
import { loadGroundTextures } from './render/groundmat.js';
import { Dust, dustRate } from './render/dust.js';
import { readInput, attachKeys, SteerRamp } from './game/input.js';
import { steerAssist } from './game/assist.js';
import { Pad } from './game/gamepad.js';
import { GameLoop, STEP } from './game/loop.js';
import { ChaseCam } from './game/camera.js';
import { Hud } from './game/hud.js';
import { Tricks } from './game/tricks.js';
import { Specials, SPECIAL_KEYS } from './game/specials.js';
import { makeLine } from './trail/make.js';
import { parkPois } from './trail/park/places.js';
import { GRATHANG } from './trail/courses/grathang.js';
import { SLOPESTYLE } from './trail/courses/slopestyle.js';
import { Contest, note } from './game/contest.js';
import { Recorder } from './game/replay.js';
import { ReplayUI } from './ui/replayui.js';
import { ContestHud } from './game/contesthud.js';
import { Arena } from './render/arena.js';
import { Fireworks } from './render/fireworks.js';
import { Race, offCourse, formatTime } from './game/race.js';
import { RaceHud } from './game/racehud.js';
import { buildRaceProps, buildStartProps, buildParkArches } from './render/raceprops.js';
import { ParkRaces, parkBests } from './game/parkraces.js';
import { Rivals } from './game/rivals.js';
import { CUPS, Serie, Serien } from './game/serie.js';
import { PLATZ, Siegerehrung } from './render/siegerehrung.js';
import { GhostView } from './render/ghosts.js';
import { TRAILS } from './trail/park/plan.js';
import { Eggs, EGGS, loadFound } from './trail/eggs.js';
import { EggView } from './render/eggs.js';
import { Menu } from './ui/menu.js';
import { autopilot } from './game/autopilot.js';
import { beep, countdownTone, unlockAudio } from './game/beep.js';
import { BikeSound } from './game/sound.js';
import { Musik } from './game/music.js';
import { Shop, Rekorde, LOHN } from './game/shop.js';
import { Aufgaben, GESAMT } from './game/aufgaben.js';
import { Shop3D } from './render/shop3d.js';
import { ParkPlay } from './game/parkplay.js';
import { MapView } from './render/mapview.js';
import { M, MOODS, useMood, pickMood, loadMood, saveMood } from './game/mood.js';
import { SUN_DIR } from './render/sky.js';
import { Lampe, Gluehen, Regen } from './render/moodfx.js';
import { Leben } from './render/leben.js';
import { Schneefall, Reifenspur, Winterdeko } from './render/schnee.js';
import { nassZeit } from './render/groundmat.js';

const qs = new URLSearchParams(location.search);
/** Grafikkarte, Kerne und Speicher für die Schätzung bei Auto (kurzer Blick über eine Wegwerf-Fläche). */
function hardware() {
  const hw = { cores: navigator.hardwareConcurrency || 8, mem: navigator.deviceMemory || 8, touch: matchMedia('(pointer: coarse)').matches };
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    hw.gpu = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (e) { hw.gpu = ''; }
  return hw;
}
const store = (() => { try { return localStorage; } catch (e) { return null; } })();
const G = initialTier(store, qs.get('q'), hardware());
setTier(G.tier);
const tuner = new AutoTuner({ choice: G.fromUrl ? G.tier : G.choice, tier: G.tier, store });
const seed = Number(qs.get('seed')) || 1 + Math.floor(Math.random() * 99999);
const MODE = qs.get('mode');   // 'rennen' | 'slopestyle' | 'endlos' | 'park' | null (Titelmenü)
const SLOPE = MODE === 'slopestyle';   // Wettbewerb mit Jury statt Uhr
const PARK = MODE === 'park';   // Bikepark Scirotrail
const RACE = MODE === 'endlos' || PARK ? null : SLOPE ? SLOPESTYLE : GRATHANG;   // Rennen und Menühintergrund: feste Strecke mit Zeitnahme

// Stimmung dieser Fahrt: steht vor dem Weltaufbau fest, weil Himmel, Berge und Licht damit gebaut werden
useMood(pickMood(qs.get('stimmung') || (SLOPE && loadMood(store) === 'wechsel' ? 'abend' : ''), loadMood(store), !MODE || MODE === 'rennen' || !!qs.get('rennen')));
SUN_DIR.set(...M.sun).normalize();

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.msaa > 0 });
// Ultra: neutrale Tonkurve (Farben wie auf einem Foto, keine harten Kontraste); sonst wie Gipfelsturm
renderer.toneMapping = Q.ultra ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = (Q.ultra ? 0.88 : 0.9) * M.exp;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.3, 20000);

const line = PARK ? makeLine({ park: 'scirotrail' }) : RACE ? makeLine({ course: RACE.id }) : new TrailLine(seed);
const terrain = makeTerrain(line);
const phys = new BikePhysics(terrain);
const world = new GreyWorld(scene, line, terrain);
const bike = new RiderBike(phys.B, terrain);
scene.add(bike.root);
// Rad aus dem Shop: Werte in die Physik, Form und Farbe ans Modell. Die Legende braucht Gold in allen Rennen.
const goldListe = () => [{ name: 'Grathang', best: new Race(GRATHANG, store).best, medals: GRATHANG.medals }, ...parkBests(TRAILS, store)];
const goldStand = () => { const L = goldListe(); return { n: L.filter((x) => x.best && x.medals && x.best <= x.medals.gold).length, von: L.length }; };
const shop = new Shop(store, () => { const g = goldStand(); return g.n === g.von; }, () => aufgaben.alle, () => serien.alleGold), serien = new Serien(store), aufgaben = new Aufgaben(store), rekorde = new Rekorde(store);
rekorde.start(PARK ? 'park' : 'endlos');
const radAnlegen = () => { phys.setBike(shop.bike.st); tricks.mul = shop.trickMul; bike.setBike(shop.bike, shop.farbe); };
const kleidAnlegen = () => bike.setKleid(...shop.outfit);
const bikeReady = bike.load();
let modelsReady = false;
Promise.all([
  loadModels().then((m) => { if (m) world.setModels(m); }),
  loadGroundTextures(import.meta.env.BASE_URL, renderer).then((t) => world.setGroundTextures(t)),
  bikeReady,
  PARK || SLOPE ? loadPeople() : null,
  // Ultra: Fotomaterialien und Himmelslicht aus dem HDRI; das Halbkugellicht tritt dafür zurück
  Q.ultra ? loadUltra(renderer).then((u) => {
    if (!u) return;
    world.setUltra(u);
    scene.environment = u.env; scene.environmentIntensity = 0.9 * M.env;   // offener Himmel hellt Schatten auf (v27)
    world.skyBox.hemiScale = 0.7;
  }) : null,
]).then(() => { modelsReady = true; });
renderer.shadowMap.enabled = world.sun.castShadow;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const post = new Post(renderer, scene, camera);
post.setMode(Q.post, Q.msaa);
const dbg = new BikeHud();
dbg.setVisible(false);
const hud = new Hud();
const dust = new Dust(scene, Q);
const rearP = new THREE.Vector3(), eyeP = new THREE.Vector3(), riderP = new THREE.Vector3(), focusP = new THREE.Vector3(), hitV = new THREE.Vector3();
let hitCool = 0;
const cam = new ChaseCam(camera, terrain);
const lampe = M.nacht ? new Lampe(scene) : null, gluehen = M.nacht && Q.tier !== 'minimal' ? new Gluehen(scene, terrain, Q.lowq ? 60 : 130) : null;
const regen = M.regen ? new Regen(scene, { ultra: 5200, high: 4200, mid: 3000, low: 1600, minimal: 700 }[Q.tier]) : null;
const schneefall = M.schnee ? new Schneefall(scene, { ultra: 7000, high: 5200, mid: 3600, low: 1800, minimal: 800 }[Q.tier]) : null;
const reifenspur = M.schnee ? new Reifenspur(scene, terrain) : null, winter = M.schnee ? new Winterdeko(scene, terrain, Q) : null;
let lichtI = 0;
/** Winter je Bild: Lichterketten auf Fichten am Weg, Schneemänner, Reifenspur. */
function winterBild(dt, path) {
  const B = world.lichtBaeume, pxl = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  if (B.length) { const t = B[lichtI = (lichtI + 1) % B.length], d = phys.pos.z - t.z; if (d < -300) B.splice(lichtI, 1); else if (d > -15 && d < 240 && Math.abs(t.x - phys.pos.x) < 160) winter.baum(t); }
  const m = winter.update(dt, phys.pos, path, loop.ps, path ? phys.vel : null, pxl);
  if (m) {   // umgefahren: zerstiebt zu Pulverschnee
    for (let i = 0; i < 3; i++) dust.emit(hitV.set(m.x, m.y + 0.25 + i * 0.45, m.z), phys.vel, 420, 0.1, 5);
    sound.event({ type: 'koerper', impact: 3.2 }); if (!auto) hud.toast('Schneemann umgefahren!', 2);
  }
}
const lampP = new THREE.Vector3(), lampD = new THREE.Vector3();
/** Lampe, Glühwürmchen und Regen je Bild; ride: Mitfahrt im Lift. */
function stimmung(dt, ride) {
  const t = performance.now() / 1000;
  if (lampe) {
    camera.getWorldDirection(lampD);
    if (cam.egoOn || ride) lampP.copy(camera.position); else { lampP.set(phys.pos.x, phys.pos.y + 1.1, phys.pos.z); lampD.set(Math.sin(phys.heading), -0.12, -Math.cos(phys.heading)); }
    lampe.update(lampP, lampD, dt, !ride && !(pmap && pmap.shown));
  }
  gluehen?.update(camera.position, t, renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)));
  regen?.update(camera.position, ride ? null : phys.vel, t, dt, ride);
  schneefall?.update(camera.position, ride ? null : phys.vel, t, dt, ride);
  if (winter && ride) winterBild(dt, null);
  nassZeit.value = t % 600;
}
const loop = new GameLoop(phys, line, terrain);
const tricks = new Tricks();
radAnlegen();
kleidAnlegen();
tricks.onBank = (pts) => { if (!auto) { shop.tricks(pts); aufgaben.melde('kombi', pts); } };
tricks.onTrick = (name) => { if (!auto) aufgaben.trick(name); };
aufgaben.onFertig = (a, alle) => {
  shop.earn(a.lohn); beep(784, 0.09); setTimeout(() => beep(988, 0.09), 100); setTimeout(() => beep(1319, 0.22), 200);
  hud.toast(`Aufgabe geschafft: ${a.text}. ${a.lohn} Münzen für dich.${alle ? ' Das waren alle! Im Shop wartet ein Geschenk.' : ''}`, 5);
  if (!alle) setTimeout(aufStand, 6000);
};
/** Was schon erreicht ist, zählt auch für eine neue Aufgabe */
const aufStand = () => { aufgaben.melde('fund', loadFound(store).size); aufgaben.melde('strecken', goldListe().filter((x) => x.best).length); };
/** Rennen im Ziel: Münzen und Aufgaben */
const imZiel = (q) => {
  const n = shop.rennen(q);
  aufgaben.rennen(q, goldListe().filter((x) => x.best).length);
  return n;
};
const specials = new Specials();
const sound = new BikeSound();
const musik = new Musik();
let trickSum = 0;   // Stand der Kombi bei der letzten Landung: der Zuwachs sind die Punkte dieses Sprungs (für den Jubel)
loop.onEvent = (e) => {
  dbg.event(e); tricks.event(e);
  const gain = e.type === 'land' ? tricks.sum - (tricks.sum >= trickSum ? trickSum : 0) : 0;
  if (e.type === 'land' || e.type === 'crash') trickSum = tricks.sum;
  sound.event(e, gain); if (park) park.event(e);
  if (contest) contest.event(e, loop.s);
  if (auto) return;
  if (e.type === 'crash') pad.rumble(1, 0.7, 420);
  else if (e.type === 'land' && e.airTime > 0.3) pad.rumble(Math.min(1, e.impact / 8), e.clean ? 0.15 : 0.6, 90 + Math.min(160, e.impact * 20));
};
// Bikepark: Schild nur, wenn ein neuer Trail beginnt (Name und Farbe des Trails)
let lastTrail = null;
let dtMap = 0;   // echte Bildzeit für die Karte (läuft auch, wenn das Rad steht)
const park = PARK ? new ParkPlay({ scene, terrain, line, loop, phys, hud, shadow: world.sun.castShadow, camera, Q }) : null;
if (park) park.onLift = () => { if (!auto) aufgaben.melde('lift', 1); };
// Trailkarte auf M: hängt an der Kamera; Bild im Leerlauf vorbereiten, sobald die Schriften da sind
const pmap = PARK ? new MapView(camera, line, terrain.lifts(), parkPois()) : null;
if (pmap) {
  scene.add(camera);
  Promise.all(['800 60px "Big Shoulders Stencil Display"', '600 20px "Instrument Sans"', '700 20px "Instrument Sans"'].map((f) => document.fonts.load(f).catch(() => {})))
    .then(() => { park.props.signs(); setTimeout(() => (window.requestIdleCallback || setTimeout)(() => pmap.build()), 2500); });
}
// Fundstücke neben den Trails (nicht auf der Rennstrecke); sie sind auch Hindernisse
const eggs = RACE ? null : new Eggs(line, terrain, store), eggView = eggs && new EggView(scene, eggs, world.sun.castShadow, Q.lowq ? 90 : 170);
if (eggs) {
  const base = terrain.colliders;
  terrain.colliders = (z, cb, x) => { base(z, cb, x); eggs.colliders(z, cb, x); };
  eggs.onFound = (e, n, neu) => {
    if (auto) return;
    if (neu) { shop.earn(LOHN.fund); aufgaben.melde('fund', n); }
    hud.toast(neu ? `Fundstück: ${e.name}. ${n === EGGS.length ? 'Du hast alle gefunden!' : `${n} von ${EGGS.length} gefunden.`}` : `${e.name}. Kennst du schon.`, neu ? 5 : 2.5);
    if (neu) { beep(784, 0.09); setTimeout(() => beep(1175, 0.2), 110); }
  };
}
// Tiere und Fluggeräte (v44); in den Rennen mit Absperrband nur am Himmel
const leben = new Leben(scene, terrain, Q, { tiere: !RACE });
if (!RACE) { const base = terrain.colliders; terrain.colliders = (z, cb, x) => { base(z, cb, x); leben.colliders(z, cb, x); }; }
const youDir = { x: 0, z: 0, dx: 0, dz: -1 };
loop.onZone = (z) => {
  if (!PARK) { hud.zone(z); return; }
  if (z.trail !== lastTrail) { lastTrail = z.trail; hud.zone({ name: z.trail.name, diff: z.trail.diff }); }
};

// Rennen: Uhr in den festen Schritten der Schleife, Zurücksetzen ab 3 m außerhalb des Absperrbands (Uhr läuft weiter)
let race = null, rhud = null;
// Gegner und eigener Geist (v40): Figuren erst laden, wenn wirklich ein Rennen kommt
const rivals = new Rivals(store, (id) => fetch(`${import.meta.env.BASE_URL}ghosts/${id}.json`).then((r) => (r.ok ? r.json() : null)));
let ghostView = null;
// Slopestyle: Jury, Arena mit Publikum; Feuerwerk auch nach goldenen Rennen
let contest = null, chud = null, arena = null;
const feuerwerk = new Fireworks(scene, Q);
feuerwerk.f.knall = () => sound.knall();
const feiern = (n) => feuerwerk.zeigen(n, phys.pos.x, phys.pos.y, phys.pos.z, phys.heading);
rivals.neu = (L) => {
  if (ghostView) ghostView.set(L);
  else if (L.length) loadPeople().then((p) => { if (p) { ghostView ||= new GhostView(scene, p, !Q.lowq); ghostView.set(rivals.L); } });
};
/** Nach dem Ziel fahren die anderen noch zu Ende. */
let nachT = 0;
const zielT = (dt) => (nachT += dt);
const raceT = () => (race ? race.t : races && races.running ? races.running.t : null);
// Endlos: Starttor mit Starthaus kurz vor dem Fahrer (er startet bei 5 m)
if (!RACE && !PARK) document.fonts.load('800 60px "Big Shoulders Stencil Display"').catch(() => {}).finally(() => scene.add(buildStartProps(line, terrain, Q, 6.5)));
if (RACE) {
  if (SLOPE) {
    line.ensure(RACE.finish + 80);
    const J = line.features.filter((f) => f.sLip && f.sLip < RACE.finish);
    contest = new Contest(RACE, J.map((f) => f.sLip), store);
    contest.onScore = (c, summe) => {
      chud.karte(c); arena?.note(c, summe);
      sound.publikum(c.note / 10);
      if (c.note >= 6) for (const side of [-1, 1]) { const q = line.at(loop.s + 14), u = side * (q.width / 2 + 1.5), x = q.x + Math.cos(q.heading) * u, z = q.z + Math.sin(q.heading) * u; feuerwerk.konfetti(x, terrain.height(x, z) + 0.5, z, side > 0 ? 0.12 : 0); }
    };
  }
  race = contest || new Race(RACE);
  rhud = new RaceHud();
  if (contest) { chud = new ContestHud(rhud); document.getElementById('hud').classList.add('is-slope'); }
  // Schrift der Banner erst nach dem Laden der Schablonenschrift zeichnen
  document.fonts.load('800 60px "Big Shoulders Stencil Display"').catch(() => {}).finally(() => {
    scene.add(buildRaceProps(line, RACE, terrain, Q));
    if (SLOPE) { arena = new Arena(scene, line, RACE, terrain, Q); loadPeople().then((p) => p && arena.leute(p)); }
  });
  loop.onTick = (s, u) => {
    const n = race.splits.length;
    race.tick(STEP, s);
    if (race.state === 'run' && !contest) rivals.tick(race.t, phys, s);
    if (race.splits.length > n) { const x = race.splits[n]; rhud.split(n, x.t, x.delta); }
    if (race.state === 'done' && !race.shown) {
      race.shown = true;
      const q = race.result(), M = { ...q, muenzen: imZiel(q) }, n = q.medal === 'gold' ? 14 : contest ? (q.medal ? 8 : 3) : 0;
      if (!contest) { rivals.ziel(q.t, q.newBest); nachT = q.t; }
      rhud.platz(null);
      if (contest) { sound.publikum(1); if (arena) { arena.jubelT = 9; arena.zurueck = 0; arena.tafel(note(q.p), `Platz ${q.platz}`); } }
      if (n) { feiern(n); setTimeout(() => { if (race.state === 'done') menu.show('ergebnis', M); }, contest ? 3400 : 2400); } else menu.show('ergebnis', M);   // erst das Feuerwerk
    }
    if (race.state === 'run' && phys.crashed <= 0 && offCourse(line, s, u)) loop.place(s, true);
  };
}
// Scirotrail: Zeitrennen auf jedem Trail, Start fliegend am Bogen
const races = PARK ? new ParkRaces(line, store) : null;
let parkArches = null;
if (races) {
  rhud = new RaceHud(false);
  document.fonts.load('800 60px "Big Shoulders Stencil Display"').catch(() => {}).finally(() => { parkArches = buildParkArches(races, terrain, Q); scene.add(parkArches); });
  races.on = (what, q, d) => {
    if (what === 'start') { rhud.show(true); rhud.time(0); beep(990, 0.25); rivals.start(q.plan, q.plan.trail, q.race.best, inSerie(q) ? serie.feld() : null); }
    else if (what === 'split') rhud.split(d.i, d.t, d.delta);
    else if (what === 'ziel') { rivals.ziel(d.t, d.newBest && !auto); nachT = d.t; if (d.medal === 'gold' && !auto) feiern(12); setTimeout(() => { if (!races.running) rivals.stop(); }, 6000); rhud.show(false); const mz = auto ? 0 : imZiel(d); if (inSerie(q) && !auto) serienZiel(q, d.t, mz); else rhud.finish(q.plan.name, d, mz); beep(784, 0.1); setTimeout(() => beep(1175, 0.3), 130); }
    else { rivals.stop(); rhud.show(false); hud.toast(inSerie(q) ? 'Lauf abgebrochen. Neustart in der Pause bringt dich zurück an den Start.' : `${q.plan.name}: Rennen abgebrochen.`, inSerie(q) ? 6 : 3); }
  };
  loop.onTick = () => { races.tick(STEP, loop.path, loop.ps, !(park && park.ride)); if (races.running) rivals.tick(races.running.t, phys, loop.path === races.cur.trail ? loop.ps : null); };
}
// Spezialtricks: Ablauf in den festen Schritten; fertig gedreht zählt in die Kombi, zu früh gelandet heißt Sturz
const raceTick = loop.onTick;
loop.onTick = (s, u) => {
  specials.step(STEP, phys);
  const d = specials.take();
  if (d) { tricks.add(d.name, d.pts); if (!auto) aufgaben.melde('spezial', 1); contest?.special(d.name, d.pts); }
  if (specials.fail) { specials.fail = false; phys.crash('Spezialtrick nicht zu Ende gedreht'); }
  if (raceTick) raceTick(s, u);
};
let lastTone = null;
function startRace() {
  loop.place(RACE.start);
  tricks.reset();
  race.start(); race.shown = false; lastTone = null;
  rhud.clear(); rhud.show(true);
  if (contest) { contest.mul = shop.trickMul; chud.weg(); chud.stand(contest); arena?.tafel('SLOPESTYLE', 'Sechs Sprünge'); }
  else rivals.start(RACE, 'grathang', race.best);
}

// Menü: Rückrufe für Titel, Pause und Ergebnis
const keys = new Set(), pad = new Pad();
try { pad.vib = store?.getItem('talsturm_vibration') !== 'aus'; } catch { /* ohne Speicher */ }
let auto = null, paused = false, lastInp = null;
const menu = new Menu();
const toMenu = () => {
  if (!race || SLOPE) { const u = new URL(location.href); u.searchParams.delete('mode'); u.searchParams.delete('rennen'); u.searchParams.delete('serie'); location.href = u; return; }
  race.stop(); rivals.stop(); rhud.clear(); rhud.show(false); paused = false;
  auto = autopilot; loop.place(RACE.start, true); tricks.reset();
  menu.show('titel', { best: race.best });
};
// Laden: eigene Szene, solange er offen ist, steht das Spiel
const laden = new Shop3D(renderer, bike, shop, { gold: goldStand, aufgaben: () => ({ n: aufgaben.geschafft, von: GESAMT }), pokale: () => Object.values(serien.pokale).filter((p) => p === 1).length, onRad: radAnlegen, onKleid: kleidAnlegen, onClose: () => { resize(); menu.show('titel', { best: race ? race.best : null }); } });
menu.muenzen = () => shop.muenzen;
menu.rekorde = () => rekorde.r;
menu.aufgaben = () => ({ n: aufgaben.geschafft, von: GESAMT, liste: aufgaben.liste() });
menu.onShop = () => { menu.hide(); laden.open(); };
menu.park = PARK;
menu.grathang = GRATHANG.medals;
menu.ton = () => sound.on;
menu.onTon = () => sound.toggle();
menu.musik = () => musik.on;
menu.onMusik = () => musikSchalten();
menu.pad = pad;
menu.gegner = () => rivals.an;
menu.onGegner = () => rivals.schalten();
menu.onVibration = () => {
  pad.vib = !pad.vib; pad.rumble(0.5, 0.5, 160);
  try { store?.setItem('talsturm_vibration', pad.vib ? 'an' : 'aus'); } catch { /* ohne Speicher */ }
  return pad.vib;
};
menu.rennen = () => parkBests(TRAILS, store);
menu.funde = () => (eggs ? eggs.found : loadFound(store));
menu.onParkRennen = (id) => {
  if (PARK) { serie = null; menu.hide(); paused = false; toRace(id); return; }
  const u = new URL(location.href); u.searchParams.set('mode', 'park'); u.searchParams.set('rennen', id); location.href = u;
};
menu.onEndlos = () => { const u = new URL(location.href); u.searchParams.set('mode', 'endlos'); location.href = u; };
menu.onPark = () => { const u = new URL(location.href); u.searchParams.set('mode', 'park'); u.searchParams.delete('rennen'); u.searchParams.delete('serie'); location.href = u; };
menu.slopestyle = () => new Contest(SLOPESTYLE, [], store).best;
menu.onSlopestyle = () => { const u = new URL(location.href); u.searchParams.set('mode', 'slopestyle'); u.searchParams.delete('rennen'); location.href = u; };
menu.pokale = () => serien.pokale;
menu.serie = () => serie;
menu.serieOffen = () => serien.offen();
menu.onSerie = (id) => {
  if (PARK) { serieStart(id); return; }
  const u = new URL(location.href); u.searchParams.set('mode', 'park'); u.searchParams.delete('rennen'); u.searchParams.set('serie', id); location.href = u;
};
menu.onSerieWeiter = () => { if (serie.fertig) ehren(); else { menu.hide(); paused = false; serieRennen(); } };
menu.onSerieAus = () => { const war = ehrung?.on; serieAus(); menu.hide(); paused = false; if (war) toSummit(); };
menu.onRennen = () => { menu.hide(); auto = null; paused = false; startRace(); };
menu.onWeiter = () => { menu.hide(); paused = false; };
menu.onNeustart = () => {
  menu.hide(); paused = false;
  if (race) startRace(); else if (PARK) { if (serie) serieRennen(); else if (!toRace(raceSel)) toSummit(); } else { loop.place(5); tricks.restart(); rekorde.save(); rekorde.start('endlos'); }
};
menu.onMenu = toMenu;
menu.grafik = { choice: G.fromUrl ? G.tier : G.choice, tier: Q.tier };
menu.stimmung = () => ({ wahl: loadMood(store), jetzt: M.name, liste: Object.entries(MOODS).map(([k, v]) => [k, v.name]) });
/** Stimmung gewählt: merken und neu laden, denn Himmel und Berge werden damit gebaut. */
menu.onStimmung = (id) => { saveMood(store, id); sichern(); const u = new URL(location.href); u.searchParams.delete('stimmung'); if (id !== M.id) location.href = u; else menu.back(); };
/** Grafik gewählt: speichern; ändert sich die Stufe, lädt das Spiel neu (die Welt wird mit der Stufe gebaut). */
menu.onGrafik = (choice) => {
  saveChoice(store, choice);
  const next = initialTier(store, null, hardware());
  const u = new URL(location.href);
  u.searchParams.delete('q');
  if (next.tier !== Q.tier || G.fromUrl) { location.href = u; return; }
  menu.grafik = { choice, tier: Q.tier };
  tuner.choice = choice; tuner.scale = Q.pr;
  resize();
  menu.back();
};
addEventListener('keydown', () => { pad.on = false; if (park) park.taste = 'Leertaste'; });   // zuletzt benutztes Gerät gilt
addEventListener('keydown', unlockAudio, { once: true });
addEventListener('pointerdown', unlockAudio, { once: true });

function onKey(code) {
  if (laden.isOpen) return;   // der Laden hört selbst auf die Tasten
  if (code === 'Escape') {
    if (menu.visible) menu.back();
    else if (!auto) { paused = true; menu.show('pause'); }
    return;
  }
  if (menu.visible) return;   // Tasten bedienen dann nur das Menü
  if (code === 'KeyV') { if (!auto) { if (replayDa()) replayAuf(); else hud.toast('Fahr erst ein Stück, dann gibt es etwas zu sehen.', 3); } return; }
  if (code === 'KeyL') { musikSchalten(); return; }   // auch in der Gondel und mit offener Karte
  if (code === 'KeyN') { liedWeiter(); return; }
  if (code === 'KeyM' && pmap && !(phys.crashed > 0)) {   // Karte raus oder weg; solange sie offen ist, steht das Rad
    if (pmap.toggle()) {
      if (pad.on) pmap.wahl = pmap.zahl(1);
      hud.toast(pad.on ? `Station wählen, ${pad.label('a')} springt hin, ${pad.label('b')} steckt die Karte ein.` : 'M steckt die Karte wieder ein.', pad.on ? 5 : 2);
    }
    document.body.classList.toggle('karte', pmap.open);
    canvas.style.cursor = '';
    return;
  }
  if (pmap && pmap.open) {
    const l = /^Digit[1-9]$/.test(code) && pmap.zahl(Number(code.slice(5)));
    if (l) springe(l.id);
    return;
  }
  if (park && park.ride) return;   // in der Kabine: nur Leertaste (aussteigen) und Esc
  if (code === 'KeyR' && !(race && race.state === 'countdown')) { loop.place(loop.ps, true, false, loop.path); tricks.reset(); specials.reset(); }
  else if (code === 'Space' && park && park.space()) { cam.init = false; cam.egoInit = false; }
  else if (code === 'KeyC') cam.toggle();
  else if (code === 'KeyI') dbg.setVisible(!dbg.visible);
  else if (code === 'KeyT') sound.toggle();
  else if (SPECIAL_KEYS[code] && !auto) {   // 1 bis 0: Spezialtrick in der Luft
    const a = Math.atan2(camera.position.x - phys.pos.x, camera.position.z - phys.pos.z);
    const msg = specials.start(SPECIAL_KEYS[code], phys, terrain, a);
    if (msg) tricks.flash = { text: msg, t: 1.4 };
  }
}
attachKeys(keys, onKey);

// Controller: je Bild einlesen; Knöpfe laufen über dieselben Wege wie die Tasten
const PAD_KEY = { menu: 'Escape', view: 'KeyM', y: 'KeyC', x: 'KeyR', left: 'KeyL', right: 'KeyN' };
let oddTold = false;
function padFrame(dt) {
  const war = pad.on, q = pad.poll(dt, document.hidden ? null : navigator.getGamepads?.());
  if (q.odd && !oddTold) { oddTold = true; hud.toast('Diesen Controller erkennt der Browser nicht richtig. Am besten geht es mit Xbox oder PlayStation.', 7); }
  if (q.connected && !menu.visible) hud.toast('Controller verbunden. Die Belegung steht unten links bei „Steuerung“.', 5);
  if (war && !pad.on && !document.hidden && !menu.visible && !laden.isOpen && !auto) { paused = true; menu.show('pause'); hud.toast('Controller getrennt.', 4); }   // Kabel oder Akku: nicht führerlos weiterfahren
  if (!pad.on) return;
  if (park) park.taste = pad.label('a');
  if (q.press.length) unlockAudio();
  const P = new Set(q.press);
  if (laden.isOpen) {
    if (q.nav) laden.nav(q.nav); else if (P.has('lb')) laden.nav('lb'); else if (P.has('rb')) laden.nav('rb');
    if (P.has('a')) laden.tun();
    if (P.has('b') || P.has('menu')) laden.close();
    pad.swallow(); return;
  }
  if (menu.visible) {
    if (q.nav) menu.nav(q.nav);
    if (Math.abs(pad.ry) > 0.25) menu.root.scrollTop += pad.ry * 900 * Math.min(dt, 0.05);   // lange Listen
    if (P.has('a')) menu.druck(); else if (P.has('b') || P.has('menu')) menu.back();
    pad.swallow(); return;
  }
  if (rep.on) {   // A spielt, Y Kamera, X Foto, B zurück, Steuerkreuz spult, rechter Stick dreht, Trigger zoomen
    if (P.has('b') || P.has('menu')) rep.zu(); else if (!rep.aufnahme) {
      if (P.has('a')) rep.schalten(); if (P.has('y')) rep.naechste(); if (P.has('x')) foto();
      if (q.nav === 'left' || q.nav === 'right') rep.spulen(q.nav === 'right' ? 0.15 : -0.15);
      if (Math.hypot(pad.rx || 0, pad.ry) > 0.2) rep.drehen((pad.rx || 0) * dt * 2.4, pad.ry * dt * 1.6);
    }
    pad.swallow(); return;
  }
  if (auto) return;
  if (pmap && pmap.open && !P.has('menu')) {
    if (q.nav) {
      const i = Number(pmap.wahl?.key) || 0, n = q.nav === 'down' || q.nav === 'right' ? i % 5 + 1 : (i + 3) % 5 + 1;
      pmap.wahl = pmap.zahl(n);
    }
    if (P.has('a') && pmap.wahl) springe(pmap.wahl.id); else if (P.has('b') || P.has('view')) onKey('KeyM');
    pad.swallow(); return;
  }
  if (P.has('a') && !rep.on && park && park.space()) { cam.init = false; cam.egoInit = false; pad.swallow(); return; }
  const luft = !phys.grounded && phys.airTime > 0.05, trick = luft ? pad.special(q.press) : null;
  if (trick && !(park && park.ride)) { onKey(trick); return; }
  if (pad.down.lb && luft) { for (const n of ['x', 'y', 'b']) P.delete(n); }   // in der Luft gehören sie zu LB
  for (const n of P) if (PAD_KEY[n]) { onKey(PAD_KEY[n]); if (menu.visible) { pad.swallow(); break; } }
}
// Trailkarte: Station unter der Maus hervorheben, Klick springt hin
function springe(id) {
  if (races.cur) races.abort();
  raceSel = null;
  park.springe(id);
  tricks.reset(); specials.reset(); lastTrail = null; cam.init = false; cam.egoInit = false;
  if (pmap.open) pmap.toggle();
  document.body.classList.remove('karte'); canvas.style.cursor = '';
}
if (pmap) {
  const unter = (e) => { const r = canvas.getBoundingClientRect(); return pmap.pick((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
  canvas.addEventListener('pointermove', (e) => { if (pmap.open && !menu.visible) canvas.style.cursor = unter(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', (e) => { const l = pmap.open && !menu.visible && unter(e); if (l) springe(l.id); });
}
// Musik: Knopf und Taste L schalten, Knopf und Taste N springen zum nächsten Lied
const musikKnopf = document.getElementById('musik'), musikZeigen = () => musikKnopf.setAttribute('aria-pressed', String(musik.on));
function musikSchalten() { const an = musik.toggle(); musikZeigen(); if (!menu.visible) hud.toast(an ? 'Musik an' : 'Musik aus', 1.5); return an; }
function liedWeiter() { const t = musik.weiter(); musikZeigen(); if (t) hud.toast(t, 2.5); }
musikKnopf.addEventListener('click', () => { musikKnopf.blur(); musikSchalten(); });
document.getElementById('naechstes').addEventListener('click', (e) => { e.currentTarget.blur(); liedWeiter(); });
musikZeigen();
/** Strecke unter den Rädern: ihr Lied ist dran (im Endlos und an den Stationen keine). */
const liedStrecke = () => (RACE ? RACE.id : PARK && !park?.ride && loop.path.id && loop.ps > 40 ? loop.path.id : null);
// Kleiner Knopf unten: zeigt die Steuerung und danach geht die Fahrt weiter
document.getElementById('steuerung').addEventListener('click', (e) => {
  e.currentTarget.blur();   // sonst löst die Leertaste beim Fahren den Knopf aus
  if (menu.visible || laden.isOpen || auto) return;
  paused = true; menu.show('steuerung', { direkt: true });
});
// Bikepark: Start auf dem Gipfel (auch Neustart aus dem Menü); bergauf geht es mit den Liften (parkplay.js)
let raceSel = null;   // gewähltes Zeitrennen: Neustart setzt wieder vor dessen Startbogen
function toRace(id) {
  const q = races.list.find((x) => x.plan.trail === id);
  if (!q) return false;
  raceSel = id;
  if (races.cur) { races.cur.race.stop(); races.cur = null; }
  rhud.show(false); rhud.weg(); winter?.neu();
  rivals.stop(); rivals.bereit(id);
  if (park.ride) park.ride = null;
  loop.place(Math.max(3, q.plan.start - 12), false, false, q.trail); races.last.path = null;
  tricks.reset(); specials.reset(); lastTrail = null; cam.init = false; cam.egoInit = false;
  const M = q.plan.medals;
  hud.toast(inSerie(q) ? `${serie.cup.name}, Rennen ${serie.i + 1} von ${serie.n}: ${q.plan.name}. Die Uhr startet am Bogen.` : `${q.plan.name}: Die Uhr startet am Bogen.${M ? ` Gold ab ${formatTime(M.gold)}.` : ''}`, 5);
  return true;
}
// Rennserie (v46): mehrere Zeitrennen hintereinander mit Punkten, danach die Siegerehrung im Tal
let serie = null, ehrung = null;
const inSerie = (q) => !!serie && serie.trail === q.plan.trail;
const rennName = (id) => races.list.find((x) => x.plan.trail === id).plan.name;
function serieStart(id) {
  const alt = serien.offen();
  ehrung?.weg(); serie = alt?.cup.id === id ? alt : new Serie(id, 1 + Math.floor(Math.random() * 1e6));
  menu.hide(); auto = null; paused = false; serieRennen();
}
const serieRennen = () => toRace(serie.trail);
function serieAus() { serie = null; raceSel = null; ehrung?.weg(); cam.init = false; cam.egoInit = false; }
/** Ziel eines Serienrennens: werten, merken und nach dem Ausrollen den Stand zeigen */
function serienZiel(q, t, muenzen) {
  const S = serie, i = S.i;
  S.ziel(t); serien.merke(S);
  if (S.fertig) { const vor = serien.alleGold; S.lohn = shop.earn(serien.pokal(S.cup.id, S.platz)); S.alle = !vor && serien.alleGold; }   // Pokal gleich im Ziel, auch wenn man die Siegerehrung auslässt
  const R = S.rennen(i);
  if (R[0].du) sound.publikum(1);
  rhud.finish(q.plan.name, { t, serie: `Platz ${R.find((x) => x.du).platz}` });
  setTimeout(() => {
    if (serie !== S || S.i !== i + 1 || races.running || (park && park.ride)) return;
    paused = true; hud.still();
    menu.show('serienstand', { cup: S.cup.name, name: q.plan.name, i: S.i, n: S.n, rennen: R, gesamt: S.gesamt(), fertig: S.fertig, naechstes: S.fertig ? '' : rennName(S.trail), muenzen });
  }, 2600);
}
/** Siegerehrung: Pokal eintragen, Podest zeigen, daneben die Tabelle */
async function ehren() {
  const S = serie, platz = S.platz;
  const parts = await loadPeople(), [helm, hf, trikot, tf] = shop.outfit;
  if (serie !== S) return;
  if (parts) {
    ehrung ||= new Siegerehrung(scene, terrain, Q, parts);
    ehrung.zeigen(S.gesamt(), S.cup.name, [trikot.farben[tf][1], trikot.farben[tf][4], helm.farben[hf][1]]);
    ehrungT = 0; if (platz <= 3) feuerwerk.zeigen(platz === 1 ? 16 : 7, PLATZ.x, ehrung.y + 3, PLATZ.z, 0);
  }
  sound.publikum(1); paused = true; hud.still();
  menu.show('pokal', { cup: S.cup.name, id: S.cup.id, platz, gesamt: S.gesamt(), muenzen: S.lohn, alle: S.alle });
}
let ehrungT = 0;
/** Bild der Siegerehrung: die Welt steht am Podest, Rad und Fahrer warten unsichtbar */
function ehrungBild(dtReal) {
  const dt = Math.min(dtReal, 0.1), P = ehrung.mitte;
  if ((ehrungT -= dt) <= 0) { ehrungT = 2.2; for (const x of [-3.2, 3.2]) feuerwerk.konfetti(PLATZ.x + x, ehrung.y + 1.2, PLATZ.z - 0.8, 0); }
  bike.root.visible = false;
  ehrung.update(dt, camera, camera.aspect < 1.15);
  world.update(camera.position, -P.z, P, camera, true);
  stimmung(dt, true); lampe?.update(camera.position, camera.getWorldDirection(repV), dt, true);
  park.still(dt); leben.update(dt, camera, camera.position, null, 0, null); dust.update(dt, camera, renderer.domElement.height);
  feuerwerk.update(dt, camera, renderer.domElement.height); parkArches?.view(camera);
  sound.mute(document.hidden);
  if (post.mode === 'voll') post.frame({ rider: P, speed: 0, dof: 0, focus: camera.position.distanceTo(P) });
  post.render();
}
function toSummit() {
  raceSel = null;
  if (races.cur) races.abort();
  const t = line.trails.find((x) => x.id === 'kuhweide');
  loop.place(0, false, false, t); tricks.restart(); rekorde.save(); rekorde.start('park'); specials.reset(); lastTrail = null;
}
const steerRamp = new SteerRamp();
const STOP = { steer: 0, weight: 0, pedal: 0, brakeF: 0, brakeR: 0, hop: false, trick: false };
function input(dt = 1 / 120) {
  const gr = phys.grounded || phys.airTime < 0.12;   // kurzer Hüpfer zählt als Boden
  let inp = pad.on ? pad.ride(phys.grounded, phys.manual > 0) : readInput(keys, phys.grounded);
  if (auto) auto(inp, phys, line, loop.s, loop);   // Menühintergrund oder Testhilfe über window.__game.setAuto
  else if (menu.visible) inp = { ...STOP, brakeF: BRAKE_KEYS.both[0], brakeR: BRAKE_KEYS.both[1] };   // Ergebnisbild: im Zielraum ausrollen
  else {
    if (!pad.on) inp.steer = steerRamp.shape(inp.steer, dt, gr);   // Tasten: Einschlag wächst mit der Haltedauer
    steerAssist(inp, phys, loop.path, loop.ps, pad.on ? 0.25 : undefined);   // Lenkhilfe in Kurven, am Stick schwächer
    inp.steer = steerRamp.smooth(inp.steer, dt, gr);   // danach weich wie eine Hand am Lenker
  }
  if (specials.cur) { inp.steer = 0; inp.weight = 0; inp.trick = false; inp.hop = false; inp.pose = null; inp.tweak = 0; }   // der Trick dreht selbst
  lastInp = inp;
  return inp;
}

// Wiederholung: Lagen der letzten Sekunden, eigene Kameras, Foto und Video
const rec = new Recorder(), repV = new THREE.Vector3(), repM = {};
let nachZiel = 0;
const rep = new ReplayUI(rec, terrain, canvas, { foto: () => foto(), video: globalThis.MediaRecorder && canvas.captureStream ? () => video() : null, zu: replayZu }, SLOPE ? 3.4 : 0);
/** Ein Bild aufnehmen; nach dem Ziel noch kurz weiter. */
function mitschnitt(dt) {
  if (auto && !rec.immer || dt <= 0 || (park && park.ride) || (pmap && pmap.shown)) return;
  nachZiel = menu.visible ? nachZiel + dt : 0;
  if (nachZiel > 1.2) return;
  if (!rec.nodes) { const n = bike.teileBewegt(); if (!n) return; rec.setNodes(n); }
  rec.push(dt, () => {
    const W = phys.w[1], surf = W.contact ? terrain.surface(W.ax, W.az) : null, p = phys.pos, v = phys.vel;
    return Object.assign(repM, { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, heading: phys.heading, s: loop.s, luft: !phys.grounded && phys.airTime > 0.05 ? 1 : 0, sturz: phys.crashed > 0 ? 1 : 0,
      uhr: raceT() ?? 0, staub: W.contact ? dustRate(phys.speed, phys.skid, surf && surf.name, Q) : 0, hx: W.ax - W.nx * phys.B.r, hy: W.ay - W.ny * phys.B.r, hz: W.az - W.nz * phys.B.r, skid: phys.skid, schnitt: 0 });
  });
}
const replayDa = () => rec.dauer > 1.5 && !(park && park.ride) && !(pmap && pmap.shown) && !(race && race.state === 'countdown');
let repAlt = null;
function replayAuf() {
  if (rep.on || !replayDa()) return;
  const v = menu.visible ? [menu.view, menu.data] : null;
  repAlt = { v, paused, nodes: rec.nodes.map((q) => [q.position.clone(), q.quaternion.clone(), q.scale.clone()]) };
  menu.hide(); keys.clear(); paused = true; rep.auf();
}
function replayZu() {
  rec.nodes.forEach((q, i) => { const a = repAlt.nodes[i]; q.position.copy(a[0]); q.quaternion.copy(a[1]); q.scale.copy(a[2]); });
  cam.init = false; cam.egoInit = false; paused = repAlt.v ? repAlt.paused : true;
  if (repAlt.v) menu.show(repAlt.v[0], repAlt.v[1]); else menu.show('pause');   // nie mitten in der Fahrt allein weiterrollen
}
/** Bild der Wiederholung: die Physik bekommt für das Zeichnen kurz die alte Lage, damit Welt, Licht und Staub passen. */
function replayBild(dtReal) {
  const { c, dt } = rep.bild(Math.min(dtReal, 0.1)), m = rec.apply(rep.t), P = phys, a = { h: P.heading, p: P.pos.clone(), v: P.vel.clone(), sp: P.speed };
  bike.root.visible = true; bike.egoClip(camera.position, 0); cam.egoOn = false;
  camera.position.set(c.x, c.y, c.z); camera.lookAt(repV.set(c.lx, c.ly, c.lz));
  if (camera.fov !== c.fov || camera.near !== 0.2) { camera.fov = c.fov; camera.near = 0.2; camera.updateProjectionMatrix(); }
  P.pos.set(m.x, m.y, m.z); P.vel.set(m.vx, m.vy, m.vz); P.heading = m.heading;
  world.update(camera.position, m.s, P.pos, camera);
  stimmung(dt, false);
  if (dt > 0 && m.staub > 0) dust.emit(repV.set(m.hx, m.hy, m.hz), P.vel, m.staub, dt, m.skid);
  dust.update(dt, camera, renderer.domElement.height);
  arena?.update(dt, camera); feuerwerk.update(dt, camera, renderer.domElement.height); parkArches?.view(camera); eggView?.update(dt, camera); leben.update(dt, camera, P.pos, null, 0, null);
  if (m.uhr > 0) ghostView?.update(dt, m.uhr, camera, P.pos, true);
  if (post.mode === 'voll') { riderP.set(m.x, m.y + 0.3, m.z); post.frame({ rider: riderP, speed: rep.spielt ? Math.hypot(m.vx, m.vy, m.vz) * 0.5 : 0, dof: 0.7, focus: camera.position.distanceTo(riderP) }); }
  post.render();
  P.pos.copy(a.p); P.vel.copy(a.v); P.heading = a.h;
}
function laden_(blob, name) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
/** Foto in mindestens 2560 Punkten Breite mit kleinem Schriftzug, als Datei speichern. */
async function foto() {
  const pr = renderer.getPixelRatio(), n = Math.max(pr, Math.min(3, 2560 / innerWidth));
  const satz = (r) => { renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight, r); };
  satz(n); replayBild(0);
  const o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height;
  const x = o.getContext('2d'); x.drawImage(canvas, 0, 0);
  satz(pr); replayBild(0);
  const h = Math.round(o.height * 0.042); x.font = `800 ${h}px "Big Shoulders Stencil Display", sans-serif`; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
  x.fillStyle = 'rgba(238,233,221,.92)'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = h * 0.3; x.fillText('TALSTURM', o.width - h, o.height - h);
  const b = await new Promise((r) => o.toBlob(r, 'image/jpeg', 0.93));
  if (!b) { hud.toast('Das Foto ließ sich nicht speichern.', 3); return null; }
  laden_(b, 'talsturm-foto.jpg'); hud.toast('Foto gespeichert.', 2.5); aufgaben.melde('foto', 1); return b;
}
/** Video: spielt die Wiederholung einmal ab und nimmt das Bild auf (ohne Ton). */
function video() {
  if (rep.aufnahme) return;
  const typ = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  let r; try { r = new MediaRecorder(canvas.captureStream(60), { mimeType: typ, videoBitsPerSecond: 16e6 }); } catch { hud.toast('Dieser Browser kann kein Video aufnehmen.', 4); return; }
  const teile = []; r.ondataavailable = (e) => { if (e.data.size) teile.push(e.data); };
  const schluss = () => { rep.ende = null; rep.aufnahme = false; document.body.classList.remove('filmt'); if (r.state !== 'inactive') r.stop(); };
  let fertig = false;
  r.onstop = () => { if (!fertig || !teile.length) return; laden_(new Blob(teile, { type: typ }), `talsturm-video.${typ.includes('mp4') ? 'mp4' : 'webm'}`); hud.toast('Video gespeichert.', 3); };
  rep.t = 0; rep.k = 1; rep.spielt = true; rep.aufnahme = true; document.body.classList.add('filmt');
  rep.ende = () => { fertig = true; schluss(); }; rep.abbruch = schluss; r.start(500);
}
menu.replayDa = replayDa; menu.onReplay = replayAuf;

function resize() {
  const pr = Math.min(devicePixelRatio, tuner.auto ? tuner.scale : Q.pr);   // nur Auto regelt die Auflösung
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight, false);
  post.setSize(innerWidth, innerHeight, pr);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function view(dt) {
  // Lift: Kamera in der Kabine, Fahrer und Rad warten unsichtbar an der Talstation, die Welt lädt bergauf nach
  bike.root.visible = !(park && park.ride) && !(pmap && pmap.shown && cam.egoOn);
  if (pmap) {
    if (park && park.ride) { const c = park.cabin(); Object.assign(youDir, { x: c.x, z: c.z, dx: c.dirX, dz: c.dirZ, path: null, s: 0 }); }
    else Object.assign(youDir, { x: phys.pos.x, z: phys.pos.z, dx: Math.sin(phys.heading), dz: -Math.cos(phys.heading), path: loop.path, s: loop.ps });
    pmap.update(dtMap, youDir);
    const fe = pmap.open || pmap.shown;   // Ego-Sicht, solange die Karte in der Hand ist
    if (fe !== !!cam.forceEye) { cam.forceEye = fe; cam.init = false; cam.egoInit = false; }
  }
  if (park && park.ride) {
    const c = park.rideCam(camera);
    world.update(camera.position, -c.z, c, camera, true);
    sound.mute(true);
    dust.update(dt, camera, renderer.domElement.height);
    stimmung(dt, true); leben.update(dt, camera, camera.position, null, 0, null);
    return;
  }
  const sp = specials.pose();
  tricks.spec = specials.cur ? specials.cur.d.name : '';
  bike.update(phys, dt, lastInp, sp);
  cam.focus = phys.crashed > 0 ? bike.ragCenter(focusP) : null;
  // Sturz: Staubwolke bei jedem Aufschlag von Fahrer und Rad, dumpfer Schlag bei den stärksten
  hitCool -= dt;
  for (const h of bike.hits(phys)) {
    dust.emit(hitV.set(h.x, h.y, h.z), phys.vel, 30 + 25 * Math.min(4, h.v), 0.1, h.v);
    if (h.v > 3 && hitCool <= 0) { sound.event({ type: 'koerper', impact: h.v }); hitCool = 0.18; }
  }
  cam.forceChase = menu.visible && !!auto;   // Menühintergrund von außen
  const eye = !cam.wantsEye() ? null : phys.crashed > 0 ? (bike.ragHead(eyeP, cam.headF) || bike.eye(eyeP)) : bike.eye(eyeP);
  cam.update(dt, phys, loop.path, specials.camW > 0 ? { ...specials.cam, w: specials.camW } : null, eye);
  bike.egoClip(camera.position, cam.egoOn ? 0.37 : 0);   // Ego: nur die Arme vom Fahrer im Bild, Schultern dicht am Auge fallen weg
  world.update(camera.position, loop.s, phys.pos, camera);
  stimmung(dt, false);
  leben.update(dt, camera, phys.pos, loop.path, loop.ps, phys.vel);
  if (winter) winterBild(dt, loop.path);
  // Staub am Aufstandspunkt des Hinterrads
  const W = phys.w[1];
  if (W.contact && dt > 0) {
    rearP.set(W.ax - W.nx * phys.B.r, W.ay - W.ny * phys.B.r, W.az - W.nz * phys.B.r);
    const surf = terrain.surface(rearP.x, rearP.z);
    dust.emit(rearP, phys.vel, dustRate(phys.speed, phys.skid, surf && surf.name, Q), dt, phys.skid);
    reifenspur?.zeichne(surf && surf.name === 'Holz' ? null : rearP, phys.skid);
  } else if (dt > 0) reifenspur?.zeichne(null);
  // Ton: stumm in Pause, Menü und im Hintergrund
  sound.mute(paused || menu.visible || document.hidden || !!auto || !!(pmap && pmap.shown));
  const sRear = terrain.surface(phys.w[1].ax, phys.w[1].az);
  sound.update(phys, lastInp ? lastInp.pedal : 0, sRear && sRear.name); sound.natur(leben.kuhD);
  dust.update(dt, camera, renderer.domElement.height);
  hud.update(dt, phys, loop.s);
  tricks.update(dt, phys);
  hud.tricks(tricks, phys);
  dbg.update(dt, phys, readInput(keys, phys.grounded));
  if (race) { rhud.update(dt); if (contest) { chud.update(dt); if (race.state !== 'idle') chud.stand(contest); } else rhud.time(race.t); }
  arena?.update(dt, camera);
  feuerwerk.update(dt, camera, renderer.domElement.height);
  if (races) { rhud.update(dt); if (races.running) rhud.time(races.running.t); parkArches?.view(camera); }
  if (rhud && rivals.L.length) { const t = raceT(); rhud.platz(t === null ? null : rivals.stand(t), dt); ghostView?.update(dt, t ?? zielT(dt), camera, phys.pos, !(pmap && pmap.shown)); }
  if (eggs) { if (!auto) eggs.update(loop.s, phys.pos.x, phys.pos.z); eggView.update(dt, camera); }
}

/** Auto zur Laufzeit: Auflösung, oder eine Stufe tiefer (Schatten, Nachbearbeitung, Pflanzen, neue Stücke gröber). */
function tune(dtReal) {
  const r = tuner.frame(dtReal, !document.hidden && !paused);
  if (!r) return;
  if (r.hint) hud.toast(r.hint, 7);
  if (r.tier) {
    setTier(r.tier);
    world.sun.castShadow = world.sun.castShadow && Q.shadow > 0 && !Q.lowq;
    post.setMode(Q.post, Q.msaa);
    world.qualityChanged();
    menu.grafik = { ...menu.grafik, tier: Q.tier };
    hud.toast(`Grafik automatisch auf ${NAMES[Q.tier]} gesenkt, damit es flüssig läuft.`);
  }
  resize();
}

/** Ein Bild zeichnen, auf Ultra mit Sonne, Fahrer und Tempo für die Nachbearbeitung. */
function draw() {
  if (post.mode === 'voll') {
    riderP.set(phys.pos.x, phys.pos.y + 0.5, phys.pos.z);
    post.frame({ rider: riderP, speed: pmap && pmap.shown ? 0 : phys.speed, dof: specials.camW, focus: camera.position.distanceTo(riderP) });
  }
  post.render();
}

/** Münzen fürs Fahren und Rekorde mitzählen, alle paar Sekunden und beim Verlassen speichern. */
let sparT = 0;
function sparen(dt) {
  if (auto || paused || menu.visible || (park && park.ride) || (pmap && pmap.shown)) return;
  shop.fahren(Math.min(dt, 0.1), phys);
  aufgaben.fahren(Math.min(dt, 0.1), phys, { nacht: M.nacht, regen: M.regen, weite: RACE || PARK ? 0 : Math.max(0, loop.s - 5) });
  if (!RACE && rekorde.melde({ punkte: tricks.total, kombi: tricks.best, ...(PARK ? {} : { weite: Math.max(0, loop.s - 5) }) })) hud.toast('Neuer Rekord!', 3);
  if ((sparT += dt) > 5) sichern();
}
function sichern() { sparT = 0; if (shop.offen) shop.save(); if (aufgaben.offen) aufgaben.save(); rekorde.save(); }
addEventListener('pagehide', sichern);
document.addEventListener('visibilitychange', () => { if (document.hidden) { sichern(); musik.halt(); } });

/** Ein Bild der Schleife mit echter Bildzeit (Sekunden); Rückgabe: gerechnete Schritte. */
function frame(dtReal) {
  padFrame(dtReal);
  const titel = (auto === autopilot && (menu.visible || laden.isOpen)) || !!ehrung?.on;   // Hauptmenü mit Unteransichten und Radladen
  musik.update(dtReal, document.hidden || !sound.on || (!titel && ((paused && !rep.on) || menu.visible || laden.isOpen || !!auto)), !!(race && (race.state === 'run' || race.state === 'countdown')) || !!(races && races.running), liedStrecke(), titel);
  sound.lied(musik.laeuft);
  if (laden.isOpen) { laden.render(dtReal); return 0; }
  if (rep.on) { replayBild(dtReal); return 0; }
  if (ehrung?.on) { ehrungBild(dtReal); return 0; }
  sparen(dtReal);
  tune(dtReal);
  // Countdown hält die Schleife an, läuft in echter Zeit
  if (race && race.state === 'countdown' && !paused) {
    race.tick(Math.min(dtReal, 0.25), loop.s);
    const cd = race.state === 'countdown' ? Math.ceil(race.cd) : 0, f = countdownTone(lastTone, cd);
    if (f) beep(f, cd ? 0.12 : 0.35);
    lastTone = cd;
    rhud.countdown(cd);
    if (race.state === 'run') setTimeout(() => race.state === 'run' && rhud.countdown(null), 700);
  }
  // Menühintergrund: nach dem Ziel wieder oben am Start
  if (RACE && auto === autopilot && loop.s > RACE.finish + 30) loop.place(RACE.start, true);
  // Zeitlupe beim Spezialtrick: die Welt läuft langsamer, Kamera und Fahrer mit
  if (!paused) specials.frame(dtReal);
  // Sturz: kurz Zeitlupe (0,35), in 0,8 s zurück auf normal; nicht im Menühintergrund
  const age = phys.crashed > 0 ? (phys.crashDur || 0) - phys.crashed : 9;
  const slow = auto ? 1 : 0.35 + 0.65 * Math.min(1, Math.max(0, (age - 0.1) / 0.8)) ** 2;
  const dts = dtReal * specials.scale * slow;
  if (park) park.tick(paused ? 0 : dtReal);
  dtMap = paused ? 0 : Math.min(dtReal, 0.1);
  const n = paused || (race && race.state === 'countdown') || (park && park.ride) || (pmap && pmap.shown) ? 0 : loop.frame(dts, input(dts));
  loop.lerpView(() => { view(Math.min(dts, 0.25)); if (n) mitschnitt(n * STEP); draw(); });
  return n;
}

if (MODE === 'rennen' || SLOPE) startRace();
else if (race) { rhud.show(false); auto = autopilot; loop.place(RACE.start, true); menu.show('titel', { best: race.best }); unlockAudio(); }   // Ton gleich, wenn der Browser es erlaubt, sonst ab der ersten Eingabe
else if (PARK) { if (CUPS.some((c) => c.id === qs.get('serie'))) serieStart(qs.get('serie')); else if (!toRace(qs.get('rennen'))) toSummit(); }
else loop.place(5);
view(0);
let last = performance.now();
renderer.setAnimationLoop((now) => { const dt = Math.max(0, (now - last) / 1000); last = now; frame(dt); });

window.__game = {
  dust,
  sound,
  seed,
  /** sec Sekunden in festen Schritten rechnen, nur das letzte Bild zeichnen */
  advance(sec, noRender) {
    const n = Math.round(sec / STEP);
    for (let i = 0; i < n; i++) {
      loop.tick(input());
      if (i % 30 === 29) { cam.update(STEP * 30, phys, loop.path); world.update(camera.position, loop.s, phys.pos); }
    }
    view(STEP);
    if (!noRender) draw();
  },
  frame,
  pmap,
  /** Standbild als Daten-URL (Canvas-Export direkt nach dem Zeichnen) */
  shot(type = 'image/jpeg', q = 0.86) { for (let i = 0; i < 12; i++) world.update(camera.position, loop.s, phys.pos); draw(); return canvas.toDataURL(type, q); },
  /** Wartet, bis alle Stücke in Sichtweite fertig sind (Hintergrund-Bau), für Standbilder. */
  async ready(maxMs = 8000) {
    const t0 = performance.now();
    let calm = 0;   // fertig, wenn mehrere Bilder lang nichts mehr aussteht
    while ((calm < 30 || !modelsReady) && performance.now() - t0 < maxMs) {
      const n = world.chunks.size;
      world.update(camera.position, loop.s, phys.pos);
      await new Promise((r) => setTimeout(r, 16));
      calm = world.queue.wait.size || world.chunks.size !== n || world.flanks.pending(phys.pos.z, loop.s) ? 0 : calm + 1;
    }
  },
  setAuto(fn) { auto = fn; },
  get paused() { return paused; },
  set paused(v) { paused = !!v; },
  readInput: () => readInput(keys, phys.grounded),
  get serie() { return serie; }, get ehrung() { return ehrung; }, serien, serieStart, ehren, winter, reifenspur, pad, keys, loop, phys, line, terrain, camera, scene, renderer, world, cam, hud, Q, bike, post, tuner, tricks, specials, SPECIAL_KEYS, race, races, rivals, contest, feuerwerk, feiern, rec, rep, replayAuf, foto, video, get arena() { return arena; }, get ghostView() { return ghostView; }, eggs, eggView, musik, M, startRace, menu, park, shop, rekorde, aufgaben, leben, laden, radAnlegen, kleidAnlegen,
};

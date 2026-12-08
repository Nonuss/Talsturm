// Talsturm neu, Phase A: Graumodell der Trail-Welt mit Fahrradphysik, Verfolgerkamera und Anzeige.
import * as THREE from 'three';
import { Q, setTier } from './quality.js';
import { TrailLine } from './trail/line.js';
import { makeTerrain } from './terrain/terrain.js';
import { BikePhysics } from './bike/physics.js';
import { RiderBike } from './bike/rider.js';
import { BikeHud } from './bike/debughud.js';
import { GreyWorld } from './render/scene.js';
import { loadModels } from './render/models.js';
import { loadGroundTextures } from './render/groundmat.js';
import { Dust, dustRate } from './render/dust.js';
import { readInput, attachKeys, SteerRamp } from './game/input.js';
import { GameLoop, STEP } from './game/loop.js';
import { ChaseCam } from './game/camera.js';
import { Hud } from './game/hud.js';
import { Tricks } from './game/tricks.js';
import { makeLine } from './trail/make.js';
import { GRATHANG } from './trail/courses/grathang.js';
import { Race, offCourse } from './game/race.js';
import { RaceHud } from './game/racehud.js';
import { buildRaceProps } from './render/raceprops.js';

const qs = new URLSearchParams(location.search);
setTier(qs.get('q') || 'high');
const seed = Number(qs.get('seed')) || 1 + Math.floor(Math.random() * 99999);
const RACE = qs.get('mode') === 'rennen' ? GRATHANG : null;   // ?mode=rennen: feste Strecke mit Zeitnahme

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.msaa > 0 });
renderer.toneMapping = THREE.ACESFilmicToneMapping;   // wie Gipfelsturm und Talsturm v2
renderer.toneMappingExposure = 0.9;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.3, 20000);

const line = RACE ? makeLine({ course: RACE.id }) : new TrailLine(seed);
const terrain = makeTerrain(line);
const phys = new BikePhysics(terrain);
const world = new GreyWorld(scene, line, terrain);
const bike = new RiderBike(phys.B, terrain);
scene.add(bike.root);
const bikeReady = bike.load();
let modelsReady = false;
Promise.all([
  loadModels().then((m) => { if (m) world.setModels(m); }),
  loadGroundTextures(import.meta.env.BASE_URL, renderer).then((t) => world.setGroundTextures(t)),
  bikeReady,
]).then(() => { modelsReady = true; });
renderer.shadowMap.enabled = world.sun.castShadow;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const dbg = new BikeHud();
dbg.setVisible(false);
const hud = new Hud();
const dust = new Dust(scene, Q);
const rearP = new THREE.Vector3();
const cam = new ChaseCam(camera, terrain);
const loop = new GameLoop(phys, line, terrain);
const tricks = new Tricks();
loop.onEvent = (e) => { dbg.event(e); tricks.event(e); };
loop.onZone = (z) => hud.zone(z);

// Rennen: Uhr in den festen Schritten der Schleife, Zurücksetzen ab 3 m außerhalb des Absperrbands (Uhr läuft weiter)
let race = null, rhud = null;
if (RACE) {
  race = new Race(RACE);
  rhud = new RaceHud();
  scene.add(buildRaceProps(line, RACE, terrain, Q));
  loop.onTick = (s, u) => {
    const n = race.splits.length;
    race.tick(STEP, s);
    if (race.splits.length > n) { const x = race.splits[n]; rhud.split(n, x.t, x.delta); }
    if (race.state === 'done' && !race.shown) { race.shown = true; rhud.result(race.result()); }
    if (race.state === 'run' && phys.crashed <= 0 && offCourse(line, s, u)) loop.place(s, true);
  };
}
function startRace() {
  loop.place(RACE.start);
  tricks.reset();
  race.start(); race.shown = false;
  rhud.clear();
}

const keys = new Set();
let auto = null, paused = false, lastInp = null;
attachKeys(keys, (code) => {
  if (code === 'KeyR' && !(race && race.state === 'countdown')) { loop.place(loop.s, true); tricks.reset(); }
  else if (code === 'Enter' && race && race.state === 'done') startRace();
  else if (code === 'KeyC') cam.toggle();
  else if (code === 'KeyI') dbg.setVisible(!dbg.visible);
});
const steerRamp = new SteerRamp();
function input(dt = 1 / 120) {
  const inp = readInput(keys);
  inp.steer = steerRamp.update(inp.steer, dt, phys.grounded);   // Tastatur lenkt am Boden weich an
  if (auto) auto(inp, phys, line, loop.s);   // Testhilfe: Bot über window.__game.setAuto
  lastInp = inp;
  return inp;
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, Q.pr));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function view(dt) {
  cam.update(dt, phys, line);
  world.update(camera.position, loop.s, phys.pos);
  bike.update(phys, dt, lastInp);
  // Staub am Aufstandspunkt des Hinterrads
  const W = phys.w[1];
  if (W.contact && dt > 0) {
    rearP.set(W.ax - W.nx * phys.B.r, W.ay - W.ny * phys.B.r, W.az - W.nz * phys.B.r);
    const surf = terrain.surface(rearP.x, rearP.z);
    dust.emit(rearP, phys.vel, dustRate(phys.speed, phys.skid, surf && surf.name, Q), dt, phys.skid);
  }
  dust.update(dt, camera, renderer.domElement.height);
  hud.update(dt, phys, loop.s);
  tricks.update(dt, phys);
  hud.tricks(tricks, phys);
  dbg.update(dt, phys, readInput(keys));
  if (race) { rhud.update(dt); rhud.time(race.t); }
}

/** Ein Bild der Schleife mit echter Bildzeit (Sekunden); Rückgabe: gerechnete Schritte. */
function frame(dtReal) {
  // Countdown hält die Schleife an, läuft in echter Zeit
  if (race && race.state === 'countdown' && !paused) {
    race.tick(Math.min(dtReal, 0.25), loop.s);
    rhud.countdown(race.state === 'countdown' ? Math.ceil(race.cd) : 0);
    if (race.state === 'run') setTimeout(() => race.state === 'run' && rhud.countdown(null), 700);
  }
  const n = paused || (race && race.state === 'countdown') ? 0 : loop.frame(dtReal, input(dtReal));
  view(Math.min(dtReal, 0.25));
  renderer.render(scene, camera);
  return n;
}

if (race) startRace(); else loop.place(5);
view(0);
let last = performance.now();
renderer.setAnimationLoop((now) => { const dt = (now - last) / 1000; last = now; frame(dt); });

window.__game = {
  dust,
  seed,
  /** sec Sekunden in festen Schritten rechnen, nur das letzte Bild zeichnen */
  advance(sec, noRender) {
    const n = Math.round(sec / STEP);
    for (let i = 0; i < n; i++) {
      loop.tick(input());
      if (i % 30 === 29) { cam.update(STEP * 30, phys, line); world.update(camera.position, loop.s, phys.pos); }
    }
    view(STEP);
    if (!noRender) renderer.render(scene, camera);
  },
  frame,
  /** Standbild als Daten-URL (Canvas-Export direkt nach dem Zeichnen) */
  shot(type = 'image/jpeg', q = 0.86) { for (let i = 0; i < 12; i++) world.update(camera.position, loop.s, phys.pos); renderer.render(scene, camera); return canvas.toDataURL(type, q); },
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
  readInput: () => readInput(keys),
  keys, loop, phys, line, terrain, camera, scene, renderer, world, cam, hud, Q, bike, tricks, race, startRace,
};

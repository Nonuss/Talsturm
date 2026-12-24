// Bikepark Scirotrail im Spiel: Lifte zum Mitfahren (Leertaste an der Station steigt ein, während der Fahrt springt sie ans Ziel),
// Hinweise an den Stationen, Kamera in der Kabine. Lage der Kabinen aus trail/park/lifts.js, Darstellung render/lifts.js.
import * as THREE from 'three';
import { STATIONS, stationNear, cabinAt } from '../trail/park/lifts.js';
import { LiftView, liftU } from '../render/lifts.js';
import { CrewView } from '../render/crew.js';
import { ParkProps } from '../render/parkprops.js';
import { loadPeople } from '../render/people.js';
import { GuestView } from '../render/guests.js';
import { Riders } from '../trail/park/riders.js';
import { GUEST_ID } from '../trail/park/guests.js';
import { stopAt } from '../trail/park/stops.js';

// Einstieg je Station: welcher Lift fährt von hier bergauf
const BOARD = { gondelTal: 'gondel1', gondelMittel: 'gondel2', sesselTal: 'sessel' };
const DEST = { gondel1: 'Mittelstation', gondel2: 'Gipfel', sessel: 'Waldlichtung' };

export class ParkPlay {
  constructor({ scene, terrain, line, loop, phys, hud, shadow, camera, Q }) {
    Object.assign(this, { terrain, line, loop, phys, hud, camera });
    this.lifts = terrain.lifts();
    this.view = new LiftView(this.lifts, terrain, shadow);
    scene.add(this.view.group);
    // Stufe 4: Arbeiter mit festen Wegen, Terrassen vor den Hütten
    this.crew = terrain.crew();
    this.guests = terrain.guests();
    this.crewView = this.guestView = null;
    // Menschen kommen nach dem Laden des Modells dazu (fehlt es, bleibt der Park leer, das Spiel läuft)
    this.ready = loadPeople().then((parts) => {
      if (!parts) return;
      this.crewView = new CrewView(parts, this.crew, shadow, !!Q.lowq);
      this.riders = new Riders(line, terrain.ground, Q.lowq ? 8 : 14);
      this.guestView = new GuestView(parts, this.guests, this.riders, this.lifts, Q, shadow);
      scene.add(this.crewView.group, this.guestView.group);
    });
    this.props = new ParkProps(terrain, shadow);
    scene.add(this.props.group);
    this.time = 0;
    this.ride = null;   // { li, L, i, t }
    this.hintAt = null;
    this.taste = 'Leertaste';   // mit Controller der Name des Knopfs (main.js)
    this.c = {};
    this.look = new THREE.Vector3(); this.at = new THREE.Vector3();
  }

  /** Ereignis der Physik: wer einen Arbeiter umfährt, wirft ihn um. */
  event(e) {
    if (e.type !== 'hit' || e.what !== 'person') return;
    if (e.id >= GUEST_ID) { this.guests.knock(e.id - GUEST_ID, e.vx ?? 0, e.vz ?? 1); return; }
    const w = e.id !== undefined ? this.crew.list[e.id] : this.crew.nearest(this.phys.pos.x, this.phys.pos.z);
    if (w) this.crew.knock(w.id, e.vx ?? 0, e.vz ?? 1);
  }

  /** Station in Reichweite, an der man einsteigen kann (stehend oder langsam, nicht gestürzt). */
  boardable() {
    const P = this.phys;
    if (this.ride || P.crashed > 0 || P.speed > 3) return null;
    const id = stationNear(P.pos.x, P.pos.z, 7);
    return id && BOARD[id] ? id : null;
  }

  /** Leertaste: einsteigen oder die Fahrt überspringen. true, wenn die Taste hier verbraucht wurde. */
  space() {
    if (this.ride) { this.finish(); return true; }
    const id = this.boardable();
    if (!id) return false;
    const li = this.lifts.findIndex((L) => L.def.id === BOARD[id]), L = this.lifts[li];
    // Kabine 0 steht genau jetzt unten in der Station
    this.view.phase[li] = -this.time * L.def.v;
    this.ride = { li, L, i: 0 };
    this.hud.toast(`${L.def.name} zur ${DEST[L.def.id]}. ${this.taste}: gleich oben aussteigen.`, 5);
    return true;
  }

  /** Lage der eigenen Kabine (Mitte), Strecke ab der Talstation t. */
  cabin() {
    const r = this.ride;
    return cabinAt(r.L, liftU(r.L, r.i, this.time, this.view.phase[r.li]), this.c);
  }

  /** Zeit läuft (echte Sekunden, nicht in der Pause); oben angekommen: aussteigen. */
  /** Nur Lifte und Arbeiter weiterlaufen lassen (Siegerehrung), ohne Hinweise und Gäste. */
  still(dt) { this.time += dt; this.view.update(this.time); this.crew.update(dt); this.crewView?.update(this.camera); }

  tick(dt) {
    this.time += dt;
    if (this.ride) { const c = this.cabin(); if (!c.up || c.t >= this.ride.L.len - 2) this.finish(); }
    this.view.update(this.time);
    this.crew.update(dt);
    this.guests.update(dt);
    this.crewView?.update(this.camera);
    if (this.guestView) {
      const P = this.phys, L = this.loop, me = this.ride ? null : { x: P.pos.x, z: P.pos.z, path: L.path, s: L.ps, u: 0 };
      this.guestView.update(dt, this.camera, me);
    }
    if (!this.ride) this.hints();
  }

  /** Aussteigen an der Bergstation: neben der Station auf dem Platz, Blick zum ersten Trail. */
  finish() {
    if (this.ride) this.onLift?.();
    const L = this.ride.L;
    this.stop(L.def.to);
    this.hud.toast(`${this.line.plazas[L.B.plaza].name}. Fahr in einen Trail, die Schilder zeigen den Weg.`, 5);
    this.hintAt = L.B;
  }

  /** An den Haltepunkt einer Station stellen (nach der Liftfahrt oder über die Trailkarte), eine Fahrt endet dabei. */
  stop(id) {
    const q = stopAt(this.line, id), l = this.loop;
    this.ride = null; this.hintAt = null;
    this.phys.reset(-q.z, q.x, q.heading);
    l.path = q.trail; l.ps = q.s; l.s = q.trail.mainS ? q.trail.mainS(q.s) : q.s; l.acc = 0;
    if (l.prev) l.prev.ok = false;
  }

  /** Sprung über die Trailkarte; an Stationen mit Lift bergauf kommt der Hinweis zum Einsteigen von selbst. */
  springe(id) {
    this.stop(id);
    if (BOARD[id]) return;
    this.hintAt = STATIONS[id];
    this.hud.toast(`${this.line.plazas[STATIONS[id].plaza].name}. Fahr in einen Trail, die Schilder zeigen den Weg.`, 5);
  }

  /** Hinweis beim Ankommen an einer Station mit Lift bergauf. */
  hints() {
    const id = stationNear(this.phys.pos.x, this.phys.pos.z, 14), S = id && STATIONS[id];
    if (S && BOARD[id] && S !== this.hintAt) {
      this.hintAt = S;
      const L = this.lifts.find((q) => q.def.id === BOARD[id]);
      this.hud.toast(`${S.name}: anhalten und ${this.taste} drücken, ${L.def.name === 'Gondel' ? 'die Gondel' : 'der Sessellift'} fährt zur ${DEST[L.def.id]}.`, 6);
    }
    if (!S) this.hintAt = null;
  }

  /**
   * Kamera in der Kabine: sitzend, Blick die Trasse hinauf, leicht nach unten; ruhiges Schaukeln.
   * Rückgabe: Mitte der Kabine als Vektor (für das Nachladen der Welt), oder null ohne Fahrt.
   */
  rideCam(cam) {   // nicht „camera“: so heißt schon das Feld
    if (!this.ride) return null;
    const c = this.cabin(), L = this.ride.L, gondel = L.def.kind === 'gondel';
    const sway = Math.sin(this.time * 0.9) * 0.02;
    // Platz in der Kabine: Gondel hinten auf der Bank, Sessel auf dem Sitz
    const back = gondel ? 0.6 : -0.05, up = gondel ? 0.3 : 0.75;
    cam.position.set(c.x - c.dirX * back, c.y + up, c.z - c.dirZ * back);
    // Blick die Trasse hinauf und rund 17 Grad nach unten auf Trails und Wald
    this.look.set(c.x + c.dirX * 20, c.y + up + c.grade * 20 - 6, c.z + c.dirZ * 20);
    cam.up.set(Math.sin(sway) * c.dirZ, 1, -Math.sin(sway) * c.dirX).normalize();
    cam.lookAt(this.look);
    cam.up.set(0, 1, 0);
    if (Math.abs(cam.fov - 75) > 0.05 || cam.near !== 0.05) { cam.fov = 75; cam.near = 0.05; cam.updateProjectionMatrix(); }
    return this.at.set(c.x, c.y, c.z);
  }
}

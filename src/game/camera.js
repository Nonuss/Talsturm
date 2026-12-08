// Verfolgerkamera: 4,5 m hinter und 1,8 m über dem Fahrer, Blick weich aus Fahrtrichtung (in der Luft Flugrichtung) und Trail 8 m voraus.
// Nie tiefer als 0,8 m über dem Boden. C schaltet auf Fahrersicht. Bei Tricks zoomt sie leicht heran (wie Gipfelsturm),
// beim Manual zusätzlich etwas zur Seite, damit das gehobene Vorderrad im Profil zu sehen ist.
import * as THREE from 'three';

const V = new THREE.Vector3(), W = new THREE.Vector3(), F = new THREE.Vector3();
const FOV = 70;

export class ChaseCam {
  constructor(camera, terrain) {
    this.cam = camera; this.T = terrain;
    this.mode = 'chase';
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.init = false;
    this.zoom = 0; this.side = 0;
  }
  toggle() { this.mode = this.mode === 'chase' ? 'fahrer' : 'chase'; this.init = false; }

  update(dt, phys, line) {
    const p = phys.pos, cam = this.cam;
    if (this.mode === 'fahrer') {
      cam.position.copy(p).addScaledVector(phys.frameUp, 0.62).addScaledVector(phys.frameFwd, 0.1);
      cam.lookAt(V.copy(cam.position).add(phys.frameFwd));
      if (cam.fov !== FOV) { cam.fov = FOV; cam.updateProjectionMatrix(); }
      return;
    }
    // Blickrichtung: Fahrtrichtung (bei Tempo) gemischt mit dem Trail voraus
    const n = line.nearest(p.x, p.z), a = line.at(n.s + 8);   // line: Weg des Fahrers (auch Zweig)
    // in der Luft und bei Tempo folgt der Blick der Flugrichtung, nicht dem Rahmen (Drehungen und Whips)
    const vh = Math.hypot(phys.vel.x, phys.vel.z);
    if (vh > 2 && !phys.grounded) F.set(phys.vel.x / vh, 0, phys.vel.z / vh);
    else F.set(Math.sin(phys.heading), 0, -Math.cos(phys.heading));
    W.set(a.x - p.x, 0, a.z - p.z);
    if (W.lengthSq() > 1) F.lerp(W.normalize(), 0.4).normalize();
    // Trick: Manual, Flip, Drehung oder Pose in der Luft; rein schnell, raus langsam
    const man = phys.manual && phys.manualT > 0.2 && phys.crashed <= 0;
    const trick = man || (!phys.grounded && phys.airTime > 0.25 && phys.crashed <= 0 && (Math.abs(phys.pitchV) > 2 || Math.abs(phys.yawRate) > 3 || phys.pose > 0.3));
    const ez = (on, a, b) => 1 - Math.exp(-dt * (on ? a : b));
    this.zoom += ((trick ? 1 : 0) - this.zoom) * ez(trick, 5, 2.5);
    this.side += ((man ? 1 : 0) - this.side) * ez(man, 3, 2);
    const z = this.zoom;
    const want = V.copy(p).addScaledVector(F, -4.5 + 1.4 * z);
    want.x += F.z * 1.3 * this.side; want.z -= F.x * 1.3 * this.side;   // nach rechts versetzt
    want.y = p.y + 1.8 - 0.5 * z;
    const k = this.init ? 1 - Math.exp(-dt * 6) : 1;
    this.pos.lerp(want, k);
    const g = this.T.ground(this.pos.x, this.pos.z, this.pos.y) + 0.8;
    if (this.pos.y < g) this.pos.y = g;
    W.copy(p).addScaledVector(F, 6); W.y = p.y + 0.4;
    this.look.lerp(W, this.init ? 1 - Math.exp(-dt * 8) : 1);
    this.init = true;
    cam.position.copy(this.pos);
    cam.lookAt(this.look);
    const fov = FOV - 8 * z;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}

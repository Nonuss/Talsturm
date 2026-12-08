// Verfolgerkamera: 4,5 m hinter und 1,8 m über dem Fahrer, Blick weich aus Fahrtrichtung (in der Luft Flugrichtung) und Trail 8 m voraus.
// Nie tiefer als 0,8 m über dem Boden. C schaltet auf Fahrersicht.
import * as THREE from 'three';

const V = new THREE.Vector3(), W = new THREE.Vector3(), F = new THREE.Vector3();

export class ChaseCam {
  constructor(camera, terrain) {
    this.cam = camera; this.T = terrain;
    this.mode = 'chase';
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.init = false;
  }
  toggle() { this.mode = this.mode === 'chase' ? 'fahrer' : 'chase'; this.init = false; }

  update(dt, phys, line) {
    const p = phys.pos, cam = this.cam;
    if (this.mode === 'fahrer') {
      cam.position.copy(p).addScaledVector(phys.frameUp, 0.62).addScaledVector(phys.frameFwd, 0.1);
      cam.lookAt(V.copy(cam.position).add(phys.frameFwd));
      return;
    }
    // Blickrichtung: Fahrtrichtung (bei Tempo) gemischt mit dem Trail voraus
    const n = line.nearest(p.x, p.z), a = line.at(n.s + 8);
    // in der Luft und bei Tempo folgt der Blick der Flugrichtung, nicht dem Rahmen (Drehungen und Whips)
    const vh = Math.hypot(phys.vel.x, phys.vel.z);
    if (vh > 2 && !phys.grounded) F.set(phys.vel.x / vh, 0, phys.vel.z / vh);
    else F.set(Math.sin(phys.heading), 0, -Math.cos(phys.heading));
    W.set(a.x - p.x, 0, a.z - p.z);
    if (W.lengthSq() > 1) F.lerp(W.normalize(), 0.4).normalize();
    const want = V.copy(p).addScaledVector(F, -4.5);
    want.y = p.y + 1.8;
    const k = this.init ? 1 - Math.exp(-dt * 6) : 1;
    this.pos.lerp(want, k);
    const g = this.T.ground(this.pos.x, this.pos.z, this.pos.y) + 0.8;
    if (this.pos.y < g) this.pos.y = g;
    W.copy(p).addScaledVector(F, 6); W.y = p.y + 0.4;
    this.look.lerp(W, this.init ? 1 - Math.exp(-dt * 8) : 1);
    this.init = true;
    cam.position.copy(this.pos);
    cam.lookAt(this.look);
  }
}

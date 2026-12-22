// Anderer Radfahrer aus der Nähe (v28): Skelett mit Zwei-Gelenk-IK auf Pedale und Lenker, drehende Räder und Kurbel.
// Bewegung kommt aus riders.js (Weg der Räder, Kurbelwinkel, Hocke); hier nur Darstellung.
import * as THREE from 'three';
import { bikePart, poseMatrices, skinnedPerson } from './people.js';

export class BikerFig {
  constructor(parts, seed, mat, shadow) {
    this.root = new THREE.Group();
    const p = skinnedPerson(parts, 'biker', seed, mat, false, true), B = parts.bike, zero = new THREE.Vector3();
    Object.assign(this, p);
    this.M = p.list.map((b) => b.matrix);
    this.mats = [mat];
    const part = (name, at) => { const m = new THREE.Mesh(bikePart(parts, name, seed, at), mat); m.position.copy(at); m.castShadow = shadow; m.receiveShadow = true; this.root.add(m); return m; };
    p.mesh.castShadow = shadow; p.mesh.receiveShadow = true;
    this.root.add(p.mesh);
    this.frame = part('Rahmen', zero); this.wF = part('RadV', B.P_AxleF); this.wR = part('RadH', B.P_AxleR); this.crank = part('Kurbel', B.P_BB);
    this.BB = B.P_BB; this.grip = B.P_GripL;
    this.pose = { hips: [0, 1, 0.2], rot: { Hips: [0, 0, 0], Spine: [0.14, 0, 0], Chest: [0.1, 0, 0], Neck: [-0.42, 0, 0], Head: [-0.45, 0, 0] }, hand: { L: [0, 0, 0], R: [0, 0, 0] }, foot: { L: [0, 0, 0], R: [0, 0, 0] }, kneeOut: 0.2 };
  }

  /** r: Fahrer aus riders.js (roll: Raddrehung, crank: Kurbelwinkel, push: Tretkraft 0 bis 1, squat: Hocke 0 bis 1) */
  update(r) {
    this.wF.rotation.x = this.wR.rotation.x = r.roll; this.crank.rotation.x = r.crank;
    const P = this.pose, y = this.BB.y, z = this.BB.z, bob = 0.018 * r.push * Math.cos(2 * r.crank);
    P.hips[0] = 0.025 * r.push * Math.sin(r.crank); P.hips[1] = 1.1 - 0.17 * r.squat + bob; P.hips[2] = 0.2 - 0.1 * r.squat;
    P.rot.Hips[0] = 0.66 + 0.24 * r.squat; P.rot.Hips[2] = -0.05 * r.push * Math.sin(r.crank);
    P.rot.Neck[0] = -0.36 - 0.12 * r.squat; P.rot.Neck[1] = r.look; P.rot.Head[1] = r.look * 0.6;
    for (const [s, x, a] of [['L', 1, Math.PI], ['R', -1, 0]]) {
      // Kurbel in Ruhe: rechts vorn, links hinten; Fußballen auf dem Pedal, Knöchel dahinter
      const c = Math.cos(r.crank + a) * 0.17, h = -Math.sin(r.crank + a) * 0.17;
      const F = P.foot[s]; F[0] = x * 0.125; F[1] = y + h + 0.105; F[2] = z + c - 0.1;
      const H = P.hand[s]; H[0] = x * this.grip.x; H[1] = this.grip.y + 0.045; H[2] = this.grip.z - 0.075;
    }
    poseMatrices(P, this.J, this.M);
    for (const b of this.list) b.matrixWorldNeedsUpdate = true;
  }
}

// Verfolgerkamera: 4,5 m hinter und 1,8 m über dem Fahrer, Blick weich aus Fahrtrichtung (in der Luft Flugrichtung) und Trail 8 m voraus.
// Nie tiefer als 0,8 m über dem Boden. C schaltet auf Fahrersicht. Bei Tricks zoomt sie leicht heran (wie Gipfelsturm),
// beim Manual zusätzlich etwas zur Seite, damit das gehobene Vorderrad im Profil zu sehen ist.
import * as THREE from 'three';

const V = new THREE.Vector3(), W = new THREE.Vector3(), F = new THREE.Vector3(), S = new THREE.Vector3(), L = new THREE.Vector3();
const FOV = 70;

export class ChaseCam {
  constructor(camera, terrain) {
    this.cam = camera; this.T = terrain;
    this.mode = 'chase';
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.init = false;
    this.zoom = 0; this.side = 0;
    this.dir = new THREE.Vector3(0, 0, -1); this.y = 0; this.dip = 0; this.dipV = 0; this.roll = 0; this.landT = 9;
  }
  /** Lage der Trick-Kamera: orbit fährt halb herum, side von der Seite, hero tief von vorn, bullet ganz herum */
  special(out, sp, p, F) {
    const u = sp.u, a0 = sp.a0;
    const at = (a, r, h) => out.set(p.x + Math.sin(a) * r, p.y + h, p.z + Math.cos(a) * r);
    const fa = Math.atan2(F.x, F.z);   // Winkel der Flugrichtung
    switch (sp.mode) {
      case 'orbit': return at(a0 + u * Math.PI * 1.1, 4.4, 1.1 - 0.5 * u);
      case 'side': return at(fa + Math.PI / 2 + (u - 0.5) * 0.5, 5.2, 0.5);
      case 'hero': return at(fa + 0.45 - u * 0.4, 5.0, -0.6 + 0.4 * u);
      default: return at(a0 + u * Math.PI * 2, 3.8, 0.6 + 0.4 * Math.sin(u * Math.PI));   // bullet
    }
  }
  toggle() { this.mode = this.mode === 'chase' ? 'fahrer' : 'chase'; this.init = false; this.egoInit = false; }

  /** Ego-Sicht: Augen im Helm (eye: Weltpunkt vom Fahrermodell), Blick weich aus Rahmen und Flugrichtung,
   *  Neigung halb mit der Schräglage, Lenker und Hände im Bild (nahe Schnittebene) */
  ego(dt, phys, eye) {
    const cam = this.cam;
    if (eye) V.copy(eye); else V.copy(phys.pos).addScaledVector(phys.frameUp, 0.62);
    // Blick: Rahmenrichtung, in der Luft halb zur Flugrichtung; Ruckeln aus Wurzeln geglättet
    F.copy(phys.frameFwd);
    const vl = phys.vel.length();
    if (!phys.grounded && vl > 3) F.lerp(W.copy(phys.vel).divideScalar(vl), 0.35).normalize();
    if (this.egoInit) this.egoDir.lerp(F, 1 - Math.exp(-dt * 9)).normalize(); else (this.egoDir = this.egoDir || new THREE.Vector3()).copy(F);
    // Augenhöhe ruhiger als der Kopf (Federung schlägt nicht ganz durch)
    this.egoY = this.egoInit ? this.egoY + (V.y - this.egoY) * (1 - Math.exp(-dt * 18)) : V.y;
    V.y = this.egoY;
    this.egoInit = true;
    cam.position.copy(V).addScaledVector(this.egoDir, 0.04);
    cam.lookAt(W.copy(cam.position).add(this.egoDir).addScaledVector(phys.frameUp, -0.36));
    const rl = phys.crashed <= 0 ? (phys.lean || 0) * 0.5 : 0;
    this.roll += (rl - this.roll) * (1 - Math.exp(-dt * 6));
    cam.rotateZ(-this.roll);
    const ks = Math.min(1, Math.max(0, (phys.speed - 6) / 10));
    const fov = 88 + 6 * ks;   // weit wie eine Actionkamera
    if (Math.abs(cam.fov - fov) > 0.05 || cam.near !== 0.05) { cam.fov = fov; cam.near = 0.05; cam.updateProjectionMatrix(); }
  }

  /** sp: Spezialtrick-Kamera { mode, u, a0 } mit Gewicht w (0 bis 1), sonst null; eye: Augenpunkt für die Ego-Sicht */
  update(dt, phys, line, sp = null, eye = null) {
    const p = phys.pos, cam = this.cam;
    // Ego-Sicht; beim Sturz und bei Spezialtricks übernimmt die Verfolgerkamera
    this.egoOn = this.mode === 'fahrer' && phys.crashed <= 0 && !(sp && sp.w > 0.05);
    if (this.egoOn) { this.ego(dt, phys, eye); this.init = false; return; }
    this.egoInit = false;
    if (cam.near !== 0.3) { cam.near = 0.3; cam.updateProjectionMatrix(); }
    // Blickrichtung: Fahrtrichtung (bei Tempo) gemischt mit dem Trail voraus
    const n = line.nearest(p.x, p.z), a = line.at(n.s + 8);   // line: Weg des Fahrers (auch Zweig)
    // in der Luft und bei Tempo folgt der Blick der Flugrichtung, nicht dem Rahmen (Drehungen und Whips)
    const vh = Math.hypot(phys.vel.x, phys.vel.z);
    if (vh > 2 && !phys.grounded) F.set(phys.vel.x / vh, 0, phys.vel.z / vh);
    else F.set(Math.sin(phys.heading), 0, -Math.cos(phys.heading));
    W.set(a.x - p.x, 0, a.z - p.z);
    if (W.lengthSq() > 1) F.lerp(W.normalize(), 0.4).normalize();
    // Richtung weich nachführen (kein Ruck bei Lenkkorrekturen und Wurzeln)
    if (this.init) this.dir.lerp(F, 1 - Math.exp(-dt * 4.5)).normalize(); else this.dir.copy(F);
    F.copy(this.dir);
    // Landung: Kamera sackt kurz mit ein und federt zurück
    const lt = phys.landT ?? 9;
    if (lt < this.landT && phys.lastLand) this.dipV -= Math.min(1.6, 0.15 + 0.13 * Math.max(0, phys.lastLand.impact || 0));
    this.landT = lt;
    for (let t = Math.min(dt, 0.5); t > 1e-6; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120);
      this.dipV += (-70 * this.dip - 13 * this.dipV) * h;
      this.dip = Math.max(-0.5, Math.min(0.3, this.dip + this.dipV * h));
    }
    // Trick: Manual, Flip, Drehung oder Pose in der Luft; rein schnell, raus langsam
    const man = phys.manual && phys.manualT > 0.2 && phys.crashed <= 0;
    const trick = man || (!phys.grounded && phys.airTime > 0.25 && phys.crashed <= 0 && (Math.abs(phys.pitchV) > 2 || Math.abs(phys.yawRate) > 3 || phys.pose > 0.3));
    const ez = (on, a, b) => 1 - Math.exp(-dt * (on ? a : b));
    this.zoom += ((trick ? 1 : 0) - this.zoom) * ez(trick, 5, 2.5);
    this.side += ((man ? 1 : 0) - this.side) * ez(man, 3, 2);
    const z = this.zoom;
    const want = V.copy(p).addScaledVector(F, -4.5 + 1.4 * z);
    want.x += F.z * 1.3 * this.side; want.z -= F.x * 1.3 * this.side;   // nach rechts versetzt
    // Höhe ruhiger als die Lage (Unebenheiten schlagen nicht durch)
    this.y = this.init ? this.y + (p.y + 1.8 - 0.5 * z - this.y) * (1 - Math.exp(-dt * 5)) : p.y + 1.8 - 0.5 * z;
    // Rütteln aus der Federung, nur bei Tempo spürbar
    const sv = phys.grounded && phys.crashed <= 0 ? ((phys.w[0].sv || 0) + (phys.w[1].sv || 0)) / 2 : 0;
    want.y = this.y + this.dip + Math.max(-0.05, Math.min(0.05, sv * 0.012)) * Math.min(1, phys.speed / 12);
    const k = this.init ? 1 - Math.exp(-dt * 6) : 1;
    this.pos.lerp(want, k);
    this.pos.y = want.y;
    const g = this.T.ground(this.pos.x, this.pos.z, this.pos.y) + 0.8;
    if (this.pos.y < g) this.pos.y = g;
    W.copy(p).addScaledVector(F, 6); W.y = p.y + 0.4 + this.dip * 0.5;
    this.look.lerp(W, this.init ? 1 - Math.exp(-dt * 8) : 1);
    this.init = true;
    cam.position.copy(this.pos);
    if (sp && sp.w > 0.001) {   // Spezialtrick: eigene Kamera um den Fahrer, weich eingeblendet
      this.special(S, sp, p, F);
      const g2 = this.T.ground(S.x, S.z, S.y) + 0.5;
      if (S.y < g2) S.y = g2;
      cam.position.lerp(S, sp.w);
      L.copy(this.look).lerp(p, sp.w);
      cam.lookAt(L);
    } else cam.lookAt(this.look);
    // leicht mit der Schräglage mitneigen
    const rl = phys.grounded && phys.crashed <= 0 ? (phys.lean || 0) * 0.12 : 0;
    this.roll += (rl - this.roll) * (1 - Math.exp(-dt * 4));
    cam.rotateZ(-this.roll);
    // Tempo: Bild weitet sich ab rund 25 km/h, bei 60 km/h um 14 Grad
    const ks = Math.min(1, Math.max(0, (phys.speed - 7) / 10));
    this.fovS = (this.fovS ?? 0) + (ks - (this.fovS ?? 0)) * (1 - Math.exp(-dt * 2));
    const fov = FOV - 8 * z + 14 * this.fovS * (1 - z) - (sp ? 6 * sp.w : 0);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
}

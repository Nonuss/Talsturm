// Trailkarte in der Hand: hängt an der Kamera, kommt gefaltet von unten rechts (aus der Tasche),
// klappt in der Mitte auf und wird gehalten; zu in umgekehrter Folge. Zwei Hände in Handschuhen halten die Ecken.
import * as THREE from 'three';
import { drawParkMap, drawCover, drawYou, MAP_W, MAP_H } from '../ui/parkmap.js';

const H = 0.5, W = (H * MAP_W) / MAP_H;   // Karte offen: 0,3 mal 0,5 m
const OPEN_T = 1.05, CLOSE_T = 0.6;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const seg = (a, t0, t1) => ease((a - t0) / (t1 - t0));

export class MapView {
  constructor(camera, line, lifts, pois = []) {
    Object.assign(this, { camera, line, lifts, pois });
    this.a = 0;   // 0 weg, 1 offen
    this.open = false;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.root.renderOrder = 10;
    camera.add(this.root);
    this.hold = new THREE.Group();   // Lage der Karte vor dem Auge
    this.root.add(this.hold);
    this.built = false;
    this.t = 0;
    this.drawT = 0;
  }

  /** Bilder und Netze erst beim ersten Öffnen (oder vorher im Leerlauf) bauen. */
  build() {
    if (this.built) return;
    this.built = true;
    this.base = drawParkMap(this.line, this.lifts, this.pois);
    this.cv = document.createElement('canvas');
    this.cv.width = MAP_W; this.cv.height = MAP_H;
    this.cv.getContext('2d').drawImage(this.base, 0, 0);
    const tex = new THREE.CanvasTexture(this.cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    this.tex = tex;
    const cover = new THREE.CanvasTexture(drawCover());
    cover.colorSpace = THREE.SRGBColorSpace;
    const mat = (map, color = 0xffffff) => new THREE.MeshBasicMaterial({ map, color, fog: false, toneMapped: false, depthTest: true });
    const plane = (u0, u1) => {
      const g = new THREE.PlaneGeometry(W / 2, H, 1, 1);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) < 0.5 ? u0 : u1);
      return g;
    };
    // linke Hälfte: rechte Kante am Falz (x = 0)
    this.left = new THREE.Group();
    const lf = new THREE.Mesh(plane(0, 0.5), mat(tex, 0xf2f2f2)); lf.position.x = -W / 4;
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(W / 2, H), mat(null, 0xd8d0c0)); lb.position.x = -W / 4; lb.rotation.y = Math.PI;
    this.left.add(lf, lb);
    // rechte Hälfte dreht um den Falz; Rückseite ist der Umschlag
    this.right = new THREE.Group();
    const rf = new THREE.Mesh(plane(0.5, 1), mat(tex, 0xf2f2f2)); rf.position.x = W / 4;
    const rb = new THREE.Mesh(new THREE.PlaneGeometry(W / 2, H), mat(cover)); rb.position.x = W / 4; rb.rotation.y = Math.PI;
    this.right.add(rf, rb);
    this.right.position.z = 0.0015;
    this.hold.add(this.left, this.right);
    for (const m of [lf, lb, rf, rb]) m.renderOrder = 10;
    // Hände: Handschuh mit Bündchen in Farnlicht, Daumen vorn auf dem Papier, Unterarm nach unten aus dem Bild
    const glove = new THREE.MeshStandardMaterial({ color: 0x23292b, roughness: 0.85, fog: false });
    const cuff = new THREE.MeshStandardMaterial({ color: 0xc6d64a, roughness: 0.7, fog: false });
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x1d3a28, roughness: 0.9, fog: false });
    const hand = (side) => {
      const g = new THREE.Group();
      // Finger und Handfläche hinter dem Papier, nur ein schmaler Rand schaut seitlich vor, der Daumen liegt vorn
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.026), glove); palm.position.set(-side * 0.004, -0.004, -0.016);
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.045, 4, 10), glove);
      thumb.position.set(-side * 0.008, 0.016, 0.011); thumb.rotation.z = side * 0.75;
      const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.045, 4, 10), glove); fingers.position.set(side * 0.027, 0.004, -0.004); fingers.rotation.z = side * 0.15;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.03, 12), cuff); band.position.set(side * 0.03, -0.055, -0.04); band.rotation.z = -side * 0.5;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.4, 12), sleeve); arm.position.set(side * 0.12, -0.23, 0.05); arm.rotation.z = -side * 0.5; arm.rotation.x = -0.55;
      for (const m of [palm, thumb, fingers, band, arm]) m.renderOrder = 11;
      g.add(palm, thumb, fingers, band, arm);
      return g;
    };
    this.handL = hand(-1); this.handL.position.set(-W / 2 + 0.03, -H / 2 + 0.06, 0);
    this.left.add(this.handL);
    this.handR = hand(1); this.handR.position.set(W / 2 - 0.03, -H / 2 + 0.06, 0);
    this.right.add(this.handR);
  }

  toggle() {
    this.open = !this.open;
    if (this.open) this.build();
    return this.open;
  }

  /** Ist die Karte zu sehen (auch während sie auf- oder zugeht)? */
  get shown() { return this.a > 0.001; }

  /** dt in echten Sekunden; you: { x, z, dx, dz } Position und Richtung für den Pfeil. */
  update(dt, you) {
    this.t += dt;
    this.a = Math.min(1, Math.max(0, this.a + (this.open ? dt / OPEN_T : -dt / CLOSE_T)));
    this.root.visible = this.a > 0.001;
    if (!this.root.visible) return;
    const a = this.a, cam = this.camera;
    // Abstand so, dass die offene Karte rund 90 % der Bildhöhe füllt
    const d = Math.max(cam.near + 0.12, H / (0.9 * 2 * Math.tan((cam.fov * Math.PI) / 360)));
    const rise = seg(a, 0, 0.5), unfold = seg(a, 0.38, 0.92), sway = Math.sin(this.t * 1.3) * 0.004;
    // gefaltet sitzt die Karte links vom Falz, deshalb um eine Viertelbreite nach rechts schieben
    const shift = (W / 4) * (1 - unfold);
    this.hold.position.set(shift + 0.16 * (1 - rise), -0.62 * (1 - rise) + sway - 0.01 * unfold, -d - 0.08 * (1 - rise));
    this.hold.rotation.set(-0.08 - 0.9 * (1 - rise), 0.25 * (1 - rise), -0.45 * (1 - rise) + sway * 2);
    this.right.rotation.y = -(Math.PI - 0.04) * (1 - unfold) - 0.06 * unfold;
    this.left.rotation.y = 0.05 * unfold;
    // Pfeil fünfmal je Sekunde neu
    this.drawT -= dt;
    if (you && this.drawT <= 0) {
      this.drawT = 0.2;
      drawYou(this.cv, this.base, you.x, you.z, you.dx, you.dz, 0.6 + 0.4 * Math.sin(this.t * 4));
      this.tex.needsUpdate = true;
    }
  }
}

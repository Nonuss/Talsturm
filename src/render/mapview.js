// Trailkarte in der Hand: hängt an der Kamera, kommt gefaltet von unten rechts (aus der Tasche),
// klappt in der Mitte auf und wird gehalten; zu in umgekehrter Folge. Zwei Hände in Handschuhen halten die Ecken.
// Pfeil des Spielers und Rahmen um eine Station sind eigene kleine Blätter, das große Bild wird nur einmal gezeichnet.
// pick() findet die Station unter dem Mauszeiger (Sprung zur Station in main.js).
import * as THREE from 'three';
import { drawParkMap, drawCover, drawYou, drawRahmen, MAP_W, MAP_H } from '../ui/parkmap.js';
import { youPoint, toMap, stationAt } from '../ui/maplayout.js';

const H = 0.5, W = (H * MAP_W) / MAP_H;   // Karte offen: 0,6 mal 0,5 m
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
    this.wahl = null;   // Station unter dem Mauszeiger
    this.ray = new THREE.Raycaster(); this.ndc = new THREE.Vector2();
  }

  /** Bilder und Netze erst beim ersten Öffnen (oder vorher im Leerlauf) bauen. */
  build() {
    if (this.built) return;
    this.built = true;
    const { cv, labels } = drawParkMap(this.line, this.lifts, this.pois);
    this.labels = labels;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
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
    this.seiten = [lf, rf];
    // Blätter über der Karte: Pfeil und ein Rahmen je Station
    const blatt = (bild, w, h, z) => {
      const t = new THREE.CanvasTexture(bild); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w / MAP_W * W, h / MAP_H * H), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
      m.renderOrder = 10.5; m.userData.z = z; m.visible = false;
      return m;
    };
    this.you = blatt(drawYou(), 112, 112, 0.0016);
    this.rahmen = new Map(labels.filter((l) => l.art === 'station').map((l) => {
      const w = l.box[2] - l.box[0] + 28, h = l.box[3] - l.box[1] + 28, m = blatt(drawRahmen(w, h), w, h, 0.0012);
      this._lege(m, (l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2);
      return [l.id, m];
    }));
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

  /** Blatt auf die Karte legen (Kartenpunkt), auf die Hälfte, zu der es gehört. */
  _lege(m, px, py) {
    const seite = px < MAP_W / 2 ? this.left : this.right;
    if (m.parent !== seite) seite.add(m);
    m.position.set((px / MAP_W - 0.5) * W, (0.5 - py / MAP_H) * H, m.userData.z);
  }

  /** Station unter dem Mauszeiger (x, y von -1 bis 1) oder null; merkt sie für den Rahmen. */
  pick(x, y) {
    this.wahl = null;
    if (!this.open || this.a < 0.9) return null;
    this.camera.updateMatrixWorld();
    this.ray.setFromCamera(this.ndc.set(x, y), this.camera);
    const h = this.ray.intersectObjects(this.seiten, false)[0];
    if (h) this.wahl = stationAt(this.labels, h.uv.x * MAP_W, (1 - h.uv.y) * MAP_H);
    return this.wahl;
  }

  /** Station zur Zahl 1 bis 5. */
  zahl(n) { return this.open && this.built ? this.labels.find((l) => l.art === 'station' && l.key === String(n)) || null : null; }

  toggle() {
    this.open = !this.open;
    this.wahl = null;
    if (this.open) this.build();
    return this.open;
  }

  /** Ist die Karte zu sehen (auch während sie auf- oder zugeht)? */
  get shown() { return this.a > 0.001; }

  /** dt in echten Sekunden; you: { x, z, dx, dz, path, s } Position und Richtung für den Pfeil. */
  update(dt, you) {
    this.t += dt;
    this.a = Math.min(1, Math.max(0, this.a + (this.open ? dt / OPEN_T : -dt / CLOSE_T)));
    this.root.visible = this.a > 0.001;
    if (!this.root.visible) return;
    const a = this.a, cam = this.camera;
    // Abstand so, dass die offene Karte rund 95 % der Bildhöhe (die Neigung macht sie unten größer) füllt, in schmalen Fenstern die Breite
    const tan = 2 * Math.tan((cam.fov * Math.PI) / 360), d = Math.max(cam.near + 0.12, H / (0.87 * tan), W / (0.97 * tan * cam.aspect));
    const rise = seg(a, 0, 0.5), unfold = seg(a, 0.38, 0.92), sway = Math.sin(this.t * 1.3) * 0.004;
    // gefaltet sitzt die Karte links vom Falz, deshalb um eine Viertelbreite nach rechts schieben
    const shift = (W / 4) * (1 - unfold);
    this.hold.position.set(shift + 0.16 * (1 - rise), -0.62 * (1 - rise) + sway + 0.012 * unfold, -d - 0.08 * (1 - rise));
    this.hold.rotation.set(-0.08 - 0.9 * (1 - rise), 0.25 * (1 - rise), -0.45 * (1 - rise) + sway * 2);
    this.right.rotation.y = -(Math.PI - 0.04) * (1 - unfold) - 0.06 * unfold;
    this.left.rotation.y = 0.05 * unfold;
    // Pfeil auf der gezeichneten Linie, Richtung wie auf der Karte
    if (you) {
      const [px, py] = youPoint(this.line, you), a = toMap(you.x, you.z), b = toMap(you.x + you.dx, you.z + you.dz);
      this._lege(this.you, px, py);
      this.you.rotation.z = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      this.you.scale.setScalar(1 + 0.08 * Math.sin(this.t * 4));
      this.you.visible = true;
    }
    for (const [id, m] of this.rahmen) m.visible = this.wahl?.id === id;
  }
}

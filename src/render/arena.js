// Slopestyle im Bild: Publikum am Band, Tribünen, Anzeigetafel, Jurystand und Banden. Lagen aus trail/courses/arena.js.
import * as THREE from 'three';
import { GuestView } from './guests.js';
import { PEOPLE_U } from './people.js';
import { arenaPlan, STUFEN, STUFE_H, STUFE_T, TRIB_L } from '../trail/courses/arena.js';
import { note } from '../game/contest.js';

const FONT = '"Big Shoulders Stencil Display", Impact, sans-serif', MARKEN = ['FARNHART', 'STEINKAR', 'KLAPOTETZ'];
const FARBE = [['#c6d64a', '#17211b'], ['#17211b', '#eee9dd'], ['#b5653a', '#eee9dd']];

function schild(text, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.font = `800 ${Math.round(h * 0.62)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class Arena {
  constructor(scene, line, plan, terrain, Q) {
    this.A = arenaPlan(line, plan, terrain); this.Q = Q; this.scene = scene; this.jubelT = 0;
    const root = this.root = new THREE.Group(), sh = Q.shadow > 0, box = new THREE.BoxGeometry(1, 1, 1);
    root.name = 'arena';
    const holz = new THREE.MeshLambertMaterial({ color: 0x9a7a55 }), dunkel = new THREE.MeshLambertMaterial({ color: 0x17211b }), farn = new THREE.MeshLambertMaterial({ color: 0xc6d64a }), brett = new THREE.MeshLambertMaterial({ color: 0x6f5539 });
    const teil = (g, m, sx, sy, sz, x, y, z) => { const o = new THREE.Mesh(box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
    const platz = (k, y = k.y) => { const g = new THREE.Group(); g.position.set(k.x, y, k.z); g.rotation.y = -k.heading; root.add(g); return g; };
    for (const S of this.A.stands) {
      const g = platz(S), T = STUFEN * STUFE_T;
      for (let r = 0; r < STUFEN; r++) {
        const h = (r + 1) * STUFE_H;
        teil(g, holz, STUFE_T, 0.1, TRIB_L, S.side * (r + 0.5) * STUFE_T, h - 0.05, 0);
        teil(g, r ? brett : farn, 0.06, h + 2.5, TRIB_L, S.side * r * STUFE_T, h / 2 - 1.3, 0);
      }
      for (const z of [-TRIB_L / 2, TRIB_L / 2]) teil(g, dunkel, T, 0.08, 0.08, S.side * T / 2, STUFEN * STUFE_H + 1, z);
      teil(g, farn, 0.08, 0.35, TRIB_L, S.side * T, STUFEN * STUFE_H + 1, 0);
      for (const z of [-TRIB_L / 2, 0, TRIB_L / 2]) teil(g, dunkel, 0.1, STUFEN * STUFE_H + 3.6, 0.1, S.side * T, (STUFEN * STUFE_H + 1) / 2 - 1.2, z);
    }
    // Jury: Podest mit Pult und Dach
    const j = platz(this.A.jury);
    teil(j, holz, 2.2, 0.6, 4.4, 0.2, 0.3, 0); teil(j, dunkel, 0.5, 1, 3.8, -0.65, 1.1, 0); teil(j, farn, 2.6, 0.1, 4.8, 0.2, 3.1, 0);
    for (const x of [-0.95, 1.25]) for (const z of [-2.2, 2.2]) teil(j, dunkel, 0.08, 4, 0.08, x, 1.2, z);
    const jt = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6), new THREE.MeshBasicMaterial({ map: schild('JURY', 384, 96, '#eee9dd', '#17211b') }));
    jt.position.set(-0.92, 1.15, 0); jt.rotation.y = -Math.PI / 2; j.add(jt);
    // Banden: eine Instanz-Gruppe je Marke
    MARKEN.forEach((n, i) => {
      const B = this.A.banden.filter((b) => b.marke === i), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 0.72), new THREE.MeshLambertMaterial({ map: schild(n, 512, 108, ...FARBE[i]), side: THREE.DoubleSide }), B.length);
      const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
      B.forEach((b, q) => { const v = line.at(b.s + 1), w = line.at(b.s - 1); o.position.set(b.x, b.y + 0.5, b.z); o.rotation.set(0, -b.heading - b.side * Math.PI / 2, Math.atan2(v.y - w.y, 2) * -b.side); o.updateMatrix(); im.setMatrixAt(q, o.matrix); });
      im.frustumCulled = false; root.add(im);
    });
    // Anzeigetafel
    const s = platz(this.A.screen), c = this.cv = document.createElement('canvas'); c.width = 640; c.height = 360;
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    teil(s, dunkel, 8.4, 4.9, 0.3, 0, 5, -0.2);
    for (const x of [-3.4, 3.4]) teil(s, dunkel, 0.28, 6, 0.28, x, 1, -0.2);
    const bild = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); bild.position.set(0, 5, 0); s.add(bild);
    this.tafel('SLOPESTYLE', 'Sechs Sprünge');
    scene.add(root);
  }
  /** Schrift der Anzeigetafel: groß und klein. */
  tafel(gross, klein = '') {
    const g = this.cv.getContext('2d');
    g.fillStyle = '#17211b'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#c6d64a'; g.fillRect(0, 0, 640, 14);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#eee9dd'; let f = 190; do g.font = `800 ${f -= 6}px ${FONT}`; while (g.measureText(gross).width > 590 && f > 40);
    g.fillText(gross, 320, 165);
    g.fillStyle = '#c6d64a'; f = 58; do g.font = `800 ${f -= 2}px ${FONT}`; while (g.measureText(klein).width > 590 && f > 20);
    g.fillText(klein, 320, 300); this.tex.needsUpdate = true;
  }
  note(c, summe) { this.tafel(note(c.note), c.text); this.zurueck = 3; this.summe = summe; if (c.note > 4) this.jubelT = 1 + c.note * 0.3; }
  leute(parts) { this.view = new GuestView(parts, { groups: this.A.groups, knocked: [] }, { list: [], update() {} }, [], this.Q, this.Q.shadow > 0); this.root.add(this.view.group); }
  update(dt, camera) {
    this.jubelT = Math.max(0, this.jubelT - dt);
    const U = PEOPLE_U.uJubel; U.value += (Math.min(1, this.jubelT) - U.value) * (1 - Math.exp(-dt * 6));
    if (this.zurueck > 0 && (this.zurueck -= dt) <= 0) this.tafel(note(this.summe), 'Punkte');
    this.view?.update(dt, camera, null);
  }
}

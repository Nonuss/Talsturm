// Arbeiter im Scirotrail (Lage und Zustand aus trail/park/crew.js), seit v26 als Menschen mit Skelett (render/people.js):
// gehen mit schwingenden Armen und Beinen, rechen, schaufeln, bedienen oder schauen; angefahren fallen sie um.
import * as THREE from 'three';
import { skinnedPerson } from './people.js';
import { fabricPatch } from './fabric.js';

const WOOD = 0x8a6a45, METAL = 0x8e9396;

/** Rechen, Schaufel oder Tablett; Ursprung in der Hand. */
function toolFor(act, shadow) {
  const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const mats = {}, part = (geo, c, r, sx, sy, sz, x, y, z) => {
    const o = new THREE.Mesh(geo, mats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: r }));
    o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = shadow; g.add(o);
  };
  if (act === 'rechen' || act === 'schaufeln') {
    part(cyl, WOOD, 0.8, 0.034, 1.55, 0.034, 0, -0.12, 0);
    if (act === 'rechen') { part(box, METAL, 0.4, 0.5, 0.035, 0.04, 0, -0.88, 0); for (let i = -4; i <= 4; i++) part(box, METAL, 0.4, 0.014, 0.09, 0.014, i * 0.055, -0.93, 0.02); }
    else part(box, METAL, 0.35, 0.23, 0.3, 0.025, 0, -0.98, 0.03);
  } else {
    part(cyl, METAL, 0.3, 0.38, 0.014, 0.38, 0, 0.03, 0.12);
    for (const [dx, dz] of [[-0.09, 0.16], [0.08, 0.07]]) { part(cyl, 0xe0a53c, 0.2, 0.07, 0.14, 0.07, dx, 0.11, dz); part(cyl, 0xf4f0e4, 0.6, 0.072, 0.03, 0.072, dx, 0.19, dz); }
  }
  return g;
}

export class CrewView {
  constructor(parts, crew, shadow = true, low = false) {
    this.crew = crew;
    this.group = new THREE.Group();
    this.group.name = 'Arbeiter';
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => fabricPatch(sh, 'color.a');
    mat.customProgramCacheKey = () => 'arbeiter-stoff';
    this.figs = crew.list.map((w) => {
      const { mesh, bones } = skinnedPerson(parts, w.kind, 900 + w.id, mat, low), root = new THREE.Group(), body = new THREE.Group();
      mesh.castShadow = shadow; mesh.receiveShadow = true;
      body.add(mesh); root.add(body); this.group.add(root);
      const tool = w.act === 'schauen' ? null : toolFor(w.act, shadow);
      if (tool) { tool.position.set(0, -0.06, 0.04); bones.HandR.add(tool); }
      return { w, root, body, B: bones, tool };
    });
  }

  /** Haltung je Bild; cam: Kamera (fern nicht zeichnen). */
  update(cam) {
    const t = performance.now() / 1000;
    for (const { w, root, body, B, tool } of this.figs) {
      const far = cam && Math.hypot(cam.position.x - w.x, cam.position.z - w.z) > 220;
      root.visible = !far;
      if (far) continue;
      root.position.set(w.x, w.y, w.z);
      root.rotation.y = w.heading;
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
      for (const n in B) B[n].rotation.set(0, 0, 0);
      const set = (n, x, y = 0, z = 0) => B[n].rotation.set(x, y, z), arms = (l, lf, r, rf) => { set('UpperArmL', l, 0, 0.08); set('ForeArmL', lf); set('UpperArmR', r, 0, -0.08); set('ForeArmR', rf); };
      /** Werkzeug unabhängig von der Armhaltung kippen: Winkel gegen die Senkrechte. */
      const tilt = (a) => { if (tool) tool.rotation.x = a - B.UpperArmR.rotation.x - B.ForeArmR.rotation.x - B.Spine.rotation.x - B.Chest.rotation.x; };
      if (w.down > 0 || w.fall >= 0) {
        // umfallen in Fahrtrichtung des Rads: um die Füße kippen, Arme hoch, Knie leicht gebeugt
        const rel = Math.atan2(w.fx, w.fz) - w.heading, a = w.down * Math.PI / 2 * 0.97;
        body.rotation.x = a * Math.cos(rel); body.rotation.z = -a * Math.sin(rel);
        body.position.y = 0.1 * w.down;
        arms(-2.1 * w.down, -0.5 * w.down, -1.7 * w.down, -0.8 * w.down);
        set('ThighL', -0.45 * w.down); set('ShinL', 0.7 * w.down); set('ThighR', -0.15 * w.down); set('ShinR', 0.4 * w.down); set('Neck', -0.2 * w.down);
        continue;
      }
      if (w.moving) {
        const p = Math.sin(w.gait * Math.PI), q = Math.cos(w.gait * Math.PI), knee = (x) => 0.12 + 0.75 * Math.max(0, x) ** 1.5;
        set('ThighL', 0.46 * p - 0.08); set('ThighR', -0.46 * p - 0.08);
        set('ShinL', knee(-q)); set('ShinR', knee(q));
        set('FootL', -0.12 * p); set('FootR', 0.12 * p);
        B.Hips.rotation.y = 0.07 * p; B.Chest.rotation.y = -0.1 * p; B.Neck.rotation.y = 0.04 * p;
        body.position.y = -0.02 + 0.022 * Math.abs(q);
        arms(-0.4 * p, -0.3, 0.4 * p, -0.3);
        if (w.act === 'bedienen') { set('UpperArmR', -0.3, 0, -0.1); set('ForeArmR', -1.35); tilt(0); }
        else if (tool) { set('UpperArmR', -0.15, 0, -0.1); set('ForeArmR', -1.5); tilt(-2.5); }   // Werkzeug geschultert
        continue;
      }
      const k = w.work;
      if (w.act === 'rechen') {
        const r = Math.sin(k * 2.4);
        set('Spine', 0.22); set('Chest', 0.18, 0.12 * r); set('Neck', 0.25);
        arms(-1.0 + 0.3 * r, -0.55, -0.75 + 0.35 * r, -0.45); tilt(0.62 - 0.22 * r);
        set('ThighL', -0.25); set('ShinL', 0.35); set('ThighR', 0.12); set('ShinR', 0.2); body.position.y = -0.03;
      } else if (w.act === 'schaufeln') {
        const r = 0.5 - 0.5 * Math.cos(k * 1.7);
        set('Spine', 0.15 + 0.3 * r); set('Chest', 0.1 + 0.2 * r, 0.25 * (1 - r)); set('Neck', 0.2);
        arms(-0.75 - 0.35 * r, -0.65, -0.35 - 0.45 * r, -0.5); tilt(0.75 - 0.45 * r);
        set('ThighL', -0.35 * r - 0.15); set('ShinL', 0.55 * r + 0.2); set('ThighR', -0.1 * r + 0.12); set('ShinR', 0.4 * r + 0.1); body.position.y = -0.02 - 0.05 * r;
      } else if (w.act === 'bedienen') {
        set('Spine', 0.14 * Math.max(0, Math.sin(k * 1.3))); set('Neck', 0.12, 0.35 * Math.sin(k * 0.7));
        arms(-0.1, -0.35, -0.3, -1.35); tilt(0);
      } else {
        // schauen: Kopf dreht langsam, Arme verschränkt
        set('Neck', 0, 0.75 * Math.sin(k * 0.5 + w.id)); set('Spine', -0.02, 0.1 * Math.sin(k * 0.5 + w.id));
        set('UpperArmL', -0.55, 0.35, 0.05); set('ForeArmL', -1.35, -0.6, 0.6); set('UpperArmR', -0.62, -0.35, -0.05); set('ForeArmR', -1.35, 0.6, -0.6);
        set('ThighR', 0, 0, -0.05); set('ThighL', 0, 0, 0.05);
      }
      body.position.y += 0.004 * Math.sin(t * 1.7 + w.id);   // atmen
    }
  }
}

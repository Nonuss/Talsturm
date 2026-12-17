// Scirotrail Stufe 4: Arbeiter als Figuren aus Grundkörpern (Lage und Zustand aus trail/park/crew.js).
// Gehen mit schwingenden Armen und Beinen, an den Enden rechen, schaufeln, bedienen oder schauen; angefahren fallen sie um.
import * as THREE from 'three';

const CLOTH = {
  bau: { top: 0xff6a13, shirt: 0x34413a, legs: 0x3a3f3c, hat: 0xf2c230, stripe: 0xd9dcd6 },     // Warnweste, Bauhelm
  lift: { top: 0x1d3a28, shirt: 0x1d3a28, legs: 0x2b2f2d, hat: 0xc6d64a, stripe: 0xc6d64a },    // Jacke des Parks in Farnlicht
  kellner: { top: 0xeeeae0, shirt: 0xeeeae0, legs: 0x1e1f21, hat: null, stripe: 0x2a2623 },     // weißes Hemd, Schürze
};
const SKIN = 0xc99a78, BOOT = 0x2a2420, WOOD = 0x8a6a45, METAL = 0x8e9396;

export class CrewView {
  /** crew: Crew aus trail/park/crew.js; shadow: Schatten werfen. */
  constructor(crew, shadow = true) {
    this.crew = crew;
    this.group = new THREE.Group();
    this.group.name = 'Arbeiter';
    const mat = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const M = {}; const m = (c, r) => (M[c + '|' + r] ??= mat(c, r));
    const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), ball = new THREE.SphereGeometry(0.5, 14, 10);
    const cap = new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const part = (g, c, sx, sy, sz, x, y, z, parent, r) => {
      const o = new THREE.Mesh(g, m(c, r)); o.scale.set(sx, sy, sz); o.position.set(x, y, z);
      o.castShadow = shadow; parent.add(o); return o;
    };
    this.figs = crew.list.map((w) => {
      const C = CLOTH[w.kind];
      const root = new THREE.Group(), body = new THREE.Group();
      root.add(body);
      // Beine: Drehpunkt an der Hüfte
      const legs = [-1, 1].map((sd) => {
        const hip = new THREE.Group(); hip.position.set(sd * 0.1, 0.92, 0); body.add(hip);
        part(box, C.legs, 0.15, 0.86, 0.17, 0, -0.43, 0, hip);
        part(box, BOOT, 0.15, 0.11, 0.28, 0, -0.87, 0.05, hip, 0.7);
        return hip;
      });
      // Rumpf mit Weste oder Jacke, Streifen
      const torso = new THREE.Group(); torso.position.set(0, 0.92, 0); body.add(torso);
      part(box, C.shirt, 0.36, 0.62, 0.22, 0, 0.31, 0, torso);
      part(box, C.top, 0.39, 0.5, 0.25, 0, 0.33, 0, torso, w.kind === 'bau' ? 0.55 : 0.85);
      if (w.kind !== 'kellner') { part(box, C.stripe, 0.4, 0.045, 0.26, 0, 0.22, 0, torso, 0.3); part(box, C.stripe, 0.4, 0.045, 0.26, 0, 0.38, 0, torso, 0.3); }
      else part(box, C.stripe, 0.34, 0.5, 0.02, 0, 0.0, 0.12, torso);   // Schürze
      // Kopf, Helm oder Kappe
      const head = new THREE.Group(); head.position.set(0, 0.68, 0); torso.add(head);
      part(cyl, SKIN, 0.1, 0.1, 0.1, 0, 0.0, 0, head);
      part(ball, SKIN, 0.21, 0.24, 0.22, 0, 0.14, 0, head);
      if (C.hat) {
        part(cap, C.hat, 0.25, 0.2, 0.26, 0, 0.2, 0, head, 0.5);
        part(cyl, C.hat, w.kind === 'bau' ? 0.3 : 0.14, 0.02, w.kind === 'bau' ? 0.31 : 0.12, 0, 0.2, w.kind === 'bau' ? 0 : 0.12, head, 0.5);
      } else part(cap, 0x3b2a1f, 0.22, 0.12, 0.23, 0, 0.21, -0.01, head);   // Haare
      // Arme: Drehpunkt an der Schulter
      const arms = [-1, 1].map((sd) => {
        const sh = new THREE.Group(); sh.position.set(sd * 0.24, 0.56, 0); torso.add(sh);
        part(box, w.kind === 'kellner' ? C.shirt : C.top, 0.11, 0.34, 0.12, 0, -0.17, 0, sh);
        const fore = new THREE.Group(); fore.position.set(0, -0.34, 0); sh.add(fore);
        part(box, w.kind === 'bau' ? C.shirt : C.top, 0.1, 0.3, 0.1, 0, -0.15, 0, fore);
        part(ball, SKIN, 0.09, 0.1, 0.09, 0, -0.33, 0, fore);
        return { sh, fore };
      });
      // Werkzeug in der rechten Hand: Rechen, Schaufel oder Tablett
      let tool = null;
      if (w.act === 'rechen' || w.act === 'schaufeln') {
        tool = new THREE.Group(); tool.position.set(0, -0.33, 0); arms[1].fore.add(tool);
        part(cyl, WOOD, 0.035, 1.5, 0.035, 0, 0, 0, tool, 0.8);
        if (w.act === 'rechen') { part(box, METAL, 0.5, 0.04, 0.05, 0, -0.75, 0, tool, 0.4); for (let i = -4; i <= 4; i++) part(box, METAL, 0.015, 0.1, 0.015, i * 0.055, -0.8, 0.02, tool, 0.4); }
        else part(box, METAL, 0.24, 0.3, 0.03, 0, -0.85, 0.04, tool, 0.35);
      } else if (w.act === 'bedienen') {
        tool = new THREE.Group(); tool.position.set(0, -0.33, 0.12); arms[1].fore.add(tool);
        part(cyl, METAL, 0.36, 0.015, 0.36, 0, 0, 0, tool, 0.3);
        for (const [dx, dz] of [[-0.08, 0.04], [0.08, -0.03]]) part(cyl, 0xe8b850, 0.07, 0.16, 0.07, dx, 0.08, dz, tool, 0.2);   // zwei Gläser
      }
      this.group.add(root);
      return { w, root, body, legs, torso, head, arms, tool };
    });
  }

  /** Haltung je Bild; cam: Kamera (fern nicht zeichnen). */
  update(cam) {
    const t = performance.now() / 1000;
    for (const F of this.figs) {
      const { w, root, body, legs, torso, head, arms, tool } = F;
      const far = cam && Math.hypot(cam.position.x - w.x, cam.position.z - w.z) > 220;
      root.visible = !far;
      if (far) continue;
      root.position.set(w.x, w.y, w.z);
      root.rotation.y = w.heading;
      // zurücksetzen
      torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
      for (const L of legs) L.rotation.set(0, 0, 0);
      for (const A of arms) { A.sh.rotation.set(0, 0, 0); A.fore.rotation.set(0, 0, 0); }
      if (tool) tool.rotation.set(0, 0, 0);
      if (w.down > 0 || w.fall >= 0) {
        // umfallen in Fahrtrichtung des Rads: um die Füße kippen, Arme hoch
        const rel = Math.atan2(w.fx, w.fz) - w.heading, fwd = Math.cos(rel), side = Math.sin(rel), a = w.down * Math.PI / 2 * 0.97;
        body.rotation.x = a * fwd; body.rotation.z = -a * side;
        body.position.y = 0.06 * w.down;
        for (const A of arms) { A.sh.rotation.x = -2.2 * w.down; A.sh.rotation.z = (A === arms[0] ? 0.6 : -0.6) * w.down; }
        legs[0].rotation.x = -0.4 * w.down; legs[1].rotation.x = 0.25 * w.down;
        continue;
      }
      if (w.moving) {
        const p = Math.sin(w.gait * Math.PI), q = Math.abs(Math.cos(w.gait * Math.PI));
        legs[0].rotation.x = 0.42 * p; legs[1].rotation.x = -0.42 * p;
        arms[0].sh.rotation.x = -0.35 * p; arms[1].sh.rotation.x = 0.35 * p;
        arms[0].fore.rotation.x = arms[1].fore.rotation.x = -0.25;
        body.position.y = 0.025 * q;
        if (w.act === 'bedienen') { arms[1].sh.rotation.x = -0.35; arms[1].fore.rotation.x = -1.35; }
        else if (tool) { arms[1].sh.rotation.x = -0.2; arms[1].fore.rotation.x = -0.6; tool.rotation.x = 1.0; }   // Werkzeug geschultert
        continue;
      }
      // Arbeit an den Enden
      const k = w.work;
      if (w.act === 'rechen') {
        const r = Math.sin(k * 2.4);
        torso.rotation.x = 0.28;
        arms[0].sh.rotation.x = -0.75 + 0.35 * r; arms[1].sh.rotation.x = -0.55 + 0.35 * r;
        arms[0].fore.rotation.x = arms[1].fore.rotation.x = -0.5;
        if (tool) tool.rotation.x = 0.75 - 0.2 * r;
      } else if (w.act === 'schaufeln') {
        const r = 0.5 - 0.5 * Math.cos(k * 1.7);
        torso.rotation.x = 0.2 + 0.45 * r;
        arms[0].sh.rotation.x = arms[1].sh.rotation.x = -0.5 - 0.6 * r;
        arms[0].fore.rotation.x = arms[1].fore.rotation.x = -0.4;
        if (tool) tool.rotation.x = 0.9 - 0.5 * r;
        legs[0].rotation.x = 0.25; legs[1].rotation.x = -0.1;
      } else if (w.act === 'bedienen') {
        arms[1].sh.rotation.x = -0.35; arms[1].fore.rotation.x = -1.35;
        torso.rotation.x = 0.12 * Math.max(0, Math.sin(k * 1.3));
      } else {
        // schauen: Kopf dreht langsam, Arme verschränkt
        head.rotation.y = 0.7 * Math.sin(k * 0.5 + w.id);
        arms[0].sh.rotation.x = arms[1].sh.rotation.x = -0.35;
        arms[0].fore.rotation.x = arms[1].fore.rotation.x = -1.5;
        arms[0].fore.rotation.y = 0.4; arms[1].fore.rotation.y = -0.4;
      }
      body.position.y += 0.004 * Math.sin(t * 1.7 + w.id);   // atmen
    }
  }
}

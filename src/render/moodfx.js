// Was die Stimmungen in die Welt bringen: Stirnlampe und Glühwürmchen in der Nacht, Laternen am Trail, Regen.
import * as THREE from 'three';

const hash = (v) => { const t = Math.sin(v * 12.9898 + 78.233) * 43758.5453; return t - Math.floor(t); };

/** Stirnlampe: Lichtkegel vom Helm in Blickrichtung, dazu ein schwaches Nahlicht für Lenker und Hände. */
export class Lampe {
  constructor(scene) {
    this.spot = new THREE.SpotLight(0xfff0d8, 30, 120, 0.62, 1, 0.95);
    this.nah = new THREE.PointLight(0xffe4c0, 1.3, 7, 2);
    scene.add(this.spot, this.spot.target, this.nah);
    this.dir = new THREE.Vector3(0, 0, -1); this.v = new THREE.Vector3();
  }
  /** eye: Lage der Lampe, dir: Blickrichtung (wird geglättet), an: im Lift und auf der Karte aus. */
  update(eye, dir, dt, an) {
    this.spot.visible = this.nah.visible = an;
    this.dir.lerp(dir, 1 - Math.exp(-dt * 9)).normalize();
    this.spot.position.copy(eye); this.spot.position.y += 0.12;
    this.spot.target.position.copy(eye).addScaledVector(this.dir, 12); this.spot.target.position.y += 1.6;   // Kegel etwas über den Blick, sonst brennt nur der Boden vor dem Rad
    this.nah.position.copy(eye).addScaledVector(this.dir, 0.4); this.nah.position.y += 0.5;
  }
}

const SPRITE_VS = `attribute vec4 aK; varying float vA; uniform float uScale; uniform float uTime; uniform float uWeit;
void main(){ vec3 p = position; float t = uTime * (0.35 + aK.y * 0.4) + aK.x * 40.0;
  p += vec3(sin(t), 0.45 * sin(t * 1.7 + 2.0), cos(t * 0.8)) * aK.z;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = -mv.z;
  float puls = aK.z > 0.0 ? smoothstep(0.15, 0.9, sin(uTime * (0.9 + aK.y) + aK.x * 60.0)) : 1.0;
  vA = puls * smoothstep(0.4, 2.0, d) * (1.0 - smoothstep(uWeit * 0.7, uWeit, d)) ;
  gl_PointSize = clamp(aK.w * uScale / max(0.1, d), 1.5, 220.0); gl_Position = projectionMatrix * mv; }`;
const SPRITE_FS = `varying float vA; uniform vec3 uCol;
void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float g = exp(-d * d * 7.0) * 0.55 + exp(-d * d * 60.0); gl_FragColor = vec4(uCol * g * vA, 1.0); }`;
export const leuchtMat = (col, weit = 80) => new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 }, uTime: { value: 0 }, uWeit: { value: weit }, uCol: { value: new THREE.Color().setRGB(...col) } },
  vertexShader: SPRITE_VS, fragmentShader: SPRITE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

/** Glühwürmchen: wenige Punkte um den Fahrer, wandern mit (wer hinten herausfällt, kommt vorn wieder). */
export class Gluehen {
  constructor(scene, terrain, n = 130) {
    this.n = n; this.terrain = terrain; this.R = 38;
    this.pos = new Float32Array(n * 3).fill(1e6);
    const k = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) k.set([hash(i + 1), hash(i * 3.1 + 2), 0.5 + hash(i * 1.7) * 0.9, 0.16 + hash(i * 5.3) * 0.12], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aK', new THREE.BufferAttribute(k, 4));
    this.mat = leuchtMat([0.75, 1, 0.28]);
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
    scene.add(this.mesh); this.i = 0;
  }
  update(cam, time, scale) {
    this.mat.uniforms.uTime.value = time % 1000; this.mat.uniforms.uScale.value = scale;
    const { pos, R, n } = this; let neu = false;
    for (let j = 0; j < 26; j++) {   // je Bild nur ein Teil, das reicht bei jedem Tempo
      const i = this.i = (this.i + 1) % n, o = i * 3, dx = pos[o] - cam.x, dz = pos[o + 2] - cam.z;
      if (dx * dx + dz * dz < R * R * 1.3) continue;
      const a = Math.random() * 6.283, r = R * Math.sqrt(0.1 + 0.9 * Math.random()), x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r;
      pos[o] = x; pos[o + 2] = z; pos[o + 1] = this.terrain.height(x, z) + 0.5 + Math.random() * 1.6; neu = true;
    }
    if (neu) this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

/** Plätze der Laternen eines Trailstücks: alle 14 m abwechselnd links und rechts, 0,9 m neben dem Fahrbereich. */
export function laternenPlaetze(line, s0, s1) {
  const out = [];
  for (let i = Math.floor(s0 / 14); i * 14 < s1; i++) {
    const s = i * 14 + 9, p = line.at(s), side = i % 2 ? 1 : -1, u = side * (p.width / 2 + 0.9);
    if (s < s0 || s >= s1 || (line.features || []).some((f) => s > f.s0 - 2 && s < f.s1 + 2)) continue;   // nie an Sprüngen und Stegen
    out.push({ x: p.x + Math.cos(p.heading) * u, z: p.z + Math.sin(p.heading) * u, cx: p.x, cz: p.z, side });
  }
  return out;
}

/** Laternen der Nacht: Pfosten, warmes Glas, Lichtschein in der Luft und Lichtfleck am Boden (kein echtes Licht, kostet fast nichts). */
export class Laternen {
  constructor(terrain) {
    this.terrain = terrain;
    this.gPost = new THREE.CylinderGeometry(0.035, 0.045, 1.25, 6).translate(0, 0.625, 0);
    this.gGlas = new THREE.CylinderGeometry(0.085, 0.07, 0.2, 8).translate(0, 1.34, 0);
    this.gDach = new THREE.ConeGeometry(0.13, 0.1, 8).translate(0, 1.49, 0);
    this.mPost = new THREE.MeshLambertMaterial({ color: 0x4a3828 }); this.mDach = new THREE.MeshLambertMaterial({ color: 0x1c1d1f });
    this.mGlas = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.2, 1.25, 0.5) });
    this.mSchein = leuchtMat([1, 0.55, 0.2], 420);
    // Lichtfleck: Netz folgt dem Boden, Farbe je Eckpunkt fällt nach außen ab
    this.mFleck = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    for (const g of [this.gPost, this.gGlas, this.gDach]) g.userData.shared = true;
  }
  build(line, s0, s1) {
    const L = laternenPlaetze(line, s0, s1).filter((l) => { l.y = this.terrain.height(l.x, l.z); return Number.isFinite(l.y); });
    const g = new THREE.Group(); if (!L.length) return g;
    const m = new THREE.Matrix4();
    for (const [geo, mat] of [[this.gPost, this.mPost], [this.gGlas, this.mGlas], [this.gDach, this.mDach]]) {
      const im = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach((l, i) => im.setMatrixAt(i, m.makeTranslation(l.x, l.y - 0.05, l.z)));
      im.computeBoundingSphere(); g.add(im);
    }
    const p = new Float32Array(L.length * 3), k = new Float32Array(L.length * 4);
    L.forEach((l, i) => { p.set([l.x, l.y + 1.32, l.z], i * 3); k.set([hash(l.x), hash(l.z), 0, 2.6], i * 4); });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); pg.setAttribute('aK', new THREE.BufferAttribute(k, 4));
    const pts = new THREE.Points(pg, this.mSchein); pts.renderOrder = 6; g.add(pts);
    const P = [], C = [], I = [], ringe = [0, 0.7, 1.5, 2.6, 4.2, 6.5], n = 14;
    for (const l of L) {
      const b = P.length / 3;
      ringe.forEach((r, j) => { const f = Math.pow(1 - r / 6.5, 2) * 0.5; for (let a = 0; a < n; a++) { const x = l.x + Math.cos(a / n * 6.2832) * r, z = l.z + Math.sin(a / n * 6.2832) * r; P.push(x, this.terrain.height(x, z) + 0.1, z); C.push(f, f * 0.52, f * 0.19); } if (j) for (let a = 0; a < n; a++) { const i0 = b + (j - 1) * n + a, i1 = b + (j - 1) * n + (a + 1) % n, o0 = i0 + n, o1 = i1 + n; I.push(i0, i1, o0, i1, o1, o0); } });
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); fg.setIndex(I); fg.computeBoundingSphere();
    const fl = new THREE.Mesh(fg, this.mFleck); fl.renderOrder = 2; g.add(fl);
    return g;
  }
}

/** Regen: Striche in einem Würfel um die Kamera, ganz im Shader; bei Tempo kommen sie schräg entgegen. */
export class Regen {
  constructor(scene, n) {
    const p = new Float32Array(n * 12), e = new Float32Array(n * 8), I = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const x = Math.random(), y = Math.random(), z = Math.random();
      for (let j = 0; j < 4; j++) { p.set([x, y, z], (i * 4 + j) * 3); e.set([j & 1 ? 1 : -1, j >> 1], (i * 4 + j) * 2); }
      I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uNah: { value: 0.7 }, uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color().setRGB(0.72, 0.78, 0.84) } },
      vertexShader: `attribute vec2 aE; varying float vA; varying float vX; uniform float uTime; uniform float uNah; uniform vec3 uCam; uniform vec3 uVel;
        void main(){ vec3 B = vec3(26.0, 18.0, 26.0); vec3 fall = vec3(1.2, -11.0 - 3.0 * fract(position.x * 91.7), 0.6);
          vec3 w = mod(position * B + fall * uTime - uCam, B) - B * 0.5 + uCam;
          vec3 rel = fall - uVel; vec3 d = normalize(rel); w -= d * aE.y * (0.16 + length(rel) * 0.022);
          vec3 s = normalize(cross(d, w - uCam)); float D = distance(w, uCam);
          w += s * aE.x * (0.0022 + D * 0.00045); vX = aE.x;
          vA = smoothstep(uNah, uNah + 1.8, D) * (1.0 - smoothstep(9.0, 13.0, D)) * (1.0 - aE.y * 0.8);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: 'varying float vA; varying float vX; uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol, vA * (1.0 - vX * vX) * 0.42); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh);
    this.vel = this.mat.uniforms.uVel.value;
  }
  /** innen: in der Liftkabine fällt der Regen nur draußen. */
  update(cam, vel, time, dt, innen = false) {
    this.mat.uniforms.uNah.value = innen ? 3 : 0.7;
    this.mat.uniforms.uTime.value = time % 600; this.mat.uniforms.uCam.value.copy(cam);
    if (vel) this.vel.lerp(vel, 1 - Math.exp(-dt * 6));
  }
}

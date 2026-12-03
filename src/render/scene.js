// Graumodell der Trail-Welt: Licht, Himmel, Nebel, Trail-Streifen und Gelände in Stücken von 64 m,
// Bäume als Kegel, Schilder an Abschnittsanfängen und Gabelungen, Holzstege als Bretter.
import * as THREE from 'three';
import { Q } from '../quality.js';
import { buildTrailStrip, buildTerrainChunk } from './terrainmesh.js';

const CHUNK = 64, BACK = 150, AHEAD = 700, HALF_W = 170;
export const SUN_DIR = new THREE.Vector3(-0.5, 0.4, -0.77).normalize();   // Richtung zur Sonne, vor dem Fahrer
const DIFF_COL = { blau: 0x2f6fd6, rot: 0xd33a2c, schwarz: 0x1a1a1a };
const HARDER = { blau: 'rot', rot: 'schwarz', schwarz: 'schwarz' };

function geo({ positions, colors, index }) {
  for (let i = 0; i < colors.length; i++) colors[i] = colors[i] ** 2.2;   // Farbwerte sind sRGB, gerechnet wird linear
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export class GreyWorld {
  constructor(scene, line, terrain) {
    this.scene = scene; this.line = line; this.terrain = terrain;
    this.chunks = new Map();
    this.root = new THREE.Group();
    scene.add(this.root);

    // Licht und Himmel
    scene.fog = new THREE.Fog(0xc9d6dc, 0, 3000);
    this.hemi = new THREE.HemisphereLight(0xdfe9f2, 0x5a5a48, 0.9);
    this.sun = new THREE.DirectionalLight(0xfff1dc, 1.8);
    this.sun.castShadow = Q.shadow > 0 && !Q.lowq && Q.tier !== 'low';
    if (this.sun.castShadow) {
      const a = Q.shadowArea / 2, sc = this.sun.shadow.camera;
      this.sun.shadow.mapSize.set(Math.min(Q.shadow, 4096), Math.min(Q.shadow, 4096));
      sc.left = -a; sc.right = a; sc.top = a; sc.bottom = -a; sc.near = 1; sc.far = 600;
      this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    }
    scene.add(this.hemi, this.sun, this.sun.target);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x6f9ac4) }, bot: { value: new THREE.Color(0xd8e2e4) } },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ gl_FragColor = vec4(mix(bot, top, smoothstep(-0.05, 0.5, h)), 1.); }',
    }));
    this.sky.renderOrder = -1;
    scene.add(this.sky);

    // gemeinsame Materialien und Formen
    this.mStrip = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    this.mLand = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mCrown = new THREE.MeshLambertMaterial({ color: 0x4a6a4a });
    this.mTrunk = new THREE.MeshLambertMaterial({ color: 0x5b4636 });
    this.mPost = new THREE.MeshLambertMaterial({ color: 0x8a6b4a });
    this.mPlank = new THREE.MeshLambertMaterial({ color: 0x8c6239 });
    this.mSign = Object.fromEntries(Object.entries(DIFF_COL).map(([k, c]) => [k, new THREE.MeshLambertMaterial({ color: c })]));
    this.gCrown = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);
    this.gTrunk = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
    this.gBox = new THREE.BoxGeometry(1, 1, 1);
  }

  update(camPos, d) {
    const kA = Math.max(0, Math.floor((d - BACK) / CHUNK)), kB = Math.floor((d + AHEAD) / CHUNK), kR = Math.floor(Math.max(0, d) / CHUNK);
    for (const [k, c] of this.chunks) if (k < kA || k > kB) { this._drop(c); this.chunks.delete(k); }
    // beim Fahrer sofort, sonst höchstens ein neues Stück je Bild, nächstes zuerst
    let built = 0;
    for (let i = 0; i <= kB - kA; i++) {
      for (const k of [kR + i, kR - i]) {
        if (k < kA || k > kB || this.chunks.has(k)) continue;
        if (Math.abs(k - kR) > 1 && built >= 1) continue;
        this.chunks.set(k, this._build(k)); built++;
      }
    }
    this.sky.position.copy(camPos);
    this.sun.position.copy(camPos).addScaledVector(SUN_DIR, 300);
    this.sun.target.position.copy(camPos);
  }

  _build(k) {
    const { line, terrain } = this, s0 = k * CHUNK, s1 = s0 + CHUNK, g = new THREE.Group();
    line.ensure(s1 + 20);
    const strip = new THREE.Mesh(geo(buildTrailStrip(terrain, line, s0, s1)), this.mStrip);
    const a = line.at(s0), b = line.at(s1);
    let xMin = Infinity, xMax = -Infinity;
    for (let s = s0; s <= s1; s += 4) { const x = line.at(s).x; xMin = Math.min(xMin, x); xMax = Math.max(xMax, x); }
    const land = new THREE.Mesh(geo(buildTerrainChunk(terrain, a.z, b.z, (xMin + xMax) / 2, HALF_W + (xMax - xMin) / 2)), this.mLand);
    strip.receiveShadow = land.receiveShadow = true;
    g.add(strip, land);
    this._trees(g, a.z, b.z);
    this._signs(g, s0, s1);
    this._decks(g, s0, s1);
    this.root.add(g);
    return g;
  }

  _trees(g, zTop, zBot) {
    const { terrain } = this;
    terrain.treesNear((zTop + zBot) / 2);
    terrain.treesNear(zBot);
    // Grafikstufe dünnt aus, fest je Baum (gleicher Wald bei jedem Laden)
    const list = terrain.trees.filter((t) => t.z <= zTop && t.z > zBot && ((t.x * 12.9898 + t.z * 78.233) * 43758.5453 % 1 + 1) % 1 < Q.trees + 1e-9);
    if (!list.length) return;
    const crowns = new THREE.InstancedMesh(this.gCrown, this.mCrown, list.length), trunks = new THREE.InstancedMesh(this.gTrunk, this.mTrunk, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    list.forEach((t, i) => {
      const y = terrain.height(t.x, t.z);
      m.compose(p.set(t.x, y + t.h * 0.15, t.z), q, sc.set(t.h * 0.1, t.h * 0.85, t.h * 0.1)); crowns.setMatrixAt(i, m);
      m.compose(p.set(t.x, y - 0.3, t.z), q, sc.set(t.r, t.h * 0.3, t.r)); trunks.setMatrixAt(i, m);
    });
    crowns.castShadow = trunks.castShadow = true;
    crowns.computeBoundingSphere(); trunks.computeBoundingSphere();
    g.add(crowns, trunks);
  }

  // Pfosten mit Brett; u = Abstand von der Trailmitte, Brett zeigt zum Fahrer
  _sign(g, s, u, diff, h = 1.6, size = 0.55) {
    const p = this.line.at(s), x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
    const y = this.terrain.height(x, z);
    const post = new THREE.Mesh(this.gBox, this.mPost);
    post.scale.set(0.1, h, 0.1); post.position.set(x, y + h / 2, z);
    const board = new THREE.Mesh(this.gBox, this.mSign[diff]);
    board.scale.set(size, size * 0.7, 0.04); board.position.set(x, y + h - size * 0.35, z);
    board.rotation.y = -p.heading;
    post.castShadow = board.castShadow = true;
    g.add(post, board);
  }

  _signs(g, s0, s1) {
    const { line } = this;
    for (const z of line.zones) {
      if (z.s0 >= s0 && z.s0 < s1) { const w = line.at(z.s0 + 2).width; this._sign(g, z.s0 + 2, w / 2 + 0.9, z.diff); }
      if (z.s0 > s1) break;
    }
    // Gabelung: hartes Schild an der Hauptlinie, leichtes an der Umfahrung
    for (const f of line.features) {
      if (!f.bypass) continue;
      const s = f.bypass.s0 - 8;
      if (s < s0 || s >= s1) continue;
      const diff = line.zoneAt(f.s0).diff, w = line.at(s).width, sd = f.bypass.side;
      this._sign(g, s, -sd * (w / 2 + 0.6), HARDER[diff], 1.2, 0.4);
      this._sign(g, s, sd * (w / 2 + 0.6), 'blau', 1.2, 0.4);
    }
  }

  _decks(g, s0, s1) {
    const { line } = this, planks = [];
    for (const f of line.features) {
      if (f.type !== 'deck' || f.s1 < s0 || f.s0 >= s1) continue;
      const L0 = f.sLip ?? f.s0;
      for (let x = 0; x < f.p.L; x += 0.5) {
        const s = L0 + x + 0.25;
        if (s < s0 || s >= s1) continue;
        const h = f.height * Math.min(1, (x + 0.25) / f.p.Lu, (f.p.L - x - 0.25) / f.p.Lu);
        if (h <= 0.02) continue;
        const sl = f.height * (x + 0.25 < f.p.Lu ? 1 / f.p.Lu : f.p.L - x - 0.25 < f.p.Lu ? -1 / f.p.Lu : 0);
        planks.push({ p: line.at(s), h, sl, s });
      }
    }
    if (!planks.length) return;
    const top = new THREE.InstancedMesh(this.gBox, this.mPlank, planks.length), legs = new THREE.InstancedMesh(this.gBox, this.mPost, planks.length * 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), sc = new THREE.Vector3();
    planks.forEach(({ p, h, sl }, i) => {
      const dy = -(p.y - line.at(p.s + 0.1).y) / 0.1;   // Gefälle der Trailgrundlinie
      e.set(Math.atan(dy + sl), -p.heading, 0);
      q.setFromEuler(e);
      m.compose(v.set(p.x, p.y + h - 0.04, p.z), q, sc.set(p.width, 0.08, 0.48)); top.setMatrixAt(i, m);
      for (const side of [-1, 1]) {
        const x = p.x + Math.cos(p.heading) * side * (p.width / 2 - 0.1), z = p.z + Math.sin(p.heading) * side * (p.width / 2 - 0.1);
        const yb = this.terrain.height(x, z), len = Math.max(0.05, p.y + h - 0.08 - yb);
        m.compose(v.set(x, yb + len / 2, z), q.identity(), sc.set(0.1, len, 0.1)); legs.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), m);
      }
    });
    top.castShadow = legs.castShadow = true; top.receiveShadow = true;
    top.computeBoundingSphere(); legs.computeBoundingSphere();
    g.add(top, legs);
  }

  _drop(g) {
    this.root.remove(g);
    g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry !== this.gBox) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }

  dispose() {
    for (const c of this.chunks.values()) this._drop(c);
    this.chunks.clear();
    this.scene.remove(this.root, this.hemi, this.sun, this.sun.target, this.sky);
    for (const x of [this.mStrip, this.mLand, this.mCrown, this.mTrunk, this.mPost, this.mPlank, ...Object.values(this.mSign), this.gCrown, this.gTrunk, this.gBox, this.sky.geometry, this.sky.material]) x.dispose();
  }
}

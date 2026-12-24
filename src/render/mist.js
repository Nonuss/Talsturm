// Nebelschwaden im Nebelwald: weiche Flächen zwischen den Bäumen, die zur Kamera schauen, langsam ziehen und
// nah an der Kamera ausblenden. Plätze fest je Streckenmeter (gleich bei jedem Vorbeifahren), Dichte aus biome.js (mist).
import * as THREE from 'three';
import { M } from '../game/mood.js';

const VS = /* glsl */`
attribute vec4 aPuff;   // x, y, z Mitte, w Größe
attribute vec2 aK;      // Deckkraft, Zufall
attribute vec3 aG;      // Boden unter der Mitte und sein Gefälle in x und z
varying float vUp;
uniform float uTime; uniform vec3 uLage;   // Bodennebel: ab, bis Höhe über dem Boden; voll erst ab diesem Abstand
varying vec2 vUv; varying float vA; varying float vK; varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vUv = uv; vK = aK.y;
  vec3 c = aPuff.xyz + vec3(sin(uTime * 0.05 + aK.y * 30.0) * 2.0, 0.0, cos(uTime * 0.04 + aK.y * 17.0) * 1.5);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 W = c + right * position.x * aPuff.w + vec3(0.0, 1.0, 0.0) * position.y * aPuff.w * 0.45;
  vW = W;
  vUp = W.y - (aG.x + aG.y * (W.x - aPuff.x) + aG.z * (W.z - aPuff.z));
  float d = distance(W, cameraPosition);
  vA = aK.x * smoothstep(3.0, uLage.z, d);   // nah an der Kamera ausblenden (kein weißes Bild)
  vec4 mvPosition = viewMatrix * vec4(W, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FS = /* glsl */`
uniform float uTime; uniform vec3 uCol; uniform vec3 uSun; uniform vec3 uLage;
varying vec2 vUv; varying float vA; varying float vK; varying vec3 vW; varying float vUp;
#include <common>
#include <fog_pars_fragment>
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = 1.0 - smoothstep(0.25, 1.0, length(p * vec2(1.0, 1.15)));
  vec2 q = vUv * vec2(3.0, 1.6) + vec2(uTime * 0.02 + vK * 9.0, vK * 4.0);
  float n = vn(q) * 0.6 + vn(q * 2.3 + 3.7) * 0.3 + vn(q * 5.1 - 1.3) * 0.1;
  float a = r * smoothstep(0.25, 0.75, n) * smoothstep(0.0, 0.35, vUv.y) * smoothstep(0.1, 2.6, vUp) * (1.0 - smoothstep(uLage.x, uLage.y, vUp)) * vA;   // weich in den Boden, auch am Hang
  vec3 V = normalize(vW - cameraPosition);
  vec3 col = uCol * (1.0 + 0.5 * pow(max(dot(V, uSun), 0.0), 6.0));   // im Gegenlicht heller
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
}`;

export class Mist {
  /** n: Zahl der Schwaden (nach Grafikstufe), Abstand je Schwade entlang der Strecke daraus. */
  constructor(scene, q, sunDir) {
    this.off = q.mist === false;   // Sparsam: keine Schwaden
    this.n = this.off ? 1 : q.lowq ? (q.plants ? 70 : 40) : q.ultra ? 260 : 190;
    this.ahead = 170; this.back = 40;
    this.step = (this.ahead + this.back) / this.n;
    const base = new THREE.PlaneGeometry(2, 2, 1, 1);
    base.translate(0, 0.6, 0);   // Mitte etwas über dem Fuß
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
    this.aPuff = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 4), 4);
    this.aK = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 2), 2);
    this.aPuff.setUsage(THREE.DynamicDrawUsage); this.aK.setUsage(THREE.DynamicDrawUsage);
    this.aG = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aG', this.aG);
    g.setAttribute('aPuff', this.aPuff); g.setAttribute('aK', this.aK);
    g.instanceCount = this.n;
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uCol: { value: new THREE.Color() }, uSun: { value: sunDir }, uLage: { value: new THREE.Vector3(...(M.mist && !M.regen ? [1.2, 5.5, 38] : [12, 26, 14])) } }]),
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, fog: true,
    });
    this.mat.uniforms.uSun.value = sunDir;
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    this.scene = scene; scene.add(this.mesh);
    this.slot0 = NaN; this.base = base;
  }

  /** d: Strecke des Fahrers; place(s): { x, z, heading, y }; ground(x, z); mistAt(s): 0 bis 1; fogCol: Farbe des Dunsts. */
  update(d, line, terrain, mistAt, fogCol, time) {
    if (this.off) return;
    this.mat.uniforms.uTime.value = time % 1000;
    const slot0 = Math.floor((d - this.back) / this.step);
    if (slot0 !== this.slot0) {
      this.slot0 = slot0;
      let any = false;
      line.ensure(d + this.ahead + 20);
      for (let j = 0; j < this.n; j++) {
        const id = slot0 + j, s = Math.max(0, id * this.step), k = mistAt(s);
        const P = this.aPuff.array, K = this.aK.array, i = (((id % this.n) + this.n) % this.n);
        if (k < 0.02) { K[i * 2] = 0; P[i * 4 + 3] = 0; continue; }
        any = true;
        const h1 = hash(id * 1.37), h2 = hash(id * 2.91 + 5), h3 = hash(id * 0.71 + 11);
        const p = line.at(s), side = h1 < 0.5 ? -1 : 1, u = side * (p.width / 2 + 2 + Math.pow(h2, 0.8) * 30);
        const x = p.x + Math.cos(p.heading) * u, z = p.z + Math.sin(p.heading) * u;
        const h = terrain.height(x, z), G = this.aG.array;
        G[i * 3] = h; G[i * 3 + 1] = (terrain.height(x + 5, z) - terrain.height(x - 5, z)) / 10; G[i * 3 + 2] = (terrain.height(x, z + 5) - terrain.height(x, z - 5)) / 10;
        P[i * 4] = x; P[i * 4 + 1] = h - 0.6; P[i * 4 + 2] = z; P[i * 4 + 3] = 7 + h3 * 9;
        K[i * 2] = k * (0.34 + 0.22 * h2); K[i * 2 + 1] = h3;
      }
      this.aPuff.needsUpdate = true; this.aG.needsUpdate = true; this.aK.needsUpdate = true;
      this.mesh.visible = any;
    }
    // Farbe: Dunst, etwas heller (Schwaden fangen Licht)
    this.mat.uniforms.uCol.value.copy(fogCol).multiplyScalar(1.12);
  }

  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.base.dispose(); this.mat.dispose(); }
}

const hash = (v) => { const t = Math.sin(v * 12.9898 + 78.233) * 43758.5453; return t - Math.floor(t); };

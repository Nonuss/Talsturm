// Feuerwerk und Konfetti: ein Punktnetz je Art, die Bahn rechnet der Shader. Acht Schüsse gleichzeitig, ruhend kostet es nichts.
import * as THREE from 'three';
import { M } from '../game/mood.js';

const N = 8, FARBEN = [[0.72, 0.9, 0.12], [1.0, 0.42, 0.08], [0.15, 0.62, 1.0], [1.0, 0.14, 0.26], [1.0, 0.74, 0.28]];

class Schuesse {
  constructor(scene, punkte, konfetti) {
    this.dauer = konfetti ? 5 : 3.6; this.i = 0; this.t = 0; this.wartend = [];
    const n = N * punkte, dir = new Float32Array(n * 3), dat = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      // Feuerwerk: je sechs Punkte fliegen hintereinander auf derselben Bahn und ergeben einen Schweif
      const q = Math.floor(k / N), kopf = k - (q % 6) * N;
      if (!konfetti && q % 6) { for (let i = 0; i < 3; i++) dir[k * 3 + i] = dir[kopf * 3 + i]; dat.set([k % N, (q % 6) / 6, dat[kopf * 3 + 2]], k * 3); continue; }
      const a = Math.random() * 6.2832, y = Math.random() * 2 - 1, r = Math.sqrt(1 - y * y), w = konfetti ? 0.3 + Math.random() : 0.82 + Math.random() * 0.18;
      dir.set([Math.cos(a) * r * w, y * w, Math.sin(a) * r * w], k * 3); dat.set([k % N, konfetti ? Math.random() : 0, Math.random()], k * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(dir, 3)); g.setAttribute('aDat', new THREE.BufferAttribute(dat, 3));
    this.u = { uT: { value: 0 }, uS: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, -99)) }, uC: { value: Array.from({ length: N }, () => new THREE.Vector3(1, 1, 1)) }, uScale: { value: 600 } };
    const licht = !!M.nacht;   // am hellen Himmel deckend statt addierend
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: konfetti || !licht ? THREE.NormalBlending : THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aDat; uniform float uT; uniform vec4 uS[${N}]; uniform vec3 uC[${N}]; uniform float uScale; varying vec4 vC;
        void main() { int b = int(aDat.x + 0.5); vec4 s = uS[b]; float t = uT - s.w; vec3 p = s.xyz; float a = 0.0, g = 0.2;
        ${konfetti ? `
          if (t > 0.0 && t < ${this.dauer.toFixed(1)}) { float d = 1.0 - exp(-2.6 * t);
            p += vec3(position.x * 4.5, 3.0 + position.y * 3.0 + aDat.y * 3.5, position.z * 4.5) * d - vec3(0.0, 1.25 * t, 0.0);
            p.x += 0.25 * sin(t * 4.0 + aDat.z * 30.0) * d; g = 0.085; a = (1.0 - smoothstep(3.6, 5.0, t)) * (0.55 + 0.45 * sin(t * 14.0 + aDat.y * 40.0)); }
          vec3 c = mix(uC[b], vec3(0.95, 0.93, 0.86), step(0.6, aDat.z)); c = mix(c, vec3(0.78, 0.84, 0.29), step(0.8, aDat.y));` : `
          vec3 c = uC[b];
          if (t > 0.0 && t < 0.9) { float q = t - aDat.y * 0.16; p.y -= 34.0 * pow(1.0 - clamp(q / 0.9, 0.0, 1.0), 2.0); p.xz += position.xz * 0.25 * aDat.y; a = step(0.0, q) * step(aDat.z, 0.3) * 0.7; g = 0.3; c = vec3(1.0, 0.75, 0.4); }
          else if (t >= 0.9 && t < ${this.dauer.toFixed(1)}) { float q = max(0.0, t - 0.9 - aDat.y * (0.16 + 0.1 * min(t - 0.9, 1.0)));
            p += position * 17.0 * (1.0 - exp(-2.4 * q)); p.y -= 1.7 * q * q; g = 0.7 * (1.0 - 0.6 * q / 2.7) * (1.0 - 0.7 * aDat.y);
            a = (1.0 - 0.75 * aDat.y) * (1.0 - smoothstep(1.2, 2.7, q)) * (q < 1.1 ? 1.0 : 0.45 + 0.55 * step(0.45, fract(aDat.z * 7.0 + q * 9.0))); c = mix(vec3(1.0, 0.95, 0.8), c, smoothstep(0.0, 0.22, q)); }`}
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vC = vec4(c, a);
          gl_PointSize = a <= 0.0 ? 0.0 : clamp(g * uScale / max(0.1, -mv.z), 1.5, 40.0); gl_Position = a <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5); float a = vC.a * ${konfetti ? 'step(d, 0.5)' : 'smoothstep(0.5, 0.08, d)'}; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb * ${konfetti ? (M.nacht ? '0.45' : '0.9') : licht ? '1.5' : '1.15'}, a); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 6;
    scene.add(this.mesh);
  }
  schuss(x, y, z, warte = 0) { this.wartend.push({ x, y, z, t: this.t + warte }); }
  update(dt, scale) {
    this.t += dt; this.u.uT.value = this.t; this.u.uScale.value = scale;
    let an = false;
    this.wartend = this.wartend.filter((w) => {
      if (w.t > this.t) return true;
      this.u.uS.value[this.i].set(w.x, w.y, w.z, this.t); this.u.uC.value[this.i].set(...FARBEN[Math.floor(Math.random() * FARBEN.length)]);
      this.i = (this.i + 1) % N; this.knall?.();
      return false;
    });
    for (const s of this.u.uS.value) an ||= this.t - s.w < this.dauer;
    this.mesh.visible = an;
  }
}

export class Fireworks {
  constructor(scene, Q) { this.f = new Schuesse(scene, Q.lowq ? 150 : 480, false); this.k = new Schuesse(scene, Q.lowq ? 40 : 110, true); }
  /** n Raketen vor dem Fahrer: phys gibt Ort und Richtung. */
  zeigen(n, x, y, z, heading) {
    for (let i = 0; i < n; i++) {
      const d = 55 + Math.random() * 40, u = (Math.random() - 0.5) * 70, s = Math.sin(heading), c = Math.cos(heading);
      this.f.schuss(x + s * d + c * u, y + 20 + Math.random() * 16, z - c * d + s * u, i * 0.42 + Math.random() * 0.25);
    }
  }
  konfetti(x, y, z, warte = 0) { this.k.schuss(x, y, z, warte); }
  update(dt, camera, h) { const s = h * camera.projectionMatrix.elements[5] * 0.5; this.f.update(dt, s); this.k.update(dt, s); }
}

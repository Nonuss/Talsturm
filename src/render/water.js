// Wasser für Flüsse und Schluchtbäche: Band entlang der Mittellinie, Oberfläche im Shader (Wellen, die mit der
// Strömung ziehen, Himmel spiegelt sich am flachen Blickwinkel, Sonnenglitzern, Schaum am Ufer und an Stufen).
import * as THREE from 'three';
import { M } from '../game/mood.js';

const VS = /* glsl */`
attribute vec4 aw;        // x: Meter längs, y: quer -1..1, z: Halbbreite, w: Gefälle
attribute vec2 adir;      // Fließrichtung (Welt xz)
varying vec3 vW; varying vec4 vAw; varying vec2 vDir;
#include <common>
#include <fog_pars_vertex>
void main() {
  vAw = aw; vDir = adir;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FS = /* glsl */`
uniform float uTime; uniform vec3 uSun; uniform vec3 uSky; uniform vec3 uHz; uniform vec3 uDeep; uniform vec3 uShal; uniform float uFlow; uniform vec3 uLicht;
varying vec3 vW; varying vec4 vAw; varying vec2 vDir;
#include <common>
#include <fog_pars_fragment>
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
// Wellenhöhe in Fließkoordinaten (längs, quer), zieht mit der Strömung
float wav(vec2 q, float sp) {
  float t = uTime * sp;
  return vn(q * vec2(0.55, 0.9) - vec2(t * 0.9, 0.0)) * 0.55 + vn(q * vec2(1.6, 2.2) - vec2(t * 1.5, t * 0.2) + 7.3) * 0.3
       + vn(q * vec2(3.3, 4.0) - vec2(t * 2.4, -t * 0.3) + 3.1) * 0.08;
}
void main() {
  float slope = vAw.w, sp = 0.9 + slope * 6.0;
  vec2 q = vec2(vAw.x * uFlow, vAw.y * vAw.z);
  float e = 0.06, h0 = wav(q, sp);
  float hx = (wav(q + vec2(e, 0.0), sp) - h0) / e, hy = (wav(q + vec2(0.0, e), sp) - h0) / e;
  float amp = 0.07 + slope * 0.6;
  vec2 along = normalize(vDir), across = vec2(-along.y, along.x);
  vec2 g = (along * hx + across * hy) * amp;
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(cameraPosition - vW);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 Rf = reflect(-V, N);
  vec3 sky = mix(uHz, uSky, smoothstep(0.0, 0.5, Rf.y));
  float mid = 1.0 - abs(vAw.y);
  vec3 body = mix(uShal, uDeep, smoothstep(0.05, 0.7, mid));
  vec3 col = mix(body, sky * 0.9, clamp(fres, 0.0, 0.7));
  col += pow(max(dot(Rf, uSun), 0.0), 260.0) * vec3(1.3, 1.2, 1.0);
  // Schaum: am Ufer, an Stufen als Wildwasser in Streifen längs der Strömung, dahinter auslaufende Streifen
  float fn = vn(q * vec2(2.2, 3.0) - vec2(uTime * sp * 1.8, 0.0)), fs = vn(q * vec2(0.4, 2.6) - vec2(uTime * sp * 1.2, 0.0));
  float t2 = uTime * sp;
  float stk = vn(q * vec2(0.7, 6.0) - vec2(t2 * 2.2, 0.0)) * 0.6 + vn(q * vec2(1.4, 13.0) - vec2(t2 * 3.1, 0.0) + 5.0) * 0.4;
  float foam = smoothstep(0.86, 1.0, abs(vAw.y)) * smoothstep(0.45, 0.8, fn) * 0.6
             + smoothstep(0.1, 0.45, slope) * mix(0.45, 1.0, smoothstep(0.3, 0.75, stk)) * 0.85
             + smoothstep(0.72, 0.86, fs) * smoothstep(0.02, 0.2, slope + 0.05) * 0.18;
  col = mix(col, vec3(0.93, 0.95, 0.94), clamp(foam, 0.0, 0.85)) * uLicht;
  float alpha = mix(0.6, 0.93, smoothstep(0.0, 0.6, mid)) + foam * 0.3;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Ein Material für alle Gewässer; uTime im Bild nachführen. */
export function makeWaterMaterial(scene, sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uSun: { value: sunDir.clone() }, uFlow: { value: 1 }, uLicht: { value: new THREE.Color().setRGB(...M.licht) },
      uSky: { value: new THREE.Color().setRGB(0.32, 0.52, 0.8) }, uHz: { value: new THREE.Color().setRGB(0.7, 0.72, 0.72) },
      uDeep: { value: new THREE.Color().setRGB(0.05, 0.14, 0.13) }, uShal: { value: new THREE.Color().setRGB(0.24, 0.32, 0.24) },
    }]),
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
  });
}

/** Wasserband aus Reihen { x, z, y, cx, cz, hw, slope }; dir: Fließrichtung längs der Reihen (1 oder -1). */
export function waterRibbon(rows, dir, mat, cols = 9) {
  const n = rows.length, pos = new Float32Array(n * cols * 3), aw = new Float32Array(n * cols * 4), ad = new Float32Array(n * cols * 2);
  const index = [];
  for (let i = 0; i < n; i++) {
    const r = rows[i], nx = rows[Math.min(n - 1, i + 1)], pv = rows[Math.max(0, i - 1)];
    let tx = (nx.x - pv.x) * dir, tz = (nx.z - pv.z) * dir;
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    for (let c = 0; c < cols; c++) {
      const v = -1 + (2 * c) / (cols - 1), k = i * cols + c;
      pos[k * 3] = r.x + r.cx * v * r.hw; pos[k * 3 + 1] = r.y; pos[k * 3 + 2] = r.z + r.cz * v * r.hw;
      aw[k * 4] = (r.a ?? i) * dir; aw[k * 4 + 1] = v; aw[k * 4 + 2] = r.hw; aw[k * 4 + 3] = r.slope || 0;
      ad[k * 2] = tx; ad[k * 2 + 1] = tz;
      if (i < n - 1 && c < cols - 1) { const a = k, b = k + 1, d = k + cols, e = d + 1; index.push(a, d, b, b, d, e); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aw', new THREE.BufferAttribute(aw, 4));
  g.setAttribute('adir', new THREE.BufferAttribute(ad, 2));
  g.setIndex(index);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 2;
  return m;
}

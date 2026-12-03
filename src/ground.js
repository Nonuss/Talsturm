// Boden im Sommer: Erd-Trail mit glattgefahrener Linie und losem Rand, Wiese mit Blüten, Waldboden aus Nadeln und Moos,
// Fels an steilen Stellen. Dazu Reifenspuren aus einem mitwandernden Render-Target (Technik aus dem Schnee von Gipfelsturm).
// Masken je Eckpunkt: aPiste = Trailbereich (gepflegte Spur), aU = Abstand zur Erdspur, aPow = Erde an Features
// (Sprünge, Anlieger, Wellen), aFor = Wald, aAO = Geländeform als Schattierung.
import * as THREE from 'three';

export const groundUniforms = {
  uTrack: { value: null },
  uTrackCenter: { value: new THREE.Vector2() },
  uTrackSize: { value: 96 },
  uTrackRes: { value: 2048 },
  uPatchCell: { value: 0.5 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uClip: { value: new THREE.Vector3(0, 0, 1e9) },
  // Rennserie bei Nacht: Lichtinseln (x, z, Radius, Stärke), die 24 nächsten an der Kamera
  uLamps: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) },
  uLampN: { value: 0 },
  uLampCol: { value: new THREE.Color(1, 0.9, 0.75) },
  uWet: { value: 0 },   // Regen: Erde dunkler und glänzender
};

const FRAG_HEAD = /* glsl */ `
uniform sampler2D uTrack;
uniform vec2 uTrackCenter;
uniform float uTrackSize;
uniform float uTrackRes;
uniform vec3 uSunDir;
uniform vec3 uClip;
uniform vec4 uLamps[24];
uniform float uLampN;
uniform vec3 uLampCol;
uniform float uWet;
varying float vSunF;
varying vec3 vSnowPos;
varying float vPiste;
varying float vU;
varying float vPow;
varying float vAO;
varying float vFor;
float gGrass;
vec3 gVw;

float sHash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 sHash32(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yzz) * p3.zyx); }
float sNoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(sHash12(i), sHash12(i+vec2(1,0)), f.x), mix(sHash12(i+vec2(0,1)), sHash12(i+vec2(1,1)), f.x), f.y);
}
// Steinchen: Zellen mit je einem runden Kiesel, Höhe als Kuppe
float pebbles(vec2 p, float dens){
  vec2 id = floor(p), f = fract(p);
  vec3 r = sHash32(id);
  if (r.z > dens) return 0.0;
  vec2 c = 0.25 + r.xy * 0.5;
  float rad = 0.12 + 0.2 * fract(r.z * 17.0);
  float d = length((f - c) * vec2(1.0, 1.0 + 0.6 * r.x)) / rad;
  return max(0.0, 1.0 - d * d);
}
// Halmstruktur: längliche Zellen (zur Falllinie leicht gekämmt), je ein Büschel
float blades(vec2 p){
  vec2 q = vec2(p.x * 1.0 + p.y * 0.25, p.y * 0.55);
  return sNoise(q * 9.0) * 0.55 + sNoise(q * 23.0 + 3.7) * 0.45;
}
`;

const FRAG_NORMAL = /* glsl */ `
{
  vec3 Nw = inverseTransformDirection(normal, viewMatrix);
  vec3 toCam = cameraPosition - vSnowPos;
  float camDist = length(toCam);
  vec3 Vw = toCam / camDist;
  gVw = Vw;
  vec2 p = vSnowPos.xz;
  // Wie viele Meter Boden deckt ein Bildpunkt? Kleines wird ausgeblendet, bevor es flimmert.
  float pxw = max(length(fwidth(p)), 1e-4);
  float dFine = 1.0 - smoothstep(0.012, 0.05, pxw);
  float dMid = 1.0 - smoothstep(0.05, 0.25, pxw);

  // ---------- Masken
  float rockF = smoothstep(0.76, 0.55, Nw.y);
  rockF *= 0.3 + 0.7 * smoothstep(0.3, 0.62, sNoise(p * 0.07 + vec2(vSnowPos.y * 0.05, 0.0)) * 0.7 + sNoise(p * 0.29) * 0.3);
  // Trail: schmale Erdspur in jeder Spur, schlängelt leicht um die Spurmitte
  float tw = 1.05 + 0.55 * sNoise(vec2(p.y * 0.043, 9.1));
  float edgeN = (sNoise(p * 1.6) - 0.5) * 0.45 + (sNoise(p * 5.3) - 0.5) * 0.18;
  float tu = vU;   // Abstand zur Erdspur (Schlängeln schon abgezogen, course.trailMeander)
  float trail = vPiste * (1.0 - smoothstep(tw - 0.3, tw + 0.25, abs(tu) + edgeN));
  float feat = smoothstep(0.2, 0.65, vPow + edgeN * 0.6);
  float dirt = max(trail, feat);
  // abgefahrener Saum: Gras dünn, Erde schaut durch
  float worn = max(vPiste * (1.0 - smoothstep(tw, tw + 1.4, abs(tu) + edgeN * 2.2)), smoothstep(0.05, 0.3, vPow) * 0.8);
  float forest = clamp(vFor, 0.0, 1.0);
  float line = (1.0 - smoothstep(0.15, 0.7, abs(tu) / tw)) * trail;   // Fahrlinie: glatt, dunkel, fest

  // ---------- Farben (linear)
  float n1 = sNoise(p * 0.55), n2 = sNoise(p * 2.4 + 1.3), n0 = sNoise(p * 0.07);
  vec3 dirtC = mix(vec3(0.19, 0.115, 0.06), vec3(0.34, 0.225, 0.125), n1 * 0.65 + n2 * 0.35);
  dirtC = mix(dirtC, vec3(0.27, 0.13, 0.06), smoothstep(0.55, 0.85, n0) * 0.5);   // rötlicher Lehm in Flecken
  dirtC *= mix(1.12, 0.78, line);
  float pebA = pebbles(p * 5.0, 0.45) * dMid, pebB = pebbles(p * 13.0 + 7.0, 0.55) * dFine;
  float peb = max(pebA, pebB) * (1.0 - line * 0.75);
  dirtC = mix(dirtC, vec3(0.40, 0.385, 0.35) * (0.8 + 0.4 * n2), smoothstep(0.05, 0.4, peb) * 0.75);
  dirtC = mix(dirtC, dirtC * vec3(0.62, 0.6, 0.62), uWet);

  float g1 = sNoise(p * 0.08 + 11.0), g2 = sNoise(p * 0.37 + 4.0), g3 = blades(p);
  vec3 grassC = mix(vec3(0.07, 0.13, 0.022), vec3(0.16, 0.215, 0.04), g1);
  grassC = mix(grassC, vec3(0.29, 0.26, 0.085), smoothstep(0.58, 0.85, g2) * 0.55);   // trockene, gelbliche Flecken
  grassC *= 0.7 + 0.55 * mix(0.5, g3, dMid);
  // Blüten: Punkte in der Wiese (weiß, gelb, violett), nur nah
  {
    vec2 bp = p * 3.2; vec2 bid = floor(bp); vec3 br = sHash32(bid + 31.0);
    float on = step(0.93, br.z) * smoothstep(0.5, 0.15, length(fract(bp) - 0.25 - br.xy * 0.5)) * dMid;
    vec3 bc = br.x < 0.45 ? vec3(0.8, 0.8, 0.7) : br.x < 0.8 ? vec3(0.75, 0.55, 0.04) : vec3(0.32, 0.16, 0.5);
    grassC = mix(grassC, bc, on * (1.0 - forest) * 0.9);
  }
  vec3 floorC = mix(vec3(0.085, 0.05, 0.026), vec3(0.05, 0.08, 0.025), smoothstep(0.4, 0.75, sNoise(p * 0.3 + 2.0)));
  floorC *= 0.75 + 0.5 * mix(0.5, sNoise(p * 7.0), dMid);
  float strata = sNoise(vec2(p.x * 0.22, vSnowPos.y * 1.7)) * 0.6 + sNoise(vec2(p.x * 1.3, vSnowPos.y * 4.0 + p.y * 0.6)) * 0.4;
  vec3 rockC = mix(vec3(0.21, 0.2, 0.185), vec3(0.42, 0.40, 0.36), strata) * (0.8 + 0.3 * n2);
  rockC = mix(rockC, vec3(0.08, 0.1, 0.03), smoothstep(0.6, 0.8, sNoise(p * 0.5 + 9.0)) * 0.6);   // Bewuchs in Ritzen

  vec3 col = mix(grassC, floorC, forest);
  col = mix(col, mix(col, dirtC * 1.1, 0.55 + 0.25 * n2), worn * (1.0 - dirt));
  col = mix(col, dirtC, dirt);
  col = mix(col, rockC, rockF * (1.0 - dirt));
  gGrass = (1.0 - forest) * (1.0 - dirt) * (1.0 - worn * 0.6) * (1.0 - rockF);

  // ---------- Relief über Normalen
  vec2 grad = vec2(0.);
#ifndef LOWQ
  float e = 0.04 + camDist * 0.002;
  // Gras: rau, Büschel
  float b0 = blades(p), bx = blades(p + vec2(e * 0.3, 0.)), bz = blades(p + vec2(0., e * 0.3));
  grad += vec2(bx - b0, bz - b0) / (e * 0.3) * 0.035 * dMid * gGrass;
  // Erde: Wellen und Kiesel
  float h0 = sNoise(p * 1.9), hx = sNoise((p + vec2(e, 0.)) * 1.9), hz = sNoise((p + vec2(0., e)) * 1.9);
  grad += vec2(hx - h0, hz - h0) / e * 0.06 * dirt * (1.0 - line * 0.6) * dMid;
  float q0 = max(pebbles(p * 5.0, 0.45), pebbles(p * 13.0 + 7.0, 0.55));
  float qx = max(pebbles((p + vec2(0.02, 0.)) * 5.0, 0.45), pebbles((p + vec2(0.02, 0.)) * 13.0 + 7.0, 0.55));
  float qz = max(pebbles((p + vec2(0., 0.02)) * 5.0, 0.45), pebbles((p + vec2(0., 0.02)) * 13.0 + 7.0, 0.55));
  grad += vec2(qx - q0, qz - q0) / 0.02 * 0.012 * dirt * (1.0 - line * 0.75) * dFine;
  // Fels: Schichtung
  grad += vec2(sNoise(p * 2.1 + 7.0) - 0.5, strata - 0.5) * 1.5 * rockF * dMid;
  // Waldboden: Wurzeln und Zapfen nur angedeutet
  grad += (vec2(sNoise(p * 4.0), sNoise(p * 4.0 + 5.0)) - 0.5) * 0.25 * forest * (1.0 - dirt) * dMid;
#endif

  // Reifenspuren: gepresste Erde dunkler, geplättetes Gras heller und gelblicher
  vec2 tuv = (p - uTrackCenter) / uTrackSize + 0.5;
  vec4 tr = vec4(0.);
  vec2 tgrad = vec2(0.);
  if (tuv.x > 0.003 && tuv.y > 0.003 && tuv.x < 0.997 && tuv.y < 0.997) {
    float tx = 2.0 / uTrackRes;
    tr = texture2D(uTrack, tuv);
    tgrad.x = texture2D(uTrack, tuv + vec2(tx, 0.)).r - texture2D(uTrack, tuv - vec2(tx, 0.)).r;
    tgrad.y = texture2D(uTrack, tuv + vec2(0., tx)).r - texture2D(uTrack, tuv - vec2(0., tx)).r;
    vec2 b = min(tuv, 1.0 - tuv);
    float fade = smoothstep(0.0, 0.06, min(b.x, b.y));
    tr *= fade; tgrad *= fade;
  }
  grad += tgrad * 0.9 * (1.0 - rockF);
  col = mix(col, col * vec3(0.72, 0.7, 0.68), tr.r * dirt);
  col = mix(col, mix(col, vec3(0.24, 0.24, 0.08), 0.5), tr.r * (1.0 - dirt) * (1.0 - rockF));
  col = mix(col, col * 1.18 + vec3(0.02, 0.012, 0.004), tr.g * dirt);   // Bremsspur: aufgeraute, hellere Erde

  Nw = normalize(Nw - vec3(grad.x, 0., grad.y));
  normal = normalize((viewMatrix * vec4(Nw, 0.)).xyz);
  // Geländeform als Schattierung (vom Gelände-Mesh): hält Wege und Sprünge auch ohne Schatten lesbar
  col *= min(vAO, 1.04) * mix(vec3(0.82, 0.86, 0.92), vec3(1.0), smoothstep(0.6, 1.0, vAO));
  diffuseColor.rgb = col;
  roughnessFactor = mix(0.95, 0.78, line) * (1.0 - 0.35 * uWet * dirt);
}
`;

const FRAG_LIGHT = /* glsl */ `
if (uLampN > 0.5) {
  vec3 ls = vec3(0.);
  for (int i = 0; i < 24; i++) {
    if (float(i) >= uLampN) break;
    vec4 L = uLamps[i];
    vec2 dd = vSnowPos.xz - L.xy;
    float q = dot(dd, dd) / (L.z * L.z);
    ls += uLampCol * L.w * exp(-q * 2.4);
  }
  reflectedLight.directDiffuse += diffuseColor.rgb * ls;
}
// rauer Boden spiegelt den Himmel kaum: sonst glänzt ferner Boden im flachen Blick weiß wie Schnee
reflectedLight.indirectSpecular *= 0.15;
reflectedLight.directDiffuse *= vSunF;
reflectedLight.directSpecular *= vSunF;
{
  // Gegenlicht: Halme leuchten durch, wenn die Sonne vor dem Blick steht
  float back = pow(max(dot(-gVw, uSunDir), 0.0), 3.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.9, 0.45) * back * gGrass * 0.9 * vSunF;
}
`;

export function makeGroundMaterial(opts = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  if (opts.patch) {
    mat.defines = { PATCH: 1 };
  }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, groundUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aPiste;
#ifdef PATCH
attribute float aLayer;
#endif
attribute float aU;
attribute float aPow;
attribute float aAO;
attribute float aFor;
varying vec3 vSnowPos;
varying float vPiste;
varying float vU;
varying float vPow;
varying float vAO;
varying float vFor;
varying float vSunF;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSnowPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vPiste = aPiste;
vSunF = 1.0;
vU = aU;
vPow = aPow;
vAO = aAO;
vFor = aFor;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_NORMAL)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FRAG_LIGHT);
  };
  mat.customProgramCacheKey = () => 'ground-v2-' + (opts.patch ? 'patch' : 'main') + (mat.defines && mat.defines.LOWQ ? 'low' : 'hi') + (mat.defines && mat.defines.ULTRA ? 'U' : '');
  return mat;
}

// ---------------------------------------------------------------- Spuren-Textur
const AA_MARGIN = 0.07;   // m, etwa 1,5 Bildpunkte der Spurtextur
export class GroundTracks {
  constructor(renderer, size = 96, res = 2048) {
    this.renderer = renderer;
    this.size = size;
    this.res = res;
    const opts = {
      type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
    };
    this.a = new THREE.WebGLRenderTarget(res, res, opts);
    this.b = new THREE.WebGLRenderTarget(res, res, opts);
    this.center = new THREE.Vector2(0, 0);
    this.cam = new THREE.Camera();
    this.needClear = true;

    this.copyMat = new THREE.ShaderMaterial({
      uniforms: { tPrev: { value: null }, uOffset: { value: new THREE.Vector2() }, uKeep: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tPrev; uniform vec2 uOffset; uniform float uKeep; varying vec2 vUv;
        void main(){ vec2 uv = vUv + uOffset;
          vec4 c = (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) ? vec4(0.) : texture2D(tPrev, uv);
          gl_FragColor = c * uKeep; }`,
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    });
    this.copyScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.copyMat);
    quad.frustumCulled = false;
    this.copyScene.add(quad);

    this.maxQuads = 160;
    this.pos = new Float32Array(this.maxQuads * 6 * 3);
    this.val = new Float32Array(this.maxQuads * 6 * 2);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aVal', new THREE.BufferAttribute(this.val, 2).setUsage(THREE.DynamicDrawUsage));
    this.count = 0;
    this.stampMat = new THREE.ShaderMaterial({
      uniforms: { uCenter: { value: new THREE.Vector2() }, uSize: { value: size } },
      vertexShader: `attribute vec2 aVal; uniform vec2 uCenter; uniform float uSize; varying vec2 vVal; varying float vEdge;
        void main(){ vVal = aVal; vEdge = position.z; gl_Position = vec4((position.xy - uCenter)/uSize*2.0, 0., 1.); }`,
      fragmentShader: `varying vec2 vVal; varying float vEdge;
        void main(){ float s = smoothstep(1.0, 0.35, abs(vEdge)); gl_FragColor = vec4(vVal*s, 0., 1.); }`,
      depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    this.stampScene = new THREE.Scene();
    const m = new THREE.Mesh(this.geo, this.stampMat);
    m.frustumCulled = false;
    this.stampScene.add(m);
    groundUniforms.uTrackSize.value = size;
    groundUniforms.uTrackRes.value = res;
  }

  /** Viereck in Weltkoordinaten (x,z), e0..e3 = Randkoordinate für weichen Rand, r = Rillentiefe, g = abgeschabt. */
  quad(x0, z0, e0, x1, z1, e1, x2, z2, e2, x3, z3, e3, r, g) {
    if (this.count >= this.maxQuads) return;
    // Rillen mit weichem Rand: quer etwas verbreitert, damit der Übergang über mehrere Bildpunkte der Spurtextur geht.
    // Sonst wird eine schräg verlaufende Spur treppig (Sägezahn an den Rändern).
    if (e0 === -1 && e1 === 1 && e2 === 1 && e3 === -1) {
      const m = AA_MARGIN;
      let ax = x1 - x0, az = z1 - z0, l = Math.hypot(ax, az) || 1; ax *= m / l; az *= m / l;
      x0 -= ax; z0 -= az; x1 += ax; z1 += az;
      let bx = x2 - x3, bz = z2 - z3; l = Math.hypot(bx, bz) || 1; bx *= m / l; bz *= m / l;
      x3 -= bx; z3 -= bz; x2 += bx; z2 += bz;
    }
    const p = this.pos, v = this.val;
    let i = this.count * 18, j = this.count * 12;
    const put = (x, z, e) => { p[i++] = x; p[i++] = z; p[i++] = e; v[j++] = r; v[j++] = g; };
    put(x0, z0, e0); put(x1, z1, e1); put(x2, z2, e2);
    put(x0, z0, e0); put(x2, z2, e2); put(x3, z3, e3);
    this.count++;
  }

  /** Runder Abdruck (z. B. Sturz, Landung). */
  blob(x, z, rad, r, g) {
    this.quad(x - rad, z - rad, 0.6, x + rad, z - rad, 0.6, x + rad, z + rad, 0.6, x - rad, z + rad, 0.6, r, g);
  }

  clear() { this.needClear = true; }

  update(px, pz) {
    const r = this.renderer;
    const texel = this.size / this.res;
    const nx = Math.round(px / texel) * texel, nz = Math.round(pz / texel) * texel;
    this.copyMat.uniforms.tPrev.value = this.a.texture;
    this.copyMat.uniforms.uOffset.value.set((nx - this.center.x) / this.size, (nz - this.center.y) / this.size);
    this.copyMat.uniforms.uKeep.value = this.needClear ? 0 : 1;
    this.needClear = false;
    this.center.set(nx, nz);
    const prevRT = r.getRenderTarget();
    const prevAuto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(this.b);
    r.render(this.copyScene, this.cam);
    if (this.count > 0) {
      this.stampMat.uniforms.uCenter.value.set(nx, nz);
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.aVal.needsUpdate = true;
      this.geo.setDrawRange(0, this.count * 6);
      r.render(this.stampScene, this.cam);
      this.count = 0;
    }
    r.setRenderTarget(prevRT);
    r.autoClear = prevAuto;
    const t = this.a; this.a = this.b; this.b = t;
    groundUniforms.uTrack.value = this.a.texture;
    groundUniforms.uTrackCenter.value.set(nx, nz);
  }
}

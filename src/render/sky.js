// Himmel, Sonne, Dunst und Fernberge (Entwurf 7.4), übernommen aus der Sommerfassung von Talsturm v2 (Tag v2-ski-basis,
// world.js) ohne Nacht und Rennserien-Stimmungen. Später Nachmittag, Sonne vor dem Fahrer (Gegenlicht).
// Die Gipfel wandern mit dem Fahrer mit; ihr Dunst steigt mit dem Abstand (0,04 + Abstand / 15000), der Nebel ebenso.
import * as THREE from 'three';
import { vnoise, fbm, mulberry32, clamp } from '../mathutil.js';
import { CRAG_GLSL } from './ultraglsl.js';
import { M, heben } from '../game/mood.js';

export const SUN_DIR = new THREE.Vector3(-0.5, 0.4, -0.77).normalize();   // Richtung zur Sonne
export const HAZE = new THREE.Color().setRGB(0.6, 0.69, 0.79);

/** Nebel wie der Dunst der Fernberge: dünn, erst in mehreren Kilometern dicht (sonst leuchtet fernes Gelände weiß). */
export function fogFor(view) { return { near: 220, far: Math.max(3000, view * 3.5) }; }

export class Sky {
  constructor(scene, q, seed = 0) {
    this.scene = scene; this.q = q; this.wseed = seed;
    const f = fogFor(q.view);
    scene.fog = new THREE.Fog(HAZE.clone(), f.near, f.far);
    this.fogFar = f.far;
    this.direkt = !q.post && !!M.nacht;   // ohne Nachbearbeitung rechnet niemand den dunklen Himmel hell
    this.hazeM = heben(M.haze, this.direkt);
    this.hemi = new THREE.HemisphereLight(q.ultra ? new THREE.Color().setRGB(0.76, 0.79, 0.84) : new THREE.Color().setRGB(0.55, 0.66, 0.9), new THREE.Color().setRGB(0.36, 0.32, 0.2), 1.05);
    const sun = new THREE.DirectionalLight(q.ultra ? new THREE.Color().setRGB(1.0, 0.91, 0.78) : new THREE.Color().setRGB(1.0, 0.86, 0.66), 3.0);
    sun.castShadow = q.shadow > 0 && !q.lowq && q.tier !== 'low';
    const S = q.shadowArea;
    this.shadowSize = S;
    if (sun.castShadow) {
      const n = Math.min(q.shadow, 4096);
      sun.shadow.mapSize.set(n, n);
      Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 700 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.035;
      sun.shadow.radius = 2.5;
    }
    if (M.sunCol) sun.color.setRGB(...M.sunCol);
    if (M.hemiCol) { this.hemi.color.setRGB(...M.hemiCol); this.hemi.groundColor.lerp(this.hemi.color, 0.35).multiplyScalar(0.8); }
    this.sun = sun;
    scene.add(this.hemi, sun, sun.target);
    this._lx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize();
    this._ly = new THREE.Vector3().crossVectors(SUN_DIR, this._lx).normalize();
    this._buildSky();
    this._buildPeaks();
    if (q.ultra) for (const m of [this.sky.material, this.peakMat]) { m.defines = { ...(m.defines || {}), ULTRA: '' }; m.needsUpdate = true; }
  }

  /** Je Bild: Himmel an die Kamera, Gipfel mit dem Fahrer, Schattenkamera auf Texel eingerastet (kein Flimmern). */
  /** Dunst der Welt am Fahrer (biome.js): Farbe und Dichte des Nebels gleiten mit. */
  biome(P) {
    const f = this.scene.fog;
    const h = this.hazeM, k = Math.max(0.12, P.fog * M.fog);
    f.color.setRGB(P.haze[0] * h[0], P.haze[1] * h[1], P.haze[2] * h[2]);
    f.far = this.fogFar * k; f.near = 220 * Math.max(0.25, k);
    this.peakTint.value.setRGB(P.peak[0] * M.peak[0], P.peak[1] * M.peak[1], P.peak[2] * M.peak[2]);
    this.peakHaze.value = Math.max(P.peakHaze, M.peakHaze); this.peakSand.value = P.sand;
    this.sky.material.uniforms.uHzK.value = Math.max(P.skyHaze, M.skyHaze);
    this.peaks.scale.y = 1 + (P.flankH - 1) * 0.5;   // Rotfels: Fernberge höher (Noah, 10.12.)
    // Nebelwald: gedämpfte Sonne, mehr Himmelslicht (bedeckt)
    this.sun.intensity = 3.0 * P.sun * M.sunK; this.hemi.intensity = 1.05 * (1 + 0.35 * (1 - P.sun)) * (this.hemiScale ?? 1.7) * M.hemiK;   // unter Ultra kein Himmelslicht aus der Umgebung, dafür hellere Schatten
  }

  update(camPos, riderPos, time = 0) {
    this.sky.position.copy(camPos);
    this.sky.material.uniforms.uTime.value = time;
    this.peaks.position.set(0, riderPos.y + 330, riderPos.z + 1200);
    const texel = (2 * this.shadowSize) / Math.max(1, this.sun.shadow.mapSize.x);
    const a = Math.round(riderPos.dot(this._lx) / texel) * texel, b = Math.round(riderPos.dot(this._ly) / texel) * texel, c = riderPos.dot(SUN_DIR);
    const t = this.sun.target.position;
    t.set(0, 0, 0).addScaledVector(this._lx, a).addScaledVector(this._ly, b).addScaledVector(SUN_DIR, c);
    this.sun.position.copy(t).addScaledVector(SUN_DIR, 350);
    this.sun.target.updateMatrixWorld();
  }

  dispose() {
    this.scene.remove(this.hemi, this.sun, this.sun.target, this.sky, this.peaks);
    this.sky.geometry.dispose(); this.sky.material.dispose(); this.peakMat.dispose();
    for (const m of this.peaks.children) m.geometry.dispose();
    if (this.sun.shadow.map) this.sun.shadow.map.dispose();
  }

  _buildSky() {
    const C = (c) => new THREE.Color().setRGB(...heben(c, this.direkt));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uHz: { value: this.scene.fog.color }, uHzK: { value: 0 }, uSun: { value: SUN_DIR }, uTime: { value: 0 }, uZen: { value: C(M.zen) }, uMid: { value: C(M.mid) }, uNacht: { value: M.nacht },
        uHor: { value: C(M.hor) }, uHalo: { value: M.halo ? C(M.halo) : this.q.ultra ? new THREE.Color().setRGB(0.62, 0.54, 0.42) : new THREE.Color().setRGB(1.0, 0.78, 0.5) }, uCloud: { value: C(M.cloud) },
        uCloudK: { value: M.cloudK } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec3 vDir; uniform vec3 uHz; uniform float uHzK; uniform vec3 uSun; uniform float uTime; uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uHalo; uniform vec3 uCloud; uniform float uCloudK; uniform float uNacht;
        // Sterne: je Zelle der Himmelskugel höchstens einer, hellere seltener, leichtes Funkeln
        float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        float sterne(vec3 d, float n, float dichte){ vec3 q = d * n, i = floor(q), f = fract(q) - 0.5; float h = h13(i); if (h > dichte) return 0.0;
          vec3 o = vec3(h13(i + 7.1), h13(i + 13.7), h13(i + 23.3)) * 0.6 - 0.3; float r = length(f - o), b = h13(i + 41.0);
          return smoothstep(0.13, 0.0, r) * (0.25 + 1.6 * b * b * b * b) * (0.8 + 0.2 * sin(uTime * (2.0 + 5.0 * b) + b * 90.0)); }
        float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
        float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x), mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float a=0.5, s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+7.1; a*=0.5; } return s; }
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 zen = uZen, mid = uMid, hor = uHor;   
          float t = clamp(h, 0., 1.);
          vec3 col = mix(hor, mid, smoothstep(0.0, 0.28, t));
          col = mix(col, zen, smoothstep(0.2, 0.95, t));
          float s = max(dot(d, uSun), 0.);
          col += uHalo * (pow(s, 1400.) * 40. * (1.0 - uNacht) + pow(s, 90.) * 0.55 + pow(s, 9.) * 0.16) * (1.0 - smoothstep(0.5, 0.95, uHzK));   // im dichten Nebel keine Sonnenscheibe
#ifdef ULTRA
          // Ultra: Haufenwolken aus zwei Ebenen, Eigenschatten aus der Dichte Richtung Sonne, helle Ränder im Gegenlicht,
          // feine Schleier hoch oben und Dunst über dem Horizont
          vec2 cuv = d.xz / (abs(d.y) + 0.16);
          vec2 wind = vec2(uTime * 0.005, uTime * 0.0015);
          vec2 sd = normalize(uSun.xz + 1e-4) * 0.09;
          float c = fbm(cuv * 1.1 + wind) * 0.72 + fbm(cuv * 3.9 + wind * 1.6 + 4.0) * 0.38;
          float cs = fbm(cuv * 1.1 + wind + sd) * 0.72 + fbm(cuv * 3.9 + wind * 1.6 + 4.0 + sd * 3.5) * 0.38;
          float cover = smoothstep(0.6, 0.9, c) * smoothstep(0.02, 0.2, h);
          float lit = clamp(0.62 + (c - cs) * 3.2, 0.25, 1.15);
          vec3 ccol = mix(vec3(0.58, 0.66, 0.8), vec3(1.2, 1.14, 1.05), lit) * uCloud;
          ccol += uHalo * pow(s, 7.) * (1.0 - smoothstep(0.6, 1.0, cover)) * 0.9;   // Silberrand
          col = mix(col, ccol, cover * 0.92 * uCloudK);
          float cirr = smoothstep(0.55, 0.85, fbm(vec2(cuv.x * 0.35, cuv.y * 2.4) + wind * 0.4 + 9.0)) * smoothstep(0.1, 0.5, h);
          col = mix(col, vec3(1.0, 0.99, 0.98), cirr * 0.22);
          col = mix(col, hor * 1.06, exp(-max(h, 0.0) * 16.0) * 0.35);
#else
          vec2 cuv = d.xz / (abs(d.y) + 0.22);
          float c = fbm(cuv * 1.3 + vec2(uTime*0.004, 0.));
          float cl = smoothstep(0.6, 0.86, c) * smoothstep(0.03, 0.25, h) * 0.6;
          vec3 ccol = mix(vec3(0.82, 0.88, 0.97), vec3(1.25, 1.18, 1.08), smoothstep(0.55, 0.9, c) * (0.4 + 0.6*pow(s, 3.))) * uCloud;
          col = mix(col, ccol, cl * uCloudK);
#endif
          if (uNacht > 0.5) {
            float frei = smoothstep(0.0, 0.22, h);
            vec3 bn = normalize(vec3(0.55, 0.42, 0.72)); float bd = dot(d, bn);   // Milchstraße: Band um einen Großkreis
            float band = exp(-bd * bd * 22.0), wolk = n2(d.xz * 5.0 + d.y * 3.0) * 0.6 + n2(d.zy * 11.0) * 0.4;
            col += vec3(0.05, 0.058, 0.085) * band * smoothstep(0.25, 0.8, wolk) * frei * (0.7 + 1.2 * uCloud.g / 0.065 * 0.3);
            float st = sterne(d, 90.0, 0.10 + 0.22 * band) + 0.6 * sterne(d, 170.0, 0.10 + 0.35 * band);
            col += vec3(0.86, 0.92, 1.0) * st * frei * 0.9;
            // Mond: Scheibe mit Flecken, weicher Hof
            float md = acos(clamp(dot(d, uSun), -1.0, 1.0)) / 0.030;
            vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), uSun)); vec2 muv = vec2(dot(d, mx), d.y - uSun.y) / 0.030;
            float fleck = n2(muv * 1.6 + 3.0) * 0.6 + n2(muv * 4.0 + 9.0) * 0.4;
            col = mix(col, vec3(1.15, 1.12, 1.0) * (0.62 + 0.55 * smoothstep(0.3, 0.7, fleck)), 1.0 - smoothstep(0.93, 1.0, md));
            col += vec3(0.16, 0.2, 0.3) * exp(-md * 0.55) + vec3(0.03, 0.04, 0.065) * exp(-md * 0.09);
          }
          col = mix(col, uHz, uHzK * (1.0 - 0.45 * max(h, 0.0) * (1.0 - uHzK)));   // Dunst der Welt, dicht: ganz bedeckt
          col += uHalo * (pow(s, 24.) * 0.35 + pow(s, 4.) * 0.08) * uHzK * uHzK;   // Sonne als matter Schein im Nebel
          gl_FragColor = vec4(col, 1.0);
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), mat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
  }


  /** Felstextur für die Fernberge (nur Ultra nutzt sie). */
  setRock(tex, mean) { this.peakRock.uRock.value = tex; this.peakRock.uRockMean.value = mean; this.peakRock.uRockOn.value = tex ? 1 : 0; }

  _buildPeaks() {
    this.peaks = new THREE.Group();
    this.scene.add(this.peaks);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    this.peakMat = mat;
    this.peakTint = { value: new THREE.Color(1, 1, 1) }; this.peakHaze = { value: 0 }; this.peakSand = { value: 0 };
    this.peakRock = { uRock: { value: null }, uRockOn: { value: 0 }, uRockMean: { value: 1 } };   // Felstextur (15.12.)
    // Ultra: Relief je Bildpunkt (Grate, Rinnen, Felsköpfe) als Höhenfeld in der Beleuchtung, Fels kommt an steilen
    // Stellen unter dem Schnee hervor. Ohne ULTRA wird nichts davon übersetzt: Bild wie bisher.
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uSunM = { value: SUN_DIR };
      sh.uniforms.uGlut = { value: M.glut ? new THREE.Vector4(M.glut[0] / M.peak[0], M.glut[1] / M.peak[1], M.glut[2] / M.peak[2], 1) : new THREE.Vector4(1, 1, 1, 0) };   // Alpenglühen
      sh.uniforms.uTint = this.peakTint;   // Tönung der Welt (biome.js)
      sh.uniforms.uHaze = { value: this.scene.fog.color }; sh.uniforms.uHazeK = this.peakHaze; sh.uniforms.uSand = this.peakSand;
      Object.assign(sh.uniforms, this.peakRock);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSP;\n#ifdef ULTRA\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec3 vCW;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSP = transformed;\n#ifdef ULTRA\nvCP = transformed;\nvCN = normal;\nvCW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uTint;\nuniform vec4 uGlut;\nuniform vec3 uHaze;\nuniform float uHazeK;\nuniform float uSand;\nvarying vec3 vSP;\n#ifdef ULTRA\nuniform vec3 uSunM;\nuniform sampler2D uRock;\nuniform float uRockOn;\nuniform float uRockMean;\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying vec3 vCW;\n' + CRAG_GLSL + '\n#endif')
        .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef ULTRA
{
  // Wie echte Alpenwände: Rinnen und Rippen entlang der Falllinie, quer liegende Felsbänder, Schnee in den Rinnen und auf
  // Absätzen, schneefreie Rippenkämme. Alles in Koordinaten der Berge selbst, das Muster wandert also nie über die Hänge.
  vec3 nn = normalize(vCN);
  float pw = length(fwidth(vCP));
  float steep = smoothstep(0.9, 0.5, nn.y);
  // senkrecht gestrecktes Rauschen: in steilen Wänden laufen Rinnen und Rippen damit die Falllinie hinab, ohne Wirbel
  float r1 = 1.0 - abs(2.0 * n3(vec3(vCP.x / 65.0, vCP.y / 340.0, vCP.z / 65.0)) - 1.0);
  float r2 = 1.0 - abs(2.0 * n3(vec3(vCP.x / 21.0, vCP.y / 120.0, vCP.z / 21.0) + 5.0) - 1.0);
  // Felsbänder: breit, unregelmäßig und leicht geneigt (Schichtung), nicht als gleichmäßige Linien
  float band = smoothstep(0.55, 0.8, n3(vec3(vCP.x / 260.0, (vCP.y + vCP.x * 0.12 + n3(vCP / 90.0) * 40.0) / 48.0, vCP.z / 260.0)));
  float f1 = 1.0 - smoothstep(10.0, 30.0, pw), f2 = 1.0 - smoothstep(6.0, 18.0, pw);
  float h = n3(vCP / 240.0) * 26.0 + r1 * 34.0 * steep + r2 * 4.0 * steep * f1 + band * 7.0 * steep * f2;
  vec3 nb = bumpN(vCP, nn, h);
  float lo = max(dot(nn, uSunM), 0.0), ln = max(dot(nb, uSunM), 0.0);
  diffuseColor.rgb *= clamp((0.55 + 1.05 * ln) / (0.55 + 1.05 * lo), 0.6, 1.5);
  float haze = clamp(0.04 + length(vCW - cameraPosition) / 15000.0, 0.04, 0.5);
  vec3 hz = vec3(0.6, 0.69, 0.79);
  // Schnee in den Rinnen der Felswände (nicht in senkrechten Stellen)
  float face = smoothstep(0.62, 0.48, nn.y);
  float gully = smoothstep(0.5, 0.12, r1) * face * smoothstep(0.18, 0.4, nb.y) * ${M.schnee ? '1.15' : 'smoothstep(650.0, 1150.0, vCP.y) * 0.6'};   // Sommer: Altschnee nur hoch oben
  vec3 snowC = mix(mix(vec3(0.56, 0.66, 0.86), vec3(0.96, 0.975, 1.0), clamp(ln * 1.4, 0.0, 1.0)), hz, haze);
  diffuseColor.rgb = mix(diffuseColor.rgb, snowC, gully * 0.8);
  // Fels an steilen Stellen und auf Rippenkämmen im Schnee; Felsbänder etwas dunkler
  float rockA = smoothstep(0.62, 0.44, nb.y) * smoothstep(0.3, 0.55, nn.y) * (0.45 + 0.55 * r1);
  diffuseColor.rgb *= 1.0 - 0.16 * face * (1.0 - gully) * (1.0 - haze);   // Felswände kräftiger
  vec3 rockC = vec3(0.36, 0.34, 0.31) * (0.85 - 0.2 * band) * (0.55 + 1.05 * ln) * (0.85 + 0.3 * n3(vCP / 9.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(rockC, hz, haze), rockA * 0.8);
  // Felstextur dreiseitig in den Koordinaten der Berge: Risse und Blöcke statt glatter Wellen
  if (uRockOn > 0.5) {
    vec3 tw = pow(abs(nn), vec3(4.0)); tw /= tw.x + tw.y + tw.z;
    vec3 k = vec3(0.3, 0.55, 0.15);
    float ta = dot(texture2D(uRock, vCP.zy / 46.0).rgb, k) * tw.x + dot(texture2D(uRock, vCP.xz / 46.0).rgb, k) * tw.y + dot(texture2D(uRock, vCP.xy / 46.0).rgb, k) * tw.z;
    float tb = dot(texture2D(uRock, vCP.zy / 190.0).rgb, k) * tw.x + dot(texture2D(uRock, vCP.xz / 190.0).rgb, k) * tw.y + dot(texture2D(uRock, vCP.xy / 190.0).rgb, k) * tw.z;
    float tk = steep * (1.0 - gully) * (1.0 - haze * 1.4);
    diffuseColor.rgb *= mix(1.0, clamp((ta * 0.5 + tb * 0.5) / uRockMean, 0.4, 1.5), clamp(tk, 0.0, 1.0) * 0.85);
  }
}
#endif
// Rotfels: waagrechte Sandsteinschichten in Creme, Orange und Rot, leicht gewellt (alle Stufen)
if (uSand > 0.01) {
  float sy = vSP.y + sin(vSP.x * 0.011) * 18.0 + sin(vSP.z * 0.007 + vSP.x * 0.003) * 26.0;
  sy += sin(sy * 0.011) * 35.0;   // ungleich dicke Schichten
  float b1 = 0.5 + 0.5 * sin(sy * 0.024), b2 = 0.5 + 0.5 * sin(sy * 0.067 + 1.3);
  vec3 sc = mix(vec3(1.05, 0.62, 0.42), vec3(0.74, 0.34, 0.23), smoothstep(0.3, 0.8, b1));
  sc = mix(sc, vec3(1.12, 0.9, 0.72), smoothstep(0.86, 0.97, b2) * 0.55 * (1.0 - b1));
  diffuseColor.rgb *= mix(vec3(1.0), sc, uSand);
}
if (uGlut.w > 0.5) diffuseColor.rgb *= mix(vec3(1.0), uGlut.rgb, smoothstep(-250.0, 950.0, vSP.y + sin(vSP.x * 0.006) * 90.0 + sin(vSP.z * 0.004 + 1.0) * 120.0));
diffuseColor.rgb = mix(diffuseColor.rgb * uTint, uHaze, uHazeK);`);
    };
    mat.customProgramCacheKey = () => 'mount3' + (mat.defines && mat.defines.ULTRA ? 'U' : '');
    const light = SUN_DIR;
    const peak = (x, z, baseY, R, H, seed, haze) => {
      const seg = Math.round(90 * (this.q.ultra ? 2.8 : this.q.sky ?? 1));   // Sparsam: gröber, Ultra: rund 11 m Gitter
      const g = new THREE.PlaneGeometry(2 * R, 2 * R, seg, seg);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const px = p.getX(i), pz = p.getZ(i);
        const r = Math.hypot(px, pz) / R;
        const base = Math.pow(Math.max(0, 1 - r), 1.2);
        const ridge = 1 - Math.abs(2 * vnoise((px / R) * 2.6 + seed, (pz / R) * 2.6 + seed * 1.7) - 1);
        const n = fbm((px / R) * 6 + seed * 3, (pz / R) * 6);
        const er = 1 - Math.abs(2 * vnoise((px / R) * 17 + seed * 2.3, (pz / R) * 17 + seed) - 1);   // feine Grate und Rinnen gegen glatte Riesenflächen
        let hy = 0.45 + 0.5 * ridge + 0.35 * n + 0.07 * er * Math.min(1, base * 3);
        if (this.q.ultra) {   // Ultra: feinere Grate, Rinnen und Rippen wie verwitterter Fels
          const e2 = 1 - Math.abs(2 * vnoise((px / R) * 43 + seed * 5.1, (pz / R) * 43 + seed) - 1);
          const e3 = 1 - Math.abs(2 * vnoise((px / R) * 97 + seed, (pz / R) * 97 + seed * 3.3) - 1);
          hy += (0.045 * e2 * e2 + 0.018 * e3) * Math.min(1, base * 4) * (0.4 + 0.6 * ridge);
        }
        p.setY(i, H * base * hy);
      }
      g.computeVertexNormals();
      const nrm = g.attributes.normal;
      const col = new Float32Array(p.count * 3);
      const c = new THREE.Color(), tmp = new THREE.Color();
      // Sommer: Wald unten, Almwiesen auf flachen Hängen, Kalkfels in den Wänden, Altschnee nur hoch oben in Rinnen
      const snow = new THREE.Color().setRGB(0.92, 0.93, 0.95), snowSh = new THREE.Color().setRGB(0.52, 0.6, 0.75);
      const wood = new THREE.Color().setRGB(0.045, 0.09, 0.05), meadow = new THREE.Color().setRGB(0.2, 0.28, 0.08), meadowDry = new THREE.Color().setRGB(0.34, 0.33, 0.14);
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / H, ny = nrm.getY(i);
        const lit = Math.max(0, nrm.getX(i) * light.x + ny * light.y + nrm.getZ(i) * light.z);
        const px = p.getX(i), pz = p.getZ(i);
        const nz = vnoise(px / 60 + seed, pz / 60);
        const n2 = fbm(px / 140 + seed * 1.3, pz / 140 + y * 5);
        const n3 = vnoise(px / 22 + seed, pz / 22);
        const shade = 0.5 + lit * 1.0;
        if (y < 0.22 + nz * 0.12) c.copy(wood).multiplyScalar(0.7 + lit * 0.8);
        else if (ny < 0.6 + nz * 0.12) {
          // Fels: Schichtung, warme Grautöne, Grasbänder auf Absätzen, Altschnee nur ganz oben in Rinnen
          const strata = 0.5 + 0.5 * Math.sin(y * 85 + n2 * 9 + n3 * 2);
          c.setRGB(0.3 + 0.12 * n2, 0.27 + 0.1 * n2, 0.23 + 0.06 * n2);
          c.multiplyScalar((0.62 + 0.34 * strata) * shade * (0.85 + 0.3 * n3));
          const ledge = Math.min(1, Math.max(0, (ny - 0.22 + (n2 - 0.5) * 0.6) * 2.4)) * (y < 0.75 ? 1 : 0.3);
          c.lerp(tmp.copy(meadow).multiplyScalar(shade), ledge * 0.75);
          const old = Math.min(1, Math.max(0, (y - 0.78 + (n2 - 0.5) * 0.25) * 6)) * (ny > 0.35 ? 1 : 0.4) * (n3 > 0.55 ? 1 : 0.25);
          c.lerp(tmp.copy(snowSh).lerp(snow, Math.min(1, lit * 1.4)), old * 0.85);
        }
        else {
          c.copy(meadow).lerp(meadowDry, Math.min(1, Math.max(0, n2 * 1.4 - 0.2))).multiplyScalar(shade);
          if (y > 0.8 + nz * 0.08) c.lerp(tmp.setRGB(0.4, 0.37, 0.3).multiplyScalar(shade), 0.5);   // hoch oben: karger Rasen mit Geröll statt Schnee
        }
        if (M.schnee) {   // Winter: Wiesen und Rinnen weiß, Wald überzuckert, steile Wände bleiben Fels
          const k = y < 0.22 + nz * 0.12 ? 0.42 + 0.2 * n3 : clamp((ny - 0.5 + (n2 - 0.5) * 0.5) * 3.6, 0.06, 0.97);
          c.lerp(tmp.copy(snowSh).lerp(snow, Math.min(1, lit * 1.3)), k);
        }
        c.lerp(HAZE, haze);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.translate(x, baseY, z);   // gleiche Lage wie vorher über m.position; so liegen alle Gipfel in einem Koordinatenraum
      const m = new THREE.Mesh(g, mat);
      m.frustumCulled = false;
      this.peaks.add(m);
    };
    const R = mulberry32(99 + this.wseed * 13), J = mulberry32(this.wseed * 7 + 3);
    const defs = [
      [-1500, 600, 1300, 2100], [1700, 300, 1500, 2400], [0, 1700, 1700, 2300],
      [-1900, -900, 1400, 2000], [1500, -1100, 1200, 1700], [-1700, -2400, 1500, 2200], [2000, -2600, 1600, 2500],
      [-1200, -4200, 1500, 1900], [900, -4700, 1700, 2300], [2600, -4300, 1500, 2000], [-2900, -3900, 1700, 2500],
      [0, -6200, 2200, 2700], [-3300, -1600, 1700, 2400], [3300, -1200, 1700, 2300], [3600, -5600, 2000, 2600], [-3400, -6000, 2000, 2500],
    ];
    for (let [x, z, Rr, H] of defs) {
      if (this.wseed) { x += (J() - 0.5) * 900; z += (J() - 0.5) * 700; H *= 0.8 + 0.4 * J(); }   // Endlos: Fernberge je Welt anders
      const dist = Math.hypot(x, z + 1200);
      peak(x, z, -900, Rr, H, R() * 50, clamp(0.04 + dist / 15000, 0.04, 0.5));
    }
  }
}

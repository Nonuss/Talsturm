// Nachbearbeitung nach Grafikstufe (Prinzip aus Gipfelsturm, eigener Aufbau):
// 'voll' (Ultra): Umgebungsverdeckung (GTAO, halbe Auflösung, nur um die Kamera), schwache Lichtstrahlen durch Bäume und Grate
//   (seit v27 zurückhaltend wie auf einem Foto, vorher war das Licht übertrieben),
//   Bewegungsunschärfe bei Tempo, Tiefenunschärfe in den Trick-Kameras, Leuchten, Farblook.
// 'leuchten' (Hoch): Leuchten der hellen Stellen und Farblook.
// null: direkt zeichnen, kein Zwischenbild (Mittel, Niedrig, Sparsam).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { SUN_DIR } from './sky.js';
import { M } from '../game/mood.js';
import { smoothstep } from '../mathutil.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

const UFX = /* glsl */ `uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform sampler2D tAO; uniform vec3 uSunUV; uniform vec3 uSunCol;
uniform vec3 uRider; uniform mat4 uInvProj; uniform mat4 uCamWorld; uniform mat4 uPrevVP; uniform float uMB; uniform float uDof; uniform float uFocus;
uniform vec2 uRes; varying vec2 vUv;
vec3 vpos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 c = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return c.xyz / c.w; }
float coc(float d){ return clamp(abs(d - uFocus) / max(d, 0.1) * uDof, 0.0, 1.0) * 9.0; }
float gAoK;
// Ungültige Bildpunkte (NaN, unendlich) hier abfangen: das Leuchten danach würde aus einem einzigen ein schwarzes Bild machen
vec3 heil(vec3 c){ return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 1000.0); }
vec3 colAt(vec2 uv){ float ao = texture2D(tAO, uv).r; return heil(texture2D(tDiffuse, uv).rgb) * mix(1.0, isnan(ao) ? 1.0 : ao, gAoK); }
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec3 vp = vpos(vUv);
  float dist = -vp.z;
  // Am Fahrer keine Verdeckung (sonst körniger Fleck unter dem Rad), in der Ferne liegt ohnehin Dunst
  gAoK = smoothstep(1.2, 2.4, length((uCamWorld * vec4(vp, 1.0)).xyz - uRider)) * (1.0 - smoothstep(60.0, 110.0, dist));
  vec3 col = colAt(vUv);
  float jit = h12(gl_FragCoord.xy);
  if (uDof > 0.001) {
    // Tiefenunschärfe in den Trick-Kameras; scharfer Vordergrund verschmiert nicht in den Hintergrund
    float r = coc(dist);
    if (r > 0.6) {
      vec3 acc = col; float ws = 1.0;
      for (int i = 0; i < 16; i++) {
        float a = (float(i) + jit) * 2.39996, rr = sqrt((float(i) + 0.5) / 16.0) * r;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * rr / uRes;
        float w = clamp(coc(-vpos(uv).z) - rr + 1.0, 0.0, 1.0);
        acc += colAt(uv) * w; ws += w;
      }
      col = acc / ws;
    }
  } else if (uMB > 0.001) {
    // Bewegungsunschärfe aus der Kamerabewegung; Fahrer und Rad bleiben scharf
    vec4 pc = uPrevVP * (uCamWorld * vec4(vp, 1.0));
    if (pc.w > 0.0) {
      vec2 vel = (vUv - (pc.xy / pc.w * 0.5 + 0.5)) * uMB * smoothstep(4.0, 16.0, dist);
      float L = length(vel); if (L > 0.025) vel *= 0.025 / L;
      if (length(vel * uRes) > 1.5) {
        vec3 acc = col; float ws = 1.0;
        for (int i = 0; i < 8; i++) {
          vec2 uv = vUv + vel * ((float(i) + jit) / 8.0 - 0.5);
          float w = smoothstep(3.5, 6.0, -vpos(uv).z);
          acc += colAt(uv) * w; ws += w;
        }
        col = acc / ws;
      }
    }
  }
  // Lichtstrahlen: vom Bildpunkt zur Sonne laufen und freien Himmel zählen; Kronen, Grate und Fahrer schneiden Schattenbahnen
  vec2 sdl = uSunUV.xy - vUv;
  float fall = exp(-length(sdl * vec2(uRes.x / uRes.y, 1.0)) * 1.6) * uSunUV.z;
  if (fall > 0.012) {
    vec2 stp = sdl / 18.0, uv = vUv + stp * jit;
    float acc = 0.0, wsum = 0.0, wgt = 1.0;
    for (int i = 0; i < 18; i++) {
      uv += stp;
      vec2 inb = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      acc += step(0.99999, texture2D(tDepth, uv).x) * inb.x * inb.y * wgt; wsum += wgt; wgt *= 0.93;
    }
    float airW = texture2D(tDepth, vUv).x >= 0.99999 ? 1.0 : smoothstep(15.0, 400.0, dist);
    col += uSunCol * (acc / wsum) * fall * airW;
  }
  gl_FragColor = vec4(heil(col), 1.0);
}`;

// Farblook nach der Tonkurve: sanfte S-Kurve, Schatten kühl, Lichter warm, leichte Vignette
const GRADE = /* glsl */ `uniform sampler2D tDiffuse; uniform float uVig; uniform float uSat; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uSat);
  c = c + (c - 0.5) * 0.07 * (1.0 - abs(c - 0.5) * 2.0);
  c *= mix(vec3(0.985, 0.997, 1.015), vec3(1.015, 1.0, 0.98), smoothstep(0.25, 0.85, l));
  vec2 q = vUv - 0.5;
  c *= 1.0 - uVig * smoothstep(0.35, 0.85, length(q * vec2(1.15, 1.0)));
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export class Post {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.mode = null; this.c = null;
    this.prevVP = new THREE.Matrix4(); this.curVP = new THREE.Matrix4(); this.prevCam = new THREE.Vector3(); this.prevFov = 0;
    this.box = new THREE.Box3(); this.v = new THREE.Vector3(); this.v2 = new THREE.Vector3();
    this.w = 1; this.h = 1; this.pr = 1;
  }

  /** mode: 'voll' | 'leuchten' | null; msaa: Kantenglättung des Zwischenbilds. */
  setMode(mode, msaa = 4) {
    if (mode === this.mode) return;
    this.dispose();
    this.mode = mode || null;
    if (!this.mode) return;
    const R = this.renderer, full = this.mode === 'voll';
    // Kantenglättung im Zwischenbild kostet viel (gemessen 11 ms bei 2048 mal 1536); bei Pixeldichte ab 1,75 sieht man
    // die Kanten kaum, dort ohne, sonst zweifach
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: dpr >= 1.75 ? 0 : Math.min(msaa, 2) });
    if (full) rt.depthTexture = new THREE.DepthTexture(1, 1);
    const C = new EffectComposer(R, rt);
    // zweites Zwischenbild mit eigener Tiefentextur (der Composer klont das erste ohne sie)
    if (full) { C.renderTarget2.depthTexture = new THREE.DepthTexture(1, 1); }
    C.addPass(new RenderPass(this.scene, this.camera));
    if (full) {
      const gtao = new GTAOPass(this.scene, this.camera, 1, 1, { depthTexture: new THREE.DepthTexture(1, 1) },
        { radius: 1.2, distanceExponent: 1.4, thickness: 1.6, scale: 1.5, samples: 8, distanceFallOff: 1 }, { radius: 6, samples: 8, rings: 2 });
      gtao.output = GTAOPass.OUTPUT.Off;   // nur rechnen, eingemischt wird im eigenen Durchgang
      gtao.needsSwap = false;
      const size = gtao.setSize.bind(gtao);
      gtao.setSize = (w, h) => size(Math.max(1, Math.round(w * 0.5)), Math.max(1, Math.round(h * 0.5)));
      const ufx = new ShaderPass({
        uniforms: {
          tDiffuse: { value: null }, tDepth: { value: null }, tAO: { value: null }, uInvProj: { value: new THREE.Matrix4() },
          uCamWorld: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uSunUV: { value: new THREE.Vector3() },
          uSunCol: { value: new THREE.Color().setRGB(...M.strahl) }, uRider: { value: new THREE.Vector3() }, uMB: { value: 0 }, uDof: { value: 0 },
          uFocus: { value: 5 }, uRes: { value: new THREE.Vector2(1, 1) },
        },
        vertexShader: VS, fragmentShader: UFX,
      });
      // GTAO liest die Tiefe aus dem normalen Bilddurchgang (kein zweites Zeichnen der Szene)
      const render = gtao.render.bind(gtao);
      gtao.render = (r, wb, rb, dt, mask) => {
        const d = rb.depthTexture;
        for (const m of [gtao.gtaoMaterial, gtao.pdMaterial, gtao.depthRenderMaterial, ufx.material]) m.uniforms.tDepth.value = d;
        render(r, wb, rb, dt, mask);
      };
      C.addPass(gtao);
      C.addPass(ufx);
      ufx.uniforms.tAO.value = gtao.pdRenderTarget.texture;   // ShaderPass kopiert Uniform-Texturen, deshalb erst hier
      this.gtao = gtao; this.ufx = ufx;
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), (full ? 0.08 : 0.24) + 0.16 * M.nacht, 0.5, full ? 1 : 0.92);
    const bsize = this.bloom.setSize.bind(this.bloom);   // Leuchten in halber Auflösung: weich genug, halb so teuer
    this.bloom.setSize = (w, h) => bsize(Math.max(1, Math.round(w * 0.5)), Math.max(1, Math.round(h * 0.5)));
    C.addPass(this.bloom);
    C.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uVig: { value: full ? 0.1 : 0.18 }, uSat: { value: full ? 1.0 : 1.06 } }, vertexShader: VS, fragmentShader: GRADE });
    C.addPass(this.grade);
    this.c = C;
    this.setSize(this.w, this.h, this.pr);
  }

  setSize(w, h, pr) {
    this.w = w; this.h = h; this.pr = pr;
    if (!this.c) return;
    this.c.setPixelRatio(pr);
    this.c.setSize(w, h);
  }

  /** Je Bild vor render(): Sonne auf dem Schirm, Fahrer, Kamera-Matrizen. st = { rider, speed, dof, focus }. */
  frame(st) {
    if (this.mode !== 'voll') return;
    const cam = this.camera, c = cam.position, u = this.ufx.uniforms;
    cam.updateMatrixWorld();
    this.box.min.set(c.x - 60, c.y - 60, c.z - 60); this.box.max.set(c.x + 60, c.y + 60, c.z + 60);
    this.gtao.setSceneClipBox(this.box);
    u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uCamWorld.value.copy(cam.matrixWorld);
    this.curVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const cut = c.distanceTo(this.prevCam) > 6 || Math.abs(cam.fov - this.prevFov) > 4;   // Schnitt: nicht verwischen
    u.uPrevVP.value.copy(cut ? this.curVP : this.prevVP);
    this.prevVP.copy(this.curVP); this.prevCam.copy(c); this.prevFov = cam.fov;
    u.uMB.value = 0.32 * smoothstep(9, 22, st.speed || 0) * (1 - (st.dof || 0));
    u.uDof.value = (st.dof || 0) * 1.1;
    u.uFocus.value = st.focus || 5;
    if (st.rider) u.uRider.value.copy(st.rider);
    const el = this.renderer.domElement;
    u.uRes.value.set(el.width, el.height);
    const t = this.v.copy(SUN_DIR).multiplyScalar(1000).add(c).project(cam);
    const front = t.z < 1 && cam.getWorldDirection(this.v2).dot(SUN_DIR) > 0.05;
    const off = Math.max(0, Math.max(Math.abs(t.x), Math.abs(t.y)) - 1);
    u.uSunUV.value.set(t.x * 0.5 + 0.5, t.y * 0.5 + 0.5, front ? 0.14 * M.strahlK * Math.exp(-off * 2.6) : 0);
  }

  render() {
    if (this.c) this.c.render();
    else this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (!this.c) return;
    for (const p of this.c.passes) p.dispose?.();
    this.c.renderTarget1.dispose(); this.c.renderTarget2.dispose();
    this.c = null; this.gtao = this.ufx = this.bloom = this.grade = null;
  }
}

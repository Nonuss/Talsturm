// Staub und Erdbrocken hinter dem Hinterrad (aus der Ski-Fassung particles.js, nur Spray).
// Staub leuchtet, wenn die Sonne vor dem Blick steht (Gegenlicht): Streuung nach dem Winkel zwischen Blick und SUN_DIR.
import * as THREE from 'three';
import { SUN_DIR } from './sky.js';
import { M } from '../game/mood.js';

const DUSTY = { 'Erde fest': 1, 'Erde lose': 1.6 };

/** Staubteilchen je Sekunde: rollend ab 4 m/s, stark beim Rutschen (slip = Rutschtempo in m/s, phys.skid). */
export function dustRate(speed, slip, surfaceName, q) {
  const k = M.schnee ? (surfaceName === 'Holz' ? 0 : 1.5) : DUSTY[surfaceName];   // im Winter stiebt überall Schnee
  if (!k || !q.dust || M.regen) return 0;   // nasser Boden staubt nicht
  const roll = Math.max(0, speed - 4) * 5;
  const slide = speed > 1 ? Math.max(0, slip - 0.3) * 30 : 0;
  return k * (roll + slide);
}

const MAX = 3000;

export class Dust {
  constructor(scene, q) {
    this.q = q;
    this.pos = new Float32Array(MAX * 3);
    this.vel = new Float32Array(MAX * 3);
    this.data = new Float32Array(MAX * 3);   // Größe, Deckkraft, Brocken (0/1)
    this.life = new Float32Array(MAX); this.maxLife = new Float32Array(MAX);
    this.size0 = new Float32Array(MAX); this.grav = new Float32Array(MAX); this.alp = new Float32Array(MAX);
    this.grow = new Float32Array(MAX); this.drag = new Float32Array(MAX);
    this.next = 0; this.acc = 0; this.live = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aData', new THREE.BufferAttribute(this.data, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 600 }, uSun: { value: SUN_DIR.clone() }, uSunCol: { value: new THREE.Color(1.0, 0.8, 0.52) }, uLicht: { value: new THREE.Color().setRGB(...M.licht) }, uSchnee: { value: M.schnee } },
      vertexShader: `attribute vec3 aData; varying float vA; varying float vGlow; varying float vClod; uniform float uScale; uniform vec3 uSun;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
          vGlow = pow(max(dot(normalize(wp - cameraPosition), uSun), 0.0), 4.0);
          float dist = -mv.z;
          vA = aData.y * smoothstep(2.0, 8.0, dist);   // nah an der Kamera durchsichtig (sonst helle Scheiben)
          vClod = aData.z;
          gl_PointSize = aData.x * uScale / max(0.1, dist); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; varying float vGlow; varying float vClod; uniform vec3 uSunCol; uniform vec3 uLicht; uniform float uSchnee;
        void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q);
          float a = (vClod > 0.5 ? smoothstep(0.5, 0.35, d) : smoothstep(0.5, 0.05, d)) * vA; if (a < 0.004) discard;
          // trockene Erde: oben sonnig warm, unten im Eigenschatten; im Gegenlicht hell durchleuchtet
          vec3 col = mix(vec3(0.34, 0.27, 0.2), vec3(0.7, 0.58, 0.43), smoothstep(0.25, -0.35, q.y) * 0.7 + 0.3);
          col = mix(col, mix(vec3(0.66, 0.72, 0.84), vec3(0.94, 0.96, 1.0), smoothstep(0.25, -0.35, q.y)), uSchnee);
          if (vClod > 0.5) col *= mix(0.45, 0.95, uSchnee);
          else col += uSunCol * vGlow * 1.3;
          col = min(col, vec3(1.05)) * uLicht;   // kein Bloom-Fleck auf Ultra
          gl_FragColor = vec4(col, a * (1.0 + vGlow * 0.7 * (1.0 - vClod))); }`,
      transparent: true, depthWrite: false,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
  }

  _one(x, y, z, vx, vy, vz, size, life, grav, alpha, grow, drag) {
    const i = this.next;
    this.next = (this.next + 1) % MAX;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3);
    this.life[i] = life; this.maxLife[i] = life; this.size0[i] = size;
    this.grav[i] = grav; this.alp[i] = alpha; this.grow[i] = grow; this.drag[i] = drag;
  }

  /** Teilchen am Aufstandspunkt pos ausstoßen; vel = Radtempo, rate aus dustRate, slip für Erdbrocken. */
  emit(pos, vel, rate, dt, slip = 0) {
    if (rate <= 0) return;
    this.acc += rate * dt;
    const R = Math.random;
    while (this.acc >= 1) {
      this.acc -= 1;
      const j = 0.25;
      this._one(pos.x + (R() - 0.5) * j, pos.y + 0.05 + R() * 0.1, pos.z + (R() - 0.5) * j,
        vel.x * 0.25 + (R() - 0.5) * 1.2, 0.4 + R() * 1.1, vel.z * 0.25 + (R() - 0.5) * 1.2,
        0.35 + R() * 0.35, 1.6 + R() * 1.6, 0.25, 0.32, 3.2, 1.6);
      if (slip > 1.5 && R() < 0.25) {   // Erdbrocken fliegen beim Rutschen weg
        this._one(pos.x, pos.y + 0.08, pos.z, vel.x * 0.5 + (R() - 0.5) * 2, 1.2 + R() * 2, vel.z * 0.5 + (R() - 0.5) * 2,
          0.035 + R() * 0.03, 0.8 + R() * 0.4, 9.8, 0.95, 0, 0.4);
      }
    }
  }

  update(dt, camera, viewH) {
    const { pos, vel, life, maxLife, data, size0, grav, alp, grow, drag } = this;
    let live = 0;
    for (let i = 0; i < MAX; i++) {
      const j = i * 3;
      if (life[i] <= 0) { if (data[j + 1] !== 0) { data[j] = 0; data[j + 1] = 0; } continue; }
      live++;
      life[i] -= dt;
      const dr = Math.exp(-dt * drag[i]);
      vel[j] *= dr; vel[j + 1] = vel[j + 1] * dr - grav[i] * dt; vel[j + 2] *= dr;
      pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
      const t = Math.max(0, life[i] / maxLife[i]);
      data[j] = size0[i] * (1 + (1 - t) * grow[i]);
      data[j + 1] = t * t * alp[i] * Math.min(1, (1 - t) * 12);
      data[j + 2] = grow[i] === 0 ? 1 : 0;
    }
    this.live = live;
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aData.needsUpdate = true;
    if (camera && viewH) this.mat.uniforms.uScale.value = viewH / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }

  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

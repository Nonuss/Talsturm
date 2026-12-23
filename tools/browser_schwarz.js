// Prüfhilfe für den Browser (nur Entwicklung): sucht schwarze Bilder und ungültige Bildpunkte (NaN, unendlich) an den Stationen.
// const S = await import('/tools/browser_schwarz.js'); await S.suche('mode=park&q=high', [[0, -3455]], 200);
import * as THREE from 'three';
import { spiel } from './browser_raeder.js';
import { send } from './browser_bench.js';

/** Zählt ungültige Bildpunkte der Szene in einem Zwischenbild mit halber Genauigkeit; Rückgabe [NaN, unendlich, erste Stelle]. */
export function zaehle(G, rt, buf) {
  G.renderer.setRenderTarget(rt); G.renderer.render(G.scene, G.camera);
  G.renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf); G.renderer.setRenderTarget(null);
  let nan = 0, inf = 0, at = null;
  for (let i = 0; i < buf.length; i++) if ((buf[i] & 0x7c00) === 0x7c00) { if (buf[i] & 0x3ff) nan++; else inf++; at ||= [(i >> 2) % rt.width, Math.floor((i >> 2) / rt.width)]; }
  return [nan, inf, at];
}

/** stellen: [x, z] oder [x, z, Höhe]; n Bilder je Stelle, die Kamera dreht sich einmal rundum und geht dabei langsam weiter. */
export async function suche(query, stellen, n = 120, { szene = true, post = true, ms = 40000, ohne = '', bild = '' } = {}) {
  const { G, fr } = await spiel(query), out = [], t0 = performance.now(), gl = G.renderer.getContext();
  const W = 600, H = 375, rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), buf = new Uint16Array(W * H * 4);
  const cw = gl.drawingBufferWidth, ch = gl.drawingBufferHeight, px = new Uint8Array(cw * ch * 4);
  for (const [x, z, up = 1.6] of stellen) {
    const t = G.line.trails[0]; G.loop.place(Math.min(t.len ?? 1e9, Math.max(5, t.nearest(x, z).s)), false, false, t); G.phys.reset(-z, x, 0);
    for (let i = 0; i < 3; i++) G.frame(1 / 60);
    G.paused = true;
    const set = (i) => { const a = i / n * Math.PI * 2, X = x + Math.sin(a * 3) * 4, Z = z + Math.cos(a * 2) * 4; G.camera.near = 0.05; G.camera.position.set(X, G.terrain.height(X, Z) + up, Z); G.camera.lookAt(X + Math.sin(a) * 10, G.terrain.height(X, Z) + up - 0.8, Z + Math.cos(a) * 10); G.camera.updateProjectionMatrix(); G.camera.updateMatrixWorld(); };
    set(0); await G.ready(4000);
    for (let i = 0; i < 700 && G.park.guestView; i++) { set(0); G.park.guestView.update(0.01, G.camera, null); }
    if (ohne) G.park[ohne].group.visible = false;
    const r = { x, z, nan: 0, inf: 0, dunkel: [], hell: [999, 0], bilder: 0, erste: null };
    let vor = null;
    for (let i = 0; i < n && performance.now() - t0 < ms; i++) {
      set(i); G.park.guestView?.update(1 / 60, G.camera, null); G.park.crewView?.update(G.camera);
      if (szene) { const [a, b, at] = zaehle(G, rt, buf); if (a || b) { r.nan += a > 0; r.inf += b > 0; if (!r.erste && bild) await send(`${bild}_${out.length}`, await G.shot()); r.erste ||= [i, at, a, b]; } }
      if (!post) { r.bilder++; if (i % 10 === 9) await new Promise((q) => setTimeout(q, 0)); continue; }
      set(i); G.post.frame({ rider: G.camera.position, speed: 0, dof: 0, focus: 5 }); G.post.render();
      gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let s = 0, k = 0, schwarz = 0; for (let j = 0; j < px.length; j += 412) { const v = px[j] + px[j + 1] + px[j + 2]; s += v; k++; if (v < 6) schwarz++; }
      s /= k * 3; r.hell = [Math.min(r.hell[0], +s.toFixed(1)), Math.max(r.hell[1], +s.toFixed(1))]; r.bilder++;
      const an = schwarz / k; r.max = Math.max(r.max || 0, +an.toFixed(3));
      // Sprung: deutlich mehr Schwarz als im Bild davor und danach heißt Aufblitzen
      if (vor !== null && an > vor + 0.03) { r.dunkel.push([i, +vor.toFixed(3), +an.toFixed(3)]); if (bild && r.dunkel.length < 4) await send(`${bild}_${out.length}_${i}`, G.renderer.domElement.toDataURL('image/jpeg', 0.8)); }
      vor = an;
      if (i % 10 === 9) await new Promise((q) => setTimeout(q, 0));
    }
    out.push(r); G.paused = false;
  }
  fr.remove(); return out;
}

/** Verfolgt einen ungültigen Punkt durch die Nachbearbeitung: [Bild, NaN in der Szene, NaN nach dem Leuchten, Anteil Schwarz im fertigen Bild]. */
export async function kette(query, [x, z, up = 1.6], n = 200, { ms = 36000, w = 1200, h = 750, bild = '', gift = false, start = 0 } = {}) {
  const { G, fr } = await spiel(query), out = [], t0 = performance.now(), gl = G.renderer.getContext(), P = G.post;
  G.paused = true; const t = G.line.trails[0]; G.loop.place(Math.max(5, t.nearest(x, z).s), false, false, t);
  P.setSize(w, h, 1); G.renderer.setPixelRatio(1); G.renderer.setSize(w, h, false);
  const buf = new Uint16Array(w * h * 4), px = new Uint8Array(w * h * 4), C = P.c;
  const lies = (rt) => { G.renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf); let k = 0, at = null; for (let i = 0; i < buf.length; i += 4) if ((buf[i] & 0x7c00) === 0x7c00) { k++; at ||= [i / 4 % w, Math.floor(i / 4 / w)]; } return [k, at]; };
  const N = {}, wrap = (p, name) => { const f = p.render.bind(p); p.render = (r, wb, rb, ...a) => { f(r, wb, rb, ...a); N[name] = lies(rb); }; };
  wrap(C.passes[0], 'szene'); wrap(P.bloom, 'leuchten');
  const set = (i) => { const a = i / n * Math.PI * 2, X = x + Math.sin(a * 3) * 4, Z = z + Math.cos(a * 2) * 4; G.camera.near = 0.05; G.camera.position.set(X, G.terrain.height(X, Z) + up, Z); G.camera.lookAt(X + Math.sin(a) * 10, G.terrain.height(X, Z) + up - 0.8, Z + Math.cos(a) * 10); G.camera.updateProjectionMatrix(); G.camera.updateMatrixWorld(); };
  if (gift) {   // Gegenprobe: ein kleines Dreieck, das absichtlich ungültige Zahlen schreibt
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.02), new THREE.ShaderMaterial({ uniforms: { z: { value: NaN } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float z; void main(){ gl_FragColor = vec4(vec3(z), 1.0); }' }));
    const w2 = fr.contentWindow; for (const q of [...Object.values(m.geometry.attributes), m.geometry.index]) q.array = new w2[q.array.constructor.name](q.array);   // Felder aus dem Rahmen
    m.position.set(0, 0, -1); m.frustumCulled = false; G.camera.add(m); G.scene.add(G.camera);
  }
  set(0); await G.ready(4000);
  for (let i = 0; i < 700; i++) { set(0); G.park.guestView.update(0.01, G.camera, null); }
  let bilder = 0, shots = 0;
  for (let i = start; i < n && performance.now() - t0 < ms; i++) {
    set(i); G.park.guestView.update(1 / 60, G.camera, null); G.park.crewView?.update(G.camera);
    P.frame({ rider: G.camera.position, speed: 0, dof: 0, focus: 5 }); P.render(); bilder++;
    if (N.szene[0] || N.leuchten[0]) {
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let k = 0; for (let j = 0; j < px.length; j += 4) if (px[j] + px[j + 1] + px[j + 2] === 0) k++;
      out.push([i, N.szene, N.leuchten[0], +(k / w / h).toFixed(3)]);
      if (bild && shots++ < 3) await send(`${bild}_${shots}`, G.renderer.domElement.toDataURL('image/jpeg', 0.85));
    }
    if (i % 10 === 9) await new Promise((q) => setTimeout(q, 0));
  }
  fr.remove(); return { bilder, treffer: out.length, out: out.slice(0, 8) };
}

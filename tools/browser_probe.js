// Prüfhilfe für den Browser (nur Entwicklung): was kostet ein Bild? Misst an einer Stelle mit und ohne Bäume, Boden, Gras,
// Pflanzen und Schatten: { Teil: [Mittel in ms, Dreiecke in Tausend, Zeichenaufrufe] }.
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export async function probe(q, trail = 2, s = 2160, n = 24, W = 1024, H = 768) {
  const fr = document.createElement('iframe');
  fr.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:99;border:0`;
  document.body.append(fr);
  if (window.__game) window.__game.renderer.setAnimationLoop(null);
  fr.src = `/?mode=park&q=${q}&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow;
  while (!w.__game) await warte(50);
  const G = w.__game;
  G.renderer.setAnimationLoop(null);
  await warte(2500);
  G.loop.place(s, false, false, G.line.trails[trail]);
  await G.ready(9000);
  for (let i = 0; i < 30; i++) G.frame(1 / 60);
  G.paused = true;
  const gl = G.renderer.getContext(), px = new w.Uint8Array(4), info = G.renderer.info;
  info.autoReset = false;
  const m = () => {
    const T = [];
    for (let i = 0; i < n; i++) { const a = performance.now(); info.reset(); G.frame(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(performance.now() - a); }
    T.sort((a, b) => a - b);
    return [+T[n >> 1].toFixed(1), Math.round(info.render.triangles / 1e3), info.render.calls];
  };
  const sets = {}, add = (k, o) => (sets[k] ||= []).push(o);
  G.scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.tree) add('baeume', o);
    else if (o.geometry.attributes.gmix) add('boden', o);
    else if (o.geometry.isInstancedBufferGeometry) add('gras', o);
    else if (o.userData.plant) add('pflanzen', o);
  });
  const out = { alles: m() };
  for (const k in sets) { const L = sets[k].map((o) => o.layers.mask); sets[k].forEach((o) => { o.layers.mask = 0; }); out[`ohne ${k}`] = m(); sets[k].forEach((o, i) => { o.layers.mask = L[i]; }); }
  G.renderer.shadowMap.autoUpdate = false; out['ohne Schatten'] = m(); G.renderer.shadowMap.autoUpdate = true;
  fr.remove();
  return out;
}

/** Bilder in einem eigenen Rahmen: bilder('mode=park&q=high', [['name', trailIndex oder null, s, freieKamera?]]) */
export async function bilder(qs, list, B) {
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;left:0;top:0;width:1024px;height:768px;z-index:99;border:0';
  document.body.append(fr); fr.src = `/?${qs}&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow;
  while (!w.__game) await new Promise((r) => setTimeout(r, 50));
  const G = w.__game;
  G.renderer.setAnimationLoop(null);
  await new Promise((r) => setTimeout(r, 2500));
  for (const [n, t, s, cam] of list) {
    G.paused = false; G.loop.place(s, true, false, t === null ? undefined : G.line.trails[t]);
    await G.ready(8000);
    for (let i = 0; i < 50; i++) G.frame(1 / 60);
    if (cam) cam(G);
    await B.send(n, await G.shot());
  }
  const e = G.renderer.getContext().getError();
  fr.remove();
  return e;
}

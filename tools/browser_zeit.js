// Prüfhilfe für den Browser (nur Entwicklung): Bildzeit je Grafikstufe und Stimmung an derselben Stelle
// (Große Linie ab 2160 m, wie seit v26): { 'stufe stimmung': [Mittel, 95 Prozent, längstes] } in ms.
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export async function zeit(stufe, stimmung, n = 120, url = '', W = 1024, H = 768) {
  const fr = document.createElement('iframe');
  fr.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:99;border:0`;
  document.body.append(fr);
  window.__game?.renderer.setAnimationLoop(null);
  fr.src = `${url || '/'}?mode=park&q=${stufe}&stimmung=${stimmung}&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow;
  while (!w.__game) await warte(50);
  const G = w.__game;
  G.renderer.setAnimationLoop(null);
  await warte(1500);
  G.loop.place(2160, false, false, G.line.trails[2]);
  await G.ready(9000);
  G.setAuto((inp) => { inp.pedal = 0.5; });
  const gl = G.renderer.getContext(), px = new w.Uint8Array(4), T = [];
  for (let i = 0; i < n + 25; i++) { const a = performance.now(); G.frame(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i >= 25) T.push(performance.now() - a); }
  T.sort((a, b) => a - b);
  fr.remove();
  return [T.reduce((a, b) => a + b, 0) / n, T[Math.floor(n * 0.95)], T[n - 1]].map((x) => +x.toFixed(1));
}

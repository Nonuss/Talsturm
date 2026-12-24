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
/** Kosten der Gegner: Start am Grathang, Feld alle 10 Bilder ein und aus: [mit, ohne] im Mittel in ms. */
export async function gegnerZeit(stufe, n = 160) {
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;left:0;top:0;width:1024px;height:768px;z-index:99;border:0';
  document.body.append(fr);
  window.__game?.renderer.setAnimationLoop(null);
  fr.src = `/?mode=rennen&q=${stufe}&stimmung=tag&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow;
  while (!w.__game) await warte(50);
  const G = w.__game;
  G.renderer.setAnimationLoop(null);
  await G.ready(8000);
  while (!G.ghostView) await warte(50);
  G.setAuto((inp) => { inp.pedal = 0.5; });
  while (G.race.state !== 'run') G.frame(1 / 60);
  const gl = G.renderer.getContext(), px = new w.Uint8Array(4), S = [0, 0], N = [0, 0], L = G.rivals.L;
  for (let i = 0; i < n + 20; i++) {
    const k = Math.floor(i / 10) % 2;
    G.ghostView.set(k ? [] : L);
    const a = performance.now(); G.frame(1 / 120); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (i >= 20 && i % 10 > 1) { S[k] += performance.now() - a; N[k]++; }
  }
  fr.remove();
  return S.map((s, k) => +(s / N[k]).toFixed(1));
}
/** Slopestyle im Zielsprung mit Publikum, Tribünen und Feuerwerk: [Mittel, 95 Prozent, längstes] in ms. */
export async function slopeZeit(stufe, n = 100) {
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;left:0;top:0;width:1024px;height:768px;z-index:99;border:0';
  document.body.append(fr);
  window.__game?.renderer.setAnimationLoop(null);
  fr.src = `/?mode=slopestyle&q=${stufe}&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow;
  while (!w.__game) await warte(50);
  const G = w.__game;
  G.renderer.setAnimationLoop(null);
  await warte(1500);
  G.loop.place(560, false, false);
  await G.ready(9000);
  G.setAuto((inp) => { inp.pedal = 0.5; });
  G.feiern(8);
  const gl = G.renderer.getContext(), px = new w.Uint8Array(4), T = [];
  for (let i = 0; i < n + 25; i++) { const a = performance.now(); G.frame(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i >= 25) T.push(performance.now() - a); }
  T.sort((a, b) => a - b);
  fr.remove();
  return [T.reduce((a, b) => a + b, 0) / n, T[Math.floor(n * 0.95)], T[n - 1]].map((x) => +x.toFixed(1));
}
/** Siegerehrung der Rennserie (v46): Podest mit Publikum und Konfetti: [Mittel, 95 Prozent, längstes] in ms. Seite vorher mit ?mode=park&q=<stufe> laden. */
export async function ehrungZeit(n = 80) {
  const G = window.__game, gl = G.renderer.getContext(), px = new Uint8Array(4), T = [];
  G.renderer.setAnimationLoop(null);
  await G.ready(9000);
  G.serieStart('alm'); G.serie.zeiten = [230, 230, 225]; G.serie.lohn = 0;
  await G.ehren();
  for (let i = 0; i < n + 90; i++) { const a = performance.now(); G.frame(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i >= 90) T.push(performance.now() - a); }
  T.sort((a, b) => a - b);
  return [T.reduce((a, b) => a + b, 0) / n, T[Math.floor(n * 0.95)], T[n - 1]].map((x) => +x.toFixed(1));
}

// Prüfhilfen für den Browser (nur Entwicklung): Bildzeit je Grafikstufe und Standbilder aus freier Kamera.
// Im Spiel laden: const B = await import('/tools/browser_bench.js'); await B.bench('mode=park', 9, 430);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/** Bild als Daten-URL an den Empfänger auf Port 5277. */
export async function send(name, data) { await fetch(`http://localhost:5277/?n=${name}.jpg`, { method: 'POST', body: data }); return data.length; }

/** Standbild mit freier Kamera: Rad auf Trail bei s, Kamera an (cx, cs) up m über dem Boden, Blick auf (tx, ts) tup m über dem Boden. */
export async function free(name, trail, s, cx, cs, up, tx, ts, tup, W = window) {
  const G = W.__game;
  G.paused = false; G.loop.place(s, false, false, trail === null ? undefined : G.line.trails[trail]); G.frame(1 / 60); G.paused = true;
  const set = () => { G.camera.position.set(cx, G.terrain.height(cx, -cs) + up, -cs); G.camera.lookAt(tx, G.terrain.height(tx, -ts) + tup, -ts); G.camera.updateMatrixWorld(); };
  set(); await G.ready(9000); set();
  for (let i = 0; i < 500 && G.park?.guestView; i++) G.park.guestView.update(0.01, G.camera, null);   // Menschen fertig bauen
  G.park?.crewView?.update(G.camera);
  return send(name, await G.shot());
}

/** Bildzeit in ms je Stufe: Mittel, 95 Prozent, längstes, Auflösung (Autopilot, N Bilder, wartet auf die Grafikkarte). */
export async function bench(query, trail, s, stufen = ['ultra', 'high', 'mid', 'low', 'minimal'], N = 180) {
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;left:0;top:0;width:1024px;height:768px;z-index:99;border:0';
  document.body.append(fr);
  if (window.__game) window.__game.renderer.setAnimationLoop(null);   // äußeres Spiel zeichnet nicht mit (danach neu laden)
  const out = {};
  for (const q of stufen) {
    fr.src = `/?${query}&q=${q}&b=${Date.now()}`;
    await new Promise((r) => { fr.onload = r; });
    const w = fr.contentWindow, t0 = performance.now();
    while (!w.__game && performance.now() - t0 < 9000) await warte(50);
    const G = w.__game, { autopilot } = await w.eval("import('/src/game/autopilot.js')");
    G.loop.place(s, true, false, trail === null ? undefined : G.line.trails[trail]);
    await G.ready(5000);
    G.setAuto(autopilot);
    const gl = G.renderer.getContext(), px = new w.Uint8Array(4), T = [];
    for (let i = 0; i < N + 20; i++) {
      const a = performance.now();
      G.frame(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      T.push(performance.now() - a);
      if (i % 20 === 19) await warte(0);
    }
    T.splice(0, 20); T.sort((a, b) => a - b);
    out[q] = [T.reduce((a, b) => a + b) / T.length, T[Math.floor(T.length * 0.95)], T[T.length - 1]].map((v) => +v.toFixed(1)).concat(G.renderer.getPixelRatio());
  }
  fr.remove();
  return out;
}

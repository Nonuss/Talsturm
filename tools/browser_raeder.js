// Prüfhilfe für den Browser (nur Entwicklung): alle Radformen in der Ego-Sicht und groß im Laden, Bilder an Port 5277.
// const R = await import('/tools/browser_raeder.js'); await R.raeder(['wegwart','eichkatz','floh','mure']);
import { send } from './browser_bench.js';
import { BIKES } from '/src/bike/bikes.js';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

export async function spiel(query = 'mode=park&q=high') {
  window.__game?.renderer.setAnimationLoop(null);
  const fr = document.createElement('iframe'); fr.id = 'pruef';
  document.getElementById('pruef')?.remove();
  fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:750px;z-index:99;border:0';
  document.body.append(fr); fr.src = `/?${query}&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow; while (!w.__game) await warte(50);
  const G = w.__game; G.renderer.setAnimationLoop(null); while (!G.bike.ready) await warte(50);
  await warte(600);
  return { G, w, fr };
}

/** ids: Räder; ego: Stellen [Trail, s, Bilder]; seite: Drehwinkel im Laden (null: ohne) */
export async function raeder(ids, { ego = [[0, 200, 60]], laden = [1.57, 0.5], abstand = 2.7, query, tief, auge } = {}) {
  const { G, fr } = await spiel(query), out = [];
  G.cam.mode = 'fahrer';
  if (tief) G.cam.tief = tief;
  if (auge) (await fr.contentWindow.eval("import('/src/bike/rider.js')")).EYE.splice(0, 3, ...auge);
  for (const id of ids) {
    const d = BIKES.find((b) => b.id === id);
    G.phys.setBike?.(d.st); await G.bike.setBike(d, 0);
    for (const [t, s, n] of ego) {
      G.loop.place(s, true, false, G.line.trails ? G.line.trails[t] : undefined); await G.ready(6000);
      for (let i = 0; i < n; i++) G.frame(1 / 60);
      await send(`e_${id}${ego.length > 1 ? `_${s}` : ''}`, await G.shot());
      const p = {}; for (const k of ['GripL', 'GripR', 'HeadTop', 'AxleF']) { const v = G.bike.P[k].clone(); G.bike.mg.localToWorld(v); v.project(G.camera); p[k] = [+v.x.toFixed(2), +v.y.toFixed(2)]; }
      out.push([id, s, G.cam.egoL.toArray().map((x) => +x.toFixed(2)), p]);
    }
  }
  if (laden) {
    const L = G.laden; G.menu.show('titel', {}); G.menu.onShop(); while (!L.bereit) await warte(50);
    L.root.style.display = 'none';
    for (const id of ids) for (const a of laden) {
      L.id = id; L.zeige(); L.turn = a; L.spin = 0; G.frame(0.001); await warte(60);
      const c = L.camera, alt = [c.position.clone(), c.quaternion.clone(), c.fov, c.aspect];
      c.position.set(0, 0.95, abstand); c.lookAt(0, 0.62, 0); c.clearViewOffset(); c.fov = 32; c.aspect = 1.6; c.updateProjectionMatrix();
      G.renderer.render(L.scene, c);
      await send(`l_${id}_${a}`, G.renderer.domElement.toDataURL('image/jpeg', 0.92));
      c.position.copy(alt[0]); c.quaternion.copy(alt[1]); c.fov = alt[2]; c.aspect = alt[3]; c.updateProjectionMatrix();
    }
  }
  fr.remove();
  return out;
}

/** Ego-Sicht in Bewegung (query z. B. mode=endlos&seed=7&q=high): Sprung, Salto, Drehung, Sturz. Bilder s_* */
export async function lagen(id = 'wegwart', query = 'mode=endlos&seed=7&q=high', s0 = 880) {
  const { G, fr } = await spiel(query), out = [], p = G.phys;
  G.cam.mode = 'fahrer'; const d = BIKES.find((b) => b.id === id); p.setBike?.(d.st); await G.bike.setBike(d, 0);
  for (const [n, key, vor, halt] of [['luft', '', 0, 22], ['salto', 'ArrowDown', 8, 36], ['dreh', 'KeyA', 8, 20], ['manual', 'ArrowDown', 0, 24], ['sturz', '', 0, 40]]) {
    G.loop.place(s0, true, false, undefined); await G.ready(6000);
    G.keys.clear();
    p.vel.set(Math.sin(p.heading) * 9, 0, -Math.cos(p.heading) * 9);
    if (n === 'sturz') { for (let i = 0; i < 20; i++) G.frame(1 / 60); p.crash('Vorderrad blockiert'); } else if (n !== 'manual') { p.pos.y += 4; p.vel.y = 6; }
    for (let i = 0; i < vor; i++) G.frame(1 / 60);
    if (key) G.keys.add(key);
    for (let i = 0; i < halt; i++) { G.frame(1 / 60); if (i % 12 === 11) await send(`s_${n}_${(i + 1) / 12}`, await G.shot()); }
    G.keys.clear();
    out.push([n, G.cam.egoL.toArray().map((x) => +x.toFixed(2)), p.grounded, +p.crashed?.toFixed?.(2), G.cam.egoOn]);
  }
  fr.remove(); return out;
}

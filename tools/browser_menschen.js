// Prüfhilfe für den Browser (nur Entwicklung): Nahaufnahmen von Gästen, Arbeitern und Radfahrern im Scirotrail.
// menschen(B, [['name', 'gast'|'crew'|'rad', Nummer, Abstand, Winkel, Höhe]], q)
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export async function menschen(B, list, q = 'high', W = 1200, H = 800) {
  const fr = document.createElement('iframe');
  fr.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:99;border:0`;
  document.body.append(fr); fr.src = `/?mode=park&q=${q}&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow;
  while (!w.__game) await warte(50);
  const G = w.__game; G.renderer.setAnimationLoop(null);
  await G.park.ready; await warte(1500);
  const gv = G.park.guestView, big = [...gv.G].sort((a, b) => b.list.length - a.list.length), out = [];
  for (const [n, art, i, d, a, h] of list) {
    let o, dreh;
    if (art === 'gast') { const g = big[i]; o = { x: g.x, z: g.z, y: g.list[0].y }; dreh = 0; }
    else if (art === 'crew') { o = G.park.crew.list[i]; dreh = o.heading; }
    else { o = gv.R[i].r; dreh = Math.PI - o.heading; }
    const near = G.line.nearestTrail ? G.line.nearestTrail(o.x, o.z) : null, x = o.x + Math.sin(a + dreh) * d, z = o.z + Math.cos(a + dreh) * d;
    const t = art === 'rad' && o.t ? o.t : G.line.trails.reduce((b, t) => { const s = Math.max(t.stripA ?? 0, Math.min(t.end, -o.z)), p = t.at(s), e = Math.hypot(p.x - o.x, p.z - o.z); return e < b[0] ? [e, t, s] : b; }, [1e9])[1];
    let s = art === 'rad' && o.t ? o.s : Math.max(2, -o.z); if (!(art === 'rad')) for (let k = 0, m = 1e9; k < t.end; k += 4) { const p = t.at(k), e = Math.hypot(p.x - o.x, p.z - o.z); if (e < m) { m = e; s = k; } }
    G.paused = false; G.loop.place(Math.max(1, s), false, false, t); await G.ready(6000);
    const cam = () => { G.camera.position.set(x, Math.max(o.y + h, G.terrain.ground(x, z, 1e9) + 0.4), z); G.camera.lookAt(o.x, o.y + 0.95, o.z); G.camera.updateMatrixWorld(); };
    cam();
    for (let k = 0; k < 900 && (k < 40 || gv.jobs.length); k++) gv.update(art === 'rad' ? 0 : 1 / 60, G.camera, null);
    G.park.crewView.update(G.camera); G.bike.root.visible = false;
    for (let k = 0; k < 30; k++) G.world.update(G.camera.position, -o.z, new w.__game.camera.position.constructor(o.x, o.y, o.z), G.camera);
    G.world.sun.shadow.needsUpdate = true;
    G.post.render();
    await B.send(n, G.renderer.domElement.toDataURL('image/jpeg', 0.9)); out.push([n, G.renderer.info.render.triangles]);
  }
  const e = G.renderer.getContext().getError(); fr.remove();
  return [e, out];
}

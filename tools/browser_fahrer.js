// Prüfhilfe für den Browser (nur Entwicklung): Nahaufnahmen des Fahrers. fahrer(B, [['name', Winkel, Höhe, Abstand, Pose?, Zielhöhe?]], q)
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export async function fahrer(B, list, q = 'high', qs = 'mode=park', W = 1100, H = 800) {
  const fr = document.createElement('iframe');
  fr.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:99;border:0`;
  document.body.append(fr); fr.src = `/?${qs}&q=${q}&b=${Date.now()}`;
  await new Promise((r) => { fr.onload = r; });
  const w = fr.contentWindow;
  while (!w.__game) await warte(50);
  const G = w.__game; G.renderer.setAnimationLoop(null);
  for (let i = 0; i < 100 && !G.bike.ready; i++) await warte(50);
  await warte(1200);
  if (G.line.trails) G.loop.place(200, true, false, G.line.trails[0]);
  await G.ready(6000);
  for (let i = 0; i < 50; i++) G.frame(1 / 60);
  G.paused = true;
  const V = G.camera.position.constructor;
  for (const [n, a, h, d, pose, ty] of list) {
    const p = G.phys;
    if (pose === 'ego') { G.frame(1 / 60); } else {
      G.bike.egoClip(p.pos, 0);
      const inp = { steer: 0, pedal: 0 }, old = [p.poseKind, p.pose, p.grounded];
      if (pose) { p.poseKind = pose; p.pose = 1; p.grounded = false; }
      for (let i = 0; i < 60; i++) G.bike.update(p, 1 / 60, inp);
      [p.poseKind, p.pose, p.grounded] = old;
      const c = new V(p.pos.x, p.pos.y + (ty ?? 0), p.pos.z), th = -p.heading + a;
      G.camera.position.set(c.x + Math.sin(th) * d, c.y + h, c.z + Math.cos(th) * d); G.camera.fov = 45; G.camera.updateProjectionMatrix();
      G.camera.lookAt(c); G.camera.updateMatrixWorld();
    }
    G.post.render();
    await B.send(n, G.renderer.domElement.toDataURL('image/jpeg', 0.92));
  }
  const e = G.renderer.getContext().getError(), ok = G.bike.ready; fr.remove();
  return [e, ok];
}

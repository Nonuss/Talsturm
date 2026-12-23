// Prüfhilfe für den Browser (nur Entwicklung): Laubbäume im Spiel ansehen, Bilder an Port 5277.
// const T = await import('/tools/browser_baum.js'); await T.buchen('mode=park&q=ultra', 'b_ultra');
import { spiel } from './browser_raeder.js';
import { send } from './browser_bench.js';

/** Sucht die freistehendste Buche an einer Stelle des Trails und zeigt sie aus vier Lagen: nah, mitten, fern, von unten. */
export async function buchen(query, name, [trail, s] = [4, 2150], lagen = [[13, 2], [26, 5], [70, 14], [4, 1.6]], K = 0.86) {
  const { G, fr } = await spiel(query), out = [];
  G.paused = true; G.loop.place(s, true, false, G.line.trails ? G.line.trails[trail] : undefined); G.frame(1 / 60); await G.ready(9000);
  const pool = G.world.forest.pool, alle = [];
  for (const e of [...pool.sets].flat()) for (let i = 0; i < e.n; i++) alle.push({ m: e.name, x: e.mats[i * 16 + 12], y: e.mats[i * 16 + 13], z: e.mats[i * 16 + 14], scale: e.sc[i] });
  const B = alle.filter((t) => /^Beech/.test(t.m)); if (!B.length) { fr.remove(); return ['keine Buche', alle.length, Object.keys(pool)]; }
  const p = G.phys.pos, frei = (t) => Math.min(25, ...alle.filter((o) => o !== t).map((o) => Math.hypot(o.x - t.x, o.z - t.z)));
  const t = B.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 220).sort((a, b) => frei(b) - frei(a))[0] || B[0], H = 15 * t.scale;
  let i = 0;
  for (const [d, up] of lagen) {
    const a = 0.6, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d;
    const set = () => { G.camera.position.set(x, Math.max(t.y, G.terrain.height(x, z)) + up, z); G.camera.lookAt(t.x, t.y + H * (d < 8 ? 0.75 : 0.5), t.z); G.camera.fov = 62; G.camera.updateProjectionMatrix(); G.camera.updateMatrixWorld(); };
    set(); G.world.update(G.camera.position, G.loop.s, G.phys.pos, G.camera); set();
    await send(`${name}_${++i}`, await G.shot('image/jpeg', K));
  }
  out.push(t.m, +t.x.toFixed(0), +t.z.toFixed(0), B.length); fr.remove(); return out;
}

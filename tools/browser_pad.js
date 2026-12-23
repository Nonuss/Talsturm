// Prüfhilfe für den Browser (nur Entwicklung): Schein-Controller statt echter Hardware.
//   const { fr, tap, fahre } = await (await import('/tools/browser_pad.js')).start();
const N = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right', 'home'];
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
export async function start(id = 'Xbox Wireless Controller') {
  while (!window.__game) await warte(50);
  await warte(2500);
  const G = window.__game, P = { b: {}, a: [0, 0, 0, 0], on: true, rumble: 0 };
  G.renderer.setAnimationLoop(null);
  Object.defineProperty(document, 'hidden', { get: () => false, configurable: true });
  const act = { playEffect: async () => { P.rumble++; } };
  navigator.getGamepads = () => (P.on ? [{ id, index: 0, connected: true, mapping: 'standard', axes: P.a, vibrationActuator: act, buttons: N.map((n) => ({ pressed: (P.b[n] || 0) > 0.5, value: P.b[n] || 0 })) }] : [null]);
  /** n Bilder mit diesen Knöpfen und Achsen [lx, ly, rx, ry] */
  const fr = (b = {}, a = [0, 0, 0, 0], n = 1) => { P.b = b; P.a = a; for (let i = 0; i < n; i++) G.frame(1 / 60); };
  const tap = (k) => { fr({ [k]: 1 }); fr({}); };
  /** fährt sec Sekunden nur mit Stick und Triggern der Linie nach; luft(G) liefert in der Luft { b, a } */
  const fahre = (sec, { v = 9, luft = null, ende = null } = {}) => {
    const st = { sturz: [], land: [], lenkMax: 0 }, alt = G.loop.onEvent;
    G.loop.onEvent = (e) => { alt(e); if (e.type === 'crash') st.sturz.push(e.why); if (e.type === 'land' && e.airTime > 0.3) st.land.push({ sauber: e.clean, luft: +e.airTime.toFixed(2) }); };
    for (let t = 0; t < sec; t += 1 / 60) {
      const p = G.phys, L = G.loop.path, a = L.at(G.loop.ps + 3 + p.speed * 0.45);
      let e = Math.atan2(a.x - p.pos.x, -(a.z - p.pos.z)) - p.heading; e = Math.atan2(Math.sin(e), Math.cos(e));
      const x = Math.max(-1, Math.min(1, e * 2.6)), q = !p.grounded && p.airTime > 0.12 && luft ? luft(G) : null;
      if (q) fr(q.b || {}, q.a || [0, 0, 0, 0]); else fr({ rt: p.speed < v ? 0.8 : 0, lt: p.speed > v + 2 ? 0.7 : 0 }, [p.grounded ? Math.sign(x) * Math.abs(x) ** 0.67 * 0.82 + Math.sign(x) * 0.14 * (Math.abs(x) > 0.02) : 0, 0, 0, 0]);
      if (ende && ende(G)) break;
    }
    G.loop.onEvent = alt;
    return { ...st, s: Math.round(G.loop.s), kmh: Math.round(G.phys.speed * 3.6), punkte: G.tricks.total + G.tricks.sum };
  };
  return { G, P, fr, tap, fahre };
}

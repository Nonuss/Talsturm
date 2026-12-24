// Prüfhilfe im Browser: fährt den Slopestyle mit dem Autopiloten und zeigt je Sprung einen Spezialtrick.
// const m = await import('/tools/browser_slope.js'); m.los(['Digit9', ...]); m.bis((G) => G.loop.s > 160)
import { autopilot } from '/src/game/autopilot.js';
import { SPECIAL_KEYS } from '/src/game/specials.js';

export function los(tricks) {
  const G = window.__game, done = new Set();
  G.renderer.setAnimationLoop(null); G.startRace();
  G.setAuto((inp, P, line, s, loop) => {
    autopilot(inp, P, line, s, loop);
    const i = G.contest.lips.findIndex((x) => s > x && s < x + 6);
    if (i >= 0 && !done.has(i) && !P.grounded && P.airTime > 0.06 && tricks[i]) { const m = G.specials.start(SPECIAL_KEYS[tricks[i]], P, G.terrain); if (G.specials.cur || P.airTime > 0.25) { done.add(i); (G.log ||= []).push([i, m]); } }
    return inp;
  });
}
/** Bilder rechnen, bis die Bedingung gilt. */
export function bis(cond, max = 6000) { const G = window.__game; let n = 0; while (n < max && !cond(G)) { G.frame(1 / 60); n++; } return { n, s: G.loop.s, karten: G.contest.cards.map((c) => c && [c.text, +c.note.toFixed(1)]), p: G.contest.score, log: G.log }; }

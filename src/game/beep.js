// Countdown-Ton über Web Audio: kurze Sinustöne. Der Ton geht erst nach einer Nutzereingabe an (Autoplay-Regel der Browser).
let ctx = null, stumm = false;

/** Bei der ersten Taste oder Berührung aufrufen; vorher bleibt alles stumm. */
export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }   // vom Controller angelegt, aber noch gesperrt
  if (typeof window === 'undefined') return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { try { ctx = new AC(); } catch { ctx = null; } }
}

/** Gemeinsamer Audio-Kontext (null bis zur ersten Eingabe). */
export const audioCtx = () => ctx;

/** Pieptöne aus, solange ein Lied läuft */
export const beepStumm = (an) => { stumm = an; };

/** Kurzer Sinuston, weich ein- und ausgeblendet. */
export function beep(freq, dur = 0.12) {
  if (!ctx || stumm) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.18, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

/** Welcher Ton beim Wechsel der Countdown-Zahl prev zu n: 3, 2, 1 kurz bei 660 Hz, Los bei 990 Hz, sonst keiner. */
export function countdownTone(prev, n) {
  if (n === prev || n === null || n === undefined) return null;
  return n > 0 ? 660 : 990;
}

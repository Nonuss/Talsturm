// Aufgaben auf mehrere Kerne verteilen: dieselbe Datei läuft als Arbeiter-Thread, Ergebnisse in fester Reihenfolge.
// CORES begrenzt die Zahl der Threads (sonst höchstens 6 und nie mehr als die Hälfte der Kerne plus einer).
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os';

export { isMainThread };

/** Im Arbeiter: jede Aufgabe mit fn rechnen und zurückschicken. */
export function serve(fn) {
  parentPort.on('message', (m) => { if (m === null) process.exit(0); parentPort.postMessage({ i: m.i, r: fn(m.job) }); });
}

/** Im Hauptthread: alle Aufgaben rechnen, Rückgabe in der Reihenfolge der Aufgaben. */
export function runAll(url, jobs) {
  const n = Math.min(jobs.length, Number(process.env.CORES) || Math.min(6, 1 + (os.cpus().length >> 1)));
  const out = new Array(jobs.length);
  let next = 0, left = jobs.length;
  return new Promise((done, fail) => {
    for (let k = 0; k < n; k++) {
      const w = new Worker(url, { argv: process.argv.slice(2) });
      const give = () => w.postMessage(next < jobs.length ? { i: next, job: jobs[next++] } : null);
      w.on('error', fail);
      w.on('message', ({ i, r }) => { out[i] = r; if (--left === 0) done(out); give(); });
      give();
    }
  });
}

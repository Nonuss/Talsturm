// Lifte im Bikepark Scirotrail: Gondel Tal, Mittelstation, Gipfel und Sessellift Tal, Waldlichtung.
// Reine Geometrie ohne THREE (läuft in Node): Stationen, Stützen, Seil, Lage einer Kabine auf dem Seil.
// Koordinaten wie im Spiel: x quer, z = -s (bergab negativ), y Höhe.

/** Stationen: Mitte (x, z), Ausrichtung längs des Seils, Grundriss halbe Breite w und halbe Länge l. */
export const STATIONS = {
  gondelTal: { name: 'Talstation', plaza: 'tal', x: 0, z: -3492, w: 5, l: 9, kind: 'gondel' },
  gondelMittel: { name: 'Mittelstation', plaza: 'mittel', x: 6, z: -1678, w: 5, l: 9, kind: 'gondel' },
  gondelGipfel: { name: 'Bergstation', plaza: 'gipfel', x: 0, z: -24, w: 5, l: 8, kind: 'gondel' },
  sesselTal: { name: 'Sessellift Talstation', plaza: 'tal', x: -24, z: -3490, w: 3.5, l: 6, kind: 'sessel' },
  sesselLichtung: { name: 'Sessellift Bergstation', plaza: 'lichtung', x: -120, z: -2567, w: 3.5, l: 5, kind: 'sessel' },
};

/** Fahrten: von Station zu Station, Tempo, Abstand der Kabinen, Seilhöhe in der Station, Spurweite. */
export const LIFTS = [
  { id: 'gondel1', name: 'Gondel', kind: 'gondel', from: 'gondelTal', to: 'gondelMittel', v: 9, gapC: 64, hS: 6, track: 3.2, hang: 3.4, clear: 9, span: 230 },
  { id: 'gondel2', name: 'Gondel', kind: 'gondel', from: 'gondelMittel', to: 'gondelGipfel', v: 9, gapC: 64, hS: 6, track: 3.2, hang: 3.4, clear: 9, span: 230 },
  { id: 'sessel', name: 'Sessellift', kind: 'sessel', from: 'sesselTal', to: 'sesselLichtung', v: 6, gapC: 16, hS: 4.6, track: 2.6, hang: 2.3, clear: 6, span: 120 },
];

/**
 * Lift mit Stützen bauen. ground(x, z) liefert die Geländehöhe, floor(station) die Bodenhöhe der Station.
 * Stützen rund alle span m (nur wo ok(x, z)); jede wird so hoch, dass die Kabine überall clear m über dem Boden hängt.
 */
export function buildLift(def, ground, floor, ok = () => true) {
  const A = STATIONS[def.from], B = STATIONS[def.to];
  const ax = A.x, az = A.z, bx = B.x, bz = B.z;
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  const ya = floor(A) + def.hS, yb = floor(B) + def.hS;
  // je eine Stütze kurz vor jeder Station (wie bei echten Liften), dazwischen gleichmäßig
  const t0 = A.l + 45, t1 = len - B.l - 45, n = Math.max(1, Math.ceil((t1 - t0) / def.span));
  const P = [{ t: 0, y: ya, station: true }];
  for (let i = 0; i <= n; i++) {
    let t = t0 + (t1 - t0) * i / n;
    // Stütze nicht auf einen Trail oder Platz: längs der Trasse bis 30 m verschieben
    for (let d = 0; d <= 30; d += 2) { if (ok(ax + ux * (t + d), az + uz * (t + d))) { t += d; break; } if (ok(ax + ux * (t - d), az + uz * (t - d))) { t -= d; break; } }
    P.push({ t, y: ground(ax + ux * t, az + uz * t) + 12 });
  }
  P.push({ t: len, y: yb, station: true });
  // Gelände längs der Trasse einmal abtasten (alle 4 m), dann Stützen heben, bis die Kabine überall frei hängt.
  // Nahe der Station darf sie tief kommen: verlangt werden 2,2 m plus ein Viertel des Abstands zur Station.
  const G = [];
  for (let t = 0; t <= len; t += 4) G.push([t, ground(ax + ux * t, az + uz * t)]);
  for (let it = 0; it < 200; it++) {
    let worst = 0, wi = -1, j = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const p = P[i], q = P[i + 1];
      while (j < G.length && G[j][0] < p.t + 3) j++;
      for (let k = j; k < G.length && G[k][0] < q.t - 3; k++) {
        const [t, h] = G[k], y = p.y + (q.y - p.y) * (t - p.t) / (q.t - p.t) - def.hang;
        const need = Math.min(def.clear, 2.2 + 0.25 * Math.min(t, len - t));
        const lack = need - (y - h);
        if (lack > worst) { worst = lack; wi = p.station ? i + 1 : q.station ? i : (t - p.t < q.t - t ? i : i + 1); }
      }
    }
    if (worst <= 0.05 || wi < 0 || P[wi].station) break;
    P[wi].y += worst + 0.3;
  }
  const towers = P.filter((p) => !p.station).map((p) => ({ x: ax + ux * p.t, z: az + uz * p.t, y0: ground(ax + ux * p.t, az + uz * p.t), y: p.y }));
  const heading = Math.atan2(ux, -uz);   // wie im Spiel: 0 = bergab (-z)
  return { def, A, B, ax, az, ux, uz, len, P, towers, heading, slope: (yb - ya) / len };
}

/** Seilhöhe an der Stelle t (m ab der unteren Station), gerade zwischen den Stützpunkten mit leichtem Durchhang. */
export function cableY(L, t) {
  const P = L.P;
  let i = 0;
  while (i < P.length - 2 && P[i + 1].t < t) i++;
  const p = P[i], q = P[i + 1], f = Math.min(1, Math.max(0, (t - p.t) / (q.t - p.t)));
  const sag = 0.012 * (q.t - p.t) * 4 * f * (1 - f);
  return p.y + (q.y - p.y) * f - sag;
}

/**
 * Lage einer Kabine im Umlauf: u in [0, 2 len). Erst die Bergfahrt auf der rechten Spur, dann die Talfahrt links.
 * Rückgabe: Mitte der Kabine (x, y, z), Seilpunkt cy, Fahrtrichtung yaw (um die Hochachse, THREE: Blick -z bei 0) und Steigung.
 */
export function cabinAt(L, u, out = {}) {
  const up = u < L.len, t = up ? u : 2 * L.len - u, side = up ? 1 : -1;
  // rechts zur Bergfahrt (vom Tal aus gesehen): quer zur Richtung (ux, uz) ist (-uz, ux)
  const ox = -L.uz * L.def.track * side, oz = L.ux * L.def.track * side;
  const cy = cableY(L, t), dt = 2;
  const g = (cableY(L, Math.min(L.len, t + dt)) - cableY(L, Math.max(0, t - dt))) / (Math.min(L.len, t + dt) - Math.max(0, t - dt));
  out.x = L.ax + L.ux * t + ox; out.z = L.az + L.uz * t + oz;
  out.cy = cy; out.y = cy - L.def.hang;
  out.dirX = L.ux * side; out.dirZ = L.uz * side;
  out.yaw = Math.atan2(-out.dirX, -out.dirZ);
  out.grade = g * side;
  out.t = t; out.up = up;
  return out;
}

/** Abstand eines Punkts zur Seiltrasse (für Schneise und Bäume). */
export function liftDist(L, x, z) {
  const px = x - L.ax, pz = z - L.az, t = Math.max(0, Math.min(L.len, px * L.ux + pz * L.uz));
  return Math.hypot(px - L.ux * t, pz - L.uz * t);
}

/** Station in der Nähe (für Einsteigen): Abstand zum Grundriss unter pad m. */
export function stationNear(x, z, pad = 6) {
  for (const [id, S] of Object.entries(STATIONS)) if (Math.abs(x - S.x) < S.w + pad && Math.abs(z - S.z) < S.l + pad) return id;
  return null;
}

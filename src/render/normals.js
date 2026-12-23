// Eckpunkte ohne Richtung (Normale 0, 0, 0) bekommen die Richtung ihrer Dreiecke, sonst die nach oben. Im Shader wird aus einer
// Nullrichtung beim Normieren eine ungültige Zahl, und das Leuchten auf Ultra macht daraus ein ganz schwarzes Bild (v30).
/** p: Lagen (3 je Punkt), idx: Dreiecke, nr: Int8 mit 4 Werten je Punkt (der vierte bleibt). Rückgabe: Zahl der ergänzten Punkte. */
export function fixNormals(p, idx, nr) {
  const n = nr.length / 4, zero = (i) => !nr[i * 4] && !nr[i * 4 + 1] && !nr[i * 4 + 2], sum = new Map();
  for (let i = 0; i < n; i++) if (zero(i)) sum.set(i, [0, 0, 0]);
  if (!sum.size) return 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    if (!sum.has(idx[t]) && !sum.has(idx[t + 1]) && !sum.has(idx[t + 2])) continue;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (let k = 0; k < 3; k++) { const s = sum.get(idx[t + k]); if (s) for (let j = 0; j < 3; j++) s[j] += N[j]; }
  }
  for (const [i, s] of sum) {
    const l = Math.hypot(...s), v = l > 1e-14 ? s.map((x) => Math.round(x / l * 127)) : [0, 127, 0];
    for (let j = 0; j < 3; j++) nr[i * 4 + j] = v[j];
  }
  return sum.size;
}

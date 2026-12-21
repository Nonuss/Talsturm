// Hindernisse: Sprünge, Drops, Stufen, Holzstege, Wurzeln, Steine, Platten und ihre Umfahrungen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrailLine } from '../src/trail/line.js';
import { featureDy, LAUNCH } from '../src/trail/features.js';

const lines = []; for (let seed = 1; seed <= 20; seed++) { const L = new TrailLine(seed); L.ensure(3000); lines.push(L); }
const JUMPS = ['table', 'double', 'stepdown', 'drop', 'step'];

test('Umfahrung an jeder harten Stelle, sonst nur Tables auf der Hauptlinie', () => {
  for (const L of lines) for (const f of L.features) {
    const hard = (f.type === 'drop' && f.height > 0.5) || f.type === 'double' || f.type === 'stepdown'
      || (f.type === 'step' && f.height > 0.3) || (f.type === 'deck' && f.height > 1.0);
    if (hard) assert.ok(f.bypass, `${f.type} ${f.height} ohne Umfahrung`);
  }
});

test('Hindernisse überlappen nicht, 10 m Abstand (Wellen einer Gruppe 1 m), 15 m zu Abschnittsgrenzen', () => {
  for (const L of lines) {
    const fs = L.features;
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i], z = L.zoneAt((f.s0 + f.s1) / 2);
      assert.ok(f.s0 >= z.s0 + 15 - 1e-6 && f.s1 <= z.s1 - 15 + 1e-6, `${f.type} zu nah an der Grenze`);
      if (i > 0) assert.ok(f.s0 - fs[i - 1].s1 >= (f.type === 'roller' && fs[i - 1].type === 'roller' ? 1 : 10) - 1e-6, 'Abstand unter 10 m');
    }
  }
});

test('jede Hindernisart kommt vor', () => {
  const n = {};
  for (const L of lines) for (const f of L.features) n[f.type] = (n[f.type] || 0) + 1;
  for (const t of ['table', 'double', 'stepdown', 'drop', 'roller', 'roots', 'rocks', 'deck', 'slab', 'step']) assert.ok(n[t] >= 3, `${t}: ${n[t] || 0}`);
});

// Höhe der Fahrfläche längs der Mittellinie
const surfY = (L, s) => { const r = featureDy(L, s, 0); return L.at(s).y + (r.deck !== null ? r.deck : r.dy); };

// Wurfbahn wie die Auslegung sie rechnet: Tempo und Absprungwinkel nach dem Abgleich mit der Physik (LAUNCH)
test('Wurfbahn mit Auslegungstempo landet in der Landezone', () => {
  for (const L of lines) for (const f of L.features) {
    if (!JUMPS.includes(f.type)) continue;
    const y0 = surfY(L, f.sLip), yb = surfY(L, f.sLip - 0.15);
    const ang = (f.type === 'drop' || f.type === 'step' ? 1 : LAUNCH.ka) * Math.atan2(y0 - yb, 0.15);
    const v0 = f.vDesign * (f.type === 'drop' || f.type === 'step' ? 1 : LAUNCH.kv);
    let vx = v0 * Math.cos(ang), vy = v0 * Math.sin(ang), x = f.sLip, y = y0 + 0.02, hit = null;
    for (let t = 0; t < 4; t += 0.002) {
      x += vx * 0.002; vy -= 9.81 * 0.002; y += vy * 0.002;
      if (x > f.sLip + 0.2 && y <= surfY(L, x)) { hit = x; break; }
    }
    assert.ok(hit !== null, `${f.type} keine Landung`);
    assert.ok(hit >= f.sLand0 && hit <= f.sLand1, `${f.type} h=${f.height.toFixed(2)} v=${f.vDesign.toFixed(1)} landet ${(hit - f.sLip).toFixed(2)} statt ${(f.sLand0 - f.sLip).toFixed(2)}..${(f.sLand1 - f.sLip).toFixed(2)}`);
  }
});

test('Umfahrung bleibt eben', () => {
  for (const L of lines) for (const f of L.features) {
    if (!f.bypass) continue;
    const b = f.bypass;
    for (let s = b.s0; s <= b.s1; s += 0.25) {
      const r = featureDy(L, s, b.side * b.offset);
      // über Schlucht oder Fluss trägt eine Brücke in Trailhöhe
      assert.ok(Math.abs(r.dy) <= 0.15 && (r.deck === null || (f.gap && Math.abs(r.deck) <= 0.5)), `${f.type} Umfahrung dy=${r.dy}`);
    }
  }
});

test('Oberfläche nach Hindernis', () => {
  for (const L of lines) for (const f of L.features) {
    const r = featureDy(L, (f.s0 + f.s1) / 2, 0);
    const want = { roots: 'wurzel', slab: 'fels', deck: 'holz', sky: 'holz' }[f.type] || 'erde';   // Hochpfad: Mitte auf dem Steg
    if (f.type === 'rocks' || f.type === 'drop' || f.type === 'step') assert.ok(['erde', 'fels'].includes(r.surface), f.type);   // Brocken und Kantenstirn sind Fels
    else assert.equal(r.surface, want, f.type);
  }
  assert.equal(featureDy(lines[0], lines[0].features[0].s0 - 5, 0).surface, 'erde');
});

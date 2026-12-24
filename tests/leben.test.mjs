// Tiere und Fluggeräte: gültige Netze, was wann unterwegs ist, Tiere stehen frei neben dem Trail, Kühe nur auf der Alm.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { vierbeiner, vogel, falter, ballon, schirm } from '../src/render/tiere.js';
import { Leben, plan, feldArt, platzFrei } from '../src/render/leben.js';
import { MOODS } from '../src/game/mood.js';
import { TrailLine } from '../src/trail/line.js';
import { makeTerrain } from '../src/terrain/terrain.js';

test('Netze sind gültig, sparsam und stehen auf dem Boden', () => {
  for (const [n, g, max] of [['hirsch', vierbeiner('hirsch'), 4500], ['hirschkuh', vierbeiner('hirschkuh'), 4500], ['kuh', vierbeiner('kuh'), 4500], ['vogel', vogel('klein'), 300], ['falter', falter(), 100], ['ballon', ballon(1).huelle, 4000], ['schirm', schirm(0), 1200]]) {
    const P = g.attributes.position; for (const v of P.array) assert.ok(Number.isFinite(v), n);
    for (const v of g.attributes.normal.array) assert.ok(Number.isFinite(v), `${n} Normale`);
    assert.ok((g.index ? g.index.count : P.count) / 3 < max, n);
    if (/hirsch|kuh/.test(n)) { g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox.min.y) < 0.06, `${n} ${g.boundingBox.min.y}`); }
  }
});
test('Regen und Nacht: keine Schmetterlinge und Schirme, morgens mehr Ballone', () => {
  const m = (id) => ({ ...MOODS[id], id });
  for (const id of ['regen', 'nacht']) { const p = plan('high', m(id)); assert.equal(p.falter + p.schirm + p.schwarm, 0); }
  assert.equal(plan('high', m('regen')).ballon, 0); assert.ok(plan('high', m('morgen')).ballon > plan('high', m('tag')).ballon);
  assert.ok(plan('minimal', m('tag')).falter === 0);
});
test('Tiere stehen frei neben dem Trail, fliehen und werden entfernt', () => {
  const line = new TrailLine(7), terrain = makeTerrain(line), L = new Leben(new THREE.Scene(), terrain, { tier: 'high', shadow: 0 }), cam = new THREE.PerspectiveCamera();
  let wild = 0, kuh = 0;
  for (let k = 1; k < 40; k++) {
    const f = L._feld(line, k, 0);
    for (const o of f.L) { assert.ok(terrain.trailDist(o.x, o.z) >= 4.5); assert.ok(platzFrei(terrain, o.x, o.z, 4)); if (o.art === 'kuh') { kuh++; assert.equal(terrain.zoneKindAt(line.at(f.s).z), 'alm'); } else wild++; }
  }
  assert.ok(wild > 4, `${wild} Stück Wild`);
  // vorbeifahren mit 10 m/s: nichts bleibt liegen, kein ungültiger Wert
  const v = new THREE.Vector3(0, 0, -10); let flucht = 0;
  for (let s = 40; s < 1200; s += 10 / 30) { const p = line.at(s); cam.position.set(p.x, terrain.height(p.x, p.z) + 1.7, p.z); L.update(1 / 30, cam, cam.position, line, s, v); for (const f of L.felder.values()) for (const o of f.L) { assert.ok(Number.isFinite(o.x + o.y + o.z)); if (o.flieh) { flucht++; assert.ok(o.quer || terrain.trailDist(o.x, o.z) > 2, 'Reh läuft über den Trail'); } } }
  assert.ok(flucht > 0); assert.ok(L.felder.size <= 4);
});

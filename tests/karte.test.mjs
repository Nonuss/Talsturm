// Trailkarte: nichts überschneidet sich, alles ist beschriftet; Sprung zu den Stationen landet frei auf dem Platz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLine } from '../src/trail/make.js';
import { makeTerrain } from '../src/terrain/terrain.js';
import { parkPois } from '../src/trail/park/places.js';
import { STATIONS, stationNear } from '../src/trail/park/lifts.js';
import { STOPS, stopAt } from '../src/trail/park/stops.js';
import { mapLabels, overlap, stationAt, toMap, fromMap, youPoint, trailLines, MAP_W, BAND } from '../src/ui/maplayout.js';

const line = makeLine({ park: 'scirotrail' }), T = makeTerrain(line), pois = parkPois();

// Schriftbreite geschätzt, von schmal bis sehr breit (echte Schriften liegen dazwischen, im Browser nachgeprüft)
for (const k of [0.42, 0.52, 0.62]) test(`Schilder überschneiden sich nicht (Schriftbreite ${k})`, () => {
  const { labels, marks } = mapLabels(line, T.lifts(), pois, (f, t) => t.length * parseInt(f.split(' ')[1]) * k);
  assert.equal(labels.length, STOPS.length + pois.length + line.trails.length + 1, 'jedes Schild hat einen Platz');
  for (let i = 0; i < labels.length; i++) {
    const a = labels[i];
    assert.ok(a.box[0] > 0 && a.box[2] < MAP_W && a.box[1] > 0 && a.box[3] < BAND, `${a.text} im Bild`);
    for (let j = 0; j < i; j++) assert.ok(!overlap(a.box, labels[j].box, 4), `${a.text} über ${labels[j].text}`);
    for (const m of marks) assert.ok(!overlap(a.box, [m.at[0] - m.r, m.at[1] - m.r, m.at[0] + m.r, m.at[1] + m.r]), `${a.text} verdeckt den Punkt ${m.text}`);
  }
});

test('Klick auf Schild oder Zeichen findet die Station, daneben nichts', () => {
  const { labels } = mapLabels(line, T.lifts(), pois, (f, t) => t.length * 26);
  for (const l of labels.filter((q) => q.art === 'station')) {
    assert.equal(stationAt(labels, (l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2).id, l.id);
    assert.equal(stationAt(labels, ...l.at).id, l.id);
  }
  assert.equal(stationAt(labels, 100, 1000), null);
});

test('Karte hin und zurück, Pfeil liegt auf der gezeichneten Linie', () => {
  for (const [x, z] of [[0, -45], [-180, -1200], [150, -3300]]) { const [px, py] = toMap(x, z), [bx, bs] = fromMap(px, py); assert.ok(Math.abs(bx - x) < 1e-6 && Math.abs(bs + z) < 1e-6); }
  for (const t of line.trails) for (const s of [30, t.end / 2, t.end - 20]) {
    const i = Math.round(s), [px, py] = youPoint(line, { x: t.X[i], z: t.Z[i], path: t, s: i });
    assert.ok(Math.min(...trailLines(line).get(t).map((p) => Math.hypot(p[0] - px, p[1] - py))) < 12, t.id);
  }
});

test('Sprung zur Station: freier, ebener Platz, im Tal in Reichweite des Lifts', () => {
  for (const { id } of STOPS) {
    const q = stopAt(line, id), S = STATIONS[id];
    assert.ok(T.plazaAt(q.x, q.z), `${id} auf einem Platz`);
    assert.ok(Math.abs(q.x - S.x) > S.w + 1 || Math.abs(q.z - S.z) > S.l + 1, `${id} nicht im Gebäude`);
    T.colliders(q.z, (c) => { if (c.type !== 'person' && Number.isFinite(c.x)) assert.ok(Math.hypot(c.x - q.x, c.z - q.z) > (c.r || 0) + 0.8, `${id}: Hindernis ${JSON.stringify(c)}`); }, q.x);
    const h = T.height(q.x, q.z);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(Math.abs(T.height(q.x + dx, q.z + dz) - h) < 0.25, `${id} eben`);
    if (S.plaza === 'tal') assert.equal(stationNear(q.x, q.z, 7), id);
    assert.ok(Number.isFinite(q.s) && q.trail);
  }
});

test('Bikepark: kein Feld überdeckt eine gleichnamige Funktion (Liftfahrt stand seit v23 still)', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/game/parkplay.js', import.meta.url), 'utf8');
  const felder = [...src.matchAll(/Object\.assign\(this, \{([^}]*)\}\)/g)].flatMap((m) => m[1].split(',').map((q) => q.trim())).concat([...src.matchAll(/this\.(\w+) = /g)].map((m) => m[1]));
  for (const f of felder) assert.ok(!new RegExp(`^  ${f}\\(`, 'm').test(src), f);
});

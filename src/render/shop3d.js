// Radladen (v28, seit v43 mit Helmen und Trikots): eigene kleine Szene mit Holzwand, Wandrädern und Drehpodest, dazu Liste, Werte und Kauf als HTML.
// Gerechnet wird nur, solange er offen ist (main.js ruft render statt des Spiels). Bedienung: Q und E wechseln das Regal, Pfeile wählen Stück und Farbe,
// Eingabetaste kauft oder nimmt das Rad, Ziehen dreht, Esc schließt.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BIKES, KLASSEN, STATS, bikeById } from '../bike/bikes.js';
import { kleidById } from '../bike/kleidung.js';
import { helmAn } from '../bike/rider.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const zahl = (n) => Math.floor(n).toLocaleString('de-AT');
const MITTE = new THREE.Vector3(0, 0.3, -0.62), RAD_R = 0.375;   // Mitte des Rads im Modellraum (vorn −z, Achsen auf Höhe 0), Reifenradius
// Regale und Blick darauf: Mitte und Höhe der Kamera, sichtbare Breite und Höhe in m, Drehpunkt vor der Radmitte
const ART = {
  rad: { name: 'Räder', eins: 'Rad', y: 0.68, cam: 1.05, b: 2.25, h: 1.7, z: 0 },
  helm: { name: 'Helme', eins: 'Helm', y: 1.67, cam: 1.82, b: 0.9, h: 0.72, z: 0.24 },
  trikot: { name: 'Trikots', eins: 'Trikot', y: 1.34, cam: 1.62, b: 1.5, h: 1.3, z: 0.05 },
};

export class Shop3D {
  /** o: gold() => { n, von }, aufgaben() => { n, von }, pokale() => goldene Pokale, onRad(), onKleid(), onClose() */
  constructor(renderer, bike, shop, o) {
    this.renderer = renderer; this.bike = bike; this.shop = shop; this.o = o;
    this.isOpen = false; this.art = 'rad'; this.id = shop.rad; this.blick = { ...ART.rad }; this.turn = 0; this.spin = 0.25; this.drag = null; this.cache = new Map();
    addEventListener('keydown', (e) => this.key(e));
  }

  get R() { return this.shop.regal(this.art); }
  get ding() { return this.R.liste.find((x) => x.id === this.id); }

  open() {
    if (this.isOpen) return;
    this.isOpen = true; this.art = 'rad'; this.id = this.shop.rad; Object.assign(this.blick, ART.rad); this.turn = 0; this.bereit = false;
    if (!this.scene) this.raum();
    if (!this.root) this.html();
    this.root.hidden = false;
    document.body.classList.add('menu-open');
    this.regal(); this.zeige();
    this.liste.querySelector('.sel')?.focus({ preventScroll: true });
    this.laden();
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false; this.root.hidden = true; this.drag = null;
    this.o.onClose();
  }

  async laden() {
    for (let i = 0; !this.bike.ready && i < 200; i++) await new Promise((r) => setTimeout(r, 50));
    try { await Promise.all([this.bike.models.load(), document.fonts?.ready]); } catch { this.note.textContent = 'Die Räder konnten nicht geladen werden.'; return; }
    if (!this.bike.ready) return;
    this.bereit = true;
    this.wand(); this.zeige();
  }

  /* ---------- Szene ---------- */
  raum() {
    const S = this.scene = new THREE.Scene();
    S.background = new THREE.Color('#0f1612'); S.fog = new THREE.Fog('#0f1612', 7, 13);
    const pm = new THREE.PMREMGenerator(this.renderer), room = new RoomEnvironment();
    S.environment = pm.fromScene(room, 0.04).texture; S.environmentIntensity = 0.42;
    room.dispose?.(); pm.dispose();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    const tex = (n, x, y, srgb) => { const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    // Rückwand aus stehenden Brettern: ein Netz, jedes Brett leicht anders getönt
    const holz = new THREE.MeshStandardMaterial({ map: tex('holz_col', 1, 1, true), normalMap: tex('holz_nrm', 1, 1), roughness: 0.8, metalness: 0 });
    for (const t of [holz.map, holz.normalMap]) { t.rotation = Math.PI / 2; t.repeat.set(1.3, 0.14); }   // Maserung läuft am Brett entlang
    const N = 44, W = 0.3, brett = new THREE.InstancedMesh(new THREE.BoxGeometry(W - 0.008, 4.2, 0.05), holz, N), m = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const k = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1;
      brett.setMatrixAt(i, m.makeTranslation((i - N / 2 + 0.5) * W, 2.1, -2.3 + 0.012 * k));
      brett.setColorAt(i, c.setRGB(0.42, 0.36, 0.28).multiplyScalar(0.75 + 0.4 * k));
    }
    S.add(brett);
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ color: '#2b322d', roughness: 0.62 }));
    boden.rotation.x = -Math.PI / 2; boden.position.z = 9.6; S.add(boden);
    // Podest mit Rand in Farnlicht
    const P = this.podest = new THREE.Group();
    const platte = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.16, 0.1, 72), new THREE.MeshStandardMaterial({ color: '#1b231e', roughness: 0.55, metalness: 0.1 }));
    platte.position.y = 0.05;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.008, 8, 96), new THREE.MeshBasicMaterial({ color: '#c6d64a' }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.1;
    // weicher Schatten unter dem Rad als Bild (keine Schattenkarte nötig)
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const schatten = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    schatten.rotation.x = -Math.PI / 2; schatten.position.y = 0.003;
    this.dreh = new THREE.Group(); this.dreh.position.y = 0.1;
    this.dreh.add(schatten);
    P.add(platte, ring, this.dreh); S.add(P);
    S.add(new THREE.HemisphereLight('#e8efe4', '#2a2118', 0.42));
    const spot = (px, py, pz, tx, ty, tz, I, a, col = '#fff1da') => { const l = new THREE.SpotLight(col, I, 12, a, 0.7, 1.6); l.position.set(px, py, pz); l.target.position.set(tx, ty, tz); S.add(l, l.target); };
    spot(1.6, 3.6, 2.8, 0, 0.6, 0, 24, 0.5);
    spot(-2.6, 2.4, 1.8, 0, 0.6, 0, 10, 0.55, '#cfe0ff');
    spot(0, 3.9, 0.6, 0, 1.9, -2.3, 9, 1.05);
  }

  /** die übrigen Räder in einer Reihe an der Wand, im Halbdunkel, damit das Rad auf dem Podest vorn bleibt */
  wand() {
    if (this.wandG) return;
    const G = this.wandG = new THREE.Group(), n = BIKES.length - 1;
    BIKES.slice(1).forEach((b, i) => {
      const g = this.bike.models.group(b, 0), w = new THREE.Group();
      g.position.copy(MITTE).negate(); w.add(g);
      w.rotation.y = -Math.PI / 2;
      w.position.set((i - (n - 1) / 2) * 2.05, 1.72, -2.02);
      G.add(w);
    });
    this.scene.add(G);
  }

  /* ---------- Anzeige ---------- */
  html() {
    const R = this.root = h('div', 'laden');
    R.setAttribute('role', 'dialog'); R.setAttribute('aria-modal', 'true'); R.setAttribute('aria-label', 'Radladen');
    const kopf = h('header', 'l-kopf');
    this.geld = h('span', 'm-coin');
    const zu = h('button', 'l-zu', 'Zurück'); zu.type = 'button'; zu.addEventListener('click', () => this.close());
    this.tabs = h('div', 'l-tabs'); this.tabs.setAttribute('role', 'group'); this.tabs.setAttribute('aria-label', 'Regal');
    for (const a in ART) { const t = h('button', '', ART[a].name); t.type = 'button'; t.dataset.art = a; t.addEventListener('click', () => this.wechsel(a)); this.tabs.append(t); }
    kopf.append(h('h2', 'm-head', 'Radladen'), this.tabs, this.geld, zu);
    this.liste = h('nav', 'l-liste');
    this.detail = h('section', 'l-detail'); this.detail.setAttribute('aria-live', 'polite');
    this.note = h('p', 'l-note');
    this.buehne = h('div', 'l-buehne');
    R.append(this.buehne, kopf, this.liste, this.detail, this.note);
    document.body.append(R);
    this.buehne.addEventListener('pointerdown', (e) => { this.drag = e.clientX; this.spin = 0; this.buehne.setPointerCapture(e.pointerId); });
    this.buehne.addEventListener('pointermove', (e) => { if (this.drag === null) return; this.turn += (e.clientX - this.drag) * 0.009; this.drag = e.clientX; });
    for (const n of ['pointerup', 'pointercancel']) this.buehne.addEventListener(n, () => { this.drag = null; });
  }

  /** Regal wechseln: Räder, Helme oder Trikots */
  wechsel(art) {
    if (art === this.art) return;
    this.art = art; this.id = this.R.an; this.note.textContent = '';
    this.regal(); this.zeige();
  }
  regal() {
    this.liste.replaceChildren(); this.liste.setAttribute('aria-label', ART[this.art].name); this.liste.scrollTop = 0;
    for (const t of this.tabs.children) t.setAttribute('aria-pressed', t.dataset.art === this.art);
    for (const b of this.R.liste) {
      const t = h('button', 'l-rad'); t.type = 'button'; t.dataset.id = b.id;
      t.append(h('b', '', b.name), h('small', ''));
      t.addEventListener('click', () => { this.id = b.id; this.zeige(); });
      this.liste.append(t);
    }
  }
  preis(q) { return q.req === 'aufgaben' ? 'Geschenk für alle Aufgaben' : q.req === 'serien' ? 'Geschenk für drei goldene Pokale' : `${q.klasse ? `${KLASSEN[q.klasse]}, ` : ''}${zahl(q.price)} Münzen`; }

  zeige() {
    const S = this.shop, R = this.R, b = this.ding, an = S.bike, f = R.farben[b.id], rad = this.art === 'rad';
    this.geld.textContent = zahl(S.muenzen); this.geld.setAttribute('aria-label', `${zahl(S.muenzen)} Münzen`);
    for (const t of this.liste.children) {
      const q = R.liste.find((x) => x.id === t.dataset.id), on = q === b;
      t.classList.toggle('sel', on); t.classList.toggle('an', q.id === R.an); t.setAttribute('aria-pressed', on);
      t.lastChild.textContent = q.id === R.an ? `Dein ${ART[this.art].eins}` : R.hat(q.id) ? 'Gehört dir' : this.preis(q);
      if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const D = this.detail; D.replaceChildren();
    D.append(h('p', 'm-over', rad ? `${b.marke} · ${KLASSEN[b.klasse]}` : b.marke), h('h3', 'l-name', b.name), h('p', 'l-text', b.text));
    const w = h('dl', 'l-werte');
    if (rad) for (const [k, name] of STATS) {
      const v = b.st[k], d = v - an.st[k], dd = h('dd');
      const balken = h('span', 'l-balken'); balken.style.setProperty('--v', v / 10); balken.style.setProperty('--a', an.st[k] / 10);
      dd.append(balken, h('em', d > 0 ? 'plus' : d < 0 ? 'minus' : '', d ? `${d > 0 ? '+' : '−'}${Math.abs(d)}` : ''));
      dd.setAttribute('aria-label', `${v} von 10`);
      w.append(h('dt', '', name), dd);
    }
    if (rad) D.append(w); else D.append(h('p', 'l-text', 'Ändert nur das Aussehen.'));
    const F = this.farbeBox = h('div', 'l-farben'); F.setAttribute('role', 'group'); F.setAttribute('aria-label', 'Farbe');
    b.farben.forEach((q, i) => {
      const t = h('button', i === f ? 'an' : ''); t.type = 'button'; t.title = q[0]; t.setAttribute('aria-label', q[0]); t.setAttribute('aria-pressed', i === f);
      t.style.background = `linear-gradient(135deg, ${q[1]} 58%, ${q[2]} 58%${rad ? '' : ` 80%, ${q[3]} 80%`})`;
      t.addEventListener('click', () => this.farbe(i));
      F.append(t);
    });
    F.append(h('span', '', b.farben[f][0]));
    D.append(F);
    const [text, geht] = this.stand(b), k = this.knopf = h('button', 'l-kauf', text);
    k.type = 'button'; k.disabled = !geht; k.addEventListener('click', () => this.tun());
    D.append(k);
    this.rad3d();
  }

  stand(b) {
    const S = this.shop, R = this.R, eins = ART[this.art].eins;
    if (R.an === b.id) return [`Dein ${eins}`, false];
    if (R.hat(b.id)) return [this.art === 'rad' ? 'Dieses Rad fahren' : this.art === 'helm' ? 'Aufsetzen' : 'Anziehen', true];
    if (b.req === 'serien') { const n = this.o.pokale(); return S.frei(b) ? ['Geschenk abholen', true] : [`${n} von 3 goldenen Pokalen`, false]; }
    if (b.req === 'aufgaben') { const g = this.o.aufgaben(); return S.frei(b) ? ['Geschenk abholen', true] : [`${g.n} von ${g.von} Aufgaben`, false]; }
    if (!S.frei(b)) { const g = this.o.gold(); return [`Gold in ${g.n} von ${g.von} Rennen`, false]; }
    if (S.muenzen < b.price) return [`Noch ${zahl(b.price - S.muenzen)} Münzen sammeln`, false];
    return [`Kaufen für ${zahl(b.price)} Münzen`, true];
  }

  tun() {
    const b = this.ding, R = this.R, neu = !R.hat(b.id);
    if (!this.stand(b)[1]) return;
    if (neu ? R.kaufen(b.id) : R.nehmen(b.id)) {
      this.anlegen(); this.note.textContent = neu ? `${b.name} gehört jetzt dir.` : this.art === 'rad' ? `Du fährst jetzt ${b.name}.` : `Du trägst jetzt ${b.name}.`; this.freude = 1;
    }
    this.zeige();
    this.liste.querySelector('.sel')?.focus({ preventScroll: true });
  }

  anlegen() { if (this.art === 'rad') this.o.onRad(); else this.o.onKleid(); }

  farbe(i) {
    const fokus = this.farbeBox.contains(document.activeElement);
    this.R.faerben(this.id, i);
    if (this.id === this.R.an) this.anlegen();
    this.zeige();
    if (fokus) this.farbeBox.children[i].focus({ preventScroll: true });
  }

  rad3d() {
    if (!this.bereit) return;
    const S = this.shop, rad = this.art === 'rad', b = rad ? this.ding : S.bike, f = S.farben[b.id];
    // Helm und Trikot sitzen am Fahrer, der auf dem eigenen Rad steht
    if (!rad && !this.figur) { this.figur = this.bike.puppe(); this.figur.position.set(-MITTE.x, RAD_R, -MITTE.z); this.dreh.add(this.figur); }
    if (this.figur) this.figur.visible = !rad;
    if (!rad) {
      const w = (a) => { const k = S.kleid[a], x = this.art === a ? this.ding : kleidById(a, k.an); return [x, k.farben[x.id]]; }, o = [...w('helm'), ...w('trikot')], t = this.figur.userData.t, n = this.probe = (this.probe || 0) + 1;
      this.bike.kleid(...o).then((k) => { if (n !== this.probe) return; t.helm.geometry = k.helm; helmAn(this.figur.userData.helmU, k.werte); t.arm.geometry = k.arm; t.mensch.material.map = k.bild; }).catch(() => { this.note.textContent = 'Das Bild konnte nicht geladen werden.'; });
    }
    const key = b.id + f;
    if (this.key3d === key) return;
    this.key3d = key;
    if (this.modell) this.dreh.remove(this.modell);
    let g = this.cache.get(key);
    if (!g) { g = this.bike.models.group(b, f); g.position.set(-MITTE.x, RAD_R, -MITTE.z); this.cache.set(key, g); }
    this.modell = g; this.dreh.add(g);
  }

  key(e) {
    if (!this.isOpen) return;
    const L = this.R.liste, i = L.findIndex((b) => b.id === this.id), n = L.length, F = L[i].farben.length, A = Object.keys(ART), tab = { KeyE: 1, KeyQ: -1 }[e.code];
    const dy = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code], dx = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code];
    if (e.code === 'Escape') this.close();
    else if (tab) { this.wechsel(A[(A.indexOf(this.art) + tab + A.length) % A.length]); this.liste.querySelector('.sel').focus({ preventScroll: true }); }
    else if (dy) { this.id = L[(i + dy + n) % n].id; this.zeige(); this.liste.querySelector('.sel').focus({ preventScroll: true }); }
    else if (dx) this.farbe((this.R.farben[this.id] + dx + F) % F);
    else if (e.code === 'Enter' && !e.repeat && this.liste.contains(document.activeElement)) this.tun();
    else return;
    e.preventDefault();
  }

  /** Controller: hoch und runter wählt das Stück, seitlich die Farbe, LB und RB das Regal. */
  nav(d) { this.key({ code: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', lb: 'KeyQ', rb: 'KeyE' }[d], preventDefault() {} }); }

  render(dt) {
    dt = Math.min(dt, 0.1);
    const W = innerWidth, H = innerHeight, C = this.camera, schmal = W < 820;
    if (this.drag === null) { this.spin += (0.25 - this.spin) * Math.min(1, dt * 0.8); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.turn += this.spin * dt; }
    this.freude = Math.max(0, (this.freude || 0) - dt * 1.4);
    this.dreh.rotation.y = -Math.PI / 2 + 0.45 + this.turn + this.freude * this.freude * Math.PI * 2;
    // das Podest sitzt in der freien Fläche zwischen den Tafeln
    const r = this.buehne.getBoundingClientRect(), a = W / H;
    C.aspect = a; C.fov = 32;
    const breit = Math.max(0.2, r.width / W), hoch = Math.max(0.2, r.height / H), t = Math.tan(C.fov * Math.PI / 360);
    const B = this.blick, Z = ART[this.art], k = 1 - Math.exp(-dt * 7);
    for (const q of ['y', 'cam', 'b', 'h', 'z']) B[q] += (Z[q] - B[q]) * k;   // Kamera fährt weich zum Helm oder Trikot
    this.dreh.position.set(Math.sin(this.dreh.rotation.y) * B.z, 0.1, Math.cos(this.dreh.rotation.y) * B.z);
    const dist = Math.max(B.b / (2 * t * a * breit), B.h / (2 * t * hoch));
    C.position.set(0, B.cam, dist); C.lookAt(0, schmal ? B.y - 0.08 * B.h / 1.7 : B.y, 0);
    C.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H);
    this.scene.fog.near = dist + 1.5; this.scene.fog.far = dist + 8;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, C);
  }
}

// Radladen (v28): eigene kleine Szene mit Holzwand, Wandrädern und Drehpodest, dazu Liste, Werte und Kauf als HTML.
// Gerechnet wird nur, solange er offen ist (main.js ruft render statt des Spiels). Bedienung: Pfeile wählen Rad und Farbe,
// Eingabetaste kauft oder nimmt das Rad, Ziehen dreht, Esc schließt.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BIKES, KLASSEN, STATS, bikeById } from '../bike/bikes.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const zahl = (n) => Math.floor(n).toLocaleString('de-AT');
const MITTE = new THREE.Vector3(0, 0.3, -0.62), RAD_R = 0.375;   // Mitte des Rads im Modellraum (vorn −z, Achsen auf Höhe 0), Reifenradius

export class Shop3D {
  /** o: gold() => { n, von }, onRad(), onClose() */
  constructor(renderer, bike, shop, o) {
    this.renderer = renderer; this.bike = bike; this.shop = shop; this.o = o;
    this.isOpen = false; this.id = shop.rad; this.turn = 0; this.spin = 0.25; this.drag = null; this.cache = new Map();
    addEventListener('keydown', (e) => this.key(e));
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true; this.id = this.shop.rad; this.turn = 0; this.bereit = false;
    if (!this.scene) this.raum();
    if (!this.root) this.html();
    this.root.hidden = false;
    document.body.classList.add('menu-open');
    this.zeige();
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
    kopf.append(h('h2', 'm-head', 'Radladen'), this.geld, zu);
    this.liste = h('nav', 'l-liste'); this.liste.setAttribute('aria-label', 'Räder');
    for (const b of BIKES) {
      const t = h('button', 'l-rad'); t.type = 'button'; t.dataset.id = b.id;
      t.append(h('b', '', b.name), h('small', ''));
      t.addEventListener('click', () => { this.id = b.id; this.zeige(); });
      this.liste.append(t);
    }
    this.detail = h('section', 'l-detail'); this.detail.setAttribute('aria-live', 'polite');
    this.note = h('p', 'l-note');
    this.buehne = h('div', 'l-buehne');
    R.append(this.buehne, kopf, this.liste, this.detail, this.note);
    document.body.append(R);
    this.buehne.addEventListener('pointerdown', (e) => { this.drag = e.clientX; this.spin = 0; this.buehne.setPointerCapture(e.pointerId); });
    this.buehne.addEventListener('pointermove', (e) => { if (this.drag === null) return; this.turn += (e.clientX - this.drag) * 0.009; this.drag = e.clientX; });
    for (const n of ['pointerup', 'pointercancel']) this.buehne.addEventListener(n, () => { this.drag = null; });
  }

  zeige() {
    const S = this.shop, b = bikeById(this.id), an = S.bike, f = S.farben[b.id];
    this.geld.textContent = zahl(S.muenzen); this.geld.setAttribute('aria-label', `${zahl(S.muenzen)} Münzen`);
    for (const t of this.liste.children) {
      const q = bikeById(t.dataset.id), on = q === b;
      t.classList.toggle('sel', on); t.classList.toggle('an', q === an); t.setAttribute('aria-pressed', on);
      t.lastChild.textContent = q === an ? 'Dein Rad' : S.hat(q.id) ? 'Gekauft' : `${KLASSEN[q.klasse]}, ${zahl(q.price)} Münzen`;
      if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const D = this.detail; D.replaceChildren();
    D.append(h('p', 'm-over', `${b.marke} · ${KLASSEN[b.klasse]}`), h('h3', 'l-name', b.name), h('p', 'l-text', b.text));
    const w = h('dl', 'l-werte');
    for (const [k, name] of STATS) {
      const v = b.st[k], d = v - an.st[k], dd = h('dd');
      const balken = h('span', 'l-balken'); balken.style.setProperty('--v', v / 10); balken.style.setProperty('--a', an.st[k] / 10);
      dd.append(balken, h('em', d > 0 ? 'plus' : d < 0 ? 'minus' : '', d ? `${d > 0 ? '+' : '−'}${Math.abs(d)}` : ''));
      dd.setAttribute('aria-label', `${v} von 10`);
      w.append(h('dt', '', name), dd);
    }
    D.append(w);
    const F = this.farbeBox = h('div', 'l-farben'); F.setAttribute('role', 'group'); F.setAttribute('aria-label', 'Farbe');
    b.farben.forEach((q, i) => {
      const t = h('button', i === f ? 'an' : ''); t.type = 'button'; t.title = q[0]; t.setAttribute('aria-label', q[0]); t.setAttribute('aria-pressed', i === f);
      t.style.background = `linear-gradient(135deg, ${q[1]} 62%, ${q[2]} 62%)`;
      t.addEventListener('click', () => this.farbe(i));
      F.append(t);
    });
    F.append(h('span', '', b.farben[f][0]));
    D.append(F);
    const [text, geht] = this.stand(b), k = this.knopf = h('button', 'l-kauf', text);
    k.type = 'button'; k.disabled = !geht; k.addEventListener('click', () => this.tun());
    D.append(k);
    this.rad3d(b, f);
  }

  stand(b) {
    const S = this.shop;
    if (S.rad === b.id) return ['Dein Rad', false];
    if (S.hat(b.id)) return ['Dieses Rad fahren', true];
    if (!S.frei(b)) { const g = this.o.gold(); return [`Gold in ${g.n} von ${g.von} Rennen`, false]; }
    if (S.muenzen < b.price) return [`Noch ${zahl(b.price - S.muenzen)} Münzen sammeln`, false];
    return [`Kaufen für ${zahl(b.price)} Münzen`, true];
  }

  tun() {
    const b = bikeById(this.id), neu = !this.shop.hat(b.id);
    if (!this.stand(b)[1]) return;
    if (neu ? this.shop.kaufen(b.id) : this.shop.nehmen(b.id)) {
      this.o.onRad(); this.note.textContent = neu ? `${b.name} gehört jetzt dir.` : `Du fährst jetzt ${b.name}.`; this.freude = 1;
    }
    this.zeige();
    this.liste.querySelector('.sel')?.focus({ preventScroll: true });
  }

  farbe(i) {
    const fokus = this.farbeBox.contains(document.activeElement);
    this.shop.faerben(this.id, i);
    if (this.id === this.shop.rad) this.o.onRad();
    this.zeige();
    if (fokus) this.farbeBox.children[i].focus({ preventScroll: true });
  }

  rad3d(b, f) {
    if (!this.bereit) return;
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
    const i = BIKES.findIndex((b) => b.id === this.id), n = BIKES.length, F = BIKES[i].farben.length;
    const dy = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code], dx = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code];
    if (e.code === 'Escape') this.close();
    else if (dy) { this.id = BIKES[(i + dy + n) % n].id; this.zeige(); this.liste.querySelector('.sel').focus({ preventScroll: true }); }
    else if (dx) this.farbe((this.shop.farben[this.id] + dx + F) % F);
    else if (e.code === 'Enter' && !e.repeat && this.liste.contains(document.activeElement)) this.tun();
    else return;
    e.preventDefault();
  }

  /** Controller: hoch und runter wählt das Rad, seitlich die Farbe. */
  nav(d) { this.key({ code: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[d], preventDefault() {} }); }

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
    const dist = Math.max(2.25 / (2 * t * a * breit), 1.7 / (2 * t * hoch));
    C.position.set(0, 1.05, dist); C.lookAt(0, schmal ? 0.6 : 0.68, 0);
    C.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H);
    this.scene.fog.near = dist + 1.5; this.scene.fog.far = dist + 8;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, C);
  }
}

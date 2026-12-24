// Menü-Ebene über dem Spiel: Titel, Pause, Ergebnis, Steuerung. Ganz per Tastatur bedienbar
// (Pfeile oder W S wählen, Eingabetaste bestätigt, Esc geht zurück über main.js) und mit Controller (nav, druck), Auswahl immer sichtbar.
import { GEGNER } from '../game/ghost.js';
import { formatTime } from '../game/race.js';
import { note } from '../game/contest.js';
import { CUPS, POKAL } from '../game/serie.js';
import { formatDelta } from '../game/racehud.js';
import { NAMES } from '../quality.js';
import { EGGS } from '../trail/eggs.js';
import { padHelp } from '../game/gamepad.js';

// Grafikstufen im Menü: Auto passt sich an, jede andere Wahl bleibt fest
const GRAFIK = [
  ['auto', 'Passt sich dem Rechner an'],
  ['ultra', 'Am schönsten, für starke Rechner'],
  ['high', 'Schatten und dichte Blumenwiesen'],
  ['mid', 'Schatten, weniger Pflanzen'],
  ['low', 'Ohne Schatten, schlichter'],
  ['minimal', 'Für sehr schwache Rechner'],
];

const STIMMUNG = {
  wechsel: 'Jeder Start bringt ein anderes Licht', tag: 'Warme Sonne, klare Sicht', morgen: 'Tiefe Sonne und Nebel im Wald', abend: 'Glühender Himmel, lange Schatten',
  nacht: 'Stirnlampe, Laternen und Sterne', regen: 'Nasser Boden und Pfützen', schnee: 'Verschneiter Berg, Lichterbäume und Schneemänner',
};
const SUB = new Set(['einstellungen', 'steuerung', 'grafik', 'stimmung', 'rennen', 'serien', 'funde', 'aufgaben']);   // Unteransichten mit Zurück
const DIFF = { gruen: '#2e8b46', blau: '#2f6fd6', rot: '#d33a2c', schwarz: '#1a1a1a' };
const MEDAL = { gold: 'Gold', silber: 'Silber', bronze: 'Bronze' };
const KEYS = [
  ['W', 'Treten'],
  ['S', 'Bremsen'],
  ['A  D', 'Lenken, in der Luft drehen'],
  ['Pfeil runter', 'Manual, in der Luft Backflip'],
  ['Pfeil hoch', 'Nose Manual, in der Luft Frontflip'],
  ['Pfeil links  rechts', 'wie A und D, in der Luft Whip'],
  ['Shift plus Pfeil', 'Pose in der Luft'],
  ['Shift am Boden', 'Driften'],
  ['1 bis 0', 'Spezialtrick in der Luft: Tailwhip, Barspin, Tabletop, 360 Superman, Backflip No-Hander, Flatspin, Frontflip Can-Can, Backflip Tailwhip, Cork 720, Doppel-Backflip'],
  ['Leertaste', 'halten federt ein, loslassen springt; hinter einer Kuppe loslassen pumpt'],
  ['R', 'neu aufsetzen'],
  ['C', 'Kamera wechseln'],
  ['M', 'Trailkarte im Scirotrail, dort zu einer Station springen'],
  ['T', 'Ton an oder aus'],
  ['L', 'Musik an oder aus'],
  ['N', 'nächstes Lied'],
  ['V', 'Wiederholung der letzten Sekunden, mit Foto und Video'],
  ['Esc', 'Pause'],
];

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export class Menu {
  constructor(parent = document.body) {
    this.root = h('div', 'menu');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.hidden = true;
    parent.append(this.root);
    this.view = null; this.trail = [];   // Weg zurück durch die Unteransichten
    this.onEndlos = this.onPark = this.onRennen = this.onWeiter = this.onNeustart = this.onMenu = this.onGrafik = null;
    this.grafik = { choice: 'auto', tier: 'high' };   // von main.js gesetzt
    addEventListener('keydown', (e) => this._key(e));
  }

  get visible() { return !this.root.hidden; }

  /** view: 'titel' | 'pause' | 'ergebnis' | 'einstellungen' | 'steuerung' | 'grafik' | 'rennen' | 'funde'; data: { best } für den Titel, Ergebnis aus race.result(). */
  show(view, data = {}) {
    if (!SUB.has(view) || data.direkt) this.trail = [];
    else if (!data.back && this.view && this.view !== view) this.trail.push({ view: this.view, data: this.data });
    this.view = view; this.data = data;
    const R = this.root;
    R.replaceChildren();
    R.dataset.view = view;
    this[`_${view}`](data);
    R.hidden = false;
    document.body.classList.add('menu-open');
    const first = this.buttons()[0];
    first?.classList.add('sel');   // Auswahl sichtbar, auch wenn das Fenster gerade keinen Fokus hat
    first?.focus({ preventScroll: true });
  }

  hide() {
    this.root.hidden = true; this.view = null;
    document.body.classList.remove('menu-open');
  }

  /** Esc: Unteransichten zurück, Pause weiter, Ergebnis ins Menü; im Titel nichts. */
  back() {
    if (this.data?.direkt) this.onWeiter?.();   // über den kleinen Knopf beim Fahren geöffnet
    else if (SUB.has(this.view)) { const p = this.trail.pop(); this.show(p?.view || 'titel', { ...p?.data, back: true }); }
    else if (this.view === 'pause') this.onWeiter?.();
    else if (this.view === 'ergebnis') this.onMenu?.();
    else if (this.view === 'serienstand') this.onSerieWeiter?.();
    else if (this.view === 'pokal') this.onSerieAus?.();
  }

  buttons() { return [...this.root.querySelectorAll('button')]; }

  _key(e) {
    if (!this.visible) return;
    const dir = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
    if (!dir) return;
    e.preventDefault();
    this.move(dir);
  }

  /** Auswahl um dir Knöpfe weiter; auch ohne Fokus im Fenster (Controller). */
  move(dir) {
    const b = this.buttons(), a = b.indexOf(document.activeElement), i = a >= 0 ? a : b.findIndex((x) => x.classList.contains('sel')), n = b[(i + dir + b.length) % b.length];
    if (!n) return;
    for (const o of b) o.classList.toggle('sel', o === n);
    n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
  }

  /** Controller: Richtung ('up', 'down', 'left', 'right'); in der Rennliste stehen zwei Knöpfe je Zeile. */
  nav(d) {
    const g = this.root.querySelector('.m-grid'), b = this.buttons(), i = b.findIndex((x) => x.classList.contains('sel'));
    const zwei = !!g && getComputedStyle(g).gridTemplateColumns.split(' ').length > 1, n = g ? g.children.length : 0;
    if (!zwei) { if (d === 'up' || d === 'down') this.move(d === 'down' ? 1 : -1); return; }
    if (d === 'left' || d === 'right') { if (i < n && (d === 'right' ? i % 2 === 0 && i + 1 < n : i % 2 === 1)) this.move(d === 'right' ? 1 : -1); return; }
    const z = d === 'down' ? (i >= n ? 0 : Math.min(i + 2, n)) : (i >= n ? n - 1 : i < 2 ? n : i - 2);
    this.move(z - i);
  }

  /** Controller: gewählten Knopf drücken. */
  druck() { (this.root.querySelector('button.sel') || this.buttons()[0])?.click(); }

  _button(label, sub, act, parent) {
    const b = h('button', 'm-btn');
    b.type = 'button';
    b.append(h('span', 'm-lbl', label));
    if (sub) b.append(h('small', 'm-sub', sub));
    b.addEventListener('click', act);
    b.addEventListener('pointerenter', () => b.focus({ preventScroll: true }));
    b.addEventListener('focus', () => { for (const o of this.buttons()) o.classList.toggle('sel', o === b); });
    parent.append(b);
    return b;
  }

  _titel({ best }) {
    const box = h('div', 'm-panel m-titel');
    const brand = h('div', 'm-brand');
    brand.append(h('h1', 'm-logo', 'Talsturm'), h('p', 'm-claim', 'Mountainbike bergab'));
    const nav = h('nav', 'm-list');
    nav.setAttribute('aria-label', 'Hauptmenü');
    const R = this.rekorde?.() || {}, pkt = (x) => `Rekord ${x.toLocaleString('de-AT')} Punkte`;
    this._button('Endlos', R.endlos?.punkte ? `${pkt(R.endlos.punkte)} · ${(R.endlos.weite / 1000).toLocaleString('de-AT', { maximumFractionDigits: 1 })} km weit` : 'Ein Berg, der nie gleich bleibt', () => this.onEndlos?.(), nav);
    this._button('Scirotrail', R.park?.punkte ? pkt(R.park.punkte) : 'Bikepark mit Gondel und zehn Trails', () => this.onPark?.(), nav);
    const L = this.rennen?.() || [], n = L.filter((x) => x.best).length + (best ? 1 : 0);
    this._button('Rennen', n ? `${L.length + 1} Strecken · ${n} mit Bestzeit` : `${L.length + 1} Strecken gegen die Uhr, dazu Slopestyle`, () => this.show('rennen', { best }), nav);
    // Nebensachen klein rechts unten, damit nur die drei Modi groß sind
    const side = h('nav', 'm-side');
    side.setAttribute('aria-label', 'Weiteres');
    if (this.muenzen) this._button('Shop', '', () => this.onShop?.(), side).querySelector('.m-lbl').append(h('span', 'm-coin', this.muenzen().toLocaleString('de-AT')));
    if (this.aufgaben) this._button('Aufgaben', '', () => this.show('aufgaben'), side);
    this._button('Einstellungen', '', () => this.show('einstellungen'), side);
    box.append(brand, nav);
    this.root.append(box, side);
  }

  _pause() {
    const box = h('div', 'm-panel m-pause');
    box.append(h('h2', 'm-head', 'Pause'));
    const nav = h('nav', 'm-list');
    this._button('Weiter', '', () => this.onWeiter?.(), nav);
    this._button('Neustart', '', () => this.onNeustart?.(), nav);
    if (this.replayDa?.()) this._button('Wiederholung', 'Letzte Sekunden ansehen, Foto und Video', () => this.onReplay?.(), nav);
    if (this.serie?.()) this._button('Rennserie unterbrechen', 'Frei fahren, der Punktestand bleibt', () => this.onSerieAus?.(), nav);
    if (this.park) this._button('Rennen', 'Trail wählen und am Startbogen losfahren', () => this.show('rennen', { park: true }), nav);
    this._button('Einstellungen', '', () => this.show('einstellungen'), nav);
    this._button('Menü', '', () => this.onMenu?.(), nav);
    box.append(nav);
    this.root.append(box);
    if (this.aufgaben) { const s = h('aside', 'm-seite'); s.append(h('h3', 'm-over', 'Aufgaben'), this._aufListe()); this.root.append(s); }
  }

  _aufListe() {
    const ul = h('ul', 'm-auf');
    for (const a of this.aufgaben().liste) {
      const li = h('li');
      li.append(h('b', '', a.fertig ? `${a.reihe}: alles geschafft` : a.text));
      if (!a.fertig) { const c = h('span', 'm-coin', String(a.lohn)); c.setAttribute('aria-label', `${a.lohn} Münzen`); li.append(h('small', '', a.stand), c); }
      ul.append(li);
    }
    return ul;
  }
  /** Drei laufende Aufgaben; geschafft kommt die nächste nach. */
  _aufgaben() {
    const box = h('div', 'm-panel m-funde'), A = this.aufgaben();
    box.append(h('h2', 'm-head', 'Aufgaben'), h('p', 'm-info', A.n === A.von ? 'Alles geschafft. Das Trikot Bergmeister liegt im Shop für dich bereit.' : `${A.n} von ${A.von} geschafft. Wer alle schafft, bekommt das Trikot Bergmeister.`), this._aufListe());
    const nav = h('nav', 'm-list');
    this._button('Zurück', '', () => this.back(), nav);
    box.append(nav);
    this.root.append(box);
  }

  /** Slopestyle: Endnote, Noten je Sprung und die Tafel mit allen Startern. */
  _wettbewerb(r) {
    const card = h('div', 'm-card m-wett');
    card.append(h('p', 'm-over', 'Slopestyle · Endnote'), h('div', 'm-time', note(r.p)));
    const info = [`Platz ${r.platz} von ${r.tafel.length}`];
    if (r.medal) info.push(MEDAL[r.medal]);
    info.push(r.newBest ? 'Neue Bestnote' : `Bestnote ${note(r.best || 0)}`);
    if (r.muenzen) info.push(`${r.muenzen} Münzen`);
    card.append(h('p', 'm-info', info.join(' · ')));
    const zwei = h('div', 'm-zwei'), li = (ol, a, b, cls) => { const e = h('li', cls || ''); e.append(h('span', '', a), h('b', '', b)); ol.append(e); };
    const spr = h('ol', 'm-splits'), taf = h('ol', 'm-splits');
    r.cards.forEach((c, i) => c && li(spr, `${c.text}${i === r.cards.length - 1 ? ' (doppelt)' : ''}`, note(c.note)));
    r.tafel.forEach((x, i) => li(taf, `${i + 1}  ${x.name}`, note(x.n), x.du ? 'du' : ''));
    zwei.append(spr, taf); card.append(zwei);
    const nav = h('nav', 'm-list m-row');
    this._button('Nochmal', '', () => this.onNeustart?.(), nav);
    if (this.replayDa?.()) this._button('Wiederholung', '', () => this.onReplay?.(), nav);
    this._button('Menü', '', () => this.onMenu?.(), nav);
    card.append(nav);
    this.root.append(card);
  }

  _ergebnis(r) {
    if (r.contest) { this._wettbewerb(r); return; }
    const card = h('div', 'm-card');
    card.append(h('p', 'm-over', 'Grathang · Ziel'));
    card.append(h('div', 'm-time', formatTime(r.t)));
    const info = [];
    if (r.medal) info.push(`${MEDAL[r.medal]}, ${GEGNER.find((g) => g.id === r.medal).name} geschlagen`);
    if (r.newBest) info.push(r.prevBest ? `Neue Bestzeit, ${formatDelta(r.t - r.prevBest)}` : 'Neue Bestzeit');
    else if (r.best) info.push(`Bestzeit ${formatTime(r.best)}, ${formatDelta(r.t - r.best)}`);
    if (r.muenzen) info.push(`${r.muenzen} Münzen`);
    if (info.length) card.append(h('p', 'm-info', info.join(' · ')));
    if (r.splits?.length) {
      const ol = h('ol', 'm-splits');
      r.splits.forEach((x, i) => {
        const li = h('li');
        li.append(h('span', '', `Zwischenzeit ${i + 1}`), h('b', '', formatTime(x.t)));
        if (x.delta !== null && x.delta !== undefined) li.append(h('em', x.delta < 0 ? 'faster' : 'slower', formatDelta(x.delta)));
        ol.append(li);
      });
      card.append(ol);
    }
    const nav = h('nav', 'm-list m-row');
    this._button('Nochmal', '', () => this.onNeustart?.(), nav);
    if (this.replayDa?.()) this._button('Wiederholung', '', () => this.onReplay?.(), nav);
    this._button('Menü', '', () => this.onMenu?.(), nav);
    card.append(nav);
    this.root.append(card);
  }

  /** Alle Rennen mit Bestzeit und Medaille: Grathang und die Trails im Scirotrail. */
  _rennen({ best, park }) {
    const box = h('div', 'm-panel m-rennen');
    box.append(h('h2', 'm-head', 'Rennen'));
    const nav = h('nav', 'm-list m-grid');
    nav.setAttribute('aria-label', 'Rennen');
    const row = (name, b, M, diff, act) => {
      const medal = b && M ? (b <= M.gold ? 'gold' : b <= M.silber ? 'silber' : b <= M.bronze ? 'bronze' : '') : '';
      const e = this._button(name, b ? `${formatTime(b)}${medal ? ` · ${MEDAL[medal]}` : ''}` : M ? `Gold ab ${formatTime(M.gold)}` : 'noch keine Bestzeit', act, nav);
      const dot = h('i', 'm-dot'); dot.style.background = DIFF[diff]; e.querySelector('.m-lbl').prepend(dot);
    };
    if (this.pokale) {
      const P = this.pokale(), n = Object.keys(P).length, off = this.serieOffen(), e = this._button('Rennserie', off ? `${off.cup.name} fortsetzen` : n ? `${n} von ${CUPS.length} Pokalen geholt` : 'Drei Cups mit Punkten und Pokal', () => this.show('serien'), nav);
      e.querySelector('.m-lbl').prepend(this._pokalbild(n ? Math.min(...Object.values(P)) : 0));
    }
    if (!park) row('Grathang', best, this.grathang, 'rot', () => this.onRennen?.());
    if (!park && this.onSlopestyle) {
      const b = this.slopestyle(), e = this._button('Slopestyle', b === null ? 'Sechs große Sprünge vor der Jury' : `Bestnote ${note(b)}`, () => this.onSlopestyle(), nav), dot = h('i', 'm-dot');
      dot.style.background = DIFF.schwarz; e.querySelector('.m-lbl').prepend(dot);
    }
    for (const t of this.rennen?.() || []) row(t.name, t.best, t.medals, t.diff, () => this.onParkRennen?.(t.id));
    const nav2 = h('nav', 'm-list m-row');
    this._button('Zurück', '', () => this.back(), nav2);
    box.append(nav, nav2);
    this.root.append(box);
  }

  /** Kleiner Pokal als Symbol, platz 1 bis 3 in Metallfarbe, 0 nur als Umriss */
  _pokalbild(platz) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'm-pokal'); if (platz) s.dataset.platz = platz;
    s.innerHTML = '<path d="M7 3.5h10V10a5 5 0 0 1-10 0zM7 5.5H3.8V7A3.6 3.6 0 0 0 7.4 10.6M17 5.5h3.2V7a3.6 3.6 0 0 1-3.6 3.6M12 15v4M8 20.2h8"/>';
    return s;
  }
  /** Die drei Cups mit Pokal; eine angefangene Serie geht dort weiter. */
  _serien() {
    const box = h('div', 'm-panel m-rennen'), P = this.pokale(), off = this.serieOffen();
    box.append(h('h2', 'm-head', 'Rennserie'), h('p', 'm-info', 'Mehrere Rennen hintereinander gegen Vroni, Xaver und Burgi. Jeder Platz bringt Punkte, am Ende gibt es den Pokal.'));
    const nav = h('nav', 'm-list');
    nav.setAttribute('aria-label', 'Rennserie');
    for (const c of CUPS) {
      const p = P[c.id] || 0, hier = off?.cup.id === c.id;
      const e = this._button(c.name, [hier ? `Weiter mit Rennen ${off.i + 1} von ${off.n}` : c.text, p ? `Pokal in ${MEDAL[POKAL[p]]}` : ''].filter(Boolean).join(' · '), () => this.onSerie?.(c.id), nav), dot = h('i', 'm-dot');
      dot.style.background = DIFF[c.diff]; e.querySelector('.m-lbl').prepend(dot); e.querySelector('.m-lbl').append(this._pokalbild(p));
    }
    const nav2 = h('nav', 'm-list m-row');
    this._button('Zurück', '', () => this.back(), nav2);
    box.append(nav, nav2);
    this.root.append(box);
  }
  _tabelle(L, wert) {
    const ol = h('ol', 'm-splits m-tab');
    for (const x of L) { const li = h('li', x.du ? 'du' : ''); li.append(h('span', '', `${x.platz}  ${x.name}`), h('em', '', wert(x)), h('b', '', `${x.punkte}`)); ol.append(li); }
    return ol;
  }
  /** Zwischenstand nach einem Rennen der Serie. */
  _serienstand({ cup, name, i, n, rennen, gesamt, fertig, naechstes, muenzen }) {
    const card = h('div', 'm-card m-wett'), ich = rennen.find((x) => x.du), g = gesamt.find((x) => x.du);
    card.append(h('p', 'm-over', `${cup} · ${name}`), h('div', 'm-time', `Platz ${ich.platz}`));
    card.append(h('p', 'm-info', [formatTime(ich.t), `${ich.punkte} Punkte`, fertig ? '' : `Gesamt Platz ${g.platz}`, muenzen ? `${muenzen} Münzen` : ''].filter(Boolean).join(' · ')));
    const zwei = h('div', 'm-zwei m-gleich'), a = h('div'), b = h('div'), vorn = rennen[0].t;
    a.append(h('h3', 'm-over', 'Dieses Rennen'), this._tabelle(rennen, (x) => (x.t === vorn ? formatTime(x.t) : formatDelta(x.t - vorn))));
    b.append(h('h3', 'm-over', `Nach ${i} von ${n} Rennen`), this._tabelle(gesamt, () => ''));
    zwei.append(a, b); card.append(zwei);
    const nav = h('nav', 'm-list m-row');
    this._button(fertig ? 'Siegerehrung' : 'Nächstes Rennen', fertig ? '' : naechstes, () => this.onSerieWeiter?.(), nav);
    if (this.replayDa?.()) this._button('Wiederholung', '', () => this.onReplay?.(), nav);
    this._button('Menü', '', () => this.onMenu?.(), nav);
    card.append(nav);
    this.root.append(card);
  }
  /** Karte neben dem Podest. */
  _pokal({ cup, id, platz, gesamt, muenzen, alle }) {
    const card = h('div', 'm-card m-ehrung');
    card.append(h('p', 'm-over', cup), h('div', 'm-gross', platz <= 3 ? MEDAL[POKAL[platz]] : 'Platz 4'));
    card.append(h('p', 'm-info', [platz === 1 ? 'Der Cup gehört dir' : platz <= 3 ? 'Du stehst auf dem Podest' : 'Knapp vorbei am Podest', `${muenzen} Münzen`].join(' · ')), this._tabelle(gesamt, (x) => formatTime(x.t)));
    if (alle) card.append(h('p', 'm-info m-frei', 'Drei goldene Pokale! Im Shop wartet das Trikot Pokaljäger auf dich.'));
    const nav = h('nav', 'm-list');
    this._button('Weiterfahren', '', () => this.onSerieAus?.(), nav);
    this._button('Cup nochmal fahren', '', () => this.onSerie?.(id), nav);
    this._button('Menü', '', () => this.onMenu?.(), nav);
    card.append(nav);
    this.root.append(card);
  }

  /** Sammlung der Fundstücke: gefundene mit Namen, die anderen als Lücke. */
  _funde() {
    const box = h('div', 'm-panel m-funde'), F = this.funde?.() || new Set();
    box.append(h('h2', 'm-head', 'Fundstücke'), h('p', 'm-info', F.size === EGGS.length ? 'Alle gefunden. Du kennst jeden Stein.' : `${F.size} von ${EGGS.length} gefunden. Sie stehen neben den Trails im Scirotrail und im Endlos.`));
    const ul = h('ul', 'm-eggs');
    for (const e of EGGS) ul.append(h('li', F.has(e.id) ? 'on' : '', F.has(e.id) ? e.name : 'noch versteckt'));
    const nav = h('nav', 'm-list');
    this._button('Zurück', '', () => this.back(), nav);
    box.append(ul, nav);
    this.root.append(box);
  }

  _einstellungen() {
    const box = h('div', 'm-panel m-pause');
    box.append(h('h2', 'm-head', 'Einstellungen'));
    const nav = h('nav', 'm-list');
    nav.setAttribute('aria-label', 'Einstellungen');
    this._button('Grafik', this._grafikNow(), () => this.show('grafik'), nav);
    if (this.stimmung) { const S = this.stimmung(); this._button('Stimmung', S.wahl === 'wechsel' ? `Wechselt bei jedem Start · jetzt ${S.jetzt}` : S.jetzt, () => this.show('stimmung'), nav); }
    const ton = this._button('Ton', this.ton?.() ? 'An' : 'Aus', () => { ton.querySelector('.m-sub').textContent = this.onTon?.() ? 'An' : 'Aus'; }, nav);
    const musik = this._button('Musik', this.musik?.() ? 'An' : 'Aus', () => { musik.querySelector('.m-sub').textContent = this.onMusik?.() ? 'An' : 'Aus'; }, nav);
    if (this.gegner) { const g = this._button('Gegner im Rennen', this.gegner() ? 'An' : 'Aus', () => { g.querySelector('.m-sub').textContent = this.onGegner?.() ? 'An' : 'Aus'; }, nav); }
    if (this.pad?.gp) {
      const vib = this._button('Vibration', this.pad.vib ? 'An' : 'Aus', () => { vib.querySelector('.m-sub').textContent = this.onVibration?.() ? 'An' : 'Aus'; }, nav);
    }
    this._button('Steuerung', '', () => this.show('steuerung'), nav);
    this._button('Fundstücke', '', () => this.show('funde'), nav);
    this._button('Zurück', '', () => this.back(), nav);
    box.append(nav);
    this.root.append(box);
  }

  _steuerung({ direkt }) {
    const box = h('div', 'm-panel m-keys');
    box.append(h('h2', 'm-head', 'Steuerung'));
    const dl = h('dl', 'm-keylist'), pad = this.pad?.on ? this.pad : null;   // zuletzt benutztes Gerät
    for (const [k, v] of pad ? padHelp(pad) : KEYS) dl.append(h('dt', '', k), h('dd', '', v));
    const nav = h('nav', 'm-list');
    this._button(direkt ? 'Weiterfahren' : 'Zurück', '', () => this.back(), nav);
    box.append(dl, nav);
    this.root.append(box);
  }

  _grafikNow() {
    const { choice, tier } = this.grafik;
    return choice === 'auto' ? `Auto · jetzt ${NAMES[tier]}` : NAMES[choice];
  }

  /** Tageszeit und Wetter: Wechsel oder eine feste Stimmung. */
  _stimmung() {
    const box = h('div', 'm-panel m-grafik'), S = this.stimmung();
    box.append(h('h2', 'm-head', 'Stimmung'));
    const nav = h('nav', 'm-list');
    nav.setAttribute('aria-label', 'Stimmung');
    for (const [k, name] of [['wechsel', 'Wechselnd'], ...S.liste]) {
      const b = this._button(name, STIMMUNG[k], () => this.onStimmung?.(k), nav);
      if (k === S.wahl) { b.setAttribute('aria-current', 'true'); b.classList.add('cur'); }
    }
    this._button('Zurück', '', () => this.back(), nav);
    box.append(nav, h('p', 'm-note', 'Eine andere Stimmung lädt das Spiel neu.'));
    this.root.append(box);
    const cur = this.root.querySelector('.cur');
    if (cur) { for (const o of this.buttons()) o.classList.toggle('sel', o === cur); cur.focus({ preventScroll: true }); }
  }

  _grafik() {
    const box = h('div', 'm-panel m-grafik');
    box.append(h('h2', 'm-head', 'Grafik'));
    const nav = h('nav', 'm-list');
    nav.setAttribute('aria-label', 'Grafikstufe');
    const { choice, tier } = this.grafik;
    for (const [k, sub] of GRAFIK) {
      const text = k === 'auto' && choice === 'auto' ? `${sub} · jetzt ${NAMES[tier]}` : sub;
      const b = this._button(NAMES[k], text, () => this.onGrafik?.(k), nav);
      if (k === choice) { b.setAttribute('aria-current', 'true'); b.classList.add('cur'); }
    }
    this._button('Zurück', '', () => this.back(), nav);
    box.append(nav, h('p', 'm-note', 'Eine andere Stufe lädt das Spiel neu. Gewählt ist mit Punkt markiert.'));
    this.root.append(box);
    // Auswahl auf die aktuelle Stufe
    const cur = this.root.querySelector('.cur');
    if (cur) { for (const o of this.buttons()) o.classList.toggle('sel', o === cur); cur.focus({ preventScroll: true }); }
  }
}

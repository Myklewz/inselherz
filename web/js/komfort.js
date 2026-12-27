'use strict';
// ===============================================================
// Komfort: Einstellungen, Tastenbelegung, Pause, Zeigen, eigene
// Kartenzeichen, Namensschilder in Menüs, Bauhelfer
// ===============================================================

// ---- Einstellungen: bleiben auf diesem Laptop
const EINST = { fov: 66, um: 0, wackeln: 1, laut: .7, musik: 1, ...(ls.get('einst') || {}) };
if (ls.get('musik') === false && !ls.get('einst')) EINST.musik = 0;
function einst(k, v) { EINST[k] = v; ls.set('einst', EINST); if (k === 'laut' || k === 'musik') tonAnwenden(); }
// Musik hat einen eigenen Pegel. Bietet klang.js selbst einen an (Klang.musikPegel), gilt der.
function tonAnwenden() {
  Klang.set(EINST.laut); const an = EINST.musik > 0; if (Klang.mus !== an) Klang.music(an); Klang.mus = an;
  if (Klang.musikPegel) Klang.musikPegel(EINST.musik); else if (Klang.mg) { if (Klang.mgVoll === undefined && an) Klang.mgVoll = Klang.mg.gain.value || .16; Klang.mg.gain.value = (Klang.mgVoll || .16) * EINST.musik; }
}
document.addEventListener('visibilitychange', () => { const c = Klang.c; if (!c) return; if (document.hidden) c.suspend(); else c.resume(); }); // im Hintergrund still

// ---- Tasten: jede Aktion hat einen festen inneren Namen (die Werkstaste). Umbelegt wird nur, welche echte Taste ihn auslöst
const AKTION = { KeyW: 'Vor', KeyS: 'Zurück', KeyA: 'Links', KeyD: 'Rechts', ShiftLeft: 'Rennen', Space: 'Springen', KeyC: 'Rolle', KeyQ: 'Schlagen', KeyX: 'Spezial', KeyF: 'Benutzen', KeyG: 'Trank', KeyR: 'Drehen, Enterhaken', KeyZ: 'Reiten', KeyB: 'Bauen', KeyU: 'Zeigen', KeyE: 'Vorrat', Tab: 'Ausrüstung', KeyK: 'Talente', KeyJ: 'Aufträge', KeyL: 'Sammelbuch', KeyM: 'Karte', KeyV: 'Kamera', KeyT: 'Zum Partner', KeyH: 'Herz', KeyN: 'Gesten', KeyP: 'Foto' };
const TASTEN = {
  um: ls.get('tasten') || {}, // innerer Name → [echte Taste, Beschriftung]
  zweit: { Maus2: 'KeyU', KeyY: 'KeyZ', KeyI: 'Tab', ShiftRight: 'ShiftLeft', ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' },
  echt(a) { return this.um[a] ? this.um[a][0] : a; },
  von(c) { // echte Taste → innerer Name
    if (!this.r) { this.r = new Map(); for (const k in AKTION) this.r.set(this.echt(k), k); for (const k in this.zweit) if (!this.r.has(k)) this.r.set(k, this.zweit[k]); }
    return this.r.get(c) || (AKTION[c] ? '' : c);
  },
  lege(a, code, schrift) { // liegt die Taste schon woanders, tauschen die beiden
    const alt = [this.echt(a), this.name(a)], b = Object.keys(AKTION).find(k => k !== a && this.echt(k) === code); if (b) this.um[b] = alt; this.um[a] = [code, schrift];
    for (const k in this.um) if (this.um[k][0] === k) delete this.um[k]; this.r = null; ls.set('tasten', this.um); this.zeig();
  },
  werk() { this.um = {}; this.r = null; ls.set('tasten', {}); this.zeig(); },
  schrift(code, key) { return { Space: 'Leer', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Strg', ControlRight: 'Strg', AltLeft: 'Alt', AltRight: 'AltGr', Enter: 'Enter', Backspace: 'Rück', CapsLock: 'Fest', ArrowUp: 'Hoch', ArrowDown: 'Runter', ArrowLeft: 'Links', ArrowRight: 'Rechts', Maus2: 'Mausrad', Maus4: 'Maus 4', Maus5: 'Maus 5', Tab: 'Tab', KeyZ: 'Y', KeyY: 'Z' }[code] || (key && key.length === 1 ? key.toUpperCase() : code.replace(/^(Key|Digit|Numpad)/, '')); },
  name(a) { return this.um[a] ? this.um[a][1] : this.schrift(a); },
  zeig() { // Liste im Pausenmenü: anklicken, neue Taste drücken
    $('tunk').textContent = this.name('KeyF'); $('tasten').replaceChildren(...Object.entries(AKTION).map(([a, n]) => { const b = el('button', 'taste' + (this.wartet === a ? ' an' : '')); b.append(el('b', '', this.wartet === a ? '…' : this.name(a)), el('span', '', n)); b.onclick = () => { this.wartet = this.wartet === a ? null : a; this.zeig(); }; return b; }),
      ...(Object.keys(this.um).length ? [knopf('Alles wie am Anfang', () => this.werk(), 'taste zurueck')] : []));
  },
  fang(e) { // wartet die Liste gerade auf eine Taste?
    if (!this.wartet) return false; e.preventDefault(); const a = this.wartet; if (e.code !== 'Escape' && /^(Digit\d|F\d+|Meta.*|ContextMenu)$/.test(e.code)) { Klang.play('nein'); return true; } this.wartet = null; if (e.code === 'Escape') this.zeig(); else { this.lege(a, e.code, this.schrift(e.code, e.key)); Klang.play('craft'); } return true;
  }
};

// ---- Pause: allein steht die Welt still, solange das Pausenmenü offen ist oder niemand steuert. Ohne Verbindung steht sie immer
const allein = () => !Net.others().some(p => p.presence.sp);
const ruht = () => G.offline || G.state === 'spiel' && !G.kino && !G.fmod && !UI.rd && allein() && (UI.panel === 'pause' || !UI.panel && !G.locked && !me.dead);
function ruheBild(dt) { if ((presT += dt) > .3) { presT = 0; sendPres(); if (!G.offline) Net.flush(G.wk); } if ((uiT += dt) > .1) { uiT = 0; if (!G.offline) UI.hud(); } readPeers(dt); camera(dt); R.render(scene, cam); }

// ---- Zeigen: beide sehen kurz, was gemeint ist
const zeigM = new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false, depthTest: false, side: THREE.DoubleSide }), zeigG = [new THREE.OctahedronGeometry(.3).scale(.7, 1.5, .7), new THREE.TorusGeometry(1, .07, 5, 24).rotateX(PI / 2)], ZEIG = new Map(); let zeigT = 0;
function zeigStart(id, name, farbe, p) {
  let z = ZEIG.get(id); if (!z) { z = { g: new THREE.Group(), m: zeigM.clone(), e: el('div', 'zeiger') }; z.g.add(new THREE.Mesh(zeigG[0], z.m), new THREE.Mesh(zeigG[1], z.m)); z.g.renderOrder = 9; z.e.append(el('i'), el('span')); ZEIG.set(id, z); scene.add(z.g); $('hud').append(z.e); }
  Object.assign(z, { x: p.x, y: p.y, z: p.z, mob: p.mob, t: 7, wk: G.wk }); z.m.color.set(farbe); z.e.style.setProperty('--f', farbe); z.e.lastChild.textContent = p.n || name; Klang.play('stern'); Klang.play('plopp');
}
function zeigen() {
  if (G.t < zeigT) return; zeigT = G.t + .6; const W1 = 110, t = Math.min(W1, rayTerrain(aimO, aimD, W1)); let b = t, n = '', mob; const r = rayPieces(aimO, aimD, Math.min(24, t)); if (r) { b = r.t; if (PIECE[r.p.t]) n = PIECE[r.p.t].n; }
  const q = rayNodes(aimO, aimD, Math.min(60, b)); if (q) { b = q.t; n = NODE[q.n.t].n || ''; } for (const m of G.mobs.values()) { const d = MOB[m.type], s = rayBox(aimO, aimD, { x0: m.x - d.r - .4, x1: m.x + d.r + .4, y0: m.y - .3, y1: m.y + d.h + .5, z0: m.z - d.r - .4, z1: m.z + d.r + .4 }, b); if (s < b) { b = s; n = d.n; mob = m.id; } }
  if (b >= W1) return Klang.play('nein'); const p = { x: G2(aimO.x + aimD.x * b), y: G2(aimO.y + aimD.y * b), z: G2(aimO.z + aimD.z * b), n: n.split(',')[0], mob }; zeigStart('ich', me.name, FARBEN[me.color] || FARBEN[0], p); Net.send({ k: 'zeig', p }); me.face = me.yaw; if (!me.em && me.ground && Math.hypot(me.vx, me.vz) < 1) { me.em = 3; me.emt = .7; }
}
Net.on('zeig', (m, from) => { const h = G.heroes.get(from), p = m.p; if (h && p && G.state === 'spiel') zeigStart(from, h.pres.n, FARBEN[h.pres.c | 0] || FARBEN[1], { x: +p.x || 0, y: +p.y || 0, z: +p.z || 0, n: String(p.n || '').slice(0, 30), mob: p.mob }); });
function randHin(e, x, y, z) { // wie UI.hin, bleibt aber am Bildrand, wenn der Punkt woanders liegt
  const v = _v.set(x, y, z).project(cam), hinten = v.z > 1; let a = hinten ? -v.x : v.x, b = hinten ? -Math.abs(v.y) - .5 : v.y; const rand = hinten || Math.abs(a) > .9 || Math.abs(b) > .84; if (rand) { const s = Math.min(.9 / (Math.abs(a) || 1e-3), .84 / (Math.abs(b) || 1e-3)); a *= s; b *= s; } e.classList.toggle('rand', rand); e.style.transform = `translate(-50%,-100%) translate(${(a + 1) / 2 * innerWidth}px,${(1 - b) / 2 * innerHeight}px)`; if (rand) e.firstChild.style.transform = `rotate(${Math.atan2(a * innerWidth, b * innerHeight)}rad)`; else e.firstChild.style.transform = '';
}
function stepKomfort(dt) {
  for (const z of ZEIG.values()) { if (!(z.t > 0)) continue; z.t -= dt; const m = z.mob && G.mobs.get(z.mob); if (m) { z.x = m.x; z.y = m.y + m.h; z.z = m.z; } const an = z.t > 0 && z.wk === G.wk; z.g.visible = an; z.e.hidden = !an || !!UI.panel; if (!an) { z.t = 0; z.e.hidden = true; continue; } const k = 7 - z.t, f = Math.min(1, z.t) * .85, w = clamp(dist(z, me) / 14, 1, 5), r = (k * 1.4) % 1; z.m.opacity = f; z.g.position.set(z.x, z.y, z.z); const [d, o] = z.g.children; d.position.y = (.9 + Math.abs(Math.sin(k * 4)) * .35) * w; d.rotation.y = k * 3; d.scale.setScalar(w); o.scale.setScalar((.3 + r * .9) * w); o.position.y = .1; }
}
function zeigPlatz() { for (const z of ZEIG.values()) if (z.t > 0 && !z.e.hidden) randHin(z.e, z.x, z.y + 1.9 * clamp(dist(z, me) / 14, 1, 5), z.z); }

// ---- Zeichen auf der Karte, für beide: Gl.mark[id] = [Insel, x, z, Art]
const MARKC = ['#ff5d78', '#ffd166', '#6cd4ff', '#8fe07a', '#c9a8ff'], marken = () => Object.entries(Gl.mark || {}).filter(([, m]) => Array.isArray(m) && m[0] === G.isl);
function markeSetz(x, z, art) { const L = marken(), nah = L.map(([k, m]) => [k, Math.hypot(m[1] - x, m[2] - z)]).sort((a, b) => a[1] - b[1])[0]; if (nah && nah[1] < 5) { gl('mark.' + nah[0], null); return Klang.play('blatt'); } if (L.length >= 24) return Klang.play('nein'); gl('mark.' + Math.random().toString(36).slice(2, 7), [G.isl, Math.round(x), Math.round(z), art]); Klang.play('plopp'); }

// ---- Bauhelfer: rückgängig, Teil vom Haus übernehmen, Teil aufheben und woanders hinstellen
const bauLog = []; const bauMerk = e => { bauLog.push([G.wk, ...e]); if (bauLog.length > 60) bauLog.shift(); };
function bauWahl(t, r) { const k = KATS.findIndex(q => KAT[q].includes(t)); if (k < 0) return false; G.kat = k; G.build = KAT[KATS[k]].indexOf(t); if (r !== undefined) G.rot = r; G.trag = null; return true; }
const bauZiel = () => { buildAim(); const r = rayPieces(aimO, aimD, 6.5, true); return r && !r.p.fest ? r.p : null; };
function bauPipette() { const p = bauZiel(); if (!p || !bauWahl(p.t, rotVon(p))) return UI.nein(); Klang.play('blatt'); }
const rotVon = p => PIECE[p.t].k === 'kante' ? (p.r > 1 ? 1 : 0) : p.r;
function bauHeben() { const p = bauZiel(); if (!p) return UI.nein(); const t = p.t, c = p.c, r = rotVon(p); if (!removePiece()) return; if (bauWahl(t, r)) G.trag = c ? { t, c } : null; }
function bauZurueck() {
  while (bauLog.length) { const [wk, art, id, p] = bauLog.pop(); if (wk !== G.wk) continue;
    if (art === 'p') { const q = St.pieces.get(id); if (!q) continue; if (q.c && q.c[0] && (q.t === 'stall' || q.t === 'huehner')) return UI.nein(); act(['x', id]); give(PIECE[q.t].cost, true); return; }
    if (St.pieces.has(id) || !pieceFree(p.t, p)) continue; const c = PIECE[p.t].cost; if (!has(c)) { bauLog.push([wk, art, id, p]); return UI.fehlt(c); } pay(c); act(['p', id, p.t, p.x, p.y, p.z, p.r, 0]); if (p.c) act(['c', id, p.c]); return; } UI.nein();
}

// ---- Neues: was seit dem letzten Hinsehen dazugekommen ist
const NEU = { ding: new Set(), gear: new Set(), rez: new Set(), kennt: null,
  schau() { // einmal pro Sekunde: Unterschiede zum Bekannten merken
    const d = Object.keys(ITEMS).filter(k => me.inv[k] > 0), g = Object.keys(Gl.gear), r = REC.filter(r => (r.i || r.a || r.q || r.s) && rezeptOffen(r)); if (!this.kennt || this.kennt.s !== G.seed) { this.kennt = { s: G.seed, d: new Set(d), g: new Set(g), r: new Set(r) }; for (const n of ['ding', 'gear', 'rez']) this[n].clear(); return; }
    for (const [L, K, N] of [[d, this.kennt.d, this.ding], [g, this.kennt.g, this.gear], [r, this.kennt.r, this.rez]]) for (const k of L) if (!K.has(k)) { K.add(k); N.add(k); } for (const k of this.gear) if (!Gl.gear[k]) this.gear.delete(k);
  } };

// ---- Namensschilder: was unter dem Zeiger liegt, sofort und in unserer Schrift. b.tt darf auch ein fertiges Element liefern
const TIPP = { an: null, zeig(e, x, y) {
  let b = e.target.closest ? e.target.closest('[title],[data-tt],.hattt') : null; if (b && b.closest('#titel')) b = null; if (!b || !(b.dataset.tt || b.title || b.tt)) return this.weg(); if (b.title) { b.dataset.tt = b.title; if (!b.getAttribute('aria-label') && !b.textContent.trim()) b.setAttribute('aria-label', b.title); b.removeAttribute('title'); }
  if (this.an !== b) { this.an = b; const t = $('tipp'), v = b.tt && b.tt(); t.replaceChildren(v || document.createTextNode(b.dataset.tt || '')); t.classList.toggle('breit', !!v); t.hidden = !(v || b.dataset.tt); } this.platz();
}, platz() { const t = $('tipp'), b = this.an.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, oben = b.top - h - 6; let x = clamp(b.left + b.width / 2 - w / 2, 8, innerWidth - w - 8), y = oben > 6 ? oben : b.bottom + 6; if (y + h > innerHeight - 6) { y = clamp(b.top + b.height / 2 - h / 2, 6, innerHeight - h - 6); x = b.left - w - 8 > 6 ? b.left - w - 8 : Math.min(b.right + 8, innerWidth - w - 8); } t.style.transform = `translate(${x | 0}px,${y | 0}px)`; }, weg() { if (this.an) { this.an = null; $('tipp').hidden = true; } } };
document.addEventListener('mouseover', e => TIPP.zeig(e)); document.addEventListener('mouseleave', () => TIPP.weg());

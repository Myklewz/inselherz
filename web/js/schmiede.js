'use strict';
// ===============================================================
// Schmiede: Glut halten, im richtigen Augenblick treffen, abschrecken.
// Beigaben bestimmen, WELCHE Eigenschaft entsteht, das Können bestimmt, wie stark sie wird.
// Zu zweit steht einer am Blasebalg und der andere am Hammer. Bezahlt wird erst, wenn das Stück fertig ist.
// ===============================================================
// Beigabe → Eigenschaften, die sie bevorzugt. Die erste, die zum Stück passt, gilt
const BEIG = {
  glut: ['feuer', 'ruestp'], k_glut: ['feuer', 'regen'], feuermais: ['feuer', 'leben', 'ang'], eiskern: ['frost', 'ereg', 'leben'], k_frost: ['frost', 'regen'], frostmelone: ['frost', 'ereg', 'regen'], gift: ['gift', 'regen'], k_moor: ['gift', 'xp', 'sammel'], zahn: ['raub', 'leben'], herzbeere: ['raub', 'regen'],
  k_dorn: ['krit', 'ruestp'], linse: ['krit', 'xp', 'sammel'], sternkarotte: ['krit', 'glueck', 'sammel'], knochen: ['kritd', 'leben'], schattenst: ['kritd', 'krit', 'lauf'], schuppe: ['ang', 'ruestp'], bernstein: ['ang', 'glueck', 'sammel'], goldkuerbis: ['ang', 'leben'], feder: ['tempo', 'ereg', 'lauf'], feinwolle: ['tempo', 'leben'], fell: ['leben', 'tempo'], chitin: ['ruestp', 'kritd'], k_sonne: ['regen', 'tempo'], perle: ['glueck', 'raub', 'regen'], k_mond: ['ereg', 'xp', 'sammel', 'raub'], sporen: ['sammel', 'gift']
}, BSTARK = new Set(['feuermais', 'frostmelone', 'herzbeere', 'sternkarotte', 'goldkuerbis', 'feinwolle']); // Selbstgezogenes wirkt stärker
const STATB = { ang: 't_kraft', krit: 'linse', kritd: 'schuppe', tempo: 't_eile', feuer: 'glut', frost: 'eiskern', gift: 'gift', raub: 'zahn', leben: 'herz', ruestp: 'panzer:2', regen: 'trank', lauf: 'acc_wind', ereg: 'funken', glueck: 'f_herzfisch', sammel: 'rucksack', xp: 'buchi' };
const beigStat = (k, b) => (BEIG[k] || []).find(s => STAT[s][3].split(' ').includes(BASE[b].s)) || null, beigN = k => { const v = ITEMS[k].v; return BSTARK.has(k) || v >= 40 ? 1 : v >= 15 ? 2 : 3; };
const beigKost = (r, B) => { const c = { ...r.c }; for (const k of B) c[k] = (c[k] || 0) + beigN(k); return c; };
// Aus Können (0 bis 1) und Beigaben wird das Stück. hart: heiß abgeschreckt, 1 = mehr Wucht, 2 = langsam: stärkere Eigenschaften
function schmiedeStueck(r, B, kunst, hart, von) {
  const slot = BASE[r.g].s, S = B.map(k => [beigStat(k, r.g), BSTARK.has(k) ? 1.15 : 1]).filter(q => q[0]), W0 = {}; for (const [s, f] of S) W0[s] = Math.max(W0[s] || 0, f) * (W0[s] ? 1.35 : 1); // zweimal dieselbe Richtung: eine Eigenschaft, dafür kräftig
  const Z = Object.keys(W0), rar = Math.max(kunst >= .85 ? 3 : kunst >= .6 ? 2 : kunst >= .35 ? 1 : 0, Z.length), meister = kunst >= .95, g = makeItem(r.g, r.l, 0, (hart === 1 ? 1 : 0) + (meister ? 1 : 0)); g.r = rar; g.a = [];
  for (const s of Z) { const q = STAT[s], v = q[1] * (1 + (s === 'leben' ? .75 : .17) * (r.l - 1)) * (.72 + .46 * kunst) * W0[s]; g.a.push([s, Math.round(v * 10) / 10]); } while (g.a.length < rar) { const a = rollAffix(slot, r.l, 0, g.a.map(x => x[0])); if (!a) break; g.a.push(a); }
  if (hart === 2) for (const a of g.a) a[1] = Math.round(a[1] * 11.2) / 10; if (r.s) g.s = r.s; g.mk = von.slice(0, 40); g.kn = Math.round(kunst * 100); if (hart) g.ht = hart; return g;
}

// ---- Formen: heißes Metall, kalte Teile, Schlagpunkte
const SFORM = {
  schwert: { m: [-60, -18, 45, -19, 150, -16, 190, 0, 150, 16, 45, 19, -60, 18], k: [[-72, -34, -58, -34, -58, 34, -72, 34], [-134, -9, -72, -9, -72, 9, -134, 9]], p: [-30, 0, 40, 0, 105, 0, 160, 0] }, dolch: { m: [-40, -17, 40, -16, 100, -13, 142, 0, 100, 13, 40, 16, -40, 17], k: [[-52, -28, -40, -28, -40, 28, -52, 28], [-108, -9, -52, -9, -52, 9, -108, 9]], p: [-14, 0, 45, 0, 105, 0] },
  hammer: { m: [-10, -56, 40, -60, 90, -56, 106, -20, 106, 20, 90, 56, 40, 60, -10, 56, -18, 0], k: [[-170, -10, -14, -10, -14, 10, -170, 10]], p: [10, -30, 74, -30, 74, 30, 10, 30, 44, 0] }, speer: { m: [52, -12, 74, -27, 122, -21, 196, 0, 122, 21, 74, 27, 52, 12], k: [[-184, -7, 56, -7, 56, 7, -184, 7]], p: [78, 0, 118, 0, 160, 0] },
  sense: { m: [-120, 30, -64, -28, 30, -52, 120, -38, 184, 14, 112, -6, 30, -14, -40, 6, -92, 44], k: [[-138, 22, -100, 22, -60, 96, -84, 100]], p: [-84, 18, -26, -18, 40, -34, 108, -24, 150, -8] }, bogen: { m: [-172, 34, -104, -30, 0, -48, 104, -30, 172, 34, 150, 38, 92, -6, 0, -22, -92, -6, -150, 38], k: [[-18, -52, 18, -52, 18, -16, -18, -16]], p: [-130, 6, -62, -30, 62, -30, 130, 6] },
  stab: { m: [84, -16, 112, -42, 146, -44, 184, 0, 146, 44, 112, 42, 84, 16, 118, 0], k: [[-184, -7, 96, -7, 96, 7, -184, 7]], p: [104, -28, 150, -28, 172, 0, 150, 28, 104, 28] }, helm: { m: [-92, 52, -86, -10, -50, -52, 0, -68, 50, -52, 86, -10, 92, 52, 42, 52, 32, 14, 0, 8, -32, 14, -42, 52], k: [], p: [-64, 14, -42, -30, 0, -44, 42, -30, 64, 14] },
  panzer: { m: [-94, -48, -42, -62, 0, -42, 42, -62, 94, -48, 72, 0, 66, 58, 0, 72, -66, 58, -72, 0], k: [], p: [-58, -36, 58, -36, -40, 20, 40, 20, 0, 48, 0, -10] }
};
const GLUTF = [[0, '#4a4654'], [.22, '#5c2a30'], [.42, '#b8321c'], [.6, '#ff7a1e'], [.78, '#ffb63c'], [.92, '#ffe58a'], [1.1, '#ffffff']].map(q => [q[0], new THREE.Color(q[1])]), _sf = new THREE.Color(), _sg = new THREE.Color();
const glutF = (h, kalt, hell = 0) => { let i = 0; while (i < GLUTF.length - 2 && h > GLUTF[i + 1][0]) i++; const [a, A] = GLUTF[i], [b, B] = GLUTF[i + 1]; _sf.copy(A).lerp(B, clamp((h - a) / (b - a), 0, 1)); if (h < .42) _sf.lerp(_sg.set(kalt), 1 - h / .42); return `rgb(${clamp((_sf.r + hell) * 255, 0, 255) | 0},${clamp((_sf.g + hell) * 255, 0, 255) | 0},${clamp((_sf.b + hell) * 255, 0, 255) | 0})`; };

// ---- Zustand: ich = Hammer oder Balg, st = wahl, glut, schlag, haerte, fertig
const SCHL = 8, SCHM = { rolle: 'hammer', chef: null, helfer: null, st: 'wahl', r: null, B: [], h: 0, ring: null, n: 0, punkte: 0, warm: 0, zeit: 0, folge: 0, balg: 0, balgT: 0, fx: 0, seit: 0, sendT: 0, g: null, druck: false, letzt: '' };
const metallT = r => clamp(r.l, 1, 9), zoneB = r => .32 - metallT(r) * .016 + werkBonus('schmiede') * .05, zone = r => { const m = .68 + (metallT(r) % 3) * .03, b = zoneB(r) / 2; return [m - b, m + b]; }, kuehl = r => .07 + metallT(r) * .007, ringD = r => 1.15 - metallT(r) * .035;
const schmRez = () => REC.filter(r => r.g && r.w === 'amboss' && rezeptZeigen(r)), schmReset = () => Object.assign(SCHM, { st: 'wahl', h: 0, ring: null, n: 0, punkte: 0, warm: 0, zeit: 0, folge: 0, balg: 0, balgT: 0, g: null, druck: false });
const schmSend = o => Net.send({ k: 'schm', id: WERK.p && WERK.p.id, ...o });
function schmStart() { const r = SCHM.r; if (!r || SCHM.rolle !== 'hammer') return; const c = beigKost(r, SCHM.B); if (!has(c)) return UI.fehlt(c); schmReset(); SCHM.st = 'glut'; SCHM.h = .12; Klang.play('zisch'); werkMal(); }
function schmBalg() { if (!['glut', 'schlag'].includes(SCHM.st) || SCHM.balgT > 0) return; SCHM.balgT = .2; SCHM.balg = 1; Klang.play('wusch', 6); if (SCHM.rolle === 'balg') return schmSend({ a: 'blas', to: SCHM.chef }); SCHM.h = Math.min(1.12, SCHM.h + (SCHM.helfer ? .1 : .125)); }
function schmRing() { const F = SFORM[SCHM.r.g].p, i = SCHM.n * 2 * (F.length > 8 ? 3 : 1) % F.length; SCHM.ring = { x: F[i], y: F[i + 1], t: 0, d: ringD(SCHM.r) }; }
const hitzeG = () => { const [a, b] = zone(SCHM.r), h = SCHM.h; return h >= a && h <= b ? 1 : h > b ? h > b + .14 ? .5 : .8 : h > a - .12 ? .75 : .3; };
// Ein Schlag: wie genau im Takt, wie gut die Glut
function schmSchlag(x, y) {
  const q = SCHM.ring; if (SCHM.st !== 'schlag' || !q || SCHM.rolle !== 'hammer') return; if (Math.hypot(x - q.x, y - q.y) > 50) { Klang.play('stein', 3); return; }
  const e = Math.abs(q.t - 1) * q.d, takt = e < .08 ? 1 : e < .16 ? .82 : e < .27 ? .5 : .15, w = takt * hitzeG(); schmTreffer(w, q.x, q.y);
}
function schmTreffer(w, x, y) {
  SCHM.punkte += w; SCHM.n++; SCHM.folge = w > .9 ? SCHM.folge + 1 : 0; SCHM.fx = 1; SCHM.fw = w; SCHM.fxx = x; SCHM.fxy = y; SCHM.ring = null; SCHM.warte = .16; SCHM.h = Math.max(0, SCHM.h - .03); schmKlang(w, SCHM.folge); const p = WERK.p; schmFunken(p.x, p.y, p.z, w); Net.send({ k: 'schmfx', x: p.x, y: p.y, z: p.z, w: +w.toFixed(2), f: SCHM.folge }); me.sw = 1; me.swl = .3; me.swn++; me.face = Math.atan2(p.x - me.x, p.z - me.z);
  if (SCHM.n >= SCHL) { SCHM.st = 'haerte'; SCHM.zeit2 = 0; SCHM.h = Math.max(SCHM.h, .82); }
}
function schmKlang(w, f, d = 0) { Klang.play(w > .3 ? 'erz' : 'stein', d); if (w > .7) Klang.tone && Klang.c && !document.hidden && Klang.tone(660 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][Math.min(7, f)] / 12), .5, .1 / (1 + d * .2), 'triangle'); if (f >= 3) Klang.play('stern', d); }
function schmFunken(x, y, z, w) { burst(x, y + 1, z, 5 + w * 22 | 0, w > .7 ? ['#fff6cf', '#ffd166', '#ff9a3a'] : ['#ff7a1e', '#b8321c'], 2 + w * 3, .6 + w * .4, 2.4, 9); if (w > .9) G.shake = Math.max(G.shake, .07); }
Net.on('schmfx', m => { const d = Math.hypot(m.x - me.x, m.z - me.z); if (d > 40) return; schmFunken(+m.x, +m.y, +m.z, +m.w); schmKlang(+m.w, m.f | 0, d); });
// Ins Wasser: hell glühend wird es hart, dunkelrot bleibt es geschmeidig
function schmAb() { if (SCHM.st !== 'haerte' || SCHM.rolle !== 'hammer') return; schmFertig(SCHM.h > .6 ? 1 : SCHM.h > .28 ? 2 : 0); }
function schmFertig(hart) {
  const r = SCHM.r, c = beigKost(r, SCHM.B); if (!has(c)) { schmReset(); werkMal(); return UI.fehlt(c); } pay(c); const zu2 = !!SCHM.helfer, kunst = clamp(SCHM.punkte / SCHL + (zu2 ? .03 + .05 * clamp(SCHM.warm / Math.max(.1, SCHM.zeit), 0, 1) : 0), 0, 1), h = zu2 && G.heroes.get(SCHM.helfer), g = schmiedeStueck(r, SCHM.B, kunst, hart, h ? `${me.name} und ${h.pres.n}` : me.name || 'euch');
  Klang.play('zisch'); Klang.play('wasser'); const p = WERK.p; burst(p.x, p.y + 1, p.z, 26, ['#ffffff', '#cfe6f0'], 1.6, 1.3, 2, -1); me.stat.schmied = st('schmied') + 1; if (zu2) me.stat.schmied2 = st('schmied2') + 1; if (g.kn >= 95) { me.stat.meister = st('meister') + 1; UI.gross('Meisterstück', ''); Net.send({ k: 'gross', a: 'Meisterstück', b: '' }); } addXp(10 + 6 * r.l * (1 + kunst)); addGear(g); SCHM.g = g; SCHM.st = 'fertig'; SCHM.B = SCHM.B.filter((k, i, L) => vorrat(k) >= beigN(k) * L.filter(x => x === k).length); if (G.hero) G.hero.sv = 3; if (zu2) schmSend({ a: 'fertig', to: SCHM.helfer, g }); werkMal();
}

// ---- Zu zweit: Wer dazukommt, geht an den Blasebalg
function schmAuf(p) { if (p) { werkAuf('amboss', p); if (WERK.art !== 'amboss') return; } schmReset(); Object.assign(SCHM, { rolle: 'hammer', chef: null, helfer: null, seit: G.t }); schmSend({ a: 'da' }); if (p) werkMal(); }
Net.on('schm', (m, from) => {
  const hier = UI.panel === 'werk' && WERK.art === 'amboss' && WERK.p && WERK.p.id === m.id; if (!hier) return;
  if (m.a === 'da') { if (SCHM.rolle === 'hammer' && !SCHM.helfer && (G.t - SCHM.seit > .8 || Net.me < from)) { SCHM.helfer = from; schmSend({ a: 'helf', to: from }); schmStand(); Klang.play('herz'); werkMal(); } }
  else if (m.a === 'helf' && !SCHM.helfer && SCHM.st === 'wahl') { schmReset(); SCHM.rolle = 'balg'; SCHM.chef = from; Klang.play('herz'); werkMal(); }
  else if (m.a === 'st' && SCHM.chef === from) { const neu = SCHM.st !== m.st || SCHM.schau !== m.r || SCHM.B.join() !== m.B.join(); Object.assign(SCHM, { st: m.st, h: m.h, n: m.n, B: m.B, folge: m.f }); SCHM.schau = m.r; SCHM.r = REC[m.r] || null; if (m.ring && SCHM.r) { if (!SCHM.ring || SCHM.ring.x !== m.ring[0] || SCHM.ring.y !== m.ring[1]) SCHM.ring = { x: m.ring[0], y: m.ring[1], t: m.ring[2], d: ringD(SCHM.r) }; } else SCHM.ring = null; if (neu) { if (m.st !== 'fertig') SCHM.g = null; werkMal(); } }
  else if (m.a === 'blas' && SCHM.helfer === from) { SCHM.balg = 1; if (['glut', 'schlag'].includes(SCHM.st)) SCHM.h = Math.min(1.12, SCHM.h + .1); Klang.play('wusch', 6); }
  else if (m.a === 'beig' && SCHM.helfer === from && SCHM.st === 'wahl') schmBeig(String(m.z)); else if (m.a === 'fertig' && SCHM.chef === from) { SCHM.g = m.g && BASE[m.g.b] ? m.g : null; SCHM.st = 'fertig'; if (G.hero) G.hero.sv = 3; Klang.play('quest'); werkMal(); }
  else if (m.a === 'weg') { if (SCHM.helfer === from) { SCHM.helfer = null; werkMal(); } if (SCHM.chef === from) { schmAuf(); werkMal(); } }
});
function schmStand() { if (SCHM.helfer) schmSend({ a: 'st', to: SCHM.helfer, st: SCHM.st, r: REC.indexOf(SCHM.r), B: SCHM.B, h: +SCHM.h.toFixed(3), n: SCHM.n, f: SCHM.folge, ring: SCHM.ring ? [SCHM.ring.x, SCHM.ring.y, +SCHM.ring.t.toFixed(2)] : null }); }
function schmBeig(k) { if (SCHM.rolle === 'balg') return schmSend({ a: 'beig', to: SCHM.chef, z: k }); if (!BEIG[k] || !SCHM.r) return; const n = SCHM.B.filter(x => x === k).length; if (SCHM.st === 'fertig') SCHM.st = 'wahl'; if (SCHM.B.length > 1) SCHM.B.shift(); if (!beigStat(k, SCHM.r.g) || vorrat(k) < beigN(k) * (SCHM.B.filter(x => x === k).length + 1)) { Klang.play('nein'); return werkMal(); } SCHM.B.push(k); Klang.play('plopp'); schmStand(); werkMal(); }

// ---- Ablauf
function schmStep(dt) {
  SCHM.balgT = Math.max(0, SCHM.balgT - dt); SCHM.balg = Math.max(0, SCHM.balg - dt * 3.4); SCHM.fx = Math.max(0, SCHM.fx - dt * 3); if (SCHM.druck) schmBalg(); const r = SCHM.r, q = SCHM.ring; if (q) q.t += dt / q.d; if (SCHM.helfer && !G.heroes.has(SCHM.helfer)) { SCHM.helfer = null; } if (SCHM.chef && !G.heroes.has(SCHM.chef)) { schmAuf(); return werkMal(); } if (SCHM.rolle === 'balg') { if (['glut', 'schlag'].includes(SCHM.st)) SCHM.h = Math.max(0, SCHM.h - dt * kuehl(r)); return; }
  if (SCHM.helfer && (SCHM.sendT -= dt) < 0) { SCHM.sendT = .1; schmStand(); } if (!r) return; const [a, b] = zone(r);
  if (SCHM.st === 'glut') { SCHM.h = Math.max(.05, SCHM.h - dt * kuehl(r) * .6); if (SCHM.h >= a) { SCHM.st = 'schlag'; SCHM.warte = .35; } }
  else if (SCHM.st === 'schlag') { SCHM.zeit += dt; SCHM.h = Math.max(0, SCHM.h - dt * kuehl(r)); if (SCHM.h >= a - .02 && SCHM.h <= b + .02) SCHM.warm += dt; if (SCHM.h > b + .14 && Math.random() < dt * 12) burst(WERK.p.x, WERK.p.y + 1, WERK.p.z, 2, ['#fff', '#ffe58a'], 2, .6, 2); if (!q) { if ((SCHM.warte -= dt) < 0) schmRing(); } else if ((q.t - 1) * q.d > .34) { const x = q.x, y = q.y; schmTreffer(0, x, y); } }
  else if (SCHM.st === 'haerte') { SCHM.h = Math.max(0, SCHM.h - dt * .2); if (SCHM.h < .08) schmFertig(0); }
}
addEventListener('keydown', e => { if (UI.panel === 'werk' && WERK.art === 'amboss' && e.code === 'Space') { SCHM.druck = true; e.preventDefault(); } }); addEventListener('keyup', e => { if (e.code === 'Space') SCHM.druck = false; }); addEventListener('mouseup', () => SCHM.druck = false);

// ---- Seite
WERKART.amboss = {
  titel: () => 'Amboss', fest: () => ['glut', 'schlag', 'haerte'].includes(SCHM.st), zu() { Net.send({ k: 'schm', id: SCHM.letzt, a: 'weg' }); schmReset(); SCHM.helfer = SCHM.chef = null; },
  kopf: () => [wkKnopf('b_amboss', 'Schmieden', () => { if (!WERKART.amboss.fest()) { SCHM.st = 'wahl'; werkMal(); } }, true), wkKnopf('axt:4', 'Werkzeug', () => { UI.station = 'amboss'; UI.open('buch', 'bau'); })],
  mal() {
    SCHM.letzt = WERK.p.id; const helf = SCHM.rolle === 'balg', R1 = schmRez(); if (!helf && (!SCHM.r || SCHM.st === 'wahl' && !R1.includes(SCHM.r))) SCHM.r = R1.find(kannBauen) || R1[0] || null; const r = SCHM.r, oben = el('div', 'topfo'), c = el('canvas', 'topfc schmc'); c.width = 760; c.height = 300; WERK.c = c; const wo = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * 760, (e.clientY - q.top) / q.height * 300]; };
    c.onpointerdown = e => { e.preventDefault(); const [x, y] = wo(e); if (e.button === 2 || x < 168) { SCHM.druck = true; return schmBalg(); } if (SCHM.st === 'haerte' && x > 610) return schmAb(); schmSchlag(x - 390, y - 132); }; c.oncontextmenu = e => e.preventDefault(); oben.append(c);
    const z = el('div', 'topfz schmz'), wahl = SCHM.st === 'wahl' || SCHM.st === 'fertig'; if (r && wahl) {
      for (let i = 0; i < 2; i++) { const k = SCHM.B[i], b = el(k ? 'button' : 'div', 'tslot' + (k ? ' voll' : '')), d = el('div', 'beigs'); if (k) { b.append(UI.img(k)); b.title = ITEMS[k].n; b.onclick = () => { if (helf) return; SCHM.B.splice(i, 1); SCHM.st = 'wahl'; Klang.play('blatt'); schmStand(); werkMal(); }; const s = beigStat(k, r.g); if (s) { d.append(UI.img(STATB[s]), el('b', '', STAT[s][0])); } } z.append(b, d); }
      if (!helf) { const K = beigKost(r, SCHM.B), kn = el('button', 'loeffel passt'); kn.setAttribute('aria-label', 'Schmieden'); kn.title = 'Schmieden'; kn.append(UI.img('hammer:' + clamp(r.l, 1, 9))); kn.disabled = !has(K); kn.onclick = schmStart; z.append(kn); const s = knopf('Schnell', () => { if (!kannBauen(r)) return UI.fehlt(r.c); herstellen(r); werkMal(); }, 'knopf still'); s.disabled = !kannBauen(r); z.append(s); }
      oben.append(z); if (SCHM.st === 'fertig' && SCHM.g) { const f = el('div', 'schmf'); f.append(UI.img(itemBild(SCHM.g)), UI.infos(SCHM.g, SCHM.g.id === (me.eq[slotOf(SCHM.g)] || {}).id ? null : me.eq[slotOf(SCHM.g)])); f.style.setProperty('--r', RARC[SCHM.g.r]); oben.append(f); } else if (r) { const k = el('div', 'kostenreihe'); k.append(el('b', 'schmn', rezeptName(r)), ...UI.cost(beigKost(r, SCHM.B))); oben.append(k); }
    }
    $('wki').classList.toggle('arbeit', !wahl); if (!wahl) return [oben]; const L = []; if (!helf) { const g = el('div', 'gitter'); g.append(...R1.map(q => { const b = UI.ding1(rezeptBild(q), '', q === r, () => { SCHM.r = q; SCHM.st = 'wahl'; SCHM.B = SCHM.B.filter(k => beigStat(k, q.g)); Klang.play('blatt'); schmStand(); werkMal(); }, rezeptName(q)); if (!kannBauen(q)) b.classList.add('alle'); return b; })); L.push(g); }
    if (r) { const D1 = Object.keys(BEIG).filter(k => vorrat(k) > 0 && beigStat(k, r.g)), g = el('div', 'gitter beigg'); g.append(...D1.map(k => { const b = UI.ding1(k, kurz(vorrat(k)), SCHM.B.includes(k), () => schmBeig(k), ITEMS[k].n), s = el('span', 'bstat'); s.append(UI.img(STATB[beigStat(k, r.g)])); b.append(s); b.tt = null; if (vorrat(k) < beigN(k)) b.classList.add('alle'); return b; })); L.push(g); } return [oben, R1.length || helf ? UI.rolle(L) : el('p', 'leerer', 'Hier geht gerade nichts.')];
  },
  bild(dt) { schmStep(dt); if (WERK.c && UI.panel === 'werk') schmBild(WERK.c); }
};
Object.assign(ERF, { meister: ['Meisterstück', 'Ein Stück ohne schwachen Schlag geschmiedet', () => st('meister') >= 1, { rune: 5 }], hand2: ['Hand in Hand', 'Fünf Stücke zu zweit geschmiedet', () => st('schmied2') >= 5, { bernstein: 6, perle: 2 }], erfinder: ['Versuchsküche', '15 eigene Gerichte erfunden', () => Object.keys(Gl.kb || {}).filter(k => FREIN[k]).length >= 15, { mond: 4 }] });

// ---- Bild: Blasebalg links, Amboss in der Mitte, Wasserfass rechts
const schmM = []; function schmBild(c) {
  const g = c.getContext('2d'), r = SCHM.r, h = SCHM.h, los = ['glut', 'schlag'].includes(SCHM.st), t = G.t; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 760, 300);
  // Esse mit Blasebalg
  const gl1 = los ? .4 + h * .6 : .25; for (let i = 0; i < 5; i++) { const x = 92 + i * 15, u = (18 + Math.sin(t * 9 + i * 2) * 7) * (.6 + gl1 + SCHM.balg * 1.1); vieleck(g, [x - 12, 196, x + 12, 196, x + Math.sin(t * 7 + i) * 4, 196 - u * 1.7], i % 2 ? '#ff8a3a' : '#ffb347'); vieleck(g, [x - 6, 196, x + 6, 196, x, 196 - u * .8], '#ffe9a0'); }
  vieleck(g, [62, 194, 176, 194, 166, 288, 74, 288], '#5a5566'); vieleck(g, [62, 194, 112, 194, 104, 288, 74, 288], '#746e82'); vieleck(g, [80, 200, 158, 200, 150, 216, 88, 216], '#ff7a1e'); const bl = 1 - SCHM.balg * .75; vieleck(g, [8, 236 - 46 * bl, 62, 226, 74, 236, 62, 246, 8, 236 + 34 * bl], '#a5663c'); vieleck(g, [8, 236 - 46 * bl, 62, 226, 40, 236, 8, 240], '#c98a55'); vieleck(g, [0, 230 - 46 * bl, 14, 226 - 46 * bl, 66, 224, 62, 232], '#7a4a2f'); vieleck(g, [0, 242 + 34 * bl, 14, 246 + 34 * bl, 66, 248, 62, 240], '#7a4a2f');
  // Amboss
  vieleck(g, [248, 160, 520, 160, 606, 176, 520, 202, 462, 206, 444, 244, 484, 288, 296, 288, 336, 244, 318, 206, 248, 198], '#5d5a68'); vieleck(g, [248, 160, 520, 160, 606, 176, 250, 176], '#8b8896'); vieleck(g, [318, 206, 390, 206, 384, 288, 296, 288, 336, 244], '#6b6878');
  // Wasserfass
  const naß = SCHM.st === 'haerte'; vieleck(g, [640, 196, 744, 196, 734, 288, 650, 288], '#a5663c'); vieleck(g, [640, 196, 676, 196, 674, 288, 650, 288], '#c98a55'); vieleck(g, [644, 218, 740, 218, 739, 228, 645, 228], '#77748a'); vieleck(g, [640, 196, 692, 184, 744, 196, 692, 208], '#3f9fd0'); vieleck(g, [660, 196, 692, 189, 724, 196, 692, 203], naß ? mix('#6cd4ff', '#ffffff', .4 + Math.sin(t * 7) * .3) : '#6cc4ea');
  if (!r) return; const F = SFORM[r.g], pr1 = SCHM.st === 'fertig' || SCHM.st === 'wahl' ? 1 : clamp(SCHM.n / SCHL, 0, 1), kalt = TIER[r.s ? 10 + SETK.indexOf(r.s) : r.l]; g.save(); g.translate(390, 132 + SCHM.fx * 4); const bi = (SCHM.st === 'wahl' || SCHM.st === 'fertig') && kBild(rezeptBild(r)); if (bi && bi.complete && bi.width) { // das fertige Stück, wie es in der Hand aussieht
    const rs = ['helm', 'panzer'].includes(r.g), S = rs ? 190 : 285; if (!rs) g.rotate(r.g === 'bogen' ? PI / 2 - .5 : PI / 4 - .02); else g.translate(0, -52); g.drawImage(bi, -S / 2, -S / 2, S, S); g.restore(); g.save(); g.translate(390, 132); } else { if (SCHM.st === 'wahl') g.globalAlpha = .82;
  if (h > .3 && !['wahl', 'fertig'].includes(SCHM.st)) { g.save(); g.scale(1.75, 1); const L = g.createRadialGradient(0, 0, 10, 0, 0, 128); L.addColorStop(0, `rgba(255,140,40,${clamp(h, 0, 1) * .42})`); L.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = L; g.fillRect(-130, -130, 260, 260); g.restore(); }
  if (pr1 > .1) { g.globalAlpha *= pr1; for (const k of F.k) vieleck(g, k, r.g === 'bogen' ? '#a5663c' : '#8a5f40'); g.globalAlpha = SCHM.st === 'wahl' ? .82 : 1; }
  const M = F.m, n = M.length / 2, hh = ['wahl', 'fertig'].includes(SCHM.st) ? 0 : h; let mx = 0, my = 0; schmM.length = 0; for (let i = 0; i < n; i++) { const x = M[i * 2], y = M[i * 2 + 1], x0 = clamp(x * .5, -74, 74) + 20, y0 = clamp(y * 1.6, -26, 26), X = lerp(x0, x, pr1), Y = lerp(y0, y, pr1); schmM.push(X, Y); mx += X / n; my += Y / n; }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; vieleck(g, [mx, my, schmM[i * 2], schmM[i * 2 + 1], schmM[j * 2], schmM[j * 2 + 1]], glutF(hh, kalt, (i % 3 - 1) * .07 + (i < n / 2 ? .05 : -.05))); }
  }
  if (SCHM.fx > 0) { const w = SCHM.fw || 0, s = (1 - SCHM.fx) * (30 + w * 70); g.globalAlpha = SCHM.fx; for (let i = 0; i < 6 + w * 8; i++) { const a = i * 2.4, x = SCHM.fxx + Math.cos(a) * s, y = SCHM.fxy + Math.sin(a) * s * .8; vieleck(g, [x, y - 7, x + 4, y, x, y + 7, x - 4, y], w > .7 ? '#fff1a8' : w > .3 ? '#ff9a3a' : '#8b8896'); } g.globalAlpha = 1; }
  const q = SCHM.ring; if (q && SCHM.st === 'schlag') { const gut = Math.abs(q.t - 1) * q.d < .09, f = hitzeG() > .9 ? '#fff1a8' : '#cfd3dd', ring = (R0, br, col) => { g.strokeStyle = col; g.lineWidth = br; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU + .3, x = q.x + Math.cos(a) * R0, y = q.y + Math.sin(a) * R0; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); }; g.globalAlpha = metallT(r) === 6 ? .35 + .65 * Math.abs(Math.sin(q.t * 7)) : 1; ring(20, 9, '#2a163677'); ring(20, 5, gut ? '#ffffff' : f); g.globalAlpha = clamp(q.t * 3, 0, 1); ring(20 + Math.max(0, 1 - q.t) * 72, gut ? 7 : 4, gut ? '#8ff5a0' : f); g.globalAlpha = 1; } g.restore();
  // Glut und die Spanne, in der dieses Metall gern bearbeitet wird
  if (los || SCHM.st === 'haerte') { const H = 176, y0 = 186; vieleck(g, [196, y0 - H - 4, 216, y0 - H, 218, y0, 194, y0 + 3], '#1b0f24aa'); const [a, b] = zone(r), Y = v => y0 - clamp(v / 1.12, 0, 1) * H; if (los) vieleck(g, [190, Y(b) - 2, 222, Y(b), 221, Y(a), 191, Y(a) + 2], '#fff3df66'); vieleck(g, [199, Y(h), 213, Y(h), 213, y0 - 2, 199, y0 - 2], glutF(h, '#5a5566')); vieleck(g, [186, Y(h) - 7, 198, Y(h), 186, Y(h) + 7], '#fff3df'); }
  if (los) for (let i = 0; i < SCHL; i++) vieleck(g, [310 + i * 22, 12, 318 + i * 22, 21, 310 + i * 22, 30, 302 + i * 22, 21], i < SCHM.n ? '#ffd166' : '#1b0f2477');
}

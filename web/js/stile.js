'use strict';
// ===============================================================
// Spielstile und Waffentechniken.
// Punkte und Übung gehören beiden (Gl.tal, Gl.meist). An den Weggabelungen wählt jeder für sich:
// me.wahl = { k1: 'sichel', ... }, höchstens vier zugleich. Die erste Wahl geht überall, umstellen nur am Feuer.
// ===============================================================
const WEGAB = [5, 14], WEGK = { Klinge: 'k', Blick: 'b', Wurzel: 'w', Hand: 'h' }, WAHLMAX = 4;
// Gabelung: [entweder, oder], je [Schlüssel, Name, Wirkung, Bild]
const GABEL = {
  k1: [['sichel', 'Sichelwind', 'Der dritte Schlag fliegt als Klinge weiter und nimmt mit, was an der Waffe klebt', 'w_sichel'], ['tanz', 'Klingentanz', 'Nach einem Treffer weggerollt: Der nächste Schlag ist sofort der dritte', 'acc_blitz']],
  k2: [['schluss', 'Letzter Akt', 'Der dritte Schlag fällt, wer kaum noch steht. Jeder Fall gibt Energie zurück', 'acc_henker'], ['echo', 'Nachhall', 'Spezialangriffe schlagen eine Sekunde später an derselben Stelle noch einmal zu', 'w_echo']],
  b1: [['wechsel', 'Wechselspiel', 'Schüsse wechseln reihum: Feuer, Frost, Blitz. Etwas weniger Wucht', 'w_wechsel'], ['falke', 'Falkenauge', 'Schüsse markieren. Wer mit etwas anderem trifft, trifft die Marke viel härter', 'acc_auge']],
  b2: [['stand', 'Fester Stand', 'Wer kurz stillsteht, schießt durch alle hindurch und härter', 'w_stand'], ['fliegend', 'Rollschuss', 'Die Rolle schießt von selbst auf die drei Nächsten', 'bogen:5']],
  w1: [['parade', 'Parade', 'Kurz warten und genau in den Angriff hineinschlagen: nichts tut weh, der andere taumelt', 'acc_kobalt'], ['fels', 'Steinhaut', 'Wer stillsteht, dem wächst Stein. Er hält einen Treffer und fliegt dann allen um die Ohren', 'w_fels']],
  w2: [['zuspiel', 'Zuspiel', 'Treffen kurz nacheinander zwei Verschiedene (ihr beide, nah und fern, Freund, Falle), heilt es euch beide', 'acc_freund'], ['turm', 'Leuchtturm', 'Monster gehen zuerst auf dich los. Je mehr um dich stehen, desto weniger tut es weh', 'w_turm']],
  h1: [['falle', 'Fallensteller', 'Jede Rolle lässt eine Falle liegen. Sie hält fest und markiert', 'w_falle'], ['quell', 'Quellstein', 'Der Spezialangriff setzt einen Stein, der euch heilt und Gegner nass macht', 'w_quell']],
  h2: [['freund', 'Treuer Freund', 'Dein Begleiter kämpft mit, jeder auf seine Art', 'pet_fuchs'], ['sud', 'Alchemist', 'Getrunkenes platzt um dich herum, wirkt auf beide und ist doppelt so schnell wieder bereit', 't_magie']]
}, WAHLVON = {}; for (const k in GABEL) for (const o of GABEL[k]) WAHLVON[o[0]] = k;
Object.assign(SYMBOL, {
  w_sichel: () => [0, 1, 2, 3, 4, 5, 6].map(i => [cone(.13 - Math.abs(i - 3) * .025, .34, 4), i % 2 ? '#8ff5ec' : '#fff', at(Math.cos(i * .42 - 1.26) * .44 - .12, Math.sin(i * .42 - 1.26) * .44, 0, 0, 0, i * .42 - 1.26, 1, 1, .4)]),
  w_echo: () => [[okta(.17), '#fff1a8', at(0, 0, 0)], [new THREE.TorusGeometry(.3, .045, 5, 14), '#ffd166', at(0, 0, 0)], [new THREE.TorusGeometry(.47, .03, 5, 16), '#ff9dbd', at(0, 0, 0)]],
  w_wechsel: () => [['#ff7a2a', 0], ['#8fd4ff', 2.094], ['#fff1a8', 4.189]].map(([c, a]) => [okta(.24), c, at(Math.sin(a) * .27, Math.cos(a) * .27, 0, 0, 0, -a, .8, 1.35, .8)]),
  w_stand: () => [[cyl(.4, .46, .12, 7), '#8f8ca0', at(0, -.34, 0)], [cyl(.05, .05, .7, 5), '#dfe6ee', at(0, .06, 0)], [cone(.14, .26, 4), '#ffd166', at(0, .48, 0)], [box(.2, .16, .03), '#ff7a6b', at(0, -.18, 0)]],
  w_fels: () => [[ico(.24, 1), '#ffc9a5', at(0, 0, 0)], ...[0, 1, 2, 3, 4].map(i => [lumpy(ico(.19, 0), .3, i), i % 2 ? '#a9a6b4' : '#8f8ca0', at(Math.cos(i * 1.257 + .3) * .4, Math.sin(i * 1.257 + .3) * .4, .1, i)])],
  w_turm: () => [[cyl(.15, .25, .74, 7), '#fff0dc', at(0, -.1, 0)], [cyl(.19, .21, .14, 7), '#ff5d78', at(0, -.06, 0)], [ico(.14, 0), '#ffe27a', at(0, .36, 0)], [cone(.22, .2, 7), '#ff5d78', at(0, .54, 0)], [cone(.13, .4, 4), '#fff1a8', at(.34, .36, 0, 0, 0, PI / 2, 1, 1, .4)], [cone(.13, .4, 4), '#fff1a8', at(-.34, .36, 0, 0, 0, -PI / 2, 1, 1, .4)]],
  w_falle: () => GFALLE(), w_quell: () => GQUELL().map(([g, c, m]) => [g, c, at(0, -.5, 0, 0, 0, 0, .8, .8, .8).multiply(m)]),
  rk_splitter: () => [0, 1, 2, 3, 4, 5].map(i => [okta(.17), i % 2 ? '#e8f8ff' : '#7cc8f4', at(Math.cos(i * 1.05) * .34, Math.sin(i * 1.05) * .34, 0, 0, 0, i * 1.05 - PI / 2, .6, 1.7, .6)]), rk_puff: () => [[ico(.3, 0), '#ff8a3a', at(0, 0, 0)], [ico(.2, 0), '#a6ec4a', at(.28, .2, .1)], [ico(.17, 0), '#a6ec4a', at(-.3, -.1, .15)], [ico(.15, 0), '#ffd257', at(-.1, .3, .2)]],
  rk_funke: () => [[box(.13, .42, .08), '#fff1a8', at(.08, .22, 0, 0, 0, -.45)], [box(.13, .3, .08), '#ffe27a', at(0, 0, 0, 0, 0, 1.1)], [box(.13, .42, .08), '#fff1a8', at(-.08, -.22, 0, 0, 0, -.45)], [okta(.1), '#7fd0ff', at(.34, -.2, 0)], [okta(.1), '#7fd0ff', at(-.34, .22, 0)]], rk_frier: () => [...[0, 1, 2].map(i => [box(.07, .86, .06), '#bfeaff', at(0, 0, 0, 0, 0, i * 1.047)]), ...[0, 1, 2, 3, 4, 5].map(i => [okta(.09), '#7fd0ff', at(Math.cos(i * 1.047 + .52) * .4, Math.sin(i * 1.047 + .52) * .4, 0)])],
  rk_dampf: () => [[ico(.24, 1), '#fff', at(-.2, -.1, 0)], [ico(.28, 1), '#eef4fa', at(.14, 0, 0)], [ico(.19, 1), '#dfe9f3', at(-.02, .3, 0)], [ico(.12, 0), '#fff', at(.3, .36, 0)]], rk_schmelz: () => [[okta(.3), '#a9e2ff', at(0, .16, 0, 0, 0, 0, .8, 1.3, .8)], [okta(.11), '#4fb0ff', at(-.16, -.36, 0, 0, 0, 0, .8, 1.6, .8)], [okta(.09), '#4fb0ff', at(.14, -.42, 0, 0, 0, 0, .8, 1.6, .8)], [cone(.11, .26, 5), '#ff7a2a', at(.32, .1, .1)]], rk_marke: () => [[okta(.2), '#ffd166', at(0, 0, 0, 0, 0, 0, .8, 1.5, .8)], [new THREE.TorusGeometry(.38, .045, 5, 10), '#ff8fb0', at(0, 0, 0)]]
});

// ---- Was gilt gerade?
const WEGP = { k: 0, b: 0, w: 0, h: 0 }, wegOffen = g => WEGP[g[0]] >= WEGAB[+g[1] - 1]; let WAHLS = '', wahlSet = new Set();
const hatW = k => wahlSet.has(k);
function stilNeu() { // nach jeder Änderung an Punkten oder Wahl
  for (const z in TALENT) { let n = 0; for (const k in TALENT[z]) n += Gl.tal[k] || 0; WEGP[WEGK[z]] = n; } const w = me.wahl && typeof me.wahl === 'object' ? me.wahl : me.wahl = {}; wahlSet = new Set(); for (const g in GABEL) if (w[g] && wegOffen(g) && wahlSet.size < WAHLMAX && GABEL[g].some(o => o[0] === w[g])) wahlSet.add(w[g]); trStile(wahlSet); WAHLS = [...wahlSet].join();
  if (!hatW('fels')) me.fels = 0;
}
const stilAbschrift = () => WAHLS + (me.fels ? ',fels!' : ''), partnerHat = (h, k) => !!(h && h.pres && h.pres.wa && h.pres.wa.includes(k)), werHat = (id, k) => id === Net.me ? hatW(k) : partnerHat(G.heroes.get(id), k);
const amFeuer = () => { for (const p of St.pieces.values()) if ((p.t === 'feuer' || p.t === 'kamin') && dist(p, me) < 7) return true; return false; };
function waehle(g, k) { stilNeu(); const w = me.wahl || {}; if (!wegOffen(g) || w[g] === k && !amFeuer() || w[g] !== k && w[g] && !amFeuer()) return UI.nein(wegOffen(g) ? 'b_feuer' : ''); if (w[g] !== k && !w[g] && wahlSet.size >= WAHLMAX) return UI.nein('b_feuer'); const n = { ...w }; if (w[g] === k) delete n[g]; else n[g] = k; me.wahl = n; stilNeu(); me.fels = 0; Klang.play('craft'); if (G.hero) G.hero.sv = 2.4; G.saveIn = Math.min(G.saveIn ?? 9, 1); }

// ===============================================================
// Techniken: durch Benutzen freigeschaltet, durch Können ausgelöst
// ===============================================================
const TKN = {
  schwert: [['Im Takt', 'Jeden Schlag genau dann setzen, wenn der letzte ausklingt. Der dritte fegt rundum und gibt Energie'], ['Antwort', 'Direkt nach perfektem Ausweichen zuschlagen: ein Stich, der taumeln lässt']],
  hammer: [['Fallhammer', 'Im Fallen zuschlagen: Der Aufprall trifft rundum und betäubt'], ['Ausholen', 'Sich Zeit lassen. Nach einer Pause schlägt der Hammer weit härter zu']],
  speer: [['Spitze', 'Mit der äußersten Spitze treffen'], ['Anlauf', 'Aus dem Rennen zustechen']],
  dolch: [['Rückstich', 'Von hinten treffen'], ['Aderlass', 'Fünfmal denselben treffen, ohne selbst getroffen zu werden']],
  sense: [['Reiche Ernte', 'Drei auf einen Streich: heilt und schwingt sofort weiter'], ['Schnitterkreis', 'Nach jedem Fall schneidet der nächste Schwung weit im Kreis']],
  bogen: [['Im Scheitel', 'Genau loslassen, wenn die Sehne voll gespannt ist: geht durch alle hindurch und markiert'], ['Weitschuss', 'Aus großer Entfernung treffen']],
  stab: [['Dreiklang', 'Dreimal schnell denselben treffen: Der dritte zerspringt und gibt Energie'], ['Überladen', 'Sternregen mit voller Energie: Jeder Stern bringt einen Blitz mit']]
}, TKAB = [40, 150], tkZahl = b => (Gl.meist && Gl.meist[b]) || 0, tkStufe = b => { const n = tkZahl(b); return n >= TKAB[1] ? 2 : n >= TKAB[0] ? 1 : 0; };
const TK = { an: 0, b: '', fin: false, n: 0, takt: 0, fall: 0, ruhe: 0, lauf: 0, antwort: 0, kreis: 0, zahl: 0, gez: '' }, TKF = { r: 0, arc: 0, kb: 1 }, tkMz = {}; let klT = -9, klAlt = false, swT = -9, swE = -9, perfT = -9, perfAlt = 0, stehT = 0, schT = -9, treffT = -9, zielM = 0, aderM = 0, aderN = 0, dreiM = 0, dreiN = 0, dreiT = 0, echt0 = 0, elPlus = 0, elPlusQ = 0, stP = null, wIx = -1, wTm = -1, fbT = 0, felsT = 0, felsZ = 0, falT = 0, quT = 0, frT = 0, mzT = 0, wkAlt = null, stufAlt = null;
addEventListener('mousedown', e => { if (e.button === 0) klT = G.t; }, true);
function tkZeig(b, i, x, y, z) { if (TK.gez !== b + i) { TK.gez = b + i; const c = ['#fff', '#ffd166', '#8ff5ec']; for (let j = 0; j < 12; j++) { const a = j * .5236; burst(x + Math.cos(a) * .7, y, z + Math.sin(a) * .7, 1, c, 2.6, 1.1, .8, 1); } Klang.play('stern', 6); Net.send({ k: 'tkz', x: G2(x), y: G2(y), z: G2(z) }); } G.tkZ = G.tkZ || {}; G.tkZ[b + i] = (G.tkZ[b + i] || 0) + 1; if (!(Gl.tkn && Gl.tkn[b + i])) { gl('tkn.' + b + i, 1, 2); UI.gross(TKN[b][i][0], ''); Klang.play('quest'); } }
Net.on('tkz', m => { if (G.state === 'spiel') for (let j = 0; j < 8; j++) burst(+m.x + Math.cos(j * .785) * .7, +m.y, +m.z + Math.sin(j * .785) * .7, 1, ['#fff', '#ffd166'], 2.2, 1, .8, 1); });
const klick = () => { if (mouse.l && !klAlt) { klT = Math.max(klT, G.t); klAlt = true; } return klT; };
// Ein Schlag beginnt. Frisch geklickt oder nur gehalten? Im Takt? Nach einer Pause?
function tkSchwung(g, cd) {
  const nun = G.t, k = klick(), frisch = k > swT, pause = nun - swE; TK.takt = frisch && Math.abs(k - swE) < .15 && pause < .3 ? 1 : 0; TK.n = TK.takt ? TK.n + 1 : 0; TK.ruhe = pause > .38 ? 1 : 0; me.swF = frisch && pause > .22 ? nun : -9; if (me.tanz > nun && g) { me.ko = 2; me.tanz = 0; burst(me.x, me.y + 1, me.z, 10, ['#ff9dbd', '#fff'], 3, .9); } swT = nun; swE = nun + cd; if (TK.takt && g && g.b === 'schwert' && tkStufe('schwert')) Klang.play('plopp', 8);
}
// Form des Hiebs: Reichweite und Winkel, je nachdem was man gerade kann
function tkForm(g) {
  if (!g) return null; const B = BASE[g.b], st = tkStufe(g.b), fin = me.ko === 2; TK.an = 1; TK.b = g.b; TK.fin = fin; TK.zahl = 0; TK.gez = ''; TK.kreis = TK.fall = TK.lauf = TK.antwort = 0; TKF.r = B.r; TKF.arc = B.arc; TKF.kb = B.kb || 1;
  if (g.b === 'schwert') { if (st && fin && TK.n >= 2) { TK.kreis = 1; TKF.arc = -1.4; TKF.r += .7; } if (st > 1 && G.t - perfT < 1.1) TK.antwort = 1; } else if (g.b === 'hammer') { if (st && !me.ground && !me.swim && me.vy < -1.5) { TK.fall = 1; TKF.arc = -1.4; TKF.r += 1; TKF.kb = 2; } } else if (g.b === 'speer') { if (st > 1 && me.sprint && Math.hypot(me.vx, me.vz) > 5) { TK.lauf = 1; TKF.r += .5; me.kx += Math.sin(me.yaw) * 7; me.kz += Math.cos(me.yaw) * 7; } } else if (g.b === 'sense' && st > 1 && G.t < schT) { TK.kreis = 1; TKF.arc = -1.4; TKF.r += 1.3; schT = -9; } return TKF;
}
function tkNach(g) {
  if (!g) return; const b = g.b, st = tkStufe(b); TK.an = 0; const x = me.x, y = me.y + 1, z = me.z; if (TK.fin && hatW('sichel')) sichelwind(g);
  if (b === 'schwert' && TK.kreis && TK.zahl) { me.en = Math.min(100, me.en + 14); me.wirbel = .22; tkZeig(b, 0, x, y, z); } if (b === 'hammer' && TK.fall) { G.shake = Math.max(G.shake, .4); Klang.play('bumm', 5); for (let i = 0; i < 18; i++) { const a = i * .349; burst(x + Math.cos(a) * 2.2, me.y + .2, z + Math.sin(a) * 2.2, 1, ['#d9c3a0', '#a5a2b4'], 3, 1.6, 2.4); } if (TK.zahl) tkZeig(b, 0, x, y, z); }
  if (b === 'sense') { if (st && TK.zahl > 2) { me.hp = Math.min(Sx.max, me.hp + Sx.max * .03); me.cd *= .4; heartsAt(x, y + .6, z, 1); tkZeig(b, 0, x, y, z); } if (TK.kreis) { me.wirbel = .25; if (TK.zahl) tkZeig(b, 1, x, y, z); } }
}

// ===============================================================
// Jeder eigene Treffer läuft hier durch (vor hitMob): Elemente, Techniken, Stile
// ===============================================================
function stilTreffer(m, g, s, f) {
  if (!MOB[m.type].foe) return; const p = stP, b = g ? g.b : '', fern = g && BASE[b] && BASE[b].s === 'fern'; s.q = elPlusQ || (fern ? 2 : 1); let e = elPlus | (p && p.el || 0), F = 1, st = b ? tkStufe(b) : 0; const boss = MOB[m.type].boss;
  if (!g && slotName() === 'fackel' && lvl('fackel')) e |= EA.feuer; if (Sx.feuer > 0 && Math.random() < .1 + Sx.feuer / 90) e |= EA.feuer; if (e & EA.gift) { s.gift = Math.max(s.gift, s.d * .4); e &= ~EA.gift; }
  if (TK.an && b === TK.b && !p) {
    TK.zahl++; const y = m.y + m.h * .6;
    if (b === 'schwert') { if (TK.kreis) F *= 1.6; if (TK.antwort) { F *= 1.5; s.t = 1.2; s.w = 2; TK.antwort = 0; perfT = -9; tkZeig(b, 1, m.x, y, m.z); } }
    else if (b === 'hammer') { if (TK.fall) { F *= 1.2; s.t = 1.1; } if (st > 1 && TK.ruhe) { F *= 1.9; tkZeig(b, 1, m.x, y, m.z); } }
    else if (b === 'speer') { if (st && Math.hypot(m.x - me.x, m.z - me.z) - m.r > 2.2) { F *= 1.35; tkZeig(b, 0, m.x, y, m.z); } if (TK.lauf) { F *= 1.45; s.t = .8; tkZeig(b, 1, m.x, y, m.z); } }
    else if (b === 'dolch') { if (st && winkel(Math.atan2(me.x - m.x, me.z - m.z), m.yaw) > 1.9) { F *= 1.55; tkZeig(b, 0, m.x, y, m.z); } if (st > 1) { if (aderM !== m.id || G.t - treffT > 3) { aderM = m.id; aderN = 0; } if (++aderN >= 5) { aderN = 0; F *= 1.6; s.gift = Math.max(s.gift, s.d * 1.2); tkZeig(b, 1, m.x, y, m.z); } } }
    else if (b === 'sense' && TK.kreis) F *= 1.15;
    if (TK.fin && hatW('schluss') && !boss) { const voll = m.max0 || m.max, k = m.e ? .14 : .24; if (m.hp / m.max < k) { s.d += Math.ceil(voll * k); s.akt = 1; burst(m.x, y, m.z, 20, ['#ff5d58', '#fff', '#ffd166'], 6, 1.3); } }
  } else if (b === 'bogen' && p) { if (st && p.punkt) { F *= 1.25; e |= EA.mark; tkZeig(b, 0, m.x, m.y + 1, m.z); } if (st > 1 && Math.hypot(m.x - p.sx, m.z - p.sz) > 17) { F *= 1.45; tkZeig(b, 1, m.x, m.y + 1, m.z); } }
  else if (b === 'stab') {
    if (p && st) { if (dreiM !== m.id || G.t - dreiT > 2) { dreiM = m.id; dreiN = 0; } dreiT = G.t; if (++dreiN >= 3) { dreiN = 0; F *= 1.7; s.w = 2; me.en = Math.min(100, me.en + 13); tkZeig(b, 0, m.x, m.y + 1, m.z); const d = Math.round(s.d * .5); for (const o of [...G.mobs.values()]) if (o !== m && MOB[o.type].foe && o.st !== 6 && dist(o, m) < 3.2 && sieht(o, m)) hitMob(o, { d, w: 0, e, q: 2, gift: 0 }, 0, 0); } }
    if (!p && me.stUe > G.t) { e |= EA.blitz; if (st > 1) tkZeig(b, 1, m.x, m.y + 1, m.z); }
  }
  if (p) { if (p.steh) F *= 1.25; if (hatW('falke') && s.q === 2) e |= EA.mark; }
  if (F !== 1) s.d = Math.max(1, Math.round(s.d * F)); s.e = (s.e | 0) | e; treffT = G.t; zielM = m.id; if (b && !elPlusQ) tkMz[b] = (tkMz[b] || 0) + 1;
}
// ---- Geschosse: was fliegt, was trägt es, geht es hindurch?
const WURFEL = { feuer: 1, eis: 2, orb: 4, gift: 32 };
function stilGeschoss(t, ex) {
  if (!ex || !ex.g) return t; ex.sx = me.x; ex.sz = me.z; ex.el = WURFEL[t] || 0; if (BASE[ex.g.b].s !== 'fern') return t;
  if (hatW('wechsel')) { if (wTm !== G.t) { wTm = G.t; wIx = (wIx + 1) % 3; } ex.el |= [1, 2, 4][wIx]; ex.f *= .93; if (t === 'stern') t = ['feuer', 'eis', 'orb'][wIx]; }
  if (hatW('stand') && stehT > .75) ex.steh = ex.durch = 1; if (t === 'pfeil' && me.aim > 0 && tkStufe('bogen')) { const u = me.aim - .7 / tempo(); if (u > -.05 && u < .24) ex.punkt = ex.durch = 1; } return t;
}
function stilDurch(p, m) { if (!p.durch) return false; p.zu = m.id; p.f *= .7; p.nd = (p.nd || 0) + 1; return p.nd < 5; }
const _spur = { 1: ['#ff8a3a', '#ffd166'], 2: ['#a5ecff', '#fff'], 4: ['#fff1a8', '#8fb8ff'], 32: ['#9fe04a'] };
function sichelwind(g) { // fliegt als Reihe von Schritten nach vorn, damit man sieht, wie sie ankommt
  const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw), x0 = me.x, y0 = me.y, z0 = me.z, zu = new Set(), wk = G.wk; Klang.play('wusch', 3); Net.send({ k: 'sfx', a: 'sichel', x: G2(x0), y: G2(y0), z: G2(z0), r: G2(me.yaw) }); sichelFx(x0, y0, z0, me.yaw);
  for (let i = 1; i < 6; i++) setTimeout(() => { if (G.state !== 'spiel' || G.wk !== wk) return; const a = 1 + i * 1.7; for (const m of [...G.mobs.values()]) { const dx = m.x - x0, dz = m.z - z0, v = dx * fx + dz * fz, q = Math.abs(dx * fz - dz * fx); if (zu.has(m.id) || !MOB[m.type].foe || m.st === 6 || v < 1.5 || v > a + 1 || q > 1.7 + m.r || Math.abs(m.y - y0) > 2.6 || !freieBahn(x0, y0 + 1, z0, m.x, m.y + m.h * .6, m.z)) continue; zu.add(m.id); treffer(m, g, fx, fz, .75, .7, false); } }, i * 45);
}
function sichelFx(x, y, z, r) { const fx = Math.sin(r), fz = Math.cos(r); for (let i = 1; i < 11; i++) for (let s = -2; s <= 2; s++) burst(x + fx * (i * .95 - Math.abs(s) * .35) + fz * s * .55, y + .95, z + fz * (i * .95 - Math.abs(s) * .35) - fx * s * .55, 1, ['#8ff5ec', '#fff'], .7, 1.2, .2, 0); }
Net.on('sfx', m => { if (G.state !== 'spiel') return; const x = +m.x, y = +m.y, z = +m.z; if (m.a === 'sichel') sichelFx(x, y, z, +m.r); else if (m.a === 'echo') echoFx(x, y, z); else if (m.a === 'sud') sudFx(x, y, z, String(m.i)); else if (m.a === 'fels') felsFx(x, y, z); else if (m.a === 'parade') paradeFx(x, y, z); });
// ---- Treffer sicher auf Umkreis, mit allem was die Waffe kann
function stilKreis(x, y, z, r, g, f, kb, bits = 0, q = 0, w = 0) { elPlus = bits; elPlusQ = q; try { for (const m of [...G.mobs.values()]) { const dx = m.x - x, dz = m.z - z, L = Math.hypot(dx, dz) || 1; if (!MOB[m.type].foe || m.st === 6 || L > r + m.r || Math.abs(m.y - y) > 3.2 || !freieBahn(x, y + 1, z, m.x, m.y + m.h * .6, m.z)) continue; if (w) { const s = schaden(g, m, f); s.w = 2; stilTreffer(m, g, s, f); hitMob(m, s, dx / L * kb, dz / L * kb); } else treffer(m, g, dx / L, dz / L, f, kb, false); } } finally { elPlus = 0; elPlusQ = 0; } }
// ---- Spezialangriff: Nachhall, Quellstein, Überladen
function stilSpezial(g) {
  if (g.b === 'stab') me.stUe = tkStufe('stab') > 1 && me.en + spezKost() >= 94 ? G.t + 1.7 : 0; const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
  if (hatW('echo')) { let v = { schwert: 0, hammer: 3, speer: 4, dolch: 1, sense: 0 }[g.b], x = me.x, y = me.y, z = me.z; if (v === undefined) { v = clamp(rayTerrain(aimO, aimD, 24), 3, 24); let q = null, bd = 9; for (const m of G.mobs.values()) { const L = Math.hypot(m.x - me.x, m.z - me.z), dx = (m.x - me.x) / L, dz = (m.z - me.z) / L; if (MOB[m.type].foe && L < 24 && dx * fx + dz * fz > .93 && L < bd + 15) { bd = L - 15; q = m; } } if (q) { x = q.x; y = q.y; z = q.z; v = 0; } } x += fx * v; z += fz * v; const wk = G.wk; setTimeout(() => { if (G.state !== 'spiel' || G.wk !== wk) return; echoFx(x, y, z); Net.send({ k: 'sfx', a: 'echo', x: G2(x), y: G2(y), z: G2(z) }); stilKreis(x, y, z, 3.9, g, .95, 1, 0, 0, 1); G.echoZ = (G.echoZ || 0) + 1; }, 950); }
  if (hatW('quell') && G.t >= quT) { quT = G.t + 8; feld({ t: 'quell', x: me.x, y: me.y, z: me.z, r: 5.5, l: 10, d: itemDmg(g), by: Net.me }); Klang.play('wasser'); }
}
function echoFx(x, y, z) { Klang.play('bumm', dist(me, { x, y, z }) + 5); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; burst(x + Math.cos(a) * 3.2, y + .5, z + Math.sin(a) * 3.2, 1, ['#fff1a8', '#ff9dbd', '#fff'], 1.6, 1.4, 1, 1); } }
// ---- Rolle: Klingentanz, Falle, Rollschuss
function stilRolle() {
  if (hatW('tanz') && G.t - treffT < 1.4) { me.tanz = G.t + 1.3; me.rcd *= .7; } const g = me.eq.waffe || me.eq.fern;
  if (hatW('falle') && G.t >= falT) { falT = G.t + 3.2; const y = _boden(me.x, me.z, me.y); feld({ t: 'falle', x: me.x, y, z: me.z, r: 1, l: 22, d: Math.max(6, g ? itemDmg(g) * 1.1 * (1 + Sx.ang / 100) : 6), by: Net.me }); }
  if (hatW('fliegend') && me.eq.fern && G.t >= fbT) { const L = []; for (const m of G.mobs.values()) if (MOB[m.type].foe && m.st !== 6 && dist(m, me) < 15 && sieht(m, me)) L.push(m); if (!L.length) return; L.sort((a, b) => dist2(a, me) - dist2(b, me)); fbT = G.t + 2.2; const F = me.eq.fern, stern = F.b === 'stab'; for (let i = 0; i < 3; i++) { const m = L[i % L.length], x = m.x - me.x, y = m.y + m.h * .55 - me.y - 1.1, z = m.z - me.z, q = Math.hypot(x, y, z) || 1, v = stern ? 24 : 34, a = i >= L.length ? (i - 1) * .06 : 0; shoot(stern ? wurfVon(F) || 'stern' : 'pfeil', me.x, me.y + 1.1, me.z, (x * Math.cos(a) - z * Math.sin(a)) / q * v, y / q * v + (stern ? 0 : q / v * 2.5), (x * Math.sin(a) + z * Math.cos(a)) / q * v, 'me', 0, true, { g: F, f: .5 }); } Klang.play(stern ? 'stern' : 'bogen'); }
}
// ---- Getroffen werden: Parade, Steinhaut, Leuchtturm. Gibt zurück, was übrig bleibt
function paradeFx(x, y, z) { Klang.play('stein', dist(me, { x, y, z })); Klang.play('perfekt', dist(me, { x, y, z })); burst(x, y + 1.1, z, 24, ['#fff', '#ffd166', '#8ff5ec'], 6, 1.1, .6, 2); }
function felsFx(x, y, z) { Klang.play('stein', dist(me, { x, y, z })); Klang.play('bumm', dist(me, { x, y, z }) + 4); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; burst(x + Math.cos(a), y + 1, z + Math.sin(a), 1, ['#a9a6b4', '#c9c6d4', '#8f8ca0'], 6, 2, 1.4, 8); } }
function stilHurt(d, kx, kz, el, dot) {
  if (dot) return d; aderN = 0; const K = Math.hypot(kx, kz), g = me.eq.waffe || me.eq.fern, vorn = K < .2 || (kx * Math.sin(me.yaw) + kz * Math.cos(me.yaw)) / K < .35;
  if (hatW('parade') && slotName() === 'waffe' && G.t - me.swF < .27 && vorn) { me.swF = -9; me.inv2 = .55; me.perf = Math.max(me.perf || 0, 2); me.en = Math.min(100, me.en + 15); G.zeit = Math.max(G.zeit || 0, .18); paradeFx(me.x + Math.sin(me.yaw) * .6, me.y, me.z + Math.cos(me.yaw) * .6); Net.send({ k: 'sfx', a: 'parade', x: G2(me.x), y: G2(me.y), z: G2(me.z) }); G.paradeZ = (G.paradeZ || 0) + 1; let boss = false, b = null, bd = 5.5; for (const m of G.mobs.values()) if (MOB[m.type].foe && m.st !== 6) { const L = dist2(m, me) - m.r; if (L < bd) { bd = L; b = m; } } if (b) { boss = MOB[b.type].boss; hitMob(b, { d: Math.max(1, Math.round((g ? itemDmg(g) : 4) * .5)), w: 1, t: 1.5, e: EA.mark, q: 5, gift: 0 }, 0, 0); } return boss ? d * .2 : 0; }
  if (me.fels) { me.fels = 0; felsZ = G.t + 7; me.inv2 = .6; felsFx(me.x, me.y, me.z); Net.send({ k: 'sfx', a: 'fels', x: G2(me.x), y: G2(me.y), z: G2(me.z) }); if (g) stilKreis(me.x, me.y, me.z, 3.6, g, .9, 1.8, 0, 0, 1); G.felsN = (G.felsN || 0) + 1; return 0; }
  if (hatW('turm')) { let n = 0; for (const m of G.mobs.values()) if (MOB[m.type].foe && dist2(m, me) < 8) n += MOB[m.type].boss ? 3 : 1; me.en = Math.min(100, me.en + 7); d *= 1 - Math.min(.36, .08 + .07 * n); } return d;
}
const turmZug = p => (p.me ? hatW('turm') : partnerHat(G.heroes.get(p.id), 'turm')) ? 9 : 0;
// ---- Zuspiel (beim Rechner): zwei verschiedene Hände kurz nacheinander
function zuspielen(m, s, by) { const k = by + s.q; if (m.zsK && m.zsK !== k && G.t - m.zsT < 2.4 && !(G.zspT > G.t) && (werHat(by, 'zuspiel') || werHat(m.zsB, 'zuspiel'))) { G.zspT = G.t + .55; G.zspZ = (G.zspZ || 0) + 1; heilBeide(.022); Net.send({ k: 'zspl' }); } m.zsK = k; m.zsB = by; m.zsT = G.t; }
function heilBeide(p) { if (me.down || me.dead) return; me.hp = Math.min(Sx.max, me.hp + Sx.max * p); heartsAt(me.x, me.y + 1.6, me.z, 1); } Net.on('zspl', () => heilBeide(.022));
// ---- Wer hat wen besiegt? Für Letzter Akt, Schnitterkreis und Glutherz, auch beim Gast
function stilTot(m, by) { const d = MOB[m.type]; if (!d.foe) return; if (by === Net.me) meinSieg(m.x, m.y, m.z); else if (by) Net.send({ k: 'meins', to: by, x: G2(m.x), y: G2(m.y), z: G2(m.z) }); }
Net.on('meins', m => { if (G.state === 'spiel') meinSieg(+m.x, +m.y, +m.z); });
function meinSieg(x, y, z) { serieDazu(); trSieg(x, y, z); if (hatW('schluss')) { me.en = Math.min(100, me.en + 22); me.spcd = 0; } schT = G.t + 3.5; if (legs.has('glutherz')) { const q = me.eq.waffe; boom(x, y + .5, z, 3.2, Math.round((q ? itemDmg(q) : 10) * .8), 0, 0); } }
// ---- Treuer Freund: jeder Begleiter auf seine Art
const PETEL = { fuchs: EA.feuer, drache: EA.feuer, pinguin: EA.frost, wolfi: EA.frost, eule: EA.blitz, irrli: EA.blitz, igel: EA.gift, skelli: EA.gift, glibber: EA.nass, sternchen: EA.mark, katze: EA.mark, hase: 0 };
function stilFreund() { const m = G.mobs.get(zielM), k = PET[me.pet] ? me.pet : null; frT = G.t + 1.25; if (!m || !MOB[m.type].foe || m.st === 6 || m.hp <= 0 || G.t - treffT > 6 || dist(m, me) > 14 || !sieht(m, me)) return; const g = me.eq.waffe || me.eq.fern, e = k ? PETEL[k] || 0 : 0, d = Math.max(1, Math.round((g ? itemDmg(g) : 4) * (k ? .4 + petLvl(k) * .012 : .3) * (1 + Sx.ang / 200))), a = Math.atan2(m.x - me.x, m.z - me.z); if (me.pp && k) { me.pp.x = m.x - Math.sin(a) * (m.r + .3); me.pp.z = m.z - Math.cos(a) * (m.r + .3); me.pp.y = m.y; } burst(m.x, m.y + m.h * .6, m.z, 7, k ? ['#fff', '#ffd166'] : ['#ffb3c4', '#fff'], 3, .8); hitMob(m, { d, e: e & ~EA.gift, q: 3, w: 0, gift: e & EA.gift ? d * 1.5 : 0 }, 0, 0); G.freundZ = (G.freundZ || 0) + 1; }
// ---- Alchemist
const SUDEL = { t_glut: [1, '#ff7a2a'], t_wut: [1, '#e0484f'], t_kraft: [1, '#ff9a5a'], t_frost: [2, '#8fd4ff'], t_fels: [2, '#a9c6e0'], t_magie: [4, '#c9a8ff'], t_schatten: [4, '#8f7bff'], t_held: [4, '#ffd166'], t_dorn: [32, '#8fd03a'], t_jagd: [32, '#9fe04a'] };
function sudFx(x, y, z, i) { const c = (SUDEL[i] || [8, '#8fe0ff'])[1]; Klang.play('zisch', dist(me, { x, y, z })); for (let j = 0; j < 40; j++) { const a = j / 40 * TAU, r = 1.2 + j % 3 * 1.6; burst(x + Math.cos(a) * r, y + .5, z + Math.sin(a) * r, 1, [c, '#fff'], 2, 1.6, 1.4, 2); } }
function stilTrank(k) { if (!hatW('sud')) return 20; sudFx(me.x, me.y, me.z, k); Net.send({ k: 'sfx', a: 'sud', i: k, x: G2(me.x), y: G2(me.y), z: G2(me.z) }); Net.send({ k: 'sudz', i: k, x: G2(me.x), z: G2(me.z) }); const g = me.eq.waffe || me.eq.fern; if (g) stilKreis(me.x, me.y, me.z, 5, g, 1.2, .8, (SUDEL[k] || [8])[0], 4); G.sudZ = (G.sudZ || 0) + 1; return 10; }
Net.on('sudz', m => { if (ITEMS[m.i] && ITEMS[m.i].k === 'trank' && Math.hypot(+m.x - me.x, +m.z - me.z) < 18 && !me.down && !me.dead) { schmaus(m.i); heartsAt(me.x, me.y + 1.7, me.z, 3); } });

// ===============================================================
// Ablauf pro Bild
// ===============================================================
function stepStile(dt) {
  if (G.state !== 'spiel') return; klick(); klAlt = !!mouse.l; if (me.perf > perfAlt + .5) perfT = G.t; perfAlt = me.perf || 0;
  if (G.neuTal || me.wahl !== wkAlt || Gl.tal !== stepStile.t) { const vor = wkAlt && stepStile.t === Gl.tal ? { ...WEGP } : null; G.neuTal = 0; stilNeu(); wkAlt = me.wahl; stepStile.t = Gl.tal; if (vor) for (const z in WEGK) for (let i = 0; i < 2; i++) if (vor[WEGK[z]] < WEGAB[i] && WEGP[WEGK[z]] >= WEGAB[i]) { UI.gross(z, 'Der Weg gabelt sich'); Klang.play('quest'); } }
  const still = me.ground && Math.hypot(me.vx, me.vz) < .5 && !(me.roll > 0) && !me.down && !me.dead; stehT = still ? stehT + dt : 0;
  if (hatW('fels') && !me.fels && G.t > felsZ) { felsT = still ? felsT + dt : Math.max(0, felsT - dt * .5); if (felsT > 1.3) { me.fels = 1; felsT = 0; Klang.play('stein', 6); burst(me.x, me.y + .4, me.z, 14, ['#a9a6b4', '#c9c6d4'], 2, 1.2, 2); } }
  if (hatW('stand') && slotName() === 'fern' && stehT > .75 && stehT - dt <= .75) { Klang.play('plopp', 9); for (let i = 0; i < 10; i++) burst(me.x + Math.cos(i * .628) * .7, me.y + .1, me.z + Math.sin(i * .628) * .7, 1, ['#ffd166', '#fff'], .5, .9, .8, 1); }
  if (me.aim > 0 && tkStufe('bogen') && slotName() === 'fern') { const v = .7 / tempo(); if (me.aim >= v && me.aim - dt < v) { burst(me.x + Math.sin(me.yaw) * .7, me.y + 1.35, me.z + Math.cos(me.yaw) * .7, 6, ['#fff', '#ffd166'], 1.4, .8, .2, 0); Klang.play('plopp', 7); } }
  if (hatW('freund') && G.t > frT) stilFreund(); if (me.dots.length && (me.swim || imRegen(me.x, me.y, me.z))) me.dots = me.dots.filter(o => o.el !== 'feuer'); // Wasser löscht auch einen selbst
  for (const p of G.proj) if (p.own === 'me' && p.el && p.t === 'pfeil' && Math.random() < .6) burst(p.x, p.y, p.z, 1, _spur[p.el & -p.el] || _spur[1], .4, .8, 0, 0);
  if ((mzT += dt) > 4) { mzT = 0; for (const b in tkMz) if (tkMz[b]) { gl('meist.' + b, tkMz[b], 1); tkMz[b] = 0; } const S = {}; for (const b in TKN) S[b] = tkStufe(b); if (stufAlt) for (const b in S) if (S[b] > stufAlt[b]) { UI.toast(`${BASE[b].n}: Ihr spürt, dass da noch mehr geht`); Klang.play('quest'); burst(me.x, me.y + 1.2, me.z, 24, ['#ffd166', '#fff', '#8ff5ec'], 3.5, 1.2, 2, 3); } stufAlt = S; }
  if (Net.isHost()) elQTakt(dt); elFelder(dt);
}
function stilBild(t) { // Steinplatten um den, der sie trägt
  const um = (x, y, z) => { for (let i = 0; i < 4; i++) { const a = t * 1.1 + i * PI / 2; elPut(elI.platte, x + Math.cos(a) * .78, y + .95 + Math.sin(t * 2 + i) * .08, z + Math.sin(a) * .78, 1, 1, 1, -a + PI / 2); } }; if (me.fels && !me.dead) um(me.x, me.y, me.z); for (const h of G.heroes.values()) if (partnerHat(h, 'fels!')) um(h.x, h.y, h.z);
}
function stileWeg() { elWeg(); me.tanz = 0; me.fels = 0; me.stUe = 0; zielM = aderM = dreiM = 0; falT = quT = fbT = frT = felsZ = G.t; schT = treffT = perfT = swT = swE = klT = -9; }

// ===============================================================
// Menü: vier Wege, rechts gabeln sie sich. Zweite Seite: Waffen und was man über Elemente weiß
// ===============================================================
Object.assign(UI, {
  t_tal() {
    stilNeu(); const info = el('div', 'fuss tinfo'), zeig = (n, d, r, ic) => { const t = el('div'); t.append(el('h3', '', n), el('p', '', d)); if (r) t.append(el('b', '', r)); info.replaceChildren(...(ic ? [this.img(ic)] : []), t); }, s = this.talS || 'wege', o = el('div', 'punkte'), um = el('div', 'filter'); this.tz = zeig;
    for (const [k, n] of [['wege', 'Wege'], ['waffen', 'Waffen']]) { const b = el('button', k === s ? 'an' : '', n); b.onclick = () => { this.talS = k; this.th = ''; this.lt = ''; this.buch(); }; um.append(b); } o.append(el('b', '', Math.max(0, me.pkt)), el('span', '', me.pkt === 1 ? 'freier Punkt' : 'freie Punkte'));
    const P = el('span', 'plaetze'); P.setAttribute('aria-label', `${wahlSet.size} von ${WAHLMAX} Wegen`); for (let i = 0; i < WAHLMAX; i++) P.append(el('i', i < wahlSet.size ? 'an' : '')); o.append(P, um);
    if (s === 'waffen') return [o, this.waffenSeite(zeig), info];
    const k = 100 + me.lvl * 25, sum = Object.values(me.tal).reduce((a, b) => a + b, 0); if (sum) { const b = el('button', 'preisk'); b.append(el('b', '', 'Neu verteilen'), this.geld(k)); b.disabled = Gl.m < k; b.onclick = () => { if (Gl.m < k) return; gl('m', -k, 1); me.pkt += sum; me.tal = {}; calc(); this.buch(); }; o.append(b); }
    const h = [...G.heroes.values()][0], g = el('div', 'wege rolle'); g.append(...Object.entries(TALENT).map(([z, T]) => {
      const e = el('div', 'weg w' + WEGK[z]), w = el('div', 'kristalle'), kopf = el('h3', '', z); kopf.append(el('small', '', WEGP[WEGK[z]])); e.append(kopf);
      for (const k in T) { const [n, d, m] = T[k], r = me.tal[k] || 0, b = el('button', 'talent' + (r >= m ? ' voll' : r ? ' hat' : '')), p = el('span'); b.setAttribute('aria-label', `${n}: ${d}, ${r} von ${m}`); b.append(this.img(this.TI[k])); p.append(...[...Array(m)].map((_, i) => el('i', i < r ? 'an' : ''))); b.append(p); const mehr = () => { this.th = k; zeig(n, d, `${r} / ${m}`, this.TI[k]); }; b.onmouseenter = b.onfocus = mehr; b.classList.toggle('zu', me.pkt < 1 && !r); b.onclick = () => { if (me.pkt < 1 || (me.tal[k] || 0) >= m) return Klang.play('nein'); me.tal[k] = (me.tal[k] || 0) + 1; me.pkt--; calc(); G.neuTal = 1; Klang.play('craft'); if (G.hero) G.hero.sv = 2.4; this.th = k; this.tneu = k; this.buch(); }; if (this.tneu === k) { b.classList.add('frisch'); this.tneu = ''; } w.append(b); if (this.th === k) mehr(); }
      const zahl = Object.keys(T).length; if (zahl < 8) { w.classList.add('kurz'); w.style.setProperty('--n', zahl); w.style.setProperty('--v', clamp(WEGP[WEGK[z]] / WEGAB[0], 0, 1)); }
      e.append(w); for (const i of [1, 2]) { const q = WEGK[z] + i, auf = wegOffen(q), ab = WEGAB[i - 1], gb = el('div', 'gabel' + (auf ? '' : ' zu')), hatte = me.wahl && me.wahl[q]; if (auf && !hatte && wahlSet.size < WAHLMAX) gb.classList.add('neu'); const st = el('i', 'stiel'); st.style.setProperty('--v', clamp(WEGP[WEGK[z]] / ab, 0, 1)); gb.append(st);
        for (const [k, n, d, ic] of GABEL[q]) { const an = hatW(k), b = el('button', 'ast' + (an ? ' an' : hatte && !an ? ' aus' : '')); b.setAttribute('aria-label', `${n}: ${d}`); b.append(this.img(ic)); if (partnerHat(h, k)) { const c = el('i', 'du', '♥'); c.title = h.pres.n; b.append(c); } const mehr = () => { this.th = k; zeig(n, d, auf ? '' : `${WEGP[WEGK[z]]} / ${ab}`, ic); }; b.onmouseenter = b.onfocus = mehr; b.onclick = () => { waehle(q, k); this.th = k; this.buch(); }; gb.append(b); if (this.th === k) mehr(); } e.append(gb); } return e;
    })); return [o, g, info];
  },
  waffenSeite(zeig) {
    const g = el('div', 'rolle waffw'); g.append(...Object.keys(TKN).map(b => { const n = tkZahl(b) + (tkMz[b] || 0), st = tkStufe(b), e = el('div', 'waffz' + (n ? '' : ' unb')), t = el('div'), bestes = Math.max(b === 'stab' ? 3 : 1, Gl.wst || 1); const f = el('div', 'fort2'), i = el('i'), ziel = TKAB[Math.min(st, 1)]; i.style.width = Math.min(1, n / ziel) * 100 + '%'; f.append(i); t.append(el('b', '', BASE[b].n), f); e.append(this.img(`${b}:${Math.min(9, bestes)}`), t);
      TKN[b].forEach(([nm, d], j) => { const auf = st > j, kennt = Gl.tkn && Gl.tkn[b + j], q = el('button', 'technik' + (kennt ? ' an' : auf ? ' auf' : '')); q.textContent = auf ? nm : '???'; const mehr = () => { this.th = b + j; zeig(auf ? nm : '???', kennt ? d : '', auf ? '' : `${Math.min(n, TKAB[j])} / ${TKAB[j]}`, `${b}:${Math.min(9, bestes)}`); }; q.onmouseenter = q.onfocus = mehr; q.onclick = mehr; if (this.th === b + j) mehr(); e.append(q); }); return e; }));
    const r = el('div', 'elreihe'); for (const k in RKN) { const h = Gl.rk && Gl.rk[k], e = el('button', h ? 'an' : ''); e.append(this.img('rk_' + k)); const mehr = () => zeig(h ? RKN[k][0] : '???', h ? RKTEXT[k] : '', '', 'rk_' + k); e.setAttribute('aria-label', h ? RKN[k][0] : 'Unbekannt'); e.onmouseenter = e.onfocus = mehr; r.append(e); } g.append(r); return g;
  }
});
const RKTEXT = { splitter: 'Vereistes, wuchtig getroffen, fliegt den anderen um die Ohren', puff: 'Gift und Feuer vertragen sich nicht', funke: 'Blitze springen von Nassem zu Nassem', frier: 'Was nass ist, friert sofort', dampf: 'Wasser auf Feuer: Darin sieht niemand etwas', schmelz: 'Feuer auf Eis macht nass', marke: 'Der eine markiert, der andere trifft' };

'use strict';
// ===============================================================
// Der Traum: vom eigenen Bett aus durch kurze Räume. Nach jedem Raum eine von drei Gaben,
// dann die Wahl der nächsten Tür: weiter und mehr riskieren, oder aufwachen und alles behalten.
// Gl.tr  = laufender Traum { k: Nummer * 1000, a: Art des Raums, sand, licht, von, kills, g: { name: { gabe: stufe } } }
// Gl.trs = bleibt { sand, best, n, tag: { d, b }, up: { ... }, lohn: { ... } }
// Die Ebene ist k + Raum (Raum 1, 2, 3 ...). Ab zehn Millionen ist es der Traum des Tages, für alle gleich.
// ===============================================================
const trDrin = () => G.isl === 5 && G.floor >= 1000, trTag = f => f >= 1e7, trRaum = () => G.floor % 1000, ebene = () => trDrin() ? trRaum() : G.floor;
const trS = k => (Gl.trs || {})[k] || 0, trUp = k => ((Gl.trs || {}).up || {})[k] | 0, trHeute = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const trName = () => 'n' + String(me.name || '').replace(/[^\wäöüÄÖÜß]/g, '_').slice(0, 20);
const solo = () => !G.heroes.size && allein(); // niemand sonst im Spiel

// ---- Räume
const TRART = {
  gabe: ['Ein stiller Raum', 'Am Ende wartet eine Gabe', 'tr_mond', 1], schmuck: ['Ein Raum voller Truhen', 'Zwei gute Stücke statt einer Gabe', 'b_truhe', 1], sand: ['Ein goldener Raum', 'Viel Traumsand statt einer Gabe', 'tsand', 0],
  rast: ['Eine Kissenburg', 'Wenig los, und danach tut nichts mehr weh', 'b_bett', 0], alb: ['Ein dunkler Raum', 'Alles darin ist stärker. Dafür zwei Gaben', 'mond', 2], waechter: ['Eine große Tür', 'Dahinter atmet etwas', 'b_troph0', 1]
};
const trArt = () => (Gl.tr || {}).a || 'gabe', trLand = () => Gl.ganz ? 4 : inselMax();
const trThema = f => rng((f / 1000 | 0) * 97 + (f % 1000) * 13 + 5)() * (trTag(f) ? 5 : Math.min(5, trLand() + 1)) | 0;
const trSaat = (seed, f) => trTag(f) ? 4711 : seed;
function trTueren() { // die nächsten Türen, für alle gleich
  const n = trRaum() + 1; if (n % 5 === 0) return ['waechter']; const r = rng(G.floor * 7 + 3); r(); const L = ['gabe'], P = [['schmuck', 3], ['sand', 3], ['rast', n > 2 ? 3 : 0], ['alb', n > 1 ? 3 : 0], ['flug', n > 1 && trArt() !== 'flug' ? 2.6 : 0]]; const m = 2 + (trUp('tuer') > 0);
  while (L.length < m) { let q = r() * P.reduce((a, b) => a + b[1], 0); const i = P.findIndex(p => (q -= p[1]) < 0); if (i < 0) break; L.push(P.splice(i, 1)[0][0]); } return L;
}
function trWaechter(n) { const L = ['nb_glibber'], l = trTag(G.floor) ? 4 : trLand(), N = ['nb_pilz', 'nb_mumie', 'nb_wolf', 'nb_frosch', 'nb_golem']; for (let i = 0; i <= l; i++) { if (Gl.herz[i]) L.push('boss' + i); if (i < l || i === 0 && n > 5) L.push(N[i]); } const r = rng((G.floor / 1000 | 0) * 31 + 7); for (let i = L.length; --i > 0;) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L[((n / 5 | 0) - 1) % L.length]; }
function trStaerke() { // Leben, Schaden, Erfahrung der Monster
  const n = trRaum(), a = Gl.alb || 0, I = ISL[trLand()]; let h = Gl.ganz ? 22 : I.hp, d = Gl.ganz ? 4.7 : I.dmg, x = Gl.ganz ? 9 : I.xp; if (a) { h *= 1.7 ** (a - 1) * 1.3; d *= 1.2 ** (a - 1) * 1.05; }
  const a1 = trArt(), b = a1 === 'alb', w = a1 === 'waechter'; return [h * .85 * 1.125 ** (n - 1) * (b ? 1.35 : w ? .85 : 1), d * 1.05 * 1.07 ** (n - 1) * (b ? 1.2 : w ? .6 : 1), x * (.9 + .05 * n)];
}
const trBeute = () => Math.min(stufMax(), trLand() + 2 + (Gl.ganz ? 1 : 0) + (Math.random() < .35 ? 1 : 0));

// ---- Aussehen: andere Farben als die Tiefe, dazu Kissenberge, hängende Monde und schwebende Sterne
const TRFARB = [{ c: ['#8f78c4', '#5a4a94'], g: '#ffb3e0', l: ['#2b1d4a', '#cdb8f0', '#8a5f9e', '#8a3f8c'] }, { c: ['#c48aa8', '#7d5a94'], g: '#ffe08a', l: ['#3a1c3c', '#f0c0cc', '#8a5f8e', '#b06a3c'] }, { c: ['#7aa4d4', '#4d62a8'], g: '#a5f0ff', l: ['#122850', '#b4d8ff', '#6f74c4', '#2c78c0'] }, { c: ['#6fb0a4', '#4f6a9c'], g: '#c9a0ff', l: ['#16304a', '#a8e8d8', '#6a5fae', '#6a3ab8'] }, { c: ['#c47878', '#7a4a80'], g: '#ffb06a', l: ['#3c1630', '#f4b4a8', '#84508e', '#c04a3c'] }].map(q => ({ ...q, l: q.l.map(C) }));
const trFarbe = (T, f) => f >= 1000 ? { ...T, ...TRFARB[W.thema] } : T;
function trDeko() { // nach dem Bauen der Welt
  if (!trDrin()) return; const r = rng(G.floor * 17 + 9), F = TRFARB[W.thema], hell = [], g = [], put = (L, geo, c, m) => L.push([geo, c, m]), KF = ['#fff1f6', '#ffc6dc', '#c9b8ff', '#a9ddff', '#ffe3a8', F.c[0]]; W.trst = [];
  const kissen = (x, y, z, s, a) => { const k = new THREE.SphereGeometry(1, 10, 6), P = k.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Z = P.getZ(i), q = Math.max(Math.abs(X), Math.abs(Z)), L = Math.hypot(X, Z) || 1, e = q ? L / q : 1; P.setXYZ(i, X * (1 + (e - 1) * .9) * .92, P.getY(i) * .42, Z * (1 + (e - 1) * .9) * .92); } k.computeVertexNormals(); put(g, k, KF[r() * KF.length | 0], at(x, y, z, (r() - .5) * .3, a, (r() - .5) * .3, s, s, s)); };
  for (const q of W.rooms) { const n = q.k === 'ende' ? 7 : 4; for (let i = 0; i < n; i++) { const a = i / n * TAU + r(), x = q.x + Math.cos(a) * q.r * .9, z = q.z + Math.sin(a) * q.r * .9, y = terrainBelow(x, z, q.y + 3, 7); if (y < 1 || y > q.y + 1.6) continue; const s = .6 + r() * .6; kissen(x, y + .22 * s, z, s, r() * 3); if (r() < .6) kissen(x + (r() - .5) * .5, y + .85 * s, z + (r() - .5) * .5, s * .85, r() * 3); }
    for (let i = 0; i < n + 1; i++) { const a = r() * TAU, k = q.r * (.2 + r() * .6), x = q.x + Math.cos(a) * k, z = q.z + Math.sin(a) * k, y = q.y + 2.6 + r() * 1.7; if (D(x, y + .4, z) > -.3) continue; const mond = r() < .25; put(hell, mond ? new THREE.TorusGeometry(.34, .13, 6, 14, 4.1) : okta(.14 + r() * .12), mond ? '#fff1c0' : F.g, at(x, y, z, 0, r() * 3, 1.15)); put(g, cyl(.008, .008, 6, 3), '#d9ccff', at(x, y + 3.2, z)); W.trst.push([x, y, z, mond ? 2.6 : 1.5]); } }
  if (g.length) { const m = new THREE.Mesh(merge(g), stiffMat); W.group.add(m); } if (hell.length) { const m = new THREE.Mesh(merge(hell), new THREE.MeshBasicMaterial({ vertexColors: true })); W.group.add(m); }
}
function trLichter() { if (!trDrin() || !W.trst) return; const c = TRFARB[W.thema].g; for (const [x, y, z, r] of W.trst) if (Math.hypot(x - me.x, z - me.z) < 34) leuchte(x, y, z, r > 2 ? '#fff1c0' : c, r, .5 + Math.sin(G.t * 1.7 + x) * .12); }

// ---- Gaben: [Name, Text je Stufe, Bild, Art, höchste Stufe, { b: Werte je Stufe | leg | stil | kann }]
const _tp = (t, L) => l => t.replace('#', String(L[l - 1]).replace('.', ',')), TRG = {
  wucht: ['Schwere Träume', _tp('# % mehr Angriff', [15, 30, 45]), 'acc_feuerf', 3, { b: { ang: 15 } }], klar: ['Klarer Blick', _tp('# % öfter kritisch', [9, 18, 27]), 'acc_auge', 3, { b: { krit: 9 } }], tief: ['Tiefer Schnitt', _tp('Kritische Treffer treffen # % härter', [35, 70, 105]), 'acc_henker', 3, { b: { kritd: 35 } }], eile: ['Hast', _tp('# % schneller zuschlagen', [12, 24, 36]), 'acc_blitz', 3, { b: { tempo: 12 } }],
  glut: ['Glut im Kissen', _tp('# % Feuerschaden obendrauf', [22, 44, 66]), 'glut', 3, { b: { feuer: 22 } }], gift: ['Nachtschatten', _tp('# % Giftschaden obendrauf', [22, 44, 66]), 'gift', 3, { b: { gift: 22 } }], reif: ['Kalte Füße', _tp('Treffer machen # % langsamer', [20, 40, 60]), 'eiskern', 3, { b: { frost: 20 } }], falter: ['Nachtfalter', _tp('# % vom Schaden heilt dich', [1, 2, 3]), 'acc_fluegelchen', 3, { b: { raub: 1 } }],
  decke: ['Dicke Decke', _tp('# % mehr Leben und Rüstung', [16, 32, 48]), 'wolle', 3, { b: { lebenp: 16, ruestp: 16 } }], barfuss: ['Barfuß', l => `${7 * l} % schneller, und die Rolle lädt früher`, 'acc_wind', 3, { b: { lauf: 7, rolle: 18 } }], atem: ['Langer Atem', _tp('Besondere Angriffe kosten # % weniger', [18, 36, 54]), 'acc_wolke', 3, { b: { spez: 18, ereg: 30 } }],
  erst: ['Der erste Schlag', _tp('Wer noch unverletzt ist, nimmt # % mehr Schaden', [80, 130, 190]), 'tr_erst', 3, {}], voll: ['Federleicht', _tp('Solange dir nichts fehlt: # % mehr Schaden', [22, 36, 52]), 'feder', 3, {}], zorn: ['Letzte Kraft', _tp('Unter 40 % Leben: # % mehr Schaden', [40, 65, 95]), 'tr_zorn', 3, {}], wandler: ['Schlafwandler', _tp('Jeder Sieg ohne Kratzer: # % mehr Schaden, bis zu zehnmal', [4, 6, 8]), 'tr_wandler', 3, {}],
  licht: ['Seelenlicht', _tp('Jeder Sieg heilt # % Leben', [1.2, 2, 2.8]), 'linse', 3, {}], blase: ['Seifenblase', _tp('Fängt alle # Sekunden einen Treffer ab', [18, 13, 9]), 'tr_blase', 3, {}], spiegel: ['Spiegelbild', _tp('Nach perfektem Ausweichen trifft der nächste Schlag #-fach', [2.5, 3.3, 4.2]), 'acc_sonnenst', 3, {}], spur: ['Glutspur', _tp('Jede Rolle hinterlässt Feuer, Stärke #', [1, 2, 3]), 'tr_spur', 3, {}], sand: ['Sandmännchen', _tp('# % mehr Traumsand', [35, 70, 110]), 'tsand', 3, {}],
  sprung: ['Wolkentritt', () => 'Noch ein Sprung in der Luft', 'acc_wolke', 1, { kann: 'sprung' }], lang: ['Watte', () => 'Nach einem Treffer länger unverwundbar', 'wolle', 1, { kann: 'lang' }]
};
for (const [k, ic] of [['kette', 'rk_funke'], ['glutherz', 'glut'], ['winter', 'rk_frier'], ['doppel', 'bogen:5'], ['sturm', 'acc_wolke'], ['dornen', 'acc_dorn'], ['phoenix', 'feder'], ['riese', 'b_troph0'], ['nomade', 'acc_wind'], ['welle', 'muschel'], ['bluete', 'acc_herzkr'], ['sternf', 'funken']]) TRG[k] = [LEG[k][0], () => LEG[k][1], ic, 1, { leg: k }];
for (const g in GABEL) for (const [k, n, t, ic] of GABEL[g]) if (k !== 'zuspiel' && k !== 'sud') TRG['s_' + k] = [n, () => t, ic, 1, { stil: k }];
// Zwei Gaben, die zusammen mehr sind. Sie tauchen erst auf, wenn beide da sind
const TRDOPPEL = {
  gewitter: ['Gewitter', 'Perfektes Ausweichen entlädt sich: ein Blitz auf alle in der Nähe', 'rk_funke', ['kette', 'sternf']], herd: ['Flächenbrand', 'Wer fällt, hinterlässt Feuer', 'tr_spur', ['spur', 'glutherz']], splitter: ['Splitterfrost', 'Gefrorene und Verlangsamte nehmen 60 % mehr Schaden', 'rk_splitter', ['winter', 'erst']], frost: ['Eisblume', 'Platzt die Blase, friert alles um dich ein', 'rk_frier', ['blase', 'reif']],
  kalt: ['Kaltblütig', 'Acht Siege ohne Kratzer: Ab da ist jeder Treffer kritisch', 'acc_auge', ['wandler', 'klar']], ueber: ['Überfluss', 'Heilung über das volle Leben hinaus macht dich 6 Sekunden lang 40 % stärker', 'acc_herzkr', ['licht', 'falter']], sturmsand: ['Sandsturm', 'Je 40 getragenen Traumsand 3 % mehr Schaden, höchstens 60 %', 'tsand', ['sand', 'wucht']], tanzd: ['Mondtanz', 'Jeder fünfte Treffer ohne Pause lässt Sterne regnen', 'tr_mond', ['eile', 'barfuss']]
};
for (const k in TRDOPPEL) { const [n, t, ic, br] = TRDOPPEL[k]; TRG[k] = [n, () => t, ic, 1, { doppel: br }]; }
const trHat = k => me.tr ? me.tr[k] | 0 : 0;

Object.assign(SYMBOL, {
  tsand: () => [[cone(.3, .36, 7), '#ffe08a', at(0, .2, 0, PI)], [cone(.3, .36, 7), '#ffd166', at(0, -.2, 0)], [cyl(.36, .36, .08, 8), '#8f6fd0', at(0, .42, 0)], [cyl(.36, .36, .08, 8), '#8f6fd0', at(0, -.42, 0)]], tr_mond: () => [[new THREE.TorusGeometry(.3, .12, 6, 14, 4.1), '#fff1c0', at(0, 0, 0, 0, 0, 1.15)], [okta(.1), '#ffb3e0', at(.2, .12, .1)], [okta(.07), '#8ff5ec', at(.04, -.1, .1)]],
  tr_erst: () => [[cone(.12, .8, 4), '#fff', at(0, .06, 0, 0, 0, -.7)], [okta(.16), '#ffd166', at(.3, .32, .1)]], tr_zorn: () => [[heartGeo(.4), '#ff5d78', at(0, 0, 0)], [box(.07, .7, .3), '#2a1636', at(0, 0, .02, 0, 0, .5)], [okta(.1), '#ffb347', at(.34, .3, .1)]], tr_wandler: () => [[ball(.18), '#ffd9b8', at(0, .26, 0)], [cone(.2, .42, 7), '#8f7bff', at(.06, .5, 0, 0, 0, -.35)], [cone(.28, .6, 7), '#d9ccff', at(0, -.18, 0)], [ball(.06), '#fff', at(.22, .68, 0)]],
  tr_blase: () => [[ico(.4, 2), '#a9ecff', at(0, 0, 0)], [ico(.1, 1), '#fff', at(-.16, .18, .32)], [ico(.14, 1), '#ffc6ee', at(.36, -.28, .1)]], tr_spur: () => [0, 1, 2].map(i => [cone(.14 + i * .05, .34 + i * .14, 5), ['#ffe08a', '#ff9a3c', '#ff5d3a'][i], at(-.3 + i * .3, -.1 + i * .06, 0)])
});
ITEMS.tsand = { n: 'Traumsand', v: 0 };
// ---- Was man nur im Traum findet
ACC.traumf = ['Traumfänger', 'amulett', '#c9b3ff', '#ffe08a', { glueck: 12, krit: 5, xp: 8 }, [], 'traum:10']; SYMBOL.acc_traumf = () => ACCFORM.amulett('#c9b3ff', '#ffe08a'); ACC.sandmann = ['Beutel vom Sandmann', 'glas', '#ffd166', '#fff6d0', { ang: 10, leben: 60, regen: 30 }, ['sterne'], 'traum:20']; SYMBOL.acc_sandmann = () => ACCFORM.glas('#ffd166', '#fff6d0');
FUND['traum:10'] = [['acc', 'traumf']]; FUND['traum:20'] = [['acc', 'sandmann']];
HUT.mondh = 'Halbmond'; HUTGEO.mondh = () => [[cyl(.02, .02, .2, 5), '#cfc4ff', at(0, .48, 0)], [new THREE.TorusGeometry(.2, .07, 6, 14, 4.1), '#fff1c0', at(0, .74, 0, 0, 0, 1.15)], [okta(.07), '#ffb3e0', at(.12, .8, .04)]]; HUT.wolkeh = 'Wolkenhut'; HUTGEO.wolkeh = () => [[ball(.24, 9, 7), '#f4f7ff', at(0, .52, 0, 0, 0, 0, 1.2, .8, 1)], [ball(.17, 8, 6), '#e3eaff', at(.22, .48, 0)], [ball(.18, 8, 6), '#fff', at(-.2, .5, .04)], [okta(.07), '#ffd166', at(.06, .78, .06)]];
PET.schaf = ['Traumschaf', { regen: 2, leben: 4 }]; PETGEO.schaf = () => [[ball(.2, 9, 7), '#e6dcff', at(0, .3, 0, 0, 0, 0, 1, .9, 1.25)], [ball(.11, 8, 6), '#fff', at(.1, .42, .02)], [ball(.11, 8, 6), '#f4eeff', at(-.1, .4, -.1)], [ball(.11, 8, 6), '#6d5aa8', at(0, .38, .25)], ...eye(-.045, .4, .35, .026, '#1c1430', '#fff'), ...eye(.045, .4, .35, .026, '#1c1430', '#fff'), ...[-1, 1].flatMap(x => [-1, 1].map(z => [cyl(.03, .03, .16, 5), '#6d5aa8', at(.09 * x, .09, .12 * z)])), [okta(.05), '#ffe08a', at(0, .66, 0)]];
const TRLOHN = [[3, { mond: 2, rune: 2 }, 'Zwei Mondsteine'], [5, { hut: 'mondh' }, 'Hut: Halbmond'], [8, { mond: 4, perle: 3 }, 'Ein Beutel Schätze'], [10, 'traum:10', 'Accessoire: Traumfänger'], [13, { leg: 'ring' }, 'Ein legendärer Ring'], [15, { pet: 'schaf' }, 'Begleiter: Traumschaf'], [18, { hut: 'wolkeh' }, 'Hut: Wolkenhut'], [20, 'traum:20', 'Accessoire: Beutel vom Sandmann'], [25, { leg: 'amulett', mond: 10 }, 'Ein legendäres Amulett'], [30, { leg: 'schwert', seele: 5 }, 'Ein legendäres Schwert'], [40, { mond: 30, herzst: 10 }, 'Herzstahl']];

// ---- Was Traumsand für immer verbessert: [Name, Text je Stufe, Bild, Kosten je Stufe]
const TRUP = {
  kraft: ['Sichere Hand', l => `Im Traum ${l * 7} % mehr Angriff`, 'acc_feuerf', [40, 90, 180, 340, 600]], decke: ['Warme Decke', l => `Im Traum ${l * 9} % mehr Leben`, 'wolle', [40, 90, 180, 340, 600]], start: ['Vertrauter Traum', l => `Mit ${l + 1} Gaben einschlafen`, 'tr_mond', [120, 480]], licht: ['Nachtlicht', l => `${l}× weiterträumen, wenn es dunkel wird`, 'b_laterne', [150, 700]],
  neu: ['Umdrehen', l => `${l}× im Traum andere Gaben zeigen lassen`, 'karte', [60, 200, 450]], wahl: ['Weiter Blick', () => 'Vier Gaben zur Wahl statt drei', 'acc_auge', [350]], tuer: ['Dritte Tür', () => 'Immer drei Türen zur Wahl', 'b_tuer', [220]], rast: ['Tiefes Atmen', l => `Jeder geschaffte Raum heilt ${l * 6} %`, 'herz', [70, 190, 420]],
  rang: ['Klarer Traum', l => `Gaben sind ${l * 9} % öfter stark`, 'funken', [100, 260, 560]], fund: ['Goldener Schlaf', l => `${l * 20} % mehr Traumsand`, 'tsand', [80, 180, 360, 700]], wach: ['Wachtraum', l => `Auch am Tag ${l * 2} % mehr Angriff und Leben`, 'b_bett', [160, 320, 640, 1100, 1800]]
};
function trWach(s) { const w = trUp('wach'); if (w) { s.ang += 2 * w; s.lebenp += 2 * w; } } // für calc()

// ---- Gaben tragen: als Wirkung ohne Ende, damit Werte, Kräfte und Stile überall gelten
function trAnlegen() {
  const L = me.buff.filter(b => !b.tr); if (trDrin() && me.tr) { const u = { ang: 7 * trUp('kraft'), lebenp: 9 * trUp('decke') }; L.push({ n: 'Traum', b: u, t: 1e7, m: 1e7, k: 'tr_', tr: 1 }); for (const k in me.tr) { const T = TRG[k], l = me.tr[k]; if (!T || !l) continue; const b = {}; for (const a in T[4].b || {}) b[a] = T[4].b[a] * l; L.push({ n: T[0], b, t: 1e7, m: 1e7, k: 'tr_' + k, tr: 1, leg: T[4].leg, kann: T[4].kann }); } }
  me.buff = L; const h = me.hp / Sx.max; calc(); stilNeu(); if (trDrin() && me.hp > 0) me.hp = Math.max(1, Math.min(Sx.max, h * Sx.max)); trLeiste(); UI.dirty = true;
}
function trStile(set) { if (!trDrin() || !me.tr) return; for (const k in me.tr) { const T = TRG[k]; if (T && T[4].stil && me.tr[k]) set.add(T[4].stil); } } // für stilNeu()
const TRSP = { bl: 0, wa: 0, ueb: -9, sp: 0, tf: 0, tt: -9, pick: 0, rang: 1, nr: 0, neu: 0, wartet: 0 };
function trGeben(k, l) { me.tr = me.tr || {}; me.tr[k] = l; gl(`tr.g.${trName()}.${k}`, l, 2); trAnlegen(); Klang.play('sieg'); heartsAt(me.x, me.y + 1.5, me.z, 4); burst(me.x, me.y + 1, me.z, 34, TRG[k][4].doppel ? ['#ffd166', '#fff1a8', '#fff'] : ['#c9b3ff', '#8ff5ec', '#fff'], 4, 1.4, 2, 1); }
function trAngebot() { // was zur Wahl steht: bei jedem Aufschlagen dasselbe, bis man umdreht
  const r = rng(G.floor * 131 + TRSP.nr * 17 + TRSP.neu * 1009 + (trTag(G.floor) ? 0 : [...trName()].reduce((a, c) => a * 31 + c.charCodeAt(0) & 65535, 7))); r(); const hat = k => trHat(k), n = 3 + (trUp('wahl') > 0), L = [], g = me.eq.fern, P = [];
  for (const k in TRG) { const T = TRG[k], o = T[4]; if (hat(k) >= T[3]) continue; if (o.doppel) { if (o.doppel.every(hat)) P.push([k, 9]); continue; } if (o.stil && (hatW(o.stil) || o.stil === 'freund' && !PET[me.pet] || WAHLVON[o.stil][0] === 'b' && !g)) continue; if (o.leg && (legs.has(o.leg) || o.leg === 'doppel' && !g)) continue; let w = o.leg ? 1.5 : o.stil ? .8 : hat(k) ? 3.4 : 2; for (const d in TRDOPPEL) { const q = TRDOPPEL[d][3]; if (q.includes(k) && !hat(d) && q.some(x => x !== k && hat(x))) w *= 2.6; } P.push([k, w]); }
  while (L.length < n && P.length) { let q = r() * P.reduce((a, b) => a + b[1], 0); const i = Math.max(0, P.findIndex(p => (q -= p[1]) < 0)), k = P.splice(i, 1)[0][0], T = TRG[k]; let l = hat(k) + 1; const c = .1 + .09 * trUp('rang') + .012 * trRaum(); if (TRSP.rang > 1 && l < 2) l++; if (r() < c) l++; L.push([k, Math.min(T[3], l)]); } return L;
}
const trPasst = k => { const L = []; for (const d in TRDOPPEL) { const q = TRDOPPEL[d][3]; if (q.includes(k) && !trHat(d)) for (const x of q) if (x !== k && trHat(x)) L.push(TRG[x][0]); } return L; };
function trWaehlen() { // drei Karten
  if (!trDrin() || !TRSP.pick || UI.panel || me.down || me.dead || G.state !== 'spiel' || UI.rd) return; const A = trAngebot(); if (!A.length) { TRSP.pick = 0; return; }
  UI.auf('gaben'); $('gabt').textContent = TRSP.nr ? 'Eine Gabe' : 'Womit schläfst du ein?'; $('gabk').replaceChildren(...A.map(([k, l]) => { const T = TRG[k], alt = trHat(k), b = el('button', 'gabe' + (T[4].doppel ? ' doppel' : l > 1 || T[4].leg ? ' stark' : '')); b.append(UI.img(T[2]), el('b', '', T[0]), el('p', '', T[1](l))); const p = trPasst(k), f = el('small', '', T[4].doppel ? T[4].doppel.map(x => TRG[x][0]).join(' und ') : p.length ? 'Passt zu ' + p.join(', ') : alt ? `Bisher Stufe ${alt}` : ''); b.append(f); if (T[3] > 1) { const s = el('span', 'pips'); s.append(...[1, 2, 3].map(i => el('i', i <= l ? 'an' : ''))); b.append(s); } b.onclick = () => { TRSP.pick--; TRSP.nr++; if (!TRSP.pick) TRSP.rang = 1; UI.close(); trGeben(k, l); if (TRSP.pick) setTimeout(trWaehlen, 350); }; return b; }));
  const u = trUp('neu') - (TRSP.um || 0), f = $('gabf'); f.replaceChildren(); if (u > 0) { const b = el('button', 'knopf still', `Umdrehen (${u})`); b.onclick = () => { TRSP.um = (TRSP.um || 0) + 1; TRSP.neu++; Klang.play('blatt'); UI.close(); trWaehlen(); }; f.append(b); } Klang.play('blatt');
}

// ---- Wirkungen im Kampf
function trTreffer(m, s) { // rechnet am Schaden, bevor er ankommt
  if (!me.tr || !MOB[m.type].foe) return; let f = 1, l; const voll = m.hp >= m.max * .98; if ((l = trHat('erst')) && voll) f += [.8, 1.3, 1.9][l - 1]; if ((l = trHat('voll')) && me.hp >= Sx.max * .97) f += [.22, .36, .52][l - 1]; if ((l = trHat('zorn')) && me.hp < Sx.max * .4) f += [.4, .65, .95][l - 1]; if (l = trHat('wandler')) f += [.04, .06, .08][l - 1] * Math.min(10, TRSP.wa);
  if (TRSP.sp > G.t && (l = trHat('spiegel'))) { TRSP.sp = 0; f *= [2.5, 3.3, 4.2][l - 1]; burst(m.x, m.y + m.h * .6, m.z, 20, ['#fff', '#8ff5ec'], 6, .9); } if (trHat('splitter') && (m.slow > 0 || m.frost > 0 || m.sproed > 0)) f += .6; if (G.t < TRSP.ueb) f += .4; if (trHat('sturmsand')) f += Math.min(.6, .03 * ((Gl.tr || {}).sand || 0) / 40);
  if (trHat('kalt') && TRSP.wa >= 8 && !s.krit) { s.krit = true; f *= 1.5 + Sx.kritd / 100; } if (trHat('tanzd')) { TRSP.tf = G.t - TRSP.tt < 1.6 ? TRSP.tf + 1 : 1; TRSP.tt = G.t; if (TRSP.tf >= 5) { TRSP.tf = 0; sternregen(3, 1); } } s.d = Math.max(1, Math.round(s.d * f));
}
function trHeil(p) { if (me.down || me.dead) return; const h = me.hp + Sx.max * p; if (h > Sx.max && trHat('ueber')) { if (G.t > TRSP.ueb) burst(me.x, me.y + 1, me.z, 14, ['#ff8fb0', '#ffd166'], 3, 1); TRSP.ueb = G.t + 6; } me.hp = Math.min(Sx.max, h); }
function trSieg(x, y, z) { if (!trDrin() || !me.tr) return; TRSP.wa++; const l = trHat('licht'); if (l) trHeil([.012, .02, .028][l - 1]); if (trHat('herd')) { const g = me.eq.waffe || me.eq.fern; feld({ t: 'feuer', x, y: _boden(x, z, y), z, r: 2, l: 3.5, d: Math.max(3, (g ? itemDmg(g) : 8) * .5), by: Net.me }); } }
function trRolle() { const l = trHat('spur'); if (!l || TRSP.rt > G.t) return; TRSP.rt = G.t + .9; const g = me.eq.waffe || me.eq.fern; feld({ t: 'feuer', x: me.x, y: _boden(me.x, me.z, me.y), z: me.z, r: 1.7 + l * .25, l: 3 + l, d: Math.max(3, (g ? itemDmg(g) : 8) * (.3 + .25 * l) * (1 + Sx.ang / 100)), by: Net.me }); }
function trPerfekt() { if (!me.tr) return; if (trHat('spiegel')) TRSP.sp = G.t + 4; if (trHat('gewitter')) { const g = me.eq.waffe || me.eq.fern; let n = 0; for (const m of [...G.mobs.values()]) if (MOB[m.type].foe && m.st !== 6 && dist(m, me) < 9 && n++ < 8) { blitz(me, m); treffer(m, g, 0, 0, 1.4, 0, false); } } }
function trHurt(d, dot) { // gibt zurück, was übrig bleibt
  if (!me.tr || d <= 0 || dot) return d; const l = trHat('blase'); if (l && TRSP.bl <= G.t) { TRSP.bl = G.t + [18, 13, 9][l - 1]; me.inv2 = .6; Klang.play('plopp'); burst(me.x, me.y + 1, me.z, 26, ['#a9ecff', '#fff', '#ffc6ee'], 4, 1.1, 1, 0); if (trHat('frost')) { Klang.play('blitz'); for (const m of [...G.mobs.values()]) if (MOB[m.type].foe && dist(m, me) < 6) hitMob(m, { d: Math.max(1, Math.round(itemDmg(me.eq.waffe || me.eq.fern || { b: 'schwert', t: 1, r: 0 }) * .6)), frost: 2.5, slow: 3, gift: 0 }, 0, 0); } return 0; } TRSP.wa = 0; return d;
}
// Auffangen, statt zu fallen: das Nachtlicht
function trFang() { if (!trDrin() || !Gl.tr || !((Gl.tr.licht | 0) > 0) || G.heroes.size && [...G.heroes.values()].some(h => !h.pres.d)) return false; gl('tr.licht', -1, 1); me.hp = Sx.max * .6; me.inv2 = 3; G.zeit = .8; UI.gross('Das Nachtlicht flackert', ''); Klang.play('herz'); Klang.play('sieg'); burst(me.x, me.y + 1, me.z, 70, ['#ffe9a8', '#ffd166', '#fff'], 7, 1.8, 4, 1); for (const m of [...G.mobs.values()]) if (MOB[m.type].foe && dist(m, me) < 6) { const L = dist2(m, me) || 1; hitMob(m, { d: 1, w: 2, slow: 2, gift: 0 }, (m.x - me.x) / L * 2, (m.z - me.z) / L * 2); } return true; }

// ---- Sand
function trSandDazu(n) { if (!Gl.tr || Gl.tr.aus || !Net.isHost()) return; let f = 1 + .2 * trUp('fund'); let b = 0; for (const k in Gl.tr.g || {}) b = Math.max(b, Gl.tr.g[k].sand | 0); f += [0, .35, .7, 1.1][b]; const v = n * f, g = Math.floor(v) + (Math.random() < v % 1 ? 1 : 0); if (g) { gl('tr.sand', g, 1); UI.gain('tsand', g); } }
function trBeuteSand(type, e) { const n = trRaum(); trSandDazu((MOB[type].boss ? 18 : e ? 3 : .8) * (1 + n * .07) * (trArt() === 'sand' ? 2 : 1)); gl('tr.kills', 1, 1); } // nur beim Gastgeber

// ---- Ein Raum ist geschafft: läuft bei jedem
function trFrei() {
  const a = trArt(), n = trRaum(), T = TRART[a]; Klang.play('sieg'); UI.gross(a === 'waechter' ? 'Der Wächter träumt weiter' : `Raum ${n} geschafft`, ''); if (W.ende) burst(W.ende.x, W.ende.y + 2, W.ende.z, 50, ['#c9b3ff', '#fff', '#ffd166'], 6, 1.6, 3);
  if (Net.isHost()) { addXp(35 * mult().xp); trSandDazu((4 + n * 1.5) * (a === 'sand' ? 3.5 : a === 'waechter' ? 3 : 1)); } trHeil(.06 * trUp('rast') + (a === 'rast' ? .6 : a === 'waechter' ? .35 : 0)); if (a === 'schmuck') { lootItem(2); lootItem(1); } if (a === 'waechter') lootItem(2);
  TRSP.pick += T[3] && a !== 'schmuck' ? T[3] : 0; if (a === 'waechter') TRSP.rang = 2; TRSP.wartet = G.t + 1.6;
}
function trTor() { // am hinteren Tor
  if (TRSP.pick) return trWaehlen(); const L = trTueren().map(a => ({ ic: TRART[a][2], t: TRART[a][0], s: TRART[a][1], f: () => trWeiter(a) })); L.push({ ic: 'morgen', t: 'Aufwachen', s: `Alles behalten: ${(Gl.tr || {}).sand | 0} Traumsand`, f: () => trSchluss('wach') }); L[L.length - 1].ic = 'b_bett'; UI.wahl(`Raum ${trRaum() + 1}`, L);
}
function trWeiter(a) { if (G.reist) return; if (!allein() && ![...G.heroes.values()].every(h => dist(h, me) < 15)) return UI.nein('partner'); gl('tr.a', a); reise(5, G.floor + 1); }

// ---- Anfang und Ende
const trOffen = () => !!Gl.done.b_bett && (Gl.q | 0) >= QUESTS.findIndex(q => q.id === 'bruno');
function trStart(tag) {
  if (G.reist) return; if (!trDrin() && !allein() && ![...G.heroes.values()].every(h => dist(h, me) < 15)) return UI.nein('partner'); const k = (tag ? trHeute() : trS('n') % 9000 + 1) * 1000; me.tr = null; me.hp = Sx.max; me.down = 0; me.dead = false; UI.ko(null);
  gl('tr', { k, a: 'gabe', sand: 0, licht: trUp('licht'), von: G.isl === 5 ? (Gl.tr || {}).von | 0 : G.isl, kills: 0, g: {}, tag: tag ? 1 : 0 }); gl('trs.n', 1, 1); Klang.play('wusch'); trLos(5, k + 1);
}
function trLos(isl, floor) { Net.flush(); if (Net.isHost()) reiseHost(isl, floor); else Net.send({ k: 'reise', isl, floor }); }
function trAngekommen() { // nach jedem Betreten der Tiefe
  if (!trDrin()) { setTimeout(trZuhause, 80); return false; } UI.closeAll(); TRSP.erg = null; TRSP.zu = 0; const T = Gl.tr || {}, n = trRaum(), g = (T.g || {})[trName()];
  if (n === 1 && !g) { me.tr = {}; Object.assign(TRSP, { pick: 1 + trUp('start'), nr: 0, neu: 0, um: 0, rang: 1, wa: 0, bl: 0, sp: 0, ueb: -9, rt: 0 }); } else { if (!me.tr) { me.tr = { ...(g || {}) }; TRSP.nr = n * 3; if (!g) TRSP.pick = Math.min(4, 1 + n / 3 | 0); } TRSP.rt = TRSP.bl = TRSP.sp = 0; TRSP.ueb = TRSP.tt = -9; }
  trAnlegen(); if (n === 1) me.hp = Sx.max; TRSP.wartet = G.t + 1.2; UI.gross(T.tag ? `Traum des Tages, Raum ${n}` : `Raum ${n}`, TRART[trArt()][0]); return true;
}
// Ende: einer meldet es, der Gastgeber rechnet ab, alle sehen das Ergebnis
function trSchluss(g) { if (Net.isHost()) trAbrechnen(g); else Net.send({ k: 'trs', g }); }
Net.on('trs', m => { if (Net.isHost()) trAbrechnen(m.g === 'wach' ? 'wach' : 'fall'); });
function trAbrechnen(g) {
  const T = Gl.tr; if (!T || T.aus || !trDrin()) return; gl('tr.aus', 1); const r = trRaum() - (G.frei ? 0 : 1), s = T.sand | 0, b = Math.round(s * (g === 'wach' ? 1 : .6)), alt = T.tag ? (trS('tag') || {}).d === trHeute() ? trS('tag').b | 0 : 0 : trS('best'), erst = T.tag && (trS('tag') || {}).d !== trHeute(), ges = b + (erst ? 40 + r * 6 : 0);
  gl('trs.sand', ges, 1); if (T.tag) gl('trs.tag', { d: trHeute(), b: Math.max(alt, r) }); gl('trs.best', r, 2); gl('stat.traum', 1, 1); const L = []; for (const [z, o, t] of TRLOHN) if (r >= z && !(Gl.trs.lohn || {})['l' + z]) { gl('trs.lohn.l' + z, 1); L.push(t); setTimeout(() => { if (typeof o === 'string') gibFund(o); else belohnung(o); }, 600 + L.length * 500); }
  const m = { k: 'tre', g, r, s, b: ges, rek: r > alt ? 1 : 0, alt, tag: T.tag ? 1 : 0, kills: T.kills | 0, L }; Net.send(m); trErgebnis(m); G.saveIn = 1;
}
Net.on('tre', m => trErgebnis(m));
function trErgebnis(m) {
  if (!trDrin()) return; me.down = 0; me.dead = true; for (const w of G.warn) w.aus = 1; UI.ko(null); UI.auf('traumende'); Klang.play(m.rek ? 'sieg' : 'quest'); TRSP.erg = m; TRSP.pick = TRSP.weg = 0;
  $('tet').textContent = m.g === 'wach' ? 'Aufgewacht' : 'Hochgeschreckt'; $('ter').textContent = m.r; $('tes').textContent = m.r === 1 ? 'Raum' : 'Räume'; $('terek').textContent = m.r && m.rek ? m.tag ? 'Bester heute!' : 'Neuer Rekord!' : m.alt ? `${m.tag ? 'Heute' : 'Rekord'}: ${m.alt}` : ''; $('terek').className = m.r && m.rek ? 'rek' : '';
  const z = $('tez'), q = (ic, t) => { const d = el('div'); d.append(UI.img(ic), el('span', '', t)); return d; }; z.replaceChildren(q('tsand', m.g === 'wach' || !m.s ? `+${m.b}` : `+${m.b} von ${m.s}`), q('schwert:3', `${m.kills} besiegt`), ...(m.L || []).map(t => q('b_truhe', t)));
  $('teg').replaceChildren(...Object.keys(me.tr || {}).map(k => { const i = UI.img(TRG[k][2]); i.title = TRG[k][0]; return i; })); trNah();
}
function trNah() { // was als Nächstes winkt
  const best = trS('best'), n = TRLOHN.find(([z]) => z > best), L = [], zeile = (ic, t, a, b) => { const d = el('div', 'nahz'); d.append(UI.img(ic), el('b', '', t), el('span', '', `${kurz(a)} / ${kurz(b)}`)); const s = el('i'), f = el('u'); f.style.width = clamp(a / b, 0, 1) * 100 + '%'; s.append(f); d.append(s); return d; };
  if (n) L.push(zeile('tr_mond', `Raum ${n[0]}: ${n[2]}`, best, n[0])); const u = Object.keys(TRUP).map(k => [k, TRUP[k][3][trUp(k)]]).filter(q => q[1]).sort((a, b) => a[1] - b[1])[0]; if (u) L.push(zeile('tsand', TRUP[u[0]][0], Math.min(trS('sand'), u[1]), u[1])); for (const z of fastDa(1)) L.push(zeile(z.ic, z.t, z.a, z.b)); $('ten').replaceChildren(...L);
}
function trHeim() { const v = (Gl.tr || {}).von | 0; me.hp = Sx.max; trLos(v, 0); }
// Zuhause: wer aus dem Traum kommt, liegt wieder im Bett. Auch wenn mittendrin das Fenster zuging
function trZuhause() {
  if (trDrin() || !Gl.tr || G.state !== 'spiel') return; if (me.tr || TRSP.erg) { me.tr = null; TRSP.erg = null; trAnlegen(); respawn(); me.hp = Sx.max; }
  if (!Net.isHost() || G.reist) return; const T = Gl.tr; if (!T.aus && T.sand) { gl('trs.sand', T.sand, 1); UI.toast(`${T.sand} Traumsand lag noch im Bett`); } gl('tr', null); if (isNight(G.abs % 1)) { G.abs = Math.floor(G.abs) + 1.03; Net.send({ k: 'morgen', a: G.abs }); morning(); }
}

// ---- Das Bett
function trBett(p) { // gibt true zurück, wenn es übernimmt
  if (G.trSchlaf || !trOffen() || me.sleep) return false; const N = isNight(G.abs % 1), d = trS('tag') || {}, heute = d.d === trHeute(), L = [];
  L.push({ ic: 'b_bett', t: N ? 'Schlafen' : 'Kissen aufschütteln', s: gemName(gemuet()), f: () => { G.trSchlaf = 1; try { bettF(p); } finally { G.trSchlaf = 0; } } });
  L.push({ ic: 'tr_mond', t: 'Träumen', s: trS('best') ? `Rekord: ${trS('best')} ${trS('best') === 1 ? 'Raum' : 'Räume'}` : 'Irgendwo unter dem Kissen klimpert etwas', f: () => trStart(0) }); if (trS('best') > 2) L.push({ ic: 'mond', t: 'Traum des Tages', s: heute ? `Heute: ${d.b | 0} ${d.b === 1 ? 'Raum' : 'Räume'}` : 'Jeden Tag ein anderer, für alle gleich', f: () => trStart(1) });
  if (trS('n')) L.push({ ic: 'tsand', t: 'Traumfänger', s: `${kurz(trS('sand'))} Traumsand`, f: () => trFaenger() }); UI.wahl(p && p.t && PIECE[p.t] ? PIECE[p.t].n : 'Bett', L); return true;
}
let trFrisch = ''; function trFaenger(zurueck) {
  UI.auf('faenger'); $('fas').textContent = kurz(trS('sand')); $('fal').replaceChildren(...Object.keys(TRUP).map(k => { const U = TRUP[k], l = trUp(k), c = U[3][l], b = el('button', 'traumup' + (c && trS('sand') >= c ? ' geht' : '') + (trFrisch === k ? ' frisch' : '')); b.append(UI.img(U[2]), el('b', '', U[0]), el('p', '', U[1](Math.min(U[3].length, l + 1)))); const s = el('span', 'pips'); s.append(...U[3].map((_, i) => el('i', i < l ? 'an' : ''))); b.append(s, el('em', '', c ? kurz(c) : 'Fertig')); b.disabled = !c; b.onclick = () => { if (trS('sand') < c) return UI.nein('tsand', c - trS('sand')); gl('trs.sand', -c, 1); gl('trs.up.' + k, 1, 1); Klang.play('sieg'); calc(); trFrisch = k; trFaenger(zurueck); trFrisch = ''; }; return b; }));
  const f = $('faf'); f.replaceChildren(); if (zurueck) { const b = el('button', 'knopf', 'Zurück'); b.onclick = () => { UI.auf('traumende'); $('tes').focus(); trNah(); }; f.append(b); }
}
// ---- Anzeige: getragene Gaben am Rand
let trKey = ''; function trLeiste() { const d = $('traumb'), L = trDrin() && me.tr ? Object.keys(me.tr) : [], k = L.map(q => q + me.tr[q]).join(); if (k === trKey) return; trKey = k; d.replaceChildren(...L.map(q => { const e = el('div', TRG[q][4].doppel ? 'doppel' : ''); e.append(UI.img(TRG[q][2])); e.title = TRG[q][0]; if (TRG[q][3] > 1) { const s = el('span', 'pips'); for (let i = 0; i < me.tr[q]; i++) s.append(el('i', 'an')); e.append(s); } return e; })); }
function trHud() { const d = $('sandz'), an = trDrin() && Gl.tr; if (d.hidden === !!an) d.hidden = !an; if (an) { const t = String(Gl.tr.sand | 0); if (d.lastChild.textContent !== t) d.lastChild.textContent = t; const l = Gl.tr.licht | 0; d.classList.toggle('lichtan', l > 0); } }
function stepTraum(dt) {
  trZuhause(); stepSerie(dt); trHud(); if (!trDrin()) { trLeiste(); return; } if (TRSP.pick && G.t > TRSP.wartet && !UI.panel && !UI.rd && !me.dead && !me.down && G.locked !== false && !TRSP.zu) { TRSP.zu = 1; trWaehlen(); } if (!TRSP.pick || G.frei === false && !UI.panel && TRSP.nr === 0) TRSP.zu = 0;
  if (trHat('blase') && TRSP.bl <= G.t && Math.random() < dt * 9) burst(me.x + (Math.random() - .5) * 1.1, me.y + .4 + Math.random() * 1.4, me.z + (Math.random() - .5) * 1.1, 1, ['#a9ecff', '#ffc6ee'], .3, .6, .4, 0);
  if (TRSP.erg && !UI.panel && !G.reist && !TRSP.weg) { TRSP.weg = 1; trHeim(); }
  if (me.dead && !TRSP.erg && !Gl.tr?.aus && !UI.panel && ![...G.heroes.values()].some(h => !h.pres.d)) trSchluss('fall');
}

// ===============================================================
// Serie: schnelle Siege hintereinander. Je länger, desto mehr gibt es
// ===============================================================
const SERIE = { n: 0, t: 0, m: 5 }, SERIENT = [[5, 'Läuft'], [10, 'Nicht zu halten'], [20, 'Wie im Rausch'], [35, 'Ein Lied wird man singen'], [60, 'Legende']], SERIETON = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
function serieDazu() {
  SERIE.m = trDrin() ? 7 : 5.5; SERIE.n = SERIE.t > 0 ? SERIE.n + 1 : 1; SERIE.t = SERIE.m; const n = SERIE.n; if (n < 3) return; Klang.note('klavier', SERIETON[Math.min(SERIETON.length - 1, n - 3)], 0, .5, .34); const e = $('serie'); e.hidden = false; e.firstChild.textContent = n; if (e.animate) e.firstChild.animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 190, easing: 'ease-out' });
  const S = SERIENT.find(q => q[0] === n); if (!S) return; $('serien').textContent = S[1]; const x = mult().xp * n * 1.6; addXp(x); muenzen(Math.round(n * Math.sqrt(mult().hp) * .8)); if (n >= 10) lootItem(n >= 20 ? 1 : 0); gl('stat.serie', n, 2); Klang.play('perfekt'); G.shake = Math.max(G.shake, .12);
}
function stepSerie(dt) { if (SERIE.t <= 0) return; SERIE.t -= dt; const e = $('serie'); if (SERIE.t <= 0) { if (SERIE.n > st('serie')) gl('stat.serie', SERIE.n, 2); SERIE.n = 0; e.hidden = true; $('serien').textContent = ''; return; } e.lastChild.firstChild.style.width = SERIE.t / SERIE.m * 100 + '%'; }

// ===============================================================
// Fast geschafft: welche Erfolge am nächsten sind. Gelesen aus der Bedingung selbst (links >= rechts)
// ===============================================================
const NURZWEI = new Set(['retter', 'tanz', 'foto', 'mitr', 'hand2']), erfDa = () => Object.keys(ERF).filter(k => me.erf[k] || Gl.zwei || !NURZWEI.has(k)); // was allein nicht geht, steht allein auch nicht da
let fastTeile = null; function fastDa(n = 3) {
  if (!fastTeile) { fastTeile = []; for (const k in ERF) { const m = /^\(\)\s*=>\s*([^&|?]+?)\s*(>=|>)\s*([^&|?<>=]+)$/.exec(String(ERF[k][2])); if (!m) continue; try { fastTeile.push([k, (0, eval)(`()=>+(${m[1]})`), (0, eval)(`()=>+(${m[3]})`), m[2] === '>' ? 1 : 0]); } catch { } } }
  const L = []; for (const [k, a, b, p] of fastTeile) { if (me.erf[k] || NURZWEI.has(k) && !Gl.zwei) continue; let x, y; try { x = a(); y = b() + p; } catch { continue; } if (!(y > 1) || !(x > 0) || x >= y) continue; L.push({ k, t: ERF[k][0], s: ERF[k][1], ic: 'erf_' + k, a: x, b: y, f: x / y }); } return L.sort((a, b) => b.f - a.f).slice(0, n);
}
Object.assign(ERF, {
  wind5: ['Vom Winde verweht', 'Auf allen fünf Inseln mit Rückenwind gelaufen', () => Object.keys(Gl.laufp || {}).length >= 5, { leg: 'ring', mond: 5 }], traum1: ['Süße Träume', 'Fünf Räume weit geträumt', () => trS('best') >= 5, { mond: 2 }], traum2: ['Tiefschlaf', 'Zehn Räume weit geträumt', () => trS('best') >= 10, { mond: 5 }], traum3: ['Siebenschläfer', 'Zwanzig Räume weit geträumt', () => trS('best') >= 20, { leg: 'ring' }], traumn: ['Langschläfer', '25-mal geträumt', () => st('traum') >= 25, { mond: 6, perle: 4 }],
  serie1: ['In Fahrt', 'Zehn Siege ohne Pause', () => st('serie') >= 10, { m: 200 }], serie2: ['Unaufhaltsam', '35 Siege ohne Pause', () => st('serie') >= 35, { leg: 'amulett' }]
});

UI0: { // Knöpfe am Ende eines Traums
  $('tenoch').onclick = () => { const t = TRSP.erg && TRSP.erg.tag; TRSP.weg = 1; UI.close(); trStart(t ? 1 : 0); }; $('tefa').onclick = () => trFaenger(true); $('teauf').onclick = () => { TRSP.weg = 1; UI.close(); trHeim(); };
  setTimeout(() => { for (const i of ['sandi', 'fasi']) SYM.in($(i), 'tsand'); }, 0);
}

'use strict';
// ===============================================================
// Inselfest: alle drei Tage feiert das Dorf auf der Kirschinsel, vom Nachmittag bis tief in die Nacht.
// Buden, Lichterketten, Feuerwerk und kurze Spiele für zwei. Am Vortag wird schon gezimmert.
// Kein Spiel braucht einen Schiedsrichter: beide bekommen denselben Startwert, jeder zählt seine eigenen Punkte
// und meldet sie. Geht einer weg, spielt der andere einfach zu Ende.
// ===============================================================
ITEMS.fmarke = { n: 'Festmarke', v: 0 }; SYMBOL.fmarke = () => [[cyl(.42, .42, .1, 10), '#ff7d9c', at(0, 0, 0, PI / 2)], [cyl(.33, .33, .13, 10), '#fff1c9', at(0, 0, 0, PI / 2)], [heartGeo(.17), '#ff5d78', at(0, 0, .08)]];
HUT.papier = 'Papierkrone'; HUTGEO.papier = () => [[cyl(.27, .25, .14, 12), '#ffd23c', at(0, .42, 0)], ...[...Array(6)].map((_, i) => [cone(.08, .2, 4), ['#ff7a6b', '#6fd0c8', '#ffd23c'][i % 3], at(Math.cos(i * 1.047) * .24, .56, Math.sin(i * 1.047) * .24)]), ...[...Array(6)].map((_, i) => [ico(.035, 0), '#fff', at(Math.cos(i * 1.047) * .24, .68, Math.sin(i * 1.047) * .24)])];
HUT.lampionh = 'Lampionhut'; HUTGEO.lampionh = () => [[cyl(.2, .24, .06, 10), '#7a3b2e', at(0, .4, 0)], [ball(.24, 10, 7), '#ff7a5a', at(0, .6, 0, 0, 0, 0, 1, .85, 1)], [new THREE.TorusGeometry(.235, .014, 4, 12), '#ffd166', at(0, .6, 0, PI / 2)], [new THREE.TorusGeometry(.2, .014, 4, 12), '#ffd166', at(0, .7, 0, PI / 2)], [cyl(.1, .12, .06, 8), '#7a3b2e', at(0, .82, 0)], [cyl(.012, .012, .16, 4), '#ffd166', at(0, .92, 0)], [ico(.04, 0), '#fff1a8', at(0, 1, 0)]];
ACC.ansteck = ['Ansteckherz', 'herz', '#ff5d78', '#ffd166', { band: 6, glueck: 8, lauf: 4 }, [], 'fest']; SYMBOL.acc_ansteck = () => ACCFORM.herz('#ff5d78', '#ffd166'); FUND.fest = [['acc', 'ansteck']];
const FPREIS = [['hut_papier', 8], ['hut_lampionh', 20], ['b_fkette', 10], ['b_fkiste', 18], ['b_flukas', 25], ['b_fschuss', 32], ['uni:acc:ansteck', 40]];

// ---- Wann und wo. Tag 3, 6, 9 ...: nie am Purpurmond, nie bei Knut
const FVON = .42, FBIS = .955, festTag = t => t % 3 === 2, festLeute = () => { let n = 0; for (const k in Gl.npc) if (Gl.npc[k] !== undefined && NPC[k]) n++; return n; };
// 0 nichts, 1 es wird gezimmert (Vortag), 2 alles steht, 3 Fest
function festStufe() { if (G.isl !== 0 || festLeute() < 3) return 0; const t = Math.floor(G.abs), T = G.abs - t; if (festTag(t)) return T < FVON ? 2 : T < FBIS ? 3 : 0; return festTag(t + 1) && T > .28 ? 1 : 0; }
const festNr = () => { const t = Math.floor(G.abs); return festTag(t) ? t : t + 1; }, festOrtGl = () => { const o = Gl.fest && Gl.fest.o; return o && o.d === festNr() && o.x ? o : null; };
let FEST = null, fUhr = 0, fT = 0, fKlick = 0, FS = null, fSag = null; // FEST: was gerade steht. FS: das laufende Spiel
const FR = 10, FSICHER = 27; // Der Platz ist ein Quadrat von 20 mal 20 Metern
const festNah = (x, z, r = FSICHER) => !!FEST && FEST.st === 3 && Math.hypot(x - FEST.x, z - FEST.z) < r; // hierher kommen keine Monster
const festSperrt = s => !!FEST && Math.abs(s.x - FEST.x) < FR + 1 && Math.abs(s.z - FEST.z) < FR + 1;
const festRunde = () => !!FS && FS.ich && !FS.fertig && !FS.ort.haus && FS.uhr < 240;
// Beim Fest vergeht die Zeit langsamer, und mitten in der Runde ist nie Schluss
function festZeit() { if (!FEST || FEST.st !== 3 || G.isl !== 0) return 1; if (G.abs % 1 > FBIS - .0065) { if (festRunde()) return 0; for (const h of G.heroes.values()) if (h.pres.fe && h.pres.fe[3]) return 0; } for (const h of G.heroes.values()) if (festNah(h.x, h.z, 24)) return .3; return dist2(me, FEST) < 24 ? .3 : 1; }

// Der Platz muss eben und frei sein: keine Häuser, Bauten, Lager, Schreine. Bäume treten für die zwei Tage beiseite
let festLager = 34; // Abstand zu Monsterlagern, notfalls enger (Lager am Platz schlafen beim Fest)
function festFrei(x, z) {
  for (const p of St.pieces.values()) if (Math.abs(p.x - x) < FR + 1.6 && Math.abs(p.z - z) < FR + 1.6) return false;
  const weg = (q, r) => !q || Math.hypot(q.x - x, q.z - z) > r; if (!weg(W.altar, 28) || !weg(W.dock, 16) || !weg(W.spawn, 13) || Math.hypot(W.spawn.x + 1 - x, W.spawn.z - 9 - z) < 20.5 || typeof dkMarkOrt === 'function' && !weg(dkMarkOrt(), 17) || !weg(laufO, 13) || !weg(wildes, 13) || !weg(lager, 13) || !weg(bank && bank.position, 12)) return false;
  for (let a = Math.floor(x - FR - 1) >> 2; a <= Math.floor(x + FR + 1) >> 2; a++) for (let c = Math.floor(z - FR - 1) >> 2; c <= Math.floor(z + FR + 1) >> 2; c++) { const L = bgrid.get(a + c * 1000); if (L && L.some(b => b.p.id !== 'inselfest')) return false; } // Häuser, Wahrzeichen, was auch immer dort steht
  if (LUFT.W.some(q => !weg(q, 13)) || LUFT.H.some(q => !weg(q, 12))) return false;
  return haeuser.every(h => weg(h, 13.6)) && dorfPlatz().every(h => weg(h, 13.6)) && W.camps.every(c => weg(c, festLager)) && orte.every(o => weg(o, 13));
}
function festSuche() {
  const s = W.spawn; let b = null, bk = 1e9;
  for (const la of [34, 24]) for (const max of [1.3, 2.1, 3.2, 4.6]) { festLager = la;
    for (let r = 18; r < 108; r += 3.5) for (let i = 0, n = Math.round(r * .8); i < n; i++) {
      const a = i / n * TAU, x = Math.round(s.x + Math.cos(a) * r), z = Math.round(s.z + Math.sin(a) * r); if (x < 18 || z < 18 || x > 238 || z > 238) continue; let lo = 1e9, hi = -1e9; const w = r * .11;
      for (let p = -9; p <= 9 && hi - lo <= max; p += 4.5) for (let q = -9; q <= 9; q += 4.5) { const h = H0(x + p, z + q); if (h < lo) lo = h; if (h > hi) hi = h; } if (hi - lo > max || lo < SEA + .9 || (hi - lo) * 5 + w > bk) continue; if (!festFrei(x, z)) continue;
      let ok = true; for (let p = -8; p <= 8 && ok; p += 4) for (let q = -8; q <= 8 && ok; q += 4) { const h = surfaceY(x + p, z + q); if (Math.abs(h - H0(x + p, z + q)) > .7 || D(x + p, h - .8, z + q) <= 0) ok = false; } if (!ok) continue;
      let bm = 0; nodesNear(x, z, FR, n => { const N = NODE[n.t]; if (Math.abs(n.x - x) > FR || Math.abs(n.z - z) > FR) return; if (N.zu || N.fest || n.t === 'schrein' || n.t === 'lebkr') ok = false; else if (N.tree) bm++; }); if (!ok) continue;
      const k = (hi - lo) * 5 + w + bm * .16; if (k < bk) { bk = k; b = { x, z, r: Math.round(Math.atan2(s.x - x, s.z - z) / (PI / 2)) & 3 }; }
    } if (b) return b;
  } return null;
}

// ---- Buden, gebaut aus Bauteilen. fix steht schon am Vortag, auf kommt zum Fest dazu. Vorn ist +z
const FROT = '#ff6f61', FCREM = '#fff4e0', FTUERK = '#5fc4bb', FGELB = '#ffce4a', FLILA = '#9b7fd8';
const fPfahl = (x, z, h = 3, r = .08) => [cyl(r, r * 1.2, h + 1.6, 6), BEAM, at(x, (h - 1.6) / 2, z)];
const fMarkise = (w, t, y, z, A, B, n = 8, k = .26) => [...Array(n)].flatMap((_, i) => { const x = -w / 2 + w / n * (i + .5), c = i % 2 ? A : B; return [[box(w / n, .07, t), c, at(x, y, z, k)], [cyl(w / n / 2, w / n / 2, .05, 8), c, at(x, y - Math.sin(k) * t / 2 - .02, z + Math.cos(k) * t / 2, PI / 2, 0, 0, 1, 1, .75)]]; });
const fTresen = (w, y, z, A, B, n = 8) => [[box(w + .24, .1, .62), PL[2], at(0, y, z)], ...[...Array(n)].map((_, i) => [box(w / n, y + 1.1, .1), i % 2 ? A : B, at(-w / 2 + w / n * (i + .5), (y - 1.1) / 2, z + .16)])];
const fWimpel = (x0, y0, z0, x1, y1, z1, n, tief = .5) => [...Array(n)].map((_, i) => { const t = (i + .5) / n; return [cone(.15, .36, 3), [FROT, FCREM, FTUERK, FGELB, FLILA][i % 5], at(lerp(x0, x1, t), lerp(y0, y1, t) - Math.sin(t * PI) * tief - .2, lerp(z0, z1, t), PI, Math.atan2(x1 - x0, z1 - z0) + PI / 2, 0, 1, 1, .25)]; });
const FBUDE = {
  schuss: () => ({
    fix: [...[-2.55, 2.55].flatMap(x => [fPfahl(x, 2.25, 3.1), fPfahl(x, -2.3, 3.5)]), ...fTresen(5, .95, 2.1, FROT, FCREM, 10), ...[...Array(12)].map((_, i) => [box(.43, 4.6, .1), i % 2 ? '#34506e' : '#2f4862', at(-2.34 + i * .425, .9, -2.35)]), ...[-1, 1].flatMap(q => [...Array(9)].map((_, i) => [box(.08, 3.5, .5), i % 2 ? '#7a3f52' : '#6b3547', at(2.5 * q, .35, -2.06 + i * .48)]))],
    auf: [...fMarkise(5.7, 4.9, 3.5, .05, FROT, FCREM, 10, .1), [box(5, .5, .06), '#4fa8d8', at(0, .95, -.35)], ...[...Array(13)].map((_, i) => [cyl(.21, .21, .07, 7), i % 2 ? '#6cc4ea' : '#4fa8d8', at(-2.4 + i * .4, 1.2, -.34, PI / 2)]), [box(5, .12, .1), '#5da04c', at(0, 1.66, -1.05)], ...[...Array(16)].map((_, i) => [cone(.1, .28, 4), i % 2 ? '#6fbf5a' : '#5da04c', at(-2.3 + i * .307, 1.8, -1.05)]), [box(5, .1, .08), '#8fa8d0', at(0, 2.42, -1.75)], ...[-1.7, -.6, .7, 1.8].map((x, i) => [ico(.09, 0), '#fff1a8', at(x, 2.9 - i % 2 * .25, -2.26, 0, 0, 0, 1, 1, .3)]), [heartGeo(.3), '#ff5d78', at(0, 3.62, 2.5)], [ball(.09, 7, 5), DARK, at(-2.1, 1.06, 2.2)], [cyl(.12, .14, .3, 8), FTUERK, at(2.05, 1.14, 2.1)], ...[0, 1, 2].map(i => [cyl(.03, .03, .1, 6), '#e0b47a', at(2.02 + i * .05, 1.32, 2.06 + i % 2 * .07)])],
    box: [[-2.6, -1, 1.85, 2.6, 1, 2.4], [-2.6, -1, -2.5, 2.6, 3.4, -2.25], [-2.65, -1, -2.4, -2.4, 3.2, 2.4], [2.4, -1, -2.4, 2.65, 3.2, 2.4]], licht: [[-2.55, 3.2, 2.7, FGELB], [2.55, 3.2, 2.7, FGELB], ...[-1.7, -.85, .85, 1.7].map(x => [x, 3.12, 2.72, '#ffd98a'])], tafel: [3.35, 1.55, 2.3, .35], spiel: 'schuss', wirt: ['pip', 'fina', 'mira', 'theo', 'bruno'], steht: [1.7, 1.35, 0]
  }),
  tausch: () => ({
    fix: [...[-1.7, 1.7].flatMap(x => [fPfahl(x, 1, 2.6), fPfahl(x, -1.1, 2.9)]), ...fTresen(3.3, .95, .85, FTUERK, FCREM, 7), ...[...Array(7)].map((_, i) => [box(.48, 1.9, .08), PL[i % 4], at(-1.45 + i * .483, .85, -1.15)]), [box(3.3, .08, .4), PL[0], at(0, 1.85, -.95)]],
    auf: [...fMarkise(3.9, 2.7, 2.85, 0, FTUERK, FCREM, 7, .16), ...HUTGEO.papier().map(([g, c, m]) => [g, c, at(-.9, .62, .85).multiply(m)]), ...HUTGEO.lampionh().map(([g, c, m]) => [g, c, at(-.25, .62, .85).multiply(m)]), [box(.42, .3, .34), '#a5663c', at(.5, 1.15, .85)], ...[-.1, .06, .16].map((x, i) => [cone(.05, .34, 5), [FROT, FGELB, FLILA][i], at(.5 + x, 1.42, .85)]), [heartGeo(.13), '#ff5d78', at(1.15, 1.16, .9)], [box(.3, .04, .22), '#fff', at(1.15, 1.02, .85)], ...[...Array(6)].map((_, i) => [i % 2 ? ball(.17, 8, 6) : box(.28, .28, .28), [FROT, FGELB, FLILA, FTUERK][i % 4], at(-1.3 + i * .52, 2.05, -.95)])],
    box: [[-1.8, -1, .55, 1.8, 1, 1.15], [-1.8, -1, -1.25, 1.8, 2.6, -1.05]], licht: [[-1.7, 2.55, 1.35, '#8ff0dc'], [1.7, 2.55, 1.35, '#8ff0dc'], [0, 2.5, 1.4, '#ffd98a']], wirt: ['mira', 'emil', 'fina', 'theo', 'pip'], steht: [0, -.1, 0], tu: () => festTausch(), n: 'Tauschbude', vorn: [0, 1.6]
  }),
  lukas: () => ({
    fix: [[cyl(1.5, 1.6, 1.1, 10), ST[1], at(0, -.48, .5)], [box(1.05, 5.6, .22), '#7a3f52', at(0, 2.7, 0)], [box(.3, 4.7, .06), '#3b2b3a', at(0, 2.75, .12)], ...[-.56, .56].map(x => [box(.12, 5.7, .3), BEAM, at(x, 2.75, 0)]), [cyl(.34, .4, .26, 10), '#8a5638', at(0, .18, 1)], [cyl(.3, .3, .07, 10), FROT, at(0, .34, 1)], [box(.16, .1, .9), '#8b8896', at(0, .12, .5)], ...[-1, 1].map(q => [cyl(.05, .06, 3.4, 5), BEAM, at(.95 * q, 1.4, -.75, .42, 0, .28 * q)])],
    auf: [...[...Array(12)].flatMap((_, i) => [-.36, .36].map(x => [ico(.075, 0), '#5a4a5e', at(x, .75 + i * .36, .14)])), [heartGeo(.62), '#ff5d78', at(0, 5.75, -.02)], [new THREE.SphereGeometry(.27, 12, 7, 0, TAU, 0, PI * .55), '#ffc84a', at(0, 5.1, .28)], [ball(.06, 7, 5), '#a5713f', at(0, 5.02, .3)], ...[...Array(5)].map((_, i) => [box(.3, .035, .08), ['#6fd0c8', '#8fe07a', FGELB, '#ff9a4a', FROT][i], at(0, 1 + i * .95, .13)]), ...[-.62, .62].flatMap(x => [...Array(6)].map((_, i) => [ico(.11, 0), [FGELB, '#fff', FROT][i % 3], at(x, .9 + i * .85, .12)]))],
    box: [[-.65, -1, -.3, .65, 5.6, .25], [-.36, -1, .62, .36, .38, 1.38]], licht: [[-.75, 5.6, .1, FGELB], [.75, 5.6, .1, FGELB], [0, 6.5, 0, '#ff9db0']], tafel: [2.1, 1.35, -.1, 0], spiel: 'lukas', wirt: ['bruno', 'theo', 'fina', 'emil'], steht: [-2.2, .6, .5]
  }),
  quiz: () => ({
    fix: [[cyl(2.3, 2.4, 1.1, 12), PL[1], at(0, -.47, 0)], [cyl(2.1, 2.1, .04, 12), PL[2], at(0, .09, 0)], ...[-1, 1].flatMap(q => [[cyl(.27, .2, .4, 8), BEAM, at(1.1 * q, .3, 0)], [cyl(.3, .3, .07, 10), FROT, at(1.1 * q, .52, 0)]]), [cyl(.1, .22, .75, 7), BEAM, at(0, .45, 0)], [cyl(.62, .62, .06, 12), '#fff4e8', at(0, .84, 0)], ...[-1.45, 1.45].map(x => fPfahl(x, -1.3, 1.5, .09))],
    auf: [...[...Array(26)].map((_, i) => { const w = i / 26 * TAU, x = Math.sin(w) ** 3 * 1.7, y = (13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) * .106; return [ico(.2, 0), ['#ff8fb0', '#ff5d78', '#ffd1dc', '#ff7a90', '#fff'][i % 5], at(x, 2.55 + y, -1.3)]; }), [cyl(.2, .2, .13, 10), '#fff0dc', at(.18, .93, .12)], [cyl(.21, .21, .05, 10), '#ff8fb0', at(.18, 1, .12)], [ball(.05, 7, 5), FROT, at(.18, 1.06, .12)], [cyl(.04, .045, .16, 6), '#fff6e2', at(-.2, .95, -.1)], [cone(.025, .08, 5), '#ffb347', at(-.2, 1.07, -.1)], ...[-.28, .3].map((x, i) => [cyl(.055, .045, .1, 8), i ? FTUERK : FGELB, at(x, .92, -.25 + i * .02)])],
    box: [[-2.1, -1, -1.8, 2.1, .11, 1.8], [-.4, 0, -.4, .4, .87, .4], [-1.6, 0, -1.4, -1.3, 2, -1.2], [1.3, 0, -1.4, 1.6, 2, -1.2]], licht: [...[...Array(9)].map((_, i) => { const w = (i + .5) / 9 * TAU; return [Math.sin(w) ** 3 * 1.45, 2.55 + (13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) * .09, -1.2, '#ffb3c4']; }), [-.2, 1.1, -.1, '#ffb060']], tafel: [2.55, 1.35, -1.1, -.3], spiel: 'quiz', wirt: ['rosa', 'emil', 'mira'], steht: [0, -1.05, 0]
  }),
  sumo: () => ({
    fix: [[cyl(2.62, 2.7, 1.8, 16), PL[1], at(0, -.02, 0)], [cyl(2.6, 2.6, .05, 16), '#e9cf8e', at(0, .9, 0)], ...[...Array(16)].map((_, i) => [box(1.04, .16, .1), BEAM, at(Math.sin((i + .5) * TAU / 16) * 2.63, .62, Math.cos((i + .5) * TAU / 16) * 2.63, 0, (i + .5) * TAU / 16)])],
    auf: [[cyl(2.05, 2.05, .02, 20), '#f5e0a6', at(0, .93, 0)], [cyl(1.85, 1.85, .024, 20), '#e9cf8e', at(0, .93, 0)], [heartGeo(.5), '#ff8f7f', at(0, .85, 0, -PI / 2, 0, 0, 1, 1, .25)], ...[...Array(16)].map((_, i) => [box(.5, .5, .06), i % 2 ? FROT : FCREM, at(Math.sin((i + .5) * TAU / 16) * 2.7, .2, Math.cos((i + .5) * TAU / 16) * 2.7, 0, (i + .5) * TAU / 16)]), ...[[-2.7, 2], [2.8, -1.4], [-2.4, -2.2]].flatMap(([x, z], i) => [[lumpy(cyl(.42, .42, .75, 10), .05, i), '#e6c878', at(x, .2, z, PI / 2, 0, i)], [cyl(.43, .43, .06, 10), FROT, at(x, .2, z, PI / 2, 0, i)]])],
    box: [[-2.55, -1, -1.2, 2.55, .92, 1.2], [-1.2, -1, -2.55, 1.2, .92, 2.55], [-1.95, -1, -1.95, 1.95, .92, 1.95]], licht: [[-2.7, 1, 2, '#ffd98a'], [2.8, 1, -1.4, '#ffd98a'], [2.55, 2.1, 2.2, '#ffd98a']], tafel: [2.55, 1.5, 2.2, .25], spiel: 'sumo', wirt: ['fina', 'theo', 'emil', 'bruno'], steht: [1.4, 3.1, PI]
  }),
  baum: () => ({ fix: [fPfahl(0, 0, 6.6, .14), [cyl(.9, 1.1, 1.3, 9), ST[1], at(0, -.4, 0)], [cyl(.75, .85, .2, 9), ST[2], at(0, .33, 0)]], auf: [...[...Array(14)].map((_, i) => [box(.2, .5, .06), i % 2 ? FROT : FCREM, at(Math.sin(i * .9) * .13, .6 + i * .43, Math.cos(i * .9) * .13, 0, i * .9, .5)]), [heartGeo(.42), '#ff5d78', at(0, 7, 0)], [new THREE.TorusGeometry(.75, .07, 5, 14), '#6fbf5a', at(0, 5.7, 0, PI / 2)], ...[...Array(10)].map((_, i) => [ico(.11, 0), [FROT, FGELB, '#fff', FLILA][i % 4], at(Math.cos(i * .628) * .75, 5.72, Math.sin(i * .628) * .75)])], box: [[-.85, -1, -.85, .85, .42, .85], [-.16, 0, -.16, .16, 6, .16]], licht: [] }),
  bogen: () => ({ fix: [fPfahl(-1.7, 0, 3.4, .12), fPfahl(1.7, 0, 3.4, .12), [box(3.9, .2, .2), BEAM, at(0, 3.35, 0)]], auf: [...[-1.7, 1.7].flatMap(x => [...Array(7)].map((_, i) => [ico(.13, 0), ['#6fbf5a', '#ff8fb0', '#5da04c', '#fff'][i % 4], at(x + Math.sin(i * 2.1) * .15, .5 + i * .45, Math.cos(i * 2.1) * .15)])), ...fWimpel(-1.7, 3.3, .12, 1.7, 3.3, .12, 9, .1)], box: [[-1.85, -1, -.15, -1.55, 3.4, .15], [1.55, -1, -.15, 1.85, 3.4, .15]], licht: [[-1.7, 3.55, 0, '#ffb3c4'], [1.7, 3.55, 0, '#ffb3c4']], tafel: [0, 3.85, .1, 0] })
};
// [Bude, x, z, Drehung] auf dem Platz. Der Eingang zeigt zum Dorf
const FPLATZ = [['baum', 0, 0, 0], ['bogen', 0, 8.9, 0], ['schuss', -6.7, -1.6, 1], ['tausch', -6.6, 5, 1], ['lukas', 0, -7.4, 0], ['quiz', 6.9, .5, 3], ['sumo', 5.7, 6.4, 3]];
const FNAME = { schuss: 'Schießbude' };
const fWelt = (o, lx, lz) => { const c = Math.cos(o.r * PI / 2), s = Math.sin(o.r * PI / 2); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };

// ---- Auf- und Abbau: ein Netz für alles, eins für die Birnen, ein Punktschwarm fürs Leuchten, eine Tafel mit allen Bestwerten
const fLichtMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: glM.uniforms.h, k: { value: 0 }, t: { value: 0 } }, vertexShader: 'attribute vec3 color; varying vec3 c; uniform float h,k,t; void main(){ c=color*k*(.78+.22*sin(t*2.3+position.x*3.+position.z*5.)); vec4 m=viewMatrix*vec4(position,1.); m.z+=.2; gl_Position=projectionMatrix*m; gl_PointSize=min(190.,1.5*h/max(.6,-m.z)); }', fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(c*pow(1.-d,2.6),1.); }' }), fBirnMat = new THREE.MeshBasicMaterial({ vertexColors: true }), fSeilMat = new THREE.LineBasicMaterial({ color: '#5a4038' });
const fKisten = [[-2.5, 3, 0], [2.6, 4.2, .4], [3.4, 3.8, 1], [-2.6, -3.4, .3], [4.2, -4.5, .8]];
function festBau(st, o) {
  festWeg(); const B = FEST = { st, x: o.x, z: o.z, r: o.r, wk: G.wk, buden: [], orte: [], knoten: [], box: [], wirt: {}, m: [], pos: null }, P = [], L = [], I = new THREE.Matrix4(), seil = [];
  for (const [k, lx, lz, dr] of FPLATZ) {
    const b = FBUDE[k](), r = B.r + dr & 3, [x, z] = fWelt(B, lx, lz), y = Math.max(surfaceY(x, z), (surfaceY(...fWelt({ x, z, r }, 0, 2)) + surfaceY(...fWelt({ x, z, r }, 0, -2))) / 2) + .02, q = { id: 'f_' + k, k, b, x, y, z, r }, M = at(x, y, z, 0, r * PI / 2);
    for (const [g, c, m] of st > 1 ? [...b.fix, ...b.auf] : b.fix) P.push([g, c, M.clone().multiply(m || I)]);
    if (st > 1 && b.tafel) P.push([box(1.95, .86, .06), BEAM, M.clone().multiply(at(b.tafel[0], b.tafel[1], b.tafel[2], 0, b.tafel[3])).multiply(at(0, 0, k === 'bogen' ? -b.tafel[2] : -.05))]); if (st > 1) for (const [a, h, c, f] of b.licht) L.push([...fWelt(q, a, c), y + h, f]); B.buden.push(q);
    for (const e of b.box) { const v = rotBox(e, r); B.box.push({ x0: v[0] + x, y0: v[1] + y, z0: v[2] + z, x1: v[3] + x, y1: v[4] + y, z1: v[5] + z, p: { id: 'inselfest', t: '', fest: true } }); }
  }
  // Lichterketten vom Baum zu acht Masten, dazwischen Wimpel. Am Vortag liegen erst Kisten und Bretter herum
  const bm = B.buden[0], top = bm.y + 6.3; if (st > 1) for (let i = 0; i < 8; i++) {
    const a = (i + .5) / 8 * TAU, [x, z] = fWelt(B, Math.sin(a) * 9.2, Math.cos(a) * 9.2), y = surfaceY(x, z); P.push([cyl(.07, .1, 5.4, 6), BEAM, at(x, y + 1.9, z)], [ico(.13, 0), FGELB, at(x, y + 4.65, z)]); const h = y + 4.5; B.box.push({ x0: x - .12, x1: x + .12, z0: z - .12, z1: z + .12, y0: y - 1, y1: y + 4.5, p: { id: 'inselfest', t: '', fest: true } });
    for (let j = 0; j < 12; j++) { const p = t => [lerp(bm.x, x, t), lerp(top, h, t) - Math.sin(t * PI) * 1, lerp(bm.z, z, t)], u = p(j / 12), v = p((j + 1) / 12); seil.push(...u, ...v); if (j) L.push([u[0], u[2], u[1] - .1, ['#ffd98a', '#ffb3a0', '#a8f0e4', '#ffe9b0', '#d8c0ff'][(i + j) % 5]]); }
    const a2 = (i + 1.5) / 8 * TAU, [x2, z2] = fWelt(B, Math.sin(a2) * 9.2, Math.cos(a2) * 9.2), h2 = surfaceY(x2, z2) + 4.4; if (i !== 7) { P.push(...fWimpel(x, h, z, x2, h2, z2, 13, .7)); for (let j = 0; j < 8; j++) for (const t of [j / 8, (j + 1) / 8]) seil.push(lerp(x, x2, t), lerp(h, h2, t) - Math.sin(t * PI) * .7, lerp(z, z2, t)); }
  }
  else for (const [lx, lz, d] of fKisten) { const [x, z] = fWelt(B, lx, lz), y = surfaceY(x, z); P.push([box(.8, .6, .6), PL[1], at(x, y + .28, z, 0, d)], [box(.86, .07, .66), BEAM, at(x, y + .56, z, 0, d)], ...[0, 1, 2].map(i => [box(2.2, .08, .24), PL[i], at(x + .9, y + .08 + i * .09, z + .8, 0, d + i * .12)]), [ico(.2, 0), [FROT, FGELB, FTUERK][Math.round(d * 10) % 3], at(x - .1, y + .72, z + .05)]); }
  const dazu = (m, s) => { m.castShadow = !!s; m.receiveShadow = !!s; scene.add(m); B.m.push(m); return m; }; dazu(new THREE.Mesh(merge(P, true), pieceMat), 1);
  if (st > 1) {
    dazu(new THREE.Mesh(merge(L.map(([x, z, y, c]) => [ico(.085, 0), c, at(x, y, z)])), fBirnMat)); const g = new THREE.BufferGeometry(), c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(([x, z, y]) => [x, y, z]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.flatMap(q => { c.set(q[3]); return [c.r * .62, c.g * .62, c.b * .62]; }), 3)); B.glanz = dazu(new THREE.Points(g, fLichtMat)); B.glanz.renderOrder = 5;
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(seil, 3)); dazu(new THREE.LineSegments(s, fSeilMat)); festTafeln(B, dazu);
  }
  for (const b of B.box) for (let a = Math.floor(b.x0) >> 2; a <= Math.floor(b.x1) >> 2; a++) for (let c = Math.floor(b.z0) >> 2; c <= Math.floor(b.z1) >> 2; c++) { const k = a + c * 1000; (bgrid.get(k) || bgrid.set(k, []).get(k)).push(b); }
  nodesNear(B.x, B.z, FR + 3, n => { if (!n.alive || n.up || NODE[n.t].zu || NODE[n.t].fest || Math.abs(n.x - B.x) > FR || Math.abs(n.z - B.z) > FR) return; n.alive = false; n.weg = 2; setNodeMatrix(n, 0); B.knoten.push(n); }); grasDecke(B.x, B.z, 1, 9); kleinDecke(B.x, B.z, 1, 9); B.nodes = W.nodes;
  if (st > 1) for (const q of B.buden) if (q.b.spiel) B.orte.push({ id: q.id, sp: q.b.spiel, x: q.x, y: q.y, z: q.z, r: q.r, bude: q }); festWirte(); for (const n of dorf) n.zt = 0;
  // Wer noch im Aufbau stand, tritt einen Schritt zurück
  for (const b of B.box) if (me.x > b.x0 - .3 && me.x < b.x1 + .3 && me.z > b.z0 - .3 && me.z < b.z1 + .3 && me.y < b.y1 && me.y > b.y0 - 1) { me.x = B.x; me.z = B.z; me.y = Math.max(me.y, bm.y + .6); const [x, z] = fWelt(B, 0, 3); me.x = x; me.z = z; me.y = surfaceY(x, z) + .1; break; }
}
function festWeg(neu) { // neu: die Welt wurde frisch geladen, dort ist schon nichts mehr
  const B = FEST; FEST = null; if (FS && !FS.ort.haus || neu) festAus(); if (me.fe && (neu || !String(me.fe.o).startsWith('h'))) festGeh(); if (Klang.szene === 'fest') Klang.szene = null; if (!B) return; for (const m of B.m) { scene.remove(m); m.geometry.dispose(); if (m.material.map) { m.material.map.dispose(); m.material.dispose(); } }
  if (neu || B.nodes !== W.nodes) return; for (const [k, l] of bgrid) { const n = l.filter(b => b.p.id !== 'inselfest'); if (n.length === l.length) continue; n.length ? bgrid.set(k, n) : bgrid.delete(k); }
  for (const n of B.knoten) { if (n.weg !== 2) continue; n.weg = 0; if (St.gone.has(n.i)) continue; n.alive = true; setNodeMatrix(n); } grasDecke(B.x, B.z, -1, 9); kleinDecke(B.x, B.z, -1, 9); for (const n of dorf) n.zt = 0;
}

// ---- Bestwerte: dauerhaft je Name, für alle lesbar an der Bude
const festWer = n => Save.key(0, n), festBest = (sp, n) => ((Gl.fest || {}).b || {})[sp] && Gl.fest.b[sp][festWer(n)] || 0;
function festTop(sp) { const b = ((Gl.fest || {}).b || {})[sp] || {}, N = (Gl.fest || {}).n || {}; return Object.entries(b).map(([k, v]) => [N[k] || '?', v]).sort((a, b) => b[1] - a[1]).slice(0, 2); }
const TW = 384, TH = 176; function festTafeln(B, dazu) {
  const Q = B.buden.filter(q => q.b.tafel).flatMap(q => q.k === 'bogen' ? [q, { ...q, hinten: 1 }] : [q]), c = document.createElement('canvas'), P = [], U = [], N = []; c.width = TW; c.height = TH * Q.length; B.tafel = { c, Q, key: '' };
  Q.forEach((q, i) => { const [lx, ly, lz, d] = q.b.tafel, M = at(q.x, q.y, q.z, 0, q.r * PI / 2).multiply(at(lx, ly, q.hinten ? -lz : lz, 0, q.hinten ? PI : d)), w = 1.05, h = w * TH / TW, v = new THREE.Vector3(), n = new THREE.Vector3(0, 0, 1).transformDirection(M); for (const [x, y, u, t] of [[-w, -h, 0, 1], [w, -h, 1, 1], [w, h, 1, 0], [-w, -h, 0, 1], [w, h, 1, 0], [-w, h, 0, 0]]) { v.set(x, y, 0).applyMatrix4(M); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); U.push(u, 1 - (i + t) / Q.length); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; dazu(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true }))); B.tafel.t = t; tafelMalen();
}
function tafelMalen() {
  const T = FEST && FEST.tafel; if (!T) return; const key = JSON.stringify([(Gl.fest || {}).b, FEST.st]); if (T.key === key) return; T.key = key; const g = T.c.getContext('2d'); g.clearRect(0, 0, TW, T.c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  T.Q.forEach((q, i) => { const y = i * TH, bogen = q.k === 'bogen'; g.fillStyle = '#6a3f33'; g.beginPath(); g.moveTo(8, y + 12); g.lineTo(TW - 4, y + 4); g.lineTo(TW - 10, y + TH - 8); g.lineTo(4, y + TH - 4); g.fill(); g.fillStyle = bogen ? '#ff7d6d' : '#3b2b4a'; g.beginPath(); g.moveTo(18, y + 21); g.lineTo(TW - 14, y + 14); g.lineTo(TW - 20, y + TH - 18); g.lineTo(14, y + TH - 14); g.fill();
    const s = (t, x, h, gr, f, al = 'center', w = 340) => { g.font = `700 ${gr}px Rowdies`; g.fillStyle = f; g.textAlign = al; g.fillText(t, x, y + h, w); }; if (bogen) { s('Inselfest', TW / 2, 78, 66, '#fff6dd'); s(FEST.st > 2 ? 'Kommt rein!' : 'Heute Abend', TW / 2, 132, 28, '#ffe3a0'); return; } const L = festTop(q.b.spiel); s(FNAME[q.b.spiel], TW / 2, 48, 36, '#ffd98a'); if (!L.length) s('Noch frei', TW / 2, 108, 32, '#8f7fa5'); L.forEach(([n, v], j) => { s(n, 40, 92 + j * 40, 31, j ? '#d8cde4' : '#fff', 'left', 220); s(v, TW - 42, 92 + j * 40, 33, j ? '#d8cde4' : '#ffe58a', 'right', 90); }); }); T.t.needsUpdate = true;
}

// ---- Das Dorf feiert mit: jeder hat seine Bude, der Rest tanzt. Wen die Geschichte braucht, den lässt das Fest in Ruhe
function festWirte() { const B = FEST; if (!B) return; const q = quest(), da = new Set(dorf.filter(n => n.geht && !(q && q.wer === n.k)).map(n => n.k)); B.wirt = {}; if (B.st === 3) for (const b of B.buden) { const k = (b.b.wirt || []).find(k => da.has(k)); if (k) { da.delete(k); B.wirt[k] = b; } } B.rest = [...da]; B.wkey = [B.st, q && q.wer, dorf.length].join(); for (const n of dorf) n.zt = 0; }
function festZiel(k) { // für npcZiel in leben.js: [x, z, blick, 0, haltung]
  const B = FEST; if (!B || !B.rest || dlRuft(k)) return null; const q = quest(); if (q && q.wer === k) return null; const T = G.abs % 1; if (B.st < 3) { if (T > .66 || T < .06) return null; const i = B.rest.indexOf(k); if (i < 0 || i > 2 || i > 1 && B.st < 2) return null; const e = B.buden[2 + (i + tagNr()) % (B.buden.length - 2)], [x, z] = fWelt(e, 1.2, (e.b.vorn ? e.b.vorn[1] : 2.6) + .3); return [x, z, e.r * PI / 2 + PI, 0, i ? 3 : 0]; }
  const b = B.wirt[k]; if (b) { const [lx, lz, d] = b.b.steht, [x, z] = fWelt(b, lx, lz); return [x, z, b.r * PI / 2 + d, 0, 0]; } const i = B.rest.indexOf(k); if (i < 0) return null; const a = i * .7 - 1.2, [x, z] = fWelt(B, Math.sin(a) * 2.9, Math.cos(a) * 2.9); return [x, z, Math.atan2(B.x - x, B.z - z), 0, 2];
}
const festWirt = o => { if (FEST && o && o.bude) for (const k in FEST.wirt) if (FEST.wirt[k] === o.bude) return k; const n = dorf.find(n => n.geht && dist2(n, me) < 30); return n ? n.k : null; };
const festSagt = (k, t) => { if (k && t && !UI.rd && !G.kino && !UI.panel) UI.rede(k, [t], null, true); };

// ---- Feuerwerk: ein Punktschwarm, die Grafikkarte rechnet die Bahnen
const FWN = 90, FWS = 7, fwG = new THREE.BufferGeometry(), fwA = {}; for (const [k, n] of [['position', 3], ['dir', 3], ['color', 3], ['t0', 1]]) { fwA[k] = new THREE.BufferAttribute(new Float32Array(FWN * FWS * n), n); fwG.setAttribute(k, fwA[k]); } fwA.t0.array.fill(-99);
const fwM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: glM.uniforms.h, t: { value: 0 } }, vertexShader: 'attribute vec3 dir,color; attribute float t0; varying vec3 c; uniform float h,t; void main(){ float a=t-t0; vec3 p=position+dir*(1.-exp(-a*2.4))-vec3(0.,.55*a*a,0.); float k=clamp(1.-a/2.3,0.,1.); c=color*k*(.7+.6*fract(sin(dot(dir,vec3(12.9,78.2,37.7))+floor(t*14.))*43.7)*step(.8,a)); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=a<0.||k<=0.?0.:min(60.,(.5+.5*k)*h/max(1.,-m.z)); }', fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(c*pow(1.-d,1.7)*1.5,1.); }' }), fwO = new THREE.Points(fwG, fwM); fwO.frustumCulled = false; fwO.visible = false; fwO.renderOrder = 6; scene.add(fwO);
const FWF = [['#ff6f8f', '#ffd1dc'], ['#ffd166', '#fff6d8'], ['#7fe8dc', '#e0fffa'], ['#a98bff', '#efe6ff'], ['#ff9a4a', '#ffe58a'], ['#8fd0ff', '#ffffff']]; let fwI = 0, fwBis = 0, fwSlot = -1; const fRak = [], _fc = new THREE.Color();
function fwKnall(x, y, z, f, art, R = 9) { // art: 0 Kugel, 1 Herz, 2 Ring
  const o = fwI * FWN; fwI = (fwI + 1) % FWS; const dreh = Math.atan2(cam.position.x - x, cam.position.z - z), C1 = FWF[f % FWF.length];
  for (let i = 0; i < FWN; i++) { let a, b, c, q = o + i; if (art === 1) { const w = i / FWN * TAU, u = Math.sin(w) ** 3 * .94, v = (13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) / 17 + .12; a = u * Math.cos(dreh); b = v; c = -u * Math.sin(dreh); } else if (art === 2) { const w = i / FWN * TAU, k = i % 3 ? 1 : .55; a = Math.cos(w) * k; b = Math.sin(w * 3) * .12; c = Math.sin(w) * k; } else { b = 1 - 2 * (i + .5) / FWN; const w = i * 2.39996, k = Math.sqrt(1 - b * b); a = Math.cos(w) * k; c = Math.sin(w) * k; } const s = R * (art === 1 ? 1 : .86 + (i * 7 % 10) * .028); fwA.position.setXYZ(q, x, y, z); fwA.dir.setXYZ(q, a * s, b * s, c * s); _fc.set(C1[i % 4 === 0 ? 1 : 0]); fwA.color.setXYZ(q, _fc.r, _fc.g, _fc.b); fwA.t0.setX(q, G.t); }
  for (const k in fwA) fwA[k].needsUpdate = true; fwBis = G.t + 2.4; const d = Math.hypot(x - me.x, z - me.z); if (d < 160) { Klang.play('bumm', clamp(d * .45, 12, 34)); if (art) setTimeout(() => Klang.play('stern', 9), 350); }
}
function rakete(x, y, z, f = 0, art = 0, h = 17) { if (fRak.length > 9) return; fRak.push({ x, y, z, y0: y, h, f, art, t: 0 }); Klang.play('wusch', clamp(dist2({ x, z }, me) * .5, 3, 30)); }
function stepFeuerwerk(dt) {
  for (let i = fRak.length; i--;) { const r = fRak[i]; r.t += dt / 1.05; r.y = r.y0 + r.h * (1 - (1 - r.t) * (1 - r.t)); leuchte(r.x + Math.sin(r.t * 9) * .15, r.y, r.z, '#ffe2a0', 2, .9 - r.t * .5); if (Math.random() < .5) burst(r.x, r.y - .3, r.z, 1, ['#ffd166', '#ff9a4a'], .4, .7, -1, 1); if (r.t >= 1) { fRak.splice(i, 1); fwKnall(r.x, r.y, r.z, r.f, r.art); } }
  fwO.visible = G.t < fwBis; fwM.uniforms.t.value = G.t; if (!FEST || FEST.st !== 3) return; const T = G.abs % 1; if (T < .73 || dist2(me, FEST) > 150) return;
  const s = Math.floor(G.abs / .0034); if (s === fwSlot) return; const erst = fwSlot < 0; fwSlot = s; if (erst) return; const r = rng(G.seed + s * 131), n = T > .925 || r() < .22 ? 3 : r() < .75 ? 1 : 0, da = FEST; // beide sehen dasselbe
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = 13 + r() * 9, x = da.x + Math.cos(a) * d, z = da.z + Math.sin(a) * d, f = r() * 6 | 0, art = r() < .24 ? 1 : r() < .3 ? 2 : 0, h = 15 + r() * 9; setTimeout(() => { if (FEST === da && G.state === 'spiel') rakete(x, Math.max(H0(x, z), SEA), z, f, art, h); }, i * 420 + 10); }
}

// ===============================================================
// Die Spiele. me.fe: ich stehe an einer Bude { o: Ort, i: Platz, stufe }. Der Partner sieht das in meiner Anwesenheit.
// Wer gleich nochmal spielt und gut war, bekommt die nächste Stufe: schneller, schwerer, mehr Punkte.
// ===============================================================
const FSP = {}, FTEIL = {}, heimO = new WeakMap(), festPres = () => me.fe ? [me.fe.o, me.fe.i, me.fe.stufe, festRunde() ? 1 : 0] : null;
function heimOrt(p) { let o = heimO.get(p); if (!o) heimO.set(p, o = { id: 'h' + p.id, sp: FTEIL[p.t], x: p.x, y: p.y, z: p.z, r: p.r, haus: 1 }); return o; }
function festOrt(id) { if (FEST) for (const o of FEST.orte) if (o.id === id) return o; if (id[0] === 'h') { const p = St.pieces.get(id.slice(1)); if (p && FTEIL[p.t]) return heimOrt(p); } return null; }
const festBei = (h, id) => !!h.pres && Array.isArray(h.pres.fe) && h.pres.fe[0] === id, festHier = o => !!FS && FS.ort.id === o.id, festLaeuft = o => festHier(o) && !FS.fertig;
const festHaelt = () => !!me.fe && !(FSP[me.fe.sp].frei && FS && FS.ich && !FS.fertig && !FS.halt && FS.uhr > 0), festKlick = () => !!me.fe; // hält die Beine still, fängt den Schlag ab
// Was F an der Bude tut. undefined: alles wie immer
function festF() { if (!me.fe) return undefined; const o = festOrt(me.fe.o); if (!o || festLaeuft(o) || festHier(o) && FS.nach < 1.1) return null; return { s: 0, p: { x: me.x, y: me.y, z: me.z, tu: festStart }, a: ['mehr', festHier(o) ? 'Nochmal' : 'Los'] }; }
function festZiele(f) {
  if (FEST && FEST.st === 3) { for (const q of FEST.buden) if (q.b.tu && Math.abs(q.x - me.x) < 6 && Math.abs(q.z - me.z) < 6) { if (!q.fz) { const [x, z] = fWelt(q, ...q.b.vorn); q.fz = { x, y: q.y, z, tu: q.b.tu }; } q.fz.y = me.y; f(q.fz, 2.4, 1.8, ['mehr', q.b.n]); } for (const o of FEST.orte) festZielAn(o, f); }
  for (const p of St.pieces.values()) if (FTEIL[p.t] && Math.abs(p.x - me.x) < 9 && Math.abs(p.z - me.z) < 9) festZielAn(heimOrt(p), f);
}
const festPlatz = (o, i) => { const P = o.pl || (o.pl = FSP[o.sp].platz.map(([lx, lz]) => { const [x, z] = fWelt(o, lx, lz); return { x, y: o.y, z, tu: () => festHin(o) }; })); return P[i]; };
function festZielAn(o, f) { if (Math.abs(o.x - me.x) > 9 || Math.abs(o.z - me.z) > 9 || Math.abs(o.y - me.y) > 2.5) return; for (let i = 0; i < 2; i++) { const p = festPlatz(o, i); p.y = me.y; f(p, FSP[o.sp].weit || 2.2, 1.8, ['mehr', FNAME[o.sp]]); } }
function festHin(o) {
  if (me.fe || me.down || me.dead || me.sleep || G.kino) return; if (me.reit || me.mit) absitzen(); const d = FSP[o.sp]; let voll = 0, da = false, nahe = null; for (const h of G.heroes.values()) if (festBei(h, o.id)) { voll |= 1 << (h.pres.fe[1] & 1); da = true; } else if (!h.pres.fe && !h.pres.d && !h.pres.zz && dist2(h, o) < 16) nahe = h;
  let i = dist2(festPlatz(o, 0), me) <= dist2(festPlatz(o, 1), me) ? 0 : 1; if (voll & 1 << i) i ^= 1; if (voll & 1 << i) return UI.nein();
  me.fe = { o: o.id, i, sp: o.sp, stufe: 0, los: 0, weg: 0, warte: 0, zoom: G.zoom }; G.build = -1; me.em = 0; me.hk = null; festSetz(o, d, i); if (d.zoom !== undefined) G.zoom = d.zoom; Klang.play('plopp'); sendPres();
  if (festLaeuft(o)) return; if (da) return festStart(); if (nahe) { me.fe.warte = 7; Net.send({ k: 'fruf', o: o.id }); festSagt(festWirt(o), festWahl(o, 'zwei')); } else festStart();
}
function festSetz(o, d, i) { const [lx, lz, dr] = d.platz[i], [x, z] = fWelt(o, lx, lz); me.x = x; me.z = z; me.y = d.hoch !== undefined ? o.y + d.hoch : surfaceY(x, z) + .02; me.yaw = me.face = o.r * PI / 2 + dr; me.pitch = d.pitch || 0; me.vx = me.vz = me.vy = me.kx = me.kz = 0; me.fall = me.y; me.fe.x = x; me.fe.z = z; if (d.sitz) { me.em = 6; me.emt = 1e9; } }
function festGeh() { const f = me.fe; me.fe = null; if (!f) return; G.zoom = f.zoom; if (me.em === 6) me.em = 0; mouse.l = false; if (f.sp === 'quiz') { if (UI.panel === 'wahl') UI.close(); $('wahl').classList.remove('quiz'); } festZahl(); sendPres(); }
Net.on('fruf', (m, from) => { const o = festOrt(String(m.o)), h = G.heroes.get(from); if (!o || !h || me.fe || dist2(o, me) > 20) return; Klang.play('herz'); heartsAt(h.x, h.y + 2, h.z, 6); UI.blase([['herz']]); });
// Anpfiff: alle, die gerade an der Bude stehen, spielen mit. Drücken beide gleichzeitig, gilt der kleinere Startwert
function festStart() {
  const o = me.fe && festOrt(me.fe.o); if (!o || festLaeuft(o)) return; if (!o.haus && (!FEST || FEST.st !== 3)) return UI.nein(); me.fe.warte = 0; const L = [[Net.me, me.name, me.fe.i]]; let stufe = me.fe.stufe; for (const h of G.heroes.values()) if (festBei(h, o.id) && L.length < 2) { L.push([h.id, h.pres.n || 'Partner', h.pres.fe[1] & 1]); stufe = Math.max(stufe, h.pres.fe[2] | 0); }
  const d = FSP[o.sp], m = { k: 'fs', o: o.id, s: Math.random() * 1e9 | 0, L, f: stufe, x: d.vorab ? d.vorab(L) : 0 }; festBeginn(m); Net.send(m);
}
Net.on('fs', m => { if (Array.isArray(m.L) && m.L.every(Array.isArray)) festBeginn(m); });
function festBeginn(m) {
  const o = festOrt(String(m.o)); if (!o || G.state !== 'spiel') return; const ich = !!me.fe && me.fe.o === o.id && m.L.some(q => q[0] === Net.me); if (!ich && (me.fe || dist2(o, me) > 45)) return; if (festLaeuft(o) && FS.uhr < 0 && FS.saat < m.s) return; // seiner galt schon
  const wdh = festHier(o), d = FSP[o.sp], w = festWirt(o), L = m.L.slice(0, 2).map(([id, n, i]) => ({ id, n: String(n).slice(0, 16), i: i & 1, weg: 0 })); festAus(); if (ich) me.fe.warte = 0; if (L.length < 2) { const k = d.gegner ? d.gegner(clamp(m.f | 0, 0, 9)) : w || 'rosa'; L.push({ id: 'npc', n: (NPC[k] || WAECHTER[k]).n, k, i: 1 - L[0].i, weg: 0 }); }
  FS = { ort: o, sp: o.sp, d, saat: m.s >>> 0, stufe: clamp(m.f | 0, 0, 9), L, P: {}, x: m.x, uhr: wdh ? -1.9 : -2.7, r: rng(m.s >>> 0), fertig: false, nach: 0, ich, wirt: w, duo: L[1].id !== 'npc' }; for (const q of L) FS.P[q.id] = 0; d.start(FS); festZahl();
}
function festAus() { if (FS && FS.d.aus) FS.d.aus(FS); FS = null; festZahl(); }
function festPunkte(S, p) { if (!S.ich || S.fertig) return; S.P[Net.me] = p; Net.send({ k: 'fp', s: S.saat, p }); }
Net.on('fp', (m, from) => { if (FS && FS.saat === m.s && from in FS.P) FS.P[from] = +m.p || 0; }); Net.on('fh', (m, from) => { if (FS && FS.saat === m.s && FS.L.some(q => q.id === from)) FS.d.msg(FS, m, from); });
const festMelde = (S, o) => Net.send({ k: 'fh', s: S.saat, ...o }), festIch = S => S.L.find(q => q.id === Net.me) || S.L[0], festDer = S => { const a = festIch(S); return S.L.find(q => q !== a); }, festFort = q => q.weg > 2.5; // kurze Aussetzer zählen nicht
function festSchau(S, raw) { for (const q of S.L) { if (q.id === 'npc') continue; const h = G.heroes.get(q.id), da = q.id === Net.me ? !!me.fe && me.fe.o === S.ort.id : !!h && festBei(h, S.ort.id); q.weg = da ? 0 : q.weg + raw; } }

// ---- Anzeige: links ich, rechts der andere, in der Mitte die Zeit. Mehr nicht
let festE = null, festEK = ''; const huepf = e => { if (e.animate) e.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 190, easing: 'ease-out' }); };
function festZahl() {
  if (!festE) { festE = el('div'); festE.id = 'festz'; for (let i = 0; i < 3; i++) festE.append(el('div')); festE.hidden = true; for (const i of [0, 2]) festE.children[i].append(el('span'), el('b')); $('hud').append(festE); }
  const S = FS; $('hud').classList.toggle('fsp', !!me.fe); $('hud').classList.toggle('fsk', !!me.fe && !!FSP[me.fe.sp].cam); const an = !!S && (S.ich || dist2(S.ort, me) < 12) && !(S.fertig && S.nach > 9); if (festE.hidden === an) festE.hidden = !an; if (!an) { festEK = ''; return; }
  const a = festIch(S), b = festDer(S), t = S.uhr < 0 ? Math.ceil(-S.uhr) : S.fertig ? '' : S.d.uhr ? S.d.uhr(S) : Math.max(0, Math.ceil(S.d.dauer - S.uhr)), wa = S.d.zeig ? S.d.zeig(S, a) : S.P[a.id], wb = S.d.zeig ? S.d.zeig(S, b) : S.P[b.id], key = `${a.n}|${wa}|${b.n}|${wb}|${t}|${S.uhr < 0}`; if (key === festEK) return; festEK = key;
  const [l, m, r] = festE.children; for (const [e, n, w] of [[l, a.n, wa], [r, b.n, wb]]) { e.firstChild.textContent = n; if (e.lastChild.textContent !== String(w)) { e.lastChild.textContent = w; huepf(e.lastChild); } } if (m.textContent !== String(t)) { m.textContent = t; if (S.uhr < 0) { huepf(m); Klang.play('plopp'); } } m.className = S.uhr < 0 ? 'vor' : ''; m.dataset.s = S.stufe ? `Stufe ${S.stufe + 1}` : '';
}

// ---- Schluss: Sieger, Bestwert, Marken, ein Spruch dazu
function festSchluss(S) {
  S.fertig = true; S.nach = 0; if (S.d.schluss) S.d.schluss(S); festZahl(); const a = festIch(S), b = festDer(S), p = S.P[a.id], q = S.P[b.id], fort = festFort(b), sp = S.sp; if (!S.ich || !me.fe || me.fe.o !== S.ort.id) return;
  const wert = S.d.wert ? S.d.wert(S) : p, alt = festBest(sp, me.name), rek = wert > alt, gew = p >= q || fort; if (rek) { const k = festWer(me.name); gl(`fest.b.${sp}.${k}`, wert, 2); if (((Gl.fest || {}).n || {})[k] !== me.name) gl('fest.n.' + k, me.name); }
  me.fe.stufe = clamp(S.stufe + (S.d.gut(S) ? 1 : -1), 0, 9); const marken = S.ort.haus || wert <= 0 && !S.d.trost ? 0 : 2 + (gew ? 1 : 0) + (S.duo && !fort ? 1 : 0) + (rek && alt ? 1 : 0) + (S.stufe >> 1); if (marken) give({ fmarke: marken }); me.stat.festsp = st('festsp') + 1;
  const [T, U] = S.d.titel ? S.d.titel(S, a, b) : [p === q && !fort ? 'Unentschieden' : gew ? S.duo ? `${a.n} gewinnt` : 'Gewonnen' : S.duo ? `${b.n} gewinnt` : 'Knapp daneben', '']; UI.gross(T, rek ? `Neuer Bestwert: ${wert}` : U); Klang.play(gew || rek ? 'sieg' : 'quest');
  const w = gew ? me : G.heroes.get(b.id); if (w) for (let i = 0; i < 4; i++) burst(w.x, w.y + 2, w.z, 11, FWF[i], 3.4, 1, 3, 5); if (!S.ort.haus && (rek || S.duo && S.d.gut(S))) { const [x, z] = fWelt(S.ort, 0, -4.5); rakete(x, S.ort.y + 1, z, S.saat % 6, S.duo ? 1 : 0, 13); }
  const v = S.duo && !fort ? p === q ? 'gleich' : 'paar' : rek && alt ? 'rekord' : gew ? 'gut' : 'schlecht'; if (!S.d.stumm) setTimeout(() => { if (FS === S) festSagt(S.wirt, festWahl(S.ort, v, S.saat).replaceAll('{A}', gew ? a.n : b.n).replaceAll('{B}', gew ? b.n : a.n)); }, 1300);
}

// ---- Was sie dazu sagen
const FSPRUCH = {
  rosa: { zwei: ['Na, wo bleibt denn der andere? Zu zweit schmeckt alles besser.'], gut: ['Das hast du fein gemacht. Iss was.', 'Emil hätte das nie geschafft. Sag es ihm nicht.'], schlecht: ['Macht nichts, Schätzchen. Ich zähle nur die schönen Treffer.', 'Dabei sein ist alles. Hat der Letzte auch gesagt.'], paar: ['{A} gewinnt! {B} darf dafür den Kuchen anschneiden.', 'Nicht schmollen, {B}. Das gibt Falten, ich weiß, wovon ich rede.', 'Ich will ja nicht petzen, aber {A} hat vorher heimlich geübt.'], gleich: ['Gleich viel! Wie zwei Socken aus derselben Wäsche.'], rekord: ['Das hänge ich mir in die Küche!'] },
  bruno: { zwei: ['Hrm. Allein ist das Training. Hol den anderen.'], gut: ['Hrm. Nicht schlecht. Sag ich selten.', 'Sauber. Fast wie geschmiedet.'], schlecht: ['Hrm. Das Werkzeug war schuld. Ist es immer.', 'Mehr Schulter. Weniger Hoffnung.'], paar: ['{A} gewinnt. {B} hat stark geguckt.', 'Kopf hoch, {B}. Ich mach dir einen Trostpreis. Aus Eisen.', 'Hrm. {A} vorn. Ich hatte auf {B} gewettet.'], gleich: ['Gleichstand. Hrm. Keiner spült ab.'], rekord: ['Hrm! Das kommt auf die Tafel.'] },
  pip: { zwei: ['Pssst! Einer allein ist doch langweilig! Hol Verstärkung!'], gut: ['Hast du das gesehen? Ich hab das gesehen!', 'Die Hühner klatschen! Also, sie flattern. Das zählt!'], schlecht: ['Das Wolli da hinten fand dich trotzdem super.', 'Knapp! Also so mittelknapp!'], paar: ['{A} gewinnt! {B} kriegt ein Küken zum Trösten. Nur zum Halten!', 'Sarrak verliert auch dauernd gegen mich, {B}. Man gewöhnt sich dran!', '{A}! {A}! {A}! Entschuldige, {B}. {B}! {B}!'], gleich: ['Gleich viele Punkte! Das ist wie Zwillinge, nur mit Punkten!'], rekord: ['Rekord! Ich sag das jetzt allen Tieren!'] },
  fina: { zwei: ['Zu zweit beißen sie besser. Alte Regel.'], gut: ['Guter Fang.', 'Ruhige Hand. Selten.'], schlecht: ['War ein kleiner. Wirf ihn zurück.', 'Morgen ist auch noch Ebbe.'], paar: ['{A} hat den dickeren Fisch. {B} hat die bessere Ausrede.', 'Punkt für {A}. {B} rudert heute heim.', '{B} war knapp dran. So knapp wie der Herzfisch und ich.'], gleich: ['Unentschieden. Wie das Meer und ich.'], rekord: ['So einen hab ich hier noch nicht gesehen.'] },
  mira: { zwei: ['Die Karten sagen: zwei. Eine Karte sagt auch: Pilzsuppe.'], gut: ['Das stand so in den Sternen. Ich hab nur nichts gesagt.', 'Spürst du das? Das ist Talent. Oder Zugluft.'], schlecht: ['Die Runen sagen: nochmal.', 'Du hast in einem anderen Leben gewonnen. Ganz sicher.'], paar: ['{A} gewinnt. {B} hat dafür die schönere Aura.', 'Ich wusste, dass {A} gewinnt. Seit gestern. Es war sehr schwer, still zu sein.', 'Sollen wir {A} in einen Frosch verwandeln, {B}? Nur kurz?'], gleich: ['Gleichstand. Die Sterne konnten sich nicht entscheiden.'], rekord: ['Das hat nicht mal meine Kugel kommen sehen.'] },
  theo: { zwei: ['Allein ist es stiller. Aber zu zweit ist es ein Fest.'], gut: ['Darüber wird man ein Lied schreiben. Ein kurzes.', 'Ignar hat geklatscht. Es ist jetzt etwas wärmer hier.'], schlecht: ['Auch darüber gibt es Lieder. Traurige.', 'Ein edler Versuch. Ich notiere: edel.'], paar: ['{A} siegt. Strophe zwei handelt von {B} und viel Tapferkeit.', 'So fiel {B}. So stieg {A}. So wurde es Zeit für ein Getränk.', 'Sag mal, {B}, was reimt sich auf knapp verloren?'], gleich: ['Zwei Helden, ein Ergebnis. Schwer zu reimen.'], rekord: ['Das bekommt eine eigene Strophe.'] },
  emil: { zwei: ['Zwanzig Jahre hab ich allein gespielt. Glaub mir: hol den anderen.'], gut: ['Das erinnert mich an mich. Nur besser.', 'Da unten hätte ich dich gut brauchen können.'], schlecht: ['Ich hab mich auch mal verlaufen. Zwanzig Jahre lang.', 'Links war es. Oder rechts. Eins von beiden.'], paar: ['{A} gewinnt. Trag es mit Fassung, {B}. Und den Kuchen gleich mit.', 'Rosa sagt, {A} war besser. Ich sage lieber nichts.', '{B} war schneller beim Verlieren. Das zählt auch.'], gleich: ['Unentschieden. So habe ich Rosa kennengelernt.'], rekord: ['Das schreibe ich in einen Brief!'] }
};
function festWahl(o, art, s) { const q = FSPRUCH[festWirt(o)]; return q ? q[art][(s ?? Math.random() * 99 | 0) % q[art].length] : ''; }
// Beim Plaudern im Dorf (ui.js): Vorfreude, und wer an wessen Bestwert knabbert
const FVORHER = { rosa: ['Morgen ist Inselfest! Drei Bleche Kuchen, und ich habe erst zwei Hände.', 'Heute ist Inselfest! Der Kuchen ist fertig. Der meiste jedenfalls.'], bruno: ['Hrm. Buden bis morgen. Wer die Nägel gezählt hat, war betrunken.', 'Hrm. Heute Abend wird gefeiert. Die Buden halten. Meistens.'], pip: ['Morgen ist Fest! Ich hab den Hühnern Schleifen umgebunden. Alle weg. Die Schleifen auch.', 'Heute ist Fest! Heute! Ich hab gar nicht geschlafen!'], fina: ['Morgen Fest. Ich bringe Fisch. Sagt es nicht den Fischen.', 'Heute Fest. Mein einziges gutes Hemd riecht nach Sardine.'], mira: ['Morgen wird gefeiert. Es wird nicht regnen. Ich habe nachgefragt.', 'Heute Nacht wird gefeiert. Die Sterne haben sich schick gemacht.'], theo: ['Morgen singe ich auf dem Fest. Ihr seid gewarnt.', 'Heute Abend singe ich. Ignar hat Ohrstöpsel. In Größe Drache.'], emil: ['Morgen ist Inselfest. Rosa hat mir zwanzig verpasste Tänze ausgerechnet.', 'Heute tanze ich mit Rosa. Zwanzig Mal. Sie hat eine Liste.'] };
function festSatz(k) {
  const B = FEST; if (!B || !FVORHER[k] || UI.nt % 2) return null; if (B.st < 3) return FVORHER[k][B.st - 1]; const h = [...G.heroes.values()][0]; if (!h) return null;
  const L = Object.keys(FSP).map(s => [s, festBest(s, me.name), festBest(s, h.pres.n)]).filter(q => q[1] !== q[2]); if (!L.length) return null; const [s, a, b] = L[(tagNr() + (UI.nt >> 1)) % L.length]; return a < b ? `${FNAME[s]}: ${h.pres.n} steht bei ${b}, du bei ${a}. Ich sage das nur so.` : `${FNAME[s]}: Du führst mit ${a}. Bei ${h.pres.n} steht ${b || 'noch nichts'}. Nicht zu laut freuen.`;
}

// ---- In der Hand: Korkgewehr und Holzhammer. Die Haltung kommt nach animHero oben drauf
const FHAND = {
  flinte: () => merge([[cyl(.035, .04, .75, 8), '#8b8896', at(0, .5, 0)], [box(.09, .5, .12), '#8a5638', at(0, .08, -.02)], [box(.08, .34, .17), '#7a4a30', at(0, -.24, -.06, -.25)], [cyl(.05, .05, .1, 8), FROT, at(0, .87, 0)], [cyl(.03, .03, .06, 6), '#e0b47a', at(0, .94, 0)]], true),
  hammer: () => merge([[cyl(.045, .05, 1.35, 7), '#a5713f', at(0, .55, 0)], [cyl(.2, .2, .56, 10), '#c98a52', at(0, 1.22, 0, PI / 2)], [cyl(.215, .215, .08, 10), FROT, at(0, 1.22, .2, PI / 2)], [cyl(.215, .215, .08, 10), FROT, at(0, 1.22, -.2, PI / 2)]], true)
}, fHandG = {};
function festHand(o, art) { if (!o) return; if (o.fhA !== art) { if (o.fhM) o.fhM.parent && o.fhM.parent.remove(o.fhM); o.fhM = null; o.fhA = art; if (FHAND[art]) { o.fhM = new THREE.Mesh(fHandG[art] || (fHandG[art] = FHAND[art]()), toolMat); o.fhM.rotation.x = art === 'flinte' ? 1.75 : 0; o.fhM.castShadow = true; o.hand.add(o.fhM); } else if (!art && o.held) o.held.visible = true; } if (art && o.held) o.held.visible = false; }
function festFigur(o, fe, pitch, wer) { // fe: [Ort, Platz] oder null
  const ort = fe && festOrt(String(fe[0])), d = ort && FSP[ort.sp]; if (!o || !d && !o.fhA) return; festHand(o, d ? d.hand || 'leer' : null); if (d && d.pose) d.pose(o, pitch, wer, ort);
}

// ===============================================================
// Schießbude. 45 Sekunden, sechs Korken im Rohr. Jeder Treffer ohne Fehlschuss dazwischen macht den nächsten wertvoller,
// sechs von sechs vergolden die nächste Ladung. Enten sind sicher, Sterne sind schnell, das Herz gehört beiden: erst wenn
// auch der andere trifft, zahlt es. Und auf Oma Rosa schießt man nicht.
// ===============================================================
const FZART = { ente: [1, .36], hase: [2, .34], stern: [5, .27], herz: [8, .34], rosa: [-5, .33] }, FREIHE = [[1.42, -.55], [2.1, -1.2], [2.78, -1.85]], FZGEO = {
  ente: () => [[ball(.27, 9, 7), '#ffd23c', at(0, 0, 0, 0, 0, 0, 1.2, .78, .4)], [ball(.16, 8, 6), '#ffdc5e', at(.22, .27, 0, 0, 0, 0, 1, 1, .5)], [cone(.07, .18, 5), '#ff8a3a', at(.41, .25, 0, 0, 0, -PI / 2, 1, 1, .6)], [cone(.13, .24, 4), '#f0b82c', at(-.32, .1, 0, 0, 0, .9, 1, 1, .4)], [ball(.03, 6, 5), DARK, at(.26, .32, .08)], [ball(.03, 6, 5), DARK, at(.26, .32, -.08)]],
  hase: () => [[ball(.24, 9, 7), '#f3ece4', at(0, -.02, 0, 0, 0, 0, 1.25, .85, .4)], [ball(.15, 8, 6), '#fff', at(.25, .18, 0, 0, 0, 0, 1, 1, .5)], [cap(.045, .2), '#fff', at(.17, .42, .03, 0, 0, .3)], [cap(.045, .2), '#ffc4cf', at(.27, .43, -.03, 0, 0, .1)], [ball(.09, 7, 5), '#fff', at(-.32, .06, 0, 0, 0, 0, 1, 1, .6)], [ball(.028, 6, 5), DARK, at(.3, .22, .08)], [ball(.028, 6, 5), DARK, at(.3, .22, -.08)]],
  stern: () => [...[0, 1, 2, 3, 4].map(i => [cone(.13, .32, 4), i % 2 ? '#ffd23c' : '#ffe27a', at(Math.sin(i * 1.257) * .17, Math.cos(i * 1.257) * .17, 0, 0, 0, -i * 1.257, 1, 1, .45)]), [ico(.15, 0), '#fff3b0', at(0, 0, 0, 0, 0, 0, 1, 1, .7)]],
  herz: () => [[heartGeo(.3), '#ff4f72', at(0, 0, 0)], [ball(.05, 6, 5), '#ffd1dc', at(-.15, .14, .1)]],
  rosa: () => [[cyl(.36, .36, .06, 14), '#ffe3c4', at(0, 0, -.05, PI / 2)], [ball(.2, 10, 8), SKIN, at(0, -.02, .03, 0, 0, 0, 1, 1, .5)], [ball(.21, 9, 7), '#eceaf0', at(0, .08, -.005, 0, 0, 0, 1.05, .85, .45)], [ball(.09, 8, 6), '#eceaf0', at(0, .29, 0)], [ball(.05, 6, 5), '#ff9f8a', at(-.11, -.07, .1)], [ball(.05, 6, 5), '#ff9f8a', at(.11, -.07, .1)], [ball(.024, 6, 5), DARK, at(-.07, .01, .13)], [ball(.024, 6, 5), DARK, at(.07, .01, .13)], [box(.42, .1, .06), '#d9789a', at(0, -.24, .02)]]
};
let fZiel = null; function festZielNetz() { if (fZiel) return fZiel; const g = new THREE.Group(), N = {}; for (const k in FZGEO) { const m = N[k] = new THREE.InstancedMesh(merge(FZGEO[k](), true), toolMat, 14); m.frustumCulled = false; m.count = 0; g.add(m); } const k = N.kork = new THREE.InstancedMesh(merge([[cyl(.034, .028, .085, 7), '#fff']], true), new THREE.MeshLambertMaterial({ vertexColors: true }), 40); k.frustumCulled = false; k.count = 0; for (let i = 0; i < 40; i++) k.setColorAt(i, C('#dba869')); g.add(k); g.visible = false; scene.add(g); return fZiel = { g, N, ort: null }; }
function schussPlan(saat, f) { // welche Ziele wann kommen, für beide gleich
  const r = rng(saat), L = [], dir = [0, 1, 2].map(() => r() < .5 ? -1 : 1), v = 1 + f * .1; for (let t = .15, i = 0; t < 43; t += (.56 + r() * .3) / (1 + f * .05), i++) { const q = r(), k = i % 9 === 6 ? 'herz' : q < .1 + f * .012 ? 'rosa' : q < .19 + f * .015 ? 'stern' : q < .5 + f * .03 ? 'hase' : 'ente', row = k === 'ente' ? 0 : k === 'stern' ? 2 : k === 'hase' ? 1 : 1 + (r() < .5); L.push({ k, row, t0: t, D: { ente: 4.6, hase: 3.3, stern: 2.1, herz: 5, rosa: 4.2 }[k] * (.86 + r() * .3) / v, dir: dir[row], wob: f > 1 && k !== 'ente' ? .12 + .02 * f : k === 'hase' ? .07 : 0, ph: r() * TAU, weg: 0, h: null }); } return L;
}
const _fz = { x: 0, y: 0, z: 0 }; function schussOrt(q, t) { const u = (t - q.t0) / q.D; if (u <= 0 || u >= 1) return null; const [y, z] = FREIHE[q.row]; _fz.x = q.dir * (u * 2 - 1) * 2.35; _fz.y = y + (q.k === 'ente' ? Math.sin(t * 3 + q.ph) * .05 : q.wob * Math.abs(Math.sin(t * 5 + q.ph))) + (q.k === 'herz' ? Math.sin(t * 2.4 + q.ph) * .1 : 0); _fz.z = z; return _fz; }
function schussMal(o, L, t, S) {
  const F = festZielNetz(), N = F.N; if (F.ort !== o) { F.ort = o; F.g.position.set(o.x, o.y, o.z); F.g.rotation.y = o.r * PI / 2; } F.g.visible = true; F.t = G.t; for (const k in N) N[k].count = 0;
  for (const q of L) { if (q.t0 > t) break; const p = schussOrt(q, t); if (!p || q.weg && t - q.weg > .4) continue; const m = N[q.k]; if (m.count > 13) continue; const f = q.weg ? Math.min(1, (t - q.weg) / .16) : 0, gl = q.k === 'herz' && q.h ? 1.25 + Math.sin(t * 16) * .14 : 1, kipp = q.k === 'stern' ? Math.sin(t * 6) * .3 : q.k === 'hase' ? Math.sin(t * 10 + q.ph) * .12 : 0; m.setMatrixAt(m.count++, _m.compose(_v.set(p.x, p.y - f * .1, p.z - f * .12), _q.setFromEuler(_e.set(-f * 1.5, q.dir < 0 && q.k !== 'rosa' ? PI : 0, kipp)), _s.setScalar(gl))); }
  if (S) { const m = N.kork, gold = C('#ffd23c'), norm = C('#dba869'); for (const a of S.L) { const n = a.id === Net.me ? S.kork : 6, x = S.d.platz[a.i][0]; for (let j = 0; j < n && m.count < 14; j++) { m.setColorAt(m.count, a.id === Net.me && S.gold ? gold : norm); m.setMatrixAt(m.count++, _m.compose(_v.set(x + .55 + j * .1, 1.045, 2.02 + (j & 1) * .06), _q.identity(), _s.setScalar(1.25))); } } for (let i = S.fl.length; i--;) { const f = S.fl[i], u = (S.uhr - f.t) / .11; if (u >= 1 || m.count > 38) { S.fl.splice(i, 1); continue; } m.setColorAt(m.count, norm); m.setMatrixAt(m.count++, _m.compose(_v.set(lerp(f.a[0], f.b[0], u), lerp(f.a[1], f.b[1], u), lerp(f.a[2], f.b[2], u)), _q.setFromAxisAngle(_s.set(1, 0, 0), -PI / 2), _s.setScalar(1.7))); } m.instanceColor.needsUpdate = true; }
  for (const k in N) if (N[k].count) N[k].instanceMatrix.needsUpdate = true;
}
FNAME.schuss = 'Schießbude'; FSP.schuss = {
  dauer: 45, platz: [[-1.05, 2.95, PI], [1.05, 2.95, PI]], pitch: .06, zoom: 2, hand: 'flinte', gut: S => S.P[Net.me] >= 40 + S.stufe * 22,
  start(S) { S.z = schussPlan(S.saat, S.stufe); S.kork = 6; S.lade = 0; S.serie = 0; S.reihe = 0; S.gold = 0; S.fl = []; S.cd = 0; if (!S.duo) { const b = festBest('schuss', me.name); S.ziel = Math.round(Math.max(26, b * .82) * (.82 + S.r() * .36)); } },
  step(S, raw) {
    S.cd -= raw; if (S.lade > 0 && (S.lade -= raw) <= 0) { S.kork = 6; S.gold = S.reihe >= 6 ? 1 : 0; S.reihe = 0; Klang.play(S.gold ? 'stern' : 'bau', 6); } if (S.uhr > 0 && !S.fertig && !S.duo) S.P.npc = Math.floor(S.ziel * Math.min(1, S.uhr / 44) ** 1.15);
    if (S.ich && S.uhr > 0 && S.uhr < 45 && !UI.panel && (mouse.l || fKlick) && S.cd <= 0 && S.kork > 0) this.schuss(S); schussMal(S.ort, S.z, Math.max(0, S.uhr), S);
  },
  schuss(S) {
    S.cd = .25; S.kork--; if (!S.kork) S.lade = .95; const o = S.ort, c = Math.cos(o.r * PI / 2), s = Math.sin(o.r * PI / 2), dx = aimO.x - o.x, dz = aimO.z - o.z, X = dx * c - dz * s, Z = dx * s + dz * c, Y = aimO.y - o.y, ax = aimD.x * c - aimD.z * s, az = aimD.x * s + aimD.z * c, ay = aimD.y; let b = -1, bz = -9;
    for (let i = 0; i < S.z.length; i++) { const q = S.z[i]; if (q.t0 > S.uhr) break; if (q.weg || q.h && S.duo && q.h === Net.me) continue; const p = schussOrt(q, S.uhr); if (!p || p.z < bz) continue; const t = (p.z - Z) / (az || -1e-6); if (t < 0) continue; const ex = X + ax * t - p.x, ey = Y + ay * t - p.y; if (Math.hypot(ex, ey) < FZART[q.k][1]) { b = i; bz = p.z; } }
    me.pitch += .012; Klang.play('bogen'); const px = this.platz[me.fe.i][0], t = (-2.3 - Z) / (az || -1e-6), ziel = b >= 0 ? (() => { const p = schussOrt(S.z[b], S.uhr); return [p.x, p.y, p.z]; })() : [clamp(X + ax * t, -2.4, 2.4), clamp(Y + ay * t, 1, 3.4), -2.3]; S.fl.push({ t: S.uhr, a: [px + .15, 1.35, 2.3], b: ziel });
    if (b < 0) { S.serie = S.reihe = 0; const [x, z] = fWelt(o, ziel[0], ziel[2]); burst(x, o.y + ziel[1], z, 3, ['#8fa0b8'], 1, .6); Klang.play('holz', 9); return; } this.treffer(S, b, Net.me); festMelde(S, { i: b });
  },
  treffer(S, i, wer) {
    const q = S.z[i], ich = wer === Net.me; if (!q) return; const p = schussOrt(q, S.uhr) || _fz, [x, z] = fWelt(S.ort, p.x, p.z), y = S.ort.y + p.y, W = FZART[q.k][0], mal = 1 + Math.min(3, S.serie / 6 | 0), plus = (n, k) => { const v = n > 0 ? n * k * (S.gold ? 2 : 1) : n; festPunkte(S, Math.max(0, S.P[Net.me] + v)); UI.zahl(x, y + .35, z, (v > 0 ? '+' : '') + v, v < 0 ? 'ich' : k > 1 || S.gold ? 'krit' : ''); };
    if (!ich) { const a = S.L.find(q => q.id === wer); if (a) S.fl.push({ t: S.uhr, a: [this.platz[a.i][0], 1.35, 2.3], b: [p.x, p.y, p.z] }); }
    if (q.k === 'herz') { if (!q.h) { q.h = wer; burst(x, y, z, 8, ['#ff8fb0', '#fff'], 1.6, .8); Klang.play('herz', 4); if (ich) S.serie++, S.reihe++; return; } if (S.duo && q.h === wer || q.weg) return; q.weg = S.uhr; if (ich) S.serie++, S.reihe++; if (S.ich) plus(W, mal); heartsAt(x, y, z, 7); burst(x, y, z, 22, ['#ff4f72', '#ffd1dc', '#fff'], 3, 1); Klang.play('perfekt'); return; }
    if (!q.weg) q.weg = S.uhr; if (q.k === 'rosa') { burst(x, y, z, 8, ['#d9789a', '#fff'], 2, .8); Klang.play('nein'); if (ich) { S.serie = S.reihe = 0; plus(W, 1); if (S.wirt === 'rosa' || Math.random() < .5) festSagt('rosa', ['Das war ich, Schätzchen.', 'Au. Ich habe das gesehen.', 'Kein Kuchen für dich. Also, weniger Kuchen.'][S.serie0 = ((S.serie0 | 0) + 1) % 3]); } return; }
    burst(x, y, z, q.k === 'stern' ? 18 : 8, q.k === 'stern' ? ['#ffd23c', '#fff6c0'] : q.k === 'hase' ? ['#fff', '#ffc4cf'] : ['#ffd23c', '#fff'], 2.4, .8); Klang.play(q.k === 'stern' ? 'stern' : 'treffer', 5); if (ich) { S.serie++; S.reihe++; plus(W, 1 + Math.min(3, S.serie / 6 | 0)); }
  },
  msg(S, m, wer) { this.treffer(S, m.i | 0, wer); }, aus() { },
  pose(o, pitch) { o.aR.rotation.set(-1.42 - pitch, 0, -.05); o.aR.f.rotation.x = -.05; o.aL.rotation.set(-1.25 - pitch, 0, -.55); o.aL.f.rotation.x = -.3; o.body.rotation.y = -.12; }
};
// Spielt keiner, ziehen die Enten trotzdem ihre Runden
const fDemo = { L: null }; function schussDemo() { if (fZiel && fZiel.t !== G.t) fZiel.g.visible = false; if (FS && FS.sp === 'schuss') return; const o = festNaechst('schuss', 26); if (!o) return; if (!fDemo.L) fDemo.L = schussPlan(7, 0).filter(q => q.k === 'ente' || q.k === 'hase' || q.k === 'stern'); schussMal(o, fDemo.L, G.t % 43, null); }
const fHeim = []; // eigene Spielgeräte in der Welt, alle halbe Sekunde neu gesucht

// ===============================================================
// Hau den Lukas. Das Licht läuft den Turm hinauf und herunter, wer loslässt, schlägt. Ganz oben hängt die Glocke:
// Wer sie trifft, darf gleich nochmal, nur läuft das Licht dann schneller und jede Glocke der Kette zählt mehr.
// Wer lange ausholt, schlägt mit voller Wucht: trifft doppelt, verfehlt kläglich. Drei Patzer hat jeder.
// ===============================================================
const lukasLicht = (saat, k, f, t) => { const T = 1.55 * .89 ** k * .95 ** f, n = Math.floor(t / T), u = 1 - Math.abs(t / T % 1 * 2 - 1), falsch = n > 0 && k + f > 1 && (Math.imul(saat + n * 7919, 2654435761) >>> 0) % 100 < 22 + 4 * f; return u ** 1.7 * (falsch ? .72 : 1); }; // ab der zweiten Glocke dreht es manchmal zu früh um
let fLuk = null; function lukasNetz() { if (fLuk) return fLuk; const g = new THREE.Group(), l = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.1, 0), new THREE.MeshBasicMaterial(), 24), p = new THREE.Mesh(merge([[cyl(.13, .13, .16, 8), '#ffce4a', at(0, 0, 0, PI / 2)], [heartGeo(.07), '#ff5d78', at(0, 0, .1)]], true), toolMat); l.frustumCulled = false; for (let i = 0; i < 24; i++) { l.setMatrixAt(i, _m.makeTranslation(i % 2 ? .36 : -.36, .75 + (i >> 1) * .36, .14)); l.setColorAt(i, C('#fff')); } p.position.z = .2; g.add(l, p); g.visible = false; scene.add(g); return fLuk = { g, l, p, ort: null, t: -1 }; }
const LUKF = ['#6fd0c8', '#7fd89a', '#8fe07a', '#c4dc5a', '#ffd23c', '#ffc23c', '#ffa93c', '#ff943c', '#ff7a4a', '#ff6158', '#ff5070', '#ff3f88']; function lukasMal(o, h, puck, voll) { const F = lukasNetz(); if (F.ort !== o) { F.ort = o; F.g.position.set(o.x, o.y, o.z); F.g.rotation.y = o.r * PI / 2; } F.g.visible = true; F.t = G.t; const n = h * 12; for (let i = 0; i < 24; i++) { const e = i >> 1, k = voll ? .35 + .65 * (Math.sin(G.t * 18 + e) > 0) : e < n ? e > n - 2 ? 1 : .5 : .16; _fc.set(LUKF[e]).multiplyScalar(k); F.l.setColorAt(i, _fc); } F.l.instanceColor.needsUpdate = true; F.p.position.y = .72 + puck * 4.15; if (h > .05 && !voll) { const [x, z] = fWelt(o, 0, .3); leuchte(x, o.y + .75 + Math.min(11, n) * .36, z, LUKF[Math.min(11, n | 0)], 2.4, .55); } }
FNAME.lukas = 'Hau den Lukas'; FSP.lukas = {
  dauer: 200, platz: [[-1.05, 1.1, PI / 2], [1.05, 1.1, -PI / 2]], hoch: .08, blick: 0, hand: 'hammer', gut: S => S.P[Net.me] >= 210 + S.stufe * 45, cam: [2.7, 2.2, 7.6, .1, 3.15, 0, 54], zeig: (S, q) => S.P[q.id], uhr: S => S.fertig ? '' : 'I'.repeat(Math.max(0, S.rest[S.dran])) || '·',
  start(S) { S.dran = S.L[0].id === Net.me || !S.duo ? 0 : S.L.findIndex(q => q.id === S.L[0].id); S.rest = [3, 3]; S.kette = 0; S.nr = 0; S.tz = 0; S.pause = 0; S.halt0 = 0; S.puck = null; S.hieb = {}; S.hoch = {}; S.b = festBest('lukas', me.name); },
  step(S, raw) {
    const q = S.L[S.dran], ich = q.id === Net.me, da = S.uhr > 0 && !S.fertig; let puck = 0, h = 0; if (S.puck) { const t = S.uhr + S.nach - S.puck.t, v = S.puck.v / 100, a = .16 + v * .34; puck = t < .1 ? 0 : t < .1 + a ? v * Math.sin((t - .1) / a * PI / 2) : Math.max(0, v * (1 - ((t - .1 - a) / (.3 + v * .3)) ** 2)); if (S.puck.g && !S.puck.k && t > .1 + a) { S.puck.k = 1; this.glocke(S); } }
    if (da && S.pause > 0 && (S.pause -= raw) <= 0) { S.tz = 0; S.halt0 = 0; }
    if (da && S.pause <= 0) {
      S.tz += raw; h = lukasLicht(S.saat + S.nr * 31, S.kette, S.stufe, S.tz); if (festFort(q)) { S.rest[S.dran] = 0; return this.weiter(S); }
      if (ich && !UI.panel) { const u = mouse.l; if ((u || fKlick) && !S.halt0) { S.halt0 = S.tz || .001; festMelde(S, { h: 1 }); S.hoch[Net.me] = S.uhr; } if (S.halt0 && (!u || S.tz > 9) || S.tz > 9) this.schlag(S, Net.me, h, S.halt0 && S.tz - S.halt0 > .75 ? 1 : 0, true); }
      if (q.id === 'npc') { if (S.npcT === undefined || S.npcN !== S.nr) { S.npcN = S.nr; S.npcT = 1 + S.r() * 1.1; const g = clamp(.4 + S.b / 1400 - S.kette * .17, .06, .72); S.npcV = S.r() < g ? .9 + S.r() * .1 : .45 + S.r() * .42; S.hoch.npc = S.uhr + S.npcT - .5; } if (S.tz > S.npcT) this.schlag(S, 'npc', S.npcV, 0, false); }
    }
    lukasMal(S.ort, h, puck, S.puck && S.puck.g && S.uhr + S.nach - S.puck.t < 1.3); if (da && ich && S.halt0 && S.tz - S.halt0 > .75) { burst(me.x, me.y + 2.1, me.z, 1, ['#ff7a3a', '#ffd166'], .8, .7, 1, 0); if (!S.wz) { S.wz = 1; Klang.play('glut', 9); G.shake = .12; } }
  },
  schlag(S, wer, h, wucht, melden) {
    let v = Math.round(clamp(h, 0, 1) * 100); const g = v >= (wucht ? 93 : 88); let p = g ? (100 + S.kette * 25) * (wucht ? 2 : 1) : Math.round(v * (wucht ? .35 : .6)); if (melden) festMelde(S, { v, w: wucht, n: S.nr }); if (wucht && !g) v = Math.round(v * .5);
    S.P[wer] += p; S.hieb[wer] = S.uhr; S.hoch[wer] = 0; S.wz = 0; S.puck = { t: S.uhr, v: g ? 100 : v, g, k: 0, p, w: wucht }; S.nr++; S.pause = g ? 1.35 : 1.5; S.halt0 = 0; const [x, z] = fWelt(S.ort, 0, 1.1); setTimeout(() => { if (FS !== S) return; Klang.play(wucht ? 'bumm' : 'holz', wucht ? 6 : 1); burst(x, S.ort.y + .5, z, wucht ? 22 : 10, ['#e8d3b0', '#ffd166'], wucht ? 4 : 2.4, .9); G.shake = Math.max(G.shake, wucht ? .3 : .14); UI.zahl(x, S.ort.y + 1.7, z, '+' + p, g ? 'krit' : ''); }, 100);
    if (g) S.kette++; else { S.kette = 0; S.rest[S.dran]--; if (S.rest[S.dran ^ 1] > 0) S.dran ^= 1; }
  },
  weiter(S) { S.kette = 0; S.nr++; if (S.rest[S.dran ^ 1] > 0) { S.dran ^= 1; S.pause = .5; } },
  glocke(S) { const [x, z] = fWelt(S.ort, 0, .4), y = S.ort.y + 5.1; for (let i = 0; i < 3; i++) Klang.tone(1318 * [1, 2.01, 2.76][i], 1.6 - i * .4, .16 / (i + 1), 'sine', undefined, 0); Klang.play('stern', 3); burst(x, y, z, 26, ['#ffd23c', '#fff6c0', '#ff8fb0'], 4, 1.1, 1, 4); if (S.kette > 2) rakete(S.ort.x, y, S.ort.z, S.kette, S.kette > 3 ? 1 : 0, 12); },
  msg(S, m, wer) { if (m.h) { S.hoch[wer] = S.uhr; return; } if (m.n !== S.nr) { if (m.n < S.nr) return; S.nr = m.n; S.dran = S.L.findIndex(q => q.id === wer); } this.schlag(S, wer, m.v / 100, m.w ? 1 : 0, false); },
  ende: S => S.rest[0] <= 0 && S.rest[1] <= 0 && S.pause < .3 || S.uhr > 200, aus() { },
  pose(o, pitch, wer, ort) { const S = FS && FS.ort === ort ? FS : null, t = S ? S.uhr + S.nach : 0, id = wer, h = S && S.hieb[id] !== undefined ? t - S.hieb[id] : 9, a = S && S.hoch[id] ? Math.min(1, Math.max(0, t - S.hoch[id]) * 5) : 0; let x = lerp(-.55, -2.85, a); if (h < .1) x = lerp(-2.85, -.75, h / .1); else if (h < .45) x = -.75; o.aR.rotation.set(x, 0, -.28); o.aL.rotation.set(x - .05, 0, .34); o.aR.f.rotation.x = o.aL.f.rotation.x = a || h < .1 ? -.35 : -.25; o.body.rotation.x = h < .45 ? .38 : -.16 * a; }
};
// ===============================================================
// Herzfragen. Beide bekommen dieselbe Frage im selben Augenblick: Einer sagt, wie es bei ihm ist, der andere, was der wohl sagt.
// Bei „Wer von euch“ zählt, ob ihr euch einig seid. Treffer hintereinander zählen mehr. Antworten bleiben:
// Später kommt manches noch einmal, und wer sich umentschieden hat, wird daran erinnert.
// ===============================================================
const FFRAGEN = `Dein liebstes Frühstück|Süß|Herzhaft|Nur Kaffee oder Tee|Frühstück ist Schlafenszeit
Dein perfekter Sonntag|Bett und Serie|Raus in die Natur|Freunde treffen|Endlich mal was schaffen
Deine größte Angst unter diesen|Spinnen|Höhe|Leerer Akku|Menschen, die anrufen
Dein Platz im Bett|Links|Rechts|Die Mitte. Immer die Mitte|Quer
Dein erster Griff am Morgen|Handy|Wasserglas|Der andere|Schlummertaste
Dein liebstes Eis|Schokolade|Frucht|Vanille|Etwas mit Keksen drin
Deine Superkraft, wenn du wählen dürftest|Fliegen|Unsichtbar sein|Zeit anhalten|Gedanken lesen
Dein Verhalten bei Hunger|Schweigen|Knurren|Dem anderen das Essen wegessen|Ganz normal, angeblich
Dein Traumurlaub|Strand|Berge|Große Stadt|Balkon
Deine liebste Jahreszeit|Frühling|Sommer|Herbst|Winter
Deine Rolle beim Kochen|Küchenchef|Schnippelhilfe|Vorkoster|Lieferdienst anrufen
Dein Haustier, wenn alles ginge|Hund|Katze|Etwas mit Federn|Ein kleiner Drache
Deine Art zu packen|Drei Tage vorher, mit Liste|Am Abend davor|In den letzten zehn Minuten|Der andere packt
Dein liebster Snack im Kino|Popcorn süß|Popcorn salzig|Nachos|Heimlich mitgebrachtes
Dein größter Zeitfresser|Handy|Spiele|Tagträumen|Etwas suchen, das man in der Hand hat
Deine Ausrede fürs Zuspätkommen|Verkehr|Ich war doch schon fast da|Uhr falsch|Ich komme nie zu spät
Dein Lieblingsgeräusch|Regen am Fenster|Meer|Kaffeemaschine|Stille
Deine Laune vor dem ersten Schluck Kaffee oder Tee|Sonnig|Neblig|Gewitter|Nicht ansprechbar
Dein bestes Talent beim Aufräumen|Alles in eine Schublade|Gründlich bis in die Ecken|Mit Musik und Tanz|Den Staub würdevoll ignorieren
Dein liebster Bewohner im Dorf|Oma Rosa|Bruno|Pip|Einer der anderen
Deine Reaktion auf eine Spinne|Glas und Papier|Schreien|Den anderen holen|Ihr einen Namen geben
Dein Lieblingsessen aus diesen|Pizza|Nudeln|Etwas Scharfes|Kartoffeln in jeder Form
Deine liebste Tageszeit|Früher Morgen|Mittag|Abend|Tief in der Nacht
Dein Gang ins kalte Wasser|Rein mit Anlauf|Zeh für Zeh|Bis zum Bauch, dann Ende|Ich passe auf die Handtücher auf
Dein Umgang mit Anleitungen|Erst lesen|Bilder anschauen|Später, wenn es schiefging|Welche Anleitung?
Dein schönstes Geschenk|Etwas Selbstgemachtes|Gemeinsame Zeit|Etwas, das ich wirklich brauche|Eine Überraschung
Deine Stelle auf der Tanzfläche|Mittendrin|Am Rand, wippend|Beim Essen|Ich bin die Tanzfläche
Dein Gepäck für eine einsame Insel|Buch|Musik|Messer|Dich natürlich
Dein liebstes Wetter|Knallsonne|Sommergewitter|Nebel|Dicke Schneeflocken
Deine Reaktion auf eine Überraschungsfeier|Freudentränen|Fluchtplan|Kuchen suchen|Ich hab es gewusst
Dein Orientierungssinn|Wie eine Brieftaube|Geht so|Nur mit Karte|Einmal im Kreis, bitte
Deine schlimmste Hausarbeit|Abwasch|Bügeln|Bad putzen|Müll rausbringen
Dein Stil beim Einkaufen|Streng nach Liste|Freestyle|Nur kurz rein, eine Stunde später|Schicken wir jemand anderen
Dein liebster Teil vom Kuchen|Boden|Füllung|Glasur|Das Stück vom anderen
Deine Reaktion auf einen schlechten Witz|Lauter lachen|Augen rollen|Einen schlechteren erzählen|Aufschreiben
Dein Verhalten beim Brettspiel|Regelhüter|Schlechter Verlierer|Schummeln mit Charme|Hauptsache Snacks
Deine liebste Farbe unter diesen|Blau|Grün|Rot|Gelb
Dein Traumhaus|Hütte im Wald|Haus am Meer|Dachwohnung in der Stadt|Hausboot
Deine Musik beim Putzen|Laut und peinlich|Etwas Ruhiges|Ein Podcast|Ich putze nicht
Dein erster Gedanke bei einer Mahlzeit|Wo ist der Nachtisch?|Foto machen|Reicht das?|Danke fürs Kochen
Dein Schlafstil|Wie ein Stein|Wie ein Seestern|Wie ein Deckendieb|Wie eine Burg aus Kissen
Dein geheimes Vergnügen|Kitschfilme|Unter der Dusche singen|Käse direkt aus der Packung|Fremde Hunde grüßen
Deine Rolle in einer Räuberbande|Kopf der Bande|Fluchtfahrer|Schmiere stehen|Beute zählen
Dein liebster Feiertag|Weihnachten|Silvester|Geburtstag|Jeder Tag ohne Wecker
Deine Art, dich zu entschuldigen|Mit Worten|Mit Essen|Mit einer Umarmung|Mit einem Witz
Dein größtes Können|Zuhören|Organisieren|Leute zum Lachen bringen|Überall einschlafen
Dein liebstes Gericht zum Selbermachen|Nudeln mit irgendwas|Etwas Gebackenes|Eintopf|Belegtes Brot de luxe
Deine Zeit im Bad|Zwei Minuten|Zehn Minuten|Halbe Stunde|Es klopft schon jemand
Dein Lieblingsmonster hier|Wolli, zählt das?|Irrlicht|Yeti|Der Drache
Deine Taktik im Kampf|Mittenrein|Aus der Ferne|Hinter dem anderen|Schreiend im Kreis laufen
Dein Wunsch bei einer Sternschnuppe|Reisen|Gesundheit|Mehr Zeit zu zweit|Verrate ich nicht, sonst geht er nicht in Erfüllung
Deine Reaktion auf Regen ohne Schirm|Rennen|Tanzen|Schimpfen|Unterstellen und Leute gucken
Dein Handyakku gerade|Randvoll|Halb|Unter zwanzig|Er lebt von Hoffnung
Dein liebstes Obst|Beeren|Apfel|Mango und so|Wein ist auch Obst
Dein erster Eindruck auf andere|Still|Lustig|Streng|Ein bisschen verpeilt
Dein Tempo beim Spazierengehen|Marschieren|Schlendern|Alle zehn Meter stehen bleiben|Trägt mich jemand?
Deine beste Eigenschaft im Streit|Ruhig bleiben|Schnell verzeihen|Recht haben|Vergessen, worum es ging
Dein Umgang mit dem letzten Stück Pizza|Teilen|Höflich anbieten und hoffen|Weg ist es|Welches letzte Stück?
Dein Lieblingsort auf der Insel|Am Steg|Am Feuer|In der Höhle|Im eigenen Bett
Deine Zukunft im Alter|Garten voller Tomaten|Mit dem Wohnmobil unterwegs|Schaukelstuhl und Katze|Immer noch Monster hauen`.split('\n').map(z => z.split('|'));
const FWER = `schläft zuerst ein?|lacht öfter über eigene Witze?|hat öfter recht? Also wirklich?|verläuft sich schneller?|würde allein im Wald länger durchhalten?|isst heimlich die Süßigkeiten?|braucht länger zum Fertigmachen?|singt lauter unter der Dusche?|hat zuerst „Ich mag dich“ gesagt?|fängt eher ein Gespräch mit Fremden an?|weint eher bei Filmen?|ist der bessere Koch?|vergisst mehr Geburtstage?|hat den besseren Musikgeschmack?|klaut nachts die Decke?|würde eher ein Huhn adoptieren?|gibt mehr Geld für Quatsch aus?|ist morgens schlechter gelaunt?|hat mehr Tabs offen?|würde einen Drachen eher streicheln als bekämpfen?|sagt öfter „nur noch fünf Minuten“?|ist hier öfter umgekippt?|tanzt besser?|verliert öfter die Schlüssel?|ist kitzliger?|würde auf einer einsamen Insel zuerst mit einer Kokosnuss reden?`.split('|');
// Allein fragt Rosa nach dem Dorf. [wer, Frage, richtig, falsch, falsch, falsch]
const FDORF = `rosa|liebster Tag im Jahr|Der Tag, an dem Emil zurückkam|Kuchentag|Aussaat|Der Tag nach dem Fest
rosa|Rezept gegen alles|Suppe|Schlaf|Eisen|Tanzen
rosa|Meinung zu Emils Orientierung|Rührend|Ausgezeichnet|Kenne ich nicht|Besser als ein Kompass
bruno|häufigstes Wort|Hrm|Danke|Vielleicht|Hurra
bruno|Lieblingsessen|Braten|Salat|Fischsuppe|Erdbeeren
bruno|Meinung über Eisen|Es lügt nicht|Es rostet zu schnell|Zu laut|Holz ist besser
bruno|heimliches Hobby|Hühnern Namen geben|Harfe|Tiefseetauchen|Schminken
pip|beste Freundin von früher|Sarrak, die Sandkönigin|Eine Wolke|Bruno|Ein Karpfen
pip|liebster Beruf|Tiersprecher|Bäcker|Pirat|Finanzbeamter
pip|größtes Problem mit Hühnern|Sie behalten die Schleifen nicht|Sie singen falsch|Sie sind zu klug|Keins, Hühner sind perfekt
pip|Flüsterwort|Pssst!|Hallo!|Achtung!|Mahlzeit!
fina|liebste Zuhörer|Fische|Kinder|Möwen|Ihre Socken
fina|seltenster Fang|Der Herzfisch|Ein Stiefel|Ein Kapitän|Eine zweite Angel
fina|Rat fürs Leben|Leise sein|Laut sein|Mehr Zucker|Früh aufstehen
fina|Schuhgeschichte|Ein Stiefel am Haken, und er passte|Sie besitzt keine|Aus Fischhaut|Von Rosa gehäkelt
mira|Quelle für Wetterberichte|Sie hat nachgefragt|Ein Buch|Bruno|Ihr Knie
mira|Lehrerin|Grimma, die Moorhexe|Oma Rosa|Niemand|Die Frostriesin
mira|Umgang mit Gewinnern|In einen Frosch verwandeln, nur kurz|Applaus|Ignorieren|Ein Stück Kuchen
theo|bester Freund|Ignar, der Drache|Ein Pferd|Sein Schwert|Knut
theo|größte Schwäche|Singen|Schwimmen|Suppe|Ehrlichkeit
theo|Lieblingsthema|Lieder über Niederlagen|Tomaten|Zinsen|Das Wetter
emil|Weg nach Hause|Links. Oder rechts|Immer geradeaus|Mit dem Schiff|Gar nicht
emil|Zeit unter der Erde|Zwanzig Jahre|Zwei Wochen|Ein Nachmittag|Hundert Jahre
emil|Proviant in der Tiefe|Kuchen|Zwieback|Pilze|Hoffnung`.split('\n').map(z => z.split('|'));
const wessen = n => /[sxzß]$/i.test(n) ? n + '’' : n + 's', fMisch = (n, r) => { const L = [...Array(n).keys()]; for (let i = n; i-- > 1;) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
FNAME.quiz = 'Herzfragen'; FSP.quiz = {
  dauer: 400, n: 8, sitz: 1, platz: [[-1.1, 0, PI / 2], [1.1, 0, -PI / 2]], hoch: .56, blick: 0, cam: [0, 2, 5.6, 0, .75, 0, 46], gut: S => S.gutN >= 5, uhr: S => `${Math.min(8, S.i + 1)}/8`,
  // Neue Fragen zuerst. Bekanntes kommt ab der zweiten Runde wieder dazu
  vorab(L) { const X = [], A = (Gl.fest || {}).a || {}, W1 = ((Gl.fest || {}).w) || {}; if (L.length < 2) { const m = (Gl.fest || {}).dk || {}; return fMisch(FDORF.length, Math.random).sort((a, b) => (m[a] || 0) - (m[b] || 0)).slice(0, this.n); } const Q = L.map(([, n]) => { const a = A[festWer(n)] || {}, M = fMisch(FFRAGEN.length, Math.random); return [M.filter(i => a[i] === undefined), M.filter(i => a[i] !== undefined)]; }), w = fMisch(FWER.length, Math.random).sort((a, b) => (W1[a] || 0) - (W1[b] || 0)); for (let i = 0, k = 0; i < this.n; i++) if (i % 3 === 2) X.push(-1 - w.shift()); else { const j = k++ % 2, [neu, alt] = Q[j]; X.push((k > 4 && me.fe.stufe && alt.length ? alt : neu.length ? neu : alt).shift()); } return X; },
  start(S) { S.X = Array.isArray(S.x) && S.x.length === this.n ? S.x.map(v => v | 0) : [...Array(this.n).keys()]; S.i = 0; S.A = S.X.map(() => ({})); S.offen = -1; S.auf = 0; S.serie = 0; S.gutN = 0; S.tq = 0; S.pn = 0; S.karte = null; },
  // Worum geht es? { titel, opt, wer: wessen Antwort gilt (null: beide müssen sich einig sein) }
  frage(S, i) { const v = S.X[i]; if (!S.duo) { const [k, t, ...o] = FDORF[clamp(v, 0, FDORF.length - 1)], r = rng(S.saat + i * 77), M = fMisch(4, r); return { titel: `${wessen(NPC[k].n)} ${t}`, opt: M.map(j => o[j]), richtig: M.indexOf(0) }; } if (v < 0) return { titel: 'Wer von euch ' + FWER[clamp(-1 - v, 0, FWER.length - 1)], opt: S.L.slice().sort((a, b) => a.i - b.i).map(q => q.n), wer: null }; let k = 0; for (let j = 0; j < i; j++) if (S.X[j] >= 0) k++; const q = S.L.find(q => q.i === k % 2) || S.L[k % 2], [t, ...o] = FFRAGEN[clamp(v, 0, FFRAGEN.length - 1)]; return { titel: q.id === Net.me ? t : t.replace(/^Deine?/, wessen(q.n)), opt: o, wer: q, v }; },
  step(S, raw) {
    if (!S.ich || S.uhr < 0) return; if (S.fertig) { if (UI.panel !== 'wahl' && S.karte && me.fe && S.nach > .5) festGeh(); return; } if (S.karte && UI.panel !== 'wahl') return festGeh(); const b = festDer(S); if (S.duo && festFort(b)) { S.i = this.n; return; }
    if (S.offen !== S.i && S.i < this.n) { S.offen = S.i; S.tq = 0; const f = S.f = this.frage(S, S.i); quizKarte(S, f.titel, f.opt, i => { this.setz(S, Net.me, i); festMelde(S, { i: S.i, a: i }); }); Klang.play('blatt'); }
    if (S.auf > 0) { if ((S.auf -= raw) <= 0) S.i++; return; } S.tq += raw; const A = S.A[S.i]; if (!A) return; if (A[Net.me] === undefined && S.tq > 30) { this.setz(S, Net.me, -1); festMelde(S, { i: S.i, a: -1 }); } if (A[Net.me] !== undefined && (!S.duo || A[b.id] !== undefined)) this.aufloesen(S, A, b);
  },
  setz(S, wer, a) { const A = S.A[S.i]; if (A && A[wer] === undefined) A[wer] = a; },
  aufloesen(S, A, b) {
    const f = S.f, ich = A[Net.me], er = A[b.id], B = [...$('wl').children]; let gut, soll; if (!S.duo) { soll = f.richtig; gut = ich === soll; } else if (!f.wer) { soll = ich; gut = ich >= 0 && ich === er; } else { soll = A[f.wer.id]; gut = ich >= 0 && ich === er; } S.auf = 2.3; const treffer = !S.duo || !f.wer ? gut : gut && f.wer.id !== Net.me; if (gut) { S.gutN++; S.serie++; } else S.serie = 0;
    B.forEach((e, i) => { e.disabled = true; if (i === soll && (S.duo ? f.wer || gut : 1)) e.classList.add('ja'); else if (i === ich || i === er) e.classList.add(!f.wer && S.duo ? 'halb' : 'nein'); }); if (treffer) festPunkte(S, S.P[Net.me] + 10 + 5 * Math.min(4, S.serie - 1)); if (!S.duo && S.r() < .55) S.P.npc += 10 + 5 * Math.min(2, S.pn++); Klang.play(gut ? 'perfekt' : 'plopp'); if (gut) heartsAt(S.ort.x, S.ort.y + 1.7, S.ort.z, S.duo ? 7 : 3);
    if (S.duo && f.wer && f.wer.id === Net.me && ich >= 0) { const k = `fest.a.${festWer(me.name)}.${f.v}`, alt = (((Gl.fest || {}).a || {})[festWer(me.name)] || {})[f.v]; if (alt !== ich) gl(k, ich); } if (S.duo && f.wer && f.wer.id !== Net.me && soll >= 0) { const alt = (((Gl.fest || {}).a || {})[festWer(f.wer.n)] || {})[f.v]; if (alt !== undefined && alt !== soll && f.opt[alt]) $('wt').append(el('small', 'frueher', `Früher: ${f.opt[alt]}`)); }
    if (S.duo && S.L[0].id === Net.me) { gl('fest.t.n', 1, 1); if (gut) gl('fest.t.g', 1, 1); if (!f.wer) gl('fest.w.' + (-1 - S.X[S.i]), 1, 1); } if (!S.duo) gl('fest.dk.' + S.X[S.i], gut ? 2 : 1, 1);
  },
  msg(S, m, wer) { if (m.i >= 0 && m.i < this.n && S.A[m.i][wer] === undefined) S.A[m.i][wer] = m.a | 0; }, ende(S) { return S.i >= this.n; },
  titel(S) { const n = S.gutN, t = (Gl.fest || {}).t || {}; if (!S.duo) return [n >= 7 ? 'Dorfchronist' : n >= 4 ? 'Gut zugehört' : 'Neu hier?', `${n} von 8`]; return [n >= 8 ? 'Zwei Köpfe, ein Gedanke' : n >= 6 ? 'Ihr kennt euch' : n >= 4 ? 'Da geht noch was' : n >= 2 ? 'Ihr habt heute Abend viel zu bereden' : 'Freut mich, euch vorzustellen', `${n} von 8` + (t.n > 15 ? `, insgesamt ${Math.round((t.g || 0) / t.n * 100)} Prozent` : '')]; },
  schluss(S) { if (S.ich && me.fe) quizKarte(S, S.duo ? 'Noch eine Runde?' : 'Noch acht Fragen?', ['Ja', 'Aufstehen'], i => i ? festGeh() : festStart(), 1); }, aus(S) { if (S.karte && UI.panel === 'wahl') { S.karte = null; UI.close(); } $('wahl').classList.remove('quiz'); }
};
function quizKarte(S, titel, opt, f, mehr) {
  if (UI.panel !== 'wahl') { UI.closeAll(); UI.panel = 'wahl'; $('wahl').hidden = false; $('wahl').classList.add('quiz'); unlock(); } S.karte = titel; $('wt').textContent = titel; let da = false;
  $('wl').replaceChildren(...opt.map((t, i) => { const b = el('button', 'wahlk frage'); b.append(el('b', '', t)); b.onclick = () => { if (da) return; da = true; Klang.play('plopp'); b.classList.add('an'); if (!mehr) for (const e of $('wl').children) e.disabled = true; f(i); }; return b; }));
}
// ===============================================================
// Strohkönig: Wer zuerst vom Stroh fällt, verliert die Runde, drei Runden sind der Sieg. Halten und Loslassen ist der Anlauf.
// Drei Dinge, die einander schlagen: Der Anlauf wirft jeden um, der läuft. Wer still steht, steht fest, und der Anlauf prallt ab.
// Wer still steht, lässt sich aber einfach wegschieben. Und wer danebenrennt, rennt weit.
// ===============================================================
const SUR = 2.62, SUZ = [.3, .2, .42, .5, .55]; let sumoM = null;
const sumoFrei = () => [0, 1, 2, 3, 4].filter(i => Gl.herz[i]);
function sumoFigur(k) { if (sumoM && sumoM.k === k) return sumoM; sumoWeg(); const b = k.startsWith('boss'), o = b ? makeMob(k) : makeHero(NPC[k].c, 0, NPC[k].hut, 0, 0, { haar: NPC[k].haar, k }); if (b) o.root.scale.setScalar(SUZ[+k[4]] * .92); scene.add(o.root); return sumoM = { k, o, b }; }
function sumoWeg() { if (!sumoM) return; scene.remove(sumoM.o.root); if (!sumoM.b) figurWeg(sumoM.o); sumoM = null; }
FNAME.sumo = 'Strohkönig'; FSP.sumo = {
  dauer: 400, frei: 1, trost: 1, weit: 3.4, zoom: 1, pitch: -.2, platz: [[-1.35, 0, PI / 2], [1.35, 0, -PI / 2]], hoch: .94, uhr: S => 'I'.repeat(S.nr + 1), gut: S => S.P[festIch(S).id] > S.P[festDer(S).id],
  gegner: f => { const L = sumoFrei(); return L.length ? 'boss' + L[Math.min(f, L.length - 1)] : 'bruno'; }, wert: S => S.sieg,
  start(S) { S.nr = 0; S.halt = 0; S.t = 0; S.lade = 0; S.stoss = 0; S.steh = 0; S.bk = 0; S.st = {}; S.sieg = 0; const q = festDer(S); if (S.duo || !S.ich) return sumoWeg(); const F = sumoFigur(q.k), [x, z] = fWelt(S.ort, this.platz[q.i][0], 0); S.g = { F, q, x, z, y: S.ort.y + .94, vx: 0, vz: 0, kx: 0, kz: 0, t: .6, tu: 0, lade: 0, stoss: 0, steh: 0, yaw: 0, v: 0, st: 0, vy: 0, id: 1, flash: 0, sw: 0 }; },
  lok(o, x, z) { const c = Math.cos(o.r * PI / 2), s = Math.sin(o.r * PI / 2), dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; },
  step(S, raw) {
    const o = S.ort, g = S.g, dt = Math.min(raw, .05); if (g) this.gegnerZug(S, g, dt); if (S.fertig || S.uhr < 0 || !S.ich) return; const b = festDer(S); if (S.duo && festFort(b)) { S.P[Net.me] = 3; return; }
    if (S.halt > 0) { if ((S.halt -= raw) <= 0) { S.halt = 0; S.t = 0; S.lade = 0; S.nr++; me.yaw = me.face = o.r * PI / 2 + this.platz[me.fe.i][2]; } return; }
    S.t += raw; me.dj = 9; me.hk = null; me.roll = 0; me.glide = false; me.fall = me.y; const dx0 = me.x - o.x, dz0 = me.z - o.z, R0 = Math.hypot(dx0, dz0) || .01; if (me.y < o.y + .42 || R0 > SUR + .55) return this.gefallen(S, Net.me, true);
    // Zieht sich die Runde, wird das Stroh rutschig
    if (S.t > 14) { const k = Math.min(3.4, (S.t - 14) * .28) * dt; me.x += dx0 / R0 * k; me.z += dz0 / R0 * k; if (g) { const r = Math.hypot(g.x - o.x, g.z - o.z) || .01; g.x += (g.x - o.x) / r * k; g.z += (g.z - o.z) / r * k; } if (Math.random() < .3) { const a = Math.random() * TAU; burst(o.x + Math.cos(a) * 2.4, o.y + 1, o.z + Math.sin(a) * 2.4, 1, ['#f0d890', '#d9b860'], 1, .8, .6, 5); } }
    const v = Math.hypot(me.vx, me.vz); S.steh = v < .7 && !S.lade && S.stoss <= 0 ? S.steh + raw : 0; S.bk -= raw; const h = S.duo ? G.heroes.get(b.id) : g; if (S.stoss > 0) S.stoss -= raw;
    if (mouse.l && !UI.panel && S.stoss <= 0 && S.bk < .1) { if (!S.lade) { festMelde(S, { l: 1 }); Klang.play('schwung', 5); } S.lade = Math.min(1, S.lade + raw / .85); me.slow = .06; if (S.lade > .3 && Math.random() < .5) burst(me.x, me.y + .1, me.z, 1, ['#f0d890', '#fff1c4'], 1.4 * S.lade, .8, .8, 4); }
    else if (S.lade) { const c = S.lade; S.lade = 0; S.stoss = .3; S.sk = c; S.sx = Math.sin(me.yaw); S.sz = Math.cos(me.yaw); me.kx = S.sx * (7 + 7.5 * c); me.kz = S.sz * (7 + 7.5 * c); me.face = me.yaw; S.bk = .45; festMelde(S, { l: 0 }); Klang.play('wusch'); }
    if (!h) return; const dx = h.x - me.x, dz = h.z - me.z, L = Math.hypot(dx, dz) || .01, nx = dx / L, nz = dz / L; if (L > 1 || Math.abs((h.y ?? me.y) - me.y) > .9) return;
    if (S.stoss > 0 && nx * S.sx + nz * S.sz > .25) { S.stoss = 0; const fest = S.duo ? S.st[b.id] : g.steh > .22, w = (6 + 9.5 * S.sk) * (fest ? .4 : 1); me.kx = -nx * (fest ? 6 + 5 * S.sk : 1.2); me.kz = -nz * (fest ? 6 + 5 * S.sk : 1.2); if (S.duo) festMelde(S, { x: G2(nx * w), z: G2(nz * w), w: fest ? 1 : 2 }); else this.kriegt(S, g, nx * w, nz * w); this.rums(S, (me.x + h.x) / 2, me.y + .9, (me.z + h.z) / 2, fest, S.sk); }
    else if (L < .82) { const e = (.82 - L) * .55; me.x -= nx * e; me.z -= nz * e; if (g) { g.x += nx * e * .8; g.z += nz * e * .8; } const zu = me.vx * nx + me.vz * nz; if (zu > 1.5 && S.bk <= 0) { S.bk = .16; const w = Math.min(3, zu * .62); if (S.duo) festMelde(S, { x: G2(nx * w), z: G2(nz * w), w: 0 }); else this.kriegt(S, g, nx * w * .85, nz * w * .85); } }
  },
  rums(S, x, y, z, fest, k) { Klang.play(fest ? 'stein' : 'bumm', 5); Klang.play('treffer', 3); burst(x, y, z, fest ? 9 : 14 + 10 * k | 0, fest ? ['#b9b6c4', '#fff'] : ['#ffd166', '#fff', '#ff8f7f'], 3 + 2 * k, 1); G.shake = Math.max(G.shake, .12 + .2 * k); if (!fest && k > .8) G.zeit = Math.max(G.zeit || 0, .12); },
  kriegt(S, g, x, z) { const m = 1 - S.stufe * .035; g.kx += x * m; g.kz += z * m; g.lade = 0; g.stoss = 0; g.t = Math.max(g.t, .16); g.flash = .12; },
  msg(S, m, wer) { if (m.st !== undefined) { S.st[wer] = m.st; return; } if (m.f !== undefined) { if (m.f === S.nr && !S.halt) this.gefallen(S, wer, false); return; } if (m.l !== undefined) { S.lad = S.lad || {}; S.lad[wer] = m.l ? S.uhr + .001 : 0; return; } if (m.x === undefined || !S.ich || S.halt || S.fertig) return; const w = Math.min(17, Math.hypot(+m.x || 0, +m.z || 0)), l = Math.hypot(+m.x || 0, +m.z || 0) || 1; me.kx = (+m.x || 0) / l * w + me.kx * .3; me.kz = (+m.z || 0) / l * w + me.kz * .3; if (m.w) { if (S.lade) { S.lade = 0; festMelde(S, { l: 0 }); } S.stoss = 0; S.bk = .35; this.rums(S, me.x, me.y + .9, me.z, m.w < 2, w / 16); if (G.hero) G.hero.sv = 3; } },
  gefallen(S, wer, melden) { if (S.halt || S.fertig) return; if (melden) festMelde(S, { f: S.nr }); const s = S.L.find(q => q.id !== wer); if (s) S.P[s.id]++; S.halt = S.P[s.id] >= 3 ? .9 : 1.9; Klang.play(wer === Net.me ? 'nein' : 'perfekt'); Klang.play('puff', 4); const h = wer === Net.me ? me : S.g || G.heroes.get(wer); if (h) burst(h.x, h.y + .4, h.z, 22, ['#f0d890', '#d9b860', '#fff1c4'], 3.4, 1.1, 2.4, 6); setTimeout(() => { if (FS !== S || S.fertig || !me.fe || !S.ich) return; festSetz(S.ort, this, me.fe.i); if (S.g) { const g = S.g, [x, z] = fWelt(S.ort, this.platz[g.q.i][0], 0); Object.assign(g, { x, z, y: S.ort.y + .94, kx: 0, kz: 0, vx: 0, vz: 0, vy: 0, lade: 0, stoss: 0, steh: 0, t: .5 }); } }, S.halt > 1 ? 1050 : 650); },
  // Der Gegner, wenn man allein ist. Mit jeder Stufe wacher, nie unfair: auch er muss ausholen
  gegnerZug(S, g, dt) {
    const o = S.ort, f = S.stufe, spielt = S.uhr > 0 && !S.halt && !S.fertig, dx = me.x - g.x, dz = me.z - g.z, L = Math.hypot(dx, dz) || .01, nx = dx / L, nz = dz / L, r = Math.hypot(g.x - o.x, g.z - o.z); let vx = 0, vz = 0;
    if (spielt) {
      if ((g.t -= dt) <= 0) { g.t = .5 - f * .032 + S.r() * .22; const q = S.r(), mr = Math.hypot(me.x - o.x, me.z - o.z); g.tu = S.lade > .25 && L < 2.6 && q < .3 + f * .065 ? (S.r() < .6 ? 3 : 2) : S.steh > .3 && L < 1.7 ? (q < .25 + f * .07 ? 1 : 4) : q < .24 + f * .035 + (mr > 1.3 ? .16 : 0) ? 4 : q < .84 ? 1 : 2; g.seite = S.r() < .5 ? -1 : 1; if (g.tu === 4) { g.lade = .001; g.voll = .32 + S.r() * (.62 - f * .02); } }
      if (g.lade) { g.lade += dt; if (Math.random() < .4) burst(g.x, g.y + .1, g.z, 1, ['#f0d890', '#fff1c4'], 1.2, .8, .8, 4); if (g.lade > g.voll) { g.sk = Math.min(1, g.lade / .85); g.lade = 0; g.stoss = .3; const v = .1 + Math.max(0, .5 - f * .06) * (S.r() - .5), a = Math.atan2(dx, dz) + v * g.seite; g.sx = Math.sin(a); g.sz = Math.cos(a); g.kx = g.sx * (7 + 7 * g.sk); g.kz = g.sz * (7 + 7 * g.sk); g.t = .5; Klang.play('wusch', 3); } }
      else if (g.stoss > 0) { g.stoss -= dt; if (L < 1 && Math.abs(me.y - g.y) < .9 && nx * g.sx + nz * g.sz > .25) { g.stoss = 0; const fest = S.steh > .22, w = (5.4 + 8.4 * g.sk) * (fest ? .4 : 1); g.kx = -nx * (fest ? 6 + 4 * g.sk : 1.2); g.kz = -nz * (fest ? 6 + 4 * g.sk : 1.2); this.msg(S, { x: nx * w, z: nz * w, w: fest ? 1 : 2 }, 'npc'); } }
      else { const v = 2.5 + f * .17; if (g.tu === 1) { vx = nx * v; vz = nz * v; if (r > 1.5) { vx -= (g.x - o.x) / r * 1.4; vz -= (g.z - o.z) / r * 1.4; } } else if (g.tu === 3) { vx = nz * v * 1.25 * g.seite; vz = -nx * v * 1.25 * g.seite; if (r > 1.7) { vx -= (g.x - o.x) / r * v; vz -= (g.z - o.z) / r * v; } } if (L < .9 && g.tu === 1 && (g.bk = (g.bk || 0) - dt) <= 0) { g.bk = .16; me.kx += nx * 1.35; me.kz += nz * 1.35; } }
    }
    g.steh = spielt && !vx && !vz && !g.lade && g.stoss <= 0 ? g.steh + dt : 0; g.vx = lerp(g.vx, vx, 1 - Math.exp(-9 * dt)); g.vz = lerp(g.vz, vz, 1 - Math.exp(-9 * dt)); g.kx *= Math.exp(-5 * dt); g.kz *= Math.exp(-5 * dt); g.x += (g.vx + g.kx) * dt; g.z += (g.vz + g.kz) * dt; const R1 = Math.hypot(g.x - o.x, g.z - o.z), boden = R1 < SUR ? o.y + .94 : surfaceY(g.x, g.z); if (g.y > boden + .01) { g.vy -= 19 * dt; g.y = Math.max(boden, g.y + g.vy * dt); } else { g.y = boden; g.vy = 0; } if (spielt && g.y < o.y + .45) this.gefallen(S, 'npc', false);
    g.yaw = turn(g.yaw, Math.atan2(dx, dz), dt * 8); g.v = Math.hypot(g.vx, g.vz); g.flash = Math.max(0, g.flash - dt); const R0 = g.F.o.root; R0.position.set(g.x, g.y, g.z); if (g.F.b) { animMob(g.F.o, g, dt, G.t); R0.rotation.set(g.lade ? -.25 : g.stoss > 0 ? .4 : 0, g.yaw, 0, 'YXZ'); } else { animHero(g.F.o, { v: g.v, pitch: 0, sw: 0, slot: '', em: 0 }, dt, G.t); R0.rotation.y = g.yaw; if (g.lade) g.F.o.body.rotation.x = -.3; } R0.updateMatrixWorld(true);
  },
  ende: S => Math.max(...Object.values(S.P)) >= 3 && S.halt <= 0 || S.uhr > 260, schluss(S) { if (!me.fe || !S.ich) return; me.fe.sieg = this.gut(S) || S.duo && festFort(festDer(S)) ? (me.fe.sieg || 0) + 1 : 0; S.sieg = me.fe.sieg; if (!S.halt) festSetz(S.ort, this, me.fe.i); }, aus() { sumoWeg(); },
  pose(o, pitch, wer, ort) { const S = FS && FS.ort === ort ? FS : null; if (!S || S.uhr < 0) return; const l = wer === Net.me ? S.lade : S.lad && S.lad[wer] ? Math.min(1, (S.uhr - S.lad[wer]) / .85) : 0; if (l > .05) { o.body.rotation.x = -.1 - .28 * l; o.aR.rotation.set(.5 * l, 0, -.5); o.aL.rotation.set(.5 * l, 0, .5); return; } if (wer === Net.me ? S.stoss > 0 : 0) { o.body.rotation.x = .5; o.aR.rotation.set(-1.5, 0, .1); o.aL.rotation.set(-1.5, 0, -.1); } }
};
function lukasDemo() { if (fLuk && fLuk.t !== G.t) fLuk.g.visible = false; if (FS && FS.sp === 'lukas') return; const o = festNaechst('lukas', 26); if (o) lukasMal(o, (Math.sin(G.t * 1.4) * .5 + .5) ** 1.5, 0, false); }
function festNaechst(sp, bd) { let o = null; if (FEST && FEST.st > 1) for (const q of FEST.orte) if (q.sp === sp && dist2(q, me) < bd) { bd = dist2(q, me); o = q; } for (const p of fHeim) if (FTEIL[p.t] === sp && dist2(p, me) < bd && Math.abs(p.y - me.y) < 8) { bd = dist2(p, me); o = heimOrt(p); } return o; }
// Eigene Kamera an der Bude: d.cam = [x, y, z, Ziel x, y, z, Öffnung] von der Bude aus
let fCamK = 0; function festCam(dt) {
  const f = me.fe, d = f && FSP[f.sp], o = f && d.cam && !UI.blick && festOrt(f.o); if (!o) { fCamK = 0; return false; } const c = typeof d.cam === 'function' ? d.cam(f) : d.cam, [x, z] = fWelt(o, c[0], c[2]), [X, Z] = fWelt(o, c[3], c[5]), y = Math.max(o.y + c[1], H0(x, z) + .7), k = fCamK ? 1 - Math.exp(-5 * dt) : 0; fCamK = 1; if (!k) { festCam.z = new THREE.Vector3(cam.position.x + aimD.x * 6, cam.position.y + aimD.y * 6, cam.position.z + aimD.z * 6); }
  _v.set(x, y, z); cam.position.lerp(_v, k); _v.set(X, o.y + c[4], Z); festCam.z.lerp(_v, k); if (G.shake > 0) { G.shake -= dt; cam.position.y += (Math.random() - .5) * G.shake * .25 * EINST.wackeln; } cam.lookAt(festCam.z); if (G.hero) G.hero.root.visible = true; if (Math.abs(cam.fov - c[6]) > .1) { cam.fov = lerp(cam.fov, c[6], 1 - Math.exp(-6 * dt)); cam.updateProjectionMatrix(); } return true;
}

// ===============================================================
// Tauschbude: Festmarken gegen Hüte, Baupläne und ein Herz zum Anstecken
// ===============================================================
const fHat = i => i.startsWith('hut_') ? !!me.hut[i.slice(4)] : i.startsWith('uni:') ? !!Gl.uni[i.split(':')[2]] : !!((Gl.fest || {}).k || {})[i.slice(2)], fName = i => i.startsWith('hut_') ? HUT[i.slice(4)] : i.startsWith('uni:') ? ACC[i.split(':')[2]][0] : 'Bauplan: ' + PIECE[i.slice(2)].n;
function festTausch() {
  const n = me.inv.fmarke || 0, L = FPREIS.filter(([i]) => !fHat(i)); if (!L.length) { festSagt(FEST && Object.keys(FEST.wirt).find(k => FEST.wirt[k].k === 'tausch'), 'Alles weg. Ihr habt mir die Bude leer gespielt.'); return UI.nein(); }
  UI.wahl(`${n} Festmarke${n === 1 ? '' : 'n'}`, L.map(([i, p]) => ({ ic: i, t: fName(i), s: `${p} Marken`, aus: n < p, f: () => { if (fHat(i) || !has({ fmarke: p })) return UI.nein(); pay({ fmarke: p }); if (i.startsWith('hut_')) belohnung({ hut: i.slice(4) }); else if (i.startsWith('uni:')) gibFund('fest'); else { gl('fest.k.' + i.slice(2), 1); festKat(); Klang.play('sieg'); UI.gross(PIECE[i.slice(2)].n, 'Steht jetzt bei der Deko'); } setTimeout(festTausch, 60); } })));
}
// ---- Für daheim. Pläne gelten für beide, gebaut wird aus dem Vorrat
const fbTeil = (k, n) => { const b = FBUDE[k](); return { n, k: 'frei', g: () => [...b.fix, ...b.auf], b: b.box }; };
Object.assign(PIECE, {
  fschuss: { ...fbTeil('schuss', 'Schießbude'), cost: { holz: 60, eisen: 8, wolle: 12 }, light: [0, 3, 2.6, 12] },
  flukas: { ...fbTeil('lukas', 'Hau den Lukas'), cost: { holz: 40, eisen: 10, kristall: 4 }, light: [0, 5, .6, 12] },
  fkette: { n: 'Festlichter', cost: { holz: 4, funken: 6 }, k: 'frei', light: [0, 2.9, 0, 19], g: () => [[cyl(.06, .09, 3.2, 6), BEAM, at(0, 1.5, 0)], [box(1.7, .07, .07), BEAM, at(0, 2.95, 0)], [box(.07, .07, 1.7), BEAM, at(0, 2.95, 0)], ...[[-.8, 0], [.8, 0], [0, -.8], [0, .8]].flatMap(([x, z], i) => [[cyl(.008, .008, .2, 3), '#5a4038', at(x, 2.83, z)], [ball(.13, 8, 6), [FROT, FGELB, FTUERK, FLILA][i], at(x, 2.64, z)], [cyl(.07, .07, .03, 7), '#6a3f33', at(x, 2.76, z)]]), [heartGeo(.13), '#ff5d78', at(0, 3.2, 0)]], b: [[-.1, 0, -.1, .1, 2.9, .1]] },
  fkiste: { n: 'Raketenkiste', cost: { holz: 12, kohle: 10, funken: 10 }, k: 'frei', g: () => [[box(1, .5, .7), '#a5663c', at(0, .27, 0)], [box(1.06, .08, .76), BEAM, at(0, .5, 0)], [box(1.06, .08, .76), BEAM, at(0, .06, 0)], ...[-.3, 0, .3].flatMap((x, i) => [[cyl(.075, .075, .42, 7), [FROT, FTUERK, FLILA][i], at(x, .8, 0)], [cone(.11, .18, 7), FGELB, at(x, 1.1, 0)], [cyl(.012, .012, .5, 4), BEAM, at(x + .08, .7, -.05)]]), [heartGeo(.1), FGELB, at(0, .28, .36)]], b: [[-.5, 0, -.35, .5, .55, .35]] }
}); FTEIL.flukas = 'lukas'; for (const k of ['fschuss', 'fkette', 'fkiste', 'flukas']) PIECE[k].geo = merge(PIECE[k].g(), true); FTEIL.fschuss = 'schuss'; Object.assign(GEMUET, { fschuss: 3, flukas: 3, fkette: 2, fkiste: 2 });
MOEBEL.fkiste = p => { if (G.t < (p.zund || 0)) return UI.nein(); Net.send({ k: 'frak', id: p.id }); kisteZuenden(p); }; Net.on('frak', m => { const p = St.pieces.get(String(m.id)); if (p && p.t === 'fkiste') kisteZuenden(p); });
function kisteZuenden(p) { p.zund = G.t + 9; for (let i = 0; i < 3; i++) setTimeout(() => { if (St.pieces.get(p.id) === p) rakete(p.x + (i - 1) * .3, p.y + 1.1, p.z, (G.t + i * 2 | 0) % 6, i === 1 ? 1 : 0, 14 + i * 2); }, i * 650); if (isNight(G.abs % 1) && dist2(p, me) < 22) { me.buff = me.buff.filter(b => b.k !== 'feier'); me.buff.push({ n: 'Feierlaune', b: { glueck: 12, lauf: 5 }, t: 420, m: 420, k: 'feier', ic: 'b_fkiste' }); calc(); } }
function festKat() { const k = (Gl.fest || {}).k || {}; for (const t of ['fkette', 'fkiste', 'flukas', 'fschuss']) { const L = KAT.Deko, da = L.includes(t); if (k[t] && PIECE[t] && !da) { L.push(t); UI.lk = -1; } } }

// ---- Licht: vier Laternen sind echt, der Rest leuchtet nur so
function festLampen(add) { const B = FEST; if (!B || B.st < 3) return; add(B.x, B.buden[0].y + 3.4, B.z, 17, '#ffc27a', 1.15, B.x, B.buden[0].y + 7, B.z); for (const q of B.buden) if (q.b.tafel || q.b.tu) { const l = q.li || (q.li = fWelt(q, 0, 2.6)); add(l[0], q.y + 2.6, l[1], 10, '#ffb870', .9); } }

// ===============================================================
// Pro Bild
// ===============================================================
function stepFest(dt) {
  const jetzt = performance.now(), raw = Math.min((jetzt - fUhr) / 1000, allein() ? .4 : 3); fUhr = jetzt; const nm = mouse.l; if (nm && !stepFest.ml) fKlick = 1; stepFest.ml = nm;
  if ((fT -= raw) < 0) {
    fT = .5; const st = festStufe(); if (st && Net.isHost() && me.geladen) { const o = (Gl.fest || {}).o; if (!o || o.d !== festNr() || o.x && (!FEST || FEST.st !== st) && !(FEST && FEST.x === o.x && FEST.z === o.z) && !festFrei(o.x, o.z)) { const p = festSuche(); gl('fest.o', { d: festNr(), ...(p || { x: 0 }) }); } }
    const o = st ? festOrtGl() : null, B = FEST; if (!o ? B : !B || B.st !== st || B.x !== o.x || B.z !== o.z || B.r !== o.r) { const neu = o && st === 3 && B && B.st < 3; if (o) festBau(st, o); else festWeg(); if (neu) { UI.gross('Inselfest', ''); Klang.play('sieg'); for (let i = 0; i < 3; i++) setTimeout(() => { if (FEST) rakete(FEST.x + (i - 1) * 4, FEST.buden[0].y + 1, FEST.z - 6, i, i === 1 ? 1 : 0, 15); }, i * 500); } }
    if (FEST) { const q = quest(); if (FEST.wkey !== [FEST.st, q && q.wer, dorf.length].join()) festWirte(); tafelMalen(); if (st === 3 && Net.isHost()) for (const m of [...G.mobs.values()]) if (MOB[m.type].foe && !MOB[m.type].boss && m.camp === undefined && dist2(m, FEST) < FSICHER - 2) killMob(m); }
    fHeim.length = 0; for (const p of St.pieces.values()) if (FTEIL[p.t]) fHeim.push(p); festKat(); const T = G.abs % 1; if (G.isl > 0 && G.isl < 5 && festTag(tagNr()) && T > FVON && T < .8 && festLeute() > 2 && G.festR !== tagNr()) { G.festR = tagNr(); UI.toast('Auf der Kirschinsel ist heute Fest'); Klang.play('quest'); }
    const boss = [...G.mobs.values()].some(m => MOB[m.type].boss && dist2(m, me) < 60), s = FEST && FEST.st === 3 && dist2(me, FEST) < 36 && !boss && !G.kino && !(dorf[0] && dorf[0].feier) ? 'fest' : null; if (s ? Klang.szene !== s : Klang.szene === 'fest') Klang.szene = s;
  }
  if (FEST) { const T = G.abs % 1; fLichtMat.uniforms.t.value = G.t; fLichtMat.uniforms.k.value = FEST.st < 3 ? 0 : clamp(.25 + smooth(.55, .7, T), 0, 1); fBirnMat.color.setScalar(FEST.st < 3 ? .62 : 1); }
  stepFeuerwerk(dt); try { stepSpiel(raw); } catch (e) { console.warn('Fest', e); festGeh(); festAus(); } schussDemo(); lukasDemo(); festFigur(G.hero, festPres(), me.pitch, Net.me); for (const h of G.heroes.values()) festFigur(h.o, h.pres.fe || null, h.pres.p ? h.pres.p[4] : 0, h.id); fKlick = 0;
}
function stepSpiel(raw) {
  const f = me.fe; if (f) {
    const o = festOrt(f.o), d = FSP[f.sp]; if (!o || me.down || me.dead || me.sleep || G.kino || me.swim && !d.frei) festGeh();
    else { G.build = -1; if (me.reit || me.mit) absitzen(); const l = festLaeuft(o), will = G.locked && !UI.panel && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.Space || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight); if (!will) { f.los = 1; f.weg = 0; }
      if (festHaelt()) { if (Math.abs(me.x - f.x) + Math.abs(me.z - f.z) > .001) { me.x = f.x; me.z = f.z; } me.vx = me.vz = me.kx = me.kz = 0; if (d.blick === 0) me.face = o.r * PI / 2 + d.platz[f.i][2]; else me.face = me.yaw; if (will && f.los && (f.weg += raw) > (l && FS.ich ? .7 : .05)) festGeh(); }
      if (me.fe && f.warte > 0 && (f.warte -= raw) <= 0) festStart(); if (me.fe && f.warte > 0) { const p = festPlatz(o, f.i ^ 1); leuchte(p.x, o.y + 1 + Math.sin(G.t * 4) * .12, p.z, '#ff8fb0', 3.2, .7); }
      if (me.fe && fKlick && festHier(o) && FS.fertig && FS.nach > 1.4 && !UI.panel) festStart(); }
  }
  const S = FS; if (!S) return; if (!festOrt(S.ort.id)) return festAus(); festSchau(S, raw); if (S.ich && (!me.fe || me.fe.o !== S.ort.id)) S.ich = false; if (S.fertig) { S.nach += raw; S.d.step(S, raw); festZahl(); if (S.nach > (me.fe ? 60 : 9)) festAus(); return; }
  S.uhr += raw; S.d.step(S, raw); if (S.sp === 'sumo' && S.duo && S.ich) { const v = S.steh > .22 ? 1 : 0; if (v !== S.stehM) { S.stehM = v; festMelde(S, { st: v }); } } if (FS !== S) return; if (S.d.ende ? S.d.ende(S) : S.uhr > S.d.dauer + .5) festSchluss(S); else if (S.L.every(q => q.id === 'npc' || q.weg > 2.5)) return festAus(); festZahl();
}

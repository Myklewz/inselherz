'use strict';
// ===============================================================
// Küche: frei mischen im Topf. Jede Zutat hat ein paar Geschmäcker, zusammen ergeben sie das Gericht.
// Bekannte Gerichte (DISH) sind besonders gute Treffer. Der Topf gehört beiden: jeder sieht, was der andere hineinwirft.
// Hier steht auch die gemeinsame Seite für Topf, Amboss und Stall (WERK).
// ===============================================================

// ---- Bonus aus dem Dorf (Schmiede, Küche, Garten, Angeln): 0, solange es nichts gibt
const werkBonus = k => { try { return typeof dorfBonus === 'function' ? +dorfBonus(k) || 0 : 0; } catch { return 0; } };

// ---- Geschmäcker: [Name, Farbe, Zeichen, Wirkung je Stärke 1 bis 3]. Reihenfolge wie auf dem Stern, Gegensätze liegen sich gegenüber
const GS = {
  w: ['Wärmend', '#ff9a3c', 'M12 1L19 11L17 20L12 23L7 20L5 11L9 13Z', [{ regen: 25 }, { regen: 45 }, { regen: 70 }]],
  s: ['Süß', '#ff8fc0', 'M1 6L7 10L12 5L17 10L23 6L21 12L23 18L17 14L12 19L7 14L1 18L3 12Z', [{ lauf: 4, xp: 5 }, { lauf: 7, xp: 9 }, { lauf: 10, xp: 14 }]],
  z: ['Zauberhaft', '#c79bff', 'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z', [{ glueck: 8 }, { glueck: 15 }, { glueck: 24 }]],
  f: ['Frisch', '#7fdcff', 'M12 1L19 13L16 21L12 23L8 21L5 13Z', [{ ereg: 20 }, { ereg: 35 }, { ereg: 55 }]],
  d: ['Deftig', '#e0a063', 'M3 8L9 2L17 4L19 11L15 16L18 20L21 19L22 22L19 23L13 17L7 16Z', [{ leben: 15, ruestp: 4 }, { leben: 30, ruestp: 8 }, { leben: 50, ruestp: 12 }]],
  c: ['Scharf', '#ff5342', 'M16 1L19 3L17 6L19 11L15 18L8 22L1 23L8 17L11 10L13 6Z', [{ ang: 4, krit: 1 }, { ang: 7, krit: 2 }, { ang: 11, krit: 4 }]]
}, GSK = Object.keys(GS);
const ZUTAT = {
  beere: { s: 2, f: 1 }, erdbeere: { s: 3 }, melone: { f: 3, s: 1 }, kaktus: { f: 2, s: 1 }, tomate: { f: 1, d: 1 }, karotte: { d: 1, s: 1 }, kuerbis: { w: 2, s: 1 }, mais: { d: 1, w: 1 }, chili: { c: 3, w: 1 }, mondbeere: { z: 3, s: 2 },
  weizen: { d: 1, w: 1 }, ei: { d: 2 }, milch: { d: 1, f: 1 }, fleisch: { d: 3 }, fisch: { d: 2, f: 1 }, brot: { d: 2, w: 1 }, sporen: { z: 2, d: 1 }, glibber: { f: 1, z: 1 }, muschel: { d: 1, z: 1 }, eiskern: { f: 3, z: 1 }, glut: { w: 3, c: 2 },
  k_sonne: { w: 2, s: 1 }, k_dorn: { c: 2 }, k_frost: { f: 2, z: 1 }, k_moor: { z: 2, f: 1 }, k_glut: { c: 2, w: 2 }, k_mond: { z: 2, w: 1 },
  feuermais: { c: 2, d: 2, w: 2 }, frostmelone: { f: 4, z: 1 }, goldkuerbis: { w: 3, d: 2 }, herzbeere: { s: 4, w: 1 }, sternkarotte: { z: 3, d: 2 }, buntei: { d: 2, z: 2 }
};
// Namen nach Haupt- und Nebengeschmack
const FREIN = {
  w: 'Wärmende Brühe', ws: 'Kaminkompott', wz: 'Laternensuppe', wd: 'Ofentopf', wc: 'Feuertopf', s: 'Süßes Mus', sw: 'Süßer Auflauf', sz: 'Traumcreme', sf: 'Fruchtgrütze', sd: 'Süßer Braten', sc: 'Süßscharfes Gelee',
  z: 'Schimmersud', zw: 'Glimmersuppe', zs: 'Sternenpudding', zf: 'Mondtee', zd: 'Rätseltopf', zc: 'Hexenfeuer', f: 'Kühle Schale', fs: 'Obstsalat', fz: 'Frosttee', fd: 'Sommerteller', fc: 'Pikanter Salat',
  d: 'Deftiger Topf', dw: 'Hüttenschmaus', ds: 'Räuberragout', dz: 'Waldgulasch', df: 'Große Brotzeit', dc: 'Räuberpfanne', c: 'Scharfe Soße', cw: 'Drachenatem', cs: 'Teufelsgelee', cz: 'Funkenwirbel', cf: 'Kalte Glut', cd: 'Höllenpfanne'
};
const FREIB = (a, b, n) => { const o = {}; for (const k in GS[a][3][n - 1]) o[k] = Math.round(GS[a][3][n - 1][k] * (b ? 1 : 1.25)); if (b) for (const k in GS[b][3][n - 1]) o[k] = (o[k] || 0) + Math.max(1, Math.round(GS[b][3][n - 1][k] * .6)); return o; };
const freiBild = (a, b, n) => () => [[new THREE.SphereGeometry(.46, 9, 6, 0, TAU, PI * .5, PI * .5), n > 2 ? '#ffd166' : n > 1 ? '#7fb8d8' : '#b98a5e', at(0, .1, 0)], [cyl(.44, .44, .06, 9), GS[a][1], at(0, .11, 0)], ...[...Array(2 + n)].map((_, i) => [i % 2 ? ico(.1, 0) : new THREE.OctahedronGeometry(.12), i % 2 && b ? GS[b][1] : mix(GS[a][1], '#ffffff', .35), at(Math.cos(i * 2.2 + .6) * .22, .19, Math.sin(i * 2.2 + .6) * .2, i, i * 2, 0)]), ...(b ? [[cone(.07, .34, 4), GS[b][1], at(-.2, .34, -.05, 0, 0, .35)]] : [])];
for (const ab in FREIN) for (const n of [1, 2, 3]) { const [a, b = ''] = ab, k = `x_${ab}${n}`; ITEMS[k] = { n: FREIN[ab] + ' ' + '★'.repeat(n), v: [5, 13, 28][n - 1], e: [40, 80, 130][n - 1], k: 'gericht', b: FREIB(a, b, n), d: [480, 600, 720][n - 1], gs: ab }; SYMBOL[k] = freiBild(a, b, n); }
ITEMS.klumpen = { n: 'Grauer Klumpen', v: 1, e: 3, k: 'gericht' }; SYMBOL.klumpen = () => [[lumpy(ico(.42, 1), .35, 3), '#8b8a7c', at(0, 0, 0, 0, 0, 0, 1.15, .8, 1)], [lumpy(ico(.2, 1), .35, 5), '#74735f', at(.28, .2, .1)], [ico(.06, 0), '#a9b86a', at(-.1, .22, .3)], [cyl(.02, .02, .5, 4), '#d9d2b8', at(-.12, .4, 0, .3, 0, .3)]];
ITEMS.spucker = { n: 'Feuerspucke', v: 9, e: 1, k: 'gericht', b: { feuer: 30, lauf: 12 }, d: 25 }; SYMBOL.spucker = () => [[ball(.34), '#b32018', at(0, -.08, 0)], [cyl(.1, .14, .24, 7), '#ffd9a0', at(0, .3, 0)], [cone(.16, .46, 5), '#ff7a2a', at(0, .62, 0)], [cone(.08, .28, 5), '#ffe08a', at(.02, .56, .08)], [ico(.07, 0), '#fff', at(-.12, 0, .28)]];
ITEMS.buntei = { n: 'Buntes Ei', v: 24, e: 20 }; SYMBOL.buntei = () => [[ball(.34, 9, 7), '#ffd6ec', at(0, 0, 0, 0, 0, .3, .85, 1.15, .85)], ...[0, 1, 2, 3, 4, 5, 6].map(i => [ico(.075, 0), ['#8ff5ec', '#c79bff', '#ffd166'][i % 3], at(Math.cos(i * 2.4) * .22, -.2 + i * .07, .16 + Math.sin(i * 1.7) * .08)])];

// ---- Was wird daraus? L = Zutaten im Topf (Schlüssel, auch mehrfach)
const TREFFER = {}; for (const k in DISH) TREFFER[Object.keys(DISH[k].c).sort().join('-')] = k;
const MOEGEN = new Set(['fs', 'cd', 'dw', 'sw', 'sz', 'fz', 'cs']), paarK = (a, b) => [a, b].sort().join('');
function geschmack(L) { const v = { w: 0, s: 0, z: 0, f: 0, d: 0, c: 0 }, n = {}; for (const k of L) { const f = [1, .5, .25, .1][n[k] = (n[k] ?? -1) + 1] || .1; for (const g in ZUTAT[k]) v[g] += ZUTAT[k][g] * f; } return v; }
function kuecheErgebnis(L) {
  const arten = [...new Set(L)].sort(), cost = {}; for (const k of L) cost[k] = (cost[k] || 0) + 1; const v = geschmack(L), o = { v, cost, arten }; if (L.length < 2) return { ...o, art: '' };
  const t = TREFFER[arten.join('-')]; if (t) return { ...o, art: 'gericht', k: t, cost: DISH[t].c };
  const lau = Math.min(v.w, v.f); v.w -= lau; v.f -= lau; // warm und frisch heben sich auf
  if (v.c >= 4.4 && v.f < 2 && !arten.includes('milch')) return { ...o, art: 'spucker', k: 'spucker' };
  const [a, b] = GSK.slice().sort((p, q) => v[q] - v[p] || GSK.indexOf(p) - GSK.indexOf(q)), streit = v.c < 2 ? Math.min(v.s, v.d) : 0; // süß und deftig vertragen sich nur, wenn Schärfe vermittelt
  if (v[a] < 1.5 || lau >= 2.5 || streit >= 2) return { ...o, art: 'klumpen', k: 'klumpen' };
  const zw = v[b] >= Math.max(1.4, v[a] * .4) ? b : '', P = GSK.reduce((s, g) => s + v[g], 0) + (zw && MOEGEN.has(paarK(a, zw)) ? 2 : 0) + (arten.length - 2) - streit * 1.5 - lau, n = P >= 13 ? 3 : P >= 8 ? 2 : 1;
  return { ...o, art: 'frei', k: `x_${a}${zw}${n}`, n, g: a + zw };
}
for (const k in DISH) { const v = geschmack(Object.keys(DISH[k].c)), l = Math.min(v.w, v.f); v.w -= l; v.f -= l; const [a, b] = GSK.slice().sort((p, q) => v[q] - v[p]); ITEMS[k].gs = a + (v[b] >= Math.max(1.4, v[a] * .4) ? b : ''); }

// ---- Was man im Bauch hat, hilft: warm gegen Kälte, frisch gegen Hitze und Feuer, deftig gegen Gift, zauberhaft beim Angeln
const schmeckt = t => { for (const b of me.buff) if (b.k === 'essen' && b.t > 0) { const I = ITEMS[b.ic]; return !!(I && I.gs && I.gs.includes(t)); } return false; };
const kuecheKlima = i => i === 1 ? schmeckt('f') : i === 2 ? schmeckt('w') : false;

// ---- Kochbuch: bekannt ist, was man gekocht hat. Ein paar einfache Dinge kann jeder
const kannJeder = k => !!DISH[k].feuer || k === 'brot' || k === 'eintopf', gerichtKennt = k => !DISH[k] || kannJeder(k) || (Gl.koch && Gl.koch[k] > 0) || !!(Gl.kbk && Gl.kbk[k]);
function kuecheUmzug() { if (Gl.kbv || !Net.isHost()) return; gl('kbv', 1); if (tagNr() > 0 || Object.keys(Gl.koch || {}).length) for (const k in DISH) if (Object.keys(DISH[k].c).every(kenn)) gl('kbk.' + k, 1); } // alte Spielstände behalten jedes Rezept, das sie schon sahen
function wieVielTipp(k) { const n = Object.keys(DISH[k].c).length, wer = NPCS.some(q => Gl.npc[q] !== undefined && auftraege(q).some(a => !a.done && a.i === k)); return wer ? n : Math.min(n - 1, 1 + (freundLvl('rosa') > 1 ? 1 : 0)); } // wer etwas bestellt, verrät auch, was hineingehört
function kuecheMerk(r) { const n = me.name || 'Ihr'; if (r.art === 'gericht') { const neu = !(me.koch[r.k] > 0); if (neu) gl('kb.' + r.k, [0, '', n]); return neu; } if (r.art !== 'frei') return false; const a = Gl.kb && Gl.kb[r.g]; if (a && a[0] >= r.n) return false; gl('kb.' + r.g, [r.n, r.arten.length && Object.entries(r.cost).map(([k, c]) => k + ':' + c).join('-'), n]); return !a; }
const kbZutaten = q => String(q[1]).split('-').flatMap(s => { const [k, c] = s.split(':'); return ZUTAT[k] ? Array(clamp(+c || 1, 1, 4)).fill(k) : []; });

// ---- Kochen. wer = wie viele verschiedene Hände etwas hineingeworfen haben
function kuecheKoche(L, wer = 1, wo) {
  const r = kuecheErgebnis(L); if (!r.k) return null; if (!has(r.cost)) { UI.fehlt(r.cost); return null; } pay(r.cost); const neu = kuecheMerk(r), gut = r.art === 'gericht' || r.art === 'frei', n = gut && (wer > 1 || Math.random() < werkBonus('kueche')) ? 2 : 1; give({ [r.k]: n });
  if (r.art === 'gericht') { me.koch[r.k] = (me.koch[r.k] || 0) + 1; addXp(6 + DISH[r.k].v * .5); if (Object.keys(me.koch).length >= 8) gibFund('koch:8'); } else if (r.art === 'frei') addXp(5 * r.n + (neu ? 15 : 0));
  const F = r.art === 'gericht' ? ['#ffd166', '#fff1a8', '#fff'] : r.art === 'frei' ? r.g.split('').map(g => GS[g][1]).concat('#fff') : r.art === 'spucker' ? ['#ff5342', '#ffb347', '#ffe08a'] : ['#8b8a7c', '#a9b86a'], P = wo || me; topfFx(P.x, P.y + 1, P.z, F, r.art); Net.send({ k: 'gekocht', x: P.x, y: P.y + 1, z: P.z, f: F, a: r.art });
  if (neu) { const t = r.art === 'gericht' ? ITEMS[r.k].n : FREIN[r.g]; UI.gross(t, ''); Net.send({ k: 'gross', a: t, b: '' }); } return { ...r, neu, n1: n };
}
function topfFx(x, y, z, F, art) { const d = Math.hypot(x - me.x, z - me.z); burst(x, y, z, art === 'gericht' ? 34 : art === 'spucker' ? 40 : 16, F, art === 'spucker' ? 5 : 2.4, 1, 3, art === 'klumpen' ? 9 : 4); Klang.play({ gericht: 'sieg', frei: 'craft', spucker: 'bumm', klumpen: 'm_blubb' }[art], d); if (art === 'klumpen') Klang.play('puff', d + 4); if (art === 'gericht') heartsAt(x, y + .4, z, 4); }
Net.on('gekocht', m => { if (Array.isArray(m.f) && Math.hypot(m.x - me.x, m.z - me.z) < 45) topfFx(+m.x, +m.y, +m.z, m.f.map(String).slice(0, 4), m.a); });

// ---- Besonderes Essen: der Klumpen rumpelt im Bauch, Feuerspucke kommt wieder heraus
let speiT = 0, speiN = 0; function kuecheGegessen(k) {
  if (k === 'klumpen') { for (let i = 0; i < 3; i++) setTimeout(() => { if (G.state !== 'spiel') return; Klang.play('m_blubb'); if (me.ground) { me.vy = 2.6; me.ground = false; } if (G.hero) G.hero.nein = .5; burst(me.x, me.y + 1.5, me.z, 5, ['#a9b86a', '#8b8a7c'], 1.2, .8, 1, 2); }, 700 + i * 1500); }
  if (k === 'spucker') { speiT = 25; me.hp = Math.max(1, me.hp - Sx.max * .25); UI.hit(); Klang.play('bumm'); }
}
function stepSpucke(dt) { if (speiT <= 0) return; speiT -= dt; if (me.down || me.dead) { speiT = 0; return; } if ((speiN -= dt) > 0) return; speiN = .16; const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw), an = Math.floor(speiT * 6) % 6 < 4; if (!an) return; for (let i = 1; i < 6; i++) burst(me.x + fx * i * .55, me.y + 1.45 - i * .06, me.z + fz * i * .55, 1, ['#ff5342', '#ffb347', '#ffe08a'], .7, 1 + i * .15, .4, -1); for (const m of G.mobs.values()) { const x = m.x - me.x, z = m.z - me.z, L = Math.hypot(x, z); if (MOB[m.type].foe && m.st !== 6 && L < 3.8 + m.r && (x * fx + z * fz) / (L || 1) > .6 && Math.abs(m.y - me.y) < 2.4 && sieht(m, me)) hitMob(m, { d: Math.max(1, Math.round((me.eq.waffe ? itemDmg(me.eq.waffe) : 4) * .22)) }, 0, 0); } }

// ===============================================================
// Die Seite für Topf, Amboss und Stall
// ===============================================================
const WERK = { art: null, p: null, c: null, key: '', t: 0, sicht: 'topf' }, WERKART = {}; // WERKART[art] = { titel, mal(inhalt), bild(dt), zu() }
function werkAuf(art, p) { if (G.state !== 'spiel' || me.dead || me.down || G.kino || G.fmod || UI.rd && !UI.rd.mit) return; UI.closeAll(true); Object.assign(WERK, { art, p, c: null, key: '', sicht: art }); UI.panel = 'werk'; UI.blick = 'ich'; G.build = -1; for (const i of ['werk', 'fl1', 'zu']) $(i).hidden = false; Klang.play('blatt'); unlock(); werkMal(); }
function werkMal() { const A = WERKART[WERK.art], c = $('wki'), fo = [...c.querySelectorAll('.rolle')].map(e => e.scrollTop), S1 = WERK.art + WERK.sicht; WERK.c = null; $('wkt').textContent = A.titel(); c.className = 'wk-' + WERK.art; $('wkk').replaceChildren(...(A.kopf ? A.kopf() : [])); c.replaceChildren(...A.mal()); if (WERK.alt === S1) [...c.querySelectorAll('.rolle')].forEach((e, i) => e.scrollTop = fo[i] || 0); WERK.alt = S1; WERK.key = werkKey(); }
const werkKey = () => JSON.stringify([Gl.st, Gl.kb, Gl.m, WERK.p && WERK.p.c]);
function stepWerk(dt) {
  stepSpucke(dt); kuecheUmzug(); stepZucht(dt); if (UI.panel !== 'werk') { if (WERK.art) { const A = WERKART[WERK.art]; WERK.art = null; WERK.c = null; if (A.zu) A.zu(); } return; }
  const A = WERKART[WERK.art], p = WERK.p; if (p && p.id && !p.fest && !St.pieces.has(p.id) || p && dist(p, me) > 6 || me.down || me.dead) return UI.close(); if ((WERK.t -= dt) < 0) { WERK.t = .4; if (!A.fest || !A.fest()) { if (werkKey() !== WERK.key) werkMal(); } } if (A.bild) A.bild(dt);
}
const wkKnopf = (ic, t, f, an) => { const b = el('button', 'wkr' + (an ? ' an' : '')); b.title = t; b.append(UI.img(ic)); b.onclick = f; return b; };
const gsBild = (g, c = '') => { const s = el('span', 'gs ' + c); s.title = GS[g][0]; s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GS[g][2]}" fill="${GS[g][1]}"/><path d="${GS[g][2]}" fill="#fff" opacity=".28" clip-path="polygon(0 0,52% 0,40% 100%,0 100%)"/></svg>`; return s; };
const gsZeile = k => { const e = el('span', 'gsz'), z = ZUTAT[ITEMS[k].k === 'fisch' ? 'fisch' : k] || Object.fromEntries((ITEMS[k].gs || '').split('').map(g => [g, 1])); for (const g of GSK) for (let i = 0; i < (z[g] || 0); i++) e.append(gsBild(g)); return e; };

// ---- Der Topf: Inhalt je Kochtopf, für beide gleich. Bezahlt wird erst beim Kochen, liegen gebliebenes kostet nichts
const TOEPFE = new Map(), topfL = id => TOEPFE.get(id) || TOEPFE.set(id, []).get(id);
function topfTu(id, a, k, wer = Net.me, fremd) { const L = topfL(id); if (a === '+') { if (L.length > 3 || !ZUTAT[k]) return; L.push([k, wer]); } else if (a === '-') { const i = L.findIndex(q => q[0] === k); if (i < 0) return; L.splice(i, 1); } else L.length = 0; if (!fremd) Net.send({ k: 'topf', id, a, z: k }); if (UI.panel === 'werk' && WERK.art === 'topf' && WERK.p.id === id) { const r = kuecheErgebnis(L.map(q => q[0])); if (a === '+') { Klang.play('plopp'); WERK.platsch = 1; if (L.length > 1) Klang.play(r.art === 'gericht' ? 'fund2' : r.art === 'frei' ? 'tropf' : 'm_blubb'); } werkMal(); } }
Net.on('topf', (m, from) => { if (['+', '-', '0'].includes(m.a)) topfTu(String(m.id), m.a, String(m.z), from, true); });
Net.on('topfq', (m, from) => { const L = TOEPFE.get(m.id); if (L && L.length) Net.send({ k: 'topfa', to: from, id: m.id, L }); }); Net.on('topfa', m => { if (Array.isArray(m.L) && !topfL(m.id).length) { TOEPFE.set(m.id, m.L.filter(q => ZUTAT[q[0]]).slice(0, 4)); if (UI.panel === 'werk' && WERK.art === 'topf') werkMal(); } });
const zBild = k => k === 'fisch' ? 'f_sardine' : k, zutatDa = () => Object.keys(ZUTAT).filter(k => vorrat(k) > 0);
function topfKoch() {
  const p = WERK.p, Q = topfL(p.id), L = Q.map(q => q[0]), r = kuecheErgebnis(L); if (!r.k) return UI.nein(); if (!has(r.cost)) return UI.fehlt(r.cost);
  if ((r.art === 'klumpen' || r.art === 'spucker') && r.arten.some(k => (ITEMS[k] || {}).v >= 20) && !WERK.sicher) { WERK.sicher = 1; WERK.ruettel = 1; Klang.play('m_blubb'); return werkMal(); } // Wertvolles gibt der Topf nicht beim ersten Mal her
  WERK.sicher = 0; const e = kuecheKoche(L, new Set(Q.map(q => q[1])).size, p); if (!e) return; WERK.fertig = [e.k, e.n1]; topfTu(p.id, '0'); if (e.art === 'spucker') G.shake = .3; if (G.hero) G.hero.sv = e.art === 'klumpen' ? 0 : 2.4; if (e.art === 'klumpen' && G.hero) G.hero.nein = .6; werkMal();
}
WERKART.topf = {
  titel: () => WERK.sicht === 'buch' ? 'Kochbuch' : 'Kochtopf',
  kopf: () => [wkKnopf('b_topf', 'Kochtopf', () => { WERK.sicht = 'topf'; werkMal(); Klang.play('blatt'); }, WERK.sicht === 'topf'), wkKnopf('buchi', 'Kochbuch', () => { WERK.sicht = 'buch'; werkMal(); Klang.play('blatt'); }, WERK.sicht === 'buch'), wkKnopf('trank', 'Tränke', () => { UI.station = 'topf'; UI.open('buch', 'bau'); })],
  mal() { return WERK.sicht === 'buch' ? kochbuch() : topfSeite(); },
  bild(dt) { if (WERK.c) topfBild(WERK.c, dt); }
};
function topfSeite() {
  const id = WERK.p.id, Q = topfL(id), L = Q.map(q => q[0]), r = kuecheErgebnis(L), oben = el('div', 'topfo'), c = el('canvas', 'topfc'); c.width = 760; c.height = 300; WERK.c = c; WERK.r = r; oben.append(c);
  const z = el('div', 'topfz'); for (let i = 0; i < 4; i++) { const q = Q[i], b = el(q ? 'button' : 'div', 'tslot' + (q ? ' voll' : '')); if (q) { b.append(UI.img(zBild(q[0]))); if (q[1] !== Net.me) b.classList.add('andere'); b.title = q[0] === 'fisch' ? 'Fisch' : ITEMS[q[0]].n; b.onclick = () => { WERK.sicher = 0; topfTu(id, '-', q[0]); Klang.play('blatt'); }; } z.append(b); }
  const kn = el('button', 'loeffel ' + (r.art === 'frei' ? 'passt' : r.art || 'leer') + (WERK.sicher ? ' sicher' : '')); kn.setAttribute('aria-label', 'Kochen'); kn.append(UI.img(WERK.sicher ? 'klumpen' : 'loeffel')); kn.disabled = !r.k; kn.onclick = topfKoch; z.append(kn);
  const e = el('div', 'topfe'), bek = r.art === 'gericht' ? gerichtKennt(r.k) : r.art === 'frei' && Gl.kb && Gl.kb[r.g]; if (r.k) { if (bek) { e.append(UI.img(r.k), (() => { const d = el('div'); d.append(el('b', '', ITEMS[r.k].n), el('small', '', werteText(ITEMS[r.k].b || {}))); return d; })()); } else if (r.art === 'frei' || r.art === 'gericht') { const i = UI.img(r.k); i.className = 'unbek'; e.append(i); } if (r.art === 'gericht') e.append(...UI.cost(r.cost)); } else if (WERK.fertig) e.append(UI.img(WERK.fertig[0]), el('b', '', `${WERK.fertig[1]}× ${ITEMS[WERK.fertig[0]].n}`));
  z.append(e); oben.append(z); const g = el('div', 'gitter'), D1 = zutatDa(); g.append(...D1.map(k => { const im = L.filter(x => x === k).length, b = UI.ding1(zBild(k), kurz(vorrat(k) - im), im > 0, () => { if (vorrat(k) <= im || Q.length > 3) return Klang.play('nein'); WERK.sicher = 0; WERK.fertig = null; topfTu(id, '+', k); }, k === 'fisch' ? 'Fisch' : ITEMS[k].n); b.classList.add('zut'); const s = el('span', 'gsz'); for (const q of GSK) if (ZUTAT[k][q]) for (let i = 0; i < ZUTAT[k][q]; i++) s.append(gsBild(q)); b.append(s); if (vorrat(k) <= im) b.classList.add('alle'); return b; })); return [oben, D1.length ? UI.rolle([g]) : el('p', 'leerer', 'Nichts zum Kochen da.')];
}
function kochbuch() {
  const mini = (L, zeig = 9) => { const s = el('span', 'minis'); L.forEach((k, i) => { if (i < zeig) { const m = UI.img(zBild(k)); m.title = k === 'fisch' ? 'Fisch' : ITEMS[k].n; if (vorrat(k) < 1) m.className = 'fehlt'; s.append(m); } else s.append(el('i', 'ratet')); }); return s; }, kochen = (L, k) => () => { const e = kuecheKoche(L, 1, WERK.p); if (e && G.hero) G.hero.sv = 2; werkMal(); };
  const D1 = Object.keys(DISH).map(k => { const an = gerichtKennt(k), Z = Object.keys(DISH[k].c), e = el(an ? 'button' : 'div', 'blatt rez' + (an ? has(DISH[k].c) ? '' : ' arm' : ' unb')); e.append(UI.img(k), el('b', '', an ? DISH[k].n : '???'), mini(Z, an ? 9 : wieVielTipp(k))); if (an) { const s = el('small', '', werteText(DISH[k].b || {}) || `+${DISH[k].e} Leben`); e.append(s); const L = Z.length > 1 ? Z : [Z[0], Z[0]]; e.onclick = DISH[k].feuer ? () => { const r = REC.find(q => q.i === k); if (!kannBauen(r)) return UI.fehlt(r.c); machViele(r, 1); werkMal(); } : kochen(L, k); } return [an ? 0 : 1, e]; }).sort((a, b) => a[0] - b[0]);
  const F = Object.keys(FREIN).map(g => { const q = Gl.kb && Gl.kb[g]; if (!q) return null; const L = kbZutaten(q), k = `x_${g}${q[0]}`, c = {}; for (const x of L) c[x] = (c[x] || 0) + 1; const e = el('button', 'blatt rez' + (has(c) ? '' : ' arm')); e.append(UI.img(k), el('b', '', ITEMS[k].n), mini(L), el('small', '', werteText(ITEMS[k].b)), el('small', 'von', q[2] || '')); e.onclick = kochen(L, k); return e; }).filter(Boolean);
  const u = (t, a, b) => { const h = el('h3', 'buchk', t); h.append(el('span', 'zahl1', ` ${a} / ${b}`)); return h; }, B = L => { const d = el('div', 'blaetter'); d.append(...L); return d; }; return [UI.rolle([...(F.length ? [u('Eure Erfindungen', F.length, Object.keys(FREIN).length), B(F)] : []), u('Gerichte', D1.filter(q => !q[0]).length, D1.length), B(D1.map(q => q[1]))])];
}
SYMBOL.loeffel = () => [[cyl(.05, .06, 1, 6), '#c89664', at(.1, .2, 0, 0, 0, -.5)], [new THREE.SphereGeometry(.26, 8, 5, 0, TAU, PI * .45, PI * .55), '#a5663c', at(-.18, -.2, 0, 0, 0, -.3)], [cyl(.23, .23, .04, 8), '#ffb347', at(-.2, -.2, 0, 0, 0, -.3)]];

// ---- Topf und Geschmacksstern gezeichnet: Farbe der Suppe, Blasen und Dampf zeigen, wohin es geht
const kImg = {}, kBild = k => { let i = kImg[k]; if (!i) { i = kImg[k] = new Image(); i.src = Foto.bild(k); } return i; }, gsP = {}, topfB = [...Array(14)].map((_, i) => ({ x: (i * .37) % 1, t: i / 14 })); let topfT = 0, topfV = null;
function vieleck(g, P, f) { g.fillStyle = f; g.beginPath(); for (let i = 0; i < P.length; i += 2) i ? g.lineTo(P[i], P[i + 1]) : g.moveTo(P[i], P[i + 1]); g.closePath(); g.fill(); }
function topfBild(c, dt) {
  const g = c.getContext('2d'), r = WERK.r, Q = topfL(WERK.p.id); topfT += dt; if (!topfV) topfV = { w: 0, s: 0, z: 0, f: 0, d: 0, c: 0 }; const V = r.v, k1 = 1 - Math.exp(-9 * dt); let sum = 0; for (const q of GSK) { topfV[q] = lerp(topfV[q], V[q], k1); sum += topfV[q]; } WERK.platsch = Math.max(0, (WERK.platsch || 0) - dt * 2.2); WERK.ruettel = Math.max(0, (WERK.ruettel || 0) - dt * 1.4);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 760, 300); const wild = r.art === 'spucker' ? 1 : r.art === 'klumpen' ? .4 : r.art ? .25 : .06; g.save(); g.translate(190 + Math.sin(topfT * 38) * (WERK.ruettel * 9 + (r.art === 'spucker' ? 2 : 0)), 0);
  for (let i = 0; i < 7; i++) { const x = -96 + i * 32, h = 34 + Math.sin(topfT * 9 + i * 2.1) * 9; vieleck(g, [x - 17, 288, x + 17, 288, x + Math.sin(topfT * 6 + i) * 6, 288 - h], i % 2 ? '#ff8a3a' : '#ffb347'); vieleck(g, [x - 8, 288, x + 8, 288, x, 288 - h * .5], '#ffe9a0'); }
  const K = [-150, 128, 150, 128, 142, 200, 104, 252, 0, 268, -104, 252, -142, 200]; vieleck(g, K, '#4a4555'); vieleck(g, [-150, 128, -52, 128, -40, 262, -104, 252, -142, 200], '#6a6478'); vieleck(g, [-52, 128, 60, 128, 34, 264, -40, 262], '#575167'); vieleck(g, [-150, 128, -112, 128, -110, 246, -142, 200], '#7d778c');
  let R0 = .42, G1 = .55, B1 = .62; if (sum > .1) { R0 = G1 = B1 = 0; for (const q of GSK) { _kc.set(GS[q][1]); const w = topfV[q] / sum; R0 += _kc.r * w; G1 += _kc.g * w; B1 += _kc.b * w; } } if (r.art === 'klumpen') { R0 = lerp(R0, .5, .75); G1 = lerp(G1, .52, .75); B1 = lerp(B1, .4, .75); } const F = (k, w = 0) => `rgb(${Math.min(255, (R0 * k + w) * 255) | 0},${Math.min(255, (G1 * k + w) * 255) | 0},${Math.min(255, (B1 * k + w) * 255) | 0})`;
  const E = (ry, rx, y, f) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, u = Math.cos(a) * rx, v = y + Math.sin(a) * ry + Math.sin(topfT * 3 + i * 1.7) * (1 + WERK.platsch * 7); i ? g.lineTo(u, v) : g.moveTo(u, v); } g.closePath(); g.fill(); }; vieleck(g, [-160, 128, -118, 101, 0, 90, 118, 101, 160, 128, 118, 155, 0, 166, -118, 155], '#3a3546'); E(27, 136, 128, F(.8)); E(20, 112, 126, F(1)); E(10, 62, 122, F(1, .1));
  Q.forEach((q, i) => { const im = kBild(zBild(q[0])), a = topfT * .5 + i * 1.7, x = Math.cos(a) * 70, y = 112 + Math.sin(a) * 9 + Math.sin(topfT * 2.4 + i) * 3; if (im.complete && im.naturalWidth) g.drawImage(im, x - 31, y - 38, 62, 62); });
  for (const b of topfB) { b.t += dt * (.35 + wild * 1.6); if (b.t > 1) { b.t -= 1; b.x = Math.random(); } const x = (b.x - .5) * 210, s = b.t * (r.art === 'klumpen' ? 15 : 8); if (sum > .1) { g.globalAlpha = 1 - b.t; vieleck(g, [x, 126 - s, x + s, 126, x, 126 + s * .7, x - s, 126], F(1, .22)); } const h = 100 - b.t * 96, w = 7 + b.t * 17, u = x * .8 + Math.sin(topfT * 1.4 + b.x * 9 + b.t * 4) * 14; g.globalAlpha = (sum > .1 ? .55 : .14) * (1 - b.t) * Math.min(1, b.t * 5); vieleck(g, [u, h - w, u + w, h, u + w * .3, h + w, u - w, h + w * .3], r.art === 'gericht' ? '#ffd766' : r.art === 'spucker' ? '#ff6a3a' : r.art === 'klumpen' ? '#8f9a55' : '#fff'); if (r.art === 'gericht' && b.x > .45) { g.globalAlpha = 1 - b.t; const q = 6 + 5 * Math.sin(topfT * 9 + b.x * 20); vieleck(g, [u, h - q * 2, u + q * .5, h, u, h + q * 2, u - q * .5, h], '#fff6cf'); } } g.globalAlpha = 1; g.restore();
  // Stern der Geschmäcker
  const X = 560, Y = 152, R1 = 108, ec = (i, m) => [X + Math.sin(i / 6 * TAU) * R1 * m, Y - Math.cos(i / 6 * TAU) * R1 * m]; for (const [m, f] of [[1, '#1b0f2455'], [.66, '#ffffff12'], [.33, '#ffffff14']]) { const P = []; for (let i = 0; i < 6; i++) P.push(...ec(i, m)); vieleck(g, P, f); }
  for (let i = 0; i < 6; i++) { const a = GSK[i], b = GSK[(i + 1) % 6], m = .07 + Math.min(1, topfV[a] / 4.6) * .93, n = .07 + Math.min(1, topfV[b] / 4.6) * .93, [x1, y1] = ec(i, m), [x2, y2] = ec(i + 1, n), mx = (x1 + x2) / 2 * .8 + X * .2, my = (y1 + y2) / 2 * .8 + Y * .2; vieleck(g, [X, Y, x1, y1, mx, my], GS[a][1]); vieleck(g, [X, Y, mx, my, x2, y2], mix(GS[b][1], '#2a1636', .16)); }
  for (let i = 0; i < 6; i++) { const q = GSK[i], [x, y] = ec(i, 1.2), s = 1.5 + Math.min(1, topfV[q] / 6) * .5; g.save(); g.translate(x - 12 * s, y - 12 * s); g.scale(s, s); g.globalAlpha = topfV[q] > .3 ? 1 : .42; g.fillStyle = GS[q][1]; g.fill(gsP[q] || (gsP[q] = new Path2D(GS[q][2]))); g.restore(); }
}
const _kc = new THREE.Color();

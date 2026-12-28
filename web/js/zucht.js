'use strict';
// ===============================================================
// Garten und Tiere: Boden, Nachbarn und Klima entscheiden über die Ernte, nebeneinander kreuzen sich Sorten.
// Wollis und Hühner haben Namen, Vorlieben, Zuneigung und vererben ihre Merkmale.
// ===============================================================

// ---- Beet: c = [Sorte, gepflanzt, gegossen, Boden 0 bis 3, was zuletzt hier stand]
const ZEHRT = { weizen: 1, karotte: 0, erdbeere: 0, tomate: 0, herzbeere: 0, sternkarotte: 0 }; // Weizen lockert den Boden, die anderen zehren
const GUTN = { mais: ['kuerbis', 'melone', 'chili'], kuerbis: ['mais', 'weizen'], melone: ['mais', 'mondbeere'], tomate: ['karotte', 'erdbeere'], karotte: ['tomate', 'mondbeere'], erdbeere: ['tomate', 'weizen'], weizen: ['erdbeere', 'kuerbis'], chili: ['mais'], mondbeere: ['karotte', 'melone'] };
const SCHLN = { chili: ['erdbeere', 'melone'], erdbeere: ['chili'], melone: ['chili'], tomate: ['kuerbis'], kuerbis: ['tomate'], mondbeere: ['mais'], mais: ['mondbeere'] };
const KREUZ = { 'chili-mais': 'feuermais', 'melone-mondbeere': 'frostmelone', 'kuerbis-weizen': 'goldkuerbis', 'erdbeere-tomate': 'herzbeere', 'karotte-mondbeere': 'sternkarotte' }, sorteV = k => CROPFORM[k] || k;
const GEDEIHT = { 1: ['chili melone mais feuermais goldkuerbis', 'erdbeere karotte frostmelone mondbeere'], 2: ['frostmelone karotte sternkarotte', 'tomate chili melone mais feuermais'], 3: ['mondbeere kuerbis frostmelone sternkarotte', 'weizen mais erdbeere'], 4: ['chili feuermais tomate herzbeere', 'frostmelone weizen erdbeere karotte'] };
const klimaZ = k => { const q = GEDEIHT[G.isl]; return !q ? 1 : q[0].split(' ').includes(k) ? .7 : q[1].split(' ').includes(k) ? 1.45 : 1; }, cropD = k => CROP[k][0] * klimaZ(k);
const boden = p => p.c && p.c[3] !== undefined ? clamp(p.c[3] | 0, 0, 3) : 1, BODENF = [.7, 1, 1.3, 1.6];
function giess(p) { const c = p.c, d = cropD(c[0]) * .58; act(['c', p.id, [c[0], +(G.abs - wuchs(p) * d).toFixed(3), 1, ...c.slice(3)]]); }
function nachbarn(p) { const o = []; for (const q of St.pieces.values()) if (q !== p && q.t === 'beet' && q.c && q.c[0] && Math.abs(q.y - p.y) < 1.5 && Math.hypot(q.x - p.x, q.z - p.z) < 2.75) o.push(q); return o; }
function nachbarW(k, N) { let g = 0, s = 0; const a = sorteV(k); for (const q of N) { const b = sorteV(q.c[0]); if ((GUTN[a] || []).includes(b)) g++; else if ((SCHLN[a] || []).includes(b)) s++; } return Math.min(2, g) - Math.min(2, s); }
const kreuzung = (a, b) => KREUZ[[a, b].sort().join('-')];
const ernteN = (k, b, w, e = 0) => CROP[k][1] * (1 + e / 100 + werkBonus('garten')) * BODENF[b] * (1 + .2 * w);
// Beete ändert nur ein Laptop, der andere bittet darum. Ernten beide im selben Augenblick, gibt es trotzdem nur eine Ernte
function beetTu(p, a, x) { if (Net.isHost()) beetMach(p.id, a, x, Net.me); else Net.send({ k: 'beetop', to: Net.host(), id: p.id, a, x }); }
Net.on('beetop', (m, from) => { if (Net.isHost()) beetMach(m.id, String(m.a), m.x || {}, from); });
function beetMach(id, a, x, von) {
  const p = St.pieces.get(id); if (!p || p.t !== 'beet') return; const da = p.c && p.c[0], b = boden(p), alt = (p.c && p.c[4]) || 0, sag = o => { const m = { k: 'beetok', id, von, ...o }; beetFx(m); Net.send(m); };
  if (a === 'giess') { if (!da || p.c[2] || wuchs(p) >= 1) return; giess(p); return sag({ f: 'nass' }); }
  if (a === 'saat') { const k = String(x.z); if (da || !CROP[k] || !(me.inv['s_' + k] > 0)) return sag({ f: 'nein' }); me.inv['s_' + k]--; act(['c', id, [k, +G.abs.toFixed(3), 0, b, alt]]); return sag({ f: 'erde' }); }
  if (a === 'dung') { const k = String(x.z); if (da || b > 2 || k !== 'klumpen' && !k.startsWith('f_') || !(me.inv[k] > 0)) return sag({ f: 'nein' }); me.inv[k]--; act(['c', id, [0, 0, 0, b + 1, alt]]); return sag({ f: 'dung' }); }
  if (a !== 'ernte' || !da || wuchs(p) < 1) return; const k = p.c[0], N = nachbarn(p), n = Math.max(1, Math.floor(ernteN(k, b, nachbarW(k, N), +x.e || 0) + Math.random() * .8)), g = { [k]: n, ['s_' + k]: 1 + (Math.random() < .35) };
  act(['c', id, [0, 0, 0, clamp(b + (ZEHRT[k] ?? -1) - (alt === k ? 1 : 0), 0, 3), k]]); me.stat.ernte = st('ernte') + 1; addXp(8 + ITEMS[k].v); let h = null; for (const q of N) { const s = wuchs(q) >= .6 && kreuzung(k, q.c[0]); if (s && Math.random() < .16 + .08 * b + (istPurpur(G.abs) ? .3 : 0)) { h = s; g['s_' + s] = 2; break; } }
  give(g, von !== Net.me); const neu = h && !(Gl.sorte && Gl.sorte[h]); if (neu) gl('sorte.' + h, 1); sag({ f: 'ernte', z: k, g, h, neu: neu ? 1 : 0 });
}
function beetFx(m) {
  const p = St.pieces.get(m.id); if (!p) return; const d = dist(p, me); if (m.f === 'nein') { if (m.von === Net.me) UI.nein(); return; } if (m.von === Net.me && m.g && !Net.isHost()) for (const k in m.g) if (ITEMS[k]) UI.gain(k, m.g[k]);
  if (m.f === 'nass') { burst(p.x, p.y + .9, p.z, 14, ['#6cc4ea', '#bfe6f2'], 1.8, .7, .5); Klang.play('wasser', d); } if (m.f === 'erde') Klang.play('erde', d); if (m.f === 'dung') { burst(p.x, p.y + .5, p.z, 16, ['#4a2f1f', '#6b4a35', '#8fc46a'], 1.8); Klang.play('erde', d); }
  if (m.f === 'ernte' && CROP[m.z]) { burst(p.x, p.y + .6, p.z, 12, [CROP[m.z][2], '#5fae5a'], 2.5); Klang.play('quest', d); if (m.h && CROP[m.h]) { burst(p.x, p.y + 1, p.z, 30, [CROP[m.h][2], '#fff', '#ffd166'], 3, 1.1, 3, 3); if (m.neu) { UI.gross(ITEMS[m.h].n, ''); Klang.play('sieg'); } } }
} Net.on('beetok', beetFx);
// Leeres Beet: säen oder düngen. Klumpen aus der Küche und Fische machen den Boden wieder fett
function beetLeer(p) {
  const O = Object.keys(CROP).filter(k => me.inv['s_' + k] > 0).map(k => ({ ic: k, t: `${ITEMS[k].n} (${me.inv['s_' + k]} Saat)`, s: `${dez(Math.round(cropD(k) * 10) / 10)} Tage`, f: () => beetTu(p, 'saat', { z: k }) }));
  if (boden(p) < 3) for (const k of ['klumpen', fischKeys()[0]]) if (k && me.inv[k] > 0) O.push({ ic: k, t: `${ITEMS[k].n} (${me.inv[k]})`, s: '', f: () => beetTu(p, 'dung', { z: k }) }); if (!O.length) return UI.nein('s_weizen'); UI.wahl('Was willst du säen?', O);
}
// Boden sieht man: fahl und rissig oder dunkel und satt
const BODENC = ['#b59a76', '', '#5a3a26', '#3b2417'], bodenGeo = []; function zeigBoden(p) { const b = boden(p); if (p.bo === b) return; p.bo = b; if (p.bm) { p.m.remove(p.bm); p.bm = null; } if (b === 1) return; const g = bodenGeo[b] || (bodenGeo[b] = merge([...[-.55, 0, .55].map(x => [box(.43, .1, 1.64), BODENC[b], at(x, .19, 0)]), ...(b === 3 ? [-.5, -.1, .35, .6].map((z, i) => [ico(.05, 0), '#7fbf5a', at((i % 3 - 1) * .5 + .12, .25, z)]) : [])], true)); p.bm = new THREE.Mesh(g, pieceMat); p.bm.receiveShadow = true; p.m.add(p.bm); }

// ---- Tiere: c = [Anzahl, zuletzt geerntet, [Tier, ...]], Tier = [Name, Farbe, Ertrag 1 bis 5, Gabe 0 bis 3, Zuneigung 0 bis 5, Tag gestreichelt, Tag gefüttert, Leibspeise, erwachsen ab, ruht bis]
const TNAMEN = { stall: ['Flocke', 'Wattebausch', 'Knolle', 'Mampf', 'Lore', 'Pudding', 'Socke', 'Hannelore', 'Krümel', 'Willi', 'Muckel', 'Berta'], huehner: ['Gerda', 'Gerda II', 'Gerti', 'Frau Gerda', 'Gerdine', 'Gertrud', 'Klein Gerda', 'Gerdchen'] };
const TFARB = { stall: ['#ffffff', '#c98f62', '#8a8794', '#ffb3cd', '#a9d8ff', '#ffd76a'], huehner: ['#ffffff', '#d99a5e', '#75707f', '#ffc4d6', '#b9f0c9', '#ffd76a'] }, LEIB = ['karotte', 'erdbeere', 'mais', 'weizen', 'tomate', 'kuerbis'], GABEB = { stall: ['', 'feinwolle', 'milch', 'k_sonne'], huehner: ['', 'buntei', 'ei', 'muschel'] };
const tZahl = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; }, tierNeu = (t, h) => [TNAMEN[t][h % TNAMEN[t].length], 0, 2, 0, 1, 0, 0, (h >>> 5) % LEIB.length, 0, 0], tMax = p => p.t === 'huehner' ? 4 : 3;
const tierName = (t, L, n) => { const N = TNAMEN[t]; let i = Math.max(0, N.indexOf(n[0])), v = 0; while (L.some(q => q[0] === n[0]) && v++ < N.length) n[0] = N[i = (i + 1) % N.length]; return n; }; // kein Name doppelt im selben Stall
const tiere = p => { const n = p.c ? p.c[0] | 0 : 0, L = p.c && Array.isArray(p.c[2]) ? p.c[2] : []; const o = []; for (let i = 0; i < n; i++) o.push(L[i] ? [...L[i]] : tierName(p.t, o, tierNeu(p.t, tZahl(p.id + i)))); return o; }; // alte Ställe: jedes Tier bekommt Namen und Vorliebe
const gross1 = T => !(T[8] > G.abs), tErtrag = T => gross1(T) ? (.6 + .2 * T[2]) * (1 + .1 * (T[4] - 1)) : 0;
function stallErtrag(p) { const d = Math.min(2, G.abs - (p.c ? p.c[1] : 0)), T = p.c ? tiere(p) : [], H = p.t === 'huehner', o = {}, n = Math.floor(d * T.reduce((a, t) => a + tErtrag(t), 0) * (H ? 2 : 1.5) + 1e-6); if (n < 1) return null; if (H) o.ei = n; else { o.wolle = n * 2; o.milch = Math.ceil(n / 2); } for (const t of T) if (t[3] && t[4] > 2 && gross1(t)) { const k = GABEB[p.t][t[3]], m = Math.floor(d); if (m) o[k] = (o[k] || 0) + m; } return o; }
// Alles, was Tiere verändert, macht nur ein Laptop. So geht nichts doppelt und nichts verloren
function stallTu(p, a, x) { if (Net.isHost()) return stallMach(p.id, a, x, Net.me); Net.send({ k: 'stallop', to: Net.host(), id: p.id, a, x }); }
Net.on('stallop', (m, from) => { if (Net.isHost()) stallMach(m.id, String(m.a), m.x, from); });
Net.on('stallok', m => stallFx(m)); function stallFx(m) { const p = St.pieces.get(m.id); if (!p) return; const a = stalltiere.get(p.id + m.i), P = a || { x: p.x, y: p.y + .8, z: p.z }; if (m.f === 'nein') { if (!m.to || m.to === Net.me) UI.nein(m.z); return; } if (m.f === 'baby') { heartsAt(P.x, P.y + 1, P.z, 12); Klang.play('sieg'); UI.gross(m.n, ''); return; } if (m.g && m.von === Net.me && !Net.isHost()) for (const k in m.g) if (ITEMS[k]) UI.gain(k, m.g[k]); heartsAt(P.x, P.y + 1, P.z, m.f === 'lieb' ? 9 : 4); if (a && a.v !== undefined) { a.v = 0; a.t = 1.6; } Klang.play(m.f === 'mampf' ? 'plopp' : 'herz', dist(me, P)); }
function stallMach(id, a, x, von) {
  const p = St.pieces.get(id); if (!p || a !== 'neu' && (!p.c || !p.c[0])) return; const T = tiere(p), i = x && x.i | 0, t = T[i], tag = tagNr() + 1, setz = (n = p.c[1]) => act(['c', id, [T.length, n, T]]), sag = o => { const m = { k: 'stallok', id, i, ...o }; stallFx(m); Net.send(m); }, nein = z => { if (von === Net.me) UI.nein(z); else Net.send({ k: 'stallok', to: von, id, f: 'nein', z }); };
  if (a === 'neu') { if (T.length >= tMax(p) || !Array.isArray(x.z)) return; T.push(tierName(p.t, T, x.z)); act(['c', id, [T.length, p.c && p.c[0] ? p.c[1] : +G.abs.toFixed(3), T]]); return; }
  if (a === 'ernte') { const o = stallErtrag(p); if (!o) return nein(); if (!has({ weizen: T.length })) return nein('weizen'); pay({ weizen: T.length }); setz(+G.abs.toFixed(3)); give(o, von !== Net.me); addXp(6 * T.length); return sag({ f: 'gut', von, g: o }); }
  if (!t) return; if (a === 'lieb') { if (t[5] === tag) return sag({ f: 'gut' }); t[5] = tag; if (t[4] < 3) t[4]++; setz(); return sag({ f: 'lieb' }); }
  if (a === 'futter') { const k = LEIB.includes(x.z) ? x.z : null; if (!k || !(me.inv[k] > 0)) return nein(k); if (t[6] === tag) return nein(); pay({ [k]: 1 }); t[6] = tag; const lieb = LEIB[t[7]] === k; if (lieb && t[4] < 5) t[4]++; if (lieb) t[10] = 1; setz(); return sag({ f: lieb ? 'lieb' : 'mampf' }); }
  if (a === 'name') { t[0] = String(x.z || '').slice(0, 14) || t[0]; return setz(); } if (a === 'frei') { T.splice(i, 1); return setz(); }
  if (a === 'paar') { const u = T[x.j | 0]; if (!u || u === t || T.length >= tMax(p) || t[4] < 3 || u[4] < 3 || !gross1(t) || !gross1(u) || t[9] > G.abs || u[9] > G.abs) return nein(); if (!has({ weizen: 6 })) return nein('weizen'); pay({ weizen: 6 }); const w = Math.random, F = TFARB[p.t].length, mitte = (t[2] + u[2]) / 2, b = tierNeu(p.t, w() * 1e9 | 0); b[1] = w() < .18 ? 1 + (w() * (F - 1) | 0) : w() < .5 ? t[1] : u[1]; b[2] = clamp(Math.round(mitte + (w() < .45 ? .8 : w() < .3 ? -.8 : 0)), 1, 5); const g = [t[3], u[3]].filter(Boolean); b[3] = g.length && w() < .4 + .25 * g.length ? g[w() * g.length | 0] : w() < .12 ? 1 + (w() * 3 | 0) : 0; b[7] = w() < .5 ? t[7] : u[7]; b[4] = 2; b[8] = +(G.abs + 1).toFixed(3); t[9] = u[9] = +(G.abs + 1.5).toFixed(3); T.push(tierName(p.t, T, b)); setz(); me.stat.zucht = st('zucht') + 1; addXp(60); return sag({ i: T.length - 1, f: 'baby', n: b[0] }); }
}
// Aussehen: Farbe und Größe
const tierKleid = (a, p, i) => { if (a.kc === p.c) return; a.kc = p.c; const T = tiere(p)[i]; if (!T) return; a.o.mat.color.set(TFARB[p.t][T[1]] || '#ffffff'); a.gr = gross1(T) ? .92 + T[2] * .04 : .55; if (a.s00 === undefined) a.s00 = a.o.s0 || 1; a.o.s0 = a.s00 * a.gr; };
function tierBild(t, f) { const k = `tier_${t}${f}`; if (Foto.c[k]) return Foto.c[k]; if (!Foto.r) Foto.init(); Foto.m.color.set(TFARB[t][f] || '#ffffff'); const o = baueMob(t === 'stall' ? 'wolli' : 'huhn'); o.root.scale.setScalar(1); const u = Foto.gruppe(o.root, .5); Foto.m.color.set('#ffffff'); return Foto.c[k] = u; }

// ---- Seite für Stall und Hühnerhaus
const STALLW = { a: -1, b: -1, frei: -1 };
WERKART.stall = {
  titel: () => PIECE[WERK.p.t].n, kopf: () => [],
  mal() {
    const p = WERK.p, T = tiere(p), tag = tagNr() + 1, o = stallErtrag(p), oben = el('div', 'topfo'), z = el('div', 'topfz'); if (STALLW.a >= T.length) STALLW.a = -1; if (STALLW.b >= T.length) STALLW.b = -1;
    if (o) z.append(...Object.entries(o).map(([k, n]) => { const s = el('span', 'kosten'); s.append(UI.img(k), el('b', '', '+' + n)); return s; })); const kn = el('button', 'loeffel ' + (o ? 'gericht' : 'leer')); kn.setAttribute('aria-label', 'Einsammeln'); kn.title = 'Einsammeln'; kn.append(UI.img(p.t === 'stall' ? 'wolle' : 'ei')); kn.disabled = !o; kn.onclick = () => stallTu(p, 'ernte'); z.append(kn, ...UI.cost({ weizen: T.length })); oben.append(z);
    const g = el('div', 'tierl'); g.append(...T.map((t, i) => { const e = el('div', 'tierk' + (i === STALLW.a || i === STALLW.b ? ' an' : '') + (gross1(t) ? '' : ' klein')), im = el('img'), hz = el('span', 'hz'), w = el('span', 'tierw'); im.src = tierBild(p.t, t[1]); im.alt = ''; im.onclick = () => { if (STALLW.a === i) STALLW.a = STALLW.b, STALLW.b = -1; else if (STALLW.b === i) STALLW.b = -1; else if (STALLW.a < 0) STALLW.a = i; else STALLW.b = i; Klang.play('blatt'); werkMal(); }; const n = knopf(t[0], () => UI.eingabe('Name', t[0], v => { stallTu(p, 'name', { i, z: v }); werkAuf('stall', p); }), 'tiern'); hz.append(...[0, 1, 2, 3, 4].map(j => el('i', j < t[4] ? 'an' : '', '♥'))); w.append(...[...Array(t[2])].map(() => UI.img(p.t === 'stall' ? 'wolle' : 'ei'))); if (t[3]) { const x = UI.img(GABEB[p.t][t[3]], 'gabe'); x.title = ITEMS[GABEB[p.t][t[3]]].n; w.append(x); } if (t[10]) { const x = UI.img(LEIB[t[7]], 'leib'); x.title = ITEMS[LEIB[t[7]]].n; w.append(x); }
      const k = el('div', 'tierkn'), s = knopf('♥', () => stallTu(p, 'lieb', { i }), 'knopf still' + (t[5] === tag ? '' : ' an')); s.title = 'Streicheln'; const f = knopf('', () => { STALLW.f = STALLW.f === i ? -1 : i; werkMal(); }, 'knopf still futt'); f.title = 'Füttern'; f.append(UI.img('karotte')); f.disabled = t[6] === tag; const x = knopf(STALLW.frei === i ? 'Sicher?' : 'Freilassen', () => { if (STALLW.frei !== i) { STALLW.frei = i; return werkMal(); } STALLW.frei = -1; stallTu(p, 'frei', { i }); }, 'freil'); k.append(s, f, x); e.append(im, n, hz, w, k); return e; }));
    const L = [g]; if (STALLW.f >= 0 && T[STALLW.f] && T[STALLW.f][6] !== tag) { const r = el('div', 'topfz'); r.append(...LEIB.filter(k => me.inv[k] > 0).map(k => UI.ding1(k, kurz(me.inv[k]), false, () => { const i = STALLW.f; STALLW.f = -1; stallTu(p, 'futter', { i, z: k }); werkMal(); }, ITEMS[k].n))); L.push(r); }
    const A = T[STALLW.a], B1 = T[STALLW.b]; if (A && B1) { const r = el('div', 'topfz paar'), gut = [A, B1].every(t => t[4] > 2 && gross1(t) && !(t[9] > G.abs)) && T.length < tMax(p), b = el('button', 'loeffel ' + (gut ? 'passt' : 'leer')), i1 = el('img'), i2 = el('img'); i1.src = tierBild(p.t, A[1]); i2.src = tierBild(p.t, B1[1]); i1.alt = i2.alt = ''; b.append(UI.img('herz')); b.setAttribute('aria-label', 'Nachwuchs'); b.disabled = !gut; b.onclick = () => { stallTu(p, 'paar', { i: STALLW.a, j: STALLW.b }); STALLW.a = STALLW.b = -1; }; r.append(i1, b, i2, ...UI.cost({ weizen: 6 })); L.push(r); } return [oben, UI.rolle(L)];
  }
};
function stallAuf(p) { if (!p.c || !p.c[0]) return UI.nein(); Object.assign(STALLW, { a: -1, b: -1, frei: -1, f: -1 }); werkAuf('stall', p); }

// ---- Jeder Takt: was im Garten zusammenpasst, sieht man
let zuchtT = 0; function stepZucht(dt) {
  if ((zuchtT -= dt) > 0) return; zuchtT = 1.3; for (const p of St.pieces.values()) {
    if (p.t !== 'beet' || dist2(p, me) > 15) continue; const an = p.c && p.c[0]; let w = 0; if (an) { const N = nachbarn(p); w = nachbarW(p.c[0], N); const reif = wuchs(p); if (w > 0) burst(p.x + Math.random() - .5, p.y + .7 + reif * .4, p.z + Math.random() - .5, w, ['#ffe27a', '#ffb3cd'], .5, .55, .7, .3); else if (w < 0 && Math.random() < .6) burst(p.x + Math.random() - .5, p.y + .8, p.z, 1, ['#9a8a5a', '#7a6a4a'], .4, .8, .2, 1.4);
      if (reif >= .6) for (const q of N) { const h = kreuzung(p.c[0], q.c[0]); if (h && wuchs(q) >= .6) burst((p.x + q.x) / 2, Math.max(p.y, q.y) + .9, (p.z + q.z) / 2, 2, [CROP[h][2], '#fff'], .5, .8, .8, .2); } } if (p.pm) { const s = w < 0 ? .13 : 0; if (p.pm.rotation.z !== s) p.pm.rotation.z = s; }
  }
}
SYMBOL.feuermais = () => [[cap(.16, .42), '#ff6a2a', at(0, .08, 0)], ...[...Array(12)].map((_, i) => [ico(.05, 0), i % 2 ? '#ffb347' : '#e8321f', at(Math.cos(i * 2.1) * .15, -.1 + i * .036, Math.sin(i * 2.1) * .15)]), [cone(.1, .34, 4), '#ffd166', at(0, .52, 0)], ...[-1, 1].map(q => [cone(.14, .56, 4), '#7a9a4a', at(.13 * q, -.16, .02, 0, 0, -.35 * q, 1, 1, .4)])];
SYMBOL.frostmelone = () => [[ball(.42, 10, 8), '#8fd4ff', at(0, 0, 0, 0, 0, 0, 1.15, .95, 1)], ...[-.5, 0, .5].map(a => [new THREE.TorusGeometry(.4, .03, 5, 14), '#ffffff', at(0, 0, 0, 0, a + .8, 0, 1.12, 1, 1.05)]), ...[-.2, .05, .28].map((x, i) => [new THREE.OctahedronGeometry(.1), '#e8f8ff', at(x, .38 - Math.abs(x) * .3, .16, 0, i, 0, .7, 1.6, .7)])];
SYMBOL.goldkuerbis = () => [...[-.2, 0, .2].map((x, i) => [ball(.3), i === 1 ? '#ffd84a' : '#ffbe1e', at(x, 0, 0, 0, 0, 0, .8, .95, 1.1)]), [cyl(.05, .07, .2, 6), '#5fae5a', at(0, .34, 0)], [ico(.06, 0), '#fffbe0', at(-.12, .16, .32)]];
SYMBOL.herzbeere = () => [[heartGeo(.42), '#ff3b7a', at(0, 0, 0)], [ico(.08, 0), '#ffd0e0', at(-.14, .14, .22)], ...[-.5, 0, .5].map(d => [cone(.05, .24, 4), '#5fae5a', at(d * .2, .42, 0, 0, 0, -d)])];
SYMBOL.sternkarotte = () => [[cone(.18, .75, 6), '#b98cff', at(0, -.1, 0, PI)], [new THREE.OctahedronGeometry(.1), '#fff1a8', at(.04, 0, .16)], ...[-.4, 0, .4].map(d => [cone(.045, .42, 4), '#6fd0b0', at(d * .25, .42, 0, 0, 0, -d)])];
ITEMS.feinwolle = { n: 'Feine Wolle', v: 26 }; SYMBOL.feinwolle = () => [[ball(.3), '#fff0fa', at(0, 0, .1)], [ball(.26), '#ffd9ee', at(.3, .1, 0)], [ball(.26), '#e8e0ff', at(-.3, .08, 0)], [ball(.24), '#fff', at(.05, .28, 0)], [new THREE.OctahedronGeometry(.08), '#ffd166', at(.1, .1, .4)]];
Object.assign(ERF, { zuechter: ['Sortenreich', 'Alle fünf neuen Sorten gezogen', () => Object.keys(Gl.sorte || {}).length >= 5, { m: 1200, mond: 4 }], nachwuchs: ['Kinderstube', 'Drei Jungtiere großgezogen', () => st('zucht') >= 3, { feinwolle: 4 }] });

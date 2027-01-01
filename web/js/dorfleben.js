'use strict';
// ===============================================================
// Dorfleben: jede Figur hat eine eigene Geschichte in Kapiteln. Texte und
// Ablauf stehen in dorftexte.js, die Gebäude in dorfbau.js, hier läuft alles.
// Gemeinsamer Stand in Gl.dl:
//   s.<figur>  Kapitel * 10 + Schritt (steigt nur)     l.<figur> belohnte Kapitel
//   z.<figur>  ab wann das nächste Kapitel beginnt     w.<wahl>  a oder b, entschieden
//   v.<wahl>.<wer>  Stimme eines Spielers              b/p/f     Ausbau, Platz, Betrieb
//   g.<satz>   zuletzt gesagt (Tag)                    um.<wer>  wie oft umgefallen
// ===============================================================
const DL = (a, b) => { const o = Gl.dl && Gl.dl[a]; return b === undefined ? o || {} : o ? o[b] : undefined; };
const dlWahl = id => DL('w', id), dlKey = n => String(n || 'x').replace(/[^A-Za-z0-9ÄÖÜäöüß]/g, '_').slice(0, 20) || 'x', dlIch = () => dlKey(me.name);
const dlDuo = () => G.heroes.size > 0, dlWer2 = () => { for (const h of G.heroes.values()) return h.pres.n || 'der andere'; return ''; };
const dlHat = k => Gl.npc[k] !== undefined, dlKap = k => Math.floor((DL('s', k) || 0) / 10); // so viele Kapitel sind fertig
const DLZEIT = { nacht: T => isNight(T), abend: T => T > .55 && T < .74, morgen: T => T < .22, tag: T => !isNight(T) };
const DLAUTO = { ort: 1, still: 1, foto: 1 }, dlZeit = z => !z || DLZEIT[z](G.abs % 1);

// ---- Orte im Dorf, aus der Landschaft abgeleitet und auf beiden Laptops gleich
const dlHausOrt = (k, lx = 0, lz = 4.2) => { for (const h of haeuser) if (h.k === k) { const [x, z] = lokal(h, lx, lz); return { x, z }; } return { x: W.spawn.x + 4, z: W.spawn.z - 5 }; };
const DLORT = {
  steg: () => ({ x: W.dock.x, z: W.dock.z + 5.5 }), bank: () => bank ? { x: bank.position.x, z: bank.position.z + 1.7 } : { x: W.spawn.x, z: W.spawn.z }, feuer: () => { const f = dorfFeuer(); return f ? { x: f.x, z: f.z } : { x: W.spawn.x + 1, z: W.spawn.z - 9 }; },
  altar: () => ({ x: W.altar.x + 1.5, z: W.altar.z + 4 }), huegel: () => dlSuche('huegel'), bucht: () => dlSuche('bucht')
};
function dlSuche(k) { // einmal je Welt: eine Kuppe mit Aussicht, eine stille Stelle am Wasser
  if (!W.dlO || W.dlO.wk !== G.wk) W.dlO = { wk: G.wk }; const C = W.dlO; if (C[k]) return C[k]; const K = laufKarte(), s = W.spawn; let b = null, bw = -1e9; for (let x = 20; x < 236; x += 3) for (let z = 20; z < 236; z += 3) { const d = Math.hypot(x - s.x, z - s.z); if (d < 26 || d > 62 || !K[x + z * 257]) continue; const h = H0(x, z), st = Math.max(Math.abs(H0(x + 2, z) - h), Math.abs(H0(x - 2, z) - h), Math.abs(H0(x, z + 2) - h), Math.abs(H0(x, z - 2) - h)); if (st > (k === 'huegel' ? 1.1 : .9) || W.camps.some(c => Math.hypot(c.x - x, c.z - z) < 20) || Math.hypot(x - W.altar.x, z - W.altar.z) < 16) continue; let w; if (k === 'huegel') w = h - d * .06 - st; else { if (h < SEA + .35 || h > SEA + 1.1) continue; w = -Math.abs(d - 36) * .2 - st * 2; } if (w > bw) { bw = w; b = { x, z }; } }
  return C[k] = b || { x: s.x - 8, z: s.z - 12 };
}
const dlOrtVon = S => { const o = typeof S.p === 'function' ? S.p() : typeof S.p === 'string' ? DLORT[S.p]() : S.p; return o; };

// ---- Wo steht die Geschichte einer Figur?
function dlAkt(k) { // null = gerade nichts, sonst { k, c Kapitelnummer, i Schritt, C, S }
  const B = DLBOGEN[k]; if (!B || !dlHat(k)) return null; const s = DL('s', k) || 0, c = Math.floor(s / 10), i = s % 10, C = B[c]; if (!C || !C.S[i]) return null;
  if (!i && (freundLvl(k) < C.f || C.wenn && !C.wenn() || G.abs < (DL('z', k) || 0))) return null; return { k, c, i, C, S: C.S[i] };
}
let dlOffen = [], dlOffenT = 0; // alle laufenden Schritte, jede halbe Sekunde neu. Neue Kapitel melden sich nicht alle auf einmal: höchstens drei sind gleichzeitig offen
function dlSammeln() { dlOffen.length = 0; const neu = []; let n = 0; for (const k in DLBOGEN) { const a = dlAkt(k); if (a) (a.i ? (n++, dlOffen) : neu).push(a); } neu.sort((a, b) => a.c - b.c); for (let i = 0; i < neu.length && (i < 1 || n + i < 3); i++) dlOffen.push(neu[i]); for (const a of dlOffen) { a.an = a.S.an || a.k; a.o = G.isl === (a.S.isl || 0) && a.S.p ? dlOrtVon(a.S) : null; } }
function dlWeiter(a) { const s = DL('s', a.k) || 0; if (s !== a.c * 10 + a.i) return; gl('dl.s.' + a.k, a.i + 1 < a.C.S.length ? s + 1 : (a.c + 1) * 10, 2); G.saveIn = Math.min(G.saveIn ?? 9, 1); dlOffenT = 0; }

// ---- Szenen: mehrere sprechen nacheinander. Wer in der Nähe ist, hört mit und kann weiterlaufen
function dlSpiel(L, danach, mit) {
  let i = 0; const naechste = () => { if (i >= L.length) return danach && danach(); const w = L[i][0], T = []; while (i < L.length && L[i][0] === w) T.push(L[i++][1]); UI.rede(w, T, naechste, mit); const q = w && wen(w); if (!mit && UI.rd && (!q || dist2(q, me) > 13)) UI.blick = null; }; naechste();
}
const dlZeilen = L => (typeof L === 'function' ? L() : L).filter(Boolean);
function dlSzene(L, danach) { L = dlZeilen(L); if (!L.length) return danach && danach(); Net.send({ k: 'dls', L, x: me.x, z: me.z }); dlSpiel(L, danach); }
Net.on('dls', m => { if (G.state !== 'spiel' || !Array.isArray(m.L) || Math.hypot(m.x - me.x, m.z - me.z) > 45 || UI.rd || UI.panel) return; dlSpiel(m.L.slice(0, 40).map(q => [String(q[0]), String(q[1]).slice(0, 500)]), null, true); });

// ---- Jemanden ansprechen: true, wenn die Geschichte das Gespräch übernimmt
function dlRede(k) {
  dlSammeln(); const mini = !!WAECHTER[k], q = quest(); if (!mini && q && q.wer === k) return false;
  for (const a of dlOffen) if (a.an === k && !DLAUTO[a.S.t] && a.S.t !== 'tu' && dlZeit(a.S.zeit) && (a.S.t === 'r' || mini)) { dlTun(a); return true; } return mini && dlMiniSatz(k);
}
function dlTun(a) {
  const S = a.S, an = a.an, fertig = L => dlSzene(L, () => { dlWeiter(a); if (dlHat(an) || minis.some(m => m.k === an)) { const q = wen(an); if (q) heartsAt(q.x, q.y + 1.9, q.z, 4); } });
  switch (S.t) { case 'r': return fertig(S.L); case 'gib': return dlGib(a, fertig); case 'lied': return dlLiedAuf(a); case 'wahl': return dlStimmen(a, fertig); case 'satz': return dlSatzWahl(a); case 'paar': return dlPaar(a, fertig); }
}
// Ein Gericht erraten: falsche Teller bekommen eine Antwort und locken eine Erinnerung hervor
function dlGib(a, fertig) {
  const S = a.S, L = Object.keys(DISH).filter(k => me.inv[k] > 0); if (!L.length) return UI.nein('b_topf'); UI.wahl(S.frage, L.map(k => ({ ic: k, t: ITEMS[k].n, s: '', f: () => { if (!(me.inv[k] > 0)) return UI.nein(); pay({ [k]: 1 }); if (S.gut.includes(k)) return fertig(S.L); const n = DL('f', 'gib_' + a.k + a.c) || 0; gl(`dl.f.gib_${a.k}${a.c}`, 1, 1); dlSzene([[a.an, S.falsch[k] || S.falsch._], [a.an, S.tipps[Math.min(n, S.tipps.length - 1)]]]); } })));
}
// Entscheidungen: gilt erst, wenn alle, die gerade mitspielen, dasselbe wollen
const dlAndere = () => Net.others().filter(p => p.presence.sp && !p.presence.hid), dlEinig = id => { const V = (Gl.dl && Gl.dl.v || {})[id] || {}, v = V[dlIch()]; return v && dlAndere().every(p => V[dlKey(p.presence.n)] === v) ? v : null; };
function dlStimmen(a, fertig) {
  const S = a.S, w = dlWahl(S.id); if (w) return fertig(S[w].L); const V = () => (Gl.dl && Gl.dl.v || {})[S.id] || {};
  UI.wahl(S.frage, ['a', 'b'].map(q => { const da = dlAndere().filter(p => V()[dlKey(p.presence.n)] === q).map(p => p.presence.n), ich = V()[dlIch()] === q; return { ic: S[q].ic, t: S[q].t, s: S[q].s + (da.length || ich ? ` (${[...da, ...(ich ? ['du'] : [])].join(' und ')} dafür)` : ''), f: () => { gl(`dl.v.${S.id}.${dlIch()}`, q); if (dlEinig(S.id)) { gl('dl.w.' + S.id, q); return fertig(S[q].L); } Klang.play('blatt'); const v = V(), anders = dlAndere().some(p => v[dlKey(p.presence.n)] && v[dlKey(p.presence.n)] !== q); Net.send({ k: 'sag', t: `${me.name} ist für „${S[q].t}“.` }); if (anders && S.un) dlSzene([[a.an, S.un]]); else UI.blase([['herz']]); } }; }));
}
// Der Brief: ihr sagt abwechselnd vor, sie schreibt
function dlSatzWahl(a) { const S = a.S, l = DL('f', 'satzwer'); if (dlDuo() && l === dlIch()) return UI.toast(`Jetzt ist ${dlWer2()} dran.`); UI.wahl(S.frage, S.A.map((t, i) => ({ ic: 'rolle', t, s: '', f: () => { gl('dl.f.satz_' + S.id, i); gl('dl.f.satzwer', dlIch()); Klang.play('blatt'); dlWeiter(a); } }))); }
const dlSatzText = (id, A) => A[clamp(DL('f', 'satz_' + id) | 0, 0, A.length - 1)];
// Kennt ihr euch? Beide antworten für sich, dann wird verglichen
function dlPaar(a, fertig) {
  const S = a.S, A = typeof S.A === 'function' ? S.A() : S.A, V = () => (Gl.dl && Gl.dl.v || {})[S.id] || {}, aus = () => { const v = V(), m = v[dlIch()], o = dlAndere().map(p => v[dlKey(p.presence.n)]); if (!m || o.some(q => !q)) return false; fertig(!o.length ? S.allein(A[m - 1]) : o.every(q => q === m) ? S.gleich(A[m - 1]) : S.anders(A[m - 1], A[o[0] - 1])); return true; };
  if (aus()) return; if (V()[dlIch()]) return UI.toast(`${dlWer2()} überlegt noch.`); UI.wahl(typeof S.frage === 'function' ? S.frage() : S.frage, A.map((t, i) => ({ ic: S.ic[i], t, s: '', f: () => { gl(`dl.v.${S.id}.${dlIch()}`, i + 1); Klang.play('blatt'); if (!aus()) UI.blase([['herz']]); } })));
}

// ---- Lieder und Takte: vorhören, nachspielen. Zu zweit abwechselnd, jeder einen Ton
const DLTON = { lied: { f: ['#ff8fa8', '#ffd166', '#9ed66b', '#8fd8ff', '#c9a8ff'], n: [72, 74, 76, 79, 81] }, takt: { f: ['#ff9340', '#8fb0c8', '#6b5a78'], t: ['Hammer', 'Amboss', 'Ruhe'] } }; let dlL = null, dlLE = null;
function dlKlingt(L, n, v = .8) { const S = L.a.S; if (S.art === 'takt') { if (n < 2) Klang.play(n ? 'craft' : 'holz'); } else Klang.note(S.inst || 'floete', DLTON.lied.n[n] + (S.tief || 0) + (S.schief ? (Math.random() - .5) * .5 : 0), 0, .55, v); }
function dlLiedAuf(a) {
  UI.closeAll(); UI.panel = 'dlied'; unlock(); $('zu').hidden = false; const T = DLTON[a.S.art || 'lied'];
  if (!dlLE) { dlLE = el('section', 'licht'); dlLE.id = 'dlied'; dlLE.append(el('div', 'dlt'), el('div', 'dlp')); document.body.append(dlLE); } dlLE.hidden = false; dlLE.lastChild.replaceChildren(...T.f.map((f, i) => { const b = el('button'); b.style.setProperty('--f', f); b.setAttribute('aria-label', T.t ? T.t[i] : `Ton ${i + 1}`); if (T.t) b.append(el('b', '', T.t[i])); b.onclick = () => dlTon(i); return b; }));
  dlL = { a, r: 0, j: 0, vor: 0, t: .7, zu2: false, id: a.k + a.c + a.i }; Net.send({ k: 'dll', a: 'auf', id: dlL.id }); dlPunkte();
}
const dlMeins = () => { if (!dlL.zu2) return true; const h = G.heroes.keys().next().value; return h === undefined || (dlL.j % 2 === 0) === (String(Net.me) < String(h)); };
function dlPunkte() { const L = dlL; if (!L) return; const R = L.a.S.T[L.r] || []; dlLE.firstChild.replaceChildren(...R.map((n, i) => el('i', i < L.j ? 'an' : i === L.j && !L.vor ? 'jetzt' : ''))); dlLE.classList.toggle('warten', !!L.vor || !dlMeins()); }
function dlRunde(r, t = .8) { dlL.r = r; dlL.j = 0; dlL.vor = 1; dlL.n = 0; dlL.t = t; dlPunkte(); }
function dlBlink(n) { const b = dlLE.lastChild.children[n]; if (!b) return; b.classList.add('an'); setTimeout(() => b.classList.remove('an'), 260); }
function dlTon(n, fern) {
  const L = dlL; if (!L || L.vor || L.r >= L.a.S.T.length || !fern && !dlMeins()) return; if (!fern) Net.send({ k: 'dll', a: 'ton', id: L.id, n, r: L.r, j: L.j }); dlKlingt(L, n); dlBlink(n); const R = L.a.S.T[L.r];
  if (R[L.j] !== n) { Klang.play('nein'); dlRunde(L.r, 1.1); return; } if (++L.j < R.length) return dlPunkte(); if (L.r + 1 < L.a.S.T.length) return dlRunde(L.r + 1, 1);
  dlPunkte(); L.r++; Klang.play('herz'); const a = L.a; setTimeout(() => { if (UI.panel === 'dlied') UI.closeAll(); dlL = null; if (dlLE) dlLE.hidden = true; if (!fern) { lock(); dlSzene(a.S.L, () => dlWeiter(a)); } }, 650);
}
Net.on('dll', m => { if (!dlL || m.id !== dlL.id) { return; } if (m.a === 'auf') { dlL.zu2 = true; dlRunde(dlL.r); Net.send({ k: 'dll', a: 'da', id: dlL.id, r: dlL.r }); } else if (m.a === 'da') { dlL.zu2 = true; dlRunde(clamp(m.r | 0, 0, dlL.a.S.T.length - 1)); } else if (m.a === 'zu') { dlL.zu2 = false; if (dlL.r < dlL.a.S.T.length) dlRunde(dlL.r); } else if (m.a === 'ton') { if (m.r === dlL.r && m.j === dlL.j) { dlL.vor = 0; dlTon(m.n | 0, true); } } });
function stepLied(dt) {
  const L = dlL; if (!L) return; if (L.r >= L.a.S.T.length) return; if (UI.panel !== 'dlied') { dlLE.hidden = true; dlL = null; Net.send({ k: 'dll', a: 'zu', id: L.id }); return; } if (L.zu2 && !dlDuo()) { L.zu2 = false; dlPunkte(); }
  if (!L.start) { L.start = 1; dlRunde(0); } if (!L.vor || (L.t -= dt) > 0) return; const R = L.a.S.T[L.r]; if (L.n < R.length) { dlKlingt(L, R[L.n], .6); dlBlink(R[L.n]); L.n++; L.t = .52; } else { L.vor = 0; dlPunkte(); }
}
addEventListener('keydown', e => { if (UI.panel !== 'dlied' || !/^(Digit|Numpad)[1-5]$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) dlTon(+e.code.slice(-1) - 1); }, true);

// ---- Schritte, die von selbst geschehen, wenn alle zur rechten Zeit am rechten Ort sind (der Gastgeber löst aus)
let dlStill = 0, dlFoto0 = -1;
const dlAlleDa = (o, r) => dist2(o, me) < r && Math.abs(me.y - surfaceY(o.x, o.z)) < 6 && [...G.heroes.values()].every(h => h.pres.hid || dist2(h, o) < r + 1.5);
function dlWarten(dt) {
  if (!Net.isHost() || UI.rd || UI.panel || G.kino || me.down || me.dead || G.reist) return; const foto = st('foto'), neuF = dlFoto0 >= 0 && foto > dlFoto0; dlFoto0 = foto;
  for (const a of dlOffen) {
    const S = a.S; if (S.t === 'tu') { if (S.f()) dlSzene(S.L || [], () => dlWeiter(a)); else continue; return; } if (!a.o || !dlZeit(S.zeit)) continue;
    if (S.t === 'foto') { if (neuF && dlAlleDa(a.o, 9)) { dlSzene(S.L, () => dlWeiter(a)); return; } continue; } if (S.t !== 'ort' && S.t !== 'still' || !dlAlleDa(a.o, S.r || 5)) continue; if (S.tr && !S.tr.every(k => { const n = wen(k); return !n || dist2(n, a.o) < 7; })) continue;
    if (S.t === 'still') { const ruhig = Math.hypot(me.vx, me.vz) < .3 && (!S.sitz || sitzt(me.em)) && [...G.heroes.values()].every(h => h.pres.hid || (h.pres.v || 0) < .3 && (!S.sitz || sitzt(h.pres.em))); a.z = 1; if (!ruhig || dlStillK !== a.k) { dlStillK = a.k; dlStill = 0; continue; } if ((dlStill += dt) < S.s) { if (Math.random() < dt * .5) heartsAt(a.o.x, surfaceY(a.o.x, a.o.z) + 1.6, a.o.z, 1); continue; } dlStill = 0; }
    dlSzene(S.L, () => dlWeiter(a)); return;
  }
}
let dlStillK = '';
// Wer für eine Szene gebraucht wird, geht dorthin. Sonst gilt der gewohnte Tag (npcZiel in leben.js)
// Wartet jemand am Ort einer Geschichte auf k? Dann geht die vor, auch am Festtag
function dlRuft(k) { if (G.isl !== 0) return false; for (const a of dlOffen) if (a.o && a.S.tr && a.S.tr.includes(k) && dlZeit(a.S.zeit)) { if (dist2(a.o, me) < 24) return true; for (const h of G.heroes.values()) if (dist2(a.o, h) < 24) return true; } return false; }
function dlZiel(k) {
  if (G.isl !== 0) return null; const q = quest(); if (q && q.wer === k) return null; for (const a of dlOffen) if (a.o && a.S.tr && dlZeit(a.S.zeit)) { const i = a.S.tr.indexOf(k); if (i >= 0) { const w = (a.S.w || 0) + i * 1.05 + 2.4, r = a.S.rr || 2.1, x = a.o.x + Math.sin(w) * r, z = a.o.z + Math.cos(w) * r; return [x, z, Math.atan2(a.o.x - x, a.o.z - z), 0]; } }
  return dlBauZiel(k);
}
function dlMinis() { // die stillen Mitbewohner
  for (const m of minis) { if (m.k === 'boss1' && dlWahl('sarrak') === 'b' && dlKap('pip') > 2 && tagNr() % 3) { if (m.x > -400) { m.ax = m.x = -500; m.dlw = 1; } continue; } if (m.dlw) { m.dlw = 0; m.ax = m.x = m.ox; m.az = m.z = m.oz; m.y = surfaceY(m.x, m.z); } if (m.ox === undefined) { m.ox = m.ax; m.oz = m.az; m.of = m.fest; } let o = null; for (const a of dlOffen) if (a.o && a.S.tr && a.S.tr.includes(m.k) && dlZeit(a.S.zeit)) o = a.o; const zx = o ? o.x + 1.8 : m.ox, zz = o ? o.z - 1.6 : m.oz; if (o ? !m.dlo : m.dlo) { m.dlo = !!o; m.ax = zx; m.az = zz; if (!m.of && dist2(m, me) > 14 || o && Math.hypot(m.x - zx, m.z - zz) > 30) { m.x = zx; m.z = zz; m.y = surfaceY(zx, zz); } } if (o && Math.hypot(m.x - zx, m.z - zz) > 2.5) { if (!m.of) { m.t = 1; m.v = 1.6; m.wa = Math.atan2(zx - m.x, zz - m.z); if (dist2(m, me) > 24 || (m.dlz = (m.dlz || 0) + 1) > 24) { m.dlz = 0; m.x = zx; m.z = zz; } } } else if (o) { m.t = 1; m.v = 0; m.dlz = 0; } }
}

// ---- Belohnung für fertige Kapitel und einmaliges Aufräumen: nur der Gastgeber
function dlLohn() {
  if (!Net.isHost()) return; for (const k in DLBOGEN) { const n = dlKap(k), l = DL('l', k) || 0; if (n <= l) continue; gl('dl.l.' + k, l + 1, 2); gl('dl.z.' + k, +(G.abs + .22).toFixed(3)); gl('npc.' + k, 3, 1); addXp((60 + 25 * me.lvl) * (1 + l * .5)); const C = DLBOGEN[k][l]; if (C.gab) belohnung(C.gab); UI.gross(C.n, NPC[k].n); Net.send({ k: 'gross', a: C.n, b: NPC[k].n }); Klang.play('quest'); return; }
  for (const a of dlOffen) if (a.S.t === 'wahl' && !dlWahl(a.S.id)) { const v = dlEinig(a.S.id); a.einT = undefined; if (v && dlAndere().length) { if (dlEinK !== a.S.id) { dlEinK = a.S.id; dlEinT = G.t; } else if (G.t - dlEinT > 3 && !UI.rd && !UI.panel) gl('dl.w.' + a.S.id, v); } }
} let dlEinK = '', dlEinT = 0;

// ---- Zeichen: ein Herz über dem, dessen Geschichte weitergeht, und am Ort, der wartet
const dlMark = new THREE.InstancedMesh(heartGeo(.2), instMat(new THREE.MeshLambertMaterial({ color: '#ff8fb0', emissive: '#a02c50' })), 12); dlMark.count = 0; dlMark.frustumCulled = false; scene.add(dlMark); const dlMm = new THREE.Matrix4(), dlMp = new THREE.Vector3(), dlMq = new THREE.Quaternion(), dlMs = new THREE.Vector3(1, 1, 1), dlMy = new THREE.Vector3(0, 1, 0);
function dlZeichen() {
  let n = 0; if (G.isl < 5 && !UI.rd && !UI.panel && !G.kino && !G.fmod) for (const a of dlOffen) { if (n > 11) break; let x, y, z, w = null; if (a.S.t === 'tu' && !a.S.an) continue; if (a.o && DLAUTO[a.S.t]) { x = a.o.x; z = a.o.z; if (a.oy === undefined) a.oy = surfaceY(x, z); y = a.oy + 1.5; const da = dlZeit(a.S.zeit); if (dist2(a.o, me) < 70) leuchte(x, y, z, '#ff8fb0', da ? 3.4 : 1.6, da ? .5 : .22); if (!da) continue; } else { if (G.isl) continue; w = wen(a.an); if (!w || dist2(w, me) > 60) continue; x = w.x; z = w.z; y = w.y + (w.o && WAECHTER[a.an] ? MOB[a.an].h * w.o.s0 + .7 : 2.42); } dlMq.setFromAxisAngle(dlMy, G.t * 1.8); dlMs.setScalar(1 + Math.sin(G.t * 3 + n) * .08); dlMm.compose(dlMp.set(x, y + Math.sin(G.t * 2 + n) * .07, z), dlMq, dlMs); dlMark.setMatrixAt(n++, dlMm); } if (n) dlMark.instanceMatrix.needsUpdate = true; dlMark.count = n; dlMark.visible = n > 0;
}
function dlKarte(stein) { for (const a of dlOffen) if (a.o && DLAUTO[a.S.t]) stein(a.o.x, a.o.z, '#ff8fb0', 7, a.C.n); }
function dlWeg() { let b = null, bd = 1e9; for (const a of dlOffen) { const S = a.S; if (S.t === 'tu' && !S.an) continue; const o = DLAUTO[S.t] ? a.o : !G.isl && wen(a.an); if (!o || !dlZeit(S.zeit)) continue; const d = dist2(o, me); if (d < bd) { bd = d; b = o; } } return b ? { x: b.x, y: surfaceY(b.x, b.z), z: b.z, wer: 1 } : null; }

// ---- Sätze mit Gedächtnis: was neu ist, zuerst. Nichts kommt vor zwölf Tagen noch einmal
function dlSatz(k) {
  const L = DLSATZ[k]; if (!L) return null; const g = DL('g'), t = tagNr() + 1, P = []; let hoch = 0; L.forEach(([id, p, f, x], i) => { const q = g[k + '_' + id]; if (q !== undefined && (p > 1 || t - q < 12)) return; let ok = false; try { ok = f(); } catch { } if (!ok) return; if (p > hoch) { hoch = p; P.length = 0; } if (p === hoch) P.push([id, x]); }); if (!P.length) return null;
  const [id, x] = P[Math.random() * P.length | 0]; gl(`dl.g.${k}_${id}`, t); return typeof x === 'function' ? x() : x;
}
function dlMiniSatz(k) { const x = dlSatz(k); if (!x) return false; UI.rede(k, [x]); return true; }
// Wer umfällt, wird gezählt, wer einen Hut trägt, gesehen
let dlUnten = false; function dlMerken() { const u = !!(me.down || me.dead); if (u && !dlUnten) { gl('dl.um.' + dlIch(), 1, 1); gl('dl.f.umT', tagNr()); gl('dl.f.umN', me.name); } dlUnten = u; if (Net.isHost()) { const n = Object.keys(Gl.herz).length; if (DL('f', 'herzN') === undefined) gl('dl.f.herzN', n); else if (DL('f', 'herzN') !== n) { gl('dl.f.herzN', n); gl('dl.f.herzT', tagNr()); } } }

// ---- Sprechblasen: die Leute reden miteinander und mit sich selbst
const dlBl = []; let dlPlT = 9, dlPl = null;
function dlBlase(k, t, s) { const n = wen(k); if (!n || dist2(n, me) > 16) return false; let b = dlBl.find(b => b.k === k); if (!b) { b = dlBl.find(b => b.t <= 0); if (!b) { b = { e: el('div', 'dlbl') }; $('hud').append(b.e); dlBl.push(b); } } b.k = k; b.e.textContent = du(t); b.e.hidden = false; b.t = s || 1.8 + t.length * .055; return true; }
function stepBlasen(dt) {
  const aus = !!(UI.rd || UI.panel || G.kino || G.fmod); for (const b of dlBl) { if (b.t <= 0) continue; b.t -= dt; const n = wen(b.k); if (b.t <= 0 || !n || dist2(n, me) > 20) { b.t = 0; b.e.hidden = true; continue; } b.e.hidden = aus; if (!aus) UI.hin(b.e, n.x, n.y + (WAECHTER[b.k] ? MOB[b.k].h * n.o.s0 + .4 : sitzt(n.em) ? 1.75 : 2.2), n.z); }
  if (G.isl || aus || G.mood === 'boss') return; if (dlPl) { if ((dlPl.t -= dt) > 0) return; const [k, t] = dlPl.L[dlPl.i++]; const ok = dlBlase(k, t); if (!ok || dlPl.i >= dlPl.L.length) dlPl = null; else dlPl.t = 1.5 + t.length * .055; return; }
  if ((dlPlT -= dt) > 0) return; dlPlT = 5; let b = null; const g = DL('g'), t = tagNr() + 1; for (let v = 0; v < 6 && !b; v++) { const i = Math.random() * DLPLAUSCH.length | 0, P = DLPLAUSCH[i], q = g['p' + P.id]; if (q !== undefined && t - q < 9 || P.wenn && !P.wenn()) continue; const A = [...new Set(P.L.map(q => q[0]))].map(wen); if (A.every(n => n && !n.kaefig && dist2(n, me) < 15) && (A.length < 2 || dist2(A[0], A[1]) < 9)) b = P; } if (!b) return; gl('dl.g.p' + b.id, t); dlPl = { L: b.L, i: 0, t: 0 }; Net.send({ k: 'dlp', id: b.id }); dlPlT = 26 + Math.random() * 30;
} Net.on('dlp', m => { const P = DLPLAUSCH.find(p => p.id === m.id); if (P && !dlPl) { dlPl = { L: P.L, i: 0, t: 0 }; dlPlT = 40; } });

// ---- Buch und Gespräch: wo jede Geschichte steht
const dlKnopf = { gib: 'Kosten lassen', lied: 'Mitmachen', wahl: 'Entscheiden', satz: 'Vorsagen', paar: 'Antworten' };
function dlEintrag(k) { dlSammeln(); return dlVomMeer(k).concat(dlOffen.filter(a => a.an === k && dlKnopf[a.S.t] && dlZeit(a.S.zeit)).map(a => { const e = el('div', 'auftrag haupt'), t = el('div'); t.append(el('b', '', a.C.n), el('small', '', a.S.z || '')); e.append(UI.img('herz'), t, knopf(a.S.kn || dlKnopf[a.S.t], () => { UI.close(); dlTun(a); }, 'knopf')); return e; })); }
function dlZeile(k) { const B = DLBOGEN[k]; if (!B) return []; const a = dlOffen.find(q => q.k === k), n = dlKap(k), e = el('div', 'dlk'); B.forEach((C, i) => { if (i < n || a && a.c === i) e.append(el('span', i < n ? 'fertig' : 'an', C.n)); }); if (a && a.S.z) e.append(el('small', '', typeof a.S.z === 'function' ? a.S.z() : a.S.z)); return e.childNodes.length ? [e] : []; }

// ---- Pro Bild
let dlT = 0; function stepDorfleben(dt) {
  if (G.state !== 'spiel') return; stepLied(dt); if ((dlOffenT -= dt) <= 0) { dlOffenT = .5; dlSammeln(); dlMerken(); dlMut(); if (!G.isl) dlMinis(); dlBauPruefen(); if (PET.drache) PET.drache[0] = { a: 'Ilva', b: 'Morgen' }[dlWahl('name')] || 'Minidrache'; } if ((dlT -= dt) <= 0) { dlT = 1; dlLohn(); }
  dlWarten(dt); dlZeichen(); stepBlasen(dt); stepDlBau(dt);
}
// Was die Entscheidungen am Ende der Geschichte zeigen
function dlEnde() { const a = W.altar, L = []; for (const id in DLENDE) { const w = dlWahl(id); if (w) L.push(DLENDE[id][w]); } return L.slice(-4).map((txt, i) => ({ v: [a.x + 10 - i * 7, a.y + 5, a.z + 11], n: [a.x + 6 - i * 6, a.y + 3.4, a.z + 8], z: [a.x, a.y + 1.6, a.z], t: 5.5, txt })); }

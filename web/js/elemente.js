'use strict';
// ===============================================================
// Elemente: Zustände am Gegner und was passiert, wenn zwei davon zusammenkommen.
// Der rechnende Laptop entscheidet, der andere sieht die Zustände (Anwesenheit, Feld el)
// und die Reaktionen (Nachricht rk). Wer einen Zustand anlegt, wird gemerkt (wF, wE, wG, wN, wM):
// Löst der Partner aus, ist die Wirkung stärker.
//   vereist + wuchtig  = Zersplittert     Gift + Feuer  = Verpuffung
//   nass + Blitz       = Überschlag       nass + Frost  = Blitzeis
//   nass + Feuer       = Dampf (blendet)  vereist + Feuer = Geschmolzen (wird nass)
//   markiert + andere Hand (Partner, oder nah statt fern) = Ausgelöst
// ===============================================================
const EB = { feuer: 1, eis: 2, gift: 4, nass: 8, taub: 16, mark: 32 };          // sichtbare Zustände
const EA = { feuer: 1, frost: 2, blitz: 4, nass: 8, mark: 16, gift: 32 };       // was ein Treffer mitbringt (s.e)
const RKN = { splitter: ['Zersplittert', ['#bfeaff', '#fff', '#6cc4ff'], 'eis_'], puff: ['Verpuffung', ['#ff8a3a', '#b7ff5a', '#ffd166'], 'bumm'], funke: ['Überschlag', ['#fff1a8', '#fff', '#8ff5ec'], 'blitz'], frier: ['Blitzeis', ['#8fd4ff', '#fff'], 'stein'], dampf: ['Dampf', ['#fff', '#dfe9f3'], 'zisch'], schmelz: ['Geschmolzen', ['#6cc4ff', '#ff9a5a'], 'zisch'], marke: ['Ausgelöst', ['#ffd166', '#ff8fb0', '#fff'], 'krit'] };
const regnet = () => G.isl < 5 && W.wx > .5 && (ISL[G.isl].wetter === 'regen' || ISL[G.isl].wetter === 'nebel');
const imRegen = (x, y, z) => regnet() && H0(x, z) - y < 2.5 && !unterDach(x, y, z);
const elKlima = () => G.isl === 2 ? 1.4 : G.isl === 4 ? .7 : 1; // Kälte hält auf der Eisinsel länger, in der Glut kürzer
const aufGras = (x, y, z) => (G.isl === 0 || G.isl === 3) && Math.abs(H0(x, z) - y) < .7 && y > SEA + 1.4 && Math.hypot(x - W.altar.x, z - W.altar.z) > 15;

// ---- Zustände anlegen (nur beim rechnenden Laptop)
function elNass(m, t, by) { const d = MOB[m.type]; if (m.nassZu > 0 || d.el === 'feuer' && !by) return; if (!(m.nass > 0) || by) m.wN = by || 0; m.nass = Math.max(m.nass || 0, t); }
function elFrieren(m, t, by) {
  const d = MOB[m.type]; if (m.frostZu > 0 || d.el === 'frost') return false; const b = d.boss; t = b ? .5 : t * elKlima() * (m.e ? .7 : 1); m.frost = t; m.sproed = b ? 2.6 : t; m.frostZu = b ? 9 : t + 4; m.wE = by; m.kalt = 0; m.brand = 0;
  if (!b) { absagen(m); if (m.st > 1 && m.st < 5) { m.st = 0; m.cd = Math.max(m.cd, .8); } } return true;
}
function elTaub(m, t) { const d = MOB[m.type]; if (d.boss || m.taubZu > 0 || m.st === 10) return; t *= m.e ? .6 : 1; m.tau = Math.max(m.tau, t); m.taub = t; m.taubZu = t + 3.5; m.zs &= ~ZS.deckung; if (d.ai === 'schild') m.offen = t + .8; if (m.st > 1 && m.st < 5) m.st = 0; m.cd = Math.max(m.cd, .5); absagen(m); }
function elZuenden(m, d, s, by) {
  if (d.el === 'feuer') return; const nass = imRegen(m.x, m.y, m.z); m.brand = (d.boss ? 3.2 : 4.2) * (nass ? .4 : G.isl === 4 ? 1.4 : 1); m.brandD = Math.max(m.brand > 0 && m.brandD || 0, s.d * .1); m.wF = by; if (d.el === 'frost') s.d = Math.round(s.d * 1.35);
  if (!nass && !(m.grasT > G.t) && aufGras(m.x, m.y, m.z)) { m.grasT = G.t + 7; grasFeuer(m.x, m.y, m.z, s.d * .1, by); }
}
const elDuett = (wer, by) => !!wer && !!by && wer !== by;

// ---- Ein Treffer kommt an: Reaktionen auslösen, dann Neues anlegen. Ändert s.d, bevor es zählt
function elTreffer(m, s, by) {
  const d = MOB[m.type]; if (!d.foe || m.hp <= 0 || s.tick) return; let e = s.e | 0; if (s.slow) e |= EA.frost; const d0 = s.d, el = d.el;
  if (s.q) { zuspielen(m, s, by); if (m.mark > 0 && (by !== m.wM || s.q !== m.markQ)) { const D = elDuett(m.wM, by); m.mark = 0; m.markZu = 1.5; s.d = Math.round(s.d * (D ? 2.1 : 1.65)); dank(by, 12); rk('marke', m, D, s.d); } }
  const eis = m.frost > 0 || m.sproed > 0;
  if (eis && s.w > 1 && !(e & EA.feuer)) { // wuchtig auf Eis
    const D = elDuett(m.wE, by), k = D ? 1.5 : 1; m.frost = m.sproed = 0; m.frostZu = d.boss ? 9 : 4; s.frost = 0; e &= ~EA.frost; s.d = Math.round(d0 + d0 * .9 * k); elWelle(m, 3.3 * (D ? 1.3 : 1), d0 * .65 * k, by, EA.frost); rk('splitter', m, D, s.d);
  } else if (eis && e & EA.feuer) { const D = elDuett(m.wE, by); m.frost = m.sproed = 0; m.frostZu = 2.5; m.nassZu = 0; elNass(m, 6, by); m.wN = m.wE || by; e &= ~EA.feuer; s.d = Math.round(d0 * (D ? 1.8 : 1.35)); rk('schmelz', m, D, s.d); }
  else if (e & EA.feuer && (m.nass > 0) || e & EA.nass && (m.brand > 0 || el === 'feuer' && !(m.nassZu > 0))) { // Wasser und Feuer, egal in welcher Reihenfolge
    const D = elDuett(m.nass > 0 ? m.wN : m.wF, by); m.nass = m.brand = 0; m.nassZu = 5; e &= ~(EA.feuer | EA.nass); s.d = Math.round(d0 * (el === 'feuer' ? 1.5 : 1.2)); if (!(m.dampfT > G.t)) { m.dampfT = G.t + 7; feld({ t: 'dampf', x: m.x, y: m.y, z: m.z, r: D ? 4.4 : 3.3, l: D ? 5 : 3.6, by }); } rk('dampf', m, D, s.d);
  } else if (e & EA.feuer && (m.gift > 0 || el === 'gift' && !(m.puffZu > 0)) || (e & EA.gift || s.gift > 0) && (m.brand > 0 || el === 'feuer' && !(m.puffZu > 0))) { // Gift und Feuer
    const D = elDuett(m.gift > 0 ? m.wG : m.brand > 0 ? m.wF : 0, by), k = D ? 1.5 : 1, x = d0 * .55 + Math.min(d0 * 1.6, (m.gift + (s.gift || 0)) * 1.3); m.gift = m.gn = 0; m.brand = 0; m.puffZu = 5; s.gift = 0; e &= ~(EA.feuer | EA.gift); s.d = Math.round(d0 + x * k); elWelle(m, 3.5 * (D ? 1.3 : 1), x * .9 * k, by, EA.feuer); if (aufGras(m.x, m.y, m.z) && !regnet()) grasFeuer(m.x, m.y, m.z, d0 * .1, by); rk('puff', m, D, s.d);
  }
  if (e & EA.blitz && m.nass > 0 && !(m.funkZu > 0)) { // springt von Nassem zu Nassem
    const D = elDuett(m.wN, by); let n = 0; m.funkZu = 1.4; elTaub(m, .8); s.d = Math.round(s.d + d0 * .45); for (const o of G.mobs.values()) if (n < (D ? 7 : 4) && o !== m && o.nass > 0 && !(o.funkZu > 0) && MOB[o.type].foe && o.st !== 6 && dist(o, m) < 9) { n++; o.funkZu = 1.4; elQ.push({ t: .06 * n, id: o.id, von: m.id, d: d0 * (D ? 1.05 : .7), by }); } if (!n && D) s.d = Math.round(s.d * 1.4); rk('funke', m, D, s.d);
  }
  if (e & EA.frost) {
    if (el === 'feuer' || m.brand > 0) { if (el === 'feuer') s.d = Math.round(s.d * 1.35); else { m.nassZu = 0; elNass(m, 5, by); } m.brand = 0; m.slow = 2.5; } // gelöscht, und nass vom Schmelzwasser
    else if (m.nass > 0 && !(m.frostZu > 0) && el !== 'frost') { const D = elDuett(m.wN, by); if (elFrieren(m, D ? 4 : 2.6, by)) { m.nass = 0; m.nassZu = 6; rk('frier', m, D, 0); } }
    else if (el !== 'frost') { m.slow = 2; m.kalt = (m.kalt || 0) + 1; m.kaltT = 4; if (m.kalt > 3) elFrieren(m, 1.7, by); }
  }
  if (s.frost > 0) { elFrieren(m, s.frost, by); s.frost = 0; }
  if (e & EA.feuer && !(m.brand > 1.5 && m.wF === by)) elZuenden(m, d, s, by); else if (e & EA.feuer && el !== 'feuer') m.brand = Math.max(m.brand, 3);
  if (s.gift > 0) { if (el === 'gift') s.gift = 0; else if (!(m.gift > 0)) m.wG = by; }
  if (e & EA.nass) elNass(m, 7, by);
  if (e & EA.mark && !(m.markZu > 0) && !(m.mark > 0)) { m.mark = 7; m.wM = by; m.markQ = s.q; }
  if (s.t) elTaub(m, +s.t);
}
// Ausbreitung kommt einen Augenblick später: So sieht man die Kette laufen
const elQ = []; function elWelle(m, r, d, by, e) { elQ.push({ t: .13, x: m.x, y: m.y, z: m.z, r, d, by, e, nicht: m.id }); }
function elQTakt(dt) {
  for (let i = 0; i < elQ.length; i++) { const q = elQ[i]; if ((q.t -= dt) > 0) continue; elQ.splice(i--, 1);
    if (q.id) { const o = G.mobs.get(q.id), a = G.mobs.get(q.von) || o; if (o && o.hp > 0) { blitz(a, o); Net.send({ k: 'blz', a: [G2(a.x), G2(a.y), G2(a.z)], b: [G2(o.x), G2(o.y), G2(o.z)] }); elTaub(o, .8); elZahl(o, q.d); mobHit(o, { d: Math.round(q.d) }, 0, 0, q.by); } continue; }
    for (const o of [...G.mobs.values()]) { const L = Math.hypot(o.x - q.x, o.z - q.z); if (o.id === q.nicht || !MOB[o.type].foe || o.st === 6 || L > q.r + o.r || Math.abs(o.y - q.y) > 3 || !freieBahn(q.x, q.y + .8, q.z, o.x, o.y + o.h * .6, o.z)) continue; elZahl(o, q.d); mobHit(o, { d: Math.max(1, Math.round(q.d)), e: q.e }, (o.x - q.x) / (L || 1), (o.z - q.z) / (L || 1), q.by); }
  }
}
const elZahl = (m, d) => UI.zahl(m.x, m.y + m.h + .2, m.z, Math.round(d), 'el');
Net.on('blz', m => { if (Array.isArray(m.a) && Array.isArray(m.b)) blitz({ x: +m.a[0], y: +m.a[1], z: +m.a[2] }, { x: +m.b[0], y: +m.b[1], z: +m.b[2] }); });
// Etwas Energie für den, der auslöst
function dank(by, n) { if (by === Net.me) me.en = Math.min(100, me.en + n); else Net.send({ k: 'dank', to: by, n }); } Net.on('dank', m => { me.en = Math.min(100, me.en + clamp(+m.n || 0, 0, 40)); });

// ---- Zeigen: ein Wort, ein Klang, eine Form. Beim allerersten Mal groß
function rk(t, m, duo, n) { const neu = !(Gl.rk && Gl.rk[t]); if (neu) gl('rk.' + t, 1, 2); const o = { k: 'rk', t, x: G2(m.x), y: G2(m.y), z: G2(m.z), h: G2(m.h), duo: duo ? 1 : 0, n, neu: neu ? 1 : 0 }; if (duo) gl('stat.rduett', 1, 1); G.rkL = o; rkFx(o); Net.send(o); }
function rkFx(o) {
  const R = RKN[o.t]; if (!R) return; const d = dist(me, o); if (d > 60) return; const { x, y, z } = o, h = o.h * .55, k = o.duo ? 1.4 : 1; G.rkZ = (G.rkZ || 0) + 1; G.rkG = o; Klang.play(R[2] === 'eis_' ? 'stein' : R[2], d); if (o.t === 'splitter') Klang.play('krit', d); if (o.duo) { Klang.play('herz', d); heartsAt(x, y + o.h + .3, z, 4); me.en = Math.min(100, me.en + 8); }
  UI.zahl(x, y + o.h + .9, z, R[0], o.duo ? 'duett' : 'rk'); if (o.neu) UI.gross(R[0], '');
  if (o.t === 'splitter') { for (let i = 0; i < 14 * k; i++) { const a = i / 14 / k * TAU; burst(x + Math.cos(a) * .4, y + h, z + Math.sin(a) * .4, 2, R[1], 7 * k, 1.8, 1.6, 12); } } else if (o.t === 'puff') { burst(x, y + h, z, 34 * k, R[1], 6.5 * k, 2.1, 2, 3); } else if (o.t === 'dampf' || o.t === 'schmelz') burst(x, y + h, z, 14, R[1], 2.2, 1.8, 2.4, -1); else if (o.t === 'frier') for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; burst(x + Math.cos(a) * 1.5, y + .2, z + Math.sin(a) * 1.5, 1, R[1], .5, 1.5, 2.4, 6); } else burst(x, y + h, z, 18 * k, R[1], 5 * k, 1.3, 1, 2);
  if (d < 16) G.shake = Math.max(G.shake, o.t === 'splitter' || o.t === 'puff' ? .2 * k : .08);
}
Net.on('rk', o => { if (G.state === 'spiel') rkFx(o); });

// ---- Ablauf pro Monster und Bild (Rechner). true: gerade daran gestorben
function elMob(m, d, dt) {
  if (m.mark > 0) m.mark -= dt; if (m.markZu > 0) m.markZu -= dt; if (m.nass > 0) m.nass -= dt; if (m.nassZu > 0) m.nassZu -= dt; if (m.sproed > 0) m.sproed -= dt; if (m.frostZu > 0) m.frostZu -= dt; if (m.taub > 0) m.taub -= dt; if (m.taubZu > 0) m.taubZu -= dt; if (m.blind > 0) m.blind -= dt; if (m.puffZu > 0) m.puffZu -= dt; if (m.funkZu > 0) m.funkZu -= dt; if (m.kaltT > 0 && (m.kaltT -= dt) <= 0) m.kalt = 0;
  if (!d.foe) return false; if ((m.nT = (m.nT ?? (m.id % 10) * .05) - dt) <= 0) { m.nT = .5; if (inWater(m.x, m.y + .3, m.z) || imRegen(m.x, m.y, m.z)) { if (m.brand > 0) m.brand = 0; elNass(m, 3, 0); } }
  if (m.brand > 0) { m.brand -= dt; m.bT = (m.bT || 0) + dt; if (m.bT > .7) { m.bT = 0; const q = Math.max(1, Math.round(m.brandD)); UI.zahl(m.x, m.y + m.h, m.z, q, 'feuer'); mobHit(m, { d: q, tick: 1, still: 1 }, 0, 0, m.wF || Net.me); return m.hp <= 0 || !G.mobs.has(m.id); } } return false;
}
// Wer im Dampf steht, sieht nichts und wird nicht gesehen
function elBlind(m, T) { if (MOB[m.type].boss || !T) return false; if (m.blind > 0) return true; for (const f of elF) if (f.t === 'dampf' && Math.hypot(T.x - f.x, T.z - f.z) < f.r * .8 && Math.abs(T.y - f.y) < 3 && Math.hypot(m.x - f.x, m.z - f.z) > f.r + 1.5) return true; return false; }
function elBits(m) { return (m.brand > 0 ? 1 : 0) | (m.frost > 0 || m.sproed > 0 ? 2 : 0) | (m.gift > 0 ? 4 : 0) | (m.nass > 0 ? 8 : 0) | (m.taub > 0 ? 16 : 0) | (m.mark > 0 ? 32 : 0); }
const elAbschrift = () => { if (!Net.isHost() || G.state === 'laden') return null; let L = null; for (const m of G.mobs.values()) if (m.eb) (L = L || []).push(m.id, m.eb); return L; };
let elAlt = null; function elLesen() { let L = null; const h = G.heroes.get(Net.host()); if (h && h.pres) L = h.pres.el || null; if (L === elAlt) return; elAlt = L; for (const m of G.mobs.values()) m.eb = 0; if (Array.isArray(L)) for (let i = 0; i < L.length; i += 2) { const m = G.mobs.get(L[i]); if (m) m.eb = L[i + 1] | 0; } }
// Neu bestimmt: Was man sieht, gilt weiter
function elUebernehmen() { for (const m of G.mobs.values()) { const b = m.eb | 0; if (b & 1) { m.brand = 2; m.brandD = Math.max(1, m.max * .008); } if (b & 2) m.sproed = m.frost = MOB[m.type].boss ? .3 : 1; if (b & 4) m.gift = Math.max(m.gift || 0, m.max * .04); if (b & 8) m.nass = 4; if (b & 16) m.tau = m.taub = .5; if (b & 32) { m.mark = 5; m.markQ = 0; m.wM = 0; } } }

// ===============================================================
// Felder am Boden: brennendes Gras, Dampf, Fallen, Quellsteine. Wer sie macht, sagt es dem anderen.
// Auf Monster wirken sie beim rechnenden Laptop, auf Spieler bei jedem selbst
// ===============================================================
const elF = [], FELDMAX = { feuer: 6, dampf: 4, falle: 8, quell: 4 };
function feld(o, netz = true) { if (!FELDMAX[o.t]) return null; o.id = o.id || Math.random().toString(36).slice(2, 9); o.nt = 0; o.a = 0; let n = 0; for (const f of elF) if (f.t === o.t) n++; if (n >= FELDMAX[o.t]) { const i = elF.findIndex(f => f.t === o.t); elF.splice(i, 1); } elF.push(o); if (netz) Net.send({ k: 'feld', w: G.wk, o: { t: o.t, id: o.id, x: G2(o.x), y: G2(o.y), z: G2(o.z), r: o.r, l: G2(o.l), d: o.d ? G2(o.d) : 0, by: o.by } }); if (o.t === 'dampf') Klang.play('zisch', dist(me, o)); return o; }
Net.on('feld', m => { const o = m.o; if (G.state !== 'spiel' || m.w !== G.wk || !o || !(o.r < 12) || !(o.l < 40) || !FELDMAX[o.t]) return; feld({ t: o.t, id: String(o.id), x: +o.x, y: +o.y, z: +o.z, r: +o.r, l: +o.l, d: +o.d || 0, by: o.by }, false); });
Net.on('fweg', m => feldWeg(m.id, m.f)); function feldWeg(id, fx) { const i = elF.findIndex(f => f.id === id); if (i < 0) return; const f = elF[i]; elF.splice(i, 1); if (fx) { burst(f.x, f.y + .4, f.z, 16, ['#dfe6ee', '#fff', '#ffd166'], 4, 1, 2); Klang.play('stein', dist(me, f)); } }
function grasFeuer(x, y, z, d, by) { for (const f of elF) if (f.t === 'feuer' && Math.hypot(f.x - x, f.z - z) < 2) return; feld({ t: 'feuer', x, y: _boden(x, z, y), z, r: 1.9, l: 3.6, d: Math.max(1, d), by }); }
function elFelder(dt) {
  const wirt = Net.isHost(); for (let i = elF.length; i--;) {
    const f = elF[i]; f.a += dt; f.l -= dt * (f.t === 'feuer' && regnet() ? 2.5 : 1); if (f.l <= 0) { elF.splice(i, 1); continue; } const ichL = Math.hypot(me.x - f.x, me.z - f.z), ichDa = !me.down && !me.dead && Math.abs(me.y - f.y) < 2 && ichL < f.r; f.nt -= dt;
    if (f.t === 'dampf') { if (wirt) for (const m of G.mobs.values()) if (Math.hypot(m.x - f.x, m.z - f.z) < f.r && Math.abs(m.y - f.y) < 3) m.blind = .4; }
    else if (f.t === 'feuer') { if (f.nt <= 0) { f.nt = .6; if (ichDa && f.a > .7 && ichL < f.r * .8 && me.ground && !(me.roll > 0) && !kann.lava) hurt(Sx.max * .012, 0, 0, null, true); if (wirt) for (const m of [...G.mobs.values()]) if (MOB[m.type].foe && !MOB[m.type].fly && m.st !== 6 && Math.hypot(m.x - f.x, m.z - f.z) < f.r + m.r * .5 && Math.abs(m.y - f.y) < 2) mobHit(m, { d: Math.max(1, Math.round(f.d)), e: EA.feuer }, 0, 0, f.by); } }
    else if (f.t === 'quell') { if (f.nt <= 0) { f.nt = 1.4; f.puls = 1; if (ichDa && me.hp < Sx.max) { me.hp = Math.min(Sx.max, me.hp + Sx.max * .017); heartsAt(me.x, me.y + 1.6, me.z, 1); } if (wirt) for (const m of G.mobs.values()) if (MOB[m.type].foe && Math.hypot(m.x - f.x, m.z - f.z) < f.r && Math.abs(m.y - f.y) < 3) { if (m.brand > 0 || MOB[m.type].el === 'feuer') mobHit(m, { d: Math.max(1, Math.round(f.d * .3)), e: EA.nass }, 0, 0, f.by); else elNass(m, 4, f.by); } if (dist(me, f) < 20) for (let j = 0; j < 10; j++) { const a = j * .628; burst(f.x + Math.cos(a) * f.r * .5, f.y + .3, f.z + Math.sin(a) * f.r * .5, 1, ['#8fe0ff', '#fff'], 1, .9, 1.6, 3); } } }
    else if (f.t === 'falle' && wirt && f.a > .35) for (const m of G.mobs.values()) if (MOB[m.type].foe && m.st !== 6 && m.st !== 10 && Math.hypot(m.x - f.x, m.z - f.z) < .8 + m.r * .6 && m.y - f.y < 1.6 && m.y - f.y > -1) { const id = f.id; feldWeg(id, 1); Net.send({ k: 'fweg', id, f: 1 }); elZahl(m, f.d); mobHit(m, { d: Math.round(f.d), t: 1.7, e: EA.mark, q: 4, w: 1 }, 0, 0, f.by); break; }
  }
}

// ===============================================================
// Aussehen: gemeinsame Formen, je Art ein Zeichenaufruf. Nichts wird pro Monster gebaut
// ===============================================================
const elMatH = new THREE.MeshBasicMaterial({ vertexColors: true }), elMatE = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .62, depthWrite: false }), elMatD = new THREE.MeshBasicMaterial({ color: '#f4f8ff', transparent: true, opacity: .26, depthWrite: false }), elMatF = new THREE.MeshLambertMaterial({ vertexColors: true });
const elIM = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.max = n; q.count = 0; q.visible = false; q.frustumCulled = false; scene.add(q); return q; };
const okta = r => new THREE.OctahedronGeometry(r), GFALLE = () => [[cyl(.42, .46, .07, 9), '#5d5670', at(0, .04, 0)], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [cone(.055, .24, 4), '#dfe6ee', at(Math.cos(i * .785) * .4, .15, Math.sin(i * .785) * .4, Math.sin(i * .785) * -.4, 0, Math.cos(i * .785) * .4)]), [cyl(.15, .17, .06, 7), '#ff8fb0', at(0, .1, 0)]], GQUELL = () => [[lumpy(ico(.38, 1), .25, 3), '#8f8ca0', at(0, .16, 0, 0, 0, 0, 1.2, .7, 1.2)], [cyl(.15, .25, .95, 6), '#a5a2b4', at(0, .6, 0)], [cyl(.24, .16, .14, 6), '#8f8ca0', at(0, 1.1, 0)], [okta(.2), '#6cd4ff', at(0, 1.36, 0, 0, 0, 0, .8, 1.3, .8)], [new THREE.TorusGeometry(.23, .035, 5, 10), '#8fe0ff', at(0, .72, 0, PI / 2)]];
const elI = {
  eis: elIM(merge([[okta(.5), '#a9e2ff', at(0, .5, 0, 0, .3, 0, 1.7, 1.5, 1.7)], ...[0, 1, 2, 3, 4].map(i => [okta(.3), i % 2 ? '#e8f8ff' : '#7cc8f4', at(Math.cos(i * 1.257) * .75, .32 + i % 2 * .22, Math.sin(i * 1.257) * .75, Math.sin(i * 1.257) * .5, i, -Math.cos(i * 1.257) * .5, .8, 1.9, .8)])], true), elMatE, 20),
  flamme: elIM(merge([[cone(.2, .62, 5), '#ff7a2a', at(0, .3, 0)], [cone(.23, .3, 5), '#ffd257', at(0, .14, 0, 0, .6)]], true), elMatH, 150),
  tropfen: elIM(merge([[okta(.07), '#7fd0ff', at(0, 0, 0, 0, 0, 0, .8, 1.9, .8)]], true), elMatH, 60),
  blase: elIM(merge([[ico(.1, 0), '#a6ec4a'], [ico(.045, 0), '#e8ffb8', at(.05, .06, .05)]], true), elMatH, 60),
  stern: elIM(merge([[okta(.13), '#ffe27a', at(0, 0, 0, 0, 0, 0, 1, 1.4, .5)], [okta(.13), '#fff6d0', at(0, 0, 0, 0, 0, PI / 2, 1, 1.4, .5)]], true), elMatH, 48),
  mark: elIM(merge([[okta(.2), '#ffd166', at(0, 0, 0, 0, 0, 0, .8, 1.5, .8)], [new THREE.TorusGeometry(.34, .035, 4, 8), '#ff8fb0', at(0, 0, 0, PI / 2)]], true), elMatH, 20),
  dampf: elIM(new THREE.IcosahedronGeometry(1, 0), elMatD, 48), falle: elIM(merge(GFALLE(), true), elMatF, 8), quell: elIM(merge(GQUELL(), true), elMatF, 4), platte: elIM(merge([[box(.42, .62, .13), '#a9a6b4', at(0, 0, 0)], [box(.3, .42, .16), '#c9c6d4', at(0, .02, .01)]], true), elMatF, 12)
}, elIL = Object.values(elI);
function elPut(q, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { if (q.count >= q.max) return; _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); q.setMatrixAt(q.count++, _m); }
const EFARB = [[2, new THREE.Color('#2f7fb0')], [1, new THREE.Color('#8a3208')], [4, new THREE.Color('#35660f')], [8, new THREE.Color('#0c3a63')]];
function elBild() {
  const wirt = Net.isHost(); if (!wirt) elLesen(); for (const q of elIL) q.count = 0; const t = G.t;
  for (const m of G.mobs.values()) {
    if (wirt) m.eb = elBits(m); const b = m.eb | 0, o = m.o, f = b & 15; if (f !== (m.ef | 0)) { m.ef = f; if (!m.em0) m.em0 = (o.em || o.mat.emissive).clone(); o.em = o.em || new THREE.Color(); o.em.copy(m.em0); for (const [k, c] of EFARB) if (f & k) { o.em.copy(c); break; } if (!o.fl) o.mat.emissive.copy(o.em); }
    if (!b || m.st === 6 || Math.abs(m.x - me.x) + Math.abs(m.z - me.z) > 60) continue; const r = m.r, h = m.h, i0 = m.id % 7;
    if (b & 2) elPut(elI.eis, m.x, m.y - .05, m.z, r * 1.15 + .12, h * .95, r * 1.15 + .12, i0);
    else if (b & 1) for (let i = 0; i < (r > 1 ? 7 : 4); i++) { const a = i * 1.9 + i0 + t * .7, k = .75 + Math.sin(t * 13 + i * 2.4) * .28; elPut(elI.flamme, m.x + Math.cos(a) * r * .72, m.y + h * (.2 + i % 3 * .24), m.z + Math.sin(a) * r * .72, .75 + r * .35, k * (1 + r * .4), .75 + r * .35, a); }
    if (b & 4) for (let i = 0; i < 3; i++) { const k = (t * .7 + i * .37 + i0 * .1) % 1, a = i * 2.1 + i0; elPut(elI.blase, m.x + Math.cos(a) * (r + .08), m.y + h * (.2 + k), m.z + Math.sin(a) * (r + .08), 1.5 * Math.sin(k * PI), 1.5 * Math.sin(k * PI), 1.5 * Math.sin(k * PI)); }
    if (b & 8 && !(b & 2)) for (let i = 0; i < 3; i++) { const k = (t * 1.1 + i * .31 + i0 * .1) % 1, a = i * 2.3 + i0; elPut(elI.tropfen, m.x + Math.cos(a) * (r + .06), m.y + h * (.95 - k * .9), m.z + Math.sin(a) * (r + .06), 1.2, 1.2, 1.2); }
    if (b & 16) for (let i = 0; i < 3; i++) { const a = t * 4.5 + i * 2.094; elPut(elI.stern, m.x + Math.cos(a) * (r * .6 + .25), m.y + h + .28, m.z + Math.sin(a) * (r * .6 + .25), 1.1, 1.1, 1.1, -a); }
    if (b & 32) elPut(elI.mark, m.x, m.y + h + .75 + Math.sin(t * 4) * .07, m.z, 1.1 + r * .3, 1.1 + r * .3, 1.1 + r * .3, t * 2.4);
  }
  for (const f of elF) {
    const k = Math.min(1, f.a * 4, f.l * 1.6);
    if (f.t === 'feuer') for (let i = 0; i < 11; i++) { const a = i * 2.4, q = Math.sqrt(i / 11) * f.r, fl = .8 + Math.sin(t * 12 + i * 1.7) * .3; elPut(elI.flamme, f.x + Math.cos(a) * q, f.y - .04, f.z + Math.sin(a) * q, k * 1.25, k * fl * 1.2, k * 1.25, a); }
    else if (f.t === 'dampf') for (let i = 0; i < 11; i++) { const a = i * 2.4 + t * .15, q = Math.sqrt(i / 11) * f.r * .85, s = (.75 + i % 3 * .3) * k * f.r * .3; elPut(elI.dampf, f.x + Math.cos(a) * q, f.y + .6 + i % 4 * .45 + Math.sin(t + i) * .15, f.z + Math.sin(a) * q, s * 1.25, s, s * 1.25, a, i); }
    else if (f.t === 'falle') elPut(elI.falle, f.x, f.y + .02, f.z, k, k, k, f.x); else if (f.t === 'quell') { f.puls = Math.max(0, (f.puls || 0) - .03); const s = k * (1 + f.puls * .14); elPut(elI.quell, f.x, f.y, f.z, s, k * (1 + f.puls * .2), s, f.z); }
  }
  stilBild(t); for (const q of elIL) { q.visible = q.count > 0; if (q.visible) q.instanceMatrix.needsUpdate = true; }
}
function elWeg() { elF.length = 0; elQ.length = 0; elAlt = null; for (const q of elIL) { q.count = 0; q.visible = false; } }

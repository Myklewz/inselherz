'use strict';
// ===============================================================
// Jeder Boss hat eine eigene Idee. BZ ist ihr Zustand: Der rechnende Laptop führt ihn,
// er reist komplett mit der Anwesenheit mit. So sieht der andere dasselbe, Nachzügler auch,
// und wer den Rechner übernimmt, macht einfach mit demselben Zustand weiter.
// BZ.s: 0/1 gepanzert, 2 offen (Fenster zum Draufhauen). BZ.z: Schritt der Mechanik. BZ.t: Restzeit.
// BZ.D: Dinge in der Arena {x, y, z, a Zustand, t Restzeit, w Beiwert}, BZ.W: Beteiligte {id, t}
// ===============================================================
const BZ = { id: 0, typ: '', ph: 1, z: 0, t: 0, s: 0, p: 0, D: [], W: [] };
const BM = {}, bmA = a => ({ x: a.ax ?? W.altar.x, z: a.az ?? W.altar.z });
const bmZwei = () => wache().length > 1, bmRad = r => G.isl === 5 ? r * .8 : r;
const bmWer = id => { for (const p of players()) if (p.id === id) return p; return null; }; // steht noch
const bmFigur = id => id === Net.me ? me : G.heroes.get(id) || null;                          // nur zum Anzeigen
const bmTempo = p => p.me ? Math.hypot(me.vx, me.vz) : (G.heroes.get(p.id) || { pres: {} }).pres.v || 0;
const bmBoden = (x, z, y) => { const g = terrainBelow(x, z, y + 4, 12); return g > 0 ? g : y; };

// ---- Ein Ding in die Arena stellen: ebener, freier Platz möglichst dort, wo er gedacht ist
function bmDing(m, w, r, a = 0, b = 0) {
  const A = bmA(m), y0 = bmBoden(A.x, A.z, m.y + 1);
  for (let i = 0; i < 24; i++) {
    const v = w + (i % 2 ? 1 : -1) * (i >> 1) * .16, R0 = r - (i % 5) * .7, x = A.x + Math.sin(v) * R0, z = A.z + Math.cos(v) * R0, y = bmBoden(x, z, y0);
    if (Math.abs(y - y0) > 2.4 || G.isl !== 5 && y < SEA + .15 || D(x, y + .9, z) > 0 || wandZw(A.x, y0 + 1.6, A.z, x, y + 1.6, z)) continue;
    return { x: G2(x), y: G2(y), z: G2(z), a, t: 0, w: b };
  }
  const x = A.x + Math.sin(w) * 4, z = A.z + Math.cos(w) * 4; return { x: G2(x), y: G2(bmBoden(x, z, y0)), z: G2(z), a, t: 0, w: b };
}
const bmKreis = (m, n, r, a = 0) => Array.from({ length: n }, (_, i) => bmDing(m, (m.id % 7) + i / n * TAU, bmRad(r), a));

// ---- Ablauf beim rechnenden Laptop. Liefert true, wenn die Mechanik den Boss gerade selbst führt
function bmTakt(m, d, dt) {
  const B = BM[m.type]; if (!B) return false; if (BZ.id && BZ.id !== m.id && G.mobs.has(BZ.id)) return false; if (BZ.id !== m.id) bmNeu(m, B);
  if (G.isl === 5 && W.ende && m.ax !== undefined && (Math.abs(m.y - W.ende.y) > 9 || Math.hypot(m.x - m.ax, m.z - m.az) > W.ende.r + 5)) { m.x = m.ax; m.z = m.az; m.y = W.ende.y + .3; m.vy = 0; } // nie in den Fels verirrt
  m.gvx = m.gvz = 0; m.mh = 0; m.mcd = (m.mcd ?? 6) - dt; m.hsz = (m.hsz || 0) - dt; if (BZ.t > 0) BZ.t -= dt; for (const q of BZ.D) if (q.t > 0) q.t = Math.max(0, q.t - dt); for (const w of BZ.W) if (w.t > 0) w.t -= dt;
  if (m.st === 8) { if (m.tm <= 0) m.st = 0; return true; }
  if (BZ.s === 2) { m.st = 7; if (B.offen) B.offen(m, d, dt); if (BZ.t <= 0) bmZu(m, B); return true; }
  if (m.st === 7) m.st = 0;
  if (BZ.ph === 1 && m.hp < m.max / 2) { BZ.ph = 2; BZ.z = 0; BZ.W.length = 0; m.st = 3; m.tm = 1.5; m.f = null; absagen(m); m.mcd = Math.min(Math.max(m.mcd, 2.5), 5); if (B.halb) B.halb(m); }
  return B.takt ? !!B.takt(m, d, dt) : false;
}
function bmNeu(m, B) { bmWeg(); BZ.id = m.id; BZ.typ = m.type; BZ.ph = m.hp < m.max / 2 ? 2 : 1; BZ.s = 0; m.mcd = 5; B.neu(m); if (m.hp >= m.max && G.t - m.geb < 1) { m.st = 8; m.tm = 1.7; } }
function bmAuf(m, t) { if (BZ.s === 2) return; BZ.s = 2; BZ.t = t; BZ.z = 0; m.st = 7; m.f = null; m.gvx = m.gvz = 0; m.mh = 0; absagen(m); }
function bmZu(m, B) { BZ.s = 0; BZ.t = 0; BZ.W.length = 0; m.st = 3; m.tm = .6; m.cd = 1.5; m.mcd = Math.max(m.mcd, 9); if (B.zu) B.zu(m); }
function bmWeg() { for (const o of bmO) bmFrei(o); bmO.length = 0; BZ.id = 0; BZ.typ = ''; BZ.ph = 1; BZ.z = BZ.t = BZ.s = BZ.p = 0; BZ.D = []; BZ.W = []; bmVor.s = 0; bmVor.ph = 1; bmHalo.visible = false; for (const s of bmStr) s.visible = false; for (const s of bmFl) s.visible = false; }

// ---- Übers Netz und zurück
const bmSenden = () => !BZ.id ? null : [BZ.id, BZ.ph, BZ.z, G2(BZ.t), BZ.s, G2(BZ.p), BZ.W.map(w => [w.id, G2(w.t || 0), G2(w.a || 0)]), BZ.D.map(q => [G2(q.x), G2(q.y), G2(q.z), G2(q.a), G2(q.t), q.w])];
let bmAlt = null; function bmLesen(L) {
  if (L === bmAlt) return; bmAlt = L; if (!Array.isArray(L) || !G.mobs.has(L[0])) { if (BZ.id) bmWeg(); return; }
  const m = G.mobs.get(L[0]); if (BZ.id !== m.id) { bmWeg(); BZ.id = m.id; BZ.typ = m.type; bmVor.neu = 1; }
  [, BZ.ph, BZ.z, BZ.t, BZ.s, BZ.p] = L; BZ.W = L[6].map(([id, t, a]) => ({ id, t, a })); const n = L[7].length; if (BZ.D.length > n) BZ.D.length = n;
  L[7].forEach(([x, y, z, a, t, w], i) => { const q = BZ.D[i]; if (!q || Math.hypot(q.x - x, q.z - z) > 4) BZ.D[i] = { x, y, z, a, t, w, zx: x, zy: y, zz: z }; else { q.zx = x; q.zy = y; q.zz = z; q.a = a; q.t = t; q.w = w; } });
}
// Neu bestimmt: Der Boss steht noch genauso da
function bmUebernehmen(m) { if (BZ.id !== m.id) return; if (BZ.ph > 1) m.rage = 1; m.mcd = 5; m.st = BZ.s === 2 ? 7 : 0; if (BZ.s !== 2) { if (!BM[m.type].halt) BZ.t = BZ.z = 0; if (BM[m.type].wieder) BM[m.type].wieder(m); } }

// ---- Treffer: wie viel kommt durch (rechnet, wer schlägt). Riesige Treffer brechen durch alles
function bmWehr(m, s) { if (BZ.id !== m.id || !BM[m.type]) return 1; if (s.d > (m.max0 || m.max) * .15) return 1; return BZ.s === 2 ? 1.6 : me.perf > 0 ? 1.15 : BM[m.type].f || .45; } // nach perfektem Ausweichen findet der nächste Hieb die Lücke
function bmGetroffen(m, s, by) { const B = BM[m.type]; if (!B || BZ.id !== m.id || m.hp <= 0 || BZ.s === 2) return; if (s.hs && m.hsz <= 0) { m.hsz = 28; bmAuf(m, 4.5); return; } if (B.ich) B.ich(m, s, by); }
// Dinge schlagen: mit der Waffe, mit Pfeilen, mit dem Spezialangriff
function bmHau(i, dx, dz) { const q = BZ.D[i]; Klang.play('treffer', dist(me, q)); burst(q.x, q.y + 1, q.z, 7, ['#fff', '#ffd166'], 3.4, .8); if (Net.isHost()) bmSchlag(i, dx, dz, Net.me); else Net.send({ k: 'bmh', id: BZ.id, i, x: G2(dx), z: G2(dz) }); }
Net.on('bmh', (o, von) => { if (Net.isHost() && o.id === BZ.id) bmSchlag(o.i | 0, clamp(+o.x || 0, -1, 1), clamp(+o.z || 0, -1, 1), von); });
function bmSchlag(i, dx, dz, by) { const m = G.mobs.get(BZ.id), B = BM[BZ.typ], q = BZ.D[i]; if (m && q && B && B.schlag && B.ziel(q, i)) B.schlag(m, q, i, dx, dz, by); }
function bmNah(fx, fz, r, arc) {
  const B = BZ.id && BM[BZ.typ]; if (!B || !B.schlag) return false; let da = false;
  for (let i = 0; i < BZ.D.length; i++) { const q = BZ.D[i]; if (!B.ziel(q, i)) continue; const dx = q.x - me.x, dz = q.z - me.z, L = Math.hypot(dx, dz) || .1; if (L > r + (B.dr || .7) || Math.abs(q.y - me.y) > 3 || L > .8 && (dx * fx + dz * fz) / L < arc - .15) continue; da = true; bmHau(i, dx / L * .5 + fx * .5, dz / L * .5 + fz * .5); }
  return da;
}
function bmGeschoss(p) { const B = BZ.id && BM[BZ.typ]; if (!B || !B.schlag) return false; for (let i = 0; i < BZ.D.length; i++) { const q = BZ.D[i]; if (B.ziel(q, i) && Math.hypot(q.x - p.x, q.z - p.z) < (B.dr || .7) + .25 && p.y > q.y - .3 && p.y < q.y + (B.dh || 2.6)) { const l = Math.hypot(p.vx, p.vz) || 1; bmHau(i, p.vx / l, p.vz / l); return true; } } return false; }
// Deckung vor besonderen Angriffen: hinter etwas, oder neben jemandem, der schützt
const bmSchutz = w => { const B = BZ.id && BM[BZ.typ]; return !!(B && B.deckt && B.deckt(w)); };
const bmDazw = (ax, az, bx, bz, q, r) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = ((q.x - ax) * dx + (q.z - az) * dz) / L; return t > .05 && t < .99 && Math.hypot(ax + dx * t - q.x, az + dz * t - q.z) < r; };
const bmTraegt = (id, r) => { for (const w of BZ.W) { const h = bmFigur(w.id); if (h && (w.id === id || r && dist(h, me) < r)) return true; } return false; };
const bmGeh = (m, x, z, s) => { const a = Math.atan2(x - m.x, z - m.z), L = Math.hypot(x - m.x, z - m.z); if (L < .4) return true; m.yaw = turn(m.yaw, a, zS * 5); const v = Math.min(s, L * 4); m.gvx = Math.sin(a) * v; m.gvz = Math.cos(a) * v; return false; };
const bmWarn = (m, d, o) => warn({ x: m.x, y: m.y, z: m.z, el: d.el, von: m.id, ...o });
const bmZufall = L => L[Math.random() * L.length | 0];

// ===============================================================
// Die fünf Wächter
// ===============================================================
// Steinkönig: Alle rennen vor ihm weg. Wer im goldenen Kreis stehen bleibt, bei dem hält er inne
BM.boss0 = {
  halt: 1, neu() { BZ.D = []; },
  takt(m, d, dt) {
    if (BZ.z === 1) {
      m.st = 4; let voll = 0, n = 0; for (const w of BZ.W) { const p = bmWer(w.id); if (!p) continue; n++; if (w.a >= 1) { voll++; continue; } w.a = clamp(w.a + (bmTempo(p) < .8 ? dt / 1.3 : -dt * 1.1), 0, 1); }
      const h = bmWer(BZ.W[0] && BZ.W[0].id); if (h && Math.hypot(h.x - m.x, h.z - m.z) > m.r + 2.1) bmGeh(m, h.x, h.z, 4.2); else if (h) m.yaw = turn(m.yaw, Math.atan2(h.x - m.x, h.z - m.z), dt * 5);
      if (n && voll < n && BZ.t > 0) return true; const W0 = BZ.W.slice(), rest = Math.max(0, BZ.t); BZ.z = 0; m.mcd = 11;
      if (voll) { for (const w of W0) if (w.a < 1) { const p = bmWer(w.id); if (p) bmWarn(m, d, { s: 'kreis', x: p.x, y: p.y, z: p.z, r: 2.8, t: .75, d: d.dmg * .8, bleibt: 1, fels: 'fels' }); } bmAuf(m, (voll > 1 ? 7 : n > 1 ? 4.5 : 5.2) + rest); return true; } // wer sofort stehen bleibt, bekommt mehr Zeit
      for (const w of W0) { const p = bmWer(w.id); if (p) bmWarn(m, d, { s: 'kreis', x: p.x, y: p.y, z: p.z, r: 4.4, t: .7, d: d.dmg * 1.1, kb: 11 }); } BZ.W.length = 0; m.st = 2; m.tm = .7; m.f = null; m.cd = 2; return true;
    }
    if (m.mcd <= 0 && zuT && m.st === 0) { const P = wache(), n = BZ.ph > 1 ? 2 : 1, i0 = Math.random() * P.length | 0; BZ.W = []; for (let i = 0; i < Math.min(n, P.length); i++) BZ.W.push({ id: P[(i0 + i) % P.length].id, t: 0, a: 0 }); BZ.z = 1; BZ.t = 3.6; return true; }
    return false;
  },
  f: .5
};
// Sarrak: Drei Sonnensteine. Brennen alle zugleich, sieht sie das Licht von früher und wird klein.
// Sie löscht sie wieder, außer jemand kommt ihr zu nah
BM.boss1 = {
  dr: .8, dh: 3, neu(m) { BZ.D = bmKreis(m, 3, 9); }, ziel: q => q.a === 0,
  schlag(m, q) { q.a = 1; q.t = (bmZwei() ? 14 : 19) - (BZ.ph > 1 ? 3 : 0); },
  takt(m, d, dt) {
    let an = 0; for (const q of BZ.D) { if (q.a === 1 && q.t <= 0) q.a = 0; if (q.a === 2 && q.t <= 0) q.a = 0; if (q.a === 1) an++; }
    if (BZ.z === 1) { const q = BZ.D[BZ.p | 0]; if (!q || q.a !== 1) { BZ.z = 0; if (m.st === 2) { m.st = 0; absagen(m); } return false; } if (m.st === 2) { m.yaw = turn(m.yaw, Math.atan2(q.x - m.x, q.z - m.z), dt * 6); if (m.tm <= 0) { m.st = 5; m.tm = 1.2; } return true; } if (m.st === 5) { if (bmGeh(m, q.x, q.z, 20) || Math.hypot(q.x - m.x, q.z - m.z) < m.r + 1.2 || m.tm <= 0) { if (Math.hypot(q.x - m.x, q.z - m.z) < m.r + 2) q.a = 0; BZ.z = 0; m.st = 3; m.tm = .6; m.cd = 1.4; } return true; } BZ.z = 0; }
    if (an === BZ.D.length) { const flink = Math.min(...BZ.D.map(q => q.t)); for (const q of BZ.D) { q.a = 3; q.t = 0; } bmAuf(m, 6 + flink * .25); return true; }
    if (an && m.mcd <= 0 && m.st === 0 && zH > 5.5) { m.mcd = BZ.ph > 1 ? 7 : 9; const L = []; BZ.D.forEach((q, i) => q.a === 1 && L.push(i)); BZ.p = bmZufall(L); BZ.z = 1; const q = BZ.D[BZ.p]; m.st = 2; m.tm = 1.1; bmWarn(m, d, { s: 'linie', a: Math.atan2(q.x - m.x, q.z - m.z), r: Math.hypot(q.x - m.x, q.z - m.z), w: 1.6, t: 1.1, d: d.dmg, kb: 11 }); return true; }
    return false;
  },
  zu(m) { for (const q of BZ.D) { q.a = 2; q.t = 9; } m.last = 'burrow'; }, f: .45
};
// Isra: friert ein, was wehtut. Feuer aus den Schalen zu ihr tragen, bis sie weint. Im Schneesturm ist nur am Feuer Leben
BM.boss2 = {
  neu(m) { BZ.D = bmKreis(m, 4, 9, 1); this.eis(); }, halb() { this.eis(); }, eis() { BZ.p = (bmZwei() ? 3 : 1) + BZ.ph; }, zu() { this.eis(); for (const q of BZ.D) { q.a = 0; q.t = 5; } }, // ihre Tränen löschen alle Schalen, kurz ist Ruhe
  takt(m, d, dt) {
    for (const q of BZ.D) if (q.a === 0 && q.t <= 0) q.a = 1; BZ.W = BZ.W.filter(w => w.t > 0 && bmWer(w.id));
    for (const p of wache()) {
      const w = BZ.W.find(w => w.id === p.id); if (!w) { const q = BZ.D.find(q => q.a === 1 && Math.hypot(q.x - p.x, q.z - p.z) < 1.9 && Math.abs(q.y - p.y) < 2.5); if (q) { BZ.W.push({ id: p.id, t: bmZwei() ? 9 : 11, a: 0 }); q.a = 0; q.t = 8; } continue; }
      if (Math.hypot(p.x - m.x, p.z - m.z) < m.r + 2.7) { BZ.W.splice(BZ.W.indexOf(w), 1); BZ.p--; if (BZ.p <= 0) { BZ.p = 0; bmAuf(m, 8); return true; } m.st = 3; m.tm = .7; m.f = null; m.cd = Math.max(m.cd, 1); absagen(m); return true; }
    }
    if (BZ.z === 1) { m.st = 4; if (BZ.t > 0) return true; BZ.z = 0; m.st = 3; m.tm = .8; m.cd = 1.5; if (BZ.ph > 1) { const L = BZ.D.filter(q => q.a === 1); if (L.length > 1) { const q = bmZufall(L); q.a = 0; q.t = 7; } } return true; }
    if (m.mcd <= 0 && zuT && m.st === 0) { m.mcd = BZ.ph > 1 ? 14 : 18; let L = BZ.D.filter(q => q.a === 1); if (L.length < 2) { for (const q of BZ.D) q.a = 1; L = BZ.D; } BZ.z = 1; BZ.t = 3.4; const A = bmA(m); bmWarn(m, d, { x: A.x, z: A.z, y: bmBoden(A.x, A.z, m.y), s: 'kreis', r: G.isl === 5 ? 14 : 16, t: 3.4, d: d.dmg * 1.1, el: 'frost', bm: 1, bleibt: 1, sicher: L.map(q => [q.x, q.z, 3]) }); return true; }
    return false;
  },
  deckt: () => bmTraegt(Net.me, 2.6), f: .4
};
// Grimma: Viele Gestalten, eine ist echt. Jeder von euch durchschaut nur einen Teil der falschen.
// Redet miteinander: Echt ist die, die für beide echt aussieht
BM.boss3 = {
  halt: 1, wieder(m) { m.sal = 3; }, neu() { BZ.D = []; }, ziel: (q, i) => BZ.z === 1 && !q.a && i !== BZ.p, dr: .9, dh: 4,
  start(m) {
    const n = BZ.ph > 1 ? 7 : 5, w0 = Math.random() * TAU; BZ.D = Array.from({ length: n }, (_, i) => bmDing(m, w0 + i / n * TAU, bmRad(7.5))); BZ.p = Math.random() * n | 0; const L = BZ.D.map((_, i) => i).filter(i => i !== BZ.p).sort(() => Math.random() - .5); L.forEach((i, k) => BZ.D[i].w = k % 2);
    const q = BZ.D[BZ.p]; m.x = q.x; m.z = q.z; m.y = q.y + .3; BZ.z = 1; BZ.t = 13; m.sal = 3; m.st = 0; m.f = null;
  },
  takt(m, d, dt) {
    if (BZ.z === 1) {
      const q = BZ.D[BZ.p]; m.st = 0; m.kx = m.kz = 0; if (q) { m.x = q.x; m.z = q.z; } if (zuT) m.yaw = turn(m.yaw, zF, dt * 6);
      if ((m.sal -= dt) <= 0) { m.sal = 3.2; const P = wache(); m.sag = !m.sag; if (P.length) BZ.D.forEach((q, i) => { if (q.a || i % 2 == m.sag) return; const p = P[i % P.length], a = Math.atan2(p.x - q.x, p.z - q.z), L = Math.hypot(p.x - q.x, p.z - q.z) || 1, y = q.y + 1.9, v = 8; if (!wandZw(q.x, y, q.z, q.x + Math.sin(a), y, q.z + Math.cos(a))) shoot('gift', q.x + Math.sin(a), y, q.z + Math.cos(a), Math.sin(a) * v, (p.y + .9 - y) / L * v, Math.cos(a) * v, 'mob', +(d.dmg * .4 * mult().dmg).toFixed(1)); }); }
      if (BZ.t <= 0) { BZ.z = 0; BZ.D = []; m.mcd = 9; m.cd = 1.2; rundum(m, d, 14, 8); } return true;
    }
    if (m.mcd <= 0 && zuT && m.st === 0) { this.start(m); return true; } return false;
  },
  schlag(m, q, i) { q.a = 1; BZ.t = Math.max(.3, BZ.t - 2); const d = MOB[m.type]; bmWarn(m, d, { x: q.x, y: q.y, z: q.z, s: 'kreis', r: 2.7, t: .75, d: d.dmg * .7 }); },
  ich(m) { if (BZ.z === 1) { BZ.D = []; m.mcd = 12; bmAuf(m, 5.5 + Math.max(0, BZ.t) * .4); } }, f: .5
};
// Ignar: Steigt er auf, brennt gleich alles. Säulen halten das Feuer einmal ab. Wer Ilvas Schuppe trägt,
// wirft es zurück und schützt, wer dicht dabeisteht
BM.boss4 = {
  neu(m) { BZ.D = bmKreis(m, 4, 8, 1).concat({ ...bmDing(m, 1, 4), a: 0 }); }, halb() { BZ.D.forEach((q, i) => { if (i < 4) q.a = 1; }); },
  takt(m, d, dt) {
    const S = BZ.D[4]; BZ.W = BZ.W.filter(w => w.t > 0 && bmWer(w.id)); BZ.D.forEach((q, i) => { if (i < 4 && !q.a && q.t <= 0) q.a = 1; });
    if (S && S.a === 1) for (const p of wache()) if (Math.hypot(p.x - S.x, p.z - S.z) < 1.7) { S.a = 0; BZ.W = [{ id: p.id, t: 14, a: 0 }]; break; }
    if (BZ.z === 1) { m.st = 5; m.dur = m.tm = 1; m.mh = 4.4; const A = bmA(m), r = G.isl === 5 ? 6.5 : 11, a = m.flw; bmGeh(m, A.x + Math.sin(a) * r, A.z + Math.cos(a) * r, 9); const p = bmWer(BZ.W[0] && BZ.W[0].id) || zuT; if (p) m.yaw = turn(m.yaw, Math.atan2(p.x - m.x, p.z - m.z), dt * 9); if (BZ.t > 0 || !p) return true; this.feuer(m, d, p); return true; }
    if (BZ.z === 2) {
      m.mh = 4.4; m.st = 4; if (BZ.t > 0) return true; const w = BZ.W[0], p = w && bmWer(w.id), a = m.yaw, imF = q => { let k = Math.atan2(q.x - m.x, q.z - m.z) - m.fa; k = Math.atan2(Math.sin(k), Math.cos(k)); return Math.abs(k) < .68; };
      if (p && imF(p)) { BZ.W = []; m.mcd = 13; BZ.p = 0; bmAuf(m, 8.5); return true; }
      { const L = BZ.D.filter((q, i) => i < 4 && q.a && imF(q)), z = bmZufall(L); for (const q of L) if (q === z || wache().some(p => bmDazw(m.x, m.z, p.x, p.z, q, 1.4))) { q.a = 0; q.t = 20; } } if (BZ.p > 0 && zuT) { BZ.p--; this.feuer(m, d, zuT, 1.9); return true; } BZ.z = 0; m.st = 3; m.tm = .9; m.mcd = 11; m.cd = 1.8; return true;
    }
    if (m.mcd <= 0 && zuT && m.st === 0) { BZ.z = 1; BZ.t = 5; BZ.p = BZ.ph > 1 ? 1 : 0; m.flw = Math.atan2(m.x - bmA(m).x, m.z - bmA(m).z); const q = bmDing(m, m.flw + PI + (Math.random() - .5) * 2, bmRad(4.5), 1); BZ.D[4] = q; m.mcd = 99; return true; }
    return false;
  },
  feuer(m, d, p, t = 2.4) { m.fa = Math.atan2(p.x - m.x, p.z - m.z); m.yaw = m.fa; BZ.z = 2; BZ.t = t; m.st = 4; bmWarn(m, d, { y: bmBoden(m.x, m.z, m.y), s: 'kegel', a: m.fa, w: .62, r: 25, t, d: d.dmg * 1.5, el: 'feuer', bm: 1, bleibt: 1, fx: 'bumm' }); },
  zu() { if (BZ.D[4]) BZ.D[4].a = 0; }, wieder(m) { m.flw = m.yaw + PI; },
  deckt: w => { for (let i = 0; i < 4; i++) { const q = BZ.D[i]; if (q && q.a && bmDazw(w.x, w.z, me.x, me.z, q, 1.35)) return true; } return bmTraegt(Net.me, 2.6); }, f: .5
};

// ===============================================================
// Die sieben Zusatzbosse
// ===============================================================
// Glibberkönig: zerfällt, und seine Klumpen kriechen heim. Wer sie abfängt, hält ihn klein
BM.nb_glibber = {
  dr: .8, dh: 1.6, neu() { BZ.D = []; BZ.p = .86; }, ziel: q => q.a === 0, schlag(m, q) { q.a = 1; },
  takt(m, d) {
    if (zuT && m.st === 0 && (m.hp / m.max < BZ.p || m.mcd <= -12)) { BZ.p = Math.min(BZ.p, m.hp / m.max) - .19; const n = BZ.ph > 1 ? 6 : 4, w0 = Math.random() * TAU; BZ.D = Array.from({ length: n }, (_, i) => { const q = bmDing({ ax: m.x, az: m.z, y: m.y }, w0 + i / n * TAU, bmRad(8) + i % 2); q.t = 0; return q; }); m.mcd = 10; bmAuf(m, 13); return true; } return false;
  },
  offen(m, d, dt) {
    const v = bmZwei() ? 1.05 : .8; let da = 0; for (const q of BZ.D) { if (q.a) continue; const dx = m.x - q.x, dz = m.z - q.z, L = Math.hypot(dx, dz) || 1; if (L < m.r + .3) { q.a = 2; m.hp = Math.min(m.max, m.hp + m.max * .035); continue; } da++; q.x += dx / L * v * dt; q.z += dz / L * v * dt; q.y = bmBoden(q.x, q.z, q.y); }
    if (!da && BZ.t > 3) BZ.t = 3;
  },
  zu() { BZ.D = []; }, f: .6
};
// Mutter der Pilze: steckt in ihrer Sporenwolke. Die weißen Pilze atmen saubere Luft aus, dort steht sie bloß da
BM.nb_pilz = {
  dr: .9, dh: 2.6, neu(m) { BZ.D = bmKreis(m, 3, 7.5); }, ziel: q => q.a === 0, schlag(m, q) { q.a = 1; q.t = 6; },
  takt(m) { for (const q of BZ.D) { if (q.a === 1) { if (Math.hypot(q.x - m.x, q.z - m.z) < 5.3) { for (const o of BZ.D) if (o !== q) { o.a = 2; o.t = 13; } q.t = 7.5; bmAuf(m, 7.5); return true; } if (q.t <= 0) { q.a = 2; q.t = 7; } } else if (q.a === 2 && q.t <= 0) q.a = 0; } return false; },
  zu() { for (const q of BZ.D) if (q.a === 1) { q.a = 2; q.t = 9; } }, f: .45
};
// Pharao: Sein Blick macht zu Gold, was er trifft. Steht ein Spiegel dazwischen, trifft er ihn selbst
BM.nb_mumie = {
  neu(m) { BZ.D = bmKreis(m, 3, 7, 1); },
  takt(m, d, dt) {
    for (const q of BZ.D) if (!q.a && q.t <= 0) q.a = 1;
    if (BZ.z === 1) {
      m.st = 4; const p = bmWer(BZ.W[0] && BZ.W[0].id); if (!p) { BZ.z = 0; BZ.W = []; m.st = 0; m.mcd = 3; return true; } const a = Math.atan2(p.x - m.x, p.z - m.z); m.yaw = turn(m.yaw, a, dt * 9); if (BZ.t > 0) return true;
      BZ.z = 0; BZ.W = []; const q = BZ.D.find(q => q.a && bmDazw(m.x, m.z, p.x, p.z, q, 1.3)); if (q) { q.a = 0; q.t = 16; bmAuf(m, 7.5); return true; }
      bmWarn(m, d, { s: 'linie', a, r: Math.hypot(p.x - m.x, p.z - m.z) + 5, w: 1.1, t: .45, d: d.dmg * 1.15, el: 'eis', farbe: '#ffc84a' }); m.st = 2; m.tm = .6; m.f = null; m.mcd = BZ.ph > 1 ? 7 : 9; return true;
    }
    if (m.mcd <= 0 && zuT && m.st === 0) { const P = wache(); BZ.W = [{ id: bmZufall(P).id, t: 0, a: 0 }]; BZ.z = 1; BZ.t = BZ.ph > 1 ? 3 : 3.6; return true; } return false;
  }, f: .5
};
// Fenn: verschwindet in der Nacht und springt aus dem Dunkel. Mit einem Mondstein im Rücken rennt er dagegen
BM.nb_wolf = {
  neu(m) { BZ.D = bmKreis(m, 4, 8, 1); }, halb() { for (const q of BZ.D) q.a = 1; },
  takt(m, d, dt) {
    for (const q of BZ.D) if (!q.a && q.t <= 0) q.a = 1; const A = bmA(m);
    if (BZ.z === 1) { m.st = 0; const w = m.krw = (m.krw || 0) + dt * .85, r = bmRad(11); bmGeh(m, A.x + Math.sin(w) * r, A.z + Math.cos(w) * r, 9); if (BZ.t > 0 || !zuT) return true; BZ.z = 2; BZ.t = 1.05; m.zi = bmZufall(wache()).id; const p = bmWer(m.zi); m.fa = Math.atan2(p.x - m.x, p.z - m.z); bmWarn(m, d, { s: 'linie', a: m.fa, r: 21, w: 1.7, t: 1.05, d: d.dmg * 1.05, kb: 12 }); return true; }
    if (BZ.z === 2) {
      if (BZ.t > 0) { m.st = 2; m.yaw = turn(m.yaw, m.fa, dt * 12); return true; } m.st = 5; m.lauf = (m.lauf || 0) + dt; m.yaw = m.fa; m.gvx = Math.sin(m.fa) * 27; m.gvz = Math.cos(m.fa) * 27; const vx = Math.sin(m.fa) * 1.2, vz = Math.cos(m.fa) * 1.2;
      for (const q of BZ.D) if (q.a && Math.hypot(q.x - m.x - vx, q.z - m.z - vz) < 1.75) { q.a = 0; q.t = 18; m.lauf = 0; BZ.p = 0; m.mcd = 10; bmAuf(m, 7); return true; }
      if (m.lauf > .75) { m.lauf = 0; m.gvx = m.gvz = 0; if (--BZ.p > 0) { BZ.z = 1; BZ.t = .8; m.krw = Math.atan2(m.x - A.x, m.z - A.z); } else { BZ.z = 0; m.st = 3; m.tm = 1.1; m.cd = 1.8; m.mcd = 9; } } return true;
    }
    if (m.mcd <= 0 && zuT && m.st === 0) { BZ.z = 1; BZ.t = 2.4; BZ.p = BZ.ph > 1 ? 4 : 3; m.lauf = 0; m.krw = Math.atan2(m.x - A.x, m.z - A.z); return true; } return false;
  }, f: .5
};
// Froschkönig: will nur seine goldene Kugel wiederhaben. Spielt sie ihm zu
BM.nb_frosch = {
  dr: .9, dh: 1.6, neu(m) { BZ.D = [bmDing(m, 0, 5)]; }, ziel: q => q.a === 0,
  schlag(m, q, i, dx, dz) { let a = Math.atan2(dx, dz); const z = Math.atan2(m.x - q.x, m.z - q.z), k = Math.atan2(Math.sin(z - a), Math.cos(z - a)); if (Math.abs(k) < .75) a += k * .75; m.kvx = Math.sin(a) * 13; m.kvz = Math.cos(a) * 13; },
  takt(m, d, dt) {
    const q = BZ.D[0], A = bmA(m); if (!q) return false; const v = Math.hypot(m.kvx || 0, m.kvz || 0); if (v > .3) {
      q.x += m.kvx * dt; q.z += m.kvz * dt; m.kvx *= Math.exp(-1.1 * dt); m.kvz *= Math.exp(-1.1 * dt); const y = bmBoden(q.x, q.z, q.y); if (y - q.y > 1 || D(q.x, y + .6, q.z) > 0) { q.x -= m.kvx * dt * 2; q.z -= m.kvz * dt * 2; m.kvx *= -.6; m.kvz *= -.6; } else q.y = lerp(q.y, y, Math.min(1, dt * 14));
      if (Math.hypot(q.x - A.x, q.z - A.z) > bmRad(13)) { const a = Math.atan2(A.x - q.x, A.z - q.z); m.kvx = Math.sin(a) * 5; m.kvz = Math.cos(a) * 5; } if (v > 2.5 && m.y - q.y < 3 && m.mcd > 0 && Math.hypot(q.x - m.x, q.z - m.z) < m.r + 1.1) { const a = Math.atan2(q.x - m.x, q.z - m.z); m.kvx = Math.sin(a) * 9; m.kvz = Math.cos(a) * 9; } else if (v > 2.5 && m.y - q.y < 3 && Math.hypot(q.x - m.x, q.z - m.z) < m.r + 1.1) { q.a = 1; m.kvx = m.kvz = 0; bmAuf(m, Math.min(8.5, 4 + v * .4)); return true; }
    } return false;
  },
  zu(m) { const q = BZ.D[0]; if (!q) return; Object.assign(q, bmDing(m, Math.random() * TAU, bmRad(7))); m.kvx = m.kvz = 0; }, f: .5
};
// Glutfürst: rammt beide Fäuste in den Boden. Kühlen beide zugleich ab, erstarrt er
BM.nb_golem = {
  dr: 1, dh: 2.6, neu() { BZ.D = []; }, ziel: q => q.a < 3, halt: 1,
  schlag(m, q) { q.a++; if (q.a >= 3) q.t = bmZwei() ? 3 : 7; },
  takt(m, d) {
    if (BZ.z === 1) { m.st = 2; if (BZ.t > 0) return true; const a = m.yaw; BZ.D = [-1, 1].map(s => { const x = m.x + Math.sin(a) * 1.6 + Math.cos(a) * 3.6 * s, z = m.z + Math.cos(a) * 1.6 - Math.sin(a) * 3.6 * s; return { x: G2(x), y: G2(bmBoden(x, z, m.y)), z: G2(z), a: 0, t: 0, w: s }; }); BZ.z = 2; BZ.t = 9; m.gl = 2.6; return true; }
    if (BZ.z === 2) {
      m.st = 3; let k = 0; for (const q of BZ.D) if (q.a >= 3) { if (q.t <= 0) q.a = 0; else k++; } if (k === 2) { m.mcd = 11; bmAuf(m, 8); return true; } if (BZ.t > 0) return true;
      BZ.D = []; BZ.z = 0; m.mcd = 9; m.cd = 2.4; m.st = 2; m.tm = .9; m.f = null;[4.6, 8.6].forEach((r, i) => bmWarn(m, d, { s: i ? 'ring' : 'kreis', r, t: .9 + i * .5, d: d.dmg * .9, boden: 1 })); return true;
    }
    if (m.mcd <= 0 && zuT && m.st === 0 && zH < 9) { BZ.z = 1; BZ.t = 1.1; const a = zF; m.yaw = a; for (const s of [-1, 1]) { const x = m.x + Math.sin(a) * 1.6 + Math.cos(a) * 3.6 * s, z = m.z + Math.cos(a) * 1.6 - Math.sin(a) * 3.6 * s; bmWarn(m, d, { x, y: bmBoden(x, z, m.y), z, s: 'kreis', r: 2.4, t: 1.1, d: d.dmg }); } return true; } return false;
  },
  zu() { BZ.D = []; }, f: .5
};
// Auge der Sterne: Wen es ansieht, dem gehorchen die Sterne nicht. Der andere verbindet sie. Allein: wenn es blinzelt
BM.nb_stern = {
  halt: 1, neu(m) { BZ.D = this.bild(m); }, bild: m => Array.from({ length: 5 }, (_, i) => bmDing(m, i * 2.51 + (m.id % 5), bmRad(4.5 + i % 2 * 4))),
  takt(m, d, dt) {
    if (BZ.D[0] && BZ.D[0].a === 2) { if (BZ.D[0].t <= 0) BZ.D = this.bild(m); return false; }
    if (BZ.t <= 0) { const P = wache(); if (!P.length) return false; BZ.z = BZ.z ? 0 : 1; const zwei = P.length > 1; BZ.t = BZ.z ? zwei ? 5.5 : 3 : zwei ? 1.6 : 4; if (BZ.z) { const alt = BZ.W[0] && BZ.W[0].id, i = P.findIndex(p => p.id === alt); BZ.W = [{ id: P[(i + 1) % P.length].id, t: 0, a: 0 }]; } }
    const sieht0 = BZ.z === 1 && BZ.W[0] ? BZ.W[0].id : ''; let n = 0; for (const q of BZ.D) { for (const p of wache()) if (Math.hypot(p.x - q.x, p.z - q.z) < 1.6 && Math.abs(p.y - q.y) < 3) { if (p.id !== sieht0) q.a = 1; else if (BZ.ph > 1 && bmZwei()) q.a = 0; } if (q.a === 1) n++; }
    if (n === BZ.D.length) { for (const q of BZ.D) q.a = 3; BZ.W = []; bmAuf(m, 8.5); return true; } return false;
  },
  zu() { for (const q of BZ.D) { q.a = 2; q.t = 4; } }, f: .5
};

// ===============================================================
// Bilder: Dinge in der Arena, Strahlen, Zeichen am Boss. Läuft auf beiden Laptops
// ===============================================================
const bmHell = new THREE.MeshBasicMaterial({ vertexColors: true }), bmHauch = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }), bmGeist = new THREE.MeshBasicMaterial({ color: '#8f7bff', transparent: true, opacity: .3, depthWrite: false }), bmGlanz = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }), bmMatt = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .38, depthWrite: false, side: THREE.DoubleSide });
const bmG = {}, bmGeo = (k, f) => { if (!bmG[k]) { bmG[k] = f(); bmG[k].userData.bleibt = 1; } return bmG[k]; };
const bmM = (k, f, mat = toolMat) => { const m = new THREE.Mesh(bmGeo(k, f), mat); m.castShadow = mat === toolMat; return m; };
const bmO = [], bmVor = { s: 0, ph: 1, neu: 0 }; function bmFrei(o) { scene.remove(o.g); if (o.zw) o.zw.mat.dispose(); }
const bmRing = () => merge([[new THREE.TorusGeometry(1, .06, 6, 40).rotateX(PI / 2), '#ffd257']]), bmScheibe = () => merge([[new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), '#ffd257']]);
const bmFeuerG = () => merge([[lumpy(cone(.36, 1.1, 7), .22, 3), '#ff8a35', at(0, .5, 0)], [lumpy(cone(.24, .8, 6), .2, 7), '#ffd257', at(0, .42, .08)], ...[0, 1, 2].map(i => [cone(.15, .55, 5), '#ff6a2a', at(Math.cos(i * 2.1) * .24, .3, Math.sin(i * 2.1) * .24, .2 * Math.sin(i), 0, 0)])], true);
// Strahlen von Punkt zu Punkt, Farbe je Strahl. Flammen über Köpfen
const bmStr = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, .5, 0).rotateX(PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
function bmStrahl(i, ax, ay, az, bx, by, bz, r, c, st = .5) { const s = bmStr[i]; if (!s) return; s.visible = true; s.position.set(ax, ay, az); s.lookAt(bx, by, bz); s.scale.set(r, r, Math.hypot(bx - ax, by - ay, bz - az) || .01); s.material.color.set(c); s.material.opacity = st; }
const bmFl = []; function bmUeber(i, geo, f, mat, h, y, dt, s = 1) { while (bmFl.length <= i) { const n = new THREE.Mesh(); n.visible = false; n.frustumCulled = false; scene.add(n); bmFl.push(n); } const o = bmFl[i]; o.geometry = bmGeo(geo, f); o.material = mat; o.visible = true; o.position.set(h.x, h.y + y + Math.sin(G.t * 4) * .06, h.z); o.rotation.y += dt * 2.4; o.scale.setScalar(s); }
// Sterne, die um einen benommenen Kopf kreisen, und ein goldener Kreis am Boden: jetzt!
const bmHalo = new THREE.Group(); { const st5 = merge([...[0, 1, 2, 3, 4].map(i => [new THREE.OctahedronGeometry(.2), i % 2 ? '#fff1a8' : '#ffd166', at(Math.cos(i * 1.257), Math.sin(i * 2.5) * .12, Math.sin(i * 1.257), 0, i, .5, 1, 1.5, 1)])]); bmHalo.a = new THREE.Mesh(st5, bmHell); bmHalo.b = new THREE.Mesh(bmRing(), bmGlanz); bmHalo.add(bmHalo.a, bmHalo.b); bmHalo.visible = false; scene.add(bmHalo); }
const bmSaeule = () => merge([[lumpy(cyl(1, 1.25, 4.2, 7), .12, 5), '#4a4250', at(0, 1.9, 0)], [lumpy(cyl(.8, .95, 1.4, 6), .12, 8), '#5a5160', at(.55, .5, .5)], [lumpy(cyl(.6, .75, 2.2, 6), .1, 4), '#3f3845', at(-.7, .9, -.35)]], true);
const BILD = {
  boss1: { bau: () => [bmM('sonne', () => merge([[lumpy(cyl(.42, .62, 2.1, 7), .1, 3), '#d9a860', at(0, 1, 0)], [cyl(.75, .85, .3, 8), '#b9805a', at(0, .12, 0)], [new THREE.TorusGeometry(.52, .1, 6, 16), '#ffc84a', at(0, 2.55, 0)]], true)), bmM('sonnek', () => merge([[ico(.4, 1), '#8a6a4a', at(0, 2.55, 0)]], true)), bmM('sonnel', () => merge([[ico(.42, 1), '#fff1a8', at(0, 2.55, 0)], ...[...Array(8)].map((_, i) => [cone(.09, .34, 4), '#ffd166', at(Math.cos(i * .785) * .78, 2.55 + Math.sin(i * .785) * .78, 0, 0, 0, i * .785 - PI / 2)])]), bmHell)], zeig(q, o) { const an = q.a === 1 || q.a === 3; o.k[1].visible = !an; o.k[2].visible = an && (q.a === 3 || q.t > 3 || Math.sin(G.t * 14) > -.2); o.k[2].rotation.y = 0; o.sy = q.a === 2 ? -2.2 : 0; o.g.rotation.y = Math.atan2(me.x - q.x, me.z - q.z); o.licht = an ? '#ffd166' : 0; o.hoch = 2.6; } },
  boss2: { bau: () => [bmM('schale', () => merge([[cyl(.24, .5, 1, 7), '#8fa9c6', at(0, .5, 0)], [cyl(.85, .4, .42, 9), '#5d6a84', at(0, 1.15, 0)], [cyl(.7, .7, .08, 9), '#2f2b38', at(0, 1.36, 0)], ...[0, 1, 2, 3].map(i => [cone(.1, .4, 4), '#cfe8fa', at(Math.cos(i * 1.57) * .8, 1.3, Math.sin(i * 1.57) * .8)])], true)), bmM('feuer', bmFeuerG, bmHell)], zeig(q, o) { const f = o.k[1]; f.visible = !!q.a; f.position.y = 1.3; f.scale.set(1.2, 1.2 + Math.sin(G.t * 11 + q.x) * .18, 1.2); f.rotation.y = G.t * 2.4; o.licht = q.a ? '#ff9a4a' : 0; o.hoch = 2; } },
  boss4: { bau: i => i < 4 ? [bmM('saeule', bmSaeule), bmM('stumpf', () => merge([[lumpy(cyl(1, 1.25, .7, 7), .2, 5), '#2f2830', at(0, .25, 0)], [ico(.3, 0), '#ff7a3a', at(.2, .6, .1)], [ico(.22, 0), '#ff7a3a', at(-.4, .5, -.3)]], true))] : [bmM('schuppe', bmSchuppeG, bmHell), bmM('schring', bmRing, bmGlanz)], zeig(q, o, i) { if (i < 4) { o.k[0].visible = !!q.a; o.k[1].visible = !q.a; o.licht = 0; } else { o.g.visible = !!q.a; o.k[0].position.y = 1.1 + Math.sin(G.t * 2.5) * .15; o.k[0].rotation.y = G.t * 1.6; o.k[0].scale.setScalar(1.5); o.k[1].position.y = .15; o.k[1].scale.setScalar(1.5 + Math.sin(G.t * 5) * .15); o.licht = q.a ? '#ffd166' : 0; o.hoch = 1.2; } } },
  boss3: { klon: 1 },
  nb_glibber: { bau: () => [bmM('klump', () => merge([[ball(.7, 12, 9), '#7cc8f8', at(0, .5, 0, 0, 0, 0, 1.1, .8, 1.1)], ...eye(-.2, .7, .58, .11), ...eye(.2, .7, .58, .11)]))], zeig(q, o) { o.g.visible = !q.a; const s = Math.sin(G.t * 9 + q.x * 3) * .12; o.k[0].scale.set(1 + s, 1 - s, 1 + s); const m = G.mobs.get(BZ.id); if (m) o.g.rotation.y = Math.atan2(m.x - q.x, m.z - q.z); } },
  nb_pilz: { bau: () => [bmM('luftp', () => merge([[cap(.34, .8), '#f4fbf6', at(0, .7, 0)], [new THREE.SphereGeometry(1, 16, 9, 0, TAU, 0, PI * .5), '#e8fff4', at(0, 1.35, 0, 0, 0, 0, 1, .8, 1)], [cyl(1, .7, .12, 16), '#bfeee0', at(0, 1.32, 0)], ...[0, 1, 2, 3, 4].map(i => [ball(.14, 8, 6), '#79efe4', at(Math.cos(i * 1.257) * .6, 1.86, Math.sin(i * 1.257) * .6)])])), bmM('luft', () => merge([[new THREE.SphereGeometry(5.2, 22, 12, 0, TAU, 0, PI * .5), '#8ff5e4']]), bmHauch)], zeig(q, o) { const s = q.a === 2 ? .5 : q.a === 1 ? 1.12 + Math.sin(G.t * 10) * .05 : 1 + Math.sin(G.t * 2 + q.x) * .04; o.k[0].scale.set(2 - s > 1.4 ? .9 : 2 - s, s, 2 - s > 1.4 ? .9 : 2 - s); o.k[1].visible = q.a === 1; o.gr = lerp(o.gr || .1, q.a === 1 ? 1 : .1, .12); o.k[1].scale.setScalar(o.gr); o.licht = q.a === 2 ? 0 : '#8ff5e4'; o.hoch = 1.6; if (q.a === 1 && Math.random() < .4) burst(q.x + (Math.random() - .5) * 7, q.y + .4, q.z + (Math.random() - .5) * 7, 1, ['#dffff6', '#8ff5e4'], .6, .8, 1.6, -1); } },
  nb_mumie: { bau: () => [bmM('spiegel', () => merge([[box(.3, 2.8, .3), '#c9973f', at(-1, 1.4, 0)], [box(.3, 2.8, .3), '#c9973f', at(1, 1.4, 0)], [box(2.5, .32, .42), '#ffc84a', at(0, 2.85, 0)], [box(2.5, .3, .6), '#a8753a', at(0, .12, 0)], [new THREE.TorusGeometry(.32, .09, 6, 14), '#ffc84a', at(0, 3.3, 0)]], true)), bmM('glas0', () => merge([[box(1.75, 2.5, .1), '#d9f4ff', at(0, 1.45, 0)], [box(.18, 2.3, .13), '#ffffff', at(-.35, 1.45, 0, 0, 0, .25)]]), bmHell)], zeig(q, o) { o.k[1].visible = !!q.a; const m = G.mobs.get(BZ.id); if (m && q.a) o.g.rotation.y = turn(o.g.rotation.y, Math.atan2(m.x - q.x, m.z - q.z), .06); o.licht = q.a ? '#cfeeff' : 0; o.hoch = 1.5; } },
  nb_wolf: { bau: () => [bmM('mondst', () => merge([[lumpy(cyl(.75, 1.05, 3.2, 6), .16, 9), '#7f8aa8', at(0, 1.5, 0)], [lumpy(ico(.7, 1), .2, 3), '#5f6a88', at(.6, .3, .3)]], true)), bmM('mondz', () => merge([0, 1].flatMap(k => [[new THREE.TorusGeometry(.36, .1, 5, 14, PI * 1.25), '#e8f4ff', at(0, 2.1, k ? -.92 : .92, 0, 0, .9)]])), bmHell), bmM('mondb', () => merge([[lumpy(cyl(.8, 1.05, .6, 6), .25, 9), '#5f6a88', at(0, .2, 0)], [ico(.35, 0), '#7f8aa8', at(.9, .2, .4)], [ico(.3, 0), '#7f8aa8', at(-.7, .2, .8)]], true))], zeig(q, o) { o.k[0].visible = o.k[1].visible = !!q.a; o.k[2].visible = !q.a; o.licht = q.a ? '#bcd8ff' : 0; o.hoch = 2.1; } },
  nb_frosch: { bau: () => [bmM('kugel', () => merge([[ico(.75, 2), '#ffc62e'], [new THREE.TorusGeometry(.76, .07, 6, 26), '#fff1a8'], [new THREE.TorusGeometry(.76, .07, 6, 26), '#fff1a8', at(0, 0, 0, PI / 2)], [heartGeo(.24), '#ff8f3a', at(0, 0, .72)]], true)), bmM('schring', bmRing, bmGlanz)], zeig(q, o, i, dt) { const b = o.k[0], m = G.mobs.get(BZ.id), v = Math.hypot(q.x - (o.ox ?? q.x), q.z - (o.oz ?? q.z)); if (v > .001 && v < 3) { _v.set(q.z - o.oz, 0, -(q.x - o.ox)).normalize(); b.quaternion.premultiply(_q.setFromAxisAngle(_v, v / .75)); } o.ox = q.x; o.oz = q.z; b.position.y = .78; o.k[1].visible = !q.a; o.k[1].position.y = .12; o.k[1].scale.setScalar(1.15 + Math.sin(G.t * 4) * .08); o.zx = 0; if (q.a && m) { o.zx = 1; o.g.position.set(m.x, m.y + m.h + .5 + Math.abs(Math.sin(G.t * 5)) * 1.3, m.z); b.rotation.y += dt * 3; } o.licht = '#ffd166'; o.hoch = .8; } },
  nb_golem: { bau: () => [bmM('faust', () => merge([[lumpy(ico(1, 1), .2, 5), '#5a3a3a', at(0, .7, 0, 0, 0, 0, 1.1, 1, 1.1)], ...[-1, 0, 1].map(i => [lumpy(ico(.34, 0), .1, i + 4), '#4a2f35', at(i * .5, 1.05, .72)]), [lumpy(cyl(.5, .7, 1.5, 7), .15, 2), '#4a2f35', at(0, 1.9, -.5, -.5)]], true)), bmM('faustg', () => merge([0, 1, 2, 3, 4, 5].map(i => [box(.16, .9, .16), i % 2 ? '#ffb347' : '#ff6a2a', at(Math.cos(i * 1.047) * 1.02, .75, Math.sin(i * 1.047) * 1.02, .4 * Math.sin(i * 1.047), i, .5)]).concat([[new THREE.TorusGeometry(1.35, .14, 5, 18).rotateX(PI / 2), '#ff7a3a', at(0, .1, 0)]])), bmHell), bmM('faustk', () => merge([[ico(1.12, 1), '#a9d4e8', at(0, .7, 0, 0, 0, 0, 1.1, 1, 1.1)]], true), bmHauch)], zeig(q, o) { const k = q.a >= 3; o.k[1].visible = !k; o.k[1].scale.setScalar(1 - Math.min(2, q.a) * .13 + Math.sin(G.t * 12) * .03); o.k[2].visible = k && (q.t > 1.2 || Math.sin(G.t * 20) > 0); o.licht = k ? 0 : '#ff7a3a'; o.hoch = .9; if (k && Math.random() < .35) burst(q.x, q.y + 1.3, q.z, 1, ['#fff', '#cfd9e4'], .5, 1.2, 1.8, -1); } },
  nb_stern: { bau: () => [bmM('sternb', () => merge([[new THREE.CylinderGeometry(1.35, 1.5, .16, 5), '#3f3a68', at(0, .06, 0)]], true)), bmM('sterns', bmSternG, bmGeist), bmM('sternh', bmSternG, bmHell)], zeig(q, o) { const an = q.a === 1 || q.a === 3; o.k[1].visible = !q.a; o.k[2].visible = an; for (const j of [1, 2]) { o.k[j].position.y = an ? 1 + Math.sin(G.t * 3 + q.x) * .12 : .5; o.k[j].rotation.y = G.t * (an ? 2 : .7); } o.g.visible = q.a !== 2; o.licht = an ? '#fff1a8' : '#8f7bff'; o.hoch = an ? 1 : .5; } }
};
function bmSchuppeG() { return merge([[new THREE.SphereGeometry(.5, 6, 5, 0, TAU, 0, PI * .5), '#4ad0b0', at(0, 0, -.1, PI / 2, 0, 0, 1, .35, 1.3)], [new THREE.SphereGeometry(.36, 6, 5, 0, TAU, 0, PI * .5), '#c9fff0', at(0, .05, .02, PI / 2, 0, 0, 1, .3, 1.3)], [new THREE.SphereGeometry(.5, 6, 5, 0, TAU, 0, PI * .5), '#2f9f8f', at(0, 0, -.1, -PI / 2, 0, 0, 1, .2, 1.3)]], true); }
function bmSternG() { return merge([...[0, 1, 2, 3, 4].map(i => [cone(.3, .8, 4), i % 2 ? '#fff1a8' : '#ffd23c', at(Math.sin(i * 1.257) * .48, Math.cos(i * 1.257) * .48, 0, 0, 0, -i * 1.257, 1, 1, .5)]), [ico(.42, 0), '#fff6cf']], true); }

function bmBild(dt) {
  if (!BZ.id) return; const m = G.mobs.get(BZ.id); if (!m) return bmWeg(); const gast = !Net.isHost(), B = BILD[BZ.typ];
  if (gast) { if (BZ.t > 0) BZ.t -= dt; const k = 1 - Math.exp(-14 * dt); for (const q of BZ.D) { if (q.t > 0) q.t -= dt; if (q.zx !== undefined) { q.x = lerp(q.x, q.zx, k); q.y = lerp(q.y, q.zy, k); q.z = lerp(q.z, q.zz, k); } } }
  // Übergänge, an beiden Laptops aus dem Zustand gelesen
  if (BZ.s !== bmVor.s) { if (BZ.s === 2 && !bmVor.neu) { Klang.play('perfekt'); Klang.play('krit', dist(me, m)); G.shake = Math.max(G.shake, .35); burst(m.x, m.y + m.h * .6, m.z, 46, ['#fff', '#ffd166', '#ff8fb0'], 7, 1.8, 2, 4); if (BZ.typ.startsWith('boss')) heartsAt(m.x, m.y + m.h, m.z, 7); bmHalo.t = 0; } else if (bmVor.s === 2) Klang.play('boss', dist(me, m)); bmVor.s = BZ.s; }
  bmVor.neu = 0; for (const s of bmStr) s.visible = false; for (const s of bmFl) s.visible = false;
  while (bmO.length > BZ.D.length || bmO.length && bmO[0].typ !== BZ.typ) bmFrei(bmO.pop());
  for (let i = 0; i < BZ.D.length; i++) {
    const q = BZ.D[i]; let o = bmO[i]; if (!o) { o = bmO[i] = { g: new THREE.Group(), k: [], typ: BZ.typ, a: q.a, sy: 0, y0: -2.6 }; if (B && B.bau) { o.k = B.bau(i); o.g.add(...o.k); } else if (B && B.klon) { o.zw = makeMob(BZ.typ); o.zm = { v: 0, st: 0, flash: 0, id: m.id + i * 7 }; o.g.add(o.zw.root); o.y0 = 0; burst(q.x, q.y + 1.5, q.z, 14, ['#b7ff8a', '#7a4fb0'], 3.5, 1.4); } scene.add(o.g); }
    if (o.a !== q.a) { bmWechsel(q, o, i); o.a = q.a; } if (!o.zx) { o.y0 = lerp(o.y0, o.sy, 1 - Math.exp(-5 * dt)); o.g.position.set(q.x, q.y + o.y0, q.z); } if (B && B.zeig) B.zeig(q, o, i, dt);
  }
  if (bmHalo.visible = BZ.s === 2) { bmHalo.t = (bmHalo.t || 0) + dt; const k = Math.min(1, bmHalo.t * 4), hy = m.y + (m.type === 'boss4' ? 2.6 : m.h * (BZ.typ === 'boss1' || BZ.typ === 'nb_glibber' ? .6 : .92)) + .5; bmHalo.position.set(m.x, 0, m.z); bmHalo.a.position.y = hy; bmHalo.a.rotation.y = G.t * 3; bmHalo.a.scale.setScalar(k * (.7 + m.r * .35)); bmHalo.b.position.y = m.y + .15; bmHalo.b.scale.setScalar(k * (m.r + 1.1 + Math.sin(G.t * 7) * .12) * (BZ.t < 1.6 && Math.sin(G.t * 22) > 0 ? .8 : 1)); }
  if (BMX[BZ.typ]) BMX[BZ.typ](m, dt); bmHaltung(m, dt);
}
function bmWechsel(q, o, i) { const d = dist(me, q), f = (n, c, y = 1.4) => burst(q.x, q.y + y, q.z, n, c, 4.5, 1.3, 2); switch (BZ.typ) { case 'boss1': if (q.a === 1) { Klang.play('stern', d); Klang.note('laute', [64, 68, 71][i % 3], 0, .8, .6); f(18, ['#fff1a8', '#ffd166'], 2.6); } else if (!q.a && o.a === 1) { Klang.play('zisch', d); f(14, ['#6b5d52', '#d9a860'], 2.4); } break; case 'boss2': Klang.play(q.a ? 'zisch' : 'wusch', d); f(12, q.a ? ['#ffb347', '#ffd166'] : ['#cfd9e4', '#fff'], 1.8); break; case 'boss3': if (q.a) { Klang.play('puff', d); f(30, ['#b7ff8a', '#7a4fb0', '#33264f']); o.g.visible = false; } break; case 'boss4': if (i < 4) { if (!q.a) { Klang.play('bumm', d); f(26, ['#ff7a3a', '#4a4250', '#2f2830']); } else o.y0 = -3; } else if (!q.a) { Klang.play('perfekt', d); f(20, ['#c9fff0', '#4ad0b0', '#fff']); } else Klang.play('stern', d); break; case 'nb_glibber': Klang.play(q.a === 1 ? 'puff' : 'plopp', d); f(16, ['#7cc8f8', '#fff'], .6); break; case 'nb_pilz': if (q.a === 1) { Klang.play('wusch', d); f(30, ['#fff', '#8ff5e4']); } break; case 'nb_mumie': case 'nb_wolf': if (!q.a) { Klang.play('stein', d); Klang.play('krug', d); f(30, BZ.typ === 'nb_wolf' ? ['#7f8aa8', '#e8f4ff'] : ['#d9f4ff', '#fff', '#ffc84a']); } break; case 'nb_golem': if (q.a >= 3) { Klang.play('zisch', d); f(20, ['#fff', '#cfd9e4']); } break; case 'nb_stern': if (q.a === 1) { Klang.play('stern', d); Klang.note('laute', 67 + [0, 4, 7, 12, 16][i % 5], 0, .8, .6); f(14, ['#fff1a8', '#c9a8ff'], 1); } break; } }
// Was zur Mechanik gehört, aber an Boss oder Spielern hängt
const BMX = {
  boss0(m, dt) { if (BZ.z !== 1) return; BZ.W.forEach((w, i) => { const h = bmFigur(w.id); if (!h) return; const a = clamp(w.a || 0, 0, 1); w.g = lerp(w.g ?? 0, a, Math.min(1, dt * 12)); bmUeber(i * 3, 'schring', bmRing, bmGlanz, h, .15, 0, 2.1); bmUeber(i * 3 + 1, 'scheibe', bmScheibe, bmMatt, h, .12, 0, .05 + 2 * w.g); if (a > .15) bmUeber(i * 3 + 2, 'bmherz', () => merge([[heartGeo(.32), '#ff5d78']]), bmHell, h, 2.3, dt, .3 + w.g); const n = Math.floor(a * 4); if (n > (w.n || 0)) Klang.note('laute', [60, 64, 67, 72][n - 1], 0, .7, .7); w.n = n; bmStrahl(i, h.x, h.y, h.z, h.x, h.y + .5 + a * 2.6, h.z, 2, '#ffd257', .14 + a * .14); }); },
  boss1(m) { if (BZ.s === 2) BZ.D.forEach((q, i) => q.a === 3 && bmStrahl(i, q.x, q.y + 2.55, q.z, m.x, m.y + .8, m.z, .16 + Math.sin(G.t * 9 + i) * .04, '#ffd166', .75)); else for (let i = 0; i < BZ.D.length; i++) { const q = BZ.D[i]; if (q.a === 1) bmStrahl(i, q.x, q.y + 2.55, q.z, q.x, q.y + 9, q.z, .1 * Math.min(1, q.t / 4) + .03, '#ffd166', .6); } },
  boss2(m, dt) { BZ.W.forEach((w, i) => { const h = bmFigur(w.id); if (h) { bmUeber(i, 'feuer', bmFeuerG, bmHell, h, 1.95, dt, .35 + .35 * Math.min(1, w.t / 5) - .1); if (Math.random() < .3) burst(h.x, h.y + 2.3, h.z, 1, ['#ffb347', '#ffd166'], .8, .7, 1.6, -1); } }); if (BZ.s !== 2) for (let i = 0; i < BZ.p; i++) { const a = G.t * .5 + i / Math.max(1, BZ.p) * TAU; bmUeber(4 + i, 'eisw', () => merge([[lumpy(new THREE.OctahedronGeometry(.9), .1, 4), '#bfeaff', at(0, 0, 0, 0, 0, 0, .7, 2.2, .35)]], true), bmEis, { x: m.x + Math.cos(a) * 1.75, y: m.y, z: m.z + Math.sin(a) * 1.75 }, 1.9, 0); bmFl[4 + i].rotation.y = PI / 2 - a; } else if (Math.random() < .5) burst(m.x + (Math.random() - .5) * .5, m.y + 2.6, m.z + (Math.random() - .5) * .5, 1, ['#8fd4ff', '#d8f2ff'], 1.4, 1, .6, 7); if (BZ.z === 1 && Math.random() < .9) { const A = bmA(m), a = Math.random() * TAU, r = Math.random() * 15; burst(A.x + Math.cos(a) * r, m.y + 3, A.z + Math.sin(a) * r, 3, ['#fff', '#dfeaf5'], 6, .9, -1, 4); } },
  boss3(m, dt) { if (BZ.z !== 1) return; const P = Net.others().some(p => p.presence.sp && !p.presence.d), ich = P ? Net.isHost() ? 0 : 1 : (G.t / 2.4 | 0) % 2; bmO.forEach((o, i) => { const q = BZ.D[i], c = o.zw; if (!q || !c) return; o.g.visible = !q.a && i !== BZ.p; const g = q.w === ich; if (o.gst !== g) { o.gst = g; c.mat.transparent = g; c.mat.opacity = g ? .3 : 1; c.mat.emissive.set(g ? '#5a48c0' : '#000'); c.em = c.mat.emissive.clone(); c.haut.castShadow = !g; } o.zm.st = m.st; animMob(c, o.zm, dt, G.t); c.root.position.y = m.y - BZ.D[BZ.p].y; c.root.rotation.y = Math.atan2(me.x - q.x, me.z - q.z); }); },
  boss4(m, dt) { const w = BZ.W[0], h = w && bmFigur(w.id); if (h) { bmUeber(0, 'schuppe', bmSchuppeG, bmHell, h, 2.3, dt, 1); bmUeber(1, 'schildk', () => merge([[new THREE.SphereGeometry(2.4, 20, 10, 0, TAU, 0, PI * .5), '#8ff5dc']]), bmHauch, h, -.1, 0); } if (BZ.z === 2 && Math.random() < .8) { const a = m.yaw; burst(m.x + Math.sin(a) * 2.6, m.y + 2.6, m.z + Math.cos(a) * 2.6, 2, ['#ffd166', '#ff7a3a'], 1.5, 1.6 - BZ.t * .4, 0, -1); } if (BMX.vz === 2 && BZ.z !== 2) for (let i = 0; i < 70; i++) { const a = m.yaw + (Math.random() - .5) * 1.2, r = Math.random() * 18; burst(m.x + Math.sin(a) * r, m.y + 1 - (BZ.s === 2 ? 0 : 3) + Math.random() * 2, m.z + Math.cos(a) * r, 1, ['#ff8a3a', '#ffd166', '#ff5d2a'], 3, 2.6, 2, -2); } BMX.vz = BZ.z; },
  nb_pilz(m) { if (BZ.s !== 2 && Math.random() < .55) burst(m.x + (Math.random() - .5) * 3.4, m.y + Math.random() * 3, m.z + (Math.random() - .5) * 3.4, 1, ['#e06aa0', '#ffb3c4', '#a04a80'], .5, 1.3, .3, -.3); },
  nb_mumie(m) { const h = BZ.z === 1 && BZ.W[0] && bmFigur(BZ.W[0].id); if (!h) return; const k = clamp(1 - BZ.t / 3.6, 0, 1), q = BZ.D.find(q => q.a && bmDazw(m.x, m.z, h.x, h.z, q, 1.3)), y = m.y + m.h * .82; if (q) { bmStrahl(0, m.x, y, m.z, q.x, q.y + 1.5, q.z, .05 + k * .16, '#ffc84a', .8); bmStrahl(1, q.x, q.y + 1.5, q.z, m.x, y - .5, m.z, .03 + k * .22, '#e8fbff', .6); } else bmStrahl(0, m.x, y, m.z, h.x, h.y + 1, h.z, .05 + k * .16, '#ffc84a', .8); bmUeber(0, 'schring', bmRing, bmGlanz, h, .14, 0, .9 + (1 - k)); },
  nb_stern(m) { const h = BZ.z === 1 && BZ.s !== 2 && BZ.W[0] && bmFigur(BZ.W[0].id); if (h) { bmStrahl(0, h.x, h.y + .1, h.z, m.x, m.y + 2.2, m.z, .5, '#a58bff', .22); bmStrahl(1, h.x, h.y + .1, h.z, m.x, m.y + 2.2, m.z, .12, '#e8d9ff', .4); bmUeber(0, 'schring', bmRing, bmGlanz, h, .14, 0, 1.6); } let j = 2, v = null; for (const q of BZ.D) if (q.a === 1 || q.a === 3) { if (v && j < 6) bmStrahl(j++, v.x, v.y + 1, v.z, q.x, q.y + 1, q.z, .06, '#fff1a8', .7); v = q; } }
};
const bmEis = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .72, emissive: '#2a5a80' });
// Haltung des Bosses: steigt auf, taumelt, schrumpft, wird Gold, verschwindet im Dunkel
const bmFarbe = { boss0: '#3a2a08', boss2: '#123a5a', nb_mumie: '#a87810' }; function bmHaltung(m, dt) {
  const R0 = m.o.root, b = m.o.b, auf = BZ.s === 2; m.hal = lerp(m.hal || 0, auf ? 1 : 0, 1 - Math.exp(-7 * dt)); const k = m.hal;
  if (m.st === 8) { const e = Math.min(1, m.o.alt / 1.5); R0.position.y -= m.h * 1.05 * (1 - e * e * (3 - 2 * e)); if (Math.random() < .7) { const a = Math.random() * TAU; burst(m.x + Math.cos(a) * m.r, m.y + .2, m.z + Math.sin(a) * m.r, 2, [VAR[m.type] ? VAR[m.type][3] : ['#8f8ca0', '#e8c078', '#dff2ff', '#8fd03a', '#ff7a3a'][+m.type[4]], '#fff'], 3, 1.5, 3); } }
  if (k > .01) { const sw = Math.sin(G.t * 4) * .05 * k; if (m.type === 'nb_mumie') sw; else if (m.type === 'boss0') { R0.rotation.x = .28 * k; R0.position.y -= .75 * k; } else if (m.type === 'boss1') { R0.scale.multiplyScalar(1 - .55 * k); } else if (m.type === 'nb_glibber') R0.scale.multiplyScalar(1 - .4 * k); else if (m.type === 'boss4') { R0.rotation.z = .3 * k; R0.position.y -= .25 * k; } else R0.rotation.x = .16 * k + sw; R0.rotation.z += m.type === 'nb_mumie' ? 0 : sw * 1.5; }
  else if (R0.rotation.x || R0.rotation.z) R0.rotation.x = R0.rotation.z = 0;
  if (m.type === 'nb_wolf') { const weg = BZ.z === 1; m.dun = lerp(m.dun ?? 1, weg ? .16 : 1, 1 - Math.exp(-6 * dt)); m.o.mat.transparent = m.dun < .97; m.o.mat.opacity = m.dun; }
  if (m.type === 'nb_mumie') { const g = auf ? 1 : 0; if (m.gold !== g) { m.gold = g; m.o.em0 = m.o.em0 || (m.o.em || m.o.mat.emissive).clone(); m.o.em = g ? C(bmFarbe.nb_mumie).clone() : m.o.em0.clone(); m.o.mat.emissive.copy(m.o.em); m.o.fl = false; } }
  if (BZ.ph > 1 && !auf && Math.random() < .25) { const a = Math.random() * TAU; burst(m.x + Math.cos(a) * m.r, m.y + .3, m.z + Math.sin(a) * m.r, 1, ['#ff5d58', '#ffd166'], .6, 1, 2.6, -1); }
}
// Leuchtpunkte, eingehängt in stepLights
function bmLicht() { if (!BZ.id) return; for (let i = 0; i < bmO.length; i++) { const o = bmO[i], q = BZ.D[i]; if (o.licht && q && o.g.visible) leuchte(o.zx ? o.g.position.x : q.x, (o.zx ? o.g.position.y : q.y) + (o.hoch || 1), o.zx ? o.g.position.z : q.z, o.licht, 3.4, .32); } }

// ---- Eigene Angriffe und Kraft je Boss, passend zur Mechanik
const BOSSWERTE = {
  boss0: { hp: 11200, pat: ['slam', 'throw', 'leap'], pat2: ['ring'] }, boss1: { hp: 5400, pat: ['charge', 'fan', 'burrow'], pat2: ['rain'] }, boss2: { hp: 4200, pat: ['slam', 'fan', 'rain'], pat2: ['nova'] },
  boss3: { hp: 4100, dmg: 18, pat: ['tele', 'fan', 'pool'], pat2: ['rain'] }, boss4: { hp: 3000, dmg: 23, pat: ['breath', 'leap', 'slam'], pat2: ['fan', 'charge'] },
  nb_glibber: { hp: 6800, pat: ['leap', 'slam'], pat2: ['nova'] }, nb_pilz: { hp: 7400, dmg: 20, pat: ['pool', 'fan', 'slam'], pat2: ['summon'] }, nb_mumie: { hp: 4300, pat: ['throw', 'fan', 'tele'], pat2: ['summon'] }, nb_wolf: { hp: 3100, pat: ['leap', 'slam'], pat2: ['nova'] },
  nb_frosch: { hp: 3700, dmg: 21, pat: ['leap', 'fan'], pat2: ['pool', 'rain'] }, nb_golem: { hp: 4000, dmg: 25, pat: ['slam', 'throw', 'breath'], pat2: ['rain'] }, nb_stern: { pat: ['nova', 'fan', 'rain'], pat2: ['ring'] }
}; for (const k in BOSSWERTE) Object.assign(MOB[k], BOSSWERTE[k]);

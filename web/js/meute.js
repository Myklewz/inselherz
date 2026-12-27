'use strict';
// ===============================================================
// Meute: wie sich die normalen Monster verhalten. Jede Familie hat eine eigene
// Bewegung, an der man sie erkennt, und eine Antwort, die dagegen hilft.
// Zustände (m.st, geht übers Netz): 0 frei, 2 holt aus, 3 schlägt zu, 6 vergraben,
// 9 getarnt, 10 Knochenhaufen. m.zs: 1 Deckung oben, 2 Anführer, 4 leuchtet (heilt, ruft)
// ===============================================================
const ZS = { deckung: 1, chef: 2, licht: 4 };
// [Verhalten, Besonderheiten]. trupp = Rudelgröße, auf = steht einmal wieder auf
const WESEN = {
  moorkr: { ai: 'schild' }, skelr: { ai: 'schild' }, moorsch: { ai: 'heiler' }, frostf: { ai: 'heiler', eis: 1 },
  irrrot: { salve: 3 }, eisgeist: { stern: 6 }, sandgeist: { ai: 'wirbel' }, moorg: { ai: 'moerser', el: 'gift' }, glutgeist: { ai: 'spur' }, sternl: { ai: 'blink' },
  stachelk: { splitter: 1 }, magma: { spur: 1 }, magmab: { rollen: 3 },
  skorpion: { lauer: 1, ai: 'nah' }, skorps: { lauer: 1 }, g_sand: { lauer: 1 }, eisk: { ai: 'huscher' }, kaktor: { ai: 'kaktus' },
  mumie: { auf: 1 }, skelett: { auf: 1 }, mumiek: { ring: 1 }, yeti: { wurf: 1 }, yetia: { wurf: 1, ring: 1 }, golemo: { spiegel: 1 }, golem: { glut: 1 },
  flocke: { ai: 'moerser', el: 'frost' }, sandh: { ai: 'moerser', n: 3 }, skelb: { ai: 'scharf' },
  wolf: { ai: 'rudel', trupp: 3 }, wolfd: { ai: 'rudel' }, kraehe: { trupp: 4, scheu: 1 }, geier: { trupp: 2 }, schlammi: { scheu: 1 },
  frosch: { ai: 'springer' }, froschg: { ai: 'springer', n: 2 }, drachb: { ai: 'atem' }, g_rosa: { ai: 'huscher' }, g_gruen: { ai: 'huepfer' }, g_blau: { ai: 'huepfer' }, g_gift: { ai: 'huepfer', pfuetze: 1 },
  nachtm: { doppelt: 1 }
};
for (const k in WESEN) Object.assign(MOB[k], WESEN[k]);

// ---- Rudel: einer führt an. Fällt er, verlieren die anderen den Mut
function trupp(typ, x, y, z, e, platz = 9) {
  const m = newMob(typ, x, y, z, 0, e), d = MOB[typ], n = d.trupp ? Math.min(d.trupp - 1, platz - 1) : 0; if (n < 1) return 1; let da = 1; m.zs |= ZS.chef; m.max = m.hp = Math.round(m.max * 1.4);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, X = clamp(x + Math.cos(a) * 2.6, 4, 252), Z = clamp(z + Math.sin(a) * 2.6, 4, 252), Y = surfaceY(X, Z); if (Y < SEA + .4 || Math.abs(Y - y) > 4) continue; newMob(typ, X, Y + .1, Z).fuehrer = m.id; da++; } return da;
}
function meuteOhne(m) { if (!(m.zs & ZS.chef) || MOB[m.type].boss) return; for (const q of G.mobs.values()) if (q.fuehrer === m.id) { q.fuehrer = 0; q.flucht = 5 + Math.random() * 2; q.st = 0; warnWeg(q.id); } }
// Ein Rudel greift nacheinander an, nicht alle zugleich
let rudelT = 0; function meuteTakt(dt) { rudelT -= dt; }

// ---- Deckung: wie viel von einem Treffer durchkommt (rechnet der, der schlägt)
const winkel = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return Math.abs(d); };
function wehr(m, ax, az, s) {
  const d = MOB[m.type]; if (d.boss) return bossWehr(m, d, ax, az, s); if (m.st === 9) return 1.5; if (d.spiegel && s.fern) return .1;
  if (m.zs & ZS.deckung && winkel(Math.atan2(ax - m.x, az - m.z), m.yaw) < 1.25) return s.w > 1 ? .6 : .12; return 1;
}
// ---- Kräftige Treffer bringen aus dem Tritt, aber nicht endlos hintereinander
function wesenHit(m, d, s) {
  if (m.st === 9) { m.st = 0; m.cd = .7; } if (d.ai === 'schild' && s.w > 1) { m.zs &= ~ZS.deckung; m.offen = 2.6; }
  const zaeh = m.e || d.ai === 'tank' || d.ai === 'schild'; if (m.fest > 0 || !(s.w > (zaeh ? 1 : 0) || !zaeh && s.d > m.max * .22)) return; m.tau = zaeh ? .3 : .36; m.fest = 2.4; if (m.st === 2 || m.st === 3 && d.ai === 'nah') { m.st = 0; m.cd = Math.max(m.cd, .7); absagen(m); }
}
// ---- Klapperer und Mumien setzen sich einmal wieder zusammen, wenn man sie lässt
function stehtAuf(m, d) { if (!d.auf || m.tot || m.e || G.isl === 5 && G.floor < 3) return false; m.tot = 1; m.st = 10; m.tm = 3.4; m.hp = m.max * .12; m.v = 0; absagen(m); burst(m.x, m.y + .7, m.z, 16, ['#f3ead2', '#cbbb94', '#fff'], 3.4, 1.1, 2); Klang.play('holz', dist(me, m)); return true; }

// ---- Hinlegen von Flächen
const _boden = (x, z, y) => { const g = terrainBelow(x, z, y + 3, 9); return g > 0 ? g : y; };
function flaecheVon(m, d, o) { o.el = o.el || d.el; o.von = m.id; if (o.x === undefined) { o.x = m.x; o.z = m.z; } o.y = o.y ?? _boden(o.x, o.z, m.y); return warn(o); }
function nahTreffer(m, d, f, weit, kb) { if (zH < m.r + weit && Math.abs(zuT.y - m.y) < 1.7) hurtP(m, zuT, d.dmg * f, zX / zH * kb, zZ / zH * kb, d.el); }
function kreisen(m, d, abst, tempo) { m.dreh0 = m.dreh0 || (m.id & 1 ? 1 : -1); if (m.blocked) m.dreh0 *= -1; geh(m, zF + m.dreh0 * (PI / 2 + (abst - zH) * .28), tempo); m.yaw = turn(m.yaw, zF, zS * 9); }

// ===============================================================
// Verhalten pro Bild. wut = Faktor für wütende Anführer
// ===============================================================
function wesen(m, d, dt, wut) {
  if (m.tau > 0) { m.tau -= dt; return; }
  if (m.st === 10) { if (m.tm < .5) m.kx = Math.sin(G.t * 60) * .6; if (m.tm <= 0) { m.st = 0; m.hp = Math.max(1, Math.round(m.max * .5)); m.cd = .8; burst(m.x, m.y + .8, m.z, 12, ['#7dffb0', '#f3ead2'], 2.5, 1); Klang.play('plopp', dist(me, m)); } return; }
  if (m.herr && m.rk && blobHeim(m, d, dt)) return;
  if (m.flucht > 0 && zuT) { m.st = 0; geh(m, zF + PI + Math.sin(G.t * 2 + m.id) * .4, d.sp * 1.5); return; }
  if (!zuT || zL > (m.wut > 0 ? 34 : m.camp !== undefined ? 15 : m.raum !== undefined ? 17 : 23)) return ruhe(m, d, dt);
  if (d.lauer && !m.wach) { if (!m.st) { m.st = 9; m.cd = 0; } if (m.st === 9) { if (zL > 5.5 && !(m.wut > 0)) return; m.wach = 1; m.st = 2; m.tm = .45; m.vy = 5; m.ground = false; burst(m.x, m.y + .3, m.z, 22, ['#d9a860', '#e8c078'], 4, 1.4, 3); Klang.play('erde', dist(me, m)); return; } }
  (WEG[d.ai] || WEG.nah)(m, d, dt, wut);
}
function ruhe(m, d, dt) {
  if (m.st !== 9) m.st = 0; if (d.ai === 'schild') m.zs &= ~ZS.deckung; if (d.lauer && m.wach && !(m.wut > 0)) m.wach = 0; if (m.st === 9) return;
  if (m.fuehrer) { const c = G.mobs.get(m.fuehrer); if (c && dist2(c, m) > 4) return geh(m, Math.atan2(c.x - m.x, c.z - m.z), d.sp * .9); }
  if (m.hx !== undefined && Math.hypot(m.hx - m.x, m.hz - m.z) > 7) geh(m, Math.atan2(m.hx - m.x, m.hz - m.z), d.sp); else { if (m.tm <= 0) { m.tm = 2 + Math.random() * 3; m.wa = Math.random() * TAU; m.walk = Math.random() < .6; } if (m.walk && d.ai !== 'kaktus') geh(m, m.wa, d.sp * .4); }
  if (m.hp < m.max && !(m.wut > 0)) m.hp = Math.min(m.max, m.hp + m.max * .05 * dt);
}
const WEG = {
  // Einfach drauf
  nah(m, d, dt, wut) { if (m.st === 2 && m.tm > 0) return; if (m.st === 2) m.st = 0; if (m.st === 3) { m.yaw = turn(m.yaw, zF, dt * 6); if (m.tm <= 0) { m.st = 0; m.cd = .9; nahTreffer(m, d, wut, 1.35, 6); } } else if (zH < m.r + .95 && m.cd <= 0) { m.st = 3; m.tm = .42; } else if (zH > m.r + .7) geh(m, zF, d.sp * (zL > 10 ? .8 : 1.1)); },
  // Schwer: hebt lange, schlägt auf den Boden. ring: mit Welle zum Drüberspringen. wurf: wirft, wenn man weit weg bleibt
  tank(m, d, dt, wut) {
    if (d.glut && !m.heiss && m.hp < m.max * .5) { m.heiss = 1; m.zs |= ZS.licht; burst(m.x, m.y + 1.2, m.z, 24, ['#ff7a3a', '#ffd166'], 4, 1.5); }
    if (m.st === 2) { if (m.tm <= 0) { m.st = 3; m.tm = .35; } return; } if (m.st === 4) { m.yaw = turn(m.yaw, zF, dt * 5); if (m.tm <= 0) { m.st = 3; m.tm = .3; } return; } if (m.st === 3) { if (m.tm <= 0) { m.st = 0; m.cd = m.heiss ? .9 : 1.6; } return; }
    if (zH < m.r + 1.5 && m.cd <= 0) { m.st = 2; m.tm = .8; flaecheVon(m, d, { s: 'kreis', x: m.x + zX / zH * 1.4, z: m.z + zZ / zH * 1.4, r: 2.1 + m.r, t: .8, d: d.dmg * wut, kb: 9, boden: 1 }); if (d.ring) flaecheVon(m, d, { s: 'ring', r: 5.4 + m.r, t: 1.35, d: d.dmg * wut * .7, boden: 1 }); }
    else if (d.wurf && zL > 6 && zL < 16 && m.cd <= 0) { m.st = 4; m.tm = .8; m.cd = 2.6; flaecheVon(m, d, { s: 'kreis', x: zuT.x, z: zuT.z, y: _boden(zuT.x, zuT.z, zuT.y), r: 1.7, t: 1.25, d: d.dmg * wut * .8, fels: 'fels', el: 'frost' }); }
    else if (zH > m.r + 1) geh(m, zF, d.sp * (m.heiss ? 1.7 : 1.15));
  },
  // Schildträger: von vorn klirrt es nur. Umrunden, oder warten, bis er selbst zuschlägt. Wuchtiges bricht die Deckung
  schild(m, d, dt, wut) {
    if (m.offen > 0) m.offen -= dt; if (m.st === 2) { m.zs &= ~ZS.deckung; if (m.tm <= 0) { m.st = 3; m.tm = .5; m.offen = Math.max(m.offen || 0, 1.3); } return; } if (m.st === 3) { if (m.tm <= 0) { m.st = 0; m.cd = 1.9; } return; }
    if (m.offen > 0) { m.yaw = turn(m.yaw, zF, dt * 2); return; } m.zs |= ZS.deckung;
    if (zH < m.r + 1.7 && m.cd <= 0) { m.st = 2; m.tm = .7; flaecheVon(m, d, { s: 'kegel', a: zF, w: .6, r: 3 + m.r, t: .7, d: d.dmg * wut, kb: 9 }); m.yaw = zF; return; }
    if (zH > m.r + 1.1) { gx = Math.sin(zF) * d.sp * zK * .9; gz = Math.cos(zF) * d.sp * zK * .9; } m.yaw = turn(m.yaw, zF, dt * 1.9);
  },
  sprung(m, d, dt, wut) { satz(m, d, dt, wut, 7.5, 1.35, 6.5); },
  // Wölfe umkreisen, immer nur einer springt
  rudel(m, d, dt, wut) { if (m.st) return satz(m, d, dt, wut, 9, 1.35, 6); if (zH > 9) return geh(m, zF, d.sp * 1.1); if (m.cd <= 0 && rudelT <= 0) { rudelT = .75; m.st = 2; m.tm = .45; return; } kreisen(m, d, 5.2, d.sp); },
  // Glibber hüpfen immer, auch beim Laufen
  huepfer(m, d, dt, wut) {
    if (m.st === 3) { gx = Math.sin(m.wa) * m.js; gz = Math.cos(m.wa) * m.js; if (!m.did && zH < m.r + .8 && Math.abs(zuT.y - m.y) < 1.5) { m.did = 1; hurtP(m, zuT, d.dmg * wut, zX / zH * 6, zZ / zH * 6, d.el); } if (m.ground && m.tm <= 0) { m.st = 0; m.cd = .5 + Math.random() * .5; if (d.pfuetze && zL < 9) flaecheVon(m, d, { s: 'kreis', r: 1.5, t: .35, d: d.dmg * .6, dauer: 3, el: 'gift', fx: 'zisch', boden: 1 }); } }
    else { m.yaw = turn(m.yaw, zF, dt * 8); if (m.cd <= 0) { m.st = 3; m.tm = .3; m.did = 0; m.wa = zF + (Math.random() - .5) * .5; m.js = clamp(zH * 1.5, 2.4, 6.5); m.vy = 6; m.ground = false; } }
  },
  // Frösche springen über einen hinweg und landen im Rücken
  springer(m, d, dt, wut) {
    if (m.st === 2) { m.yaw = turn(m.yaw, zF, dt * 9); if (m.tm <= 0) { const w = clamp(zH + 2.6, 3, 11); m.st = 3; m.tm = .95; m.wa = zF; m.js = w / .95; m.vy = 9; m.ground = false; flaecheVon(m, d, { s: 'kreis', x: m.x + Math.sin(zF) * w, z: m.z + Math.cos(zF) * w, r: 1.7, t: .95, d: d.dmg * wut, boden: 1, kb: 7 }); } }
    else if (m.st === 3) { gx = Math.sin(m.wa) * m.js; gz = Math.cos(m.wa) * m.js; if (m.tm <= 0 && m.ground) { m.n = (m.n || 0) + 1; if (d.n > 1 && m.n % 2) { m.st = 2; m.tm = .3; } else { m.st = 0; m.cd = 1.5 + Math.random(); } } }
    else if (zL < 9.5 && m.cd <= 0) { m.st = 2; m.tm = .5; } else if (zH > 4) geh(m, zF, d.sp); else geh(m, zF + PI, d.sp * .7);
  },
  // Schnell ran, zuschlagen, wieder weg, im Zickzack
  huscher(m, d, dt, wut) { if (m.st === 3) { m.yaw = turn(m.yaw, zF, dt * 9); if (m.tm <= 0) { m.st = 0; m.cd = 1.3; m.weg0 = .9; nahTreffer(m, d, wut, 1.25, 5); } return; } if (m.weg0 > 0) { m.weg0 -= dt; return geh(m, zF + PI + (m.id & 1 ? .6 : -.6), d.sp * 1.5); } if (zH < m.r + .95 && m.cd <= 0) { m.st = 3; m.tm = .3; } else if (m.cd > .3 && zH < 4) kreisen(m, d, 4, d.sp); else geh(m, zF + Math.sin(G.t * 6 + m.id) * .8, d.sp * 1.2); },
  flieg(m, d, dt) { schweben(m, d, 9, 5); if (m.st === 3) { if (m.tm <= 0) { if (d.salve && (m.n = (m.n || 0) + 1) < d.salve) { m.tm = .16; schuss(m, d, 1, 11); return; } m.n = 0; m.st = 0; m.cd = 2.2 + Math.random(); schuss(m, d, m.e ? 3 : 1); if (d.stern) rundum(m, d, d.stern, 6, d.shot, Math.random(), .7); } } else if (m.cd <= 0 && zL < 16) { m.st = 3; m.tm = .5; } },
  // Heilt Verletzte und hält Abstand: zuerst den erwischen
  heiler(m, d, dt) {
    if (m.st === 4) { const q = G.mobs.get(m.pat); if (!q || q.hp <= 0) { m.st = 0; m.zs &= ~ZS.licht; return; } m.yaw = turn(m.yaw, Math.atan2(q.x - m.x, q.z - m.z), dt * 7); if (m.tm <= 0) { m.st = 0; m.zs &= ~ZS.licht; m.cd = 3.4; q.hp = Math.min(q.max, q.hp + q.max * .34); heilStrahl(m, q); Net.send({ k: 'heilst', a: m.id, b: q.id }); } return; }
    if (m.cd <= 0 && m.st === 0) { let b = null, f = .8; for (const q of G.mobs.values()) if (q !== m && q.st !== 10 && !MOB[q.type].ding && MOB[q.type].foe && !MOB[q.type].boss && q.hp / q.max < f && dist2(q, m) < 13) { f = q.hp / q.max; b = q; } if (b) { m.pat = b.id; m.st = 4; m.tm = 1.1; m.zs |= ZS.licht; return; } }
    if (d.fly) schweben(m, d, 10, 7); else if (zL < 6.5) geh(m, zF + PI, d.sp * 1.35); else if (zL > 11) geh(m, zF, d.sp); else m.yaw = turn(m.yaw, zF, dt * 5);
    if (m.st === 2) { if (m.tm <= 0) { m.st = 0; m.cd = 2.2; schuss(m, d, 1, 9); } } else if (m.cd <= 0 && zL < 14) { m.st = 2; m.tm = .6; }
  },
  // Sandgeist: ein Wirbel, der einen einsaugt. Rausrennen oder draufhauen
  wirbel(m, d, dt, wut) { if (m.st === 3) { geh(m, zF, d.sp * .75); m.yaw += dt * 20; if (zH < 5.5) zieh(m, zuT, 3.4 * (1 - zH / 7), dt); m.at = (m.at || 0) - dt; if (m.at <= 0 && zH < m.r + 1.1) { m.at = .7; hurtP(m, zuT, d.dmg * wut * .7, 0, 0, d.el); } if (m.tm <= 0) { m.st = 0; m.cd = 2.8; } } else if (m.st === 2) { if (m.tm <= 0) { m.st = 3; m.tm = 3; } } else { schweben(m, d, 7, 4); if (m.cd <= 0 && zL < 8) { m.st = 2; m.tm = .7; } } },
  // Wirft im hohen Bogen dorthin, wo man hinläuft
  moerser(m, d, dt, wut) {
    if (d.fly) schweben(m, d, 10, 6); else if (m.st === 0) { if (zL > 12) geh(m, zF, d.sp); else if (zL < 5.5) geh(m, zF + PI, d.sp * 1.3); else m.yaw = turn(m.yaw, zF, dt * 4); }
    if (m.st === 2) { m.yaw = turn(m.yaw, zF, dt * 7); if (m.tm <= 0) { m.st = 3; m.tm = .3; const n = m.e ? 4 : d.n || 1, v = zuT.me ? me : null; for (let i = 0; i < n; i++) { const w = i ? 3.2 : 0, a = i * 2.1 + m.id, x = zuT.x + (v ? v.vx * .7 : 0) + Math.cos(a) * w, z = zuT.z + (v ? v.vz * .7 : 0) + Math.sin(a) * w; flaecheVon(m, d, { s: 'kreis', x, z, y: _boden(x, z, zuT.y), r: 1.7, t: 1 + i * .2, d: d.dmg * wut, fels: d.shot || 'fels', dauer: d.el === 'gift' ? 2.5 : 0 }); } } }
    else if (m.st === 3) { if (m.tm <= 0) { m.st = 0; m.cd = 2.4 + Math.random(); } } else if (zL < 15 && m.cd <= 0) { m.st = 2; m.tm = .5; }
  },
  schuetze(m, d, dt) { if (m.st === 2) { m.yaw = turn(m.yaw, zF, dt * 7); if (m.tm <= 0) { m.st = 3; m.tm = .3; schuss(m, d, m.e ? 5 : 3, 11, .2); } } else if (m.st === 3) { if (m.tm <= 0) { m.st = 0; m.cd = 2.1 + Math.random(); } } else if (zL < 14 && m.cd <= 0) { m.st = 2; m.tm = .55; } else if (zL > 10) geh(m, zF, d.sp); else if (zL < 5) geh(m, zF + PI, d.sp * 1.2); else m.yaw = turn(m.yaw, zF, dt * 4); },
  // Knochenschütze: zielt lange mit einer sichtbaren Linie, trifft hart
  scharf(m, d, dt, wut) { if (m.st === 2) { if (m.tm <= 0) { m.st = 3; m.tm = .4; shoot('dorn', m.x + Math.sin(m.wa) * m.r, m.y + 1.1, m.z + Math.cos(m.wa) * m.r, Math.sin(m.wa) * 30, .6, Math.cos(m.wa) * 30, 'mob', 0); } } else if (m.st === 3) { if (m.tm <= 0) { m.st = 0; m.cd = 2.2 + Math.random(); } } else if (zL < 17 && m.cd <= 0) { m.st = 2; m.tm = .95; m.wa = m.yaw = zF; flaecheVon(m, d, { s: 'linie', a: zF, r: 19, w: .45, t: .95, d: d.dmg * wut * 1.3, kb: 8, fx: 'bogen' }); } else if (zL < 7) geh(m, zF + PI, d.sp * 1.25); else if (zL > 13) geh(m, zF, d.sp); else kreisen(m, d, 10, d.sp * .6); },
  // Kaktor: steht da wie ein Kaktus. Kommt man nah, fliegen die Stacheln
  kaktus(m, d, dt) { if (m.st === 9) { if (zL > 5 && !(m.wut > 0)) return; m.st = 2; m.tm = .5; return; } if (m.st === 2) { m.yaw = turn(m.yaw, zF, dt * 7); if (m.tm <= 0) { m.st = 3; m.tm = .3; if (zL < 6) rundum(m, d, 10, 9, 'dorn', 0, .8); else schuss(m, d, 3, 11, .2); } } else if (m.st === 3) { if (m.tm <= 0) { m.st = 0; m.cd = 2.2; } } else if (m.cd <= 0) { m.st = zL > 12 && !(m.wut > 0) ? 9 : 2; m.tm = .6; } else if (zL > 9) geh(m, zF, d.sp); else m.yaw = turn(m.yaw, zF, dt * 4); },
  rufer(m, d, dt) { if (m.st === 2) { if (m.tm <= 0) { m.st = 0; m.cd = 2.4; m.zs &= ~ZS.licht; if (m.ruf) { m.ruf = 0; let n = 0; for (const q of G.mobs.values()) if (q.fuehrer === m.id) n++; for (let i = 0; i < 2 && n < 4; i++, n++) { const q = newMob(G.isl === 5 ? 'skelett' : 'schlammi', m.x + Math.cos(i * 3) * 1.6, m.y + .3, m.z + Math.sin(i * 3) * 1.6); q.fuehrer = m.id; m.zs |= ZS.chef; q.tot = 1; q.raum = m.raum; q.camp = m.camp; q.hx = m.hx; q.hz = m.hz; burst(q.x, q.y + .5, q.z, 10, ['#b7ff8a', '#fff'], 2); } } else schuss(m, d, 3, 9, .25); } } else if (m.cd <= 0 && zL < 15) { m.st = 2; m.tm = .7; m.n = (m.n || 0) + 1; m.ruf = m.n % 3 === 1; if (m.ruf) { m.zs |= ZS.licht; m.tm = 1.1; } } else if (zL < 6) geh(m, zF + PI, d.sp * 1.3); else if (zL > 11) geh(m, zF, d.sp); else m.yaw = turn(m.yaw, zF, dt * 5); },
  // Rollt durch. An der Wand prallt er benommen ab
  roll(m, d, dt, wut) {
    if (m.st === 2) { m.yaw = turn(m.yaw, zF, dt * 9); if (m.tm <= 0) { m.st = 3; m.tm = 1.15; m.wa = zF; m.did = 0; m.sp0 = 0; } }
    else if (m.st === 3) {
      m.umw = 0; geh(m, m.wa, 9.5); if (!m.did && zH < m.r + .65 && Math.abs(zuT.y - m.y) < 1.4) { m.did = 1; hurtP(m, zuT, d.dmg * wut, zX / zH * 9, zZ / zH * 9, d.el); }
      if (d.spur || d.splitter) { m.sp0 -= dt; if (m.sp0 <= 0) { m.sp0 = .32; if (d.spur) flaecheVon(m, d, { s: 'kreis', r: .95, t: .3, d: d.dmg * .5, dauer: 2.4, el: 'feuer', fx: 'zisch', boden: 1 }); else rundum(m, d, 2, 7, 'eis', m.wa + PI / 2, .5); } }
      if (m.blocked && m.tm < 1) { m.tm = 0; if (!d.rollen) { m.st = 0; m.cd = 2.2; m.tau = 1; m.kx = -Math.sin(m.wa) * 5; m.kz = -Math.cos(m.wa) * 5; burst(m.x, m.y + .6, m.z, 10, ['#fff', '#a5a2b4'], 4, 1); Klang.play('stein', dist(me, m)); return; } }
      if (m.tm <= 0) { m.n = (m.n || 0) + 1; if (d.rollen && m.n % d.rollen) { m.st = 2; m.tm = .3; } else { m.st = 0; m.cd = 1.7; } }
    } else if (zL < 8 && m.cd <= 0) { m.st = 2; m.tm = .65; } else if (zH > 2) geh(m, zF, d.sp);
  },
  bombe(m, d, dt) { if (m.st === 2) { if (m.tm <= 0) { const { x, y, z } = m; warnFx({ x, y, z, s: 'kreis', r: 3.4, el: d.el || 'feuer' }); boom(x, y + .4, z, 3.2, d.dmg * mult().dmg * .9, G.isl === 5 || [...St.pieces.values()].some(p => dist(p, m) < 5) ? 0 : 1.5); if (d.el === 'gift') warn({ s: 'kreis', x, y, z, r: 3, t: .1, d: d.dmg * .5, el: 'gift', dauer: 4, fx: 'zisch' }); m.weg = 1; return; } if (zL > 4.8) m.st = 0; } else if (zL < 2) { m.st = 2; m.tm = 1; Klang.play('zisch', dist(me, m)); } else geh(m, zF, d.sp); },
  sturz(m, d, dt, wut) { if (m.st === 2) { m.yaw = m.wa; if (m.tm <= 0) { m.st = 3; m.tm = .55; } } else if (m.st === 3) { gx = Math.sin(m.wa) * 17; gz = Math.cos(m.wa) * 17; if (m.tm <= 0) { m.st = 0; m.cd = 2 + Math.random(); } } else if (zL < 9 && zL > 3 && m.cd <= 0 && (!d.trupp || rudelT <= 0)) { if (d.trupp) rudelT = .5; m.st = 2; m.tm = .75; m.wa = zF; flaecheVon(m, d, { s: 'linie', y: zuT.y, a: zF, r: 10, w: .8, t: .8, d: d.dmg * wut }); } else if (zL > 7) geh(m, zF, d.sp); else kreisen(m, d, 6, d.sp * .8); },
  // Glutgeist: zieht Kreise und lässt Feuer fallen
  spur(m, d, dt, wut) { if (zL > 9) geh(m, zF, d.sp); else kreisen(m, d, 4.5, d.sp * 1.3); if (m.st === 3) { m.sp0 = (m.sp0 || 0) - dt; if (m.sp0 <= 0) { m.sp0 = .42; flaecheVon(m, d, { s: 'kreis', y: _boden(m.x, m.z, m.y), r: 1.15, t: .55, d: d.dmg * wut * .8, dauer: 2.6, el: 'feuer', fx: 'zisch' }); } if (m.tm <= 0) { m.st = 0; m.cd = 1.4; schuss(m, d); } } else if (m.cd <= 0 && zL < 8) { m.st = 3; m.tm = 2.2; } },
  // Blauer Drachling: landet vor einem und speit
  atem(m, d, dt, wut) { if (m.st === 2) { if (m.tm <= 0) { m.st = 3; m.tm = .6; } } else if (m.st === 3) { if (m.tm <= 0) { m.st = 0; m.cd = 2.4; } } else if (zL < 6 && m.cd <= 0) { m.st = 2; m.tm = .9; m.yaw = m.wa = zF; flaecheVon(m, d, { s: 'kegel', a: zF, w: .42, r: 7.5, t: .9, d: d.dmg * wut, dauer: 1.2, y: zuT.y, fx: 'zisch' }); } else if (zL > 5) geh(m, zF, d.sp); else kreisen(m, d, 5, d.sp); },
  schatten(m, d, dt, wut) { if (m.st === 3) { m.yaw = turn(m.yaw, zF, dt * 8); if (m.tm <= 0) { m.st = 0; m.cd = d.doppelt && (m.n = (m.n || 0) + 1) % 2 ? .25 : 1.8; if (zH < 1.9 && Math.abs(zuT.y - m.y) < 1.7) hurtP(m, zuT, d.dmg * wut, zX / zH * 5, zZ / zH * 5); } } else if (m.cd <= 0 && zL < 12) { if (zH > 2) huschen(m, zuT, 1.4); m.st = 3; m.tm = .6; } else geh(m, zF, d.sp * .6); },
  // Sternling: ist nie da, wo man hinschlägt
  blink(m, d, dt) { schweben(m, d, 9, 5); if (m.st === 3) { if (m.tm <= 0) { schuss(m, d, 3, 10, .2); m.st = 0; m.cd = 1.8 + Math.random(); } } else if (m.cd <= 0 && zL < 16) { huschen(m, zuT, 6 + Math.random() * 2); m.st = 3; m.tm = .65; } }
};
function satz(m, d, dt, wut, ab, k, hoch) { if (m.st === 2) { m.yaw = turn(m.yaw, zF, dt * 9); if (m.tm <= 0) { m.st = 3; m.tm = .7; m.wa = zF; m.js = clamp(zH * k, 4, 12); m.vy = hoch; m.ground = false; m.did = 0; } } else if (m.st === 3) { gx = Math.sin(m.wa) * m.js; gz = Math.cos(m.wa) * m.js; if (!m.did && zH < m.r + .85 && Math.abs(zuT.y - m.y) < 1.7) { m.did = 1; hurtP(m, zuT, d.dmg * wut, zX / zH * 7, zZ / zH * 7, d.el); } if (m.tm <= 0 && m.ground) { m.st = 0; m.cd = 1 + Math.random(); } } else if (zL < ab && m.cd <= 0) { m.st = 2; m.tm = .45; } else if (zH > 3) geh(m, zF, d.sp); else geh(m, zF + PI / 2, d.sp * .6); }
function schweben(m, d, weit, nah) { m.dreh0 = m.dreh0 || (m.id & 1 ? 1 : -1); if (zL > weit) geh(m, zF, d.sp); else if (zL < nah) geh(m, zF + PI, d.sp); else geh(m, zF + m.dreh0 * PI / 2, d.sp * .5); m.yaw = turn(m.yaw, zF, zS * 8); }
function huschen(m, T, r) { const a = Math.random() * TAU, x = T.x + Math.cos(a) * r, z = T.z + Math.sin(a) * r, y = terrainBelow(x, z, T.y + 1.5, 4), c = [VAR[m.type] ? VAR[m.type][3] : '#33264f', '#b9a8ee']; if (y > 1 && y < T.y + 1.4 && D(x, y + .8, z) < 0) { burst(m.x, m.y + .8, m.z, 14, c, 2); m.x = x; m.y = y + (MOB[m.type].fly ? 1 : 0); m.z = z; burst(x, y + .8, z, 14, c, 2); Klang.play('wusch', dist(me, m)); } }
// Sog: jeder zieht sich selbst, damit nichts ruckelt
function zieh(m, T, kraft0, dt) { const L = Math.hypot(T.x - m.x, T.z - m.z) || 1, k = kraft0 * dt * 5; if (T.me) { me.kx -= (T.x - m.x) / L * k; me.kz -= (T.z - m.z) / L * k; } else { m.zug = (m.zug || 0) + dt; if (m.zug > .1) { m.zug = 0; Net.send({ k: 'sog', to: T.id, x: -(T.x - m.x) / L * kraft0 * .5, z: -(T.z - m.z) / L * kraft0 * .5 }); } } }
Net.on('sog', m => { if (me.down || me.dead) return; me.kx += clamp(+m.x || 0, -4, 4); me.kz += clamp(+m.z || 0, -4, 4); });
function heilStrahl(a, b) { for (let i = 0; i <= 10; i++) { const t = i / 10; burst(lerp(a.x, b.x, t), lerp(a.y, b.y, t) + 1 + Math.sin(t * PI) * .7, lerp(a.z, b.z, t), 1, ['#b7ff8a', '#fff'], .4, 1, .6, 0); } heartsAt(b.x, b.y + MOB[b.type].h, b.z, 2); Klang.play('herz', dist(me, b)); } Net.on('heilst', m => { const a = G.mobs.get(m.a), b = G.mobs.get(m.b); if (a && b) heilStrahl(a, b); });

// ===============================================================
// Aussehen: was man an der Form erkennen soll. SCHMUCK hängt am Modell, wesenBild bewegt es
// ===============================================================
const wappen = (c1, c2) => [[cyl(.36, .3, .07, 8), c1, at(0, 0, 0, PI / 2)], [new THREE.TorusGeometry(.34, .045, 5, 8), c2, at(0, 0, .02)], [ico(.1, 0), c2, at(0, 0, .07)]];
const SCHMUCK = {
  moorkr: o => { o.schild = pivot(o.b, 0, .62, .52, mesh(wappen('#8a6a4a', '#c9b48a'), o.mat, true)); }, skelr: o => { o.schild = pivot(o.b, 0, .95, .42, mesh([[box(.5, .72, .06), '#6b7690', at(0, 0, 0)], [box(.38, .1, .08), '#dfe6ee', at(0, .1, .01)], [box(.1, .56, .08), '#dfe6ee', at(0, 0, .01)], [cone(.25, .22, 4), '#6b7690', at(0, -.44, 0, PI, PI / 4, 0, 1, 1, .17)]], o.mat, true)); },
  moorsch: o => { o.b.add(mesh([[cyl(.025, .03, 1.5, 5), '#7a5638', at(.5, .7, .2)], [ico(.13, 0), '#b7ff8a', at(.5, 1.5, .2)], ...[0, 1, 2, 3, 4].map(i => [cone(.05, .34, 4), i % 2 ? '#e8d9b0' : '#c050a0', at((i - 2) * .11, 1.36, -.05, -.25, 0, (2 - i) * .22)])], o.mat, true)); },
  skelb: o => { o.b.add(mesh([[new THREE.TorusGeometry(.4, .028, 5, 10, 2.5), '#7a5638', at(-.3, .85, .4, 0, PI / 2, -1.25)], [box(.16, .46, .14), '#8a5f40', at(.08, 1.05, -.2, .2, 0, .3)], [cone(.24, .3, 6), '#5d5148', at(0, 1.62, 0)]], o.mat, true)); },
  sandh: o => { o.b.add(mesh([0, 1, 2, 3].map(i => [ico(.09, 0), '#ffd166', at(Math.cos(i * 1.57) * .5, .5 + (i % 2) * .2, Math.sin(i * 1.57) * .5)]), o.mat, true)); }, wolfd: o => { o.b.add(mesh([0, 1, 2, 3, 4].map(i => [cone(.06, .26 - i * .02, 4), '#8fb0e0', at(0, .86 - i * .02, .28 - i * .17, -.5)]), o.mat, true)); },
  golemo: o => { o.b.add(mesh([[-.5, 1.9, -.1], [.5, 1.95, -.1], [0, 2.2, -.2], [-.75, 1.5, 0], [.75, 1.5, 0]].map(([x, y, z], i) => [new THREE.OctahedronGeometry(.24), i % 2 ? '#b9a8ff' : '#6a4aa8', at(x, y, z, i, 0, 0, .6, 1.6, .6)]), o.mat, true)); }, mumiek: o => { o.b.add(mesh([[cyl(.26, .23, .1, 8), '#ffc84a', at(0, 1.68, 0)], [cone(.06, .2, 4), '#ffc84a', at(0, 1.8, .2)], [new THREE.TorusGeometry(.2, .04, 5, 9), '#4a7ad0', at(0, 1.27, .06, PI / 2)]], o.mat, true)); },
  hexa: o => { o.b.add(mesh([0, 1, 2].map(i => [ico(.08, 0), '#ff8fe0', at(Math.cos(i * 2.09) * .45, .85, Math.sin(i * 2.09) * .45)]), o.mat, true)); }, froschg: o => { o.b.add(mesh([[cyl(.15, .13, .09, 7), '#fff1a8', at(0, .8, -.02)]], o.mat, true)); }, geier: o => { o.b.add(mesh([[new THREE.TorusGeometry(.14, .06, 5, 9), '#fff0d8', at(0, .74, .28, 1.1)]], o.mat, true)); }
};
function wesenBild(m, d, dt) {
  const o = m.o, st = m.st; if (o.schild) { const h = m.zs & ZS.deckung, k = 1 - Math.exp(-12 * dt); o.schild.position.x = lerp(o.schild.position.x, h ? 0 : -.5, k); o.schild.position.z = lerp(o.schild.position.z, h ? .55 : .1, k); o.schild.rotation.y = lerp(o.schild.rotation.y, h ? 0 : -1.4, k); }
  // getarnt oder als Knochenhaufen: halb im Boden. Mit den Augen folgen sie einem doch
  const tief = st === 9 ? (d.ai === 'kaktus' ? .02 : .62) : st === 10 ? .58 : 0; if (tief || m.sk < 1) { m.sk = lerp(m.sk, 1 - tief, 1 - Math.exp(-(tief ? 9 : 14) * dt)); if (!tief && m.sk > .995) m.sk = 1; if (st === 10) { o.root.scale.y *= Math.max(.25, m.sk); o.root.scale.x *= 1.15; o.root.rotation.z = m.tm > 0 && m.tm < .8 ? Math.sin(G.t * 50) * .06 : 0; } else { o.root.position.y -= (1 - m.sk) * d.h * .95; o.root.rotation.z = 0; } } else if (o.root.rotation.z) o.root.rotation.z = 0;
  if (m.zs & ZS.chef && m.e === 0) o.root.scale.multiplyScalar(1.22); if (m.zs & ZS.licht && Math.random() < .35) burst(m.x + (Math.random() - .5) * .9, m.y + d.h * (.6 + Math.random() * .5), m.z + (Math.random() - .5) * .9, 1, d.el === 'feuer' ? ['#ff8a3a', '#ffd166'] : ['#b7ff8a', '#fff'], .5, .9, 1.4, 0);
  if (d.ai === 'wirbel' && st >= 2 && Math.random() < .7) { const a = Math.random() * TAU, r = .5 + Math.random() * 1.6; burst(m.x + Math.cos(a) * r, m.y + Math.random() * 1.6, m.z + Math.sin(a) * r, 1, ['#f3d598', '#d9a860'], .8, 1.1, 2, 0); if (st === 3) o.b.rotation.y = G.t * 14; }
}

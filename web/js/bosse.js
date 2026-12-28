'use strict';
// ===============================================================
// Bosse: jeder hat eine Liste von Angriffen, unter halber Kraft kommen neue dazu
// ===============================================================
function bossMuster(m, d, T, L, H, face, dt, schuss) {
  m.gvx = m.gvz = 0; if (!T) return; const w = m.hp < m.max / 2, D1 = d.dmg, el = d.el, set = (a, s) => { m.yaw = turn(m.yaw, a, dt * 4); m.gvx = Math.sin(a) * s; m.gvz = Math.cos(a) * s; }, P = players(), A = { x: m.ax ?? W.altar.x, z: m.az ?? W.altar.z }, rad = G.isl === 5 ? 11 : 15, W1 = o => warn({ x: m.x, y: m.y, z: m.z, el, von: m.id, ...o }), ende = (c = 1.3) => { m.st = 3; m.tm = .45; m.pz = 0; m.cd = w ? c * .65 : c; }, boden = (x, z) => { const y = terrainBelow(x, z, m.y + 4, 12); return y > 0 ? y : m.y; };
  if (w && !m.rage) { m.rage = 1; if (G.isl < 5 && !Gl.herz[G.isl]) { Net.send({ k: 'halb', t: m.type }); halbZeile(m.type); } Klang.play('boss', dist(me, m)); G.shake = .6; burst(m.x, m.y + 2, m.z, 40, ['#ff5d58', '#ffd166'], 7, 2); }
  if (m.st === 3) { if (m.tm <= 0) m.st = 0; return; }
  if (m.st === 2 || m.st === 4) { if (m.pz === 'dreh') m.yaw = turn(m.yaw, face, dt * 5); if (m.tm <= 0) { const f = m.f; m.f = null; if (f) f(); else ende(); } return; }
  if (m.st === 5) { m.gvx = m.jx; m.gvz = m.jz; m.yaw = turn(m.yaw, Math.atan2(m.jx, m.jz), dt * 8); if (m.tm <= 0) ende(1.5); return; }
  if (m.st === 6) { if (m.tm <= 0) { const f = m.f; m.f = null; f ? f() : ende(); } return; }
  if (Math.hypot(m.x - A.x, m.z - A.z) > rad + 4) { set(Math.atan2(A.x - m.x, A.z - m.z), d.sp * 1.6); return; }
  const los = (st, t, f, dreh) => { m.st = st; m.tm = t; m.f = f; m.pz = dreh ? 'dreh' : 0; };
  if (m.cd <= 0) {
    let L1 = [...d.pat, ...(w ? d.pat2 : [])].filter(p => p !== m.last); if (H > 7) L1 = L1.filter(p => p !== 'slam'); if (H < 4 && L1.includes('slam') && Math.random() < .4) L1 = ['slam']; if ([...G.mobs.values()].length > 9) L1 = L1.filter(p => p !== 'summon'); const p = L1[Math.random() * L1.length | 0] || d.pat[0]; m.last = p; m.yaw = turn(m.yaw, face, .7);
    switch (p) {
      case 'slam': W1({ s: 'kreis', r: 5.2, t: .85, d: D1, kb: 11, boden: 1 }); los(2, .85, () => { if (w) W1({ s: 'kegel', a: face, w: .45, r: 11, t: .5, d: D1 * .9, boden: 1 }); ende(); }); break;
      case 'ring': [4.6, 8.6, 12.6].forEach((r, i) => W1({ s: i ? 'ring' : 'kreis', r, t: .9 + i * .55, d: D1 * .9, boden: 1 })); los(2, .9, () => ende(2.2)); break;
      case 'throw': { const n = w ? 3 : 2; for (const q of P) for (let i = 0; i < n; i++) { const x = q.x + (i ? (Math.random() - .5) * 7 : 0), z = q.z + (i ? (Math.random() - .5) * 7 : 0); W1({ s: 'kreis', x, y: boden(x, z), z, r: 2.3, t: 1 + i * .25, d: D1 * .8, fels: 'fels' }); } los(4, .8, () => ende(1.2), 1); break; }
      case 'leap': { const k = clamp(H, 0, 15), x = m.x + Math.sin(face) * k, z = m.z + Math.cos(face) * k; W1({ s: 'kreis', x, y: boden(x, z), z, r: 5, t: 1.1, d: D1 * 1.1, kb: 11 }); m.st = 5; m.tm = m.dur = 1.1; m.jx = Math.sin(face) * k / 1.1; m.jz = Math.cos(face) * k / 1.1; if (m.type !== 'boss4') { m.vy = 10; m.ground = false; } Klang.play('wusch', dist(me, m)); break; }
      case 'charge': W1({ s: 'linie', a: face, r: 17, w: 1.9, t: .85, d: D1 * 1.1, kb: 12 }); los(2, .85, () => { m.st = 5; m.tm = m.dur = .55; m.jx = Math.sin(face) * 27; m.jz = Math.cos(face) * 27; }); break;
      case 'fan': los(4, .65, () => { schuss(w ? 9 : 6, 11, .2); if (w) { m.st = 4; m.tm = .4; m.f = () => { schuss(8, 11, .2); ende(1.1); }; } else ende(1.1); }, 1); break;
      case 'nova': los(2, .8, () => { const n = 18, sp = 8.5; for (let i = 0; i < n; i++) { const a = i / n * TAU; if (wandZw(m.x, m.y + 1, m.z, m.x + Math.sin(a) * (m.r + .4), m.y + 1, m.z + Math.cos(a) * (m.r + .4))) continue; shoot(d.shot || 'orb', m.x + Math.sin(a) * m.r, m.y + 1, m.z + Math.cos(a) * m.r, Math.sin(a) * sp, 0, Math.cos(a) * sp, 'mob', +(D1 * .75 * mult().dmg).toFixed(1)); } ende(1.4); }); break;
      case 'rain': { const n = (w ? 11 : 7) + P.length * 2; for (let i = 0; i < n; i++) { const q = P[i % P.length], n0 = i < P.length, x = q.x + (n0 ? 0 : (Math.random() - .5) * 15), z = q.z + (n0 ? 0 : (Math.random() - .5) * 15); W1({ s: 'kreis', x, y: boden(x, z), z, r: 2, t: 1 + i * .13, d: D1 * .75, fels: d.shot || 'fels' }); } los(4, 1.2, () => ende(1.3)); break; }
      case 'pool': for (let i = 0; i < 4; i++) { const q = P[i % P.length], x = q.x + (Math.random() - .5) * 9, z = q.z + (Math.random() - .5) * 9; W1({ s: 'kreis', x, y: boden(x, z), z, r: 2.8, t: 1.1, d: D1 * .6, dauer: 7 }); } los(4, .8, () => ende(1)); break;
      case 'breath': W1({ s: 'kegel', a: face, w: .5, r: 15, t: 1.15, d: D1 * 1.35, dauer: w ? 2.5 : 0 }); los(4, 1.15, () => { for (let i = 0; i < 40; i++) { const a = m.yaw + (Math.random() - .5), r = 2 + Math.random() * 12; burst(m.x + Math.sin(a) * r, m.y + .8, m.z + Math.cos(a) * r, 1, ['#ff8a3a', '#ffd166', '#ff5d2a'], 2, 2.2, 2, -2); } ende(1.6); }); break;
      case 'burrow': burst(m.x, m.y + .4, m.z, 40, ['#d9a860', '#e8c078'], 5, 1.8); Klang.play('erde', dist(me, m)); m.st = 6; m.tm = .9; m.f = () => { let q = players()[Math.random() * players().length | 0] || T; if (unterDach(q.x, q.y, q.z)) q = m; const y = boden(q.x, q.z); m.x = q.x; m.z = q.z; m.y = y + .1; W1({ s: 'kreis', x: q.x, y, z: q.z, r: 4.4, t: .95, d: D1 * 1.25, kb: 13 }); m.st = 6; m.tm = .95; m.f = () => { burst(m.x, m.y + .6, m.z, 40, ['#d9a860', '#e8c078'], 7, 2); ende(1.4); }; }; break;
      case 'tele': burst(m.x, m.y + 1.5, m.z, 30, ['#8fd03a', '#7a4fb0'], 4, 1.6); { const a = Math.random() * TAU, r = 5 + Math.random() * 5; m.x = A.x + Math.cos(a) * r; m.z = A.z + Math.sin(a) * r; m.y = boden(m.x, m.z) + .3; burst(m.x, m.y + 1.5, m.z, 30, ['#8fd03a', '#7a4fb0'], 4, 1.6); Klang.play('wusch', dist(me, m)); } los(4, .5, () => { schuss(5, 11, .22); ende(.8); }, 1); break;
      case 'summon': los(2, .9, () => { for (let i = 0; i < 2 + P.length; i++) { const a = i * 2.1, k = wandZw(m.x, m.y + 1, m.z, m.x + Math.cos(a) * 4.2, m.y + 1, m.z + Math.sin(a) * 4.2) ? 0 : 3.5, q = newMob(d.add, m.x + Math.cos(a) * k, boden(m.x + Math.cos(a) * k, m.z + Math.sin(a) * k) + .2, m.z + Math.sin(a) * k); q.raum = m.raum; q.wut = 30; burst(q.x, q.y + .5, q.z, 12, ['#fff', '#b9a8ee'], 3); } ende(1.6); }); break;
    } return; }
  if (H > m.r + 1.6) set(face, d.sp * (w ? 1.35 : 1)); else { m.yaw = turn(m.yaw, face, dt * 3); if (Math.random() < dt) m.cd = 0; }
}
function stepBoss(m, d, dt) {
  m.sch = m.sch || ((n, sp, streu) => schuss(m, d, n, sp, streu)); if (!bmTakt(m, d, dt)) bossMuster(m, d, zuT, zL, zH, zF, dt, m.sch); gx = (m.gvx || 0) * zK; gz = (m.gvz || 0) * zK;
  if (m.type === 'boss3') m.hoehe = .3; else if (m.type === 'boss4') { m.hr = 9; m.hoehe = m.st === 5 ? .01 + 7 * Math.sin(clamp(1 - m.tm / (m.dur || 1), 0, 1) * PI) : 0; if (m.mh > 0) { m.hoehe = m.mh; m.hr = 4; } }
}

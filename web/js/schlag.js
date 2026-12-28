'use strict';
// ===============================================================
// Wie sich Zuschlagen anfühlt: Ein Klick kurz vor Ende des letzten Hiebs zählt noch,
// der Hieb dreht sich sanft zum Gegner (nie die Kamera), und jede Waffe schließt anders ab.
// ===============================================================
const HALTE = { dolch: .03, speer: .045, schwert: .05, sense: .06, hammer: .1 }, PUFFER = .26;
const gepuffert = k => G.t - (me[k] ?? -9) < PUFFER;
// Welchem Gegner gilt der Schlag? Merkt sich nur die Abweichung zum Blick und macht bei Bedarf einen kleinen Schritt
function zielHilfe(r) {
  me.syd = 0; if (BZ.id && BZ.typ === 'boss3' && BZ.z === 1) return; let bd = 9, ba = 0, bl = 0;
  const pruef = (x, z, y, R0) => { const dx = x - me.x, dz = z - me.z, L = Math.hypot(dx, dz) - R0; if (L > r + 1.2 || Math.abs(y - me.y) > 2.6) return; let a = Math.atan2(dx, dz) - me.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const w = Math.abs(a); if (w > .8) return; const s = w + Math.max(0, L) * .22; if (s < bd) { bd = s; ba = a; bl = L; } };
  for (const m of G.mobs.values()) if (MOB[m.type].foe && m.st !== 6) pruef(m.x, m.z, m.y, m.r); const B = BZ.id && BM[BZ.typ]; if (B && B.schlag) for (let i = 0; i < BZ.D.length; i++) if (B.ziel(BZ.D[i], i)) pruef(BZ.D[i].x, BZ.D[i].z, BZ.D[i].y, B.dr || .7);
  if (bd > 8) return; me.syd = clamp(ba, -.6, .6); if (me.ground && bl > r * .75) { const v = Math.min(5, (bl - r * .6) * 4), a = me.yaw + me.syd; me.kx += Math.sin(a) * v; me.kz += Math.cos(a) * v; }
}
// Abschluss der Dreierfolge, je Waffe anders. hit: schon Getroffene
function abschluss(g, fx, fz, hit) {
  if (g.b === 'hammer') { const x = me.x + fx * 1.8, z = me.z + fz * 1.8; for (const m of [...G.mobs.values()]) { const dx = m.x - x, dz = m.z - z, L = Math.hypot(dx, dz) || 1; if (!hit.includes(m) && MOB[m.type].foe && m.st !== 6 && L < 3.3 + m.r && Math.abs(m.y - me.y) < 2.5 && sieht(m, me)) treffer(m, g, dx / L, dz / L, .7, 1.2, false); } for (let i = 0; i < 20; i++) { const q = i / 20 * TAU; burst(x + Math.cos(q) * 1.6, me.y + .15, z + Math.sin(q) * 1.6, 1, ['#d9c3a0', '#a5a2b4', '#fff'], 3.4, 1.4, 1.6); } G.shake = Math.max(G.shake, .32); Klang.play('bumm', 5); }
  else if (g.b === 'dolch') { for (const m of hit) if (m.hp > 0 && G.mobs.has(m.id)) { treffer(m, g, 0, 0, .95, 0, false); burst(m.x, m.y + m.h * .55, m.z, 6, ['#fff', '#c9a8ff'], 5, .8, 1); } }
  else if (g.b === 'speer') for (let i = 0; i < 9; i++) burst(me.x + fx * (1 + i * .45), me.y + .95, me.z + fz * (1 + i * .45), 1, ['#fff', '#8ff5ec'], .7, 1.1, 0, 0);
  else if (g.b === 'sense') for (let i = 0; i < 16; i++) { const q = i / 16 * TAU; burst(me.x + Math.cos(q) * 2.6, me.y + .8, me.z + Math.sin(q) * 2.6, 1, ['#fff', '#c9a8ff'], 1, 1, .3, 0); }
  else for (let i = -5; i <= 5; i++) { const q = Math.atan2(fx, fz) + i * .24; burst(me.x + Math.sin(q) * 2.1, me.y + 1, me.z + Math.cos(q) * 2.1, 1, ['#fff', '#ffd166'], 1.2, 1.2, .4, 0); }
}

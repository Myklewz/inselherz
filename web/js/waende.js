'use strict';
// ===============================================================
// Wände halten, was sie versprechen: Sicht zwischen zwei Punkten, Schutz unter dem Dach,
// Türen, die von selbst zufallen. Gilt für Monster, Bosse und für die eigenen Schläge.
// ===============================================================
// Steht ein Bauteil oder Dorfhaus zwischen a und b? (Steinkreis und Steg zählen nicht)
function wandZw(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, a0 = Math.floor(Math.min(ax, bx)) >> 2, a1 = Math.floor(Math.max(ax, bx)) >> 2, c0 = Math.floor(Math.min(az, bz)) >> 2, c1 = Math.floor(Math.max(az, bz)) >> 2;
  for (let a = a0; a <= a1; a++) for (let c = c0; c <= c1; c++) {
    const L = bgrid.get(a + c * 1000); if (!L) continue;
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; if (q.p.id === 'fest') continue; let t0 = 0, t1 = 1, u, w;
      if (Math.abs(dx) < 1e-6) { if (ax < q.x0 || ax > q.x1) continue; } else { u = (q.x0 - ax) / dx; w = (q.x1 - ax) / dx; if (u > w) { const s = u; u = w; w = s; } if (u > t0) t0 = u; if (w < t1) t1 = w; if (t0 >= t1) continue; }
      if (Math.abs(dy) < 1e-6) { if (ay < q.y0 || ay > q.y1) continue; } else { u = (q.y0 - ay) / dy; w = (q.y1 - ay) / dy; if (u > w) { const s = u; u = w; w = s; } if (u > t0) t0 = u; if (w < t1) t1 = w; if (t0 >= t1) continue; }
      if (Math.abs(dz) < 1e-6) { if (az < q.z0 || az > q.z1) continue; } else { u = (q.z0 - az) / dz; w = (q.z1 - az) / dz; if (u > w) { const s = u; u = w; w = s; } if (u > t0) t0 = u; if (w < t1) t1 = w; if (t0 >= t1) continue; }
      if (t0 > 0) return true; // steckt der Anfang selbst im Bauteil, zählt es nicht
    }
  } return false;
}
// Nachsichtig an Ecken und Türrahmen: erst wenn auch knapp daneben eine Wand ist, ist sie im Weg
function freieBahn(ax, ay, az, bx, by, bz, r = .3) { if (!wandZw(ax, ay, az, bx, by, bz)) return true; const L = Math.hypot(bx - ax, bz - az); if (L < .01) return false; const sx = (bz - az) / L * r, sz = -(bx - ax) / L * r; return !wandZw(ax, ay, az, bx + sx, by, bz + sz) || !wandZw(ax, ay, az, bx - sx, by, bz - sz); }
const sieht = (m, p) => freieBahn(m.x, m.y + Math.min(1.1, m.h * .6), m.z, p.x, p.y + 1.1, p.z);
const unterDach = (x, y, z) => wandZw(x, y + 1.3, z, x + .01, y + 11, z);
// Bin ich vor dieser Bodenfläche sicher? Was vom Himmel fällt, hält das Dach auf, alles andere die Wand
function gedeckt(w) { if (w.fels || w.fo) return unterDach(me.x, me.y, me.z); return !freieBahn(w.ox ?? w.x, (w.oy ?? w.y) + 1, w.oz ?? w.z, me.x, me.y + 1.1, me.z); }
// Aus Bauteilen herausschieben. b.wand merkt sich, woran man hängt
function wandStoss(b) {
  b.wand = null; boxesNear(b.x, b.z, b.r + .1, q => {
    if (q.y1 <= b.y + .56 || q.y0 >= b.y + b.h || q.p.fest && MOB[b.type] && MOB[b.type].boss) return; const cx = clamp(b.x, q.x0, q.x1), cz = clamp(b.z, q.z0, q.z1), dx = b.x - cx, dz = b.z - cz, l = Math.hypot(dx, dz); if (l >= b.r) return; b.blocked = true; b.wand = q;
    if (l < 1e-4) { const l0 = b.x - q.x0, l1 = q.x1 - b.x, l2 = b.z - q.z0, l3 = q.z1 - b.z, k = Math.min(l0, l1, l2, l3); if (k === l0) b.x -= l0 + b.r; else if (k === l1) b.x += l1 + b.r; else if (k === l2) b.z -= l2 + b.r; else b.z += l3 + b.r; } else { b.x = cx + dx / l * b.r; b.z = cz + dz / l * b.r; }
  });
}
// Kommt ein Monster an seinem Ziel nicht vorbei an der Wand, greift es nicht an und verliert nach einer Weile die Lust
function belagern(m, d, T, dt) {
  if (m.lang > 0) { m.lang -= dt; m.wut = 0; return true; } if (!T) { m.si = true; return false; }
  m.sT = (m.sT || 0) - dt; if (m.sT <= 0) { m.sT = .22 + Math.random() * .1; m.si = zH > 26 || sieht(m, T); }
  if (m.si) { m.bel = 0; return false; } m.cd = Math.max(m.cd, .35); if (zH < 9 && (m.bel = (m.bel || 0) + dt) > 7) { m.bel = 0; m.lang = 9 + Math.random() * 5; m.st = 0; } return false;
}
// Eine offene Tür fällt zu, sobald niemand mehr in der Nähe ist
let tuerT = 0; function stepTueren(dt) {
  if ((tuerT -= dt) > 0) return; tuerT = .5; if (!Net.isHost()) return;
  for (const p of St.pieces.values()) { if (!p.o || !p.leaf) continue; let nah = dist2(p, me) < 2.8; for (const h of G.heroes.values()) if (dist2(p, h) < 2.8) nah = true; for (const m of G.mobs.values()) if (dist2(p, m) < 1.3) nah = true; if (nah) p.zuT = 0; else if ((p.zuT = (p.zuT || 0) + .5) >= 3) { p.zuT = 0; act(['d', p.id, 0]); } }
}

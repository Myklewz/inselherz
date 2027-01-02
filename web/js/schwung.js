'use strict';
// ===============================================================
// Schwung: Tempo bleibt erhalten und lässt sich lenken.
// Rutschen (Rolle gedrückt halten), Hänge geben Tempo, Absprung nimmt es mit, Wandsprung,
// Luftrolle, Hochziehen an Kanten, Abrollen beim Landen, Gleiten mit Sturz und Aufwind.
// In Tempeln, beim Reiten und auf dem Festplatz gilt das alles nicht.
// ===============================================================
const SW = { rutsch: 0, rz: 0, luft: 0, wand: 0, wt: -9, nx: 0, nz: 0, wx: 0, wy: 0, zieh: 0, auf: 0, kante: 0, nach: 0, scharf: 0, direkt: 0, art: 4, dreh: 0 }, SWMAX = 24;
const swFrei = () => !tpDrin() && !me.fe && !me.reit && !me.mit && !me.an && !me.down && !me.dead && !me.sleep;
const swTempo = () => Math.hypot(me.vx, me.vz);
// Ersetzt das bloße Angleichen ans Sollwert-Tempo. wx, wz: Wunschrichtung, sp: gewolltes Tempo
function swLauf(dt, wx, wz, sp, can) {
  const frei = swFrei(), v = swTempo(), am = me.ground && !me.swim; if (!frei || me.swim || me.aim > 0 || me.slow > 0) { const k = 1 - Math.exp(-(me.ground || me.swim ? tpGlatt() : 4) * dt); me.vx = lerp(me.vx, wx * sp, k); me.vz = lerp(me.vz, wz * sp, k); SW.rutsch = 0; return; }
  SW.nach = Math.max(0, SW.nach - dt); const halt = can && keys.KeyC;
  if (me.glide) { SW.rutsch = 0; return swGleit(dt, wx, wz); }
  // Rutschen beginnt aus Lauf, Rolle oder Landung, wenn die Taste unten bleibt
  if (!am && !SW.rutsch) SW.scharf = 1; if (!SW.rutsch && am && halt && SW.scharf && !me.steep && v > 5.2 && !(me.roll > 0)) swRutschAn(0); // je Tastendruck einmal, nach einem Sprung wieder
  if (SW.rutsch) {
    if (SW.direkt && !halt && SW.rz < .15 && am) { swRutschAus(1); me.rcd = 0; roll(); return; } // nur angetippt: dann ist es die Rolle
    SW.rz += dt; SW.rt = G.t; if (!am) { if (me.luftT > .24 || !halt) swRutschAus(1); } else {
      let hx = 0, hz = 0; if (!G.onBox) { normalAt(me.x, me.y, me.z, _g); hx = _g.x; hz = _g.z; } const hang = v > .1 ? (hx * me.vx + hz * me.vz) / v : 0, glatt = G.isl === 2 ? .5 : 1; // im Schnee rutscht es sich weiter
      me.vx += hx * 23 * dt; me.vz += hz * 23 * dt; const r = Math.max(0, 1 - ((hang > .08 ? .14 : .34) * glatt) * dt - (hang > .08 ? 0 : 1.3 * glatt * dt / Math.max(3, v))); me.vx *= r; me.vz *= r; const a0 = Math.atan2(me.vx, me.vz); swLenk(wx, wz, 2.4 * dt); const da = Math.atan2(me.vx, me.vz) - a0; SW.dreh = lerp(SW.dreh, clamp(Math.atan2(Math.sin(da), Math.cos(da)) / Math.max(dt, .001), -3, 3), 1 - Math.exp(-10 * dt)); const n = swTempo(); if (n > SWMAX) { me.vx *= SWMAX / n; me.vz *= SWMAX / n; }
      if (n < 4.2 || !halt && SW.rz > .3 || me.blocked && n < 6) swRutschAus(); else { swStaub(dt, n); if (n > 6.5) swGraetsche(n); }
      return;
    }
  }
  if (me.roll > 0) { const s = Math.max(9.5, v * .995); me.vx = lerp(me.vx, me.rx * s, 1 - Math.exp(-16 * dt)); me.vz = lerp(me.vz, me.rz * s, 1 - Math.exp(-16 * dt)); return; }
  if (v > sp + .4 && (wx || wz) && (wx * me.vx + wz * me.vz) / (v || 1) > -.35) { // schneller als man laufen kann: behalten und lenken
    const n = Math.max(sp, v - (am ? (me.luftB > .16 ? 5.5 : 1.2) + v * .16 : .5 + v * .03) * dt); swLenk(wx, wz, (am ? 6.5 : 3.1) * dt); const q = swTempo() || 1; me.vx *= n / q; me.vz *= n / q; return;
  }
  const k = 1 - Math.exp(-(am ? tpGlatt() : wx || wz ? 4.6 : .9) * dt); me.vx = lerp(me.vx, wx * sp, k); me.vz = lerp(me.vz, wz * sp, k);
}
// ---- Rutschen an und aus. direkt: aus vollem Lauf, ohne Rolle davor
function swRutschAn(direkt) { const v = swTempo(); SW.rutsch = 1; SW.rz = 0; SW.scharf = 0; SW.direkt = direkt; SW.dreh = 0; SW.weg = new Set(); if (!SW.nach) { const q = Math.min(SWMAX, Math.max(v + 2.6, 11.2)) / (v || 1); me.vx *= q; me.vz *= q; } SW.nach = 1.1; SW.art = bodenArt(me.x, me.y, me.z); Klang.rutschStart(SW.art); burst(me.x, me.y + .1, me.z, 9, swFarben(SW.art), 2.6, .95, .8, 3); }
function swRutschAus(luft) { if (!SW.rutsch) return; SW.rutsch = 0; SW.direkt = 0; if (!luft) burst(me.x + me.vx * .04, me.y + .08, me.z + me.vz * .04, 5, swFarben(SW.art), 1.5, .85, .7, 3); }
function swGraetsche(n) { // wer im Weg steht, den haut es um, jeden einmal je Rutscher
  const g = me.eq.waffe, fx = me.vx / n, fz = me.vz / n; for (const m of [...G.mobs.values()]) { const d = MOB[m.type]; if (!d.foe || m.st === 6 || SW.weg.has(m.id) || Math.abs(m.y - me.y) > 1.6) continue; const x = m.x - me.x, z = m.z - me.z, L = Math.hypot(x, z) || 1; if (L > m.r + 1.05 || (x * fx + z * fz) / L < .1) continue; SW.weg.add(m.id); if (g) treffer(m, g, fx, fz, .45 + Math.min(.45, (n - 6.5) * .05), 1.7, false); burst(m.x, m.y + .3, m.z, 8, swFarben(SW.art), 3, .9, 1.6, 4); Klang.play('puff', 7); G.shake = Math.max(G.shake, .18); }
}
function swRutschTaste() { // C aus vollem Lauf: sofort hinlegen
  if (!swFrei() || !me.ground || me.steep || me.swim || !me.sprint || me.roll > 0 || me.rcd > 0 || SW.rutsch || me.aim > 0 || me.slow > 0 || swTempo() < 5.6) return false; swRutschAn(1); me.rcd = .6 * (1 - Sx.rolle / 100); return true;
}
const SWFARB = [['#f2d59a', '#e6c07a', '#fff0cc'], ['#fff', '#dfeaf5', '#f4faff'], ['#a9a6b4', '#d2cfdc', '#ffd98a'], ['#c89664', '#e2b783'], ['#8fb85a', '#b9c48a', '#a08a68', '#6f9a48']], swFarben = a => G.isl === 4 && a < 2 ? ['#6b5a62', '#8a7480', '#ff9a5a'] : SWFARB[a] || SWFARB[4];
function swStaub(dt, n) { // spritzt links und rechts vom vorderen Fuß weg, in der Kurve nach außen
  if ((SW.at = (SW.at || 0) - dt) < 0) { SW.at = .12; SW.art = bodenArt(me.x, me.y, me.z); } SW.sb = (SW.sb || 0) + dt * (26 + n * 4.5); const F = swFarben(SW.art), fx = me.vx / n, fz = me.vz / n; while (SW.sb > 1) { SW.sb--; const s = Math.random() < .5 + clamp(SW.dreh * .3, -.4, .4) ? -1 : 1, v = Math.random() * .7; burst(me.x + fx * (.45 - v) + fz * s * .18, me.y + .06, me.z + fz * (.45 - v) - fx * s * .18, 1, F, 1.1 + n * .11, .62 + Math.random() * .4, .8 + n * .05, 4); }
}
function swLenk(wx, wz, m) { // dreht die Bewegung, ohne Tempo zu verlieren
  if (!wx && !wz) return; const v = swTempo(); if (v < .1) return; const a = Math.atan2(me.vx, me.vz); let d = Math.atan2(wx, wz) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const b = a + clamp(d, -m, m); me.vx = Math.sin(b) * v; me.vz = Math.cos(b) * v;
}
// ---- Gleiten: nach unten schauen holt Tempo, nach oben macht Höhe daraus. Feuer und Lava tragen
const SWNEUTRAL = -.24; // so schaut man von selbst nach vorn
function swAufwind() { let w = inWind(me) ? 10 : 0; if (ISL[G.isl].lava && me.y - SEA < 26 && inWater(me.x, SEA - .3, me.z)) w = Math.max(w, 5.5); for (const p of St.pieces.values()) if (PIECE[p.t].fire && dist2(p, me) < 3.2 && me.y > p.y && me.y - p.y < 17 && !unterDach(me.x, p.y + 1, me.z)) { w = Math.max(w, 5.5); break; } return w; }
function swGleit(dt, wx, wz) {
  let v = swTempo(); const t = clamp(me.pitch - SWNEUTRAL, -1, .8), s = Math.sin(Math.abs(t)); if ((SW.auf -= dt) < 0) { SW.auf = .2; SW.wind = swAufwind(); }
  let z; if (t < -.05) { v += 17 * s * dt; z = -2.1 - 15 * s; } else { const h = Math.max(0, v - 6.5); z = -2.1 + h * 1.5 * s; v -= (4 + v * .55) * s * dt; }
  v -= (v - 9) * (v > 9 ? .17 : 1.1) * dt; if (v < 6) z = Math.min(z, -3); if (SW.wind) { z = Math.max(z, SW.wind); if (Math.random() < dt * 20) burst(me.x + (Math.random() - .5) * 2, me.y - 1, me.z + (Math.random() - .5) * 2, 1, ['#ffd9a0', '#fff'], .5, .8, -3, 0); }
  v = clamp(v, 4, SWMAX); const a0 = Math.atan2(me.vx, me.vz), z0 = wx || wz ? Math.atan2(wx, wz) : me.yaw; let d = z0 - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); const a = swTempo() < 1 ? me.yaw : a0 + clamp(d, -2.5 * dt, 2.5 * dt); if (Math.abs(d) > 2.2) v = Math.max(5, v - 14 * dt); me.vx = Math.sin(a) * v; me.vz = Math.cos(a) * v; SW.gz = z;
}
const swGleitY = dt => { me.vy += 19 * dt; me.vy = lerp(me.vy, SW.gz ?? -2.1, 1 - Math.exp(-4.2 * dt)); me.fall = me.y; };
// ---- Springen
function swAbsprung() { // direkt nach einem Sprung vom Boden
  if (!swFrei()) return; if (G.t - (SW.rt ?? -9) < .2) { SW.rutsch = 0; SW.rt = -9; const v = swTempo(), q = Math.min(SWMAX, v + 1.4) / (v || 1); me.vx *= q; me.vz *= q; me.vy += .7; burst(me.x, me.y + .1, me.z, 10, ['#fff', '#e8d3b0'], 2.4, .8, 1, 2); }
}
function swWandsprung() { // gibt true zurück, wenn es einer war
  if (!swFrei() || me.ground || G.t - SW.wt > .2 || SW.wand >= 3 || me.hk) return false; SW.wand++; SW.wt = -9; const t = me.vx * SW.nx + me.vz * SW.nz; let vx = me.vx - t * SW.nx, vz = me.vz - t * SW.nz; const L = Math.hypot(vx, vz); if (L > 1) { const q = Math.min(1.08, 15 / L); vx *= q; vz *= q; } me.vx = vx + SW.nx * 6.4; me.vz = vz + SW.nz * 6.4; me.vy = 8.1 - SW.wand * .35; me.fall = me.y; me.abspr = 1; me.sprP = 0; SW.luft = 0; me.face = Math.atan2(me.vx, me.vz); if (G.hero) G.hero.sv = 3; Klang.play('sprung'); Klang.play('puff', 8); burst(me.x - SW.nx * .3, me.y + .5, me.z - SW.nz * .3, 12, ['#fff', '#e8d3b0'], 2.6, .9, .6, 2); return true;
}
// Nach dem Bewegen: Was hat uns aufgehalten, und lässt es sich überklettern?
function swDanach(dt, x0, z0, can) {
  const am = me.ground; if (am || me.swim) { SW.luft = 0; SW.wand = 0; SW.zieh = 0; me.luftB = (me.luftB || 0) + dt; } else me.luftB = 0; if (!swFrei()) return;
  const v = swTempo(); if (me.blocked && v > 1) {
    const ex = me.x - (x0 + (me.vx + me.kx) * dt), ez = me.z - (z0 + (me.vz + me.kz) * dt), L = Math.hypot(ex, ez); if (L > .004) { const nx = ex / L, nz = ez / L, t = me.vx * nx + me.vz * nz; if (t < -1.2) {
      const fx = -nx, fz = -nz; if (can && !am && SW.zieh <= 0 && me.vy < 5.5 && me.vy > -11) { const q = { x: me.x + fx * .75, y: me.y + 1.15, z: me.z + fz * .75, r: .18, h: 1.5 }, g = groundAt(q, .5, .95); if (g > me.y + .3 && g < me.y + 1.66 && D(q.x, g + .9, q.z) < -.1 && !wandZw(me.x, g + .9, me.z, q.x, g + .9, q.z)) { const box = G.onBox; if (!box || !box.p || !/zaun|tor|tuer/.test(box.p.t || '')) { me.vy = Math.sqrt(2 * 19 * (g - me.y + .34)); SW.zieh = .45; SW.zx = fx; SW.zz = fz; SW.zv = Math.max(4.6, Math.min(12, v * .9)); me.fall = me.y; Klang.play('puff', 9); if (G.hero) G.hero.sv = 2.4; } } }
      if (!am) { SW.wt = G.t; SW.nx = nx; SW.nz = nz; if (me.vy < -2.4 && SW.wand < 3) me.vy = lerp(me.vy, -2.4, 1 - Math.exp(-7 * dt)); } // an der Wand bremst es sich
      if (SW.zieh <= 0) { me.vx -= t * nx; me.vz -= t * nz; }
    } }
  }
  if (SW.zieh > 0) { SW.zieh -= dt; if (SW.zieh < .36) { me.vx = lerp(me.vx, SW.zx * SW.zv, .3); me.vz = lerp(me.vz, SW.zz * SW.zv, .3); } }
  if (v > 11 && Math.random() < dt * (v - 9) * 4) { const r = 1 + Math.random() * 2.2, a = Math.random() * TAU; burst(me.x + me.vx * .28 + Math.cos(a) * r, me.y + 1 + (Math.random() - .3) * 2.6, me.z + me.vz * .28 + Math.sin(a) * r, 1, ['#ffffff', '#e8f6ff'], .2, .42, 0, 0); }
}
function swLuftrolle() { // die Rolle in der Luft: einmal, bis man wieder steht
  if (!swFrei() || me.ground || me.swim || SW.luft || me.glide || me.hk || me.rcd > 0) return false; SW.luft = 1; const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), L = Math.hypot(f, s), X = Math.sin(me.yaw), Z = Math.cos(me.yaw); me.rx = L ? (f * X - s * Z) / L : X; me.rz = L ? (f * Z + s * X) / L : Z; const v = Math.min(SWMAX, Math.max(11.5, swTempo() + 2)); me.vx = me.rx * v; me.vz = me.rz * v; me.vy = Math.max(me.vy, 2.6); me.fall = me.y; me.roll = .9; me.rcd = .9 * (1 - Sx.rolle / 100); Klang.play('wusch'); burst(me.x - me.rx * .5, me.y + .8, me.z - me.rz * .5, 14, ['#fff', '#cfeeff'], 2.2, .8, .3, 1); stilRolle(); trRolle(); return true;
}
// Wer im Schwung zuschlägt, trifft härter: ab Tempo 10 bis zur Hälfte mehr
const swWucht = () => { const v = swTempo(); return v > 10 && swFrei() ? 1 + Math.min(.5, (v - 10) * .05 + .1) : 1; };
const swFov = () => swFrei() && !me.aim ? clamp((swTempo() - 7.5) * 1.35, 0, 17) * (EINST.wackeln ? 1 : .4) : 0;

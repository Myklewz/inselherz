'use strict';
// ===============================================================
// Monster: Entstehen, Treffer, Ankündigungen am Boden, Ablauf pro Bild.
// Ein Laptop rechnet, der andere bekommt alles übers Netz.
// Jeder prüft selbst, ob er getroffen wird: man wird nur von dem erwischt, was man auch sieht.
// Verhalten der Arten: meute.js, Bosse: bosse.js
// ===============================================================
// Wer steht noch? Die Liste und ihre Einträge werden wiederverwendet
const _pl = [], _plo = []; const _plE = (i, id, q, ich, schlaf) => { const o = _plo[i] || (_plo[i] = {}); o.id = id; o.x = q.x; o.y = q.y; o.z = q.z; o.me = ich; o.sleep = schlaf; _pl[i] = o; };
function players() { let n = 0; if (G.state === 'spiel' && !me.down && !me.dead) _plE(n++, Net.me, me, true, me.sleep); for (const h of G.heroes.values()) if (!h.pres.d) _plE(n++, h.id, h, false, !!h.pres.zz); _pl.length = n; return _pl; }
const _wa = []; function wache() { _wa.length = 0; for (const p of players()) if (!p.sleep && p.x < 900) _wa.push(p); return _wa; }
const ELK = Object.keys(ELITE), auraGeo = new THREE.TorusGeometry(1, .07, 6, 26).rotateX(PI / 2); auraGeo.userData.bleibt = 1;
const unfassbar = m => m.st === 6; // unter der Erde, oder etwas, das man nicht schlagen kann
const bossDa = () => { for (const m of G.mobs.values()) if (MOB[m.type].boss) return m; return null; };

function newMob(type, x, y, z, id, e = 0) {
  const d = MOB[type], M = mult(), g = 1 + (e ? .3 : 0), m = { id: id || (Math.random() * 1e6 | 0) + 1, type, x, y, z, yaw: Math.random() * TAU, vy: 0, v: 0, st: 0, tm: 0, cd: 1 + Math.random(), r: d.r * g, h: d.h * g, flash: 0, wa: 0, kx: 0, kz: 0, e, slow: 0, frost: 0, gift: 0, gn: 0, gt: 0, wut: 0, tau: 0, fest: 0, flucht: 0, zs: 0, geb: G.t, sk: 1 };
  m.max = d.foe ? Math.round(d.hp * M.hp * (e ? (ELK[e - 1] === 'zaeh' ? 6 : 3.6) : 1) * (d.boss ? (G.heroes.size ? 2.1 : 1) * (G.isl === 5 ? .32 : 1) : 1)) : d.selten ? Math.round(d.hp * M.hp) : d.hp; m.hp = m.max; m.o = makeMob(type);
  if (e) { m.o.root.scale.multiplyScalar(1.3); const a = new THREE.Mesh(auraGeo, new THREE.MeshBasicMaterial({ color: ELITE[ELK[e - 1]][1], transparent: true, opacity: .8 })); a.scale.setScalar(d.r * 1.5); a.position.y = .08; m.o.root.add(a); m.aura = a; } scene.add(m.o.root); G.mobs.set(m.id, m); return m;
}
// Besiegte Monster zerplatzen nicht einfach: kurz aufblähen, dann weg
const sterbende = []; function mobFrei(m) { scene.remove(m.o.root); m.o.mat.dispose(); m.o.root.traverse(c => c.geometry && !c.geometry.userData.bleibt && c.geometry.dispose()); }
function killMob(m, fx = true) {
  G.mobs.delete(m.id); warnWeg(m.id); if (!fx) return mobFrei(m); const d = MOB[m.type]; if (d.boss) { burst(m.x, m.y + d.h / 2, m.z, 60, ['#fff', '#d9c9ff', '#ffd166'], 8, 2.2, 1, 2); Klang.play('puff', dist(me, m)); sterbende.push({ m, t: 0, d: 1.35, s: m.o.root.scale.x, gross: 1, y: m.y }); return; }
  burst(m.x, m.y + d.h / 2, m.z, 16, d.foe ? ['#fff', '#d9c9ff', '#8f7fb5'] : ['#fff', '#ffe3d0'], 3, 1.4, 1, 2); Klang.play('puff', dist(me, m)); if (sterbende.length > 12) mobFrei(sterbende.shift().m); sterbende.push({ m, t: 0, d: .2, s: m.o.root.scale.x });
}
function stepSterbende(dt) { for (let i = sterbende.length; i--;) { const q = sterbende[i]; q.t += dt; const k = q.t / q.d; if (k >= 1) { if (q.gross) { const m = q.m; burst(m.x, q.y + 2.4, m.z, 90, ['#fff', '#ffd166', '#ff8fb0', '#79efe4'], 9, 2.2, 1, 3); heartsAt(m.x, q.y + 2.2, m.z, 8); Klang.play('herz', dist(me, m)); } mobFrei(q.m); sterbende.splice(i, 1); continue; } if (q.gross) { const r = q.m.o.root, e = k * k; r.scale.setScalar(q.s * (1 - e * .96)); r.position.y = q.y + e * 2.4; r.rotation.y += dt * (2 + k * 16); if (Math.random() < .8) burst(q.m.x + (Math.random() - .5) * 2 * (1 - k), r.position.y + .6, q.m.z + (Math.random() - .5) * 2 * (1 - k), 1, ['#fff', '#ffd166'], 1.6, 1.3, 2.4, -1); continue; } q.m.o.root.scale.set(q.s * (1 + k * .5), q.s * (1 - k * .85), q.s * (1 + k * .5)); } }

// ---- Treffer. s: d Schaden, w Wucht (1 kräftig, 2 bricht Deckung), dazu Gift, Frost, Verlangsamen
function hitMob(m, s, kx, kz) {
  const d = MOB[m.type]; m.flash = .14; m.gesehen = G.t; const f = wehr(m, me.x, me.z, s); if (f !== 1) s.d = Math.max(1, Math.round(s.d * f)); const art = f < 1 ? 'schwach' : f > 1 ? 'stark' : s.krit ? 'krit' : '';
  if (f < .6) { Klang.play('stein', dist(me, m)); const L = Math.hypot(me.x - m.x, me.z - m.z) || 1; burst(m.x + (me.x - m.x) / L * m.r, m.y + m.h * .5, m.z + (me.z - m.z) / L * m.r, 5, ['#fff', '#a5a2b4'], 4, .6); } else { Klang.play(s.krit || f > 1 ? 'krit' : 'treffer', dist(me, m)); burst(m.x, m.y + m.h * .6, m.z, s.krit || f > 1 ? 11 : 6, f > 1 ? ['#fff', '#ff8fa5', '#ffd166'] : ['#fff', '#ffd166'], s.krit ? 4.5 : 3, s.krit ? 1 : .7); }
  dekoFx(2, m.x + (me.x - m.x) * .25, m.y + m.h * .55, m.z + (me.z - m.z) * .25, f < .6 ? '#b8b4c8' : s.krit || f > 1 ? '#ffb04a' : '#fff0d0', (s.krit || f > 1 ? 1.25 : .75) * (d.boss ? 1.7 : 1), s.krit ? .3 : .2); UI.zahl(m.x, m.y + m.h + .3, m.z, s.d, art);
  if (Net.isHost()) mobHit(m, s, kx, kz, Net.me); else Net.send({ k: 'hit', id: m.id, s: { d: s.d, gift: Math.round(s.gift || 0) || undefined, slow: s.slow, frost: s.frost, w: s.w, hs: s.hs, e: s.e || undefined, q: s.q, t: s.t }, x: +kx.toFixed(2), z: +kz.toFixed(2) });
}
Net.on('hit', (o, from) => { const m = G.mobs.get(o.id); if (m && Net.isHost() && o.s) { mobHit(m, { d: Math.max(0, +o.s.d || 0), gift: +o.s.gift || 0, slow: +o.s.slow || 0, frost: +o.s.frost || 0, w: o.s.w | 0, hs: o.s.hs ? 1 : 0, e: o.s.e | 0, q: o.s.q | 0, t: clamp(+o.s.t || 0, 0, 3) }, clamp(+o.x || 0, -3, 3), clamp(+o.z || 0, -3, 3), from); Klang.play('treffer', dist(me, m)); } });
function mobHit(m, s, kx, kz, by) {
  if (m.hp <= 0) return; const d = MOB[m.type]; m.flash = .14; m.gesehen = G.t; elTreffer(m, s, by);
  m.hp -= s.d; m.wut = 8; if (s.gift) m.gift = Math.max(m.gift, s.gift); if (s.slow) m.slow = s.slow; if (s.frost) m.frost = s.frost;
  const w = d.boss ? .3 : m.e || d.ai === 'tank' || d.ai === 'schild' ? 2.5 : 6.5; if (kx || kz) { m.kx = kx * w; m.kz = kz * w; if (w > 6 && !d.fly) m.vy = 2.6; } if (!d.foe) { m.flee = 4; m.wa = Math.atan2(kx, kz); } if (m.e && ELK[m.e - 1] === 'raub') m.hp = Math.min(m.max, m.hp + s.d * .1);
  if (d.boss) { if (!s.still) bmGetroffen(m, s, by); } else if (d.foe && (kx || kz)) wesenHit(m, d, s);
  if (m.hp <= 0) {
    if (!d.boss && stehtAuf(m, d)) return; killMob(m); Net.send({ k: 'tot', t: m.type, e: m.e, x: m.x, y: m.y, z: m.z, id: m.id }); if (!m.stumm) beute(m.type, m.e, m.x, m.y, m.z); meuteOhne(m); stilTot(m, by);
    if (d.split) for (let i = 0; i < 2; i++) newMob(d.split, wandZw(m.x, m.y + .5, m.z, m.x + (i - .5) * 1.8, m.y + .5, m.z) ? m.x : m.x + (i - .5), m.y + .3, m.z).camp = m.camp; if (m.e && ELK[m.e - 1] === 'bumm') warn({ s: 'kreis', x: m.x, y: m.y, z: m.z, r: 3.2, t: .9, d: d.dmg * 1.6, el: 'feuer', fx: 'bumm' }); if (d.boss) bossDone(m);
  }
}
Net.on('tot', m => { if (MOB[m.t]) { warnWeg(m.id); beute(m.t, m.e | 0, m.x, m.y, m.z); } });
function bossDone(m) { if (trDrin()) return; if (MOB[m.type].neben) return nebenDone(m); if (G.isl === 5) return; setTimeout(() => gibFund('boss:' + m.type), Gl.herz[G.isl] ? 1500 : 200); const neu = !Gl.herz[G.isl]; gl('herz.' + G.isl, 1); if (Gl.alb && m.type === 'boss4') { gl('albdone', Gl.alb, 2); gl('albmax', Gl.alb + 1, 2); } const t = neu ? '' : Gl.alb ? `${MOB[m.type].n.split(',')[0]} besiegt!` : 'Die Erinnerung verblasst'; siegFx(t, neu && m.type); Net.send({ k: 'bsieg', t, neu: neu && m.type }); for (const q of [...G.mobs.values()]) if (MOB[q.type].foe) killMob(q); G.saveIn = 1; }
function siegFx(t, neu) { Klang.play('sieg'); if (me.down || me.dead) { me.down = 0; me.dead = false; UI.ko(null); } me.hp = Sx.max; G.zeit = 1.2; for (const w of G.warn) w.aus = 1; if (neu && WAECHTER[neu]) { setTimeout(() => erloesSzene(neu), 1500); return; } UI.gross(t, ''); for (let i = 0; i < 5; i++) setTimeout(() => { heartsAt(W.altar.x + (Math.random() - .5) * 8, W.altar.y + 2 + Math.random() * 3, W.altar.z + (Math.random() - .5) * 8, 10); burst(W.altar.x, W.altar.y + 5, W.altar.z, 40, ['#ff5d78', '#ffd166', '#79efe4', '#fff'], 9, 2, 3, 4); }, i * 450); } Net.on('bsieg', m => siegFx(String(m.t).slice(0, 60), m.neu));
function spawnBoss() { if (bossDa()) return; const a = W.altar, m = newMob(ISL[G.isl].boss, a.x + 4, a.y + .2, a.z + 4); m.cd = Gl.herz[G.isl] ? 2.5 : 5.2; m.ax = a.x; m.az = a.z; bossFx(m.type); Net.send({ k: 'boss', t: m.type }); }
function bossFx(t) { if (!MOB[t]) return; Klang.play('boss'); G.shake = 1; if (Gl.herz[G.isl]) UI.gross(MOB[t].n, Gl.alb ? `Albtraum ${Gl.alb}` : 'Eine Erinnerung'); else bossSzene(t); burst(W.altar.x + 4, W.altar.y + 1, W.altar.z + 4, 50, ['#8f8ca0', '#a5a2b4', '#ff5d78'], 7, 2.2); } Net.on('boss', m => bossFx(m.t));

// ===============================================================
// Ankündigungen am Boden: kreis, ring, kegel, linie. Sie füllen sich, bis es kracht.
// Besonderes: sicher [[x, z, r]] Lücken, fo folgt einem Spieler, dauer bleibt liegen,
// bleibt überlebt Unterbrechungen, still ohne Knall
// ===============================================================
const EL = { feuer: '#ff6a2a', gift: '#8fd03a', frost: '#6cc4ff', eis: '#6cc4ff', gold: '#ffc84a', stern: '#a58bff' }, warnBasis = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { col: { value: null }, k: { value: 0 }, a: { value: 1 } }, vertexShader: 'attribute float q; varying float v; void main(){ v=q; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 col; uniform float k,a; varying float v; void main(){ float rand=smoothstep(.9,.96,v), voll=1.-smoothstep(k-.02,k+.02,v); gl_FragColor=vec4(col*(1.+rand*.35+voll*.12),a*(.17+voll*.3+rand*.38)); }' });
const warnMat = c => { const m = warnBasis.clone(); m.uniforms.col.value = new THREE.Color(c); return m; };
function flaeche(w) { // schmiegt sich an den Boden, oder liegt flach, wenn sie einem Spieler folgt
  const P = [], Q = [], I = [], linie = w.s === 'linie', n = linie ? 14 : w.s === 'kegel' ? 18 : 40, r0 = w.s === 'ring' ? w.r - 2.4 : 0, kk = linie ? 2 : Math.max(2, Math.ceil((w.r - r0) / 1.9)), a0 = w.s === 'kegel' ? w.a - w.w : 0, a1 = w.s === 'kegel' ? w.a + w.w : TAU, fx = Math.sin(w.a || 0), fz = Math.cos(w.a || 0);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= kk; j++) { let x, z, q; if (linie) { const t = i / n * w.r, s = (j / kk * 2 - 1) * w.w; x = w.x + fx * t - fz * s; z = w.z + fz * t + fx * s; q = Math.abs(j / kk * 2 - 1) > .9 ? 1 : i / n * .9; } else { const a = lerp(a0, a1, i / n), r = lerp(r0, w.r, j / kk); x = w.x + Math.sin(a) * r; z = w.z + Math.cos(a) * r; q = j / kk; } let y = .12; if (w.fo) { x -= w.x; z -= w.z; y = .16; } else { const g = terrainBelow(x, z, w.y + 3, 8); y += g > 0 ? g : w.y; } P.push(x, y, z); Q.push(q); }
  const frei = i => { if (!w.sicher) return false; for (const [x, z, r] of w.sicher) if (Math.hypot(P[i * 3] - x, P[i * 3 + 2] - z) < r) return true; return false; };
  for (let i = 0; i < n; i++) for (let j = 0; j < kk; j++) { const a = i * (kk + 1) + j, b = a + 1, c = a + kk + 1, e = c + 1; if (w.sicher && frei(a) && frei(e)) continue; if (r0 || j || linie) I.push(a, e, c); I.push(a, b, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 1)); g.setIndex(I); return g;
}
function warn(w, netz = true) {
  if (netz) { const m = w.von && !w.fels && !w.fo && G.mobs.get(w.von); if (m && (Math.hypot(m.x - w.x, m.z - w.z) < w.r + 2.5 || wandZw(m.x, m.y + 1, m.z, w.x, w.y + 1, w.z))) { w.ox = G2(m.x); w.oy = G2(m.y); w.oz = G2(m.z); } w.d = Math.round((w.d || 0) * mult().dmg * 10) / 10; Net.send({ k: 'warn', w: { ...w } }); } w.t0 = w.t; w.m = new THREE.Mesh(flaeche(w), warnMat(w.farbe || EL[w.el] || '#ff3b3b')); w.m.renderOrder = 3; w.m.frustumCulled = false; scene.add(w.m); G.warn.push(w);
  if (w.sicher) { w.sm = []; for (const [x, z, r] of w.sicher) { const o = new THREE.Mesh(flaeche({ s: 'kreis', x, y: w.y, z, r }), warnMat('#7dffc8')); o.renderOrder = 3; o.frustumCulled = false; scene.add(o); w.sm.push(o); } }
  if (w.fels) { const f = new THREE.Mesh(PG[w.fels] || PG.fels, LEUCHT[w.fels] ? orbMat : toolMat); f.scale.setScalar(w.r * (w.fels === 'fels' ? .9 : 1.6)); scene.add(f); w.f = f; } return w;
}
Net.on('warn', m => { const w = m.w; if (G.state === 'spiel' && w && ['kreis', 'ring', 'kegel', 'linie'].includes(w.s) && w.r < 40) warn(w, false); });
// Alles von einem Monster absagen (besiegt, betäubt, unterbrochen)
function warnWeg(id, bleibt) { for (const w of G.warn) if (w.von === id && !(bleibt && w.bleibt)) w.aus = 1; } const absagen = m => { warnWeg(m.id, 1); Net.send({ k: 'wweg', id: m.id }); }; Net.on('wweg', m => warnWeg(m.id, 1));
function warnRaus(w) { scene.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); if (w.f) scene.remove(w.f); if (w.sm) for (const o of w.sm) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } }
const getroffen = w => inFlaeche(w) && !gedeckt(w) && !(w.bm && bmSchutz(w));
function inFlaeche(w) {
  const dx = me.x - w.x, dz = me.z - w.z, L = Math.hypot(dx, dz), hoch = me.y - w.y; if (hoch > 3.4 || hoch < -3) return false; if (w.boden && !me.ground && hoch > .45) return false; if (w.sicher) for (const q of w.sicher) if (Math.hypot(me.x - q[0], me.z - q[1]) < q[2] + .25) return false;
  if (w.s === 'kreis') return L < w.r + .2; if (w.s === 'ring') return L < w.r + .2 && L > w.r - 2.6; if (w.s === 'kegel') { let a = (Math.atan2(dx, dz) - w.a) % TAU; if (a > PI) a -= TAU; if (a < -PI) a += TAU; return L < w.r && (Math.abs(a) < w.w + .06 || L < 1); } const a = dx * Math.sin(w.a) + dz * Math.cos(w.a), q = Math.abs(dx * Math.cos(w.a) - dz * Math.sin(w.a)); return a > -.4 && a < w.r && q < w.w + .25;
}
function stepWarn(dt) {
  const L = G.warn; let n = 0; for (let i = 0; i < L.length; i++) {
    const w = L[i]; if (w.aus) { warnRaus(w); continue; } w.t -= dt; const u = w.m.material.uniforms;
    if (w.t > 0) {
      if (w.fo) { const h = w.fo === Net.me ? me : G.heroes.get(w.fo); if (h && w.t > .55) { w.x = h.x; w.z = h.z; const g = terrainBelow(h.x, h.z, h.y + 1.2, 8); w.y = g > 0 ? g : h.y; } w.m.position.set(w.x, w.y, w.z); }
      u.k.value = 1 - w.t / w.t0; u.a.value = w.t < .25 ? 1.15 + Math.sin(G.t * 50) * .2 : 1; if (w.f) { w.f.position.set(w.x, w.y + w.t * 16 + .5, w.z); w.f.rotation.x += dt * 5; w.f.visible = w.t < .8; }
    } else if (!w.los) {
      w.los = 1; u.k.value = 1; if (w.f) { scene.remove(w.f); w.f = null; } if (!w.still) warnFx(w);
      if (w.d > 0 && getroffen(w)) { const q = Math.hypot(me.x - w.x, me.z - w.z) || 1, v = me.hp; hurt(w.d, (me.x - w.x) / q * (w.kb || 7), (me.z - w.z) / q * (w.kb || 7), w.el); if (w.kb && me.hp < v) me.vy = 4; } w.rest = w.dauer || 0; w.nt = .6;
    } else if (w.rest > 0) { w.rest -= dt; w.nt -= dt; u.a.value = Math.min(1, w.rest) * (.8 + Math.sin(G.t * 5) * .12); if (Math.random() < .3) { const a = Math.random() * TAU, r = w.s === 'ring' ? w.r - Math.random() * 2.4 : Math.sqrt(Math.random()) * w.r; if (w.s === 'linie') { const t = Math.random() * w.r; burst(w.x + Math.sin(w.a) * t, w.y + .3, w.z + Math.cos(w.a) * t, 1, [EL[w.el] || '#ff3b3b', '#fff'], .6, .9, 1.4, 0); } else burst(w.x + Math.sin(a) * r, w.y + .3, w.z + Math.cos(a) * r, 1, [EL[w.el] || '#ff3b3b', '#fff'], .6, .9, 1.4, 0); } if (w.nt <= 0) { w.nt = .6; if (getroffen(w)) hurt(w.d * .3, 0, 0, null, true); } }
    if (w.t <= 0 && !(w.rest > 0)) { warnRaus(w); continue; } L[n++] = w;
  } L.length = n;
}
function warnFx(w) { const c = EL[w.el] ? [EL[w.el], '#fff'] : ['#d9d3e8', '#a5a2b4', '#fff'], d = dist(me, w); Klang.play(w.fx || (w.r > 3 ? 'bumm' : 'stein'), d); G.shake = Math.max(G.shake, clamp(.4 - d * .02, 0, .4) * (w.r > 3 ? 1 : .4)); const n = Math.min(40, 8 + w.r * 5); for (let i = 0; i < n; i++) { let x = w.x, z = w.z; if (w.s === 'linie') { const t = Math.random() * w.r; x += Math.sin(w.a) * t; z += Math.cos(w.a) * t; } else { const a = w.s === 'kegel' ? w.a + (Math.random() * 2 - 1) * w.w : Math.random() * TAU, r = w.s === 'ring' ? w.r - 1.2 : Math.sqrt(Math.random()) * w.r; x += Math.sin(a) * r; z += Math.cos(a) * r; } burst(x, w.y + .3, z, 1, c, 2, 1.7, 3); } }

// ===============================================================
// Woher sie kommen
// ===============================================================
const wahl = l => { let r = Math.random() * l.reduce((a, b) => a + b[1], 0); for (const [k, w] of l) if ((r -= w) <= 0) return k; return l[0][0]; }, eliteZ = () => Math.random() < .05 + (Gl.alb || 0) * .03 + (G.isl === 5 ? .05 + ebene() * .003 : 0) ? 1 + (Math.random() * ELK.length | 0) : 0;
const lit = (x, y, z, r) => { if (festNah(x, z)) return true; for (const p of St.pieces.values()) if (Math.hypot(p.x - x, p.z - z) < (PIECE[p.t].light ? r * (segen(1) ? 2 : 1) : 5) && Math.abs(p.y - y) < 9) return true; return false; };
function geflohen(m) { killMob(m, false); for (const q of [...G.mobs.values()]) if (q.herr === m.id) killMob(q, false); Net.send({ k: 'gross', a: 'Ihr seid geflohen', b: '' }); UI.gross('Ihr seid geflohen', ''); }
function spawner() {
  const P = wache(), t = G.abs % 1, night = isNight(t), I = ISL[G.isl]; if (!P.length) return; if (G.isl === 5) return tiefeSpawn(P); if (G.ev) return evSpawn(P); seltenes(P); const p = P[Math.random() * P.length | 0], c = { foe: 0, pet: 0 }, boss = bossDa(); for (const m of G.mobs.values()) MOB[m.type].foe ? m.camp === undefined && c.foe++ : c.pet++;
  for (const m of [...G.mobs.values()]) { let d = 1e9; for (const q of P) d = Math.min(d, dist2(q, m)); if (MOB[m.type].boss) { if (d > 65) geflohen(m); continue; } if (m.herr) continue; if (m.camp !== undefined) { if (d > 80) { killMob(m, false); W.camps[m.camp].sp = 0; } continue; } if (d > 75 || m.verirrt > 9 && d > 12 || MOB[m.type].foe && G.isl === 0 && H0(m.x, m.z) - m.y < 3 && !night && Math.random() < .25) killMob(m, d < 40); }
  for (const k of W.camps) if (!k.sp && k.truhe.alive && !(FEST && FEST.st === 3 && dist2(FEST, k) < 42) && P.some(q => dist2(q, k) < 34)) { k.sp = 1; const n = 3 + Math.min(3, P.length + (Gl.alb ? 1 : 0)); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = k.x + Math.cos(a) * 4, z = k.z + Math.sin(a) * 4, m = newMob(wahl(I.nacht), x, surfaceY(x, z) + .1, z, 0, i === 0 ? 1 + (Math.random() * ELK.length | 0) : 0); m.camp = k.i; m.hx = k.x; m.hz = k.z; } }
  if (boss) return; const pur = W.pur > .4, früh = G.isl === 0 && G.abs < 1 ? .5 : 1, max = pur ? 13 + P.length * 3 : night ? (4 + P.length * 2) * früh : I.tag.length ? 2 + P.length * 2 : 0;
  for (let q = 0; q < (pur ? 3 : 1); q++) if (c.foe < max) { const a = Math.random() * TAU, r = 20 + Math.random() * 14, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (x > 6 && z > 6 && x < 250 && z < 250) { const y = surfaceY(x, z); if (y > SEA + .6 && !lit(x, y, z, pur ? 5 : 12) && !dlRuhe(x, z) && Math.hypot(x - W.spawn.x, z - W.spawn.z) > (G.isl === 0 ? 24 : 12)) c.foe += trupp((Gl.alb || Gl.ganz) && night && Math.random() < (Gl.alb ? .3 : .08) ? Math.random() < .5 ? 'nachtm' : 'sternl' : wahl(night ? I.nacht : I.tag), x, y + .1, z, G.isl === 0 && G.abs < 2 ? 0 : eliteZ(), max - c.foe); } }
  if (c.foe < max + 5) for (const w of W.worms) { const q = w[Math.random() * w.length | 0], d = dist(q, p); if (d > 13 && d < 30 && H0(q.x, q.z) - q.y > 5 && Math.abs(q.y - p.y) < 10 && H0(p.x, p.z) - p.y > 2.5 && !lit(q.x, q.y, q.z, 9)) { newMob(wahl(I.hoehle), q.x, q.y - q.R * .5, q.z, 0, eliteZ()); break; } }
  if (!night && I.pet.length && c.pet < 9) { const a = Math.random() * TAU, r = 16 + Math.random() * 26, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (x > 6 && z > 6 && x < 250 && z < 250) { const y = surfaceY(x, z); if (y > SEA + 1.2 && y < SEA + 16 && Math.abs(H0(x, z) - y) < 1) newMob(wahl(I.pet), x, y + .1, z); } }
}
function tiefeSpawn(P) {
  const f = ebene(), T = TIEFTHEMA[W.thema], tr = trDrin(), ta = tr ? trArt() : ''; for (const q of W.rooms) if (!q.sp && q.k !== 'start' && P.some(p => dist2(p, q) < q.r + (ta === 'flug' ? -1 : 9) && (ta !== 'flug' || Math.abs(p.y - q.y) < 4))) { q.sp = 1; if (ta === 'flug') continue; const put = (t, a, k, e) => { const x = q.x + Math.cos(a) * q.r * k, z = q.z + Math.sin(a) * q.r * k, y = terrainBelow(x, z, q.y + 3, 7), m = newMob(t, x, (y > 1 ? y : q.y) + .1, z, 0, e); m.raum = q.i; return m; };
    if (q.k === 'ende') { if (f % 5 === 0) { const m = put(tr ? trWaechter(f) : 'boss' + ((f / 5 - 1) % 5), 1, .2, 0); m.ax = q.x; m.az = q.z; m.cd = 2; Net.send({ k: 'gross', a: MOB[m.type].n.split(',')[0], b: tr ? 'Er träumt auch' : `Wächter von Ebene ${f}` }); UI.gross(MOB[m.type].n.split(',')[0], tr ? 'Er träumt auch' : `Wächter von Ebene ${f}`); Klang.play('boss'); } else { for (let i = 0; i < 2 + (f > 7); i++) put(wahl(T.m), i * 2.1, .4, 1 + (Math.random() * ELK.length | 0)); for (let i = 0; i < 2; i++) put(wahl(T.m), i * 3 + 1, .7, 0); } }
    else { const n = Math.max(2, (q.k === 'schatz' ? 2 : tr ? 4 : 3) + Math.min(4, f / 5 | 0) + (P.length > 1) - (ta === 'rast' ? 3 : 0)); for (let i = 0; i < n; i++) put(wahl(T.m), i / n * TAU + Math.random(), .5 + Math.random() * .3, ta === 'alb' && !i ? 1 + (Math.random() * ELK.length | 0) : eliteZ()); } }
  if (!G.frei && W.ende && W.ende.sp) { let da = 0; for (const m of G.mobs.values()) if (m.raum === W.ende.i || MOB[m.type].boss) { da = 1; break; } if (!da) { G.frei = true; freiFx(); Net.send({ k: 'frei' }); if (!tr) gl('tief', f, 2); } }
}
function freiFx() { G.frei = true; if (trDrin()) return trFrei(); if (Net.isHost() && G.floor >= 5) gibFund('tiefe:5'); Klang.play('sieg'); UI.gross(`Ebene ${G.floor} geschafft`, ''); if (W.ende) burst(W.ende.x, W.ende.y + 2, W.ende.z, 50, ['#8ff5ec', '#fff', '#ffd166'], 6, 1.6, 3); if (Net.isHost()) addXp(40 * mult().xp); } Net.on('frei', freiFx);

// ===============================================================
// Ablauf pro Bild (nur beim rechnenden Laptop). Ohne neue Objekte: der Blick
// aufs nächste Ziel steht in diesen Variablen, Bewegung landet in gx, gz
// ===============================================================
let zuT = null, zL = 0, zH = 1, zX = 0, zZ = 0, zF = 0, gx = 0, gz = 0, zK = 1, zS = 1;
function hurtP(m, p, d, kx, kz, el) { if (m && !sieht(m, p)) return; d *= mult().dmg; if (p.me) hurt(d, kx, kz, el); else Net.send({ k: 'hurt', to: p.id, d: +d.toFixed(1), x: +kx.toFixed(1), z: +kz.toFixed(1), e: el, v: m && m.id, r: m ? +(m.r + 2.3).toFixed(1) : 0 }); }
function geh(m, a, s) { if (m.umw) a += m.umw; gx = Math.sin(a) * s * zK; gz = Math.cos(a) * s * zK; m.yaw = turn(m.yaw, a, zS * 8); }
function schuss(m, d, n = 1, sp = 9, streu = .16, art = d.shot || 'orb', a0 = zF, f = 1) { if (!zuT) return; const sy = m.y + (d.fly ? 1.1 : .9) * (d.boss ? 2.2 : 1), q = Math.hypot(zX, zuT.y + .9 - sy, zZ) || 1; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * streu, hz = zH / q * sp; if (wandZw(m.x, sy, m.z, m.x + Math.sin(a) * (m.r + .4), sy, m.z + Math.cos(a) * (m.r + .4))) continue; shoot(art, m.x + Math.sin(a) * m.r, sy, m.z + Math.cos(a) * m.r, Math.sin(a) * hz, (zuT.y + .9 - sy) / q * sp + (art === 'dorn' ? zH * .12 : 0), Math.cos(a) * hz, 'mob', +(d.dmg * mult().dmg * f * (m.e && ELK[m.e - 1] === 'wild' ? 1.4 : 1)).toFixed(1)); } }
// Rundum: n Geschosse in alle Richtungen auf Brusthöhe
function rundum(m, d, n, sp, art = d.shot || 'orb', dreh = 0, f = .75) { for (let i = 0; i < n; i++) { const a = dreh + i / n * TAU; if (wandZw(m.x, m.y + 1, m.z, m.x + Math.sin(a) * (m.r + .4), m.y + 1, m.z + Math.cos(a) * (m.r + .4))) continue; shoot(art, m.x + Math.sin(a) * m.r, m.y + 1, m.z + Math.cos(a) * m.r, Math.sin(a) * sp, 0, Math.cos(a) * sp, 'mob', +(d.dmg * f * mult().dmg).toFixed(1)); } }
function zielen(m, T) { zuT = T; if (!T) { zL = 1e9; zX = zZ = 0; zH = 1; return; } zX = T.x - m.x; zZ = T.z - m.z; zH = Math.hypot(zX, zZ) || 1; zL = zH + Math.abs(T.y - m.y) * .7; zF = Math.atan2(zX, zZ); }
function stepMobs(dt) {
  const P = wache(); zS = dt; meuteTakt(dt);
  for (const m of G.mobs.values()) {
    const d = MOB[m.type]; const E = m.e ? ELK[m.e - 1] : '';
    if (elMob(m, d, dt)) continue; if (m.gift > 0) { m.gt += dt; if (m.gt > .8) { m.gt = 0; const q = Math.max(1, Math.round(m.gift * .25)); m.gn++; UI.zahl(m.x, m.y + m.h, m.z, q, 'gift'); if (m.gn > 4) { m.gift = 0; m.gn = 0; } mobHit(m, { d: q, tick: 1, still: 1 }, 0, 0, m.wG || Net.me); if (m.hp <= 0) continue; } }
    if (m.frost > 0) { m.frost -= dt; m.v = 0; if (Math.random() < .2) burst(m.x, m.y + .6, m.z, 1, ['#bfeaff'], .6, .8, .5, 0); if (!d.fly && !(m.hoehe > 0)) moveBody(m, 0, 0, dt); continue; }
    if (m.slow > 0) m.slow -= dt; if (m.wut > 0) m.wut -= dt; if (m.fest > 0) m.fest -= dt; if (m.flucht > 0) m.flucht -= dt; m.cd -= dt * (!d.boss && E === 'flink' ? 1.5 : 1); m.tm -= dt; gx = gz = 0; zK = (m.slow > 0 ? .55 : 1) * (E === 'flink' ? 1.45 : 1);
    let T = null, L = 1e9; for (const p of P) { const l = dist2(p, m) + Math.abs(p.y - m.y) * .7 - turmZug(p); if (l < L) { L = l; T = p; } } zielen(m, elBlind(m, T) ? null : T);
    if (d.foe && !d.boss && belagern(m, d, T, dt)) zielen(m, null);
    if (!d.foe || m.hp >= m.max && dlFreund(m.type)) { if (m.flee > 0) { m.flee -= dt; geh(m, m.wa, d.sp * 2.6); } else { if (m.tm <= 0) { m.tm = 2 + Math.random() * 4; m.walk = Math.random() < .5; m.wa = Math.random() * TAU; if (m.type === 'hase' && zL < 5 && T) { m.wa = zF + PI; m.walk = true; } } if (d.selten && T && zL < 9) { m.flee = 1.2; m.wa = zF + PI + Math.sin(G.t) * .5; } if (m.walk) geh(m, m.wa, d.sp); } if (H0(m.x + Math.sin(m.wa), m.z + Math.cos(m.wa)) < SEA + .6) m.wa += PI; }
    else if (d.boss) stepBoss(m, d, dt);
    else { wesen(m, d, dt, E === 'wild' ? 1.4 : 1); if (m.weg) { killMob(m, m.weg > 1); continue; } }
    m.kx *= Math.exp(-5 * dt); m.kz *= Math.exp(-5 * dt); m.v = Math.hypot(gx, gz);
    if (d.fly || m.hoehe > 0) { const nx = clamp(m.x + (gx + m.kx) * dt, 3, 253), nz = clamp(m.z + (gz + m.kz) * dt, 3, 253); if (D(nx, m.y + .5, nz) < 0) { const ox = m.x, oz = m.z; m.x = nx; m.z = nz; m.blocked = false; if (!(d.boss && m.hoehe > 2.6)) { wandStoss(m); if (m.blocked && wandZw(ox, m.y + .8, oz, m.x, m.y + .8, m.z)) { m.x = ox; m.z = oz; } } if (d.boss && unterDach(m.x, m.y, m.z) && !unterDach(ox, m.y, oz)) { m.x = ox; m.z = oz; } } const g = Math.max(d.boss ? groundAt(m, 1.5, 30) : terrainBelow(m.x, m.z, m.y + 1.5, 30), G.isl === 5 ? 1 : SEA); { const y1 = lerp(m.y, g + (m.hoehe ?? (d.ai === 'sturz' ? .8 : 1.1)), 1 - Math.exp(-(m.hr || 3) * dt)); if (G.isl !== 5 || y1 < m.y || D(m.x, y1 + 1.6, m.z) < 0) m.y = y1; } /* nicht durch die Höhlendecke */ m.ground = true; m.vy = 0; }
    else { const wat = inWater(m.x, m.y + .4, m.z), ox = m.x, oz = m.z; m.vy = wat ? lerp(m.vy, 1.5, .1) : m.vy - 19 * dt; moveBody(m, gx + m.kx, gz + m.kz, dt); if (m.v > .3 && !d.boss) hindernis(m, d, ox, oz, dt); }
    if (m.y < 1.2) killMob(m, false);
  }
}
// Baum oder Felswand im Weg: hüpfen, dann abwechselnd links und rechts herum
function hindernis(m, d, ox, oz, dt) { if (m.blocked && m.ground) { const q = m.wand; if (!q || q.y1 - m.y < 1.25 && (PIECE[q.p.t] || {}).k !== 'kante') { m.vy = 7; m.ground = false; } if (!d.foe) m.wa += 1.5; } const weit = Math.hypot(m.x - ox, m.z - oz); m.steck = weit < m.v * dt * .4 ? (m.steck || 0) + dt : Math.max(0, (m.steck || 0) - dt * 2); if (m.umt > 0) { if ((m.umt -= dt) <= 0) m.umw = 0; } else if (m.steck > .35) { m.steck = 0; m.ums = -(m.ums || 1); m.umw = m.ums * 1.25; m.umt = .9; m.verirrt = (m.verirrt || 0) + 1; } else if (weit > m.v * dt * .8) m.verirrt = Math.max(0, (m.verirrt || 0) - dt * .5); }

function mobVisual(dt) {
  const gast = !Net.isHost(), k = 1 - Math.exp(-11 * dt); for (const m of G.mobs.values()) {
    m.flash -= dt; if (gast && m.tx !== undefined) if (m.fl && G.gastT) FLUSS.lies(m.fl, G.gastT, m); else { m.x = lerp(m.x, m.tx, k); m.y = lerp(m.y, m.ty, k); m.z = lerp(m.z, m.tz, k); m.yaw = turn(m.yaw, m.tyaw, k); }
    m.o.root.position.set(m.x, m.y, m.z); m.o.root.rotation.y = m.yaw; animMob(m.o, m, dt, G.t); if (m.aura) m.aura.rotation.y = G.t * 2; const d = MOB[m.type]; if (d.foe && !d.boss) wesenBild(m, d, dt);
  } bmBild(dt); stepSterbende(dt); elBild();
}

// ---- Tiere im Stall: nur Anzeige, laufen um ihr Häuschen
const stalltiere = new Map(); function stepStall(dt) { const soll = new Set(); for (const p of St.pieces.values()) { if ((p.t !== 'stall' && p.t !== 'huehner') || !p.c || dist2(p, me) > 55) continue; for (let i = 0; i < p.c[0]; i++) { const k = p.id + i; soll.add(k); let a = stalltiere.get(k); if (!a) { a = { o: makeMob(p.t === 'stall' ? 'wolli' : 'huhn'), x: p.x + Math.cos(i * 2) * 1.8, z: p.z + 1.5 + i * .4, yaw: 0, t: 0, id: i, v: 0, st: 0, flash: 0 }; a.y = groundAt({ x: a.x, y: p.y + 1, z: a.z, r: .3 }, .2, 4); scene.add(a.o.root); stalltiere.set(k, a); } a.t -= dt; if (a.t <= 0) { a.t = 1.5 + Math.random() * 4; a.v = Math.random() < .5 ? .8 : 0; a.wa = Math.hypot(a.x - p.x, a.z - p.z) > 3.6 ? Math.atan2(p.x - a.x, p.z - a.z) : Math.random() * TAU; } if (a.v) { const x = a.x + Math.sin(a.wa) * a.v * dt, z = a.z + Math.cos(a.wa) * a.v * dt; let frei = true; boxesNear(x, z, .4, b => { if (x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35 && b.y1 > a.y + .3 && b.y0 < a.y + .8) frei = false; }); if (frei) { a.x = x; a.z = z; const y = terrainBelow(x, z, a.y + 1, 3); if (y > 0) a.y = y; } else a.t = 0; a.yaw = turn(a.yaw, a.wa, dt * 5); } a.o.root.position.set(a.x, a.y, a.z); a.o.root.rotation.y = a.yaw; animMob(a.o, a, dt, G.t); tierKleid(a, p, i); } } for (const [k, a] of stalltiere) if (!soll.has(k)) { scene.remove(a.o.root); stalltiere.delete(k); } }

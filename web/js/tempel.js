'use strict';
// ===============================================================
// Zwillingstempel: auf jeder Insel einer, je drei Räume Rätsel für zwei. Hier steht das Gerüst,
// die Räume selbst stehen in tempelraeume.js.
//
// Warum so gebaut: Der Tempel ist KEINE eigene Welt (dann müssten beide zusammen reisen, laden und
// speichern) und steht auch nicht im Gelände (dann könnte man graben, bauen, drüberfliegen, und er
// läge in alten Welten womöglich in einem Haus). Er schwebt in derselben Welt weit draußen bei
// x = 1400, wo es weder Boden noch Wasser noch Monster gibt. Es zählt allein der Ort der Figur
// (tpDrin): kein Zustand, der sich verheddern kann. Tod, Reise und Neuladen führen immer hinaus.
// Gespeichert wird nur in Gl: tp.f<i> gelöste Räume, tp.b<i> Belohnung, tp.o<i> Platz des Eingangs,
// tz.* Stellung der Rätsel. Was sich aus den Standorten ergibt (Platten, Tore), rechnet jeder selbst.
// ===============================================================
const TPX = 1400, TPY = 80, TPZ = 1400, TPH = 4.2;
const TEMPEL = {}; // Insel -> { n, ..., raeume: [f, f, f] }, siehe tempelraeume.js. Fehlt einer, gibt es ihn im Spiel nicht
const tpDrin = () => me.x > 900, tpStand = i => ((Gl.tp && Gl.tp['f' + i]) | 0), tpHat = i => !!(Gl.tp && Gl.tp['b' + i]), tpZ = (k, s) => { const v = Gl.tz && Gl.tz[k]; return v === undefined || v === null ? s : v; };
const tpAlle = () => { let n = 0; for (const i in TEMPEL) if (!tpHat(i)) return false; else n++; return n > 0; };
const tpMat = new THREE.MeshLambertMaterial({ vertexColors: true }), tpHell = new THREE.MeshBasicMaterial({ vertexColors: true }), tpGlut = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6a6a6a' });
const tpSchein = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const tpMatI = tpMat.clone(), tpStrahl = tpSchein.clone(); tpStrahl.opacity = .34; // eigene für Instanzen, sonst übersetzt die Grafikkarte ständig hin und her
let TP = null, tpTor = null, tpZu = 0; // gebauter Tempel, Eingang auf der Insel
const ZW = { an: false, folgt: false, h: null, x: 0, y: 0, z: 0, vy: 0, r: .3, h0: 1.6, yaw: 0, ground: false, v: 0 };

// ---- Zeichen: flach, aus der Ferne lesbar. Liegen in der xy-Ebene
const TPZEI = ['Kreis', 'Stern', 'Mond'], TPZFARBE = { Kreis: '#ff5f9a', Stern: '#ffb52e', Mond: '#3fc4d8', Herz: '#ff5d78' };
function tpZeichen(k, s = 1) {
  if (k === 'Kreis') return new THREE.TorusGeometry(.42 * s, .09 * s, 4, 18); if (k === 'Dreieck') return new THREE.TorusGeometry(.5 * s, .1 * s, 4, 3).rotateZ(PI / 2); if (k === 'Quadrat') return new THREE.TorusGeometry(.5 * s, .1 * s, 4, 4).rotateZ(PI / 4);
  if (k === 'Herz') return heartGeo(.5 * s); const f = new THREE.Shape(); if (k === 'Stern') for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = (i % 2 ? .24 : .58) * s; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  else { f.absarc(0, 0, .52 * s, .75, TAU - .75, false); f.absarc(.24 * s, 0, .4 * s, TAU - 1.05, 1.05, true); } return new THREE.ExtrudeGeometry(f, { depth: .1 * s, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -.05 * s);
}

// ---- Baumeister: ein Raum, eigene Koordinaten (x von -9 bis 9, z ab 0, Boden bei 0)
const _tpb = { id: 'fest', t: '', fest: true };
function tpRaum(T, nr, z0, L) {
  const r = rng(nr * 77 + 5), wahlF = l => l[r() * l.length | 0], g = new THREE.Group(); g.position.set(TPX, TPY, TPZ + z0);
  const K = { T, nr, z0, L, g, P: [], Q: [], S: [], el: [], dinge: [], start: {}, sx: 0, sz: 3.2, r, step: null,
    key: k => T.i + 'abc'[nr] + k, wert: k => tpZ(K.key(k), K.start[k]), setz: (k, v) => gl('tz.' + K.key(k), v), fertig: () => tpStand(T.i) > nr,
    box(x0, y0, z1, x1, y1, z2) { const b = { x0: x0 + TPX, x1: x1 + TPX, y0: y0 + TPY, y1: y1 + TPY, z0: z1 + z0 + TPZ, z1: z2 + z0 + TPZ, p: _tpb }; for (let a = Math.floor(b.x0) >> 2; a <= Math.floor(b.x1) >> 2; a++) for (let c = Math.floor(b.z0) >> 2; c <= Math.floor(b.z1) >> 2; c++) { const k = a + c * 1000; (bgrid.get(k) || bgrid.set(k, []).get(k)).push(b); } return b; },
    st: (geo, c, m) => K.P.push([geo, c, m]), gl: (geo, c, m) => K.Q.push([geo, c, m]), sch: (geo, c, m) => K.S.push([geo, c, m]),
    boden(x0, z1, x1, z2, y = 0) { // Platten mit Fugen, darunter Fels, der ins Leere hängt
      K.box(x0, y - 3, z1, x1, y, z2).tpF = 1; const nx = Math.max(1, Math.round((x1 - x0) / 2)), nz = Math.max(1, Math.round((z2 - z1) / 2)), w = (x1 - x0) / nx, d = (z2 - z1) / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) K.st(box(w - .07, .3, d - .07), wahlF(T.boden), at(x0 + (i + .5) * w, y - .15 - (r() < .15 ? .025 : 0), z1 + (j + .5) * d)); K.st(box(x1 - x0 - .1, .5, z2 - z1 - .1), T.fuge, at((x0 + x1) / 2, y - .36, (z1 + z2) / 2));
      K.st(lumpy(new THREE.CylinderGeometry(.72, .38, 1, 8, 2).rotateY(PI / 8), .12, nr + 3), T.fels, at((x0 + x1) / 2, y - 3, (z1 + z2) / 2, 0, 0, 0, (x1 - x0) * .7, 5, (z2 - z1) * .7)); },
    wand(x0, z1, x1, z2, o = {}) { // Mauer aus großen Quadern. Nach oben ist sie unsichtbar endlos, damit niemand darüberkommt
      const H = o.h || TPH, y = o.y || 0; K.box(x0, y - 1, z1, x1, y + 40, z2); const quer = x1 - x0 > z2 - z1, Lg = quer ? x1 - x0 : z2 - z1, D = quer ? z2 - z1 : x1 - x0, mx = (x0 + x1) / 2, mz = (z1 + z2) / 2, R = Math.max(2, Math.round(H / 1.4)), hh = H / R;
      const Q = (a, yy, l, h, d, c) => K.st(quer ? box(l, h, d) : box(d, h, l), c, quer ? at(x0 + a, y + yy, mz) : at(mx, y + yy, z1 + a));
      for (let k = 0; k < R; k++) { const n = Math.max(1, Math.round(Lg / 2.3)), w = Lg / n, vs = k % 2 && n > 1 ? w / 2 : 0; for (let i = 0; i < n + (vs ? 1 : 0); i++) { let a = i * w - vs, b = a + w; a = Math.max(0, a); b = Math.min(Lg, b); if (b - a < .1) continue; Q((a + b) / 2, (k + .5) * hh, b - a - .05, hh - .05, D - (r() < .3 ? .1 : .02), wahlF(T.wand)); } }
      Q(Lg / 2, H / 2, Lg - .1, H - .1, D - .16, T.fuge); Q(Lg / 2, H + .12, Lg + .1, .26, D + .24, T.sims); if (T.oben && !o.kahl) for (let a = 1 + r() * 2; a < Lg - .6; a += 1.6 + r() * 3.4) T.oben(K, quer ? x0 + a : mx, y + H + .2, quer ? mz : z1 + a, quer, D, r); },
    // Quermauer mit Durchgängen: [[x, breite], ...]
    quer(z, L1, o = {}) { let a = o.x0 ?? -9; const e = o.x1 ?? 9; for (const [x, w] of [...L1].sort((p, q) => p[0] - q[0])) { if (x - w / 2 - a > .2) K.wand(a, z - .4, x - w / 2, z + .4, o); K.st(box(w + .1, .55, .82), T.sims, at(x, 3.25, z)); K.st(box(w - .1, TPH - 3.5, .7), T.wand[0], at(x, (TPH + 3.5) / 2, z)); K.box(x - w / 2, 3, z - .4, x + w / 2, 40, z + .4); for (const s of [-1, 1]) K.st(box(.22, 3, .95), T.sims, at(x + s * (w / 2 + .02), 1.5, z)); a = x + w / 2; } if (e - a > .2) K.wand(a, z - .4, e, z + .4, o); },
    laengs(x, z1, z2, L1, o = {}) { let a = z1; for (const [z, w] of L1) { if (z - w / 2 - a > .2) K.wand(x - .4, a, x + .4, z - w / 2, o); K.st(box(.82, .55, w + .1), T.sims, at(x, 3.25, z)); K.st(box(.7, TPH - 3.5, w - .1), T.wand[0], at(x, (TPH + 3.5) / 2, z)); K.box(x - .4, 3, z - w / 2, x + .4, 40, z + w / 2); for (const s of [-1, 1]) K.st(box(.95, 3, .22), T.sims, at(x, 1.5, z + s * (w / 2 + .02))); a = z + w / 2; } if (z2 - a > .2) K.wand(x - .4, a, x + .4, z2, o); },
    saeule(x, z, h = 5, c) { K.box(x - .45, -1, z - .45, x + .45, 40, z + .45); K.st(cyl(.62, .7, .4, 8), T.sims, at(x, .2, z)); K.st(cyl(.4, .5, h - .8, 8), c || wahlF(T.wand), at(x, h / 2, z)); K.st(cyl(.68, .45, .45, 8), T.sims, at(x, h - .2, z)); K.gl(ico(.2, 0), T.glanz, at(x, h + .28, z)); },
    netz(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; },
    // Druckplatte: an, solange jemand darauf steht. zei: Zeichen darauf
    platte(x, z, o = {}) { const w = o.w || .95, e = { typ: 'platte', x, z, w, an: false, war: false, wer: null, zei: o.zei }; K.st(cyl(w + .28, w + .36, .14, 8), T.sims, at(x, .05, z, 0, PI / 8)); const k = 'pl' + w + (o.zei || '') + T.i, L1 = [[cyl(w, w + .06, .2, 8).rotateY(PI / 8), T.akzent]]; if (o.zei) { L1[0][1] = '#fff6ec'; L1.push([tpZeichen(o.zei, .95), TPZFARBE[o.zei], at(0, .13, 0, -PI / 2, 0, PI)]); } else L1.push([new THREE.TorusGeometry(w * .62, .05, 4, 16).rotateX(PI / 2), '#fff8ec', at(0, .1, 0)]); e.m = K.netz(TP.geo[k] = TP.geo[k] || merge(L1, true), tpMat, x, .16, z); e.m.receiveShadow = true; e.y = .16; K.el.push(e); return e; },
    // Fallgatter: hebt sich, solange e.auf wahr ist. Fällt nie auf jemanden: Wer darunter steht, stützt es (das ist Regel, kein Versehen)
    tor(x, z, w = 2.4, o = {}) { const e = { typ: 'tor', x, z, w, auf: false, a: 0, dreh: !!o.dreh, haelt: false }; e.box = o.dreh ? K.box(x - .22, -1, z - w / 2, x + .22, 40, z + w / 2) : K.box(x - w / 2, -1, z - .22, x + w / 2, 40, z + .22); e.oben = e.box.y1; const L1 = [], fb = o.inv ? T.torInv : T.tor, n = Math.round(w / .4); for (let i = 0; i < n; i++) L1.push([box(w / n - .16, 2.95, .16), fb[i % fb.length], at(-w / 2 + (i + .5) * w / n, 1.5, 0)], [cone(.1, .26, 4), fb[0], at(-w / 2 + (i + .5) * w / n, .02, 0, PI)]); for (const y of [.55, 1.5, 2.5, 2.92]) L1.push([box(w - .04, .16, .24), o.inv ? '#5b4a6a' : T.sims, at(0, y, 0)]);
      if (o.zei) L1.push([cyl(.74, .74, .3, 10).rotateX(PI / 2), o.inv ? '#3f3350' : '#fff6ec', at(0, 1.55, 0)]); else L1.push([cyl(.55, .55, .3, 10).rotateX(PI / 2), T.akzent, at(0, 1.55, 0)]); e.m = K.netz(merge(L1, true), tpMat, x, 0, z); if (o.dreh) e.m.rotation.y = PI / 2; e.m.castShadow = true; const zg = merge([[tpZeichen(o.zei || 'Herz', o.zei ? .86 : .62), o.zei ? TPZFARBE[o.zei] : '#fff8ec', at(0, 0, .19)], [tpZeichen(o.zei || 'Herz', o.zei ? .86 : .62), o.zei ? TPZFARBE[o.zei] : '#fff8ec', at(0, 0, -.19, 0, PI)]], true); const zm = new THREE.Mesh(zg, tpHell); zm.position.y = 1.55; e.m.add(zm); K.el.push(e); return e; },
    // Brücke: trägt nur, solange e.da wahr ist
    bruecke(x0, z1, x1, z2) { const e = { typ: 'bruecke', da: false, a: 0, x: (x0 + x1) / 2, z: (z1 + z2) / 2, box: K.box(x0, -.5, z1, x1, 0, z2) }; e.y0 = e.box.y0; e.y1 = e.box.y1; const L1 = [], n = Math.round((z2 - z1) / 1.1), d = (z2 - z1) / n; for (let i = 0; i < n; i++) L1.push([box(x1 - x0 - .1, .26, d - .12), T.boden[i % T.boden.length], at(0, -.13, z1 - e.z + (i + .5) * d)], [box(x1 - x0 - .5, .08, .12), T.glanz, at(0, .01, z1 - e.z + (i + .5) * d)]); e.m = K.netz(merge(L1, true), tpGlut, e.x, 0, e.z); e.m.receiveShadow = true; K.el.push(e); return e; },
    ding(x, z, n, tu, rr = 2.3, y = 0) { const d = { x: TPX + x, y: TPY + y, z: TPZ + z0 + z, n, tu, rr }; K.dinge.push(d); return d; },
    tafel(x, z, L1, dreh = 0) { K.box(x - .5, -1, z - .3, x + .5, 1.3, z + .3); K.st(box(1.25, .2, .6), T.sims, at(x, .1, z, 0, dreh)); K.st(lumpy(box(1.05, 1.35, .3, 2, 2, 1), .05, 4), T.wand[1], at(x, .85, z, 0, dreh)); for (let i = 0; i < 4; i++) K.gl(box(.62 - (i === 3 ? .25 : 0), .05, .03), T.glanz, at(x - Math.sin(dreh) * .17 * 1, 1.18 - i * .2, z - Math.cos(dreh) * .17, 0, dreh)); K.ding(x, z, 'Inschrift', () => UI.rede('', L1)); },
    fertigBau() { const M = (L1, m, s) => { if (!L1.length) return; const o = new THREE.Mesh(merge(L1, true), m); o.castShadow = o.receiveShadow = !!s; g.add(o); }; M(K.P, tpMat, 1); M(K.Q, tpHell); M(K.S, tpSchein); K.P = K.Q = K.S = null; TP.g.add(g); }
  }; return K;
}

// Was in jedem Raum gleich ist: Außenmauern, Ausgangstor, Weg nach draußen, Glocke zum Zurücksetzen, Sockel des Steinzwillings
function tpHuelle(K) {
  const { T, L, nr } = K, s = K.spalt || []; // spalt: Bereiche ohne Boden [z0, z1]
  let a = 0; for (const [p, q] of s) { K.boden(-9, a, 9, p); a = q; } K.boden(-9, a, 9, L); for (const x of [-9.8, 9]) K.wand(x, -.4, x + .8, L + .4); if (nr === 0) K.wand(-9, -.8, 9, 0); K.quer(L, [[0, 2.8]]); K.aus = K.tor(0, L, 2.8);
  // Ausgang ins Freie
  K.st(new THREE.TorusGeometry(1.05, .2, 6, 9), T.sims, at(-7.6, 1.25, .75)); K.sch(new THREE.CircleGeometry(.98, 18), T.glanz, at(-7.6, 1.25, .75)); K.ding(-7.6, .9, 'Hinaus', tpRaus, 2.2); K.box(-8.7, -1, .4, -6.5, 2.4, .75);
  if (nr < 3) { // Glocke
    for (const x of [6.7, 8.5]) K.st(box(.18, 2.4, .18), T.sims, at(x, 1.2, .8)); K.st(box(2.1, .2, .24), T.sims, at(7.6, 2.45, .8)); K.box(6.6, -1, .5, 8.6, 2.6, .9); const m = K.glocke = K.netz(merge([[cyl(.22, .5, .75, 8), '#ffc84a', at(0, -.5, 0)], [cyl(.56, .56, .1, 8), '#d99a2a', at(0, -.9, 0)], [ico(.13, 0), '#8a5a20', at(0, -1.02, 0)]], true), tpMat, 7.6, 2.35, .8); m.castShadow = true; K.ding(7.6, .9, 'Glocke', () => tpGlocke(K), 2.2);
    K.st(cyl(.62, .74, .42, 8), T.sims, at(4.9, .21, 1)); K.box(4.3, -1, .4, 5.5, .42, 1.6); K.sockel = K.ding(4.9, 1, 'Steinzwilling', () => tpRuf(), 2.4, .4);
  }
}
const _tpA = [[-7.6, 1.25, .75], [4.9, .6, 1]];

function tpBaue() { // legt alles an. Passiert einmal beim Hineingehen, hinter der Blende
  tpWeg(); const T = TEMPEL[G.isl]; if (!T) return; T.i = G.isl; TP = { T, wk: G.wk, R: [], geo: {}, g: new THREE.Group(), stand: tpStand(G.isl), stab: null, sicher: null, fall: -99 }; let z = 0;
  for (let i = 0; i < 4; i++) { const f = i < 3 ? T.raeume[i] : tpSchrein, K = tpRaum(T, i, z, f.L); if (i === 3) K.start = {}; f(K); K.fertigBau(); K.nr = i; TP.R.push(K); z += K.L; }
  TP.ende = z; const r = rng(99 + G.isl), W1 = []; // Wolkenmeer und schwebende Felsen rundherum
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 26 + r() * 120, s = 7 + r() * 13; W1.push([lumpy(ico(1, 1), .25, i), mix(T.wolke[0], T.wolke[1], r()), at(TPX + Math.sin(a) * d * .9, TPY - 15 - r() * 9 - d * .05, TPZ + z / 2 + Math.cos(a) * (d + z * .32), 0, r() * 6, 0, s, s * .32, s)]); }
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, d = 19 + r() * 24, h = -6 + r() * 11, q = 1.6 + r() * 3, x = TPX + s * d, y = TPY + h, zz = TPZ - 8 + i / 8 * (z + 14); W1.push([lumpy(new THREE.CylinderGeometry(1, .25, 1.5, 7, 2), .2, i), T.fels, at(x, y - q * .75, zz, 0, r() * 6, 0, q, q, q)], [lumpy(cyl(1.04, .95, .22, 7), .12, i + 9), T.gras, at(x, y, zz, 0, 0, 0, q, q, q)]); if (T.insel) T.insel(W1, x, y + .1 * q, zz, q, r, i); }
  const m = new THREE.Mesh(merge(W1, true), tpMat); m.frustumCulled = false; TP.g.add(m); if (T.schmuck) T.schmuck(TP.g, z); scene.add(TP.g);
}
function tpWeg() { if (!TP) return; const mein = new Set([tpMat, tpHell, tpGlut, tpSchein, tpMatI, tpStrahl]); scene.remove(TP.g); TP.g.traverse(o => { if (o.geometry && !o.userData.fremd) o.geometry.dispose(); if (o.material && !o.userData.fremd && !mein.has(o.material) && !Object.values(tpMats).includes(o.material)) o.material.dispose(); }); for (const [k, l] of bgrid) if (k % 1000 >= 225 && k >= 225000) bgrid.delete(k); if (ZW.h) { figurWeg(ZW.h); ZW.h = null; } ZW.an = ZW.folgt = false; TP = null; }
const tpMats = { an: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a6a3a' }) };

// Letzter Raum: das Andenken
function tpSchrein(K) {
  const { T } = K; K.spalt = []; tpHuelle(K); K.aus.fest = 1; K.st(cyl(2.6, 2.9, .3, 10), T.sims, at(0, .15, 7.5)); K.box(-2.3, -1, 5.2, 2.3, .3, 9.8); K.st(cyl(.5, .7, 1, 8), T.wand[0], at(0, .8, 7.5)); K.st(cyl(.72, .5, .2, 8), T.sims, at(0, 1.35, 7.5)); K.box(-.6, -1, 6.9, .6, 1.45, 8.1);
  for (const [x, z] of [[-5, 4], [5, 4], [-5, 10.5], [5, 10.5]]) K.saeule(x, z, 5.4); K.herz = K.netz(merge([[heartGeo(.42), '#ff5d78'], [heartGeo(.3), T.glanz, at(0, .03, .09)]], true), tpGlut, 0, 2.1, 7.5);
  K.ding(0, 7.5, T.gabe[0], () => { if (tpHat(T.i)) return UI.rede('', [T.gabe[1]]); gl('tp.b' + T.i, 1); Net.send({ k: 'tpgabe', i: T.i }); tpGabe(T.i); }, 3.7, .3); K.tafel(-3.6, 12.2, T.schluss, PI); K.step = () => { K.aus.auf = false; K.herz.rotation.y = G.t * .9; K.herz.position.y = 2.1 + Math.sin(G.t * 1.8) * .1; leuchte(TPX, TPY + K.herz.position.y, K.herz.position.z + TPZ + K.z0, '#ff7a90', 5, .5); };
}
tpSchrein.L = 14;
function tpGabe(i) { const g = TEMPEL[i].gabe; UI.gross(g[0], g[1]); Klang.play('sieg'); heartsAt(me.x, me.y + 1.6, me.z, 14); G.saveIn = .4; if (Net.isHost()) { addXp(120 * mult().xp); muenzen(150 + 120 * i); } setTimeout(() => { if (!tpAlle()) return; UI.gross(TPALLE[0], TPALLE[1]); Klang.play('sieg'); heartsAt(me.x, me.y + 1.6, me.z, 22); }, 5200); }
Net.on('tpgabe', m => { if (TEMPEL[m.i]) tpGabe(m.i | 0); });
const TPALLE = ['Herzband', 'Zwischen euch leuchtet, was euch verbindet'];

// ---- Hinein, hinaus, zurück an den Anfang
function tpRein() {
  if (TP && TP.geht || !TEMPEL[G.isl]) return; if (me.down || me.dead || G.reist || G.ev || G.lauf || [...G.mobs.values()].some(m => MOB[m.type].boss)) return UI.nein(); if (me.reit || me.mit) absitzen(); const wk = G.wk; UI.blende(true); Klang.play('wusch'); G.build = -1; me.hk = null; me.an = null; UI.drill(false); me.em = 0;
  setTimeout(() => { try { if (G.wk === wk && G.state === 'spiel' && !me.down && !me.dead) { if (!TP) tpBaue(); tpHin(Math.min(tpStand(G.isl), 3)); if (tpStand(G.isl) < 1 && !tpDrinnenErst) { tpDrinnenErst = 1; UI.gross(TEMPEL[G.isl].n, ''); } } } catch (e) { console.warn(e); tpRausSofort(); } UI.blende(false); }, 480);
}
let tpDrinnenErst = 0;
function tpSetz(x, y, z, yaw = 0) { Object.assign(me, { x, y, z, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, roll: 0, fall: y, hk: null, ground: false, inv2: Math.max(me.inv2, 1), camS: 3 }); me.yaw = me.face = yaw; me.pitch = -.16; frei0.x = x; frei0.y = y; frei0.z = z; frei0.t = 0; }
function tpHin(nr) { const K = TP.R[nr]; TP.sicher = null; ZW.an = false; tpSetz(TPX + K.sx + (Net.isHost() ? -.9 : .9), TPY + .05, TPZ + K.z0 + K.sz); }
function tpRausSofort() { const o = tpTor || W.spawn, a = tpTor ? tpTor.a : 0; tpSetz(o.x + Math.sin(a) * 2.6, 0, o.z + Math.cos(a) * 2.6, a); me.y = me.fall = frei0.y = (surfaceY(me.x, me.z) > 0 ? surfaceY(me.x, me.z) : o.y) + .3; }
function tpRaus() { if (TP && TP.geht) return; UI.blende(true); Klang.play('wusch'); if (TP) TP.geht = 1; setTimeout(() => { if (TP) TP.geht = 0; if (tpDrin()) tpRausSofort(); UI.blende(false); }, 450); }
const tpRaumVon = b => { if (!TP) return null; const z = b.z - TPZ; for (const K of TP.R) if (z < K.z0 + K.L) return K; return TP.R[3]; };
// Glocke: dieser Raum fängt für beide von vorn an. Ist er gelöst, klingt sie nur
function tpGlocke(K) { K.gs = 1; Klang.play('gong'); Klang.play('muenze'); if (K.fertig()) return; Net.send({ k: 'tpneu', i: K.T.i, r: K.nr }); for (const k in K.start) if (K.wert(k) !== K.start[k]) K.setz(k, K.start[k]); tpNeuHier(K); }
function tpNeuHier(K) { if (K.neu) K.neu(); if (tpDrin() && tpRaumVon(me) === K) { burst(me.x, me.y + 1, me.z, 18, [K.T.glanz, '#fff'], 3, 1, 1, 0); tpHin(K.nr); burst(me.x, me.y + 1, me.z, 18, [K.T.glanz, '#fff'], 3, 1, 1, 0); } }
Net.on('tpneu', m => { if (!TP || TP.T.i !== m.i || !TP.R[m.r]) return; TP.R[m.r].gs = 1; Klang.play('gong'); tpNeuHier(TP.R[m.r]); });

// ---- Der Steinzwilling: nur solange niemand sonst da ist. Er steht neben einem und geht jeden Schritt mit, bis man ihn abstellt
const tpAllein = () => { for (const p of Net.others()) if (p.presence.sp && !p.presence.hid && p.presence.s === G.wk) return false; return true; };
function tpRuf() { // rufen oder stehen lassen
  if (!TP || !tpAllein()) return UI.nein(); const K = tpRaumVon(me); if (!K || K.nr > 2) return UI.nein(); if (ZW.an && ZW.folgt) { ZW.folgt = false; ZW.vx = ZW.vz = 0; Klang.play('stein'); burst(ZW.x, ZW.y + .1, ZW.z, 8, ['#a5a2b4', '#8f8ca0'], 1.6, .8); return; }
  if (!ZW.h) { ZW.h = heroVon({ c: me.color, hr: me.hair, hu: me.hutAn }); ZW.h.mat.vertexColors = false; ZW.h.mat.color.set('#a9a4b8'); ZW.h.mat.needsUpdate = true; TP.g.add(ZW.h.root); }
  const war = ZW.an; if (war) burst(ZW.x, ZW.y + 1, ZW.z, 14, ['#a5a2b4', '#8f8ca0', K.T.glanz], 2.4, 1); ZW.an = ZW.folgt = true; ZW.vy = 0; ZW.lx = me.x; ZW.lz = me.z; {
    const c = Math.cos(me.yaw), s = Math.sin(me.yaw); ZW.x = me.x; ZW.z = me.z; ZW.y = me.y + .02; for (const q of [-1, 1]) { const X = me.x + c * q, Z = me.z - s * q; if (groundAt({ x: X, y: me.y, z: Z, r: .3 }, .6, 1) > 0 && !wandZw2(me.x, me.z, X, Z)) { ZW.x = X; ZW.z = Z; break; } } }
  ZW.yaw = me.face; Klang.play('stein'); Klang.play('herz'); burst(ZW.x, ZW.y + 1, ZW.z, 22, ['#a5a2b4', '#8f8ca0', K.T.glanz], 2.6, 1.1);
}
// wandZw übergeht feste Bauten, hier zählen genau die
function wandZw2(ax, az, bx, bz) { let w = false; boxesNear((ax + bx) / 2, (az + bz) / 2, .2, b => { if (b.y1 > me.y + .6 && b.y0 < me.y + 1.4) w = true; }); return w; }
function tpZwilling(dt) {
  if (ZW.an && (!tpAllein() || !tpDrin() || me.down || me.dead)) { ZW.an = false; burst(ZW.x, ZW.y + 1, ZW.z, 20, ['#a5a2b4', '#8f8ca0'], 2.4, 1); if (tpDrin()) Klang.play('stein'); } if (!ZW.h) return; ZW.h.root.visible = ZW.an; if (!ZW.an) return;
  const dx = me.x - ZW.lx, dz = me.z - ZW.lz; ZW.lx = me.x; ZW.lz = me.z; let vx = 0, vz = 0; if (ZW.folgt && Math.hypot(dx, dz) < 1.2) { vx = dx / dt; vz = dz / dt; if (me.vy > 3 && ZW.ground && !me.ground) ZW.vy = me.vy; }
  ZW.vy = Math.max(-20, ZW.vy - 19 * dt); const b = ZW; b.h1 = b.h; b.h = 1.6; const ox = b.x, oz = b.z, KZ = tpRaumVon(b); if (KZ.traegt) KZ.traegt(ZW); moveBody(b, vx, vz, dt); if (KZ.traegt) KZ.traegt(me); b.h = b.h1; b.v = lerp(b.v, Math.hypot(b.x - ox, b.z - oz) / dt, .3); if (b.y < TPY - 6) { ZW.an = false; Klang.play('stein'); return; } if (Math.hypot(vx, vz) > .6) b.yaw = turn(b.yaw, Math.atan2(vx, vz), dt * 11);
  b.sw = ZW.folgt && me.sw > 0 ? me.sw : 0; animHero(b.h, { v: b.v < .3 ? 0 : b.v, pitch: 0, sw: b.sw, slot: '', air: !b.ground && b.vy > 0 }, dt, ZW.folgt ? G.t : 0); b.h.root.position.set(b.x, b.y, b.z); b.h.root.rotation.y = b.yaw;
}

// ---- Wer steht wo: ich, der andere, der Zwilling
const tpK = []; let tpKn = 0; function tpKoerper() { tpKn = 0; if (!me.down && !me.dead) tpK[tpKn++] = me; for (const h of G.heroes.values()) if (h.x > 900 && !h.pres.d) tpK[tpKn++] = h; if (ZW.an) tpK[tpKn++] = ZW; tpK.length = tpKn; }
const tpAuf = (K, x, z, w) => { for (let i = 0; i < tpKn; i++) { const b = tpK[i]; if (Math.abs(b.x - TPX - x) < w && Math.abs(b.z - TPZ - K.z0 - z) < w && Math.abs(b.y - TPY) < .8) return b; } return null; };
const tpZahl = (K, f) => { let n = 0; for (let i = 0; i < tpKn; i++) { const b = tpK[i]; if (Math.abs(b.y - TPY) < 1.5 && f(b.x - TPX, b.z - TPZ - K.z0)) n++; } return n; };
const tpTon = (n, d = 0, v = .55) => Klang.note && Klang.c && Klang.note('klavier', n, 0, .9, v / (1 + d * .1)); // Tonleiter ohne schiefe Töne
const TPTON = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
function tpLoese(K) { if (K.fertig()) return; gl('tp.f' + K.T.i, K.nr + 1, 2); }
const tpT0 = K => K.T;
// Steht jemand im Durchgang? Dann stützt er das Gatter
function tpUnter(K, e) { for (let i = 0; i < tpKn; i++) { const b = tpK[i], a = Math.abs(b.x - TPX - e.x), c = Math.abs(b.z - TPZ - K.z0 - e.z); if ((e.dreh ? c : a) < e.w / 2 + .1 && (e.dreh ? a : c) < .8) return true; } return false; }
function tpTeile(K, dt, alt) { const o = K.fertig(), kk = 1 - Math.exp(-9 * dt);
  for (let i = 0; i < K.el.length; i++) { const e = K.el[i];
    if (e.typ === 'platte') { e.wer = tpAuf(K, e.x, e.z, e.w); e.an = !!e.wer; if (e.an !== e.war) { e.war = e.an; if (alt) { const d = Math.hypot(e.x + TPX - me.x, e.z + TPZ + K.z0 - me.z); Klang.play('stein', d); if (e.an) tpTon(TPTON[(i * 3) % 7], d); } } const gl1 = e.an || e.leucht; e.m.material = gl1 ? tpMats.an : tpMat; e.y = lerp(e.y, e.an ? .06 : .16, kk); e.m.position.y = e.y; if (gl1) leuchte(TPX + e.x, TPY + .4, TPZ + K.z0 + e.z, K.T.glanz, 3.2, .5); }
    else if (e.typ === 'tor') { const will = e === K.aus && !e.fest ? o : e.auf || o && !e.fest; e.haelt = !will && e.a > .3 && tpUnter(K, e); const auf = will || e.haelt, d = Math.hypot(e.x + TPX - me.x, e.z + TPZ + K.z0 - me.z); if (auf !== e.w0) { if (e.w0 !== undefined && alt) Klang.play(auf ? 'truhe' : 'bumm', auf ? d : d + 14); e.w0 = auf; } if (e.haelt && !e.h0 && alt) { Klang.play('stein', d); burst(TPX + e.x, TPY + 2, TPZ + K.z0 + e.z, 10, [tpT0(K).glanz, '#d8d0dc'], 1.6, .8); } e.h0 = e.haelt;
      const ziel = e.haelt ? .64 : auf ? 1 : 0; e.a = e.a < ziel ? Math.min(ziel, e.a + dt * 2.4) : Math.max(ziel, e.a - dt * (e.haelt ? 2 : 4)); e.box.y1 = auf && e.a > .55 ? TPY - 50 : e.oben; e.m.position.y = e.a * 3.05 + (e.haelt ? Math.sin(G.t * 31) * .012 : 0); }
    else if (e.typ === 'bruecke') { const da = e.da || o; if (da !== e.w0) { e.w0 = da; if (alt) Klang.play(da ? 'wusch' : 'stein', Math.hypot(e.x + TPX - me.x, e.z + TPZ + K.z0 - me.z)); } e.a = lerp(e.a, da ? 1 : 0, 1 - Math.exp(-(da ? 7 : 3) * dt)); const s = da || e.a > .7; e.box.y0 = s ? e.y0 : TPY - 60; e.box.y1 = s ? e.y1 : TPY - 59; e.m.position.y = (e.a - 1) * 7; e.m.visible = e.a > .02; }
  }
}

// ---- Jedes Bild
function stepTempel(dt) {
  tpEingang(dt); if (!tpDrin()) { if (TP && (tpZu += dt) > 2.5) tpWeg(); else if (TP) tpZwilling(dt); if (tpWar) { tpWar = false; document.body.classList.remove('imtempel'); me.dj = 0; if (Klang.szene === tpSzene) Klang.szene = null; } tpGaben(dt); return; }
  tpZu = 0; const boden = me.ground && G.onBox && G.onBox.tpF; if (!TEMPEL[G.isl]) return tpRausSofort(); if (!TP || TP.wk !== G.wk) tpBaue(); if (!tpWar) { tpWar = true; document.body.classList.add('imtempel'); } const T = TP.T; tpSzene = T.musik || null; if (!Klang.szene && tpSzene) Klang.szene = tpSzene;
  // Schwere Luft: hier hilft nur Laufen. Kein Doppelsprung, kein Gleiter, kein Haken, keine großen Sätze
  if (!me.ground) me.dj = 99; if (me.vy > 5.4) me.vy = 5.4; me.glide = false; me.hk = null; if (G.build >= 0) G.build = -1; const kl = Math.hypot(me.kx, me.kz); if (kl > 4) { me.kx *= 4 / kl; me.kz *= 4 / kl; } if (me.reit) { me.reit = null; me.em = 0; }
  if (boden) { const s = TP.sicher || (TP.sicher = { x: 0, z: 0 }); s.x = me.x; s.z = me.z; }
  if (me.y < TPY - 5) { Klang.play('nein'); const K = tpRaumVon(me), s = TP.sicher; if (!s || G.t - TP.fall < 9) tpHin(K.nr); else { tpSetz(s.x, TPY + .1, s.z, me.yaw); } TP.fall = G.t; burst(me.x, me.y + 1, me.z, 20, [T.glanz, '#fff'], 3, 1, 1, 0); }
  if (me.z < TPZ - 3 || me.z > TPZ + TP.ende + 3 || Math.abs(me.x - TPX) > 13 || me.y > TPY + 30) tpHin(0); // darf nie passieren
  tpZwilling(dt); tpKoerper(); const hier = tpRaumVon(me), st1 = tpStand(T.i);
  for (const K of TP.R) { const nah = Math.abs(K.nr - hier.nr) < 2; if (K.g.visible !== nah) K.g.visible = nah; if (!nah) continue; tpTeile(K, dt, K === hier); if (K.step) K.step(dt, K.fertig()); if (K.glocke) { K.gs = Math.max(0, (K.gs || 0) - dt * .5); K.glocke.rotation.z = Math.sin(G.t * 9) * K.gs * .7; } if (K === hier) { leuchte(TPX - 7.6, TPY + 1.3, TPZ + K.z0 + .8, T.glanz, 3.5, .35); if (K.sockel && !ZW.an && tpAllein()) leuchte(K.sockel.x, TPY + 1, K.sockel.z, '#c9c4d8', 3, .3 + Math.sin(G.t * 2) * .1); } }
  if (st1 > TP.stand) { TP.stand = st1; Klang.play('perfekt'); Klang.play('quest'); G.shake = Math.max(G.shake, .25); const K = TP.R[st1 - 1]; burst(TPX, TPY + 2, TPZ + K.z0 + K.L - 1, 50, [T.glanz, '#fff', T.akzent], 5, 1.5, 3, 3); heartsAt(me.x, me.y + 1.8, me.z, 8); G.saveIn = Math.min(G.saveIn ?? 9, .8); } else TP.stand = st1;
  if (T.luft && Math.random() < dt * T.luft[2]) burst(me.x + (Math.random() - .5) * 16, me.y + T.luft[3], me.z + (Math.random() - .3) * 16, 1, T.luft[0], .5, .9, 0, T.luft[1]);
}
let tpWar = false, tpSzene = null;
// Eigenes Licht: überschreibt nach updateSky, was der Tag gerade vorgibt
const _tpC = {}, tpC = c => _tpC[c] || (_tpC[c] = C(c).clone());
function tpLicht() {
  if (!tpDrin() || !TP) return; const L = TP.T.licht, u = skyMat.uniforms; u.top.value.copy(tpC(L.top)); u.mid.value.copy(tpC(L.mid)); u.hor.value.copy(tpC(L.hor)); u.warm.value.copy(tpC(L.warm)); u.night.value = L.nacht || 0; u.truebe.value = 0; u.sc.value.copy(tpC(L.sonne)); sunL.color.copy(tpC(L.sonne)); sunL.intensity = L.si; hemi.color.copy(tpC(L.h1)); hemi.groundColor.copy(tpC(L.h2)); hemi.intensity = L.hi;
  sunDir.set(L.sd[0], L.sd[1], L.sd[2]).normalize(); u.sd.value.copy(sunDir); sunL.position.copy(sunL.target.position).addScaledVector(sunDir, 95); sunL.shadow.autoUpdate = true; scene.fog.color.copy(tpC(L.hor)); scene.fog.near = L.fog[0]; scene.fog.far = L.fog[1]; OU.uOWarm.value.copy(tpC(L.warm)); OU.uODunst.value.set(0, 1, 0); OU.uOFuell.value.copy(tpC(L.h1)).multiplyScalar(L.fuell ?? .1); OU.uOTief.value.set('#ffffff'); OU.uOHoch.value.set('#ffffff'); OU.uOSat.value = 1.08; OU.uOSonne.value.copy(sunDir); OU.uOLv.value.copy(sunDir).transformDirection(cam.matrixWorldInverse); OU.uOGegen.value.copy(sunL.color).multiplyScalar(L.si * .08);
  clouds.visible = ferne.visible = false; dome.visible = true; wx.visible = false; uFig.fill.value = .22; uFig.rand.value.copy(tpC(L.hor)).multiplyScalar(.4);
}
function tpZiele(f) { if (tpTor && !tpDrin()) f(tpTor, 3.6, .8, ['mehr', 'Zwillingstempel']); if (!TP || !tpDrin()) return; const K = tpRaumVon(me); if (!K) return; for (const d of K.dinge) if (d !== K.sockel || tpAllein()) f(d, d.rr, .6, ['mehr', typeof d.n === 'function' ? d.n() : d.n]); }
// Taste „Zum Partner“: im Tempel ruft sie allein den Steinzwilling, zu zweit geht sie nur zurück zum anderen, nie voraus
function tpTaste() {
  if (!tpDrin()) { const h = [...G.heroes.values()].find(h => !h.pres.d); if (!h && tpAllein() && tpAlle()) { tpWeltRuf(); return true; } if (!h || h.x < 900) return false; if (me.tp > 0 || !tpTor || me.down || me.sleep || [...G.mobs.values()].some(m => MOB[m.type].boss)) { UI.nein(); return true; } absitzen(); tpRausSofort(); me.tp = 45; Klang.play('wusch'); return true; }
  if (tpAllein()) { tpRuf(); return true; } const h = [...G.heroes.values()].find(h => h.x > 900 && !h.pres.d); if (!h || h.z > me.z - .5 || h.y < TPY - .5) { UI.nein(); return true; } tpSetz(h.x, h.y + .1, h.z, me.yaw); Klang.play('wusch'); return true;
}
// Rund um den Eingang bleibt der Boden, wie er ist
const tpSchutz = (x, z) => x > 900 || !!tpTor && Math.hypot(tpTor.x - x, tpTor.z - z) < 8.5;
const tpKX = b => b.x > 900 && tpTor ? tpTor.x : b.x, tpKZ = b => b.x > 900 && tpTor ? tpTor.z : b.z;

// ---- Eingang auf der Insel. Der Platz wird beim ersten Mal gesucht (nie nah an Gebautem) und dann für immer gemerkt
function tpPlatz() {
  const r = rng(W.seed * 13 + 4711), K = laufKarte(), T = G.isl, H = T === 0 ? dorfPlatz() : [], P = [...St.pieces.values()], n = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < 9000; i++) {
    const x = Math.round(20 + r() * 216) + .5, z = Math.round(20 + r() * 216) + .5, h = H0(x, z), eb = i < 5000 ? .7 : i < 7500 ? 1.2 : 1.9, weit = i < 5000 ? 1 : .7; if (h < SEA + 1.5 || !K[Math.round(x) + Math.round(z) * 257] || Math.hypot(x - W.altar.x, z - W.altar.z) < 26) continue;
    const ds = Math.hypot(x - W.spawn.x, z - W.spawn.z); if (ds < 30 || i < 2500 && ds > 85) continue; let ok = true; for (let a = 0; a < 8 && ok; a++) for (const d of [2, 4]) { const X = x + Math.cos(a * PI / 4) * d, Z = z + Math.sin(a * PI / 4) * d; if (Math.abs(H0(X, Z) - h) > eb * d / 4 + .15) { ok = false; break; } } if (!ok) continue; for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (Math.abs(surfaceY(x + a, z + b) - H0(x + a, z + b)) > .5 || D(x + a, H0(x + a, z + b) - 1.4, z + b) <= 0) ok = false;
    if (!ok || W.camps.some(c => Math.hypot(c.x - x, c.z - z) < 20 * weit) || orte.some(o => Math.hypot(o.x - x, o.z - z) < 13 * weit) || H.some(o => Math.hypot(o.x - x, o.z - z) < 12) || P.some(p => Math.hypot(p.x - x, p.z - z) < 14) || W.worms.some(w => w.some(q => Math.hypot(q.x - x, q.z - z) < 6 && h - q.y < 7)) || laufO && dist2(laufO, { x, z }) < 11 || wildes && dist2(wildes, { x, z }) < 9 || W.nodes.some(q => (NODE[q.t].zu || NODE[q.t].fest || q.t === 'schrein' || q.t === 'lebkr') && Math.hypot(q.x - x, q.z - z) < 8)) continue;
    n.x = x; n.y = h; n.z = z; n.a = [0, PI / 2, PI, -PI / 2].sort((a, b) => Math.cos(b - Math.atan2(W.spawn.x - x, W.spawn.z - z)) - Math.cos(a - Math.atan2(W.spawn.x - x, W.spawn.z - z)))[0]; return n;
  } return null;
}
function tpTorWeg() { if (!tpTor) return; scene.remove(tpTor.m); scene.remove(tpTor.s); tpTor.m.geometry.dispose(); tpTor.s.geometry.dispose(); for (const [k, l] of bgrid) { const n = l.filter(b => b.p !== _tpt); if (n.length !== l.length) n.length ? bgrid.set(k, n) : bgrid.delete(k); } tpTor = null; }
const _tpt = { id: 'ort', t: '', fest: true };
function baueTempel() { try { tpWeg(); tpTorWeg(); tpWeltWeg(); tpScholle.visible = tpBlick.visible = false; tpZu = 0; if (G.isl === 5 || !TEMPEL[G.isl]) return; const o = Gl.tp && Gl.tp['o' + G.isl]; tpTorBau(Array.isArray(o) ? { x: o[0], y: o[1], z: o[2], a: o[3] } : tpPlatz()); } catch (e) { console.warn('Tempel', e); } }
function tpTorBau(p) {
  tpTorWeg(); if (!p) return; const T = TEMPEL[G.isl], t = tpTor = { x: p.x, y: p.y, z: p.z, a: p.a, tu: tpRein }, L = [], c = T.wand, S1 = T.sims; // zwei Gestalten, deren Arme den Bogen bilden
  L.push([lumpy(cyl(3.5, 3.9, .5, 10), .04, 3), S1, at(0, -.12, 0)], [cyl(2.7, 2.9, .2, 10), T.boden[0], at(0, .2, 0)]);
  for (const s of [-1, 1]) { L.push([box(1.05, .5, 1.05), S1, at(1.95 * s, .5, 0)], [lumpy(cyl(.38, .56, 2.1, 7), .05, 4), c[0], at(1.95 * s, 1.75, 0)], [lumpy(cyl(.5, .42, .8, 7), .05, 5), c[1], at(1.93 * s, 2.95, 0)], [ico(.36, 1), c[0], at(1.86 * s, 3.72, 0)], [lumpy(cyl(.15, .2, 1.5, 6), .04, 6), c[1], at(1.32 * s, 3.65, 0, 0, 0, .98 * s)], [lumpy(cyl(.13, .15, .8, 6), .04, 7), c[1], at(.52 * s, 4.17, 0, 0, 0, 1.4 * s)], [box(.5, .1, .1), T.glanz, at(1.93 * s, 2.6, .5 * 1)], [cyl(.2, .26, .5, 6), S1, at(3.1 * s, .35, 1.9)], [ico(.17, 0), T.glanz, at(3.1 * s, .75, 1.9)]); }
  if (T.torSchmuck) T.torSchmuck(L); L.push([heartGeo(.42), '#ff5d78', at(0, 4.5, 0)], [heartGeo(.42), '#ff5d78', at(0, 4.5, 0, 0, PI)]); const y = Math.max(p.y, surfaceY(p.x, p.z)); t.y = y + .1; t.m = new THREE.Mesh(merge(L, true), tpMat); t.m.castShadow = t.m.receiveShadow = true; t.s = new THREE.Mesh(merge([[new THREE.CircleGeometry(1.5, 22), T.glanz, at(0, 1.9, 0, 0, 0, 0, .95, 1.15, 1)], [new THREE.RingGeometry(1.05, 1.4, 22), '#ffffff', at(0, 1.9, .03, 0, 0, 0, .95, 1.15, 1)]], true), tpSchein);
  for (const m of [t.m, t.s]) { m.position.set(p.x, y, p.z); m.rotation.y = p.a; scene.add(m); } const cs = Math.abs(Math.cos(p.a)) > .5; for (const s of [-1, 1]) { const x = p.x + (cs ? 1.95 * s : 0), z = p.z + (cs ? 0 : 1.95 * s), b = { x0: x - .55, x1: x + .55, z0: z - .55, z1: z + .55, y0: y - 1, y1: y + 4.2, p: _tpt }; tpKiste(b); } tpKiste({ x0: p.x - 2.2, x1: p.x + 2.2, z0: p.z - 2.2, z1: p.z + 2.2, y0: y - 1.5, y1: y + .28, p: _tpt });
  for (const n of W.nodes) if (Math.hypot(n.x - p.x, n.z - p.z) < 5 && Math.abs(n.y - p.y) < 4 && !NODE[n.t].zu && !NODE[n.t].fest) { n.alive = false; n.weg = 1; setNodeMatrix(n, 0); } clearTufts(p.x, y, p.z, 3.4);
}
function tpKiste(b) { for (let a = Math.floor(b.x0) >> 2; a <= Math.floor(b.x1) >> 2; a++) for (let c = Math.floor(b.z0) >> 2; c <= Math.floor(b.z1) >> 2; c++) { const k = a + c * 1000; (bgrid.get(k) || bgrid.set(k, []).get(k)).push(b); } }
let tpEt = 0; function tpEingang(dt) {
  const t = tpTor; if (!t || G.isl === 5) return; const d = tpDrin() ? 999 : dist2(t, me); t.m.visible = d < scene.fog.far + 8; t.s.visible = d < 90; if (d < 90) { t.s.rotation.y = t.a + (Math.cos(t.a) * (me.z - t.z) + Math.sin(t.a) * (me.x - t.x) < 0 ? PI : 0); leuchte(t.x, t.y + 2, t.z, TEMPEL[G.isl].glanz, 6, .28 + Math.sin(G.t * 1.7) * .06); if (d < 45 && Math.random() < dt * 3) burst(t.x + (Math.random() - .5) * 3, t.y + .4, t.z + (Math.random() - .5) * 2, 1, [TEMPEL[G.isl].glanz, '#fff'], .3, .8, 1, -.6); }
  if ((tpEt -= dt) > 0) return; tpEt = .5; const o = Gl.tp && Gl.tp['o' + G.isl]; if (!Array.isArray(o)) { if (Net.isHost() && G.state === 'spiel') gl('tp.o' + G.isl, [t.x, +t.y.toFixed(2) - .1, t.z, t.a]); } else if (Math.hypot(o[0] - t.x, o[2] - t.z) > .5) return tpTorBau({ x: o[0], y: o[1], z: o[2], a: o[3] });
  if (d < 26 && Gl.tp && !Gl.tp['e' + G.isl]) { gl('tp.e' + G.isl, 1); UI.gross('Zwillingstempel', TEMPEL[G.isl].n); Klang.play('quest'); }
}
const tpBekannt = () => !!tpTor && !!Gl.tp && !!Gl.tp['e' + G.isl];
const tpDraussen = () => { const t = tpTor; if (!t) return [W.spawn.x, W.spawn.y + .3, W.spawn.z]; const x = t.x + Math.sin(t.a) * 2.6, z = t.z + Math.cos(t.a) * 2.6; return [G2(x), G2(Math.max(surfaceY(x, z), t.y - 3) + .4), G2(z)]; };

// ---- Belohnungen: jede ändert, wie man sich bewegt oder was man sieht
function tpSprung() { // Blütensprung
  if (!tpHat(0) || tpDrin() || me.reit) return; const nah = nahP(1.9); if (!nah && !(me.roll > 0)) return; if (nah) me.vy *= 1.45; if (me.roll > 0) { me.vy += 1.6; me.kx += me.rx * 9; me.kz += me.rz * 9; me.roll = 0; } burst(me.x, me.y + .2, me.z, 22, ['#ffb7cf', '#ff9fc0', '#fff'], 3, 1.1, 1.5, 3); Klang.play('puff', 6);
}
// Frostschritt: Wer rennt, dem friert das Meer unter den Füßen zu. Bleibt man stehen, taut es
const TPNASS = { fest: true }; let tpNassT = 0; const tpUeberMeer = (x, z) => G.isl < 5 && !ISL[G.isl].lava && x < 900 && H0(x, z) < SEA - .05;
function tpWasser(b) { if (!tpHat(2) || !(me.sprint || me.roll > 0) || b.y < SEA - .45 || b.y > SEA + 1.5 || b.vy > 0 || !tpUeberMeer(b.x, b.z)) return -Infinity; G.onBox = TPNASS; return SEA + .03; }
const tpGlatt = () => { if (!TP || !tpDrin()) return 14; const K = tpRaumVon(me); return K && K.glatt ? 5 : 14; };
// Eisschollen unter rennenden Füßen: ein Zeichenaufruf für alle
const TPSN = 26, tpScholle = new THREE.InstancedMesh(merge([[lumpy(cyl(.72, .62, .1, 7), .06, 3), '#dff6ff'], [cyl(.45, .45, .03, 6), '#ffffff', at(.05, .05, .02)]], true), tpMatI, TPSN), tpSch = Array.from({ length: TPSN }, () => ({ t: 0, x: 0, z: 0, a: 0 })); let tpSi = 0, tpSan = false; tpScholle.frustumCulled = false; tpScholle.visible = false; scene.add(tpScholle);
function tpEis(b, nr, dt) { if (Math.abs(b.y - SEA) > .3 || !tpUeberMeer(b.x, b.z)) return; const k = nr ? '_ez' : '_em'; if ((G[k] = (G[k] || 0) - dt) > 0) return; G[k] = .11; const o = tpSch[tpSi]; tpSi = (tpSi + 1) % TPSN; o.t = 1.5; o.x = b.x; o.z = b.z; o.a = Math.random() * 6; burst(b.x, SEA + .1, b.z, 2, ['#dff6ff', '#fff'], 1.4, .6, 1, 6); if (!nr && (tpNassT = (tpNassT + 1) % 3) === 0) Klang.play('schritt', 0, 1); }
// Sonnenblick: Wer kurz stillsteht, sieht Erz und Truhen durch den Fels schimmern
const TPBN = 10, tpBg = new THREE.BufferGeometry(); tpBg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TPBN * 3), 3)); tpBg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TPBN * 3), 3));
const tpBlick = new THREE.Points(tpBg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, h: { value: 700 } }, vertexShader: 'attribute vec3 color; varying vec3 c; uniform float h; void main(){ c=color; vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(h*.9/max(1.,-m.z),14.,90.); }', fragmentShader: 'varying vec3 c; uniform float a; void main(){ vec2 q=abs(gl_PointCoord-.5)*2.; float d=q.x+q.y; if(d>1.) discard; gl_FragColor=vec4(c*a*(.35+.65*step(.62,d)),1.); }' })); tpBlick.frustumCulled = false; tpBlick.visible = false; tpBlick.renderOrder = 8; scene.add(tpBlick);
let tpSteh = 0, tpBt = 0; const tpBl = [];
function tpSonnenblick(dt) {
  const still = tpHat(1) && G.isl < 5 && !me.down && !me.dead && !UI.panel && !G.kino && Math.hypot(me.vx, me.vz) < .4 && me.ground; tpSteh = still ? tpSteh + dt : Math.max(0, Math.min(tpSteh, 1.6) - dt * 4); const a = clamp((tpSteh - 1.1) * 2.2, 0, 1); tpBlick.visible = a > .01; if (!tpBlick.visible) { tpBt = 0; return; }
  if ((tpBt -= dt) <= 0) { tpBt = 1.5; tpBl.length = 0; nodesNear(me.x, me.z, 24, n => { const d = NODE[n.t]; if (!n.alive || !(d.tier || n.t === 'truhe' || n.t === 'lebkr' || n.t === 'kristall')) return; n._d = dist(n, me); if (n._d < 24 && n._d > 3) tpBl.push(n); }); tpBl.sort((p, q) => p._d - q._d); if (tpBl.length > TPBN) tpBl.length = TPBN; const P = tpBg.attributes.position, K = tpBg.attributes.color; tpBl.forEach((n, i) => { P.setXYZ(i, n.x, n.y + .5, n.z); _c.set(n.t === 'truhe' ? '#ffd166' : n.t === 'lebkr' ? '#ff5d78' : erzFarbe(n.t)[0]); K.setXYZ(i, _c.r, _c.g, _c.b); }); P.needsUpdate = K.needsUpdate = true; tpBg.setDrawRange(0, tpBl.length); }
  tpBlick.material.uniforms.a.value = a * (.6 + Math.sin(G.t * 3) * .2); tpBlick.material.uniforms.h.value = R.domElement.height;
}
function tpGaben(dt) {
  if (tpHat(2)) { if (me.sprint || me.roll > 0) tpEis(me, 0, dt); for (const h of G.heroes.values()) if ((h.pres.v || 0) > 5) tpEis(h, 1, dt); let an = false; for (let i = 0; i < TPSN; i++) { const o = tpSch[i]; if (o.t <= 0) continue; o.t -= dt; an = true; const k = o.t <= 0 ? 0 : Math.min(1, o.t * 1.6, (1.5 - o.t) * 9 + .3); tpScholle.setMatrixAt(i, _m.compose(_v.set(o.x, SEA - .02, o.z), _q.setFromAxisAngle(_s.set(0, 1, 0), o.a), _s.set(k, k, k))); } if (an) tpScholle.instanceMatrix.needsUpdate = true; tpScholle.visible = an; }
  tpSonnenblick(dt); tpBand(dt);
}
for (let i = 0; i < TPSN; i++) tpScholle.setMatrixAt(i, _m.makeScale(0, 0, 0));

// ---- Herzband, wenn alle Tempel gelöst sind: Zwischen euch spannt sich Licht. Je näher ihr steht, desto heißer brennt es,
// je weiter, desto mehr fängt es. Wände trennen es. Allein stellt man den Steinzwilling irgendwo hin (Taste „Zum Partner“) und spannt es zu ihm.
const TPBS = 24, tpBandG = new THREE.BufferGeometry(); { tpBandG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((TPBS + 1) * 6), 3)); const uv = [], ix = []; for (let i = 0; i <= TPBS; i++) uv.push(i / TPBS, 0, i / TPBS, 1); for (let i = 0; i < TPBS; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } tpBandG.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tpBandG.setIndex(ix); }
const tpBandM = new THREE.Mesh(tpBandG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t,k; void main(){ float a=1.-abs(u.y-.5)*2.; float w=.6+.4*sin(u.x*26.-t*7.); gl_FragColor=vec4((vec3(1.,.28,.42)*a+vec3(1.,.8,.7)*pow(a,5.))*w*k,1.); }' })); tpBandM.frustumCulled = false; tpBandM.visible = false; tpBandM.renderOrder = 6; scene.add(tpBandM);
const TPBL = 14; let tpBa = 0, tpBh = 0, tpBfrei = false; const ZWW = { m: null, x: 0, y: 0, z: 0, an: false }; // der Zwilling draußen in der Welt
function tpWeltRuf() { if (me.down || me.dead || me.swim || !me.ground || G.isl > 4 && !W.rooms) return UI.nein(); if (!ZWW.m) { ZWW.m = heroVon({ c: me.color, hr: me.hair, hu: me.hutAn }); ZWW.m.mat.vertexColors = false; ZWW.m.mat.color.set('#a9a4b8'); ZWW.m.mat.needsUpdate = true; animHero(ZWW.m, { v: 0, pitch: 0, sw: 0, slot: '' }, .01, 0); } const o = ZWW; if (o.an) burst(o.x, o.y + 1, o.z, 14, ['#a5a2b4', '#8f8ca0'], 2.4, 1); o.an = true; o.x = me.x; o.y = me.y; o.z = me.z; o.m.root.position.set(o.x, o.y, o.z); o.m.root.rotation.y = me.face; scene.add(o.m.root); Klang.play('stein'); Klang.play('herz'); burst(o.x, o.y + 1, o.z, 22, ['#a5a2b4', '#8f8ca0', '#ff8fae'], 2.6, 1.1); }
function tpWeltWeg() { if (ZWW.m) { figurWeg(ZWW.m); ZWW.m = null; } ZWW.an = false; tpBandM.visible = false; tpBa = 0; }
function tpBand(dt) {
  if (ZWW.an && !tpAllein()) tpWeltWeg(); let q = null; if (!me.down && !me.dead && tpAlle()) { let bd = TPBL; for (const h of G.heroes.values()) { const d = h.pres.d || h.x > 900 ? 99 : dist(h, me); if (d < bd) { bd = d; q = h; } } if (!q && ZWW.an && dist(ZWW, me) < TPBL) q = ZWW; }
  const L = q ? dist(q, me) : 0; if (q && (tpBh -= dt) <= 0) { tpBh = .35; tpBfrei = freieBahn(me.x, me.y + 1, me.z, q.x, q.y + 1, q.z); if (tpBfrei && L > 1.2 && Net.isHost()) tpBrennt(q, L); }
  const an = q && tpBfrei && L > 1.2; tpBa = lerp(tpBa, an ? 1 : 0, 1 - Math.exp(-7 * dt)); tpBandM.visible = an && tpBa > .02; if (!tpBandM.visible) return; const P = tpBandG.attributes.position, st = 1.35 - L / TPBL * .85, w = .1 + .1 * st, dx = q.x - me.x, dy = q.y - me.y, dz = q.z - me.z;
  for (let i = 0; i <= TPBS; i++) { const k = i / TPBS, b = Math.sin(k * PI), y = me.y + 1.05 + dy * k - b * L * .02 + Math.sin(k * 9 + G.t * 4) * .07 * b, x = me.x + dx * k + Math.sin(k * 7 - G.t * 3) * .1 * b * dz / L, z = me.z + dz * k - Math.sin(k * 7 - G.t * 3) * .1 * b * dx / L; P.setXYZ(i * 2, x, y - w, z); P.setXYZ(i * 2 + 1, x, y + w, z); } P.needsUpdate = true; const u = tpBandM.material.uniforms; u.t.value = G.t; u.k.value = tpBa * st * .8;
}
function tpBrennt(q, L) { // nur der Rechner, alle .35 s
  const dx = q.x - me.x, dz = q.z - me.z, LL = dx * dx + dz * dz || 1, g = me.eq.waffe, d0 = (g ? itemDmg(g) : 5) * .32 * (1.5 - L / TPBL); for (const m of [...G.mobs.values()]) { const M = MOB[m.type]; if (!M.foe || m.st === 6) continue; const k = clamp(((m.x - me.x) * dx + (m.z - me.z) * dz) / LL, 0, 1), a = Math.hypot(m.x - me.x - dx * k, m.z - me.z - dz * k); if (a > M.r + .35 || Math.abs(m.y + M.h * .5 - (me.y + (q.y - me.y) * k) - 1) > 1.4 + M.h * .5) continue; mobHit(m, { d: Math.max(1, Math.round(d0)), slow: .6 }, 0, 0, Net.me); burst(m.x, m.y + M.h * .5, m.z, 5, ['#ff5d78', '#ffb3c4', '#fff'], 2, .8); }
}

// ---- Blinder Fleck: Wer ein Monster von hinten trifft, trifft härter. Zu zweit lenkt einer ab, allein muss man herumkommen
const tpRuecken = m => { if (!tpHat(3)) return 1; const dx = me.x - m.x, dz = me.z - m.z, L = Math.hypot(dx, dz) || 1; if ((dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) / L > -.35) return 1; burst(m.x, m.y + MOB[m.type].h * .6, m.z, 6, ['#d9b8ff', '#b9ff9a'], 3, .8); return 1.4; };

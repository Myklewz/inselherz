'use strict';
// ===============================================================
// Die Räume der Zwillingstempel. Jeder Raum ist eine Funktion f(K) mit f.L (Länge); K ist der Baumeister aus tempel.js.
// Je Tempel EINE Regel: Raum 1 zeigt sie, Raum 2 dreht sie um, Raum 3 verlangt, sie zu Ende zu denken.
// Was sich aus den Standorten ergibt, wird jedes Bild gerechnet. Was bleiben muss, steht über
// K.setz/K.wert in Gl.tz und hat einen Anfangswert in K.start (die Glocke stellt ihn wieder her).
// Allein muss alles mit dem Steinzwilling gehen: Er geht neben einem her, bis man ihn abstellt.
// Una und Bram, Steinmetze und ein Paar, haben die Tempel gebaut. Davon erzählen die Inschriften.
// ===============================================================
const tpWald = (geo, s) => ({ insel(W1, x, y, z, q, r) { (this.B = this.B || []).push([x, y, z, q * s * (.8 + r() * .4), r() * 6]); }, schmuck(g, z) { const B = this.B || []; this.B = null; if (!B.length || !GEO[geo]) return; const m = new THREE.InstancedMesh(GEO[geo], tpMatI, B.length); m.userData.fremd = 1; B.forEach((b, i) => m.setMatrixAt(i, at(b[0], b[1], b[2], 0, b[4], 0, b[3]))); m.frustumCulled = false; g.add(m); } });

// ===============================================================
// Kirschinsel: HALTEN. Eine Platte hebt ein Gatter nur, solange jemand darauf steht.
//   1 zeigt es, 2 hat Gatter, die beim Halten zufallen, 3 geht nur, wenn einer selbst unter dem Gatter stehen bleibt
//   und es für den anderen stützt (das geht von Anfang an, nur braucht es vorher niemand).
// ===============================================================
{
  const eins = K => {
    tpHuelle(K); K.tafel(0, 4.4, ['Una und Bram haben das gebaut. Sie die Böden, er die Tore. Gestritten haben sie über beides.']);
    K.quer(10, [[-5, 2.4], [5, 2.4]]); const a = K.tor(5, 10), b = K.tor(-5, 10), p1 = K.platte(-5, 6.8), p2 = K.platte(5, 13.6), p3 = K.platte(-5, 17.6), p4 = K.platte(5, 17.6); for (const x of [-1.8, 1.8]) K.saeule(x, 14, 4.8);
    K.step = (dt, o) => { a.auf = p1.an; b.auf = p2.an; if (!o && p3.an && p4.an) tpLoese(K); }; K.t = { p1, p2, p3, p4, a, b };
  }; eins.L = 21;
  // Neun Kammern, 3 mal 3, je 6 m. e: [Kammer, Kammer] offen, mit Zeichen und Wechselgatter. P: [Kammer, Zeichen].
  // Beide Räume hat ein Programm gesucht und geprüft: aus jeder erreichbaren Lage geht es weiter, zu zweit und allein.
  const kammern = (e, P0, text) => { const f = K => {
    tpHuelle(K); K.tafel(3.2, 4, text); const S = TPZEI, Z = 5, off = (a, b) => e.find(q => q[0] === a && q[1] === b), T = [], X = c => (c % 3 - 1) * 6, ZZ = c => Z + (c / 3 | 0) * 6 + 3;
    K.quer(Z, [[0, 2.8]]); K.quer(Z + 18, [[0, 2.8]]); const tor = (a, b, x, z, dreh) => { const q = off(a, b); if (q && q.length > 2) T.push({ q, s: S[q[2]], inv: q[3], tor: K.tor(x, z, 2.4, { dreh, zei: S[q[2]], inv: q[3] }) }); };
    for (const z of [1, 2]) K.quer(Z + z * 6, [0, 1, 2].filter(x => off(x + z * 3 - 3, x + z * 3)).map(x => [x * 6 - 6, 2.4])); for (const x of [0, 1]) for (const z of [0, 1, 2]) K.laengs(x * 6 - 3, Z + z * 6 + .4, Z + z * 6 + 5.6, off(x + z * 3, x + 1 + z * 3) ? [[Z + z * 6 + 3, 2.4]] : []);
    for (const q of e) if (q[1] - q[0] === 3) tor(q[0], q[1], X(q[0]), ZZ(q[0]) + 3, false); else tor(q[0], q[1], X(q[0]) + 3, ZZ(q[0]), true);
    const P = P0.map(([c, s, dx = 1.6, dz = 1.5]) => { const p = K.platte(X(c) + dx, ZZ(c) + dz, { w: .85, zei: S[s] }); p.s = S[s]; return p; }), e1 = K.platte(-5, Z + 20.6), e2 = K.platte(5, Z + 20.6);
    K.step = (dt, o) => { for (const t of T) { let an = false; for (const p of P) if (p.an && p.s === t.s) an = true; t.tor.auf = an !== !!t.inv; } if (!o && e1.an && e2.an) tpLoese(K); }; K.t = { T, P, X, ZZ, e, e1, e2 };
  }; f.L = 28; return f; };
  const zwei = kammern([[0, 1], [1, 2], [1, 4], [2, 5, 1, 0], [3, 6], [4, 5, 0, 0], [5, 8, 0, 0], [6, 7, 1, 1], [7, 8]], [[5, 0], [2, 1], [3, 0, -1.6]], ['Bram sagt, man schafft alles allein. Una hat ihm darauf diese Kammern gebaut.']);
  const drei = kammern([[0, 1, 2, 0], [0, 3, 2, 0], [1, 2], [3, 4, 2, 1], [4, 5, 1, 0], [5, 8, 0, 0], [7, 8]], [[5, 0], [3, 1, -1.6], [0, 2, -1.6, -1.5], [2, 2, 1.6, -1.5]], ['Als die letzte Platte zerbrach, hat Bram sich selbst unter das Gatter gestellt. „Geh du“, hat er gesagt. Una']);
  TEMPEL[0] = { n: 'Tempel der Blüten', raeume: [eins, zwei, drei], ...tpWald('kirsche', .42), musik: 'schoen',
    oben(K, x, y, z, quer, D, r) { const n = 2 + r() * 3 | 0, L = ['#ff9fc0', '#ffb7cf', '#ffd0de', '#f58ab0']; for (let i = 0; i < n; i++) { const a = (i - n / 2) * .55, s = .3 + r() * .35; K.st(lumpy(ico(s, 1), .25, i + 3), L[r() * 4 | 0], at(x + (quer ? a : (r() - .5) * .5), y + s * .3, z + (quer ? (r() - .5) * .5 : a), 0, r() * 6)); } if (r() < .7) for (const s of [-1, 1]) { const l = .8 + r() * 1.6, o = D / 2 + .1; for (let k = 0; k * .34 < l; k++) K.st(ico(.2 - k * .015, 0), k % 3 ? '#7fae62' : L[k % 4], at(x + (quer ? Math.sin(k + s) * .12 : s * o), y - .1 - k * .34, z + (quer ? s * o : Math.sin(k + s) * .12), k, k)); } },
    boden: ['#fbe6e6', '#f6dbe0', '#fff1ec', '#f3d2dc'], fuge: '#c49ab0', wand: ['#fff0f0', '#fbe2ea', '#fff7f2', '#f6d8e4'], sims: '#e39cbc', fels: '#9a7f9a', gras: '#a5c97a', akzent: '#ff8fb5', glanz: '#ffb3d1', tor: ['#b3617f', '#c4708e'], torInv: ['#7a6390', '#6a5480'], wolke: ['#ffd9e4', '#f3b8d2'], luft: [['#ffb7cf', '#ffd9e6', '#ff9fc0'], .35, 14, 6],
    licht: { top: '#6f6fc4', mid: '#f0a3c4', hor: '#ffd9cc', warm: '#ffcf9a', sonne: '#ffe6c4', si: 2.2, h1: '#ffe6ee', h2: '#d59ac0', hi: 1.75, sd: [-.34, 1.1, -.42], fog: [40, 190] },
    schluss: ['Wer zu zweit durch eine Tür will, muss erst einmal warten können.', 'Auf jeder Insel wollen wir so ein Haus bauen. Una und Bram'], gabe: ['Blütensprung', 'Aus der Rolle springt ihr weit, nebeneinander springt ihr hoch'] };
}

// ===============================================================
// Düne: LICHT UND SCHATTEN. Sonnenstrahlen, Spiegel, Kristalle. Wer im Strahl steht, wirft Schatten.
//   1 nur Spiegel, 2 dazu eine Nachtblume: Sie leuchtet selbst, aber nur im Dunkeln. Einer muss ihr die Sonne nehmen.
//   3 zwei Sonnen, zwei Blumen: Das meiste Licht gibt es, wenn beide im Weg stehen.
// Feld 9 mal 9 zu je 2 m. Richtungen: 0 +x, 1 +z, 2 -x, 3 -z. Spiegel: 0 steht wie /, 1 wie \ (x nach rechts, z nach oben)
// ===============================================================
{
  const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1], RE = [[1, 0, 3, 2], [3, 2, 1, 0]], Z = 5, X1 = x => (x - 4) * 2, Z1 = z => Z + z * 2 + 1;
  const strahlen = (Q, O, start, text) => { const f = K => {
    tpHuelle(K); K.tafel(3.2, 4, text); K.quer(Z, [[0, 2.8]]); const T = K.T, feld = new Map(), M = [], F = [], C = []; const roh = new Float32Array(96 * 5); let n = 0;
    Q.forEach(q => { const x = X1(q[0]) + (q[0] < 0 ? .7 : q[0] > 8 ? -.7 : 0), z = Z1(q[1]) - (q[1] > 8 ? .7 : 0), ry = [PI / 2, 0, -PI / 2, PI][q[2]]; q.x = x; q.z = z; K.st(new THREE.TorusGeometry(.62, .16, 6, 12), T.sims, at(x, 1.1, z, 0, ry)); K.gl(new THREE.CircleGeometry(.56, 14), '#fff3c4', at(x + DX[q[2]] * .05, 1.1, z + DZ[q[2]] * .05, 0, ry)); for (let i = 0; i < 8; i++) K.st(cone(.13, .42, 4), T.akzent, at(x + (DX[q[2]] ? 0 : Math.cos(i * .785) * .95), 1.1 + Math.sin(i * .785) * .95, z + (DX[q[2]] ? Math.cos(i * .785) * .95 : 0), DX[q[2]] ? PI / 2 - i * .785 : 0, 0, DX[q[2]] ? 0 : i * .785 - PI / 2)); });
    for (const [t, gx, gz, d] of O) { const x = X1(gx), z = Z1(gz), e = { t, x, z, d, an: 0, lit: false }; feld.set(gx + gz * 9, e);
      if (t === 's') K.saeule(x, z, 3.4); else { K.st(cyl(.42, .55, .62, 8), T.wand[1], at(x, .3, z)); K.st(cyl(.5, .46, .12, 8), T.sims, at(x, .62, z)); K.box(x - .4, -1, z - .4, x + .4, 1.5, z + .4); }
      if (t === 'm') { const i = M.length; e.i = i; M.push(e); K.start['m' + i] = start >> i & 1; e.m = K.netz(TP.geo.spiegel = TP.geo.spiegel || merge([[box(1.5, 1.05, .1), '#b98a3a', at(0, 0, 0)], [box(1.36, .92, .13), '#dff3ff', at(0, 0, 0)], [box(.1, .3, .1), '#8a6428', at(0, -.6, 0)], [ico(.1, 0), '#ffd25a', at(.75, .55, 0)], [ico(.1, 0), '#ffd25a', at(-.75, .55, 0)]], true), tpGlut, x, 1.22, z); e.w = K.start['m' + i] ? PI / 4 : -PI / 4; K.ding(x, z, 'Spiegel', () => { K.setz('m' + i, K.wert('m' + i) ? 0 : 1); Klang.play('tür'); }, 1.75); }
      if (t === 'f') { F.push(e); e.k = []; K.st(cyl(.06, .09, .5, 6), '#6f9a5a', at(x, .85, z)); for (let j = 0; j < 6; j++) { const b = K.netz(TP.geo.blatt = TP.geo.blatt || merge([[new THREE.SphereGeometry(.3, 5, 4).translate(0, .3, 0), '#a98aff', at(0, 0, 0, 0, 0, 0, .62, 1.25, .28)], [new THREE.SphereGeometry(.2, 5, 4).translate(0, .2, 0), '#d9c9ff', at(0, .06, .03, 0, 0, 0, .5, 1.25, .28)]], true), tpGlut, x, 1.05, z); b.rotation.order = 'YXZ'; b.rotation.y = j * PI / 3; e.k.push(b); } e.kern = K.netz(TP.geo.kern = TP.geo.kern || merge([[ico(.17, 1), '#e6f0ff']], true), tpHell, x, 1.14, z); K.st(cone(.16, .5, 4), T.akzent, at(x + DX[d] * .62, .7, z + DZ[d] * .62, DZ[d] * PI / 2, 0, -DX[d] * PI / 2)); }
      if (t === 'k') { C.push(e); e.m = K.netz(TP.geo.kri = TP.geo.kri || merge([[new THREE.OctahedronGeometry(.42), '#ffe9a0', at(0, 0, 0, 0, 0, 0, .8, 1.35, .8)]], true), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#000' }), x, 1.3, z); } }
    // Strahlen: ein Netz mit fester Größe, zwei gekreuzte Bänder je Stück
    const sg = new THREE.InstancedMesh(merge([[box(.16, .16, 1).translate(0, 0, .5), '#ffffff'], [box(.42, .42, 1).translate(0, 0, .5), '#5a5a5a']], true), tpStrahl, 96); sg.frustumCulled = false; sg.count = 0; K.g.add(sg); const cs = C1 => new THREE.Color(C1), warm = cs('#ffd25a'), kalt = cs('#a9b8ff'); for (let i = 0; i < 96; i++) sg.setColorAt(i, warm);
    const stueck = (x, z, d, l, a) => { if (n >= 96 || l < .05) return; const o = n++ * 5; roh[o] = x; roh[o + 1] = z; roh[o + 2] = d; roh[o + 3] = l; roh[o + 4] = a; };
    // Wo trifft das Licht zuerst auf jemanden? Liefert die Strecke bis dahin
    const koerper = (x, z, d, l) => { let b = l; for (let i = 0; i < tpKn; i++) { const q = tpK[i], bx = q.x - TPX - x, bz = q.z - TPZ - K.z0 - z, a = bx * DX[d] + bz * DZ[d], s = Math.abs(bx * DZ[d] - bz * DX[d]); if (s < .46 && a > .1 && a < b && Math.abs(q.y - TPY) < .85) b = a; } return b; };
    const folge = (x, z, gx, gz, d, art) => { for (let k = 0; k < 40; k++) { let l = 0, e = null, nx = gx, nz = gz; for (let j = 0; j < 12; j++) { nx += DX[d]; nz += DZ[d]; if (nx < 0 || nz < 0 || nx > 8 || nz > 8) { l = Math.abs(X1(nx) - x) + Math.abs(Z1(nz) - z) - .9; break; } e = feld.get(nx + nz * 9); if (e) { l = Math.abs(e.x - x) + Math.abs(e.z - z); break; } } const b = koerper(x, z, d, l); stueck(x, z, d, b, art); if (b < l || !e) return; if (e.t === 'm') { d = RE[K.wert('m' + e.i) ? 1 : 0][d]; x = e.x; z = e.z; gx = nx; gz = nz; continue; } e.neu = true; return; } };
    let ganz = 0; K.step = (dt, o) => { n = 0; for (const e of F) e.neu = false; for (const e of C) e.neu = false; for (const q of Q) folge(q.x, q.z, q[0], q[1], q[2], 0); for (const e of F) if (e.an > .85) folge(e.x, e.z, Math.round(e.x / 2 + 4), Math.round((e.z - Z - 1) / 2), e.d, 1);
      for (const e of F) { e.lit = e.neu; const w = e.an; e.an = clamp(e.an + (e.lit ? -4 : 1.6) * dt, 0, 1); if (w <= .85 && e.an > .85) Klang.play('stern', Math.hypot(e.x + TPX - me.x, e.z + TPZ + K.z0 - me.z)); for (const b of e.k) b.rotation.x = .1 + e.an * 1.05; e.kern.scale.setScalar(.6 + e.an * .7); if (e.an > .1) leuchte(TPX + e.x, TPY + 1.15, TPZ + K.z0 + e.z, '#a9b8ff', 1.5 + e.an * 2.4, .5 * e.an); }
      for (const e of M) { e.w = lerp(e.w, K.wert('m' + e.i) ? PI / 4 : -PI / 4, 1 - Math.exp(-9 * dt)); e.m.rotation.y = e.w; }
      let alle = true; for (let i = 0; i < C.length; i++) { const e = C[i], v = e.lit; e.lit = e.neu; if (e.lit && !v) { tpTon(TPTON[4 + i * 2], 0, .7); Klang.play('muenze'); } if (!e.lit) alle = false; e.an = clamp(e.an + (e.lit || o ? 3 : -3) * dt, 0, 1); e.m.material.emissive.setRGB(.85 * e.an, .6 * e.an, .2 * e.an); e.m.rotation.y += dt * (.3 + e.an * 2); if (e.an > .05) leuchte(TPX + e.x, TPY + 1.3, TPZ + K.z0 + e.z, '#ffd25a', 4.5 * e.an, .6); }
      ganz = alle ? ganz + dt : 0; if (!o && ganz > .9) tpLoese(K);
      for (let i = 0; i < n; i++) { const p = i * 5; sg.setMatrixAt(i, _m.compose(_v.set(roh[p], 1.12, roh[p + 1]), _q.setFromAxisAngle(_n1, [PI / 2, 0, -PI / 2, PI][roh[p + 2]]), _s.set(1 + Math.sin(G.t * 6 + i) * .06, 1 + Math.sin(G.t * 6 + i) * .06, roh[p + 3]))); sg.setColorAt(i, roh[p + 4] ? kalt : warm); const e = roh[p + 3]; if (Math.random() < dt * 2) burst(TPX + roh[p] + DX[roh[p + 2]] * e * Math.random(), TPY + 1.1, TPZ + K.z0 + roh[p + 1] + DZ[roh[p + 2]] * e * Math.random(), 1, roh[p + 4] ? '#c9d4ff' : '#ffe9a8', .25, .5, .3, 0); } sg.count = n; sg.instanceMatrix.needsUpdate = true; sg.instanceColor.needsUpdate = true; }; K.t = { M, F, C, X1, Z1, O };
  }; f.L = 27; return f; };
  const _n1 = new THREE.Vector3(0, 1, 0);
  const eins = strahlen([[-1, 7, 0]], [['m', 4, 2], ['m', 7, 2], ['m', 7, 4], ['m', 4, 7], ['k', 2, 4]], 2, ['Una sagt, Licht geht immer geradeaus. Bram sagt, dann hat es noch nie jemanden getroffen, der im Weg stand.']);
  const zwei = strahlen([[2, 9, 3]], [['m', 7, 6], ['m', 5, 7], ['m', 5, 6], ['m', 7, 4], ['f', 2, 4, 0], ['k', 7, 7], ['s', 7, 2]], 10, ['Manche Blumen trauen sich erst im Dunkeln. Bram war auch so, am Anfang.']);
  const drei = strahlen([[-1, 2, 0], [-1, 4, 0]], [['m', 7, 2], ['m', 4, 2], ['m', 7, 4], ['m', 2, 6], ['f', 4, 4, 0], ['f', 2, 2, 1], ['k', 5, 6], ['k', 5, 2], ['s', 4, 5]], 9, ['Wir haben uns beide in die Sonne gestellt und die Augen zugemacht. Danach war es im ganzen Raum hell.']);
  TEMPEL[1] = { n: 'Tempel der Sonne', raeume: [eins, zwei, drei], ...tpWald('kaktus', .6), musik: 'schoen',
    oben(K, x, y, z, quer, D, r) { if (r() < .5) return; const c = ['#d9534a', '#2f9c95', '#e8a13a'][r() * 3 | 0], l = 1.3 + r() * .9; for (const s of [-1, 1]) { const o = D / 2 + .16; K.st(quer ? box(.8, l, .05) : box(.05, l, .8), c, at(x + (quer ? 0 : s * o), y - .35 - l / 2, z + (quer ? s * o : 0))); K.st(quer ? box(.8, .16, .07) : box(.07, .16, .8), '#fff1cf', at(x + (quer ? 0 : s * o), y - .1 - l, z + (quer ? s * o : 0))); K.st(quer ? box(.95, .1, .12) : box(.12, .1, .95), K.T.sims, at(x + (quer ? 0 : s * o), y - .34, z + (quer ? s * o : 0))); } },
    boden: ['#f3d9a4', '#ecca8e', '#f8e3b6', '#e6c084'], fuge: '#b98a52', wand: ['#f6dfae', '#efd09a', '#fbe8c2', '#e9c78c'], sims: '#cf8a4a', fels: '#c98a5a', gras: '#e9c37e', akzent: '#2fa39a', glanz: '#ffd98a', tor: ['#a8623a', '#b8703f'], torInv: ['#5a4a7a', '#6a5688'], wolke: ['#ffe9bf', '#f3c58a'], luft: [['#ffe9b0', '#fff6d8'], .1, 5, 5],
    licht: { top: '#2f6fb8', mid: '#8fc4d8', hor: '#ffe2a8', warm: '#ffc766', sonne: '#fff0c4', si: 1.7, h1: '#ffeccb', h2: '#c98f6a', hi: 1.35, sd: [-.4, 1.1, -.35], fog: [45, 200] },
    schluss: ['Zwei, die sich in den Weg stellen, können mehr hell machen als einer, der leuchtet. Una und Bram'], gabe: ['Sonnenblick', 'Bleibt kurz stehen, dann schimmert durch den Fels, was darin steckt'] };
}

// ===============================================================
// Frost: AUFHALTEN. Eisblöcke gleiten, bis etwas im Weg ist. Auch ein Mensch ist etwas im Weg.
//   1 nur schieben, 2 einer schiebt, einer hält auf, 3 ein Spalt: Einen Block muss man hergeben, damit die anderen hinüberkommen.
// Feld 9 mal 9 zu je 2 m, Zelle = x + z * 9. Blockstand: Zelle, oder 100 + Zelle, wenn er im Spalt steckt (dann ist er Boden).
// Über Blöcke kann man springen, deshalb sperrt man sich nie ein.
// ===============================================================
{
  const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1], Z = 5, X1 = c => (c % 9 - 4) * 2, Z1 = c => Z + (c / 9 | 0) * 2 + 1;
  const eis = (fels, ziele, bloecke, spaltZ, text) => { const f = K => {
    const T = K.T; if (spaltZ) K.spalt = [[Z + spaltZ * 2, Z + spaltZ * 2 + 2]]; K.glatt = 1; tpHuelle(K); K.tafel(3.2, 4, text); K.quer(Z, [[0, 2.8]]); const fest = new Set(fels), B = [], C = [];
    for (const c of fels) { const x = X1(c), z = Z1(c); K.box(x - .85, -1, z - .85, x + .85, 40, z + .85); K.st(lumpy(new THREE.CylinderGeometry(.75, 1, .9, 7, 1), .1, c), T.wand[0], at(x, .4, z)); for (const [dx, dz, h, n] of [[0, 0, 2.5, 0], [.45, .25, 1.6, .28], [-.42, .3, 1.35, -.3], [.1, -.45, 1.7, .1]]) K.st(cyl(.02, .36, h, 5), n ? '#a9e4f6' : '#d4f5ff', at(x + dx, .5 + h / 2, z + dz, n * .7, c + h, -n)); }
    for (const c of ziele) { const x = X1(c), z = Z1(c), e = { c, x, z, an: 0 }; K.st(box(1.86, .06, 1.86), T.sims, at(x, .02, z)); e.m = K.netz(TP.geo.feld = TP.geo.feld || merge([[box(1.5, .05, 1.5), '#5fb8e8'], [tpZeichen('Herz', 1), '#eafcff', at(0, .06, 0, -PI / 2, 0, PI)]], true), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#000' }), x, .06, z); C.push(e); }
    bloecke.forEach((c, i) => { K.start['b' + i] = c; const e = { i, x: X1(c), z: Z1(c), y: 0, ziel: c, ruht: true }; e.box = K.box(e.x - .95, 0, e.z - .95, e.x + .95, 1.1, e.z + .95); // liegt im ganzen Raster an, weil er wandert
      for (let a = TPX - 10 >> 2; a <= TPX + 10 >> 2; a++) for (let b = TPZ + K.z0 + Z - 2 >> 2; b <= TPZ + K.z0 + Z + 20 >> 2; b++) { const k = a + b * 1000, L = bgrid.get(k) || bgrid.set(k, []).get(k); if (!L.includes(e.box)) L.push(e.box); }
      e.m = K.netz(TP.geo.block = TP.geo.block || merge([[lumpy(box(1.9, 1.1, 1.9, 2, 2, 2), .05, 3), '#a8e2f8', at(0, .55, 0)], [box(1.55, .07, 1.55), '#f2fcff', at(0, 1.1, 0)], [heartGeo(.34), '#ff8fae', at(0, .55, .93)], [heartGeo(.34), '#ff8fae', at(0, .55, -.93, 0, PI)], [heartGeo(.34), '#ff8fae', at(.93, .55, 0, 0, PI / 2)], [heartGeo(.34), '#ff8fae', at(-.93, .55, 0, 0, -PI / 2)]], true), tpGlut, e.x, 0, e.z); e.m.castShadow = true; e.d = K.ding(e.x, e.z, 'Eisblock', () => schub(e), 2.35); B.push(e); });
    const stand = i => K.wert('b' + i), liegt = c => { for (const e of B) if (stand(e.i) === c) return e; return null; }, loch = c => spaltZ && (c / 9 | 0) === spaltZ && !liegt(100 + c), steht = c => { for (let i = 0; i < tpKn; i++) { const q = tpK[i]; if (Math.abs(q.y - TPY) < .9 && Math.abs(q.x - TPX - X1(c)) < 1 && Math.abs(q.z - TPZ - K.z0 - Z1(c)) < 1) return true; } return false; };
    // Schieben: von mir weg. Wie weit er kommt, steht in diesem Augenblick fest
    const schub = e => { if (B.some(b => !b.ruht) || K.fertig()) return; const c = stand(e.i); if (c > 99) return; const dx = e.x - (me.x - TPX), dz = e.z - (me.z - TPZ - K.z0), quer = Math.abs(dx) > Math.abs(dz), d = quer ? dx > 0 ? 0 : 2 : dz > 0 ? 1 : 3; if (Math.min(Math.abs(dx), Math.abs(dz)) > .95 || me.y > TPY + .7) return UI.nein(); let x = c % 9, z = c / 9 | 0, n = c;
      for (;;) { x += DX[d]; z += DZ[d]; const q = x + z * 9; if (x < 0 || z < 0 || x > 8 || z > 8 || fest.has(q) || liegt(q) || steht(q)) break; if (loch(q)) { n = 100 + q; break; } n = q; } me.sw = 1; me.swl = .3; me.swn++; me.face = me.yaw = quer ? (dx > 0 ? PI / 2 : -PI / 2) : dz > 0 ? 0 : PI; if (n === c) { Klang.play('stein'); burst(TPX + e.x, TPY + .8, TPZ + K.z0 + e.z, 6, ['#dff6ff', '#fff'], 1.6, .7); return; } K.setz('b' + e.i, n); };
    K.step = (dt, o) => { let alle = true;
      for (const e of B) { const s = stand(e.i), c = s % 100, X = X1(c), Zz = Z1(c), sunk = s > 99; if (s !== e.ziel) { if (Math.abs(X - e.x) > .3 && Math.abs(Zz - e.z) > .3 || e.y < -.2) { burst(TPX + e.x, TPY + .6, TPZ + K.z0 + e.z, 12, ['#dff6ff', '#fff'], 2, .9); e.x = X; e.z = Zz; e.y = sunk ? -1.1 : 0; } else Klang.play('wusch', dist2(me, e.d)); e.ziel = s; e.v = 3; }
        const L = Math.hypot(X - e.x, Zz - e.z), da = L < .02; if (!da) { e.v = Math.min(10, e.v + 16 * dt); const q = Math.min(L, e.v * dt); e.x += (X - e.x) / L * q; e.z += (Zz - e.z) / L * q; if (Math.random() < dt * 30) burst(TPX + e.x, TPY + .1, TPZ + K.z0 + e.z, 1, ['#fff', '#dff6ff'], 1.6, .6, 1, 5); } else if (sunk && e.y > -1.1) e.y = Math.max(-1.1, e.y - dt * 5); const ruht = da && (!sunk || e.y <= -1.1); if (ruht && !e.ruht) { Klang.play(sunk ? 'bumm' : 'stein', dist2(me, e.d)); if (sunk) G.shake = Math.max(G.shake, .15); } e.ruht = ruht;
        e.m.position.set(e.x, e.y + (sunk && ruht ? -.03 : 0), e.z); const b = e.box, w = sunk ? 1.02 : .95; b.x0 = TPX + e.x - w; b.x1 = TPX + e.x + w; b.z0 = TPZ + K.z0 + e.z - w; b.z1 = TPZ + K.z0 + e.z + w; b.y0 = TPY + e.y; b.y1 = TPY + e.y + 1.1; b.tpF = sunk && ruht ? 1 : 0; e.d.x = TPX + e.x; e.d.z = TPZ + K.z0 + e.z; e.d.rr = sunk || o ? 0 : 2.35; }
      for (const e of C) { const b = liegt(e.c), an = !!b && b.ruht; if (an && !e.w) { tpTon(TPTON[5]); tpTon(TPTON[7]); } e.w = an; if (!an) alle = false; e.an = lerp(e.an, an || o ? 1 : 0, 1 - Math.exp(-5 * dt)); e.m.material.emissive.setRGB(.25 * e.an, .6 * e.an, .8 * e.an); leuchte(TPX + e.x, TPY + (e.an > .5 ? 1.5 : .4), TPZ + K.z0 + e.z, '#8fe6ff', 2.5 + e.an * 3, .3 + .3 * e.an); }
      // Haben beide im selben Augenblick geschoben und zwei Blöcke wollen auf dieselbe Zelle, weicht der hintere aus
      for (let i = 1; i < B.length; i++) for (let j = 0; j < i; j++) if (stand(i) === stand(j)) { const c = stand(i) % 100; for (let d = 0; d < 4; d++) { const x = c % 9 + DX[d], z = (c / 9 | 0) + DZ[d], q = x + z * 9; if (x >= 0 && z >= 0 && x < 9 && z < 9 && !fest.has(q) && !liegt(q) && !loch(q) && !(spaltZ && z === spaltZ)) { K.setz('b' + i, q); return; } } }
      if (alle && !o) tpLoese(K); }; K.t = { B, C, X1, Z1, fels, spalt: spaltZ }; K.neu = null;
  }; f.L = 27; return f; };
  const eins = eis([12, 34, 36, 54, 71, 76], [37], [14], 0, ['Bram musste einen Winter lang auf die andere Insel. Er hat Una einen Zwilling aus Stein dagelassen. Der redet weniger und hört besser zu.']);
  const zwei = eis([32, 36, 43, 45, 53], [68, 67], [30, 34], 0, ['Manches rutscht einem weg, bis sich jemand hinstellt und sagt: bis hierher.']);
  const drei = eis([3, 30, 47, 75, 76], [68, 55], [34, 31, 16], 4, ['Wir hatten drei schöne Blöcke. Behalten haben wir zwei. Der dritte ist der, auf dem du stehst.']);
  TEMPEL[2] = { n: 'Tempel des Winters', raeume: [eins, zwei, drei], ...tpWald('schneetanne', .45), musik: 'schoen',
    oben(K, x, y, z, quer, D, r) { K.st(lumpy(ico(1, 1), .18, r() * 9 | 0), '#fbfdff', at(x, y, z, 0, 0, 0, quer ? 1 + r() * .5 : D * .72, .26 + r() * .1, quer ? D * .72 : 1 + r() * .5)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const l = .35 + r() * .8, a = (i - 1) * .3; K.st(cone(.09, l, 5), '#bdeeff', at(x + (quer ? a : s * (D / 2 + .1)), y - .3 - l / 2, z + (quer ? s * (D / 2 + .1) : a), PI)); } },
    boden: ['#b9e2f4', '#a9d6ee', '#cbecf9', '#9fcfea'], fuge: '#7fb2d6', wand: ['#eaf6ff', '#d6eafb', '#f6fbff', '#cfe2f8'], sims: '#7fa8ec', fels: '#7f9ccb', gras: '#f4faff', akzent: '#7f8ff0', glanz: '#a5f0ff', tor: ['#5f7fc0', '#6f90d0'], torInv: ['#5a4a7a', '#6a5688'], wolke: ['#4f74b8', '#6f9ad0'], luft: [['#ffffff', '#dff6ff'], .6, 7, 7],
    licht: { top: '#101c52', mid: '#3a62b0', hor: '#8fd0ea', warm: '#c9a8f0', sonne: '#dcecff', si: 1.45, h1: '#e2f2ff', h2: '#9aa6ee', hi: 1.85, sd: [-.4, 1.1, -.35], fog: [40, 180], nacht: .8 },
    schluss: ['Man hält jemanden nicht fest. Man stellt sich nur so hin, dass er nicht fällt. Una und Bram'], gabe: ['Frostschritt', 'Solange ihr rennt, trägt euch das Meer'] };
}

'use strict';
// ===============================================================
// Die Räume der Zwillingstempel. Jeder Raum ist eine Funktion f(K) mit f.L (Länge); K ist der Baumeister aus tempel.js.
// Je Tempel EINE Regel: Raum 1 zeigt sie, Raum 2 dreht sie um, Raum 3 verlangt, sie zu Ende zu denken.
// Was sich aus den Standorten ergibt, wird jedes Bild gerechnet. Was bleiben muss, steht über
// K.setz/K.wert in Gl.tz und hat einen Anfangswert in K.start (die Glocke stellt ihn wieder her).
// Allein muss alles mit dem Steinzwilling gehen: Er geht neben einem her, bis man ihn abstellt.
// Una und Bram, Steinmetze und ein Paar, haben die Tempel gebaut. Davon erzählen die Inschriften.
// ===============================================================
const tpWald = (geo, s) => ({ insel(W1, x, y, z, q, r) { (this.B = this.B || []).push([x, y, z, q * s * (.8 + r() * .4), r() * 6]); }, schmuck(g, z) { const B = this.B || []; this.B = null; if (!B.length || !GEO[geo]) return; const m = new THREE.InstancedMesh(GEO[geo], tpMat, B.length); m.userData.fremd = 1; B.forEach((b, i) => m.setMatrixAt(i, at(b[0], b[1], b[2], 0, b[4], 0, b[3]))); m.frustumCulled = false; g.add(m); } });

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

'use strict';
// ===============================================================
// Alles gehört euch beiden: Vorrat, Level, Talente, Werkzeug, Ausrüstungsschrank,
// Hüte, Begleiter, Erfolge. me.inv, me.lvl usw. lesen und schreiben den gemeinsamen Stand (Gl).
// Nur was man gerade trägt, bleibt persönlich.
// ===============================================================
// [Name in Gl, Art]: 1 = Unterschied dazuzählen (gleichzeitige Änderungen gehen nie verloren), 2 = das Höhere gilt
const WIR = { inv: ['st', 1], stat: ['stat', 1], tal: ['tal', 1], pets: ['pets', 1], koch: ['koch', 1], tagk: ['tagk', 1], tool: ['tool', 2], hut: ['hut', 2], erf: ['erf', 2], gabe: ['gabe', 2], fisch: ['fisch', 2], qok: ['qok', 2] };
const eigenes = k => k === 'intro' || k.startsWith('war_'); // was jeder selbst einmal gesehen haben soll
for (const n in WIR) {
  const [g, art] = WIR[n], lies = k => { if (typeof k !== 'string') return undefined; if (n === 'stat' && eigenes(k)) return me.eigen[k]; const v = (Gl[g] || {})[k]; return n === 'inv' && v !== undefined ? Math.max(0, v) : v; };
  const P = new Proxy({}, { get: (_, k) => lies(k), has: (_, k) => lies(k) !== undefined, ownKeys: () => Object.keys(Gl[g] || {}), getOwnPropertyDescriptor: (_, k) => lies(k) === undefined ? undefined : { value: lies(k), writable: true, enumerable: true, configurable: true }, set(_, k, v) { if (n === 'stat' && eigenes(k)) { me.eigen[k] = v; return true; } const a = lies(k); if (art === 1) { const d = Math.round((v - (a || 0)) * 100) / 100; if (d || a === undefined) gl(`${g}.${k}`, d, 1); } else if (a !== v) gl(`${g}.${k}`, v, 2); return true; } });
  Object.defineProperty(me, n, { get: () => P, set: v => gl(g, { ...v }), enumerable: true, configurable: true });
}
for (const n of ['lvl', 'xp', 'pkt']) Object.defineProperty(me, n, { get: () => Gl[n] || 0, set: v => gl(n, Math.round((v - (Gl[n] || 0)) * 100) / 100, 1), enumerable: true, configurable: true });
Object.defineProperty(me, 'schatz', { get: () => Gl.schatz || null, set: v => gl('schatz', v), enumerable: true, configurable: true });
Object.defineProperty(me, 'gear', { get: () => Object.values(Gl.gear || {}), set: L => { const da = new Set(L.map(g => g.id)); for (const id of Object.keys(Gl.gear)) if (!da.has(id)) gl('gear.' + id, null); for (const g of L) if (!Gl.gear[g.id]) gearDazu(g); }, enumerable: true, configurable: true });
const gearDazu = g => gl('gear.' + g.id, g), gearNeu = g => { if (Gl.gear[g.id]) gearDazu(g); else calc(); };
// Wie gut ist ein Stück insgesamt?
const guete = g => !g ? 0 : (BASE[g.b].dmg ? itemDmg(g) / BASE[g.b].cd : BASE[g.b].arm ? itemArm(g) : g.t * 4 * itemPow(g)) * (1 + g.a.length * .07 + (g.l ? .3 : 0));
function besteAnlegen() { let n = 0; for (const s in SLOTG) { const b = me.gear.filter(g => slotOf(g) === s).sort((a, c) => guete(c) - guete(a))[0]; if (!b || guete(b) <= guete(me.eq[s])) continue; const alt = me.eq[s]; me.eq[s] = b; me.gear = me.gear.filter(g => g !== b); if (alt) gearDazu(alt); n++; } calc(); Klang.play(n ? 'craft' : 'nein'); if (n && G.hero) G.hero.sv = 3; UI.dirty = true; }

// ---- Gemeinsam aufsteigen: einer rechnet, beide feiern
function stufen() {
  if (Net.isHost()) { let n = 0; while (Gl.lvl < LMAX && Gl.xp >= need(Gl.lvl) && n++ < 60) { const k = need(Gl.lvl); gl('xp', -k, 1); gl('lvl', 1, 1); gl('pkt', 1, 1); } if (!Gl.zwei && G.heroes.size) gl('zwei', 1); if (Gl.tagn !== tagNr()) { gl('tagk', {}); gl('tagn', tagNr()); } }
  if (G.neuCalc) { G.neuCalc = 0; calc(); } if (G.lvl0 !== undefined && Gl.lvl > G.lvl0) { calc(); me.hp = me.down || me.dead ? me.hp : Sx.max; me.en = 100; Klang.play('sieg'); UI.gross(`Stufe ${Gl.lvl}`, '', stufenBild()); burst(me.x, me.y + 1, me.z, 34, ['#ffd166', '#fff', '#ff8fb0'], 4, 1.3, 3, 4); G.dkSt = G.t; dekoStufe(); } G.lvl0 = Gl.lvl;
}
// ---- Damit beide Laptops immer dieselben Zahlen haben
let abT = 0; function abgleich(dt) { if ((abT += dt) < 6 || !Net.isHost() || !Net.others().length || G.reist) return; abT = 0; Net.flush(); Net.send({ k: 'abgl', gl: Gl, n: Net.logN, du: Object.fromEntries(Net.last) }); }
Net.on('abgl', (m, from) => { if (G.state !== 'spiel' || G.wartet || Net.outs.length || !m.gl || m.du[Net.me] !== Net.logN || Net.last.get(from) !== m.n) return; if (JSON.stringify(m.gl) !== JSON.stringify(Gl)) { const s = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v); if (s(m.gl) !== s(Gl)) { G.schief = (G.schief || 0) + 1; Gl = m.gl; UI.dirty = true; calc(); } } });
Net.on('sag', m => { UI.toast(String(m.t).slice(0, 160)); if (m.q) Klang.play('quest'); });
// Was der andere für euch beide erreicht hat
function vomPartner(p) { const [a, k] = p.split('.'), h = [...G.heroes.values()][0], n = h ? h.pres.n : 'Dein Mitspieler'; if (G.state !== 'spiel') return; if (a === 'tal' && k) { for (const z in TALENT) if (TALENT[z][k]) UI.toast(`${n} hat für euch „${TALENT[z][k][0]}“ gelernt`); Klang.play('craft'); } if (a === 'tool' && k && Gl.tool[k]) { UI.blase([[k === 'fackel' || k === 'gleiter' ? k + ':1' : `${k}:${Gl.tool[k]}`]]); Klang.play('craft'); } }

// ---- Rucksäcke aus alten Spielständen einmalig zusammenlegen
function zusammenlegen(s) {
  for (const k in s.inv || {}) if (s.inv[k] > 0 && ITEMS[k]) gl('st.' + k, s.inv[k], 1); if ((s.lvl || 1) > Gl.lvl) { gl('lvl', s.lvl); gl('xp', s.xp || 0); gl('pkt', s.pkt || 0); gl('tal', s.tal || {}); }
  for (const n of ['tool', 'hut', 'erf', 'gabe', 'fisch', 'koch', 'pets', 'qok']) for (const k in s[n] || {}) gl(`${WIR[n][0]}.${k}`, +s[n][k] || 0, 2); for (const k in s.stat || {}) eigenes(k) ? me.eigen[k] = s.stat[k] : gl('stat.' + k, +s.stat[k] || 0, 2); for (const g of s.gear || []) if (g && BASE[g.b]) gearDazu(g); if (s.schatz && !Gl.schatz) gl('schatz', s.schatz); G.saveIn = .3;
}

// ---- Vorratslager im Dorf: füllt sich sichtbar
const LAGER = [['holz', () => cyl(.13, .13, .95, 6).rotateX(PI / 2), '#9a6b45', i => [i % 4 * .28 - .42 + (i >> 2) * .1, .14 + (i >> 2) * .24, 0]], ['stein', () => lumpy(ico(.2, 1), .35, 3), '#a9a6b4', i => [i % 3 * .36 - .36, .16 + (i / 6 | 0) * .26, (i / 3 | 0) % 2 * .36 - .18]], [['eisen', 'gold', 'silber', 'nebel', 'glas'], () => box(.4, .13, .2), '#cfd9e4', i => [i % 2 * .46 - .23, .08 + (i / 4 | 0) * .15, (i >> 1) % 2 * .3 - .15]], ['kristall', () => new THREE.OctahedronGeometry(.17).scale(.8, 1.7, .8), '#79efe4', i => [Math.cos(i * 2.4) * (.1 + i * .03), .24, Math.sin(i * 2.4) * (.1 + i * .03)]], [['kuerbis', 'karotte', 'tomate', 'weizen', 'chili', 'mondbeere', 'beere'], () => ico(.18, 1).scale(1, .85, 1), '#ff9a3c', i => [i % 3 * .33 - .33, .15 + (i / 6 | 0) * .25, (i / 3 | 0) % 2 * .33 - .16]], [['wolle', 'fell'], () => ico(.21, 1), '#fff6ea', i => [i % 3 * .36 - .36, .18 + (i / 6 | 0) * .28, (i / 3 | 0) % 2 * .34 - .17]]];
let lager = null; function baueLager() {
  if (lager) scene.remove(lager.g); lager = null; if (G.isl !== 0 || !W.dock) return; const x = W.dock.x + 6.2, z = W.dock.z - 3.4, y = surfaceY(x, z), g = new THREE.Group(), p = []; if (y < SEA + .3) return; for (const a of [-2.1, 0, 2.1]) for (const b of [-1.05, 1.05]) p.push([box(.17, 2.9, .17), BEAM, at(a, .75, b)]); for (let i = 0; i < 9; i++) p.push([box(.49, .1, 2.4), PL[i % 4], at(-1.96 + i * .49, .12, 0)]); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) p.push([box(.6, .08, 1.62), ROOF[(i + (s > 0)) % 3], at(-2.1 + i * .6, 2.5, s * .7, s * .52)]); for (let i = 0; i < 9; i++) p.push([box(.47, 1, .07), PL[(i + 1) % 4], at(-1.96 + i * .49, .65, -1.06)]); p.push([box(4.4, .1, .1), BEAM, at(0, 2.15, 1.05)], [box(.9, .5, .07), PL[2], at(0, 1.95, 1.13)], [heartGeo(.16), '#ff5d78', at(0, 1.93, 1.15, 0, 0, 0, 1, 1, .4)]);
  const m = new THREE.Mesh(merge(p, true), pieceMat); m.castShadow = m.receiveShadow = true; g.add(m); const P = LAGER.map(([k, geo, c, pos], i) => { const im = new THREE.InstancedMesh(merge([[geo(), c]], true), instMat(pieceMat), 12); for (let j = 0; j < 12; j++) im.setMatrixAt(j, at(...pos(j), 0, j * .7 * (i === 0 || i === 2 ? 0 : 1))); im.position.set(i % 3 * 1.38 - 1.38, .17, i < 3 ? -.5 : .5); im.frustumCulled = false; im.castShadow = true; im.customDepthMaterial = tiefeInst; im.count = 0; g.add(im); return { k: [].concat(k), im }; }); g.position.set(x, y, z); scene.add(g); lager = { g, P, x, y, z, k: 'lager', r: 0 };
  for (const n of W.nodes) if (Math.hypot(n.x - x, n.z - z) < 3.4 && !NODE[n.t].zu) { n.alive = false; n.weg = 1; setNodeMatrix(n, 0); } const b = { x0: x - 2.1, x1: x + 2.1, z0: z - 1.1, z1: z + 1.35, y0: y - 1, y1: y + 2.8, p: { id: 'haus', t: '', fest: true } }; for (let a = Math.floor(b.x0) >> 2; a <= Math.floor(b.x1) >> 2; a++) for (let c = Math.floor(b.z0) >> 2; c <= Math.floor(b.z1) >> 2; c++) { const q = a + c * 1000; (bgrid.get(q) || bgrid.set(q, []).get(q)).push(b); }
}
function stepLager() { if (!lager) return; lager.g.visible = dist2(lager, me) < 90; for (const q of lager.P) { const n = q.k.reduce((a, k) => a + (me.inv[k] || 0), 0); q.im.count = n ? Math.min(12, 1 + Math.floor(Math.sqrt(n) * .75)) : 0; } }

// Ferne Bäume brauchen weniger Ecken: Kanten nacheinander dort zusammenziehen, wo sich die Form am wenigsten ändert.
// Stämme und Äste bleiben dabei stehen. teil = Anteil der Flächen, der übrig bleibt.
const grobC = new Map(); function grob(g, teil = .3) {
  let C1 = grobC.get(g); if (!C1) grobC.set(g, C1 = {}); if (C1[teil]) return C1[teil]; if (g.index || g.attributes.position.count < 330) return g;
  const P = g.attributes.position.array, K = g.attributes.color, V = [], Q = [], N = [], F = [], Z = new Map(), n = P.length / 9; // N: Flächen je Ecke
  for (let t = 0; t < n; t++) { const f = [0, 0, 0]; for (let k = 0; k < 3; k++) { const o = t * 9 + k * 3, s = Math.round(P[o] * 500) + ',' + Math.round(P[o + 1] * 500) + ',' + Math.round(P[o + 2] * 500); let v = Z.get(s); if (v === undefined) { Z.set(s, v = V.length); V.push([P[o], P[o + 1], P[o + 2]]); Q.push(new Float64Array(10)); N.push(new Set()); } f[k] = v; } if (f[0] === f[1] || f[1] === f[2] || f[0] === f[2]) continue; const i = F.push(f) - 1; f.t = t; for (const v of f) N[v].add(i); }
  const norm = (a, b, c) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2], p = y * w - z * v, q = z * u - x * w, r = x * v - y * u, l = Math.hypot(p, q, r) || 1e-9; return [p / l, q / l, r / l, l / 2]; };
  for (const f of F) { const [a, b, c, A] = norm(V[f[0]], V[f[1]], V[f[2]]), p = V[f[0]], d = -(a * p[0] + b * p[1] + c * p[2]), q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d]; for (const v of f) for (let i = 0; i < 10; i++) Q[v][i] += q[i] * A; }
  const fehler = (q, r, x, y, z) => { const e = i => q[i] + r[i]; return e(0) * x * x + 2 * e(1) * x * y + 2 * e(2) * x * z + 2 * e(3) * x + e(4) * y * y + 2 * e(5) * y * z + 2 * e(6) * y + e(7) * z * z + 2 * e(8) * z + e(9); };
  const kante = (a, b) => { const p = V[a], q = V[b], L = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); let best = 1e9, o = null; for (const k of [0, .5, 1]) { const x = lerp(p[0], q[0], k), y = lerp(p[1], q[1], k), z = lerp(p[2], q[2], k), e = fehler(Q[a], Q[b], x, y, z) + L * L * L * .004; if (e < best) { best = e; o = [x, y, z]; } } return { a, b, e: best, o }; };
  let E = new Map(), rest = F.length; const ks = (a, b) => a < b ? a + '_' + b : b + '_' + a; for (const f of F) for (let i = 0; i < 3; i++) { const a = f[i], b = f[(i + 1) % 3], k = ks(a, b); if (!E.has(k)) E.set(k, kante(a, b)); }
  while (rest > n * teil) {
    let m = null, mk; for (const [k, q] of E) if (!m || q.e < m.e) { m = q; mk = k; } if (!m || m.e > 1e8) break; const { a, b, o } = m; let ok = true; for (const v of [a, b]) for (const i of N[v]) { const f = F[i]; if (f.includes(a) && f.includes(b)) continue; const p = f.map(u => V[u]), q = f.map(u => u === a || u === b ? o : V[u]), x = norm(...p), y = norm(...q); if (x[0] * y[0] + x[1] * y[1] + x[2] * y[2] < .25 || y[3] < 1e-6) { ok = false; break; } } if (!ok) { m.e = 1e9; continue; }
    E.delete(mk); V[a] = o; for (let i = 0; i < 10; i++) Q[a][i] += Q[b][i]; for (const i of N[b]) { const f = F[i]; if (f.includes(a)) { for (const v of f) if (v !== b) N[v].delete(i); F[i] = null; rest--; } else { f[f.indexOf(b)] = a; N[a].add(i); } } N[b].clear(); for (const [k, q] of E) if (q.a === b || q.b === b || q.a === a || q.b === a) { E.delete(k); } for (const i of N[a]) { const f = F[i]; for (const v of f) if (v !== a) E.set(ks(a, v), kante(a, v)); }
  }
  const G1 = F.filter(Boolean), p = new Float32Array(G1.length * 9), c = new Float32Array(G1.length * 9); G1.forEach((f, i) => { for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { p[i * 9 + k * 3 + j] = V[f[k]][j]; c[i * 9 + k * 3 + j] = K.getComponent(f.t * 3 + k, j); } }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.computeVertexNormals(); o.computeBoundingSphere(); return C1[teil] = o;
}
// Flächen, die ganz im Inneren anderer Teile stecken (Baumkronen aus mehreren Kugeln), sieht nie jemand: weglassen.
// Ein Strahl nach oben zählt, wie viele geschlossene Hüllen den Punkt umgeben.
const hohlC = new Map(); function hohl(g) {
  let r = hohlC.get(g); if (r) return r; if (g.index) return g; const P = g.attributes.position.array, n = P.length / 9, gut = [], dx = .0137, dz = .0091, B = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.34, .33, .33], [.5, .5, 0], [0, .5, .5], [.5, 0, .5]];
  const innen = (x, y, z) => { let w = 0; for (let o = 0; o < P.length; o += 9) { const ax = P[o], ay = P[o + 1], az = P[o + 2], e1x = P[o + 3] - ax, e1y = P[o + 4] - ay, e1z = P[o + 5] - az, e2x = P[o + 6] - ax, e2y = P[o + 7] - ay, e2z = P[o + 8] - az, px = e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue; const tx = x - ax, ty = y - ay, tz = z - az, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; if ((e2x * qx + e2y * qy + e2z * qz) / det > 0) w += det > 0 ? -1 : 1; } return w > 0; };
  for (let i = 0; i < n; i++) { const o = i * 9, a = P[o + 3] - P[o], b = P[o + 4] - P[o + 1], c = P[o + 5] - P[o + 2], d = P[o + 6] - P[o], e = P[o + 7] - P[o + 1], f = P[o + 8] - P[o + 2], nx = b * f - c * e, ny = c * d - a * f, nz = a * e - b * d, l = .01 / (Math.hypot(nx, ny, nz) || 1); if (!B.every(q => innen(q[0] * P[o] + q[1] * P[o + 3] + q[2] * P[o + 6] + nx * l, q[0] * P[o + 1] + q[1] * P[o + 4] + q[2] * P[o + 7] + ny * l, q[0] * P[o + 2] + q[1] * P[o + 5] + q[2] * P[o + 8] + nz * l))) gut.push(i); }
  r = g; if (gut.length < n * .95) { r = new THREE.BufferGeometry(); for (const k in g.attributes) { const A = g.attributes[k], s = A.itemSize * 3, L = new Float32Array(gut.length * s); gut.forEach((t, j) => L.set(A.array.subarray(t * s, t * s + s), j * s)); r.setAttribute(k, new THREE.BufferAttribute(L, A.itemSize)); } r.computeBoundingSphere(); } hohlC.set(g, r); return r;
}

// ---- Grafik: passt sich dem Laptop an und merkt sich das Ergebnis
const GRAFIK = { wahl: ls.get('grafik') || 'auto', stufe: 0, fein: 1, STUFEN: [[1.5, 1, 7, 2048, 2, 1], [1, .7, 7, 2048, 2, 1], [1, .5, 4, 1024, 2, .8], [.85, .35, 3, 1024, 3, .65], [.7, .25, 2, 1024, 3, .5], [.6, .12, 1, 0, 4, .4]],
  // Die Regelung geht in kleinen Schritten: erst etwas weniger Bildpunkte, dann weniger Gras, Licht und Schatten. [Stufe, Anteil der Bildpunkte je Achse]
  WEG: [[0, 1], [0, .9], [0, .8], [1, .9], [1, .82], [2, .82], [3, .95], [3, .85], [4, .95], [4, .85], [5, 1]], schritt: 0,
  setze(n, fein = 1) { this.stufe = n = clamp(n, 0, 5); this.fein = fein; const [p, gr, li, sch] = this.STUFEN[n]; pr = Math.min(devicePixelRatio || 1, p) * fein; if (grasTeil !== gr) { grasTeil = gr; grasX = 1e9; } lampenN = li; sunL.castShadow = !!sch; if (sch && sunL.shadow.mapSize.x !== sch) { sunL.shadow.mapSize.set(sch, sch); if (sunL.shadow.map) { sunL.shadow.map.dispose(); sunL.shadow.map = null; } } G.neuGr = 1; },
  waehle(w) { this.wahl = w; ls.set('grafik', w); this.neu(); if (w === 'auto') { let s = ls.get('schritt'); if (s === null) s = this.WEG.findIndex(q => q[0] === (ls.get('stufe') || 0)); this.schritt = clamp(s | 0, 0, this.WEG.length - 1); this.setze(...this.WEG[this.schritt]); } else this.setze(w === 'schoen' ? 0 : 4); this.zeig(); }, zeig() { for (const b of $('grafik').children) b.className = b.dataset.g === this.wahl ? 'an' : ''; },
  // Gemessen wird in Fenstern von drei Sekunden, nur im laufenden Spiel. Einzelne Hänger (Speichern, Laden, andere Programme) zählen nicht.
  Z: new Float32Array(720), S: new Float32Array(720), n0: 0, t0: 0, warte: 2, hz: 60, lahm: 0, gut: 0, vorsicht: 1, probe: null, deckel: 0,
  neu(s = 2) { this.n0 = this.t0 = 0; this.warte = s; },
  miss(raw) {
    if (document.hidden || RUHE.spart || G.state !== 'spiel') return this.neu(1.5); if (this.warte > 0) { this.warte -= raw; return; } if (raw > .25) return; // Hänger oder kurz weg
    this.Z[this.n0++] = raw; this.t0 += raw; if (this.t0 < 3 && this.n0 < 720) return; const n = this.n0, S = this.S.subarray(0, n); S.set(this.Z.subarray(0, n)); S.sort(); this.n0 = this.t0 = 0; if (n < 20) return;
    const weg = Math.max(1, n * .06 | 0); let sum = 0; for (let i = 0; i < n - weg; i++) sum += S[i]; const f = (n - weg) / sum; G.fps = f; // ohne die langsamsten sechs Prozent
    // Was schafft der Bildschirm? Das schnelle Viertel der Bilder verrät seinen Takt (50, 60, 90, 120, 144 ...)
    const h = 1 / S[n >> 2]; this.hz = h > this.hz ? h : Math.max(50, lerp(this.hz, h, .04)); this.regle(f);
  },
  regle(f) {
    if (this.wahl !== 'auto' || G.fest) return; const ziel = Math.min(this.deckel || 1e3, this.hz), knapp = Math.min(46, ziel * .78), satt = Math.min(ziel * .93, 80);
    // Der letzte Schritt nach unten hat nichts gebracht: Dann bremst nicht die Grafik, sondern der Stromsparmodus. Wieder schön machen und den Takt hinnehmen
    if (this.probe && ++this.probe.n >= 2) { const p = this.probe; if (f < p.f * 1.04 && f > 20) { if (++p.k >= 3) { this.probe = null; this.deckel = f; this.lahm = 0; return this.gehe(p.s); } p.n = 0; } else this.probe = null; }
    if (this.deckel && f > this.deckel * 1.15) this.deckel = 0;
    this.lahm = f < knapp ? this.lahm + 1 : 0; this.gut = f > satt ? this.gut + 1 : 0;
    if (this.lahm > 1 && this.schritt < this.WEG.length - 1) { this.gut = this.lahm = 0; this.vorsicht = Math.min(32, this.vorsicht * 2); if (!this.probe) this.probe = { f, s: this.schritt, n: 0, k: 0 }; else this.probe.n = 0; this.gehe(this.schritt + (f < ziel * .45 ? 3 : f < ziel * .62 ? 2 : 1)); }
    else if (this.gut > 5 * this.vorsicht && this.schritt > 0) { this.gut = 0; this.gehe(this.schritt - 1); }
  },
  async gehe(s) {
    s = clamp(s, 0, this.WEG.length - 1); this.schritt = s; ls.set('schritt', s); const [n, fein] = this.WEG[s], ohne = !this.STUFEN[n][3], jetzt = !this.STUFEN[this.stufe][3]; this.neu(1);
    if (ohne !== jetzt) { sunL.castShadow = !ohne; const q = RUHE.uebersetze(scene, 6000); sunL.castShadow = !jetzt; await q; if (this.schritt !== s || this.wahl !== 'auto') return; } // Ohne Schatten sind es andere Shader: erst übersetzen, dann umschalten
    this.setze(n, fein); this.neu(1);
  },
  // Was im Nebel oder zu klein ist, muss die Grafikkarte gar nicht erst sehen. Massenware wählt schwarm.js aus.
  bild() {
    const S1 = this.STUFEN[this.stufe]; this.n = (this.n || 0) + 1; const s = R.shadowMap; s.autoUpdate = false; s.needsUpdate = sunL.intensity > 0 && (this.n % S1[4] === 0 || !!G.kino); stepSchwarm(S1); if (this.n % 10) return;
    const x = cam.position.x, z = cam.position.z, weit = scene.fog.far * (G.kino ? 1.2 : 1.02) + 6; for (const m of W.group.children) { const b = m.isInstancedMesh ? m.boundingSphere : m.geometry && m.geometry.boundingSphere; if (b && (m.isInstancedMesh || W.chunkSet && W.chunkSet.has(m))) m.visible = Math.hypot(b.center.x - x, b.center.z - z) - b.radius < weit; }
  }
};

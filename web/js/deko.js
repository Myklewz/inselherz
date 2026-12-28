'use strict';
// ===============================================================
// Deko: Wahrzeichen, Wege, Bodenfarben, Höhlenlicht, Fundstücke am Wegrand, Lichter und Schmuck.
// Nichts davon ist für das Spiel nötig, nichts wird gespeichert oder gesendet: alles entsteht aus der Saat der Welt,
// auf beiden Rechnern gleich. Die Liste der Knoten (W.nodes) bleibt unberührt.
// Ablauf: dekoBoden() aus scatter(), dekoFarbe()/dekoFels() aus terrainColor(), dekoHoehle() aus meshChunk(),
// dekoNach() am Ende von startWorld() (über baueMehr), stepDeko(dt) aus stepLeben().
// ===============================================================

// ---- Material: Farben über 1 leuchten von selbst, nachts stärker
const DKU = { uDkN: skyMat.uniforms.night };
const dkSchein = s => { Object.assign(s.uniforms, DKU); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDkN;').replace('#include <emissivemap_fragment>', '{ float oG=max(vColor.r,max(vColor.g,vColor.b)); totalEmissiveRadiance+=vColor*smoothstep(1.02,1.35,oG)*(.42+.4*uDkN); }'); };
const dekoMat = new THREE.MeshLambertMaterial({ vertexColors: true }), markMat = new THREE.MeshLambertMaterial({ vertexColors: true });
dekoMat.onBeforeCompile = dkSchein; markMat.onBeforeCompile = s => { dkSchein(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=1.42;'); }; // Große Formen stehen oft im Gegenlicht: etwas heller im Schatten markMat.defines = { OFERN: '' }; markMat.customProgramCacheKey = () => 'dkmark'; dekoMat.customProgramCacheKey = () => 'dkdeko';
const dkGlut = (c, k = 1.8) => C(c).multiplyScalar(k); // leuchtende Farbe für merge()

// ===============================================================
// Boden: Wege vom Steg zum Altar und zu den Lagern, Laub und Blüten unter den Bäumen, Felsbänder
// ===============================================================
const DKB = { weg: new Uint8Array(LAYER), laub: new Uint8Array(LAYER), art: new Uint8Array(LAYER), da: false };
const DKLAUB = ['kirsche', 'eiche', 'herbst', 'tanne', 'schneetanne', 'riesenpilz', 'totbaum', 'kohlebaum', 'palme'], DKLAUBC = ['#f4b2c8', '#5c9a48', '#d98a45', '#77874a', '#b4c8ea', '#8a72ae', '#5b6a40', '#372c36', '#ecc98a'].map(C), DKLAUBK = [.78, .5, .8, .75, .7, .6, .6, .75, .6];
const DKPAL = [
  { weg: '#d3ae79', rand: '#a3a457', band: ['#b7aca6', '#98909a', '#c7bbab', '#8a8593', '#aaa2a6'], fleck: ['#a8d468', '#5fa84c'] },
  { weg: '#f7dca0', rand: '#dba66a', band: ['#eaa670', '#c4633f', '#f3c48c', '#b2523a', '#df8c58', '#a4483a'], fleck: ['#f9dfa6', '#e3a35e'] },
  { weg: '#b9cbe4', rand: '#8fa6cb', band: ['#9db0d0', '#7a8eb6', '#bccfe9', '#6a80ae', '#8ea2c8'], fleck: ['#f6fbff', '#c3d6ee'] },
  { weg: '#a08e68', rand: '#6f6248', band: ['#8d9082', '#6c726e', '#a09f88', '#5c6664'], fleck: ['#96b45c', '#4f7a4e'] },
  { weg: '#a08a86', rand: '#4e3f48', band: ['#66545e', '#4f4250', '#75595a', '#463a47', '#5a4954'], fleck: ['#86706c', '#4a3e4a'] }
].map(p => ({ weg: C(p.weg), rand: C(p.rand), band: p.band.map(C), fleck: p.fleck.map(C) }));

function dekoBoden(list) { // list: die Knoten der neuen Welt
  const { weg, laub, art } = DKB; weg.fill(0); laub.fill(0); DKB.da = false; W.hl = []; if (W.isl > 4) return; const T = W.isl, h0 = W.h0;
  // Unter den Bäumen liegt, was sie verlieren
  for (const n of list) { const a = DKLAUB.indexOf(n.t); if (a < 0) continue; const R0 = (a === 0 ? 3.6 : 3) * n.s, x0 = Math.floor(n.x - R0), z0 = Math.floor(n.z - R0); for (let z = Math.max(0, z0); z <= Math.min(S, n.z + R0); z++) for (let x = Math.max(0, x0); x <= Math.min(S, n.x + R0); x++) { const d = Math.hypot(x - n.x, z - n.z) / R0, v = smooth(1, .35, d + noise(x * .9, z * .9) * .5) * 255, i = x + z * NX; if (v > laub[i]) { laub[i] = v; art[i] = a; } } }
  // Wege: einmal vom Steg aus rechnen, dann von jedem Ziel zurücklaufen. So münden sie von selbst ineinander.
  const zu = new Uint8Array(LAYER); for (const n of list) { if (NODE[n.t].r < .3) continue; for (let z = Math.round(n.z) - 2; z <= n.z + 2; z++) for (let x = Math.round(n.x) - 2; x <= n.x + 2; x++) if (x >= 0 && z >= 0 && x < NX && z < NX && Math.hypot(x - n.x, z - n.z) < 1.9) zu[x + z * NX] = 1; }
  const K = new Float32Array(LAYER).fill(1e9), V = new Int32Array(LAYER).fill(-1), Q = [], st = Math.round(W.spawn.x) + Math.round(W.spawn.z) * NX; K[st] = 0; const rein = (i, k) => { let j = Q.length; Q.push([k, i]); while (j) { const p = j - 1 >> 1; if (Q[p][0] <= Q[j][0]) break; [Q[p], Q[j]] = [Q[j], Q[p]]; j = p; } }, raus = () => { const o = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let j = 0; for (; ;) { let c = j * 2 + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= Q[j][0]) break; [Q[c], Q[j]] = [Q[j], Q[c]]; j = c; } } return o; };
  rein(st, 0); while (Q.length) { const [k, i] = raus(); if (k > K[i]) continue; const x = i % NX, z = i / NX | 0; for (let d = 0; d < 8; d++) { const X = x + [1, -1, 0, 0, 1, 1, -1, -1][d], Z = z + [0, 0, 1, -1, 1, -1, 1, -1][d]; if (X < 6 || Z < 6 || X > 250 || Z > 250) continue; const j = X + Z * NX, L = d < 4 ? 1 : 1.414, dh = Math.abs(h0[j] - h0[i]) / L, nass = h0[j] < SEA + (T === 3 ? .35 : .8), c = k + L * (1 + dh * dh * 9 + (dh > 1.1 ? 30 : 0) + (nass ? 14 : 0) + zu[j] * 5 + (noise(X * .11, Z * .11) + .6) * .9); if (c < K[j]) { K[j] = c; V[j] = i; rein(j, c); } } }
  const male = (x, z, r, v) => { for (let Z = Math.max(0, Math.floor(z - r)); Z <= Math.min(S, z + r); Z++) for (let X = Math.max(0, Math.floor(x - r)); X <= Math.min(S, x + r); X++) { const i = X + Z * NX, q = smooth(1, .45, Math.hypot(X - x, Z - z) / r + noise(X * .5, Z * .5) * .28) * v; if (q > weg[i] && h0[i] > SEA + .3) weg[i] = q; } };
  const ziehe = (x, z, r, v, weit = 0) => { let i = Math.round(x) + Math.round(z) * NX, n = 0; const P = []; while (i >= 0 && n++ < 900) { P.push([i % NX, i / NX | 0]); i = V[i]; } for (let k = 0; k < P.length; k++) { let a = 0, b = 0, m = 0; for (let j = Math.max(0, k - 3); j <= Math.min(P.length - 1, k + 3); j++) { a += P[j][0]; b += P[j][1]; m++; } a /= m; b /= m; if (Math.hypot(a - x, b - z) > weit) male(a, b, r, v); } return P; };
  const a = W.altar, an = Math.atan2(W.spawn.x - a.x, W.spawn.z - a.z); W.wegP = ziehe(a.x + Math.sin(an) * 8, a.z + Math.cos(an) * 8, 1.9, 255); for (const c of W.camps) ziehe(c.x, c.z, 1.45, 200, 3.5);
  if (T === 0) { const c = { x: W.spawn.x + 1, z: W.spawn.z - 9 }; male(c.x, c.z, 3.1, 225); ziehe(c.x, c.z, 1.7, 255); const alt = W.hausp; W.hausp = null; for (const p of dorfPlatz().slice(0, 6)) { ziehe(p.x + Math.sin(p.a) * 3, p.z + Math.cos(p.a) * 3, 1.15, 215); } W.hausp = alt; }
  male(W.dock.x, W.dock.z, 2.4, 230); for (let z = W.dock.z; z > W.spawn.z; z--) male(W.dock.x, z, 1.8, 245);
  DKB.da = true; dekoLampen();
}
// Farbe der Erdoberfläche, wird je Ecke des Geländes gerufen. ny: wie flach es ist
const _dk = new THREE.Color();
function dekoFels(x, y, z, n) { const B = DKPAL[W.isl].band, b = (y + noise(x * .06, z * .06) * 5 + n * .8) / (W.isl === 1 ? 1.7 : 2.3), i = Math.floor(b), l = B.length, f = smooth(.45, 1, b - i); return _dk.copy(B[(i % l + l) % l]).lerp(B[((i + 1) % l + l) % l], f); }
function dekoFarbe(x, y, z, n, ny, out) {
  if (!DKB.da) return; const P = DKPAL[W.isl], i = clamp(Math.round(x), 0, S) + clamp(Math.round(z), 0, S) * NX; if (y < SEA + .5) return;
  const g = noise(x * .043 + 11, z * .043 - 7) + n * .25, land = smooth(SEA + .9, SEA + 2, y) * smooth(.7, .85, ny); if (g > .08) out.lerp(P.fleck[0], smooth(.08, .5, g) * .55 * land); else if (g < -.08) out.lerp(P.fleck[1], smooth(.08, .5, -g) * .5 * land);
  const l = DKB.laub[i]; if (l) { const a = DKB.art[i]; out.lerp(DKLAUBC[a], DKLAUBK[a] * land * smooth(.42, .62, l / 255 * .8 + n * .9 + .08) * .85); }
  const w = DKB.weg[i] / 255; if (w > 0 && ny > .6) { out.lerp(P.rand, smooth(.05, .45, w) * .75); out.lerp(P.weg, smooth(.35, .8, w + n * .2) * .92); }
}

// ===============================================================
// Höhlen: alte Grubenlampen und leuchtende Nester. Ihr Schein steckt in den Ecken der Wände, das kostet keine Lampe.
// ===============================================================
const DKHC = [['#ffb45e', '#58e6c4'], ['#ffae52', '#ffd86a'], ['#ffb868', '#7ccfff'], ['#ffb060', '#b98cff'], ['#ff9a4a', '#ff6a3a']].map(p => p.map(C));
function dekoLampen() {
  const r = rng(W.seed * 23 + W.isl * 5 + 1); W.hl = []; for (const w of W.worms) for (let i = 7, k = 0; i < w.length - 2; i += 6 + (r() * 3 | 0), k++) { const p = w[i], y = terrainBelow(p.x, p.z, p.y + .3, 7); if (y < 1 || H0(p.x, p.z) - y < 3.4) continue; const v = w[i + 1], a = Math.atan2(v.x - p.x, v.z - p.z) + (k & 1 ? 1 : -1) * PI / 2; let t = 0; while (t < 4 && D(p.x + Math.sin(a) * t, y + .7, p.z + Math.cos(a) * t) < 0) t += .1; t = Math.max(0, t - .55); const x = p.x + Math.sin(a) * t, z = p.z + Math.cos(a) * t, b = terrainBelow(x, z, y + 1, 4); if (b < 1) continue; W.hl.push({ x, y: b, z, a, warm: k % 3 === 0 ? 1 : 0, r: k % 3 === 0 ? 8.5 : 6.5, s: .8 + r() * .5 }); }
}
// Wie hell ist es an dieser Stelle der Höhlenwand? Färbt die Ecke gleich mit ein.
function dekoHoehle(x, y, z, out) {
  if (!W.hl || !W.hl.length || H0(x, z) - y < 1.2) return 0; let L = 0, wa = 0, ka = 0; for (const q of W.hl) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > q.r * q.r) continue; const d = Math.hypot(dx, y - q.y - .9, dz) / q.r; if (d >= 1) continue; const k = (1 - d) * (1 - d) * 1.5; L += k; if (q.warm) wa += k; else ka += k; }
  if (L <= 0) return 0; const c = DKHC[W.isl]; _dk.copy(c[0]).multiplyScalar(wa / L).add(_c2dk.copy(c[1]).multiplyScalar(ka / L)); const g = Math.max(out.r, out.g, out.b); out.lerp(_dk.multiplyScalar(g * 1.15), Math.min(.72, L)); return Math.min(1.5, L);
}
const _c2dk = new THREE.Color();

// ===============================================================
// Wahrzeichen: je Insel eine Form, die man von überall sieht
//  0 der Herzbaum hinter dem Steinkreis, in den Stamm ist E + R geritzt     1 die versunkene Sonnenkönigin in der Oase
//  2 eine Welle, die mitten im Brechen gefroren ist, samt Fischerboot      3 Grimmas Haus unter dem Großmutterpilz
//  4 Ilvas Gerippe im Tor des Vulkans: der Weg führt zwischen ihren Rippen hindurch
// ===============================================================
const _yA = new THREE.Vector3(0, 1, 0);
function dkAst(a, b, r0, r1, n = 6) { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length(), g = cyl(r1, r0, l * 1.06, n); return [g, new THREE.Matrix4().compose(p.add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(_yA, d.normalize()), new THREE.Vector3(1, 1, 1))]; }
const dkZug = (P, c, n) => P.slice(1).map((q, i) => { const [g, m] = dkAst(P[i], q, P[i][3], q[3], n); return [g, Array.isArray(c) ? c[i % c.length] : c, m]; }).map(t => t); // P: [x, y, z, Dicke]
const DKMARK = [
  () => { // Herzbaum
    const h = '#7d5650', h2 = '#8f655a', k = ['#ffb2cc', '#ffc6d9', '#ffa3c1', '#ffd8e4', '#ffbcd1'], g = [];
    g.push(...dkZug([[0, -2.5, 0, 2.3], [.25, .6, .1, 1.7], [-.25, 3.2, -.1, 1.25], [.35, 5.8, .2, 1.1], [0, 8, 0, .8]], [h, h2], 9));
    for (let i = 0; i < 8; i++) { const a = i * .785 + .2, l = 2.9 + i * 37 % 10 * .16; g.push(...dkZug([[Math.cos(a) * .7, 1.9, Math.sin(a) * .7, .62], [Math.cos(a) * 1.7, .55, Math.sin(a) * 1.7, .5], [Math.cos(a + .2) * l, -.35, Math.sin(a + .2) * l, .3], [Math.cos(a + .3) * (l + 1.2), -1.4, Math.sin(a + .3) * (l + 1.2), .12]], [h2, h], 5)); }
    const A = [[5.6, 9.6, 1.2], [-5.2, 9.2, 2], [1.6, 10.6, -5.2], [-2.2, 10.2, 5], [-4.2, 11, -3.4], [4, 11.4, 4.4]]; A.forEach((p, i) => g.push(...dkZug([[0, 5.4 + i * .35, 0, .62], [p[0] * .5, 7.6 + i * .2, p[2] * .5, .42], [...p, .16]], h, 6)));
    [[0, 13.2, 0, 4.6], [5.4, 11, 1.2, 3.4], [-5.3, 10.6, 2.1, 3.5], [1.7, 11.8, -5.2, 3.3], [-2.4, 11.2, 5.2, 3.2], [-4.4, 12.6, -3.2, 3.2], [4.2, 12.6, 4.4, 3], [6.6, 9.2, -3, 2.3], [-7.2, 9, -.8, 2.2], [1.6, 9.2, 6.6, 2.1], [1, 15.8, -.8, 3]].forEach(([x, y, z, s], i) => g.push([lumpy(ico(s, 1), .2, i + 91), k[i % 5], at(x, y, z, i, i * 2, 0, 1.08, .74, 1.08)]));
    // Laternen in den Ästen und das alte Herz im Stamm (Richtung Altar: +z)
    [[5, 7.2, 2.4], [-4.7, 6.7, 3.3], [.4, 7.4, 5.4], [-5.4, 7, -2.2], [3.4, 6.5, -3.4]].forEach(([x, y, z]) => g.push([cyl(.02, .02, 1.6, 3), '#4a3638', at(x, y + 1, z)], [cone(.24, .18, 6), '#4a3638', at(x, y + .3, z)], [ico(.2, 0), dkGlut('#ffd08a'), at(x, y, z)]));
    g.push([heartGeo(.42), '#f4d3b0', at(0, 2.75, 1.17, -.12, 0, 0, 1, 1, .4)], [heartGeo(.3), h, at(0, 2.76, 1.24, -.12, 0, 0, 1, 1, .4)], ...[-.1, .1].map(x => [box(.05, .14, .04), '#f4d3b0', at(x, 2.78, 1.33, -.12)]));
    return licht(merge(g, true), .9, 1.12); },
  () => { // Sonnenkönigin: bis zur Brust im Wasser der Oase
    const s = '#dfa676', s2 = '#c98a5e', s3 = '#eec294', d = '#a86a4a', gd = dkGlut('#ffc84a', 1.35), g = [];
    g.push([lumpy(cyl(2.3, 3.1, 5, 9), .07, 3), s, at(0, 1.2, 0, 0, 0, 0, 1.15, 1, .8)], [lumpy(cyl(2.75, 2.35, 1.2, 9), .06, 4), s2, at(0, 4.1, 0, 0, 0, 0, 1.12, 1, .78)], ...[0, 1, 2].map(i => [new THREE.TorusGeometry(1.15 + i * .42, .17, 5, 14), i % 2 ? s3 : gd, at(0, 4.62 - i * .24, .1 + i * .1, PI / 2 + .18, 0, 0, 1.1, .85, 1)]), [cyl(.72, .9, 1.4, 8), s, at(0, 5.3, 0)]);
    g.push([lumpy(new THREE.SphereGeometry(1.35, 9, 7), .05, 7), s, at(0, 7, 0, 0, 0, 0, 1, 1.22, 1.02)], [box(.3, .85, .36), s3, at(0, 6.95, 1.36, -.12)], [box(.85, .17, .2), d, at(0, 6.18, 1.2)], ...[-1, 1].flatMap(q => [[box(.52, .13, .16), d, at(.52 * q, 7.25, 1.24, 0, .25 * q, 0)], [box(.62, .13, .3), s3, at(.52 * q, 7.6, 1.2, .2, .25 * q, .1 * q)], [lumpy(box(.62, 3.1, 1.2), .06, 8), s2, at(1.42 * q, 6.5, -.1, 0, 0, .1 * q)], [ico(.27, 0), gd, at(1.52 * q, 5.6, .72)]]));
    g.push([cyl(1.5, 1.42, .55, 10), gd, at(0, 8.15, -.05, -.1)], ...[...Array(9)].map((_, i) => { const a = (i - 4) * .36; return [cone(.24, 1.5 + (i % 2 ? 0 : .75), 4), i % 2 ? s3 : gd, at(Math.sin(a) * 1.75, 8.55 + Math.cos(a) * 1.2, -.35, -.12, 0, -a)]; }));
    g.push(...dkZug([[2.5, 4, 0, .82], [4.1, 5.1, .7, .72], [4.5, 7.7, 1.1, .56], [4.5, 9.3, 1.1, .5]], [s, s2, gd], 7), ...[-.45, -.15, .15, .45].map(x => [box(.22, 1, .26), s, at(4.5 + x, 10.1, 1.1, 0, 0, -x * .7)]), [cyl(1.75, 1.75, .3, 14), gd, at(4.5, 12, 1.1, PI / 2)], [cyl(1.15, 1.15, .42, 10), dkGlut('#fff0b0', 1.4), at(4.5, 12, 1.1, PI / 2)], ...[...Array(10)].map((_, i) => [cone(.24, .8, 4), gd, at(4.5 + Math.cos(i * .628) * 2.1, 12 + Math.sin(i * .628) * 2.1, 1.1, 0, 0, i * .628 - PI / 2)]));
    g.push([lumpy(cyl(.75, .8, 1.8, 6), .15, 9), s2, at(-2.8, 3.8, 0, 0, 0, .5)], [lumpy(cyl(.6, .62, 3, 7), .1, 10), s, at(-6.2, -.1, 3.2, PI / 2 - .2, .8)], [lumpy(ico(1.2, 1), .4, 11), s2, at(-4.8, -1.2, -2.4)], [lumpy(ico(.9, 1), .4, 12), d, at(3.8, -1, 3.4)], [lumpy(ico(1.5, 1), .3, 13), s2, at(1.8, -1.6, -3.4)]);
    return licht(merge(g, true), .94, 1.14); },
  () => { // die gefrorene Welle, bricht nach +z
    const P = [[-8.5, -2.4], [-6, 1.6], [-3.8, 5.6], [-1.4, 9.4], [1.4, 12.2], [4.4, 13.4], [7, 12.4], [8.3, 10.2], [7.2, 10], [5.2, 10.7], [3.2, 9.4], [2, 6.6], [2, 3.4], [3.4, .6], [6.4, -2.4]], F = ['#8fbdf0', '#97c5f3', '#a3cff6', '#b3dbf9', '#c9e8fc', '#e3f5ff', '#f8fdff', '#ffffff', '#dff3ff', '#b4e0ff', '#8fccff', '#78bcfb', '#74b4f4', '#93c8f6'].map(C), nx = 19, V = [], K = [], r = rng(8), jit = [...Array((nx + 1) * P.length)].map(() => [(r() - .5) * .9, (r() - .5) * .8, (r() - .5) * .8]);
    const pt = (i, j) => { const u = i / nx * 2 - 1, h = Math.pow(Math.max(0, 1 - u * u), .55) * (.86 + .14 * Math.sin(u * 5 + 1)), q = jit[i * P.length + j], rand = j === 0 || j === P.length - 1 ? 0 : 1; return [u * 19 + q[0] * rand, P[j][1] < 0 ? P[j][1] : P[j][1] * h + q[1] * rand * h, P[j][0] * (.35 + .65 * h) + Math.sin(u * 3) * 1.6 - u * u * 5 + q[2] * rand]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < P.length - 1; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), c1 = F[j], z = 1 + (r() - .5) * .12; for (const t of (i + j) % 2 ? [[a, d, b], [b, d, c]] : [[a, d, c], [a, c, b]]) for (const q of t) { V.push(...q); K.push(c1.r * z, c1.g * z, c1.b * z); } }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); w.computeVertexNormals(); const g = [[w, '#fff']];
    for (let i = 0; i < 15; i++) { const u = (i + .5) / 15 * 1.6 - .8, h = Math.pow(1 - u * u, .55) * (.86 + .14 * Math.sin(u * 5 + 1)), l = 1 + i * 7 % 5 * .45; g.push([cone(.3, l * 1.3, 5), i % 3 ? '#dff4ff' : dkGlut('#a8e4ff', 1.25), at(u * 19, 10.1 * h - l * .55, 7.8 * (.35 + .65 * h) + Math.sin(u * 3) * 1.6 - u * u * 5, PI)]); }
    for (const [x, y, z, s] of [[-15, 0, 7, 2.2], [-9, -.4, 10, 1.6], [12, -.2, 9, 1.9], [17, 0, 4, 2.4], [5, -.6, 12, 1.2], [-20, -.4, 0, 1.8]]) g.push([lumpy(ico(s, 0), .35, x + 40), x % 2 ? '#cfe9fb' : '#a5d0f2', at(x, y, z, 0, x, 0, 1.3, .7, 1)]);
    // Ein Boot, das nicht heimgekommen ist
    const B = new THREE.Matrix4().multiplyMatrices(at(-4.5, 8.6, -1.6, -.75, .5, .3), at(0, 0, 0, 0, 0, 0, 1.5)), b = (q, c, m) => g.push([q, c, new THREE.Matrix4().multiplyMatrices(B, m)]); b(new THREE.SphereGeometry(1, 10, 5, 0, TAU, PI * .5, PI * .5), '#a5663c', at(0, .55, 0, 0, 0, 0, 1.1, .95, 2.4)); b(new THREE.TorusGeometry(1, .1, 5, 14), '#ffd9a0', at(0, .55, 0, PI / 2, 0, 0, 1.1, 2.4, 1)); b(cyl(.08, .1, 3.8, 6), '#7d5540', at(0, 2.3, .2, 0, 0, .12)); b(box(.05, 1.7, 1.6), '#e8eef6', at(-.1, 2.8, -.7, 0, 0, .12)); b(box(.26, .34, .26), dkGlut('#ffc46a', 1.7), at(0, 1.3, 1.5));
    const o = merge(g, true); for (let i = 0; i < K.length; i++) o.attributes.color.array[i] = K[i]; return o; },
  () => { // Großmutterpilz
    const st = '#efe4d2', s2 = '#d9c8b4', g = [], hut = (x, y, z, R, h, c, c2, sd) => { g.push([lumpy(new THREE.SphereGeometry(R, 15, 6, 0, TAU, 0, PI * .5), .05, sd), c, at(x, y, z, 0, sd, 0, 1, h / R, 1)], [cyl(R * .99, R * .5, R * .13, 15), c2, at(x, y - R * .06, z)]); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + sd; g.push([box(R * .55, R * .1, .1), dkGlut('#b9ffd0', 1.5), at(x + Math.cos(a) * R * .66, y - R * .115, z + Math.sin(a) * R * .66, 0, -a, .16)]); } };
    g.push(...dkZug([[0, -2, 0, 3], [.2, 1.6, 0, 2.35], [.5, 5.5, -.2, 1.75], [.2, 9.5, -.3, 1.5], [0, 12.6, 0, 1.7]], [st, s2, st, s2], 11), [new THREE.TorusGeometry(2.05, .3, 5, 13), '#cbb2e8', at(.3, 9.4, -.2, PI / 2 + .08)]); hut(0, 12.6, 0, 9, 5.4, '#8450c8', '#4f3a86', 1);
    [[0, 17.7, 1, .9], [3.6, 16.6, 2.4, .8], [-3.8, 16.4, 2.6, 1], [.8, 16.4, -4.6, .95], [-3.6, 15.6, -4.4, .7], [6.4, 14.9, -2.4, .85], [-7, 14.5, -.6, .7], [2, 14.8, 7, .8], [-2.6, 15, 6.6, .6], [6.4, 14.4, 4.6, .6]].forEach(([x, y, z, s]) => g.push([ico(s, 1), dkGlut('#c9ffd9', 1.3), at(x, y, z, 0, 0, 0, 1.15, .5, 1.15)]));
    g.push(...dkZug([[5.6, -1.5, 2.6, .9], [5.9, 2, 2.8, .62], [6.2, 4.9, 3, .55]], st, 8)); hut(6.2, 4.9, 3, 3, 1.9, '#a266d6', '#5d4696', 5); g.push(...dkZug([[-4.8, -1.5, 3.4, .7], [-5.3, 1, 3.7, .45], [-5.5, 3.1, 3.8, .4]], st, 7)); hut(-5.5, 3.1, 3.8, 2.1, 1.4, '#9058cc', '#543e8c', 9); g.push(...dkZug([[3.2, -1, 5, .45], [3.3, 1.5, 5.2, .3]], st, 6)); hut(3.3, 1.5, 5.2, 1.3, .9, '#b27ae0', '#5d4696', 13);
    // Grimmas Tür, Fenster und Schornstein, vorn (+z)
    g.push([cyl(.86, .86, .5, 12, 1), '#6b4a45', at(0, 1.55, 2.35, PI / 2)], [box(1.72, 1.7, .5), '#6b4a45', at(0, .72, 2.35)], [cyl(.68, .68, .56, 12), '#4f9a86', at(0, 1.5, 2.36, PI / 2)], [box(1.36, 1.55, .56), '#4f9a86', at(0, .75, 2.36)], [ball(.09, 6, 5), dkGlut('#ffd166', 1.2), at(.42, 1.1, 2.68)], [box(1.9, .3, 1), '#8f8a9a', at(0, -.05, 2.9)], ...[[1.15, 4.6, 1.42, .5], [-.95, 6.6, 1.35, .42], [.7, 8.1, 1.1, .34]].flatMap(([x, y, z, s]) => [[cyl(s, s, .24, 9), '#6b4a45', at(x, y, z, PI / 2, 0, 0)], [cyl(s * .78, s * .78, .3, 9), dkGlut('#ffd98a', 1.7), at(x, y, z, PI / 2, 0, 0)], [box(s * 1.6, .06, .34), '#6b4a45', at(x, y, z)], [box(.06, s * 1.6, .34), '#6b4a45', at(x, y, z)]]), ...dkZug([[-1.3, 3.8, .4, .3], [-2.7, 4.1, .6, .28], [-2.8, 5.8, .6, .26]], '#7f7a8c', 6));
    return licht(merge(g, true), .9, 1.06); },
  () => { // Ilvas Gerippe: Rückgrat entlang z, Kopf bei +z
    const k = '#e9dcc4', k2 = '#d3c1a6', k3 = '#b9a48c', g = [], ry = z => 8.2 - Math.pow((z - 1) / 15, 2) * 4.2; for (let i = 0; i < 15; i++) { const z = -14 + i * 2, y = ry(z) + Math.sin(i * 1.7) * .12; g.push([lumpy(cyl(.55, .62, 1.35, 7), .12, i), i % 2 ? k : k2, at(0, y, z, PI / 2 + (z - 1) * .035)], [cone(.24, 1.2 + (i % 3) * .3, 4), k2, at(0, y + .95, z - .2, -.35)]); }
    for (let i = 0; i < 8; i++) { const z = -9.6 + i * 2.7, w = 4.4 + Math.sin((i + 1) / 9 * PI) * 1.9, y = ry(z), kurz = i === 2 ? 1 : i === 5 ? 2 : 0; for (const s of [-1, 1]) { const P = [[0, y - .1, z, .36], [s * w * .62, y - .3, z + .2, .34], [s * w, y * .62, z + .5, .3], [s * w * .98, y * .28, z + .5, .25], [s * w * .8, -1.6, z + .2, .17]]; g.push(...dkZug(kurz === 1 && s > 0 || kurz === 2 && s < 0 ? P.slice(0, 3) : P, [k, k2], 5)); } }
    // Schwanz, Hals, Schädel mit Hörnern
    g.push(...dkZug([[0, 4.2, -14, .5], [1, 2.4, -17.5, .42], [3, .8, -20.5, .32], [6, .2, -22.5, .2], [9, -.4, -23, .08]], [k2, k], 6), ...dkZug([[0, 5.2, 14, .55], [1.6, 3.6, 16.2, .5], [3.4, 2.2, 17.4, .5]], [k, k2], 6));
    const H = at(5.4, .9, 18.4, .1, .75, -.14), b = (q, c, m) => g.push([q, c, new THREE.Matrix4().multiplyMatrices(H, m)]); b(lumpy(ico(1.65, 1), .16, 5), k, at(0, .9, -.6, 0, 0, 0, 1, .8, 1.15)); b(lumpy(box(1.7, .9, 3.4), .1, 6), k, at(0, .75, 1.9, .1)); b(lumpy(box(1.1, .55, 1.1), .1, 7), k2, at(0, 1, 3.5, .1)); b(box(1.45, .34, 3.7), k3, at(0, -.35, 1.7, .22)); for (const s of [-1, 1]) { b(ico(.42, 0), '#2d2230', at(.78 * s, 1.15, .35)); b(ico(.16, 0), dkGlut('#5fd0e8', 1.6), at(.86 * s, 1.15, .52)); b(ico(.16, 0), '#2d2230', at(.3 * s, 1.35, 3.9)); for (let i = 0; i < 4; i++) b(cone(.13, .55, 4), '#fff6e4', at(.7 * s, .12, .9 + i * .75, PI)); const m = (P) => dkZug(P, [k2, k3], 6).forEach(([q, c, M]) => b(q, c, M)); m([[.9 * s, 1.7, -1.3, .46], [1.7 * s, 2.7, -2.6, .36], [1.9 * s, 4.2, -3.2, .24], [1.4 * s, 5.5, -2.8, .06]]); m([[1.2 * s, .9, -1.4, .28], [2.3 * s, 1.1, -2.5, .18], [2.8 * s, 1.9, -3, .04]]); }
    // Flügelknochen, hoch aufgerichtet
    for (const s of [-1, 1]) { const S0 = [s * 1, 7.4, 6, .5]; g.push(...dkZug([S0, [s * 6.4, 10.6, 5, .44], [s * 9.4, 17.6, 2, .32]], [k, k2], 6)); for (const [x, y, z] of s > 0 ? [[14.6, 20.4, -4], [15.4, 13.4, -5.4], [13.4, 7, -5]] : [[14, 19.6, -3], [15, 12.6, -5]]) g.push(...dkZug([[s * 9.4, 17.6, 2, .26], [s * (9.4 + x) * .53, (17.6 + y) * .53, z * .4, .2], [s * x, y, z, .04]], [k2, k3], 5)); }
    return licht(merge(g, true), .74, 1.1); }
];
let dkMark = null, dkWegS = []; const dkTeile = []; // das Wahrzeichen dieser Insel, Kreise, aus denen man herausgeschoben wird, alles zum Wegräumen
const dkMarkGeo = [];
// Wo steht es? Nur Gelände, Altar und Steg entscheiden, damit es für beide und für immer derselbe Ort ist.
function dkMarkOrt() {
  const T = W.isl, a = W.altar, d = W.dock, weg = Math.atan2(a.x - d.x, a.z - d.z);
  if (T === 0 || T === 3) { let b = null; for (let i = 0; i < 9; i++) { const w = weg + [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2][i], R0 = T ? 23 : 20.5, x = a.x + Math.sin(w) * R0, z = a.z + Math.cos(w) * R0; let lo = 99, hi = 0; for (let k = 0; k < 8; k++) { const h = H0(x + Math.cos(k * .785) * 2.6, z + Math.sin(k * .785) * 2.6); lo = Math.min(lo, h); hi = Math.max(hi, h); } const q = hi - lo + i * .35 + (lo < SEA + .4 ? 9 : 0); if (!b || q < b.q) b = { q, x, z, y: lo + .5, r: Math.atan2(a.x - x, a.z - z) }; } return { ...b, s: T ? 1.15 : 1.5, k: [[0, 0, T ? 2.5 : 1.7, 9]] }; }
  if (T === 1) { let x = 88, z = 136, lo = 99; for (let X = 80; X <= 96; X += 2) for (let Z = 128; Z <= 144; Z += 2) { const h = H0(X, Z) + Math.hypot(X - 88, Z - 136) * .12; if (h < lo) { lo = h; x = X; z = Z; } } return { x, z, y: SEA - 1.6, r: Math.atan2(d.x - x, d.z - z) + .25, s: 1.3, k: [[0, 0, 2.7, 6]] }; }
  if (T === 2) { let b = null; for (const s of [1, -1]) for (let w = .42; w < 1.15; w += .06) for (let R0 = 88; R0 < 122; R0 += 2) { const x = 128 + Math.sin(w * s) * R0, z = 128 + Math.cos(w * s) * R0, c = Math.cos(w * s), n = Math.sin(w * s); if (Math.abs(x - d.x) < 34) continue; let tief = -99; for (let u = -18; u <= 18; u += 4) for (let v = -9; v <= 9; v += 4.5) tief = Math.max(tief, H0(x + u * c + v * n, z - u * n + v * c)); if (tief > SEA - .8) continue; const q = R0 + w * 12; if (!b || q < b.q) b = { q, x, z, y: SEA - .3, r: w * s + PI }; } return b && { ...b, k: [-14, -9.5, -5, 0, 5, 9.5, 14].flatMap(u => [[u, -4, 2, 7], [u, -.6 - Math.abs(u) * .12, 2, 9]]) }; }
  const x = a.x, z0 = a.z + 36; let y = 99; for (let q = -12; q <= 12; q += 4) y = Math.min(y, H0(x, z0 + q)); return { x, z: z0, y: y - .2, r: 0, k: [[5.6, 18.6, 1.7, 3], [6.4, 19.8, 1.2, 2.4]] };
}
function dkKiste(x, z, r, y0, y1) { const p = { id: 'fest', t: '', fest: true }, b = { x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, p }; for (let i = Math.floor(b.x0) >> 2; i <= Math.floor(b.x1) >> 2; i++) for (let c = Math.floor(b.z0) >> 2; c <= Math.floor(b.z1) >> 2; c++) { const k = i + c * 1000; (bgrid.get(k) || bgrid.set(k, []).get(k)).push(b); } }
const dkGebaut = (x, z, r) => { for (const p of St.pieces.values()) if (Math.hypot(p.x - x, p.z - z) < r) return true; return false; };
function dkNimm(g, mat, x, y, z, r = 0, schatten = true) { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = r; m.castShadow = schatten; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); dkTeile.push(m); return m; }
// Alles, was erst feststeht, wenn Bauten, Orte und Häuser da sind
function dekoNach() {
  for (const m of dkTeile) scene.remove(m); dkTeile.length = 0; dkMark = null; dkWegS.length = 0; if (G.isl > 4) return;
  const o = dkMarkOrt(); if (o) { const c = Math.cos(o.r), s = Math.sin(o.r), f = o.s || 1, K = o.k.map(e => e.map(q => q * f)).map(([x, z, r, h]) => ({ x: o.x + x * c + z * s, z: o.z - x * s + z * c, r, h })), T = G.isl; if (!K.some(k => dkGebaut(k.x, k.z, k.r + 2.2))) {
    dkMark = dkNimm(dkMarkGeo[T] || (dkMarkGeo[T] = T ? DKMARK[T]() : hohl(DKMARK[T]())), markMat, o.x, o.y, o.z, o.r); dkMark.ort = o; dkMark.scale.setScalar(f); dkMark.updateMatrix(); for (const k of K) { dkKiste(k.x, k.z, k.r * .86, o.y - 2, o.y + k.h); dkWegS.push({ ...k, y0: o.y - 2, y1: o.y + k.h - .5 }); for (const n of W.nodes) if (Math.hypot(n.x - k.x, n.z - k.z) < k.r + (T === 0 || T === 3 ? 2 : .8) && n.y > o.y - 3 && !NODE[n.t].zu && !n.up) { n.alive = false; n.weg = 1; setNodeMatrix(n, 0); } } } }
}
function stepDeko(dt) {
  if (G.isl > 4) return; for (const k of dkWegS) { const dx = me.x - k.x, dz = me.z - k.z, r = k.r * .8; if (dx * dx + dz * dz < r * r && me.y > k.y0 && me.y < k.y1) { const l = Math.hypot(dx, dz) || .01; me.x = k.x + dx / l * (k.r + .5); me.z = k.z + dz / l * (k.r + .5); } }
  const nah = me.open < .92; for (const q of W.hl) { const d = Math.abs(q.x - me.x) + Math.abs(q.z - me.z); if (nah && d < 44) leuchte(q.x, q.y + (q.warm ? 1.62 : .5), q.z, q.warm ? '#ffb45e' : DKHS[G.isl], q.warm ? 3.4 : 2.6, (q.warm ? .5 : .34) * (.94 + Math.sin(G.t * (q.warm ? 7 : 1.7) + q.x) * .1)); }
}
const DKHS = ['#58e6c4', '#ffd86a', '#7ccfff', '#b98cff', '#ff6a3a'];

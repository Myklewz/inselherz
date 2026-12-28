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
dekoMat.onBeforeCompile = dkSchein; markMat.onBeforeCompile = dkSchein; markMat.defines = { OFERN: '' }; markMat.customProgramCacheKey = () => 'dkmark'; dekoMat.customProgramCacheKey = () => 'dkdeko';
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

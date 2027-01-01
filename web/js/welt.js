'use strict';
// ---------------------------------------------------------------
// Die Insel: Gelände (weich, grabbar), Höhlen, Bäume, Meer, Himmel
// ---------------------------------------------------------------
THREE.ColorManagement.enabled = false;
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const S = 256, NX = S + 1, NY = 64, SEA = 12, LAYER = NX * NX;
const scene = new THREE.Scene();
const uTime = { value: 0 };

const W = {
  seed: 1, dens: new Float32Array(LAYER * NY), h0: new Float32Array(LAYER), bio: new Uint8Array(LAYER),
  gruben: [], chunks: [], block: [], blockD: new Set(), dirty: new Set(), nodes: [], worms: [], spawn: { x: 128, y: 20, z: 200 }, altar: { x: 178, y: 40, z: 84 },
  group: new THREE.Group(), ready: false, isl: 0, floor: 0, camps: [], rooms: [], dock: null, cam: { value: .16 }, wx: 0, tufts: [], falling: []
};
scene.add(W.group);

// ---- Rauschen
let perm = new Uint8Array(512);
function seedNoise(seed) { const r = rng(seed), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0;[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (h, a, b) => { h &= 7; return h < 4 ? ((h & 1 ? -a : a) + (h & 2 ? -b : b)) : (h & 1 ? -1.4 : 1.4) * (h & 2 ? a : b); };
  const A = perm[X & 255] + (Y & 255), Bb = perm[X + 1 & 255] + (Y & 255);
  return lerp(lerp(g(perm[A & 511], fx, fy), g(perm[Bb & 511], fx - 1, fy), u), lerp(g(perm[A + 1 & 511], fx, fy - 1), g(perm[Bb + 1 & 511], fx - 1, fy - 1), u), v) * .75;
}
const fbm = (x, y, o = 4) => { let a = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += noise(x, y) * a; n += a; a *= .5; x = x * 2.03 + 17; y = y * 2.03 + 31; } return s / n; };

const ALTAR = [[178, 84], [172, 92], [96, 84], [150, 96], [128, 98]];
function heightFn(x, z) {
  const T = W.isl, dx = x - 128, dz = z - 128, r = Math.hypot(dx, dz) / 128, edge = .86 + .22 * fbm(x / 70 + 9, z / 70 - 4, 3), m = smooth(edge, edge - (T === 3 ? .18 : .3), r), a = W.altar, md = Math.hypot(x - a.x, z - a.z), land = 3 + m * (SEA + .2), inn = smooth(0, .8, m); let h;
  if (T === 0) {
    h = land + m * (2.6 + 5.5 * fbm(x / 58, z / 58, 4) + 2.5 * fbm(x / 22 + 40, z / 22, 2)) * inn; const mt = Math.exp(-md * md / 1250); h += mt * 25 + mt * (1 - Math.abs(fbm(x / 26 + 70, z / 26, 3)) * 3) * 5 * m; h = lerp(SEA + 29, h, smooth(13, 21, md));
    const pd = Math.hypot(x - 82, z - 108); h -= 8.5 * Math.exp(-pd * pd / 190) * m;
  } else if (T === 1) { // Dünen und Tafelberge
    const du = 1 - Math.abs(Math.sin(x * .07 + z * .045 + fbm(x / 40, z / 40, 2) * 3.5)); h = land + m * inn * (1.6 + du * du * 4.2 + 2.5 * fbm(x / 70, z / 70, 2)); const t = fbm(x / 34 + 20, z / 34 - 9, 3); h += m * inn * (smooth(.13, .19, t) * 7 + smooth(.27, .33, t) * 6); h = lerp(SEA + 15, h, smooth(14, 24, md)); const pd = Math.hypot(x - 88, z - 136); h = lerp(SEA - 3.5, h, smooth(8, 20, pd));
  } else if (T === 2) { // zackige Berge
    const ri = 1 - Math.abs(fbm(x / 46 + 7, z / 46, 4)) * 2.6; h = land + m * inn * (2.2 + Math.pow(clamp(ri, 0, 1), 2.4) * 25 * smooth(1, .35, r) + 3 * fbm(x / 24, z / 24, 2)); h = lerp(SEA + 21, h, smooth(14, 27, md)); const sd = Math.hypot(x - 128, z - 200); h = lerp(Math.min(h, SEA + 3.5), h, smooth(14, 34, sd));
  } else if (T === 3) { // flaches Moor mit Tümpeln
    h = land + m * inn * (.2 + 4.6 * fbm(x / 26, z / 26, 3) + 1.4 * fbm(x / 60 + 9, z / 60, 2)); h = lerp(SEA + 3.2, h, smooth(14, 22, md));
  } else { // Vulkan: Krater mit Eingang im Süden
    h = land + m * inn * (2 + 4 * fbm(x / 40, z / 40, 3) + 2.4 * Math.abs(fbm(x / 15, z / 15, 2))); const rim = Math.exp(-((md - 31) ** 2) / 150), an = Math.abs(Math.atan2(x - a.x, z - a.z)), gap = smooth(.2, .5, an); h += rim * 26 * gap * m + (md < 31 ? 0 : 0); h = lerp(SEA + 7, h, smooth(17, 25, md)); if (an < .5 && md < 60) h = lerp(lerp(SEA + 7, SEA + 4, smooth(20, 55, md)), h, gap);
  }
  return clamp(h, 2.2, NY - 6);
}

const idx = (x, y, z) => x + z * NX + y * LAYER;
function D(x, y, z) { // Dichte: > 0 = fest
  x = clamp(x, 0, S - .001); z = clamp(z, 0, S - .001); if (y < .5) return 5; if (y >= NY - 1.01) return -5;
  const X = x | 0, Y = y | 0, Z = z | 0, fx = x - X, fy = y - Y, fz = z - Z, d = W.dens, i = X + Z * NX + Y * LAYER;
  const a = d[i] + (d[i + 1] - d[i]) * fx, b = d[i + NX] + (d[i + NX + 1] - d[i + NX]) * fx, j = i + LAYER;
  const c = d[j] + (d[j + 1] - d[j]) * fx, e = d[j + NX] + (d[j + NX + 1] - d[j + NX]) * fx;
  const p = a + (b - a) * fz, q = c + (e - c) * fz; return p + (q - p) * fy;
}
function H0(x, z) { x = clamp(x, 0, S - .001); z = clamp(z, 0, S - .001); const X = x | 0, Z = z | 0, fx = x - X, fz = z - Z, h = W.h0, i = X + Z * NX; return lerp(lerp(h[i], h[i + 1], fx), lerp(h[i + NX], h[i + NX + 1], fx), fz); }
const biome = (x, z) => W.bio[clamp(Math.round(x), 0, S) + clamp(Math.round(z), 0, S) * NX];
const inWater = (x, y, z) => { if (y >= SEA || W.isl > 4) return false; const h = H0(x, z); return h < SEA - .1 && y > h - 1.6 && D(x, y, z) < 0; };
function normalAt(x, y, z, o) { const e = .5; let a = D(x - e, y, z) - D(x + e, y, z), b = D(x, y - e, z) - D(x, y + e, z), c = D(x, y, z - e) - D(x, y, z + e); const l = Math.sqrt(a * a + b * b + c * c) || 1; o.x = a / l; o.y = b / l; o.z = c / l; o.l = l; return o; }
function terrainBelow(x, z, top, depth) { // Boden unter "top", oder -Infinity
  let y = top; if (D(x, y, z) > 0) return top; const end = top - depth;
  while (y > end) { y -= .2; const d = D(x, y, z); if (d > 0) { let a = y, b = y + .2; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; D(x, m, z) > 0 ? a = m : b = m; } return b; } }
  return -Infinity;
}
const surfaceY = (x, z) => terrainBelow(x, z, NY - 2, NY);

function carve(x, y, z, r, sign) { // sign -1 graben, +1 aufschütten
  const d = W.dens, x0 = Math.max(0, Math.ceil(x - r - 1)), x1 = Math.min(S, Math.floor(x + r + 1)), z0 = Math.max(0, Math.ceil(z - r - 1)), z1 = Math.min(S, Math.floor(z + r + 1)), y0 = Math.max(2, Math.ceil(y - r - 1)), y1 = Math.min(NY - 3, Math.floor(y + r + 1));
  for (let Y = y0; Y <= y1; Y++) for (let Z = z0; Z <= z1; Z++) for (let X = x0; X <= x1; X++) {
    const q = Math.hypot(X - x, Y - y, Z - z) - r, i = idx(X, Y, Z);
    if (sign < 0) { if (q < d[i]) d[i] = q; } else if (-q > d[i]) d[i] = -q;
  }
  if (W.ready) W.gruben.push(x, y, z, r); if (W.ready) for (let cx = Math.max(0, x0 - 1 >> 4); cx <= Math.min(15, x1 + 1 >> 4); cx++) for (let cz = Math.max(0, z0 - 1 >> 4); cz <= Math.min(15, z1 + 1 >> 4); cz++) W.dirty.add(cx + cz * 16);
}

// ---- Farben
const C = h => new THREE.Color(h);
const _farbC = new Map(), farbeFest = h => { if (h.isColor) return h; let c = _farbC.get(h); if (!c) { if (_farbC.size > 600) _farbC.clear(); _farbC.set(h, c = new THREE.Color(h)); } return c; }; // gemerkte Farbe, nur zum Lesen
const PAL = [
  { sand: '#f0d9a0', wet: '#cbb380', dirt: '#a06f49', dirt2: '#8a5c3f', rock: '#a3a0a8', rock2: '#86838f', deep: '#6c6a80', snow: '#dfe8f4', sl: 17, g: [['#8cc561', '#70b155'], ['#a2cb66', '#86ba5a'], ['#cfb156', '#bb9447'], ['#74b163', '#579a54']] },
  { sand: '#f6dc9c', wet: '#d6b578', dirt: '#d99a5b', dirt2: '#c07f4a', rock: '#d98a5a', rock2: '#b46a4c', deep: '#8a5552', snow: '#e8a56a', sl: 14, g: [['#f3cf85', '#e9bd6e'], ['#f6d794', '#ecc47a'], ['#eebf78', '#e0a964'], ['#d9c878', '#c7b765']] },
  { sand: '#dfe8f0', wet: '#a9bccb', dirt: '#9fb3c6', dirt2: '#8296ad', rock: '#8d9db3', rock2: '#74849d', deep: '#5a6d94', snow: '#f4f9ff', sl: 9, g: [['#e6eff8', '#d3e1ef'], ['#dbe9f2', '#c8dae8'], ['#e9f0f7', '#d5e0ec'], ['#c9dcd9', '#b4ccc9']] },
  { sand: '#8d8a5f', wet: '#5f6448', dirt: '#6b5a48', dirt2: '#57493f', rock: '#7d8078', rock2: '#666a6b', deep: '#4d5063', snow: '#7d9a6a', sl: 40, g: [['#7d9a58', '#66854d'], ['#8a9a5a', '#73834b'], ['#6f8f6a', '#5a7a5a'], ['#7a7f58', '#646a4c']] },
  { sand: '#5e5258', wet: '#463c44', dirt: '#5b474b', dirt2: '#4a3a42', rock: '#5f5560', rock2: '#4d4552', deep: '#3d3546', snow: '#7a5a58', sl: 23, g: [['#6b5d62', '#5a4e56'], ['#75625f', '#63524f'], ['#615862', '#524a55'], ['#6e5a55', '#5c4a47']] }];
let COL; function setPalette() { const p = W.isl < 5 ? PAL[W.isl] : { ...PAL[0], rock2: (W.floor >= 1000 ? TRFARB : TIEFTHEMA)[W.thema].c[0], deep: (W.floor >= 1000 ? TRFARB : TIEFTHEMA)[W.thema].c[1] }; COL = { sl: p.sl, g: p.g.map(q => q.map(C)) }; for (const k in p) if (typeof p[k] === 'string') COL[k] = C(p[k]); }
W.thema = 0; setPalette();
const _n = {}, _c = new THREE.Color();
function terrainColor(x, y, z, out) {
  normalAt(x, y, z, _n); const dep = H0(x, z) - y, n = noise(x * .31, z * .31 + y * .3);
  if (W.isl === 5) out.copy(COL.rock2).lerp(COL.deep, clamp(.5 + n * 1.3 + (_n.y > .7 ? -.25 : .25), 0, 1)); else if (dep > 1) { if (dep < 3.2 + n) out.copy(COL.dirt).lerp(COL.dirt2, .5 + n); else { out.copy(COL.rock2).lerp(dekoFels(x, y, z, n), .55).lerp(COL.deep, clamp((SEA + 4 - y) / 10 + n * .5, 0, .85)); } }
  else if (dep < -.8) out.copy(COL.dirt).lerp(COL.dirt2, .5 + n);
  else {
    const k = clamp(.5 + n * 1.1, 0, 1); out.setRGB(0, 0, 0); for (let q = 0; q < 4; q++) { const g = COL.g[biome(x + (q & 1 ? 4 : -4), z + (q & 2 ? 4 : -4))]; for (const e of ['r', 'g', 'b']) out[e] += lerp(g[0][e], g[1][e], k) * .25; }
    if (y > SEA + COL.sl + n * 3) out.lerp(COL.snow, smooth(0, 2.5, y - SEA - COL.sl - n * 3));
    dekoFarbe(x, y, z, n, _n.y, out); if (_n.y < .8) out.lerp(dekoFels(x, y, z, n), smooth(.8, .62, _n.y));
    if (y < SEA + 2) out.lerp(COL.sand, smooth(1.6, .75, y - SEA + n * .8) * (_n.y > .5 ? 1 : .3)); if (y < SEA - .1) out.lerp(COL.wet, smooth(0, 2, SEA - y));
  }
}
const RAYS = [[0, 1, 0, 2], [.7, .7, 0, 1], [-.7, .7, 0, 1], [0, .7, .7, 1], [0, .7, -.7, 1]];
// Beim Graben bleibt fast alles, wie es war: Nur Ecken nahe der Grube und solche, deren Himmelsstrahlen dort vorbeikommen, rechnen wir neu
const RAYE = RAYS.map(([a, b, c]) => { const l = Math.hypot(a, b, c); return [a / l, b / l, c / l, 26 * l]; });
function nahGrube(x, y, z, g0, zu) { const L = W.gruben; for (let i = g0; i < L.length; i += 4) { const a = L[i] - x, b = L[i + 1] - y, c = L[i + 2] - z, r = L[i + 3] + zu; if (a * a + b * b + c * c < r * r) return true; } return false; }
function himmelNeu(x, y, z, g0) { const L = W.gruben; for (let i = g0; i < L.length; i += 4) { const a = L[i] - x, b = L[i + 1] - y, c = L[i + 2] - z, r = L[i + 3] + 2.8, r2 = r * r, d2 = a * a + b * b + c * c; if (d2 < r2) return true; for (let k = 0; k < 5; k++) { const e = RAYE[k], t = a * e[0] + b * e[1] + c * e[2]; if (t > 0 && t < e[3] + r && d2 - t * t < r2) return true; } } return false; }
function skyAt(x, y, z) { let s = 0; for (const [a, b, c, w] of RAYS) { let ok = 1; for (let t = 1.1; t < 26; t += t < 6 ? 1.2 : 2.5) { const Y = y + b * t; if (Y > NY - 2) break; if (D(x + a * t, Y, z + c * t) > 0) { ok = 0; break; } } s += ok * w; } return s / 6; }

// ---- Geländenetz (Surface Nets)
// Punktlichter, die aus oder zu weit weg sind, kosten nichts
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('pointLight = pointLights[ i ];', 'pointLight = pointLights[ i ]; if ( pointLight.color.r + pointLight.color.g > 0. && dot( pointLight.position - geometryPosition, pointLight.position - geometryPosition ) < pointLight.distance * pointLight.distance ) {').replace(/(RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)(\s*\}\s*#pragma unroll_loop_end\s*#endif\s*#if \( NUM_SPOT_LIGHTS)/, '$1 }$2');
// Figuren: jede Ecke hängt an genau einem Gelenk, drei weitere mitzurechnen wäre vergeudet
Object.assign(THREE.ShaderChunk, { skinbase_vertex: '#ifdef USE_SKINNING\nmat4 boneMatX=getBoneMatrix(skinIndex.x);\n#endif', skinning_vertex: '#ifdef USE_SKINNING\ntransformed=(bindMatrixInverse*(boneMatX*vec4(transformed,1.))).xyz;\n#endif', skinnormal_vertex: '#ifdef USE_SKINNING\nobjectNormal=(bindMatrixInverse*(boneMatX*vec4(objectNormal,0.))).xyz;\n#endif' });
const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
terrainMat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sky; varying float vSky; flat varying vec3 vFl; flat varying float vHx; float hx(vec3 p){return fract(sin(dot(floor(p*16.),vec3(41.3,289.1,97.7)))*4375.85);}').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSky=sky; vFl=color; vHx=hx(position);');
  s.uniforms.uDark = W.cam; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSky; uniform float uDark; flat varying vec3 vFl; flat varying float vHx;').replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor,vFl,.7)*(.93+.13*vHx);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=mix(uDark,1.,max(vSky,0.)); reflectedLight.indirectDiffuse+=diffuseColor.rgb*max(-vSky,0.)*1.15;');
};
const _c8 = new Float32Array(8), cellIdx = new Int32Array(17 * 17 * NY);
const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function meshChunk(k) {
  const x0 = (k & 15) * 16, z0 = (k >> 4) * 16, d = W.dens, pos = [], nor = [], col = [], sky = [], ind = [], zell = [], c8 = _c8, alt = W.chunks[k], g0 = alt ? alt.g : 0, merk = alt && W.gruben.length - g0 <= 120; let q0 = 0, yA = 0, yB = NY - 2;
  if (merk && alt.zell.length) { yA = alt.zell[0] / 289 | 0; yB = alt.zell[alt.zell.length - 1] / 289 | 0; for (let i = g0; i < W.gruben.length; i += 4) { yA = Math.min(yA, W.gruben[i + 1] - W.gruben[i + 3] - 3 | 0); yB = Math.max(yB, W.gruben[i + 1] + W.gruben[i + 3] + 3 | 0); } yA = Math.max(0, yA); yB = Math.min(NY - 2, yB); } // darüber und darunter ist nichts
  cellIdx.fill(-1);
  for (let y = yA; y <= yB; y++) for (let cz = 0; cz < 17; cz++) { const Z = z0 + cz - 1; if (Z < 0 || Z >= S) continue; for (let cx = 0, rechts = -1; cx < 17; cx++) {
    const X = x0 + cx - 1; if (X < 0 || X >= S) continue;
    const i = X + Z * NX + y * LAYER; let m = rechts < 0 ? (d[i] > 0 ? 1 : 0) | (d[i + NX] > 0 ? 4 : 0) | (d[i + LAYER] > 0 ? 16 : 0) | (d[i + LAYER + NX] > 0 ? 64 : 0) : rechts; rechts = (d[i + 1] > 0 ? 1 : 0) | (d[i + NX + 1] > 0 ? 4 : 0) | (d[i + LAYER + 1] > 0 ? 16 : 0) | (d[i + LAYER + NX + 1] > 0 ? 64 : 0); m |= rechts << 1; if (m === 0 || m === 255) continue;
    c8[0] = d[i]; c8[1] = d[i + 1]; c8[2] = d[i + NX]; c8[3] = d[i + NX + 1]; c8[4] = d[i + LAYER]; c8[5] = d[i + LAYER + 1]; c8[6] = d[i + LAYER + NX]; c8[7] = d[i + LAYER + NX + 1];
    const zn = cx + cz * 17 + y * 289; if (merk) { while (q0 < alt.zell.length && alt.zell[q0] < zn) q0++; if (alt.zell[q0] === zn && !nahGrube(X + .5, y + .5, Z + .5, g0, 4.6)) { // unverändert übernehmen
      const o = q0 * 3, A = alt.pos, N = alt.nor, K = alt.col, x = A[o], h = A[o + 1], z = A[o + 2]; cellIdx[zn] = zell.length; zell.push(zn); pos.push(x, h, z); nor.push(N[o], N[o + 1], N[o + 2]); col.push(K[o], K[o + 1], K[o + 2]); const u = x + N[o] * .6, v = h + N[o + 1] * .6, w = z + N[o + 2] * .6; sky.push(himmelNeu(u, v, w, g0) ? skyAt(u, v, w) : alt.sky[q0]); continue; } }
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of EDG) { const A = c8[a], Q = c8[b]; if (A > 0 === Q > 0) continue; const t = A / (A - Q); px += lerp(a & 1, b & 1, t); pz += lerp(a >> 1 & 1, b >> 1 & 1, t); py += lerp(a >> 2, b >> 2, t); n++; }
    px = X + px / n; py = y + py / n; pz = Z + pz / n; if (W.isl < 5) { normalAt(px, py, pz, _n); if (_n.y > .55) { const h = Math.sin(X * 12.99 + Z * 78.23 + y * 3.1) * 43758.5, jx = (h - Math.floor(h) - .5) * .62, q = h * 7.13, jz = (q - Math.floor(q) - .5) * .62; px += jx; pz += jz; py -= (_n.x * jx + _n.z * jz) / _n.y; } }
    cellIdx[zn] = zell.length; zell.push(zn); pos.push(px, py, pz); terrainColor(px, py, pz, _c); const hl = W.isl < 5 ? dekoHoehle(px, py, pz, _c) : 0; col.push(_c.r, _c.g, _c.b); nor.push(_n.x, _n.y, _n.z); sky.push(skyAt(px + _n.x * .6, py + _n.y * .6, pz + _n.z * .6) - hl);
  } }
  const quad = (a, b, c, e, f) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; f ? ind.push(a, b, c, a, c, e) : ind.push(a, c, b, a, e, c); };
  for (let j = 0; j < zell.length; j++) { // eine Fläche hängt immer an einer Zelle, durch die der Boden geht
    const q = zell[j], y = q / 289 | 0, cz = (q - y * 289) / 17 | 0, cx = q % 289 % 17; if (!y || !cz || !cx) continue; const i = x0 + cx - 1 + (z0 + cz - 1) * NX + y * LAYER, s = d[i] > 0;
    if (s !== d[i + 1] > 0) quad(cellIdx[q - 289 - 17], cellIdx[q - 17], cellIdx[q], cellIdx[q - 289], s);
    if (s !== d[i + LAYER] > 0) quad(cellIdx[q - 1 - 17], cellIdx[q - 1], cellIdx[q], cellIdx[q - 17], s);
    if (s !== d[i + NX] > 0) quad(cellIdx[q - 1 - 289], cellIdx[q - 289], cellIdx[q], cellIdx[q - 1], s);
  }
  W.chunks[k] = { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), sky: new Float32Array(sky), zell: new Uint16Array(zell), g: W.gruben.length, ind }; W.blockD.add((k & 15) >> 1 | (k >> 5) << 3);
}
// Vier Stücke (32 x 32 m) werden als ein Netz gezeichnet, das viertelt die Zeichenaufrufe
function blockNetz(b) {
  const L = [], x = (b & 7) * 2, z = (b >> 3) * 2; let nv = 0, ni = 0; for (const k of [x + z * 16, x + 1 + z * 16, x + (z + 1) * 16, x + 1 + (z + 1) * 16]) { const c = W.chunks[k]; if (c) { L.push(c); nv += c.sky.length; ni += c.ind.length; } }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), Y = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0; for (const c of L) { P.set(c.pos, v * 3); N.set(c.nor, v * 3); K.set(c.col, v * 3); Y.set(c.sky, v); const l = c.ind; for (let i = 0; i < l.length; i++) I[q++] = l[i] + v; v += c.sky.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('sky', new THREE.BufferAttribute(Y, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  let me = W.block[b]; if (!me) { me = W.block[b] = new THREE.Mesh(g, terrainMat); me.castShadow = me.receiveShadow = true; me.matrixAutoUpdate = false; W.group.add(me); (W.chunkSet = W.chunkSet || new WeakSet()).add(me); } else { me.geometry.dispose(); me.geometry = g; }
}
function flushTerrain(max) { if (W.dirty.size) for (const k of W.dirty) { W.dirty.delete(k); meshChunk(k); if (--max <= 0) break; } if (W.blockD.size) { for (const b of W.blockD) blockNetz(b); W.blockD.clear(); } }

// ---- Geometrie-Baukasten: viele Formen zu einer verschmelzen
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
function merge(parts, flat) { // [geometrie, farbe, matrix?]
  const P = [], N = [], K = [], c = new THREE.Color();
  for (const [g0, color, m] of parts) {
    let g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); if (flat) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    c.set(color); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(c.r, c.g, c.b); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); o.computeBoundingSphere(); return o;
}
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
function lumpy(g, amt, seed) { const p = g.attributes.position, m = new Map(), r = rng(seed); for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); if (!m.has(k)) m.set(k, 1 + (r() - .5) * amt); const f = m.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; }

function crown(cols, trunk, seed, tall = 0) { const r = rng(seed), parts = [[cyl(.13, .27, 2.6 + tall, 7), trunk, at(0, 1.3 + tall / 2, 0, 0, 0, .05)], [cyl(.07, .11, 1.3, 5), trunk, at(.4, 2.1 + tall, .1, 0, 0, -.8)], [cyl(.06, .1, 1.1, 5), trunk, at(-.35, 2.2 + tall, -.1, .3, 0, .8)]];
  const bl = [[0, 3.6, 0, 1.35], [1.05, 3, .3, .95], [-1, 3.1, -.2, 1], [.15, 3.1, 1, .9], [-.1, 3, -1.05, .9], [.4, 4.3, -.3, .8]]; bl.forEach(([x, y, z, s], i) => parts.push([lumpy(ico(s, 1), .22, seed + i), cols[i % cols.length], at(x, y + tall, z, r() * 3, r() * 3, 0, 1, .82, 1)])); return merge(parts, true); }
function licht(g, a = .82, b = 1.13) { const p = g.attributes.position, c = g.attributes.color; let lo = 1e9, hi = -1e9; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); } for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, n = g.attributes.normal.getY(i), k = lerp(a, b, clamp((y - lo) / (hi - lo) * .72 + n * .2 + .1, 0, 1)); for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k, c.getY(j) * k, c.getZ(j) * k); } return g; }
const cap2 = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 9);
const GEO = {
  kirsche: crown(['#ffb7cf', '#ff9fc0', '#ffcadb'], '#6b4640', 11), eiche: crown(['#6fbf5a', '#5bab51', '#86cf66'], '#7a5638', 21, .3), herbst: crown(['#f08a3c', '#e2683a', '#f5b04a'], '#6e4a35', 31),
  tanne: merge([[cyl(.12, .24, 1.6, 6), '#6b4a36', at(0, .8, 0)], [lumpy(cone(1.5, 2.1, 8), .12, 5), '#3f8a63', at(0, 2.1, 0)], [lumpy(cone(1.15, 1.8, 8), .12, 6), '#4b9a6b', at(0, 3.3, 0, 0, .4)], [lumpy(cone(.75, 1.5, 8), .12, 7), '#5bab78', at(0, 4.4, 0, 0, .8)]], true),
  fels: merge([[lumpy(ico(.85, 1), .35, 3), '#a9a6b0', at(0, .4, 0, 0, 0, 0, 1.1, .85, 1)], [lumpy(ico(.45, 1), .3, 4), '#928f9c', at(.75, .2, .35)]], true),
  eisen: merge([[lumpy(ico(.75, 1), .35, 8), '#8b8893', at(0, .3, 0, 0, 0, 0, 1.1, .85, 1)], [lumpy(ico(.26, 0), .3, 9), '#e59a63', at(.42, .55, .3)], [ico(.22, 0), '#f0b07a', at(-.35, .7, .25)], [ico(.24, 0), '#d98850', at(.05, .85, -.25)], [ico(.2, 0), '#e59a63', at(-.5, .35, -.35)]], true),
  kristall: merge([[lumpy(ico(.5, 1), .3, 8), '#5f5c78', at(0, .05, 0, 0, 0, 0, 1.2, .5, 1.2)], [new THREE.OctahedronGeometry(.34), '#7df0e6', at(0, .75, 0, 0, .3, .1, .8, 2.2, .8)], [new THREE.OctahedronGeometry(.25), '#a8fff2', at(.38, .5, .1, 0, 0, -.5, .8, 2, .8)], [new THREE.OctahedronGeometry(.24), '#5fd8e0', at(-.33, .48, .15, .3, 0, .5, .8, 2, .8)], [new THREE.OctahedronGeometry(.18), '#c9fff8', at(.05, .4, -.38, -.6, 0, 0, .8, 2, .8)]], true),
  busch: merge([[lumpy(ico(.6, 1), .25, 41), '#5fae5a', at(0, .4, 0, 0, 0, 0, 1.1, .85, 1.1)], [lumpy(ico(.4, 1), .25, 42), '#74c069', at(.5, .32, .2)], ...[[.3, .75, .4], [-.35, .6, .4], [.0, .9, .05], [.62, .55, .4], [-.4, .7, -.25], [.2, .6, -.5], [.05, .5, .62]].map(([x, y, z]) => [ico(.1, 1), '#ff5470', at(x, y, z)])], true)
};
const erzGeo = (st, c1, c2, sd) => merge([[lumpy(ico(.75, 1), .35, sd), st, at(0, .3, 0, 0, 0, 0, 1.1, .85, 1)], [lumpy(ico(.27, 0), .3, sd + 1), c1, at(.42, .55, .3)], [ico(.23, 0), c2, at(-.35, .7, .25)], [ico(.25, 0), c1, at(.05, .85, -.25)], [ico(.21, 0), c2, at(-.5, .35, -.35)], [ico(.18, 0), c1, at(.6, .3, -.3)]], true);
Object.assign(GEO, {
  kohle: erzGeo('#8b8893', '#2f2b38', '#3d3947', 61), gold: erzGeo('#b9805a', '#ffc84a', '#ffe08a', 63), silber: erzGeo('#7f8fa8', '#b9dcff', '#e4f2ff', 65), nebel: erzGeo('#5f6466', '#9a86d8', '#b9a8ee', 67), glas: erzGeo('#453c48', '#ff6a4a', '#ff9a5a', 69),
  rotfels: merge([[lumpy(ico(.85, 1), .35, 13), '#d08a5e', at(0, .45, 0, 0, 0, 0, 1, 1.1, 1)], [lumpy(ico(.45, 1), .3, 14), '#b8704e', at(.75, .2, .35)]], true), eisfels: merge([[lumpy(ico(.8, 1), .4, 23), '#a9c6e0', at(0, .5, 0, 0, 0, .2, 1, 1.3, .9)], [new THREE.OctahedronGeometry(.4), '#d4ecff', at(.7, .3, .2, 0, 0, -.4, 1, 1.6, 1)]], true), basalt: merge([0, 1, 2, 3, 4].map(i => [cyl(.34, .36, 1 + i * 23 % 7 * .16, 6), i % 2 ? '#4a4250' : '#5a5160', at(Math.cos(i * 1.3) * .5 * (i > 0), .4 + i * 23 % 7 * .08, Math.sin(i * 1.3) * .5 * (i > 0))]), true),
  kaktus: merge([[cap2(.32, 1.7), '#5aa06a', at(0, 1.1, 0)], [cap2(.18, .45), '#66b077', at(.62, 1.5, 0)], [cap2(.15, .3), '#66b077', at(.45, 1.15, 0, 0, 0, PI / 2)], [cap2(.16, .35), '#66b077', at(-.55, 1.85, 0)], [cap2(.14, .25), '#66b077', at(-.4, 1.55, 0, 0, 0, PI / 2)], [ico(.14, 0), '#ff6f9f', at(0, 2.35, 0)], [ico(.11, 0), '#ff6f9f', at(.62, 1.98, 0)]]),
  palme: merge([[cyl(.13, .2, 1.6, 7), '#a67c52', at(.05, .8, 0, 0, 0, -.08)], [cyl(.11, .14, 1.6, 7), '#b28a5e', at(.24, 2.3, 0, 0, 0, -.18)], ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => { const a = i * .9; return [[box(1.3, .05, .42), i % 2 ? '#5fae5a' : '#74c069', at(.4 + Math.cos(a) * .65, 3.15, Math.sin(a) * .65, 0, -a, -.12)], [box(.8, .05, .3), '#5fae5a', at(.4 + Math.cos(a) * 1.55, 2.86, Math.sin(a) * 1.55, 0, -a, -.65)]]; }), [ball(.14, 8, 6), '#7a5638', at(.55, 2.95, .15)], [ball(.14, 8, 6), '#7a5638', at(.28, 2.93, -.16)]], true),
  schneetanne: merge([[cyl(.12, .24, 1.6, 6), '#6b5448', at(0, .8, 0)], ...[[1.5, 2.1, 2.1, 0], [1.15, 1.8, 3.3, .4], [.75, 1.5, 4.4, .8]].flatMap(([r, h, y, a], i) => [[lumpy(cone(r, h, 8), .12, 5 + i), '#4a8a80', at(0, y, 0, 0, a)], [lumpy(cone(r * .82, h * .72, 8), .1, 9 + i), '#f1f7fd', at(0, y + h * .17, 0, 0, a + .2)]])], true),
  riesenpilz: merge([[cyl(.22, .38, 2.6, 9), '#e9dfc9', at(0, 1.3, 0, 0, 0, .06)], [new THREE.SphereGeometry(1.5, 14, 7, 0, TAU, 0, PI * .5), '#8a5fc0', at(-.08, 2.5, 0, 0, 0, .06, 1, .75, 1)], [cyl(1.48, 1, .14, 14), '#d9c9f0', at(-.08, 2.46, 0, 0, 0, .06)], ...[[0, 3.55, .3], [.8, 3.1, .5], [-.8, 3.2, .4], [.3, 3.2, -.9], [-.5, 3.1, -.8], [1, 2.9, -.4]].map(([x, y, z]) => [ball(.17, 8, 6), '#b7ffd9', at(x, y, z)])]),
  totbaum: merge([[cyl(.12, .32, 2.8, 6), '#5d5148', at(0, 1.4, 0, 0, 0, .08)], [cyl(.05, .12, 1.5, 5), '#5d5148', at(.55, 2.6, 0, 0, 0, -.9)], [cyl(.04, .1, 1.3, 5), '#6b5d52', at(-.6, 2.9, .1, .2, 0, .8)], [cyl(.03, .07, .9, 5), '#6b5d52', at(.1, 3.2, -.3, -.6)], [lumpy(ico(.35, 1), .3, 3), '#7d9a58', at(.9, 2.9, 0, 0, 0, 0, 1.2, .4, 1)]], true),
  kohlebaum: merge([[cyl(.14, .34, 2.6, 6), '#2f2830', at(0, 1.3, 0, 0, 0, -.06)], [cyl(.05, .13, 1.4, 5), '#2f2830', at(-.5, 2.5, 0, 0, 0, .9)], [cyl(.05, .12, 1.2, 5), '#3a3139', at(.5, 2.7, .1, 0, 0, -.8)], ...[[0, 1, .27], [.12, 1.8, .2], [-.8, 2.9, 0], [.8, 3, .1], [-.1, .5, .3]].map(([x, y, z]) => [ico(.09, 0), '#ff7a3a', at(x, y, z)])], true),
  truhe: merge([[box(1, .5, .66), '#a5663c', at(0, .25, 0)], [cyl(.33, .33, 1, 10), '#b87445', at(0, .5, 0, 0, 0, PI / 2)], ...[-.36, 0, .36].map(x => [cyl(.345, .345, .1, 10), '#ffc23c', at(x, .5, 0, 0, 0, PI / 2)]), ...[-.36, .36].map(x => [box(.1, .5, .69), '#ffc23c', at(x, .25, 0)]), [box(.18, .2, .08), '#fff1a8', at(0, .48, .34)]], true),
  kaefig: merge([[cyl(.95, 1, .16, 10), '#5d5148', at(0, .08, 0)], [cyl(1, .9, .18, 10), '#5d5148', at(0, 2.25, 0)], [cone(.8, .5, 10), '#6b5d52', at(0, 2.55, 0)], ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [cyl(.045, .045, 2.1, 5), '#8b8896', at(Math.cos(i * .628) * .86, 1.2, Math.sin(i * .628) * .86)])], true),
  zelt: merge([[cone(1.7, 2.3, 5), '#b3503f', at(0, 1.15, 0)], [cone(1.2, 1.7, 5), '#d06a50', at(0, 1.5, 0, 0, .1)], [box(.8, 1.2, .3), '#3b2b33', at(0, .5, 1.2, -.42)], [cyl(.04, .04, .9, 5), '#6b4640', at(0, 2.5, 0)], [box(.5, .28, .03), '#2f2830', at(.26, 2.75, 0)]], true),
  krug: merge([[ball(.3, 10, 8), '#c9704f', at(0, .3, 0, 0, 0, 0, 1, 1.1, 1)], [cyl(.16, .12, .2, 9), '#b0593b', at(0, .65, 0)], [cyl(.2, .2, .05, 9), '#d98a66', at(0, .75, 0)], [new THREE.TorusGeometry(.29, .03, 5, 12), '#ffd9a0', at(0, .35, 0, PI / 2)]]),
  leuchtpilz: merge([[cyl(.07, .11, .6, 7), '#f1ead9', at(0, .3, 0)], [new THREE.SphereGeometry(.32, 10, 6, 0, TAU, 0, PI * .5), '#ffffff', at(0, .56, 0, 0, 0, 0, 1, .8, 1)], [cyl(.05, .08, .35, 6), '#f1ead9', at(.3, .17, .1)], [new THREE.SphereGeometry(.18, 9, 5, 0, TAU, 0, PI * .5), '#ffffff', at(.3, .33, .1, 0, 0, 0, 1, .8, 1)]])
});
for (const k in GEO) if (!['kristall', 'leuchtpilz', 'truhe', 'kaefig', 'krug'].includes(k)) licht(GEO[k]);
const baum = (n, give, hp = 10) => ({ n, hp, tool: 'axt', give, r: .34, h: 4, tree: 1 }), erz = (n, give, tier, hp) => ({ n, hp, tool: 'spitz', tier, give, r: .7, h: 1 }), fels = (n, c) => ({ n, hp: 9, tool: 'spitz', give: { stein: c }, r: .95, h: 1.1 });
const NODE = {
  kirsche: baum('Kirschbaum', { holz: 5 }, 9), eiche: baum('Eiche', { holz: 6 }, 11), herbst: baum('Ahorn', { holz: 5 }), tanne: baum('Tanne', { holz: 6 }), palme: baum('Palme', { holz: 6 }, 12), kaktus: { ...baum('Kaktus', { holz: 3, kaktus: 2 }, 9), h: 2.4 }, schneetanne: baum('Schneetanne', { holz: 7 }, 14), riesenpilz: { ...baum('Riesenpilz', { holz: 5, sporen: 1 }, 15), h: 3 }, totbaum: baum('Moorbaum', { holz: 7 }, 14), kohlebaum: baum('Aschebaum', { holz: 5, kohle: 3 }, 17),
  fels: fels('Felsen', 5), rotfels: fels('Sandstein', 6), eisfels: fels('Eisfelsen', 6), basalt: fels('Basalt', 7), kohle: erz('Kohle', { kohle: 4 }, 1, 10), eisen: erz('Eisenerz', { eisenerz: 3 }, 1, 12), kristall: { ...erz('Kristall', { kristall: 2 }, 2, 16), r: .5, h: 1.3 }, gold: erz('Sonnenerz', { golderz: 3 }, 3, 26), silber: erz('Frosterz', { silbererz: 3 }, 4, 38), nebel: erz('Nebelerz', { nebelerz: 3 }, 5, 54), glas: erz('Glutgestein', { glaserz: 3 }, 6, 76),
  busch: { n: 'Beerenbusch', hp: 1, tool: 'hand', give: { beere: 3 }, r: .1, h: .9 }, truhe: { n: 'Truhe', hp: 1, tool: 'hand', give: {}, r: .6, h: .9, zu: 1 }, kaefig: { n: 'Käfig', hp: 1, tool: 'hand', give: {}, r: 1, h: 2.4, zu: 1 }, zelt: { n: 'Zelt', hp: 1e9, tool: 'hand', give: {}, r: 1.4, h: 2.2, fest: 1 }, krug: { n: 'Krug', hp: 1, tool: 'hand', give: {}, r: .28, h: .8, krug: 1 }, leuchtpilz: { n: 'Leuchtpilz', hp: 1e9, tool: 'hand', give: {}, r: .1, h: .6, fest: 1 }
};

// ---- Pflanzen & Erz verteilen
const swayMat = (amt, base) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: base ? THREE.FrontSide : THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n float sw=max(0.,position.y-${base.toFixed(1)}); transformed.x+=sin(uTime*1.4+instanceMatrix[3].x*.6+instanceMatrix[3].z*.4+position.y)*sw*${amt.toFixed(3)}; transformed.z+=cos(uTime*1.1+instanceMatrix[3].z*.7)*sw*${(amt * .6).toFixed(3)};\n${base ? ' float bA=fract(sin(dot(floor(instanceMatrix[3].xz*4.),vec2(12.99,78.23)))*43758.5),bB=fract(bA*57.3); vColor.rgb*=mix(vec3(.84,.86,.94),vec3(1.1,1.07,1.02),bA)*(1.+vec3(.09,-.02,-.1)*(bB-.5)*2.);' : ''}\n#endif`); if (!base) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; return m; };
const treeMat = swayMat(.022, 1.2), stiffMat = new THREE.MeshLambertMaterial({ vertexColors: true }), glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#2a8f92' }), grassMat = swayMat(.28, 0);
const nodeGrid = new Map(), gk = (x, z) => (x >> 2) + (z >> 2) * 64;
function nodesNear(x, z, r, fn) { for (let a = x - r >> 2; a <= x + r >> 2; a++) for (let b = z - r >> 2; b <= z + r >> 2; b++) { const l = nodeGrid.get(a + b * 64); if (l) for (const n of l) fn(n); } }
function setNodeMatrix(n, vis = 1, tilt = 0) { _e.set(tilt, n.rot, tilt * .6); _q.setFromEuler(_e); if (n.up) { _q.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.up)); } _m.compose(_v.set(n.x, n.y, n.z), _q, _s.setScalar(vis ? n.s : 0)); n.mesh.setze(n.slot, _m); }

const leuchtMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#fff' });
const pilzMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#667755' });
const WALD = [null, (b, h, r) => r < .55 ? 'kaktus' : b === 3 || r > .8 ? 'palme' : 'kaktus', () => 'schneetanne', (b, h, r) => r < .5 ? 'riesenpilz' : 'totbaum', () => 'kohlebaum'], FELS = ['fels', 'rotfels', 'eisfels', 'fels', 'basalt'];
function scatter() {
  const r = rng(W.seed * 7 + 5), list = [], T = W.isl, I = ISL[T], far = (x, z, d) => { for (const n of list) if ((n.x - x) ** 2 + (n.z - z) ** 2 < d * d) return false; return true; };
  const add = (t, x, y, z, s = 1, up, ex) => { const n = { t, x, y, z, s, rot: r() * TAU, up, hp: NODE[t].hp, alive: true, ...ex }; list.push(n); return n; }; W.camps = [];
  if (T === 5) scatterTiefe(add, r); else {
    // Monsterlager mit Truhe, eines davon mit Gefangenem
    for (let i = 0; i < 2500 && W.camps.length < 5; i++) { const x = 26 + r() * 204, z = 26 + r() * 204, h = H0(x, z); if (h < SEA + 1.5 || Math.hypot(x - W.spawn.x, z - W.spawn.z) < (i > 1500 ? 28 : 40) || Math.hypot(x - W.altar.x, z - W.altar.z) < 34 || W.camps.some(c => Math.hypot(c.x - x, c.z - z) < 38)) continue; let ok = D(x, h - .6, z) > 0; for (let a = 0; a < 6 && ok; a++) { const q = H0(x + Math.cos(a) * 4.5, z + Math.sin(a) * 4.5); if (Math.abs(q - h) > (i > 1200 ? 2.6 : 1.5) || q < SEA + .8) ok = false; } if (!ok) continue;
      const c = { x, y: h, z, i: W.camps.length, npc: I.npc[W.camps.length] }; W.camps.push(c); const o = (dx, dz) => [x + dx, H0(x + dx, z + dz) - .05, z + dz]; add('zelt', ...o(-3.4, -1.6), 1).rot = 1.1; add('zelt', ...o(3.2, -2.4), .9).rot = -.8; c.truhe = add('truhe', ...o(0, -2.6), 1.15, null, { rot: 0, camp: c.i }); if (c.npc) c.kaefig = add('kaefig', ...o(3, 2.6), 1, null, { camp: c.i, npc: c.npc }); }
    for (let i = 0, n = 0; i < 1500 && n < 7; i++) { const x = 14 + r() * 228, z = 14 + r() * 228, h = H0(x, z); if (h < SEA + 1.4 || !far(x, z, 9) || Math.hypot(x - W.spawn.x, z - W.spawn.z) < 25 || Math.hypot(x - W.altar.x, z - W.altar.z) < 20 || D(x, h - .6, z) <= 0) continue; normalAt(x, h, z, _n); if (_n.y < .85) continue; add('truhe', x, h - .05, z, 1); n++; }
    const max = [560, 330, 420, 430, 300][T], home = T === 0; for (let i = 0; i < 6400 && list.length < max; i++) {
      const x = 8 + r() * (S - 16), z = 8 + r() * (S - 16), h = H0(x, z); if (h < SEA + 1.1 || Math.hypot(x - W.altar.x, z - W.altar.z) < 17) continue;
      if (D(x, h - .6, z) <= 0) continue; normalAt(x, h, z, _n); const b = biome(x, z), k = r(), dens = fbm(x / 30 + 5, z / 30, 2); if (Math.hypot(x - W.spawn.x, z - W.spawn.z) < (home ? 11 : 6) || W.camps.some(c => Math.hypot(c.x - x, c.z - z) < 7)) continue;
      if (k < .1) { if (far(x, z, 4)) add(FELS[T], x, h - .1, z, .7 + r() * .7); continue; } if (home && k < .17 && _n.y > .85 && h < SEA + 15) { if (far(x, z, 3)) add('busch', x, h - .05, z, .9 + r() * .4); continue; }
      if (_n.y < .74 || h > SEA + 23 || dens < -.12 + r() * .3 - (home ? .1 : .16) || !far(x, z, home ? 3.1 : 3.8)) continue;
      const t = home ? (h > SEA + 11 || b === 3 ? (r() < .8 ? 'tanne' : 'eiche') : b === 1 ? (r() < .85 ? 'kirsche' : 'eiche') : b === 2 ? 'herbst' : (r() < .75 ? 'eiche' : 'kirsche')) : WALD[T](b, h, r()); add(t, x, h - .12, z, .85 + r() * .5);
    }
    for (const [t, n] of I.erz) for (let i = 0, c = 0; i < 3000 && c < n; i++) { const x = 12 + r() * 232, z = 12 + r() * 232, h = H0(x, z); if (h < SEA + 1.6 + (T === 0 && t === 'eisen' ? 8 : 0) || !far(x, z, 3.5) || D(x, h - .6, z) <= 0 || Math.hypot(x - W.altar.x, z - W.altar.z) < 17 || Math.hypot(x - W.spawn.x, z - W.spawn.z) < 18) continue; add(t, x, h - .1, z, .9 + r() * .3); c++; }
    const pool = I.erz.flatMap(([t, , n]) => Array(n).fill(t)); for (const w of W.worms) { for (let i = 7; i < w.length; i += 2) { // Erz an den Höhlenwänden
      const p = w[i], a = r() * TAU, e = -.7 + r() * 1.3, dx = Math.cos(a) * Math.cos(e), dy = Math.sin(e), dz = Math.sin(a) * Math.cos(e); if (r() < .3) continue;
      for (let t = 0; t < 6; t += .15) if (D(p.x + dx * t, p.y + dy * t, p.z + dz * t) > 0) { const x = p.x + dx * t, y = p.y + dy * t, z = p.z + dz * t; normalAt(x, y, z, _n); if (H0(x, z) - y < 3) break; let k = pool[r() * pool.length | 0]; if (T === 0) k = i > w.length * .45 && r() < .65 ? 'kristall' : r() < .7 ? 'eisen' : 'kohle'; add(k, x, y, z, .75 + r() * .4, new THREE.Vector3(_n.x, _n.y, _n.z)); break; } }
      const q = w[w.length - 1], y = terrainBelow(q.x, q.z, q.y, 8); if (y > 1) add('truhe', q.x, y - .05, q.z, 1.1, null, { tief: 1 }); }
  }
  if (T < 5) { const q = rng(W.seed * 13 + T * 7 + 3), leg = (t, n, u, o = {}) => { for (let i = 0, c = 0; i < 2600 && c < n; i++) { const x = 10 + q() * 236, z = 10 + q() * 236, h = H0(x, z); if (h < SEA + (o.strand ? .35 : 1.2) || o.strand && h > SEA + 1.3 || D(x, h - .5, z) <= 0 || Math.hypot(x - W.altar.x, z - W.altar.z) < 15 || Math.hypot(x - W.spawn.x, z - W.spawn.z) < (o.nah || 12) || !far(x, z, o.ab || 2)) continue; add(t, x, h - .04, z, .9 + q() * .35, u); c++; } }; leg(KRAUT[T], 34); leg('muschel', T === 4 ? 0 : 22, null, { strand: 1, nah: 6 }); hoehlenFuellen(add, T); for (let k = 0; k < 3; k++) { for (let i = 0; i < 300; i++) { const x = 30 + q() * 196, z = 30 + q() * 196, h = H0(x, z); if (h < SEA + 2 || D(x, h - .6, z) <= 0 || Math.hypot(x - W.altar.x, z - W.altar.z) < 24 || Math.hypot(x - W.spawn.x, z - W.spawn.z) < 40) continue; for (let j = 0; j < 5; j++) { const a = q() * TAU, d = 1 + q() * 3.5, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; add('sternerz', X, H0(X, Z) - .1, Z, .8 + q() * .5); } break; } } }
  W.nodes = list; nodeGrid.clear(); const groups = new Map();
  list.forEach((n, i) => { n.i = i; const k = gk(n.x, n.z); (nodeGrid.get(k) || nodeGrid.set(k, []).get(k)).push(n); const g = n.t; (groups.get(g) || groups.set(g, []).get(g)).push(n); });
  for (const g of groups.values()) { const t = g[0].t, q = NODE[t], im = new Schwarm({ geo: hohl(GEO[t]), n: g.length, art: q.tree || t === 'zelt' || t === 'kaefig' ? 2 : 1, grob: q.tree || t === 'zelt' || t === 'kaefig' || t === 'busch' ? hohl(grob(GEO[t])) : null, mat: NODE[t].tree && t !== 'riesenpilz' || t === 'busch' ? treeMat : t === 'kristall' ? glowMat : ['sternerz', 'lebkr', 'schrein', 'riesenpilz', 'gold', 'silber', 'nebel', 'glas'].includes(t) ? pilzMat : t === 'leuchtpilz' ? leuchtMat : instMat(stiffMat) }); g.forEach((n, i) => { n.mesh = im; n.slot = i; setNodeMatrix(n); }); }

  dekoBoden(list);
  // Blumen und Kleinkram
  const fl = (c, m = '#ffd45e') => merge([[cyl(.015, .022, .36, 4), '#5da04c', at(0, .18, 0)], [ico(.05, 0), '#6fb85a', at(.07, .1, 0, 0, 0, -.6, 1.7, .4, .8)], ...[0, 1, 2, 3, 4].map(i => [ico(.07, 0), c, at(Math.cos(i * 1.257) * .085, .38, Math.sin(i * 1.257) * .085, 0, 0, 0, 1, .5, 1)]), [ico(.05, 0), m, at(0, .41, 0)]]);
  const kiesel = (a, b) => merge([[lumpy(ico(.16, 0), .3, 3), a, at(0, .05, 0, 0, 0, 0, 1.2, .7, 1)], [lumpy(ico(.1, 0), .3, 5), b, at(.24, .03, .1, 0, 1)], [lumpy(ico(.07, 0), .3, 7), a, at(-.12, .02, .22, 1)]], true), farn = (a, b) => merge([0, 1, 2, 3, 4, 5].map(i => [cone(.11, .62, 3), i % 2 ? a : b, at(Math.cos(i * 1.05) * .17, .17, Math.sin(i * 1.05) * .17, Math.sin(i * 1.05) * 1.05, 0, -Math.cos(i * 1.05) * 1.05, 1, 1, .35)]), true), pilz = c => merge([[cyl(.03, .045, .17, 6), '#fff0dc', at(0, .08, 0)], [new THREE.SphereGeometry(.1, 7, 4, 0, TAU, 0, PI * .5), c, at(0, .15, 0)], [cyl(.022, .03, .1, 6), '#fff0dc', at(.13, .05, .05)], [new THREE.SphereGeometry(.065, 7, 4, 0, TAU, 0, PI * .5), c, at(.13, .09, .05)]], true), ast = c => merge([[cyl(.03, .045, .8, 5), c, at(0, .05, 0, 0, 0, PI / 2)], [cyl(.018, .03, .32, 4), c, at(.16, .07, .12, 1.1, 0, .9)]], true);
  const K = [
    [[fl('#ffffff'), 620], [fl('#ff8fb0', '#fff'), 560], [fl('#8fa8ff'), 420], [fl('#ffd45e', '#ff9340'), 380], [kiesel('#a9a6b0', '#8b8893'), 900], [farn('#5fae5a', '#79c765'), 800], [pilz('#e0584f'), 380], [ast('#7a5638'), 260]],
    [[fl('#ff8f6a'), 420], [kiesel('#d08a5e', '#b8704e'), 1500], [farn('#a9b05a', '#c4bd6a'), 420], [merge([[lumpy(cap2(.04, .3), .1, 2), '#fff0dc', at(0, .06, 0, 0, .3, PI / 2)], [ball(.06, 6, 5), '#fff0dc', at(.2, .07, 0)], [ball(.06, 6, 5), '#fff0dc', at(-.2, .06, .03)]], true), 120], [ast('#b09070'), 300]],
    [[merge([[lumpy(ico(.42, 1), .18, 3), '#ffffff', at(0, 0, 0, 0, 0, 0, 1.5, .42, 1.1)], [lumpy(ico(.24, 1), .18, 5), '#eaf3fb', at(.5, 0, .2, 0, 0, 0, 1.3, .45, 1)]], true), 1500], [kiesel('#a9c6e0', '#8d9db3'), 900], [merge([0, 1, 2, 3].map(i => [cone(.06, .3 + i % 2 * .2, 4), i % 2 ? '#d4f0ff' : '#a5d8f5', at(Math.cos(i * 1.6) * .1, .12, Math.sin(i * 1.6) * .1, Math.sin(i * 1.6) * .35, 0, -Math.cos(i * 1.6) * .35)]), true), 520], [farn('#8fb8b0', '#b9d6d0'), 420]],
    [[fl('#b7ffd9'), 1100], [fl('#c9a8ff'), 800], [farn('#4f7a4a', '#6a9058'), 1500], [pilz('#8a5fc0'), 700], [merge([0, 1, 2, 3].map(i => [cyl(.018, .025, 1.1 + i % 2 * .3, 4), '#6f8a4f', at(Math.cos(i * 1.7) * .12, .5, Math.sin(i * 1.7) * .12)]).concat([0, 1].map(i => [cap2(.045, .2), '#6b4a35', at(Math.cos(i * 3.4) * .12, 1.05 + i * .1, Math.sin(i * 3.4) * .12)])), true), 500], [ast('#5d5148'), 420]],
    [[kiesel('#4a4250', '#2f2830'), 1700], [merge([[lumpy(ico(.17, 0), .3, 3), '#2f2830', at(0, .04, 0)], [ico(.09, 0), '#ff7a3a', at(.06, .1, .06)], [ico(.05, 0), '#ffd166', at(-.09, .08, .05)]], true), 700], [merge([0, 1, 2].map(i => [cone(.13, .5 + i * .22, 5), i % 2 ? '#5a5160' : '#453c48', at((i - 1) * .22, .18, i % 2 * .16, 0, 0, (i - 1) * -.25)]), true), 620], [ast('#2f2830'), 420]], []][W.isl]; W.tufts = [];
  K.forEach(([g, count], kn) => {
    const l = []; for (let i = 0; i < count * 1.5; i++) { const x = 6 + r() * (S - 12), z = 6 + r() * (S - 12), h = H0(x, z); if (h < SEA + (W.isl === 3 ? .3 : 1) || D(x, h - .5, z) <= 0) continue; normalAt(x, h, z, _n); if (_n.y < .8 || fbm(x / 13 + kn * 9, z / 13, 2) < -.02 || DKB.weg[Math.round(x) + Math.round(z) * NX] > 90) continue; if (W.isl === 0 && h > SEA + 18 && kn !== 4) continue; if (Math.hypot(x - W.altar.x, z - W.altar.z) < 11) continue; l.push([x, h - .09, z]); }
    if (l.length) { const im = new Schwarm({ geo: g, mat: schrumpfMat(kn < 3 && W.isl !== 4 && W.isl !== 2 ? grassMat : stiffMat), n: l.length, art: 0, schatten: false }); l.forEach((p, i) => { _m.compose(_v.set(...p), _q.setFromEuler(_e.set(0, r() * TAU, 0)), _s.setScalar(.75 + r() * .7)); im.setze(i, _m); }); W.tufts.push({ im, l }); }
  });
  grasMaske();
}
function clearTufts(x, y, z, r) { for (const t of W.tufts) for (let i = 0; i < t.l.length; i++) { const p = t.l[i]; if (Math.abs(p[0] - x) < r + .4 && Math.hypot(p[0] - x, p[1] - y, p[2] - z) < r + .4) t.im.setze(i, _m.makeScale(0, 0, 0)); } if (Math.abs(H0(x, z) - y) < r + 1) grasWeg(x, z, r + .25); }

// ---- Gras: ein Feld, das mit der Kamera mitwandert. Höhe, Farbe und Dichte kommen aus Karten der Insel.
const GD = new Uint8Array(LAYER), GB = new Uint8Array(LAYER), GW = new Uint8Array(LAYER), GC = new Uint8Array(LAYER), FA = new Uint8Array(LAYER * 4), GN = 21000, GF = 58;
const hTex = new THREE.DataTexture(new Uint16Array(LAYER), NX, NX, THREE.RedFormat, THREE.HalfFloatType), dTex = new THREE.DataTexture(GD, NX, NX, THREE.RedFormat, THREE.UnsignedByteType), cTex = new THREE.DataTexture(FA, NX, NX, THREE.RGBAFormat, THREE.UnsignedByteType); for (const t of [hTex, dTex, cTex]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; }
const grasU = { uTime, uH: { value: hTex }, uD: { value: dTex }, uC: { value: cTex }, uF: { value: new THREE.Vector2(128, 128) }, uP: { value: [new THREE.Vector3(0, -99, 0), new THREE.Vector3(0, -99, 0)] }, uW: { value: 1 } };
const grasMat2 = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); grasMat2.onBeforeCompile = s => {
  Object.assign(s.uniforms, grasU); s.vertexShader = 'uniform float uTime,uW; uniform sampler2D uH,uD,uC; uniform vec2 uF; uniform vec3 uP[2]; attribute vec4 ort; varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec2 q=mod(ort.xy*${GF}.-uF,${GF}.)-${GF / 2}.+uF; vec2 uv0=(q+.5)/257.; float dn=texture2D(uD,uv0).r; float rand=clamp((${GF / 2 - 1}.-length(q-uF))/7.,0.,1.); float gr=dn>ort.z*.95+.03?rand*(.55+.75*dn)*(.7+.6*ort.w):0.; float an=ort.w*39.; mat2 ro=mat2(cos(an),sin(an),-sin(an),cos(an)); vec3 transformed=position*vec3(1.15,1.,1.15); transformed.xz=ro*transformed.xz; float ho=position.y; gr*=smoothstep(1.3,2.8,distance(q,cameraPosition.xz)); transformed*=gr; float gh=texture2D(uH,uv0).r;
    float bw=sin(uTime*1.5+q.x*.35+q.y*.22)*.5+sin(uTime*2.7+q.x*.9-q.y*.6)*.22; transformed.xz+=vec2(1.,.55)*bw*ho*ho*.62*gr*uW; for(int i=0;i<2;i++){ vec2 dd=q-uP[i].xz; float L=length(dd); float pu=smoothstep(1.05,.2,L)*step(abs(gh-uP[i].y),1.2); transformed.xz+=dd/max(L,.05)*pu*ho*1.1; transformed.y*=1.-pu*.55; }
    transformed+=vec3(q.x,gh-.05,q.y); vec3 gc=texture2D(uC,uv0).rgb; vG=gc*(.8+ho*.5+(ort.w-.5)*.16)+vec3(.035,.045,0.)*ho;`);
  s.fragmentShader = 'varying vec3 vG;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
};
// Die Büschel liegen nach Kacheln sortiert. Auf die Grafikkarte kommen nur Kacheln, die im Blick liegen und auf denen etwas wächst.
const GK = 8, GKW = GF / GK, grasAb = new Uint32Array(GK * GK + 1), GM = new Uint8Array(65 * 65); let grasOrt, grasTeil = 1, grasX = 1e9, grasZ = 0;
function grasKacheln(o) { const L = Array.from({ length: GK * GK }, () => []); for (let i = 0; i < GN; i++) L[(o[i * 4] * GK | 0) + (o[i * 4 + 1] * GK | 0) * GK].push(i); const s = new Float32Array(GN * 4); let n = 0; L.forEach((l, k) => { grasAb[k] = n; for (const i of l) s.set(o.subarray(i * 4, i * 4 + 4), n++ * 4); }); grasAb[GK * GK] = n; return s; }
const waechst = (x, z) => { const a = clamp(Math.floor((x - GKW / 2) / 4), 0, 64), b = clamp(Math.floor((x + GKW / 2) / 4), 0, 64), c = clamp(Math.floor((z - GKW / 2) / 4), 0, 64), d = clamp(Math.floor((z + GKW / 2) / 4), 0, 64); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) if (GM[i + j * 65]) return true; return false; };
function grasWaehle(neu) { // neu: die Kamera hat sich bewegt
  const F = grasU.uF.value; if (!gras.visible || !neu && Math.abs(F.x - grasX) + Math.abs(F.y - grasZ) < 1.2) return; grasX = F.x; grasZ = F.y; const at = gras.geometry.attributes.ort, H = GF / 2; let n = 0;
  const sicht = (x, z) => Math.hypot(x - F.x, z - F.y) < H + 4.5 && waechst(x, z) && SICHT.kugel(x, H0(x, z), z, 8);
  for (let k = 0; k < GK * GK; k++) { const bx = (k % GK + .5) * GKW, bz = ((k / GK | 0) + .5) * GKW, x = ((bx - F.x) % GF + GF) % GF - H + F.x, z = ((bz - F.y) % GF + GF) % GF - H + F.y, rx = Math.abs(x - F.x) > H - GKW ? x > F.x ? x - GF : x + GF : 0, rz = Math.abs(z - F.y) > H - GKW ? z > F.y ? z - GF : z + GF : 0;
    if (!(sicht(x, z) || rx && sicht(rx, z) || rz && sicht(x, rz) || rx && rz && sicht(rx, rz))) continue; const a = grasAb[k], c = Math.ceil((grasAb[k + 1] - a) * grasTeil); at.array.set(grasOrt.subarray(a * 4, (a + c) * 4), n * 4); n += c; }
  gras.geometry.instanceCount = n; if (n) { at.clearUpdateRanges(); at.addUpdateRange(0, n * 4); at.needsUpdate = true; }
}
const gras = (() => { const g = new THREE.InstancedBufferGeometry(), P = [], N = []; for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * .13, z = Math.sin(a) * .13, h = .34 + (i * 7 % 4) * .075, w = .05, lx = Math.cos(a) * .13, lz = Math.sin(a) * .13, tx = -Math.sin(a) * w, tz = Math.cos(a) * w; P.push(x - tx, 0, z - tz, x + tx, 0, z + tz, x + lx, h, z + lz); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const o = new Float32Array(GN * 4), r = rng(77); for (let i = 0; i < GN * 4; i++) o[i] = r(); grasOrt = grasKacheln(o); g.setAttribute('ort', new THREE.InstancedBufferAttribute(o, 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = GN; const m = new THREE.Mesh(g, grasMat2); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; scene.add(m); return m; })();
function grasMaske() { // Grunddichte: Wiesen, Lichtungen, Hänge
  DKB.gras = true; gras.visible = W.isl < 4; GW.fill(0); GC.fill(0); const hd = hTex.image.data; for (let z = 0; z < NX; z++) for (let x = 0; x < NX; x++) { const i = x + z * NX, h = W.h0[i]; hd[i] = THREE.DataUtils.toHalfFloat(h); terrainColor(x, h, z, _c); FA[i * 4] = clamp(_c.r, 0, 1) * 255; FA[i * 4 + 1] = clamp(_c.g, 0, 1) * 255; FA[i * 4 + 2] = clamp(_c.b, 0, 1) * 255; FA[i * 4 + 3] = 255; let d = 0; if (h > SEA + (W.isl === 3 ? .25 : 1.35) && _n.y > .74 && D(x, h - .8, z) > 0) { const f = fbm(x / 17 + 3, z / 17, 3); d = [clamp(.62 + f * 1.5, .14, 1), clamp(f * 1.6 - .12, 0, .5), clamp(f * 1.2 - .16, 0, .32), clamp(.7 + f * 1.4, .2, 1)][W.isl] || 0; d *= smooth(.74, .86, _n.y); if (W.isl === 0) d *= 1 - smooth(SEA + 14, SEA + 18, h); if (Math.hypot(x - W.altar.x, z - W.altar.z) < 13) d = 0; } GB[i] = d * 255 * (1 - smooth(50, 150, DKB.weg[i])) * (1 - smooth(90, 220, DKB.laub[i]) * .45); } GD.set(GB); GM.fill(0); for (let z = 0; z < NX; z++) for (let x = 0; x < NX; x++) if (GB[x + z * NX] > 7) GM[(x >> 2) + (z >> 2) * 65] = 1; grasX = 1e9; DKB.gras = false; hTex.needsUpdate = dTex.needsUpdate = cTex.needsUpdate = true;
}
function grasNeu(x0, x1, z0, z1) { for (let z = Math.max(0, z0); z <= Math.min(S, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(S, x1); x++) { const i = x + z * NX; GD[i] = GW[i] || GC[i] ? 0 : GB[i]; } dTex.needsUpdate = true; }
function grasWeg(x, z, r) { const x0 = Math.floor(x - r), x1 = Math.ceil(x + r), z0 = Math.floor(z - r), z1 = Math.ceil(z + r); for (let Z = Math.max(0, z0); Z <= Math.min(S, z1); Z++) for (let X = Math.max(0, x0); X <= Math.min(S, x1); X++) if (Math.hypot(X - x, Z - z) <= r + .3) GW[X + Z * NX] = 1; grasNeu(x0, x1, z0, z1); }
function grasDecke(x, z, v, r = 1) { const x0 = Math.round(x - r), x1 = Math.round(x + r), z0 = Math.round(z - r), z1 = Math.round(z + r); for (let Z = Math.max(0, z0); Z <= Math.min(S, z1); Z++) for (let X = Math.max(0, x0); X <= Math.min(S, x1); X++) GC[X + Z * NX] = Math.max(0, GC[X + Z * NX] + v); grasNeu(x0, x1, z0, z1); }

// ---- Meer
const waterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime, hm: { value: null }, c1: { value: new THREE.Color('#7fe0d1') }, c2: { value: new THREE.Color('#1a7599') }, lava: { value: 0 }, sdir: { value: new THREE.Vector3(0, 1, 0) }, himmel: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, sun: { value: new THREE.Color(1, 1, 1) }, amb: { value: 1 }, near: { value: 60 }, far: { value: 200 } },
  vertexShader: `uniform float uTime,lava; uniform sampler2D hm; varying vec3 w; varying float fd,tf; float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
  void main(){ vec4 p=modelMatrix*vec4(position,1.); vec2 o=p.xz; bool aus=o.x<1.||o.y<1.||o.x>255.||o.y>255.; float h=aus?2.2:texture2D(hm,(o+.5)/257.).r; tf=12.-h; float t=uTime*(lava>.5?.35:1.), A=clamp(tf*.16,.04,1.)*(lava>.5?.5:1.);
  if(!aus){ p.x+=(hs(o)-.5)*.9; p.z+=(hs(o+7.)-.5)*.9; } p.y+=A*(sin(o.x*.21+o.y*.09+t*1.05)*.3+sin(o.y*.27-o.x*.13+t*.83)*.24+sin(o.x*.62+o.y*.55+t*1.7)*.11+(hs(o+3.)-.5)*.16*sin(t*1.3+hs(o)*6.3)); w=p.xyz; vec4 v=viewMatrix*p; fd=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader: `uniform float uTime,amb,near,far,lava; uniform vec3 c1,c2,sdir,himmel; uniform sampler2D hm; uniform vec3 fogC,sun; varying vec3 w; varying float fd,tf;
  float n(vec2 p){ return sin(p.x*1.7+sin(p.y*1.3+uTime*.6))*sin(p.y*1.9+sin(p.x*1.1-uTime*.5)); }
  void main(){ vec3 N=normalize(cross(dFdx(w),dFdy(w))); if(N.y<0.) N=-N; vec3 V=normalize(cameraPosition-w); float d=(w.x<0.||w.z<0.||w.x>256.||w.z>256.)?9.8:12.-texture2D(hm,(w.xz+.5)/257.).r; float k=smoothstep(0.,7.,d);
  vec3 c=mix(c1,c2,k); float sl=dot(N,normalize(sdir)); c*=.72+.5*clamp(sl,0.,1.)+N.x*.16; c+=smoothstep(.05,.42,(w.y-12.)*(1.-lava))*vec3(.09,.13,.12);
  float f=smoothstep(.85,.15,d+.3*sin(uTime*1.1+w.x*.4+w.z*.3)+.2*n(w.xz*1.6)); float ring=smoothstep(.1,.0,abs(fract(d*.42-uTime*.11)-.5)-.02)*smoothstep(3.,1.,d)*step(-.35,n(w.xz*.8)); f=max(f,ring*.55); c=mix(c,mix(vec3(1.),vec3(1.,.95,.6),lava),f*.85);
  if(lava>.5){ float kr=smoothstep(.1,.7,n(w.xz*.3+uTime*.05)+N.x*1.4); c=mix(c,vec3(.27,.1,.11)*(.8+N.x*1.6),kr*.85); c*=1.08; }
  else { c*=mix(vec3(amb),sun,.6); float fr=pow(1.-max(dot(N,V),0.),4.); c=mix(c,himmel,fr*.55); float sp=pow(max(dot(N,normalize(normalize(sdir)+V)),0.),90.); c+=sun*sp*.85; }
  float a=mix(.62,.94,k); a=max(a,f*.9); a=max(a,lava); float fo=smoothstep(near,far,fd); gl_FragColor=vec4(mix(c,fogC,fo),mix(a,1.,fo)); }` });
let sea;
function buildSea() {
  sea = new THREE.Group(); W.group.add(sea); const F = 128, q = 4; for (let Z0 = -256; Z0 < 512; Z0 += F) for (let X0 = -256; X0 < 512; X0 += F) { const p = [], weit = X0 < -128 || Z0 < -128 || X0 >= 384 || Z0 >= 384; for (let z = Z0; z < Z0 + F; z += weit ? 8 : q) for (let x = X0; x < X0 + F; x += weit ? 8 : q) { let low = x < 0 || z < 0 || x >= S || z >= S; if (!low) for (let a = 0; a <= q && !low; a++) for (let b = 0; b <= q; b++) if (W.h0[x + a + (z + b) * NX] < SEA + .4) { low = true; break; }
    if (!low) continue; if (weit) { p.push(x, 0, z, x, 0, z + 8, x + 8, 0, z, x + 8, 0, z, x, 0, z + 8, x + 8, 0, z + 8); continue; } const fine = x >= 0 && z >= 0 && x < S && z < S ? 2 : q; for (let a = 0; a < q; a += fine) for (let b = 0; b < q; b += fine) { const X = x + a, Z = z + b; if (fine === 2) { let t = 99; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) t = Math.min(t, W.h0[X + i + (Z + j) * NX]); if (t > SEA + .4) continue; } if ((X + Z) / fine % 2) p.push(X, 0, Z, X, 0, Z + fine, X + fine, 0, Z + fine, X, 0, Z, X + fine, 0, Z + fine, X + fine, 0, Z); else p.push(X, 0, Z, X, 0, Z + fine, X + fine, 0, Z, X + fine, 0, Z, X, 0, Z + fine, X + fine, 0, Z + fine); } }
  if (!p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 2; const m = new THREE.Mesh(g, waterMat); m.position.y = SEA; m.renderOrder = 2; m.matrixAutoUpdate = false; m.updateMatrix(); sea.add(m); }
  { const u = waterMat.uniforms; u.hm.value = hTex; u.c1.value.set(ISL[W.isl].wasser[0]); u.c2.value.set(ISL[W.isl].wasser[1]); wasserFarbe(); u.lava.value = ISL[W.isl].lava ? 1 : 0; }
}

// ---- Altar auf dem Gipfel
let altarGlow;
function buildAltar() {
  const a = W.altar, g = [], cc = [['#8f8ca0', '#a5a2b4'], ['#c9805a', '#e0a070'], ['#8fb3cf', '#b5d4ea'], ['#6f756a', '#858b78'], ['#4a4250', '#5f5463']][W.isl]; a.y = surfaceY(a.x, a.z); for (let i = 0; i < 9; i++) { const w = i / 9 * TAU; g.push([lumpy(box(1, 3.4 + (i * 7 % 3) * .5, .8), .1, i + 50), cc[i % 2], at(Math.cos(w) * 12.5, 1.3, Math.sin(w) * 12.5, 0, -w, (i % 3 - 1) * .08)]); }
  g.push([cyl(1.5, 1.9, .5, 9), cc[0], at(0, .2, 0)], [cyl(.75, 1, .8, 7), cc[1], at(0, .8, 0)]); const m = new THREE.Mesh(merge(g, true), stiffMat); m.position.set(a.x, a.y, a.z); m.castShadow = m.receiveShadow = true; W.group.add(m);
  altarGlow = new THREE.Mesh(heartGeo(.55), new THREE.MeshLambertMaterial({ color: '#ff5d78', emissive: '#b02440' })); altarGlow.position.set(a.x, a.y + 2, a.z); W.group.add(altarGlow);
}
function heartGeo(s) { const h = new THREE.Shape(); h.moveTo(0, -.9); h.bezierCurveTo(-1.5, .1, -.95, 1.15, 0, .5); h.bezierCurveTo(.95, 1.15, 1.5, .1, 0, -.9); const g = new THREE.ExtrudeGeometry(h, { depth: .35, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -.17); g.scale(s, s, s); return g; }

// ---- Alles erzeugen
const tick = () => new Promise(r => setTimeout(r, 0));
async function buildWorld(seed, progress, isl = 0, floor = 0) {
  W.ready = false; W.isl = isl; W.floor = floor; const trf = isl === 5 && floor >= 1000; if (trf) seed = trSaat(seed, floor); W.thema = trf ? trThema(floor) : ((floor - 1) / 5 | 0) % 5 || 0; W.seed = seed = (seed + isl * 7919 + floor * 104729) >>> 0; seedNoise(seed); W.dirty.clear(); setPalette(); W.cam.value = [.64, .78, .9, .8, .98, 1.5][isl]; { const lg = (trf ? TRFARB : TIEFTHEMA)[W.thema].g; leuchtMat.emissive.set(lg).multiplyScalar(.85); leuchtMat.color.set(lg); }
  for (const s of [...schwaerme]) if (!s.bleibt) s.weg(); for (const c of [...W.group.children]) { W.group.remove(c); if (c.isInstancedMesh) { c.dispose(); } else c.traverse(m => m.geometry && m.geometry.dispose()); } W.chunks = []; W.gruben.length = 0; W.block = []; W.blockD.clear(); W.rooms = []; W.flug = W.fst = null; W.dock = null; W.tufts = []; altarGlow = null;
  const d = W.dens, r = rng(seed * 3 + 1);
  if (isl === 5) { W.h0.fill(60); W.bio.fill(0); d.fill(5); W.altar = { x: -999, y: 0, z: -999 }; W.worms = []; digTiefe(r); progress(.3); await tick(); scatter(); }
  else {
    W.altar = { x: ALTAR[isl][0], y: 40, z: ALTAR[isl][1] };
    for (let z = 0; z < NX; z++) for (let x = 0; x < NX; x++) { const i = x + z * NX; W.h0[i] = heightFn(x, z); const b = noise(x / 60 + 3, z / 60) * 26; W.bio[i] = z + b > 150 ? 1 : x + b < 100 ? 2 : z + b < 78 ? 3 : 0; }
    for (let y = 0; y < NY; y++) for (let i = 0; i < LAYER; i++) d[y * LAYER + i] = W.h0[i] - y;
    progress(.12); await tick();
    let sp = null; for (let z = 250; z > 128 && !sp; z--) if (H0(128, z) > SEA + 1.2) sp = z; W.dock = { x: 128, z: sp || 200 }; W.spawn = { x: 128, z: (sp || 200) - 6 };
    // Höhlen: gewundene Gänge mit Eingang an einem Hang
    W.worms = []; let tries = 0; const mh = isl === 3 ? 1.6 : 3.5, want = [9, 6, 7, 6, 7][isl];
    while (W.worms.length < want && tries++ < 900) {
      let x = 30 + r() * 196, z = 30 + r() * 196; const h = H0(x, z); if (h < SEA + mh || Math.hypot(x - W.spawn.x, z - W.spawn.z) < 18 || Math.hypot(x - W.altar.x, z - W.altar.z) < 24) continue; if (W.worms.some(w => Math.hypot(w[0].x - x, w[0].z - z) < 30)) continue;
      let a = Math.atan2(H0(x, z + 3) - H0(x, z - 3), H0(x + 3, z) - H0(x - 3, z)), p = -.42, y = h + .6; const w = [], n = 46 + r() * 34 | 0, base = 1.9 + r() * .7;
      for (let i = 0; i < n; i++) { const R = i < 5 ? 2 : base + Math.sin(i * .5) * .5 + (i === n - 1 || i === (n / 2 | 0) ? 2.2 : 0); w.push({ x, y, z, R }); x = clamp(x + Math.cos(a) * Math.cos(p) * 1.4, 8, 248); z = clamp(z + Math.sin(a) * Math.cos(p) * 1.4, 8, 248); y += Math.sin(p) * 1.4; a += (r() - .5) * .55; p = clamp(p + (r() - .5) * .3, -.45, i > 14 ? .3 : -.15);
        if (y < 5.5) p = .2; if (i > 6 && H0(x, z) - y < 4.5) p = -.4; if (H0(x, z) < SEA + 1) a += 1; }
      if (tries < 700 && w.some((q, i) => i > 8 && (H0(q.x, q.z) < SEA || H0(q.x, q.z) - q.y < q.R + 1))) continue;
      W.worms.push(w); for (const q of w) carve(q.x, q.y, q.z, q.R, -1);
    }
    progress(.2); await tick();
    W.spawn.y = surfaceY(W.spawn.x, W.spawn.z); W.altar.y = surfaceY(W.altar.x, W.altar.z);
    buildSea(); buildAltar(); buildDock(); scatter();
  }
  progress(.35); await tick();
  let t = performance.now(); for (let k = 0; k < 256; k++) { meshChunk(k); if (performance.now() - t > 40) { progress(.35 + .6 * k / 256); await tick(); t = performance.now(); } }
  flushTerrain(1); makeMap(); W.ready = true; progress(1);
}

// ---- Bootssteg
function buildDock() {
  const o = W.dock, g = [], y = SEA + .95; for (let i = 0; i < 13; i++) g.push([box(2.3, .12, .78), i % 2 ? '#c89664' : '#b8835a', at(0, 0, i * .85 - 1.5)]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.push([cyl(.13, .15, 4.6, 7), '#7d5540', at(1.1 * s, -1.6, i * 3.2 - .8)], [ball(.17, 8, 6), '#ffd166', at(1.1 * s, .75, i * 3.2 - .8)]);
  const m = new THREE.Mesh(merge(g, true), stiffMat); m.position.set(o.x, y, o.z); m.castShadow = m.receiveShadow = true; W.group.add(m); o.y = y + .06; o.zz = o.z + 8.5;
  const b = merge([[new THREE.SphereGeometry(1, 14, 7, 0, TAU, PI * .5, PI * .5), '#a5663c', at(0, .55, 0, 0, 0, 0, 1.15, .95, 2.6)], [new THREE.TorusGeometry(1, .09, 6, 22), '#ffd9a0', at(0, .55, 0, PI / 2, 0, 0, 1.15, 2.6, 1)], [cyl(1, 1, .06, 16), '#c89664', at(0, .3, 0, 0, 0, 0, 1, 1, 2.35)], [box(1.7, .1, .4), '#7d5540', at(0, .55, -.9)], [box(1.7, .1, .4), '#7d5540', at(0, .55, .9)], [cyl(.07, .09, 4.2, 7), '#7d5540', at(0, 2.4, .2)], [box(.05, 2.4, 2), '#fff4e0', at(0, 3, -.85)], [heartGeo(.5), '#ff5d78', at(.03, 3, -.85, 0, PI / 2, 0, 1, 1, .4)]], false);
  W.boat = new THREE.Mesh(b, stiffMat); W.boat.castShadow = true; W.boat.position.set(o.x + 2.6, SEA - .15, o.zz - 2); W.group.add(W.boat);
}

// ---- Die Tiefe: verbundene Hallen unter der Erde
function hall(cx, cz, f, r, h) { const d = W.dens; for (let Y = Math.max(2, Math.floor(f - 2)); Y <= Math.min(NY - 3, f + h + 5); Y++) for (let Z = Math.max(2, Math.floor(cz - r - 2)); Z <= Math.min(S - 2, cz + r + 2); Z++) for (let X = Math.max(2, Math.floor(cx - r - 2)); X <= Math.min(S - 2, cx + r + 2); X++) { const q = Math.hypot(X - cx, Z - cz), rr = q / r, wob = noise(X * .22, Z * .22 + Y * .15) * 1.3, v = Math.max(q - r + wob, f - Y + noise(X * .3, Z * .3) * .25, Y - f - h * (1.15 - rr * rr * .5) + wob), i = idx(X, Y, Z); if (v < d[i]) d[i] = v; } }
function digTiefe(r) {
  if (W.floor >= 1000 && trArt() === 'flug') return flugBau(r);
  const n = W.floor >= 1000 ? W.floor % 5 === 0 ? 2 : 4 + (W.floor % 1000 > 7) : 6 + Math.min(5, W.floor / 4 | 0), F = 16, R = []; let x = 128, z = 222, a = -PI / 2; R.push({ x, z, r: 7.5, k: 'start' });
  for (let i = 1; i < n; i++) { const last = i === n - 1, rr = last ? 15 : 8 + r() * 3.5; for (let t = 0; t < 60; t++) { const b = a + (r() - .5) * (1 + t * .06), l = R[i - 1].r + rr + 6 + r() * 6, X = R[i - 1].x + Math.cos(b) * l, Z = R[i - 1].z + Math.sin(b) * l; if (X < 26 || Z < 24 || X > 230 || Z > 232 || R.some(q => Math.hypot(q.x - X, q.z - Z) < q.r + rr + 3)) continue; R.push({ x: X, z: Z, r: rr, k: last ? 'ende' : 'halle', von: i - 1 }); a = b * .8 - PI / 2 * .2; break; } if (R.length === i) { R[i - 1].k = i > 1 ? 'ende' : R[i - 1].k; break; } }
  if (R[R.length - 1].k !== 'ende') R[R.length - 1].k = 'ende'; const main = R.length; for (let i = 1; i < main - 1; i++) if (r() < (W.floor >= 1000 ? trArt() === 'schmuck' ? 1 : .3 : .75)) for (let t = 0; t < 40; t++) { const b = r() * TAU, rr = 5 + r() * 2, l = R[i].r + rr + 5, X = R[i].x + Math.cos(b) * l, Z = R[i].z + Math.sin(b) * l; if (X < 20 || Z < 20 || X > 236 || Z > 236 || R.some(q => q !== R[i] && Math.hypot(q.x - X, q.z - Z) < q.r + rr + 4)) continue; R.push({ x: X, z: Z, r: rr, k: 'schatz', von: i }); break; }
  R.forEach((q, i) => { q.y = F + (q.von !== undefined ? clamp((r() - .5) * 3, -1.5, 1.5) : 0); hall(q.x, q.z, q.y, q.r, q.k === 'ende' ? 8 : 5); q.i = i; }); for (const q of R) if (q.von !== undefined) { const p = R[q.von], L = Math.hypot(q.x - p.x, q.z - p.z), bx = (r() - .5) * 5, bz = (r() - .5) * 5; for (let t = 0; t <= L; t += 1.1) { const k = t / L, w = Math.sin(k * PI); hall(lerp(p.x, q.x, k) + bx * w, lerp(p.z, q.z, k) + bz * w, lerp(p.y, q.y, smooth(.2, .8, k)), 2.5, 3.2); } }
  W.rooms = R; for (const q of R) q.y = terrainBelow(q.x, q.z, q.y + 3, 8); W.spawn = { x: R[0].x, y: R[0].y, z: R[0].z - 2.5 }; W.ende = R.find(q => q.k === 'ende');
}
function scatterTiefe(add, r) {
  const tr = W.floor >= 1000, f = tr ? trLand() * 6 + W.floor % 1000 : W.floor, ta = tr ? trArt() : '', pool = ['kohle', 'kristall', ...(f > 3 ? ['gold', 'gold'] : ['eisen', 'eisen']), ...(f > 9 ? ['silber', 'silber'] : []), ...(f > 15 ? ['nebel', 'nebel'] : []), ...(f > 21 ? ['glas', 'glas'] : [])], put = (t, q, a, k, s, ex) => { const x = q.x + Math.cos(a) * q.r * k, z = q.z + Math.sin(a) * q.r * k, y = terrainBelow(x, z, q.y + 3, 7); return y > 1 && y < q.y + 1.5 ? add(t, x, y - .05, z, s, null, ex) : null; };
  for (const q of W.rooms) { const c = q.k === 'ende' ? 8 : 4; for (let i = 0; i < c; i++) put('leuchtpilz', q, i / c * TAU + r(), .82, 1 + r() * .8); if (q.k === 'start') continue; for (let i = 0; i < 3 + r() * 3; i++) put('krug', q, r() * TAU, .55 + r() * .3, .9 + r() * .3); if (q.k === 'halle') for (let i = 0; i < 1 + r() * 3; i++) put(pool[r() * pool.length | 0], q, r() * TAU, .78, .9); if (q.k === 'schatz') { put('truhe', q, 0, .05, 1.15, { raum: q.i }); put(pool[r() * pool.length | 0], q, 2, .75, 1); } if (q.k === 'ende' && (!tr || ta === 'schmuck' || ta === 'waechter')) put('truhe', q, 1.2, .72, 1.4, { ende: 1 }); }
}

// ---- Landkarte
const karte = document.createElement('canvas'); karte.width = karte.height = 256;
function makeMap() {
  const g = karte.getContext('2d'), im = g.createImageData(256, 256), d = im.data, w1 = C(ISL[W.isl].wasser[0]), w2 = C(ISL[W.isl].wasser[1]);
  for (let z = 0; z < 256; z++) for (let x = 0; x < 256; x++) { const i = (x + z * 256) * 4; let a = 255; if (W.isl === 5) { const o = D(x + .5, 18, z + .5) < 0 || D(x + .5, 16.8, z + .5) < 0; _c.set(o ? '#e8d9b8' : '#2b2733'); } else { const h = W.h0[x + z * NX]; if (h < SEA) _c.copy(w1).lerp(w2, clamp((SEA - h) / 5, 0, 1)); else { terrainColor(x, h, z, _c); const s = (W.h0[x + (z ? z - 1 : 0) * NX] - h) * .1; _c.multiplyScalar(clamp(1 + s, .75, 1.2)); if (D(x, h - .8, z) <= 0) _c.set('#3a2f3d'); } } d[i] = clamp(_c.r, 0, 1) * 255; d[i + 1] = clamp(_c.g, 0, 1) * 255; d[i + 2] = clamp(_c.b, 0, 1) * 255; d[i + 3] = a; }
  g.putImageData(im, 0, 0);
}

// ---- Himmel & Licht
const sunL = new THREE.DirectionalLight('#fff', 1), hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(sunL, sunL.target, hemi);
sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); Object.assign(sunL.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 190 }); sunL.shadow.camera.updateProjectionMatrix(); sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .06;
scene.fog = new THREE.Fog('#bfe6f2', 60, 210);
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { top: { value: C('#4aa8dd') }, hor: { value: C('#bfe6f2') }, sd: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: C('#fff') }, night: { value: 0 }, uTime },
  vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader: `varying vec3 d; uniform vec3 top,hor,sd,sc; uniform float night,uTime; float hs(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
  void main(){ vec3 v=normalize(d); float h=max(v.y,0.); vec3 c=mix(hor,top,pow(h,.55)); float s=dot(v,sd); c+=sc*pow(max(s,0.),mix(9.,60.,night))*mix(.32,.18,night); float R=mix(.9975,.9987,night); c=mix(c,mix(vec3(1.,.95,.78),vec3(.95,.97,1.),night),smoothstep(R-.0006,R,s));
  if(night>.01){ vec3 g=floor(v*130.); float k=hs(g); vec3 f=fract(v*130.)-.5; c+=night*step(.9965,k)*smoothstep(.45,.1,length(f))*smoothstep(.02,.25,v.y)*(.6+.4*sin(uTime*2.+k*900.)); } gl_FragColor=vec4(c,1.); }` });
const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), skyMat); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
const clouds = new THREE.Group(); { const cm = new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#7a8a99', flatShading: true, fog: false, transparent: true, opacity: .92 }), r = rng(5); for (let i = 0; i < 16; i++) { const g = []; for (let j = 0; j < 5; j++) g.push([lumpy(ico(4 + r() * 4, 1), .15, i * 9 + j), '#fff', at((j - 2) * 5, r() * 2, r() * 5, 0, 0, 0, 1, .5, 1)]); const m = new THREE.Mesh(merge(g, true), cm); m.position.set(r() * 420 - 80, 78 + r() * 20, r() * 420 - 80); m.rotation.y = r() * 3; clouds.add(m); } clouds.userData.mat = cm; scene.add(clouds); }

const DAYEND = .68, isNight = t => t > .7 && t < .97;
const sunDir = new THREE.Vector3();
// updateSky (Himmel, Licht, Dunst pro Bild) steht in optik.js

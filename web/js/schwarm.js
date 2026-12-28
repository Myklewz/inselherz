'use strict';
// ===============================================================
// Schwarm: viele gleiche Dinge (Bäume, Steine, Blumen, Bauteile) mit wenigen Zeichenaufrufen.
// Jedes Stück behält seine Matrix. Gezeichnet wird nur, was im Blickfeld liegt, in der Nähe fein,
// weiter weg grob. Der Schatten hat eine eigene Auswahl rund um die Figur.
//
// Neue Massendeko: new Schwarm({ geo, mat, n, art, schatten, grob }), dann setze(i, matrix).
// art: 0 Kleinkram (verschwindet zuerst, schrumpft weich weg), 1 Mittleres, 2 bis zum Nebel.
// Material immer über instMat()/schrumpfMat() holen: dasselbe Material mal mit, mal ohne Instanzen
// zu benutzen kostet jedes Bild viel Zeit.
// ===============================================================
const schwaerme = new Set(), schwarmG = new THREE.Group(), schattenG = new THREE.Group(); schwarmG.matrixAutoUpdate = schattenG.matrixAutoUpdate = false; schattenG.visible = false; scene.add(schwarmG, schattenG);
const tiefe = () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), tiefeInst = tiefe(), tiefeFig = tiefe();

// Zwilling eines Materials nur für Instanzen
const _instM = new Map(); function instMat(m) { let q = _instM.get(m); if (!q) { q = m.clone(); q.onBeforeCompile = m._obc || m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; _instM.set(m, q); } return q; }
// Zwilling, dessen Instanzen am Rand der Sichtweite weich in den Boden schrumpfen
const uKlein = { value: 80 }, _schrM = new Map();
function schrumpfMat(m) { let q = _schrM.get(m); if (!q) { q = m.clone(); q.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.uniforms.uKlein = uKlein; s.vertexShader = 'uniform float uKlein;\n' + s.vertexShader.replace('#include <project_vertex>', 'transformed*=smoothstep(uKlein,uKlein*.76,distance(instanceMatrix[3].xz,cameraPosition.xz));\n#include <project_vertex>'); }; q.customProgramCacheKey = () => 'schr' + m.onBeforeCompile.toString() + m.id; _schrM.set(m, q); } return q; }

// ---- Was sieht die Kamera? Ein etwas größerer Ausschnitt als nötig, damit nur selten neu gewählt wird.
const SICHT = {
  cam: new THREE.PerspectiveCamera(), fr: new THREE.Frustum(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), P: new Float32Array(24), x: 1e9, y: 0, z: 0, fov: 0, fx: 1e9, fz: 0, alt: 0, nr: 0,
  L: new Float32Array(8), // Schattenkasten: rechts, oben, Mitte
  pruefe(zwang) {
    const c = cam.position, S = this, f = sunL.target.position; S.alt++;
    const neu = zwang || S.fov !== Math.round(cam.fov) || Math.abs(c.x - S.x) + Math.abs(c.y - S.y) + Math.abs(c.z - S.z) > 1.4 || Math.abs(S.q.dot(cam.quaternion)) < .99905 || Math.abs(f.x - S.fx) + Math.abs(f.z - S.fz) > 1.4 || S.alt > 90; if (!neu) return false;
    S.alt = 0; S.nr++; S.x = c.x; S.y = c.y; S.z = c.z; S.fx = f.x; S.fz = f.z; S.fov = Math.round(cam.fov); S.q.copy(cam.quaternion);
    const k = S.cam; k.position.copy(c); k.quaternion.copy(cam.quaternion); k.fov = Math.min(120, cam.fov + 11); k.aspect = cam.aspect * 1.03; k.near = .1; k.far = 900; k.updateProjectionMatrix(); k.translateZ(1.6); k.updateMatrixWorld(); S.fr.setFromProjectionMatrix(S.m.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse)); for (let i = 0; i < 6; i++) { const p = S.fr.planes[i]; S.P[i * 4] = p.normal.x; S.P[i * 4 + 1] = p.normal.y; S.P[i * 4 + 2] = p.normal.z; S.P[i * 4 + 3] = p.constant; }
    // Blick der Sonne: Achsen quer zum Licht
    const d = sunDir, l = Math.hypot(d.x, d.z) || 1, rx = d.z / l, rz = -d.x / l; const L = S.L; L[0] = rx; L[1] = 0; L[2] = rz; L[3] = d.y * rz; L[4] = d.z * rx - d.x * rz; L[5] = -d.y * rx; L[6] = f.y; return true;
  },
  kugel(x, y, z, r) { const P = this.P; for (let i = 0; i < 20; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) return false; return true; },
  schatten(x, y, z, r) { const L = this.L, a = x - this.fx, b = y - L[6], c = z - this.fz, w = 44.5 + r; return Math.abs(a * L[0] + c * L[2]) < w && Math.abs(a * L[3] + b * L[4] + c * L[5]) < w; }
};

class Schwarm {
  constructor(o) { // geo, mat, n (Plätze), art, schatten, grob (sparsame Form für weit weg), empf (empfängt Schatten)
    Object.assign(this, { art: 2, schatten: true, empf: true }, o); this.n = 0; this.frei = []; this.schmutz = true; if (!this.geo.boundingSphere) this.geo.computeBoundingSphere(); this.platz(Math.max(4, o.n | 0)); schwaerme.add(this);
  }
  platz(n) { const M = new Float32Array(n * 16), B = new Float32Array(n * 4); if (this.M) { M.set(this.M); B.set(this.B); } this.M = M; this.B = B; this.max = n; this.zuNetze(); }
  netz(geo, eltern, schatten) { const m = new THREE.InstancedMesh(geo, this.mat, this.max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; m.castShadow = schatten; m.receiveShadow = this.empf; m.customDepthMaterial = tiefeInst; eltern.add(m); return m; }
  zuNetze() { this.ohneNetze(); this.A = this.netz(this.geo, schwarmG, false); this.F = this.grob && this.grob !== this.geo ? this.netz(this.grob, schwarmG, false) : null; if (this.schatten) { this.SA = this.netz(this.geo, schattenG, true); this.SF = this.F ? this.netz(this.grob, schattenG, true) : null; } }
  ohneNetze() { for (const k of ['A', 'F', 'SA', 'SF']) { const m = this[k]; if (m) { m.parent.remove(m); m.dispose(); this[k] = null; } } }
  neu() { if (this.frei.length) return this.frei.pop(); if (this.n >= this.max) this.platz(this.max * 2); return this.n++; }
  gib(i) { this.B[i * 4 + 3] = 0; this.frei.push(i); this.schmutz = true; }
  setze(i, m) { // m: Matrix4
    const e = m.elements, s = this.geo.boundingSphere, c = s.center, B = this.B, j = i * 4; this.M.set(e, i * 16); if (i >= this.n) this.n = i + 1; B[j] = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12]; B[j + 1] = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13]; B[j + 2] = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; B[j + 3] = s.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); this.schmutz = true;
  }
  waehle(weit, grobAb, sGrobAb) {
    this.schmutz = false; if (this.zu) { for (const k of ['A', 'F', 'SA', 'SF']) if (this[k]) zeigN(this[k], 0); return; } const { B, M, A, F, SA, SF, n } = this, cx = SICHT.x, cz = SICHT.z, fx = SICHT.fx, fz = SICHT.fz, a = A.instanceMatrix.array, f = F && F.instanceMatrix.array, sa = SA && SA.instanceMatrix.array, sf = SF && SF.instanceMatrix.array, w2 = weit * weit, g2 = grobAb * grobAb, s2 = sGrobAb * sGrobAb; let na = 0, nf = 0, ns = 0, nt = 0;
    for (let i = 0, j = 0; i < n; i++, j += 4) { const r = B[j + 3]; if (r <= 0) continue; const x = B[j], y = B[j + 1], z = B[j + 2], dx = x - cx, dz = z - cz, d = dx * dx + dz * dz, o = i * 16;
      if (d < w2 && SICHT.kugel(x, y, z, r)) { if (f && d > g2) { const t = nf++ * 16; for (let k = 0; k < 16; k++) f[t + k] = M[o + k]; } else { const t = na++ * 16; for (let k = 0; k < 16; k++) a[t + k] = M[o + k]; } }
      if (sa && SICHT.schatten(x, y, z, r)) { const ex = x - fx, ez = z - fz; if (sf && ex * ex + ez * ez > s2) { const t = nt++ * 16; for (let k = 0; k < 16; k++) sf[t + k] = M[o + k]; } else { const t = ns++ * 16; for (let k = 0; k < 16; k++) sa[t + k] = M[o + k]; } } }
    zeigN(A, na); if (F) zeigN(F, nf); if (SA) zeigN(SA, ns); if (SF) zeigN(SF, nt);
  }
  weg() { this.ohneNetze(); schwaerme.delete(this); }
}
function zeigN(m, n) { m.count = n; m.visible = n > 0; const q = m.instanceMatrix; if (n) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 16); q.needsUpdate = true; } }

// Schattenkarte: nur dann sind die Schattennetze überhaupt da
{ const f = R.shadowMap.render; R.shadowMap.render = function (l, s, c) { if (!this.needsUpdate && !this.autoUpdate) return; schattenG.visible = true; f.call(this, l, s, c); schattenG.visible = false; }; }

function stepSchwarm(S1) { // S1: Grafikstufe
  const kino = !!G.kino, nebel = scene.fog.far, neu = SICHT.pruefe(SICHT.stufe !== S1 || SICHT.kino !== kino || Math.abs((SICHT.nebel || 0) - nebel) > 3); if (neu) { SICHT.stufe = S1; SICHT.kino = kino; SICHT.nebel = nebel; uKlein.value = Math.min(nebel * 1.02 + 6, kino ? 130 : 84 * S1[5]); }
  const weit = nebel * (kino ? 1.2 : 1.02) + 6; for (const s of schwaerme) if (neu || s.schmutz) s.waehle(s.art === 0 ? uKlein.value : s.art === 1 ? kino ? weit : Math.min(weit, 125 * S1[5] + 20) : weit, kino ? 90 : 46 * S1[5], 22 * S1[5]); grasWaehle(neu);
}

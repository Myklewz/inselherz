'use strict';
// ===============================================================
// Wegweiser: eine goldene Raute zeigt, wo es mit der Hauptaufgabe weitergeht.
// Am Bildrand als Pfeil, in der Welt als Lichtsäule, auf beiden Karten als Punkt.
// Bei Aufgaben, die man überall lösen kann (bauen, Haus), bleibt er weg.
// ===============================================================
const ZIELERZ = { krist: ['kristall', 'kristall'], eisen: ['eisenerz', 'eisen', 'eisen', 5, 2], gold: ['golderz', 'gold', 'gold', 6], silber: ['silbererz', 'silber', 'silber', 6], nebel: ['nebelerz', 'nebel', 'nebel', 6], glas: ['glaserz', 'glas', 'glas', 6] };
const ZIELBANK = { waffe: ['werkbank'], zeug: ['werkbank'], spitz2: ['werkbank', 'amboss'], kwaffe: ['amboss'], gwaffe: ['amboss'], swaffe: ['amboss'], nwaffe: ['amboss'], dwaffe: ['amboss'], tuch: ['werkbank'], mantel: ['werkbank'], maske: ['werkbank'], umhang: ['werkbank'], sitz: ['feuer', 'kamin'] };
const ZIELORT = { stelen: 'stele', tuerme: 'turm', lichter: 'licht', nester: 'nest' }, KAEFIG = { bruno: 'bruno', pip: 'pip', fina: 'fina', mira: 'mira', theo: 'theo' };
// Auf welcher Insel geht es weiter? -1: egal, wo
function zielInsel(q) { if (ZIELBANK[q.id] || ['feuer', 'werk', 'nacht', 'haus', 'ofen', 'amboss'].includes(q.id)) return -1; if (q.wer) return /1$/.test(q.id) && q.akt > 0 && q.akt < 5 ? q.akt : 0; if (/^see|^boot/.test(q.id)) return -2; if (q.akt >= 5 || q.id === 'ganz') return 0; return q.akt; }
const steg = () => W.dock ? { x: W.dock.x, y: W.dock.y ?? SEA + .6, z: W.dock.z + 2 } : null;
function naechster(L, ok) { let b = null, bd = 1e9; for (const o of L) if (ok(o)) { const d = dist2(o, me); if (d < bd) { bd = d; b = o; } } return b; }
function zielPunkt() {
  const q = quest(); if (!q) return null; if (G.isl === 5) { const e = W.ende; return e && (G.frei || dist2(e, me) < 40) ? { x: e.x, y: e.y, z: e.z } : null; }
  if (q.wer) { const n = dorf.find(d => d.k === q.wer && !d.kaefig); if (n) return { x: n.x, y: n.y, z: n.z, wer: 1 }; }
  const i = zielInsel(q); if (i === -2 || i >= 0 && i !== G.isl) return steg();
  if (ZIELBANK[q.id]) return naechster(St.pieces.values(), p => ZIELBANK[q.id].includes(p.t)); if (i === -1) return null;
  if (KAEFIG[q.id]) { const c = W.camps.find(c => c.npc === KAEFIG[q.id]); return c ? { x: c.x, y: c.y, z: c.z, nah: 30 } : null; } // das letzte Stück führt der Gesang
  if (ZIELORT[q.id]) return naechster(orte, o => o.k === ZIELORT[q.id] && (o.k === 'stele' ? !(o.t > G.t) : ortDa(o)));
  const erz = (t, roh) => naechster(W.nodes, n => n.t === t && n.alive);
  if (q.id === 'holz') return st('holz') < 12 ? naechster(W.nodes, n => n.alive && NODE[n.t].tree) : naechster(W.nodes, n => n.alive && n.t === 'fels');
  if (ZIELERZ[q.id]) { const [roh, t, fertig, soll] = ZIELERZ[q.id]; if (soll && (me.inv[roh] || 0) >= (soll - st(fertig)) * 2) { const o = naechster(St.pieces.values(), p => p.t === 'ofen'); if (o) return o; } return hoehlenweg(erz(t)); }
  if (/^b[0-4]$/.test(q.id)) { const k = Object.keys(ISL[G.isl].weck)[0]; if (!has(ISL[G.isl].weck) && !Gl.herz[G.isl]) { const n = erz(k); if (n) return hoehlenweg(n); } return W.altar; }
  if (q.id === 'ganz' || q.akt >= 5) return W.altar; return null;
}
// Liegt das Ziel unter der Erde und man selbst nicht, zeigt er zum nächsten Eingang
function hoehlenweg(n) { if (!n) return null; if (H0(n.x, n.z) - n.y < 2.5 || H0(me.x, me.z) - me.y > 2.5 || !W.worms.length) return n; let b = null, bd = 1e9; for (const w of W.worms) { let d = 1e9; for (const p of w) d = Math.min(d, Math.hypot(p.x - n.x, p.y - n.y, p.z - n.z)); if (d < bd) { bd = d; b = w; } } return b ? { x: b[0].x, y: Math.max(b[0].y, H0(b[0].x, b[0].z)), z: b[0].z } : n; }
// ---- Anzeige
let ZIEL = null, zielT = 0, zielE = null; const zielSaeule = (() => { const g = new THREE.CylinderGeometry(.16, .5, 26, 6, 1, true).translate(0, 13, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying float h; void main(){ h=position.y/26.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform float a; void main(){ gl_FragColor=vec4(vec3(1.,.78,.3)*a*pow(1.-h,1.6),1.); }' }), o = new THREE.Mesh(g, m); o.visible = false; o.renderOrder = 6; scene.add(o); return o; })();
function stepWegweiser(dt) {
  if ((zielT -= dt) <= 0) { zielT = .5; const p = EINST.weg && G.state === 'spiel' ? zielPunkt() || dlWeg() : null; if (p) { ZIEL = ZIEL || {}; ZIEL.x = p.x; ZIEL.y = p.y; ZIEL.z = p.z; ZIEL.nah = p.nah || (p.wer ? 3.5 : 5); } else ZIEL = null; }
  const d = ZIEL ? dist2(ZIEL, me) : 0, an = !!ZIEL && !tpDrin() && d > ZIEL.nah && !G.kino && !UI.rd && !UI.panel && !G.fmod; zielSaeule.visible = an && d > 9; if (zielSaeule.visible) { zielSaeule.position.set(ZIEL.x, ZIEL.y, ZIEL.z); const s = clamp(d / 45, .8, 3); zielSaeule.scale.set(s, 1.3, s); zielSaeule.material.uniforms.a.value = clamp((d - 9) / 14, 0, 1) * (.42 + Math.sin(G.t * 2) * .06); }
  if (!zielE) { zielE = el('div', 'zeiger wegz'); zielE.append(el('i'), el('b'), el('span')); zielE.style.setProperty('--f', '#ffc23c'); $('hud').append(zielE); } zielE.hidden = !an; if (an) { const t = Math.round(d) + ' m'; if (zielE.t !== t) { zielE.t = t; zielE.lastChild.textContent = t; } }
}
function wegPlatz() { if (zielE && !zielE.hidden && ZIEL) randHin(zielE, ZIEL.x, ZIEL.y + 2.6, ZIEL.z); }

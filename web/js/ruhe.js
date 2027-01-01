'use strict';
// ===============================================================
// Laufruhe: Alles, was sonst mitten im Spiel stockt, passiert vorher oder in Häppchen.
//   vorheizen()     Shader und Monsterformen, solange der Ladebildschirm steht
//   Symbole         kleine Bilder fürs Menü entstehen nebenbei und bleiben im Browser liegen
//   sparen(jetzt)   Titelbild, Pause und Menüs brauchen keine 60 Bilder
// ===============================================================
const RUHE = {
  stand: (document.querySelector('meta[name="stand"]') || { content: '' }).content, // Kennung dieser Spielversion, setzt der Server ein

  // ---- Shader: jedes Material, das erst später auftaucht, hier einmal zeigen.
  // Die Proben bleiben liegen, sonst wirft three.js die fertigen Shader wieder weg.
  proben: null,
  probe() {
    const g = this.proben = new THREE.Group(), dazu = o => { if (o) g.add(o); }, versuch = f => { try { dazu(f()); } catch (e) { console.warn('Probe', e); } };
    versuch(() => new THREE.Mesh(auraGeo, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .8 })));
    for (const k of ['schatten', 'g_eis', 'hase']) if (MOB[k]) versuch(() => makeMob(k).root);
    versuch(() => new THREE.Mesh(auraGeo, warnMat('#fff')));
    versuch(() => heroVon({ c: 0, hr: 0, hu: 'krone', he: 1, br: 1 }).root);
    for (const k of ['feuer', 'fackel', 'statue', 'tuer']) if (PIECE[k]) versuch(() => { const t = new THREE.Group(), p = PIECE[k]; t.add(new THREE.Mesh(p.geo, pieceMat), new THREE.Mesh(p.geo, toolMat), new THREE.Mesh(p.geo, orbMat), new THREE.Mesh(p.geo, stiffMat)); t.traverse(m => { m.receiveShadow = true; }); return t; });
    for (const s of [THREE.FrontSide, THREE.DoubleSide]) for (const tr of [false, true]) { versuch(() => new THREE.Mesh(auraGeo, new THREE.MeshBasicMaterial({ transparent: tr, side: s }))); versuch(() => { const m = new THREE.Mesh(PIECE.wand.geo, new THREE.MeshBasicMaterial({ transparent: tr, side: s, vertexColors: true })); return m; }); for (const e of [false, true]) versuch(() => { const m = new THREE.Mesh(PIECE.wand.geo, new THREE.MeshLambertMaterial({ transparent: tr, side: s, vertexColors: true })); m.receiveShadow = e; return m; }); versuch(() => new THREE.Mesh(PIECE.wand.geo, new THREE.MeshLambertMaterial({ transparent: tr, side: s }))); }
    return g;
  },
  async uebersetze(o, was = 4000) { try { if (!R.extensions.has('KHR_parallel_shader_compile')) return void R.compile(o, cam, scene); await Promise.race([R.compileAsync(o, cam, scene), new Promise(r => setTimeout(r, was))]); } catch (e) { console.warn('Shader', e); } },
  // Vor dem ersten Bild einer Insel: ihre Monster bauen, alles übersetzen
  async vorheizen() {
    if (!SYM.an) { SYM.an = true; SYM.start(); }
    let t = performance.now(); const luft = async () => { if (performance.now() - t > 24) { await new Promise(r => setTimeout(r)); t = performance.now(); } };
    if (!this.proben) { this.probe(); await luft(); }
    for (const k of this.arten()) if (!mobVorlage.has(k)) { try { figurMob(makeMob(k)); } catch (e) { console.warn('Monster', k, e); } await luft(); }
    // auch das, was gerade unsichtbar ist: die Sonne wirft Schatten, sobald sie scheint
    const p = this.uebersetze(this.proben, 1500); await this.uebersetze(scene); await p; KEHR.los();
  },
  arten() {
    const L = new Set(), I = ISL[G.isl] || {}, nimm = a => { if (Array.isArray(a)) for (const q of a) { const k = Array.isArray(q) ? q[0] : q; if (MOB[k]) L.add(k); } };
    if (G.isl === 5) { nimm((TIEFTHEMA[W.thema] || {}).m); if (ebene() % 5 === 0) L.add(trDrin() ? trWaechter(trRaum()) : 'boss' + ((G.floor / 5 - 1) % 5)); }
    else { for (const k in I) nimm(I[k]); L.add('boss' + G.isl); for (const q of W.camps || []) if (MOB[q.boss]) L.add(q.boss); }
    return [...L].filter(k => MOB[k]);
  },

  // ---- Bildrate: wo sich nichts oder nur ganz langsam etwas bewegt, darf der Lüfter schlafen
  panelSeit: 0, panel: null, letzt: 0,
  sparen(jetzt) {
    let ms = 0; if (UI.panel !== this.panel) { this.panel = UI.panel; this.panelSeit = jetzt; }
    if (G.state === 'titel') ms = 33; else if (this.panel || ruht()) { if (jetzt - this.panelSeit > 900) ms = ruht() ? 66 : 33; } else this.panelSeit = jetzt;
    this.spart = ms > 0; if (ms && jetzt - this.letzt < ms - 5) return true; this.letzt = jetzt; return false;
  }
};
// Eine nur zum Aufwärmen gebaute Figur: das Eigene wieder freigeben, die Vorlage bleibt
function figurMob(o) { if (o && o.mat) o.mat.dispose(); }

// Beim Inselwechsel kehren: Was auf der Grafikkarte liegt, aber nirgends mehr in der Welt steht, fliegt runter.
// Wird es später doch wieder gebraucht (gemeinsame Formen), lädt three.js es von selbst neu hoch.
const KEHR = { G: new Map(), T: new Map() };
for (const [K, M] of [[THREE.BufferGeometry, KEHR.G], [THREE.Texture, KEHR.T]]) {
  const an = K.prototype.addEventListener, weg = K.prototype.dispose;
  K.prototype.addEventListener = function (t, f) { if (t === 'dispose') M.set(this.uuid, new WeakRef(this)); return an.call(this, t, f); };
  K.prototype.dispose = function () { M.delete(this.uuid); return weg.call(this); };
}
KEHR.los = () => {
  const da = new Set(), nimm = o => { if (o.geometry) da.add(o.geometry.uuid); if (o.skeleton && o.skeleton.boneTexture) da.add(o.skeleton.boneTexture.uuid); }; scene.traverse(nimm); if (RUHE.proben) RUHE.proben.traverse(nimm);
  for (const [u, r] of KEHR.G) { const g = r.deref(); if (!g) KEHR.G.delete(u); else if (!da.has(u)) g.dispose(); }
  for (const [u, r] of KEHR.T) { const t = r.deref(); if (!t) KEHR.T.delete(u); else if (t.isDataTexture && !da.has(u) && t.image && t.image.data instanceof Float32Array && t.image.width <= 64) t.dispose(); } // Knochen abgeräumter Figuren
};

// ===============================================================
// Symbole: entstehen nacheinander, Sichtbares zuerst. Fertige liegen im Browser (IndexedDB) für das nächste Mal.
// ===============================================================
const SYM = {
  will: new Map(), wartet: new Map(), reihe: null, db: null, neu: [], laeuft: false,
  hat(k) { return Foto.c[k] !== undefined; },
  mach(k) { return k.startsWith('npc_') ? Foto.npc(k.slice(4)) : Foto.bild(k); },
  // Bild setzen, sobald es da ist
  in(img, k) { if (this.hat(k)) { this.will.delete(img); img.src = Foto.c[k]; return; } this.will.set(img, k); const L = this.wartet.get(k); if (L) L.push(img); else this.wartet.set(k, [img]); this.los(); },
  los() { if (!this.laeuft) { this.laeuft = true; requestAnimationFrame(() => this.sichtbar()); } },
  setzeAlle(k) { const L = this.wartet.get(k); if (!L) return; this.wartet.delete(k); for (const i of L) if (this.will.get(i) === k) { i.src = Foto.c[k]; this.will.delete(i); } },
  sichtbar() { // höchstens ein paar Tausendstel je Bild
    const t = performance.now(); for (const k of this.wartet.keys()) { if (!this.hat(k)) { this.mach(k); this.merke(k); } this.setzeAlle(k); if (performance.now() - t > 7) break; }
    if (this.wartet.size) requestAnimationFrame(() => this.sichtbar()); else this.laeuft = false;
  },
  merke(k) { if (this.db && Foto.c[k]) { this.neu.push(k); if (this.neu.length > 24) this.sichern(); } },
  sichern() { if (!this.db || !this.neu.length) return; try { const s = this.db.transaction('b', 'readwrite').objectStore('b'); for (const k of this.neu) s.put(Foto.c[k], k); } catch { } this.neu.length = 0; },
  // Alles, was in Menüs vorkommen kann, das Häufigste zuerst
  alle() {
    const L = new Set(), dazu = k => { if (typeof k === 'string' && k) L.add(k); }; for (const k of ['faust', 'herz', 'muenze', 'rucksack', 'rolle', 'stern', 'buchi', 'karte']) dazu(k);
    for (const [, ic] of Object.values(UI.T)) dazu(ic); for (const s of ['schwert', 'axt', 'spitz', 'schaufel', 'bogen', 'angel', 'fackel', 'gleiter', 'stab', 'hammer', 'speer']) if (TOOLGEO[s]) for (const t of [1, 2]) dazu(s + ':' + t);
    for (const k in ITEMS) dazu(k); for (const k in PIECE) dazu('b_' + k); for (const ic of Object.values(UI.TI)) dazu(ic); for (const k of NPCS) dazu('npc_' + k); for (const k in SYMBOL) dazu(k); for (const k in MOTIV) dazu(k); for (const k in ERF) dazu('erf_' + k);
    for (const k in FISH) dazu('f_' + k); for (const k in DISH) dazu(k); for (const k in UNIKAT) dazu(UNIKAT[k][0] === 'acc' ? 'acc_' + k : `${UNIKAT[k][0]}_${k}:4`); for (const k in ACC) dazu('acc_' + k); for (const k in PET) dazu('pet_' + k); for (const k in HUT) dazu('hut_' + k);
    for (const s of ['schwert', 'axt', 'spitz', 'schaufel', 'bogen', 'hammer', 'speer', 'stab', 'helm', 'panzer', 'angel', 'gleiter']) for (let t = 1; t < 8; t++) if (TOOLGEO[s] || t < 5) dazu(s + ':' + t);
    for (const k of MOBS) if (MOB[k].foe) dazu('mob_' + k); for (const k in REIT) dazu('mob_' + REIT[k].mob); return [...L];
  },
  // Im Leerlauf weiterarbeiten: am Titelbild, in Menüs und Pause zügig, im Spiel nur, wenn das Bild wirklich früh fertig ist
  leerlauf(d) {
    const ruhig = G.state === 'titel' || !!UI.panel || ruht(), t = performance.now(); if (G.state !== 'laden') while (this.reihe.length) { if (d.timeRemaining() < (ruhig ? 5 : 11)) break; const k = this.reihe[0]; if (!ruhig && /^(mob|npc)_/.test(k)) break; this.reihe.shift(); if (!this.hat(k)) { this.mach(k); this.merke(k); this.setzeAlle(k); if (!ruhig || performance.now() - t > 12) break; } }
    if (this.reihe.length) this.gleich(); else this.sichern();
  },
  gleich() { setTimeout(() => window.requestIdleCallback ? requestIdleCallback(d => this.leerlauf(d)) : this.leerlauf({ timeRemaining: () => G.state === 'titel' || UI.panel ? 9 : 0 }), G.state === 'titel' || UI.panel ? 0 : 60); },
  async start() {
    if (RUHE.stand && window.indexedDB) try {
      const db = await new Promise((ok, no) => { const q = indexedDB.open('inselherz-bilder', 1); q.onupgradeneeded = () => q.result.createObjectStore('b'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = no; });
      const s = db.transaction('b', 'readwrite').objectStore('b'), hol = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = no; });
      if (await hol(s.get('_stand')) !== RUHE.stand) { s.clear(); s.put(RUHE.stand, '_stand'); } // andere Version: Bilder neu machen
      else { const [K, V] = await Promise.all([hol(s.getAllKeys()), hol(s.getAll())]); K.forEach((k, i) => { if (k !== '_stand' && !this.hat(k)) { Foto.c[k] = V[i]; this.setzeAlle(k); } }); }
      this.db = db;
    } catch { this.db = null; }
    this.reihe = this.alle().filter(k => !this.hat(k)); this.gleich();
  }
};

// ===============================================================
// Weiche Bewegung übers Netz: Die Post vom anderen Laptop kommt mal früher, mal später. Jede trägt ihre
// Uhrzeit, und gezeigt wird immer der Augenblick vor gut einem Zehntel, zwischen zwei Nachrichten gemittelt.
// ===============================================================
const FLUSS = {
  N: 6,
  neu() { return { n: 0, off: 0, zit: 40, T: new Float64Array(6), X: new Float32Array(6), Y: new Float32Array(6), Z: new Float32Array(6), W: new Float32Array(6) }; },
  // Uhr eines Laptops: kürzeste Laufzeit und wie sehr sie schwankt
  uhr(u, ts, jetzt) { const o = jetzt - ts; if (!u.an || Math.abs(o - u.off) > 1500) { u.an = 1; u.off = o; u.zit = 30; return; } u.off = o < u.off ? o : u.off + (o - u.off) * .004; u.zit = Math.max(o - u.off, u.zit * .985); },
  // Welcher Augenblick wird gerade gezeigt? Läuft gleichmäßig weiter und holt nur sanft auf
  zeit(u, jetzt) { const soll = jetzt - u.off - clamp(80 + u.zit, 95, 210); const dt = jetzt - (u.lj || jetzt); u.lj = jetzt; if (u.z === undefined || Math.abs(soll - u.z) > 400) u.z = soll; else { u.z += dt; u.z += (soll - u.z) * Math.min(1, dt * .003); } return u.z; },
  dazu(p, t, x, y, z, w, sprung) {
    const N = this.N; if (p.n) { const i = p.n - 1; if (t <= p.T[i]) return; if (Math.hypot(x - p.X[i], z - p.Z[i]) > sprung) p.n = 0; }
    if (p.n === N) { p.T.copyWithin(0, 1); p.X.copyWithin(0, 1); p.Y.copyWithin(0, 1); p.Z.copyWithin(0, 1); p.W.copyWithin(0, 1); p.n--; }
    const i = p.n++; p.T[i] = t; p.X[i] = x; p.Y[i] = y; p.Z[i] = z; p.W[i] = w;
  },
  // Schreibt x, y, z, yaw nach o. Fehlt Nachschub, geht es ein Zehntel geradeaus weiter
  lies(p, t, o) {
    const n = p.n; if (!n) return; let i = n - 1; while (i > 0 && p.T[i - 1] > t) i--; // T[i-1] <= t
    if (n === 1 || t <= p.T[0]) { const j = n === 1 ? 0 : 0; o.x = p.X[j]; o.y = p.Y[j]; o.z = p.Z[j]; o.yaw = p.W[j]; return; }
    const a = i - 1, d = p.T[i] - p.T[a], k = Math.min((t - p.T[a]) / d, 1 + 100 / d); o.x = p.X[a] + (p.X[i] - p.X[a]) * k; o.y = p.Y[a] + (p.Y[i] - p.Y[a]) * Math.min(k, 1); o.z = p.Z[a] + (p.Z[i] - p.Z[a]) * k; o.yaw = turn(p.W[a], p.W[i], Math.min(k, 1));
  }
};

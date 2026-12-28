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
    let t = performance.now(); const luft = async () => { if (performance.now() - t > 24) { await new Promise(r => setTimeout(r)); t = performance.now(); } };
    if (!this.proben) { this.probe(); await luft(); }
    for (const k of this.arten()) if (!mobVorlage.has(k)) { try { figurMob(makeMob(k)); } catch (e) { console.warn('Monster', k, e); } await luft(); }
    // auch das, was gerade unsichtbar ist: die Sonne wirft Schatten, sobald sie scheint
    const p = this.uebersetze(this.proben, 1500); await this.uebersetze(scene); await p;
  },
  arten() {
    const L = new Set(), I = ISL[G.isl] || {}, nimm = a => { if (Array.isArray(a)) for (const q of a) { const k = Array.isArray(q) ? q[0] : q; if (MOB[k]) L.add(k); } };
    if (G.isl === 5) { nimm((TIEFTHEMA[W.thema] || {}).m); if (G.floor % 5 === 0) L.add('boss' + ((G.floor / 5 - 1) % 5)); }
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
    for (const k in ITEMS) dazu(k); for (const k in PIECE) dazu('b_' + k); for (const ic of Object.values(UI.TI)) dazu(ic); for (const k of NPCS) dazu('npc_' + k); for (const k in SYMBOL) dazu(k);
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
SYM.start();

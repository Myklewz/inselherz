'use strict';
// ===============================================================
// Ton: Mischpult, Geräusche, Umgebung, Auswahl der Musik
// Die Puffer rechnet synth.js in einem Worker, die Stücke spielt musik.js.
// Alles hier ist nur noch: fertigen Puffer nehmen, Lautstärke, Seite, Hall.
// ===============================================================
// Jedes Geräusch: [Lautstärke in dB, Tonhöhen-Streuung, Mindestabstand s, höchstens gleichzeitig, Hall, Wichtigkeit]
const TONTAB = {
  s_gras: [-21, .1, .05, 4, .04, 0], s_sand: [-20, .1, .05, 4, .03, 0], s_schnee: [-19, .08, .05, 4, .04, 0], s_stein: [-20, .08, .05, 4, .22, 0], s_holz: [-18, .08, .05, 4, .1, 0], s_matsch: [-19, .1, .05, 4, .06, 0], s_asche: [-19, .1, .05, 4, .05, 0], s_wasser: [-17, .1, .1, 3, .08, 0], landung: [-12, .08, .1, 2, .08, 1],
  holz: [-8, .07, .04, 4, .12, 1], stein: [-9, .07, .04, 4, .14, 1], erz: [-8, .02, .04, 4, .2, 1], erde: [-9, .08, .05, 3, .06, 1], busch: [-13, .08, .05, 3, .05, 1], krug: [-9, .08, .05, 4, .15, 1], fall: [-4, .04, .2, 2, .25, 2], bau: [-9, .06, .05, 3, .12, 1], craft: [-9, 0, .12, 2, .2, 2], plopp: [-14, .03, .04, 4, .06, 1], 'tür': [-11, .05, .08, 3, .15, 1], truhe: [-7, 0, .3, 2, .3, 2], muenze: [-13, .02, .05, 4, .12, 1], wasser: [-12, .08, .06, 3, .12, 1], platsch: [-8, .05, .3, 2, .15, 1], biss: [-8, 0, .3, 1, .15, 2], zisch: [-13, .06, .1, 3, .1, 1],
  schwung: [-15, .1, .05, 4, .05, 1], wusch: [-12, .08, .05, 3, .12, 1], treffer: [-7, .1, .035, 5, .08, 1], krit: [-4, .04, .05, 3, .16, 2], aua: [-6, .06, .12, 2, .08, 2], puff: [-10, .1, .04, 4, .15, 1], bogen: [-10, .06, .05, 3, .08, 1], bumm: [-3, .08, .06, 3, .3, 2], blitz: [-9, .08, .06, 3, .2, 1], stern: [-14, 0, .06, 4, .35, 1], perfekt: [-6, 0, .3, 1, .4, 3], ko: [-6, 0, .5, 1, .4, 3], puls: [-14, 0, .4, 1, .05, 2],
  herz: [-12, 0, .12, 2, .3, 1], quest: [-8, 0, 0, 2, .35, 3], sieg: [-6, 0, 0, 2, .4, 4], level: [-5, 0, 0, 1, .4, 6], fund1: [-13, 0, .05, 2, .25, 1], fund2: [-11, 0, .05, 2, .3, 2], fund3: [-8, 0, 0, 1, .4, 4], fund4: [-5, 0, 0, 1, .5, 5],
  blatt: [-20, .06, .05, 2, .02, 1], nein: [-15, .02, .09, 2, .05, 1], knips: [-10, .02, .2, 1, .06, 2], redeT: [-19, .04, .03, 3, .04, 1], redeH: [-20, .04, .03, 3, .04, 1], sprung: [-19, .06, .1, 2, .03, 1], segel: [-14, .05, .3, 1, .05, 1],
  vogel: [-24, .09, .1, 3, .3, 0], grille: [-31, .04, .1, 3, .08, 0], moewe: [-25, .06, .3, 2, .35, 0], unke: [-22, .08, .1, 3, .3, 0], eule: [-21, .04, 2, 1, .6, 0], tropf: [-22, .15, .1, 3, .9, 0], donner: [-9, .1, 2, 1, .3, 1],
  boss: [-3, .05, .4, 2, .35, 5], boss0: [-3, .03, .4, 2, .35, 5], boss1: [-4, .04, .4, 2, .35, 5], boss2: [-4, .03, .4, 2, .5, 5], boss3: [-5, .03, .4, 2, .45, 5], boss4: [-2, .03, .4, 2, .4, 5], kriegshorn: [-4, 0, 1, 1, .5, 5], unheil: [-5, 0, 1, 1, .5, 5]
};
for (const n of Synth.G) if (n.startsWith('m_')) TONTAB[n] = [-13, .08, .05, 4, .15, 1];
// Welche Monster welche Stimme haben: [Laut, Grundtempo]
const LAUTE = { moor: ['moor', 1], schlamm: ['blubb', .8], schlammi: ['blubb', 1.1], skelett: ['knochen', 1], mumie: ['brumm', 1.15], irr: ['geist', 1.25], eisgeist: ['geist', 1.1], glutgeist: ['geist', .8], sandgeist: ['geist', .95], schatten: ['geist', .62], wolf: ['wolf', 1], yeti: ['brumm', 1], golem: ['brumm', .78], frosch: ['frosch', 1], skorpion: ['krabbel', 1], drachling: ['kreisch', 1], hexlein: ['kicher', 1], puff: ['quiek', .9], giftpilz: ['quiek', .78], kaktor: ['krabbel', .75], flocke: ['quiek', .7], stachel: ['roll', 1.15], magma: ['roll', .85], wolli: ['maeh', 1], goldwolli: ['maeh', 1.2], hase: ['quiek', 1.45], huhn: ['huhn', 1] };
// Wer gefangen ist, singt auf seinem eigenen Instrument (Schlüssel: Tonhöhe aus LIED)
const RUFTON = { 130: ['horn', .9], 660: ['floete', 1.1], 392: ['harfe', 1.5], 494: ['glocke', 1.1], 147: ['horn', 1], 294: ['fluestern', 1.1] };

const Klang = {
  c: null, vol: ls.get('laut') ?? .7, mvol: ls.get('musiklaut') ?? .6, mus: ls.get('musik') !== false, buf: {}, bestellt: {}, liste: [], offen: 0, zuletzt: {}, zahl: {}, laufend: 0, jing: null, szene: null, kampf: 0, bs: 0, pk: 1,

  // ---- Mischpult
  start() {
    if (this.c) { if (!document.hidden && this.c.state !== 'running') this.c.resume(); return; } let c; try { c = this.c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; } this.pult(c);
    document.addEventListener('visibilitychange', () => { document.hidden ? c.suspend() : c.resume(); }); setInterval(() => this.takt(), 100); this.umw = {};
  },
  pult(c) { // auch für Prüfläufe mit OfflineAudioContext
    const G1 = v => { const g = c.createGain(); g.gain.value = v; return g; }, lim = this.lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 18; lim.attack.value = .002; lim.release.value = .16; this.ende = G1(.72); lim.connect(this.ende); this.ende.connect(c.destination);
    this.out = G1(this.vol); this.out.connect(lim); this.mb = G1(this.mlaut()); this.dg = G1(1); this.mg = G1(1); this.mg.connect(this.dg); this.dg.connect(this.mb); this.mb.connect(lim);
    const hall = c.createConvolver(); hall.buffer = this.raum(c); const hr = G1(1.1); hall.connect(hr); hr.connect(lim); this.hallS = G1(this.vol); this.hallS.connect(hall); this.hallM = G1(1); this.dh = G1(1); this.mh = G1(this.mlaut()); this.hallM.connect(this.dh); this.dh.connect(this.mh); this.mh.connect(hall);
    const n = c.sampleRate, b = this.nb = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  },
  // Hallfahne: ein paar frühe Rückwürfe, dann ein dunkler werdender Schweif
  raum(c) { const sr = c.sampleRate, n = sr * 2.6 | 0, b = c.createBuffer(2, n, sr); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr, a = Math.min(1, .75 * Math.exp(-t * 1.5) + .06); y += a * ((Math.random() * 2 - 1) - y); d[i] = t < .018 ? 0 : y / Math.sqrt(a) * Math.min(1, (t - .018) / .05) * Math.exp(-t * 2.65); } for (let i = 0; i < 7; i++) d[(.011 + i * .0085 + (k ? .0031 : 0) + i * i * .0006) * sr | 0] += (i % 2 ? -1 : 1) * 2.4 * .78 ** i; } return b; },
  mlaut() { return this.mus ? this.mvol ** 1.5 * 1.1 : 0; },
  set(v) { this.vol = v; ls.set('laut', v); if (this.c) for (const g of [this.out, this.hallS]) g.gain.setTargetAtTime(v, this.c.currentTime, .03); },
  setMusik(v) { this.mvol = v; this.mus = v > 0; ls.set('musiklaut', v); ls.set('musik', this.mus); this.music(this.mus); },
  music(on) { this.mus = on; if (this.c) for (const g of [this.mb, this.mh]) g.gain.setTargetAtTime(this.mlaut(), this.c.currentTime, .08); },
  // Die Musik tritt kurz zurück, wenn etwas Wichtiges klingt
  duck(k, s) { const t = this.c.currentTime; if (this.dk && t < this.dk[1] && this.dk[0] <= k && this.dk[1] >= t + s) return; this.dk = [k, t + s]; for (const g of [this.dg, this.dh]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(k, t, .06); g.gain.setTargetAtTime(this.leise || 1, t + s, .5); } },

  // ---- Puffer aus dem Worker
  hole(k, hinten) { if (this.buf[k] || this.bestellt[k]) return; this.bestellt[k] = 1; hinten ? this.liste.push(k) : this.liste.unshift(k); this.weiter(); },
  weiter() {
    if (this.w === undefined) { try { this.w = new Worker('js/synth.js'); this.w.onmessage = e => { this.offen--; const { name, v, q } = e.data; if (q.k) this.merke(name + ':' + v, q); this.weiter(); }; this.w.onerror = () => { this.w = null; this.offen = 0; this.weiter(); }; } catch { this.w = null; } }
    if (this.w) while (this.offen < 3 && this.liste.length) { const [n, v] = this.liste.shift().split(':'); this.offen++; this.w.postMessage([n, +v]); }
    else if (this.liste.length && !this.selbst) { this.selbst = 1; setTimeout(() => { this.selbst = 0; const k = this.liste.shift(); if (k) { const [n, v] = k.split(':'); this.merke(k, Synth.bau(n, +v)); } this.weiter(); }, 30); }
  },
  merke(k, q) { const b = new AudioBuffer({ numberOfChannels: q.k.length, length: q.k[0].length, sampleRate: q.sr }); q.k.forEach((o, i) => b.copyToChannel(o, i)); this.buf[k] = { b, a: q.a || 0, e: q.b || 0, m: Synth.INST.includes(k.split(':')[0]) ? b.length * 4 * q.k.length : 0 }; delete this.bestellt[k]; },
  // Instrumententöne, die gerade kein Stück braucht, wieder freigeben, wenn es viele werden
  putzen(brauch) { let n = 0; for (const k in this.buf) n += this.buf[k].m; if (n < 36e6) return; const B = new Set(brauch); for (const k in this.buf) if (this.buf[k].m && !B.has(k) && n > 24e6) { n -= this.buf[k].m; delete this.buf[k]; } },
  alles() { const V = ['blatt', 'nein', 'plopp', 's_gras', 's_sand', 's_holz', 'schwung', 'treffer', 'holz', 'stein', 'herz', 'quest', 'redeT', 'redeH']; for (const n of [...V, ...Synth.G.filter(g => !V.includes(g))]) for (let v = 0; v < Synth.arten(n); v++) this.hole(n + ':' + v, true); for (const n of Synth.NATUR) this.hole(n + ':0', true); },

  // ---- Ein Geräusch spielen. o: { d Entfernung, pan, rate, db, v Variante, wann, kurz }
  sample(n, o = {}) {
    const c = this.c, T = TONTAB[n]; if (!c || !T || c.state === 'suspended') return null; const t = c.currentTime, [db, streu, ab, max, hall, wi] = T, d = o.d || 0; if (t - (this.zuletzt[n] ?? -9) < ab && !o.wann || (this.zahl[n] || 0) >= max) return null; if (this.laufend > 26 && wi < 2 || this.laufend > 34) return null;
    const N = Synth.arten(n); let v = o.v ?? Math.random() * N | 0; if (o.v === undefined && N > 1 && v === this.zuletzt[n + 'v']) v = (v + 1) % N; const q = this.buf[n + ':' + v] || this.buf[n + ':0']; if (!q) { this.hole(n + ':' + v); return null; } this.zuletzt[n] = t; this.zuletzt[n + 'v'] = v;
    const s = c.createBufferSource(), g = c.createGain(), w = t + (o.wann || 0), k = 10 ** ((db + (o.db || 0)) / 20) * 3.2 / (1 + d * .13) * (streu ? .88 + Math.random() * .24 : 1), rate = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * streu); s.buffer = q.b; s.playbackRate.value = rate; let e = g, x = null; g.gain.value = k; s.connect(g);
    if (d > 11) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 16000 / (1 + (d - 9) * .22)); e.connect(f); e = f; } if (o.pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-.85, Math.min(.85, o.pan)); e.connect(p); e = p; } e.connect(this.out); const h = Math.min(1, hall * (this.hoehle ? 2.2 : 1) * (1 + d * .05)); if (h > .03) { x = c.createGain(); x.gain.value = h; e.connect(x); x.connect(this.hallS); }
    s.start(w); if (o.kurz) { g.gain.setValueAtTime(k, w + o.kurz * .6); g.gain.linearRampToValueAtTime(0, w + o.kurz); s.stop(w + o.kurz + .02); } this.laufend++; this.zahl[n] = (this.zahl[n] || 0) + 1; s.onended = () => { this.laufend--; this.zahl[n]--; g.disconnect(); e.disconnect(); if (x) x.disconnect(); }; return { s, g };
  },
  // Kleine Melodien spielen nie durcheinander: das Wichtigere gewinnt, und sie passen sich der Tonart an
  jingle(n, d = 0) { const t = this.c.currentTime, w = TONTAB[n][5], J = this.jing; if (J && t < J.bis) { if (J.w > w || J.n === n) return; J.x.g.gain.setTargetAtTime(0, t, .05); } const x = this.sample(n, { d, rate: 2 ** (Musik.tonart() / 12) }); if (!x) return; this.jing = { n, w, x, bis: t + { quest: .7, sieg: 1.6, level: 1.8, fund3: .9, fund4: 2.2 }[n] }; if (d < 12) this.duck(w > 4 ? .3 : .45, w > 4 ? 2.4 : 1.4); },
  // Aufrufer nennen nur die Entfernung. Wer genau so weit weg ist, war es: daraus folgt die Seite
  wer(d) { if (!d) return null; for (const m of G.mobs.values()) if (dist(me, m) === d) return m; for (const h of G.heroes.values()) if (dist(h, me) === d) return h; for (const w of G.warn) if (dist(me, w) === d) return w; return null; },
  seite(o) { if (!o) return 0; const x = o.x - me.x, z = o.z - me.z, l = Math.hypot(x, z); return l < .5 ? 0 : -Math.sin(Math.atan2(x, z) - me.yaw) * Math.min(1, l / 5) * .75; },
  knoten: n => NODE[n.t].tree ? 'holz' : NODE[n.t].krug ? 'krug' : NODE[n.t].kraut || n.t === 'busch' || NODE[n.t].tool === 'hand' ? 'busch' : NODE[n.t].tier ? 'erz' : 'stein',

  play(n, d = 0, art = 0) {
    if (!this.c || d > 45 || document.hidden) return; const S = (n, o) => this.sample(n, o), zuf = (a, b) => a + Math.random() * (b - a);
    switch (n) {
      case 'schritt': { let k = ['s_sand', 's_schnee', 's_stein', 's_holz', 's_gras'][art] || 's_gras'; if (art === 0 && G.isl === 4) k = 's_asche'; if (art === 4 && this.hoehle) k = 's_stein'; else if (art === 4 && G.isl === 3) k = 's_matsch'; S(k, { d, pan: d > 1 ? zuf(-.3, .3) : (this.pk = -this.pk) * .08 }); return; }
      case 'rede': { const h = art > 200; S(h ? 'redeH' : 'redeT', { rate: Math.max(.45, Math.min(2.2, art / (h ? 300 : 110))) }); return; }
      case 'takt': { if (!G.tanzm) { this.note('laute', [60, 64, 67, 64, 62, 65, 69, 65][art], 0, .5, .5); if (!(art % 2)) this.note('bass', [36, 36, 43, 43, 38, 38, 43, 43][art], 0, .4, .42); } this.note('rahmen', art % 2 ? 1 : 0, 0, 0, .4); return; }
      case 'boss': { let b = null; for (const m of G.mobs.values()) if (MOB[m.type].boss && dist(me, m) < 80) b = m; if (!b && G.kino) b = { type: ISL[G.isl].boss }; if (b && b.type) { const gross = !b.type.startsWith('boss'); S(gross ? 'boss' : b.type, { d: Math.min(d, 8), rate: { nb_glibber: 1.2, nb_pilz: 1.05, nb_wolf: 1.3, nb_stern: .85 }[b.type] || 1 }); const L = gross && this.laut(b.type); if (L) S('m_' + L[0], { rate: .5, db: 7 }); } else S(G.ev ? 'kriegshorn' : 'unheil'); this.duck(.3, 2.6); return; }
      case 'sieg': { if (Musik.sieg) return void S('herz', { d }); const A = Musik.an; if (G.lvl0 !== undefined && Gl.lvl > G.lvl0) return this.jingle('level'); if (A && !A.fort && (A.S.boss || A.name === 'ueberfall') && !(me.inv2 > 1.9 && me.inv2 < 2.6) && this.mlaut() > .02) return Musik.triumph(); this.jingle('sieg', d); return; }
      case 'fund': if (!art) return void S('plopp'); if (art > 2) return this.jingle('fund' + art); S('fund' + art, { rate: 2 ** (Musik.tonart() / 12) }); return;
      case 'quest': this.jingle('quest', d); return;
      case 'puff': { const m = this.wer(d), pan = this.seite(m), L = m && m.type && !MOB[m.type].boss && this.laut(m.type); S('puff', { d, pan }); if (L) S('m_' + L[0], { d, pan, rate: L[1] * .72, db: 1 }); return; }
      case 'treffer': case 'krit': { const m = this.wer(d), pan = this.seite(m), L = m && m.type && this.laut(m.type); S(n, { d, pan }); const x = m && m.type === 'boss0' ? 'stein' : !L ? 0 : L[0] === 'knochen' ? 'm_knochen' : L[0] === 'blubb' ? 'm_blubb' : L[0] === 'roll' || m.type === 'golem' ? 'stein' : 0; if (x) S(x, { d, pan, db: x === 'stein' ? -7 : -3, kurz: .16 }); return; }
      case 'grille': if (G.isl === 0 && Math.random() < .035) S('eule', { d: 8, pan: zuf(-.8, .8) }); else S('grille', { pan: zuf(-.85, .85), db: zuf(-7, 0) }); return;
      case 'vogel': case 'unke': case 'tropf': case 'moewe': S(n, { pan: zuf(-.85, .85), db: zuf(-7, 1) }); return;
      case 'herz': S('herz', { d, rate: 2 ** (Musik.tonart() / 12) }); return;
      default: if (TONTAB[n]) S(n, { d, pan: d ? this.seite(this.wer(d)) : 0 });
    }
  },
  laut(t) { return LAUTE[VAR[t] ? VAR[t][1] : t]; },

  // ---- Einzelne Instrumententöne: Klavier, Lieder der Gefangenen
  note(inst, m, wann, lang, v, pan = 0) { const c = this.c; if (!Number.isFinite(m) || !c || c.state === 'suspended') return; const [z, rate] = Musik.zone(inst, m), q = this.buf[z]; if (!q) { this.hole(z); if (!Musik.trommel[inst]) this.tone(440 * 2 ** ((m - 69) / 12), Math.max(.2, lang), v * .3, 'triangle', undefined, wann, this.out, pan); return; } const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), h = c.createGain(), t = c.currentTime + wann; s.buffer = q.b; s.playbackRate.value = rate; p.pan.value = pan; h.gain.value = .35; s.connect(g); g.connect(p); p.connect(this.out); p.connect(h); h.connect(this.hallS); s.start(t); if (q.e) { s.loop = true; s.loopStart = q.a; s.loopEnd = q.e; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setTargetAtTime(0, t + lang, .09); s.stop(t + lang + .6); } else g.gain.value = v; s.onended = () => { p.disconnect(); h.disconnect(); }; },
  klavier(f, d = 0) { if (!this.c || d > 35) return; this.note('klavier', 69 + 12 * Math.log2(f / 440), 0, 1, .62 / (1 + d * .12)); this.duck(.12, 3); },
  // L = [Halbtöne, Wellenform, Grundton, Schrittdauer] wie in LIED
  lied(L, v, pan) { if (!this.c || !L || document.hidden) return; const [n, typ, f, d] = L, [inst, st] = RUFTON[f] || [typ === 'sawtooth' ? 'horn' : 'floete', 1], schief = typ === 'sawtooth'; n.forEach((s, i) => this.note(inst, 69 + 12 * Math.log2(f / 440) + s + (schief ? Math.random() * .5 - .2 : 0), i * d, d * .95, .42 * v * st, pan * .85)); if (v > .12) this.duck(Math.max(.25, 1 - v), n.length * d + .6); },
  // Einfache Töne für alles, was keinen eigenen Klang hat
  tone(f, d, v = .2, type = 'sine', f2 = f, when = 0, out, pan) { if (!this.c) return; const t = this.c.currentTime + when, o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); let e = g; if (pan) { e = this.c.createStereoPanner(); e.pan.value = pan; g.connect(e); } e.connect(out || this.out); o.start(t); o.stop(t + d + .03); o.onended = () => e.disconnect(); },
  hiss(d, v, f, q = 1, f2 = f, type = 'bandpass') { if (!this.c) return; const t = this.c.currentTime, s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + d + .02); s.onended = () => g.disconnect(); },

  // ---- Hiebe: leichte Klingen zischen hell, schwere Köpfe schieben Luft. In der Dreierfolge steigt es an
  hieb(b, ko = 0, d = 0) { const [r, db, w] = { dolch: [1.42, 1, 0], speer: [1.2, 2, 0], schwert: [1, 3, 0], axt: [.8, 3, 0], spitz: [.85, 3, 0], sense: [.72, 4, .45], hammer: [.58, 4, .7], faust: [1.1, -2, 0] }[b] || [1, 2, 0]; this.sample('schwung', { rate: r * (1 + ko * .07), db: db + (ko === 2 ? 2 : 0), d }); if (w || ko === 2) this.sample('wusch', { rate: (b === 'hammer' ? .72 : b === 'sense' ? .85 : b === 'dolch' ? 1.35 : 1.05) * (1 + ko * .05), db: (ko === 2 ? 1 : -4) + w * 3, d }); },

  // ---- Rutschen: gleichmäßiges Schleifen mit etwas Körnung, je Untergrund anders. v: Tempo (0 = aus), d: Entfernung
  RUTSCH: [[780, .7, .27, 260], [480, .7, .3, 210], [1150, .9, .2, 420], [330, 1, .36, 190], [470, .7, .31, 190]], // Mitte, Güte, Lautstärke, Tiefe
  rutschBau(c, ziel) { const Q = (b, r) => { const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; s.playbackRate.value = r; s.start(0, Math.random() * .9); return s; }, G = v => { const g = c.createGain(); g.gain.value = v; return g; }, f = c.createBiquadFilter(), t = c.createBiquadFilter(), dumpf = c.createBiquadFilter(), g = G(0), k = G(1), kt = G(.34), tg = G(.9), a = Q(0, 1), b = Q(0, .62), l = Q(0, .00052); f.type = 'bandpass'; t.type = 'lowpass'; dumpf.type = 'lowpass'; dumpf.Q.value = .5; a.connect(f); f.connect(dumpf); dumpf.connect(k); b.connect(t); t.connect(tg); tg.connect(k); l.connect(kt); kt.connect(k.gain); k.connect(g); g.connect(ziel); return { f, t, dumpf, g, S: [a, b, l], aus: 0 }; },
  rutschen(v, art = 4, d = 0) {
    if (!this.c || this.c.state === 'suspended') return; const c = this.c, t = c.currentTime; let r = this.rtn; if (!r) { if (v < 1) return; r = this.rtn = this.rutschBau(c, this.out); } const [m, q, l, tief] = this.RUTSCH[art] || this.RUTSCH[4], s = clamp(v / 13, 0, 1.4); r.f.frequency.setTargetAtTime(m * (.72 + s * .5), t, .06); r.f.Q.setTargetAtTime(q, t, .05); r.dumpf.frequency.setTargetAtTime(m * (1.5 + s), t, .06); r.t.frequency.setTargetAtTime(tief * (.7 + s * .6), t, .06); r.g.gain.setTargetAtTime(v < 1 ? 0 : l * (.3 + s * .9) / (1 + d * .16), t, v < 1 ? .05 : .035);
    if (v >= 1) r.aus = t; else if (t - r.aus > 2) { for (const s of r.S) s.stop(); r.g.disconnect(); this.rtn = null; }
  },
  rutschStart(art) { this.play('wusch'); const [m] = this.RUTSCH[art] || this.RUTSCH[4]; this.hiss(.24, .3, m * 1.5, .7, m * .6); },

  // ---- Umgebung: Meer, Wind, Grollen, Regen, Feuer als Schleifen
  schleife(n, v, tc = .5, pan = 0) { if (!this.c || !this.umw) return; let u = this.umw[n]; if (!u) { if (v < .002) return; const q = this.buf[n + ':0']; if (!q) return this.hole(n + ':0'); const s = this.c.createBufferSource(), g = this.c.createGain(), p = this.c.createStereoPanner(); s.buffer = q.b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(p); p.connect(this.out); s.start(0, Math.random() * q.b.duration); u = this.umw[n] = { s, g, p, v: 0, pan: 0, l: 0 }; } const t = this.c.currentTime; if (Math.abs(u.v - v) > .002) { u.v = v; u.g.gain.setTargetAtTime(v, t, tc); } if (Math.abs(u.pan - pan) > .04) { u.pan = pan; u.p.pan.setTargetAtTime(pan, t, .2); } if (v > .002) u.l = t; else if (t - u.l > 6) { u.s.stop(); u.p.disconnect(); delete this.umw[n]; } },
  umwelt(meer, wind, tief) { if (!this.c) return; this.schleife('meer', meer * .5); this.schleife('wind', wind * .5, .7); this.schleife('grollen', tief * .55, 1); },
  regen(an) { this.schleife('regen', an ? (this.hoehle ? .06 : .3) : 0, 1.2); },

  // ---- Mitlaufen: Klang.tick kommt jedes Bild, Klang.takt zehnmal je Sekunde
  tick() { // Übergänge der eigenen Figur
    if (!this.c || G.state !== 'spiel') return; const t = this.c.currentTime; if (me.ground && this.luft && this.fallt < -7.5) this.sample('landung', { db: Math.min(5, (-this.fallt - 11) * .7) }); this.luft = !me.ground && !me.swim; this.fallt = me.ground ? 0 : me.vy;
    if (!!me.swim !== this.nass) { if (this.nass !== undefined) this.sample(me.swim ? 'platsch' : 's_wasser', { db: me.swim ? 0 : 5 }); this.nass = !!me.swim; this.zug = t; } const v = Math.hypot(me.vx || 0, me.vz || 0); if (me.swim && v > .8 && t - this.zug > .62) { this.zug = t; this.sample('s_wasser', { db: 2, pan: (this.pk = -this.pk) * .25 }); }
    if (me.reit && me.ground && v > 1.5 && t - (this.huf || 0) > Math.max(.13, 1.5 / v)) { this.huf = t; this.sample(['s_gras', 's_sand', 's_schnee', 's_matsch', 's_asche'][G.isl] || 's_stein', { rate: .74, db: 5, pan: (this.pk = -this.pk) * .15 }); }
    if (me.glide && !this.segelt) this.sample('segel'); this.segelt = me.glide;
  },
  takt() {
    const c = this.c; if (!c || document.hidden || c.state !== 'running') return; const spiel = G.state === 'spiel'; this.n = (this.n | 0) + 1; if (spiel) { this.hoehle = G.isl === 5 || me.open < .3; if (this.n % 2 === 0) this.stimmung(); this.monster(); this.leben(); } else { this.st = G.state === 'titel' ? 'titel' : ''; this.kampf = this.bs = 0; }
    const lz = spiel && UI.rd && !UI.rd.mit ? .62 : 1; if (lz !== (this.leise || 1)) { this.leise = lz; if (!this.dk || c.currentTime > this.dk[1]) for (const g of [this.dg, this.dh]) g.gain.setTargetAtTime(lz, c.currentTime, .4); } const an = this.mlaut() > 0; if (an || Musik.an) Musik.tick(an ? this.st || '' : '', this.kampf, this.bs);
  },
  // Welches Stück passt gerade? Andere Teile des Spiels können mit Klang.szene = 'fest' eines erzwingen
  stimmung() {
    const T = G.abs % 1, t = G.t; let boss = null, nah = 0; for (const m of G.mobs.values()) { const M = MOB[m.type]; if (!M.foe) continue; const d = dist(m, me); if (M.boss) { if (d < 60) boss = m; } else if (d < 17 && Math.abs(m.y - me.y) < 7) nah += d < 10 || m.st > 1 || t - (m.gesehen ?? -99) < 4 ? 1 : .35; }
    if (nah >= .7) { this.kt = t; this.kz = Math.min(1, .6 + nah * .15); } else if (t - (this.kt ?? -99) > 5) this.kz = 0; this.kampf = G.kino || me.down || me.dead ? 0 : this.kz || 0; this.bs = boss && boss.max ? boss.hp < boss.max * .2 ? 2 : boss.hp < boss.max / 2 ? 1 : 0 : 0;
    const rd = UI.rd && this.gespraech(UI.rd.L[0]); let s;
    if (this.szene) s = this.szene; else if (dorf.length && dorf[0].feier) s = 'finale'; else if (erloest) s = 'schoen'; else if (boss) s = boss.type.startsWith('boss') ? boss.type : 'boss' + G.isl % 5; else if (G.ev) s = 'ueberfall'; else if (G.kino && !me.stat.intro) s = 'traurig'; else if (rd) s = rd; else if (UI.panel === 'brief') s = 'traurig'; else if (W.pur > .4) s = 'purpur'; else if (G.tanzm) s = 'fest'; else if (me.em === 2) s = ''; else if (G.isl === 5 || this.hoehle && H0(me.x, me.z) - me.y > 2.5) s = 'tiefe'; else if (me.sleep) s = 'nacht'; else if (this.daheim(T)) s = 'dorf'; else if (isNight(T)) s = 'nacht'; else s = ['kirsche', 'duene', 'frost', 'moor', 'glut'][G.isl];
    if (s && !STUECK[s]) s = 'kirsche';
    // Ruhige Szenen dürfen ausklingen
    if ((this.st === 'schoen' || this.st === 'traurig') && s !== this.st && !boss && !G.ev && t - this.sz < 5) return; if (s === 'schoen' || s === 'traurig') this.sz = t; this.st = s;
  },
  gespraech(z) { if (!this.gm) { this.gm = new Map(); for (const [k, s] of Object.entries({ rosa5: 'traurig', theo1: 'traurig', fina1: 'traurig', mira1: 'traurig', licht0: 'traurig', licht1: 'traurig', licht2: 'traurig', laterne: 'traurig', rosa4: 'schoen', pip2: 'schoen', fina2: 'schoen', mira2: 'schoen', theo2: 'schoen', emil1: 'schoen', rosa6: 'schoen' })) if (REDE[k]) this.gm.set(REDE[k][1], s); } return this.gm.get(z); },
  daheim(T) { if (me.bed && me.bed.i === G.isl && Math.hypot(me.bed.x - me.x, me.bed.z - me.z) < 7 && Math.abs(me.bed.y - me.y) < 5) return true; if (G.isl !== 0 || T < .5 || T > .72) return false; for (const n of dorf) if (!n.kaefig && dist2(n, me) < 20) return true; return false; },
  // Stimmen der Monster: Angriff, Schmerz, ab und zu ein Laut
  monster() {
    const t = G.t; if (t < (this.mt || 0)) return; for (const m of G.mobs.values()) { const M = MOB[m.type], st0 = m.kst, ge = m.kge; m.kst = m.st; m.kge = m.gesehen; if (M.boss) continue; const d = dist(m, me); if (d > 26) { m.kda = 0; continue; } let db = null, r = 1, k = 0; if (m.gesehen !== ge && t - (m.kt ?? -9) > .45 && Math.random() < .55) { db = 0; r = 1.28; k = .3; } else if (M.foe && m.st > 1 && !(st0 > 1) && Math.random() < .7) db = 0; else if (M.foe && !m.kda && d < 15) { m.kda = 1; db = -1; r = .94; } else if (Math.random() < (M.foe ? .005 : .0022)) { db = -5; r = .97; } if (db === null) continue; const L = this.laut(m.type); if (!L) continue; const gr = VAR[m.type] ? Math.max(.62, Math.min(1.3, VAR[m.type][2] ** -.45)) : 1; if (this.sample('m_' + L[0], { d, pan: this.seite(m), rate: L[1] * r * gr * (m.e ? .86 : 1), db, kurz: k })) { m.kt = t; this.mt = t + .14; return; } }
  },
  // Herzschlag bei wenig Leben, Lagerfeuer, Wind unterm Gleiter
  leben() {
    const t = this.c.currentTime, k = me.hp / (Sx.max || 1); if ((me.down || k < .28) && !me.dead && !G.kino && t > (this.pt || 0)) { this.pt = t + (me.down ? 1.5 : .75 + k * 1.6); this.sample('puls', { db: me.down ? 3 : (.28 - k) * 14 }); }
    this.schleife('segelwind', me.glide ? clamp(.1 + (swTempo() - 8) * .018, .1, .34) : swTempo() > 9.5 && !me.reit ? clamp((swTempo() - 9) * .02, 0, .22) : 0, .25); if (this.n % 6 === 0) { let b = null, bd = 13; for (const p of St.pieces.values()) if (PIECE[p.t].fire) { const d = dist(p, me); if (d < bd) { bd = d; b = p; } } this.schleife('feuer', b ? .3 / (1 + bd * .3) * (1 - bd / 13) : 0, .3, this.seite(b)); }
  }
};
// Siegesfanfare: unterbricht den Kampf und lässt danach einen Moment Ruhe
Musik.triumph = function () { this.weg(this.an, .5); this.start('triumph', true); this.sieg = 1; this.will = 'triumph'; };
// Browser erlauben Ton erst nach der ersten Berührung. Gerechnet wird schon vorher
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => Klang.start(), { passive: true, capture: true }); setTimeout(() => Klang.alles(), 400);

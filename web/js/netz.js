'use strict';
// ---------------------------------------------------------------
// Verbindung zwischen den Laptops und gemeinsames Speichern
// ---------------------------------------------------------------
// Ohne claude.ai (Datei direkt geöffnet) verbinden sich nur Tabs desselben Browsers.
function localRoom() {
  let bc; try { bc = new BroadcastChannel('inselherz'); } catch { return null; }
  const me = Math.random().toString(36).slice(2, 12), ps = new Map(), subs = {}, pf = []; let mine = {}, frozen = [];
  const post = o => bc.postMessage(JSON.stringify(o)), re = () => { frozen = [{ peer: me, sameTab: true, isMe: true, kind: 'viewer', presence: mine }, ...ps.values()]; for (const f of pf) f({ peers: frozen }); };
  bc.onmessage = e => { const m = JSON.parse(e.data); if (m.a === 'bye') { ps.delete(m.p); re(); } else if (m.a === 'pres') { const neu = !ps.has(m.p); ps.set(m.p, { peer: m.p, sameTab: false, isMe: false, kind: 'viewer', presence: m.d, seen: Date.now() }); if (neu) post({ a: 'pres', p: me, d: mine }); re(); } else for (const f of subs[m.t] || []) f({ peer: m.p, sameTab: false, data: m.d }); };
  addEventListener('pagehide', () => post({ a: 'bye', p: me })); post({ a: 'pres', p: me, d: mine }); re(); setInterval(() => { post({ a: 'pres', p: me, d: mine }); let w = 0; for (const [k, v] of ps) if (Date.now() - v.seen > 9000) { ps.delete(k); w = 1; } if (w) re(); }, 2500);
  return { emit: async (t, d) => post({ t, d, p: me }), on: (t, f) => { (subs[t] = subs[t] || []).push(f); return () => { }; }, presence: async o => { mine = { ...mine, ...o }; post({ a: 'pres', p: me, d: mine }); re(); }, peers: () => frozen, onPeers: f => { pf.push(f); setTimeout(() => f({ peers: frozen })); return () => { }; }, connected: () => true };
}
// Lokaler Spielserver im WLAN: verbindet die Laptops und speichert auf der Festplatte
function serverLink() {
  return new Promise(done => {
    if (!location.protocol.startsWith('http')) return done(null); let ws, me = null, id = 0, up = false, first = true, mine = {}, frozen = []; const ps = new Map(), subs = [], pf = [], cf = [], wait = new Map(); let presDirty = false, gehoert = 0, uhr = 0, lauf = null; let tab = ''; try { tab = sessionStorage.getItem('inselherz:tab') || ''; if (!tab) sessionStorage.setItem('inselherz:tab', tab = Math.random().toString(36).slice(2)); } catch { }
    const re = () => { frozen = [{ peer: me, sameTab: true, isMe: true, kind: 'viewer', presence: mine }, ...ps.values()]; for (const f of pf) f({ peers: frozen }); }, tx = o => { if (up && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; };
    const ask = (o, tries = 0) => new Promise((ok, no) => { const i = ++id; const t = setTimeout(() => { wait.delete(i); tries < 3 ? ask(o, tries + 1).then(ok, no) : no(new Error('Server antwortet nicht')); }, 7000); wait.set(i, (v, aus) => { clearTimeout(t); aus ? no(new Error('Verbindung weg')) : ok(v); }); tx({ ...o, i }); });
    let presZ = 0; const presRaus = () => { if (presDirty && tx({ a: 'pres', d: mine })) { presDirty = false; presZ = performance.now(); } };
    const room = { emit: async (t, d) => { tx({ a: 'm', t, d }); }, on: (t, f) => { subs.push([t, f]); }, presence: async o => { mine = { ...mine, ...o }; for (const k in mine) if (mine[k] === null) delete mine[k]; presDirty = true; if (frozen[0]) frozen[0].presence = mine; if (performance.now() - presZ > 45) presRaus(); }, peers: () => frozen, onPeers: f => { pf.push(f); setTimeout(() => f({ peers: frozen })); }, connected: () => up, onLink: f => cf.push(f), adressen: [], start: '' };
    setInterval(presRaus, 33);
    // Lebt die Leitung noch? Der Server meldet sich alle vier Sekunden. Wer lange nichts von sich zeigt (Laptop zugeklappt), zählt bei der Wahl des Rechners nicht mit.
    // Gezählt wird in eigenen Takten: war dieser Laptop selbst weg, gelten die anderen nicht gleich als verschwunden.
    setInterval(() => { const n = Date.now(); if (n - uhr > 4000) gehoert = Math.max(gehoert, n - 8000); uhr = n; for (const p of ps.values()) p.still = (p.still || 0) + 1; if (++lauf % 4 === 0) presDirty = true; if (up && !document.hidden && n - gehoert > 13000) { const w = ws; w.onmessage = w.onclose = null; try { w.close(); } catch { } zu(); } }, 500);
    const zu = () => { if (first) { setTimeout(open, 1200); return; } if (up) { up = false; for (const f of cf) f(false); for (const [i, f] of [...wait]) { wait.delete(i); f(null, true); } } setTimeout(open, 1200); };
    const db = { doc: p => ({ get: async () => { const v = await ask({ a: 'get', p }); return { exists: v !== null, data: () => v, id: p.split('/').pop() }; }, set: d => ask({ a: 'set', p, d }), delete: () => ask({ a: 'del', p }) }), neu: d => ask({ a: 'neu', d }), collection: p => ({ doc: i => db.doc(p + '/' + i), get: async () => { const o = await ask({ a: 'col', p }); return { docs: Object.entries(o).map(([k, v]) => ({ id: k, data: () => v })) }; } }) };
    const open = () => { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws?t=' + tab); ws.onmessage = e => { gehoert = Date.now(); const m = JSON.parse(e.data); switch (m.a) {
      case 'hallo': up = true; me = m.id; ps.clear(); for (const k in m.peers) ps.set(k, { peer: k, sameTab: false, isMe: false, kind: 'viewer', presence: m.peers[k] || {} }); room.adressen = m.adressen || []; room.start = m.start || ''; presDirty = true; re(); if (first) { first = false; done({ room, db }); } else for (const f of cf) f(true, me); break;
      case 'pres': { const o = ps.get(m.p); if (o) { o.presence = m.d || {}; o.still = 0; re(); } else { ps.set(m.p, { peer: m.p, sameTab: false, isMe: false, kind: 'viewer', presence: m.d || {} }); re(); } break; } case 'bye': ps.delete(m.p); re(); break;
      case 'm': for (const [t, f] of subs) if (t === m.t) f({ peer: m.p, sameTab: false, data: m.d }); break; case 'r': { const f = wait.get(m.i); if (f) { wait.delete(m.i); f(m.v); } } } };
      ws.onclose = zu; ws.onerror = () => { }; };
    open(); setTimeout(() => { if (first) document.getElementById('ladetext').textContent = 'Keine Verbindung zum Spiel. Läuft das Startfenster noch?'; }, 6000);
  });
}
const Net = {
  room: null, db: null, me: null, rank: null, peers: [], h: {}, outs: [], logN: 0, sent: new Map(), last: new Map(), wait: new Map(), online: false,
  on(k, f) { this.h[k] = f; },
  others() { return this.peers.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.r); },
  // Wer rechnet die Welt? Wer am längsten spielt. Wer nur am Titelbild steht, versteckt oder verstummt ist, kommt erst dran, wenn sonst niemand da ist.
  host() { let b = null, bs = 0, br = 0; for (const p of this.peers) { const q = p.presence; if (p.sameTab || p.kind !== 'viewer' || !q.r || q.hid || p.still > 12) continue; const s = q.sp ? 1 : 0; if (!b || s > bs || s === bs && (q.r < br || q.r === br && p.peer < b)) { b = p.peer; bs = s; br = q.r; } } if (this.rank && !document.hidden) { const s = me.geladen ? 1 : 0; if (!b || s > bs || s === bs && (this.rank < br || this.rank === br && this.me < b)) b = this.me; } return b || this.me; },
  isHost() { return !this.room || this.others().length === 0 || this.host() === this.me; },
  // an alle, auch an den, der gerade erst lädt: Er wartet auf den Weltstand und hat noch keinen Rang
  send(o) { if (this.room && this.peers.length > 1) this.room.emit('m', o).catch(() => { }); },
  pres(o) { if (this.room) this.room.presence(o).catch(() => { }); },
  ev(e) { this.outs.push(e); }, // dauerhafte Änderung an der Welt
  flush(w = G.wk) { // gebündelt senden, nummeriert, damit Verluste auffallen
    while (this.outs.length) { const l = []; let n = 0; while (this.outs.length && n < 3000) { const e = this.outs.shift(); n += JSON.stringify(e).length + 1; l.push(e); } this.logN++; this.sent.set(this.logN, [l, w]); if (this.sent.size > 400) this.sent.delete(this.logN - 400); this.send({ k: 'e', n: this.logN, l, w }); this.pres({ lg: this.logN }); }
    const now = Date.now(); for (const p of this.others()) { const have = this.last.get(p.peer), want = p.presence.lg || 0; if (have === undefined || want <= have) { this.wait.delete(p.peer); continue; } const w = this.wait.get(p.peer); if (!w) this.wait.set(p.peer, now); else if (now - w > 700) { this.wait.set(p.peer, now); this.send({ k: 're', to: p.peer, a: have + 1, b: Math.min(want, have + 12) }); } }
  },
  recv(from, m) {
    if (!m || typeof m !== 'object' || m.to && m.to !== this.me) return;
    if (m.k === 'e') { const have = this.last.get(from); if (have === undefined) { this.h.e && this.h.e(m.l, from, m.w, m.n); return; } if (m.n <= have) return; const buf = this.buf = this.buf || new Map(), key = from + m.n; buf.set(key, m); let n = have; while (buf.has(from + (n + 1))) { n++; { const q = buf.get(from + n); this.h.e(q.l, from, q.w); } buf.delete(from + n); } this.last.set(from, n); return; }
    if (m.k === 're') { for (let i = m.a; i <= m.b; i++) if (this.sent.has(i)) this.send({ k: 'e', n: i, l: this.sent.get(i)[0], w: this.sent.get(i)[1] }); return; }
    if (this.h[m.k]) this.h[m.k](m, from);
  },
  async connect() {
    const L = await serverLink(); if (L) { this.db = L.db; this.room = L.room; this.server = true; L.room.onLink((on, id) => { this.online = on; if (on) { this.me = id; this.h.wieder && this.h.wieder(); } else this.h.weg && this.h.weg(); }); } else this.room = localRoom(); this.online = !!this.room; if (!this.room) return;
    const R = this.room; R.on('m', m => { if (!m.sameTab) this.recv(m.peer, m.data); }, () => { this.online = false; });
    R.onPeers(c => { this.peers = c.peers; const s = c.peers.find(p => p.sameTab); if (s) this.me = s.peer; for (const p of this.others()) if (this.rank && !this.last.has(p.peer)) this.last.set(p.peer, p.presence.lg || 0); this.h.peers && this.h.peers(); }, () => { this.online = false; this.peers = []; this.h.peers && this.h.peers(); });
    for (let i = 0; i < 40 && !R.connected(); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, this.server ? 500 : 1700));
    for (const p of R.peers()) if (p.sameTab) this.me = p.peer; this.peers = R.peers();
  },
  // Ganz hinten anstellen: Wer dazukommt oder zurückkommt, übernimmt nicht mit altem Stand
  claim() { const o = this.others(); this.rank = 1 + o.reduce((a, p) => Math.max(a, p.presence.r | 0), 0); for (const p of o) if (!this.last.has(p.peer)) this.last.set(p.peer, p.presence.lg || 0); this.pres({ r: this.rank, hid: document.hidden ? 1 : null, lg: this.logN }); },
  // Neu dazugekommen: kompletten Weltstand vom Mitspieler holen
  async fetchWorld() {
    const o = this.others(); if (!o.length) return null; const host = o.reduce((a, b) => (b.presence.sp ? 0 : 1e6) + b.presence.r < (a.presence.sp ? 0 : 1e6) + a.presence.r ? b : a); G.puffer = []; /* bis hier steckt alles schon im Stand, der gleich kommt */ const early = []; const old = this.h.e; this.h.e = (l, f, w, n) => early.push([f, n, l]);
    for (let tr = 0; tr < 3; tr++) { const got = new Map(); let of = -1, meta; const res = await new Promise(done => { const tm = setInterval(() => { if (Date.now() - t0 > 6000) { clearInterval(tm); done(false); } }, 250); let t0 = Date.now(); this.h.full = m => { t0 = Date.now(); got.set(m.i, m.ev); of = m.of; if (m.i === 0) meta = m; if (got.size === of) { clearInterval(tm); done(true); } }; this.send({ k: 'hi', to: host.peer }); });
      if (res) { this.last.set(host.peer, early.reduce((a, [f, n]) => f === host.peer && n > a ? n : a, meta.lg)); this.h.e = old; const ev = []; for (let i = 0; i < of; i++) ev.push(...got.get(i)); return { ...meta.kopf, ev: ev.concat(early.filter(([f, n]) => f !== host.peer || n > meta.lg).flatMap(q => q[2])) }; } }
    this.h.e = old; return null;
  },
  async sendWorld(to, head, evs) { const max = this.server ? 60000 : 3200; const parts = [[]]; let n = 0; for (const e of evs) { const s = JSON.stringify(e).length + 1; if (n + s > max) { parts.push([]); n = 0; } parts[parts.length - 1].push(e); n += s; } const lg = this.logN; for (let i = 0; i < parts.length; i++) { this.send({ k: 'full', to, i, of: parts.length, lg, kopf: i ? undefined : head, ev: parts[i] }); if (!this.server && i % 4 === 3) await new Promise(r => setTimeout(r, 260)); } }
};

// ---- Speichern: auf dem Server (Festplatte), sonst im Browser
const ls = { get(k) { try { return JSON.parse(localStorage.getItem('inselherz2:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('inselherz2:' + k, JSON.stringify(v)); } catch { } } };
const OPB = 500, Save = {
  dirty: { bau: false, natur: false }, opSaved: 0, busy: false, fehler: 0, zu: false, // zu: diese Welt gibt es nicht mehr
  async get(p) { if (Net.db) { const s = await Net.db.doc(p).get(); return s.exists ? s.data() : null; } return ls.get(p); }, async set(p, v) { if (Net.db) await Net.db.doc(p).set(v); else ls.set(p, v); },
  evs(d) { const ev = []; for (const o of d.ops || []) ev.push(['t', ...o]); for (const p of d.bau || []) ev.push(['p', ...p]); for (const g of d.natur || []) ev.push(['n', ...g]); return ev; },
  async meta() { return await this.get('meta/welt'); },
  async load(wk) { const d = { ops: [], bau: [], natur: [] }; if (Net.db) { const q = await Net.db.collection('w' + wk).get(), o = []; for (const s of q.docs) { const v = s.data(); if (s.id.startsWith('ops')) o.push([+s.id.slice(3), v.l]); else if (s.id === 'bau') d.bau = v.l; else if (s.id === 'natur') d.natur = v.l; } o.sort((a, b) => a[0] - b[0]); for (const [, l] of o) for (let i = 0; i < l.length; i += 5) d.ops.push(l.slice(i, i + 5)); } else { const v = ls.get('welt' + wk); if (v) Object.assign(d, v); } return d; },
  parts() { return { bau: [...St.pieces.values()].map(p => [p.id, p.t, p.x, p.y, p.z, p.r, p.o | 0, p.c || 0]), natur: [...St.gone].map(([i, t]) => [i, +t.toFixed(3)]) }; },
  async run(wk, meta, force) {
    if (this.zu) return;
    if (this.busy) { if (!force) return; while (this.busy) await new Promise(r => setTimeout(r, 50)); } if (!force && !Net.isHost()) return; this.busy = true;
    try {
      if (G.isl !== 5) { const p = this.parts(), n = St.ops.length; if (!Net.db) ls.set('welt' + wk, { ops: St.ops, ...p }); else { const col = Net.db.collection('w' + wk); if (n > this.opSaved) { for (let i = this.opSaved / OPB | 0; i <= ((n - 1) / OPB | 0); i++) await col.doc('ops' + i).set({ l: St.ops.slice(i * OPB, Math.min(n, (i + 1) * OPB)).flat() }); this.opSaved = n; } if (this.dirty.bau) { this.dirty.bau = false; await col.doc('bau').set({ l: p.bau }); } if (this.dirty.natur) { this.dirty.natur = false; await col.doc('natur').set({ l: p.natur }); } } }
      await this.set('meta/welt', meta); this.fehler = 0;
    } catch (e) { console.warn('Speichern', e); this.dirty.bau = this.dirty.natur = true; if (++this.fehler === 2) UI.toast('Speichern klappt gerade nicht'); }
    this.busy = false;
  },
  alles(wk, meta) { // alles sofort abschicken, ohne zu warten (Fenster geht gerade zu)
    if (this.zu) return;
    if (!Net.db) { if (G.isl !== 5) ls.set('welt' + wk, { ops: St.ops, ...this.parts() }); ls.set('meta/welt', meta); return; } const leise = q => q.catch(() => 0);
    if (G.isl !== 5) { const p = this.parts(), n = St.ops.length, col = Net.db.collection('w' + wk); if (n > this.opSaved) { for (let i = this.opSaved / OPB | 0; i <= ((n - 1) / OPB | 0); i++) leise(col.doc('ops' + i).set({ l: St.ops.slice(i * OPB, Math.min(n, (i + 1) * OPB)).flat() })); this.opSaved = n; } if (this.dirty.bau) { this.dirty.bau = false; leise(col.doc('bau').set({ l: p.bau })); } if (this.dirty.natur) { this.dirty.natur = false; leise(col.doc('natur').set({ l: p.natur })); } }
    leise(this.set('meta/welt', meta));
  },
  key(seed, name) { return seed + '_' + ([...name.normalize('NFC').toLowerCase()].map(c => /[a-z0-9]/.test(c) ? c : 'u' + c.codePointAt(0).toString(16)).join('') || 'x'); },
  async player(seed, name) { return await this.get('spieler/' + this.key(seed, name)); },
  async savePlayer(seed, name, d) { if (this.zu) return; if (this.pb) { this.pn = [seed, name, d]; return; } this.pb = true; try { await this.set('spieler/' + this.key(seed, name), d); } catch { } this.pb = false; if (this.pn) { const q = this.pn; this.pn = null; await this.savePlayer(...q); } },
  async neu(meta) { if (Net.db) return await Net.db.neu(meta); try { for (const k of Object.keys(localStorage)) if (/^inselherz2:(welt|spieler\/)/.test(k)) localStorage.removeItem(k); } catch { } ls.set('meta/welt', meta); }
};

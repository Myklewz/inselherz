'use strict';
// ===============================================================
// Übergabe: Einer der Laptops rechnet Monster, Zeit und Lager. Geht er weg, macht der andere
// nahtlos weiter. Außerdem: Verbindung verloren und wiedergefunden, gleiche Namen, neue Welt.
// ===============================================================

// ---- Der andere schreibt mit, welche Lager und Räume schon wach sind. Sonst kämen sie nach der Übergabe noch einmal
let mitT = 0;
function mitschreiben(dt) {
  if ((mitT += dt) < .7) return; mitT = 0; if (Net.isHost()) return keineSchulden(); const P = players();
  const nah = q => { let d = 1e9; for (const p of P) d = Math.min(d, dist2(p, q)); return d; };
  if (G.isl === 5) { for (const q of W.rooms) if (!q.sp && q.k !== 'start' && nah(q) < q.r + 9) q.sp = 1; return; }
  for (const k of W.camps) { const d = nah(k); if (!k.sp && k.truhe.alive && d < 34) k.sp = 1; else if (k.sp && d > 90) k.sp = 0; }
}
// Haben beide im selben Augenblick das letzte Holz verbaut, steht der Vorrat kurz unter null. Geschenkt, sonst verschwände die nächste Ernte
function keineSchulden() { if (G.wartet || G.reist) return; for (const k in Gl.st) if (Gl.st[k] < 0) gl('st.' + k, -Gl.st[k], 1); if (Gl.m < 0) gl('m', -Gl.m, 1); }
// Für Nachzügler: was wach ist, und ob gerade ein Überfall läuft
const abschrift = () => ({ l: (G.isl === 5 ? W.rooms : W.camps).map(q => q.sp ? 1 : 0), ev: G.ev || null });
function abschriftLesen(a) { const L = G.isl === 5 ? W.rooms : W.camps; if (Array.isArray(a.l) && L) a.l.forEach((v, i) => { if (v && L[i]) L[i].sp = 1; }); G.ev = a.ev && EV[a.ev.k] ? a.ev : null; }

// ---- Neu bestimmt: Monster mit ihren echten Werten, ihrem Lager und ihrem Raum übernehmen
function uebernehmen() {
  for (const m of G.mobs.values()) {
    if (m.tx === undefined) continue; const d = MOB[m.type], f = m.hp / m.max; m.max = m.max0 || d.hp; m.hp = Math.max(1, f * m.max); m.tx = m.fl = undefined; if (G.ev && d.foe) m.wut = 90;
    if (d.boss) { const a = G.isl === 5 ? W.ende : d.neben ? m : W.altar; if (a) { m.ax = a.x; m.az = a.z; } if (G.isl === 5 && W.ende) m.raum = W.ende.i; bmUebernehmen(m); continue; }
    if (!d.foe) continue;
    if (G.isl === 5) { let b = null, bd = 1e9; for (const q of W.rooms) { const e = dist2(q, m) - q.r; if (e < bd) { bd = e; b = q; } } if (b) m.raum = b.i; continue; }
    for (const k of W.camps) if (k.sp && k.truhe.alive && dist2(k, m) < 15) { m.camp = k.i; m.hx = k.x; m.hz = k.z; }
  } elUebernehmen();
}

// ---- Dasselbe Stück im selben Augenblick genommen: Es gibt es nur einmal, einer behält es
function nurEiner(pfad, von) {
  const id = String(pfad).startsWith('gear.') && pfad.slice(5); if (!id || Gl.gear[id]) return; const s = Object.keys(me.eq).find(s => me.eq[s] && me.eq[s].id === id); if (!s) return;
  const p = Net.others().find(p => p.peer === von), r = p ? p.presence.r : 1e9; if (Net.rank < r || Net.rank === r && Net.me < von) return; me.eq[s] = null; calc(); UI.dirty = true; UI.nein();
}

// ---- Zwei gleiche Namen hätten dieselbe Figur. Groß und klein zählt nicht als Unterschied
async function freierName(n) {
  const alle = () => Net.others().filter(p => !(p.still > 12)), k = x => Save.key(0, x || ''); let r = n;
  if (Net.others().length) { Net.pres({ will: n }); await new Promise(r => setTimeout(r, 160)); }
  for (let i = 2; alle().some(p => p.presence.sp ? k(p.presence.n) === k(r) : p.presence.will && k(p.presence.will) === k(r) && (p.presence.r < Net.rank || p.presence.r === Net.rank && p.peer < Net.me)); i++) r = `${n} ${i}`;
  Net.pres({ will: null }); return r;
}

// ---- Verbindung weg: die Welt steht. Wieder da: sichern, neu laden, am selben Platz weiter
let wegInfo = null;
Net.h.weg = () => { if (!G.offline) wegInfo = { rechner: Net.isHost(), allein: allein(), ich: Net.me, start: Net.room.start }; G.offline = true; UI.trennung(true); };
Net.on('nach', m => { // jemand hatte ein Funkloch und reicht nach, was hier nie ankam
  const da = Net.last.get(m.alt); if (da === undefined || !Array.isArray(m.L)) return; let n = da; for (const [i, l, w] of m.L) if (i > n && Array.isArray(l)) { Net.h.e(l, m.alt, w); n = i; } Net.last.set(m.alt, n);
});
Net.h.wieder = async () => {
  const I = wegInfo || {}, warte = ms => new Promise(r => setTimeout(r, ms)), spielt = me.geladen && G.state !== 'titel'; UI.trennung(false); UI.blende(true);
  try { sessionStorage.setItem('inselherz:zurueck', spielt ? me.name : ''); } catch { }
  try {
    if (spielt && Net.server) {
      const start = Net.room.start, neuerLauf = I.start !== start, andere = () => Net.others().some(p => p.presence.sp);
      const sichern = async () => { while (G.state === 'laden') await warte(200); Save.opSaved = 0; Save.dirty = { bau: true, natur: true }; await Save.run(G.wk, { ...kopf(), isl: G.isl === 5 ? 0 : G.isl, floor: 0, nach: start }, true); };
      if (neuerLauf) { // Das Startprogramm lief neu an und kennt nur, was schon auf der Platte war. Wer zuletzt gerechnet hat, gibt ihm den neuesten Stand
        if (I.rechner) await sichern(); else { let da = false; for (let i = 0; i < 14 && !da; i++) { await warte(500); const m = await Save.meta(); da = !!m && m.nach === start; } if (!da) await sichern(); }
      } else { await warte(400); if (I.allein && !andere()) await sichern(); else if (andere()) { Net.outs.length && Net.flush(G.wk); Net.room.emit('m', { k: 'nach', alt: I.ich, L: [...Net.sent].slice(-60).map(([n, [l, w]]) => [n, l, w]) }); await warte(400); } }
    }
    Save.pb = false; Save.pn = null; await savePl(); // ein im Funkloch hängengebliebenes Speichern darf dieses nicht aufhalten
  } catch (e) { console.warn(e); }
  Save.zu = true; location.reload(); // nichts Veraltetes mehr hinterherschicken
};

// ---- Neue Welt: erst alle anhalten, dann aufräumen. Der Server nimmt danach nichts mehr aus der alten an
async function newWorld() {
  const seed = (Math.random() * 1e9 | 0) + 1; UI.blende(true); Save.zu = true; Net.send({ k: 'neu' }); await new Promise(r => setTimeout(r, 150)); while (Save.busy) await new Promise(r => setTimeout(r, 50));
  try { await Save.neu({ seed, abs: .1, isl: 0, floor: 0, gl: leerGl(), schwer: G.schwer }); } catch (e) { console.warn(e); }
  Net.send({ k: 'neuda' }); try { sessionStorage.removeItem('inselherz:zurueck'); } catch { } setTimeout(() => location.reload(), 250);
}
Net.on('neu', () => { Save.zu = true; UI.blende(true); try { sessionStorage.removeItem('inselherz:zurueck'); } catch { } setTimeout(() => location.reload(), 6000); });
Net.on('neuda', () => setTimeout(() => location.reload(), 100));

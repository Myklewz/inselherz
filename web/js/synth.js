'use strict';
// ===============================================================
// Klangerzeuger: rechnet Instrumente, Geräusche und Naturschleifen in
// fertige Puffer. Läuft in einem eigenen Worker, damit das Bild nie stockt.
// Synth.bau(name, variante) → { sr, k: [links, rechts?], a, b }  (a..b = Schleife)
// ===============================================================
const Synth = (() => {
  const P2 = Math.PI * 2, SR = 32000, hz = m => 440 * 2 ** ((m - 69) / 12);
  // ---- Zufall mit Saat, damit jede Variante immer gleich klingt
  let zz = 1; const saat = n => { zz = (n * 2654435761 >>> 0) || 1; }, R = () => { zz ^= zz << 13; zz >>>= 0; zz ^= zz >>> 17; zz ^= zz << 5; zz >>>= 0; return zz / 4294967296; }, W = (a, b) => a + R() * (b - a);
  const N = d => new Float32Array(Math.ceil(d * SR));

  // ---- Bausteine
  // Abklingender Teilton (schnell über Drehung statt sin)
  function teil(o, f, v, t60, t0 = 0, ph = 0, an = 0) {
    if (f > SR * .45 || !v) return; const i0 = t0 * SR | 0, w = P2 * f / SR, r = 10 ** (-3 / (t60 * SR)), c = Math.cos(w) * r, s = Math.sin(w) * r, na = an * SR; let x = Math.cos(ph - P2 / 4) * v, y = Math.sin(ph - P2 / 4) * v;
    const n = Math.min(o.length, i0 + t60 * SR * 1.3 | 0); for (let i = i0; i < n; i++) { const q = i - i0; o[i] += q < na ? x * q / na : x; const u = x * c - y * s; y = x * s + y * c; x = u; }
  }
  // Ton mit gleitender Höhe: f läuft nach f2 (Halbwertszeit h), Obertöne L, Hüllkurve a/d
  function ton(o, p) {
    const { t = 0, d = .2, f = 440, f2 = f, h = d / 3, v = 1, a = .004, L = [1], vib = 0, vf = 5.5, k = 5 } = p, i0 = t * SR | 0, n = Math.min(d * SR | 0, o.length - i0); let ph = 0;
    for (let i = 0; i < n; i++) { const s = i / SR, fr = (f2 + (f - f2) * 2 ** (-s / h)) * (1 + vib * Math.sin(P2 * vf * s)); ph += P2 * fr / SR; let y = 0; for (let j = 0; j < L.length; j++) if (L[j] && fr * (j + 1) < SR * .45) y += L[j] * Math.sin(ph * (j + 1)); o[i0 + i] += y * v * Math.min(1, s / a) * Math.exp(-k * s / d) * Math.min(1, (n - i) / (.01 * SR)); }
  }
  // Rauschen durch ein bewegliches Filter: f → f2 → f3
  function rausch(o, p) {
    const { t = 0, d = .2, f = 1000, f2 = f, f3 = null, q = .8, typ = 'b', v = 1, a = .003, k = 5, glocke = 0, korn = 0 } = p, i0 = t * SR | 0, n = Math.min(d * SR | 0, o.length - i0); let l = 0, b = 0, g = 1;
    for (let i = 0; i < n; i++) {
      const u = i / n, fc = f3 === null ? f * (f2 / f) ** u : u < .5 ? f * (f2 / f) ** (u * 2) : f2 * (f3 / f2) ** (u * 2 - 1), w = Math.tan(Math.PI * Math.min(.45, fc / SR)), kk = 1 / q, a1 = 1 / (1 + w * (w + kk)), x = R() * 2 - 1, v3 = x - l, v1 = a1 * b + w * a1 * v3, v2 = l + w * v1; b = 2 * v1 - b; l = 2 * v2 - l;
      if (korn && i % 32 === 0) g = R() < korn ? W(.4, 1.6) : g * .8;
      const y = typ === 'l' ? v2 : typ === 'h' ? x - kk * v1 - v2 : v1 * kk, e = glocke ? Math.sin(Math.PI * u ** glocke) ** 2 : Math.min(1, i / SR / a) * Math.exp(-k * u);
      o[i0 + i] += y * e * v * g * Math.min(1, (n - i) / (.006 * SR));
    }
  }
  // Angeschlagener Körper: Eigentöne [Hz, Stärke, Nachklang]
  function koerper(o, M, v = 1, t = 0, an = .0006) { for (const [f, s, d] of M) teil(o, f, s * v, d, t, W(0, .6), an); }
  // Viele kleine Körnchen: Kies, Schnee, Laub, Knistern
  function koerner(o, p) { const { t = 0, d = .1, n = 20, f = 1500, f2 = 3000, l = .004, v = .3, form = 1.6 } = p; for (let i = 0; i < n; i++) { const t0 = t + d * R() ** form, fr = f * (f2 / f) ** R(), s = v * W(.25, 1) ** 2; teil(o, fr, s, W(l, l * 3), t0, R() * 6); teil(o, fr * W(1.4, 1.8), s * .5, W(l, l * 2), t0, R() * 6); } }
  // Stimme: Zahnschwingung durch zwei Vokalfilter, für Laute von Mensch und Tier
  function stimme(o, p) {
    const { t = 0, d = .2, f = 200, f2 = f, f3 = null, F = [700, 1100], F2 = F, q = 7, v = 1, a = .02, rau = 0, hauch = 0, k = 2, vib = 0, vf = 6, off = .3 } = p, i0 = t * SR | 0, n = Math.min(d * SR | 0, o.length - i0), S = F.map(() => [0, 0]); let ph = 0, j = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, s = i / SR; if (i % 40 === 0) j = R() * 2 - 1; const fr = (f3 === null ? f * (f2 / f) ** u : u < .5 ? f * (f2 / f) ** (u * 2) : f2 * (f3 / f2) ** (u * 2 - 1)) * (1 + rau * .12 * j + vib * Math.sin(P2 * vf * s)); ph += fr / SR; ph -= Math.floor(ph);
      let x = ph < off ? .5 * (1 - Math.cos(P2 * .5 * ph / off)) : Math.max(0, 1 - (ph - off) / .12); const roh = x; x = x - lp; lp = roh; x = x * 6 + (hauch ? (R() * 2 - 1) * hauch * (.3 + roh) : 0); let y = roh * .1;
      for (let m = 0; m < S.length; m++) { const fc = F[m] + (F2[m] - F[m]) * u, w = Math.tan(Math.PI * Math.min(.45, fc / SR)), kk = 1 / q, a1 = 1 / (1 + w * (w + kk)), z = S[m], v3 = x - z[1], v1 = a1 * z[0] + w * a1 * v3, v2 = z[1] + w * v1; z[0] = 2 * v1 - z[0]; z[1] = 2 * v2 - z[1]; y += v1 * kk * (m ? .55 : 1); }
      o[i0 + i] += y * v * Math.min(1, s / a) * Math.exp(-k * u) * Math.min(1, (n - i) / (.02 * SR)) * (rau ? 1 + rau * .4 * j : 1);
    }
  }
  const satt = (o, k) => { const m = Math.tanh(k); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) / m; return o; };
  const tief = (o, f, n = 1) => { const a = 1 - Math.exp(-P2 * f / SR); while (n--) { let y = 0; for (let i = 0; i < o.length; i++) o[i] = y += a * (o[i] - y); } return o; };
  const hoch = (o, f) => { const a = Math.exp(-P2 * f / SR); let y = 0, z = 0; for (let i = 0; i < o.length; i++) { const x = o[i]; y = a * (y + x - z); z = x; o[i] = y; } return o; };
  const dazu = (o, q, t = 0, v = 1) => { const i0 = t * SR | 0, n = Math.min(q.length, o.length - i0); for (let i = 0; i < n; i++) o[i0 + i] += q[i] * v; return o; };
  // Gehörrichtige Lautheit des lautesten Augenblicks (50 ms), damit alle Geräusche auf einer Skala liegen
  function laut(o) { let h = 0, l1 = 0, m = 0, s = 0; const a = Math.exp(-P2 * 120 / SR), b = 1 - Math.exp(-P2 * 1500 / SR), w = SR * .05 | 0, q = new Float32Array(w); let z = 0, y = 0; for (let i = 0; i < o.length; i++) { const x = o[i]; y = a * (y + x - z); z = x; l1 += b * (y - l1); h = y + (y - l1) * .58; const e = h * h; s += e - q[i % w]; q[i % w] = e; if (s > m) m = s; } return Math.sqrt(m / w); }
  function fertig(o, ziel = .2) { let e = o.length - 1; hoch(o, 25); let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); while (e > 100 && Math.abs(o[e]) < m * .0012) e--; o = o.slice(0, e + 1); const n = Math.min(400, o.length); for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; const g = Math.min(ziel / (laut(o) || 1), 1.6 / (m || 1)); for (let i = 0; i < o.length; i++) { const x = o[i] * g, b = Math.abs(x); o[i] = b < .6 ? x : Math.sign(x) * (.6 + .36 * Math.tanh((b - .6) / .36)); } return o; }

  // ===============================================================
  // Instrumente: Ton m (MIDI) → Puffer
  // ===============================================================
  // Dauerton mit nahtloser Schleife. L = Teiltöne, stimmen = [Verstimmung in Schwebungen je Schleife]
  function dauer(m, { L, T = 2, an = .1, stimmen = [0], vib = 0, vz = 5, stereo = 0, hauch = 0, hell = .15, hf = 2000 }) {
    const f = hz(m), cyc = Math.round(f * T), n = Math.round(cyc / f * SR), a = Math.round(an * SR), K = [], ch = stereo ? 2 : 1; const f0 = cyc / n;
    for (let c = 0; c < ch; c++) {
      const o = new Float32Array(a + n); stimmen.forEach((de, si) => { const ph0 = W(0, 1), fr = f0 + de * (c ? -1 : 1) / n; for (let j = 0; j < L.length; j++) { const h = j + 1; if (!L[j] || f * h > SR * .42) continue; const p1 = R() * P2 * (j ? 1 : 0), v = L[j] / stimmen.length; for (let i = 0; i < a + n; i++) { const u = (i - a) / n, e = i < a ? Math.min(1, i / a / (j ? 1 : .6)) ** (1 + j * hell) : 1; o[i] += v * e * Math.sin(P2 * (fr * h * (i - a) + ph0 * h) + p1 + (vib ? vib * h * f / 100 * Math.min(1, i / a) * Math.sin(P2 * vz * u) : 0)); } } });
      if (hauch) { const r = new Float32Array(a + n + 4000); rausch(r, { d: r.length / SR, f: hf, q: 1.2, v: hauch, k: 0, a: .02 }); for (let i = 0; i < 4000; i++) { const u = i / 4000; r[a + n - 4000 + i] = r[a + n - 4000 + i] * Math.sqrt(1 - u) + r[a - 4000 + i] * Math.sqrt(u); } for (let i = 0; i < a + n; i++) o[i] += r[i]; }
      K.push(o);
    } return { k: K, a: a / SR, b: (a + n) / SR };
  }
  const zupf = (m, { d, hell, holz = .1, n = 16, stelle = .22, t = 1, un = .0002 }) => { const f = hz(m), o = N(d); for (let j = 1; j <= n; j++) { const v = Math.abs(Math.sin(Math.PI * j * stelle)) / j ** hell; teil(o, f * j * Math.sqrt(1 + un * j * j), v, t * d * 1.05 / (1 + .16 * (j - 1) + .012 * j * j), 0, j % 2 ? .3 : -.3, .002); } if (holz) rausch(o, { d: .03, f: Math.min(5000, f * 5), q: .9, v: holz, k: 6 }); return o; };
  const eben = (o, v) => { let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); const q = v / m; for (let i = 0; i < o.length; i++) o[i] *= q; const n = Math.min(800, o.length); for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; return o; };
  const einmal = (o, v = .7) => ({ k: [eben(o, v)] }), halten = (q, v = .5) => { let m = 0; for (const o of q.k) for (const x of o) m = Math.max(m, Math.abs(x)); for (const o of q.k) for (let i = 0; i < o.length; i++) o[i] *= v / m; return q; };
  const kurz = m => Math.max(.5, Math.min(1, 1 - (m - 60) / 60)); // hohe Töne klingen kürzer
  const INST = {
    harfe: m => einmal(zupf(m, { d: 2.6 * kurz(m), hell: 1.55, holz: .05 })),
    laute: m => einmal(zupf(m, { d: 1.5 * kurz(m), hell: 1.12, holz: .16, stelle: .12, n: 22, t: .8 })),
    klavier: m => { const o = N(3 * kurz(m)), f = hz(m); for (let j = 1; j <= 12; j++) for (const c of [-.0006, .0007]) teil(o, f * j * (1 + c) * Math.sqrt(1 + .0004 * j * j), (j === 1 ? 1 : .7) / j ** (1.35 + Math.max(0, m - 60) * .012), 3 * kurz(m) / (1 + .35 * j), 0, j, .003); rausch(o, { d: .02, f: 900, q: .7, v: .12 }); return einmal(o); },
    glocke: m => { const f = hz(m), o = N(2.4 * kurz(m)); for (const [r, v, t] of [[1, 1, 2.2], [2.003, .16, 1.3], [2.756, .3, .7], [5.404, .13, .3], [8.93, .05, .12]]) teil(o, f * r, v, t * kurz(m), 0, 0, .0015); rausch(o, { d: .012, f: 6000, q: .7, v: .06 }); return einmal(o); },
    marimba: m => { const f = hz(m), o = N(1.1); for (const [r, v, t] of [[1, 1, 1], [3.93, .28, .22], [9.2, .07, .08]]) teil(o, f * r, v, t * kurz(m), 0, 0, .002); rausch(o, { d: .015, f: 1300, q: .8, v: .1 }); return einmal(o); },
    bass: m => { const f = hz(m), o = N(1.8); for (let j = 1; j <= 9; j++) teil(o, f * j, [0, 1, .62, .34, .2, .12, .07, .05, .03, .02][j], 1.9 / (1 + .3 * (j - 1)), 0, j % 2 ? 0 : .4, .004); rausch(o, { d: .02, f: 700, q: .8, v: .07 }); return einmal(satt(o, .8)); },
    floete: m => halten(dauer(m, { L: [1, m < 72 ? .42 : .24, m < 72 ? .2 : .08, .06, .025], T: 1.6, an: .14, vib: .55, vz: 8, hauch: .05, hf: Math.min(5000, hz(m) * 2) }), .5),
    fluestern: m => halten(dauer(m, { L: [1, .12, .1, .02], T: 1.6, an: .2, vib: .5, vz: 7, hauch: .16, hf: Math.min(4000, hz(m) * 2) }), .5),
    flaeche: m => { const L = []; for (let j = 1; j <= 14; j++) L.push(1 / j ** 1.15 / (1 + (hz(m) * j / 1300) ** 2)); return halten(dauer(m, { L, T: 3, an: .45, stimmen: [-2, 0, 3], stereo: 1, hell: .05 }), .5); },
    chor: m => { const f = hz(m), L = []; for (let j = 1; j <= 16; j++) { const q = f * j, g = (c, w, v) => v / (1 + ((q - c) / w) ** 2); L.push((g(520, 150, 1) + g(950, 180, .5) + g(2600, 400, .1) + .03) / j ** .35); } return halten(dauer(m, { L, T: 3, an: .35, stimmen: [-2, 1, 3], vib: .28, vz: 15, stereo: 1, hell: .02, hauch: .012, hf: 1500 }), .5); },
    horn: m => { const L = []; for (let j = 1; j <= 14; j++) L.push(1 / j ** .7 / (1 + (hz(m) * j / 850) ** 2.4)); return halten(dauer(m, { L, T: 2, an: .11, stimmen: [-1, 1], vib: .12, vz: 10, hell: .3 }), .5); },
    zieh: m => { const L = []; for (let j = 1; j <= 12; j++) L.push((j % 2 ? 1 : .55) / j ** .95 / (1 + (hz(m) * j / 2600) ** 2)); return halten(dauer(m, { L, T: 2, an: .05, stimmen: [-3, 3], hell: .1 }), .5); },
    streich: m => { const f = hz(m), o = N(.42); for (let j = 1; j <= 14; j++) for (const c of [-.002, .0024]) teil(o, f * j * (1 + c), 1 / j ** 1.05 / (1 + (f * j / 1900) ** 2), .36 / (1 + .05 * j), 0, R() * 6, .014); rausch(o, { d: .05, f: 1800, q: .8, v: .1, a: .006 }); return einmal(o); },
    // Schlagwerk: m ist hier nur die Nummer
    pauke: m => { const o = N(1.5), g = [1, 1.3, 1.6][m % 3]; ton(o, { d: 1.4, f: 98 * g, f2: 52 * g, h: .035, v: 1, k: 5.5, L: [1, .18] }); teil(o, 101 * g, .28, .5); teil(o, 143 * g, .14, .3); rausch(o, { d: .09, f: 900, f2: 200, q: .6, typ: 'l', v: .7 }); return einmal(satt(o, 1.3), .85); },
    rahmen: m => { const o = N(.7); if (m % 3 === 0) { ton(o, { d: .6, f: 135, f2: 84, h: .03, k: 6 }); teil(o, 190, .2, .2); rausch(o, { d: .05, f: 700, q: .6, typ: 'l', v: .4 }); } else if (m % 3 === 1) { koerper(o, [[410, .5, .09], [780, .4, .06], [1320, .3, .05], [2100, .16, .03]]); rausch(o, { d: .05, f: 2600, q: .8, v: .5 }); } else { koerper(o, [[330, .4, .1], [610, .3, .06]]); rausch(o, { d: .06, f: 1500, q: .8, v: .3 }); } return einmal(o); },
    rassel: m => { const o = N(.22); rausch(o, { d: m % 2 ? .12 : .06, f: 5600, q: 1, v: 1, a: .012, k: 5 }); return einmal(o, .5); },
    schelle: () => { const o = N(.35); for (let i = 0; i < 9; i++) teil(o, W(3800, 9000), W(.1, .3), W(.08, .3), W(0, .02), R() * 6); rausch(o, { d: .07, f: 6500, q: .9, v: .5, a: .002 }); return einmal(o, .5); },
    besen: () => { const o = N(.3); rausch(o, { d: .28, f: 2500, f2: 3800, q: .5, v: 1, a: .01, k: 4 }); return einmal(o, .5); },
    klatsch: () => { const o = N(.25); for (const t of [0, .011, .023]) rausch(o, { t, d: t > .02 ? .16 : .02, f: 1300, q: 1.1, v: 1, k: 6 }); return einmal(o, .6); },
    becken: () => { const o = N(2.6); rausch(o, { d: 2.5, f: 4200, f2: 5200, q: .5, v: 1, a: .7, k: 3.5 }); for (let i = 0; i < 24; i++) teil(o, W(2300, 7800), .04, W(1, 2.4), W(0, .1), R() * 6, .6); return einmal(o, .5); },
    gong: () => { const o = N(5); for (const [r, v, t] of [[1, 1, 5], [1.51, .5, 4], [2.02, .5, 3.4], [2.74, .35, 2.6], [3.62, .25, 2], [4.45, .16, 1.4], [5.9, .1, 1]]) { teil(o, 73.4 * r, v, t, 0, 0, .02); teil(o, 73.4 * r * 1.004, v * .6, t, 0, 2, .05); } return einmal(o); }
  };

  // ===============================================================
  // Geräusche: Variante v = 0, 1, 2 …
  // ===============================================================
  const glock = (o, m, t, v = 1, d = 1) => { const f = hz(m); for (const [r, s, q] of [[1, 1, 1.5], [2.003, .15, .9], [2.756, .24, .45], [5.404, .09, .18]]) teil(o, f * r, s * v, q * d, t, 0, .0015); }, zup = (o, m, t, v = 1, d = 1.2) => dazu(o, zupf(m, { d, hell: 1.5, holz: .04, n: 10 }), t, v), wumm = (o, f, f2, d, v = 1, t = 0) => ton(o, { t, d, f, f2, h: d * .12, v, k: 5, a: .002 });
  const blasen = (o, n, t, d, v = .3, f = 420, f2 = 1300) => { for (let i = 0; i < n; i++) { const fr = f * (f2 / f) ** R(), l = W(.03, .08); ton(o, { t: t + R() * d, d: l, f: fr, f2: fr * W(1.3, 1.9), h: l * .7, v: v * W(.3, 1), k: 4 }); } };
  const metall = (o, f, t, v, d) => koerper(o, [[f, 1, d], [f * 1.483, .7, d * .8], [f * 2.09, .5, d * .6], [f * 2.93, .35, d * .4], [f * 4.12, .2, d * .25]], v, t);
  const G = {
    // ---- Schritte
    s_gras: [6, .4, o => { wumm(o, 105, 58, .07, .5); rausch(o, { d: .11, f: W(1700, 2300), f2: 1100, q: .6, v: .5, a: .012 }); koerner(o, { d: .09, n: 9, f: 1800, f2: 4200, v: .12 }); }],
    s_sand: [6, .4, o => { wumm(o, 95, 55, .07, .4); rausch(o, { d: .16, f: W(800, 1100), f2: 600, q: .5, v: .8, a: .015, korn: .3 }); }],
    s_schnee: [6, .4, o => { for (const t of [0, W(.05, .07)]) { koerner(o, { t, d: .07, n: 34, f: 900, f2: 2800, l: .003, v: .5, form: 1 }); rausch(o, { t, d: .08, f: 1300, f2: 2000, q: .9, v: .3, a: .01, korn: .4 }); } wumm(o, 110, 60, .07, .4); }],
    s_stein: [6, .3, o => { koerper(o, [[W(380, 440), .5, .035], [W(820, 960), .45, .028], [W(1700, 2100), .3, .018]]); wumm(o, 130, 70, .06, .7); rausch(o, { d: .04, f: 2400, q: .7, v: .25 }); }],
    s_holz: [6, .4, o => { koerper(o, [[W(150, 170), 1, .1], [W(270, 310), .6, .08], [W(430, 500), .35, .06], [W(760, 860), .18, .04]]); rausch(o, { d: .025, f: 1400, q: .7, v: .2 }); }],
    s_matsch: [6, .4, o => { rausch(o, { d: .13, f: 420, f2: 750, q: 2.5, v: 1, a: .02 }); blasen(o, 3, .02, .08, .3, 260, 600); wumm(o, 90, 50, .08, .4); }],
    s_asche: [6, .4, o => { wumm(o, 90, 52, .08, .5); rausch(o, { d: .15, f: 560, f2: 380, q: .6, v: .9, a: .015, korn: .3 }); koerner(o, { d: .1, n: 6, f: 1200, f2: 2600, v: .12 }); }],
    s_wasser: [6, .5, o => { rausch(o, { d: .26, f: 700, f2: 1500, q: .7, v: .6, a: .03 }); blasen(o, 6, .03, .2, .4); }],
    landung: [3, .5, o => { wumm(o, 120, 45, .2, 1.2); rausch(o, { d: .16, f: 900, f2: 300, q: .6, v: .6, typ: 'l' }); koerner(o, { d: .14, n: 12, f: 900, f2: 2600, v: .12 }); }],
    // ---- Arbeiten
    holz: [5, .7, o => { koerper(o, [[W(165, 200), 1, .16], [W(300, 350), .75, .12], [W(520, 590), .5, .08], [W(880, 980), .35, .05], [W(1500, 1750), .2, .03]]); rausch(o, { d: .035, f: 2200, q: .6, v: .7 }); koerner(o, { t: .02, d: .12, n: 12, f: 1300, f2: 3400, v: .14 }); wumm(o, 120, 70, .1, .7); satt(o, 1.4); }],
    stein: [5, .6, o => { koerper(o, [[W(700, 800), .5, .06], [W(1250, 1400), .55, .06], [W(2050, 2300), .4, .045], [W(3300, 3700), .16, .03]]); wumm(o, 190, 80, .09, 1.1); rausch(o, { d: .05, f: 2600, q: .6, v: .6 }); koerner(o, { t: .03, d: .2, n: 16, f: 900, f2: 2600, l: .005, v: .2 }); satt(o, 1.3); }],
    erz: [5, .9, (o, v) => { G.stein[2](o); metall(o, hz([76, 79, 81, 84, 78][v] - 5), .002, .3, .55); }],
    erde: [4, .6, o => { rausch(o, { d: .22, f: 1500, f2: 300, q: .7, v: 1, a: .02, korn: .35 }); wumm(o, 110, 55, .12, .9, .03); koerner(o, { t: .1, d: .25, n: 22, f: 500, f2: 1700, l: .006, v: .18 }); }],
    busch: [4, .5, o => { rausch(o, { d: .3, f: 2600, f2: 1700, q: .5, v: .5, a: .03, korn: .25 }); koerner(o, { d: .26, n: 40, f: 1700, f2: 4800, l: .003, v: .2, form: 1.1 }); }],
    krug: [3, .8, o => { rausch(o, { d: .05, f: 1800, q: .6, v: .8 }); wumm(o, 180, 80, .1, .8); for (let i = 0; i < 16; i++) { const f = W(900, 3400); koerper(o, [[f, .3, W(.03, .14)], [f * 1.7, .15, .05]], W(.4, 1), R() ** 1.7 * .4); } }],
    fall: [2, 2, o => { for (let t = 0, i = 0; t < .62; i++) { koerper(o, [[W(260, 300), .5, .03], [W(520, 640), .5, .025], [W(1000, 1300), .3, .015]], .3 + t * .7, t); t += .085 * (1 - t) + .008; } rausch(o, { t: .4, d: .6, f: 1200, f2: 2600, q: .5, v: .5, glocke: 1.3 }); wumm(o, 95, 36, .7, 2.2, .82); rausch(o, { t: .82, d: .5, f: 1400, f2: 200, q: .5, typ: 'l', v: 1.6 }); koerner(o, { t: .84, d: .6, n: 60, f: 900, f2: 3800, l: .005, v: .3 }); satt(o, 1.3); }],
    bau: [3, .5, o => { for (const [t, s] of [[0, 1], [W(.11, .13), .8]]) { koerper(o, [[W(210, 240), 1, .11], [W(390, 430), .6, .08], [W(700, 780), .35, .05], [W(1300, 1500), .2, .03]], s, t); rausch(o, { t, d: .02, f: 2000, q: .7, v: .4 * s }); } }],
    craft: [2, 1.6, (o, v) => { for (const [t, s] of [[0, 1], [.17, .8]]) { metall(o, 1318, t, .28 * s, .4); rausch(o, { t, d: .03, f: 3000, q: .7, v: .4 * s }); wumm(o, 170, 90, .08, .6 * s, t); } [72, 76, 79].forEach((m, i) => glock(o, m + (v ? 5 : 0), .36 + i * .07, .42)); }],
    plopp: [4, .25, (o, v) => { const f = [392, 440, 494, 523][v]; ton(o, { d: .13, f, f2: f * 1.9, h: .035, v: 1, L: [1, .18], k: 5 }); koerner(o, { d: .02, n: 3, f: 1200, f2: 2000, v: .1 }); }],
    tür: [2, .8, o => { koerper(o, [[1500, .3, .03], [2300, .2, .02]], 1, 0); for (let t = .05, i = 0; t < .28; i++) { koerper(o, [[W(420, 480), .25, .025], [W(840, 940), .15, .02]], .7, t); t += .022 + i * .0012; } koerper(o, [[115, 1, .16], [205, .7, .12], [390, .4, .08]], 1, .33); rausch(o, { t: .33, d: .05, f: 900, q: .7, v: .4 }); }],
    truhe: [2, 2.4, (o, v) => { koerper(o, [[1700, .3, .05], [2550, .2, .04]]); for (let t = .06, i = 0; t < .34; i++) { koerper(o, [[W(330, 380), .3, .03], [W(700, 800), .2, .025]], .8, t); t += .026; } koerper(o, [[130, 1, .2], [240, .7, .14], [470, .4, .09]], .9, .38); (v ? [62, 66, 69, 74, 78, 81] : [60, 64, 67, 72, 76, 79]).forEach((m, i) => { zup(o, m + 12, .46 + i * .06, .3, 1.4); glock(o, m + 24, .5 + i * .06, .13); }); }],
    muenze: [4, .7, (o, v) => { const f = [2349, 2489, 2637, 2793][v]; metall(o, f, 0, .5, .16); metall(o, f * 1.26, .055, .5, .34); }],
    wasser: [4, .8, o => { rausch(o, { d: .38, f: 1600, f2: 600, q: .5, v: .8, a: .008 }); rausch(o, { t: .05, d: .5, f: 3000, f2: 1800, q: .6, v: .25, a: .06 }); blasen(o, 12, .04, .4, .4); wumm(o, 170, 80, .12, .5); }],
    platsch: [3, 1.2, o => { wumm(o, 130, 48, .25, 1.3); rausch(o, { d: .7, f: 2200, f2: 500, q: .5, v: 1.1, a: .01 }); blasen(o, 22, .08, .8, .45, 300, 1100); }],
    biss: [2, .9, o => { wumm(o, 300, 110, .12, .7); blasen(o, 5, .02, .2, .6, 350, 800);[84, 88].forEach((m, i) => glock(o, m, .16 + i * .1, .4, .6)); }],
    zisch: [2, 1, o => { rausch(o, { d: .9, f: 3400, f2: 5600, q: .8, v: .7, a: .05, k: 1.5, korn: .3 }); koerner(o, { d: .8, n: 40, f: 2500, f2: 6000, l: .003, v: .3, form: 1 }); }],
    // ---- Kämpfen
    schwung: [5, .35, (o, v) => rausch(o, { d: W(.2, .25), f: 420 + v * 40, f2: 1500 + v * 130, f3: 600, q: 1.3, v: 1, glocke: 1.2 })],
    wusch: [3, .6, o => { rausch(o, { d: .42, f: 260, f2: W(1100, 1400), f3: 340, q: 1, v: 1, glocke: 1.1 }); rausch(o, { d: .35, f: 1800, f2: 3000, f3: 1500, q: .7, v: .16, glocke: 1.2 }); }],
    treffer: [6, .5, o => { wumm(o, W(210, 250), 62, .16, 1.3); rausch(o, { d: .07, f: W(1300, 1700), f2: 500, q: .6, v: 1, typ: 'l' }); koerper(o, [[W(420, 480), .4, .04], [W(900, 1100), .3, .025]]); satt(o, 1.8); }],
    krit: [4, 1, (o, v) => { wumm(o, 260, 44, .3, 1.6); rausch(o, { d: .12, f: 2600, f2: 500, q: .5, v: 1.2, typ: 'l' }); rausch(o, { d: .03, f: 3600, q: .7, v: .7 }); satt(o, 2); metall(o, [1568, 1760, 1397, 1865][v], .004, .1, .5); }],
    aua: [4, .5, o => { wumm(o, 170, 60, .18, 1); rausch(o, { d: .06, f: 1000, f2: 400, q: .6, v: .5, typ: 'l' }); stimme(o, { t: .01, d: .2, f: W(270, 300), f2: 185, F: [620, 1050], F2: [440, 850], v: .5, k: 3 }); }],
    puff: [4, .8, o => { rausch(o, { d: .4, f: 1500, f2: 260, q: .5, v: 1, typ: 'l', a: .01 }); wumm(o, 190, 70, .16, .7); ton(o, { t: .05, d: .24, f: 420, f2: 1150, h: .09, v: .16 }); koerner(o, { t: .06, d: .35, n: 16, f: 1600, f2: 4200, l: .02, v: .06, form: 1 }); }],
    bogen: [4, .5, o => { const f = W(150, 175); for (let j = 1; j < 9; j++) teil(o, f * j, .9 / j, .16 / (1 + j * .2), 0, j, .001); rausch(o, { t: .015, d: .2, f: 900, f2: 2800, f3: 1500, q: 1.1, v: .5, glocke: .8 }); rausch(o, { d: .015, f: 2200, q: .7, v: .5 }); }],
    bumm: [3, 2, o => { wumm(o, 120, 30, 1.2, 2.2); rausch(o, { d: 1.3, f: 2400, f2: 110, q: .5, v: 2, typ: 'l', a: .003, k: 5.5 }); rausch(o, { d: .05, f: 2500, q: .5, v: .9 }); koerner(o, { t: .1, d: 1, n: 46, f: 350, f2: 1900, l: .008, v: .35 }); satt(o, 1.8); }],
    blitz: [3, .7, o => { rausch(o, { d: .05, f: 3200, q: .5, v: 1.2 }); rausch(o, { t: .03, d: .4, f: 2800, f2: 900, q: .7, v: .7, korn: .16 }); wumm(o, 200, 60, .15, .7); koerner(o, { d: .4, n: 40, f: 1500, f2: 5200, l: .003, v: .5 }); }],
    stern: [4, 1.2, (o, v) => { [[79, 86, 91], [81, 88, 93], [84, 88, 95], [76, 83, 88]][v].forEach((m, i) => glock(o, m, i * .05, .5 - i * .1, .8)); rausch(o, { d: .5, f: 3000, f2: 6500, q: 1.5, v: .06, a: .05 }); }],
    perfekt: [1, 2, o => { rausch(o, { d: .7, f: 3800, f2: 400, q: 1, v: .4, a: .02 }); wumm(o, 110, 40, .6, .9);[74, 81, 86, 88].forEach((m, i) => glock(o, m, i * .035, .4, 1.3)); }],
    ko: [1, 2, o => { [76, 72, 69, 64].forEach((m, i) => { zup(o, m, i * .19, .7, 1.4); zup(o, m - 12, i * .19, .4, 1.4); }); wumm(o, 80, 34, .8, 1, .57); }],
    puls: [1, .6, o => { wumm(o, 74, 42, .18, 1); wumm(o, 66, 38, .2, .75, .2); }],
    // ---- Freude und Fund
    herz: [2, 1.6, (o, v) => { const m = v ? 77 : 79; glock(o, m, 0, .45, .5); glock(o, m, .12, .55, .7); glock(o, m + 9, .3, .7, 1.1); zup(o, m - 12, .12, .3); zup(o, m - 3, .3, .35); }],
    quest: [1, 2.2, o => { [[67, 0], [72, .11], [76, .22], [79, .33], [84, .5]].forEach(([m, t], i) => { zup(o, m, t, .55, 1.6); glock(o, m + 12, t, .16 + i * .03); });[60, 64, 67].forEach(m => zup(o, m, .5, .3, 1.7)); }],
    sieg: [1, 3.2, o => { [[67, 0], [67, .14], [76, .42], [74, .64], [72, .78], [79, 1]].forEach(([m, t], i) => { zup(o, m, t, .6, 1.9); zup(o, m + 12, t, .3, 1.6); glock(o, m + 12, t, .22); });[48, 55, 60, 64].forEach(m => zup(o, m, .42, .28, 1.8));[48, 55, 64, 72].forEach((m, i) => zup(o, m, 1 + i * .02, .38, 2.2)); wumm(o, 90, 55, .3, .5, .42); wumm(o, 90, 50, .4, .7, 1); }],
    level: [1, 3.2, o => { [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84].forEach((m, i) => zup(o, m, i * .045, .34 + i * .02, 1.6));[60, 67, 72, 76, 79].forEach((m, i) => zup(o, m, .56 + i * .012, .4, 2.4));[84, 88, 91].forEach((m, i) => glock(o, m, .56 + i * .05, .34, 1.3)); rausch(o, { d: .7, f: 800, f2: 5000, q: 1, v: .2, glocke: 1.8 }); wumm(o, 100, 50, .5, .8, .56); }],
    fund1: [1, 1, o => { [76, 81].forEach((m, i) => glock(o, m, i * .08, .5, .7)); }],
    fund2: [1, 1.6, o => { [74, 78, 81].forEach((m, i) => { glock(o, m, i * .08, .5); zup(o, m - 12, i * .08, .3); }); }],
    fund3: [1, 2.4, o => { [69, 73, 76, 81, 85].forEach((m, i) => { glock(o, m, i * .075, .45, 1.2); zup(o, m - 12, i * .075, .4, 1.6); }); rausch(o, { d: .8, f: 2500, f2: 6500, q: 1.2, v: .08, glocke: .8 }); }],
    fund4: [1, 4, o => { wumm(o, 82, 41, 1, 1.4); rausch(o, { d: 1, f: 500, f2: 6000, q: .8, v: .25, glocke: 1.5 });[52, 59, 64, 68, 71].forEach((m, i) => zup(o, m, .02 + i * .02, .5, 2.6));[76, 80, 83, 88, 92, 95].forEach((m, i) => glock(o, m, .3 + i * .09, .42, 1.5));[52, 59, 64, 68, 76].forEach((m, i) => zup(o, m, .95 + i * .015, .5, 2.8)); }],
    // ---- Oberfläche
    blatt: [4, .3, (o, v) => { rausch(o, { d: .09, f: 1900 + v * 150, f2: 2900, q: .7, v: .7, a: .02, korn: .4 }); rausch(o, { t: .06, d: .1, f: 2700, f2: 1500, q: .7, v: .5, a: .01, korn: .4 }); koerper(o, [[330, .1, .04]], 1, .1); }],
    nein: [1, .5, o => { [[196, 0], [147, .11]].forEach(([f, t]) => { koerper(o, [[f, 1, .22], [f * 3.9, .2, .05]], 1, t); rausch(o, { t, d: .012, f: 900, q: .8, v: .15 }); }); }],
    knips: [1, .5, o => { koerper(o, [[2100, .5, .012], [3400, .4, .01]]); rausch(o, { d: .02, f: 3600, q: .7, v: .8 }); rausch(o, { t: .05, d: .1, f: 1700, q: 2, v: .16, k: 2, korn: .2 }); koerper(o, [[1500, .5, .015], [2600, .4, .01], [420, .4, .03]], 1, .16); rausch(o, { t: .16, d: .025, f: 2500, q: .7, v: .7 }); }],
    redeT: [6, .3, (o, v) => { const F = [[640, 1080], [400, 1750], [320, 900], [500, 1450], [580, 900], [360, 2000]][v]; stimme(o, { d: .15, f: 110, f2: W(104, 124), F, F2: F.map(f => f * W(.9, 1.1)), v: 1, k: 3.2, a: .012, q: 5, hauch: .06 }); tief(o, 2400); }],
    redeH: [6, .2, (o, v) => { const F = [[760, 1250], [480, 2100], [380, 1000], [560, 1700], [680, 1080], [420, 2300]][v]; stimme(o, { d: .1, f: 300, f2: W(285, 345), F, F2: F.map(f => f * W(.9, 1.1)), v: 1, k: 3.2, a: .01, q: 5, hauch: .06 }); tief(o, 3000); }],
    // ---- Luft
    sprung: [3, .3, o => { rausch(o, { d: .16, f: 500, f2: 1300, q: .9, v: .6, glocke: .8 }); ton(o, { d: .13, f: 210, f2: 340, h: .05, v: .5 }); }],
    segel: [2, .7, o => { wumm(o, 130, 70, .14, .8); rausch(o, { d: .4, f: 900, f2: 380, q: .6, v: 1, a: .015, korn: .3 }); }],
    // ---- Tiere und Natur
    vogel: [7, 1.7, (o, v) => { const L = [[[0, 3300, 3600, .08], [.13, 2700, 2600, .1], [.27, 3300, 3600, .08], [.4, 2700, 2600, .1], [.54, 3300, 3600, .08], [.67, 2700, 2600, .1]], [[0, 2100, 2300, .16], [.2, 2500, 2350, .14], [.36, 2000, 2700, .1], [.52, 2900, 2200, .22]], [[0, 3700, 3100, .06], [.09, 3700, 3100, .06], [.18, 3700, 3100, .06], [.27, 3900, 2800, .2]], [[0, 2400, 3300, .1], [.15, 2400, 3300, .1], [.36, 3000, 2100, .18]], [[0, 2950, 2900, .05], [.1, 3200, 3150, .05], [.2, 2600, 2550, .05], [.3, 3400, 3300, .05], [.4, 2800, 2750, .05], [.5, 3050, 3600, .14]], [[0, 1750, 1850, .24], [.32, 2080, 2000, .2], [.58, 1560, 1600, .3]], [[0, 2600, 3000, .05], [.07, 3000, 2600, .05], [.14, 2600, 3000, .05], [.21, 3000, 2600, .05], [.28, 2600, 3000, .05], [.35, 3000, 2300, .16]]][v]; for (const [t, f, f2, d] of L) { ton(o, { t, d: d * 1.25, f, f2, h: d * .5, v: W(.7, 1), a: .012, L: [1, .06], k: 2.4 }); } }],
    grille: [3, .5, (o, v) => { const f = [3900, 4150, 3700][v]; for (let i = 0; i < 4; i++) ton(o, { t: i * .055, d: .04, f, v: i ? .8 : .5, a: .01, k: 2, L: [1] }); }],
    moewe: [3, 1.8, (o, v) => { for (let i = 0; i < 3; i++) stimme(o, { t: i * W(.34, .42), d: .34 - i * .04, f: 780 + v * 50, f2: 1130 + v * 40, f3: 820, F: [1500, 2700], F2: [1300, 2400], q: 3, v: 1 - i * .22, k: 1, a: .05, hauch: .1 }); tief(o, 3200); }],
    unke: [3, .5, (o, v) => { const f = [262, 294, 233][v]; ton(o, { d: .34, f: f * .94, f2: f, h: .03, v: 1, a: .04, k: 3.4, L: [1, .1] }); }],
    eule: [2, 2.2, (o, v) => { const f = v ? 330 : 349; for (const [t, d, s] of [[0, .45, .8], [.75, .16, .5], [.95, .8, 1]]) { ton(o, { t, d, f: f * .97, f2: f, h: .05, v: s, a: .07, k: 2, L: [1, .12, .05], vib: d > .5 ? .012 : 0, vf: 6 }); rausch(o, { t, d, f: f * 2, q: 2, v: .02, a: .07, k: 2 }); } }],
    tropf: [4, .6, (o, v) => { const f = [880, 1047, 1175, 784][v]; ton(o, { d: .11, f, f2: f * 1.75, h: .03, v: 1, a: .002, k: 5 }); ton(o, { t: .16, d: .09, f: f * 1.12, f2: f * 1.9, h: .03, v: .3, a: .002 }); }],
    donner: [2, 5, o => { rausch(o, { d: 4.5, f: 260, f2: 70, q: .6, typ: 'l', v: 2, a: .1, k: 4, korn: .02 }); wumm(o, 60, 30, 2, 1, .1); }],
    // ---- Monster: ein Laut je Art, tiefer und höher gespielt für Zorn, Schmerz und Tod
    m_moor: [3, .6, o => { stimme(o, { d: .42, f: W(95, 115), f2: 135, f3: 85, F: [420, 850], F2: [300, 700], q: 5, v: 1, rau: .7, k: 1.4 }); blasen(o, 5, .02, .3, .25, 220, 500); }],
    m_blubb: [3, .5, o => { rausch(o, { d: .22, f: 300, f2: 900, f3: 380, q: 4, v: .8, glocke: .8 }); blasen(o, 6, 0, .24, .8, 190, 520); }],
    m_knochen: [3, .7, o => { let t = 0; for (let i = 0; i < 8; i++) { const f = W(850, 1700); koerper(o, [[f, .8, .035], [f * 1.62, .5, .025], [f * .52, .4, .045]], W(.4, 1), t); t += W(.03, .085); } }],
    m_geist: [3, 1.3, (o, v) => { const f = [392, 349, 440][v]; ton(o, { d: 1.1, f: f * .8, f2: f * 1.12, h: .25, v: .8, a: .2, k: 2, L: [1, .2, .06], vib: .03, vf: 6 }); ton(o, { d: 1.1, f: f * 1.21, f2: f * 1.66, h: .25, v: .22, a: .3, k: 2, vib: .035, vf: 5 }); rausch(o, { d: 1.1, f: f * 2, f2: f * 3.4, q: 3, v: .3, glocke: .8 }); }],
    m_wolf: [3, .8, (o, v) => { stimme(o, { d: .6, f: W(78, 92), f2: 120, f3: 80, F: [480, 1150], F2: [620, 1350], q: 3.5, v: 1, rau: 1.6, hauch: .5, k: 1 }); if (v) stimme(o, { t: .42, d: .16, f: 260, f2: 190, F: [750, 1300], q: 3, v: .9, rau: .6 }); satt(o, 1.4); tief(o, 3400); }],
    m_brumm: [3, 1, o => { stimme(o, { d: .85, f: W(56, 66), f2: 82, f3: 50, F: [320, 640], F2: [260, 540], q: 3.5, v: 1.2, rau: 1.2, hauch: .25, k: 1.2, a: .06 }); wumm(o, 70, 45, .5, .5); satt(o, 1.5); }],
    m_frosch: [3, .5, o => { for (let i = 0; i < 9; i++) { const t = i * .026; koerper(o, [[W(290, 320), .8, .03], [W(700, 780), .6, .022], [W(1250, 1400), .25, .014]], .4 + i * .07, t); } }],
    m_krabbel: [3, .5, o => { for (let i = 0, t = 0; i < 9; i++) { const f = W(1500, 2600); koerper(o, [[f, .6, .014], [f * 1.5, .4, .01]], W(.5, 1), t); t += W(.018, .042); } rausch(o, { d: .3, f: 2600, f2: 3600, q: 1.6, v: .22, a: .04 }); }],
    m_kreisch: [3, .8, (o, v) => { stimme(o, { d: .5, f: 420 + v * 40, f2: 640, f3: 380, F: [1250, 2300], F2: [1050, 1900], q: 2.5, v: 1, rau: 1.1, hauch: .3, k: 1.2, a: .025 }); tief(o, 3600); }],
    m_kicher: [3, .9, (o, v) => { for (let i = 0; i < 5; i++) stimme(o, { t: i * .115, d: .1, f: (430 - i * 26) * (1 + v * .06), f2: 350 - i * 20, F: [800, 1500], F2: [650, 1300], q: 4, v: 1 - i * .1, k: 2.6, a: .012, hauch: .12 }); tief(o, 3600); }],
    m_quiek: [3, .5, (o, v) => { stimme(o, { d: .22, f: 480 + v * 50, f2: 760, f3: 560, F: [900, 1700], q: 3, v: 1, k: 2, a: .015 }); tief(o, 3400); }],
    m_roll: [2, .8, o => { for (let i = 0, t = 0; i < 9; i++) { koerper(o, [[W(170, 230), .8, .06], [W(400, 520), .5, .04], [W(900, 1100), .2, .02]], W(.5, 1), t); t += W(.05, .08); } rausch(o, { d: .6, f: 260, f2: 420, q: .7, v: .5, glocke: 1 }); }],
    m_maeh: [3, .9, (o, v) => { stimme(o, { d: .62, f: 300 + v * 28, f2: 330 + v * 20, f3: 270, F: [780, 1650], F2: [640, 1500], q: 4, v: 1, k: .8, a: .05, vib: .035, vf: 11 }); tief(o, 2800); }],
    m_huhn: [3, .7, (o, v) => { for (let i = 0; i < 3 + v % 2; i++) stimme(o, { t: i * .16, d: i === 2 ? .2 : .08, f: 430, f2: i === 2 ? 620 : 390, F: [950, 1800], q: 4, v: i === 2 ? 1 : .7, k: 2.5, a: .012, rau: .4 }); tief(o, 3000); }],
    // ---- Wächter
    boss: [2, 3, o => { stimme(o, { d: 2, f: 62, f2: 96, f3: 48, F: [380, 780], F2: [280, 600], q: 3, v: 1.3, rau: 1.4, hauch: .7, k: .8, a: .12 }); wumm(o, 75, 32, 1.4, 1.5); rausch(o, { d: 1.6, f: 700, f2: 180, q: .6, typ: 'l', v: .8, a: .1 }); satt(o, 1.8); }],
    boss0: [2, 3, o => { rausch(o, { d: 2, f: 260, f2: 130, q: 1.2, v: 2, a: .15, k: 2, korn: .12 }); koerner(o, { d: 1.7, n: 90, f: 200, f2: 1100, l: .012, v: .5, form: 1 }); stimme(o, { t: .1, d: 1.8, f: 44, f2: 62, f3: 38, F: [260, 520], q: 3, v: 1.3, rau: 1, k: .9, a: .2 }); wumm(o, 66, 30, 1.4, 1.6); satt(o, 1.8); }],
    boss1: [2, 2.6, o => { stimme(o, { d: 1.4, f: 210, f2: 340, f3: 170, F: [900, 1900], F2: [700, 1500], q: 2.2, v: 1, rau: 1.5, hauch: .8, k: 1, a: .06 }); for (let t = .1, i = 0; t < 1.5; i++) { const f = W(1000, 1900); koerper(o, [[f, .5, .018], [f * 1.6, .3, .012]], .7, t); t += W(.03, .06); } stimme(o, { d: 1.4, f: 70, f2: 105, f3: 60, F: [420, 900], q: 3, v: .8, rau: 1, k: 1, a: .06 }); satt(o, 1.5); tief(o, 4000); }],
    boss2: [2, 3.6, o => { stimme(o, { d: 2.4, f: 196, f2: 311, f3: 175, F: [520, 1000], F2: [380, 800], q: 5, v: 1, vib: .02, vf: 5, hauch: .4, k: .8, a: .3 }); stimme(o, { d: 2.4, f: 98, f2: 155, f3: 87, F: [420, 900], q: 4, v: .8, rau: .5, k: .8, a: .3 }); koerner(o, { t: .1, d: 1.2, n: 50, f: 1500, f2: 4200, l: .01, v: .22 }); wumm(o, 80, 34, 1, 1); }],
    boss3: [2, 2.8, o => { for (let i = 0; i < 8; i++) { const t = i * .17 + (i > 4 ? .1 : 0); stimme(o, { t, d: .16, f: 330 - i * 14, f2: 240 - i * 10, F: [780, 1400], F2: [600, 1150], q: 4, v: 1 - i * .06, rau: .8, hauch: .3, k: 2, a: .014 }); stimme(o, { t: t + .01, d: .16, f: 165 - i * 7, f2: 118 - i * 5, F: [500, 1000], q: 4, v: .6, rau: 1, k: 2, a: .014 }); } tief(o, 3600); }],
    boss4: [2, 3.6, o => { stimme(o, { d: 2.6, f: 70, f2: 128, f3: 46, F: [520, 1150], F2: [330, 700], q: 2.4, v: 1.4, rau: 1.8, hauch: 1.1, k: .7, a: .1 }); stimme(o, { d: 2.2, f: 141, f2: 250, f3: 95, F: [700, 1400], q: 2.4, v: .5, rau: 1.6, hauch: .6, k: .9, a: .1 }); rausch(o, { t: .15, d: 2.2, f: 900, f2: 300, q: .5, v: .9, typ: 'l', a: .2, k: 2 }); wumm(o, 70, 30, 1.6, 1.6); satt(o, 2); tief(o, 4200); }],
    kriegshorn: [1, 3.6, o => { for (const [t, d, f, v] of [[0, .5, 110, .7], [.55, 2.3, 164.8, 1]]) for (const c of [.996, 1.004]) ton(o, { t, d, f: f * c * .96, f2: f * c, h: .04, v, a: .09, k: 1.6, L: [1, .8, .6, .42, .28, .18, .1, .06] }); wumm(o, 90, 45, .8, 1, .55); tief(o, 1800); }],
    unheil: [1, 5, o => { dazu(o, INST.gong().k[0], .5, 1); rausch(o, { d: .7, f: 200, f2: 2400, q: 1, v: .5, glocke: 2.2 });[62, 68, 74].forEach((m, i) => ton(o, { t: .5, d: 3.4, f: hz(m), v: .12, a: .8, k: 2, vib: .006, vf: 4 + i })); }]
  };

  // ===============================================================
  // Naturschleifen (zwei Kanäle, nahtlos)
  // ===============================================================
  function schleife(T, X, f) { const n = T * SR | 0, x = X * SR | 0, K = [0, 1].map(c => { const o = new Float32Array(n + x); f(o, c); for (let i = 0; i < x; i++) { const u = i / x; o[i] = o[i] * Math.sqrt(u) + o[n + i] * Math.sqrt(1 - u); } return o.slice(0, n); }); let e = 0; for (const o of K) for (const q of o) e += q * q; const g = .13 / Math.sqrt(e / n / 2); for (const o of K) for (let i = 0; i < n; i++) o[i] = Math.max(-.95, Math.min(.95, o[i] * g)); return { k: K, a: 0, b: n / SR }; }
  const braun = (o, v = 1, a = .985) => { let y = 0; for (let i = 0; i < o.length; i++) { y = y * a + (R() * 2 - 1) * (1 - a) * 6; o[i] += y * v; } };
  const NATUR = {
    meer: () => schleife(12, 1.5, (o, c) => { const z = new Float32Array(o.length), T = o.length / SR; for (const [t, d] of [[-.6 + c * .25, 5], [3.6 + c * .3, 5.4], [7.8 - c * .3, 5.2]]) { const q = N(d + .1); rausch(q, { d, f: 380, f2: 1500, f3: 420, q: .5, v: 1, typ: 'l', glocke: .75 }); const s = N(d + .1); rausch(s, { t: d * .34, d: d * .6, f: 2600, f2: 3800, q: .5, v: .16, a: .5, k: 4 }); for (let i = 0; i < q.length; i++) { const j = i + (t * SR | 0); if (j >= 0 && j < z.length) z[j] += q[i] + s[i]; } } for (let i = 0; i < o.length; i++) o[i] = z[i]; braun(o, .1); void T; }),
    wind: () => schleife(10, 1.5, (o, c) => { let l = 0, b = 0, m = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; if (i % 64 === 0) m = 330 + 150 * Math.sin(t * P2 / 10 * 2 + c) + 90 * Math.sin(t * P2 / 10 * 5 + c * 2); const w = Math.PI * m / SR, x = R() * 2 - 1; l += 2 * w * b; const h = x - l - b * .9; b += 2 * w * h; o[i] = b * (.75 + .25 * Math.sin(t * P2 / 10 * 3 + c * 1.7)) + l * .25; } }),
    grollen: () => schleife(8, 1, o => { braun(o, 1, .996); tief(o, 130, 2); }),
    regen: () => schleife(5, .5, o => { rausch(o, { d: o.length / SR, f: 2300, q: .35, v: .35, k: 0, a: .001 }); for (let i = 0; i < 420; i++) { const f = W(1200, 4600); teil(o, f, W(.03, .16), W(.004, .018), R() * o.length / SR, R() * 6); } blasen(o, 60, 0, 5, .07, 600, 1700); }),
    feuer: () => schleife(6, .5, o => { braun(o, .5, .97); tief(o, 420); for (let i = 0; i < 110; i++) { const t = R() * 6.3, s = W(.1, 1) ** 3; koerper(o, [[W(700, 1600), s, .006], [W(1800, 4200), s * .8, .004]], .9, t); } }),
    segelwind: () => schleife(4, .6, o => { rausch(o, { d: o.length / SR, f: 620, q: .6, v: 1, k: 0, a: .001 }); })
  };

  function bau(name, v = 0) {
    let q; saat(name.length * 7919 + name.charCodeAt(0) * 31 + name.charCodeAt(name.length - 1) * 131 + v * 101 + 5);
    if (INST[name]) q = INST[name](v); else if (NATUR[name]) q = NATUR[name](); else { const [, d, f] = G[name], o = N(d); f(o, v); q = { k: [fertig(o)] }; }
    return { sr: SR, k: q.k, a: q.a, b: q.b };
  }
  return { bau, SR, laut, INST: Object.keys(INST), NATUR: Object.keys(NATUR), arten: n => G[n] ? G[n][0] : 0, G: Object.keys(G) };
})();
if (typeof document === 'undefined' && typeof postMessage === 'function' && typeof importScripts === 'function') onmessage = e => { const [name, v] = e.data; let q; try { q = Synth.bau(name, v); } catch (x) { q = { fehler: String(x) }; } postMessage({ name, v, q }, q.k ? [...new Set(q.k.map(o => o.buffer))] : []); };
if (typeof module !== 'undefined') module.exports = Synth;

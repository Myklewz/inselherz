'use strict';
// ===============================================================
// Angeln: jede Art kämpft anders, Köder und Tiefe bestimmen, wer kommt. Der Schatten verrät die Größe.
// Rekorde zählen je Person.
// ===============================================================
// Art: [Verhalten beim Drill, Köder, Wasser: f flach, t tief, '' egal]
const FART = {
  sardine: ['zappel', 'korn', ''], barsch: ['ruhig', 'korn', 'f'], kirschkarpfen: ['kreis', 'suess', 'f'], mondforelle: ['springer', 'licht', ''], herzfisch: ['stur', 'suess', 't'],
  sandaal: ['versteck', 'raub', 'f'], sonnenrochen: ['kreis', 'raub', 't'], oasenwels: ['taucher', 'raub', 't'], skarabfisch: ['stur', 'licht', 'f'], goldhai: ['springer', 'raub', 't'],
  eislachs: ['springer', 'raub', ''], frostkrabbe: ['stur', 'raub', 'f'], polarlicht: ['kreis', 'licht', 't'], narwalchen: ['taucher', 'korn', 't'], eiskaiser: ['stur', 'licht', 't'],
  schlammbeisser: ['ruhig', 'korn', 'f'], glubschling: ['versteck', 'suess', 'f'], irrlichtaal: ['zappel', 'licht', ''], moorhecht: ['stur', 'raub', 't'], nebelkoenig: ['versteck', 'licht', 't'],
  lavagrundel: ['zappel', 'scharf', 'f'], glutbarsch: ['ruhig', 'scharf', ''], aschenrochen: ['taucher', 'scharf', 't'], phoenixfisch: ['springer', 'scharf', 't']
}, KOEDER = { weizen: 'korn', brot: 'korn', mais: 'korn', beere: 'suess', erdbeere: 'suess', herzbeere: 'suess', fleisch: 'raub', glibber: 'raub', sporen: 'licht', k_mond: 'licht', sternkarotte: 'licht', chili: 'scharf', feuermais: 'scharf' };
const koeder = () => { const k = me.eigen.koeder; return KOEDER[k] && me.inv[k] > 0 ? k : null; };
const wasserT = (x, z) => SEA - H0(x, z);
function fischWahl(x, z) { // wer hier und jetzt beißt
  const nacht = isNight(G.abs % 1), t = wasserT(x, z), kd = koeder(), insel = typeof dlFischInsel === 'function' ? dlFischInsel() : G.isl, L = Object.entries(FISH).filter(([, f]) => f[1] === insel && (!f[2] || f[2] === (nacht ? 2 : 1))), w = L.map(([k, f]) => { const [, b, o] = FART[k] || ['', '', '']; const r1 = [1, .5, .18, .035][f[3]] * (f[3] ? 1 + Sx.glueck / 80 + lvl('angel') * .15 : 1), m = (kd ? KOEDER[kd] === b ? 3.6 : .5 : 1) * (o === 't' ? t > 2.6 ? 1.7 : .55 : o === 'f' ? t < 1.7 ? 1.7 : .6 : 1); return r1 * (f[3] > 2 && m > 1 ? Math.sqrt(m) : m); });
  let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < L.length - 1) i++; return L[i][0];
}
const beissZeit = () => (schmeckt('z') ? .6 : 1) * (koeder() ? .75 : 1) * (1 - Math.min(.4, werkBonus('angeln')));
// Wie der Fisch zieht: a.nx ist sein Ziel (0 unten, 1 oben). Müde Fische werden langsamer
function fischZug(a, dt, D0) {
  const v = (FART[a.f] || ['ruhig'])[0]; a.zt = (a.zt || 0) + dt; a.nt -= dt; a.warn = Math.max(0, (a.warn || 0) - dt); a.weg = 0; const z = a.zt;
  if (v === 'ruhig') a.nx = .5 + Math.sin(z * .9) * .3 + Math.sin(z * 2.3) * .1; else if (v === 'kreis') a.nx = .5 + Math.sin(z * 1.2) * .42;
  else if (v === 'zappel') { if (a.nt <= 0) { a.nt = .16 + Math.random() * .22; a.nx = clamp(a.y + (Math.random() - .5) * 1.1, .04, .96); } }
  else if (v === 'springer') { if (a.nt <= 0) { a.ph = ((a.ph || 0) + 1) % 3; if (a.ph === 1) { a.nt = .42; a.warn = .42; } else if (a.ph === 2) { a.nt = .5; a.nx = .88; } else { a.nt = 1.7 + Math.random() * 1.2; a.nx = .15 + Math.random() * .25; } } }
  else if (v === 'taucher') { if (a.nt <= 0) { a.ph = ((a.ph || 0) + 1) % 3; if (a.ph === 1) { a.nt = .4; a.warn = .4; } else if (a.ph === 2) { a.nt = .75; a.nx = .02; } else { a.nt = 1.5 + Math.random(); a.nx = .7 + Math.random() * .25; } } }
  else if (v === 'stur') { if (a.nt <= 0) { a.ph = ((a.ph || 0) + 1) % 2; if (a.ph) { a.nt = .38; a.warn = .38; } else { a.nt = .9 + Math.random() * 1.1; a.nx = a.y > .5 ? .06 + Math.random() * .2 : .74 + Math.random() * .2; } } }
  else { a.nx = .5 + Math.sin(z * 1.1) * .38; a.weg = clamp(Math.sin(z * 2.1) * 2.2 - .5, 0, 1); }
  a.mued = Math.min(1, (a.mued || 0) + (a.drin ? dt * .11 : 0)); a.ges = (a.ges || 0) + dt; if (a.drin) a.gutT = (a.gutT || 0) + dt; return { springer: 1.05, taucher: 1.15, stur: 1.55, zappel: 1.7 }[v] * (1 - a.mued * .35) || 1 - a.mued * .35;
}
function fischBild(a) { const e = $('df'); e.style.opacity = 1 - (a.weg || 0) * .93; e.style.rotate = a.warn > 0 ? Math.sin(G.t * 60) * 16 + 'deg' : ''; }
const fischCm = (a, F) => Math.round((14 + F[4] * .25 + (Math.random() * .8 + .35 * (a.gutT || 0) / Math.max(.1, a.ges || 1)) * 20 * F[5]) * 10) / 10; // sauber gedrillt gibt es die Großen
function fischRekord(f, cm) { const n = (me.name || 'Ihr').replace(/[.]/g, '_'), R1 = (Gl.frek && Gl.frek[f]) || {}, alt = Math.max(0, ...Object.values(R1)), mein = R1[n] || 0; if (cm > mein) gl(`frek.${f}.${n}`, cm, 2); return alt > 0 && cm > alt; }
const fischText = f => { const R1 = Object.entries((Gl.frek && Gl.frek[f]) || {}).sort((a, b) => b[1] - a[1]).slice(0, 3); return R1.length ? R1.map(([n, c]) => `${n} ${dez(c)} cm`).join(', ') : me.fisch[f] ? dez(me.fisch[f]) + ' cm' : ''; };
// Der Schatten kommt kurz vor dem Biss heran
const fSchatten = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[.62, 0], [.3, .2], [-.15, .17], [-.42, .03], [-.66, .2], [-.6, 0], [-.66, -.2], [-.42, -.03], [-.15, -.17], [.3, -.2]].map(q => new THREE.Vector2(...q)))).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#0d2b3f', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); fSchatten.visible = false; fSchatten.renderOrder = 4; scene.add(fSchatten);
function stepSchatten(a) { const an = !!a && a.f && (a.p === 'warten' && a.t < 2.4 || a.p === 'biss' || a.p === 'drill'); fSchatten.visible = an; if (!an) return; const F = FISH[a.f], w = a.w0 ?? (a.w0 = Math.random() * TAU), n = a.p === 'warten' ? a.t / 2.4 : 0, u = w + n * 2.2 + (a.p === 'drill' ? Math.sin(G.t * 2.2) * 1.2 : 0), d = a.p === 'drill' ? .9 + a.y : .5 + n * 4; fSchatten.position.set(a.x + Math.cos(u) * d, SEA + .07, a.z + Math.sin(u) * d); fSchatten.rotation.y = -u + PI + Math.sin(G.t * 9) * .16; fSchatten.scale.setScalar(.7 + F[3] * .38 + F[5] * .16); fSchatten.material.opacity = .5 * (1 - n * .8); }

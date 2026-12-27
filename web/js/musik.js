'use strict';
// ===============================================================
// Die Musik: Partituren und ihr Spieler
// Das Herz-Motiv: zwei gleiche Töne (ein Herzschlag), Sprung um eine Sexte
// nach oben, dann in Schritten hinunter. Es steckt in jedem Stück.
// ===============================================================
// Schreibweise: mel = 'c5:2 d5 -' (Ton, Oktave, Schläge; - ist Pause), | trennt Takte.
// akk = ein Akkord je Takt, 'Dm,G' teilt den Takt, 'C/E' setzt den Basston.
// Form = Reihenfolge der Teile. Fassungen wechseln bei jedem Durchgang die Besetzung:
//   mel/mel2/gegen: [Instrument, Stärke, Halbtöne], zupf: [Instrument, Stärke, Muster],
//   flaeche: [Instrument, Stärke], bass: [Instrument, Stärke, Muster], akkord: [Instrument, Stärke, Muster], schlag: { Trommel: [Stärke, Muster] }
const HERZ_A = { akk: 'C Am F G Em F Dm,G C', mel: 'g4:.5 g4:1.5 e5 d5 | c5:2 a4 b4 | c5:.5 c5:1.5 a5 g5 | f5 e5 d5:2 | g4:.5 g4:1.5 e5 d5 | c5:2 a4 c5 | f5 e5:.5 d5:.5 b4 d5 | c5:3 -' };
const HERZ_B = { akk: 'Am Em F C Dm G Am,D Gsus4,G', mel: 'e5:1.5 d5:.5 e5 a5 | g5:2 e5 d5 | c5:1.5 d5:.5 e5 f5 | g5:2 e5 c5 | d5:1.5 e5:.5 f5 a5 | g5:2 f5:.5 e5:.5 d5 | c5:1.5 b4:.5 a4 f#4 | g4:3 -' };
const HERZ_M = { akk: 'Am F Dm E Am F Dm,E Am', mel: 'e4:.5 e4:1.5 c5 b4 | a4:2 f4 g4 | a4:.5 a4:1.5 f5 e5 | e5 d5 b4:2 | e4:.5 e4:1.5 c5 b4 | a4:2 c5:2 | f5 d5 b4 g#4 | a4:3 -' };
const STUECK = {
  // ---- Titelbild: das Weltenherz
  titel: { bpm: 74, ton: 2, pause: 9, form: 'I A A B A O', teile: { I: { akk: 'C Fmaj7/C', mel: '' }, A: HERZ_A, B: HERZ_B, O: { akk: 'Fmaj7/C C', mel: '- - e5:.5 d5:1.5 | c5:3 -' } }, fass: [
    { mel: { A: ['glocke', .5, 12], B: ['floete', .5], O: ['glocke', .4, 12], A2: ['floete', .52], A3: ['floete', .55] }, mel2: { A3: ['glocke', .22, 12] }, gegen: { A2: ['chor', .16], B: ['chor', .16], A3: ['chor', .2] }, zupf: ['harfe', .4, '0 2 3 4 5 4 3 2'], flaeche: ['flaeche', .3], bass: { A2: ['bass', .3, '0...1...'], B: ['bass', .3, '0...1...'], A3: ['bass', .34, '0...1...'] } },
    { mel: ['klavier', .5, 0], mel2: { B: ['floete', .3, 0], A3: ['floete', .34, 0] }, zupf: { I: ['harfe', .36, '0 2 3 4 5 4 3 2'], A2: ['harfe', .34, '0 2 3 4 5 4 3 2'], B: ['harfe', .36, '0 2 3 4 5 4 3 2'], A3: ['harfe', .38, '0 2 3 4 5 4 3 2'], O: ['harfe', .3, '0 2 3 4 5 4 3 2'] }, flaeche: ['flaeche', .32], bass: { A: ['klavier', .3, '0...1...'], A2: ['bass', .3, '0...1...'], B: ['bass', .3, '0...1...'], A3: ['bass', .32, '0...1...'] } }] },
  // ---- Kirschinsel: hell und warm (G-Dur)
  kirsche: { bpm: 100, pause: 34, form: 'I A A B A C B A O', teile: { I: { akk: 'G C/G', mel: '' },
    A: { akk: 'G Em C D G/B Em C,D G', mel: 'd5:.5 d5 b5 a5:.5 g5 | e5:1.5 d5:.5 e5 g5 | e5:.5 e5 c6 b5:.5 a5 | a5:2 f#5 d5 | d5:.5 d5 b5 a5:.5 g5 | e5:1.5 d5:.5 e5 b5 | a5 g5 f#5 a5 | g5:3 -' },
    B: { akk: 'C G/B Am Em C D Am,D G', mel: 'e5 g5 c6:1.5 b5:.5 | b5:1.5 a5:.5 g5 d5 | c5 e5 a5:1.5 g5:.5 | g5:1.5 f#5:.5 e5:2 | e5 g5 c6:1.5 d6:.5 | d6 c6:.5 b5:.5 a5:2 | c6 b5:.5 a5:.5 f#5 a5 | g5:3 -' },
    C: { akk: 'Em C G D Em C Am D', mel: 'g5:2 b5:2 | e5:3 - | d5:2 b5:2 | a5:3 - | g5:2 b5:2 | c6:2 g5:2 | e5:2 c5:2 | d5:3 -' }, O: { akk: 'C G', mel: 'e5:.5 e5 c6 b5:.5 a5 | g5:3 -' } }, fass: [
    { mel: { A: ['harfe', .7], A2: ['floete', .5], B: ['floete', .5], A3: ['floete', .5], C: ['glocke', .36, 12], B2: ['harfe', .66], A4: ['floete', .5], O: ['harfe', .6] }, mel2: { A3: ['harfe', .3], A4: ['glocke', .14, 12] }, gegen: { B: ['zieh', .1], B2: ['floete', .2], A4: ['zieh', .12] }, zupf: ['harfe', .36, '0 2 4 3 5 3 4 2'], flaeche: { I: ['flaeche', .16], C: ['flaeche', .26], B: ['flaeche', .18], B2: ['flaeche', .2], A4: ['flaeche', .18] }, bass: { A: 0, I: 0, '*': ['bass', .36, '0..0..1.'] }, schlag: { A2: { rassel: [.12, '0101'] }, B: { rassel: [.14, '01010101'], rahmen: [.18, '0..2..2.'] }, A3: { rassel: [.12, '0101'] }, B2: { rassel: [.13, '01010101'] }, A4: { rassel: [.13, '01010101'], rahmen: [.18, '0..2..2.'] } } },
    { mel: { A: ['marimba', .6], '*': ['marimba', .56], B: ['floete', .46], C: ['fluestern', .4], B2: ['floete', .46] }, mel2: { A2: ['glocke', .15, 12], A4: ['floete', .24] }, gegen: { A3: ['fluestern', .2], A4: ['zieh', .1] }, zupf: { I: ['harfe', .4, '0 3 2 4 3 5 4 3'], '*': ['harfe', .34, '0 3 2 4 3 5 4 3'] }, flaeche: { '*': ['flaeche', .17], A: 0 }, bass: { I: 0, '*': ['bass', .34, '0...1.0.'] }, schlag: { B: { besen: [.1, '..0...0.'] }, A3: { besen: [.1, '..0...0.'] }, B2: { besen: [.1, '..0...0.'], rassel: [.1, '0101'] }, A4: { besen: [.1, '..0...0.'], rassel: [.1, '0101'] } } }] },
  // ---- Kirschinsel, zweites Lied: ein Walzer (D-Dur)
  wiese: { bpm: 96, takt: 3, pause: 36, form: 'I A B A B A O', teile: { I: { akk: 'D G/D', mel: '' },
    A: { akk: 'D Bm G A D Bm Em A D Bm G Em D/F# G A D', mel: 'a4 d5 f#5 | f#5:1.5 e5:.5 d5 | b4 d5 g5 | e5:3 | a4 d5 f#5 | b5:1.5 a5:.5 f#5 | g5 f#5 e5 | e5:1.5 c#5:.5 a4 | a4 d5 f#5 | f#5:1.5 e5:.5 d5 | b4 d5 g5 | g5:1.5 f#5:.5 e5 | f#5:2 d5 | b5 a5 g5 | e5:2 c#5 | d5:3' },
    B: { akk: 'G D/F# Em Bm G D/F# Em A', mel: 'b4:.5 b4:.5 g5 f#5 | a5:2 f#5 | g5:2 e5 | f#5:3 | b4:.5 b4:.5 g5 b5 | a5:2 f#5 | g5 e5 b4 | c#5:3' }, O: { akk: 'G D', mel: 'b4:.5 b4:.5 g5 e5 | d5:3' } }, fass: [
    { mel: { A: ['klavier', .5], B: ['floete', .46], A2: ['floete', .46], B2: ['klavier', .46], A3: ['zieh', .3], O: ['klavier', .44] }, mel2: { A3: ['klavier', .3] }, gegen: { B2: ['fluestern', .2], A3: ['fluestern', .2] }, zupf: ['harfe', .36, '0 2 3 4 3 2'], flaeche: { B: ['flaeche', .18], A2: ['flaeche', .16], B2: ['flaeche', .18], A3: ['flaeche', .16] }, bass: { I: 0, A: 0, '*': ['bass', .34, '0..'] }, schlag: { A3: { besen: [.09, '.00'] }, A2: { besen: [.08, '.00'] } } },
    { mel: { A: ['harfe', .66], B: ['glocke', .3, 12], A2: ['fluestern', .46], B2: ['fluestern', .46], A3: ['harfe', .62], O: ['glocke', .3, 12] }, mel2: { A3: ['glocke', .14, 12] }, zupf: ['harfe', .34, '0 3 4 5 4 3'], flaeche: ['flaeche', .17], bass: { A2: ['bass', .32, '0..'], B2: ['bass', .32, '0..'], A3: ['bass', .32, '0..'] } }] },
  // ---- Düne: Laute und Rahmentrommel (D phrygisch-dur)
  duene: { bpm: 92, pause: 34, form: 'I A A B A C B A O', teile: { I: { akk: 'D D', mel: '' },
    A: { akk: 'D D Gm D Eb D Cm D', mel: 'a4:.5 a4 f#5:1.5 eb5:.5 d5:.5 | eb5:.5 f#5:.5 eb5:.5 d5:1.5 - | g5:.5 g5 bb5 a5:.5 g5 | f#5:1.5 g5:.5 a5:2 | bb5 g5:.5 eb5:1.5 g5 | f#5:.5 eb5:.5 d5:2 - | c5 eb5 g5 eb5 | d5:3 -' },
    B: { akk: 'Gm Cm Cm D Gm Eb Cm,D D', mel: 'd5 g5 bb5:1.5 a5:.5 | g5 eb5 c5:2 | eb5 g5 c6:1.5 bb5:.5 | a5:3 - | bb5:.5 a5:.5 g5 d5:2 | g5 bb5 g5 eb5 | c5 eb5 f#5 a5 | d5:3 -' },
    C: { akk: 'D Eb D Cm', mel: 'a4:3 - | bb4:2 g4:2 | a4:3 - | g4:2 eb5:2' }, O: { akk: 'D D', mel: 'a4:.5 a4 f#5:1.5 eb5:.5 d5:.5 | d5:3 -' } }, fass: [
    { mel: { '*': ['laute', .62], B: ['floete', .46], C: ['fluestern', .46], B2: ['floete', .46] }, mel2: { A3: ['laute', .3, -12], A4: ['floete', .28] }, zupf: { B: ['laute', .26, '0 . 3 . 2 . 3 .'], C: ['harfe', .3, '0 2 3 4 5 4 3 2'], B2: ['laute', .26, '0 . 3 . 2 . 3 .'] }, flaeche: { '*': ['flaeche', .16], A: 0 }, bass: ['bass', .36, '0..0..1.'], schlag: { I: { rahmen: [.42, '01.10.1.'] }, C: { rahmen: [.26, '0...0...'] }, '*': { rahmen: [.42, '01.10.1.'], rassel: [.08, '0101010101010101'] }, O: { rahmen: [.34, '01.10.1.'] } } },
    { mel: { '*': ['fluestern', .5], A2: ['laute', .6], B: ['laute', .6], A4: ['laute', .6] }, zupf: ['laute', .24, '0 . 2 3 . 2 3 .'], flaeche: ['flaeche', .18], bass: { '*': ['bass', .34, '0...0.1.'], I: 0 }, schlag: { A: 0, I: 0, C: 0, '*': { rahmen: [.34, '0..10.1.'] }, O: 0 } }] },
  // ---- Frostland: Glockenspiel über weitem Eis (h-Moll)
  frost: { bpm: 74, takt: 3, pause: 38, form: 'I A B A B A O', teile: { I: { akk: 'Bm Gmaj7', mel: '' },
    A: { akk: 'Bm G D A Bm G Em F#m Bm G Em A D G F# Bm', mel: 'f#4:.5 f#4:.5 d5 c#5 | b4:2 d5 | f#5:1.5 e5:.5 d5 | e5:3 | f#4:.5 f#4:.5 d5 c#5 | b4 d5 g5 | g5:1.5 f#5:.5 e5 | f#5:2 c#5 | d5:1.5 c#5:.5 b4 | b4 a4 g4 | g4 b4 e5 | e5:2 c#5 | d5 f#5 a5 | b5:1.5 a5:.5 g5 | f#5:1.5 e5:.5 c#5 | b4:3' },
    B: { akk: 'G D/F# Em Bm G D/F# A A', mel: 'd5 g5 b5 | a5:2 f#5 | g5:2 e5 | f#5:3 | d5 g5 b5 | a5:2 d6 | c#6:1.5 b5:.5 a5 | e5:3' }, O: { akk: 'Gmaj7 Bm', mel: 'f#4:.5 f#4:.5 d5 b4 | b4:3' } }, fass: [
    { mel: { A: ['glocke', .42, 12], B: ['chor', .26], A2: ['fluestern', .44], B2: ['glocke', .36], A3: ['glocke', .4, 12], O: ['glocke', .36, 12] }, mel2: { A3: ['fluestern', .3] }, zupf: { '*': ['harfe', .3, '0 2 3 4 5 4'], A: ['harfe', .26, '0 . 3 . 4 .'] }, flaeche: ['flaeche', .28], bass: { B: ['bass', .26, '0..'], B2: ['bass', .28, '0..'], A3: ['bass', .28, '0..'] } },
    { mel: { A: ['klavier', .46], B: ['glocke', .36], A2: ['glocke', .4, 12], B2: ['chor', .26], A3: ['klavier', .44], O: ['glocke', .34, 12] }, mel2: { A3: ['glocke', .16, 12] }, zupf: { B: ['harfe', .3, '0 3 4 5 4 3'], A2: ['harfe', .26, '0 3 4 5 4 3'], B2: ['harfe', .3, '0 3 4 5 4 3'], O: ['harfe', .28, '0 3 4 5 4 3'], I: ['harfe', .3, '0 3 4 5 4 3'] }, flaeche: ['flaeche', .28], bass: { A: ['klavier', .24, '0..'], A3: ['klavier', .26, '0..'] } }] },
  // ---- Nebelmoor: eine Klage (d-Moll)
  moor: { bpm: 66, pause: 40, form: 'I A B A O', teile: { I: { akk: 'Dm Bbmaj7', mel: '' },
    A: { akk: 'Dm Bb Gm A Dm Bb Gm,A Dm', mel: 'a4:.5 a4:1.5 f5 e5 | d5:3 - | bb4:.5 bb4:1.5 g5 f5 | e5:2 c#5:2 | a4:.5 a4:1.5 f5 e5 | d5:1.5 c5:.5 bb4:2 | g4 bb4 a4 c#5 | d5:3 -' },
    B: { akk: 'F C Bb A Gm Dm Eb A', mel: 'c5:1.5 d5:.5 c5 a4 | g4:3 - | bb4:1.5 c5:.5 d5 f5 | e5:3 - | g5:1.5 f5:.5 d5 bb4 | a4:2 d5:2 | eb5:1.5 d5:.5 bb4 g4 | a4:2 c#5:2' }, O: { akk: 'Gm Dm', mel: 'bb4:.5 bb4:1.5 g5 e5 | d5:3 -' } }, fass: [
    { mel: { '*': ['fluestern', .54], B: ['zieh', .22, 0] }, mel2: { A2: ['marimba', .26] }, zupf: { '*': ['marimba', .26, '0 . . 3 . 2 . .'], B: ['harfe', .28, '0 2 3 4 3 2 3 2'] }, flaeche: ['flaeche', .28], bass: { B: ['bass', .28, '0.......'], A2: ['bass', .28, '0.......'] }, schlag: { A2: { rahmen: [.18, '0.....2.'] } } },
    { mel: { '*': ['harfe', .6], B: ['fluestern', .5] }, mel2: { A2: ['chor', .16] }, flaeche: ['chor', .14], zupf: { B: ['harfe', .26, '0 . 3 . 4 . 3 .'], I: ['harfe', .3, '0 . 3 . 4 . 3 .'] }, bass: ['bass', .26, '0.......'], schlag: { B: { rahmen: [.18, '0.....2.'] } } }] },
  // ---- Drachenschlund: Horn und Pauken (c-Moll)
  glut: { bpm: 92, pause: 34, form: 'I A B A C A O', teile: { I: { akk: 'Cm Cm', mel: '' },
    A: { akk: 'Cm Ab Fm G Cm Ab Fm,G Cm', mel: 'g4:.5 g4 eb5:1.5 d5:.5 c5:.5 | c5:1.5 bb4:.5 ab4:2 | c5:.5 c5 ab5:1.5 g5:.5 f5:.5 | g5:2 d5 b4 | g4:.5 g4 eb5:1.5 d5:.5 c5:.5 | eb5:1.5 c5:.5 ab4:2 | f5 ab5 g5 d5 | c5:3 -' },
    B: { akk: 'Eb Bb Ab G Cm Db G G', mel: 'g5:1.5 f5:.5 eb5 bb4 | d5:1.5 eb5:.5 f5:2 | c5 eb5 ab5:1.5 g5:.5 | g5:3 - | eb5:1.5 d5:.5 c5 g4 | f5:1.5 eb5:.5 db5 ab4 | b4 d5 g5 f5 | d5:3 -' },
    C: { akk: 'Fm Cm Ab G', mel: 'ab4:3 - | g4:3 - | c5:2 eb5:2 | d5:3 -' }, O: { akk: 'Ab Cm', mel: 'c5:1.5 bb4:.5 ab4:2 | g4:3 -' } }, fass: [
    { mel: { '*': ['horn', .36, -12], B: ['floete', .44], C: ['chor', .22] }, mel2: { A2: ['laute', .3], A3: ['horn', .2, 0] }, gegen: { B: ['horn', .16, -12] }, zupf: { '*': ['laute', .22, '0 . 0 3 . 0 2 .'], C: ['harfe', .28, '0 2 3 4 5 4 3 2'] }, flaeche: ['flaeche', .2], bass: { '*': ['bass', .36, '0..00...'], C: ['bass', .28, '0.......'] }, schlag: { '*': { pauke: [.3, '0..0..2.'] }, C: { pauke: [.24, '0.......'] }, A3: { pauke: [.34, '0..0..21'], rassel: [.08, '01010101'] } } },
    { mel: { '*': ['laute', .56], B: ['horn', .34, -12], C: ['fluestern', .44] }, mel2: { A3: ['horn', .24, -12] }, zupf: { B: ['harfe', .26, '0 2 3 4 5 4 3 2'], C: ['harfe', .28, '0 2 3 4 5 4 3 2'] }, flaeche: ['flaeche', .22], bass: ['bass', .34, '0...0.1.'], schlag: { '*': { pauke: [.24, '0.....2.'] }, C: 0 } }] },
  // ---- Die Tiefe: Weite, Echo, Herzschlag von fern (e-Moll)
  tiefe: { bpm: 56, pause: 30, form: 'I A B A O', teile: { I: { akk: 'Em Cmaj7', mel: '' },
    A: { akk: 'Em C Am B Em C F B', mel: 'b4 b4:2 g5 | f#5 e5:2 - | c5:3 - | b4:3 - | b4 b4:2 g5 | e5:3 - | c5 a4:2 - | d#5:3 -' },
    B: { akk: 'Am Em F B', mel: 'e5:2 c5:2 | b4:3 - | a4 c5:2 - | b4:2 d#5:2' }, O: { akk: 'Cmaj7 Em', mel: '- e5:2 - | b4:3 -' } }, fass: [
    { mel: { '*': ['glocke', .4, 0], B: ['chor', .24] }, zupf: { A2: ['harfe', .24, '0 . 3 . 4 . 3 .'], B: ['harfe', .24, '0 . 3 . 4 . 3 .'] }, flaeche: ['flaeche', .32], bass: ['bass', .24, '0.......'], schlag: { A2: { pauke: [.14, '00..............'] }, B: { pauke: [.14, '00..............'] } } },
    { mel: { '*': ['fluestern', .42, -12], B: ['glocke', .34, 12] }, flaeche: ['chor', .16], zupf: { '*': ['marimba', .2, '0 . . 3 . . 4 .'] }, bass: ['bass', .22, '0.......'] }] },
  // ---- Dorf am Abend und das eigene Zuhause: ein Tanz in der Stube (F-Dur)
  dorf: { bpm: 88, takt: 3, pause: 26, form: 'I A B A B A O', teile: { I: { akk: 'F Bb/F', mel: '' },
    A: { akk: 'F Dm Bb C F Dm Gm C Am Dm Bb F/A Gm C F F', mel: 'c5:.5 c5:.5 a5 g5 | f5:2 d5 | d5:.5 d5:.5 bb5 a5 | g5:3 | c5:.5 c5:.5 a5 g5 | f5:1.5 e5:.5 d5 | bb4 d5 g5 | e5:3 | c5 e5 a5 | a5:1.5 g5:.5 f5 | d5 f5 bb5 | a5:2 f5 | g5:1.5 a5:.5 bb5 | g5:1.5 f5:.5 e5 | f5:3 | c5:2 -' },
    B: { akk: 'Dm Am Bb F Gm Dm G C', mel: 'a4 d5 f5 | e5:2 c5 | d5:1.5 c5:.5 bb4 | a4:3 | bb4 d5 g5 | f5:2 a5 | g5:1.5 f5:.5 b4 | c5:3' }, O: { akk: 'Bb F', mel: 'd5:.5 d5:.5 bb5 g5 | f5:3' } }, fass: [
    { mel: { '*': ['zieh', .3], A: ['harfe', .66], B: ['fluestern', .44], O: ['harfe', .6] }, mel2: { A3: ['harfe', .3] }, gegen: { A2: ['fluestern', .18], A3: ['fluestern', .2] }, zupf: 0, akkord: ['harfe', .24, '.00'], flaeche: { B: ['flaeche', .16], B2: ['flaeche', .16] }, bass: ['bass', .38, '0..'], schlag: { A2: { besen: [.08, '.00'] }, A3: { besen: [.09, '.00'], rahmen: [.14, '0..'] } } },
    { mel: { '*': ['klavier', .48], B: ['zieh', .26], A2: ['fluestern', .44], B2: ['klavier', .46] }, zupf: ['harfe', .3, '0 2 3 4 3 2'], flaeche: { A2: ['flaeche', .16], A3: ['flaeche', .16] }, bass: { '*': ['bass', .32, '0..'], I: 0 } }] },
  // ---- Nacht: ein Schlaflied, das Herz-Motiv wie im Traum
  nacht: { bpm: 60, ton: -2, pause: 46, form: 'I A B A O', teile: { I: { akk: 'Fmaj7 C/E', mel: '' },
    A: { akk: 'Fmaj7 C/E Am G Fmaj7 C/E Dm7 C', mel: 'g4:.5 g4:1.5 e5 c5 | c5:3 - | c5:.5 c5:1.5 a5 g5 | d5:3 - | g4:.5 g4:1.5 e5 c5 | c5:2 g4:2 | a4:1.5 c5:.5 f5:2 | e5:3 -' },
    B: { akk: 'Am Em F G Am Em F Gsus4,G', mel: 'e5:3 d5 | b4:3 - | a4 c5 a4:2 | d5:3 - | e5:3 g5 | g5:2 b4:2 | a4 c5 f5:2 | d5:3 -' }, O: { akk: 'Fmaj7 C', mel: 'g4:.5 g4:1.5 e5:2 | c5:3 -' } }, fass: [
    { mel: { '*': ['glocke', .34, 12], B: ['fluestern', .4] }, zupf: ['harfe', .28, '0 2 3 4 5 4 3 2'], flaeche: ['flaeche', .24], bass: { B: ['bass', .2, '0.......'] } },
    { mel: { '*': ['klavier', .42], B: ['klavier', .4] }, flaeche: ['flaeche', .22], zupf: { B: ['harfe', .22, '0 . 3 . 4 . 3 .'], I: ['harfe', .24, '0 . 3 . 4 . 3 .'], O: ['harfe', .22, '0 . 3 . 4 . 3 .'] }, bass: { '*': ['klavier', .22, '0.......'], I: 0 } }] },
  // ---- Purpurmond: das Motiv, im Tritonus verrückt
  purpur: { bpm: 76, pause: 0, moll: 1, form: 'I A B A B', teile: { I: { akk: 'Em Bbm', mel: '' },
    A: { akk: 'Em Bbm Em F Em Cm Am,B Em', mel: 'b4:.5 b4:1.5 g5 f#5 | bb4:.5 bb4:1.5 gb5 f5 | e5:2 b4:2 | c5:2 a4:2 | b4:.5 b4:1.5 g5 f#5 | c5:.5 c5:1.5 ab5 g5 | e5 c5 b4 d#5 | e5:3 -' },
    B: { akk: 'Cm F#m Cm B', mel: 'eb5:2 c5:2 | c#5:2 a4:2 | eb5 g5 eb5 c5 | b4:2 d#5:2' } }, fass: [
    { mel: { A: ['glocke', .4, 12], B: ['chor', .28], A2: ['fluestern', .5], B2: ['chor', .28] }, mel2: { A2: ['glocke', .2, 12] }, zupf: { B: ['marimba', .26, '0 3 2 4 3 2 4 3'], B2: ['marimba', .26, '0 3 2 4 3 2 4 3'], A2: ['marimba', .2, '0 . 3 . 2 . 4 .'] }, flaeche: ['chor', .16], bass: ['bass', .3, '0.....0.'], schlag: { '*': { pauke: [.3, '00......00......'] } } }] },
  // ---- Überfall: Alarm (d-Moll)
  ueberfall: { bpm: 138, pause: 0, moll: 1, form: 'I A B A B', teile: { I: { akk: 'Dm Dm', mel: '' },
    A: { akk: 'Dm Bb C A Dm Gm Bb,C A', mel: 'd5:.5 d5:.5 a4 d5:.5 e5:.5 f5 | f5:1.5 e5:.5 d5:2 | e5:.5 e5:.5 c5 e5:.5 f5:.5 g5 | a5 g5:.5 f5:.5 e5:2 | a5:.5 a5:.5 f5 a5:.5 g5:.5 f5 | g5:1.5 a5:.5 bb5:2 | d5 f5 e5 g5 | e5:1.5 a5:.5 e5 c#5' },
    B: { akk: 'F C Gm Dm Bb F Gm A', mel: 'c5:.5 c5:1.5 a5 g5 | e5:1.5 d5:.5 c5:2 | bb4:.5 bb4:1.5 g5 f5 | f5:1.5 e5:.5 d5:2 | d5 f5 bb5:2 | a5:1.5 g5:.5 f5:2 | g5 f5 d5 bb4 | c#5 e5 a5:2' } }, fass: [
    { mel: { '*': ['horn', .4, -12], B: ['horn', .4, -12] }, mel2: { A2: ['floete', .28], B2: ['floete', .28], B: ['laute', .3] }, zupf: ['streich', .4, '0 0 2 0 0 2 0 2 0 0 2 0 0 2 0 2'], gegen: { B: ['chor', .16], B2: ['chor', .18] }, flaeche: { B: ['flaeche', .18], B2: ['flaeche', .18] }, bass: ['bass', .42, '0.00.00.'], schlag: { I: { pauke: [.5, '0..0..0.0.2.2.21'] }, '*': { pauke: [.5, '0..0..0.0..0..2.'], rahmen: [.3, '..1...1...1...11'], rassel: [.12, '01010101'] } } }] },
  // ---- Fest und Spieluhr (C-Dur, 120 Schläge wie der Tanzschritt)
  fest: { bpm: 120, pause: 3, form: 'I A A B A B A', teile: { I: { akk: 'C G', mel: '' },
    A: { akk: 'C F G C C F G C', mel: 'g4:.5 g4:.5 e5 d5:.5 c5:.5 e5 | f5 a5:.5 f5:.5 c5 a4 | b4:.5 b4:.5 g5 f5:.5 d5:.5 b4 | c5:.5 e5:.5 g5 e5:2 | g4:.5 g4:.5 e5 d5:.5 c5:.5 e5 | f5:.5 g5:.5 a5 f5:.5 a5:.5 c6 | b5:.5 a5:.5 g5:.5 f5:.5 d5 b4 | c5 g5 c5 -' },
    B: { akk: 'Am Em F G Am F Dm,G C', mel: 'a5:1.5 g5:.5 e5 c5 | g5:1.5 e5:.5 b4:2 | f5:.5 e5:.5 f5:.5 g5:.5 a5 f5 | g5:.5 f5:.5 d5 g5:2 | a5:1.5 g5:.5 e5 c5 | f5:.5 a5:.5 c6 a5 f5 | d5:.5 e5:.5 f5 g5:.5 f5:.5 d5 | c5 g4:.5 g4:.5 c5 -' } }, fass: [
    { mel: { '*': ['zieh', .34], A: ['laute', .6], B: ['floete', .46], A3: ['zieh', .34], B2: ['floete', .48] }, mel2: { A3: ['glocke', .2, 12], A4: ['floete', .3] }, gegen: { B2: ['zieh', .16], A4: ['laute', .26] }, akkord: ['harfe', .3, '.0.0'], bass: ['bass', .44, '0.1.'], schlag: { I: { rahmen: [.3, '0.1.0.1.'] }, '*': { rahmen: [.32, '0.1.0.11'], schelle: [.14, '..0...0.'] }, A4: { rahmen: [.34, '0.1.0.11'], schelle: [.16, '..0...0.'], klatsch: [.18, '..0...0.'] }, A: { rahmen: [.26, '0...0...'] } } }] },
  // ---- Zwischenszenen
  schoen: { bpm: 62, pause: 6, form: 'I A O', teile: { I: { akk: 'C', mel: '' }, A: HERZ_A, O: { akk: 'Fmaj7/C C', mel: '- - e5:.5 d5:1.5 | c5:3 -' } }, fass: [{ mel: ['klavier', .5], mel2: ['glocke', .16, 12], gegen: ['chor', .2], zupf: ['harfe', .3, '0 2 3 4 5 4 3 2'], flaeche: ['flaeche', .28], bass: ['bass', .24, '0.......'] }] },
  traurig: { bpm: 56, pause: 8, ton: 0, moll: 1, form: 'I A O', teile: { I: { akk: 'Am', mel: '' }, A: HERZ_M, O: { akk: 'F Am', mel: 'a4:2 g4 f4 | e4:3 -' } }, fass: [{ mel: ['klavier', .52], flaeche: ['flaeche', .22], bass: ['klavier', .26, '0...1...'] }] },
  finale: { bpm: 84, ton: 2, pause: 5, form: 'I A B A', teile: { I: { akk: 'C G', mel: '' }, A: HERZ_A, B: HERZ_B }, fass: [{ mel: { A: ['floete', .5], B: ['horn', .38, -12], A2: ['floete', .55] }, mel2: { A: ['harfe', .3], B: ['floete', .4], A2: ['horn', .34, -12] }, gegen: { '*': ['chor', .24] }, zupf: ['harfe', .4, '0 2 3 4 5 4 3 2 0 2 3 4 5 4 3 2'], flaeche: ['flaeche', .28], bass: ['bass', .4, '0..01.1.'], schlag: { I: { pauke: [.3, '0...2.21'], becken: [.18, '0.......'] }, '*': { pauke: [.34, '0.....2.'], schelle: [.1, '..0...0.'] } } }] },
  triumph: { bpm: 112, einmal: 1, form: 'A', teile: { A: { akk: 'C F G C C', mel: 'g4:.5 g4:.5 e5:2 d5:.5 e5:.5 | f5:1.5 e5:.5 f5 a5 | g5:1.5 a5:.5 b5:2 | c6:4 | -:4' } }, fass: [{ mel: ['horn', .46, -12], mel2: ['floete', .5], gegen: ['horn', .24, -12], zupf: { A: ['harfe', .4, '0 2 3 4 5 4 3 2'] }, flaeche: ['flaeche', .3], bass: ['bass', .46, '0...0.0.'], schlag: { A: { pauke: [.44, '0...0.00'], becken: [.2, '0.......'] } } }] }
};
// ---- Wächter: jeder hat sein eigenes Thema, in der Mitte klingt immer das verwundete Herz
{
  const W1 = [
    [7, 112, 'Am Am F G Am Dm E E', 'a4:1.5 a4:.5 e5 c5 | b4:1.5 c5:.5 a4:2 | a4:1.5 a4:.5 f5 c5 | d5:1.5 c5:.5 b4:2 | a4:1.5 a4:.5 e5 c5 | d5:1.5 e5:.5 f5:2 | e5 d5 b4 g#4 | b4:2 e5:2', 'horn', -12],
    [5, 148, 'A Bb A Gm A Bb Gm,A A', 'e5:.5 e5:.5 c#5:.5 bb4:.5 a4 c#5 | bb4:.5 d5:.5 f5 d5 bb4 | e5:.5 e5:.5 g5:.5 e5:.5 c#5:2 | bb4 d5 g5:1.5 f5:.5 | e5:1.5 c#5:.5 a4 e5 | f5:1.5 d5:.5 bb4:2 | d5 g5 e5 c#5 | a4:3 -', 'laute', 0],
    [2, 126, 'Am F C G Am F Dm E', 'c5:2 b4 a4 | a4 c5 f5:2 | e5:2 d5 c5 | d5:2 b4 g4 | c5:2 d5 e5 | f5:2 c5 a4 | d5 f5 a5:2 | g#5:2 e5:2', 'chor', 0],
    [5, 122, 'Am E Am Dm Bb Am E Am', 'a4:.5 b4:.5 c5:1.5 b4:.5 a4 | g#4:.5 b4:.5 e5:1.5 d5:.5 b4 | c5:.5 d5:.5 e5:1.5 d5:.5 c5 | a4:.5 d5:.5 f5:1.5 e5:.5 d5 | bb4:.5 d5:.5 f5:1.5 d5:.5 bb4 | c5 e5 a5 e5 | g#4 b4 d5 e5 | a4:3 -', 'fluestern', 0],
    [3, 140, 'Am G F E Am C Dm E', 'a4:.5 a4 e5:1.5 d5:.5 c5:.5 | b4:1.5 g4:.5 b4 d5 | c5:.5 c5 a5:1.5 g5:.5 f5:.5 | e5:2 b4 g#4 | a4:.5 a4 e5:1.5 d5:.5 c5:.5 | g5:1.5 e5:.5 c5:2 | f5 a5 d5 f5 | e5:2 g#5:2', 'horn', -12]];
  W1.forEach(([ton, bpm, akk, mel, inst, okt], i) => {
    const s = [.44, .56, .3, .54, .44][i];
    STUECK['boss' + i] = { bpm, ton: ton > 6 ? ton - 12 : ton, pause: 0, moll: 1, boss: 1, form: 'I A A B A B', teile: { I: { akk: i === 1 ? 'A A' : 'Am Am', mel: '' }, A: { akk, mel }, B: HERZ_M }, fass: [{
      mel: { '*': [inst, s, okt], B: ['horn', .36, 0], B2: ['horn', .36, 0] }, gegen: { B: ['chor', .2] }, zupf: ['streich', .4, i === 0 ? '0 . 0 0 2 . 0 0' : i === 3 ? '0 . . 2 0 . 2 .' : '0 0 2 0 0 2 0 2'], bass: ['bass', .44, i === 0 ? '0...0...' : '0..0..0.'], flaeche: { B: ['flaeche', .2] },
      schlag: { I: { pauke: [.5, '0.......0...2.21'] }, '*': { pauke: [.5, ['0...0...0...2.2.', '0..0..0.0..0..1.', '0.......0.....2.', '0.....0.2.....0.', '0..0..0.0.2.2.1.'][i]], rahmen: [.26, i === 1 ? '..1..11...1..111' : '....1.......1...'] } },
      // unter halbem Leben: Chor, Oktavverdopplung, dichtere Trommeln
      zorn: { mel2: { '*': [['floete', .3, 12], ['floete', .34, 0], ['glocke', .24, 12], ['glocke', .24, 12], ['chor', .24, 0]][i], B: ['floete', .34, 12], B2: ['floete', .34, 12] }, flaeche: ['chor', .2], schlag: { '*': { pauke: [.34, '..2...2...2..2.1'], rahmen: [.24, '1.111.111.111.11'], rassel: [.12, '0101010101010101'] } } },
      // fast besiegt: hohe Streicher treiben, das Herz schlägt mit
      ende: { zupf: ['streich', .3, '4 4 5 4 4 5 4 5 4 4 5 4 4 5 4 5'], schlag: { '*': { pauke: [.42, '00......00......'], schelle: [.14, '..0...0.'] } } } }] };
  });
}

STUECK.kirsche.paar = 'wiese'; STUECK.wiese.paar = 'kirsche'; // zwei Lieder im Wechsel

const Musik = {
  an: null, will: '', seit: 0, sieg: 0, zaehler: {}, stelle: {}, cache: {}, alt: [],
  // ===============================================================
  // Partitur lesen
  // ===============================================================
  note(s) { const m = /^([a-g])([#b]?)(\d)$/.exec(s); if (!m) throw Error('Note ' + s); return { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1); },
  melodie(s) { return s ? s.split('|').map(t => { let b = 0; const o = []; for (const w of t.trim().split(/\s+/)) { const [n, d] = w.split(':'), l = d === undefined ? 1 : +d; if (n !== '-') o.push([b, this.note(n), l]); b += l; } o.lang = b; return o; }) : []; },
  akkord(s) { const m = /^([A-G])([#b]?)(maj7|m7|sus4|sus2|dim|m|7)?(?:\/([A-G])([#b]?))?$/.exec(s); if (!m) throw Error('Akkord ' + s); const pc = (a, b) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[a] + (b === '#' ? 1 : b ? 11 : 0)) % 12, r = pc(m[1], m[2]); return { r, b: m[4] ? pc(m[4], m[5]) : r, t: { '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6] }[m[3] || ''].map(x => (r + x) % 12) }; },
  // Aus Partitur und Fassung werden Takte mit fertigen Ereignissen [Schlag, Ton, Länge, Instrument, Stärke, Schicht]
  setzen(name, fi) {
    const key = name + fi; if (this.cache[key]) return this.cache[key]; const S = STUECK[name], T = S.takt || 4, F = S.fass[fi], tr = S.ton || 0, takte = [], teilAn = [], n = {}, zonen = new Set(); let lage = null, gl = 0;
    const hol = (q, teil, nr) => { if (!q) return 0; if (Array.isArray(q)) return q; for (const k of [nr > 1 ? teil + nr : null, nr === 1 ? teil : null, '*', teil]) if (k && k in q) return q[k]; return 0; };
    for (const teil of S.form.split(' ')) {
      const nr = n[teil] = (n[teil] || 0) + 1, P = S.teile[teil], mel = this.melodie(P.mel), akk = P.akk.split(' ').map(t => t.split(',').map(a => this.akkord(a)));
      akk.forEach((A, ti) => {
        const ev = [], je = T / A.length, bei = b => A[Math.min(A.length - 1, b / je | 0)], dazu = (b, m, l, i, v, s) => { ev.push([b, m, l, i, v, s]); }; teilAn[takte.length] = ti === 0;
        const spiel = (F, s) => {
          for (const k of ['mel', 'mel2']) { const q = hol(F[k], teil, nr); if (q && mel[ti]) for (const [b, m, l] of mel[ti]) dazu(b, m + tr + (q[2] || 0), l, q[0], q[1] * (b % 1 ? .88 : b ? .94 : 1), s); }
          const g = hol(F.gegen, teil, nr); if (g && mel[ti] && mel[ti].length) for (let b = 0; b < T; b += T === 3 ? 3 : 2) { let oben = 72; for (const [mb, m] of mel[ti]) if (mb <= b + .01) oben = m; const C = bei(b); let best = 0, bw = 99; for (let m = oben - 14; m <= oben - 3; m++) if (C.t.includes((m + 120) % 12)) { const w = Math.abs(m - (oben - 8)) * .6 + (gl ? Math.abs(m - gl) : 0); if (w < bw) { bw = w; best = m; } } gl = best; if (best) dazu(b, best + tr + (g[2] || 0), T === 3 ? 3 : 2, g[0], g[1], s); }
          const z = hol(F.zupf, teil, nr); if (z) { const Z = z[2].split(' '); Z.forEach((c, i) => { if (c === '.') return; const b = i / Z.length * T, L = this.leiter(bei(b), z[0] === 'streich' ? 40 : 47); dazu(b, L[+c] + tr, z[0] === 'streich' ? .5 : Math.min(2, je - b % je + .35), z[0], z[1] * (i ? .72 + .16 * (b % 1 === 0) : 1), s); }); }
          const f = hol(F.flaeche, teil, nr); if (f) A.forEach((C, i) => { lage = this.fuehrung(C, lage); lage.forEach((m, j) => dazu(i * je, m + tr, je, f[0], f[1] * (j ? .85 : 1), s)); });
          const ak = hol(F.akkord, teil, nr); if (ak) { const Z = ak[2]; for (let i = 0; i < Z.length; i++) if (Z[i] !== '.') { const b = i / Z.length * T; this.fuehrung(bei(b), null).forEach((m, j) => dazu(b + j * .012, m + tr, .6, ak[0], ak[1], s)); } }
          const ba = hol(F.bass, teil, nr); if (ba) { const Z = ba[2]; for (let i = 0; i < Z.length; i++) if (Z[i] !== '.') { const b = i / Z.length * T, C = bei(b); let l = 1; while (i + l < Z.length && Z[i + l] === '.') l++; const q = (Z[i] === '1' && C.t.length > 2 && C.b === C.r ? C.t[2] : C.b), m = 36 + (q + tr + 120 - 4) % 12 + 4; dazu(b, m > 45 ? m - 12 : m, l / Z.length * T, ba[0], ba[1] * (i ? .82 : 1), s); } }
          const sc = hol(F.schlag, teil, nr); if (sc) for (const k in sc) { const [v, Z] = sc[k]; for (let i = 0; i < Z.length; i++) if (Z[i] !== '.') dazu(i / Z.length * T, +Z[i], 0, k, v * (i % (Z.length / T) ? .68 : i ? .86 : 1), s); }
        };
        spiel(F, 0); if (F.zorn) spiel(F.zorn, 1); if (F.ende) spiel(F.ende, 2);
        // Kampfschicht: dieselben Akkorde, aber Trommeln und treibende Streicher
        if (!S.boss && !S.einmal && name !== 'ueberfall' && name !== 'fest') { const je1 = S.bpm > 84 ? 2 : 4, N1 = T * je1; for (let i = 0; i < N1; i++) { const b = i / je1, L = this.leiter(bei(b), 40), q = i % (T === 3 ? 6 : 8); dazu(b, L[[0, 0, 2, 0, 0, 2, 0, 2][q]] + tr, .5, 'streich', .42 * (i % je1 ? .7 : 1), 3); if ([1, 0, 0, 1, 0, 0, 1, 0][q]) dazu(b, 0, 0, 'pauke', .5 * (q ? .8 : 1), 3); if (q === 2 || q === 5) dazu(b, 1, 0, 'rahmen', .28, 3); dazu(b, i & 1, 0, 'rassel', .1, 3); if (i === N1 - 1 && ti % 4 === 3) { dazu(b, 1, 0, 'pauke', .4, 3); dazu(b + .5 / je1, 2, 0, 'pauke', .4, 3); } } if (ti % 2 === 0) { const L = this.fuehrung(A[0], null); L.forEach(m => dazu(0, m + tr - 12, 1.2, 'horn', .13, 3)); } }
        ev.sort((a, b) => a[0] - b[0]); for (const e of ev) zonen.add(this.zone(e[3], e[1])[0]); takte.push(ev);
      });
    }
    return this.cache[key] = { takte, teilAn, T, S, zonen: [...zonen] };
  },
  // Akkordtöne von unten nach oben, beginnend beim Basston
  leiter(C, ab) { const L = []; let m = ab; while (m % 12 !== C.b) m++; L.push(m); for (m = m + 1; L.length < 9; m++) if (C.t.includes(m % 12) && m - L[L.length - 1] > 1) L.push(m); if (L[1] - L[0] < 5) L.splice(1, 1); return L; },
  // Akkordlage mit kürzesten Wegen zur vorigen
  fuehrung(C, vor) { let best = null, bw = 1e9; for (let u = 50; u < 64; u++) { if (!C.t.includes(u % 12)) continue; const L = [u]; for (let m = u + 1; L.length < Math.min(4, C.t.length); m++) if (C.t.includes(m % 12)) L.push(m); const w = vor && vor.length === L.length ? L.reduce((a, m, i) => a + Math.abs(m - vor[i]), 0) + Math.abs(L[0] - 55) * .3 : Math.abs(L.reduce((a, b) => a + b) / L.length - 59) * 3; const w2 = w + (L.some((m, i) => i && m - L[i - 1] === 1) ? 60 : 0); if (w2 < bw) { bw = w2; best = L; } } return best; },
  trommel: { pauke: 1, rahmen: 1, rassel: 1, schelle: 1, besen: 1, klatsch: 1, becken: 1, gong: 1 },
  // Nächster gerechneter Grundton und die nötige Tempoänderung
  zone(inst, m) { if (this.trommel[inst]) return [inst + ':' + (inst === 'pauke' || inst === 'rahmen' ? m % 3 : inst === 'rassel' ? m & 1 : 0), 1]; const w = inst === 'flaeche' || inst === 'chor' ? 5 : 4, z = Math.round(m / w) * w; return [inst + ':' + z, 2 ** ((m - z) / 12)]; },

  // ===============================================================
  // Spieler
  // ===============================================================
  // Platz im Raum und Hallanteil je Instrument
  platz: { harfe: [-.25, .3], laute: [-.2, .22], klavier: [.1, .28], glocke: [.3, .5], marimba: [.28, .3], bass: [0, .06], floete: [.16, .4], fluestern: [.18, .5], flaeche: [0, .35], chor: [0, .6], horn: [-.12, .45], zieh: [.14, .26], streich: [-.3, .2], pauke: [0, .26], rahmen: [.2, .22], rassel: [.4, .12], schelle: [.35, .2], besen: [-.35, .15], klatsch: [-.3, .25], becken: [.1, .3], gong: [0, .5] },
  // Klangausgleich: gleiche Stärke soll gleich laut wirken
  pegel: { harfe: 1.15, laute: .95, klavier: 1, glocke: .8, marimba: 1, bass: 1.05, floete: .74, fluestern: .8, flaeche: .62, chor: .8, horn: 1, zieh: .8, streich: .8, pauke: 1.15, rahmen: 1, rassel: .9, schelle: .8, besen: .8, klatsch: .9, becken: .6, gong: 1 },
  start(name, sofort) {
    const c = Klang.c, S = STUECK[name], z = this.zaehler[name] = (this.zaehler[name] ?? -1) + 1, fi = z % S.fass.length, P = this.setzen(name, fi), g = c.createGain(), t = c.currentTime; g.gain.value = 1; g.connect(Klang.mg);
    for (const q of P.zonen) Klang.hole(q); Klang.putzen([...P.zonen, ...this.alt.flatMap(a => a[1].P.zonen)]); const A = this.an = { name, P, S, g, fi, kan: {}, sch: [0, 1, 2, 3].map(i => { const s = c.createGain(); s.gain.value = i === 0 ? 1 : 0; s.connect(g); return s; }), hall: [0, 1, 2, 3].map(i => { const s = c.createGain(); s.gain.value = i === 0 ? 1 : 0; s.connect(Klang.hallM); return s; }), pg: [1, 0, 0, 0], takt: 0, i: 0, t0: t + (sofort ? .12 : .5), fertig: 0, warte: t + 2.5 };
    const st = this.stelle[name]; if (st && t - st[1] < 240 && !S.einmal && !S.boss) { let k = st[0]; while (k > 0 && !P.teilAn[k]) k--; A.takt = k < P.takte.length - 4 ? k : 0; } return A;
  },
  kanal(A, inst, s) { const k = inst + s; if (A.kan[k]) return A.kan[k]; const c = Klang.c, [pan, hall] = this.platz[inst], e = c.createGain(), p = c.createStereoPanner(), h = c.createGain(); e.gain.value = this.pegel[inst]; p.pan.value = pan; h.gain.value = hall; e.connect(p); p.connect(A.sch[s]); p.connect(h); h.connect(A.hall[s]); return A.kan[k] = e; },
  ton(A, ev, t, spb) {
    const [, m, l, inst, v, s] = ev, [z, rate] = this.zone(inst, m), q = Klang.buf[z]; if (!q) { Klang.hole(z); return; } const c = Klang.c, o = c.createBufferSource(), g = c.createGain(), st = v * (.92 + Math.random() * .16); o.buffer = q.b; o.playbackRate.value = rate * (this.trommel[inst] ? .97 + Math.random() * .06 : 1);
    if (q.e) { const lang = inst === 'flaeche' || inst === 'chor', re = lang ? .5 : inst === 'zieh' ? .06 : .1, d = Math.max(.12, l * spb - (lang ? 0 : .04)); o.loop = true; o.loopStart = q.a; o.loopEnd = q.e; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(st, t + (lang ? .12 : .02)); g.gain.setValueAtTime(st, t + d); g.gain.setTargetAtTime(0, t + d, re); o.start(t); o.stop(t + d + re * 6); }
    else { g.gain.value = st; o.start(t); if (l && inst !== 'glocke') { const d = l * spb + (inst === 'bass' ? .06 : .5); g.gain.setValueAtTime(st, t + d); g.gain.setTargetAtTime(0, t + d, inst === 'bass' ? .05 : .22); o.stop(t + d + 1.4); } }
    o.connect(g); g.connect(this.kanal(A, inst, s)); o.onended = () => g.disconnect();
  },
  weg(A, d = 1.6) { if (!A || A.fort) return; const c = Klang.c, t = c.currentTime; A.fort = 1; if (!A.fertig) this.stelle[A.name] = [A.takt, t]; for (const g of [A.g, ...A.hall]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(0, t, d / 4); } this.alt.push([t + d * 1.6, A]); },
  aufraeumen(t) { for (let i = this.alt.length; i--;) if (t > this.alt[i][0]) { const A = this.alt[i][1]; A.g.disconnect(); for (const h of A.hall) h.disconnect(); for (const s of A.sch) s.disconnect(); this.alt.splice(i, 1); } },
  // Um wie viele Halbtöne kleine Melodien (Fund, Auftrag) verschoben werden, damit sie zum Stück passen
  tonart() { const A = this.an; if (!A || A.fertig || A.S.pause === undefined) return 0; const n = { kirsche: 7, wiese: 2, duene: 10, frost: 2, moor: 5, glut: 3, tiefe: 7, dorf: 5, purpur: 7, ueberfall: 5 }[A.name] ?? (A.S.ton || 0); return n > 6 ? n - 12 : n; },
  // Welches Stück gerade passt, sagt Klang.stimmung(); hier wird gewechselt und weitergespielt
  tick(name, kampf, stufe) {
    const c = Klang.c, t = c.currentTime; this.aufraeumen(t); if (t - (this.letzt || t) > 1.5) { if (this.an) { this.an.t0 = Math.max(this.an.t0, t + .1); } } this.letzt = t;
    if (this.sieg) { if (this.an && this.an.S.einmal) { if (this.an.fertig) this.sieg = 0; } else this.sieg = 0; }
    if (name !== this.will) { this.will = name; this.seit = t; } let A = this.an, wechsel = false;
    if (!this.sieg && (!A || A.name !== name && A.S.paar !== name) && name) { const S = STUECK[name], eilig = S.boss || name === 'ueberfall' || S.einmal || !A || STUECK[A.name].boss, warte = eilig ? 0 : name === 'tiefe' || name === 'nacht' || name === 'dorf' ? 4 : 1.2, amTakt = !A || A.fertig || eilig || A.t0 - t < .3 && A.i === 0; wechsel = t - this.seit >= warte; if (wechsel && amTakt) { this.weg(A, eilig ? .9 : 3); A = this.start(name, eilig); wechsel = false; } }
    if (!name && A && !A.fort && !this.sieg) { this.weg(A, 1.6); this.an = A = null; } if (!A) return;
    // Kampf und Bossstufen blenden als Schichten ein
    const kz = A.S.boss || A.S.einmal || A.name === 'ueberfall' || A.name === 'fest' ? 0 : kampf; this.schicht(A, 3, kz, kz > A.pg[3] ? .5 : 1.8); this.schicht(A, 1, A.S.boss && stufe > 0 ? 1 : 0, .4); this.schicht(A, 2, A.S.boss && stufe > 1 ? 1 : 0, .4);
    if (A.warte) { if (t < A.warte && !A.P.zonen.every(z => Klang.buf[z])) { A.t0 = t + .15; return; } A.warte = 0; }
    if (A.fertig) { if (A.S.einmal) return; if (t > A.ende || kampf > .3) { this.weg(A, .5); this.start(A.S.paar || name || A.name, kampf > .3); } return; }
    const spb = 60 / (A.S.bpm * (A.S.boss ? [1, 1.06, 1.12][stufe] : 1)), bis = t + .45;
    for (let n = 0; n < 200; n++) { if (wechsel && A.i === 0) break; const B = A.P.takte[A.takt]; if (A.i < B.length) { const ev = B[A.i], tt = A.t0 + ev[0] * spb; if (tt > bis) break; A.i++; if (tt > t - .03 && (ev[5] === 0 || A.pg[ev[5]] > 0)) this.ton(A, ev, Math.max(t, tt + (this.trommel[ev[3]] ? 0 : Math.random() * .012)), spb); } else { const e = A.t0 + A.P.T * spb; if (e > bis) break; A.t0 = Math.max(e, t - .2); A.i = 0; if (++A.takt >= A.P.takte.length) { if (A.S.einmal || A.S.pause) { A.fertig = 1; A.ende = e + (A.S.pause || 0) * (.7 + Math.random() * .8); this.stelle[A.name] = null; break; } A.takt = 2; } } }
  },
  schicht(A, i, z, tc) { z = z < .05 ? 0 : z; if (Math.abs(A.pg[i] - z) < .08 && !(z === 0 && A.pg[i] > 0)) return; if (z === 0 && A.pg[i] === 0) return; A.pg[i] = z; const t = Klang.c.currentTime; for (const g of [A.sch[i], A.hall[i]]) g.gain.setTargetAtTime(z, t, tc); if (i === 3) for (const g of [A.sch[0], A.hall[0]]) g.gain.setTargetAtTime(1 - z * .3, t, tc); }
};
if (typeof module !== 'undefined') module.exports = { STUECK, Musik };

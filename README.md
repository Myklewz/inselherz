# Inselherz

Ein Low-Poly-Abenteuer für einen oder zwei, lokal im selben WLAN. Sammeln, graben, Häuser bauen, farmen, angeln, kämpfen, und eine Geschichte in fünf Akten auf fünf Inseln. Nach dem Ende geht es in der Tiefe ohne letzte Ebene weiter.

## Starten

Nur **ein** Laptop startet das Spiel, der andere braucht bloß einen Browser.

**Windows:** [Inselherz.exe herunterladen](https://github.com/Myklewz/inselherz/raw/main/Inselherz.exe), in einen eigenen Ordner legen und doppelklicken. Warnt der Browser oder Windows, dann „Behalten“ beziehungsweise „Weitere Informationen“ und „Trotzdem ausführen“ (das Programm ist nicht signiert). Fragt die Firewall, „Zulassen“ wählen.

**Ubuntu:** einmal im Terminal ausführen, danach steht „Inselherz“ im Anwendungsmenü.

```bash
curl -fsSL https://raw.githubusercontent.com/Myklewz/inselherz/main/start-ubuntu.sh | bash
```

Neue Versionen holt sich das Programm beim Start von selbst. Ohne Internet startet einfach die vorhandene.

Der Browser öffnet sich von selbst. Auf dem Titelbild steht die Adresse für den zweiten Laptop, zum Beispiel `http://192.168.1.23:7777`. Am besten Chrome, Chromium oder Edge nehmen.

## Wenn der zweite Laptop nicht durchkommt

- Hotel- und Gäste-WLANs sperren Geräte oft voneinander ab. Dann beide Laptops mit einem Handy-Hotspot verbinden und das Spiel neu starten. Internet braucht es nicht.
- Startet Ubuntu das Spiel und ist dort `ufw` aktiv: `sudo ufw allow 7777/tcp`

## Gut zu wissen

- Das Startfenster offen lassen, solange ihr spielt.
- Gespeichert wird automatisch im Ordner `Spielstand` auf dem Laptop, der das Spiel startet. Ordner kopieren = Sicherung.
- „Neue Welt“ legt die bisherige als `alte-welt-….json` in denselben Ordner (die letzten drei). Zum Zurückholen das Spiel beenden und sie in `welt.json` umbenennen.
- Vorrat, Level, Talente, Werkzeug und Ausrüstungsschrank gehören euch beiden. Am Namen hängt nur, was die eigene Figur gerade trägt, also immer denselben nehmen.
- Ruckelt es, stellt sich die Grafik von selbst herunter. Im Pausenmenü lässt sie sich fest wählen. Unter `chrome://gpu` sollte „Hardware accelerated“ stehen.
- Wer im selben WLAN die Adresse kennt, kann mitspielen.
- Das Spiel verrät wenig. Alles zum Nachschlagen steht im Wiki: Pausenmenü oder dieselbe Adresse mit `/wiki` am Ende, auch auf dem Handy im selben WLAN.
- Im Pausenmenü (Esc) stehen Tasten, Schwierigkeit und Maus-Tempo.

## Aufbau

| Datei | Inhalt |
|---|---|
| `update.go` | Holt beim Start neue Versionen |
| `main.go` | Spielserver: liefert das Spiel aus, verbindet die Spieler, speichert |
| `ausliefern.go` | Packt die Spieldateien und sorgt dafür, dass nach einem Update nichts Altes im Browser bleibt |
| `web/js/daten.js` | Alle Inhalte: Rohstoffe, Rezepte, Waffen, Monster, Inseln, Dorf |
| `web/js/welt.js` | Gelände, Höhlen, Pflanzen, Meer, Himmel |
| `web/js/optik.js` | Farbwelten der Inseln, Licht, Dunst, Himmel, Wolken, Wasser |
| `web/js/deko.js` | Wahrzeichen, Wege, Bodenfarben, Höhlenlicht, Laternen, Kleinkram, Dorflichter, Effekte |
| `web/js/figuren.js` | 3D-Modelle für Figuren, Monster, Hüte, Begleiter |
| `web/js/gestalt.js` | Die Figuren selbst: Gesicht, Frisuren, Kleidung, Rüstungen je Stufe, Tracht der Dorfleute, Auswahl auf dem Titelbild |
| `web/js/bewegung.js` | Schlag-Bewegungen je Waffe, Klingenspur |
| `web/js/waffen.js` | Waffen und Werkzeuge, für jede Stufe eine eigene Form |
| `web/js/bilder.js` | Bilder für Talente, Kräfte, Gaben, Erfolge, Gebäude und die großen Meldungen |
| `web/js/bauen.js` | Hausbau und Felder |
| `web/js/netz.js` | Verbindung und Speichern |
| `web/js/uebergabe.js` | Wer rechnet die Welt, Übernahme, Funkloch, gleiche Namen, neue Welt |
| `web/js/spiel.js` | Spieler, Abbauen, Kämpfen |
| `web/js/mechanik.js` | Eigene Mechanik, Kraft und Bilder jedes Bosses (Zustand `BZ` reist mit der Anwesenheit) |
| `web/js/schlag.js` | Zuschlagen: Eingabepuffer, Zielhilfe, Abschluss je Waffe |
| `web/js/rpg.js` | Level, Beute, Aufträge, Angeln |
| `web/js/geschichte.js` | Hauptgeschichte, Gespräche, Briefe, besondere Orte, Dorfhäuser, Zwischenszenen |
| `web/js/rpgplus.js`, `inhalt2.js` | Accessoires, benannte Waffen, Rüstungssets, Kräuter, Tränke, Monsterarten, Möbel |
| `web/js/mehr.js` | Reiten, Enterhaken, Zusatzbosse, Überfälle, Sternenlauf, Händlerschiff |
| `web/js/fest.js` | Inselfest: Festplatz, Schießbude, Hau den Lukas, Herzfragen, Strohkönig, Tauschbude, Feuerwerk |
| `web/js/sinn.js` | Höhlen, Schreine, Gemütlichkeit, Rezepte entdecken |
| `web/js/leben.js` | Gesten, Fotos, Tagesablauf im Dorf, Tiere, Nordlicht, Umgebungsklang |
| `web/js/wir.js` | Gemeinsamer Fortschritt, Vorratslager, Abgleich, Grafikstufen |
| `web/js/ruhe.js` | Laufruhe: Shader und Symbole vorab, sparsame Bildrate, weiche Bewegung übers Netz, Aufräumen der Grafikkarte |
| `web/js/waende.js` | Wände und Dächer schützen, Türen fallen zu |
| `web/js/wegweiser.js` | Zeigt, wo die Hauptaufgabe weitergeht |
| `web/js/tempel.js`, `tempelraeume.js` | Zwillingstempel: Gerüst, Eingang, Steinzwilling, Belohnungen; die Räume mit ihren Rätseln |
| `web/js/dorfleben.js` | Geschichten der Dorfleute: Kapitel, Szenen, gemeinsame Entscheidungen, Sprechblasen |
| `web/js/dorfbau.js` | Vier Gebäude in drei Stufen und was die Entscheidungen bewirken |
| `web/js/dorftexte.js`, `dorftexte2.js` | Alle Texte dazu, Aufbau steht oben in der Datei |
| `web/js/schwung.js` | Bewegung: Schwung, Rutschen, Wandsprung, Luftrolle, Hochziehen, Gleiten |
| `web/js/luft.js` | Windsäulen, Hüpfer, Geist der Bestzeit beim Sternenlauf, Kissenhimmel im Traum |
| `web/js/traum.js` | Der Traum vom Bett aus: Räume, Gaben, Türen, Traumfänger; dazu Serie und „Fast geschafft“ |
| `web/js/du.js` | Anrede mit „du“, wenn man allein spielt |
| `web/js/gegner.js` | Verhalten von Monstern und Bossen |
| `web/js/menue.js`, `komfort.js` | Vorrat, Ausrüstung, Herstellen, Karte; Einstellungen, Tasten, Pause, Zeigen, Bauhelfer |
| `web/js/start.js`, `ui.js` | Hauptschleife und Reisen, Menüs |
| `web/js/synth.js`, `musik.js`, `klang.js` | Klangerzeuger, Partituren und Spieler, Mischpult und Geräusche |

Nach Änderungen baut `bash bauen.sh` beide Programme neu (braucht Go). Haben sich Inhalte geändert, danach `node werkzeug/wiki.js` (braucht Node und Playwright) und noch einmal `bash bauen.sh`, dann stimmen auch das Wiki und die fertigen Bilder der Menüs (`web/symbole.json`) wieder.

three.js steht unter MIT-Lizenz, die Schrift Rowdies unter der OFL. Beide Lizenztexte liegen in `web/lib`.

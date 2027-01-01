# Testprogramme fuer Pfotania
Einrichten: `sh werkzeug/einrichten.sh` (die Pfade sind fest auf /home/claude eingestellt)

| Was | Befehl |
|---|---|
| Testseite aus dem Spiel bauen, nach jeder Aenderung | `cd /home/claude/probe && export NODE_PATH=$(npm root -g) && node mk.js` |
| Gesamtpruefung (Ende 0 = gut) | `node pruef.js` |
| Sprachen (en, pl, uk) | `NO_PROXY=f.test node spr.js pl`, dann `cd ../sprache && python3 offen.py pl` |
| Kopfzeile und Zahnrad | `NO_PROXY=f.test node kopfz.js` und `kopfi.js` (iPhone-Browser) |
| Minispiele, Schrift, Preise, Wuerfe | `fang.js`, `mini3.js`, `schrift.js`, `preis.js`, `wuerfe.js` |
| Zwei Spieler, Wuerfe | `bash /home/claude/regeltest/emu.sh`, dann `bash /home/claude/regeltest/w.sh normal verloren verwahl fehlt frueh alt` |
| Handel mit Abbruechen, zwei Geraete, Gast, Anfragen | `bash h.sh alle` und `bash g.sh alle` in regeltest |
| Zufalls-Tipper und 60 Tage im Zeitraffer | `NO_PROXY=f.test node affe.js 260` und `tage.js` in probe |
| Neue Texte uebersetzen | Zeile `Deutsch\|Englisch\|Polnisch\|Ukrainisch` in sprache/extra.txt, dann `python3 bau.py`, danach *.txt nach push/werkzeug/sprache kopieren |

Hochladen: `python3 push/werkzeug/anleitung.py`, `python3 push/werkzeug/version.py`, sichern, pushen, `sh push/werkzeug/seite.sh`.
docs/index.html und app/src/main/assets/index.html immer gleich aendern.

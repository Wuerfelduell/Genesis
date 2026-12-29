# Experimente durchführen und prüfen

Dieser Leitfaden beschreibt die Kommandozeile, Datenprodukte und Reproduktionsschritte. Zur Interpretation siehe [Messregeln](EMERGENZ.md), [Bericht](ERGEBNISSE.md) und [Grenzen](GRENZEN.md). Die automatisierte Forschung verwendet denselben stündlichen Schritt und denselben passiven Beobachter wie die Oberfläche.

## Voraussetzungen

Nach dem [Build](../README.md) liegt das Programm in `target/release/genesis` beziehungsweise `target/release/genesis.exe`. Die folgenden Beispiele schreiben `genesis` für dieses Programm. Im entpackten Windows-Paket in PowerShell stattdessen `.\GENESIS.exe` verwenden. Ab `--out` ein neues oder leeres Verzeichnis angeben. Frühere Versuchsordner werden nicht geleert. Die Forschungsprogramme brauchen nach dem Build kein Netz.

Für wiederholbare Untersuchungen die Git-Revision, Modellkennung, Auswertungskennung, Konfiguration, Seeds, Betriebssystem, Compiler, UTC-Startzeit und alle Eingriffe festhalten. Ergebnis-, Leistungs- und Fehlversuche getrennt halten. Für die Prüfung mit `scripts/*.py` genügt Python mit Standardbibliothek, hier getestet mit 3.15. Für die HTML-Berichte und Browserprüfungen siehe [AGENTS.md](../AGENTS.md).

## Einzelne Verläufe und Beobachtungen

```sh
genesis run --seed 42 --size 512 --population 100 --hours 168 --inspect 1
genesis run --legacy-math --seed 42 --hours 34 --inspect 18
genesis run --seed 7 --hours 1152 --set climate=-4 --set rainfall=0.7 --set communication=false --snapshots 24,48,168,1152 --sqlite --out runs/einzel
genesis verify --db runs/einzel/genesis.sqlite --replay
genesis serve --db runs/einzel/genesis.sqlite --port 0
```

- `run` verwendet standardmäßig 168 Stunden. `--config datei.json` lädt ein einzelnes Konfigurationsobjekt, `--set schlüssel=JSON` überschreibt nacheinander einzelne Felder. Explizite Schalter `--seed`, `--size` und `--population` folgen zuletzt. `--legacy-math` stellt das alte Rechenprofil ein. Alle Parameter stehen im [Vertrag](SCHNITTSTELLEN.md#2--parameter-und-größen).
- Die Konsolenausgabe enthält `summary,time,deaths,person,findings` als JSON. `--inspect ID` gibt die Akte eines am Ende lebenden Menschen aus. Bei verstorbenen Personen den früheren Zeitpunkt wählen oder `people.csv` und die Ereignisse auswerten.
- `--snapshots` mit durch Kommas getrennten positiven Stunden bis zum Ende setzt `--out` voraus. Ohne `--sqlite` sind dies reine Auswertungen. Mit `--sqlite` werden zusätzlich fortsetzbare, beschriftete Stände einschließlich des Endes und rotierender Automatikstände erzeugt. Weiterarbeiten an einer Kopie bewahrt das Forschungsarchiv.
- `probe --id 1 --seed 42 --size 512 --population 100` druckt die subjektive Ausgangswahrnehmung. `atlas --seed 42 --size 512 --hours 720 --out karte.html` erzeugt eine interaktive Karte nach 30 Tagen ohne Bevölkerung. Bei `atlas` einen freien Dateinamen wählen.
- `serve --db data/genesis.sqlite --port 8731 --no-open` startet nur auf dem lokalen PC ohne Browserstart. Ohne Unterbefehl wird `serve` mit Browserstart ausgeführt. `demo --address 127.0.0.1 --db runs/demo.sqlite --seed 2027 --minutes 5` zeigt eine gesonderte Beispielsitzung auf einer neuen Datei nur auf demselben Rechner. Der Befehl unterstützt auch eine zu diesem PC gehörige private Netzadresse mit 1–120 Minuten Laufzeit. Hinweise zur unverschlüsselten Ansicht stehen in [HANDY.md](HANDY.md).

## Versuchsplan mit Kontrollgruppe

```sh
genesis experiment --plan experiments/smoke.json --out runs/smoke --jobs 2
genesis verify --db runs/smoke/seed-42/Kontrolle/genesis.sqlite --world 1 --replay
python scripts/audit.py runs/smoke --deep --binary target/release/genesis.exe --out artifacts/audit-smoke.json
```

Der [Schnelltest](../experiments/smoke.json) verwendet vier Seeds, zwei Bedingungen, 96 × 96 Felder, 30 Bewohner und 240 Stunden. Seine acht kurzen Läufe prüfen die Werkzeuge. Sie zählen nicht zu den vier Forschungsreihen.

```json
{
  "title": "Gedächtnis und Wasser",
  "hours": 1152,
  "seeds": [41, 211, 1709, 9907],
  "base": {
    "arithmetic": "portable",
    "size": 256,
    "population": 100,
    "ranges": { "age": [18, 30] }
  },
  "groups": [
    { "name": "Kontrolle" },
    { "name": "KurzeErinnerung", "parameters": { "memory": 0.4 } }
  ],
  "snapshots": [24, 48, 168],
  "archive_first": true
}
```

Das Beispiel zeigt das Format. Es ist kein weiterer gemessener Versuch.

- `title,hours,seeds,groups` sind Pflichtfelder. Seeds sind eindeutige ganze Zahlen. Jeder Seed wird mit jeder Gruppe kombiniert. Die erste Gruppe ist die Referenz. Gruppennamen verwenden höchstens 60 ASCII-Buchstaben, Ziffern, Unterstriche oder Bindestriche und sind ohne Beachtung der Großschreibung eindeutig.
- `base` legt gemeinsame Eigenschaften fest. `parameters` überschreibt sie je Gruppe. Einzelne `ranges` werden feldweise ergänzt. Seed und Rechenprofil sind innerhalb der Gruppe gesperrt. `snapshots` gilt für alle Läufe. `archive_first:true` erzeugt nur für den ersten Seed der ersten Gruppe eine SQLite-Datenbank. Alle übrigen Auswertungen bleiben verfügbar.
- `--jobs N` steuert gleichzeitig laufende Welten, mindestens 1, Standard 1. Zwei bis vier Jobs sind ein praktikabler Einstieg auf dem getesteten Laptop. Die Fertigmeldungen dürfen in anderer Reihenfolge eintreffen. Der Zusammenbau der Tabellen folgt der Planreihenfolge. Einen unterbrochenen Batch in einem neuen Ordner wiederholen. Kein automatischer Neustart mit anderen Seeds.
- Experimentierbar sind unter anderem `population,size,resources,climate,rainfall,shore_bias,memory,communication,learning,inheritance,mutation,vision,hearing,planning`. Ein identischer Seed sichert bei gleichen Startbedingungen die gleiche Ausgangslage. Änderungen an Population, Raster und Ressourcengenerierung können schon vor der ersten Handlung Unterschiede erzeugen. Das Abschalten eines Handlungskanals kann die späteren Zufallsziehungen ändern.

## Dateien und Auswertungseinheit

| Pfad | Inhalt |
| --- | --- |
| `plan.json` | normalisierter Serienplan |
| `runs.csv` | eine Zeile pro Seed und Gruppe mit Kennzahlen und Weltabdruck |
| `estimates.csv` | Einzelgruppen und gepaarte Differenzen mit Stichprobengröße und Intervall |
| `study.json` | Plan, Versionen, `runs` und `estimates` für weitere Auswertung |
| `seed-N/GRUPPE/config.json` | tatsächlich verwendete Konfiguration |
| `founders.json` | Zustände der Gründer zu Stunde null |
| `days.csv` | Start, jedes Tagesende und gegebenenfalls der unvollständige letzte Tag |
| `people.csv` | je ein Lebenslauf pro Personenkennung einschließlich Verstorbener |
| `events.jsonl.gz` | ausgewählte Chronik, eine JSON-Zeile je Eintrag. Keine vollständige Aktionsspur |
| `snapshot-STUNDE.json` | angeforderte Beobachtung am Zwischenzeitpunkt |
| `result.json` | ausführliches Endergebnis einschließlich Lebensläufen, Paaren und Lernketten |
| `summary.json` | kompakter Endpunkt entsprechend einer Zeile aus `runs.csv` |
| `genesis.sqlite` | nur bei angeforderter Archivierung, enthält auch binäre Fortsetzungsstände |

Ab `config.json` liegen die Dateien im jeweiligen Laufordner. Bei einem `run` mit `--out` liegen sie direkt im Ausgabeordner. Cursor und Uhrzeiten in der Chronik sind getrennt, da viele Ereignisse in derselben Stunde möglich sind.

## Statistik

Die statistische Einheit ist ein unabhängiger Seed. Zu jeder Variante wird pro Seed **Variante minus erste Gruppe** gerechnet. `minus_group` bleibt in den unbereinigten Einzelgruppen leer. Vergleiche stützen sich auf Paare mit beiden Werten. Bei null Personenstunden sind Raten undefiniert und werden ausgelassen. In CSV steht dafür ein leeres Feld, in JSON `null`.

Die 17 Endpunkte sind `alive, restricted_hours, person_hours, births, deaths, highest_generation, trades, repeated_trade_pairs, joint, durable_joint_pairs, attacks, learned, communicated, later_practiced, extinct, joint_per_1000h, attacks_per_1000h`. `restricted_hours` ist die Stunde des Aussterbens oder bei weiterem Überleben das Beobachtungsende. Das ist eine begrenzte Beobachtungsdauer. Ein längeres Überleben jenseits der Grenze ist unbekannt. `extinct` ist ein Indikator mit Werten 0 oder 1. Die beiden Raten sind Ereignisse pro 1.000 Personenstunden.

`src/statistics.rs` berechnet Umfang, arithmetischen Mittelwert, Median und Spannweite sowie ab zwei Beobachtungen die Stichprobenstandardabweichung mit Nenner n − 1. Ab vier Werten erzeugt ein separater, fester Zufallsstrom 5.000 Stichproben mit Zurücklegen. Aus den sortierten Mittelwerten werden Rang 125 und 4.875 als deskriptives 95-%-Perzentilintervall ausgegeben. Im Vergleich werden ganze Seed-Differenzen gezogen. Die Vielzahl der Kennzahlen, kleine Seed-Mengen, gekoppelte Mechanismen und fehlende Korrektur für Mehrfachvergleiche verbieten starke Schlussfolgerungen aus einzelnen Intervallen. Insbesondere sind 100 Gründer eines Laufs keine 100 unabhängigen Wiederholungen.


## Die ersten vier Reihen wiederholen

Die Protokolle stehen in [VERSUCHSPLAN.md](VERSUCHSPLAN.md) und [FOLGEVERSUCHE.md](FOLGEVERSUCHE.md). Für vergleichbare Ausgangsbedingungen behalten die vier historischen Pläne `base.arithmetic="native"`. Für neue Untersuchungen grundsätzlich eine neue Plan-Datei verwenden. Das aktuelle Standardprofil `portable` hat eine eigene Modellkennung. Auf anderen Plattformen kann das historische Profil abweichen.

```sh
genesis experiment --plan experiments/01-first.json --out runs/e01 --jobs 1
genesis experiment --plan experiments/02-paired.json --out runs/e02 --jobs 3
genesis experiment --plan experiments/03-sight.json --out runs/e03 --jobs 3
genesis experiment --plan experiments/04-replication.json --out runs/e04 --jobs 3
genesis verify --db runs/e01/seed-42/Referenz/genesis.sqlite --replay
```

Die Serien dauern deutlich länger als der Schnelltest und benötigen je nach Ergebnis mehrere Gigabyte. `--jobs 1` ist ebenfalls möglich. Auf dem Referenzsystem lieferte die E01-Prüfung 18 Zustände, 4.801 Messpunkte, 130.750 Ereignisse und den im [Bericht](ERGEBNISSE.md) genannten Endabdruck. Ein einzelner Zahlenvergleich ersetzt keine Prüfung des Verlaufs.

### Rohdaten und unabhängige Kontrollen

Mit der Python-Standardbibliothek lassen sich die Bilanzgleichungen, Summen, Ereignisreihenfolgen, Vorverweise, ausgewählte Objektpfade und Ergebnisse der archivierten Welt zusätzlich zu den Rust-Tests prüfen. `--deep` liest die komprimierte Chronik vollständig. `--binary` ergänzt die nachträglich bestimmte Entfernung zu einer Trinkmöglichkeit über die Karte des Kerns. Das Verfahren ist im Bericht beschrieben.

Die folgenden PowerShell-Befehle gelten für einen neuen Reproduktionsordner beziehungsweise Klon mit den oben erstellten Reihen. `artifacts/belege` dient als Vergleichsziel, sodass bereits veröffentlichte Tabellen erhalten bleiben.

```powershell
New-Item -ItemType Directory -Force artifacts/belege | Out-Null
foreach ($reihe in "e01","e02","e03","e04") {
  python scripts/audit.py "runs/$reihe" --binary target/release/genesis.exe --deep --out "artifacts/audit-$reihe.json"
  if ($LASTEXITCODE) { throw "Prüfung fehlgeschlagen für $reihe" }
}
python scripts/evidence.py --out artifacts/belege
python scripts/excerpts.py --out artifacts/belege
cargo build --release --example visibility --locked
$lines = target/release/examples/visibility.exe experiments/03-sight.json
[IO.File]::WriteAllLines((Join-Path $PWD 'artifacts/belege/e03-sicht.csv'), [string[]]$lines, [Text.UTF8Encoding]::new($false))
cargo run --release --locked --example timeline -- artifacts/belege/e01-zeitpunkte.json
```

`scripts/evidence.py` verarbeitet die vier geprüften Serien. `scripts/excerpts.py` erstellt personenbezogene Belege und die Übersicht aller Aussterbefälle. `examples/visibility.rs` misst zu Beginn die subjektive Sicht auf Wasser. `examples/timeline.rs` wiederholt mit Profil 0.1.1 einen gesonderten Verlauf für die interaktive Fallstudie. Es vergleicht 4.801 Tagesstände mit den veröffentlichten fünf Kennzahlen und den Endabdruck mit dem unabhängig verglichenen portablen Referenzlauf. Die zusätzliche Stunde 34 liegt vor dem dokumentierten Tod von #18. Die Ausgabedatei muss neu sein.

Der interaktive Bericht verwendet `docs/daten/studie.json`, `docs/daten/e01-zeitpunkte.json` und die mit dem PC-Programm erzeugte Startkarte. Neue Daten zuerst separat prüfen und zuordnen. `npm run site` erzeugt auch `artifacts/GENESIS-Forschungsbericht.html`. Für einen reinen Neubau nach erfolgreichem PC-Build genügt `npm run report`. Den [Plattformvergleich](REPRODUZIERBARKEIT.md) getrennt ausführen. Die Wiederholungen und die 4.802 Prüfpunkte sind keine zusätzlichen unabhängigen Forschungsreihen.

## Leistung messen

```sh
genesis bench --populations 100,500,1000,5000,10000 --seed 42 --size 512 --hours 72 --repeats 5 --out runs/benchmark-neu
```

Der Befehl erzeugt `bench.csv` und `bench.json`. Jede Wiederholung läuft in einem eigenen Prozess einschließlich der Speicherprüfung. Auswerten mit den [Hinweisen zur Leistung](PERFORMANCE.md). Für einen historischen Zeitvergleich denselben Build, dieselbe Hardware und dasselbe Messprotokoll verwenden. Ein Lauf mit dem heutigen Standardmodell hat eine andere numerische Kennung als der erste Optimierungsvergleich. Leistungswiederholungen mit identischem Seed erhöhen nicht die Zahl unabhängiger Beobachtungen.

## Lokales Windows-Paket

Nach einem frischen `npm run site` unter Windows aus dem Projektordner bauen. Es werden Python, Git, Node und die Rust-Werkzeugkette benötigt. Wenn `strip.exe` vorhanden ist, entfernt der Paketbau Debugsymbole aus einer Kopie. Dateien aus vorhandenen Paketen werden nicht überschrieben.

```powershell
python scripts/package_windows.py --out artifacts/auslieferung --study runs/e01/seed-42/Referenz/genesis.sqlite
node scripts/test-package.mjs artifacts/auslieferung/GENESIS-Windows
```

Ohne `--study` entsteht ein schlankeres Paket ohne gespeichertes Beispiel und ohne `Experiment-ansehen.cmd`. Der Pakettest mit E01 erwartet die vollständige Ausgabe. Der Bau mit Beispiel führt eine konsistente SQLite-Sicherung durch, prüft den vollständigen Verlauf, vergleicht ihn mit dem Bericht und erstellt Ordner, ZIP, SHA-256-Datei und internes Manifest. Der Pakettest prüft die Einzeldateien, startet das Programm mit einer temporären Kopie, öffnet den lokalen Bericht und die Chronik, verzweigt den ersten Tag und kontrolliert den unveränderten Ausgangsstand. Der Standardbrowserstart der beiden Startdateien ist eine separate manuelle Prüfung.



## Getrennter Verlustversuch E05

Die [vorab festgelegte Untersuchung](VERLUSTVERSUCH.md) verwendet einen eigenen Befehl. Die drei Vergleichskopien pro Seed beginnen mit identischen Zuständen. Es gibt keine Änderung der bisherigen Studien oder der Standardwelt.

```sh
genesis loss --plan experiments/05-loss.json --out runs/e05
python scripts/audit_loss.py runs/e05 --binary target/release/genesis.exe --out artifacts/audit-e05.json
```

`loss` liest `title,base,seeds,selection_seed,after,hours`. `base` hat die Felder der normalen Weltkonfiguration und verwendet das portable Profil. `after` ist die gemeinsame Vorlaufdauer in Stunden. `hours` bezeichnet die darauf folgende Messdauer je Variante. `selection_seed` bestimmt zusammen mit dem jeweiligen Weltseed einen zusätzlichen Zufallsstrom für die Vergleichsperson. Die Gruppen sind Bestandteil des dokumentierten Protokolls. Alle Varianten eines Seeds werden nacheinander ausgeführt, der Vorlauf nur einmal.

- `plan.json`, `runs.csv`, `estimates.csv` und `study.json` enthalten die Parameter, drei Messzeilen je verwertbarem Seed, die gerichteten paarweisen Differenzen und alle ganz ausgeschlossenen Seeds mit Begründung.
- `seed-N/start.json` protokolliert Abzweigzeitpunkt, gemeinsamen Ausgangsabdruck, Profile mit Übungszählern und Auswahl. `prefix.jsonl.gz` enthält die unveränderte Vorgeschichte.
- In den Unterordnern `Kontrolle`, `Breite` und `Zufall` folgen `events.jsonl.gz` für den Messabschnitt, `hours.jsonl.gz` mit Zeilen `[Stunde, Lebende, vertretene Fertigkeiten]`, `summary.json` mit Kennzahlen des Messabschnitts und `result.json` mit dem gesamten Endzustand aus Sicht des Beobachters. Die Zwischenprotokolle sind Forschungsdaten und keine fortsetzbaren Stände.
- `missing_hours` ist die Summe der stündlichen Anzahlen fehlender ursprünglicher Handlungsarten. `exclusive` zählt die unmittelbar durch die Auswahl entfallenden Arten vor weiteren Modellhandlungen. `natural_deaths` schließt die Entnahme aus. Der Bilanzzähler `deaths` im vollständigen Ergebnis zählt dagegen alle Abgänge einschließlich `ExperimentalLoss`.
- Die unabhängige Prüfung liest sämtliche Stunden und Ereignisse, kontrolliert Auswahl, Gegenstände des Messvergleichs, Personenbilanz, Reihenfolge und Paarstatistik. Mit `--binary` erzeugt sie je verwertbarem Seed eine neue Kontrolle mit `run` in einem temporären Verzeichnis und vergleicht den Ergebnisinhalt und den Vorlaufabdruck. Der Test startet keinen Eingriff in einer vorhandenen Welt.

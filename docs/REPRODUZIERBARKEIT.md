# Vergleich von Windows und WebAssembly

**Modellstand 0.1.1.** Der Vergleich ist ein technischer Reproduktionstest. Für die Ergebnisanalyse zählen die 209 ursprünglichen Läufe mit `genesis-0.1.0`. Die Wiederholungen sind keine weiteren unabhängigen Seeds.

## Wie die Abweichung auffiel

**A ·** Ursprünglich nutzten der Tages- und Jahresgang `f32::sin`, die Gewichtung von Ortsangaben `f32::powf`. Diese Operationen können je Zielsystem unterschiedliche letzte Stellen liefern. Nach dem Wechsel zur mobilen Oberfläche wurden die Kurztests von 24 und 168 Stunden auf ein volles Jahrhundert erweitert. Ein eigener WebAssembly-Prozess lädt den gleichen Seed und speichert und lädt zwischen den Prüfpunkten seinen eigenen Zustand.

**B · Fehlgeschlagener Test.** Die ersten beiden Tests mit 512² Feldern und 100 Gründern waren bytegleich. In Stunde 5.760 stimmte der Abdruck nicht mehr überein. In der gespeicherten Alternativenliste steht für den Antrieb einer Bewegung zu Wasser in einem Build 0,34905382990837097 und im anderen 0,3490538001060486. Das war eine reale Abweichung des Zustands, obwohl die Zahl der Menschen übereinstimmte. Ein erneuter Vergleich berücksichtigte die vollständigen entpackten binären Zustände einschließlich des Beobachters, alle 130.750 Ereignisse und alle 4.800 Tagesenden.

| Modellstunde | Lebende | Abweichende Bytes in 0.1.0 | Abweichende Bytes in 0.1.1 |
|---:|---:|---:|---:|
| 0 | 100 | 0 | 0 |
| 24 | 100 | 0 | 0 |
| 168 | 45 | 0 | 0 |
| 1.152 | 38 | 0 | 0 |
| 5.760 | 27 | 6 | 0 |
| 11.520 | 31 | 0 | 0 |
| 28.800 | 25 | 1 | 0 |
| 57.600 | 13 | 3 | 0 |
| 86.400 | 10 | 2 | 0 |
| 115.200 | 5 | 2 | 0 |

[Originalmessung](daten/plattform-v1.json) · [Gegenprüfung](daten/plattform-v2.json). Die Spalten vergleichen jeweils Windows mit WebAssembly innerhalb derselben Version. Sie vergleichen keine zwei verschiedenen Speicherformate miteinander.

## Änderung der Rechenmethode

**A ·** Für neue Welten verwendet `Config.arithmetic = "portable"` seit 0.1.1 dieselbe Rust-Implementierung von Sinus und Potenz (`libm` 0.2.16 ohne Standardfeatures). Das neue binäre Format 2 kennzeichnet die Rechenmethode. In der kompatiblen Einstellung `"native"` bleiben das alte Verhalten, der binäre Aufbau und die alten Zustandsabdrücke erhalten. Bisherige lokale Datenbanken und Browserstände behalten dieses Modell auch beim Verzweigen. Ein Vergleich kann immer nur innerhalb eines Modells Gleichheit verlangen.

Die Pläne E01–E04 tragen inzwischen explizit `"base": { "arithmetic": "native" }`. Das hält die damalige Mathematik bei der erneuten Ausführung fest. Die ursprünglichen Pläne im Git-Verlauf bleiben zugänglich. Ein Einzellauf aus einer früheren unmarkierten Konfiguration benötigt `--legacy-math`. Das Dashboard erzeugt neue Welten mit 0.1.1. Die Weltübersicht zeigt die konkrete Kennung.

**B ·** Im neuen Vergleich waren alle zehn gespeicherten Zustände nach Entpacken bytegleich. In beiden Vergleichsreihen waren auch die Ereignisse und Tageswerte zwischen den Plattformen inhaltlich identisch. Bei einer erneuten nativen Ausführung mit 0.1.1 stimmten die Dateien `people.csv`, `days.csv`, `events.jsonl.gz` und `founders.json` mit der ursprünglichen E01-Reihe byteweise überein. Der Weltabdruck ändert sich schon durch die explizite Modellkennung. Das alte E01-Archiv konnte mit 0.1.1 nativ bis zum ursprünglichen Endabdruck wiederholt werden.

**C/D ·** Dieser Test beschreibt keine gesellschaftliche Entwicklung. Ein bestandener Rechenvergleich für Seed 42 ist keine Garantie für alle Prozessoren, Kompilierer, Eingabewerte und zukünftigen Bibliotheksversionen. Bereits eine kleine Rundungsdifferenz nahe einem Entscheidungsgrenzwert könnte bei einem anderen Seed zu ganz anderen Verläufen führen.

## Selbst prüfen

Nach `npm run site` im Projektverzeichnis ausführen. Für den Langvergleich wird Node mit `node:sqlite` benötigt. Diese beiden Aufrufe verwenden bereits vom Projekt angelegte Verzeichnisse als Quelle. Den ersten vorher durch E01 gemäß [Experimente](EXPERIMENTE.md) erzeugen. Das zweite Ziel muss neu oder leer sein.

```sh
node scripts/wasm-test.mjs
node scripts/compare-cores.mjs runs/e01/seed-42/Referenz artifacts/vergleich-alt.json
./target/release/genesis run --seed 42 --population 100 --hours 115200 --snapshots 24,168,1152,5760,11520,28800,57600,86400 --sqlite --out runs/portable-v1
node scripts/compare-cores.mjs runs/portable-v1 artifacts/vergleich-neu.json
```

`compare-cores.mjs` protokolliert die bekannten Abweichungen des alten Modells und fordert bei 0.1.1 für jede Probe bytegleiche Rohdaten. Die Referenz kommt aus den SQLite-Ständen. Die SHA-256-Spalten betreffen den kompletten Zustand nach Dekompression. `wasm_world` und `world_hash_native` betreffen nur die bincode-Serialisierung der Welt ohne Beobachter mit BLAKE3. Verglichen wird auch das vollständige Forschungs-JSON. Im Altvergleich sind nur der bereits gesondert erfasste Weltabdruck und das nachgetragene Konfigurationsfeld aus dem JSON-Vergleich ausgenommen.

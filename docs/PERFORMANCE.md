# Performance · Messreihe P01

Modell `genesis-0.1.0`. [25 Messungen vor der Optimierung](daten/benchmark-vorher.csv) · [25 Messungen danach](daten/benchmark.csv). Die folgenden Angaben gelten für diesen Rechner, diese Versionen und den beschriebenen Versuch.

## Messverfahren (A)

* Intel Core i7-8665U mit 1,90 GHz Basisangabe, acht logischen Prozessoren, 16 GB RAM, Windows 11 x86-64, Rust 1.101.0 mit GNU-Werkzeugkette. Release-Profil. Während der Vergleichsmessungen wurden keine Forschungsreihen und Kompilierungen parallel angestoßen. Keine Kontrolle über alle Hintergrunddienste, Takt, Temperatur und Fremdlast.
* Pro Anfangsgröße und Version fünf separate Prozesse mit identischem Seed 42, 512 × 512 Feldern, 72 simulierten Stunden. Die Ausgangsgröße ist keine feste Agentenzahl während des Laufs. Alle Regeln einschließlich Tod sind aktiv. Wiederholungen messen Laufzeitstreuung mit identischem Verhalten, keine biologische oder statistische Variation des Seeds.
* `src/benchmark.rs` startet für jede Messung ein neues Exemplar des Programms. Die Schleife misst reale Zeit und Prozess-CPU für Kern und Beobachter. Hardwarezähler werden nach zwölf Schritten und am Ende abgelesen. Unter Windows lag die beobachtete kleinste CPU-Zeitstufe bei 15,625 ms. Kleine Werte haben entsprechend geringe Auflösung.
* Die Messung schließt Welterzeugung, nachträgliche JSON-Serialisierung zur Größenmessung, Speichern, Laden, SQLite-Schreiben, Browser und Darstellung aus. Erzeugung und Zustandscodec werden separat gemessen. Die Spalte Weg bezeichnet die lokale Nachbarbewertung pro Bewegungsversuch. Das Verfahren berechnet keine globale Route. Die Kategorie Sozial misst die Ausführung entsprechender Handlungen. Kandidatenbildung und -wahl liegen in Entscheidung. Wahrnehmung hat eine eigene Zeit. Die Summe ist kleiner als die Laufzeit, da Körper, Umwelt, Speicherverwaltung und Analyse hinzukommen.
* Arbeitsspeicher ist der abgetastete physische Arbeitssatz des Prozesses nach der Erzeugung und in den Messblöcken. Kurze Spitzen können fehlen. Der Wert nach der Kompression ist separat. Größe des Stands meint komprimierte Zustandsdaten ohne Datenbankseiten, Metadaten und Chronik. Wachstum pro Tag ist die Länge unkomprimierter JSON-Ereignisse und Tageszusammenfassungen geteilt durch drei, ohne Indizes und Dateisystem. Die separate Endprüfung lädt jeden Stand und vergleicht den Zustandsabdruck.

```sh
cargo build --release --locked
./target/release/genesis bench --populations 100,500,1000,5000,10000 --seed 42 --size 512 --hours 72 --repeats 5 --out runs/benchmark-neu
```

Die Programme für den Vergleich stammen aus `78618ea` und `0b4e267`. `f790280` enthält die Optimierung. Zur Wiederholung getrennte Arbeitsverzeichnisse und leere Zielordner verwenden. Die Benutzeroberfläche muss für diese Kernmessung nicht laufen.

## Ergebnisse (B)

Mediane. Reale Sekunden im Nenner, Modellstunden im Zähler. Die Spannweite enthält alle fünf Messungen. „Lebend“ bezieht sich auf Stunde 72.

| Start | Lebend | h/s vorher | h/s nachher | Spanne nachher | Wandzeit ms | CPU ms | Spitze MiB | Nach Speichern MiB |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 48 | 2.162,9 | 2.221,3 | 1.668,2–2.379,3 | 32,4 | 31,3 | 23,3 | 24,6 |
| 500 | 287 | 676,8 | 708,6 | 670,1–717,2 | 101,6 | 109,4 | 27,4 | 29,1 |
| 1.000 | 591 | 293,7 | 312,7 | 301,2–328,5 | 230,3 | 218,8 | 33,0 | 35,7 |
| 5.000 | 2.945 | 36,4 | 42,0 | 41,6–42,3 | 1.714,9 | 1.687,5 | 78,8 | 86,7 |
| 10.000 | 5.925 | 13,8 | 17,1 | 16,1–17,2 | 4.213,5 | 4.078,1 | 133,4 | 147,1 |

| Start | Komprimierter Stand MiB | Speichern vorher ms | Speichern nachher ms | Laden nachher ms | Chronikeinträge | Verlauf KiB/Tag |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | 1,181 | 1.323,9 | 24,8 | 22,4 | 201 | 20,3 |
| 500 | 1,601 | 1.401,4 | 31,1 | 27,7 | 1.304 | 132,9 |
| 1.000 | 2,164 | 1.588,6 | 44,7 | 39,4 | 3.385 | 352,2 |
| 5.000 | 6,804 | 3.056,9 | 137,0 | 120,1 | 24.611 | 2.710,1 |
| 10.000 | 12,581 | 4.852,6 | 255,3 | 221,1 | 52.054 | 5.853,0 |

| Start | Wahrnehmung ms | Entscheidung ms | Weg ms | Sozial ms | µs/Entscheidung | µs/Weg | µs/Sozialversuch |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 4,8 | 4,3 | 0,118 | 0,082 | 1,017 | 0,192 | 0,406 |
| 500 | 28,9 | 28,6 | 0,605 | 1,716 | 1,243 | 0,180 | 0,465 |
| 1.000 | 68,7 | 70,4 | 1,242 | 5,582 | 1,501 | 0,189 | 0,517 |
| 5.000 | 592,8 | 512,0 | 6,769 | 79,660 | 2,124 | 0,197 | 0,870 |
| 10.000 | 1.759,6 | 1.161,1 | 17,159 | 182,399 | 2,386 | 0,198 | 0,933 |

### Optimierung und Gegenprüfung

**B ·** Beim Speichern verursachten sehr viele kleine Schreibvorgänge am Kompressor hohe Kosten. Ein 128-KiB-Puffer fasst diese Vorgänge zusammen. Auch das Lesen ist gepuffert. 10.000 Startpersonen benötigten beim Speichern im Median rund 255 statt 4.853 ms. Die physische Speicherbelegung war in der zweiten Messreihe um rund 14 MiB höher. Die Differenz ist teilweise schon direkt nach dem Aufbau sichtbar. Ihre Ursache wurde nicht isoliert.

**B ·** Bei 10.000 Personen benötigte die Wahrnehmung vorher 2.631,9 ms von 5.201,8 ms. Eine ganzzahlige Sichtlinienberechnung mit derselben Rundungsregel verringerte die gemessene Zeit auf 1.759,6 ms. Statt alle Kandidaten zu sortieren, ermittelt die Auswahl die besten vier unter Beibehaltung der ursprünglichen Reihenfolge bei Gleichstand. Der gesamte gemessene Durchsatz stieg um rund 23 %. Bei 100 Personen liegt die Differenz im Bereich der Laufzeitstreuung.

**B ·** Für jede Größe stimmten alle zehn Endabdrücke überein. Regressionstests vergleichen Sichtlinien und Verhalten mit und ohne Zeitmessung. Der 100-Jahre-Lauf E01 wurde erneut simuliert. Konfiguration, Gründer, Tages- und Personentabellen, komprimierte Chronik, Ergebnis und acht Auswertungsschnappschüsse waren bytegleich. Die Auswertung selbst ist kein Teil der Personenentscheidungen.

**C ·** Diese Messreihe untersucht Rechenkosten. Sie liefert keine eigenständigen Belege für gesellschaftliche Muster.

**D ·** Größere Startbestände bei fester Fläche erhöhen auch die lokale Dichte. Der Durchsatz ist deshalb keine isolierte Skalierungskurve der Agentenzahl. Die 72 Stunden mit vielen Todesfällen unterschätzen womöglich die Kosten einer länger stabilen großen Bevölkerung. Geteilte SQLite-Schreibzeit, Rendering, Temperaturbegrenzung des Rechners und mehrere laufende Welten können die beobachtete Geschwindigkeit senken. Für E01 belegte die eigentliche SQLite-Datei nach 4.800 Tagen 81.862.656 Bytes mit 18 Zuständen. Das kurzfristige Wachstum ist keine Langzeitprognose.

Als nächste Messungen sind konstante Startdichte bei variabler Fläche, Belastung durch große Netzwerkkomponenten, Zeit für Archivabfragen und parallele Schreibvorgänge sinnvoll. Für neue Optimierungen bleiben vollständige Wahrnehmung, Zufallsreihenfolge und Entscheidungen verbindlich. Werden sie geändert, beginnt eine neue Modellreihe.


## Nachmessung der ausgelieferten Rechenversion 0.1.1

**A ·** [25 weitere Einzelmessungen](daten/benchmark-011.csv) mit dem portablen Rechenprofil aus `911713a`, Seed 42 und denselben fünf Ausgangsgrößen, 72 Stunden und fünf unabhängigen Prozessen pro Größe. Der spätere E05-Zweig war nicht aktiv. Die zusätzliche Messung dient der Einordnung des veröffentlichten Modells. Die obige historische Vorher-Nachher-Reihe bleibt unverändert.

**B ·** Mediane der fünf Durchgänge. Speicher in MiB, Zeiten in ms. Die Chronikspalte enthält KiB pro Modelltag vor Kompression.

| Start | Lebend | h/s | CPU | Arbeitssatz | Stand | Wahrnehmung | Entscheidung | Weg | Sozial | Chronik |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 48 | 2.226,9 | 15,6 | 9,0 | 1,181 | 4,9 | 4,4 | 0,121 | 0,090 | 20,3 |
| 500 | 287 | 687,5 | 62,5 | 13,1 | 1,601 | 29,4 | 29,1 | 0,626 | 1,815 | 132,9 |
| 1.000 | 591 | 306,5 | 218,8 | 18,7 | 2,164 | 69,3 | 70,5 | 1,229 | 5,741 | 352,2 |
| 5.000 | 2.945 | 38,2 | 1.625,0 | 64,4 | 6,804 | 667,5 | 558,8 | 7,220 | 86,919 | 2.710,1 |
| 10.000 | 5.925 | 11,6 | 2.859,4 | 119,1 | 12,581 | 2.753,8 | 1.626,2 | 25,004 | 265,936 | 5.853,0 |

Die fünf Endabdrücke je Größe sind identisch. Für die früheren und aktuellen Profile stimmen bei den fünf Größen die Zahlen Lebender, Entscheidungen und Ereignisse überein. Das ist keine Prüfung jedes Zwischenzustands. Bei 10.000 Startpersonen schwankte der Durchsatz zwischen 6,82 und 13,33 h/s. Der Median der Wandzeit betrug dort 6.203 ms. Die Spalten für Teilschritte beruhen auf Wandzeiten und lassen sich nicht mit der Prozess-CPU addieren.

**B · Browser.** Nach dem Start aus dem lokalen statischen Build und Abschalten des Netzwerks rechnete Chrome im mobilen Testfenster die 115.200 Stunden der Fallstudie in einem Test einschließlich Laden in 122,6 s nach. Der Test erzeugte 20 Sicherungen und prüfte nach dem Neuladen Endabdruck, Ereigniszahl und einen frühen Abzweig. Das ist ein einzelner Desktop-Durchlauf mit Speicherzugriffen, keine Geräteprognose. Nachvollziehbar mit `node scripts/test-century.mjs` nach `npm run site`.

**D ·** Insbesondere bei 10.000 Personen sind Prozesszeit und Wandzeit deutlich verschieden. Zeitweise Systemlast und Temperatur sind nicht kontrolliert. Aus der Differenz zur älteren Messung lässt sich kein isolierter Einfluss der numerischen Bibliothek ableiten.

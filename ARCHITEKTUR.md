# Architektur von GENESIS

Stand 0.1.1 · [Verträge und Dateiformate](docs/SCHNITTSTELLEN.md) · [Modellannahmen](docs/GRUNDANNAHMEN.md) · [Reproduktionsprüfung](docs/REPRODUZIERBARKEIT.md)

## Ziel und Abhängigkeiten

Eine Welt ist ein vollständiges, wiederholbares Experiment mit eigenem Zustand. Die Forschungsfrage erfordert eine überprüfbare Grenze zwischen Handlungslogik und Beobachtung. Die Bibliothek in `src/lib.rs` enthält beide, mit einer gerichteten Abhängigkeit. Es gibt keinen externen KI-Dienst, keine gemeinsame Weltuhr, keine Konten und keine Telemetrie.

```mermaid
flowchart TD
    C[Konfiguration und Seed] --> W[World]
    W --> V[Räumlicher Index und subjektive Sicht]
    V --> D[Gedächtnis und Bewertungsfunktion]
    D --> I[Absichten]
    I --> P[Physische und soziale Ausführung]
    P --> W
    P --> T[Trace einer Stunde]
    W -->|nur lesen| O[Observer und Analysis]
    T --> O
    W --> S[State]
    O --> S
    S --> K[Codec und Ansichten]
    S --> R[Versuchsreihen und Exporte]
    K --> N[Engine und SQLite]
    K --> B[WebAssembly und IndexedDB]
    N --> H[Lokaler HTTP-Dienst]
    B --> U[TypeScript und Canvas]
    H --> U
```

Die Schleife im oberen Teil ist die einzige Schleife, die Individuen verändern darf. Die optionale Änderung von Parametern an einer Verzweigung ist ein Benutzereingriff mit eigenem Chronikeintrag. Der Beobachter darf auch dann keinen Handlungsanreiz erzeugen, wenn er ein Muster erkannt hat.

## ADR 01 · Ein Kern, zwei Laufzeitumgebungen

Rust mit einer Bibliothek und dem CLI-Programm `genesis` ermöglicht einen lokalen Prozess ohne Browser und die Übersetzung derselben Modellmodule für `wasm32-unknown-unknown`. Es gibt zwei unabhängige Träger.

| Aspekt | Programm auf dem PC | Statische Browserfassung |
|---|---|---|
| Ausführung | Betriebssystem-Thread je laufender Welt | eigener Web Worker und Wasm-Instanz je geöffneter Welt |
| Anfragen | lokaler HTTP-Dienst, JSON und Rasterbytes | gleichartige Aufrufe über Nachrichten und Wasm-Puffer |
| Speicherung | SQLite-Datei mit Transaktionen und WAL | IndexedDB je Website und Browserprofil |
| Laufzeit | solange der Prozess lebt, auch bei geschlossenem Tab | solange der Browser Rechenzeit gibt |
| Einsatz | dauerhafter Betrieb, große Studien, CLI und Prüfung | Mobilgerät, kleine Studien, Offline-Nutzung nach erstem Laden |
| Übergabe | lokale `.genesis.json`-Datei mit Nachrechnung | dasselbe Format, keine automatische Synchronisierung |

Die Oberfläche verwendet TypeScript mit geprüften Typen, DOM-Elemente, SVG-Symbole, Canvas 2D und lokal mitgelieferte Schriften. Die Kartenansicht braucht keine diskrete GPU. `ui/build.mjs` bündelt die UI mit esbuild. `build.rs` bettet die erzeugten Dateien ins Programm ein. Ohne Web-Build bleiben die CLI-Funktionen des Kerns kompilierbar. Der Server meldet fehlende UI-Dateien. Die GitHub-Pages-Ausgabe enthält einen WebAssembly-Kern und statische Dateien, keine Datenbank und keinen laufenden Dienst auf GitHub.

## ADR 02 · Die Welt ist die Einheit der Parallelität

`World` enthält Konfiguration, Stunde, Raster, sortierte Bevölkerung, Objekt- und Personenkennungen, Objekte am Boden, Geburten, Todesursachen, ggf. Aussterbestunde und eine eigene Zufallsfolge. In `Person` liegt zusätzlich ein persönlicher Generator. Jede Welt bekommt einen eigenen `Runtime` mit wiederverwendbaren Puffern und räumlichem Index. Aus dem Laufzeitobjekt darf nach dem Laden keine neue Information stammen. Neuaufbau muss dasselbe Verhalten ergeben wie Weiternutzung.

Ein einzelner Schritt läuft innerhalb einer Welt in definierter Reihenfolge. Parallelität zwischen Personen könnte den Ausgang eines Streits um das letzte Objekt von der Ausführungsreihenfolge des Betriebssystems abhängig machen. Deshalb läuft der Kern einer Welt sequenziell. Mehrere unabhängige Welten können gleichzeitig rechnen. Es gibt keine feste Zahl an Weltplätzen oder vorab reservierten Threads. Prozess-, Dateisystem-, Browser- und Speichergrenzen sowie der Aufwand der Weltenliste sind praktisch relevant.

* `Engine` ordnet IDs aktiven Sitzungen zu. Ein Sitzungsmutex schützt Zustand, noch ungeschriebene Ereignisse und Geschwindigkeit. Zu einer Welt existiert höchstens ein Rechenthread. Ein Pausenbefehl schreibt bei Bedarf einen Fortsetzungsstand. Ein pausierter, sauberer Zustand kann nach 45 Sekunden Inaktivität aus dem RAM fallen. Eine ältere Zeitreihe ist ohne Laden des Weltzustands lesbar.
* Ein gemeinsamer SQLite-Zugang serialisiert Schreibzugriffe. Die Kompression erfolgt vor der Transaktion. Für Zustandsänderungen gilt die Reihenfolge Befehlssperre, Sitzung, Datenbank. Die Pool-Sperre dient dem Anheften beziehungsweise Kopieren von Referenzen. Während der Bereinigung wird auf eine beschäftigte Sitzung nicht gewartet. Der Katalog liest seine Datenbankzeilen vor der Ergänzung der Live-Werte. Die Werte mehrerer Welten bilden keine atomare gemeinsame Uhrzeit.
* Ein exklusiver Beendigungsvorgang verhindert weitere Änderungen. Nur nach erfolgreicher Sicherung aller aktiven Welten setzt er das Schließsignal. Ein abgelehnter Schreibversuch lässt den ungespeicherten Zustand im Speicher. Die HTTP-Anwendung kann nach Behebung des Fehlers erneut speichern. Ein harter Prozessabbruch verliert die Zeit seit der letzten erfolgreichen Transaktion.
* Im Browser hat jeder Worker genau eine Warteschlange für Zeitgeber und Befehle. Die nächste Mutation folgt nach Bestätigung einer laufenden Speicherung. Wenn verfügbar, sperrt Web Locks ein zweites schreibendes Fenster aus. Eine Transaktion prüft zusätzlich die bisher neueste Stand-ID. Bei Überschreitung der Speicherquote stoppt die betroffene Welt. Bei Verlust des Tabs vor der Bestätigung ist nur der letzte bestätigte Stand gesichert.

## ADR 03 · Diskrete Zeit und begrenzte Beobachtung

Ein Schritt entspricht einer Stunde. `World::step(&mut Runtime)` ist ohne Beobachter nutzbar. `State::step(&mut Runtime, &mut Buffer)` führt denselben Schritt aus und wertet danach das Ergebnis aus.

1. Stunde erhöhen und den Kalender bestimmen. Die Ökologie bearbeitet ein Vierundzwanzigstel des Rasters. Ohne Bevölkerung läuft sie weiter.
2. Körper, Temperatur und Alter aktualisieren. Todesfälle, anstehende Geburten und Betreuung werden nach den Modellregeln behandelt.
3. `Spatial` fasst Positionen in Blöcken von 8 × 8 Feldern zusammen. Der Index enthält reduzierte Signale. Individuelle Sicht, Blockaden, Aufmerksamkeit und indirekte Geräusche gelten weiterhin.
4. Gedächtnis und Kontakte verfallen zeitlich versetzt über den Tag. Nur wer die eigene `next_tick` erreicht hat, erhält eine neue Entscheidung. Die Entscheidung sieht die Person, ihre subjektive Sicht, den Kalender und Parameter. Sie erhält keine globale Terrain- oder Bevölkerungsreferenz.
5. Die Menschen bewerten realisierbare Handlungen auf derselben Beobachtungsbasis. Die Ausführung wird mit dem Zufallsstrom der Welt gemischt. Der physische Vollzug prüft die tatsächliche Reichweite, Gegenstände und verfügbaren Mengen erneut. Fehler kosten Zeit. Die letzten Entscheidungen, ihre Alternativen und Rückmeldungen bleiben begrenzt gespeichert.
6. `Trace` sammelt die Fakten dieser Stunde. `Observer` aktualisiert Lebensläufe, Zähler, Ortswerte, Chronik und Tageswerte. `Analysis` erkennt statistische Muster. Danach darf der Laufzeitpuffer wiederverwendet werden.

Die Welt ist ein hybrides Zeitschrittmodell mit zeitgesteuerten Aktionen und ereignisgetriebener Auswertung. Es gibt keinen vollständigen Ereigniskalender, der die stündliche Körperaktualisierung überspringt. Die Rendering-Schleife darf weder Ticks auslösen noch Zufallszahlen konsumieren. Bewegungsinterpolation ist rein grafisch.

## ADR 04 · Speichern, Verzweigen und Wiederholen

Der persistierbare `State` besteht aus `World` und `Observer`. Er enthält alle persönlichen Gedächtnisse und Zufallszustände, die kumulierten Zähler und den Auswertungszustand. Die nur seit der letzten Speicherung angefallenen Ereignisse und Tagesmessungen stehen im `Buffer`. Ältere Reihen liegen außerhalb des Zustands in der Datenbank. Ohne diese Trennung würde jeder weitere Speicherstand die ganze Chronik enthalten.

* `Packed::encode` serialisiert mit bincode, puffert in 128-KiB-Blöcken, komprimiert mit zlib und erzeugt eine BLAKE3-Prüfsumme der gespeicherten Bytes. Das ist eine Korruptionsprüfung. Fremde Dateien werden dadurch nicht vertrauenswürdig. Eingaben aus dem Netz dürfen nicht direkt als binärer Zustand deserialisiert werden.
* `Store::checkpoint` legt die neue Sicherung an, schreibt Chronik, Tageswerte und Katalog in derselben Transaktion und bestätigt erst danach den Puffer. Automatische Stände rotieren bis acht. Zusätzlich bleiben der letzte Fortsetzungsstand, der Ausgangszustand und sämtliche manuellen Stände erhalten. Simulationen starten nach Öffnen des Programms pausiert.
* Beim Verzweigen wird der gewählte Stand geladen. Die neue Welt erhält eine eigene Kopie der Vorgeschichte bis einschließlich dieser Stunde und ihren eigenen Ausgangsstand. Nur Parameter aus der Liste von `codec::intervene` sind änderbar. Ein Eingriff wirkt ab dem nächsten Simulationsschritt auf den vorhandenen Zustand. Eine geänderte Ressourcendichte erzeugt kein neues Terrain. Die Vorräte entwickeln sich mit geänderten Regeln weiter. Aus dem Ursprungszweig werden keine späteren Ereignisse kopiert.
* Die Rechenmethode gehört zur Modellversion. In 0.1.1 schreiben neue Welten Format 2. Die Kompatibilitätsschicht erhält bestehende Format-1-Welten. Bei jeder inkompatiblen Änderung sind Migration oder explizite Ablehnung und ein Wiederholungstest vorgeschrieben. Siehe [Reproduktionsprüfung](docs/REPRODUZIERBARKEIT.md).
* Zwischen Browser und Programm übergibt `ui/transfer.ts` die Ausgangskonfiguration, Parametereingriffe mit Zeiten und Zeitpunkte benannter Stände als überprüfbaren Laufplan. Das Ziel erzeugt neue Welten und prüft Stunde, Ereigniszahl, Modell und Weltabdruck. Es überschreibt keinen vorhandenen Stand. Das Verfahren ist platzsparend und kostet bei der Übernahme die Rechenzeit des Verlaufs. Die eigene Bibliothek mit allen Welten und beliebigen früheren Automatikständen sichert man auf dem PC separat, indem man bei beendetem Dienst die Datenbank kopiert.

## ADR 05 · Beobachtung und Auswertung

`Fact` steht für ein tatsächlich aufgetretenes Ereignis. Ein `Activity`-Datensatz beschreibt einen Ausführungsversuch. Der Beobachter wertet den Stundenpuffer direkt aus. `Entry` ist die verdichtete Chronik mit stabiler Nummer, Zeit, Ort, Verweisen und optionalen Unsicherheiten. `Summary` ist ein Messpunkt, `Report` eine Differenz zweier Messpunkte mit Ursachen und Erstbeobachtungen im Zeitfenster. Grafiken können ausgedünnt dargestellt sein. Berichte rechnen mit den exakten Grenzwerten.

Musterprüfungen in `analysis.rs` verwenden beobachtete Kontakte, zeitliche Folgen und tatsächliche Ausführungen. Die Zähler kennen keine Absichten. Auf eine gemessene Wiederholung folgt keine Benennung als Rolle oder Amt. Auswertungskriterien und Ausschlüsse haben mit `detectors-1` eine eigene Kennung. Neue Detektoren müssen mit Negativfällen getestet und in [EMERGENZ.md](docs/EMERGENZ.md) beschrieben werden. Bei fehlenden Rohdaten können nachträgliche Detektoren einen neuen Lauf erfordern.

## ADR 06 · Lokaler Betrieb und Mobilzugang

Der lokale Dienst bindet sich standardmäßig nur an `127.0.0.1`. Die Anwendung öffnet genau die vom Programm ausgegebene Adresse. `Host`, wenn vorhanden `Origin`, Inhaltstyp und eigener Anfrageheader werden geprüft. Es gibt keinen CORS-Zugriff. Das Programm hält eine Dateisperre gegen paralleles Öffnen derselben Datenbank durch zwei GENESIS-Server. Eine Web-App mit Zugriff auf das Benutzerkonto oder ein lokal ausgeführtes Programm liegt außerhalb dieses Schutzmodells.

Der optionale kurzlebige Lesezugang in `phone.rs` erfordert eine Aktion am PC. Es gelten ein separates zufälliges Geheimnis, Bindung an eine explizit gewählte private IPv4-Adresse, Teilnetzprüfung, Ablaufzeit, Weltfilter und eine serverseitige Liste zulässiger Leseoperationen. HTTP ist unverschlüsselt. Diese Funktion ist nur für ein vertrautes lokales Netz geeignet. Im öffentlichen Build ist sie deaktiviert. Für unterwegs läuft das Modell auf dem Mobilgerät selbst.

`scripts/site.mjs` erzeugt die statischen Dateien. Der Service Worker setzt eine inhaltsabhängige Versionskennung ein und lädt die genau dazugehörigen Dateien. Er lässt vorhandenen Tabs ihren bisherigen Stand. Nach deren Schließen kann die neue Version aktiviert werden. Alte statische Caches dieses Projektpfads werden dann bereinigt. Der Weltenspeicher in IndexedDB bleibt davon getrennt. Es werden keine Welten an GitHub gesendet.

## Wo werden Änderungen vorgenommen?

| Aufgabe | Zuständige Dateien | Zu prüfende Grenze |
|---|---|---|
| Parameter und Zufall | `src/config.rs`, `rng.rs`, `ui/forms.ts` | Standardwerte, zulässige Bereiche, ursprüngliche Seeds |
| Gelände und Stoffwechsel | `terrain.rs`, `person.rs`, `world.rs` | Ökologie ohne Menschen, Körper vor Entscheidung |
| Wissen und Handlungen | `sense.rs`, `memory.rs`, `decision.rs` | kein globales Wissen, Kosten und Alternativen |
| Interaktion, Objekte, Nachwuchs | `social.rs`, `material.rs`, `generations.rs` | Objektidentität, Reaktion des Gegenübers, Trennung von Genen und Wissen |
| Fakten, Chronik und Sprache | `facts.rs`, `observer.rs`, `language.rs`, `analysis.rs` | Messungen dürfen keine Handlung beeinflussen |
| Speichern und Verschieben | `codec.rs`, `storage.rs`, `schema.sql`, `verify.rs`, `ui/browser-db.ts`, `ui/transfer.ts` | Laden alter Stände, Transaktionsabbruch, Verzweigung |
| Träger und Transport | `engine.rs`, `api.rs`, `server.rs`, `phone.rs`, `view.rs`, `browser.rs`, `ui/worker.ts`, `ui/browser-client.ts` | gleicher Kern, explizite Zugriffsrechte, sauberes Beenden |
| Desktop- und Mobilansicht | `ui/app.ts`, `dashboard.ts`, `model.ts`, `panels.ts`, `details.ts`, `icons.ts`, `map.ts`, `terrain.ts`, `charts.ts`, `atlas.ts`, `style.css` | beobachtete Werte, Kamera, Tastatur und Touch |
| Studien und Bericht | `main.rs`, `experiment.rs`, `statistics.rs`, `research.rs`, `benchmark.rs`, `scripts/`, `examples/visibility.rs`, `ui/report*.ts`, `ui/evidence.ts` | Paarung, Zensierung, Nachvollziehbarkeit und negative Ergebnisse |

Pfadlose Rust-Dateien in der Tabelle liegen in `src/`, TypeScript- und CSS-Dateien in `ui/`. Abhängigkeiten sind mit `Cargo.lock` und `package-lock.json` festgelegt. Weitere Regeln stehen in [AGENTS.md](AGENTS.md).


## ADR 07 · Nachrechenbare Fallstudie und Versionsgrenzen

Der Bericht zeigt archivierte Beobachtungen aus 0.1.0. Der Weg von einer Grafik zurück zur Simulation verwendet getrennte Referenzwerte aus Modell 0.1.1. `examples/timeline.rs` simuliert die Referenz von Anfang an mit dem portablen Profil. Es prüft die fünf Tagesreihen gegen `docs/daten/studie.json` und das Ende gegen den mit WebAssembly verglichenen Abdruck. Die resultierende `docs/daten/e01-zeitpunkte.json` enthält nur Konfiguration und Zeilen `[Stunde, Lebende, Ereigniszahl, Weltabdruck]`. `ui/case.ts` übersetzt einen zulässigen Zeitpunkt in eine gewöhnliche Übertragungsdatei.

`#e01/34` öffnet eine Vorschau. Erst nach Bestätigung entsteht ein neuer Lauf. Die für diese Ansicht ausgewählte Person 18 ist eine Kameraeinstellung nach erfolgreicher Prüfung. Das Modell verarbeitet weder den erwarteten Bestand noch eine Vorgabe zu ihrem Verhalten. Es folgt bei allen Zeitpunkten denselben Schritten wie andere Welten. Die Datei enthält keine Rückspielanweisungen für einzelne Aktionen. Über `#bericht` bleibt die Anwendung mit ihren Workern geladen. Das eingebettete Dokument zeigt ausschließlich den öffentlichen Beispielbericht.

## ADR 08 · Kontrollierter Verlustversuch außerhalb des Regelbetriebs

`src/loss.rs` ist ein ausschließlich nativer Forschungseinstieg mit eigenem Plan `loss-1`. Er berechnet einen gemeinsamen Vorlauf und kopiert den Zustand für jede Vergleichsgruppe. Die Auswahl der beiden Personen liest die momentan verfügbaren Fertigkeiten der Ausgangswelt und eine eigene, vom Weltgenerator getrennte Zufallsfolge. Sie verwendet keine späteren Konsequenzen und keine Mustererkennung. Die Kontrollgruppe benutzt denselben `State::step` wie der gewöhnliche Lauf.

Nur in den ausdrücklich gewählten Interventionskopien entfernt der Forschungsbefehl eine Person vor der ersten Folgestunde. Das Inventar bleibt auf dem Feld. Der reguläre Schritt berechnet die übrige Welt. Die experimentelle Entnahme wird als erstes Ereignis dieser Stunde in die Beobachtung eingefügt und mit `Cause::ExperimentalLoss` und dem deutschen Typ `Eingriff` gekennzeichnet. Die neue Variante steht am Ende der Enumeration, um vorhandene Binärwerte beizubehalten. Die Auswertung trennt natürliche Todesfälle und Eingriff. Es gibt keinen Befehl für eine Entnahme im Dashboard oder in der regulären Weltlogik.

Die getrennten Forschungsexporte enthalten die gemeinsame Vorgeschichte, die Ereignisse nach der Verzweigung und je Stunde die vertretenen Handlungsarten. `scripts/audit_loss.py` prüft die Auswahl und die Endpunkte aus den Rohdaten, berechnet die Statistik erneut und kann jede unangetastete Kontrolle über das gewöhnliche CLI wiederholen. Die Dateien werden als Versuchsausgabe behandelt. Die allgemeine Übertragungsdatei kennt keine Entnahmen und importiert ausschließlich Verläufe aus normalen Welten.

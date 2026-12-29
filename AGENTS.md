# Zusammenarbeit an GENESIS

Diese Regeln gelten für Codex, Claude Code und menschliche Beiträge.

* Die Forschungsfrage hat Vorrang. Keine Ziele wie Staaten, Rollen, Tauschmittel, Gruppengründungen, historische Skripte oder Rettungsmechanismen in die Entscheidungslogik einbauen.
* Der Kern hat keinen Zugriff auf UI, Forschungsberichte, Detektoren oder die Uhr des Computers. Jeder Zufallsstrom und jede wirksame Änderung gehören zum reproduzierbaren Zustand. Keine Hash-Iterationsreihenfolge für Entscheidungen.
* Wahrnehmung und Kommunikation sind die einzige Schnittstelle zwischen externen Fakten und Überzeugungen. Die Ausführung darf physikalische Voraussetzungen prüfen. Ohne beobachtbaren Kanal darf Wissen nicht zwischen Personen fließen.
* Neue Mechanik mit Annahmen, Parametern, Verlustfällen und Tests dokumentieren. Datenformat, Analyse- und Modellversion bei inkompatiblen Änderungen anheben. Änderungen an Verhalten getrennt von Optimierungen ausweisen und Versuchsreihen nicht vermischen.
* Ausführliche Schnittstellen in ARCHITEKTUR.md und docs/. UI-Texte auf Deutsch. Keine personenbezogenen Dateien, Weltstände oder Abhängigkeiten einchecken. Kuratierte Versuchsdaten sind mit Protokoll und Reproduktionsbefehl zulässig.
* Vor Übergabe mindestens `npm ci`, `npm run build`, `cargo fmt --check`, `cargo test --release` ausführen. Für UI-Änderungen auch übliche Desktop- und Mobilgrößen im Browser testen.
* Projektstand aktualisieren. Beobachtungen immer als A (programmiert), B (Folge), C (Muster) oder D (Hypothese) kennzeichnen. Negative Ergebnisse erhalten.


## Arbeitsweise für gemeinsame Änderungen

1. `git status -sb` und aktuelle Zweige prüfen. Änderungen anderer Mitwirkender respektieren. Bei neueren Commits auf `origin/main` zuerst einlesen, den betroffenen Bereich prüfen und ohne erzwungenes Überschreiben integrieren. Quellcode, Protokolle und geprüfte Belege liegen auf `main`. Der getrennte Zweig `gh-pages` enthält ausschließlich die statische Ausgabe.
2. [Projektstand](docs/PROJEKTSTAND.md), [Architektur](ARCHITEKTUR.md) und [Verträge](docs/SCHNITTSTELLEN.md) lesen. Für die eigenen Module zusätzlich [Grundannahmen](docs/GRUNDANNAHMEN.md), [Detektoren](docs/EMERGENZ.md) oder [Versuchsleitfaden](docs/EXPERIMENTE.md) heranziehen. Bei einer offenen Forschungsfrage zunächst Zielgröße, Gegenprobe, Seeds, Abbruch- und Ausschlussregeln festhalten.
3. Kleine ausführbare Änderungen abgrenzen. Änderungen der Verhaltensregeln brauchen eine neue Modellkennung, Messregeln eine Auswertungskennung, inkompatible Sicherungen ein Format mit Lese- oder Migrationsweg. `Config` ist das erste Feld von `World`. Bei bincode sind Feld- und Variantenreihenfolgen relevant. Prüfsummen alter Stände müssen nachprüfbar bleiben. Neue Experimente nie aus alten Ergebnissen rekonstruieren, wenn die Rohdaten fehlen.
4. Eine neue Aktion betrifft typischerweise `person.rs`, `decision.rs`, ihre tatsächliche Auflösung, `facts.rs`, die Beobachtung und die Anzeigen in `language.rs` und `ui/model.ts`. Bewusst festhalten, was eine Person wissen darf und welche Voraussetzungen bei der Ausführung noch scheitern können. Keine Kenntnis aus Ergebnisdaten oder Kameraauswahl. Vor beobachtbaren Schwellen Positiv- und Negativfälle testen.
5. Die Bibliothek muss ohne Grafik sowie nativ und für WebAssembly funktionieren. Datei-, SQLite-, Netzwerk- und CPU-Messcode gehört ausschließlich in native Module. Bei Befehlsänderungen `src/api.rs`, `src/view.rs`, `src/browser.rs`, `ui/browser-client.ts`, `ui/worker.ts` und die Rechte in `src/phone.rs` prüfen. Neue Befehle sind nicht automatisch für Gäste zugelassen.
6. Bei Fehlern die fehlgeschlagene Kontrolle mit Ursache und Korrektur dokumentieren. Eine neue Messreihe getrennt ausweisen. Zustandsdaten aus `runs/`, `artifacts/` und `data/` sind lokal. Eine bewusst veröffentlichte, lesbare Versuchsbeschreibung mit Seed und Prüfsumme ist etwas anderes als eine persönliche Bibliothek oder ein binärer Spielstand.

## Überprüfung

Rust 2024, npm mit Lockfile, esbuild und TypeScript. Die Quellformate für UI und Browsertests legt Prettier fest. Rust Stable plus `wasm32-unknown-unknown`, ein C-Compiler für SQLite, Node und ein installierter Chrome werden für die volle Prüfung benötigt. Unter PowerShell bei Bedarf `npm.cmd` aufrufen. Installierte Browser und die Auslieferungsdateien unter `artifacts/` werden nicht eingecheckt.

```sh
npm ci
rustup target add wasm32-unknown-unknown
npm run site
npm run format:check
cargo fmt --check
cargo clippy --release --all-targets --locked -- -D warnings
cargo clippy --release --target wasm32-unknown-unknown --lib --locked -- -D warnings
cargo test --release --locked
npm test
npm run test:site
```

- `npm run build` prüft TypeScript und erstellt `ui/dist`. Vor PC-Tests danach ein neues `cargo build --release --locked` erzeugen. Das Programm bindet das Frontend beim Kompilieren ein. `npm run site` bündelt zusätzlich Bericht und WebAssembly. Für Änderungen an Browsercode die passende Ausgabe neu bauen.
- `npm test` verwendet temporäre SQLite-Daten und den lokalen Dienst. `npm run test:site` prüft den Worker, das mobile Frontend, die Offline-Datei, Geräteaustausch und den Einstieg aus dem Forschungsbericht. `GENESIS_BROWSER=msedge` wählt den Edge-Kanal. Für WebKit mit installiertem Playwright-WebKit die Skripte `test-site.mjs`, `test-transfer.mjs`, `test-case.mjs` oder `test-century.mjs` einzeln mit `GENESIS_BROWSER=webkit` ausführen. `GENESIS_BIN` kann für die entsprechenden Skripte auf einen alternativen vertrauenswürdigen nativen Build zeigen.
- `node scripts/test-upgrade.mjs` verwendet die veröffentlichte Erstfassung aus `3f30f61` und setzt die Git-Historie von `gh-pages` voraus. Der Test wechselt die Version bei geöffnetem Tab, öffnet eine alte Welt im neuen Build und prüft das Offline-Laden. `node scripts/test-century.mjs` prüft länger laufend die komplette Browserwiederholung bis Stunde 115.200. `node scripts/test-transfer.mjs experiments/prometheus/Prometheus.genesis.json` prüft zusätzlich einen getrennt beigesteuerten, vertrauenswürdigen Verlauf.
- `node scripts/test-site.mjs https://wuerfelduell.github.io/Genesis/` und `node scripts/test-case.mjs https://wuerfelduell.github.io/Genesis/` prüfen eine bereits ausgelieferte Version in isolierten Profilen. `node scripts/test-package.mjs PFAD` benötigt das Windows-Paket mit E01. Die Startdateien werden mit deaktiviertem Standardbrowserstart in einer temporären Kopie gestartet.
- Bei Kern-, Konfigurations- und Formatänderungen den [langen Plattformvergleich](docs/REPRODUZIERBARKEIT.md) und `verify --replay` mit einer Kopie eines älteren Archivs ausführen. Für Leistungstests Hintergrundlast vermeiden und Messprotokoll dazuschreiben. Aufbereiteten Daten und Berichten die zugehörigen Eingaben und Gegenproben zuordnen.

## Statische Auslieferung

Die Website ist eine optionale Auslieferungsform für dieselben lokalen Berechnungen. Zur ausdrücklich gewünschten Veröffentlichung den frisch geprüften Inhalt aus `artifacts/site` in einem separaten, sauberen Arbeitsverzeichnis des Zweigs `gh-pages` abgleichen. Nur `index.html`, `app.js`, `app.css`, `genesis.wasm`, `worker.js`, `sw.js`, `lizenzen.txt`, `bericht/index.html` und `.nojekyll` ausliefern. Keine Datenbanken, Arbeitsverzeichnisse, Konfigurationen des Rechners oder Zugangsdaten übertragen. Die inhaltsabhängige Versionskennung und der Service Worker müssen zusammenpassen. Nach einer Veröffentlichung den tatsächlichen Build im HTML und das Online- und Offlineverhalten prüfen.

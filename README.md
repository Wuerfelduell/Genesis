# GENESIS – The Emergence Project

Lokale Forschungsumgebung für agentenbasierte Welten. Die Kernfrage ist, welche sozialen Muster aus begrenzter Wahrnehmung, individuellen Entscheidungen und materiellen Konsequenzen entstehen.

## Lokal starten

Mit aktuellem Rust Stable, einem C-Compiler für SQLite und Node.js samt npm im Projektordner ausführen.

```sh
npm ci
npm run build
cargo build --release --locked
cargo run --release -- serve
```

Der Dienst bindet sich an `127.0.0.1:8731` und öffnet den Standardbrowser. Über **Neue Welt** eine Welt anlegen. Die Simulation startet pausiert. Die Geschwindigkeitsstufe legt das Ziel in Modellstunden pro Echtsekunde fest. Leertaste für Start und Pause. Maus, Touch oder Pfeiltasten zum Bewegen, Mausrad oder Plus und Minus zum Zoomen. Eine Person anklicken oder in der Personenliste auswählen. Jede laufende Welt hat einen eigenen Thread.

**Speichern und beenden** auf der Startseite oder Strg+C im Terminal sichert alle aktiven Welten. Das Schließen eines Tabs lässt Simulationen weiterlaufen. Die Datenbank liegt standardmäßig im Arbeitsverzeichnis unter `data/genesis.sqlite`. Über `serve --db anderer-ort.sqlite --port 0 --no-open` lassen sich Ort, freier Port und Browserstart steuern.

## Ohne Grafik

```sh
cargo run --release -- run --seed 42 --size 512 --population 100 --hours 168 --inspect 1
cargo run --release -- probe --seed 42 --id 1
cargo run --release -- atlas --seed 42 --size 512 --out Atlas.html
```

Die exportierte HTML-Datei enthält die vollständige interaktive Karte. Die Option `--hours 720` simuliert zuerst 30 Tage Ökologie ohne Bewohner. Für `run` und `probe` ist kein Web-Build notwendig.

## Tests

```sh
cargo fmt --check
cargo test --release --locked
npm test
```

Die Browsertests verwenden den lokalen Release-Build und ein eigenes temporäres Datenverzeichnis. Standardmäßig steuern sie einen installierten Chrome an. Mit `GENESIS_BROWSER=msedge` ist Edge möglich.

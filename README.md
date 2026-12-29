# GENESIS – The Emergence Project

Lokale Forschungsumgebung für agentenbasierte Welten. Die Kernfrage ist, welche sozialen Muster aus begrenzter Wahrnehmung, individuellen Entscheidungen und materiellen Konsequenzen entstehen.

## Etappe 1 – Gelände

Mit aktuellem Rust Stable, einem C-Compiler für SQLite und Node.js samt npm im Projektordner ausführen.

```sh
npm ci
npm run build
cargo test --release
cargo run --release -- atlas --seed 42 --size 512 --out Atlas.html
```

Die exportierte HTML-Datei enthält die vollständige Karte. Maus oder Touch zum Bewegen und Zoomen, Klick für Felddaten. Die Option `--hours 720` simuliert zuerst 30 Tage Ökologie ohne Bewohner.

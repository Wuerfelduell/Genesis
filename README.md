# GENESIS – The Emergence Project

[**Simulation im Browser starten**](https://wuerfelduell.github.io/Genesis/) · [Forschungsbericht öffnen](https://wuerfelduell.github.io/Genesis/bericht/) · [Anleitung fürs Handy](docs/HANDY.md) · [Tag 1](docs/TAG_01.md) · [Projektstand](docs/PROJEKTSTAND.md)

GENESIS ist eine deutschsprachige, lokal rechnende Forschungsumgebung für künstliches Leben. Wer überlebt, wenn Menschen nur einen Ausschnitt der Welt kennen? Welche Beziehungen bestehen über viele Tage hinweg? Geht eine Fertigkeit verloren, wenn ihr letzter Träger stirbt?

Der Rust-Kern simuliert eine sich verändernde Umwelt und einzelne Menschen. Er kennt Bedürfnisse, physische Gegenstände und begrenzte Handlungsmöglichkeiten. Es gibt keine Ämter, Berufe, Geldwerte, Siedlungsgründungen oder vorgegebenen gesellschaftlichen Entwicklungsstufen. Ein getrennter Beobachter prüft, welche Muster sich im Verlauf tatsächlich zeigen.

![Das Observatorium zeigt eine Insel mit Bewohnern und den Zustand der Welt](docs/bilder/observatorium.png)

## In einer Minute anfangen

1. Im [Browser](https://wuerfelduell.github.io/Genesis/) **Sofort beobachten** wählen. Das startet eine neue Welt mit Seed 42, 100 Personen und 512 × 512 Feldern. **Neue Welt** öffnet die vollständigen Einstellungen und startet pausiert.
2. Zoomen, eine Person auswählen und ihre letzten Entscheidungen samt Alternativen lesen. Die Personenliste öffnet sich über die Bevölkerungszahl. Verfolge eine Person mit der Kamera oder untersuche ein Feld. Die Informationen der Beobachteroberfläche sind den Bewohnern nicht automatisch bekannt.
3. Pausieren, im Menü **Stände** einen Zeitpunkt sichern und von dort zwei Verläufe starten. Einen Parameter nur in einem Zweig ändern. Die alte Welt bleibt erhalten. Der Wechsel zwischen Welten lässt laufende Welten weiterrechnen.
4. Über **Vergleich** dieselbe Kennzahl gegen die jeweilige Modellzeit auftragen. In der Chronik nach Beteiligten und Zeitraum filtern, Ereignisse prüfen und den Bericht lesen. CSV und JSON gibt es im Forschungsbereich.
5. Vor dem Schließen des Handy-Tabs pausieren. Für eine Kopie auf einem anderen Gerät **Stände → Welt übertragen** wählen. Dort auf der Übersicht **Welt einlesen** und **Nachrechnen** wählen.

**Zeit und Navigation.** Ein Schritt entspricht einer Modellstunde. 1×, 5×, 20× und 100× sind Zielwerte in Stunden pro realer Sekunde. Max rechnet so schnell das Gerät es erlaubt. Leertaste für Start und Pause, Maus oder Finger zum Verschieben, Mausrad, zwei Finger oder Plus und Minus zum Zoomen. Ein Jahr dauert standardmäßig 48 Tage zu 24 Stunden.

## Zwei lokale Betriebsarten

| | Browser auf Handy oder PC | Windows-Programm oder eigener Rust-Build |
| --- | --- | --- |
| Start | [GitHub Pages](https://wuerfelduell.github.io/Genesis/) | `Start.cmd` oder `genesis serve` |
| Ausführung | Rust als WebAssembly in Web Workern | Rust in eigenen Threads, lokaler Browser als Oberfläche |
| Speicher | IndexedDB des aktuellen Browserprofils und der Adresse | SQLite, standardmäßig `data/genesis.sqlite` |
| Nach Schließen des Tabs | läuft nicht verlässlich weiter | läuft bis zum Beenden des Dienstes weiter |
| Offline | nach erstem Laden und Anzeige **Offline bereit** | direkt aus dem fertigen Programm |
| Forschung | Karte, Zeitsteuerung, Abzweige, Chronik und Auswertung | zusätzlich Serien, Wiederholungsprüfung, Archiv und Benchmarks per CLI |

Die Zahl der Welten hat keine feste Programmgrenze. Aktive Welten benötigen Rechenzeit und Speicher. Browser können Hintergrundarbeit begrenzen und lokale Daten verwerfen. Ein privates Fenster ist ungeeignet für dauerhafte Versuche. Kein Konto, keine externen KI-Aufrufe, keine Synchronisierung. GitHub liefert die öffentlichen Programmdateien und den Beispielbericht aus. Die Simulation läuft auf dem jeweiligen Gerät.

### Windows-Paket mit Fallstudie

Ein vollständig entpacktes lokales Paket in einen beschreibbaren Ordner legen. `Start.cmd` öffnet die eigenen Welten. `Experiment-ansehen.cmd` legt beim ersten Aufruf eine getrennte Arbeitskopie von `Beispiele/E01.sqlite` an. Unter **Stände** beispielsweise nach dem ersten Tag verzweigen. `GENESIS-Forschungsbericht.html` funktioniert separat ohne Internet. Das Paket benötigt weder Rust noch Node. Quellstand und Einzelprüfsummen stehen in `PAKET.json`. Das lokale Paket ist unsigniert. Das Repository enthält die Anleitung zum [Paketbau](docs/EXPERIMENTE.md#lokales-windows-paket), keine privaten Datenbanken.

**Beenden und sichern.** Auf dem PC über **Speichern und beenden** auf der Übersicht oder Strg+C im Terminal beenden. Nach Prozessende den kompletten Datenordner kopieren. Pro Datenbank nur einen schreibenden Dienst verwenden. Bei einer laufenden SQLite-Datenbank können noch Änderungen im WAL liegen. Für die vollständige Sicherung der PC-Speicherstände ist die Datenbank maßgeblich. Eine Übertragungsdatei rekonstruiert den gewählten Verlauf, siehe [Format und Grenzen](docs/SCHNITTSTELLEN.md).

### Aus dem Quellcode starten

Vorausgesetzt sind Rust Stable samt Cargo, ein C-Compiler für das eingebundene SQLite und für die Oberfläche ein aktuelles Node.js mit npm. Getestet unter Windows x64 mit Rust 1.101.0 und Node 26. Einmalig mit Internet die Abhängigkeiten installieren. Aus dem Wurzelverzeichnis ausführen.

```sh
npm ci
npm run build
cargo build --release --locked
cargo run --release --locked -- serve
```

Die Standardadresse ist `http://127.0.0.1:8731/`. Der Dienst öffnet den Browser. Mit `serve --db weiterer-ordner/labor.sqlite --port 0 --no-open` ändern sich Zielpfad und Portwahl, die Adresse steht dann im Terminal. Ein separat einschaltbarer, zeitlich begrenzter Lesezugang im eigenen WLAN ist in der [Handyanleitung](docs/HANDY.md) beschrieben. Für GitHub Pages braucht man diesen Zugang nicht.

### Ohne Oberfläche

```sh
cargo run --release --locked -- run --seed 42 --population 100 --hours 168 --inspect 1
cargo run --release --locked -- probe --seed 42 --id 1
cargo run --release --locked -- atlas --seed 42 --size 512 --hours 720 --out Atlas.html
cargo run --release --locked -- experiment --plan experiments/smoke.json --out runs/smoke --jobs 2
```

`run`, `experiment` und `probe` funktionieren ohne Frontend-Build. `atlas` erzeugt eine interaktive Karte, hier nach 30 Tagen ohne Bewohner. Weitere Befehle, Planformat, statistische Auswertung und Wiederholung der Studien stehen im [Versuchsleitfaden](docs/EXPERIMENTE.md).

## Was im ersten Jahrhundert geschah

In der Fallstudie mit Seed 42 lebten nach dem ersten Tag alle 100 Gründer, nach zwei Tagen noch 49. Bis zum Ende der ersten Woche waren 55 Menschen an Durst gestorben. Nach 79 Geburten und insgesamt 174 Todesfällen blieben fünf Menschen am Leben. Zwei Personen arbeiteten an 450 verschiedenen Tagen gemeinsam. Eine belastbare komplexe Gesellschaft ließ sich daraus nicht ableiten.

Die [Auswertung](docs/ERGEBNISSE.md) trennt Vorgaben, Folgen, beobachtete Muster und Hypothesen. Die ersten vier Reihen E01 bis E04 enthalten 209 Läufe, darunter 113 über je 100 Modelljahre. Die Modelle beschreiben keine reale Bevölkerung. Die Versuche verwendeten `genesis-0.1.0`. Neue Welten verwenden `genesis-0.1.1` mit plattformübergreifend vereinheitlichter Mathematik. Ältere Spielstände und die vier historischen Versuchspläne behalten ihr Rechenprofil. [Prüfung der Reproduzierbarkeit](docs/REPRODUZIERBARKEIT.md)

Der [erste Modelltag](docs/TAG_01.md) lässt sich [ab Stunde 24](https://wuerfelduell.github.io/Genesis/#e01/24) nachrechnen. Der [separate Verlustversuch E05](docs/VERLUSTERGEBNISSE.md) untersucht mit 16 weiteren Seeds, ob nach dem Ausfall einer besonders vielseitigen Person mehr Wissen fehlt. Die Richtung des mittleren Effekts bleibt offen.

## Technik und Zusammenarbeit

- [Architektur](ARCHITEKTUR.md) · [Schnittstellen und Datenformate](docs/SCHNITTSTELLEN.md) · [Hinweise für Mitwirkende](AGENTS.md)
- [Grundannahmen](docs/GRUNDANNAHMEN.md) · [Messregeln für Emergenz](docs/EMERGENZ.md) · [Grenzen](docs/GRENZEN.md)
- [Versuchsplan E01/E02](docs/VERSUCHSPLAN.md) · [Folgeversuche E03/E04](docs/FOLGEVERSUCHE.md) · [Belegdaten](docs/daten/) · [Offene Fragen](docs/OFFENE_FRAGEN.md)
- [Leistungsmessungen](docs/PERFORMANCE.md) · [Funktionsstand und Wiederaufnahme](docs/PROJEKTSTAND.md)

Für den vollständigen Browser-Build und die automatisierten Tests nach `npm ci` im Projektordner ausführen.

```sh
rustup target add wasm32-unknown-unknown
npm run site
cargo fmt --check
cargo test --release --locked
cargo clippy --release --all-targets --locked -- -D warnings
cargo clippy --release --locked --target wasm32-unknown-unknown --lib -- -D warnings
npm run format:check
npm test
npm run test:site
```

`npm run site` produziert das eingebettete PC-Frontend, den interaktiven Forschungsbericht und den statischen Browser-Build in `artifacts/site`. Für die Browserprüfungen wird ein installierter Chrome genutzt. Edge ist über `GENESIS_BROWSER=msedge` wählbar. Im [Testleitfaden](AGENTS.md) stehen die weiteren WebKit-, Update-, Archiv- und Vergleichstests.

# Projektstand · Ende des ersten Arbeitstags

**29. Dezember 2026 · GENESIS 0.1.1 · Hauptzweig `main` · Pause nach dem Tagesabschluss**

[Browser starten](https://wuerfelduell.github.io/Genesis/) · [Erster Modelltag](TAG_01.md) · [Bericht E01–E04](ERGEBNISSE.md) · [Verlustversuch E05](VERLUSTERGEBNISSE.md) · [Offene Fragen](OFFENE_FRAGEN.md)

## Wo die Arbeit steht

Die lokale erste Version ist ausführbar. Das PC-Programm enthält die Oberfläche, betreibt die Welten in Rust und speichert sie in SQLite. Die [Browserausgabe](HANDY.md) rechnet auf dem jeweiligen Gerät und speichert in IndexedDB. Alle laufenden Welten teilen sich die verfügbare Hardware. Es gibt keine feste Zahl von Bibliotheksplätzen. Für eine dauerhafte Kopie das Verfahren in den [Schnittstellen](SCHNITTSTELLEN.md) beachten.

**A ·** Zeitraster, Bedürfnisse, Aktionsraum, angeborene Symbole, Materialregeln und Schwellen sind programmiert. **B ·** Im ersten Jahrhundert E01 starben 174 Menschen, 79 wurden geboren. Fünf lebten am Ende. **C ·** Einzelne Paare kooperierten wiederholt. Der definierte Nachweis gleichzeitiger unterschiedlicher Tätigkeitsschwerpunkte blieb in 113 Jahrhundertläufen aus. **D ·** Eine komplexe Gesellschaft ist damit nicht belegt. Der getrennte Verlustversuch bleibt in der Richtung des mittleren Effekts unsicher.

## Funktionsstand zum Auftrag

„Implementiert und überprüft“ gilt für den jeweils beschriebenen Umfang und die angegebenen Gegenproben. „Implementiert, noch nicht überprüft“ bezeichnet einen konkreten ungeprüften Einsatzweg. „Experimentell“ markiert Modelle oder Messungen mit eingeschränkter Validierung. „Offen“ bezeichnet Arbeit ohne abgeschlossene Umsetzung oder Untersuchung. Die [Grenzen](GRENZEN.md) gelten für alle Punkte.

| Auftrag | Stand | Umfang und Nachweis |
|---|---|---|
| Weltenverwaltung | Implementiert und überprüft | Anlegen, benennen, starten, pausieren, wechseln, vergleichen, duplizieren, verzweigen, archivieren, schließen und fortsetzen. Parallele Welten, unabhängige Stände, entladene Welten und zwei Speicherarten geprüft. |
| 1–2 · Vision und oberstes Gesetz | Implementiert und überprüft | Keine Rollen, Währungen oder vorgeschriebenen Gruppengründungen. Getrennte Beobachtung, Weltabdruck mit und ohne Beobachter verglichen. Entstehung gesellschaftlicher Strukturen bleibt Forschungsfrage. |
| 3 · Architektur | Implementiert und überprüft | Rust-Bibliothek, Headless-CLI, SQLite, lokales HTTP, TypeScript und Canvas, WebAssembly und Worker. Builds und Start unter Windows x64, Browser auch offline. |
| 4 · Umwelt | Implementiert und überprüft | Konfigurierbare Insel mit Höhen, Gewässern, Klima, Vegetation und begrenzten Materialien. Tages- und Jahreslauf, Entnahme, Nachwachsen und Fortgang nach Aussterben getestet. Einzelne begehbare Flächen können nach Seenbildung isoliert sein. |
| 5 · Individuen | Implementiert und überprüft | Standardmäßig 100 verschiedene Personen, eindeutige IDs je Welt, Körper und kontinuierliche Merkmale, einstellbare Ausgangsbereiche. Gründerdaten und Folgen bis zum Tod geprüft. |
| 6–7 · Wahrnehmung und Wahl | Implementiert und überprüft | Begrenztes Sehen und Hören, Erinnerungen, Handlungskosten, Nutzenwerte, Erwartungen, Risiken und begrenzter Ausblick. Einsicht in Alternativen und Gründe. Sichtblockaden und Einzelschritte einschließlich Fall #18 geprüft. |
| 8 · Gedächtnis | Implementiert und überprüft | Begrenzte Episoden, räumliche, soziale und praktische Einträge. Korrektur von Fehlinformation, Übung und Vergessen geprüft. Keine lückenlose Speicherung jedes Gedankens. |
| 9–10 · Interaktion und Kommunikation | Implementiert und überprüft | Gerichtete Kontakte, Beobachten, Bewegung, Hilfe, Angebote, Ablehnung, Weitergabe, Konflikt und gemeinsame Tätigkeit. Tests u. a. für Asymmetrie, begrenzte Kontakte, deaktivierte Kommunikation und eindeutige Tauschobjekte. Symbole sind vorgegeben. |
| 11 · Gegenstände | Experimentell | Materialoperationen, Gebrauch und Ablage funktionieren. Masse, Nährwert, Werkzeugwirkung und Schutz durch Stapel getestet. Der kleine Möglichkeitsraum erlaubt keine Aussage zu offenem technischem Fortschritt. |
| 12 · Generationen | Implementiert und überprüft | Geburt, Eltern, Variation, Betreuung, Lernen, Altern, Tod und Aussterben. Keine automatische Wissensvererbung oder Rettung. Verwandtschaft verhindert keine Fortpflanzung. |
| 13 · Zeit und Sicherung | Implementiert und überprüft | Pause, Einzelschritt, 1×, 5×, 20×, 100× und Max, automatische und benannte Sicherungen, Rückblick, Zweige und Wiederholung. Eine Modellstunde pro Schritt, versetzte Aktualisierungen, räumlicher Index. Zielgeschwindigkeiten hängen vom Gerät ab. |
| 14 · Beobachtung | Implementiert und überprüft | Kamera, Zoom, Auswahl, Verfolgung, Personenakte und Entscheidungsansicht. Gelände und zehn zusätzliche Ebenen mit Legenden im Browsertest durchgeschaltet. Desktop- und mobile Fenstergrößen geprüft. |
| 15 · Chronik | Implementiert und überprüft | Zeit, Ort, Beteiligte, Folgen, Verweise und Unsicherheiten, Filter und deutschsprachige Periodenberichte. 130.750 Ereignisse und 4.800 vollständige Tage in E01 abgeglichen. Die Chronik verdichtet häufige Vorgänge. |
| 16 · Emergenzanalyse | Experimentell | [Messregeln](EMERGENZ.md), Gegenproben gegen einzelne Kontakte, räumliche Nähe und einmalige Objektketten. Soziale Deutungen bleiben unsicher. Keine Rückkopplung in die Entscheidung. |
| 17 · Forschung | Implementiert und überprüft | Konfigurierbare CLI, gepaarte Kontrollgruppen, CSV, JSON, Streuung und Unsicherheit. E01–E04 mit 209 Läufen, E05 mit 16 weiteren Vorläufen und 48 Folgezweigen getrennt geprüft. |
| 18 · Skalierung | Implementiert und überprüft | 75 Messläufe über fünf Startgrößen von 100 bis 10.000. [Messwerte](PERFORMANCE.md) für Zeit, Speicher, Teilkosten und Datenwachstum. Kein Nachweis einer konstanten Bevölkerung von 10.000. |
| 19–21 · Dokumentation und erste Studie | Implementiert und überprüft | Annahmen, getrennte Befundklassen, Protokolle, Belege, Fehlschläge und Wiederholung. Hundert Modelljahre E01 auf PC und im Browser nachgerechnet. |
| Gerätebetrieb | Implementiert, noch nicht überprüft | Das Öffnen des individuellen Standardbrowsers durch Windows, ein echtes iOS- oder Android-Gerät und ein zweiter physischer WLAN-Teilnehmer sind nicht abgenommen. Automatisierte Pakettests unterdrücken den Standardbrowserstart. |
| Weitere Forschung | Offen | Getrennte Kanal- und Ressourceneffekte, kontrollierte Kontaktgelegenheiten, Validierung der Schwellen, längerfristige Belastungstests. Freie Sprachentwicklung ist eine spätere Forschungsoption. |

## Kontrollen und bekannte Abweichungen

- 41 Rust-Tests, Formatierung, Clippy nativ und für WebAssembly, TypeScript und vier lokale Browserfälle bestanden. Die vollständige Websiteprüfung umfasst parallele Welten, Offline-Neustart, Chronik, Forschungsbericht, Geräteaustausch und historische Fallauswahl. Der Abschlussbuild `46f415edeef7d0` wurde öffentlich in Chrome und mit der Fallauswahl in WebKit geprüft.
- Beim Widerruf der optionalen Lesefreigabe erhielt der PC die Bestätigung, während eine sofortige Anfrage an den ablaufenden HTTP-Dienst gelegentlich hängen blieb. Der Test prüft nun getrennt die Bestätigung, das tatsächliche Schließen des Ports und die Ablehnung des alten Links. Sechs zusätzliche Wiederholungen bestanden. Das stellt keinen Feldtest eines WLANs dar.
- Die alte Mathematik ergab in der Browserwiederholung wenige abweichende Zustandsbytes. Bei `genesis-0.1.1` stimmten im [Plattformvergleich](REPRODUZIERBARKEIT.md) alle zehn geprüften Zustände, alle Ereignisse und Tagesdaten von E01 überein. Das ist keine Garantie für jede Kombination aus Seed, Compiler und Gerät.
- Beim ersten Kontrolllauf von E05 wurde ein Rundungsunterschied im gespeicherten Plan entdeckt. Der Plan wird jetzt über denselben typisierten Weg verglichen. Kontrollläufe, Ausschlussfall und Hauptserie wurden danach geprüft. Die Ergebnisse sind getrennt von E01–E04 veröffentlicht.
- Der lokale Windows-Pakettest prüft die Dateisummen, beide Startdateien mit separaten Datenbanken, den Tageszweig, den unberührten Referenzstand und den eigenständigen Bericht. Die Prüfsumme der ZIP steht daneben, der genaue Quellstand in `PAKET.json`.

## Wieder aufnehmen

1. Im Repository `Wuerfelduell/Genesis` mit `git status -sb` und `git fetch origin main gh-pages` die Ausgangslage feststellen. Neue Änderungen anderer Mitwirkender zuerst lesen. [AGENTS.md](../AGENTS.md), [Architektur](../ARCHITEKTUR.md) und [Schnittstellen](SCHNITTSTELLEN.md) gelten für beide Entwicklungswerkzeuge. Der getrennte Zweig `gh-pages` enthält ausschließlich die statische Ausgabe.
2. Für den direkten Einstieg [Stunde 24](https://wuerfelduell.github.io/Genesis/#e01/24) nachrechnen oder auf dem PC `Experiment-ansehen.cmd` öffnen und vom ersten Tag abzweigen. Erwartet werden 100 Lebende, 52 über der Durstgrenze und 38 Einträge. In Stunde 48 müssen es 49 Lebende sein. Das Originalarchiv unverändert lassen.
3. Für Entwicklung `npm ci` und `npm run site` ausführen. Tests nach [AGENTS.md](../AGENTS.md). Vor Änderungen an den Regeln die vorhandenen Kontrollwerte sichern. Die vier alten Pläne behalten `native`, neue Welten und E05 verwenden `portable`. Keine Kennzahlen verschiedener Profile ungeprüft zusammenführen.
4. Lokal liegt der ursprüngliche Verlauf unter `runs/e01/seed-42/Referenz/genesis.sqlite`. Die übrigen Messreihen liegen getrennt unter `runs/e02` bis `runs/e05`. Kuratierte [Belege](daten/README.md) sind versioniert. Auf einem neuen Rechner nach [Versuchsleitfaden](EXPERIMENTE.md) in frischen Ausgabeverzeichnissen reproduzieren. Vorhandene Rohdaten nicht überschreiben.
5. Als ersten fachlichen Schritt die Fälle von Maya und Ariio mit den anderen 50 Betroffenen vergleichen. Sichtung, Distanz, gewählte Ziele und Zeitpunkt des Schadens getrennt untersuchen. Für einen neuen Eingriff erst einen Versuchsplan festlegen. Am Ende des ersten Arbeitstags ist kein Folgelauf angesetzt.

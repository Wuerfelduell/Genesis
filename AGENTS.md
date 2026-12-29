# Zusammenarbeit an GENESIS

Diese Regeln gelten für Codex, Claude Code und menschliche Beiträge.

* Die Forschungsfrage hat Vorrang. Keine Ziele wie Staaten, Rollen, Tauschmittel, Gruppengründungen, historische Skripte oder Rettungsmechanismen in die Entscheidungslogik einbauen.
* Der Kern hat keinen Zugriff auf UI, Forschungsberichte, Detektoren oder die Uhr des Computers. Jeder Zufallsstrom und jede wirksame Änderung gehören zum reproduzierbaren Zustand. Keine Hash-Iterationsreihenfolge für Entscheidungen.
* Wahrnehmung und Kommunikation sind die einzige Schnittstelle zwischen externen Fakten und Überzeugungen. Die Ausführung darf physikalische Voraussetzungen prüfen. Ohne beobachtbaren Kanal darf Wissen nicht zwischen Personen fließen.
* Neue Mechanik mit Annahmen, Parametern, Verlustfällen und Tests dokumentieren. Datenformat, Analyse- und Modellversion bei inkompatiblen Änderungen anheben. Änderungen an Verhalten getrennt von Optimierungen ausweisen und Versuchsreihen nicht vermischen.
* Ausführliche Schnittstellen in ARCHITEKTUR.md und docs/. UI-Texte auf Deutsch. Keine personenbezogenen Dateien, Weltstände oder Abhängigkeiten einchecken. Kuratierte Versuchsdaten sind mit Protokoll und Reproduktionsbefehl zulässig.
* Vor Übergabe mindestens `npm ci`, `npm run build`, `cargo fmt --check`, `cargo test --release` ausführen. Für UI-Änderungen auch übliche Desktop- und Mobilgrößen im Browser testen.
* Projektstand aktualisieren. Beobachtungen immer als A (programmiert), B (Folge), C (Muster) oder D (Hypothese) kennzeichnen. Negative Ergebnisse erhalten.

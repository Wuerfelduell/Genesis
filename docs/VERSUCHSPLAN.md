# Vorab festgelegtes Protokoll · GENESIS 0.1.0

Erstellt vor den hundertjährigen Läufen. Das Modell war zuvor bereits im Rahmen von Entwicklung und Tests sichtbar. Insbesondere waren bei Seed 42 frühe Todesfälle durch Durst bekannt. E01 ist eine Fallstudie und kein verblindeter Test. Die weiteren acht Seeds stehen vor ihrer Auswertung fest. Geänderte Modellversionen erfordern eine neue Reihe.

## E01

Datei `experiments/01-first.json`. Eine Welt mit Seed 42 und sämtlichen Standardparametern. 512² Felder, 100 unabhängige Gründer ohne Startinventar und vorgegebene Beziehungen. 115.200 Stunden entsprechen 100 Modelljahren mit je 48 Tagen. Keine Eingriffe, kein Abbruch beim Aussterben. Protokolliert werden Tagesmessungen, ausgewählte Ereignisse, Zwischenstände, vollständige Lebensbilanzen und die Endlage. Eine SQLite-Kopie soll eine unabhängige Wiederholung ab einem Messpunkt erlauben.

## E02

Datei `experiments/02-paired.json`. Acht zusätzliche Seeds mit demselben Zeithorizont. Pro Seed zuerst die unveränderte Referenz, dann Varianten ohne strukturierte Mitteilungen, mit Ressourcenfaktor 0,35 und mit Gedächtnisfaktor null. Die Abarbeitungsreihenfolge darf von der CPU abhängen. Gleiche Seeds teilen ihren Anfangszustand mit Ausnahme der untersuchten Parameter. Veränderte Entscheidungswege verbrauchen teils unterschiedliche Zufallszahlen.

Primäre deskriptive Größen sind die bis zur Endstunde begrenzte Bestandsdauer und die kumulierten Personenstunden. Nicht ausgestorbene Läufe sind rechtszensiert. Wir prüfen ergänzend Überlebende, Geburten, Todesursachen, Kooperationen, Angriffe, Handlungsmischung, Lernimpulse, spätere Ausführungen und die in `docs/EMERGENZ.md` definierten Schwellen. Die Zahl der Welten ist klein. Wir berichten Einzelwerte, paarweise Differenzen, Median, Mittelwert, Stichprobenstandardabweichung und explorative Bootstrap-Intervalle. Keine Signifikanzentscheidungen, keine Aussagen über echte Gesellschaften.

## Vorab bekannte Grenzen

Die Ressourcenvariante ändert die verfügbaren Materialien und Pflanzen, nicht die Wassermenge. Die Kommunikationsvariante entfernt auch die vorgegebene Angebotsform. Das Ausbleiben solcher Tauschvorgänge wäre damit eine direkte Modellfolge. Beobachtung und physische Interaktionen bleiben möglich. Der Gedächtnisfaktor beeinflusst mehrere Mechanismen zugleich. Kurzfristige Signale und die aktuelle Sinnesaufnahme bleiben verfügbar. Der Test isoliert keine spezifische neuronale Funktion.

## Fehlversuche

Absturz, ungültige Daten oder ein Regelverstoß werden samt Versionsstand dokumentiert. Identische Eingaben dürfen nach einem reinen Werkzeugfehler noch einmal laufen. Ein ausgestorbener Bestand oder ein verfehlter Schwellenwert ist kein Werkzeugfehler.

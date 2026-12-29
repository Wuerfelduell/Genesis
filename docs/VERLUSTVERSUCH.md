# Vorabplan E05 · Empfindlichkeit gegenüber Personenverlust

Dieser Plan ist vor der Ausführung der 16 neuen Seeds festgelegt. Er ergänzt die [ersten vier Reihen](ERGEBNISSE.md) mit einem eigenen Forschungsmodus und eigenem Modellprofil. Die Ergebnisse von E01 bis E04 bleiben unverändert.

## Frage und Geltungsbereich

Wie verändert sich die Verfügbarkeit des anfänglich vorhandenen praktischen Wissens, wenn zu einem festgelegten Zeitpunkt eine besonders breit geübte Person verschwindet? Der Eingriff ist eine vom Experimentator veranlasste äußere Störung. Er ist in normalen Welten, beim Zeitablauf und im regulären Serienplan nicht vorgesehen. Keine Person erhält dafür eine Rolle oder Kenntnis über das Experiment.

**D · Richtungshypothese.** Der Verlust einer Person mit besonders vielen Fertigkeiten über der Messschwelle führt im Mittel zu mehr fehlenden Fertigkeitsstunden als der Verlust einer zufälligen anderen Person. Verschiedene gleichzeitige Träger oder ein schneller Wiedererwerb können den Unterschied aufheben. Das Gegenteil ist möglich.

## A · Festgelegte Durchführung

- [Plan](../experiments/05-loss.json). `genesis-0.1.1`, portable Rechnung. Je 100 Menschen auf 512 × 512 Feldern. Alle weiteren Standardwerte. 16 separate Seeds von 510001 bis 510016 einschließlich.
- Ein Modelljahr von 1.152 Stunden ohne Eingriff. Danach für jeden Seed drei getrennte Kopien des vollständigen Zustands einschließlich aller Zufallsströme und des passiven Beobachters. Fünf weitere Modelljahre, also 5.760 Stunden, je Kopie. Kein vorzeitiges Abbrechen bei Aussterben.
- **Kontrolle** läuft unverändert weiter. **Breite** entnimmt die Person mit den meisten verschiedenen aktuellen Fertigkeiten ab 0,20, bei Gleichstand die mit der größten Summe der Übungszähler über diesen Fertigkeiten und dann die mit der kleinsten Personenkennung. **Zufall** entnimmt eine andere, gleichverteilt aus den übrigen Lebenden gewählte Person. Ausgangspunkt ist die nach ID sortierte Liste ohne die zuerst ausgewählte Person. Getrennter Zufallsstrom `Rng(mix(seed XOR 185042))`, erste Indexziehung. Kein Zufallswert wird der Welt entnommen.
- Keine Alters-, Gesundheits-, Verwandtschafts- oder Ortsbeschränkung. Hat die Welt zum Eingriffszeitpunkt weniger als zwei Lebende oder kein einziges Wissensmerkmal ab 0,20, gilt der ganze Seed als nicht auswertbar. Ausfälle und Gründe berichten. Keine Ersatzseeds.
- Der Eingriff vor den normalen Handlungen von Stunde 1.153 entfernt genau eine Person. Ihre Gegenstände bleiben am bisherigen Feld liegen. Die Person erhält einen ausdrücklich experimentellen Abgang in der Chronik dieser Variante. Die Weltbilanz zählt ihn als Abgang, für natürliche Todesfälle wird er gesondert abgezogen. Auswirkungen wie unterbrochene Betreuung, entfallender Nachwuchs und andere Zufallsreihenfolgen sind Bestandteil dieses Gesamtvergleichs.

## Messung und Unsicherheit

**Primäre Größe.** Für jeden Seed vor der Entnahme die Menge aller Handlungsarten bestimmen, für die mindestens eine lebende Person eine Fertigkeit ab 0,20 hat. Am Ende jeder der folgenden 5.760 Stunden die Zahl der momentan durch keine lebende Person mehr vertretenen Arten aus genau dieser Ausgangsmenge zählen. Diese Anzahlen über die Zeit addieren. Eine einzige 24 Stunden fehlende Fertigkeit ergibt 24 fehlende Fertigkeitsstunden. Bei Aussterben fehlen alle ursprünglichen Arten bis zum Horizont. Eine Neuentdeckung zählt ab Erreichen der Schwelle wieder als vorhandenes Wissen.

**Primärer Vergleich.** Differenz Breite minus Zufall je Seed, arithmetisches Mittel, Median und deskriptives 95-%-Perzentilintervall über 5.000 Wiederholungen ganzer Seed-Paare wie im [Leitfaden](EXPERIMENTE.md). Vorzeichen, Gleichstände und Gegenbeispiele angeben. Kein unabhängiger Test pro Stunde oder Person.

**Ergänzend.** Beide Störungen gegen die unveränderte Kontrolle auswerten. Beobachten, wie viele ausschließlich durch die entnommene Person vertretene Fertigkeiten unmittelbar entfallen, wie viele Stunden Personen zusammen leben, wie viele Menschen am Ende leben, wie viele Geburten und sonstige Todesfälle folgen. Die Zahl neuer praktischer Lernimpulse getrennt erfassen. Anfangslage, gezogene Person, Kenntnisse, Eingriff und Endabdruck nachvollziehbar sichern.

**Grenze.** Fertigkeitsbreite ist eine Messentscheidung. Sie ist kein Maß für gesellschaftliche Bedeutung. Die Eingriffe ändern das Inventar am Boden und können durch unterschiedliche Handlungsreihenfolgen auch weit entfernte Lebensläufe verändern. Der Versuch isoliert weder den reinen Wissenseffekt noch Kultur. Ein Vergleich zum vorherigen Rechenprofil oder zur Bevölkerung realer Menschen ist nicht vorgesehen.

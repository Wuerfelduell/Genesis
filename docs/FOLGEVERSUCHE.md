# Protokoll der Folgeversuche

Festgelegt nach Auswertung der ersten beiden Reihen, vor E03 und E04. Die unerwartet niedrige frühe Sterblichkeit bei Ressourcenfaktor 0,35 und die höheren Bestände ohne Mitteilungen gaben den Anlass. Das Modell und seine Gewichtungen bleiben unverändert. E01 und E02 bleiben getrennt von diesen Nachuntersuchungen.

## E03 · Sicht und frühe Sterblichkeit

In E02 starben in Woche eins bei Faktor 0,35 insgesamt 131 der 800 Gründer. Bei Faktor 1 starben 302. Nahrung, Holz und Stein sind im Modell gekoppelt. Insbesondere blockieren nur Waldfelder ab 100 Einheiten Holz den Blick. Bei Ressourcenfaktor 0,35 oder 0,65 können Wälder diese Schwelle weder am Start noch durch Wachstum erreichen. Große Höhen bleiben undurchsichtig.

Hypothese D. Falls die freie Sicht einen wesentlichen Teil des Unterschieds trägt, sollte der Unterschied im Anteil Überlebender zwischen 0,35 und 1 bei Nahsicht kleiner sein als bei normaler Sicht. Nahsicht mit Radius 1 lässt keine von einem Zwischenfeld blockierbare Strecke zu. Sie verändert zugleich Aufmerksamkeit, Handlungsangebote und Zufallsverbrauch. Der Vergleich ist ein Mechanismustest mit Nebenwirkungen. Er identifiziert keine isolierte Kausalwirkung.

Plan `experiments/03-sight.json`. Acht bereits betrachtete Seeds aus E02 und separat acht neue Seeds 110001 bis 110008. Für jeden Seed je drei Ressourcenfaktoren bei Sicht 9 und 1. Keine Eingriffe, Endstunde 168. Primäre Größe ist die je Seed gebildete Differenz der Differenzen der Anzahl Lebender

```text
(Lebend[0,35;9] − Lebend[1;9]) − (Lebend[0,35;1] − Lebend[1;1])
```

Wir berichten Einzelwerte, Mittelwert und Zahl positiver Differenzen getrennt für bekannte und neue Seeds. Ergänzend der Vergleich mit Faktor 0,65, Tod durch Durst und erste erfolgreiche Wasseraufnahme. Eine getrennte statische Prüfung verwendet die unveränderten Startpositionen und kopierten Zufallsströme aller Gründer bei Nacht- und Mittagslicht. Messgröße ist der Anteil mit mindestens einem Wasserhinweis. Die Mittagsmessung ist ein hypothetischer Beleuchtungswechsel bei unveränderten Positionen. Sie sagt nichts über die realen Positionen nach zwölf Stunden.

## E04 · Unabhängige Wiederholung

Plan `experiments/04-replication.json`. Sechzehn weitere, bisher in keiner Versuchsreihe verwendete Seeds 210001 bis 210016. Die Zahlen folgen einer vorab gesetzten Folge. Die Seeds bilden keine repräsentative Stichprobe einer definierten Grundgesamtheit. Fünf Varianten, je 100 Jahre, dieselben vier Bedingungen wie E02 und zusätzlich Lernfaktor null bei Gedächtnisfaktor eins.

Primäre Größen bleiben die am Horizont begrenzte Bestandsdauer und die kumulierten Personenstunden. Je Variante werden Differenzen zur Referenz desselben Seeds betrachtet, außerdem explorativ die Differenz ohne Lernen gegenüber Gedächtnis null. Wir prüfen, wie oft das Vorzeichen der Personenstundendifferenz von E02 wiederkehrt. Das endliche Fenster kann Unterschiede der Bestandsdauer zensieren. Abhängigkeit einzelner Agenten innerhalb einer Welt bleibt unberücksichtigt, weil hier die Seed-Paare die Auswertungseinheiten sind.

Hypothesen D. Ohne Mitteilungen und bei geringeren Ressourcen fallen die Personenstunden im Mittel höher aus als in der Referenz. Bei Gedächtnis null fallen sie niedriger aus. Ohne Lernen, aber mit Ortsgedächtnis, könnte sich die Bevölkerung länger halten als bei Gedächtnis null. Unterschiede zwischen den Varianten betreffen mehrere Mechanismen. Diese Erwartungen entstanden nach E02. Wir dokumentieren auch gegenteilige Einzelverläufe und negative Ergebnisse.

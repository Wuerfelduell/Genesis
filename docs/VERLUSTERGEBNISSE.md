# E05 · Welche Folgen hatte der Verlust einer geübten Person?

**29. Dezember 2026 · Getrennter Verlustversuch · Modell `genesis-0.1.1` · Protokoll `loss-1`**

[Vorabplan](VERLUSTVERSUCH.md) · [Einzelergebnisse](daten/e05-runs.csv) · [Gepaarte Vergleiche](daten/e05-estimates.csv) · [Fehlzeiten nach Tätigkeit](daten/e05-diagnose.json) · [Nachrechnung](EXPERIMENTE.md#getrennter-verlustversuch-e05)

**D · Kurzbefund.** In 12 von 16 paarweisen Vergleichen waren nach der Entnahme einer besonders breit geübten Person mehr Fertigkeitsstunden verloren als nach der Entnahme einer zufälligen anderen Person. Vier Gegenbeispiele und die große Streuung lassen die Richtung des mittleren Effekts offen. Gegen die ganz ungestörte Kontrolle ist der Unterschied im Mittel gering.

## A · Was wir festgelegt haben

Der Plan wurde in `ec7c075` vor dem ersten Lauf veröffentlicht, die Implementierung in `b9b1072`. Alle 16 neuen Seeds von 510001 bis 510016 erfüllten die Kriterien. Der gemeinsame Vorlauf umfasste je 1.152 Stunden. Anschließend gab es pro Seed drei Varianten für jeweils 5.760 Stunden. Die Kontrollkopie erfuhr keinen Eingriff. In den beiden anderen Kopien erfolgte genau eine äußere Entnahme am Anfang der ersten Folgestunde. Bei der Auswahl zählten die verschiedenen Fertigkeitswerte ab 0,20, bei Gleichstand die Summe der entsprechenden Übungszähler, dann die kleinere ID.

Gemessen wurde, wie viele am Ende des Vorlaufs vertretene Handlungsarten während der Messung zeitweise keinen lebenden Träger mehr oberhalb oder auf der Schwelle hatten. Wenn zwei Fertigkeiten jeweils fünf Stunden fehlen, sind das zehn fehlende Fertigkeitsstunden. Die Zahl kann größer als die 5.760 beobachteten Stunden sein. Ein Wert kann trotz fehlender Handlungsroutine durch eigene Versuche wieder steigen.

## B · Beobachtete Folgen

Mittelwerte über 16 Seeds je Bedingung. Bei den Geburten und übrigen Todesfällen zählt nur die Zeit nach der Verzweigung.

| Messgröße | Kontrolle | Breite | Zufall |
|---|---:|---:|---:|
| Fertigkeiten der entnommenen Person | – | 20,13 | 11,69 |
| Fehlende Fertigkeitsstunden | 4.085,69 | 4.094,19 | 3.826,06 |
| Personenstunden | 336.333,13 | 329.770,69 | 339.347,63 |
| Am Ende lebend | 53,75 | 52,00 | 54,25 |
| Geburten | 44,31 | 45,06 | 45,31 |
| Todesfälle ohne Entnahme | 56,31 | 57,81 | 55,81 |
| Erfasste Lernimpulse | 1.109,38 | 1.062,25 | 1.121,94 |

Keine der 48 Kopien starb im beobachteten Fenster aus. Nur bei zwei der 32 Entnahmen entfiel im Moment des Eingriffs die letzte Person über der Schwelle einer Handlungsart. Beide Male war es das Erhitzen. Bei Seed 510012 war die zufällig gezogene Person #81 der einzige Träger. Bei Seed 510015 traf es die nach Breite ausgewählte Person #68.

## C · Vergleich und Gegenbeispiele

| Fehlende Fertigkeitsstunden | Positiv / gleich / negativ | Mittelwert der Differenz | Median | 95-%-Bootstrapintervall des Mittelwerts |
|---|---:|---:|---:|---:|
| Breite minus Zufall | 12 / 0 / 4 | +268,13 | +464,50 | −1.449,75 bis +1.789,81 |
| Breite minus Kontrolle | 8 / 0 / 8 | +8,50 | +54,00 | −1.149,94 bis +1.196,44 |
| Zufall minus Kontrolle | 5 / 0 / 11 | −259,63 | −709,50 | −1.579,75 bis +1.176,88 |

- **Seed 510007** ergab die größte positive Differenz. Nach der Entnahme von #46 mit 21 Fertigkeiten fehlten 9.672 Fertigkeitsstunden. Nach der zufälligen Entnahme von #72 mit 14 Fertigkeiten fehlten 4.889. In beiden Gruppen blieb zunächst jede Kategorie vertreten.
- **Seed 510013** lieferte die größte negative Differenz. Die Werte lagen bei 1.895 nach der Entnahme von #37 und 9.469 nach der Entnahme von #91. Auch hier verschwand zunächst keine Kategorie vollständig. In der zweiten Kopie fehlten später 4.637 Stunden Erhitzen, 3.650 Stunden die gelernte Routine für Fortpflanzung und 1.182 Stunden Geben.
- **Seed 510001** zeigt, dass sich die Gruppen auch bei gleicher Breite unterscheiden können. #7 und #70 lagen jeweils bei 19 Fertigkeiten mit 948 beziehungsweise 903 Übungseinträgen. Die späteren Fehlzeiten betrugen 634 und acht Stunden.
- **Seed 510015** verlor nach der Auswahl nach Breite unmittelbar den einzigen Träger des Erhitzens. Die Summe aller Fehlzeiten blieb dennoch um 239 Stunden unter dem Ergebnis der Zufallskopie.

## D · Grenzen und Deutung

Die erste Hypothese bleibt offen. Der häufigere positive Unterschied ist mit einem kleinen und unsicheren mittleren Unterschied vereinbar. Der geplante Vergleich verwendet 16 ganze Seed-Paare. Er kontrolliert nicht für Alter, Ort, Verwandtschaft, Kinderbetreuung oder Netzwerke. Ein Ausfall ändert auch die Reihenfolge späterer Interaktionen und Zufallsziehungen. Die unterschiedliche Zahl der Personenstunden ist ein weiterer möglicher Einfluss.

Die Messung erfasst alle bereits programmierten Handlungskategorien. Ein gesunkener Erfahrungswert für Fortpflanzung verhindert nicht die Möglichkeit, Nachwuchs zu bekommen. Aus den hier beobachteten Stunden lässt sich daher kein kultureller Verfall ableiten. Die Bedeutung der selten vertretenen Tätigkeiten und die Rolle räumlich getrennter Träger bleiben zu klären. Die abgeschlossenen Reihen E01–E04 fließen nicht in diese Zahlen ein.

## Prüfpfad

Die unabhängige Python-Auswertung kontrollierte 41.091 Ereignisse in den gemeinsamen Vorläufen und 813.997 danach. Sie las alle 276.480 Stundenzeilen der 48 Kopien, bestimmte Auswahl und Wissenslücken erneut und reproduzierte die gepaarten Statistiken einschließlich der Intervalle. Alle 16 Kontrollläufe wurden zusätzlich mit dem normalen Befehl `run` berechnet. Die Eingriffszeitpunkte und vollständigen Kontroll-Ergebnisdateien stimmten inhaltlich überein. Diese Wiederholungen erhöhen die Zahl unabhängiger Seeds nicht.

Im technischen Vorversuch fiel die Planprüfung zunächst aus. Die JSON-Datei der Serie druckte manche 32-Bit-Koeffizienten mit zusätzlichen Stellen. Der direkte Plan verwendete die kurze Darstellung. Die Ausgabe beider Dateien wurde vereinheitlicht und der Vorversuch einschließlich einer leeren Population erneut geprüft. Auswahl, Verhalten und Protokoll blieben vor dem Hauptversuch unverändert.

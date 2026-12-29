# Forschungsbericht 01 · Was blieb nach hundert Modelljahren?

**GENESIS · 29. Dezember 2026 · Modell `genesis-0.1.0` · Auswertung `detectors-1`**

[Interaktiver Bericht](https://wuerfelduell.github.io/Genesis/bericht/) · [Daten](daten/) · [Protokoll E01/E02](VERSUCHSPLAN.md) · [Folgeprotokoll E03/E04](FOLGEVERSUCHE.md) · [Messregeln](EMERGENZ.md) · [Wiederholung](EXPERIMENTE.md) · [Plattformvergleich](REPRODUZIERBARKEIT.md)

**B ·** 100 Menschen starteten in Welt 42. Nach zwei Tagen lebten noch 49. In hundert Jahren gab es 79 Geburten und 174 Todesfälle. Fünf Nachkommen lebten am Ende. **C ·** Einzelne Paare ernteten und tauschten über Jahre miteinander. Zwei Lernverbindungen lagen auf derselben Elternlinie. Der Test auf zeitgleiche verschiedene Tätigkeitsschwerpunkte schlug in keiner der 113 Langzeitwelten an. **D ·** Diese Daten reichen für die Feststellung einer komplexen Gesellschaft nicht aus. Insbesondere fehlen belastbare Belege für eine verbindliche Regel, eine Autoritätsrolle, ein allgemein akzeptiertes Zahlungsmittel und dauerhafte Arbeitsteilung.

Der [erste Modelltag](TAG_01.md) ist mit sämtlichen 38 Chronikeinträgen separat dokumentiert. Der spätere [Verlustversuch E05](VERLUSTERGEBNISSE.md) verwendet ein anderes Rechenprofil und einen gezielten Eingriff. Seine Zahlen sind hier ausgeklammert.

## Was haben wir untersucht?

**A ·** E01 lief ohne Eingriffe von Stunde 0 bis 115.200. Eine Modellstunde ist ein Simulationsschritt, ein Jahr hat 48 Tage zu 24 Stunden. Der Seed 42 war in der Entwicklung sichtbar. Die weiteren Bedingungen standen vor der jeweiligen Versuchsreihe fest. E01 und E02 wurden in Git-Stand `be8c843` festgelegt. Die Nachuntersuchungen E03 und E04 wurden nach Sichtung der ersten beiden Reihen in `1e18724` festgelegt. Während dieser Messreihen wurde das Verhalten der Individuen nicht verändert.

| Reihe | Seeds | Bedingungen je Seed | Zeitraum je Welt | Läufe |
|---|---|---:|---|---:|
| E01 · Fallstudie | 42 | 1 | 100 Jahre | 1 |
| E02 · paarweise Vergleiche | 7, 103, 811, 2027, 5701, 9901, 17011, 45139 | 4 | 100 Jahre | 32 |
| E03 · Sichtversuch | acht aus E02 und 110001 bis 110008 | 6 | 7 Tage | 96 |
| E04 · Wiederholung | 210001 bis 210016 | 5 | 100 Jahre | 80 |

**A ·** Alle Welten begannen mit 100 Gründern auf 512 × 512 Feldern. Es gab weder vorgegebene Beziehungen noch Institutionen. In jeder Variante desselben Seeds stimmen die Gründer einschließlich persönlicher Zufallsströme vor dem ersten Schritt überein. Nach abweichenden Entscheidungen können sie unterschiedlich viele Zufallszahlen verbrauchen. Die Ausgangslage begünstigt Ufernähe. Die Agenten kennen die Wasserkarte nicht. [Weitere Annahmen](GRUNDANNAHMEN.md)

**B ·** Das unabhängige Prüfskript hat die Exporte aus 209 Läufen, 43.319 simulierten Lebensläufen, 543.072 abgeschlossenen Modelltagen und 22.554.943 Chronikeinträgen abgeglichen. In E03 wiederholen sich teilweise die Anfänge von E02. Das sind Zählsummen mit Wiederholungen und keine 43.319 unabhängigen Beobachtungen. Die detaillierte Chronik ist eine Auswahl. Die Tätigkeitszähler lesen alle Ausführungen. Die ursprüngliche E01-Datenbank ließ sich samt allen 18 gespeicherten Zuständen, 4.801 Messpunkten und 130.750 Ereignissen erneut berechnen. Ein zweiter Lauf nach Optimierungen lieferte identische Forschungsdateien samt Zwischenständen. Der Endabdruck des Weltkerns lautet

```text
891fe99e34b8666d3b5e787f212cbae2c4f3c56149ff74f657685d1de251e208
```

Ein identischer Abdruck überprüft die Reproduktion. Ob die Regeln sinnvoll sind, ist eine andere Frage. Die vier Kennzeichnungen im Bericht stehen für programmierte Regeln (A), beobachtete Folgen (B), gemessene Muster (C) und Hypothesen oder Interpretationen (D).

## E01 · Überleben und Sterben

**B ·** Die Zahl der Lebenden nahm auch zeitweise wieder zu. Der Höchstwert blieb 100. Erst in Stunde 878 wurde Keel (#101) als Kind von Livin (#71) und Karea (#12) geboren.

| Zeitpunkt | Start | 24 h | 48 h | 7 Tage | 1 Jahr | 5 Jahre | 10 Jahre | 25 Jahre | 50 Jahre | 75 Jahre | 100 Jahre |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lebende | 100 | 100 | 49 | 45 | 38 | 27 | 31 | 25 | 13 | 10 | 5 |

[Alle Tageswerte](daten/e01-days.csv) · [Alle 179 Personen mit Ursache, Alter und Tätigkeiten](daten/e01-people.csv) · [Chronikauszug und Entscheidung](daten/e01-belege.json)

**A ·** Der größte akute Schadensbeitrag im letzten Stoffwechselschritt oder ein unmittelbar ausgelöster Todesfall bestimmt die ausgewiesene Ursache. Mehrere Belastungen können gleichzeitig wirken. Die vom Beobachter nachträglich berechnete Entfernung misst die kürzeste Folge begehbarer Schritte über acht Nachbarn bis in Trinkreichweite. Sie zählt weder die zum Trinken nötige Handlung noch Erschöpfung, Sicht oder Suchfehler.

**B ·** 110 Menschen starben laut Modell an Durst, 42 an fehlender Betreuung, 21 an ihrer Altersgrenze und einer an Hunger. In Stunde 24 lagen 52 von 100 über der Hunger- oder Durstschwelle. Der erste Todesfall war Karra (#13) in Stunde 32. Alle 55 Todesfälle der ersten Woche entfielen auf Durst.

| Anfangsentfernung zum Trinken | Gründer | Davon bis Stunde 168 gestorben | Davon nie getrunken |
|---|---:|---:|---:|
| Bereits in Reichweite | 27 | 3 | 1 |
| 1–3 Schritte | 33 | 15 | 13 |
| 4–7 Schritte | 23 | 20 | 20 |
| Mindestens 8 Schritte | 17 | 17 | 17 |

**B · Gegenbeispiel.** Ariio (#18) starb in Stunde 35 durstig auf einem Feld in Trinkreichweite. Die Wiederholung bis Stunde 34 zeigt in den Stunden 31–34 vier Aktionen Richtung Wasser. Zuletzt betrugen Gesundheit und Durst rund 0,014 und 1,60. Vor der nächsten Handlung wirkte der Stoffwechsel. Zu reproduzieren mit `genesis run --legacy-math --seed 42 --hours 34 --inspect 18` und einer zweiten Ausführung bis Stunde 35. Die [geprüfte Browserwiederholung ab Stunde 34](https://wuerfelduell.github.io/Genesis/#e01/34) nutzt Modell 0.1.1 und startet mit einem Blick auf Ariio.

**D ·** Der Abstand ist ein starker Hinweis auf ein frühes Suchproblem. Die Lage allein erklärt die Todesfälle nicht. Zu untersuchen sind Anfangsreserven, Sichtblockaden, Aufmerksamkeit, Laufzeiten und die Abfolge von Stoffwechsel und Entscheidung. Wasser ist in dieser Version lokal erreichbar, wird aber nicht aus einer endlichen Wassermenge entnommen.

### Wer lebte am Ende?

**B ·** Generation 0 sind die Gründer. Die fünf Verbliebenen stammen alle von Luda (#15) und Feris (#23) ab.

| Person | Alter in Modelljahren | Generation | Eltern |
|---|---:|---:|---|
| Sorio #169 | 55,69 | 3 | #156 und #119 |
| Arne #174 | 49,87 | 3 | #156 und #119 |
| Maven #175 | 35,67 | 4 | #156 und #169 |
| Arti #176 | 28,38 | 4 | #156 und #169 |
| Rina #178 | 13,14 | 4 | #174 und #169 |

**A/B ·** Das Modell enthält keine Verwandtschaftssperre. Bei acht von 79 Geburten war ein Elternteil selbst Elternteil des anderen. Diese Vereinfachung beeinflusst insbesondere das Überleben kleiner Bestände. Der zuletzt geborene Karan (#179, Generation 5) starb nach 983 Stunden an fehlender Betreuung. 32 Stunden später erreichte Diva (#156) in Stunde 112.519 ihre Altersgrenze. Die fünf übrigen Personen waren am Untersuchungsende noch am Leben. Ihre künftige Bestandsdauer ist unbekannt.

## E01 · Was entschieden die Menschen?

**A ·** Einzelne Handlungen, mögliche Ziele, Nutzenfunktionen und Lernregeln sind vorgegeben. Die Personen bewerten lokal erreichbare Alternativen. Welche Handlung gewählt wurde, was angeboten wurde und ob etwa ein Tausch stattfand, sind drei verschiedene Zählungen. Es wird kein vollständiges Entscheidungsprotokoll über die gesamte Lebenszeit aufbewahrt.

**B ·** Von 1.635.395 Entscheidungen schlugen 37.555 bei der Ausführung fehl. Alle 36 Aktionsarten traten auf. Am häufigsten wurden Trinken (321.202), Ruhen (249.580) und Essen (191.538) gewählt. Dazu kamen etwa Erkunden (118.933), Verwenden (117.502) und Erhitzen (2.394). Bei den fünf am Ende Lebenden waren Trinken und Ruhen jeweils die beiden häufigsten erfolgreichen Handlungen. Novin folgte anderen 31-mal und berichtete 374-mal erfolgreich. Teno tat dies 4- bzw. 104-mal. Lebensdauer und Gelegenheiten unterscheiden sich.

**B · Einzelentscheidung.** Sorio (#169) bewertete in Stunde 115.200 insgesamt 19 Möglichkeiten. Die vier höchsten Werte sind in [e01-belege.json](daten/e01-belege.json) mit ihren Einzelbeiträgen enthalten.

Der Gesamtwert ist der ungerundete Bedarf plus Erfahrung und Variation abzüglich der gewichteten Kosten. Die angezeigten Grundkosten werden bei Sorio mit 1 + 0,5 × 0,539546 multipliziert. Das entspricht seiner individuellen Verlustaversion.

| Handlung | Bedarf | Gelernt | Grundkosten | Variation | Gesamt |
|---|---:|---:|---:|---:|---:|
| Angebot an Arne | 0,357 | 0,023 | 0,079 | +0,175 | 0,454 |
| Gegenstand verwenden | 0,625 | 0,072 | 0,080 | −0,158 | 0,437 |
| Trinken | 0,250 | 0,033 | 0,045 | +0,190 | 0,416 |
| Verbinden | 0,365 | 0,015 | 0,075 | +0,122 | 0,407 |

**B/D ·** Die Streuung änderte in diesem Fall die Reihenfolge. Sorio übermittelte das Angebot erfolgreich. Die unmittelbare Rückmeldung betrug −0,019. Ein erfolgter Verkauf ist daraus nicht abzuleiten. Die Zahlen erklären die Modellrechnung. Überlegungen in natürlicher Sprache wären eine nachträgliche Darstellung.

## E01 · Kooperation, Tausch und Konflikt

| Stunde | Kategorie | Protokollierter Befund |
|---:|:---:|---|
| 8 | B | Livin (#71) und Karea (#12) ernteten 50 Nahrungseinheiten gemeinsam am Feld 91.239. |
| 12 | B | Karea übergab Livin die Pflanzennahrung #248. |
| 185 | B | Anja (#40) erweiterte einen Stapel, an dem zuletzt Teno (#26) Material abgelegt hatte. Gemeinsame Absicht ist unbekannt. |
| 195 | C | Lusa (#81) und Ylrian (#73) erreichten fünf gemeinsame Erntetage über mindestens 96 Stunden. |
| 217 | B | Der erste abgeschlossene Tausch derselben beiden Personen betraf Pflanzennahrung #1951 und Holz #2206. |
| 545 | C | Das Paar erreichte drei Tauschtage über mindestens 48 Stunden. |
| 1.085 | B | Ylrian nahm Rosa (#103) die Pflanzennahrung #7337 weg. |
| 1.560 | C | #30, #41, #56, #98 und #105 bildeten an sieben aufeinanderfolgenden Tagesenden ein Netz mit beidseitigen Vertrauenskanten oberhalb der Messgrenze. |
| 2.736 | C | #98, #110 und #113 waren Sorda (#30) wiederholt gefolgt. In Gegenrichtung war dies jeweils höchstens ein Fünftel so häufig. |
| 7.198 | B | Sorda nahm Kera (#41) Nahrung weg. Die frühere gemeinsame Netzzugehörigkeit garantiert keinen gleichbleibenden Umgang. |
| 18.032 | C | Die dritte relevante indirekte Kette in Holz erreichte die Messschwelle. Holz #73662 ging in Stunde 18.010 von Luda über Sorlin und nach weiteren 22 Stunden an Saja. Beide Male wurde es gegen Nahrung getauscht. |
| 20.636 und 39.411 | B | Aren (#8) griff Ferian (#97) bei zwei Gelegenheiten an. Für eine dauerhafte Feindschaft fehlen weitere Belege. |

**B/C ·** Es gab 27.901 freiwillige Übergaben, 980 Hilfehandlungen, 4.297 gemeinsame Ernten, 23.085 abgegebene Angebote, 2.216 Tauschversuche und 1.706 abgeschlossene Tauschakte. 94 Paare erreichten die Kooperationsschwelle, 86 die für wiederholten Tausch. Ein auffälliges Beispiel waren Karea (#12) und Keel (#101) mit 551 gemeinsamen Ernten an 450 Tagen von Stunde 1.005 bis 42.647 und 138 Tauschvorgängen an 133 Tagen. Karea war ein Elternteil von Keel. Bei Ylrian und Lusa handelte es sich dagegen um zwei Gründer.

**B/C ·** Der längste gemessene Netzbestand betrug 142 Tage. In [den gerichteten Kontakten am Ende](daten/e01-vertrauen.csv) bewertete Maven Arti mit 0,154 und Arti Maven mit 0,283. Beide hatten 221 Begegnungen gespeichert. Insgesamt wurden drei Angriffe und zwei erfolgreiche Wegnahmen registriert. Die Erkennung indirekter Ketten verzeichnete 30 verschiedene Objekte. [Details der Detektoren](EMERGENZ.md)

**D ·** Eigennutz, Elternnähe, wiederkehrende Ressourcenstandorte oder die Kosten der alternativen Handlungen könnten wiederholte Begegnungen erklären. Der direkte Gebrauchswert von Holz bietet eine naheliegende Erklärung für die Weitergabe. Weder der Gebrauch als Geld noch ein Führungsanspruch der Person, der andere folgen, wurde nachgewiesen.

### Lernen, Weitergabe und Verlust

**A ·** Als Lernimpuls zählt der Übertritt von unter 0,20 auf mindestens 0,20 durch Beobachtung oder eine angenommene Nachricht. Erfolg bei eigener Ausführung derselben Handlung 1 bis 72 Stunden danach zählt als bestätigte zeitliche Verbindung. Dieselbe Person kann die Schwelle mehrfach überschreiten. Diese Regel misst keine erstmalige Erfindung.

**B ·** Es gab 3.205 Impulse. Davon ging genau einer auf die Annahme einer strukturierten Nachricht zurück. Seen (#102, geboren in Stunde 938) überschritt die Schwelle für Trinken in Stunde 958 nach einer Mitteilung von Novin. Seen hatte schon in Stunde 942 getrunken. 149.800 gesendete und 93.671 geglaubte Mitteilungen führten also nur selten direkt zum gemessenen Fertigkeitssprung. Nachrichten können auch räumliche oder soziale Erwartungen verändern. Diese Folgen werden durch den Zähler nicht erfasst.

**B/C ·** Auf 618 Impulse folgte zeitnah eine eigene erfolgreiche Ausführung, darunter 139 nach Kontakt mit einem Elternteil. Die häufigsten bestätigten Tätigkeiten waren Folgen (62), Sammeln (52) und Annähern (49). Eine frühe Kette betraf Berichten. #3 erhielt den Impuls von #93 in Stunde 34 und berichtete in Stunde 53 selbst. Nach Beobachtung von #3 in Stunde 163 berichtete #33 in Stunde 167. [Alle 618 Verbindungen](daten/e01-lernen.csv)

**C/D ·** In Stunde 38.472 wurde erstmals das Formen über drei Generationen erkannt. Auf Feris (#23) folgte Saja (#125) mit Impuls in Stunde 27.634 und Ausführung in 27.702. Auf Saja folgte Diva (#156) mit 37.032 und 37.098. Jede der drei Personen hatte über mehrere Tage mindestens zwanzig erfolgreiche Ausführungen. Ein Gegenbeleg zur einfachen Geschichte einer Familienüberlieferung ist Sajas frühere Verbindung zu Sorlin (#119) in Stunde 12.317 mit Ausführung in 12.357. Es gab mehrere mögliche Lernquellen.

**B ·** Verblassen führte 9.936-mal zum Unterschreiten der Messschwelle, beim Tod gingen zusätzlich 1.384 individuelle Fertigkeitswerte oberhalb der Schwelle verloren. Tagesvergleiche zeigen 104 Übergänge von mindestens einer Person mit Tauschfertigkeit ab 0,20 auf null, 58 beim Erhitzen und 22 bei gemeinsamer Ernte. Am Ende erreichten alle fünf Personen bei 16 Aktionen die Schwelle. Eine weitere Fertigkeit, Bearbeiten, erreichte eine Person. Niemand erreichte die Tauschschwelle. Der letzte vollzogene Tausch fand in Stunde 114.959 statt.

**D ·** Diese Verluste betreffen gemessene Fertigkeiten. Die angeborenen Handlungsmöglichkeiten bleiben bestehen. Die 104 Übergänge bedeuten folglich keine 104 unabhängigen Erfindungen. Welche konkreten Ortsinformationen verloren gingen, ist nach dem Löschen einzelner Erinnerungen nur aus erhaltenen Zwischenständen rekonstruierbar.


## E02 · Gleiche Seeds unter vier Bedingungen

**A ·** Pro Seed wurden vier Läufe miteinander verglichen. Eine Personenstunde ist eine lebende Person am Ende eines Schritts. Die Bestandsdauer ist die Stunde der vollständigen Auslöschung, begrenzt auf 115.200. Bei noch lebender Bevölkerung ist die weitere Dauer rechtszensiert. Wir bilden zuerst je Seed Variante minus Referenz. Die explorativen 95-%-Intervalle beruhen auf 5.000 Wiederholungen mit Zurücklegen dieser vollständigen Paardifferenzen. Die Seeds wurden gezielt gewählt. Die Intervalle beschreiben die Streuung innerhalb dieses Entwurfs. Sie begründen keine Verallgemeinerung.

**B · Lebende nach hundert Jahren**

| Seed | Referenz | Ohne Mitteilungen | Ressourcen × 0,35 | Gedächtnis × 0 |
|---:|---:|---:|---:|---:|
| 7 | 25 | 99 | 82 | 0 |
| 103 | 14 | 59 | 114 | 0 |
| 811 | 0 | 17 | 69 | 0 |
| 2027 | 72 | 123 | 79 | 0 |
| 5701 | 23 | 54 | 84 | 0 |
| 9901 | 45 | 126 | 65 | 0 |
| 17011 | 74 | 74 | 99 | 0 |
| 45139 | 17 | 42 | 71 | 6 |

**B · Differenzen zur Referenz.** Die Referenz erreichte im Mittel 4.631.668 Personenstunden und eine begrenzte Bestandsdauer von 114.561 Stunden. Angaben sind auf ganze Stunden gerundet.

| Messgröße und Variante | Mittel | Median | Standardabweichung | 95-%-Intervall des Mittels | Höher / gleich / niedriger |
|---|---:|---:|---:|---:|---:|
| Personenstunden ohne Mitteilungen | +2.916.250 | +2.033.907 | 2.206.604 | +1.623.961 bis +4.447.401 | 8 / 0 / 0 |
| Personenstunden mit weniger Ressourcen | +5.525.320 | +5.268.324 | 2.102.551 | +4.176.056 bis +6.864.765 | 8 / 0 / 0 |
| Personenstunden bei Gedächtnis null | −4.415.318 | −4.102.408 | 2.355.648 | −5.956.636 bis −2.899.146 | 0 / 0 / 8 |
| Bestandsdauer ohne Mitteilungen | +639 | 0 | 1.807 | 0 bis +1.917 | 1 / 7 / 0 |
| Bestandsdauer mit weniger Ressourcen | +639 | 0 | 1.807 | 0 bis +1.917 | 1 / 7 / 0 |
| Bestandsdauer bei Gedächtnis null | −70.065 | −73.383 | 34.209 | −89.859 bis −45.798 | 0 / 1 / 7 |

[Alle Läufe](daten/e02-runs.csv) · [Kennzahlen](daten/e02-estimates.csv) · [Diagnostik und Todesursachen](daten/e02-diagnose.csv)

**B · Aussterben in der Referenz.** In Welt 811 wurden 68 Kinder geboren. Das letzte, Anvin (#168), wurde in Stunde 51.610 geboren und starb in Stunde 52.064 an fehlender Betreuung. Es kam keine weitere Geburt hinzu. Neven (#163) und Kerian (#167) erreichten in den Stunden 109.619 und 110.088 ihre Altersgrenzen. Unter 168 Todesfällen waren 97 durch Durst und 47 durch fehlende Betreuung. 837 Tauschhandlungen und 80 wiederholt kooperierende Paare verhinderten das Aussterben nicht.

**B · Gegenbeispiel bei Gedächtnis null.** Bei Seed 45139 lebten nach 100 Jahren noch sechs Nachkommen der Gründer #26 und #52. Am Ende befanden sich alle sechs in Trinkreichweite. Sie besaßen keine gespeicherten Orte und keine Fertigkeiten über der Messgrenze. In der gesamten Welt gab es gleichwohl 66 Tauschhandlungen und 14.946 Mitteilungen, davon 8.779 angenommen.

**A/D ·** Die Bedingung Gedächtnis null lässt den gegenwärtigen Sinneseindruck, gerade eingehende Mitteilungen und kurzzeitig verfügbare Kontakte zu. Ufernähe könnte im Ausnahmefall geholfen haben. Die gemeinsame Endlage belegt keine dauerhafte Standortwahl. Der Effekt beinhaltet den Ausfall praktischen Lernens. Dafür wurde in E04 eine zusätzliche Kontrollbedingung aufgenommen.

## E03 · Wieso schnitt die ressourcenärmere Welt oft besser ab?

**A ·** Eine skalierte Ressourcendichte ändert auch die Sicht. Wald blockiert ab 100 Einheiten Holz. Bei Faktor 0,35 und 0,65 wird diese Schwelle nicht erreicht. Wasserläufe bleiben gleich. Bei nur einem Feld Sicht gibt es kein blockierendes Zwischenfeld. Der vorab definierte Vergleich ist die Differenz der Überlebenden bei Faktor 0,35 und 1 mit Sicht 9 abzüglich derselben Differenz mit Sicht 1. Jeder Seed zählt einmal.

**B ·** In E02 starben in Woche eins 302 von 800 Gründern in den Referenzen und 131 von 800 bei Faktor 0,35. Mit normaler Sicht überlebten bei den acht neuen Seeds im Mittel 60,125 Personen bei Faktor 1, 75,5 bei 0,35 und 75,875 bei 0,65. Bei Nahsicht waren es 20,875, 22,75 und 23,375.

| Seedgruppe | Einzelne Differenzen der Differenzen in Reihenfolge des Plans | Mittel | Positiv |
|---|---|---:|---:|
| Schon in E02 untersucht | 25, 21, 25, 9, 18, 27, 16, 7 | +18,5 | 8 von 8 |
| 110001 bis 110008 | 16, 7, 34, −2, 16, 13, 9, 15 | +13,5 | 7 von 8 |

**B · Gegenbeispiel.** Bei Seed 110004 ergaben sich bei normaler Sicht 74 statt 68 Überlebende, bei Nahsicht 26 statt 18. Die Differenz der Differenzen beträgt 6 − 8 = −2. Die Parallelprüfung an genau denselben unbewegten Gründern mit kopierten persönlichen Zufallszuständen ergab für die acht neuen Seeds diese Summen.

| Wasserzugang oder Hinweis | Referenz, Sicht 9 | Faktor 0,35, Sicht 9 | Faktor 0,65, Sicht 9 |
|---|---:|---:|---:|
| Sofort in Trinkreichweite | 181 / 800 | 181 / 800 | 181 / 800 |
| Hinweis bei Nacht | 270 / 800 | 399 / 800 | 399 / 800 |
| Hinweis bei hypothetischem Mittagslicht | 302 / 800 | 514 / 800 | 514 / 800 |

**D ·** Das passt zu einer Rolle der Waldsicht. Die hypothetische Mittagsmessung nimmt keine Bewegung zwischen Nacht und Mittag an. Nahsicht ändert gleichzeitig die wahrgenommenen Menschen, die Auswahl möglicher Handlungen und den Zufallsverbrauch. Auch Nahrung und Werkstoffangebot sind verschieden. Eine gezielte Trennung der Holzmenge von der Sichtblockade wäre ein weiterer Versuch mit eigener Modellkennung.

[Wochenresultate](daten/e03-woche.csv) · [Sichtmessungen](daten/e03-sicht.csv) · [Alle Läufe](daten/e03-runs.csv) · [Kennzahlen](daten/e03-estimates.csv)


## E04 · 16 neue Seeds mit zusätzlicher Lernkontrolle

**B ·** Die Referenz erreichte im Mittel 4.356.484 Personenstunden und eine begrenzte Bestandsdauer von 112.983 Stunden. In 15 von 16 Referenzen blieb die Bestandsdauer am Horizont zensiert. Die Tabelle zeigt erneut gepaarte Differenzen zur Referenz, auf ganze Stunden gerundet.

| Messgröße und Variante | Mittel | Median | Standardabweichung | 95-%-Intervall des Mittels | Höher / gleich / niedriger |
|---|---:|---:|---:|---:|---:|
| Personenstunden ohne Mitteilungen | +3.516.678 | +3.484.128 | 1.445.373 | +2.865.414 bis +4.242.814 | 16 / 0 / 0 |
| Personenstunden mit weniger Ressourcen | +3.267.191 | +4.160.630 | 3.276.862 | +1.706.658 bis +4.807.279 | 13 / 0 / 3 |
| Personenstunden bei Gedächtnis null | −4.110.152 | −3.649.480 | 1.805.550 | −5.007.522 bis −3.285.785 | 0 / 0 / 16 |
| Personenstunden bei Lernen null | −1.079.249 | −1.048.184 | 636.797 | −1.374.495 bis −777.818 | 1 / 0 / 15 |
| Bestandsdauer ohne Mitteilungen | +2.217 | 0 | 8.868 | 0 bis +6.651 | 1 / 15 / 0 |
| Bestandsdauer mit weniger Ressourcen | +2.217 | 0 | 8.868 | 0 bis +6.651 | 1 / 15 / 0 |
| Bestandsdauer bei Gedächtnis null | −68.893 | −74.659 | 32.914 | −83.735 bis −52.140 | 0 / 1 / 15 |
| Bestandsdauer bei Lernen null | −4.663 | 0 | 11.885 | −10.506 bis +822 | 1 / 11 / 4 |

[Alle Einzelläufe](daten/e04-runs.csv) · [Kennzahlen mit Nachkommastellen](daten/e04-estimates.csv) · [Diagnostik und Todesursachen](daten/e04-diagnose.csv)

### Was hielt der Wiederholung stand?

* **B · Mitteilungen.** Die Richtung der Personenstundendifferenz aus E02 trat in allen 16 Paaren erneut auf. In Woche eins starben in den Welten ohne Mitteilungen insgesamt 622 Menschen, in der Referenz 618. Der Vorteil in den Personenstunden lässt sich dadurch nicht als durchgehend bessere frühe Versorgung erklären. Nach 100 Jahren lebten im Mittel 74,19 gegenüber 25. Bei der begrenzten Bestandsdauer gab es in 15 von 16 Vergleichen Gleichstand.
* **A/B · Handel.** Das Ausschalten von Kommunikation entfernt auch die Möglichkeit, ein Angebot zu übermitteln. Entsprechend gab es in allen 24 Langzeitläufen ohne Mitteilungen keinen direkten Tausch. Physische Übergaben blieben möglich. In E04 gab es ohne Mitteilungen im Mittel 16,64 freiwillige Übergaben je 1.000 Personenstunden gegenüber 7,26 in der Referenz. Seed 210015 bei Gedächtnis null lieferte drei Tauschakte, jedoch kein Paar, das die Wiederholungsschwelle erreichte.
* **B · Weniger Ressourcen.** Drei Seeds wichen von der mittleren Richtung ab. Die Personenstunden sanken um 2.980.596 bei 210006, 565.381 bei 210011 und 1.194.644 bei 210016. Bei 210006 lebten nach sieben Tagen 82 gegenüber 69 Menschen, nach zehn Jahren 74 gegenüber 84 und am Ende 31 gegenüber 67. Es gab 163 gegenüber 326 Geburten. Ein früher Vorteil hielt also nicht immer an.
* **B · Gedächtnis und Lernen.** 15 von 16 Welten mit Gedächtnis null starben aus. Bei 210008 lebten am Ende #159, #169, #173 und #175. Bei abgeschaltetem Lernen und erhaltenem Ortsgedächtnis starben fünf Welten aus. Gegenüber Gedächtnis null waren die Personenstunden bei Lernen null in allen 16 Paaren höher, im Mittel um 3.030.902, im Median um 2.730.134. Die Bestandsdauer war in 15 Paaren länger und in einem gleich. Im Vergleich zur unveränderten Referenz übertraf die Variante ohne Lernen diese bei den Personenstunden nur in Seed 210009, dort um 983 Stunden.
* **B · Aussterben.** In Referenz 210005 starb das letzte Kind (#170) in Stunde 50.197 an fehlender Betreuung. Es kam keine Geburt mehr hinzu. Die letzte lebende Person (#105) starb in Stunde 79.727 an Durst. In den 22 ausgestorbenen Welten mit Gedächtnis null starben die jeweils letzten Personen 14-mal an Durst und achtmal an der Altersgrenze. In den fünf ausgestorbenen Welten mit Lernen null war es jeweils die Altersgrenze. Bei 210013 und 210015 mit Gedächtnis null gab es überhaupt keine Geburt. Die [Diagnose aller 29 ausgestorbenen Welten](daten/aussterben.csv) enthält den letzten Nachwuchs, die letzte Person und alle Todesursachen. Die Ursache des letzten Todesfalls allein erklärt keinen Bevölkerungskollaps.

### Kooperation und Konflikt

**B ·** Die folgenden Raten sind arithmetische Mittel der 16 Weltraten pro Gruppe. Eine kurze Welt erhält deshalb dasselbe Gewicht wie eine lange. Die Gesamtsummen sind durch die unterschiedlich langen Lebenszeiten und die Zahl gleichzeitig Lebender beeinflusst.

| E04 | Gemeinsame Ernten je 1.000 Personenstunden | Angriffe je 1.000 Personenstunden | Angriffe insgesamt |
|---|---:|---:|---:|
| Referenz | 2,9348 | 0,0095 | 707 |
| Ohne Mitteilungen | 2,8310 | 0,0017 | 177 |
| Ressourcen × 0,35 | 0,4930 | 0,0074 | 889 |
| Gedächtnis × 0 | 3,0631 | 0,1490 | 325 |
| Lernen × 0 | 4,4032 | 0,0167 | 959 |

**D ·** Die niedrigere Ressourcendichte ging mit einer niedrigeren Rate gemeinsamer Ernten einher. Erntemöglichkeiten, Begegnungen und Ausführbarkeit können das bereits mechanisch erklären. Die Zahl der Angriffe in dieser Variante war höher, die mittlere Rate niedriger. Für Konflikte wäre die Zahl der riskanten Begegnungen ein besserer Nenner. Ob Kooperation den Beteiligten tatsächlich half, muss an individuellen Kosten und Alternativen nachgeprüft werden.

### Welche erhofften Ergebnisse blieben aus?

**C ·** Der längste kontinuierliche produktive Tätigkeitsschwerpunkt erreichte in E01 zwei, in E02 höchstens drei und in E04 höchstens vier Tage. Gefordert waren zwei verschiedene Schwerpunkte mit jeweils mindestens fünf aufeinanderfolgenden Tagen. In allen Langzeitwelten blieb der Nachweis aus. Der Kooperationsdetektor reagierte dagegen sogar in allen 113 Langzeitwelten. Möglicherweise trennt sein Schwellenwert interessante von häufigen lokalen Wiederholungen nur schlecht.

**D ·** Die Bedürfnisse Trinken, Essen und Ruhe nehmen viel Zeit in Anspruch. Das erschwert acht erfolgreiche produktive Handlungen pro Tag. Angebot, Betreuung und Werkzeugversuche konkurrieren mit der Versorgung. Die gewählten Kategorien und Schwellen könnten Spezialisierung übersehen. Eine nachträgliche Lockerung würde eine andere Frage beantworten. Die ursprüngliche Auswertung bleibt erhalten.

**D ·** Unter diesen Bedingungen konnte keine komplexe Gesellschaft belegt werden. Eine allgemein akzeptierte Definition von Komplexität fehlt im Modell. Es gab wiederkehrende Netzwerke, gemeinsame Tätigkeiten und Lernfolgen. Ob eine Gruppe sich selbst als solche versteht, bildet dieses Modell nicht ab. Diese Ergebnisse beziehen sich ausschließlich auf das künstliche System.

## Prüfpfad und nächste Versuche

Die veröffentlichten Tabellen können mit [den Befehlen für Experimente](EXPERIMENTE.md) neu erzeugt werden. Der Stand enthält die kuratierten Daten, die Prüfprogramme und die Pläne. Große Zustandsarchive und die vollständigen Rohchroniken bleiben lokal. Das Offline-Paket enthält eine Kopie der E01-Datenbank. [Grenzen und Fehlerquellen](GRENZEN.md) sowie [offene Forschungsfragen](OFFENE_FRAGEN.md) dokumentieren die nächsten Kontrollen. Alle bisherigen Versuchsreihen bleiben getrennt von späteren Modelländerungen.

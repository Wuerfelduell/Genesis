# Tag 1 · Als noch alle lebten

**Projektabschluss für den 29. Dezember 2026 · Fallstudie E01 · Seed 42**

[Stunde 24 öffnen](https://wuerfelduell.github.io/Genesis/#e01/24) · [Alle 38 Einträge und 100 Personen](daten/e01-tag1.json) · [Bericht über 100 Modelljahre](ERGEBNISSE.md) · [Stand für morgen](PROJEKTSTAND.md)

**B · Am Ende des ersten Modelltags lebten alle 100 Menschen.** Wer nur auf die Bevölkerungszahl schaute, sah die Gefahr noch nicht. 52 Menschen hatten bereits mehr Durst, als ihr Körper im Modell ohne Schaden aushielt. 24 Stunden später lebte von diesen 52 nur noch Maya.

## Was während der ersten 24 Stunden geschah

**A · Ausgangslage.** Alle starteten in einer Welt aus 512 × 512 Feldern. Ein Schritt entspricht einer Stunde. Niemand erhielt eine Rolle oder eine vorgegebene Beziehung. Möglichkeit und Ablauf einer gemeinsamen Ernte, einer Übergabe und des Beobachtungslernens stehen in den [Modellannahmen](GRUNDANNAHMEN.md). Welche Personen einander begegnen und was sie tun, blieb offen. Der Lauf war frei von menschlichen Eingriffen.

| Stunde | Eintrag | B · Beobachtung |
|---:|---:|---|
| 1 | 1 | Nosa (#16) sammelte Holz. Das Feld verlor 32 Einheiten. |
| 8 | 12 | Livin (#71) und Karea (#12) ernteten auf Feld 91239 zusammen 50 Einheiten Nahrung. |
| 12 | 14 | Karea übergab Livin das Stück Pflanzennahrung #248. Der Eintrag verweist auf die gemeinsame Ernte. Ob das Stück aus dieser Ernte stammte, lässt sich aus dem Verweis allein nicht entnehmen. |
| 15 | 19 | Karja (#95) beobachtete Fiel (#62). Ihr Übungswert für Bitten überschritt die Messschwelle von 0,20 und erreichte rund 0,21. Eigene Vorerfahrung bleibt möglich. |

**B · Bilanz bis einschließlich Stunde 24.** Es gab 1.964 Entscheidungen, davon 13 fehlgeschlagene Versuche. Die Zähler erfassten 15 freiwillige Übergaben, vier gemeinsame Ernten und drei beobachtete Lernimpulse über die Schwelle. Von 60 Mitteilungen wurden 35 geglaubt. Keine Geburt, kein Tod, kein Angriff, kein Tausch. Die 20 gerichteten Beziehungseinträge lassen offen, welche Kontakte auf Gegenseitigkeit beruhten. Die Chronik hält eine Auswahl bedeutsamer Ereignisse fest. Alle 38 Einträge liegen in der verlinkten Datei unter `chronicle`.

## Was erst am zweiten Tag sichtbar wurde

**A · Messregel.** Bei Durst über 0,92 trägt Wassermangel zum Schaden bei. Die entsprechende Hungergrenze liegt bei 0,96. Die Todesursache im Modell beschreibt in diesen Fällen den stärksten letzten Schadensanteil. Der Stoffwechsel wird vor der nächsten Aktion abgerechnet.

**B · Nachbeobachtung.** Um Stunde 24 überschritt niemand die Hungergrenze. Von den 52 Menschen über der Durstgrenze starben bis Stunde 48 genau 51 an Durst. Maya (#98) hatte in Stunde 24 rund 0,642 Gesundheit und 1,372 Durst. Sie trank erstmals in Stunde 29. Alle 48 Menschen unter oder auf der Durstgrenze überlebten den zweiten Tag. Die Gruppen wurden nach Sichtung dieses Verlaufs betrachtet. Das ist keine unabhängige Prognoseprüfung.

**B · Gegenbeispiel zur einfachen Erklärung „kein Wasser in der Nähe“.** Ariio (#18) erreichte ein Feld in Trinkreichweite. Nach Stunde 34 hatte er nur noch rund 0,014 Gesundheit. Er starb in der folgenden Stunde vor der nächsten Handlung. [Ariio in Stunde 34 aufrufen](https://wuerfelduell.github.io/Genesis/#e01/34), **Nachrechnen** wählen und einen einzelnen Schritt ausführen. [Stunde 48 zum Vergleich](https://wuerfelduell.github.io/Genesis/#e01/48).

**C · Muster.** Erneuter Kontakt desselben Paars ist schon am ersten Tag sichtbar. Die zeitlichen Mindestkriterien für dauerhafte Kooperation und wiederholten Tausch konnten in diesen 24 Stunden noch gar nicht erfüllt sein. In der längeren Reihe arbeiteten Karea und eine andere Person, Keel (#101), an 450 verschiedenen Tagen gemeinsam.

**D · Deutung.** Das anfängliche Überleben allein war hier ein schlechter Hinweis auf die Versorgungslage. Die Reihenfolge von Bewegung, Schaden und Trinken könnte die Verluste verstärken. Wie viel auf Entfernung, Sicht, Entscheidung und Zeitauflösung entfällt, bleibt zu trennen. Aus einer Übergabe nach gemeinsamer Arbeit folgt weder eine Abmachung noch eine Verpflichtung.

## So lässt sich der Befund prüfen

- Der [Datenauszug](daten/e01-tag1.json) trennt `people_at_24` und `follow_up_at_48`. Personen über die ID verbinden. Die zweite Liste enthält nur die 52 Betroffenen. [Personenregister](daten/e01-people.csv) und [Tagesreihe](daten/e01-days.csv) liefern die Gegenprobe.
- Der Archivlauf nutzte `genesis-0.1.0`. Der Zustandsabdruck in Stunde 24 lautet `7219e4a2626b8fdab4b5372c69863975557615dde50a7a145b7e9120f00b5f9a`. Für die Browserwiederholung gilt das portable Profil `genesis-0.1.1` mit eigenem Prüfwert. Das [Vergleichsprotokoll](REPRODUZIERBARKEIT.md) trennt beide.
- Windows-Benutzer können `Experiment-ansehen.cmd` starten und unter **Stände** vom ersten Tag abzweigen. Im Browser wird eine eigene Welt angelegt. Beide Wege lassen das Original unberührt.

## Abschluss des ersten Projekttags

E01 bis E04 umfassen 209 Läufe, darunter 113 über je 100 Modelljahre. Fünf Nachkommen lebten am Ende der Fallstudie. **D · Unter diesen Bedingungen ist eine komplexe Gesellschaft nicht belegt.** Die [Ergebnisse](ERGEBNISSE.md) enthalten die abweichenden Verläufe und die gescheiterten Erwartungen. Der [Verlustversuch E05](VERLUSTERGEBNISSE.md) mit 16 weiteren Seeds und drei Varianten je Seed hat ein eigenes Protokoll. Seine Eingriffe gehören zu keiner der ersten vier Reihen.

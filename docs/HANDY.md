# GENESIS auf dem Handy

[**Jetzt öffnen**](https://wuerfelduell.github.io/Genesis/) · [Forschungsbericht lesen](https://wuerfelduell.github.io/Genesis/bericht/) · [Zurück zur Übersicht](../README.md)

## Unterwegs

Du kannst auch außerhalb deines WLANs eine eigene Simulation starten. Öffne den Link möglichst im normalen mobilen Browser. Der erste Aufruf lädt das Programm von GitHub Pages. Mit **Sofort beobachten** startest du eine unabhängige Welt mit Seed 42 und 100 Menschen. **Neue Welt** lässt dich den Seed und die Bedingungen selbst festlegen.

![Startseite der Browserfassung](bilder/browser-start.png)

### Eine Person beobachten

- Verschiebe die Karte mit einem Finger. Ziehe zwei Finger auseinander oder nutze Plus, um Details zu sehen.
- Tippe auf einen Punkt oder unten rechts auf die Bevölkerungszahl. Wähle eine Person und **Kamera folgen lassen**. Scrolle in der Akte zu Erinnerungen und Entscheidungen. Freies Verschieben löst die Verfolgung wieder.
- Die farbigen Punkte stehen für Tätigkeiten. Im Menü **Landschaft** findest du die zehn Auswertungen von Nahrung bis Sterblichkeit. Tippe auf das Info-Symbol, um die Legende zu sehen.
- Das Symbol oben rechts öffnet die Seitenleiste. Unter **Chronik** kannst du den ersten Tag, Beteiligte und einzelne Ereignisarten untersuchen. Unter **Stände** kannst du sichern oder eine andere Entwicklung vom gewählten Zeitpunkt aus starten.

![Personenakte in der Handyansicht](bilder/browser-person.png)

### Speichern und später fortsetzen

Die Welten liegen in der Website-Datenbank des jeweiligen Browsers. Bleibe im selben Browserprofil, verwende kein privates Fenster und lösche für diese Adresse keine Websitedaten. Ein anderer Browser oder ein anderer Rechner sieht zunächst eine leere Übersicht.

1. Zum Weiterrechnen den Tab geöffnet lassen. Hintergrund-Tabs oder gesperrte Geräte können die Rechenzeit begrenzen. Auf kleineren Geräten zunächst eine Welt bei 1× laufen lassen.
2. Vor dem Schließen pausieren und die Bestätigung abwarten. Bei mehreren laufenden Welten auf der Übersicht **Speichern und beenden** wählen. Ein abrupt geschlossener Tab kann die Zeit seit der letzten Sicherung verlieren.
3. Sobald die Übersicht unten **Offline bereit** zeigt, sind Anwendung und Bericht für eine spätere Offline-Nutzung zwischengespeichert. Speicherbereinigung kann sowohl den Cache als auch Welten entfernen. Eine wichtige Welt zusätzlich als Datei sichern.
4. Zum Aktualisieren online aufrufen, alle GENESIS-Tabs nach dem Speichern schließen und die Adresse neu öffnen. Die Versionsnummer steht unten auf der Übersicht. Alte Welten behalten ihr ursprüngliches Rechenmodell.

### Zwischen Handy und PC wechseln

1. Im Ausgangsgerät die Welt pausieren. Über **Stände → Welt übertragen** eine Datei mit der Endung `.genesis.json` sichern. Diese enthält unter anderem den Weltnamen, das Startprofil und Zeitpunkt und Art der Änderungen.
2. Übertrage die Datei selbst auf das andere Gerät. Dort in der Übersicht **Welt einlesen**, die Datei auswählen, die Vorschau prüfen und **Nachrechnen** wählen.
3. Lass den Tab geöffnet. GENESIS rechnet alle Stunden bis zum gewünschten Stand nach. Das kann bei langen Verläufen dauern. Der Import prüft den Endzustand. Frühere Abzweige bleiben im Archiv. Nach erfolgreicher Übernahme sind beide Kopien voneinander unabhängig.

Die Datei enthält die manuellen Stände des letzten Zweigs als Zeitmarken. Andere Welten, automatische Sicherungen und spätere Entwicklungen auf dem Ausgangsgerät werden nicht mitkopiert. Bei einer Abweichung bleibt der Prüflauf gekennzeichnet im Archiv. Bei Version 0.1.0 können plattformabhängige Rundungen die Übernahme verhindern. [Technischer Hintergrund](REPRODUZIERBARKEIT.md)

### Die ursprüngliche Fallstudie ansehen

**Direkt in die Fallstudie einsteigen.** [Stunde 24](https://wuerfelduell.github.io/Genesis/#e01/24) · [Ariio in Stunde 34](https://wuerfelduell.github.io/Genesis/#e01/34) · [Stunde 48](https://wuerfelduell.github.io/Genesis/#e01/48) · [Erste Woche](https://wuerfelduell.github.io/Genesis/#e01/168)

Tippe auf **Nachrechnen**. Die neu berechnete Kopie öffnet sich pausiert. In Stunde 34 siehst du Ariio (#18) auf der Karte. Schau dir seinen Durst und seine letzte Entscheidung an. Ein Einzelschritt führt zu Stunde 35. Über **Stände** kannst du wieder vom früheren Stand verzweigen.

Im Bericht kannst du den Schieber bewegen oder den genauen Modelltag eingeben, dann **Tag … nachrechnen** wählen. Die Browserfassung vergleicht den erreichten Stand mit der geprüften Wiederholung in Modell 0.1.1. Die Offline-HTML-Datei speichert dafür eine Übertragungsdatei. Bei einem ganzen Jahrhundert braucht das Nachrechnen deutlich länger. Wenn du den Bericht von der Weltenübersicht aus öffnest, bleiben laufende Browserwelten im selben Tab aktiv.

Der [interaktive Bericht](https://wuerfelduell.github.io/Genesis/bericht/) zeigt die gemessene Geschichte von Seed 42 und die Vergleichsläufe. Im ersten Jahrhundert kamen 79 Kinder zur Welt und 174 Menschen starben. Am Ende lebten noch fünf. Bis zum Ende der ersten Woche waren 55 der 100 Gründer an Durst gestorben. 51 hatten noch nie erfolgreich getrunken.

Die auf dem Handy gestartete Beispielwelt beginnt bei Stunde null. Der Bericht ist eine abgeschlossene Auswertung. Der mitgelieferte PC-Versuch lässt sich über `Experiment-ansehen.cmd` an gespeicherten Zeitpunkten verzweigen.

## Im selben WLAN eine PC-Welt live ansehen

Öffne am Computer die gewünschte Welt und das Handy-Symbol **Am Handy beobachten**. Wähle eine lokale Adresse und **Leselink erstellen**. Scanne den QR-Code im selben Teilnetz. Die Steuerung bleibt auf dem Computer. Andere Welten sind über diesen Zugang nicht sichtbar.

**Nur in einem vertrauten Netz verwenden.** Die Verbindung ist unverschlüsselt. Wer den Link hat und im passenden Teilnetz ist, kann die ausgewählte Welt lesen. Das Schließen des Dialogs beendet die Freigabe nicht. Zum Widerrufen das Symbol erneut öffnen und **Freigabe beenden** wählen. Sie endet auch beim Beenden von GENESIS oder spätestens nach zwei Stunden. Im Auslieferungszustand ist kein WLAN-Zugang aktiv.

## Testumfang

Die Aufnahmen zeigen das echte Programm in mobilen Browserfenstern. Automatisierte Tests haben unter anderem eine Touch-Bedienung, Neuladen, Offline-Betrieb, mehrere laufende Welten, Abzweigen und die Dateiübertragung in Chromium und WebKit geprüft. Ein physisches Smartphone und ein Zugriff durch ein zweites Gerät im WLAN waren nicht Bestandteil dieser Prüfung.

[Weitere Bilder der PC-Oberfläche](bilder/observatorium.png) · [Nahansicht](bilder/nahansicht.png) · [Weltenübersicht](bilder/handy-welten.png)

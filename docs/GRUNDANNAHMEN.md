# Grundannahmen des Modells

Diese Datei beschreibt Kategorie A, die gesetzten Regeln von GENESIS 0.1.0. Zahlen sind Arbeitsannahmen für ein künstliches Modell. Sie wurden nicht an menschlichen Studien kalibriert. Eine Änderung der Regeln erfordert eine neue Versionskennung und eine getrennte Auswertung.

Für neue Welten verwendet Version 0.1.1 dieselben Modellregeln und Koeffizienten mit einer gemeinsamen Softwareimplementierung von Sinus und Potenz auf PC und WebAssembly. Dies ist eine numerische Modelländerung. Die historischen Reihen behalten ihr eigenes Rechenprofil. Siehe [Reproduzierbarkeit](REPRODUZIERBARKEIT.md).

## Maßstab und Ausgangslage

Ein Rasterfeld ist eine abstrakte lokale Reichweite. Gegenstandslängen und Massen sind modellinterne Meter und Kilogramm. Die Rasterweite ist nicht geographisch kalibriert. Die rechteckige Außenwelt ist unbegehbar. Distanzen verwenden die größere der beiden Achsendifferenzen. Ein Zug erreicht maximal einen der acht Nachbarn, auch diagonal. Die anfängliche Rastergröße ist 512 × 512. Quadratische Kantenlängen von 32 bis 2048 sind zugelassen.

Ein Schritt ist eine Stunde. Ein Tag dauert 24 Schritte, ein Jahr standardmäßig 48 Tage. Die vier Jahreszeiten sind gleich lang. Die Tageshelligkeit ist die auf [0,1] begrenzte Summe aus 0,18 und einem Sinus mit Nullpunkt 6 Uhr. Der Saisonwert ist ein Sinus mit Maximum im Sommer. Negative und positive Temperaturverschiebungen beeinflussen alle Felder. Ein Modelljahr setzt die Zeitskala für Alterung und Schwangerschaft, während die physiologischen Raten stündlich bleiben. Unterschiedliche Jahreslängen ändern deshalb auch das Verhältnis von Körper- und Lebenszeit.

| Konfigurationsschlüssel | Standard | Bedeutung |
|---|---:|---|
| seed | 42 | Nichtnegative 64-Bit-Ganzzahl |
| size / population | 512 / 100 | Kantenlänge und Gründerzahl. Null Bewohner ist zulässig. Anfangs höchstens zweimal die Rasterfläche. |
| shore_bias | 0,8 | Wahrscheinlichkeit eines ersten Platzierungsversuchs in der Nähe eines zufälligen Süßwasserfeldes |
| resources | 1 | Multiplikator für pflanzliche Kapazität, Holz und Stein. Er ändert keine Wasserläufe. |
| climate / rainfall | 0 / 1 | Temperaturverschiebung in °C und Niederschlagsfaktor |
| memory / learning | 1 / 1 | Multiplikatoren für Gedächtnisleistung und Lernen |
| communication | wahr | Strukturierte Mitteilungen einschließlich Angebote und Drohungen möglich |
| inheritance / mutation | 0,75 / 0,06 | Elterngewicht und maximale Abweichung als Anteil des Merkmalsintervalls |
| vision / hearing | 9 / 6 | Maximale Sicht- und Hörreichweite in Feldern |
| planning | 12 | Horizont für antizipierte Versorgung und gemerkte Wegziele |
| days_per_year / autosave | 48 / 168 | Tage je Jahr und Simulationsstunden zwischen Sicherungen |

Alle Startpositionen werden unabhängig ermittelt. Es gibt keine Startfamilien, Startgruppen, Besitztitel oder Aufgabenzuweisungen. Zuerst wird ein begehbares Landfeld ausgelost. Mit Wahrscheinlichkeit `shore_bias` folgen bis zu 20 Versuche im Quadrat ±8 um ein zufälliges Süßwasserfeld. Der erste begehbare Treffer ersetzt den ersten Vorschlag. Das begünstigt Ufernähe, garantiert weder Kenntnis noch Zugang. Mehrfachbelegung ist möglich. Der Seed bestimmt das Terrain, diese Auswahl und die separaten Zufallsströme von Personen und Auflösungsreihenfolge.

## Gelände und Vegetation

Die Höhenfunktion in `src/terrain.rs` mischt fünf räumliche Frequenzen mit den Gewichten 0,48, 0,25, 0,14, 0,08 und 0,05, dazu Randabfall und einen zweiten Rückenanteil. Höhe, Feuchte und Bodenqualität werden auf 8 Bit quantisiert. Die größte über vier Nachbarn verbundene Landmasse bleibt erhalten. Außenwasser ist salzig. Eingeschlossene Becken und hinreichend tiefe Senken sind Seen. Ein Prioritätsverfahren bestimmt je Feld eine Abflusskante zum Meer mit minimaler Überlaufhöhe. Räumlich getrennte hoch gelegene Quellen nutzen diese Kanten. Bei sehr kleinen Karten kann eine Flussbiegung um ein Seefeld erweitert werden. Flüsse sind watbar, Meer und Seen sperren Bewegung. Später geflutete Senken können einzelne Landflecken abtrennen.

Höhe und Breitenlage bestimmen die Grundtemperatur. Die lokale Temperatur addiert `climate`, den saisonalen Betrag bis ±10 °C und 9 × (Helligkeit − 0,44) °C. Niederschlag hängt von Standortfeuchte, Tag, 32 × 32 Felder großer Wetterzone, Jahreszeit und `rainfall` ab. Grundfeuchte und Fruchtbarkeit ändern sich durch Ufernähe und felsigen Boden. Das Klima ist synthetisch. Gewässer werden weder leer getrunken noch stauen sie sich auf.

Der Ausgangsbestand an Nahrung liegt bei 34–100 % der lokalen Kapazität. Kapazität = 0,68 × Fruchtbarkeit × Ressourcenfaktor × (1 − Nutzungsbelastung / 320), begrenzt auf 0–255. Eine Ernte entzieht Material und erhöht die Belastung um ganzzahlig ein Drittel des Entzugs. Holz- oder Steinentnahme belastet den Boden um ein Viertel. Einmal täglich erholt sich die Belastung um 1–4 Einheiten. Vegetation wächst mit örtlichem Wasser und dem Abstand vom Temperaturoptimum 21 °C. Bei Trockenheit, extremer Temperatur oder Überschreitung der Kapazität sinkt sie. Waldholz wächst unter geeigneten Bedingungen um zwei Einheiten täglich. Stein ist endlich. Die Ökologie läuft ohne Personen weiter. Pro Stunde wird ein zusammenhängendes Vierundzwanzigstel des Rasters aktualisiert.

## Körper, Eigenschaften und Tod

Alle Merkmalswerte werden unabhängig gleichverteilt aus den Intervallen in `src/config.rs::defaults` gezogen. In JSON erlaubt `ranges` je Merkmal ein Paar [Untergrenze, Obergrenze]. Nicht genannte Intervalle werden ergänzt. Identische Grenzen setzen einen konstanten Wert. Das Alter wird auf ganze Modellstunden gerundet. Die gleichnamigen Faktoren `memory` und `learning` auf der obersten Konfigurationsebene skalieren die individuellen Werte.

| Merkmale | Eingriff in das Modell |
|---|---|
| age, lifespan, health, energy, injury, temperature, hunger, thirst | Startzustand, Belastbarkeit, Kosten und Sterblichkeit |
| speed, strength, endurance | Schrittdauer und Horizont, Traglast und Krafteinsatz, Energiekosten |
| curiosity, autonomy, uncertainty | Aufmerksamkeit, Materialversuche, Erkundung, Sozialkontakt und Bewertung unsicherer Ortsangaben |
| patience, impulse, risk, loss | Vorsorge, Streuung der Bewertung, Bewegungsbereitschaft und Kostengewicht |
| memory, learning | Speicherbudget, Vergessen, Korrektur von Erwartungen und Lernrate |
| empathy, aggression, trust | erwartete Kosten und Nutzen von Unterstützung, Gewalt, Information und Kooperation |

Hunger steigt bei Erwachsenen stündlich um mindestens 0,022, Durst um mindestens 0,039. Kälte und Hitze erhöhen den jeweiligen Bedarf. Kinder unter vier Jahren haben einen Faktor 0,72 auf die Grundrate. Ein zusätzlicher Energieaufwand erhöht die beiden Bedürfnisse um 15 % und 19 % seines Betrags. Gesundheit und Energie liegen in [0,1], Hunger und Durst können 1 überschreiten. Energie fällt stündlich um 0,017 vor den Aktivitätskosten. Die Körpertemperatur nähert sich stündlich zu 19 % einem Ziel, das bei Kälte unter 9 °C fällt und bei Hitze über 27 °C steigt. Ein Materialstapel dämpft Abweichungen von 20 °C. Mitgeführte erwärmte Objekte geben Wärme ab.

Schäden durch Durst über 0,92, Hunger über 0,96, Körpertemperatur unter 34,7 oder über 39,4 °C, Verletzung und Energie unter 0,04 addieren sich. Bei ausreichender Versorgung und Energie ist begrenzte Heilung möglich. Als akute Todesursache wird der größte Schadensanteil im letzten Stoffwechselschritt gemeldet. Eine erreichte persönliche Altersgrenze, tödliche Vorverletzung oder Verlust der letzten Gesundheit durch fehlende Betreuung kann früher greifen. Diese Zuweisung ist eine Modellkonvention. Sie rekonstruiert keine medizinische Kausalkette. Es gibt keine Rettung nach Populationsgröße.

## Wahrnehmung, Irrtum und Handlung

Die Person kennt ihr eigenes Befinden. Eigene Feldressourcen und Wasser in direkter Reichweite können ertastet werden. Oberhalb von Sichtweite null sind Nachbarn sichtbar. Danach werden abhängig von Aufmerksamkeit höchstens 21 zufällige Fernfelder geprüft. Bei Nacht sinkt die Reichweite bis auf 39 % vor dem Aufrunden. Eine Rasterlinie prüft Felsen über Höhe 202 und dichtes Waldholz ab 100 Einheiten als Sichtblockade. Sichtbare Personen senden nur grobe Verhaltens- und Zustandsmerkmale. Die Reihenfolge folgt Entfernung und ID. Die Aufmerksamkeit begrenzt die sichtbaren Personen auf höchstens neun. Höchstens vier Geräusche vermitteln eine ungefähre Richtung und Aktivitätsart ohne Namen oder Inventar. Das Hören überwindet Sichthindernisse.

Ein handlungsbereiter Bewohner bewertet körperlich, räumlich und sozial mögliche Alternativen. Der Nutzen ist Antrieb plus gelernter Beitrag minus geschätzte Kosten mal (1 + 0,5 × Verlustaversion) plus individuelle Zufallsvariation. Ereignisse und unmittelbare Bedürfnisse ändern die Antriebe. Vorausplanung ist eine begrenzte Bedarfsschätzung und Wegwahl zum bekannten Ziel. Es gibt keinen Zugriff auf eine optimale Weltkarte. Bei fehlender Sicht ist ein tastender Schritt möglich. Bewegungsabbrüche, ungültige Angebote und leere Vorräte kosten Zeit. Die meisten Entscheidungen dauern mindestens eine Stunde, Ruhe und mehrere Bearbeitungsschritte zwei. Bewegung kann sich durch Tempo, Gelände oder Verletzung verzögern. `src/decision.rs`, `src/social.rs`, `src/material.rs` und `src/generations.rs` enthalten die exakten Kandidaten und Gewichte. Alle handlungsbereiten Personen beobachten vor der zufällig permutierten Ausführung. Konflikte um dieselbe Ressource werden bei Ausführung geprüft.

## Gedächtnis und angeborene Kommunikation

Kurzfristige Episoden werden in einem begrenzten Ring gehalten. Längerfristige Episoden verdichten Handlung, Gegenüber und Richtung der Erfahrung. Zuletzt gewählte Aktion, höchstens drei nächstbeste Alternativen, Gesamtzahl der bewerteten Optionen und Erfolgsrückmeldung bleiben für fünf Entscheidungen sichtbar. Das Entscheidungsprotokoll ist eine Inspektionshilfe. Räumliche Einträge nennen Ressource, Ort, Alter, Wiederholung, Sicherheit und eventuell einen Informanten. Pro Ressourcentyp gelten höchstens 16 Orte. Wahrnehmung kann Ortsfehler erzeugen. Neue Beobachtungen löschen widerlegte Angaben. Tagesweise sinken Gedächtnisgewichte abhängig von persönlicher Fähigkeit, Wiederholung und emotionaler Stärke.

Praktische Kenntnis und erwarteter Nutzen sind getrennt. Erwartung wird über den Vorhersagefehler korrigiert. Erfolg erhöht den Kenntniswert stärker als ein Fehlschlag. Beobachtung einer erfolgreichen Handlung der vorigen Stunde und akzeptierte Erklärungen liefern weitere, begrenzte Impulse. Ein einfacher lernender Schätzer verknüpft Werkzeugmerkmale mit dem erreichten Ertrag. Keine Kenntnis wird bei Geburt kopiert.

Angeboren sind ein gemeinsames Koordinatensystem, eindeutige Wiedererkennung sichtbarer Personen, Erkennung sichtbarer Tätigkeiten, die Kategorien Nahrung, Wasser, Holz, Stein und Gefahr sowie ein festes Nachrichtenformat. Nachrichten umfassen Ort, Bitte, konkretes Objektangebot, Gefahr, Einschätzung einer Person, Beobachtung, vergangene Handlung, Absicht, Technik, Drohung und Ablehnung. Das Verständnis von Symbolen wird vorausgesetzt. Die deutschen Sätze entstehen nachträglich im Beobachter. Vertrauen und bisherige Interaktionen beeinflussen die Annahme. Ein Teil der Signale ist in v1 rein episodisch und löst keine eigene Planung aus. Berichte über Personen erzeugen keine direkte Beziehung zum Besprochenen. Ortsangaben können unsicher, veraltet oder verzerrt sein. Die zehn letzten Nachrichten werden bis zur regelmäßigen Bereinigung aufbewahrt. Nur akzeptierte Mitteilungen von weniger als zehn Stunden Alter gelten als aktuelles Anliegen.

`communication=false` schaltet die strukturierten Sprechhandlungen einschließlich Angeboten, Drohungen und dem darauf aufbauenden Tausch ab. Sichtbare Handlungen, Geräusche und direkte Hilfe sind weiterhin möglich. `memory=0` unterbindet Speicherung von Orten und Episoden sowie praktisches Lernen. Unmittelbare Signale, Orientierungsrichtung, begrenzte Anfragen und bis zur nächsten Bereinigung bestehende Kontaktreaktionen bleiben möglich. Die Varianten sind Mechanismenbündel.

## Beziehungen, Materialien und Generationen

Die 32 relevantesten Kontakte werden mit gerichteten, unterschiedlich aktualisierten Vertrauens- und Furchtwerten geführt. Beide Seiten bewerten denselben Kontakt getrennt. Eine Helferin hat keinen Anspruch auf eine Gegenleistung. Tauschen erfordert eine akzeptierte, noch gültige Offerte, beide passenden Objekte und Tragfähigkeit auf beiden Seiten. Es gibt keine Preise oder normierte Recheneinheit. Bei gemeinsamer Ernte kann die zweite Person ablehnen. Bei Zustimmung teilen sich beide den realen Ertrag und tragen Zeit- und Energiekosten. Eine zweite Berechtigungsschicht für Eigentum existiert nicht.

Jeder Gegenstand trägt eine eindeutige ID, Materialart, Masse, Länge und Breite als vereinfachte Form, Härte, Schärfe, Stabilität, Brennbarkeit, Leitfähigkeit, Haltbarkeit, Nährwert, Tragfähigkeit und Temperatur. Pflanzen, Holz und Stein sind die einzigen Rohstoffe. Zerteilen halbiert Masse, Länge und Tragfähigkeit. Verbinden mischt gewichtete Eigenschaften mit einem Verbindungsfaktor aus Kenntnis und Materialunterschied. Stapeln verändert Geometrie und Schutz am Ort. Erwärmen verbraucht brennbares Material ohne eigene Zündsimulation. Formen und Bearbeiten ändern unter anderem Schärfe und Verschleiß. Der konkrete Werkzeugeinsatz variiert die mögliche Ernte um einen aus den physischen Eigenschaften berechneten Betrag. Abgelegte Gegenstände und das Inventar Verstorbener bleiben am Ort. Künstliche Personen können zehn Objekte mit zusammen höchstens 2,4 + 5,4 × Kraft Masse tragen.

Zwei ausreichend versorgte Personen ab 16 und unter 46 Jahren können nach individueller Handlungswahl und probabilistischer Zustimmung Nachwuchs bekommen. Es gibt weder Geschlechtsrollen noch angeborene Paarbindungen, automatische Verwandtenpräferenz oder ein Verwandtschaftsverbot. Die handelnde Person trägt den Nachwuchs für drei Viertel eines Modelljahres aus. Stirbt sie, entfällt die Geburt. Erholung begrenzt weitere Empfängnisse. Jedes vererbbare Merkmal mischt Elternmittel und eine neue Ziehung, addiert eine begrenzte Variation und bleibt im erlaubten Intervall. Körperzustand, Inventar, Kontakte und Wissen werden neu initialisiert.

Kinder unter zwei Jahren können nur begrenzt handeln. Nach mehr als 36 Stunden ohne Betreuung verlieren sie je Stunde 0,034 Gesundheit. Bis unter fünf Jahren können andere Personen ab zwölf Jahren Ressourcen und Energie für Betreuung aufwenden. Betreuung ist eine optionale Handlung. Der Bedarf nach realem Modellalter, die Beobachtung Erwachsener und der erhöhte Lernfaktor unter zwölf Jahren sind explizite Vorgaben. Die Häufigkeit und Dauer von Familienkontakten bleibt beobachtbar.

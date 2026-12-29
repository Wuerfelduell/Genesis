# Emergenz messen

Modelle `genesis-0.1.0` und `genesis-0.1.1`, Auswertung `detectors-1`. Maßgeblich sind `src/analysis.rs`, `src/observer.rs` und die zugehörigen Positiv- und Negativtests. Beobachter lesen abgeschlossene Schritte. Entscheidungen kennen weder Messungen noch Detektoren. Ein Regressionstest vergleicht den Zustandsabdruck mit und ohne Beobachter.

## Was gilt als Befund?

A bezeichnet eine implementierte Fähigkeit oder Annahme. B bezeichnet ein ausgeführtes Ereignis oder eine direkte Folge. C ist ein über mehrere Beobachtungen gebildetes Muster. D ist eine mögliche Deutung oder Erklärung. Jede Mustererkennung ist selbst eine Annahme der Kategorie A. Ein C-Befund beschreibt, dass seine Kriterien in einer Welt erfüllt wurden. Er beweist weder gesellschaftliche Bedeutung noch eine Absicht.

| Messregel | Zählung und Schwelle | Was offen bleibt |
|---|---|---|
| Wiederholter Tausch | Dasselbe ungeordnete Paar tauscht an mindestens drei verschiedenen Tagen über mindestens 48 Stunden jeweils zwei Gegenstände erfolgreich und direkt. | Ein Paar ist kein Markt. Angebote und abgelehnte Geschäfte zählen nicht. |
| Dauerhafte Kooperation | Dasselbe Paar erntet gemeinsam an mindestens fünf Tagen über mindestens 96 Stunden. | Lokale Ressourcen und wiederholte Begegnung sind alternative Erklärungen. |
| Mögliche Vermittlung | Ein Stück mit identischer ID geht durch zwei direkte Tauschakte von A über B an C. A, B und C sind verschieden. Abstand höchstens 168 Stunden. Registrierte Weitergabe außerhalb des Tauschs oder registrierte Bearbeitung dieser ID unterbricht die Kette. Für den Detektor sind mindestens drei Objekt-IDs derselben Materialart und mindestens drei verschiedene Zwischenpersonen erforderlich. | Der Gebrauchswert kann jede Weitergabe erklären. Auch der Detektorname Tauschmedium ist kein Nachweis von Geld. |
| Mehrere Bauende | Zwei unterschiedliche Personen ergänzen nacheinander denselben Materialstapel. | Das ist ein beobachteter B-Befund. Gemeinschaftliche Planung wäre eine Deutung. |
| Unterschiedliche Tätigkeitsschwerpunkte | Pro Person und Tag mindestens acht erfolgreiche produktive Handlungen, davon ≥ 60 % dieselbe Tätigkeit. Mindestens fünf Tage in Folge mit demselben Schwerpunkt und gleichzeitig mindestens eine weitere Person mit einem anderen durchgängigen Schwerpunkt. | Lokal unterschiedliche Gelegenheiten genügen. Keine Berufszuordnung. |
| Stabiles Netz | Tagesende. Kanten bei gegenseitigem Vertrauen ≥ 0,30. Gleiche zusammenhängende Komponente mit ≥ 3 Lebenden und mindestens so vielen ungerichteten Kanten wie Mitgliedern, sieben Messungen in Folge. | Die Mitglieder können wechseln, ohne dass der strenge Test anspringt. Ein Ergebnis beschreibt Bindungen und lässt kollektive Identität offen. |
| Asymmetrisches Folgen | Mindestens drei noch lebende Personen nähern sich beim Folgen demselben noch lebenden Ziel je ≥ 5-mal an ≥ 3 Tagen. Gegenrichtung je Paar höchstens 20 %. | Gemeinsamer Bedarf und abhängige Kinder sind Störfaktoren. Es gibt keine automatische Führungsrolle. |
| Lernimpuls | Beim Beobachten einer erfolgreichen Handlung der vorigen Stunde oder durch eine akzeptierte Mitteilung steigt der Kenntniswert von unter 0,20 auf mindestens 0,20. | Auch eigene Übung kann den Ausgangswert erhöht haben. Die Schwelle kann erneut überschritten werden. |
| Lernkette | Ein registrierter Lernimpuls wird innerhalb der folgenden 1–72 Stunden durch eine eigene erfolgreiche Ausführung derselben Handlung bestätigt. Zwei solche zeitlich geordneten Verbindungen A → B → C mit verschiedenen Personen und derselben Handlung lösen den Befund aus. | Der Beobachter speichert beim gleichen Ziel und derselben Handlung jeweils den jüngsten noch ungeprüften Impuls. Unabhängige Entdeckung bleibt möglich. |
| Generationenmuster | Zwei aufeinanderfolgende bestätigte Lernverbindungen derselben produktiven Tätigkeit entlang einer Elternlinie. Jede der drei Personen übt sie mindestens 20-mal an mindestens fünf Tagen erfolgreich aus. Der letzte Lernende muss zum Messzeitpunkt leben. | Ähnliche Umwelt, häusliche Nähe und Modellvorgaben können das Verhalten erklären. |
| Wissensverlust | Individuell beim Verblassen unter 0,20 oder Tod eines Trägers. Populationsweit nur, wenn am vorigen Tagesende mindestens ein Träger existierte und am aktuellen kein einziger. | Schwellen sind Messentscheidungen. Ein vorübergehender Verlust zwischen zwei Tagesmessungen bleibt unsichtbar. |

Produktive Tätigkeiten sind Ernten, Sammeln, Werkzeugnutzung, Verbinden, Formen, Bearbeiten, Stapeln, Erhitzen, Zerteilen, gemeinsame Ernte, Hilfe und Betreuung. Die Kategorie dient nur der Auswertung. Die künstlichen Personen bewerten keine Produktivität.

## Chronik und Messfenster

* Die Startmessung liegt bei Stunde 0. Das erste volle Beobachtungsfenster umfasst Stunden 1–24, das nächste 25–48. Kalenderanzeigen bezeichnen den Zeitpunkt am Ende des Schritts. Stunde 24 ist bereits Tag 2 um 00 Uhr.
* Frühere Einträge werden über die zuletzt gespeicherte Beobachtung je beteiligter Person verknüpft. Das sind zeitliche Verweise. Sie behaupten keine Kausalität.
* Die Chronik protokolliert Geburt, Tod, Tausch, freiwillige und erzwungene Übergaben, Angriffe, Hilfe und gemeinsame Ernte. Häufige Materialaktionen, Mitteilungsarten, Folgen, Abwehr und einzelne Vergessensarten werden je Typ höchstens einmal pro 24 Stunden aufgenommen. Betreuung wird je Ziel in diesem Intervall verdichtet. Angebote, Drohungen, Lernimpulse und Erweiterungen fremder Stapel sind von der jeweiligen Verdichtung ausgenommen. Die Zähler lesen den vollständigen transienten Ereignisstrom.
* Versorgungslage ab vier Lebenden und mindestens der Hälfte mit Durst > 0,92 oder Hunger > 0,96 am Tagesende. Es ist eine Messung, keine behauptete gemeinsame Ursache.
* Eine Gründungslinie hat zum Messzeitpunkt keine lebenden Nachkommen, wenn die Menge einschließlich der gründenden Person leer ist. Ungeborene zählen erst ab Geburt. Eine spätere Geburt kann den Befund relativieren.
* Die Oberfläche zeigt den ersten Treffer je Muster. Die Forschungsdaten enthalten außerdem Paarhäufigkeiten, Lernverbindungen, Spitzenwerte und Endstände. In großen Populationen werden keine nicht beobachteten Paare angelegt.

## Gegenproben und Grenzen

Die Tests konstruieren ausdrücklich künstliche Eingaben für Schwellenfälle. Diese Testfälle zählen nie als Forschungsergebnis. Weitere nicht operationalisierte Begriffe wie Kultur, Eigentum oder Recht bleiben offene Forschungsfragen. Sie erscheinen nicht als automatisch diagnostizierte Tatsachen im Bericht.

# Schnittstellen und Speicherformate

Gültig für `genesis-0.1.1` und die mitgelieferte Lesekompatibilität zu `genesis-0.1.0`. Alle Pfade sind relativ zur Repository-Wurzel. Die Architekturentscheidungen stehen in [ARCHITEKTUR.md](../ARCHITEKTUR.md), die Kommandozeile in [EXPERIMENTE.md](EXPERIMENTE.md). Bei Erweiterungen gehören Feldnamen, Bedeutung, Einheit, Rückwärtskompatibilität und Tests in dieselbe Änderung.

## 1 · Rechenbibliothek

- `Config::normalized` in `src/config.rs` validiert und ergänzt die Eigenschaftsintervalle. `World::new` in `src/world.rs` erzeugt mit dem Seed Raster, Startmenschen und eigene Zufallsströme. Weltkennungen und Namen sind Verwaltungsdaten. Individuelle Kennungen sind nur innerhalb eines Weltverlaufs eindeutig.
- `World::step(&mut Runtime)` berechnet genau eine Modellstunde. Wiederverwendbare Suchpuffer, räumlicher Index, Zwischenergebnisse und Messzeiten gehören zur Laufzeit. Ein neu aufgebautes `Runtime::default()` muss dasselbe Modellverhalten ergeben. `World::digest` ist der BLAKE3-Abdruck der serialisierten Modellwelt ohne Verwaltungsdaten und Beobachter.
- `State::from_world` in `src/observer.rs` erzeugt den passiven Beobachter. `State::step(&mut Runtime, &mut Buffer)` führt Modellschritt und Beobachtung aus. `Fact` in `src/facts.rs` beschreibt ausgeführte Handlungen und Folgen, `Entry` ist ein ausgewählter Chronikeintrag. Der Beobachter darf keinen Zugriffspfad zurück in `World` für eigene Schlüsse erhalten. `Buffer` sammelt Ereignisse und Tagesmesswerte bis zur Bestätigung der Speichertransaktion.
- `view::frame`, `view::analysis` und `research::results` lesen den Zustand für beide Oberflächen. `language` übersetzt strukturierte Nachrichten für Menschen. `analysis` klassifiziert Muster. Alle drei Ausgaben bleiben außerhalb der Handlungswahl.
- `Store` verwaltet SQLite. `Engine` koordiniert aktive Welten, Schreibzugriffe, Auslagerung und Wiederaufnahme. `api::handle` übersetzt die native Anfrage in Aufrufe. Im Browser vermitteln `ui/browser-client.ts`, `ui/worker.ts` und `ui/browser-db.ts` zwischen derselben Oberfläche, dem Kern und IndexedDB.

## 2 · Parameter und Größen

In JSON sind alle Konfigurationsfelder beim Erstellen optional. Unbekannte Felder und Werte außerhalb der Bereiche werden abgelehnt. Zahlen verwenden einen Dezimalpunkt. In JSON-Anfragen kann der Seed als dezimale Zeichenfolge stehen. JavaScript muss bei großen Seeds die gesondert ausgegebene Zeichenfolge `seed` verwenden. Eine Zahl in `config.seed` kann dort oberhalb von 2⁵³ − 1 gerundet sein. Namen und Bezeichnungen werden getrimmt und müssen 1 bis 80 druckbare Zeichen enthalten.

| Feld | Standard | Zulässig und Bedeutung |
| --- | ---: | --- |
| `seed` | 42 | 0 bis 18446744073709551615, ganzzahlig |
| `arithmetic` | `portable` | `portable` für Modell 0.1.1, `native` für die erste Messreihe und alte Stände |
| `size` | 512 | 32–2048, quadratische Kantenlänge |
| `population` | 100 | 0–2 × Größe² beim Start, keine nachträgliche Zielzahl |
| `shore_bias` | 0.8 | 0–1, Startgewicht für Ufernähe |
| `resources` | 1 | 0–4, Ressourcenfaktor |
| `climate` | 0 | −45 bis +45 °C, Verschiebung der Lufttemperatur |
| `rainfall` | 1 | 0–4, Niederschlagsfaktor |
| `memory`, `learning` | je 1 | 0–3, individuelle Multiplikatoren |
| `communication` | true | boolesch, strukturierte Nachrichten zulassen |
| `inheritance` | 0.75 | 0–1, Gewicht der Elternmerkmale |
| `mutation` | 0.06 | 0–0.5, Variation bei Geburt |
| `vision`, `hearing` | 9, 6 | je 0–40, Reichweiten in Feldern |
| `planning` | 12 | 0–96, begrenzte Vorausschau |
| `days_per_year` | 48 | 4–366 Tage zu 24 Stunden |
| `autosave` | 168 | 1–1.000.000 Modellstunden zwischen automatischen Ständen |
| `ranges` | `defaults()` | Objekt mit `[Minimum,Maximum]` pro Gründereigenschaft. Fehlende Intervalle werden ergänzt |

`ranges` unterstützt `age` (0–120 Jahre), `lifespan` (1–150 Jahre), `temperature` (30–43 °C), `speed` (0.1–3) sowie Werte 0–1 für `health`, `energy`, `hunger`, `thirst`, `injury`, `strength`, `endurance`, `curiosity`, `patience`, `risk`, `impulse`, `learning`, `memory`, `empathy`, `aggression`, `autonomy`, `trust`, `uncertainty` und `loss`. Die vollständigen Voreinstellungen liefert `catalog.defaults.ranges`. Gleiche Endpunkte setzen ein Merkmal fest. Ein Intervall beeinflusst die Gründergeneration. Die globale Lern- und Gedächtnisskalierung ist davon getrennt.

`tick` ist die Zahl abgeschlossener Stunden. Bei null beginnt Jahr 1, Tag 1, 00 Uhr. Stunde 24 ist das Ende des ersten Tages und zugleich die Anzeige von Tag 2, 00 Uhr. `Calendar` enthält `tick, year, day, hour, season, light, seasonal`. Die Jahreszeiten sind von 0 bis 3 ab Frühling nummeriert. `cell = y * size + x` ist ein nullbasierter Feldindex mit Ursprung links oben.

## 3 · Lokales HTTP-Protokoll

Der Desktop-Dienst beantwortet `GET /`, `GET /app.js` und `GET /app.css`. Es gibt keinen Dateiserver für beliebige Pfade. `POST /api` erwartet UTF-8-JSON mit dem Feld `op`, höchstens 262.144 Byte, `Content-Type: application/json` und `X-Genesis: 1`. `Host` muss der konkreten Dienstadresse entsprechen. Falls `Origin` gesetzt ist, muss der Ursprung identisch sein. Die Steuerung lauscht nur auf `127.0.0.1`. Ohne Angabe ist der Port 8731. Port 0 lässt das Betriebssystem wählen.

```sh
curl -H "Content-Type: application/json" -H "X-Genesis: 1" --data '{"op":"catalog"}' http://127.0.0.1:8731/api
```

```powershell
$headers = @{ "X-Genesis" = "1" }
$body = @{ op = "create"; name = "Ufer"; config = @{ seed = "42"; size = 128 } } | ConvertTo-Json
Invoke-RestMethod -Uri "http://127.0.0.1:8731/api" -Method Post -ContentType "application/json" -Headers $headers -Body $body
```

Erfolg liefert HTTP 200, standardmäßig JSON, Fehler HTTP 400 mit `{"error":"…"}`. Der Katalog und die Einzelansicht enthalten außerdem ein Feld `error` für Laufzeitfehler, beispielsweise nach einer fehlgeschlagenen Speicherung. Das Fragezeichen in der Tabelle bezeichnet optionale Eingabefelder. Sämtliche Eingaben stehen neben `op` im selben Objekt.

| `op` | Eingabe | Ausgabe und Wirkung |
| --- | --- | --- |
| `catalog` | keine | `{model,defaults,worlds}` einschließlich archivierter Welten. Jede Zeile enthält `id,name,config,seed,summary,archived,parent,fork_tick,created,changed,speed,hz,error` |
| `preview` | `seed` als Text, `size` 32–512 | Binärraster einer neuen Welt mit sonstigen Standardwerten. Kein Speichereintrag |
| `create` | `name,config` | `{id}` der neuen, pausierten Welt |
| `rename` | `id,name` | `{id}`, Name ändert keine Entscheidung |
| `archive` | `id,archived` | `{id}`, pausiert und sichert vor dem Umschalten. `false` reaktiviert |
| `speed` | `id,speed` | `{speed}`. −1 für Maximum, 0 für Pause, 1, 5, 20 oder 100 als Zielstunden pro Sekunde. `hz` ist die gemessene Rate |
| `step` | `id` | `{tick}` nach einer Stunde mit Sicherung. Erfordert eine pausierte und aktive Welt |
| `advance` | `id,from,hours` | `{tick}` nach 1–128 Stunden. Prüft Startstunde und Pause. Wiederholung einer bereits ausgeführten Anfrage wird abgelehnt. Zum Abschluss explizit pausieren oder sichern |
| `fingerprint` | `id` | `{model,tick,events,hash}` mit Weltabdruck |
| `save` | `id,label` | `{save}` mit Kennung des manuellen Standes |
| `saves` | `id` | Stände vom jüngsten zum ältesten mit `id,tick,kind,label,created,size,hash,model` |
| `branch` | `id,name,save?,changes?` | `{id}` einer eigenständigen Kopie. Ohne `save` vom aktuellen Stand. Mit `save` aus dieser Welt vom gespeicherten Zeitpunkt |
| `frame` | `id,layer?,person?,cell?` | Beobachtungsdaten einschließlich optionaler Personenakte und Felddaten |
| `raster` | `id` | Binärraster der aktuellen Welt |
| `events` | `id,filter?,before?,kind?,limit?` | Chronik, standardmäßig 50 neueste Einträge. Native Seitengröße 1–500 |
| `history` | `id,limit?,entire?` | Zeitreihe, standardmäßig letzte 240 Messpunkte. Nativ 1–50.000. `entire=true` wählt bei Bedarf echte Messpunkte über den ganzen Zeitraum aus |
| `report` | `id,period,at?` | Tages-, Jahres- oder Jahrhundertbericht für `day`, `year` oder `century`. Ohne `at` bis zur aktuellen Stunde |
| `analysis` | `id` | Detektoren und Befunde, Häufigkeiten, Ursachen, Wissensverluste, höchstens 20 aktivste Paare und belegte Datenmengen |
| `export` | `id,format` | `json` mit Zustandssummen, Belegen, Lebensläufen, Überlebenden und Paaren oder `csv` mit einer Zeile pro Lebenslauf |
| `stop` | keine | Nach erfolgreicher Sicherung aller offenen Welten `{"stopped":true}`. Beendet den Dienst |

`changes` gestattet `resources, climate, rainfall, memory, learning, communication, inheritance, mutation, vision, hearing, planning, autosave`. Ein nicht leeres Objekt wird im Zweig als **Eingriff** vermerkt. Eine spätere Änderung erzeugt die Insel und Startpersonen nicht neu. Für eine andere Startpopulation oder einen anderen Seed eine neue Welt anlegen.


## 4 · Leseformate

`frame` liefert `time,summary,people,ground,person,person_name,children,messages,life,site,layer,extinct_at,events,speed,hz,archived,error`. Die kompakten Arrays sind positionsgebunden.

- `people` enthält lebende Personen als `[id,position,action,name,age,health,previous,generation]`. `previous` ist die frühere Position, `age` das Alter in Modelljahren und `health` normiert. `ground` enthält `[cell,loose_count,shelter]`.
- `person` enthält den gegenwärtigen internen Personenstand mit Körper, Dispositionen, Planung, Erfahrung, Besitz und begrenzten Erinnerungen. Nach dem Tod ist er `null`. `life` hält auch für Verstorbene die komprimierte Biografie. `children` wird aus Abstammungsdaten ermittelt. `messages` übersetzt den aktuellen Eingangskorb. `site` liefert `tile,cell,air,rain,water,site,heat` des gewählten Feldes.
- `summary` enthält `tick,alive,generation,health,hunger,thirst,energy,knowledge,ties,trust,critical,max_distance,totals`. Generation ist das Maximum unter Lebenden. Bei Aussterben Mittelwerte nicht als Bevölkerungsschätzung interpretieren. Die laufenden Zähler `totals` umfassen Geburten und Todesfälle, Übergaben, Tausch, gemeinsame Tätigkeiten, Hilfe und Betreuung, Angriffe, Wegnahmen, Drohungen, Nachrichten, Wissen, Bewegung, Nutzung und Entscheidungsausgänge. Die exakten Feldnamen und das Verfahren für die Mittelwerte stehen in `src/observer.rs`.
- `land` (Standard), `food` und `water` verwenden das Raster und geben `layer:null` zurück. `density` und `knowledge` liefern `[cell,value]` für die lebende Bevölkerung beziehungsweise die Anzahl der Fertigkeiten ab 0,20. `ties` und `trust` liefern gerichtete `[fromCell,toCell,trust,encounters]` für Beziehungen zwischen Lebenden. `migration`, `usage`, `conflicts` und `mortality` sind kumulierte `[cell,value]` für Ankünfte, Entnahme, Konflikte und Todesfälle. Leere Felder fehlen.
- `raster` und `preview` liefern `application/octet-stream` ohne Kopfzeile. Pro Feld in Zeilenfolge acht Byte für Biom, Höhe, Fruchtbarkeit, Feuchtigkeit, Grundtemperatur, Nahrung, Holz und Stein. Die Temperatur ist ein vorzeichenbehaftetes Byte. Die anderen Werte sind vorzeichenlos. Biome 0 bis 8 sind Meer, See, Fluss, Küste, Grasland, Wald, Gebirge, Steppe und Hochgebirge. Raster und Momentaufnahme sind bei laufenden Welten getrennte Aufrufe. Für eine gemeinsame Messstunde zuerst pausieren.

Ein `Entry` umfasst `seq,tick,cell,people,kind,text,uncertainty,prior,fact`. `seq` ist weltlokal ab 1. `prior` enthält frühere Nummern. `fact` enthält, soweit vorhanden, die strukturierte Beobachtung. `uncertainty` trennt mögliche Deutungen von beobachteten Folgen. Weltweite Parameteränderungen haben keinen realen Ort und verwenden in Version 1 das Feld 0 ohne Beteiligte. Diese Einträge bei räumlichen Statistiken auslassen.

`events.filter` akzeptiert `person`, `from` und `through` als inklusive Stunden, `after` als exklusive untere Sequenzgrenze sowie `ascending` als boolesche Sortierwahl. `before` ist die exklusive obere Sequenzgrenze außerhalb des Filters. `kind` entspricht dem genauen Namen. Ältere Seiten mit `before` gleich der kleinsten erhaltenen Sequenz laden. Vorwärts mit `ascending:true` und `after` gleich der größten Nummer. Bei einer laufenden Welt für eine stabile Serie `through` festhalten.

`history` liefert den Start und abgeschlossene Tagespunkte je nach gewähltem Fenster. `report` bezieht sich auf das Intervall `(from,to]`, das `at` enthält, abgeschnitten an der aktuellen Stunde. `at:24` gehört also zum ersten Tagesbericht. Eine Stunde in der Zukunft ist ungültig. Felder sind `from,to,incomplete,start,end,start_date,end_date,change,causes,first,text`. `analysis.size` gliedert sich in Standbytes, Ereignisbytes und Tagesdatenbytes. Diese logischen Größen sind kein Maß für die gesamte Datenbankdatei.

## 5 · SQLite, Stände und Wiederaufnahme

[Schema](../src/schema.sql) mit `user_version=1`. Die Schema-, Modell- und Standversion sind unabhängig.

| Tabelle | Schlüssel | Inhalt |
| --- | --- | --- |
| `worlds` | `id` | Name, normalisierte Konfiguration und Zusammenfassung als JSON, Archivflag, `parent`, `fork_tick` und Zeitstempel |
| `saves` | `id`, Fremdschlüssel `world` | Stunde, Typ, Beschriftung, Format, Modell, Hash und komprimierte Bytes |
| `events` | `(world,seq)` | Stunde, Ort, Art und Eintrag als JSON. Zusatzindizes für Zeitpunkt und Art |
| `daily` | `(world,tick)` | Tagespunkte als JSON einschließlich Anfangsmessung |

Eine Transaktion schreibt Stand, Ereignisse, Messwerte und Weltzeile. `initial` ist der Ausgangszustand, `manual` ein benannter Stand, `auto` eine der letzten acht automatischen Sicherungen und `resume` der letzte Fortsetzungsstand. Chronik und Tageswerte bleiben unabhängig von der Rotation erhalten. Beim Verzweigen werden die dazugehörigen Belege bis zur Gabelung kopiert. Ein späteres Fortschreiben eines Zweiges ändert seine Quelle nicht. Das Archiv legt eine Welt still. Es löscht keine Geschichte.

Die Zustandsbytes enthalten `State` mit Welt und Beobachter. Format 1 ist zlib über bincode ohne Kennung und ohne das spätere Rechenprofil. Beim Lesen wird `native` ergänzt. Format 2 beginnt mit den ASCII-Bytes `GENESIS` und einem Byte `0x02`, darauf folgt zlib über bincode einschließlich `arithmetic`. `saves.hash` ist der BLAKE3-Abdruck der vollständigen gespeicherten Bytes. Er unterscheidet sich vom Weltabdruck aus `fingerprint`. Prüfsummen erkennen Abweichungen. Sie beglaubigen keine Herkunft.

`genesis verify --db PFAD [--world ID] [--replay]` öffnet nur lesend. Bei `--replay` wird vom ersten vorhandenen Zustand der jeweiligen Welt aus nachgerechnet. Für Zweige bedeutet das eine inhaltliche Wiederholung ab dem Abzweig. Die übernommene Vorgeschichte wird strukturell geprüft. Für eine durchgängige Kontrolle auch die Ausgangswelten prüfen. Datenbank und Binärstände nur aus vertrauenswürdigen Quellen laden.

## 6 · Browser, Worker und WebAssembly

Die Adresse auf GitHub Pages stellt ausschließlich statische Dateien bereit. `ui/model.ts` wählt dort die lokale Browserimplementierung. Es gibt keinen externen HTTP-Endpunkt für die Weltbefehle. `ui/browser-client.ts` sendet `{seq,op,args}` an einen Worker, Antwort `{seq,result}` oder `{seq,error}`. Zusätzlich kommen Meldungen `{status}`. Binäre Daten werden als `Uint8Array` übergeben. `mark` stellt vor einem Abzweig einen aktuellen bestätigten Stand bereit. `shutdown` sichert vor dem Beenden.

Ein Worker besitzt jeweils eine Instanz des Rust-Kerns. Die Aufrufe sind sequenziell. Die Browserfassung verwaltet `genesis-worlds-v1`, IndexedDB-Version 1, mit `worlds`, `saves`, `states`, `events` in Blöcken und `days`. `world.latest` muss vor jedem neuen Stand mit der zuletzt gelesenen ID übereinstimmen. Web Locks sperrt, sofern verfügbar, unter `genesis-welten-v1` gegen einen zweiten schreibenden Tab. Eine Speicherbestätigung erfolgt nach erfolgreicher Transaktion. Der Service-Worker-Cache enthält nur Programmdateien und den Beispielbericht.

**ABI in `src/browser.rs`.** `reserve(n)` gibt den Zeiger auf n Eingabebyte im exportierten `memory` zurück. Eingabebyte kopieren, `execute(0)` für UTF-8-JSON oder `execute(1)` für einen gepackten Stand aufrufen. Rückgabewert 0 bedeutet Erfolg, 1 Fehlertext. Ergebnis nach dem Aufruf aus `result_ptr()` und `result_size()` beziehen und vor dem nächsten Aufruf kopieren. Speicheransichten nach Wachstum neu bilden. Ein Binärstand besteht hier aus 64 ASCII-Zeichen der Prüfsumme, danach den gespeicherten Bytes.

| Kernoperation | Vertrag |
| --- | --- |
| `defaults`, `preview` | Standardkonfiguration beziehungsweise Rohkarte |
| `init`, `meta` | `init` mit `config` startet eine Welt. Beide liefern `config,seed,model,format,summary` |
| `step` | `n` von 1–64, liefert neue Stunde. Größere Anfragen teilt der Worker an Speichergrenzen |
| `pack` | Binärstand einschließlich Hashpräfix |
| `pending`, `ack` | `[events,points]` lesen und erst nach erfolgter Speicherung bestätigen |
| `intervene` | `changes` nur vom gespeicherten Ausgangsstand ohne ausstehende Einträge |
| `frame`, `fingerprint`, `raster`, `analysis` | wie beim nativen Kern. `analysis` erhält `sizes` vom Worker |
| `bounds`, `report` | Grenzen für `period,at` bestimmen. Bericht aus `period,first,last` erstellen. `last:null` verwendet die aktuelle Zusammenfassung |
| `export` | UTF-8-JSON oder CSV mit `format` |

## 7 · Austausch zwischen Geräten

`ui/transfer.ts` erzeugt eine Textdatei mit `format:"genesis-replay-1"`, `name`, `initial` mit Seed als Text, `forks:[{tick,changes}]` in Abstammungsreihenfolge, `marks:[{tick,label}]` für manuelle Stände des letzten Zweigs sowie `model,tick,events,hash` aus `fingerprint`. Rekonstruiert wird die persönliche Abfolge der Parameteränderungen aus Differenzen der Eltern- und Kindkonfiguration. Unveränderte Parameter in `changes` deshalb weglassen. Ein über die rohe API erzwungener wirkungsloser Eingriff kann sonst in der Ereigniszahl abweichen und die Prüfung scheitern lassen.

Beim Einlesen entsteht ein neuer Lauf. Zwischenzweige werden archiviert. GENESIS vergleicht Modell, Stunde, Ereigniszahl und Weltabdruck. Das ist keine direkte Prüfung jedes Chroniktextes. Bei Abbruch oder Abweichung wird der Prüflauf nach Möglichkeit als unvollständig archiviert. Für exakte Archivkopien einschließlich aller automatischen Stände ist der SQLite-Ordner bei beendetem Programm maßgeblich. Übertragen nur mit Vertrauen in die Quelldatei und genügend Zeit und Platz zum Nachrechnen.

## 8 · Optionale Leseansicht im eigenen Netz

`POST /phone` ist ausschließlich über den lokalen PC-Dienst und mit denselben Headern wie `/api` verfügbar. `status` und `stop` benötigen `id`, `start` zusätzlich `address`, eine lokale private IPv4-Adresse oder eine lokale Testadresse. Die Antwort enthält `addresses` und `current`, entweder `null` oder `{address,url,code,seconds}`. Die URL enthält einen zufälligen Schlüssel im Fragment. Der Gast sendet ihn als `X-Genesis-Key`.

Der separate Listener ist auf eine Welt, das gewählte Teilnetz und maximal 120 Minuten beschränkt. Zulässig sind `catalog` mit einer Zeile und ohne Elternverweis sowie für diese Welt `frame,raster,history,report,events,analysis`. Er kann weder Befehle an andere Welten weiterreichen noch exportieren oder steuern. Die Verbindung ist unverschlüsselt. Den Link nicht veröffentlichen. Die öffentliche Browseranwendung nutzt diese Schnittstelle nicht.

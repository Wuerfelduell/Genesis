import "./report.css"
import { downloadCase, e01Link } from "./case"
import { actions, causes, byId, coord, esc, num, html } from "./model"
import { icon, brand } from "./icons"
import { terrain } from "./terrain"
import { fact, moveTo, first, study, graph, stat } from "./evidence"
import { pairedStudy, sightStudy } from "./report-comparison"

const localFile = location.protocol === "file:"
const embedded = window.frameElement?.id === "genesis-report"
const linkTarget = embedded ? "_parent" : "_self"
const caseLink = (tick: number, short = false) => {
  const text = short ? "Stunde 34" : tick === 0 ? "Start" : "Tag " + num(tick / 24)
  return localFile
    ? `<button type="button" class="button secondary" data-case="${tick}">${icon("Download", 16)} ${text} als Datei</button>`
    : `<a class="button secondary" href="${e01Link(tick)}" target="${linkTarget}">${icon("Play", 16)} ${text} nachrechnen</a>`
}
const { people, summary, days, totals } = first
const alive = people.filter((p) => p.died === null)
const marker = (colour: string, label: string) =>
  `<span class="marker"><i style="background:${colour}"></i>${label}</span>`
const chips = (ids: number[]) => ids.map(moveTo).join(" ")
const body = byId("study")
body.innerHTML = `<header class="study-top">
 <a href="#first">${brand}</a><nav><a href="#trajectory">Verlauf</a><a href="#lives">Personen</a><a href="#patterns">Muster</a><a href="#paired">Vergleich</a><a href="#sight">Sichtweite</a>${study.replication ? '<a href="#replication">Replikation</a>' : ""}</nav>
 ${localFile || embedded ? "<span>Bericht 01</span>" : '<a class="link" href="../#home">Zur Simulation</a>'}</header>
 <article id="first" class="opening"><div>
 <div class="eyebrow"><span></span> Fallstudie E01 / Seed 42</div>
 <h1>Fünf Menschen nach<br>hundert Jahren</h1>
 <p class="lead">100 Menschen starteten ohne Rollen oder vorgegebene Beziehungen. Nach ${num(summary.hours)} Modellstunden lebten fünf ihrer Nachkommen, alle aus denselben zwei Gründerlinien.</p>
 <div class="summary-numbers">${stat("Geburten", summary.births)}${stat("Todesfälle", summary.deaths)}${stat("Am Ende", alive.length)}</div>
 <a href="#trajectory" class="button primary">Verlauf erkunden ${icon("ArrowRight", 17)}</a>
 </div>
 <figure class="e01-map"><canvas id="island" width="1024" height="1024" aria-label="Startkarte mit Todesorten und Positionen der Überlebenden am Ende"></canvas>
 <figcaption>${marker("#ffaf85", "Todesorte")}${marker("#92f6c6", "Lebend am Ende")}<small>512 × 512</small></figcaption></figure></article>
 <div class="study-key">${fact("A", "Programmierte Regel")}${fact("B", "Beobachtete Folge")}${fact("C", "Gemessenes Muster")}${fact("D", "Hypothese")}</div>
 <section id="trajectory" class="study-section">
 <div class="eyebrow">01 / Bevölkerungsverlauf</div>
 <h2>Die ersten zwei Tage</h2>
 <p class="lead">Nach 24 Stunden lebten noch alle. Einen Tag später waren es 49. Bis zum Ende der ersten Woche starben 55 Gründer an Durst. ${first.first_week_never_drank} von ihnen hatten nie erfolgreich getrunken.</p>
 <div class="study-box">
 <div class="row period-row"><h3>${icon("UsersRound")} Lebende</h3>
 <div class="range-tabs">${[
   [7, "7 Tage"],
   [48, "1 Jahr"],
   [4800, "100 Jahre"],
 ]
   .map(([d, title]) => `<button data-days="${d}">${title}</button>`)
   .join("")}</div></div>
 <div id="trajectory-plot" class="study-plot"></div>
 <div class="picker"><div class="day-step"><button id="prev-day" class="icon quiet" aria-label="Vorheriger Tag">${icon("ChevronLeft", 16)}</button><label>Tag <input id="exact-day" type="number" step="1" min="0" max="4800" inputmode="numeric" aria-label="Modelltag eingeben"></label><button id="next-day" class="icon quiet" aria-label="Nächster Tag">${icon("ChevronRight", 16)}</button></div><output id="selected-day"></output>
 <input type="range" min="0" max="4800" value="4800" step="1" id="day" aria-label="Vergangene Modelltage"></div>
 <div class="summary-numbers" id="day-summary"></div>
 <div class="case-action"><div>
 <h3>Den gewählten Tag selbst untersuchen</h3>
 <p class="smallprint">${localFile ? "Lade die kleine Verlaufsdatei herunter und öffne sie in GENESIS über „Welt einlesen“." : "GENESIS legt nach deiner Bestätigung eine eigene Welt an. Sie öffnet pausiert am Ende des gewählten Tages."} Die Wiederholung nutzt Modell 0.1.1.</p></div>
 <div id="day-action"></div></div></div>
 <div class="two-col narrative">
 <div><h3>Ausgangsort und frühe Sterblichkeit</h3>
 <p class="smallprint">Anteil bis Stunde 168 Verstorbener pro Entfernung zur nächsten Trinkmöglichkeit am Anfang.</p>
 ${first.initial_water.map((row, i) => `<div class="level"><span>${["Direkt", "1–3 Felder", "4–7 Felder", "Ab 8 Feldern"][i]}</span><div><i style="width:${(100 * row.first_week_deaths) / row.founders}%;background:#efa675"></i></div><b>${row.first_week_deaths} / ${row.founders}</b></div>`).join("")}
 ${fact("A", "Die kürzeste Strecke wurde nachträglich mit acht Nachbarn berechnet. Die Personen selbst kannten sie nicht.")}
 </div>
 <div><h3>Die Todesursachen im Jahrhundert</h3>
 <div class="strip">${Object.entries(first.causes)
   .sort((a, b) => b[1] - a[1])
   .map(
     ([, v], i) =>
       `<i style="flex:${v};background:${["#83c8ea", "#edbc82", "#ab9ade", "#ef9582"][i]}"></i>`,
   )
   .join("")}</div>
 <div class="cause-list">${Object.entries(first.causes)
   .sort((a, b) => b[1] - a[1])
   .map(([k, v], i) => marker(["#83c8ea", "#edbc82", "#ab9ade", "#ef9582"][i], causes[k] + " · " + v))
   .join("")}</div>
 ${fact("B", `${moveTo(18)} starb in Stunde 35 an Durst, obwohl Wasser bereits erreichbar war. Der Körperzustand verschlechterte sich vor der nächsten Entscheidung.`)}
 <div class="case-short">${caseLink(34, true)}<span>Prüfe die letzte Stunde von Person #18.</span></div>
 ${fact("D", "Die Startlage könnte die frühe Selektion erklären. Die Entfernung allein reicht dafür nicht aus.")}
 </div></div></section>
 <section id="lives" class="study-section">
 <div class="eyebrow">02 / Lebensläufe</div>
 <h2>${people.length} einzelne Geschichten</h2>
 <p class="lead">Die fünf Überlebenden stammen von ${moveTo(15)} und ${moveTo(23)} ab. Die Modellregeln schließen nahe Verwandtschaft bei der Fortpflanzung nicht aus.</p>
 <div class="subject-links">${chips(alive.map((p) => p.id))}</div>
 <div class="study-box"><div class="row life-picker"><h3>${icon("UserRound")} Personenakte</h3>
 <label>Person auswählen<select id="subject">${people.map((p) => `<option value="${p.id}">#${p.id} · ${esc(p.name)} · ${p.died ? "† h " + num(p.died) : "lebend"}</option>`).join("")}</select></label></div>
 <div id="life" aria-live="polite"></div></div>
 </section>
 <section id="patterns" class="study-section">
 <div class="eyebrow">03 / Muster und Gegenproben</div>
 <h2>Zusammenarbeit über viele Tage</h2>
 <p class="lead">${num(summary.durable_joint_pairs)} Paare erfüllten die Schwelle für wiederholtes gemeinsames Ernten. ${moveTo(12)} und ${moveTo(101)} ernteten an ${first.best_pair.joint.days} Tagen zusammen und tauschten an ${first.best_pair.exchange.days} Tagen Gegenstände. Die beiden waren Elternteil und Kind.</p>
 <div class="two-col examples">
 ${Object.values(first.findings)
   .sort((a, b) => a.tick - b.tick)
   .map(
     (f) => `<details class="study-box">
 <summary><span>${esc(f.rule === "Tauschmedium" ? "Indirekte Tauschketten" : f.rule)}</span><b>h ${num(f.tick)}</b> ${icon("ChevronDown", 16)}</summary>
 ${fact("C", esc(f.evidence))}${fact("D", esc(f.limit))}<div class="subject-links">${chips(f.people)}</div></details>`,
   )
   .join("")}</div>
 ${fact("B", `Aus ${num(totals.offers)} abgegebenen Angeboten wurden ${num(totals.trades)} erfolgreiche Tauschereignisse registriert. ${num(summary.repeated_trade_pairs)} Paare tauschten an mindestens drei Tagen über mindestens 48 Stunden.`)}
 ${fact("D", "Auch mehrfach weitergegebenes Holz bleibt direkt nützlich. Hier fehlt ein Beleg für Geld, festgelegte Berufe oder eine politische Ordnung.")}
 </section>
 <section class="study-section" id="learning">
 <div class="eyebrow">04 / Lernen und Verlust</div><h2>Was wurde später angewandt?</h2>
 <div class="summary-numbers">${stat("Lernimpulse ≥ 0,20", num(totals.learned))}${stat("Spätere Ausführungen", num(summary.later_practiced))}${stat("Davon über Eltern", num(first.learned_parent))}${stat("Verluste bei Tod", num(totals.lost_at_death))}</div>
 <div class="two-col"><div>
 <h3>Häufigste bestätigte Lernverbindungen</h3>
 <p class="smallprint">Erfolgreiche Ausführung innerhalb von 1 bis 72 Stunden nach einem beobachteten Schwellenübertritt.</p>
 ${Object.entries(first.learned_followed_by_practice)
   .sort((a, b) => b[1] - a[1])
   .slice(0, 7)
   .map(
     ([k, v]) =>
       `<div class="level"><span>${actions[k]}</span><div><i style="width:${(100 * v) / Math.max(...Object.values(first.learned_followed_by_practice))}%"></i></div><b>${num(v)}</b></div>`,
   )
   .join("")}
 </div><div>
 ${fact("A", "Die Handlungsmöglichkeiten sind angeboren. Übung, Beobachtung und Berichte verändern die erwartete Wirkung. Der Grenzwert 0,20 dient der Auswertung.")}
 ${fact("B", `An ${first.lost_globally.Exchange} Tagesgrenzen sank die Zahl der Menschen mit einem Fertigkeitswert ab 0,20 für Tauschen auf null. Der letzte Tausch gelang in Stunde 114.959. Am Ende des Versuchs lag bei allen der Wert unter dieser Schwelle.`)}
 ${fact("D", "Eine Handlung nach einer Beobachtung kann auch durch eigene Erfahrung zustande gekommen sein. Aus den Messwerten lässt sich keine bewusste Lehre ableiten.")}</div>
 </div></section>
 <section id="paired" class="study-section"></section>
 <section id="sight" class="study-section"></section>
 ${study.replication ? '<section id="replication" class="study-section"></section>' : ""}
 <section class="study-section method"><h2>Wie dieser Bericht zu lesen ist</h2>
 <p>Die Auswertung beruht auf ${num(study.checks.runs)} Läufen mit ${num(study.checks.persons)} Lebensläufen, ${num(study.checks.days)} vollständigen Modelltagen und ${num(study.checks.events)} archivierten Ereignissen. Die Chronik verdichtet häufige Tätigkeiten. Eine fehlende Meldung schließt die Handlung nicht aus.</p>
 <p>Ein Modelljahr hat 48 Tage zu 24 Stunden. Eine Personenstunde entspricht einer lebenden Person am Ende eines Schrittes. Ereignisse an derselben Stelle können sich auf der Karte überdecken. Markiert ist die letzte erfasste Position auf der Ausgangslandschaft.</p>
 <p>Dieser Versuch beschreibt ein künstliches Modell. Die Kriterien für eine komplexe Gesellschaft sind nicht vollständig operationalisiert. Aus diesen Beobachtungen lassen sich keine allgemeinen Schlüsse über Menschen ziehen.</p>
 <p>Die Messreihen verwendeten Modell 0.1.0 unter Windows. Neue Welten verwenden ab 0.1.1 dieselbe Rechenbibliothek auf PC und Handy. Für Seed 42 hat die Wiederholung im neuen Modell alle Ereignisse und Tageszahlen bestätigt. Andere Seeds können durch geänderte Rundung anders verlaufen.</p>
 <code>genesis-0.1.0 · detectors-1 · Endzustand E01<br>${summary.hash}</code>
 <p class="smallprint">${location.protocol === "file:" ? "Protokolle, Gegenbeispiele und Grenzen stehen in docs/ERGEBNISSE.md. Die Messdaten liegen unter docs/daten." : '<a class="link" href="https://github.com/Wuerfelduell/Genesis/blob/main/docs/ERGEBNISSE.md" rel="noreferrer">Ausführlicher Bericht</a> · <a class="link" href="https://github.com/Wuerfelduell/Genesis/tree/main/docs/daten" rel="noreferrer">Messdaten auf GitHub</a>'} Alle Diagramme dieser Datei sind offline verfügbar.</p>
 <a href="#first" class="button secondary">Zum Anfang</a></section>`

function island() {
  const n = summary.size,
    raw = Uint8Array.from(atob(byId("map").textContent!), (c) => c.charCodeAt(0))
  const canvas = byId<HTMLCanvasElement>("island"),
    g = canvas.getContext("2d")!
  const image = terrain(raw, n)
  g.drawImage(image, 0, 0, canvas.width, canvas.height)
  g.fillStyle = "#08212f40"
  g.fillRect(0, 0, canvas.width, canvas.height)
  const scale = canvas.width / n
  for (const living of [false, true])
    for (const p of people) {
      if (living !== (p.died === null)) continue
      const x = ((p.last_cell % n) + 0.5) * scale,
        y = (Math.floor(p.last_cell / n) + 0.5) * scale
      g.fillStyle = living ? "#9dfed2" : "#ffba87de"
      g.strokeStyle = living ? "#0f4738" : "#723c25"
      g.lineWidth = living ? 3 : 1.75
      g.beginPath()
      g.arc(x, y, living ? 8 : 4.7, 0, 2 * Math.PI)
      g.fill()
      g.stroke()
      if (living) {
        g.strokeStyle = "#caffdf8a"
        g.lineWidth = 1.5
        g.beginPath()
        g.arc(x, y, 22, 0, 2 * Math.PI)
        g.stroke()
      }
    }
}

const slider = byId<HTMLInputElement>("day"),
  plot = byId("trajectory-plot")
function dayChanged() {
  const k = Number(slider.value),
    d = days[k]
  exact.value = String(k)
  prev.disabled = k === 0
  next.disabled = k === Number(slider.max)
  html("selected-day", num(k * 24) + " h")
  html("day-action", caseLink(k * 24))
  html(
    "day-summary",
    stat("Lebend", d[0]) +
      stat("Geburten", d[1]) +
      stat("Todesfälle", d[2]) +
      stat("Gemeinsame Ernten", num(d[3])) +
      stat("Tauschvorgänge", num(d[4])),
  )
  graph(
    plot,
    [
      {
        color: "#8ce5bd",
        name: "Bevölkerung",
        points: days.slice(0, Number(slider.max) + 1).map((r) => r[0]),
      },
    ],
    " T",
    k,
  )
}
const exact = byId<HTMLInputElement>("exact-day"),
  prev = byId<HTMLButtonElement>("prev-day"),
  next = byId<HTMLButtonElement>("next-day")
exact.onchange = () => {
  const day = exact.valueAsNumber
  if (Number.isInteger(day) && day >= 0 && day <= 4800) {
    if (day > Number(slider.max)) span(day > 48 ? "4800" : "48")
    slider.value = String(day)
  }
  dayChanged()
}
exact.onkeydown = (e) => {
  if (e.key === "Enter") exact.blur()
}
prev.onclick = () => {
  slider.stepDown()
  dayChanged()
}
next.onclick = () => {
  slider.stepUp()
  dayChanged()
}
slider.oninput = dayChanged
function span(max: string) {
  slider.max = max
  slider.value = max
  body
    .querySelectorAll<HTMLButtonElement>("[data-days]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.days === max)))
  dayChanged()
}
function point(e: PointerEvent) {
  const box = plot.getBoundingClientRect()
  slider.value = String(
    Math.round(((e.clientX - box.left - 37) / Math.max(1, box.width - 57)) * Number(slider.max)),
  )
  dayChanged()
}
plot.onpointerdown = (e) => {
  plot.setPointerCapture(e.pointerId)
  point(e)
}
plot.onpointermove = (e) => {
  if (plot.hasPointerCapture(e.pointerId)) point(e)
}
new ResizeObserver(dayChanged).observe(plot)
const subject = byId<HTMLSelectElement>("subject")
function reveal(id: number) {
  const p = people[id - 1],
    kids = people.filter((k) => k.parents?.includes(id)).map((k) => k.id)
  subject.value = String(id)
  const labels = (s: string) => `<span class="chip">${esc(s)}</span>`
  html(
    "life",
    `<div class="life-title"><h3>${esc(p.name)} <small>#${p.id}</small></h3><span class="${p.died ? "amber" : "mint"}">${p.cause ? causes[p.cause] + " · † h " + num(p.died!) : "Am Ende lebend"}</span></div>
 <div class="summary-numbers">${stat("Alter", num(p.age, 1) + " Jahre")}${stat("Generation", p.generation)}${stat("Geburt", p.born ? "h " + num(p.born) : "Startbestand")}${stat("Erstes Trinken", p.first_drink ? "h " + num(p.first_drink) : "nie")}</div>
 <div class="two-col"><div>
 <p>Eltern · ${p.parents ? chips(p.parents) : "unbekannt"}</p><p>Kinder · ${chips(kids) || "keine"}</p>
 <p class="smallprint">Startfeld ${coord(p.origin, 512)} · Letztes Feld ${coord(p.last_cell, 512)}<br>${num(p.attempts)} Entscheidungen · ${num(p.moves)} Ortswechsel</p>
 <h4>Häufigste erfolgreiche Handlungen</h4>
 <div class="chips">${p.top.map(([k, v]) => labels(actions[k] + " · " + num(v))).join("") || "Keine"}</div></div>
 <div><h4>Fähigkeiten ab 0,20 ${p.died ? "beim Tod" : "am Ende"}</h4>
 <div class="chips">${p.skills.map((k) => labels(actions[k])).join("") || "Keine über der Schwelle"}</div>
 <p class="smallprint">${num(p.learned)} durch Beobachtung oder Mitteilung registrierte Schwellenübertritte. Wiederholungen sind möglich.</p></div></div>`,
  )
}
subject.onchange = () => reveal(Number(subject.value))
body.onclick = (e) => {
  const b = (e.target as Element).closest("button")
  if (!b) return
  if (b.dataset.case) downloadCase(Number(b.dataset.case))
  if (b.dataset.days) span(b.dataset.days)
  if (b.dataset.subject) {
    reveal(Number(b.dataset.subject))
    byId("lives").scrollIntoView({ block: "start" })
  }
}
island()
span("7")
slider.value = "2"
dayChanged()
reveal(alive[0].id)
pairedStudy("paired", study.paired)
sightStudy()
if (study.replication) pairedStudy("replication", study.replication)
if (embedded)
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="https://"]'))
    link.target = "_blank"

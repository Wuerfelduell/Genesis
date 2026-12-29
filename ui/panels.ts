import { actions, causes, esc, num, pct, materials, coord, date, goals, traits, bytes } from "./model"
import type {
  WorldRow,
  Item,
  Values,
  Decision,
  Frame,
  Entry,
  Report,
  Analysis,
  Save,
  Person,
  Life,
  Site,
  Dot,
  Summary,
} from "./model"
import { btn, icon } from "./icons"
import type { Icon } from "./icons"
import { chart, metricSelect } from "./charts"
import type { Metric } from "./charts"
const none = (text: string) => `<p class="note">${text}</p>`
const row = (label: string, value: string | number) =>
  `<div class="detail"><span>${label}</span><b>${value}</b></div>`
const heading = (ic: Icon, label: string, extra = "") =>
  `<div class="row heading"><h3>${icon(ic, 17)}${label}</h3>${extra}</div>`
const bar = (label: string, v: number, color = "var(--green)", value = pct(v)) =>
  `<div class="bar">${row(label, value)}<div><i style="width:${Math.min(100, Math.max(0, v * 100))}%;background:${color}"></i></div></div>`
const personLink = (id: number) =>
  `<button class="link" data-act="person" data-person="${id}">#${id}</button>`
const locate = (cell: number, n: number) =>
  `<button class="link" data-act="locate" data-cell="${cell}">${icon("MapPin", 13)} ${coord(cell, n)}</button>`
const accordion = (id: string, label: string, content: string, count?: number, open = false) =>
  `<details data-section="${id}" class="fold" ${open ? "open" : ""}><summary>${label} ${count === undefined ? "" : `<small>${count}</small>`}</summary>${content || none("Keine Einträge.")}</details>`
export function overview(w: WorldRow, f: Frame, points: Summary[]) {
  const s = f.summary,
    t = s.totals
  return `<div class="panel-title"><div><div class="eyebrow">Welt #${w.id}</div><h2>${esc(w.name)}</h2></div>${btn("rename", "Pencil", "Umbenennen", "icon quiet")}</div>
 <div class="note seed">Seed ${w.seed} · ${w.config.size} × ${w.config.size} Felder · ${w.config.arithmetic === "portable" ? "Modell 0.1.1" : "Modell 0.1.0"}</div>
 ${w.parent ? `<a href="#world/${w.parent}" class="parent">${icon("GitBranch", 15)} Abzweig von #${w.parent} · Stunde ${w.fork_tick}</a>` : ""}
 ${f.extinct_at !== null ? `<div class="alert">${icon("Info")}<div>${f.extinct_at === 0 ? "Ohne Startbevölkerung" : "Ausgestorben in Stunde " + f.extinct_at}. Die Umwelt bleibt aktiv.</div></div>` : ""}
 <section class="summarybox"><div class="row"><div><div class="micro">Bevölkerung</div><strong class="big">${num(s.alive)}</strong> <span class="note">/ ${num(w.config.population)} gestartet</span></div>
 <div class="births"><span>+${num(t.births)} Geburten</span><span>−${num(t.deaths)} Todesfälle</span></div></div>
 ${chart([{ label: "Lebend", data: points }], "alive")}</section>
 ${
   s.alive
     ? `${heading("HeartPulse", "Körperzustand", "<small>Mittelwerte</small>")}
 ${bar("Gesundheit", s.health)}${bar("Energie", s.energy, "#d1e899")}${bar("Hunger", s.hunger, "var(--gold)")}${bar("Durst", s.thirst, "#86c8f0")}
 <div class="note">${s.critical} über der Hunger- oder Durstschwelle</div>`
     : ""
 }
 <div class="factgrid">${[
   ["Network", "Kontakte", s.ties],
   ["Brain", "Fähigkeiten Ø", s.alive ? num(s.knowledge, 1) : "–"],
   ["GitBranch", "Generation", s.alive ? s.generation : "–"],
   ["Activity", "Handlungen", num(t.decisions)],
 ]
   .map(
     ([ic, label, v]) => `<div>${icon(ic as Icon, 16)}<span>${label}</span><strong>${v}</strong></div>`,
   )
   .join("")}</div>
 ${btn("residents", "UsersRound", "Bewohner ansehen", "secondary full")}
 ${accordion("params", "Modellparameter", parameters(w))}
 <div class="note caption">${icon("Eye", 15)} Beobachtermodus · Keine Steuerung der Personen</div>`
}
function parameters(w: WorldRow) {
  const c = w.config
  return (
    row("Klima", num(c.climate, 1) + " °C Δ") +
    row("Ressourcen", num(c.resources, 2) + "×") +
    row("Regen", num(c.rainfall, 2) + "×") +
    row("Ufernähe", pct(c.shore_bias)) +
    row("Sicht / Gehör", c.vision + " / " + c.hearing) +
    row("Planung", c.planning + " h") +
    row("Gedächtnis / Lernen", num(c.memory, 2) + " / " + num(c.learning, 2)) +
    row("Vererbung / Variation", pct(c.inheritance) + " / " + pct(c.mutation)) +
    row("Kommunikation", c.communication ? "An" : "Aus") +
    row("Jahr", c.days_per_year + " Tage") +
    row("Autospeichern", c.autosave + " h") +
    Object.entries(c.ranges)
      .map(([k, [lo, hi]]) => row(traits[k], num(lo, 2) + " – " + num(hi, 2)))
      .join("")
  )
}
export function residentRows(dots: Dot[], search: string, limit: number) {
  const q = search.toLowerCase().trim()
  const people = dots.filter((d) => (d[3] + " #" + d[0] + " " + actions[d[2]]).toLowerCase().includes(q))
  return (
    people
      .slice(0, limit)
      .map(
        ([
          id,
          ,
          a,
          name,
          age,
          health,
        ]) => `<button class="resident" data-act="person" data-person="${id}"><span class="avatar" style="--hue:${(id * 127) % 360}">${name[0]}</span><div><b>${esc(name)} <small>#${id}</small></b><small>${num(age, 1)} Jahre · ${actions[a]}</small></div>
 <span class="vital ${health < 0.45 ? "low" : ""}">${icon("HeartPulse", 14)} ${pct(health)}</span>${icon("ChevronRight", 16)}</button>`,
      )
      .join("") +
    (people.length > limit ? btn("more-people", "Plus", "Mehr anzeigen", "secondary full") : "") +
    (people.length ? "" : none("Keine lebende Person gefunden."))
  )
}
function object(item: Item) {
  return `<div class="record"><b>${materials[item.stamp.kind]} #${item.stamp.id}</b><p>${num(item.mass, 2)} kg · ${num(item.length, 2)} × ${num(item.width, 2)} m · ${num(item.heat, 1)} °C</p><p>Härte ${pct(item.hardness)} · Schärfe ${pct(item.sharpness)} · Stabilität ${pct(item.stability)} · Haltbarkeit ${pct(item.durability)} · Brennbarkeit ${pct(item.flammability)} · Leitfähigkeit ${pct(item.conductivity)} · Nährwert ${num(item.nutrition, 2)} · Tragfähigkeit ${num(item.capacity, 2)}</p></div>`
}
function decision(d: Decision, w: WorldRow) {
  const o = d.choice,
    a = d.alternatives[0]
  let why = ""
  if (a) {
    const parts: [string, number][] = [
      ["Antrieb", o.need - a.need],
      ["Erfahrung", o.learned - a.learned],
      ["Variation", o.variation - a.variation],
      [
        "geringere gewichtete Kosten",
        a.need + a.learned + a.variation - a.score - (o.need + o.learned + o.variation - o.score),
      ],
    ]
    const [label, contribution] = parts.sort((x, y) => y[1] - x[1])[0]
    why = `<p>Abstand zu „${actions[a.action]}“${a.with ? " mit #" + a.with : ""} · ${num(o.score - a.score, 3)}. ${contribution > 0 ? `Größter Vorteil im direkten Vergleich war ${label} (+${num(contribution, 3)}).` : "Bei Gleichstand galt die Reihenfolge der Optionen."}${o.score - o.variation < a.score - a.variation ? " Ohne die Zufallsanteile läge diese Alternative vorn." : ""}</p>`
  }
  return `<article class="record"><small>${date(d.tick, w.config)} · ${d.considered} Optionen</small>
 <h4>${actions[o.action]} ${o.with ? personLink(o.with) : ""} ${o.at !== null ? locate(o.at, w.config.size) : ""}</h4>
 <p>Ziel war „${goals[o.goal]}“. Der höchste Nutzen lag bei ${num(o.score, 3)}. Er setzt sich aus Antrieb ${num(o.need, 3)}, Erfahrung ${num(o.learned, 3)}, gewichteten Kosten ${num(o.need + o.learned + o.variation - o.score, 3)} und Variation ${num(o.variation, 3)} zusammen.</p>${why}
 <div class="detail"><span>${d.success ? "Ausgeführt" : "Gescheitert"}</span><b>Rückmeldung ${num(d.reward, 3)}</b></div>
 <small>Nächstbeste Alternativen</small>${d.alternatives.map((a) => row(actions[a.action] + (a.with ? " #" + a.with : ""), num(a.score, 3))).join("")}</article>`
}
const topics: Record<string, string> = {
  Location: "Ortsangabe",
  Need: "Bitte",
  Offer: "Angebot",
  Danger: "Warnung",
  Person: "Person",
  Observation: "Beobachtung",
  Past: "Erlebnis",
  Intent: "Absicht",
  Technique: "Vorgehensweise",
  Threat: "Drohung",
  Refusal: "Ablehnung",
}
export function personPanel(w: WorldRow, p: Person, follow: boolean, f: Frame) {
  const b = p.body,
    c = w.config,
    mem = p.memory
  const age = b.age_hours / (24 * c.days_per_year)
  const episodes = (v: typeof mem.short) =>
    [...v]
      .reverse()
      .map(
        (e) =>
          `<div class="record">${row(actions[e.action] + (e.with ? " " + personLink(e.with) : ""), locate(e.cell, c.size))}<p>Stunde ${e.tick} · Gewicht ${num(e.weight, 2)} · Gefühl ${num(e.feeling, 2)} · ${e.repeats}×</p></div>`,
      )
      .join("")
  return `<div class="row"><button class="link" data-act="residents">${icon("ArrowLeft", 15)} Bewohner</button>${btn("overview", "X", "Schließen", "icon quiet")}</div>
 <div class="person-head"><div class="avatar" style="--hue:${(p.id * 127) % 360}">${p.name[0]}</div><div><h2>${esc(p.name)} <small>#${p.id}</small></h2>
 <small>${num(age, 1)} Jahre · Generation ${p.generation}</small></div></div>
 <div class="row person-tools">${locate(p.position, c.size)}${btn("follow", "Focus", follow ? "Verfolgung lösen" : "Kamera folgen lassen", follow ? "primary" : "secondary")}</div>
 <div class="task"><small>Aktuelle Tätigkeit</small><h3>${actions[p.action]}</h3>
 ${p.decisions.length ? `<span>${goals[p.decisions.at(-1)!.choice.goal]}</span>` : "<span>Erste Entscheidung steht aus</span>"}</div>
 ${bar("Gesundheit", b.health)}${bar("Energie", b.energy, "#d1e899")}${bar("Hunger", b.hunger, "var(--gold)")}${bar("Durst", b.thirst, "#86c8f0")}
 ${row("Körpertemperatur", num(b.temperature, 1) + " °C")}${row("Verletzungen", pct(b.injury))}
 ${row("Eltern", p.parents[0] ? p.parents.map((id) => (id ? personLink(id) : "–")).join(" · ") : "Startbevölkerung")}
 ${offspring(f, p.id)}
 ${p.gestation ? row("Geburt frühestens", date(p.gestation.due, c)) : ""}${age < 2 ? row("Letzte Betreuung", "Stunde " + p.last_care) : ""}
 ${accordion(
   "decisions",
   "Entscheidungen und Gründe",
   p.decisions
     .slice()
     .reverse()
     .map((d) => decision(d, w))
     .join(""),
   p.decisions.length,
 )}
 ${accordion(
   "genome",
   "Körper und Persönlichkeit",
   Object.entries(p.genome)
     .map(([k, v]) => row(traits[k], num(v, 2)))
     .join(""),
 )}
 ${accordion("inventory", "Inventar", p.inventory.map(object).join(""), p.inventory.length)}
 ${accordion("skills", "Fähigkeiten", mem.skills.map((s) => `<div class="record">${bar(actions[s.action], s.level)}<p>${s.practice}× erprobt · ${s.witnessed} Lernimpulse · Erwartung ${num(s.expected, 2)} ${s.source ? " · zuletzt von " + personLink(s.source) : ""}</p></div>`).join("") + row("Werkzeugversuche", p.tools.samples), mem.skills.length)}
 ${accordion("places", "Bekannte Orte", mem.places.map((q) => `<div class="record">${row(materials[q.resource], locate(q.cell, c.size))}<small>Stunde ${q.tick} · Sicherheit ${pct(q.confidence)} · ${q.reported_by ? "von " + personLink(q.reported_by) : "selbst gesehen"}</small></div>`).join(""), mem.places.length)}
 ${accordion("relations", "Beziehungen", p.social.relations.map((r) => `<div class="record">${row(personLink(r.peer) + " · " + r.encounters + " Kontakte", num(r.trust, 2) + " Vertrauen")}<p>Furcht ${pct(r.fear)} · Letzter Kontakt h ${r.last}</p></div>`).join(""), p.social.relations.length)}
 ${accordion(
   "messages",
   "Mitteilungen",
   p.social.inbox
     .slice()
     .reverse()
     .map((m, index) => {
       const key = typeof m.content === "string" ? m.content : Object.keys(m.content as object)[0]
       return `<div class="record">${row("h " + num(m.tick) + " · " + topics[key], m.accepted ? "Akzeptiert" : "Verworfen")}<p>${personLink(m.from)} ${esc(f.messages[p.social.inbox.length - 1 - index])}.</p></div>`
     })
     .join(""),
   p.social.inbox.length,
 )}
 ${accordion("short", "Kurzzeitgedächtnis", episodes(mem.short), mem.short.length)}
 ${accordion("long", "Langzeitgedächtnis", episodes(mem.long), mem.long.length)}`
}
function offspring(f: Frame, id: number) {
  return `${f.children.length ? row("Kinder", f.children.map(personLink).join(" · ")) : ""}${btn("biography", "BookOpen", "Chronik dieser Person", "secondary full", `data-person="${id}"`)}`
}
export function deadPanel(w: WorldRow, l: Life | null, f: Frame) {
  if (!l) return none("Person nicht gefunden.")
  return `<button class="link" data-act="residents">${icon("ArrowLeft", 14)} Bewohner</button><h2>${esc(f.person_name)} #${l.id}</h2>
 <p>Verstorben · ${date(l.died!, w.config)}</p>
 ${row("Modellursache", causes[l.cause!] || "–")}${row("Alter", num(l.final_age || 0, 1) + " Jahre")}${row("Letzter Ort", locate(l.last_cell, w.config.size))}
 ${row("Generation", l.generation)}${l.parents ? row("Eltern", l.parents.map(personLink).join(" · ")) : ""}
 ${offspring(f, l.id)}${heading("Brain", "Fähigkeiten beim Tod")}${l.lost.map((a) => actions[a]).join(", ") || "Keine über der Schwelle."}
 ${heading("Activity", "Erfolgreiche Handlungen")}${ranking(l.successes, actions)}`
}
const biomes: Record<string, string> = {
  Ocean: "Meer",
  Lake: "See",
  River: "Fluss",
  Coast: "Küste",
  Grass: "Grasland",
  Forest: "Wald",
  Mountain: "Gebirge",
  Steppe: "Steppe",
  Alpine: "Hochgebirge",
}
export function sitePanel(w: WorldRow, s: Site, f: Frame) {
  const t = s.tile,
    h = s.heat
  return `<div class="row">${heading("MapPin", "Feld " + coord(s.cell, w.config.size))}${btn("overview", "X", "Schließen", "icon quiet")}</div><h2>${biomes[t.biome]}</h2>
 ${row("Lufttemperatur", num(s.air, 1) + " °C")}${row("Niederschlagsindex", num(s.rain, 2))}${row("Höhe", t.height)}${row("Süßwasser erreichbar", s.water ? "Ja" : "Nein")}
 ${bar("Bodenfruchtbarkeit", t.fertility / 255)}${bar("Nutzungsschäden", t.wear / 255, "var(--gold)")}
 ${heading("Leaf", "Vorräte")}${bar("Nahrung", t.food / 255, "#efcf72", String(t.food))}${bar("Holz", t.wood / 255, "#97cb7d", String(t.wood))}${bar("Stein", t.stone / 255, "#adbac0", String(t.stone))}
 ${s.site?.pile ? heading("SquareStack", "Stapel") + object(s.site.pile) : ""}${s.site?.loose.length ? heading("Backpack", "Abgelegte Objekte") + s.site.loose.map(object).join("") : ""}
 ${heading("History", "Seit Beginn")}${row("Ankünfte", h?.moves || 0)}${row("Entnommene Einheiten", h?.extracted || 0)}${row("Konflikte", h?.conflicts || 0)}${row("Todesfälle", h?.deaths || 0)}
 ${heading("UsersRound", "Personen auf dem Feld")}${residentRows(
   f.people.filter((d) => d[1] === s.cell),
   "",
   Infinity,
 )}`
}
function ranking(data: Values, labels: Record<string, string>) {
  return (
    Object.entries(data)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => row(labels[k] || esc(k), num(v)))
      .join("") || none("Noch keine Messung.")
  )
}
export function analysisPanel(f: Frame, a: Analysis, points: Summary[], metric: Metric) {
  const findings = Object.values(a.findings),
    t = f.summary.totals
  return `${heading("FlaskConical", "Forschung", `<small>${esc(a.analysis)}</small>`)}
 <div class="summarybox">${metricSelect(metric)}${chart([{ label: "Verlauf", data: points }], metric)}<div class="note">Modellstunden · bis zu 500 Tageswerte und aktueller Stand. Mittelwerte nur bei lebender Bevölkerung.</div></div>
 <div class="row exports">${btn("csv", "Download", "Personen-CSV", "secondary")}${btn("json", "Download", "Bericht-JSON", "secondary")}</div>
 ${heading("Network", "Muster", `<small>${findings.length} Schwellen erreicht</small>`)}
 ${findings.map((v) => `<div class="record finding"><small>Stunde ${v.tick}</small><h4>${esc(v.rule)}</h4><p>${esc(v.evidence)}</p><p class="caution">${esc(v.limit)}</p></div>`).join("") || none("Bisher hat kein beobachtetes Muster die festgelegten Schwellen erreicht.")}
 ${heading("Activity", "Beobachtete Folgen")}
 ${row("Spitzenbevölkerung", a.peak)}${row("Personenstunden", num(a.person_hours))}${row("Höchste Generation", a.peak_generation)}
 ${row("Freiwillige Übergaben", num(t.gifts))}${row("Angebote / Tausch", num(t.offers) + " / " + num(t.trades))}
 ${row("Gemeinsame Ernten", num(t.joint))}${row("Hilfe / Betreuung", num(t.aid) + " / " + num(t.care))}
 ${row("Angriffe / Wegnahmen", num(t.attacks) + " / " + num(t.thefts))}${row("Mitteilungen", num(t.messages))}
 ${row("Lernimpuls mit späterer Praxis", a.chain_count)}${row("Längstes stabiles Netz", a.group_days + " Tage")}
 ${accordion("actions", "Entscheidungen", ranking(a.counts, actions))}
 ${accordion("causes", "Todesursachen", ranking(a.causes, causes))}
 ${accordion("skills", "Wissen am letzten Tagesende", ranking(a.skills, actions))}
 ${accordion("losses", "Wissensverluste in der Population", none("Zahl der Tageswechsel von mindestens einer Person mit Kenntnisstand ≥ 0,20 auf keine.") + ranking(a.losses, actions))}
 ${accordion("dyads", "Häufige Kontakte", a.pairs.map((v) => row(personLink(v.low) + " ↔ " + personLink(v.high), v.exchange.count + " Tausch · " + v.joint.count + " Ernten")).join(""))}
 ${heading("Database", "Auf Datenträger")}${row("Speicherstände", bytes(a.size[0]))}${row("Chronik", bytes(a.size[1]))}${row("Tageswerte", bytes(a.size[2]))}
 ${none("Alle Befunde gelten für dieses Modell. Die Kriterien stehen in docs/EMERGENZ.md.")}`
}
export function chronicle(
  w: WorldRow,
  r: Report,
  events: Entry[],
  kind: string,
  period: string,
  at: number | null,
  back: boolean,
  onlyPeriod: boolean,
  ascending: boolean,
  subject?: number,
) {
  const opts = [
    "Geburt",
    "Tod",
    "Abstammung",
    "Muster",
    "Kooperation",
    "Tausch",
    "Übergabe",
    "Konflikt",
    "Hilfe",
    "Betreuung",
    "Nachwuchs",
    "Abwehr",
    "Lernen",
    "Wissen",
    "Mitteilung",
    "Material",
    "Versorgung",
    "Bewegung",
    "Eingriff",
  ]
  return `${heading("BookOpen", "Weltchronik")}<div class="segments">${["Tag", "Jahr", "Jahrhundert"]
    .map((label, i) => {
      const k = ["day", "year", "century"][i]
      return `<button data-act="period" data-value="${k}" class="${k === period ? "active" : ""}">${label}</button>`
    })
    .join("")}</div>
 <div class="report"><div class="row">${btn("prev-period", "ChevronLeft", "Vorheriger Zeitraum", "icon quiet", r.from === 0 ? "disabled" : "")}
 <small>${date(r.from, w.config, false)} – h ${r.to}</small>${btn("next-period", "ChevronRight", "Nächster Zeitraum", "icon quiet", at === null ? "disabled" : "")}</div><p>${esc(r.text)}</p></div>
 <div class="row heading"><h3>Einträge</h3><select id="kind" aria-label="Chronik filtern"><option value="">Alle Ereignisse</option>${opts.map((v) => `<option ${kind === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
 ${subject ? btn("without-person", "X", "Person #" + subject + " · Filter lösen", "secondary full") : ""}
 <div class="chronicle-options">
 <label class="check"><input type="checkbox" id="only-period" ${onlyPeriod ? "checked" : ""}> Nur Berichtszeitraum</label>
 <div class="inline"><input aria-label="Zur Modellstunde" id="jump-hour" type="number" min="0" max="${w.summary.tick}" placeholder="Modellstunde" required>${btn("jump-hour", "ArrowRight", "Zum Zeitraum", "icon")}</div>
 <div class="row">${btn("oldest", "History", "Älteste zuerst", ascending && !back ? "primary" : "secondary")}${btn("latest", "RefreshCw", "Neueste zuerst", !ascending && !back ? "primary" : "secondary")}</div>
 </div>
 <div class="timeline">${
   events
     .map(
       (
         e,
       ) => `<article class="event" data-kind="${esc(e.kind)}"><small>${date(e.tick, w.config)} · #${e.seq}</small><h4>${esc(e.kind)} ${e.kind !== "Eingriff" ? locate(e.cell, w.config.size) : ""}</h4><p>${esc(e.text)}</p>
 ${e.uncertainty ? `<p class="caution">${esc(e.uncertainty)}</p>` : ""}
 ${e.people.length ? `<div>Personen ${e.people.slice(0, 12).map(personLink).join(" ")}</div>` : ""}
 ${
   e.prior.length
     ? `<div>Frühere Einträge ${e.prior
         .slice(0, 6)
         .map((id) => `<button class="link" data-act="prior" data-seq="${id}">#${id}</button>`)
         .join(" ")}</div>`
     : ""
 }</article>`,
     )
     .join("") || none("Keine passenden Einträge.")
 }</div>
 ${events.length === 40 ? btn("older", "History", ascending ? "Neuere Ereignisse" : "Ältere Ereignisse", "secondary full") : ""}`
}
export function savesPanel(w: WorldRow, saves: Save[]) {
  return `${heading("Save", "Speicherstände")}${!w.archived ? btn("save", "Plus", "Momentaufnahme", "primary full") : ""}
 ${btn("transfer", "Download", "Welt übertragen", "secondary full transfer-button")}
 <p class="note">Speichert Startwerte, Abzweige, manuelle Stände und Prüfsumme als kleine Datei. Auf einem anderen Gerät über „Welt einlesen“ nachrechnen.</p>
 ${none("Jeder Stand kann als eigener Zweig fortgesetzt werden. Acht automatische Stände, der letzte Pausenstand und alle manuellen Stände bleiben erhalten.")}
 ${saves
   .map(
     (
       s,
     ) => `<div class="record saveitem"><div class="row"><small>${date(s.tick, w.config)}</small><small>${bytes(s.size)}</small></div><h4>${esc(s.label)}</h4>
 <small>${esc(s.created)} UTC · #${s.id}</small>
 ${btn("branch", "GitBranch", "Ab hier verzweigen", "secondary full", `data-save="${s.id}" data-tick="${s.tick}"`)}</div>`,
   )
   .join("")}`
}

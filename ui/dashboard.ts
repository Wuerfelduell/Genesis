import { icon, brand, btn } from "./icons"
import { portable, api, raster, esc, num, byId, html, date, palette, pct } from "./model"
import type { Catalog, WorldRow, Summary } from "./model"
import { terrain } from "./terrain"
import { chart, metricSelect } from "./charts"
import type { Metric } from "./charts"

type Page = "home" | "archive" | "compare"
export function header(page: Page, running: number) {
  const link = (key: Page, label: string, ic: "Earth" | "ChartNoAxesCombined" | "Archive") =>
    `<a href="#${key}" class="${page === key ? "current" : ""}">${icon(ic, 17)}${label}</a>`
  return `<header class="topbar"><a href="#home" aria-label="Startseite">${brand}</a><nav>${link("home", "Welten", "Earth")}${link("compare", "Vergleich", "ChartNoAxesCombined")}${link("archive", "Archiv", "Archive")}</nav>
 <div class="topend"><span class="local"><i></i> ${portable ? "Im Browser" : "Lokal"} · <span id="running-total">${running}</span> aktiv</span>${btn("stop", "Power", "Speichern und beenden", "icon quiet")}</div></header>`
}
const cache = new Map<string, HTMLCanvasElement>()
async function paint(el: HTMLCanvasElement) {
  const seed = el.dataset.seed!,
    size = Number(el.dataset.n)
  const key = seed + "-" + size
  try {
    let map = cache.get(key)
    if (!map) {
      const raw = await raster("preview", { seed, size })
      map = terrain(raw, size)
      if (cache.size >= 20) cache.delete(cache.keys().next().value!)
      cache.set(key, map)
    }
    if (!el.isConnected) return
    el.width = el.height = size
    const ctx = el.getContext("2d")!
    ctx.drawImage(map, 0, 0)
    el.classList.add("ready")
  } catch {
    el.setAttribute("aria-label", "Vorschau nicht verfügbar")
  }
}
let watcher: IntersectionObserver | undefined
function previews() {
  watcher?.disconnect()
  watcher = new IntersectionObserver((items) =>
    items.forEach((e) => {
      if (e.isIntersecting) {
        watcher?.unobserve(e.target)
        void paint(e.target as HTMLCanvasElement)
      }
    }),
  )
  document.querySelectorAll("canvas.preview").forEach((el) => watcher!.observe(el))
}
export function status(w: WorldRow) {
  return `<span class="status ${w.archived ? "" : w.speed ? "running" : w.error ? "failed" : ""}"><i></i>${w.archived ? "Archiviert" : w.error ? "Fehler" : w.speed ? "Läuft · " + (w.speed < 0 ? "Max" : w.speed + "×") : "Pausiert"}</span>`
}
function stats(w: WorldRow) {
  const s = w.summary
  return `<div><span>${icon("UsersRound", 15)} Lebend</span><strong>${num(s.alive)}</strong></div><div><span>${icon("Sunrise", 15)} Zeit</span><strong>${date(s.tick, w.config, false)}</strong></div><div><span>${icon("Activity", 15)} Generation</span><strong>${s.generation}</strong></div>`
}
function card(w: WorldRow) {
  const opt = `data-id="${w.id}"`
  return `<article class="card" data-world="${w.id}"><a href="#world/${w.id}" class="thumb" aria-label="${esc(w.name)} beobachten">
 <canvas class="preview" data-n="${Math.min(w.config.size, 512)}" data-seed="${w.seed}" title="${w.config.size > 512 ? "Seed-Vorschau bei 512²" : "Startgelände"} · Seed ${w.seed}"></canvas>
 <span id="status-${w.id}">${status(w)}</span>
 <span class="corner">${icon("ArrowUpRight", 19)}</span><div class="card-title"><h2>${esc(w.name)}</h2>
 <small>${w.parent ? `${icon("GitBranch", 13)} Von #${w.parent} · ` : ""}Seed ${w.seed} · ${w.config.size}²</small></div></a>
 <div id="stats-${w.id}" class="card-stats">${stats(w)}</div>
 <div class="card-commands"><span id="speed-${w.id}">${cardButton(w)}</span>
 <a class="button secondary" href="#world/${w.id}">${icon("Eye", 17)} Öffnen</a>
 <div class="flex-end">${btn("copy", "Copy", "Duplizieren", "icon quiet", opt)}
 ${btn("rename", "Pencil", "Umbenennen", "icon quiet", opt)}
 ${w.archived ? "" : btn("archive", "Archive", "Archivieren", "icon quiet", opt)}</div></div>
 <div id="error-${w.id}" class="card-error">${esc(w.error)}</div></article>`
}
function cardButton(w: WorldRow) {
  return w.archived
    ? btn("restore", "ArchiveRestore", "Reaktivieren", "secondary", `data-id="${w.id}"`)
    : btn(
        "toggle",
        w.speed ? "Pause" : "Play",
        w.speed ? "Pause" : "Starten",
        w.speed ? "secondary" : "primary",
        `data-id="${w.id}"`,
      )
}
export function updateDashboard(catalog: Catalog) {
  html("running-total", String(catalog.worlds.filter((w) => w.speed).length))
  for (const w of catalog.worlds)
    if (byId("stats-" + w.id)) {
      html("stats-" + w.id, stats(w))
      html("status-" + w.id, status(w))
      html("speed-" + w.id, cardButton(w))
      html("error-" + w.id, esc(w.error))
    }
}
export function dashboard(catalog: Catalog, page: Page, metric: Metric, chosen: Set<number>) {
  const active = catalog.worlds.filter((w) => w.speed).length
  const list = catalog.worlds.filter((w) => w.archived === (page === "archive"))
  const empty = page === "home" && !list.length
  const hero = `<section class="hero"><div class="intro"><div class="eyebrow"><span></span> Labor für künstliches Leben</div>
 <h1>Deine erste Welt</h1><p>Beobachte, wie Menschen mit begrenztem Wissen überleben, voneinander lernen und ihre Umgebung verändern.</p>
 ${portable ? `<div class="demo-actions">${btn("example", "Play", "Sofort beobachten", "primary large")}${btn("create", "Plus", "Neue Welt", "secondary large")}</div><a class="report-link" href="#bericht">${icon("BookOpen", 16)} Forschungsbericht öffnen</a>` : btn("create", "Plus", "Neue Welt", "primary large")}<div class="legend-line">${icon("UsersRound", 16)} 100 Menschen <span>·</span> ${icon("Map", 16)} 512 × 512 Felder</div></div>
 <div class="sample"><canvas class="preview" data-n="512" data-seed="42"></canvas><div class="compass">N<span>↑</span></div>
 <label>${icon("Scan", 15)} Kartenvorschau &nbsp; / &nbsp; Seed 42</label></div></section>
 <div class="import-row">${btn("import", "ArchiveRestore", "Welt einlesen", "quiet")}</div>
 <div class="intro-grid">
 <div>${icon("Orbit", 26)}<h3>Parallel simulieren</h3><p>Wechsle die Welt, während die anderen unabhängig weiterlaufen.</p></div>
 <div>${icon("GitBranch", 26)}<h3>Verläufe verzweigen</h3><p>Verändere einen Parameter und vergleiche die Folgen ab derselben Stunde.</p></div>
 <div>${icon("FlaskConical", 26)}<h3>Muster untersuchen</h3><p>Prüfe Beobachtungen in der Chronik und exportiere die Messwerte.</p></div></div>`
  const head = `<div class="section-head"><div><div class="eyebrow">${page === "compare" ? "Forschung" : "Simulationsbibliothek"}</div><h1>${page === "home" ? "Meine Welten" : page === "archive" ? "Archiv" : "Welten vergleichen"}</h1></div>
 ${page === "home" ? `<div class="world-actions">${btn("import", "ArchiveRestore", "Welt einlesen", "secondary")}${btn("create", "Plus", "Neue Welt", "primary large")}</div>` : ""}</div>`
  const filter = `<label class="search">${icon("Search", 17)}<input type="search" id="search-world" placeholder="Welt oder Seed suchen" aria-label="Welt oder Seed suchen"></label>`
  html(
    "root",
    header(page, active) +
      `<main class="dashboard ${empty ? "welcome" : ""}">
 ${
   empty
     ? hero
     : head +
       (page === "compare"
         ? comparison(catalog, metric, chosen)
         : !list.length
           ? `<div class="empty">${icon("Archive", 34)}<h2>Das Archiv ist leer</h2><p>Archivierte Welten behalten alle Speicherstände und Berichte.</p></div>`
           : `<div class="filter"><span>${list.length} ${list.length === 1 ? "Welt" : "Welten"} · ${page === "home" ? "Unabhängige Simulationen" : "Nur lesbar, bis du sie reaktivierst"}</span>${filter}</div><section class="cards">${list.map(card).join("")}</section><p id="no-matches" hidden>Keine passende Welt gefunden.</p>`)
 }
 ${portable ? `<div class="browser-note">${icon("Info", 16)} <span>Die Simulation läuft auf diesem Gerät. Den Tab zum Weiterlaufen geöffnet lassen. Vor dem Schließen pausieren. Beim Löschen der Websitedaten gehen lokale Welten verloren.</span></div>` : ""}<footer class="identity"><span>${icon("Database", 14)} Lokaler Speicher · ${portable ? 'Browser<span class="offline-label"> · Offline bereit</span>' : "SQLite"}</span>${portable ? '<a class="report-link" href="#bericht">Forschungsbericht</a><a class="report-link" href="./lizenzen.txt" target="_blank" rel="noopener">Lizenzen</a>' : ""}<span>${esc(catalog.model)}</span></footer></main>`,
  )
  previews()
  const search = byId<HTMLInputElement>("search-world")
  if (search)
    search.oninput = () => {
      const q = search.value.toLowerCase()
      let count = 0
      for (const w of list) {
        const visible = (w.name + " " + w.seed).toLowerCase().includes(q)
        document.querySelector<HTMLElement>('[data-world="' + w.id + '"]')!.hidden = !visible
        if (visible) count++
      }
      byId("no-matches").hidden = count > 0
    }
}
function comparison(c: Catalog, metric: Metric, chosen: Set<number>) {
  if (!c.worlds.length)
    return `<div class="empty">${icon("ChartNoAxesCombined", 33)}<h2>Noch keine Welten</h2><p>Erstelle eine Welt oder einen Zweig für deinen ersten Vergleich.</p>${btn("create", "Plus", "Neue Welt", "primary")}</div>`
  return `<div class="compare-picks">${c.worlds.map((w) => `<label class="check"><input type="checkbox" class="choose" value="${w.id}" ${chosen.has(w.id) ? "checked" : ""}>#${w.id} · ${esc(w.name)}</label>`).join("")}</div>
 <section class="box comparison"><div class="row"><h3>Verlauf</h3>${metricSelect(metric)}</div><div id="compare-chart"></div></section>
 <section class="box table-wrap" id="compare-table"></section>`
}
export async function compare(c: Catalog, metric: Metric, chosen: Set<number>) {
  const graph = byId("compare-chart")
  if (!graph) return
  const list = c.worlds.filter((w) => chosen.has(w.id))
  if (!list.length) {
    html("compare-chart", "<p>Wähle mindestens eine Welt aus.</p>")
    html("compare-table", "")
    return
  }
  const series = await Promise.all(
    list.map(async (w, i) => {
      const data = await api<Summary[]>("history", { id: w.id, limit: 1000, entire: true })
      if ((data.at(-1)?.tick ?? -1) < w.summary.tick) data.push(w.summary)
      return { data, color: palette[i % palette.length], label: w.name }
    }),
  )
  if (!graph.isConnected) return
  graph.innerHTML =
    chart(series, metric, true) +
    `<div class="chart-labels">${series.map((s) => `<span style="--key:${s.color}">${esc(s.label)}</span>`).join("")}</div>
 <p class="note">Zeit seit dem Start in Modellstunden. Gesamtverlauf mit bis zu 1.000 Tageswerten je Welt und dem letzten Messwert. Bei langen Reihen bleiben die ersten sieben Tage vollständig. Dazwischen können Spitzen fehlen. Mittelwerte enden mit dem letzten Messpunkt mit Lebenden.</p>`
  const rows: [string, (w: WorldRow) => string | number][] = [
    ["Modell", (w) => (w.config.arithmetic === "portable" ? "0.1.1" : "0.1.0")],
    ["Seed", (w) => w.seed],
    ["Abzweig", (w) => (w.parent === null ? "–" : "#" + w.parent + " · h " + num(w.fork_tick!))],
    ["Tage pro Jahr", (w) => w.config.days_per_year],
    ["Ufernähe am Start", (w) => pct(w.config.shore_bias)],
    ["Felder", (w) => w.config.size + "²"],
    ["Ressourcen", (w) => num(w.config.resources, 2)],
    ["Temperatur", (w) => num(w.config.climate, 1) + " °C Δ"],
    ["Regen", (w) => num(w.config.rainfall, 2)],
    ["Kommunikation", (w) => (w.config.communication ? "An" : "Aus")],
    ["Gedächtnis", (w) => num(w.config.memory, 2)],
    ["Lernen", (w) => num(w.config.learning, 2)],
    ["Vererbung", (w) => pct(w.config.inheritance)],
    ["Variation", (w) => pct(w.config.mutation)],
    ["Sicht / Gehör", (w) => w.config.vision + " / " + w.config.hearing],
    ["Planung", (w) => w.config.planning + " h"],
    ["Simuliert", (w) => num(w.summary.tick) + " h"],
    ["Start", (w) => w.config.population],
    ["Lebend", (w) => w.summary.alive],
    ["Geburten", (w) => w.summary.totals.births],
    ["Todesfälle", (w) => w.summary.totals.deaths],
    ["Gesundheit", (w) => (w.summary.alive ? pct(w.summary.health) : "–")],
    ["Tausch", (w) => w.summary.totals.trades],
    ["Kooperationen", (w) => w.summary.totals.joint],
    ["Angriffe", (w) => w.summary.totals.attacks],
    ["Lernimpulse", (w) => w.summary.totals.learned],
    ["Vergessen", (w) => w.summary.totals.forgotten],
    ["Verlust beim Tod", (w) => w.summary.totals.lost_at_death],
  ]
  html(
    "compare-table",
    `<table><thead><tr><th>Messgröße</th>${list.map((w) => `<th><a href="#world/${w.id}">${esc(w.name)} ↗</a></th>`).join("")}</tr></thead><tbody>${rows.map(([label, read]) => `<tr><th>${label}</th>${list.map((w) => `<td>${read(w)}</td>`).join("")}</tr>`).join("")}</tbody></table>`,
  )
}

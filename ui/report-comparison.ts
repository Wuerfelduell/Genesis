import { byId, num, html } from "./model"
import type { Endpoint, SeriesStudy } from "./evidence"
import { study, metrics, sign, labels, stat, graph, mean, fact } from "./evidence"
import { icon } from "./icons"

function options(items: Record<string, string>) {
  return Object.entries(items)
    .map(([v, n]) => `<option value="${v}">${n}</option>`)
    .join("")
}

export function pairedStudy(id: string, data: SeriesStudy) {
  const head =
    id === "paired"
      ? "Was ändert sich mit den Ausgangsbedingungen?"
      : "Bleibt die Richtung bei neuen Seeds gleich?"
  const n = data.seeds.length
  const introduction =
    id === "paired"
      ? `Vier Bedingungen mit je ${n} identischen Seeds. Jede Referenz ist das Gegenstück genau einer Welt je Variante. Die Welten hatten denselben Zeithorizont und dieselben Gründer innerhalb eines Seeds.`
      : `Für weitere ${n} Seeds wurde ein zusätzlicher Vergleich mit Lernfaktor null aufgenommen. Diese Wiederholung wurde nach Sichtung der ersten beiden Experimente geplant.`
  html(
    id,
    `<div class="eyebrow">${id === "paired" ? "E02 · Vergleich" : "E04 · Replikation"} / ${data.runs.length} Welten</div>
 <h2>${head}</h2><p class="lead">${introduction}</p>
 <div class="study-box">
 <div class="row controls-study">
 <label>Variante<select id="${id}-variant">${options(Object.fromEntries(data.groups.slice(1).map((k) => [k, labels[k]])))}</select></label>
 <label>Messgröße<select id="${id}-metric">${options(metrics)}</select></label>
 </div>
 <div id="${id}-stats" class="summary-numbers"></div>
 <div class="two-col pairs"><div>
 <h3>${icon("ChartNoAxesCombined")} Abweichung zur Referenz</h3>
 <div class="compare-meta"><small>Seed</small><span><small>Weniger</small><small>Mehr</small></span><small>Differenz</small></div>
 <div id="${id}-bars"></div>
 </div><div>
 <h3>${icon("UsersRound")} Bevölkerung · <span id="${id}-seed"></span></h3>
 <div class="study-plot" id="${id}-plot"></div>
 <div id="${id}-table"></div>
 </div></div>
 <div id="${id}-text"></div>
 <p class="smallprint">Die Balken zeigen Variante minus Referenz beim gewählten Seed. Das Diagramm rechts zeigt die Bevölkerung an Jahresgrenzen. Das Intervall beruht auf 5.000 Bootstrap-Stichproben von ${n} vollständigen Seed-Paaren. Die Reihen sind explorativ. Ein bis zum Ende lebender Bestand kann auch später aussterben.</p></div>`,
  )
  if (id === "replication") {
    const difference = (key: string, other = "Referenz") =>
      data.seeds.map((seed) => {
        const hours = (g: string) =>
          data.runs.find((r) => r.group === g && r.seed === seed)!.person_hours
        return { seed, delta: hours(key) - hours(other) }
      })
    const positive = (key: string, other?: string) =>
      difference(key, other).filter((d) => d.delta > 0).length
    const contrary = difference("WenigerRessourcen").filter((d) => d.delta < 0)
    const all = data.runs.filter((r) => r.group === "Referenz" && r.extinct_at === null).length
    const learning = difference("OhneLernen").filter((d) => d.delta > 0)
    const keys = (d: typeof contrary) => d.map((r) => r.seed + " (" + sign(r.delta) + ")").join(", ")
    byId(id).insertAdjacentHTML(
      "beforeend",
      `<div class="two-col narrative">
    <div><h3>Wo bleibt die Richtung erhalten?</h3>
    ${fact("B", `Ohne Mitteilungen waren es in ${positive("OhneMitteilungen")} von ${n} Vergleichen mehr Personenstunden. Bei Ressourcenfaktor 0,35 geschah das in ${positive("WenigerRessourcen")} von ${n}. Gegenbeispiele mit Seed und Abweichung in Stunden sind ${keys(contrary)}.`)}
    ${fact("B", `Mit Ortsgedächtnis und ausgeschaltetem Lernen lag die Summe in ${positive("OhneLernen", "OhneGedaechtnis")} von ${n} Fällen höher als bei Gedächtnis null. Der Vergleich ohne Lernen übertraf die Referenz nur bei Seed ${keys(learning)}.`)}</div>
    <div><h3>Was bleibt ungeklärt?</h3>
    ${fact("D", `Mehr Personenstunden können aus einer größeren Bevölkerung entstehen. In ${all} von ${n} Referenzwelten gab es nach 100 Jahren noch Lebende. Ihre tatsächliche Bestandsdauer ist daher offen.`)}
    ${fact("D", "Mitteilungen kosten Zeit und schließen Angebote ein. Beim Abschalten ändern sich die Handlungsauswahl und die Zufallsverläufe. Welche dieser Änderungen den Unterschied erklärt, ist offen.")}</div>
   </div>`,
    )
  }
  const variant = byId<HTMLSelectElement>(id + "-variant")
  const metric = byId<HTMLSelectElement>(id + "-metric")
  let seed = data.seeds[0]
  const read = (group: string, s: number) => data.runs.find((r) => r.group === group && r.seed === s)!
  function pair() {
    const base = read("Referenz", seed),
      alt = read(variant.value, seed)
    html(id + "-seed", "Seed " + seed)
    graph(
      byId(id + "-plot"),
      [
        { points: base.annual, color: "#e9ba7d", name: "Referenz" },
        { points: alt.annual, color: "#8ce5bd", name: labels[alt.group] },
      ],
      " J",
    )
    const table = [
      ["Nach 7 Tagen", base.week, alt.week],
      ["Nach 100 Jahren", base.alive, alt.alive],
      ["Personenstunden", num(base.person_hours), num(alt.person_hours)],
      ["Geburten", num(base.births), num(alt.births)],
      ["Todesfälle", num(base.deaths), num(alt.deaths)],
      ["Gründerlinien am Ende", base.founder_lines, alt.founder_lines],
      [
        "Ausgestorben",
        base.extinct_at ? "h " + num(base.extinct_at) : "bislang nein",
        alt.extinct_at ? "h " + num(alt.extinct_at) : "bislang nein",
      ],
      ["Gemeinsame Ernten", num(base.joint), num(alt.joint)],
      ["Tauschvorgänge", num(base.trades), num(alt.trades)],
    ]
    html(
      id + "-table",
      `<table><thead><tr><th></th><th class="amber">Referenz</th><th class="mint">Variante</th></tr></thead><tbody>
  ${table.map(([k, a, b]) => `<tr><th>${k}</th><td>${a}</td><td>${b}</td></tr>`).join("")}</tbody></table>`,
    )
    byId(id + "-bars")
      .querySelectorAll<HTMLButtonElement>("button")
      .forEach((el) => el.setAttribute("aria-pressed", String(Number(el.dataset.seed) === seed)))
  }
  function render() {
    const m = metric.value as Endpoint,
      g = variant.value
    const differences = data.seeds.map((s) => read(g, s)[m] - read("Referenz", s)[m])
    const stats = data.estimates.find((e) => e.group === g && e.endpoint === m)!.summary
    const max = Math.max(1, ...differences.map(Math.abs))
    const [lo, hi] = stats.bootstrap_95
    html(
      id + "-stats",
      stat("Mittlere Differenz", sign(stats.mean, 1)) +
        stat("Median", sign(stats.median, 1)) +
        stat("Positive Paare", differences.filter((v) => v > 0).length + " / " + n) +
        stat("95 % · Mittelwert", sign(lo, 1) + " bis " + sign(hi, 1)),
    )
    html(
      id + "-bars",
      differences
        .map(
          (
            v,
            i,
          ) => `<button class="delta" data-seed="${data.seeds[i]}" aria-label="Seed ${data.seeds[i]}, Differenz ${sign(v)}">
     <span>${data.seeds[i]}</span><span class="track"><i style="width:${(Math.abs(v) / max) * 49}%;${v < 0 ? "right:50%;background:#edb17c" : "left:50%"}"></i></span>
     <b class="${v < 0 ? "amber" : "mint"}">${sign(v)}</b></button>`,
        )
        .join(""),
    )
    html(
      id + "-text",
      fact(
        "A",
        {
          OhneMitteilungen:
            "Ohne strukturierte Mitteilungen entfallen auch Angebote. Die Null beim Tausch ist eine direkte Regelwirkung. Beobachten, Übergeben und gemeinsames Ernten bleiben möglich.",
          WenigerRessourcen:
            "Der Faktor 0,35 reduziert Pflanzen, Stein und Holz. Dünnere Wälder versperren den Blick seltener. Wasserläufe bleiben gleich. E03 untersucht diese Kopplung.",
          OhneGedaechtnis:
            "Der Faktor null blockiert den Aufbau von Orts- und Aktionswissen. Aktuelle Wahrnehmungen, kurze Kontakte und Nachrichten aus der jüngsten Vergangenheit bleiben nutzbar.",
          OhneLernen:
            "Der Lernfaktor null verhindert die Anpassung von Fertigkeiten und Werkzeugerwartungen. Orte, soziale Kontakte und Nachrichten bleiben speicherbar.",
        }[g] ?? "",
      ),
    )
    pair()
  }
  variant.onchange = metric.onchange = render
  byId(id + "-bars").onclick = (e) => {
    const target = (e.target as Element).closest("button")
    if (!target) return
    seed = Number(target.dataset.seed)
    pair()
  }
  new ResizeObserver(pair).observe(byId(id + "-plot").parentElement!)
  render()
}

export function sightStudy() {
  const { weekly, exposure } = study.sight
  const a = weekly.slice(0, 8),
    b = weekly.slice(8)
  const hint = (x: number) =>
    exposure.find((r) => !r.original && r.group === ["Referenz", "WenigerRessourcen"][x])!
  const cell = (
    group: typeof weekly,
  ) => `<div class="study-box"><h3>${group === a ? "Seeds aus E02" : "Acht neue Seeds"}</h3>
 <p class="smallprint">Lebend nach einer Woche · Mittel von acht Welten</p>
 ${[
   ["Sicht 9", 0, 1],
   ["Sicht 1", 3, 4],
 ]
   .map(([label, baseline, variant]) => {
     const line = (i: number, color: string, title: string) => {
       const m = mean(group.map((v) => v.values[i]))
       return `<div class="level"><span>${title}</span><div><i style="width:${m}%;background:${color}"></i></div><b>${num(m, 1)}</b></div>`
     }
     return `<h4>${label}</h4>${line(Number(baseline), "#e9ba7d", "Referenz")}${line(Number(variant), "#8ce5bd", "Faktor 0,35")}`
   })
   .join("")}
 ${fact("B", `Die Differenz zwischen den Ressourcenvarianten ist bei normaler Sicht im Mittel um <b>${num(mean(group.map((v) => v.difference)), 1)}</b> Personen größer als bei Nahsicht.`)}</div>`
  html(
    "sight",
    `<div class="eyebrow">E03 · Mechanismustest / 96 kurze Läufe</div>
 <h2>Was hat der Wald mit Durst zu tun?</h2>
 <p class="lead">Dichte Wälder blockieren Sichtlinien ab 100 Einheiten Holz. Bei Faktor 0,35 und 0,65 bleiben die Bäume unter dieser Schwelle. Nahsicht reicht nur ein Feld weit. Dadurch kann kein Zwischenfeld die Sicht verstellen.</p>
 <div class="two-col">${cell(a)}${cell(b)}</div>
 ${fact("B", `Bei identischen Startorten und hypothetischem Mittagslicht erhielten mit normaler Sicht ${hint(0).noon} von 800 Gründern der neuen Seeds einen Wasserhinweis. Mit weniger Ressourcen waren es ${hint(1).noon}. In beiden Fällen konnten ${hint(0).start} unmittelbar trinken.`)}
 ${fact("D", `Freie Sicht könnte einen Teil des Vorteils erklären. Bei Seed 110004 war die Differenz um zwei Personen kleiner. Auch Nahrung, verfügbare Handlungen und Zufallsverläufe ändern sich. Ein isolierter Effekt des Waldes ist damit offen.`)}`,
  )
}

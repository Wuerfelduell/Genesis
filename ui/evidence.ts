import { byId, num, esc } from "./model"

export type PersonRecord = {
  id: number
  name: string
  parents: number[] | null
  age: number
  born: number
  died: number | null
  generation: number
  origin: number
  last_cell: number
  moves: number
  first_drink: number | null
  last_drink: number | null
  cause: string | null
  skills: string[]
  learned: number
  attempts: number
  top: [string, number][]
}
export type Endpoint = "alive" | "person_hours" | "restricted_hours"
export type Observation = {
  group: string
  seed: number
  hours: number
  alive: number
  person_hours: number
  restricted_hours: number
  births: number
  deaths: number
  extinct_at: number | null
  joint: number
  trades: number
  learned: number
}
export type SeriesRun = Observation & {
  annual: number[]
  week: number
  founder_lines: number
  causes: Record<string, number>
}
export type SeriesStudy = {
  seeds: number[]
  groups: string[]
  runs: SeriesRun[]
  estimates: {
    endpoint: Endpoint
    group: string
    reference: string
    summary: { mean: number; median: number; sd: number; bootstrap_95: number[] }
  }[]
}
export type Study = {
  first: {
    summary: Observation & {
      population: number
      size: number
      hash: string
      durable_joint_pairs: number
      later_practiced: number
      repeated_trade_pairs: number
    }
    totals: Record<string, number>
    people: PersonRecord[]
    days: [number, number, number, number, number][]
    causes: Record<string, number>
    findings: Record<
      string,
      { rule: string; tick: number; evidence: string; limit: string; people: number[] }
    >
    best_pair: {
      low: number
      high: number
      joint: { count: number; days: number }
      exchange: { count: number; days: number }
    }
    initial_water: { founders: number; first_week_deaths: number }[]
    first_week_never_drank: number
    events: number
    roots_alive: number
    learned_parent: number
    learned_followed_by_practice: Record<string, number>
    lost_globally: Record<string, number>
  }
  paired: SeriesStudy
  replication?: SeriesStudy
  sight: {
    weekly: { seed: number; values: number[]; difference: number }[]
    exposure: {
      original: boolean
      group: string
      start: number
      night: number
      noon: number
      opaque: number
    }[]
  }
  checks: { runs: number; persons: number; events: number; days: number }
}
export const study: Study = JSON.parse(byId("data").textContent!)
export const first = study.first
export const sign = (v: number, d = 0) => (v > 0 ? "+" : "") + num(v, d)
export const fact = (type: "A" | "B" | "C" | "D", text: string) =>
  `<div class="finding"><i class="grade grade-${type}">${type}</i><span>${text}</span></div>`
export const stat = (label: string, value: string | number) =>
  `<div class="number"><span>${label}</span><b>${value}</b></div>`
export const moveTo = (id: number) =>
  `<button class="link jump" data-subject="${id}">${esc(first.people[id - 1].name)} #${id}</button>`
export const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
export const labels: Record<string, string> = {
  Referenz: "Referenz",
  OhneMitteilungen: "Ohne Mitteilungen",
  WenigerRessourcen: "Ressourcen × 0,35",
  OhneGedaechtnis: "Gedächtnis × 0",
  OhneLernen: "Lernen × 0",
}
export const metrics: Record<Endpoint, string> = {
  person_hours: "Personenstunden",
  restricted_hours: "Bestandsdauer in Stunden",
  alive: "Lebend nach 100 Jahren",
}

/** Render a linear graph from measured values. Indices correspond to equal time intervals. */
export function graph(
  target: HTMLElement,
  lines: { points: number[]; color: string; name: string }[],
  unit: string,
  focus = -1,
) {
  const W = Math.max(270, Math.round(target.clientWidth)),
    H = W < 470 ? 188 : 227,
    L = 37,
    T = 19,
    B = H - 24,
    R = W - 20
  const n = lines[0].points.length - 1
  const top = Math.max(1, Math.ceil(Math.max(...lines.flatMap((l) => l.points)) / 10) * 10)
  const x = (i: number) => L + (i * (R - L)) / (n || 1),
    y = (v: number) => B - (v * (B - T)) / top
  const ticks = Array.from(
    new Set([0, Math.round(n / 4), Math.round(n / 2), Math.round((n * 3) / 4), n]),
  )
  const values = [0, 0.25, 0.5, 0.75, 1]
  const grid =
    values
      .map(
        (f) =>
          `<path stroke="#304649" stroke-dasharray="3,4" d="M${L} ${y(top * f)}H${R}"/><text x="${L - 6}" text-anchor="end" y="${y(top * f) + 3}">${num(top * f, Number.isInteger(top * f) ? 0 : 1)}</text>`,
      )
      .join("") +
    ticks
      .map((i) => `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${num(i)}${unit}</text>`)
      .join("")
  const linesSvg = lines
    .map((l) => {
      const d = l.points
        .map((v, i) => (i ? "L" : "M") + x(i).toFixed(2) + " " + y(v).toFixed(2))
        .join("")
      const tip = focus >= 0 ? focus : n
      return `<g><title>${esc(l.name)} · ${num(l.points[tip])}</title>
   ${lines.length === 1 ? `<defs><linearGradient id="tint" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="${l.color}" stop-opacity=".23"/><stop offset="100%" stop-color="${l.color}" stop-opacity=".02"/></linearGradient></defs><path d="${d}L${R} ${B}H${L}Z" fill="url(#tint)"/>` : ""}
   <path d="${d}" fill="none" stroke="${l.color}" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="${x(tip)}" cy="${y(l.points[tip])}" fill="${l.color}" stroke="#0f2123" stroke-width="1.5" r="4.25"/></g>`
    })
    .join("")
  target.innerHTML = `<svg role="img" aria-label="Lebende im Zeitverlauf, ${lines.map((l) => esc(l.name)).join(", ")}" viewBox="0 0 ${W} ${H}">
 ${grid}${focus >= 0 ? `<path d="M${x(focus)} ${T}V${B}" stroke="#bcead4" stroke-dasharray="2,3"/>` : ""}${linesSvg}</svg>`
}

import { num, palette, esc } from "./model"
import type { Summary } from "./model"
export type Series = { label: string; color?: string; data: Summary[] }
export type Metric =
  | "alive"
  | "health"
  | "thirst"
  | "knowledge"
  | "ties"
  | "hunger"
  | "trades"
  | "joint"
  | "attacks"
  | "learned"
export const metrics: Record<Metric, string> = {
  alive: "Bevölkerung",
  health: "Gesundheit",
  thirst: "Durst",
  hunger: "Hunger",
  knowledge: "Fähigkeiten je Person",
  ties: "Kontaktbeziehungen",
  trades: "Tauschvorgänge",
  joint: "Gemeinsame Ernten",
  attacks: "Angriffe",
  learned: "Lernimpulse ≥ 0,20",
}
const datum = (v: Summary, m: Metric) =>
  m === "joint" || m === "trades" || m === "attacks" || m === "learned" ? v.totals[m] : v[m]
export function chart(series: Series[], metric: Metric, wide = false) {
  const all = series.flatMap((s) => s.data)
  if (!all.length) return '<p class="note">Noch keine Messpunkte.</p>'
  const needsPeople = ["health", "thirst", "hunger", "knowledge"].includes(metric)
  if (needsPeople) {
    series = series.map((s) => ({ ...s, data: s.data.filter((d) => d.alive > 0) }))
    if (!series.some((s) => s.data.length))
      return '<p class="note">Kein Mittelwert ohne lebende Personen.</p>'
  }
  if (!wide && all.length === 1)
    return `<p class="chart-intro">Startwert erfasst · ${num(datum(all[0], metric), 2)}<br>Der Verlauf erscheint nach dem ersten Schritt.</p>`
  const W = wide ? 870 : 330,
    H = wide ? 244 : 124,
    L = wide ? 54 : 33,
    B = H - 24,
    R = W - 12,
    T = 14
  let minTick = Infinity,
    maxTick = 0,
    top = 1
  for (const d of all) {
    top = Math.max(top, datum(d, metric))
    minTick = Math.min(minTick, d.tick)
    maxTick = Math.max(maxTick, d.tick)
  }
  top = Math.ceil(top)
  const x = (t: number) => L + ((R - L) * (t - minTick)) / Math.max(1, maxTick - minTick)
  const y = (v: number) => B - ((B - T) * v) / top
  const label = (n: number) =>
    n >= 1000000
      ? num(n / 1000000, 1) + "M"
      : n >= 1000
        ? num(n / 1000, n >= 10000 ? 0 : 1) + "k"
        : num(n, n % 1 ? 1 : 0)
  const body = [0, 0.5, 1]
    .map(
      (f) =>
        `<path d="M${L} ${y(top * f)} H${R}" stroke="#2b4044" stroke-dasharray="3,4"/><text x="${L - 6}" y="${y(top * f) + 3}" text-anchor="end">${label(top * f)}</text>`,
    )
    .join("")
  const lines = series
    .map(({ data, color = palette[0], label }, i) => {
      if (!data.length) return ""
      const path = data
        .map((d, k) => (k ? "L" : "M") + x(d.tick).toFixed(2) + " " + y(datum(d, metric)).toFixed(2))
        .join(" ")
      const last = data.at(-1)!,
        xx = x(last.tick),
        yy = y(datum(last, metric))
      return `<g><title>${esc(label)} · ${num(datum(last, metric), 2)}</title>
     ${
       series.length === 1
         ? `<defs><linearGradient id="wash-${metric}-${i}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity=".015"/></linearGradient></defs>
     <path d="${path} L${xx} ${B} L${x(data[0].tick)} ${B} Z" fill="url(#wash-${metric}-${i})"/>`
         : ""
     }
     <path d="${path}" stroke="${color}" stroke-width="2.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${xx}" cy="${yy}" r="3" fill="${color}"/></g>`
    })
    .join("")
  return `<svg class="graph" role="img" aria-label="${metrics[metric]} über die Zeit in Stunden" viewBox="0 0 ${W} ${H}">
 ${body}${lines}<text x="${L}" y="${H - 4}">${label(minTick)} h</text>${minTick !== maxTick ? `<text x="${R}" y="${H - 4}" text-anchor="end">${label(maxTick)} h</text>` : ""}</svg>`
}
export function metricSelect(current: Metric) {
  return `<select id="metric" aria-label="Messreihe">${Object.entries(metrics)
    .map(([m, title]) => `<option value="${m}" ${current === m ? "selected" : ""}>${title}</option>`)
    .join("")}</select>`
}

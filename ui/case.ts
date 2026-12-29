/** Model receipts from examples/timeline.rs. A public link can choose only an
 * existing E01 time. The user must confirm before a single step is taken. */
import trajectory from "../docs/daten/e01-zeitpunkte.json"
import type { Config } from "./model"
import type { Program } from "./transfer"

export function e01(tick: number): { program: Program; alive: number } {
  const point = trajectory.points.find((row) => row[0] === tick)
  if (!point) throw Error("Für diesen Zeitpunkt gibt es keinen geprüften E01-Verlauf.")
  const [, alive, events, hash] = point
  const { arithmetic, ranges } = trajectory.initial
  if (
    arithmetic !== "portable" ||
    typeof hash !== "string" ||
    typeof events !== "number" ||
    typeof alive !== "number"
  )
    throw Error("Unlesbarer E01-Prüfpunkt.")
  const initial: Config = { ...trajectory.initial, arithmetic, ranges: {} }
  for (const [key, interval] of Object.entries(ranges)) {
    if (interval.length !== 2) throw Error("Ungültiges Eigenschaftsintervall.")
    initial.ranges[key] = [interval[0], interval[1]]
  }
  const times = [24, 34, 48, 168, 1152, 5760, 11520, 28800, 57600, 86400]
  const marks = [...new Set([...times.filter((h) => h < tick), tick])]
    .filter((h) => h > 0)
    .map((h) => ({ tick: h, label: "E01 · Stunde " + h }))
  return {
    alive,
    program: {
      format: "genesis-replay-1",
      model: trajectory.model,
      initial,
      tick,
      hash,
      events,
      name: "E01 · Stunde " + tick,
      forks: [],
      marks,
    },
  }
}

export function e01Link(tick: number) {
  return "../#e01/" + tick
}

export function downloadCase(tick: number) {
  const { program } = e01(tick)
  const blob = new Blob([JSON.stringify(program, null, 2)], { type: "application/json" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = "E01-h" + tick + ".genesis.json"
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

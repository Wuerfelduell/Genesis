export type Values = Record<string, number>
export interface Config {
  arithmetic?: "native" | "portable"
  seed: string | number
  size: number
  population: number
  resources: number
  shore_bias: number
  climate: number
  rainfall: number
  memory: number
  communication: boolean
  learning: number
  inheritance: number
  mutation: number
  vision: number
  hearing: number
  planning: number
  days_per_year: number
  autosave: number
  ranges: Record<string, [number, number]>
}
export interface Summary {
  tick: number
  alive: number
  generation: number
  health: number
  hunger: number
  thirst: number
  energy: number
  knowledge: number
  ties: number
  trust: number
  critical: number
  max_distance: number
  totals: Values
}
export interface WorldRow {
  id: number
  name: string
  config: Config
  summary: Summary
  seed: string
  archived: boolean
  parent: number | null
  fork_tick: number | null
  created: string
  changed: string
  speed: number
  hz: number
  error: string | null
}
export interface Catalog {
  model: string
  defaults: Config
  worlds: WorldRow[]
}
export type Dot = [
  id: number,
  cell: number,
  action: string,
  name: string,
  age: number,
  health: number,
  previous: number,
  generation: number,
]
export interface Clock {
  tick: number
  year: number
  day: number
  hour: number
  season: number
  light: number
  seasonal: number
}
export interface Item {
  stamp: { id: number; kind: string }
  mass: number
  hardness: number
  length: number
  width: number
  sharpness: number
  stability: number
  flammability: number
  conductivity: number
  durability: number
  nutrition: number
  capacity: number
  heat: number
}
export interface Place {
  cell: number
  resource: string
  tick: number
  confidence: number
  repeats: number
  reported_by: number | null
}
export interface Relation {
  peer: number
  trust: number
  fear: number
  encounters: number
  aid: number
  harm: number
  last: number
}
export interface Episode {
  tick: number
  action: string
  cell: number
  with: number | null
  feeling: number
  weight: number
  repeats: number
}
export interface Skill {
  action: string
  practice: number
  level: number
  expected: number
  last: number
  witnessed: number
  source: number | null
}
export interface Choice {
  action: string
  goal: string
  at: number | null
  with: number | null
  need: number
  learned: number
  cost: number
  variation: number
  score: number
}
export interface Decision {
  tick: number
  choice: Choice
  considered: number
  alternatives: Choice[]
  success: boolean
  reward: number
}
export interface Person {
  id: number
  name: string
  position: number
  origin: number
  heading: number
  genome: Values
  body: Values
  action: string
  generation: number
  parents: (number | null)[]
  next_tick: number
  last_care: number
  gestation: { due: number; parent: number } | null
  inventory: Item[]
  memory: { places: Place[]; skills: Skill[]; short: Episode[]; long: Episode[] }
  tools: { samples: number; weights: number[] }
  social: {
    relations: Relation[]
    inbox: { from: number; tick: number; accepted: boolean; content: unknown }[]
  }
  decisions: Decision[]
}
export interface Life {
  id: number
  born: number
  parents: [number, number] | null
  generation: number
  died: number | null
  cause: string | null
  final_age: number | null
  last_cell: number
  moves: number
  lost: string[]
  successes: Values
}
export interface Site {
  cell: number
  tile: Values & { biome: string }
  air: number
  rain: number
  water: boolean
  heat: Values | null
  site: { loose: Item[]; pile: Item | null; last_builder: number | null } | null
}
export interface Frame {
  speed: number
  hz: number
  error: string | null
  archived: boolean
  time: Clock
  summary: Summary
  people: Dot[]
  ground: [number, number, number][]
  person: Person | null
  person_name: string | null
  children: number[]
  messages: string[]
  life: Life | null
  site: Site | null
  layer: number[][] | null
  extinct_at: number | null
  events: number
}
export interface Entry {
  seq: number
  tick: number
  cell: number
  people: number[]
  kind: string
  text: string
  uncertainty: string | null
  prior: number[]
  fact: unknown
}
export interface Report {
  from: number
  to: number
  incomplete: boolean
  text: string
  change: Values
  start: number
  end: number
}
export interface Finding {
  rule: string
  tick: number
  cell: number
  people: number[]
  evidence: string
  limit: string
}
export interface Analysis {
  analysis: string
  findings: Record<string, Finding>
  counts: Values
  causes: Values
  skills: Values
  losses: Values
  group_days: number
  specialist_days: number
  pairs: {
    low: number
    high: number
    joint: { count: number; days: number }
    exchange: { count: number; days: number }
  }[]
  chain_count: number
  peak: number
  peak_generation: number
  person_hours: number
  size: number[]
}
export interface Save {
  id: number
  tick: number
  kind: string
  label: string
  created: string
  size: number
  hash: string
  model: string
}
export type Params = Record<string, unknown>
import { browserRequest } from "./browser-client"
export const portable = document.body.classList.contains("portable")
export const guest = document.body.classList.contains("guest")
export async function request(op: string, args: Params = {}) {
  if (portable) return browserRequest(op, args)
  const res = await fetch("/api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Genesis": "1",
      ...(guest ? { "X-Genesis-Key": location.hash.split("/")[2] || "" } : {}),
    },
    body: JSON.stringify({ op, ...args }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || "Lokaler Dienst nicht erreichbar")
  }
  return res
}
export async function api<T>(op: string, args: Params = {}): Promise<T> {
  return (await request(op, args)).json()
}
export async function raster(op: string, args: Params) {
  return new Uint8Array(await (await request(op, args)).arrayBuffer())
}
export async function download(id: number, format: string) {
  const blob = await (await request("export", { id, format })).blob()
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = `genesis-${id}.${format}`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export const actions: Record<string, string> = {
  Observe: "Beobachten",
  Explore: "Erkunden",
  Approach: "Annähern",
  Follow: "Folgen",
  Avoid: "Ausweichen",
  TravelWater: "Wasser suchen",
  TravelFood: "Nahrung suchen",
  Drink: "Trinken",
  Harvest: "Ernten",
  Eat: "Essen",
  Rest: "Ruhen",
  Gather: "Sammeln",
  Drop: "Ablegen",
  Split: "Zerteilen",
  Join: "Verbinden",
  Stack: "Stapeln",
  Heat: "Erhitzen",
  Shape: "Formen",
  Work: "Bearbeiten",
  Use: "Werkzeug nutzen",
  Ask: "Bitten",
  Help: "Helfen",
  Share: "Teilen",
  Give: "Übergeben",
  Take: "Wegnehmen",
  Offer: "Anbieten",
  Exchange: "Tauschen",
  Refuse: "Ablehnen",
  Warn: "Warnen",
  Threaten: "Drohen",
  Defend: "Abwehren",
  Attack: "Angreifen",
  Inform: "Berichten",
  Cooperate: "Gemeinsam ernten",
  Care: "Betreuen",
  Reproduce: "Fortpflanzung",
}
export const goals: Record<string, string> = {
  Water: "Durst stillen",
  Food: "Nahrung sichern",
  Energy: "Kräfte sammeln",
  Warmth: "Temperatur regulieren",
  Explore: "Umgebung kennenlernen",
  Safety: "Gefahr verringern",
  Contact: "Kontakt aufnehmen",
  Support: "Unterstützung",
  Material: "Material beschaffen",
  Experiment: "Material erproben",
  Offspring: "Nachwuchs",
}
export const traits: Record<string, string> = {
  age: "Alter",
  health: "Gesundheit",
  energy: "Energie",
  hunger: "Hunger",
  thirst: "Durst",
  injury: "Verletzungen",
  temperature: "Körpertemperatur",
  speed: "Tempo",
  strength: "Kraft",
  endurance: "Ausdauer",
  lifespan: "Altersgrenze",
  curiosity: "Neugier",
  patience: "Geduld",
  risk: "Risikobereitschaft",
  impulse: "Impulsivität",
  learning: "Lernfähigkeit",
  memory: "Gedächtnis",
  empathy: "Empathie",
  aggression: "Aggression",
  autonomy: "Eigenständigkeit",
  trust: "Vertrauen",
  uncertainty: "Unsicherheit",
  loss: "Verlustaversion",
}
export const materials: Record<string, string> = {
  Plant: "Pflanzennahrung",
  Wood: "Holz",
  Stone: "Stein",
  Composite: "Verbundstück",
  Food: "Nahrung",
  Water: "Wasser",
  Danger: "Gefahr",
}
export const causes: Record<string, string> = {
  Neglect: "Fehlende Betreuung",
  Thirst: "Durst",
  Hunger: "Hunger",
  Cold: "Unterkühlung",
  Heat: "Überhitzung",
  Injury: "Verletzung",
  Exhaustion: "Erschöpfung",
  Age: "Altersgrenze",
  Frailty: "Entkräftung",
  ExperimentalLoss: "Experimentelle Entnahme",
}
export const seasons = ["Frühling", "Sommer", "Herbst", "Winter"]
export const layers: Record<string, string> = {
  land: "Landschaft",
  density: "Bevölkerungsdichte",
  food: "Nahrungsverteilung",
  water: "Süßwasser",
  migration: "Wanderbewegungen",
  usage: "Ressourcennutzung",
  ties: "Soziale Verbindungen",
  conflicts: "Konflikthäufigkeit",
  trust: "Vertrauensbeziehungen",
  knowledge: "Wissensverteilung",
  mortality: "Sterblichkeit",
}
export const hints: Record<string, string> = {
  land: "Feld oder Person auswählen",
  density: "Anzahl der Bewohner pro Feld",
  food: "Vorrat an essbaren Pflanzen",
  water: "Trinkbare Seen und Flüsse",
  migration: "Ankünfte pro Feld seit Beginn",
  usage: "Entnommene Einheiten seit Beginn",
  ties: "Kontakte unter Lebenden · Linienbreite nach Häufigkeit",
  conflicts: "Angriffe, Drohungen und Wegnahmeversuche",
  trust: "Gerichtet · Mint positiv, Rot negativ",
  knowledge: "Fähigkeiten ab 0,20 je Feld",
  mortality: "Todesfälle pro Feld seit Beginn",
}
export const palette = ["#7ce4bc", "#fac781", "#8cc8ff", "#d89ee5", "#fe9580", "#cadc78", "#61d1da"]
export const esc = (text: unknown) =>
  String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
export const num = (v: number, d = 0) =>
  v.toLocaleString("de-AT", { minimumFractionDigits: d, maximumFractionDigits: d })
export const pct = (v: number) => num(v * 100) + " %"
export const bytes = (b: number) =>
  b >= 1048576 ? num(b / 1048576, 2) + " MB" : num(b / 1024, 1) + " KB"
export const time = (h: number) => String(h).padStart(2, "0") + ":00"
export const coord = (p: number, n: number) => `${p % n} / ${Math.floor(p / n)}`
export function date(t: number, c: Config, hour = true) {
  return `J${Math.floor(t / (24 * c.days_per_year)) + 1} · Tag ${(Math.floor(t / 24) % c.days_per_year) + 1}${hour ? " · " + time(t % 24) : ""}`
}
export const qs = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!
export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const html = (id: string, v: string) => {
  const f = byId(id)
  if (f && f.innerHTML !== v) f.innerHTML = v
}

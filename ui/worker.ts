/** Sole owner of an in-browser world. All messages and timer turns share one queue.
 * Persistence is awaited before any further mutation or acknowledgement. */
import * as db from "./browser-db"
import type { WorldRow, Summary, Config, Entry } from "./model"

type Wasm = {
  memory: WebAssembly.Memory
  reserve: (size: number) => number
  execute: (binary: number) => number
  result_ptr: () => number
  result_size: () => number
}
type RequestData = {
  from: number
  hours: number
  id: number
  save: number
  name: string
  label: string
  config: Config
  changes: unknown
  archived: boolean
  speed: number
  period: string
  at: number | null
  format: string
  filter?: db.EventFilter
  limit?: number
  entire?: boolean
  kind?: string
  before?: number
}
type Metadata = Pick<WorldRow, "seed" | "config" | "summary"> & { model: string; format: number }
const host = globalThis as unknown as {
  postMessage(message: unknown, buffers?: Transferable[]): void
  onmessage: (e: MessageEvent) => void
}
const enc = new TextEncoder(),
  dec = new TextDecoder()
let core: Wasm
let world: db.BrowserWorld,
  tick = 0,
  speed = 0,
  hz = 0,
  dirty = false,
  problem: string | null = null
let timer = 0,
  previous = 0,
  frames = 0,
  desired = 0
let pending = Promise.resolve()
const moduleReady = (async () => {
  const binary = await fetch("./genesis.wasm" + location.search)
  if (!binary.ok) throw Error("Browserkern konnte nicht geladen werden.")
  core = (await WebAssembly.instantiate(await binary.arrayBuffer())).instance.exports as unknown as Wasm
})()
void moduleReady.catch(() => {})
function call<T>(data: object, raw = false): T {
  const binary = data instanceof Uint8Array
  const bytes = binary ? data : enc.encode(JSON.stringify(data))
  const ptr = core.reserve(bytes.length)
  new Uint8Array(core.memory.buffer, ptr, bytes.length).set(bytes)
  const failed = core.execute(Number(binary))
  const result = new Uint8Array(core.memory.buffer, core.result_ptr(), core.result_size())
  if (failed) throw Error(dec.decode(result))
  return (raw ? result.slice() : JSON.parse(dec.decode(result))) as T
}
const meta = () => call<Metadata>({ op: "meta" })
const delta = () => call<[Entry[], Summary[]]>({ op: "pending" })
const state = () => ({ speed, hz, error: problem, archived: world.archived })
function publish() {
  world.summary = meta().summary
  host.postMessage({ status: { id: world.id, summary: world.summary, ...state() } })
}
function name(s: string) {
  const key = s.trim()
  if (!key || key.length > 80 || /[\u0000-\u001f]/.test(key))
    throw Error("Bitte 1 bis 80 druckbare Zeichen eingeben.")
  return key
}
async function store(kind: string, label: string) {
  const bytes = call<Uint8Array>({ op: "pack" }, true)
  world = await db.checkpoint({ ...world, ...meta() }, kind, name(label), bytes, delta())
  call({ op: "ack" })
  dirty = false
  problem = null
  publish()
  return world.latest
}
async function init(args: RequestData, branch: boolean) {
  if (world) throw Error("Pro Prozess ist nur eine Welt vorgesehen.")
  if (branch) {
    const source = await db.loadWorld(args.id)
    call(await db.packed(source.id, args.save || source.latest))
    call({ op: "intervene", changes: args.changes ?? null })
  } else call({ op: "init", config: args.config })
  const info = meta()
  tick = info.summary.tick
  world = {
    ...info,
    id: 0,
    name: name(args.name),
    archived: false,
    parent: branch ? args.id : null,
    fork_tick: branch ? tick : null,
    created: db.utc(),
    changed: db.utc(),
    speed: 0,
    hz: 0,
    error: null,
    latest: 0,
    eventBytes: 0,
    dayBytes: 0,
  }
  await store("initial", branch ? "Abzweig" : "Ausgangszustand")
  return { id: world.id }
}
async function load(id: number) {
  if (!world) {
    const record = await db.loadWorld(id)
    call(await db.packed(id, record.latest))
    world = record
    tick = meta().summary.tick
  }
  if (world.id !== id) throw Error("Abweichende Weltkennung.")
}
async function step(n: number) {
  tick = call({ op: "step", n })
  dirty = true
  frames += n
  if (tick % world.config.autosave === 0) await store("auto", "Automatisch")
}
async function pause() {
  clearTimeout(timer)
  speed = 0
  hz = 0
  if (dirty) await store("resume", "Fortsetzen")
  publish()
}
function reason(e: unknown) {
  return e instanceof DOMException && e.name === "QuotaExceededError"
    ? "Gerätespeicher voll. Simulation angehalten."
    : e instanceof Error
      ? e.message
      : "Browserkern nicht erreichbar."
}
function failure(e: unknown) {
  clearTimeout(timer)
  speed = 0
  hz = 0
  problem = reason(e)
  if (world) publish()
}
function schedule() {
  if (!speed) return
  const token = (timer = setTimeout(
    () => {
      pending = pending.then(async () => {
        if (!speed || timer !== token) return
        try {
          const start = performance.now()
          do {
            const n =
              speed === -1 ? Math.max(1, Math.min(4, Math.floor(600 / world.summary.alive) || 1)) : 1
            await step(Math.min(n, world.config.autosave - (tick % world.config.autosave)))
          } while (speed === -1 && performance.now() - start < 13)
          const now = performance.now()
          if (now - previous >= 650) {
            hz = (frames * 1000) / (now - previous)
            frames = 0
            previous = now
            publish()
          }
          desired = speed === -1 ? now : Math.max(now, desired + 1000 / speed)
          schedule()
        } catch (e) {
          failure(e)
        }
      })
    },
    Math.max(0, desired - performance.now()),
  ))
}
async function request(op: string, args: RequestData): Promise<unknown> {
  await moduleReady
  if (op === "defaults" || op === "preview") return call({ ...args, op }, op === "preview")
  if (op === "create" || op === "branch") return init(args, op === "branch")
  await load(args.id)
  const id = args.id
  if (world.archived && ["speed", "step", "save", "advance"].includes(op))
    throw Error("Welt ist archiviert.")
  switch (op) {
    case "shutdown":
      await pause()
      return { stopped: true }
    case "mark":
      if (dirty) await store("resume", "Fortsetzen")
      return world.latest
    case "archive":
      await pause()
      await db.updateWorld({ ...world, archived: args.archived })
      world.archived = args.archived
      publish()
      return { id }
    case "rename": {
      const n = name(args.name)
      await db.updateWorld({ ...world, name: n })
      world.name = n
      return { id }
    }
    case "speed":
      if (![-1, 0, 1, 5, 20, 100].includes(args.speed)) throw Error("Ungültige Geschwindigkeit.")
      if (!args.speed) await pause()
      else {
        clearTimeout(timer)
        speed = args.speed
        previous = desired = performance.now()
        frames = 0
        hz = 0
        publish()
        schedule()
      }
      return { speed }
    case "step":
      if (speed) throw Error("Bitte zuerst pausieren.")
      await step(1)
      await pause()
      return { tick }
    case "advance": {
      if (speed || args.from !== tick) throw Error("Stand der Welt hat sich geändert.")
      if (!Number.isInteger(args.hours) || args.hours < 1 || args.hours > 128)
        throw Error("Ungültige Stundenzahl.")
      const goal = tick + args.hours
      while (tick < goal)
        await step(Math.min(64, goal - tick, world.config.autosave - (tick % world.config.autosave)))
      publish()
      return { tick }
    }
    case "fingerprint":
      return call({ op })
    case "save":
      return { save: await store("manual", args.label) }
    case "frame":
      return { ...call<object>({ ...args, op }), ...state() }
    case "raster":
    case "export":
      return call({ ...args, op }, true)
    case "history":
      return db.sample([...(await db.days(id)), ...delta()[1]], args.limit ?? 240, !!args.entire)
    case "events":
      return db.events(
        id,
        delta()[0],
        args.kind || "",
        args.filter || {},
        args.before ?? Infinity,
        args.limit ?? 50,
      )
    case "analysis": {
      const saves = await db.listSaves(id)
      return call({
        op,
        sizes: [saves.reduce((n, x) => n + x.size, 0), world.eventBytes, world.dayBytes],
      })
    }
    case "report": {
      const [from, to] = call<number[]>({ ...args, op: "bounds" })
      const all = [...(await db.days(id)), ...delta()[1]]
      const first = all.find((p) => p.tick === from),
        last = all.find((p) => p.tick === to)
      if (!first || (!last && to !== tick)) throw Error("Messpunkte für den Bericht fehlen.")
      return call({ op, period: args.period, first, last: last ?? null })
    }
    default:
      throw Error("Befehl ist im Browser nicht verfügbar.")
  }
}
host.onmessage = ({ data: { seq, op, args } }) => {
  pending = pending.then(async () => {
    try {
      const result = await request(op, args)
      host.postMessage({ seq, result }, result instanceof Uint8Array ? [result.buffer] : [])
    } catch (e) {
      if (world && dirty) failure(e)
      host.postMessage({ seq, error: reason(e) })
    }
  })
}

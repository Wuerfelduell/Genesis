/** Same request contract as POST /api. One independent worker per open world. */
import * as db from "./browser-db"
import type { Config, WorldRow, Params } from "./model"

const active = new Map<number, Endpoint>()
let utility: Endpoint | undefined
let defaults: Promise<Config> | undefined
type Status = Pick<WorldRow, "id" | "summary" | "speed" | "hz" | "archived" | "error">
const version = document.querySelector<HTMLMetaElement>('meta[name="build"]')?.content || "1"
class Endpoint {
  worker: Worker
  status?: Status
  used = Date.now()
  private counter = 0
  private requests = new Map<number, { ok: (result: unknown) => void; fail: (error: Error) => void }>()
  private failed = false
  constructor() {
    this.worker = new Worker("./worker.js?v=" + version)
    this.worker.onmessage = ({ data }) => {
      if (data.status) {
        this.status = data.status
        return
      }
      const cb = this.requests.get(data.seq)
      if (!cb) return
      this.requests.delete(data.seq)
      if (data.error) cb.fail(Error(data.error))
      else cb.ok(data.result)
    }
    this.worker.onerror = () => {
      this.failed = true
      this.close()
    }
  }
  ask<T>(op: string, args: Params): Promise<T> {
    this.used = Date.now()
    return new Promise((ok, fail) => {
      if (this.failed) {
        fail(Error("Browserkern unterbrochen. Seite bitte neu laden."))
        return
      }
      const seq = ++this.counter
      this.requests.set(seq, { ok: (value) => ok(value as T), fail })
      this.worker.postMessage({ seq, op, args })
    })
  }
  idle() {
    return (
      !this.requests.size && !this.status?.speed && !this.status?.error && Date.now() - this.used > 45000
    )
  }
  close() {
    this.worker.terminate()
    for (const q of this.requests.values()) q.fail(Error("Browserprozess beendet."))
    this.requests.clear()
  }
}
let lock: Promise<void> | undefined
let release: (() => void) | undefined
function exclusive() {
  if (!navigator.locks) return Promise.resolve()
  return (lock ??= new Promise<void>((ok, fail) => {
    void navigator.locks
      .request("genesis-welten-v1", { ifAvailable: true }, async (held) => {
        if (!held) {
          fail(
            Error("GENESIS ist in einem anderen Tab geöffnet. Schließe ihn und lade diese Seite neu."),
          )
          return
        }
        ok()
        await new Promise<void>((done) => {
          release = done
        })
      })
      .catch(fail)
  }))
}
function instance(id: number) {
  let worker = active.get(id)
  if (!worker) {
    worker = new Endpoint()
    active.set(id, worker)
  }
  return worker
}
let installed = false
function install() {
  if (installed) return
  installed = true
  setInterval(() => {
    for (const [id, worker] of active)
      if (worker.idle()) {
        worker.close()
        active.delete(id)
      }
    if (utility?.idle()) {
      utility.close()
      utility = undefined
    }
  }, 10000)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden)
      for (const [id, w] of active) if (w.status?.speed) void w.ask("mark", { id }).catch(() => {})
  })
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload()
  })
}
async function handle(op: string, args: Params) {
  install()
  await exclusive()
  const id = Number(args.id)
  if (op === "catalog") {
    defaults ??= (utility ??= new Endpoint()).ask<Config>("defaults", {})
    const worlds = (await db.listWorlds()).map((w) => ({ ...w, ...active.get(w.id)?.status }))
    return { worlds, model: "genesis-0.1.1", defaults: await defaults }
  }
  if (op === "stop") {
    await Promise.all([...active].map(([id, w]) => w.ask("shutdown", { id })))
    for (const w of active.values()) w.close()
    active.clear()
    utility?.close()
    release?.()
    return { stopped: true }
  }
  if (op === "preview") return (utility ??= new Endpoint()).ask(op, args)
  if (op === "create" || op === "branch") {
    if (op === "branch" && !args.save) args = { ...args, save: await instance(id).ask("mark", { id }) }
    const worker = new Endpoint()
    try {
      const result = await worker.ask<{ id: number }>(op, args)
      active.set(result.id, worker)
      return result
    } catch (e) {
      worker.close()
      throw e
    }
  }
  if (op === "saves") return db.listSaves(id)
  if (op === "history" && !active.has(id))
    return db.sample(await db.days(id), Number(args.limit ?? 240), !!args.entire)
  return instance(id).ask(op, args)
}
export async function browserRequest(op: string, args: Params) {
  const result = await handle(op, args)
  if (result instanceof Uint8Array) {
    const type =
      op === "export"
        ? args.format === "csv"
          ? "text/csv"
          : "application/json"
        : "application/octet-stream"
    return new Response(result.buffer as ArrayBuffer, { headers: { "Content-Type": type } })
  }
  return Response.json(result)
}

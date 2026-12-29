/** Browser persistence. Every checkpoint commits world, state, days and event blocks
 * in one transaction. Committed archives remain on device, separate from SQLite. */
import type { WorldRow, Summary, Save, Entry } from "./model"

export type BrowserWorld = WorldRow & {
  latest: number
  model: string
  format: number
  eventBytes: number
  dayBytes: number
}
export type EventFilter = {
  person?: number
  from?: number
  through?: number
  ascending?: boolean
  after?: number
}
type LocalSave = Save & { world: number; hash: string; model: string; format: number }
type Block = { world: number; seq: number; start: number; end: number; events: Entry[] }
const stores = ["worlds", "saves", "states", "events", "days"]
let database: Promise<IDBDatabase> | null = null
export function openDB() {
  if (!database)
    database = new Promise((ok, fail) => {
      const req = indexedDB.open("genesis-worlds-v1", 1)
      req.onupgradeneeded = () => {
        const db = req.result
        db.createObjectStore("worlds", { keyPath: "id", autoIncrement: true })
        const saves = db.createObjectStore("saves", { keyPath: "id", autoIncrement: true })
        saves.createIndex("world", "world")
        db.createObjectStore("states")
        db.createObjectStore("events", { keyPath: ["world", "seq"] })
        db.createObjectStore("days")
      }
      req.onerror = () => fail(req.error)
      req.onblocked = () => fail(Error("Speicher blockiert. Andere GENESIS-Tabs schließen."))
      req.onsuccess = () => {
        req.result.onversionchange = () => req.result.close()
        ok(req.result)
      }
    })
  return database
}
const read = <T>(q: IDBRequest<T>) =>
  new Promise<T>((ok, fail) => {
    q.onsuccess = () => ok(q.result)
    q.onerror = () => fail(q.error)
  })
const complete = (t: IDBTransaction) =>
  new Promise<void>((ok, fail) => {
    t.oncomplete = () => ok()
    t.onabort = () => fail(t.error ?? Error("Speichern abgebrochen"))
  })
const byWorld = (id: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  IDBKeyRange.bound([id, min], [id, max])
export async function listWorlds(): Promise<BrowserWorld[]> {
  const db = await openDB()
  return (await read(db.transaction("worlds").objectStore("worlds").getAll())).reverse()
}
export async function loadWorld(id: number): Promise<BrowserWorld> {
  const db = await openDB()
  const result = await read(db.transaction("worlds").objectStore("worlds").get(id))
  if (!result) throw Error("Welt wurde nicht gefunden.")
  return result
}
export async function updateWorld(world: BrowserWorld) {
  const db = await openDB()
  const tx = db.transaction("worlds", "readwrite")
  const store = tx.objectStore("worlds")
  const actual = await read(store.get(world.id))
  if (actual?.latest !== world.latest) throw Error("Stand in anderem Tab geändert. Seite neu laden.")
  // Renaming a running world must not write an uncommitted summary over a saved tick.
  store.put({ ...actual, name: world.name, archived: world.archived, changed: utc() })
  await complete(tx)
}
export async function listSaves(id: number): Promise<LocalSave[]> {
  const db = await openDB()
  return (await read(db.transaction("saves").objectStore("saves").index("world").getAll(id))).reverse()
}
export async function packed(world: number, save: number): Promise<Uint8Array> {
  const db = await openDB()
  const t = db.transaction(["saves", "states"])
  const info: LocalSave = await read(t.objectStore("saves").get(save))
  if (!info || info.world !== world) throw Error("Speicherstand wurde nicht gefunden.")
  const supported =
    (info.model === "genesis-0.1.0" && info.format === 1) ||
    (info.model === "genesis-0.1.1" && info.format === 2)
  if (!supported) throw Error("Der Stand benötigt eine andere Modellversion.")
  const bytes: Uint8Array = await read(t.objectStore("states").get(save))
  if (!bytes || new TextDecoder().decode(bytes.subarray(0, 64)) !== info.hash)
    throw Error("Fehlender oder beschädigter Speicherstand.")
  return bytes
}
const size = (data: unknown) => new TextEncoder().encode(JSON.stringify(data)).length
function copyPrefix(tx: IDBTransaction, source: number, dest: BrowserWorld) {
  // All source saves are transaction boundaries, so no event block straddles the fork.
  const fork = dest.fork_tick!
  const days = tx.objectStore("days"),
    events = tx.objectStore("events")
  const copy = (req: IDBRequest<IDBCursorWithValue | null>, onRow: (c: IDBCursorWithValue) => boolean) =>
    new Promise<void>((ok, fail) => {
      req.onerror = () => fail(req.error)
      req.onsuccess = () => {
        const c = req.result
        if (!c || !onRow(c)) {
          ok()
          return
        }
        c.continue()
      }
    })
  return Promise.all([
    copy(days.openCursor(byWorld(source, 0, fork)), (c) => {
      const row: Summary = c.value
      dest.dayBytes += size(row)
      days.put(row, [dest.id, row.tick])
      return true
    }),
    copy(events.openCursor(byWorld(source)), (c) => {
      const block: Block = c.value
      if (block.start > fork) return false
      const items = block.events.filter((e) => e.tick <= fork)
      dest.eventBytes += size(items)
      events.put({ ...block, world: dest.id, end: items.at(-1)!.tick, events: items })
      return true
    }),
  ])
}
export const utc = () => new Date().toISOString().slice(0, 19).replace("T", " ")
export async function checkpoint(
  source: BrowserWorld,
  kind: string,
  label: string,
  bytes: Uint8Array,
  pending: [Entry[], Summary[]],
) {
  const world = { ...source, changed: utc(), speed: 0, hz: 0, error: null }
  const [entries, points] = pending
  const db = await openDB()
  const t = db.transaction(stores, "readwrite"),
    done = complete(t)
  // An aborted transaction must never acknowledge the Rust buffer.
  void done.catch(() => {})
  try {
    const worlds = t.objectStore("worlds"),
      saves = t.objectStore("saves"),
      states = t.objectStore("states")
    if (world.id === 0) {
      const { id: unused, ...entry } = world
      void unused
      world.id = Number(await read(worlds.add(entry)))
      if (world.parent !== null) await copyPrefix(t, world.parent, world)
    } else {
      const actual = await read(worlds.get(world.id))
      if (!actual || actual.latest !== world.latest || actual.archived)
        throw Error("Welt ist archiviert oder in einem anderen Tab geändert.")
    }
    for (const p of points) {
      t.objectStore("days").put(p, [world.id, p.tick])
      world.dayBytes += size(p)
    }
    if (entries.length) {
      t.objectStore("events").put({
        world: world.id,
        seq: entries[0].seq,
        start: entries[0].tick,
        end: entries.at(-1)!.tick,
        events: entries,
      } satisfies Block)
      world.eventBytes += size(entries)
    }
    const hash = new TextDecoder().decode(bytes.subarray(0, 64))
    const key = await read(
      saves.add({
        world: world.id,
        tick: world.summary.tick,
        kind,
        label,
        created: world.changed,
        size: bytes.length,
        hash,
        model: world.model,
        format: world.format,
      }),
    )
    states.add(bytes, key)
    world.latest = Number(key)
    worlds.put(world)
    if (kind === "auto" || kind === "resume") {
      const history: LocalSave[] = await read(saves.index("world").getAll(world.id))
      for (const old of history
        .filter((s) => s.kind === kind)
        .reverse()
        .slice(kind === "auto" ? 8 : 1)) {
        states.delete(old.id)
        saves.delete(old.id)
      }
    }
    await done
    return world
  } catch (e) {
    try {
      t.abort()
    } catch {
      /* Already aborted */
    }
    throw e
  }
}
export async function days(id: number): Promise<Summary[]> {
  const db = await openDB()
  return read(db.transaction("days").objectStore("days").getAll(byWorld(id)))
}
export function sample(points: Summary[], limit: number, entire: boolean) {
  const last = points.length - 1
  if (points.length <= limit || !entire || limit < 2) return points.slice(-limit)
  const head = limit >= 12 ? 7 : 0
  return Array.from(
    { length: limit },
    (_, i) =>
      points[i < head ? i : head + Math.floor(((i - head) * (last - head)) / (limit - 1 - head))],
  )
}
export async function events(
  id: number,
  buffer: Entry[],
  kind: string,
  filter: EventFilter,
  before: number,
  limit: number,
) {
  const result: Entry[] = []
  const lower = filter.from ?? 0,
    upper = filter.through ?? Infinity,
    after = filter.after ?? 0
  const collect = (items: Entry[]) => {
    for (const entry of filter.ascending ? items : [...items].reverse()) {
      if (result.length >= limit) break
      if (entry.seq <= after || entry.seq >= before || entry.tick < lower || entry.tick > upper) continue
      if (kind && entry.kind !== kind) continue
      if (filter.person && !entry.people.includes(filter.person)) continue
      result.push(entry)
    }
  }
  if (!filter.ascending) collect(buffer)
  if (result.length < limit) {
    const db = await openDB()
    const q = db
      .transaction("events")
      .objectStore("events")
      .openCursor(byWorld(id), filter.ascending ? "next" : "prev")
    await new Promise<void>((resolve, reject) => {
      q.onerror = () => reject(q.error)
      q.onsuccess = () => {
        const cursor = q.result
        if (!cursor) {
          resolve()
          return
        }
        const block: Block = cursor.value
        if (filter.ascending ? block.start > upper : block.end < lower) {
          resolve()
          return
        }
        if (block.end >= lower && block.start <= upper) collect(block.events)
        if (result.length >= limit) resolve()
        else cursor.continue()
      }
    })
  }
  if (filter.ascending) collect(buffer)
  return result
}

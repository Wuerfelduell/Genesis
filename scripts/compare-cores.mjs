// Compare active simulation, observer, stored measurements and every chronicle entry.
// Run on the E01 controls in SQLite. No reliance on browser timers or a network.
import { invoke } from "./wasm-driver.mjs"
import { DatabaseSync } from "node:sqlite"
import { inflateSync } from "node:zlib"
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { createHash } from "node:crypto"
import assert from "node:assert/strict"

const root = process.argv[2] || "runs/portable-v1"
const output = process.argv[3] || "artifacts/platform.json"
const base = JSON.parse(readFileSync(join(root, "result.json"), "utf8"))
const legacy = base.model === "genesis-0.1.0"
assert.equal(base.config.seed, 42)
assert.equal(base.summary.tick, 115200)
const profile = legacy ? "native" : "portable"
const db = new DatabaseSync(join(root, "genesis.sqlite"), { readOnly: true })
const save = db.prepare("SELECT hash,bytes FROM saves WHERE world=1 AND tick=?")
const readEvents = db.prepare(
  "SELECT payload FROM events WHERE world=1 AND tick>? AND tick<=? ORDER BY seq",
)
const readDays = db.prepare(
  "SELECT summary FROM daily WHERE world=1 AND tick>? AND tick<=? ORDER BY tick",
)
const initial = invoke({ op: "init", config: { ...base.config, arithmetic: profile, seed: base.seed } })
assert.equal(initial.model, base.model)
assert.equal(initial.summary.alive, 100)
assert.deepEqual(invoke({ op: "pending" })[1], [initial.summary])
invoke({ op: "ack" })
const unpack = (compressed) => inflateSync(compressed.subarray(legacy ? 0 : 8))
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex")
let t = 0,
  events = 0,
  days = 0,
  unequalEvents = 0,
  unequalDays = 0
const report = { model: base.model, seed: 42, checkpoints: [], legacy }
for (const to of [0, 24, 168, 1152, 5760, 11520, 28800, 57600, 86400, 115200]) {
  while (t < to) {
    const from = t
    t = invoke({ op: "step", n: Math.min(to - t, 64) })
    const [log, points] = invoke({ op: "pending" })
    const nativeEvents = readEvents.all(from, t).map((e) => JSON.parse(e.payload))
    const nativeDays = readDays.all(from, t).map((e) => JSON.parse(e.summary))
    assert.equal(nativeEvents.length, log.length, "Chronikumfang " + t)
    assert.equal(nativeDays.length, points.length, "Tageswerte " + t)
    const check = (a, b) => {
      try {
        assert.deepEqual(a, b)
        return true
      } catch (e) {
        if (!legacy) throw e
        return false
      }
    }
    for (let i = 0; i < log.length; i++) if (!check(log[i], nativeEvents[i])) unequalEvents++
    for (let i = 0; i < points.length; i++) if (!check(points[i], nativeDays[i])) unequalDays++
    days += points.length
    events += log.length
    invoke({ op: "ack" })
  }
  const packed = invoke({ op: "pack" }, true)
  const a = unpack(save.get(to).bytes),
    b = unpack(packed.subarray(64))
  let differences = 0
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) differences++
  const current = invoke({ op: "export", format: "json" })
  const row = {
    hour: t,
    alive: current.summary.alive,
    bytes: a.length,
    differences,
    state_sha256_native: sha(a),
    state_sha256_wasm: sha(b),
    wasm_world: current.state_hash,
  }
  report.checkpoints.push(row)
  console.log(profile, t, row.alive, differences, current.state_hash)
  if (!legacy) assert.equal(differences, 0, "Abweichung im vollständigen Zustand bei h " + to)
  // Continue the browser's own run after round-tripping the checkpoint.
  invoke(packed)
}
db.close()
const result = invoke({ op: "export", format: "json" })
assert.equal(base.events, events)
assert.equal(days, 4800)
if (legacy) {
  // The legacy model is intentionally kept platform-specific. Include every discrepancy.
  delete result.config.arithmetic
  delete base.config.arithmetic
  result.state_hash = base.state_hash
}
assert.deepEqual(result, base)
Object.assign(report, { events, days, unequalEvents, unequalDays, world_hash_native: base.state_hash })
writeFileSync(output, JSON.stringify(report, null, 2) + "\n")
console.log({ events, days, unequalEvents, unequalDays })

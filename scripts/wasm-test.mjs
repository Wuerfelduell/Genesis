import assert from "node:assert/strict"
import { invoke } from "./wasm-driver.mjs"
const initial = invoke({ op: "init", config: { seed: "42", arithmetic: "native" } })
assert.equal(initial.summary.alive, 100)
assert.equal(invoke({ op: "raster" }, true).length, 512 * 512 * 8)
const end = () => invoke({ op: "export", format: "json" })
const proof = []
function step(n) {
  while (n > 0) {
    const count = Math.min(64, n)
    invoke({ op: "step", n: count })
    n -= count
  }
  const s = end()
  proof.push([s.summary.tick, s.summary.alive, s.state_hash])
}
step(0)
step(1)
step(23)
// Independently recorded native checkpoints of E01, model genesis-0.1.0.
assert.equal(end().state_hash, "7219e4a2626b8fdab4b5372c69863975557615dde50a7a145b7e9120f00b5f9a")
const checkpoint = invoke({ op: "pack" }, true)
step(64)
step(80)
const before = end().state_hash
assert.equal(before, "ea50f92a12c009344540f4829a192590ebebde4df2a9645cfee90745b334c32b")
invoke(checkpoint)
step(144)
assert.equal(before, end().state_hash)
checkpoint[68] ^= 1
assert.throws(() => invoke(checkpoint))
assert.throws(() => invoke({ op: "init", config: { size: 2 } }))
console.log(proof)

// Current model, with the same test performed after the old-browser compatibility path.
const v2 = invoke({ op: "init", config: { seed: "42" } })
assert.equal(v2.model, "genesis-0.1.1")
assert.equal(v2.format, 2)
step(24)
assert.equal(end().state_hash, "bc8ca8e608950b410cd8410deb8d3f561c9c0fa8dc7a5c9594d1a49d1747dfee")
const saved = invoke({ op: "pack" }, true)
step(144)
assert.equal(end().state_hash, "0753416b458d0b38715bb95bfc35a0abee51cd1e8132c0aeac786b4041a03d36")
invoke(saved)
step(144)
assert.equal(end().state_hash, "0753416b458d0b38715bb95bfc35a0abee51cd1e8132c0aeac786b4041a03d36")
console.log("Aktuelles Modell ab h 24 fortgesetzt und in h 168 geprüft.")

import { readFileSync } from "node:fs"
import assert from "node:assert/strict"
const bytes = readFileSync("target/wasm32-unknown-unknown/release/genesis.wasm")
const { instance, module } = await WebAssembly.instantiate(bytes)
assert.deepEqual(WebAssembly.Module.imports(module), [])
const k = instance.exports,
  enc = new TextEncoder(),
  dec = new TextDecoder()
export function invoke(data, raw = false) {
  const binary = data instanceof Uint8Array
  const input = binary ? data : enc.encode(JSON.stringify(data))
  const ptr = k.reserve(input.length)
  new Uint8Array(k.memory.buffer, ptr, input.length).set(input)
  const code = k.execute(binary ? 1 : 0)
  const out = new Uint8Array(k.memory.buffer, k.result_ptr(), k.result_size())
  if (code) throw new Error(dec.decode(out))
  return raw ? out.slice() : JSON.parse(dec.decode(out))
}

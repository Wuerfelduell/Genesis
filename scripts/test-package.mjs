// Run from the repository against an extracted, trusted release with E01.
// All writes target a new temporary directory. The supplied example is read only.
import { chromium, expect } from "@playwright/test"
import { spawn, execFileSync } from "node:child_process"
import { mkdtemp, mkdir, copyFile, readFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { createHash } from "node:crypto"
import { once } from "node:events"
import { createInterface } from "node:readline"
import { pathToFileURL } from "node:url"
import assert from "node:assert/strict"

const release = resolve(process.argv[2] || "artifacts/GENESIS-Windows")
const meta = JSON.parse(await readFile(join(release, "PAKET.json"), "utf8"))
const hash = async (file) =>
  createHash("sha256")
    .update(await readFile(join(release, file)))
    .digest("hex")
for (const [file, digest] of Object.entries(meta.sha256)) assert.equal(await hash(file), digest, file)
const exe = join(release, "GENESIS.exe")
const dir = await mkdtemp(join(tmpdir(), "Genesis Überprüfung "))
const study = "Beispiele/E01.sqlite"
const db = join(dir, "data", "E01.sqlite")
await mkdir(join(dir, "Beispiele"))
for (const file of ["GENESIS.exe", "Experiment-ansehen.cmd", "Start.cmd", study]) {
  await copyFile(join(release, file), join(dir, file))
}
const opts = { cwd: dir, windowsHide: true }
assert.equal(execFileSync(exe, ["--version"], opts).toString().trim(), meta.version)
async function start(launcher) {
  assert(["Start.cmd", "Experiment-ansehen.cmd"].includes(launcher))
  const host = spawn(process.env.ComSpec || "cmd.exe", ["/D", "/C", launcher], {
    ...opts,
    env: { ...process.env, GENESIS_NO_OPEN: "1" },
    stdio: ["ignore", "pipe", "inherit"],
  })
  const exiting = once(host, "exit")
  const output = createInterface({ input: host.stdout })
  const [line] = await Promise.race([
    once(output, "line"),
    exiting.then(() => {
      throw Error("Programm wurde vorzeitig beendet")
    }),
  ])
  const base = line.match(/http:\/\/127\.0\.0\.1:\d+\//)[0]
  const api = async (op, args = {}) => {
    const r = await fetch(base + "api", {
      method: "POST",
      headers: { "X-Genesis": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ op, ...args }),
    })
    if (!r.ok) throw Error(await r.text())
    return r.json()
  }
  return { host, exiting, base, api }
}
async function checkLaunch(launcher, count) {
  const { api, exiting } = await start(launcher)
  try {
    const catalog = await api("catalog")
    assert.equal(catalog.worlds.length, count)
  } finally {
    await api("stop")
    assert.equal((await exiting)[0], 0)
  }
}
await checkLaunch("Start.cmd", 0)
const { host, base, exiting, api } = await start("Experiment-ansehen.cmd")
const errors = []
let browser
try {
  const {
    worlds: [w],
  } = await api("catalog")
  const id = w.id
  assert.equal(w.summary.alive, 5)
  assert.equal(w.summary.tick, 115200)
  assert.equal(w.summary.totals.deaths, 174)
  assert.equal(w.summary.totals.births, 79)
  const receipt = await api("fingerprint", { id })
  assert.equal(receipt.hash, meta.experiment[0].state_hash)
  assert.equal(receipt.events, 130750)
  const saves = await api("saves", { id })
  assert.equal(saves.length, 18)
  const hist = await api("history", { id, entire: true, limit: 5000 })
  assert.equal(hist.length, 4801)
  const event = await api("events", { id, filter: { person: 12, ascending: true }, limit: 1 })
  assert(event[0].people.includes(12))
  browser = await chromium.launch({ channel: process.env.GENESIS_BROWSER || "chrome" })
  const page = await browser.newPage({ viewport: { width: 1366, height: 850 } })
  page.setDefaultTimeout(20000)
  page.on("pageerror", (err) => errors.push(String(err)))
  page.on("request", (r) => {
    if (![base, "data:", "file:"].some((prefix) => r.url().startsWith(prefix))) errors.push(r.url())
  })
  await page.goto(pathToFileURL(join(release, "GENESIS-Forschungsbericht.html")).href)
  await expect(page.locator("h1")).toContainText("Fünf Menschen")
  await page.goto(base + "#world/" + id)
  await expect(page.locator("#population")).toHaveText("5")
  await page.click('[data-panel="chronicle"]')
  await expect(page.locator(".report")).toContainText("Tagesbericht")
  await page.click('[data-panel="saves"]')
  await expect(page.locator(".saveitem")).toHaveCount(18)
  const fork = await api("branch", {
    id,
    name: "Nach dem ersten Tag",
    save: saves.find((s) => s.tick === 24).id,
  })
  const day = await api("frame", { id: fork.id })
  assert.equal(day.summary.tick, 24)
  assert.equal(day.summary.alive, 100)
  assert.equal((await api("advance", { id: fork.id, from: 24, hours: 24 })).tick, 48)
  assert.equal((await api("frame", { id: fork.id })).summary.alive, 49)
  assert.deepEqual(await api("fingerprint", { id }), receipt)
  assert.deepEqual(errors, [])
} finally {
  if (browser) await browser.close()
  try {
    await api("stop")
  } catch {
    host.kill()
  }
  assert.equal((await exiting)[0], 0)
}
const checked = JSON.parse(execFileSync(exe, ["verify", "--db", db], opts))
assert.equal(checked.length, 2)
// Reopening must preserve the branch and keep the other catalogue separate.
await checkLaunch("Experiment-ansehen.cmd", 2)
await checkLaunch("Start.cmd", 0)
assert.equal(
  createHash("sha256")
    .update(await readFile(join(dir, study)))
    .digest("hex"),
  meta.sha256[study],
)
assert.equal(await hash(study), meta.sha256[study])
console.log(
  "OK",
  meta.version,
  meta.source,
  "Prüfsummen, Offline-Bericht, Chronik, 18 Zeitpunkte, 100 → 49 im Zweig, 5 im Original",
)

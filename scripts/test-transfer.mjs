import { chromium, webkit, expect } from "@playwright/test"
import { spawn, execFileSync } from "node:child_process"
import { mkdtemp, readFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { once } from "node:events"
import { createInterface } from "node:readline"
import assert from "node:assert/strict"
import { serveSite } from "./serve-site.mjs"

const exe =
  process.env.GENESIS_BIN ||
  resolve("target/release/genesis" + (process.platform === "win32" ? ".exe" : ""))
const dir = await mkdtemp(join(tmpdir(), "genesis-replay-"))
const database = join(dir, "test.sqlite")
const host = spawn(exe, ["serve", "--db", database, "--port", "0", "--no-open"], {
  windowsHide: true,
  stdio: ["ignore", "pipe", "inherit"],
})
const exited = once(host, "exit")
const line = createInterface({ input: host.stdout })
const [first] = await once(line, "line")
const desktop = first.match(/http:\/\/127\.0\.0\.1:\d+\//)[0]
const request = async (op, args = {}) => {
  const result = await fetch(desktop + "api", {
    method: "POST",
    headers: { "X-Genesis": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ op, ...args }),
  })
  if (!result.ok) throw Error(await result.text())
  return result.json()
}
const { server, base } = await serveSite()
const browser =
  process.env.GENESIS_BROWSER === "webkit"
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.GENESIS_BROWSER || "chrome" })
const mobile = await browser.newPage({
  viewport: { width: 360, height: 720 },
  hasTouch: true,
  isMobile: true,
})
const pc = await browser.newPage({ viewport: { width: 1390, height: 890 } })
const errors = []
for (const page of [mobile, pc]) {
  page.on("pageerror", (err) => errors.push(String(err)))
  page.setDefaultTimeout(7500)
}
const button = (page, a) => page.locator('[data-act="' + a + '"]').first()
const submit = "dialog button[type=submit]"
async function exportFile(page) {
  const download = page.waitForEvent("download")
  await button(page, "transfer").click()
  const file = await download
  assert(file.suggestedFilename().endsWith(".genesis.json"))
  return JSON.parse(await readFile(await file.path(), "utf8"))
}
async function loadFile(page, p, expectedID) {
  await button(page, "import").click()
  await page.locator("#transfer-file").setInputFiles({
    name: "transfer.genesis.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(p)),
  })
  await expect(page.locator("#import-name")).toBeVisible()
  if (page === mobile) {
    assert(
      await mobile.evaluate(
        () => document.querySelector("dialog").scrollWidth <= document.documentElement.clientWidth,
      ),
    )
    await mobile.screenshot({ path: "artifacts/site-check/import.png" })
  }
  await page.click(submit)
  if (expectedID) await expect(page.locator("#switch")).toHaveValue(String(expectedID))
  else await expect(page.locator("#form-error")).toContainText("weicht von der Quelle ab")
}
const seed = "18446744073709551615"
try {
  await mkdir("artifacts/site-check", { recursive: true })
  await request("create", { name: "Anfang", config: { seed, size: 64, population: 40, autosave: 12 } })
  await request("advance", { id: 1, from: 0, hours: 29 })
  await request("branch", { id: 1, name: "Wald", changes: { communication: false } })
  await request("advance", { id: 2, from: 29, hours: 11 })
  await request("save", { id: 2, label: "Höhe 40" })
  await request("advance", { id: 2, from: 40, hours: 128 })
  await request("advance", { id: 2, from: 168, hours: 3 })
  await request("speed", { id: 2, speed: 0 })
  await pc.goto(desktop + "#world/2")
  await pc.click("[data-panel=saves]")
  const file = await exportFile(pc)
  assert.equal(file.tick, 171)
  assert.equal(file.initial.seed, seed)
  assert.deepEqual(file.forks, [{ tick: 29, changes: { communication: false } }])
  assert.deepEqual(file.marks, [{ tick: 40, label: "Höhe 40" }])
  await mobile.goto(base)
  await loadFile(mobile, file, 2)
  await mobile.click(".utilities [data-act=panel]")
  await mobile.click("[data-panel=saves]")
  await expect(mobile.locator(".panel")).toContainText("Höhe 40")
  const imported = await exportFile(mobile)
  assert.equal(imported.hash, file.hash)
  assert.deepEqual(imported.marks, file.marks)
  await mobile.locator(".saveitem").filter({ hasText: "Höhe 40" }).locator("[data-act=branch]").click()
  await mobile.check("[name=communication]")
  await mobile.fill("#world-name", "Zweiter Zweig")
  await mobile.click(submit)
  await expect(mobile.locator("#switch")).toHaveValue("3")
  await expect(mobile.locator("#clock")).toContainText("40 h")
  await button(mobile, "step").click()
  await expect(mobile.locator("#clock")).toContainText("41 h")
  if (!(await mobile.locator("[data-panel=saves]").isVisible()))
    await mobile.click(".utilities [data-act=panel]")
  await mobile.click("[data-panel=saves]")
  const second = await exportFile(mobile)
  assert.deepEqual(second.forks, [...file.forks, { tick: 40, changes: { communication: true } }])
  assert.equal(second.tick, 41)
  await pc.goto(desktop)
  await loadFile(pc, second, 5)
  assert.equal((await request("fingerprint", { id: 5 })).hash, second.hash)
  assert.equal((await request("events", { id: 5, kind: "Eingriff" })).length, 2)
  await pc.goto(desktop)
  await loadFile(pc, { ...second, hash: "0".repeat(64) }, null)
  const worlds = (await request("catalog")).worlds
  assert.equal(worlds.filter((w) => !w.archived).length, 3)
  assert.equal(worlds[0].archived, true)
  assert.equal((await request("fingerprint", { id: 2 })).hash, file.hash)
  // Optionally check a trusted, external replay against a real browser round trip.
  if (process.argv[2]) {
    const external = JSON.parse(await readFile(process.argv[2], "utf8"))
    await mobile.goto(base)
    const expectedID = 4 + external.forks.length
    await loadFile(mobile, external, expectedID)
    await mobile.click(".utilities [data-act=panel]")
    await mobile.click("[data-panel=saves]")
    const checked = await exportFile(mobile)
    for (const key of ["hash", "model", "tick", "events", "forks", "marks"])
      assert.deepEqual(checked[key], external[key], key)
    assert.equal(checked.initial.seed, external.initial.seed)
    console.log(
      "OK · geprüfter Import",
      external.name,
      checked.tick,
      "h",
      checked.events,
      "Ereignisse",
      await mobile.locator("#population").textContent(),
      "lebend",
    )
  }
  assert.deepEqual(errors, [])
  console.log(
    "OK · PC → Browser → PC mit 64-Bit-Seed, zwei Eingriffen, Momentaufnahme und Ablehnung einer falschen Prüfsumme",
  )
} catch (e) {
  for (const [name, page] of [
    ["pc", pc],
    ["phone", mobile],
  ]) {
    console.error(name, (await page.locator("body").innerText()).slice(-400))
    await page.screenshot({ path: "artifacts/site-check/" + name + "-failed.png" })
  }
  throw e
} finally {
  await browser.close()
  server.close()
  await request("stop")
  await exited
}
const checks = JSON.parse(
  execFileSync(exe, ["verify", "--db", database, "--replay"], { encoding: "utf8", windowsHide: true }),
)
assert.equal(checks.length, 8)
console.log("OK · Alle acht Welten der temporären Datenbank einschließlich Prüfzweigen nachgerechnet.")

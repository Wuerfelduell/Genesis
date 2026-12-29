// Optional slower acceptance test for a complete in-browser century including
// real IndexedDB checkpoints, the replay receipt, a reload offline and a fork.
import { chromium, webkit, expect } from "@playwright/test"
import { serveSite } from "./serve-site.mjs"
import { readFile, mkdir } from "node:fs/promises"
import assert from "node:assert/strict"

const { server, base: local } = await serveSite()
const base = process.argv[2] || local
const channel = process.env.GENESIS_BROWSER || "chrome"
const browser = channel === "webkit" ? await webkit.launch() : await chromium.launch({ channel })
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
})
const errors = []
page.on("pageerror", (err) => errors.push(String(err)))
page.setDefaultTimeout(25000)
const output = "artifacts/century-check/"
await mkdir(output, { recursive: true })
const start = Date.now()
const button = (a) => page.locator('[data-act="' + a + '"]').first()
const log = setInterval(async () => {
  const text = await page
    .locator("#transfer-state")
    .textContent({ timeout: 200 })
    .catch(() => "")
  if (text) console.log(Math.round((Date.now() - start) / 1000) + "s", text)
}, 30000)
try {
  await page.goto(base + "#e01/115200")
  await expect(page.locator("#import-name")).toHaveValue("E01 · Stunde 115200")
  await expect(page.locator(".offline-label")).toBeAttached({ timeout: 30000 })
  await expect(page.locator("body")).toHaveClass(/ready-offline/, { timeout: 30000 })
  await page.context().setOffline(true)
  await page.locator("dialog button[type=submit]").tap()
  await page.waitForFunction(
    () =>
      document.querySelector("#population")?.textContent === "5" ||
      document.querySelector("#form-error")?.textContent?.length > 0,
    null,
    { timeout: 1800000 },
  )
  await expect(page.locator("#population")).toHaveText("5")
  const finished = Date.now()
  await page.reload()
  await expect(page.locator("#population")).toHaveText("5")
  await page.locator(".utilities [data-act=panel]").tap()
  await page.locator("[data-panel=research]").tap()
  const download = page.waitForEvent("download")
  await button("json").tap()
  const data = JSON.parse(await readFile(await (await download).path(), "utf8"))
  assert.equal(data.model, "genesis-0.1.1")
  assert.equal(data.state_hash, "2f4f18df0e8ac1b2573cfca1c1b8368ab47b1c3e746ee3722c9a4e7815156013")
  assert.equal(data.events, 130750)
  assert.equal(data.summary.tick, 115200)
  assert.equal(data.summary.totals.deaths, 174)
  assert.equal(data.summary.totals.births, 79)
  await page.locator("[data-panel=saves]").tap()
  await expect(page.locator(".saveitem")).toHaveCount(20)
  await page.screenshot({ path: output + channel + ".png" })
  await page
    .locator(".saveitem")
    .filter({ hasText: "E01 · Stunde 34" })
    .locator('[data-act="branch"]')
    .tap()
  await page.fill("#world-name", "Gegenprobe")
  await page.locator("dialog button[type=submit]").tap()
  await expect(page.locator("#population")).toHaveText("84", { timeout: 30000 })
  await button("step").tap()
  await expect(page.locator("#population")).toHaveText("81")
  assert.deepEqual(errors, [])
  console.log(
    "OK",
    channel,
    base,
    "E01 bis h 115200 offline mit 20 Sicherungen, Neustart, JSON und Rücksprung h 34. Nachrechnung inkl. Laden",
    ((finished - start) / 1000).toFixed(1),
    "s",
  )
} catch (e) {
  console.error((await page.locator("body").innerText()).slice(-650), errors)
  await page.screenshot({ path: output + "error-" + channel + ".png" })
  throw e
} finally {
  clearInterval(log)
  await browser.close()
  server.close()
}

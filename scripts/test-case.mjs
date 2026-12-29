// Check the public report hand-off in a mobile view without a running PC service.
import { chromium, webkit, expect } from "@playwright/test"
import { serveSite } from "./serve-site.mjs"
import { mkdir, readFile } from "node:fs/promises"
import assert from "node:assert/strict"

const { server, base: local } = await serveSite()
const base = process.argv[2] || local
const channel = process.env.GENESIS_BROWSER || "chrome"
const browser = channel === "webkit" ? await webkit.launch() : await chromium.launch({ channel })
const dir = "artifacts/case-check"
await mkdir(dir, { recursive: true })
const errors = []
const page = await browser.newPage({
  viewport: { width: 375, height: 812 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: "reduce",
})
page.on("pageerror", (e) => errors.push(String(e)))
page.on("request", (r) => {
  if (!r.url().startsWith(base) && !r.url().startsWith("data:") && !r.url().startsWith("blob:"))
    errors.push(r.url())
})
page.setDefaultTimeout(16000)
const snap = async (name) => {
  await page.waitForTimeout(140)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.screenshot({ path: dir + "/" + channel + "-" + name + ".png" })
}
const go = async (tick, pop) => {
  await expect(page.locator("#import-name")).toHaveValue("E01 · Stunde " + tick)
  await expect(page.locator("dialog")).toContainText(pop + " Menschen")
  if (tick === 34) await snap("preview")
  await page.locator("dialog button[type=submit]").tap()
  await expect(page.locator("#population")).toHaveText(String(pop), { timeout: 30000 })
  await expect(page.locator('[data-act="toggle"]')).toHaveAttribute("title", "Starten")
}
const home = () => page.locator(".world-nav a").first().tap()
try {
  await page.goto(base + "bericht/")
  await page.locator(".case-short a").tap()
  await go(34, 84)
  await expect(page.locator(".person-head")).toContainText("#18")
  await snap("before")
  await page.locator('[data-act="step"]').tap()
  await expect(page.locator("#panel")).toContainText("Verstorben")
  await expect(page.locator("#panel")).toContainText("Durst")
  await snap("after")
  await page.locator('[data-act="speed"][data-value="5"]').tap()
  await home()
  await expect(page.locator(".status.running")).toHaveCount(1)
  await expect(page.locator(".offline-label")).toBeVisible({ timeout: 30000 })
  await page.context().setOffline(true)
  await page.locator('[href="#bericht"]').first().tap()
  const report = page.frameLocator("#genesis-report")
  await expect(report.locator("h1")).toContainText("Fünf Menschen")
  await expect(page.locator(".report-view")).toContainText("1 aktiv")
  await report.locator('[data-days="7"]').tap()
  await report.locator("#day").fill("2")
  await expect(report.locator("#day-action a")).toContainText("Tag 2")
  await report.locator("#day-action a").scrollIntoViewIfNeeded()
  await snap("report")
  await report.locator("#day-action a").tap()
  await go(48, 49)
  await expect(page.locator("#switch")).toHaveValue("2")
  await page.locator(".utilities [data-act=panel]").tap()
  await page.locator("[data-panel=saves]").tap()
  await expect(page.locator(".saveitem")).toHaveCount(4)
  await page.selectOption("#switch", "1")
  await expect(page.locator('[data-act="toggle"]')).toHaveAttribute("title", "Pausieren")
  await page.locator('[data-act="toggle"]').tap()
  await expect(page.locator('[data-act="toggle"]')).toHaveAttribute("title", "Starten")
  await page.locator(".utilities [data-act=panel]").tap()
  await page.locator("[data-panel=research]").tap()
  const d = page.waitForEvent("download")
  await page.locator('[data-act="json"]').tap()
  const data = JSON.parse(await readFile(await (await d).path(), "utf8"))
  assert(data.summary.tick > 35)
  await home()
  await page.goto(base + "#e01/13")
  await expect(page.locator("#toast")).toContainText("keinen geprüften")
  await expect(page.locator("[data-world]")).toHaveCount(2)
  await page.goto(base + "#e01/115200")
  await expect(page.locator("dialog")).toContainText("mehrere Minuten")
  await page.locator('dialog footer [data-act="dismiss"]').tap()
  await expect(page.locator("[data-world]")).toHaveCount(2)
  assert.deepEqual(errors, [])
  console.log(
    "OK",
    base,
    channel,
    "E01 Stunde 34 → 35, #18, offline Tag 2, paralleler Lauf bis h",
    data.summary.tick,
    "ungültige und abgebrochene Auswahl",
  )
} catch (e) {
  console.error(page.url(), (await page.locator("body").innerText()).slice(0, 800), errors)
  await page.screenshot({ path: dir + "/" + channel + "-error.png" })
  throw e
} finally {
  await browser.close()
  server.close()
}

// Exercise a real v1 deployment, an upgrade with a tab still open, and offline v2 resume.
import { chromium, expect } from "@playwright/test"
import { serveSite } from "./serve-site.mjs"
import { readFile } from "node:fs/promises"
import { execFileSync } from "node:child_process"
import assert from "node:assert/strict"

const revision = "3f30f61"
const previous = new Map(
  ["index.html", "app.js", "app.css", "genesis.wasm", "sw.js", "worker.js", "bericht/index.html"].map(
    (name) => [
      name,
      execFileSync("git", ["show", revision + ":" + name], { maxBuffer: 10_000_000, windowsHide: true }),
    ],
  ),
)
let original = true
const { server, base } = await serveSite(async (file) =>
  original ? previous.get(file) : readFile("artifacts/site/" + file),
)
const browser = await chromium.launch({ channel: process.env.GENESIS_BROWSER || "chrome" })
const errors = []
try {
  const ctx = await browser.newContext({ viewport: { width: 1270, height: 840 } })
  const p = await ctx.newPage()
  p.on("pageerror", (e) => errors.push(String(e)))
  await p.goto(base)
  await expect(p.locator(".offline-label")).toBeVisible()
  await expect(p.locator("footer")).toContainText("genesis-0.1.0")
  await p.click("[data-act=example]")
  await p.waitForFunction(
    () =>
      document.querySelector("#clock")?.innerText.includes(" h") &&
      !document.querySelector("#clock")?.innerText.includes(" 0 h"),
  )
  await p.click("[data-act=toggle]")
  await expect(p.locator("[data-act=toggle]")).toHaveAttribute("title", "Starten")
  const oldClock = await p.locator("#clock").innerText()
  await p.click(".utilities [data-act=save]")
  await p.fill('dialog input[name="name"]', "Vor dem Update")
  await p.click("dialog button[type=submit]")
  await expect(p.locator(".saveitem").first()).toContainText("Vor dem Update")
  const check = await ctx.newPage()
  await check.goto(base)
  await expect(check.locator("body")).toContainText("anderen Tab")
  await check.close()
  original = false
  await p.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    await reg.update()
  })
  await expect
    .poll(() => p.evaluate(async () => (await navigator.serviceWorker.ready).waiting?.state), {
      timeout: 20000,
    })
    .toBe("installed")
  await expect(p.locator("#clock")).toHaveText(oldClock, { useInnerText: true })
  await p.goto("about:blank")
  await p.close()
  const fresh = await ctx.newPage()
  fresh.on("pageerror", (e) => errors.push(String(e)))
  await fresh.goto(base)
  await expect(fresh.locator("footer")).toContainText("genesis-0.1.1")
  await fresh.locator('a[href="#world/1"]').first().click()
  await expect(fresh.locator(".seed")).toContainText("Modell 0.1.0")
  await expect(fresh.locator("#clock")).toHaveText(oldClock, { useInnerText: true })
  await fresh.click("[data-panel=saves]")
  await expect(fresh.locator(".saveitem").first()).toContainText("Vor dem Update")
  await fresh.locator(".saveitem").first().locator("[data-act=branch]").click()
  await fresh.click("dialog button[type=submit]")
  await expect(fresh.locator("#switch")).toHaveValue("2")
  await expect(fresh.locator(".seed")).toContainText("Modell 0.1.0")
  await fresh.click("[data-act=step]")
  await expect.poll(() => fresh.locator("#clock").innerText()).not.toBe(oldClock)
  await fresh.click(".world-nav a")
  await fresh.click("[data-act=create]")
  await fresh.fill("#world-name", "Neue Rechnung")
  await fresh.click("dialog button[type=submit]")
  await expect(fresh.locator("#switch")).toHaveValue("3")
  await expect(fresh.locator(".seed")).toContainText("Modell 0.1.1")
  await ctx.setOffline(true)
  await fresh.reload()
  await expect(fresh.locator(".seed")).toContainText("Modell 0.1.1")
  await fresh.selectOption("#switch", "1")
  await expect(fresh.locator(".seed")).toContainText("Modell 0.1.0")
  await expect(fresh.locator("#clock")).toHaveText(oldClock, { useInnerText: true })
  assert.deepEqual(errors, [])
  console.log("OK · Alte Welten, Zweige, Versionswechsel, Tabsperre und Offline-Fortsetzung")
} finally {
  await browser.close()
  server.close()
}

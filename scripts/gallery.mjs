// Capture the real embedded client. Each run creates a private database in the OS temp directory.
import { chromium } from "@playwright/test"
import { spawn } from "node:child_process"
import { mkdir, mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { once } from "node:events"
import { createInterface } from "node:readline"

const output = resolve(process.argv[2] || "artifacts/gallery")
await mkdir(output, { recursive: true })
const dir = await mkdtemp(join(tmpdir(), "genesis-gallery-"))
const exe =
  process.env.GENESIS_BIN ||
  resolve("target/release/genesis" + (process.platform === "win32" ? ".exe" : ""))
const child = spawn(exe, ["serve", "--db", join(dir, "test.sqlite"), "--port", "0", "--no-open"], {
  windowsHide: true,
  stdio: ["ignore", "pipe", "inherit"],
})
const exited = once(child, "exit")
const [first] = await once(createInterface({ input: child.stdout }), "line")
const base = first.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0]
if (!base) throw new Error("Lokale Adresse fehlt")
async function api(op, args = {}) {
  const res = await fetch(base + "api", {
    method: "POST",
    headers: { "X-Genesis": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ op, ...args }),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}
let browser
try {
  browser = await chromium.launch({ channel: process.env.GENESIS_BROWSER || "chrome" })
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on("pageerror", (e) => errors.push(String(e)))
  p.on("request", (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith("data:")) errors.push(r.url())
  })
  p.setDefaultTimeout(10000)
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(300)
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    if (overflow) errors.push(name + " horizontal abgeschnitten")
    await p.screenshot({ path: join(output, name + ".png"), fullPage: true })
    console.log(name)
  }
  const click = (act) =>
    p
      .locator('[data-act="' + act + '"]')
      .first()
      .click()
  await p.goto(base)
  await p.waitForSelector(".preview.ready")
  await snap("start")
  await click("create")
  await p.fill("#world-name", "Morgenrot")
  await p.fill("#seed", "42")
  await snap("form")
  await p.locator("dialog button[type=submit]").click()
  await p.waitForSelector(".summarybox")
  await snap("night")
  for (let i = 0; i < 11; i++) await api("step", { id: 1 })
  await p.waitForFunction(() => document.querySelector("#clock")?.textContent.includes("11:00"))
  await snap("world")
  await p.locator("[data-panel=residents]").click()
  await p.locator(".resident").first().click()
  await p.waitForSelector(".person-head")
  await snap("person")
  await p.locator('[data-section="decisions"] summary').click()
  await click("in")
  await click("in")
  await snap("detail")
  await p.locator(".key-trigger").click()
  await snap("legend")
  await p.keyboard.press("Escape")
  await p.locator("[data-panel=overview]").click()
  await click("fit")
  await api("speed", { id: 1, speed: -1 })
  while ((await api("frame", { id: 1 })).time.tick < 640) await new Promise((r) => setTimeout(r, 100))
  await api("speed", { id: 1, speed: 0 })
  await p.waitForTimeout(1400)
  await p.selectOption("#layer", "migration")
  await snap("migration")
  await p.selectOption("#layer", "land")
  for (const name of ["chronicle", "research", "saves"]) {
    await p.locator('[data-panel="' + name + '"]').click()
    await snap(name)
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await snap("mobile")
  await p.locator(".utilities [data-act=panel]").click()
  await snap("mobile-world")
  await api("create", { name: "Dämmersee", config: { seed: "811" } })
  await api("create", { name: "Weitland", config: { seed: "17011" } })
  await p.locator(".world-nav a").first().click()
  await p.waitForSelector(".preview.ready")
  await snap("mobile-cards")
  await p.setViewportSize({ width: 1440, height: 900 })
  await snap("cards")
  if (errors.length) throw Error(errors.join(", "))
} finally {
  await browser?.close()
  if (child.exitCode === null) await api("stop")
  if ((await exited)[0] !== 0) throw Error("Server nicht sauber beendet")
}

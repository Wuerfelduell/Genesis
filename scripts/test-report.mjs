import assert from "node:assert/strict"
import { chromium } from "@playwright/test"
import { readFileSync, mkdirSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
const file = pathToFileURL(resolve(process.argv[2] || "artifacts/GENESIS-Forschungsbericht.html")).href
const study = JSON.parse(readFileSync("docs/daten/studie.json", "utf8"))
const browser = await chromium.launch({ channel: process.env.GENESIS_BROWSER || "chrome" })
const output = resolve("artifacts/report-check")
mkdirSync(output, { recursive: true })
try {
  const p = await browser.newPage({
    offline: true,
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 950 },
  })
  const errors = []
  p.on("pageerror", (e) => errors.push(String(e)))
  p.on("request", (r) => {
    if (r.url() !== file && !r.url().startsWith("data:")) errors.push(r.url())
  })
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text())
  })
  p.setDefaultTimeout(7500)
  await p.goto(file)
  const snap = async (name, id) => {
    if (id) await p.locator("#" + id).evaluate((e) => e.scrollIntoView())
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(140)
    await p.screenshot({ path: output + "/" + name + ".png" })
    const width = await p.evaluate(() => document.documentElement.scrollWidth)
    assert(width <= p.viewportSize().width, name + " scrollWidth " + width)
  }
  await snap("start")
  assert.equal(
    await p
      .locator("#life .life-title h3")
      .innerText()
      .then((s) => s.includes("Sorio")),
    true,
  )
  await p.fill("#exact-day", "3175")
  await p.press("#exact-day", "Enter")
  assert.equal(await p.locator("#day").inputValue(), "3175")
  await p.click("#prev-day")
  assert.equal(await p.locator("#day").inputValue(), "3174")
  await p.click("#next-day")
  assert.equal(await p.locator("#day").inputValue(), "3175")
  await p.locator('[data-days="7"]').click()
  assert.match(await p.locator("#day-summary b").first().innerText(), /^45$/)
  await p.locator("#day").fill("2")
  assert.match(await p.locator("#day-summary b").first().innerText(), /^49$/)
  await snap("time", "trajectory")
  const downloaded = p.waitForEvent("download")
  await p.click("#day-action [data-case]")
  const program = JSON.parse(readFileSync(await (await downloaded).path(), "utf8"))
  assert.equal(program.tick, 48)
  assert.equal(program.events, 174)
  assert.equal(program.hash, "901831df911714f1caa1ec074f2137465d1da2d61fa14dd3b7a34829bc7a9b5f")
  assert.equal(program.initial.seed, "42")
  assert.deepEqual(
    program.marks.map((m) => m.tick),
    [24, 34, 48],
  )
  await p.locator("#subject").selectOption("101")
  await p.locator('#life [data-subject="12"]').click()
  assert.equal(await p.locator("#subject").inputValue(), "12")
  await snap("person", "lives")
  await p.locator(".examples details").last().locator("summary").click()
  await snap("findings", "patterns")
  for (const id of ["paired", "replication"]) {
    if (!study[id]) continue
    const series = study[id]
    for (const group of series.groups.slice(1)) {
      await p.selectOption("#" + id + "-variant", group)
      for (const metric of ["alive", "person_hours", "restricted_hours"]) {
        await p.selectOption("#" + id + "-metric", metric)
        const diffs = await p.locator("#" + id + "-bars b").allTextContents()
        assert.equal(diffs.length, series.seeds.length)
        for (let i = 0; i < diffs.length; i++) {
          const read = (g) =>
            series.runs.find((r) => r.group === g && r.seed === series.seeds[i])[metric]
          assert.equal(Number(diffs[i].replace(/[^0-9-]/g, "")), read(group) - read("Referenz"))
        }
      }
    }
    await p.selectOption("#" + id + "-metric", "person_hours")
    await p
      .locator("#" + id + "-bars button")
      .nth(2)
      .click()
    assert.equal(await p.locator("#" + id + "-seed").innerText(), "Seed " + series.seeds[2])
    await snap(id, id)
  }
  await snap("sight", "sight")
  await p.setViewportSize({ width: 390, height: 844 })
  for (const id of ["first", "trajectory", "lives", "paired", "sight"]) await snap("phone-" + id, id)
  await p.setViewportSize({ width: 320, height: 640 })
  await snap("small", "paired")
  assert.deepEqual(errors, [])
  console.log(
    "OK · lokal, ohne Netzwerk, drei Größen, Personen, Zeitregler und alle paarweisen Differenzen",
  )
} finally {
  await browser.close()
}

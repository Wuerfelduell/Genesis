import { test, expect } from "@playwright/test"
import { spawn } from "node:child_process"
import { mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { once } from "node:events"
import { createConnection } from "node:net"
import { createInterface } from "node:readline"
let base, child, exited
const api = async (op, params = {}) => {
  const resp = await fetch(base + "api", {
    method: "POST",
    headers: { "X-Genesis": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ op, ...params }),
  })
  if (!resp.ok) throw Error(await resp.text())
  return resp.json()
}
const key = (a) => '[data-act="' + a + '"]'
const tab = (p) => '[data-panel="' + p + '"]'
test.beforeAll(async () => {
  const dir = await mkdtemp(join(tmpdir(), "genesis-web-"))
  child = spawn(
    resolve("target/release/genesis" + (process.platform === "win32" ? ".exe" : "")),
    ["serve", "--db", join(dir, "lab.sqlite"), "--port", "0", "--no-open"],
    { windowsHide: true, stdio: ["ignore", "pipe", "inherit"] },
  )
  exited = once(child, "exit")
  const line = createInterface({ input: child.stdout })
  const [first] = await once(line, "line")
  base = first.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0]
  expect(base).toBeTruthy()
})
test.afterAll(async () => {
  if (child && child.exitCode === null && base) await api("stop")
  if (exited) expect((await exited)[0]).toBe(0)
})
test("Dashboard und aktive Welten mit verschiedenen Seeds", async ({ page }) => {
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && !r.url().startsWith("data:")) errors.push(r.url())
  })
  await page.goto(base)
  await expect(page.locator(".preview.ready")).toBeVisible()
  await page.click(key("create"))
  await page.fill("#world-name", "Morgenrot")
  await expect(page.locator('[name="shore_bias"]')).toHaveValue("0.8")
  await page.click("dialog button[type=submit]")
  await expect(page.locator("#population")).toHaveText("100")
  await page.click(key("step"))
  await expect(page.locator("#clock")).toContainText("01:00")
  await page.click(".utilities " + key("save"))
  await page.fill('dialog input[name="name"]', "Stunde eins")
  await page.click("dialog button[type=submit]")
  await expect(page.locator(".saveitem").first()).toContainText("Stunde eins")
  await page.click('[data-act=speed][data-value="20"]')
  await page.click(".world-nav a")
  await expect(page.locator(".status")).toContainText("Läuft")
  await page.click(key("create"))
  await page.fill("#world-name", "Abendrot")
  await page.fill("#seed", "18446744073709551615")
  await page.fill('[name="population"]', "24")
  await page.fill('[name="size"]', "64")
  await page.click("dialog button[type=submit]")
  await expect(page.locator(".seed")).toContainText("18446744073709551615")
  await page.click('[data-act=speed][data-value="5"]')
  await expect
    .poll(async () => (await api("catalog")).worlds.filter((w) => w.speed && w.summary.tick > 2).length)
    .toBe(2)
  await page.selectOption("#switch", "1")
  await expect(page.locator(".panel h2")).toContainText("Morgenrot")
  await page.click(key("toggle"))
  await expect(page.locator("#hz")).toHaveText("Pausiert")
  const a = (await api("frame", { id: 1 })).time.tick
  await expect.poll(async () => (await api("frame", { id: 2 })).time.tick).toBeGreaterThan(5)
  expect((await api("frame", { id: 1 })).time.tick).toBe(a)
  await api("speed", { id: 2, speed: 0 })
  await page.click(tab("saves"))
  await page.locator(".saveitem").filter({ hasText: "Stunde eins" }).locator(key("branch")).click()
  await page.fill("#world-name", "Ableger")
  await page.uncheck('[name="communication"]')
  await page.click("dialog button[type=submit]")
  await expect(page.locator("#clock")).toContainText("01:00")
  await expect(page.locator(".panel h2")).toContainText("Ableger")
  const worlds = (await api("catalog")).worlds
  expect(worlds[0].config.communication).toBe(false)
  expect(worlds.at(-1).config.communication).toBe(true)
  await page.click(".world-nav a")
  await page.click('[href="#compare"]')
  await expect(page.locator("tbody")).toContainText("18446744073709551615")
  await page.selectOption("#metric", "joint")
  await page.click('nav [href="#home"]')
  const first = page.locator("[data-world]").first()
  await first.locator(key("copy")).click()
  await page.fill("#world-name", "Kopie")
  await page.click("dialog button[type=submit]")
  await expect(page.locator(".panel h2")).toHaveText("Kopie")
  await page.click(".world-nav a")
  await first.locator(key("archive")).click()
  await page.click("dialog button[type=submit]")
  await expect(page.locator("[data-world]")).toHaveCount(3)
  await page.click('[href="#archive"]')
  await expect(page.locator(".card-title")).toHaveCount(1)
  await expect(page.locator(".card-title")).toContainText("Kopie")
  await page.click(key("restore"))
  await expect(page.locator("[data-world]")).toHaveCount(4)
  expect(errors).toEqual([])
})
test("Karte, Einzelschritt, Kamera, Chronik und Export", async ({ page }) => {
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  const { id } = await api("create", {
    name: "Sichtprüfung",
    config: { size: 96, population: 80, seed: "152", autosave: 48 },
  })
  await page.goto(base + "#world/" + id)
  await expect(page.locator("#population")).toHaveText("80")
  await page.click('[data-act=speed][data-value="100"]')
  await expect.poll(async () => (await api("frame", { id })).time.tick).toBeGreaterThan(97)
  await page.click(key("toggle"))
  await expect(page.locator("#hz")).toHaveText("Pausiert")
  for (const name of [
    "density",
    "food",
    "water",
    "migration",
    "usage",
    "ties",
    "conflicts",
    "trust",
    "knowledge",
    "mortality",
    "land",
  ]) {
    await page.selectOption("#layer", name)
    await expect(page.locator("#layer")).toHaveValue(name)
    await page.click(".key-trigger")
    await expect(page.locator("#legend h3")).toHaveText(
      await page.locator("#layer option:checked").innerText(),
    )
    await page.keyboard.press("Escape")
  }
  await page.click(key("in"))
  await expect(page.locator("#map-zoom")).toHaveText("1,5×")
  await page.click(key("fit"))
  const f = await api("frame", { id })
  const b = await page.locator("#world-map").boundingBox(),
    scale = Math.min(b.width, b.height) / 96
  const pos = f.people[0][1]
  await page.mouse.click(
    b.x + b.width / 2 + ((pos % 96) + 0.5 - 48) * scale,
    b.y + b.height / 2 + (Math.floor(pos / 96) + 0.5 - 48) * scale,
  )
  await expect(page.locator(".person-head")).toBeVisible()
  await page.click(key("follow"))
  await expect(page.locator(key("follow"))).toContainText("lösen")
  await page.click('[data-section="decisions"] summary')
  await expect(page.locator('[data-section="decisions"]')).toContainText("Antrieb")
  await page.click(key("biography"))
  await expect(page.locator(key("without-person"))).toContainText("Person #")
  await page.click(key("without-person"))
  await expect(page.locator(".report")).toContainText("Tagesbericht")
  await page.click(key("oldest"))
  await expect(page.locator(key("oldest"))).toHaveClass(/primary/)
  await page.fill("#jump-hour", "17")
  await page.click(key("jump-hour"))
  await expect(page.locator("#only-period")).toBeChecked()
  await expect(page.locator(".report")).toContainText("h 24")
  await page.uncheck("#only-period")
  await page.click(key("latest"))
  await page.click('[data-value="year"]')
  await expect(page.locator(".report")).toContainText("Jahresbericht")
  await page.click('[data-value="century"]')
  await expect(page.locator(".report")).toContainText("Jahrhundertbericht")
  await expect(page.locator(".event").first()).toBeVisible()
  await page.click(tab("research"))
  for (const format of ["json", "csv"]) {
    const download = page.waitForEvent("download")
    await page.click(key(format))
    expect((await download).suggestedFilename()).toMatch(new RegExp(format + "$"))
  }
  await page.click(tab("saves"))
  await expect(page.locator(".panel")).toContainText("Automatisch")
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator(".saveitem").first()).toBeVisible()
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390)
  await page.locator(".utilities " + key("panel")).click()
  await expect(page.locator(".inspector")).toBeHidden()
  await page.click(".map-footer " + key("residents"))
  await expect(page.locator(".resident").first()).toBeVisible()
  expect(errors).toEqual([])
})
test("Schnittstelle weist fremde Ursprünge, falsche Felder und Schreibzugriffe aufs Archiv zurück", async () => {
  const res = await fetch(base + "api", {
    method: "POST",
    headers: { Origin: "https://example.invalid", "X-Genesis": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ op: "catalog" }),
  })
  expect(res.status).toBe(400)
  await expect(api("create", { name: "Bad", config: { size: 0 } })).rejects.toThrow()
  await expect(api("create", { name: "Bad", config: { nonsense: 1 } })).rejects.toThrow()
  const { id } = await api("create", { name: "Leer", config: { size: 32, population: 0 } })
  await api("archive", { id, archived: true })
  await expect(api("step", { id })).rejects.toThrow()
})

test("Lokale Vorschau erlaubt nur eine Welt, bleibt schreibgeschützt und ist widerrufbar", async ({
  page,
  context,
}) => {
  const { id } = await api("create", {
    name: "Überblick",
    config: { size: 64, population: 40, seed: "342" },
  })
  const other = await api("create", { name: "Privat", config: { size: 32, population: 1 } })
  await page.goto(base + "#world/" + id)
  await page.click(".utilities " + key("mobile"))
  await page.selectOption("#address", "127.0.0.1")
  await page.click("dialog button[type=submit]")
  const url = new URL(await page.locator(".address-link").getAttribute("href"))
  expect(url.hostname).toBe("127.0.0.1")
  const listening = () =>
    new Promise((resolve, reject) => {
      const client = createConnection({ port: Number(url.port), host: url.hostname })
      client.once("connect", () => {
        client.destroy()
        resolve(true)
      })
      client.once("error", (e) => {
        if (e.code === "ECONNREFUSED") resolve(false)
        else reject(e)
      })
    })
  expect(await listening()).toBe(true)
  const token = url.hash.split("/")[2]
  expect(token).toMatch(/^[a-f0-9]{48}$/)
  const guest = await context.newPage()
  await guest.setViewportSize({ width: 390, height: 844 })
  await guest.goto(url.href)
  await expect(guest.locator(".live-guest")).toContainText("Nur lesen")
  await expect(guest.locator(".guest-title")).toContainText("Überblick")
  await expect(guest.locator("#switch")).toHaveCount(0)
  await expect(guest.locator(key("save"))).toBeHidden()
  await expect(guest.locator(key("mobile"))).toBeHidden()
  await expect(guest.locator(tab("saves"))).toBeHidden()
  expect(await guest.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await guest.locator(".map-footer " + key("residents")).click()
  await guest.locator(".resident").first().click()
  await expect(guest.locator(".person-head")).toBeVisible()
  const query = (body, k = token, path = "api") =>
    fetch(url.origin + "/" + path, {
      method: "POST",
      headers: { "X-Genesis": "1", "X-Genesis-Key": k, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  expect((await (await query({ op: "catalog" })).json()).worlds.map((w) => w.id)).toEqual([id])
  for (const request of [
    { op: "frame", id: other.id },
    { op: "step", id },
    { op: "export", id, format: "json" },
    { op: "saves", id },
    { op: "stop" },
  ]) {
    expect((await query(request)).ok).toBe(false)
  }
  expect((await query({ op: "catalog" }, "")).ok).toBe(false)
  expect((await query({ op: "status", id }, token, "phone")).ok).toBe(false)
  await api("step", { id })
  expect((await (await query({ op: "frame", id })).json()).time.tick).toEqual(1)
  await guest.close()
  const stopped = page.waitForResponse(
    (r) => r.url() === base + "phone" && r.request().postDataJSON().op === "stop",
  )
  await page.click("dialog button[type=submit]")
  await expect(page.locator("dialog")).toBeHidden()
  const response = await stopped
  expect(response.ok()).toBe(true)
  expect((await response.json()).current).toBeNull()
  // The token is revoked synchronously, the listener exits its receive loop
  // separately. Require a refused fresh connection before checking the old URL.
  await expect.poll(listening).toBe(false)
  const denied = await page.request
    .post(url.origin + "/api", {
      headers: { "X-Genesis": "1", "X-Genesis-Key": token },
      data: { op: "catalog" },
      timeout: 6000,
    })
    .then(
      (r) => r.status() >= 400 && r.status() < 500,
      (e) => {
        if (!/ECONNREFUSED|ECONNRESET|socket hang up/.test(e.message)) throw e
        return true
      },
    )
  expect(denied).toBe(true)
  expect((await api("frame", { id: other.id })).time.tick).toEqual(0)
})

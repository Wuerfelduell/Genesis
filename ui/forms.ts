import { api, byId, esc, qs, traits, date } from "./model"
import type { Config, WorldRow, Params } from "./model"
import { btn, icon } from "./icons"
const modal = byId<HTMLDialogElement>("modal")
let hideTimer: number
export function toast(text: string, error = false) {
  const el = byId("toast")
  el.innerHTML = icon(error ? "TriangleAlert" : "Check") + `<span>${esc(text)}</span>`
  el.className = error ? "show error" : "show"
  clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => (el.className = ""), error ? 7500 : 3000)
}
export function problem(e: unknown) {
  toast(e instanceof Error ? e.message : "Aktion fehlgeschlagen", true)
}
let busy = false
function dialog(
  title: string,
  body: string,
  submit: string,
  handler: (d: FormData) => Promise<void>,
  type = "",
) {
  modal.className = type
  modal.innerHTML = `<form><header><h2 id="modal-title">${title}</h2>${btn("dismiss", "X", "Schließen")}</header>
 <main>${body}<div class="warning" id="form-error" role="alert"></div></main>
 <footer><button type="button" class="ghost" data-act="dismiss">Abbrechen</button><button type="submit" class="primary">${submit}${icon("ArrowRight", 17)}</button></footer></form>`
  const form = qs<HTMLFormElement>("form", modal)
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    const info = byId("form-error"),
      submitButton = qs<HTMLButtonElement>('[type="submit"]', form)
    info.textContent = ""
    busy = true
    submitButton.disabled = true
    submitButton.classList.add("busy")
    try {
      await handler(new FormData(form))
      modal.close()
    } catch (e) {
      info.textContent = e instanceof Error ? e.message : "Aktion fehlgeschlagen"
      info.scrollIntoView({ block: "nearest" })
    } finally {
      busy = false
      submitButton.disabled = false
      submitButton.classList.remove("busy")
    }
  }
  modal.oncancel = (e) => {
    if (busy) e.preventDefault()
  }
  modal.querySelectorAll<HTMLButtonElement>('[data-act="dismiss"]').forEach(
    (el) =>
      (el.onclick = () => {
        if (!busy) modal.close()
      }),
  )
  modal.showModal()
}
type Numeric = [key: keyof Config, label: string, min: number, max: number, step?: number]
const climate: Numeric[] = [
  ["resources", "Ressourcenfaktor", 0, 4, 0.01],
  ["rainfall", "Niederschlagsfaktor", 0, 4, 0.01],
  ["climate", "Temperaturänderung (°C)", -45, 45, 0.1],
]
const simulation: Numeric[] = [
  ["memory", "Gedächtnisfaktor", 0, 3, 0.01],
  ["learning", "Lernfaktor", 0, 3, 0.01],
  ["inheritance", "Vererbungsanteil", 0, 1, 0.01],
  ["mutation", "Variation", 0, 0.5, 0.01],
  ["vision", "Sicht (Felder)", 0, 40],
  ["hearing", "Gehör (Felder)", 0, 40],
  ["planning", "Planung (Stunden)", 0, 96],
  ["autosave", "Autospeichern alle … h", 1, 1000000],
]
const initial: Numeric[] = [
  ["size", "Kantenlänge", 32, 2048],
  ["population", "Startbevölkerung", 0, 8388608],
  ["days_per_year", "Tage pro Jahr", 4, 366],
  ["shore_bias", "Startanteil in Ufernähe", 0, 1, 0.01],
]
function inputs(list: Numeric[], c: Config) {
  return list
    .map(
      ([key, label, min, max, step = 1]) =>
        `<label>${label}<input required type="number" name="${key}" min="${min}" max="${max}" step="${step < 1 ? "any" : step}" value="${esc(c[key])}"></label>`,
    )
    .join("")
}
function params(c: Config) {
  return `<details class="config"><summary>${icon("Leaf")} Klima und Ressourcen</summary><div class="fields">${inputs(climate, c)}</div></details>
 <details class="config"><summary>${icon("SlidersHorizontal")} Wahrnehmung, Lernen und Zeit</summary><div class="fields">${inputs(simulation, c)}</div></details>
 <label class="check"><input name="communication" type="checkbox" ${c.communication ? "checked" : ""}>Strukturierte Kommunikation</label>`
}
const named = (name: string) =>
  `<label class="grow">Weltname<input id="world-name" name="name" value="${esc(name)}" required maxlength="80" autocomplete="off"></label>`
function fields(data: FormData, list: Numeric[]) {
  const result: Params = { communication: data.has("communication") }
  for (const [key] of list) result[key] = Number(data.get(key))
  return result
}
function ranges(c: Config) {
  return Object.entries(c.ranges)
    .map(([key, [lo, hi]]) => {
      const [min, max] = (
        { age: [0, 120], temperature: [30, 43], speed: [0.1, 3], lifespan: [1, 150] } as Record<
          string,
          number[]
        >
      )[key] ?? [0, 1]
      const input = (side: string, value: number) =>
        `<input type="number" required min="${min}" max="${max}" step="any" name="${side}-${key}" aria-label="${traits[key]} ${side}" value="${value}">`
      return `<div class="range"><span>${traits[key]}</span>${input("von", lo)}${input("bis", hi)}</div>`
    })
    .join("")
}
export function createDialog(c: Config, done: (id: number) => Promise<void>) {
  dialog(
    "Neue Welt",
    `<div class="fields">
 ${named("")}
 <label>Seed<div class="inline"><input name="seed" id="seed" required pattern="[0-9]{1,20}" title="Positive ganze Zahl oder null" inputmode="numeric" value="${c.seed}">${btn("shuffle", "Shuffle", "Seed auslosen")}</div></label>
 ${inputs(initial, c)}</div>${params(c)}
 <details class="config"><summary>${icon("UsersRound")} Eigenschaften der Gründer</summary>
 <p class="muted small">Gleichverteilung innerhalb der Grenzen. Identische Werte setzen eine Eigenschaft fest.</p>
 <div class="range micro"><span>Merkmal</span><span>Von</span><span>Bis</span></div>${ranges(c)}</details>
 <p class="note">Die Welt startet pausiert. Alle Daten bleiben auf diesem Gerät. Große Karten und viele Personen erhöhen Zeit- und Speicherbedarf.</p>`,
    "Welt erstellen",
    async (d) => {
      const custom: Record<string, number[]> = {}
      for (const key of Object.keys(c.ranges)) {
        const a = Number(d.get("von-" + key)),
          b = Number(d.get("bis-" + key))
        if (a > b) throw Error(traits[key] + " – untere Grenze liegt über der oberen.")
        custom[key] = [a, b]
      }
      const config = {
        ...fields(d, [...initial, ...simulation, ...climate]),
        seed: d.get("seed"),
        ranges: custom,
        arithmetic: c.arithmetic,
      }
      const { id } = await api<{ id: number }>("create", { name: d.get("name"), config })
      await done(id)
    },
    "wide",
  )
  qs<HTMLButtonElement>('[data-act="shuffle"]', modal).onclick = () =>
    (byId<HTMLInputElement>("seed").value = String(crypto.getRandomValues(new Uint32Array(1))[0]))
  byId("world-name").focus()
}
export function branchDialog(
  w: WorldRow,
  save: number | null,
  tick: number,
  done: (id: number) => Promise<void>,
) {
  const copy = save === null
  dialog(
    copy ? "Welt duplizieren" : "Speicherstand verzweigen",
    `<p class="note">${esc(w.name)} · ${copy ? "Aktueller Stand bei Bestätigung" : date(tick, w.config)} · Seed ${w.seed}</p>
  ${named(w.name.slice(0, 63) + (copy ? " – Kopie" : " – Zweig"))}
  <p>Der neue Verlauf ist unabhängig und startet pausiert. Änderungen gelten ab der Verzweigung und erscheinen in der Chronik.</p>
  ${params(w.config)}`,
    copy ? "Duplizieren" : "Zweig erstellen",
    async (d) => {
      const values = fields(d, [...simulation, ...climate])
      const changes = Object.fromEntries(
        Object.entries(values).filter(([k, v]) => w.config[k as keyof Config] !== v),
      )
      const { id } = await api<{ id: number }>("branch", {
        id: w.id,
        save,
        name: d.get("name"),
        changes,
      })
      await done(id)
    },
    "wide",
  )
}
export function nameDialog(w: WorldRow, rename: boolean, done: () => Promise<void>) {
  dialog(
    rename ? "Welt umbenennen" : "Momentaufnahme speichern",
    rename
      ? named(w.name)
      : `<label>Bezeichnung<input name="name" required maxlength="80" value="${date(w.summary.tick, w.config)}"></label><p class="note">Manuelle Speicherstände bleiben erhalten. Sie lassen sich jederzeit in eigenen Zweigen fortsetzen.</p>`,
    "Speichern",
    async (d) => {
      const key = rename ? "name" : "label"
      await api(rename ? "rename" : "save", { id: w.id, [key]: d.get("name") })
      toast(rename ? "Name geändert" : "Momentaufnahme gespeichert")
      await done()
    },
  )
  qs<HTMLInputElement>("input", modal).select()
}
export function confirmDialog(
  title: string,
  info: string,
  submit: string,
  callback: () => Promise<void>,
) {
  dialog(title, `<p>${esc(info)}</p>`, submit, callback)
}

type Access = {
  addresses: string[]
  current: null | { url: string; code: string[]; seconds: number; address: string }
}
async function localAccess(id: number, op: string, address?: string): Promise<Access> {
  const response = await fetch("/phone", {
    method: "POST",
    headers: { "X-Genesis": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ id, op, address }),
  })
  const info = await response.json()
  if (!response.ok) throw Error(info.error || "Handyansicht nicht verfügbar")
  return info
}
export async function shareDialog(w: WorldRow) {
  const draw = (access: Access) => {
    const open = access.current
    const addresses = access.addresses.sort(
      (a, b) => Number(a === "127.0.0.1") - Number(b === "127.0.0.1"),
    )
    modal.className = "share"
    modal.innerHTML = `<form>
    <header><h2 id="modal-title">Am Handy beobachten</h2>${btn("dismiss", "X", "Schließen")}</header>
    <main>
     <p><b>${esc(w.name)}</b> · Nur diese Welt wird zum Lesen freigegeben.</p>
     ${
       open
         ? `<canvas id="qr" aria-label="QR-Code zum Öffnen der Welt"></canvas>
      <p>${open.address === "127.0.0.1" ? "Test auf diesem Computer." : "Verbinde das Handy mit demselben WLAN und scanne den Code."} Gültig für noch etwa ${Math.ceil(open.seconds / 60)} Minuten.</p>
      <div class="inline"><a class="address-link" href="${esc(open.url)}" target="_blank" rel="noreferrer">${esc(open.url)}</a>${btn("clipboard", "Copy", "Leselink kopieren")}</div>
      <p class="note">Das Schließen dieses Fensters lässt die Freigabe bestehen. Zum Widerrufen das Handy-Symbol erneut öffnen.</p>`
         : `<label>Adresse dieses Computers<select id="address">${addresses.map((a) => `<option value="${esc(a)}">${a === "127.0.0.1" ? "Nur auf diesem Computer testen" : esc(a)}</option>`).join("")}</select></label>
       ${addresses.length === 1 ? "<p>Keine private IPv4-Adresse gefunden. Verbinde den Computer mit dem WLAN.</p>" : ""}
       <p>Die Freigabe endet nach zwei Stunden oder beim Beenden von GENESIS. Alle mit dem Link im selben Teilnetz können die Welt sehen. Die Verbindung ist unverschlüsselt. Nutze sie nur in einem vertrauten Netz.</p>`
     }
     <div id="form-error" class="warning" role="alert"></div>
    </main>
    <footer><button type="button" class="ghost" data-act="dismiss">Schließen</button><button type="submit" class="${open ? "secondary" : "primary"}">${open ? "Freigabe beenden" : "Leselink erstellen"}</button></footer>
    </form>`
    modal.oncancel = null
    modal
      .querySelectorAll<HTMLButtonElement>('[data-act="dismiss"]')
      .forEach((b) => (b.onclick = () => modal.close()))
    if (open) {
      const canvas = byId<HTMLCanvasElement>("qr"),
        scale = 6
      canvas.width = canvas.height = (open.code.length + 8) * scale
      const g = canvas.getContext("2d")!
      g.fillStyle = "#fff"
      g.fillRect(0, 0, canvas.width, canvas.height)
      g.fillStyle = "#081414"
      open.code.forEach((row, y) =>
        [...row].forEach((value, x) => {
          if (value === "1") g.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale)
        }),
      )
      qs<HTMLButtonElement>('[data-act="clipboard"]', modal).onclick = () =>
        navigator.clipboard
          .writeText(open.url)
          .then(() => toast("Link kopiert"))
          .catch(problem)
    }
    const form = qs<HTMLFormElement>("form", modal)
    form.onsubmit = async (e) => {
      e.preventDefault()
      const b = qs<HTMLButtonElement>('button[type="submit"]', form)
      b.disabled = true
      try {
        const result = await localAccess(
          w.id,
          open ? "stop" : "start",
          open ? undefined : byId<HTMLSelectElement>("address").value,
        )
        if (open) {
          modal.close()
          toast("Freigabe beendet")
        } else draw(result)
      } catch (e) {
        byId("form-error").textContent = e instanceof Error ? e.message : "Freigabe fehlgeschlagen"
      } finally {
        b.disabled = false
      }
    }
  }
  draw(await localAccess(w.id, "status"))
  modal.showModal()
}

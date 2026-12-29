/** Exchange a reproducible procedure, never a foreign binary memory image.
 * All gains, deaths and relationships are computed again by the local engine.
 * The current branch's named saves and exact model clock are re-created. */
import { api, byId, esc, num, qs } from "./model"
import type { WorldRow, Catalog, Config, Params, Save } from "./model"
import { icon, btn } from "./icons"
import { toast, problem } from "./forms"

interface Receipt {
  hash: string
  tick: number
  model: string
  events: number
}
type Change = { tick: number; changes: Params }
type Mark = { tick: number; label: string }
export interface Program extends Receipt {
  format: "genesis-replay-1"
  name: string
  initial: Config
  forks: Change[]
  marks: Mark[]
}
const fields = [
  "resources",
  "climate",
  "rainfall",
  "memory",
  "communication",
  "learning",
  "inheritance",
  "mutation",
  "vision",
  "hearing",
  "planning",
  "autosave",
] as const
const fingerprint = (id: number) => api<Receipt>("fingerprint", { id })

export async function exportWorld(world: WorldRow) {
  const receipt = await fingerprint(world.id)
  const catalog = await api<Catalog>("catalog")
  const worlds = new Map(catalog.worlds.map((w) => [w.id, w]))
  let current = worlds.get(world.id)
  if (!current) throw Error("Welt fehlt.")
  const forks: Change[] = []
  const visited = new Set<number>()
  while (current.parent !== null) {
    const parent = worlds.get(current.parent)
    if (!parent || current.fork_tick === null || visited.has(current.id))
      throw Error("Herkunft nicht vollständig.")
    visited.add(current.id)
    const changes: Params = {}
    for (const field of fields)
      if (parent.config[field] !== current.config[field]) changes[field] = current.config[field]
    forks.push({ tick: current.fork_tick, changes })
    current = parent
  }
  const saves = await api<Save[]>("saves", { id: world.id })
  const marks = saves
    .filter((s) => s.kind === "manual" && s.tick <= receipt.tick)
    .reverse()
    .map(({ label, tick }) => ({ label, tick }))
  const initial: Config = {
    ...current.config,
    seed: current.seed,
    arithmetic: current.config.arithmetic ?? "native",
  }
  const program: Program = {
    format: "genesis-replay-1",
    name: world.name,
    initial,
    forks: forks.reverse(),
    marks,
    ...receipt,
  }
  const blob = new Blob([JSON.stringify(program, null, 2)], { type: "application/json" })
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = `genesis-${current.seed}-h${receipt.tick}.genesis.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  toast("Übertragungsdatei erzeugt · h " + num(receipt.tick))
}
const whole = (v: unknown) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0
const validText = (v: unknown) =>
  typeof v === "string" && v.trim().length > 0 && [...v].length <= 80 && !/[\x00-\x1f]/.test(v)
function parse(text: string): Program {
  let p: Program
  try {
    p = JSON.parse(text)
  } catch {
    throw Error("Die Datei enthält kein gültiges JSON.")
  }
  if (
    p?.format !== "genesis-replay-1" ||
    !p.initial ||
    !Array.isArray(p.marks) ||
    !Array.isArray(p.forks) ||
    !validText(p.name) ||
    !whole(p.events) ||
    !whole(p.tick) ||
    typeof p.hash !== "string" ||
    !/^[a-f0-9]{64}$/.test(p.hash)
  )
    throw Error("Bitte eine .genesis.json aus den Speicherständen auswählen.")
  const c = p.initial
  const arithmetic =
    p.model === "genesis-0.1.1" ? "portable" : p.model === "genesis-0.1.0" ? "native" : null
  if (!arithmetic || c.arithmetic !== arithmetic) throw Error("Rechenmodell nicht unterstützt.")
  if (typeof c.seed !== "string" || !/^\d{1,20}$/.test(c.seed) || !whole(c.size) || !whole(c.population))
    throw Error("Ungültige Anfangswerte.")
  let prev = 0
  for (const change of p.forks) {
    if (
      !change ||
      !whole(change.tick) ||
      change.tick < prev ||
      change.tick > p.tick ||
      !change.changes ||
      typeof change.changes !== "object" ||
      Array.isArray(change.changes) ||
      Object.keys(change.changes).some((k) => !fields.some((f) => f === k))
    )
      throw Error("Ungültiger Eingriff.")
    prev = change.tick
  }
  for (const mark of p.marks) {
    if (!mark || !validText(mark.label) || !whole(mark.tick) || mark.tick < prev || mark.tick > p.tick)
      throw Error("Ungültige Momentaufnahme.")
    prev = mark.tick
  }
  return p
}

async function replay(p: Program, name: string, aborted: () => boolean) {
  let id = (await api<{ id: number }>("create", { name: "Übertragung · in Arbeit", config: p.initial }))
    .id
  let tick = 0
  const progress = byId<HTMLProgressElement>("transfer-progress")
  const detail = byId("transfer-state")
  const check = () => {
    if (aborted()) throw Error("Übertragung angehalten. Der bisherige Prüflauf bleibt im Archiv.")
  }
  const run = async (to: number) => {
    while (tick < to) {
      check()
      const hours = Math.min(
        to - tick,
        128,
        Math.max(1, Math.floor(24000 / Math.max(1, p.initial.population))),
      )
      const next = await api<{ tick: number }>("advance", { id, from: tick, hours })
      if (next.tick !== tick + hours) throw Error("Abweichende Modellstunde.")
      tick = next.tick
      progress.value = tick
      detail.textContent = `${num(tick)} von ${num(p.tick)} Stunden`
    }
    check()
  }
  try {
    for (const fork of p.forks) {
      await run(fork.tick)
      const source = id
      await api("archive", { id: source, archived: true })
      await api("rename", { id: source, name: "Übertragung · Ausgangswelt bis h " + tick })
      id = (
        await api<{ id: number }>("branch", {
          id: source,
          name: "Übertragung · in Arbeit",
          changes: fork.changes,
        })
      ).id
    }
    for (const mark of p.marks) {
      await run(mark.tick)
      await api("save", { id, label: mark.label })
    }
    await run(p.tick)
    await api("speed", { id, speed: 0 })
    const actual = await fingerprint(id)
    if (
      actual.hash !== p.hash ||
      actual.tick !== p.tick ||
      actual.model !== p.model ||
      actual.events !== p.events
    ) {
      throw Error(
        "Der nachgerechnete Stand weicht von der Quelle ab. Der ungeprüfte Verlauf liegt im Archiv. Die Quelldatei bleibt unverändert.",
      )
    }
    await api("rename", { id, name })
    return id
  } catch (e) {
    await api("rename", { id, name: "Unvollständige Übertragung · h " + tick }).catch(() => {})
    await api("archive", { id, archived: true }).catch(() => {})
    throw e
  }
}
export function importDialog(
  done: (id: number) => Promise<void>,
  study?: { program: Program; alive: number },
) {
  const modal = byId<HTMLDialogElement>("modal")
  modal.className = "transfer"
  modal.innerHTML = `<form>
  <header><h2 id="modal-title">${study ? "Fallstudie E01" : "Welt einlesen"}</h2>${btn("dismiss", "X", "Schließen")}</header>
  <main>
  <div ${study ? "hidden" : ""}>
  <p>Wähle die Datei aus <b>Stände → Welt übertragen</b>. GENESIS berechnet den Verlauf auf diesem Gerät neu und prüft das Ergebnis. Deine vorhandenen Welten bleiben erhalten.</p>
  <label class="picker-file">Übertragungsdatei
   <span class="button secondary">${icon("FileText", 17)}<span id="transfer-filename">Datei auswählen</span></span>
   <input ${study ? "" : "required"} type="file" id="transfer-file" accept=".json,application/json">
  </label></div>
  <div id="transfer-preview"></div>
  <div id="transfer-running" hidden><label id="transfer-state" for="transfer-progress">Welt wird erzeugt …</label>
    <progress id="transfer-progress" value="0" max="1"></progress></div>
  <div class="warning" id="form-error" role="alert"></div>
  </main>
  <footer><button type="button" class="ghost" data-act="dismiss">Abbrechen</button><button type="submit" class="primary" disabled>Nachrechnen ${icon("ArrowRight", 17)}</button></footer>
 </form>`
  const picker = byId<HTMLInputElement>("transfer-file"),
    preview = byId("transfer-preview")
  const submit = qs<HTMLButtonElement>('[type="submit"]', modal)
  const running = byId("transfer-running"),
    info = byId("form-error")
  let selected: Program | undefined,
    busy = false,
    cancel = false
  if (study) {
    const { program: p, alive } = study
    selected = p
    preview.innerHTML = `<p><b>Seed 42 · Stunde ${num(p.tick)}</b><br>${num(alive)} Menschen im geprüften Verlauf</p>
    <p>GENESIS rechnet diesen Abschnitt auf deinem Gerät nach und vergleicht den Zustand mit der Wiederholung in Modell 0.1.1. Du erhältst eine eigene, pausierte Welt.</p>
    ${p.tick === 34 ? "<p>Die Karte öffnet sich bei Person #18. Untersuche ihren Durst und die letzte Entscheidung vor dem nächsten Schritt.</p>" : ""}
    <label>Name der Kopie<input id="import-name" required maxlength="80" value="${esc(p.name)}"></label>
    <p class="note">${p.tick > 1152 ? "Dieser lange Verlauf kann mehrere Minuten dauern und viel Speicher belegen. " : ""}Lass den Tab geöffnet. Vorhandene Welten bleiben erhalten.</p>`
    submit.disabled = false
  }
  const quit = () => {
    if (busy) {
      cancel = true
      byId("transfer-state").textContent = "Wird angehalten …"
    } else modal.close()
  }
  modal.oncancel = (e) => {
    e.preventDefault()
    quit()
  }
  modal.querySelectorAll<HTMLButtonElement>('[data-act="dismiss"]').forEach((el) => (el.onclick = quit))
  picker.onchange = async () => {
    const file = picker.files?.[0]
    byId("transfer-filename").textContent = file?.name || "Datei auswählen"
    preview.textContent = ""
    info.textContent = ""
    submit.disabled = true
    selected = undefined
    if (!file) return
    try {
      const p = parse(await file.text())
      if (!modal.open || file !== picker.files?.[0]) return
      selected = p
      preview.innerHTML = `<label>Neuer Weltname<input id="import-name" required maxlength="80" value="${esc(p.name.slice(0, 66))} – Import"></label>
       <p>Seed ${esc(p.initial.seed)} · ${num(p.initial.population)} ${p.initial.population === 1 ? "Person" : "Personen"} · ${num(p.initial.size)}² Felder</p>
       <p>${num(p.tick)} ${p.tick === 1 ? "Stunde" : "Stunden"} · ${num(p.forks.length)} ${p.forks.length === 1 ? "Abzweig" : "Abzweige"} · ${num(p.marks.length)} ${p.marks.length === 1 ? "manueller Stand" : "manuelle Stände"}</p>
       <p class="note">${esc(p.model)} · Nur eigene, vertrauenswürdige Dateien verwenden. Lange Verläufe können einige Minuten dauern. Der Tab muss offen bleiben. Vorherige Zweige werden bis zur Verzweigung im Archiv gespeichert.</p>
       ${p.initial.arithmetic === "native" ? '<p class="warning">Dieses ältere Modell kann auf anderen Plattformen anders runden. Abweichungen werden gemeldet.</p>' : ""}`
      submit.disabled = false
    } catch (e) {
      if (file === picker.files?.[0])
        info.textContent = e instanceof Error ? e.message : "Ungültige Datei."
    }
  }
  qs<HTMLFormElement>("form", modal).onsubmit = async (e) => {
    e.preventDefault()
    if (!selected || busy) return
    const name = byId<HTMLInputElement>("import-name")
    if (!validText(name.value)) {
      info.textContent = "Bitte einen Namen eingeben."
      return
    }
    const program = selected
    busy = picker.disabled = name.disabled = submit.disabled = true
    cancel = false
    info.textContent = ""
    running.hidden = false
    byId<HTMLProgressElement>("transfer-progress").max = Math.max(1, program.tick)
    try {
      const id = await replay(program, name.value, () => cancel)
      modal.close()
      toast("Verlauf geprüft · h " + num(program.tick))
      await done(id)
    } catch (error) {
      info.textContent = error instanceof Error ? error.message : "Übertragung fehlgeschlagen."
      if (!modal.open) problem(error)
    } finally {
      busy = picker.disabled = name.disabled = submit.disabled = false
      running.hidden = true
    }
  }
  modal.showModal()
  if (study) submit.focus({ preventScroll: true })
}

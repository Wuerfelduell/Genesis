import { paintDetails } from "./details"
import { Camera, terrain, biomes } from "./terrain"
import { actions, coord, num, byId, hints, raster, layers } from "./model"
import type { WorldRow, Dot, Frame } from "./model"

const activityGroups: [string, string, string[]][] = [
  ["#fff3d4", "Beobachten & bewegen", ["Observe", "Explore", "Approach", "Follow", "Avoid"]],
  ["#80dcff", "Wasser", ["Drink", "TravelWater"]],
  ["#e0f497", "Nahrung", ["Harvest", "Eat", "TravelFood"]],
  ["#c2baf4", "Ruhen", ["Rest"]],
  [
    "#fbc484",
    "Material & Werkzeuge",
    ["Gather", "Drop", "Split", "Join", "Stack", "Heat", "Shape", "Work", "Use"],
  ],
  [
    "#82ffdb",
    "Kontakt & gemeinsame Ernte",
    ["Cooperate", "Share", "Give", "Exchange", "Inform", "Ask", "Help", "Offer", "Refuse", "Warn"],
  ],
  ["#ffacde", "Betreuung & Fortpflanzung", ["Care", "Reproduce"]],
  ["#ff8e7c", "Konflikt", ["Attack", "Take", "Threaten", "Defend"]],
]
const colors: Record<string, string> = Object.fromEntries(
  activityGroups.flatMap(([color, , list]) => list.map((key) => [key, color])),
)
const swatch = (c: string, label: string) => `<span><i style="background:${c}"></i>${label}</span>`
function legend(v: string, data: number[][] | null) {
  const intro = `<h3>${layers[v]}</h3><p>${hints[v]}</p>`
  if (v === "land")
    return (
      intro +
      `<div class="key-list">${activityGroups.map(([c, l]) => swatch(c, l)).join("")}</div>
 <p>Rot überlagert die Tätigkeitsfarbe bei Gesundheit unter 30 %. Kleinere Symbole markieren Kinder unter fünf Jahren.</p>
 <p>Im Nahbereich stehen Beeren, Bäume und Steine für Stichproben der Vorräte. Ein Klick aufs Feld zeigt die genauen Werte.</p>`
    )
  if (v === "ties" || v === "trust")
    return (
      intro +
      `<div class="key-list">${v === "ties" ? swatch("#a0d8ff", "Kontakt") : [swatch("#6eeabe", "Positiv"), swatch("#ff8b79", "Negativ"), swatch("#9ea4a0", "Neutral")].join("")}</div>
 <p>Linien beginnen bei der Person, die sich an den Kontakt erinnert. Pfeile zeigen bei ausreichendem Abstand zur anderen Person. Breite und Richtung können sich unterscheiden.</p><p>${num(data?.length ?? 0)} gespeicherte Beziehungen zwischen Lebenden. Bei gleichem Ort können sich Linien überlagern.</p>`
    )
  if (v === "water")
    return (
      intro +
      `<div class="key-list">${swatch("#45dff9", "Trinkbares Wasser")}</div><p>Trinken ist vom direkt angrenzenden Land aus möglich, auch diagonal. Meerwasser zählt nicht.</p>`
    )
  const red = ["conflicts", "mortality"].includes(v)
  const range = v === "food" ? "#223842,#ecca61" : red ? "#ad8d3c,#ff4a42" : "#319a9f,#ffe561"
  let max = 0
  for (const [, value] of data ?? []) max = Math.max(value, max)
  if (!max && v !== "food") return intro + "<p>Noch kein positiver Messwert in dieser Ansicht.</p>"
  return (
    intro +
    `<div class="key-ramp" style="background:linear-gradient(90deg,${range})"></div><div class="row"><small>0</small><small>${v === "food" ? "≥ 140 Rastereinheiten" : num(max)}</small></div>
 <p>${v === "food" ? "Lineare Färbung des Pflanzenvorrats. Die Ansicht zeigt die letzte Geländeaufnahme." : "Logarithmische Skala relativ zum aktuellen Höchstwert. Bei kleinem Zoom können mehrere Felder überlappen."}</p>`
  )
}
function circle(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = "",
  width = 1,
) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}
function poly(g: CanvasRenderingContext2D, points: number[], style: string) {
  g.beginPath()
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  g.closePath()
  g.fillStyle = style
  g.fill()
}
export class WorldMap {
  camera: Camera
  layer = "land"
  selection: number | null = null
  cell: number | null = null
  follow = false
  observer: ResizeObserver
  frame: Frame | null = null
  private surface: HTMLCanvasElement | null = null
  private detailCanvas = document.createElement("canvas")
  private detailKey = ""
  private raw: Uint8Array | null = null
  private positions = new Map<number, [number, number]>()
  private old = new Map<number, number>()
  private hover: number | null = null
  private lastTime = 0
  private raf = 0
  private lastRaster = -1
  private lastPaint = 0
  private n: number
  private rasterBusy = false
  private focusOnLoad = false
  constructor(
    public canvas: HTMLCanvasElement,
    private w: WorldRow,
    private choose: (id: number | null, cell: number | null) => void,
    private onManual: () => void,
  ) {
    this.n = w.config.size
    this.camera = new Camera(
      canvas,
      this.n,
      () => this.draw(),
      (x, y) => {
        const pick = this.nearest(x, y)
        if (pick !== null) {
          this.choose(pick, null)
          return
        }
        const a = Math.floor(this.camera.px(x)),
          b = Math.floor(this.camera.py(y))
        if (a >= 0 && b >= 0 && a < this.n && b < this.n) this.choose(null, a + b * this.n)
      },
      () => {
        if (this.follow) {
          this.follow = false
          this.onManual()
        }
      },
    )
    canvas.addEventListener("pointermove", (e) => {
      if (e.buttons || !this.raw) return
      const x = Math.floor(this.camera.px(e.offsetX)),
        y = Math.floor(this.camera.py(e.offsetY))
      const status = byId("map-coords")
      if (x >= 0 && y >= 0 && x < this.n && y < this.n) {
        const p = y * this.n + x
        status.textContent = `${biomes[this.raw[p * 8]]} · ${coord(p, this.n)}`
      } else status.textContent = "Außerhalb des Rasters"
      const hover = this.nearest(e.offsetX, e.offsetY)
      if (this.hover !== hover) {
        this.hover = hover
        this.canvas.style.cursor = hover ? "pointer" : "grab"
        this.draw()
      }
    })
    canvas.addEventListener("pointerleave", () => {
      this.hover = null
      this.draw()
    })
    this.observer = new ResizeObserver(() => this.draw())
    this.observer.observe(canvas)
    this.camera.resize()
  }
  destroy() {
    this.observer.disconnect()
    cancelAnimationFrame(this.raf)
  }
  private nearest(x: number, y: number) {
    let id: number | null = null,
      dist = Math.max(9, Math.min(16, this.camera.scale * 0.45))
    for (const [key, [a, b]] of this.positions) {
      const d = Math.hypot(x - a, y - b)
      if (d < dist) {
        dist = d
        id = key
      }
    }
    return id
  }
  private paint() {
    if (!this.raw) return
    this.detailKey = ""
    this.surface = terrain(
      this.raw,
      this.n,
      this.frame?.time.seasonal || 0,
      this.w.config.climate,
      this.layer,
    )
    this.draw()
  }
  async update(f: Frame) {
    const t = performance.now()
    const prior = this.frame
    if (prior?.time.tick !== f.time.tick) {
      this.old.clear()
      if (prior && f.time.tick - prior.time.tick <= 2)
        for (const d of prior.people) this.old.set(d[0], d[1])
      this.lastTime = t
    }
    this.frame = f
    const key = byId("legend-content")
    if (key) key.innerHTML = legend(this.layer, f.layer)
    if (this.follow || this.focusOnLoad) {
      const target = f.people.find((p) => p[0] === this.selection)
      if (target) {
        this.center(target[1], this.focusOnLoad)
        this.focusOnLoad = false
      } else if (f.life?.died) {
        this.follow = false
        this.focusOnLoad = false
        this.onManual()
      }
    }
    this.draw()
    if (this.rasterBusy) return
    if (!this.raw || (f.time.tick !== this.lastRaster && (t - this.lastPaint > 1600 || !f.speed))) {
      this.rasterBusy = true
      try {
        const data = await raster("raster", { id: this.w.id })
        if (!this.canvas.isConnected) return
        this.raw = data
        this.lastRaster = f.time.tick
        this.lastPaint = t
        this.paint()
      } finally {
        this.rasterBusy = false
      }
    }
  }
  setLayer(v: string) {
    this.layer = v
    if (this.frame) this.frame.layer = null
    byId("layer-hint").textContent = hints[v]
    this.paint()
  }
  select(id: number | null, cell: number | null, zoom: boolean) {
    this.selection = id
    this.cell = cell
    this.follow = false
    this.focusOnLoad = zoom && !!id
    const dest = id ? this.frame?.people.find((p) => p[0] === id)?.[1] : cell
    if (zoom && dest != null) {
      this.center(dest, true)
      this.focusOnLoad = false
    }
    this.draw()
  }
  center(cell: number, zoom = true) {
    this.camera.cx = (cell % this.n) + 0.5
    this.camera.cy = Math.floor(cell / this.n) + 0.5
    if (zoom)
      this.camera.scale = Math.max(this.camera.scale, Math.max(17, Math.min(24, this.camera.fit * 12)))
    this.draw()
  }
  private details(g: CanvasRenderingContext2D) {
    const c = this.camera,
      n = this.n,
      s = c.scale,
      raw = this.raw!
    if (s < 8 || this.layer !== "land") return
    const key = [c.width, c.height, c.dpr, c.cx, c.cy, s].join("/")
    if (key !== this.detailKey) {
      this.detailKey = key
      const detail = this.detailCanvas
      detail.width = this.canvas.width
      detail.height = this.canvas.height
      const ctx = detail.getContext("2d")!
      ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0)
      paintDetails(ctx, c, raw, this.frame!.time.seasonal, this.w.config.climate)
    }
    g.drawImage(this.detailCanvas, 0, 0, c.width, c.height)
    for (const [p, qty, shelter] of this.frame!.ground) {
      const u = c.sx((p % n) + 0.5),
        v = c.sy(Math.floor(p / n) + 0.5)
      if (u < 0 || u > c.width || v < 0 || v > c.height) continue
      if (shelter > 0)
        for (let y = 0; y < 3; y++) {
          g.fillStyle = y % 2 ? "#b1845a" : "#80583f"
          g.fillRect(u - s * 0.36 + y * s * 0.055, v - y * s * 0.13, s * (0.7 - 0.1 * y), s * 0.13)
        }
      if (qty) circle(g, u + s * 0.21, v + s * 0.2, 2.5, "#f1bc8d", "#513d35")
    }
  }
  private overlay(g: CanvasRenderingContext2D) {
    const data = this.frame?.layer
    if (!data) return
    const c = this.camera,
      n = this.n
    g.fillStyle = "#051920a8"
    g.fillRect(0, 0, c.width, c.height)
    if (this.layer === "ties" || this.layer === "trust") {
      for (const [a, b, trust, count] of data) {
        const x = c.sx((a % n) + 0.5),
          y = c.sy(Math.floor(a / n) + 0.5),
          u = c.sx((b % n) + 0.5),
          v = c.sy(Math.floor(b / n) + 0.5)
        const tint =
          this.layer === "ties" ? "#a0d8ff" : trust > 0 ? "#6eeabe" : trust < 0 ? "#ff8b79" : "#9ea4a0"
        g.strokeStyle = tint
        g.globalAlpha = 0.6
        g.lineWidth = 0.9 + Math.min(2, Math.log2(count + 1) * 0.25)
        const dx = u - x,
          dy = v - y,
          len = Math.hypot(dx, dy) || 1
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo((x + u) / 2 - dy * 0.16, (y + v) / 2 + dx * 0.16, u, v)
        g.stroke()
        if (len > 18) {
          const a = x + dx * 0.65 - dy * 0.0728,
            b = y + dy * 0.65 + dx * 0.0728
          poly(
            g,
            [
              a + (dx * 4) / len,
              b + (dy * 4) / len,
              a - (dy * 3) / len - (dx * 3) / len,
              b + (dx * 3) / len - (dy * 3) / len,
              a + (dy * 3) / len - (dx * 3) / len,
              b - (dx * 3) / len - (dy * 3) / len,
            ],
            tint,
          )
        }
      }
      g.globalAlpha = 1
    } else {
      let max = 1
      for (const [, v] of data) max = Math.max(max, v)
      const red = ["conflicts", "mortality"].includes(this.layer)
      for (const [p, value] of data) {
        const x = c.sx((p % n) + 0.5),
          y = c.sy(Math.floor(p / n) + 0.5)
        if (!value || x < -40 || x > c.width + 40 || y < -40 || y > c.height + 40) continue
        const intensity = Math.log(1 + value) / Math.log(1 + max)
        g.globalAlpha = 0.38 + 0.6 * intensity
        g.fillStyle = red
          ? `hsl(${37 - 35 * intensity} 95% 63%)`
          : `hsl(${181 - 127 * intensity} 93% 63%)`
        if (c.scale > 5) g.fillRect(x - c.scale * 0.5, y - c.scale * 0.5, c.scale, c.scale)
        else {
          g.beginPath()
          g.arc(x, y, 1.7 + 3.1 * intensity, 0, 2 * Math.PI)
          g.fill()
        }
      }
      g.globalAlpha = 1
    }
  }
  private marker(g: CanvasRenderingContext2D, d: Dot, x: number, y: number) {
    const [id, , a, name, age, health] = d,
      s = this.camera.scale
    const selected = id === this.selection,
      over = id === this.hover
    const r = Math.min(8, Math.max(3, 2.5 + s * 0.22)) * (age < 5 ? 0.8 : 1)
    const color = health < 0.3 ? "#ff786c" : colors[a] || "#fff3d4"
    if (selected || over) {
      circle(g, x, y, r + 5, "#0a1d26ad", selected ? "#fff0a1" : "#fff", 2)
    }
    if (s < 13) circle(g, x, y, r, color, "#132c30", 1.3)
    else {
      g.fillStyle = "#17281f55"
      g.beginPath()
      g.ellipse(x, y + r * 0.91, r * 1.08, r * 0.44, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = color
      g.strokeStyle = "#102427"
      g.lineWidth = 1.6
      g.beginPath()
      g.roundRect(x - r * 0.8, y - r * 0.35, r * 1.6, r * 1.29, [6, 6, 2, 2])
      g.fill()
      g.stroke()
      circle(
        g,
        x,
        y - r * 0.65,
        r * 0.67,
        ["#ddaa79", "#b77f5c", "#805337", "#f2ca99"][id % 4],
        "#102427",
        1.5,
      )
    }
    if (selected || over || s > 29) {
      const label = `${name} · ${actions[a]}`
      g.font = "600 11px Manrope, system-ui"
      const width = g.measureText(label).width + 16
      const left = Math.max(4, Math.min(this.camera.width - width - 4, x - width / 2)),
        top = y > 45 ? y - r - 34 : y + r + 11
      g.beginPath()
      g.roundRect(left, top, width, 22, 6)
      g.fillStyle = "#07191bef"
      g.fill()
      g.fillStyle = "#f1faf6"
      g.fillText(label, left + 8, top + 15)
    }
  }
  draw() {
    cancelAnimationFrame(this.raf)
    if (!this.surface || !this.canvas.isConnected || !this.frame) return
    const c = this.camera,
      g = c.draw(this.surface),
      f = this.frame,
      n = this.n
    this.details(g)
    if (this.layer === "land") {
      const night = 1 - f.time.light
      g.fillStyle = `rgba(12,21,62,${night * 0.32})`
      g.fillRect(0, 0, c.width, c.height)
      const glow = g.createRadialGradient(
        c.width * 0.46,
        c.height * 0.48,
        c.height * 0.2,
        c.width * 0.5,
        c.height * 0.5,
        Math.max(c.width, c.height) * 0.72,
      )
      glow.addColorStop(0, "#03161b00")
      glow.addColorStop(1, "#03111b78")
      g.fillStyle = glow
      g.fillRect(0, 0, c.width, c.height)
    }
    this.overlay(g)
    if (this.cell !== null) {
      const x = c.sx((this.cell % n) + 0.5),
        y = c.sy(Math.floor(this.cell / n) + 0.5)
      circle(g, x, y, Math.max(c.scale * 0.7, 9), "#f9d07944", "#ffe4a0", 2)
    }
    const progress =
      f.speed !== 0 ? Math.min(1, (performance.now() - this.lastTime) / (f.speed === 1 ? 440 : 125)) : 1
    this.positions.clear()
    let selected: Dot | undefined, hovered: Dot | undefined
    const occupancy = new Map<number, number>(),
      seen = new Map<number, number>()
    if (c.scale > 10) for (const [, p] of f.people) occupancy.set(p, (occupancy.get(p) ?? 0) + 1)
    for (const d of f.people) {
      const [id, pos] = d,
        old = this.old.get(id) ?? pos
      let x = c.sx((old % n) * (1 - progress) + (pos % n) * progress + 0.5)
      let y = c.sy(Math.floor(old / n) * (1 - progress) + Math.floor(pos / n) * progress + 0.5)
      if (x < -22 || y < -22 || x > c.width + 22 || y > c.height + 22) continue
      // Fan out co-located residents for picking, keeping all anchors in their cell.
      const total = occupancy.get(pos) ?? 1
      if (total > 1) {
        const index = seen.get(pos) ?? 0,
          angle = (index * 2 * Math.PI) / total
        seen.set(pos, index + 1)
        const r = c.scale * (total === 2 ? 0.22 : 0.32)
        x += Math.cos(angle) * r
        y += Math.sin(angle) * r
      }
      this.positions.set(id, [x, y])
      if (id === this.selection) selected = d
      else if (id === this.hover) hovered = d
      else if (this.layer === "land" || this.layer === "ties" || this.layer === "trust")
        this.marker(g, d, x, y)
      else if (c.scale > 5) circle(g, x, y, 1.7, "#fffeee88")
    }
    if (selected) {
      const [x, y] = this.positions.get(selected[0])!
      this.marker(g, selected, x, y)
    }
    if (hovered) {
      const [x, y] = this.positions.get(hovered[0])!
      this.marker(g, hovered, x, y)
    }
    const z = byId("map-zoom")
    if (z) z.textContent = num(c.scale / c.fit, 1) + "×"
    if (progress < 1 && this.old.size) this.raf = requestAnimationFrame(() => this.draw())
  }
}

import { Camera, hash } from "./terrain"

/** Decorative sampling is stable in map coordinates. For exact quantities use
 * the cell inspector. No observer drawing consumes the world's RNG. */
type G = CanvasRenderingContext2D
function polygon(g: G, color: string, ...xy: number[]) {
  g.beginPath()
  g.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1])
  g.closePath()
  g.fillStyle = color
  g.fill()
}
function oval(g: G, x: number, y: number, w: number, h: number, fill: string) {
  g.fillStyle = fill
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  g.fill()
}
function tree(g: G, x: number, y: number, r: number, pine: boolean, frost: boolean, tint: number) {
  oval(g, x + r * 0.23, y + r * 0.24, r * 0.5, r * 0.18, "#102d3455")
  g.fillStyle = "#684938"
  g.fillRect(x - r * 0.055, y, r * 0.11, r * 0.3)
  if (pine) {
    for (let i = 0; i < 2; i++) {
      const w = r * (0.42 - i * 0.11),
        bottom = y + r * (0.08 - i * 0.31),
        top = y - r * (0.59 + i * 0.31)
      polygon(
        g,
        tint > 0.5 ? "#18473d" : "#205442",
        x,
        top,
        x + w,
        bottom,
        x,
        bottom + 0.06 * r,
        x - w,
        bottom,
      )
      polygon(
        g,
        frost && i === 1 ? "#c4ddcb" : tint > 0.5 ? "#529265" : "#74a968",
        x,
        top,
        x - w,
        bottom,
        x - w * 0.44,
        bottom - 0.085 * r,
        x,
        bottom,
      )
      polygon(g, "#397450", x, top, x + 0.17 * r, bottom - 0.085 * r, x, bottom)
    }
  } else {
    const w = r * 0.43,
      z = y - r * 0.26
    oval(g, x, z, w, w, "#265b42")
    oval(g, x - w * 0.21, z - w * 0.23, w * 0.88, w * 0.86, tint > 0.38 ? "#5c954e" : "#4d8850")
    oval(
      g,
      x - w * 0.46,
      z - w * 0.49,
      w * 0.54,
      w * 0.47,
      frost ? "#c2dcc8" : tint > 0.38 ? "#98b659" : "#7ba258",
    )
  }
}
function berries(g: G, x: number, y: number, r: number, t: number) {
  oval(g, x, y + r * 0.23, r * 1.14, r * 0.66, "#49593261")
  oval(g, x - r * 0.34, y, r * 0.72, r * 0.78, "#53763b")
  oval(g, x + r * 0.45, y + r * 0.16, r * 0.69, r * 0.68, "#385f39")
  oval(g, x + r * 0.11, y - r * 0.56, r * 0.64, r * 0.54, "#6f9845")
  oval(g, x - r * 0.45, y - r * 0.35, r * 0.45, r * 0.45, "#ffd063")
  oval(g, x + r * 0.46, y + r * 0.05, r * 0.36, r * 0.36, "#ec9141")
  if (t > 0.55) oval(g, x + r * 0.3, y - r * 0.7, r * 0.3, r * 0.3, "#ffe384")
}
function stones(g: G, x: number, y: number, s: number) {
  oval(g, x, y + s * 0.12, s * 0.48, s * 0.18, "#473f334d")
  polygon(
    g,
    "#575857",
    x - s * 0.47,
    y + s * 0.15,
    x - s * 0.23,
    y - s * 0.28,
    x + s * 0.06,
    y - s * 0.19,
    x + s * 0.23,
    y + s * 0.2,
  )
  polygon(
    g,
    "#d1cebb",
    x - s * 0.47,
    y + s * 0.15,
    x - s * 0.23,
    y - s * 0.28,
    x + s * 0.06,
    y - s * 0.19,
    x - s * 0.18,
    y + s * 0.04,
  )
  polygon(
    g,
    "#80847a",
    x - s * 0.08,
    y + s * 0.21,
    x + s * 0.14,
    y - s * 0.14,
    x + s * 0.36,
    y - s * 0.11,
    x + s * 0.49,
    y + s * 0.19,
  )
  polygon(
    g,
    "#e3dac6",
    x - s * 0.08,
    y + s * 0.21,
    x + s * 0.14,
    y - s * 0.14,
    x + s * 0.36,
    y - s * 0.11,
    x + s * 0.18,
    y + 0.04 * s,
  )
}

export function paintDetails(g: G, c: Camera, raw: Uint8Array, season: number, climate: number) {
  const n = c.n,
    s = c.scale
  const x0 = Math.max(0, Math.floor(c.px(0)) - 1),
    x1 = Math.min(n, Math.ceil(c.px(c.width)) + 1)
  const y0 = Math.max(0, Math.floor(c.py(0)) - 1),
    y1 = Math.min(n, Math.ceil(c.py(c.height)) + 1)
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const p = y * n + x,
        i = p * 8,
        b = raw[i]
      const a = hash(7 * p + 13),
        e = hash(7 * p + 14),
        t = hash(7 * p + 15),
        f = hash(7 * p + 16)
      const left = c.sx(x),
        top = c.sy(y)
      const u = left + (0.2 + a * 0.6) * s,
        v = top + (0.28 + e * 0.54) * s
      if (b <= 2) {
        const foam = Math.max(0.85, s * 0.065)
        g.fillStyle = "#dbffeb66"
        if (x && raw[i - 8] > 2) g.fillRect(left, top, foam, s + 0.4)
        if (x < n - 1 && raw[i + 8] > 2) g.fillRect(left + s - foam, top, foam, s + 0.4)
        if (y && raw[i - n * 8] > 2) g.fillRect(left, top, s + 0.4, foam)
        if (y < n - 1 && raw[i + n * 8] > 2) g.fillRect(left, top + s - foam, s + 0.4, foam)
        if (f < 0.25) {
          const w = s * (0.12 + t * 0.24)
          g.fillStyle = "#cefcf63d"
          g.fillRect(u - w / 2, v, w, Math.max(1, s * 0.026))
          if (s > 19) g.fillRect(u - w * 0.34, v + s * 0.09, w * 0.55, 1)
        }
        continue
      }
      const food = raw[i + 5],
        wood = raw[i + 6],
        stone = raw[i + 7]
      const frost = ((raw[i + 4] << 24) >> 24) + season * 10 + climate < 1
      const forest = wood >= 45 && t < Math.min(0.94, wood / 160)
      if (forest) {
        tree(g, u, v, s * (0.59 + 0.42 * f), raw[i + 1] > 130 || a > 0.46, frost, e)
      } else if (stone >= 25 && f < Math.min(0.78, stone / 85)) {
        stones(g, u, v, s * (0.42 + t * 0.43))
      } else if (t < 0.42 && s >= 11 && b !== 8) {
        const h = s * (0.08 + 0.085 * f)
        polygon(
          g,
          frost ? "#ebebdb8a" : a > 0.5 ? "#4a733c80" : "#cfdf897d",
          u - h,
          v - h * 0.64,
          u - h * 0.25,
          v - h * 0.31,
          u - h * 0.14,
          v - h * 1.56,
          u + h * 0.23,
          v - h * 0.34,
          u + h * 0.94,
          v - h * 0.82,
          u + h * 0.39,
          v,
          u - h * 0.29,
          v,
        )
      }
      if (s >= 12 && food > 8 && hash(p * 7 + 17) < Math.min(0.91, food / (s > 26 ? 165 : 315))) {
        const tx = left + (0.19 + hash(p * 7 + 18) * 0.62) * s,
          ty = top + (0.24 + hash(p * 7 + 19) * 0.57) * s
        berries(g, tx, forest ? top + 0.8 * s : ty, s * (0.083 + Math.min(food, 150) / 1900), f)
      }
    }
}

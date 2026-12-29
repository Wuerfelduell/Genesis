export const biomes = [
  "Meer",
  "See",
  "Fluss",
  "Küste",
  "Grasland",
  "Wald",
  "Gebirge",
  "Steppe",
  "Hochgebirge",
]
export const palette = [
  "#174054",
  "#3a98aa",
  "#61c0c6",
  "#d9c18c",
  "#96ae68",
  "#397858",
  "#989177",
  "#c8ae69",
  "#dfded0",
]
export type Pixel = [number, number, number]
const ramp: Pixel[] = palette.map((c) => [
  parseInt(c.slice(1, 3), 16),
  parseInt(c.slice(3, 5), 16),
  parseInt(c.slice(5, 7), 16),
])
const clamp = (x: number) => Math.max(0, Math.min(1, x))
export function hash(i: number) {
  i ^= i >>> 17
  i = Math.imul(i, 0xed5ad4bb)
  i ^= i >>> 11
  i = Math.imul(i, 0xac4c1b51)
  i ^= i >>> 15
  return (i >>> 0) / 4294967296
}
export function terrain(
  raw: Uint8Array,
  n: number,
  season = 0,
  climate = 0,
  layer = "land",
): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = n
  const ctx = canvas.getContext("2d")!,
    img = ctx.createImageData(n, n),
    d = img.data
  for (let p = 0, k = 0; p < n * n; p++, k += 8) {
    const b = raw[k],
      h = raw[k + 1],
      wet = raw[k + 3],
      temp = ((raw[k + 4] << 24) >> 24) + season * 10 + climate
    const food = raw[k + 5],
      wood = raw[k + 6],
      noise = hash(p + 750) - 0.5
    let [r, g, blue] = ramp[b]
    const x = p % n,
      y = Math.floor(p / n)
    const west = x ? raw[k - 7] : h,
      east = x < n - 1 ? raw[k + 9] : h
    const north = y ? raw[k - n * 8 + 1] : h,
      south = y < n - 1 ? raw[k + n * 8 + 1] : h
    const relief = Math.min(48, Math.max(-47, (east - west + south - north) * 1.6))
    if (b === 0) {
      const shallow = (h / 56) ** 1.35
      const tide = Math.max(north, south, east, west) > 56
      r = 16 + shallow * 14 + noise * 3
      g = 50 + shallow * 51 + noise * 4
      blue = 69 + shallow * 51 + noise * 6
      if (tide) {
        r += 42
        g += 55
        blue += 40
      }
    } else if (b < 3) {
      const gleam = 6 * Math.sin(x * 0.31 + y * 1.7) + noise * 10
      r += gleam
      g += gleam
      blue += gleam
    } else {
      const forest = clamp(wood / 125),
        grass = clamp(food / 120)
      const dry = clamp((130 - wet) / 135)
      const rock = clamp((h - 148) / 60)
      const snow = clamp((-temp + 1) / 10 + Math.max(0, h - 209) / 50)
      if (b === 4 || b === 5 || b === 7) {
        const t = forest
        r = 162 - 107 * t - 29 * grass + 37 * dry
        g = 162 - 54 * t + 22 * grass - 4 * dry
        blue = 94 - 13 * t + 15 * grass - 14 * dry
      }
      let shadow = relief * (0.67 + rock) + noise * (18 + forest * 34 + rock * 41)
      if (b === 5 && noise < -0.27 && forest > 0.4) shadow -= 18
      if (b >= 6 && h % 16 < 2) shadow -= 6
      const w = snow * (0.84 - 0.35 * forest)
      r += (230 - r) * w + shadow
      g += (237 - g) * w + shadow
      blue += (231 - blue) * w + shadow * 0.87
      if (season < -0.35 && b === 5) {
        r += -season * 14
        blue += -season * 7
      }
    }
    if (layer === "food" || layer === "water") {
      const value = layer === "food" ? clamp(food / 140) : b === 1 || b === 2 ? 1 : 0
      const v = (r + g + blue) / 5
      r = v * (1 - value) + (layer === "food" ? 236 : 69) * value
      g = (v + 9) * (1 - value) + (layer === "food" ? 202 : 223) * value
      blue = (v + 17) * (1 - value) + (layer === "food" ? 97 : 249) * value
    }
    d[p * 4] = r
    d[p * 4 + 1] = g
    d[p * 4 + 2] = blue
    d[p * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}
export class Camera {
  scale = 1
  cx = 0
  cy = 0
  fit = 1
  width = 1
  height = 1
  dpr = 1
  private moved = false
  private pointers = new Map<number, [number, number]>()
  constructor(
    public canvas: HTMLCanvasElement,
    public n: number,
    public redraw: () => void,
    public pick: (x: number, y: number) => void = () => {},
    public manual = () => {},
  ) {
    this.cx = this.cy = n / 2
    canvas.style.touchAction = "none"
    canvas.onwheel = (e) => {
      e.preventDefault()
      this.manual()
      this.zoom(Math.exp(-e.deltaY * 0.0016), e.offsetX, e.offsetY)
    }
    canvas.onpointerdown = (e) => {
      this.pointers.set(e.pointerId, [e.offsetX, e.offsetY])
      canvas.setPointerCapture(e.pointerId)
      this.moved = this.pointers.size > 1
    }
    canvas.onpointermove = (e) => {
      const prev = this.pointers.get(e.pointerId)
      if (!prev) return
      const dx = e.offsetX - prev[0],
        dy = e.offsetY - prev[1]
      if (!this.moved && Math.abs(dx) + Math.abs(dy) < 3) return
      this.moved = true
      this.manual()
      if (this.pointers.size === 2) {
        const other = Array.from(this.pointers.entries()).find(([id]) => id !== e.pointerId)![1]
        const len = Math.hypot(other[0] - prev[0], other[1] - prev[1])
        if (len > 0)
          this.zoom(
            Math.hypot(other[0] - e.offsetX, other[1] - e.offsetY) / len,
            (other[0] + e.offsetX) / 2,
            (other[1] + e.offsetY) / 2,
          )
      } else {
        this.cx -= dx / this.scale
        this.cy -= dy / this.scale
        this.redraw()
      }
      this.pointers.set(e.pointerId, [e.offsetX, e.offsetY])
    }
    canvas.onpointerup = (e) => {
      if (!this.moved && this.pointers.has(e.pointerId)) this.pick(e.offsetX, e.offsetY)
      this.pointers.delete(e.pointerId)
    }
    canvas.onpointercancel = (e) => this.pointers.delete(e.pointerId)
    canvas.onkeydown = (e) => {
      const v = 56 / this.scale
      if (e.key === "ArrowLeft") this.cx -= v
      else if (e.key === "ArrowRight") this.cx += v
      else if (e.key === "ArrowUp") this.cy -= v
      else if (e.key === "ArrowDown") this.cy += v
      else if (e.key === "+") this.zoom(1.3)
      else if (e.key === "-") this.zoom(1 / 1.3)
      else if (e.key === "Home") this.reset()
      else return
      this.manual()
      e.preventDefault()
      this.redraw()
    }
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return false
    const dpr = Math.min(devicePixelRatio, 2)
    if (w === this.width && h === this.height && dpr === this.dpr) return false
    const factor = this.width === 1 ? 1 : this.scale / this.fit
    this.width = w
    this.height = h
    this.dpr = dpr
    this.canvas.width = w * dpr
    this.canvas.height = h * dpr
    this.fit = Math.min(w, h) / this.n
    this.scale = factor * this.fit
    return true
  }
  reset() {
    this.cx = this.cy = this.n / 2
    this.scale = this.fit
    this.redraw()
  }
  zoom(factor: number, x = this.width / 2, y = this.height / 2) {
    const before = this.scale
    this.scale = Math.max(this.fit * 0.55, Math.min(Math.max(54, this.fit * 3), before * factor))
    this.cx += (x - this.width / 2) * (1 / before - 1 / this.scale)
    this.cy += (y - this.height / 2) * (1 / before - 1 / this.scale)
    this.redraw()
  }
  sx(x: number) {
    return (x - this.cx) * this.scale + this.width / 2
  }
  sy(y: number) {
    return (y - this.cy) * this.scale + this.height / 2
  }
  px(x: number) {
    return (x - this.width / 2) / this.scale + this.cx
  }
  py(y: number) {
    return (y - this.height / 2) / this.scale + this.cy
  }
  draw(map: HTMLCanvasElement) {
    this.resize()
    const ctx = this.canvas.getContext("2d")!
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.fillStyle = "#103245"
    ctx.fillRect(0, 0, this.width, this.height)
    this.cx = Math.min(this.n, Math.max(0, this.cx))
    this.cy = Math.min(this.n, Math.max(0, this.cy))
    ctx.imageSmoothingEnabled = this.scale < 2.1
    ctx.drawImage(map, this.sx(0), this.sy(0), this.scale * this.n, this.scale * this.n)
    return ctx
  }
}

import { Camera, terrain, biomes, palette } from "./terrain"
const source = document.querySelector<HTMLScriptElement>("#map")!
const raw = Uint8Array.from(atob(source.textContent!), (c) => c.charCodeAt(0)),
  n = Math.sqrt(raw.length / 8)
const map = terrain(raw, n)
const canvas = document.querySelector("canvas")!,
  output = document.querySelector("output")!
const camera: Camera = new Camera(
  canvas,
  n,
  () => {
    camera.draw(map)
  },
  (x, y) => {
    const col = Math.floor(camera.px(x)),
      row = Math.floor(camera.py(y)),
      p = (row * n + col) * 8
    if (col >= 0 && row >= 0 && col < n && row < n)
      output.textContent =
        biomes[raw[p]] + " · " + col + " / " + row + " · Höhe " + raw[p + 1] + " · Nahrung " + raw[p + 5]
  },
)
new ResizeObserver(() => camera.draw(map)).observe(canvas)
document.querySelector("aside")!.innerHTML = biomes
  .map((b, i) => '<span style="border-color:' + palette[i] + '">' + b + "</span>")
  .join("")
document.querySelector("button")!.onclick = () => camera.reset()

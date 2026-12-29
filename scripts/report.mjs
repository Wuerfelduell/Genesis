// An offline, portable report. Inputs are the curated evidence and E01's initial terrain.
import { build } from "esbuild"
import { frontendComment } from "./notices.mjs"
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, unlinkSync, rmdirSync } from "node:fs"
import { resolve, dirname, join } from "node:path"
import { tmpdir } from "node:os"
import { execFileSync } from "node:child_process"

const target = resolve(process.argv[2] || "artifacts/GENESIS-Forschungsbericht.html")
const binary =
  process.env.GENESIS_BIN ||
  resolve("target/release/genesis" + (process.platform === "win32" ? ".exe" : ""))
const data = JSON.parse(readFileSync("docs/daten/studie.json", "utf8"))
const atlas = mkdtempSync(join(tmpdir(), "genesis-map-"))
const path = join(atlas, "atlas.html")
const { size, seed } = data.first.summary
execFileSync(binary, ["atlas", "--seed", String(seed), "--size", String(size), "--out", path], {
  windowsHide: true,
})
const raw = readFileSync(path, "utf8").match(
  /id="map" type="application\/octet-stream">([A-Za-z0-9+/=]+)</,
)?.[1]
unlinkSync(path)
rmdirSync(atlas)
if (!raw || Buffer.from(raw, "base64").length !== size * size * 8) throw Error("Falsches Kartenformat")
const result = await build({
  entryPoints: ["ui/report.ts"],
  outfile: "bericht.js",
  bundle: true,
  write: false,
  target: "es2022",
  charset: "utf8",
  minify: true,
  legalComments: "inline",
  loader: { ".woff2": "dataurl" },
})
const script = result.outputFiles.find((f) => f.path.endsWith(".js")).text + "\n" + frontendComment()
const css = result.outputFiles.find((f) => f.path.endsWith(".css")).text
const page = [
  '<!doctype html><html lang="de"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:\">",
  "<title>GENESIS · Forschungsbericht 01</title><style>",
  css,
  "</style></head>",
  '<body><main id="study"><noscript>Für die Diagramme wird JavaScript im Browser benötigt. Eine Textfassung liegt in docs/ERGEBNISSE.md.</noscript></main>',
  '<script type="application/json" id="data">',
  JSON.stringify(data).replaceAll("<", "\\u003c"),
  "</script>",
  '<script type="application/octet-stream" id="map">',
  raw,
  "</script>",
  "<script>",
  script.replaceAll("</script", "<\\/script"),
  "</script></body></html>",
].join("")
mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, page)
console.log(target, Buffer.byteLength(page), "Bytes")

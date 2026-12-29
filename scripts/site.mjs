import { build } from "esbuild"
import { notices } from "./notices.mjs"
import { createHash } from "node:crypto"
import { mkdirSync, writeFileSync, readFileSync, copyFileSync } from "node:fs"
import { join, resolve } from "node:path"

const root = resolve(process.argv[2] || "artifacts/site")
const out = (name) => join(root, name)
mkdirSync(out("bericht"), { recursive: true })
await build({
  entryPoints: ["ui/app.ts", "ui/worker.ts"],
  bundle: true,
  outdir: root,
  target: "es2022",
  charset: "utf8",
  minify: true,
  legalComments: "inline",
  loader: { ".woff2": "dataurl" },
})
copyFileSync("target/wasm32-unknown-unknown/release/genesis.wasm", out("genesis.wasm"))
copyFileSync("artifacts/GENESIS-Forschungsbericht.html", out("bericht/index.html"))
writeFileSync(out("lizenzen.txt"), notices("wasm32-unknown-unknown"))
const hash = createHash("sha256")
const offline = readFileSync("ui/sw.js", "utf8")
hash.update(offline).update(readFileSync("ui/index.html"))
for (const file of [
  "app.js",
  "worker.js",
  "app.css",
  "genesis.wasm",
  "bericht/index.html",
  "lizenzen.txt",
])
  hash.update(readFileSync(out(file)))
const version = hash.digest("hex").slice(0, 14)
const html = readFileSync("ui/index.html", "utf8")
  .replace("<body>", '<body class="portable">')
  .replace(
    "</head>",
    '<meta name="build" content="' + version + '"><meta name="referrer" content="no-referrer"></head>',
  )
  .replace('"/app.css"', '"./app.css?v=' + version + '"')
  .replace('"/app.js"', '"./app.js?v=' + version + '"')
writeFileSync(out("index.html"), html)
writeFileSync(out("sw.js"), offline.replace("__GENESIS_BUILD__", version))
writeFileSync(out(".nojekyll"), "")
console.log(root, version)

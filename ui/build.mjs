import { build } from "esbuild"
import { frontendComment } from "../scripts/notices.mjs"
import { existsSync, mkdirSync, copyFileSync } from "node:fs"
mkdirSync("ui/dist", { recursive: true })
for (const name of ["atlas", "app"]) {
  if (!existsSync("ui/" + name + ".ts")) continue
  await build({
    entryPoints: ["ui/" + name + ".ts"],
    bundle: true,
    outfile: "ui/dist/" + name + ".js",
    target: "es2022",
    charset: "utf8",
    minify: true,
    legalComments: "inline",
    footer: { js: frontendComment() },
    loader: { ".woff2": "dataurl" },
  })
}
if (existsSync("ui/index.html")) copyFileSync("ui/index.html", "ui/dist/index.html")

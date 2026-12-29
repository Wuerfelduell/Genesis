/** Collect notices from the exact locally resolved packages. No external requests. */
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from "node:fs"
import { join, dirname, basename, resolve } from "node:path"
import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const read = (p) => readFileSync(p, "utf8").replace(/\r/g, "").trim()
const joinBlocks = (blocks) => blocks.join("\n\n" + "-".repeat(75) + "\n\n") + "\n"
const fetchOutput = (program, args) =>
  execFileSync(program, args, { encoding: "utf8", windowsHide: true, maxBuffer: 16000000 }).trim()
const title =
  "GENESIS · Dritthinweise\n\nDie Lizenzen gelten jeweils für die genannten Beiträge. Die Liste enthält auch Bau- und Testabhängigkeiten."

export function frontendNotices() {
  return joinBlocks(
    ["lucide", "@fontsource-variable/manrope", "@fontsource/ibm-plex-mono"].map((name) => {
      const dir = join("node_modules", name)
      return (
        name +
        " " +
        JSON.parse(read(join(dir, "package.json"))).version +
        "\n\n" +
        read(join(dir, "LICENSE"))
      )
    }),
  )
}
export function frontendComment() {
  return "/*!\n" + frontendNotices().replaceAll("*/", "* /") + "*/"
}
export function notices(target) {
  const metadata = JSON.parse(
    fetchOutput("cargo", [
      "metadata",
      "--offline",
      "--locked",
      "--format-version",
      "1",
      "--filter-platform",
      target,
    ]),
  )
  const parts = [title, frontendNotices()]
  const pkgs = metadata.packages.filter((p) => p.source)
  const documents = new Map()
  for (const pkg of pkgs) {
    let dir = dirname(pkg.manifest_path)
    // GNU import libraries are published in the same repository without a license file in the tarball.
    if (pkg.name.startsWith("winapi-") && pkg.repository === "https://github.com/retep998/winapi-rs") {
      dir = dirname(pkgs.find((p) => p.name === "winapi").manifest_path)
    }
    const files = readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && /^(COPYING|NOTICE|LICENSE)/i.test(e.name))
      .map((e) => e.name)
      .sort()
    if (!files.length) throw Error("Fehlender Lizenztext für " + pkg.name)
    const ref = pkg.name + " " + pkg.version + " · " + pkg.license
    for (const f of files) {
      const text = read(join(dir, f))
      if (!documents.has(text)) documents.set(text, new Set())
      documents.get(text).add(ref)
    }
  }
  for (const [text, refs] of documents) parts.push([...refs].join("\n") + "\n\n" + text)
  const sys = join(fetchOutput("rustc", ["--print", "sysroot"]), "share", "doc", "rust", "licenses")
  if (existsSync(join(sys, "MIT.txt"))) {
    const mit = read(join(sys, "MIT.txt")).replace(
      "<year> <copyright holders>",
      "The Rust Project Contributors",
    )
    parts.push(fetchOutput("rustc", ["--version"]) + " · https://www.rust-lang.org/\n\n" + mit)
  }
  if (pkgs.some((p) => p.name === "libsqlite3-sys"))
    parts.push(
      "SQLite · https://sqlite.org/ · Public Domain\nThe bundled SQLite amalgamation is distributed with libsqlite3-sys.",
    )
  return joinBlocks(parts)
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = resolve(process.argv[3] || "artifacts/LIZENZEN.txt")
  const target =
    process.argv[2] ||
    fetchOutput("rustc", ["-vV"])
      .match(/^host: (.+)$/m)[1]
      .trim()
  mkdirSync(dirname(file), { recursive: true })
  const text = notices(target)
  writeFileSync(file, text)
  console.log(target, basename(file), Buffer.byteLength(text), "Bytes")
}

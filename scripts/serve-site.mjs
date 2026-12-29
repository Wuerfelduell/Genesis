import { createServer } from "node:http"
import { extname } from "node:path"
import { once } from "node:events"
import { readFile } from "node:fs/promises"
export async function serveSite(files = (name) => readFile("artifacts/site/" + name)) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1")
    let file = url.pathname.replace(/^\/Genesis\//, "")
    if (!file || file.endsWith("/")) file += "index.html"
    if (!/^[a-zA-Z0-9._/-]+$/.test(file) || file.includes("..") || file.startsWith("/")) {
      res.writeHead(400)
      res.end()
      return
    }
    try {
      const bytes = await files(file)
      res.writeHead(200, {
        "Content-Type":
          {
            ".js": "text/javascript",
            ".wasm": "application/wasm",
            ".css": "text/css",
            ".html": "text/html; charset=utf-8",
          }[extname(file)] || "application/octet-stream",
      })
      res.end(bytes)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  return { server, base: "http://127.0.0.1:" + server.address().port + "/Genesis/" }
}

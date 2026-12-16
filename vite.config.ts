import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

/**
 * Writes sw.js with the list of built files. The cache name is a hash of those files,
 * so each release gets its own cache and the previous one is deleted.
 */
function serviceWorker(): Plugin {
  let outDir = "dist"
  return {
    name: "breathwork-service-worker",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = fs
        .readdirSync(outDir, { recursive: true, encoding: "utf8" })
        .filter((file) => /\.(html|js|css|svg|webmanifest)$/.test(file))
        .map((file) => file.split(path.sep).join("/"))
        .sort()
      const hash = createHash("sha256")
      for (const file of files) hash.update(file).update(fs.readFileSync(path.join(outDir, file)))
      const source = fs.readFileSync("src/service-worker.js", "utf8")
      fs.writeFileSync(
        path.join(outDir, "sw.js"),
        source
          .replace("__VERSION__", hash.digest("hex").slice(0, 12))
          .replace('["__FILES__"]', JSON.stringify(files.filter((file) => file !== "index.html"))),
      )
    },
  }
}

export default defineConfig({
  // Relative URLs, so the built site works at any path.
  base: "./",
  plugins: [react(), serviceWorker()],
})

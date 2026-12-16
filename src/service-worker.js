// The build fills in the version and the file list, then writes this file to dist/sw.js.
// See vite.config.ts.
/* global self, caches, fetch, URL, Request, Response */

const PREFIX = "breathwork-"
const CACHE = PREFIX + "__VERSION__"
const FILES = ["__FILES__"]
const PAGE = new URL("./", self.location.href).href
const FILE_URLS = new Set(FILES.map((file) => new URL(file, PAGE).href))

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([PAGE, ...FILE_URLS].map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      // Other tools share this origin. Delete only the old caches of this one.
      .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return

  // The page always comes from the network when there is one, so a deploy shows at once.
  if (request.mode === "navigate") {
    const { origin, pathname } = new URL(request.url)
    const page = new URL(PAGE)
    if (origin !== page.origin || (pathname !== page.pathname && pathname !== page.pathname + "index.html")) return
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && !response.redirected) {
            const copy = response.clone()
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(PAGE, copy)))
          }
          return response
        })
        .catch(async () => (await caches.match(PAGE)) ?? Response.error()),
    )
    return
  }

  // Files in assets/ have a content hash in the name, so a cached copy is never out of date.
  const url = request.url.split("?")[0]
  if (!FILE_URLS.has(url)) return
  if (url.startsWith(PAGE + "assets/")) {
    event.respondWith(caches.match(url).then((hit) => hit ?? fetch(request)))
  } else {
    event.respondWith(fetch(request).catch(async () => (await caches.match(url)) ?? Response.error()))
  }
})

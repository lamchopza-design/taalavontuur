// Cache only public lesson assets. Supabase traffic and parent sessions bypass this worker.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}
const assets = (await walk("out"))
  .filter(
    (path) =>
      path.startsWith("out/_next/static/") ||
      (path.startsWith("out/audio/") && path.endsWith(".mp3")) ||
      /out\/(index.html|manifest.webmanifest|icon-\d+.png)$/.test(path),
  )
  .sort();
const hash = createHash("sha256");
for (const path of assets) hash.update(await readFile(path));
const urls = assets.map((path) =>
  path === "out/index.html" ? "/" : path.slice(3),
);
await writeFile(
  "out/sw.js",
  `
const cacheName = "taalavontuur-${hash.digest("hex").slice(0, 16)}";
const paths = ${JSON.stringify(urls)};
self.addEventListener("install", event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if(key.startsWith("taalavontuur-") && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if(event.request.method !== "GET" || url.origin !== self.location.origin || url.search || !paths.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(url.pathname);
    if (event.request.mode === "navigate") {
      try { return await fetch(event.request); }
      catch (error) { if (cached) return cached; throw error; }
    }
    if (!cached) return fetch(event.request);
    const range = event.request.headers.get("Range");
    if (!range || !url.pathname.startsWith("/audio/")) return cached;
    const match = /^bytes=(\\d+)-(\\d*)$/.exec(range);
    if (!match) return fetch(event.request);
    const bytes = await cached.arrayBuffer();
    const start = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), bytes.byteLength - 1) : bytes.byteLength - 1;
    if (start > end) return new Response(null, {
      status: 416, headers: { "Content-Range": "bytes */" + bytes.byteLength }
    });
    return new Response(bytes.slice(start, end + 1), {
      status: 206,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(end - start + 1),
        "Content-Range": "bytes " + start + "-" + end + "/" + bytes.byteLength
      }
    });
  })());
});
`,
);

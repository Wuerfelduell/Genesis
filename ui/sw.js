// The site build injects a content version. Keep old open sessions on one consistent
// UI / engine pair. Activation waits for them to close, without interrupting a run.
const version = "__GENESIS_BUILD__";
const scope = self.registration.scope;
const prefix = "genesis-static-" + scope + "-";
const cacheName = prefix + version;
const files = [
    "./",
    "./bericht/",
    "./lizenzen.txt",
    ...["app.js", "app.css", "worker.js", "genesis.wasm"].map(file => "./" + file + "?v=" + version)
].map(file => new URL(file, scope).href);

self.addEventListener("install", event => {
    event.waitUntil((async () => {
        const cache = await caches.open(cacheName);
        await cache.addAll(files.map(url => new Request(url, {cache:"reload"})));
        const entry = await cache.match(scope);
        if (!entry || !(await entry.text()).includes('name="build" content="' + version + '"')) {
            await caches.delete(cacheName);
            throw Error("Der neue Build ist noch unvollständig.");
        }
    })());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(n => n.startsWith(prefix) && n !== cacheName).map(n => caches.delete(n)));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    url.hash = "";
    if (request.mode === "navigate") {
        url.search = "";
        url.pathname = url.pathname.replace(/\/index\.html$/, "/");
    }
    if (!files.includes(url.href)) return;
    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        return (await cache.match(url.href)) || fetch(request);
    })());
});

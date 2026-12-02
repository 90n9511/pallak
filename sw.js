const CACHE_PREFIX = "ja-ko-wordbook-";
const CACHE = CACHE_PREFIX + "fb12bd574c948975";
const SHELL = ["./index.html","./app.js","./book.js","./dictionary.json","./manifest.webmanifest","./starter-packs.js","./xlsx-worker.js","./xlsx-0.20.3.mini.js","./SheetJS-LICENSE.txt","./wordbook-import-example.png","./pallak-icon-180.png","./pallak-icon-192.png","./pallak-icon-512.png","./DICTIONARY.md","./NotoSansJP-500.woff2","./NotoSansJP-OFL.txt"];
const urls = new Set(SHELL.map(file => new URL(file, self.registration.scope).href));
const index = new URL("./index.html", self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    SHELL.map(file => new Request(new URL(file, self.registration.scope), { cache: "reload" }))
  )).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key))
  )));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isHome = event.request.mode === "navigate" &&
    (url.origin + url.pathname === self.registration.scope || url.origin + url.pathname === index);
  if (!isHome && !urls.has(url.href)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    return await cache.match(isHome ? index : event.request) ?? fetch(event.request);
  }));
});


/* Montera Legends — offline cache.
   Core UI assets are precached; creature sprites + music are cached on first use
   (so the first load is light and the game works offline after you've played a bit). */
const CACHE = "montera-v112";
const CORE = [
  "./", "./index.html", "./pokerpg.html", "./manifest.webmanifest", "./icon.svg",
  "./Images/New Title Logo.png", "./Images/Gym Structure.png"
];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(CORE.map(u => c.add(u)))));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
function cachePut(req, resp){
  if (resp && resp.status === 200 && (resp.type === "basic" || resp.type === "cors")) {
    const copy = resp.clone(); caches.open(CACHE).then(c => c.put(req, copy));
  }
  return resp;
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  // HTML pages: network-first (so updates show up; fall back to cache offline)
  const isDoc = req.mode === "navigate" || req.destination === "document" || /\.html(\?|$)/.test(req.url);
  if (isDoc) {
    e.respondWith(fetch(req).then(r => cachePut(req, r)).catch(() => caches.match(req).then(h => h || caches.match("./pokerpg.html"))));
    return;
  }
  // everything else (images, music, manifest, sw assets): cache-first + runtime cache
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => cachePut(req, r)).catch(() => hit)));
});

// PWA Service Worker — Control Panel
// Caches app shell for offline launch; Firestore data still needs network.

const CACHE = "abbu-control-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "../shared/firebase-config.js",
  "../shared/db.js",
  "../shared/utils.js",
  "../shared/icon-loader.js",
  "../shared/icons/truck.svg",
  "../shared/icons/list-tree.svg",
  "../shared/icons/square-plus.svg",
  "../shared/icons/settings.svg",
  "../shared/icons/search.svg",
  "../shared/icons/shield.svg",
  "../shared/icons/cloud.svg",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

// Also handle when deployed as standalone root (shared at ./shared)
const ASSETS_ALT = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./shared/firebase-config.js",
  "./shared/db.js",
  "./shared/utils.js",
  "./shared/icon-loader.js",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll([...ASSETS, ...ASSETS_ALT].filter((v,i,a)=>a.indexOf(v)===i)).catch(()=>{}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  // Network-first for Firestore & API, cache-first for app shell
  if (req.url.includes("firestore.googleapis.com") || req.url.includes("googleapis.com") || req.url.includes("/api/")) {
    return; // let network handle
  }
  e.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res)=>{
      // cache new shell assets
      if (req.method==="GET" && res.ok && req.url.startsWith(self.location.origin)) {
        caches.open(CACHE).then(c=>c.put(req, res.clone())).catch(()=>{});
      }
      return res;
    }).catch(()=> cached))
  );
});

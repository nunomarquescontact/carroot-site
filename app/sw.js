const CACHE = 'carroot-v2';
const CORE = [
  'index.html',
  'app.html',
  'support.js',
  'image-slot.js',
  'manifest.json',
  'ds/organic-8df6c241-73bf-4250-b2cf-39abb31f0e59/styles.css',
  'ds/organic-8df6c241-73bf-4250-b2cf-39abb31f0e59/_ds_bundle.js',
  'assets/carroot-logo.png',
  'assets/carroot-mark-hd.png',
  'assets/carroot-mark.png'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE).catch(function () {}); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isHtml(req) {
  return req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
}

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // HTML/navigation: network first so updates show immediately; fall back to cache offline.
  if (isHtml(e.request)) {
    e.respondWith(
      fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy).catch(function () {}); });
        return res;
      }).catch(function () {
        return caches.match(e.request).then(function (hit) { return hit || caches.match('app.html'); });
      })
    );
    return;
  }
  // Other assets: cache first, then network (and cache the result).
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy).catch(function () {}); });
        return res;
      }).catch(function () { return caches.match('app.html'); });
    })
  );
});

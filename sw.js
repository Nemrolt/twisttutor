// Keeps a copy of the app on the device so it works without internet.
const CACHE = 'twisttutor-v1';
const FILES = ['./', 'index.html', 'app.js', 'cube.js', 'solver.js', 'solver4.js', 'puzzles.js', 'megasolver.js', 'bld.js', 'data/extra.js', 'i18n.js', 'lang/de.js', 'lang/es.js', 'lang/pt.js', 'lang/vi.js', 'lang/hi.js', 'lang/zh.js', 'lang/ja.js', 'data/algs.js', 'data/learn.js', 'data/sets2.js', 'data/sets3.js', 'data/sets4.js', 'data/sets5.js', 'data/sets6.js', 'data/sets7.js', 'data/sets8.js', 'data/sets9.js', 'data/sets10.js', 'data/extra2.js', 'data/extra3.js', 'data/extra4.js','data/more.js', 'data/other.js', 'manifest.json', 'icon.png', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Online: fetch the newest version and refresh the saved copy. Offline: use the saved copy.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return; // other sites (YouTube videos) are not ours to cache
  e.respondWith(fetch(e.request, { cache: 'no-cache' }) // always ask the server whether a file changed
    .then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
// Keeps a copy of the app on the device so it works without internet.
// The seven language files are NOT in the first download: the one a visitor uses is saved when it is first loaded
// (by the fetch handler below), and a language that is never used is never downloaded.
const CACHE = 'twistmentor-v38';
const FILES = ['./', 'index.html', 'app.js', 'cube.js', 'logo.js', 'solver.js', 'solver4.js', 'solver5.js', 'findcase.js', 'scan.js', 'scancube.js', 'scanpuz.js', 'scanlive.js', 'puzzles.js', 'megasolver.js', 'analyze.js', 'bld.js', 'data/extra.js', 'i18n.js', 'data/algs.js', 'data/learn.js', 'data/sets2.js', 'data/sets3.js', 'data/sets4.js', 'data/sets5.js', 'data/sets6.js', 'data/sets7.js', 'data/sets8.js', 'data/sets9.js', 'data/sets10.js', 'data/sets11.js', 'data/extra2.js', 'data/extra3.js', 'data/extra4.js', 'data/extra5.js', 'data/stepvideos.js', 'data/gear.js', 'data/more.js', 'data/other.js', 'data/sq1.js', 'manifest.json', 'icon.png', 'logo-mark.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'print.html', 'print/sheet.js', 'print/sheet.css', 'print/button.js', 'guide.js'];
const OPTIONAL = ['data/gear.js']; // the buying guide: a missing file must not stop the app from working offline
const LANGS = ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES.filter((f) => !OPTIONAL.includes(f)));
    for (const f of OPTIONAL) { try { await c.add(f); } catch (err) { /* not there (yet): the app works without it */ } }
    // the very first page load happens before this worker controls the page, so its language file was not seen:
    // fetch the browser's language now (usually still in the browser's own cache)
    const guess = ((self.navigator && navigator.language) || 'en').slice(0, 2).toLowerCase();
    // an update: keep the language files the visitor already has from the older cache
    for (const k of await caches.keys()) {
      if (k === CACHE || !(k.startsWith('twisttutor-') || k.startsWith('twistmentor-'))) continue;
      const old = await caches.open(k);
      for (const req of await old.keys()) {
        if (/\/lang\/[a-z]+\.js$/.test(new URL(req.url).pathname)) { const r = await old.match(req); if (r) await c.put(req, r); }
      }
    }
    if (LANGS.includes(guess) && !(await c.match('lang/' + guess + '.js'))) {
      try { await c.add('lang/' + guess + '.js'); } catch (err) { /* offline or missing: it is saved when the page asks for it */ }
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Online: fetch the newest version and refresh the saved copy (this is also how a language file gets saved). Offline: use the saved copy.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return; // other sites (YouTube videos) are not ours to cache
  e.respondWith(fetch(e.request, { cache: 'no-cache' }) // always ask the server whether a file changed
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});

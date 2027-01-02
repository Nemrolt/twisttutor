// Keeps a copy of the app on the device so it works without internet.
// The seven language files are NOT in the first download: the one a visitor uses is saved when it is first loaded
// (by the fetch handler below), and a language that is never used is never downloaded.
const CACHE = 'twistmentor-v108';
// The files the app needs to start come from tt-load.js (one list for the page and for this worker). Parts that only one screen uses
// (the buying guide, the camera scan, the 4x4/5x5/Megaminx solvers) are saved the first time they are used, like the language files.
self.window = self; self.TT_MEASURE = true; // tt-load.js then only lists its files
importScripts('tt-load.js');
const V = self.TT_FILE_V || {}; // file -> version (tools/build.mjs): the pages ask for app.js?v=..., so that is what is saved
const withV = (f) => (V[f] ? 'v/' + V[f] + '/' + f : f); // the version is part of the path (v/<hash>/file)
const FILES = ['./', 'index.html', 'tt-load.js', withV('app.css'), '404.html', 'manifest.json', 'icon.png', 'logo-mark.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'print.html', 'print/sheet.css', withV('data/seo.js')]
  .concat(['unbounded-latin-700', 'unbounded-latin-ext-700', 'unbounded-vietnamese-700'].concat(...[400, 500, 700].map((w) => ['be-vietnam-pro-latin-' + w, 'be-vietnam-pro-latin-ext-' + w, 'be-vietnam-pro-vietnamese-' + w])).map((f) => 'fonts/' + f + '-normal.woff2'))
  .concat(self.TT_PARTS.start.map(withV), (self.TT_PARTS.later || []).map(withV), self.TT_PARTS.print.filter((f) => self.TT_PARTS.start.indexOf(f) < 0).map(withV));
const OPTIONAL = [];
const LANGS = ['de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES.filter((f) => !OPTIONAL.includes(f)));
    for (const f of OPTIONAL) { try { await c.add(f); } catch (err) { /* not there (yet): the app works without it */ } }
    // a host that redirects (Cloudflare Pages: index.html -> /, print.html -> /print) gives "redirected" answers; Safari will not
    // show such an answer for a page, so each one is stored again as a plain copy
    for (const req of await c.keys()) {
      const r = await c.match(req);
      if (r && r.redirected) await c.put(req, new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }));
    }
    // the very first page load happens before this worker controls the page, so its language file was not seen:
    // fetch the browser's language now (usually still in the browser's own cache)
    const guess = ((self.navigator && navigator.language) || 'en').slice(0, 2).toLowerCase();
    // an update: keep the language files and the parts loaded on demand that the visitor already has from the older cache
    for (const k of await caches.keys()) {
      if (k === CACHE || !(k.startsWith('twisttutor-') || k.startsWith('twistmentor-'))) continue;
      const old = await caches.open(k);
      for (const req of await old.keys()) {
        if (/\/(lang\/[a-z]+(\.gear)?\.js|data\/(gear|seo)\.js|gear(find|facts)\.js|scan(cube|puz|live)?\.js|solver[45]\.js|megasolver\.js|bundle\/(scan|solve|print)\.js)$/.test(new URL(req.url).pathname)) { const r = await old.match(req); if (r) await c.put(req, r); }
      }
    }
    if (LANGS.includes(guess) && !(await c.match(withV('lang/' + guess + '.js')))) {
      try { await c.add(withV('lang/' + guess + '.js')); } catch (err) { /* offline or missing: it is saved when the page asks for it */ }
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// A file with v/<hash>/ in its path (or the older ?v=) never changes (a new version gets a new address): the saved copy is used without asking the server.
// Everything else (the pages, tt-load.js, app.css): online, fetch the newest version and refresh the saved copy (this is also how
// a language file or a page gets saved); offline, use the saved copy.
// The voice file of a "Show me how" clip. The player asks for pieces of it ("Range"), and pieces cannot be saved. So clip.js also
// fetches the whole file once; that saved copy then answers the player's pieces, also without internet.
async function clipSound(req) {
  const range = req.headers.get('range');
  if (!range) {
    try {
      const res = await fetch(req);
      if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req.url, copy)); }
      return res;
    } catch (err) { return (await caches.match(req.url)) || Response.error(); }
  }
  const hit = await caches.match(req.url);
  if (!hit) return fetch(req);
  const buf = await hit.arrayBuffer(), n = buf.byteLength, m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : n - 1;
  if (!m[1] && m[2]) { a = Math.max(0, n - +m[2]); b = n - 1; } // "the last so many bytes"
  b = Math.min(b, n - 1);
  if (a > b) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': 'bytes ' + a + '-' + b + '/' + n, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // other sites (YouTube videos) are not ours to cache
  if (url.pathname.indexOf('/api/') === 0) return; // "Move my progress": always the server, never a saved copy
  if (url.pathname.indexOf('/cdn-cgi/') === 0) return; // Cloudflare's own addresses (the Web Analytics beacon): straight to the network, never saved
  if (/\/clips\/[^/]+\.mp3$/.test(url.pathname)) { e.respondWith(clipSound(e.request)); return; }
  if (/[?&]v=[0-9a-f]{6,}/.test(url.search) || /\/v\/[0-9a-f]{8}\//.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((old) => old || Response.error()))));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }) // always ask the server whether a file changed
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    })
    .catch(async () => {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      if (e.request.mode === 'navigate') {
        // a page of the app that was never opened while online: the saved start page opens it (the app reads the address);
        // a news article or the news front page: a short note and a way back to the app
        const scope = new URL(self.registration.scope);
        const rel = url.pathname.indexOf(scope.pathname) === 0 ? url.pathname.slice(scope.pathname.length) : '';
        if (!/^news\//.test(rel) && !/\.[a-z0-9]+$/i.test(rel)) { const shell = await caches.match('index.html') || await caches.match('./'); if (shell) return shell; }
        return offlinePage();
      }
      return Response.error();
    }));
});
function offlinePage() {
  const app = new URL('./', self.registration.scope).href;
  const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta name="robots" content="noindex"><title>TwistMentor · offline</title><style>'
    + 'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font:17px/1.5 system-ui,sans-serif;background:#0B1020;color:#E8ECF6;padding:24px;box-sizing:border-box}'
    + '@media (prefers-color-scheme: light){body{background:#F4F6FA;color:#141A2C}}'
    + 'main{max-width:420px;text-align:center}h1{font-size:22px;margin:0 0 10px}p{margin:0 0 22px}'
    + 'a{display:inline-block;background:#3B6CF6;color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px}'
    + '</style></head><body><main><h1>This page needs the internet</h1>'
    + '<p>You are offline, and this page was not saved on your device yet. The app itself works offline.</p>'
    + '<a href="' + app + '">Back to the app</a></main>'
    // the worker cannot know the chosen language, but the page can read it (same storage as the app)
    + '<script>(function(){var T={'
    + 'de:["Diese Seite braucht Internet","Du bist offline, und diese Seite ist noch nicht auf deinem Gerät gespeichert. Die App selbst funktioniert auch offline.","Zurück zur App"],'
    + 'es:["Esta página necesita internet","Estás sin conexión y esta página aún no se ha guardado en tu dispositivo. La app funciona sin conexión.","Volver a la app"],'
    + 'pt:["Esta página precisa de internet","Você está offline e esta página ainda não foi salva no seu dispositivo. O app funciona offline.","Voltar para o app"],'
    + 'vi:["Trang này cần kết nối internet","Bạn đang ngoại tuyến và trang này chưa được lưu trên thiết bị của bạn. Bản thân ứng dụng vẫn chạy khi không có mạng.","Quay lại ứng dụng"],'
    + 'hi:["इस पेज के लिए इंटरनेट चाहिए","आप ऑफ़लाइन हैं, और यह पेज अभी आपके डिवाइस पर सेव नहीं हुआ है। ऐप खुद ऑफ़लाइन भी चलता है।","ऐप पर वापस जाएँ"],'
    + 'zh:["此页面需要联网","你现在处于离线状态，此页面尚未保存到你的设备上。应用本身可以离线使用。","返回应用"],'
    + 'ja:["このページはインターネット接続が必要です","現在オフラインで、このページはまだ端末に保存されていません。アプリ自体はオフラインでも使えます。","アプリに戻る"],'
    + 'fr:["Cette page a besoin d’internet","Tu es hors ligne, et cette page n’est pas encore enregistrée sur ton appareil. L’appli elle-même marche hors ligne.","Retour à l’appli"],'
    + 'pl:["Ta strona potrzebuje internetu","Jesteś offline, a ta strona nie jest jeszcze zapisana na twoim urządzeniu. Sama aplikacja działa offline.","Wróć do aplikacji"],'
    + 'it:["Questa pagina ha bisogno di internet","Sei offline e questa pagina non è ancora salvata sul tuo dispositivo. L’app funziona anche offline.","Torna all’app"]};'
    + 'var l="";try{l=localStorage.getItem("tt-lang")||"";}catch(e){}if(!l)l=(navigator.language||"en").slice(0,2).toLowerCase();var t=T[l];if(!t)return;'
    + 'document.documentElement.lang=l;document.querySelector("h1").textContent=t[0];document.querySelector("p").textContent=t[1];document.querySelector("a").textContent=t[2];})();</script>'
    + '</body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

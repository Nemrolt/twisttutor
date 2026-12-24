// "Move my progress": the only server part of TwistMentor (a Cloudflare Pages Function).
// It keeps two small locked entries for 15 minutes so a second device can fetch them. It never sees a key and cannot read them:
// the browser locks everything before it is sent (move.js). No cookies, no names, nothing personal is logged or kept.
//   POST /api/move?a=<A>&b=<B>&w=<wrap>   body: the locked profile as raw bytes (at most 1 MB)
//   GET  /api/move?a=<A>                  -> the locked profile
//   GET  /api/move?b=<B>                  -> the small locked entry behind a typed code
// It needs a KV namespace bound as MOVE (Cloudflare dashboard). Without it every route answers 503.
const LIFE = 900; // seconds an entry lives
const LIMIT = 1048576; // bytes of one locked profile
const UPLOADS = 5, MISSES = 10; // per visitor and 15 minutes
const A = /^[A-Za-z0-9_-]{22}$/, B = /^[A-Za-z0-9_-]{43}$/, W = /^[A-Za-z0-9_-]{60,200}$/;

const answer = (status, body, type) => new Response(body === undefined ? null : body, { status, headers: Object.assign({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, type ? { 'Content-Type': type } : {}) });
const say = (status, word) => answer(status, word, 'text/plain; charset=utf-8');

// A counter per visitor and 15 minutes, kept in the edge cache of this Cloudflare location only (never in the store, never logged).
// The visitor's address is only used as a hash. Without a cache (a local test) there is no limit.
// once: a text that is counted only the first time (the same name asked again while the store catches up is one miss, not many).
async function counter(cache, request, kind, now, once) {
  if (!cache) return { n: 0, add: async () => {} };
  const ip = request.headers.get('CF-Connecting-IP') || 'none', slot = Math.floor(now / (LIFE * 1000));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('twistmentor-move|' + kind + '|' + slot + '|' + ip));
  const name = [...new Uint8Array(hash).slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const key = new Request('https://move-limit.invalid/' + kind + '/' + name);
  const hit = await cache.match(key);
  const n = hit ? parseInt(await hit.text(), 10) || 0 : 0;
  const add = () => cache.put(key, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=' + LIFE } }));
  if (!once) return { n, add };
  const h2 = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name + '|' + once));
  const mark = new Request('https://move-limit.invalid/seen/' + [...new Uint8Array(h2).slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join(''));
  return { n, add: async () => { if (await cache.match(mark)) return; await cache.put(mark, new Response('1', { headers: { 'Cache-Control': 'max-age=' + LIFE } })); await add(); } };
}

// read at most max bytes; null when the body is longer
async function readBody(request, max) {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { try { await reader.cancel(); } catch (e) { /* closed already */ } return null; }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export async function handle(request, env, cache, now) {
  now = now || Date.now();
  const url = new URL(request.url), store = env && env.MOVE;
  if (request.method !== 'GET' && request.method !== 'POST') return say(405, 'method');
  if (!store) return say(503, 'not ready');
  const q = url.searchParams;
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin) return say(403, 'origin');
    const a = q.get('a') || '', b = q.get('b') || '', w = q.get('w') || '';
    if (!A.test(a) || !B.test(b) || !W.test(w) || [...q.keys()].length !== 3) return say(400, 'form');
    const len = request.headers.get('Content-Length');
    if (!len || !/^\d{1,8}$/.test(len)) return say(411, 'length');
    if (+len > LIMIT) return say(413, 'big');
    if (+len < 29) return say(400, 'form');
    const ups = await counter(cache, request, 'up', now);
    if (ups.n >= UPLOADS) return say(429, 'wait');
    const body = await readBody(request, LIMIT);
    if (body === null) return say(413, 'big');
    if (body.length < 29) return say(400, 'form');
    if (await store.get('c:' + b) !== null) return say(409, 'taken'); // an entry is never overwritten
    await ups.add();
    try {
      await store.put('m:' + a, body, { expirationTtl: LIFE });
      await store.put('c:' + b, w + '.' + a, { expirationTtl: LIFE });
    } catch (e) { return say(503, 'full'); } // the store's daily limit: try again tomorrow
    return answer(201, JSON.stringify({ ttl: LIFE }), 'application/json');
  }
  const site = request.headers.get('Sec-Fetch-Site');
  if (site && site !== 'same-origin') return say(403, 'origin');
  const a = q.get('a'), b = q.get('b');
  if ([...q.keys()].length !== 1 || (a === null) === (b === null) || (a !== null && !A.test(a)) || (b !== null && !B.test(b))) return say(400, 'form');
  const miss = await counter(cache, request, 'miss', now, a !== null ? 'a' + a : 'b' + b);
  if (miss.n >= MISSES) return say(429, 'wait');
  if (a !== null) {
    const blob = await store.get('m:' + a, { type: 'arrayBuffer', cacheTtl: 30 }); // 30 s is the shortest time the store remembers an answer, also "not there"
    if (blob === null) { await miss.add(); return say(404, 'gone'); }
    return answer(200, blob, 'application/octet-stream');
  }
  const wrap = await store.get('c:' + b, { cacheTtl: 30 });
  if (wrap === null) { await miss.add(); return say(404, 'gone'); }
  return say(200, wrap.split('.')[0]);
}

export const onRequest = (context) => handle(context.request, context.env, typeof caches !== 'undefined' && caches.default ? caches.default : null);

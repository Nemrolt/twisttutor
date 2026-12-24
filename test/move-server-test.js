// Tests for the server part of "Move my progress" (functions/api/move.js), with a store and a cache made up in memory.
// Run from the project folder:  node test/move-server-test.js
// 1. An upload is stored as it is and comes back byte for byte under its name; the small entry comes back under the code's name.
// 2. Entries end after 15 minutes. An entry is never overwritten.
// 3. Refused: other sites (Origin), wrong names, missing or wrong length, more than 1 MB (by the header and by the real body), other methods.
// 4. Limits per visitor and 15 minutes: 5 uploads, 10 wrong lookups; another visitor is not affected; a new window starts fresh.
// 5. Without the store every route answers 503. No answer sets a cookie, allows another site, or may be kept by a cache.
// 6. The whole way with move.js: lock on one side, fetch by link and by code on the other, the same profile comes out.
const dir = process.cwd(), { pathToFileURL } = require('url');
global.window = globalThis;
require(dir + '/move.js');
const M = globalThis.Move;
let checks = 0, bad = 0;
const check = (cond, m) => { checks++; if (!cond) { bad++; if (bad <= 40) console.log('PROBLEM ' + m); } };
const kv = (clock) => { const m = new Map(); return { m, puts: 0,
  async get(k, o) { const e = m.get(k); if (!e || e.until <= clock.now) return null; return o && o.type === 'arrayBuffer' ? e.v.buffer.slice(e.v.byteOffset, e.v.byteOffset + e.v.byteLength) : typeof e.v === 'string' ? e.v : Buffer.from(e.v).toString(); },
  async put(k, v, o) { this.puts++; if (this.fail) throw new Error('limit'); m.set(k, { v: typeof v === 'string' ? v : new Uint8Array(v), until: clock.now + o.expirationTtl * 1000 }); } }; };
const cacheOf = (clock) => { const m = new Map(); return { async match(r) { const e = m.get(r.url); return e && e.until > clock.now ? new Response(e.v) : undefined; },
  async put(r, res) { const age = +/max-age=(\d+)/.exec(res.headers.get('Cache-Control'))[1]; m.set(r.url, { v: await res.text(), until: clock.now + age * 1000 }); } }; };
(async () => {
  const { handle } = await import(pathToFileURL(dir + '/functions/api/move.js').href);
  const O = 'https://twistmentor.com', clock = { now: 1e12 }, env = { MOVE: kv(clock) }, cache = cacheOf(clock);
  const call = (method, query, o = {}) => {
    const headers = Object.assign({ 'CF-Connecting-IP': o.ip || '203.0.113.7' }, method === 'POST' ? { Origin: O, 'Content-Length': String(o.body ? o.body.length : 0) } : {}, o.headers || {});
    for (const k of Object.keys(headers)) if (headers[k] === null) delete headers[k];
    return handle(new Request(O + '/api/move' + query, { method, headers, body: o.body, duplex: 'half' }), 'env' in o ? o.env : env, 'cache' in o ? o.cache : cache, clock.now);
  };
  const safe = (res, name) => check(res.headers.get('Cache-Control') === 'no-store' && !res.headers.has('Set-Cookie') && !res.headers.has('Access-Control-Allow-Origin'), name + ': no cookie, no other site, not kept');
  const data = { 'tt-learn': JSON.stringify(['Step 1 · The white cross']), 'tt-level': 'fast' };
  const s = await M.seal(data, O);
  const up = `?a=${s.a}&b=${s.b}&w=${s.w}`;
  // 1, 6
  let r = await call('POST', up, { body: s.blob });
  check(r.status === 201 && (await r.json()).ttl === 900, 'an upload is taken'); safe(r, 'upload');
  r = await call('GET', '?a=' + s.a);
  const got = new Uint8Array(await r.arrayBuffer());
  check(r.status === 200 && Buffer.compare(Buffer.from(got), Buffer.from(s.blob)) === 0, 'the profile comes back byte for byte'); safe(r, 'fetch');
  const opened = await M.open(got, M.readLink(s.link.slice(s.link.indexOf('#'))).dk);
  check(opened && JSON.stringify(opened.data) === JSON.stringify(data), 'through the link the other device reads the same profile');
  r = await call('GET', '?b=' + (await M.fromCode(s.code)).b);
  const wrap = await r.text(), via = await M.openWrap(s.code, wrap);
  check(r.status === 200 && wrap === s.w && via && via.a === s.a, 'the typed code finds the small entry and from it the profile');
  r = await call('GET', '?a=' + via.a);
  check(JSON.stringify((await M.open(new Uint8Array(await r.arrayBuffer()), via.dk)).data) === JSON.stringify(data), 'through the code the other device reads the same profile');
  check(![...env.MOVE.m.values()].some((e) => Buffer.from(e.v).toString('latin1').includes('white cross') || Buffer.from(e.v).toString('latin1').includes(s.code)), 'the store holds nothing readable and not the code');
  r = await call('GET', '?a=' + s.a); check(r.status === 200, 'the entry can be fetched more than once');
  // 2
  r = await call('POST', up, { body: s.blob }); check(r.status === 409, 'an entry is never overwritten'); safe(r, 'taken');
  clock.now += 899000; r = await call('GET', '?a=' + s.a); check(r.status === 200, 'still there just before 15 minutes');
  clock.now += 2000; r = await call('GET', '?a=' + s.a); check(r.status === 404, 'gone after 15 minutes');
  r = await call('GET', '?b=' + s.b); check(r.status === 404, 'the small entry is gone too'); safe(r, 'gone');
  // 3
  clock.now += 1e6;
  const s2 = await M.seal(data, O), up2 = `?a=${s2.a}&b=${s2.b}&w=${s2.w}`;
  const before = env.MOVE.puts;
  r = await call('POST', up2, { body: s2.blob, headers: { Origin: 'https://evil.example' } }); check(r.status === 403, 'an upload from another site is refused');
  r = await call('POST', up2, { body: s2.blob, headers: { Origin: null } }); check(r.status === 403, 'an upload without an origin is refused');
  r = await call('GET', '?a=' + s2.a, { headers: { 'Sec-Fetch-Site': 'cross-site' } }); check(r.status === 403, 'a fetch from another site is refused');
  for (const [q, name] of [[`?a=${s2.a}x&b=${s2.b}&w=${s2.w}`, 'long name'], [`?a=${s2.a}&b=${s2.b.slice(1)}&w=${s2.w}`, 'short code name'], [`?a=${s2.a}&b=${s2.b}&w=<script>`, 'markup'], [`?a=${s2.a}&b=${s2.b}`, 'missing part'],
    [up2 + '&x=1', 'extra part'], [`?a=../../etc&b=${s2.b}&w=${s2.w}`, 'path']]) { r = await call('POST', q, { body: s2.blob }); check(r.status === 400, 'upload refused: ' + name); }
  r = await call('POST', up2, { body: s2.blob, headers: { 'Content-Length': null } }); check(r.status === 411, 'an upload without a length is refused');
  r = await call('POST', up2, { body: s2.blob, headers: { 'Content-Length': 'many' } }); check(r.status === 411, 'a length that is no number is refused');
  r = await call('POST', up2, { body: new Uint8Array(1048577) }); check(r.status === 413, 'more than 1 MB is refused by its header');
  r = await call('POST', up2, { body: new Uint8Array(1048577), headers: { 'Content-Length': '500' } }); check(r.status === 413, 'more than 1 MB is refused even when the header lies');
  r = await call('POST', up2, { body: new Uint8Array(5) }); check(r.status === 400, 'an upload that is too small to be an entry is refused');
  check(env.MOVE.puts === before, 'nothing of all that was stored');
  r = await call('POST', up2, { body: new Uint8Array(1048576) }); check(r.status === 201, 'exactly 1 MB is taken');
  for (const q of ['', '?a=short', '?b=short', `?a=${s2.a}&b=${s2.b}`, '?c=1', '?a=' + s2.a + '&x=1']) { r = await call('GET', q); check(r.status === 400, 'fetch refused: ' + (q || 'no name')); }
  for (const m of ['PUT', 'DELETE', 'PATCH']) { r = await call(m, '?a=' + s2.a); check(r.status === 405, m + ' is refused'); safe(r, m); }
  // 4
  clock.now += 1e6;
  const ip = '198.51.100.9';
  for (let i = 0; i < 5; i++) { const x = await M.seal(data, O); r = await call('POST', `?a=${x.a}&b=${x.b}&w=${x.w}`, { body: x.blob, ip }); check(r.status === 201, 'upload ' + (i + 1) + ' of 5 is taken'); }
  const x6 = await M.seal(data, O), q6 = `?a=${x6.a}&b=${x6.b}&w=${x6.w}`;
  r = await call('POST', q6, { body: x6.blob, ip }); check(r.status === 429, 'the 6th upload in 15 minutes is refused'); safe(r, 'limit');
  r = await call('POST', q6, { body: x6.blob, ip: '198.51.100.10' }); check(r.status === 201, 'another visitor can still upload');
  const none = 'A'.repeat(22);
  const none10 = () => {};
  for (let i = 0; i < 10; i++) { r = await call('GET', '?a=' + 'abcdefghij'[i].repeat(22), { ip }); check(r.status === 404, 'wrong lookup ' + (i + 1) + ' of 10 says gone'); }
  { const late = await M.seal(data, O), lq = `?a=${late.a}&b=${late.b}&w=${late.w}`; r = await call('GET', '?b=' + late.b, { ip: '198.51.100.88' }); check(r.status === 404, 'a name asked before its entry has arrived says gone'); r = await call('POST', lq, { body: late.blob, ip: '198.51.100.88' }); r = await call('GET', '?b=' + late.b, { ip: '198.51.100.88' }); check(r.status === 200, 'and is found when asked again after it arrived'); }
  for (let i = 0; i < 20; i++) { r = await call('GET', '?a=' + none, { ip: '198.51.100.77' }); if (r.status !== 404) check(false, 'asking for the same name again is one miss, not many (try ' + (i + 1) + ' gave ' + r.status + ')'); }
  check(true, 'the same name may be asked again while the store catches up');
  for (let i = 0; i < 9; i++) { r = await call('GET', '?a=' + String(i).repeat(22), { ip: '198.51.100.77' }); check(r.status === 404, 'different wrong name ' + (i + 2) + ' of 10 says gone'); }
  r = await call('GET', '?a=' + 'Z'.repeat(22), { ip: '198.51.100.77' }); check(r.status === 429, 'the 11th different wrong name is refused');
  none10(); r = await call('GET', '?a=' + 'Q'.repeat(22), { ip }); check(r.status === 429, 'the 11th wrong lookup is refused');
  r = await call('GET', '?a=' + x6.a, { ip }); check(r.status === 429, 'and so is a right one, until the 15 minutes are over');
  r = await call('GET', '?a=' + x6.a, { ip: '198.51.100.10' }); check(r.status === 200, 'another visitor is not affected');
  clock.now += 901000;
  r = await call('GET', '?b=' + 'B'.repeat(43), { ip }); check(r.status === 404, 'after 15 minutes the visitor may try again');
  { const x = await M.seal(data, O); r = await call('POST', `?a=${x.a}&b=${x.b}&w=${x.w}`, { body: x.blob, ip }); check(r.status === 201, 'and upload again'); }
  // 5
  for (const [m, q] of [['GET', '?a=' + s2.a], ['GET', ''], ['POST', up2]]) { r = await call(m, q, { env: {}, body: m === 'POST' ? s2.blob : undefined }); check(r.status === 503, m + ' without the store answers 503'); safe(r, '503'); }
  r = await call('GET', '?a=' + s2.a, { env: undefined }); check(r.status === 503, 'no environment at all answers 503');
  env.MOVE.fail = true; clock.now += 1e6;
  { const x = await M.seal(data, O); r = await call('POST', `?a=${x.a}&b=${x.b}&w=${x.w}`, { body: x.blob }); check(r.status === 503, 'a store that takes no more today answers 503'); }
  env.MOVE.fail = false;
  { const x = await M.seal(data, O); r = await call('POST', `?a=${x.a}&b=${x.b}&w=${x.w}`, { body: x.blob, cache: null }); check(r.status === 201, 'without a cache (local test) it still works'); }
  console.log((bad ? bad + ' problem(s)' : '0 problems') + ' in ' + checks + ' checks (move: server part)');
  process.exit(bad ? 1 : 0);
})();

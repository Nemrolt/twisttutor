// A small local web server for testing, plain Node, no packages. It behaves like a static host
// (GitHub Pages / Cloudflare Pages): folder/ serves folder/index.html, a folder without the slash is
// redirected (301) to the slash form, and an unknown address answers with 404.html and status 404.
//   node tools/serve.mjs                         -> http://localhost:8080/            (site at the root, like twistmentor.com)
//   node tools/serve.mjs --base /twisttutor/     -> http://localhost:8080/twisttutor/ (like nemrolt.github.io/twisttutor/)
//   node tools/serve.mjs --dir dist --port 8081  -> serve the generated pages instead of the repo
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const PORT = Number(arg('port', process.env.PORT || 8080));
let BASE = arg('base', '/'); if (!BASE.endsWith('/')) BASE += '/'; if (!BASE.startsWith('/')) BASE = '/' + BASE;
const DIR = path.resolve(ROOT, arg('dir', '.'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' };

function send(req, res, file, status) {
  const ext = path.extname(file).toLowerCase();
  let body = fs.readFileSync(file);
  const headers = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=0, must-revalidate' };
  if (/text|javascript|json|xml|svg/.test(headers['Content-Type']) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body); headers['Content-Encoding'] = 'gzip'; }
  headers['Content-Length'] = body.length;
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
}
function notFound(req, res) {
  const nf = path.join(DIR, '404.html');
  if (fs.existsSync(nf)) return send(req, res, nf, 404);
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('404');
}
// "Move my progress" on this local server: the real function (functions/api/move.js) with a store kept in memory
const MOVE_STORE = new Map();
const moveEnv = process.env.TT_NO_MOVE ? {} : { MOVE: {
  async get(k, o) { const e = MOVE_STORE.get(k); if (!e || e.until <= Date.now()) return null; return o && o.type === 'arrayBuffer' ? e.v.buffer.slice(e.v.byteOffset, e.v.byteOffset + e.v.byteLength) : Buffer.from(e.v).toString(); },
  async put(k, v, o) { MOVE_STORE.set(k, { v: typeof v === 'string' ? Buffer.from(v) : Buffer.from(v), until: Date.now() + o.expirationTtl * 1000 }); },
} };
async function moveApi(req, res) {
  const fn = path.join(DIR, 'functions', 'api', 'move.js');
  if (!fs.existsSync(fn)) return notFound(req, res);
  const { handle } = await import(pathToFileURL(fn).href);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers[k] = v;
  const origin = 'http://' + req.headers.host;
  const out = await handle(new Request(origin + req.url, { method: req.method, headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }), moveEnv, null);
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
}
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === BASE + 'api/move') return void moveApi(req, res).catch((e) => { console.error(e); res.writeHead(500); res.end(); });
  let p; try { p = decodeURIComponent(url.pathname); } catch (e) { return notFound(req, res); }
  if (BASE !== '/' && (p + '/') === BASE) { res.writeHead(301, { Location: BASE + url.search }); return res.end(); }
  if (!p.startsWith(BASE)) return notFound(req, res);
  // TT_CF=1: also behave like Cloudflare Pages' route matching: /x/index.html -> 308 /x/, /x.html -> 308 /x, /x serves x.html
  if (process.env.TT_CF) {
    if (/\/index\.html$/.test(p)) { res.writeHead(308, { Location: p.replace(/index\.html$/, '') + url.search }); return res.end(); }
    if (/\.html$/.test(p) && fs.existsSync(path.join(DIR, p.slice(BASE.length)))) { res.writeHead(308, { Location: p.replace(/\.html$/, '') + url.search }); return res.end(); }
    const asHtml = path.join(DIR, p.slice(BASE.length) + '.html');
    if (!p.endsWith('/') && fs.existsSync(asHtml)) return send(req, res, asHtml, 200);
  }
  const rel = p.slice(BASE.length);
  const file = path.join(DIR, rel);
  if (!file.startsWith(DIR)) return notFound(req, res);
  let st = null; try { st = fs.statSync(file); } catch (e) { /* missing */ }
  if (st && st.isDirectory()) {
    if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' + url.search }); return res.end(); }
    const idx = path.join(file, 'index.html');
    if (fs.existsSync(idx)) return send(req, res, idx, 200);
    return notFound(req, res);
  }
  if (st && st.isFile()) return send(req, res, file, 200);
  return notFound(req, res);
}).listen(PORT, () => console.log('serving ' + DIR + ' at http://localhost:' + PORT + BASE));

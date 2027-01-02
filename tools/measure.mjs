// Measures how much script a visitor must download before the app shows its first screen.
// Plain Node, no packages:   node tools/measure.mjs            (table on screen)
//                            node tools/measure.mjs --json     (the same numbers as JSON)
//
// What it counts, per page type and language:
//   blocking  = scripts that stop the browser from drawing anything until they are downloaded and run
//               (a <script src> without defer/async/module, or a document.write of one)
//   first     = all scripts that must run before the app can draw its first screen
//               (blocking + deferred + the start-up list of the loader, if there is one) + the language file
//   on open   = extra scripts that are only fetched when that view is opened (from the loader's table)
// "gzip" is the size after gzip compression, which is roughly what really travels over the network.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['en', 'de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'];
const sizes = new Map();
function size(rel) {
  rel = rel.replace(/^\.?\//, '').replace(/[?#].*$/, '');
  if (!sizes.has(rel)) {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) { sizes.set(rel, null); return null; }
    const b = fs.readFileSync(p);
    sizes.set(rel, { raw: b.length, gz: zlib.gzipSync(b).length });
  }
  return sizes.get(rel);
}
function sum(files) {
  let raw = 0, gz = 0, missing = [];
  for (const f of files) { const s = size(f); if (!s) { missing.push(f); continue; } raw += s.raw; gz += s.gz; }
  return { count: files.length, raw, gz, missing };
}

// The script tags of a page, in order, with how each one loads.
function scriptsOf(html) {
  const out = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1], body = m[2];
    const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (src) {
      const mode = /\btype\s*=\s*["']module["']/i.test(attrs) ? 'module' : /\basync\b/i.test(attrs) ? 'async' : /\bdefer\b/i.test(attrs) ? 'defer' : 'blocking';
      out.push({ src: src[1], mode });
    } else if (/\btype\s*=\s*["']application\/(ld\+)?json["']/i.test(attrs)) {
      // data, not code
    } else {
      out.push({ inline: true, bytes: Buffer.byteLength(body) });
    }
  }
  return out;
}

// The loader table (tt-load.js), if the page uses one: which files start the app and which load per view.
function loaderTable() {
  const p = path.join(ROOT, 'tt-load.js');
  if (!fs.existsSync(p)) return null;
  const sandbox = { window: {}, document: { currentScript: null, documentElement: { dataset: {} }, querySelector: () => null, head: { appendChild() {} }, createElement: () => ({ setAttribute() {}, addEventListener() {} }) }, location: { pathname: '/', search: '', hash: '' }, localStorage: { getItem: () => null }, navigator: { language: 'en' }, TT_MEASURE: true };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox);
  return sandbox.TT_PARTS || null;
}

// The page types the plan names. Today every one of them is the same index.html; once real pages exist,
// "file" points to a generated page and the numbers per row start to differ.
const PAGE_TYPES = [
  { type: 'home', file: 'index.html', view: 'home' },
  { type: 'course (3x3 beginner)', file: 'index.html', view: 'course' },
  { type: 'algorithm set (PLL)', file: 'index.html', view: 'set' },
  { type: 'case (T-perm)', file: 'index.html', view: 'set' },
  { type: 'tool (solver/scan)', file: 'index.html', view: 'scan' },
  { type: 'tool (timer)', file: 'index.html', view: 'timer' },
  { type: 'buying guide', file: 'index.html', view: 'gear' },
];

function measure() {
  const parts = loaderTable();
  const rows = [];
  for (const pt of PAGE_TYPES) {
    const html = fs.readFileSync(path.join(ROOT, pt.file), 'utf8');
    const tags = scriptsOf(html);
    const blocking = tags.filter((t) => t.mode === 'blocking').map((t) => t.src);
    const deferred = tags.filter((t) => t.mode === 'defer' || t.mode === 'module').map((t) => t.src);
    const inlineBytes = tags.filter((t) => t.inline).reduce((a, t) => a + t.bytes, 0);
    const docWriteLang = /document\.write\([^)]*lang\//.test(fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8'));
    for (const lang of LANGS) {
      const langFile = lang === 'en' ? [] : ['lang/' + lang + '.js'];
      const startList = parts ? ['tt-load.js'].concat(parts.start) : [];
      const first = [...new Set(blocking.concat(deferred, startList, langFile))];
      const block = docWriteLang ? blocking.concat(langFile) : blocking.slice();
      let open = parts && parts.views && parts.views[pt.view] ? parts.views[pt.view].filter((f) => !first.includes(f)) : [];
      if (pt.view === 'gear' && parts && lang !== 'en') open = open.concat('lang/' + lang + '.gear.js'); // the guide's translations come with it
      rows.push({ type: pt.type, lang, blocking: sum(block), first: sum(first), open: sum(open), inlineBytes });
    }
  }
  return rows;
}

const kb = (n) => (n / 1024).toFixed(0).padStart(5) + ' KB';
const rows = measure();
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(rows, null, 1));
} else {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cache = (/CACHE = '([^']+)'/.exec(sw) || [])[1];
  let pre = 0; // how many files the service worker saves at install
  try { const c = { importScripts: (f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), c), addEventListener() {}, caches: {}, registration: {} }; c.self = c; vm.createContext(c); vm.runInContext(sw.replace(/^const (FILES)/m, 'var $1'), c); pre = c.FILES.length; } catch (e) { pre = '?'; }
  console.log('TwistMentor speed measure · ' + new Date().toISOString().slice(0, 10) + ' · cache ' + cache + ' · service worker stores ' + pre + ' files on the first visit');
  console.log('page type              lang | blocking: files     raw    gzip | before first screen: files     raw    gzip | on open: files    gzip');
  for (const r of rows) {
    console.log(r.type.padEnd(22) + ' ' + r.lang.padEnd(4) + ' | ' + String(r.blocking.count).padStart(15) + ' ' + kb(r.blocking.raw) + ' ' + kb(r.blocking.gz)
      + ' | ' + String(r.first.count).padStart(26) + ' ' + kb(r.first.raw) + ' ' + kb(r.first.gz)
      + ' | ' + String(r.open.count).padStart(14) + ' ' + kb(r.open.gz));
    const miss = r.first.missing.concat(r.blocking.missing, r.open.missing);
    if (miss.length) console.log('   missing files: ' + [...new Set(miss)].join(', '));
  }
}

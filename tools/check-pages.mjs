// Checks the pre-made pages before an upload (site-plan §6). Run by tools/build.mjs, or alone:  node tools/check-pages.mjs
// Stops (exit code 1) on: a title or description used twice, a canonical that is not the page's own address, hreflang without
// its return link, a link to a page or section that does not exist, a page no other page links to, a noindex page in a sitemap,
// a sitemap that differs from the list of listed pages, a page without exactly one main heading, too many files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as CFG from './site.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = CFG.SITE.replace(/\/+$/, '');

export async function check(opts = {}) {
  const problems = [], notes = [];
  const bad = (s) => problems.push(s);
  const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'pages.json'), 'utf8'));
  const html = new Map();
  for (const p of pages) html.set(p.path, fs.readFileSync(path.join(ROOT, p.path === '' ? 'index.html' : p.path + 'index.html'), 'utf8'));
  const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  // 1. titles and descriptions: unique among the listed pages; present and not too long everywhere
  const seen = { title: new Map(), description: new Map() };
  for (const p of pages) {
    const h = html.get(p.path);
    const title = unesc((/<title>([^<]*)<\/title>/.exec(h) || [])[1] || ''), desc = unesc((/<meta name="description" content="([^"]*)"/.exec(h) || [])[1] || '');
    if (!title) bad('no title: ' + p.path);
    if (!desc) bad('no description: ' + p.path);
    // a template filled with a missing name: ": How to Solve It", "{X}", "  " (v82: the home page fell through to the hub template)
    for (const [k, v] of [['title', title], ['description', desc], ['h1', (/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(h) || [])[1] || '']]) if (/^\s*[:：,·-]|\{\w+\}|\(\s*\)|\s{2,}/.test(v)) bad('broken ' + k + ' (empty name in its template?): ' + p.path + ': "' + v.slice(0, 60) + '"');
    if (desc.length > 170) notes.push('long description (' + desc.length + '): ' + p.path);
    if ((h.match(/<h1[\s>]/g) || []).length !== 1) bad('not exactly one <h1>: ' + p.path);
    if (p.listed) for (const [k, v] of [['title', title], ['description', desc]]) {
      const key = p.lang + '|' + v;
      if (seen[k].has(key)) bad('same ' + k + ' on ' + seen[k].get(key) + ' and ' + p.path + ': "' + v + '"'); else seen[k].set(key, p.path);
    }
    // 2. canonical = own address; noindex exactly on the pages that are not listed
    const canon = (/<link rel="canonical" href="([^"]*)"/.exec(h) || [])[1];
    if (canon !== SITE + '/' + p.path) bad('canonical is not the own address: ' + p.path + ' -> ' + canon);
    const noindex = /<meta name="robots" content="noindex/.test(h);
    if (noindex === p.listed) bad((p.listed ? 'listed page says noindex: ' : 'unlisted page lacks noindex: ') + p.path);
  }

  // 3. hreflang: every alternate names the page back, and is itself listed
  const byUrl = new Map(pages.map((p) => [p.canonical, p]));
  for (const p of pages) for (const [, u] of p.alternates.length > 1 ? p.alternates : []) {
    const q = byUrl.get(u);
    if (!q) { bad('hreflang to a missing page: ' + p.path + ' -> ' + u); continue; }
    if (!q.listed) bad('hreflang to an unlisted page: ' + p.path + ' -> ' + u);
    if (!q.alternates.some(([, v]) => v === p.canonical)) bad('hreflang without return link: ' + q.path + ' does not name ' + p.path);
  }

  // 4. links: every link inside the site goes to a file that exists, and a #section to an id that exists
  const exists = (rel) => { const f = path.join(ROOT, rel.endsWith('/') || rel === '' ? rel + 'index.html' : rel); return fs.existsSync(f); };
  const ids = new Map();
  const idsOf = (rel) => { if (!ids.has(rel)) { const f = path.join(ROOT, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel); ids.set(rel, fs.existsSync(f) ? new Set([...fs.readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) : new Set()); } return ids.get(rel); };
  const inbound = new Map(pages.map((p) => [p.path, 0]));
  const base = new URL(SITE + '/');
  for (const p of pages) {
    const h = html.get(p.path), from = new URL(p.path, base);
    const pre = (/<div id="pre"[\s\S]*<\/div>/.exec(h) || [''])[0] + (/<footer id="foot"[\s\S]*?<\/footer>/.exec(h) || [''])[0];
    for (const m of h.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      const href = unesc(m[1]);
      if (/^(https?:|mailto:)/.test(href) && !href.startsWith(SITE + '/')) continue;
      const u = new URL(href, from);
      if (!u.href.startsWith(base.href)) { bad('link leaves the site folder: ' + p.path + ' -> ' + href); continue; }
      const rel = decodeURIComponent(u.pathname.slice(base.pathname.length));
      if (!exists(rel)) { bad('broken link: ' + p.path + ' -> ' + href); continue; }
      if (u.hash && !u.hash.includes('=') && /\.html$|\/$|^$/.test(rel) && !idsOf(rel).has(u.hash.slice(1))) bad('link to a missing section: ' + p.path + ' -> ' + href);
      if (inbound.has(rel) && rel !== p.path && pre.includes(m[0])) inbound.set(rel, inbound.get(rel) + 1);
    }
  }
  // 5. orphans: every page has a link from another page (home is the start)
  for (const [p, n] of inbound) if (n === 0 && !['', ...CFG.INDEX_LANGS.map((l) => l + '/'), 'de/', 'es/', 'pt/', 'vi/', 'hi/', 'zh/', 'ja/', 'fr/', 'pl/', 'it/'].includes(p)) bad('no page links here (orphan): ' + p);

  // 6. sitemaps: exactly the listed pages, no noindex page
  const index = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const inMaps = new Set();
  for (const m of index.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const f = path.join(ROOT, m[1].slice(SITE.length + 1));
    if (!fs.existsSync(f)) { bad('sitemap index names a missing file: ' + m[1]); continue; }
    for (const u of fs.readFileSync(f, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) inMaps.add(unesc(u[1]));
  }
  for (const p of pages) {
    if (p.listed && !inMaps.has(p.canonical)) bad('listed page missing from the sitemap: ' + p.path);
    if (!p.listed && inMaps.has(p.canonical)) bad('noindex page in the sitemap: ' + p.path);
  }
  for (const u of inMaps) if (!byUrl.has(u) && !u.startsWith(SITE + '/news/')) bad('sitemap names a page that is not built: ' + u);
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  if (!robots.includes('Sitemap: ' + SITE + '/sitemap.xml')) bad('robots.txt does not name the sitemap');
  if (/^Disallow: \/\s*$/m.test(robots.split('\n\n')[0])) bad('robots.txt blocks everything for all crawlers');

  // 7. the number of files (Cloudflare Pages Free allows 20,000)
  let files = 0;
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '.git' || e.name === 'node_modules') continue; if (e.isDirectory()) walk(path.join(d, e.name)); else files++; } };
  walk(ROOT);
  if (files > CFG.MAX_FILES) bad('too many files: ' + files + ' (limit ' + CFG.MAX_FILES + ')');

  if (!opts.quiet) {
    console.log('check: ' + pages.length + ' pages, ' + pages.filter((p) => p.listed).length + ' listed, ' + files + ' files in the folder, ' + problems.length + ' problem(s)' + (notes.length ? ', ' + notes.length + ' note(s)' : ''));
    for (const s of problems.slice(0, 60)) console.log('  PROBLEM ' + s);
    if (problems.length > 60) console.log('  ... and ' + (problems.length - 60) + ' more');
    for (const s of notes.slice(0, 10)) console.log('  note ' + s);
  }
  return problems.length;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = await check();
  process.exit(n ? 1 : 0);
}

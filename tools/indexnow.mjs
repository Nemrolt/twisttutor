// IndexNow: tells Bing (and the other search engines that take part) which pages are new or changed, so they are read sooner.
// No account is needed. The key is public on purpose: it is the file /6d91436ab52e5dbadae1f14c76c1f045.txt, which proves the pings come from this site.
// Run it after an upload is live:   node tools/indexnow.mjs          (the pages whose text changed today, from tools/page-dates.json)
//                                   node tools/indexnow.mjs --all    (every listed page)
// It sends only the site's own public addresses to api.indexnow.org, nothing else.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = '6d91436ab52e5dbadae1f14c76c1f045';
const { SITE } = await import('./site.mjs');
const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/pages.json'), 'utf8')).filter((p) => p.listed);
const dates = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/page-dates.json'), 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const urls = pages.filter((p) => process.argv.includes('--all') || (dates[p.lang + ':' + p.path] || [])[1] === today).map((p) => p.canonical);
if (!urls.length) { console.log('No page changed today: nothing to send. (--all sends every listed page.)'); process.exit(0); }
const host = new URL(SITE).host;
const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key: KEY, keyLocation: SITE + '/' + KEY + '.txt', urlList: urls.slice(0, 10000) }) });
console.log('IndexNow: ' + urls.length + ' addresses sent, answer ' + res.status + ' (200 or 202 = received)');

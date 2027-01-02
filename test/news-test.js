// Tests for the news pages (tools/news.mjs, tools/news-data.json, news/). Run from the project folder:  node test/news-test.js
//  1. tools/news-data.json is complete: every article has its fields, a unique address, a known kind, sources, and both pictures
//  2. the builder makes one page per article, the front page and the feed, in the current look (the app's menu, no old "Open the app" button)
//  3. the pages in news/ are the built ones: every article is there, links between them have no ".html", no old "#" app link is left
//  4. the builder refuses bad data (double address, missing field, fewer than three articles)
const fs = require('fs'), path = require('path');
const dir = process.cwd();
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; if (bad <= 60) console.log('PROBLEM ' + msg); } };

(async () => {
  const url = (f) => 'file:///' + path.join(dir, 'tools', f).replace(/\\/g, '/');
  const NEWS = await import(url('news.mjs')), CFG = await import(url('site.mjs'));
  const data = JSON.parse(fs.readFileSync(path.join(dir, 'tools', 'news-data.json'), 'utf8'));
  const base = CFG.SITE.replace(/\/+$/, '') + '/';

  // ----- 1. the data
  check(Array.isArray(data.articles) && data.articles.length >= 3, 'at least three articles');
  const slugs = new Set();
  for (const a of data.articles) {
    check(/^[a-z0-9-]+$/.test(a.slug) && !slugs.has(a.slug), a.slug + ': address is plain and used once'); slugs.add(a.slug);
    for (const k of ['cat', 'kicker', 'title', 'dek', 'date', 'img', 'alt', 'caption', 'body', 'links', 'sources']) check(a[k] !== undefined && a[k] !== '', a.slug + ': has ' + k);
    check(['comp', 'rec', 'rule', 'prod', 'org'].includes(a.cat), a.slug + ': kind is known');
    check(!isNaN(new Date(a.date)), a.slug + ': date can be read');
    check(Array.isArray(a.sources) && a.sources.length > 0 && a.sources.every((s) => s[0] && /^https:\/\//.test(s[1])), a.slug + ': every source has a name and an https address');
    check(!a.photo, a.slug + ': no photo (pictures are our own drawings)');
    for (const ext of ['.svg', '.png']) check(fs.existsSync(path.join(dir, 'news', 'img', a.img + ext)), a.slug + ': picture news/img/' + a.img + ext + ' is there');
    const svg = fs.existsSync(path.join(dir, 'news', 'img', a.img + '.svg')) ? fs.readFileSync(path.join(dir, 'news', 'img', a.img + '.svg'), 'utf8') : '';
    check(!/<image|<script|href=|<foreignObject/i.test(svg), a.slug + ': the picture is a plain drawing (no outside image, script or link)');
  }
  for (let i = 1; i < data.articles.length; i++) check(new Date(data.articles[i - 1].date) >= new Date(data.articles[i].date), 'articles are in order, newest first (' + data.articles[i].slug + ')');
  for (const [d, , slug] of data.dates) check(/^\d{4}-\d{2}-\d{2}$/.test(d) && slugs.has(slug), 'key date ' + d + ' points to an article');

  // ----- 2. the builder
  const pages = NEWS.newsPages(base, data);
  check(pages.size === data.articles.length + 2, 'one page per article, plus the front page and the feed');
  for (const [f, s] of pages) {
    if (!f.endsWith('.html')) continue;
    check(s.includes('<nav class="nav" aria-label="Main menu">') && ['Learn', 'Solve', 'Practice', 'Me'].every((w) => s.includes('<span>' + w + '</span>')), f + ': has the app menu');
    check(!s.includes('class="app"'), f + ': no old "Open the app" button');
    check(s.includes('<link rel="canonical" href="' + base + 'news/'), f + ': canonical address is on ' + base);
    check(!/nemrolt\.github\.io/.test(s), f + ': no old address');
  }
  const feed = pages.get('feed.xml');
  check(data.articles.every((a) => feed.includes('<title>' + a.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') + '</title>')), 'the feed names every article');
  check((feed.match(/<item>/g) || []).length === data.articles.length, 'the feed has one item per article');
  // an article that was changed after publishing says so: "Updated" in the byline, the time for search engines, a note for readers
  const first = data.articles[0], plainPage = pages.get(first.slug + '.html');
  if (!first.modified) check(!plainPage.includes('· Updated <time') && !plainPage.includes('article:modified_time'), first.slug + ': an article that was never changed has no "Updated" line');
  const later = { ...first, modified: '2030-02-03T10:00:00+07:00', correction: 'Correction: a test note <b>.' };
  const laterPage = NEWS.newsPages(base, { ...data, articles: [later, ...data.articles.slice(1)] }).get(first.slug + '.html');
  check(laterPage.includes('· Updated <time datetime="2030-02-03T10:00:00+07:00">3 Feb 2030</time>'), 'a changed article shows "Updated" with the day');
  check(laterPage.includes('"dateModified":"2030-02-03T10:00:00+07:00"') && laterPage.includes('"datePublished":"' + first.date + '"') && laterPage.includes('<meta property="article:modified_time" content="2030-02-03T10:00:00+07:00">'), 'a changed article tells search engines when it was changed, and keeps its first date');
  check(laterPage.includes('<p class="flag">Correction: a test note &lt;b&gt;.</p>'), 'a note for readers is shown under the article as plain text');
  check(laterPage.includes('<link rel="canonical" href="' + base + 'news/' + first.slug + '.html">') || laterPage.includes('<link rel="canonical" href="' + base + 'news/' + first.slug + '">'), 'a changed article keeps its address');

  // ----- 3. the pages on disk
  const onDisk = fs.readdirSync(path.join(dir, 'news')).filter((f) => f.endsWith('.html'));
  check(onDisk.length === data.articles.length + 1, 'news/ holds exactly the built pages (' + onDisk.length + ' files, ' + (data.articles.length + 1) + ' expected)');
  for (const a of data.articles) {
    const p = path.join(dir, 'news', a.slug + '.html');
    check(fs.existsSync(p), a.slug + ': page is built');
    if (!fs.existsSync(p)) continue;
    const s = fs.readFileSync(p, 'utf8');
    check(s.includes('<h1>' + a.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') + '</h1>'), a.slug + ': the page carries the headline');
    check(!/href="\.\.\/#/.test(s), a.slug + ': no old "#" link into the app');
    if (CFG.HOST === 'cloudflare') check(!/href="[a-z0-9-]+\.html"/.test(s), a.slug + ': links to other articles have no ".html"');
    check(a.sources.every((src) => s.includes(src[1].replace(/&/g, '&amp;'))), a.slug + ': every source is linked on the page');
    check(s.includes('checked and approved by a person'), a.slug + ': says how it was made');
  }

  // ----- 4. bad data is refused
  const refuses = (d, what) => { let threw = false; try { NEWS.newsPages(base, d); } catch (e) { threw = true; } check(threw, 'the builder refuses ' + what); };
  refuses({ ...data, articles: data.articles.slice(0, 2) }, 'fewer than three articles');
  refuses({ ...data, articles: [data.articles[0], ...data.articles] }, 'the same address twice');
  refuses({ ...data, articles: [{ ...data.articles[0], slug: 'x', sources: undefined }, ...data.articles] }, 'an article without sources');
  refuses({ ...data, articles: [{ ...data.articles[0], slug: 'Bad Slug' }, ...data.articles.slice(1)] }, 'an address with capitals or spaces');

  console.log(bad ? `news-test: ${bad} of ${n} checks FAILED` : `news-test: all ${n} checks passed`);
  process.exit(bad ? 1 : 0);
})();

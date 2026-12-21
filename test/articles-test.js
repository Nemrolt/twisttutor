// Tests for the "About the cube" articles (articles/, tools/articles.mjs). Run from the project folder:  node test/articles-test.js
//  1. the record replay: the solution applied to the official scramble solves the cube (the site's own cube model and analysis)
//  2. every internal link in every article, in every language, goes to an address of the site (and, once built, to a page file)
//  3. every language has the same record, replay and video marks and the same link addresses as the English text,
//     the front matter has title, description, h1 and checked, and every source mark is in sources.json
//  4. each record value is written in one place only: the boxes read RECORDS, no article text carries a record time of its own in a box
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = process.cwd();
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; if (bad <= 60) console.log('PROBLEM ' + msg); } };

(async () => {
  const A = await import('file:///' + path.join(dir, 'tools', 'articles.mjs').replace(/\\/g, '/'));
  // ----- 1. replay
  global.window = global; global.Cube = require(dir + '/cube.js'); const AN = require(dir + '/analyze.js');
  for (const [id, r] of Object.entries(A.DATA.RECORDS)) {
    if (!r.solution) continue;
    const res = AN.analyse(r.scramble, r.solution, {});
    check(res.endSolved, id + ': the solution solves the official scramble');
    check(res.turns === r.turns, id + ': ' + r.turns + ' turns (' + res.turns + ')');
    check(!AN.analyse(r.scramble, r.solution + ' R', {}).endSolved, id + ': one turn more and it is not solved (the check can fail)');
    console.log(id + ': replay solves the official scramble: ' + res.endSolved + ', ' + res.turns + ' turns');
  }
  // ----- the site's addresses
  const store = {}; const c = { console, TT_LANG_CODE: 'en', navigator: { language: 'en', languages: ['en'] }, location: { href: 'https://example.invalid/', search: '', hash: '', pathname: '/' }, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, matchMedia: () => ({ matches: false }), addEventListener() {}, setTimeout, clearTimeout }; c.window = c; c.self = c; c.globalThis = c; vm.createContext(c);
  const run = (f) => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), c, { filename: f });
  run('i18n.js');
  for (const m of fs.readFileSync(path.join(dir, 'tt-load.js'), 'utf8').matchAll(/'(data\/[a-z0-9]+\.js)'/g)) if (m[1] !== 'data/gear.js') try { run(m[1]); } catch (e) { /* loaded once */ }
  run('data/site.js'); run('routes.js');
  const RT = c.TT_ROUTES.make(c.TT_SITE);
  const LANGS = c.TT_ROUTES.LANGS;
  const built = fs.existsSync(path.join(dir, 'the-cube', 'index.html'));
  // ----- 2. and 3.
  const en = {};
  for (const page of Object.keys(A.FILE_OF)) en[page] = A.read(page, 'en');
  for (const lang of LANGS) for (const page of Object.keys(A.FILE_OF)) {
    const a = A.read(page, lang), tag = lang + '/' + A.FILE_OF[page];
    check(a.lang === lang, tag + ': translated');
    for (const k of ['title', 'description', 'h1', 'checked']) check(!!a.meta[k], tag + ': front matter ' + k);
    check(a.meta.checked === en[page].meta.checked, tag + ': same "facts checked" date as English');
    check(!/\{\w+\.\w+\}/.test(A.fillRecords(a.meta.title + a.meta.description, lang)), tag + ': every {record} in the title and description is known');
    const links = A.linksOf(a.md);
    check(JSON.stringify(links) === JSON.stringify(A.linksOf(en[page].md)), tag + ': the same link addresses as English');
    for (const p of links) {
      const rel = p.slice(1), r = RT.resolve(rel);
      check(!!r || rel === 'news/', tag + ': ' + p + ' is an address of the site');
      if (built) check(fs.existsSync(path.join(dir, rel.startsWith('news/') ? rel : c.TT_ROUTES.withLang(lang, rel), 'index.html')), tag + ': ' + p + ' opens a page');
    }
    const marks = (md) => (md.match(/^\[\[\w+ \w+\]\]$/gm) || []).join();
    check(marks(a.md) === marks(en[page].md), tag + ': the same record/replay/video marks as English');
    for (const id of A.marksOf(a.md)) check(!!A.SOURCES[id], tag + ': source ' + id + ' is listed');
    check(JSON.stringify(A.marksOf(a.md)) === JSON.stringify(A.marksOf(en[page].md)), tag + ': the same source marks as English');
    const html = A.render(a.md, { lang, link: (p2, h) => '<a href="/' + p2 + '">' + h + '</a>', replayHref: () => '#' }).html;
    check(!/\[[HCSRW]\d+/.test(html), tag + ': no source mark is left in the page text');
    check(!/\*\*|\[\[/.test(html), tag + ': no Markdown is left in the page text');
  }
  // ----- 4. records: every box sentence is complete in every language
  for (const lang of LANGS) for (const id of Object.keys(A.DATA.RECORDS)) {
    const b = (A.DATA.BOX[lang] || {})[id];
    check(Array.isArray(b) && b.length === 3 && b[1].includes('{time}') && b[0].includes('{asOf}'), lang + ': box ' + id + ' has {asOf} and {time}');
  }
  for (const lang of LANGS) for (const page of Object.keys(A.FILE_OF)) {
    const md = A.read(page, lang).md;
    check(!/as of \d|Stand: \d/.test(md), lang + '/' + page + ': no "as of" date written outside the boxes');
  }
  console.log('internal links checked in ' + LANGS.length + ' languages' + (built ? ', against the built pages' : ' (not built yet: addresses only)'));
  console.log((bad ? bad + ' problems' : '0 problems') + ' in ' + n + ' checks (About the cube articles)');
  process.exitCode = bad ? 1 : 0;
})();

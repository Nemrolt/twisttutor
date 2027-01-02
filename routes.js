// The site's addresses: one table that turns a screen of the app into an address and an address back into a screen.
// Used by the app (app.js: the address bar, Back/Forward, the language switch) and by the page generator (tools/build.mjs),
// so the pre-made pages and the app always agree. Addresses are relative to the site's root ('' = home, 'algs/pll/' = PLL);
// the root itself is TT.BASE in the browser (works at a domain root and in a folder) and SITE in tools/site.mjs for the generator.
// English is at the root, the other languages in a folder: 'de/algs/pll/'. The words in an address are English in every language.
(function (root) {
  'use strict';
  const LANGS = ['en', 'de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'];
  const HREFLANG = { en: 'en', de: 'de', es: 'es', pt: 'pt-BR', vi: 'vi', hi: 'hi', zh: 'zh-Hans', ja: 'ja', fr: 'fr', pl: 'pl', it: 'it' };
  const LANG_NAMES = { en: 'English', de: 'Deutsch', es: 'Español', pt: 'Português', vi: 'Tiếng Việt', hi: 'हिन्दी', zh: '中文', ja: '日本語', fr: 'Français', pl: 'Polski', it: 'Italiano' };
  const PUZZLES = ['3x3', '2x2', '4x4', '5x5', '6x6', 'Pyraminx', 'Skewb', 'Megaminx', 'Square-1', 'Clock'];
  const puzzleSlug = (p) => String(p).toLowerCase();
  // course id -> its word in the address, under its puzzle (/3x3/cfop/)
  const COURSE_SLUG = { Beginner: 'beginner', CFOP2: 'cfop', Roux: 'roux', ZZ: 'zz', Petrus: 'petrus', Mehta: 'mehta', Heise: 'heise',
    BLD: 'blindfolded', 'BLD-3style': 'blindfolded-3-style', FMC: 'fewest-moves', Clock: 'beginner', '2x2': 'beginner', '4x4': 'beginner',
    '5x5': 'beginner', '6x6': 'beginner', Pyraminx: 'beginner', Skewb: 'beginner', Megaminx: 'beginner', 'Square-1': 'beginner',
    'Sq1-Vandenbergh': 'vandenbergh', Yau: 'yau', 'Mega-S2L': 's2l', 'Pyra-1flip': '1-flip', FingerTricks: 'finger-tricks' };
  // set ids whose word is not simply the id in small letters (no person's name; the puzzle in front for other puzzles)
  const SET_SLUG = { 'Skewb-Sarah': 'skewb-advanced', 'LEG-1': '2x2-leg-1', TCLL: '2x2-tcll',
    'COLL-OH': 'oh-coll', 'CMLL-OH': 'oh-cmll' }; // one-handed sets: 'oh-' in front, like oh-oll and oh-pll
  // the sets whose cases get an address of their own (site-plan §1.3, batch 1); the others show all cases on the set page
  const CASE_SETS = ['PLL', 'OLL', '2-Look-OLL', '2-Look-PLL'];
  // the printable sheets that get a page of their own (print/<word>/)
  const PRINT_SHEETS = { courses: ['Beginner', '2x2'], sets: ['2-Look-OLL', '2-Look-PLL', 'OLL', 'PLL', 'F2L', '2x2-Ortega'] };
  // the tool screens of the app (ids of app.js) -> address
  const TOOLS = { TIMER: 'timer/', FULL: 'solver/', SOLVER: 'cross-solver/', TRAIN: 'trainer/', DRILL: 'move-practice/', PLAY: 'free-play/', ANALYZE: 'solve-analysis/', GUIDE: 'guides/', FAV: 'favourites/' };
  // pages the app has no screen of its own for: the pre-made page stays on screen
  const PAGES = { 'about/': 'about', 'how-we-make-this/': 'how', 'contact/': 'contact', 'privacy/': 'privacy', 'site-notice/': 'notice', 'algs/': 'algs', 'notation/': 'notation', '3x3/methods/': 'methods', 'find-my-case/': 'findcase', 'challenge/': 'challenge', 'me/': 'me',
    // "About the cube": fact articles, made by the build from articles/<language>/*.md (no app screen: the pre-made page stays)
    'the-cube/': 'cube', 'rubiks-cube-history/': 'cube-history', 'rubiks-cube-pop-culture/': 'cube-pop-culture', 'speedcubing/': 'cube-speedcubing', 'rubiks-cube-world-record/': 'cube-world-record', 'fastest-woman-rubiks-cube/': 'cube-fastest-woman' };

  const slug = (s) => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\(aka [^)]*\)/gi, '').replace(/['’]/g, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const courseId = (c) => c.id || 'Beginner';
  function famOf(a) { return a.puzzle || (a.size && a.size !== 3 ? a.size + 'x' + a.size : a.id === 'Clock' || a.fam === 'Clock' ? 'Clock' : '3x3'); }

  function make(site) { // site = TT_SITE (data/site.js)
    const famC = (c) => { const r = site.CPATH_OF[courseId(c)]; return r ? r.fam : famOf(c); };
    const coursePath = (c) => puzzleSlug(famC(c)) + '/' + (COURSE_SLUG[courseId(c)] || slug(courseId(c))) + '/';
    const setSlug = (s) => {
      if (SET_SLUG[s.id]) return SET_SLUG[s.id];
      if (/-algs$/.test(s.id)) return puzzleSlug(site.famOf(s)) + '-course-cases';
      const w = slug(s.id), f = puzzleSlug(site.famOf(s));
      return f === '3x3' || w.startsWith(f + '-') ? w : f + '-' + w;
    };
    const setPath = (s) => 'algs/' + setSlug(s) + '/';
    const caseSlugCache = new Map();
    const caseSlugs = (s) => { // case -> its word, unique inside the set
      if (caseSlugCache.has(s)) return caseSlugCache.get(s);
      const m = new Map(), used = new Set();
      s.g.forEach((g) => g.c.forEach((k) => { let w = slug(k.n) || 'case', x = w, i = 2; while (used.has(x)) x = w + '-' + i++; used.add(x); m.set(k, x); }));
      caseSlugCache.set(s, m); return m;
    };
    const hasCasePages = (s) => CASE_SETS.includes(s.id);
    const casePath = (s, k) => setPath(s) + caseSlugs(s).get(k) + '/';
    // a course step: its number from the name ("Step 3 · ..."), else 0, and the words after the dot
    const stepNum = (g) => { const m = /Step (\d+)/.exec(g.n); return m ? +m[1] : 0; };
    const stepWords = (g) => slug(String(g.n).split(' · ').pop()).replace(/^step-\d+-/, '').replace(/^the-/, '') || 'step'; // the words after the last dot
    const stepSlugs = new Map();
    const stepSlug = (c, g) => {
      if (!stepSlugs.has(c)) { const m = new Map(), used = new Set(); c.g.forEach((x) => { let w = stepNum(x) + '-' + stepWords(x), y = w, i = 2; while (used.has(y)) y = w + '-' + i++; used.add(y); m.set(x, y); }); stepSlugs.set(c, m); }
      return stepSlugs.get(c).get(g);
    };
    const stepText = (g) => (g.t || []).concat((g.c || []).map((k) => k.h || '')).join(' ');
    // a step gets a page of its own when it has its own video part and enough text (site-plan §1.2); the others are sections of the course page
    const hasStepPage = (c, g) => !!(g.v && g.v.length) && stepText(g).length >= 400;
    const stepPath = (c, g) => coursePath(c) + stepSlug(c, g) + '/';
    const stepAnchor = (c, g) => 'step-' + stepSlug(c, g);

    const courses = site.COURSES, sets = site.ALGSETS;
    const byPath = new Map();
    const add = (path, r) => { if (!byPath.has(path)) byPath.set(path, Object.assign({ path }, r)); };
    add('', { kind: 'home' });
    for (const p of PUZZLES) if (courses.some((c) => famC(c) === p) || sets.some((s) => site.famOf(s) === p)) add(puzzleSlug(p) + '/', { kind: 'hub', puzzle: p });
    for (const c of courses) {
      add(coursePath(c), { kind: 'course', course: c, puzzle: famC(c) });
      for (const g of c.g) if (hasStepPage(c, g)) add(stepPath(c, g), { kind: 'step', course: c, step: g, puzzle: famC(c) });
    }
    for (const s of sets) {
      add(setPath(s), { kind: 'set', set: s, puzzle: site.famOf(s) });
      if (hasCasePages(s)) for (const g of s.g) for (const k of g.c) add(casePath(s, k), { kind: 'case', set: s, group: g, kase: k, puzzle: site.famOf(s) });
    }
    // printable sheets with a "... pdf" search behind them (site-plan §1.1, keywords #4, #12-17): a page each that explains the
    // sheet and opens it (print.html: print, or save as PDF); every other set and course prints from its own page in the app
    add('print/', { kind: 'printhub' });
    const printPaths = new Map();
    for (const id of PRINT_SHEETS.courses) { const c = courses.find((x) => courseId(x) === id); if (c) { const p = 'print/' + (id === 'Beginner' ? 'beginner' : puzzleSlug(famC(c)) + '-beginner') + '/'; printPaths.set(c, p); add(p, { kind: 'print', course: c, puzzle: famC(c) }); } }
    for (const id of PRINT_SHEETS.sets) { const s = sets.find((x) => x.id === id); if (s) { const p = 'print/' + setSlug(s) + '/'; printPaths.set(s, p); add(p, { kind: 'print', set: s, puzzle: site.famOf(s) }); } }
    const printPath = (x) => printPaths.get(x) || null;
    for (const [id, p] of Object.entries(TOOLS)) add(p, { kind: 'tool', tool: id });
    for (const [p, id] of Object.entries(PAGES)) add(p, { kind: 'page', page: id });

    // the buying guide: categories and guides (products are sections of their category page, site-plan §1.2)
    add('buying-guide/', { kind: 'gear', view: 'home', id: '' });
    add('buying-guide/find/', { kind: 'gear', view: 'find', id: '' }); // Find my cube (gearfind.js)
    const gearPaths = (g) => {
      if (!g) return;
      for (const c of g.cats || []) if (c && c.id) add('buying-guide/' + slug(c.id) + '/', { kind: 'gear', view: 'cat', id: c.id });
      for (const x of g.guide || []) if (x && x.id) add('buying-guide/guides/' + slug(x.id) + '/', { kind: 'gear', view: 'guide', id: x.id });
      if ((g.rules || []).length) add('buying-guide/rules/', { kind: 'gear', view: 'rules', id: '' });
    };

    // address -> what it shows; '' for home; null when nothing has that address
    function resolve(rel) {
      const r = split(rel);
      let p = r.path;
      if (p && !p.endsWith('/')) p += '/';
      const hit = byPath.get(p);
      if (hit) return Object.assign({ lang: r.lang }, hit);
      // the buying guide's addresses are known only once its data has loaded: say so by their shape
      let m = /^buying-guide\/(?:(rules)|guides\/([a-z0-9-]+)|([a-z0-9-]+))\/$/.exec(p);
      if (m) return { lang: r.lang, path: p, kind: 'gear', view: m[1] ? 'rules' : m[2] ? 'guide' : 'cat', slug: m[2] || m[3] || '', pending: true };
      // a case of a set without case pages, or a step without a page of its own: the set or course, opened there
      m = /^(algs\/[a-z0-9-]+\/)([a-z0-9-]+)\/$/.exec(p);
      if (m && byPath.get(m[1]) && byPath.get(m[1]).kind === 'set') { const s = byPath.get(m[1]).set, k = [...caseSlugs(s)].find(([, w]) => w === m[2]); if (k) return { lang: r.lang, path: p, kind: 'case', set: s, kase: k[0], puzzle: site.famOf(s), nopage: true }; }
      m = /^([a-z0-9-]+\/[a-z0-9-]+\/)([0-9]+-[a-z0-9-]+)\/$/.exec(p);
      if (m && byPath.get(m[1]) && byPath.get(m[1]).kind === 'course') { const c = byPath.get(m[1]).course, g = c.g.find((x) => stepSlug(c, x) === m[2]); if (g) return { lang: r.lang, path: p, kind: 'step', course: c, step: g, puzzle: famC(c), nopage: true }; }
      return null;
    }
    // the old # links of the app -> the new address ('' = home), or null
    function fromHash(hash, gear) {
      let m = /^#(set|course)=([^&]{1,60})$/.exec(hash || '');
      if (m) {
        let id = ''; try { id = decodeURIComponent(m[2]); } catch (e) { return null; }
        const x = m[1] === 'course' ? courses.find((c) => courseId(c) === id) : sets.find((s) => s.id === id);
        return x ? (m[1] === 'course' ? coursePath(x) : setPath(x)) : null;
      }
      if (/^#(privacy)$/.test(hash)) return 'privacy/';
      if (/^#(notice)$/.test(hash)) return 'site-notice/';
      m = /^#gear(?:=([^&]{0,80}))?$/.exec(hash || '');
      if (m) {
        let v = ''; try { v = decodeURIComponent(m[1] || ''); } catch (e) { return 'buying-guide/'; }
        const k = /^(cat|guide):(.*)$/.exec(v);
        if (!v) return 'buying-guide/';
        if (v === 'rules') return 'buying-guide/rules/';
        if (v === 'find') return 'buying-guide/find/';
        if (k && k[1] === 'cat') return 'buying-guide/' + slug(k[2]) + '/';
        if (k) { const g = 'buying-guide/guides/' + slug(k[2]) + '/'; return MOVED[g] || g; } // a guide renamed in v75: its new address
        const pr = gear && (gear.products || []).find((x) => x.id === v); // a product: a section of its category page
        return pr ? 'buying-guide/' + slug(pr.cat) + '/#' + slug(pr.id) : null;
      }
      return null;
    }
    return { printPath, coursePath, setPath, setSlug, casePath, caseSlugs, hasCasePages, stepPath, stepSlug, stepAnchor, hasStepPage, stepNum, famC, resolve, fromHash, gearPaths, all: () => [...byPath.values()], byPath };
  }

  // old addresses -> the page that has the same now (the 5x5 and 6x6 steps got new numbers and names in v62 and v63, the Megaminx steps in v65, the Pyraminx steps in v66).
  // The app goes there at once; the build writes a small page at each old address that forwards to the new one.
  const MOVED = {
    // 5x5, v60 and v61
    '5x5/beginner/2-first-two-centres/': '5x5/beginner/1-white-centre/',
    '5x5/beginner/4-join-the-edges/': '5x5/beginner/4-edges/',
    '5x5/beginner/5-last-edges/': '5x5/beginner/4-edges/',
    '5x5/beginner/6-solve-it-like-a-3x3/': '5x5/beginner/5-white-cross/',
    // 5x5, v62
    '5x5/beginner/1-first-two-centres/': '5x5/beginner/1-white-centre/',
    '5x5/beginner/2-last-four-centres/': '5x5/beginner/3-last-four-centres/',
    '5x5/beginner/3-join-the-edges/': '5x5/beginner/4-edges/',
    '5x5/beginner/4-last-edges/': '5x5/beginner/4-edges/',
    // 6x6, v60 and v61
    '6x6/beginner/2-first-two-centres/': '6x6/beginner/1-white-centre/',
    '6x6/beginner/4-join-the-edges/': '6x6/beginner/4-edges/',
    '6x6/beginner/5-last-edge/': '6x6/beginner/4-edges/',
    '6x6/beginner/6-solve-it-like-a-3x3-with-parity/': '6x6/beginner/5-white-cross/',
    // 6x6 steps of v62 (renamed in v64)
    '6x6/beginner/1-first-two-centres/': '6x6/beginner/1-white-centre/',
    '6x6/beginner/2-last-four-centres/': '6x6/beginner/3-last-four-centres/',
    '6x6/beginner/3-join-the-edges/': '6x6/beginner/4-edges/',
    '6x6/beginner/4-last-edge/': '6x6/beginner/4-edges/',
    // Megaminx, v65 (the course was rebuilt on its video's steps)
    'megaminx/beginner/2-first-layers/': 'megaminx/beginner/1-white-star/',
    'megaminx/beginner/3-edges-from-the-top/': 'megaminx/beginner/3-one-face-after-another/',
    'megaminx/beginner/4-star-on-top/': 'megaminx/beginner/4-grey-star/',
    'megaminx/beginner/5-top-edges-in-place/': 'megaminx/beginner/5-line-up-the-star/',
    // Pyraminx, v66 (the course was rebuilt on its video's steps)
    'pyraminx/beginner/2-tips-and-corners/': 'pyraminx/beginner/', // steps 1 and 2 are short: no own page
    'pyraminx/beginner/3-bottom-edges/': 'pyraminx/beginner/3-yellow-edges/',
    // v71: every tool and article at a flat address (the owner's choice); /the-cube/ stays as the overview of the articles
    // v74: the Practice and Solve tabs have no screen of their own; typed addresses go to the screen each tab opens first
    'practice/': 'algs/',
    'solve/': 'solver/',
    // v75: the owner's address clean-up (flat tool addresses, 'oh-' in front, buying-guide guides named for what they are)
    'solver/cross/': 'cross-solver/',
    'analysis/': 'solve-analysis/',
    'algs/coll-oh/': 'algs/oh-coll/',
    'algs/cmll-oh/': 'algs/oh-cmll/',
    'learn/': '', // the Learn tab has no screen of its own: home shows the courses
    'buying-guide/guides/start/': 'buying-guide/guides/first-speed-cube/',
    'buying-guide/guides/finish/': 'buying-guide/guides/uv-coating-and-finish/',
    'buying-guide/guides/core/': 'buying-guide/guides/core-magnets-and-ball-core/',
    'buying-guide/guides/size/': 'buying-guide/guides/cube-size/',
    'buying-guide/guides/setup/': 'buying-guide/guides/factory-setup-and-weight/',
    'buying-guide/guides/avoid/': 'buying-guide/guides/cubes-to-avoid/',
    'buying-guide/guides/lube/': 'buying-guide/guides/kinds-of-cube-lube/',
    'buying-guide/guides/lube-how/': 'buying-guide/guides/how-to-lube/',
    'buying-guide/guides/lube-rules/': 'buying-guide/guides/which-lube-where/',
    'buying-guide/guides/timers/': 'buying-guide/guides/timers-and-mats/',
    'practice/moves/': 'move-practice/',
    'practice/free-play/': 'free-play/',
    'the-cube/history/': 'rubiks-cube-history/',
    'the-cube/pop-culture/': 'rubiks-cube-pop-culture/',
    'the-cube/speedcubing/': 'speedcubing/',
    'the-cube/world-record/': 'rubiks-cube-world-record/',
    'the-cube/fastest-woman/': 'fastest-woman-rubiks-cube/',
  };
  // an old address ('de/5x5/beginner/2-first-two-centres/') -> its new address in the same language, or null
  function moved(rel) {
    const r = split(rel); let p = r.path;
    if (p && !p.endsWith('/')) p += '/';
    return Object.prototype.hasOwnProperty.call(MOVED, p) ? withLang(r.lang, MOVED[p]) : null;
  }

  // 'de/algs/pll/' -> { lang: 'de', path: 'algs/pll/' }
  function split(rel) {
    rel = String(rel || '').replace(/^\/+/, '').replace(/[?#].*$/, '');
    const m = /^([a-z]{2})(?:\/|$)(.*)$/.exec(rel);
    if (m && LANGS.indexOf(m[1]) > 0) return { lang: m[1], path: m[2] };
    return { lang: 'en', path: rel };
  }
  const withLang = (lang, path) => (lang && lang !== 'en' ? lang + '/' : '') + (path || '');

  root.TT_ROUTES = { LANGS, HREFLANG, LANG_NAMES, PUZZLES, CASE_SETS, TOOLS, PAGES, MOVED, moved, slug, split, withLang, make, puzzleSlug };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TT_ROUTES;
})(typeof window !== 'undefined' ? window : globalThis);

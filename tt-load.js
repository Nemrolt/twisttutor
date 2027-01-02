// Loads the app's scripts without stopping the page from showing.
// Every page has ONE script tag: <script src="(path to the site's root)tt-load.js" defer></script>.
// This file works out where the site's root is from its own address, so the same files work at a domain root
// (twistmentor.com/) and in a folder (nemrolt.github.io/twisttutor/).
// - "start": the files the app needs before it can draw its first screen. They are fetched all at once and run in this order.
// - the other parts are fetched only when a screen needs them: TT.need('gear').then(...)
// The language file of the page's language is fetched together with the start files; the buying guide's translations
// come with the buying guide.
(function () {
  'use strict';
  var LANGS = ['en', 'de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it'];
  var DATA = ['data/algs.js', 'data/sets2.js', 'data/sets3.js', 'data/sets4.js', 'data/sets5.js', 'data/sets6.js', 'data/sets7.js', 'data/sets8.js', 'data/sets9.js', 'data/sets10.js', 'data/sets11.js',
    'data/extra.js', 'data/extra2.js', 'data/learn.js', 'data/more.js', 'data/other.js', 'data/sq1.js', 'data/extra3.js', 'data/extra4.js', 'data/extra5.js'];
  var PARTS = {
    // the app ({lang} = the page's language file, left out for English)
    start: ['i18n.js', '{lang}'].concat(DATA, ['data/stepvideos.js', 'data/site.js', 'routes.js', 'cube.js', 'logo.js', 'solver.js', 'puzzles.js', 'print/button.js', 'guide.js', 'app.js']),
    // the printable sheet (print.html)
    print: ['i18n.js', '{lang}'].concat(DATA, ['data/site.js', 'cube.js', 'puzzles.js', 'print/picture.js', 'print/sheet.js']),
    gear: ['data/gear.js', 'gearfacts.js', 'gearfind.js', '{lang:gear}'], // the buying guide: 600 KB that only the buying guide uses
    scan: ['scan.js', 'scancube.js', 'scanpuz.js', 'scanlive.js'], // the camera scan
    solve: ['solver4.js', 'solver5.js', 'megasolver.js'], // "solve my puzzle" for the 4x4, 5x5 and Megaminx
    findcase: ['findcase.js'], clip: ['clip.js'], analyze: ['analyze.js'], duel: ['duel.js'], bld: ['bld.js'], move: ['move.js'], // fetched when first used (app.js withPart)
    seo: ['data/seo.js'], // page titles in 8 languages: only needed when the app changes the screen (the pre-made page already has its own)
  };
  // Bundles (tools/build.mjs): the files of a part joined into one file, so a visitor downloads 3 files instead of 38.
  // The source files stay as they are for editing and for the tests; add ?tt-dev to an address to load them one by one.
  var B = /*B*/{"start":[{"file":"bundle/data.js","files":["data/algs.js","data/sets2.js","data/sets3.js","data/sets4.js","data/sets5.js","data/sets6.js","data/sets7.js","data/sets8.js","data/sets9.js","data/sets10.js","data/sets11.js","data/extra.js","data/extra2.js","data/learn.js","data/more.js","data/other.js","data/sq1.js","data/extra3.js","data/extra4.js","data/extra5.js","data/stepvideos.js","data/site.js"]},{"file":"bundle/app.js","files":["routes.js","cube.js","logo.js","solver.js","puzzles.js","print/button.js","guide.js","app.js"]}],"print":[{"file":"bundle/data.js","files":["data/algs.js","data/sets2.js","data/sets3.js","data/sets4.js","data/sets5.js","data/sets6.js","data/sets7.js","data/sets8.js","data/sets9.js","data/sets10.js","data/sets11.js","data/extra.js","data/extra2.js","data/learn.js","data/more.js","data/other.js","data/sq1.js","data/extra3.js","data/extra4.js","data/extra5.js","data/stepvideos.js","data/site.js"]},{"file":"bundle/print.js","files":["cube.js","puzzles.js","print/picture.js","print/sheet.js"]}],"scan":[{"file":"bundle/scan.js","files":["scan.js","scancube.js","scanpuz.js","scanlive.js"]}],"solve":[{"file":"bundle/solve.js","files":["solver4.js","solver5.js","megasolver.js"]}]}/*B*/;
  window.TT_SRC_PARTS = JSON.parse(JSON.stringify(PARTS));
  var dev = /[?&]tt-dev\b/.test(String(location.search || ''));
  if (!dev) Object.keys(B).forEach(function (k) {
    B[k].forEach(function (b) {
      var list = [], put = false;
      PARTS[k].forEach(function (f) { if (b.files.indexOf(f) < 0) list.push(f); else if (!put) { list.push(b.file); put = true; } });
      PARTS[k] = list;
    });
  });
  // which parts each kind of screen fetches when it opens (read by tools/measure.mjs; the app asks with TT.need)
  window.TT_PARTS = { later: ['findcase.js', 'analyze.js', 'duel.js', 'bld.js', 'move.js'], start: PARTS.start.filter(function (f) { return f.charAt(0) !== '{'; }), print: PARTS.print.filter(function (f) { return f.charAt(0) !== '{'; }), views: { home: [], course: [], set: [], timer: [], scan: PARTS.scan.concat(PARTS.solve), gear: PARTS.gear.filter(function (f) { return f.charAt(0) !== '{'; }) } };
  // file -> version (a short hash of its content), written here by tools/build.mjs: a changed file gets a new address,
  // so browsers and the offline copy may keep the old one without asking the server again
  var V = /*V*/{"analyze.js":"f9da063e","app.css":"5ff58755","app.js":"0d5d5a7a","bld.js":"5a8143e4","bundle/app.js":"d3304616","bundle/data.js":"68742db9","bundle/print.js":"28fd5046","bundle/scan.js":"bad6da15","bundle/solve.js":"a24a4fcd","clip.js":"1f9ff5c1","cube.js":"be02316c","data/algs.js":"b130fd9e","data/extra.js":"ff66e4eb","data/extra2.js":"d040fec9","data/extra3.js":"e65c8602","data/extra4.js":"adfa6114","data/extra5.js":"59a3e3cf","data/gear.js":"6a567ba8","data/learn.js":"f314b741","data/more.js":"d14495e5","data/other.js":"29b3435a","data/seo.js":"ab4a9e15","data/sets10.js":"295895fd","data/sets11.js":"2f50a20b","data/sets2.js":"fc7828f6","data/sets3.js":"47b07c24","data/sets4.js":"345c68e5","data/sets5.js":"62c082e6","data/sets6.js":"484d04d7","data/sets7.js":"b59267f1","data/sets8.js":"2ef2084e","data/sets9.js":"4ea45b46","data/site.js":"b8c90655","data/sq1.js":"96662164","data/stepvideos.js":"973a4a61","duel.js":"84a2d187","findcase.js":"8a462349","gearfacts.js":"988eceb8","gearfind.js":"d558fb43","guide.js":"c2d285c9","i18n.js":"9b8cd1d4","lang/de.gear.js":"e3d0e880","lang/de.js":"82363789","lang/es.gear.js":"b7a24e44","lang/es.js":"1ee7503d","lang/fr.gear.js":"09db121f","lang/fr.js":"67eb2cc4","lang/hi.gear.js":"8c555b53","lang/hi.js":"d3c05488","lang/it.gear.js":"da43d877","lang/it.js":"61d164d8","lang/ja.gear.js":"b57e8338","lang/ja.js":"44aad272","lang/pl.gear.js":"5e356b32","lang/pl.js":"36e9dafb","lang/pt.gear.js":"60f06b39","lang/pt.js":"54ee7d5f","lang/vi.gear.js":"498c3552","lang/vi.js":"935dc1ef","lang/zh.gear.js":"d42f017f","lang/zh.js":"2d4d3a92","logo.js":"e5fd5d2d","megasolver.js":"7aaf4a85","move.js":"8064cb22","print/button.js":"5e1aebcd","print/picture.js":"5d2cede4","print/sheet.js":"9071118f","puzzles.js":"7e284ed4","routes.js":"6fc21487","scan.js":"9269c3e3","scancube.js":"327e5a7a","scanlive.js":"ce08cb68","scanpuz.js":"53f4bdb3","solver.js":"4d4b40a0","solver4.js":"ac94279b","solver5.js":"dcffacde"}/*V*/;
  window.TT_FILE_V = V;
  if (window.TT_MEASURE) return;

  var me = document.currentScript || document.querySelector('script[src*="tt-load.js"]');
  var BASE = me ? me.src.replace(/tt-load\.js(?:[?#].*)?$/, '') : new URL('./', location.href).href;
  var url = function (f) { return BASE + (V[f] ? 'v/' + V[f] + '/' + f : f); }; // the version in the path: kept for a year (_headers)
  // the page's own files (icon, manifest, logo) are written relative to the page; the app changes the address without loading
  // a new page, which would make the browser look for them in the wrong folder: they get their full address now
  [].forEach.call(document.querySelectorAll('head link[href]:not([rel=canonical]):not([rel=alternate]), #logo img'), function (e) {
    var k = e.tagName === 'IMG' ? 'src' : 'href', v = e.getAttribute(k) || '';
    if (v && !/^([a-z]+:|\/)/i.test(v)) e.setAttribute(k, e[k]);
  });

  // The page's language: the first folder of the address (/de/...); no folder = English.
  // On the home page a language chosen earlier (saved as tt-lang) opens that language's home page instead.
  var part = (me && me.getAttribute('data-part')) || 'start';
  var rel = location.href.replace(/[?#].*$/, ''); rel = rel.indexOf(BASE) === 0 ? rel.slice(BASE.length) : location.pathname.replace(/^\//, '');
  var first = (/^([a-z]{2})(?:\/|$)/.exec(rel) || [])[1];
  var lang = first && LANGS.indexOf(first) > 0 ? first : '';
  var inPath = !!lang;
  var saved = '';
  try { saved = localStorage.getItem('tt-lang') || ''; } catch (e) { /* blocked */ }
  var q = (/[?&]lang=([a-z]{2})\b/.exec(location.search) || [])[1] || '';
  if (!lang && part === 'print') { // the printable sheet: the language the app asked for, else the saved one, else the browser's
    lang = q || saved || (navigator.language || 'en').slice(0, 2).toLowerCase();
    if (LANGS.indexOf(lang) < 0) lang = 'en';
  } else if (!lang) {
    lang = 'en';
    var want = saved || q;
    var made = document.documentElement.hasAttribute('data-tt-page'); // a page made by tools/build.mjs: the language folders exist
    if (made && want && want !== 'en' && LANGS.indexOf(want) > 0 && (rel === '' || rel === 'index.html')) {
      location.replace(BASE + want + '/' + location.hash);
      return;
    }
  }
  window.TT_LANG_CODE = lang;
  // A first-time visitor on an English page whose browser prefers another of the site's languages: a small hint in the header
  // ("Auf Deutsch weiter"). One tap opens the same page in that language; nothing switches by itself (Google's advice), and the
  // hint never covers the page. × hides it for good (tt-langhint).
  var HINT = { de: 'Auf Deutsch weiter', es: 'Continuar en español', pt: 'Continuar em português', vi: 'Xem bằng tiếng Việt', hi: 'हिन्दी में देखें', zh: '使用中文浏览', ja: '日本語で見る', fr: 'Continuer en français', pl: 'Przejdź na polski', it: 'Continua in italiano' };
  var hinted = '';
  try { hinted = localStorage.getItem('tt-langhint') || ''; } catch (e) { hinted = '1'; }
  if (part === 'start' && !inPath && !saved && !hinted && document.documentElement.hasAttribute('data-tt-page')) {
    var pref = '';
    [].concat(navigator.languages || [], navigator.language || []).some(function (l) { var c = String(l).slice(0, 2).toLowerCase(); if (LANGS.indexOf(c) >= 0) { pref = c; return true; } return false; });
    var head = document.querySelector('header'), find = document.getElementById('find');
    if (pref && pref !== 'en' && head && find) {
      var box = document.createElement('span'), go = document.createElement('a'), no = document.createElement('button');
      box.id = 'langhint'; box.className = 'notr'; box.lang = pref;
      go.href = BASE + pref + '/' + rel.replace(/^index\.html$/, '') + location.hash; go.textContent = '🌐 ' + HINT[pref];
      go.onclick = function () { try { localStorage.setItem('tt-lang', pref); } catch (e) { /* blocked */ } };
      no.type = 'button'; no.textContent = '×'; no.setAttribute('aria-label', 'English');
      no.onclick = function () { try { localStorage.setItem('tt-langhint', '1'); } catch (e) { /* blocked */ } box.remove(); document.documentElement.classList.remove('tt-hint'); };
      box.appendChild(go); box.appendChild(no);
      head.insertBefore(box, find);
      document.documentElement.classList.add('tt-hint');
    }
  }
  var fill = function (list) {
    var out = [];
    list.forEach(function (f) {
      if (f === '{lang}') { if (lang !== 'en') out.push('lang/' + lang + '.js'); }
      else if (f === '{lang:gear}') { if (lang !== 'en') out.push('lang/' + lang + '.gear.js'); }
      else out.push(f);
    });
    return out;
  };

  // scripts added by a script do not stop the page; async = false keeps their order
  var seen = {};
  function add(f) {
    if (seen[f]) return seen[f];
    seen[f] = new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = url(f); s.async = false;
      s.onload = function () { seen[f].done = true; ok(); };
      s.onerror = function () { delete seen[f]; bad(new Error('could not load ' + f)); };
      document.head.appendChild(s);
    });
    return seen[f];
  }
  var have = {};
  window.TT = {
    BASE: BASE,
    lang: lang,
    langInPath: inPath,
    url: url,
    // fetch a part once; resolves when all its files have run (offline and never fetched: rejects)
    need: function (name) {
      if (!have[name]) {
        have[name] = Promise.all(fill(PARTS[name] || []).map(add));
        have[name].catch(function () { delete have[name]; });
      }
      return have[name];
    },
    has: function (name) { return fill(PARTS[name] || []).every(function (f) { return seen[f] && seen[f].done; }); },
  };
  var list = fill(PARTS[part]);
  list.forEach(function (f) { add(f).catch(function () {}); });
  // when the last start file has run: translate the page (i18n.js) and say the app is ready
  add(list[list.length - 1]).then(function () {
    if (window.i18n && window.i18n.boot) window.i18n.boot();
    document.documentElement.classList.add('tt-ready');
    try { performance.mark('tt-ready'); } catch (e) { /* old browser */ }
    // the offline copy (only from a web address, not from a file on disk)
    if (part === 'start' && 'serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register(BASE + 'sw.js').catch(function () { /* storage blocked: online only */ });
    try { window.dispatchEvent(new Event('tt-ready')); } catch (e) { /* old browser */ }
  }, function () {
    // offline and the app files were never saved: say so instead of leaving a blank page
    var p = document.createElement('p');
    p.style.cssText = 'margin:40px auto;max-width:420px;text-align:center;font:17px/1.5 system-ui,sans-serif';
    p.textContent = 'TwistMentor could not load. Check your internet connection and reload the page.';
    document.body.appendChild(p);
  });
})();

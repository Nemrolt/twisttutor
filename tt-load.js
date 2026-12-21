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
  var LANGS = ['en', 'de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja'];
  var DATA = ['data/algs.js', 'data/sets2.js', 'data/sets3.js', 'data/sets4.js', 'data/sets5.js', 'data/sets6.js', 'data/sets7.js', 'data/sets8.js', 'data/sets9.js', 'data/sets10.js', 'data/sets11.js',
    'data/extra.js', 'data/extra2.js', 'data/learn.js', 'data/more.js', 'data/other.js', 'data/sq1.js', 'data/extra3.js', 'data/extra4.js', 'data/extra5.js'];
  var PARTS = {
    // the app ({lang} = the page's language file, left out for English)
    start: ['i18n.js', '{lang}'].concat(DATA, ['data/stepvideos.js', 'cube.js', 'logo.js', 'bld.js', 'solver.js', 'findcase.js', 'puzzles.js', 'analyze.js', 'print/button.js', 'guide.js', 'duel.js', 'app.js']),
    // the printable sheet (print.html)
    print: ['i18n.js', '{lang}'].concat(DATA, ['cube.js', 'puzzles.js', 'print/sheet.js']),
    gear: ['data/gear.js', '{lang:gear}'], // the buying guide: 600 KB that only the buying guide uses
    scan: ['scan.js', 'scancube.js', 'scanpuz.js', 'scanlive.js'], // the camera scan
    solve: ['solver4.js', 'solver5.js', 'megasolver.js'], // "solve my puzzle" for the 4x4, 5x5 and Megaminx
  };
  // which parts each kind of screen fetches when it opens (read by tools/measure.mjs; the app asks with TT.need)
  window.TT_PARTS = { start: PARTS.start.filter(function (f) { return f.charAt(0) !== '{'; }), views: { home: [], course: [], set: [], timer: [], scan: PARTS.scan.concat(PARTS.solve), gear: PARTS.gear.filter(function (f) { return f.charAt(0) !== '{'; }) } };
  if (window.TT_MEASURE) return;

  var me = document.currentScript || document.querySelector('script[src$="tt-load.js"]');
  var BASE = me ? me.src.replace(/tt-load\.js(?:[?#].*)?$/, '') : new URL('./', location.href).href;
  var V = window.TT_V || {}; // file -> version, written into the page by tools/build.mjs (an unknown file loads without one)
  var url = function (f) { return BASE + f + (V[f] ? '?v=' + V[f] : ''); };

  // The page's language: the first folder of the address (/de/...), else the saved choice, else the browser's language.
  var rel = location.href.indexOf(BASE) === 0 ? location.href.slice(BASE.length) : location.pathname.replace(/^\//, '');
  var first = (/^([a-z]{2})(?:\/|$)/.exec(rel) || [])[1];
  var lang = first && LANGS.indexOf(first) > 0 ? first : '';
  var inPath = !!lang;
  if (!lang) {
    try { lang = localStorage.getItem('tt-lang') || ''; } catch (e) { /* blocked */ }
    var q = /[?&]lang=([a-z]{2})\b/.exec(location.search); if (!lang && q) lang = q[1];
    if (!lang) lang = (navigator.language || 'en').slice(0, 2).toLowerCase();
    if (LANGS.indexOf(lang) < 0) lang = 'en';
  }
  window.TT_LANG_CODE = lang;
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
  var part = (me && me.getAttribute('data-part')) || 'start';
  var list = fill(PARTS[part]);
  list.forEach(function (f) { add(f).catch(function () {}); });
  // when the last start file has run: translate the page (i18n.js) and say the app is ready
  add(list[list.length - 1]).then(function () {
    if (window.i18n && window.i18n.boot) window.i18n.boot();
    document.documentElement.classList.add('tt-ready');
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

// First-visit guide: where things are.
// 1) On the first visit, Home gets a dimmed layer with one short line above each of the four tabs (below them on a computer).
// 2) The first time Learn, Solve, Practice or Me is opened from the tab bar, a light card under the bright row of small tabs says what each one is for.
// A tap anywhere closes it. Each layer shows once, never right after another tip, and never for someone who used the site before.
// Me > Help > "Show the guide again" brings it back. State: localStorage 'tt-guide'.
// 3) Home > "I'm new" asks first which puzzle to learn (TTGuide.pick, called by app.js), in the same light card.
// Loaded before app.js (so it can tell a first visit from a returning one); it starts working once the page is built.
(function () {
  'use strict';
  const KEY = 'tt-guide';
  const SECS = ['learn', 'solve', 'practice', 'me']; // the order of the buttons in #sets
  const TABS = {
    learn: ['Courses, step by step', 'Courses that teach you to solve, step by step.'],
    solve: ['Solve your own cube', 'Enter your scrambled cube and get the moves.'],
    practice: ['Algorithms and timer', 'Look up algorithms, train them, time your solves.'],
    me: ['Progress and settings', 'Your progress, badges, settings and help.'],
  };
  const NAMES = { learn: 'Learn', solve: 'Solve', practice: 'Practice', me: 'Me' };
  // the small tabs, in the order the site shows them, with one line each
  const SUBS = {
    learn: [['Courses', 'Lessons for each puzzle, step by step. Start here if you are new.'], ['Move practice', 'Learn what letters like R and U′ mean by turning along.'], ['Guides', 'What to learn next, sheets to print, patterns and more.']],
    solve: [['Solve my cube', 'Enter the colours of your cube and get every move to solve it.'], ['Only the cross', 'Only the first step: the shortest way to make the white cross.'], ['Find my case', 'Enter your cube and find the case you have.'], ['Cross cases', 'Common white-cross positions and how to solve each one.']],
    practice: [['Timer', 'Time your solves and see yourself get faster.'], ['Algorithms', 'Look up and watch every algorithm, by puzzle and method.'], ['Trainer', 'Quizzes you on the algorithms you are learning.'], ['Free play', 'A cube on the screen to turn and try things.'], ['Favourites', 'The cases you starred, in one place.']],
    me: [['Overview', 'Your streak, learned cases and best times.'], ['Badges', 'Rewards you earn while you learn and practise.'], ['Settings', 'Language, light or dark look, and other options.'], ['Help', 'Cube words explained, and this guide again.']],
  };
  const TITLE = { learn: 'What you find in Learn', solve: 'What you find in Solve', practice: 'What you find in Practice', me: 'What you find in Me' };

  // ---------- state ----------
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let G = null;
  try { G = JSON.parse(get(KEY) || 'null'); } catch (e) { G = null; }
  if (!G || typeof G !== 'object') {
    // Used the site before (anything saved by it, from before this guide existed)? Then everything counts as seen.
    let used = false;
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('tt-') && k !== KEY && k !== 'tt-lang' && k !== 'tt-theme') { used = true; break; } } } catch (e) { used = true; } // tt-lang, tt-theme: the language, or light/dark from a news page, may be set before anything else
    G = used ? { v: 1, bar: 1, learn: 1, solve: 1, practice: 1, me: 1 } : { v: 1 };
    save();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { /* private mode: the guide may show again next time */ } }
  const startHash = location.hash; // opened from a shared link: what the link shows comes first

  // ---------- look ----------
  const CSS = `
#gov { position: fixed; inset: 0; z-index: 88; background: rgba(5, 8, 18, .62); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); cursor: pointer; font-family: var(--ui); -webkit-tap-highlight-color: transparent; }
#gov:focus { outline: none; }
body.gov-on .gov-lift { position: relative; z-index: 89; pointer-events: none; }
body.gov-on #sets.gov-lift, body.gov-on header.gov-lift { z-index: 89; }
@media (max-width: 700px) { body.gov-on #sets { z-index: 89; } }
body.gov-on #subnav.gov-lift { border-radius: 0 0 16px 16px; }
body.gov-on .metabs.gov-lift { background: var(--bg); border-radius: 16px; box-shadow: 0 0 0 8px var(--bg); }
body.gov-phone header.gov-lift { border-bottom-color: transparent; }
body.gov-phone header.gov-lift::before { opacity: 0; }
body.gov-phone header.gov-lift > :not(#sets) { opacity: 0; }
.gov-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.gov-tabs { list-style: none; margin: 0; padding: 0; }
.gov-tabs li { position: absolute; text-align: center; font-size: 15px; line-height: 1.3; font-weight: 600; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, .5); overflow-wrap: normal; word-break: normal; hyphens: auto; }
@media (max-width: 700px) { .gov-tabs li { font-size: 13px; } }
.gov-chev, .gov-arrow { position: absolute; display: block; width: 22px; height: 13px; color: rgba(225, 235, 255, .62); pointer-events: none;
  filter: drop-shadow(0 0 4px rgba(120, 170, 255, .85)) drop-shadow(0 0 10px rgba(120, 170, 255, .45)) blur(.4px); }
.gov-chev svg, .gov-arrow svg { display: block; }
.gov-chev { left: var(--n, 50%); margin-left: -11px; top: calc(100% + 8px); }
@media (min-width: 701px) { .gov-chev { top: auto; bottom: calc(100% + 8px); transform: rotate(180deg); } }
.gov-arrow { margin-left: -11px; transform: rotate(180deg); }
.gov-card { position: absolute; left: 12px; right: 12px; background: #FFFFFF; color: #0E1424; border-radius: 18px; box-shadow: 0 2px 6px rgba(14, 20, 36, .08), 0 24px 60px -12px rgba(0, 0, 0, .5); text-align: left; }
html:not([data-theme=light]) .gov-card { background: #EEF1F8; }
@media (min-width: 701px) { .gov-card { right: auto; width: 440px; } }
.gov-card ul { list-style: none; margin: 0; padding: 4px 0; }
.gov-card li { padding: 11px 18px 12px; }
.gov-card li + li { border-top: 1px solid rgba(14, 20, 36, .11); margin-left: 18px; padding-left: 0; }
.gov-card b { display: block; font-size: 15px; font-weight: 600; line-height: 1.3; color: #0E1424; }
.gov-card span { display: block; margin-top: 2px; font-size: 14px; line-height: 1.4; color: #5A6478; }
.gov-card li.cur b { color: #1C58D4; }
.gov-close { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); min-height: 44px; padding: 0 18px; border: 0; border-radius: 12px; background: #EEF1F8; color: #0E1424; font: 600 15px var(--ui); }
.gov-close:not(:focus-visible) { width: 1px; height: 1px; min-height: 0; padding: 0; overflow: hidden; clip: rect(0 0 0 0); }
.gov-close:focus-visible { outline: 2px solid #6BA4FF; outline-offset: 2px; }
@keyframes gov-pull { 0%, 100% { translate: 0 0; } 38% { translate: 0 calc(var(--dir) * 5px); } 60% { translate: 0 calc(var(--dir) * -1.5px); } 76% { translate: 0 0; } }
@keyframes gov-glow { 0%, 100% { opacity: .55; } 38% { opacity: 1; } }
.gov-tabs li, .gov-card, .gov-arrow { animation: gov-pull 2.8s cubic-bezier(.45, 0, .35, 1) infinite; }
.gov-chev, .gov-arrow svg { animation: gov-glow 2.8s cubic-bezier(.45, 0, .35, 1) infinite; }
.gov-tabs li { --dir: 1; }
@media (min-width: 701px) { .gov-tabs li { --dir: -1; } }
.gov-card, .gov-arrow { --dir: -1; }
@media (prefers-reduced-motion: reduce) { .gov-tabs li, .gov-card, .gov-arrow, .gov-chev, .gov-arrow svg { animation: none; } }
@media (prefers-reduced-transparency: reduce) { #gov { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(5, 8, 18, .9); } }
@media (forced-colors: active) { #gov { background: Canvas; } .gov-card { border: 1px solid CanvasText; } .gov-tabs li { color: CanvasText; } .gov-chev, .gov-arrow { color: CanvasText; filter: none; } }
#gpk { position: fixed; inset: 0; z-index: 88; display: flex; align-items: center; justify-content: center; padding: max(16px, env(safe-area-inset-top)) 12px max(16px, env(safe-area-inset-bottom)); background: rgba(5, 8, 18, .62); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); font-family: var(--ui); -webkit-tap-highlight-color: transparent; }
.gpk-card { position: relative; width: 100%; max-width: 480px; max-height: 100%; overflow-y: auto; overscroll-behavior: contain; padding: 18px 16px 16px; background: #FFFFFF; color: #0E1424; border-radius: 18px; box-shadow: 0 2px 6px rgba(14, 20, 36, .08), 0 24px 60px -12px rgba(0, 0, 0, .5); cursor: default; }
html:not([data-theme=light]) .gpk-card { background: #EEF1F8; }
.gpk-card h2 { margin: 0 4px 14px; font-size: 19px; line-height: 1.3; font-weight: 700; color: #0E1424; }
.gpk-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.gpk-grid li:first-child { grid-column: 1 / -1; }
.gpk-grid button { width: 100%; min-height: 44px; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px 9px; border: 1px solid rgba(14, 20, 36, .12); border-radius: 14px; background: rgba(255, 255, 255, .7); color: #0E1424; font: 600 14px/1.25 var(--ui); cursor: pointer; text-align: center; }
html:not([data-theme=light]) .gpk-grid button { background: #FFFFFF; }
.gpk-grid button:hover { border-color: #1C58D4; }
.gpk-grid button:focus-visible { outline: 2px solid #1C58D4; outline-offset: 2px; }
.gpk-grid li:first-child button { flex-direction: row; justify-content: flex-start; gap: 14px; padding: 10px 14px; border-color: rgba(28, 88, 212, .45); background: #E4ECFB; text-align: left; font-size: 16px; }
.gpk-grid button > span { display: block; min-width: 0; overflow-wrap: anywhere; }
.gpk-grid small { display: block; margin-top: 2px; font-size: 13px; font-weight: 500; color: #1C58D4; }
.gpk-grid .gpic { width: 52px; height: 52px; }
.gpk-grid li:first-child .gpic { width: 60px; height: 60px; }
.gpk-grid .gicon { background: #E4ECFB; }
.gpk-grid .gicon svg { stroke: #1C58D4; }
.gpk-card .gov-close { position: static; transform: none; display: block; margin: 12px auto 0; background: #E4ECFB; }
@media (prefers-reduced-transparency: reduce) { #gpk { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(5, 8, 18, .9); } }
@media (forced-colors: active) { #gpk { background: Canvas; } .gpk-card, .gpk-grid button { border: 1px solid CanvasText; } }
`;
  const CHEV = '<svg viewBox="0 0 24 14" width="22" height="13" aria-hidden="true"><path d="M3 3 L12 11 L21 3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- the layer ----------
  let ov = null, kind = null, pending = null, back = null, pk = null, pkBack = null;
  const $ = (s) => document.querySelector(s);
  const phone = () => window.matchMedia('(max-width: 700px)').matches;
  const tabButtons = () => [...document.querySelectorAll('#sets .tab')];
  const current = () => ($('#page .home') ? 'home' : SECS[tabButtons().findIndex((b) => b.classList.contains('on'))] || null); // Home has no tab: the logo leads there
  const shown = (el) => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0;
  const row = () => (kind === 'me' || (!kind && current() === 'me') ? $('#page .metabs') : $('#subnav'));
  // another window is open (a video, the camera scan, the solve clock): no guide now, it waits
  const blocked = () => { const v = $('#video'); return !!pk || (v && !v.classList.contains('mini') && shown(v)) || document.body.classList.contains('solving'); };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lifted = () => (kind === 'tabs' ? [$('header')] : [row()]);

  function open(k) {
    close(false);
    if (blocked()) return false;
    kind = k;
    const target = k === 'tabs' ? $('#sets') : row();
    if (!shown(target)) { kind = null; return false; } // nothing to point at right now: try again another time
    if (k === 'tabs') G.bar = 1; else G[k] = 1;
    save();
    ov = document.createElement('div');
    ov.id = 'gov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', k === 'tabs' ? 'Where things are' : TITLE[k]);
    if (k === 'tabs') {
      ov.innerHTML = '<ul class="gov-tabs">' + SECS.map((s) => '<li data-s="' + s + '"><span class="gov-sr">' + NAMES[s] + '</span> ' + esc(TABS[s][0]) + '<i class="gov-chev" aria-hidden="true">' + CHEV + '</i></li>').join('') + '</ul>';
    } else {
      const on = row().querySelector('.pill.on'), cur = on ? [...row().querySelectorAll('.pill')].indexOf(on) : -1;
      ov.innerHTML = '<div class="gov-arrow" aria-hidden="true">' + CHEV + '</div><div class="gov-card"><ul>' +
        SUBS[k].map(([n, l], i) => '<li' + (i === cur ? ' class="cur"' : '') + '><b>' + (n === 'Favourites' ? '★ ' : '') + esc(n) + '</b><span>' + esc(l) + '</span></li>').join('') + '</ul></div>';
    }
    ov.insertAdjacentHTML('beforeend', '<button class="gov-close" type="button">Close the tips</button>');
    back = k === 'tabs' ? $('#logo') : row().querySelector('.pill.on');
    document.body.appendChild(ov);
    document.body.classList.add('gov-on');
    document.body.classList.toggle('gov-phone', k === 'tabs' && phone());
    for (const el of lifted()) if (el) el.classList.add('gov-lift');
    ov.addEventListener('click', (e) => { e.stopPropagation(); close(true); });
    ov.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the site's own shortcuts wait until the layer is gone
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') { e.preventDefault(); ov.querySelector('.gov-close').focus(); }
    });
    place();
    requestAnimationFrame(place); // again once the words are translated
    ov.tabIndex = -1;
    ov.focus({ preventScroll: true });
    return true;
  }
  function close(byHand) {
    if (!ov) return;
    ov.remove();
    ov = null;
    document.body.classList.remove('gov-on', 'gov-phone');
    for (const el of document.querySelectorAll('.gov-lift')) el.classList.remove('gov-lift');
    kind = null;
    if (byHand && back && back.isConnected) back.focus({ preventScroll: true });
    back = null;
  }
  function place() {
    if (!ov) return;
    if (kind === 'tabs') {
      const bs = tabButtons(), mids = bs.map((b) => { const r = b.getBoundingClientRect(); return r.left + r.width / 2; }), W = window.innerWidth;
      for (const li of ov.querySelectorAll('.gov-tabs li')) {
        const k = SECS.indexOf(li.dataset.s), r = bs[k].getBoundingClientRect();
        let halfL = k > 0 ? (mids[k] - mids[k - 1]) / 2 - 4 : Math.min(90, mids[k] - 4);
        let halfR = k < 3 ? (mids[k + 1] - mids[k]) / 2 - 4 : Math.min(90, W - mids[k] - 4);
        if (k === 0) halfL = Math.min(halfL, halfR); // the outer lines centred on their tabs
        if (k === 3) halfR = Math.min(halfR, halfL);
        li.style.left = (mids[k] - halfL) + 'px';
        li.style.width = (halfL + halfR) + 'px';
        li.style.setProperty('--n', halfL + 'px');
        if (phone()) { li.style.bottom = (window.innerHeight - r.top + 34) + 'px'; li.style.top = ''; } else { li.style.top = (r.bottom + 38) + 'px'; li.style.bottom = ''; }
        li.style.fontSize = ''; // a long word (Einstellungen, Algorithmen …) makes only its own line a little smaller, never cut
        for (let f = parseFloat(getComputedStyle(li).fontSize); li.scrollWidth > li.clientWidth + 1 && f > 10.5; ) { f -= 0.5; li.style.fontSize = f + 'px'; }
      }
    } else {
      const rw = row(), rr = rw.getBoundingClientRect(), card = ov.querySelector('.gov-card'), on = rw.querySelector('.pill.on'), pr = on ? on.getBoundingClientRect() : rr;
      card.style.top = (rr.bottom + 36) + 'px';
      if (!phone()) card.style.left = Math.max(16, kind === 'me' ? rr.left : Math.min(pr.left, window.innerWidth - 456)) + 'px';
      const ar = ov.querySelector('.gov-arrow');
      ar.style.top = (rr.bottom + 8) + 'px';
      ar.style.left = (pr.left + pr.width / 2) + 'px';
    }
  }

  // ---------- "I'm new" on Home: which puzzle first ----------
  // A light card with a picture and the name of each puzzle that has a beginner course. A tap on one opens its course;
  // a tap outside, Escape or the close button leaves Home as it was. items: [{ id, name, pic (an element), note }]
  function pick(o) {
    close(false);
    pickClose(false);
    css();
    pk = document.createElement('div');
    pk.id = 'gpk';
    pk.setAttribute('role', 'dialog');
    pk.setAttribute('aria-modal', 'true');
    pk.setAttribute('aria-labelledby', 'gpk-t');
    const card = document.createElement('div'), h = document.createElement('h2'), list = document.createElement('ul');
    card.className = 'gpk-card';
    h.id = 'gpk-t'; h.textContent = o.title;
    list.className = 'gpk-grid';
    for (const it of o.items) {
      const li = document.createElement('li'), b = document.createElement('button'), sp = document.createElement('span'), nm = document.createElement('b');
      b.type = 'button';
      if (it.pic) b.appendChild(it.pic);
      nm.className = 'notr'; nm.textContent = it.name; nm.style.fontWeight = 'inherit';
      sp.appendChild(nm);
      if (it.note) { const n = document.createElement('small'); n.textContent = it.note; sp.appendChild(n); }
      b.appendChild(sp);
      b.addEventListener('click', (e) => { e.stopPropagation(); pickClose(false); o.go(it.id); });
      li.appendChild(b);
      list.appendChild(li);
    }
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'gov-close'; x.textContent = 'Close';
    x.addEventListener('click', (e) => { e.stopPropagation(); pickClose(true); });
    card.append(h, list, x);
    pk.appendChild(card);
    pkBack = o.back || document.activeElement;
    pk.addEventListener('click', (e) => { e.stopPropagation(); if (!card.contains(e.target)) pickClose(true); });
    pk.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the site's own shortcuts wait
      if (e.key === 'Escape') { e.preventDefault(); pickClose(true); return; }
      if (e.key !== 'Tab') return;
      const all = [...pk.querySelectorAll('button')], i = all.indexOf(document.activeElement);
      e.preventDefault(); // the focus stays inside the card
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    });
    document.body.appendChild(pk);
    document.body.classList.add('gov-on');
    list.querySelector('button').focus({ preventScroll: true });
    return true;
  }
  function pickClose(byHand) {
    if (!pk) return;
    pk.remove();
    pk = null;
    if (!ov) document.body.classList.remove('gov-on');
    if (byHand && pkBack && pkBack.isConnected) pkBack.focus({ preventScroll: true });
    pkBack = null;
  }

  // ---------- when ----------
  // A tap on Learn, Solve, Practice or Me in the tab bar: that place's card, the first time. Arriving from a Home choice, a link or the search shows none.
  function onTabTap(e) {
    const b = e.target.closest('#sets .tab');
    if (!b || ov || pk) return;
    const s = SECS[tabButtons().indexOf(b)];
    if (!SUBS[s] || G[s]) return;
    pending = s; // also holds back the site's own tip for this place, so two tips never come at once
    setTimeout(() => requestAnimationFrame(() => {
      const p = pending; pending = null;
      if (current() === p && !G[p]) open(p);
    }), 0);
  }
  // Home after a shared link: the four lines come the first time the visitor reaches Home on their own
  function homeWatch() {
    if (G.bar || ov || pk || pending) return;
    if (current() === 'home') setTimeout(() => { if (!G.bar && !ov && current() === 'home') open('tabs'); }, 250);
  }
  function css() {
    if (document.getElementById('gov-css')) return;
    const st = document.createElement('style');
    st.id = 'gov-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function start() {
    if (!document.querySelector('#sets .tab')) return;
    css();
    // the full line of each tab, for screen readers and as a hover hint
    tabButtons().forEach((b, i) => {
      const s = SECS[i], d = document.createElement('span');
      d.id = 'gov-d-' + s; d.className = 'gov-sr'; d.textContent = TABS[s][1];
      b.appendChild(d); b.setAttribute('aria-describedby', d.id); b.title = TABS[s][1];
    });
    $('#sets').addEventListener('click', onTabTap, true);
    window.addEventListener('resize', place);
    new MutationObserver(homeWatch).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(homeWatch).observe($('#sets'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    if (!G.bar) {
      if (startHash) return; // opened from a link: the link's content first; the lines wait for Home
      setTimeout(() => { if (!G.bar && current() === 'home') open('tabs'); }, 400);
    }
  }

  window.TTGuide = {
    busy: () => !!(ov || pk || pending), // the site's own tips wait while the guide speaks
    pick, // Home > I'm new: which puzzle first
    again() { // Me > Help > Show the guide again: the four lines now, each card once more
      G = { v: 1, me: 1 };
      save();
      open('tabs');
    },
    close: () => { close(false); pickClose(false); },
    state: () => JSON.parse(JSON.stringify(G)),
  };
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
  else setTimeout(start, 0);
})();

// The printable cheat sheet ("Study sheet") for one algorithm set or course: print.html?set=<id> or print.html?course=<id>.
// The pictures are drawn by the site's own cube.js / puzzles.js into a recording "canvas" that writes vector SVG.
// Pages are laid out in mm for A4 or US Letter; the browser's print dialog does the rest (print or save as PDF).
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const E = {};
  window.PRINT = E; // for the tests and the headless check
  // ---------- paper: US Letter where it is usual, A4 everywhere else ----------
  const LETTER_LANDS = ['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'PR', 'GT', 'CR', 'PA', 'DO', 'SV', 'NI', 'HN', 'BZ'];
  const region = () => { for (const l of [].concat(navigator.languages || [], navigator.language || [])) { const m = /-([A-Za-z]{2})\b/.exec(l); if (m) return m[1].toUpperCase(); } return ''; };
  E.paper = Q.get('paper') === 'letter' || (Q.get('paper') !== 'a4' && LETTER_LANDS.includes(region())) ? 'letter' : 'a4';
  E.lang = (window.i18n && window.i18n.lang) || 'en';
  document.documentElement.lang = E.lang;
  document.documentElement.classList.add('paper-' + E.paper);
  { const st = document.createElement('style'); st.textContent = '@page{size:' + (E.paper === 'letter' ? '8.5in 11in' : '210mm 297mm') + ';margin:0}'; document.head.appendChild(st); } // (document.write is ignored in scripts that tt-load.js adds)

  // ---------- data: the sets and courses of the site ----------
  const { SETS, MORE, COURSES } = window.TT_SITE; // put together in data/site.js, the same as on the site
  E.find = (kind, id) => (kind === 'course' ? COURSES.find((c) => (c.id || 'Beginner') === id) : SETS.find((s) => s.id === id)) || null;
  E.cases = (set) => set.g.flatMap((g) => g.c);

  // ---------- words: English keys, translated through the site's own dictionary (lang/<code>.js) ----------
  const T = (s) => (window.i18n ? window.i18n.t(s) : s);
  E.t = (key, ...args) => { let s = (window.TT_LANG && window.TT_LANG[key]) || key; args.forEach((a, i) => { s = s.split('{' + (i + 1) + '}').join(a); }); return s; };
  E.tr = T;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const h = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html !== undefined) el.innerHTML = html; return el; };

  // ---------- the case pictures (print/picture.js) ----------
  const P = window.TT_PICTURE, SvgCtx = P.SvgCtx, ISO = P.ISO, C = window.Cube;
  E.picture = (set, k, opts) => { const svg = P.picture(set, k, opts); E.arrowMark = P.arrowMark; return svg; };
  E.arrowMark = null;
  E.isTopView = (set, k) => !set.puzzle && (set.size || 3) === 3 && !(ISO[set.id || 'Beginner'] && !k.top);
  E.topSet = (set) => E.cases(set).length > 0 && E.cases(set).every((k) => E.isTopView(set, k));

  // ---------- algorithms as type: a bracketed group moves to the next line whole; brackets are lighter ----------
  E.alg = function (m) {
    const parts = []; let depth = 0, cur = [];
    for (const tok of m.trim().split(/\s+/)) {
      cur.push(tok); depth += (tok.match(/[([]/g) || []).length - (tok.match(/[)\]]/g) || []).length;
      if (depth <= 0) { parts.push(cur.join(' ')); cur = []; depth = 0; }
    }
    if (cur.length) parts.push(cur.join(' '));
    return parts.map((p) => '<span class="mg">' + esc(p).replace(/([()[\]])/g, '<i>$1</i>') + '</span>').join(' ');
  };

  // ---------- the key: how to hold it and what the letters mean, for each puzzle ----------
  E.puzzleName = (set) => set.puzzle || (set.size && set.size !== 3 ? set.size + 'x' + set.size : '3x3');
  E.legend = function (set) {
    const algs = E.cases(set).flatMap((k) => k.a.slice(0, 2).map((a) => a.m)), all = ' ' + algs.join(' ').replace(/[()[\]]/g, ' $& ') + ' ';
    const has = (re) => re.test(all), p = set.puzzle;
    const letters = (list) => list.filter((l) => new RegExp('\\s' + l + "[0-9']*\\s").test(all)).join(' ');
    if (p === 'Clock') return [['UR DR DL UL', E.t('The pins that are up: upper right, lower right, lower left, upper left')], ['UR3+', E.t('3 hours clockwise; with − the other way')], ['y2', E.t('turn the puzzle over')]];
    if (!algs.length) return [];
    if (p === 'Pyraminx') {
      const out = [['R L U B', E.t('corner with the layer behind it, clockwise looking at the corner')]];
      if (has(/\s[rlub]'?\s/)) out.push(['r l u b', E.t('only the small tip')]);
      if (has(/\sDw/)) out.push(['Dw', E.t('everything below the top layer, clockwise seen from below')]);
      out.push(["R'", E.t('the other way')]);
      return out;
    }
    if (p === 'Skewb') {
      const out = [[letters(['R', 'L', 'U', 'B', 'F']) || 'R L U B', E.t('turns that corner a third of a circle, clockwise looking at the corner')], ["R'", E.t('the other way')]];
      if (has(/\s[xyz]['2]?\s/)) out.push(['x y z', E.t('turn the whole puzzle')]);
      return out;
    }
    if (p === 'Megaminx') {
      const out = [[letters(['U', 'R', 'F', 'L', 'BL', 'BR', 'D']) || 'U R F', E.t('turns that face a fifth of a circle, clockwise looking at it')], ["R'", E.t('the other way')]];
      if (has(/\s[A-Z]+2'?\s/)) out.push(["U2 · U2'", E.t('two turns: U2 is U twice, U2\' is U\' twice')]);
      if (has(/\s[xyz]['2]?\s/)) out.push(['x y', E.t('turn the whole puzzle')]);
      return out;
    }
    if (p === 'Square-1') return [['(1,0)', E.t('the top one step clockwise, seen from above')], ['(0,1)', E.t('the bottom one step clockwise, seen from below')], ['(-1,0)', E.t('minus: the other way')], ['/', E.t('the right half turns half a circle')]];
    const out = [['R L U D F B', E.t('R right · L left · U top · D bottom · F front · B back')], ['R', E.t('quarter turn clockwise, looking at that side')], ["R'", E.t('the other way')], ['R2', E.t('half turn')]];
    const n = set.size || 3;
    if (n > 3) {
      if (has(/\s\d?[RLUDFB]w/)) out.push(['Rw', E.t('the two right layers together')]);
      if (has(/\s\d[RLUDFB]w/)) out.push(['3Rw', E.t('the three right layers together')]);
      if (has(/\s\d[RLUDFB](?!w)/)) out.push(['2R', E.t('only the second layer from the right')]);
    } else if (has(/\s[rlufdb]['2]?\s|w/)) out.push(['r = Rw', E.t('two layers at once')]);
    if (has(/\sM['2]?\s/)) out.push(['M', E.t('middle layer, turns like L')]);
    if (has(/\sS['2]?\s/)) out.push(['S', E.t('middle layer, turns like F')]);
    if (has(/\sE['2]?\s/)) out.push(['E', E.t('middle layer, turns like D')]);
    if (has(/\s[xyz]['2]?\s/)) out.push(['x y z', E.t('turn the whole cube, like R / U / F')]);
    if (/[([]/.test(algs.join(' '))) out.push(['( )', E.t('only to help reading')]);
    return out;
  };
  E.holdText = function (set, both) {
    if (!E.cases(set).length) return [];
    if (set.puzzle) return [E.t('Pictures show the puzzle from the front, a little from above. Grey parts do not matter for the case.')];
    const ks = E.cases(set), top = ks.filter((k) => E.isTopView(set, k)).length;
    const flat = 'Yellow on top, front side towards you. Each picture shows the top from above; the thin strips round it are the side stickers.';
    const iso = 'Pictures show the cube from the front right, with the top visible. Grey stickers do not matter yet.';
    if (top === ks.length) return [E.t(both ? 'Yellow on top, front side towards you, as in the big picture of each case.' : flat)];
    return top ? [E.t(iso), E.t(flat)] : [E.t(iso)];
  };

  // ---------- pagination: blocks flow into columns; a case is never split; headings stay with what follows ----------
  E.flow = function (blocks, nextFrame) {
    let frame = nextFrame(), last = null;
    const over = (f) => f.scrollHeight > f.clientHeight + 1;
    const itemsOf = (f, g) => [...f.children].filter((c) => c._group === g && !c._head);
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      frame.appendChild(b.el);
      if (!over(frame)) { last = b; continue; }
      frame.removeChild(b.el);
      const moved = [], here = b.head ? [] : itemsOf(frame, b.group);
      const lastOfGroup = !blocks[i + 1] || blocks[i + 1].group !== b.group || blocks[i + 1].head;
      const prev = here.length === 1 && here[0].previousElementSibling;
      if (prev && prev._head && prev._group === b.group && frame.firstElementChild !== prev) moved.push(frame.removeChild(prev), frame.removeChild(here[0])); // no single case left alone under its heading
      else if (!b.head && lastOfGroup && here.length >= 3 && here[here.length - 1] === frame.lastElementChild && here[here.length - 1].classList.contains('case')) moved.push(frame.removeChild(here[here.length - 1])); // and none alone at the top of the next column
      while (frame.lastElementChild && frame.lastElementChild._head && frame.children.length > 1) moved.unshift(frame.removeChild(frame.lastElementChild));
      frame = nextFrame();
      if (!(moved[0] && moved[0]._start) && !b.start && b.cont && last && last.group === b.group) { const c = b.cont(); c._head = true; c._cont = true; c._group = b.group; frame.appendChild(c); }
      for (const m of moved) frame.appendChild(m);
      frame.appendChild(b.el);
      last = b;
    }
  };
  // the last page: the shortest column height at which everything still fits, so both columns end level
  E.balance = function (cols) {
    const frames = [...cols.children], full = cols.clientHeight;
    const els = frames.flatMap((f) => [...f.children]).filter((el, i) => !el._cont || i === 0);
    const over = (f) => f.scrollHeight > f.clientHeight + 1;
    const fits = (H) => {
      cols.style.flex = 'none'; cols.style.height = H + 'px';
      frames.forEach((f) => { f.textContent = ''; });
      let fi = 0;
      for (const el of els) {
        frames[fi].appendChild(el);
        if (!over(frames[fi])) continue;
        frames[fi].removeChild(el);
        const mv = [];
        while (frames[fi].lastElementChild && frames[fi].lastElementChild._head) mv.unshift(frames[fi].removeChild(frames[fi].lastElementChild));
        if (++fi >= frames.length) return false;
        mv.forEach((m) => frames[fi].appendChild(m));
        frames[fi].appendChild(el);
        if (over(frames[fi])) return false;
      }
      return true;
    };
    let lo = full * 0.15, hi = full;
    for (let n = 0; n < 14; n++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
    if (!fits(Math.ceil(hi) + 2)) fits(full);
  };
  const block = (el, o) => { o = o || {}; el._head = !!o.head; el._group = o.group; el._start = !!o.start; return Object.assign({ el }, o); };
  // after layout: any line that runs past its column (the headless check reads data-overflow)
  E.check = function () {
    const bad = [];
    document.querySelectorAll('.col, .head, .key, .read').forEach((f) => {
      const fr = f.getBoundingClientRect();
      f.querySelectorAll('.alg, h4, .gh, .nm, p, li, .mg').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.right > fr.right + 1 || el.scrollWidth > el.clientWidth + 1) bad.push(el.textContent.slice(0, 40));
      });
    });
    document.documentElement.setAttribute('data-overflow', String(bad.length));
    document.documentElement.setAttribute('data-overflow-list', bad.slice(0, 10).join(' | '));
    return bad;
  };

  // ---------- the Study sheet ----------
  const kind = Q.has('course') ? 'course' : 'set', id = Q.get(kind) || '';
  const set = E.find(kind, id), course = kind === 'course';
  E.set = set;
  let info = null; // the short description the site shows for this item, handed over by the Print button
  try { const x = JSON.parse(localStorage.getItem('tt-print') || 'null'); if (x && x.id === id) info = x; } catch (e) { /* ignore */ }
  const SLOT = /^(Front|Back) (Right|Left)$/; // F2L labels name the slot; the main one is always the picture's slot
  const pad2 = (n) => String(n).padStart(2, '0');
  const title = () => T((info && info.name) || (set.id === undefined ? '3x3 beginner course' : set.n));
  let both = false, hasArrows = false;

  function pics(k) {
    if (!both) return h('div', 'pic', E.picture(set, k, { arrows: true, marks: true, size: 190 }));
    const el = h('div', 'pics');
    el.append(h('div', 'pic iso', E.picture(set, k, { view: 'iso', size: 110 })), h('div', 'pic flat', E.picture(set, k, { view: 'top', arrows: true, size: 100 })));
    return el;
  }
  function readBox() { // one case in 3D and flat, linked, with what the strips and arrows mean
    const k = E.cases(set)[0], el = h('div', 'read');
    const dot = (n, x, y) => '<span class="dot" style="left:' + x + '%;top:' + y + '%">' + n + '</span>';
    const iso = E.picture(set, k, { view: 'iso', size: 110 }), flat = E.picture(set, k, { view: 'top', arrows: true, size: 100 }), mark = E.arrowMark;
    el.innerHTML = '<h3>' + esc(E.t('How to read the pictures')) + '</h3><div class="rgrid">' +
      '<figure><div class="pic iso">' + iso + '</div><figcaption>' + esc(E.t('The cube as you hold it: yellow on top, front towards you.')) + '</figcaption></figure>' +
      '<div class="link"><span class="arr"></span><span>' + esc(E.t('same case')) + '</span></div>' +
      '<figure><div class="pic flat">' + flat + dot(1, 95, 50) + (hasArrows && mark ? dot(2, mark[0], mark[1]) : '') + '</div><figcaption>' + esc(E.t('The same case seen from straight above.')) + '</figcaption></figure>' +
      '<ol class="notes"><li><span class="dot">1</span>' + esc(E.t('The thin strips are the top row of each side, folded outwards.')) + '</li>' +
      (hasArrows ? '<li><span class="dot">2</span>' + esc(E.t('Arrows: these pieces change places.')) + '</li>' : '') + '</ol></div>';
    return el;
  }
  function footer() {
    return h('footer', 'foot', '<div class="brand"><img class="logo" src="logo-mark.png" alt=""><b>twistmentor.com</b><span>' + esc(E.t('Free lessons, trainer and timer')) + '</span></div>' +
      '<div class="pn"><span>' + esc(title()) + '</span><span class="mono" data-pn></span></div>');
  }
  function header() {
    const head = h('header', 'head'), total = course ? set.g.length : E.cases(set).length;
    const intro = course ? (set.intro || []).map((t) => T(t)).join(' ') || (info && info.text && T(info.text)) : info && info.text && T(info.text);
    let strip = '';
    for (let i = 0; i < total; i++) strip += '<i></i>';
    head.innerHTML = '<div class="t"><p class="kick"><span class="mono">' + esc(E.puzzleName(set)) + '</span> · ' + esc(E.t(course ? '{1} steps' : '{1} cases', total)) + '</p><h1>' + esc(title()) + '</h1>' +
      (intro ? '<p class="intro">' + esc(intro) + '</p>' : '') + '</div>' +
      '<div class="prog"><p>' + esc(E.t('Learned')) + ' <span class="mono">__ / ' + total + '</span></p>' + (total <= 60 ? '<div class="strip' + (total > 30 ? ' small' : '') + '">' + strip + '</div>' : '') + '</div>'; // a big set: only the count, the boxes are at each case
    const hold = E.holdText(set, both), legend = E.legend(set);
    if (hold.length || legend.length) {
      const key = h('div', 'key' + (hold.length ? '' : ' only'));
      key.innerHTML = (hold.length ? '<section><h3>' + esc(E.t('How to hold')) + '</h3>' + hold.map((t) => '<p>' + esc(t) + '</p>').join('') + '</section>' : '') +
        (legend.length ? '<section><h3>' + esc(E.t('Notation')) + '</h3><ul>' + legend.map(([g, t]) => '<li><b class="mono">' + esc(g) + '</b><span>' + esc(t) + '</span></li>').join('') + '</ul></section>' : '');
      head.appendChild(key);
    }
    if (both) head.appendChild(readBox());
    return head;
  }
  function page(root, first) {
    const p = h('div', 'page');
    p.appendChild(first ? header() : h('div', 'run', '<b>' + esc(title()) + '</b>'));
    const cols = h('div', 'cols'), frames = [cols.appendChild(h('div', 'col')), cols.appendChild(h('div', 'col'))];
    p.append(cols, footer());
    root.appendChild(p);
    return frames;
  }
  const boxes = () => '<div class="boxes"><span><span class="box"></span>' + esc(E.t('Learning')) + '</span><span><span class="box"></span>' + esc(E.t('Learned')) + '</span></div>';
  function kase(k, big) {
    const el = h('div', 'case' + (big ? ' big' : '') + (both ? ' two' : '')), main = k.a[0], alt = k.a[1], body = h('div', 'body');
    body.innerHTML = '<h4>' + esc(T(k.n)) + '</h4>' + (k.h ? '<p class="hint">' + esc(T(k.h)) + '</p>' : '') +
      '<div class="alg">' + E.alg(main.m) + '</div>' + (main.l && !SLOT.test(main.l) ? '<p class="idea">' + esc(T(main.l)) + '</p>' : '') +
      (alt ? '<div class="alt"><span>' + esc(E.t('also')) + (alt.l && main.l && SLOT.test(alt.l) ? ' · ' + esc(T(alt.l)) : '') + '</span><span class="alg">' + E.alg(alt.m) + '</span></div>' : '') + boxes();
    el.append(pics(k), body);
    return el;
  }
  const groupHead = (i, g, cont) => h('div', 'gh', '<span class="no mono">' + pad2(i + 1) + '</span><span class="nm">' + esc(T(g.n)) + (cont ? ' <em>' + esc(E.t('continued')) + '</em>' : '') + '</span><span class="ct">' + esc(E.t('{1} cases', g.c.length)) + '</span>');
  function stepHead(g, cont) {
    const name = T(g.n), cut = name.indexOf(' · ');
    const kick = cut > 0 ? name.slice(0, name.lastIndexOf(' · ')) : '', ttl = cut > 0 ? name.slice(name.lastIndexOf(' · ') + 3) : name;
    if (cont) return h('div', 'sh cont', '<p class="kick">' + esc(kick || ttl) + ' <em>' + esc(E.t('continued')) + '</em></p>');
    return h('div', 'sh', (kick ? '<p class="kick">' + esc(kick) + '</p>' : '') + '<h2>' + esc(ttl) + '</h2>');
  }
  function lessonPics(pic) { // a row of small pictures from a course step (data: g.pics), drawn by cube.js like on the site
    const row = h('div', 'ppics' + (pic.seq ? ' seq' : ''));
    for (const fr of pic.f) {
      const size = 60, ctx = new SvgCtx(size, size);
      try { if (fr.pz) window.Puzzles.lessonPic(ctx, size, size, fr); else C.drawPic(ctx, size, size, fr, 'yellow'); } catch (e) { continue; }
      row.appendChild(h('figure', '', '<div class="pic">' + ctx.svg() + '</div><figcaption>' + esc(T(fr.cap)) + '</figcaption>'));
    }
    return row;
  }
  function build(root) {
    const blocks = [];
    if (course) {
      for (const g of set.g) {
        const cont = () => stepHead(g, true);
        blocks.push(block(stepHead(g), { head: true, start: true, group: g.n }));
        (g.t || []).forEach((t, i) => {
          blocks.push(block(h('p', 'para', esc(T(t))), { group: g.n, cont }));
          for (const pic of (g.pics || []).filter((x) => x.at === i && (x.f || []).length)) blocks.push(block(lessonPics(pic), { group: g.n, cont })); // the small pictures after their sentence
        });
        if (g.c.length) blocks.push(block(h('h3', 'exh', esc(E.t('Examples'))), { head: true, group: g.n }));
        for (const k of g.c) blocks.push(block(kase(k, false), { group: g.n, cont }));
      }
    } else {
      set.g.forEach((g, i) => {
        blocks.push(block(groupHead(i, g), { head: true, start: true, group: g.n }));
        for (const k of g.c) blocks.push(block(kase(k, true), { group: g.n, cont: () => groupHead(i, g, true) }));
      });
    }
    let frames = [], first = true;
    E.flow(blocks, () => { if (!frames.length) { frames = page(root, first); first = false; } return frames.shift(); });
    const pages = root.querySelectorAll('.page');
    E.balance(pages[pages.length - 1].querySelector('.cols'));
  }

  // ---------- the bar on screen (not printed): back, paper size, print ----------
  function toolbar() {
    const bar = h('div', 'bar notr'), back = h('a', 'bk', '‹ ' + esc(E.t('Back')));
    back.href = './#' + kind + '=' + encodeURIComponent(id);
    const paper = h('div', 'paper');
    for (const [p, label] of [['a4', 'A4'], ['letter', E.t('US Letter')]]) {
      const b = h('button', p === E.paper ? 'on' : '', esc(label));
      b.type = 'button';
      b.onclick = () => { if (p === E.paper) return; const q = new URLSearchParams(location.search); q.set('paper', p); q.delete('auto'); location.replace('?' + q.toString()); };
      paper.appendChild(b);
    }
    const pr = h('button', 'go', '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON + '</svg><span>' + esc(E.t('Print or save as PDF')) + '</span>');
    pr.type = 'button';
    pr.onclick = () => window.print();
    bar.append(back, paper, pr);
    return bar;
  }
  const ICON = '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>';
  E.ICON = ICON;
  // on a narrow screen the pages are shown smaller; printing always uses the real size
  // (the whole finished sheet is scaled as one picture: iPhone Safari does not shrink text with "zoom", which made text run out of its page)
  function fit() {
    const root = document.getElementById('sheet'), p = root.querySelector('.page');
    if (!p) return;
    const st = root.style, vw = document.documentElement.clientWidth;
    st.zoom = ''; st.transform = ''; st.width = ''; st.height = '';
    const pw = p.offsetWidth, s = Math.min(1, (vw - 12) / pw);
    if (s >= 1) { document.documentElement.style.overflowX = ''; return; }
    const h = root.offsetHeight;
    st.width = pw + 'px'; st.height = Math.ceil(h * s) + 'px'; st.transformOrigin = '0 0';
    st.transform = 'translateX(' + Math.round((vw - pw * s) / 2) + 'px) scale(' + s + ')';
    document.documentElement.style.overflowX = 'hidden';
  }

  window.addEventListener('load', () => {
    const t0 = performance.now(), root = document.getElementById('sheet');
    { // on screen only: the way to the privacy note (and the site notice) in the app
      const legal = h('p', 'legal notr', '<a href="./#privacy">' + esc(E.t('Privacy')) + '</a>');
      document.body.appendChild(legal);
    }
    if (!set) { // a link that does not work: list every set (or course) as a working link, and a way back to the site
      const all = course ? COURSES : SETS, nameOf = (x) => { const c = /-algs$/.test(x.id || '') && MORE.find((m) => m.id + '-algs' === x.id); return c ? T(c.n) + ' · ' + T(x.n) : T(x.n); };
      root.innerHTML = '<div class="missing"><p>' + esc(E.t(course ? 'This course link does not work (any more). Here are all the courses.' : 'This set link does not work (any more). Here are all the sets.')) + '</p>'
        + '<p><a href="./">' + esc(E.t('Back to Home')) + '</a></p><ul class="allsets">'
        + all.map((x) => '<li><a href="?' + kind + '=' + encodeURIComponent(x.id || 'Beginner') + '">' + esc(nameOf(x)) + '</a></li>').join('') + '</ul></div>';
      document.documentElement.setAttribute('data-ready', '1'); return; }
    document.title = 'TwistMentor · ' + title();
    both = !course && E.topSet(set);
    hasArrows = both && !/OLL/.test(set.id) && E.cases(set).some((k) => ['full', 'cll'].includes(k.mask || 'full'));
    document.body.insertBefore(toolbar(), root);
    // build at several sizes, largest first; keep the largest that needs no more pages than the smallest
    const make = (k) => { root.textContent = ''; root.style.setProperty('--k', k); build(root); return root.querySelectorAll('.page').length; };
    const ks = E.cases(set).length > 150 ? [1.06, 1, 0.95] : [1.12, 1.06, 1, 0.95, 0.9];
    const min = make(ks[ks.length - 1]);
    let best = ks[ks.length - 1];
    for (const k of ks.slice(0, -1)) { if (make(k) <= min) { best = k; break; } }
    if (best === ks[ks.length - 1] && ks.length > 1) make(best); // none of the larger sizes fitted: build the smallest again
    const pages = root.querySelectorAll('.page');
    pages.forEach((p, i) => p.querySelectorAll('[data-pn]').forEach((el) => { el.textContent = E.t('{1} of {2}', i + 1, pages.length); }));
    root.setAttribute('data-k', best);
    E.check();
    document.documentElement.setAttribute('data-pages', String(pages.length));
    document.documentElement.setAttribute('data-ms', String(Math.round(performance.now() - t0)));
    document.documentElement.setAttribute('data-ready', '1');
    fit();
    window.addEventListener('resize', fit);
    if (Q.get('auto') === '1') setTimeout(() => window.print(), 300);
  });
})();

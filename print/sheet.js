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
  document.write('<style>@page{size:' + (E.paper === 'letter' ? '8.5in 11in' : '210mm 297mm') + ';margin:0}</style>');

  // ---------- data: the same merging the site does (app.js, top) ----------
  const SETS = window.ALG_SETS;
  SETS.unshift({ id: 'Cross', n: 'Cross', g: [{ n: 'One edge to the front-bottom spot', c: [
    { n: 'On top, white up', a: [{ m: 'F2' }] }, { n: 'On top, white front', a: [{ m: "U' R' F R" }] }, { n: 'Middle right, white right', a: [{ m: 'F' }] },
    { n: 'Middle left, white left', a: [{ m: "F'" }] }, { n: 'Middle right, white front', a: [{ m: "D R' D'" }] }, { n: 'Middle left, white front', a: [{ m: "D' L D" }] },
    { n: 'In place but flipped', a: [{ m: "F D' L D" }] },
  ] }] });
  {
    const take = (id) => { const i = SETS.findIndex((s) => s.id === id); return i < 0 ? null : SETS.splice(i, 1)[0]; };
    const more = take('Skewb-Advanced-More'), inter = take('Skewb-Intermediate'), at = SETS.findIndex((s) => s.id === 'Skewb-Sarah');
    take('Skewb-Advanced-More-L5C');
    if (more && at >= 0) for (const g of more.g) { const t = SETS[at].g.find((x) => x.n === g.n); if (t) t.c.push(...g.c); else SETS[at].g.push(g); }
    if (more && at >= 0) for (const g of SETS[at].g) g.c = g.c.filter((k) => k.n !== 'Pi + Z Perm Conjugates 2' && k.n !== 'Peanut + Wat Perm 3');
    if (inter) SETS.splice(at < 0 ? SETS.length : at, 0, inter);
    for (const add of SETS.filter((s) => s.into)) {
      take(add.id);
      const t = SETS.find((s) => s.id === add.into); if (!t) continue;
      for (const g of add.g) { const old = t.g.find((x) => x.n === g.n); if (old) old.c.push(...g.c); else t.g.push(g); }
      const num = (g) => { const m = /^(?:OLL|PLL) (\d+)$/.exec(g.n); return m ? +m[1] : null; };
      if (t.g.every((g) => num(g) !== null)) t.g.sort((a, b) => num(a) - num(b));
    }
  }
  for (const s of SETS) if (/^Sarah's (Advanced|Intermediate)\b/.test(s.n || '')) s.n = s.n.replace(/^Sarah's (Advanced|Intermediate)\b/, '$1 method');
  const MORE = (window.EXTRA_COURSES || []).concat(window.MORE_SETS || []);
  const COURSES = [window.LEARN_SET].concat(MORE);
  for (const m of MORE) if (!m.nocases) SETS.push({ id: m.id + '-algs', n: 'Course cases', size: m.size, puzzle: m.puzzle, model: m.model, alt: m.alt, g: m.g.filter((g) => g.c.length && !/The moves$/.test(g.n)).map((g) => ({ n: g.n, c: g.c.map((k) => Object.assign({}, k)) })) });
  E.find = (kind, id) => (kind === 'course' ? COURSES.find((c) => (c.id || 'Beginner') === id) : SETS.find((s) => s.id === id)) || null;
  E.cases = (set) => set.g.flatMap((g) => g.c);

  // ---------- words: English keys, translated through the site's own dictionary (lang/<code>.js) ----------
  const T = (s) => (window.i18n ? window.i18n.t(s) : s);
  E.t = (key, ...args) => { let s = (window.TT_LANG && window.TT_LANG[key]) || key; args.forEach((a, i) => { s = s.split('{' + (i + 1) + '}').join(a); }); return s; };
  E.tr = T;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const h = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html !== undefined) el.innerHTML = html; return el; };

  // ---------- an SVG "canvas": the site's drawing code paints into it, the result is vector ----------
  const PRINT_FILL = { '#5d6470': '#9AA0AB', '#a3a8b3': '#9AA0AB', '#9aa0ac': '#9AA0AB', '#14161a': '#1B2030' }; // lighter "does not matter" grey, plastic
  const PATTERN = { '#1565d8': 'dots', '#1faa4b': 'lines', '#ff8a1c': 'ring' }; // blue, green, orange get a texture so they differ in greyscale
  let uid = 0;
  const f2 = (v) => (Math.round(v * 100) / 100).toString();
  function SvgCtx(w, h) {
    this.w = w; this.h = h; this.out = []; this.d = ''; this.stack = [];
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.lineJoin = 'miter'; this.lineCap = 'butt';
    this.globalAlpha = 1; this.dash = []; this.font = ''; this.textAlign = 'left'; this.textBaseline = 'alphabetic'; this.id = 'p' + (++uid);
  }
  SvgCtx.prototype = {
    beginPath() { this.d = ''; this.bb = [1e9, 1e9, -1e9, -1e9]; },
    pt(x, y) { const b = this.bb || (this.bb = [1e9, 1e9, -1e9, -1e9]); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); },
    moveTo(x, y) { this.pt(x, y); this.d += 'M' + f2(x) + ' ' + f2(y); }, lineTo(x, y) { this.pt(x, y); this.d += 'L' + f2(x) + ' ' + f2(y); },
    closePath() { this.d += 'Z'; },
    rect(x, y, w, h) { this.pt(x, y); this.pt(x + w, y + h); this.d += 'M' + f2(x) + ' ' + f2(y) + 'h' + f2(w) + 'v' + f2(h) + 'h' + f2(-w) + 'Z'; },
    roundRect(x, y, w, h, r) {
      this.pt(x, y); this.pt(x + w, y + h); r = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2);
      const A = (ex, ey) => 'A' + f2(r) + ' ' + f2(r) + ' 0 0 1 ' + f2(ex) + ' ' + f2(ey);
      this.d += 'M' + f2(x + r) + ' ' + f2(y) + 'H' + f2(x + w - r) + A(x + w, y + r) + 'V' + f2(y + h - r) + A(x + w - r, y + h) + 'H' + f2(x + r) + A(x, y + h - r) + 'V' + f2(y + r) + A(x + r, y) + 'Z';
    },
    arc(x, y, r, a0, a1) {
      this.pt(x - r, y - r); this.pt(x + r, y + r);
      if (Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6) { this.d += 'M' + f2(x - r) + ' ' + f2(y) + 'a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(2 * r) + ' 0a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(-2 * r) + ' 0Z'; return; }
      const sx = x + r * Math.cos(a0), sy = y + r * Math.sin(a0), ex = x + r * Math.cos(a1), ey = y + r * Math.sin(a1);
      this.d += (this.d ? 'L' : 'M') + f2(sx) + ' ' + f2(sy) + 'A' + f2(r) + ' ' + f2(r) + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + f2(ex) + ' ' + f2(ey);
    },
    setLineDash(a) { this.dash = a || []; },
    save() { this.stack.push([this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.dash, this.lineJoin, this.lineCap]); },
    restore() { const s = this.stack.pop(); if (s) [this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.dash, this.lineJoin, this.lineCap] = s; },
    clearRect() {}, translate() {}, scale() {}, setTransform() {}, fillText() {},
    col(c) { c = String(c).toLowerCase(); return PRINT_FILL[c] || c; },
    alpha() { return this.globalAlpha < 0.999 ? ' opacity="' + f2(this.globalAlpha) + '"' : ''; },
    fill() {
      if (!this.d) return;
      const raw = String(this.fillStyle).toLowerCase();
      this.lastFill = this.d; this.lastCol = raw;
      this.out.push('<path d="' + this.d + '" fill="' + this.col(raw) + '"' + this.alpha() + '/>');
      if (PATTERN[raw] && this.bb) this.out.push(this.texture(PATTERN[raw]));
    },
    // textures as plain vector shapes clipped to the sticker (an SVG <pattern> prints as a blurry tile in Chrome's PDF)
    texture(kind) {
      const s = this.w / 100, b = this.bb, id = this.id + 'c' + (this.nc = (this.nc || 0) + 1), parts = [];
      const clip = '<clipPath id="' + id + '"><path d="' + this.d + '"/></clipPath>';
      if (kind === 'dots') {
        const g = 3.2 * s, r = 0.9 * s;
        for (let y = Math.floor(b[1] / g) * g + g / 2; y < b[3]; y += g) for (let x = Math.floor(b[0] / g) * g + g / 2; x < b[2]; x += g) parts.push('M' + f2(x - r) + ' ' + f2(y) + 'a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(2 * r) + ' 0a' + f2(r) + ' ' + f2(r) + ' 0 1 0 ' + f2(-2 * r) + ' 0Z');
        return clip + '<path clip-path="url(#' + id + ')" fill="#fff" fill-opacity=".82" d="' + parts.join('') + '"/>';
      }
      if (kind === 'lines') {
        const g = 3 * s, hh = 1.1 * s;
        for (let y = Math.floor(b[1] / g) * g + 0.95 * s; y < b[3]; y += g) parts.push('M' + f2(b[0]) + ' ' + f2(y) + 'H' + f2(b[2]) + 'v' + f2(hh) + 'H' + f2(b[0]) + 'Z');
        return clip + '<path clip-path="url(#' + id + ')" fill="#fff" fill-opacity=".78" d="' + parts.join('') + '"/>';
      }
      const g = 4 * s, span = (b[2] - b[0]) + (b[3] - b[1]);
      for (let t = Math.floor((b[0] + b[1]) / g) * g; t < b[0] + b[1] + span + g; t += g) parts.push('M' + f2(t - b[3]) + ' ' + f2(b[3]) + 'L' + f2(t - b[1]) + ' ' + f2(b[1]));
      return clip + '<path clip-path="url(#' + id + ')" fill="none" stroke="#6a3000" stroke-opacity=".6" stroke-width="' + f2(0.75 * s) + '" d="' + parts.join('') + '"/>';
    },
    stroke() {
      if (!this.d) return;
      const raw = String(this.strokeStyle).toLowerCase();
      if (this.d === this.lastFill && raw === this.lastCol && raw !== '#14161a') return; // a sticker's own edge, drawn to hide gaps on screen: not needed on paper
      this.out.push('<path d="' + this.d + '" fill="none" stroke="' + this.col(raw) + '" stroke-width="' + f2(this.lineWidth) + '" stroke-linejoin="' + this.lineJoin + '" stroke-linecap="' + this.lineCap + '"' +
        (this.dash.length ? ' stroke-dasharray="' + this.dash.map(f2).join(' ') + '"' : '') + this.alpha() + '/>');
    },
    svg(extra) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + this.w + ' ' + this.h + '">' + this.out.join('') + (extra || '') + '</svg>'; },
  };

  // ---------- case pictures, chosen the way the site chooses its thumbnails (app.js drawThumb) ----------
  const C = window.Cube, Z = window.Puzzles;
  const ISO = { Beginner: 1, Cross: 1, F2L: 1, 'Winter-Variation': 1, 'Summer-Variation': 1, VLS: 1, VHLS: 1, ZBLS: 1, CLS: 1, ELS: 1, 'Mehta-6CO': 1, TSLE: 1, TTLL: 1, ZZ: 1, Petrus: 1, Mehta: 1, Heise: 1, FMC: 1, 'BLD-3style': 1, Patterns: 1, CMLL: 1, 'CMLL-OH': 1, '2-Look-CMLL': 1, SBLS: 1, LSE: 1, EOLR: 1, Roux: 1, CFOP2: 1, BLD: 1 };
  const MASK = { Cross: 'cross', F2L: 'f2l', 'Winter-Variation': 'oll', 'Summer-Variation': 'oll', '2-Look-OLL': 'oll', OLL: 'oll' };
  function parseFor(set, k, text) {
    if (!set.puzzle) { const mv = C.parseAlg(text, set.size || 3); if (k.pre) mv.pre = C.parseAlg(k.pre, set.size || 3); if (set.anchor) mv.anchor = set.anchor; return mv; }
    const name = set.model || set.puzzle, mv = Z.parse(name, text), alg = k.a.find((x) => x.m === text);
    mv.puz = name; mv.end = (alg && alg.end) || k.end || ''; mv.alt = !!set.alt;
    return mv;
  }
  const cache = new WeakMap();
  E.arrowMark = null;
  // opts: { size (drawing units), view: 'iso' | 'top', marks: what moves (3D, up to 3 pieces), arrows: PLL-style arrows on the top view }
  E.picture = function (set, k, opts) {
    opts = opts || {};
    const key = [opts.size, opts.view, !!opts.marks, !!opts.arrows].join('|'), m = cache.get(k) || new Map();
    cache.set(k, m);
    if (!m.has(key)) m.set(key, draw(set, k, opts));
    const r = m.get(key);
    E.arrowMark = r.mark;
    return r.svg;
  };
  function draw(set, k, opts) {
    const size = opts.size || 100, ctx = new SvgCtx(size, size), id = set.id || 'Beginner';
    if (set.puzzle === 'Clock') { const mv = k.a[0].m; Z.draw(ctx, size, 'Clock', mv, false); return { svg: ctx.svg() }; }
    if (set.puzzle) { const mv = parseFor(set, k, k.a[0].m); Z.render(ctx, size, size, Z.start(mv.puz, mv, mv.end, mv.alt), { zoom: 1.2 }); return { svg: ctx.svg() }; }
    const moves = parseFor(set, k, k.a[0].m), n = set.size || 3;
    const state = k.fwd ? C.solved(3) : C.startState(moves, n);
    if (k.fwd) C.applyMoves(state, C.parseAlg(k.a[0].m, 3));
    const mask = k.mask || MASK[id] || 'full';
    const iso = opts.view === 'iso' || (opts.view !== 'top' && ((ISO[id] && !k.top) || n !== 3));
    if (iso) {
      const o = { yaw: -0.6, pitch: 0.5, scheme: 'yellow', mask, zoom: 1.05 };
      if (opts.marks && !k.fwd && n === 3) { try { const p = C.movingPieces(state, moves, mask); if (p.length && p.length <= 3) o.marks = { pieces: p, alpha: 1, arrows: true, dest: true }; } catch (e) { /* no marks */ } }
      C.draw3D(ctx, size, size, state, o);
      return { svg: ctx.svg() };
    }
    C.drawTop(ctx, size, size, state, { scheme: 'yellow', mask });
    const a = opts.arrows && (mask === 'full' || mask === 'cll') ? topArrows(state, moves, size, mask) : { svg: '' };
    return { svg: ctx.svg(a.svg), mark: a.mark };
  }
  // arrows on the top view: where each top piece goes (the geometry of cube.js drawTop)
  function topArrows(state, moves, w, mask) {
    let pieces;
    try { pieces = C.movingPieces(state, moves, mask || 'full'); } catch (e) { return { svg: '' }; }
    const pad = w * 0.06, strip = w * 0.1, gap = w * 0.025, cell = (w - 2 * pad - 2 * strip - 4 * gap) / 3, x0 = pad + strip + gap;
    const at = (p) => [x0 + (p[0] + 1) * (cell + gap) + cell / 2, x0 + (p[2] + 1) * (cell + gap) + cell / 2];
    const list = pieces.filter((p) => p.from[1] === 1 && p.to[1] === 1 && (p.from[0] !== p.to[0] || p.from[2] !== p.to[2])).map((p) => ({ a: at(p.from), b: at(p.to) }));
    const key = (p) => p.join(), seen = new Set(), arrows = [];
    for (const x of list) {
      const k1 = key(x.a) + '>' + key(x.b), k2 = key(x.b) + '>' + key(x.a);
      if (seen.has(k2)) { arrows.find((y) => y.k === k2).both = true; continue; }
      seen.add(k1); arrows.push({ k: k1, a: x.a, b: x.b, both: false });
    }
    const core = w * 0.022, casing = w * 0.05, head = w * 0.075, out = [];
    let mark = null;
    if (arrows[0]) { const r = arrows[0], mx = (r.a[0] + r.b[0]) / 2, my = (r.a[1] + r.b[1]) / 2, dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], l = Math.hypot(dx, dy); mark = [(mx - dy / l * w * 0.09) / w * 100, (my + dx / l * w * 0.09) / w * 100]; }
    for (const r of arrows) {
      const dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, cut = cell * 0.22;
      const A = [r.a[0] + ux * cut, r.a[1] + uy * cut], B = [r.b[0] - ux * cut, r.b[1] - uy * cut];
      const tip = (P, sx, sy) => 'M' + f2(P[0]) + ' ' + f2(P[1]) + 'L' + f2(P[0] - sx * head - sy * head * 0.55) + ' ' + f2(P[1] - sy * head + sx * head * 0.55) + 'L' + f2(P[0] - sx * head + sy * head * 0.55) + ' ' + f2(P[1] - sy * head - sx * head * 0.55) + 'Z';
      const sA = r.both ? [A[0] + ux * head * 0.8, A[1] + uy * head * 0.8] : A, sB = [B[0] - ux * head * 0.8, B[1] - uy * head * 0.8];
      out.push({ line: 'M' + f2(sA[0]) + ' ' + f2(sA[1]) + 'L' + f2(sB[0]) + ' ' + f2(sB[1]), heads: tip(B, ux, uy) + (r.both ? tip(A, -ux, -uy) : '') });
    }
    // a white casing under all arrows, then the dark cores, so crossing arrows stay readable
    const svg = out.map((o) => '<path d="' + o.line + '" stroke="#fff" stroke-width="' + f2(casing) + '" stroke-linecap="round"/><path d="' + o.heads + '" fill="#fff" stroke="#fff" stroke-width="' + f2(casing - core) + '" stroke-linejoin="round"/>').join('') +
      out.map((o) => '<path d="' + o.line + '" stroke="#141A2B" stroke-width="' + f2(core) + '" stroke-linecap="round"/><path d="' + o.heads + '" fill="#141A2B"/>').join('');
    return { svg, mark };
  }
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
      try { C.drawPic(ctx, size, size, fr, 'yellow'); } catch (e) { continue; }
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

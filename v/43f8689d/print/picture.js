// Pictures of a case as SVG (vector), drawn by the site's own cube.js / puzzles.js into a recording "canvas".
// Used by the printable sheets (print/sheet.js) and by the page generator (tools/build.mjs), which puts them into the pages.
// TT_PICTURE.plain = true: the site's own colours (the printed sheet uses lighter greys and textures that survive greyscale).
(function (root) {
  'use strict';
  const window = root;
  const P = { plain: false };
  // ---------- an SVG "canvas": the site's drawing code paints into it, the result is vector ----------
  const PRINT_FILL = { '#5d6470': '#9AA0AB', '#a3a8b3': '#9AA0AB', '#9aa0ac': '#9AA0AB', '#14161a': '#1B2030' }; // lighter "does not matter" grey, plastic
  const PATTERN = { '#1565d8': 'dots', '#1faa4b': 'lines', '#ff8a1c': 'ring' }; // blue, green, orange get a texture so they differ in greyscale
  let uid = 0;
  const f2 = (v) => (P.plain ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toString(); // on screen (plain) one decimal is enough at this size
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
    col(c) { c = String(c).toLowerCase(); return (!P.plain && PRINT_FILL[c]) || c; },
    alpha() { return this.globalAlpha < 0.999 ? ' opacity="' + f2(this.globalAlpha) + '"' : ''; },
    fill() {
      if (!this.d) return;
      const raw = String(this.fillStyle).toLowerCase();
      this.lastFill = this.d; this.lastCol = raw;
      this.out.push('<path d="' + this.d + '" fill="' + this.col(raw) + '"' + this.alpha() + '/>');
      if (!P.plain && PATTERN[raw] && this.bb) this.out.push(this.texture(PATTERN[raw]));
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
    // plain pictures (web pages): a sticker's fill and its own edge become one element, and elements that follow each other with
    // the same paint become one path (same colour, same order: the picture does not change, the file gets much smaller)
    packed() {
      if (!P.plain) return this.out.join('');
      const els = [], re = /^<path d="([^"]*)" (.*?)\/>$/;
      for (const s of this.out) {
        const m = re.exec(s), last = els[els.length - 1];
        if (!m) { els.push({ raw: s }); continue; }
        let d = m[1], attrs = m[2];
        if (last && !last.raw && last.d === d && / fill="none" stroke=/.test(' ' + attrs) && /^fill="[^"]*"( opacity="[^"]*")?$/.test(last.attrs)) {
          last.attrs = last.attrs.replace(/^fill="[^"]*"/, (f) => f) + ' ' + attrs.replace(/^fill="none" /, ''); last.both = true; continue;
        }
        els.push({ d, attrs });
      }
      const merged = [];
      for (const e of els) {
        const last = merged[merged.length - 1];
        const same = (a) => { const f = /^fill="([^"]*)"/.exec(a), k = / stroke="([^"]*)"/.exec(a); return !k || (f && f[1] === k[1]) || (f && f[1] === 'none'); }; // painting order inside one path cannot show
        if (last && !last.raw && !e.raw && last.attrs === e.attrs && !/opacity|stroke-dasharray/.test(e.attrs) && same(e.attrs)) { last.d += e.d; continue; }
        merged.push(Object.assign({}, e));
      }
      return merged.map((e) => e.raw || '<path d="' + e.d + '" ' + e.attrs + '/>').join('');
    },
    svg(extra) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + this.w + ' ' + this.h + '"' + (P.plain ? ' width="' + this.w + '" height="' + this.h + '"' : '') + '>' + this.packed() + (extra || '') + '</svg>'; },
  };

  // ---------- case pictures, chosen the way the site chooses its thumbnails (app.js drawThumb) ----------
  const C = window.Cube, Z = window.Puzzles;
  const ISO = { Beginner: 1, Cross: 1, F2L: 1, 'Advanced-F2L': 1, 'Expert-F2L': 1, 'Winter-Variation': 1, 'Summer-Variation': 1, VLS: 1, VHLS: 1, ZBLS: 1, CLS: 1, ELS: 1, 'Mehta-6CO': 1, TSLE: 1, TTLL: 1, ZZ: 1, Petrus: 1, Mehta: 1, Heise: 1, FMC: 1, 'BLD-3style': 1, Patterns: 1, CMLL: 1, 'CMLL-OH': 1, '2-Look-CMLL': 1, SBLS: 1, LSE: 1, EOLR: 1, Roux: 1, CFOP2: 1, BLD: 1 };
  const MASK = { Cross: 'cross', F2L: 'f2l', 'Winter-Variation': 'oll', 'Summer-Variation': 'oll', '2-Look-OLL': 'oll', OLL: 'oll' };
  function parseFor(set, k, text) {
    if (!set.puzzle) { const mv = C.parseAlg(text, set.size || 3); if (k.pre) mv.pre = C.parseAlg(k.pre, set.size || 3); if (set.anchor) mv.anchor = set.anchor; return mv; }
    const name = set.model || set.puzzle, mv = Z.parse(name, text), alg = k.a.find((x) => x.m === text);
    mv.puz = name; mv.end = (alg && alg.end) || k.end || ''; mv.alt = !!set.alt;
    return mv;
  }
  const cache = new WeakMap();
  P.arrowMark = null;
  // opts: { size (drawing units), view: 'iso' | 'top', marks: what moves (3D, up to 3 pieces), arrows: PLL-style arrows on the top view }
  P.picture = function (set, k, opts) {
    opts = opts || {};
    const key = [opts.size, opts.view, !!opts.marks, !!opts.arrows, !!P.plain].join('|'), m = cache.get(k) || new Map();
    cache.set(k, m);
    if (!m.has(key)) m.set(key, draw(set, k, opts));
    const r = m.get(key);
    P.arrowMark = r.mark;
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
  P.SvgCtx = SvgCtx; P.ISO = ISO; P.MASK = MASK;
  root.TT_PICTURE = P;
})(typeof window !== 'undefined' ? window : globalThis);

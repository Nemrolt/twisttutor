(function () {
  'use strict';
  const SETS = window.ALG_SETS, C = window.Cube, V = window.Solver;
  let V4 = window.Solver4, V5 = window.Solver5; // solver4.js / solver5.js load when a 4x4 or 5x5 is chosen in Solve (tt-load.js, part 'solve')
  // a part of the app that is fetched only when a screen needs it (tt-load.js); a page without the loader has every file already
  const need = (part) => (window.TT ? window.TT.need(part) : Promise.resolve()).then(() => { V4 = window.Solver4; V5 = window.Solver5; });
  const tr = (text) => (window.i18n ? window.i18n.t(text) : text); // for text the page cannot swap by itself (canvas, dialogs)
  const $ = (id) => document.getElementById(id);
  // the sets, courses and learning paths are put together in data/site.js (shared with the sheets and the page generator)
  const BEGIN = window.LEARN_SET; // beginner course: steps with explanations and playable examples
  const VIDEOS = window.VIDEOS || {};
  for (const k in window.OWN_VIDEOS || {}) VIDEOS[k] = (VIDEOS[k] || []).concat(window.OWN_VIDEOS[k]); // our own short lessons, after the others
  // Saved data of the wrong shape (a hand-edited or damaged backup file, an old bug) must not stop the app: every saved value is
  // checked once at the start, a broken one is repaired or removed; a backup file is checked the same way before it is loaded.
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const strs = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
  const objOf = (test) => (v) => isObj(v) && Object.values(v).every(test);
  const SHAPES = { // key: a test for the parsed value, or a repair that returns the fixed value (undefined: remove it)
    'tt-learn': strs, 'tt-favs': strs, 'tt-hints': strs, 'tt-days': strs, 'tt-badges': (v) => v === null || strs(v),
    'tt-recent': (v) => Array.isArray(v) && v.every((x) => Array.isArray(x)), 'tt-last': Array.isArray, // [set id (null for the beginner course), case name]
    'tt-status': objOf((x) => typeof x === 'string'), 'tt-srs': objOf((x) => isObj(x) || isNum(x)), 'tt-own': isObj, 'tt-pairs': objOf((x) => typeof x === 'string'),
    'tt-daily': objOf(isNum), 'tt-count': objOf(isNum), 'tt-topt': isObj, 'tt-train': isObj, 'tt-guide': isObj, 'tt-print': isObj,
    'tt-xp': (v) => isObj(v) && isNum(v.xp), 'tt-quest': isObj, 'tt-today': (v) => isObj(v) && isNum(v.n),
    'tt-freeze': (v) => isObj(v) && isNum(v.have) && strs(v.used),
    'tt-times': { fix: (v) => { // per puzzle: keep the readable solves, drop what cannot be read
      if (!isObj(v)) return undefined;
      const out = {};
      for (const [puz, r] of Object.entries(v)) {
        if (!isObj(r)) continue;
        if (Array.isArray(r.last)) { if (r.last.every(isNum)) out[puz] = r; continue; } // the first timer's format, converted later
        if (!Array.isArray(r.solves)) continue;
        out[puz] = Object.assign({}, r, { solves: r.solves.filter((x) => isObj(x) && isNum(x.ms) && (x.s === undefined || (Array.isArray(x.s) && x.s.every(isNum)))) });
        if (r.ss !== undefined && !(Array.isArray(r.ss) && r.ss.every(isNum))) delete out[puz].ss;
        if (r.old !== undefined && r.old !== null && !isNum(r.old)) out[puz].old = null;
      }
      return out;
    } },
  };
  function cleanSaved(k, text) { // the value to keep (the same text, a repaired one) or null: remove it
    const sh = SHAPES[k];
    if (!sh || typeof text !== 'string') return typeof text === 'string' ? text : null;
    let v;
    try { v = JSON.parse(text); } catch (e) { return null; }
    if (v === null && k !== 'tt-badges') return null;
    if (sh.fix) { const f = sh.fix(v); return f === undefined ? null : JSON.stringify(f); }
    return sh(v) ? text : null;
  }
  try { // once at the start
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('tt-')) continue;
      const t = localStorage.getItem(k), c = cleanSaved(k, t);
      if (c === null) localStorage.removeItem(k); else if (c !== t) localStorage.setItem(k, c);
    }
  } catch (e) { /* storage not readable: nothing to check */ }
  let RET = null; // the way back from a screen a course button opened (see courseBackBar)
  let learned = new Set();
  try { learned = new Set(JSON.parse(localStorage.getItem('tt-learn')) || []); } catch (e) { /* ignore */ }
  { // the beginner course was rebuilt to follow its video: a step that teaches the same as before keeps its tick
    const RENAMED = { 'Step 1 · Get to know the cube': 'Before you start · Letters and the 4 moves', 'Step 2 · The white cross': 'Step 1 · The white cross', 'Step 3 · The white corners': 'Step 2 · The white corners', 'Step 4 · The middle ring': 'Step 3 · The middle layer', 'Step 5 · The yellow cross': 'Step 4 · The yellow cross' };
    const now = new Set(((window.LEARN_SET || {}).g || []).map((g) => g.n)); // the current steps 6 and 7 keep their ticks
    const had = [...learned].filter((k) => !now.has(k) && (RENAMED[k] || /^Step [678] · /.test(k)));
    if (had.length) { const keep = new Set([...learned].filter((k) => !had.includes(k))); for (const k of had) if (RENAMED[k]) keep.add(RENAMED[k]); learned = keep; try { localStorage.setItem('tt-learn', JSON.stringify([...learned])); } catch (e) { /* ignore */ } }
  }
  { // the 2x2 course was rebuilt to follow its tutorial: steps 2 and 3 teach something else now, so their old ticks go
    const GONE = ['2x2|2x2 · Step 2 · The yellow face', '2x2|2x2 · Step 3 · Corners into place'];
    if (GONE.some((k) => learned.has(k))) { for (const k of GONE) learned.delete(k); try { localStorage.setItem('tt-learn', JSON.stringify([...learned])); } catch (e) { /* ignore */ } }
  }
  const ORIGIN = new Map(); // case -> the set and group it belongs to
  const { EXTRA, MORE, COURSES, PATH, PATH_OF, METHOD_INFO, COURSE_PATH, CPATH_OF, FAMS, LEARN_FAMS, famOf } = window.TT_SITE;
  for (const set of [BEGIN, ...MORE, ...SETS]) for (const g of set.g) for (const k of g.c) ORIGIN.set(k, { set, group: g.n });
  const sizeOf = (k) => (k && ORIGIN.get(k).set.size) || 3;
  const Z = window.Puzzles;
  const puzOf = (k) => (k && ORIGIN.has(k) && ORIGIN.get(k).set.puzzle) || null; // Pyraminx, Skewb: not a cube
  const modelName = (k) => ORIGIN.get(k).set.model || puzOf(k); // a set may use its own letters for a puzzle
  function parseFor(k, text) { // the moves of an algorithm, for whatever puzzle the case belongs to
    const pz = puzOf(k);
    if (!pz) { const mv = C.parseAlg(text, sizeOf(k)); if (k.pre) mv.pre = C.parseAlg(k.pre, sizeOf(k)); if (ORIGIN.get(k) && ORIGIN.get(k).set.anchor) mv.anchor = ORIGIN.get(k).set.anchor; return mv; } // pre: the case ends in a later step, not solved
    const name = modelName(k), mv = Z.parse(name, text);
    const alg = k.a.find((x) => x.m === text); // an alternative may leave the puzzle held another way
    mv.puz = name; mv.end = (alg && alg.end) || k.end || ''; mv.alt = !!ORIGIN.get(k).set.alt;
    return mv;
  }
  const GREY = '#a3a8b3';
  function paintedModel(name, paint) { const m = Z.start(name, [], '', false); m.st.forEach((s, i) => { s.c = paint[i] || GREY; }); return m; }
  const modelFor = (mv) => (mv.paint ? paintedModel(mv.puz, mv.paint) : Z.start(mv.puz, mv, mv.end, mv.alt)); // the solver starts from what the user painted
  const stepKey = (set, g) => (set === BEGIN ? g.n : set.id + '|' + g.n);
  const favKey = (k) => ORIGIN.get(k).set.id + '|' + k.n;
  const TOUCH = window.matchMedia('(pointer: coarse)').matches;
  const tapWord = (text) => (TOUCH ? text : text.replace(/\btap\b/g, 'click').replace(/\bTap\b/g, 'Click')); // say click where there is a mouse
  let favs = new Set();
  try { favs = new Set(JSON.parse(localStorage.getItem('tt-favs')) || []); } catch (e) { /* ignore */ }
  const FAV = { id: 'FAV', n: '★ Favourites', g: [], all: [] };
  function refreshFav() {
    // one flat list, in the order the user arranged them
    const byKey = new Map([...ORIGIN.keys()].map((k) => [favKey(k), k]));
    const list = [...favs].map((key) => byKey.get(key)).filter(Boolean);
    const fams = FAMS.filter((f) => list.some((k) => famOf(ORIGIN.get(k).set) === f));
    FAV.all = list;
    FAV.g = fams.length > 1 ? fams.map((f) => ({ n: f, c: list.filter((k) => famOf(ORIGIN.get(k).set) === f) })) // several puzzles: one section each
      : list.length ? [{ n: TOUCH ? 'Hold a card, then drag to reorder' : 'Drag cards to reorder', c: list }] : [];
  }
  refreshFav();
  // Cross solver: the user marks where each cross edge is, we find the shortest solution.
  const SOLVER = { id: 'SOLVER', n: 'Cross solver', g: [] };
  const P = { on: false, placements: [null, null, null, null], active: 0, solution: null };
  let hits = null; // clickable stickers of the last picking frame
  // Timer: stopwatch with the last 10 times and the all-time best per puzzle.
  const TIMER = { id: 'TIMER', n: 'Timer', g: [] };
  const PUZZLES = ['3x3', '2x2', '4x4', '5x5', '6x6', 'Pyraminx', 'Skewb', 'Megaminx', 'Square-1', 'Clock', '3x3 last layer', '2x2–4x4 relay'];
  const RELAY = '2x2–4x4 relay', LLONLY = '3x3 last layer'; // extra scramble types: their times are kept apart from the whole-puzzle times
  const T = { on: false, steps: +(localStorage.getItem('tt-steps') || 1) || 1, splits: [], state: 'idle', start: 0, tick: 0, holdTimer: 0, block: 0, puzzle: '3x3', data: {}, scramble: '',
    inspOn: false, inInsp: false, armInsp: false, inspStart: 0, pen: 0, shown: false, pb: false, flip: false };
  try {
    T.data = JSON.parse(localStorage.getItem('tt-times')) || {};
    T.puzzle = localStorage.getItem('tt-puzzle') || '3x3';
    if (!PUZZLES.includes(T.puzzle)) T.puzzle = '3x3'; // a puzzle that is no longer offered (its saved times stay in the backup)
    T.inspOn = !!localStorage.getItem('tt-insp');
  } catch (e) { /* ignore */ }
  // Timer options: hide the running time, type times by hand, scramble length and target time per puzzle
  T.opt = { hide: false, type: false, len: {}, target: {} };
  try { Object.assign(T.opt, JSON.parse(localStorage.getItem('tt-topt')) || {}); } catch (e) { /* ignore */ }
  // Move practice: show one move, wait, animate it, repeat.
  const DRILL = { id: 'DRILL', n: 'Move practice', g: [] };
  const D = { on: false, running: true, timer: 0, wait: 2, count: 0, text: '', puz: '3x3',
    groups: { basic: true, wide: true, slice: true, rot: true } };
  // Free play: a puzzle the visitor turns by dragging or with buttons; scramble, undo, a move counter and a clock.
  const PLAY = { id: 'PLAY', n: 'Free play', g: [] };
  // Solve analysis: a typed 3x3 solve, replayed and split into the CFOP steps.
  const ANALYZE = { id: 'ANALYZE', n: 'Solve analysis', g: [] };
  const A = { on: false, scr: '', sol: '', time: '', at: null, r: null };
  const F = { on: false, puz: '3x3', hist: [], queue: [], t0: 0, scr: false, done: null, tick: 0, hits: null, wide: false, more: false, clock: true, busy: false };
  // Learning status per case ('learning' | 'learned') and the trainer's schedule (level + next review time).
  let stat = {}, srs = {};
  try { stat = JSON.parse(localStorage.getItem('tt-status')) || {}; srs = JSON.parse(localStorage.getItem('tt-srs')) || {}; } catch (e) { /* ignore */ }
  const saveStat = () => {
    try { localStorage.setItem('tt-status', JSON.stringify(stat)); localStorage.setItem('tt-srs', JSON.stringify(srs)); } catch (e) { /* ignore */ }
  };
  const TRAIN = { id: 'TRAIN', n: 'Trainer', g: [] };
  const GUIDE = { id: 'GUIDE', n: 'Guides', g: [] };
  const TYPED = { n: 'Your algorithm', a: [{ m: '' }] }, TYPED_SET = { id: 'TYPED', n: 'Guides', g: [{ n: 'Play any algorithm', c: [TYPED] }] };
  ORIGIN.set(TYPED, { set: TYPED_SET, group: 'Play any algorithm' });
  // Whole-cube solver: the user paints the stickers, we answer with the beginner-method solution.
  const FULL = { id: 'FULL', n: 'Whole-cube solver', g: [] };
  const X = { on: false, st: null, color: 'U', result: null, from: [], msg: '', size: 3, puz: null, pst: null, pcolor: null }; // puz: Pyraminx or Skewb, painted in pst
  const Q = { on: false, mode: 'recall', src: 'learning', group: '', kase: null, shown: false, right: 0, total: 0, free: false,
    missed: [], asked: 0, missedAt: -9, options: [] };
  try { Object.assign(Q, JSON.parse(localStorage.getItem('tt-train')) || {}); } catch (e) { /* ignore */ }
  // Own algorithms per case, activity days (for streaks), today's counter, counters for badges.
  const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } };
  let own = load('tt-own', {}), days = load('tt-days', []), today = load('tt-today', { d: '', n: 0 });
  const tally = load('tt-count', { rev: 0, quiz: 0, run: 0 }), daily = load('tt-daily', {});
  let earned = load('tt-badges', null);

  // Look and level: theme (auto / light / dark), letters on the stickers, what the user said about themselves, hints already shown.
  const raw = (key) => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } };
  const keep = (key, value) => { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch (e) { /* ignore */ } };
  let bootQuiet = false; // true while the start screen is prepared: opening the first case is not a visit (else a first visitor is "back" after a language change)
  let theme = raw('tt-theme') || 'light', cb = !!raw('tt-cb'), level = raw('tt-level');
  const seen = load('tt-hints', []);
  if (!level && raw('tt-last')) level = raw('tt-status').length > 2 ? 'fast' : 'new'; // people who used the app before the welcome screen existed
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
  const algsOf = (k) => (own[favKey(k)] || []).map((m) => ({ m, l: 'my algorithm', own: true })).concat(k.a);
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  let rnd = Math.random; // swapped for a date-seeded generator when making the daily scramble
  const MASK = { 'Cross': 'cross', 'F2L': 'f2l', 'Winter-Variation': 'oll', 'Summer-Variation': 'oll', '2-Look-OLL': 'oll', 'OLL': 'oll' };
  // the trainer's list of sources still groups the 3x3 sets like before: built from PATH
  const METHODS = [
    ['CFOP method: the main sets', (r) => r.m === 'CFOP' && r.lv === 1],
    ['CFOP method: extra sets for advanced solvers', (r) => r.m === 'CFOP' && r.lv > 1],
    ['CFOP with one hand', (r) => r.m === 'OH'],
    ['Roux method: the main sets', (r) => r.m === 'Roux' && r.lv === 1],
    ['Roux method: extra set for advanced solvers', (r) => r.m === 'Roux' && r.lv === 2],
    ['Roux method: specialist sets', (r) => r.m === 'Roux' && r.lv === 3],
    ['Just for fun', (r) => r.m === 'Fun'],
  ].map(([label, test]) => [label, PATH.filter(test).sort((a, b) => a.p - b.p).map((r) => r.id)]);
  const ISO_THUMB = { 'Beginner': true, 'Cross': true, 'F2L': true, 'Advanced-F2L': true, 'Expert-F2L': true, 'Winter-Variation': true, 'Summer-Variation': true, 'VLS': true, 'VHLS': true, 'ZBLS': true, 'CLS': true, 'ELS': true, 'Mehta-6CO': true, 'TSLE': true, 'TTLL': true, 'ZZ': true, 'Petrus': true, 'Mehta': true, 'Heise': true, 'FMC': true, 'BLD-3style': true, 'Patterns': true, 'CMLL': true, 'CMLL-OH': true, '2-Look-CMLL': true, 'SBLS': true, 'LSE': true, 'EOLR': true, 'Roux': true, 'CFOP2': true, 'BLD': true, 'TYPED': true };
  const DEFAULT_VIEW = { yaw: -0.6, pitch: 0.5 };

  const S = {
    set: SETS[0], kase: null, group: '', algIdx: 0,
    moves: [], cubies: C.solved(), idx: 0,
    anim: null, playing: false, speed: 1,
    yaw: DEFAULT_VIEW.yaw, pitch: DEFAULT_VIEW.pitch,
    full: false, scheme: 'yellow', page: null,
  };
  const mask = (k) => (S.full || F.on || A.on || (!k && D.on) ? 'full' : !k && P.on ? 'cross' : !(k || S.kase) ? 'full' : (k || S.kase).mask || MASK[ORIGIN.get(k || S.kase).set.id] || 'full');

  // ---------- main canvas ----------
  const canvas = $('cube'), ctx = canvas.getContext('2d');
  let cw = 0, ch = 0, dirty = true;
  function resize() {
    // at most 2 canvas pixels per screen point: phones with 3 (iPhones) look the same, and each picture costs about a third less
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = r.width; ch = r.height;
    canvas.width = Math.max(1, Math.round(cw * dpr));
    canvas.height = Math.max(1, Math.round(ch * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
  }
  new ResizeObserver(resize).observe(canvas);
  // back on the screen after scrolling away: draw at once. Safari may drop the picture of a canvas that is off the screen,
  // and the cube only draws again when something changes, so it stayed empty for a moment.
  if (window.IntersectionObserver) new IntersectionObserver((es) => { if (es[es.length - 1].isIntersecting) dirty = true; }).observe(canvas);

  const PZ_LETTERS = { '#f4f4f4': 'W', '#ffd500': 'Y', '#1faa4b': 'G', '#1565d8': 'B', '#d92b2b': 'R', '#ff8a1c': 'O', '#8e44c9': 'P', '#9aa0ac': 'Gy', '#8fd16a': 'LG', '#f48fb1': 'Pk', '#fff3b0': 'Cr', '#7ec8ff': 'LB' };
  const PAINT_CUBE = { 3: C.solved(), 2: C.solved(2), 4: C.solved(4), 5: C.solved(5) };
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  // How far a turn (or camera swing) has come, 0 to 1. It moves on by the time since the last picture, but never by more than
  // a sixth of the turn in one picture: one slow picture on a phone (often the first one of a turn) used to eat the whole turn,
  // so the cube jumped straight to the end. Now a turn always shows at least six in-between pictures.
  const progress = (a, now) => {
    if (a.start === null) { a.start = now; a.done = 0; }
    a.done += Math.min(now - a.start, Math.max(34, a.dur / 6));
    a.start = now;
    return Math.min(1, a.done / a.dur);
  };
  function frame(now) {
    let anim = null;
    if (S.cam) {
      const k = S.cam;
      const t = progress(k, now), e = ease(t);
      S.yaw = k.y0 + (k.y1 - k.y0) * e; S.pitch = k.p0 + (k.p1 - k.p0) * e;
      dirty = true;
      if (t >= 1) { S.cam = null; k.then(); }
    }
    if (S.anim) {
      const a = S.anim;
      const t = progress(a, now);
      if (t >= 1) {
        S.anim = null;
        if (S.model) Z.applyMove(S.model, a.mv); else C.applyMove(S.cubies, a.mv);
        S.idx += a.step;
        updateMoves();
        if (a.onDone) a.onDone();
        if (S.playing) {
          if (S.stopAt && S.idx >= S.stopAt) { S.stopAt = 0; setPlaying(false); } // the analysis plays one step and stops
          else if (S.idx < S.moves.length) startMove(1); else setPlaying(false);
        }
      } else {
        anim = S.model ? { mv: a.mv, f: ease(t) } : { axis: a.mv.axis, layers: a.mv.layers, angle: a.mv.q * Math.PI / 2 * ease(t) };
      }
      dirty = true;
    }
    const marks = markFrame(now);
    if (dirty && cw > 0) {
      dirty = false;
      ctx.clearRect(0, 0, cw, ch);
      const picking = P.on && P.solution === null, painting = X.on && !X.result;
      hits = picking || painting || F.on ? [] : null;
      if (S.model && !picking && !painting) Z.render(ctx, cw, ch, S.model, { yaw: S.yaw - DEFAULT_VIEW.yaw - 0.45, pitch: S.pitch - DEFAULT_VIEW.pitch + 0.45, anim, zoom: 0.92, letters: cb && PZ_LETTERS, hits: F.on ? hits : null });
      else if (painting && X.puz) Z.render(ctx, cw, ch, paintedModel(X.puz, X.pst), { yaw: S.yaw - DEFAULT_VIEW.yaw - 0.45, pitch: S.pitch - DEFAULT_VIEW.pitch + 0.45, zoom: 0.92, hits, letters: cb && PZ_LETTERS, ring: ringAtP });
      else if (painting) C.draw3D(ctx, cw, ch, PAINT_CUBE[X.size], { yaw: S.yaw, pitch: S.pitch, hits, paint: paintColor, ring: ringAt, letters: cb, zoom: X.size === 5 ? 1.15 : 1 }); // 150 stickers: a bigger picture, so each one is easier to tap
      else
      C.draw3D(ctx, cw, ch, picking ? C.crossPickState(P.placements) : S.cubies,
        { yaw: S.yaw, pitch: S.pitch, scheme: Q.on && Q.neutral && Q.kase && C.SCHEMES.any ? 'any' : S.scheme, mask: mask(), anim, hits, letters: cb, marks: picking ? null : marks });
    }
    if (F.on && hits && hits.length) F.hits = hits; // free play: the stickers of the last still picture, for dragging a layer
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- show what moves ----------
  // Before the first move of a case, the player marks the pieces the case is about and where they go (found by Cube.movingPieces,
  // which compares the start of the case with its end). The marks fade out when a move plays and come back at the start.
  // How much to mark, by the number of pieces that move (counted over the beginner course, F2L, OLL, PLL and the 2x2, 4x4, 5x5 sets):
  //   1 to 3: an outline, a dashed outline where it goes and an arrow for each (beginner steps 2 to 4, F2L, U and A perms)
  //   4 to 6: only the outlines; the arrows of four or more pieces cross each other (T perm, most 2x2 CLL, many OLL)
  //   7 or more: no marks, they would cover most of the layer; one line says how many pieces move
  function markRule(n) {
    return n <= 3 ? 'arrows' : n <= 6 ? 'outlines' : 'nothing';
  }
  let markOn = true;
  try { markOn = localStorage.getItem('tt-marks') !== '0'; } catch (e) { /* ignore */ }
  const MK = { moves: null, pieces: [], rule: 'nothing', alpha: 0, t0: 0, last: 0, sig: '', shown: false, beat: 0 };
  const stillMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const markable = () => !!(markOn && S.kase && S.moves && S.moves.length && !S.model && !S.moves.puz && !S.moves.from && !S.moves.fwd && !S.moves.paint &&
    !Q.on && !D.on && !P.on && !F.on && !A.on && !X.on && !T.on && !S.page);
  const COLOUR_OF = { yellow: { U: 'yellow', D: 'white', F: 'blue', B: 'green', R: 'red', L: 'orange' }, white: { U: 'white', D: 'yellow', F: 'green', B: 'blue', R: 'red', L: 'orange' } };
  function pieceSentence(p) { // "The white–blue edge moves from the top layer to the bottom layer."
    const names = COLOUR_OF[S.scheme] || COLOUR_OF.yellow, e = (sizeOf(S.kase) - 1) / 2, h = p.home, cols = [];
    if (Math.abs(h[1]) === e) cols.push(names[h[1] > 0 ? 'U' : 'D']);
    if (Math.abs(h[2]) === e) cols.push(names[h[2] > 0 ? 'F' : 'B']);
    if (Math.abs(h[0]) === e) cols.push(names[h[0] > 0 ? 'R' : 'L']);
    const name = cols.join('–') + ' ' + ['corner', 'edge', 'centre piece'][p.kind];
    const layer = (pos) => (pos[1] === e ? 'top layer' : pos[1] === -e ? 'bottom layer' : 'middle layer');
    if (p.from.join() === p.to.join()) return 'The ' + name + ' turns in place.';
    if (layer(p.from) === layer(p.to)) return 'The ' + name + ' moves to another place in the ' + layer(p.from) + '.';
    return 'The ' + name + ' moves from the ' + layer(p.from) + ' to the ' + layer(p.to) + '.';
  }
  function markInfo(can) { // the line under the cube and the sentence for screen readers
    const box = $('markinfo'), n = can ? MK.pieces.length : 0;
    let line = '', say = '';
    if (n && MK.focus) line = say = tr('White outline: the corner you are working on. It keeps its outline while the moves play.');
    else if (n) {
      const each = n <= 6 ? MK.pieces.map((p) => tr(pieceSentence(p))) : [];
      if (MK.rule === 'arrows') { say = each.join(' '); line = n === 1 ? each[0] : tr('White outline: the pieces that move. Dashed outline and arrow: where they go.'); }
      else if (MK.rule === 'outlines') { line = tr(n + ' pieces move. Each one has a white outline.'); say = line + ' ' + each.join(' '); }
      else line = say = tr(n + ' pieces move, too many to mark. Press Play and watch.');
    }
    box.textContent = line;
    box.hidden = !line; // keeps its room while a case plays, so the cube does not jump
    canvas.setAttribute('aria-label', say ? tr('3D cube') + ': ' + say : '3D cube');
  }
  function markFrame(now) { // called every frame: keeps the marks in step with the player; returns what draw3D should draw
    const can = markable();
    if (can && S.kase.placed) return placedFrame(now);
    if (MK.placed) { MK.placed = null; MK.sig = ''; }
    if (can && MK.moves !== S.moves) {
      MK.moves = S.moves; MK.pieces = [];
      MK.focus = false;
      try { const k = S.kase, start = C.startState(S.moves, sizeOf(k));
        if (k.focus) { // a case about one piece (beginner step 7: the corner being turned): outline only that piece, for the whole example
          const e = (sizeOf(k) - 1) / 2, at = [0, 0, 0]; for (const ch of k.focus) { const i = 'RLUDFB'.indexOf(ch); at[i >> 1] = i & 1 ? -e : e; }
          let state = start; if (k.focusEnd) { state = C.clone(start); C.applyMoves(state, S.moves); } // the piece that ends there (it comes into place)
          const c = state.find((x) => x.pos.join() === at.join());
          MK.pieces = c ? [{ kind: 0, home: c.home, from: c.pos.slice(), to: c.pos.slice(), st: [] }] : [];
          MK.focus = MK.pieces.length > 0;
        } else MK.pieces = C.movingPieces(start, S.moves, k.mask || MASK[ORIGIN.get(k).set.id] || 'full');
      } catch (e) { MK.pieces = []; }
      MK.rule = MK.focus ? 'outlines' : MK.pieces.length ? markRule(MK.pieces.length) : 'nothing';
      MK.t0 = now; MK.ver = (MK.ver || 0) + 1;
    }
    const sig = can + '|' + S.scheme + '|' + (can ? MK.ver : '');
    if (sig !== MK.sig) { MK.sig = sig; markInfo(can); }
    const atStart = can && (MK.focus || (S.idx === 0 && !(S.anim && S.anim.step > 0))); // a focus piece keeps its line the whole time
    const want = atStart && MK.rule !== 'nothing' ? 1 : 0;
    if (atStart !== MK.shown) { MK.shown = atStart; $('markinfo').classList.toggle('on', atStart && MK.pieces.length > 0); }
    const dt = Math.min(100, now - (MK.last || now));
    MK.last = now;
    if (!can) { if (MK.alpha) { MK.alpha = 0; dirty = true; } return null; }
    if (MK.alpha !== want) {
      if (want && MK.alpha === 0) MK.t0 = now; // the pulse starts again each time the marks come back
      MK.alpha = stillMotion.matches ? want : want > MK.alpha ? Math.min(1, MK.alpha + dt / 260) : Math.max(0, MK.alpha - dt / 170);
      dirty = true;
    }
    if (MK.rule === 'nothing') return null;
    if (S.anim || S.idx > 0) dirty = dirty || false; // the outlines stay on the pieces while the case plays; only the arrows fade
    let pulse = 0; // a gentle pulse for the first seconds, about 25 pictures a second; still after that, and never with reduced motion
    const age = now - MK.t0;
    if (!stillMotion.matches && age < 7000 && atStart) {
      pulse = 0.5 - 0.5 * Math.cos(age / 1400 * 2 * Math.PI);
      if (now - MK.beat > 40) { MK.beat = now; dirty = true; }
    } else if (age < 7100) dirty = true; // one last still picture
    return { pieces: MK.pieces, alpha: 1, arrowAlpha: ease(MK.alpha), pulse, arrows: MK.rule === 'arrows', dest: MK.rule === 'arrows' };
  }
  // A case with placed: true (2x2 course, step 2) marks only one thing: the top pieces that are in their right place. They are
  // shown before the first move and after the last one (in between the bottom layer moves too, so "in place" means nothing),
  // and blink for a moment each time they are shown, so the reader sees which piece is in place now.
  function placedFrame(now) {
    const k = S.kase, still = !S.anim && (S.idx === 0 || S.idx === S.moves.length);
    const key = still ? S.moves.length + '|' + S.idx : 'moving';
    if (!MK.placed || MK.placed.moves !== S.moves || MK.placed.key !== key) {
      const pieces = still ? C.topPlaced(S.cubies, sizeOf(k)).map((c) => ({ kind: 0, home: c.home.slice(), from: c.pos.slice(), to: c.pos.slice(), st: [] })) : [];
      MK.placed = { moves: S.moves, key, pieces, t0: now };
      MK.moves = null; dirty = true;
      const box = $('markinfo');
      box.textContent = still ? (pieces.length ? tr('White outline: a top piece that is in its right place.') : tr('No top piece is in its right place.')) : '';
      box.hidden = !still; box.classList.toggle('on', still);
      MK.sig = 'placed';
    }
    const P = MK.placed;
    if (!P.pieces.length) return null;
    const age = now - P.t0, blink = !stillMotion.matches && age < 2400;
    if (blink || age < 2500) dirty = true;
    return { pieces: P.pieces, alpha: 1, arrowAlpha: 1, pulse: blink ? 0.5 - 0.5 * Math.cos(age / 600 * 2 * Math.PI) : 0, arrows: false, dest: false };
  }
  $('marks').checked = markOn;
  $('marks').onchange = (e) => { markOn = e.target.checked; try { localStorage.setItem('tt-marks', markOn ? '1' : '0'); } catch (err) { /* ignore */ } dirty = true; };

  // ---------- playback ----------
  function viewFor(axis) { // null if the side is in view; else the view that shows it
    const yr = S.yaw - DEFAULT_VIEW.yaw - 0.45, pr = S.pitch - DEFAULT_VIEW.pitch + 0.45;
    const z = -axis[0] * Math.sin(yr) + axis[2] * Math.cos(yr);
    if (axis[1] * Math.sin(pr) + z * Math.cos(pr) > 0.2) return null;
    const flat = Math.hypot(axis[0], axis[2]) > 0.2;
    let yaw = (flat ? Math.atan2(-axis[0], axis[2]) + 0.4 : yr) + DEFAULT_VIEW.yaw + 0.45;
    while (yaw - S.yaw > Math.PI) yaw -= 2 * Math.PI;
    while (S.yaw - yaw > Math.PI) yaw += 2 * Math.PI;
    const tilt = axis[1] > 0.7 ? 0.6 : axis[1] < -0.7 ? -0.8 : axis[1] > 0 ? 0.35 : -0.35;
    return { yaw, pitch: tilt + DEFAULT_VIEW.pitch - 0.45 };
  }
  function startMove(step) {
    if (S.anim || S.cam) return;
    if (S.model && S.moves.paint && S.moves.puz === 'Megaminx') {
      const next = step > 0 ? S.moves[S.idx] : S.moves[S.idx - 1], to = next && viewFor(next.axis);
      if (to) { S.cam = { y0: S.yaw, p0: S.pitch, y1: to.yaw, p1: to.pitch, start: null, dur: 500 / S.speed, then: () => startMove(step) }; dirty = true; return; }
    }
    if (step > 0 && S.idx >= S.moves.length) return;
    if (step < 0 && S.idx <= 0) return;
    const mv = step > 0 ? S.moves[S.idx] : S.model ? Z.invert(S.moves[S.idx - 1]) : C.invertMove(S.moves[S.idx - 1]);
    const dur = (Math.abs(mv.q) > 1 ? 620 : 440) / S.speed;
    S.anim = { mv, step, start: null, dur };
    updateMoves();
  }
  function setPlaying(on) {
    S.playing = on;
    $('play').textContent = on ? 'Pause' : 'Play';
    if (on) {
      if (S.idx >= S.moves.length) jumpTo(0);
      startMove(1);
    }
  }
  function jumpTo(n) {
    S.anim = null; S.cam = null;
    S.model = null;
    document.body.classList.toggle('puz', !!S.moves.puz); // the colour options only make sense on a cube
    if (S.moves.puz) { S.model = modelFor(S.moves); Z.applyMoves(S.model, S.moves.slice(0, n)); }
    else {
      S.cubies = S.moves.from ? C.clone(S.moves.from) : S.moves.fwd ? C.solved(3) : C.startState(S.moves, X.on ? X.size : sizeOf(S.kase)); // patterns start solved
      C.applyMoves(S.cubies, S.moves.slice(0, n));
    }
    S.idx = n;
    dirty = true;
    updateMoves();
  }

  function updateMoves() {
    const kids = $('moves').children;
    const current = S.anim ? (S.anim.step > 0 ? S.idx : S.idx - 1) : -1;
    for (let i = 0; i < kids.length; i++)
      kids[i].className = 'mv' + (i === current ? ' now' : i < S.idx ? ' done' : '');
    if (A.on) { const chip = kids[Math.min(kids.length - 1, Math.max(0, S.idx))]; if (chip) $('moves').scrollLeft = chip.offsetLeft - $('moves').offsetLeft - $('moves').clientWidth / 2; }
    if (X.on && X.result) {
      [...$('algs').children].forEach((row, i) => {
        const on = S.idx >= X.from[i] && (i + 1 === X.from.length || S.idx < X.from[i + 1]);
        if (on && !row.classList.contains('on')) $('algs').scrollTop = row.offsetTop - $('algs').offsetTop;
        row.classList.toggle('on', on);
      });
      const chip = kids[Math.min(kids.length - 1, Math.max(0, S.idx))];
      if (chip) $('moves').scrollLeft = chip.offsetLeft - $('moves').offsetLeft - $('moves').clientWidth / 2;
    }
    $('status').textContent = D.on ? 'Move #' + D.count : P.on && P.solution === null
      ? P.placements.filter(Boolean).length + ' / 4 edges marked'
      : S.idx >= S.moves.length && !S.moves.fwd ? (S.moves.pre ? 'Step done ✔' : 'Solved ✔') : 'Move ' + S.idx + ' / ' + S.moves.length;
  }

  // ---------- selection ----------
  function selectAlg(i) {
    S.algIdx = i;
    setPlaying(false);
    S.moves = parseFor(S.kase, variant(S.algs[i].m));
    if (S.kase.fwd) S.moves.fwd = true;
    [...$('algs').children].forEach((el, k) => el.classList.toggle('on', k === i));
    buildChips();
    jumpTo(0);
  }
  function buildChips() {
    const box = $('moves');
    box.textContent = '';
    S.moves.forEach((m, k) => {
      const b = document.createElement('div');
      b.className = 'mv';
      b.textContent = m.text;
      b.title = 'Jump to after this move';
      b.onclick = () => { setPlaying(false); jumpTo(k + 1); };
      box.appendChild(b);
    });
  }

  // ---------- timer ----------
  const fmtTime = (ms) => {
    if (ms === null || ms === undefined) return '—';
    if (ms === Infinity) return 'DNF';
    const cs = Math.floor(ms / 10), m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60, c = cs % 100;
    const two = (n) => String(n).padStart(2, '0');
    return (m ? m + ':' + two(s) : s) + '.' + two(c);
  };
  // One record per puzzle: { solves: [{ ms, p: 0 | 2 | 'dnf', d: timestamp }, ...newest first], old: best time from before full history }
  function record() {
    let r = T.data[T.puzzle];
    if (!r) r = T.data[T.puzzle] = { solves: [], old: null };
    if (r.last) { // data saved by the first version of the timer
      r.solves = r.last.map((ms) => ({ ms, p: 0, d: 0 }));
      r.old = r.best !== null && !r.last.includes(r.best) ? r.best : null;
      delete r.last; delete r.best;
    }
    if (!Array.isArray(r.ss)) r.ss = r.from ? [r.from] : []; // moments "Start a new session" was pressed (r.from = the latest)
    return r;
  }
  const eff = (s) => (s.p === 'dnf' ? Infinity : s.ms + (s.p === 2 ? 2000 : 0));
  const solveText = (s) => (s.p === 'dnf' ? 'DNF' : fmtTime(eff(s)) + (s.p === 2 ? '+' : ''));
  // Cubing average: drop the best and the worst time, average the rest. More than one DNF makes it a DNF.
  function avgOf(list) {
    const v = list.map(eff).sort((a, b) => a - b).slice(1, -1);
    return v.includes(Infinity) ? Infinity : v.reduce((a, b) => a + b, 0) / v.length;
  }
  function timerStats(r) {
    const s = r.solves, ok = s.map(eff).filter((t) => t !== Infinity);
    let best = ok.length ? Math.min(...ok) : null;
    if (r.old !== null && r.old !== undefined && (best === null || r.old < best)) best = r.old;
    const cur = (n) => (s.length >= n ? avgOf(s.slice(0, n)) : null);
    let bestAo5 = null;
    for (let i = 0; i + 5 <= s.length; i++) {
      const a = avgOf(s.slice(i, i + 5));
      if (a !== Infinity && (bestAo5 === null || a < bestAo5)) bestAo5 = a;
    }
    return { best, ao5: cur(5), ao12: cur(12), bestAo5, mean: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null, count: s.length };
  }
  const saveTimes = () => {
    try {
      localStorage.setItem('tt-times', JSON.stringify(T.data));
      localStorage.setItem('tt-puzzle', T.puzzle);
      localStorage.setItem('tt-insp', T.inspOn ? '1' : '');
      localStorage.setItem('tt-steps', String(T.steps || 1));
      localStorage.setItem('tt-topt', JSON.stringify(T.opt));
    } catch (e) { /* ignore */ }
  };

  // ----- scrambles -----
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  function cubeScramble(n, len) {
    // 2x2: draw again if the scramble can be solved in 4 turns or fewer
    for (let k = 0; k < 50; k++) { const s = drawCubeScramble(n, len); if (n !== 2 || !nearSolved2(s)) return s; }
    return drawCubeScramble(n, len);
  }
  function drawCubeScramble(n, len) {
    const faces = n === 2 ? 'URF' : 'URFDLB', out = [];
    const widths = n <= 3 ? [''] : n <= 5 ? ['', 'w'] : ['', 'w', '3w'], layers = { '': 1, w: 2, '3w': 3 };
    let last = -1, before = -1, lastW = '';
    while (out.length < len) {
      const f = Math.floor(rnd() * faces.length);
      if (f === last || (f % 3 === last % 3 && f % 3 === before % 3)) continue; // no repeats, no three turns on one axis
      const w = pick(widths);
      if (f % 3 === last % 3 && layers[w] + layers[lastW] >= n) continue; // two opposite wide turns that together cover every layer (Rw Lw' on a 4x4) would only turn the whole cube
      before = last; last = f; lastW = w;
      out.push((w === '3w' ? '3' + faces[f] + 'w' : faces[f] + w) + pick(['', "'", '2']));
    }
    return out.join(' ');
  }
  let near2 = null; // every 2x2 position at most 4 turns from solved
  function nearSolved2(text) {
    try {
      if (!near2) { near2 = new Set([M2.SOLVED.join('')]); let level = [M2.SOLVED]; for (let d = 0; d < 4; d++) { const next = []; for (const st of level) for (const m of M2.MOVES) { const x = M2.apply(st, m), k = x.join(''); if (!near2.has(k)) { near2.add(k); next.push(x); } } level = next; } }
      let st = M2.SOLVED; for (const t of text.split(/\s+/)) { const m = M2.MOVES.find((x) => x.text === t); if (!m) return false; st = M2.apply(st, m); }
      return near2.has(st.join(''));
    } catch (e) { return false; }
  }
  function simpleScramble(faces, len) {
    const out = [];
    let last = '';
    while (out.length < len) {
      const f = pick(faces.split(''));
      if (f === last) continue;
      last = f;
      out.push(f + pick(['', "'"]));
    }
    return out;
  }
  function newScramble() {
    T.daily = '';
    T.duel = null;
    const p = T.puzzle, len = T.opt.len[p], n = { '2x2': [2, len || 9], '3x3': [3, len || 20], '4x4': [4, len || 40], '5x5': [5, len || 60], '6x6': [6, len || 80] }[p];
    if (n) T.scramble = cubeScramble(n[0], n[1]);
    else if (p === RELAY) T.scramble = '2x2: ' + cubeScramble(2, 9) + '\n3x3: ' + cubeScramble(3, 20) + '\n4x4: ' + cubeScramble(4, 40);
    else if (p === LLONLY) T.scramble = llScramble();
    else if (p === 'Skewb') T.scramble = simpleScramble('RLUB', len || 9).join(' ');
    else if (p === 'Pyraminx') {
      const tips = 'ulrb'.split('').map((t) => pick([null, t, t + "'"])).filter(Boolean);
      T.scramble = simpleScramble('ULRB', len || 9).concat(tips).join(' ');
    } else if (p === 'Megaminx') {
      T.scramble = Array.from({ length: len || 7 }, () =>
        Array.from({ length: 10 }, (_, i) => (i % 2 ? 'D' : 'R') + pick(['++', '--'])).join(' ') + ' U' + pick(['', "'"])).join('\n');
    } else T.scramble = window.Puzzles ? window.Puzzles.scramble(p, rnd, len) : '';
    showScramble();
  }
  // Last layer only: the turns that lead to a random OLL case followed by a random PLL case (from the site's own sets), the first two layers solved
  function llScramble() {
    const algs = (id) => { const set = SETS.find((x) => x.id === id); return set ? set.g.flatMap((g) => g.c.map((k) => k.a[0].m)).filter((m) => !/[xyz]/.test(m)) : []; };
    const auf = () => pick(['', 'U', 'U2', "U'"]), text = [auf(), pick(algs('OLL')), auf(), pick(algs('PLL')), auf()].join(' ');
    let out;
    try { out = setupText(C.parseAlg(text)).split(/\s+/).filter(Boolean); } catch (e) { return cubeScramble(3, 20); }
    const q = (t) => (t.endsWith("'") ? 3 : t.endsWith('2') ? 2 : 1), merged = [];
    for (const t of out) { // U U2 -> U'
      const last = merged[merged.length - 1];
      if (last && last[0] === t[0] && /^[UDRLFB]['2]?$/.test(t) && /^[UDRLFB]['2]?$/.test(last)) {
        const n = (q(last) + q(t)) % 4;
        merged.pop();
        if (n) merged.push(t[0] + ['', '', '2', "'"][n]);
      } else merged.push(t);
    }
    return merged.join(' ');
  }
  const scrLens = (p) => ({ '2x2': [5, 7, 9, 11, 15], '3x3': [10, 15, 20, 25, 30], '4x4': [20, 30, 40, 50, 60], '5x5': [40, 50, 60, 70, 80], '6x6': [60, 70, 80, 90, 100], Pyraminx: [6, 9, 11, 15], Skewb: [7, 9, 11, 15], Megaminx: [3, 5, 7], 'Square-1': [8, 10, 12, 14] }[p]);
  function showScramble() {
    const text = $('scrtext'), cv = $('scrprev'), tag = $('scrtag');
    tag.textContent = T.duel ? (!T.duel.own ? 'challenge — time to beat: ' + fmtTime(T.duel.t) : 'challenge · 1. Mix your cube with this scramble. 2. Start, solve, stop. 3. Send the link.') // the title row is hidden on the timer: say here what this scramble is
      : T.daily && T.daily === dayKey() ? "today's scramble — the same for everyone" : '';
    tag.style.display = tag.textContent ? '' : 'none';
    text.textContent = T.scramble || 'Scramble this puzzle by hand.';
    text.className = (T.scramble.length > 150 ? 'long' : '') + (T.puzzle === 'Megaminx' ? ' mega' : '');
    $('scr').classList.toggle('mega', T.puzzle === 'Megaminx' && !!T.scramble);
    const n = T.scramble && T.puzzle !== RELAY ? parseInt(T.puzzle, 10) || 0 : 0; // every cube (2x2 to 6x6) gets a picture of the scrambled state
    const other = !n && T.scramble && window.Puzzles && window.Puzzles.has(T.puzzle);
    cv.style.display = n || other ? '' : 'none';
    if (!n && !other) return;
    const size = cv.clientWidth || 110, dpr = window.devicePixelRatio || 1;
    cv.width = cv.height = size * dpr;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (other) { window.Puzzles.draw(c, size, T.puzzle, T.scramble, T.flip); return; }
    const state = C.solved(n);
    C.applyMoves(state, C.parseAlg(T.scramble, n));
    C.draw3D(c, size, size, state, { yaw: DEFAULT_VIEW.yaw + (T.flip ? Math.PI : 0), pitch: T.flip ? -DEFAULT_VIEW.pitch : DEFAULT_VIEW.pitch,
      scheme: S.scheme, mask: 'full', zoom: 1.05, letters: cb });
  }

  // ----- the stopwatch: idle -> hold -> ready -> (inspection) -> run -----
  let wakeLock = null;
  function keepAwake(on) {
    try {
      if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {});
      else if (!on && wakeLock) { wakeLock.release(); wakeLock = null; }
    } catch (e) { /* not supported */ }
  }
  function timerTick() {
    const now = performance.now();
    if (T.state === 'run') $('clocktime').textContent = T.opt.hide ? tr('Solving…') : fmtTime(now - T.start);
    else if (T.inInsp) {
      const e = (now - T.inspStart) / 1000;
      $('clocktime').textContent = e < 15 ? String(Math.ceil(15 - e)) : e < 17 ? '+2' : 'DNF';
    }
  }
  function paintTimer() {
    const r = record(), st = timerStats(r), last = r.solves[0], idle = T.state === 'idle';
    $('clock').className = T.state + (T.inInsp && T.state !== 'run' ? ' insp' : '') + (idle && T.pb ? ' pb' : '');
    document.body.classList.toggle('solving', !idle);
    const btns = $('clockbtns');
    btns.textContent = '';
    if (!idle) {
      if (!T.inInsp && T.state !== 'run') $('clocktime').textContent = '0.00';
      $('clocksub').textContent = '';
      $('clockhint').textContent = T.state === 'hold' ? 'Keep holding…' : T.state === 'ready' ? 'Release to start'
        : T.state === 'insp' ? 'Inspection · hold, then release to start' : T.state === 'run' && T.steps > 1 ? 'Step ' + (T.splits.length + 1) + ' / ' + T.steps : '';
      timerTick();
      return;
    }
    $('clocktime').textContent = last && T.shown ? solveText(last) : '0.00';
    const sub = $('clocksub'), simple = timerView() === 'simple';
    sub.textContent = '';
    if (simple) { // one short line: best and average, once there are times
      const part = (word, ms) => { if (ms === null) return; if (sub.childNodes.length) sub.append('  ·  '); const w = document.createElement('span'), b = document.createElement('b'); w.className = 'tw'; w.textContent = word; b.className = 'notr'; b.textContent = fmtTime(ms); sub.append(w, ' ', b); };
      if (T.pb) { const w = document.createElement('span'); w.className = 'tw'; w.textContent = '★ New best!'; sub.append(w); }
      if (r.solves.length) { part('Best', st.best); part('Average', st.mean); }
    } else { // only the numbers that exist yet
      const parts = [['best', st.best], ['ao5', st.ao5], ['ao12', st.ao12]].filter((x) => x[1] !== null).map((x) => x[0] + ' ' + fmtTime(x[1]));
      sub.textContent = (T.pb ? '★ New best!   ' : '') + parts.join('  ·  ');
    }
    $('clockhint').textContent = T.opt.type ? 'Type the time, for example 12.34 or 1:05.20. Add +2 or write DNF if needed.'
      : T.inspOn ? (TOUCH ? 'Tap to start the 15 s inspection' : 'Press Space to start the 15 s inspection')
      : (TOUCH ? 'Hold here, release to start' : 'Hold Space (or hold the mouse here), release to start');
    if (T.opt.type) { // times typed by hand (from a real timer or a competition)
      const row = document.createElement('div'), inp = document.createElement('input'), ok = document.createElement('button');
      row.className = 'typed';
      inp.type = 'text'; inp.inputMode = 'decimal'; inp.placeholder = '12.34'; inp.className = 'notr'; inp.autocomplete = 'off';
      ok.className = 'btn go'; ok.textContent = 'Save';
      const save = () => {
        const v = parseTyped(inp.value);
        if (!v) { // say why nothing was saved, with examples; the text stays so it can be corrected
          err.textContent = inp.value.trim() ? tr('This time cannot be read. Write it like 12.34, or 8:55.80 for a time over a minute.') : tr('Type a time first, for example 12.34.');
          err.hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus(); inp.select(); return;
        }
        T.splits = [];
        addSolve(v.ms, v.p);
      };
      ok.onclick = save;
      inp.onkeydown = (e) => { e.stopPropagation(); if (e.code === 'Enter' || e.code === 'NumpadEnter') save(); };
      const err = document.createElement('p');
      err.className = 'typederr'; err.hidden = true; err.setAttribute('role', 'alert'); err.id = 'typederr';
      inp.setAttribute('aria-describedby', 'typederr');
      inp.oninput = () => { if (!err.hidden) { err.hidden = true; inp.removeAttribute('aria-invalid'); } };
      row.append(inp, ok, err);
      btns.appendChild(row);
      if (!TOUCH) setTimeout(() => { if (inp.isConnected) inp.focus(); });
    }
    if (last && T.shown && !simple) { // Simple view: the same buttons are on the newest row of "Your times", right below
      const add = (label, on, fn) => {
        const b = document.createElement('button');
        b.className = 'btn pen' + (on ? ' on' : '');
        b.textContent = label;
        b.onclick = () => { if (fn() === false) return; T.pb = false; saveTimes(); paintTimer(); buildList(); };
        btns.appendChild(b);
      };
      add('+2', last.p === 2, () => { last.p = last.p === 2 ? 0 : 2; });
      add('DNF', last.p === 'dnf', () => { last.p = last.p === 'dnf' ? 0 : 'dnf'; });
      if (last.sc && eff(last) !== Infinity && window.Duel && window.Duel.PUZ.includes(T.puzzle)) add('Challenge a friend with this time', false, () => { sendDuel({ p: T.puzzle, s: last.sc, t: Math.round(eff(last)) }); return false; });
      add('Delete', false, () => { if (!window.confirm(tr('Delete this time?'))) return false; r.solves.shift(); T.shown = false; });
    }
  }
  // A typed time. Returns { ms, p } or null when it cannot be read. Accepted:
  //   12.34 · 12,34 · 12 · 75.3 (seconds)   1:05.20 · 8:55.80 · 8:55 (minutes:seconds)   8.55.80 (two points: minutes.seconds.hundredths)
  //   digits only: 1234 = 12.34, 85580 = 8:55.80 (the last two are hundredths, the two before them seconds)
  //   +2 at the end, or DNF (alone or with the time)
  function parseTyped(text) {
    let t = String(text || '').trim().toLowerCase().replace(/,/g, '.').replace(/\s+/g, ''), p = 0;
    if (/dnf/.test(t)) { p = 'dnf'; t = t.replace(/dnf|[()]/g, ''); }
    if (/\+2?$/.test(t)) { p = p || 2; t = t.replace(/\+2?$/, ''); }
    let ms = null, m;
    const frac = (f) => parseFloat('0.' + (f || '0'));
    if ((m = /^(\d{1,2})[:.](\d{2})\.(\d{1,3})$/.exec(t)) || (m = /^(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?$/.exec(t))) { // minutes and seconds
      if (+m[2] < 60) ms = Math.round(((+m[1]) * 60 + (+m[2]) + frac(m[3])) * 1000);
    } else if ((m = /^(\d{1,4})\.(\d{1,3})$/.exec(t))) ms = Math.round((+m[1] + frac(m[2])) * 1000); // seconds with a point
    else if ((m = /^\d{1,6}$/.exec(t))) { // digits only
      if (t.length <= 2) ms = +t * 1000;
      else if (t.length <= 4) ms = +t * 10;
      else if (+t.slice(-4, -2) < 60) ms = (+t.slice(0, -4) * 60 + +t.slice(-4, -2)) * 1000 + +t.slice(-2) * 10;
    } else if (p === 'dnf' && !t) ms = 0;
    if (ms === null || ms > 36e5 || (ms <= 0 && p !== 'dnf')) return null;
    return { ms, p };
  }
  function timerPress() {
    if (performance.now() < T.block || T.opt.type) return; // times typed by hand: the clock does not run
    if (T.state === 'run') { // with step times switched on, every tap but the last marks the end of a step
      if (T.steps > 1 && T.splits.length < T.steps - 1) { T.splits.push(Math.round(performance.now() - T.start)); T.block = performance.now() + 250; return paintTimer(); }
      return timerFinish();
    }
    if (T.state === 'idle' && T.inspOn) { T.armInsp = true; return; } // inspection starts on release
    if (T.state !== 'idle' && T.state !== 'insp') return;
    T.prev = T.state;
    T.state = 'hold';
    clearTimeout(T.holdTimer);
    T.holdTimer = setTimeout(() => { if (T.state === 'hold') { T.state = 'ready'; paintTimer(); } }, 300);
    paintTimer();
  }
  function timerRelease() {
    if (T.armInsp) {
      T.armInsp = false;
      T.state = 'insp'; T.inInsp = true; T.inspStart = performance.now(); T.pb = false;
      keepAwake(true);
      clearInterval(T.tick); T.tick = setInterval(timerTick, 31);
      return paintTimer();
    }
    if (T.state === 'hold') { clearTimeout(T.holdTimer); T.state = T.prev; return paintTimer(); } // let go too early
    if (T.state !== 'ready') return;
    const waited = T.inInsp ? (performance.now() - T.inspStart) / 1000 : 0;
    T.pen = waited >= 17 ? 'dnf' : waited >= 15 ? 2 : 0; // inspection ran over
    T.inInsp = false;
    T.state = 'run';
    T.splits = [];
    T.start = performance.now();
    T.pb = false;
    keepAwake(true);
    clearInterval(T.tick); T.tick = setInterval(timerTick, 31);
    paintTimer();
  }
  function timerFinish() {
    const ms = Math.round(performance.now() - T.start);
    stopTimer();
    T.block = performance.now() + 400; // ignore the bounce of the tap that stopped the clock
    addSolve(ms, T.pen || 0);
  }
  function addSolve(ms, pen) { // a finished solve: timed, or typed by hand
    const r = record(), before = timerStats(r).best;
    const solve = { ms, p: pen, d: Date.now() };
    if (T.scramble) solve.sc = T.scramble; // shown in the solve's own view, used by the analysis
    if (T.steps > 1 && T.splits && T.splits.length === T.steps - 1) solve.s = T.splits.slice();
    r.solves.unshift(solve);
    r.solves.length = Math.min(r.solves.length, 20000);
    T.shown = true;
    T.pb = eff(solve) !== Infinity && before !== null && eff(solve) < before;
    if (T.daily === dayKey() && eff(solve) !== Infinity && !(daily[T.daily] < eff(solve))) { daily[T.daily] = eff(solve); store('tt-daily', { [T.daily]: daily[T.daily] }); }
    saveTimes();
    const duel = T.duel;
    active();
    newScramble(); // ends the challenge: one try
    if (duel && duel.own && eff(solve) === Infinity) { T.duel = duel; T.scramble = duel.s; showScramble(); toast('DNF does not count. Solve the same scramble again.'); } // your own challenge: try again
    else if (duel) duelDone(duel, solve);
    paintTimer();
    buildList();
  }
  // leaving the Timer while the clock runs would lose the solve: ask first (true = fine to leave)
  function leaveTimerOk() {
    if (!T.on || T.state !== 'run') return true;
    if (window.confirm(tr('Your solve is still running. Leave anyway? This time will not be saved.'))) return true;
    return false;
  }
  // back to idle without recording anything
  function stopTimer() {
    clearInterval(T.tick);
    clearTimeout(T.holdTimer);
    T.state = 'idle'; T.inInsp = false; T.armInsp = false;
    keepAwake(false);
    document.body.classList.remove('solving');
  }
  function startTimerTab() {
    setPlaying(false);
    S.anim = null;
    T.shown = false; T.pb = false; T.listN = 10;
    $('title').textContent = 'Timer';
    $('group').textContent = T.puzzle;
    document.body.classList.toggle('tsimple', timerView() === 'simple');
    newScramble();
    paintTimer();
    buildList();
  }
  // Simple view: scramble, time and the list of times. Advanced: every statistic and option as well.
  // First visit: Simple, unless times are already saved. The first choice is kept, so it does not change once the first times are in.
  function timerView() {
    if (T.view) return T.view;
    T.view = raw('tt-tview');
    if (T.view !== 'simple' && T.view !== 'adv') {
      T.view = Object.values(T.data).some((x) => x && ((Array.isArray(x.solves) && x.solves.length) || (Array.isArray(x.last) && x.last.length))) ? 'adv' : 'simple';
      keep('tt-tview', T.view);
    }
    return T.view;
  }
  function setTimerView(v, byKey) {
    if (v !== timerView()) {
      T.view = v;
      keep('tt-tview', v);
      document.body.classList.toggle('tsimple', v === 'simple');
      paintTimer();
      buildList();
    }
    if (byKey) { const b = $('tbar').querySelector('[aria-pressed=true]'); if (b) b.focus(); }
  }
  // The timer's own part of the main area: the switch and the puzzle, the settings that are on (Simple), the start hint and "Your times"
  function buildTimerMain() {
    const r = record(), st = timerStats(r), simple = timerView() === 'simple';
    const mk = (tag, cls, text, to) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; if (to) to.appendChild(x); return x; };
    const bar = $('tbar');
    bar.textContent = '';
    mk('h2', 'srhide', 'Timer', bar);
    const seg = mk('div', 'tseg', '', bar);
    seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Timer view');
    for (const [v, label, title] of [['simple', 'Simple', 'The big time and your list of times'], ['adv', 'Advanced', 'Every statistic and option']]) {
      const b = mk('button', '', label, seg);
      b.type = 'button'; b.title = title; b.setAttribute('aria-pressed', String(T.view === v));
      b.onclick = (e) => { const byKey = e.detail === 0; if (!byKey) b.blur(); setTimerView(v, byKey); };
    }
    const l = mk('label', 'tpuz', '', bar), sel = document.createElement('select');
    for (const p of PUZZLES) sel.add(new Option(p, p, false, p === T.puzzle));
    sel.onchange = () => { T.puzzle = sel.value; sel.blur(); stopTimer(); saveTimes(); startTimerTab(); };
    mk('span', 'tpuzw', 'Puzzle', l);
    l.appendChild(sel);

    const note = $('tnote');
    note.textContent = ''; note.className = '';
    if (simple) { // settings chosen in Advanced keep working here: say so, with a way to turn each one off
      const on = [];
      if (T.inspOn) on.push(['15 s inspection', () => { T.inspOn = false; }]);
      if (T.steps > 1) on.push(['Step times', () => { T.steps = 1; }]);
      if (T.opt.hide) on.push(['Time hidden while solving', () => { T.opt.hide = false; }]);
      if (T.opt.type) on.push(['Typing times by hand', () => { T.opt.type = false; }]);
      if (T.opt.len[T.puzzle]) on.push(['Scramble length', () => { delete T.opt.len[T.puzzle]; newScramble(); }]);
      if (on.length) {
        note.className = 'tnote';
        mk('span', '', 'Also on:', note);
        for (const [label, off] of on) {
          const c = mk('button', 'tchip', label, note), x = mk('i', '', '✕', c);
          x.setAttribute('aria-hidden', 'true');
          c.type = 'button'; c.title = 'Turn off';
          c.onclick = () => { off(); saveTimes(); paintTimer(); buildList(); };
        }
        mk('button', 'link', 'Open Advanced', note).onclick = () => setTimerView('adv');
      }
    }
    $('thint').textContent = ''; // the start hint is put back by addHint until it is closed

    const box = $('ttimes');
    box.textContent = '';
    const head = mk('div', 'thead', '', box), h2 = mk('h2', '', '', head), n = r.solves.length;
    h2.id = 'ttimeshead';
    const inner = mk('div', '', '', box);
    inner.id = 'ttimesbox';
    if (simple) { h2.append('Your times'); if (n) { h2.append(' '); mk('small', 'notr', String(n), h2); } }
    else { // Advanced: the list folds away with one tap; open at first on a computer, closed on a phone
      const open = T.timesOpen !== undefined ? T.timesOpen : !isPhone(), fb = mk('button', 'tfold', '', h2);
      fb.type = 'button'; fb.setAttribute('aria-expanded', String(open)); fb.setAttribute('aria-controls', 'ttimesbox');
      mk('span', '', 'Your times', fb);
      if (n) mk('small', 'notr', String(n), fb);
      inner.hidden = !open;
      fb.onclick = () => { T.timesOpen = inner.hidden; inner.hidden = !T.timesOpen; fb.setAttribute('aria-expanded', String(T.timesOpen)); };
    }
    if (!n) { mk('p', 'tempty', 'No times yet. Your times will show up here after your first solve.', inner); return; }
    if (simple) { // the last times as bars: newest on the right, the best one yellow
      const lastT = r.solves.slice(0, 12).filter((x) => isFinite(eff(x)) && eff(x) > 0).reverse();
      if (lastT.length > 1) {
        const max = Math.max(...lastT.map(eff)), bars = mk('div', 'tbars notr', '', inner);
        bars.setAttribute('aria-hidden', 'true');
        for (const x of lastT) { const c = mk('span', eff(x) === st.best ? 'best' : '', '', bars); mk('small', '', fmtTime(eff(x)), c); mk('i', '', '', c).style.height = Math.max(6, Math.round(100 * eff(x) / max)) + '%'; }
        mk('p', 'tbarnote', 'Newest on the right. Shorter is faster. Your best is yellow.', inner);
      }
    }
    // Select mode: tick several times, then delete them with one question
    if (T.sel && T.sel.r !== r) T.sel = null;
    if (n > 1) {
      const sb = mk('button', 'btn tselbtn', T.sel ? 'Cancel' : 'Select', head);
      sb.type = 'button'; sb.setAttribute('aria-pressed', String(!!T.sel));
      sb.onclick = () => { T.sel = T.sel ? null : { r, set: new Set() }; if (T.sel) { T.timesOpen = true; } buildList(); const f = $('ttimes').querySelector(T.sel ? '.tselbar input, .trow input' : '.tselbtn'); if (f) f.focus(); };
    }
    const pk = T.sel;
    if (pk) {
      const bar = mk('div', 'tselbar', '', inner), k = pk.set.size;
      mk('p', '', 'Tick the times you want to delete.', bar);
      const all = mk('label', 'tselall', '', bar), cb = mk('input', '', '', all);
      cb.type = 'checkbox';
      const shownList = r.solves.slice(0, Math.min(n, T.listN || 10));
      cb.checked = shownList.every((x) => pk.set.has(x));
      all.append(' ', tr('Tick all times in the list'));
      cb.onchange = () => { for (const x of shownList) { if (cb.checked) pk.set.add(x); else pk.set.delete(x); } buildList(); const f = $('ttimes').querySelector('.tselall input'); if (f) f.focus(); };
      const del = mk('button', 'btn tseldel', fillIn('Delete selected ({1})', k), bar);
      del.type = 'button'; del.disabled = !k;
      del.onclick = () => {
        if (!pk.set.size) return;
        if (!window.confirm(pk.set.size === 1 ? tr('Delete 1 time? This cannot be undone.') : fillIn('Delete {1} times? This cannot be undone.', pk.set.size))) return;
        if (pk.set.has(r.solves[0])) T.shown = false;
        r.solves = r.solves.filter((x) => !pk.set.has(x));
        T.data[T.puzzle].solves = r.solves;
        T.sel = null;
        toast(tr('Times deleted'));
        after(null);
      };
    }
    const ol = mk('ol', 'tlist2', '', inner);
    const pbs = pbSet(r), goal = T.opt.target[T.puzzle] || 0, shown = Math.min(n, T.listN || 10);
    let refocus = null;
    const after = (key) => { T.pb = false; saveTimes(); paintTimer(); buildList(); if (key) { const f = $('ttimes').querySelector('[data-f="' + key + '"]'); if (f) f.focus(); } };
    r.solves.slice(0, shown).forEach((s, i) => {
      const li = mk('li', 'trow' + (i === 0 && T.shown ? ' new' : '') + (pk && pk.set.has(s) ? ' picked' : ''), '', ol);
      if (pk) { // a tick box in front of each time; the time itself also ticks it
        const cb = mk('input', 'tpick', '', li);
        cb.type = 'checkbox'; cb.checked = pk.set.has(s); cb.dataset.f = i + 'c';
        cb.setAttribute('aria-label', fillIn('Select time {1}', '#' + (n - i)));
        cb.onchange = () => { if (cb.checked) pk.set.add(s); else pk.set.delete(s); buildList(); const f = $('ttimes').querySelector('[data-f="' + i + 'c"]'); if (f) f.focus(); };
      }
      mk('span', 'tnum notr', '#' + (n - i), li);
      const tb = mk('button', 'ttime notr', solveText(s), li);
      tb.type = 'button'; tb.title = pk ? 'Select this time' : 'Open this solve'; tb.dataset.f = i + 't';
      tb.onclick = () => { if (!pk) { solveView(r, s); return; } if (pk.set.has(s)) pk.set.delete(s); else pk.set.add(s); buildList(); const f = $('ttimes').querySelector('[data-f="' + i + 't"]'); if (f) f.focus(); };
      const marks = (eff(s) === st.best ? '★' : !simple && pbs.has(s) ? 'PB' : '') + (!simple && goal && eff(s) <= goal ? ' 🎯' : '') + (s.c ? ' ✎' : '');
      if (marks.trim()) mk('span', 'tmarks notr', marks.trim(), li);
      if (i === 0) mk('small', 'tlatest', 'latest', li);
      if (!simple && s.s) mk('span', 'tsplit notr', s.s.map((v, j) => fmtTime(v - (j ? s.s[j - 1] : 0))).concat(fmtTime(s.ms - s.s[s.s.length - 1])).join(' · '), li);
      if (pk) return; // select mode: no buttons on each row
      const act = mk('div', 'tact', '', li);
      const btn = (label, short, on, title, key, fn) => {
        const b = mk('button', key === 'x' ? 'tdel' : '', '', act);
        b.type = 'button'; b.title = title; b.dataset.f = i + key;
        mk('span', '', label, b);
        if (short) mk('small', 'notr', short, b);
        if (on !== null) b.setAttribute('aria-pressed', String(on));
        b.onclick = (e) => { if (fn() === false) return; after(e.detail === 0 ? refocus || i + key : null); };
      };
      btn('+2 seconds', '', s.p === 2, 'Add or remove a 2 second penalty', 'p', () => { s.p = s.p === 2 ? 0 : 2; });
      btn('Did not finish', 'DNF', s.p === 'dnf', 'Mark as did not finish', 'd', () => { s.p = s.p === 'dnf' ? 0 : 'dnf'; });
      if (i === 0 && timerView() === 'simple' && s.sc && eff(s) !== Infinity && window.Duel && window.Duel.PUZ.includes(T.puzzle)) btn('Challenge a friend', '', null, 'Challenge a friend with this time', 'c', () => { sendDuel({ p: T.puzzle, s: s.sc, t: Math.round(eff(s)) }); return false; });
      btn('Delete', '', null, 'Delete this time', 'x', () => {
        if (!window.confirm(tr('Delete this time?'))) return false;
        r.solves.splice(i, 1); if (i === 0) T.shown = false;
        refocus = (i < r.solves.length ? i : i - 1) + 't';
      });
    });
    if (shown < n) {
      const more = mk('button', 'btn tmore', 'Show more times', inner);
      more.type = 'button';
      more.onclick = () => { T.listN = shown + 50; buildList(); };
    }
    if (!simple) mk('small', 'ttip', tapWord('Tap a time to see its scramble, add a comment or copy it. ★ best · PB a new best at the time'), inner);
  }
  // ----- timer statistics: progress chart, sessions, distribution -----
  const cssVar = (n, d) => (getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d);
  // Solves (newest first) for the range chosen above the chart, returned oldest first.
  function rangeSolves(r) {
    const all = r.solves.slice().reverse(), k = T.range || '50';
    if (k === 'session') return all.filter((s) => inSession(s, r));
    return k === 'all' ? all : all.slice(-(+k || 50));
  }
  // Imported times keep their own dates but belong to the session the import started (s.im = the moment of the import).
  const inSession = (s, r) => (s.im ? s.im >= (r.from || 0) : s.d >= (r.from || 0));
  // Past sessions: the boundaries in r.ss are the moments "Start a new session" was pressed.
  function sessionsOf(r) {
    const bounds = (r.ss || []).slice().sort((a, b) => a - b), groups = [[]];
    r.solves.slice().reverse().forEach((s) => {
      let k = 0;
      const when = s.im || s.d;
      while (k < bounds.length && when >= bounds[k]) k++;
      while (groups.length <= k) groups.push([]);
      groups[k].push(s);
    });
    const out = groups.map((g, k) => ({ g, cur: k === bounds.length && bounds.length > 0 })).filter((x) => x.g.length);
    return out.reverse().slice(0, 20).map((x) => {
      const ok = x.g.map(eff).filter((t) => t !== Infinity), first = x.g[0].d;
      return { n: x.g.length, cur: x.cur, date: first, best: ok.length ? Math.min(...ok) : null, mean: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null };
    });
  }
  function drawTimeChart(cv, list) { // list: solves, oldest first
    const w = 320, h = 172, dpr = window.devicePixelRatio || 1;
    cv.width = w * dpr; cv.height = h * dpr;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cDim = cssVar('--dim', '#a3abc9'), cA = cssVar('--accent', '#9c91ff'), cB = cssVar('--accent2', '#35d0a5'), cLine = cssVar('--line', '#2e3552'), cTxt = cssVar('--text', '#e9ecf8'), cGold = cssVar('--gold', '#ffc83d');
    const n = list.length, single = list.map((s) => eff(s));
    const ao = (k) => list.map((_, i) => (i + 1 >= k ? avgOf(list.slice(i + 1 - k, i + 1)) : Infinity));
    const a5 = ao(5), a12 = ao(12), fin = (arr) => arr.filter((t) => t !== Infinity);
    const vals = fin(single).concat(fin(a5), fin(a12)), goal = T.opt.target[T.puzzle] || 0;
    if (!vals.length) return;
    if (goal) vals.push(goal); // the target line always shows
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo) * 0.06 || 500;
    lo -= pad; hi += pad;
    const L = 42, R = 8, T0 = 26, B = h - 10, x = (i) => (n > 1 ? L + i * (w - L - R) / (n - 1) : (L + w - R) / 2), y = (t) => T0 + (hi - t) / (hi - lo) * (B - T0);
    c.font = '11px sans-serif'; c.textBaseline = 'middle';
    c.strokeStyle = cLine; c.lineWidth = 1; c.setLineDash([]);
    for (const yy of [T0, B]) { c.beginPath(); c.moveTo(L, yy); c.lineTo(w - R, yy); c.stroke(); }
    c.fillStyle = cDim; c.textAlign = 'right';
    c.fillText(fmtTime(Math.round(hi)), L - 4, T0 + 1);
    c.fillText(fmtTime(Math.round(lo)), L - 4, B - 1);
    const line = (arr, color, width, dash, dots) => {
      c.strokeStyle = color; c.fillStyle = color; c.lineWidth = width; c.setLineDash(dash); c.lineJoin = 'round'; c.lineCap = dash[0] < 3 ? 'round' : 'butt';
      let pen = false;
      c.beginPath();
      arr.forEach((t, i) => {
        if (t === Infinity) { if (!dots) pen = false; return; }
        if (pen) c.lineTo(x(i), y(t)); else c.moveTo(x(i), y(t));
        pen = true;
      });
      c.stroke();
      if (dots) { c.setLineDash([]); arr.forEach((t, i) => { if (t !== Infinity) { c.beginPath(); c.arc(x(i), y(t), n > 60 ? 1.5 : 2.2, 0, 7); c.fill(); } }); }
    };
    if (goal) { // target time: a thin red dashed line across the chart
      c.strokeStyle = cssVar('--bad', '#ff6b6b'); c.lineWidth = 1.2; c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(L, y(goal)); c.lineTo(w - R, y(goal)); c.stroke(); c.setLineDash([]);
    }
    line(single, cDim, 1.25, [], true);
    line(a12, cB, 2.6, [2, 4], false);
    line(a5, cA, 2.2, [8, 4], false);
    c.setLineDash([]);
    // marker on the best single time
    const ok = fin(single);
    let bestI = -1;
    if (ok.length) { const b = Math.min(...ok); bestI = single.indexOf(b); }
    if (bestI >= 0) {
      const bx = x(bestI), by = y(single[bestI]);
      c.beginPath(); c.moveTo(bx, by - 7); c.lineTo(bx + 6, by); c.lineTo(bx, by + 7); c.lineTo(bx - 6, by); c.closePath();
      c.fillStyle = cGold; c.fill(); c.strokeStyle = cTxt; c.lineWidth = 1.5; c.stroke();
      const lab = fmtTime(single[bestI]), tw = c.measureText(lab).width;
      c.fillStyle = cTxt; c.textAlign = 'left';
      c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = cssVar('--panel2', '#20253b'); c.strokeText(lab, bx > w / 2 ? bx - 10 - tw : bx + 10, by);
      c.fillText(lab, bx > w / 2 ? bx - 10 - tw : bx + 10, by); // beside the marker, towards the middle of the chart
    }
    // legend
    let lx = 6;
    const legend = (text, draw) => {
      draw(lx); lx += 24;
      const t = tr(text); c.fillStyle = cTxt; c.textAlign = 'left'; c.fillText(t, lx, 10);
      lx += c.measureText(t).width + 12;
    };
    const sample = (color, width, dash, dot) => (px) => {
      c.strokeStyle = color; c.fillStyle = color; c.lineWidth = width; c.setLineDash(dash); c.lineCap = dash[0] < 3 ? 'round' : 'butt';
      c.beginPath(); c.moveTo(px, 10); c.lineTo(px + 18, 10); c.stroke(); c.setLineDash([]);
      if (dot) { c.beginPath(); c.arc(px + 9, 10, 2.5, 0, 7); c.fill(); }
    };
    legend(tr('Single'), sample(cDim, 1.25, [], true));
    legend('Ao5', sample(cA, 2.2, [8, 4], false));
    legend('Ao12', sample(cB, 2.6, [2, 4], false));
    legend(tr('Best'), (px) => {
      c.beginPath(); c.moveTo(px + 9, 3); c.lineTo(px + 15, 10); c.lineTo(px + 9, 17); c.lineTo(px + 3, 10); c.closePath();
      c.fillStyle = cGold; c.fill(); c.strokeStyle = cTxt; c.lineWidth = 1.2; c.stroke();
    });
  }
  // Time bands: bar width is chosen so there are at most 12 bars. Returns the bar width in seconds (null when nothing to draw).
  function drawDistChart(cv, list) {
    const times = list.map(eff).filter((t) => t !== Infinity);
    if (!times.length) return null;
    const lo = Math.min(...times), hi = Math.max(...times);
    const step = [500, 1000, 2000, 5000, 10000, 15000, 30000, 60000, 120000, 300000].find((s) => Math.floor(hi / s) - Math.floor(lo / s) + 1 <= 12) || 600000;
    const first = Math.floor(lo / step), nb = Math.floor(hi / step) - first + 1, bins = new Array(nb).fill(0);
    times.forEach((t) => { bins[Math.floor(t / step) - first]++; });
    const w = 320, h = 118, dpr = window.devicePixelRatio || 1;
    cv.width = w * dpr; cv.height = h * dpr;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cDim = cssVar('--dim', '#a3abc9'), cB = cssVar('--accent2', '#35d0a5'), cLine = cssVar('--line', '#2e3552'), cTxt = cssVar('--text', '#e9ecf8');
    const mx = Math.max(...bins), L = 8, R = 8, top = 18, bot = h - 20, bw = (w - L - R) / nb;
    c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lab = (ms) => { const s = ms / 1000; return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s); };
    bins.forEach((k, i) => {
      const bx = L + i * bw, bh = k / mx * (bot - top);
      if (k) {
        c.fillStyle = cB; c.fillRect(bx + 2, bot - bh, bw - 4, bh);
        c.strokeStyle = cTxt; c.lineWidth = 1; c.strokeRect(bx + 2.5, bot - bh + .5, bw - 5, bh - 1);
        c.fillStyle = cTxt; c.fillText(String(k), bx + bw / 2, bot - bh - 8);
      }
      if (nb <= 8 || i % 2 === 0) { c.fillStyle = cDim; c.fillText(lab((first + i) * step), bx + bw / 2, bot + 11); }
    });
    c.strokeStyle = cLine; c.lineWidth = 1;
    c.beginPath(); c.moveTo(L, bot + .5); c.lineTo(w - R, bot + .5); c.stroke();
    return step / 1000;
  }
  // ----- timer extras: more statistics, one solve in full, importing times -----
  // Average of a list of times: the best and worst 5 % are left out (one each up to 12 times); more DNFs than that make it a DNF.
  function trimAvg(v) {
    const n = v.length, cut = n <= 12 ? 1 : Math.ceil(n * 0.05), sorted = v.slice().sort((a, b) => a - b);
    if (n < 3) return null;
    if (sorted.filter((t) => t === Infinity).length > cut) return Infinity;
    const mid = sorted.slice(cut, n - cut);
    return mid.reduce((a, b) => a + b, 0) / mid.length;
  }
  const meanOf3 = (v) => (v.includes(Infinity) ? Infinity : v.reduce((a, b) => a + b, 0) / v.length);
  let statCache = { key: '', rows: null };
  function moreStats(list) { // list: solves, oldest first. Rows: [label, current, best]
    const v = list.map(eff), key = v.join(',');
    if (statCache.key === key) return statCache.rows;
    const rows = [], n = v.length, fin = v.filter((t) => t !== Infinity);
    const run = (k, fn) => {
      if (n < k) return [null, null];
      let best = null;
      if (k <= 100 || n <= 3000) for (let i = 0; i + k <= n; i++) { const a = fn(v.slice(i, i + k)); if (a !== Infinity && (best === null || a < best)) best = a; }
      else for (let i = 0; i + k <= n; i += 10) { const a = fn(v.slice(i, i + k)); if (a !== Infinity && (best === null || a < best)) best = a; } // very long lists: every tenth window, so the page stays quick
      return [fn(v.slice(n - k)), best];
    };
    rows.push(['Single', n ? v[n - 1] : null, fin.length ? Math.min(...fin) : null]);
    rows.push(['Mean of 3', ...run(3, meanOf3)]);
    for (const k of [5, 12, 50, 100, 1000]) rows.push(['Ao' + k, ...run(k, trimAvg)]);
    const mean = fin.length ? fin.reduce((a, b) => a + b, 0) / fin.length : null;
    const sd = fin.length > 1 ? Math.sqrt(fin.reduce((a, t) => a + (t - mean) * (t - mean), 0) / (fin.length - 1)) : null;
    statCache = { key, rows: { rows, mean, sd, count: n, dnf: n - fin.length } };
    return statCache.rows;
  }
  function pbSet(r) { // the solves that were a new best single when they were done
    const out = new Set();
    let best = r.old !== null && r.old !== undefined ? r.old : Infinity;
    r.solves.slice().reverse().forEach((s) => { const t = eff(s); if (t < best) { best = t; out.add(s); } });
    return out;
  }
  const copyText = (text, done) => {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast(done), () => window.prompt(tr('Copy this text'), text));
    else window.prompt(tr('Copy this text'), text);
  };
  function solveView(r, s) { // one solve in full: time, date, scramble, step times, comment
    const i = r.solves.indexOf(s);
    if (i < 0) return;
    const box = videoModal(tr('Solve') + ' #' + (r.solves.length - i)), body = document.createElement('div');
    body.className = 'vlist solveview';
    const el = (tag, cls, text, to) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; (to || body).appendChild(x); return x; };
    const big = el('div', 'svtime notr', solveText(s));
    const after = () => { T.pb = false; saveTimes(); paintTimer(); buildList(); big.textContent = solveText(s); };
    if (s.d) { const d = new Date(s.d); el('small', 'notr', d.toLocaleString(document.documentElement.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' })); }
    if (s.s) el('p', 'notr', s.s.map((v, j) => fmtTime(v - (j ? s.s[j - 1] : 0))).concat(fmtTime(s.ms - s.s[s.s.length - 1])).join(' · '));
    const pen = el('div', 'seg');
    for (const [label, val] of [['OK', 0], ['+2', 2], ['DNF', 'dnf']]) {
      const b = el('button', 'btn' + (s.p === val ? ' on' : ''), label, pen);
      b.onclick = () => { s.p = val; [...pen.children].forEach((x) => x.classList.toggle('on', x === b)); after(); };
    }
    el('h3', '', 'Scramble');
    el('div', 'svscr notr', s.sc || '—');
    el('h3', '', 'Comment');
    const note = el('textarea', 'svnote');
    note.rows = 2; note.value = s.c || ''; note.placeholder = tr('For example: easy cross, lost a pair');
    note.oninput = () => { if (note.value.trim()) s.c = note.value.slice(0, 300); else delete s.c; saveTimes(); };
    note.onkeydown = (e) => e.stopPropagation();
    note.onchange = () => buildList(); // the ✎ mark in the list
    const act = el('div', 'seg');
    act.style.marginTop = '10px';
    el('button', 'btn', 'Copy', act).onclick = () => copyText(solveText(s) + (s.sc ? '   ' + s.sc.replace(/\n/g, ' ') : '') + (s.c ? '   // ' + s.c : ''), 'Copied');
    if (T.puzzle === '3x3' && s.sc) el('button', 'btn', 'Analyse', act).onclick = () => { closeVideo(); analyseSolve(s.sc, '', eff(s) === Infinity ? '' : (eff(s) / 1000).toFixed(2), null); };
    el('button', 'btn', 'Delete', act).onclick = () => {
      if (!window.confirm(tr('Delete this time?'))) return;
      r.solves.splice(r.solves.indexOf(s), 1);
      if (i === 0) T.shown = false;
      closeVideo(); after();
    };
    box.appendChild(body);
  }
  // A CSV file in this app's own download format, or a csTimer export (JSON). The times go into a new session; nothing is replaced.
  function csvRows(text) {
    const rows = [];
    let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((x) => x.some((c) => c.trim()));
  }
  function readTimes(text) { // returns { sessions: [{ name, solves }] } or null
    const t = text.replace(/^﻿/, '').trim();
    if (t[0] === '{') { // csTimer: {"session1": [[[penalty, ms], scramble, comment, seconds], ...], "properties": {...}}
      let o;
      try { o = JSON.parse(t); } catch (e) { return null; }
      let names = {};
      try { const sd = o.properties && o.properties.sessionData; names = typeof sd === 'string' ? JSON.parse(sd) : sd || {}; } catch (e) { names = {}; }
      const sessions = Object.keys(o).filter((k) => /^session\d+$/.test(k) && Array.isArray(o[k])).map((k) => {
        const num = k.slice(7), nm = names[num] && names[num].name !== undefined ? String(names[num].name) : num;
        const solves = o[k].filter((x) => Array.isArray(x) && Array.isArray(x[0]) && typeof x[0][1] === 'number').map((x) => {
          const pen = x[0][0], ms = x[0][1], sv = { ms: Math.round(ms), p: pen === -1 ? 'dnf' : pen === 2000 ? 2 : 0, d: typeof x[3] === 'number' ? x[3] * 1000 : 0 };
          if (pen > 0 && pen !== 2000) sv.ms += pen; // other penalties are added to the time
          if (x[0].length > 2) { const ends = x[0].slice(1).reverse(); sv.s = ends.slice(0, -1); } // phase end times, last phase first
          if (typeof x[1] === 'string' && x[1].trim()) sv.sc = x[1].trim();
          if (typeof x[2] === 'string' && x[2].trim()) sv.c = x[2].trim().slice(0, 300);
          return sv;
        });
        return { name: nm, solves };
      }).filter((x) => x.solves.length);
      return sessions.length ? { sessions } : null;
    }
    const rows = csvRows(t);
    if (!rows.length) return null;
    const head = rows[0].map((h) => h.trim().toLowerCase()), col = (n) => head.indexOf(n);
    if (col('seconds') < 0 || col('date') < 0) return null; // this app's own format: solve,date,seconds,penalty,result,steps,scramble,comment
    const solves = rows.slice(1).map((c) => {
      const ms = Math.round(parseFloat(c[col('seconds')]) * 1000), d = Date.parse(c[col('date')]), pen = (c[col('penalty')] || '').trim().toUpperCase();
      if (!(ms >= 0) || isNaN(d)) return null;
      const sv = { ms, p: pen === 'DNF' ? 'dnf' : pen === '+2' ? 2 : 0, d };
      const st = col('steps') >= 0 ? (c[col('steps')] || '').trim().split(/\s+/).filter(Boolean).map(Number) : [];
      if (st.length > 1 && st.every((x) => x >= 0)) { let sum = 0; sv.s = st.slice(0, -1).map((x) => Math.round((sum += x) * 1000)); }
      if (col('scramble') >= 0 && (c[col('scramble')] || '').trim()) sv.sc = c[col('scramble')].trim();
      if (col('comment') >= 0 && (c[col('comment')] || '').trim()) sv.c = c[col('comment')].trim().slice(0, 300);
      return sv;
    }).filter(Boolean);
    return solves.length ? { sessions: [{ name: '', solves }] } : null;
  }
  function addImported(solves) { // into a new session of the current puzzle; times already saved (same date and time) are skipped
    const key = (x) => x.d + '|' + Math.round(x.ms / 10); // to the hundredth, as files often round
    const r = record(), have = new Set(r.solves.map(key)), stamp = Date.now();
    const add = solves.filter((x) => !have.has(key(x)));
    if (!add.length) return 0;
    if (r.solves.length + add.length > 20000) return -1;
    const before = JSON.stringify(T.data);
    add.forEach((x) => { x.im = stamp; });
    r.solves = r.solves.concat(add).sort((a, b) => (b.d || 0) - (a.d || 0)); // newest first, as always
    r.from = stamp; r.ss.push(stamp);
    try { localStorage.setItem('tt-times', JSON.stringify(T.data)); } catch (e) { T.data = JSON.parse(before); return -2; } // the device is full: nothing changes
    statCache.key = '';
    return add.length;
  }
  function buildTimerPanel(box) {
    buildTimerMain(); // the switch, the puzzle and the list of times are in the main area, in both views
    if (timerView() === 'simple') return; // Simple view: no side panel
    const r = record(), st = timerStats(r);
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const l2 = document.createElement('label'), insp = document.createElement('input');
    insp.type = 'checkbox';
    insp.checked = T.inspOn;
    insp.onchange = () => { T.inspOn = insp.checked; saveTimes(); paintTimer(); };
    l2.append(insp, '15 s inspection before each solve');
    const l3 = document.createElement('label'), sel3 = document.createElement('select');
    for (const [v, text] of [[1, 'Off'], [2, '2 steps'], [3, '3 steps'], [4, '4 steps (cross, F2L, OLL, PLL)']]) { const o = document.createElement('option'); o.value = v; o.textContent = text; sel3.appendChild(o); }
    sel3.value = T.steps || 1;
    sel3.onchange = () => { T.steps = +sel3.value; saveTimes(); buildList(); };
    l3.append('Step times', sel3);
    const stepNote = document.createElement('small');
    stepNote.textContent = T.steps > 1 ? tapWord('While the clock runs, tap (or press Space) at the end of each step. The last tap stops the clock.') : '';
    const tiles = document.createElement('div');
    tiles.className = 'tiles';
    const stat = (label, ms, cls, text) => { // a box only once it has a value
      if (ms === null && !text) return;
      const d = document.createElement('div'), b = document.createElement('b');
      d.className = 'stat ' + (cls || '');
      b.textContent = text || fmtTime(ms);
      b.className = 'notr';
      d.append(label, b);
      tiles.appendChild(d);
    };
    if (st.count) {
      stat('★ Best', st.best, 'best');
      stat('Best ao5', st.bestAo5);
      stat('Ao5 now', st.ao5);
      stat('Ao12 now', st.ao12);
      stat('Mean', st.mean);
      stat('Solves', null, '', String(st.count));
      wrap.append(l2, l3, stepNote, tiles);
    } else {
      const none = document.createElement('small');
      none.className = 'tline';
      none.textContent = 'Statistics show up after your first solves.';
      wrap.append(l2, l3, stepNote, none);
    }
    if (T.puzzle === '3x3') { // type in the turns of a solve and see each CFOP step
      const ab = document.createElement('button'), last = r.solves[0];
      ab.className = 'btn'; ab.textContent = 'Analyse a solve';
      ab.title = 'Type the turns of a solve and see how long each step took';
      ab.onclick = () => analyseSolve(last && last.sc ? last.sc : '', '', last && eff(last) !== Infinity ? (eff(last) / 1000).toFixed(2) : '', null);
      wrap.appendChild(ab);
    }
    const clockCourse = T.puzzle === 'Clock' && COURSES.find((c) => famOf(c) === 'Clock');
    if (clockCourse) { // the Clock has a course on the Learn page
      const cb = document.createElement('button');
      cb.className = 'btn'; cb.textContent = 'Learn to solve the Clock';
      cb.onclick = () => selectSet(clockCourse);
      wrap.appendChild(cb);
    }
    const fold = (key, label, fill) => { // a section that opens on a tap, so the timer stays simple
      const b = document.createElement('button'), inner = document.createElement('div'), open = openFold.has(key);
      b.className = 'fold'; b.textContent = label; b.setAttribute('aria-expanded', open ? 'true' : 'false');
      inner.hidden = !open;
      if (open) fill(inner);
      b.onclick = () => { const now = inner.hidden; inner.hidden = !now; b.setAttribute('aria-expanded', now ? 'true' : 'false'); if (now) { openFold.add(key); if (!inner.childNodes.length) fill(inner); } else openFold.delete(key); };
      wrap.append(b, inner);
    };
    if (r.solves.length) fold('timer|stats', 'More statistics', (inner) => {
      const pickS = document.createElement('select');
      for (const [v, text] of [['all', 'All solves'], ['session', 'This session']]) pickS.add(new Option(text, v, false, v === (T.statsOf || 'all')));
      pickS.style.margin = '8px 0';
      const out = document.createElement('div');
      const paint = () => {
        out.textContent = '';
        const list = r.solves.slice().reverse().filter((x) => T.statsOf !== 'session' || inSession(x, r)), st2 = moreStats(list);
        const tb = document.createElement('table'), head = tb.insertRow();
        tb.className = 'times morestats';
        for (const h of ['', 'Now', 'Best']) { const th = document.createElement('th'); th.textContent = h; head.appendChild(th); }
        for (const [label, now, best] of st2.rows) {
          if (now === null) continue;
          const row = tb.insertRow();
          row.insertCell().textContent = label;
          row.insertCell().textContent = fmtTime(now);
          row.insertCell().textContent = fmtTime(best);
        }
        const tiles2 = document.createElement('div');
        tiles2.className = 'tiles';
        const t2 = (label, value) => { const d = document.createElement('div'), b = document.createElement('b'); d.className = 'stat'; b.textContent = value; b.className = 'notr'; d.append(label, b); tiles2.appendChild(d); };
        t2('Solves', String(st2.count));
        t2('DNFs', String(st2.dnf));
        t2('Mean', fmtTime(st2.mean));
        t2('Standard deviation', fmtTime(st2.sd));
        const note = document.createElement('small');
        note.textContent = 'Averages leave out the best and the worst 5 % of the times (one of each up to 12 times). Mean of 3 counts every time.';
        out.append(tb, tiles2, note);
      };
      pickS.onchange = () => { T.statsOf = pickS.value; pickS.blur(); paint(); };
      paint();
      inner.append(pickS, out);
    });
    fold('timer|opts', 'More options', (inner) => {
      const check = (label, key) => {
        const l = document.createElement('label'), c = document.createElement('input');
        c.type = 'checkbox'; c.checked = !!T.opt[key];
        c.onchange = () => { T.opt[key] = c.checked; saveTimes(); paintTimer(); };
        l.append(c, label);
        inner.appendChild(l);
      };
      check('Hide the time while the clock runs', 'hide');
      check('Type times by hand instead of timing', 'type');
      const lens = scrLens(T.puzzle);
      if (lens) {
        const l = document.createElement('label'), sel = document.createElement('select');
        sel.add(new Option(tr('Normal'), ''));
        for (const n of lens) sel.add(new Option(T.puzzle === 'Megaminx' ? n + ' × 11' : String(n), String(n), false, n === T.opt.len[T.puzzle]));
        sel.onchange = () => { if (sel.value) T.opt.len[T.puzzle] = +sel.value; else delete T.opt.len[T.puzzle]; sel.blur(); saveTimes(); newScramble(); };
        l.append(T.puzzle === 'Megaminx' ? 'Scramble lines' : T.puzzle === 'Square-1' ? 'Scramble length (slashes)' : 'Scramble length (turns)', sel);
        inner.appendChild(l);
      }
      const l = document.createElement('label'), inp = document.createElement('input');
      inp.type = 'text'; inp.inputMode = 'decimal'; inp.placeholder = '—'; inp.className = 'notr'; inp.style.width = '90px';
      inp.value = T.opt.target[T.puzzle] ? (T.opt.target[T.puzzle] / 1000).toFixed(2) : '';
      inp.onkeydown = (e) => e.stopPropagation();
      inp.onchange = () => { const v = parseTyped(inp.value); if (v && v.p === 0) T.opt.target[T.puzzle] = v.ms; else { delete T.opt.target[T.puzzle]; inp.value = ''; } saveTimes(); buildList(); };
      l.append('Target time (seconds)', inp);
      inner.appendChild(l);
      const hint = document.createElement('small');
      hint.textContent = 'The target shows as a red line on the progress chart, and times under it get a 🎯 in the list.';
      inner.appendChild(hint);
    });
    { // this session: everything since "New session" was pressed
      const ses = r.solves.filter((s) => inSession(s, r)), okS = ses.map(eff).filter((t) => t !== Infinity);
      const h = document.createElement('h2'), row = document.createElement('div'), nb = document.createElement('button');
      h.textContent = 'This session';
      row.className = 'tiles';
      const tile = (label, value) => { const d = document.createElement('div'), b = document.createElement('b'); d.className = 'stat'; b.textContent = value; d.append(label, b); row.appendChild(d); };
      if (ses.length) {
        tile('Solves', String(ses.length));
        if (okS.length) {
          tile('Best', fmtTime(Math.min(...okS)));
          tile('Mean', fmtTime(okS.reduce((a, b) => a + b, 0) / okS.length));
        }
      } else { row.className = 'tline'; row.textContent = 'No solves in this session yet.'; }
      nb.className = 'btn'; nb.textContent = 'Start a new session';
      nb.title = 'Your times stay saved; only the session numbers start again';
      nb.onclick = () => { if (ses.length) { r.from = Date.now(); r.ss.push(r.from); } saveTimes(); buildList(); };
      wrap.append(h, row);
      if (ses.length) wrap.append(nb); // a new session only makes sense once this one has times
      const withSteps = r.solves.filter((s) => s.s && s.p !== 'dnf').slice(0, 12);
      if (withSteps.length) { // average time per step over the last solves that have step times
        const n = Math.max(...withSteps.map((s) => s.s.length)) + 1, same = withSteps.filter((s) => s.s.length === n - 1);
        const h3 = document.createElement('h2'), tb = document.createElement('table');
        h3.textContent = 'Average per step';
        tb.className = 'times';
        const names = n === 4 ? ['Cross', 'F2L', 'OLL', 'PLL'] : [];
        for (let i = 0; i < n; i++) {
          const part = same.map((s) => (i < n - 1 ? s.s[i] : s.ms) - (i ? s.s[i - 1] : 0)), tr2 = tb.insertRow();
          tr2.insertCell().textContent = names[i] || 'Step ' + (i + 1);
          tr2.insertCell().textContent = fmtTime(part.reduce((a, b) => a + b, 0) / part.length) + ' s';
        }
        wrap.append(h3, tb);
      }
    }
    if (r.solves.length) { // progress chart, with its range choice, and the distribution of times
      const h = document.createElement('h2'), rs = document.createElement('select'), cv = document.createElement('canvas'), note = document.createElement('small');
      const cv2 = document.createElement('canvas'), h4 = document.createElement('h2'), cap = document.createElement('small');
      h.textContent = 'Progress';
      for (const [v, text] of [['50', 'Last 50'], ['200', 'Last 200'], ['all', 'All solves'], ['session', 'This session']]) rs.add(new Option(text, v, false, v === (T.range || '50')));
      rs.style.margin = '0 0 8px';
      cv.className = 'chart'; cv2.className = 'chart';
      h4.textContent = 'Distribution of times';
      const paint = () => {
        const list = rangeSolves(r), enough = list.filter((s) => eff(s) !== Infinity).length >= 2;
        cv.style.display = enough ? '' : 'none';
        note.textContent = enough ? '' : 'Not enough times in this range yet';
        if (enough) drawTimeChart(cv, list);
        const step = enough ? drawDistChart(cv2, list) : null;
        cv2.style.display = h4.style.display = cap.style.display = step ? '' : 'none';
        cap.textContent = step ? 'Each bar is ' + step + ' s wide' : '';
      };
      rs.onchange = () => { T.range = rs.value; rs.blur(); paint(); };
      paint();
      wrap.append(h, rs, cv, note, h4, cv2, cap);
    }
    const past = sessionsOf(r);
    if (past.length) { // list of sessions, newest first
      const h = document.createElement('h2');
      h.textContent = 'Sessions';
      wrap.appendChild(h);
      for (const x of past) {
        const row = document.createElement('div'), span = (t, b) => { const e = document.createElement(b ? 'b' : 'span'); e.textContent = t; row.appendChild(e); };
        row.style.cssText = 'display:flex;flex-wrap:wrap;gap:2px 12px;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px';
        const d = x.date ? new Date(x.date) : null;
        span(d ? d.toLocaleDateString(document.documentElement.lang || undefined, d.getFullYear() === new Date().getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }) : 'Earlier', true);
        span(x.n === 1 ? '1 solve' : x.n + ' solves');
        span('best ' + fmtTime(x.best));
        span('mean ' + fmtTime(x.mean));
        if (x.cur) span('Current');
        wrap.appendChild(row);
      }
    }
    { const h2 = document.createElement('h2'); h2.textContent = 'Times'; wrap.appendChild(h2); } // the list itself is in the main area ("Your times"); here: download, import, clear
    if (r.solves.length) { // all times of this puzzle as a table file for a spreadsheet
      const csv = document.createElement('button');
      csv.className = 'btn';
      csv.style.marginTop = '14px';
      csv.style.marginRight = '8px';
      csv.textContent = 'Download times (CSV)';
      csv.onclick = () => {
        const n = r.solves.length, rows = [['solve', 'date', 'seconds', 'penalty', 'result', 'steps', 'scramble', 'comment']];
        const q = (v) => (/[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
        r.solves.slice().reverse().forEach((x, i) => {
          const t = eff(x);
          rows.push([i + 1, new Date(x.d).toISOString(), (x.ms / 1000).toFixed(3), x.p === 'dnf' ? 'DNF' : x.p === 2 ? '+2' : '', t === Infinity ? 'DNF' : (t / 1000).toFixed(2),
            x.s ? x.s.map((v, j) => ((v - (j ? x.s[j - 1] : 0)) / 1000).toFixed(2)).concat(((x.ms - x.s[x.s.length - 1]) / 1000).toFixed(2)).join(' ') : '',
            q((x.sc || '').replace(/\s*\n\s*/g, ' ')), q(x.c || '')]);
        });
        const url = URL.createObjectURL(new Blob([rows.map((row) => row.join(',')).join('\r\n') + '\r\n'], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url; a.download = 'twistmentor-' + T.puzzle.replace(/\W+/g, '') + '-times-' + n + '.csv';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      };
      wrap.appendChild(csv);
    }
    { // times from a file: this app's CSV download, or a csTimer export
      const imp = document.createElement('button'), file = document.createElement('input'), msg = document.createElement('small'), choose = document.createElement('div');
      imp.className = 'btn'; imp.style.marginTop = '14px'; imp.style.marginRight = '8px';
      imp.textContent = 'Import times';
      imp.title = 'From a CSV file this app made, or a csTimer export. The times go into a new session; nothing is replaced.';
      file.type = 'file'; file.accept = '.csv,.txt,.json,text/csv,text/plain,application/json'; file.hidden = true;
      msg.style.display = 'block';
      choose.className = 'seg'; choose.style.cssText = 'flex-wrap:wrap;margin-top:6px';
      const done = (n) => {
        if (n > 0) { msg.textContent = ''; toast(tr('Times imported:') + ' ' + n); T.shown = false; T.pb = false; paintTimer(); buildList(); }
        else msg.textContent = n === 0 ? 'These times are already saved.' : n === -1 ? 'Too many times for one puzzle. Nothing was imported.' : 'There is not enough space on this device. Nothing was imported.';
      };
      imp.onclick = () => file.click();
      file.onchange = () => {
        const f = file.files && file.files[0];
        file.value = '';
        if (!f) return;
        if (f.size > 8e6) { msg.textContent = 'This file is too big.'; return; }
        f.text().then((text) => {
          const got = readTimes(text);
          choose.textContent = '';
          if (!got) { msg.textContent = 'This file cannot be read. Use a CSV file from this app or a csTimer export.'; return; }
          if (got.sessions.length === 1) { done(addImported(got.sessions[0].solves)); return; }
          msg.textContent = tr('The file has several sessions. Which one is for this puzzle?');
          for (const ses of got.sessions) {
            const b = document.createElement('button');
            b.className = 'btn notr'; b.textContent = ses.name + ' · ' + ses.solves.length;
            b.onclick = () => { choose.textContent = ''; done(addImported(ses.solves)); };
            choose.appendChild(b);
          }
        }, () => { msg.textContent = 'This file cannot be read. Use a CSV file from this app or a csTimer export.'; });
      };
      wrap.append(imp, file, msg, choose);
    }
    if (r.solves.length || r.old !== null) {
      const clear = document.createElement('button');
      clear.className = 'btn';
      clear.style.marginTop = '14px';
      clear.textContent = 'Clear all ' + T.puzzle + ' times';
      clear.onclick = () => {
        if (!window.confirm(tr('Delete every saved ' + T.puzzle + ' time, including the best? This cannot be undone.'))) return;
        T.data[T.puzzle] = { solves: [], old: null };
        T.shown = false; T.pb = false;
        saveTimes(); paintTimer(); buildList();
      };
      wrap.appendChild(clear);
    }
    { const tc = gearCatBy((c) => c.group === 'Timers and mats' && !/mat/i.test(c.id)); if (tc) { const p = document.createElement('p'); p.className = 'gearline'; gearLink(p, 'Want a real timer and mat? See the buying guide', tc.id); wrap.appendChild(p); } }
    box.appendChild(wrap);
  }

  // ---------- camera scan: six pictures, one per side, read into the colour entry of the 3x3 ----------
  let scanStream = null;
  function stopScan() { if (scanStream) { scanStream.getTracks().forEach((t) => t.stop()); scanStream = null; } }
  // side shown to the camera, the side that points up in the picture, and where row r / column c of the picture sits on the cube
  const SCAN = [
    ['F', 'U', (r, c) => [[c - 1, 1 - r, 1], 4]], ['R', 'U', (r, c) => [[1, 1 - r, 1 - c], 0]], ['B', 'U', (r, c) => [[1 - c, 1 - r, -1], 5]],
    ['L', 'U', (r, c) => [[-1, 1 - r, c - 1], 1]], ['U', 'B', (r, c) => [[c - 1, 1, r - 1], 2]], ['D', 'F', (r, c) => [[c - 1, -1, 1 - r], 3]],
  ];
  function scanSample(src, sw, sh) { // average colour in the middle of each of the nine fields of the white grid
    const cv = document.createElement('canvas'), side = Math.min(sw, sh) * 0.7;
    cv.width = cv.height = 90;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(src, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, 90, 90);
    const out = [];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
      const d = c.getImageData(q * 30 + 9, r * 30 + 9, 12, 12).data, sum = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
      out.push(sum.map((v) => v / (d.length / 4)));
    }
    return out;
  }
  // What a colour looks like apart from how bright it is: the share of red, green and blue. A side held in shadow reads the same as one in the light.
  const toLab = (rgb) => { const sum = rgb[0] + rgb[1] + rgb[2] + 15; return [(rgb[0] + 5) / sum, (rgb[1] + 5) / sum, (rgb[2] + 5) / sum]; };
  // faces: { F: [9 colours], … } -> the sticker list of the solver. Every sticker gets the side whose centre it looks like most, nine per side.
  function scanClassify(faces) {
    const refs = SCAN.map(([f]) => [f, toLab(faces[f][4])]), items = [], st = blankCube(), left = {};
    const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    for (const [f, , where] of SCAN) {
      left[f] = 8;
      for (let i = 0; i < 9; i++) { if (i === 4) continue; const [pos, d] = where(Math.floor(i / 3), i % 3), lab = toLab(faces[f][i]); for (const [g, ref] of refs) items.push([dist(lab, ref), V.loc(pos, d), g]); }
    }
    items.sort((a, b) => a[0] - b[0]);
    for (const [, loc, g] of items) if (!st[loc] && left[g] > 0) { st[loc] = g; left[g]--; }
    return st;
  }
  function scanCube() {
    const box = videoModal('Scan with the camera'), info = document.createElement('p'), frame = document.createElement('div'), video = document.createElement('video'), still = document.createElement('canvas');
    const grid = document.createElement('div'), done = document.createElement('div'), seg = document.createElement('div'), note = document.createElement('small'), file = document.createElement('input');
    frame.className = 'scanbox'; grid.className = 'scangrid'; done.className = 'scandone'; seg.className = 'seg';
    for (let i = 0; i < 9; i++) grid.appendChild(document.createElement('i'));
    video.playsInline = true; video.muted = true; video.autoplay = true;
    still.style.display = 'none';
    frame.append(video, still, grid);
    file.type = 'file'; file.accept = 'image/*'; file.style.display = 'none';
    const faces = {};
    let n = 0;
    const btn = (text, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = text; b.onclick = fn; seg.appendChild(b); return b; };
    const paint = () => {
      const [f, up] = SCAN[Math.min(n, 5)];
      info.textContent = 'Side ' + (Math.min(n, 5) + 1) + ' of 6: show the side with the ' + colorName(f) + ' centre. The ' + colorName(up) + ' side points up. Fill the white grid with the nine stickers.';
      done.textContent = '';
      for (const [g] of SCAN) if (faces[g]) { const s = document.createElement('span'); for (const rgb of faces[g]) { const b = document.createElement('b'); b.style.background = 'rgb(' + rgb.map(Math.round).join(',') + ')'; s.appendChild(b); } done.appendChild(s); }
      back.disabled = n === 0;
    };
    const take = (src, w, h) => {
      if (!w || !h) return;
      faces[SCAN[n][0]] = scanSample(src, w, h);
      n++;
      if (n < 6) { paint(); return; }
      X.st = scanClassify(faces); markManual();
      X.msg = tapWord('Scanned. Check every side against your cube and tap a sticker to correct it. Then press Solve.');
      closeVideo(); showFull();
    };
    btn('Take picture', 'go', () => take(video, video.videoWidth, video.videoHeight));
    const back = btn('← One side back', '', () => { if (n > 0) { n--; delete faces[SCAN[n][0]]; paint(); } });
    btn('Use a photo instead', '', () => file.click());
    file.onchange = () => {
      const f = file.files && file.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => { take(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(img.src); };
      img.src = URL.createObjectURL(f);
      file.value = '';
    };
    note.textContent = 'Use even light without glare. The pictures stay on your device; nothing is sent anywhere.';
    box.append(info, frame, done, seg, note, file);
    paint();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then((stream) => {
      if (!$('video')) { stream.getTracks().forEach((t) => t.stop()); return; } // closed in the meantime
      scanStream = stream; video.srcObject = stream;
    }).catch(() => { note.textContent = 'The camera cannot be used here (no permission, or no camera). You can still take photos one by one with "Use a photo instead".'; });
  }
  // The 3x3 scan without a grid (scan.js, scanlive.js): any side, any order, captured when held still. The grid scan above stays as a fallback.
  const RING_MSG = 'Scanned. Check the stickers with a ring first: the scan was unsure of them, or changed them so that the colours fit together. Compare every side with your cube and tap a sticker to correct it. Then press Solve.';
  const RING_FIND = 'Scanned. Check the stickers with a ring first: the scan was unsure of them, or changed them so that the colours fit together. Compare every side with your cube and tap a sticker to correct it. Then press Find my case.';
  let scanLiveNow = null; // the open window, so that tests can feed it pictures
  function scanLive() {
    const box = videoModal('Scan with the camera');
    box.classList.add('scanlive');
    scanLiveNow = window.ScanLive.open({
      box, n: X.size, puz: X.puz && LIVE_PUZ.includes(X.puz) ? X.puz : null, scheme: S.scheme, name: colorName, hex: (f) => C.SCHEMES[S.scheme][f],
      alive: () => box.isConnected, setStream: (s) => { scanStream = s; },
      done: (st, check, how, stickers) => {
        if (X.puz) { // Pyraminx, Skewb, Megaminx: the scan gives the solver's colours in the colour entry's own order
          X.pst = st.slice(); markManual();
          X.check = check.length ? { locs: new Set(check), st: X.pst.slice() } : null;
          X.msg = tapWord(check.length ? RING_MSG.replace(/cube/g, 'puzzle') : 'Scanned. Check every side against your puzzle and tap a sticker to correct it. Then press Solve.');
          scanLiveNow = null; closeVideo(); showFull();
          return;
        }
        if (stickers) { // 2x2, 4x4, 5x5: the scan's sticker order -> the colour entry's
          const at = stickers.map((q) => xLoc(q.p, q.d));
          X.st = blankCube(); st.forEach((v, i) => { X.st[at[i]] = v; }); check = check.map((i) => at[i]);
        } else X.st = st.slice();
        markManual();
        X.check = check.length ? { locs: new Set(check), st: X.st.slice() } : null;
        X.msg = tapWord(check.length ? RING_MSG : 'Scanned. Check every side against your cube and tap a sticker to correct it. Then press Solve.');
        scanLiveNow = null; closeVideo(); showFull();
      },
      byHand: () => { scanLiveNow = null; closeVideo(); showFull(); },
      grid: () => { scanLiveNow = null; if (!X.puz && X.size === 3) scanCube(); else scanPuzzle(); },
    });
  }
  // a ring on the stickers the scan was unsure about, until they are tapped or changed
  const ringAt = (pos, d) => { if (!X.check || X.puz) return false; const i = xLoc(pos, d); return X.check.locs.has(i) && X.st[i] === X.check.st[i]; };
  const ringAtP = (i) => !!(X.check && X.puz && X.check.locs.has(i) && X.pst[i] === X.check.st[i]);

  // ---------- camera scan for every other puzzle: one picture per side, the outline on the camera picture has the shape of that side ----------
  const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
  function scanModel() { // the puzzle as flat stickers, numbered like the colour entry
    if (X.puz) return Z.start(X.puz, [], '', false);
    const n = X.size, e = (n - 1) / 2, st = [], DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], vals = [];
    for (let v = -e; v <= e; v++) vals.push(v);
    for (const x of vals) for (const y of vals) for (const z of vals) for (let d = 0; d < 6; d++) {
      const pos = [x, y, z], a = d >> 1, sign = DIR[d][a];
      if (pos[a] !== e * sign) continue;
      const i = xLoc(pos, d);
      if (i === undefined) continue;
      const t1 = [0, 0, 0], t2 = [0, 0, 0];
      t1[(a + (sign > 0 ? 1 : 2)) % 3] = 0.5; t2[(a + (sign > 0 ? 2 : 1)) % 3] = 0.5;
      const c = pos.map((v, k) => v + DIR[d][k] * 0.5), pt = (s1, s2) => c.map((v, k) => v + s1 * t1[k] + s2 * t2[k]);
      st[i] = { p: [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], c: GREY };
    }
    return { st, r: n * 0.9 };
  }
  function scanFaces(model) { // the sides: which stickers lie on each, and which way it points
    const faces = [];
    model.st.forEach((s, i) => {
      const n = v3.unit(v3.cross(v3.sub(s.p[1], s.p[0]), v3.sub(s.p[2], s.p[0])));
      let f = faces.find((x) => v3.dot(x.n, n) > 0.999);
      if (!f) faces.push(f = { n, idx: [] });
      f.idx.push(i);
    });
    return faces;
  }
  const scanView = (v) => ({ yaw: Math.atan2(-v[0], v[2]), pitch: Math.atan2(v[1], Math.hypot(v[0], v[2])) }); // the view that looks straight at direction v
  function scanShape(model, face) { // the stickers of one side seen straight on, fitted into a square from 0 to 1
    const cv = document.createElement('canvas'), hits = [];
    cv.width = cv.height = 400;
    Z.render(cv.getContext('2d'), 400, 400, model, Object.assign({ hits }, scanView(face.n)));
    const polys = face.idx.map((i) => (hits.find((h) => h.i === i) || { pts: [] }).pts), all = polys.flat();
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), side = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    return polys.map((q) => q.map((p) => [(p[0] - cx) / side + 0.5, (p[1] - cy) / side + 0.5]));
  }
  const polyMid = (q) => q.reduce((a, p) => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]);
  const polyArea = (q) => Math.abs(q.reduce((a, p, i) => { const n = q[(i + 1) % q.length]; return a + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2;
  function scanRead(src, sw, sh, polys) { // the average colour in the middle of every sticker outline
    const cv = document.createElement('canvas'), N = 240, side = Math.min(sw, sh);
    cv.width = cv.height = N;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(src, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, N, N);
    return polys.map((q) => {
      const m = polyMid(q), r = Math.max(2, Math.round(0.22 * Math.sqrt(polyArea(q)) * 0.7 * N));
      const x = Math.round((0.15 + 0.7 * m[0]) * N) - r, y = Math.round((0.15 + 0.7 * m[1]) * N) - r, d = c.getImageData(Math.max(0, x), Math.max(0, y), 2 * r, 2 * r).data, sum = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
      return sum.map((v) => v / (d.length / 4));
    });
  }
  // Sorts all scanned stickers into the puzzle's colours: equally many per colour, each sticker with the ones it looks like most.
  // seeds: the stickers that start a colour group (the centre of each side where the puzzle has one). Returns the colour name per sticker.
  function scanSort(rgbs, names, hexes, seeds, bright) {
    const feat = (c) => { const sum = c[0] + c[1] + c[2] + 15; return [(c[0] + 5) / sum, (c[1] + 5) / sum, (c[2] + 5) / sum, bright * (c[0] + c[1] + c[2]) / 765]; };
    const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
    const F = rgbs.map(feat), K = names.length, cap = rgbs.length / K;
    let refs;
    if (seeds) refs = seeds.map((i) => F[i]);
    else { // no centres: start from the stickers that look most different from each other
      refs = [F[0]];
      while (refs.length < K) { let best = 0, far = -1; F.forEach((f, i) => { const d = Math.min(...refs.map((r) => dist(f, r))); if (d > far) { far = d; best = i; } }); refs.push(F[best]); }
    }
    let group = [];
    for (let round = 0; round < 8; round++) {
      const items = [], left = new Array(K).fill(cap);
      group = new Array(F.length).fill(-1);
      if (seeds) seeds.forEach((i, k) => { group[i] = k; left[k]--; });
      F.forEach((f, i) => { if (group[i] < 0) refs.forEach((r, k) => items.push([dist(f, r), i, k])); });
      items.sort((a, b) => a[0] - b[0]);
      for (const [, i, k] of items) if (group[i] < 0 && left[k] > 0) { group[i] = k; left[k]--; }
      refs = refs.map((r, k) => { const mine = F.filter((f, i) => group[i] === k); return mine.length ? r.map((v, j) => mine.reduce((a, f) => a + f[j], 0) / mine.length) : r; });
    }
    const pal = hexes.map((h) => feat([1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16)))), pairs = [], nameOf = new Array(K).fill(null), used = new Set();
    refs.forEach((r, k) => pal.forEach((p, j) => pairs.push([dist(r, p), k, j])));
    pairs.sort((a, b) => a[0] - b[0]);
    for (const [, k, j] of pairs) if (nameOf[k] === null && !used.has(j)) { nameOf[k] = names[j]; used.add(j); }
    const wi = nameOf.indexOf('#f4f4f4'), gi = nameOf.indexOf('#9aa0ac'); // white and grey differ only in brightness: the brighter group is white
    if (bright && wi >= 0 && gi >= 0 && refs[gi][3] > refs[wi][3]) { nameOf[wi] = '#9aa0ac'; nameOf[gi] = '#f4f4f4'; }
    return group.map((k) => nameOf[k]);
  }
  let scanTake = null; // the running scan's "take a picture", so that it can be tested without a camera
  function scanPuzzle() {
    const model = scanModel(), faces = scanFaces(model), total = faces.length;
    faces.forEach((f) => { f.polys = scanShape(model, f); });
    const box = videoModal('Scan with the camera'), head = document.createElement('div'), guide = document.createElement('canvas'), info = document.createElement('p'), frame = document.createElement('div');
    const video = document.createElement('video'), lines = document.createElement('canvas'), seg = document.createElement('div'), note = document.createElement('small'), file = document.createElement('input');
    head.className = 'scanhead'; frame.className = 'scanbox'; seg.className = 'seg';
    guide.width = guide.height = 220; lines.width = lines.height = 600;
    video.playsInline = true; video.muted = true; video.autoplay = true;
    frame.append(video, lines); head.append(guide, info);
    file.type = 'file'; file.accept = 'image/*'; file.style.display = 'none';
    const order = [], seen = []; // the sides in the order they are asked for, and their colours
    const nextFace = () => {
      const open = faces.filter((f) => !order.includes(f));
      if (!order.length) return open[0];
      const last = order[order.length - 1];
      return open.reduce((a, f) => (v3.dot(f.n, last.n) > v3.dot(a.n, last.n) + 1e-6 ? f : a));
    };
    let cur = nextFace();
    const paint = () => {
      const n = order.length;
      info.textContent = n === 0 ? 'Picture 1 of ' + total + ': hold any side towards the camera and fit it into the white outline.'
        : 'Picture ' + (n + 1) + ' of ' + total + ': turn the puzzle so that it looks like the small picture. The sides you already scanned show their colours. Fit the side facing you into the white outline.';
      const c = lines.getContext('2d');
      c.clearRect(0, 0, 600, 600);
      for (const [w, col] of [[7, 'rgba(0,0,0,0.55)'], [3, '#fff']]) {
        c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round';
        for (const q of cur.polys) { c.beginPath(); q.forEach((p, i) => { const x = (0.15 + 0.7 * p[0]) * 600, y = (0.15 + 0.7 * p[1]) * 600; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.stroke(); }
      }
      model.st.forEach((s) => { s.c = '#5b606b'; });
      order.forEach((f, k) => f.idx.forEach((i, j) => { model.st[i].c = 'rgb(' + seen[k][j].map(Math.round).join(',') + ')'; }));
      cur.idx.forEach((i) => { model.st[i].c = '#ffffff'; });
      const near = order.length ? order.reduce((a, f) => (v3.dot(f.n, cur.n) > v3.dot(a.n, cur.n) ? f : a)) : null; // lean towards a side that is already scanned, so that it shows
      const g = guide.getContext('2d');
      g.clearRect(0, 0, 220, 220);
      Z.render(g, 220, 220, model, scanView(near ? v3.unit(cur.n.map((v, k) => v + 0.6 * near.n[k])) : cur.n));
      back.disabled = n === 0;
    };
    const finish = () => {
      const rgbs = [], where = [];
      order.forEach((f, k) => f.idx.forEach((i, j) => { rgbs.push(seen[k][j]); where.push(i); }));
      const centres = order.map((f) => { let best = 0, d = 9; f.polys.forEach((q, j) => { const m = polyMid(q), x = Math.hypot(m[0] - 0.5, m[1] - 0.5); if (x < d) { d = x; best = j; } }); return d < 0.04 ? f.idx[best] : -1; });
      const seeds = centres.every((i) => i >= 0) ? centres.map((i) => where.indexOf(i)) : null;
      const names = X.puz ? Z.solver(X.puz).colours.slice() : 'UFRBLD'.split(''), hexes = X.puz ? names : names.map((f) => C.SCHEMES[S.scheme][f]);
      const got = scanSort(rgbs, names, hexes, seeds, X.puz === 'Megaminx' ? 0.3 : 0);
      const st = X.puz ? X.pst : X.st;
      where.forEach((i, k) => { st[i] = got[k]; });
      markManual();
      X.msg = tapWord('Scanned. Check every side against your puzzle and tap a sticker to correct it. Then press Solve.');
      scanTake = null; closeVideo(); showFull();
    };
    const take = (src, w, h) => {
      if (!w || !h) return;
      seen.push(scanRead(src, w, h, cur.polys)); order.push(cur);
      if (order.length === total) { finish(); return; }
      cur = nextFace(); paint();
    };
    scanTake = take; take.cur = () => cur;
    const btn = (text, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = text; b.onclick = fn; seg.appendChild(b); return b; };
    btn('Take picture', 'go', () => take(video, video.videoWidth, video.videoHeight));
    const back = btn('← One side back', '', () => { if (order.length) { cur = order.pop(); seen.pop(); paint(); } });
    btn('Use a photo instead', '', () => file.click());
    file.onchange = () => {
      const f = file.files && file.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => { take(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(img.src); };
      img.src = URL.createObjectURL(f);
      file.value = '';
    };
    note.textContent = 'Use even light without glare. The pictures stay on your device; nothing is sent anywhere.';
    box.append(head, frame, seg, note, file);
    paint();
    if (!navigator.mediaDevices) { note.textContent = 'The camera cannot be used here (no permission, or no camera). You can still take photos one by one with "Use a photo instead".'; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then((stream) => {
      if (!$('video')) { stream.getTracks().forEach((t) => t.stop()); return; } // closed in the meantime
      scanStream = stream; video.srcObject = stream;
    }).catch(() => { note.textContent = 'The camera cannot be used here (no permission, or no camera). You can still take photos one by one with "Use a photo instead".'; });
  }
  const LIVE_SIZES = [2, 4, 5]; // the cubes besides the 3x3 that already use the scan without a grid
  const LIVE_PUZ = ['Pyraminx', 'Skewb']; // the other puzzles keep the outline scan until theirs is reliable
  const scanNow = () => (X.puz ? (window.ScanLive && window.ScanPuz && LIVE_PUZ.includes(X.puz) ? scanLive() : scanPuzzle()) : X.size === 3 ? (window.ScanLive ? scanLive() : scanCube()) : window.ScanLive && window.ScanCube && LIVE_SIZES.includes(X.size) ? scanLive() : scanPuzzle());
  const scanStart = () => need('scan').then(scanNow, () => toast('The camera scan could not be loaded. Check your internet connection and try again.')); // scan*.js load when the camera is first used

  // ---------- guides: what to learn next, play any algorithm, competitions, print sheet ----------
  const TOKEN = /^(?:[RLUDFBMESrludfbxyz]|[RLUDFB]w)(?:2|'|2')?$/;
  let guideOpen = false;
  const unfold = (text) => { // (R U)3 or [R U]3 -> R U R U R U
    let t = text.replace(/\[/g, '(').replace(/\]/g, ')');
    for (let i = 0; i < 6 && /\(/.test(t); i++) t = t.replace(/\(([^()]*)\)\s*(\d?)/g, (m, inner, n) => (' ' + inner + ' ').repeat(Math.min(+n || 1, 9)));
    return t;
  };
  function playTyped(text, fwd, msg) {
    const clean = unfold(text.replace(/[’`]/g, "'")).replace(/[()]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!clean.length || clean.length > 120 || !clean.every((t) => TOKEN.test(t))) { if (msg) msg.textContent = "I cannot read that. Use letters like R U2 F', separated by spaces."; return false; }
    if (msg) msg.textContent = '';
    TYPED.a[0].m = clean.join(' '); TYPED.fwd = !!fwd;
    selectCase(TYPED, 'Play any algorithm', null);
    $('fav').style.visibility = 'hidden';
    $('stat').style.display = 'none';
    collapseSheet();
    setPlaying(true);
    return true;
  }
  const algLink = (text, fwd) => homeLink() + '#alg=' + text.trim().split(/\s+/).join('_').replace(/'/g, '-') + (fwd ? '~s' : '');
  function openAlg() { // a shared link: #alg=R_U_R-_U- (a dash stands for the stroke), ~s at the end = start from a solved cube
    const m = /^#alg=([A-Za-z0-9_-]{1,500})(~s)?$/.exec(location.hash);
    const text = m ? m[1].replace(/_/g, ' ').replace(/-/g, "'") : '';
    const ok = !!m && unfold(text).replace(/[()]/g, ' ').trim().split(/\s+/).every((t) => TOKEN.test(t));
    if (ok) guideOpen = true; // the algorithm plays on the cube; the guide sheet stays down on a phone
    selectSet(GUIDE);
    if (ok) playTyped(text, !!m[2], null);
    else toast('This algorithm link cannot be read. Type the moves under "Play any algorithm".');
    history.replaceState(history.state, '', location.pathname);
  }
  function printSheet() {
    let p = $('print');
    if (!p) { p = document.createElement('div'); p.id = 'print'; document.body.appendChild(p); }
    p.textContent = '';
    const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; p.appendChild(e); return e; };
    add('h1', 'TwistMentor · ' + tr('3x3 beginner course')).className = 'notr';
    for (const g of BEGIN.g) {
      add('h2', g.n);
      for (const t of g.t || []) add('p', t);
      for (const k of g.c) { const row = add('p', ''), b = document.createElement('span'), a = document.createElement('span'); b.textContent = tr(k.n) + ':  '; b.className = 'notr'; a.textContent = k.a[0].m; a.className = 'a notr'; row.append(b, a); }
    }
    document.body.classList.add('printing');
    setTimeout(() => { window.print(); document.body.classList.remove('printing'); }, 150);
  }
  function buildGuidePanel(box) {
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || wrap).appendChild(e); return e; };
    const target = (id) => ({ DRILL, SOLVER, TIMER, FULL, TRAIN, Cross: SETS[0], Beginner: BEGIN }[id] || [...COURSES, ...SETS].find((x) => x.id === id));
    el('h2', '', 'What to learn next');
    const rec = T.data['3x3'], st = rec && rec.solves && rec.solves.length ? timerStats(rec) : null, avg = st ? (st.ao12 && st.ao12 !== Infinity ? st.ao12 : st.mean) : null;
    el('p', '', avg ? 'Your 3x3 average right now: ' + fmtTime(avg) + '. The step that fits it is marked.' : 'Time a few 3x3 solves and this list marks the step that fits your average.');
    const ROAD = [
      [Infinity, 'Not solving yet, or over 2 minutes', 'Finish the beginner course and solve without looking at the steps. Then time yourself.', [['Beginner', '3x3 beginner course'], ['TIMER', 'Timer']]],
      [120000, 'Under 2 minutes', 'Build the cross on the bottom and finish the top layer in four short looks instead of the beginner steps.', [['CFOP2', 'Faster with CFOP'], ['2-Look-OLL', '2-Look OLL'], ['2-Look-PLL', '2-Look PLL']]],
      [60000, 'Under 1 minute', 'Learn F2L: corner and edge go in together. Plan the whole cross before you start.', [['F2L', 'F2L'], ['SOLVER', 'Cross trainer']]],
      [40000, 'Under 40 seconds', 'Learn all 21 PLL cases, a few per week. Keep F2L smooth and without pauses.', [['PLL', 'PLL'], ['TRAIN', 'Trainer']]],
      [30000, 'Under 30 seconds', 'Learn all 57 OLL cases. Work on looking ahead and on your slowest cases.', [['OLL', 'OLL'], ['TRAIN', 'Trainer']]],
      [20000, 'Under 20 seconds', 'Extra sets save a look now and then: COLL and Winter Variation first, the big sets later.', [['COLL', 'COLL'], ['Winter-Variation', 'Winter Variation'], ['ZBLL', 'ZBLL']]],
    ];
    const cur = avg === null ? 0 : Math.max(0, ROAD.filter((r) => avg < r[0]).length - 1);
    ROAD.forEach((r, i) => {
      const d = el('div', 'word' + (i === cur ? ' here' : '')), b = el('b', '', r[1], d);
      if (i === cur) { const you = el('small', '', '← you are here', b); you.style.fontWeight = '400'; you.style.marginLeft = '8px'; }
      el('span', '', r[2], d);
      const seg = el('div', 'seg', '', d);
      seg.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px';
      for (const [id, label] of r[3]) { const t = target(id); if (t) el('button', 'btn', label, seg).onclick = () => selectSet(t); }
    });
    el('h2', '', 'Play any algorithm');
    el('p', '', 'Type or paste turns and watch them on the cube. Send the link to a friend: it opens the same algorithm.');
    const inp = el('input'), lab = el('label'), chk = document.createElement('input'), msg = el('small');
    inp.type = 'text'; inp.placeholder = "R U R' U'"; inp.className = 'notr'; inp.style.cssText = 'width:100%;padding:10px;font-size:16px;box-sizing:border-box';
    inp.value = TYPED.a[0].m; inp.autocapitalize = 'off'; inp.autocomplete = 'off'; inp.spellcheck = false;
    chk.type = 'checkbox'; chk.checked = !!TYPED.fwd;
    lab.append(chk, 'Start from a solved cube (for patterns)');
    const seg2 = el('div', 'seg');
    seg2.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
    el('button', 'btn go', 'Play', seg2).onclick = () => playTyped(inp.value, chk.checked, msg);
    el('button', 'btn', 'Copy link', seg2).onclick = () => {
      if (!playTyped(inp.value, chk.checked, msg)) return;
      const link = algLink(TYPED.a[0].m, chk.checked);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => window.prompt(tr('Copy this link'), link)); else window.prompt(tr('Copy this link'), link);
    };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.code === 'Enter') playTyped(inp.value, chk.checked, msg); };
    wrap.appendChild(msg);
    el('h2', '', 'Pattern gallery');
    el('p', '', 'Twenty pretty patterns you can make from a solved cube.');
    el('button', 'btn', 'Open the pattern gallery').onclick = () => selectSet(SETS.find((x) => x.id === 'Patterns'));
    if (gearOn()) {
      el('h2', '', 'Which cube should I buy?');
      el('p', '', 'A research-based buying guide: the best first cube, faster cubes, other puzzles, timers and lube.');
      el('button', 'btn', 'Open the buying guide').onclick = () => openGear('home');
    }
    el('h2', '', 'Your first competition');
    for (const t of [
      'Official competitions are run under the rules of the World Cube Association (WCA). Anybody can take part: there are no age groups and no minimum speed. You find all competitions on the WCA website.',
      'Sign up on the page of the competition. The organisers confirm each sign-up by hand, so it can take a few days. Bring your own puzzles and an ID. Newcomers get a short introduction on the day.',
      'A solve goes like this: the judge uncovers the scrambled cube and you have 15 seconds to look at it without turning. Put it down, lay both hands on the timer, lift them to start, and stop the timer with both hands when you are done.',
      'Start later than 15 seconds: 2 seconds are added. Later than 17 seconds: the solve does not count (DNF). If the cube is one turn away from solved at the end, 2 seconds are added; more than one turn is a DNF.',
      'In most events you do five solves. The best and the worst are left out, and the average of the other three is your result. One DNF is simply your worst solve; two make the whole average a DNF.',
      'Some rounds have a cutoff: you must beat a given time in your first solves to do the rest. There is also a time limit per solve, 10 minutes unless the competition says otherwise.',
      'You will probably be asked to help as a judge or runner for another group. It is easy, and it is how competitions work.',
    ]) el('p', '', t);
    el('button', 'btn', 'Practise with the 15 s inspection').onclick = () => { T.inspOn = true; saveTimes(); selectSet(TIMER); };
    { const tc = gearCatBy((c) => c.group === 'Timers and mats' && !/mat/i.test(c.id)); if (tc) gearLink(wrap, 'Which timer is used at competitions?', tc.id); }
    el('h2', '', 'Beginner sheet to print');
    el('p', '', 'All steps of the beginner course with their algorithms on paper, to keep next to your cube.');
    el('button', 'btn', 'Print the beginner sheet').onclick = printSheet;
    el('h2', '', 'Cube words explained');
    el('button', 'btn', 'Open the word list').onclick = () => { openMe('help', 'words'); };
    box.appendChild(wrap);
  }

  // ---------- blindfolded tools inside the course ----------
  const WG = { U: '#f4f4f4', L: '#ff8a1c', F: '#1faa4b', R: '#d92b2b', B: '#1565d8', D: '#ffd500' };
  let memoTask = null, pairs = load('tt-pairs', {});
  function courseTool(kind) {
    const box = document.createElement('div');
    box.className = 'tool';
    if (!window.BLD) { withPart('bld', () => !!window.BLD, () => { if (box.isConnected) box.replaceWith(courseTool(kind)); }); return box; } // bld.js comes when first needed
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || box).appendChild(e); return e; };
    const B = window.BLD;
    if (kind === 'net') { // the six sides laid flat, with the letter of every sticker
      const cv = el('canvas'), s = 26, dpr = window.devicePixelRatio || 1, w = s * 12 + 10, h = s * 9 + 10;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px';
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const at = { U: [3, 0], L: [0, 3], F: [3, 3], R: [6, 3], B: [9, 3], D: [3, 6] }, L4 = { U: 'ABCD', L: 'EFGH', F: 'IJKL', R: 'MNOP', B: 'QRST', D: 'UVWX' };
      const cell = [[0, 0, 0], [1, 0, 0], [2, 0, 1], [2, 1, 1], [2, 2, 2], [1, 2, 2], [0, 2, 3], [0, 1, 3]]; // around the side, clockwise: corner, edge, corner, …
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 1.5; c.strokeStyle = '#111';
      for (const f of Object.keys(at)) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const x = 5 + (at[f][0] + i) * s, y = 5 + (at[f][1] + j) * s, k = cell.find((q) => q[0] === i && q[1] === j);
        c.fillStyle = WG[f]; c.fillRect(x, y, s, s); c.strokeRect(x, y, s, s);
        if (k) { c.fillStyle = '#000'; c.font = ((i + j) % 2 ? '500 ' : '800 ') + (s * 0.5) + 'px system-ui, sans-serif'; c.fillText(L4[f][k[2]], x + s / 2, y + s / 2 + 1); }
      }
      el('small', '', 'White on top, green in front. Orange is on the left, red on the right, blue at the back, yellow at the bottom.');
    } else if (kind === 'setupsE' || kind === 'setupsC') {
      const set = kind === 'setupsE' ? B.SETUP_E : B.SETUP_C, tb = el('table', 'times notr'), head = tb.insertRow();
      for (const t of ['Letter', 'Set-up turns', 'Undo']) { const th = document.createElement('th'); th.textContent = tr(t); th.style.textAlign = 'left'; head.appendChild(th); }
      for (const l of Object.keys(set)) { const r = tb.insertRow(); r.insertCell().textContent = l; r.insertCell().textContent = set[l] || '–'; r.insertCell().textContent = B.undo(set[l]) || '–'; }
      el('small', '', kind === 'setupsE' ? 'Lw and Dw are wide turns: the side and the middle layer next to it together. B and M are the buffer itself.' : 'A, E and R are the buffer itself.');
    } else if (kind === 'pairs') {
      const big = el('div', 'pair notr'), info = el('small'), inp = el('input'), seg = el('div', 'seg');
      inp.type = 'text'; inp.maxLength = 30; inp.placeholder = tr('Your word or picture');
      let cur = '';
      const next = () => {
        const a = B.LETTERS[Math.floor(Math.random() * 24)]; let b = a; while (b === a) b = B.LETTERS[Math.floor(Math.random() * 24)];
        cur = a + b; big.textContent = cur; inp.value = '';
        info.textContent = pairs[cur] ? 'You saved a word for this pair. Do you remember it?' : 'No word yet. What do you see?';
        show.style.display = pairs[cur] ? '' : 'none';
        count.textContent = Object.keys(pairs).length + ' / 552';
      };
      const save = el('button', 'btn go', 'Save and next', seg), show = el('button', 'btn', 'Show my word', seg), skip = el('button', 'btn', 'Next pair', seg), count = el('small', 'notr');
      save.onclick = () => { const v = inp.value.trim(); if (v) { pairs[cur] = v; store('tt-pairs', pairs); } next(); };
      show.onclick = () => { inp.value = pairs[cur] || ''; };
      skip.onclick = next;
      inp.onkeydown = (e) => { e.stopPropagation(); if (e.code === 'Enter') save.onclick(); };
      next();
    } else if (kind === 'memo') {
      const scr = el('div', 'alg on notr'), cv = el('canvas'), l1 = el('label', '', 'Edge letters'), e1 = el('input'), l2 = el('label', '', 'Corner letters'), e2 = el('input'), seg = el('div', 'seg'), out = el('div');
      for (const i of [e1, e2]) { i.type = 'text'; i.autocapitalize = 'characters'; i.autocomplete = 'off'; i.spellcheck = false; i.className = 'notr'; i.onkeydown = (e) => e.stopPropagation(); }
      l1.after(e1); l2.after(e2);
      const draw = () => {
        const dpr = window.devicePixelRatio || 1, size = 220;
        cv.width = cv.height = size * dpr; cv.style.width = size + 'px';
        const c = cv.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        C.draw3D(c, size, size, memoTask.st, { yaw: DEFAULT_VIEW.yaw, pitch: DEFAULT_VIEW.pitch, scheme: 'white', mask: 'full', letters: cb });
      };
      const fresh = () => {
        const text = cubeScramble(3, 20), st = C.solved(3);
        C.applyMoves(st, C.parseAlg(text, 3));
        memoTask = { text, st };
      };
      const paint = () => { scr.textContent = memoTask.text; draw(); out.textContent = ''; e1.value = e2.value = ''; };
      const line = (text, ok) => { const p = el('p', '', text, out); p.style.color = ok ? 'var(--good, #1a9c5b)' : 'var(--bad, #d33)'; p.style.fontWeight = '600'; };
      const judge = (name, T2, buf, at, val) => {
        const letters = val.toUpperCase().replace(/[^A-X]/g, '').split(''), r = B.check(at, T2, buf, letters);
        if (r.bad !== undefined) line(name + ': the letter ' + letters[r.bad] + ' cannot be used, it is on the buffer piece.', false);
        else if (r.ok) line(name + ': correct ✔', true);
        else line(name + ': not solved yet. ' + Math.round(r.left) + ' pieces are still wrong.', false);
        return letters.length;
      };
      el('button', 'btn go', 'Check my letters', seg).onclick = () => {
        out.textContent = '';
        const n = judge('Edges', B.E, 'B', B.edges(memoTask.st), e1.value);
        judge('Corners', B.K, 'A', B.corners(memoTask.st), e2.value);
        if (n % 2) el('p', '', 'Your edge chain has an odd number of letters: do the extra algorithm from step 5 between the edges and the corners.', out);
      };
      el('button', 'btn', 'Show a correct answer', seg).onclick = () => {
        out.textContent = '';
        const two = (a) => a.join('').replace(/(..)/g, '$1 ').trim();
        const ed = B.memoFor(B.edges(memoTask.st), B.E, 'B'), co = B.memoFor(B.corners(memoTask.st), B.K, 'A');
        for (const [name, v] of [['Edges', ed], ['Corners', co]]) { const p = el('p', 'notr', '', out), b = document.createElement('b'); b.textContent = tr(name) + ':  '; p.append(b, two(v) || '–'); }
        if (ed.length % 2) el('p', '', 'Your edge chain has an odd number of letters: do the extra algorithm from step 5 between the edges and the corners.', out);
      };
      el('button', 'btn', 'New scramble', seg).onclick = () => { fresh(); paint(); };
      if (!memoTask) fresh();
      paint();
      el('small', '', 'Scramble with white on top and green in front. The picture shows the top, the front and the right side.');
    }
    return box;
  }

  // ---------- move practice ----------
  const FACE_NAME = { R: 'right', L: 'left', U: 'top', D: 'bottom', F: 'front', B: 'back' };
  // The kinds of moves in each puzzle's standard notation: one tick box each in Move practice (a puzzle with one kind gets no boxes).
  // [key, label of the box, the moves]
  const FACES6 = ['R', 'L', 'U', 'D', 'F', 'B'], ROT = ['rot', 'Whole-cube turns  x y z', ['x', 'y', 'z']];
  const DRILL_KINDS = {
    '3x3': [['basic', 'Face turns  R L U D F B', FACES6], ['wide', 'Wide turns  r l u d f b', ['r', 'l', 'u', 'd', 'f', 'b']], ['slice', 'Middle slices  M E S', ['M', 'E', 'S']], ROT],
    '2x2': [['basic', 'Face turns  R L U D F B', FACES6], ROT],
    '4x4': [['basic', 'Face turns  R L U D F B', FACES6], ['wide', 'Wide turns  Rw Lw Uw Dw Fw Bw', FACES6.map((f) => f + 'w')], ['inner', 'Inner layers  2R 2L 2U 2D 2F 2B', FACES6.map((f) => '2' + f)], ROT],
    '5x5': [['basic', 'Face turns  R L U D F B', FACES6], ['wide', 'Wide turns  Rw … 3Rw …', [...FACES6.map((f) => f + 'w'), '3Rw', '3Uw', '3Fw']], ['inner', 'Inner layers  2R … M E S', [...FACES6.map((f) => '2' + f), 'M', 'E', 'S']], ROT],
    '6x6': [['basic', 'Face turns  R L U D F B', FACES6], ['wide', 'Wide turns  Rw … 3Rw …', [...FACES6.map((f) => f + 'w'), ...FACES6.map((f) => '3' + f + 'w')]], ['inner', 'Inner layers  2R … 3R …', [...FACES6.map((f) => '2' + f), '3R', '3U', '3F']], ROT],
    Pyraminx: [['basic', 'Big turns  U L R B', ['U', 'L', 'R', 'B']], ['tips', 'Tips  u l r b', ['u', 'l', 'r', 'b']]],
    Megaminx: [['basic', 'Face turns  U F R L D', ['U', 'F', 'R', 'L', 'D']], ['scr', 'Scramble moves  R++ R-- D++ D--', ['R++', 'R--', 'D++', 'D--']]],
    Skewb: [['basic', '', ['R', 'U', 'L', 'B']]],
    'Square-1': [['basic', '', ['(1,0)', '(-1,0)', '(0,1)', '(0,-1)', '(3,0)', '(-3,0)', '(0,3)', '(0,-3)', '(6,0)', '(0,6)', '/']]], // whole moves: no ' for the other way
  };
  const kindOn = (puz, key) => (puz === '3x3' ? D.groups[key] : (D.kinds || {})[puz + '|' + key] !== false);
  // The cheat sheet of each puzzle: its letters and what they do. [letters, meaning]
  const { SAME_BACK, HALF, FACE_ROW, ROT_ROW, WIDE2, INNER2, PYRA, SKEWB, MEGA, NOTATION } = window.TT_SITE.NOTE; // data/site.js
  const drillSize = () => parseInt(D.puz, 10) || 0; // 0 for the puzzles that are not cubes
  function describeMove(text) {
    if (D.puz === 'Square-1') { // (top,bottom): steps of 30 degrees, the top clockwise seen from above, the bottom clockwise seen from below
      if (text === '/') return 'The slash: the right half turns half a turn.';
      const m = /^\((-?\d+),(-?\d+)\)$/.exec(text), x = m ? +m[1] : 0, y = m ? +m[2] : 0;
      const n = Math.abs(x || y), way = (x || y) > 0 ? 'clockwise' : 'counter-clockwise';
      const size = n === 1 ? 'one step (one edge wide)' : n === 3 ? 'a quarter turn' : 'a half turn';
      return x ? 'The top layer, ' + size + ', ' + way + ' as seen from above.' : 'The bottom layer, ' + size + ', ' + way + ' as seen from below.';
    }
    if (D.puz === 'Megaminx' && MEGA[text]) return MEGA[text];
    if (D.puz === 'Pyraminx' || D.puz === 'Skewb' || D.puz === 'Megaminx') { // a sentence for the part that turns, then one for the way
      const base = text.replace("'", ''), part = (D.puz === 'Pyraminx' ? PYRA : D.puz === 'Skewb' ? SKEWB : MEGA)[base];
      if (!part) return 'Watch which part turns, and which way.';
      const back = text.endsWith("'"), fifth = D.puz === 'Megaminx';
      return [part, (fifth ? (back ? 'A fifth of a turn, counter-clockwise as seen from that face.' : 'A fifth of a turn, clockwise as seen from that face.')
        : (back ? 'A third of a turn, counter-clockwise as seen from that corner.' : 'A third of a turn, clockwise as seen from that corner.'))]; // two sentences, each translated by itself
    }
    if (D.puz !== '3x3') {
      const rot = /^([xyz])(['2]?)$/.exec(text);
      if (rot) return 'The whole cube, ' + (rot[2] === "'" ? 'a quarter turn counter-clockwise' : rot[2] === '2' ? 'a half turn' : 'a quarter turn clockwise') + ' in the direction of ' + { x: 'R', y: 'U', z: 'F' }[rot[1]] + '.';
      const mid = /^([MES])(['2]?)$/.exec(text);
      if (mid) { const how = mid[2] === "'" ? 'a quarter turn counter-clockwise' : mid[2] === '2' ? 'a half turn' : 'a quarter turn clockwise';
        return mid[1] === 'M' ? 'The middle layer between left and right, ' + how + ' as seen from the left (like L).' : mid[1] === 'E' ? 'The middle layer between top and bottom, ' + how + ' as seen from below (like D).' : 'The middle layer between front and back, ' + how + ' as seen from the front (like F).'; }
      const m = /^([23]?)([RLUDFB])(w?)(['2]?)$/.exec(text);
      if (!drillSize() || !m) return 'Watch which part turns, and which way.';
      const how4 = m[4] === "'" ? 'a quarter turn counter-clockwise' : m[4] === '2' ? 'a half turn' : 'a quarter turn clockwise';
      if (drillSize() === 6) return m[1] === '3' && m[3] ? 'Wide turn: the three ' + FACE_NAME[m[2]] + ' layers together (half the cube), ' + how4 + '.' : m[3] ? 'Wide turn: the two ' + FACE_NAME[m[2]] + ' layers together, ' + how4 + '.' : m[1] === '3' ? 'Only the third layer from the ' + FACE_NAME[m[2]] + ', ' + how4 + '.' : m[1] ? 'Only the second layer from the ' + FACE_NAME[m[2]] + ', ' + how4 + '.' : 'The ' + FACE_NAME[m[2]] + ' face, ' + how4 + '.';
      if (drillSize() === 5) return m[1] === '3' ? 'Wide turn: the three ' + FACE_NAME[m[2]] + ' layers together (up to the middle), ' + how4 + '.' : m[3] ? 'Wide turn: the two ' + FACE_NAME[m[2]] + ' layers together, ' + how4 + '.' : m[1] ? 'Only the second layer from the ' + FACE_NAME[m[2]] + ', ' + how4 + '.' : 'The ' + FACE_NAME[m[2]] + ' face, ' + how4 + '.';
      return m[3] ? 'Wide turn: both ' + FACE_NAME[m[2]] + ' layers together, ' + how4 + '.' : m[1] ? 'Only the inner ' + FACE_NAME[m[2]] + ' layer, ' + how4 + '.' : 'The ' + FACE_NAME[m[2]] + ' face, ' + how4 + '.';
    }
    const f = text[0], suffix = text.slice(1);
    const how = suffix === "'" ? 'a quarter turn counter-clockwise' : suffix === '2' ? 'a half turn' : 'a quarter turn clockwise';
    const U = f.toUpperCase();
    if ('RLUDFB'.includes(f)) return 'The ' + FACE_NAME[f] + ' face, ' + how + '.';
    if ('rludfb'.includes(f)) return 'Wide turn: the ' + FACE_NAME[U] + ' face and the middle layer next to it, ' + how + '.';
    if (f === 'M') return 'The middle layer between left and right, ' + how + ' as seen from the left (like L).';
    if (f === 'E') return 'The middle layer between top and bottom, ' + how + ' as seen from below (like D).';
    if (f === 'S') return 'The middle layer between front and back, ' + how + ' as seen from the front (like F).';
    return 'The whole cube, ' + how + ' in the direction of ' + { x: 'R', y: 'U', z: 'F' }[f] + '.';
  }
  function drillRow(text, note) {
    const box = $('algs');
    box.textContent = '';
    const row = document.createElement('div');
    row.className = 'alg on';
    const small = document.createElement('small');
    [].concat(note).forEach((x, i) => { const t = document.createElement('span'); t.textContent = x; if (i) small.append(' '); small.appendChild(t); });
    row.append(text, small);
    box.appendChild(row);
  }
  function nextRound() {
    clearTimeout(D.timer);
    S.anim = null;
    const other = D.puz !== '3x3', n = drillSize();
    S.cubies = C.solved(n || 3); S.model = other && !n ? Z.start(D.puz, [], '', D.puz === 'Megaminx') : null;
    document.body.classList.toggle('puz', !!S.model);
    dirty = true;
    const kinds = DRILL_KINDS[D.puz] || DRILL_KINDS['3x3'];
    let pool = [].concat(...kinds.filter((g) => kindOn(D.puz, g[0])).map((g) => g[2]));
    if (!pool.length) pool = kinds[0][2]; // every box off: the plain turns
    const whole = (t) => /[(/+-]/.test(t); // Square-1 moves and the Megaminx scramble moves already say their way
    let text;
    do {
      const t = pool[Math.floor(Math.random() * pool.length)];
      text = t + (whole(t) ? '' : (other && !n ? ['', "'"] : ['', "'", '2'])[Math.floor(Math.random() * (other && !n ? 2 : 3))]);
    } while (text === D.text);
    D.text = text;
    D.count++;
    S.moves = S.model ? Z.parse(D.puz, text) : C.parseAlg(text, n || 3);
    S.idx = 0;
    $('title').textContent = text;
    $('group').textContent = 'Which move is this? Picture it before the cube shows you.';
    drillRow('?', 'The answer plays after ' + D.wait + ' s');
    updateMoves();
    if (D.running) D.timer = setTimeout(revealRound, D.wait * 1000);
  }
  function revealRound() {
    drillRow(D.text, describeMove(D.text));
    S.anim = { mv: S.moves[0], step: 1, start: null, dur: 750 / S.speed,
      onDone: () => { if (D.on && D.running) D.timer = setTimeout(nextRound, 1300); } };
  }
  function drillToggle() {
    D.running = !D.running;
    $('play').textContent = D.running ? 'Pause' : 'Resume';
    if (D.running) nextRound(); else clearTimeout(D.timer);
  }
  function startDrill() {
    setPlaying(false);
    D.running = true;
    D.count = 0;
    $('play').textContent = 'Pause';
    $('moves').textContent = '';
    buildList();
    nextRound();
  }
  function buildDrillPanel(box) {
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const p = document.createElement('p');
    p.textContent = 'A move appears in big letters. Picture what it does, then the cube shows the answer and the next move comes up. ' +
      (TOUCH ? 'Use Pause and Next to control it.' : 'Space pauses, → skips.');
    wrap.appendChild(p);
    const pick = document.createElement('div');
    pick.className = 'fams';
    for (const f of FAMS) {
      const b = document.createElement('button');
      b.className = 'pill notr' + (f === D.puz ? ' on' : '');
      b.textContent = f;
      b.onclick = () => { D.puz = f; D.text = ''; startDrill(); };
      pick.appendChild(b);
    }
    wrap.appendChild(pick);
    const kinds = DRILL_KINDS[D.puz] || [];
    if (kinds.length > 1) for (const [key, label] of kinds) {
      const l = document.createElement('label'), c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = kindOn(D.puz, key);
      c.onchange = () => { if (D.puz === '3x3') D.groups[key] = c.checked; else (D.kinds = D.kinds || {})[D.puz + '|' + key] = c.checked; };
      l.append(c, label);
      wrap.appendChild(l);
    }
    const l = document.createElement('label'), r = document.createElement('input'), out = document.createElement('span');
    r.type = 'range'; r.min = 1; r.max = 6; r.step = 0.5; r.value = D.wait;
    out.textContent = D.wait + ' s';
    r.oninput = () => { D.wait = parseFloat(r.value); out.textContent = D.wait + ' s'; };
    l.append('Thinking time', r, out);
    wrap.appendChild(l);
    const h = document.createElement('h2');
    h.textContent = 'Cheat sheet';
    const table = document.createElement('table');
    for (const [a, b] of NOTATION[D.puz] || []) {
      const tr = table.insertRow();
      tr.insertCell().textContent = a;
      tr.insertCell().textContent = b;
    }
    wrap.append(h, table);
    box.appendChild(wrap);
  }

  // ---------- free play: turn a puzzle yourself ----------
  const PLAY_PAD = { // the buttons under the picture; a drag on the picture does the same
    '3x3': ['R', 'U', 'F', 'L', 'D', 'B'], '2x2': ['R', 'U', 'F', 'L', 'D', 'B'], '4x4': ['R', 'U', 'F', 'L', 'D', 'B'], '5x5': ['R', 'U', 'F', 'L', 'D', 'B'], '6x6': ['R', 'U', 'F', 'L', 'D', 'B'],
    Pyraminx: ['U', 'L', 'R', 'B'], Skewb: ['R', 'U', 'L', 'B'], Megaminx: ['U', 'F', 'R', 'L', 'BR', 'BL'],
    'Square-1': ['(1,0)', '(0,1)', '(3,0)', '(0,3)', '/'],
  };
  // a button's turn and the same turn the other way: R and R'; on the Square-1 (1,0) and (-1,0), and the slash alone (it is its own way back)
  const padTurns = (k) => (/^\(/.test(k) ? [k, k.replace(/-?\d+/g, (d) => String(-d)).replace(/\b0\b/g, '0')] : k === '/' ? [k] : [k, k + "'"]);
  const PLAY_MORE = { '3x3': ['M', 'E', 'S'], '4x4': ['Rw', 'Uw', 'Fw', 'Lw', 'Dw', 'Bw'], '5x5': ['Rw', 'Uw', 'Fw', 'Lw', 'Dw', 'Bw'], '6x6': ['Rw', 'Uw', 'Fw', 'Lw', 'Dw', 'Bw', '3Rw', '3Uw', '3Fw', '3Lw', '3Dw', '3Bw'], Pyraminx: ['u', 'l', 'r', 'b'], Megaminx: ['D', 'DL', 'DBR', 'DBL', 'DB', 'Bo'] };
  const PLAY_MORE_LABEL = { '3x3': 'Buttons for the middle layers', '4x4': 'Buttons for wide turns', '5x5': 'Buttons for wide turns', '6x6': 'Buttons for wide turns', Pyraminx: 'Buttons for the tips', Megaminx: 'Buttons for the lower faces' };
  const playSize = () => parseInt(F.puz, 10) || 0; // 0: not a cube
  const playRead = (text) => (playSize() ? C.parseAlg(text, playSize()) : Z.parse(F.puz, text));
  const playInv = (mv) => (playSize() ? C.invertMove(mv) : Z.invert(mv));
  const playSolved = () => (S.model ? Z.solved(S.model) : C.looksSolved(S.cubies));
  function playScrambleText() {
    const p = F.puz, n = playSize();
    if (n) return cubeScramble(n, { 2: 11, 3: 20, 4: 40, 5: 60, 6: 80 }[n]);
    if (p === 'Skewb') return simpleScramble('RLUB', 11).join(' ');
    if (p === 'Pyraminx') return simpleScramble('ULRB', 11).concat('ulrb'.split('').map((t) => pick([null, t, t + "'"])).filter(Boolean)).join(' ');
    if (p === 'Square-1') return Z.scramble(p, rnd);
    return Array.from({ length: 7 }, () => Array.from({ length: 10 }, (_, i) => (i % 2 ? 'D' : 'R') + pick(['++', '--'])).join(' ') + ' U' + pick(['', "'"])).join(' ');
  }
  function playFresh() { // a solved puzzle, nothing done yet
    S.anim = null; S.cam = null; F.cur = null;
    F.queue = []; F.hist = []; F.at = []; F.scrText = ''; F.t0 = 0; F.scr = false; F.done = null; F.hits = null;
    clearInterval(F.tick);
    const n = playSize();
    S.cubies = C.solved(n || 3);
    S.model = n ? null : Z.start(F.puz, [], '', false);
    S.moves = []; S.idx = 0;
    document.body.classList.toggle('puz', !n);
    dirty = true;
  }
  function playScramble() {
    playFresh();
    const text = playScrambleText(), moves = playRead(text);
    if (S.model) Z.applyMoves(S.model, moves); else C.applyMoves(S.cubies, moves);
    if (playSolved()) return playScramble(); // a scramble that happens to undo itself (only possible on the small puzzles)
    F.scr = true; F.scrText = text;
    dirty = true;
    paintPad();
  }
  function playTick() {
    const el = $('padtime');
    if (el && F.t0 && !F.done) el.textContent = fmtTime(performance.now() - F.t0);
  }
  function playNext() {
    if (S.anim || !F.queue.length) return;
    const job = F.queue.shift();
    if (S.model && !Z.can(S.model, job.mv)) { // Square-1: a corner sits across the cut, so the slash cannot turn
      F.queue = [];
      toast('Blocked: a corner sits across the cut. Turn the top or the bottom first.');
      paintPad();
      return;
    }
    F.cur = job;
    S.anim = { mv: job.mv, step: 0, start: null, dur: F.queue.length ? 90 : 170, onDone: () => {
      F.cur = null;
      if (!F.on) return;
      if (job.undo) { F.hist.pop(); F.at.pop(); } else { F.hist.push(job.mv); F.at.push(F.t0 ? Math.round(performance.now() - F.t0) : 0); }
      if (F.scr && playSolved()) { // solved after a scramble
        F.done = { n: F.hist.length, ms: F.t0 ? performance.now() - F.t0 : null, moves: F.hist.map((m) => m.text), at: F.at.slice(), scr: F.scrText };
        F.scr = false;
        clearInterval(F.tick);
        F.queue = [];
        toast('Solved!');
        active();
      }
      paintPad();
      playNext();
    } };
    dirty = true;
  }
  function playTurn(mv) {
    if (!mv) return;
    if (F.done) F.done = null; // turning on after a solve: a new round of free turning
    if (F.scr && !F.t0) { // the clock starts with the first turn after a scramble
      F.t0 = performance.now();
      clearInterval(F.tick);
      F.tick = setInterval(playTick, 47);
    }
    F.queue.push({ mv });
    playNext();
    paintPad();
  }
  function playText(text) { try { playTurn(playRead(text)[0]); } catch (e) { /* a letter this puzzle does not have */ } }
  function playUndo() {
    if (F.queue.length) { F.queue.pop(); paintPad(); return; }
    const last = F.cur ? (F.cur.undo ? null : F.cur.mv) : F.hist[F.hist.length - 1]; // a turn still moving is undone right after it
    if (!last) return;
    F.done = null;
    F.queue.push({ mv: playInv(last), undo: true });
    playNext();
  }
  // A drag that starts on a sticker of a cube: the layer through that sticker turns the way the finger moves.
  function cubeDragMove(hit, dx, dy) {
    const n = playSize(), e = (n - 1) / 2, d = hit.d, ax = d >> 1, s = d & 1 ? -1 : 1;
    const nrm = [0, 0, 0]; nrm[ax] = s;
    const u = [0, 0, 0], v = [0, 0, 0]; // the two directions along the sticker, as the picture draws them
    u[(ax + 1) % 3] = 1; v[(ax + 2) % 3] = s;
    const p = hit.pts, su = [p[1][0] - p[0][0], p[1][1] - p[0][1]], sv = [p[3][0] - p[0][0], p[3][1] - p[0][1]];
    const cu = (su[0] * dx + su[1] * dy) / (Math.hypot(...su) || 1), cv = (sv[0] * dx + sv[1] * dy) / (Math.hypot(...sv) || 1);
    const t = Math.abs(cu) >= Math.abs(cv) ? u.map((x) => x * Math.sign(cu)) : v.map((x) => x * Math.sign(cv)); // the way the sticker should go
    const w = [nrm[1] * t[2] - nrm[2] * t[1], nrm[2] * t[0] - nrm[0] * t[2], nrm[0] * t[1] - nrm[1] * t[0]]; // turning axis (right-hand rule)
    const axis = w[0] ? 0 : w[1] ? 1 : 2, q = w[axis], layer = hit.pos[axis];
    const plus = 'RUF'[axis], minus = 'LDB'[axis];
    let name, cw; // cw: the turn direction of the plain letter
    if (Math.abs(layer) === e) { name = layer > 0 ? plus : minus; cw = layer > 0 ? -1 : 1; }
    else if (n === 3) { name = 'MES'[axis]; cw = axis === 2 ? -1 : 1; } // M turns like L, E like D, S like F
    else { name = (e - Math.abs(layer) + 1) + (layer >= 0 ? plus : minus); cw = layer >= 0 ? -1 : 1; } // 2R = the second layer; on a 5x5 the middle layer is 3R, on a 6x6 the third layer is 3R
    return playRead(name + (q === cw ? '' : "'"))[0];
  }
  function playDrag(hit, dx, dy) {
    if (playSize()) return cubeDragMove(hit, dx, dy);
    const all = PLAY_PAD[F.puz].concat(PLAY_MORE[F.puz] || []).map(padTurns).flat();
    return Z.dragMove(S.model, hit.i, dx, dy, cw, ch, { yaw: S.yaw - DEFAULT_VIEW.yaw - 0.45, pitch: S.pitch - DEFAULT_VIEW.pitch + 0.45, zoom: 0.92 }, playRead(all.join(' ')));
  }
  function hitAt(list, x, y) { // the sticker under a point (the last one drawn is on top)
    const inside = (pts) => {
      let sign = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], k = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
        if (k && sign && k !== sign) return false;
        if (k) sign = k;
      }
      return true;
    };
    for (let i = (list || []).length - 1; i >= 0; i--) if (inside(list[i].pts)) return list[i];
    return null;
  }
  const PAD_WORDS = { R: 'Right side up', "R'": 'Right side down', U: 'Top to the left', "U'": 'Top to the right', F: 'Front to the right', "F'": 'Front to the left', L: 'Left side down', "L'": 'Left side up', D: 'Bottom to the right', "D'": 'Bottom to the left', B: 'Back to the left', "B'": 'Back to the right' };
  const MEGA_KEYS = { Q: 'BL', E: 'BR', A: 'DL', C: 'DBR', Z: 'DBL', X: 'DB', B: 'Bo' }; // free play: keys for the Megaminx faces whose names have two letters
  function paintPad() {
    const box = $('pad');
    if (!F.on) { box.textContent = ''; return; }
    box.textContent = '';
    const el = (tag, cls, text, to) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; (to || box).appendChild(x); return x; };
    const info = el('div', 'padinfo');
    if (F.done) {
      const b = el('b', 'padwin', 'Solved!', info);
      b.setAttribute('role', 'status');
      el('span', '', '', info).append(el('span', '', 'Moves'), ' ', el('b', 'notr', String(F.done.n)));
      if (F.done.ms !== null) el('span', '', '', info).append(el('span', '', 'Time'), ' ', el('b', 'notr', fmtTime(F.done.ms)));
      if (F.puz === '3x3' && F.done.ms !== null) { const d = F.done, b = el('button', 'btn', 'Analyse this solve', info); b.onclick = () => analyseSolve(d.scr, d.moves.join(' '), (d.ms / 1000).toFixed(2), d.at); }
    } else {
      el('span', '', '', info).append(el('span', '', 'Moves'), ' ', el('b', 'notr', String(F.hist.length + F.queue.filter((j) => !j.undo).length - F.queue.filter((j) => j.undo).length)));
      if (F.clock) { const t = el('span', '', '', info); t.append(el('span', '', 'Time'), ' '); el('b', 'notr', F.t0 ? fmtTime(performance.now() - F.t0) : '0.00', t).id = 'padtime'; }
      el('small', '', F.scr ? (F.t0 ? 'Solve it!' : 'Scrambled. The clock starts with your first turn.') : TOUCH ? 'Drag a row of the puzzle to turn it.' : 'Drag a row of the puzzle to turn it, or use the letter keys.', info);
    }
    const act = el('div', 'seg');
    el('button', 'btn go', 'Scramble', act).onclick = () => { playScramble(); };
    const un = el('button', 'btn', '↶ Undo', act);
    un.disabled = !F.hist.length && !F.queue.length && !F.cur;
    un.onclick = playUndo;
    el('button', 'btn', '⟲ Reset', act).onclick = () => { playFresh(); paintPad(); };
    const grid = el('div', 'padkeys');
    const keys = PLAY_PAD[F.puz].concat(F.more && PLAY_MORE[F.puz] ? PLAY_MORE[F.puz] : []);
    grid.style.setProperty('--cols', F.puz === 'Square-1' ? 4 : PLAY_PAD[F.puz].length === 4 ? 8 : 6); // a turn and its opposite side by side
    for (const k of keys) for (const t of padTurns(k)) {
      const b = el('button', 'btn notr', t, grid);
      b.title = t;
      if (PAD_WORDS[t] && (F.puz === '3x3' || playSize())) { b.classList.remove('notr'); b.textContent = ''; el('b', 'notr', t, b); el('small', '', PAD_WORDS[t], b); grid.classList.add('worded'); }
      b.onclick = () => playText(t);
    }
  }
  function startPlay() {
    setPlaying(false);
    const want = raw('tt-playpuz');
    if (FAMS.includes(want)) F.puz = want;
    F.clock = raw('tt-playclock') !== 'off';
    $('title').textContent = 'Free play';
    $('group').textContent = F.puz;
    $('tip').textContent = '';
    $('moves').textContent = '';
    $('algs').textContent = '';
    playFresh();
    buildList();
    paintPad();
  }
  function buildPlayPanel(box) {
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const el = (tag, cls, text, to) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; (to || wrap).appendChild(x); return x; };
    el('p', '', TOUCH ? 'Turn the puzzle yourself. Put your finger on a sticker and slide it the way the row should turn. Slide outside the puzzle to look around it.'
      : 'Turn the puzzle yourself. Drag a sticker the way the row should turn. Drag outside the puzzle to look around it.');
    const fams = el('div', 'fams');
    for (const f of FAMS) {
      const b = el('button', 'pill notr' + (f === F.puz ? ' on' : ''), f, fams);
      b.onclick = () => { F.puz = f; F.more = false; keep('tt-playpuz', f); startPlay(); };
    }
    if (PLAY_MORE[F.puz]) {
      const l = el('label'), c = document.createElement('input');
      c.type = 'checkbox'; c.checked = F.more;
      c.onchange = () => { F.more = c.checked; paintPad(); };
      l.append(c, PLAY_MORE_LABEL[F.puz]);
    }
    const l2 = el('label'), c2 = document.createElement('input');
    c2.type = 'checkbox'; c2.checked = F.clock;
    c2.onchange = () => { F.clock = c2.checked; keep('tt-playclock', c2.checked ? '' : 'off'); paintPad(); };
    l2.append(c2, 'Show a clock');
    if (!TOUCH) {
      el('h2', '', 'Keys');
      const keysText = { '3x3': 'R L U D F B M E S', '2x2': 'R L U D F B', '4x4': 'R L U D F B', '5x5': 'R L U D F B', '6x6': 'R L U D F B', Pyraminx: 'U L R B', Skewb: 'R U L B', Megaminx: 'U F R L D', 'Square-1': 'U D /' }[F.puz];
      const p = el('p');
      p.append(el('b', 'notr', keysText), ' ');
      el('span', '', F.puz === 'Square-1' ? 'U turns the top one step, D the bottom one step, / is the slash. Hold Shift for the other way. Backspace undoes the last turn.'
        : "Press a letter to turn that side. Hold Shift for the other way ('). Backspace undoes the last turn.", p);
      if (F.puz === '4x4' || F.puz === '5x5' || F.puz === '6x6') el('p', '', 'Press 2, then a letter: only the second layer of that side turns.' );
      if (F.puz === '5x5' || F.puz === '6x6') el('p', '', 'Press 3, then a letter: only the third layer turns.');
      if (F.puz === 'Pyraminx') el('p', '', 'Press 2, then a letter: only the tip turns.');
      if (F.puz === 'Megaminx') { const q = el('p'); q.append(el('span', '', 'More keys:'), ' ', el('b', 'notr', Object.entries(MEGA_KEYS).map(([k, v]) => k + ' = ' + v).join(', '))); }
    }
    el('h2', '', 'What the letters mean');
    if (F.puz === 'Square-1') el('p', '', '(1,0) turns the top one step clockwise, as seen from above. (0,1) turns the bottom one step clockwise, as seen from below. 3 is a quarter turn, a minus sign turns the other way. / turns the right half half a turn. Step 1 of the Square-1 course shows each move.');
    else el('p', '', F.puz === '3x3' || playSize() ? "R = right, L = left, U = top, D = bottom, F = front, B = back. A letter alone turns that side clockwise, as you look at it; with ' it turns the other way." : 'Each letter turns one part of the puzzle. Step 1 of the course for this puzzle explains the letters.');
    box.appendChild(wrap);
  }

  // ---------- solve analysis: replay a typed 3x3 solve and split it into the CFOP steps ----------
  const COLOUR_WORD = { '#ffd500': 'Yellow', '#f4f4f4': 'White', '#1565d8': 'Blue', '#1faa4b': 'Green', '#d92b2b': 'Red', '#ff8a1c': 'Orange' };
  let anCases = false;
  // parts fetched when first used (tt-load.js): solve analysis, find my case, duel, blindfolded tools. The service worker saves them
  // at install, so they work offline too. ok: the global the part sets; then fn runs (at once if it is there already)
  const withPart = (part, ok, fn) => {
    if (ok()) { fn(); return; }
    (window.TT ? window.TT.need(part) : Promise.reject(new Error('no loader'))).then(() => { if (ok()) fn(); },
      () => toast('This part of the app could not be loaded. Check your internet connection and try again.'));
  };
  const withAnalysis = (fn) => withPart('analyze', () => !!window.SolveAnalysis, fn);
  function anRun(msg) {
    const SA = window.SolveAnalysis;
    if (!anCases) { // the site's own OLL and PLL cases, for naming the case that came up
      const list = (id) => { const s = SETS.find((x) => x.id === id); return s ? s.g.flatMap((g) => g.c.map((k) => ({ name: k.n, alg: k.a[0].m, k, set: s }))) : []; };
      SA.setCases(list('OLL'), list('PLL'));
      anCases = true;
    }
    let ms = null;
    const tm = /^\s*(?:(\d+):)?(\d+(?:[.,]\d+)?)\s*$/.exec(A.time || '');
    if (tm) ms = Math.round(((+tm[1] || 0) * 60 + parseFloat(tm[2].replace(',', '.'))) * 1000);
    else if ((A.time || '').trim()) { if (msg) msg.textContent = 'Write the time like 12.34 or 1:05.20.'; return false; }
    try {
      A.r = SA.analyse(A.scr, A.sol, { total: ms, at: A.at || null });
    } catch (e) {
      A.r = null;
      if (msg) msg.textContent = e.empty ? 'Type the turns of your solution first.' : "I cannot read that. Use letters like R U2 F', separated by spaces.";
      if (msg && e.token) { const b = document.createElement('b'); b.className = 'notr'; b.textContent = '  ' + e.token; msg.appendChild(b); }
      return false;
    }
    if (ms) { A.r.total = ms; A.r.tps = A.r.turns / (ms / 1000); }
    const mv = A.r.moves.slice();
    mv.from = A.r.start; mv.fwd = !A.r.endSolved; // the status line says "Solved" only when it is
    S.moves = mv; S.stopAt = 0;
    setPlaying(false);
    buildChips();
    anMarkChips();
    jumpTo(0);
    return true;
  }
  function anMarkChips() { // the first turn of every step starts a new group in the row of turns
    if (!A.r) return;
    const kids = $('moves').children;
    for (const st of A.r.stages) { const c = kids[st.from]; if (c && st.to > st.from) { c.classList.add('stage'); c.title = st.name; } }
  }
  const anLink = () => {
    const enc = (list) => list.join('_').replace(/'/g, '-');
    return homeLink() + '#solve=' + enc(A.r.scramble) + '~' + enc(A.r.tokens) + (A.r.total ? '~' + Math.round(A.r.total / 10) : '');
  };
  function openSolve() { // a shared link: #solve=<scramble>~<solution>~<time in hundredths>
    const m = /^#solve=([A-Za-z0-9_-]{0,800})~([A-Za-z0-9_-]{1,2000})(?:~(\d{1,7}))?$/.exec(location.hash);
    history.replaceState(history.state, '', location.pathname);
    const dec = (t) => t.replace(/_/g, ' ').replace(/-/g, "'");
    selectSet(ANALYZE);
    if (!m) { toast('This solve link cannot be read.'); return; }
    A.scr = dec(m[1]); A.sol = dec(m[2]); A.time = m[3] ? (m[3] / 100).toFixed(2) : ''; A.at = null;
    withAnalysis(() => { if (anRun(null)) buildList(); else toast('This solve link cannot be read.'); });
  }
  function analyseSolve(scr, sol, time, at) { // from the Timer or Free play
    A.scr = scr || ''; A.sol = sol || ''; A.time = time || ''; A.at = at || null; A.r = null;
    if (S.set !== ANALYZE && !S.page) { A.from = S.set === PLAY ? PLAY : TIMER; A.prevTt = history.state && history.state.tt; } // where "Back" leads
    selectSet(ANALYZE);
    if (A.sol) withAnalysis(() => { anRun(null); buildList(); });
  }
  function startAnalyse() {
    setPlaying(false);
    $('title').textContent = 'Solve analysis';
    $('group').textContent = '3x3';
    $('tip').textContent = '';
    $('algs').textContent = '';
    S.model = null;
    document.body.classList.remove('puz');
    if (A.r) { const mv = A.r.moves.slice(); mv.from = A.r.start; mv.fwd = !A.r.endSolved; S.moves = mv; }
    else { S.moves = []; S.moves.fwd = true; }
    buildChips();
    anMarkChips();
    jumpTo(0);
    buildList();
    if (isPhone() && !A.r) setTimeout(() => setSheet(sheetStops()[2])); // the form needs the panel open
  }
  function buildAnalysePanel(box) {
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const el = (tag, cls, text, to) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; (to || wrap).appendChild(x); return x; };
    { // the way back to the timer (or free play), like "Back to the course"; the browser's Back button does the same
      const to = A.from || TIMER, bar = el('button', 'backbar coursebar anback');
      bar.type = 'button';
      el('b', '', to === PLAY ? '‹ Back to free play' : '‹ Back to the timer', bar);
      bar.onclick = () => {
        const prev = A.prevTt;
        if (A.from && history.state && history.state.pushed && prev && prev.startsWith('s:' + navId(to))) history.back();
        else { setPlaying(false); selectSet(to); }
      };
    }
    el('p', '', 'Type or paste a 3x3 solve: the scramble and the turns you did. The cube replays it and shows how many turns each step of CFOP took.');
    const field = (label, value, rows, ph, set) => {
      const l = el('label', 'anfield'), t = document.createElement(rows ? 'textarea' : 'input');
      l.append(el('span', '', label, l), t);
      if (rows) t.rows = rows; else t.type = 'text';
      t.className = 'notr'; t.value = value; t.placeholder = ph;
      t.autocapitalize = 'off'; t.autocomplete = 'off'; t.spellcheck = false;
      t.oninput = () => set(t.value);
      t.onkeydown = (e) => e.stopPropagation();
      return t;
    };
    const formTop = el('h2', '', A.r ? 'Change the solve' : 'Your solve');
    field('Scramble', A.scr, 2, "D2 F' U2 R' …", (v) => { A.scr = v; A.at = null; });
    field('Your solution', A.sol, 5, "y' R U R' …", (v) => { A.sol = v; A.at = null; });
    const tIn = field('Time in seconds (if you know it)', A.time, 0, '12.34', (v) => { A.time = v; });
    tIn.inputMode = 'decimal';
    el('small', 'anhelp', 'Leave a space between the turns. Notes after // are skipped, so you can write "// cross" at the end of a line.');
    const seg = el('div', 'seg');
    seg.style.margin = '8px 0';
    const msg = el('small', 'anmsg');
    el('button', 'btn go', 'Analyse', seg).onclick = () => withAnalysis(() => { if (anRun(msg)) { buildList(); collapseSheetTo(1); } });
    el('button', 'btn', 'Clear', seg).onclick = () => { A.scr = A.sol = A.time = ''; A.at = null; A.r = null; startAnalyse(); };
    const r = A.r;
    if (!r) { box.appendChild(wrap); return; }
    const res = el('div', 'anres');
    const say = (text, cls) => el('p', cls || '', text, res);
    if (!r.endSolved) say('The cube is not solved at the end. Check that the scramble and the turns are complete and in the right order.', 'anwarn');
    if (!r.colour) say('No cross was finished in this solve, so it cannot be split into the CFOP steps.', 'anwarn');
    else if (!r.cfop && r.endSolved) say('This solve does not follow CFOP: some pairs were built before the cross was finished (as in Roux or a block method). The steps below are only a rough guide.', 'anwarn');
    const tiles = el('div', 'tiles', '', res);
    const tile = (label, value) => { const d = el('div', 'stat', '', tiles); d.append(label); el('b', 'notr', value, d); };
    tile('Turns', String(r.turns));
    if (r.rots) tile('Cube turns (x y z)', String(r.rots));
    if (r.total) tile('Time', fmtTime(r.total));
    if (r.tps) tile('Turns per second', r.tps.toFixed(2));
    if (r.colour) { const word = COLOUR_WORD[(C.SCHEMES[S.scheme] || C.SCHEMES.yellow)[r.colour]]; const d = el('div', 'stat', '', tiles); d.append('Cross colour'); el('b', '', word || r.colour, d); }
    if (r.stages.length) {
      const timed = r.stages.every((s) => s.ms !== undefined), table = el('table', 'times antable', '', res), head = table.insertRow();
      for (const h of ['Step', 'Turns'].concat(timed ? ['Time', 'Turns per second'] : [])) { const th = document.createElement('th'); th.textContent = h; head.appendChild(th); }
      head.appendChild(document.createElement('th'));
      r.stages.forEach((s, k) => {
        const row = table.insertRow(), name = row.insertCell();
        el('b', '', s.name, name);
        const kase = k === 5 ? r.ollCase : k === 6 ? r.pllCase : null;
        if (kase) {
          const line = el('div', 'ancase', '', name);
          if (kase.skip) el('span', '', k === 5 ? 'Skipped: the top was already done' : 'Skipped: only the top layer had to turn', line);
          else if (kase.k) { const b = el('button', 'link notr', kase.name, line); b.title = 'Open this case'; b.onclick = () => { selectSet(kase.set, kase.k.n); showDetail(); }; }
          else el('span', '', k === 5 ? 'Done in more than one algorithm' : 'Not one of the PLL cases (more than one algorithm)', line);
        }
        if (s.moves.length) el('div', 'anmoves notr', s.moves.join(' '), name);
        row.insertCell().textContent = String(s.turns) + (s.rots ? ' + ' + s.rots + ' ↻' : '');
        if (timed) { row.insertCell().textContent = fmtTime(s.ms); row.insertCell().textContent = s.tps ? s.tps.toFixed(1) : '—'; }
        const go = row.insertCell(), b = el('button', '', '▶', go);
        b.title = 'Play this step on the cube';
        b.disabled = !s.moves.length;
        b.onclick = () => { collapseSheet(); jumpTo(s.from); S.stopAt = s.to; setPlaying(true); };
      });
      if (r.stages.length < 7 && r.colour) say('Not every CFOP step was finished, so the list stops early.', 'anwarn');
    }
    if (r.pauses) {
      const p = el('p', '', '', res);
      if (r.pauses.list.length) { p.append(el('span', '', 'Pauses of a second or more:'), ' '); el('b', 'notr', r.pauses.list.length + ' · ' + fmtTime(r.pauses.total) + ' s', p); }
      else p.textContent = 'No pauses of a second or more.';
    }
    for (const t of window.SolveAnalysis.advice(r)) say(t, 'anadvice');
    const seg2 = el('div', 'seg', '', res);
    seg2.style.margin = '8px 0';
    el('button', 'btn', 'Copy link', seg2).onclick = () => {
      const link = anLink();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => window.prompt(tr('Copy this link'), link)); else window.prompt(tr('Copy this link'), link);
    };
    wrap.insertBefore(res, formTop); // the result first, the form to change it below
    box.appendChild(wrap);
  }
  const collapseSheetTo = (i) => { if (isPhone()) setSheet(sheetStops()[i]); };

  // ---------- whole-cube solver ----------
  const colorName = (f) => COLOR_NAMES[C.SCHEMES[S.scheme][f]];
  const nMoves = (n) => (n === 1 ? '1 move' : n + ' moves');

  // 2x2 for the whole-cube solver: 24 stickers. The bottom-back-left corner never moves, so only U, R and F are turned.
  const M2 = (() => {
    const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], FACE = 'RLUDFB', H = 0.5;
    const locs = [], index = new Map();
    for (const x of [-H, H]) for (const y of [-H, H]) for (const z of [-H, H]) for (let d = 0; d < 6; d++) {
      const pos = [x, y, z], axis = d >> 1;
      if (pos[axis] * DIR[d][axis] <= 0) continue; // only the three outside faces of a corner
      index.set(pos.join() + '|' + d, locs.length);
      locs.push({ pos, d });
    }
    const loc = (pos, d) => index.get(pos.join() + '|' + d);
    const SOLVED = locs.map((l) => FACE[l.d]);
    const fixed = (pos) => pos[0] < 0 && pos[1] < 0 && pos[2] < 0;
    const SPIN = { U: [1, (v) => [-v[2], v[1], v[0]]], R: [0, (v) => [v[0], v[2], -v[1]]], F: [2, (v) => [v[1], -v[0], v[2]]] }; // clockwise quarter turns
    const perm = {};
    for (const f of 'URF') {
      const [axis, spin] = SPIN[f];
      perm[f] = locs.map((l, i) => (l.pos[axis] < 0 ? i : loc(spin(l.pos), DIR.findIndex((v) => v.join() === spin(DIR[l.d]).join()))));
    }
    const MOVES = [];
    for (const f of 'URF') for (let t = 1; t <= 3; t++) MOVES.push({ f, t, text: f + ['', '2', "'"][t - 1] });
    const apply = (st, m) => { let s = st; for (let k = 0; k < m.t; k++) { const n = new Array(24); for (let i = 0; i < 24; i++) n[perm[m.f][i]] = s[i]; s = n; } return s; };
    const undo = (m) => MOVES.find((x) => x.f === m.f && x.t === 4 - m.t);
    let table = null; // every position up to 6 turns away from solved -> the turn that led there
    function build() {
      table = new Map([[SOLVED.join(''), null]]);
      let level = [SOLVED];
      for (let depth = 0; depth < 6; depth++) {
        const next = [];
        for (const st of level) for (const m of MOVES) {
          const n = apply(st, m), key = n.join('');
          if (!table.has(key)) { table.set(key, m); next.push(n); }
        }
        level = next;
      }
    }
    function finish(st) { // walk back to solved through the table
      const out = [];
      for (let m = table.get(st.join('')); m; m = table.get(st.join(''))) { out.push(undo(m).text); st = apply(st, undo(m)); }
      return out;
    }
    function solve(st) {
      for (const f of FACE) if (st.filter((v) => v === f).length !== 4) return { error: 'count' };
      if (!table) build();
      let level = [[st, []]];
      const seen = new Set([st.join('')]);
      for (let depth = 0; depth <= 5; depth++) {
        const next = [];
        for (const [s, way] of level) {
          if (table.has(s.join(''))) return { moves: way.concat(finish(s)) };
          if (depth === 5) continue;
          for (const m of MOVES) {
            if (way.length && way[way.length - 1][0] === m.f) continue;
            const n = apply(s, m), key = n.join('');
            if (!seen.has(key)) { seen.add(key); next.push([n, way.concat(m.text)]); }
          }
        }
        level = next;
      }
      return { error: 'unsolvable' };
    }
    return { loc, SOLVED, fixed, solve, apply, MOVES, blank: () => SOLVED.map((f, i) => (fixed(locs[i].pos) ? f : null)) };
  })();
  const xLoc = (pos, d) => (X.size === 2 ? M2.loc(pos, d) : X.size === 4 ? V4.loc(pos, d) : X.size === 5 ? V5.loc(pos, d) : V.loc(pos, d));
  const blankCube = () => (X.size === 2 ? M2.blank() : X.size === 4 ? V4.SOLVED.map(() => null) : X.size === 5 ? V5.SOLVED.map((f, i) => (V5.LOCS[i].p.filter((v) => v === 0).length === 2 ? f : null))
    : V.SOLVED.map((f, i) => (V.LOCS[i].p.filter((v) => v === 0).length === 2 ? f : null))); // only the centres (5x5: the six middle pieces; 2x2: one corner) are known
  // Stickers that can only be one colour are filled in for the user: the third side of a corner, the last piece of a kind,
  // the last colour left. X.man remembers which stickers the user set; everything else is worked out again after each tap.
  const DEDUCE = {};
  function slotsFor(n) {
    if (DEDUCE[n]) return DEDUCE[n];
    const e = (n - 1) / 2, V3 = [], DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (let v = -e; v <= e; v++) V3.push(v);
    const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
    const mm = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
    const QX = [1, 0, 0, 0, 0, -1, 0, 1, 0], QY = [0, 0, 1, 0, 1, 0, -1, 0, 0], rots = [[1, 0, 0, 0, 1, 0, 0, 0, 1]];
    for (let i = 0; i < rots.length; i++) for (const q of [QX, QY]) { const m = mm(q, rots[i]); if (!rots.some((r) => r.join() === m.join())) rots.push(m); }
    const out = [];
    for (const x of V3) for (const y of V3) for (const z of V3) {
      const p = [x, y, z], dirs = [0, 1, 2, 3, 4, 5].filter((d) => p[d >> 1] === e * DIR[d][d >> 1]);
      if (dirs.length < 2) continue; // centres have no partner stickers
      const cands = new Map();
      for (const r of rots) { // the piece that would come from "home" h, turned by r, shows these letters here
        const t = [r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]], h = mul(t, p);
        const cols = dirs.map((d) => 'RLUDFB'[DIR.findIndex((v) => v.join() === mul(t, DIR[d]).join())]);
        cands.set(h.join() + '|' + cols.join(''), { id: h.join(), cols });
      }
      out.push({ p, dirs, cands: [...cands.values()] });
    }
    return (DEDUCE[n] = out);
  }
  function autoFill() {
    if (X.puz) { X.pst = Z.solver(X.puz).deduce(X.pst, X.pman); return; } // each puzzle works out its own pieces
    const n = X.size, full = n * n, slots = slotsFor(n);
    X.st = X.st.map((v, i) => (X.man[i] ? v : null));
    for (let again = true; again;) {
      again = false;
      const left = {}; for (const f of 'RLUDFB') left[f] = full - X.st.filter((v) => v === f).length;
      const now = slots.map((sl) => sl.dirs.map((d) => X.st[xLoc(sl.p, d)]));
      const fits = (sl, i, free) => sl.cands.filter((c) => c.cols.every((f, k) => (now[i][k] ? now[i][k] === f : free && left[f] > 0)));
      const used = new Set();
      slots.forEach((sl, i) => { if (now[i].every(Boolean)) { const c = fits(sl, i, false); if (c.length === 1) used.add(c[0].id); } });
      slots.forEach((sl, i) => {
        if (now[i].every(Boolean)) return;
        const c = fits(sl, i, true).filter((q) => !used.has(q.id));
        if (!c.length) return;
        sl.dirs.forEach((d, k) => { if (!now[i][k] && c.every((q) => q.cols[k] === c[0].cols[k])) { X.st[xLoc(sl.p, d)] = c[0].cols[k]; now[i][k] = c[0].cols[k]; left[c[0].cols[k]]--; again = true; } });
      });
      const open = 'RLUDFB'.split('').filter((f) => full - X.st.filter((v) => v === f).length > 0);
      if (open.length === 1 && X.st.some((v) => !v)) { X.st = X.st.map((v) => v || open[0]); }
    }
  }
  const markManual = () => { if (X.puz) X.pman = X.pst.map(Boolean); else X.man = X.st.map(Boolean); };
  const paintColor = (pos, d) => { const f = X.st[xLoc(pos, d)]; return f ? C.SCHEMES[S.scheme][f] : null; };
  const resetPaint = () => { if (X.puz) { const z = Z.solver(X.puz); X.pst = new Array(z.size).fill(null); X.pcolor = z.colours[0]; } else X.st = blankCube(); markManual(); };
  function paintAt(hit) {
    if (X.puz) {
      const z = Z.solver(X.puz), used = (c) => X.pst.filter((v) => v === c).length;
      const offP = X.pman[hit.i] && X.pst[hit.i] === X.pcolor, was = [X.pst[hit.i], X.pman[hit.i]];
      X.pst[hit.i] = offP ? null : X.pcolor; X.pman[hit.i] = !offP;
      X.bad = '';
      if (X.check) X.check.locs.delete(hit.i);
      if (!offP && !z.possible(X.pst.map((v, i) => (X.pman[i] ? v : null)))) { // no real piece looks like this: the tap is not taken
        X.pst[hit.i] = was[0]; X.pman[hit.i] = was[1];
        X.bad = 'These colours do not fit together on any piece. Pick another colour.';
      }
      autoFill();
      X.msg = '';
      if (used(X.pcolor) >= z.per) X.pcolor = z.colours.find((c) => used(c) < z.per) || X.pcolor;
      dirty = true;
      showFull();
      return;
    }
    if (X.size === 2 ? M2.fixed(hit.pos) : (X.size === 3 || X.size === 5) && hit.pos.filter((v) => v === 0).length === 2) return; // centres (5x5: the middle pieces; 2x2: the starting corner) are fixed
    const i = xLoc(hit.pos, hit.d), full = X.size * X.size;
    const off = X.man[i] && X.st[i] === X.color, was = [X.st[i], X.man[i]];
    X.st[i] = off ? null : X.color; X.man[i] = !off;
    X.bad = '';
    if (!off) { // no real piece looks like this, or the piece is on the cube already: the tap is not taken
      const slots = slotsFor(X.size), set = (sl) => sl.dirs.map((d) => { const j = xLoc(sl.p, d); return X.man[j] ? X.st[j] : null; });
      const fit = (sl) => { const m = set(sl); return sl.cands.filter((c) => c.cols.every((f, k) => !m[k] || m[k] === f)); };
      const mine = slots.find((sl) => sl.dirs.some((d) => xLoc(sl.p, d) === i));
      if (mine) {
        const m = set(mine), c = fit(mine), names = m.filter(Boolean).map(colorName).join(' / ');
        const whole = (sl) => set(sl).every(Boolean), one = c.length && c.every((q) => q.id === c[0].id);
        if (!c.length) X.bad = 'No piece has the colours ' + names + '. Pick another colour.';
        else if ((X.size < 4 || (X.size === 5 && !mine.p.some((v) => Math.abs(v) === 1))) && whole(mine) && one && slots.some((sl) => sl !== mine && whole(sl) && fit(sl).some((q) => q.id === c[0].id))) X.bad = 'The piece ' + names + ' is already on the cube. Pick another colour.';
        if (X.bad) { X.st[i] = was[0]; X.man[i] = was[1]; }
      }
    }
    if (!X.bad && X.check) X.check.locs.delete(i);
    autoFill();
    X.msg = '';
    const used = (f) => X.st.filter((v) => v === f).length;
    if (!X.bad && used(X.color) >= full) X.color = 'UFRBLD'.split('').find((f) => used(f) < full) || X.color; // colour finished: go on to the next
    dirty = true;
    showFull();
  }
  function fullError(r) {
    const pair = (faces) => faces.split('').map(colorName).join(' / ');
    if (r.type === 'empty') return 'Some stickers are still grey.';
    if (r.type === 'piece') return 'There is a piece with the colours ' + pair(r.faces) + '. No such piece exists — check those stickers.';
    if (r.type === 'twice') return 'The piece ' + pair(r.faces) + ' appears twice. Check those stickers.';
    return ['This cube cannot be solved as entered. Please check the colours.',
      'A corner has its three colours in an order that does not exist on a real cube. Check the corner stickers.',
      'This cube cannot be solved as entered. Please check the colours of the edges.',
      'The colours are possible, but one edge is flipped — this cube cannot be solved by turning. Check the stickers again. If they are right, an edge piece was put in the wrong way round: pop it out and flip it.',
      'The colours are possible, but one corner is twisted — this cube cannot be solved by turning. Check the stickers again. If they are right, twist that corner in place by hand.',
      'The colours are possible, but two pieces are swapped — this cube cannot be solved by turning. Check the stickers again. If they are right, the cube was put together wrongly.',
      'The colours are possible, but two pieces are swapped — this cube cannot be solved by turning. Check the stickers again. If they are right, the cube was put together wrongly.'][r.error];
  }
  function fullSolve() {
    if (X.puz === 'Megaminx') {
      const r = Z.solver(X.puz).solve(X.pst), e = r.error && r.error.type, names = () => r.error.colours.map((c) => COLOR_NAMES[c]).join(' / ');
      X.msg = !e ? (r.steps.length ? '' : 'This puzzle is already solved.')
        : e === 'centres' ? 'The twelve centres must have twelve different colours. Check the centres.'
        : e === 'count' ? 'Every colour must appear exactly 11 times. Check the stickers.'
        : e === 'piece' ? 'There is a piece with the colours ' + names() + '. No such piece exists — check those stickers.'
        : e === 'twice' ? 'The piece ' + names() + ' appears twice. Check those stickers.'
        : e === 'flip' ? 'The colours are possible, but one edge is flipped — this puzzle cannot be solved by turning. Check the stickers again. If they are right, an edge piece was put in the wrong way round: pop it out and flip it.'
        : e === 'twist' ? 'The colours are possible, but one corner is twisted — this puzzle cannot be solved by turning. Check the stickers again. If they are right, twist that corner in place by hand.'
        : e === 'swap' ? 'The colours are possible, but two pieces are swapped — this puzzle cannot be solved by turning. Check the stickers again. If they are right, the puzzle was put together wrongly.'
        : 'This puzzle cannot be solved as entered. Please check the colours.';
      if (!X.msg) X.result = r.steps;
      showFull();
      return;
    }
    if (X.puz) {
      const r = Z.solver(X.puz).solve(X.pst);
      X.msg = r.error === 'empty' ? 'Some stickers are still grey.' : r.error === 'count' ? 'Every colour must appear exactly ' + Z.solver(X.puz).per + ' times. Check the stickers.'
        : r.error === 'tip' ? 'One of the small tips has colours that do not fit its corner. Check the tips.'
        : r.error ? 'This puzzle cannot be solved as entered. Please check the colours.'
        : !r.moves.length && !r.tips.length ? 'This puzzle is already solved.' : '';
      if (!X.msg) {
        X.result = [];
        if (r.tips.length) X.result.push({ name: 'The tips', moves: r.tips.join(' '), how: '' });
        if (r.moves.length) X.result.push({ name: 'Shortest solution', moves: r.moves.join(' '), how: '' });
      }
      showFull();
      return;
    }
    if (X.size === 2) {
      const r2 = M2.solve(X.st);
      X.msg = r2.error === 'count' ? 'Every colour must appear exactly 4 times. Check the stickers.'
        : r2.error ? 'This 2x2 cannot be solved as entered. A sticker is wrong, or one corner of your cube is twisted.'
        : !r2.moves.length ? 'This cube is already solved.' : '';
      if (!X.msg) X.result = [{ name: 'Shortest solution', moves: r2.moves.join(' '), how: '' }];
      showFull();
      return;
    }
    if (X.size === 5) {
      const r5 = V5.solve(X.st), e5 = r5.error;
      X.msg = !e5 ? (r5.steps.length ? '' : 'This cube is already solved.')
        : e5.type === 'count' ? 'Every colour must appear exactly 25 times. Check the stickers.'
        : e5.type === 'centres' ? 'The six middle stickers of the sides must have six different colours, placed as on a real cube. Check the centres.'
        : e5.type === 'centrecount' ? 'The centre stickers do not add up: around each middle sticker, every colour must appear four times in the corners of the centre and four times next to the middle sticker, counted over all six sides. Check the centres.'
        : e5.type === 'twist' ? 'The colours are possible, but one corner is twisted — this cube cannot be solved by turning. Check the stickers again. If they are right, twist that corner in place by hand.'
        : e5.type === 'stuck' ? 'This cube cannot be solved as entered. Please check the colours.' : fullError(e5);
      if (!X.msg) X.result = r5.steps;
      showFull();
      return;
    }
    if (X.size === 4) {
      const r4 = V4.solve(X.st), e4 = r4.error;
      X.msg = !e4 ? (r4.steps.length ? '' : 'This cube is already solved.')
        : e4.type === 'count' ? 'Every colour must appear exactly 16 times. Check the stickers.'
        : e4.type === 'twist' ? 'The colours are possible, but one corner is twisted — this cube cannot be solved by turning. Check the stickers again. If they are right, twist that corner in place by hand.'
        : e4.type === 'stuck' ? 'This cube cannot be solved as entered. Please check the colours.' : fullError(e4);
      if (!X.msg) X.result = r4.steps;
      showFull();
      return;
    }
    const bad = V.check(X.st);
    if (bad) { X.msg = fullError(bad); showFull(); return; }
    const r = V.solve(X.st);
    if (r.error !== undefined) { X.msg = fullError(r); showFull(); return; }
    if (!r.steps.length) { X.msg = 'This cube is already solved.'; showFull(); return; }
    X.msg = '';
    X.result = r.steps;
    showFull();
  }
  function showFull() {
    if (window.TT && !window.Solver4) window.TT.need('solve').catch(() => { /* fetched again when a 4x4 or 5x5 is chosen */ });
    const freshResult = !!X.result && !X.hadResult; X.hadResult = !!X.result;
    if (freshResult && isPhone()) setSheet(sheetStops()[0]); // a new solution: the panel goes down so the steps and the buttons have room
    setPlaying(false);
    S.kase = null;
    $('tip').textContent = '';
    $('train').textContent = '';
    const box = $('algs');
    box.textContent = '';
    $('scanbtn').style.display = X.result ? 'none' : '';
    if (!X.result) {
      document.body.classList.add('asking');
      S.moves = []; S.idx = 0; S.anim = null;
      $('moves').textContent = '';
      document.body.classList.toggle('puz', !!X.puz);
      $('title').textContent = X.puz ? 'Enter your puzzle' : 'Enter your cube';
      const left = (X.puz ? X.pst : X.st).filter((v) => !v).length;
      $('group').classList.toggle('warn', !!X.bad);
      $('group').textContent = X.bad ? X.bad : left ? left + (X.puz ? ' stickers to go · drag the puzzle to turn it' : ' stickers to go · drag the cube to turn it') : 'All stickers set — press Solve';
      for (const n of FIND.set ? [] : [3, 2, 4, 5]) { // which cube: the choice sits right under the picture (not while finding a 3x3 case)
        const b = document.createElement('button');
        b.className = 'btn notr' + (!X.puz && X.size === n ? ' on' : '');
        b.textContent = n + 'x' + n;
        b.onclick = () => need(n > 3 ? 'solve' : 'none').then(() => { X.puz = null; X.size = n; X.st = blankCube(); markManual(); X.msg = ''; X.color = 'U'; S.yaw = DEFAULT_VIEW.yaw; S.pitch = DEFAULT_VIEW.pitch; showFull(); }, () => toast('This part could not be loaded. Check your internet connection and try again.'));
        $('train').appendChild(b);
      }
      for (const name of FIND.set ? [] : ['Pyraminx', 'Skewb', 'Megaminx']) {
        const b = document.createElement('button');
        b.className = 'btn notr' + (X.puz === name ? ' on' : '');
        b.textContent = name;
        b.onclick = () => need(name === 'Megaminx' ? 'solve' : 'none').then(() => { X.puz = name; resetPaint(); X.msg = ''; S.yaw = DEFAULT_VIEW.yaw; S.pitch = DEFAULT_VIEW.pitch; showFull(); }, () => toast('This part could not be loaded. Check your internet connection and try again.'));
        $('train').appendChild(b);
      }
      dirty = true;
      buildList();
      return;
    }
    document.body.classList.remove('asking');
    const all = X.result.map((s) => s.moves).join(' ');
    const readMoves = (text) => (X.puz ? Z.parse(X.puz, text) : C.parseAlg(text, X.size));
    S.moves = readMoves(all);
    if (X.puz) { S.moves.puz = X.puz; S.moves.paint = X.pst.slice(); }
    $('title').textContent = 'Solution · ' + nMoves(S.moves.length);
    $('group').textContent = X.puz === 'Megaminx' ? tapWord('Step by step, in the same order as the Megaminx course. Tap a step to jump to it.') : X.puz || X.size === 2 ? 'The fewest moves possible.' : X.size === 4 ? tapWord('The way the 4x4 course teaches it. Tap a step to jump to it.') : X.size === 5 ? tapWord('The way the 5x5 course teaches it. Tap a step to jump to it.') : tapWord('The beginner method, step by step. Tap a step to jump to it.');
    X.from = [];
    let n = 0;
    for (const s of X.result) {
      const row = document.createElement('div'), small = document.createElement('small'), start = n;
      row.className = 'alg';
      small.textContent = s.name;
      row.append(s.moves, small);
      row.onclick = () => { setPlaying(false); jumpTo(start); };
      box.appendChild(row);
      X.from.push(n);
      n += readMoves(s.moves).length;
    }
    buildChips();
    jumpTo(0);
    buildList();
  }
  // A typed scramble as stickers. 2x2: the scramble may turn any side; the cube is then turned as a whole so that the
  // bottom-back-left corner is in its place, as the colour entry expects.
  function typed2x2(text) {
    const moves = C.parseAlg(text, 2), H = 0.5;
    for (const a of ['', 'x', 'x2', "x'", 'z', "z'"]) for (const b of ['', 'y', 'y2', "y'"]) {
      const c = C.solved(2);
      C.applyMoves(c, moves);
      if (a || b) C.applyMoves(c, C.parseAlg((a + ' ' + b).trim(), 2));
      const at = (d) => C.facelet(c, [-H, -H, -H], d, 'full');
      if (at(1) !== 'L' || at(3) !== 'D' || at(5) !== 'B') continue;
      const st = new Array(24).fill(null);
      for (const x of [-H, H]) for (const y of [-H, H]) for (const z of [-H, H]) for (let d = 0; d < 6; d++) {
        const i = M2.loc([x, y, z], d);
        if (i !== undefined) st[i] = C.facelet(c, [x, y, z], d, 'full');
      }
      return st;
    }
    throw new Error('no fit');
  }
  // Pyraminx, Skewb, Megaminx: the moves on the solved picture model, then each sticker read back into its place
  function typedPuzzle(name, text) {
    if (name === 'Megaminx') text = text.replace(/(\+\+|--|'|U)(?=[RD](\+\+|--))/g, '$1 '); // lines pasted from the timer can arrive glued together
    const T = Z._test, home = T.MODEL[name]().st.map((s) => T.mid(s.p)), m = Z.start(name, [], '', false);
    Z.parse(name, text).forEach((mv) => Z.applyMove(m, mv));
    const out = new Array(home.length).fill(null);
    for (const s of m.st) {
      const c = T.mid(s.p);
      let best = 0, d = Infinity;
      home.forEach((h, i) => { const e = Math.abs(h[0] - c[0]) + Math.abs(h[1] - c[1]) + Math.abs(h[2] - c[2]); if (e < d) { d = e; best = i; } });
      out[best] = s.c;
    }
    if (out.some((v) => !v)) throw new Error('no fit');
    return out;
  }
  function startFull() {
    if (!X.st) X.st = blankCube();
    if (!X.man || X.man.length !== X.st.length) markManual();
    if (isPhone()) { setSheet(X.result ? sheetStops()[0] : FULL_SHEET()); fullRaised = true; } // entering colours: the palette and Solve fit in the panel
    showFull();
  }
  function buildFullPanel(box) {
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; wrap.appendChild(e); return e; };
    const backRow = () => { // the way back sits first, so it shows in the closed panel on a phone; the same words for every puzzle
      const row = el('div', 'seg back');
      const a = document.createElement('button'), b = document.createElement('button');
      a.className = 'btn'; a.textContent = '← Enter another puzzle';
      a.onclick = () => { X.result = null; resetPaint(); showFull(); };
      b.className = 'btn'; b.textContent = 'Change the colours';
      b.onclick = () => { X.result = null; showFull(); };
      row.append(a, b);
    };
    const typedRow = () => { // every puzzle: a scramble typed or pasted from the timer sets all stickers at once
      el('h2', '', 'Or type a scramble');
      const line = el('div', 'seg'), inp = document.createElement('input'), use = document.createElement('button');
      inp.type = 'text'; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
      inp.placeholder = X.puz === 'Megaminx' ? "e.g. R++ D-- R-- D++ U'" : X.puz === 'Pyraminx' ? "e.g. U L' R B' u l'" : X.puz === 'Skewb' ? "e.g. R U' L B' R'"
        : X.size === 2 ? "e.g. R U2 F' R U'" : X.size === 4 || X.size === 5 ? "e.g. Rw U2 F' L Uw'" : "e.g. R U F' L2 D B";
      use.className = 'btn'; use.textContent = 'Use';
      const fill = () => {
        const text = inp.value.replace(/[’`]/g, "'");
        if (!text.trim()) { X.msg = 'Type or paste a scramble first.'; showFull(); return; }
        try {
          if (!X.puz && /[RLUDFBrludfbMESxyz]w?[013-9]/.test(text)) throw new Error('turn count'); // only 2 may follow a letter: F3 is not a turn
          if (X.puz) X.pst = typedPuzzle(X.puz, text); else X.st = X.size === 2 ? typed2x2(text) : X.size === 4 ? V4.fromMoves(text) : X.size === 5 ? V5.fromMoves(text) : V.fromMoves(text);
          markManual(); X.msg = '';
        } catch (e) { X.msg = X.puz || X.size !== 3 ? 'I cannot read that. Use the letters of this puzzle, separated by spaces.' : 'I cannot read that scramble. Use letters like R U2 F\', separated by spaces.'; }
        showFull();
      };
      use.onclick = fill;
      inp.onkeydown = (e) => { e.stopPropagation(); if (e.code === 'Enter') fill(); };
      line.append(inp, use);
      el('p', '', X.puz ? 'A scramble is applied to a solved puzzle held like the picture.' : 'A scramble is applied to a solved cube held the same way.');
    };
    if (X.result && X.puz === 'Megaminx') {
      backRow();
      el('p', '', 'Your Megaminx, solved step by step: the bottom face first, then upwards ring by ring, the top face last. Press Play, or go move by move with Next and copy each turn.');
      X.result.forEach((s, i) => {
        const b = el('button', 'btn edge'), t = document.createElement('span'), m = document.createElement('small');
        t.textContent = s.name;
        m.textContent = nMoves(Z.parse('Megaminx', s.moves).length);
        b.append(t, m);
        b.title = s.how;
        b.onclick = () => { setPlaying(false); jumpTo(X.from[i]); collapseSheet(); };
      });
      el('p', '', 'The letters: U is the top, F the front, R the upper right, L the upper left, BR and BL the two upper faces at the back. D is the lower right, DL the lower left, DBR, DBL and DB the lower faces at the back, Bo the bottom. A 2 after a letter means: turn twice.');
      el('p', '', 'When a turn is on a side you cannot see, the picture turns to show it. Look at the colours of the centres to find that side on your puzzle.');
      el('p', '', 'This is not the shortest solution — it is one you can follow step by step. Its moves can be different from the course.');
      box.appendChild(wrap);
      return;
    }
    if (X.result && X.puz) {
      backRow();
      el('p', '', 'The shortest way to solve your puzzle. Press Play, or go move by move with Next and copy each turn. Hold the puzzle exactly as you entered it and do not turn the whole puzzle while you follow.');
      box.appendChild(wrap);
      return;
    }
    if (X.result && X.size === 2) {
      backRow();
      el('p', '', 'The shortest way to solve your 2x2. Press Play, or go move by move with Next and copy each turn on your cube. Hold it exactly as you entered it and do not turn the whole cube while you follow.');
      box.appendChild(wrap);
      return;
    }
    if (X.result) {
      backRow();
      if (X.size === 4) el('p', '', 'Your 4x4, solved the way the 4x4 course teaches it: centres, edge pairs, then like a 3x3. Press Play, or go move by move with Next and copy each turn on your cube. Hold it exactly as you entered it and do not turn the whole cube while you follow.');
      else if (X.size === 5) {
        el('p', '', 'Your 5x5, solved the way the 5x5 course teaches it: the centres, the edges, then like a 3x3. Press Play, or go move by move with Next and copy each turn on your cube. Hold it exactly as you entered it and do not turn the whole cube while you follow.');
        if (X.result.some((s) => /edge fix/.test(s.name))) el('p', '', 'The edge fix for the last edge has one x in it: there, turn the whole cube in the direction of R, as the picture shows. At the end of the fix the cube is held the way it was before.');
      }
      else el('p', '', 'Your cube, solved the way the beginner course teaches it. Press Play, or go move by move with Next and copy each turn on your cube. Hold it as shown: ' + colorName('U') + ' centre on top, ' + colorName('F') + ' centre facing you — and do not turn the whole cube while you follow.');
      if (X.size === 3) el('p', '', 'The step numbers are those of the Beginner course. Step 1 there is getting to know the cube, without moves, so the list starts at Step 2.');
      X.result.forEach((s, i) => {
        const b = el('button', 'btn edge'), t = document.createElement('span'), m = document.createElement('small');
        t.textContent = s.name;
        m.textContent = nMoves(C.parseAlg(s.moves, X.size).length);
        b.append(t, m);
        b.title = s.how;
        b.onclick = () => { setPlaying(false); jumpTo(X.from[i]); collapseSheet(); };
      });
      el('p', '', X.size === 4 ? 'This is not the shortest solution — it is the one you can learn. Each step is explained in the 4x4 course.' : X.size === 5 ? 'This is not the shortest solution — it is the one you can learn. Each step is explained in the 5x5 course.' : 'This is not the shortest solution — it is the one you can learn. Each step is explained in the Beginner course.');
      box.appendChild(wrap);
      return;
    }
    const pal = el('div', 'palette');
    if (X.puz) {
      const z = Z.solver(X.puz);
      for (const c of z.colours) {
        const b = document.createElement('button'), i = document.createElement('i'), n = document.createElement('small');
        b.className = 'btn edge' + (X.pcolor === c ? ' on' : '');
        i.style.background = c;
        n.textContent = X.pst.filter((v) => v === c).length + ' / ' + z.per;
        b.append(i, COLOR_NAMES[c], n);
        b.onclick = () => { X.pcolor = c; buildList(); };
        pal.appendChild(b);
      }
      const row = el('div', 'seg act'), go = document.createElement('button'), clear = document.createElement('button');
      go.className = 'btn go'; go.textContent = 'Solve';
      go.disabled = X.pst.some((v) => !v);
      go.onclick = fullSolve;
      clear.className = 'btn'; clear.textContent = 'Clear';
      clear.onclick = () => { resetPaint(); X.msg = ''; showFull(); };
      row.append(go, clear);
      if (X.msg) el('p', 'warn', X.msg);
      el('p', '', tapWord('Hold your puzzle any way you like and keep it that way. Pick a colour, then tap every sticker of that colour. Drag the puzzle to see the other sides. Tap a sticker again to clear it.'));
      if (X.puz === 'Megaminx') { el('p', '', 'Start with the twelve centres. After that, stickers that can only be one colour fill themselves in.'); el('p', '', 'The face on top is solved last.'); }
      else if (X.puz === 'Pyraminx') el('p', '', 'The small tips count too: colour all three sides of each tip.');
      if (X.puz !== 'Megaminx') el('p', '', 'Stickers that can only be one colour fill themselves in.');
      else el('p', '', 'The solution uses the official letters, the same ones as the scrambles in the timer.');
      typedRow();
      box.appendChild(wrap);
      return;
    }
    if (FIND.set && X.size === 3) findHead(el); // Find my case: the same colour entry, opened from a set page
    for (const f of 'UFRBLD') {
      const b = document.createElement('button'), i = document.createElement('i'), n = document.createElement('small');
      b.className = 'btn edge' + (X.color === f ? ' on' : '');
      i.style.background = C.SCHEMES[S.scheme][f];
      n.textContent = X.st.filter((v) => v === f).length + ' / ' + X.size * X.size;
      b.append(i, colorName(f), n);
      b.onclick = () => { X.color = f; buildList(); };
      pal.appendChild(b);
    }
    const row = el('div', 'seg act');
    const go = document.createElement('button'), clear = document.createElement('button');
    go.className = 'btn go'; go.textContent = FIND.set && X.size === 3 ? 'Find my case' : 'Solve';
    go.disabled = X.st.some((v) => !v);
    go.onclick = FIND.set && X.size === 3 ? findNow : fullSolve;
    clear.className = 'btn'; clear.textContent = 'Clear';
    clear.onclick = () => { X.st = blankCube(); markManual(); X.msg = ''; showFull(); };
    row.append(go, clear);
    if (X.msg) el('p', 'warn', X.msg);
    if (X.size === 5) {
      el('p', '', tapWord('Hold your 5x5 like the picture: ' + colorName('U') + ' middle piece on top, ' + colorName('F') + ' middle piece facing you. The six middle pieces are already filled in. Pick a colour, then tap every sticker of that colour. Drag the cube to see the other sides. Tap a sticker again to clear it.'));
      el('p', '', 'Stickers that can only be one colour fill themselves in. With 150 stickers, the camera scan or a typed scramble is quicker: scan one side at a time, then check and correct.');
      typedRow();
      box.appendChild(wrap);
      return;
    }
    if (X.size === 4) {
      el('p', '', tapWord('Hold your 4x4 any way you like and keep it that way. Pick a colour, then tap every sticker of that colour. Drag the cube to see the other sides. Tap a sticker again to clear it.'));
      el('p', '', 'Stickers that can only be one colour fill themselves in.');
      typedRow();
      box.appendChild(wrap);
      return;
    }
    if (X.size === 2) {
      el('p', '', 'Find the corner with the colours ' + colorName('D') + ', ' + colorName('B') + ' and ' + colorName('L') + ' on your 2x2. Hold it at the bottom back left with ' + colorName('D') + ' facing down, like the coloured corner in the picture (drag the cube to see it). Then pick a colour and tap every sticker of that colour.');
      typedRow();
      box.appendChild(wrap);
      return;
    }
    el('p', '', 'Hold your cube like the picture: ' + colorName('U') + ' centre on top, ' + colorName('F') + ' centre facing you. Pick a colour, then tap every sticker of that colour. Drag the cube to see the other sides. Tap a sticker again to clear it.');
    el('p', '', 'Stickers that can only be one colour fill themselves in.');
    typedRow();
    box.appendChild(wrap);
  }

  // ---------- find my case ----------
  // On a 3x3 set page: the learner scans or enters their cube (the colour entry of the Solve tab), findcase.js names the case of
  // this set it shows, or says why none fits. FIND.set: the set the colour entry is open for; FIND.res: the answer shown on the set page.
  let FC = window.FindCase || null; // fetched when "Find my case" is first used (withPart)
  // Find my case: for cases whose picture greys the pieces that do not matter, one line under the answer says so and what comes next
  const GREY_NOTE = {
    eoll: 'Only the edges count now. The corners on your cube may look different from the picture: that is fine. Do the moves, then scan again to find your corner case.',
    cll: 'Only the corners count now. The grey sides of the edges may look different on your cube: that is fine. Do the moves, then scan again to find your edge case.',
    cmllo: 'Only which way the corners face counts now. Grey stickers may look different on your cube: that is fine. Do the moves, then scan again to place the corners.',
    els: 'Grey stickers do not count now and may look different on your cube: that is fine. Do the moves, then scan again for the last corner.',
  };
  function ownTop(x) { // the top of the entered cube, held as the answer says (before the turn of the top), drawn like the case picture
    const fig = document.createElement('figure'), cv = document.createElement('canvas'), cap = document.createElement('figcaption'), px = 80, dpr = window.devicePixelRatio || 1;
    fig.className = 'owntop';
    cv.width = cv.height = Math.round(px * dpr); cv.style.width = cv.style.height = px + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const held = x.held, V = window.Solver;
    try { C.drawTop(c, px, px, null, { scheme: S.scheme, at: (cs, p, d) => held[V.loc(p, d)] }); } catch (e) { /* nothing to draw */ }
    cap.textContent = 'Your cube';
    fig.append(cv, cap);
    return fig;
  }
  const FIND = { set: null, res: null, going: false };
  const fillIn = (text, ...parts) => tr(text).replace(/\{(\d)\}/g, (m, i) => parts[i - 1]); // a sentence with changing parts, translated
  // the sets findcase.js knows (its CFG; test/findcase-test.js checks this list), so the button shows before findcase.js is fetched
  const FIND_SETS = ['F2L', 'Advanced-F2L', 'Expert-F2L', 'OLL', 'OH-OLL', '2-Look-OLL', 'OCLL', 'PLL', 'OH-PLL', '2-Look-PLL', 'Winter-Variation', 'Summer-Variation', 'VLS', 'VHLS', 'ZBLS', 'CLS', 'ELS', 'TSLE', 'TTLL', 'COLL', 'COLL-OH', 'OLLCP', 'ZBLL', '2GLL', 'ELL', 'OELLCP', 'CMLL', 'CMLL-OH', '2-Look-CMLL', 'SBLS'];
  const findOk = (set) => !!(ALGSETS.includes(set) && FIND_SETS.includes(set.id));
  function startFind(set) {
    FIND.set = set; FIND.res = null; FIND.going = true;
    X.puz = null; X.size = 3; X.result = null; X.msg = '';
    if (!X.st || X.st.length !== 54) { X.st = blankCube(); markManual(); }
    selectSet(FULL);
  }
  function findHead(el) { // the top of the colour entry while it is open for a set
    const set = FIND.set;
    $('title').textContent = 'Find my case · ' + set.n;
    const row = el('div', 'seg back'), back = document.createElement('button'), scan = document.createElement('button');
    back.className = 'btn'; back.textContent = '← Back to the set';
    back.onclick = () => { FIND.set = null; selectSet(set); };
    scan.className = 'btn'; scan.textContent = 'Scan with the camera';
    scan.onclick = scanStart;
    row.append(back, scan);
    el('p', '', tapWord('Scan your cube with the camera, or tap its colours on the picture. Then press Find my case.'));
    if (/^Scanned\./.test(X.msg)) X.msg = tapWord(/ring/.test(X.msg) ? RING_FIND : 'Scanned. Check every side against your cube and tap a sticker to correct it. Then press Find my case.');
  }
  function findNow() { // the same checks as Solve, then the answer on the set page
    const set = FIND.set, bad = V.check(X.st);
    if (bad) { X.msg = fullError(bad); showFull(); return; }
    const r = V.solve(X.st);
    if (r.error !== undefined) { X.msg = fullError(r); showFull(); return; }
    openFind(set);
  }
  function openFind(set) { // show the answer for this set (also used for "Show it in" another set)
    if (!FC) { withPart('findcase', () => !!window.FindCase, () => { FC = window.FindCase; openFind(set); }); return; }
    FIND.set = null;
    FIND.res = { set, r: FC.explain(set, X.st.slice(), ALGSETS) };
    selectSet(set);
    const r = FIND.res.r, first = r.kind === 'found' && r.results.find((x) => !x.alt); // the big cube shows the case that was found, not the first case of the set
    if (first) { const cv = [...document.querySelectorAll('.findrow canvas')].find((x) => x._kase === first.k); selectCase(first.k, first.g, cv ? cv.parentNode : null); }
    $('list').scrollTop = 0;
    if (isPhone()) setSheet(sheetStops()[2]);
  }
  const findGo = (id) => [...SETS, ...COURSES].find((x) => (x.id || 'Beginner') === id);
  const NEED_TEXT = {
    cross: 'This set starts when the cross is solved. Your cube is not there yet.',
    f2l1: 'This set is for the last pair: the cross and three F2L pairs must already be solved. Your cube is not there yet.',
    f2l: 'This set starts when the first two layers (F2L) are solved. Your cube is not there yet.',
    eo: 'This set starts when the first two layers are solved and the edges on top face up. Your cube is not there yet.',
    oll: 'This set starts when the first two layers are solved and the top is one colour. Your cube is not there yet.',
    coll: 'This set starts when only the edges of the top layer are left. Your cube is not there yet.',
    fb: 'This set starts when the first Roux block is built. Your cube is not there yet.',
    sb: 'This set starts when both Roux blocks are built. Your cube is not there yet.',
  };
  const STEP_GO = { cross: 'SOLVER', f2l1: 'F2L', f2l: 'F2L', eo: '2-Look-OLL', oll: 'OLL', coll: 'COLL', fb: 'Roux', sb: 'SBLS', cmll: 'CMLL' };
  function findBox(box) { // the answer, above the cases of the set
    const { set, r } = FIND.res, wrap = document.createElement('div');
    wrap.className = 'lesson findres';
    const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; wrap.appendChild(e); return e; };
    const btns = add('div', 'seg findbtns');
    const button = (label, go, own) => { const b = document.createElement('button'); b.className = 'btn' + (own ? ' notr' : ''); b.textContent = label; b.onclick = go; btns.appendChild(b); return b; };
    const toSet = (id, label) => { // "Go to F2L": a set with Find opens with the answer for the same cube, anything else just opens
      const to = id === 'SOLVER' ? SOLVER : findGo(id);
      if (!to) return;
      button(id === 'SOLVER' ? tr('Open the cross solver') : fillIn(label, tr(to.n)), () => (findOk(to) ? openFind(to) : selectSet(to)), true);
    };
    const others = () => { for (const o of (r.others || []).slice(0, 3)) button(fillIn('Show it in {1}', tr(o.set.n)), () => openFind(o.set), true); };
    wrap.insertBefore(add('h2', '', r.kind === 'found' ? (r.results.filter((x) => !x.alt).length > 1 ? 'Your cases' : 'Your case') : r.kind === 'solved' ? 'Already solved' : 'No case of this set fits'), btns);
    if (r.kind === 'found') {
      const main = r.results.filter((x) => !x.alt), alt = r.results.filter((x) => x.alt);
      if (FC.CFG[set.id].slot === true) wrap.insertBefore(add('p', '', main.length > 1 ? 'One case for each open slot. Each one goes into the slot at the front right.' : 'The pair goes into the slot at the front right.'), btns);
      const list = (items, to) => {
        const grid = document.createElement('div');
        grid.className = 'findlist';
        for (const x of items) {
          const row = document.createElement('div'), card = document.createElement('div'), cv = document.createElement('canvas'), how = document.createElement('p');
          row.className = 'findrow';
          card.className = 'card';
          cv._kase = x.k;
          card.append(cv, x.k.n);
          card.onclick = () => { selectCase(x.k, x.g, card); showDetail(); };
          how.className = 'notr';
          how.textContent = (x.roux ? fillIn('Hold the cube with {1} at the bottom and {2} on the left.', tr(colorName(x.bottom)), tr(colorName(x.left)))
            : fillIn('Hold the cube with {1} on top and {2} facing you.', tr(colorName(x.top)), tr(colorName(x.front))))
            + ' ' + (x.turn ? fillIn('Then turn the top layer: {1}', x.turn) : tr('The top layer is already turned right.'));
          row.append(card);
          if (x.held && !x.roux && sizeOf(x.k) === 3 && !puzOf(x.k) && !ISO_THUMB[ORIGIN.get(x.k).set.id]) row.appendChild(ownTop(x)); // the top of the learner's cube beside the case
          const words = document.createElement('div'), note = GREY_NOTE[x.k.mask || MASK[ORIGIN.get(x.k).set.id]];
          words.appendChild(how);
          if (note) { const p = document.createElement('p'); p.className = 'findnote'; p.textContent = note; words.appendChild(p); } // grey pieces in the picture: they may look different on the cube
          row.appendChild(words);
          grid.appendChild(row);
          observer.observe(cv);
        }
        to.appendChild(grid);
      };
      const at = document.createElement('div');
      list(main, at);
      wrap.insertBefore(at, btns);
      wrap.insertBefore(add('small', '', tapWord('Tap a case to see its algorithm.')), btns);
      if (FC.CFG[set.id].slot === true) { // pairs with a piece in another slot have no case here: say so
        const open = FC.openSlots(X.st, main[0].bottom);
        if (open > main.length) wrap.insertBefore(add('p', '', 'Some other open slots have a piece stuck in a wrong slot. Take it out to the top layer first, then scan again.'), btns);
      }
      if (alt.length) {
        const fold = document.createElement('button'), more = document.createElement('div');
        fold.className = 'fold'; fold.textContent = 'It also fits with another colour at the bottom';
        fold.setAttribute('aria-expanded', 'false'); more.hidden = true;
        fold.onclick = () => { more.hidden = !more.hidden; fold.setAttribute('aria-expanded', more.hidden ? 'false' : 'true'); };
        list(alt, more);
        wrap.insertBefore(fold, btns); wrap.insertBefore(more, btns);
      }
    } else if (r.kind === 'solved') {
      wrap.insertBefore(add('p', '', 'Your cube is already solved. Scramble it, solve it up to this step and try again.'), btns);
    } else if (r.kind === 'need') {
      wrap.insertBefore(add('p', '', NEED_TEXT[r.need] || NEED_TEXT.f2l), btns);
      if (r.others.length) wrap.insertBefore(add('p', '', 'Your cube fits a case in another set:'), btns);
      others();
      if (!r.others.length && STEP_GO[r.missing]) toSet(STEP_GO[r.missing], 'Go to {1}');
    } else if (r.kind === 'past') {
      wrap.insertBefore(add('p', '', 'Your cube is already past this step.'), btns);
      const nx = r.next && findGo(r.next);
      if (nx) { wrap.insertBefore(add('p', 'notr', fillIn('Next comes {1}.', tr(nx.n))), btns); toSet(r.next, 'Go to {1}'); }
      others();
    } else if (r.kind === 'other') {
      wrap.insertBefore(add('p', '', 'This position is not in this set, but it fits another set:'), btns);
      others();
    } else {
      wrap.insertBefore(add('p', '', 'No case of this set fits your cube. Check the colours. Or scramble again and solve the cube up to the step before this set.'), btns);
    }
    button('Change the colours', () => startFind(set));
    button('Solve my cube', () => { FIND.res = null; X.result = null; selectSet(FULL); fullSolve(); });
    button('Hide', () => { FIND.res = null; buildList(); });
    box.appendChild(wrap);
  }

  // ---------- cross solver ----------
  const COLOR_NAMES = { '#8e44c9': 'purple', '#9aa0ac': 'grey', '#8fd16a': 'light green', '#f48fb1': 'pink', '#fff3b0': 'cream', '#7ec8ff': 'light blue', '#ffd500': 'yellow', '#f4f4f4': 'white', '#1565d8': 'blue', '#1faa4b': 'green', '#d92b2b': 'red', '#ff8a1c': 'orange' };
  const SIDE = ['F', 'R', 'B', 'L'];
  function buildSolverPanel(box) {
    const col = C.SCHEMES[S.scheme], name = (f) => COLOR_NAMES[col[f]];
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const p = document.createElement('p');
    p.textContent = 'Hold your cube with the ' + name('U') + ' centre on top and the ' + name('F') +
      ' centre facing you. Pick an edge below, then ' + (TOUCH ? 'tap' : 'click') + ' the spot on the big cube where that edge\'s ' + name('D') +
      ' sticker is. Drag the cube to reach the back and the bottom.';
    wrap.appendChild(p);
    const edges = document.createElement('div');
    edges.className = 'edges';
    wrap.appendChild(edges);
    SIDE.forEach((f, i) => {
      const b = document.createElement('button');
      b.className = 'btn edge' + (P.solution === null && P.active === i ? ' on' : '');
      const a = document.createElement('i'), c = document.createElement('i'), st = document.createElement('small');
      a.style.background = col.D; c.style.background = col[f];
      st.textContent = P.placements[i] ? '✔ marked' : 'not marked';
      st.className = P.placements[i] ? 'ok' : '';
      b.append(a, c, name('D') + '–' + name(f), st);
      b.onclick = () => { P.active = i; P.solution = null; refreshSolver(); };
      edges.appendChild(b);
    });
    const clear = document.createElement('button');
    clear.className = 'btn';
    clear.textContent = 'Clear all';
    clear.style.marginTop = '10px';
    clear.onclick = () => { P.placements = [null, null, null, null]; P.active = 0; P.solution = null; P.tr = null; refreshSolver(); };
    wrap.appendChild(clear);
    const h = document.createElement('h2'), tp = document.createElement('p'), lab = document.createElement('label'), sel = document.createElement('select'), go = document.createElement('button');
    h.textContent = 'Cross trainer';
    tp.textContent = 'Get a scramble whose cross needs exactly as many moves as you choose. Scramble your cube, plan the whole cross before you start, then compare with the shortest solution.';
    for (let n = 1; n <= 8; n++) { const o = document.createElement('option'); o.value = n; o.textContent = n; sel.appendChild(o); }
    sel.value = P.len || 4;
    sel.onchange = () => { P.len = +sel.value; };
    lab.append('Moves for the cross', sel);
    go.className = 'btn go'; go.textContent = 'New scramble';
    go.onclick = () => { P.len = +sel.value; crossTask(P.len); };
    wrap.append(h, tp, lab, go);
    if (P.tr && P.solution === null) { const show = document.createElement('button'); show.className = 'btn'; show.textContent = 'Show the solution'; show.onclick = () => { P.solution = P.tr.sol; refreshSolver(); }; wrap.appendChild(show); }
    box.appendChild(wrap);
  }
  function crossTask(n) { // a scramble whose cross needs exactly n moves
    const len = (s) => (s ? s.split(' ').length : 0), t0 = Date.now();
    const crossOf = (text) => { const st = C.solved(); C.applyMoves(st, C.parseAlg(text)); const pl = C.crossPlacements(st); return { pl, sol: C.solveCross(pl) }; };
    let best = null;
    while (Date.now() - t0 < 1500) {
      let scr, r;
      if (n >= 5) { scr = cubeScramble(3, 22); r = crossOf(scr); } // long solutions: keep trying whole scrambles
      else { // short ones: mix the cube, solve its cross, then take the cross apart again by n moves
        const mix = cubeScramble(3, 18), tail = cubeScramble(3, n);
        scr = (mix + ' ' + crossOf(mix).sol + ' ' + tail).replace(/\s+/g, ' ').trim(); r = crossOf(scr);
      }
      if (!best || Math.abs(len(r.sol) - n) < Math.abs(len(best.sol) - n)) best = { scr, pl: r.pl, sol: r.sol };
      if (len(best.sol) === n) break;
    }
    P.tr = best; P.placements = best.pl; P.solution = null; P.active = 0;
    refreshSolver();
  }
  function refreshSolver() {
    setPlaying(false);
    S.anim = null;
    $('title').textContent = 'Cross solver';
    const box = $('algs');
    box.textContent = '';
    const row = document.createElement('div');
    row.className = 'alg on';
    const note = document.createElement('small');
    if (P.solution === null && P.tr) {
      $('title').textContent = 'Cross trainer';
      $('group').textContent = 'Scramble your cube, then plan the cross';
      row.append(P.tr.scr);
      note.textContent = 'Scramble';
      S.moves = [];
    } else if (P.solution === null) {
      $('group').textContent = 'Mark where your four cross edges are';
      note.textContent = 'The shortest solution appears here once all four edges are marked.';
      S.moves = [];
    } else {
      $('group').textContent = 'Shortest solution for your cross';
      S.moves = C.parseAlg(P.solution);
      row.append(P.solution || '—');
      note.textContent = S.moves.length === 1 ? '1 move – the fewest possible' : S.moves.length ? S.moves.length + ' moves – the fewest possible' : 'This cross is already solved';
    }
    row.appendChild(note);
    box.appendChild(row);
    buildChips();
    if (P.solution === null) { S.idx = 0; updateMoves(); } else jumpTo(0);
    buildList();
    dirty = true;
  }
  function placeEdge(hit) {
    const p = hit.pos;
    if ((p[0] === 0) + (p[1] === 0) + (p[2] === 0) !== 1) return; // only edge stickers count
    P.placements = P.placements.map((pl) => (pl && pl.pos.join() === p.join() ? null : pl));
    P.placements[P.active] = { pos: p.map((v) => v + 0), d: hit.d };
    P.tr = null;
    const next = [1, 2, 3].map((k) => (P.active + k) % 4).find((i) => !P.placements[i]);
    if (next === undefined) P.solution = C.solveCross(P.placements); else P.active = next;
    refreshSolver();
  }

  function selectCase(kase, group, card) {
    S.kase = kase; S.group = group;
    const origin = ORIGIN.get(kase);
    showFavButton();
    showStatButton();
    document.querySelectorAll('.card.on, .casetab.on').forEach((el) => el.classList.remove('on'));
    if (card) card.classList.add('on');
    $('title').textContent = kase.n;
    $('group').textContent = origin.set.n + ' · ' + origin.group;
    $('what').style.display = WORD_OF[origin.set.id] ? '' : 'none';
    $('tip').textContent = kase.h || '';
    const box = $('algs');
    box.textContent = '';
    S.algs = algsOf(kase);
    S.algs.forEach((a, i) => {
      const row = document.createElement('div');
      row.className = 'alg';
      row.append(Q.on && Q.mir && sizeOf(kase) === 3 && !puzOf(kase) ? mirrorAlg(a.m) : a.m);
      if (a.l) { const s = document.createElement('small'); s.textContent = a.l; row.appendChild(s); }
      if (a.own) {
        const x = document.createElement('button');
        x.className = 'del'; x.textContent = '✕'; x.title = 'Remove my algorithm';
        x.onclick = (e) => {
          e.stopPropagation();
          if (!window.confirm(tr('Remove my algorithm?'))) return;
          const key = favKey(kase);
          own[key] = own[key].filter((m) => m !== a.m);
          if (!own[key].length) delete own[key];
          store('tt-own', own);
          selectCase(kase, group, card);
        };
        row.appendChild(x);
      }
      row.onclick = () => selectAlg(i);
      box.appendChild(row);
    });
    if (!Q.on && kase !== TYPED && !(ORIGIN.get(kase) && ORIGIN.get(kase).set.id === 'Patterns')) addOwnRow(box, kase); // a pattern or a typed algorithm has nothing to solve
    selectAlg(0);
    if (!Q.on && !bootQuiet) try { localStorage.setItem('tt-last', JSON.stringify([origin.set.id, kase.n])); } catch (e) { /* ignore */ }
  }

  // ---------- favourites ----------
  function showFavButton() {
    const on = !!S.kase && favs.has(favKey(S.kase));
    $('fav').textContent = on ? '★' : '☆';
    $('fav').classList.toggle('on', on);
    $('fav').title = on ? 'Remove from favourites (F)' : 'Add to favourites (F)';
  }
  function toggleFav(k) {
    const key = favKey(k);
    if (favs.has(key)) favs.delete(key); else favs.add(key);
    try { localStorage.setItem('tt-favs', JSON.stringify([...favs])); } catch (e) { /* ignore */ }
    refreshFav();
    const top = $('list').scrollTop;
    buildList();
    $('list').scrollTop = top;
    showFavButton();
  }

  function moveFav(fromKey, toKey) {
    const order = [...favs], from = order.indexOf(fromKey), to = order.indexOf(toKey);
    if (from < 0 || to < 0 || from === to) return;
    order.splice(from, 1);
    order.splice(to, 0, fromKey); // lands after the target when moving forward, before it when moving back
    favs = new Set(order);
    try { localStorage.setItem('tt-favs', JSON.stringify(order)); } catch (err) { /* ignore */ }
    refreshFav();
    const top = $('list').scrollTop;
    buildList();
    $('list').scrollTop = top;
  }

  // Touch screens: press and hold a card, then drag it onto another one.
  let touchDrag = null;
  function makeTouchSortable(card, key) {
    card.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || e.target.classList.contains('star')) return;
      const t = e.touches[0];
      const d = touchDrag = { card, x: t.clientX, y: t.clientY, active: false, target: null, timer: 0 };
      d.timer = setTimeout(() => { if (touchDrag === d) { d.active = true; card.classList.add('lifting'); } }, 300);
    }, { passive: true });
    card.addEventListener('touchmove', (e) => {
      const d = touchDrag;
      if (!d || d.card !== card) return;
      const t = e.touches[0];
      if (!d.active) { // moved before the hold time was up: it is a scroll, not a drag
        if (Math.hypot(t.clientX - d.x, t.clientY - d.y) > 8) { clearTimeout(d.timer); touchDrag = null; }
        return;
      }
      e.preventDefault();
      card.style.transform = 'translate(' + (t.clientX - d.x) + 'px,' + (t.clientY - d.y) + 'px) scale(1.06)';
      card.style.pointerEvents = 'none';
      const box = $('list').getBoundingClientRect();
      if (t.clientY < box.top + 50) $('list').scrollTop -= 10; else if (t.clientY > box.bottom - 50) $('list').scrollTop += 10;
      const el = document.elementFromPoint(t.clientX, t.clientY), over = el && el.closest('.card');
      if (d.target && d.target !== over) d.target.classList.remove('drop');
      d.target = over && over !== card ? over : null;
      if (d.target) d.target.classList.add('drop');
    }, { passive: false });
    const end = (e) => {
      const d = touchDrag;
      if (!d || d.card !== card) return;
      clearTimeout(d.timer);
      touchDrag = null;
      card.classList.remove('lifting');
      card.style.transform = card.style.pointerEvents = '';
      if (!d.active) return;
      if (e.cancelable) e.preventDefault(); // a finished drag is not a tap
      if (d.target) { d.target.classList.remove('drop'); moveFav(key, d.target._favKey); }
    };
    card.addEventListener('touchend', end);
    card.addEventListener('touchcancel', end);
  }

  // Phone layout: the side panel is a sheet that is pulled up from the bottom.
  const isPhone = () => window.matchMedia('(max-width: 800px)').matches;
  const FULL_SHEET = () => (window.innerHeight < 680 ? 184 : 214); // phone: the panel height while colours are entered (smaller on short screens, with a tighter palette)
  let fullRaised = false;
  const againFull = (to) => { if (to === FULL && S.set === FULL && !S.page && X.result) X.result = null; }; // a second tap on Whole cube goes from the solution back to the colours
  const sheetStops = () => [150, Math.round(window.innerHeight * 0.5), Math.round(window.innerHeight * 0.86)];
  const setSheet = (h) => document.documentElement.style.setProperty('--sheet', Math.round(h) + 'px');
  function sheetUnderTabs() { // a tall panel on a phone that still leaves the row of tabs above it in view
    const list = $('list').getBoundingClientRect(), row = $('subnav').getBoundingClientRect(), stops = sheetStops();
    const room = list.height + list.top - (row.height ? row.bottom : row.top) - 6;
    setSheet(Math.max(stops[1], Math.min(stops[2], room)));
  }
  function collapseSheet() { if (isPhone()) { setSheet(sheetStops()[0]); $('list').scrollTop = 0; } }
  const isList = (set) => COURSES.includes(set) || SETS.includes(set) || set === FAV;
  function showDetail() { if (flowOn()) { if (window.innerWidth <= 900) $('stage').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } if (isPhone() && document.body.classList.contains('lists')) { document.body.classList.add('detail'); showLink(); } else collapseSheet(); }
  (function () {
    const list = $('list'), grip = $('grip');
    let d = null;
    grip.addEventListener('pointerdown', (e) => {
      d = { y: e.clientY, h: list.getBoundingClientRect().height, moved: false };
      grip.setPointerCapture(e.pointerId);
      list.classList.add('dragging');
    });
    grip.addEventListener('pointermove', (e) => {
      if (!d) return;
      if (Math.abs(e.clientY - d.y) > 6) d.moved = true;
      setSheet(Math.max(40, Math.min(window.innerHeight * 0.9, d.h + d.y - e.clientY)));
    });
    const up = () => {
      if (!d) return;
      const stops = sheetStops(), h = list.getBoundingClientRect().height;
      list.classList.remove('dragging');
      if (!d.moved) setSheet(h <= stops[0] + 20 ? stops[2] : stops[0]); // a tap toggles open / closed
      else setSheet([44].concat(stops).reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a))); // 44 = only the handle shows
      d = null;
    };
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  })();

  let dragKey = null;
  function makeDraggable(card, k) {
    const key = favKey(k);
    card._favKey = key;
    if (TOUCH) { makeTouchSortable(card, key); return; }
    card.draggable = true;
    card.ondragstart = (e) => {
      dragKey = key;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', key);
      card.style.opacity = 0.4;
    };
    card.ondragend = () => { dragKey = null; card.style.opacity = ''; };
    card.ondragover = (e) => { if (dragKey && dragKey !== key) { e.preventDefault(); card.classList.add('drop'); } };
    card.ondragleave = () => card.classList.remove('drop');
    card.ondrop = (e) => {
      e.preventDefault();
      moveFav(dragKey, key);
    };
  }

  // full label for wide screens, short one for phones (CSS shows one of the two)
  // highlight the current place and build its row of tabs
  function showNav(set) {
    const own = staticTab();
    const sec = S.page ? SECTIONS.find((s) => s.id === (own ? own[1] : S.page === 'gear' ? 'me' : S.page)) : sectionOf(set); // the buying guide belongs to Me
    for (const s of SECTIONS) {
      s.button.classList.toggle('on', s === sec);
      if (s === sec) s.button.setAttribute('aria-current', 'page'); else s.button.removeAttribute('aria-current');
    }
    const row = $('subnav'), pick = $('setpick');
    row.textContent = '';
    pick.textContent = '';
    if (!sec || !sec.tabs) return;
    if (ALGSETS.includes(set)) algSet = set;
    if (COURSES.includes(set)) courseSet = set;
    for (const t of sec.tabs) {
      const link = t === 'FINDCASE'; // a page of its own
      const b = document.createElement(link ? 'a' : 'button');
      const on = own ? own[2] === t : !link && (tabSet(t) === set || (t === TIMER && set === ANALYZE) || (t === 'ALGS' && set === FAV) || (t === SOLVER && set === SETS[0])); // the analysis belongs to the Timer
      b.className = 'pill' + (on ? ' on' : '');
      if (on) b.setAttribute('aria-current', 'page');
      b.textContent = tabLabel(t);
      if (link) b.href = atPath('find-my-case/');
      else b.onclick = () => { askNext = true; const to = tabSet(t), pg = pageOf(to); if (pg) askList = pageOf(set) === pg || wasList[pg]; againFull(to); selectSet(to); };
      if (!own && !link && tabSet(t) === set) sec.last = t;
      row.appendChild(b);
    }
    if (own) return;
    $('list').classList.toggle('choosing', listView && !!pageOf(set));
    document.body.classList.toggle('learnpick', listView && !!pageOf(set) && !(bootQuiet && location.hash)); // (an old # link opens its own screen right after)
    if (document.body.classList.contains('learnpick')) $('courseend').textContent = ''; // a puzzle's own page is no course step: no "Did it work?" bar left over from the step before
    if (COURSES.includes(set)) { buildCoursePicker(set, pick); return; }
    if (!ALGSETS.includes(set)) return;
    buildSetPicker(set, pick);
  }

  // ---------- the algorithm sets: puzzle, method (3x3), then the sets as a learning path ----------
  let choosing = false, askNext = false; // the 3x3 method choice shows on the first visit (askNext: opened from a menu, not from a link) or when asked for
  // Two states on Learn > Courses and Practice > Algorithms: "choosing" shows the picker alone, "open" shows a bar back to it, then the course or set.
  let listView = false, askList = false; // askList: the next selectSet shows the picker (a menu tap, a puzzle or method tap); links open the item
  const wasList = { learn: !raw('tt-learnpuz'), algs: !raw('tt-algpick') }; // how each page looked when the user left it; nothing opened yet = the picker
  const pageOf = (set) => (COURSES.includes(set) ? 'learn' : ALGSETS.includes(set) ? 'algs' : null);
  function backToList() { listView = true; document.body.classList.remove('flow', 'nocube', 'setflow'); window.scrollTo(0, 0); wasList[pageOf(S.set)] = true; showNav(S.set); $('list').scrollTop = 0; showLink(); }
  // Links to one set or course: #set=<id> or #course=<id>. The address shows the link while the item is open.
  let booted = false;
  // ---------- addresses (routes.js): every screen has a real address (algs/pll/, 3x3/beginner/ ...); the old # links still work ----------
  const RT = window.TT_ROUTES && window.TT_SITE ? window.TT_ROUTES.make(window.TT_SITE) : null;
  const BASE = window.TT ? window.TT.BASE : location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''); // the site's root, with a slash at the end
  const LANG = window.i18n ? window.i18n.lang : 'en';
  const relNow = () => { const h = location.href.replace(/#.*$/, '').replace(/\?.*$/, ''); return h.indexOf(BASE) === 0 ? h.slice(BASE.length) : ''; };
  const atPath = (path) => BASE + (RT ? window.TT_ROUTES.withLang(LANG, path) : ''); // a full address in the page's language
  const homeLink = () => atPath(''); // personal links (#alg=, #solve=, #duel) start at the home page of the language
  const TOOL_OF = () => ({ TIMER, FULL, SOLVER, TRAIN, DRILL, PLAY, ANALYZE, GUIDE, FAV });
  let staticPath = ''; // a pre-made page the app has no screen for (About, a puzzle's overview ...): it stays on screen
  const gslug = (id) => (window.TT_ROUTES ? window.TT_ROUTES.slug(id) : id);
  function routeNow() { // the address (without the language folder) of what is on screen
    if (!RT) return '';
    if (S.page === 'home') return '';
    if (S.page === 'me') return 'me/';
    if (S.page === 'static') return staticPath;
    if (S.page === 'gear') {
      if (G.view === 'cat') return 'buying-guide/' + gslug(G.id) + '/';
      if (G.view === 'guide') return 'buying-guide/guides/' + gslug(G.id) + '/';
      if (G.view === 'rules') return 'buying-guide/rules/';
      if (G.view === 'find') return 'buying-guide/find/';
      if (G.view === 'product') { const p = gearProd(G.id); return p ? 'buying-guide/' + gslug(p.cat) + '/#' + gslug(p.id) : 'buying-guide/'; }
      return 'buying-guide/';
    }
    const set = S.set, tools = TOOL_OF();
    for (const id in tools) if (tools[id] === set) return window.TT_ROUTES.TOOLS[id];
    if (COURSES.includes(set)) return listView ? window.TT_ROUTES.puzzleSlug(RT.famC(set)) + '/' : openedStep && openedStep.c === set && RT.hasStepPage(set, openedStep.g) ? RT.stepPath(set, openedStep.g) : RT.coursePath(set);
    if (ALGSETS.includes(set)) {
      if (listView) return 'algs/';
      if (S.kase && RT.hasCasePages(set) && (document.body.classList.contains('detail') || openedCase === S.kase)) return RT.casePath(set, S.kase);
      return RT.setPath(set);
    }
    return 'cross-solver/'; // the cross cases belong to the cross solver
  }
  let openedCase = null, openedStep = null; // a case or step opened from its own address keeps that address until another screen opens
  // title, description, canonical and language of the page follow the screen (the same words the pre-made pages have: data/seo.js)
  const canonBase = (() => { const c = document.querySelector('link[rel=canonical]'); if (!c || !RT) return ''; const own = window.TT_ROUTES.withLang(LANG, window.TT_ROUTES.split(relNow()).path); const h = c.getAttribute('href') || ''; return h.endsWith(own) ? h.slice(0, h.length - own.length) : ''; })();
  function headTags() {
    if (!RT) return;
    if (!window.TT_SEO) { if (window.TT && booted) window.TT.need('seo').then(headTags, () => { /* offline and never loaded: the title stays */ }); return; }
    const path = routeNow().replace(/#.*$/, ''), r = RT.resolve(window.TT_ROUTES.withLang(LANG, path));
    if (!r) return;
    if (r.kind === 'page' && /^cube/.test(r.page)) return; // "About the cube": the pre-made page's own title and description (from articles/)
    const m = window.TT_SEO.meta(r, LANG, tr, { site: window.TT_SITE, gear: gearData(), routes: RT });
    if (!m) return;
    document.title = m.title;
    // the page's one h1 (the pre-made page's heading) stays on screen above the app and follows the screen (app.css), so what
    // the app shows has the same heading as the page that search engines read
    { const h = $('pagehead'); if (h && m.h1 && h.textContent !== m.h1) h.textContent = m.h1; }
    const set = (sel, attr, v) => { const e = document.querySelector(sel); if (e && v) e.setAttribute(attr, v); };
    set('meta[name=description]', 'content', m.description);
    set('meta[property="og:title"]', 'content', m.title); set('meta[property="og:description"]', 'content', m.description);
    if (canonBase) { const u = canonBase + window.TT_ROUTES.withLang(LANG, path); set('link[rel=canonical]', 'href', u); set('meta[property="og:url"]', 'content', u); }
  }
  // a pre-made page the app has no screen for stays on screen; any tap that opens a screen of the app replaces it
  function showStatic(path, notFound) {
    staticPath = path; document.documentElement.classList.remove('tt-app');
    // offline, the saved start page stands in for a page that was never opened: its text is not this page's text
    const made = document.documentElement.getAttribute('data-tt-path'), pre = document.getElementById('pre');
    if (!notFound && pre && made !== null && RT && made !== window.TT_ROUTES.withLang(LANG, path)) {
      pre.textContent = '';
      const h = document.createElement('h1'), p = document.createElement('p'), a = document.createElement('a');
      h.textContent = tr('This page needs the internet'); p.textContent = tr('You are offline, and this page was not saved on your device yet. The app itself works offline.');
      a.href = homeLink(); a.textContent = tr('Back to the app');
      pre.append(h, p, a);
    }
    if (!notFound && pre && path === 'find-my-case/' && !pre.querySelector('.fcstart')) { // the tool starts right here: choose a set, then scan or enter the cube
      const box = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'), row = document.createElement('div'), sel = document.createElement('select');
      box.className = 'fcstart'; row.className = 'fcsets';
      h.textContent = tr('Which set are you learning?');
      p.textContent = tr('Choose a set. Then scan your cube with the camera or tap its colours.');
      const sets = FIND_SETS.map((id) => ALGSETS.find((x) => x.id === id)).filter(Boolean), top = ['F2L', 'OLL', 'PLL', '2-Look-OLL', '2-Look-PLL'];
      for (const s of sets.filter((x) => top.includes(x.id))) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn go notr'; b.textContent = tr(itemLabel(s)); b.onclick = () => startFind(s); row.appendChild(b); }
      sel.setAttribute('aria-label', tr('More sets'));
      sel.appendChild(new Option(tr('More sets'), ''));
      for (const s of sets.filter((x) => !top.includes(x.id))) sel.appendChild(new Option(tr(itemLabel(s)), s.id));
      sel.onchange = () => { const s = sets.find((x) => x.id === sel.value); if (s) startFind(s); };
      row.appendChild(sel);
      box.append(h, p, row);
      const after = pre.querySelector('h1 ~ h2');
      if (after) after.before(box); else pre.appendChild(box);
    }
    showPage('static');
  }
  const itemLink = (set) => (RT ? atPath(COURSES.includes(set) ? RT.coursePath(set) : RT.setPath(set)) : location.origin + location.pathname + '#' + (COURSES.includes(set) ? 'course' : 'set') + '=' + encodeURIComponent(set.id || 'Beginner'));
  const itemOf = (hash) => { const m = /^#(set|course)=([^&]{1,60})$/.exec(hash); if (!m) return null; let id = ''; try { id = decodeURIComponent(m[2]); } catch (e) { return null; }
    return m[1] === 'course' ? COURSES.find((c) => (c.id || 'Beginner') === id) || null : ALGSETS.find((a) => a.id === id) || null; };
  // Back and Forward: every screen (a page, a tab, a list, an open set, a case on phones) gets its own history entry, so Back stays inside the site
  const navId = (set) => set.id || 'Beginner';
  let navBack = false; // a Back/Forward step is being shown: it replaces its own entry and never adds one
  const navState = () => { const d = !S.page && document.body.classList.contains('detail');
    return { tt: S.page ? 'p:' + S.page + (S.page === 'gear' ? gearHash() : S.page === 'static' ? staticPath : '') : 's:' + navId(S.set) + (listView ? ':l' : d ? ':d' : ''), page: S.page, set: navId(S.set), list: listView, d, kase: S.kase ? S.kase.n : '', path: S.page === 'static' ? staticPath : '' }; };
  const showLink = () => { if (!booted || location.protocol === 'file:') return; const set = S.set, open = !S.page && !listView && (COURSES.includes(set) || ALGSETS.includes(set));
    const url = RT ? atPath(routeNow()) : S.page === 'gear' ? gearHash() : open ? '#' + itemLink(set).split('#')[1] : location.pathname, st = navState(), now = history.state;
    if (S.page !== 'static') document.documentElement.classList.add('tt-app'); // the app's screen replaces the pre-made page text
    if (S.set !== (openedCase && ORIGIN.get(openedCase) && ORIGIN.get(openedCase).set) || S.page || S.kase !== openedCase) openedCase = null;
    if (openedStep && (S.page || S.set !== openedStep.c || listView)) openedStep = null;
    headTags();
    try { if (!navBack && now && now.tt && now.tt !== st.tt) history.pushState(Object.assign(st, { pushed: true }), '', url); else history.replaceState(Object.assign(st, { pushed: !!(now && now.pushed) }), '', url); } catch (e) { /* ignore */ } };
  const openLink = () => { const set = itemOf(location.hash); if (!set) return false; askList = false; askNext = false; selectSet(set); return true; };
  const badLink = () => { // a #set= or #course= link whose id does not exist: say so and show the list to choose from
    const m = /^#(set|course)=/.exec(location.hash);
    if (!m) return false;
    try { history.replaceState(history.state, '', location.pathname); } catch (e) { /* ignore */ }
    askList = true; askNext = false;
    selectSet(m[1] === 'course' ? BEGIN : ALGSETS.find((a) => a.id === raw('tt-algpick')) || ALGSETS.find((a) => a.id === 'PLL') || ALGSETS[0]);
    toast(m[1] === 'course' ? 'This course link does not work (any more). Here are all the courses.' : 'This set link does not work (any more). Here are all the sets.');
    return true;
  };
  function itemHead(pick, back, trail, name, r, fam) { // the open state: a bar back to the list, the name, what it gets you, before / after
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || pick).appendChild(e); return e; };
    const bar = el('button', 'backbar');
    el('b', '', back, bar);
    el('span', 'notr', trail, bar);
    bar.onclick = backToList;
    const head = el('div', 'pickhead');
    el('h2', 'picktitle notr', name, head);
    const share = el('button', 'btn sharebtn', 'Copy link', head); // a link that opens this set or course directly
    share.onclick = () => {
      const link = itemLink(S.set);
      if (TOUCH && navigator.share) { navigator.share({ title: 'TwistMentor · ' + name, url: link }).catch(() => {}); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => window.prompt(tr('Copy this link'), link)); else window.prompt(tr('Copy this link'), link);
    };
    if (window.TTPrint) window.TTPrint.add(head, share, { kind: COURSES.includes(S.set) ? 'course' : 'set', id: S.set.id || 'Beginner', text: r ? r.text : '' }); // print/button.js: the cheat sheet
    if (!r) return;
    const box = el('div', 'setinfo'), course = COURSES.includes(S.set);
    // a course keeps its first screen for learning: "Next" and the report link wait at the end of the course
    if (!course) setTimeout(() => { if (box.isConnected) reportLink(box, name); }, 0);
    el('p', '', r.text, box);
    // sets whose pictures grey the pieces that do not matter for their step (and that do not explain it in their own group texts)
    if (!course && !S.set.g.some((g) => g.t) && S.set.g.some((g) => g.c.some((k) => GREY_NOTE[k.mask]))) el('p', '', 'Grey stickers in the pictures do not matter for this step. On your cube they may look different, and that is fine.', box);
    itemLinks(box, 'Learn first:', r.first, fam);
    if (!course) itemLinks(box, 'Next:', r.next, fam);
  }
  function reportLink(box, name) {
    const rep = document.createElement('button');
    rep.className = 'linkbtn'; rep.textContent = 'Found a mistake? Report it';
    rep.onclick = () => reportMistake(name);
    box.appendChild(rep);
  }
  function itemLinks(box, label, ids, fam) { // "Learn first:" or "Next:" with a button per course or set
    const to = (ids || []).map(courseLink).filter(Boolean);
    if (!to.length) return;
    const line = document.createElement('div'), sp = document.createElement('span');
    line.className = 'links'; sp.textContent = label;
    line.appendChild(sp);
    for (const x of to) {
      const href = RT && (COURSES.includes(x) || ALGSETS.includes(x)) ? atPath(COURSES.includes(x) ? RT.coursePath(x) : RT.setPath(x)) : ''; // a real link to its page
      const b = document.createElement(href ? 'a' : 'button');
      if (href) b.href = href;
      b.className = 'link notr';
      b.textContent = COURSES.includes(x) || !ALGSETS.includes(x) ? tr(itemLabel(x)) : tr(x.n) + (famOf(x) !== fam ? ' · ' + famOf(x) : '');
      b.onclick = (e) => { e.preventDefault(); selectSet(x); };
      line.appendChild(b);
    }
    box.appendChild(line);
  }
  const openFold = new Set(); // the paths whose "More sets for later" is open
  const lastIn = {}; // the last set opened per method or puzzle, to come back to it
  const methodOf = (a) => (famOf(a) !== '3x3' ? famOf(a) : PATH_OF[a.id] ? PATH_OF[a.id].m : null);
  function pathOf(fam, m) { // [main path, the sets for later]; a set missing from PATH goes at the end
    const mine = ALGSETS.filter((a) => famOf(a) === fam);
    const known = mine.filter((a) => PATH_OF[a.id] && methodOf(a) === m).sort((a, b) => PATH_OF[a.id].p - PATH_OF[b.id].p);
    return [known.filter((a) => PATH_OF[a.id].lv === 1), known.filter((a) => PATH_OF[a.id].lv > 1).concat(mine.filter((a) => !PATH_OF[a.id]))];
  }
  const firstOf = (fam, m) => { const [main, later] = pathOf(fam, m); return lastIn[m] || main[0] || later[0]; };
  function startOf(fam) { // where a tap on a puzzle goes
    if (fam !== '3x3') return firstOf(fam, fam);
    const m = raw('tt-method');
    return m && METHOD_INFO.some((x) => x.id === m) ? firstOf(fam, m) : firstOf(fam, 'CFOP');
  }
  const linkTarget = (id) => (id === 'Beginner' ? BEGIN : [...COURSES, ...ALGSETS].find((x) => x.id === id));
  // "Every algorithm, with pictures": the puzzles as drawings, the sets to learn first with a picture, the others as a list
  function algsPicker(set, pick, fam) {
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || pick).appendChild(e); return e; };
    const root = el('div', 'learn algsp'), top = el('div', 'band algstop', '', root), words = el('div', '', '', top);
    el('h2', 'learnhead', 'Every algorithm, with pictures', words);
    const count = (a) => a.g.reduce((n, g) => n + g.c.length, 0);
    el('p', 'lead', ALGSETS.length + ' sets and ' + ALGSETS.reduce((n, a) => n + count(a), 0).toLocaleString('en-US') + ' cases. Each one plays on the 3D cube.', words);
    const sl = el('label', 'setsearch', '', top), inp = document.createElement('input');
    el('span', '', 'Search the sets', sl);
    inp.type = 'search'; inp.placeholder = 'PLL, corners, parity'; inp.autocomplete = 'off';
    sl.appendChild(inp);
    const fv = el('button', 'ul favlink', 'Favourites', sl);
    fv.type = 'button'; fv.onclick = () => selectSet(FAV);
    const pz = el('div', 'band pzrow', '', root);
    pz.setAttribute('role', 'group');
    for (const f of [...new Set(ALGSETS.map(famOf))]) {
      const b = el('button', 'pzbtn notr' + (f === fam ? ' on' : ''), '', pz);
      b.type = 'button';
      b.innerHTML = glyph(f) + '<span>' + f + '</span>';
      b.setAttribute('aria-pressed', f === fam ? 'true' : 'false');
      if (f === fam) b.setAttribute('aria-current', 'true');
      b.onclick = () => { askNext = true; askList = true; selectSet(startOf(f)); };
    }
    const body = el('div', 'band algsbody', '', root), found = el('div', 'band algsbody', '', root);
    found.hidden = true;
    const row = (a, to, withFam) => { // one set as a line: name, what it does, how many cases
      const b = el('button', 'setrow', '', to), sp = el('span', '', '', b), r = PATH_OF[a.id], all = [].concat(...a.g.map((g) => g.c)), got = all.filter((k) => stat[favKey(k)] === 'learned').length;
      b.type = 'button';
      el('b', 'notr', tr(a.n) + (withFam && famOf(a) !== '3x3' ? ' · ' + famOf(a) : ''), sp);
      if (r) el('small', '', r.line, sp);
      el('em', '', got ? got + ' of ' + all.length + ' learned' : all.length === 1 ? '1 case' : all.length + ' cases', b);
      b.onclick = () => selectSet(a);
    };
    inp.oninput = () => { // the search looks through the sets of every puzzle
      const q = inp.value.trim().toLowerCase();
      body.hidden = !!q; found.hidden = !q;
      found.textContent = '';
      if (!q) return;
      const hit = ALGSETS.filter((a) => (a.n + ' ' + tr(a.n) + ' ' + famOf(a) + ' ' + (PATH_OF[a.id] ? PATH_OF[a.id].line + ' ' + tr(PATH_OF[a.id].line) : '')).toLowerCase().includes(q));
      const list = el('div', 'setrows', '', found);
      hit.slice(0, 40).forEach((a) => row(a, list, true));
      if (!hit.length) el('p', 'empty', 'Nothing found. Try another word.', found);
    };
    let m = fam;
    if (fam === '3x3') {
      if (choosing) { // which method: one button each, with one sentence
        const box = el('div', 'chooser', '', body);
        el('h3', '', 'Which way do you solve the 3x3?', box);
        el('small', '', 'You need only one. You can change it any time.', box);
        const plain = (title, sub, go) => { const b = el('button', 'choice slim', '', box), sp = el('span', '', '', b); el('b', '', title, sp); el('small', '', sub, sp); el('i', '', '›', b); b.onclick = go; };
        // not sure, or cannot solve the cube yet: two ways out, so nobody is stuck on this question
        plain("I don't know", 'Then take CFOP: most people learn it after the beginner course.', () => { keep('tt-method', 'CFOP'); choosing = false; askList = true; selectSet(firstOf('3x3', 'CFOP')); });
        plain("I'm new", 'Teach me step by step', () => { choosing = false; askList = false; selectSet(BEGIN); });
        const now = raw('tt-method');
        for (const mi of METHOD_INFO) {
          const b = el('button', 'choice' + (mi.id === 'CFOP' ? ' primary' : '') + (mi.id === 'OH' || mi.id === 'Fun' ? ' slim' : ''), '', box);
          const sp = el('span', '', '', b);
          el('b', 'notr', tr(mi.n), sp);
          el('small', '', mi.text, sp);
          if (mi.id === now) { b.setAttribute('aria-current', 'true'); el('i', '', '✔', b); }
          b.onclick = () => { keep('tt-method', mi.id); choosing = false; askList = true; selectSet(firstOf('3x3', mi.id)); };
        }
        el('small', '', 'Learning ZZ or Petrus? They finish with the CFOP sets for the top layer, so pick CFOP.', box);
        return;
      }
      m = methodOf(set) || raw('tt-method') || 'CFOP';
      if (methodOf(set)) keep('tt-method', m); // a set opened from a course or the search also counts as the choice
      const mr = el('div', 'method', '', body);
      el('b', '', 'Method', mr);
      for (const mi of METHOD_INFO) {
        const b = el('button', 'pill notr' + (mi.id === m ? ' on' : ''), tr(mi.short), mr);
        if (mi.id === m) b.setAttribute('aria-current', 'true');
        b.onclick = () => { keep('tt-method', mi.id); askList = true; selectSet(firstOf('3x3', mi.id)); };
      }
      el('button', 'link', 'Which one?', mr).onclick = () => { choosing = true; showNav(S.set); window.scrollTo(0, 0); };
    }
    lastIn[m] = set;
    const [main, later] = pathOf(fam, m);
    if (main.length) {
      el('h2', '', 'Learn these first', body);
      const tiles = el('div', 'settiles', '', body);
      for (const a of main) {
        const b = el('button', 'settile', '', tiles), cv = el('canvas', '', '', b), r = PATH_OF[a.id], all = [].concat(...a.g.map((g) => g.c)), got = all.filter((k) => stat[favKey(k)] === 'learned').length;
        b.type = 'button';
        cv._kase = all[0];
        cv._px = 140; if (all[0]) setTimeout(() => { try { drawThumb(cv); } catch (e) { /* the picture stays empty */ } }, 0);
        el('b', 'notr', tr(a.n), b);
        el('em', '', got ? got + ' of ' + all.length + ' learned' : all.length === 1 ? '1 case' : all.length + ' cases', b);
        if (r) el('small', '', r.line, b);
        b.onclick = () => selectSet(a);
      }
    }
    if (later.length) {
      el('h2', '', 'More ' + fam + ' sets', body);
      const list = el('div', 'setrows', '', body);
      later.forEach((a) => row(a, list));
    }
  }
  function buildSetPicker(set, pick) {
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || pick).appendChild(e); return e; };
    const fam = famOf(set);
    if (!listView) { // open: only the bar back to the list, then the set
      const m = fam !== '3x3' ? fam : methodOf(set) || raw('tt-method') || 'CFOP', mi = METHOD_INFO.find((x) => x.id === methodOf(set));
      if (fam === '3x3' && methodOf(set)) keep('tt-method', m); // a set opened from a course or the search also counts as the choice
      lastIn[m] = set;
      itemHead(pick, '‹ All sets', fam + (fam === '3x3' && mi ? ' · ' + tr(mi.n) : ''), tr(set.n), PATH_OF[set.id], fam);
      return;
    }
    if (listView) { algsPicker(set, pick, fam); return; }
    const top = el('div', 'fams'); // first the puzzle
    for (const f of [...new Set(ALGSETS.map(famOf))]) {
      const b = el('button', 'pill notr' + (f === fam ? ' on' : ''), f, top);
      if (f === fam) b.setAttribute('aria-current', 'true');
      b.onclick = () => { askNext = true; askList = true; selectSet(startOf(f)); };
    }
    let m = fam;
    if (fam === '3x3') {
      if (choosing) { // which method: four buttons with one sentence each
        $('list').classList.add('choosing');
        const box = el('div', 'chooser');
        el('h3', '', 'Which way do you solve the 3x3?', box);
        el('small', '', 'You need only one. You can change it any time.', box);
        const plain = (title, sub, go) => { const b = el('button', 'choice slim', '', box), sp = el('span', '', '', b); el('b', '', title, sp); el('small', '', sub, sp); el('i', '', '›', b); b.onclick = go; };
        // not sure, or cannot solve the cube yet: two ways out, so nobody is stuck on this question
        plain("I don't know", 'Then take CFOP: most people learn it after the beginner course.', () => { keep('tt-method', 'CFOP'); choosing = false; askList = true; selectSet(firstOf('3x3', 'CFOP')); });
        plain("I'm new", 'Teach me step by step', () => { choosing = false; askList = false; selectSet(BEGIN); });
        const now = raw('tt-method');
        for (const mi of METHOD_INFO) {
          const b = el('button', 'choice' + (mi.id === 'CFOP' ? ' primary' : '') + (mi.id === 'OH' || mi.id === 'Fun' ? ' slim' : ''), '', box);
          const sp = el('span', '', '', b);
          el('b', 'notr', tr(mi.n), sp);
          el('small', '', mi.text, sp);
          if (mi.id === now) { b.setAttribute('aria-current', 'true'); el('i', '', '✔', b); }
          b.onclick = () => { keep('tt-method', mi.id); choosing = false; askList = true; selectSet(firstOf('3x3', mi.id)); };
        }
        el('small', '', 'Learning ZZ or Petrus? They finish with the CFOP sets for the top layer, so pick CFOP.', box);
        return;
      }
      m = methodOf(set) || raw('tt-method') || 'CFOP';
      if (methodOf(set)) keep('tt-method', m); // a set opened from a course or the search also counts as the choice
      const row = el('div', 'method');
      el('b', '', 'Method', row);
      for (const mi of METHOD_INFO) {
        const b = el('button', 'pill notr' + (mi.id === m ? ' on' : ''), tr(mi.short), row);
        if (mi.id === m) b.setAttribute('aria-current', 'true');
        b.onclick = () => { keep('tt-method', mi.id); askList = true; selectSet(firstOf('3x3', mi.id)); };
      }
      el('button', 'link', 'Which one?', row).onclick = () => { choosing = true; showNav(S.set); $('list').scrollTop = 0; };
    }
    lastIn[m] = set;
    const [main, later] = pathOf(fam, m);
    const step = (a, n, to) => { // one set of the path: number, name, what it does, cases or progress
      const li = el('li', '', '', to), b = el('button', 'step' + (a === set ? ' on' : ''), '', li), r = PATH_OF[a.id];
      if (a === set) b.setAttribute('aria-current', 'true');
      el('i', 'notr', String(n), b);
      const sp = el('span', '', '', b);
      el('b', 'notr', tr(a.n), sp);
      if (r) el('small', '', r.line, sp);
      const all = [].concat(...a.g.map((g) => g.c)), got = all.filter((k) => stat[favKey(k)] === 'learned').length;
      const nAlgs = all.reduce((n, k) => n + k.a.length, 0); // experts compare sets by how many algorithms they hold
      el('em', '', (got ? got + ' of ' + all.length + ' learned' : all.length === 1 ? '1 case' : all.length + ' cases') + (nAlgs > all.length ? ' · ' + nAlgs + ' algorithms' : ''), b);
      b.onclick = () => selectSet(a);
    };
    const list = el('ol', 'path');
    main.forEach((a, i) => step(a, i + 1, list));
    if (later.length) {
      const key = fam + '|' + m, open = openFold.has(key) || later.includes(set);
      const fold = el('button', 'fold', 'More sets for later (' + later.length + ')');
      const inside = document.createElement('small'); // the label says what is inside, so experts see their sets without opening it
      inside.className = 'notr foldnames';
      inside.textContent = later.slice(0, 5).map((a) => tr(a.n)).join(', ') + (later.length > 5 ? ', …' : '');
      fold.appendChild(inside);
      const more = el('ol', 'path');
      more.id = 'morepath';
      more.start = main.length + 1;
      fold.setAttribute('aria-expanded', open ? 'true' : 'false');
      fold.setAttribute('aria-controls', 'morepath');
      more.hidden = !open;
      later.forEach((a, i) => step(a, main.length + i + 1, more));
      fold.onclick = () => {
        const now = more.hidden;
        more.hidden = !now;
        fold.setAttribute('aria-expanded', now ? 'true' : 'false');
        if (now) openFold.add(key); else openFold.delete(key);
      };
    }
  }

  // ---------- the courses: puzzle first, then its courses in the order to take them ----------
  const lastCourse = {}; // the last course opened per puzzle, to come back to it
  const stepsDone = (c) => c.g.filter((g) => learned.has(stepKey(c, g))).length;
  function coursesOf(fam) { // [numbered path, other speed methods, special goals]; a course missing from COURSE_PATH goes at the end of the path
    const mine = COURSES.filter((c) => famOf(c) === fam);
    const grp = (g) => mine.filter((c) => CPATH_OF[c.id] && CPATH_OF[c.id].grp === g).sort((a, b) => CPATH_OF[a.id].p - CPATH_OF[b.id].p);
    return [grp('main').concat(mine.filter((c) => !CPATH_OF[c.id])), grp('alt'), grp('goal')];
  }
  function courseStart(fam) { // where a tap on a puzzle goes: the last course opened there, else the first one not finished yet
    const [main, alt, goal] = coursesOf(fam);
    return lastCourse[fam] || main.find((c) => stepsDone(c) < c.g.length) || main[0] || alt[0] || goal[0];
  }
  const courseLink = (id) => ({ DRILL, GUIDE, TIMER }[id] || linkTarget(id));
  // "What do you want to learn?": the puzzles as drawings, the chosen one big, and its courses
  function learnPicker(set, pick, fam) {
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || pick).appendChild(e); return e; };
    const root = el('div', 'learn'), top = el('div', 'band', '', root);
    el('h2', 'learnhead', 'What do you want to learn?', top);
    const pz = el('div', 'pzrow', '', top);
    pz.setAttribute('role', 'group');
    for (const f of LEARN_FAMS.filter((x) => COURSES.some((c) => famOf(c) === x))) {
      const b = el('button', 'pzbtn notr' + (f === fam ? ' on' : ''), '', pz);
      b.type = 'button';
      b.innerHTML = glyph(f) + '<span>' + f + '</span>';
      b.setAttribute('aria-pressed', f === fam ? 'true' : 'false');
      if (f === fam) b.setAttribute('aria-current', 'true');
      b.onclick = () => { askList = true; selectSet(courseStart(f)); };
    }
    const body = el('div', 'band learnbody', '', root), art = el('div', 'learnart', '', body), main = el('div', 'learnlist', '', body);
    const cv = el('canvas', '', '', art);
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'A puzzle you can look around');
    const n = /^(\d)x\1$/.exec(fam);
    let model = null;
    if (!n) { try { model = Z.start(fam, [], '', false); } catch (e) { model = null; } }
    if (n || model) {
      const o = n ? { state: C.solved(+n[1]), yaw: -0.62, pitch: 0.5, zoom: 0.92 } : { model, yaw: 0, pitch: 0, zoom: 0.95 };
      const draw = cubePic(cv, o);
      let at = null;
      cv.onpointerdown = (e) => { at = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } };
      cv.onpointermove = (e) => { if (!at) return; o.yaw += (e.clientX - at[0]) * 0.01; o.pitch = Math.max(-1.2, Math.min(1.2, o.pitch + (e.clientY - at[1]) * 0.01)); at = [e.clientX, e.clientY]; draw(); };
      cv.onpointerup = cv.onpointercancel = () => { at = null; };
    } else art.innerHTML = glyph(fam);
    el('h3', 'learnfam notr', fam, main);
    const [first, alt, goal] = coursesOf(fam);
    const list = el('ol', 'path', '', main);
    [...first, ...alt, ...goal].forEach((c, i) => {
      const li = el('li', '', '', list), b = el('button', 'step learnrow', '', li), r = CPATH_OF[c.id], sp = el('span', '', '', b), done = stepsDone(c);
      b.type = 'button';
      el('b', 'notr', tr(itemLabel(c)), sp);
      if (r) el('small', '', r.line, sp);
      const tag = done ? done + ' of ' + c.g.length + ' steps done' : i === 0 && first.length ? 'Start here' : i === 1 && i < first.length ? 'Next step' : 'Open';
      el('em', tag === 'Start here' ? 'start' : tag === 'Next step' ? 'next' : '', tag, b);
      b.onclick = () => selectSet(c);
    });
    // the algorithm sets of this puzzle
    const sets = ALGSETS.filter((s) => famOf(s) === fam).slice(0, 8);
    if (sets.length) {
      el('h4', '', 'Algorithm sets', main);
      const row = el('div', 'learnsets', '', main);
      for (const s of sets) {
        const a = el('a', 'notr', tr(s.n), row);
        a.href = RT ? atPath(RT.setPath(s)) : '#set=' + s.id;
      }
    }
    const cta = el('div', 'learncta', '', root), inner = el('div', 'band', '', cta), words = el('div', '', '', inner);
    el('h2', '', 'Never solved a cube? Start with the 3x3', words);
    el('p', '', 'Eight small steps. One step a day is fine.', words);
    const go = el('button', 'ybtn', 'Start the beginner course', inner);
    go.type = 'button';
    go.onclick = () => selectSet(BEGIN);
  }
  function buildCoursePicker(set, pick) {
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || pick).appendChild(e); return e; };
    const fam = famOf(set);
    lastCourse[fam] = set;
    if (!listView) { courseHead(set, pick); return; } // open: the small links, then the step
    learnPicker(set, pick, fam);
  }

  // ---------- pages: Home and Me ----------
  function showPage(name) {
    { const f = $('coursefloat'); if (f) f.remove(); } RET = null; // a page of its own: the way back to a course ends here
    if (!leaveTimerOk()) return;
    setTimeout(showLink, 0); // a page that is not a set or course has no link of its own
    closeVideo();
    setPlaying(false);
    if (T.on) stopTimer();
    if (D.on && D.running) drillToggle();
    S.page = name;
    document.body.classList.add('page');
    document.body.classList.remove('learnpick', 'flow', 'nocube', 'setflow', 'toolflow', 'panelflow', 'entering', 'drillflow', 'playflow');
    document.body.classList.remove('timer', 'solving'); // the timer's look does not belong to Home or Me
    showNav(S.set);
    const box = $('page');
    box.textContent = '';
    document.body.classList.toggle('static', name === 'static');
    if (name !== 'static') { document.documentElement.classList.add('tt-app'); (name === 'home' ? buildHome : name === 'gear' ? buildGear : buildMe)(box); }
    box.scrollTop = 0;
    window.scrollTo(0, 0);
    syncHead();
  }
  function applyTheme() {
    const t = theme === 'auto' ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : theme;
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = t === 'light' ? '#FFFFFF' : '#0B1020';
  }
  function langSelect() {
    const sel = document.createElement('select');
    sel.className = 'notr';
    for (const [code, name] of Object.entries(window.i18n.LANGS)) sel.add(new Option(name, code, false, code === window.i18n.lang));
    sel.onchange = () => window.i18n.set(sel.value);
    return sel;
  }
  const dueCount = () => { const now = Date.now(); return [...ORIGIN.keys()].filter((k) => stat[favKey(k)] === 'learning' && (!srs[favKey(k)] || srs[favKey(k)].due <= now)).length; };
  function gotoStep(set, g) { // open a course at one step
    curStep.set(set, g);
    if (!(openedStep && openedStep.c === set && openedStep.g === g)) openedStep = RT && RT.hasStepPage(set, g) ? { c: set, g } : null; // a step with a page of its own shows that address
    selectSet(set);
  }
  // drawn icons for the home tiles (24 px grid, stroke only)
  const TILE_ICONS = {
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
    review: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4"/><path d="M12 8.5v4l2.5 1.5"/>',
    day: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    cube: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
    turn: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 4.5v4h-4"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 3h5"/>',
    play: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="m10.2 9.2 5 2.8-5 2.8z"/>',
    chart: '<path d="M5 20V11M10 20V5M15 20v-7M20 20V8"/>',
  };
  function pickFirstPuzzle(from, pick) { // Home > I'm new: first which puzzle (3x3 first, the usual start), then its first course at step 1
    const fams = LEARN_FAMS.filter((f) => coursesOf(f)[0].length), first = (f) => coursesOf(f)[0][0];
    if (!window.TTGuide || !window.TTGuide.pick) { pick('new', BEGIN)(); return; }
    window.TTGuide.pick({
      title: 'Which puzzle do you want to learn?',
      items: fams.map((f) => ({ id: f, name: f, pic: gearPic(f, '', '', f === '3x3' ? 60 : 52), note: f === '3x3' ? 'Most people start here' : '' })),
      go: (f) => pick('new', first(f))(),
      back: from,
    });
  }
  // one h1 at a time: while the app is on, the line above it (#pagehead) is the h1 and the hidden pre-made heading is not;
  // on a pre-made page it is the other way round. Watches the tt-app class, wherever it is switched.
  const swapHeading = () => {
    const app = document.documentElement.classList.contains('tt-app'), pre = $('pre'), ph = $('pagehead');
    const re = (el, tag, cls) => { if (!el || el.tagName === tag) return; const n = document.createElement(tag); n.innerHTML = el.innerHTML; if (el.id) n.id = el.id; if (cls) n.className = cls; el.replaceWith(n); };
    re(ph, app ? 'H1' : 'P');
    if (pre) re(pre.querySelector(':scope > h1, :scope > div.h1'), app ? 'DIV' : 'H1', app ? 'h1' : '');
  };
  new MutationObserver(swapHeading).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  swapHeading();
  // the home has its own title as the h1 (buildHome), so the line above the app is taken out there and put back on every other screen
  let headLine = null;
  function syncHead() {
    const ph = $('pagehead');
    if (S.page === 'home') { if (ph) { headLine = ph; ph.remove(); } } else if (!ph && headLine) { $('subnav').before(headLine); swapHeading(); }
  }
  // line drawings of the ten puzzles, 48 x 48 (from the approved design)
  const GLYPHS = (() => {
    const iso = [(u, v) => [24 + (u - v) * 18, 4 + (u + v) * 10], (u, v) => [6 + u * 18, 14 + u * 10 + v * 20], (u, v) => [24 + u * 18, 24 - u * 10 + v * 20]];
    const seg = (a, b) => 'M' + a.map((v) => v.toFixed(1)).join(' ') + 'L' + b.map((v) => v.toFixed(1)).join(' ');
    const cube = (n) => iso.map((F) => { let s = ''; for (let i = 0; i <= n; i++) s += seg(F(i / n, 0), F(i / n, 1)) + seg(F(0, i / n), F(1, i / n)); return s; }).join('');
    const poly = (n, r, a0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i * 2 * Math.PI) / n; return [24 + r * Math.cos(a), 24 + r * Math.sin(a)]; });
    const ring = (p) => p.map((q, i) => seg(q, p[(i + 1) % p.length])).join('');
    const circ = (x, y, r) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0';
    const G = { '2x2': cube(2), '3x3': cube(3), '4x4': cube(4), '5x5': cube(5), '6x6': cube(6) };
    { const A = [24, 5], B = [4, 41], D = [44, 41], m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; let s = ring([A, B, D]); for (const t of [1 / 3, 2 / 3]) s += seg(m(A, B, t), m(A, D, t)) + seg(m(B, A, t), m(B, D, t)) + seg(m(D, A, t), m(D, B, t)); G.Pyraminx = s; }
    G.Skewb = cube(1) + iso.map((F) => ring([F(0.5, 0), F(1, 0.5), F(0.5, 1), F(0, 0.5)])).join('');
    { const o = poly(10, 20.5, -Math.PI / 2), p = poly(5, 12.5, -Math.PI / 2), q = poly(5, 6, -Math.PI / 2 + Math.PI / 5); G.Megaminx = ring(o) + ring(p) + p.map((a, i) => seg(a, o[i * 2])).join('') + ring(q) + q.map((a, i) => seg(a, [(p[i][0] + p[(i + 1) % 5][0]) / 2, (p[i][1] + p[(i + 1) % 5][1]) / 2])).join(''); }
    { const [T, L, R] = iso, c = T(0.5, 0.5); G['Square-1'] = cube(1) + [[0.3, 0], [0.7, 0], [1, 0.3], [1, 0.7], [0.7, 1], [0.3, 1], [0, 0.7], [0, 0.3]].map((p) => seg(c, T(...p))).join('') + seg(L(0, 1 / 3), L(1, 1 / 3)) + seg(L(0, 2 / 3), L(1, 2 / 3)) + seg(R(0, 1 / 3), R(1, 1 / 3)) + seg(R(0, 2 / 3), R(1, 2 / 3)) + seg(L(0.35, 0), L(0.35, 1)) + seg(R(0.65, 0), R(0.65, 1)); }
    G.Clock = circ(24, 24, 20.5) + [13, 24, 35].flatMap((x) => [13, 24, 35].map((y) => circ(x, y, 4) + seg([x, y], [x + (y - 24) / 5.5, y - 3]))).join('');
    return G;
  })();
  const glyph = (f) => '<svg class="glyph" viewBox="0 0 48 48" aria-hidden="true"><path d="' + (GLYPHS[f] || GLYPHS['3x3']) + '"/></svg>';

  // ---------- Home ----------
  // a small cube that draws itself (the site's own renderer); o: { state, scheme, mask, glow, yaw, pitch, zoom }
  // Course pages on a wide screen: the 3D cube follows the text, but stops above the bands under the lesson (it must never lie on top of them)
  (() => {
    const cases = document.getElementById('cases'), stage = document.getElementById('stage');
    if (!cases || !stage || !window.ResizeObserver) return;
    let last = '';
    const fit = () => {
      const band = document.body.classList.contains('flow') && window.innerWidth > 900 ? document.getElementById('courseend') : null, main = stage.parentNode;
      const v = band && band.offsetHeight ? Math.max(0, Math.round(main.getBoundingClientRect().bottom - parseFloat(getComputedStyle(main).paddingBottom) - band.getBoundingClientRect().top)) + 'px' : '';
      if (v !== last) { last = v; stage.style.marginBottom = v; }
    };
    const ro = new ResizeObserver(fit); ro.observe(cases); ro.observe(stage.parentNode);
    new MutationObserver(fit).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', fit);
  })();
  function cubePic(cv, o) {
    cv._o = o;
    const draw = () => {
      const w = cv.clientWidth, h = cv.clientHeight, dpr = window.devicePixelRatio || 1;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const n = cv._o;
      if (n.model) Z.render(c, w, h, n.model, { yaw: n.yaw || 0, pitch: n.pitch || 0, zoom: n.zoom || 0.95 });
      else C.draw3D(c, w, h, n.state, { yaw: n.yaw === undefined ? -0.62 : n.yaw, pitch: n.pitch === undefined ? 0.5 : n.pitch, scheme: n.scheme || 'yellow', mask: n.mask || 'full', zoom: n.zoom || 0.95, anim: n.anim, hits: n.hits, glow: n.glow, letters: cb });
    };
    cv._draw = draw;
    if (window.ResizeObserver) new ResizeObserver(draw).observe(cv); else requestAnimationFrame(draw);
    return draw;
  }
  const stateOf = (text) => { const s = C.solved(); if (text) C.applyMoves(s, C.parseAlg(text)); return s; };
  // the big cube on Home: drag a side to turn it, drag beside it to look around
  function heroCube(cv, say) {
    const o = { state: stateOf("R U F' L"), yaw: -0.62, pitch: 0.5, zoom: 0.9, anim: null, hits: null };
    const draw = cubePic(cv, o);
    let log = C.parseAlg("R U F' L"), turned = [], queue = [], run = null, drag = null;
    const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paint = () => { o.hits = o.anim ? null : []; draw(); if (o.hits) cv._hits = o.hits; };
    const step = () => {
      if (run || !queue.length) return;
      const q = queue.shift(), dur = still() ? 1 : q.fast ? 150 : 260;
      let t0 = null;
      run = q;
      const tick = (now) => {
        if (!cv.isConnected) return;
        if (t0 === null) t0 = now;
        const f = Math.min(1, (now - t0) / dur), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
        o.anim = f < 1 ? { axis: q.mv.axis, layers: q.mv.layers, angle: (q.mv.q * Math.PI / 2) * e } : null;
        if (f === 1) C.applyMove(o.state, q.mv);
        paint();
        if (f < 1) { requestAnimationFrame(tick); return; }
        run = null;
        if (q.done) q.done();
        step();
      };
      requestAnimationFrame(tick);
    };
    const turn = (mv, fast, done) => { queue.push({ mv, fast, done }); step(); };
    const note = () => say(turned.length ? 'You turned' : 'Solved. Drag a side to turn it', turned.slice(-9).join('  '));
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => {
      const p = at(e);
      drag = { x: e.clientX, y: e.clientY, hit: queue.length || run ? null : hitAt(cv._hits, p[0], p[1]) };
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (drag.hit) {
        if (Math.hypot(dx, dy) < 14) return;
        const mv = cubeDragMove(drag.hit, dx, dy, 3);
        drag = null;
        if (mv) { log.push(mv); turned.push(mv.text); turn(mv); note(); }
        return;
      }
      o.yaw += dx * 0.01; o.pitch = Math.max(-1.2, Math.min(1.2, o.pitch + dy * 0.01));
      drag.x = e.clientX; drag.y = e.clientY;
      if (!o.anim) paint();
    });
    const end = () => { drag = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    requestAnimationFrame(paint);
    return {
      scramble() {
        if (run || queue.length) return;
        const f = 'RULFDB';
        let l = '';
        for (let n = 0; n < 8;) {
          const m = f[Math.floor(Math.random() * 6)];
          if (m === l) continue;
          l = m; n++;
          const mv = C.parseAlg(m + ['', "'", '2'][Math.floor(Math.random() * 3)])[0];
          log.push(mv); turned.push(mv.text); turn(mv, true, n === 8 ? note : null);
        }
      },
      solve() {
        if (run || queue.length || !log.length) return;
        const back = C.invertMoves(log);
        log = []; turned = [];
        back.forEach((mv, i) => turn(mv, true, i === back.length - 1 ? note : null));
      },
    };
  }
  // the eight steps of the beginner course as pictures: [course step, picture, what you reach]
  const HOME_STEPS = [
    [0, { turns: "R U R' U'", mask: 'full' }, 'Learn what R, U and F mean, and the four moves you need in almost every step.'],
    [1, { turns: 'z2', mask: 'cross', glow: (c) => Math.abs(c.home[0]) + Math.abs(c.home[1]) + Math.abs(c.home[2]) === 2 && c.home[1] < 0 }, 'A white plus sign on top, with each edge matching the centre next to it.'],
    [2, { turns: '', mask: 'layer1', glow: (c) => c.home[1] < 0 && !!c.home[0] && !!c.home[2] }, 'The whole white side is done, and the bottom row matches all around.'],
    [3, { turns: '', mask: 'f2l', glow: (c) => c.home[1] === 0 && !!c.home[0] && !!c.home[2] }, 'The four middle edges go in. Now two layers are finished.'],
    [4, { turns: '', mask: 'llcross', glow: (c) => c.home[1] > 0 && Math.abs(c.home[0]) + Math.abs(c.home[2]) === 1 }, 'A yellow plus sign on top. Only the edges matter here.'],
    [5, { turns: '', mask: 'lledges', glow: (c) => c.home[1] > 0 && Math.abs(c.home[0]) + Math.abs(c.home[2]) === 1 }, 'Each edge of the yellow cross also matches the centre of its side.'],
    [6, { turns: "R U R' U' R U R' U' D R U R' U' R U R' U' R U R' U' R U R' U' D'", mask: 'full', glow: (c) => c.home[1] > 0 && !!c.home[0] && !!c.home[2], pitch: -0.5 }, 'Every top corner sits in its right place, even if it is still turned.'],
    [7, { turns: '', mask: 'full', glow: (c) => c.home[1] > 0 && !!c.home[0] && !!c.home[2] }, 'Turn every corner until yellow is on top. The cube is solved.'],
  ];
  function buildHome(box) {
    const wrap = document.createElement('div');
    wrap.className = 'home';
    const add = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (parent || wrap).appendChild(e); return e; };
    // what leads to a page of its own is a real link with that page's address (search engines, "open in a new tab"); the app still switches in place
    const press = (parent, cls, go, href, text) => {
      const b = add(href ? 'a' : 'button', cls, text, parent);
      if (!href) { b.type = 'button'; b.onclick = go; return b; }
      b.href = href;
      b.onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(); }; // a new tab or window: the browser follows the address
      return b;
    };
    const to = (path) => (RT && path ? atPath(path) : '');
    const toTool = (id) => to(window.TT_ROUTES && window.TT_ROUTES.TOOLS[id]);
    const toSet = (s) => to(RT && (COURSES.includes(s) ? RT.coursePath(s) : ALGSETS.includes(s) ? RT.setPath(s) : ''));
    const toStep = (co, g) => to(RT && (RT.hasStepPage(co, g) ? RT.stepPath(co, g) : RT.coursePath(co)));
    const band = (cls) => add('section', cls, '', add('div', 'band ' + cls + '-band'));
    const news = () => { location.href = BASE + 'news/'; };

    // ----- the top: what this is, the one main button, a cube to turn -----
    const hero = band('hero'), words = add('div', 'herowords', '', hero), cta = add('div', 'ctas');
    const pick = (lv, set) => () => { level = lv; keep('tt-level', lv); if (lv === 'new') keep('tt-first', set.id || 'Beginner'); askNext = true; selectSet(set); }; // tt-first: the course a new learner chose, which Home continues
    const NC = COURSES.find((c) => (c.id || 'Beginner') === raw('tt-first')) || BEGIN; // the course picked under "I'm new" (Skewb, 2x2, ...), else the 3x3 beginner course
    if (!level) { // first visit
      add('h1', '', 'Learn to solve the cube', words);
      add('p', 'lead', 'Watch a step on the big cube. Then do the same on your own cube.', words);
      words.appendChild(cta);
      const newBtn = press(cta, 'cta', () => pickFirstPuzzle(newBtn, pick), toSet(BEGIN), "I'm new. Teach me");
      press(cta, 'alt', () => { level = 'fast'; keep('tt-level', level); document.getElementById('puzzles').scrollIntoView({ behavior: 'smooth' }); }, '', 'I can solve it already');
      press(cta, 'alt', pick('new', FULL), toTool('FULL'), 'Help me solve my cube');
    } else {
      const n = streakNow();
      add('h1', '', 'Welcome back', words);
      add('p', 'lead', n > 1 ? n + '-day streak' : 'Watch a step on the big cube. Then do the same on your own cube.', words);
      words.appendChild(cta);
      const next = level === 'new' ? NC.g.find((g) => !learned.has(stepKey(NC, g))) : null;
      let last = null;
      try { last = JSON.parse(localStorage.getItem('tt-last')); } catch (e) { /* ignore */ }
      const lastSet = last && [...COURSES, ...SETS].find((s) => s.id === last[0]);
      const main = (title, sub, go, href) => { const b = press(cta, 'cta two', go, href); add('span', '', title, b); add('small', '', sub, b); return b; };
      if (next) {
        const done = stepsDone(NC);
        main(next.n, done ? 'Continue the course' : 'Start the course', () => gotoStep(NC, next), toStep(NC, next));
        add('div', 'progress', '', cta).innerHTML = '<i style="width:' + Math.round(100 * done / NC.g.length) + '%"></i>';
        add('small', 'steps', done + ' of ' + NC.g.length + ' steps done', cta);
      } else if (lastSet) main(lastSet.n + ' · ' + last[1], 'Continue where you left off', () => { selectSet(lastSet, last[1]); showDetail(); }, toSet(lastSet));
      else main('Browse algorithms', 'F2L, OLL, PLL', () => { askNext = true; selectSet(algSet); }, toSet(algSet));
      press(cta, 'alt', () => selectSet(FULL), toTool('FULL'), 'Help me solve my cube');
    }
    const side = add('div', 'heroside', '', hero), big = add('canvas', 'herocube', '', side);
    big.setAttribute('role', 'img'); big.setAttribute('aria-label', 'A 3D cube you can turn');
    const under = add('div', 'herobar', '', side), trail = add('span', 'trail', '', under), said = add('span', '', 'Drag a side to turn it', trail), moves = add('b', 'notr', '', trail);
    const cube = heroCube(big, (text, m) => { said.textContent = text; moves.textContent = m ? ' ' + m : ''; });
    press(under, 'textbtn', cube.scramble, '', 'Scramble');
    press(under, 'textbtn', cube.solve, '', 'Solve it');

    // ----- a returning visitor: what is waiting today -----
    if (level) {
      const t = band('today');
      add('h2', '', 'Today', t);
      const list = add('div', 'todaylist', '', t);
      const row = (label, value, go, href) => { const b = press(list, 'trow2' + (go ? '' : ' off'), go, go ? href : ''); add('span', '', label, b); if (value) add('b', 'notr', value, b); if (!go) b.setAttribute('aria-disabled', 'true'); };
      const due = dueCount(), mine = daily[dayKey()];
      row(due ? 'Reviews due' : 'Nothing to review', due ? String(due) : '', due ? () => selectSet(TRAIN) : null, toTool('TRAIN'));
      row("Today's scramble", mine ? fmtTime(mine) : '', startDaily, toTool('TIMER'));
      if (level === 'new') row('Move practice', '', () => selectSet(DRILL), toTool('DRILL')); else row('Solve analysis', '', () => selectSet(ANALYZE), toTool('ANALYZE'));
      row('Timer', '', () => selectSet(TIMER), toTool('TIMER'));
      row('Free play', '', () => selectSet(PLAY), toTool('PLAY'));
      if (days.length) {
        const done = today.d === dayKey() ? today.n : 0, goal = add('div', 'goalbox', '', t);
        add('span', '', "Today's goal", goal);
        add('div', 'progress', '', goal).innerHTML = '<i style="width:' + Math.min(100, 100 * done / GOAL) + '%"></i>';
        add('small', '', Math.min(done, GOAL) + ' of ' + GOAL + ' done' + (done >= GOAL ? ' ✔' : ''), goal);
      }
      press(t, 'textbtn', () => {
        level = level === 'new' ? 'fast' : 'new';
        keep('tt-level', level);
        if (level === 'new') keep('tt-first', ''); // asked for the beginner course: the 3x3 one
        showPage('home');
      }, '', level === 'new' ? 'I can already solve the cube' : 'Show me the beginner course');
    }

    // ----- the eight steps -----
    const st = band('steps'), sh = add('div', 'stepshead', '', st);
    add('h2', '', 'Eight small steps to a solved 3x3 cube', sh);
    add('p', '', 'One step a day is fine. Being fast comes later.', sh);
    const scroll = add('div', 'stepscroll', '', st), rail = add('ol', 'steprail', '', scroll), goal = add('p', 'stepgoal', '', st);
    const items = [];
    let now = Math.min(HOME_STEPS.length - 1, Math.max(0, BEGIN.g.findIndex((g) => !learned.has(stepKey(BEGIN, g)))));
    const choose = (i) => {
      now = i;
      items.forEach((x, j) => {
        x.li.classList.toggle('on', j === i);
        x.li.classList.toggle('done', j <= i);
        x.cv._o.glow = j === i ? HOME_STEPS[j][1].glow || null : null;
        x.cv._draw();
      });
      goal.textContent = HOME_STEPS[i][2];
    };
    HOME_STEPS.forEach(([n, pic], i) => {
      const g = BEGIN.g[n];
      if (!g) return;
      const li = add('li', '', '', rail), a = press(li, 'stepcard', () => gotoStep(BEGIN, g), toStep(BEGIN, g));
      const cv = add('canvas', '', '', a);
      cv.setAttribute('aria-hidden', 'true');
      add('i', 'dot', '', a);
      add('span', '', tr(g.n).split(' · ').pop(), a).classList.add('notr');
      cubePic(cv, { state: stateOf(pic.turns), mask: pic.mask, pitch: pic.pitch, zoom: 0.95 });
      a.onmouseenter = a.onfocus = () => choose(i);
      items.push({ li, cv });
    });
    choose(now);

    // ----- for parents -----
    const par = band('parents');
    add('h2', '', 'For parents', par);
    const pt = add('div', '', '', par);
    add('p', '', 'Everything is free. No account is needed, there are no ads, and it works offline. Your progress is saved on your device.', pt);
    const pl = add('div', 'plinks', '', pt);
    if (gearOn()) press(pl, 'ul', () => openGear('home'), to('buying-guide/'), 'Which cube should I buy?');
    add('a', 'ul', 'How we make this', pl).href = to('how-we-make-this/') || BASE + 'how-we-make-this/';
    add('a', 'ul', 'Cubing news', pl).href = BASE + 'news/';

    // ----- another puzzle -----
    const pz = band('puzzles');
    pz.parentNode.id = 'puzzles';
    const left = add('div', 'pzleft', '', pz), right = add('div', 'pzright', '', pz);
    add('h2', '', 'Another puzzle?', left);
    const grid = add('div', 'pzgrid', '', left), name = add('span', 'pzname notr', '', right), courses = add('div', 'pzcourses', '', right), picks = [];
    const show = (f) => {
      picks.forEach(([x, b]) => { b.classList.toggle('on', x === f); b.setAttribute('aria-pressed', x === f ? 'true' : 'false'); });
      name.textContent = f;
      courses.textContent = '';
      for (const c of coursesOf(f).flat()) press(courses, 'notr', () => { askNext = true; selectSet(c); }, toSet(c), tr(itemLabel(c)));
    };
    for (const f of LEARN_FAMS.filter((x) => coursesOf(x).flat().length)) {
      const b = press(grid, 'pzbtn notr', () => show(f), '');
      b.innerHTML = glyph(f) + '<span>' + f + '</span>';
      picks.push([f, b]);
    }
    show('3x3');

    // ----- what next: three doors -----
    const doors = add('div', 'band doors-band'), row = add('div', 'doors', '', doors);
    // while the pointer (or the keyboard focus) is on a door, its picture moves; it stops when the pointer leaves
    const lively = (a, frame, rest) => {
      let id = 0, t0 = 0;
      const tick = (now) => { if (!t0) t0 = now; frame((now - t0) / 1000); id = requestAnimationFrame(tick); };
      const on = () => { if (id || stillMotion.matches) return; t0 = 0; id = requestAnimationFrame(tick); };
      const off = () => { if (!id) return; cancelAnimationFrame(id); id = 0; rest(); };
      a.addEventListener('mouseenter', on); a.addEventListener('focus', on);
      a.addEventListener('mouseleave', off); a.addEventListener('blur', off);
    };
    const door = (cls, go, href, title, text) => {
      const a = press(row, 'door ' + cls, go, href), art = add('span', 'art', '', a);
      art.setAttribute('aria-hidden', 'true');
      add('b', '', title, a);
      add('span', 'dtext', text, a);
      return art;
    };
    const zart = door('d-timer', () => selectSet(TIMER), toTool('TIMER'), 'Timer', 'Mix up your cube and beat your best time.');
    zart.innerHTML = '<span class="zero notr">0.00</span>';
    { const z = zart.firstChild; lively(zart.parentNode, (s) => { z.textContent = Math.min(20, s).toFixed(2); }, () => { z.textContent = '0.00'; }); } // runs to 20 seconds, then waits
    const art = door('d-news', news, BASE + 'news/', 'Cubing news', 'Competitions, records and new puzzles');
    cubePic(add('canvas', 'topcube', '', art), { state: stateOf(''), zoom: 0.95 });
    art.insertAdjacentHTML('beforeend', '<svg class="podium" viewBox="0 0 280 160"><path d="M3 157V72h91V3h92v95h91v59zM94 72v85M186 98v59"/><g class="notr"><text x="140" y="96">1</text><text x="49" y="128">2</text><text x="231" y="141">3</text></g></svg>');
    if (gearOn()) {
      const trio = door('d-gear', () => openGear('home'), to('buying-guide/'), 'Which cube should I buy?', 'Cubes, timers and more, for every level');
      trio.classList.add('trio');
      const spin = [add('canvas', '', '', trio)];
      cubePic(spin[0], { state: stateOf(''), zoom: 0.95 });
      for (const p of ['Pyraminx', 'Megaminx']) {
        const cv = add('canvas', '', '', trio);
        try { cubePic(cv, { model: Z.start(p, [], '', false), zoom: 0.95 }); spin.push(cv); } catch (e) { cv.remove(); }
      }
      const yaw0 = spin.map((cv) => cv._o.yaw);
      lively(trio.parentNode, (s) => { spin.forEach((cv, i) => { cv._o.yaw = (yaw0[i] === undefined ? (cv._o.model ? 0 : -0.62) : yaw0[i]) + s * 1.6; cv._draw(); }); },
        () => { spin.forEach((cv, i) => { cv._o.yaw = yaw0[i]; cv._draw(); }); });
    }
    box.appendChild(wrap);
  }

  // ---------- buying guide: which cube to buy (all content comes from window.GEAR in data/gear.js) ----------
  // Shop links: the ONE place for affiliate codes. Key = the shop's name exactly as in data/gear.js (links[].n, e.g. 'GAN', 'MoYuStore', 'Amazon.in').
  //   add: 'ref=X'      appended to every address of that shop (after ? or &)
  //   wrap: (u) => …    builds the tracking address from the plain one (for example an Awin deeplink)
  // A link counts as paid (rel="sponsored", an "Ad" label, the disclosure line) ONLY when add or wrap really changed the address
  // and the result is an https address. Without a code the link stays plain. Paid links never move up: the order is editorial.
  // Example: 'GAN': { add: 'sca_ref=XXXX' },  'MoYuStore': { wrap: (u) => 'https://www.awin1.com/cread.php?awinmid=67352&awinaffid=PUBID&ued=' + encodeURIComponent(u) },
  const SHOP_LINKS = {
  };
  // ---- shop routing: pure functions, no page access (the routing test cuts this block out and runs it) ----
  // Time zone -> country, for the countries of GEAR.regions only. A = America/, E = Europe/, S = Asia/, P = Pacific/. Other Europe/* -> eu, Australia/* -> AU.
  const TZ_ZONES = {
    US: 'A/New_York A/Detroit A/Kentucky/Louisville A/Kentucky/Monticello A/Indiana/Indianapolis A/Indiana/Vincennes A/Indiana/Winamac A/Indiana/Marengo A/Indiana/Petersburg A/Indiana/Vevay A/Chicago A/Indiana/Tell_City A/Indiana/Knox A/Menominee A/North_Dakota/Center A/North_Dakota/New_Salem A/North_Dakota/Beulah A/Denver A/Boise A/Phoenix A/Los_Angeles A/Anchorage A/Juneau A/Sitka A/Metlakatla A/Yakutat A/Nome A/Adak P/Honolulu A/Indianapolis A/Fort_Wayne A/Louisville US/Eastern US/Central US/Mountain US/Pacific US/Alaska US/Hawaii US/Arizona EST5EDT CST6CDT MST7MDT PST8PDT',
    CA: 'A/St_Johns A/Halifax A/Glace_Bay A/Moncton A/Goose_Bay A/Toronto A/Montreal A/Nipigon A/Thunder_Bay A/Iqaluit A/Pangnirtung A/Winnipeg A/Rainy_River A/Resolute A/Rankin_Inlet A/Regina A/Swift_Current A/Edmonton A/Cambridge_Bay A/Yellowknife A/Inuvik A/Creston A/Dawson_Creek A/Fort_Nelson A/Whitehorse A/Dawson A/Vancouver A/Atikokan A/Blanc-Sablon Canada/Atlantic Canada/Eastern Canada/Central Canada/Mountain Canada/Pacific Canada/Newfoundland',
    PR: 'A/Puerto_Rico', VI: 'A/St_Thomas', GU: 'P/Guam', AS: 'P/Pago_Pago', MP: 'P/Saipan', UM: 'P/Midway P/Wake',
    GB: 'E/London E/Belfast GB', IE: 'E/Dublin Eire', IM: 'E/Isle_of_Man', JE: 'E/Jersey', GG: 'E/Guernsey',
    DE: 'E/Berlin E/Busingen', AT: 'E/Vienna', CH: 'E/Zurich', LI: 'E/Vaduz', ES: 'E/Madrid Africa/Ceuta Atlantic/Canary', AD: 'E/Andorra',
    PT: 'E/Lisbon Atlantic/Madeira Atlantic/Azores Portugal', IS: 'Atlantic/Reykjavik Iceland', CY: 'S/Nicosia S/Famagusta E/Nicosia',
    AU: 'Antarctica/Macquarie', NZ: 'P/Auckland P/Chatham NZ', IN: 'S/Kolkata S/Calcutta', JP: 'S/Tokyo Japan', KR: 'S/Seoul ROK',
    CN: 'S/Shanghai S/Urumqi S/Chongqing S/Chungking S/Harbin S/Kashgar PRC', VN: 'S/Ho_Chi_Minh S/Saigon',
    HK: 'S/Hong_Kong Hongkong', MO: 'S/Macau S/Macao', TW: 'S/Taipei ROC', SG: 'S/Singapore Singapore', MY: 'S/Kuala_Lumpur S/Kuching', TH: 'S/Bangkok',
    PH: 'S/Manila', ID: 'S/Jakarta S/Pontianak S/Makassar S/Ujung_Pandang S/Jayapura', BN: 'S/Brunei', KH: 'S/Phnom_Penh', LA: 'S/Vientiane',
    MM: 'S/Yangon S/Rangoon', MN: 'S/Ulaanbaatar S/Ulan_Bator S/Hovd S/Choibalsan',
    BR: 'A/Noronha A/Belem A/Fortaleza A/Recife A/Araguaina A/Maceio A/Bahia A/Sao_Paulo A/Campo_Grande A/Cuiaba A/Santarem A/Porto_Velho A/Boa_Vista A/Manaus A/Eirunepe A/Rio_Branco Brazil/East Brazil/West',
    MX: 'A/Mexico_City A/Cancun A/Merida A/Monterrey A/Matamoros A/Chihuahua A/Ciudad_Juarez A/Ojinaga A/Mazatlan A/Bahia_Banderas A/Hermosillo A/Tijuana Mexico/General',
    AR: 'A/Argentina/Buenos_Aires A/Argentina/Cordoba A/Argentina/Salta A/Argentina/Jujuy A/Argentina/Tucuman A/Argentina/Catamarca A/Argentina/La_Rioja A/Argentina/San_Juan A/Argentina/Mendoza A/Argentina/San_Luis A/Argentina/Rio_Gallegos A/Argentina/Ushuaia A/Buenos_Aires A/Cordoba',
    CO: 'A/Bogota', CL: 'A/Santiago A/Punta_Arenas P/Easter', PE: 'A/Lima', VE: 'A/Caracas', EC: 'A/Guayaquil P/Galapagos', BO: 'A/La_Paz', PY: 'A/Asuncion',
    UY: 'A/Montevideo', CR: 'A/Costa_Rica', PA: 'A/Panama', GT: 'A/Guatemala', HN: 'A/Tegucigalpa', SV: 'A/El_Salvador', NI: 'A/Managua', DO: 'A/Santo_Domingo', CU: 'A/Havana Cuba',
  };
  const TZ2CC = {};
  for (const cc in TZ_ZONES) for (const z of TZ_ZONES[cc].split(' ')) TZ2CC[z.replace(/^A\//, 'America/').replace(/^E\//, 'Europe/').replace(/^S\//, 'Asia/').replace(/^P\//, 'Pacific/')] = cc;
  const TZ_NOT_EU = /^Europe\/(Moscow|Kirov|Volgograd|Samara|Ulyanovsk|Astrakhan|Saratov|Kaliningrad|Minsk|Istanbul|Simferopol)$/;
  const SHOP_KINDS = ['product', 'search', 'home'];
  const routeList = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined && x !== '') : []);
  function regionOfCc(regions, cc) { return (cc && regions.find((r) => routeList(r.cc).includes(cc))) || null; }
  function tzGuess(regions, tz) { // {region, cc} from a time zone, or null
    if (!tz || /^(UTC|GMT|UCT|Etc\/|Factory|Universal|Zulu)/.test(tz)) return null;
    const cc = TZ2CC[tz], r = regionOfCc(regions, cc);
    if (r) return { region: r, cc };
    const fall = /^Australia\//.test(tz) ? 'au' : /^Europe\//.test(tz) && !TZ_NOT_EU.test(tz) ? 'eu' : '';
    const f = fall && regions.find((x) => x.id === fall);
    return f ? { region: f, cc: '' } : null;
  }
  // env: { kept, tz, locales: [...], lang }. Returns { id, cc, auto: the region without the stored choice }.
  function guessRegion(regions, env) {
    const world = regions.find((r) => r.id === 'world') || regions[regions.length - 1];
    const find = () => {
      const t = tzGuess(regions, env.tz);
      if (t) return t;
      for (const loc of routeList(env.locales)) {
        const m = /^[a-z]{2,3}(?:[-_][A-Za-z]{4})?[-_]([A-Za-z]{2}|419)\b/.exec(String(loc));
        if (!m) continue;
        if (m[1] === '419') { const l = regions.find((r) => r.id === 'latam'); if (l) return { region: l, cc: '' }; continue; }
        const cc = m[1].toUpperCase(), r = regionOfCc(regions, cc);
        if (r) return { region: r, cc };
      }
      const id = { de: 'de', hi: 'in', ja: 'jp', vi: 'vn', zh: 'asia', pt: 'br', es: 'latam', fr: 'eu', pl: 'eu', it: 'eu' }[env.lang] || 'world';
      return { region: regions.find((r) => r.id === id) || world, cc: '' };
    };
    const auto = find(), kept = regions.find((r) => r.id === env.kept); // old saved ids (us uk de eu au in asia world) are all still regions
    return { id: (kept || auto.region).id, cc: kept && kept !== auto.region ? '' : auto.cc, auto: auto.region.id };
  }
  function routeHref(l, cc, regions, shopLinks) { // { href, aff } or null: the address of one shop link, with a code only if SHOP_LINKS adds one
    let plain = String(l.url || '');
    if (cc && l.kind === 'search' && l.q) { // Mercado Libre: the country's own site
      const local = regions.find((r) => routeList(l.regions).includes(r.id) && routeList(r.shops).some((s) => s.n === l.n && s.byCc && s.byCc[cc]));
      if (local) plain = local.shops.find((s) => s.n === l.n).byCc[cc] + encodeURIComponent(l.q);
    }
    if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(plain)) return null;
    const c = Object.prototype.hasOwnProperty.call(shopLinks, l.n) ? shopLinks[l.n] || {} : {};
    let href = plain;
    try {
      const wrap = typeof c.wrap === 'function' ? c.wrap : typeof c.url === 'function' ? c.url : null; // url: the old name of wrap
      if (wrap) href = String(wrap(plain));
      else if (typeof c.add === 'string' && c.add.trim()) href = plain + (plain.includes('?') ? '&' : '?') + c.add.trim().replace(/^[?&]/, '');
    } catch (e) { href = plain; }
    if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(href)) href = plain;
    return { href, aff: href !== plain };
  }
  // The buttons for one product in one region: primary (at most 3, best fit first), rest (in "All shops"), notes.
  function routeShops(p, regionId, cc, regions, shopLinks) {
    const R = regions.find((r) => r.id === regionId) || regions.find((r) => r.id === 'world') || { id: regionId, chain: [regionId, 'world'] };
    const chain = routeList(R.chain).length ? routeList(R.chain) : [R.id, 'world'];
    let links = routeList(p.links);
    if (!links.length) links = routeList(p.shops).map((s) => Object.assign({ kind: 'product' }, s)); // data from before the regional links
    const all = [], names = new Set();
    for (const l of links) {
      if (!l || !l.n) continue;
      const L = routeHref(l, cc, regions, shopLinks);
      if (L) all.push({ n: String(l.n), kind: SHOP_KINDS.includes(l.kind) ? l.kind : 'product', regions: routeList(l.regions), href: L.href, aff: L.aff });
    }
    const primary = [];
    for (const id of chain) for (const kind of SHOP_KINDS) for (const s of all) {
      if (primary.length < 3 && s.kind === kind && s.regions.includes(id) && !names.has(s.n)) { names.add(s.n); primary.push(s); }
    }
    const rest = [], seen = new Set(primary.map((s) => s.href));
    for (const s of all) if (!seen.has(s.href)) { seen.add(s.href); rest.push(s); }
    const notes = [];
    if (R.note) notes.push(String(R.note));
    const maker = String(p.maker || '').trim().split(/[\s(,]+/)[0];
    if (R.makerNotes && maker && Object.prototype.hasOwnProperty.call(R.makerNotes, maker)) notes.push(String(R.makerNotes[maker]));
    return { region: R.id, primary, rest, notes };
  }
  // ---- end of shop routing ----
  const GEAR_GROUPS = ['Cubes', 'Other puzzles', 'Smart cubes', 'Timers and mats', 'Care', 'Accessories'];
  const GEAR_REGIONS_OLD = [['us', 'United States and Canada'], ['uk', 'United Kingdom'], ['de', 'Germany, Austria, Switzerland'], ['eu', 'Rest of Europe'], ['au', 'Australia and New Zealand'], ['in', 'India'], ['asia', 'Asia'], ['world', 'Other countries']];
  const gearRegions = () => { // GEAR.regions, or the old eight regions when an older data file is loaded
    const g = gearData(), list = g ? routeList(g.regions).filter((r) => r && r.id && r.name) : [];
    return list.length ? list : GEAR_REGIONS_OLD.map(([id, name]) => ({ id, name, cc: [], chain: [id].concat(id === 'de' ? ['eu'] : [], id === 'world' ? [] : ['world']) }));
  };
  function gearRegion() { // { id, cc, auto }: the stored choice, else time zone, browser language, app language. Read on the device, never sent or stored.
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* no time zone */ }
    return guessRegion(gearRegions(), { kept: raw('tt-region'), tz, locales: [...(navigator.languages || []), navigator.language || ''], lang: (window.i18n && window.i18n.lang) || 'en' });
  }
  const gearRegionName = (id) => (gearRegions().find((r) => r.id === id) || { name: id }).name;
  const GEAR_LEVEL = { budget: ['Budget', 1], mid: ['Mid-range', 2], flagship: ['Flagship', 3] };
  const G = { view: 'home', id: '' }; // what the guide shows: home | cat | product | guide | rules
  const gearData = () => { const g = window.GEAR; return g && typeof g === 'object' ? g : null; };
  // data/gear.js (600 KB) and its translations load only when the guide (or a search) needs them (tt-load.js, part 'gear')
  let gearFailed = false;
  const gearOn = () => !!(gearData() || (window.TT && !gearFailed)); // the guide can be offered
  const loadGear = () => need('gear').then(() => { if (RT && gearData()) RT.gearPaths(gearData()); }).catch(() => { gearFailed = !navigator.onLine ? false : true; throw new Error('gear'); });
  const gearList = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined && x !== '') : []);
  const gearCat = (id) => { const g = gearData(); return (g && gearList(g.cats).find((c) => c.id === id)) || null; };
  const gearProd = (id) => { const g = gearData(); return (g && gearList(g.products).find((p) => p.id === id)) || null; };
  const gearCatOf = (p) => (p ? gearCat(p.cat) : null);
  function gearProducts(cat) { // picks first, then the "also" list, then the rest of the category; each product once
    const out = [], seen = new Set(), g = gearData();
    const take = (p) => { if (p && !seen.has(p.id)) { seen.add(p.id); out.push(p); } };
    gearList(cat.picks).forEach((k) => take(gearProd(k.id)));
    gearList(cat.also).forEach((id) => take(gearProd(id)));
    if (g) gearList(g.products).filter((p) => p.cat === cat.id).forEach(take);
    return out;
  }
  function gearHash() {
    if (G.view === 'cat') return '#gear=cat:' + encodeURIComponent(G.id);
    if (G.view === 'product') return '#gear=' + encodeURIComponent(G.id);
    if (G.view === 'guide') return '#gear=guide:' + encodeURIComponent(G.id);
    if (G.view === 'rules') return '#gear=rules';
    if (G.view === 'find') return '#gear=find';
    return '#gear';
  }
  function openGear(view, id) { G.view = view || 'home'; G.id = id || ''; showPage('gear'); }
  const openGearLink = (hash) => { // #gear, #gear=<product id>, #gear=cat:<id>, #gear=guide:<id>, #gear=rules
    hash = hash === undefined ? location.hash : hash;
    const m = /^#gear(?:=([^&]{0,80}))?$/.exec(hash);
    if (!m) return false;
    if (!gearData() && window.TT && !gearFailed) { // the guide's data comes with the first visit to the guide: show it loading, then open the link
      openGear('home');
      loadGear().then(() => { if (S.page === 'gear') { navBack = true; openGearLink(hash); setTimeout(() => { navBack = false; }, 0); } }, () => { /* buildGear says so */ }); // the same history entry, not a new one
      return true;
    }
    let v = '';
    try { v = decodeURIComponent(m[1] || ''); } catch (e) { v = '\u0000'; }
    const k = /^(cat|guide):(.*)$/.exec(v), g = gearData();
    let view = null, id = '';
    if (!v) view = 'home';
    else if (v === 'rules') view = g && gearList(g.rules).length ? 'rules' : null;
    else if (v === 'find') view = g && window.GearFind ? 'find' : null;
    else if (k && k[1] === 'cat') { view = gearCat(k[2]) ? 'cat' : null; id = k[2]; }
    else if (k) { // a guide; one renamed in v75 is found by its old address in routes.js MOVED
      const mv = window.TT_ROUTES && window.TT_ROUTES.MOVED['buying-guide/guides/' + k[2] + '/'], gid = mv ? mv.split('/')[2] : k[2];
      view = g && gearList(g.guide).some((c) => c.id === gid) ? 'guide' : null; id = gid;
    }
    else { view = gearProd(v) ? 'product' : null; id = v; }
    if (!view) { openGear('home'); toast(g ? 'This link to the buying guide does not work (any more). Here is the whole guide.' : 'The buying guide could not be loaded. Check your internet connection and try again.'); return true; }
    openGear(view, id);
    return true;
  };
  function gearPic(puzzle, group, catId, px) { // a small drawing of the puzzle in the app's style, or a neutral icon (px: another size than 48)
    const size = px || 48, n = /^(\d)x\1$/.exec(puzzle || ''), model = ['Pyraminx', 'Skewb', 'Megaminx', 'Square-1'].includes(puzzle), clock = puzzle === 'Clock';
    if (n || model || clock) {
      const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d');
      cv.className = 'gpic'; cv.width = cv.height = size * dpr; cv.setAttribute('aria-hidden', 'true');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      try {
        if (n) C.draw3D(c, size, size, C.solved(+n[1]), { yaw: DEFAULT_VIEW.yaw, pitch: DEFAULT_VIEW.pitch, scheme: S.scheme, mask: 'full', zoom: 1.05 });
        else if (clock) Z.draw(c, size, 'Clock', '', false);
        else Z.render(c, size, size, Z.start(puzzle, [], '', false), { zoom: 0.95 });
      } catch (e) { /* an empty square is better than a broken page */ }
      return cv;
    }
    const I = { // simple line icons, drawn in the accent colour
      timer: '<rect x="3" y="9" width="18" height="10" rx="5"/><circle cx="8" cy="14" r="2"/><circle cx="16" cy="14" r="2"/><path d="M10 5h4"/>',
      mat: '<path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v5l9 4 9-4V8"/>',
      care: '<path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.5 6-11z"/>',
      bag: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      smart: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/><path d="M17 2.5a3 3 0 0 1 3 2"/>',
      clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
      puzzle: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 12h16M12 4v16"/>',
    };
    const key = puzzle === 'Clock' ? 'clock' : group === 'Timers and mats' ? (/mat/i.test(catId || '') ? 'mat' : 'timer') : group === 'Care' ? 'care' : group === 'Accessories' ? 'bag' : group === 'Smart cubes' ? 'smart' : 'puzzle';
    const s = document.createElement('span');
    s.className = 'gpic gicon'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24">' + I[key] + '</svg>';
    return s;
  }
  function copyGearLink(name) {
    const link = RT ? atPath(routeNow()) : location.origin + location.pathname + gearHash();
    if (TOUCH && navigator.share) { navigator.share({ title: 'TwistMentor · ' + name, url: link }).catch(() => {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => window.prompt(tr('Copy this link'), link)); else window.prompt(tr('Copy this link'), link);
  }
  function gearLink(box, label, catId) { // "Which timer to buy?" and the like, in other parts of the app; nothing when the guide has no such category
    const g = gearData();
    if (!g || (catId && !gearCat(catId))) return null;
    const b = document.createElement('button');
    b.className = 'link gearlink';
    b.textContent = label;
    b.onclick = () => openGear(catId ? 'cat' : 'home', catId);
    box.appendChild(b);
    return b;
  }
  const gearCatBy = (test) => { const g = gearData(); return (g && gearList(g.cats).find(test)) || null; };
  function buildGear(box) {
    if (!gearData() && window.TT) { // still loading: a quiet line, then the guide draws itself when its data has arrived
      const w = document.createElement('div'); w.className = 'gear gearwait'; const p = document.createElement('p'); p.textContent = 'Loading the buying guide…'; w.appendChild(p); box.appendChild(w);
      loadGear().then(() => { if (S.page === 'gear' && box.querySelector('.gearwait')) { box.textContent = ''; buildGear(box); showLink(); } },
        () => { p.textContent = 'The buying guide could not be loaded. Check your internet connection and try again.'; });
      return;
    }
    const g = gearData(), wrap = document.createElement('div');
    wrap.className = 'gear';
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null && text !== '') e.textContent = String(text); (to || wrap).appendChild(e); return e; };
    const paras = (list, to) => gearList(list).forEach((t) => el('p', '', t, to));
    const level = (lv, to) => { // price level: three dots and a word
      const L = GEAR_LEVEL[lv];
      if (!L) return null;
      const s = el('span', 'glevel', '', to);
      el('i', 'notr', '●'.repeat(L[1]) + '○'.repeat(3 - L[1]), s).setAttribute('aria-hidden', 'true');
      el('span', '', L[0], s);
      return s;
    };
    const status = (p, to) => {
      if (p.status === 'superseded') el('span', 'gtag old', 'Replaced', to);
      else if (p.status === 'discontinued') el('span', 'gtag old', 'Discontinued', to);
    };
    const back = (label, trail, go) => {
      const bar = el('button', 'backbar');
      el('b', '', '‹', bar).style.marginRight = '-6px';
      el('b', '', label, bar);
      if (trail) el('span', '', trail, bar);
      bar.onclick = go;
    };
    const head = (name, notr) => {
      const h = el('div', 'pickhead');
      el('h2', 'picktitle' + (notr ? ' notr' : ''), name, h);
      el('button', 'btn sharebtn', 'Copy link', h).onclick = () => copyGearLink(name);
    };
    const row = (to, pic, name, sub, go, mark, href) => { // one line of a list: picture or number, name, one line, arrow (href: a real link to its page)
      const b = el(href ? 'a' : 'button', 'step grow', '', el('li', '', '', to));
      if (href) b.href = href;
      if (pic) b.appendChild(pic); else if (mark) el('i', 'notr', mark, b);
      const sp = el('span', '', '', b);
      el('b', name.notr ? 'notr' : '', name.text, sp);
      if (sub) el('small', sub.notr ? 'notr' : '', sub.text, sp);
      el('em', 'arrow', '›', b).setAttribute('aria-hidden', 'true');
      b.onclick = href ? (e) => { e.preventDefault(); go(); } : go;
      return b;
    };
    const routed = (p, R) => routeShops(p, R.id, R.cc, gearRegions(), SHOP_LINKS);
    const anyAff = (list) => list.some((s) => s.aff);
    const pageAff = () => { const R = gearRegion(); return gearList(g && g.products).some((p) => { const x = routed(p, R); return anyAff(x.primary) || anyAff(x.rest); }); };
    const disclose = (to, amazon) => {
      const d = el('p', 'gdisclose', 'Some shop links are paid links (marked “Ad”): if you buy through one, TwistMentor gets a small commission. It costs you nothing extra and does not change the picks.', to);
      if (amazon) el('p', 'gdisclose', 'As an Amazon Associate I earn from qualifying purchases.', to);
      return d;
    };
    const cats = g ? gearList(g.cats).filter((c) => c && c.id && c.n) : [];
    if (!g || !cats.length) {
      el('h2', 'gtitle', 'Which cube should I buy?');
      el('p', 'empty', g ? 'The buying guide is still being written. Please look again soon.' : 'The buying guide could not be loaded. Check your internet connection and try again.');
      el('button', 'btn', 'Back to Home').onclick = () => showPage('home');
      box.appendChild(wrap);
      return;
    }
    const home = () => openGear('home');
    if (G.view === 'product' && !gearProd(G.id)) G.view = 'home';
    if (G.view === 'cat' && !gearCat(G.id)) G.view = 'home';
    if (G.view === 'guide' && !gearList(g.guide).some((c) => c.id === G.id)) G.view = 'home';
    if (G.view === 'rules' && !gearList(g.rules).length) G.view = 'home';
    if (G.view === 'find' && !window.GearFind) G.view = 'home';

    if (G.view === 'home') {
      const hero = el('div', 'ghero'), hw = el('div', '', '', hero);
      el('h2', 'gtitle', 'Which cube should I buy?', hw);
      el('p', 'glead', 'A buying guide for cubes, other puzzles, timers and everything around them.', hw);
      const how = el('div', 'setinfo ghow');
      el('p', '', 'Research-based: the picks come from shop reviews, buyer feedback, maker information and what experienced cubers use. We have not tested the products ourselves. No prices: they change too often, so each product shows a price level and links to shops.', how);
      if (g.updated) { const u = el('p', 'gdate', '', how); el('span', '', 'Last reviewed:', u); el('span', 'notr', ' ' + g.updated, u); }
      const note = gearList(g.note);
      if (note.length) {
        const fold = el('button', 'fold', 'How we choose', how), more = el('div', 'gfold', '', how);
        more.id = 'gear-how'; fold.setAttribute('aria-controls', more.id); fold.setAttribute('aria-expanded', 'false'); more.hidden = true;
        paras(note, more);
        fold.onclick = () => { more.hidden = !more.hidden; fold.setAttribute('aria-expanded', more.hidden ? 'false' : 'true'); };
      }
      if (pageAff()) disclose();
      // "first cube": the pick marked first; else the first budget pick of a 3x3 category
      let first = null;
      for (const c of cats) for (const k of gearList(c.picks)) if (!first && k.level === 'first' && gearProd(k.id)) first = k;
      if (!first) { const c3 = cats.find((c) => c.puzzle === '3x3' && c.group === 'Cubes'); if (c3) first = gearList(c3.picks).find((k) => gearProd(k.id)) || null; }
      if (first) {
        const p = gearProd(first.id), b = el('button', 'ybtn gstart', '', hw), s = el('span', '', '', b);
        el('b', '', 'First cube? Start here', s);
        el('small', 'notr', p.n, s);
        el('i', '', '›', b).setAttribute('aria-hidden', 'true');
        b.onclick = () => openGear('product', p.id);
      }
      if (window.GearFind) row(el('ul', 'glist gfindrow'), null, { text: 'Find my cube' }, { text: 'Choose what your cube should have' }, () => openGear('find'), '✓', RT ? atPath('buying-guide/find/') : '');
      const groups = GEAR_GROUPS.concat([...new Set(cats.map((c) => c.group || ''))].filter((x) => !GEAR_GROUPS.includes(x)));
      for (const grp of groups) {
        const mine = cats.filter((c) => (c.group || '') === grp);
        if (!mine.length) continue;
        el('h3', 'ghead', grp || 'More');
        const list = el('ul', 'glist');
        for (const c of mine) {
          const tops = gearList(c.picks).map((k) => gearProd(k.id)).filter(Boolean).map((p) => p.n).filter((n, i, all) => all.indexOf(n) === i).slice(0, 2);
          const count = gearProducts(c).length;
          row(list, gearPic(c.puzzle, c.group, c.id), { text: c.n }, tops.length ? { text: tops.join(' · '), notr: true } : count ? { text: count === 1 ? '1 product' : count + ' products' } : null, () => openGear('cat', c.id), null, RT ? atPath('buying-guide/' + gslug(c.id) + '/') : '');
        }
      }
      const guide = gearList(g.guide).filter((c) => c.id && c.n);
      if (guide.length) {
        const band = el('div', 'gband'), bw = el('div', '', '', band);
        el('h3', 'ghead', 'Buying basics', bw);
        el('p', 'gsub', 'What the words in the reviews mean and what to look for.', bw);
        const list = el('ul', 'glist', '', band);
        guide.forEach((c, i) => row(list, null, { text: c.n }, null, () => openGear('guide', c.id), String(i + 1), RT ? atPath('buying-guide/guides/' + gslug(c.id) + '/') : ''));
      }
      if (gearList(g.rules).length) {
        el('h3', 'ghead', 'Competitions');
        row(el('ul', 'glist'), null, { text: 'Competition rules for puzzles and timers' }, { text: 'What is allowed at official competitions' }, () => openGear('rules'), '§');
      }
      const foot = el('p', 'gfoot');
      el('button', 'linkbtn', 'Found a mistake? Report it', foot).onclick = () => reportMistake('Buying guide');
    } else if (G.view === 'cat') {
      const c = gearCat(G.id), items = gearProducts(c);
      back('All gear', 'Buying guide', home);
      head(c.n);
      const intro = gearList(c.intro);
      if (intro.length) { // the first lines only: the rest sits in a fold, so the picks are near the top
        const box = el('div', 'gintro');
        paras(intro.slice(0, 1), box);
        if (intro.length > 1) {
          const fold = el('button', 'fold', 'More on choosing', box), more = el('div', 'gfold', '', box);
          more.id = 'gear-intro'; fold.setAttribute('aria-controls', more.id); fold.setAttribute('aria-expanded', 'false'); more.hidden = true;
          paras(intro.slice(1), more);
          fold.onclick = () => { more.hidden = !more.hidden; fold.setAttribute('aria-expanded', more.hidden ? 'false' : 'true'); };
        }
      }
      const picks = [];
      for (const k of gearList(c.picks)) { // one card per product: a product picked twice shows both labels
        if (!gearProd(k.id)) continue;
        const same = picks.find((x) => x.id === k.id);
        if (same) same.labels.push(k.label || 'Pick'); else picks.push(Object.assign({}, k, { labels: [k.label || 'Pick'] }));
      }
      if (picks.length) {
        el('h3', 'ghead', picks.length === 1 ? 'The pick' : 'The picks');
        const grid = el('div', 'gcards' + (picks.length === 1 ? ' one' : ''));
        for (const k of picks) {
          const p = gearProd(k.id), card = el('button', 'gcard', '', grid);
          const top = el('span', 'gcardtop', '', card);
          for (const l of k.labels) el('span', 'gbadge', l, top);
          level(p.level || k.level, top);
          el('b', 'gname notr', p.n, card);
          if (p.maker || p.year) el('small', 'gmaker notr', [p.maker, p.year].filter(Boolean).join(' · '), card);
          if (p.oneLine) el('span', 'gone', p.oneLine, card);
          if (k.why) el('span', 'gwhy', k.why, card);
          el('span', 'gmore', 'Read the review ›', card);
          status(p, top);
          card.onclick = () => openGear('product', p.id);
        }
      }
      if (items.length > 1) { // the comparison table: name, level and the specs most products of the category share
        el('h3', 'ghead', 'Compare');
        const freq = new Map();
        for (const p of items) for (const s of gearList(p.specs)) if (Array.isArray(s) && s[0]) freq.set(s[0], (freq.get(s[0]) || 0) + 1);
        const cols = [...freq.entries()].filter((e) => e[1] >= 2 || items.length <= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map((e) => e[0]);
        const tw = el('div', 'gtable'), t = el('table', '', '', tw), tr0 = el('tr', '', '', el('thead', '', '', t));
        tw.tabIndex = 0; tw.setAttribute('role', 'region'); tw.setAttribute('aria-label', 'Compare');
        for (const h of ['Product', 'Price level'].concat(cols)) el('th', '', h, tr0).scope = 'col';
        const tb = el('tbody', '', '', t);
        for (const p of items) {
          const r = el('tr', '', '', tb), th = el('th', '', '', r);
          th.scope = 'row';
          const b = el('button', 'link notr', p.n, th);
          b.onclick = () => openGear('product', p.id);
          status(p, th);
          level(p.level, el('td', '', '', r));
          for (const col of cols) { const s = gearList(p.specs).find((x) => Array.isArray(x) && x[0] === col); const td = el('td', '', '', r); el('span', 'gcl', col, td); el('span', '', s ? s[1] : '–', td); }
        }
      }
      const pickIds = new Set(picks.map((k) => k.id)), rest = items.filter((p) => !pickIds.has(p.id));
      if (rest.length) {
        el('h3', 'ghead', picks.length ? 'Also worth a look' : 'Products');
        const list = el('ul', 'glist');
        for (const p of rest) {
          const b = row(list, null, { text: p.n, notr: true }, p.oneLine ? { text: p.oneLine } : null, () => openGear('product', p.id), '•');
          const tags = el('span', 'gtags', '', b.querySelector('span'));
          level(p.level, tags); status(p, tags);
          if (!tags.childNodes.length) tags.remove();
        }
      }
      if (!picks.length && !rest.length) el('p', 'empty', 'No products in this category yet.');
    } else if (G.view === 'product') {
      const p = gearProd(G.id), c = gearCatOf(p);
      if (c) back(c.n, 'Buying guide', () => openGear('cat', c.id)); else back('All gear', 'Buying guide', home);
      head(p.n, true);
      const meta = el('p', 'gmeta');
      if (p.maker) el('span', 'notr', p.maker, meta);
      if (p.year) el('span', 'notr', String(p.year), meta);
      level(p.level, meta);
      if (!meta.childNodes.length) meta.remove();
      if (p.status === 'superseded' || p.status === 'discontinued') {
        const n = el('div', 'gnote');
        el('b', '', p.status === 'superseded' ? 'Replaced by a newer model' : 'No longer made', n);
        el('span', '', p.status === 'superseded' ? 'It can still be a good buy while shops have it, but check the newer model first.' : 'Shops may still have it for a while. Look at the other picks of this category.', n);
        const nx = gearProd(p.by || p.replacedBy || p.superseded_by);
        if (nx && nx.id !== p.id) { const l = el('div', 'links', '', n); el('span', '', 'Newer model:', l); const b = el('button', 'link notr', nx.n, l); b.onclick = () => openGear('product', nx.id); }
      }
      if (p.oneLine || p.forWho) {
        const v = el('div', 'setinfo gverdict');
        if (p.oneLine) el('p', 'gone', p.oneLine, v);
        if (p.forWho) { const w = el('p', '', '', v); el('b', '', 'Who it is for:', w); w.append(' '); el('span', '', p.forWho, w); }
      }
      const specs = gearList(p.specs).filter((s) => Array.isArray(s) && s[0]);
      if (specs.length) {
        el('h3', 'ghead', 'Specs');
        const t = el('table', 'gspecs'), tb = el('tbody', '', '', t);
        for (const s of specs) { const r = el('tr', '', '', tb); el('th', '', s[0], r).scope = 'row'; el('td', '', s[1], r); }
      }
      const good = gearList(p.good), bad = gearList(p.bad);
      if (good.length || bad.length) {
        const pc = el('div', 'gpc');
        if (good.length) { const d = el('div', 'gpro', '', pc); el('h3', 'ghead', 'What people like', d); const ul = el('ul', '', '', d); good.forEach((x) => el('li', '', x, ul)); }
        if (bad.length) { const d = el('div', 'gcon', '', pc); el('h3', 'ghead', 'What to know', d); const ul = el('ul', '', '', d); bad.forEach((x) => el('li', '', x, ul)); }
      }
      const text = gearList(p.text);
      if (text.length) { el('h3', 'ghead', 'The review'); paras(text, el('div', 'gtext')); }
      const vers = gearList(p.versions).filter((x) => Array.isArray(x) && x[0]);
      if (vers.length) {
        el('h3', 'ghead', 'Versions');
        const t = el('table', 'gspecs'), tb = el('tbody', '', '', t);
        for (const x of vers) { const r = el('tr', '', '', tb); el('th', '', x[0], r).scope = 'row'; el('td', '', x[1] || '', r); }
      }
      // where to buy: a choice of region, up to three shops for it (best fit first), the other shops in a fold
      el('h3', 'ghead', 'Where to buy');
      const buy = el('div', 'gbuy');
      let R = gearRegion();
      const x0 = routed(p, R);
      if (!x0.primary.length && !x0.rest.length) el('p', 'gsub', 'No shop is listed for this product yet.', buy);
      else {
        const lab = el('label', 'gregion', '', buy), sel = document.createElement('select');
        el('span', '', 'Shops for', lab);
        lab.appendChild(sel);
        const menu = () => { // 'Automatic' first (shows the region this device suggests), then every region in order
          sel.textContent = '';
          const kept = raw('tt-region');
          sel.add(new Option('Automatic · ' + gearRegionName(R.auto), '', false, !gearRegions().some((r) => r.id === kept)));
          for (const r of gearRegions()) sel.add(new Option(r.name, r.id, false, r.id === kept));
        };
        const notes = el('div', 'gnotes', '', buy), dis = el('div', 'gdis', '', buy), btns = el('div', 'gshops', '', buy);
        const shopBtn = (s, to) => {
          const a = el('a', 'btn gshop', '', to);
          a.href = s.href; a.target = '_blank'; a.rel = 'noopener' + (s.aff ? ' sponsored' : ''); // no noreferrer: the shop has to see where a paid click came from
          el('span', '', s.kind === 'search' ? 'Search results at' : s.kind === 'home' ? 'Home page of' : 'Check price', a);
          el('b', 'notr', s.n, a);
          if (s.aff) el('em', 'gad', 'Ad', a);
          return a;
        };
        const fold = el('button', 'fold', '', buy), all = el('ul', 'gall', '', buy);
        all.id = 'gear-allshops'; fold.setAttribute('aria-controls', all.id);
        fold.onclick = () => { all.hidden = !all.hidden; fold.setAttribute('aria-expanded', all.hidden ? 'false' : 'true'); };
        const fill = () => {
          const x = routed(p, R), shown = x.primary.concat(x.rest);
          notes.textContent = ''; dis.textContent = ''; btns.textContent = ''; all.textContent = ''; fold.textContent = '';
          x.notes.forEach((t) => el('p', 'gregnote', t, notes));
          notes.hidden = !x.notes.length;
          if (anyAff(shown)) disclose(dis, shown.some((s) => s.aff && /^Amazon/i.test(s.n)));
          dis.hidden = !dis.childNodes.length;
          if (x.primary.length) x.primary.forEach((s) => shopBtn(s, btns));
          else el('p', 'gsub', 'No shop for this region is listed. All shops are below.', btns);
          for (const s of x.rest) {
            const li = el('li', '', '', all);
            shopBtn(s, li);
            if (s.regions.length) { const sm = el('small', '', '', li); s.regions.forEach((r, i) => { if (i) sm.append(', '); el('span', '', gearRegionName(r), sm); }); }
          }
          el('span', '', 'All shops', fold); el('span', 'notr', ' (' + x.rest.length + ')', fold);
          fold.hidden = !x.rest.length;
          all.hidden = !!x.primary.length || !x.rest.length;
          fold.setAttribute('aria-expanded', all.hidden ? 'false' : 'true');
        };
        sel.onchange = () => { keep('tt-region', sel.value); R = gearRegion(); menu(); fill(); }; // stored only when the visitor picks; 'Automatic' removes it
        menu(); fill();
        el('p', 'gsub', 'The shop shows the current price. The links open in a new tab.', buy);
      }
      if (c) { // the category's other picks, to compare
        const others = gearList(c.picks).filter((k) => k.id !== p.id && gearProd(k.id));
        if (others.length) {
          el('h3', 'ghead', 'Other picks in this category');
          const list = el('ul', 'glist');
          for (const k of others) row(list, null, { text: gearProd(k.id).n, notr: true }, { text: k.label || '' }, () => openGear('product', k.id), '•');
        }
      }
      const foot = el('p', 'gfoot');
      el('button', 'linkbtn', 'Found a mistake? Report it', foot).onclick = () => reportMistake('Buying guide · ' + p.n);
    } else if (G.view === 'guide') {
      const list = gearList(g.guide).filter((c) => c.id && c.n), i = list.findIndex((c) => c.id === G.id), ch = list[i];
      back('All gear', 'Buying basics', home);
      head(ch.n);
      paras(ch.t, el('div', 'gtext'));
      const next = list[i + 1];
      if (next) { const l = el('div', 'links gnext'); el('span', '', 'Next:', l); const b = el('button', 'link', next.n, l); b.onclick = () => openGear('guide', next.id); }
    } else if (G.view === 'rules') {
      back('All gear', 'Buying guide', home);
      head('Competition rules for puzzles and timers');
      paras(g.rules, el('div', 'gtext'));
    } else if (G.view === 'find') { // Find my cube: one drop-down field per feature, then the puzzles that have all of it (gearfind.js does the matching)
      const GF = window.GearFind;
      let wish = GF.unpack(raw('tt-finder'), g), all = false; // the choices of the last visit on this device
      back('All gear', 'Buying guide', home);
      head('Find my cube');
      el('p', 'gflead', 'Choose what your cube should have. You see the cubes that fit.');
      const form = el('div', 'gfform'), hint = el('p', 'gfhint', 'Grey choices cannot be picked. We know no cube that has them together with your other choices. There may still be such a cube.'), res = el('div', 'gfres'), sels = {};
      res.setAttribute('aria-live', 'polite');
      const FIELD = { puzzle: ['Puzzle', 'Any puzzle'], coat: ['Coating', 'Any coating'], core: ['Core', 'Any core'], magnets: ['Magnets', 'With or without magnets'], count: ['Number of magnets', 'Any number'],
        tension: ['Tension', 'Springs or MagLev'], level: ['Price level', 'Any price'], smart: ['Smart cube', 'Smart or not'] };
      const VALUE = { coat: { uv: 'UV coating', frosted: 'Frosted', matte: 'Matte', glossy: 'Glossy', other: 'Other coating' }, core: { yes: 'Core magnets (ball core)', no: 'No core magnets' }, magnets: { yes: 'With magnets', no: 'No magnets' },
        count: { a: 'Up to 60', b: '61 to 120', c: '121 to 200', d: 'More than 200' }, tension: { spring: 'Springs', maglev: 'MagLev' },
        level: { budget: GEAR_LEVEL.budget[0], mid: GEAR_LEVEL.mid[0], flagship: GEAR_LEVEL.flagship[0] }, smart: { yes: 'Smart cube (Bluetooth)', no: 'Not a smart cube' } };
      const name = (k, v) => (k === 'puzzle' ? v : VALUE[k][v]);
      for (const k of GF.KEYS) {
        const lab = el('label', 'gffield', '', form), sel = el('select', '', '', lab);
        lab.insertBefore(el('span', '', FIELD[k][0], lab), sel);
        sel.add(new Option(FIELD[k][1], ''));
        for (const v of GF.values(g, k)) sel.add(new Option(name(k, v), v));
        sel.onchange = () => { wish[k] = sel.value; wish = GF.clean(wish, g); all = false; keep('tt-finder', GF.pack(wish)); sync(); draw(); };
        sels[k] = sel;
      }
      const clear = el('button', 'linkbtn gfclear', 'Clear all', form);
      clear.type = 'button';
      clear.onclick = () => { wish = GF.clean(null, g); all = false; keep('tt-finder', ''); sync(); draw(); };
      const sync = () => { // every field shows its choice; a value no cube has together with the other choices is grey and cannot be picked
        const opts = GF.options(g, wish);
        let grey = false;
        for (const k of GF.KEYS) {
          sels[k].value = wish[k];
          sels[k].classList.toggle('on', !!wish[k]);
          for (const o of opts[k]) { const op = [].find.call(sels[k].options, (x) => x.value === o.v); if (op) { op.disabled = !o.on; if (!o.on) grey = true; } }
        }
        hint.hidden = !grey; clear.hidden = !GF.count(wish);
      };
      const SHOWN = ['coat', 'core', 'magnets', 'count', 'tension'];
      const draw = () => {
        res.textContent = '';
        const rows = GF.find(g, wish), shown = all ? rows : rows.slice(0, 12);
        const h = el('h3', 'ghead', '', res); el('span', '', 'Cubes that fit:', h); el('span', 'notr', ' ' + rows.length, h);
        const grid = el('div', 'gcards gfcards', '', res);
        for (const x of shown) {
          const p = x.item.p, card = el('button', 'gcard gfcard', '', grid), top = el('span', 'gcardtop', '', card);
          level(p.level, top); status(p, top);
          el('b', 'gname notr', p.n, card);
          if (p.maker || p.year) el('small', 'gmaker notr', [p.maker, p.year].filter(Boolean).join(' · '), card);
          if (!x.whole) { // only some versions of this cube have everything: say which
            const vs = el('span', 'gfvers', '', card);
            el('b', '', 'Versions that fit:', vs);
            x.fit.forEach((v, i) => { if (i) vs.append(', '); else vs.append(' '); el('span', '', v.n, vs); });
          }
          const list = el('span', 'gffacts', '', card);
          for (const k of SHOWN) { // what the guide says about the versions that fit
            const v = GF.said(x.fit, k), li = el('span', 'gffact' + (v ? '' : ' unknown'), '', list);
            el('small', '', FIELD[k][0], li);
            if (k === 'count' && v && v !== 'mixed') el('b', 'notr', v, li); else el('b', '', !v ? 'Not known' : v === 'mixed' ? 'Depends on the version' : name(k, v), li);
          }
          el('span', 'gmore', 'Read the review ›', card);
          card.onclick = () => openGear('product', p.id);
        }
        if (rows.length > shown.length) { const more = el('button', 'btn gfmore', 'Show all', res); more.type = 'button'; more.onclick = () => { all = true; draw(); }; }
        if (SHOWN.some((k) => wish[k])) el('p', 'gfnotes', 'A cube is only shown if our notes say it has what you chose. Cubes where we do not know it are left out.', res);
      };
      sync(); draw();
      const foot = el('p', 'gfoot');
      el('button', 'linkbtn', 'Found a mistake? Report it', foot).onclick = () => reportMistake('Buying guide · Find my cube');
    }
    box.appendChild(wrap);
  }

  // ---------- cube words in plain language ----------
  const WORDS = window.TT_SITE.WORDS;
  const WORD_OF = { 'Cross': 'Cross', 'F2L': 'F2L', '2-Look-OLL': '2-Look OLL', 'OLL': 'OLL', '2-Look-PLL': '2-Look PLL', 'PLL': 'PLL', 'Winter-Variation': 'Winter Variation', 'Summer-Variation': 'Summer Variation', 'OCLL': 'OCLL', '2GLL': '2GLL', 'COLL-OH': 'COLL one-handed', '2-Look-CMLL': '2-Look CMLL', 'VLS': 'VLS', 'VHLS': 'VHLS', 'COLL': 'COLL', 'OLLCP': 'OLLCP', 'ZBLL': 'ZBLL', 'CMLL': 'CMLL', 'LSE': 'LSE', 'EOLR': 'EOLR', 'SBLS': 'SBLS', 'CMLL-OH': 'CMLL one-handed' };
  function showWord(word) {
    const w = WORDS.find((x) => x[0] === word);
    if (!w) return;
    const box = videoModal(w[0]), body = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button');
    body.className = 'vlist';
    p.textContent = w[1];
    p.style.color = 'var(--text)';
    p.style.fontSize = '16px';
    b.className = 'btn';
    b.textContent = 'All cube words';
    b.onclick = () => { openMe('help', 'words'); };
    body.append(p, b);
    box.appendChild(body);
  }

  // One short hint the first time a tool is opened. It never comes back once closed.
  const HINT = {
    Beginner: 'Read a step, watch it on the 3D cube, then try it on your own cube. Tick the step when it works.',
    ALGS: tapWord('Tap a case to watch it. Press ＋ Add to learning on the ones you want to remember. The Trainer will then quiz you on them.'),
    TRAIN: 'The Trainer shows a case. Solve it from memory, then rate yourself. Hard cases come back sooner.',
    TIMER: tapWord('Scramble your cube. Hold the big time (or the space bar), let go and solve. Tap anywhere to stop.'),
    DRILL: 'A move appears. Turn your own cube, then the animation shows the answer.',
    Patterns: tapWord('Tap a pattern to watch it. Start with a solved cube and do the same turns to make the picture.'),
  };
  function addHint(box) {
    const id = S.set.id === 'Patterns' ? 'Patterns' : ALGSETS.includes(S.set) ? 'ALGS' : S.set.id, text = HINT[id];
    if (!text || seen.includes(id)) return;
    if (window.TTGuide && window.TTGuide.busy()) return; // the first-visit guide is speaking: this tip waits for the next visit to this place
    const done = () => { seen.push(id); store('tt-hints', seen); };
    if (id === 'TIMER' && $('thint')) box = $('thint'); // the timer's hint sits in the main area, under the big time, in both views and on a phone
    else if (isPhone() && !document.body.classList.contains('lists')) { // the panel is too small for a card
      done();
      if (id === 'DRILL') return; // Move practice: the panel already says the same, and a tip would cover the question
      toast(text, 9000, () => { if (Q.on && Q.kase && !Q.shown) Q.t0 = performance.now(); }); // the trainer's clock starts once the tip has gone
      return;
    }
    const card = document.createElement('div'), t = document.createElement('span'), x = document.createElement('button');
    card.className = 'hintcard';
    t.textContent = text;
    x.textContent = '✕';
    x.title = 'Got it';
    x.onclick = () => { done(); card.remove(); };
    card.append(t, x);
    box.prepend(card);
  }

  // ---------- search across lessons, algorithms and tools ----------
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function near(a, b) { // the same word with one typo (two in long words)
    const max = a.length >= 8 ? 2 : 1;
    if (Math.abs(a.length - b.length) > max) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length] <= max;
  }
  let INDEX = null;
  function searchIndex() {
    if (INDEX) return INDEX;
    const out = [];
    const add = (label, ctx, go, extra, tool, boost) => {
      const key = norm([label, tr(label), ctx, tr(ctx), extra || ''].join(' '));
      out.push({ label, ctx, go, key, words: key.split(' '), tool: !!tool, boost: boost || 0 });
    };
    add('3x3 beginner course', 'Learn', () => selectSet(BEGIN), 'start tutorial lesson how to solve beginner', true);
    add('Whole-cube solver', 'Solve', () => selectSet(FULL), 'solve my cube enter colours', true);
    add('Trainer', 'Practice', () => selectSet(TRAIN), 'quiz review', true);
    add('Timer', 'Practice', () => selectSet(TIMER), 'stopwatch times scramble', true);
    add('Solve analysis', 'Practice', () => selectSet(ANALYZE), 'analyse analyze reconstruction reconstruct cfop splits steps tps turns per second review solve', true);
    add('Free play', 'Practice', () => selectSet(PLAY), 'virtual cube simulator turn play sandbox scramble online cube', true);
    add('Move practice', 'Learn', () => selectSet(DRILL), 'notation letters', true);
    add('Cross solver', 'Solve', () => selectSet(SOLVER), '', true);
    add('★ Favourites', 'Practice', () => selectSet(FAV), 'favourites', true);
    add('Your progress', 'Me', () => showPage('me'), 'streak overview stats', true);
    add('Settings', 'Me', () => openMe('settings'), 'backup save load restore export import file language theme dark light mode look colours colors letters install app offline', true, 0.5); // the Me tabs themselves, so "backup" or "dark" lands where the setting is
    add('Badges', 'Me', () => openMe('badges'), 'achievements awards streak', true);
    add('Help', 'Me', () => openMe('help'), 'report mistake error bug privacy keyboard shortcuts keys', true);
    add("Today's scramble", 'Practice', startDaily, 'daily', true);
    for (const set of MORE) add(itemLabel(set), 'Learn', () => selectSet(set), famOf(set), false, famOf(set) === 'Clock' ? 1.2 : 0); // "clock" finds the Clock course before its steps
    for (const set of ALGSETS) add(set.n, 'Algorithms', () => selectSet(set), famOf(set), false, 0.6); // a whole set comes before its own cases ("vls" finds the VLS set first)
    for (const set of COURSES) for (const g of set.g) add(g.n, itemLabel(set), () => gotoStep(set, g), famOf(set));
    for (const set of [...COURSES, ...SETS]) for (const g of set.g) for (const k of g.c) add(k.n, set.n + ' · ' + g.n, () => { selectSet(set, k.n); showDetail(); }, famOf(set), false, (famOf(set) === '3x3' ? 0.2 : 0) + (COURSES.includes(set) ? 0 : 0.1) + (set === BEGIN ? 0.05 : 0)); // the same name in many places: the 3x3 algorithm set first
    for (const [w, d] of WORDS) add(w, 'Cube words explained', () => showWord(w), d + ' ' + tr(d));
    const gd = gearData();
    if (gd && gearList(gd.cats).length) { // the buying guide: the guide itself, its categories, its products by name and maker
      add('Which cube should I buy?', 'Buying guide', () => openGear('home'), 'buy buying shop store purchase gift present best cube recommendation gear speedcube magnetic timer mat lube', true);
      if (window.GearFind) add('Find my cube', 'Buying guide', () => openGear('find'), 'finder filter features magnets maglev uv ball core smart buy which cube', true, 0.3);
      for (const c of gearList(gd.cats)) if (c.id && c.n) add(c.n, 'Buying guide', () => openGear('cat', c.id), 'buy best ' + (c.puzzle || '') + ' ' + (c.group || '') + ' ' + tr(c.group || ''), false, 0.4);
      for (const p of gearList(gd.products)) if (p.id && p.n) { const c = gearCatOf(p); add(p.n, c ? 'Buying guide · ' + c.n : 'Buying guide', () => openGear('product', p.id), (p.maker || '') + ' buy ' + (c ? c.puzzle || '' : '')); }
      for (const ch of gearList(gd.guide)) if (ch.id && ch.n) add(ch.n, 'Buying basics', () => openGear('guide', ch.id), 'buy');
    }
    INDEX = out;
    return out;
  }
  function openSearch() {
    if (!gearData() && window.TT && !gearFailed) loadGear().then(() => { INDEX = null; if (typeof show === 'function' && inp.isConnected) show(); }, () => { /* the search works without the guide */ });
    const box = videoModal('Search'), body = document.createElement('div'), inp = document.createElement('input'), res = document.createElement('div');
    body.className = 'vlist';
    inp.id = 'q';
    inp.type = 'search';
    inp.autocomplete = 'off';
    inp.placeholder = 'Lesson, algorithm or tool…';
    res.className = 'results';
    const recent = load('tt-recent', []);
    const row = (it) => {
      const b = document.createElement('button'), sm = document.createElement('small');
      b.className = 'res';
      b.append(it.label);
      sm.textContent = it.ctx;
      b.appendChild(sm);
      b.onclick = () => {
        store('tt-recent', [[it.label, it.ctx]].concat(recent.filter((r) => r[0] !== it.label || r[1] !== it.ctx)).slice(0, 6));
        closeVideo();
        it.go();
      };
      res.appendChild(b);
    };
    const title = (text) => { const h = document.createElement('h3'); h.textContent = text; res.appendChild(h); };
    const show = () => {
      res.textContent = '';
      const q = norm(inp.value), idx = searchIndex();
      if (!q) {
        const old = recent.map((r) => idx.find((it) => it.label === r[0] && it.ctx === r[1])).filter(Boolean);
        if (old.length) { title('Recently opened'); old.forEach(row); }
        title('Tools');
        idx.filter((it) => it.tool).forEach(row);
        return;
      }
      const toks = q.split(' '), hits = [];
      for (const it of idx) {
        let score = 0;
        if (toks.every((t) => it.key.includes(t))) score = norm(it.label).startsWith(q) || norm(tr(it.label)).startsWith(q) ? 3 : 2;
        else if (toks.every((t) => it.key.includes(t) || (t.length >= 4 && it.words.some((w) => near(t, w) || near(t, w.slice(0, t.length)))))) score = 1;
        if (!score) continue;
        const own = (norm(it.label) + ' ' + norm(tr(it.label))).split(' '), inLabel = toks.filter((t) => own.includes(t)).length / toks.length; // words found in the name itself count more than words found in where it sits
        hits.push([score + (it.tool ? 0.5 : 0) + (norm(it.label) === q ? 0.3 : 0) + 0.5 * inLabel + it.boost, it]);
      }
      hits.sort((a, b) => b[0] - a[0]);
      hits.slice(0, 40).forEach((h) => row(h[1]));
      if (!hits.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'Nothing found. Try another word.'; res.appendChild(p); }
    };
    inp.oninput = show;
    inp.onkeydown = (e) => { if (e.code === 'Enter' && res.querySelector('.res')) res.querySelector('.res').click(); };
    body.append(inp, res);
    box.appendChild(body);
    show();
    inp.focus();
  }

  // ---------- video tutorials (played from YouTube, need internet) ----------
  const ytSearch = (q) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
  function closeVideo(force) { // a video shrunk to the corner keeps playing while you move around: only its own Close button, or a new window, ends it
    stopScan();
    const m = $('video');
    if (m && m.classList.contains('mini') && !force) return;
    if (m) { const back = m.ttBack, had = m.contains(document.activeElement); m.remove(); if (had && back && back.isConnected) back.focus({ preventScroll: true }); }
    document.body.classList.remove('video', 'vmini');
  }
  function videoModal(title) {
    closeVideo(true);
    if (S.playing) setPlaying(false);
    if (D.on && D.running) drillToggle();
    const m = document.createElement('div'), box = document.createElement('div'), head = document.createElement('div');
    m.id = 'video';
    box.className = 'vbox';
    head.className = 'vhead';
    const name = document.createElement('b'), x = document.createElement('button');
    name.textContent = title;
    x.className = 'btn';
    x.textContent = '✕ Close';
    x.onclick = closeVideo;
    head.append(name, x);
    box.appendChild(head);
    m.appendChild(box);
    m.onclick = (e) => { if (e.target === m) closeVideo(); };
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', title);
    const from = document.activeElement; // keyboard focus moves into the window, and back where it was when the window closes
    m.ttBack = from && from !== document.body ? from : null;
    document.body.appendChild(m);
    document.body.classList.add('video');
    setTimeout(() => { if (m.isConnected && !m.contains(document.activeElement)) x.focus({ preventScroll: true }); }, 0);
    return box;
  }
  function playVideo(v, back) {
    const url = 'https://www.youtube.com/watch?v=' + v.id;
    // YouTube refuses to play inside a page that was opened from a file on disk: open it on YouTube instead
    if (location.protocol === 'file:') { window.open(url, '_blank', 'noopener'); return; }
    const box = videoModal(v.t);
    const frame = document.createElement('div');
    { // a tap beside the video shrinks it to the corner, where it keeps playing; the arrow button makes it large again
      const m = $('video'), head = box.querySelector('.vhead'), big = document.createElement('button');
      const mini = (on) => { m.classList.toggle('mini', on); document.body.classList.toggle('video', !on); document.body.classList.toggle('vmini', on); m.setAttribute('aria-modal', on ? 'false' : 'true');
        if (on) document.body.style.setProperty('--vmini', m.offsetHeight + 'px'); }; // the lists keep that much room at their end
      m.classList.add('player');
      m.onclick = (e) => { if (e.target === m) mini(true); };
      big.className = 'btn vmax'; big.textContent = '⤢'; big.title = 'Make the video large again'; big.setAttribute('aria-label', 'Make the video large again');
      big.onclick = () => mini(false);
      head.insertBefore(big, head.lastChild);
    }
    frame.className = 'vframe' + (v.short ? ' short' : '');
    if (navigator.onLine === false) {
      frame.textContent = 'Videos need an internet connection. Everything else in TwistMentor works offline.';
    } else {
      const f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0&playsinline=1' + (v.s ? '&start=' + v.s : '');
      f.title = v.t;
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.allowFullscreen = true;
      frame.appendChild(f);
    }
    const foot = document.createElement('div');
    foot.className = 'vfoot';
    const by = document.createElement('span'), a = document.createElement('a');
    by.textContent = 'Video by ' + v.by + ' on YouTube';
    a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open on YouTube ↗';
    foot.append(by, a);
    if (back) {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = '← All videos';
      b.onclick = back;
      foot.prepend(b);
    }
    box.append(frame, foot);
  }
  function videoButtons(box, list, back, label) {
    for (const v of list) {
      const b = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'), by = document.createElement('small');
      b.className = 'vid';
      i.textContent = '▶';
      t.textContent = label || v.t;
      by.textContent = label ? v.t + ' · ' + v.by : v.by;
      if (label) by.className = 'notr';
      t.appendChild(by);
      b.append(i, t);
      b.onclick = () => playVideo(v, back);
      box.appendChild(b);
    }
    if (list.length && !box.querySelector('.ytnote')) { const n = document.createElement('small'); n.className = 'ytnote'; n.textContent = 'Playing a video connects to YouTube.'; box.appendChild(n); } // said before the tap, not after
  }
  // the "Videos" button next to the title: tutorials for this section + a YouTube search for the current case
  function openVideos() {
    const set = S.set === FULL ? BEGIN : (S.set === FAV || S.set === TRAIN) && S.kase ? ORIGIN.get(S.kase).set : S.set;
    const key = set === SOLVER ? 'Cross' : set.id;
    const list = set === BEGIN ? BEGIN.v : VIDEOS[key] || [];
    const box = videoModal('Video tutorials · ' + (set === SOLVER ? 'Cross' : set.n));
    const body = document.createElement('div');
    body.className = 'vlist';
    if (list.length) videoButtons(body, list, openVideos);
    else { const p = document.createElement('p'); p.textContent = 'No hand-picked video for this section yet. Search YouTube instead:'; body.appendChild(p); }
    { // next to the finger tricks video (Move practice): our own finger tricks lesson
      const ft = set === DRILL && COURSES.find((c) => c.id === 'FingerTricks');
      if (ft) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ul vlesson'; b.textContent = 'Our lesson: Finger tricks →'; b.onclick = () => { closeVideo(true); selectSet(ft); }; body.appendChild(b); }
    }
    const link = (label, q) => {
      const a = document.createElement('a');
      a.className = 'vid';
      a.href = ytSearch(q); a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = '<i><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></i>';
      const t = document.createElement('span');
      t.textContent = label;
      a.appendChild(t);
      body.appendChild(a);
    };
    const k = S.kase, isCase = k && !P.on && !D.on && ORIGIN.get(k).set === set;
    if (isCase && set === BEGIN) link('Search YouTube: ' + ORIGIN.get(k).group.replace(/^Step \d+ · /, ''), 'rubiks cube beginner ' + ORIGIN.get(k).group.replace(/^Step \d+ · /, ''));
    else if (isCase && set.id !== 'Cross') link('Search YouTube: ' + (k.n.startsWith(set.n) ? k.n : set.n + ' ' + k.n), 'rubiks cube ' + (k.n.startsWith(set.n) ? k.n : set.n + ' ' + k.n) + ' tutorial');
    link('Search YouTube: ' + (set === BEGIN ? 'beginner method' : set === DRILL ? 'cube notation' : set === SOLVER || set.id === 'Cross' ? 'white cross' : set.n) + ' tutorials',
      'rubiks cube ' + (set === BEGIN ? 'beginner method' : set === DRILL ? 'notation' : set === SOLVER || set.id === 'Cross' ? 'white cross' : set.n) + ' tutorial');
    const note = document.createElement('small');
    note.textContent = 'Videos play from YouTube and need internet. They belong to their creators.';
    body.appendChild(note);
    box.appendChild(body);
  }

  // ---------- own algorithms ----------
  // Mirror an algorithm left-right: R and L swap, and every turn except M and x changes direction.
  function mirrorAlg(text) {
    return text.replace(/[()\[\],]/g, ' ').split(/\s+/).filter(Boolean).map((t) => {
      const m = /^([A-Za-z])(w?)(\d?)('?)$/.exec(t);
      if (!m) return t;
      const f = { R: 'L', L: 'R', r: 'l', l: 'r' }[m[1]] || m[1];
      const keep = m[1] === 'M' || m[1] === 'x' || m[3] === '2';
      return f + m[2] + m[3] + (keep ? m[4] : m[4] ? '' : "'");
    }).join(' ');
  }
  const variant = (m) => (sizeOf(S.kase) !== 3 || puzOf(S.kase) ? m : (Q.on && Q.pre ? Q.pre + ' ' : '') + (Q.on && Q.mir ? mirrorAlg(m) : m));
  // '' when the moves solve the case (a final turn of the top is allowed), otherwise a message for the user
  function checkOwn(k, text) {
    let moves;
    if (puzOf(k)) {
      let own;
      try { own = Z.parse(modelName(k), text); } catch (e) { return 'I cannot read that. Use the letters of this puzzle, separated by spaces.'; }
      if (!own.length) return 'Type the moves first.';
      const model = modelFor(parseFor(k, k.a[0].m));
      Z.applyMoves(model, own);
      return Z.solved(model) ? '' : 'These moves do not solve this case.';
    }
    const sz = sizeOf(k), lim = (sz - 1) / 2;
    try { moves = C.parseAlg(text, sz); } catch (e) { return 'I cannot read that. Use letters like R U R\' U2, separated by spaces.'; }
    if (!moves.length) return 'Type the moves first.';
    const st = C.startState(parseFor(k, k.a[0].m), sz), ref = C.solved(sz), m = k.mask || MASK[ORIGIN.get(k).set.id] || 'full';
    if (k.pre) C.applyMoves(ref, C.parseAlg(k.pre, sz));
    C.applyMoves(st, moves);
    if (!k.pre) C.normalize(st); // a case that ends mid-solve may leave the middle centres turned on purpose
    const same = () => {
      for (let x = -lim; x <= lim; x++) for (let y = -lim; y <= lim; y++) for (let z = -lim; z <= lim; z++) for (let d = 0; d < 6; d++) {
        const f = C.facelet(st, [x, y, z], d, m);
        if (f && f !== '-' && f !== C.facelet(ref, [x, y, z], d, 'full')) return false;
      }
      return true;
    };
    for (let i = 0; i < 4; i++) { if (same()) return ''; C.applyMoves(st, C.parseAlg('U', sz)); }
    return 'These moves do not solve this case.';
  }
  function addOwnRow(box, kase) {
    const row = document.createElement('div');
    row.className = 'alg add';
    row.textContent = '＋ Add my own algorithm';
    row.onclick = () => {
      if (row.querySelector('input')) return;
      row.textContent = '';
      const inp = document.createElement('input'), ok = document.createElement('button'), msg = document.createElement('small');
      inp.type = 'text'; inp.placeholder = "e.g. R U R' U'"; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
      ok.className = 'btn'; ok.textContent = 'Save';
      const save = () => {
        const text = inp.value.trim().replace(/[’`]/g, "'").replace(/\s+/g, ' '), err = checkOwn(kase, text);
        if (err) { msg.textContent = err; return; }
        if (algsOf(kase).some((a) => a.m.replace(/[()]/g, '').replace(/\s+/g, ' ').trim() === text.replace(/[()]/g, '').replace(/\s+/g, ' ').trim())) { msg.textContent = 'This algorithm is already in the list.'; return; }
        const key = favKey(kase);
        own[key] = [text].concat((own[key] || []).filter((m) => m !== text));
        store('tt-own', own);
        selectCase(kase, S.group, document.querySelector('.card.on'));
      };
      ok.onclick = (e) => { e.stopPropagation(); save(); };
      inp.onkeydown = (e) => { e.stopPropagation(); if (e.code === 'Enter') save(); };
      row.append(inp, ok, msg);
      inp.focus();
    };
    box.appendChild(row);
  }

  // ---------- streaks, badges, daily goal ----------
  const pad2 = (n) => String(n).padStart(2, '0');
  const dayKey = (t) => { t = t || new Date(); return t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate()); };
  const GOAL = 10; // answers or solves per day
  // levels (points for everything you do), three small quests a day, and freezes that save the streak for one missed day
  let bonus = load('tt-xp', { xp: 0 }), quest = load('tt-quest', { d: '' }), freeze = load('tt-freeze', { have: 0, used: [] });
  const RANKS = [[0, 'Newcomer'], [60, 'Learner'], [200, 'Solver'], [500, 'Cuber'], [1000, 'Speedcuber'], [2000, 'Expert'], [4000, 'Master'], [8000, 'Grandmaster']];
  const xpNow = () => bonus.xp + 10 * learned.size + 5 * nLearned() + tally.rev + tally.quiz + nSolves() + 20 * (earned || []).length;
  const levelOf = (xp) => { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; return i; };
  const QUESTS = [['rev', 5, 'Rate 5 cases in the trainer'], ['quiz', 5, 'Answer 5 quiz questions'], ['solves', 5, 'Time 5 solves'], ['steps', 1, 'Finish one course step'],
    ['daily', 1, "Solve today's scramble"], ['rev', 10, 'Rate 10 cases in the trainer'], ['solves', 12, 'Time 12 solves']];
  const counters = () => ({ rev: tally.rev, quiz: tally.quiz, solves: nSolves(), steps: learned.size, daily: daily[dayKey()] ? 1 : 0 });
  function questsToday() {
    const d = dayKey();
    if (quest.d !== d || !quest.ids) { // three for today, the same for everybody, no two of the same kind
      const r = seeded(+d.replace(/-/g, '')), pool = QUESTS.map((_, i) => i), ids = [];
      while (ids.length < 3 && pool.length) { const i = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (!ids.some((j) => QUESTS[j][0] === QUESTS[i][0])) ids.push(i); }
      const base = counters(); base.daily = 0;
      quest = { d, ids, base, done: ids.map(() => false) };
      store('tt-quest', quest);
    }
    const now = counters();
    return quest.ids.map((i, k) => ({ k, text: QUESTS[i][2], need: QUESTS[i][1], have: Math.max(0, Math.min(QUESTS[i][1], now[QUESTS[i][0]] - (quest.base[QUESTS[i][0]] || 0))), done: quest.done[k] }));
  }
  function checkQuests() {
    let changed = false;
    for (const q of questsToday()) if (!q.done && q.have >= q.need) { quest.done[q.k] = true; bonus.xp += 15; changed = true; toast('✔ Quest done: ' + q.text + ' · +15 XP'); }
    if (changed && quest.done.every(Boolean)) { bonus.xp += 30; toast('★ All three quests done · +30 XP'); }
    const lv = levelOf(xpNow());
    if (bonus.lv !== undefined && lv > bonus.lv) toast('Level ' + (lv + 1) + ': ' + RANKS[lv][1]);
    if (changed || bonus.lv !== lv) { bonus.lv = lv; store('tt-quest', quest); store('tt-xp', bonus); }
  }
  function useFreeze() { // exactly one day missed and a freeze in stock: the day counts
    if (!days.length || freeze.have < 1) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const b = new Date(); b.setDate(b.getDate() - 2);
    const all = new Set(days.concat(freeze.used));
    if (!all.has(dayKey()) && !all.has(dayKey(y)) && all.has(dayKey(b))) { freeze.used = freeze.used.concat(dayKey(y)).slice(-60); freeze.have--; store('tt-freeze', freeze); toast('A streak freeze saved your streak'); }
  }
  function streakNow() {
    const set = new Set(days.concat(freeze.used)), t = new Date();
    if (!set.has(dayKey(t))) t.setDate(t.getDate() - 1); // today not done yet: the streak still stands until midnight
    let n = 0;
    while (set.has(dayKey(t))) { n++; t.setDate(t.getDate() - 1); }
    return n;
  }
  function streakBest() {
    let best = 0, run = 0, prev = null;
    for (const d of days) {
      const t = new Date(d + 'T12:00:00');
      run = prev && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = t;
    }
    return best;
  }
  const nLearned = (setId) => [...ORIGIN.keys()].filter((k) => stat[favKey(k)] === 'learned' && (!setId || ORIGIN.get(k).set.id === setId)).length;
  const setSize = (id) => SETS.find((s) => s.id === id).g.reduce((n, g) => n + g.c.length, 0);
  const nSolves = () => Object.values(T.data).reduce((n, r) => n + (r.solves ? r.solves.length : r.last ? r.last.length : 0), 0);
  const best3 = () => { const r = T.data['3x3']; return r && r.solves ? Math.min(Infinity, ...r.solves.map(eff)) : Infinity; };
  const BADGES = [
    ['@flag', 'First step', 'Mark one beginner step as learned', () => learned.size >= 1, 'Learning'],
    ['@check', 'Course complete', 'Mark all 8 beginner steps as learned', () => BEGIN.g.every((g) => learned.has(g.n)), 'Learning'],
    ['10', '10 cases', 'Have 10 cases marked as learned', () => nLearned() >= 10, 'Learning'],
    ['50', '50 cases', 'Have 50 cases marked as learned', () => nLearned() >= 50, 'Learning'],
    ['100', '100 cases', 'Have 100 cases marked as learned', () => nLearned() >= 100, 'Learning'],
    ['OLL', 'OLL complete', 'All 57 OLL cases learned', () => nLearned('OLL') >= setSize('OLL'), 'Learning'],
    ['PLL', 'PLL complete', 'All 21 PLL cases learned', () => nLearned('PLL') >= setSize('PLL'), 'Learning'],
    ['F2L', 'F2L complete', 'All 41 F2L cases learned', () => nLearned('F2L') >= setSize('F2L'), 'Learning'],
    ['100', '100 reviews', 'Rate 100 cases in the trainer', () => tally.rev >= 100, 'Trainer'],
    ['@target', 'Sharp eye', '10 quiz answers right in a row', () => tally.run >= 10, 'Trainer'],
    ['@timer', 'First time', 'Time your first solve', () => nSolves() >= 1, 'Timer'],
    ['100', '100 solves', 'Time 100 solves', () => nSolves() >= 100, 'Timer'],
    ['1k', '1,000 solves', 'Time 1,000 solves', () => nSolves() >= 1000, 'Timer'],
    ['<60', 'Under a minute', 'Solve the 3x3 in under 60 seconds', () => best3() < 60000, 'Timer'],
    ['<30', 'Under 30', 'Solve the 3x3 in under 30 seconds', () => best3() < 30000, 'Timer'],
    ['<20', 'Under 20', 'Solve the 3x3 in under 20 seconds', () => best3() < 20000, 'Timer'],
    ['3', '3 days', 'Practise 3 days in a row', () => streakBest() >= 3, 'Streak'],
    ['7', '7 days', 'Practise 7 days in a row', () => streakBest() >= 7, 'Streak'],
    ['30', '30 days', 'Practise 30 days in a row', () => streakBest() >= 30, 'Streak'],
  ];
  const toastQueue = []; // short messages come one after the other, never on top of each other
  let toastBusy = false;
  function toast(text, ms, gone) { // gone: called once the toast has left (tapped away or timed out)
    if (!ms && toastBusy) { toastQueue.push(text); return null; }
    const t = document.createElement('div');
    t.className = 'toast' + (ms ? ' hint' : '');
    t.setAttribute('role', 'status');
    t.textContent = text;
    document.body.appendChild(t);
    if (!ms) toastBusy = true;
    const away = () => {
      if (!t.isConnected) return;
      t.remove();
      if (gone) gone();
      if (!ms) { toastBusy = false; if (toastQueue.length) setTimeout(() => toast(toastQueue.shift()), 150); }
    };
    t.onclick = away;
    setTimeout(away, ms || (toastQueue.length ? 2600 : 4200));
    return t;
  }
  function checkBadges(quiet) {
    const have = BADGES.filter((b) => b[3]()).map((b) => b[1] + '|' + b[2]);
    if (earned && !quiet) for (const id of have) if (!earned.includes(id)) toast('New badge: ' + id.split('|')[0]);
    if (!earned || have.some((id) => !earned.includes(id))) { earned = [...new Set((earned || []).concat(have))]; store('tt-badges', earned); }
  }
  function paintStreak() {
    const n = streakNow(), done = today.d === dayKey() ? today.n : 0;
    $('streak').innerHTML = meIcon('flame') + '<b>' + (+n || 0) + '</b>';
    $('streak').style.display = days.length ? '' : 'none';
    $('streak').classList.toggle('lit', days[days.length - 1] === dayKey());
    $('streak').title = n + '-day streak · today ' + Math.min(done, GOAL) + ' / ' + GOAL;
  }
  // call after anything that counts as practice
  function active() {
    const d = dayKey();
    if (days[days.length - 1] !== d) {
      useFreeze();
      days.push(d); days = days.slice(-800); store('tt-days', days);
      if (streakNow() % 7 === 0 && freeze.have < 2) { freeze.have++; store('tt-freeze', freeze); toast('Streak freeze earned'); }
    }
    if (today.d !== d) today = { d, n: 0 };
    today.n++;
    store('tt-today', today);
    store('tt-count', tally);
    if (today.n === GOAL) toast('✔ Daily goal reached: ' + GOAL + ' today');
    paintStreak();
    checkBadges();
    checkQuests();
  }
  function certificate(course) { // a picture to keep once every step of a course is marked as learned
    const box = videoModal('Certificate'), cv = document.createElement('canvas'), inp = document.createElement('input'), save = document.createElement('button');
    cv.width = 1200; cv.height = 850; cv.style.cssText = 'width:100%;border-radius:10px;margin:10px 0';
    inp.placeholder = tr('Your name (optional)'); inp.maxLength = 40; inp.style.cssText = 'width:100%;padding:10px;font-size:16px;margin-bottom:10px';
    const draw = () => {
      const c = cv.getContext('2d'), mid = 600;
      c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, 1200, 850);
      c.strokeStyle = '#5b46d6'; c.lineWidth = 14; c.strokeRect(30, 30, 1140, 790);
      c.lineWidth = 3; c.strokeRect(52, 52, 1096, 746);
      c.textAlign = 'center'; c.fillStyle = '#5b46d6';
      c.font = '700 40px system-ui, sans-serif'; c.fillText('TwistMentor', mid, 140);
      c.fillStyle = '#1b1d29'; c.font = '700 84px Georgia, serif'; c.fillText(tr('Certificate'), mid, 270);
      c.font = '30px system-ui, sans-serif'; c.fillStyle = '#555c70'; c.fillText(tr('This certifies that'), mid, 350);
      c.fillStyle = '#1b1d29'; { const name = inp.value.trim() || '· · ·'; let px = 60; do { c.font = '700 ' + px + 'px Georgia, serif'; px -= 2; } while (px > 20 && c.measureText(name).width > 1040); c.fillText(name, mid, 440); }
      c.font = '30px system-ui, sans-serif'; c.fillStyle = '#555c70'; c.fillText(tr('has completed every step of'), mid, 520);
      c.fillStyle = '#5b46d6'; c.font = '700 56px system-ui, sans-serif'; c.fillText(tr(course.n), mid, 610);
      c.fillStyle = '#555c70'; c.font = '28px system-ui, sans-serif'; c.fillText(new Date().toLocaleDateString(document.documentElement.lang || undefined), mid, 720);
    };
    inp.oninput = draw;
    save.className = 'btn go'; save.textContent = 'Save as picture';
    save.onclick = () => cv.toBlob((blob) => {
      const name = 'twistmentor-certificate.png', file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
      if (TOUCH && file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(() => {}); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    });
    box.append(inp, cv, save);
    draw();
  }
  function seeded(seed) { // small repeatable random generator
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function startDaily() {
    closeVideo();
    T.puzzle = '3x3';
    selectSet(TIMER);
    rnd = seeded(parseInt(dayKey().replace(/-/g, ''), 10));
    T.scramble = cubeScramble(3, 20);
    rnd = Math.random;
    T.daily = dayKey(); T.duel = null; // today's scramble is no challenge, even right after one
    showScramble();
    $('group').textContent = "3x3 · today's scramble — the same for everyone";
  }
  // ---------- challenge a friend ----------
  // No account and no server: the puzzle, the scramble and the time travel inside a link (duel.js makes and reads the links).
  //   The challenger: "Challenge a friend" -> solve the scramble shown -> one button sends the link (or a finished solve is sent as it is).
  //   The friend: the link opens a window that says what it is -> Start -> one try -> who won -> one button sends the result back.
  //   The challenger opens that result link -> who won -> "Challenge back" starts a new challenge.
  // One try: the first solve that ends after opening the link counts, with its +2 or DNF. Opening the link again gives a new try.
  // "My challenges" (Me page) keeps the challenges of this device in tt-duels; a sent one waits until its result link is opened here.
  const trf = (key, o) => tr(key).replace(/\{(\w)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m)); // a translated sentence with {p} {t} … filled in
  const dTime = (v) => (v === 'dnf' ? 'DNF' : fmtTime(v));
  const duelName = () => window.Duel.cleanName(raw('tt-duelname'));
  function duels() { try { const a = JSON.parse(raw('tt-duels') || '[]'); return Array.isArray(a) ? a.filter((x) => x && x.id) : []; } catch (e) { return []; } }
  function saveDuel(d) { const a = duels().filter((x) => !(x.id === d.id && x.role === d.role)); a.unshift(d); keep('tt-duels', JSON.stringify(a.slice(0, 30))); }
  const duelUrl = (o) => homeLink() + window.Duel.make(o);
  function shareDuel(text, link, btn) { // a phone: the share sheet; a computer: the link is copied
    if (TOUCH && navigator.share) navigator.share({ title: 'TwistMentor', text, url: link }).catch(() => {});
    else { copyText(text + ' ' + link, 'Link copied — paste it into a message'); if (btn) btn.textContent = tr('Copied ✓'); }
  }
  function duelWindow() { // the window every part of a challenge uses: big words, big buttons
    const box = videoModal(tr('Challenge')), body = document.createElement('div');
    body.className = 'vlist prog duel';
    box.appendChild(body);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; body.appendChild(e); return e; };
    const big = (text, fn) => { const b = el('button', 'btn go duelgo', text); b.type = 'button'; b.onclick = () => fn(b); return b; };
    const times = (rows) => { const t = el('div', 'dueltimes'); for (const [who, v, win] of rows) { const r = document.createElement('div'); r.className = win ? 'win' : ''; const a = document.createElement('span'); a.textContent = who; const b = document.createElement('b'); b.className = 'notr'; b.textContent = dTime(v); r.append(a, b); t.appendChild(r); } };
    const name = () => {
      const lab = el('label', 'duelname'), sp = document.createElement('span'), inp = document.createElement('input');
      sp.textContent = 'Your first name (you can leave it empty)';
      inp.type = 'text'; inp.maxLength = 20; inp.autocomplete = 'off'; inp.className = 'notr'; inp.value = duelName();
      inp.oninput = () => keep('tt-duelname', window.Duel.cleanName(inp.value));
      lab.append(sp, inp);
    };
    return { el, big, times, name };
  }
  function startOwnDuel(p, s) { // "Challenge a friend": a scramble to solve; afterwards the link with the time is ready to send
    closeVideo(true);
    T.puzzle = PUZZLES.includes(p) ? p : T.puzzle;
    selectSet(TIMER); // a new scramble for this puzzle
    if (s) { T.scramble = s; showScramble(); }
    if (!T.scramble) { T.puzzle = '3x3'; selectSet(TIMER); } // a puzzle that is scrambled by hand cannot send its scramble
    T.duel = { own: true, p: T.puzzle, s: T.scramble }; T.daily = '';
    showScramble();
    $('group').textContent = T.puzzle + ' · ' + tr('Challenge');
  }
  function sendDuel(o) { // o: { p, s, t } — a finished solve becomes a challenge
    const w = duelWindow(), id = window.Duel.newId();
    w.el('div', 'big', tr('Your time') + ': ' + dTime(o.t));
    w.el('p', '', 'Send this to a friend. They get the same scramble and try to beat your time.');
    w.name();
    w.big(tr('Send the challenge'), (b) => {
      const n = duelName(), link = duelUrl({ p: o.p, s: o.s, t: o.t, id, n });
      saveDuel({ id, role: 'sent', p: o.p, s: o.s, mine: o.t, link, at: Date.now() });
      shareDuel(trf('I solved the {p} in {t}. Can you beat me?', { p: o.p, t: dTime(o.t) }), link, b);
    });
    w.el('small', '', 'When your friend sends the result back, open their link. Then you see who won.');
  }
  function openChallenge(d) { // a challenge link from a friend
    closeVideo(true);
    T.puzzle = d.p;
    selectSet(TIMER);
    T.scramble = d.s; T.daily = '';
    T.duel = { id: d.id, p: d.p, s: d.s, t: d.t, n: d.n };
    showScramble();
    $('group').textContent = d.p + ' · ' + tr('Challenge');
    const w = duelWindow(), who = d.n || tr('Your friend');
    w.el('div', 'big', 'You got challenged!');
    w.el('p', 'duelline', trf('{n} solved the {p} in {t}. Can you be faster?', { n: who, p: d.p, t: dTime(d.t) }));
    w.el('p', 'duelstep', '1. Mix your cube like this:');
    w.el('div', 'duelscr notr', d.s);
    w.el('p', 'duelstep', '2. Press Start. Then solve, and stop the timer like always.');
    if (T.inspOn) w.el('small', '', 'Your 15 seconds to look first are on. Over 15 seconds adds 2 seconds. Over 17 seconds, the solve does not count.');
    w.el('small', '', 'You have one try. The first solve counts.');
    w.big(tr('Start'), () => closeVideo(true));
  }
  function duelDone(d, solve) { // the first solve after a challenge was opened (or "Challenge a friend" was pressed)
    const v = eff(solve) === Infinity ? 'dnf' : Math.round(eff(solve));
    if (d.own) { if (v !== 'dnf') sendDuel({ p: d.p, s: d.s, t: v }); return; }
    const res = window.Duel.outcome(v, d.t), who = d.n || tr('Your friend');
    saveDuel({ id: d.id, role: 'got', p: d.p, s: d.s, mine: v, theirs: d.t, who: d.n, res, at: Date.now() });
    const w = duelWindow();
    w.el('div', 'big ' + res, res === 'won' ? tr('You won!') + '' : res === 'lost' ? 'You lost.' : 'A tie!');
    w.times([[tr('You'), v, res === 'won'], [who, d.t, res === 'lost']]);
    if (solve.p === 2) w.el('small', '', 'Your time includes 2 extra seconds (+2).');
    if (v === 'dnf') w.el('small', '', 'DNF: this solve does not count.');
    w.name();
    const text = res === 'won' ? 'I beat your time on the {p}: {t} against your {u}!' : res === 'tie' ? 'A tie on the {p}: we both took {t}!' : 'You won! My time on the {p}: {t}. Yours: {u}.';
    w.big(tr('Send the result back'), (b) => {
      const link = duelUrl({ r: d.id, p: d.p, s: d.s, t: d.t, f: v, n: duelName() });
      shareDuel(trf(text, { p: d.p, t: dTime(v), u: dTime(d.t) }), link, b);
    });
  }
  function openResult(d) { // the friend's result came back
    const res = window.Duel.outcome(d.t, d.f), was = duels().find((x) => x.id === d.id && x.role === 'sent');
    saveDuel(Object.assign(was || { id: d.id, role: 'sent', p: d.p, s: d.s, mine: d.t, at: Date.now() }, { theirs: d.f, who: d.n, res, back: Date.now() }));
    const w = duelWindow(), who = d.n || tr('Your friend');
    w.el('div', 'big ' + res, res === 'won' ? tr('You won the challenge!') + '' : res === 'lost' ? trf('{n} won. Try to beat that time!', { n: who }) : 'A tie!');
    w.times([[tr('You'), d.t, res === 'won'], [who, d.f, res === 'lost']]);
    w.big(tr('Challenge back'), () => startOwnDuel(d.p));
    w.el('small', '', 'You get a new scramble. Solve it, then send your time.');
  }
  function duelLine(d) { // one row of "My challenges"
    const o = { p: d.p, t: dTime(d.mine), n: d.who || tr('Your friend'), u: d.theirs === undefined ? '' : dTime(d.theirs) };
    if (!d.res) return trf('Waiting for the result · {p} · you: {t}', o);
    return trf(d.res === 'won' ? 'Won · {p} · you: {t} · {n}: {u}' : d.res === 'lost' ? 'Lost · {p} · you: {t} · {n}: {u}' : 'Tie · {p} · you: {t} · {n}: {u}', o);
  }
  // ---------- move my progress (move.js): a code and a QR picture bring the progress onto another device, no account ----------
  // The profile is locked on this device before it leaves; the server keeps it for 15 minutes and cannot read it.
  // On the other device nothing is written before the visitor has said Yes, and what arrives is checked like a backup file.
  const MOVE_ERR = {
    nocrypto: 'This device cannot do this. Use the backup file instead.', net: 'This did not work. Check your internet connection and try again.',
    wait: 'Too many tries. Wait 15 minutes, then try again.', notready: 'This is not ready yet. Use the backup file for now.',
    gone: 'This code is not valid. Make a new one on your other device.', bad: 'This progress cannot be read. Make a new code on your other device.',
    toobig: 'Your progress is too big to move this way. Use the backup file instead.', full: 'This device is full. Nothing was changed.',
  };
  const moveErrOf = (status) => (status === 429 ? 'wait' : status === 503 ? 'notready' : status === 404 ? 'gone' : status === 413 ? 'toobig' : 'net');
  const moveData = () => { const d = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('tt-')) d[k] = localStorage.getItem(k); } return d; };
  function moveWin() { // a window over any screen
    const back = document.createElement('div'), box = document.createElement('div');
    back.className = 'mvback'; box.className = 'mvwin'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    back.appendChild(box); document.body.appendChild(back);
    const w = { box, open: true, tick: 0, lock: false,
      add: (tag, cls, text, to) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; (to || box).appendChild(x); return x; },
      clear: () => { clearInterval(w.tick); box.textContent = ''; },
      close: () => { if (!w.open) return; w.open = false; clearInterval(w.tick); back.remove(); document.removeEventListener('keydown', key); if (w.onclose) w.onclose(); } };
    const key = (e) => { if (e.key === 'Escape' && !w.lock) w.close(); };
    document.addEventListener('keydown', key);
    back.onclick = (e) => { if (e.target === back && !w.lock) w.close(); };
    return w;
  }
  const moveFail = (w, err, again) => {
    w.clear(); w.add('h3', '', 'Move my progress'); w.add('p', 'warn', MOVE_ERR[err] || MOVE_ERR.net);
    const row = w.add('div', 'mvrow');
    if (again) w.add('button', 'btn go', 'Try again', row).onclick = again;
    w.add('button', 'btn', 'Close', row).onclick = w.close;
  };
  function moveSend() { // the old device: lock the profile, send it, show the picture and the code
    withPart('move', () => !!window.Move, () => {
      const M = window.Move, w = moveWin();
      const make = async () => {
        w.clear(); w.add('h3', '', 'Move my progress'); w.add('p', '', 'One moment…');
        if (!M.canMove()) return moveFail(w, 'nocrypto');
        let s = null, res = null;
        try { s = await M.seal(moveData(), location.origin); } catch (e) { return moveFail(w, 'nocrypto'); }
        if (s.error) return moveFail(w, s.error);
        try { res = await fetch('/api/move?a=' + s.a + '&b=' + s.b + '&w=' + s.w, { method: 'POST', body: s.blob, headers: { 'Content-Type': 'application/octet-stream' }, cache: 'no-store', credentials: 'omit' }); } catch (e) { return moveFail(w, 'net', make); }
        if (res.status !== 201) return moveFail(w, moveErrOf(res.status), res.status === 503 || res.status === 413 ? null : make);
        if (!w.open) return;
        w.clear(); w.add('h3', '', 'Move my progress');
        w.add('p', '', 'Scan this picture with your other device. Or type the code there.');
        const cv = w.add('canvas', 'mvqr notr'); M.drawQr(cv, s.link, 264); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'QR');
        const code = w.add('div', 'mvcode notr', M.showCode(s.code));
        const time = w.add('p', 'mvtime'); w.add('span', '', 'Works for 15 minutes.', time); time.append(' '); const left = w.add('b', 'notr', '15:00', time);
        w.add('p', 'mvnote', 'Anyone who sees the picture or the code can copy your progress. Do not post it.');
        w.add('p', 'mvnote', 'On an iPhone the app on the home screen keeps its own progress. Open the app and type the code there too.');
        if (s.trimmed) w.add('p', 'mvnote', 'All your times are there. The scramble text of old solves was left out to make it fit.');
        const row = w.add('div', 'mvrow');
        w.add('button', 'btn', 'New code', row).onclick = make;
        w.add('button', 'btn go', 'Close', row).onclick = w.close;
        const end = Date.now() + 9e5;
        w.tick = setInterval(() => {
          const sec = Math.max(0, Math.round((end - Date.now()) / 1000));
          left.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
          if (sec > 0) return;
          clearInterval(w.tick); cv.remove(); code.remove(); time.textContent = 'This code is not valid any more.'; time.className = 'warn';
        }, 1000);
      };
      make();
    });
  }
  // The server's store needs up to a minute until a new entry can be read everywhere, and it remembers "not there" for 30 seconds.
  // So "not there" is asked again three times over about a minute before the code counts as not valid (the server counts the same name once).
  const moveGet = async (q, bytes, w, note) => {
    for (let i = 0; ; i++) {
      let res = null;
      try { res = await fetch('/api/move?' + q, { cache: 'no-store', credentials: 'omit' }); } catch (e) { return { error: 'net' }; }
      if (res.status === 200) return { v: bytes ? new Uint8Array(await res.arrayBuffer()) : await res.text() };
      const pause = (window.__ttMovePauses || [6000, 27000, 33000])[i];
      if (res.status !== 404 || pause === undefined || (w && !w.open)) return { error: moveErrOf(res.status) };
      if (note) note.textContent = 'Looking for your progress… This can take a minute.';
      await new Promise((ok) => setTimeout(ok, pause));
      if (w && !w.open) return { error: 'gone' };
    }
  };
  async function moveFetch(a, dk, w, note) { // fetch, unlock, check: { saved, data, left } or { error }
    const M = window.Move, r = await moveGet('a=' + a, true, w, note);
    if (r.error) return r;
    let o = null;
    try { o = await M.open(r.v, dk); } catch (e) { /* handled below */ }
    if (!o) return { error: 'bad' };
    const c = M.checkData(o.data, cleanSaved);
    return c.ok ? { saved: o.saved, data: c.data, left: c.left } : { error: 'bad' };
  }
  function moveAsk(w, r) { // nothing is written before this Yes
    const M = window.Move, s = M.summary(r.data);
    w.clear(); w.add('h3', '', 'Bring this progress onto this device?');
    const list = w.add('div', 'mvsum');
    for (const [label, n] of [['Course steps done', s.steps], ['Cases learned', s.cases], ['Timed solves', s.solves], ['Days practised', s.days]]) { const line = w.add('div', '', '', list); w.add('span', '', label, line); w.add('b', 'notr', String(n), line); }
    if (r.saved) { const line = w.add('div', '', '', list); w.add('span', '', 'Made', line); w.add('b', 'notr', new Date(r.saved).toLocaleString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), line); }
    w.add('p', '', 'Nothing on this device is lost. Both are put together.');
    if (r.left) w.add('p', 'mvnote', 'Some parts could not be read and are left out.');
    const msg = w.add('p', 'warn'), row = w.add('div', 'mvrow');
    w.add('button', 'btn go', 'Yes, bring it', row).onclick = () => {
      if (!M.apply(localStorage, M.merge(moveData(), r.data))) { msg.textContent = MOVE_ERR.full; return; }
      w.clear(); w.lock = true; w.onclose = () => location.reload();
      w.add('h3', '', 'Done'); w.add('p', '', 'Your progress is on this device now.');
      if (!standalone()) {
        if (installEvt) { w.add('p', 'mvnote', 'Tip: put TwistMentor on your home screen.'); w.add('button', 'btn', 'Install', w.box).onclick = () => { installEvt.prompt(); installEvt = null; }; }
        else if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) w.add('p', 'mvnote', 'Tip: put TwistMentor on your home screen. Tap the Share button, then “Add to Home Screen”. Then open the app and type the code there too.');
      }
      w.add('button', 'btn go', 'OK', w.add('div', 'mvrow')).onclick = w.close;
    };
    w.add('button', 'btn', 'No', row).onclick = w.close;
  }
  function moveCode() { // the new device: type the code
    withPart('move', () => !!window.Move, () => {
      const M = window.Move, w = moveWin();
      w.add('h3', '', 'I have a code'); w.add('p', '', 'Type the code from your other device.');
      const inp = w.add('input', 'mvinput notr');
      inp.type = 'text'; inp.maxLength = 12; inp.placeholder = 'XXXX-XXXX'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('autocapitalize', 'characters'); inp.setAttribute('aria-label', 'Code');
      const msg = w.add('p', 'warn'), row = w.add('div', 'mvrow');
      const go = w.add('button', 'btn go', 'Get my progress', row);
      w.add('button', 'btn', 'Close', row).onclick = w.close;
      go.onclick = async () => {
        const code = M.readCode(inp.value);
        if (!M.canMove()) { msg.textContent = MOVE_ERR.nocrypto; return; }
        if (!code) { msg.textContent = 'A code has 8 letters and numbers. Check it and try again.'; return; }
        go.disabled = true; msg.textContent = 'One moment…';
        let r = null;
        try {
          const wrap = await moveGet('b=' + (await M.fromCode(code)).b, false, w, msg);
          const k = wrap.error ? null : await M.openWrap(code, wrap.v);
          r = wrap.error ? wrap : k ? await moveFetch(k.a, k.dk, w, msg) : { error: 'gone' };
        } catch (e) { r = { error: 'net' }; }
        if (!w.open) return;
        if (r.error) { go.disabled = false; msg.textContent = MOVE_ERR[r.error]; return; }
        moveAsk(w, r);
      };
      inp.onkeydown = (e) => { if (e.key === 'Enter') go.click(); };
      inp.focus();
    });
  }
  function moveLink(hash) { // the new device: the QR link was opened (the key was taken out of the address at the very start, see shell.html)
    withPart('move', () => !!window.Move, async () => {
      const M = window.Move, k = M.readLink(hash);
      if (!k) { toast('This link cannot be read. Make a new code on your other device.'); return; }
      const w = moveWin();
      w.add('h3', '', 'Move my progress'); const note = w.add('p', '', 'One moment…');
      w.add('button', 'btn', 'Close', w.add('div', 'mvrow')).onclick = w.close;
      if (!M.canMove()) return moveFail(w, 'nocrypto');
      const r = await moveFetch(k.a, k.dk, w, note);
      if (!w.open) return;
      if (r.error) moveFail(w, r.error); else moveAsk(w, r);
    });
  }
  const takeMoveLink = () => { // true: a move link was waiting
    let h = window.__ttMove || '';
    window.__ttMove = '';
    if (!h && location.hash.indexOf('#mv=') === 0) { h = location.hash; try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { location.hash = ''; } }
    if (!h) return false;
    moveLink(h);
    return true;
  };
  // ---------- backup ----------
  function backupSave() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('tt-')) data[k] = localStorage.getItem(k); }
    const name = 'twistmentor-backup-' + dayKey() + '.json';
    const blob = new Blob([JSON.stringify({ app: 'TwistMentor', version: 1, saved: new Date().toISOString(), data })], { type: 'application/json' });
    const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
    if (TOUCH && file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).catch(() => {}); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function backupLoad(file, msg) {
    const reader = new FileReader();
    reader.onload = () => withPart('move', () => !!window.Move, () => {
      let b = null;
      try { b = JSON.parse(reader.result); } catch (e) { /* handled below */ }
      if (!b || (b.app !== 'TwistMentor' && b.app !== 'Twist' + 'Tutor') || !b.data || typeof b.data !== 'object') { msg.textContent = 'That is not a TwistMentor backup file.'; return; }
      const all = Object.keys(b.data).filter((k) => k.startsWith('tt-')), keep = window.Move.checkData(b.data, cleanSaved).data; // only known keys of the known shapes; the rest is left out
      const left = all.length - Object.keys(keep).length;
      if (all.length && !Object.keys(keep).length) { msg.textContent = 'That is not a TwistMentor backup file.'; return; }
      if (!window.confirm(tr('Replace everything on this device (favourites, progress, times) with the backup from ' + backupDate(b.saved) + '?'))) return;
      for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith('tt-')) localStorage.removeItem(k); }
      for (const k of Object.keys(keep)) localStorage.setItem(k, keep[k]);
      if (left) { msg.textContent = 'Some parts of the backup file could not be read and were left out. Everything else is loaded.'; setTimeout(() => location.reload(), 4000); return; }
      location.reload();
    });
    reader.readAsText(file);
  }
  const SITE_NOTICE = []; // the owner's name, address and contact, one line each; shown on the Me page when filled in
  function backupDate(v) { // the backup's date written the way the reader's language writes dates
    const d = new Date(v);
    return isNaN(d) ? String(v).slice(0, 10) : d.toLocaleDateString(document.documentElement.lang || undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  }
  const KEYS = [
    ['/', 'Search everything'],
    ['Tab · Enter', 'Move between cases and buttons, and open one'],
    ['Space', 'Play or pause the algorithm'],
    ['← →', 'One move back or forward'],
    ['Home', 'Back to the start of the algorithm'],
    ['F', 'Add to favourites or remove from them'],
    ['Space', 'Timer: hold, then let go to start. Any key stops the clock. Esc cancels the solve.'],
    ['Space · Enter', 'Trainer: show the answer'],
    ['1 2 3', "Trainer: rate the case (didn't know, hard, knew it)"],
    ['1 2 3 4', 'Recognition quiz: pick an answer. Enter goes to the next question.'],
    ['Space · →', 'Move practice: pause or go on, and the next move'],
  ];
  function reportMistake(where) { // opens a ready-made report form; nothing is sent by the app itself
    const at = where || (S.set && !S.page && S.set.n ? S.set.n + (S.kase && S.kase.n ? ' · ' + S.kase.n : '') : '');
    const body = 'Where (set, case or course step): ' + (at || '(please write where you saw it)') + '\n\nWhat is wrong:\n\nWhat it should be (if you know):\n\n---\nLanguage: ' + ((window.i18n && window.i18n.lang) || 'en');
    const url = REPORT_AT + '?title=' + encodeURIComponent('Mistake' + (at ? ': ' + at : '')) + '&body=' + encodeURIComponent(body);
    const box = videoModal('Report a mistake'), wrap = document.createElement('div'), p = document.createElement('p'), go = document.createElement('button'), cp = document.createElement('button');
    wrap.className = 'vlist prog'; // say first that the form is on GitHub and needs an account there: the site itself needs none
    p.textContent = 'Reports are collected on GitHub, where you need a free account to send one. The form opens with the place already filled in.';
    go.className = 'btn go'; go.textContent = 'Open the report form';
    go.onclick = () => { window.open(url, '_blank', 'noopener'); closeVideo(); };
    cp.className = 'btn'; cp.textContent = 'Copy the report text';
    cp.onclick = () => copyText(body, 'Copied');
    wrap.append(p, go, cp);
    box.appendChild(wrap);
  }
  const REPORT_AT = 'https://github.com/Nemrolt/twisttutor/issues/new'; // the one place reports go: change it here when the contact address for twistmentor.com is ready
  const ME_ICONS = {
    flame: '<path d="M12 21c3.5 0 6-2.5 6-5.9 0-2.6-1.6-4.3-3-6.1-.9-1.2-1.6-2.6-1.6-4.5-2.4 1.3-3.6 3.4-3.7 5.6-.900-.600-1.5-1.5-1.8-2.600C6.7 9.3 6 11.4 6 15.1 6 18.5 8.5 21 12 21z"/>',
    snow: '<path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    flag: '<path d="M6 21V4M6 5h11l-2.2 3.500L17 12H6"/>',
    duel: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.800a3 3 0 0 1 0 5.400M17.5 14.200a5.5 5.5 0 0 1 3 4.8"/>',
    bag: '<path d="M5.5 8h13l1 12h-15zM9 8V7a3 3 0 0 1 6 0v1"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c2.5 2.3 3.8 5.1 3.8 8.500s-1.3 6.2-3.8 8.500c-2.5-2.3-3.8-5.1-3.8-8.500s1.3-6.2 3.8-8.500z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.400M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    letters: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 16 3.5-8 3.5 8M9.8 13.500h4.4"/>',
    install: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.500M5 19.500h14"/>',
    swap: '<path d="M4 8h14M14.5 4.5 18 8l-3.5 3.500M20 16H6M9.5 12.5 6 16l3.5 3.5"/>',
    keys: '<rect x="3" y="6.5" width="18" height="11" rx="2.5"/><path d="M7 10.500h.01M11 10.500h.01M15 10.500h.01M8 14h8"/>',
    book: '<path d="M5 4.500h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
    alert: '<path d="M12 4 21 19.500H3zM12 10v4.500M12 17h.01"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.500V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.500M12 7.500h.01"/>',
  };
  const meIcon = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ME_ICONS[name] || TILE_ICONS[name] || '') + '</svg>';
  let meTab = 'overview', meKeep = false; // the Me page opens on its overview, unless a link asks for one of its other parts
  function openMe(tab, id) {
    if (tab === 'help' && !id) id = 'mehelp';
    meTab = tab; meKeep = true;
    showPage('me');
    if (id) setTimeout(() => { const e = $(id); if (!e) return; if (e.tagName === 'DETAILS') e.open = true; e.scrollIntoView({ block: 'start' }); }, 60);
  }
  function buildMe(box) {
    if (!meKeep) meTab = 'overview';
    meKeep = false;
    const body = document.createElement('div');
    body.className = 'vlist prog me';
    const mk = (tag, cls, text, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (into || body).appendChild(e); return e; };
    const el = (tag, cls, text) => mk(tag, cls, text);
    if (meTab === 'help') meTab = 'settings'; // settings and help are one part
    const TABS = [['overview', 'Overview', ''], ['badges', 'Badges', 'Badges'], ['settings', 'Settings and help', 'Settings']];
    const tabs = el('div', 'metabs');
    tabs.setAttribute('role', 'tablist');
    for (const [id, name] of TABS) {
      const b = mk('button', 'pill' + (meTab === id ? ' on' : ''), name, tabs);
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', meTab === id ? 'true' : 'false');
      b.onclick = () => { meTab = id; meKeep = true; box.textContent = ''; buildMe(box); box.scrollTop = 0; };
    }
    if (meTab !== 'overview') el('h2', 'big', TABS.find((t) => t[0] === meTab)[2]);
    // one group of rows: icon, words, and a value, a control or an arrow at the end
    const group = () => el('div', 'megroup');
    const row = (g, o) => {
      const r = mk(o.go ? 'button' : o.field ? 'label' : 'div', 'merow' + (o.done ? ' done' : ''), '', g);
      if (o.icon) mk('span', 'meic', '', r).innerHTML = meIcon(o.icon);
      const t = mk('span', 'metx', '', r);
      mk('b', o.plain ? 'notr' : '', o.title, t);
      if (o.sub) mk('small', o.subplain ? 'notr' : '', o.sub, t);
      if (o.value !== undefined) mk('span', 'meval notr', o.value, r);
      if (o.control) { const c = mk('span', 'mectl', '', r); c.appendChild(o.control); }
      if (o.go) { mk('i', 'mego', '›', r).setAttribute('aria-hidden', 'true'); r.onclick = o.go; }
      return r;
    };
    const fold = (g, o) => { // a row that opens in place
      const d = mk('details', 'mefold', '', g), s = mk('summary', 'merow', '', d);
      if (o.id) d.id = o.id;
      mk('span', 'meic', '', s).innerHTML = meIcon(o.icon);
      mk('b', '', o.title, mk('span', 'metx', '', s));
      mk('i', 'mego', '›', s).setAttribute('aria-hidden', 'true');
      return mk('div', 'mefoldbody', '', d);
    };

    if (meTab === 'overview') {
      const done = today.d === dayKey() ? today.n : 0, n = streakNow();
      const xp = xpNow(), lv = levelOf(xp), next = RANKS[lv + 1];
      // ----- the top: the streak in big letters, what comes next, and the level -----
      const hero = el('div', 'mehero'), hw = mk('div', 'mewords', '', hero);
      const h = mk('h2', 'mehead', '', hw);
      if (n) { mk('span', 'notr num', n + ' ', h); mk('span', '', n === 1 ? 'day in a row' : 'days in a row', h); } else h.textContent = 'Your progress';
      const step = BEGIN.g.find((g) => !learned.has(stepKey(BEGIN, g)));
      if (step) {
        const p = mk('p', 'melead', '', hw);
        mk('span', '', 'Next up', p); p.appendChild(document.createTextNode(': ')); mk('span', '', step.n, p);
        mk('button', 'btn go mego1', stepsDone(BEGIN) ? 'Keep going' : 'Start the course', hw).onclick = () => gotoStep(BEGIN, step);
      } else mk('button', 'btn go mego1', 'Browse algorithms', hw).onclick = () => { askNext = true; selectSet(algSet); };
      const lvl = mk('div', 'melevel', '', hero);
      mk('b', 'melv', 'Level ' + (lv + 1) + ' · ' + RANKS[lv][1], lvl);
      mk('div', 'progress', '', lvl).innerHTML = '<i style="width:' + (next ? Math.round(100 * (xp - RANKS[lv][0]) / (next[0] - RANKS[lv][0])) : 100) + '%"></i>';
      mk('small', 'steps', next ? xp + ' XP · ' + (next[0] - xp) + ' to the next level' : xp + ' XP', lvl);
      // the last seven days: a filled mark for every day with practice
      const week = el('div', 'meweek'), have = new Set(days.concat(freeze.used));
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const c = mk('span', 'notr' + (have.has(dayKey(d)) ? ' on' : '') + (i === 0 ? ' now' : ''), '', week);
        let w = ''; try { w = d.toLocaleDateString((window.i18n && window.i18n.lang) || 'en', { weekday: 'short' }); } catch (e) { w = ''; }
        mk('i', '', '', c).innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 12.5 3.5 3.5 7.5-8"/></svg>'; mk('small', '', w, c);
      }

      // ----- today's small tasks, and the numbers -----
      const two = el('div', 'metwo'), tasks = mk('div', 'metasks', '', two);
      mk('h3', 'mebig', 'Today', tasks);
      const task = (title, have2, need, isDone) => {
        const r = mk('div', 'metask' + (isDone ? ' done' : ''), '', tasks), line = mk('div', '', '', r);
        mk('span', '', title, line);
        if (isDone) mk('b', '', 'Done', line); else mk('b', 'notr', have2 + ' / ' + need, line);
        mk('div', 'progress', '', r).innerHTML = '<i style="width:' + Math.round(100 * Math.min(1, need ? have2 / need : 0)) + '%"></i>';
      };
      task("Today's goal", Math.min(done, GOAL), GOAL, done >= GOAL);
      for (const q of questsToday()) task(q.text, q.have, q.need, q.done);
      mk('small', 'menote', 'Three small tasks a day. Each gives 15 XP, all three another 30.', tasks);
      const tiles = mk('div', 'menums', '', two), b3 = best3();
      const statTile = (value, label) => { const d = mk('div', '', '', tiles); mk('b', 'notr', value, d); mk('small', '', label, d); };
      statTile(String(nLearned()), 'Cases learned');
      statTile(String(nSolves()), 'Solves timed');
      statTile(b3 < Infinity ? fmtTime(b3) : '–', 'Best 3x3 time');
      statTile(String(streakBest()), 'Longest streak');
      let g = group();
      row(g, { icon: 'snow', title: 'Streak freezes', sub: 'A freeze saves your streak when you miss one day. You earn one for every 7 days in a row.', value: freeze.have + ' / 2' });
      const mine = daily[dayKey()];
      row(g, { icon: 'day', title: "Today's scramble", sub: mine ? 'A new scramble comes tomorrow.' : 'One 3x3 scramble per day, the same for everyone who uses TwistMentor.', value: mine ? fmtTime(mine) : undefined, go: startDaily });

      // ----- the yellow band: a friend -----
      const site = homeLink();
      const shareText = () => tr('Level ' + (lv + 1) + ' · ' + RANKS[lv][1]) + ' · ' + n + ' ' + tr(n === 1 ? 'day in a row' : 'days in a row') + ' · ' + tr('Cases learned') + ': ' + nLearned();
      const yb = el('div', 'yband'), yw = mk('div', '', '', yb), ya = mk('div', 'ybtns', '', yb);
      mk('h3', '', 'Can your friend beat your time?', yw);
      mk('p', '', 'Solve a scramble. Then send your time to a friend. They try to beat it.', yw);
      mk('button', 'dbtn', 'Challenge a friend', ya).onclick = () => startOwnDuel(T.puzzle);
      mk('button', 'obtn', 'Share my progress', ya).onclick = () => { if (TOUCH && navigator.share) navigator.share({ title: 'TwistMentor', text: shareText(), url: site }).catch(() => {}); else copyText(shareText() + ' ' + site, 'Link copied'); };
      g = group();
      { // each way to share: "Copy link" (first on a computer) and, where the device has a share sheet, "Share" (first on a phone)
        const shareRow = (o, text) => {
          const seg = document.createElement('span'), copy = document.createElement('button');
          seg.className = 'seg meshare';
          copy.type = 'button'; copy.className = 'btn'; copy.textContent = 'Copy link';
          copy.onclick = () => copyText(text() + ' ' + site, 'Link copied');
          seg.appendChild(copy);
          if (navigator.share) {
            const sh = document.createElement('button');
            sh.type = 'button'; sh.className = 'btn'; sh.textContent = 'Share';
            sh.onclick = () => navigator.share({ title: 'TwistMentor', text: text(), url: site }).catch(() => {});
            if (TOUCH) seg.prepend(sh); else seg.appendChild(sh);
          }
          const r = row(g, Object.assign(o, { control: seg }));
          r.classList.add('wrap');
          return r;
        };
        const list = duels().slice(0, 8);
        if (list.length) {
          const box2 = document.createElement('div'); box2.className = 'duellist';
          const hh = document.createElement('b'); hh.textContent = 'My challenges'; box2.appendChild(hh);
          for (const d of list) {
            const li = document.createElement('div'); li.className = 'duelrow ' + (d.res || 'wait');
            const t = document.createElement('span'); t.textContent = duelLine(d); li.appendChild(t);
            if (d.role === 'sent' && !d.res && d.link) { const bb = document.createElement('button'); bb.type = 'button'; bb.className = 'btn'; bb.textContent = 'Send again'; bb.onclick = () => shareDuel(trf('I solved the {p} in {t}. Can you beat me?', { p: d.p, t: dTime(d.mine) }), d.link, bb); li.appendChild(bb); }
            box2.appendChild(li);
          }
          g.appendChild(box2);
        }
        if (b3 < Infinity) shareRow({ icon: 'timer', title: 'Share my best time', value: fmtTime(b3) }, () => tr('My best 3x3 time') + ': ' + fmtTime(b3) + '. ' + tr('Can you beat it?'));
        shareRow({ icon: 'flag', title: 'Invite a friend' }, () => tr('Free. No account. No ads. Works offline.'));
      }

      // ----- every puzzle: its drawing, one dot per step of its first course -----
      el('h3', 'mebig', 'Your puzzles');
      const pz = el('div', 'mepuz');
      for (const fam of LEARN_FAMS) { // the Clock too: it has a course and timer times, only no algorithm sets
        const course = fam === '3x3' ? BEGIN : MORE.find((m) => famOf(m) === fam);
        if (!course && !SETS.some((x) => famOf(x) === fam)) continue;
        const cases = [...ORIGIN.keys()].filter((k) => famOf(ORIGIN.get(k).set) === fam);
        const known = cases.filter((k) => stat[favKey(k)] === 'learned').length, going = cases.filter((k) => stat[favKey(k)] === 'learning').length;
        const rec = T.data[fam], ts = rec && rec.solves && rec.solves.length ? timerStats(rec) : null;
        const bits = [], lines = [];
        for (const c of COURSES.filter((x) => famOf(x) === fam && x.g.length)) { // every other course of this puzzle with a step done
          const sn = c.g.filter((x) => learned.has(stepKey(c, x))).length;
          if (c !== course && sn) lines.push(fillIn('{1}: {2} of {3} steps', tr(itemLabel(c)), sn, c.g.length));
        }
        if (known || going) bits.push(known + ' ' + tr('learned') + (going ? ', ' + going + ' ' + tr('learning') : ''));
        if (ts && ts.best !== null) bits.push(tr('Best') + ' ' + fmtTime(ts.best));
        const r = mk('button', 'mepz', '', pz);
        r.type = 'button'; r.onclick = () => selectSet(course || SETS.find((x) => famOf(x) === fam));
        mk('span', 'mepzic', '', r).innerHTML = glyph(fam);
        const tx = mk('span', 'mepztx', '', r);
        mk('b', 'notr', fam, tx);
        const sub = lines.concat(bits.length ? [bits.join(' · ')] : []).join('\n');
        if (sub) mk('small', 'notr', sub, tx);
        if (course && course.g.length) {
          const dn = course.g.filter((x) => learned.has(stepKey(course, x))).length, dots = mk('span', 'medots', '', r);
          for (const x of course.g) mk('i', learned.has(stepKey(course, x)) ? 'on' : '', '', dots);
          mk('span', 'mepzn', dn + ' of ' + course.g.length, r);
        }
      }
      if (gearOn()) {
        const buy = el('div', 'buyband'), bw = mk('div', '', '', buy);
        mk('h3', '', 'Which cube should I buy?', bw);
        mk('p', '', 'Cubes, timers and more, for every level', bw);
        const go = mk('button', 'ybtn', 'Open the buying guide', bw);
        go.type = 'button'; go.onclick = () => openGear('home');
      }
    }

    if (meTab === 'badges') {
      const got = BADGES.filter((b) => b[3]()).length;
      const head = el('div', 'mecount');
      mk('b', 'notr num', got + ' / ' + BADGES.length, head);
      mk('div', 'progress', '', head).innerHTML = '<i style="width:' + Math.round(100 * got / BADGES.length) + '%"></i>';
      for (const grp of ['Learning', 'Trainer', 'Timer', 'Streak']) {
        el('h3', '', grp);
        const g = group();
        for (const [glyph, name, how, test, where] of BADGES) {
          if (where !== grp) continue;
          const on = test(), r = mk('div', 'merow mebadge' + (on ? ' on' : ''), '', g), m = mk('span', 'medal notr', '', r);
          if (glyph[0] === '@') m.innerHTML = meIcon(glyph.slice(1)); else { m.textContent = glyph; if (glyph.length > 2) m.classList.add('sm'); }
          const t = mk('span', 'metx', '', r);
          mk('b', '', name, t); mk('small', '', how, t);
          if (on) mk('span', 'megot', '', r).innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 12.5 3.5 3.5 7.5-8"/></svg>';
        }
      }
    }

    if (meTab === 'settings') {
      let g = group();
      if (window.i18n) row(g, { icon: 'globe', title: 'Language', control: langSelect(), field: true });
      const look = document.createElement('div');
      look.className = 'seg';
      look.setAttribute('role', 'group'); look.setAttribute('aria-label', 'Look');
      for (const [v, name] of [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]) {
        const b = mk('button', 'btn' + (theme === v ? ' on' : ''), name, look);
        b.onclick = () => { theme = v; keep('tt-theme', v); applyTheme(); dirty = true; look.querySelectorAll('.btn').forEach((x) => x.classList.toggle('on', x === b)); };
      }
      row(g, { icon: 'sun', title: 'Look', control: look }).classList.add('wrap');
      const letters = document.createElement('input');
      letters.type = 'checkbox';
      letters.checked = cb;
      letters.onchange = () => { cb = letters.checked; keep('tt-cb', cb ? '1' : ''); dirty = true; };
      row(g, { icon: 'letters', title: 'Letters on the stickers (helps if colours are hard to tell apart)', control: letters, field: true });

      const mband = el('div', 'meband'), mcol = mk('div', '', '', mband);
      mk('h3', 'mebig', 'Move to another device', mcol);
      const mv = mk('div', 'mecard', '', mcol);
      mk('small', '', 'Bring your progress onto your other device with a picture or a short code. No account needed. Nothing is lost on either device.', mv);
      const mvTwo = mk('div', 'seg', '', mv);
      mk('button', 'btn go', 'Move my progress', mvTwo).onclick = moveSend;
      mk('button', 'btn', 'I have a code', mvTwo).onclick = moveCode;
      const card = mk('div', 'mecard', '', mcol);
      mk('small', '', 'Everything is stored on this device only. Save a backup file, send it to your other device (mail, cloud, cable) and load it there. Loading replaces what is on that device.', card);
      const two = mk('div', 'seg', '', card);
      const save = mk('button', 'btn go', 'Save backup file', two), loadB = mk('button', 'btn', 'Load backup file', two), inp = mk('input', '', '', two);
      inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none';
      const msg = mk('small', 'warn', '', card);
      save.onclick = backupSave;
      loadB.onclick = () => inp.click();
      inp.onchange = () => { if (inp.files[0]) backupLoad(inp.files[0], msg); };

      if (!standalone()) {
        const icol = mk('div', '', '', mband);
        mk('h3', 'mebig', 'Install as an app', icol);
        const c2 = mk('div', 'mecard', '', icol);
        mk('small', '', 'Put TwistMentor on your home screen. It then opens like an app, works without internet and keeps your progress safe.', c2);
        if (installEvt) mk('button', 'btn', 'Install', c2).onclick = () => { installEvt.prompt(); installEvt = null; };
        else if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) mk('small', '', 'On iPhone or iPad: open this page in Safari, tap the Share button, then “Add to Home Screen”.', c2);
        else mk('small', '', 'In your browser menu, choose “Install app” or “Add to Home Screen”.', c2);
      }
    }

    if (meTab === 'settings') {
      el('h2', 'big', 'Help').id = 'mehelp';
      let g = group();
      const words = fold(g, { icon: 'book', title: 'Cube words explained', id: 'words' });
      for (const [w, d] of WORDS) { const r = mk('div', 'word', '', words); mk('b', '', w, r); mk('span', '', d, r); }
      if (!TOUCH) { // keyboard shortcuts, listed where a keyboard user can find them
        const keys = fold(g, { icon: 'keys', title: 'Keyboard shortcuts', id: 'keys' });
        for (const [k, d] of KEYS) { const r = mk('div', 'word', '', keys); mk('b', 'notr', k, r); mk('span', '', d, r); }
      }
      if (window.TTGuide) row(g, { icon: 'info', title: 'Show the guide again', sub: 'The short tips about the tabs come back, once each.', go: () => window.TTGuide.again() });
      row(g, { icon: 'alert', title: 'Report a mistake', sub: 'Tell us which set, case or step it is and what is wrong. Every report helps to keep the site correct.', go: () => reportMistake() });
      el('h3', '', 'About');
      g = group();
      const pv = fold(g, { icon: 'lock', title: 'Privacy', id: 'privacy' });
      for (const line of window.TT_SITE.PRIVACY) mk('small', '', tapWord(line), pv);
      if (SITE_NOTICE.length) { const sn = fold(g, { icon: 'info', title: 'Site notice', id: 'notice' }); for (const line of SITE_NOTICE) mk('small', 'notr', line, sn); }
      el('small', 'menote', 'Free. No account. No ads. Works offline.');
      el('small', 'menote', 'Your progress is saved on this device only.');
    }
    box.appendChild(body);
  }

  // ---------- learning status ----------
  function showStatButton() {
    const s = S.kase ? stat[favKey(S.kase)] : null;
    $('stat').textContent = s === 'learned' ? '✔ Learned' : s === 'learning' ? tapWord('◐ Learning · tap when known') : '＋ Add to learning'; // the words say what a tap does: add, then mark as known
    $('stat').className = 'btn ' + (s || '');
    $('stat').title = s === 'learned' ? 'You know this one. Click to clear the mark.' : s === 'learning' ? 'You are learning this one. Click to mark it as learned.' : 'Add to the cases you are learning';
  }
  function cycleStat() {
    if (!S.kase) return;
    const key = favKey(S.kase), s = stat[key];
    if (!s) stat[key] = 'learning'; else if (s === 'learning') stat[key] = 'learned'; else delete stat[key];
    saveStat();
    checkBadges();
    showStatButton();
    const top = $('list').scrollTop;
    buildList();
    $('list').scrollTop = top;
  }

  // ---------- trainer (spaced repetition) and recognition quiz ----------
  const STEPS = [60e3, 10 * 60e3, 864e5, 3 * 864e5, 7 * 864e5, 21 * 864e5]; // waiting time per level
  const span = (ms) => (ms < 36e5 ? Math.max(1, Math.round(ms / 6e4)) + ' min' : ms < 864e5 ? Math.round(ms / 36e5) + ' h'
    : Math.round(ms / 864e5) + (Math.round(ms / 864e5) === 1 ? ' day' : ' days'));
  function setupText(moves) { // the turns that take a solved puzzle to the start position of these moves
    if (moves.end || moves.fwd) return ''; // ends lying on another side: no simple way back
    const puz = moves.puz || '';
    return (moves.pre ? moves.pre.map((mv) => mv.text).join(' ') + ' ' : '') + moves.slice().reverse().map((mv) => {
      const t = mv.text;
      if (puz === 'Megaminx') return t.includes("'") ? t.replace("'", '') : t.replace(/^([A-Za-z]+)/, "$1'");
      if (puz === 'Square-1') return mv.itext || t; // (x,y) -> (-x,-y); the slash undoes itself
      if (t.endsWith("'")) return t.slice(0, -1);
      if (puz === 'Pyraminx' || /^Skewb/.test(puz)) return /^[xyz]2$/.test(t) ? t : /2$/.test(t) ? t.slice(0, -1) : t + "'";
      return /2$/.test(t) && !puz ? t : t + "'";
    }).join(' ');
  }
  const timeOf = (k) => { const t = (srs[favKey(k)] || {}).t; return t && t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0; };
  function trainPool() {
    if (Q.src === 'slow') return [...ORIGIN.keys()].filter(timeOf).sort((a, b) => timeOf(b) - timeOf(a)).slice(0, 10); // the ten cases that take you longest
    if (Q.src === 'learning') return [...ORIGIN.keys()].filter((k) => stat[favKey(k)] === 'learning');
    if (Q.src === 'FAV') return FAV.all.slice();
    const set = SETS.find((s) => s.id === Q.src) || SETS[1], all = [];
    for (const g of set.g) if (!Q.group || g.n === Q.group) all.push(...g.c);
    return all;
  }
  function trainBox() { const box = $('train'); box.textContent = ''; return box; }
  function trainButton(box, label, cls, fn, sub) {
    const b = document.createElement('button');
    b.className = 'btn ' + cls;
    b.textContent = label;
    if (sub) { const sm = document.createElement('small'); sm.textContent = sub; b.appendChild(sm); }
    b.onclick = fn;
    box.appendChild(b);
    return b;
  }
  function trainIdle(title, text, button) {
    setPlaying(false);
    Q.kase = null; Q.shown = false;
    S.kase = null; S.moves = []; S.cubies = C.solved(); S.model = null; S.idx = 0; S.anim = null; dirty = true;
    document.body.classList.add('asking');
    $('title').textContent = title;
    $('group').textContent = text;
    $('tip').textContent = '';
    const box = trainBox();
    if (button) trainButton(box, 'Practise anyway', 'go', () => { Q.free = true; trainNext(); });
  }
  function trainNext() {
    const pool = trainPool(), now = Date.now(), last = Q.kase;
    if (!pool.length) {
      trainIdle('Nothing to train yet', Q.src === 'slow' ? 'No times yet. Train some cases first — the trainer remembers how long each one takes you.' : Q.src === 'learning' ? 'Open a case and press "＋ Add to learning" to add it here — or choose a whole set in the panel.'
        : Q.src === 'FAV' ? 'You have no favourites yet. Choose another source in the panel.' : 'This selection is empty.');
      // the choice of what to train also sits on the main screen, so nobody has to find it in the panel
      return setTimeout(() => {
        const orig = $('trainsrc'), box = $('train');
        if (!orig || !box || box.querySelector('select') || !document.body.classList.contains('asking')) return;
        const l = document.createElement('label'), copy = orig.cloneNode(true);
        copy.removeAttribute('id');
        copy.value = orig.value;
        copy.onchange = () => { orig.value = copy.value; orig.dispatchEvent(new Event('change')); };
        l.className = 'trainpick';
        l.append('Train', copy);
        box.prepend(l);
      }, 0);
    }
    const others = pool.length > 1 ? pool.filter((k) => k !== last) : pool;
    let pick;
    if (Q.mode === 'quiz') {
      Q.missed = Q.missed.filter((k) => others.includes(k));
      pick = Q.missed.length && Q.asked - Q.missedAt >= 3 ? Q.missed.shift() : others[Math.floor(Math.random() * others.length)];
      Q.asked++;
    } else {
      const due = others.filter((k) => srs[favKey(k)] && srs[favKey(k)].due <= now).sort((a, b) => srs[favKey(a)].due - srs[favKey(b)].due);
      pick = Q.src === 'slow' ? others[Math.floor(Math.random() * others.length)] : due[0] || others.find((k) => !srs[favKey(k)]) || (Q.free ? others[Math.floor(Math.random() * others.length)] : null);
      if (!pick) {
        const next = Math.min(...pool.map((k) => (srs[favKey(k)] ? srs[favKey(k)].due : Infinity)));
        return trainIdle('All caught up ✔', 'Nothing is due right now. Next review in ' + span(next - now) + '.', true);
      }
    }
    setPlaying(false);
    Q.kase = pick; Q.shown = false;
    S.kase = pick; S.group = ORIGIN.get(pick).group;
    const sid = ORIGIN.get(pick).set.id;
    Q.pre = !Q.turn || sid === 'Cross' || sid === 'Beginner' ? '' : sid === 'F2L' ? any(['', 'y', "y'", 'y2']) : any(['', 'U', "U'", 'U2']);
    Q.mir = !!Q.flip && Q.mode === 'recall' && sid !== 'Beginner' && sid !== 'Advanced-F2L' && sid !== 'Expert-F2L' && Math.random() < 0.5; // Advanced and Expert F2L: each picture names its own slots, so it is not mirrored
    if (Q.neutral) { // another colour on top each time
      let m = Object.assign({}, C.SCHEMES.yellow);
      const turn = (o, c) => { const n = Object.assign({}, o); c.forEach((f, i) => { n[c[(i + 1) % 4]] = o[f]; }); return n; };
      for (let i = Math.floor(Math.random() * 4); i > 0; i--) m = turn(m, ['U', 'F', 'D', 'B']);
      for (let i = Math.floor(Math.random() * 4); i > 0; i--) m = turn(m, ['U', 'R', 'D', 'L']);
      for (let i = Math.floor(Math.random() * 4); i > 0; i--) m = turn(m, ['F', 'R', 'B', 'L']);
      C.SCHEMES.any = m;
    }
    if (Q.lock) { S.yaw = DEFAULT_VIEW.yaw; S.pitch = DEFAULT_VIEW.pitch; }
    Q.t0 = performance.now();
    S.moves = parseFor(pick, variant(algsOf(pick)[0].m));
    jumpTo(0);
    document.body.classList.add('asking');
    $('title').textContent = Q.mode === 'quiz' ? 'Which case is this?' : 'How do you solve this?';
    $('group').textContent = ORIGIN.get(pick).set.n + ' · drag the cube to look around';
    $('tip').textContent = '';
    if (Q.mode === 'recall') { // how to get this case on a real cube
      let setup = setupText(S.moves);
      if (setup && sid === 'F2L') { const oll = SETS.find((s) => s.id === 'OLL'); if (oll) setup = setupText(C.parseAlg(any(any(oll.g).c).a[0].m)) + ' ' + any(['', 'U ', "U' ", 'U2 ']) + setup; } // the top layer mixed too, as in a real solve
      if (setup) $('tip').textContent = 'To set it up, start solved and do: ' + setup;
    }
    const box = trainBox();
    if (Q.mode === 'recall') { trainButton(box, 'Show answer', 'go', trainReveal); return; }
    // quiz: the right case plus up to three others, from the same group where possible
    const o = ORIGIN.get(pick), sameGroup = o.set.g.find((g) => g.n === o.group).c, all = [].concat(...o.set.g.map((g) => g.c));
    const options = [pick];
    for (const list of [sameGroup, all]) {
      const rest = list.filter((k) => !options.includes(k) && !options.some((x) => x.a[0].m === k.a[0].m));
      while (options.length < 4 && rest.length) options.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
    }
    options.sort(() => Math.random() - 0.5);
    Q.options = options.map((k) => {
      const b = trainButton(box, '', 'opt', () => quizAnswer(k));
      const name = document.createElement('b'), alg = document.createElement('small');
      name.textContent = k.n;
      alg.textContent = k.a[0].m;
      b.append(name, alg);
      return { k, b };
    });
  }
  function trainShowCase() {
    const k = Q.kase;
    Q.shown = true;
    document.body.classList.remove('asking');
    selectCase(k, ORIGIN.get(k).group, null);
  }
  function trainReveal() {
    if (!Q.kase || Q.shown) return;
    Q.ms = document.querySelector('.toast.hint') ? null : Math.round(performance.now() - Q.t0); // a tip was still on the screen: this time does not count
    trainShowCase();
    if (Q.mir) $('title').textContent += ' (mirrored)';
    const old = (srs[favKey(Q.kase)] || {}).t || [];
    $('tip').textContent = (Q.ms === null ? '' : 'Your time: ' + fmtTime(Q.ms) + ' s') + (Q.ms !== null && old.length ? ' · your average for this case: ' + fmtTime(old.reduce((a, b) => a + b, 0) / old.length) + ' s' : '');
    setPlaying(true);
    const e = srs[favKey(Q.kase)] || { box: 0 }, box = trainBox();
    trainButton(box, '✗ Didn\'t know', 'rate0', () => trainRate(0), span(STEPS[0])); // the wait until it comes back goes on its own small line, so the button never breaks in the middle
    trainButton(box, '~ Hard', 'rate1', () => trainRate(1), span(STEPS[e.box]));
    trainButton(box, '✓ Knew it', 'rate2', () => trainRate(2), span(STEPS[Math.min(5, e.box + 1)]));
  }
  function trainRate(r) {
    if (!Q.kase || !Q.shown) return;
    const key = favKey(Q.kase), e = srs[key] || { box: 0 };
    e.box = r === 0 ? 0 : r === 1 ? e.box : Math.min(5, e.box + 1);
    e.due = Date.now() + STEPS[e.box];
    if (Q.ms !== null && Q.ms < 120000) e.t = (e.t || []).concat(Q.ms).slice(-5);
    srs[key] = e;
    tally.rev++;
    // the trainer keeps the status marks up to date: level 5 of 6 counts as learned
    if (e.box >= 4) stat[key] = 'learned'; else if (!stat[key] || r === 0) stat[key] = 'learning';
    saveStat();
    Q.total++;
    if (r === 2) Q.right++;
    active();
    buildList();
    trainNext();
  }
  function quizAnswer(k) {
    if (Q.shown) return;
    const ok = k === Q.kase;
    Q.total++;
    if (ok) Q.right++; else { Q.missed.push(Q.kase); Q.missedAt = Q.asked; }
    Q.run = ok ? (Q.run || 0) + 1 : 0;
    tally.quiz++;
    tally.run = Math.max(tally.run, Q.run);
    active();
    const chosen = Q.options.find((o) => o.k === k).b, right = Q.options.find((o) => o.k === Q.kase).b;
    trainShowCase();
    const box = trainBox();
    for (const o of Q.options) { o.b.disabled = true; o.b.onclick = null; if (o.b === chosen || o.b === right) box.appendChild(o.b); }
    right.classList.add('right');
    if (!ok) chosen.classList.add('wrong');
    trainButton(box, ok ? '✓ Right — next' : '✗ Not quite — next', 'go', trainNext);
    buildList();
  }
  function startTrain() {
    Q.right = Q.total = 0; Q.free = false; Q.missed = []; Q.asked = 0; Q.missedAt = -9; Q.kase = null;
    $('algs').textContent = ''; $('moves').textContent = '';
    buildList();
    trainNext();
  }
  function buildTrainPanel(box) {
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const save = () => {
      try { localStorage.setItem('tt-train', JSON.stringify({ mode: Q.mode, src: Q.src, group: Q.group, turn: Q.turn, flip: Q.flip, lock: Q.lock, neutral: Q.neutral })); } catch (e) { /* ignore */ }
      startTrain();
    };
    const seg = document.createElement('div');
    seg.className = 'seg';
    for (const [mode, label] of [['recall', 'Trainer'], ['quiz', 'Recognition quiz']]) {
      const b = trainButton(seg, label, Q.mode === mode ? 'on' : '', () => { Q.mode = mode; save(); });
      b.title = mode === 'recall' ? 'Recall the algorithm yourself, then rate how it went' : 'Pick the right algorithm for the picture';
    }
    wrap.appendChild(seg);
    const p = document.createElement('p');
    p.textContent = Q.mode === 'recall'
      ? 'You see a start position. Solve it on your own cube (or in your head), then show the answer and say how it went. Cases you miss come back within minutes; cases you know wait days, then weeks. Under the picture you find the turns that set the case up on a solved cube, so you can practise with the real thing: the time until you show the answer is saved for each case.'
      : 'You see a start position and four algorithms. Pick the one that solves it. Missed cases come back a few questions later.';
    wrap.appendChild(p);
    const pool = trainPool(), learning = [...ORIGIN.keys()].filter((k) => stat[favKey(k)] === 'learning').length;
    const l = document.createElement('label'), sel = document.createElement('select');
    const opt = (s, value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; s.appendChild(o); };
    opt(sel, 'learning', 'Cases I am learning (' + learning + ')');
    opt(sel, 'FAV', '★ Favourites (' + FAV.all.length + ')');
    opt(sel, 'slow', 'My slowest cases (' + Math.min(10, [...ORIGIN.keys()].filter(timeOf).length) + ')');
    const blocks = []; // one block per puzzle, the 3x3 split by method, so the list stays easy to scan
    for (const fam of FAMS) {
      const sets = SETS.slice(1).filter((x) => famOf(x) === fam && !x.fwd);
      if (fam !== '3x3') { blocks.push([fam, sets]); continue; }
      for (const [label, ids] of METHODS) blocks.push(['3x3 · ' + tr(label), ids.map((id) => sets.find((x) => x.id === id)).filter(Boolean)]);
      blocks.push(['3x3', sets.filter((x) => !METHODS.some((m) => m[1].includes(x.id)))]);
    }
    for (const [label, sets] of blocks) {
      const og = document.createElement('optgroup');
      og.label = label;
      for (const set of sets) opt(og, set.id, tr(set.n) + ' (' + set.g.reduce((n, g) => n + g.c.length, 0) + ')');
      if (og.children.length) sel.appendChild(og);
    }
    sel.value = Q.src;
    sel.id = 'trainsrc';
    sel.onchange = () => { Q.src = sel.value; Q.group = ''; save(); };
    l.append('Train', sel);
    wrap.appendChild(l);
    const set = SETS.find((s) => s.id === Q.src);
    if (set && set.g.length > 1) {
      const l2 = document.createElement('label'), sel2 = document.createElement('select');
      opt(sel2, '', 'All groups');
      for (const g of set.g) opt(sel2, g.n, g.n + ' (' + g.c.length + ')');
      sel2.value = Q.group;
      sel2.onchange = () => { Q.group = sel2.value; save(); };
      sel2.style.maxWidth = '230px';
      l2.append('Group', sel2);
      wrap.appendChild(l2);
    }
    for (const [key, label, only] of [['turn', 'Turn the cube randomly, so a case is not always seen from the same side'], ['flip', 'Also show mirrored (left-hand) versions', 'recall'], ['lock', 'Lock the view: recognise the case from the two sides you see'], ['neutral', 'Another colour on top each time (colour-neutral practice, cubes only)']]) {
      if (only && Q.mode !== only) continue;
      const lab = document.createElement('label'), c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = !!Q[key];
      c.onchange = () => { Q[key] = c.checked; save(); };
      lab.append(c, label);
      wrap.appendChild(lab);
    }
    const now = Date.now(), tiles = document.createElement('div');
    tiles.className = 'tiles';
    const tile = (label, value) => {
      const d = document.createElement('div'), b = document.createElement('b');
      d.className = 'stat';
      b.textContent = value;
      d.append(label, b);
      tiles.appendChild(d);
    };
    tile('Cases', pool.length);
    tile('Learned', pool.filter((k) => stat[favKey(k)] === 'learned').length);
    if (Q.mode === 'recall') {
      tile('Due now', pool.filter((k) => srs[favKey(k)] && srs[favKey(k)].due <= now).length);
      tile('Not seen yet', pool.filter((k) => !srs[favKey(k)]).length);
    }
    tile('This session', Q.total ? Q.right + ' / ' + Q.total : '–');
    wrap.appendChild(tiles);
    const avg = (k) => { const t = (srs[favKey(k)] || {}).t; return t && t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0; };
    const slow = pool.filter(avg).sort((a, b) => avg(b) - avg(a)).slice(0, 5);
    if (Q.mode === 'recall' && slow.length) {
      const h = document.createElement('h2'), table = document.createElement('table');
      h.textContent = 'Your slowest cases';
      for (const k of slow) { const tr = table.insertRow(); tr.insertCell().textContent = k.n; tr.insertCell().textContent = fmtTime(avg(k)) + ' s'; }
      table.className = 'times';
      wrap.append(h, table);
    }
    const note = document.createElement('p');
    note.textContent = Q.mode === 'recall'
      ? 'The trainer also sets the marks for you: a case you rate becomes "Learning", and after about two weeks of knowing it, "Learned". ' + (TOUCH ? '' : 'Keys: Space shows the answer, 1 / 2 / 3 rate it.')
      : (TOUCH ? '' : 'Keys: 1–4 pick an answer, Enter goes on.');
    wrap.appendChild(note);
    box.appendChild(wrap);
  }

  // ---------- case list with thumbnails ----------
  let observer = null;
  function drawThumb(cv) {
    if (cv._fr) { drawLessonPic(cv); return; }
    const kase = cv._kase, dpr = window.devicePixelRatio || 1, size = cv._px || 80;
    cv.width = cv.height = size * dpr;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (puzOf(kase)) { Z.render(c, size, size, modelFor(parseFor(kase, kase.a[0].m)), { zoom: 0.95 }); return; }
    const state = kase.fwd ? C.solved(3) : C.startState(parseFor(kase, kase.a[0].m), sizeOf(kase));
    if (kase.fwd) C.applyMoves(state, C.parseAlg(kase.a[0].m, 3));
    const opts = { yaw: DEFAULT_VIEW.yaw, pitch: DEFAULT_VIEW.pitch, scheme: S.scheme, mask: mask(kase), zoom: 1.05 };
    if ((ISO_THUMB[ORIGIN.get(kase).set.id] && !kase.top) || sizeOf(kase) !== 3) C.draw3D(c, size, size, state, opts); else C.drawTop(c, size, size, state, opts);
  }
  // Small pictures inside the text of a course step: g.pics = [{ at: <sentence index>, seq: true (a row read left to right), f: [frames] }].
  // Each frame is a real cube position (see cube.js drawPic); the caption says what to look at.
  const PIC = 76, PIC_BIG = 100;
  function drawLessonPic(cv) {
    const dpr = window.devicePixelRatio || 1, px = cv._px || PIC;
    cv.width = cv.height = Math.round(px * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    try { if (cv._fr.pz) Z.lessonPic(c, px, px, cv._fr); else C.drawPic(c, px, px, cv._fr, S.scheme); } catch (e) { /* a picture that cannot be drawn stays empty */ }
  }
  // A looping 3D animation inside a step's text (a g.pics entry with play: the moves). Each move first shows its arrow, then turns
  // slowly; at the end it waits and starts again. It runs only while it is on screen, and not with the "reduce motion" setting
  // (then it shows a still with a play button). The print sheet uses the still pictures of the same entry (f).
  const ANIM = 210;
  const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function lessonAnim(pic, to) {
    if (pic.pz) { puzzleAnim(pic, to); return; }
    const fig = document.createElement('figure'), cv = document.createElement('canvas'), line = document.createElement('div'), btn = document.createElement('button');
    fig.className = 'lanim';
    cv.style.width = cv.style.height = ANIM + 'px';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', pic.play);
    line.className = 'lanimmoves notr';
    const size = pic.n || 3, moves = C.parseAlg(pic.play, size), pre = pic.s ? C.parseAlg(pic.s, size) : null, spans = pic.play.split(' ').map((w) => { const x = document.createElement('span'); x.textContent = w; line.appendChild(x); return x; });
    // pic.who (the finger tricks lesson): one line per move that names the finger or hand that makes it, shown while that move plays
    const who = pic.who ? document.createElement('div') : null, whoAt = { i: -2 };
    if (who) { who.className = 'lanimwho notr'; who.setAttribute('aria-live', 'off'); }
    btn.type = 'button';
    btn.className = 'lanimbtn';
    const LOOK = 450, TURN = 1000, STEP = LOOK + TURN, END = 1700, TOTAL = moves.length * STEP + END;
    const st = { playing: !reduceMotion(), seen: false, at: 0, t0: 0, raf: 0 };
    const ease = (f) => (f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2);
    function paint(t) {
      const dpr = window.devicePixelRatio || 1, px = Math.round(ANIM * dpr);
      if (cv.width !== px) cv.width = cv.height = px;
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, ANIM, ANIM);
      const cubies = C.solved(size), i = Math.min(moves.length, Math.floor(t / STEP)), k = t - i * STEP;
      if (pre) C.applyMoves(cubies, pre); // pic.s: the position the moves start from
      C.applyMoves(cubies, moves.slice(0, i));
      let anim = null, turn = null;
      if (i < moves.length) {
        turn = moves[i];
        if (k > LOOK) { const mv = moves[i]; anim = { axis: mv.axis, layers: mv.layers, angle: mv.q * Math.PI / 2 * ease(Math.min(1, (k - LOOK) / TURN)) }; }
      }
      spans.forEach((x, j) => x.classList.toggle('on', j === i));
      if (who && whoAt.i !== i) { whoAt.i = i; who.textContent = i < moves.length ? spans[i].textContent + ': ' + tr(pic.who[i]) : '\u00a0'; }
      try { C.draw3D(ctx, ANIM, ANIM, cubies, { yaw: pic.side === 'L' ? 0.6 : -0.6, pitch: 0.5, scheme: S.scheme, mask: pic.mask || 'full', zoom: 0.92, anim, turn: anim && Math.abs(anim.angle) > 0.9 * Math.PI / 2 * Math.abs(turn.q) ? null : turn }); } catch (e) { /* nothing to draw */ }
    }
    function tick(now) {
      st.raf = 0;
      if (!cv.isConnected || !st.playing || !st.seen) return;
      st.at = (now - st.t0) % TOTAL;
      paint(st.at);
      st.raf = requestAnimationFrame(tick);
    }
    function run() { if (st.raf || !st.playing || !st.seen) return; st.t0 = performance.now() - st.at; st.raf = requestAnimationFrame(tick); }
    function label() { btn.textContent = st.playing ? 'Pause' : 'Play'; btn.setAttribute('aria-pressed', st.playing ? 'true' : 'false'); }
    btn.onclick = () => { st.playing = !st.playing; label(); if (st.playing) run(); else { cancelAnimationFrame(st.raf); st.raf = 0; } };
    label();
    if (who) fig.append(cv, line, who, btn); else fig.append(cv, line, btn);
    to.appendChild(fig);
    paint(0);
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { for (const e of es) { st.seen = e.isIntersecting; if (st.seen) run(); } }).observe(cv);
    else { st.seen = true; run(); }
  }
  // The same looping animation for a puzzle that is not a cube (Megaminx course): the moves from pic.s, drawn like its lesson pictures.
  function puzzleAnim(pic, to) {
    const fig = document.createElement('figure'), cv = document.createElement('canvas'), line = document.createElement('div'), btn = document.createElement('button');
    fig.className = 'lanim';
    cv.style.width = cv.style.height = ANIM + 'px';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', pic.play);
    line.className = 'lanimmoves notr';
    const words = pic.play.split(' '), moves = Z.parse(pic.pz, pic.play), spans = words.map((w) => { const x = document.createElement('span'); x.textContent = w; line.appendChild(x); return x; });
    btn.type = 'button';
    btn.className = 'lanimbtn';
    const LOOK = 450, TURN = 1000, STEP = LOOK + TURN, END = 1700, TOTAL = moves.length * STEP + END;
    const st = { playing: !reduceMotion(), seen: false, at: 0, t0: 0, raf: 0 };
    const ease = (f) => (f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2);
    function paint(t) {
      const dpr = window.devicePixelRatio || 1, px = Math.round(ANIM * dpr);
      if (cv.width !== px) cv.width = cv.height = px;
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, ANIM, ANIM);
      const i = Math.min(moves.length, Math.floor(t / STEP)), k = t - i * STEP;
      const fr = { pz: pic.pz, s: [pic.s || '', ...words.slice(0, i)].join(' ').trim(), mask: pic.mask, side: pic.side, low: pic.low, zoom: 0.92 };
      let anim = null;
      if (i < moves.length) anim = { mv: moves[i], f: k > LOOK ? ease(Math.min(1, (k - LOOK) / TURN)) : 0 };
      spans.forEach((x, j) => x.classList.toggle('on', j === i));
      try { Z.lessonPic(ctx, ANIM, ANIM, fr, anim); } catch (e) { /* nothing to draw */ }
    }
    function tick(now) {
      st.raf = 0;
      if (!cv.isConnected || !st.playing || !st.seen) return;
      st.at = (now - st.t0) % TOTAL;
      paint(st.at);
      st.raf = requestAnimationFrame(tick);
    }
    function run() { if (st.raf || !st.playing || !st.seen) return; st.t0 = performance.now() - st.at; st.raf = requestAnimationFrame(tick); }
    function label() { btn.textContent = st.playing ? 'Pause' : 'Play'; btn.setAttribute('aria-pressed', st.playing ? 'true' : 'false'); }
    btn.onclick = () => { st.playing = !st.playing; label(); if (st.playing) run(); else { cancelAnimationFrame(st.raf); st.raf = 0; } };
    label();
    fig.append(cv, line, btn);
    to.appendChild(fig);
    paint(0);
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { for (const e of es) { st.seen = e.isIntersecting; if (st.seen) run(); } }).observe(cv);
    else { st.seen = true; run(); }
  }
  // A play button next to a step's pictures (a g.pics entry with clip: the name of its scene in clip.js): it opens a short clip
  // with voice that shows this part of the step again on the 3D cube. clip.js is fetched when the button is first used.
  const CLIP_LANGS = ['en', 'de', 'es', 'pt', 'vi', 'hi', 'zh', 'ja', 'fr', 'pl', 'it']; // the languages that have their own voice and captions for the clips (clips/<id>.<lang>.mp3); all others hear English
  function clipButton(pic, g, row) {
    const b = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span');
    b.type = 'button'; b.className = 'clipbtn';
    i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    t.textContent = tr('Show me how') + (CLIP_LANGS.indexOf(LANG || 'en') < 0 ? ' ' + tr('(in English)') : ''); // the voice and the captions are English until a language has its own
    b.append(i, t);
    b.onclick = () => withPart('clip', () => !!window.TTClip, () => window.TTClip.open({ id: pic.clip, pic, title: stepShort(g), scheme: S.scheme, base: BASE, lang: CLIP_LANGS.indexOf(LANG || 'en') < 0 ? 'en' : LANG || 'en' }));
    row.appendChild(b);
  }
  function lessonPics(g, i, to) {
    for (const pic of (g.pics || []).filter((x) => x.at === i)) {
      if (pic.play) { lessonAnim(pic, to); continue; }
      const row = document.createElement('div');
      const big = (!pic.seq && pic.f.every((fr) => fr.turn || fr.top === 'net')) || pic.f.some((fr) => fr.n === 4 || fr.pz); // pictures of single turns and top views are drawn bigger, so the arrow and the colours are easy to see; so are 4x4 pictures, whose pieces are small
      row.className = 'lpics' + (pic.seq ? ' seq' : '') + (big ? ' big' : '');
      for (const fr of pic.f) {
        const fig = document.createElement('figure'), cv = document.createElement('canvas'), cap = document.createElement('figcaption');
        cv._fr = fr; cv._px = pic.px || (big ? PIC_BIG : PIC); // pic.px: a picture that needs more room (finger pictures)
        if (pic.px) { fig.style.width = (pic.px + 6) + 'px'; cap.style.maxWidth = (pic.px + 6) + 'px'; cap.style.fontSize = '13px'; }
        cv.style.width = cv.style.height = cv._px + 'px';
        cap.textContent = fr.cap;
        fig.append(cv, cap);
        row.appendChild(fig);
        if (observer) observer.observe(cv); else drawLessonPic(cv);
      }
      if (pic.clip) clipButton(pic, g, row);
      to.appendChild(row);
    }
  }
  // A button inside a course step can open another screen (the drill, the cross solver, the timer...). That screen shows a way back
  // to the same course, the same step and the same place in the list; the browser's Back button does the same.
  // RET (declared at the top): { set: the course, to: the screen it opened, top: where the list was, kase, back: Back returns to the course }
  function courseBackBar(box) {
    const r = RET, bar = document.createElement('button');
    bar.className = 'backbar coursebar';
    bar.type = 'button';
    const b = document.createElement('b'), sp = document.createElement('span');
    b.textContent = '‹ Back to the course';
    sp.textContent = tr(itemLabel(r.set)) + ' · ' + tr(r.step);
    sp.className = 'notr';
    bar.append(b, sp);
    bar.onclick = () => { if (r.back && history.state && history.state.tt === r.tt) history.back(); else { askList = false; selectSet(r.set, r.kase); } };
    box.appendChild(bar);
    // a screen without the list (the timer shows only the big time): the same button floats over the page instead
    setTimeout(() => {
      const old = $('coursefloat'); if (old) old.remove();
      if (!bar.isConnected || bar.offsetParent !== null || RET !== r) return;
      const f = bar.cloneNode(true);
      f.id = 'coursefloat';
      f.onclick = () => { f.remove(); bar.onclick(); };
      document.body.appendChild(f);
    }, 0);
  }
  function backToCourseDone() { // the course is open again: back to where the list was
    if (!RET || S.set !== RET.set) return;
    const r = RET; RET = null;
    if (flowOn()) window.scrollTo(0, r.top); else $('list').scrollTop = r.top;
  }
  // ---------- a course shows one step at a time: a row of all steps on top, the step's text, the 3D cube beside it ----------
  const curStep = new Map(); // course -> the step that is open
  const flowOn = () => document.body.classList.contains('flow');
  function stepNow(CS) {
    if (openedStep && openedStep.c === CS) curStep.set(CS, openedStep.g);
    let g = curStep.get(CS);
    if (!g || !CS.g.includes(g)) { g = CS.g.find((x) => !learned.has(stepKey(CS, x))) || CS.g[0]; curStep.set(CS, g); }
    return g;
  }
  const stepShort = (g) => { // "Step 1 · The white cross" -> "The white cross", in the page's language
    const full = String(g.n), last = full.split(' · ').pop(), tl = tr(last);
    if (tl !== last) return tl;
    const tf = String(tr(full)); return tf !== full ? tf.split(/\s*[·・]\s*/).pop() : last;
  };
  const shutPics = new Set(); // pictures are open at first; these are the ones the learner has closed (this visit)
  const PIC_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg>';
  function shareItem(name) {
    const link = itemLink(S.set);
    if (TOUCH && navigator.share) { navigator.share({ title: 'TwistMentor · ' + name, url: link }).catch(() => {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => window.prompt(tr('Copy this link'), link)); else window.prompt(tr('Copy this link'), link);
  }
  function courseHead(set, pick) { // the top of an open course: the small links, the course, the name of the step
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || pick).appendChild(e); return e; };
    const g = stepNow(set), name = tr(itemLabel(set)), links = el('div', 'headlinks'), fk = 'intro|' + (set.id || 'Beginner');
    const all = el('button', 'ul', 'All courses', links);
    all.type = 'button'; all.onclick = backToList;
    const more = el('button', 'ul', 'More about this course', links);
    more.type = 'button'; more.setAttribute('aria-expanded', openFold.has(fk) ? 'true' : 'false');
    more.onclick = () => { const x = $('courseextra'); if (!x) return; const now = x.hidden; x.hidden = !now; more.setAttribute('aria-expanded', now ? 'true' : 'false'); if (now) openFold.add(fk); else openFold.delete(fk); };
    const share = el('button', 'ul sharebtn', 'Copy link', links);
    share.type = 'button'; share.onclick = () => shareItem(name);
    const r = CPATH_OF[set.id || 'Beginner'];
    if (window.TTPrint) window.TTPrint.add(links, share, { kind: 'course', id: set.id || 'Beginner', text: r ? r.text : '' });
    el('p', 'coursename notr', name);
    el('h2', 'picktitle steptitle notr', stepShort(g));
  }
  function buildStep(box, CS) {
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; (to || box).appendChild(e); return e; };
    const g = stepNow(CS), at = CS.g.indexOf(g), sk = stepKey(CS, g), fam = famOf(CS), r = CPATH_OF[CS.id || 'Beginner'], name = tr(itemLabel(CS));
    const done = CS.g.filter((x) => learned.has(stepKey(CS, x))).length;
    // all steps in a row
    const rail = $('steprail'), ol = el('ol', '', '', rail), first = /^Before /.test(CS.g[0].n) ? 0 : 1;
    CS.g.forEach((x, i) => {
      const li = el('li', (x === g ? 'on' : '') + (learned.has(stepKey(CS, x)) ? ' done' : '') + (i <= at ? ' past' : ''), '', ol);
      const href = RT && RT.hasStepPage(CS, x) ? atPath(RT.stepPath(CS, x)) : '';
      const b = el(href ? 'a' : 'button', 'railstep', '', li);
      if (href) b.href = href; else b.type = 'button';
      el('i', 'notr', String(i + first), b);
      el('span', 'notr', stepShort(x), b);
      if (x === g) b.setAttribute('aria-current', 'step');
      b.onclick = (e) => { e.preventDefault(); if (x !== g) gotoStep(CS, x); };
    });
    setTimeout(() => { const on = rail.querySelector('li.on'); if (on && rail.scrollWidth > rail.clientWidth) rail.scrollLeft = on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2; }, 0);
    // more about this course (opens from the link on top)
    const extra = el('div', 'lesson courseextra'), fk = 'intro|' + (CS.id || 'Beginner');
    extra.id = 'courseextra'; extra.hidden = !openFold.has(fk);
    if (r) el('p', '', r.text, extra);
    for (const t of CS.intro) el('p', '', t, extra);
    if (CS.v) {
      el('h3', '', 'Watch first', extra);
      videoButtons(extra, CS.v);
      if (CS.vnote) el('small', '', CS.vnote, extra);
    }
    if (r) itemLinks(extra, 'Learn first:', r.first, fam);
    const row = el('div', 'steprow');
    el('small', '', done + ' of ' + CS.g.length + ' steps done', row);
    if (done === CS.g.length) { const cb = el('button', 'btn', 'Your certificate', row); cb.type = 'button'; cb.onclick = () => certificate(CS); }
    // the text of the step; its pictures are shown, and close on a tap
    const text = el('div', 'lesson steptext'), folds = [];
    if (g.vtop) videoButtons(text, g.vtop, null, g.vtop[0].label || 'Watch this step');
    (g.t || []).forEach((t, i) => {
      el('p', '', t, text);
      const n0 = text.childNodes.length;
      lessonPics(g, i, text);
      const nodes = [...text.childNodes].slice(n0);
      if (!nodes.length) return;
      const key = sk + '|' + i, anim = (g.pics || []).some((x) => x.at === i && x.play);
      const b = el('button', 'showpics', '', text), w = el('div', 'picwrap', '', text);
      b.type = 'button';
      b.innerHTML = PIC_ICON + '<span></span>';
      w.append(...nodes);
      const set = (open) => { w.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false'); b.lastChild.textContent = open ? (anim ? 'Hide moves' : 'Hide pictures') : anim ? 'Show moves' : 'Show pictures'; if (open) shutPics.delete(key); else shutPics.add(key); };
      set(!shutPics.has(key));
      b.onclick = () => { set(w.hidden); sync(); };
      folds.push({ set, w });
    });
    let sync = () => {};
    if (folds.length) {
      const allb = el('button', 'btn allpics', '', row);
      allb.type = 'button';
      sync = () => { allb.textContent = folds.every((f) => !f.w.hidden) ? 'Hide all pictures' : 'Show all pictures'; };
      allb.onclick = () => { const open = !folds.every((f) => !f.w.hidden); folds.forEach((f) => f.set(open)); sync(); };
      sync();
    }
    if (g.v) videoButtons(text, g.v, null, g.v[0].label || 'Watch this step');
    if (g.own) videoButtons(text, g.own, null, 'Our short video');
    // the examples of this step: a picture button for each one, above the 3D cube; a tap shows it on the cube
    if (g.c.length > 1) {
      const grid = el('div', 'grid stepcases', '', $('casetabs'));
      for (const k of g.c) {
        const card = el('button', 'card' + (k === S.kase ? ' on' : ''), '', grid), cv = document.createElement('canvas'), star = document.createElement('span'), isFav = favs.has(favKey(k));
        card.type = 'button';
        cv._kase = k;
        star.className = 'star' + (isFav ? ' on' : '');
        star.textContent = isFav ? '★' : '☆';
        star.title = isFav ? 'Remove from favourites' : 'Add to favourites';
        star.onclick = (e) => { e.preventDefault(); e.stopPropagation(); toggleFav(k); };
        card.append(cv, k.n, star);
        card.onclick = () => { selectCase(k, g.n, card); showDetail(); };
        if (observer) observer.observe(cv); else drawThumb(cv);
      }
    }
    if (g.tool) box.appendChild(courseTool(g.tool));
    const foot = el('div', 'lesson foot steplinks');
    for (const [target, label] of g.go || []) {
      const b = el('button', 'ul', label, foot);
      b.type = 'button';
      b.onclick = () => {
        if (target === 'TIMER' && famOf(CS) === 'Clock' && T.puzzle !== 'Clock' && S.set !== TIMER) { T.puzzle = 'Clock'; saveTimes(); } // the Clock course times the Clock
        if (target === 'DRILL' && DRILL_KINDS[famOf(CS)] && D.puz !== famOf(CS)) { D.puz = famOf(CS); D.text = ''; } // every course practises the letters of its own puzzle
        const [tid, sn] = target.split('#'); // 'Beginner#2': that course, at its step with this number (group index)
        const to = { DRILL, SOLVER, TIMER, FULL, TRAIN, Cross: SETS[0], Beginner: BEGIN }[tid] || [...COURSES, ...SETS].find((x) => x.id === tid);
        if (!to) return;
        const was = history.state && history.state.tt;
        RET = { set: CS, to, step: g.n, top: window.scrollY, kase: S.kase && ORIGIN.get(S.kase) && ORIGIN.get(S.kase).set === CS ? S.kase.n : undefined, tt: null, back: false };
        if (sn && COURSES.includes(to) && to.g[+sn]) gotoStep(to, to.g[+sn]); else selectSet(to);
        const now = history.state;
        if (RET && now && now.tt && now.tt !== was && now.pushed) { RET.tt = now.tt; RET.back = true; } // Back leads to the course
      };
    }
    // under both columns: did it work, what comes after, the buying guide
    const end = $('courseend'), ask = el('div', 'didit', '', end), on = learned.has(sk);
    el('h3', '', 'Did it work on your own cube?', ask);
    const ok = el('button', 'btn ok' + (on ? ' on' : ''), on ? tapWord('✔ Learned (tap to undo)') : 'Yes, it worked', ask);
    ok.type = 'button';
    ok.onclick = () => {
      const fresh = !learned.has(sk);
      if (fresh) { learned.add(sk); active(); } else learned.delete(sk);
      try { localStorage.setItem('tt-learn', JSON.stringify([...learned])); } catch (e) { /* ignore */ }
      const next = CS.g[at + 1];
      if (fresh && next) { gotoStep(CS, next); return; } // on to the next step
      showNav(S.set);
      buildList();
      if (fresh) toast('You finished this course!');
    };
    const after = el('div', 'setinfo courseend', '', end);
    if (r) itemLinks(after, 'After this course', r.next, fam);
    reportLink(after, name);
    const buy = el('div', 'buyband', '', end), words = el('div', '', '', buy);
    el('h3', '', 'Which cube should I buy?', words);
    el('p', '', 'Cubes, timers and more, for every level', words);
    const go = el('button', 'ybtn', 'Open the buying guide', words);
    go.type = 'button';
    go.onclick = () => {
      const cat = CS === BEGIN || !gearData() ? null : gearCatBy(famOf(CS) === 'Clock' ? (c) => c.puzzle === 'Clock' : (c) => c.puzzle === famOf(CS) && c.group !== 'Smart cubes');
      openGear(cat ? 'cat' : 'home', cat ? cat.id : undefined);
    };
    el('div', 'buyart', '', buy).innerHTML = glyph(fam);
  }
  function buildList() { buildCases(); addHint($('cases')); }
  function buildCases() {
    if (observer) observer.disconnect();
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { drawThumb(e.target); observer.unobserve(e.target); }
    }, { rootMargin: '300px' });
    const q = $('search').value.trim().toLowerCase();
    // the search box also finds moves: "R U R'" finds every case whose algorithm contains those turns in a row
    const qMoves = $('search').value.trim().replace(/[’`]/g, "'").replace(/\s+/g, ' ');
    const movesQ = qMoves && qMoves.split(' ').every((t) => /^(?:[RLUDFBrludf]w?|[MESxyz])(?:2'?|'2?)?$/.test(t)) ? ' ' + qMoves + ' ' : null;
    const flatAlg = (m) => ' ' + m.replace(/[()[\]]/g, ' ').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
    const found = (k, g) => !q || k.n.toLowerCase().includes(q) || tr(k.n).toLowerCase().includes(q) || g.n.toLowerCase().includes(q) || tr(g.n).toLowerCase().includes(q)
      || (!!movesQ && algsOf(k).some((a) => flatAlg(a.m).includes(movesQ)));
    const box = $('cases');
    box.textContent = '';
    { const f = $('coursefloat'); if (f) f.remove(); }
    $('steprail').textContent = ''; $('casetabs').textContent = ''; $('courseend').textContent = '';
    if (RET && RET.to !== S.set && RET.set !== S.set) RET = null; // left that screen some other way: no way back any more
    if (RET && RET.to === S.set) courseBackBar(box);
    document.body.classList.toggle('entering', S.set === FULL && !X.result);
    { // the name of the tool on top of its panel
      const hd = S.set === FULL ? (X.result ? null : FIND.set ? ['Find my case'] : ['My cube is mixed up', 'Show me your cube and I tell you the moves, one by one.']) : S.set === SOLVER ? ['Only the cross'] : S.set === DRILL ? ['Move practice'] : S.set === PLAY ? ['Free play'] : S.set === GUIDE ? ['Guides'] : null;
      if (hd && S.set === FULL) setTimeout(() => { // the camera first, and an example to see how it works
        const lead = box.querySelector('.toollead'); if (!lead || box.querySelector('.camrow')) return;
        const rowc = document.createElement('div'), cam = document.createElement('button'), ex = document.createElement('button');
        rowc.className = 'camrow'; cam.type = ex.type = 'button'; cam.className = 'btn go'; ex.className = 'btn';
        cam.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'; cam.appendChild(document.createElement('span')).textContent = 'Use my camera';
        ex.textContent = 'Show an example';
        cam.onclick = scanStart;
        ex.onclick = () => { const inp = box.querySelector('.solver input[type=text]'); if (!inp) return; inp.value = inp.placeholder.replace(/^[^A-Za-z(]*e\.g\.\s*/, '').replace(/^[^RLUDFBrludfb(]*/, ''); const use = inp.parentNode.querySelector('button'); if (use) use.click(); };
        rowc.append(cam, ex); lead.after(rowc);
      }, 0);
      if (hd) { const h = document.createElement('h2'); h.className = 'toolhead' + (S.set === SOLVER || S.set === PLAY ? ' dup' : ''); h.textContent = hd[0]; box.appendChild(h); if (hd[1]) { const p = document.createElement('p'); p.className = 'toollead'; p.textContent = hd[1]; box.appendChild(p); } }
    }
    if (S.set === SOLVER) {
      buildSolverPanel(box);
      const cc = document.createElement('button'); // the list of all cross cases opens from here
      cc.type = 'button'; cc.className = 'ul crosslink'; cc.textContent = 'Cross cases'; cc.onclick = () => selectSet(SETS[0]);
      box.appendChild(cc);
      return;
    }
    if (S.set === DRILL) { buildDrillPanel(box); return; }
    if (S.set === TIMER) { buildTimerPanel(box); return; }
    if (S.set === PLAY) { buildPlayPanel(box); return; }
    if (S.set === ANALYZE) { buildAnalysePanel(box); return; }
    if (S.set === TRAIN) { buildTrainPanel(box); return; }
    if (S.set === FULL) { buildFullPanel(box); return; }
    if (S.set === GUIDE) { buildGuidePanel(box); if (isPhone() && !guideOpen) { guideOpen = true; setTimeout(sheetUnderTabs); } return; }
    if (FIND.res && FIND.res.set === S.set && !q) findBox(box); // Find my case: the answer comes first
    if (SETS.includes(S.set) && !q) { // how much of this set is learned
      const all = [].concat(...S.set.g.map((g) => g.c)), n = (v) => all.filter((k) => stat[favKey(k)] === v).length;
      const wrap = document.createElement('div'), bar = document.createElement('div'), txt = document.createElement('small');
      wrap.className = 'lesson';
      bar.className = 'progress';
      bar.innerHTML = '<i style="width:' + (100 * n('learned') / all.length) + '%"></i><i class="l" style="width:' + (100 * n('learning') / all.length) + '%"></i>';
      txt.textContent = n('learned') + ' of ' + all.length + ' learned' + (n('learning') ? ' · ' + n('learning') + ' learning' : '');
      wrap.append(txt, bar);
      if (S.set !== SETS[0] && !S.set.fwd && S.set !== FAV) {
        const go = document.createElement('button');
        go.type = 'button'; go.className = 'ul trainthese'; go.textContent = 'Train these';
        const id = S.set.id;
        go.onclick = () => { Q.src = id; Q.group = ''; try { localStorage.setItem('tt-train', JSON.stringify({ mode: Q.mode, src: Q.src, group: Q.group, turn: Q.turn, flip: Q.flip, lock: Q.lock, neutral: Q.neutral })); } catch (e) { /* ignore */ } selectSet(TRAIN); };
        wrap.insertBefore(go, bar);
      }
      wrap.classList.add('setprog');
      box.appendChild(wrap);
    }
    if (COURSES.includes(S.set)) { buildStep(box, S.set); return; }
    const course = COURSES.includes(S.set), CS = S.set;
    if (course) {
      const wrap = document.createElement('div');
      wrap.className = 'lesson';
      const para = (t, to) => { const p = document.createElement('p'); p.textContent = t; to.appendChild(p); };
      if (CS.intro[0]) para(CS.intro[0], wrap); // the first lines only: the rest and the videos sit in a fold, so Step 1 is near the top
      const done = CS.g.filter((g) => learned.has(stepKey(CS, g))).length;
      const bar = document.createElement('div');
      bar.className = 'progress';
      bar.innerHTML = '<i style="width:' + Math.round(100 * done / CS.g.length) + '%"></i>';
      const count = document.createElement('small');
      count.textContent = done + ' of ' + CS.g.length + ' steps done';
      if (done === CS.g.length) { const cb2 = document.createElement('button'); cb2.className = 'btn'; cb2.textContent = 'Your certificate'; cb2.style.margin = '8px 0'; cb2.onclick = () => certificate(CS); setTimeout(() => count.after(cb2)); }
      wrap.append(bar, count);
      const extra = document.createElement('div');
      for (const t of CS.intro.slice(1)) para(t, extra);
      if (CS.v) {
        const h = document.createElement('h2');
        h.textContent = 'Watch first';
        extra.appendChild(h);
        videoButtons(extra, CS.v);
        if (CS.vnote) { const note = document.createElement('small'); note.textContent = CS.vnote; extra.appendChild(note); }
      }
      if (extra.childNodes.length) {
        const fk = 'intro|' + (CS.id || 'Beginner'), fold = document.createElement('button'), open = openFold.has(fk);
        fold.className = 'fold';
        fold.textContent = CS.v ? 'More about this course · Videos' : 'More about this course';
        fold.setAttribute('aria-expanded', open ? 'true' : 'false');
        extra.hidden = !open;
        fold.onclick = () => { const now = extra.hidden; extra.hidden = !now; fold.setAttribute('aria-expanded', now ? 'true' : 'false'); if (now) openFold.add(fk); else openFold.delete(fk); };
        wrap.append(fold, extra);
      }
      box.appendChild(wrap);
    }
    for (const g of S.set.g) {
      const cases = g.c.filter((k) => found(k, g));
      if (!cases.length && !(course && !g.c.length)) continue;
      const h = document.createElement('h2');
      const sk = course ? stepKey(CS, g) : '';
      h._g = g;
      h.textContent = (course && learned.has(sk) ? '✔ ' : '') + g.n;
      if (course && RT && RT.hasStepPage(CS, g)) { const a = document.createElement('a'); a.href = atPath(RT.stepPath(CS, g)); a.className = 'steplink'; a.textContent = h.textContent; h.textContent = ''; h.appendChild(a); } // the step's own page
      if (course && learned.has(sk)) h.className = 'done';
      const grid = document.createElement('div');
      grid.className = 'grid';
      const text = document.createElement('div');
      text.className = 'lesson';
      if (course && g.vtop) videoButtons(text, g.vtop, null, g.vtop[0].label || 'Watch this step'); // a second video part, before the first sentence
      (g.t || []).forEach((t, i) => { const p = document.createElement('p'); p.textContent = t; text.appendChild(p); lessonPics(g, i, text); });
      if (course && g.v) videoButtons(text, g.v, null, g.v[0].label || 'Watch this step');
      if (course && g.own) videoButtons(text, g.own, null, 'Our short video');
      for (const k of cases) {
        const href = RT && RT.hasCasePages(S.set) && !course ? atPath(RT.casePath(S.set, k)) : ''; // a case with a page of its own: a real link
        const card = document.createElement(href ? 'a' : 'div');
        if (href) card.href = href;
        card.className = 'card' + (k === S.kase ? ' on' : '');
        const cv = document.createElement('canvas');
        cv._kase = k;
        const star = document.createElement('span');
        const isFav = favs.has(favKey(k));
        star.className = 'star' + (isFav ? ' on' : '');
        star.textContent = isFav ? '★' : '☆';
        star.title = isFav ? 'Remove from favourites' : 'Add to favourites';
        star.onclick = (e) => { e.preventDefault(); e.stopPropagation(); toggleFav(k); };
        card.append(cv, k.n, star);
        if (href && k.a && k.a[0]) { const al = document.createElement('span'); al.className = 'srhide'; al.textContent = ': ' + k.a[0].m; card.insertBefore(al, star); } // the algorithm, as on the pre-made page (read aloud, not shown on the small card)
        if (stat[favKey(k)]) { const dot = document.createElement('span'); dot.className = 'dot ' + stat[favKey(k)]; dot.title = stat[favKey(k)] === 'learned' ? 'Learned' : 'Learning'; card.appendChild(dot); }
        card.onclick = (e) => { e.preventDefault(); selectCase(k, g.n, card); showDetail(); };
        if (S.set === FAV) makeDraggable(card, k);
        grid.appendChild(card);
        observer.observe(cv);
      }
      box.append(h, text, grid);
      if (course && g.tool) box.appendChild(courseTool(g.tool));
      if (!course) continue;
      const foot = document.createElement('div');
      foot.className = 'lesson foot';
      for (const [target, label] of g.go || []) {
        const b = document.createElement('button');
        b.className = 'btn';
        b.textContent = label;
        b.onclick = () => {
          if (target === 'TIMER' && famOf(CS) === 'Clock' && T.puzzle !== 'Clock' && S.set !== TIMER) { T.puzzle = 'Clock'; saveTimes(); } // the Clock course times the Clock
          if (target === 'DRILL' && DRILL_KINDS[famOf(CS)] && D.puz !== famOf(CS)) { D.puz = famOf(CS); D.text = ''; } // every course practises the letters of its own puzzle (the 2x2 course the 2x2, the 4x4 course the 4x4 with wide and inner turns)
          const [tid, sn] = target.split('#'); // 'Beginner#2': that course, at its step with this number (group index)
          const to = { DRILL, SOLVER, TIMER, FULL, TRAIN, Cross: SETS[0], Beginner: BEGIN }[tid] || [...COURSES, ...SETS].find((x) => x.id === tid);
          if (!to) return;
          const was = history.state && history.state.tt;
          RET = { set: CS, to, step: g.n, top: $('list').scrollTop, kase: S.kase && ORIGIN.get(S.kase) && ORIGIN.get(S.kase).set === CS ? S.kase.n : undefined, tt: null, back: false };
          selectSet(to);
          if (sn && to.g && to.g[+sn]) { const h = [...document.querySelectorAll('#cases h2')].find((el) => el._g === to.g[+sn]); if (h) h.scrollIntoView({ block: 'start' }); }
          const now = history.state;
          if (RET && now && now.tt && now.tt !== was && now.pushed) { RET.tt = now.tt; RET.back = true; } // Back leads to the course
        };
        foot.appendChild(b);
      }
      const ok = document.createElement('button');
      ok.className = 'btn ok' + (learned.has(sk) ? ' on' : '');
      ok.textContent = learned.has(sk) ? tapWord('✔ Learned (tap to undo)') : 'Mark this step as learned';
      ok.onclick = () => {
        const fresh = !learned.has(sk);
        if (fresh) { learned.add(sk); active(); } else learned.delete(sk);
        try { localStorage.setItem('tt-learn', JSON.stringify([...learned])); } catch (e) { /* ignore */ }
        const top = $('list').scrollTop;
        showNav(S.set); // the course list shows the new count
        buildList();
        $('list').scrollTop = top;
        if (!fresh) return;
        const next = CS.g[CS.g.indexOf(g) + 1], heads = [...document.querySelectorAll('#cases h2')]; // on to the next step
        if (!next) toast('You finished this course!');
        else { const h = heads.find((x) => x._g === next); if (h) h.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      };
      foot.appendChild(ok);
      box.appendChild(foot);
    }
    if (course && !q) { // the end of a course: where to go next, and the report link
      const end = document.createElement('div'), r = CPATH_OF[CS.id || 'Beginner'];
      end.className = 'setinfo courseend';
      if (r) itemLinks(end, 'Next:', r.next, famOf(CS));
      if (CS === BEGIN) gearLink(end, 'Ready for a faster cube? See the buying guide');
      else if (famOf(CS) === 'Clock') { const cc = gearCatBy((c) => c.puzzle === 'Clock'); if (cc) gearLink(end, 'Which Clock to buy?', cc.id); }
      else { const fc = gearCatBy((c) => c.puzzle === famOf(CS) && c.group !== 'Smart cubes'); if (fc) gearLink(end, 'Which ' + famOf(CS) + ' to buy?', fc.id); }
      reportLink(end, tr(itemLabel(CS)));
      box.appendChild(end);
    }
    if (q && !box.querySelector('.card')) { // the search left no case
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Nothing found. Try another word.';
      box.appendChild(empty);
    }
    if (S.set === FAV && !FAV.g.length) {
      const empty = document.createElement('div'), go = document.createElement('button');
      empty.className = 'empty';
      empty.textContent = tapWord('No favourites yet. Tap the ☆ on any case to save it here.');
      go.className = 'btn';
      go.textContent = 'Browse algorithms';
      go.onclick = () => selectSet(algSet);
      empty.appendChild(go);
      box.appendChild(empty);
    }
  }
  function selectSet(set, caseName) {
    if (set !== TIMER && !leaveTimerOk()) return;
    if (!FIND.going) FIND.set = null; // Find my case: the colour entry is open for a set only when the Find button opened it
    FIND.going = false;
    if (FIND.res && FIND.res.set !== set) FIND.res = null;
    if (set !== GUIDE) { if (S.set === GUIDE && !S.page && guideOpen) collapseSheet(); guideOpen = false; } // the tall Guides panel does not follow to the next tab
    if (COURSES.includes(set) && caseName) { const g = set.g.filter((x) => x.c.some((k) => k.n === caseName)).pop(); if (g) { curStep.set(set, g); if (openedStep && (openedStep.c !== set || openedStep.g !== g)) openedStep = null; } } // a course opens at the step of that example
    S.set = set;
    S.page = null;
    { const h = $('page').querySelector(':scope > .home'); if (h) h.remove(); } // left the home: its heading and links do not stay behind
    syncHead();
    document.body.classList.remove('page', 'detail', 'static');
    document.documentElement.classList.add('tt-app');
    document.body.classList.toggle('lists', isList(set));
    $('what').style.display = 'none';
    document.querySelectorAll('.toast.hint').forEach((t) => t.remove());
    choosing = askNext && famOf(set) === '3x3' && ALGSETS.includes(set) && !raw('tt-method'); // first visit: ask for the method
    askNext = false;
    listView = !!pageOf(set) && (askList || choosing); // the picker alone, or the course / set opened
    askList = false;
    if (pageOf(set)) wasList[pageOf(set)] = listView;
    const panelTool = [FULL, SOLVER, DRILL, PLAY, GUIDE, ANALYZE].includes(set);
    document.body.classList.toggle('flow', (isList(set) && !listView) || set === TRAIN || panelTool);
    document.body.classList.toggle('panelflow', panelTool);
    document.body.classList.toggle('drillflow', set === DRILL);
    document.body.classList.toggle('playflow', set === PLAY);
    document.body.classList.toggle('entering', set === FULL && !X.result);
    document.body.classList.toggle('setflow', isList(set) && !COURSES.includes(set) && !listView);
    document.body.classList.toggle('toolflow', set === TRAIN);
    document.body.classList.remove('nocube');
    if (!listView && COURSES.includes(set)) keep('tt-learnpuz', famOf(set));
    if (!listView && ALGSETS.includes(set)) keep('tt-algpick', set.id);
    showLink();
    showNav(set);
    $('search').value = '';
    P.on = set === SOLVER;
    D.on = set === DRILL;
    clearTimeout(D.timer);
    $('title').classList.toggle('big', D.on);
    $('back').style.visibility = $('reset').style.visibility = D.on ? 'hidden' : '';
    T.on = set === TIMER;
    F.on = set === PLAY;
    A.on = set === ANALYZE;
    document.body.classList.toggle('analyse', A.on);
    if (!A.on) S.stopAt = 0;
    clearInterval(F.tick);
    document.body.classList.toggle('play', F.on);
    if (!F.on) { F.queue = []; F.cur = null; $('pad').textContent = ''; }
    Q.on = set === TRAIN;
    X.on = set === FULL;
    document.body.classList.toggle('full', X.on);
    document.body.classList.toggle('train', Q.on);
    document.body.classList.remove('asking');
    $('train').textContent = '';
    stopTimer();
    document.body.classList.toggle('timer', T.on);
    if (T.on && !window.Duel && window.TT) window.TT.need('duel').catch(() => { /* offline: no challenge button this time */ }); // the timer's "Challenge a friend"
    $('fav').style.visibility = P.on || D.on || T.on || X.on || F.on || A.on || set === GUIDE ? 'hidden' : '';
    $('search').style.display = P.on || D.on || T.on || Q.on || X.on || F.on || A.on || set === GUIDE || COURSES.includes(set) ? 'none' : '';
    if ($('findcase')) $('findcase').style.display = findOk(set) ? '' : 'none';
    $('vids').style.display = T.on || F.on || A.on ? 'none' : '';
    $('stat').style.display = P.on || D.on || T.on || X.on || F.on || A.on ? 'none' : '';
    $('scanbtn').style.display = 'none';
    $('list').classList.toggle('coursecol', COURSES.includes(set)); // a course gets a wider column on a wide screen (index.html)
    if (!isList(set)) $('list').scrollTop = 0; // a tool opens at the top of its panel, not where the last screen was left
    if (!X.on && fullRaised) { fullRaised = false; if (isPhone()) setSheet(sheetStops()[0]); } // the taller Whole-cube panel stays there
    if (X.on) { startFull(); return; }
    if (Q.on) { startTrain(); return; }
    if (P.on || D.on || T.on) $('tip').textContent = '';
    if (F.on) { startPlay(); return; }
    if (A.on) { startAnalyse(); return; }
    if (T.on) { collapseSheet(); startTimerTab(); return; } // back on the timer: the panel starts closed, so it does not cover the big time
    if (D.on) { startDrill(); return; }
    if (P.on) { refreshSolver(); return; }
    let pick = null;
    for (const g of set.g) for (const k of g.c) if (!pick || k.n === caseName) { if (!pick || k.n === caseName) pick = [k, g.n]; }
    if (COURSES.includes(set)) { // a course: an example of the open step; a step without examples shows no 3D cube
      const g = stepNow(set);
      if (!(pick && g.c.includes(pick[0]))) pick = g.c.length ? [g.c[0], g.n] : null;
      document.body.classList.toggle('nocube', !pick && !listView);
    }
    if (set === GUIDE) { // Guides shows its own cube (the one "Play any algorithm" turns), not the case that was open somewhere else
      buildList();
      if (!S.kase || ORIGIN.get(S.kase).set !== TYPED_SET) { TYPED.a[0].m = ''; TYPED.fwd = true; }
      selectCase(TYPED, 'Play any algorithm', null);
      $('fav').style.visibility = 'hidden'; $('stat').style.display = 'none';
      return;
    }
    if (!pick) { buildList(); if (S.kase) selectCase(S.kase, S.group, null); if (set !== FAV) $('list').scrollTop = 0; return; } // empty favourites: keep showing the current case
    S.kase = pick[0];
    buildList();
    selectCase(pick[0], pick[1], document.querySelector('.card.on, .casetab.on'));
    $('list').scrollTop = 0;
    if (flowOn() && !bootQuiet) window.scrollTo(0, 0);
    backToCourseDone();
  }

  // ---------- the flag at the top (the language button) and the footer ----------
  const bars = (c) => c.map((f, i) => '<path fill="' + f + '" d="M0 ' + (i * 40) / c.length + 'h60v' + 40 / c.length + 'H0z"/>').join('');
  const star = (x, y, r, f) => '<path fill="' + f + '" d="M' + [0, 1, 2, 3, 4].map((i) => (x + r * Math.sin((i * 4 * Math.PI) / 5)).toFixed(1) + ' ' + (y - r * Math.cos((i * 4 * Math.PI) / 5)).toFixed(1)).join('L') + 'z"/>';
  const FLAGS = {
    en: bars(['#B22234', '#fff', '#B22234', '#fff', '#B22234', '#fff', '#B22234']) + '<path fill="#3C3B6E" d="M0 0h28v22.9H0z"/>' + [4, 11, 18].map((y) => [4, 11, 18, 25].map((x) => star(x - 1, y, 2, '#fff')).join('')).join(''),
    de: bars(['#000', '#D00000', '#FFCE00']),
    es: '<path fill="#AA151B" d="M0 0h60v40H0z"/><path fill="#F1BF00" d="M0 10h60v20H0z"/>',
    pt: '<path fill="#009C3B" d="M0 0h60v40H0z"/><path fill="#FFDF00" d="M30 4 55 20 30 36 5 20z"/><circle cx="30" cy="20" r="8.5" fill="#002776"/>',
    vi: '<path fill="#DA251D" d="M0 0h60v40H0z"/>' + star(30, 21, 11, '#FF0'),
    hi: bars(['#FF9933', '#fff', '#138808']) + '<circle cx="30" cy="20" r="5" fill="none" stroke="#000080" stroke-width="1.6"/><circle cx="30" cy="20" r="1.4" fill="#000080"/>',
    zh: '<path fill="#DE2910" d="M0 0h60v40H0z"/>' + star(11, 11, 7, '#FFDE00') + [[21, 4], [25, 9], [25, 16], [21, 21]].map((p) => star(p[0], p[1], 2.4, '#FFDE00')).join(''),
    ja: '<path fill="#fff" d="M0 0h60v40H0z"/><circle cx="30" cy="20" r="12" fill="#BC002D"/>',
    fr: '<path fill="#fff" d="M0 0h60v40H0z"/><path fill="#0055A4" d="M0 0h20v40H0z"/><path fill="#EF4135" d="M40 0h20v40H40z"/>',
    pl: bars(['#fff', '#DC143C']),
    it: '<path fill="#fff" d="M0 0h60v40H0z"/><path fill="#009246" d="M0 0h20v40H0z"/><path fill="#CE2B37" d="M40 0h20v40H40z"/>',
  };
  const flag = (code) => '<svg class="flag" viewBox="0 0 60 40" aria-hidden="true">' + (FLAGS[code] || '') + '</svg>';
  function wireLang() {
    const btn = $('langbtn');
    if (!window.i18n || !btn) return;
    const L = window.i18n.LANGS, now = window.i18n.lang;
    btn.innerHTML = flag(now) + '<span>' + L[now] + '</span>';
    btn.setAttribute('aria-label', 'Language: ' + L[now]);
    const menu = document.createElement('div');
    menu.id = 'langmenu'; menu.className = 'notr'; menu.hidden = true;
    for (const code in L) {
      const b = document.createElement('button');
      b.type = 'button'; b.lang = code; b.innerHTML = flag(code) + '<span>' + L[code] + '</span>';
      if (code === now) b.setAttribute('aria-current', 'true');
      b.onclick = () => (code === now ? shut() : window.i18n.set(code));
      menu.appendChild(b);
    }
    document.querySelector('header').appendChild(menu);
    const shut = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.onclick = () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); };
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) shut(); });
    document.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !menu.hidden) { shut(); btn.focus(); } }, true);
  }
  // the footer is part of the pre-made page: its addresses are made whole, so they stay right when the app changes the address
  for (const a of document.querySelectorAll('#foot a')) {
    a.setAttribute('href', a.href);
    const code = a.getAttribute('data-lang');
    if (code && window.i18n) a.onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); window.i18n.set(code); };
  }
  wireLang();

  // ---------- wiring ----------
  // The five places. Each one (except Home and Me) has a row of tabs under the header.
  const ALGSETS = window.TT_SITE.ALGSETS;
  let algSet = ALGSETS.find((a) => a.id === raw('tt-algpick')) || ALGSETS[0];
  let courseSet = courseStart(LEARN_FAMS.includes(raw('tt-learnpuz')) ? raw('tt-learnpuz') : '3x3') || BEGIN; // the course the Learn tab opens: on the puzzle chosen last time
  const ICON = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    learn: '<path d="M4 5.5c3-1.3 5.5-1 8 1 2.5-2 5-2.3 8-1v13c-3-1.3-5.5-1-8 1-2.5-2-5-2.3-8-1zM12 6.5v13"/>',
    solve: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
    practice: '<path d="M12 7a7 7 0 100 14 7 7 0 000-14zM12 10.5V14l2.5 1.5M9.5 3h5M12 3v4"/>',
    me: '<path d="M12 4a4 4 0 100 8 4 4 0 000-8zM4.5 20.5c.8-4 3.7-5.5 7.5-5.5s6.7 1.5 7.5 5.5"/>',
  };
  const SECTIONS = [
    { id: 'home', label: 'Home' },
    { id: 'learn', label: 'Learn', tabs: ['COURSE', DRILL, GUIDE] },
    { id: 'solve', label: 'Solve', tabs: [FULL, SOLVER, 'FINDCASE'] }, // the cross cases open from Only the cross
    { id: 'practice', label: 'Practice', tabs: [TIMER, 'ALGS', TRAIN, PLAY] }, // the favourites open from the page of all sets
    { id: 'me', label: 'Me' },
  ];
  const itemLabel = (set) => (set === SETS[0] ? 'Cross cases' : set === SOLVER ? 'Cross solver' : set === FULL ? 'Whole cube' : set === BEGIN ? '3x3 beginner course' : set.n);
  const tabSet = (t) => (t === 'ALGS' ? algSet : t === 'COURSE' ? courseSet : t);
  const tabLabel = (t) => (t === 'ALGS' ? 'Algorithms' : t === 'COURSE' ? 'Courses' : t === FULL ? 'Solve my cube' : t === SOLVER ? 'Only the cross' : t === 'FINDCASE' ? 'Find my case' : itemLabel(t));
  // pre-made pages that belong to one of the four places (they show its second row too)
  const STATIC_TAB = [[/^find-my-case\/$/, 'solve', 'FINDCASE'], [/^algs\//, 'practice', 'ALGS'], [/^notation\/$/, 'learn', DRILL], [/^[^/]+\/$/, 'learn', 'COURSE']];
  const staticTab = () => (S.page === 'static' && STATIC_TAB.find((x) => x[0].test(staticPath) && (x[2] !== 'COURSE' || LEARN_FAMS.some((f) => window.TT_ROUTES.puzzleSlug(f) + '/' === staticPath)))) || null;
  const sectionOf = (set) => SECTIONS.find((s) => s.tabs && s.tabs.some((t) => (t === 'ALGS' ? ALGSETS.includes(set) || set === FAV : t === 'COURSE' ? COURSES.includes(set) : t === set || (t === TIMER && set === ANALYZE) || (t === SOLVER && set === SETS[0]))));
  for (const s of SECTIONS) {
    s.button = document.createElement('button');
    s.button.className = 'tab';
    s.button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[s.id] + '</svg>';
    const label = document.createElement('span');
    label.textContent = s.label;
    s.button.appendChild(label);
    s.button.onclick = () => {
      if (!s.tabs) { showPage(s.id); return; }
      askNext = true;
      const to = tabSet(s.last || (s.id === 'practice' ? 'ALGS' : s.tabs[0])), pg = pageOf(to);
      againFull(to);
      if (pg) askList = (!S.page && pageOf(S.set) === pg) || wasList[pg]; // a second tap goes back to the list; coming back shows it as it was left
      selectSet(to);
    };
    if (s.id !== 'home') $('sets').appendChild(s.button); // the logo is the way home
  }
  $('logo').onclick = (e) => { e.preventDefault(); showPage('home'); };
  $('find').onclick = openSearch;
  $('what').onclick = () => { if (S.kase) showWord(WORD_OF[ORIGIN.get(S.kase).set.id]); };
  $('tolist').onclick = () => {
    const now = history.state; // the case was opened from the list: going back to it is the same as the Back button
    if (now && now.pushed && now.d && !S.page) { history.back(); return; }
    setPlaying(false);
    document.body.classList.remove('detail');
    const on = document.querySelector('.card.on');
    if (on) on.scrollIntoView({ block: 'center' });
  };
  $('nextcase').onclick = () => {
    const cards = [...document.querySelectorAll('#cases .card')], i = cards.findIndex((c) => c.classList.contains('on'));
    if (cards.length) (cards[i + 1] || cards[0]).click();
  };
  $('grip').addEventListener('keydown', (e) => { // the panel also opens without dragging
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    e.preventDefault();
    const stops = sheetStops();
    setSheet($('list').getBoundingClientRect().height <= stops[0] + 20 ? stops[2] : stops[0]);
  });
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { applyTheme(); dirty = true; });
  applyTheme();
  $('search').oninput = buildList;
  $('vids').onclick = openVideos;
  $('stat').onclick = cycleStat;
  $('streak').onclick = () => showPage('me');
  paintStreak();
  checkBadges(true);
  $('fav').onclick = () => { if (S.kase && !P.on) toggleFav(S.kase); };
  $('play').onclick = () => (D.on ? drillToggle() : setPlaying(!S.playing));
  $('next').onclick = () => { if (D.on) return nextRound(); setPlaying(false); startMove(1); };
  $('back').onclick = () => { setPlaying(false); startMove(-1); };
  $('reset').onclick = () => { setPlaying(false); jumpTo(0); };
  $('speed').oninput = (e) => { S.speed = parseFloat(e.target.value); };
  $('full').onchange = (e) => { S.full = e.target.checked; dirty = true; buildList(); };
  if (window.i18n) {
    for (const [code, name] of Object.entries(window.i18n.LANGS)) $('lang').add(new Option(name, code, false, code === window.i18n.lang));
    $('lang').onchange = (e) => window.i18n.set(e.target.value);
  } else $('langrow').style.display = 'none';
  $('viewhelp').onclick = (e) => { e.preventDefault(); e.stopPropagation(); toast('All colours: colour every sticker. When it is off, stickers that do not matter for this case are grey. White on top: show the cube with the white side on top instead of yellow.', 9000); };
  $('white').onchange = (e) => { S.scheme = e.target.checked ? 'white' : 'yellow'; dirty = true; buildList(); };

  const PRESS = '.card, .card .star, .alg, .mv, #logo, #scrprev'; // things that only had a click: they get focus and a role
  const makePressable = (n) => {
    if (n.nodeType !== 1) return;
    const all = n.matches(PRESS) ? [n] : [];
    all.push(...n.querySelectorAll(PRESS));
    for (const x of all) if (!x.hasAttribute('tabindex')) { x.tabIndex = 0; x.setAttribute('role', 'button'); }
  };
  makePressable(document.body);
  new MutationObserver((list) => { for (const m of list) m.addedNodes.forEach(makePressable); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('keydown', (e) => { // Enter or Space on such an element works like a click
    if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'NumpadEnter') return;
    const x = e.target;
    if (!x || x.nodeType !== 1 || x.getAttribute('role') !== 'button' || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(x.tagName) || x.id === 'grip') return;
    if (T.on && T.state !== 'idle') return; // a running clock takes every key
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat) x.click();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if (e.target.id === 'search' || e.target.id === 'q') { if (e.code === 'Escape') closeVideo(); return; }
    if ($('video') && !$('video').classList.contains('mini')) { if (e.code === 'Escape') closeVideo(true); return; }
    if (e.key === '/' && !(F.on && F.puz === 'Square-1' && !S.page)) { e.preventDefault(); openSearch(); return; } // in Square-1 free play / is the slash turn
    if (e.key === '?' && !TOUCH && !(T.on && T.state !== 'idle')) { e.preventDefault(); openMe('help', 'keys'); return; }
    if (S.page) return;
    if (T.on) {
      if (e.target.tagName === 'SELECT') return;
      if (T.state === 'idle' && e.code === 'Space' && /^(BUTTON|INPUT)$/.test(e.target.tagName) && e.target.closest('#ttimes')) return; // the list of times: Space ticks a box or presses a button
      if (e.code === 'Escape' && T.state !== 'idle') { stopTimer(); paintTimer(); return; } // cancel without saving
      if (T.state === 'run') { e.preventDefault(); if (!e.repeat) timerPress(); return; }   // any key stops the clock
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) timerPress(); }
      return;
    }
    if (Q.on) {
      const digit = /^(Digit|Numpad)([1-4])$/.exec(e.code), n = digit ? +digit[2] : 0;
      if (!Q.shown) {
        if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (Q.mode === 'recall') trainReveal(); }
        else if (Q.mode === 'quiz' && n && Q.kase && Q.options[n - 1]) quizAnswer(Q.options[n - 1].k);
        return;
      }
      if (Q.mode === 'recall' && n && n < 4) { trainRate(n - 1); return; }
      if (Q.mode === 'quiz' && e.code === 'Enter') { trainNext(); return; }
    }
    if (D.on) {
      if (e.code === 'Space') { e.preventDefault(); drillToggle(); } else if (e.code === 'ArrowRight') nextRound();
      return;
    }
    if (F.on) { // free play: a letter turns that side, Shift turns it the other way
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'SELECT') return;
      if (e.code === 'Backspace') { e.preventDefault(); playUndo(); return; }
      const m = /^Key([A-Z])$/.exec(e.code), L = m && m[1], keysOf = { '3x3': 'RLUDFBMES', '2x2': 'RLUDFB', '4x4': 'RLUDFB', '5x5': 'RLUDFB', '6x6': 'RLUDFB', Pyraminx: 'ULRB', Skewb: 'RULB', Megaminx: 'UFRLD' };
      // 2 or 3 before a letter: an inner layer of a big cube (2R, 3R), or a tip of the Pyraminx (2 then U = u)
      const deep = { '4x4': 2, '5x5': 3, '6x6': 3, Pyraminx: 2 }[F.puz] || 1, dg = /^(?:Digit|Numpad)([1-3])$/.exec(e.code);
      if (dg && deep > 1) { e.preventDefault(); F.layer = Math.min(deep, +dg[1]); return; }
      if (F.puz === 'Megaminx' && L && MEGA_KEYS[L]) { e.preventDefault(); playText(MEGA_KEYS[L] + (e.shiftKey ? "'" : '')); return; }
      if (L && (F.layer || 1) > 1 && keysOf[F.puz] && keysOf[F.puz].includes(L)) {
        e.preventDefault();
        playText((F.puz === 'Pyraminx' ? L.toLowerCase() : F.layer + L) + (e.shiftKey ? "'" : ''));
        F.layer = 1;
        return;
      }
      if (F.puz === 'Square-1') { // U and D turn the top and bottom one step, Shift the other way; the slash key is the slash
        const t = e.key === '/' || e.code === 'Slash' || e.code === 'NumpadDivide' ? '/' : L === 'U' ? (e.shiftKey ? '(-1,0)' : '(1,0)') : L === 'D' ? (e.shiftKey ? '(0,-1)' : '(0,1)') : '';
        if (t) { e.preventDefault(); playText(t); }
        return;
      }
      if (L && keysOf[F.puz].includes(L)) { e.preventDefault(); playText(L + (e.shiftKey ? "'" : '')); }
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!S.playing); }
    else if (e.code === 'ArrowRight') { setPlaying(false); startMove(1); }
    else if (e.code === 'ArrowLeft') { setPlaying(false); startMove(-1); }
    else if (e.code === 'KeyF' && S.kase && !P.on) toggleFav(S.kase);
    else if (e.code === 'Home') { setPlaying(false); jumpTo(0); }
  });

  document.addEventListener('keyup', (e) => { if (T.on && !S.page && e.code === 'Space') timerRelease(); });
  $('clock').addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input')) return;
    e.preventDefault();
    $('clock').setPointerCapture(e.pointerId);
    timerPress();
  });
  $('clock').addEventListener('pointerup', (e) => { if (!e.target.closest('button, input')) timerRelease(); });
  $('clock').addEventListener('pointercancel', () => { if (T.state === 'hold' || T.state === 'ready') { T.state = 'hold'; timerRelease(); } T.armInsp = false; });
  $('clock').addEventListener('contextmenu', (e) => e.preventDefault());
  $('scrnew').onclick = newScramble;
  $('scrprev').onclick = () => { T.flip = !T.flip; showScramble(); };

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw: S.yaw, pitch: S.pitch };
    if (F.on) { const r = canvas.getBoundingClientRect(); drag.hit = hitAt(F.hits, e.clientX - r.left, e.clientY - r.top); } // free play: a drag that starts on a sticker turns a layer
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (drag.hit) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.used && Math.hypot(dx, dy) > (TOUCH ? 14 : 10)) {
        const mv = playDrag(drag.hit, dx, dy);
        if (mv) { drag.used = true; playTurn(mv); } else drag.hit = null; // no turn goes that way: the drag turns the view instead
      }
      if (drag.hit) return;
    }
    if (Q.on && Q.lock && !Q.shown && Q.kase) return; // trainer with a locked view: recognise the case from the sides you see
    S.yaw = drag.yaw + (e.clientX - drag.x) * 0.01;
    S.pitch = Math.max(-1.5, Math.min(1.5, drag.pitch + (e.clientY - drag.y) * 0.01));
    dirty = true;
  });
  const endDrag = () => { drag = null; };
  canvas.addEventListener('pointerup', (e) => {
    const d = drag;
    drag = null;
    if (!d || !hits || F.on || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return; // a drag, not a click
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const inside = (pts) => {
      let sign = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const s = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
        if (s && sign && s !== sign) return false;
        if (s) sign = s;
      }
      return true;
    };
    for (let i = hits.length - 1; i >= 0; i--) if (inside(hits[i].pts)) { if (X.on) paintAt(hits[i]); else placeEdge(hits[i]); break; }
  });
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('dblclick', () => { S.yaw = DEFAULT_VIEW.yaw; S.pitch = DEFAULT_VIEW.pitch; dirty = true; });

  let last = null;
  try { last = JSON.parse(localStorage.getItem('tt-last')); } catch (e) { /* ignore */ }
  const startSet = (last && [BEGIN, ...MORE, ...SETS].find((s) => s.id === last[0])) || (raw('tt-learnpuz') ? courseSet : BEGIN); // first visit: the beginner course; later: the course opened last time
  askList = !!pageOf(startSet) && wasList[pageOf(startSet)]; // the start is not a choice: keep how each page was left
  bootQuiet = true; selectSet(startSet, last && last[1]); bootQuiet = false;
  const openDuel = () => { // duel.js comes when first needed; true = handled (or being handled)
    if (window.Duel) return openDuelNow();
    const h = location.hash;
    if (!/[?&]r=/.test(h)) selectSet(TIMER); // a challenge opens on the timer: show it now, not after duel.js has come (a result is a window over any screen)
    withPart('duel', () => !!window.Duel, () => { if (!openDuelNow(h)) showPage('home'); }); // the start may have changed the address meanwhile: the link as it came
    return true;
  };
  const openDuelNow = (hash = location.hash) => { // a challenge link, or the result of one (duel.js reads both, and the old #duel=<seed>-<ms> links)
    const d = window.Duel.read(hash);
    if (!d) return false;
    history.replaceState(history.state, '', location.pathname);
    if (d.bad) { toast('This challenge link cannot be read. Ask your friend to send it again.'); return false; }
    if (d.old) { rnd = seeded(d.seed); d.s = cubeScramble(3, 20); rnd = Math.random; }
    if (d.kind === 'result') openResult(d);
    else if (!d.t) startOwnDuel('3x3', d.s); // an old link without a time: solve it, then send your time
    else openChallenge(d);
    return true;
  };
  const openAbout = () => { // #privacy or #notice (links from the news pages and the print sheet): Me > Help, that part open
    const m = /^#(privacy|notice)$/.exec(location.hash);
    if (!m) return false;
    try { history.replaceState(history.state, '', location.pathname); } catch (e) { /* ignore */ }
    openMe('help', m[1] === 'notice' && SITE_NOTICE.length ? 'notice' : 'privacy');
    return true;
  };
  // the address says which screen to open (routes.js); an old # link is turned into its new address first (no new history entry)
  const OLD_HASH = /^#(set|course)=|^#gear\b|^#(privacy|notice)$/;
  function openRoute() {
    if (!RT) return false;
    if (gearData()) RT.gearPaths(gearData());
    let old = OLD_HASH.test(location.hash) ? RT.fromHash(location.hash, gearData()) : null;
    if (old !== null) {
      const r = RT.resolve(window.TT_ROUTES.withLang(LANG, old.replace(/#.*$/, '')));
      if (r && r.kind === 'page') { location.replace(atPath(old)); return true; } // privacy, site notice: a pre-made page of their own
      try { history.replaceState(history.state, '', atPath(old)); } catch (e) { /* ignore */ }
    } else if (OLD_HASH.test(location.hash)) return false; // an unknown id, or a product before the guide has loaded: the old handlers below
    if (/^#(duel|solve|alg)[=?]/.test(location.hash)) return false; // personal links: on any address, handled below
    const mv = window.TT_ROUTES.moved ? window.TT_ROUTES.moved(relNow()) : null; // an old step address: its new address, in the same language
    if (mv !== null && !RT.resolve(relNow())) { try { history.replaceState(history.state, '', BASE + mv + location.hash); } catch (e) { /* ignore */ } }
    const r = RT.resolve(relNow());
    if (!r) { showStatic(window.TT_ROUTES.split(relNow()).path, true); return true; } // not found: the 404 page's text stays
    return openR(r);
  }
  function openR(r) { // open the screen of an address; false when the app has no screen for it
    const hash = location.hash;
    askList = false; askNext = false;
    if (r.kind === 'home') { showPage('home'); return true; }
    if (r.kind === 'course') {
      selectSet(r.course);
      const m = /^#(step-[a-z0-9-]+)$/.exec(hash), g = m && r.course.g.find((x) => RT.stepAnchor(r.course, x) === m[1]);
      if (g) gotoStep(r.course, g);
      return true;
    }
    if (r.kind === 'step') { openedStep = { c: r.course, g: r.step }; gotoStep(r.course, r.step); return true; }
    if (r.kind === 'set') { selectSet(r.set); return true; }
    if (r.kind === 'case') { openedCase = r.kase; selectSet(r.set, r.kase.n); showDetail(); return true; }
    if (r.kind === 'tool') { selectSet(TOOL_OF()[r.tool]); return true; }
    if (r.kind === 'page' && r.page === 'me') { showPage('me'); return true; }
    if (r.kind === 'page' && r.page === 'algs') { askList = true; selectSet(algSet); return true; } // all sets: the app's own page
    if (r.kind === 'gear') {
      const want = relNow(); // the loading screen below changes the address: remember which page was asked for
      const go = () => {
        const r2 = r.pending ? RT.resolve(want) : r;
        if (!r2 || r2.pending) { openGear('home'); toast('This link to the buying guide does not work (any more). Here is the whole guide.'); return; }
        const pm = /^#([a-z0-9-]+)$/.exec(hash), prod = pm && r2.view === 'cat' && gearList(gearData().products).find((p) => gslug(p.id) === pm[1]);
        if (prod) openGear('product', prod.id); else openGear(r2.view, r2.id);
      };
      if (gearData()) { go(); return true; }
      openGear('home'); // shows that it is loading
      loadGear().then(() => { if (S.page === 'gear') { navBack = true; go(); setTimeout(() => { navBack = false; }, 0); } }, () => { /* buildGear says so */ });
      return true;
    }
    if (r.kind === 'hub' && COURSES.some((c) => famOf(c) === r.puzzle) && courseStart(r.puzzle)) { askList = true; selectSet(courseStart(r.puzzle)); return true; }
    showStatic(r.path); // a puzzle's overview, the list of all sets, About, privacy ...: the pre-made page
    return true;
  }
  // a tap on a link to a screen of the app opens it in the app (no reload); links to pre-made pages and other languages load normally
  document.addEventListener('click', (e) => {
    if (!RT || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    let u; try { u = new URL(a.href, location.href); } catch (err) { return; }
    const plain = u.href.replace(/#.*$/, '');
    if (plain.indexOf(BASE) !== 0 || u.search) return;
    if (u.hash && plain === location.href.replace(/#.*$/, '')) return; // a section of this page
    const r = RT.resolve(plain.slice(BASE.length));
    if (!r || r.lang !== LANG || u.hash || ['page', 'hub'].includes(r.kind) && r.page !== 'me') return;
    if (r.kind === 'print' || r.kind === 'printhub') return; // the printable sheets are pre-made pages: load them normally
    e.preventDefault();
    closeVideo();
    openR(r);
  });
  // "About the cube": a video on a pre-made page loads only when it is tapped (nothing goes to YouTube before)
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button.ytfact[data-yt]');
    if (!b || !/^[A-Za-z0-9_-]{6,20}$/.test(b.dataset.yt)) return;
    const f = document.createElement('iframe');
    f.className = 'ytframe'; f.title = b.textContent.replace(/^\W+/, ''); f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.yt + '?autoplay=1&rel=0&playsinline=1';
    b.replaceWith(f);
  });
  window.TT_NAV = { // used by i18n.js: the language switch opens the same screen in the other language
    langUrl: (code) => (RT ? BASE + window.TT_ROUTES.withLang(code, routeNow()) : null),
  };
  takeMoveLink(); // a "Move my progress" link opens its window over the start screen
  if (openRoute()) { /* done */ } else if (openAbout()) { /* done */ } else if (/^#duel[=?]/.test(location.hash)) { if (!openDuel()) showPage('home'); } else if (/^#solve=/.test(location.hash)) openSolve(); else if (/^#alg=/.test(location.hash)) openAlg(); else if (/^#gear\b/.test(location.hash)) openGearLink(); else if (!openLink() && !badLink()) showPage('home');
  booted = true; showLink();
  if (window.__ttNoSave) setTimeout(() => toast('This browser does not let websites save anything. TwistMentor works, but your progress is lost when you close it.', 9000), 800);
  let navSkip = null; // Back/Forward between two addresses also fires hashchange: the popstate below has already shown that screen
  const NAV_SETS = [...COURSES, ...SETS, FAV, SOLVER, TIMER, DRILL, PLAY, ANALYZE, TRAIN, GUIDE, FULL];
  window.addEventListener('popstate', (e) => {
    const st = e.state;
    if (!st || !st.tt) return;
    navSkip = location.hash; setTimeout(() => { navSkip = null; }, 300);
    navBack = true; setTimeout(() => { navBack = false; showLink(); }, 0); // afterwards: a screen that could not be left (a running timer) gets its entry back
    closeVideo(); // a window that is open (search, video, a word) closes first
    if (st.page === 'gear') { if (!openGearLink()) openGear('home'); }
    else if (st.page === 'static') showStatic(st.path || '');
    else if (st.page) showPage(st.page);
    else {
      const set = NAV_SETS.find((x) => navId(x) === st.set);
      if (set && !S.page && S.set === set && listView === !!st.list) { // the same screen: only the case on a phone opens or closes
        if (st.d) showDetail(); else { setPlaying(false); document.body.classList.remove('detail'); }
      } else if (set) {
        askNext = false; askList = !!st.list;
        selectSet(set, st.kase || undefined);
        if (st.d) showDetail();
      }
    }
  });
  window.addEventListener('hashchange', () => {
    if (takeMoveLink()) return;
    if (navSkip !== null && location.hash === navSkip) { navSkip = null; return; }
    if (RT && OLD_HASH.test(location.hash) && openRoute()) return;
    if (RT && /^#step-[a-z0-9-]+$/.test(location.hash) && COURSES.includes(S.set)) { const g = S.set.g.find((x) => RT.stepAnchor(S.set, x) === location.hash.slice(1)); if (g) { gotoStep(S.set, g); return; } }
    if (openAbout()) return;
    if (/^#duel[=?]/.test(location.hash)) openDuel();
    else if (/^#solve=/.test(location.hash)) openSolve();
    else if (/^#alg=/.test(location.hash)) openAlg();
    else if (/^#gear\b/.test(location.hash)) openGearLink();
    else if (!openLink() && !badLink()) showLink();
  });

  useFreeze(); if (bonus.lv === undefined) { bonus.lv = levelOf(xpNow()); store('tt-xp', bonus); } paintStreak();
  $('scanbtn').onclick = scanStart;
  { // Find my case: a button next to the search field of a 3x3 set
    const row = document.createElement('div'), b = document.createElement('button');
    row.id = 'searchrow';
    b.id = 'findcase'; b.className = 'btn'; b.type = 'button'; b.style.display = 'none';
    b.title = 'Scan or enter your cube to find its case';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8.5 8.5h7v7h-7zM12 8.5v7M8.5 12h7"/></svg><span>Find my case</span>';
    b.onclick = () => startFind(S.set);
    $('search').before(row);
    row.append($('search'), b);
    b.style.display = findOk(S.set) ? '' : 'none';
  }
  window.__tt = { openFind, selectCase, MK, openMe, caseKeys: () => [...ORIGIN.keys()].slice(0, 400).map(favKey), showKey: (key) => { const k = [...ORIGIN.keys()].find((x) => favKey(x) === key); if (k) { selectSet(ORIGIN.get(k).set); selectCase(k); } return !!k; }, scanLive: () => scanLiveNow, scanModel, scanFaces, scanShape, scanSort, scanPuzzle, scanShot: (...a) => scanTake && scanTake(...a), scanCur: () => scanTake && scanTake.cur(), Z, C, scanClassify, scanSample, SCAN, S, P, D, T, X, M2, paintAt, xLoc, fullSolve, showFull, selectSet, showPage, openSearch, timerPress, timerRelease, jumpTo, startMove, setPlaying, F, PLAY, playDrag, playTurn, A, ANALYZE, analyseSolve, FULL, TIMER, ALGSETS, COURSES, need }; // handy for debugging in the console (and for tools/browser-check.mjs)
})();

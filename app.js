(function () {
  'use strict';
  const SETS = window.ALG_SETS, C = window.Cube;
  const $ = (id) => document.getElementById(id);
  // The cross is normally solved by feel, so this is a small home-made set: one white edge into the front-bottom spot.
  SETS.unshift({ id: 'Cross', n: 'Cross', g: [{ n: 'One edge to the front-bottom spot', c: [
    { n: 'On top, white up', a: [{ m: 'F2' }] },
    { n: 'On top, white front', a: [{ m: "U' R' F R" }] },
    { n: 'Middle right, white right', a: [{ m: 'F' }] },
    { n: 'Middle left, white left', a: [{ m: "F'" }] },
    { n: 'Middle right, white front', a: [{ m: "D R' D'" }] },
    { n: 'Middle left, white front', a: [{ m: "D' L D" }] },
    { n: 'In place but flipped', a: [{ m: "F D' L D" }] },
  ] }] });
  const ORIGIN = new Map(); // case -> the set and group it belongs to
  for (const set of SETS) for (const g of set.g) for (const k of g.c) ORIGIN.set(k, { set, group: g.n });
  const favKey = (k) => ORIGIN.get(k).set.id + '|' + k.n;
  const TOUCH = window.matchMedia('(pointer: coarse)').matches;
  let favs = new Set();
  try { favs = new Set(JSON.parse(localStorage.getItem('tt-favs')) || []); } catch (e) { /* ignore */ }
  const FAV = { id: 'FAV', n: '★ Favorites', g: [] };
  function refreshFav() {
    // one flat list, in the order the user arranged them
    const byKey = new Map([...ORIGIN.keys()].map((k) => [favKey(k), k]));
    const list = [...favs].map((key) => byKey.get(key)).filter(Boolean);
    FAV.g = list.length ? [{ n: TOUCH ? 'Hold a card, then drag to reorder' : 'Drag cards to reorder', c: list }] : [];
  }
  refreshFav();
  // Cross solver: the user marks where each cross edge is, we find the shortest solution.
  const SOLVER = { id: 'SOLVER', n: 'Cross solver', g: [] };
  const P = { on: false, placements: [null, null, null, null], active: 0, solution: null };
  let hits = null; // clickable stickers of the last picking frame
  // Timer: stopwatch with the last 10 times and the all-time best per puzzle.
  const TIMER = { id: 'TIMER', n: 'Timer', g: [] };
  const PUZZLES = ['3x3', '2x2', '4x4', '5x5', '6x6', '7x7', '3x3 one-handed', 'Pyraminx', 'Megaminx', 'Skewb', 'Square-1', 'Clock'];
  const T = { on: false, running: false, start: 0, tick: 0, puzzle: '3x3', data: {}, scramble: '' };
  try {
    T.data = JSON.parse(localStorage.getItem('tt-times')) || {};
    T.puzzle = localStorage.getItem('tt-puzzle') || '3x3';
  } catch (e) { /* ignore */ }
  // Move practice: show one move, wait, animate it, repeat.
  const DRILL = { id: 'DRILL', n: 'Move practice', g: [] };
  const D = { on: false, running: true, timer: 0, wait: 2, count: 0, text: '',
    groups: { basic: true, wide: true, slice: true, rot: true } };
  const MASK = { 'Cross': 'cross', 'F2L': 'f2l', 'Winter-Variation': 'oll', '2-Look-OLL': 'oll', 'OLL': 'oll' };
  const ISO_THUMB = { 'Cross': true, 'F2L': true, 'Winter-Variation': true };
  const DEFAULT_VIEW = { yaw: -0.6, pitch: 0.5 };

  const S = {
    set: SETS[0], kase: null, group: '', algIdx: 0,
    moves: [], cubies: C.solved(), idx: 0,
    anim: null, playing: false, speed: 1,
    yaw: DEFAULT_VIEW.yaw, pitch: DEFAULT_VIEW.pitch,
    full: false, scheme: 'yellow',
  };
  const mask = (k) => (S.full || (!k && D.on) ? 'full' : !k && P.on ? 'cross' : !(k || S.kase) ? 'full' : MASK[ORIGIN.get(k || S.kase).set.id] || 'full');

  // ---------- main canvas ----------
  const canvas = $('cube'), ctx = canvas.getContext('2d');
  let cw = 0, ch = 0, dirty = true;
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    cw = r.width; ch = r.height;
    canvas.width = Math.max(1, Math.round(cw * dpr));
    canvas.height = Math.max(1, Math.round(ch * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
  }
  new ResizeObserver(resize).observe(canvas);

  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  function frame(now) {
    let anim = null;
    if (S.anim) {
      const a = S.anim;
      if (a.start === null) a.start = now;
      const t = Math.min(1, (now - a.start) / a.dur);
      if (t >= 1) {
        S.anim = null;
        C.applyMove(S.cubies, a.mv);
        S.idx += a.step;
        updateMoves();
        if (a.onDone) a.onDone();
        if (S.playing) {
          if (S.idx < S.moves.length) startMove(1); else setPlaying(false);
        }
      } else {
        anim = { axis: a.mv.axis, layers: a.mv.layers, angle: a.mv.q * Math.PI / 2 * ease(t) };
      }
      dirty = true;
    }
    if (dirty && cw > 0) {
      dirty = false;
      ctx.clearRect(0, 0, cw, ch);
      const picking = P.on && P.solution === null;
      hits = picking ? [] : null;
      C.draw3D(ctx, cw, ch, picking ? C.crossPickState(P.placements) : S.cubies,
        { yaw: S.yaw, pitch: S.pitch, scheme: S.scheme, mask: mask(), anim, hits });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- playback ----------
  function startMove(step) {
    if (S.anim) return;
    if (step > 0 && S.idx >= S.moves.length) return;
    if (step < 0 && S.idx <= 0) return;
    const mv = step > 0 ? S.moves[S.idx] : C.invertMove(S.moves[S.idx - 1]);
    const dur = (Math.abs(mv.q) > 1 ? 620 : 440) / S.speed;
    S.anim = { mv, step, start: null, dur };
    updateMoves();
  }
  function setPlaying(on) {
    S.playing = on;
    $('play').textContent = on ? '⏸ Pause' : '▶ Play';
    if (on) {
      if (S.idx >= S.moves.length) jumpTo(0);
      startMove(1);
    }
  }
  function jumpTo(n) {
    S.anim = null;
    S.cubies = C.startState(S.moves);
    C.applyMoves(S.cubies, S.moves.slice(0, n));
    S.idx = n;
    dirty = true;
    updateMoves();
  }

  function updateMoves() {
    const kids = $('moves').children;
    const current = S.anim ? (S.anim.step > 0 ? S.idx : S.idx - 1) : -1;
    for (let i = 0; i < kids.length; i++)
      kids[i].className = 'mv' + (i === current ? ' now' : i < S.idx ? ' done' : '');
    $('status').textContent = D.on ? 'Move #' + D.count : P.on && P.solution === null
      ? P.placements.filter(Boolean).length + ' / 4 edges marked'
      : S.idx >= S.moves.length ? 'Solved ✔' : 'Move ' + S.idx + ' / ' + S.moves.length;
  }

  // ---------- selection ----------
  function selectAlg(i) {
    S.algIdx = i;
    setPlaying(false);
    S.moves = C.parseAlg(S.kase.a[i].m);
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
    const cs = Math.floor(ms / 10), m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60, c = cs % 100;
    const two = (n) => String(n).padStart(2, '0');
    return (m ? m + ':' + two(s) : s) + '.' + two(c);
  };
  const record = () => (T.data[T.puzzle] = T.data[T.puzzle] || { last: [], best: null });
  const saveTimes = () => {
    try { localStorage.setItem('tt-times', JSON.stringify(T.data)); localStorage.setItem('tt-puzzle', T.puzzle); } catch (e) { /* ignore */ }
  };
  function newScramble() {
    const faces = T.puzzle.startsWith('3x3') ? 'URFDLB' : T.puzzle === '2x2' ? 'URF' : '';
    const out = [];
    let last = -1, before = -1;
    for (let n = faces ? (faces.length === 3 ? 9 : 20) : 0; n > 0; n--) {
      let f;
      do { f = Math.floor(Math.random() * faces.length); }
      while (f === last || (f % 3 === last % 3 && f % 3 === before % 3)); // no repeats, no three turns on one axis
      before = last; last = f;
      out.push(faces[f] + ['', "'", '2'][Math.floor(Math.random() * 3)]);
    }
    T.scramble = out.join(' ');
  }
  function showTimer() {
    $('title').textContent = 'Timer';
    $('group').textContent = T.puzzle + (TOUCH ? ' · tap the time to start, tap again to stop'
      : ' · press Space or tap the time to start, again to stop');
    if (!T.running) drillRow(T.scramble || '—', T.scramble ? 'scramble' : 'scramble your puzzle by hand');
    buildList();
  }
  function timerToggle() {
    const clock = $('clock');
    if (!T.running) {
      T.running = true;
      T.start = performance.now();
      clock.classList.add('running');
      T.tick = setInterval(() => { clock.textContent = fmtTime(performance.now() - T.start); }, 31);
      return;
    }
    const ms = Math.round(performance.now() - T.start);
    stopTimer();
    clock.textContent = fmtTime(ms);
    const r = record();
    r.last.unshift(ms);
    r.last.length = Math.min(r.last.length, 10);
    if (r.best === null || ms < r.best) r.best = ms;
    saveTimes();
    newScramble();
    showTimer();
  }
  function stopTimer() {
    T.running = false;
    clearInterval(T.tick);
    $('clock').classList.remove('running');
  }
  function startTimerTab() {
    setPlaying(false);
    S.anim = null;
    $('clock').textContent = '0.00';
    newScramble();
    showTimer();
  }
  function buildTimerPanel(box) {
    const r = record();
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const l = document.createElement('label'), sel = document.createElement('select');
    for (const p of PUZZLES) sel.add(new Option(p, p, false, p === T.puzzle));
    sel.onchange = () => { T.puzzle = sel.value; sel.blur(); stopTimer(); saveTimes(); startTimerTab(); };
    l.append('Puzzle', sel);
    wrap.appendChild(l);
    const stat = (label, value, cls) => {
      const d = document.createElement('div'), b = document.createElement('b');
      d.className = 'stat ' + (cls || '');
      b.textContent = value;
      d.append(label, b);
      wrap.appendChild(d);
    };
    stat('★ Best of all time', r.best === null ? '—' : fmtTime(r.best), 'best');
    stat('Average of last ' + (r.last.length || 10), r.last.length ? fmtTime(r.last.reduce((a, b) => a + b, 0) / r.last.length) : '—');
    const h = document.createElement('h2');
    h.textContent = 'Last 10 times';
    const table = document.createElement('table');
    table.className = 'times';
    r.last.forEach((ms, i) => {
      const tr = table.insertRow(), del = document.createElement('button');
      tr.insertCell().textContent = (i === 0 ? 'latest' : '#' + (i + 1));
      tr.insertCell().textContent = fmtTime(ms) + (ms === r.best ? '  ★' : '');
      del.textContent = '✕';
      del.title = 'Delete this time';
      del.onclick = () => {
        r.last.splice(i, 1);
        if (ms === r.best) r.best = r.last.length ? Math.min(...r.last) : null; // a deleted best falls back to the best time still listed
        saveTimes();
        buildList();
      };
      tr.insertCell().appendChild(del);
    });
    if (!r.last.length) { const tr = table.insertRow(); tr.insertCell().textContent = 'No times yet'; }
    wrap.append(h, table);
    box.appendChild(wrap);
  }

  // ---------- move practice ----------
  const FACE_NAME = { R: 'right', L: 'left', U: 'top', D: 'bottom', F: 'front', B: 'back' };
  const DRILL_GROUPS = [
    ['basic', 'Face turns  R L U D F B', 'RLUDFB'],
    ['wide', 'Wide turns  r l u d f b', 'rludfb'],
    ['slice', 'Middle slices  M E S', 'MES'],
    ['rot', 'Whole-cube turns  x y z', 'xyz'],
  ];
  const NOTATION = [
    ['R L U D F B', 'Turn that face a quarter turn clockwise, as if you were looking straight at it (Right, Left, Up, Down, Front, Back).'],
    ["'", 'Same turn the other way (counter-clockwise).'],
    ['2', 'Half turn (twice).'],
    ['r l u d f b', 'Small letter = wide turn: the face plus the middle layer next to it, together.'],
    ['M', 'Middle layer between left and right, turning like L.'],
    ['E', 'Middle layer between top and bottom, turning like D.'],
    ['S', 'Middle layer between front and back, turning like F.'],
    ['x y z', 'Turn the whole cube: x like R, y like U, z like F.'],
  ];
  function describeMove(text) {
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
    small.textContent = note;
    row.append(text, small);
    box.appendChild(row);
  }
  function nextRound() {
    clearTimeout(D.timer);
    S.anim = null;
    S.cubies = C.solved();
    dirty = true;
    let pool = DRILL_GROUPS.filter((g) => D.groups[g[0]]).map((g) => g[2]).join('');
    if (!pool) pool = 'RLUDFB';
    let text;
    do {
      text = pool[Math.floor(Math.random() * pool.length)] + ['', "'", '2'][Math.floor(Math.random() * 3)];
    } while (text === D.text);
    D.text = text;
    D.count++;
    S.moves = C.parseAlg(text);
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
    $('play').textContent = D.running ? '⏸ Pause' : '▶ Resume';
    if (D.running) nextRound(); else clearTimeout(D.timer);
  }
  function startDrill() {
    setPlaying(false);
    D.running = true;
    D.count = 0;
    $('play').textContent = '⏸ Pause';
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
    for (const [key, label] of DRILL_GROUPS) {
      const l = document.createElement('label'), c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = D.groups[key];
      c.onchange = () => { D.groups[key] = c.checked; };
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
    for (const [a, b] of NOTATION) {
      const tr = table.insertRow();
      tr.insertCell().textContent = a;
      tr.insertCell().textContent = b;
    }
    wrap.append(h, table);
    box.appendChild(wrap);
  }

  // ---------- cross solver ----------
  const COLOR_NAMES = { '#ffd500': 'yellow', '#f4f4f4': 'white', '#1565d8': 'blue', '#1faa4b': 'green', '#d92b2b': 'red', '#ff8a1c': 'orange' };
  const SIDE = ['F', 'R', 'B', 'L'];
  function buildSolverPanel(box) {
    const col = C.SCHEMES[S.scheme], name = (f) => COLOR_NAMES[col[f]];
    const wrap = document.createElement('div');
    wrap.className = 'solver';
    const p = document.createElement('p');
    p.textContent = 'Hold your cube with the ' + name('U') + ' centre on top and the ' + name('F') +
      ' centre facing you. Pick an edge below, then click the spot on the big cube where that edge\'s ' + name('D') +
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
    clear.onclick = () => { P.placements = [null, null, null, null]; P.active = 0; P.solution = null; refreshSolver(); };
    wrap.appendChild(clear);
    box.appendChild(wrap);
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
    if (P.solution === null) {
      $('group').textContent = 'Mark where your four cross edges are';
      note.textContent = 'The shortest solution appears here once all four edges are marked.';
      S.moves = [];
    } else {
      $('group').textContent = 'Shortest solution for your cross';
      S.moves = C.parseAlg(P.solution);
      row.append(P.solution || '—');
      note.textContent = S.moves.length ? S.moves.length + ' moves – the fewest possible' : 'This cross is already solved';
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
    const next = [1, 2, 3].map((k) => (P.active + k) % 4).find((i) => !P.placements[i]);
    if (next === undefined) P.solution = C.solveCross(P.placements); else P.active = next;
    refreshSolver();
  }

  function selectCase(kase, group, card) {
    S.kase = kase; S.group = group;
    const origin = ORIGIN.get(kase);
    showFavButton();
    document.querySelectorAll('.card.on').forEach((el) => el.classList.remove('on'));
    if (card) card.classList.add('on');
    $('title').textContent = kase.n;
    $('group').textContent = origin.set.n + ' · ' + origin.group;
    const box = $('algs');
    box.textContent = '';
    kase.a.forEach((a, i) => {
      const row = document.createElement('div');
      row.className = 'alg';
      row.append(a.m);
      if (a.l) { const s = document.createElement('small'); s.textContent = a.l; row.appendChild(s); }
      row.onclick = () => selectAlg(i);
      box.appendChild(row);
    });
    selectAlg(0);
    try { localStorage.setItem('tt-last', JSON.stringify([origin.set.id, kase.n])); } catch (e) { /* ignore */ }
  }

  // ---------- favorites ----------
  function showFavButton() {
    const on = !!S.kase && favs.has(favKey(S.kase));
    $('fav').textContent = on ? '★' : '☆';
    $('fav').classList.toggle('on', on);
    $('fav').title = on ? 'Remove from favorites (F)' : 'Add to favorites (F)';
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
  const sheetStops = () => [150, Math.round(window.innerHeight * 0.5), Math.round(window.innerHeight * 0.86)];
  const setSheet = (h) => $('list').style.setProperty('--sheet', h + 'px');
  function collapseSheet() { if (isPhone()) { setSheet(sheetStops()[0]); $('list').scrollTop = 0; } }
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
      setSheet(Math.max(90, Math.min(window.innerHeight * 0.9, d.h + d.y - e.clientY)));
    });
    const up = () => {
      if (!d) return;
      const stops = sheetStops(), h = list.getBoundingClientRect().height;
      list.classList.remove('dragging');
      if (!d.moved) setSheet(h <= stops[0] + 20 ? stops[2] : stops[0]); // a tap toggles open / closed
      else setSheet(stops.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a)));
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
  function setNavLabel(n) {
    n.button.textContent = '';
    const full = document.createElement('span'), short = document.createElement('span');
    full.className = 'full'; full.textContent = n.label;
    short.className = 'short'; short.textContent = n.short || n.label;
    n.button.append(full, short);
  }
  // highlight the current place in the top menu
  function showNav(set) {
    for (const n of NAV) {
      const active = n.set === set || (!!n.items && n.items.includes(set));
      n.button.classList.toggle('on', active);
      if (!n.items) continue;
      setNavLabel(n);
      if (active) { const b = document.createElement('b'); b.textContent = ' · ' + itemLabel(set); n.button.appendChild(b); }
      const arrow = document.createElement('i');
      arrow.textContent = '▼';
      n.button.appendChild(arrow);
      n.itemEls.forEach((el, i) => el.classList.toggle('on', n.items[i] === set));
    }
  }

  // ---------- case list with thumbnails ----------
  let observer = null;
  function drawThumb(cv) {
    const kase = cv._kase, dpr = window.devicePixelRatio || 1, size = 80;
    cv.width = cv.height = size * dpr;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const state = C.startState(C.parseAlg(kase.a[0].m));
    const opts = { yaw: DEFAULT_VIEW.yaw, pitch: DEFAULT_VIEW.pitch, scheme: S.scheme, mask: mask(kase), zoom: 1.05 };
    if (ISO_THUMB[ORIGIN.get(kase).set.id]) C.draw3D(c, size, size, state, opts); else C.drawTop(c, size, size, state, opts);
  }
  function buildList() {
    if (observer) observer.disconnect();
    observer = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { drawThumb(e.target); observer.unobserve(e.target); }
    }, { root: $('list'), rootMargin: '300px' });
    const q = $('search').value.trim().toLowerCase();
    const box = $('cases');
    box.textContent = '';
    if (S.set === SOLVER) { buildSolverPanel(box); return; }
    if (S.set === DRILL) { buildDrillPanel(box); return; }
    if (S.set === TIMER) { buildTimerPanel(box); return; }
    for (const g of S.set.g) {
      const cases = g.c.filter((k) => !q || k.n.toLowerCase().includes(q) || g.n.toLowerCase().includes(q));
      if (!cases.length) continue;
      const h = document.createElement('h2');
      h.textContent = g.n;
      const grid = document.createElement('div');
      grid.className = 'grid';
      for (const k of cases) {
        const card = document.createElement('div');
        card.className = 'card' + (k === S.kase ? ' on' : '');
        const cv = document.createElement('canvas');
        cv._kase = k;
        const star = document.createElement('span');
        const isFav = favs.has(favKey(k));
        star.className = 'star' + (isFav ? ' on' : '');
        star.textContent = isFav ? '★' : '☆';
        star.title = isFav ? 'Remove from favorites' : 'Add to favorites';
        star.onclick = (e) => { e.stopPropagation(); toggleFav(k); };
        card.append(cv, k.n, star);
        card.onclick = () => { selectCase(k, g.n, card); collapseSheet(); };
        if (S.set === FAV) makeDraggable(card, k);
        grid.appendChild(card);
        observer.observe(cv);
      }
      box.append(h, grid);
    }
    if (S.set === FAV && !FAV.g.length) {
      const empty = document.createElement('div');
      empty.id = 'empty';
      empty.textContent = 'No favorites yet. Click the ☆ on any case to add it here.';
      box.appendChild(empty);
    }
  }
  function selectSet(set, caseName) {
    S.set = set;
    showNav(set);
    $('search').value = '';
    P.on = set === SOLVER;
    D.on = set === DRILL;
    clearTimeout(D.timer);
    $('title').classList.toggle('big', D.on);
    $('back').style.visibility = $('reset').style.visibility = D.on ? 'hidden' : '';
    T.on = set === TIMER;
    stopTimer();
    document.body.classList.toggle('timer', T.on);
    $('fav').style.visibility = P.on || D.on || T.on ? 'hidden' : '';
    $('search').style.display = P.on || D.on || T.on ? 'none' : '';
    if (T.on) { startTimerTab(); return; }
    if (D.on) { startDrill(); return; }
    if (P.on) { refreshSolver(); return; }
    let pick = null;
    for (const g of set.g) for (const k of g.c) if (!pick || k.n === caseName) { if (!pick || k.n === caseName) pick = [k, g.n]; }
    if (!pick) { buildList(); if (S.kase) selectCase(S.kase, S.group, null); return; } // empty favorites: keep showing the current case
    S.kase = pick[0];
    buildList();
    selectCase(pick[0], pick[1], document.querySelector('.card.on'));
    $('list').scrollTop = 0;
  }

  // ---------- wiring ----------
  const NAV = [
    { label: 'Move practice', short: 'Moves', set: DRILL },
    { label: 'Cross', items: [SETS[0], SOLVER] },
    { label: 'Algorithms', items: SETS.slice(1) },
    { label: 'Timer', set: TIMER },
    { label: '★ Favorites', short: '★ Favs', set: FAV },
  ];
  const itemLabel = (set) => (set === SETS[0] ? 'Basic cases' : set === SOLVER ? 'Solver' : set.n);
  const closeMenus = () => NAV.forEach((n) => n.wrap.classList.remove('open'));
  for (const n of NAV) {
    n.wrap = document.createElement('div');
    n.wrap.className = 'nav';
    n.button = document.createElement('button');
    n.wrap.appendChild(n.button);
    if (n.set) {
      setNavLabel(n);
      n.button.onclick = () => { closeMenus(); selectSet(n.set); };
    } else {
      const menu = document.createElement('div');
      menu.className = 'menu';
      n.itemEls = n.items.map((set) => {
        const b = document.createElement('button');
        b.append(itemLabel(set));
        const count = set.g.reduce((sum, g) => sum + g.c.length, 0);
        if (count) { const s = document.createElement('small'); s.textContent = count; b.appendChild(s); }
        b.onclick = () => { closeMenus(); selectSet(set); };
        menu.appendChild(b);
        return b;
      });
      n.wrap.appendChild(menu);
      n.button.onclick = (e) => {
        e.stopPropagation();
        const open = n.wrap.classList.contains('open');
        closeMenus();
        n.wrap.classList.toggle('open', !open);
      };
    }
    $('sets').appendChild(n.wrap);
  }
  document.addEventListener('click', closeMenus);
  document.addEventListener('keydown', (e) => { if (e.code === 'Escape') closeMenus(); });
  $('search').oninput = buildList;
  $('fav').onclick = () => { if (S.kase && !P.on) toggleFav(S.kase); };
  $('play').onclick = () => (D.on ? drillToggle() : setPlaying(!S.playing));
  $('next').onclick = () => { if (D.on) return nextRound(); setPlaying(false); startMove(1); };
  $('back').onclick = () => { setPlaying(false); startMove(-1); };
  $('reset').onclick = () => { setPlaying(false); jumpTo(0); };
  $('speed').oninput = (e) => { S.speed = parseFloat(e.target.value); };
  $('full').onchange = (e) => { S.full = e.target.checked; dirty = true; buildList(); };
  $('white').onchange = (e) => { S.scheme = e.target.checked ? 'white' : 'yellow'; dirty = true; buildList(); };

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if (e.target.id === 'search') return;
    if (T.on) {
      if (e.repeat) return e.preventDefault();
      if (e.code === 'Space' || T.running) { e.preventDefault(); timerToggle(); }
      return;
    }
    if (D.on) {
      if (e.code === 'Space') { e.preventDefault(); drillToggle(); } else if (e.code === 'ArrowRight') nextRound();
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!S.playing); }
    else if (e.code === 'ArrowRight') { setPlaying(false); startMove(1); }
    else if (e.code === 'ArrowLeft') { setPlaying(false); startMove(-1); }
    else if (e.code === 'KeyF' && S.kase && !P.on) toggleFav(S.kase);
    else if (e.code === 'Home') { setPlaying(false); jumpTo(0); }
  });

  $('clock').addEventListener('pointerdown', (e) => { e.preventDefault(); timerToggle(); });

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw: S.yaw, pitch: S.pitch };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    S.yaw = drag.yaw + (e.clientX - drag.x) * 0.01;
    S.pitch = Math.max(-1.5, Math.min(1.5, drag.pitch + (e.clientY - drag.y) * 0.01));
    dirty = true;
  });
  const endDrag = () => { drag = null; };
  canvas.addEventListener('pointerup', (e) => {
    const d = drag;
    drag = null;
    if (!d || !hits || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return; // a drag, not a click
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const inside = (pts) => {
      let sign = 0;
      for (let i = 0; i < 4; i++) {
        const a = pts[i], b = pts[(i + 1) % 4];
        const s = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
        if (s && sign && s !== sign) return false;
        if (s) sign = s;
      }
      return true;
    };
    for (let i = hits.length - 1; i >= 0; i--) if (inside(hits[i].pts)) { placeEdge(hits[i]); break; }
  });
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('dblclick', () => { S.yaw = DEFAULT_VIEW.yaw; S.pitch = DEFAULT_VIEW.pitch; dirty = true; });

  let last = null;
  try { last = JSON.parse(localStorage.getItem('tt-last')); } catch (e) { /* ignore */ }
  const startSet = (last && SETS.find((s) => s.id === last[0])) || SETS[0];
  selectSet(startSet, last && last[1]);

  window.__tt = { S, P, D, T, jumpTo, startMove, setPlaying }; // handy for debugging in the console
})();

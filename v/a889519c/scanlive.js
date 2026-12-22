// The camera scan window of the cubes, without a grid: hold any side to the camera, it is captured once it is held still,
// sides in any order and any turn. When the cube is decided (often after five sides) the result goes to the colour entry,
// where uncertain stickers carry a ring. Uses scan.js (CubeModel, Detect, Scanner: the 3x3), scancube.js (2x2, 4x4, 5x5)
// and scanpuz.js (Pyraminx, Skewb, Megaminx: every side is needed).
// Pictures never leave the device.
(function (root) {
  'use strict';
  const M = root.CubeModel, D = root.Detect, Sc = root.Scanner;
  const SIZE = 480; // the camera picture is read as a square of this size, the same square the learner sees

  // The scan without a screen: one picture in, what to tell the learner out. Tests drive it with generated pictures.
  // puz: 'Pyraminx', 'Skewb' or 'Megaminx' for those puzzles (size is then ignored)
  function Flow(schemeName, size = 3, puz = null) {
    const scheme = M.SCHEMES[schemeName] || M.SCHEMES.yellow, SN = root.ScanCube, SP = root.ScanPuz, big = !puz && size !== 3;
    const PM = puz ? SP.model(puz) : null, nn = puz ? PM.K : size * size, total = puz ? PM.total : 6, cap = puz ? (PM.K <= 5 ? PM.K : Math.ceil(PM.K * 0.8)) : Math.ceil(nn * 0.78);
    const thing = puz ? 'puzzle' : 'cube';
    const newSession = () => (puz ? SP.Session(puz) : big ? SN.Session(size) : Sc.Session());
    let session = newSession(), pending = null, result = null, misfit = false;
    const finish = (r, how) => { result = { st: r.st.slice(), check: r.check.slice(), how, valid: big ? true : M.validate(r.st), stickers: big ? SN.model(size).stickers : null }; return result; };
    function afterCapture() {
      const n = session.sides.length;
      if (puz) { // every side is needed: the hidden stickers of these puzzles cannot be worked out
        if (n < total) return null;
        const r = SP.resolve(puz, session.sides);
        if (r) return finish({ st: r.st, check: r.check }, 'all');
        session = newSession(); pending = null; misfit = true; // the colours fit no real puzzle: scan again
        return null;
      }
      if (big) { // 2x2: often decided after five sides; 4x4 and 5x5 need all six (their middle pieces cannot be worked out)
        if (n < 6 && !(size === 2 && n === 5)) return null;
        const r = SN.resolve(size, session.sides, scheme);
        if (size === 2 && n === 6 && r.check.length >= 4) { // a poor fit: perhaps one side was taken twice; five of the six may decide the cube
          for (let j = 0; j < 6; j++) { const r5 = SN.resolve(size, session.sides.filter((_, q) => q !== j), scheme); if (r5.st && r5.decided && !r5.check.length) return finish({ st: r5.st, check: [] }, 'five'); }
        }
        if (r.st && ((r.decided && !r.check.length) || n === 6)) return finish({ st: r.st.map((v) => v || 'U'), check: r.check }, n === 6 ? 'six' : 'five');
        pending = { needSixth: true };
        return null;
      }
      if (n === 5) {
        const r = Sc.resolve(session.sides, scheme);
        if (!r.ask && !r.needSixth && !r.check.length) return finish(r, 'five');
        pending = r; // keep scanning for the sixth side, or answer one question about one sticker
        return null;
      }
      if (n >= 6) return finish(Sc.resolve(session.sides, scheme), 'six');
      return null;
    }
    function feed(img) {
      if (result) return { status: '', done: result };
      const det = puz ? SP.detect(img, puz) : big ? D.detect(img, { n: size }) : D.detect(img);
      let sum = 0; for (let i = 0; i < img.data.length; i += 64) sum += img.data[i] + img.data[i + 1] + img.data[i + 2];
      const dark = sum / (img.data.length / 64) / 3 < 45;
      const out = session.onFrame(det), n = session.sides.length, last = pending || (puz && n === total - 1) ? 'Nearly done. Show the last side' : 'Show a side you have not scanned yet';
      let status = '', hint = '';
      if (n >= 2) misfit = false; // the note stays until a second side is in: the side still in view is often taken again at once
      if (misfit) status = 'The colours did not fit together. Scan every side again, in even light';
      else if (out.state === 'searching') status = n ? last : 'Hold any side of the ' + thing + ' to the camera';
      else if (out.state === 'steady') status = out.progress ? 'Hold still' : 'Hold the side a little closer and straighter';
      else if (out.state === 'duplicate') status = 'You scanned this side already. Show another side';
      else status = pending || (puz && n === total - 1) ? last : 'Side scanned. Turn the ' + thing + ' to another side';
      if (dark) hint = 'It is quite dark. More light helps.';
      else if (det && det.found < cap && det.info.some((s) => s.glare > 0.3)) hint = 'A bright reflection is on the ' + thing + '. Tilt it a little.';
      else if (!det && !n) hint = 'Show the whole side, filling about a third of the picture.';
      let done = null;
      if (out.captured) { done = afterCapture(); if (misfit) status = 'The colours did not fit together. Scan every side again, in even light'; }
      return { det, out, status, hint, captured: !!out.captured, done, ask: pending && pending.ask };
    }
    // The answer to the one question: the cube that has this colour on the asked sticker.
    function answer(letter) {
      if (!pending || !pending.ask) return null;
      const st = pending.ask.cands.find((c) => c[pending.ask.tile] === letter);
      return st ? finish(Object.assign({}, pending, { st }), 'answer') : null;
    }
    function undo() { session.undo(); pending = null; result = null; }
    return { feed, answer, undo, total, cap, model: PM, get sides() { return session.sides; }, get pending() { return pending; }, get result() { return result; } };
  }

  // The window. ctx: { box, scheme, name(letter) -> colour word, hex(letter) -> colour, alive() -> window still open,
  //   setStream(stream), done(st, check), byHand(), grid() }
  function open(ctx) {
    const size = ctx.n || 3, flow = Flow(ctx.scheme, size, ctx.puz), PM = flow.model, nn = PM ? PM.K : size * size, total = flow.total, mk = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (parent) parent.appendChild(e); return e; };
    const stat = mk('p', 'scanstat', '', ctx.box), frame = mk('div', 'scanbox', '', ctx.box);
    const video = mk('video', '', '', frame), over = mk('canvas', '', '', frame), hint = mk('small', 'scanhint', '', ctx.box);
    const row = mk('div', 'scanrow', '', ctx.box), done = mk('div', 'scandone', '', row), count = mk('span', 'scancount', '', row);
    const ask = mk('div', 'scanask', '', ctx.box), seg = mk('div', 'seg scanbtns', '', ctx.box);
    mk('small', 'scannote', 'Use even light without glare. The pictures stay on your device; nothing is sent anywhere.', ctx.box);
    video.playsInline = true; video.muted = true; video.autoplay = true; video.setAttribute('playsinline', '');
    over.width = over.height = SIZE;
    const grab = document.createElement('canvas'); grab.width = grab.height = SIZE;
    const gctx = grab.getContext('2d', { willReadFrequently: true }), octx = over.getContext('2d');
    if (PM) for (let i = 0; i < total; i++) { // little pictures of the captured sides in the shape of a side
      const s = mk('span', 'scanwait scanpz', '', done), c = mk('canvas', '', '', s), px = total > 6 ? 22 : 27;
      c.width = c.height = px * 2; c.style.width = c.style.height = px + 'px';
    }
    else for (let i = 0; i < 6; i++) { // little pictures of the captured sides, always 27 px wide
      const s = mk('span', 'scanwait', '', done), px = Math.floor(27 / size) - 1;
      s.style.gridTemplateColumns = 'repeat(' + size + ', ' + px + 'px)';
      for (let j = 0; j < nn; j++) { const b = mk('b', '', '', s); b.style.width = b.style.height = px + 'px'; }
    }
    const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
    const btn = (text, path, fn) => { const b = mk('button', 'btn', '', seg); b.innerHTML = icon(path); mk('span', '', text, b); b.onclick = fn; return b; };
    const undo = btn('Undo last side', '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', () => { flow.undo(); paint(); setStat('Show a side you have not scanned yet', ''); });
    btn('Enter the colours by hand', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', () => { stop(); ctx.byHand(); });
    btn('Scan with the grid instead', '<path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>', () => { stop(); ctx.grid(); });
    let running = true, flash = 0, lastStat = '', lastHint = '';
    function setStat(s, h) { if (s !== lastStat) { stat.textContent = s; lastStat = s; } if (h !== lastHint) { hint.textContent = h; lastHint = h; } }
    function thumb(c, side) { // a side of the puzzle, drawn from its layout with the colours seen
      const g = c.getContext('2d'), W = c.width, T0 = PM.T, an = PM.m === 4 ? -Math.PI / 4 : -Math.PI / 2, ca = Math.cos(an), sa = Math.sin(an); // upright: a corner on top, or a square's edge at the bottom
      const tu = (p) => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca], T = { outline: T0.outline.map(tu), polys: T0.polys.map((q) => q.map(tu)) }, xs = T.outline.map((p) => p[0]), ys = T.outline.map((p) => p[1]);
      const k = W * 0.92 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), ox = W / 2 - k * (Math.max(...xs) + Math.min(...xs)) / 2, oy = W / 2 - k * (Math.max(...ys) + Math.min(...ys)) / 2;
      const path = (q, sh) => { const m = q.reduce((a, p) => [a[0] + p[0] / q.length, a[1] + p[1] / q.length], [0, 0]); g.beginPath(); q.forEach((p, i) => { const x = ox + k * (m[0] + (p[0] - m[0]) * sh), y = oy + k * (m[1] + (p[1] - m[1]) * sh); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
      g.clearRect(0, 0, W, W);
      if (!side) { path(T.outline, 1); g.lineWidth = 2; g.strokeStyle = getComputedStyle(c).getPropertyValue('--edge') || '#888'; g.stroke(); return; }
      path(T.outline, 1); g.fillStyle = '#14161a'; g.fill();
      T.polys.forEach((q, j) => { path(q, 0.8); g.fillStyle = 'rgb(' + side.rgb[j].map(Math.round).join(',') + ')'; g.fill(); });
    }
    function paint() {
      const sides = flow.sides;
      [...done.children].forEach((s, i) => {
        const side = sides[i];
        if (PM) { s.className = 'scanpz'; thumb(s.firstChild, side); return; }
        s.className = side ? '' : 'scanwait';
        [...s.children].forEach((b, j) => { b.style.background = side ? 'rgb(' + side.rgb[j].map(Math.round).join(',') + ')' : ''; });
      });
      count.textContent = sides.length + ' of ' + total + ' sides scanned';
      undo.disabled = !sides.length;
      paintAsk();
    }
    function paintAsk() {
      const p = flow.pending, a = p && p.ask;
      ask.textContent = '';
      ask.style.display = a ? '' : 'none';
      if (!a) return;
      const up = { U: 'B', D: 'F' }[a.side] || 'U'; // the same way up as the side is drawn (CubeModel.GRID)
      mk('b', '', 'Or answer one question instead of showing the last side', ask);
      const inner = mk('div', 'scanq', '', ask), face = mk('div', 'scanface', '', inner);
      M.GRID[a.side].forEach((loc) => {
        const t = mk('b', '', '', face), same = a.cands.every((c) => c[loc] === a.cands[0][loc]);
        if (loc === a.tile) t.className = 'scanmark';
        else if (same) t.style.background = ctx.hex(a.cands[0][loc]);
      });
      mk('p', '', 'Turn the cube so that the ' + ctx.name(a.side) + ' centre faces you and the ' + ctx.name(up) + ' centre is on top. What colour is the sticker with the ring?', inner);
      const chips = mk('div', 'seg scanchips', '', ask);
      setTimeout(() => { if (ask.isConnected && ask.scrollIntoView) ask.scrollIntoView({ block: 'nearest' }); }, 0); // on a phone the question would sit below the screen
      for (const l of a.choices) {
        const b = mk('button', 'btn', '', chips), sw = mk('i', '', '', b);
        sw.style.background = ctx.hex(l); mk('span', '', ctx.name(l), b);
        b.onclick = () => { const r = flow.answer(l); if (r) end(r); };
      }
    }
    function drawOver(f) {
      octx.clearRect(0, 0, SIZE, SIZE);
      const det = f && f.det, now = Date.now();
      if (!det) return;
      const good = det.found >= flow.cap, cap = now < flash;
      octx.lineJoin = 'round';
      octx.lineWidth = 4; octx.strokeStyle = cap ? '#4CC38A' : good ? '#ffffff' : 'rgba(255,255,255,.45)';
      octx.beginPath(); det.quad.forEach(([x, y], i) => (i ? octx.lineTo(x, y) : octx.moveTo(x, y))); octx.closePath(); octx.stroke();
      det.cells.forEach(([x, y], j) => { octx.beginPath(); octx.arc(x, y, 7, 0, 7); octx.fillStyle = 'rgb(' + det.colours[j].map(Math.round).join(',') + ')'; octx.fill(); octx.lineWidth = 2; octx.strokeStyle = 'rgba(11,16,32,.85)'; octx.stroke(); });
      if (f.out && f.out.state === 'steady' && f.out.progress) { // a ring round the centre that closes while the side is held still
        const c = [0, 1].map((q) => det.cells.reduce((a, p) => a + p[q], 0) / det.cells.length); octx.beginPath(); octx.arc(c[0], c[1], 20, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * f.out.progress);
        octx.lineWidth = 5; octx.strokeStyle = '#6BA4FF'; octx.stroke();
      }
    }
    function step(img) { // one picture, from the camera or from a test
      if (!running) return null;
      const f = flow.feed(img);
      if (f.captured) { flash = Date.now() + 500; if (navigator.vibrate) navigator.vibrate(40); paint(); }
      drawOver(f);
      if (f.done) { end(f.done); return f; }
      setStat(f.status, f.hint);
      return f;
    }
    function end(r) { stop(); ctx.done(r.st, r.check, r.how, r.stickers); }
    let stream = null;
    function stop() { running = false; if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
    function tick() {
      if (!running) return;
      if (!ctx.alive()) { stop(); return; }
      const vw = video.videoWidth, vh = video.videoHeight;
      if (vw && vh && !video.paused) {
        const s = Math.min(vw, vh);
        gctx.drawImage(video, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, SIZE, SIZE);
        step(gctx.getImageData(0, 0, SIZE, SIZE));
      }
      setTimeout(() => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick)), 60); // about 10 pictures a second
    }
    paint();
    setStat('Hold any side of the ' + (PM ? 'puzzle' : 'cube') + ' to the camera', '');
    const noCamera = () => { // only the two ways out are left
      setStat('The camera cannot be used here (no permission, or no camera).', 'Enter the colours by hand, or use photos with the grid scan.');
      frame.style.display = row.style.display = undo.style.display = 'none';
    };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) noCamera();
    else navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then((s) => {
      if (!running || !ctx.alive()) { s.getTracks().forEach((t) => t.stop()); return; } // closed in the meantime
      stream = s; ctx.setStream(s); video.srcObject = s;
      const go = video.play(); if (go && go.catch) go.catch(() => {});
      tick();
    }).catch(() => { if (running) noCamera(); });
    return { feed: step, flow, stop };
  }

  root.ScanLive = { Flow, open, SIZE };
})(typeof window !== "undefined" ? window : globalThis);

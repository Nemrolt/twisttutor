// The test page: camera (or generated pictures) -> Detect -> Scanner.Session -> Scanner.resolve -> result.
(function () {
  'use strict';
  const M = window.CubeModel, D = window.Detect, Sc = window.Scanner, Sy = window.Synth;
  const $ = (id) => document.getElementById(id);
  const SCHEME = M.SCHEMES.yellow; // the site's default; the cube is the same with the white scheme, held the other way up
  const HEX = { white: '#f4f4f4', yellow: '#ffd500', red: '#d92b2b', orange: '#ff8a1c', blue: '#1565d8', green: '#1faa4b' };
  const video = $('video'), view = $('view'), over = $('over'), vctx = view.getContext('2d', { willReadFrequently: true }), octx = over.getContext('2d');
  const W = 640, H = 480;
  let stream = null, session = null, running = false, demo = null, finished = false, lastResult = null, times = [];

  for (const k in Sy.LEVELS) { const o = document.createElement('option'); o.value = k; o.textContent = 'Demo level ' + k + ': ' + Sy.LEVELS[k].name; $('level').appendChild(o); }
  $('level').value = '4';

  // little pictures of the captured sides
  for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.className = 'side'; for (let j = 0; j < 9; j++) d.appendChild(document.createElement('i')); $('sides').appendChild(d); }
  const paintSides = () => { [...$('sides').children].forEach((d, i) => { const s = session && session.sides[i]; d.classList.toggle('on', !!s); [...d.children].forEach((t, j) => { t.style.background = s ? 'rgb(' + s.rgb[j].map(Math.round).join(',') + ')' : '#333'; }); }); $('undo').disabled = !session || !session.sides.length; $('restart').disabled = !session; };

  function say(status, hint) { $('status').textContent = status; $('hint').textContent = hint || ''; }

  function drawOverlay(det, out) {
    octx.clearRect(0, 0, W, H);
    if (!det) return;
    const sx = W / det.srcW, sy = H / det.srcH, good = det.found >= 5;
    octx.lineWidth = 4; octx.strokeStyle = out && out.state === 'captured' ? '#3fb26b' : good ? '#ffffff' : 'rgba(255,255,255,.4)';
    octx.beginPath(); det.quad.forEach(([x, y], i) => (i ? octx.lineTo(x * sx, y * sy) : octx.moveTo(x * sx, y * sy))); octx.closePath(); octx.stroke();
    det.cells.forEach(([x, y], j) => { octx.beginPath(); octx.arc(x * sx, y * sy, 9, 0, 7); octx.fillStyle = 'rgb(' + det.colours[j].map(Math.round).join(',') + ')'; octx.fill(); octx.lineWidth = 2; octx.strokeStyle = '#000'; octx.stroke(); });
    if (out && out.state === 'steady') { // a ring that fills while the cube is held still
      const c = det.cells[4]; octx.beginPath(); octx.arc(c[0] * sx, c[1] * sy, 22, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * out.progress); octx.lineWidth = 6; octx.strokeStyle = '#3fb26b'; octx.stroke();
    }
  }

  // one frame through the same path, whether it came from the camera or from the generator
  function process(img) {
    const t = performance.now();
    const det = D.detect(img);
    times.push(performance.now() - t); if (times.length > 30) times.shift();
    $('perf').textContent = 'finding the face: ' + (times.reduce((a, b) => a + b, 0) / times.length).toFixed(0) + ' ms per frame';
    if (det) { det.srcW = img.width; det.srcH = img.height; }
    // light check: mean brightness of the frame
    let sum = 0; for (let i = 0; i < img.data.length; i += 64) sum += img.data[i] + img.data[i + 1] + img.data[i + 2];
    const mean = sum / (img.data.length / 64) / 3;
    const out = session.onFrame(det);
    drawOverlay(det, out);
    let hint = '';
    if (mean < 45) hint = 'It is quite dark. More light helps (a lamp or a window).';
    else if (det && det.info.some((s) => s.glare > 0.3)) hint = 'A bright reflection is on the cube. Tilt it a little.';
    else if (!det && session.sides.length === 0) hint = 'The whole side should be visible, about a third of the picture or bigger.';
    if (out.captured) { navigator.vibrate && navigator.vibrate(60); paintSides(); afterCapture(); }
    if (!finished) say(out.msg, hint);
  }

  function afterCapture() {
    const n = session.sides.length;
    if (n === 5) { // try to work out the last side from the other five
      const r = Sc.resolve(session.sides, SCHEME);
      if (!r.ask && !r.needSixth && !r.check.length) { finish(r, 'The sixth side was worked out from the other five.'); return; }
      lastResult = r;
      if (r.ask) showResult(r);
      say('Side 5 scanned. One more side please', r.ask ? 'Or answer the one question below instead.' : 'Some tiles were unclear, so the last side helps.');
    }
    if (n === 6) finish(Sc.resolve(session.sides, SCHEME), '');
  }

  function finish(r, note) {
    finished = true; stopAll(false);
    lastResult = r;
    say(r.valid ? 'Cube scanned' : 'Please check the cube', note);
    showResult(r);
  }

  function showResult(r) {
    $('result').style.display = 'block';
    $('rmsg').textContent = (r.check.length ? r.check.length + ' tile(s) to check. ' : 'All tiles read clearly. ') + (r.fixes.length ? '(Some colours were corrected so that the cube is a real one.)' : '');
    $('state').textContent = r.state;
    // net: U above F; L F R B in a row; D below
    const net = $('net'); net.innerHTML = '';
    const place = { U: [0, 3], L: [3, 0], F: [3, 3], R: [3, 6], B: [3, 9], D: [6, 3] };
    const seen = new Set(r.sideLetter.flatMap((l) => M.GRID[l]));
    for (const f of M.LET) M.GRID[f].forEach((i, j) => {
      const b = document.createElement('b'); b.style.gridRow = place[f][0] + Math.floor(j / 3) + 1; b.style.gridColumn = place[f][1] + (j % 3) + 1;
      b.style.background = HEX[SCHEME[r.st[i]]]; if (r.check.includes(i)) b.className = 'check'; if (!seen.has(i)) b.classList.add('unseen');
      net.appendChild(b);
    });
    // a question about one tile when five sides left a choice
    const ask = $('ask');
    if (r.ask) {
      ask.style.display = 'block';
      $('askq').textContent = 'One question instead of the last side: look at the ' + SCHEME[r.ask.side] + ' side (centre tile ' + SCHEME[r.ask.side] + '). What colour is the tile shown with the stripes and the pink frame?';
      const c = $('askc'); c.innerHTML = '';
      r.ask.choices.forEach((l) => { const b = document.createElement('button'); b.className = 'chip'; b.style.background = HEX[SCHEME[l]]; b.title = SCHEME[l]; b.onclick = () => { const st = r.ask.cands.find((x) => x[r.ask.tile] === l); finish(Object.assign({}, r, { st, state: st.join(''), ask: null, valid: M.validate(st) }), 'Worked out from five sides and your answer.'); }; c.appendChild(b); });
      net.children[[...M.LET].indexOf(r.ask.side) * 9 + M.GRID[r.ask.side].indexOf(r.ask.tile)].classList.add('check');
    } else ask.style.display = 'none';
  }

  function stopAll(clear = true) {
    running = false;
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    if (demo) { clearTimeout(demo.timer); demo = null; }
    if (clear) octx.clearRect(0, 0, W, H);
  }
  function reset() { stopAll(); session = Sc.Session(); finished = false; lastResult = null; $('result').style.display = 'none'; paintSides(); }

  // ---- camera ----
  $('cam').onclick = async () => {
    reset();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('The camera cannot be used here', 'The page must be opened over https (or localhost). Try the demo instead.'); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) { say('No camera permission', 'Allow the camera for this page, or try the demo.'); return; }
    video.srcObject = stream; view.style.display = 'none'; video.style.display = '';
    await video.play().catch(() => {});
    running = true; say('Hold one side of the cube towards the camera');
    const tick = () => {
      if (!running) return;
      if (video.videoWidth) {
        // the picture as it appears on screen (cropped to 4:3), shrunk to 640x480 for reading
        const vw = video.videoWidth, vh = video.videoHeight, s = Math.min(vw / 4, vh / 3), cw = s * 4, ch = s * 3;
        vctx.drawImage(video, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, W, H);
        process(vctx.getImageData(0, 0, W, H));
      }
      // about 10 frames a second is plenty and leaves the phone cool
      setTimeout(() => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick)), 60);
    };
    tick();
  };

  // ---- demo with generated pictures: a random cube, sides shown in random order and turn, one shown twice ----
  $('demo').onclick = () => {
    reset();
    video.style.display = 'none'; view.style.display = '';
    const level = +$('level').value, rnd = Sy.rng(Date.now() & 0xffff), st = M.randomCube(rnd);
    const order = M.LET.split('').sort(() => rnd() - 0.5); order.splice(2, 0, order[0]);
    demo = { st, order, q: 0, f: 0, base: null, timer: 0 };
    running = true;
    const step = () => {
      if (!running || !demo) return;
      if (demo.q >= demo.order.length) { if (!finished) say('Demo ended', 'All planned sides were shown.'); return; }
      if (!demo.base) demo.base = Sy.render(st, SCHEME, demo.order[demo.q], { level, seed: Math.floor(rnd() * 1e9), spin: Math.floor(rnd() * 4), stickerless: rnd() < 0.5 });
      let img;
      if (demo.f < 9) { // the cube held still: same picture, fresh sensor noise each frame
        img = new ImageData(new Uint8ClampedArray(demo.base.data), W, H);
        for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 10; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
      } else { // turning the cube: a moving blur, nothing to find
        img = new ImageData(W, H); for (let i = 0; i < img.data.length; i += 4) { img.data[i] = img.data[i + 1] = img.data[i + 2] = 90 + 30 * Math.sin(i / 4000 + demo.f); img.data[i + 3] = 255; }
      }
      vctx.putImageData(img, 0, 0);
      process(img);
      if (!demo) return; // finished during this frame
      demo.f++;
      if (demo.f >= 13) { demo.f = 0; demo.q++; demo.base = null; }
      if (!finished) demo.timer = setTimeout(step, 90);
    };
    step();
  };

  $('undo').onclick = () => { if (!session) return; session.undo(); finished = false; $('result').style.display = 'none'; paintSides(); say('Last side removed. Show a side again'); };
  $('restart').onclick = () => { reset(); say('Press "Start camera" or the demo'); };
  window.__scan = { get session() { return session; }, get result() { return lastResult; }, process };
})();

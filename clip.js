// A step clip: a short "video" made live on the site's own 3D cube. A scene (camera, slow turns, lights, small sounds, captions)
// plays together with one voice file. Nothing is filmed: the clip is a list of timings, so it stays sharp at every size,
// weighs little, and another language only needs another voice file and its timing list (tools/clip-audio.mjs makes both).
//   TTClip.open({ id: 'b3-find', pic: <the course's picture entry>, title, scheme, base: <address of the site's root>, lang })
// The scene of a clip is a function of the time: draw(t) always gives the same picture for the same t. The voice file is the clock.
(function () {
  'use strict';
  const C = window.Cube;
  const tr = (text) => (window.i18n ? window.i18n.t(text) : text);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (f) => { f = clamp(f); return f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; };
  const ramp = (t, a, b) => ease((t - a) / (b - a)); // 0 before a, 1 after b
  const band = (t, a, b, fade) => Math.min(ramp(t, a, a + fade), 1 - ramp(t, b, b + fade)); // 1 between a and b
  const F = 4; // the number of the front side in cube.js (R L U D F B)
  const key = (p) => p.join();

  // ---------- the scenes ----------
  // A scene gets the timing list T (lines and cues of the voice file) and the course's own picture entry, and gives back
  // at(t): what the cube looks like at time t. Every time in it hangs on a cue of the voice, so a new voice moves the scene with it.
  const SCENES = {
    // Beginner course, Step 3: find the edge with no yellow, turn the top until it matches, the upside-down T.
    'b3-find': function (T, pic) {
      const q = T.cues, A = T.lines[0], B = T.lines[1], Cn = T.lines[2];
      const start = C.solved(3); C.applyMoves(start, C.parseAlg(pic.f[0].s, 3)); // the course's first picture: the edge is on the left
      const mv = C.parseAlg(pic.f[0].arrow, 3)[0]; // the turn the course shows there
      const end = C.clone(start); C.applyMove(end, mv); // the course's second picture: the upside-down T
      const edge = start.find((c) => key(c.pos) === '-1,1,0').home; // the edge with no yellow
      const tee = [[-1, -1, 1], [0, -1, 1], [1, -1, 1], [0, 0, 1], [0, 1, 1]].map(key);
      const ding = A.t1 + 0.05, zoomIn = A.t1, zoomOut = A.t1 + 2.0, zoomEnd = A.t1 + 2.7;
      const turn0 = q.turn + 0.85, turn1 = Math.max(q.match + 0.35, turn0 + 1.8), centre = Math.max(q.centre, turn1 + 0.15);
      const cam = [[0, -0.6, 0.5], [A.t0, -0.6, 0.5], [q.noyellow, 0.75, 0.55], [zoomEnd, 0.75, 0.55], [B.t0 + 0.8, -0.5, 0.5], [Cn.t0, -0.5, 0.5], [Cn.t0 + 1.7, 0, 0.22], [T.length, 0, 0.22]];
      return {
        length: T.length,
        sounds: [{ t: ding, name: 'ding' }, { t: turn1, name: 'match' }, { t: q.tee, name: 'tee' }],
        at(t) {
          const o = { cubies: t >= turn1 ? end : start, anim: null, arrow: null, gold: [], sparks: [] };
          let i = 0; while (i < cam.length - 2 && t >= cam[i + 1][0]) i++;
          const f = ramp(t, cam[i][0], cam[i + 1][0]);
          o.yaw = cam[i][1] + (cam[i + 1][1] - cam[i][1]) * f; o.pitch = cam[i][2] + (cam[i + 1][2] - cam[i][2]) * f;
          // a little zoom on the edge once it is found, then back out
          const z = Math.min(ramp(t, zoomIn, zoomIn + 0.7), 1 - ramp(t, zoomOut, zoomEnd));
          o.zoom = 1 + 0.55 * z; o.focus = { pos: [-1, 1, 0], d: 2, k: 0.8 * z };
          // the slow turn of the top, with the big arrow first
          if (t >= turn0 && t < turn1) o.anim = { axis: mv.axis, layers: mv.layers, angle: mv.q * Math.PI / 2 * ease((t - turn0) / (turn1 - turn0)) };
          if (t >= q.turn && t < turn0 + (turn1 - turn0) * 0.85) o.arrow = mv;
          // what stays bright: first the top layer, then only the edge, at the end only the T
          const top = band(t, q.top, q.noyellow, 0.3), one = band(t, q.noyellow, zoomOut, 0.5), shape = ramp(t, q.tee, q.tee + 0.4);
          o.dim = (c, d) => Math.max(c.pos[1] === 1 ? 0 : 0.62 * top, key(c.home) === key(edge) ? 0 : 0.66 * one, d === F && tee.includes(key(c.pos)) ? 0 : 0.6 * shape);
          // the white outline round the edge: it blinks when the edge is found and stays on while the edge travels
          const blink = t >= ding && t < ding + 1.6 ? Math.pow(Math.sin((t - ding) / 1.6 * Math.PI * 3), 2) : 0;
          o.marks = { homes: [edge], alpha: Math.min(ramp(t, q.noyellow, q.noyellow + 0.3), 1 - ramp(t, turn1 + 0.2, turn1 + 0.7)), pulse: blink };
          if (t >= ding && t < ding + 0.9) o.sparks.push({ pos: [-1, 1, 0], d: 2, f: (t - ding) / 0.9 });
          // the match: the front colour of the edge lights up, then the centre below it; at the end the whole T
          const beat = (t0) => 0.55 + 0.45 * Math.pow(Math.sin(clamp((t - t0) / 1.2) * Math.PI * 2), 2) * (t < t0 + 1.2 ? 1 : 0) + (t >= t0 + 1.2 ? 0.25 : 0);
          if (t >= turn1) o.gold.push({ pos: [0, 1, 1], d: F, a: ramp(t, turn1, turn1 + 0.2) * beat(turn1) });
          if (t >= centre) o.gold.push({ pos: [0, 0, 1], d: F, a: ramp(t, centre, centre + 0.2) * beat(centre) });
          if (t >= turn1 && t < turn1 + 0.9) o.sparks.push({ pos: [0, 1, 1], d: F, f: (t - turn1) / 0.9 });
          if (t >= q.tee) for (const p of [[-1, -1, 1], [0, -1, 1], [1, -1, 1]]) o.gold.push({ pos: p, d: F, a: ramp(t, q.tee, q.tee + 0.3) * beat(q.tee) });
          return o;
        },
      };
    },
  };

  // ---------- drawing one moment of a scene ----------
  const BODY = [11, 16, 32];
  const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  function draw(ctx, w, h, o, scheme) {
    const colors = C.SCHEMES[scheme || 'yellow'], by = new Map();
    for (const c of o.cubies) by.set(key(c.pos), c);
    const hits = [];
    const opts = {
      yaw: o.yaw, pitch: o.pitch, scheme, mask: 'full', zoom: 0.93, anim: o.anim, turn: o.arrow, hits,
      paint(pos, d) { // the real colour of every sticker, darker where the scene does not look
        const c = by.get(key(pos)), col = rgb(colors[C.facelet(o.cubies, pos, d, 'full')] || '#454C5C'), k = c ? o.dim(c, d) : 0;
        return 'rgb(' + col.map((v, i) => Math.round(v + (BODY[i] + 20 - v) * k)).join(',') + ')';
      },
    };
    if (o.marks && o.marks.alpha > 0.01) opts.marks = { pieces: o.marks.homes.map((home) => ({ home, st: [] })), alpha: o.marks.alpha, pulse: o.marks.pulse, arrows: false, dest: false };
    const find = (s) => hits.find((x) => x.d === s.d && key(x.pos) === key(s.pos));
    const mid = (x) => [(x.pts[0][0] + x.pts[2][0]) / 2, (x.pts[0][1] + x.pts[2][1]) / 2];
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(0, -h * 0.045); // a little room under the cube for the caption
    if (o.zoom > 1.001 && !o.anim) { // zoom towards one sticker: find where it is on screen, then draw again, bigger and moved
      C.draw3D(ctx, w, h, o.cubies, opts);
      const at = find(o.focus), p = at ? mid(at) : [w / 2, h / 2];
      ctx.clearRect(0, 0, w, h * 1.1); hits.length = 0;
      const fx = w / 2 + (p[0] - w / 2) * o.focus.k, fy = h / 2 + (p[1] - h / 2) * o.focus.k;
      ctx.translate(w / 2, h / 2); ctx.scale(o.zoom, o.zoom); ctx.translate(-fx, -fy);
    }
    C.draw3D(ctx, w, h, o.cubies, opts);
    const unit = Math.min(w, h) * 0.93 * 1.75 / 11;
    for (const g of o.gold) { // a warm light on single stickers
      const x = find(g); if (!x || g.a <= 0.01) continue;
      ctx.save();
      ctx.beginPath(); x.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
      ctx.globalAlpha = Math.min(1, g.a);
      ctx.fillStyle = 'rgba(255,240,170,0.28)'; ctx.fill();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(12,14,22,0.9)'; ctx.lineWidth = unit * 0.2; ctx.stroke();
      ctx.shadowColor = '#FFD14A'; ctx.shadowBlur = unit * 0.7;
      ctx.strokeStyle = '#FFE27A'; ctx.lineWidth = unit * 0.11; ctx.stroke();
      ctx.restore();
    }
    for (const s of o.sparks) { // a ring of light that opens and fades, with the sound
      const x = find(s); if (!x) continue;
      const p = mid(x), r = unit * (0.5 + 1.9 * ease(s.f));
      ctx.save();
      ctx.globalAlpha = 1 - s.f;
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(12,14,22,0.55)'; ctx.lineWidth = unit * 0.2; ctx.stroke();
      ctx.strokeStyle = '#FFE27A'; ctx.lineWidth = unit * 0.1; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- the small sounds, made here (no sound files) ----------
  // each sound: notes of [pitch in Hz, start in seconds, loudness, how long it rings]
  const SOUNDS = {
    ding: [[1318.5, 0, 0.5, 0.7], [2637, 0, 0.18, 0.4]],
    match: [[1046.5, 0, 0.4, 0.5], [1568, 0.13, 0.45, 0.8], [3136, 0.13, 0.12, 0.4]],
    tee: [[784, 0, 0.3, 0.6], [1046.5, 0.11, 0.3, 0.6], [1318.5, 0.22, 0.35, 1.0]],
  };
  let AC = null;
  function beep(name) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      if (!AC) AC = new Ctx();
      if (AC.state === 'suspended') AC.resume();
      const now = AC.currentTime + 0.01;
      for (const [hz, at, gain, ring] of SOUNDS[name]) {
        const osc = AC.createOscillator(), g = AC.createGain();
        osc.type = 'sine'; osc.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, now + at); g.gain.exponentialRampToValueAtTime(gain * 0.5, now + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, now + at + ring);
        osc.connect(g); g.connect(AC.destination);
        osc.start(now + at); osc.stop(now + at + ring + 0.05);
      }
    } catch (e) { /* no sound on this device: the clip still plays */ }
  }

  // ---------- the player ----------
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.6 4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M3 4.5 5.6 10l5-2.6z"/></svg>',
  };
  let open = null;
  function close() { if (open) open.close(); }
  function openClip(a) {
    close();
    const el = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (to) to.appendChild(e); return e; };
    const m = el('div'), box = el('div', 'clipbox', '', m), head = el('div', 'cliphead', '', box);
    m.id = 'clip'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', a.title || 'Clip');
    el('b', 'notr', a.title || '', head);
    const x = el('button', 'btn', '✕ Close', head); x.type = 'button';
    const stage = el('div', 'clipstage', '', box), cv = el('canvas', '', '', stage), cap = el('div', 'clipcap notr', '', stage), big = el('button', 'clipbig', '', stage);
    big.type = 'button'; big.innerHTML = ICON.play; big.setAttribute('aria-label', tr('Play'));
    const bar = el('div', 'clipbar', '', box), bPlay = el('button', 'clipctl', '', bar), bAgain = el('button', 'clipctl', '', bar), prog = el('div', 'clipprog', '', bar), fill = el('i', '', '', prog), time = el('span', 'cliptime notr', '', bar), bCap = el('button', 'clipctl clipcc notr', 'CC', bar);
    bPlay.type = bAgain.type = bCap.type = 'button';
    bAgain.innerHTML = ICON.again; bAgain.setAttribute('aria-label', tr('Play again'));
    bCap.setAttribute('aria-label', tr('Captions'));
    prog.setAttribute('role', 'slider'); prog.tabIndex = 0; prog.setAttribute('aria-label', tr('Position'));
    const note = el('small', 'clipnote notr', '', box);
    const from = document.activeElement;
    document.body.appendChild(m);

    const st = { t: 0, playing: false, raf: 0, last: 0, scene: null, T: null, audio: null, sound: false, cc: true, shut: false };
    try { st.cc = localStorage.getItem('tt-clip-cc') !== '0'; } catch (e) { /* blocked */ }
    const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    function paint() {
      if (!st.scene) return;
      const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, w = Math.max(50, Math.round(r.width)), h = Math.max(50, Math.round(r.height));
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      try { draw(ctx, w, h, st.scene.at(st.t), a.scheme); } catch (e) { /* nothing to draw */ }
      const ln = st.T.lines.filter((l) => st.t >= l.t0 - 0.15).pop(), on = st.cc && ln && st.t < st.scene.length;
      cap.textContent = on ? ln.text : ''; cap.hidden = !on;
      fill.style.width = (100 * clamp(st.t / st.scene.length)).toFixed(2) + '%';
      time.textContent = fmt(st.t) + ' / ' + fmt(st.scene.length);
      prog.setAttribute('aria-valuenow', String(Math.round(st.t))); prog.setAttribute('aria-valuemax', String(Math.round(st.scene.length)));
    }
    function label() {
      const end = st.scene && st.t >= st.scene.length;
      bPlay.innerHTML = st.playing ? ICON.pause : ICON.play; bPlay.setAttribute('aria-label', tr(st.playing ? 'Pause' : 'Play'));
      big.hidden = st.playing || st.t > 0; // the big button only before the clip starts: later it would hide the cube
      bCap.setAttribute('aria-pressed', st.cc ? 'true' : 'false');
    }
    function tick(now) {
      st.raf = 0;
      if (!st.playing || st.shut) return;
      const before = st.t, au = st.audio;
      st.t += Math.min(0.1, (now - st.last) / 1000); st.last = now;
      // the voice file is the clock: if the picture has run away from it, it steps back in line
      if (st.sound && au && !au.paused && !au.ended && Math.abs(au.currentTime - st.t) > 0.09) st.t = au.currentTime;
      for (const s of st.scene.sounds) if (s.t > before && s.t <= st.t) beep(s.name);
      if (st.t >= st.scene.length) { st.t = st.scene.length; st.playing = false; label(); }
      paint();
      if (st.playing) st.raf = requestAnimationFrame(tick);
    }
    function play() {
      if (!st.scene || st.playing) return;
      if (st.t >= st.scene.length) st.t = 0;
      st.playing = true; st.last = performance.now();
      const au = st.audio;
      if (au) { try { au.currentTime = Math.min(st.t, au.duration || st.t); } catch (e) { /* not ready */ }
        const p = st.t < (au.duration || 1e9) ? au.play() : null; st.sound = true;
        if (p && p.catch) p.catch(() => { st.sound = false; }); } // sound blocked or missing: the clip plays with captions only
      try { if (AC && AC.state === 'suspended') AC.resume(); else if (!AC) beepInit(); } catch (e) { /* no sound */ }
      label();
      if (!st.raf) st.raf = requestAnimationFrame(tick);
    }
    function beepInit() { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) AC = new Ctx(); }
    function pause() { st.playing = false; if (st.audio) st.audio.pause(); cancelAnimationFrame(st.raf); st.raf = 0; label(); paint(); }
    function seek(t) { st.t = Math.max(0, Math.min(st.scene.length, t)); if (st.audio) { try { st.audio.currentTime = Math.min(st.t, st.audio.duration || st.t); } catch (e) { /* not ready */ } } st.last = performance.now(); label(); paint(); }
    const toggle = () => (st.playing ? pause() : play());
    bPlay.onclick = toggle; big.onclick = toggle; cv.onclick = toggle;
    bAgain.onclick = () => { seek(0); play(); };
    bCap.onclick = () => { st.cc = !st.cc; try { localStorage.setItem('tt-clip-cc', st.cc ? '1' : '0'); } catch (e) { /* blocked */ } label(); paint(); };
    const seekAt = (e) => { const r = prog.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * st.scene.length); };
    prog.onpointerdown = (e) => { if (!st.scene) return; prog.setPointerCapture(e.pointerId); seekAt(e); prog.onpointermove = seekAt; };
    prog.onpointerup = prog.onpointercancel = () => { prog.onpointermove = null; };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); shut(); }
      else if ((e.key === ' ' || e.key === 'k') && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight' && st.scene) seek(st.t + 2); else if (e.key === 'ArrowLeft' && st.scene) seek(st.t - 2);
    };
    const onSize = () => paint();
    function shut() {
      if (st.shut) return;
      st.shut = true; st.playing = false; cancelAnimationFrame(st.raf);
      if (st.audio) { st.audio.pause(); st.audio.removeAttribute('src'); }
      document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onSize);
      m.remove(); document.body.classList.remove('clipopen'); open = null;
      if (from && from.focus && from.isConnected) from.focus({ preventScroll: true });
    }
    x.onclick = shut; m.onclick = (e) => { if (e.target === m) shut(); };
    document.addEventListener('keydown', onKey, true); window.addEventListener('resize', onSize);
    document.body.classList.add('clipopen');
    open = { close: shut };
    setTimeout(() => { if (!st.shut) bPlay.focus({ preventScroll: true }); }, 0);
    try { beepInit(); } catch (e) { /* no sound */ } // made inside the tap that opened the clip, so phones allow the sounds

    // the timing list and the voice file of the page's language (English until a language has its own)
    const base = (a.base || '') + 'clips/' + a.id + '.';
    const load = (lang) => fetch(base + lang + '.json').then((r) => { if (!r.ok) throw new Error('no clip'); return r.json(); });
    (a.timing ? Promise.resolve(a.timing) : load(a.lang || 'en').catch(() => load('en'))).then((T) => {
      if (st.shut) return;
      st.T = T; st.scene = SCENES[a.id](T, a.pic);
      note.textContent = T.standIn ? 'Test voice: this is the computer voice. The real voice comes later.' : '';
      note.hidden = !T.standIn;
      if (T.audio && !a.silent) { st.audio = new Audio(base.replace(/[^/]*$/, '') + T.audio); st.audio.preload = 'auto'; }
      label(); paint();
      if (!a.still) play();
    }, () => { cap.textContent = tr('This part of the app could not be loaded. Check your internet connection and try again.'); cap.hidden = false; });
    label();
    // for the tests and the screen recording: show any moment of the clip
    open.debug = { seek: (t) => { if (st.playing) pause(); seek(t); }, length: () => (st.scene ? st.scene.length : 0), state: st, play, pause };
    return open;
  }
  window.TTClip = { open: openClip, close, has: (id) => !!SCENES[id], current: () => open, SOUNDS };
})();

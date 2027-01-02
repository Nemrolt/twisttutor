// The animated logo: a cube whose loose tiles fly in and click into place, the top layer turns home, the cube spins, and it starts again.
// LOGO.play(canvas) draws it into a square canvas until the canvas leaves the page.
// LOGO.play(canvas, { still: true, lift }) draws one fixed picture instead, for icons.
// loops: after that many rounds the logo rests on its first picture (it costs battery); a tap or the mouse on it plays it again.
window.LOGO = { play(cv, o) {
  o = o || {};
  const ctx = cv.getContext('2d');
  const still = !!o.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LOOP = 10000, TWIST = 0.62, LIFT = o.lift || 1.9, PITCH = 0.52, DIST = 11;
  const BODY = '#0b0d14';
  const FACES = [
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1], c: ['#ffe95e', '#ffb300'], d: '#a86a00' },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, -1], c: ['#ffffff', '#d9dde8'], d: '#8a8f9c' },
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], c: ['#4aa3ff', '#0f55d6'], d: '#0a2f80' },
    { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], c: ['#3fd276', '#149a45'], d: '#0b5a28' },
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], c: ['#ff6a4a', '#d81919'], d: '#7a0d0d' },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], c: ['#ffab45', '#f07400'], d: '#8a4300' },
  ];
  // the three loose tiles: which layer, which side, which place, and when they fly in
  const TILES = [
    { top: true, f: 0, pos: [1, 1.5, 1], at: 0.05, bow: -0.9 },
    { top: false, f: 2, pos: [-1, -1, 1.5], at: 0.16, bow: 0.5 },
    { top: false, f: 4, pos: [1.5, -1, 0], at: 0.27, bow: -0.5 },
  ];
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
  const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };

  const ZOOM = o.zoom || 1; // below 1: the cube is drawn smaller inside its canvas, so the flying tiles have room
  let W = 0, S = 1;
  let started = false;
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * d); if (w && w !== W) { W = w; cv.width = cv.height = W; S = W / 560 * ZOOM; } }

  // the loop sleeps while the logo is off the screen or its page is hidden (it used to keep drawing behind the other pages)
  let shown = true, queued = true;
  const io = !still && window.IntersectionObserver && new IntersectionObserver((es) => {
    if (!cv.isConnected) { io.disconnect(); return; }
    shown = es[es.length - 1].isIntersecting;
    if (shown && !queued && !resting) { queued = true; requestAnimationFrame(frame); }
  });
  if (io) io.observe(cv);

  let base = null, resting = false; // base: when this run of rounds began
  if (!still && o.loops) {
    const wake = () => { if (!resting || !cv.isConnected) return; resting = false; base = null; if (!queued) { queued = true; requestAnimationFrame(frame); } };
    cv.addEventListener('pointerenter', wake); cv.addEventListener('pointerdown', wake);
  }
  function frame(now) {
    queued = false;
    if (started && !cv.isConnected) { if (io) io.disconnect(); return; }
    if (started && (!shown || resting)) return;
    size();
    if (!W) { queued = true; requestAnimationFrame(frame); return; } // not on the page yet
    started = true;
    if (still) now = 3000; // one fixed, well-posed picture
    if (base === null) base = now;
    if (!still && o.loops && now - base >= o.loops * LOOP) { resting = true; now = base; } // rest on the picture a round starts with
    const p = still ? 0.02 : ((now - base) % LOOP) / LOOP;
    // timeline: tiles fly in, the top layer turns home, a full spin, tiles pop out and the layer turns back
    const out = ease((p - 0.60) / 0.20); // the tiles leave while the cube spins
    // a tile rushes in, stops a hair above its place, then snaps in
    const snap = (x) => (x <= 0 ? 0 : x < 0.6 ? 0.93 * (1 - Math.pow(1 - x / 0.6, 3)) : x < 0.8 ? 0.93 : x < 0.88 ? 0.93 + 0.07 * (x - 0.8) / 0.08 : 1);
    const raw = TILES.map((t) => (p - t.at) / 0.13);
    const k = raw.map((x) => snap(x) * (1 - out));
    const click = raw.map((x) => (out > 0 || x < 0.88 ? 0 : Math.max(0, 1 - (x - 0.88) / 0.45))); // 1 at the moment it snaps in, fading
    const twist = TWIST * (1 - ease((p - 0.42) / 0.10) + ease((p - 0.62) / 0.22));
    const yaw = -1.05 + 0.5 * Math.min(1, p / 0.52) + (Math.PI * 2 - 0.5) * ease((p - 0.52) / 0.40); // ends one full turn later
    const yawEnd = still ? -0.8 : yaw;
    

    const view = (q, top) => rotX(rotY(top ? rotY(q, twist) : q, yawEnd), PITCH);
    const F = W * 1.55 * ZOOM;
    const P = (v) => { const s = F / (DIST - v[2]); return [W / 2 + v[0] * s, W * 0.52 - v[1] * s]; };
    const pr = (q, top) => P(view(q, top));

    ctx.clearRect(0, 0, W, W);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // coloured shadow on the floor
    const sh = P(rotX([0, -2.3, 0], PITCH));
    ctx.save(); ctx.translate(sh[0], sh[1]); ctx.scale(1, 0.2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 190 * S);
    g.addColorStop(0, 'rgba(122,63,208,0.55)'); g.addColorStop(1, 'rgba(122,63,208,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 190 * S, 0, 7); ctx.fill();
    for (const [x, col] of [[-80, '42,91,255'], [80, '255,59,92']]) {
      const h = ctx.createRadialGradient(x * S, 0, 0, x * S, 0, 130 * S);
      h.addColorStop(0, 'rgba(' + col + ',0.5)'); h.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(x * S, 0, 130 * S, 0, 7); ctx.fill();
    }
    ctx.restore();

    // glowing rings: two tilted circles with a bright streak running round
    const ringGrad = ctx.createLinearGradient(W * 0.1, 0, W * 0.9, 0);
    ringGrad.addColorStop(0, '#2f8bff'); ringGrad.addColorStop(0.5, '#ffd84a'); ringGrad.addColorStop(1, '#ff3b30');
    const rings = [{ r: 3.15, tilt: 0.28, roll: 0.3, sp: 1, ph: 0 }, { r: 2.85, tilt: -0.22, roll: -0.35, sp: -1.3, ph: 2 }];
    function ring(o, front) {
      const N = 90, head = (now / 1400) * o.sp + o.ph;
      for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 1.15) / N * Math.PI * 2;
        const pt = (a) => { let q = [Math.cos(a) * o.r, 0, Math.sin(a) * o.r]; q = rotX(q, o.tilt); const c = Math.cos(o.roll), s = Math.sin(o.roll); q = [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; return rotX(q, PITCH); };
        const A = pt(a0), B = pt(a1);
        if ((A[2] > 0) !== front) continue;
        let d = ((a0 - head) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); // how far behind the streak's head
        const al = Math.max(0, 1 - d / 3.6);
        if (al < 0.02) continue;
        const a = P(A), b = P(B);
        ctx.globalAlpha = al * 0.95; ctx.strokeStyle = ringGrad; ctx.shadowColor = A[0] < 0 ? '#2f8bff' : '#ff3b30'; ctx.shadowBlur = 16 * S;
        ctx.lineWidth = (1 + 5 * al * al) * S;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
    rings.forEach((o) => ring(o, false));

    // a rounded square lying in a side of the cube
    function tilePath(c, u, v, half, top) {
      const r = half * 0.3, pts = [];
      for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) {
        const a = (a0 + i / 4) * Math.PI / 2, x = sx * (half - r) + Math.cos(a) * r, y = sy * (half - r) + Math.sin(a) * r;
        pts.push(pr(add(add(c, u, x), v, y), top));
      }
      ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
    }
    function paint(c, f, half, top, shade, u, v) {
      u = u || f.u; v = v || f.v;
      const a = pr(add(c, v, half), top), b = pr(add(c, v, -half), top);
      const gr = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      gr.addColorStop(0, f.c[0]); gr.addColorStop(1, f.c[1]);
      tilePath(c, u, v, half, top); ctx.fillStyle = gr; ctx.fill();
      if (shade > 0.01) { ctx.fillStyle = 'rgba(0,0,10,' + shade.toFixed(3) + ')'; ctx.fill(); }
    }
    const facing = (f, c, top) => { const n = view(f.n, top), q = view(c, top); return n[0] * -q[0] + n[1] * -q[1] + n[2] * (DIST - q[2]); };

    function box(y0, y1, top) {
      for (let fi = 0; fi < 6; fi++) {
        const f = FACES[fi], side = f.n[1] === 0;
        const c = side ? add([0, (y0 + y1) / 2, 0], f.n, 1.5) : [0, f.n[1] > 0 ? y1 : y0, 0];
        const face = facing(f, c, top);
        if (face <= 0) continue;
        const hv = side ? (y1 - y0) / 2 : 1.5;
        const q = [[-1.5, -hv], [1.5, -hv], [1.5, hv], [-1.5, hv]].map(([x, y]) => pr(add(add(c, f.u, x), f.v, y), top));
        ctx.beginPath(); q.forEach((s, i) => (i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]))); ctx.closePath();
        ctx.fillStyle = BODY; ctx.strokeStyle = BODY; ctx.lineWidth = 9 * S; ctx.fill(); ctx.stroke();
        if (!side && Math.abs(c[1]) < 1.49) continue; // the inside of the cut between the layers
        const nv = view(f.n, top), shade = Math.max(0, 0.32 - 0.32 * Math.max(0, nv[2] * 0.9 + nv[1] * 0.5));
        const rows = side ? Math.round(y1 - y0) : 3;
        for (let j = 0; j < rows; j++) for (let i = -1; i <= 1; i++) {
          const pos = add(add(c, f.u, i), f.v, side ? y0 + 0.5 + j - (y0 + y1) / 2 : j - 1);
          const ti = TILES.findIndex((t) => t.top === top && t.f === fi && Math.hypot(t.pos[0] - pos[0], t.pos[1] - pos[1], t.pos[2] - pos[2]) < 0.01);
          if (ti < 0) { paint(pos, f, 0.42, top, shade); continue; }
          // the empty place: dark, with a glowing dashed outline until its tile arrives
          const open = 1 - k[ti];
          tilePath(pos, f.u, f.v, 0.42, top); ctx.fillStyle = '#05060c'; ctx.fill();
          if (open > 0.02) {
            ctx.save(); ctx.globalAlpha = open; ctx.setLineDash([7 * S, 5 * S]); ctx.shadowColor = f.c[0]; ctx.shadowBlur = 14 * S;
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6 * S; tilePath(pos, f.u, f.v, 0.4, top); ctx.stroke(); ctx.restore();
          }
        }
      }
    }
    function loose(ti) { // the flying tile: one thick plate that hovers, with its arrow
      const t = TILES[ti], f = FACES[t.f], air = 1 - k[ti], ph = ti * 2.1;
      if (k[ti] > 0.999) {
        paint(t.pos, f, 0.42 * (1 + 0.07 * click[ti]), t.top, 0);
        if (click[ti] > 0.02) { // the click: a short flash round the tile
          ctx.save(); ctx.globalAlpha = click[ti]; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 26 * S * click[ti]; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = (2 + 4 * click[ti]) * S;
          tilePath(t.pos, f.u, f.v, 0.42 + 0.12 * (1 - click[ti]), t.top); ctx.stroke(); ctx.restore();
        }
        return;
      }
      // hovering: up and down, a little sideways, and a gentle rocking; all of it dies away as the tile lands
      const hov = Math.min(1, air * 3), lift = air * LIFT + hov * 0.16 * Math.sin(now / 430 + ph);
      const rockU = hov * 0.13 * Math.sin(now / 610 + ph), rockV = hov * 0.11 * Math.cos(now / 770 + ph * 1.7);
      const unit = (q) => { const l = Math.hypot(q[0], q[1], q[2]); return [q[0] / l, q[1] / l, q[2] / l]; };
      const u = unit(add(f.u, f.n, rockU)), v = unit(add(f.v, f.n, rockV)); // a true tilt: the plate keeps its size and shape
      const c = add(add(add(t.pos, f.n, lift), f.u, hov * 0.07 * Math.sin(now / 900 + ph)), f.v, hov * 0.05 * Math.cos(now / 1100 + ph));
      const fly = Math.max(0, 1 - k[ti] * 3);
      if (fly > 0.02 && facing(f, t.pos, t.top) > 0) {
        const pts = [];
        for (let i = 0; i <= 16; i++) { const q = i / 16; pts.push(pr(add(add(t.pos, f.n, lift * (0.68 - 0.52 * q)), f.u, t.bow * Math.sin(Math.PI * q) * 0.6 * (1 - q * 0.3)), t.top)); }
        const e = pts[16], d = pts[13], l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, ux = (e[0] - d[0]) / l, uy = (e[1] - d[1]) / l, h = 20 * S, w = 12 * S;
        ctx.save(); ctx.globalAlpha = fly; ctx.shadowColor = f.c[0]; ctx.shadowBlur = 16 * S; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = 7 * S;
        ctx.beginPath(); pts.slice(0, 15).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(e[0] + ux * 4 * S, e[1] + uy * 4 * S); ctx.lineTo(e[0] - ux * h - uy * w, e[1] - uy * h + ux * w); ctx.lineTo(e[0] - ux * h + uy * w, e[1] - uy * h - ux * w); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // a solid plate: many slices stacked from the underside to the top, so the rim reads as one thick edge
      // one fixed size and thickness the whole time; only in the last snap does it settle to the size of its place
      const half = 0.42 + 0.05 * Math.min(1, air / 0.07), thick = 0.18, N = 10;
      const seenFromTop = facing(f, c, t.top) > 0;
      ctx.save(); ctx.shadowColor = f.c[1]; ctx.shadowBlur = 24 * S * hov;
      tilePath(add(c, f.n, -thick / 2), u, v, half, t.top); ctx.fillStyle = f.d; ctx.fill(); ctx.restore();
      for (let i = 0; i <= N; i++) {
        const q = seenFromTop ? i / N : 1 - i / N; // 0 = underside, 1 = just under the top
        tilePath(add(c, f.n, -thick * (1 - q)), u, v, half, t.top);
        ctx.fillStyle = q < 0.12 ? '#05060c' : f.d; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.5 * S; ctx.fill(); ctx.stroke();
      }
      if (seenFromTop) {
        paint(c, f, half, t.top, 0, u, v);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6 * S; tilePath(c, u, v, half * 0.93, t.top); ctx.stroke(); // a light rim on the top edge
      }
    }

    const hidden = (ti) => facing(FACES[TILES[ti].f], TILES[ti].pos, TILES[ti].top) <= 0;
    TILES.forEach((t, i) => { if (hidden(i)) loose(i); });
    box(-1.5, 0.5, false);
    TILES.forEach((t, i) => { if (!t.top && !hidden(i)) loose(i); });
    box(0.5, 1.5, true);
    TILES.forEach((t, i) => { if (t.top && !hidden(i)) loose(i); });
    rings.forEach((o) => ring(o, true));
    if (!still && !resting) { queued = true; requestAnimationFrame(frame); }
  }
  requestAnimationFrame(frame);
} };

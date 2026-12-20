// Makes test pictures of a cube without a camera: a 3D cube drawn in perspective, with background clutter, uneven light,
// colour casts, glare, fingers, blur and noise. The pictures go through exactly the same code as camera frames.
(function (root) {
  'use strict';
  if (!root.CubeModel) require('../scan.js'); const M = root.CubeModel;

  // sticker colours as a phone camera tends to record them (plus a little variety per cube)
  const BASE = { white: [228, 230, 226], yellow: [242, 212, 30], red: [196, 22, 36], orange: [250, 104, 14], blue: [10, 72, 196], green: [16, 160, 72] };

  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // rotation matrix from yaw (around up), pitch (around right), roll (around view axis)
  function rotMat(yaw, pitch, roll) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const Ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Rx = [1, 0, 0, 0, cp, -sp, 0, sp, cp], Rz = [cr, -sr, 0, sr, cr, 0, 0, 0, 1];
    const mm = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
    return mm(Rz, mm(Rx, Ry));
  }
  const apply = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

  // A whole-face orientation that shows side `face` to the camera (+z towards the camera), with `spin` quarter turns.
  const TOWARD = { F: [0, 0], B: [Math.PI, 0], R: [-Math.PI / 2, 0], L: [Math.PI / 2, 0], U: [0, Math.PI / 2], D: [0, -Math.PI / 2] };

  // fill a convex polygon into an RGB float buffer (with a coverage mask for soft edges via supersampling)
  function fillPoly(buf, W, H, pts, col, alpha = 1) {
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W - 1, Math.ceil(x1)); y1 = Math.min(H - 1, Math.ceil(y1));
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area >= 0 ? 1 : -1, n = pts.length;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5; let inside = true;
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if (sgn * ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) < 0) { inside = false; break; } }
      if (!inside) continue;
      const k = (y * W + x) * 3;
      if (alpha >= 1) { buf[k] = col[0]; buf[k + 1] = col[1]; buf[k + 2] = col[2]; } else { buf[k] += (col[0] - buf[k]) * alpha; buf[k + 1] += (col[1] - buf[k + 1]) * alpha; buf[k + 2] += (col[2] - buf[k + 2]) * alpha; }
    }
  }
  function fillCircle(buf, W, H, cx, cy, r, col, alpha = 1) {
    const pts = []; for (let i = 0; i < 20; i++) pts.push([cx + r * Math.cos(i * Math.PI / 10), cy + r * Math.sin(i * Math.PI / 10)]);
    fillPoly(buf, W, H, pts, col, alpha);
  }
  // a rounded square sticker: corners cut off
  const rounded = (c, a, b, h, cut) => { const P = (s, t) => [c[0] + s * a[0] + t * b[0], c[1] + s * a[1] + t * b[1], c[2] + s * a[2] + t * b[2]], k = h * (1 - cut); return [P(-k, -h), P(k, -h), P(h, -k), P(h, k), P(k, h), P(-k, h), P(-h, k), P(-h, -k)]; };

  // Level presets, from easy to hard. Every number is a range picked at random per picture.
  const LEVELS = {
    1: { name: 'flat, straight on, plain background', tilt: 0, roll: 0, size: [0.55, 0.6], bg: 'plain', light: 0, cast: 0, glare: 0, noise: 2, blur: 0, fingers: 0, faceLight: 0 },
    2: { name: 'turned any angle, tilted up to 25 degrees, smaller', tilt: 25, roll: 180, size: [0.35, 0.6], bg: 'plain', light: 0.15, cast: 0, glare: 0, noise: 3, blur: 0, fingers: 0, faceLight: 0.15 },
    3: { name: '+ cluttered colourful background, side faces showing', tilt: 30, roll: 180, size: [0.3, 0.55], bg: 'clutter', light: 0.25, cast: 0.05, glare: 0, noise: 4, blur: 1, fingers: 0, faceLight: 0.2 },
    4: { name: '+ uneven light, colour casts (warm/cool lamps)', tilt: 30, roll: 180, size: [0.3, 0.55], bg: 'clutter', light: 0.5, cast: 0.18, glare: 0, noise: 5, blur: 1, fingers: 0, faceLight: 0.3 },
    5: { name: '+ glare spots, fingers on the edges, blur, more noise', tilt: 35, roll: 180, size: [0.28, 0.55], bg: 'clutter', light: 0.5, cast: 0.18, glare: 2, noise: 7, blur: 1, fingers: 2, faceLight: 0.3 },
    6: { name: 'extreme: small (20-30% of frame), 40 degree tilt, dim + strong cast', tilt: 40, roll: 180, size: [0.2, 0.3], bg: 'clutter', light: 0.6, cast: 0.25, glare: 2, noise: 9, blur: 1, fingers: 2, faceLight: 0.4, dim: 0.5 },
    7: { name: 'torture: as 6 plus strong blur, heavy noise, very strong cast, red-ish orange, yellowed white, 45 degree tilt', tilt: 45, roll: 180, size: [0.2, 0.35], bg: 'clutter', light: 0.6, cast: 0.35, glare: 3, noise: 12, blur: 2, fingers: 3, faceLight: 0.45, dim: 0.45, lookalike: true },
  };

  // st: the cube (54 letters), scheme: letter -> colour name, face: the side to show. Returns an image {data,width,height} and what is true.
  function render(st, scheme, face, opts) {
    const o = Object.assign({ W: 640, H: 480, level: 1, seed: 1, stickerless: false, spin: 0 }, opts);
    const L = LEVELS[o.level], r = rng(o.seed), U = (a, b) => a + (b - a) * r();
    // o.n: cube size (3 by default). For other sizes the cube is in ScanCube's sticker order.
    const N = o.n || 3, sc = 3 / N, GM = N === 3 ? { GRID: M.GRID, P: (i) => M.LOCS[i].p } : (() => { const md = root.ScanCube.model(N); return { GRID: md.GRID, P: (i) => md.stickers[i].p }; })();
    const SS = 2, W = o.W * SS, H = o.H * SS, buf = new Float32Array(W * H * 3);
    // per-cube colour variety
    const pal = {}; for (const k in BASE) pal[k] = BASE[k].map((v) => Math.max(0, Math.min(255, v + gauss(r) * 8)));
    if (L.lookalike) { pal.orange = [228, 70, 22].map((v) => v + gauss(r) * 8); pal.white = [228, 222, 180].map((v) => v + gauss(r) * 8); pal.red = [180, 30, 34].map((v) => v + gauss(r) * 8); }
    // background
    const bgc = [U(60, 200), U(60, 200), U(60, 200)];
    for (let i = 0; i < W * H; i++) { buf[i * 3] = bgc[0]; buf[i * 3 + 1] = bgc[1]; buf[i * 3 + 2] = bgc[2]; }
    if (L.bg === 'clutter') {
      const cols = Object.values(BASE);
      for (let k = 0; k < 40; k++) {
        const col = r() < 0.4 ? cols[Math.floor(r() * 6)].map((v) => v * U(0.6, 1)) : [U(0, 255), U(0, 255), U(0, 255)];
        const cx = U(0, W), cy = U(0, H), s = U(10, 160) * SS;
        if (r() < 0.5) fillCircle(buf, W, H, cx, cy, s / 2, col);
        else { const a = U(0, Math.PI), w = s, h = U(0.2, 1.2) * s, ca = Math.cos(a), sa = Math.sin(a); fillPoly(buf, W, H, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [cx + (x * ca - y * sa) / 2, cy + (x * sa + y * ca) / 2]), col); }
      }
      for (let k = 0; k < 6; k++) { // small coloured squares, like other objects or a grid pattern on the table
        const col = cols[Math.floor(r() * 6)], cx = U(0, W), cy = U(0, H), s = U(10, 30) * SS;
        fillPoly(buf, W, H, [[cx, cy], [cx + s, cy], [cx + s, cy + s], [cx, cy + s]], col);
      }
    }
    // cube pose: face towards camera, then spin, tilt and offset
    const [ty, tp] = TOWARD[face];
    const tilt = L.tilt * Math.PI / 180, yaw = U(-tilt, tilt), pitch = U(-tilt, tilt), roll = (L.roll ? U(-Math.PI, Math.PI) : 0) + o.spin * Math.PI / 2;
    const Mface = (face === 'U' || face === 'D') ? rotMat(0, tp, 0) : rotMat(ty, 0, 0); // bring that side to +z
    const Mview = rotMat(yaw, pitch, roll);
    const R = (v) => apply(Mview, apply(Mface, v));
    const size = U(L.size[0], L.size[1]), dist = 12, f = size * Math.min(W, H) * dist / 3.2; // face width about size * frame height
    const off = [U(-0.25, 0.25) * W * (1 - size), U(-0.25, 0.25) * H * (1 - size)];
    const proj = (p) => { const q = R(p); const z = dist - q[2]; return [W / 2 + off[0] + f * q[0] / z, H / 2 + off[1] - f * q[1] / z, z]; };
    const lightDir = (() => { const v = [U(-1, 1), U(0, 1), 1]; const l = Math.hypot(...v); return v.map((x) => x / l); })();
    const cast = [1 + U(-L.cast, L.cast), 1 + U(-L.cast, L.cast) * 0.5, 1 + U(-L.cast, L.cast)];
    const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const faces = [];
    'RLUDFB'.split('').forEach((fl, d) => {
      const n = DIRS[d], nr = R(n);
      if (nr[2] < 0.05) return; // facing away
      faces.push({ fl, d, n, nr, depth: -nr[2] });
    });
    faces.sort((a, b) => a.depth - b.depth);
    const body = o.stickerless ? null : [18, 18, 20];
    for (const fc of faces) {
      const shade = Math.max(0.35, 1 - L.faceLight + L.faceLight * Math.max(0, fc.nr[0] * lightDir[0] + fc.nr[1] * lightDir[1] + fc.nr[2] * lightDir[2]) * 1.3) * (L.dim ? U(L.dim, 1) : 1);
      const n = fc.n, a = DIRS.find((v) => Math.abs(v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) === 0), b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
      const cen = n.map((v) => v * 1.5);
      const quad = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([s, t]) => proj(cen.map((v, k) => v + s * a[k] + t * b[k])));
      fillPoly(buf, W, H, quad, (body || [40, 40, 42]).map((v) => v * shade));
      GM.GRID[fc.fl].forEach((li) => {
        const p = GM.P(li), c = p.map((v, k) => (n[k] ? 1.5 * n[k] : v * sc));
        const pts = rounded(c, a, b, (o.stickerless ? 0.485 : 0.43) * sc, o.stickerless ? 0.12 : 0.18).map(proj);
        const col = pal[scheme[st[li]]].map((v, k) => v * shade * cast[k]);
        fillPoly(buf, W, H, pts, col);
      });
    }
    // fingers holding the cube: skin-coloured rounded bars over the face's edge
    const front = faces[faces.length - 1];
    for (let k = 0; k < L.fingers; k++) {
      if (r() < 0.4) continue;
      const n = front.n, a = DIRS.find((v) => Math.abs(v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) === 0), b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
      const side = Math.floor(r() * 4), along = U(-1.2, 1.2), depth = U(0.35, 0.8), wdt = U(0.3, 0.45), cen = n.map((v) => v * 1.55);
      const at = (s, t) => proj(cen.map((v, q) => v + s * a[q] + t * b[q]));
      const pts = side === 0 ? [[-1.9, along - wdt], [-1.5 + depth, along - wdt], [-1.5 + depth, along + wdt], [-1.9, along + wdt]]
        : side === 1 ? [[1.9, along - wdt], [1.5 - depth, along - wdt], [1.5 - depth, along + wdt], [1.9, along + wdt]]
          : side === 2 ? [[along - wdt, -1.9], [along - wdt, -1.5 + depth], [along + wdt, -1.5 + depth], [along + wdt, -1.9]]
            : [[along - wdt, 1.9], [along - wdt, 1.5 - depth], [along + wdt, 1.5 - depth], [along + wdt, 1.9]];
      fillPoly(buf, W, H, pts.map(([s, t]) => at(s, t)), [U(170, 230), U(120, 170), U(95, 140)]);
    }
    // glare: soft bright spots on the front face
    for (let k = 0; k < L.glare; k++) {
      if (r() < 0.3) continue;
      const fq = front.n, cen = fq.map((v) => v * 1.5), a = DIRS.find((v) => Math.abs(v[0] * fq[0] + v[1] * fq[1] + v[2] * fq[2]) === 0), b = [fq[1] * a[2] - fq[2] * a[1], fq[2] * a[0] - fq[0] * a[2], fq[0] * a[1] - fq[1] * a[0]];
      const s = U(-1.3, 1.3), t = U(-1.3, 1.3), p = proj(cen.map((v, q) => v + s * a[q] + t * b[q])), rad = U(0.15, 0.35) * f / dist, strength = U(0.5, 0.95);
      for (let y = Math.max(0, Math.floor(p[1] - 2 * rad)); y < Math.min(H, p[1] + 2 * rad); y++) for (let x = Math.max(0, Math.floor(p[0] - 2 * rad)); x < Math.min(W, p[0] + 2 * rad); x++) {
        const d2 = ((x - p[0]) ** 2 + (y - p[1]) ** 2) / (rad * rad), w = strength * Math.exp(-d2 * 1.5), i = (y * W + x) * 3;
        for (let c = 0; c < 3; c++) buf[i + c] += (255 - buf[i + c]) * w;
      }
    }
    // uneven light across the picture
    const gx = U(-L.light, L.light), gy = U(-L.light, L.light);
    // downsample, blur, noise
    const w = o.W, h = o.H, out = new Uint8ClampedArray(w * h * 4);
    const tmp = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = [0, 0, 0];
      for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) { const i = ((y * SS + dy) * W + x * SS + dx) * 3; s[0] += buf[i]; s[1] += buf[i + 1]; s[2] += buf[i + 2]; }
      const lightK = 1 + gx * (x / w - 0.5) * 2 + gy * (y / h - 0.5) * 2;
      for (let c = 0; c < 3; c++) tmp[(y * w + x) * 3 + c] = s[c] / (SS * SS) * lightK;
    }
    const br = L.blur;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = [0, 0, 0]; let n = 0;
      for (let dy = -br; dy <= br; dy++) for (let dx = -br; dx <= br; dx++) { const yy = Math.min(h - 1, Math.max(0, y + dy)), xx = Math.min(w - 1, Math.max(0, x + dx)), i = (yy * w + xx) * 3; s[0] += tmp[i]; s[1] += tmp[i + 1]; s[2] += tmp[i + 2]; n++; }
      const j = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) out[j + c] = s[c] / n + gauss(r) * L.noise;
      out[j + 3] = 255;
    }
    const tcells = GM.GRID[face].map((li) => { const n = DIRS['RLUDFB'.indexOf(face)], p = GM.P(li), q = proj(p.map((v, k) => (n[k] ? 1.5 * n[k] : v * sc))); return [q[0] / SS, q[1] / SS]; });
    return { data: out, width: w, height: h, truth: { face, colours: GM.GRID[face].map((i) => scheme[st[i]]), cells: tcells } };
  }

  const api = { render, LEVELS, BASE, rng, _h: { fillPoly, fillCircle, gauss, rotMat, apply } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Synth = api;
})(typeof window !== 'undefined' ? window : globalThis);

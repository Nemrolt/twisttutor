// Test pictures of a Pyraminx, Skewb or Megaminx without a camera: the puzzle's sticker model from puzzles.js drawn in
// perspective with one side towards the camera, at the same difficulty levels as the cube pictures (scan-synth.js).
(function (root) {
  'use strict';
  const Sy = root.Synth || require('./scan-synth.js'), { fillPoly, fillCircle, gauss, rotMat, apply } = Sy._h, LEVELS = Sy.LEVELS;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => mul(a, 1 / Math.sqrt(dot(a, a))), mid = (p) => mul(p.reduce(add), 1 / p.length);
  // the site's colours as a camera tends to record them
  const CAM = {
    '#f4f4f4': [228, 230, 226], '#ffd500': [242, 212, 30], '#1faa4b': [16, 160, 72], '#1565d8': [10, 72, 196], '#d92b2b': [196, 22, 36], '#ff8a1c': [250, 104, 14],
    '#8e44c9': [120, 50, 170], '#9aa0ac': [130, 134, 142], '#8fd16a': [130, 210, 80], '#f48fb1': [240, 120, 160], '#fff3b0': [240, 228, 160], '#7ec8ff': [100, 180, 245],
  };
  const SITE_COLOURS = Object.keys(CAM);

  // st: colour (site hex) per sticker in model order. face: which side faces the camera. o: { level, seed, stickerless, W, H }
  function render(name, st, face, opts) {
    const o = Object.assign({ W: 640, H: 480, level: 1, seed: 1, stickerless: false, spin: 0 }, opts);
    const L = LEVELS[o.level], r = Sy.rng(o.seed), U = (a, b) => a + (b - a) * r();
    const Mo = root.ScanPuz.model(name), SS = 2, W = o.W * SS, H = o.H * SS, buf = new Float32Array(W * H * 3);
    const pal = {}; for (const k in CAM) pal[k] = CAM[k].map((v) => Math.max(0, Math.min(255, v + gauss(r) * 8)));
    if (L.lookalike) { pal['#ff8a1c'] = [228, 70, 22].map((v) => v + gauss(r) * 8); pal['#f4f4f4'] = [228, 222, 180].map((v) => v + gauss(r) * 8); pal['#d92b2b'] = [180, 30, 34].map((v) => v + gauss(r) * 8); }
    const bgc = [U(60, 200), U(60, 200), U(60, 200)];
    for (let i = 0; i < W * H; i++) { buf[i * 3] = bgc[0]; buf[i * 3 + 1] = bgc[1]; buf[i * 3 + 2] = bgc[2]; }
    if (L.bg === 'clutter') {
      const cols = Object.values(CAM).slice(0, 6);
      for (let k = 0; k < 40; k++) {
        const col = r() < 0.4 ? cols[Math.floor(r() * 6)].map((v) => v * U(0.6, 1)) : [U(0, 255), U(0, 255), U(0, 255)];
        const cx = U(0, W), cy = U(0, H), s = U(10, 160) * SS;
        if (r() < 0.5) fillCircle(buf, W, H, cx, cy, s / 2, col);
        else { const a = U(0, Math.PI), w = s, h = U(0.2, 1.2) * s, ca = Math.cos(a), sa = Math.sin(a); fillPoly(buf, W, H, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [cx + (x * ca - y * sa) / 2, cy + (x * sa + y * ca) / 2]), col); }
      }
      for (let k = 0; k < 6; k++) { // small coloured triangles and squares, like other objects on the table
        const col = cols[Math.floor(r() * 6)], cx = U(0, W), cy = U(0, H), s = U(10, 30) * SS;
        fillPoly(buf, W, H, r() < 0.5 ? [[cx, cy], [cx + s, cy], [cx + s, cy + s], [cx, cy + s]] : [[cx, cy], [cx + s, cy], [cx + s / 2, cy + s * 0.87]], col);
      }
    }
    // pose: the side's outline vertex 0 points along +x before the spin, its normal towards the camera
    const F = Mo.faces[face], n = F.n, u = unit(sub(root.Puzzles.start(name, [], '', false).faces[face][0], F.o)), v = cross(n, u);
    const Mface = [u[0], u[1], u[2], v[0], v[1], v[2], n[0], n[1], n[2]];
    const tilt = L.tilt * Math.PI / 180, roll = (L.roll ? U(-Math.PI, Math.PI) : 0) + o.spin * 2 * Math.PI / Mo.m;
    const Mview = rotMat(U(-tilt, tilt), U(-tilt, tilt), roll), R = (p) => apply(Mview, apply(Mface, p));
    const size = U(L.size[0], L.size[1]), dist = 8 * F.R, f = size * Math.min(W, H) * dist / (2 * F.R * 1.07);
    const off = [U(-0.25, 0.25) * W * (1 - size), U(-0.25, 0.25) * H * (1 - size)];
    const proj = (p) => { const q = R(p); const z = dist - q[2]; return [W / 2 + off[0] + f * q[0] / z, H / 2 + off[1] - f * q[1] / z, z]; };
    const lightDir = unit([U(-1, 1), U(0, 1), 1]);
    const cast = [1 + U(-L.cast, L.cast), 1 + U(-L.cast, L.cast) * 0.5, 1 + U(-L.cast, L.cast)];
    const base = root.Puzzles.start(name, [], '', false);
    const vis = Mo.faces.map((fc, i) => ({ fc, i, nr: apply(Mview, apply(Mface, fc.n)) })).filter((x) => x.nr[2] > 0.05).sort((a, b) => a.nr[2] - b.nr[2]);
    for (const { fc, i, nr } of vis) {
      const shade = Math.max(0.35, 1 - L.faceLight + L.faceLight * Math.max(0, dot(nr, lightDir)) * 1.3) * (L.dim ? U(L.dim, 1) : 1);
      fillPoly(buf, W, H, base.faces[i].map(proj), (o.stickerless ? [40, 40, 42] : [18, 18, 20]).map((x) => x * shade));
      for (const si of fc.idx) {
        const P = base.st[si].p, c = mid(P), k = o.stickerless ? 0.9 : 0.78;
        const pts = P.map((p) => add(c, mul(sub(p, c), k)));
        const col = pal[st[si]].map((x, ch) => x * shade * cast[ch]);
        fillPoly(buf, W, H, pts.map(proj), col);
      }
    }
    // glare and fingers, as big against the side as on the cube pictures (there the side's half width is 1.5)
    const front = Mo.faces[face], rin = F.R * Math.cos(Math.PI / Mo.m);
    for (let k = 0; k < L.glare; k++) {
      if (r() < 0.3) continue;
      const pick = front.idx[Math.floor(r() * front.idx.length)], p = proj(mid(base.st[pick].p)), rad = U(0.15, 0.35) * f / dist * rin / 1.5, strength = U(0.5, 0.95);
      for (let y = Math.max(0, Math.floor(p[1] - 2 * rad)); y < Math.min(H, p[1] + 2 * rad); y++) for (let x = Math.max(0, Math.floor(p[0] - 2 * rad)); x < Math.min(W, p[0] + 2 * rad); x++) {
        const d2 = ((x - p[0]) ** 2 + (y - p[1]) ** 2) / (rad * rad), w = strength * Math.exp(-d2 * 1.5), i = (y * W + x) * 3;
        for (let c = 0; c < 3; c++) buf[i + c] += (255 - buf[i + c]) * w;
      }
    }
    // fingers: skin-coloured bars over the front side's edge
    for (let k = 0; k < L.fingers; k++) {
      if (r() < 0.4) continue;
      const ol = base.faces[face], e = Math.floor(r() * ol.length), a = ol[e], b = ol[(e + 1) % ol.length], t = U(0.2, 0.8), p = add(a, mul(sub(b, a), t));
      const inward = unit(sub(F.o, p)), along = unit(sub(b, a)), wdt = U(0.3, 0.45) / 1.5 * rin, dep = U(0.35, 0.8) / 1.5 * rin;
      const q = (s, w) => add(add(add(p, mul(n, 0.02)), mul(inward, s)), mul(along, w));
      fillPoly(buf, W, H, [q(-0.15, -wdt), q(dep, -wdt), q(dep, wdt), q(-0.15, wdt)].map(proj), [U(170, 230), U(120, 170), U(95, 140)]);
    }
    const gx = U(-L.light, L.light), gy = U(-L.light, L.light), w = o.W, h = o.H, out = new Uint8ClampedArray(w * h * 4), tmp = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = [0, 0, 0];
      for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) { const i = ((y * SS + dy) * W + x * SS + dx) * 3; s[0] += buf[i]; s[1] += buf[i + 1]; s[2] += buf[i + 2]; }
      const lightK = 1 + gx * (x / w - 0.5) * 2 + gy * (y / h - 0.5) * 2;
      for (let c = 0; c < 3; c++) tmp[(y * w + x) * 3 + c] = s[c] / (SS * SS) * lightK;
    }
    const br = L.blur;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = [0, 0, 0]; let cnt = 0;
      for (let dy = -br; dy <= br; dy++) for (let dx = -br; dx <= br; dx++) { const yy = Math.min(h - 1, Math.max(0, y + dy)), xx = Math.min(w - 1, Math.max(0, x + dx)), i = (yy * w + xx) * 3; s[0] += tmp[i]; s[1] += tmp[i + 1]; s[2] += tmp[i + 2]; cnt++; }
      const j = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) out[j + c] = s[c] / cnt + gauss(r) * L.noise;
      out[j + 3] = 255;
    }
    // what is true: the layout places (as the scan numbers them, turned as drawn) and their colours
    const map0 = Mo.faceMap[face][0], cells = map0.map((si) => { const q = proj(mid(base.st[si].p)); return [q[0] / SS, q[1] / SS]; });
    const others = vis.filter((x) => x.i !== face).map((x) => ({ face: x.i, cells: Mo.faceMap[x.i][0].map((si) => { const q = proj(mid(base.st[si].p)); return [q[0] / SS, q[1] / SS]; }) })); // other sides in view
    return { data: out, width: w, height: h, truth: { face, colours: map0.map((si) => st[si]), cells, stickers: map0, others } };
  }

  // a scrambled puzzle: colours per sticker (site hex), from random moves
  function randomPuzzle(name, rnd) {
    const Z = root.Puzzles, moves = name === 'Pyraminx' ? ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b'] : name === 'Skewb' ? ['R', 'U', 'L', 'B'] : ['R++', 'R--', 'D++', 'D--', 'U', "U'"];
    const m = Z.start(name, [], '', false), len = name === 'Megaminx' ? 70 : 25;
    for (let i = 0; i < len; i++) { const t = moves[Math.floor(rnd() * moves.length)] + (name !== 'Megaminx' && rnd() < 0.5 ? "'" : ''); Z.parse(name, t).forEach((mv) => Z.applyMove(m, mv)); }
    const home = Z.start(name, [], '', false).st.map((x) => mid(x.p)), out = new Array(home.length); // a move moves the stickers: read the colour now at each place
    for (const x of m.st) { const c = mid(x.p); out[home.findIndex((h) => Math.abs(h[0] - c[0]) + Math.abs(h[1] - c[1]) + Math.abs(h[2] - c[2]) < 1e-6)] = x.c; }
    return out;
  }

  const api = { render, randomPuzzle, CAM, SITE_COLOURS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PuzSynth = api;
})(typeof window !== 'undefined' ? window : globalThis);

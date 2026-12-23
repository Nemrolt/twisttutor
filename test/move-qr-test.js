// Tests for the QR picture of "Move my progress" (move.js). Run from the project folder:  node test/move-qr-test.js
// The picture is drawn by our own code, so this test reads it back with a reader written separately from the QR standard:
// 1. Known reference values: the check bytes of the standard's "HELLO WORLD" example, the 8 format words of level M, the version words 7 to 9.
// 2. Every picture has the three corner squares, the timing lines, the alignment squares and the dark module in their places.
// 3. Read back: format word (both copies), unmask, zigzag, blocks, zero error syndromes in every block, mode, length, and the same text.
// 4. Sizes: the move link fits a small picture; 180 bytes fit, 181 do not (null, no broken picture).
const dir = process.cwd();
global.window = globalThis;
require(dir + '/move.js');
const M = globalThis.Move;
let checks = 0, bad = 0;
const check = (cond, m) => { checks++; if (!cond) { bad++; if (bad <= 40) console.log('PROBLEM ' + m); } };
// ---- 1
const hello = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
check(M.qrCheckBytes(hello, 10).join(',') === '196,35,39,119,235,215,231,226,93,23', "check bytes of the standard's example");
const FORMAT_M = ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'];
const VERSION = { 7: 0x07C94, 8: 0x085BC, 9: 0x09A99 };
// ---- the reader (its own tables, written from the standard)
const R_EC = { 1: 10, 2: 16, 3: 26, 4: 18, 5: 24, 6: 16, 7: 18, 8: 22, 9: 22 };
const R_BLOCKS = { 1: [16], 2: [28], 3: [44], 4: [32, 32], 5: [43, 43], 6: [27, 27, 27, 27], 7: [31, 31, 31, 31], 8: [38, 38, 39, 39], 9: [36, 36, 36, 37, 37] };
const R_ALIGN = { 1: [], 2: [18], 3: [22], 4: [26], 5: [30], 6: [34], 7: [22, 38], 8: [24, 42], 9: [26, 46] };
const gexp = [], glog = [];
for (let i = 0, x = 1; i < 255; i++) { gexp[i] = x; glog[x] = i; x *= 2; if (x > 255) x ^= 285; }
const gmul = (a, b) => (a === 0 || b === 0 ? 0 : gexp[(glog[a] + glog[b]) % 255]);
const R_MASK = [(i, j) => (i + j) % 2 === 0, (i) => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0, (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0,
  (i, j) => (i * j) % 2 + (i * j) % 3 === 0, (i, j) => ((i * j) % 2 + (i * j) % 3) % 2 === 0, (i, j) => ((i + j) % 2 + (i * j) % 3) % 2 === 0]; // i = row, j = column
function read(q, name) {
  const n = q.size, v = (n - 17) / 4, at = (row, col) => (q.dark(col, row) ? 1 : 0);
  check(Number.isInteger(v) && v >= 1 && v <= 9 && v === q.version, name + ': size fits a version');
  // 2: fixed patterns
  const FINDER = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111'];
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    let ok = true;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (at(r0 + r, c0 + c) !== +FINDER[r][c]) ok = false;
    for (let k = -1; k <= 7; k++) for (const [r, c] of [[r0 - 1, c0 + k], [r0 + 7, c0 + k], [r0 + k, c0 - 1], [r0 + k, c0 + 7]]) if (r >= 0 && c >= 0 && r < n && c < n && at(r, c) !== 0) ok = false;
    check(ok, name + ': corner square with its white frame at ' + r0 + ',' + c0);
  }
  let timing = true;
  for (let k = 8; k < n - 8; k++) if (at(6, k) !== (k % 2 === 0 ? 1 : 0) || at(k, 6) !== (k % 2 === 0 ? 1 : 0)) timing = false;
  check(timing, name + ': timing lines');
  check(at(n - 8, 8) === 1, name + ': dark module');
  const centres = [6].concat(R_ALIGN[v]), isFn = Array.from({ length: n }, () => new Array(n).fill(false));
  for (const r of centres) for (const c of centres) {
    if ((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6)) continue;
    let ok = true;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { isFn[r + dr][c + dc] = true; if (at(r + dr, c + dc) !== (Math.max(Math.abs(dr), Math.abs(dc)) === 1 ? 0 : 1)) ok = false; }
    check(ok, name + ': alignment square at ' + r + ',' + c);
  }
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) isFn[r][c] = true;
  for (let r = 0; r < 9; r++) for (let c = n - 8; c < n; c++) { isFn[r][c] = true; isFn[c][r] = true; }
  for (let k = 0; k < n; k++) { isFn[6][k] = true; isFn[k][6] = true; }
  if (v >= 7) {
    for (let r = 0; r < 6; r++) for (let c = n - 11; c < n - 8; c++) { isFn[r][c] = true; isFn[c][r] = true; }
    let w1 = 0, w2 = 0;
    for (let i = 17; i >= 0; i--) { w1 = w1 * 2 + at(Math.floor(i / 3), n - 11 + i % 3); w2 = w2 * 2 + at(n - 11 + i % 3, Math.floor(i / 3)); }
    check(w1 === VERSION[v] && w2 === VERSION[v], name + ': both version words are the standard\'s word for version ' + v);
  }
  // 3: format word, both copies
  const c1 = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]; // most significant bit first: (row, col)
  const c2 = [[n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8], [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1]];
  const f1 = c1.map(([r, c]) => at(r, c)).join(''), f2 = c2.map(([r, c]) => at(r, c)).join('');
  const mask = FORMAT_M.indexOf(f1);
  check(mask >= 0 && f1 === f2, name + ': the format word is a level-M word of the standard, twice the same (' + f1 + ' / ' + f2 + ')');
  check(mask === q.mask, name + ': the format word names the mask that was used');
  if (mask < 0) return null;
  // unmask and read the zigzag
  const bits = [];
  let up = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let k = 0; k < n; k++) { const row = up ? n - 1 - k : k; for (const c of [col, col - 1]) if (!isFn[row][c]) bits.push(at(row, c) ^ (R_MASK[mask](row, c) ? 1 : 0)); }
    up = !up;
  }
  const sizes = R_BLOCKS[v], ec = R_EC[v], total = sizes.reduce((a, b) => a + b, 0) + ec * sizes.length;
  check(bits.length >= total * 8 && bits.length < total * 8 + 8, name + ': the picture has room for exactly its ' + total + ' codewords (' + bits.length + ' bits)');
  const words = [];
  for (let i = 0; i < total; i++) words.push(parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
  const blocks = sizes.map(() => []);
  let p = 0;
  for (let i = 0; i < Math.max(...sizes); i++) sizes.forEach((s, b) => { if (i < s) blocks[b].push(words[p++]); });
  for (let i = 0; i < ec; i++) sizes.forEach((s, b) => { blocks[b].push(words[p++]); });
  blocks.forEach((blk, b) => {
    let clean = true;
    for (let s = 0; s < ec; s++) { let val = 0; for (const w of blk) val = gmul(val, gexp[s]) ^ w; if (val !== 0) clean = false; }
    check(clean, name + ': block ' + (b + 1) + ' has no error (all syndromes zero)');
  });
  const data = [].concat(...blocks.map((blk, b) => blk.slice(0, sizes[b]))), dbits = data.map((w) => w.toString(2).padStart(8, '0')).join('');
  check(dbits.slice(0, 4) === '0100', name + ': byte mode');
  const len = parseInt(dbits.slice(4, 12), 2), out = [];
  for (let i = 0; i < len; i++) out.push(parseInt(dbits.slice(12 + i * 8, 20 + i * 8), 2));
  return Buffer.from(out).toString('utf8');
}
// ---- 3, 4
const link = 'https://twistmentor.com/#mv=q83vEjRWeJCrze8SNFZ4kA.' + 'dGhpcy1pcy1hLXRlc3Qta2V5LW9mLTMyLWJ5dGVzISE'.slice(0, 43);
const texts = { hello: 'hello', link, unicode: 'Würfel ✓ 魔方 🧩', 'v1 full': 'x'.repeat(14), 'v2 start': 'x'.repeat(15), 'v9 full': 'y'.repeat(180) };
for (let v = 1; v <= 9; v++) texts['version ' + v] = Array.from({ length: [14, 26, 42, 62, 84, 106, 122, 152, 180][v - 1] }, (_, i) => String.fromCharCode(33 + (i * 7 + v) % 90)).join('');
for (const name of Object.keys(texts)) {
  const q = M.qr(texts[name]);
  check(!!q, name + ': a picture is made');
  if (!q) continue;
  check(read(q, name) === texts[name], name + ': read back, it is the same text');
}
for (let v = 1; v <= 9; v++) check(M.qr(texts['version ' + v]).version === v, 'the test covers version ' + v);
check(M.qr(link).size <= 45, 'the move link fits a picture of at most 45 x 45 squares (' + M.qr(link).size + ')');
check(M.qr('z'.repeat(181)) === null && M.qr('z'.repeat(5000)) === null, 'a text that is too long gives no picture');
const seenMasks = new Set();
for (let i = 0; i < 60; i++) { const t = 'https://twistmentor.com/#mv=' + i + '-' + (i * 7919 % 1000) + 'abcdefghijklmnopqrstuvwxyz'.slice(i % 20); const q = M.qr(t); seenMasks.add(q.mask); if (read(q, 'link ' + i) !== t) check(false, 'link ' + i + ' read back'); }
check(seenMasks.size >= 3, 'different masks are used and all read back (' + [...seenMasks].sort().join(' ') + ')');
console.log((bad ? bad + ' problem(s)' : '0 problems') + ' in ' + checks + ' checks (move: QR picture)');
process.exit(bad ? 1 : 0);

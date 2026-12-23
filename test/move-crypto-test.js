// Tests for "Move my progress": the short code, packing and encryption (move.js). Run from the project folder:  node test/move-crypto-test.js
// 1. A profile that is locked comes back exactly, through the link (QR) and through the typed code.
// 2. A wrong key, a wrong code or changed bytes are refused (null), never half-read.
// 3. The code: 8 signs of an alphabet without look-alikes; typed in any case, with or without dash and spaces; all signs come up.
// 4. Packing: a small hostile entry that unpacks to something huge is stopped at the cap.
// 5. A profile that is too big is sent without the scramble text of old solves and says so; the times stay.
// 6. What leaves the device shows nothing of the profile, and the server names (a, b) do not give away the keys.
const dir = process.cwd(), zlib = require('zlib');
global.window = globalThis;
require(dir + '/move.js');
const M = globalThis.Move;
let checks = 0, bad = 0;
const check = (cond, m) => { checks++; if (!cond) { bad++; if (bad <= 40) console.log('PROBLEM ' + m); } };
(async () => {
  const data = { 'tt-learn': JSON.stringify(['Step 1 · The white cross', 'Bước 2 · Góc trắng', '第3步']), 'tt-level': 'fast',
    'tt-times': JSON.stringify({ '3x3': { solves: [{ ms: 21000, p: 0, d: 300, sc: "R U F' secret-scramble" }], old: null, ss: [] } }) };
  check(M.canMove(), 'Web Crypto is there');
  const s = await M.seal(data, 'https://twistmentor.com');
  check(!s.error && s.blob instanceof Uint8Array && !s.trimmed, 'a profile is locked');
  // 1
  const link = M.readLink(s.link.slice(s.link.indexOf('#')));
  check(link && link.a === s.a && link.dk === s.dk, 'the link holds the entry name and the key after #');
  check(s.link.indexOf('#') === 'https://twistmentor.com/'.length && s.link.length < 110, 'the secret sits after # and the link is short enough for a small QR');
  const got = await M.open(s.blob, link.dk);
  check(got && JSON.stringify(got.data) === JSON.stringify(data) && Math.abs(got.saved - Date.now()) < 60000, 'through the link the profile comes back exactly');
  const viaCode = await M.openWrap(M.readCode(M.showCode(s.code).toLowerCase()), s.w);
  check(viaCode && viaCode.a === s.a && viaCode.dk === s.dk, 'the typed code leads to the same entry and key');
  check((await M.fromCode(s.code)).b === s.b, 'the same code gives the same server name');
  check(s.w.length <= 200 && /^[A-Za-z0-9_-]+$/.test(s.w) && /^[A-Za-z0-9_-]{22}$/.test(s.a) && /^[A-Za-z0-9_-]{43}$/.test(s.b), 'names and the small entry have the agreed form');
  // 2
  const other = await M.seal(data, '');
  check(await M.open(s.blob, other.dk) === null, 'a wrong key is refused');
  const bent = s.blob.slice(); bent[bent.length - 1] ^= 1;
  check(await M.open(bent, s.dk) === null, 'changed bytes are refused');
  const bent2 = s.blob.slice(); bent2[3] ^= 1;
  check(await M.open(bent2, s.dk) === null, 'a changed start is refused');
  check(await M.open(s.blob.slice(0, 20), s.dk) === null && await M.open(new Uint8Array(0), s.dk) === null && await M.open('text', s.dk) === null, 'a cut or empty entry is refused');
  check(await M.open(s.blob, 'short') === null && await M.open(s.blob, '!!!') === null, 'a key of the wrong form is refused');
  let wrong = s.code.slice(0, 7) + (s.code[7] === '2' ? '3' : '2');
  check(await M.openWrap(wrong, s.w) === null, 'a wrong code does not open the small entry');
  check((await M.fromCode(wrong)).b !== s.b, 'a wrong code asks the server for another name');
  check(await M.openWrap(s.code, s.w.slice(0, -2) + 'AA') === null && await M.openWrap(s.code, '$$') === null, 'a changed small entry is refused');
  for (const h of ['', '#mv=', '#mv=' + s.a, '#mv=' + s.a + '.' + s.dk + 'x', '#mv=' + s.a + '.' + s.dk.slice(1), '#duel?x', '#mv=<script>.' + s.dk]) check(M.readLink(h) === null, 'not a move link: ' + h.slice(0, 20));
  // 3
  check(M.ALPHA.length === 31 && !/[01OIL]/.test(M.ALPHA) && new Set(M.ALPHA).size === 31, 'the alphabet has 31 signs and no look-alikes');
  const seen = new Set(); let allOk = true;
  for (let i = 0; i < 400; i++) { const c = M.newCode(); if (c.length !== 8 || [...c].some((ch) => !M.ALPHA.includes(ch))) allOk = false; for (const ch of c) seen.add(ch); }
  check(allOk && seen.size === 31, 'codes have 8 signs of the alphabet, and every sign comes up');
  check(M.newCode() !== M.newCode(), 'two codes differ');
  check(M.showCode('K7QM3XRP') === 'K7QM-3XRP', 'shown as two groups of four');
  for (const t of ['K7QM-3XRP', 'k7qm3xrp', ' k7qm 3xrp ', 'K7QM–3XRP']) check(M.readCode(t) === 'K7QM3XRP', 'typed form is read: ' + t);
  for (const t of ['', 'K7QM-3XR', 'K7QM-3XRPP', 'K7QM-3XR0', 'K7QM-3XRO', 'K7QM-3XRI', 'K7QM-3XR1', 'K7QM-3XRL', '<script>', null, undefined]) check(M.readCode(t) === null, 'not a code: ' + t);
  // 4
  const text = await M.unpack(await M.pack('hello ✓ 你好'));
  check(text === 'hello ✓ 你好', 'packing and unpacking gives the same text');
  const bomb = Buffer.concat([Buffer.from([1]), zlib.gzipSync(Buffer.alloc(40e6, 97))]);
  check(bomb.length < 100000, 'the hostile entry is small (' + bomb.length + ' bytes)');
  const t0 = Date.now();
  check(await M.unpack(new Uint8Array(bomb)) === null, 'unpacking stops at the cap');
  check(Date.now() - t0 < 5000, 'and stops quickly');
  check(await M.unpack(new Uint8Array(bomb), 50e6) !== null, 'the same entry is read when the cap allows it (the cap is what stopped it)');
  check(await M.unpack(new Uint8Array([1, 2, 3, 4])) === null && await M.unpack(new Uint8Array([7, 1])) === null && await M.unpack(new Uint8Array(0)) === null, 'unreadable packed bytes are refused');
  check(await M.unpack(new Uint8Array([0, 0xff, 0xfe])) === null, 'bytes that are no text are refused');
  // 5
  const rnd = (n) => Math.floor(Math.random() * n), mv = () => 'RUFLDB'[rnd(6)] + ['', "'", '2'][rnd(3)];
  const bigTimes = { '3x3': { solves: Array.from({ length: 20000 }, (_, i) => ({ ms: 8000 + rnd(30000), p: 0, d: 1e12 - i * 60000, sc: Array.from({ length: 60 }, mv).join(' ') })), old: null, ss: [] } };
  const big = await M.seal({ 'tt-times': JSON.stringify(bigTimes) }, '');
  check(!big.error && big.trimmed && big.blob.length <= M.LIMIT, 'a profile that is too big is cut to fit (' + (big.blob ? big.blob.length : 0) + ' bytes)');
  const back = await M.open(big.blob, big.dk), bt = JSON.parse(back.data['tt-times'])['3x3'].solves;
  check(bt.length === 20000 && bt.every((x, i) => x.ms === bigTimes['3x3'].solves[i].ms && x.d === bigTimes['3x3'].solves[i].d), 'every time and date is still there');
  check(!!bt[0].sc && !bt[19999].sc, 'the newest solves keep their scramble, the oldest lose it');
  // 6
  const asText = Buffer.from(s.blob).toString('latin1') + s.w + s.a + s.b;
  check(!asText.includes('white cross') && !asText.includes('secret-scramble') && !asText.includes('tt-learn') && !asText.includes(s.code) && !asText.includes(s.dk), 'what goes to the server shows nothing of the profile, the code or the key');
  const again = await M.seal(data, '');
  check(again.a !== s.a && again.dk !== s.dk && again.code !== s.code && Buffer.compare(Buffer.from(again.blob), Buffer.from(s.blob)) !== 0, 'every move has fresh names, keys and bytes');
  console.log((bad ? bad + ' problem(s)' : '0 problems') + ' in ' + checks + ' checks (move: code, packing, encryption)');
  process.exit(bad ? 1 : 0);
})();

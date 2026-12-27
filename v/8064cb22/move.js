// "Move my progress": bring the saved progress of one device onto another, without an account.
// This file holds the parts that need no server: checking moved data, the merge rules, the short code, encryption and packing.
// Everything that arrives from another device is treated as hostile until it is checked: only known keys, only the known shapes,
// never a key like __proto__, free text cut to a sane length. Nothing is written by this file; app.js writes after the visitor said Yes.
(function (root) {
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const isStr = (v, max) => typeof v === 'string' && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const BAD_KEY = { __proto__: 1, constructor: 1, prototype: 1 };
  const dict = () => Object.create(null);
  const plain = (d) => { const o = {}; for (const k of Object.keys(d)) o[k] = d[k]; return o; };

  // ---------- the keys that may move, and how each is merged ----------
  const DEVICE = ['tt-lang', 'tt-theme', 'tt-cb', 'tt-region', 'tt-finder', 'tt-langhint', 'tt-app', 'tt-ready']; // this device keeps its own
  const SETTING = ['tt-level', 'tt-method', 'tt-learnpuz', 'tt-algpick', 'tt-tview', 'tt-puzzle', 'tt-playpuz', 'tt-playclock', 'tt-insp', 'tt-steps', 'tt-marks',
    'tt-first', 'tt-hint', 'tt-duelname']; // short plain text: the moved device's value wins
  const SETTING_JSON = ['tt-topt', 'tt-train', 'tt-print', 'tt-recent', 'tt-last']; // small JSON settings: the moved device's value wins
  const LISTS = ['tt-learn', 'tt-favs', 'tt-hints', 'tt-badges', 'tt-days'];
  const OTHER = ['tt-status', 'tt-srs', 'tt-own', 'tt-pairs', 'tt-times', 'tt-daily', 'tt-count', 'tt-xp', 'tt-freeze', 'tt-today', 'tt-quest', 'tt-duels', 'tt-guide'];
  const KEYS = [].concat(DEVICE, SETTING, SETTING_JSON, LISTS, OTHER);
  const MAX_TEXT = 12e6; // one value, as text

  // true when the parsed value holds no dangerous key anywhere and is not absurdly deep
  function safeTree(v, depth) {
    if (depth > 8) return false;
    if (Array.isArray(v)) return v.every((x) => safeTree(x, depth + 1));
    if (isObj(v)) return Object.keys(v).every((k) => !BAD_KEY[k] && k.length <= 300 && safeTree(v[k], depth + 1));
    return v === null || typeof v === 'boolean' || isNum(v) || isStr(v, 2000);
  }
  const strList = (v, n, len) => Array.isArray(v) && v.length <= n && v.every((x) => isStr(x, len));
  const flat = (v, n) => isObj(v) && Object.keys(v).length <= n && Object.values(v).every((x) => x === null || typeof x === 'boolean' || isNum(x) || isStr(x, 300)
    || (Array.isArray(x) && x.length <= 60 && x.every((y) => y === null || typeof y === 'boolean' || isNum(y) || isStr(y, 300))));
  const cleanSolve = (x) => {
    if (!isObj(x) || !isNum(x.ms) || x.ms < 0 || x.ms > 864e5) return null;
    const o = { ms: Math.round(x.ms), p: x.p === 2 || x.p === 'dnf' ? x.p : 0, d: isNum(x.d) && x.d >= 0 ? x.d : 0 };
    if (isStr(x.sc, 1500) && x.sc) o.sc = x.sc;
    if (Array.isArray(x.s) && x.s.length <= 12 && x.s.every(isNum)) o.s = x.s.slice();
    return o;
  };
  // the tighter test for moved data, per key; returns the parsed, cleaned value or undefined (leave it out)
  const TIGHT = {
    'tt-learn': (v) => (strList(v, 2000, 300) ? v : undefined), 'tt-favs': (v) => (strList(v, 5000, 300) ? v : undefined), 'tt-hints': (v) => (strList(v, 500, 100) ? v : undefined),
    'tt-badges': (v) => (v === null || strList(v, 500, 100) ? v : undefined), 'tt-days': (v) => (Array.isArray(v) && v.length <= 800 && v.every((x) => typeof x === 'string' && DAY.test(x)) ? v : undefined),
    'tt-status': (v) => (isObj(v) && Object.keys(v).length <= 6000 && Object.values(v).every((x) => typeof x === 'string' && /^[a-z]{1,20}$/.test(x)) ? v : undefined),
    'tt-srs': (v) => {
      if (!isObj(v) || Object.keys(v).length > 6000) return undefined;
      const out = dict();
      for (const k of Object.keys(v)) {
        const e = v[k];
        if (isNum(e)) { out[k] = e; continue; }
        if (!isObj(e) || !isNum(e.box)) continue;
        const o = { box: Math.max(0, Math.min(5, Math.round(e.box))) };
        if (isNum(e.due)) o.due = e.due;
        if (Array.isArray(e.t) && e.t.every(isNum)) o.t = e.t.slice(-5);
        out[k] = o;
      }
      return plain(out);
    },
    'tt-own': (v) => (isObj(v) && Object.keys(v).length <= 6000 && Object.values(v).every((x) => strList(x, 20, 300)) ? v : undefined),
    'tt-pairs': (v) => (isObj(v) && Object.keys(v).length <= 2000 && Object.values(v).every((x) => isStr(x, 60)) ? v : undefined),
    'tt-times': (v) => {
      if (!isObj(v) || Object.keys(v).length > 40) return undefined;
      const out = dict();
      for (const puz of Object.keys(v)) {
        const r = v[puz];
        if (!isObj(r)) continue;
        let solves = null, old = null;
        if (Array.isArray(r.last) && r.last.every(isNum)) { // the first timer's format
          solves = r.last.map((ms) => ({ ms, p: 0, d: 0 }));
          old = isNum(r.best) && !r.last.includes(r.best) ? r.best : null;
        } else if (Array.isArray(r.solves)) { solves = r.solves; old = isNum(r.old) ? r.old : null; }
        if (!solves || solves.length > 20000) continue;
        const o = { solves: solves.map(cleanSolve).filter(Boolean), old };
        o.ss = Array.isArray(r.ss) && r.ss.length <= 2000 && r.ss.every(isNum) ? r.ss.slice() : isNum(r.from) ? [r.from] : [];
        out[puz] = o;
      }
      return plain(out);
    },
    'tt-daily': (v) => (isObj(v) && Object.keys(v).length <= 4000 && Object.keys(v).every((k) => DAY.test(k) && isNum(v[k])) ? v : undefined),
    'tt-count': (v) => (isObj(v) && Object.keys(v).length <= 20 && Object.values(v).every((x) => isNum(x) && x >= 0) ? v : undefined),
    'tt-xp': (v) => (isObj(v) && isNum(v.xp) && v.xp >= 0 ? { xp: v.xp } : undefined), // the level is worked out again on the device
    'tt-freeze': (v) => (isObj(v) && isNum(v.have) && Array.isArray(v.used) && v.used.length <= 60 && v.used.every((x) => typeof x === 'string' && DAY.test(x))
      ? { have: Math.max(0, Math.min(2, Math.round(v.have))), used: v.used } : undefined),
    'tt-today': (v) => (isObj(v) && typeof v.d === 'string' && (v.d === '' || DAY.test(v.d)) && isNum(v.n) ? { d: v.d, n: v.n } : undefined),
    'tt-quest': (v) => (isObj(v) && typeof v.d === 'string' && DAY.test(v.d) && Array.isArray(v.ids) && v.ids.length <= 5 && v.ids.every(isNum) && flat(v.base || {}, 20)
      && Array.isArray(v.done) && v.done.length === v.ids.length && v.done.every((x) => typeof x === 'boolean') ? { d: v.d, ids: v.ids, base: v.base || {}, done: v.done } : undefined),
    'tt-duels': (v) => (Array.isArray(v) && v.length <= 30 && v.every((x) => isObj(x) && isStr(x.id, 40) && x.id && Object.keys(x).length <= 12
      && Object.values(x).every((y) => isNum(y) || isStr(y, 4000))) ? v : undefined),
    'tt-guide': (v) => (flat(v, 60) ? v : undefined),
    'tt-topt': (v) => (flat(v, 60) ? v : undefined), 'tt-train': (v) => (flat(v, 30) ? v : undefined), 'tt-print': (v) => (flat(v, 60) ? v : undefined),
    'tt-recent': (v) => (Array.isArray(v) && v.length <= 6 && v.every((x) => Array.isArray(x) && x.length <= 3 && x.every((y) => y === null || isStr(y, 300))) ? v : undefined),
    'tt-last': (v) => (Array.isArray(v) && v.length <= 3 && v.every((y) => y === null || isStr(y, 300)) ? v : undefined),
  };

  // Check what came from another device (or a backup file): { key: text } -> { key: text } with only what is safe to keep.
  // clean: app.js cleanSaved (the shape check every saved value passes at the start). left: how many parts were refused.
  function checkData(data, clean) {
    const out = dict();
    let left = 0;
    if (!isObj(data)) return { data: {}, left: 0, ok: false };
    const names = Object.keys(data);
    for (const k of names) {
      const text = data[k];
      if (KEYS.indexOf(k) < 0 || typeof text !== 'string' || text.length > MAX_TEXT) { left++; continue; }
      if (DEVICE.indexOf(k) >= 0 || SETTING.indexOf(k) >= 0) { if (isStr(text, 60) && !/[<>&"'`\\]/.test(text)) out[k] = text; else left++; continue; }
      const c = clean ? clean(k, text) : text;
      let v;
      try { v = JSON.parse(c); } catch (e) { left++; continue; }
      if (c === null || !safeTree(v, 0)) { left++; continue; }
      const t = TIGHT[k] ? TIGHT[k](v) : undefined;
      if (t === undefined) { left++; continue; }
      out[k] = JSON.stringify(t);
    }
    return { data: plain(out), left, ok: names.length === 0 || Object.keys(out).length > 0 };
  }

  // ---------- the merge ----------
  const parse = (t) => { try { return t === undefined || t === null ? undefined : JSON.parse(t); } catch (e) { return undefined; } };
  const union = (a, b) => { const seen = new Set(), out = []; for (const x of [].concat(a || [], b || [])) if (!seen.has(x)) { seen.add(x); out.push(x); } return out; };
  const RANK = { learned: 2, learning: 1 };
  const solveKey = (s) => s.d + ':' + s.ms + ':' + s.p;
  const MERGE = {
    'tt-learn': union, 'tt-favs': union, 'tt-hints': union,
    'tt-badges': (a, b) => (a === null && b === null ? null : union(a, b)),
    'tt-days': (a, b) => union(a, b).sort().slice(-800),
    'tt-status': (a, b) => { const o = dict(); for (const s of [b, a]) for (const k of Object.keys(s)) if (!(k in o) || (RANK[s[k]] || 0) > (RANK[o[k]] || 0)) o[k] = s[k]; return plain(o); },
    'tt-srs': (a, b) => {
      const o = dict();
      for (const s of [a, b]) for (const k of Object.keys(s)) {
        const x = s[k], y = o[k];
        if (y === undefined) { o[k] = x; continue; }
        if (!isObj(x) || !isObj(y)) { if (isObj(x)) o[k] = x; continue; }
        if (x.box > y.box || (x.box === y.box && (x.due || 0) > (y.due || 0))) o[k] = x;
      }
      return plain(o);
    },
    'tt-own': (a, b) => { const o = dict(); for (const s of [a, b]) for (const k of Object.keys(s)) o[k] = union(o[k], s[k]).slice(0, 20); return plain(o); },
    'tt-pairs': (a, b) => { const o = dict(); for (const s of [b, a]) for (const k of Object.keys(s)) o[k] = s[k]; return plain(o); }, // this device's own pair stays
    'tt-times': (a, b) => {
      const o = dict();
      for (const s of [a, b]) for (const puz of Object.keys(s)) {
        const r = s[puz], y = o[puz];
        if (!y) { o[puz] = { solves: r.solves.slice(), old: r.old, ss: (r.ss || []).slice() }; continue; }
        const seen = new Set(y.solves.map(solveKey));
        for (const x of r.solves) if (!seen.has(solveKey(x))) { seen.add(solveKey(x)); y.solves.push(x); }
        y.solves.sort((p, q) => q.d - p.d); // newest first; equal dates keep their order
        y.solves.length = Math.min(y.solves.length, 20000);
        y.old = isNum(y.old) && isNum(r.old) ? Math.min(y.old, r.old) : isNum(y.old) ? y.old : isNum(r.old) ? r.old : null;
        y.ss = union(y.ss, r.ss).sort((p, q) => p - q);
      }
      return plain(o);
    },
    'tt-daily': (a, b) => { const o = dict(); for (const s of [a, b]) for (const k of Object.keys(s)) o[k] = k in o ? Math.min(o[k], s[k]) : s[k]; return plain(o); },
    'tt-count': (a, b) => { const o = dict(); for (const s of [a, b]) for (const k of Object.keys(s)) o[k] = k in o ? Math.max(o[k], s[k]) : s[k]; return plain(o); },
    'tt-xp': (a, b) => ({ xp: Math.max(a.xp, b.xp) }),
    'tt-freeze': (a, b) => ({ have: Math.max(a.have, b.have), used: union(a.used, b.used).sort().slice(-60) }),
    'tt-today': (a, b) => (a.d === b.d ? { d: a.d, n: Math.max(a.n, b.n) } : a.d > b.d ? a : b),
    'tt-quest': (a, b) => (a.d !== b.d ? (a.d > b.d ? a : b) : JSON.stringify(a.ids) === JSON.stringify(b.ids) ? Object.assign({}, a, { done: a.done.map((x, i) => x || b.done[i]) }) : a),
    'tt-duels': (a, b) => { const seen = new Set(), out = []; for (const x of [].concat(a, b)) { const k = x.id + '|' + x.role; if (!seen.has(k)) { seen.add(k); out.push(x); } } return out.sort((p, q) => (q.at || 0) - (p.at || 0)).slice(0, 30); },
    'tt-guide': (a, b) => { const o = dict(); for (const s of [a, b]) for (const k of Object.keys(s)) if (!(k in o) || s[k]) o[k] = s[k]; return plain(o); },
  };

  // local, incoming: { key: text } (incoming already through checkData). Returns the { key: text } to write: only keys that change.
  // Nothing of the local device is lost; merging the same data again changes nothing.
  function merge(local, incoming) {
    const out = dict();
    for (const k of Object.keys(incoming)) {
      if (KEYS.indexOf(k) < 0) continue;
      const mine = Object.prototype.hasOwnProperty.call(local, k) ? local[k] : undefined, theirs = incoming[k];
      let next;
      if (mine === undefined || mine === null || mine === '') next = theirs;
      else if (DEVICE.indexOf(k) >= 0) next = mine;
      else if (SETTING.indexOf(k) >= 0 || SETTING_JSON.indexOf(k) >= 0) next = theirs;
      else {
        const a = parse(mine), b = parse(theirs);
        const ta = a === undefined ? undefined : TIGHT[k](a), tb = b === undefined ? undefined : TIGHT[k](b);
        if (tb === undefined) next = mine; // cannot be read: this device's value stays
        else if (ta === undefined) next = k === 'tt-badges' && a === null ? JSON.stringify(tb) : mine; // this device's value has a shape the merge does not know: leave it alone
        else next = JSON.stringify(MERGE[k](ta, tb));
      }
      if (next !== mine) out[k] = next;
    }
    return plain(out);
  }

  // what a profile holds, for the question "Bring this progress onto this device?"
  function summary(data) {
    const get = (k) => parse(data[k]);
    const learn = get('tt-learn'), stat = get('tt-status'), times = get('tt-times'), days = get('tt-days');
    let solves = 0;
    if (isObj(times)) for (const r of Object.values(times)) solves += isObj(r) ? (Array.isArray(r.solves) ? r.solves.length : Array.isArray(r.last) ? r.last.length : 0) : 0;
    return { steps: Array.isArray(learn) ? learn.length : 0, cases: isObj(stat) ? Object.values(stat).filter((x) => x === 'learned').length : 0, solves, days: Array.isArray(days) ? days.length : 0 };
  }

  // Write the merged values; if the device refuses one (it is full), everything is put back as it was. store: { getItem, setItem, removeItem }
  function apply(store, changes) {
    const before = dict(), keys = Object.keys(changes);
    try {
      for (const k of keys) before[k] = store.getItem(k);
      for (const k of keys) store.setItem(k, changes[k]);
      return true;
    } catch (e) {
      for (const k of Object.keys(before)) { try { if (before[k] === null || before[k] === undefined) store.removeItem(k); else store.setItem(k, before[k]); } catch (e2) { /* nothing more to do */ } }
      return false;
    }
  }

  root.Move = { KEYS, checkData, merge, summary, apply };
})(typeof window !== 'undefined' ? window : globalThis);

// ---------- the short code, packing, encryption (Web Crypto; nothing here talks to a server) ----------
(function (root) {
  const M = root.Move;
  const C = () => (root.crypto && root.crypto.subtle ? root.crypto : null);
  const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // 31 signs, none that look alike (no 0 O 1 I L)
  const LABEL = new TextEncoder().encode('twistmentor-move-v1');
  const LIMIT = 1048576, UNPACK_CAP = 8388608, ROUNDS = 300000;
  const b64u = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (text) => {
    if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) return null;
    const s = atob(text.replace(/-/g, '+').replace(/_/g, '/')), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };
  const random = (n) => C().getRandomValues(new Uint8Array(n));
  const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };

  function newCode() { // 8 signs, each drawn evenly
    let out = '';
    while (out.length < 8) for (const b of random(16)) if (b < 248 && out.length < 8) out += ALPHA[b % 31]; // 248 = 8 x 31: no sign is more likely than another
    return out;
  }
  const showCode = (code) => code.slice(0, 4) + '-' + code.slice(4);
  function readCode(text) { // typed by hand: any case, with or without the dash or spaces. null: not a code
    const s = String(text || '').toUpperCase().replace(/[\s\-–.]/g, '');
    return s.length === 8 && [...s].every((ch) => ALPHA.includes(ch)) ? s : null;
  }
  async function fromCode(code) { // the key that locks the small entry, and the name under which the server keeps it
    const base = await C().subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await C().subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: LABEL, iterations: ROUNDS }, base, 512));
    const key = await C().subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { key, b: b64u(new Uint8Array(await C().subtle.digest('SHA-256', bits.slice(32)))) };
  }
  const aes = (raw) => C().subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function lock(key, bytes) { const iv = random(12); return join(iv, new Uint8Array(await C().subtle.encrypt({ name: 'AES-GCM', iv, additionalData: LABEL }, key, bytes))); }
  async function unlock(key, bytes) { // null: wrong key or changed bytes
    if (!(bytes instanceof Uint8Array) || bytes.length < 28) return null;
    try { return new Uint8Array(await C().subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: LABEL }, key, bytes.slice(12))); } catch (e) { return null; }
  }

  // text -> bytes: first byte 1 = gzip, 0 = as it is (a browser without CompressionStream)
  async function pack(text) {
    const raw = new TextEncoder().encode(text);
    if (typeof root.CompressionStream !== 'function') return join(new Uint8Array([0]), raw);
    const zipped = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new root.CompressionStream('gzip'))).arrayBuffer());
    return join(new Uint8Array([1]), zipped);
  }
  async function unpack(bytes, cap) { // null: not readable, or bigger than the cap once unpacked (read piece by piece, stopped beyond the cap)
    cap = cap || UNPACK_CAP;
    if (!(bytes instanceof Uint8Array) || bytes.length < 1) return null;
    let raw;
    if (bytes[0] === 0) raw = bytes.slice(1);
    else if (bytes[0] === 1 && typeof root.DecompressionStream === 'function') {
      try {
        const reader = new Blob([bytes.slice(1)]).stream().pipeThrough(new root.DecompressionStream('gzip')).getReader(), parts = [];
        let n = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          n += value.length;
          if (n > cap) { reader.cancel().catch(() => {}); return null; }
          parts.push(value);
        }
        raw = join(...parts);
      } catch (e) { return null; }
    } else return null;
    if (raw.length > cap) return null;
    try { return new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch (e) { return null; }
  }

  // The profile of this device, locked. data: { key: text }. Returns { a, dk, blob, link, code, b, w, trimmed } or { error }.
  // If it is too big, the scramble text of the oldest solves is left out until it fits (times and dates stay).
  async function seal(data, origin) {
    if (!C()) return { error: 'nocrypto' };
    const dkRaw = random(32), a = b64u(random(16)), key = await aes(dkRaw);
    let blob = null, trimmed = false;
    for (const keepScr of [Infinity, 5000, 1000, 100, 0]) {
      let d = data;
      if (keepScr !== Infinity) {
        let t = null;
        try { t = JSON.parse(data['tt-times']); } catch (e) { /* no times */ }
        if (!t || typeof t !== 'object') break;
        for (const r of Object.values(t)) if (r && Array.isArray(r.solves)) r.solves = r.solves.map((s, i) => { if (i < keepScr || !s || !s.sc) return s; const o = Object.assign({}, s); delete o.sc; return o; });
        d = Object.assign({}, data, { 'tt-times': JSON.stringify(t) });
        trimmed = true;
      }
      const packed = await pack(JSON.stringify({ v: 1, saved: Date.now(), data: d }));
      if (packed.length + 28 <= LIMIT) { blob = await lock(key, packed); break; }
    }
    if (!blob) return { error: 'toobig' };
    const code = newCode(), fc = await fromCode(code), dk = b64u(dkRaw);
    const w = b64u(await lock(fc.key, join(unb64u(a), dkRaw)));
    return { a, dk, blob, code, b: fc.b, w, trimmed, link: (origin || '') + '/#mv=' + a + '.' + dk };
  }
  const readLink = (hash) => { const m = /^#mv=([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(String(hash || '')); return m ? { a: m[1], dk: m[2] } : null; };
  async function openWrap(code, w) { // the small entry behind a typed code -> { a, dk } or null
    const bytes = unb64u(w);
    if (!bytes) return null;
    const plain = await unlock((await fromCode(code)).key, bytes);
    return plain && plain.length === 48 ? { a: b64u(plain.slice(0, 16)), dk: b64u(plain.slice(16)) } : null;
  }
  async function open(blob, dk) { // the locked profile -> { saved, data } (data not yet checked: pass it through checkData) or null
    const raw = unb64u(dk);
    if (!raw || raw.length !== 32 || !(blob instanceof Uint8Array) || blob.length > LIMIT) return null;
    const text = await unpack(await unlock(await aes(raw), blob));
    if (text === null) return null;
    let o = null;
    try { o = JSON.parse(text); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== 1 || !o.data || typeof o.data !== 'object' || Array.isArray(o.data)) return null;
    return { saved: typeof o.saved === 'number' && isFinite(o.saved) ? o.saved : 0, data: o.data };
  }
  Object.assign(M, { ALPHA, LIMIT, newCode, showCode, readCode, fromCode, pack, unpack, seal, readLink, openWrap, open, b64u, unb64u, canMove: () => !!C() });
})(typeof window !== 'undefined' ? window : globalThis);

// ---------- the QR picture: byte mode, error correction level M, versions 1 to 9 (up to 180 bytes), drawn by this code alone ----------
(function (root) {
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22]; // error-correction codewords per block (level M), by version
  const BLOCKS = [0, [1, 16], [1, 28], [1, 44], [2, 32], [2, 43], [4, 27], [4, 31], [2, 38, 2, 39], [3, 36, 2, 37]]; // count, data codewords (, count, data codewords)
  const ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  function ecBytes(data, n) { // Reed-Solomon: the n check bytes of a block
    let gen = [1];
    for (let i = 0; i < n; i++) { const next = new Array(gen.length + 1).fill(0); for (let j = 0; j < gen.length; j++) { next[j] ^= gen[j]; next[j + 1] ^= mul(gen[j], EXP[i]); } gen = next; }
    const rem = new Array(n).fill(0);
    for (const b of data) { const f = b ^ rem.shift(); rem.push(0); for (let j = 0; j < n; j++) rem[j] ^= mul(gen[j + 1], f); }
    return rem;
  }
  const dataCount = (v) => { const b = BLOCKS[v]; return b[0] * b[1] + (b[2] || 0) * (b[3] || 0); };
  const bch = (value, bits, poly) => { let r = value << bits; for (let i = Math.floor(Math.log2(r || 1)); i >= bits; i--) if (r >> i & 1) r ^= poly << (i - bits); return r; };

  // text -> { size, dark(x, y) } or null when the text is too long
  function qr(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1;
    while (v <= 9 && bytes.length + 2 > dataCount(v)) v++;
    if (v > 9) return null;
    const size = 17 + 4 * v, total = dataCount(v);
    // the data codewords: mode 0100, length (8 bits), the bytes, end mark, filling
    const bits = [];
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push(val >> i & 1); };
    put(4, 4); put(bytes.length, 8);
    for (const b of bytes) put(b, 8);
    put(0, Math.min(4, total * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a << 1 | b, 0));
    for (let pad = 0xec; data.length < total; pad ^= 0xec ^ 0x11) data.push(pad);
    // blocks, their check bytes, woven together
    const spec = BLOCKS[v], blocks = [];
    let at = 0;
    for (let g = 0; g < spec.length; g += 2) for (let i = 0; i < spec[g]; i++) { const d = data.slice(at, at + spec[g + 1]); at += spec[g + 1]; blocks.push({ d, e: ecBytes(d, EC[v]) }); }
    const stream = [];
    for (let i = 0; i < Math.max(...blocks.map((b) => b.d.length)); i++) for (const b of blocks) if (i < b.d.length) stream.push(b.d[i]);
    for (let i = 0; i < EC[v]; i++) for (const b of blocks) stream.push(b.e[i]);
    // the fixed patterns
    const m = Array.from({ length: size }, () => new Array(size).fill(false)), fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, dark) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = !!dark; fn[y][x] = true; } };
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    for (let i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    const al = ALIGN[v];
    for (const cy of al) for (const cx of al) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const format = (mask) => { // level M (00) and the mask, with its check bits
      const f = (mask << 10 | bch(mask, 10, 0x537)) ^ 0x5412, bit = (i) => f >> i & 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true);
    };
    format(0); // reserves the places
    if (v >= 7) { const f = v << 12 | bch(v, 12, 0x1f25); for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, b = Math.floor(i / 3), d = f >> i & 1; set(a, b, d); set(b, a, d); } }
    // the data, in the zigzag from the bottom right
    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fn[y][x] && k < stream.length * 8) { m[y][x] = (stream[k >> 3] >> (7 - (k & 7)) & 1) === 1; k++; }
      }
    }
    // the mask with the calmest picture
    const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const flip = (mask) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASK[mask](x, y)) m[y][x] = !m[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      const line = (get) => {
        for (let a = 0; a < size; a++) {
          let run = 1, row = '';
          for (let b = 0; b < size; b++) {
            const cur = get(a, b); row += cur ? '1' : '0';
            if (b && cur === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
          }
          for (const pat of ['10111010000', '00001011101']) for (let i = row.indexOf(pat); i >= 0; i = row.indexOf(pat, i + 1)) p += 40;
        }
      };
      line((a, b) => m[a][b]); line((a, b) => m[b][a]);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (m[y][x]) dark++;
        if (x + 1 < size && y + 1 < size && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
      }
      return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    };
    let best = 0, low = Infinity;
    for (let mask = 0; mask < 8; mask++) { flip(mask); format(mask); const p = penalty(); if (p < low) { low = p; best = mask; } flip(mask); }
    flip(best); format(best);
    return { size, version: v, mask: best, dark: (x, y) => m[y][x] };
  }
  // draw it: dark squares on white, with the quiet border of 4 squares a reader needs
  function drawQr(canvas, text, px) {
    const q = qr(text);
    if (!q) return false;
    const n = q.size + 8, cell = Math.max(2, Math.floor((px || 264) / n));
    canvas.width = canvas.height = n * cell;
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, n * cell, n * cell);
    g.fillStyle = '#000';
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) g.fillRect((x + 4) * cell, (y + 4) * cell, cell, cell);
    return true;
  }
  Object.assign(root.Move, { qr, drawQr, qrCheckBytes: ecBytes });
})(typeof window !== 'undefined' ? window : globalThis);

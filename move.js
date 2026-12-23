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
  const DEVICE = ['tt-lang', 'tt-theme', 'tt-cb', 'tt-region', 'tt-langhint', 'tt-app', 'tt-ready']; // this device keeps its own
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

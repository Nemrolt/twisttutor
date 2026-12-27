// Find my cube: which puzzles of the buying guide have the features a visitor wishes for.
// Everything comes from data/gear.js. That file describes features in words ("Ball Core version only"), so the table below
// writes down, per product, what its entry in data/gear.js says (specs, versions, name, review text). Nothing is added from
// anywhere else: where the entry does not say it, the value is '?' (not known) and is never counted as a match.
//   'y' the product has it        's' only some of its versions have it
//   'n' the product does not      '?' the entry does not say
// Four letters per product, in this order: magnets in the pieces, core magnets (ball core), MagLev, UV coating.
// Rules used when reading an entry: "Finish" given without UV = no UV coating; springs named and no MagLev version = no MagLev;
// "no magnets" = no core magnets either; a ball core is magnetic, so a product with a ball core has magnets.
// When data/gear.js changes, test/gearfind-test.js stops until every puzzle product has a line here.
// Loadable in the browser (window.GearFind) and from Node for the tests.
(function (root) {
  'use strict';
  const FACTS = {
    // 3x3
    'dayan-guhong-pro-plus-m': 'yys?', 'gan-356-rs-2': 'nnnn', 'gan-monstergo-352-m': 'y???', 'moyu-rs3m-2020': 'y?n?', 'moyu-rs3m-v5': 'ysss',
    'moyu-super-rs3m': 'yssn', 'qiyi-warrior-m': 'y?nn', 'rubiks-original-3x3': '????', 'yuxin-little-magic': 's???', 'gan-356-m': 'ynn?',
    'gan-v100': 'yyss', 'moyu-weilong-v11': 'ysss', 'xman-tornado-v4': 'yyss', 'yj-mgc-evo': 'y???', 'moyu-ferrocore-v2': 'yyns',
    'gan-15-maglev': '??y?', 'gan-16-maglev-max': 'y?yy', 'gan-17-magdrive': 'yyyy', 'moyu-super-weilong-v2': 'yysy', 'xman-tornado-v5': 'yysy',
    'gan-12-m': '????',
    // 2x2
    'moyu-rs2m-evolution': 'ynn?', 'qiyi-m-pro-2x2': 'ys??', 'qiyi-qidi-s2': 'nn??', 'yj-mgc-beta-2x2': 'ys?s', 'gan-251-m-pro': 'ys?s', 'moyu-weipo-v5': 'yy?y',
    // 4x4
    'mfjs-meilong-4x4-m': 's???', 'qiyi-m-pro-4x4-v2': 'yy?y', 'vin-cube-4x4-v2': 'ys?s', 'yj-mgc-4x4': 'y??s', 'gan-460-m-v2-4x4': 'y??s', 'moyu-aosu-v7-4x4': 'ys?s',
    // 5x5
    'mfjs-meilong-5x5-m': 's???', 'qiyi-warrior-5x5': 's??s', 'yj-mgc-5x5': 'y???', 'qiyi-m-pro-5x5-ball-core-uv': 'yy?y', 'x-man-hong-5x5-m-ball-core': 'yy?y',
    'gan-562-m-5x5': 'yy?s', 'moyu-aochuang-v6-5x5': 'ys?s',
    // 6x6
    'qiyi-warrior-6x6': 's??s', 'yj-mgc-6x6': 'y???', 'moyu-aoshi-wr-m-6x6': 'ys??',
    // 7x7
    'moyu-meilong-7x7-v2m': 'y???', 'qiyi-warrior-7x7': 's??s', 'yj-mgc-7x7': '????', 'moyu-aofu-v5-7x7': 'y??s', 'moyu-aofu-wrm-7x7': '?s??',
    // Pyraminx
    'moyu-meilong-pyraminx': 's?n?', 'moyu-rs-pyraminx-m': 'y?sn', 'yuxin-little-magic-pyraminx-m': 's?n?', 'moyu-weilong-pyraminx-m': 'yss?', 'gan-pyraminx-m': 'yyns',
    // Skewb
    'moyu-rs-skewb-m': 'y?s?', 'dayan-skewb-v2m': 'y?ss', 'gan-skewb-m': 'yyns', 'moyu-weilong-skewb-picube': 'ysy?',
    // Megaminx
    'moyu-meilong-mfjs-megaminx-v2-m': 'y?n?', 'qiyi-qiheng-s2-megaminx': 's?n?', 'dayan-megaminx-pro-plus': 'yysn', 'yj-yuhu-megaminx-v3': 'yss?', 'gan-megaminx-v2-maglev': 'yyys',
    // Square-1
    'qiyi-qifa-square-1': 'nnn?', 'yuxin-little-magic-square-1-m': 'y?n?', 'yj-mgc-square-1': 'y?ss', 'yj-mgc-square-1-v2-uv': 'y?ny', 'gan-square-1-maglev-uv': 'y?yy',
    // Clock
    'shengshou-magnetic-clock-v2': 'y???', 'qiyi-clock-magnetic': 'y???', 'estar-clock-magnetic-bearing': 'y???',
    // FTO
    'diansheng-galaxy-fto': 'y???', 'qiyi-fto-tiled': 's???', 'shengshou-fto-magnetic': 's???', 'diansheng-galaxy-fto-neo': 'yy??', 'dayan-fto-magnetic-ball-core': 'yyn?',
    // smart cubes
    'gan-i-carry-4-smart': 'y???', 'qiyi-ai-smart-cube': 'y???', 'gan-356-i-carry-2': '????', 'gocube-edge': 'y???', 'gan-12-ui-maglev-smart': 'y?sy',
    'gan-16-ui-max-smart': 'yyyy', 'gan-251-m-ui-smart': 'yy?y', 'gan-i4-smart': 'yyyy', 'moyu-weilong-v10-ai': 'y?n?',
    // 3x3 cubes listed under one-handed solving
    'qiyi-m-pro-3x3': 'ysss', 'moyu-weilong-wrm-v10-3x3': 'yss?',
  };
  // a product whose puzzle is not the puzzle of its category (its name in data/gear.js says which)
  const PUZZLE_OF = { 'gan-251-m-ui-smart': '2x2' };
  const GROUPS = ['Cubes', 'Other puzzles', 'Smart cubes']; // the categories of data/gear.js that hold puzzles
  const FEATS = ['magnets', 'core', 'maglev', 'uv', 'smart']; // the wishes of the "What should it have?" row, in this order
  const LEVELS = ['budget', 'mid', 'flagship'];
  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

  // every puzzle of the guide with what is known about it: [{ p (the product), puzzle, level, f: { magnets, core, maglev, uv, smart } }]
  function items(gear) {
    const cats = new Map(), picked = new Set(), out = [];
    for (const c of list(gear && gear.cats)) if (c.id && c.puzzle && GROUPS.includes(c.group)) { cats.set(c.id, c); for (const k of list(c.picks)) picked.add(k.id); }
    for (const p of list(gear && gear.products)) {
      const c = cats.get(p.cat);
      if (!c || !p.id || !p.n) continue;
      const s = typeof FACTS[p.id] === 'string' && /^[ysn?]{4}$/.test(FACTS[p.id]) ? FACTS[p.id] : '????'; // a product without a line here: nothing is known
      out.push({ p, puzzle: PUZZLE_OF[p.id] || c.puzzle, level: LEVELS.includes(p.level) ? p.level : '', pick: picked.has(p.id),
        f: { magnets: s[0], core: s[1], maglev: s[2], uv: s[3], smart: c.group === 'Smart cubes' ? 'y' : 'n' } });
    }
    return out;
  }
  // the puzzles that can be chosen, in the order of the guide's categories
  function puzzles(gear) {
    const have = new Set(items(gear).map((x) => x.puzzle));
    return [...new Set(list(gear && gear.cats).filter((c) => GROUPS.includes(c.group)).map((c) => c.puzzle))].filter((p) => have.has(p));
  }

  // wish: { puzzle: '' or a puzzle, level: '' or a price level, feats: [names of FEATS] }; anything else in it is dropped
  function clean(wish, gear) {
    const w = wish && typeof wish === 'object' ? wish : {}, ps = gear ? puzzles(gear) : null;
    return { puzzle: typeof w.puzzle === 'string' && (!ps || ps.includes(w.puzzle)) ? w.puzzle : '', level: LEVELS.includes(w.level) ? w.level : '',
      feats: FEATS.filter((k) => list(w.feats).includes(k)) };
  }
  // the wishes as one short plain text for the device's storage ("3x3|budget|magnets,uv"), and back
  const pack = (wish) => { const w = clean(wish); return count(w) ? [w.puzzle, w.level, w.feats.join(',')].join('|') : ''; };
  const unpack = (text, gear) => { const p = typeof text === 'string' ? text.split('|') : []; return clean({ puzzle: p[0] || '', level: p[1] || '', feats: (p[2] || '').split(',') }, gear); };
  const count = (w) => (w.puzzle ? 1 : 0) + (w.level ? 1 : 0) + w.feats.length;

  // one puzzle against the wishes: [{ key, state }], state 'yes' | 'some' | 'no' | 'unknown'. Only 'yes' and 'some' meet a wish.
  function check(item, w) {
    const out = [];
    if (w.puzzle) out.push({ key: 'puzzle', state: item.puzzle === w.puzzle ? 'yes' : 'no' });
    for (const k of w.feats) { const v = item.f[k]; out.push({ key: k, state: v === 'y' ? 'yes' : v === 's' ? 'some' : v === 'n' ? 'no' : 'unknown' }); }
    if (w.level) out.push({ key: 'level', state: !item.level ? 'unknown' : item.level === w.level ? 'yes' : 'no' });
    return out;
  }

  // -> { wishes (how many were chosen), exact: [...], close: [...] }, each entry { item, checks, met, some, unknown }.
  // exact: every wish is met. close: filled only when exact is empty; ordered by how many wishes are met.
  // A chosen puzzle is never traded away: a 2x2 is not "close" to a 3x3, so both lists hold that puzzle only.
  function find(gear, wish) {
    const w = clean(wish, gear), n = count(w);
    if (!n) return { wishes: 0, exact: [], close: [] };
    const rows = items(gear).filter((x) => !w.puzzle || x.puzzle === w.puzzle).map((item, i) => {
      const checks = check(item, w), num = (s) => checks.filter((c) => c.state === s).length;
      return { item, checks, met: num('yes') + num('some'), some: num('some'), unknown: num('unknown'), i };
    });
    const now = (r) => (r.item.p.status && r.item.p.status !== 'current' ? 1 : 0); // cubes still made come first
    const tail = (a, b) => now(a) - now(b) || (b.item.pick ? 1 : 0) - (a.item.pick ? 1 : 0) || a.i - b.i;
    const exact = rows.filter((r) => r.met === n).sort((a, b) => now(a) - now(b) || a.some - b.some || tail(a, b));
    const close = exact.length ? [] : rows.filter((r) => r.met > 0).sort((a, b) => b.met - a.met || b.unknown - a.unknown || a.some - b.some || tail(a, b));
    return { wishes: n, exact, close };
  }

  const api = { FACTS, FEATS, LEVELS, items, puzzles, clean, pack, unpack, check, find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GearFind = api;
})(typeof window !== 'undefined' ? window : globalThis);

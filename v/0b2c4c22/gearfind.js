// Find my cube: which puzzles of the buying guide have the features a visitor chooses in the drop-down fields.
// Everything comes from data/gear.js. That file describes features in words ("Ball Core version only"), so the table below
// writes down, per product and per version of it, what its entry in data/gear.js says (specs, versions, name, review text).
// Nothing is added from anywhere else: where the entry does not say it, the letter is '?' (not known), and a version with a '?'
// never matches a choice made for that feature.
// One line per version: [name of the version as data/gear.js has it ('' = the product has one version), four letters, number of magnets]
//   1st letter, magnets in the pieces:    y yes, n no
//   2nd letter, core magnets (ball core): y yes, n no
//   3rd letter, tension:                  s springs, l MagLev
//   4th letter, coating:                  u UV coating, f frosted, m matte, o another finish the entry names
//   number of magnets: only where the entry gives the number for the whole puzzle
// Rules used when reading an entry: "MagLev: No" or a version "without MagLev" = springs (the guide: MagLev replaces the springs);
// "no magnets" = no core magnets either; a ball core is magnetic, so a version with a ball core has magnets; "UV on version X"
// says the other versions have no UV coating, but not which finish they have ('?').
// Researched values: tools/gearfacts.mjs fills the '?' of this table from the feature research (each value with its source
// addresses, see tools/gearfacts-sources.json) and writes the result to gearfacts.js. That file is loaded before this one and
// is the table the finder uses; without it the finder uses the table below. A value this table has is never replaced.
// There a 4th letter g = glossy can appear too.
// When data/gear.js changes, test/gearfind-test.js stops until every puzzle product has a line here.
// Loadable in the browser (window.GearFind) and from Node for the tests.
(function (root) {
  'use strict';
  const one = (code, count) => [['', code, count || 0]];
  const FACTS = {
    // 3x3
    'dayan-guhong-pro-plus-m': [['Spring', 'yys?'], ['MagLev', 'yyl?']],
    'gan-356-rs-2': one('nnsf'), 'gan-monstergo-352-m': one('y???'), 'moyu-rs3m-2020': one('y?s?'),
    'moyu-rs3m-v5': [['Standard Magnetic', 'ynsf', 48], ['Dual Adjustment Magnetic', 'ynsf', 48], ['MagLev', 'ynlf', 48], ['Ball Core UV', 'yylu', 56]],
    'moyu-super-rs3m': [['Standard Magnetic', 'ynso'], ['MagLev', 'ynlo'], ['Ball Core', 'yylo']],
    'qiyi-warrior-m': one('y?sm'), 'rubiks-original-3x3': one('????'),
    'yuxin-little-magic': [['Little Magic', '????'], ['Little Magic M', 'y???']],
    'gan-356-m': one('yns?'),
    'gan-v100': [['MagLev UV', 'yylu'], ['MagLev Frosted', 'yylf'], ['Leap', 'yy?o'], ['Spring version', 'yys?']],
    'moyu-weilong-v11': [['Magnetic', 'yns?'], ['Magnetic UV', 'ynsu'], ['8-Magnet Ball-Core UV (Spring)', 'yysu'], ['20-Magnet Ball-Core MagLev UV', 'yylu']],
    'xman-tornado-v4': [['Flagship', 'yys?'], ['Pioneer UV', 'yylu']],
    'yj-mgc-evo': one('y???'),
    'moyu-ferrocore-v2': [['Matte', 'yysm'], ['UV Coated', 'yysu']],
    'gan-15-maglev': one('??l?'), 'gan-16-maglev-max': one('y?lu', 124), 'gan-17-magdrive': one('yylu', 196),
    'moyu-super-weilong-v2': [['Ball Core UV', 'yysu'], ['MagLev + Ball Core UV', 'yylu']],
    'xman-tornado-v5': [['Flagship UV', 'yysu'], ['Pioneer UV', 'yylu']],
    'gan-12-m': one('????'),
    // 2x2
    'moyu-rs2m-evolution': one('yns?'),
    'qiyi-m-pro-2x2': [['Standard Magnetic', 'yn??'], ['Ball Core Magnetic', 'yy??']],
    'qiyi-qidi-s2': one('nn??'),
    'yj-mgc-beta-2x2': [['Ball Core UV', 'yy?u'], ['Standard Beta', 'yn??']],
    'gan-251-m-pro': [['GAN251 M Air', 'yn??'], ['GAN251 M Pro', 'yy??'], ['GAN251 M Leap', 'yy??'], ['GAN251 M Leap UV', 'yy?u']],
    'moyu-weipo-v5': one('yy?u'),
    // 4x4
    'mfjs-meilong-4x4-m': [['Meilong 4x4', 'n???'], ['Meilong 4x4 M', 'y???']],
    'qiyi-m-pro-4x4-v2': one('yy?u'),
    'vin-cube-4x4-v2': [['Sprint', 'yn??', 96], ['Surge', 'yy?u', 112], ['Apex', 'yy?u', 160]],
    'yj-mgc-4x4': [['Standard', 'y???'], ['UV', 'y??u'], ['Speed-Micro Actuator', 'y?s?']],
    'gan-460-m-v2-4x4': [['Frosted Stickerless', 'y??f'], ['Stickerless UV', 'y??u'], ['SP Frosted Stickerless', 'y??f']],
    'moyu-aosu-v7-4x4': [['Single Track', 'yn?m', 96], ['Single Track UV', 'yn?u', 96], ['Dual Track UV', 'yy?u', 112], ['Dual Track PiCube Special Edition', 'yy??'], ['Triple Track UV', 'yy?u', 160]],
    // 5x5
    'mfjs-meilong-5x5-m': [['MeiLong 5x5', 'n???'], ['MeiLong 5x5 M', 'y???']],
    'qiyi-warrior-5x5': [['Non-Magnetic', 'n???'], ['Magnetic', 'y???'], ['Magnetic UV', 'y??u', 240]],
    'yj-mgc-5x5': one('y???'), 'qiyi-m-pro-5x5-ball-core-uv': one('yy?u'), 'x-man-hong-5x5-m-ball-core': one('yy?u'),
    'gan-562-m-5x5': [['Standard', 'yy??'], ['UV', 'yy?u']],
    'moyu-aochuang-v6-5x5': [['Single Track', 'yn?m', 96], ['Single Track UV', 'yn?u', 96], ['Dual Track UV', 'yy?u', 112], ['Triple Track UV', 'yy?u', 160], ['Dual Track PiCube Special Edition', 'yy?m']],
    // 6x6
    'qiyi-warrior-6x6': [['Warrior 6x6', '????'], ['Magnetic UV', 'y??u']],
    'yj-mgc-6x6': one('y???'),
    'moyu-aoshi-wr-m-6x6': [['AoShi WR M', 'y???'], ['PiCube Special Edition', 'yy??']],
    // 7x7
    'moyu-meilong-7x7-v2m': one('y???'),
    'qiyi-warrior-7x7': [['Warrior 7x7', 'n???'], ['Warrior 7x7 M UV', 'y??u']],
    'yj-mgc-7x7': one('????'),
    'moyu-aofu-v5-7x7': [['Single Track', 'y???', 144], ['Double Track', 'y???', 160], ['Triple Track', 'y???', 232], ['Triple Track UV', 'y??u', 232]],
    'moyu-aofu-wrm-7x7': [['AoFu WRM', '????'], ['PiCube AoFu WRM core magnet', 'yy??']],
    // Pyraminx
    'moyu-meilong-pyraminx': [['MeiLong Pyraminx', 'n?s?'], ['MeiLong Pyraminx V2 (Magnetic)', 'y?s?']],
    'moyu-rs-pyraminx-m': [['Standard Magnetic', 'y?s?'], ['MagLev Magnetic', 'y?l?']],
    'yuxin-little-magic-pyraminx-m': [['Little Magic Pyraminx', 'n?s?'], ['Little Magic Pyraminx M', 'y?s?']],
    'moyu-weilong-pyraminx-m': [['Magnetic', 'yns?'], ['MagLev', 'ynl?'], ['PiCube core-magnet version', 'yy??']],
    'gan-pyraminx-m': [['Standard', 'yys?'], ['Explorer', 'yys?'], ['Enhanced', 'yys?'], ['Enhanced UV', 'yysu']],
    // Skewb
    'moyu-rs-skewb-m': [['Standard', 'y?s?'], ['MagLev', 'y?l?']],
    'dayan-skewb-v2m': [['Standard', 'y?s?'], ['Maglev UV', 'y?lu']],
    'gan-skewb-m': [['Standard', 'yyso'], ['Enhanced', 'yyso'], ['Enhanced UV', 'yysu']],
    'moyu-weilong-skewb-picube': [['Standard (MagLev)', 'ynl?'], ['PiCube Core Magnetic', 'yyl?']],
    // Megaminx
    'moyu-meilong-mfjs-megaminx-v2-m': one('y?s?'),
    'qiyi-qiheng-s2-megaminx': [['Standard', 'n?s?'], ['Magnetic', 'y?s?']],
    'dayan-megaminx-pro-plus': [['Magnetic', 'yysf', 160], ['MagLev', 'yylf', 220], ['MagLev LM', 'yylf']],
    'yj-yuhu-megaminx-v3': [['Standard', 'y?s?'], ['MagLev + Ball-Core', 'yyl?']],
    'gan-megaminx-v2-maglev': [['MagLev', 'yyl?'], ['MagLev UV', 'yylu']],
    // Square-1
    'qiyi-qifa-square-1': one('nns?'), 'yuxin-little-magic-square-1-m': one('y?s?', 28),
    'yj-mgc-square-1': [['Standard magnetic', 'y?s?'], ['PiCube + edge magnets', 'y?s?'], ['PiCube + edge + equator magnets', 'y?s?'], ['PiCube + MagLev', 'y?l?'], ['PiCube + MagLev UV', 'y?lu']],
    'yj-mgc-square-1-v2-uv': one('y?su'), 'gan-square-1-maglev-uv': one('y?lu'),
    // Clock
    'shengshou-magnetic-clock-v2': one('y???'), 'qiyi-clock-magnetic': one('y???'), 'estar-clock-magnetic-bearing': one('y???'),
    // FTO
    'diansheng-galaxy-fto': one('y???'),
    'qiyi-fto-tiled': [['Standard', 'n???'], ['Magnetic', 'y???']],
    'shengshou-fto-magnetic': [['Standard', 'n???'], ['Magnetic', 'y???']],
    'diansheng-galaxy-fto-neo': one('yy??'), 'dayan-fto-magnetic-ball-core': one('yys?'),
    // smart cubes
    'gan-i-carry-4-smart': one('y???', 48), 'qiyi-ai-smart-cube': one('y???', 48), 'gan-356-i-carry-2': one('????'), 'gocube-edge': one('y???', 48),
    'gan-12-ui-maglev-smart': [['MagLev', 'y?lu', 64], ['PowerPod (non-MagLev)', 'y?su', 64], ['Cube only (non-MagLev)', 'y?su', 64]],
    'gan-16-ui-max-smart': one('yylu'), 'gan-251-m-ui-smart': one('yy?u'), 'gan-i4-smart': one('yylu'), 'moyu-weilong-v10-ai': one('y?s?', 76),
    // 3x3 cubes listed under one-handed solving
    'qiyi-m-pro-3x3': [['Flagship', 'y?sm'], ['Pioneer UV', 'yylu']],
    'moyu-weilong-wrm-v10-3x3': [['Spring ball-core edition', 'yys?'], ['MagLev ball-core edition', 'yyl?']],
  };
  // a product whose puzzle is not the puzzle of its category (its name in data/gear.js says which)
  const PUZZLE_OF = { 'gan-251-m-ui-smart': '2x2' };
  const CATS = ['Cubes', 'Other puzzles', 'Smart cubes']; // the categories of data/gear.js that hold puzzles
  const LEVELS = ['budget', 'mid', 'flagship'];
  const YN = { y: 'yes', n: 'no' }, TENSION = { s: 'spring', l: 'maglev' }, COAT = { u: 'uv', f: 'frosted', m: 'matte', g: 'glossy', o: 'other' };
  const band = (n) => (!n ? '' : n <= 60 ? 'a' : n <= 120 ? 'b' : n <= 200 ? 'c' : 'd'); // number of magnets: up to 60, 61-120, 121-200, more
  // the drop-down fields, in the order of the screen, with the values each can have ('' = any); the puzzles come from the guide
  const FIELDS = [['puzzle', null], ['coat', ['uv', 'frosted', 'matte', 'glossy', 'other']], ['core', ['yes', 'no']], ['magnets', ['yes', 'no']], ['count', ['a', 'b', 'c', 'd']],
    ['tension', ['spring', 'maglev']], ['level', LEVELS], ['smart', ['yes', 'no']]];
  const KEYS = FIELDS.map((f) => f[0]);
  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

  // every puzzle of the guide with its versions: [{ p (the product), pick, vars: [{ n, puzzle, level, smart, magnets, core, tension, coat, count, num }] }]
  // a value '' = the guide does not say
  // the table in use: with the researched values (gearfacts.js) when that file is loaded, else the table above
  const FULL = root.GEAR_FACTS && typeof root.GEAR_FACTS === 'object' ? root.GEAR_FACTS : FACTS;
  const memo = new WeakMap();
  const plain = (gear) => items(gear, FACTS); // only what data/gear.js itself says (for the tests and the import tool)
  function items(gear, table) {
    if (!table && gear && memo.has(gear)) return memo.get(gear);
    const T = table || FULL;
    const cats = new Map(), picked = new Set(), out = [];
    for (const c of list(gear && gear.cats)) if (c.id && c.puzzle && CATS.includes(c.group)) { cats.set(c.id, c); for (const k of list(c.picks)) picked.add(k.id); }
    for (const p of list(gear && gear.products)) {
      const c = cats.get(p.cat);
      if (!c || !p.id || !p.n) continue;
      const rows = Array.isArray(T[p.id]) && T[p.id].length ? T[p.id] : one('????'); // a product without a line here: nothing is known
      const base = { puzzle: PUZZLE_OF[p.id] || c.puzzle, level: LEVELS.includes(p.level) ? p.level : '', smart: c.group === 'Smart cubes' ? 'yes' : 'no' };
      out.push({ p, pick: picked.has(p.id), vars: rows.map(([n, code, num]) => {
        const s = /^[yn?][yn?][sl?][ufmgo?]$/.test(code) ? code : '????';
        return Object.assign({ n: n || '', magnets: YN[s[0]] || '', core: YN[s[1]] || '', tension: TENSION[s[2]] || '', coat: COAT[s[3]] || '', count: band(num), num: num || 0 }, base);
      }) });
    }
    if (gear && !table) memo.set(gear, out);
    return out;
  }
  // the puzzles that can be chosen, in the order of the guide's categories
  function puzzles(gear) {
    const have = new Set(items(gear).map((x) => x.vars[0].puzzle));
    return [...new Set(list(gear && gear.cats).filter((c) => CATS.includes(c.group)).map((c) => c.puzzle))].filter((p) => have.has(p));
  }
  const values = (gear, key) => (key === 'puzzle' ? puzzles(gear) : FIELDS.find((f) => f[0] === key)[1]);

  // the versions of one puzzle that have every chosen value; a value the guide does not give ('') never matches a choice
  const fits = (item, w) => item.vars.filter((v) => KEYS.every((k) => !w[k] || v[k] === w[k]));
  // the puzzles with at least one version that has every chosen value: [{ item, fit: [versions], whole: every version fits }]
  // still made first, then the guide's picks, then the guide's order
  function find(gear, wish) {
    const w = shape(wish, gear), now = (r) => (r.item.p.status && r.item.p.status !== 'current' ? 1 : 0);
    return items(gear).map((item, i) => ({ item, fit: fits(item, w), i })).filter((r) => r.fit.length)
      .map((r) => Object.assign(r, { whole: r.fit.length === r.item.vars.length }))
      .sort((a, b) => now(a) - now(b) || (b.item.pick ? 1 : 0) - (a.item.pick ? 1 : 0) || a.i - b.i);
  }
  // what each drop-down field offers now: { key: [{ v, on }] }. on = with this value in place of the field's own choice (and every
  // other choice kept) at least one puzzle is left. A value that is not "on" is shown grey and cannot be chosen.
  function options(gear, wish) {
    const w = shape(wish, gear), all = items(gear), out = {};
    for (const k of KEYS) out[k] = values(gear, k).map((v) => { const t = Object.assign({}, w, { [k]: v }); return { v, on: all.some((item) => fits(item, t).length > 0) }; });
    return out;
  }
  // wish: { puzzle, coat, core, magnets, count, tension, level, smart }, each '' (any) or one of the field's values; anything else is dropped
  function shape(wish, gear) {
    const w = wish && typeof wish === 'object' ? wish : {}, out = {};
    for (const k of KEYS) out[k] = typeof w[k] === 'string' && (k === 'puzzle' && !gear ? [w[k]] : values(gear, k)).includes(w[k]) ? w[k] : '';
    return out;
  }
  // the same, and choices that no puzzle has together (a saved choice after the guide changed) are all dropped
  function clean(wish, gear) { const w = shape(wish, gear); return !gear || items(gear).some((item) => fits(item, w).length) ? w : shape(null, gear); }
  const count = (w) => KEYS.filter((k) => w[k]).length;
  // the choices as one short plain text for the device's storage ("3x3|uv|yes|||maglev||"), and back
  const pack = (wish) => { const w = shape(wish); return count(w) ? KEYS.map((k) => w[k]).join('|') : ''; };
  const unpack = (text, gear) => { const p = typeof text === 'string' ? text.split('|') : [], w = {}; KEYS.forEach((k, i) => { w[k] = p[i] || ''; }); return clean(w, gear); };
  // what a card says about one feature of the versions that fit: the value they share, 'mixed' when they differ, '' when the guide does not say
  function said(vars, key) {
    const vals = [...new Set(vars.map((v) => (key === 'count' ? (v.num ? String(v.num) : '') : v[key])))];
    return vals.length > 1 ? 'mixed' : vals[0] || '';
  }
  // for how many puzzles the guide gives a value at all, per field: { key: number }
  const known = (gear, table) => { const out = {}; for (const k of KEYS) out[k] = items(gear, table).filter((x) => x.vars.some((v) => v[k])).length; return out; };

  const api = { FACTS, FULL, KEYS, LEVELS, items, plain, puzzles, values, fits, find, options, shape, clean, count, pack, unpack, said, known };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GearFind = api;
})(typeof window !== 'undefined' ? window : globalThis);

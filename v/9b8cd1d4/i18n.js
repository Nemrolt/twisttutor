// Languages. The app is written in English; this file swaps the text on the page for the chosen language.
// lang/<code>.js holds one table per language: English text -> translation. Text that is not in the table stays English.
(function () {
  'use strict';
  const LANGS = { en: 'English', de: 'Deutsch', es: 'Español', pt: 'Português', vi: 'Tiếng Việt', hi: 'हिन्दी', zh: '中文', ja: '日本語', fr: 'Français', pl: 'Polski', it: 'Italiano' };
  // Texts with changing parts: {1} is copied as it is, {t1} is translated too. Checked in order, after exact matches.
  const PATTERNS = [
    [/^Move (\d+) \/ (\d+)$/, 'Move {1} / {2}'],
    [/^To set it up, start solved and do: (.+)$/, 'To set it up, start solved and do: {1}'],
    [/^My slowest cases \((\d+)\)$/, 'My slowest cases ({1})'],
    [/^Move #(\d+)$/, 'Move #{1}'],
    [/^Side (\d) of 6: show the side with the (.+) centre\. The (.+) side points up\. Fill the white grid with the nine stickers\.$/, 'Side {1} of 6: show the side with the {t2} centre. The {t3} side points up. Fill the white grid with the nine stickers.'],
    [/^Your 3x3 average right now: (.+)\. The step that fits it is marked\.$/, 'Your 3x3 average right now: {1}. The step that fits it is marked.'],
    [/^(Edges|Corners): correct ✔$/, '{t1}: correct ✔'],
    [/^(Edges|Corners): not solved yet\. (\d+) pieces are still wrong\.$/, '{t1}: not solved yet. {2} pieces are still wrong.'],
    [/^(Edges|Corners): the letter ([A-X]) cannot be used, it is on the buffer piece\.$/, '{t1}: the letter {2} cannot be used, it is on the buffer piece.'],
    [/^Level (\d+) · (.+)$/, 'Level {1} · {t2}'],
    [/^Level (\d+): (.+)$/, 'Level {1}: {t2}'],
    [/^(\d+) XP · (\d+) to the next level$/, '{1} XP · {2} to the next level'],
    [/^✔ Quest done: (.+) · \+15 XP$/, '✔ Quest done: {t1} · +15 XP'],
    [/^Streak freezes: (\d) of 2\. A freeze saves your streak when you miss one day\. You earn one for every 7 days in a row\.$/, 'Streak freezes: {1} of 2. A freeze saves your streak when you miss one day. You earn one for every 7 days in a row.'],
    [/^Step (\d+) \/ (\d+)$/, 'Step {1} / {2}'],
    [/^Step (\d+)$/, 'Step {1}'],
    [/^(\d+) \/ 4 edges marked$/, '{1} / 4 edges marked'],
    [/^(\d+) moves – the fewest possible$/, '{1} moves – the fewest possible'],
    [/^(\d+) moves$/, '{1} moves'],
    [/^(\d+) stickers to go$/, '{1} stickers to go'],
    [/^(\d+) of (\d+) learned$/, '{1} of {2} learned'],
    [/^(\d+) learning$/, '{1} learning'],
    [/^(\d+) of (\d+) steps done$/, '{1} of {2} steps done'],
    [/^(\d+) of (\d+) done( ✔)?$/, '{1} of {2} done{3}'],
    [/^(\d+) of (\d+)$/, '{1} of {2}'],
    [/^last (\d+) solves$/, 'last {1} solves'],
    [/^Clear all (.+) times$/, 'Clear all {1} times'],
    [/^Delete every saved (.+) time, including the best\? This cannot be undone\.$/, 'Delete every saved {1} time, including the best? This cannot be undone.'],
    [/^Replace everything on this device \(favourites, progress, times\) with the backup from (.+)\?$/, 'Replace everything on this device (favourites, progress, times) with the backup from {1}?'],
    [/^best (.+)$/, 'best {1}'],
    [/^slowest (.+)$/, 'slowest {1}'],
    [/^challenge — time to beat: (.+)$/, 'challenge — time to beat: {1}'],
    [/^You: (.+)$/, 'You: {1}'],
    [/^Friend: (.+)$/, 'Friend: {1}'],
    [/^fastest (.+)$/, 'fastest {1}'],
    [/^mean (.+)$/, 'mean {1}'],
    [/^((?:Pair joined|Corner above the slot)[^.]+)\. ([^.]+)\. ([^.]+)\.$/, '{t1}. {t2}. {t3}.'],
    [/^((?:Pair joined|Corner above the slot)[^.]+)\. ([^.]+)\.$/, '{t1}. {t2}.'],
    [/^(Corner [^·]+) · (edge .+)$/, '{t1} · {t2}'],
    [/^The last corner and edge of the right block are missing\. Corner: (.+?)\. Edge: (.+?)\. The algorithm leaves the middle slice turned; that is fine, the last six edges come later\.$/, 'The last corner and edge of the right block are missing. Corner: {t1}. Edge: {t2}. The algorithm leaves the middle slice turned; that is fine, the last six edges come later.'],
    [/^The last corner and edge of the right block are missing\. Corner: (.+?)\. Edge: (.+?)\.$/, 'The last corner and edge of the right block are missing. Corner: {t1}. Edge: {t2}.'],
    [/^Picture 1 of (\d+): hold any side towards the camera and fit it into the white outline\.$/, 'Picture 1 of {1}: hold any side towards the camera and fit it into the white outline.'],
    [/^Picture (\d+) of (\d+): turn the puzzle so that it looks like the small picture\. The sides you already scanned show their colours\. Fit the side facing you into the white outline\.$/, 'Picture {1} of {2}: turn the puzzle so that it looks like the small picture. The sides you already scanned show their colours. Fit the side facing you into the white outline.'],
    [/^(\d) of 6 sides scanned$/, '{1} of 6 sides scanned'],
    [/^(\d+) of (\d+) sides scanned$/, '{1} of {2} sides scanned'],
    [/^Turn the cube so that the (.+) centre faces you and the (.+) centre is on top\. What colour is the sticker with the ring\?$/, 'Turn the cube so that the {t1} centre faces you and the {t2} centre is on top. What colour is the sticker with the ring?'],
    [/^(.+) · ([UD][FBLR] \+ [UD][FBLR])$/, '{t1} · {2}'],
    [/^Flipped edges at: ([A-Z, ]+)\.$/, 'Flipped edges at: {1}.'],
    [/^Flipped edges at: ([A-Z, ]+)\. The left and right edge are at: ([A-Z, ]+)\.$/, 'Flipped edges at: {1}. The left and right edge are at: {2}.'],
    [/^Flipped edges at: ([A-Z, ]+)\. The left and right edge are at: ([A-Z, ]+)\. The centres of the middle strip are a quarter turn off\.$/, 'Flipped edges at: {1}. The left and right edge are at: {2}. The centres of the middle strip are a quarter turn off.'],
    [/^These edges change places: ([A-Z, ]+)\.$/, 'These edges change places: {1}.'],
    [/^(\d+) solves$/, '{1} solves'],
    [/^(\d+) cases$/, '{1} cases'],
    [/^(\d+) sets and ([\d,]+) cases\. Each one plays on the 3D cube\.$/, '{1} sets and {2} cases. Each one plays on the 3D cube.'],
    [/^More (.+) sets$/, 'More {1} sets'],
    [/^(\d+) products$/, '{1} products'],
    [/^(\d+) algorithms$/, '{1} algorithms'],
    [/^(\d+) steps$/, '{1} steps'],
    [/^(.+) \((Even|Odd)\)$/, '{t1} ({t2})'], // Square-1 cube shape with parity: a case name and which parity
    [/^Each bar is (.+) s wide$/, 'Each bar is {1} s wide'],
    [/^★ New best!\s+(.*)$/, '★ New best!   {1}'],
    [/^The answer plays after (.+) s$/, 'The answer plays after {1} s'],
    [/^The (right|left|top|bottom|front|back) face, (.+)\.$/, 'The {t1} face, {t2}.'],
    [/^Wide turn: the (right|left|top|bottom|front|back) face and the middle layer next to it, (.+)\.$/, 'Wide turn: the {t1} face and the middle layer next to it, {t2}.'],
    [/^The middle layer between left and right, (.+) as seen from the left \(like L\)\.$/, 'The middle layer between left and right, {t1} as seen from the left (like L).'],
    [/^The middle layer between top and bottom, (.+) as seen from below \(like D\)\.$/, 'The middle layer between top and bottom, {t1} as seen from below (like D).'],
    [/^The middle layer between front and back, (.+) as seen from the front \(like F\)\.$/, 'The middle layer between front and back, {t1} as seen from the front (like F).'],
    [/^The whole cube, (.+) in the direction of ([RUF])\.$/, 'The whole cube, {t1} in the direction of {2}.'],
    [/^No piece has the colours (.+)\. Pick another colour\.$/, 'No piece has the colours {t1}. Pick another colour.'],
    [/^The piece (.+) is already on the cube\. Pick another colour\.$/, 'The piece {t1} is already on the cube. Pick another colour.'],
    [/^There is a piece with the colours (.+)\. No such piece exists — check those stickers\.$/, 'There is a piece with the colours {t1}. No such piece exists — check those stickers.'],
    [/^The piece (.+) appears twice\. Check those stickers\.$/, 'The piece {t1} appears twice. Check those stickers.'],
    [/^Your cube, solved the way the beginner course teaches it\. Press Play, or go move by move with Next and copy each turn on your cube\. Hold it as shown: (\w+) centre on top, (\w+) centre facing you — and do not turn the whole cube while you follow\.$/,
      'Your cube, solved the way the beginner course teaches it. Press Play, or go move by move with Next and copy each turn on your cube. Hold it as shown: {t1} centre on top, {t2} centre facing you — and do not turn the whole cube while you follow.'],
    [/^Hold your cube like the picture: (\w+) centre on top, (\w+) centre facing you\. Pick a colour, then tap every sticker of that colour\. Drag the cube to see the other sides\. Tap a sticker again to clear it\.$/,
      'Hold your cube like the picture: {t1} centre on top, {t2} centre facing you. Pick a colour, then tap every sticker of that colour. Drag the cube to see the other sides. Tap a sticker again to clear it.'],
    [/^Hold your cube with the (\w+) centre on top and the (\w+) centre facing you\. Pick an edge below, then click the spot on the big cube where that edge's (\w+) sticker is\. Drag the cube to reach the back and the bottom\.$/,
      "Hold your cube with the {t1} centre on top and the {t2} centre facing you. Pick an edge below, then click the spot on the big cube where that edge's {t3} sticker is. Drag the cube to reach the back and the bottom."],
    [/^Hold your cube with the (\w+) centre on top and the (\w+) centre facing you\. Pick an edge below, then tap the spot on the big cube where that edge's (\w+) sticker is\. Drag the cube to reach the back and the bottom\.$/,
      "Hold your cube with the {t1} centre on top and the {t2} centre facing you. Pick an edge below, then tap the spot on the big cube where that edge's {t3} sticker is. Drag the cube to reach the back and the bottom."],
    [/^Hold your 5x5 like the picture: (\w+) middle piece on top, (\w+) middle piece facing you\. The six middle pieces are already filled in\. Pick a colour, then tap every sticker of that colour\. Drag the cube to see the other sides\. Tap a sticker again to clear it\.$/,
      'Hold your 5x5 like the picture: {t1} middle piece on top, {t2} middle piece facing you. The six middle pieces are already filled in. Pick a colour, then tap every sticker of that colour. Drag the cube to see the other sides. Tap a sticker again to clear it.'],
    [/^Hold your 5x5 like the picture: (\w+) middle piece on top, (\w+) middle piece facing you\. The six middle pieces are already filled in\. Pick a colour, then click every sticker of that colour\. Drag the cube to see the other sides\. Click a sticker again to clear it\.$/,
      'Hold your 5x5 like the picture: {t1} middle piece on top, {t2} middle piece facing you. The six middle pieces are already filled in. Pick a colour, then click every sticker of that colour. Drag the cube to see the other sides. Click a sticker again to clear it.'],
    [/^Wide turn: the two (right|left|top|bottom|front|back) layers together, (.+)\.$/, 'Wide turn: the two {t1} layers together, {t2}.'],
    [/^Wide turn: the three (right|left|top|bottom|front|back) layers together \(up to the middle\), (.+)\.$/, 'Wide turn: the three {t1} layers together (up to the middle), {t2}.'],
    [/^Only the second layer from the (right|left|top|bottom|front|back), (.+)\.$/, 'Only the second layer from the {t1}, {t2}.'],
    [/^Wide turn: the three (right|left|top|bottom|front|back) layers together \(half the cube\), (.+)\.$/, 'Wide turn: the three {t1} layers together (half the cube), {t2}.'],
    [/^Only the third layer from the (right|left|top|bottom|front|back), (.+)\.$/, 'Only the third layer from the {t1}, {t2}.'],
    [/^Find the corner with the colours (\w+), (\w+) and (\w+) on your 2x2\. Hold it at the bottom back left with \w+ facing down, like the coloured corner in the picture \(drag the cube to see it\)\. Then pick a colour and tap every sticker of that colour\.$/,
      'Find the corner with the colours {t1}, {t2} and {t3} on your 2x2. Hold it at the bottom back left with {t1} facing down, like the coloured corner in the picture (drag the cube to see it). Then pick a colour and tap every sticker of that colour.'],
    [/^(\w+)–(\w+)$/, '{t1}–{t2}'],
    [/^(\w+)–(\w+)–(\w+)$/, '{t1}–{t2}–{t3}'],
    [/^The ([\w–]+) (corner|edge|centre piece) moves from the (top layer|middle layer|bottom layer) to the (top layer|middle layer|bottom layer)\.$/, 'The {t1} {t2} moves from the {t3} to the {t4}.'],
    [/^The ([\w–]+) (corner|edge|centre piece) moves to another place in the (top layer|middle layer|bottom layer)\.$/, 'The {t1} {t2} moves to another place in the {t3}.'],
    [/^The ([\w–]+) (corner|edge|centre piece) turns in place\.$/, 'The {t1} {t2} turns in place.'],
    [/^(\d+) pieces move\. Each one has a white outline\.$/, '{1} pieces move. Each one has a white outline.'],
    [/^(\d+) pieces move, too many to mark\. Press Play and watch\.$/, '{1} pieces move, too many to mark. Press Play and watch.'],
    [/^Video by (.+) on YouTube$/, 'Video by {1} on YouTube'],
    [/^Search YouTube: (.+)$/, 'Search YouTube: {t1}'],
    [/^Which (2x2|3x3|4x4|5x5|6x6|7x7|Pyraminx|Skewb|Megaminx|Square-1|Clock|FTO) to buy\?$/, 'Which {1} to buy?'],
    [/^(.+) tutorials$/, '{t1} tutorials'],
    [/^New badge: (.+)$/, 'New badge: {t1}'],
    [/^✔ Daily goal reached: (\d+) today$/, '✔ Daily goal reached: {1} today'],
    [/^(\d+)-day streak$/, '{1}-day streak'],
    [/^today (\d+) \/ (\d+)$/, 'today {1} / {2}'],
    [/^(\d+) days$/, '{1} days'],
    [/^1 day$/, '1 day'],
    [/^Days in a row with practice\. Longest so far: (\d+)\. A trainer rating, a quiz answer, a timed solve or a finished course step counts\.$/,
      'Days in a row with practice. Longest so far: {1}. A trainer rating, a quiz answer, a timed solve or a finished course step counts.'],
    [/^Your time today: (.+)\. A new scramble comes tomorrow\.$/, 'Your time today: {1}. A new scramble comes tomorrow.'],
    [/^Nothing is due right now\. Next review in (.+)\.$/, 'Nothing is due right now. Next review in {t1}.'],
    [/^(\d+) min$/, '{1} min'],
    [/^(\d+) h$/, '{1} h'],
    [/^1 day$/, '1 day'],
    [/^(\d+) days$/, '{1} days'],
    [/^Your time: (.+) s$/, 'Your time: {1} s'],
    [/^your average for this case: (.+) s$/, 'your average for this case: {1} s'],
    [/^(.+) \(mirrored\)$/, '{1} (mirrored)'],
    [/^Inverse of (OLL \d+), Can be written as commutator (\[.+\])$/, 'Inverse of {1}, can be written as commutator {2}'],
    [/^Inverse of (.+)$/, 'Inverse of {t1}'],
    [/^Mirror of (.+)$/, 'Mirror of {t1}'],
    [/^([UZH] Perm|X Perm \d|Swirl Perm \d|Wat Perm \d): the (.+) centres are out of place\.$/, '{1}: the {t2} centres are out of place.'],
    [/^(Short 'n Easy|Reducing to Vertical U Perm|Reducing to Horizontal CCW U Perm \(From Pi\)|Reducing to Horizontal CW U Perm \(From Pi\)|Pi \+ Easy Horizontal U Perms|Peanut \+ Horizontal U Perms|Pi \+ Z Perm Conjugates|Peanut \+ Z Perm Conjugates|Peanut \+ U Perm Conjugates|Actual Pure Pi and U perm|Reduce to Pure Pi \(From Peanut\)|Reduce to Triple Sledge \(From Pi\)|Front Opp|Right Opp|Right Bar|Front Bar) (\d+)$/, '{t1} {2}'],
    [/^(\d|[A-Z]{2})-flip ((?:U|Z|H)-PLL(?: [ab])?)$/, '{1}-flip {2}'],
    [/^(\w+) oriented$/, '{1} oriented'],
    [/^(2|4|[A-Z]{2}) Flip$/, '{1} Flip'],
    [/^(.+) \((more cases|extra cases|extra L5C cases)\)$/, '{t1} ({t2})'],
    [/^Cases I am learning \((\d+)\)$/, 'Cases I am learning ({1})'],
    [/^★ Favourites \((\d+)\)$/, '★ Favourites ({1})'],
  ];
  // Combinations: "A · B", "✔ A", "A (12)", "A / B" — each part is translated on its own.
  const JOINS = [
    [/^✔ (.+)$/, (m, t) => '✔ ' + t(m[1])],
    [/^· (.+)$/, (m, t) => '· ' + t(m[1])],
    [/^(.+?)(\s+·\s+)(.+)$/, (m, t) => t(m[1]) + m[2] + t(m[3])],
    [/^(.+) \((\d+)\)$/, (m, t) => t(m[1]) + ' (' + m[2] + ')'],
    [/^(.+?) \/ (.+)$/, (m, t) => t(m[1]) + ' / ' + t(m[2])],
  ];
  let lang = window.TT_LANG_CODE || '', dict = null; // tt-load.js has already chosen the page's language (from the address, the saved choice or the browser)
  if (!lang) try { lang = localStorage.getItem('tt-lang') || ''; } catch (e) { /* ignore */ }
  if (window.__ttNoSave) { const q = /[?&]lang=([a-z]{2})\b/.exec(location.search); if (q) lang = q[1]; } // no storage: the chosen language rides in the address
  if (!lang) lang = (navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!LANGS[lang]) lang = 'en';

  function find(text) { // translation or null
    if (Object.prototype.hasOwnProperty.call(dict, text)) return dict[text];
    for (const [re, key] of PATTERNS) {
      const m = re.exec(text);
      if (m && dict[key]) return dict[key].replace(/\{(t?)(\d)\}/g, (_, sub, i) => (m[i] ? find(m[i]) || m[i] : ''));
    }
    for (const [re, build] of JOINS) {
      const m = re.exec(text);
      if (!m) continue;
      let hit = false;
      const out = build(m, (part) => { const r = find(part); if (r !== null) hit = true; return r === null ? part : r; });
      if (hit) return out;
    }
    // several short sentences or parts in a row: translate each part by itself
    const bits = text.match(/[^.;]+[.;]?\s*/g);
    if (bits && bits.length > 1 && bits.join('') === text) {
      const cjk = lang === 'zh' || lang === 'ja', out = [];
      for (const b of bits) {
        const m = /^(.*?)([.;]?)\s*$/.exec(b), r = find(m[1]) || (/^[a-z]/.test(m[1]) ? find(m[1][0].toUpperCase() + m[1].slice(1)) : null);
        if (r === null) return null;
        out.push(r + (m[2] === '.' ? (cjk ? '。' : lang === 'hi' ? '।' : '.') : m[2] === ';' ? (cjk ? '；' : ';') : ''));
      }
      return out.join(cjk ? '' : ' ');
    }
    return null;
  }
  // The table is loaded right after this file, so app.js can already ask for text while the page is still being built
  // (before DOMContentLoaded): use the table as soon as it is there, or those texts stay English.
  const t = (text) => { if (!dict && lang !== 'en' && window.TT_LANG) dict = window.TT_LANG; return dict ? find(String(text)) || text : text; };

  const done = new WeakMap(); // text node -> the text we put there
  function node(n) {
    if (n.nodeType === 3) {
      const raw = n.nodeValue;
      if (done.get(n) === raw) return;
      const core = raw.trim();
      if (core.length < 2 || !/[A-Za-z]/.test(core)) return;
      const out = find(core);
      if (out === null || out === core) return;
      const next = raw.replace(core, () => out);
      done.set(n, next);
      n.nodeValue = next;
    } else if (n.nodeType === 1) {
      if (n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.classList.contains('notr')) return;
      for (const a of ['title', 'placeholder', 'aria-label']) {
        const v = n.getAttribute(a);
        if (v && n['_tt' + a] !== v) { const out = find(v); if (out !== null && out !== v) { n['_tt' + a] = out; n.setAttribute(a, out); } }
      }
      if (n.classList.contains('mv')) return; // move chips: the tooltip is translated, the move letters are not
      if (n.tagName !== 'CANVAS') for (const c of n.childNodes) node(c);
    }
  }
  function start() {
    document.documentElement.lang = lang;
    const ti = find(document.title); if (ti) document.title = ti;
    const md = document.querySelector('meta[name="description"]');
    if (md) { const d = find(md.getAttribute('content') || ''); if (d) md.setAttribute('content', d); }
    node(document.body);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(node);
        else node(m.target);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
  }
  window.i18n = {
    LANGS, t,
    get lang() { return lang; },
    set(code) {
      try { localStorage.setItem('tt-lang', code); } catch (e) { /* ignore */ }
      // the same screen in the other language: its own address (/de/..., English at the root)
      const to = window.TT_NAV && window.TT_NAV.langUrl(code);
      if (to) { location.href = to; return; }
      if (window.__ttNoSave) { location.replace(location.pathname + '?lang=' + code + location.hash); return; } // nothing survives a reload: keep it in the address
      location.reload();
    },
  };
  // tt-load.js fetches the table (lang/<code>.js) together with the app and calls boot() once the app has drawn its first screen
  let booted = false;
  window.i18n.boot = () => { if (booted) return; booted = true; if (lang !== 'en') { dict = window.TT_LANG || null; if (dict) start(); } };
})();

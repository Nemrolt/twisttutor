// The site's content, put together once from the data files: the algorithm sets, the courses, and the learning paths
// (what each set and course is, in one line and a short text). Used by the app (app.js), the printable sheets
// (print/sheet.js) and the page generator (tools/build.mjs), so the pages and the app always show the same.
// Runs in the browser after the data files, and in Node (tools/) in a context with the same window globals.
(function (root) {
  'use strict';
  if (root.TT_SITE) return; // already put together
  const window = root;
  const SETS = window.ALG_SETS;
  // The cross is normally solved by feel, so this is a small home-made set: one white edge into the front-bottom spot.
  SETS.unshift({ id: 'Cross', n: 'Cross', g: [{ n: 'One edge to the front-bottom spot', c: [
    { n: 'On top, white up', a: [{ m: 'F2' }] },
    { n: 'On top, white front', a: [{ m: "U' R' F R" }] },
    { n: 'Middle right, white right', a: [{ m: 'F' }] },
    { n: 'Middle left, white left', a: [{ m: "F'" }] },
    { n: 'Middle right, white front', a: [{ m: "D R' D'" }] },
    { n: 'Middle left, white front', a: [{ m: "D' L D" }] },
    { n: 'In place but flipped', a: [{ m: "F D' L D" }] },
  ] }] });
  { // late additions to the Skewb sets: the two extra advanced cases join their groups, the intermediate set goes in front of the advanced one
    const take = (id) => { const i = SETS.findIndex((s) => s.id === id); return i < 0 ? null : SETS.splice(i, 1)[0]; };
    const more = take('Skewb-Advanced-More'), inter = take('Skewb-Intermediate'), at = SETS.findIndex((s) => s.id === 'Skewb-Sarah');
    take('Skewb-Advanced-More-L5C'); // the same algorithms as the L5C set
    if (more && at >= 0) for (const g of more.g) { const t = SETS[at].g.find((x) => x.n === g.n); if (t) t.c.push(...g.c); else SETS[at].g.push(g); }
    // two printed entries of the advanced set show a case that is already in the set under another name
    if (more && at >= 0) for (const g of SETS[at].g) g.c = g.c.filter((k) => k.n !== 'Pi + Z Perm Conjugates 2' && k.n !== 'Peanut + Wat Perm 3');
    if (inter) SETS.splice(at < 0 ? SETS.length : at, 0, inter);
    // cases added later to a set: each such object names its set in `into`; its groups join that set, numbered groups stay in order
    for (const add of SETS.filter((s) => s.into)) {
      take(add.id);
      const t = SETS.find((s) => s.id === add.into); if (!t) continue;
      for (const g of add.g) { const old = t.g.find((x) => x.n === g.n); if (old) old.c.push(...g.c); else t.g.push(g); }
      const num = (g) => { const m = /^(?:OLL|PLL) (\d+)$/.exec(g.n); return m ? +m[1] : null; };
      if (t.g.every((g) => num(g) !== null)) t.g.sort((a, b) => num(a) - num(b));
    }
  }
  // set names that carry a person's name are shown under a neutral name (the ids stay as they are, so links and progress keep working)
  for (const s of SETS) if (/^Sarah's (Advanced|Intermediate)\b/.test(s.n || '')) s.n = s.n.replace(/^Sarah's (Advanced|Intermediate)\b/, '$1 method');
  const BEGIN = window.LEARN_SET; // beginner course: steps with explanations and playable examples
  const EXTRA = window.EXTRA_COURSES || []; // more 3x3 courses: faster CFOP, Roux, blindfolded
  const MORE = EXTRA.concat(window.MORE_SETS || []); // then the courses for other puzzles
  const COURSES = [BEGIN, ...MORE];
  // videos for single steps: each step gets the part of a video that teaches it; a course without its own videos gets the whole video on top
  for (const c of COURSES) { const sv = (window.STEP_VIDEOS || {})[c.id || 'Beginner']; if (!sv) continue;
    if (sv.v && !c.v) { c.v = [sv.v]; c.vnote = 'The video shows the same steps. Some details are done a little differently there. Both ways work, pick one.'; }
    for (const g of c.g) { const m = /Step (\d+)/.exec(g.n), e = sv.steps[m ? m[1] : 0], t = (sv.tops || {})[m ? m[1] : 0];
      if (e) g.v = [Object.assign({}, e[0], { s: e[1], label: e[2] })];
      if (t) g.vtop = [Object.assign({}, t[0], { s: t[1], label: t[2] })];
      const o = (sv.own || {})[m ? m[1] : 0]; if (o) g.own = o; }
    if (sv.ownTop) c.v = (c.v || []).concat(sv.ownTop); } // 0: a first step without a number; tops: a video part shown above the text
  for (const m of MORE) if (!m.nocases) SETS.push({ id: m.id + '-algs', n: 'Course cases', size: m.size, puzzle: m.puzzle, model: m.model, alt: m.alt, g: m.g.filter((g) => g.c.length && !/The moves$/.test(g.n)).map((g) => ({ n: g.n, c: g.c.map((k) => Object.assign({}, k)) })) });
  { const first = SETS[0], rest = SETS.slice(1), isCourse = (x) => /-algs$/.test(x.id);
    SETS.splice(0, SETS.length, first, ...rest.filter((x) => !x.size && !x.puzzle), ...rest.filter((x) => (x.size || x.puzzle) && isCourse(x)), ...rest.filter((x) => (x.size || x.puzzle) && !isCourse(x))); }
  const famOf = (a) => a.puzzle || (a.size && a.size !== 3 ? a.size + 'x' + a.size : '3x3'); // which puzzle a set belongs to
  const FAMS = ['3x3', '2x2', '4x4', '5x5', '6x6', 'Pyraminx', 'Skewb', 'Megaminx', 'Square-1']; // the puzzles, always in this order
  const LEARN_FAMS = [...FAMS, 'Clock']; // the Learn page also has a Clock course; the Clock is no puzzle anywhere else (no model, no algorithm sets), so it stays out of FAMS
  // The learning path of every algorithm set: one line per set. Adding a set later = adding one line here.
  //   m: the method (3x3) or the puzzle (other puzzles)   p: place in the learning order   lv: 1 = main path, 2 = advanced, 3 = experts (2 and 3 sit in the fold)
  //   first / next: ids of sets or courses to learn before / after it   line: one short line for the list   text: the explanation shown above the cases
  // A set that is missing here still shows, at the end of its puzzle's list.
  const PATH = [
    { id: 'F2L', m: 'CFOP', p: 1, lv: 1, first: ['CFOP2'], next: ['2-Look-OLL', 'Advanced-F2L'], line: 'Pair up a corner and its edge, then put both in.', text: 'F2L means "first two layers". After the cross, you bring a bottom corner and its edge together in the top layer and put the pair into its place. Four pairs, and the bottom two layers are done. Try to solve the pairs by understanding first, then compare with these cases to find shorter ways.' },
    { id: '2-Look-OLL', m: 'CFOP', p: 2, lv: 1, first: ['F2L'], next: ['2-Look-PLL'], line: 'Turn the top yellow in two easy steps.', text: 'OLL means turning all top stickers yellow. The two-look way does it in two looks. Look 1: look only at the 4 edges on top, not at the corners. You see a dot, an L or a bar. Do that case, and you have a yellow cross. Look 2: now look only at the corners and find the picture that matches. 10 algorithms in all.' },
    { id: '2-Look-PLL', m: 'CFOP', p: 3, lv: 1, first: ['2-Look-OLL'], next: ['PLL'], line: 'Move the top pieces to their places in two steps.', text: 'PLL means moving the top pieces to their right places once the top is yellow. The two-look way does the corners first, then the edges. After it the cube is solved.' },
    { id: 'PLL', m: 'CFOP', p: 4, lv: 1, first: ['2-Look-PLL'], next: ['OLL'], line: 'All top pieces to their places in one go.', text: 'The full set: 21 cases, each solved with one algorithm, so the last step needs only one look. Learn it before full OLL, two or three new cases a week.' },
    { id: 'OLL', m: 'CFOP', p: 5, lv: 1, first: ['2-Look-OLL'], next: ['Winter-Variation', 'COLL'], line: 'The whole top yellow in one go.', text: 'The full set: 57 cases, each turning the whole top yellow with one algorithm. It is the biggest set of the main path, so take your time: two or three new cases a week, repeated every day.' },
    { id: 'Advanced-F2L', m: 'CFOP', p: 5.5, lv: 2, first: ['F2L'], next: ['Expert-F2L'], line: 'When a corner or an edge is stuck in the wrong slot.', text: 'Sometimes one piece of your pair sits in a slot where it does not belong. Normally you take it out first and then build the pair. These algorithms do both in one go. They only work when that other slot is still open: its own pair is not in yet. 36 cases: in 18 the edge is stuck, in 18 the corner is stuck. Learn F2L first. For advanced solvers.' },
    { id: 'Winter-Variation', m: 'CFOP', p: 6, lv: 2, first: ['F2L', 'OLL'], next: ['VLS'], line: 'Last pair in, top corners yellow at the same time.', text: 'Used when the top already has a yellow cross and the last F2L pair is ready to go in. The algorithm puts the pair in and turns all top corners yellow at the same time, so OLL is skipped. For advanced solvers.' },
    { id: 'Summer-Variation', m: 'CFOP', p: 6.5, lv: 2, first: ['Winter-Variation'], next: [], line: "Like Winter Variation, for a last pair that goes in with R U R'.", text: "The partner of Winter Variation. Used when the top already has a yellow cross and the last F2L pair is ready to go in with R U R'. The algorithm puts the pair in and turns all top corners yellow at the same time, so OLL is skipped. Learn it after Winter Variation. For advanced solvers." },
    { id: 'COLL', m: 'CFOP', p: 7, lv: 2, first: ['OLL', 'PLL'], next: ['ZBLL'], line: 'The top corners fully solved in one go.', text: 'Used when the top has a yellow cross after F2L. One algorithm turns the corners yellow and also puts them in their places. Only the edges are left, and they take one of the four edge cases of PLL. For advanced solvers.' },
    { id: 'VHLS', m: 'CFOP', p: 8, lv: 2, first: ['F2L', '2-Look-OLL'], next: ['COLL', 'ZBLL'], line: 'Last pair in, top edges yellow at the same time.', text: 'While you put in the last F2L pair, the algorithm also turns the four top edges yellow, so the yellow cross is done for free. Then a set like COLL or ZBLL finishes the top. For advanced solvers.' },
    { id: 'Expert-F2L', m: 'CFOP', p: 8.5, lv: 3, first: ['Advanced-F2L'], next: [], line: 'When both pieces of a pair sit in slots.', text: 'Here both pieces of your pair sit in slots, and at least one of them is in the wrong place. One algorithm takes them out and puts the pair in. It only works when one other slot is still open: its own pair is not in yet. 17 cases. These are the easy ones, not every case of this kind. Learn Advanced F2L first. For experts.' },
    { id: 'VLS', m: 'CFOP', p: 9, lv: 3, first: ['Winter-Variation'], next: [], line: 'Last pair in and the whole top yellow, even with flipped edges.', text: 'It continues where Winter Variation stops: the last pair goes in and the whole top turns yellow, also when some top edges are not yellow yet. A very large set, for experts.' },
    { id: 'OLLCP', m: 'CFOP', p: 10, lv: 3, first: ['OLL', 'COLL'], next: [], line: 'Top yellow and corners in place in one go.', text: 'Like OLL, but the algorithm also puts the top corners in their places. Only the edges are left, with one of the four edge cases of PLL. Hundreds of cases, for experts.' },
    { id: 'ZBLL', m: 'CFOP', p: 11, lv: 3, first: ['COLL', 'VHLS'], next: [], line: 'The whole top layer in one go after a yellow cross.', text: 'When the top has a yellow cross after F2L, one algorithm solves the whole top layer. Hundreds of cases: a long project for experts.' },
    { id: 'ZBLS', m: 'CFOP', p: 12, lv: 3, first: ['VHLS'], next: ['ZBLL'], line: 'Last pair in, top edges yellow, from any pair position.', text: 'The full version of VHLS: whatever position the last F2L pair is in, one algorithm puts it in and turns the four top edges yellow. Then ZBLL can finish the top in one more step. 302 cases, for experts.' },
    { id: 'CLS', m: 'CFOP', p: 13, lv: 3, first: ['Winter-Variation'], next: ['PLL'], line: 'Last corner in, top corners yellow at the same time.', text: 'Used when the last F2L edge is already in its place but its corner is not, and the top has a yellow cross. One algorithm puts the corner in and turns the top corners yellow, so the whole top is yellow. For experts.' },
    { id: 'ELL', m: 'CFOP', p: 14, lv: 3, first: ['OLL', 'PLL'], next: [], line: 'The four top edges in one go, when the corners are done.', text: 'Used when the four top corners are already solved. One algorithm turns and moves the four top edges, and the cube is solved. 29 cases, for experts.' },
    { id: 'TSLE', m: 'CFOP', p: 15, lv: 3, first: ['ZZ'], next: ['TTLL'], line: 'Part one of the ZZ-CT finish.', text: 'For ZZ solvers. The last F2L edge goes in while every corner is turned so that white or yellow faces up or down. The last corner does not have to be in its place yet. TTLL comes next.' },
    { id: 'TTLL', m: 'CFOP', p: 16, lv: 3, first: ['TSLE'], next: [], line: 'Part two of the ZZ-CT finish.', text: 'After TSLE, one algorithm puts the last bottom corner in and moves all top pieces to their places, and the cube is solved. 72 cases, for experts.' },
    { id: '2GLL', m: 'CFOP', p: 11.5, lv: 3, first: ['COLL'], next: [], line: 'The whole top layer with only R and U turns.', text: 'Used when the top has a yellow cross and the top layer can be solved with right and top turns only, which ZZ solvers often set up. One algorithm solves the whole top layer. 80 cases; the four cases where only edges move are the U, H and Z perms of PLL. For experts.' },
    { id: 'ELS', m: 'CFOP', p: 12.9, lv: 3, first: ['F2L'], next: ['CLS'], line: 'Last edge in, top edges yellow at the same time.', text: 'The first half of MGLS. The last F2L edge goes into its slot while all four top edges turn yellow. The corner of that slot can be anywhere: CLS puts it in next. 21 cases, for experts.' },
    { id: 'OELLCP', m: 'CFOP', p: 14.5, lv: 3, first: ['OLL', 'PLL'], next: ['PLL'], line: 'Top edges yellow and corners in place, when the corners are yellow.', text: 'Used when the four top corners are already yellow but some top edges are not. One algorithm turns the edges yellow and puts the corners in their places, so only the edges are left: a U, H or Z perm. 13 cases, for experts.' },
    { id: 'OCLL', m: 'CFOP', p: 14.8, lv: 2, first: ['ZZ'], next: ['PLL'], line: 'The top corners yellow, for ZZ solvers.', text: 'Used in ZZ after the first two layers, when the four top edges are already yellow. One algorithm turns all top corners yellow, then PLL finishes the cube. Only 7 cases, the same as the corner step of 2-Look OLL. Learn it right after the ZZ course.' },
    { id: 'Mehta-6CO', m: 'CFOP', p: 16.5, lv: 2, first: ['Mehta'], next: [], line: 'The last six corners the right way round, for Mehta solvers.', text: 'Another way to do the corners in Mehta, after the belt and the edges. First put two corners that are already the right way round into the bottom right, then one algorithm turns the other corners the right way. This is the beginner form: 7 cases. Learn it after the Mehta course.' },
    { id: 'OH-PLL', m: 'OH', p: 1, lv: 1, first: ['PLL'], next: ['OH-OLL'], line: 'PLL with algorithms for one hand.', text: 'The same 21 cases as PLL, with algorithms that are comfortable to turn with one hand. Learn to solve with two hands first.' },
    { id: 'OH-OLL', m: 'OH', p: 2, lv: 1, first: ['OLL', 'OH-PLL'], next: [], line: 'OLL with algorithms for one hand.', text: 'The same 57 cases as OLL, with algorithms that are comfortable to turn with one hand.' },
    { id: 'COLL-OH', m: 'OH', p: 3, lv: 2, first: ['COLL', 'OH-OLL'], next: [], line: 'COLL with algorithms for one hand.', text: 'The same 40 cases as COLL, with algorithms that are comfortable to turn with one hand. Only needed for one-handed solving.' },
    { id: '2-Look-CMLL', m: 'Roux', p: 0.5, lv: 1, first: ['Roux'], next: ['CMLL'], line: 'The four top corners in two easy steps.', text: 'The two-look way into CMLL. First one of 7 algorithms turns the four top corners so that their top colour faces up, then a J perm or a Y perm puts them in their places. 9 algorithms instead of 42. Learn it first, then full CMLL.' },
    { id: 'CMLL', m: 'Roux', p: 1, lv: 1, first: ['Roux', '2-Look-CMLL'], next: ['LSE'], line: 'The four top corners in one go.', text: 'In Roux you first build two blocks: one on the left and one on the right side of the cube. CMLL then solves the four top corners with one algorithm; the top edges do not matter yet. The Roux course first teaches an easier way in two looks.' },
    { id: 'LSE', m: 'Roux', p: 2, lv: 1, first: ['CMLL', 'Roux'], next: ['EOLR'], line: 'The last six edges, the fast way.', text: 'LSE means "last six edges": after CMLL only six edges are left. First turn all six the right way, then put the left and the right edge in place, then finish the middle strip. Learn it when the easy way from the Roux course feels safe.' },
    { id: 'EOLR', m: 'Roux', p: 4, lv: 2, first: ['LSE'], next: [], line: 'The first two parts of LSE joined into one.', text: 'One algorithm turns the last six edges the right way and at the same time brings the left and the right edge to the bottom, ready to go in. For advanced Roux solvers.' },
    { id: 'SBLS', m: 'Roux', p: 3, lv: 3, first: ['Roux'], next: ['CMLL'], line: 'The last corner and edge of the right block.', text: 'The right block is done except one corner and one edge, and one algorithm puts both in. Most solvers do this step by feel; the set is for those who want every case ready.' },
    { id: 'CMLL-OH', m: 'Roux', p: 5, lv: 3, first: ['CMLL'], next: [], line: 'CMLL with algorithms for one hand.', text: 'The same cases as CMLL, with algorithms that are comfortable to turn with one hand. Only needed for one-handed solving.' },
    { id: 'Patterns', m: 'Fun', p: 1, lv: 1, first: [], next: [], line: 'Pretty pictures made from a solved cube.', text: 'Start with a solved cube and do the turns to make a picture, like stripes or a checkerboard. Not part of any method, just for fun.' },
    { id: '2x2-algs', m: '2x2', p: 1, lv: 1, first: ['2x2'], next: ['2x2-Ortega'], line: 'The cases of the 2x2 course.', text: 'The moves of the 2x2 course in one place: the white layer, the yellow face and the corners. With them you can solve the 2x2. Practise them here until they feel easy.' },
    { id: '2x2-Ortega', m: '2x2', p: 2, lv: 1, first: ['2x2-algs'], next: ['2x2-CLL'], line: 'Top yellow, then both layers at once.', text: 'A faster way to solve the 2x2. Make the bottom face white (the side colours do not have to match yet), turn the top yellow with one algorithm, then put the corners of both layers in place with one more.' },
    { id: '2x2-CLL', m: '2x2', p: 3, lv: 2, first: ['2x2-Ortega'], next: ['2x2-EG1'], line: 'The whole top layer in one go.', text: 'Build the complete first layer, with the side colours matching, then one algorithm solves the whole top layer. For advanced solvers.' },
    { id: '2x2-EG1', m: '2x2', p: 4, lv: 3, first: ['2x2-CLL'], next: ['2x2-EG2'], line: 'Like CLL, when two bottom corners next to each other are swapped.', text: 'You only make the bottom face white. When two neighbouring bottom corners are swapped, one algorithm solves the rest of the cube. For experts.' },
    { id: '2x2-EG2', m: '2x2', p: 5, lv: 3, first: ['2x2-EG1'], next: [], line: 'Like CLL, when two opposite bottom corners are swapped.', text: 'You only make the bottom face white. When two opposite bottom corners are swapped, one algorithm solves the rest of the cube. If the top is already solved and only two opposite bottom corners are swapped, turn the cube upside down and use the Ortega case "Diagonal swap on top". For experts.' },
    { id: 'LEG-1', m: '2x2', p: 6, lv: 3, first: ['2x2-EG1'], next: ['TCLL'], line: 'Like EG-1, with the solved bar on the left.', text: 'You only make the bottom face white. When the two bottom corners that match sit on the left and the two on the right are swapped, one algorithm solves the rest of the cube. For experts.' },
    { id: 'TCLL', m: '2x2', p: 7, lv: 3, first: ['2x2-CLL'], next: [], line: 'Like CLL, when one bottom corner is twisted.', text: 'The first layer is solved except one corner that sits in its place but is twisted. One algorithm fixes it and solves the top layer at the same time. For experts.' },
    { id: '4x4-algs', m: '4x4', p: 1, lv: 1, first: ['4x4'], next: ['4x4-Parity'], line: 'The cases of the 4x4 course.', text: 'The moves of the 4x4 course in one place: centres, edge pairs and the two parity fixes. After the centres and edges, the 4x4 is solved like a 3x3.' },
    { id: '4x4-Parity', m: '4x4', p: 2, lv: 1, first: ['4x4-algs'], next: ['4x4-PLL'], line: 'Fix the two problems a 3x3 never has.', text: 'Parity means a position that cannot happen on a 3x3: one edge pair flipped on top, or two edge pairs swapped at the very end. Each has its own algorithm. Every 4x4 solver needs these.' },
    { id: '4x4-PLL', m: '4x4', p: 3, lv: 2, first: ['PLL', '4x4-Parity'], next: ['4x4-OLL'], line: 'PLL cases with the swapped edge pairs fixed at the same time.', text: 'When the last layer has two edge pairs swapped, these algorithms fix that and put the top pieces in place together, instead of one after the other. Know the 3x3 PLL first. For advanced solvers.' },
    { id: '4x4-OLL', m: '4x4', p: 4, lv: 2, first: ['OLL', '4x4-Parity'], next: [], line: 'OLL cases with the flipped edge pair fixed at the same time.', text: 'When one edge pair on top is flipped, these algorithms fix it and turn the top yellow together. Know the 3x3 OLL first. For advanced solvers.' },
    { id: '5x5-algs', m: '5x5', p: 1, lv: 1, first: ['5x5'], next: ['5x5-L2C', '5x5-L2E'], line: 'The cases of the 5x5 course.', text: 'The moves of the 5x5 course in one place: centres, edges and the edge fix for the last edge. After the centres and edges, the 5x5 is solved like a 3x3.' },
    { id: '5x5-L2C', m: '5x5', p: 2, lv: 1, first: ['5x5-algs'], next: ['5x5-L2E'], line: 'The last two centres, every case.', text: 'For the end of the centres. Hold the cube so that the two unfinished centres are at the front and on top, and build a block of six (two bars of three) on the front centre. Then one of these 18 cases is left, each solved with a short algorithm. Learn it when the course feels easy and the last two centres take you long.' },
    { id: '5x5-L2E', m: '5x5', p: 3, lv: 1, first: ['5x5-L2C'], next: [], line: 'The last two edges, every case.', text: 'For the end of the edges. Hold the cube so that the two open edges are at the top front and the top back. One algorithm joins both. The first four cases are short; the other eight also do the work of the edge fix (parity), so you need no extra step.' },
    { id: '6x6-algs', m: '6x6', p: 1, lv: 1, first: ['6x6'], next: ['6x6-Parity'], line: 'The cases of the 6x6 course.', text: 'The moves of the 6x6 course in one place: centres, the colour check, the edge flip, the last edge and the two parities of the 3x3 stage. After the centres and edges, the 6x6 is solved like a 3x3.' },
    { id: '6x6-Parity', m: '6x6', p: 2, lv: 1, first: ['6x6-algs'], next: [], line: 'Every parity fix of the 6x6.', text: 'The last edge can have its outer or its inner pieces swapped, and the 3x3 stage can show a flipped edge or two swapped edges, as on the 4x4. One algorithm for each, five cases in all. Practise them until you can do them without the page.' },
    { id: 'Pyraminx-algs', m: 'Pyraminx', p: 1, lv: 1, first: ['Pyraminx'], next: ['Pyraminx-Keyhole'], line: 'The cases of the Pyraminx course.', text: 'The moves of the Pyraminx course in one place: the bottom edges and the last three edges. With them you can solve the Pyraminx. Practise them here until they feel easy.' },
    { id: 'Pyraminx-Keyhole', m: 'Pyraminx', p: 2, lv: 1, first: ['Pyraminx-algs'], next: ['Pyraminx-L4E'], line: 'Fill the last gap at the bottom, then the top edges.', text: 'In the Keyhole method the bottom is solved except one edge, which leaves a gap like a keyhole. First put that last bottom edge in, then solve the last three edges. A small set and a good step after the course.' },
    { id: 'Pyraminx-L4E', m: 'Pyraminx', p: 3, lv: 2, first: ['Pyraminx-Keyhole'], next: [], line: 'The last four edges in one go.', text: 'L4E means "last four edges". The tips, the corners and two bottom edges are solved first. Then one algorithm solves the four edges that are left. For advanced solvers.' },
    { id: 'Pyraminx-L3C', m: 'Pyraminx', p: 4, lv: 2, first: ['Pyra-1flip'], next: [], line: 'The big corners after the top, every case.', text: 'For top-first methods. When the top is solved, one algorithm puts the three lower big corners in place. The second group is for a top with one flipped edge, as in the 1-flip method: the algorithm flips it back at the same time. Then only the three bottom edges are left. 20 cases.' },
    { id: 'Skewb-algs', m: 'Skewb', p: 1, lv: 1, first: ['Skewb'], next: ['Skewb-L5C'], line: 'The cases of the Skewb course.', text: 'The moves of the Skewb course in one place: the first side, the top corners and the centres. Almost all of them are built from two short tricks, the sledgehammer and the hedgeslammer.' },
    { id: 'Skewb-L5C', m: 'Skewb', p: 2, lv: 1, first: ['Skewb-algs'], next: ['Skewb-Intermediate'], line: 'The last five centres in one go.', text: 'L5C means "last five centres". When all corners are solved and only centres are wrong, one algorithm moves them to their places. Some cases need a set-up move first. It replaces the two centre steps of the course.' },
    { id: 'Skewb-Intermediate', m: 'Skewb', p: 3, lv: 2, first: ['Skewb-algs'], next: ['Skewb-Sarah'], line: 'Short chains of sledgehammers and hedgeslammers.', text: 'Each case is solved with a sledgehammer or a hedgeslammer, or a short chain of them with a turn of the whole Skewb in between. A good step before the advanced set. For advanced solvers.' },
    { id: 'Skewb-Sarah', m: 'Skewb', p: 4, lv: 3, first: ['Skewb-Intermediate', 'Skewb-L5C'], next: [], line: 'Everything after the first side in one go.', text: 'After the first side, one algorithm solves the rest of the Skewb: the top corners and the centres together. More than a hundred cases, for experts.' },
    { id: 'Megaminx-algs', m: 'Megaminx', p: 1, lv: 1, first: ['Megaminx'], next: ['Megaminx-4LLL'], line: 'The cases of the Megaminx course.', text: 'The moves of the Megaminx course in one place: the white star, the corners and edges, the faces one by one and the steps of the grey face. With them you can solve the Megaminx.' },
    { id: 'Megaminx-4LLL', m: 'Megaminx', p: 2, lv: 1, first: ['Megaminx-algs'], next: ['Megaminx-OLL'], line: 'The last face in four steps.', text: 'The last face in four looks: turn the edges up, turn the corners up, put the edges in place, put the corners in place. A good step after the course.' },
    { id: 'Megaminx-OLL', m: 'Megaminx', p: 3, lv: 3, first: ['Megaminx-4LLL'], next: ['Megaminx-PLL'], line: 'The first two of the four steps in one go.', text: 'One algorithm turns all pieces of the last face the right way up, instead of edges first and corners after. A very large set, for experts.' },
    { id: 'Megaminx-PLL', m: 'Megaminx', p: 4, lv: 3, first: ['Megaminx-4LLL'], next: [], line: 'The last two of the four steps in one go.', text: 'One algorithm moves all pieces of the last face to their places, instead of edges first and corners after. A very large set, for experts.' },
    { id: 'Square-1-algs', m: 'Square-1', p: 1, lv: 1, first: ['Square-1'], next: ['Square-1-CO'], line: 'The cases of the Square-1 course.', text: 'The moves of the Square-1 course in one place: back to a cube, the middle layer, corners and edges to their layers and in place, and parity. With them you can solve the Square-1.' },
    { id: 'Square-1-CO', m: 'Square-1', p: 2, lv: 1, first: ['Square-1-algs'], next: ['Square-1-EO'], line: 'All corners to their layers in one go.', text: 'After the shape, the four top corners go to the top and the four bottom corners to the bottom. Seven cases, each with at most three slashes.' },
    { id: 'Square-1-EO', m: 'Square-1', p: 3, lv: 1, first: ['Square-1-CO'], next: ['Square-1-CP'], line: 'All edges to their layers in one go.', text: 'Every edge goes to its layer with one algorithm, instead of swapping one pair at a time. Seven cases.' },
    { id: 'Square-1-CP', m: 'Square-1', p: 4, lv: 1, first: ['Square-1-EO'], next: ['Square-1-EP'], line: 'The corners of both layers in place in one go.', text: 'Looks at the corners of the top and the bottom together and puts all of them in place with one short algorithm. Eight cases.' },
    { id: 'Square-1-Parity', m: 'Square-1', p: 5, lv: 1, first: ['Square-1-algs'], next: ['Square-1-EP'], line: 'Shorter algorithms for parity.', text: 'When one layer needs one swap of edges more than the other, one of these five algorithms fixes it. After it, the edges can be solved with the normal edge cases.' },
    { id: 'Square-1-EP', m: 'Square-1', p: 6, lv: 2, first: ['Square-1-CP', 'Square-1-Parity'], next: ['Square-1-CS'], line: 'The edges of both layers in place in one go.', text: 'All edges of the top and the bottom in place with one algorithm, when there is no parity. 49 cases, grouped by the top layer. The biggest step of the method.' },
    { id: 'Square-1-CS', m: 'Square-1', p: 7, lv: 2, first: ['Square-1-algs'], next: ['Square-1-CSP'], line: 'Every shape back to a cube.', text: 'One algorithm for each of the 169 shapes that are not a cube yet. Each case is named after its top shape and its bottom shape. Learn the short ones first.' },
    { id: 'Square-1-CSP', m: 'Square-1', p: 8, lv: 3, first: ['Square-1-CS'], next: [], line: 'Back to a cube without parity.', text: 'Every shape comes in two versions, one that would end with parity and one that would not. These algorithms bring the puzzle back to a cube and remove parity at the same time, so the end of the solve never needs the parity algorithm. For experts.' },
    { id: 'Square-1-OBL', m: 'Square-1', p: 9, lv: 3, first: ['Square-1-algs'], next: [], line: 'Another way: sort the colours of both layers together.', text: 'OBL means "orient both layers": after the shape, the top and bottom colours go to their layers in one step, corners and edges together. It belongs to a different method from the course. 185 cases, for experts.' },
  ];
  const PATH_OF = {};
  for (const r of PATH) PATH_OF[r.id] = r;
  // the ways to solve the 3x3 that have their own sets; ZZ and Petrus use the CFOP sets for the last layer
  const METHOD_INFO = [
    { id: 'CFOP', n: 'CFOP', short: 'CFOP', text: 'The most used way to solve: a cross, then the first two layers in pairs, then the top layer. The usual choice for beginners.' },
    { id: 'Roux', n: 'Roux', short: 'Roux', text: 'Build a block on the left and one on the right, then the top corners, then the last six edges. Fewer algorithms, more solving by feel.' },
    { id: 'OH', n: 'One-handed', short: 'One hand', text: 'The CFOP top-layer sets with algorithms for one hand. For when you already solve with two.' },
    { id: 'Fun', n: 'Patterns', short: 'Patterns', text: 'Pretty pictures to make on a solved cube. Just for fun.' },
  ];
  // The courses on the Learn page, per puzzle: one line per course. Adding a course later = adding one line here.
  //   fam: the puzzle   grp: 'main' = the numbered path, 'alt' = other speed methods instead of the main one, 'goal' = special goals ('alt' and 'goal' sit in folds)
  //   p: place in its group   first / next: ids of courses, sets or tools to learn before / after it   line: one short line for the list   text: what the course gets you, shown above its steps
  // A course that is missing here still shows, at the end of its puzzle's numbered list.
  const COURSE_PATH = [
    { id: 'Beginner', fam: '3x3', grp: 'main', p: 1, first: [], next: ['CFOP2', '2x2'], line: 'Never solved a cube? Start here and learn it layer by layer.', text: 'At the end you can solve the whole cube on your own.' },
    { id: 'CFOP2', fam: '3x3', grp: 'main', p: 2, first: ['Beginner'], next: ['FingerTricks', 'F2L', '2-Look-OLL', '2-Look-PLL'], line: 'You can solve it and want to get faster? This is the usual next step.', text: 'At the end you know how fast solvers work and which algorithm sets to practise next.' },
    { id: 'FingerTricks', fam: '3x3', grp: 'main', p: 3, first: ['Beginner'], next: ['2-Look-OLL', '2-Look-PLL'], line: 'Turn faster: learn which finger makes which turn.', text: 'At the end you know how to hold the cube and which finger makes each turn.' },
    { id: 'Roux', fam: '3x3', grp: 'alt', p: 1, first: ['Beginner', 'DRILL'], next: ['2-Look-CMLL', 'CMLL', 'LSE'], line: 'Two blocks on the sides, then the top. Fewer turns than CFOP and almost no turning of the whole cube.', text: 'A full Roux solve in six steps. The top corners come the easy way first, in two looks.' },
    { id: 'ZZ', fam: '3x3', grp: 'alt', p: 2, first: ['Beginner'], next: ['OCLL', '2-Look-OLL', '2-Look-PLL'], line: 'Turn every edge the right way first, then solve with only right, top and left turns.', text: 'A full ZZ solve in six steps. The first step takes practice, so the course also shows an easier way to start.' },
    { id: 'Petrus', fam: '3x3', grp: 'alt', p: 3, first: ['Beginner'], next: ['2-Look-OLL', '2-Look-PLL'], line: 'Build a block and grow it, so every turn counts. Very few algorithms, more thinking.', text: 'A full Petrus solve in six steps, with fewer algorithms than the beginner course.' },
    { id: 'Mehta', fam: '3x3', grp: 'alt', p: 4, first: ['Beginner', 'DRILL'], next: ['Mehta-6CO'], line: 'Mostly algorithms: think less, turn more. You never turn the whole cube.', text: 'At the end you can do a full Mehta solve the beginner way, with about 20 short algorithms.' },
    { id: 'Heise', fam: '3x3', grp: 'alt', p: 5, first: ['Beginner', 'DRILL'], next: ['FMC'], line: 'No algorithms at all: you plan every turn. Very few turns, but hard to do fast.', text: 'At the end you can solve the cube in about 40 turns, by thinking alone.' },
    { id: 'BLD', fam: '3x3', grp: 'goal', p: 1, first: ['Beginner'], next: ['BLD-3style'], line: 'Look at the cube once, remember it, then solve it with your eyes closed.', text: 'At the end you can solve the cube without looking, with three algorithms and pictures that help you remember.' },
    { id: 'BLD-3style', fam: '3x3', grp: 'goal', p: 2, first: ['BLD'], next: [], line: 'After the blindfolded course: move three pieces at once to get faster.', text: 'You learn to build your own algorithms from one simple idea, the commutator.' },
    { id: 'FMC', fam: '3x3', grp: 'goal', p: 3, first: ['Beginner'], next: [], line: 'No clock: find the shortest solution you can. A puzzle for thinkers.', text: 'You learn the rules and the tricks that help you find short solutions.' },
    { id: '2x2', fam: '2x2', grp: 'main', p: 1, first: [], next: ['2x2-algs', '2x2-Ortega'], line: 'Solve the 2x2 in three steps.', text: 'At the end you can solve this puzzle on your own.' },
    { id: '4x4', fam: '4x4', grp: 'main', p: 1, first: [], next: ['Yau', '4x4-Parity'], line: 'Turn the 4x4 into a 3x3, then solve it like one. You do not need a 3x3 for it.', text: 'At the end you can solve the 4x4, also the two surprises a 3x3 never has.' },
    { id: 'Yau', fam: '4x4', grp: 'main', p: 2, first: ['4x4'], next: ['4x4-Parity'], line: 'After the course: 2 tips to get faster with the Yau method.', text: 'Half centres, and pairing three edges at once.' },
    { id: '5x5', fam: '5x5', grp: 'main', p: 1, first: [], next: ['5x5-L2C', '5x5-L2E'], line: 'Turn the 5x5 into a 3x3, then solve it like one. You need no other course first.', text: 'At the end you can solve the 5x5, also the one surprise of the last edge.' },
    { id: '6x6', fam: '6x6', grp: 'main', p: 1, first: [], next: ['6x6-Parity'], line: 'Turn the 6x6 into a 3x3, then solve it like one, with the parity fixes. You need no other course first.', text: 'At the end you can solve the 6x6, also the parity of the last edge and of the 3x3 stage.' },
    { id: 'Pyraminx', fam: 'Pyraminx', grp: 'main', p: 1, first: [], next: ['Pyra-1flip', 'Pyraminx-Keyhole'], line: 'Easier than the 3x3: many people solve it on their first day.', text: 'At the end you can solve this puzzle on your own.' },
    { id: 'Pyra-1flip', fam: 'Pyraminx', grp: 'main', p: 2, first: ['Pyraminx'], next: ['Pyraminx-L3C', 'Pyraminx-L4E'], line: 'After the course: a faster way that starts with the top.', text: 'At the end you solve the Pyraminx a faster way, top first.' },
    { id: 'Skewb', fam: 'Skewb', grp: 'main', p: 1, first: [], next: ['Skewb-L5C'], line: 'A cube that turns around its corners. First side, top corners, then centres.', text: 'At the end you can solve this puzzle on your own.' },
    { id: 'Megaminx', fam: 'Megaminx', grp: 'main', p: 1, first: [], next: ['Mega-S2L', 'Megaminx-4LLL'], line: 'Twelve faces, built one by one, starting with white.', text: 'At the end you can solve this puzzle on your own.' },
    { id: 'Mega-S2L', fam: 'Megaminx', grp: 'main', p: 2, first: ['Megaminx'], next: ['Megaminx-4LLL'], line: 'After the course: a tidy order for the middle part, with no new algorithms.', text: 'At the end you solve the middle part in the order fast solvers use.' },
    { id: 'Square-1', fam: 'Square-1', grp: 'main', p: 1, first: [], next: ['Sq1-Vandenbergh', 'Square-1-algs'], line: 'A puzzle that changes its shape. First back to a cube, then the colours.', text: 'At the end you can solve this puzzle on your own.' },
    { id: 'Sq1-Vandenbergh', fam: 'Square-1', grp: 'main', p: 2, first: ['Square-1'], next: ['Square-1-CO', 'Square-1-CS'], line: 'After the course: the same steps, each in one look.', text: 'At the end you know the order fast solvers use and which algorithm sets to learn for each step.' },
    { id: 'Clock', fam: 'Clock', grp: 'main', p: 1, first: [], next: [], line: '18 small clocks on two sides. Learn to turn every clock to 12.', text: 'At the end you can solve the Clock on your own, in about 14 turns, with no algorithms to learn.' },
  ];
  const CPATH_OF = {};
  for (const r of COURSE_PATH) CPATH_OF[r.id] = r;
  const ALGSETS = SETS.slice(1); // every set but the cross cases
  // ---------- the move letters of each puzzle, and cube words in plain language (app: move practice, Me > Help; the notation page) ----------
  const SAME_BACK = ["'", 'Same turn the other way (counter-clockwise).'], HALF = ['2', 'Half turn (twice).'];
  const FACE_ROW = ['R L U D F B', 'Turn that face a quarter turn clockwise, as if you were looking straight at it (Right, Left, Up, Down, Front, Back).'];
  const ROT_ROW = ['x y z', 'Turn the whole cube: x like R, y like U, z like F.'];
  const WIDE2 = ['Rw Lw Uw Dw Fw Bw', 'Wide turn: the two layers on that side together.'], INNER2 = ['2R 2L 2U 2D 2F 2B', 'Only the second layer from that side, without the outer one.'];
  const PYRA = { U: 'The top corner with the layer under it.', L: 'The left corner with the layer behind it.', R: 'The right corner with the layer behind it.', B: 'The back corner with the layer behind it.',
    u: 'Only the tip of the top corner.', l: 'Only the tip of the left corner.', r: 'Only the tip of the right corner.', b: 'Only the tip of the back corner.' };
  const SKEWB = { R: 'The corner at the bottom right back, with half of the Skewb.', U: 'The corner at the top left back, with half of the Skewb.', L: 'The corner at the bottom left front, with half of the Skewb.', B: 'The corner at the bottom left back, with half of the Skewb.' };
  const MEGA = { U: 'The top face.', F: 'The face towards you.', R: 'The face at the upper right.', L: 'The face at the upper left.', D: 'The face at the lower right, below R.',
    'R++': 'Everything except the left face, two fifths of a turn, clockwise as seen from the right.', 'R--': 'Everything except the left face, two fifths of a turn, counter-clockwise as seen from the right.',
    'D++': 'Everything except the top face, two fifths of a turn, clockwise as seen from below.', 'D--': 'Everything except the top face, two fifths of a turn, counter-clockwise as seen from below.' };
  const NOTATION = {
    '3x3': [FACE_ROW, SAME_BACK, HALF, ['r l u d f b', 'Small letter = wide turn: the face plus the middle layer next to it, together.'],
      ['M', 'Middle layer between left and right, turning like L.'], ['E', 'Middle layer between top and bottom, turning like D.'], ['S', 'Middle layer between front and back, turning like F.'], ROT_ROW],
    '2x2': [FACE_ROW, SAME_BACK, HALF, ROT_ROW],
    '4x4': [FACE_ROW, SAME_BACK, HALF, WIDE2, INNER2, ROT_ROW],
    '5x5': [FACE_ROW, SAME_BACK, HALF, WIDE2, ['3Rw 3Uw 3Fw', 'The three layers on that side together, up to and including the middle one.'], INNER2,
      ['M', 'Middle layer between left and right, turning like L.'], ['E', 'Middle layer between top and bottom, turning like D.'], ['S', 'Middle layer between front and back, turning like F.'], ROT_ROW],
    '6x6': [FACE_ROW, SAME_BACK, HALF, WIDE2, ['3Rw 3Lw 3Uw 3Dw 3Fw 3Bw', 'The three layers on that side together: half the cube.'], INNER2, ['3R 3U 3F', 'Only the third layer from that side, just next to the middle.'], ROT_ROW],
    Pyraminx: [['U L R B', 'A corner with the layer behind it (U top, L left, R right, B back). A third of a turn, clockwise as seen from that corner.'], SAME_BACK, ['u l r b', 'Only the little tip of that corner.']],
    Skewb: [['R U L B', 'A corner with half of the Skewb. A third of a turn, clockwise as seen from that corner.'], ['R', SKEWB.R], ['U', SKEWB.U], ['L', SKEWB.L], ['B', SKEWB.B], SAME_BACK],
    Megaminx: [['U F R L D', 'U the top face, F the face towards you, R upper right, L upper left, D lower right (below R). A fifth of a turn, clockwise as seen from that face.'], SAME_BACK,
      ['R++ R--', 'Scramble moves: everything except the left face, two fifths of a turn. ++ clockwise, -- the other way, as seen from the right.'],
      ['D++ D--', 'Scramble moves: everything except the top face, two fifths of a turn. ++ clockwise, -- the other way, as seen from below.']],
    'Square-1': [['(1,0)', 'The top, one step clockwise, as seen from above. One step is one small piece wide.'], ['(0,1)', 'The bottom, one step clockwise, as seen from below.'],
      ['(3,0) (6,0)', '3 steps are a quarter turn, 6 steps a half turn.'], ['(-1,0)', 'A minus turns the other way.'], ['/', 'The slash: the right half turns half a turn.']],
  };
  const NOTE = { SAME_BACK, HALF, FACE_ROW, ROT_ROW, WIDE2, INNER2, PYRA, SKEWB, MEGA, NOTATION };
  const WORDS = [
    ['Algorithm', 'A fixed series of turns that does one job, for example flipping one piece. You repeat it from memory.'],
    ['Notation', "Letters that stand for turns: R = right face, L = left, U = top, D = bottom, F = front, B = back. A letter alone is a quarter turn clockwise, with ' it goes the other way, with 2 it is a half turn."],
    ['Scramble', 'A random series of turns that mixes up the cube before a solve.'],
    ['Cross', 'The first step: four edge pieces of one colour around their centre, each one also matching the centre on its side.'],
    ['F2L', 'First two layers. A corner and its edge are paired up and put in together, so the bottom two layers are finished in one go.'],
    ['OLL', 'One algorithm turns the whole top face yellow. There are 57 cases.'],
    ['PLL', 'One algorithm moves the top pieces to their places. After it the cube is solved. There are 21 cases.'],
    ['2-Look OLL', 'Turn the top face yellow in two easier steps. Only 10 algorithms instead of 57.'],
    ['2-Look PLL', 'Move the top pieces to their places in two easier steps. Only 6 algorithms instead of 21.'],
    ['CFOP', 'The most used speed method: Cross, F2L, OLL, PLL.'],
    ['Winter Variation', 'Turns the top corners yellow while you put in the last F2L pair. For advanced solvers.'],
    ['Summer Variation', "Turns the top corners yellow while you put in the last F2L pair with R U R'. The partner of Winter Variation, for advanced solvers."],
    ['VHLS', 'Turns the four top edges yellow while you put in the last F2L pair, so the yellow cross is done for free. 32 cases, for advanced solvers.'],
    ['VLS', 'Turns the whole top yellow while you put in the last F2L pair, also when top edges are flipped. It continues where Winter Variation stops. A very large set, for experts.'],
    ['ZZ', 'A speed method: first turn all edges the right way and build a line, then finish the first two layers with only R, U and L turns, then the last layer.'],
    ['Petrus', 'A speed method: build a small block, grow it, turn the edges the right way and finish with only R and U turns, then the last layer.'],
    ['COLL', 'Solves the top corners completely when the yellow cross is already there. For advanced solvers.'],
    ['OLLCP', 'Like OLL, but also puts the top corners in place. For experts.'],
    ['OCLL', 'Turns the four top corners yellow when the yellow cross is already there. 7 cases, used in ZZ before PLL.'],
    ['2GLL', 'Solves the whole top layer with only R and U turns when the yellow cross is there and the top can be solved that way. For experts.'],
    ['COLL one-handed', 'The 40 COLL cases again, with algorithms that are comfortable to turn with one hand. Only for one-handed solving.'],
    ['ZBLL', 'Solves the whole top layer with one algorithm when the yellow cross is already there. Hundreds of cases, for experts.'],
    ['Trigger', "A short group of turns that shows up in many algorithms, like R U R' U'."],
    ['Parity', 'A situation on 4x4 and bigger cubes that cannot happen on a 3x3. It needs a special algorithm.'],
    ['Inspection', 'Up to 15 seconds to look at the cube before the clock starts.'],
    ['ao5', 'Average of 5: your last five times, with the best and the worst left out.'],
    ['ao12', 'Average of 12: your last twelve times, with the best and the worst left out.'],
    ['DNF', 'Did not finish. The solve does not count.'],
    ['+2', 'Two seconds added to a time as a penalty, for example when the cube is one turn away from solved at the end.'],
    ['AUF', 'Adjust the upper face: the last turn of the top layer that lines everything up.'],
    ['Lookahead', 'Looking for the next pieces while your hands still finish the current step, so that you never have to stop.'],
    ['Colour neutral', 'Being able to start the solve on any colour, not only on white.'],
    ['Finger tricks', 'Turning a side with one finger push instead of the whole hand. It makes turning faster and smoother.'],
    ['Roux', 'A speed method: two blocks on the sides, then the top corners, then the last six edges.'],
    ['CMLL', 'The Roux step that solves the four top corners with one algorithm. There are 42 cases.'],
    ['SBLS', 'The last pair of the second Roux block: one corner and one edge of the right block are still missing, and one algorithm puts both in. Most people do this step by feel; the set is for those who want every case ready. UF means top front, UB top back, UL top left, UR top right, DF bottom front, DB bottom back.'],
    ['2-Look CMLL', 'CMLL in two easier steps: first turn the top corners, then put them in place. Only 9 algorithms instead of 42.'],
    ['CMLL one-handed', 'The 42 CMLL cases again, with algorithms that are comfortable to turn with one hand. Only for one-handed solving.'],
    ['LSE', 'The last step of Roux: the last six edges. First turn all six edges the right way (4a), then put the left and the right edge in place (4b), then finish the four edges of the middle strip (4c). An edge is flipped when its yellow or white sticker does not point up or down. UF means top front, UB top back, UL top left, UR top right, DF bottom front, DB bottom back.'],
    ['EOLR', 'An advanced Roux set. One algorithm turns the last six edges the right way and at the same time brings the left and the right edge to the bottom, ready to be put in with M2. UF means top front, UB top back, UL top left, UR top right, DF bottom front, DB bottom back.'],
    ['One-handed', 'Solving with one hand only. Its own event at competitions, with algorithms picked for one hand.'],
    ['Blindfolded', 'Memorise the cube, then solve it without looking. The time for memorising counts.'],
    ['Buffer', 'In blindfolded solving: the place every swap goes through.'],
    ['Letter pair', 'In blindfolded solving: two letters turned into one picture, to remember them more easily.'],
    ['Mean of 3', 'The plain average of three solves, used for some events at competitions.'],
    ['Cutoff', 'A time you must beat in your first solves of a round to be allowed to do the rest.'],
    ['Pattern', 'A pretty picture made from a solved cube with a short series of turns.'],
  ];
  // the privacy lines: shown on Me > Help and on the privacy page (the hosting line must change with the host)
  const PRIVACY = [
    'TwistMentor has no accounts, no ads and no cookies, and nothing follows you to other sites. Your progress, times and settings are saved only in this browser on your device and are never sent anywhere.',
    "One exception: “Move my progress”. If you use it, your saved progress is locked with a key on your device and stored on our server at Cloudflare for up to 15 minutes, so your other device can fetch it. We cannot read it. It holds no name and no email address. After 15 minutes it is deleted.",
    "To limit misuse of “Move my progress”, our server briefly keeps a scrambled form of your internet address. It is deleted after 15 minutes too.",
    'The camera scan works on your device. Pictures are not saved and not sent anywhere.',
    'The site is hosted on Cloudflare Pages. Like every web server, Cloudflare receives technical data such as your IP address when the pages load.',
    'The site uses Cloudflare Web Analytics, run by Cloudflare. It counts visits and measures how fast the pages load. For this, a small script from Cloudflare loads with each page.',
    'It sees which page is opened, which site you came from, your browser, your system and your country. It uses no cookies, saves nothing in your browser and does not follow you to other sites. Cloudflare says it does not collect personal data.',
    'Videos come from YouTube. A video loads only after you tap it. Then YouTube receives your IP address and may set its own cookies.',
    'One exception: on the world record page, the preview picture of the video comes from YouTube (Google). When this picture loads, YouTube receives your IP address. The video itself loads only after you tap it.',
    "TwistMentor publishes videos on its YouTube channel. To upload these videos, we use a small internal tool (\"TwistMentor Uploader\") that uses the YouTube API Services.",
    "This tool is used only by the owner of TwistMentor to upload TwistMentor's own videos to TwistMentor's own YouTube channel. Visitors of this website do not use the tool. The tool does not collect, store or share any personal data of visitors or of other YouTube users.",
    "YouTube is a service of Google. When you watch a YouTube video, Google may collect data as described in the Google Privacy Policy.",
    "YouTube Terms of Service: https://www.youtube.com/t/terms",
    "Google Privacy Policy: https://policies.google.com/privacy",
    'Reporting a mistake opens GitHub, where you need a free account. What you write there is public.',
    "Questions about this privacy policy: admin@twistmentor.com",
  ];
  // TwistMentor on other sites: shown in the footer of every page, on the About page and on the Contact page.
  // TO ADD TIKTOK OR FACEBOOK: put the address between the quotes of its url. A line with an empty url is never shown.
  // kind picks the icon (youtube, tiktok, facebook). n is the name on the link, about is the line on the About page.
  const SOCIAL = [
    { kind: 'youtube', n: 'YouTube', url: 'https://www.youtube.com/@twistmentor', about: 'News, cube tests and short lessons.' },
    { kind: 'youtube', n: 'Story videos', url: 'https://www.youtube.com/@twistmentoryt', about: 'Small cube stories, just for fun.' },
    { kind: 'tiktok', n: 'TikTok', url: '', about: '' },
    { kind: 'facebook', n: 'Facebook', url: '', about: '' },
  ];
  root.TT_SITE = { NOTE, WORDS, PRIVACY, SOCIAL, SETS, ALGSETS, BEGIN, EXTRA, MORE, COURSES, PATH, PATH_OF, METHOD_INFO, COURSE_PATH, CPATH_OF, FAMS, LEARN_FAMS, famOf };
})(typeof window !== 'undefined' ? window : globalThis);

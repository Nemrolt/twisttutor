// Courses for other cube sizes. Same shape as the beginner course in learn.js, plus `size`.
// Every algorithm here was checked with the cube engine (see the project's test notes).
window.MORE_SETS = [
  // The 2x2 course follows the written 2x2 beginner tutorial of the video linked below, step by step, with the same moves.
  // Positions are built from real moves (see test/2x2-test.js, which proves every step, example and picture).
  (function () {
    const R4 = "R U R' U'", N6 = "U R U' L' U R' U' L";
    const times = (m, n) => Array(n).fill('(' + m + ')').join(' ');
    const E = "B U B' U' B2 U B"; // step 1: the first piece (front left) and the piece next to it (front right) at the bottom, the rest mixed
    const SC = "R U' F2 R' U F' R2 U2"; // a mixed cube
    const TW = "z2 R U R' U' R U R' U' D R U R' U' R U R' U' R U R' U' R U R' U' D' z2"; // turns two top pieces in place
    const X6 = TW + ' U ' + TW + " U' y " + TW + " y' U2 " + TW + ' U2'; // white layer done, every yellow piece in its place but turned wrong
    const S7 = X6 + ' z2 D D'; // step 3: a piece with yellow facing right at the front right of the bottom layer
    const two = (pics) => pics.map((p) => Object.assign({}, p, { n: 2, f: p.f.map((fr) => Object.assign({ n: 2 }, fr)) })); // pictures of a 2x2
    return {
      id: '2x2', n: '2x2 course', size: 2,
      intro: [
        'The 2x2 is the small cube. It has 8 pieces, and every piece is a corner. You do not need to know the big cube first. This course is all you need.',
        'There are 3 steps: the white layer, then the yellow pieces to their places, then turn the yellow pieces. You use one short pattern again and again: the 4 moves.',
        'Each step has short rules, small pictures and examples. Tap an example and press Play. The big cube shows you the moves. Do the same on your own cube.',
      ],
      v: [{ id: 'GANnG5a19kg', t: 'Learn How to Solve a 2x2 Rubik\'s Cube (Beginner Tutorial)', by: 'J Perm' }],
      g: [
        { n: '2x2 · Step 1 · The white layer',
          t: [
            'Goal: all 4 white pieces at the bottom, with white facing down. The colours on the sides of the bottom layer match too.',
            'Look first: are all 4 white pieces already at the bottom, white facing down, with matching side colours? Then this step is already done.',
            'Every piece of the 2x2 is a corner. It has 3 colours.',
            'First learn the 4 moves. You need them in step 1 and in step 3.',
            'Every side has a letter. R is the right side. U is the top (up). A letter alone means: turn that side a quarter turn.',
            'Which way? Look straight at that side. Turn it the way the hands of a clock go.',
            'R (right): the right side turns. Its front goes up.',
            'U (up): the top turns. Its front goes to the left.',
            'A dash (\') means: turn the other way. Say "prime". R\' is "R prime".',
            'Right 4 moves: R U R\' U\'. Right side up, top to the left, right side down, top to the right.',
            'Do the right 4 moves 6 times in a row: your cube looks like before again. Practise until your hands know the moves.',
            'Now the white layer. Find any white piece. Hold the cube so its white faces down. This piece is now solved. It is your first piece.',
            'Keep this first piece at the bottom the whole time. Find another white piece in the top layer.',
            'Where does it go? Look at its 2 other colours, and at the 2 other colours of your first piece.',
            'Do they share a colour? Then the new piece goes next to the first piece, on the side with that colour.',
            'Do they share no colour? Then the new piece goes across from the first piece, to the corner far away.',
            'Turn the top until the new piece is right above its place. Then hold the cube so the new piece is at the front right, at the top.',
            'Do the right 4 moves again and again, until the new piece is in its place with white facing down. It takes 1, 3 or 5 times.',
            'Is a white piece already in its place, with white facing down and matching colours? Leave it there.',
            'Do the same for every white piece, until all 4 are done.',
            'Is a white piece stuck in the bottom layer, in the wrong place or turned wrong? Hold it at the front right and do the 4 moves once. Now it is in the top layer. Go on as above.',
          ],
          pics: two([
            { at: 2, f: [{ lit: ['UFR'], ring: ['UFR'], cap: 'a corner: 3 colours' }] },
            { at: 7, f: [{ turn: 'R', cap: 'R right' }, { turn: 'U', cap: 'U top' }] },
            { at: 8, f: [{ turn: "R'", cap: "R'" }, { turn: "U'", cap: "U'" }] },
            { at: 9, seq: true, play: R4, f: [{ turn: 'R', full: true, cap: 'R' }, { s: 'R', turn: 'U', full: true, cap: 'U' }, { s: 'R U', turn: "R'", full: true, cap: "R'" }, { s: "R U R'", turn: "U'", full: true, cap: "U'" }, { s: R4, cap: 'done' }] },
            { at: 11, seq: true, f: [{ s: SC, ring: ['UFR'], cap: 'a white piece' }, { s: SC + ' z y', ring: ['DFL'], cap: 'white down: your first piece' }] },
            { at: 14, seq: true, f: [{ s: E + " U R U' R'", lit: ['DFL', 'UFR'], ring: ['DFL', 'UFR'], cap: 'they share a colour' }, { s: E, lit: ['DFL', 'DFR'], ring: ['DFR'], cap: 'next to it' }] },
            { at: 15, seq: true, f: [{ s: "R' U", lit: ['DFL', 'UFR'], ring: ['DFL', 'UFR'], cap: 'no colour shared' }, { lit: ['DFL', 'DBR'], ring: ['DBR'], cap: 'across' }] },
            { at: 16, seq: true, f: [{ s: E + " U R U' R' U", mask: 'layer1', arrow: "U'", cap: 'turn the top' }, { s: E + " U R U' R'", mask: 'layer1', ring: ['UFR'], cap: 'above its place' }] },
            { at: 17, f: [{ s: E + " U R U' R'", mask: 'layer1', ring: ['UFR'], cap: 'white right: 1 time' }, { s: E + ' ' + times(R4, 3), mask: 'layer1', ring: ['UFR'], cap: 'white up: 3 times' }, { s: E + ' ' + R4, mask: 'layer1', ring: ['UFR'], cap: 'white front: 5 times' }] },
            { at: 20, seq: true, f: [{ s: E + ' ' + times(R4, 2), mask: 'layer1', ring: ['DFR'], cap: 'stuck' }, { s: E + ' ' + times(R4, 3), mask: 'layer1', ring: ['UFR'], cap: 'now on top' }] },
          ]),
          go: [['DRILL', 'Practise the letters →']],
          c: [
            { n: 'Right 4 moves', mask: 'full', pre: R4, h: 'R U R\' U\'. Do it 6 times and the cube is back to the start.', a: [{ m: R4 }] },
            { n: 'White faces right', mask: 'layer1', focus: 'UFR', pre: E, h: '1 time the 4 moves.', a: [{ m: R4 }] },
            { n: 'White faces up', mask: 'layer1', focus: 'UFR', pre: E, h: '3 times the 4 moves.', a: [{ m: times(R4, 3) }] },
            { n: 'White faces you', mask: 'layer1', focus: 'UFR', pre: E, h: '5 times the 4 moves.', a: [{ m: times(R4, 5) }] },
            { n: 'Stuck in the bottom', mask: 'layer1', focus: 'DFR', pre: E + ' ' + times(R4, 3), h: '1 time the 4 moves brings it up. Then turn the top until it is above its place and go on.', a: [{ m: R4 }] },
          ] },
        { n: '2x2 · Step 2 · Yellow pieces to their places',
          t: [
            'Goal: every yellow piece is in its right place. It may still be turned the wrong way. That is fine for now.',
            'Keep white at the bottom. Yellow is on top now.',
            'A top piece is in its right place when its 2 side colours match the colours of the bottom layer right under it. Yellow may point any way.',
            'Count how many top pieces are in their right place.',
            'All 4? Then this step is already done. Go to the next step.',
            'None? Turn the top until at least 1 is in its right place.',
            'Only 1? Hold it at the front right.',
            'Two next to each other? Turn the top until only 1 is in its right place. Hold that one at the front right.',
            'Two across from each other? Hold either one at the front right.',
            'L (left): the left side turns. Its front goes down.',
            'Do U R U\' L\' U R\' U\' L. That means: top left, right side up. Top right, left side up. Top left, right side down. Top right, left side down.',
            'An easy way to remember it: the right hand turns the top, then the right side goes up. The left hand turns the top, then the left side goes up. Then the same again, but the sides go down.',
            'Count again. Not all 4 in their right places? Start this step again from the top.',
          ],
          pics: two([
            { at: 2, f: [{ s: TW, ring: ['UFR', 'DFR'], cap: 'in its place, only turned' }, { side: 'L', s: N6, ring: ['UFL', 'DFL'], cap: 'not in its place' }] },
            { at: 9, f: [{ side: 'L', turn: 'L', cap: 'L' }, { side: 'L', turn: "L'", cap: "L'" }] },
            { at: 10, seq: true, play: N6, f: [{ turn: 'U', full: true, cap: 'U' }, { s: 'U', turn: 'R', full: true, cap: 'R' }, { s: 'U R', turn: "U'", full: true, cap: "U'" }, { side: 'L', s: "U R U'", turn: "L'", full: true, cap: "L'" }, { s: "U R U' L'", turn: 'U', full: true, cap: 'U' }, { s: "U R U' L' U", turn: "R'", full: true, cap: "R'" }, { s: "U R U' L' U R'", turn: "U'", full: true, cap: "U'" }, { side: 'L', s: "U R U' L' U R' U'", turn: 'L', full: true, cap: 'L' }, { s: N6, cap: 'done' }] },
          ]),
          c: [
            { n: 'None in its place', mask: 'full', pre: X6 + ' ' + N6 + " U' U", h: 'Turn the top (here U). Now 1 piece is in its place: the one at the front right.', a: [{ m: 'U' }] },
            { n: 'One in its place', mask: 'full', pre: X6 + ' y ' + N6 + " y' U2 " + N6, h: 'It stays at the front right. The other 3 move round. After the moves all 4 are in their places.', a: [{ m: N6 }] },
            { n: 'One in its place, again', mask: 'full', pre: X6 + ' ' + N6 + ' ' + N6, h: 'After the moves still only 1 is in its place. Do the moves once more.', a: [{ m: N6 }] },
            { n: 'Two next to each other', mask: 'full', pre: X6 + " U L U' R' U L' U' R U U", h: 'Turn the top (here U). Now only 1 is in its place. Hold it at the front right.', a: [{ m: 'U' }] },
            { n: 'Two across', mask: 'full', pre: X6 + ' U y ' + N6 + " y' " + N6 + ' ' + N6, h: 'After the moves 2 next to each other are in their places. Turn the top until only 1 is, and go on.', a: [{ m: N6 }] },
          ] },
        { n: '2x2 · Step 3 · Turn the yellow pieces',
          t: [
            'Read this whole step before you start. It is easy to make a mistake here.',
            'Goal: turn every piece until yellow is on top. Then the cube is solved.',
            'Do all 4 pieces already have yellow on top? Then your cube is already solved. Well done!',
            'Turn the whole cube upside down, so yellow is at the bottom. Keep the same side facing you.',
            'Now the pieces that are not done are in the bottom layer. There can be 2, 3 or 4 of them.',
            'Find a bottom piece where the yellow does not point down, but to the side. Hold that piece at the front right, in the bottom layer.',
            'Do the right 4 moves again and again, until that piece has yellow facing down. It takes 2 or 4 times.',
            'The rest of the cube now looks broken. That is normal. Do not stop.',
            'D (down): the bottom turns. Its front goes to the right.',
            'Now turn only the bottom layer, not the whole cube. Stop when the next piece whose yellow points to the side is at the front right.',
            'Do the 4 moves again until this piece has yellow facing down. Do this for every piece.',
            'At the end, turn the bottom layer until all colours match. Your cube is solved!',
            'Mistake 1: turning the whole cube to get to the next piece. Turn only the bottom layer.',
            'Mistake 2: stopping in the middle of the 4 moves because the piece looks done after 3 moves. Always finish all 4.',
            'Only 1 piece is turned wrong and everything else is solved? Or you did everything right and it still does not work? Then the cube was put together wrong. It must be taken apart and put together again.',
            'That is the whole 2x2. Well done! The Timer shows you how fast you are.',
          ],
          pics: two([
            { at: 3, seq: true, f: [{ s: X6, cap: 'yellow on top' }, { s: X6 + ' z2', cap: 'upside down' }] },
            { at: 6, f: [{ s: S7, under: true, ring: ['DFR'], cap: 'yellow right: 2 times' }, { s: X6 + ' z2', under: true, ring: ['DFR'], cap: 'yellow front: 4 times' }, { s: S7 + ' ' + times(R4, 2), under: true, ring: ['DFR'], cap: 'yellow down: done' }] },
            { at: 9, f: [{ s: S7 + ' ' + times(R4, 2), under: true, arrow: 'D', cap: 'only the bottom (D)' }] },
            { at: 14, f: [{ s: 'z2', twist: 'DFR', under: true, ring: ['DFR'], cap: '1 piece turned: impossible' }] },
          ]),
          go: [['TIMER', 'Time your solves →']],
          c: [
            { n: 'Yellow faces right', mask: 'full', focus: 'DFR', pre: S7 + ' ' + times(R4, 2), h: '2 times the 4 moves.', a: [{ m: times(R4, 2) }] },
            { n: 'Yellow faces you', mask: 'full', focus: 'DFR', pre: X6 + ' z2 ' + times(R4, 4), h: '4 times the 4 moves.', a: [{ m: times(R4, 4) }] },
            { n: 'Next piece: turn the bottom', mask: 'full', focus: 'DFR', focusEnd: true, pre: S7 + ' ' + times(R4, 2) + ' D', h: 'Turn only the bottom layer (D). Now the next piece is at the front right.', a: [{ m: 'D' }] },
            { n: 'The last piece', mask: 'full', focus: 'DFR', pre: 'z2', h: '4 times the 4 moves, then turn the bottom (D\'). Solved!', a: [{ m: times(R4, 4) + " D'" }] },
          ] },
      ],
    };
  })(),
  {
    id: '4x4', n: '4x4 course', size: 4,
    intro: [
      'The 4x4 looks scary, but the plan is simple: turn it into a 3x3, then solve it like one. You need the 3x3 beginner course first.',
      'Three stages: build the six centres (each a 2x2 block of one colour), pair up the edges (two matching edge pieces side by side), then solve it as a 3x3. At the end one or both of two small surprises can appear — the last step fixes them.',
    ],
    g: [
      {
        n: '4x4 · Step 1 · New moves',
        t: [
          'The 4x4 has two layers on each side. A plain letter turns only the outer layer, exactly like on the 3x3.',
          'A "w" after the letter means wide: turn the two layers on that side together. Rw is the right two layers, Uw the top two layers.',
          'A "2" before the letter means only the inner layer: 2R is the second layer from the right, without the outer one.',
        ],
        c: [
          { n: 'Wide turn Rw', mask: 'full', h: 'Both right layers go up together.', a: [{ m: 'Rw' }] },
          { n: 'Wide turn Uw', mask: 'full', h: 'Both top layers turn together.', a: [{ m: 'Uw' }] },
          { n: 'Inner turn 2R', mask: 'full', h: 'Only the inner right layer moves.', a: [{ m: '2R' }] },
        ],
      },
      {
        n: '4x4 · Step 2 · The centres',
        t: [
          'Each centre is four pieces. On the 4x4 the centres are not fixed, so you must build them in the right places: white opposite yellow, and around white going clockwise: blue, red, green, orange (seen with white at the bottom: blue front, red right).',
          'Build a centre from two bars: join two pieces of one colour into a bar of two, then bring two bars together. Start with white, then yellow opposite, then the four sides.',
          'The trick for every centre: move a bar away with a wide turn, turn the top, and bring the wide turn back. The picture shows only the centres.',
        ],
        c: [
          { n: 'Swap two bars', mask: 'centres', h: 'A bar of the front centre and a bar of the top centre change places. This finishes the last two centres.', a: [{ m: "Rw U2 Rw'" }] },
          { n: 'Move one piece', mask: 'centres', h: 'One piece goes from the front centre to the top centre, and one comes back.', a: [{ m: "Rw U Rw'" }] },
        ],
      },
      {
        n: '4x4 · Step 3 · Pair the edges',
        t: [
          'Every edge exists twice. Find the two that show the same two colours and bring them next to each other, so they act like one edge of a 3x3. There are twelve pairs to make.',
          'Slice, swap, slice back. With outer turns, put one piece in the front right edge and its partner, the piece with the same two colours, in the front left edge. The first case swaps the upper piece of the front left edge with the lower piece of the front right edge and keeps the centres whole. So if both pieces are in the upper halves of their edges, do it: now they are together at the front right.',
          'If both pieces are in the lower halves, turn the whole cube upside down and keep the same side facing you: then both are in the upper halves. If one is up and the other down, first flip the front right edge with R U R\' F R\' F\' R. This works for the last two pairs too; the second case is a shortcut for them when the pieces that must swap are the lower one on the left and the upper one on the right.',
          'Never leave the centres broken: every Uw must be undone by a Uw\' before you go on. The picture shows the centres and edges only.',
        ],
        c: [
          { n: 'Pair up, store, slice back', mask: 'reduced', h: 'Used while several pairs are still open.', a: [{ m: "Uw' R U R' F R' F' R Uw" }] },
          { n: 'The last two pairs', mask: 'reduced', h: 'Both open pairs at the front, left and right. One sequence finishes both.', a: [{ m: "Dw R F' U R' F Dw'" }] },
        ],
      },
      {
        n: '4x4 · Step 4 · Solve it like a 3x3',
        t: [
          'Centres built, edges paired: your cube is now a 3x3 in disguise. Each centre block is one big centre, each edge pair is one edge.',
          'From here on use only outer turns — a wide or inner turn would break your centres and pairs. Solve it with the 3x3 method you know.',
        ],
        go: [['Beginner', 'Open the 3x3 beginner course →']],
        c: [],
      },
      {
        n: '4x4 · Step 5 · The two surprises (parity)',
        t: [
          'Two things can happen on a 4x4 that are impossible on a 3x3. They are called parity. Each has one sequence that fixes it.',
          'One or three flipped edge pairs on top (you cannot make the yellow cross): hold a flipped pair at the front and do the first case, then carry on with the yellow cross.',
          'Two edge pairs swapped at the very end, everything else solved: do the second case. If the last step of the 3x3 never finishes, for example because two neighbouring pairs are swapped, do the second case once from any side, then finish again.',
          'These are long. You do not have to know them by heart at first — keep this page open while you solve.',
        ],
        c: [
          { n: 'One flipped edge pair', mask: 'full', h: 'The pair at the top front is flipped. 2R and 2L are inner turns.', a: [{ m: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2" }] },
          { n: 'Two edge pairs swapped', mask: 'full', h: 'The front and back pairs of the top change places.', a: [{ m: '2R2 U2 2R2 Uw2 2R2 Uw2 U2' }] },
        ],
      },
    ],
  },
  // 5x5 by reduction, in the five steps published on jperm.net/5x5 (first centre, opposite centre, last four centres, edges, 3x3 stage)
  // and in ruwix.com's big-cube guide. The edge flip R U R' F R' F' R and the last-edge fix are written as on jperm.net/5x5;
  // the centre and last-two-edges cases are cases of the published sets in sets2.js (sarah.cubing.net/5x5x5/l2c and /l2e).
  // "No parity at the 3x3 stage on odd cubes": jperm.net/5x5 and ruwix.com; the solver tests confirm it on the cube engine.
  {
    id: '5x5', n: '5x5 course', size: 5,
    intro: [
      'The 5x5 is solved like the 4x4: turn it into a 3x3, then solve it like one. You need the 3x3 beginner course first. The 4x4 course helps, because the ideas are the same.',
      'Five stages: the first centre, the opposite centre, the last four centres, then the edges (three pieces each), then solve it as a 3x3. Each centre has a middle piece that stays in its place, as on a 3x3, so you always know which colour goes where. And good news: an odd cube like the 5x5 has no parity at the 3x3 stage. Only the very last edge can need one extra sequence.',
    ],
    g: [
      {
        n: '5x5 · Step 1 · New moves',
        t: [
          'The 5x5 has five layers from one side to the other. A plain letter turns only the outer layer, exactly like on the 3x3.',
          'A "w" after the letter means wide: Rw turns the two right layers together. A number in front says how many layers: 3Rw turns the three right layers, up to and including the middle one.',
          'A number without "w" turns only that one layer: 2R is the second layer from the right. M is the middle layer alone, turning in the same direction as L.',
        ],
        c: [
          { n: 'Wide turn Rw', mask: 'full', h: 'The two right layers go up together.', a: [{ m: 'Rw' }] },
          { n: 'Wide turn 3Rw', mask: 'full', h: 'The three right layers go up together.', a: [{ m: '3Rw' }] },
          { n: 'Inner turn 2R', mask: 'full', h: 'Only the second layer from the right moves.', a: [{ m: '2R' }] },
          { n: 'Middle turn M', mask: 'full', h: 'Only the middle layer moves, in the direction of L.', a: [{ m: 'M' }] },
        ],
      },
      {
        n: '5x5 · Step 2 · The first two centres',
        t: [
          'Each centre has nine pieces: the middle piece, four pieces next to it and four in the corners. Start with white. First make a bar of three: a white piece on each side of the white middle piece. Then make two more bars of three and put one on each side of it.',
          'The trick for every bar: line it up on another side, move it over with a wide or inner turn, turn that side so the bar does not come back, then undo the wide or inner turn.',
          'Then hold white at the bottom and build yellow on top the same way, without breaking white: every turn that moves white pieces away must be undone. The pictures show only the centres.',
        ],
        c: [
          { n: 'Swap two bars of three', mask: 'centres', h: 'The right bar of the front centre belongs on top, and the left bar of the top centre belongs at the front. Rw lifts the front bar, U2 puts the other bar in its way, Rw\' brings it down.', a: [{ m: "Rw U2 Rw'" }] },
          { n: 'Move two pieces', mask: 'centres', h: 'Two pieces on the right of the front centre belong on top; two pieces at the back of the top centre belong at the front. They change places.', a: [{ m: "Rw U Rw'" }] },
        ],
      },
      {
        n: '5x5 · Step 3 · The last four centres',
        t: [
          'Hold the two finished centres on the left and on the right. Build the centre on top with the same bars: the middle bar first, then one bar on each side. Then turn the whole cube to bring the next unfinished centre to the top. Only use moves that you undo, so the finished centres stay whole.',
          'The last two centres are the hardest. Hold them at the front and on top. Build a block of six on the front centre (two bars of three) first. Then one of 18 small cases is left; two of them are below, and the "Last two centres" set has all 18.',
        ],
        go: [['5x5-L2C', 'All 18 last-two-centres cases →']],
        c: [
          { n: 'Two pieces left', mask: 'centres', h: 'Two pieces of the front centre (middle right and top right) belong on top; the front-left and front-middle pieces of the top centre belong at the front.', a: [{ m: "Rw U' Rw'" }] },
          { n: 'One piece left', mask: 'centres', h: 'Only the top-right corner piece of the front centre is wrong. The front piece it needs is in the back-left corner of the top centre.', a: [{ m: "Rw U2 Rw' U' Rw U' Rw'" }] },
        ],
      },
      {
        n: '5x5 · Step 4 · Join the edges',
        t: [
          'Each edge has three pieces: a middle piece and a wing on each side of it. Find the two wings that show the same two colours as a middle piece and bring all three next to each other. There are twelve edges to join.',
          'Hold the open edge at the front right and the missing wing at the front left, in the same row. A wide turn of the top (Uw\' or Uw) or the bottom (Dw or Dw\') joins them. Then put the finished edge away on top with R U R\' and bring an open edge down. Undo the wide turn to make the centres whole again.',
          'If the wing is turned the wrong way, flip the edge first with R U R\' F R\' F\' R. It turns the front-right edge around in its place; the top layer gets mixed, which does not matter yet. The pictures show the centres and edges only.',
        ],
        c: [
          { n: 'Join, put away, slice back', mask: 'reduced', h: 'At the front right, the middle piece and the lower wing match; the top wing they need is at the front left. Uw\' joins it, R U R\' puts the finished edge away on top and brings an open edge down, Uw repairs the centres.', a: [{ m: "Uw' R U R' Uw" }] },
          { n: 'Flip an edge', mask: 'reduced', h: 'The front-right edge is the wrong way round. This turns it over in its place; edges of the top layer move too.', a: [{ m: "R U R' F R' F' R" }] },
        ],
      },
      {
        n: '5x5 · Step 5 · The last edges',
        t: [
          'With only a few open edges left, hold two of them at the top front and the top back. The "Last two edges" set has one algorithm for every case of the last two; the first case below is one of them.',
          'If at the very end one edge is left with its two wings the wrong way round (the wings show their colours swapped next to the middle piece), hold it at the top front and do the edge fix. It is long: keep this page open while you learn it. The x in it turns the whole cube, in the direction of R.',
        ],
        go: [['5x5-L2E', 'All 12 last-two-edges cases →']],
        c: [
          { n: 'Two open edges on top', mask: 'reduced', h: 'The top-front and top-back edges are both open. One sequence joins all six pieces.', a: [{ m: "Rw' U' R' U R' F R F' Rw" }] },
          { n: 'The edge fix', mask: 'reduced', h: 'The two wings of the top-front edge are swapped. The sequence swaps them back. It also swaps the left and right top edges as a whole, which the 3x3 stage fixes later.', a: [{ m: "Rw U2 x Rw U2 Rw U2 3Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'" }] },
        ],
      },
      {
        n: '5x5 · Step 6 · Solve it like a 3x3',
        t: [
          'Centres built, edges joined: your cube is now a 3x3 in disguise. Each centre is one big centre, each edge of three pieces is one edge.',
          'From here on use only outer turns: a wide or inner turn would break your centres and edges. Solve it with the 3x3 method you know.',
          'Unlike the 4x4, the 5x5 has no parity at this stage: every position can be solved exactly like a 3x3. If a step seems impossible, look at the edges again: one of them may have the wrong wings.',
        ],
        go: [['Beginner', 'Open the 3x3 beginner course →']],
        c: [],
      },
    ],
  },
  // 6x6 by reduction, in the stages of J Perm's beginner video "How to Solve the 6x6x6 Rubik's Cube" (youtube.com/watch?v=SkZ9UadAOvQ,
  // chapters: white centre, yellow centre, remaining centres, edge pairing, edge parity, 3x3 stage and parity) and of the cubelelo.com guide
  // "How to solve a 6x6 and 7x7" (no fixed centre: keep the colour scheme, use the corners as reference; edges paired the 4x4 way).
  // Algorithms, each as published (read 2026-12-20):
  //   edge flip R U R' F R' F' R, OLL parity, PLL parity and the two centre swaps: J Perm, description of the video above;
  //   PLL parity, second way 3Uw2 3Rw2 U2 3Rw2 R2 U2 3Rw2 3Uw2: cubelelo.com guide above;
  //   "Wing Flip" 2R2 B2 U2 2L ..., "Midge Flip" 3R2 B2 U2 3L ..., "Edge Swap & Flip" 3L' U2 3L' U2 ...: kewbz.co.uk/blogs/solutions-guides/6x6-last-2-edges-parity;
  //   the other ways of the two flips (2R' U2 2L F2 ..., 3R' U2 3L F2 ...) and the centre commutator 3L' U 3R U' 3L U 3R': cubingcheatsheet.com/algs6x.html.
  // There 2R and 3R are single inner layers (the second and third from the right), as in this app. Every one is replayed in the tests.
  {
    id: '6x6', n: '6x6 course', size: 6,
    intro: [
      'The 6x6 is solved like the 4x4: turn it into a 3x3, then solve it like one. You need the 3x3 beginner course first. The 4x4 course helps, because the ideas are the same.',
      'Five stages: the first two centres, the last four centres, the edges (four pieces each), the last edge, then solve it as a 3x3. Like the 4x4, the 6x6 has no fixed centre pieces, so you must build each centre in the right place. And like the 4x4, it can show parity: the last edge and the 3x3 stage each have their fixes, all in this course.',
    ],
    g: [
      {
        n: '6x6 · Step 1 · New moves and the colours',
        t: [
          'The 6x6 has six layers from one side to the other. A plain letter turns only the outer layer, exactly like on the 3x3.',
          'A "w" after the letter means wide: Rw turns the two right layers together. A number in front says how many layers: 3Rw turns the three right layers, which is half the cube.',
          'A number without "w" turns only that one layer: 2R is the second layer from the right, 3R the third layer from the right (just right of the middle).',
          'No centre piece stays in place, so the cube does not tell you which colour goes where. Use a corner: the corner with white, blue and red shows the order. Hold it with white at the bottom and blue facing you: red is on the right. So with white at the bottom, the sides go blue (front), red (right), green (back), orange (left), and yellow is on top.',
        ],
        c: [
          { n: 'Wide turn Rw', mask: 'full', h: 'The two right layers go up together.', a: [{ m: 'Rw' }] },
          { n: 'Wide turn 3Rw', mask: 'full', h: 'The three right layers, half the cube, go up together.', a: [{ m: '3Rw' }] },
          { n: 'Inner turn 2R', mask: 'full', h: 'Only the second layer from the right moves.', a: [{ m: '2R' }] },
          { n: 'Inner turn 3R', mask: 'full', h: 'Only the third layer from the right moves.', a: [{ m: '3R' }] },
        ],
      },
      {
        n: '6x6 · Step 2 · The first two centres',
        t: [
          'Each centre has sixteen pieces: a block of four in the middle and twelve around it. Start with white. First join white pieces into bars of four, a whole row of the centre. Then bring four bars together, side by side.',
          'The trick for every bar: line it up on another side, move it over with an inner or wide turn, turn that side so the bar does not come back, then undo the inner or wide turn.',
          'Then hold white at the bottom and build yellow on top the same way, without breaking white: every turn that moves white pieces away must be undone. If you built yellow on the wrong side by mistake, that is no problem: it is always opposite white.',
        ],
        c: [
          { n: 'Swap a column', mask: 'centres', h: 'In the third column from the left, three pieces of the top centre are at the front and three front pieces are on top. Four turns put all six where they belong; watch how 3R carries the pieces between the two centres. Some edge pieces move too, which does not matter yet.', a: [{ m: "U' 3R U 3R'" }] },
        ],
      },
      {
        n: '6x6 · Step 3 · The last four centres',
        t: [
          'Hold the two finished centres at the top and the bottom, or on the left and the right. Build the next centre the same way, with bars of four. Only use turns that you undo, so the finished centres stay whole.',
          'At the very end, a single piece is often wrong on two centres. The first case swaps one piece between the front centre and the top centre and leaves the other centres as they were.',
          'Now check the colours. With white at the bottom and blue facing you, red must be on the right, green at the back and orange on the left. If two centres are the wrong way round, swap them as whole centres: front and back with the second case, top and front with the third. These cases move edges and corners too, which does not matter yet.',
        ],
        c: [
          { n: 'One piece swapped', mask: 'centres', h: 'A front piece is in the top centre and a top piece in the front centre. Three pieces move round, so both centres become whole. The top layer and some edge pieces move along, which does not matter yet.', a: [{ m: "3L' U 3R U' 3L U 3R'" }] },
          { n: 'Swap front and back centres', mask: 'centres', h: 'The front and back centres are in each other\'s place.', a: [{ m: '3Rw2 B2 F2 3Rw2' }] },
          { n: 'Swap top and front centres', mask: 'centres', h: 'The top and front centres are in each other\'s place.', a: [{ m: "3Rw' F2 3Rw 3Lw F2 3Lw'" }] },
        ],
      },
      {
        n: '6x6 · Step 4 · Join the edges',
        t: [
          'Each edge has four pieces: two outer pieces at the ends and two inner pieces in the middle. Find the pieces that show the same two colours and bring all four next to each other. There are twelve edges to join.',
          'This works as on the 4x4. Hold an open edge at the front right and a matching piece at the front left. Turn the layer the left piece is in so that it moves to the right (Uw\' or 3Uw\' at the top, Dw or 3Dw at the bottom), flip the front right edge with R U R\' F R\' F\' R, and turn the layer back. The piece from the left now sits in the front right edge on the other side of the middle: from the second row from the top it goes to the second row from the bottom, and so on. The centres are whole again.',
          'The sequence below is that edge flip on its own: it turns the front-right edge around in its place, and the top layer gets mixed, which does not matter yet. The picture shows the centres and edges only.',
        ],
        c: [
          { n: 'Flip an edge', mask: 'reduced', h: 'The front-right edge is the wrong way round. This turns it over in its place; edges of the top layer move too.', a: [{ m: "R U R' F R' F' R" }] },
        ],
      },
      {
        n: '6x6 · Step 5 · The last edge',
        t: [
          'When all edges but the last one are joined, the last edge can still be wrong in a way that a 3x3 never shows: two of its pieces are swapped, so they show their colours the wrong way round next to the others. This is edge parity. Hold that edge at the top front.',
          'Look at which pieces are wrong. The two outer pieces swapped: the first case. The two inner pieces swapped: the second case. Both pairs swapped: do one after the other.',
          'The last case is for two open edges at the top front and the top back that each have one inner piece of the other: it swaps those two pieces. These sequences are long: keep this page open while you learn them.',
        ],
        c: [
          { n: 'Outer pieces swapped', mask: 'reduced', h: 'The two outer pieces of the top-front edge are swapped. 2R and 2L are the second layers from the right and the left.', a: [{ m: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2" }, { m: "2R' U2 2L F2 2L' F2 2R2 U2 2R U2 2R' U2 F2 2R2 F2" }] },
          { n: 'Inner pieces swapped', mask: 'reduced', h: 'The two inner pieces of the top-front edge are swapped. 3R and 3L are the third layers from the right and the left.', a: [{ m: "3R2 B2 U2 3L U2 3R' U2 3R U2 F2 3R F2 3L' B2 3R2" }, { m: "3R' U2 3L F2 3L' F2 3R2 U2 3R U2 3R' U2 F2 3R2 F2" }] },
          { n: 'One inner piece in the wrong edge', mask: 'reduced', h: 'The top-front and top-back edges each have one inner piece of the other, on the right-hand side. The two change places.', a: [{ m: "3L' U2 3L' U2 F2 3L' F2 3R U2 3R' U2 3L2" }] },
        ],
      },
      {
        n: '6x6 · Step 6 · Solve it like a 3x3, with parity',
        t: [
          'Centres built, edges joined: your cube is now a 3x3 in disguise. From here on use only outer turns: a wide or inner turn would break your centres and edges. Solve it with the 3x3 method you know.',
          'Like the 4x4, the 6x6 can show two things here that are impossible on a 3x3. One or three flipped edges on top, so that you cannot make the yellow cross: hold a flipped edge at the top front and do the first case, then carry on with the yellow cross. The x in it turns the whole cube, in the direction of R.',
          'Two edges swapped at the end (the top-front and top-back edges belong in each other\'s place): do the second case. If the last step of the 3x3 never finishes, for example because two neighbouring edges are swapped, do the second case once from any side, then finish again. Both cases turn three layers at once, half the cube.',
        ],
        go: [['Beginner', 'Open the 3x3 beginner course →']],
        c: [
          { n: 'One flipped edge', mask: 'full', h: 'The top-front edge is the wrong way round. It also swaps the top-left and top-right edges and the two front top corners, so do this before the top corners.', a: [{ m: "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'" }] },
          { n: 'Two edges swapped', mask: 'full', h: 'The top-front and top-back edges change places; nothing else moves.', a: [{ m: '3Rw2 F2 U2 3Rw2 R2 U2 F2 3Rw2' }, { m: '3Uw2 3Rw2 U2 3Rw2 R2 U2 3Rw2 3Uw2' }] },
        ],
      },
    ],
  },
];

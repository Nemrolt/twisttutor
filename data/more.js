// Courses for other cube sizes. Same shape as the beginner course in learn.js, plus `size`.
// Every algorithm here was checked with the cube engine (see the project's test notes).
window.MORE_SETS = [
  {
    id: '2x2', n: '2x2 course', size: 2,
    intro: [
      'The 2x2 has only corners — eight of them. If you can solve the 3x3 with the beginner course, you already know almost everything you need.',
      'There are no centres, so no colour is fixed in place. Start with white, as on the 3x3: first the white layer, then the yellow face, then the last corners.',
    ],
    g: [
      {
        n: '2x2 · Step 1 · The white layer',
        t: [
          'Pick one white corner and hold it at the bottom. Now add the other three white corners next to it, one at a time.',
          'Check the sides: two corners that sit next to each other must show the same colour on the side they share. If they do not, the corner belongs somewhere else.',
          'Turn the top until the white corner is above its spot, at the front right. Then use the case that fits — the same three as in step 3 of the 3x3 course.',
        ],
        c: [
          { n: 'White facing right', mask: 'layer1', h: 'Three moves: up, away, back down.', a: [{ m: "R U R'" }] },
          { n: 'White facing you', mask: 'layer1', h: 'The mirror: the front side does the work.', a: [{ m: "F' U' F" }] },
          { n: 'White facing up', mask: 'layer1', h: 'First turn the white to the side, then it becomes the easy case.', a: [{ m: "R U2 R' U' R U R'" }] },
        ],
      },
      {
        n: '2x2 · Step 2 · The yellow face',
        t: [
          'Turn the cube over: white is at the bottom now. Look only at the yellow stickers of the top layer. There are seven possible pictures.',
          'You can solve all of them with the first one alone: hold the cube so that one yellow corner is on top at the front left (or, with no yellow on top, a yellow sticker faces left at the front left) and repeat the sequence until the top is yellow.',
          'The other six are shortcuts — each solves its picture in one go. Learn them when you want to get faster.',
        ],
        c: [
          { n: 'The "fish"', mask: 'oll', h: 'One yellow corner on top, at the front-left. This sequence is called Sune.', a: [{ m: "R U R' U R U2 R'" }] },
          { n: 'The other fish', mask: 'oll', h: 'One yellow corner on top, at the back right. This one is called Antisune.', a: [{ m: "R U2 R' U' R U' R'" }] },
          { n: 'No yellow on top, two pairs', mask: 'oll', h: 'Yellow stickers face the front and the back.', a: [{ m: "R2 U2 R U2 R2" }] },
          { n: 'No yellow on top, one pair', mask: 'oll', h: 'Hold the pair of yellow stickers on the left.', a: [{ m: "F R U R' U' R U R' U' F'" }] },
          { n: 'Two on top, the others side by side', mask: 'oll', h: 'Yellow on top on the right; the other two face left.', a: [{ m: "F R U R' U' F'" }] },
          { n: 'Two on top, the others apart', mask: 'oll', h: 'Yellow on top on the right; the other two face the front and the back.', a: [{ m: "R U R' U' R' F R F'" }] },
          { n: 'Two yellow, diagonal', mask: 'oll', h: 'Yellow on top at the back left and the front right.', a: [{ m: "F R' F' R U R U' R'" }] },
        ],
      },
      {
        n: '2x2 · Step 3 · Corners into place',
        t: [
          'The top is yellow. Now look at the sides of the top layer. Two corners that show the same colour next to each other are called "headlights".',
          'Headlights on one side: hold them at the back and do the first case. No headlights anywhere: use the second case. Finish with a turn of the top.',
        ],
        c: [
          { n: 'Headlights at the back', mask: 'full', h: 'Three corners swap places; the yellow top stays yellow.', a: [{ m: "R' F R' B2 R F' R' B2 R2" }] },
          { n: 'No headlights', mask: 'full', h: 'Two corners swap across the top.', a: [{ m: "F R U' R' U' R U R' F' R U R' U' R' F R F'" }] },
        ],
      },
    ],
  },
  {
    id: '4x4', n: '4x4 course', size: 4,
    intro: [
      'The 4x4 looks scary, but the plan is simple: turn it into a 3x3, then solve it like one. You need the 3x3 beginner course first.',
      'Three stages: build the six centres (each a 2x2 block of one colour), pair up the edges (two matching edge pieces side by side), then solve it as a 3x3. At the end one of two small surprises can appear — the last step fixes them.',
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
          'Slice, swap, slice back: a wide turn of the top (Uw) lines up two matching pieces, a few moves on the right replace the finished pair with an unfinished one, and the wide turn back repairs the centres.',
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
          'A single flipped edge pair on top (you cannot make the yellow cross): hold the flipped pair at the front and do the first case, then carry on with the yellow cross.',
          'Two edge pairs swapped at the very end, everything else solved: do the second case.',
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
];

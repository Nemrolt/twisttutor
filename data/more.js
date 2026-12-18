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
];

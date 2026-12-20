// Courses for the puzzles that are not cubes. Same shape as the courses in more.js, plus `puzzle` (the model in puzzles.js).
// Pyraminx: the insert moves and the last-layer cases are published cases (names and algorithms as on speedcubedb.com, L3E / L4E).
// Skewb: Sarah Strong's beginner method, in her own letters (sarah.cubing.net/skewb/my-method). `model` picks those letters in puzzles.js.
// Megaminx: the beginner's method published on ruwix.com.
// Every algorithm is replayed on the puzzle models by the project's tests.
// `end` on a case or on one algorithm: how the solved puzzle is held after the moves (the Skewb sometimes ends lying on another side).
window.MORE_SETS.push(
  {
    id: 'Pyraminx', n: 'Pyraminx course', puzzle: 'Pyraminx',
    intro: [
      'The Pyraminx is a pyramid with four corners. It looks strange, but it is easier than the 3x3 — many people solve it on their first day.',
      'It has three kinds of pieces. The 4 small tips turn on their own. The 4 big corners behind them can only twist in place. That leaves 6 edges — the only pieces that really travel.',
    ],
    g: [
      {
        n: 'Pyraminx · Step 1 · The moves',
        t: [
          'Hold the Pyraminx with one corner pointing up and one face towards you. The four corners are called U (up), L (left), R (right) and B (back).',
          'A capital letter turns that corner together with the layer behind it — clockwise when you look straight at the corner. With an apostrophe (U\') it turns the other way.',
          'A small letter (u) turns only the little tip.',
        ],
        c: [
          { n: 'U — the top corner', a: [{ m: 'U' }] },
          { n: 'R — the right corner', a: [{ m: 'R' }] },
          { n: 'L — the left corner', a: [{ m: 'L' }] },
          { n: 'B — the back corner', h: 'Drag the picture to see the back.', a: [{ m: 'B' }] },
          { n: 'u — only the tip', a: [{ m: 'u' }] },
        ],
      },
      {
        n: 'Pyraminx · Step 2 · Tips and corners',
        t: [
          'Start with the easy part. Turn each small tip until it matches the three stickers behind it. That takes four twists at most.',
          'Now the big corners. Turn L, R and B until the three corner pieces on the bottom face show the same colour. Then turn U until the other faces match too.',
          'Every face now shows its colour in three places. Only the edges are left.',
        ],
        c: [
          { n: 'A tip is twisted', h: 'One small turn fixes it.', a: [{ m: "u'" }] },
          { n: 'The big corners are twisted', h: 'Look only at the corner pieces — ignore the edges for now.', a: [{ m: "L R' U" }] },
        ],
      },
      {
        n: 'Pyraminx · Step 3 · The bottom edges',
        t: [
          'Yellow is the bottom in the pictures. Three edges belong there: each has yellow and one side colour.',
          'Find a yellow edge near the top. Hold the Pyraminx so the spot where it belongs is at the bottom of the face towards you. Turn the top (U) until the edge is on that face, on its left or right side.',
          'If the side colour faces you, use the first or second case. If yellow faces you, use the third or fourth.',
          'An edge that sits at the bottom but is flipped or in the wrong spot: push any other edge in with the first case to get it out, then put it in properly.',
        ],
        c: [
          { n: 'Left Sexy', h: 'Edge on the right, side colour towards you', a: [{ m: "L' U L U'" }] },
          { n: 'Sexy', h: 'Edge on the left, side colour towards you', a: [{ m: "R U' R' U" }] },
          { n: 'Hedge', h: 'Edge on the right, yellow towards you', a: [{ m: "R' L R L'" }] },
          { n: 'Sledge', h: 'Edge on the left, yellow towards you', a: [{ m: "L R' L' R" }] },
        ],
      },
      {
        n: 'Pyraminx · Step 4 · The last three edges',
        t: [
          'Only the three edges around the top are left. Keep yellow at the bottom. First turn the top so that its corner matches the sides.',
          'If the edges are in the wrong places, move them round. Look from above: do they have to go clockwise or the other way? If it is not right after one go, do it once more.',
          'If two edges are in the right place but flipped, hold them both on the face towards you and use the third case.',
          'That is all you need: first move the edges round, then flip. These three cases have names that every Pyraminx solver knows.',
        ],
        c: [
          { n: 'AntiSune', h: 'The three edges go round clockwise.', a: [{ m: "R' U' R U' R' U' R" }, { m: "R U' R' U' R U' R'" }] },
          { n: 'Sune', h: 'The three edges go round the other way.', a: [{ m: "R U R' U R U R'" }, { m: "L U L' U L U L'" }] },
          { n: '2 Flip', h: 'Two edges are in place but flipped. Hold them both on the face towards you.', a: [{ m: "L R' L' R U' R U R'" }, { m: "R' L R L' U L' U' L" }] },
        ],
      },
      {
        n: 'Pyraminx · Step 5 · The two bars',
        t: [
          'Two more pictures can be solved in one go. They are called bars, because one edge already forms a bar with its neighbour.',
          'Turn the whole Pyraminx (yellow stays down) until your picture matches. With these two and the three cases from step 4 you know the complete set that speedsolvers call L3E.',
        ],
        c: [
          { n: 'Lefty Bars', a: [{ m: "R' U' L' U L R" }] },
          { n: 'Righty Bars', a: [{ m: "L U R U' R' L'" }] },
        ],
      },
    ],
  },
  {
    // Method, letters and algorithms: Sarah Strong's beginner method, https://sarah.cubing.net/skewb/my-method
    id: 'Skewb', n: 'Skewb course', puzzle: 'Skewb', model: 'Skewb-S', alt: true,
    intro: [
      'The Skewb looks like a cube, but it turns around its corners: every move twists half of the puzzle. It has only 8 corners and 6 centres.',
      'We build the white layer first, then fix the top corners, then the centres.',
    ],
    g: [
      {
        n: 'Skewb · Step 1 · The moves',
        t: [
          'Hold the Skewb so that an edge points at you: you see the top and two side faces. Each move turns one top corner together with half of the Skewb. F is the corner in front, L the corner on the left, R the corner on the right.',
          'A letter alone turns clockwise when you look straight at that corner. With an apostrophe it turns the other way. Every turn is a third of a circle.',
          'Two four-move tricks solve almost the whole Skewb: the sledgehammer and the hedgeslammer. Watch them a few times.',
          'Good to know: the scrambles in the timer use the official competition letters, which name other corners. The letters here are the ones this method is written in.',
        ],
        c: [
          { n: 'F — top corner in front', a: [{ m: 'F' }] },
          { n: 'L — top corner on the left', a: [{ m: 'L' }] },
          { n: 'R — top corner on the right', a: [{ m: 'R' }] },
          { n: 'Sledgehammer', a: [{ m: "R' F R F'" }] },
          { n: 'Hedgeslammer', a: [{ m: "F R' F' R" }] },
        ],
      },
      {
        n: 'Skewb · Step 2 · The first side',
        t: [
          'Pick white. Start from the white centre and bring the white corners next to it one by one, so that the side colours of neighbouring corners match. This needs no algorithm: play with the moves until three corners are done.',
          'The last corner is often the tricky one. Hold white at the bottom with the empty spot at the bottom front. Bring the last corner to the top left or the top right, with its white sticker on a face towards you. Then use the matching case.', 'If the white sticker of the last corner faces up or is on a side you cannot see, or the corner sits in the empty spot but twisted, do the top right case once and look again.',
        ],
        c: [
          { n: 'Last corner at the top left', a: [{ m: "L F' L'" }] },
          { n: 'Last corner at the top right', a: [{ m: "R' F R" }] },
        ],
      },
      {
        n: 'Skewb · Step 3 · The top corners',
        t: [
          'Keep white at the bottom and look at the four top corners. If they are not solved yet, there are only two pictures: no corner shows yellow on top, or two corners do.',
          'Turn the whole Skewb until the yellow stickers match the picture, then do the moves. The letter y means: spin the whole Skewb a quarter turn, the top stays on top.',
        ],
        c: [
          { n: 'Pi', h: 'No yellow on top.', a: [{ m: "F' L F L'" }, { m: "y2 L F' L' F", end: 'y2' }] },
          { n: 'Peanut', h: 'Two yellow on top.', end: 'y', a: [{ m: "R' F R F' y R' F R F'" }, { m: "L F' L' F y' L F' L' F", end: "y'" }] },
        ],
      },
      {
        n: 'Skewb · Step 4 · The yellow centre',
        t: [
          'Now all corners are solved. If the yellow centre is not on top yet, hold the Skewb so that the yellow centre is on the back left face: the face you cannot see, behind the left one.',
          'Then do the sledgehammer twice, with a half spin of the whole Skewb (y2) in between. The hedgeslammer works just as well.',
        ],
        c: [
          { n: 'Yellow centre at the back left', end: 'y2', a: [{ m: "R' F R F' y2 R' F R F'" }, { m: "F R' F' R y2 F R' F' R" }] },
        ],
      },
      {
        n: 'Skewb · Step 5 · The last centres',
        t: [
          'Tip the Skewb so that white is on the front left and yellow on the back right. Four centres are left. Compare the centre on top and the centre on the front right with the pictures.',
          'Each case uses the same trick as step 4, once or twice. The letters x and z also turn the whole Skewb: z a quarter turn clockwise as you look at the front right face, x a quarter turn anticlockwise as you look at the front left face.', 'If one centre is already right, the other three go round. Turn the whole Skewb, with white staying on the front left and yellow on the back right, until the right centre is at the bottom, and do the first case. If the three still go round, they went the other way: hold the Skewb the same way again and do the first case once more. If no centre is right, two pairs swap: each swap case swaps the pair in its name and the other two centres as well.',
        ],
        c: [
          { n: 'Three centres go round', end: "x' y", a: [{ m: "R' F R F' y2 R' F R F'" }, { m: "F R' F' R y2 F R' F' R" }] },
          { n: 'Top and front right swapped', end: "z'", a: [{ m: "R' F R F' y2 R' F R F' y2 x' R' F R F' y2 R' F R F'" }, { m: "F R' F' R y2 F R' F' R y2 x' F R' F' R y2 F R' F' R" }] },
          { n: 'Top and bottom swapped', end: 'z y2', a: [{ m: "R' F R F' y2 R' F R F' z2 x' R' F R F' y2 R' F R F'" }, { m: "F R' F' R y2 F R' F' R z2 x' F R' F' R y2 F R' F' R" }] },
        ],
      },
    ],
  },
  {
    // Method and algorithms: the beginner's method published on ruwix.com (Megaminx page). Letters as there: F R U L are single faces,
    // D is the face at the lower right; a number repeats the turn (F'2 = F' twice). `alt` turns the puzzle over: last face on top.
    id: 'Megaminx', n: 'Megaminx course', puzzle: 'Megaminx', alt: true,
    intro: [
      'The Megaminx has 12 faces with five sides each. It looks scary, but if you can solve a 3x3 layer by layer you already know almost everything: it is the same idea with more pieces.',
      'You build it from the white face upwards, ring by ring. Only the last face needs new algorithms.',
    ],
    g: [
      {
        n: 'Megaminx · Step 1 · The moves',
        t: [
          'Hold the Megaminx with one face towards you and one face on top. F is the face towards you, U the face on top, R the face at the upper right, L the face at the upper left. D is the face at the lower right, below R.',
          'A letter alone turns that face clockwise by one fifth of a circle. With an apostrophe it turns the other way. A number means: do it that many times, so F2 is F twice and F\'2 is F\' twice.',
          'Good to know: the scrambles in the timer are written differently (R++, D--). Those turn almost the whole puzzle at once and are only used for mixing.',
        ],
        c: [
          { n: 'F — the face towards you', a: [{ m: 'F' }] },
          { n: 'U — the face on top', a: [{ m: 'U' }] },
          { n: 'R — upper right', a: [{ m: 'R' }] },
          { n: 'L — upper left', a: [{ m: 'L' }] },
          { n: 'D — lower right', a: [{ m: 'D' }] },
        ],
      },
      {
        n: 'Megaminx · Step 2 · The first layers',
        t: [
          'Start with white. Make a star: the five white edges around the white centre, each matching the centre next to it. Then put the five white corners in. This works exactly like the white cross and the white corners on a 3x3, so no algorithm is needed.',
          'Turn the Megaminx over so white is at the bottom. Now fill the ring above it: first the edges between the side centres, then the corners above them. Use the same moves you use for the middle layer and the corners of a 3x3.',
          'Keep going upwards, ring by ring, until only the top face and the pieces around it are left.',
        ],
        c: [],
      },
      {
        n: 'Megaminx · Step 3 · Edges from the top',
        t: [
          'On the way up you often have an edge in the top layer that belongs one row lower, to the left or to the right of the face towards you. These two algorithms put it there.',
        ],
        c: [
          { n: 'Edge goes down to the left', a: [{ m: "F' R' F'2 R F" }] },
          { n: 'Edge goes down to the right', a: [{ m: "F L F2 L' F'" }] },
        ],
      },
      {
        n: 'Megaminx · Step 4 · The star on top',
        t: [
          'Only the last face is left. In the pictures it is grey. First turn the five top edges so that grey faces up and you see a grey star.',
          'Each algorithm flips two of the top edges. Look at the picture to see which two. Use them, turning the top in between, until the star is complete.',
        ],
        c: [
          { n: 'Star, first algorithm', a: [{ m: "F U R U' R' F'" }] },
          { n: 'Star, second algorithm', a: [{ m: "F R U R' U' F'" }] },
        ],
      },
      {
        n: 'Megaminx · Step 5 · Top edges in place',
        t: [
          'Now move the star edges to their places, so that each one also matches the side centre below it. Each algorithm moves three edges round and leaves the edges above the right face and the back right face alone.', 'Turn the top until two neighbouring edges fit. Hold the puzzle so that they are the edges above the right face and the back right face, and do the first case. If not all five fit yet, do it once more (the second case does the same as the first one done twice). If no turn of the top gives two neighbouring edges that fit, turn it so that exactly one edge fits, hold the puzzle so that this edge is above the left face, do the first case and look again.',
        ],
        c: [
          { n: 'Three edges go round', a: [{ m: "R U R' U R U3 R' U" }] },
          { n: 'Three edges go round the other way', a: [{ m: "U' R U2 R' U' R U' R'" }] },
        ],
      },
      {
        n: 'Megaminx · Step 6 · Top corners in place',
        t: [
          'Next the corners. Do not look at how they are twisted yet, only at whether each corner sits between its three colours. Each algorithm moves three corners round.', 'Do not turn the top now, or the edges move out again: turn the whole puzzle instead. If two neighbouring corners fit, hold the puzzle so that they are the two top corners of the right face and do the first case, and once more if not all five fit yet. If only one corner fits, hold it at the front right. If two corners fit that are not neighbours, hold one at the back right (between the right face and the face behind it) and the other at the back left. Do the first case, and once more if still no two neighbouring corners fit. If no corner fits, do the first case from any side. Then look again.',
        ],
        c: [
          { n: 'Three corners go round', a: [{ m: "L' U2 R U'2 L U2 R' U'2" }] },
          { n: 'Three corners go round the other way', a: [{ m: "R U'2 L' U2 R' U'2 L U2" }] },
        ],
      },
      {
        n: 'Megaminx · Step 7 · Twist the last corners',
        t: [
          'The last step uses four moves again and again: R\' D\' R D. Hold a twisted corner at the front right of the top. Do the four moves twice, or four times, until grey is on top.',
          'The rest of the Megaminx looks scrambled now. Do not panic and do not turn the whole puzzle! Turn only the top (U) to bring the next twisted corner to the front right, and repeat. When the last corner is done, everything else is solved again.',
        ],
        c: [
          { n: 'Twist the corner one way', h: 'The four moves, twice.', a: [{ m: "R' D' R D R' D' R D" }] },
          { n: 'Twist the corner the other way', h: 'The four moves, four times.', a: [{ m: "R' D' R D R' D' R D R' D' R D R' D' R D" }] },
          { n: 'Two corners, start to finish', a: [{ m: "R' D' R D R' D' R D U R' D' R D R' D' R D R' D' R D R' D' R D U'" }] },
        ],
      },
    ],
  },
);

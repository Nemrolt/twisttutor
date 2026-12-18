// Courses for the puzzles that are not cubes. Same shape as the courses in more.js, plus `puzzle` (the model in puzzles.js).
// The algorithms were found by computer search over every position of the puzzle and are checked by the project's tests.
// `end` on a case: how the solved puzzle is held after the moves (the Skewb sometimes ends lying on another side).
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
          'An edge that sits at the bottom but is flipped or in the wrong spot: hold it in front and use the last case, or push any other edge in with the first case to get it out.',
        ],
        c: [
          { n: 'Edge on the right, side colour towards you', a: [{ m: "L' U L U'" }] },
          { n: 'Edge on the left, side colour towards you', a: [{ m: "R U' R' U" }] },
          { n: 'Edge on the right, yellow towards you', a: [{ m: "R' L R L'" }] },
          { n: 'Edge on the left, yellow towards you', a: [{ m: "L R' L' R" }] },
          { n: 'Edge in its spot but flipped', a: [{ m: "L' U L R U R' U" }] },
        ],
      },
      {
        n: 'Pyraminx · Step 4 · The last three edges',
        t: [
          'Only the three edges around the top are left. Keep yellow at the bottom.',
          'If the edges are in the wrong places, move them round. Look from above: do they have to go clockwise or the other way? If it is not right after one go, do it once more.',
          'If two edges are in the right place but flipped, hold them both on the face towards you and use the third case.',
          'That is all you need: first move the edges round, then flip. The shortcuts in the next step do both at once.',
        ],
        c: [
          { n: 'Edges go round clockwise', a: [{ m: "L U' L' U' L U' L'" }] },
          { n: 'Edges go round the other way', a: [{ m: "L U L' U L U L'" }] },
          { n: 'Two edges flipped, in front', a: [{ m: "L R' L' R U' R U R'" }] },
        ],
      },
      {
        n: 'Pyraminx · Step 5 · Shortcuts for the last edges',
        t: [
          'These eight cases finish the Pyraminx in one go. Together with the three from step 4 they cover every picture the last three edges can show.',
          'Each one is the shortest possible solution for its picture.',
        ],
        c: [
          { n: 'Clockwise with a flip (1)', a: [{ m: "L U R U' R' L'" }] },
          { n: 'Clockwise with a flip (2)', a: [{ m: "R' L' U' L U R" }] },
          { n: 'Clockwise with a flip (3)', a: [{ m: "B U L U' L' B'" }] },
          { n: 'The other way with a flip (1)', a: [{ m: "L R U R' U' L'" }] },
          { n: 'The other way with a flip (2)', a: [{ m: "R' U' L' U L R" }] },
          { n: 'The other way with a flip (3)', a: [{ m: "B L U L' U' B'" }] },
          { n: 'Two edges flipped, on the right', a: [{ m: "R' U L' U L U' R U'" }] },
          { n: 'Two edges flipped, on the left', a: [{ m: "L U' R U' R' U L' U" }] },
        ],
      },
    ],
  },
  {
    id: 'Skewb', n: 'Skewb course', puzzle: 'Skewb', alt: true,
    intro: [
      'The Skewb looks like a cube, but it turns around its corners: every move twists half of the puzzle. It has only 8 corners and 6 centres.',
      'We build the white layer first, then fix the top corners, then the centres.',
    ],
    g: [
      {
        n: 'Skewb · Step 1 · The moves',
        t: [
          'Each move turns one corner together with half of the Skewb. The letters are the ones the timer uses: R is the corner at the bottom right back, L the corner at the bottom left front, U the corner at the top left back and B the corner at the bottom left back.',
          'A letter alone turns clockwise when you look straight at that corner. With an apostrophe it turns the other way. Every turn is a third of a circle.',
          'Four moves in a row — R\' L R L\' — are the heart of the Skewb. Watch them a few times.',
        ],
        c: [
          { n: 'R — bottom right back', a: [{ m: 'R' }] },
          { n: 'L — bottom left front', a: [{ m: 'L' }] },
          { n: 'U — top left back', a: [{ m: 'U' }] },
          { n: 'B — bottom left back', a: [{ m: 'B' }] },
          { n: 'The four-move trick', h: 'Right away, left towards, right back, left back.', a: [{ m: "R' L R L'" }] },
        ],
      },
      {
        n: 'Skewb · Step 2 · The white layer',
        t: [
          'Hold the white centre at the bottom. Four white corners belong around it. Two corners next to each other must show the same colour on the side they share.',
          'Add the corners one at a time. The spot you fill is always the bottom front right — turn the whole Skewb (white stays down) to bring an empty spot there.',
          'The corner you want must be on top at the front left or at the back right. From the other two top spots it can never reach the front right: turn the whole Skewb a quarter turn and look again.',
          'Look where its white sticker points and pick the case. A white corner that is at the bottom but twisted or in the wrong spot: bring it to the front right and do R U\' R\' once to lift it out.',
        ],
        c: [
          { n: 'Front left, white towards you', a: [{ m: "R U' R'" }] },
          { n: 'Front left, white facing left', a: [{ m: "L' U' L" }] },
          { n: 'Front left, white on top', a: [{ m: "B R' L' R B'" }] },
          { n: 'Back right, white facing back', a: [{ m: "R U R'" }] },
          { n: 'Back right, white facing right', a: [{ m: "L' U L" }] },
          { n: 'Back right, white on top', a: [{ m: "B' L R L' B" }] },
        ],
      },
      {
        n: 'Skewb · Step 3 · The top corners',
        t: [
          'Keep white at the bottom and look at the yellow stickers of the four top corners. Ignore the centres for now. Apart from "already done" there are only two pictures.',
          'Turn the whole Skewb until it looks like the picture, then do the moves.',
          'Afterwards the Skewb lies on another side — that is normal. Turn white back to the bottom.',
        ],
        c: [
          { n: 'No yellow on top', h: 'Hold it so that two yellow stickers face right.', end: 'x y', a: [{ m: "B' L R L'" }] },
          { n: 'Two yellow on top', h: 'Yellow on top at the front left and back right; the yellow at the front right faces right.', end: 'x y', a: [{ m: "L B R' U' B L R" }] },
        ],
      },
      {
        n: 'Skewb · Step 4 · The centres',
        t: [
          'All corners are done. Only centres are left: three, four or five of them are in the wrong place. The white one is already right.',
          'Keep white at the bottom and turn the whole Skewb until the colours match one of the pictures. Then do its moves.',
          'There are 16 pictures and each solution is the shortest possible. Start by learning the three-centre cases — they come up most.',
        ],
        c: [
          { n: 'Three centres (1)', a: [{ m: "B L' U' L U R' B' L" }] },
          { n: 'Three centres (2)', a: [{ m: "B' L' B R U' L' U L" }] },
          { n: 'Three centres (3)', a: [{ m: "L B' U' R L R' L' B" }] },
          { n: 'Three centres (4)', a: [{ m: "R' B' R' B U L' R' L R'" }] },
          { n: 'Three centres (5)', a: [{ m: "L R' U B L' B' L R L" }] },
          { n: 'Four centres (1)', a: [{ m: "L' B L U R L' B' R'" }] },
          { n: 'Four centres (2)', a: [{ m: "B' L R B L R' U' L'" }] },
          { n: 'Four centres (3)', a: [{ m: "L' B' R' L U R B R'" }] },
          { n: 'Four centres (4)', h: 'The four side centres swap with the ones opposite.', a: [{ m: "B L' U L' B' R U' R" }] },
          { n: 'Four centres (5)', h: 'The four side centres swap with their neighbours.', a: [{ m: "L R' B' L' B R L R L" }] },
          { n: 'Five centres (1)', a: [{ m: "B R L' R B' R' L' U L' R" }] },
          { n: 'Five centres (2)', a: [{ m: "R' B' R' L U' L R B R' L" }] },
          { n: 'Five centres (3)', a: [{ m: "R' B U B R' L R' L' R' B" }] },
          { n: 'Five centres (4)', a: [{ m: "L B L R' U R' L' B' L R'" }] },
          { n: 'Five centres (5)', a: [{ m: "L R' U R' L' B' L R' L B" }] },
          { n: 'Five centres (6)', a: [{ m: "L B' U' B' L R' L R L B'" }] },
        ],
      },
    ],
  }
);

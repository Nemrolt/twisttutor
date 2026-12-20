// Beginner course (layer by layer) and the video tutorials shown per section.
// Lesson texts are written for TwistMentor. Videos are embedded from YouTube and belong to their creators.
window.LEARN_SET = {
  id: 'Beginner', n: 'Beginner course',
  intro: [
    'Never solved a cube? Start here. You solve it in layers: first the white bottom, then the middle ring, then the yellow top.',
    'Each step has a short explanation and examples you can play on the 3D cube. Tap a card, press Play, and copy the moves on your own cube. Take one step per day if you like — nobody learns it in one go.',
  ],
  v: [
    { id: '7Ron6MN45LY', t: 'Learn How to Solve a Rubik\'s Cube in 10 Minutes (Beginner Tutorial)', by: 'J Perm' },
    { id: '24eHm4ri8WM', t: "Rubik's Cube: How to Read Algorithms (Full Notation Guide)", by: 'J Perm' },
  ],
  vnote: 'The video teaches the same layer-by-layer idea. Some last-layer steps are done a little differently there — both ways work, pick one.',
  g: [
    { n: 'Step 1 · Get to know the cube',
      t: [
        'The six centre pieces never move against each other: white is always opposite yellow, and the centre tells you the colour of its side.',
        'Edges have 2 colours, corners have 3. You never move single stickers — you move whole pieces to where their colours belong.',
        'Moves are written as letters: R = right side, L = left, U = top, D = bottom, F = front, B = back. A letter alone means a quarter turn clockwise (as if you look at that side); with \' it goes the other way; with 2 it is a half turn.',
        'Try the two little move groups below. You will use them all the time.',
      ],
      go: [['DRILL', 'Practise reading the moves →'], ['FULL', 'Stuck with your own cube? Enter it and get the solution step by step →']],
      c: [
        { n: 'Right-hand trigger', mask: 'full', h: 'Four moves with the right hand. On your own cube: do it 6 times in a row and everything is back where it started — try it!', a: [{ m: "R U R' U'" }] },
        { n: 'Left-hand trigger', mask: 'full', h: 'The mirror image with the left hand.', a: [{ m: "L' U' L U" }] },
      ] },
    { n: 'Step 2 · The white cross',
      t: [
        'Goal: a white plus sign on the bottom, where each white edge also matches the centre colour of its side.',
        'Hold yellow on top. Find a white edge, bring it to the top layer (if it is in the bottom layer in the wrong place, turn that side twice), turn the top until its other colour sits above the matching centre, then turn that side twice to drop it down.',
        'This step is solved by thinking, not by memorising. The examples show the most common situations for one edge.',
      ],
      go: [['Cross', 'More cross examples →'], ['SOLVER', 'Cross solver: mark your cube, get the solution →']],
      c: [
        { n: 'On top, white facing up', mask: 'cross', h: 'Side colour already matches its centre: just turn that side twice.', a: [{ m: 'F2' }] },
        { n: 'In the middle ring', mask: 'cross', h: 'When its side colour matches the front centre, one turn of the front brings it down.', a: [{ m: 'F' }] },
        { n: 'On top, white facing you', mask: 'cross', h: 'White faces the front, so F2 would put it in flipped. Go around the side instead.', a: [{ m: "U' R' F R" }] },
        { n: 'In place but flipped', mask: 'cross', h: 'It sits in the right spot with white facing the wrong way: take it out and bring it back turned around.', a: [{ m: "F D' L D" }] },
      ] },
    { n: 'Step 3 · The white corners',
      t: [
        'Goal: finish the white layer. Each corner goes between the three centres whose colours it has.',
        'Find a white corner in the top layer and turn the top until it sits directly above the spot it belongs to. Hold that spot at the front-right. Now look where the white sticker points and use the matching example.',
        'A white corner in the bottom layer in the wrong place or twisted? Hold it at the front right and do R U R\' once to lift it out, then solve it normally.',
      ],
      c: [
        { n: 'White facing right', mask: 'layer1', h: 'Three moves: up, away, back down.', a: [{ m: "R U R'" }] },
        { n: 'White facing you', mask: 'layer1', h: 'The mirror: the front side does the work.', a: [{ m: "F' U' F" }] },
        { n: 'White facing up', mask: 'layer1', h: 'First turn the white to the side, then it becomes the easy case.', a: [{ m: "R U2 R' U' R U R'" }] },
      ] },
    { n: 'Step 4 · The middle ring',
      t: [
        'Goal: the four edges of the middle ring. These are the edges without yellow.',
        'Find a top-layer edge with no yellow. Turn the top until its front colour sits above the same-coloured centre (a little upside-down T). Its top colour tells you where it must go: to the right or to the left.',
        'If an edge is stuck in the middle ring in the wrong spot, or in its own spot the wrong way round, put any yellow edge in its place with one of these sequences — that pushes it out to the top.',
      ],
      c: [
        { n: 'Edge goes to the right', mask: 'f2l', h: 'Move the edge away from its spot, then bring corner and edge down together.', a: [{ m: "U R U' R' U' F' U F" }] },
        { n: 'Edge goes to the left', mask: 'f2l', h: 'The mirror image for the left side.', a: [{ m: "U' L' U L U F U' F'" }] },
      ] },
    { n: 'Step 5 · The yellow cross',
      t: [
        'Goal: a yellow plus sign on top. Only look at the four yellow edges on top — ignore the corners and the side colours for now.',
        'You will see one of three pictures: a line, an L-shape or only the centre dot. Hold it as shown in the example, then do the moves.',
        'It is really one idea: F, then the right-hand trigger, then F back.',
      ],
      c: [
        { n: 'Line', mask: 'oll', top: true, h: 'Hold the line left-to-right.', a: [{ m: "F R U R' U' F'" }] },
        { n: 'L-shape', mask: 'oll', top: true, h: 'Hold the L in the back-left corner (like 9 o\'clock).', a: [{ m: "F U R U' R' F'" }] },
        { n: 'Dot', mask: 'oll', top: true, h: 'No yellow edges yet: do the line moves, turn the top twice, then the L moves.', a: [{ m: "F R U R' U' F' U2 F U R U' R' F'" }] },
      ] },
    { n: 'Step 6 · The yellow face',
      t: [
        'Goal: the whole top yellow. One sequence does it all — you may need it up to three times.',
        'Count the yellow corners that already face up. Exactly one: hold it at the front-left, as in the example. None: turn the top until a yellow sticker faces left on the front-left corner. Two: turn the top until a yellow sticker faces you on the front-left corner.',
        'Do the moves, look again, repeat until the top is yellow.',
      ],
      c: [
        { n: 'The "fish"', mask: 'oll', top: true, h: 'One yellow corner on top, at the front-left. This sequence is called Sune.', a: [{ m: "R U R' U R U2 R'" }] },
      ] },
    { n: 'Step 7 · Corners into place',
      t: [
        'Goal: every top corner in its right spot. Now you look at the side colours of the top layer.',
        'Look for two corners next to each other that show the same colour on one side — like a pair of headlights. Hold the headlights at the back and do the moves.',
        'No headlights anywhere? Do the moves once from any side, then you will find a pair. Headlights on all four sides? Skip this step.',
      ],
      c: [
        { n: 'Headlights at the back', mask: 'full', h: 'Three corners swap places; the yellow top stays yellow.', a: [{ m: "R' F R' B2 R F' R' B2 R2" }] },
      ] },
    { n: 'Step 8 · Last edges — solved!',
      t: [
        'Goal: the last edges. Turn the top so the corners match their sides.',
        'If one side is already completely finished, hold it at the back. The three other edges need to rotate — one way or the other. If the first try does not finish it, do the same moves once more.',
        'No finished side? Do the moves once from any side, then one side will be finished.',
        'That is the whole cube. From here, the Timer tab and the Algorithms menu (start with 2-Look OLL and 2-Look PLL) make you faster.',
      ],
      go: [['TIMER', 'Time your solves →']],
      c: [
        { n: 'Three edges rotate', mask: 'full', h: 'Finished side at the back. Two versions: one for each direction.', a: [{ m: "R U' R U R U R U' R' U' R2", l: 'one way round' }, { m: "R2 U R U R' U' R' U' R' U R'", l: 'the other way round' }] },
      ] },
  ],
};

// Video tutorials per section (set id -> list). All checked to exist; they play from YouTube and need internet.
window.VIDEOS = {
  DRILL: [
    { id: '24eHm4ri8WM', t: "Rubik's Cube: How to Read Algorithms (Full Notation Guide)", by: 'J Perm' },
    { id: 'wLuVF9Dk3AQ', t: "Rubik's Cube: Finger Tricks Tutorial (Beginner to Advanced)", by: 'J Perm' },
  ],
  Cross: [
    { id: 'IWXpkfwimo0', t: "Rubik's Cube: 7 Tips For An Efficient Cross Every Solve (CFOP)", by: 'J Perm' },
    { id: 'F4ju-U9OhdA', t: "Rubik's Cube 8-move Cross Example/Walkthrough Solves", by: 'J Perm' },
    { id: 'x93VB_v5ATM', t: "Rubik's Cube: Advanced Cross Tutorial", by: 'J Perm' },
  ],
  F2L: [
    { id: 'Ar_Zit1VLG0', t: 'Learn F2L in 6 minutes (Full Intuitive F2L Tutorial)', by: 'J Perm' },
    { id: 'bHvoKuN-0c4', t: "Rubik's Cube: 5 Tips To Immediately Improve Your F2L Look Ahead", by: 'J Perm' },
    { id: '3B_oB2YrLvk', t: "Advanced F2L Tutorial (CFOP)", by: 'J Perm' },
  ],
  '2-Look-OLL': [{ id: 'GhmYBgLoQQg', t: "Rubik's Cube: Easy 2-Look OLL Tutorial (Beginner CFOP)", by: 'J Perm' }],
  OLL: [
    { id: '47JfJxU7EjM', t: "Rubik's Cube: All 57 OLL Algorithms & Finger Tricks", by: 'J Perm' },
    { id: 'EI_ZVEphfuo', t: "Rubik's Cube: 7 Last Layer Tips (CFOP)", by: 'J Perm' },
  ],
  '2-Look-PLL': [{ id: 'f_Yor-ydZjs', t: "Rubik's Cube: Easy 2-Look PLL Tutorial (Beginner CFOP)", by: 'J Perm' }],
  PLL: [
    { id: 'JvqGU0UZPcE', t: 'Fast PLL Algorithms & Finger Tricks', by: 'J Perm' },
    { id: 'EI_ZVEphfuo', t: "Rubik's Cube: 7 Last Layer Tips (CFOP)", by: 'J Perm' },
  ],
};

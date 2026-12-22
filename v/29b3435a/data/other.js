// Courses for the puzzles that are not cubes. Same shape as the courses in more.js, plus `puzzle` (the model in puzzles.js).
// Pyraminx: its own block below (the beginner video's steps; one move pattern, R' L R L', for the whole puzzle).
// Skewb: Sarah Strong's beginner method, in her own letters (sarah.cubing.net/skewb/my-method). `model` picks those letters in puzzles.js.
// Megaminx: its own block below (the beginner video's steps, with the beginner moves of our 3x3 course moved to the Megaminx).
// Every algorithm is replayed on the puzzle models by the project's tests.
// `end` on a case or on one algorithm: how the solved puzzle is held after the moves (the Skewb sometimes ends lying on another side).
(function () {
// Pyraminx course: the 4 moves (right and left version) and the last-layer moves built on them.
const RI = "R' L R L'", LI = "L R' L' R", RV = RI + " U' L' U L", LV = LI + " U R U' R'";
const C3END = "R U R' U R U R' L R' L' R U' R U R' R U R' U R U R'"; // a case 1 position: after the case 3 card
const I = (m) => m.split(' ').filter(Boolean).reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t + "'")).join(' ');
window.MORE_SETS.push(
  {
    // Built on the beginner video's steps (times in stepvideos.js). One move pattern for the whole puzzle: the 4 moves,
    // right version R' L R L' (right tip down, left tip down, right up, left up), left version L R' L' R. Yellow is at the bottom.
    id: 'Pyraminx', n: 'Pyraminx course', puzzle: 'Pyraminx',
    intro: [
      'The Pyraminx is a pyramid with four faces. It is easier than it looks. You need nothing else first: no other puzzle.',
      'You learn one short move pattern, and you use it for the whole puzzle.',
    ],
    g: [
      { n: 'Pyraminx · Before you start · The pieces and the moves',
        t: [
          'Hold the Pyraminx with one face towards you and one point at the top. The face at the bottom is yellow in our pictures.',
          'Each of the four points has a small tip. It turns on its own and moves nothing else.',
          'Under each small tip is a bigger part: the big tip. It is the small tip together with the layer under it.',
          'The pieces in the middle of the big tips are the centres. Each centre shows a colour on three faces.',
          'The pieces between them are the edges. Each edge has two colours. Only the edges really travel round the puzzle.',
          'Letters: U is the top big tip, L the left one, R the right one. A small letter (u) turns only the small tip.',
          'R\' means: the right big tip goes down (its front part moves down). R means: it goes back up.',
          'L means: the left big tip goes down. L\' means: it goes back up.',
          'The 4 moves, right version: R\' L R L\'. Right tip down, left tip down, right tip up, left tip up.',
          'The 4 moves, left version: L R\' L\' R. Left tip down, right tip down, left tip up, right tip up.',
        ],
        pics: [
          { at: 2, f: [{ pz: 'Pyraminx', s: '', mask: 'G-R-Y', ring: ['G-R-Y'], cap: 'big tip' }, { pz: 'Pyraminx', s: '', mask: 'G-Y', ring: ['G-Y'], cap: 'edge' }] },
          { at: 6, f: [{ pz: 'Pyraminx', s: '', turn: "R'", cap: "R'" }, { pz: 'Pyraminx', s: '', turn: 'L', cap: 'L' }, { pz: 'Pyraminx', s: '', turn: 'U', cap: 'U' }] },
          { at: 8, play: RI, pz: 'Pyraminx', s: '' },
          { at: 9, play: LI, pz: 'Pyraminx', s: '' },
        ],
        c: [
          { n: 'The 4 moves, right version', h: 'Right tip down, left tip down, right tip up, left tip up.', a: [{ m: RI }] },
          { n: 'The 4 moves, left version', h: 'Left tip down, right tip down, left tip up, right tip up.', a: [{ m: LI }] },
        ],
      },
      { n: 'Pyraminx · Step 1 · The small tips',
        t: [
          'This is the easiest part, so do it first.',
          'Look at each small tip. Turn it until its colours line up with the piece next to it on every face.',
          'Already done? Every small tip matches the colours under it. Then go on.',
        ],
        pics: [
          { at: 1, seq: true, f: [{ pz: 'Pyraminx', s: "u'", ring: ['B-G-R'], cap: 'not lined up' }, { pz: 'Pyraminx', s: '', ring: ['B-G-R'], cap: 'after u' }] },
        ],
        c: [
          { n: 'A tip is turned', h: 'One small turn lines it up.', a: [{ m: 'u' }] },
          { n: 'Two tips are turned', a: [{ m: "r l'" }] },
        ],
      },
      { n: 'Pyraminx · Step 2 · Choose the yellow face',
        t: [
          'Pick one colour to start with. We use yellow; any colour works.',
          'Look at the four big tips. Three of them have yellow on them, one has none. These three show where the yellow face will be.',
          'Turn each of these three big tips until its centre shows yellow on that face. Now three yellow centres sit together: the start of the yellow face.',
          'Hold the puzzle with this face at the bottom from now on.',
          'Already done? The three yellow centres are on one face. Then go on.',
        ],
        pics: [
          { at: 2, seq: true, f: [{ pz: 'Pyraminx', s: "L' R B'", low: true, mask: 'c', cap: 'three big tips' }, { pz: 'Pyraminx', s: '', low: true, mask: 'c', cap: 'yellow centres together' }] },
        ],
        c: [
          { n: 'Three centres to turn', h: 'Turn each big tip with yellow until its yellow is at the bottom.', a: [{ m: "B R' L" }] },
        ],
      },
      { n: 'Pyraminx · Step 3 · The yellow edges',
        t: [
          'Goal: the three yellow edges in the bottom layer. Then the whole yellow face is done.',
          'Where does an edge go? The centres show each face\'s colour. The yellow-blue edge goes where the yellow face and the blue face meet. That is the only place it can go.',
          'Look in the top layer for an edge with yellow. Turn the whole puzzle so that its place is at the bottom of the face towards you.',
          'Turn the top (U) until the edge is on the face towards you with its yellow facing you.',
          'Edge on the right: do the right version: R\' L R L\'. The side that holds the edge goes down first.',
          'Edge on the left: do the left version: L R\' L\' R.',
          'Does the other colour face you, not yellow? Turn the top so the edge goes to the left side. Now yellow faces you. Do the left version.',
          'Is a yellow edge in its place but flipped, or in a wrong place at the bottom? Put any other top edge into that place with the same moves. This kicks the yellow edge out into the top layer. Then put it in the right way.',
          'The yellow face is done when the bottom layer also matches the side colours all round.',
        ],
        pics: [
          { at: 3, seq: true, f: [{ pz: 'Pyraminx', s: I(RI), mask: 'Y* c', ring: ['G-Y'], cap: 'yellow faces you' }, { pz: 'Pyraminx', s: '', mask: 'Y* c', ring: ['G-Y'], cap: 'after the right version' }] },
          { at: 4, play: RI, pz: 'Pyraminx', s: I(RI), mask: 'Y* c' },
          { at: 5, play: LI, pz: 'Pyraminx', s: I(LI), mask: 'Y* c' },
          { at: 6, seq: true, f: [{ pz: 'Pyraminx', s: I('U ' + LI), mask: 'Y* c', ring: ['G-Y'], cap: 'other colour faces you' }, { pz: 'Pyraminx', s: I(LI), mask: 'Y* c', ring: ['G-Y'], cap: 'after U' }] },
          { at: 7, seq: true, f: [{ pz: 'Pyraminx', s: I(RI + " U' " + RI), mask: 'Y* c', ring: ['G-Y'], cap: 'flipped' }, { pz: 'Pyraminx', s: I(RI), mask: 'Y* c', ring: ['G-Y'], cap: 'kicked out' }] },
        ],
        c: [
          { n: 'Edge on the right', h: 'Yellow faces you. Right version.', a: [{ m: RI }] },
          { n: 'Edge on the left', h: 'Yellow faces you. Left version.', a: [{ m: LI }] },
          { n: 'Yellow does not face you', h: 'U moves it to the left side. Then the left version.', a: [{ m: 'U ' + LI }] },
          { n: 'Flipped in its place', h: 'The right version kicks it out. U\' brings it back to the right. The right version again.', a: [{ m: RI + " U' " + RI }] },
        ],
      },
      { n: 'Pyraminx · Step 4 · The last three edges',
        t: [
          'Keep yellow at the bottom. First turn the top (U) so its centres line up with the side colours.',
          'Only the three top edges are left. Look at each one: how many of its two colours match the faces?',
          'All match: the Pyraminx is solved!',
          'Case 1: one edge matches nothing, the other two match one colour each. Hold the edge that matches nothing at the back.',
          'Now look at the face towards you. One of its two edges is wrong on this face: on the right or on the left.',
          'Wrong one on the right: do the right version (R\' L R L\'). It takes a yellow edge out. Now turn the top so this edge goes to the other side (U\'). Bring the yellow centre up to it (L\'), turn the top back (U), and bring the centre down again (L). Solved.',
          'Wrong one on the left: the mirror. Left version (L R\' L\' R), then U, R, U\', R\'. Solved.',
          'Case 2: one edge is solved, the other two only need to be flipped. Hold the solved edge and one wrong edge at the front. Wrong one on the right: right moves of case 1. On the left: left moves. Now you have case 1: solve it.',
          'Case 3: no edge matches anything. The three edges must go round. Do the right moves of case 1 once. Now you have case 1 (sometimes case 2 first). Solve it.',
          'You never need more than 3 of these move groups in this step.',
        ],
        pics: [
          { at: 3, f: [{ pz: 'Pyraminx', s: I(RV), mask: 'all', ring: ['B-R'], cap: 'case 1' }] },
          { at: 5, play: RV, pz: 'Pyraminx', s: I(RV) },
          { at: 6, play: LV, pz: 'Pyraminx', s: I(LV) },
        ],
        c: [
          { n: 'Line up the top', h: 'Turn the top until its centres match the sides.', a: [{ m: 'U' }] },
          { n: 'Case 1, right', h: 'Wrong one on the right of the front.', a: [{ m: RV }] },
          { n: 'Case 1, left', h: 'Wrong one on the left of the front.', a: [{ m: LV }] },
          { n: 'Case 2', h: 'Solved edge on the right, wrong one on the left: left moves, then case 1 right.', a: [{ m: LV + ' ' + RV }] },
          { n: 'Case 3', h: 'The right moves of case 1 once. Now it is case 1.', end: C3END, a: [{ m: RV }] },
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
);
})();
  (function () {
    // Megaminx course. Built on the beginner video's steps (its times are in stepvideos.js). The letters and the beginner moves are the ones
    // our 3x3 course teaches, moved to the Megaminx: look at one corner, F on the left, R on the right, U on top, D below F and R.
    // Whole-puzzle turns: y turns the puzzle round the top (the right face comes to the front), x round R (the front goes up).
    // Holds (from solved, colours as the usual scheme: white opposite grey, round white: green, red, blue, yellow, purple):
    const WD = "x' x'"; // white at the bottom, blue at the front, red at the right
    const YD = "x x y' x y'"; // yellow at the bottom, grey on top, orange at the front, light green at the right
    const BD = "x x y' x"; // blue at the bottom, grey on top, light green at the front, pink at the right
    const GD = "x x y y x'"; // green at the bottom, grey on top, cream at the front, light blue at the right (also: the grey-top hold)
    const GT = GD; // grey on top
    const GB = "y' x y'"; // grey at the bottom, orange at the front, light blue at the right
    const M4 = "R U R' U'", IR = "U R U R' U' F' U' F U", IR2 = "U' F' U' F U R U R' U'";
    const times = (k) => Array(k).fill(M4).join(' ');
    const STAR = "F U R U' R' F'", STAR2 = "F R U R' U' F'", LINE = "R U R' U R U3 R'";
    const FWD = "R U R'", BACK = "R U' R'";
    const DONE2 = 'c W* G-R B-R G-P B-Y P-Y'; // what is done before step 3
    const MZ = 'Megaminx', I = (m) => m.split(' ').reverse().map((t) => (t.includes("'") ? t.replace("'", '') : t.replace(/^([A-Za-z]+)/, "$1'"))).join(' ');
    const P = (s, more) => Object.assign({ pz: MZ, s }, more || {}); // a picture frame
    window.MORE_SETS.push({
      id: 'Megaminx', n: 'Megaminx course', puzzle: 'Megaminx',
      intro: [
        'The Megaminx has 12 faces. Each face has five sides. It looks hard, but you only need a few short move groups, and you learn all of them here. You need no other puzzle first.',
        'You start with white. Then you build the faces next to it, one after another. The grey face comes last.',
      ],
      g: [
        { n: 'Megaminx · Before you start · Letters and the 4 moves',
          t: [
            'Hold the Megaminx so that one corner points at you. Look at that corner.',
            'The face on the left of the corner is F (front). The face on the right is R (right). The face on top is U (up).',
            'Under F and R is one more face: D (down). Left of F, on top, is L (left).',
            'A letter alone means: turn that face one step, the way the hands of a clock go when you look straight at it. One step is one fifth of a full turn.',
            'A dash (\') means: turn the other way. Say "prime". R\' is "R prime".',
            'A number after the letter means: do it that many times. F\'2 is F\' two times. U3 is U three times.',
            'y means: turn the whole puzzle, not one face. The right face comes to the front. Hold it the new way and go on.',
            'You need one thing in many steps: the 4 moves.',
            'The 4 moves: R U R\' U\'. Right face up, top to the left, right face down, top to the right.',
            'Do the 4 moves 6 times in a row: your puzzle looks like before again. Practise until your hands know them.',
          ],
          pics: [
            { at: 1, f: [P('', { ring: ['G'], cap: 'F front' }), P('', { ring: ['R'], cap: 'R right' }), P('', { ring: ['W'], cap: 'U top' })] },
            { at: 3, f: [P('', { turn: 'F', cap: 'F' }), P('', { turn: 'R', cap: 'R' }), P('', { turn: 'U', cap: 'U' }), P('', { turn: 'D', cap: 'D' }), P('', { side: 'L', turn: 'L', cap: 'L' })] },
            { at: 4, f: [P('', { turn: 'R', cap: 'R' }), P('', { turn: "R'", cap: "R'" })] },
            { at: 8, play: M4, pz: MZ, s: '' },
          ],
          c: [
            { n: 'The 4 moves', h: 'R U R\' U\'. Do it 6 times and the puzzle is back to the start.', a: [{ m: M4 }] },
          ],
        },
        { n: 'Megaminx · Step 1 · The white star',
          t: [
            'Goal: a white star on top. That is the white centre with its 5 white edges round it. Each white edge must also match the centre of the face next to it.',
            'Edges have 2 colours. Corners have 3 colours. The piece in the middle of each face is the centre. Centres never move to another place, so the centre tells you the colour of its face.',
            'Hold the Megaminx with the white centre on top.',
            'Look first: is a white edge already on top, in its right place? White faces up, and its other colour matches the centre next to it. Leave it there. If all 5 are like that, this step is already done.',
            'Pick one white edge. Look at its other colour, for example green. Its place is between the white centre and the green centre.',
            'Does the edge sit on the green face? Turn the green face until the edge comes up next to the white centre.',
            'Is the edge far away? Turn the faces at the bottom (never the white top) to bring it to the green face. Then bring it up.',
            'Did it come up with white facing out to the side? Then it is flipped. Hold it at the front and do F U\' R U. Now white faces up.',
            'Is a white edge stuck between two faces, half way down? Hold it at the front right and do R\' D\' R. Now it is lower down. Go on as above.',
            'Is a white edge on top, but in the wrong place? Turn that face two steps. Now it is lower down. Go on as above.',
            'Do this for all 5 white edges, one by one. Always check both colours of each edge.',
          ],
          pics: [
            { at: 1, f: [P('', { mask: 'W-G', ring: ['W-G'], cap: 'edge: 2 colours' }), P('', { mask: 'W-G-R', ring: ['W-G-R'], cap: 'corner: 3 colours' }), P('', { mask: 'c', ring: ['W', 'G', 'R'], cap: 'centres' })] },
            { at: 5, seq: true, f: [P(I("F'2"), { mask: 'c W*', ring: ['W-G'], turn: "F'2", cap: "F'2" }), P('', { mask: 'c W*', ring: ['W-G'], cap: 'done' })] },
            { at: 6, seq: true, f: [P(I("D F'2"), { mask: 'c W*', ring: ['W-G'], turn: 'D', cap: 'D' }), P(I("F'2"), { mask: 'c W*', ring: ['W-G'], cap: 'on the green face' })] },
            { at: 7, seq: true, f: [P(I("F U' R U"), { mask: 'c W*', ring: ['W-G'], cap: 'flipped' }), P('', { mask: 'c W*', ring: ['W-G'], cap: "after F U' R U" })] },
            { at: 8, seq: true, f: [P(I("R' D' R F'2"), { mask: 'c W*', ring: ['W-G'], cap: 'stuck' }), P(I("F'2"), { mask: 'c W*', ring: ['W-G'], cap: "after R' D' R" })] },
          ],
          c: [
            { n: 'Edge on the green face', h: 'Green faces you, white faces down. F\'2 brings it up.', a: [{ m: "F'2" }] },
            { n: 'Edge far away', h: 'D brings it to the green face. Then F\'2 brings it up.', a: [{ m: "D F'2" }] },
            { n: 'It came up flipped', h: 'White faces you, not up. F U\' R U turns it the right way.', a: [{ m: "F U' R U" }] },
            { n: 'Stuck half way down', h: 'R\' D\' R takes it down to the green face. Then F\'2 brings it up.', a: [{ m: "R' D' R F'2" }] },
            { n: 'On top in the wrong place', h: 'R\'2 takes it down. D\' brings it to the green face. F\'2 brings it up.', a: [{ m: "R'2 D' F'2" }] },
          ],
        },
        { n: 'Megaminx · Step 2 · White corners and the next edges',
          t: [
            'Goal: the whole white face, and then the 5 edges just above it.',
            'Turn the Megaminx over: white is now at the bottom.',
            'Look first: are all white corners in their places, white facing down, and the side colours matching? Then go on with the edges below.',
            'Find a corner with white on it in the top part. Look at its other two colours. Its place is between the centres of those two colours.',
            'Hold the puzzle so that this place is at the front right of the bottom.',
            'Bring the corner to the spot just above it: the front right of the top. Turn only faces that do not touch white, so nothing white moves.',
            'Now do the 4 moves (R U R\' U\'). Look at the corner. Do the 4 moves again until white faces down. That is 1, 3 or 5 times.',
            'Is a white corner at the bottom, but wrong? Hold it at the front right and do the 4 moves once. Now it is in the top. Go on as above.',
            'Now the 5 edges just above the white face. Each has two of these colours: green, red, blue, yellow, purple. Find one in the top part.',
            'Hold the puzzle so that its place is at the front right, between the two centres of its colours.',
            'Bring the edge to the front of the top, its front colour matching the front centre. Do U R U R\' U\' F\' U\' F U.',
            'Or bring it to the right of the top, its right colour matching the right centre. Do U\' F\' U\' F U R U R\' U\'. Again, turn only faces that do not touch white.',
            'Is an edge stuck in its place but the wrong way round, or in a wrong place? Put any top edge there with the same moves. Now the stuck edge is in the top. Go on as above.',
          ],
          pics: [
            { at: 5, seq: true, f: [P(WD + ' ' + I(times(1)), { low: true, mask: 'c W*', ring: ['W-B-R'], cap: 'front right of the top' }), P(WD, { low: true, mask: 'c W*', ring: ['W-B-R'], cap: 'after the 4 moves' })] },
            { at: 6, low: true, play: times(3), pz: MZ, s: WD + ' ' + I(times(3)), mask: 'c W*' },
            { at: 10, seq: true, f: [P(WD + ' ' + I(IR), { low: true, mask: 'c W* B-R', ring: ['B-R'], cap: 'front matches' }), P(WD, { low: true, mask: 'c W* B-R', ring: ['B-R'], cap: 'after the moves' })] },
            { at: 10, low: true, play: IR, pz: MZ, s: WD + ' ' + I(IR), mask: 'c W* B-R' },
            { at: 11, seq: true, f: [P(WD + ' ' + I(IR2), { low: true, mask: 'c W* B-R', ring: ['B-R'], cap: 'right matches' }), P(WD, { low: true, mask: 'c W* B-R', ring: ['B-R'], cap: 'after the moves' })] },
          ],
          c: [
            { n: 'White faces right', end: WD, h: 'The 4 moves once.', a: [{ m: times(1) }] },
            { n: 'White faces up', end: WD, h: 'The 4 moves 3 times.', a: [{ m: times(3) }] },
            { n: 'White faces you', end: WD, h: 'The 4 moves 5 times.', a: [{ m: times(5) }] },
            { n: 'Edge goes in to the right', end: WD, h: 'The front colour matches the centre under it.', a: [{ m: IR }] },
            { n: 'Edge comes in from the right', end: WD, h: 'The right colour matches the right centre.', a: [{ m: IR2 }] },
          ],
        },
        { n: 'Megaminx · Step 3 · One face after another',
          t: [
            'Now build the faces next to white, one after another. Each face is done like the white one: first its star, then its corners, then the edges between them. Never break what is done.',
            'A good order: yellow, then blue, then red. Then purple and green, in either order.',
            'Hold the face you build at the bottom. Grey is often on top: that part is still mixed, so you can turn the top freely.',
            'The corners and the edges between them go in exactly like in step 2: corner at the front right of the top, then the 4 moves 1, 3 or 5 times; edge with U R U R\' U\' F\' U\' F U or U\' F\' U\' F U R U R\' U\'.',
            'The star pieces are harder. Their places are at the bottom, far from the top. So you first bring the empty place up.',
            'Find the star piece. Hold the puzzle so that its other colour is the right face (R). Turn R one step: the empty star place comes up to the front right.',
            'Now it is a normal place, like in step 2. Bring the piece in with one of the two edge moves. Then turn R back (R\'). The piece goes down into the star.',
            'Look at the top after the first turn. Did a finished piece come up? Then turn back. Hold the other colour at the front instead (F) and start with F\'. At the end turn F back.',
            'The last faces are the trickiest: many pieces round them are done. Use this trick, and always check that every finished piece is back at the end.',
            'Is a piece stuck in a wrong place? Put any piece from the top there with the same moves. Now the stuck piece is in the top.',
            'When the five faces next to white are done, only the grey face and the pieces round it are left.',
          ],
          pics: [
            { at: 2, f: [P(YD, { low: true, mask: DONE2, cap: 'yellow at the bottom' })] },
            { at: 5, seq: true, f: [P(YD + ' ' + I("R " + IR + " R'"), { low: true, mask: DONE2 + ' LG-Y', ring: ['LG-Y'], turn: 'R', cap: 'R' }), P(YD + ' ' + I(IR + " R'"), { low: true, mask: DONE2 + ' LG-Y', ring: ['LG-Y'], cap: 'the place is up' })] },
            { at: 6, low: true, play: "R " + IR + " R'", pz: MZ, s: YD + ' ' + I("R " + IR + " R'"), mask: DONE2 + ' LG-Y' },
            { at: 7, low: true, play: "F' " + IR2 + " F", pz: MZ, s: BD + ' ' + I("F' " + IR2 + " F"), mask: DONE2 + ' Y* B-LG' },
            { at: 3, seq: true, f: [P(YD + ' ' + I(times(1)), { low: true, mask: DONE2 + ' LG-O-Y', ring: ['LG-O-Y'], cap: 'corner' }), P(YD + ' ' + I(IR), { low: true, mask: DONE2 + ' Y* LG-O', ring: ['LG-O'], cap: 'edge' })] },
          ],
          c: [
            { n: 'Yellow corner', end: YD, h: 'Like a white corner: the 4 moves once.', a: [{ m: times(1) }] },
            { n: 'Yellow edge', end: YD, h: 'Like the edges of step 2.', a: [{ m: IR }] },
            { n: 'Star piece: R first', end: YD, h: 'R brings the empty place up. The edge moves put the piece in. R\' takes it down.', a: [{ m: "R " + IR + " R'" }] },
            { n: 'Star piece: F first', end: BD, h: 'R would lift a finished piece here. So F\' first, and F at the end.', a: [{ m: "F' " + IR2 + " F" }] },
            { n: 'Last face: star piece', end: GD, h: 'The green face, last. R first, R\' at the end.', a: [{ m: "R " + IR + " R'" }] },
            { n: 'Last face: the other star piece', end: GD, h: 'Here F\' first, F at the end.', a: [{ m: "F' " + IR2 + " F" }] },
          ],
        },
        { n: 'Megaminx · Step 4 · The grey star',
          t: [
            'Only the grey face is left. Hold the Megaminx with grey on top.',
            'Goal: a grey star. All 5 grey edges have grey facing up. They do not need to match the sides yet.',
            'Look first: do all 5 grey edges show grey on top? Then this step is already done.',
            'Two edges without grey on top, next to each other: hold them at the front and at the right. Do F U R U\' R\' F\'.',
            'Two edges without grey on top, not next to each other: hold one at the front and one at the back right. Do F R U R\' U\' F\'.',
            'Four edges without grey on top: fix two of them with one of these. Then fix the other two.',
          ],
          pics: [
            { at: 3, seq: true, f: [P(GT + ' ' + I(STAR), { mask: 'Gy*', cap: 'front and right' }), P(GT, { mask: 'Gy*', cap: "after F U R U' R' F'" })] },
            { at: 4, seq: true, f: [P(GT + ' ' + I(STAR2), { mask: 'Gy*', cap: 'front and back right' }), P(GT, { mask: 'Gy*', cap: "after F R U R' U' F'" })] },
            { at: 3, play: STAR, pz: MZ, s: GT + ' ' + I(STAR), mask: 'Gy*' },
          ],
          c: [
            { n: 'Two next to each other', end: GT, h: 'Front and right.', a: [{ m: STAR }] },
            { n: 'Two not next to each other', end: GT, h: 'Front and back right.', a: [{ m: STAR2 }] },
            { n: 'Four wrong', end: GT, h: 'One pair, turn the top, then the other pair.', a: [{ m: STAR + ' U ' + STAR2 }] },
          ],
        },
        { n: 'Megaminx · Step 5 · Line up the star',
          t: [
            'Goal: each grey edge also matches the centre of the face next to it.',
            'Turn the top and count how many grey edges match their side centre. Stop where most of them match.',
            'All 5 match: this step is done.',
            'Two match, next to each other: hold them at the front and the left. Do R U R\' U R U3 R\'. Not solved yet? Do it once more.',
            'Two match, but not next to each other: turn the top one step to the right and look. If one edge matches now, keep it. If not, turn the top one step to the left instead: now one matches.',
            'Turn the whole puzzle so that this edge is at the front. Do R U R\' U R U3 R\'. Look: does the edge next to it match now too? If not, do it once more. Now two next to each other match. Go on as above.',
            'Only one can match, whichever way you turn the top? Do R U R\' U R U3 R\' from anywhere. Then look again.',
          ],
          pics: [
            { at: 3, seq: true, f: [P(GT + ' ' + I(LINE), { mask: 'Gy* c', cap: 'front and left match' }), P(GT, { mask: 'Gy* c', cap: "after R U R' U R U3 R'" })] },
            { at: 3, play: LINE, pz: MZ, s: GT + ' ' + I(LINE), mask: 'Gy* c' },
          ],
          c: [
            { n: 'Two next to each other, once', end: GT, h: 'The two edges at the front and the left.', a: [{ m: LINE }] },
            { n: 'Two next to each other, twice', end: GT, h: 'Not solved after once: do it again.', a: [{ m: LINE + ' ' + LINE }] },
            { n: 'Two not next to each other', end: GT, h: 'U makes one match at the front. The sequence twice: now its neighbour matches too. Then y, and the sequence twice more.', a: [{ m: 'U ' + LINE + ' ' + LINE + ' y ' + LINE + ' ' + LINE }] },
          ],
        },
        { n: 'Megaminx · Step 6 · Turn the grey corners',
          t: [
            'Goal: every grey corner has grey on the grey face. The corners do not need to be in their places yet.',
            'Turn the Megaminx over: grey is now at the bottom.',
            'Look first: do all grey corners show grey at the bottom? Then this step is done.',
            'Hold the puzzle so that a grey corner that is not done is at the front right of the bottom.',
            'Do the 4 moves (R U R\' U\'). Look at the corner. Do the 4 moves again until grey faces down. That is 2 or 4 times. Always finish all 4 moves.',
            'Do not be afraid: the rest of the puzzle looks mixed now. It comes back at the end.',
            'Turn only the bottom (not the whole puzzle) to bring the next corner that is not done to the front right. Do the 4 moves again until its grey faces down.',
            'When the last corner is done, everything else comes back too. Turn the bottom if needed.',
            'Mistakes that happen often: a move is missing, or you turned the whole puzzle instead of only the bottom.',
          ],
          pics: [
            { at: 3, f: [P(GB + ' ' + I(times(2)), { low: true, mask: 'Gy*', ring: ['Gy-LB-O'], cap: 'not done, front right' })] },
            { at: 4, low: true, play: times(2), pz: MZ, s: GB + ' ' + I(times(2)), mask: 'Gy*' },
          ],
          c: [
            { n: 'Grey faces right', end: GB, h: 'The 4 moves 2 times.', a: [{ m: times(2) }] },
            { n: 'Grey faces you', end: GB, h: 'The 4 moves 4 times.', a: [{ m: times(4) }] },
          ],
        },
        { n: 'Megaminx · Step 7 · Corners to their places',
          t: [
            'Goal: every grey corner in its place. Then the puzzle is solved. Keep grey at the bottom.',
            'You use two short move groups. Forward: R U R\'. That is the first 3 of the 4 moves. It takes the corner at the front right of the bottom up.',
            'Backward: R U\' R\'. It puts a corner from the top down into the front right of the bottom.',
            'Start at any corner that is not in its place: turn the bottom to bring it to the front right. Do forward.',
            'Now look at the top: one corner up there shows grey. Read its two other colours.',
            'Turn only the bottom until the place between the grey edges of those two colours is at the front right.',
            'Do the other move group: backward after forward, forward after backward.',
            'Look again at the top for the corner that shows grey, and go on like this. They always change: forward, backward, forward, backward.',
            'No corner up there shows grey? Turn the bottom to bring any corner that is not in its place to the front right, and do the next move group.',
            'Forgot which one is next? Look at the top face. If it looks mostly mixed, do backward. If it looks mostly solved, do forward.',
            'Go on until every corner is in its place. Turn the bottom at the end. The Megaminx is solved!',
          ],
          pics: [
            { at: 1, low: true, play: FWD, pz: MZ, s: GB, mask: 'Gy*' },
            { at: 2, low: true, play: BACK, pz: MZ, s: GB + ' ' + I(BACK), mask: 'Gy*' },
          ],
          c: [
            { n: 'Forward', end: GB + ' ' + FWD, h: 'R U R\': the corner goes up.', a: [{ m: FWD }] },
            { n: 'Backward', end: GB, h: 'R U\' R\': a corner comes down.', a: [{ m: BACK }] },
          ],
        },
      ],
    });
  })();

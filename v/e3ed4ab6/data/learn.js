// Beginner course (layer by layer) and the video tutorials shown per section.
// Lesson texts are written for TwistMentor. Videos are embedded from YouTube and belong to their creators.
// The course follows the steps of its video one by one. Every move sequence is checked by test/beginner-test.js.
(function () {
  // Positions a learner really has at each step, built from real moves (never shown, only used to set up the examples):
  // the steps before are done, everything after is mixed up. pre = the position after the example's moves.
  const X1 = "z2 D D L' D2 L F D' F' L D L' B D' B' D D2"; // white cross on top (held white up), the rest mixed
  const X2 = "U R U' R' U' F' U F y' U y y2 U y2 y' U' L' U L U F U' F' y y' U' L' U L U F U' F' y y' U R U' R' U' F' U F y y F R U R' U' F' y'"; // white side done
  const X3 = "y L' U' L U' L' U2 L y' y2 U R U' L' U R' U' L y2 y L' U' L U' L' U2 L y' y2 U y2 y' R U R' U R U2 R' y y' U R U' L' U R' U' L y y' U R U' L' U R' U' L y"; // two layers done
  const X4 = "U y2 U y2 L' U' L U' L' U2 L U U R U' L' U R' U' L y' R U R' U R U2 R' y y2 R U R' U R U2 R' y2"; // yellow cross done
  const TW = "z2 R U R' U' R U R' U' D R U R' U' R U R' U' R U R' U' R U R' U' D' z2"; // turns two top corners in place
  const X5 = "y U R U' L' U R' U' L y' y' U R U' L' U R' U' L y y' U R U' L' U R' U' L y " + TW + ' y2 ' + TW + ' y2'; // cross colours match
  const X6 = TW + ' U ' + TW + " U' y " + TW + " y' U2 " + TW + ' U2'; // corners in their places, turned wrong
  const R4 = "R U R' U'", A4 = "F R U R' U' F'", S5 = "R U R' U R U2 R' U", N6 = "U R U' L' U R' U' L";
  const RI = "U R U R' U' y L' U' L U", LI = "U' L' U' L U y' R U R' U'";
  const times = (m, n) => Array(n).fill('(' + m + ')').join(' ');
  // states for the pictures of step 4: line, L at the top left, dot (each one turns into the next with F R U R' U' F')
  const LINE = "F U R U' R' F'", ELL = LINE + ' ' + LINE, DOT = ELL + " U2 F U R U' R' F'";
  const S7 = X6 + ' z2 D D'; // step 7: a corner with yellow facing right at the front right of the bottom layer
  window.LEARN_SET = {
    id: 'Beginner', n: 'Beginner course',
    intro: [
      'Never solved a cube? Start here. You solve it one layer at a time: first the white side, then the middle, then the yellow side.',
      'Each step has short rules, small pictures and examples. Tap an example and press Play. The big cube shows you the moves. Do the same on your own cube.',
      'Go slowly. One step a day is fine. Being fast comes later.',
    ],
    v: [
      { id: '7Ron6MN45LY', t: 'Learn How to Solve a Rubik\'s Cube in 10 Minutes (Beginner Tutorial)', by: 'J Perm' },
      { id: '24eHm4ri8WM', t: "Rubik's Cube: How to Read Algorithms (Full Notation Guide)", by: 'J Perm' },
    ],
    g: [
      { n: 'Before you start · Letters and the 4 moves',
        t: [
          'Hold the cube so that one side looks at you. That side is the front.',
          'Every side has a letter. A letter alone means: turn that side a quarter turn.',
          'Which way? Look straight at that side. Turn it the way the hands of a clock go.',
          'F (front): the front turns. Its top goes to the right.',
          'R (right): the right side turns. Its front goes up.',
          'U (up): the top turns. Its front goes to the left.',
          'L (left): the left side turns. Its front goes down.',
          'D (down): the bottom turns. Its front goes to the right.',
          'B (back): the back turns. Seen from the front, its top goes to the left.',
          'A dash (\') means: turn the other way. Say "prime". R\' is "R prime".',
          'R\': the right side turns. Its front goes down.',
          'A 2 means: turn twice. That is a half turn. Both ways give the same.',
          'You need one thing in almost every step: the 4 moves.',
          'Right 4 moves: R U R\' U\'. Right side up, top to the left, right side down, top to the right.',
          'Left 4 moves: L\' U\' L U. Left side up, top to the right, left side down, top to the left.',
          'Do the right 4 moves 6 times in a row: your cube looks like before again. Practise until your hands know the moves.',
        ],
        pics: [
          { at: 8, clip: 'b0-moves', f: [{ turn: 'F', cap: 'F front' }, { turn: 'R', cap: 'R right' }, { turn: 'U', cap: 'U top' }, { side: 'L', turn: 'L', cap: 'L left' }, { under: true, turn: 'D', cap: 'D bottom' }, { side: 'B', turn: 'B', cap: 'B back' }] },
          { at: 11, clip: 'b0-prime', f: [{ turn: 'R', cap: 'R' }, { turn: "R'", cap: "R'" }, { turn: 'R2', cap: 'R2' }] },
          { at: 13, seq: true, play: R4, f: [{ turn: 'R', full: true, cap: 'R' }, { s: 'R', turn: 'U', full: true, cap: 'U' }, { s: 'R U', turn: "R'", full: true, cap: "R'" }, { s: "R U R'", turn: "U'", full: true, cap: "U'" }, { s: R4, cap: 'done' }] },
          { at: 14, seq: true, play: "L' U' L U", side: 'L', f: [{ side: 'L', turn: "L'", full: true, cap: "L'" }, { side: 'L', s: "L'", turn: "U'", full: true, cap: "U'" }, { side: 'L', s: "L' U'", turn: 'L', full: true, cap: 'L' }, { side: 'L', s: "L' U' L", turn: 'U', full: true, cap: 'U' }, { side: 'L', s: "L' U' L U", cap: 'done' }] },
        ],
        go: [['DRILL', 'Practise the letters →'], ['FULL', 'Stuck? Enter your cube and get the moves, step by step →']],
        c: [
          { n: 'Right 4 moves', mask: 'full', pre: R4, h: 'R U R\' U\'. Do it 6 times and the cube is back to the start.', a: [{ m: R4 }] },
          { n: 'Left 4 moves', mask: 'full', pre: "L' U' L U", h: 'L\' U\' L U. The same with the left hand.', a: [{ m: "L' U' L U" }] },
        ] },
      { n: 'Step 1 · The white cross',
        t: [
          'Goal: a white plus sign on top. Each white edge must also match the centre colour of the side next to it.',
          'Edges have 2 colours. Corners have 3 colours. The piece in the middle of each side is the centre. Centres never change places, so the centre tells you the colour of its side.',
          'Hold the cube with the white centre on top.',
          'Look first: is a white edge already on top, in its right place? White faces up, and its other colour matches the centre next to it. Leave it there. If all 4 are like that, this step is already done.',
          'Find an edge with white on it in the bottom layer. Look at its other colour.',
          'Turn the bottom layer until that edge is right under the centre with the same colour.',
          'Now turn that side twice. The edge comes up to the top, next to the white centre.',
          'Did it come up with white facing out to the side? Then it is flipped. Hold it at the front and do F U\' R U. Now white faces up.',
          'Is a white edge in the middle layer? Turn the cube so it is at the front right. Do R\' D\' R. Now it is in the bottom layer. Go on as above.',
          'Is a white edge on top, but in the wrong place? Turn that side twice. Now it is in the bottom layer. Go on as above.',
          'Do this for all 4 white edges. Always check both colours of each edge.',
        ],
        pics: [
          { at: 1, f: [{ s: 'z2', lit: ['UF'], ring: ['UF'], cap: 'edge: 2 colours' }, { s: 'z2', lit: ['UFR'], ring: ['UFR'], cap: 'corner: 3 colours' }, { s: 'z2', lit: ['U', 'F', 'R'], ring: ['U', 'F', 'R'], cap: 'centres' }] },
          { at: 5, seq: true, clip: 'b1-bottom', f: [{ s: 'z2 F2 D', mask: 'cross', arrow: "D'", cap: 'turn the bottom' }, { s: 'z2 F2', mask: 'cross', ring: ['DF', 'F'], cap: 'under its colour' }] },
          { at: 6, seq: true, f: [{ s: 'z2 F2', mask: 'cross', arrow: 'F2', cap: 'F2' }, { s: 'z2', mask: 'cross', ring: ['UF'], cap: 'done' }] },
          { at: 7, seq: true, clip: 'b1-flip', f: [{ s: "z2 U' R' U F'", mask: 'cross', ring: ['UF'], cap: 'flipped' }, { s: 'z2', mask: 'cross', ring: ['UF'], cap: "after F U' R U" }] },
          { at: 8, seq: true, clip: 'b1-other', f: [{ s: "z2 B2 D2 R' D R", mask: 'cross', arrow: "R' D' R", cap: "R' D' R" }, { s: "z2 B2 D2", mask: 'cross', ring: ['DF'], cap: 'now in the bottom layer' }] },
          { at: 9, seq: true, f: [{ s: 'z2 F2 D R2', mask: 'cross', ring: ['UR'], cap: 'wrong place' }, { s: 'z2 F2 D', mask: 'cross', ring: ['DR'], cap: 'after R2' }] },
        ],
        go: [['Cross', 'More white cross examples →'], ['SOLVER', 'Cross helper: mark your cube, get the moves →']],
        c: [
          { n: 'Edge in the bottom', mask: 'cross', pre: X1 + " F2 D D' F2", h: 'Turn the bottom until the edge is under its colour (here D\'). Then turn that side twice (F2).', a: [{ m: "D' F2" }] },
          { n: 'It came up flipped', mask: 'cross', pre: X1 + " U' R' U F' F U' R U", h: 'White faces you, not up. F U\' R U turns it the right way.', a: [{ m: "F U' R U" }] },
          { n: 'Edge in the middle layer', mask: 'cross', pre: X1 + " F R' D' R", h: 'R\' D\' R moves it down into the bottom layer. Then solve it like the first example.', a: [{ m: "R' D' R" }] },
          { n: 'On top, wrong place', mask: 'cross', pre: X1 + ' F2 D R2 R2', h: 'Turn that side twice (R2). Now the edge is in the bottom layer.', a: [{ m: 'R2' }] },
        ] },
      { n: 'Step 2 · The white corners',
        t: [
          'Turn the cube over: the white cross goes to the bottom, yellow is on top.',
          'Goal: the whole white side, and on every side the bottom row matches the centre.',
          'Each corner has 3 colours. Its place is between the 3 centres with the same colours.',
          'Is a white corner already in its place, with white at the bottom and its colours matching the sides? Leave it there. If all 4 are like that, this step is already done.',
          'Find a corner with white on it in the top layer.',
          'Turn the top until the corner is right above its place.',
          'Hold the cube so this corner is at the front right, at the top.',
          'Do the right 4 moves. Is the corner in its place now, with white at the bottom? If not, do the 4 moves again. Keep going until it is. It takes 1, 3 or 5 times.',
          'You can also hold the corner at the front left and use the left 4 moves.',
          'Is a white corner stuck in the bottom layer, in the wrong place or turned wrong? Hold it at the front right and do the right 4 moves once. Now it is on top. Go on as above.',
          'Do this for all 4 white corners.',
        ],
        pics: [
          { at: 2, f: [{ under: true, lit: ['DFR', 'D', 'F', 'R'], ring: ['DFR', 'D', 'F', 'R'], cap: 'a corner and its 3 centres' }] },
          { at: 5, clip: 'b2-corner', seq: true, f: [{ s: X2 + " U R U' R' U", mask: 'layer1', arrow: "U'", cap: 'turn the top' }, { s: X2 + " U R U' R'", mask: 'layer1', ring: ['UFR', 'F', 'R'], cap: 'above its place' }] },
          { at: 7, clip: 'b2-again', f: [{ s: X2 + " U R U' R'", mask: 'layer1', ring: ['UFR'], cap: 'white right: 1 time' }, { s: X2 + ' ' + times(R4, 3), mask: 'layer1', ring: ['UFR'], cap: 'white up: 3 times' }, { s: X2 + ' ' + R4, mask: 'layer1', ring: ['UFR'], cap: 'white front: 5 times' }] },
          { at: 9, clip: 'b2-stuck', seq: true, f: [{ s: X2 + " L' U L U' R U R'", mask: 'layer1', ring: ['DFR'], cap: 'stuck' }, { s: X2 + " L' U L U' R U R' " + R4, mask: 'layer1', ring: ['UFR'], cap: 'now on top' }] },
        ],
        c: [
          { n: 'White faces right', mask: 'layer1', pre: X2 + " U R U' R' " + R4, h: '1 time the 4 moves.', a: [{ m: R4 }] },
          { n: 'White faces up', mask: 'layer1', pre: X2 + ' ' + times(R4, 6), h: '3 times the 4 moves.', a: [{ m: times(R4, 3) }] },
          { n: 'White faces you', mask: 'layer1', pre: X2 + ' ' + times(R4, 6), h: '5 times the 4 moves.', a: [{ m: times(R4, 5) }] },
          { n: 'Stuck in the bottom', mask: 'layer1', pre: X2 + ' ' + times(R4, 3), h: '1 time the 4 moves brings it up. Then turn the top until it is above its place and go on.', a: [{ m: R4 }] },
        ] },
      { n: 'Step 3 · The middle layer',
        t: [
          'Goal: the 4 edges of the middle layer. Then the first two layers are done.',
          'Is a middle edge already in its place, with both colours matching the centres? Leave it there. If all 4 are like that, this step is already done.',
          'Find an edge in the top layer with no yellow on it.',
          'Turn the top until the front colour of that edge matches the centre below it. Edge and centre now look like an upside-down T.',
          'Now look at the top colour of the edge. Same as the right centre? The edge goes to the right. Same as the left centre? It goes to the left.',
          'To the right: turn the top a quarter turn to the left (U). Now the edge moves away from its place, over to the left. That is right. It has to go away first.',
          'Do the right 4 moves. The white corner at the front right comes up to the top. The edge stays on top.',
          'Turn the whole cube so the right side faces you (y). Do the left 4 moves. Now the edge and the white corner go down. The edge sits in its place.',
          'To the left: turn the top a quarter turn to the right (U\'). Now the edge moves away from its place, over to the right. That is right. It has to go away first.',
          'Do the left 4 moves. The white corner at the front left comes up to the top. The edge stays on top.',
          'Turn the whole cube so the left side faces you (y\'). Do the right 4 moves. Now the edge and the white corner go down. The edge sits in its place.',
          'Is an edge stuck in the middle layer, in the wrong place or the wrong way round? Take any top edge with yellow on it. Put it in with the moves for the right. That pushes the stuck edge up to the top. Now put it in the normal way.',
          'Do this until all 4 middle edges are done.',
        ],
        pics: [
          { at: 3, seq: true, clip: 'b3-find', f: [{ s: X3 + " U' L' U L y' U R U' R' U' U", mask: 'f2l', arrow: "U'", cap: 'turn the top' }, { s: X3 + " U' L' U L y' U R U' R' U'", mask: 'f2l', ring: ['UF', 'F'], cap: 'upside-down T' }] },
          { at: 4, f: [{ s: X3 + " U' L' U L y' U R U' R' U'", mask: 'f2l', lit: ['UF', 'F', 'R'], ring: ['UF', 'R'], cap: 'goes right' }, { side: 'L', s: X3 + " U R U' R' y U' L' U L U", mask: 'f2l', lit: ['UF', 'F', 'L'], ring: ['UF', 'L'], cap: 'goes left' }] },
          { at: 5, seq: true, clip: 'b3-right', f: [{ s: X3 + " U' L' U L y' U R U' R' U'", mask: 'f2l', turn: 'U', full: true, cap: 'U' }, { s: X3 + " U' L' U L y' U R U' R' U' U", mask: 'f2l', ring: ['UL'], cap: 'away: to the left' }] },
          { at: 8, seq: true, clip: 'b3-left', f: [{ side: 'L', s: X3 + " U R U' R' y U' L' U L U", mask: 'f2l', turn: "U'", full: true, cap: "U'" }, { side: 'L', s: X3 + " U R U' R' y U' L' U L U U'", mask: 'f2l', ring: ['UR'], cap: 'away: to the right' }] },
          { at: 11, clip: 'b3-stuck', f: [{ s: X3 + " y2 U R U' R' U' F' U F y2 U R U' R' U' F' U F", mask: 'f2l', ring: ['FR'], cap: 'stuck' }] },
        ],
        c: [
          { n: 'Edge goes right', mask: 'f2l', pre: X3, h: 'U, right 4 moves, turn the cube (y), left 4 moves.', a: [{ m: RI }] },
          { n: 'Edge goes left', mask: 'f2l', pre: X3, h: 'U\', left 4 moves, turn the cube (y\'), right 4 moves.', a: [{ m: LI }] },
          { n: 'Edge stuck in the middle', mask: 'f2l', pre: X3 + " U R U R' U' F' U' F U U U R U R' U' F' U' F U " + RI, h: 'A yellow edge goes in with the moves for the right. The stuck edge comes up to the top.', a: [{ m: RI }] },
        ] },
      { n: 'Step 4 · The yellow cross',
        t: [
          'Goal: a yellow plus sign on top. Only look at the 4 edges on top. Do not look at the corners.',
          'You see one of 3 shapes: a dot (only the centre is yellow), an L, or a line.',
          'Is the yellow cross already there? Then this step is already done. Go to the next step.',
          'Hold the cube so the shape looks like in the picture. Look down at the yellow top. For the L, one yellow edge points away from you and one points to the left. The line goes from left to right.',
          'Now do F R U R\' U\' F\'. That means: turn the front once, do the right 4 moves, turn the front back.',
          'Look at the top again. The dot turns into an L. The L turns into a line. The line turns into the cross.',
          'Hold the new shape the right way, like in the picture, and do the same moves again. Stop when you have the cross.',
          'Do you see exactly 1 or 3 yellow edges on top? That cannot happen on a normal cube. Someone took it apart and put it back together wrong. Take it apart and put it together right.',
        ],
        pics: [
          { at: 3, clip: 'b4-line', f: [{ s: DOT, top: true, mask: 'llcross', cap: 'dot' }, { s: ELL, top: true, mask: 'llcross', cap: 'L: top left' }, { s: LINE, top: true, mask: 'llcross', cap: 'line: left to right' }] },
          { at: 5, seq: true, clip: 'b4-shapes', f: [{ s: DOT, top: true, mask: 'llcross', cap: 'dot' }, { s: DOT + ' ' + A4, top: true, mask: 'llcross', cap: 'L' }, { s: ELL, top: true, mask: 'llcross', cap: 'turn the top: U2' }, { s: LINE, top: true, mask: 'llcross', cap: 'line' }, { s: '', top: true, mask: 'llcross', cap: 'cross' }] },
          { at: 7, f: [{ s: DOT, flip: 'UF', top: true, mask: 'llcross', cap: '1 edge: impossible' }, { s: ELL, flip: 'UF', top: true, mask: 'llcross', cap: '3 edges: impossible' }] },
        ],
        c: [
          { n: 'Dot', mask: 'llcross', top: true, pre: X3 + ' ' + [A4, A4, 'U', A4, A4].join(' '), h: 'After the moves you see an L at the front right. Turn the top twice so the L is at the top left. Then go on.', a: [{ m: A4 }] },
          { n: 'L at the top left', mask: 'llcross', top: true, pre: X3 + ' ' + A4 + ' ' + A4, h: 'After the moves you see a line from left to right. Do the moves once more.', a: [{ m: A4 }] },
          { n: 'Line from left to right', mask: 'llcross', top: true, pre: X3 + ' ' + [A4, A4, A4].join(' '), h: 'After the moves the yellow cross is done.', a: [{ m: A4 }] },
        ] },
      { n: 'Step 5 · Match the cross colours',
        t: [
          'Goal: each edge of the yellow cross also matches the centre of its side.',
          'Turn the top until 2 edges match the centres of their sides. If all 4 match, this step is already done.',
          'Hold the cube so the 2 matching edges are at the back and on the right.',
          'Are the 2 matching edges across from each other? Then hold the cube any way.',
          'Do R U R\' U R U2 R\' U. It starts like the 4 moves: R U R\'. Then U, then R U2 R\', and at the end U.',
          'Now turn the top until the colours match. Do only 2 match? Hold them at the back and on the right and do the moves again.',
        ],
        pics: [
          { at: 2, clip: 'b5-match', f: [{ s: X4 + " R U R' U R U2 R' U U", top: 'net', mask: 'lledges', ring: ['UB', 'UR'], cap: 'matching: back and right' }] },
          { at: 3, clip: 'b5-across', f: [{ s: X4 + " R U R' U R U2 R' R U R' U R U2 R' U U", top: 'net', mask: 'lledges', ring: ['UF', 'UB'], cap: 'matching: across' }] },
        ],
        c: [
          { n: 'Back and right match', mask: 'lledges', pre: X4 + " R U R' U R U2 R' U U " + S5, h: 'After the moves all 4 edges match.', a: [{ m: S5 }] },
          { n: 'Across from each other', mask: 'lledges', pre: X4 + " R U R' U R U2 R' R U R' U R U2 R' U U " + S5, h: 'After the moves 2 edges next to each other match. Hold them at the back and on the right and go again.', a: [{ m: S5 }] },
        ] },
      { n: 'Step 6 · Yellow corners to their places',
        t: [
          'Goal: every top corner is in its right place. It may still be turned the wrong way. That is fine for now.',
          'A corner is in its right place when its 3 colours are the same as the 3 centres around it, even if they point the wrong way.',
          'Find a corner that is in its right place. Hold it at the front right.',
          'No corner in its right place? Hold any corner at the front right.',
          'First check: are all 4 corners already in their right places? Then this step is already done. Do not do the moves. Go to the next step.',
          'Do U R U\' L\' U R\' U\' L. That means: top left, right side up. Top right, left side up. Top left, right side down. Top right, left side down.',
          'Look again. Are all 4 corners in their places? If not, hold a corner that is in its place at the front right and do the moves again.',
          'Are exactly 2 corners in their places and the other 2 not? That cannot happen on a normal cube: it was put together wrong.',
        ],
        pics: [
          { at: 4, clip: 'b6-none', f: [{ s: X6, top: 'net', cap: 'all 4 in their places: done' }] },
          { at: 1, clip: 'b6-place', f: [{ s: TW, x6: X6, lit: ['UFR', 'U', 'F', 'R'], ring: ['UFR', 'U', 'F', 'R'], cap: 'in its place, only turned' }, { side: 'L', s: N6, lit: ['UFL', 'U', 'F', 'L'], ring: ['UFL', 'U', 'F', 'L'], cap: 'not in its place' }] },
          { at: 7, f: [{ swap: ['UFL', 'UBL'], top: 'net', ring: ['UFL', 'UBL'], cap: 'only 2 in place: impossible' }] },
        ],
        c: [
          { n: 'One corner in place', mask: 'full', pre: X5 + " y' " + N6 + " y y' " + N6 + ' y ' + N6, h: 'It stays at the front right. The other 3 corners move round. Maybe you need the moves once more.', a: [{ m: N6 }] },
          { n: 'No corner in place', mask: 'full', pre: X5 + ' ' + N6, h: 'After the moves one corner is in its place. Hold it at the front right and go again.', a: [{ m: N6 }] },
        ] },
      { n: 'Step 7 · Turn the last corners',
        t: [
          'Read this whole step before you start. It is easy to make a mistake here.',
          'Goal: turn every corner until yellow is on top. Then the cube is solved.',
          'Do all 4 corners already have yellow on top? Then your cube is already solved. Well done!',
          'Turn the whole cube upside down, so yellow is at the bottom. Keep the same side facing you.',
          'Look at the 4 corners of the bottom layer. Each one has a yellow sticker. Find a corner where the yellow does not point down, but to the side. Hold that corner at the front right, in the bottom layer.',
          'Do the right 4 moves again and again, until that corner has yellow facing down. It takes 2 or 4 times.',
          'The rest of the cube now looks broken. That is normal. Do not stop.',
          'Now turn only the bottom layer, not the whole cube. Stop when the next corner whose yellow points to the side is at the front right.',
          'Do the 4 moves again until this corner has yellow facing down. Do this for every corner.',
          'At the end, turn the bottom layer until all colours match. Your cube is solved!',
          'Mistake 1: turning the whole cube to get to the next corner. Turn only the bottom layer.',
          'Mistake 2: stopping in the middle of the 4 moves because the corner looks done after 3 moves. Always finish all 4.',
          'Only 1 corner is turned wrong and everything else is solved? Or you did everything right and it still does not work? Then the cube was put together wrong.',
          'That is the whole cube. Well done! The Timer shows you how fast you are.',
        ],
        pics: [
          { at: 3, seq: true, clip: 'b7-turn', f: [{ s: X6, cap: 'yellow on top' }, { s: X6 + ' z2', cap: 'upside down' }] },
          { at: 5, f: [{ s: S7, under: true, ring: ['DFR'], cap: 'yellow right: 2 times' }, { s: X6 + ' z2', under: true, ring: ['DFR'], cap: 'yellow front: 4 times' }, { s: S7 + ' ' + times(R4, 2), under: true, ring: ['DFR'], cap: 'yellow down: done' }] },
          { at: 7, clip: 'b7-next', f: [{ s: S7 + ' ' + times(R4, 2), under: true, arrow: 'D', cap: 'only the bottom (D)' }] },
          { at: 12, f: [{ s: 'z2', twist: 'DFR', under: true, ring: ['DFR'], cap: '1 corner turned: impossible' }] },
        ],
        go: [['TIMER', 'Time your solves →']],
        c: [
          { n: 'Yellow faces right', mask: 'full', focus: 'DFR', pre: S7 + ' ' + times(R4, 2), h: '2 times the 4 moves.', a: [{ m: times(R4, 2) }] },
          { n: 'Yellow faces you', mask: 'full', focus: 'DFR', pre: X6 + ' z2 ' + times(R4, 4), h: '4 times the 4 moves.', a: [{ m: times(R4, 4) }] },
          { n: 'Next corner: turn the bottom', mask: 'full', focus: 'DFR', focusEnd: true, pre: S7 + ' ' + times(R4, 2) + ' D', h: 'Turn only the bottom layer (D). Now the next corner is at the front right.', a: [{ m: 'D' }] },
          { n: 'The last corner', mask: 'full', focus: 'DFR', pre: 'z2', h: '4 times the 4 moves, then turn the bottom (D\'). Solved!', a: [{ m: times(R4, 4) + " D'" }] },
        ] },
    ],
  };
})();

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

// Finger tricks lesson: how to hold the cube and which finger makes which turn. Texts written for TwistMentor.
// The cube has no hands: a picture shows one drawn finger on the sticker it touches (cube.js drawFingers) and the turn's arrow,
// which the cube engine draws. test/fingers-test.js checks that every finger sticker faces the viewer, that every finger moves the
// way the text says, and that every algorithm is one of the site's own sets.
// Every trick here is described by at least two published pages (read 2027-01-02); tricks with one source or none are left out
// (pinch, drag, rolling R2, S turns, how to turn M, which layer each back finger holds, the word "overworking").
//   the hold, thumbs in front, index fingers free: speedcubeshop.com/a/blog/sub-1-minute-on-3x3, twistycube.com/get-faster/,
//     cubelelo.com/blogs/cubing/finger-tricks-for-faster-solves-pro-techniques-to-learn, solvingrubikscube.com/blog/en/finger-tricks-101-increase-tps
//   regrip: speedcubing.org/pages/glossary-of-common-speedcubing-terms, speedcube.quest/guides/glossary
//   R, L with the wrist; the other hand holds: speedcubeshop (above), twistycube (above), ruwix.com/the-rubiks-cube/fingertricks/
//   U right index, U' left index, on the back corner, pulled towards you: cubelelo, speedcubeshop, ruwix, twistycube, cubeisme.com/en/learn/solve-faster
//   R U R' U' finger by finger: twistycube, ramkrishna-js.github.io/learn-cube/guides/finger-tricks/
//   U2 double flick (index, then middle): cubelelo, twistycube, speedcubeshop, cubeskills.com/blog/improving-turning-speed; the Sune with it: twistycube
//   F right index on the top right corner, F' right thumb on the bottom right corner: cubefreak.net/speed/cfop/oll.php, cubelelo, speedcubeshop
//   D left ring finger, D' right ring finger: cubelelo, speedcubeshop, twistycube (one page, zeroplay.io, says the opposite); D2 ring then little finger: speedcubeshop
//   M' ring finger from behind: cubelelo, adventuresincubing.com/2012/03/13/learning-the-h-and-z-perms/, cubefreak; M2 ring then middle:
//     cubelelo, adventuresincubing.com/2012/12/28/double-m-flicks/, cubesolver.ai/blog/h-perm (also U2 in the H perm, and loose thumbs)
//   wide turns like R with two layers: cubefluent.com/guide/fluidite-et-fingertricks/, cuberpal.com/blog/wide-and-slice-moves
//   push (U with the left index, U' with the right index): cubefluent, cubefreak, jaydenmcneillcubing.com/blog/blog-post-five-7llsk
//   practice advice (slow first, short groups, loose hold, fingers not the whole hand, left hand too): speedcubing.org/pages/pages-how-to-solve-a-3x3-cube-in-under-one-minute,
//     twistycube, cubeskills, cubelelo
//   the order of the parts follows the video linked on top (notes from its transcript, given by the site owner)
(function () {
  const TH = (side) => ({ at: side > 0 ? 'DFR' : 'DFL', d: 'F', from: [side * 2.2, -2.6, 2.3], thumb: true }); // a thumb, low on the front
  const BK = (at, y) => ({ at, d: 'B', from: [at.indexOf('R') >= 0 ? 3.2 : -3.2, y, -2.0] }); // a finger lying on the back, coming from its hand's side
  const RI = { at: 'UBR', d: 'B', from: [2.9, -0.9, -2.4] }, LI = { at: 'UBL', d: 'B', from: [-2.9, -0.9, -2.4] }; // the index fingers on the back corners of the top
  const R4 = "R U R' U'", SUNE = "R U R' U R U2 R'", HPERM = "M2 U' M2 U2 M2 U' M2";
  const WR = 'right wrist', RIF = 'right index finger', LIF = 'left index finger', RDF = 'right index finger, then right middle finger', LM2 = 'left ring finger, then left middle finger';
  const fingers = { id: 'FingerTricks', n: 'Finger tricks', nocases: true,
    intro: [
      'Finger tricks make you faster. You turn each side with one finger or with your wrist, not with the whole hand.',
      'This lesson shows one trick at a time. The cube in the pictures has no hands. A drawn finger shows which sticker your finger touches. The arrow shows which way the side turns.',
      'Some pictures show the cube from behind, because that is where your fingers are. Go slowly at first. Being fast comes later.',
    ],
    v: [{ id: 'wLuVF9Dk3AQ', t: "Rubik's Cube: Finger Tricks Tutorial (Beginner to Advanced)", by: 'J Perm' }],
    vnote: 'The video shows more tricks than this lesson. Start with the ones here.',
    g: [
      { n: 'Finger tricks · Step 1 · How to hold the cube',
        t: [
          'Hold the cube with both hands. Your thumbs are on the front, low down. Your other fingers are at the back.',
          'Your two index fingers stay free. They rest at the back of the top layer, ready to turn it.',
          'Speedcubers call this hold the home grip. Most tricks start from it and end in it.',
          'Hold the cube loosely. A tight hold makes you slow.',
          'Changing your hold in the middle of an algorithm is called a regrip. A regrip costs time. Good finger tricks need few regrips.',
        ],
        pics: [
          { at: 0, px: 150, f: [
            { yaw: 0, pitch: 0.45, fingers: [TH(-1), TH(1)], cap: 'from the front: your thumbs' },
            { yaw: Math.PI, pitch: 0.45, fingers: [BK('UBR', 1), BK('BR', 0), BK('DBR', -1), BK('UBL', 1), BK('BL', 0), BK('DBL', -1)], cap: 'from behind: your other fingers' },
          ] },
        ],
        c: [] },
      { n: 'Finger tricks · Step 2 · R and L: turn your wrist',
        t: [
          "R and R' are made by the right hand. Do not push with a finger. Turn your wrist.",
          "For R, your right wrist turns up. For R', it turns back down.",
          'Your left hand holds the rest of the cube still.',
          "L and L' work the same way with the left wrist. Then the right hand holds the cube still.",
        ],
        pics: [
          { at: 1, px: 150, f: [{ turn: 'R', full: true, fingers: [TH(1)], cap: 'R: right wrist up' }, { turn: "R'", full: true, fingers: [TH(1)], cap: "R': right wrist down" }] },
          { at: 3, px: 150, f: [{ side: 'L', turn: "L'", full: true, fingers: [TH(-1)], cap: "L': left wrist up" }, { side: 'L', turn: 'L', full: true, fingers: [TH(-1)], cap: 'L: left wrist down' }] },
        ],
        c: [] },
      { n: "Finger tricks · Step 3 · U and U': the index fingers",
        t: [
          'U is made by the right index finger. It sits on the back right corner of the top layer. Pull that corner towards you.',
          "U' is made by the left index finger. It sits on the back left corner of the top layer. Pull that corner towards you.",
          'Only the finger moves. The rest of the hand stays where it is.',
          "Now try the right 4 moves: R U R' U'. Right wrist, right index finger, right wrist, left index finger.",
          'Do them 6 times in a row. Then your cube looks like before again. Go slowly until it feels smooth.',
        ],
        pics: [
          { at: 0, px: 150, f: [{ turn: 'U', yaw: -2.15, fingers: [RI], cap: 'U, seen from behind: right index finger' }] },
          { at: 1, px: 150, f: [{ turn: "U'", yaw: 2.15, fingers: [LI], cap: "U', seen from behind: left index finger" }] },
          { at: 3, play: R4, who: [WR, RIF, WR, LIF], f: [] },
        ],
        c: [{ n: 'Right 4 moves', mask: 'full', pre: R4, h: "R U R' U'. Do it 6 times and the cube is back to the start.", a: [{ m: R4 }] }] },
      { n: 'Finger tricks · Step 4 · U2: two fingers',
        t: [
          'U2 is a half turn of the top. Do not use one finger twice. Use two fingers, one after the other.',
          'First the right index finger pulls. Right after it, the right middle finger pulls the top layer on. This is called a double flick.',
          'It also works with the two fingers of the left hand. Then the top turns the other way. That feels hard at first.',
          "Try it on the Sune: R U R' U R U2 R'. You never have to change your hold.",
        ],
        pics: [
          { at: 3, play: SUNE, s: "R U2 R' U' R U' R'", who: [WR, RIF, WR, RIF, WR, RDF, WR], f: [] },
        ],
        go: [['2-Look-OLL', '2-Look OLL']],
        c: [{ n: 'Sune', mask: 'full', h: 'The U2 is a double flick: right index finger, then right middle finger.', a: [{ m: SUNE }] }] },
      { n: "Finger tricks · Step 5 · F and F'",
        t: [
          'For F, the right index finger goes on the top right corner of the front layer. It pushes that corner down.',
          'For this you have to change your hold a little.',
          "F' is made by the right thumb. It pushes the bottom right corner of the front layer up.",
          'There are other ways to turn the front. Try these two first.',
          "Try it: F R U R' U' F'. That is F, then the right 4 moves, then F'.",
        ],
        pics: [
          { at: 0, px: 150, f: [{ turn: 'F', fingers: [{ at: 'UFR', d: 'U', from: [2.3, 2.5, -1.6] }], cap: 'F: right index finger' }] },
          { at: 2, px: 150, f: [{ turn: "F'", under: true, fingers: [{ at: 'DFR', d: 'D', from: [2.4, -2.6, -0.4], thumb: true }], cap: "F', seen from below: right thumb" }] },
        ],
        go: [['OLL', 'OLL']],
        c: [{ n: 'OLL 45', mask: 'full', h: "F, then the right 4 moves, then F'.", a: [{ m: "F R U R' U' F'" }] }] },
      { n: "Finger tricks · Step 6 · D and D'",
        t: [
          'D is made by the left ring finger. It reaches the bottom layer from behind and pulls it towards you.',
          "D' is made by the right ring finger, the same way on the other side.",
          'Your thumbs stay on the front and hold the other layers still.',
          'D2 is a double flick too: ring finger first, then the little finger.',
        ],
        pics: [
          { at: 0, px: 150, f: [{ turn: 'D', yaw: 2.15, pitch: -0.5, fingers: [{ at: 'DBL', d: 'B', from: [-2.9, 0.9, -2.4] }], cap: 'D, seen from behind and below: left ring finger' }] },
          { at: 1, px: 150, f: [{ turn: "D'", yaw: -2.15, pitch: -0.5, fingers: [{ at: 'DBR', d: 'B', from: [2.9, 0.9, -2.4] }], cap: "D', seen from behind and below: right ring finger" }] },
        ],
        go: [['PLL', 'PLL']],
        c: [{ n: 'Aa perm', mask: 'full', h: 'It has D2 two times. Each D2 is a double flick: ring finger, then little finger.', a: [{ m: "x (R' U R') D2 (R U' R') D2 R2 x'" }] }] },
      { n: 'Finger tricks · Step 7 · The middle layer',
        t: [
          "M' turns the middle layer up at the front. A ring finger does it from behind. Many people use the left one.",
          'The ring finger sits on the back of the middle layer, at the bottom. It pushes down and towards you.',
          'Do not press your thumbs on the middle layer. It must move freely.',
          'M2 is a double flick: ring finger first, then the middle finger of the same hand.',
          "Try it on the H perm: M2 U' M2 U2 M2 U' M2.",
        ],
        pics: [
          { at: 1, px: 150, f: [{ turn: "M'", yaw: 2.5, pitch: -0.6, fingers: [{ at: 'DB', d: 'B', from: [-2.6, 0.6, -2.4] }], cap: "M', seen from behind and below: left ring finger" }] },
          { at: 4, play: HPERM, s: 'M2 U M2 U2 M2 U M2', who: [LM2, LIF, LM2, RDF, LM2, LIF, LM2], f: [] },
        ],
        go: [['PLL', 'PLL']],
        c: [{ n: 'H perm', mask: 'full', h: 'M2 and U2 are double flicks.', a: [{ m: HPERM }] }] },
      { n: 'Finger tricks · Step 8 · Wide turns',
        t: [
          'A small letter like r means a wide turn: two layers turn together.',
          'r works like R: turn your right wrist. But your right hand holds two layers, not one.',
          'Then the left hand holds only the left layer still.',
        ],
        pics: [
          { at: 1, px: 150, f: [{ turn: 'R', cap: 'R: one layer' }, { turn: 'r', cap: 'r: two layers' }] },
        ],
        go: [['OLL', 'OLL']],
        c: [{ n: 'OLL 6', mask: 'full', h: 'The first and the last turn are wide turns.', a: [{ m: "r U2 R' U' R U' r'" }] }] },
      { n: 'Finger tricks · Step 9 · The push',
        t: [
          'Sometimes the right index finger is not ready for a U. Then the left index finger can do it.',
          'It sits on the back left corner of the top layer and pushes it to the right. This is called a push.',
          "A push also works for U': the right index finger pushes the back right corner to the left.",
          'With a push you can often go on without a regrip.',
        ],
        pics: [
          { at: 1, px: 150, f: [{ turn: 'U', yaw: 2.15, fingers: [LI], cap: 'U as a push, seen from behind: left index finger' }] },
          { at: 2, px: 150, f: [{ turn: "U'", yaw: -2.15, fingers: [RI], cap: "U' as a push, seen from behind: right index finger" }] },
        ],
        c: [] },
      { n: 'Finger tricks · Step 10 · How to practise',
        t: [
          'Learn one trick at a time. Do it slowly until it is smooth. Then go a little faster.',
          'Practise short groups of moves again and again, like the right 4 moves.',
          'Use your fingers and wrists, not your whole hand.',
          'Practise with the left hand too.',
          'When you learn a new algorithm, learn its finger tricks with it.',
        ],
        go: [['PLL', 'PLL'], ['OLL', 'OLL'], ['TIMER', 'Time your solves →']],
        c: [] },
    ] };
  (window.EXTRA_COURSES = window.EXTRA_COURSES || []).push(fingers);
})();

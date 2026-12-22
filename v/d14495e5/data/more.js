// Courses for other cube sizes. Same shape as the beginner course in learn.js, plus `size`.
// Every algorithm here was checked with the cube engine (see the project's test notes).
// The 3x3 part of the big-cube courses (4x4, 5x5, 6x6): the 3x3 beginner course's steps 2 to 7 (white corners to the last corners), done on
// the big cube with outer turns only, the same rules, pictures and examples (the tests compare them). A big cube whose centres are built and
// whose edges are joined turns like a 3x3, so the same 3x3 positions (built from outer turns and whole-cube turns) serve every size.
// o: { n: cube size, p: course prefix of the step names, first: number of the white-corners step, head: the lines after its goal,
//      end: the last line of the course, swaps / oll / pll: { t: lines, pics, c: examples } that only this cube needs (centre swaps in the
//      white-corners step, the two parity fixes in the yellow-cross and the corners step); leave out what the cube does not have }
window.TT_STAGE3 = function (o) {
  const NONE = { t: [], pics: [], c: [] }, S = o.swaps || NONE, O = o.oll || NONE, L = o.pll || NONE;
  const pic = (pics) => pics.map((p) => Object.assign({}, p, { n: o.n, f: (p.f || []).map((fr) => Object.assign({ n: o.n }, fr)) }));
  const name = (i, t) => o.p + ' · Step ' + (o.first + i) + ' · ' + t, h = 1 + o.head.length; // h: where "Each corner has 3 colours" stands
  const Q2 = "U R U' R' U' F' U F y' U y y2 U y2 y' U' L' U L U F U' F' y y' U' L' U L U F U' F' y y' U R U' R' U' F' U F y y F R U R' U' F' y'"; // white side done
  const Q3 = "y L' U' L U' L' U2 L y' y2 U R U' L' U R' U' L y2 y L' U' L U' L' U2 L y' y2 U y2 y' R U R' U R U2 R' y y' U R U' L' U R' U' L y y' U R U' L' U R' U' L y"; // two layers done
  const Q4 = "U y2 U y2 L' U' L U' L' U2 L U U R U' L' U R' U' L y' R U R' U R U2 R' y y2 R U R' U R U2 R' y2"; // yellow cross done
  const TW = "z2 R U R' U' R U R' U' D R U R' U' R U R' U' R U R' U' R U R' U' D' z2"; // turns two top corners in place
  const Q5 = "y U R U' L' U R' U' L y' y' U R U' L' U R' U' L y y' U R U' L' U R' U' L y " + TW + ' y2 ' + TW + ' y2'; // cross colours match
  const Q6 = TW + ' U ' + TW + " U' y " + TW + " y' U2 " + TW + ' U2'; // corners in their places, turned wrong
  const R4 = "R U R' U'", A4 = "F R U R' U' F'", S5 = "R U R' U R U2 R' U", N6 = "U R U' L' U R' U' L";
  const RI = "U R U R' U' y L' U' L U", LI = "U' L' U' L U y' R U R' U'";
  const times = (m, k) => Array(k).fill('(' + m + ')').join(' ');
  const LINE = "F U R U' R' F'", ELL = LINE + ' ' + LINE, DOT = ELL + " U2 F U R U' R' F'";
  const Q7 = Q6 + ' z2 D D';
  // o.cross (5x5, 6x6: their steps before do not build the white cross): the 3x3 beginner course's step 1 first, the same rules, pictures
  // and examples. o.cross: { big: the line that says what a centre and an edge are now, t: lines only this cube needs }
  const X1 = "z2 D D L' D2 L F D' F' L D L' B D' B' D D2", CR = 'only:c eD'; // white cross on top (held white up), the rest mixed; the centres and the white edges
  const cross = !o.cross ? [] : [{ n: name(-1, 'The white cross'),
    t: [
      'Goal: a white plus sign on top. Each white edge must also match the centre colour of the side next to it.',
      'From now on, turn only the outer layers: R, U, F, L, D and B. No wide turns and no inner turns.',
      o.cross.big,
      'Edges have 2 colours. Corners have 3 colours. The big centre of each side tells you the colour of that side. Outer turns never move it.',
      'Hold the cube with the white centre on top.',
      'Look first: is a white edge already on top, in its right place? White faces up, and its other colour matches the centre next to it. Leave it there. If all 4 are like that, this step is already done.',
      'Find an edge with white on it in the bottom layer. Look at its other colour.',
      'Turn the bottom layer until that edge is right under the centre with the same colour.',
      'Now turn that side twice. The edge comes up to the top, next to the white centre.',
      'Did it come up with white facing out to the side? Then it is flipped. Hold it at the front and do F U\' R U. Now white faces up.',
      'Is a white edge in the middle layer? Turn the cube so it is at the front right. Do R\' D\' R. Now it is in the bottom layer. Go on as above.',
      'Is a white edge on top, but in the wrong place? Turn that side twice. Now it is in the bottom layer. Go on as above.',
      'Do this for all 4 white edges. Always check both colours of each edge.',
      ...o.cross.t,
    ],
    pics: pic([
      { at: 0, f: [{ s: 'z2', mask: CR, cap: 'goal: the white cross' }] },
      { at: 3, f: [{ s: 'z2', lit: ['UF:e'], ring: ['UF:e'], cap: 'edge: 2 colours' }, { s: 'z2', lit: ['UFR'], ring: ['UFR'], cap: 'corner: 3 colours' }, { s: 'z2', lit: ['U:c', 'F:c', 'R:c'], ring: ['U:c', 'F:c', 'R:c'], cap: 'centres' }] },
      { at: 7, seq: true, f: [{ s: 'z2 F2 D', mask: CR, arrow: "D'", cap: 'turn the bottom' }, { s: 'z2 F2', mask: CR, ring: ['DF:e', 'F:c'], cap: 'under its colour' }] },
      { at: 8, seq: true, f: [{ s: 'z2 F2', mask: CR, arrow: 'F2', cap: 'F2' }, { s: 'z2', mask: CR, ring: ['UF:e'], cap: 'done' }] },
      { at: 9, seq: true, f: [{ s: "z2 U' R' U F'", mask: CR, ring: ['UF:e'], cap: 'flipped' }, { s: 'z2', mask: CR, ring: ['UF:e'], cap: "after F U' R U" }] },
      { at: 10, seq: true, f: [{ s: 'z2 F', mask: CR, arrow: "R' D' R", cap: "R' D' R" }, { s: "z2 F R' D' R", mask: CR, ring: ['DF:e'], cap: 'now in the bottom layer' }] },
      { at: 11, seq: true, f: [{ s: 'z2 F2 D R2', mask: CR, ring: ['UR:e'], cap: 'wrong place' }, { s: 'z2 F2 D', mask: CR, ring: ['DR:e'], cap: 'after R2' }] },
    ]),
    c: [
      { n: 'Edge in the bottom', mask: CR, pre: X1 + " F2 D D' F2", h: 'Turn the bottom until the edge is under its colour (here D\'). Then turn that side twice (F2).', a: [{ m: "D' F2" }] },
      { n: 'It came up flipped', mask: CR, pre: X1 + " U' R' U F' F U' R U", h: 'White faces you, not up. F U\' R U turns it the right way.', a: [{ m: "F U' R U" }] },
      { n: 'Edge in the middle layer', mask: CR, pre: X1 + " F R' D' R", h: 'R\' D\' R moves it down into the bottom layer. Then solve it like the first example.', a: [{ m: "R' D' R" }] },
      { n: 'On top, wrong place', mask: CR, pre: X1 + ' F2 D R2 R2', h: 'Turn that side twice (R2). Now the edge is in the bottom layer.', a: [{ m: 'R2' }] },
    ] }];
  return [
    ...cross,
        { n: name(0, 'The white corners'),
          t: [
            'Goal: the whole white side, and on every side the bottom row matches the centre.',
            ...o.head,
            'Each corner has 3 colours. Its place is between the 3 centres with the same colours.',
            'Is a white corner already in its place, with white at the bottom and its colours matching the sides? Leave it there. If all 4 are like that, this step is already done.',
            'Find a corner with white on it in the top layer.',
            'Turn the top until the corner is right above its place.',
            'Hold the cube so this corner is at the front right, at the top.',
            'Do the right 4 moves. Is the corner in its place now, with white at the bottom? If not, do the 4 moves again. Keep going until it is. It takes 1, 3 or 5 times.',
            'You can also hold the corner at the front left and use the left 4 moves.',
            'Is a white corner stuck in the bottom layer, in the wrong place or turned wrong? Hold it at the front right and do the right 4 moves once. Now it is on top. Go on as above.',
            'Do this for all 4 white corners.',
            ...S.t,
          ],
          pics: pic([
            { at: 0, f: [{ s: Q2, under: true, mask: 'layer1', cap: 'goal: the white layer' }] },
            { at: h + 0, f: [{ under: true, lit: ['DFR', 'D:c', 'F:c', 'R:c'], ring: ['DFR', 'D:c', 'F:c', 'R:c'], cap: 'a corner and its 3 centres' }] },
            { at: h + 3, seq: true, f: [{ s: Q2 + " U R U' R' U", mask: 'layer1', arrow: "U'", cap: 'turn the top' }, { s: Q2 + " U R U' R'", mask: 'layer1', ring: ['UFR', 'F:c', 'R:c'], cap: 'above its place' }] },
            { at: h + 5, f: [{ s: Q2 + " U R U' R'", mask: 'layer1', ring: ['UFR'], cap: 'white right: 1 time' }, { s: Q2 + ' ' + times(R4, 3), mask: 'layer1', ring: ['UFR'], cap: 'white up: 3 times' }, { s: Q2 + ' ' + R4, mask: 'layer1', ring: ['UFR'], cap: 'white front: 5 times' }] },
            { at: h + 7, seq: true, f: [{ s: Q2 + ' ' + times(R4, 2), mask: 'layer1', ring: ['DFR'], cap: 'stuck' }, { s: Q2 + ' ' + times(R4, 3), mask: 'layer1', ring: ['UFR'], cap: 'now on top' }] },
            ...S.pics.map((q) => Object.assign({}, q, { at: h + 9 + q.at })),
          ]),
          c: [
            { n: 'White faces right', mask: 'layer1', pre: Q2 + " U R U' R' " + R4, h: '1 time the 4 moves.', a: [{ m: R4 }] },
            { n: 'White faces up', mask: 'layer1', pre: Q2 + ' ' + times(R4, 6), h: '3 times the 4 moves.', a: [{ m: times(R4, 3) }] },
            { n: 'White faces you', mask: 'layer1', pre: Q2 + ' ' + times(R4, 6), h: '5 times the 4 moves.', a: [{ m: times(R4, 5) }] },
            ...S.c,
          { n: 'Stuck in the bottom', mask: 'layer1', pre: Q2 + ' ' + times(R4, 3), h: '1 time the 4 moves brings it up. Then turn the top until it is above its place and go on.', a: [{ m: R4 }] },
          ] },
        { n: name(1, 'The middle layer'),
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
          pics: pic([
            { at: 0, f: [{ s: Q3, mask: 'f2l', cap: 'goal: 2 layers' }] },
            { at: 3, seq: true, f: [{ s: Q3 + " U' L' U L y' U R U' R' U' U", mask: 'f2l', arrow: "U'", cap: 'turn the top' }, { s: Q3 + " U' L' U L y' U R U' R' U'", mask: 'f2l', ring: ['UF:e', 'F:c'], cap: 'upside-down T' }] },
            { at: 4, f: [{ s: Q3 + " U' L' U L y' U R U' R' U'", mask: 'f2l', lit: ['UF:e', 'F:c', 'R:c'], ring: ['UF:e', 'R:c'], cap: 'goes right' }, { side: 'L', s: Q3 + " U R U' R' y U' L' U L U", mask: 'f2l', lit: ['UF:e', 'F:c', 'L:c'], ring: ['UF:e', 'L:c'], cap: 'goes left' }] },
            { at: 5, seq: true, f: [{ s: Q3 + " U' L' U L y' U R U' R' U'", mask: 'f2l', turn: 'U', full: true, cap: 'U' }, { s: Q3 + " U' L' U L y' U R U' R' U' U", mask: 'f2l', ring: ['UL:e'], cap: 'away: to the left' }] },
            { at: 8, seq: true, f: [{ side: 'L', s: Q3 + " U R U' R' y U' L' U L U", mask: 'f2l', turn: "U'", full: true, cap: "U'" }, { side: 'L', s: Q3 + " U R U' R' y U' L' U L U U'", mask: 'f2l', ring: ['UR:e'], cap: 'away: to the right' }] },
            { at: 11, f: [{ s: Q3 + " U R U R' U' F' U' F U U U R U R' U' F' U' F U", mask: 'f2l', ring: ['FR:e'], cap: 'stuck' }] },
          ]),
          c: [
            { n: 'Edge goes right', mask: 'f2l', pre: Q3, h: 'U, right 4 moves, turn the cube (y), left 4 moves.', a: [{ m: RI }] },
            { n: 'Edge goes left', mask: 'f2l', pre: Q3, h: 'U\', left 4 moves, turn the cube (y\'), right 4 moves.', a: [{ m: LI }] },
            { n: 'Edge stuck in the middle', mask: 'f2l', pre: Q3 + " U R U R' U' F' U' F U U U R U R' U' F' U' F U " + RI, h: 'A yellow edge goes in with the moves for the right. The stuck edge comes up to the top.', a: [{ m: RI }] },
          ] },
        { n: name(2, 'The yellow cross'),
          t: [
            'Goal: a yellow plus sign on top. Only look at the 4 edges on top. Do not look at the corners.',
            'You see one of 3 shapes: a dot (only the centre is yellow), an L, or a line.',
            'Is the yellow cross already there? Then this step is already done. Go to the next step.',
            'Hold the cube so the shape looks like in the picture. Look down at the yellow top. For the L, one yellow edge points away from you and one points to the left. The line goes from left to right.',
            'Now do F R U R\' U\' F\'. That means: turn the front once, do the right 4 moves, turn the front back.',
            'Look at the top again. The dot turns into an L. The L turns into a line. The line turns into the cross.',
            'Hold the new shape the right way, like in the picture, and do the same moves again. Stop when you have the cross.',
            ...O.t,
          ],
          pics: pic([
            { at: 0, f: [{ s: Q4, top: true, mask: 'llcross', cap: 'goal: the yellow cross' }] },
            { at: 3, f: [{ s: DOT, top: true, mask: 'llcross', cap: 'dot' }, { s: ELL, top: true, mask: 'llcross', cap: 'L: top left' }, { s: LINE, top: true, mask: 'llcross', cap: 'line: left to right' }] },
            { at: 5, seq: true, f: [{ s: DOT, top: true, mask: 'llcross', cap: 'dot' }, { s: DOT + ' ' + A4, top: true, mask: 'llcross', cap: 'L' }, { s: ELL, top: true, mask: 'llcross', cap: 'turn the top: U2' }, { s: LINE, top: true, mask: 'llcross', cap: 'line' }, { s: '', top: true, mask: 'llcross', cap: 'cross' }] },
            ...O.pics,
          ]),
          c: [
            { n: 'Dot', mask: 'llcross', top: true, pre: Q3 + ' ' + [A4, A4, 'U', A4, A4].join(' '), h: 'After the moves you see an L at the front right. Turn the top twice so the L is at the top left. Then go on.', a: [{ m: A4 }] },
            { n: 'L at the top left', mask: 'llcross', top: true, pre: Q3 + ' ' + A4 + ' ' + A4, h: 'After the moves you see a line from left to right. Do the moves once more.', a: [{ m: A4 }] },
            { n: 'Line from left to right', mask: 'llcross', top: true, pre: Q3 + ' ' + [A4, A4, A4].join(' '), h: 'After the moves the yellow cross is done.', a: [{ m: A4 }] },
            ...O.c,
          ] },
        { n: name(3, 'Match the cross colours'),
          t: [
            'Goal: each edge of the yellow cross also matches the centre of its side.',
            'Turn the top until 2 edges match the centres of their sides. If all 4 match, this step is already done.',
            'Hold the cube so the 2 matching edges are at the back and on the right.',
            'Are the 2 matching edges across from each other? Then hold the cube any way.',
            'Do R U R\' U R U2 R\' U. It starts like the 4 moves: R U R\'. Then U, then R U2 R\', and at the end U.',
            'Now turn the top until the colours match. Do only 2 match? Hold them at the back and on the right and do the moves again.',
          ],
          pics: pic([
            { at: 0, f: [{ s: Q5, top: 'net', mask: 'lledges', cap: 'goal: the cross colours match' }] },
            { at: 2, f: [{ s: Q4 + " R U R' U R U2 R' U U", top: 'net', mask: 'lledges', ring: ['UB:e', 'UR:e'], cap: 'matching: back and right' }] },
            { at: 3, f: [{ s: Q4 + " R U R' U R U2 R' R U R' U R U2 R' U U", top: 'net', mask: 'lledges', ring: ['UF:e', 'UB:e'], cap: 'matching: across' }] },
          ]),
          c: [
            { n: 'Back and right match', mask: 'lledges', pre: Q4 + " R U R' U R U2 R' U U " + S5, h: 'After the moves all 4 edges match.', a: [{ m: S5 }] },
            { n: 'Across from each other', mask: 'lledges', pre: Q4 + " R U R' U R U2 R' R U R' U R U2 R' U U " + S5, h: 'After the moves 2 edges next to each other match. Hold them at the back and on the right and go again.', a: [{ m: S5 }] },
          ] },
        { n: name(4, 'Yellow corners to their places'),
          t: [
            'Goal: every top corner is in its right place. It may still be turned the wrong way. That is fine for now.',
            'A corner is in its right place when its 3 colours are the same as the 3 centres around it, even if they point the wrong way.',
            'Find a corner that is in its right place. Hold it at the front right.',
            'No corner in its right place? Hold any corner at the front right.',
            'First check: are all 4 corners already in their right places? Then this step is already done. Do not do the moves. Go to the next step.',
            'Do U R U\' L\' U R\' U\' L. That means: top left, right side up. Top right, left side up. Top left, right side down. Top right, left side down.',
            'Look again. Are all 4 corners in their places? If not, hold a corner that is in its place at the front right and do the moves again.',
            ...L.t,
          ],
          pics: pic([
            { at: 0, f: [{ s: Q6, top: 'net', cap: 'goal: corners in their places' }] },
            { at: 4, f: [{ s: Q6, top: 'net', cap: 'all 4 in their places: done' }] },
            { at: 1, f: [{ s: TW, lit: ['UFR', 'U:c', 'F:c', 'R:c'], ring: ['UFR', 'U:c', 'F:c', 'R:c'], cap: 'in its place, only turned' }, { side: 'L', s: N6, lit: ['UFL', 'U:c', 'F:c', 'L:c'], ring: ['UFL', 'U:c', 'F:c', 'L:c'], cap: 'not in its place' }] },
            ...L.pics,
          ]),
          c: [
            { n: 'One corner in place', mask: 'full', pre: Q5 + " y' " + N6 + " y y' " + N6 + ' y ' + N6, h: 'It stays at the front right. The other 3 corners move round. Maybe you need the moves once more.', a: [{ m: N6 }] },
            { n: 'No corner in place', mask: 'full', pre: Q5 + ' ' + N6, h: 'After the moves one corner is in its place. Hold it at the front right and go again.', a: [{ m: N6 }] },
            ...L.c,
          ] },
        { n: name(5, 'Turn the last corners'),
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
            o.end,
          ],
          pics: pic([
            { at: 0, f: [{ cap: 'goal: the whole cube' }] },
            { at: 3, seq: true, f: [{ s: Q6, cap: 'yellow on top' }, { s: Q6 + ' z2', cap: 'upside down' }] },
            { at: 5, f: [{ s: Q7, under: true, ring: ['DFR'], cap: 'yellow right: 2 times' }, { s: Q6 + ' z2', under: true, ring: ['DFR'], cap: 'yellow front: 4 times' }, { s: Q7 + ' ' + times(R4, 2), under: true, ring: ['DFR'], cap: 'yellow down: done' }] },
            { at: 7, f: [{ s: Q7 + ' ' + times(R4, 2), under: true, arrow: 'D', cap: 'only the bottom (D)' }] },
            { at: 12, f: [{ s: 'z2', twist: 'DFR', under: true, ring: ['DFR'], cap: '1 corner turned: impossible' }] },
          ]),
          go: [['TIMER', 'Time your solves →'], ['Beginner#2', 'The same steps on a 3x3 (only if you like) →']],
          c: [
            { n: 'Yellow faces right', mask: 'full', focus: 'DFR', pre: Q7 + ' ' + times(R4, 2), h: '2 times the 4 moves.', a: [{ m: times(R4, 2) }] },
            { n: 'Yellow faces you', mask: 'full', focus: 'DFR', pre: Q6 + ' z2 ' + times(R4, 4), h: '4 times the 4 moves.', a: [{ m: times(R4, 4) }] },
            { n: 'Next corner: turn the bottom', mask: 'full', focus: 'DFR', focusEnd: true, pre: Q7 + ' ' + times(R4, 2) + ' D', h: 'Turn only the bottom layer (D). Now the next corner is at the front right.', a: [{ m: 'D' }] },
            { n: 'The last corner', mask: 'full', focus: 'DFR', pre: 'z2', h: '4 times the 4 moves, then turn the bottom (D\'). Solved!', a: [{ m: times(R4, 4) + " D'" }] },
          ] }
  ];
};
// "Before you start" of the 5x5 and 6x6 courses: every letter the course uses, on that cube's own pictures, and the 4 moves.
// The same lines as the 4x4 course's letters (and the 3x3 beginner course's), plus the turns only this cube has.
// o: { n, p: course prefix, wide: lines after the line about Uw and Lw, inner: lines after the line about 2R, pics: [{ at: 'wide' | 'inner', f }], c: examples }
window.TT_LETTERS = function (o) {
  const R4 = "R U R' U'", L4 = "L' U' L U";
  const pic = (pics) => pics.map((p) => Object.assign({}, p, { n: o.n, f: (p.f || []).map((fr) => Object.assign({ n: o.n }, fr)) }));
  const t = [
    'The ' + o.p + ' has ' + o.n + ' layers from left to right, ' + o.n + ' from top to bottom and ' + o.n + ' from front to back.',
    'Do you already know all these letters and the 4 moves? Then go on to step 1.',
    'Hold the cube so that one side looks at you. That side is the front.',
    'Every side has a letter. A letter alone means: turn only the outer layer of that side, a quarter turn.',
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
    'A w after the letter means wide: turn 2 layers together, the outer layer and the layer next to it. Rw is the right side and the layer next to it.',
    'Uw is the top 2 layers. Lw is the left 2 layers. Dw, Fw and Bw work the same way. 3Rw is the right 3 layers together.',
    ...o.wide,
    'Some videos write a small letter instead: r is the same as Rw, and l is the same as Lw.',
    'A 2 in front of the letter means: only the second layer from that side. 2R is the layer next to the right side, without the right side itself. 2L is the layer next to the left side.',
    ...o.inner,
    'The dash and the 2 at the end work the same way with these letters. Rw\' is Rw the other way. 2R2 means: the second layer from the right, 2 times.',
    'x turns the whole cube the way R turns. y turns the whole cube the way U turns.',
    'Wide turns and inner turns move centre pieces. You need them in steps 1 to 4. From step 5 on you turn only the outer layers.',
    'From step 6 on you need the 4 moves many times.',
    'Right 4 moves: R U R\' U\'. Right side up, top to the left, right side down, top to the right.',
    'Left 4 moves: L\' U\' L U. Left side up, top to the right, left side down, top to the left.',
    'Do the right 4 moves 6 times in a row: your cube looks like before again. Practise until your hands know the moves.',
  ];
  const W = 15 + o.wide.length, I = W + 2 + o.inner.length, at = { wide: W, inner: I }; // the last line about wide turns, about inner turns
  return { n: o.p + ' · Before you start · Letters and the 4 moves', t,
    pics: pic([
      { at: 0, f: [{ cap: o.n + ' layers each way' }] },
      { at: 10, f: [{ turn: 'F', cap: 'F front' }, { turn: 'R', cap: 'R right' }, { turn: 'U', cap: 'U top' }, { side: 'L', turn: 'L', cap: 'L left' }, { under: true, turn: 'D', cap: 'D bottom' }, { side: 'B', turn: 'B', cap: 'B back' }] },
      { at: 13, f: [{ turn: 'R', cap: 'R' }, { turn: "R'", cap: "R'" }, { turn: 'R2', cap: 'R2' }] },
      { at: 14, f: [{ turn: 'Rw', cap: 'Rw' }, { turn: "Rw'", cap: "Rw'" }] },
      { at: 15, f: [{ turn: 'Uw', cap: 'Uw' }, { side: 'L', turn: 'Lw', cap: 'Lw' }] },
      { at: W + 2, f: [{ turn: '2R', cap: '2R' }, { turn: '2R2', cap: '2R2' }] },
      ...o.pics.map((q) => Object.assign({}, q, { at: at[q.at] })),
      { at: I + 2, f: [{ turn: 'x', cap: 'x' }, { turn: 'y', cap: 'y' }] },
      { at: I + 5, seq: true, play: R4, f: [{ turn: 'R', full: true, cap: 'R' }, { s: 'R', turn: 'U', full: true, cap: 'U' }, { s: 'R U', turn: "R'", full: true, cap: "R'" }, { s: "R U R'", turn: "U'", full: true, cap: "U'" }, { s: R4, cap: 'done' }] },
      { at: I + 6, seq: true, play: L4, side: 'L', f: [{ side: 'L', turn: "L'", full: true, cap: "L'" }, { side: 'L', s: "L'", turn: "U'", full: true, cap: "U'" }, { side: 'L', s: "L' U'", turn: 'L', full: true, cap: 'L' }, { side: 'L', s: "L' U' L", turn: 'U', full: true, cap: 'U' }, { side: 'L', s: L4, cap: 'done' }] },
    ]),
    go: [['DRILL', 'Practise the letters →']],
    c: [
      { n: 'Right 4 moves', mask: 'full', pre: R4, h: 'R U R\' U\'. Do it 6 times and the cube is back to the start.', a: [{ m: R4 }] },
      { n: 'Left 4 moves', mask: 'full', pre: L4, h: 'L\' U\' L U. The same with the left hand.', a: [{ m: L4 }] },
      { n: 'Wide turn Rw', mask: 'full', h: 'The right side and the layer next to it turn together. Their front goes up.', a: [{ m: 'Rw' }] },
      { n: 'Wide turn Uw', mask: 'full', h: 'The top 2 layers turn together. Their front goes to the left.', a: [{ m: 'Uw' }] },
      { n: 'Wide turn Lw', mask: 'full', h: 'The left side and the layer next to it turn together. Their front goes down.', a: [{ m: 'Lw' }] },
      { n: 'Inner turn 2R', mask: 'full', h: 'Only the layer next to the right side turns. Its front goes up.', a: [{ m: '2R' }] },
      ...o.c,
      { n: 'Whole cube x', mask: 'full', h: 'The whole cube turns the way R turns.', a: [{ m: 'x' }] },
    ] };
};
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
            'Two across from each other? Then turning the top cannot give you exactly 1. Hold any piece at the front right. It does not matter which one. Do the moves below, then count again.',
            'The moves below use a new letter: L, for the left side. Here are L and L\'.',
            'L: the left side turns, its front goes down. L\': it turns the other way, its front goes up.',
            'Do U R U\' L\' U R\' U\' L. That means: top left, right side up. Top right, left side up. Top left, right side down. Top right, left side down.',
            'What the moves do: the piece at the front right stays in its place. The other 3 top pieces move round to new places.',
            'An easy way to remember it: the right hand turns the top, then the right side goes up. The left hand turns the top, then the left side goes up. Then the same again, but the sides go down.',
            'After the moves, look again. Are all 4 pieces in their places? Then this step is done. If not, count again and start this step again from the top.',
          ],
          pics: two([
            { at: 2, f: [{ s: TW, ring: ['UFR', 'DFR'], cap: 'in its place, only turned' }, { side: 'L', s: N6, ring: ['UFL', 'DFL'], cap: 'not in its place' }] },
            { at: 10, f: [{ side: 'L', turn: 'L', cap: 'L front goes down' }, { side: 'L', turn: "L'", cap: "L' front goes up" }] },
            { at: 11, seq: true, play: N6, f: [{ turn: 'U', full: true, cap: 'U' }, { s: 'U', turn: 'R', full: true, cap: 'R' }, { s: 'U R', turn: "U'", full: true, cap: "U'" }, { side: 'L', s: "U R U'", turn: "L'", full: true, cap: "L'" }, { s: "U R U' L'", turn: 'U', full: true, cap: 'U' }, { s: "U R U' L' U", turn: "R'", full: true, cap: "R'" }, { s: "U R U' L' U R'", turn: "U'", full: true, cap: "U'" }, { side: 'L', s: "U R U' L' U R' U'", turn: 'L', full: true, cap: 'L' }, { s: N6, cap: 'done' }] },
            { at: 12, f: [{ s: "L' U R U' L U R' U'", ring: ['UFR'], cap: 'before: only the front right one is in its place' }, { s: '', ring: ['UFR', 'UFL', 'UBR', 'UBL'], cap: 'after: the other 3 moved round' }] },
          ]),
          c: [
            { n: 'None in its place', mask: 'full', placed: true, pre: X6 + ' ' + N6 + " U' U", h: 'Turn the top (here U). Now 1 piece is in its place: the one at the front right.', a: [{ m: 'U' }] },
            { n: 'One in its place', mask: 'full', placed: true, pre: X6 + ' y ' + N6 + " y' U2 " + N6, h: 'It stays at the front right. The other 3 move round. After the moves all 4 are in their places.', a: [{ m: N6 }] },
            { n: 'One in its place, again', mask: 'full', placed: true, pre: X6 + ' ' + N6 + ' ' + N6, h: 'After the moves still only 1 is in its place. Do the moves once more.', a: [{ m: N6 }] },
            { n: 'Two next to each other', mask: 'full', placed: true, pre: X6 + " U L U' R' U L' U' R U U", h: 'Turn the top (here U). Now only 1 is in its place. Hold it at the front right.', a: [{ m: 'U' }] },
            { n: 'Two across', mask: 'full', placed: true, pre: X6 + ' U y ' + N6 + " y' " + N6 + ' ' + N6, h: 'After the moves 2 next to each other are in their places. Turn the top until only 1 is, and go on.', a: [{ m: N6 }] },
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
  // The 4x4 course follows the written 4x4 tutorial of the video linked below (the Yau method), step by step, with the same moves.
  // Its example positions are the tutorial's own, held the way its text says (white on the left in steps 3 and 4, where the
  // tutorial draws its pictures mirrored). test/4x4-test.js proves every step, example and picture.
  (function () {
    const four = (pics, side) => pics.map((p) => Object.assign({}, p, side ? { side } : {}, { n: 4, f: (p.f || []).map((fr) => Object.assign({ n: 4 }, side ? { side } : {}, fr)) })); // side 'L': seen from the front left // pictures of a 4x4 (an animation alone has no still pictures)
    const W = 'only:cD', WY = 'only:cD cU'; // only the white centre; the white and the yellow centre
    const H3 = 'x z y'; // steps 3 and 4: white centre on the left, the open place for the 4th white edge at the top left
    const J3 = H3 + " F' Lw'", E3 = J3 + ' Rw U', P3 = 'only:cD cU eDF'; // step 3: one piece in each slice layer; the white edge done; what the pictures show
    const X3 = 'only:cD cU eDF eDR eDB', X4 = 'only:c eDF eDR eDB'; // the 3 white edges (and the 2 or all 6 centres)
    const C1 = 'only:cD cU cL eDF eDR eDB', C2 = 'only:cD cU cL cF eDF eDR eDB'; // one or two more centres
    const B1 = "Rw B2 Rw' Lw F2 Lw'", B2 = "Lw F2 Lw'", B3 = "Rw B2 Rw' Lw F' Lw' F' U"; // step 2: yellow bars
    // the same yellow bars on the left half of the front: the mirror images of B1 and B2 (left and right swapped), done with Lw' U2 Lw
    const B1L = "Lw' B2 Lw Rw' F2 Rw", B2L = "Rw' F2 Rw", LUP = "Lw' U2 Lw";
    const S0 = "F' Uw R U R' Uw' U D R' D' U", S4 = S0 + " F R U2 R'", T0 = "F' Uw R U R' Uw' U D R' D' F"; // step 5: the last white edge
    const FLIP = "R U R' F R' F' R";
    const K1 = S4 + " Uw' R U' R' Uw", K2 = T0 + " Uw' " + FLIP + ' Uw'; // step 5: where the 2 examples end, before the white edge goes into the bottom
    const OLLP = "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", PLLP = '2R2 U2 2R2 Uw2 2R2 Uw2';
    const P6 = PLLP + " U R U R' U' R' F R2 U' R' U' R U R' F' R U2 R' U' R U' R' L' U2 L U L' U L U"; // the tutorial's "step 6 impossible" example
    const SWAP_UF = "Rw' F2 Rw2 U2 Rw'", SWAP_UD = 'Rw2 U2 D2 Rw2';
    const inv = (m) => m.split(' ').reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'")).join(' ');
    const RED = 'only:c eD'; // step 5: the centres and the white edges
    // Steps 6 to 11 are the beginner course's steps 2 to 7 (data/learn.js), done on the 4x4 with outer turns only. Their positions:
    const R4 = "R U R' U'";
    return {
      id: '4x4', n: '4x4 course', size: 4,
      intro: [
        'The 4x4 has 4 layers on every side. It looks hard, but the plan is easy: first make it look like a 3x3, then solve it like a 3x3.',
        'You do not need a 3x3. This course teaches you everything, also all the letters.',
        'There are 11 steps. Steps 1 to 5 make it look like a 3x3: the white centre, the yellow centre, 3 white edges, the other 4 centres and the edges. Steps 6 to 11 solve it like a 3x3. Before step 1 you learn the letters.',
        'Each step has short rules, small pictures and examples. Tap an example and press Play. The big cube shows you the moves. Do the same on your own cube.',
      ],
      v: [
        { id: 'KWOZHbDdOeo', t: 'Learn How to Solve a 4x4 in 10 Minutes (Full Yau Method Tutorial)', by: 'J Perm' },
        { id: '1M9DE1WyzO4', t: '4x4 Yau Method | Beginner Example Solve', by: 'J Perm' },
      ],
      g: [
        { n: '4x4 · Before you start · Letters and the 4 moves',
          t: [
            'The 4x4 has 4 layers from left to right, 4 from top to bottom and 4 from front to back.',
            'Do you already know all these letters and the 4 moves? Then go on to step 1.',
            'Hold the cube so that one side looks at you. That side is the front.',
            'Every side has a letter. A letter alone means: turn only the outer layer of that side, a quarter turn.',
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
            'A w after the letter means wide: turn 2 layers together, the outer layer and the layer next to it. Rw is the right side and the layer next to it.',
            'Uw is the top 2 layers. Lw is the left 2 layers. Dw, Fw and Bw work the same way. 3Rw is the right 3 layers together.',
            'Some videos write a small letter instead: r is the same as Rw, and l is the same as Lw.',
            'A 2 in front of the letter means: only the second layer from that side. 2R is the layer next to the right side, without the right side itself. 2L is the layer next to the left side.',
            'The dash and the 2 at the end work the same way with these letters. Rw\' is Rw the other way. 2R2 means: the second layer from the right, 2 times.',
            'x turns the whole cube the way R turns. y turns the whole cube the way U turns.',
            'Wide turns and inner turns move centre pieces. You need them in steps 1 to 5. From step 6 on you turn only the outer layers.',
            'From step 6 on you need the 4 moves many times.',
            'Right 4 moves: R U R\' U\'. Right side up, top to the left, right side down, top to the right.',
            'Left 4 moves: L\' U\' L U. Left side up, top to the right, left side down, top to the left.',
            'Do the right 4 moves 6 times in a row: your cube looks like before again. Practise until your hands know the moves.',
          ],
          pics: four([
            { at: 0, f: [{ cap: '4 layers each way' }] },
            { at: 10, f: [{ turn: 'F', cap: 'F front' }, { turn: 'R', cap: 'R right' }, { turn: 'U', cap: 'U top' }, { side: 'L', turn: 'L', cap: 'L left' }, { under: true, turn: 'D', cap: 'D bottom' }, { side: 'B', turn: 'B', cap: 'B back' }] },
            { at: 13, f: [{ turn: 'R', cap: 'R' }, { turn: "R'", cap: "R'" }, { turn: 'R2', cap: 'R2' }] },
            { at: 14, f: [{ turn: 'Rw', cap: 'Rw' }, { turn: "Rw'", cap: "Rw'" }] },
            { at: 15, f: [{ turn: 'Uw', cap: 'Uw' }, { side: 'L', turn: 'Lw', cap: 'Lw' }] },
            { at: 17, f: [{ turn: '2R', cap: '2R' }, { turn: '2R2', cap: '2R2' }] },
            { at: 19, f: [{ turn: 'x', cap: 'x' }, { turn: 'y', cap: 'y' }] },
            { at: 22, seq: true, play: R4, f: [{ turn: 'R', full: true, cap: 'R' }, { s: 'R', turn: 'U', full: true, cap: 'U' }, { s: 'R U', turn: "R'", full: true, cap: "R'" }, { s: "R U R'", turn: "U'", full: true, cap: "U'" }, { s: R4, cap: 'done' }] },
            { at: 23, seq: true, play: "L' U' L U", side: 'L', f: [{ side: 'L', turn: "L'", full: true, cap: "L'" }, { side: 'L', s: "L'", turn: "U'", full: true, cap: "U'" }, { side: 'L', s: "L' U'", turn: 'L', full: true, cap: 'L' }, { side: 'L', s: "L' U' L", turn: 'U', full: true, cap: 'U' }, { side: 'L', s: "L' U' L U", cap: 'done' }] },
          ]),
          go: [['DRILL', 'Practise the letters →']],
          c: [
            { n: 'Right 4 moves', mask: 'full', pre: R4, h: 'R U R\' U\'. Do it 6 times and the cube is back to the start.', a: [{ m: R4 }] },
            { n: 'Left 4 moves', mask: 'full', pre: "L' U' L U", h: 'L\' U\' L U. The same with the left hand.', a: [{ m: "L' U' L U" }] },
            { n: 'Wide turn Rw', mask: 'full', h: 'The right side and the layer next to it turn together. Their front goes up.', a: [{ m: 'Rw' }] },
            { n: 'Wide turn Uw', mask: 'full', h: 'The top 2 layers turn together. Their front goes to the left.', a: [{ m: 'Uw' }] },
            { n: 'Wide turn Lw', mask: 'full', h: 'The left side and the layer next to it turn together. Their front goes down.', a: [{ m: 'Lw' }] },
            { n: 'Inner turn 2R', mask: 'full', h: 'Only the layer next to the right side turns. Its front goes up.', a: [{ m: '2R' }] },
            { n: 'Whole cube x', mask: 'full', h: 'The whole cube turns the way R turns.', a: [{ m: 'x' }] },
          ] },
        { n: '4x4 · Step 1 · The white centre',
          t: [
            'Goal: the 4 white centre pieces sit together. They make one white square.',
            'Look first: is there a white square of 4 already? Then this step is already done.',
            'The centre pieces are the 4 pieces in the middle of each side. On the 4x4 they can move to other sides. That is new.',
            'A turn of a side itself, like F or U, moves its centre pieces round on that side. They stay on that side.',
            'A wide turn, like Rw or Uw, moves centre pieces to another side.',
            'Find 2 white centre pieces. Put them next to each other on one side. Now you have a white bar of 2.',
            'In the example, R2 turns the right side: its white piece goes to the top row. Uw turns the top 2 layers: that piece comes to the front, right above the other white piece. Now the front has a white bar.',
            'Make a second white bar somewhere else on the cube. Keep the first bar safe: Rw and Rw\' move only the right half. A bar on the left half stays where it is.',
            'Then join the 2 bars. Now you have the white square.',
            'In the example, U\' turns the top: the top bar now lies on the right half. F2 turns the front: the front bar goes to the left half, out of the way. Rw\' brings the top bar down, right next to it.',
            'Did a bar break? No problem. Make it again. It gets easier every time.',
            'This step has no fixed moves. Play the 2 examples below and watch where the white pieces go.',
          ],
          pics: four([
            { at: 0, f: [{ s: 'x2', mask: W, cap: 'goal: a white square' }] },
            { at: 2, f: [{ ring: ['F:c'], cap: 'the 4 centre pieces' }] },
            { at: 3, seq: true, f: [{ s: 'x Rw', mask: W, turn: 'F', ring: ['F:c1', 'F:c3'], cap: 'F: they go round' }, { s: 'x Rw F', mask: W, ring: ['F:c1', 'F:c2'], cap: 'still on the front' }] },
            { at: 4, seq: true, f: [{ s: 'x Rw', mask: W, turn: "Rw'", ring: ['U:c2', 'U:c4'], cap: "Rw': from the top" }, { s: 'x', mask: W, ring: ['F:c2', 'F:c4'], cap: 'to the front' }] },
            { at: 6, seq: true, f: [{ s: "x' Rw2 Uw' R2", mask: W, turn: 'R2', ring: ['R:c3', 'F:c4'], cap: 'before' }, { s: "x' Rw2 Uw'", mask: W, turn: 'Uw', ring: ['R:c2', 'F:c4'], cap: 'R2: to the top row' }, { s: "x' Rw2", mask: W, ring: ['F:c2', 'F:c4'], cap: 'Uw: a white bar' }] },
            { at: 6, play: 'R2 Uw', s: "x' Rw2 Uw' R2", mask: W },
            { at: 7, seq: true, f: [{ s: 'x Rw', mask: W, turn: 'Rw', ring: ['F:c1', 'F:c3'], cap: 'a bar on the left half' }, { s: 'x Rw2', mask: W, ring: ['F:c1', 'F:c3'], cap: 'Rw: it stays' }] },
            { at: 9, seq: true, f: [{ s: 'x Rw F2 U', mask: W, turn: "U'", ring: ['U:c3', 'U:c4', 'F:c2', 'F:c4'], cap: '2 bars' }, { s: 'x Rw F2', mask: W, turn: 'F2', ring: ['U:c2', 'U:c4'], cap: "U': top bar on the right half" }, { s: 'x Rw', mask: W, turn: "Rw'", ring: ['F:c1', 'F:c3'], cap: 'F2: front bar out of the way' }, { s: 'x', mask: W, ring: ['F:c'], cap: 'joined' }] },
            { at: 9, play: "U' F2 Rw'", s: 'x Rw F2 U', mask: W },
          ]),
          c: [
            { n: 'Make a white bar', mask: W, pre: "x' Rw2", h: 'R2 turns the right side: the white piece goes to its top row. Uw brings it to the front, right above the other white piece. Now the front has a white bar.', a: [{ m: 'R2 Uw' }] },
            { n: 'Join 2 white bars', mask: W, pre: 'x', h: 'U\' turns the top bar to the right half. F2 moves the front bar to the left half, out of the way. Rw\' brings the top bar down next to it. The white square is on the front.', a: [{ m: "U' F2 Rw'" }] },
          ] },
        { n: '4x4 · Step 2 · The yellow centre',
          t: [
            'Goal: a yellow square on top, and the white square at the bottom.',
            'Look first: is the yellow square on top already done? Then this step is already done.',
            'Hold the cube with the white square at the bottom. Keep it there the whole time.',
            'Make a yellow bar of 2 anywhere on the cube, the same way as the white bars.',
            'Did a move break the white square? Always fix it again. In the example, Rw makes a yellow bar on top but breaks the white square. U\' moves the bar away. Rw\' fixes the white square.',
            'Is the yellow bar not on top? Hold it at the front, on the right half, standing up. Then do 3 moves: Rw (the bar goes up), U2 (the top turns, the bar moves away), Rw\' (the white square comes back).',
            'Is the bar on the left half of the front? Then do the same with the left side: Lw\' (the bar goes up), U2 (the bar moves away), Lw (the white square comes back).',
            'Make a second yellow bar. Turn the top so the first bar is on the right half of the top. Put the second bar at the front, on the right half, standing up, right under it.',
            'Then do the same 3 moves: Rw, U2, Rw\'. Now both yellow bars are on top. The yellow square is done.',
            'Is the second bar on the left half of the front? Turn the top so the first bar is on the left half of the top, right above it. Then do Lw\', U2, Lw.',
            'Do the last 2 yellow pieces sit corner to corner (diagonal)? That is not a bar. Split them: move one away, then move the other, so they come together as a bar. Then up, turn the top twice, and back down.',
            'Harder cases are shown in the 2 videos of this course.',
          ],
          pics: four([
            { at: 0, f: [{ mask: WY, cap: 'goal' }] },
            { at: 4, seq: true, f: [{ s: B3, mask: WY, cap: 'before' }, { s: B3 + ' Rw', mask: WY, ring: ['U:c1', 'U:c2'], cap: 'Rw: a bar, but white is broken' }, { s: B3 + " Rw U'", mask: WY, ring: ['U:c1', 'U:c3'], cap: "U': the bar moves away" }, { s: B3 + " Rw U' Rw'", mask: WY, ring: ['U:c1', 'U:c3'], cap: "Rw': white is fixed" }] },
            { at: 5, seq: true, f: [{ s: B1, mask: WY, ring: ['F:c2', 'F:c4'], cap: 'a yellow bar' }, { s: B1 + ' Rw', mask: WY, ring: ['U:c2', 'U:c4'], cap: 'Rw: the bar goes up' }, { s: B1 + ' Rw U2', mask: WY, ring: ['U:c1', 'U:c3'], cap: 'U2: the bar moves away' }, { s: B1 + " Rw U2 Rw'", mask: WY, ring: ['U:c1', 'U:c3'], cap: "Rw': white is back" }] },
            { at: 5, play: "Rw U2 Rw'", s: B1, mask: WY },
            { at: 6, seq: true, f: [{ s: B1L, mask: WY, ring: ['F:c1', 'F:c3'], cap: 'a bar on the left half' }, { s: B1L + " Lw'", mask: WY, ring: ['U:c1', 'U:c3'], cap: "Lw': the bar goes up" }, { s: B1L + " Lw' U2", mask: WY, ring: ['U:c2', 'U:c4'], cap: 'U2: the bar moves away' }, { s: B1L + ' ' + LUP, mask: WY, ring: ['U:c2', 'U:c4'], cap: 'Lw: white is back' }] },
            { at: 6, play: LUP, s: B1L, mask: WY },
            { at: 7, seq: true, f: [{ s: B2, mask: WY, ring: ['U:c2', 'U:c4', 'F:c2', 'F:c4'], cap: 'the second bar under the first' }, { s: B2 + " Rw U2 Rw'", mask: WY, ring: ['U:c'], cap: 'after Rw U2 Rw\'' }] },
            { at: 10, f: [{ s: "Rw U Rw' Lw' U Lw", mask: WY, ring: ['U:c1', 'U:c4'], cap: 'corner to corner: not a bar' }] },
            { at: 9, seq: true, f: [{ s: B2L, mask: WY, ring: ['U:c1', 'U:c3', 'F:c1', 'F:c3'], cap: 'on the left: the second bar under the first' }, { s: B2L + ' ' + LUP, mask: WY, ring: ['U:c'], cap: "after Lw' U2 Lw" }] },
          ]),
          c: [
            { n: 'Yellow bar to the top', mask: WY, pre: B1 + " Rw U2 Rw'", h: 'The yellow bar at the front goes up. Rw: up. U2: away. Rw\': the white square is back.', a: [{ m: "Rw U2 Rw'" }] },
            { n: 'Yellow bar on the left half', mask: WY, pre: B1L + ' ' + LUP, h: 'The yellow bar is on the left half of the front. Lw\': up. U2: away. Lw: the white square is back.', a: [{ m: LUP }] },
            { n: 'The second yellow bar', mask: WY, pre: B2 + " Rw U2 Rw'", h: 'The second bar is at the front, under the first bar. The same 3 moves finish the yellow square.', a: [{ m: "Rw U2 Rw'" }] },
            { n: 'The second bar on the left half', mask: WY, pre: B2L + ' ' + LUP, h: 'Both bars are on the left half, one on top and one at the front under it. Lw\' U2 Lw finishes the yellow square.', a: [{ m: LUP }] },
            { n: 'Fix the white square', mask: WY, pre: B3 + " Rw U' Rw'", h: 'Rw makes a yellow bar on top, but breaks the white square. U\' moves the bar away. Rw\' fixes the white square.', a: [{ m: "Rw U' Rw'" }] },
          ] },
        { n: '4x4 · Step 3 · 3 white edges',
          t: [
            'Goal: 3 of the 4 white edges are done, next to the white centre. Only 3, not 4.',
            'An edge of the 4x4 is 2 pieces side by side. Each edge piece has 2 colours. 2 pieces with the same 2 colours belong together.',
            'Look first: are 3 white edges already done, in the right order of colours? Then this step is already done.',
            'Hold the cube with the white centre on the left. Now yellow is on the right.',
            'The white edges go round the white centre in one order: blue, orange, green, red. In the picture you look straight at the white centre: blue at the bottom, orange on the right, green at the top, red on the left.',
            'Why? This is how the colours sit on a solved cube. If you mix up the order, the colours on the sides cannot match at the end.',
            'Green goes opposite blue, never next to it. Red goes opposite orange.',
            'With white on the left it looks like this: blue at the front, orange on top, green at the back, red at the bottom.',
            'Find 2 edge pieces with white and the same other colour.',
            'The 2 layers in the middle, between the left and the right side, are the slice layers.',
            'Safe: R, Rw, 2R and 2L. They never touch your white edges.',
            'Also fine: L. It only turns the white edges round the white centre.',
            'Also fine: U, while the place at the top left is still empty.',
            'Careful: F, D and B move white edges.',
            '1. Bring each piece into a slice layer. A piece on the right side: turn R until it is at the top right. Then U brings it to the front.',
            'A piece in an empty place on the left: turn L until it is at the top left. Then U\' brings it to the front.',
            'Is the other piece at the top? Move it down first (turn its slice layer twice). Then U or U\' cannot push it out of its slice layer.',
            '2. Are both pieces in the same slice layer? Bring one of them to the top (turn its slice layer). Then U2: it goes over to the other slice layer.',
            '3. Turn the slice layers (2L and 2R) until one piece is at the front top in the left slice layer, and the other at the front bottom in the right slice layer.',
            '4. Turn the left side (L) until the empty place for this colour is at the top left.',
            '5. Rw: the right side and the right slice layer turn together. The 2 pieces join at the front top. It always works, whichever way their colours point.',
            '6. Look at the white of the new edge. White at the front? Do U: the edge goes next to the white centre.',
            'White on top? Turn both slice layers up first: 2R and 2L\'. The edge goes to the back. Then do U\'.',
            'Watch all of it in the animation: U brings the piece into its slice layer, Rw joins, U puts the edge next to the white centre.',
            'Do this for 3 white edges. Keep the order of the colours.',
            'Be careful: do not break the white edges you have made, and do not break the 2 centres.',
          ],
          pics: four([
            { at: 0, f: [{ s: H3, mask: X3, cap: 'goal: 3 white edges' }] },
            { at: 1, f: [{ ring: ['UF:e'], cap: 'one edge: 2 pieces' }] },
            { at: 4, f: [{ s: 'z2', top: true, mask: 'only:cD eD', cap: 'blue, orange, green, red' }] },
            { at: 7, f: [{ s: H3, mask: 'only:cD eDF', cap: 'blue at the front' }, { s: H3, mask: 'only:cD eDL', cap: 'orange on top' }, { s: H3, side: 'B', mask: 'only:cD eDB', cap: 'green at the back' }, { s: H3, under: true, mask: 'only:cD eDR', cap: 'red at the bottom' }] },
            { at: 8, f: [{ s: J3, mask: P3, ring: [[-0.5, 1.5, 1.5], [0.5, -1.5, 1.5]], cap: 'white and blue: they belong together' }] },
            { at: 9, f: [{ ring: [[-0.5, 1.5, 1.5], [-0.5, 0.5, 1.5], [-0.5, -0.5, 1.5], [-0.5, -1.5, 1.5], [0.5, 1.5, 1.5], [0.5, 0.5, 1.5], [0.5, -0.5, 1.5], [0.5, -1.5, 1.5]], cap: 'the 2 slice layers' }] },
            { at: 10, f: [{ s: H3, mask: X3, turn: 'R', cap: 'R: safe' }, { s: H3, mask: X3, turn: '2R', cap: '2R: safe' }, { s: H3, mask: X3, turn: '2L', cap: '2L: safe' }] },
            { at: 11, f: [{ s: H3, mask: X3, turn: 'L', cap: 'L: fine' }] },
            { at: 12, f: [{ s: H3 + ' L', mask: X3, turn: 'U', cap: 'U: fine, top left empty' }] },
            { at: 13, seq: true, f: [{ s: H3, mask: X3, turn: 'F', cap: 'F: careful' }, { s: H3 + ' F', mask: X3, cap: 'a white edge moved away' }] },
            { at: 16, seq: true, f: [{ s: J3, mask: P3, turn: '2L2', ring: [[-0.5, 1.5, 1.5]], cap: 'piece at the top' }, { s: J3 + ' 2L2', mask: P3, under: true, cap: '2L2: moved down' }] },
            { at: 14, seq: true, f: [{ s: J3 + " U'", mask: P3, turn: 'U', ring: [[1.5, 1.5, 0.5]], cap: 'on the right side' }, { s: J3, mask: P3, ring: [[-0.5, 1.5, 1.5]], cap: 'U: in a slice layer' }] },
            { at: 15, seq: true, f: [{ s: J3 + ' U', mask: P3, turn: "U'", ring: [[-1.5, 1.5, -0.5]], cap: 'in the empty place' }, { s: J3, mask: P3, ring: [[-0.5, 1.5, 1.5]], cap: "U': in a slice layer" }] },
            { at: 17, seq: true, f: [{ s: J3 + ' U2', side: 'B', mask: P3, turn: 'U2', ring: [[0.5, 1.5, -1.5]], cap: 'both in the right slice layer' }, { s: J3, mask: P3, ring: [[-0.5, 1.5, 1.5], [0.5, -1.5, 1.5]], cap: 'U2: one in each' }] },
            { at: 18, seq: true, f: [{ s: J3 + ' 2R2', mask: P3, turn: '2R2', ring: [[-0.5, 1.5, 1.5], [0.5, 1.5, -1.5]], cap: 'both on top' }, { s: J3, mask: P3, ring: [[-0.5, 1.5, 1.5], [0.5, -1.5, 1.5]], cap: '2R2: front top and front bottom' }] },
            { at: 20, seq: true, f: [{ s: J3, mask: P3, turn: 'Rw', ring: [[-0.5, 1.5, 1.5], [0.5, -1.5, 1.5]], cap: 'one in each slice' }, { s: J3 + ' Rw', mask: P3, ring: ['UF:e'], cap: 'Rw: joined' }] },
            { at: 21, seq: true, f: [{ s: J3 + ' Rw', mask: P3, turn: 'U', ring: ['UF:e'], cap: 'white at the front' }, { s: E3, mask: P3, ring: ['UL:e'], cap: 'U: next to white' }] },
            { at: 22, seq: true, f: [{ s: E3 + " U 2R' 2L", mask: P3, ring: ['UF:e'], cap: 'white on top' }, { s: E3 + ' U', side: 'B', mask: P3, turn: "U'", ring: ['UB:e'], cap: "2R 2L': to the back" }, { s: E3, mask: P3, ring: ['UL:e'], cap: "U': next to white" }] },
            { at: 23, play: "U Rw U", s: J3 + " U'", mask: P3 },
          ], 'L'),
          c: [
            { n: 'Join and add a white edge', mask: P3, pre: E3, h: 'One piece is in the left slice layer, one in the right slice layer. Rw joins them. U puts the white edge next to the white centre.', a: [{ m: 'Rw U' }] },
            { n: 'From the right side into a slice layer', mask: P3, pre: E3, h: 'One piece is on the right side, at the top right. U brings it to the front, into the left slice layer. Then Rw joins, and U puts the edge next to the white centre.', a: [{ m: 'U Rw U' }] },
            { n: 'White on top', mask: P3, pre: E3, h: 'The new edge has white on top. 2R and 2L\' turn both slice layers up: the edge goes to the back. U\' puts it next to the white centre.', a: [{ m: "2R 2L' U'" }] },
          ] },
        { n: '4x4 · Step 4 · The other 4 centres',
          t: [
            'Goal: all 6 centres are done. The 3 white edges are still in their places.',
            'Look first: are all 6 centres done? Then this step is already done.',
            'Hold the cube as in step 3: white on the left, yellow on the right. The free place for the 4th white edge is on top.',
            'Keep the empty place on top the whole time.',
            'Each centre belongs next to the white edge with its colour. Look at the colour order in step 3.',
            'Make a bar of 2 of any colour. Turn it so it stands up and down.',
            'Two loose pieces? Move one away to hide it, then move the other. When you come back, they meet as a bar.',
            'Are 3 pieces of one colour already together? That is even better than a bar. Use the 2 that stand up and down as the bar, and bring the 4th piece in with a partner.',
            'Do not break the 3 white edges. R, Rw, 2R, 2L, L and Lw never break them. U is fine because the empty place is on top. F, D and B move white edges: use them only when the empty place is on that side.',
            'In the example below, Lw moves the empty place to the front. So F2 breaks no white edge. Then Lw\' brings everything back.',
            'To see the next centre, do not turn the whole cube. Turn the 3 layers on the right together (3Rw): everything except the white side. The white edges stay where they are.',
            'Did you already finish one of these centres? Then fix it every time you break it, like the white square in step 2.',
            'Make a second bar of the same colour. Is this the first of the 4 centres? Then just join the 2 bars.',
            'Are other centres already done? Then put the 2 bars on the same side first, and join them there. In the example: Lw, F2, Lw\'.',
            'Make the other centres the same way, in the order of the colours: after orange comes green, then red.',
            'The last 2 centres: put a bar of one colour on the same side as the other bar. Move one bar up, turn the top twice, and move back down, like with the yellow centre.',
          ],
          pics: four([
            { at: 0, f: [{ s: H3, mask: X4, cap: 'goal: all 6 centres' }] },
            { at: 5, seq: true, f: [{ s: H3 + " Rw Lw F' Lw' U2", mask: C1, cap: 'before' }, { s: H3 + " Rw Lw F' Lw' U2 U2 Rw", mask: C1, ring: ['U:c3', 'U:c4'], cap: 'U2 Rw: a bar' }, { s: H3 + " Rw Lw F' Lw' U2 U2 Rw U", mask: C1, ring: ['U:c1', 'U:c3'], cap: 'U: standing up' }] },
            { at: 10, seq: true, f: [{ s: H3, mask: X4, turn: '3Rw', cap: '3Rw' }, { s: H3 + ' 3Rw', mask: X4, cap: 'the next centre, white edges stay' }] },
            { at: 12, seq: true, f: [{ s: H3 + " Rw'", mask: C1, ring: ['U:c1', 'U:c3', 'F:c2', 'F:c4'], cap: '2 bars' }, { s: H3, mask: C1, ring: ['U:c'], cap: 'Rw: joined' }] },
            { at: 13, seq: true, f: [{ s: H3 + " 3Rw' Rw U2 Rw'", mask: C2, ring: ['U:c1', 'U:c3', 'F:c1', 'F:c3'], cap: '2 bars' }, { s: H3 + " 3Rw' Rw U2 Rw' Lw", mask: C2, ring: ['F:c1', 'F:c3'], cap: 'Lw' }, { s: H3 + " 3Rw' Rw U2 Rw' Lw F2", mask: C2, ring: ['F:c2', 'F:c4'], cap: 'F2' }, { s: H3 + " 3Rw' Rw U2 Rw' Lw F2 Lw'", mask: C2, ring: ['F:c'], cap: "Lw': joined" }] },
            { at: 13, play: "Lw F2 Lw'", s: H3 + " 3Rw' Rw U2 Rw'", mask: C2 },
          ], 'L'),
          c: [
            { n: 'Make a bar, stand it up', mask: C1, pre: H3 + " Rw Lw F' Lw' U2 U2 Rw U", h: 'U2 and Rw make an orange bar on top. U turns it so it stands up and down.', a: [{ m: 'U2 Rw U' }] },
            { n: 'Join 2 bars: the first centre', mask: C1, pre: H3, h: 'One orange bar is on top, one at the front. Rw joins them.', a: [{ m: 'Rw' }] },
            { n: 'Join 2 bars on the same side', mask: C2, pre: H3 + " 3Rw' Rw U2 Rw' Lw F2 Lw'", h: 'Lw brings the bar from the top to the front. F2 moves it to the other half of the front. Lw\' brings the second bar back next to it.', a: [{ m: "Lw F2 Lw'" }] },
          ] },
        { n: '4x4 · Step 5 · The edges',
          t: [
            'Goal: every edge is 2 matching pieces side by side, and the white cross at the bottom is done.',
            'Look first: are all edges already in pairs? Then this step is already done.',
            'Hold the cube with the 3 white edges at the bottom. The free place for the 4th white edge is at the front.',
            'Find the last 2 white edge pieces. Is one of them in the bottom layer? Turn the front so it is not.',
            'Put one white piece at the front left and one at the front right. Do not break the 3 white edges. In the example, R lifts a white edge up, U2 brings the white piece over, and R\' puts the white edge back.',
            'Each of the 2 pieces is in the upper slice layer or in the lower slice layer (the 2 middle layers between top and bottom).',
            'Case 1: the pieces are in different slice layers. 1. Join them (in the example: Uw\'). 2. Swap the new pair with an edge that is not paired yet: R U\' R\'. 3. Fix the centres (in the example: Uw).',
            'The edge that comes down must be one that is not paired yet.',
            'Case 2: the pieces are in the same slice layer. 1. Move piece 1 towards piece 2 (in the example: Uw\'). 2. Flip piece 1 with the flip moves R U R\' F R\' F\' R. 3. Fix the centres (in the example: Uw).',
            'For the flip moves, hold the piece you want to flip at the front right.',
            'Then put the white edge into the bottom layer. The white cross is done.',
            'In the example of case 1 the white edge ends at the top right: R\' F R puts it in. In the example of case 2 it ends at the front right: D R\' D\' puts it in.',
            'Pair all the other edges one at a time, in the same way. The example solve video shows the whole way.',
            'The last 2 edges: there is no unpaired edge left to swap in, so case 1 does not work. Flip one of the pieces with the flip moves first, so the pieces of both edges sit in the same slice layer, across from each other. Now you have case 2.',
          ],
          pics: four([
            { at: 0, f: [{ s: "x2 F D' L2 U' B2 D' L2 U2 R2 B2 L2 U2 R U R' B D' B R2 B' F U R2 U2 B' U x2 R U' R2 U' R U'", mask: 'reduced', cap: 'goal: all edges in pairs' }] },
            { at: 2, f: [{ s: S0 + ' F', mask: RED, cap: 'white edges at the bottom' }] },
            { at: 3, seq: true, f: [{ s: S0, mask: RED, arrow: 'F', ring: [[-0.5, -1.5, 1.5]], cap: 'one piece at the bottom' }, { s: S0 + ' F', mask: RED, ring: [[-1.5, 0.5, 1.5]], cap: 'F: out of the bottom' }] },
            { at: 4, seq: true, f: [{ s: S0 + ' F', mask: RED, arrow: 'R', cap: 'R: lift' }, { s: S0 + ' F R', mask: RED, arrow: 'U2', cap: 'U2: bring over' }, { s: S0 + ' F R U2', mask: RED, arrow: "R'", cap: "R': put back" }, { s: S4, mask: RED, ring: [[-1.5, 0.5, 1.5], [1.5, -0.5, 1.5]], cap: 'front left and front right' }] },
            { at: 6, seq: true, f: [{ s: S4, mask: RED, ring: [[-1.5, 0.5, 1.5], [1.5, -0.5, 1.5]], cap: 'different slices' }, { s: S4 + " Uw'", mask: RED, ring: ['FR:e'], cap: "Uw': joined" }, { s: S4 + " Uw' R U' R'", mask: RED, cap: "R U' R': swapped" }, { s: S4 + " Uw' R U' R' Uw", mask: RED, ring: ['UR:e'], cap: 'Uw: centres fixed' }] },
            { at: 6, play: "Uw' R U' R' Uw", s: S4, mask: RED },
            { at: 8, seq: true, f: [{ s: T0, mask: RED, ring: [[-1.5, 0.5, 1.5], [1.5, 0.5, 1.5]], cap: 'the same slice' }, { s: T0 + " Uw'", mask: RED, ring: [[1.5, 0.5, 1.5]], cap: "Uw': piece 1 moves over" }, { s: T0 + " Uw' " + FLIP, mask: RED, ring: [[1.5, -0.5, 1.5]], cap: 'flip moves: flipped' }, { s: T0 + " Uw' " + FLIP + ' Uw', mask: RED, ring: ['FR:e'], cap: 'Uw: joined' }] },
            { at: 8, play: "Uw' " + FLIP + ' Uw', s: T0, mask: RED },
            { at: 11, seq: true, f: [{ s: K1, mask: RED, turn: "R'", ring: ['UR:e'], cap: 'case 1: at the top right' }, { s: K1 + " R'", mask: RED, turn: 'F', ring: ['FR:e'], cap: "R'" }, { s: K1 + " R' F", mask: RED, turn: 'R', ring: ['DF:e'], cap: 'F' }, { s: K1 + " R' F R", mask: RED, ring: ['DF:e'], cap: 'R: the white cross' }] },
            { at: 11, seq: true, f: [{ s: K2, mask: RED, turn: 'D', ring: ['FR:e'], cap: 'case 2: at the front right' }, { s: K2 + ' D', mask: RED, turn: "R'", ring: ['FR:e'], cap: 'D' }, { s: K2 + " D R'", mask: RED, turn: "D'", ring: ['DR:e'], cap: "R'" }, { s: K2 + " D R' D'", mask: RED, ring: ['DF:e'], cap: "D': the white cross" }] },
          ]),
          c: [
            { n: 'Out of the bottom', mask: RED, pre: S0 + ' F', h: 'A white piece is in the bottom layer. F turns it out, to the front left.', a: [{ m: 'F' }] },
            { n: 'Lift, bring over, put back', mask: RED, pre: S4, h: 'R lifts a white edge up. U2 brings the other white piece over. R\' puts the white edge back. Now the 2 pieces are at the front left and the front right.', a: [{ m: "R U2 R'" }] },
            { n: 'Case 1: different slices', mask: RED, pre: S4 + " Uw' R U' R' Uw", h: 'Uw\' joins the pieces. R U\' R\' swaps the new pair with an edge that is not paired. Uw fixes the centres.', a: [{ m: "Uw' R U' R' Uw" }] },
            { n: 'Case 2: the same slice', mask: RED, pre: T0 + " Uw' " + FLIP + ' Uw', h: 'Uw\' moves piece 1 towards piece 2. The flip moves flip piece 1. Uw fixes the centres and joins the pieces.', a: [{ m: "Uw' " + FLIP + ' Uw' }] },
            { n: 'White edge into the bottom (case 1)', mask: RED, pre: K1 + " R' F R", h: 'The white edge is at the top right. R\' brings it to the front right, F puts it in at the bottom front, R brings the right side back.', a: [{ m: "R' F R" }] },
            { n: 'White edge into the bottom (case 2)', mask: RED, pre: K2 + " D R' D'", h: 'The white edge is at the front right. D moves the empty place to the right, R\' puts the edge in, D\' turns the bottom back.', a: [{ m: "D R' D'" }] },
          ] },
        ...window.TT_STAGE3({ n: 4, p: '4x4', first: 6,
          head: [
            'From now on, turn only the outer layers: R, U, F, L, D and B. No wide turns and no inner turns.',
            'Now your 4x4 works like a 3x3. Each big centre of 4 pieces is one centre. Each edge of 2 pieces is one edge.',
            'Keep the white cross at the bottom. Yellow is on top.',
          ],
          end: 'That is the whole 4x4. Well done! The Timer shows you how fast you are.',
          swaps: { // the 4x4 has no fixed centres: 2 of them can be in each other's places
            t: [
          'Does a corner fit nowhere? Then 2 centres are in the wrong places. Look at any corner: its colours show which centres belong next to each other.',
          'Top and front centres in the wrong places: Rw\' F2 Rw2 U2 Rw\'. Top and bottom centres in the wrong places: Rw2 U2 D2 Rw2.',
            ],
            pics: four([
            { at: 0, f: [{ s: "z Rw2 U2 D2 Rw2 z' R2 L2 L U' L' U' F U F' y' z2 y' z2 y'", mask: 'layer1', ring: ['F:c', 'R:c'], cap: 'wrong centres' }] },
            { at: 1, f: [{ s: inv(SWAP_UF), ring: ['U:c', 'F:c'], cap: 'top and front' }, { s: inv(SWAP_UD), ring: ['U:c'], cap: 'top and bottom' }] },
            ]),
            c: [
            { n: 'Top and front centres swapped', mask: 'full', pre: '', h: 'The yellow and the blue centre are in each other\'s places. After the moves the cube is solved.', a: [{ m: SWAP_UF }] },
          { n: 'Top and bottom centres swapped', mask: 'full', pre: '', h: 'The yellow and the white centre are in each other\'s places. After the moves the cube is solved.', a: [{ m: SWAP_UD }] },
            ] },
          oll: { t: [
            'Do you see exactly 1 or 3 yellow edges on top? That cannot happen on a 3x3, but it can on a 4x4. It is called parity.',
            'Turn the top so an edge without yellow on top is at the front. Then do Rw U2 x Rw U2 Rw U2 Rw\' U2 Lw U2 Rw\' U2 Rw U2 Rw\' U2 Rw\'. Now that edge has yellow on top.',
            'The moves also move 2 top corners. That is fine. Now go on with this step.',
            ],
            pics: four([
            { at: 7, f: [{ s: OLLP, top: true, mask: 'llcross', ring: ['UF:e'], cap: '3 yellow edges: parity' }] },
            { at: 8, seq: true, f: [{ s: OLLP, top: true, mask: 'llcross', ring: ['UF:e'], cap: 'no yellow on top: at the front' }, { s: OLLP + ' ' + OLLP, top: true, mask: 'llcross', ring: ['UF:e'], cap: 'after the moves' }] },
            ]),
            c: [
          { n: 'One edge flipped (OLL parity)', mask: 'llcross', top: true, pre: OLLP + ' ' + OLLP, h: 'The edge at the front has no yellow on top. After the moves it has. 2 top corners move too. That is fine: the next steps solve them.', a: [{ m: OLLP }] },
            ] },
          pll: { t: [
            'Are exactly 2 corners in their places and the other 2 not? That cannot happen on a 3x3, but it can on a 4x4. It is parity again.',
            'Do 2R2 U2 2R2 Uw2 2R2 Uw2 one time. 2R2 means: the second layer from the right, 2 times. Uw2 means: the top 2 layers, 2 times.',
            'Now the left and the right edge on top are swapped. Go back to step 9 and match the cross colours again. Then do this step again.',
            ],
            pics: four([
            { at: 7, f: [{ s: P6, top: 'net', cap: 'only 2 in place: parity' }] },
            { at: 8, seq: true, f: [{ s: P6, top: 'net', cap: 'before' }, { s: P6 + ' ' + PLLP, top: 'net', ring: ['UL:e', 'UR:e'], cap: 'after the moves: 2 edges swapped' }] },
            ]),
            c: [
          { n: 'Exactly 2 corners in place (PLL parity)', mask: 'full', pre: P6 + ' ' + PLLP, h: 'Only 2 corners are in their places. After the moves, 2 edges on top are swapped: go back to step 9, then do this step again.', a: [{ m: PLLP }] },
            ] },
        }),
      ],
    };
  })(),
  // 5x5 by reduction, in the steps of the written tutorial jperm.net/5x5 (read 2026-12-21) and its video (chapters: first centre 0:00,
  // second centre 0:35, side centres 1:42, last two centres 2:46, edge pairing 4:03, last edges 5:22, edge parity 6:19, 3x3 stage 7:04):
  // step 1 the first centre (middle bar, then a bar of 3 joined, then another), step 2 the opposite centre (each bar: up, U2, restore the
  // bottom centre; the last bar held on the same side as the done part), step 3 the last 4 centres (the first two on the left and right,
  // middle bar + 2 bars, the next centre above it), step 4 the edges (3 pieces in the middle layers, joined with slice moves, the flip
  // R U R' F R' F' R, put away into the top and back down, slice back; upside down when the top has no open edge; slice-flip-slice for
  // the last edges; the parity algorithm for one last edge). Both algorithms as written there. The tutorial has no example positions:
  // the examples are this site's own, made of the tutorial's moves, and test/bigcubes-test.js proves every one of them.
  // "No parity at the 3x3 stage on odd cubes": jperm.net/5x5; the tests confirm it on the cube engine.
  (function () {
    const five = (pics, side) => pics.map((p) => Object.assign({}, p, side ? { side } : {}, { n: 5, f: (p.f || []).map((fr) => Object.assign({ n: 5 }, side ? { side } : {}, fr)) }));
    const inv = (m) => m.split(' ').filter(Boolean).reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'")).join(' ');
    const W = 'only:cD', WY = 'only:cD cU', CE = 'centres', RE = 'reduced';
    const LIFT = "2R U2 2R'", LIFTL = "2L' U2 2L", FLIP = "R U R' F R' F' R";
    // step 1: white on top; the moves of the example, and where it starts
    const H1 = 'z2', M1 = ['2R', 'U2', 'F2', '2R', 'U', '2D', "F'", '2R', 'U2', '2U', 'F', '2R'];
    const S1 = H1 + ' ' + inv(M1.join(' '));
    const s1 = (k) => (S1 + ' ' + M1.slice(0, k).join(' ')).trim(); // after the first k moves
    // step 2: white at the bottom, yellow on top
    const M2 = [LIFT, 'U2', "F'", LIFT, 'U', '2D', "F'", LIFT, '2D', 'F', LIFTL];
    const S2 = inv(M2.join(' '));
    const s2 = (k) => (S2 + ' ' + M2.slice(0, k).join(' ')).trim();
    // step 3: white on the left, yellow on the right
    const H3 = 'z', BUP = '2R2 U2 2R2', SB = H3 + ' ' + inv(BUP);
    // the last 2 centres (on top and at the front): the trick brings one piece from the top into the front
    const H3L = 'z x x', TRC = ["2R'", 'F', '2L', "F'", '2R', 'F', "2L'"], TRW = ["2R'", 'F', 'M', "F'", '2R', 'F', "M'"];
    const SC = H3L + ' ' + inv(TRC.join(' ')), SW = H3L + ' ' + inv(TRW.join(' '));
    const tc = (k) => (SC + ' ' + TRC.slice(0, k).join(' ')).trim();
    // step 4: the edges, white at the bottom
    const P41 = "Uw' R U' R' Uw R U B R' B2 D", A41 = ["Uw'", "R U R'", 'Uw'], S41 = P41 + ' ' + inv(A41.join(' '));
    const P42 = "Dw' R U R' Dw F R' Uw R U R' Uw' R U R' F R' F' R U' B L R Dw R U' R' Dw'", A42 = [FLIP, 'Dw', "R U R'", "Dw'"], S42 = P42 + ' ' + inv(A42.join(' '));
    const A43 = ["Uw'", FLIP, 'Uw'], S43 = inv(A43.join(' '));
    const PAR = "Rw U2 x Rw U2 Rw U2 3Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", S44 = inv(PAR);
    const upto = (S, A, k) => (S + ' ' + A.slice(0, k).join(' ')).trim();
    const RCOL = ['F:c3', 'F:c6', 'F:c9'], LCOL = ['F:c1', 'F:c4', 'F:c7'], ULC = ['U:c1', 'U:c4', 'U:c7'], URC = ['U:c3', 'U:c6', 'U:c9'], UMC = ['U:c2', 'U:c5', 'U:c8'];
    return {
    id: '5x5', n: '5x5 course', size: 5,
    intro: [
      'The 5x5 has 5 layers on every side. It looks hard, but the plan is easy: first make it look like a 3x3, then solve it like a 3x3.',
      'You do not need a 3x3. This course teaches you everything, also all the letters.',
      'There are 11 steps. Steps 1 to 4 make it look like a 3x3: first the centres, then the edges. Steps 5 to 11 solve it like a 3x3. Before step 1 you learn the letters.',
      'Each centre has a middle piece that never leaves its side, so you always know which colour goes where. And good news: the 5x5 has no parity in steps 5 to 11. Only the very last edge can need one extra sequence.',
      'Each step has short rules, small pictures and examples. Tap an example and press Play. The big cube shows you the moves. Do the same on your own cube.',
    ],
    g: [
      window.TT_LETTERS({ n: 5, p: '5x5',
        wide: ['On the 5x5, 3Rw goes up to the middle: the right side, the layer next to it and the middle layer.'],
        inner: ['2U is the layer just under the top. 2D is the layer just above the bottom.', 'M is only the middle layer, between the left and the right side. It turns the way L turns.'],
        pics: [{ at: 'wide', f: [{ turn: '3Rw', cap: '3Rw' }] }, { at: 'inner', f: [{ turn: '2U', cap: '2U' }, { under: true, turn: '2D', cap: '2D' }, { turn: 'M', cap: 'M' }] }],
        c: [
          { n: 'Wide turn 3Rw', mask: 'full', h: 'The three right layers go up together.', a: [{ m: '3Rw' }] },
          { n: 'Middle turn M', mask: 'full', h: 'Only the middle layer moves, in the direction of L.', a: [{ m: 'M' }] },
        ] }),
      {
        n: '5x5 · Step 1 · The white centre',
        t: [
          'Goal: the 9 white centre pieces sit together on one side. They make a white square of 3 by 3.',
          'Look first: is one side already all white in the middle? Then this step is already done.',
          'Each centre has 9 pieces: the middle piece, 4 pieces next to it and 4 corner pieces.',
          'The middle piece never leaves its side. So the white middle piece shows you where the white centre goes.',
          'A turn of a side, like F or U, moves its centre pieces round on that side. An inner turn, like 2R, moves centre pieces to another side.',
          'Hold the cube with the white middle piece on top.',
          '1. The middle bar: 3 white pieces in a row, with the white middle piece in the middle.',
          'Turn the front (F) until a white piece is in the middle of the right column. 2R brings it up, right next to the white middle piece.',
          'U2: the top turns, the piece goes to the other side. Bring the next white piece to the same place on the front, and do 2R again. In the example: F2. Now the middle bar is done.',
          '2. Turn the top (U) so the middle bar points to you.',
          '3. Make a bar of 3 white pieces on the front, standing up in the right column. 2U and 2D turn a middle layer of the 4 sides: they bring pieces to the front and never touch the top. F turns the front: a bar that lies down stands up.',
          'In the example, 2D brings a white bar from the left side to the front. F\' stands it up in the right column.',
          '4. 2R: the bar goes up, right next to the middle bar.',
          '5. U2: the done part goes to the left. Make the last bar in the right column of the front, then 2R. In the example, 2U brings a bar from the right side and F stands it up.',
          'Watch all of it in the animation. The white centre is done.',
          'A white piece at the bottom? Turn the bottom (D) until it is in the right column. 2R brings it to the front. Do this only while the right column on top has no white pieces.',
        ],
        pics: five([
          { at: 0, f: [{ s: H1, mask: W, cap: 'goal: a white centre' }] },
          { at: 2, f: [{ ring: ['F:c5'], cap: 'the middle piece' }, { ring: ['F:c2', 'F:c4', 'F:c6', 'F:c8'], cap: '4 pieces next to it' }, { ring: ['F:c1', 'F:c3', 'F:c7', 'F:c9'], cap: '4 corner pieces' }] },
          { at: 4, seq: true, f: [{ s: S1, mask: W, turn: 'F', ring: ['F:c4', 'F:c6'], cap: 'F: they go round' }, { s: S1 + ' F', mask: W, ring: ['F:c2', 'F:c8'], cap: 'still on the front' }] },
          { at: 4, seq: true, f: [{ s: S1, mask: W, turn: '2R', ring: ['F:c6'], cap: '2R' }, { s: s1(1), mask: W, ring: ['U:c6'], cap: 'to the top' }] },
          { at: 7, seq: true, f: [{ s: S1, mask: W, ring: ['F:c6'], cap: 'in the middle of the right column' }, { s: s1(1), mask: W, ring: ['U:c5', 'U:c6'], cap: '2R: next to the middle' }] },
          { at: 8, seq: true, f: [{ s: s1(1), mask: W, turn: 'U2', ring: ['U:c6'], cap: 'U2' }, { s: s1(2), mask: W, turn: 'F2', ring: ['F:c4'], cap: 'F2' }, { s: s1(3), mask: W, turn: '2R', ring: ['F:c6'], cap: '2R' }, { s: s1(4), mask: W, ring: ['U:c4', 'U:c5', 'U:c6'], cap: 'the middle bar' }] },
          { at: 9, seq: true, f: [{ s: s1(4), mask: W, turn: 'U', ring: ['U:c4', 'U:c5', 'U:c6'], cap: 'U' }, { s: s1(5), mask: W, ring: UMC, cap: 'it points to you' }] },
          { at: 11, seq: true, f: [{ s: s1(5), mask: W, side: 'L', turn: '2D', ring: ['L:c7', 'L:c8', 'L:c9'], cap: 'a bar on the left side' }, { s: s1(6), mask: W, turn: "F'", ring: ['F:c7', 'F:c8', 'F:c9'], cap: '2D: at the front' }, { s: s1(7), mask: W, ring: RCOL, cap: "F': it stands up" }] },
          { at: 12, seq: true, f: [{ s: s1(7), mask: W, turn: '2R', ring: RCOL, cap: '2R' }, { s: s1(8), mask: W, ring: URC, cap: 'next to the middle bar' }] },
          { at: 13, seq: true, f: [{ s: s1(8), mask: W, turn: 'U2', cap: 'U2' }, { s: s1(9), mask: W, turn: '2U', ring: ['R:c1', 'R:c2', 'R:c3'], cap: 'done part on the left' }, { s: s1(10), mask: W, turn: 'F', ring: ['F:c1', 'F:c2', 'F:c3'], cap: '2U: at the front' }, { s: s1(11), mask: W, turn: '2R', ring: RCOL, cap: 'F: it stands up' }, { s: s1(12), mask: W, ring: ['U:c'], cap: '2R: done' }] },
          { at: 14, play: M1.join(' '), s: S1, mask: W },
        ]),
        c: [
          { n: 'The middle bar', mask: W, pre: s1(4), h: '2R brings the white piece up next to the white middle piece. U2 turns it to the other side. F2 brings the next white piece to the middle of the right column, and 2R brings it up too.', a: [{ m: '2R U2 F2 2R' }] },
          { n: 'A bar from the left side', mask: W, pre: s1(8), h: 'U turns the middle bar so it points to you. 2D brings the white bar from the left side to the front. F\' stands it up in the right column. 2R puts it next to the middle bar.', a: [{ m: "U 2D F' 2R" }] },
          { n: 'The last bar', mask: W, pre: s1(12), h: 'U2 turns the done part to the left. 2U brings the white bar from the right side to the front. F stands it up. 2R finishes the white centre.', a: [{ m: 'U2 2U F 2R' }] },
        ],
      },
      {
        n: '5x5 · Step 2 · The yellow centre',
        t: [
          'Goal: a yellow centre on top, and the white centre still whole at the bottom.',
          'Look first: is the top already all yellow in the middle? Then this step is already done.',
          'Hold the cube with white at the bottom. Keep it there the whole time.',
          'You make yellow the same way as white: the middle bar first, then 2 bars of 3.',
          'But 2R alone would break the white centre. So every time do 3 moves: 2R (up), U2 (the top turns), 2R\' (white comes back). These 3 moves are the lift.',
          'The lift swaps the right column of the front with the left column of the top. The rest of the top stays, and white stays whole.',
          '1. The middle bar. A yellow piece in the middle of the right column of the front: do the lift. It goes up, next to the yellow middle piece.',
          'Then U2. Bring the next yellow piece to the same place with F, and lift again. In the example: F\'.',
          '2. Turn the top (U) so the middle bar points to you.',
          '3. Make a bar of 3 yellow pieces in the right column of the front, the same way as in step 1. In the example: 2D and F\'. Then lift: the bar goes up to the left column of the top.',
          '4. The last bar: hold it standing up on the same side as the done part of the top: on the left. In the example: 2D and F.',
          'On the left, the lift is done with the left side: 2L\' (up), U2, 2L (white comes back).',
          'Watch all of it in the animation. The yellow centre is done.',
        ],
        pics: five([
          { at: 0, f: [{ mask: WY, cap: 'goal' }] },
          { at: 4, seq: true, f: [{ s: S2, mask: WY, turn: '2R', ring: ['F:c6'], cap: 'before' }, { s: S2 + ' 2R', mask: WY, turn: 'U2', ring: ['U:c6'], cap: '2R: up, white breaks' }, { s: S2 + ' 2R U2', mask: WY, turn: "2R'", cap: 'U2: the top turns' }, { s: s2(1), mask: WY, ring: ['U:c4', 'U:c5'], cap: "2R': white is back" }] },
          { at: 4, play: LIFT, s: S2, mask: WY },
          { at: 5, f: [{ s: S2, mask: CE, ring: RCOL.concat(ULC), cap: 'these 2 columns swap' }] },
          { at: 7, seq: true, f: [{ s: s2(1), mask: WY, turn: 'U2', ring: ['U:c4'], cap: 'U2' }, { s: s2(2), mask: WY, turn: "F'", ring: ['F:c8'], cap: "F'" }, { s: s2(3), mask: WY, ring: ['F:c6'], cap: 'lift again' }, { s: s2(4), mask: WY, ring: ['U:c4', 'U:c5', 'U:c6'], cap: 'the middle bar' }] },
          { at: 8, seq: true, f: [{ s: s2(4), mask: WY, turn: 'U', ring: ['U:c4', 'U:c5', 'U:c6'], cap: 'U' }, { s: s2(5), mask: WY, ring: UMC, cap: 'it points to you' }] },
          { at: 9, seq: true, f: [{ s: s2(5), mask: WY, side: 'L', turn: '2D', ring: ['L:c7', 'L:c8', 'L:c9'], cap: 'a bar on the left side' }, { s: s2(6), mask: WY, turn: "F'", ring: ['F:c7', 'F:c8', 'F:c9'], cap: '2D: at the front' }, { s: s2(7), mask: WY, ring: RCOL, cap: "F': it stands up" }, { s: s2(8), mask: WY, ring: ULC, cap: 'lift: on top' }] },
          { at: 10, seq: true, f: [{ s: s2(8), mask: WY, side: 'L', turn: '2D', ring: ['L:c7', 'L:c8', 'L:c9'], cap: 'the last bar' }, { s: s2(9), mask: WY, turn: 'F', ring: ['F:c7', 'F:c8', 'F:c9'], cap: '2D: at the front' }, { s: s2(10), mask: WY, ring: LCOL.concat(ULC), cap: 'F: on the left, under the done part' }] },
          { at: 11, seq: true, f: [{ s: s2(10), mask: WY, turn: "2L'", ring: LCOL, cap: "2L': up" }, { s: s2(10) + " 2L'", mask: WY, turn: 'U2', cap: 'U2' }, { s: s2(10) + " 2L' U2", mask: WY, turn: '2L', cap: '2L: white comes back' }, { s: s2(11), mask: WY, ring: ['U:c'], cap: 'done' }] },
          { at: 11, play: LIFTL, s: s2(10), mask: WY },
          { at: 12, play: M2.join(' '), s: S2, mask: WY },
        ]),
        c: [
          { n: 'The lift', mask: WY, pre: s2(1), h: 'A yellow piece is in the middle of the right column of the front. 2R takes it up, U2 turns it away, 2R\' brings the white centre back.', a: [{ m: LIFT }] },
          { n: 'The second piece of the middle bar', mask: WY, pre: s2(4), h: 'U2 turns the first piece to the other side. F\' brings the next yellow piece to the middle of the right column. The lift brings it up.', a: [{ m: "U2 F' " + LIFT }] },
          { n: 'A bar of 3 to the top', mask: WY, pre: s2(8), h: 'U turns the middle bar so it points to you. 2D brings a yellow bar from the left side to the front, F\' stands it up. The lift puts it on top.', a: [{ m: "U 2D F' " + LIFT }] },
          { n: 'The last bar on the left', mask: WY, pre: s2(11), h: 'The done part of the top is on the left. 2D and F put the last bar on the left of the front, right under it. 2L\' U2 2L finishes the yellow centre.', a: [{ m: '2D F ' + LIFTL }] },
        ],
      },
      {
        n: '5x5 · Step 3 · The last four centres',
        t: [
          'Goal: all 6 centres are done.',
          'Look first: is every centre already done? Then this step is already done.',
          'Hold the cube with white on the left and yellow on the right. Keep them there the whole time.',
          'Safe: turns of the sides (U, F, D, B, R, L) and the lift. They never break white or yellow.',
          'Careful: 2U and 2D move pieces of white and yellow. Do not use them in this step.',
          'Make the centre on top the same way as yellow: the middle bar first, then 2 bars, each with the lift.',
          'A bar at the bottom? Turn the bottom (D) so the bar lies in its right column. Then 2R2 U2 2R2: the bar goes up to the left column of the top. The front and the back stay. Do this only while the bottom is not done.',
          'A bar on the back? Turn the whole cube with y2: it comes to the front. White and yellow swap sides, that is fine. Do this only while the back is not done.',
          'When the top is done, turn the whole cube with x. The done centre goes to the back. Make the new top centre the same way.',
          'Then x again. Now the 2 done centres are at the back and at the bottom. The last 2 centres are on top and at the front.',
          'The last 2 centres: now use the trick. It brings one piece from the top into the front and breaks nothing else.',
          'Find a wrong corner piece on the front. Turn the front (F) so it is at the bottom right. Turn the top (U) so a piece of the front colour is at the same place on top: the corner nearest to you on the right.',
          'Then do the trick: 2R\' F 2L F\' 2R F 2L\'. In words: the right column down, turn the front, the left column down, turn the front back, the right column up, turn the front, the left column up.',
          'Is the wrong piece next to the middle? Put it in the middle of the right column of the front, and a piece of the front colour in the middle of the right column of the top. The trick then uses the middle column: 2R\' F M F\' 2R F M\'.',
          'The front centre is now turned a quarter. That is fine. Do the trick again until the front is done. Then the top is done too.',
        ],
        go: [['5x5-L2C', 'All 18 last-two-centres cases →']],
        pics: five([
          { at: 0, f: [{ s: H3, mask: CE, cap: 'goal: all 6 centres' }] },
          { at: 2, f: [{ s: H3, mask: WY, side: 'L', cap: 'white on the left' }, { s: H3, mask: WY, cap: 'yellow on the right' }] },
          { at: 4, seq: true, f: [{ s: H3, mask: CE, turn: '2U', cap: '2U: careful' }, { s: H3 + ' 2U', mask: CE, cap: 'white and yellow break' }] },
          { at: 6, seq: true, f: [{ s: SB, mask: CE, under: true, ring: ['D:c3', 'D:c6', 'D:c9'], cap: 'a bar at the bottom' }, { s: H3 + ' ' + inv(BUP) + ' 2R2', mask: CE, turn: 'U2', cap: '2R2' }, { s: H3 + ' ' + inv(BUP) + ' 2R2 U2', mask: CE, turn: '2R2', cap: 'U2' }, { s: H3, mask: CE, ring: ULC, cap: '2R2: on top' }] },
          { at: 6, play: BUP, s: SB, mask: CE },
          { at: 8, seq: true, f: [{ s: H3, mask: CE, turn: 'x', cap: 'x' }, { s: H3 + ' x', mask: CE, side: 'B', cap: 'the done centre at the back' }] },
          { at: 11, seq: true, f: [{ s: SC, mask: CE, ring: ['U:c9', 'F:c9'], cap: 'the piece and its place' }].concat(TRC.map((m, k) => ({ s: tc(k), mask: CE, turn: m, cap: m }))).concat([{ s: tc(7), mask: CE, ring: ['F:c'], cap: 'the front is done' }]) },
          { at: 12, play: TRC.join(' '), s: SC, mask: CE },
          { at: 13, play: TRW.join(' '), s: SW, mask: CE },
        ]),
        c: [
          { n: 'A bar from the bottom', mask: CE, pre: H3, h: 'The top needs one more bar, in its left column. The bar is at the bottom, in its right column. 2R2 U2 2R2 brings it up. The front and the back stay.', a: [{ m: BUP }] },
          { n: 'The trick: a corner piece', mask: CE, pre: H3L, h: 'The front misses one corner piece, at the bottom right. The piece is on top, in the corner nearest to you on the right. The trick brings it down.', a: [{ m: TRC.join(' ') }] },
          { n: 'The trick: a piece next to the middle', mask: CE, pre: H3L, h: 'The front misses the piece in the middle of its right column. The piece is on top, in the middle of the right column. The trick with the middle column brings it down.', a: [{ m: TRW.join(' ') }] },
        ],
      },
      {
        n: '5x5 · Step 4 · The edges',
        t: [
          'Goal: every edge is 3 pieces in a row: a middle piece and the 2 pieces next to it, all with the same 2 colours.',
          'Look first: an edge whose 3 pieces already sit together in a row is done. Are all 12 done? Then this step is already done.',
          'Each edge has 3 pieces: a middle piece and a piece on each side of it.',
          'Work in the middle layers: the 4 edges between the top and the bottom.',
          'Find a middle piece and a piece with the same 2 colours. Hold the middle piece at the front right. Put the piece it needs at the front left, in the row where a piece is missing.',
          '1. Join: Uw\' for the top row, Dw for the bottom row. The piece goes over to the front right.',
          'Does the piece fit only in the row that is already full? Then first flip the edge at the front right: R U R\' F R\' F\' R. Now that row is open.',
          '2. Put the edge away: R U R\'. The joined edge goes up into the top. An open edge comes down from the back of the top. Is the edge at the back of the top done? Then turn the top (U) first.',
          '3. Undo the join move (Uw or Dw\'). The centres are whole again.',
          'Do the same for the next edges. Are all edges on top done? Turn the cube upside down. Now the open edges of the bottom are on top.',
          'The last edges: no open edge is left on top or at the bottom. Then do slice, flip, slice: join (Uw\'), the flip moves R U R\' F R\' F\' R instead of R U R\', then undo the join (Uw).',
          'At the very end, is one edge left with its 2 side pieces swapped? Hold it at the top front. Then do Rw U2 x Rw U2 Rw U2 3Rw\' U2 Lw U2 Rw\' U2 Rw U2 Rw\' U2 Rw\'. It is long: keep this page open while you learn it.',
          'It also swaps the left and the right edge on top. That is fine: steps 5 to 11 sort them.',
        ],
        go: [['5x5-L2E', 'All 12 last-two-edges cases →']],
        pics: five([
          { at: 0, f: [{ mask: RE, cap: 'goal: all edges joined' }] },
          { at: 2, f: [{ ring: ['UF:e'], cap: 'one edge: 3 pieces' }] },
          { at: 3, f: [{ ring: ['FR:e', 'FL:e'], cap: 'the middle layers' }] },
          { at: 5, seq: true, f: [{ s: S41, mask: RE, ring: ['FR:e2', 'FR:e3', 'FL:e1'], cap: 'one missing at the top' }, { s: upto(S41, A41, 1), mask: RE, ring: ['FR:e'], cap: "Uw': joined" }] },
          { at: 6, seq: true, f: [{ s: S42, mask: RE, ring: ['FR:e2', 'FR:e3', 'FL:e3'], cap: 'it fits only at the bottom' }, { s: upto(S42, A42, 1), mask: RE, ring: ['FR:e1', 'FR:e2', 'FL:e3'], cap: 'flipped: the bottom is open' }, { s: upto(S42, A42, 2), mask: RE, ring: ['FR:e'], cap: 'Dw: joined' }] },
          { at: 6, play: A42.join(' '), s: S42, mask: RE },
          { at: 7, seq: true, f: [{ s: upto(S41, A41, 1), mask: RE, ring: ['FR:e', 'UB:e'], cap: 'open edge at the back' }, { s: upto(S41, A41, 2), mask: RE, ring: ['UF:e', 'FR:e'], cap: "R U R': up and down" }, { s: upto(S41, A41, 3), mask: RE, ring: ['UL:e'], cap: 'Uw: centres whole' }] },
          { at: 8, play: A41.join(' '), s: S41, mask: RE },
          { at: 10, seq: true, f: [{ s: S43, mask: RE, ring: ['FR:e', 'FL:e'], cap: 'the last 2 edges' }, { s: upto(S43, A43, 1), mask: RE, ring: ['FR:e'], cap: "Uw'" }, { s: upto(S43, A43, 2), mask: RE, ring: ['FR:e'], cap: 'flip' }, { s: upto(S43, A43, 3), mask: RE, ring: ['FR:e', 'FL:e'], cap: 'Uw: both done' }] },
          { at: 10, play: A43.join(' '), s: S43, mask: RE },
          { at: 11, seq: true, f: [{ s: S44, mask: RE, ring: ['UF:e'], cap: 'side pieces swapped' }, { s: '', mask: RE, ring: ['UF:e'], cap: 'after the moves' }] },
          { at: 11, play: PAR, s: S44, mask: RE },
        ]),
        c: [
          { n: 'Join, put away, undo', mask: RE, pre: P41, h: 'At the front right, the middle piece and the bottom piece match. The top piece they need is at the front left, in the top row. Uw\' joins it, R U R\' puts the edge away and brings an open edge down, Uw makes the centres whole.', a: [{ m: A41.join(' ') }] },
          { n: 'In the full row: flip first', mask: RE, pre: P42, h: 'The piece at the front left fits only at the bottom, but that row is full. The flip moves turn the front right edge over: now the bottom is open. Dw joins, R U R\' puts it away, Dw\' makes the centres whole.', a: [{ m: A42.join(' ') }] },
          { n: 'The last 2 edges: slice, flip, slice', mask: RE, h: 'Only the front right and the front left edge are open. Uw\' brings a piece over, the flip moves turn the front right edge over, Uw brings the wrong piece back. Both edges are done.', a: [{ m: A43.join(' ') }] },
          { n: 'The edge fix', mask: RE, h: 'The two side pieces of the top front edge are swapped. The sequence swaps them back. It also swaps the left and right top edges, which steps 5 to 11 sort.', a: [{ m: PAR }] },
        ],
      },
      ...window.TT_STAGE3({ n: 5, p: '5x5', first: 6,
        cross: {
          big: 'Now your 5x5 works like a 3x3. Each big centre of 9 pieces is one centre. Each edge of 3 pieces is one edge.',
          t: ['Good news: the 5x5 has no parity in steps 5 to 11. Every step works exactly as on a 3x3. Does a step never work out? Then look at your edges again: one of them has the wrong pieces.'],
        },
        head: ['Turn the cube over: the white cross goes to the bottom, yellow is on top.'],
        end: 'That is the whole 5x5. Well done! The Timer shows you how fast you are.' }),
    ],
    };
  })(),
  // 6x6 by reduction, in the stages of J Perm's beginner video "How to Solve the 6x6x6 Rubik's Cube" (youtube.com/watch?v=SkZ9UadAOvQ;
  // chapters, read 2026-12-21: white centre 0:00, yellow centre 0:47, remaining centres 2:14, basic edge pairing 4:46, advanced edge pairing 6:35,
  // edge parity 8:02, 3x3 stage and parity 8:57). Steps 1-4 follow the video's way, from the owner's transcript (facts only, our own words).
  // Algorithms, each as published in the video's description (read 2026-12-21): edge flip R U R' F R' F' R, last edge parity
  // Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 4Rw' U2 Rw U2 Rw' U2 Rw', OLL parity, PLL parity and the two centre swaps.
  // PLL parity, second way 3Uw2 3Rw2 U2 3Rw2 R2 U2 3Rw2 3Uw2: cubelelo.com guide "How to solve a 6x6 and 7x7".
  // The trick of step 3 (one piece from the top into the front) is the video's pattern (3:45); its exact moves for each kind of piece were
  // worked out on the cube engine. 2R and 3R are single inner layers (the second and third from the right). Every one is replayed in the tests.
  (function () {
    const six = (pics) => pics.map((p) => Object.assign({}, p, { n: 6, f: (p.f || []).map((fr) => Object.assign({ n: 6 }, fr)) }));
    const inv = (m) => m.split(' ').filter(Boolean).reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'")).join(' ');
    const W = 'only:cD', WY = 'only:cD cU', CE = 'centres', RE = 'reduced', FLIP = "R U R' F R' F' R";
    const L2 = "2R U2 2R'", L3 = "3R U2 3R'";
    const RC2 = ['F:c4', 'F:c8', 'F:c12', 'F:c16'], RC3 = ['F:c3', 'F:c7', 'F:c11', 'F:c15'];
    const U2L = ['U:c1', 'U:c5', 'U:c9', 'U:c13'], U3L = ['U:c2', 'U:c6', 'U:c10', 'U:c14'], U3R = ['U:c3', 'U:c7', 'U:c11', 'U:c15'], U2R = ['U:c4', 'U:c8', 'U:c12', 'U:c16'];
    const row = (f, r) => [1, 2, 3, 4].map((i) => f + ':c' + (4 * (r - 1) + i));
    // step 1: white on top; the moves of the example, and where it starts
    const H1 = 'z2', M1 = ['2U', "L'", '3D', '2R', 'U2', '2D', "F'", '2R', '3U', 'F', '3R', 'U2', '3D2', "F'", '3R'];
    const S1 = H1 + ' ' + inv(M1.join(' ')), s1 = (k) => (S1 + ' ' + M1.slice(0, k).join(' ')).trim();
    // step 2: white at the bottom, yellow on top
    const M2 = ['3U', 'F', L3, '3D', "F'", 'U2', L3, '2D', '3U', L2, '2D2', "F'", 'U2', L2];
    const S2 = inv(M2.join(' ')), s2 = (k) => (S2 + ' ' + M2.slice(0, k).join(' ')).trim();
    // step 3: white on the left, yellow on the right; the last 2 centres on top and at the front
    const H3 = 'z', H3L = 'z x x';
    const T16 = "2R' F 2L F' 2R F 2L'", T8 = "2R' F 3R' F' 2R F 3R", T12 = "2R' F 3L F' 2R F 3L'", T11 = "3R' F 3L F' 3R F 3L'";
    const TC = T16.split(' '), SC = H3L + ' ' + inv(T16), tc = (k) => (SC + ' ' + TC.slice(0, k).join(' ')).trim();
    const SWO = '3Rw2 B2 F2 3Rw2', SWN = "3Rw' F2 3Rw 3Lw F2 3Lw'";
    // step 4: the edges, white at the bottom (examples found on the cube engine: see the test)
    const P4 = "R2 L F' L2 F' D2 U2 F U2 2U' R U' R' 2U R' B2 D' 2D R U' R' 2D' B2 U' B R", Q4 = "R2 L F' L2 F' D2 U2 F U2 R' B2 D' B2 U' B R";
    const A41 = ["3U'", "R U R'", '3U'], S41 = P4 + ' ' + inv(A41.join(' '));
    const A42 = [FLIP, '2D', "R U R'", "2D'"], S42 = P4 + ' ' + inv(A42.join(' '));
    const A43 = ["3U'", FLIP, '3U'], S43 = Q4 + ' ' + inv(A43.join(' '));
    const PAR = "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 4Rw' U2 Rw U2 Rw' U2 Rw'", S44 = inv(PAR);
    const upto = (S, A, k) => (S + ' ' + A.slice(0, k).join(' ')).trim();
    return {
    id: '6x6', n: '6x6 course', size: 6,
    intro: [
      'The 6x6 has 6 layers on every side. It looks hard, but the plan is easy: first make it look like a 3x3, then solve it like a 3x3.',
      'You do not need a 3x3. This course teaches you everything, also all the letters.',
      'There are 11 steps. Steps 1 to 4 make it look like a 3x3: first the centres, then the edges. Steps 5 to 11 solve it like a 3x3. Before step 1 you learn the letters.',
      'Like the 4x4, the 6x6 has no fixed centre pieces, so you must build each centre in the right place. It can also show parity: the last edge and steps 8 and 10 each have their fixes, all in this course.',
      'Each step has short rules, small pictures and examples. Tap an example and press Play. The big cube shows you the moves. Do the same on your own cube.',
    ],
    g: [
      window.TT_LETTERS({ n: 6, p: '6x6',
        wide: ['On the 6x6, 3Rw is the right 3 layers: half the cube. 3Lw, 3Uw, 3Dw, 3Fw and 3Bw work the same way. 4Rw is the right 4 layers.'],
        inner: ['A 2 in front of the letter means: only the second layer from that side. 2U is the layer just under the top. 2D is the layer just above the bottom.', 'A 3 in front of the letter means: only the third layer from that side. 3R is the layer just right of the middle. 3L is the layer just left of the middle. 3U and 3D are the 2 layers in the middle, from top to bottom.'],
        pics: [{ at: 'wide', f: [{ turn: '3Rw', cap: '3Rw' }, { turn: '3Uw', cap: '3Uw' }] }, { at: 'inner', f: [{ turn: '2U', cap: '2U' }, { under: true, turn: '2D', cap: '2D' }, { turn: '3R', cap: '3R' }, { side: 'L', turn: '3L', cap: '3L' }, { turn: '3U', cap: '3U' }] }],
        c: [
          { n: 'Wide turn 3Rw', mask: 'full', h: 'The three right layers, half the cube, go up together.', a: [{ m: '3Rw' }] },
          { n: 'Inner turn 3R', mask: 'full', h: 'Only the third layer from the right moves.', a: [{ m: '3R' }] },
        ] }),
      {
        n: '6x6 · Step 1 · The white centre',
        t: [
          'Goal: the 16 white centre pieces sit together on one side. They make a white square of 4 by 4.',
          'Look first: is one side already all white in the middle? Then this step is already done.',
          'Each centre has 16 pieces, in 4 rows of 4. The 6x6 has no fixed middle piece: you choose the side for white. Hold that side on top.',
          'A turn of a side, like F or R, moves its centre pieces round on that side. An inner turn, like 2R or 3U, moves a row of centre pieces to another side.',
          'You build white from bars. A bar is 4 white pieces in a row.',
          '1. Make a bar standing in the right column of the front. 2U, 3U, 3D and 2D each turn one row of the 4 sides. They bring pieces to the front and never touch the top.',
          'Each of these turns moves only its own row. So the pieces of your bar in the other rows stay where they are.',
          'Is a piece in the wrong place on its side? Turn that side first (R, B or L), so the piece comes into the row and place you need.',
          'In the example: 2U brings a piece from the right side. L\' turns the left side so its piece comes into row 3. 3D brings it to the front. The bar stands.',
          '2. 2R: the bar goes up into the right column of the top. Then U2: the bar goes to the left side of the top. Keep it there, at the side.',
          '3. The next bar: make it, stand it up in the right column of the front, and 2R again. In the example, 2D brings a lying bar from the left side, and F\' stands it up.',
          '4. The 2 columns in the middle: make the bar in the column just right of the middle, and use 3R. In the example, 3U brings a bar from the right side and F stands it up. Then U2, and the last bar comes from the back: 3D2 and F\'.',
          'Watch all of it in the animation. The white centre is done.',
          'White pieces that are already on top in the wrong place do not matter. Each 2R or 3R pushes them to the back, where you can use them again.',
        ],
        pics: six([
          { at: 0, f: [{ s: H1, mask: W, cap: 'goal: a white centre' }] },
          { at: 2, f: [{ ring: ['F:c'], cap: '16 centre pieces' }, { ring: row('F', 1), cap: 'a row of 4' }] },
          { at: 3, seq: true, f: [{ s: S1, mask: CE, turn: '3U', ring: row('F', 2), cap: '3U' }, { s: S1 + ' 3U', mask: CE, ring: row('L', 2), side: 'L', cap: 'one row moves' }] },
          { at: 8, seq: true, f: [{ s: S1, mask: W, ring: ['F:c8', 'F:c16'], cap: '2 pieces of the bar' }, { s: s1(1), mask: W, ring: ['F:c4'], cap: '2U: from the right side' }, { s: s1(2), mask: W, side: 'L', ring: ['L:c12'], cap: "L': into row 3" }, { s: s1(3), mask: W, ring: RC2, cap: '3D: the bar stands' }] },
          { at: 8, play: M1.slice(0, 3).join(' '), s: S1, mask: W },
          { at: 9, seq: true, f: [{ s: s1(3), mask: W, turn: '2R', ring: RC2, cap: '2R' }, { s: s1(4), mask: W, turn: 'U2', ring: U2R, cap: 'up into the top' }, { s: s1(5), mask: W, ring: U2L, cap: 'U2: at the left side' }] },
          { at: 10, seq: true, f: [{ s: s1(5), mask: W, side: 'L', ring: row('L', 4), cap: 'a lying bar on the left side' }, { s: s1(6), mask: W, turn: "F'", ring: row('F', 4), cap: '2D: at the front' }, { s: s1(7), mask: W, turn: '2R', ring: RC2, cap: "F': it stands up" }, { s: s1(8), mask: W, ring: U2L.concat(U2R), cap: '2R: 2 bars on top' }] },
          { at: 11, seq: true, f: [{ s: s1(8), mask: W, ring: row('R', 2), cap: 'a bar on the right side' }, { s: s1(8), mask: W, turn: '3U', cap: '3U' }, { s: s1(9), mask: W, turn: 'F', ring: row('F', 2), cap: 'at the front' }, { s: s1(10), mask: W, turn: '3R', ring: RC3, cap: 'F: next to the middle' }, { s: s1(11), mask: W, ring: U3R, cap: '3R: up' }] },
          { at: 11, seq: true, f: [{ s: s1(11), mask: W, turn: 'U2', cap: 'U2' }, { s: s1(12), mask: W, turn: '3D2', cap: 'the last bar at the back' }, { s: s1(13), mask: W, turn: "F'", ring: row('F', 3), cap: '3D2: at the front' }, { s: s1(14), mask: W, turn: '3R', ring: RC3, cap: "F': it stands up" }, { s: s1(15), mask: W, ring: ['U:c'], cap: '3R: done' }] },
          { at: 12, play: M1.join(' '), s: S1, mask: W },
        ]),
        c: [
          { n: 'The first bar', mask: W, pre: s1(3), h: 'Two pieces of the bar are already in the right column of the front. 2U brings a piece from the right side. L\' turns the left side so its piece comes into row 3, and 3D brings it to the front.', a: [{ m: M1.slice(0, 3).join(' ') }] },
          { n: 'A lying bar from the left side', mask: W, pre: s1(8), h: 'The first bar is at the left side of the top. 2D brings a lying bar from the left side to the front. F\' stands it up in the right column. 2R puts it on top.', a: [{ m: "2D F' 2R" }] },
          { n: 'A bar for the middle', mask: W, pre: s1(11), h: '3U brings a bar from the right side to the front. F stands it up in the column just right of the middle. 3R puts it on top.', a: [{ m: '3U F 3R' }] },
          { n: 'The last bar', mask: W, pre: s1(15), h: 'U2 turns the top. 3D2 brings the last bar from the back to the front. F\' stands it up next to the middle. 3R finishes the white centre.', a: [{ m: "U2 3D2 F' 3R" }] },
        ],
      },
      {
        n: '6x6 · Step 2 · The yellow centre',
        t: [
          'Goal: a yellow centre on top, and the white centre still whole at the bottom. Yellow always goes opposite white.',
          'Look first: is the top already all yellow in the middle? Then this step is already done.',
          'Hold the cube with white at the bottom. Keep it there the whole time.',
          'You make yellow bars the same way as the white ones: standing in a column of the front.',
          'But 3R alone would break the white centre. So every time do 3 moves: 3R (up), U2 (the top turns), 3R\' (white comes back). These 3 moves are the lift.',
          'The lift swaps the column just right of the middle on the front with the column just left of the middle on top. For the right column, the lift is 2R U2 2R\'. It swaps it with the left column of the top.',
          'Careful: the lift also brings a column of the top down. So before you lift, turn the top (U) so a column that already has a yellow bar is right above your new bar. Then the new bar lands in the open column, and no yellow bar comes down.',
          'In the example: 3U and F make a bar next to the middle, and 3R U2 3R\' lifts it. Then 3D and F\' make the next bar there. U2 puts the done bar above it, and the lift again.',
          'Keep the bars that are not yet up standing too. Then the lift does not break them.',
          'Then the outer columns: in the example, 2D and 3U bring 2 pieces into the right column, and 2R U2 2R\' lifts the bar. The last bar comes from the back: 2D2, F\', then U2 and the lift.',
          'Is a yellow piece you need stuck on top in the wrong place? Take it out: move only its column down, turn the front (F) so the piece leaves that column, and move the column back up. White is whole again, and the piece is on the front.',
          'Watch all of it in the animation. The yellow centre is done.',
        ],
        pics: six([
          { at: 0, f: [{ mask: WY, cap: 'goal' }] },
          { at: 4, seq: true, f: [{ s: s2(2), mask: WY, turn: '3R', ring: RC3, cap: 'before' }, { s: s2(2) + ' 3R', mask: WY, turn: 'U2', ring: U3R, cap: '3R: up, white breaks' }, { s: s2(2) + ' 3R U2', mask: WY, turn: "3R'", cap: 'U2: the top turns' }, { s: s2(3), mask: WY, ring: U3L, cap: "3R': white is back" }] },
          { at: 4, play: L3, s: s2(2), mask: WY },
          { at: 5, f: [{ s: S2, mask: CE, ring: RC3.concat(U3L), cap: 'these 2 columns swap' }, { s: S2, mask: CE, ring: RC2.concat(U2L), cap: 'and these 2' }] },
          { at: 6, seq: true, f: [{ s: s2(5), mask: WY, ring: RC3.concat(U3L), cap: 'a bar above: not here' }, { s: s2(6), mask: WY, ring: RC3.concat(U3R), cap: 'U2: the bar is above' }, { s: s2(7), mask: WY, ring: U3L.concat(U3R), cap: 'lift: both on top' }] },
          { at: 7, seq: true, f: [{ s: S2, mask: WY, ring: row('R', 2), cap: 'a bar on the right side' }, { s: S2, mask: WY, turn: '3U', cap: '3U' }, { s: s2(1), mask: WY, turn: 'F', ring: row('F', 2), cap: 'at the front' }, { s: s2(2), mask: WY, ring: RC3, cap: 'F: it stands up' }, { s: s2(3), mask: WY, ring: U3L, cap: 'lift' }] },
          { at: 7, seq: true, f: [{ s: s2(3), mask: WY, side: 'L', ring: row('L', 3), cap: 'the next bar' }, { s: s2(3), mask: WY, turn: '3D', cap: '3D' }, { s: s2(4), mask: WY, turn: "F'", ring: row('F', 3), cap: 'at the front' }, { s: s2(5), mask: WY, ring: RC3, cap: "F': it stands up" }] },
          { at: 9, seq: true, f: [{ s: s2(7), mask: WY, ring: ['F:c4', 'F:c12'], cap: '2 pieces in the right column' }, { s: s2(8), mask: WY, ring: ['F:c4', 'F:c12', 'F:c16', 'R:c8'], cap: '2D: 3 in the column' }, { s: s2(8), mask: WY, turn: '3U', cap: '3U' }, { s: s2(9), mask: WY, ring: RC2, cap: 'the bar' }, { s: s2(10), mask: WY, ring: U2L, cap: 'lift' }] },
          { at: 9, seq: true, f: [{ s: s2(10), mask: WY, turn: '2D2', cap: 'the last bar at the back' }, { s: s2(11), mask: WY, turn: "F'", ring: row('F', 4), cap: '2D2' }, { s: s2(12), mask: WY, turn: 'U2', ring: U2L, cap: "F': it stands up" }, { s: s2(13), mask: WY, ring: RC2.concat(U2R), cap: 'U2: the bar above' }, { s: s2(14), mask: WY, ring: ['U:c'], cap: 'lift: done' }] },
          { at: 11, play: M2.join(' '), s: S2, mask: WY },
        ]),
        c: [
          { n: 'The lift', mask: WY, pre: s2(3), h: 'A yellow bar stands in the column just right of the middle. 3R takes it up, U2 turns it away, 3R\' brings the white centre back.', a: [{ m: L3 }] },
          { n: 'A bar under a done bar', mask: WY, pre: s2(7), h: 'The next yellow bar stands in the same column. U2 puts the done bar right above it. The lift brings the new bar up into the open column; the done bar stays.', a: [{ m: 'U2 ' + L3 }] },
          { n: 'Two pieces into a bar', mask: WY, pre: s2(10), h: 'Two yellow pieces are in the right column. 2D and 3U bring the other 2 from the sides. 2R U2 2R\' lifts the bar.', a: [{ m: '2D 3U ' + L2 }] },
          { n: 'The last yellow bar', mask: WY, pre: s2(14), h: '2D2 brings the last bar from the back. F\' stands it up in the right column. U2 puts the done bar above it, and the lift finishes the yellow centre.', a: [{ m: "2D2 F' U2 " + L2 }] },
          { n: 'A yellow piece stuck on top', mask: WY, pre: s2(7) + ' F 3D', h: 'A yellow piece you need sits on top in the right column, alone. 2R\' moves that column down, F turns the piece out of it, 2R brings the column back up. White is whole again, and the piece is on the front.', a: [{ m: "2R' F 2R" }] },
        ],
      },
      {
        n: '6x6 · Step 3 · The last four centres',
        t: [
          'Goal: all 6 centres are done, each in the right place.',
          'Look first: is every centre already done, in the right colour order (see below)? Then this step is already done.',
          'Hold the cube with white on the left and yellow on the right. Keep them there the whole time.',
          'The order matters. Going up round the cube, from the front over the top: blue, orange, green, red.',
          'To check, find the corner with white, blue and orange. Hold it at the front top left, with white on the left. Then the front is blue and the top is orange.',
          'Safe: turns of the sides and the lifts (2R U2 2R\' and 3R U2 3R\'). They never break white or yellow. Careful: 2U, 3U, 3D and 2D move pieces of white and yellow.',
          'Make the centre on top with bars and lifts, the same way as yellow. Keep the bars that are not yet up standing.',
          'When the top is done, turn the whole cube with x. The done centre goes to the back. Make the new top centre the same way. Then x again: the last 2 centres are on top and at the front.',
          'The last pieces: use the trick. It brings one piece from the top into the front and breaks nothing else.',
          'Find a wrong place on the front. Turn the front (F) so it is in the right half of the front. Turn the top (U) so a piece of the front colour is at the same place on top.',
          'The trick: move the piece\'s column down, turn the front, move a second column down, turn the front back, move the first column up, turn the front, move the second column up.',
          'Which second column? It depends on the place. Bottom right corner: 2R\' F 2L F\' 2R F 2L\'. Right column, second from the top: 2R\' F 3R\' F\' 2R F 3R. Right column, third from the top: 2R\' F 3L F\' 2R F 3L\'. In the middle 4, bottom right: 3R\' F 3L F\' 3R F 3L\'.',
          'The front centre is now turned a quarter. That is fine. Do the trick again until the front is done. Then the top is done too.',
          'Wrong colours? Two centres opposite each other swapped (front and back): 3Rw2 B2 F2 3Rw2. Two centres next to each other swapped (top and front): move the right half down, turn the front twice, move it back up, then the left half the same way: 3Rw\' F2 3Rw 3Lw F2 3Lw\'.',
        ],
        pics: six([
          { at: 0, f: [{ s: H3, mask: CE, cap: 'goal: all 6 centres' }] },
          { at: 2, f: [{ s: H3, mask: WY, side: 'L', cap: 'white on the left' }, { s: H3, mask: WY, cap: 'yellow on the right' }] },
          { at: 4, f: [{ s: H3, mask: 'full', side: 'L', ring: ['UFL'], cap: 'white, blue, orange' }, { s: H3, mask: CE, cap: 'blue in front, orange on top' }] },
          { at: 5, seq: true, f: [{ s: H3, mask: CE, turn: '3U', cap: '3U: careful' }, { s: H3 + ' 3U', mask: CE, cap: 'white and yellow break' }] },
          { at: 7, seq: true, f: [{ s: H3, mask: CE, turn: 'x', cap: 'x' }, { s: H3 + ' x', mask: CE, side: 'B', cap: 'the done centre at the back' }] },
          { at: 11, seq: true, f: [{ s: SC, mask: CE, ring: ['U:c16', 'F:c16'], cap: 'the piece and its place' }].concat(TC.map((m, k) => ({ s: tc(k), mask: CE, turn: m, cap: m }))).concat([{ s: tc(7), mask: CE, ring: ['F:c'], cap: 'the front is done' }]) },
          { at: 11, play: T16, s: SC, mask: CE },
          { at: 13, f: [{ s: inv(SWO), mask: CE, cap: 'front and back swapped' }, { s: inv(SWN), mask: CE, cap: 'top and front swapped' }] },
          { at: 13, play: SWN, s: inv(SWN), mask: CE },
        ]),
        c: [
          { n: 'The trick: bottom right corner', mask: CE, pre: H3L, h: 'The front misses its bottom right corner piece. The piece is on top, at the same place.', a: [{ m: T16 }] },
          { n: 'The trick: second from the top', mask: CE, pre: H3L, h: 'The front misses the piece in its right column, second from the top. The piece is on top, at the same place.', a: [{ m: T8 }] },
          { n: 'The trick: third from the top', mask: CE, pre: H3L, h: 'The front misses the piece in its right column, third from the top. The piece is on top, at the same place.', a: [{ m: T12 }] },
          { n: 'The trick: in the middle 4', mask: CE, pre: H3L, h: 'The front misses the bottom right piece of its middle 4. The piece is on top, at the same place.', a: [{ m: T11 }] },
          { n: 'Swap front and back centres', mask: CE, h: 'The front and back centres are in each other\'s place.', a: [{ m: SWO }] },
          { n: 'Swap top and front centres', mask: CE, h: 'The top and front centres are in each other\'s place. The right half goes down, F2, back up; then the left half the same way.', a: [{ m: SWN }] },
        ],
      },
      {
        n: '6x6 · Step 4 · The edges',
        t: [
          'Goal: every edge is 4 pieces in a row, all with the same 2 colours.',
          'Look first: an edge whose 4 pieces already sit together in a row is done. Are all 12 done? Then this step is already done.',
          'Work in the middle layers: the 4 edges between the top and the bottom.',
          'Find pieces of one edge. Hold part of it at the front right. Put a piece it needs at the front left, in the row where the front right edge has a gap.',
          '1. Join: turn only that row: 2U\' or 3U\' in the top half, 3D or 2D in the bottom half. The piece goes over to the front right.',
          'Is the piece in the row opposite the gap (the gap at the top, the piece at the bottom)? Then the pieces are on the same side. First flip the edge at the front right: R U R\' F R\' F\' R. Now the gap is at the other end.',
          '2. Put the edge away: R U R\'. The joined edge goes up into the top. An open edge comes down from the back of the top. Is the edge at the back of the top done? Then turn the top (U) first.',
          '3. Undo the row turn. The centres are whole again. Check them after every edge.',
          'Do the same for the next edges. Are all edges on top done? Turn the cube upside down. Now the open edges of the bottom are on top.',
          'The last edges: no open edge is left. Then do slice, flip, slice: turn the row so the piece moves into the front right edge, do the flip moves R U R\' F R\' F\' R, then turn the row back.',
          'At the very end, is the last edge still wrong, with its 2 outer pieces the other way round? Hold it at the top front. Then do Rw U2 x Rw U2 Rw U2 Rw\' U2 Lw U2 4Rw\' U2 Rw U2 Rw\' U2 Rw\'. R goes up, R\' goes down, L goes down.',
          'It also swaps the left and the right edge on top. That is fine: steps 5 to 11 sort them. Are the 2 inner pieces the wrong way round instead? Do the same moves: then all 4 pieces show the same colours, and steps 5 to 11 do the rest.',
        ],
        pics: six([
          { at: 0, f: [{ s: S41 + ' ' + A41.join(' '), mask: RE, ring: ['UF:e'], cap: 'a joined edge' }] },
          { at: 3, f: [{ s: S41, mask: RE, ring: ['FR:e1', 'FR:e3', 'FR:e4', 'FL:e2'], cap: 'a gap in row 2, the piece at the left' }] },
          { at: 4, seq: true, f: [{ s: S41, mask: RE, ring: ['FR:e1', 'FR:e3', 'FR:e4', 'FL:e2'], cap: 'the gap and the piece' }, { s: upto(S41, A41, 1), mask: RE, ring: ['FR:e'], cap: "3U': joined" }] },
          { at: 5, seq: true, f: [{ s: S42, mask: RE, ring: ['FR:e2', 'FR:e3', 'FR:e4', 'FL:e4'], cap: 'gap at the top, piece at the bottom' }, { s: upto(S42, A42, 1), mask: RE, ring: ['FR:e1', 'FR:e2', 'FR:e3', 'FL:e4'], cap: 'flipped: the gap is at the bottom' }, { s: upto(S42, A42, 2), mask: RE, ring: ['FR:e'], cap: '2D: joined' }] },
          { at: 5, play: A42.join(' '), s: S42, mask: RE },
          { at: 6, seq: true, f: [{ s: upto(S41, A41, 1), mask: RE, ring: ['FR:e', 'UB:e'], cap: 'open edge at the back' }, { s: upto(S41, A41, 2), mask: RE, ring: ['UF:e', 'FR:e'], cap: "R U R': up and down" }, { s: upto(S41, A41, 3), mask: RE, ring: ['UF:e'], cap: '3U: centres whole' }] },
          { at: 7, play: A41.join(' '), s: S41, mask: RE },
          { at: 9, seq: true, f: [{ s: S43, mask: RE, ring: ['FR:e', 'FL:e'], cap: 'the last 2 edges' }, { s: upto(S43, A43, 1), mask: RE, ring: ['FR:e'], cap: "3U'" }, { s: upto(S43, A43, 2), mask: RE, ring: ['FR:e'], cap: 'flip' }, { s: upto(S43, A43, 3), mask: RE, ring: ['FR:e', 'FL:e'], cap: '3U: both done' }] },
          { at: 9, play: A43.join(' '), s: S43, mask: RE },
          { at: 10, f: [{ s: S44, mask: RE, ring: ['UF:e1', 'UF:e4'], cap: 'outer pieces the other way round' }, { s: S44 + ' ' + PAR, mask: RE, ring: ['UF:e'], cap: 'after the moves' }] },
          { at: 10, play: PAR, s: S44, mask: RE },
        ]),
        c: [
          { n: 'Join, put away, undo', mask: RE, pre: upto(S41, A41, 3), h: 'The front right edge has a gap in row 2. The piece it needs is at the front left in row 2. 3U\' joins them. R U R\' puts the edge away and brings an open edge down. 3U makes the centres whole.', a: [{ m: A41.join(' ') }] },
          { n: 'Gap at the top: flip first', mask: RE, pre: upto(S42, A42, 4), h: 'The gap is in the top row, but the piece is at the front left in the bottom row. The flip moves the gap to the bottom. 2D joins, R U R\' puts the edge away, 2D\' makes the centres whole.', a: [{ m: A42.join(' ') }] },
          { n: 'The last 2 edges: slice, flip, slice', mask: RE, pre: upto(S43, A43, 3), h: 'Only the front left and the front right edge are open. 3U\' moves the piece into the front right edge, the flip moves it into place, 3U joins both edges.', a: [{ m: A43.join(' ') }] },
          { n: 'The edge fix', mask: RE, pre: S44 + ' ' + PAR, h: 'The 2 outer pieces of the top-front edge are the other way round. After the moves the edge is whole. The left and the right edge on top swap too.', a: [{ m: PAR }] },
        ],
      },
      ...(function () {
        const six = (pics) => pics.map((p) => Object.assign({}, p, { n: 6, f: (p.f || []).map((fr) => Object.assign({ n: 6 }, fr)) }));
        // the two parity fixes of J Perm's 6x6 video (its description); on a cube that looks like a 3x3, OLL6 does exactly what the 4x4
        // course's flip does, and PLL6 then U2 exactly what the 4x4 course's corner fix does (the test compares them), so the 4x4 course's
        // example position for step 10 is PLL6 U2 and then the same outer turns
        const OLL6 = "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'", PLL6 = '3Rw2 F2 U2 3Rw2 R2 U2 F2 3Rw2';
        const P6 = PLL6 + " U2 U R U R' U' R' F R2 U' R' U' R U R' F' R U2 R' U' R U' R' L' U2 L U L' U L U"; // exactly 2 corners in place, the cross colours match
        return window.TT_STAGE3({ n: 6, p: '6x6', first: 6,
          cross: {
            big: 'Now your 6x6 works like a 3x3. Each big centre of 16 pieces is one centre. Each edge of 4 pieces is one edge.',
            t: ['Does a white edge not fit next to its centre, even though the others do? Then 2 centres are in the wrong places. Go back to step 3 and check the colours. Those moves keep your edges joined.'],
          },
          head: ['Turn the cube over: the white cross goes to the bottom, yellow is on top.'],
          end: 'That is the whole 6x6. Well done! The Timer shows you how fast you are.',
          oll: { t: [
              'Do you see exactly 1 or 3 yellow edges on top? That cannot happen on a 3x3, but it can on a 6x6. It is called parity.',
              'Turn the top so an edge without yellow on top is at the front. Then do 3Rw U2 x 3Rw U2 3Rw U2 3Rw\' U2 3Lw U2 3Rw\' U2 3Rw U2 3Rw\' U2 3Rw\'. Now that edge has yellow on top.',
              'The moves also move 2 top corners. That is fine. Now go on with this step.',
            ],
            pics: six([
              { at: 7, f: [{ s: OLL6, top: true, mask: 'llcross', ring: ['UF:e'], cap: '3 yellow edges: parity' }] },
              { at: 8, seq: true, f: [{ s: OLL6, top: true, mask: 'llcross', ring: ['UF:e'], cap: 'no yellow on top: at the front' }, { s: OLL6 + ' ' + OLL6, top: true, mask: 'llcross', ring: ['UF:e'], cap: 'after the moves' }] },
            ]),
            c: [
              { n: 'One edge flipped (OLL parity)', mask: 'llcross', top: true, pre: OLL6 + ' ' + OLL6, h: 'The edge at the front has no yellow on top. After the moves it has. 2 top corners move too. That is fine: the next steps solve them.', a: [{ m: OLL6 }] },
            ] },
          pll: { t: [
              'Are exactly 2 corners in their places and the other 2 not? That cannot happen on a 3x3, but it can on a 6x6. It is parity again.',
              'Do 3Rw2 F2 U2 3Rw2 R2 U2 F2 3Rw2 one time. 3Rw2 means: the right 3 layers, 2 times.',
              'Now the front and the back edge on top are swapped. It may look as if nothing got better, or even worse. Do not do the moves again. Go back to step 9 and match the cross colours again. Then do this step again: now the corners work out.',
            ],
            pics: six([
              { at: 7, f: [{ s: P6, top: 'net', cap: 'only 2 in place: parity' }] },
              { at: 8, seq: true, f: [{ s: P6, top: 'net', cap: 'before' }, { s: P6 + ' ' + PLL6, top: 'net', ring: ['UF:e', 'UB:e'], cap: 'after the moves: 2 edges swapped' }] },
            ]),
            c: [
              { n: 'Exactly 2 corners in place (PLL parity)', mask: 'full', pre: P6 + ' ' + PLL6, h: 'Only 2 corners are in their places. After the moves, the front and the back edge on top are swapped: go back to step 9, then do this step again.', a: [{ m: PLL6 }, { m: '3Uw2 3Rw2 U2 3Rw2 R2 U2 3Rw2 3Uw2' }] },
            ] },
        });
      })(),
    ],
    };
  })(),
];

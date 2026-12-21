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
    const X3 = 'only:cD cU eDF eDR eDB', X4 = 'only:c eDF eDR eDB'; // the 3 white edges (and the 2 or all 6 centres)
    const C1 = 'only:cD cU cL eDF eDR eDB', C2 = 'only:cD cU cL cF eDF eDR eDB'; // one or two more centres
    const B1 = "Rw B2 Rw' Lw F2 Lw'", B2 = "Lw F2 Lw'", B3 = "Rw B2 Rw' Lw F' Lw' F' U"; // step 2: yellow bars
    const S0 = "F' Uw R U R' Uw' U D R' D' U", S4 = S0 + " F R U2 R'", T0 = "F' Uw R U R' Uw' U D R' D' F"; // step 5: the last white edge
    const FLIP = "R U R' F R' F' R";
    const OLLP = "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", PLLP = '2R2 U2 2R2 Uw2 2R2 Uw2';
    const P6 = PLLP + " U R U R' U' R' F R2 U' R' U' R U R' F' R U2 R' U' R U' R' L' U2 L U L' U L U"; // the tutorial's "step 6 impossible" example
    const SWAP_UF = "Rw' F2 Rw2 U2 Rw'", SWAP_UD = 'Rw2 U2 D2 Rw2';
    const inv = (m) => m.split(' ').reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'")).join(' ');
    const RED = 'only:c eD'; // step 5: the centres and the white edges
    return {
      id: '4x4', n: '4x4 course', size: 4,
      intro: [
        'The 4x4 has 4 layers on every side. It looks hard, but the plan is easy: first make it look like a 3x3, then solve it like a 3x3.',
        'You must be able to solve a 3x3 first. Our 3x3 beginner course teaches you how.',
        'There are 6 steps: the white centre, the yellow centre, 3 white edges, the other 4 centres, the edges, and then you solve it like a 3x3. Before step 1 you learn the new letters.',
        'Each step has short rules, small pictures and examples. Tap an example and press Play. The big cube shows you the moves. Do the same on your own cube.',
      ],
      v: [
        { id: 'KWOZHbDdOeo', t: 'Learn How to Solve a 4x4 in 10 Minutes (Full Yau Method Tutorial)', by: 'J Perm' },
        { id: '1M9DE1WyzO4', t: '4x4 Yau Method | Beginner Example Solve', by: 'J Perm' },
      ],
      g: [
        { n: '4x4 · Before you start · The new letters',
          t: [
            'Do you know the letters of the 3x3 (R, U, F, L, D, B, the dash and the 2)? You need them here too. If not, learn them first in the 3x3 course.',
            'Do you already know Rw, Uw, 2R and x? Then go on to step 1.',
            'The 4x4 has 4 layers from left to right, 4 from top to bottom and 4 from front to back.',
            'A letter alone turns only the outer layer, like on the 3x3. R turns the right side. U turns the top.',
            'A w after the letter means wide: turn 2 layers together, the outer layer and the layer next to it. Rw is the right side and the layer next to it.',
            'Uw is the top 2 layers. Lw is the left 2 layers. Dw, Fw and Bw work the same way.',
            'A 2 in front of the letter means: only the second layer from that side. 2R is the layer next to the right side, without the right side itself.',
            'The dash and the 2 at the end work like on the 3x3. Rw\' is Rw the other way. 2R2 means: the second layer from the right, 2 times.',
            'x turns the whole cube the way R turns. y turns the whole cube the way U turns.',
            'Wide turns and inner turns move centre pieces. You need them for the centres and the edges. In the last step you turn only the outer layers.',
          ],
          pics: four([
            { at: 2, f: [{ cap: '4 layers each way' }] },
            { at: 3, f: [{ turn: 'R', cap: 'R' }, { turn: 'U', cap: 'U' }] },
            { at: 4, f: [{ turn: 'Rw', cap: 'Rw' }, { turn: "Rw'", cap: "Rw'" }] },
            { at: 5, f: [{ turn: 'Uw', cap: 'Uw' }, { side: 'L', turn: 'Lw', cap: 'Lw' }] },
            { at: 6, f: [{ turn: '2R', cap: '2R' }, { turn: '2R2', cap: '2R2' }] },
            { at: 8, f: [{ turn: 'x', cap: 'x' }, { turn: 'y', cap: 'y' }] },
          ]),
          go: [['DRILL', 'Practise the letters →']],
          c: [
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
            'Find 2 white centre pieces. Put them next to each other on one side. Now you have a white bar of 2.',
            'Make a second white bar somewhere else on the cube. Then join the 2 bars. Now you have the white square.',
            'There are no fixed moves for this step. Try turns and watch where the white pieces go. The 2 examples below show one way.',
          ],
          pics: four([
            { at: 0, f: [{ s: 'x2', mask: W, cap: 'goal: a white square' }] },
            { at: 2, f: [{ ring: ['F:c'], cap: 'the 4 centre pieces' }] },
            { at: 3, seq: true, f: [{ s: "x' Rw2 Uw' R2", mask: W, cap: 'before' }, { s: "x' Rw2", mask: W, ring: ['F:c2', 'F:c4'], cap: 'a white bar' }] },
            { at: 4, seq: true, f: [{ s: 'x Rw F2 U', mask: W, ring: ['U:c3', 'U:c4', 'F:c2', 'F:c4'], cap: '2 bars' }, { s: 'x', mask: W, ring: ['F:c'], cap: 'joined' }] },
          ]),
          c: [
            { n: 'Make a white bar', mask: W, pre: "x' Rw2", h: 'R2 brings a white piece to the right place. Uw puts it next to the other one. Now the front has a white bar.', a: [{ m: 'R2 Uw' }] },
            { n: 'Join 2 white bars', mask: W, pre: 'x', h: 'U\' and F2 put the bars side by side. Rw\' joins them. The white square is on the front.', a: [{ m: "U' F2 Rw'" }] },
          ] },
        { n: '4x4 · Step 2 · The yellow centre',
          t: [
            'Goal: a yellow square on top, and the white square at the bottom.',
            'Look first: is the yellow square on top already done? Then this step is already done.',
            'Hold the cube with the white square at the bottom. Keep it there the whole time.',
            'Make a yellow bar of 2 anywhere on the cube, the same way as the white bars.',
            'Is the yellow bar not on top? Hold it at the front, on the right half, standing up. Then do 3 moves: Rw (the bar goes up), U2 (the top turns, the bar moves away), Rw\' (the white square comes back).',
            'Make a second yellow bar. Turn the top so the first bar is on the right half of the top. Put the second bar at the front, on the right half, standing up, right under it.',
            'Then do the same 3 moves: Rw, U2, Rw\'. Now both yellow bars are on top. The yellow square is done.',
            'Did a move break the white square? Always fix it again. In the example, Rw makes a yellow bar on top but breaks the white square. U\' moves the bar away. Rw\' fixes the white square.',
            'Harder cases are shown in the 2 videos of this course.',
          ],
          pics: four([
            { at: 0, f: [{ mask: WY, cap: 'goal' }] },
            { at: 4, seq: true, f: [{ s: B1, mask: WY, ring: ['F:c2', 'F:c4'], cap: 'a yellow bar' }, { s: B1 + ' Rw', mask: WY, ring: ['U:c2', 'U:c4'], cap: 'Rw: the bar goes up' }, { s: B1 + ' Rw U2', mask: WY, ring: ['U:c1', 'U:c3'], cap: 'U2: the bar moves away' }, { s: B1 + " Rw U2 Rw'", mask: WY, ring: ['U:c1', 'U:c3'], cap: "Rw': white is back" }] },
            { at: 4, play: "Rw U2 Rw'", s: B1, mask: WY },
            { at: 5, seq: true, f: [{ s: B2, mask: WY, ring: ['U:c2', 'U:c4', 'F:c2', 'F:c4'], cap: 'the second bar under the first' }, { s: B2 + " Rw U2 Rw'", mask: WY, ring: ['U:c'], cap: 'after Rw U2 Rw\'' }] },
            { at: 7, seq: true, f: [{ s: B3, mask: WY, cap: 'before' }, { s: B3 + ' Rw', mask: WY, ring: ['U:c1', 'U:c2'], cap: 'Rw: a bar, but white is broken' }, { s: B3 + " Rw U'", mask: WY, ring: ['U:c1', 'U:c3'], cap: "U': the bar moves away" }, { s: B3 + " Rw U' Rw'", mask: WY, ring: ['U:c1', 'U:c3'], cap: "Rw': white is fixed" }] },
          ]),
          c: [
            { n: 'Yellow bar to the top', mask: WY, pre: B1 + " Rw U2 Rw'", h: 'The yellow bar at the front goes up. Rw: up. U2: away. Rw\': the white square is back.', a: [{ m: "Rw U2 Rw'" }] },
            { n: 'The second yellow bar', mask: WY, pre: B2 + " Rw U2 Rw'", h: 'The second bar is at the front, under the first bar. The same 3 moves finish the yellow square.', a: [{ m: "Rw U2 Rw'" }] },
            { n: 'Fix the white square', mask: WY, pre: B3 + " Rw U' Rw'", h: 'Rw makes a yellow bar on top, but breaks the white square. U\' moves the bar away. Rw\' fixes the white square.', a: [{ m: "Rw U' Rw'" }] },
          ] },
        { n: '4x4 · Step 3 · 3 white edges',
          t: [
            'Goal: 3 of the 4 white edges are done, next to the white centre. Only 3, not 4.',
            'An edge of the 4x4 is 2 pieces side by side. Each edge piece has 2 colours. 2 pieces with the same 2 colours belong together.',
            'Look first: are 3 white edges already done, in the right order of colours? Then this step is already done.',
            'Hold the cube with the white centre on the left. Now yellow is on the right.',
            'The white edges go round the white centre in this order, going up: blue, orange, green, red. For example blue at the front, orange on top, green at the back, red at the bottom.',
            'Find 2 edge pieces with white and the same other colour.',
            'The 2 layers in the middle, between left and right, are the slice layers. Put one piece in the left slice layer and the other piece in the right slice layer.',
            'Join them with one turn of the right side. Then turn the top to put the new white edge next to the white centre.',
            'Do this for 3 white edges. Keep the order of the colours.',
            'Be careful: do not break the white edges you have made, and do not break the 2 centres.',
          ],
          pics: four([
            { at: 0, f: [{ s: H3, mask: X3, cap: 'goal: 3 white edges' }] },
            { at: 1, f: [{ ring: ['UF:e'], cap: 'one edge: 2 pieces' }] },
            { at: 4, f: [{ s: H3, mask: 'only:cD eDF', cap: 'blue at the front' }, { s: H3, mask: 'only:cD eDL', cap: 'orange on top' }, { s: H3, side: 'B', mask: 'only:cD eDB', cap: 'green at the back' }, { s: H3, under: true, mask: 'only:cD eDR', cap: 'red at the bottom' }] },
            { at: 7, seq: true, f: [{ s: H3 + " F' Lw'", mask: 'only:cD cU eDF', ring: [[-0.5, 1.5, 1.5], [0.5, -1.5, 1.5]], cap: 'one in each slice' }, { s: H3 + " F' Lw' Rw", mask: 'only:cD cU eDF', ring: ['UF:e'], cap: 'Rw: joined' }, { s: H3 + " F' Lw' Rw U", mask: 'only:cD cU eDF', ring: ['UL:e'], cap: 'U: next to white' }] },
          ], 'L'),
          c: [
            { n: 'Join and add a white edge', mask: 'only:cD cU eDF', pre: H3 + " F' Lw' Rw U", h: 'One piece is in the left slice layer, one in the right slice layer. Rw joins them. U puts the white edge next to the white centre.', a: [{ m: 'Rw U' }] },
          ] },
        { n: '4x4 · Step 4 · The other 4 centres',
          t: [
            'Goal: all 6 centres are done. The 3 white edges are still in their places.',
            'Look first: are all 6 centres done? Then this step is already done.',
            'Hold the cube as in step 3: white on the left, yellow on the right. The free place for the 4th white edge is on top.',
            'Each centre belongs next to the white edge with its colour. Look at the colour order in step 3.',
            'Make a bar of 2 of any colour. Turn it so it stands up and down.',
            'Do not break the 3 white edges. The video shows tips for this.',
            'Did you already finish one of these centres? Then fix it every time you break it, like the white square in step 2.',
            'Make a second bar of the same colour. Is this the first of the 4 centres? Then just join the 2 bars.',
            'Are other centres already done? Then put the 2 bars on the same side first, and join them there. In the example: Lw, F2, Lw\'.',
            'Make the other centres the same way. The last 2 centres can be tricky. The example solve video shows such cases.',
          ],
          pics: four([
            { at: 0, f: [{ s: H3, mask: X4, cap: 'goal: all 6 centres' }] },
            { at: 4, seq: true, f: [{ s: H3 + " Rw Lw F' Lw' U2", mask: C1, cap: 'before' }, { s: H3 + " Rw Lw F' Lw' U2 U2 Rw", mask: C1, ring: ['U:c3', 'U:c4'], cap: 'U2 Rw: a bar' }, { s: H3 + " Rw Lw F' Lw' U2 U2 Rw U", mask: C1, ring: ['U:c1', 'U:c3'], cap: 'U: standing up' }] },
            { at: 7, seq: true, f: [{ s: H3 + " Rw'", mask: C1, ring: ['U:c1', 'U:c3', 'F:c2', 'F:c4'], cap: '2 bars' }, { s: H3, mask: C1, ring: ['U:c'], cap: 'Rw: joined' }] },
            { at: 8, seq: true, f: [{ s: H3 + " 3Rw' Rw U2 Rw'", mask: C2, ring: ['U:c1', 'U:c3', 'F:c1', 'F:c3'], cap: '2 bars' }, { s: H3 + " 3Rw' Rw U2 Rw' Lw", mask: C2, ring: ['F:c1', 'F:c3'], cap: 'Lw' }, { s: H3 + " 3Rw' Rw U2 Rw' Lw F2", mask: C2, ring: ['F:c2', 'F:c4'], cap: 'F2' }, { s: H3 + " 3Rw' Rw U2 Rw' Lw F2 Lw'", mask: C2, ring: ['F:c'], cap: "Lw': joined" }] },
            { at: 8, play: "Lw F2 Lw'", s: H3 + " 3Rw' Rw U2 Rw'", mask: C2 },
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
            'Pair all the other edges one at a time, in the same way. The example solve video shows the whole way.',
            'Are all edges in the top layer already paired, and you have case 1? Then you can only use case 2. Flip one of the 2 pieces with the flip moves first. Now you have case 2.',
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
          ]),
          c: [
            { n: 'Out of the bottom', mask: RED, pre: S0 + ' F', h: 'A white piece is in the bottom layer. F turns it out, to the front left.', a: [{ m: 'F' }] },
            { n: 'Lift, bring over, put back', mask: RED, pre: S4, h: 'R lifts a white edge up. U2 brings the other white piece over. R\' puts the white edge back. Now the 2 pieces are at the front left and the front right.', a: [{ m: "R U2 R'" }] },
            { n: 'Case 1: different slices', mask: RED, pre: S4 + " Uw' R U' R' Uw", h: 'Uw\' joins the pieces. R U\' R\' swaps the new pair with an edge that is not paired. Uw fixes the centres.', a: [{ m: "Uw' R U' R' Uw" }] },
            { n: 'Case 2: the same slice', mask: RED, pre: T0 + " Uw' " + FLIP + ' Uw', h: 'Uw\' moves piece 1 towards piece 2. The flip moves flip piece 1. Uw fixes the centres and joins the pieces.', a: [{ m: "Uw' " + FLIP + ' Uw' }] },
          ] },
        { n: '4x4 · Step 6 · Solve it like a 3x3',
          t: [
            'Goal: the whole cube is solved.',
            'Look first: is your cube already solved? Then you are done.',
            'Now your cube works like a 3x3: big centres, edges of 2 pieces, and corners. Turn only the outer layers, like R, U and F. Never use wide or inner turns now.',
            'Solve it with the steps of the 3x3 course. Your white cross is already done, so go on with step 2 of the 3x3 course. The buttons below open each step.',
            'Two things can happen that are impossible on a 3x3. They are called parity. Each one happens in about half of all solves. Each one has its own fix.',
            'Problem 1: one edge on top is flipped, and that is impossible on a 3x3. You see it at the yellow cross: 1 or 3 edges have yellow on top, never 0, 2 or 4.',
            'Fix: hold the flipped edge at the top front. Then do Rw U2 x Rw U2 Rw U2 Rw\' U2 Lw U2 Rw\' U2 Rw U2 Rw\' U2 Rw\'. Then go on with the 3x3 steps.',
            'Problem 2: 2 pieces are swapped, and that is impossible on a 3x3. It can be 2 corners or 2 edges.',
            'Fix: do 2R2 U2 2R2 Uw2 2R2 Uw2 one time. 2R2 means: the second layer from the right, 2 times.',
            'This often does not solve your cube right away. But after it, you can solve it like a 3x3. In the first example you must do step 5 of the 3x3 course again.',
            'Wrong centres make strange positions like this one. Your cube may also have other colours than this one. Look at any corner: its colours show which centres belong next to each other.',
            'Top and front centres in the wrong places: Rw\' F2 Rw2 U2 Rw\'. Top and bottom centres in the wrong places: Rw2 U2 D2 Rw2.',
            'That is the whole 4x4. Well done! The Timer shows you how fast you are.',
          ],
          pics: four([
            { at: 0, seq: true, f: [{ s: "x2 F D' L2 U' B2 D' L2 U2 R2 B2 L2 U2 R U R' B D' B R2 B' F U R2 U2 B' U x2 R U' R2 U' R U'", mask: 'reduced', cap: 'before' }, { cap: 'solved' }] },
            { at: 5, f: [{ s: OLLP, mask: 'llcross', ring: ['UF:e'], cap: 'one edge flipped' }] },
            { at: 6, seq: true, f: [{ s: OLLP, mask: 'llcross', ring: ['UF:e'], cap: 'the flipped edge at the top front' }, { s: OLLP + ' ' + OLLP, mask: 'llcross', ring: ['UF:e'], cap: 'after the fix' }] },
            { at: 7, f: [{ s: P6, cap: 'step 6 cannot work' }, { s: PLLP + ' U2', cap: '2 edges swapped' }] },
            { at: 9, seq: true, f: [{ s: P6, cap: 'step 6 cannot work' }, { s: P6 + ' ' + PLLP, ring: ['UL:e', 'UR:e'], cap: 'after the fix: back to step 5' }] },
            { at: 10, f: [{ s: "z Rw2 U2 D2 Rw2 z' R2 L2 L U' L' U' F U F' y' z2 y' z2 y'", mask: 'layer1', ring: ['F:c', 'R:c'], cap: 'wrong centres' }] },
            { at: 11, f: [{ s: inv(SWAP_UF), ring: ['U:c', 'F:c'], cap: 'top and front' }, { s: inv(SWAP_UD), ring: ['U:c'], cap: 'top and bottom' }] },
          ]),
          go: [
            ['Beginner#2', '3x3 course, step 2: the white corners →'], ['Beginner#3', '3x3 course, step 3: the middle layer →'], ['Beginner#4', '3x3 course, step 4: the yellow cross →'],
            ['Beginner#5', '3x3 course, step 5: match the cross colours →'], ['Beginner#6', '3x3 course, step 6: yellow corners to their places →'], ['Beginner#7', '3x3 course, step 7: turn the last corners →'],
            ['TIMER', 'Time your solves →'],
          ],
          c: [
            { n: 'One edge flipped (OLL parity)', mask: 'llcross', pre: OLLP + ' ' + OLLP, h: 'The edge at the top front is flipped. After the moves it is right. 2 top corners move too. That is fine: the next 3x3 steps solve them.', a: [{ m: OLLP }] },
            { n: 'Step 6 cannot work (PLL parity)', mask: 'full', pre: P6 + ' ' + PLLP, h: 'Step 6 of the 3x3 course cannot work here. After the moves, 2 edges on top are swapped: do step 5 of the 3x3 course again, then go on.', a: [{ m: PLLP }] },
            { n: '2 edges swapped (PLL parity)', mask: 'full', pre: PLLP + ' U2 ' + PLLP, h: 'The front and back edges on top are swapped. After the moves only the top needs one more turn: U2.', a: [{ m: PLLP }] },
            { n: 'Top and front centres swapped', mask: 'full', pre: '', h: 'The yellow and the blue centre are in each other\'s places. After the moves the cube is solved.', a: [{ m: SWAP_UF }] },
            { n: 'Top and bottom centres swapped', mask: 'full', pre: '', h: 'The yellow and the white centre are in each other\'s places. After the moves the cube is solved.', a: [{ m: SWAP_UD }] },
          ] },
      ],
    };
  })(),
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

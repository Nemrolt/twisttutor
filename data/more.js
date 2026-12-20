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
          'A white corner in the bottom layer in the wrong place or twisted? Hold it at the front right and do R U R\' once to lift it out, then solve it normally.',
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
          'Keep white at the bottom. Look only at the yellow stickers of the top layer. There are seven possible pictures.',
          'You can solve all of them with the first one alone. Hold the cube so that one yellow corner is on top at the front left. With no yellow on top, turn the top until a yellow sticker faces left at the front left. With two yellow on top, turn the top until a yellow sticker faces you at the front left. Do the sequence, look again, and repeat until the top is yellow.',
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

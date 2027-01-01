// Videos for single course steps. Each entry is a real YouTube video; "s" is the second where that part starts,
// taken from the chapter list YouTube shows for the video (read 2026-12-20). Videos belong to their creators.
// course id -> { v: the whole video for the top of the course, steps: { step number: [video, start second] } }
(function () {
  const V = {
    jp3: { id: '7Ron6MN45LY', t: "Learn How to Solve a Rubik's Cube in 10 Minutes (Beginner Tutorial)", by: 'J Perm' },
    jpN: { id: '24eHm4ri8WM', t: "Rubik's Cube: How to Read Algorithms (Full Notation Guide)", by: 'J Perm' },
    jp2: { id: 'GANnG5a19kg', t: "Learn How to Solve a 2x2 Rubik's Cube (Beginner Tutorial)", by: 'J Perm' },
    jp4: { id: 'KWOZHbDdOeo', t: 'Learn How to Solve a 4x4 in 10 Minutes (Full Yau Method Tutorial)', by: 'J Perm' },
    jp5: { id: 'd1I-jJlVwB4', t: 'Learn How to Solve a 5x5 in 8 Minutes (Beginner Tutorial)', by: 'J Perm' },
    jp6: { id: 'SkZ9UadAOvQ', t: "How to Solve the 6x6x6 Rubik's Cube [Easy Beginner Tutorial]", by: 'J Perm' },
    pxP: { id: 'sCJcd6FKWAc', t: 'How to Solve a Pyraminx (EASY Beginner Tutorial)', by: 'ParadoxCubing' },
    pxS: { id: 'LkdxkQuKzjY', t: 'How to Solve the Skewb with 1 Algorithm (EASY Beginner Tutorial)', by: 'ParadoxCubing' },
    jpM: { id: 'oVRooYDvRqg', t: 'How to Solve a Megaminx! [Beginner Tutorial]', by: 'J Perm' },
    jpC: { id: '5OerYjT0pGg', t: "How To Solve The Rubik's Clock | Easy Beginner Tutorial", by: 'J Perm' },
    blQ: { id: 'Ds2lC5bVui4', t: 'How to Solve a Square-1', by: 'Brandon Lin' },
    jpX: { id: 'IWXpkfwimo0', t: "Rubik's Cube: 7 Tips For An Efficient Cross Every Solve (CFOP)", by: 'J Perm' },
    jpF: { id: 'Ar_Zit1VLG0', t: 'Learn F2L in 6 minutes (Full Intuitive F2L Tutorial)', by: 'J Perm' },
  };
  // TwistMentor's own short lessons (channel youtube.com/@twistmentor, read 2027-01-01). short: the video is upright (9:16).
  const own = (n, id, t) => ({ id, t: 'Lesson ' + n + ': ' + t, by: 'TwistMentor', short: true });
  const L = { 1: own(1, 'G4AMWcbVQGo', 'The 6 letters'), 2: own(2, 'jSj_jqHX9AA', 'Centers, edges, corners'), 3: own(3, '9rqRJwlEmd8', 'What a layer is'), 4: own(4, 'ecBBJW52Vkc', 'How to hold the cube'),
    5: own(5, 'qqG_Z80bWIE', 'Your first trigger'), 6: own(6, 'S3CuCmVeCQ4', 'The left-hand trigger'), 8: own(8, 'QEgKVuQsYNk', 'Wide moves'), 9: own(9, '2tl4wFrDuN4', 'Middle layers'),
    10: own(10, 'GjdHBsF8d2Y', 'Turning the whole cube'), 11: own(11, 'mQWTHfPyYv4', 'Reading a full algorithm'), 13: own(13, '-9yLVvEq0BI', 'The 7 steps at a glance'),
    14: own(14, 'Tuvi-VCrjUQ', 'The daisy'), 15: own(15, 'qbiVv_3l8Tc', 'The daisy: flipped edge'), 16: own(16, 'JLnqgqhVuNE', 'From the daisy to the white cross') };
  window.OWN_VIDEOS = { DRILL: [L[1], L[3], L[8], L[9], L[10], L[11]] }; // added to the "Videos" list of a tool (data/site.js)
  window.STEP_VIDEOS = {
    // Before you start: the letters from the notation video's first chapter ("Introduction to Notation", 0:00), and the 4 moves
    // where the beginner video starts the white corners (1:44), the chapter in which it first teaches them.
    Beginner: { tops: { 0: [V.jpN, 0, 'Watch this step: the letters'] }, steps: { 0: [V.jp3, 104, 'Watch this step: the 4 moves'], 1: [V.jp3, 20], 2: [V.jp3, 104], 3: [V.jp3, 240], 4: [V.jp3, 345], 5: [V.jp3, 388], 6: [V.jp3, 438], 7: [V.jp3, 501] },
      own: { 0: [L[1], L[2], L[4], L[5], L[6]], 1: [L[14], L[15], L[16]] }, ownTop: [L[13]] }, // the video's own chapters; 0: the step before Step 1. own: our short lessons under a step, ownTop: in the course's video list
    '2x2': { v: V.jp2, steps: { 1: [V.jp2, 60], 2: [V.jp2, 180], 3: [V.jp2, 287] } }, // the video's chapters: step 1 starts at the 1:00 mark (the owner checked: the white layer starts there, 2026-12-21), aligning the top corners 3:00, orienting them 4:47 (read 2026-12-21)
    // the video's chapters (read 2026-12-21): first centers 0:00 (white and yellow centre; where the yellow centre starts inside it is not marked),
    // white edge pairing 1:09, last four centers 3:24, edge pairing basics 4:58 (final two edges 7:22), solve and parity 8:09
    // Steps 6 to 11 are the 3x3 beginner steps done on the 4x4: the 4x4 video only says "solve it like a 3x3" there, so steps 6, 7, 9 and 11
    // show the same parts of the 3x3 beginner video as the 3x3 course does (its chapters). Steps 8 and 10 hold the two parity fixes:
    // they start where the 4x4 video teaches each fix.
    // Times inside the 4x4 video from its spoken text (the owner read it out, 2026-12-21): the yellow centre starts at 0:27, the white edges at 1:05
    // (white centre turned to the left), the OLL parity at 8:21 and the PLL parity at 9:03.
    '4x4': { steps: { 1: [V.jp4, 0], 2: [V.jp4, 27], 3: [V.jp4, 65], 4: [V.jp4, 204], 5: [V.jp4, 298], 6: [V.jp3, 104], 7: [V.jp3, 240], 8: [V.jp4, 501], 9: [V.jp3, 388], 10: [V.jp4, 543], 11: [V.jp3, 501] } },
    // 5x5 and 6x6: steps 1 to 4 show their own video's chapters (5x5, read 2026-12-21: first centre 0:00, second centre 0:35, side centres 1:42,
    // last two centres 2:46, edge pairing 4:03, last edges 5:22, edge parity 6:19, 3x3 stage 7:04). Steps 5 to 11 are the 3x3 beginner steps done on the big cube: the big-cube
    // videos only say "solve it like a 3x3" there, so those steps show the same parts of the 3x3 beginner video as the 3x3 course does.
    // On the 6x6, steps 8 and 10 hold the two parity fixes: they show the 6x6 video's chapter "3x3 stage and parity" (8:57); where inside it
    // each fix starts is not marked (not confirmed).
    '5x5': { v: V.jp5, steps: { 1: [V.jp5, 0], 2: [V.jp5, 35], 3: [V.jp5, 102], 4: [V.jp5, 243], 5: [V.jp3, 20], 6: [V.jp3, 104], 7: [V.jp3, 240], 8: [V.jp3, 345], 9: [V.jp3, 388], 10: [V.jp3, 438], 11: [V.jp3, 501] } },
    '6x6': { v: V.jp6, steps: { 1: [V.jp6, 0], 2: [V.jp6, 47], 3: [V.jp6, 134], 4: [V.jp6, 286], 5: [V.jp3, 20], 6: [V.jp3, 104], 7: [V.jp3, 240], 8: [V.jp6, 557], 9: [V.jp3, 388], 10: [V.jp6, 595], 11: [V.jp3, 501] } }, // chapters (read 2026-12-21): white centre 0:00, yellow centre 0:47, remaining centres 2:14, basic edge pairing 4:46, edge parity 8:02, 3x3 stage and parity 8:57; inside that chapter, from the transcript: the flipped edge 9:17, the corner case 9:55
    Pyraminx: { v: V.pxP, steps: { 1: [V.pxP, 14], 2: [V.pxP, 22], 3: [V.pxP, 85], 4: [V.pxP, 287] } }, // from the transcript (2026-12-22): small tips 0:14, choose the face 0:22 (centres 0:47), yellow edges 1:25, last layer 4:47 (case 1 5:03, left 6:42, case 2 7:31, case 3 8:28)
    Skewb: { v: V.pxS, steps: { 2: [V.pxS, 30], 3: [V.pxS, 293], 4: [V.pxS, 354], 5: [V.pxS, 384] } },
    Megaminx: { v: V.jpM, steps: { 1: [V.jpM, 0], 2: [V.jpM, 28], 3: [V.jpM, 69], 4: [V.jpM, 179], 5: [V.jpM, 228], 6: [V.jpM, 306], 7: [V.jpM, 356] } }, // from the transcript (2026-12-22): white star 0:00, white corners and edges 0:28, face by face 1:09 (the last face 2:02), grey star 2:59, line up the star 3:48, turn the grey corners 5:06, corners to their places 5:56
    'Square-1': { v: V.blQ, steps: { 1: [V.blQ, 27], 2: [V.blQ, 175], 3: [V.blQ, 175], 5: [V.blQ, 336], 6: [V.blQ, 409], 7: [V.blQ, 490], 8: [V.blQ, 559], 9: [V.blQ, 646] } },
    Clock: { v: V.jpC, steps: { 1: [V.jpC, 0], 3: [V.jpC, 33], 4: [V.jpC, 95], 5: [V.jpC, 146] } },
    CFOP2: { steps: { 1: [V.jpX, 0], 3: [V.jpF, 0] } },
  };
})();

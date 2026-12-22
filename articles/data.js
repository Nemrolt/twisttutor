// The "About the cube" articles (/the-cube/...): the data the build reads (tools/build.mjs). Not loaded by the app.
// The article texts are articles/<language>/<page>.md; sources.json lists the sources behind the [H1]-style marks.
//
// RECORDS: the ONE place where each record is written. The record boxes ([[record ...]] in the texts), the page
// descriptions ({single333.time} ...) and the replay button read from here. To update a record: change its entry,
// its `asOf` date and, when the facts were checked again, `checked` in the front matter of the article.
// A box's sentence is in BOX below, per language; names, times, competitions and dates come from here.
// test/articles-test.js replays `scramble` + `solution` on the site's cube model and fails if the cube is not solved.
globalThis.TT_ARTICLE_DATA = {
  RECORDS: {
    // as of 21 December 2026, checked on WCA data (round 954473 = 3x3 round 2, group A, scramble 1)
    single333: {
      asOf: '2026-12-21', time: 2.51, name: 'Xuanyi Geng', nameLocal: '耿暄一', competition: 'Guangzhou Grand Open 2026', date: '2026-10-06', src: ['R1', 'R2', 'R3'],
      scramble: "B2 U2 F2 D L2 D B D2 R2 B2 U D B2 U F D' F2 R",
      solution: "x' z' U' r' R2 U' R2' D' R2 U R' U' D' R' U' R L' U' L R' U R U R' U2' R U R D R' U2 R D' R'", // reco.nz/solve/14240, as published
      turns: 32,
      // the solve as filmed at the competition, and the same solve at 100 frames per second (titles as on YouTube, without the flags)
      videos: [{ id: 'pKGnGfDK5mM', thumb: true, title: "BREAKING! 2.51 3x3 WR Single Xuanyi Geng | Guangzhou Grand Open 2026 | Rubik's Cube World Record", channel: 'CubeRoot' }, { id: 'wGVnQ2lRa4w', title: "[100FPS] 2.51 3x3 WR Single Xuanyi Geng | Guangzhou Grand Open 2026 | Rubik's Cube World Record", channel: 'CubeRoot' }],
    },
    // as of 22 December 2026: WCA rankings with the "Female" filter, read by the owner by hand
    womenAvg333: { asOf: '2026-12-22', time: 4.22, name: 'Yunzhi Lian', nameLocal: '连允之', competition: 'Deqing Winter 2026', date: '2026-11-14', src: ['W1', 'W2', 'W3'] },
    womenSingle333: { asOf: '2026-12-22', time: 3.24, name: 'Qixian Cao', nameLocal: '曹岂娴', competition: 'Hangzhou Winter 2025', date: '2025-11-29', src: ['W7', 'W8', 'W3'] },
    // as of 21 December 2026: Guinness World Records, "Fastest robot to solve a puzzle cube"
    robot: { asOf: '2026-12-21', time: 0.081, name: 'Mitsubishi Electric', date: '2026-11-26', src: ['C11'] },
  },
  // the sentences of the record boxes: {asOf} {time} {name} {competition} {date} are filled in from RECORDS
  BOX: {
    en: {
      single333: ['3x3 world record, single solve — as of {asOf}', '**{time} seconds**, by **{name}** (China), at the **{competition}** in Guangzhou, China, on **{date}**.', 'Records change. This box is the only place where the record is written. We check it against the World Cube Association\'s results before every update.'],
      womenAvg333: ['Fastest 3x3 average by a woman — as of {asOf}', '**{time} seconds**, by **{name}** (China), at **{competition}** in China, on **{date}**.', 'Results change. This box is the only place where the result is written. We check it against the World Cube Association\'s rankings before every update.'],
      womenSingle333: ['Fastest 3x3 single by a woman — as of {asOf}', '**{time} seconds**, by **{name}** (China), at **{competition}** in China, on **{date}**.', 'Results change. This box is the only place where the result is written.'],
      robot: ['Robot record, as of {asOf}', '**{time} seconds**, by a robot of {name} in Nagoya, Japan, on {date} (Guinness World Records).', ''],
    },
  },
  // the other words of the article pages
  LABELS: {
    en: {
      area: 'About the cube', checked: 'Facts checked: {date}', sources: 'Sources', replay: 'Watch it on the 3D cube',
      video: 'Video on YouTube: "{title}", channel {channel}. Tap to load.',
      newsBlock: 'True stories about the cube: history, pop culture, speedcubing and the records.', homeLine: 'History, records and speedcubing, in simple words',
    },
  },
};

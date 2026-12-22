// Two more algorithm sets: the Pyraminx Keyhole method (its last two steps) and the Skewb last five centres (L5C).
// Pyraminx Keyhole: the speedsolving.com wiki, pages "Top First" (the steps of the Keyhole method) and "Pyraminx algorithms"
//   (sections "Last edge on first tip" and "Edges of Last Layer (ELL)"); the last layer is the front face, the keyhole edge is RD.
//   The wiki's L2' is written as L (on the Pyraminx a double turn is a turn the other way).
//   For the keyhole edge flipped in place the wiki's own algorithm also moves the back edge of the finished top, so the wiki's
//   other suggestion is used: ELL 6 (L R' L' R U' R U R') held with the bottom face as its front face, written here as L B' L' B R' B R B'.
// Skewb L5C: Kirjava-Meep Last 5 Centers, meep.cubing.net/l5c.html (method page meep.cubing.net/skewb.html, linked from the
//   speedsolving.com wiki "List of Skewb methods" and from sarah.cubing.net/skewb/my-method). Written in fixed-corner notation,
//   which reads letter for letter as this app's standard Skewb letters (U B L R, x y z), checked by replaying every algorithm.
//   The page says that other positions of three or four centres need a set-up move first.
// Every algorithm was replayed on this app's puzzle models: the start position is not solved, the algorithm solves it, only the
// pieces of the step are out of place at the start (Keyhole: the keyhole edge and the front edges; L5C: only centres), and all cases differ.
window.ALG_SETS.push(
  {"id":"Pyraminx-Keyhole","n":"Keyhole","puzzle":"Pyraminx","g":[
    {"n":"Keyhole edge","c":[
      {"n":"Flipped in place","a":[{"m":"L B' L' B R' B R B'"}]},
      {"n":"Front right, bottom colour in front","a":[{"m":"U B U B' U"}]},
      {"n":"Front right, bottom colour on the right","a":[{"m":"U' R' U R"}]},
      {"n":"Front left, bottom colour in front","a":[{"m":"R' U' R U"}]},
      {"n":"Front left, bottom colour on the left","a":[{"m":"R L R' L'"}]},
      {"n":"Front bottom, bottom colour in front","a":[{"m":"L R L' R'"}]},
      {"n":"Front bottom, bottom colour underneath","a":[{"m":"L' B' L' B L'"}]}]},
    {"n":"Last layer edges","c":[
      {"n":"Sledge","h":"The three front edges move counterclockwise and two of them flip.","a":[{"m":"L R' L' R"}]},
      {"n":"Hedge","h":"The three front edges move clockwise and two of them flip.","a":[{"m":"R' L R L'"}]},
      {"n":"Counterclockwise","h":"The three front edges move counterclockwise, none flips.","a":[{"m":"R' L R L U L U'"}]},
      {"n":"Clockwise","h":"The three front edges move clockwise, none flips.","a":[{"m":"L R' L' R' U' R' U"}]},
      {"n":"Two flipped edges","a":[{"m":"L R' L' R U' R U R'"}]}]}]},
  {"id":"Skewb-L5C","n":"L5C","puzzle":"Skewb","alt":true,"g":[
    {"n":"Three centres","c":[
      {"n":"U Perm","h":"Other cases with three centres: first a set-up move.","a":[{"m":"L B' U' R y x L B' U' R","end":"x' y'"},{"m":"y z R' L' R L U' B' R B","end":"x y"}]}]},
    {"n":"Four centres","c":[
      {"n":"Z Perm","h":"Other cases with four centres: first a set-up move.","a":[{"m":"R L' U' L U L R L' R"}]},
      {"n":"H Perm","h":"Other cases with four centres: first a set-up move.","a":[{"m":"x' R U' L U' R' L U' L","end":"x'"}]}]},
    {"n":"Five centres","c":[
      {"n":"X Perm 1","a":[{"m":"R U' L R L R' L U' R' U'"}]},
      {"n":"X Perm 2","a":[{"m":"z' x L R L R' L U' R' U' R U'","end":"x y'"}]},
      {"n":"Swirl Perm 1","a":[{"m":"z' x U' L R L R' L U' R' U' R","end":"x y'"}]},
      {"n":"Swirl Perm 2","a":[{"m":"y z' L U' R' U' R U' L R L R'","end":"x' y"}]},
      {"n":"Wat Perm 1","a":[{"m":"z' R L R' L U' R' U' R U' L","end":"z'"}]},
      {"n":"Wat Perm 2","a":[{"m":"x' L R' L U' R' U' R U' L R","end":"x'"}]}]}]}
);

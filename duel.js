// "Challenge a friend": the links. No account and no server, so everything a challenge needs travels inside the link.
//   a challenge:  #duel?p=<puzzle>&s=<scramble>&t=<time in ms>&id=<random id>[&n=<first name>]
//   the result:   #duel?r=<id of the challenge>&p=<puzzle>&s=<scramble>&t=<challenger's ms>&f=<friend's ms, or dnf>[&n=<friend's first name>]
//   old links:    #duel=<scramble seed>-<time in ms> (a 3x3 challenge; the app makes the scramble from the seed). They still open.
// The first name is optional (typed by the user). Nothing else about the person is in a link.
(function (root) {
  const PUZ = ['3x3', '2x2', '4x4', '5x5', '6x6', 'Pyraminx', 'Skewb', 'Megaminx', 'Square-1', 'Clock', '3x3 last layer', '2x2–4x4 relay'];
  const SCR = /^[A-Za-z0-9 '+\-\/(),:.\n–]{1,1500}$/; // the letters scrambles use, on every puzzle
  const cleanName = (v) => String(v || '').replace(/[\u0000-\u001f<>&"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  const time = (v) => (/^\d{1,7}$/.test(String(v)) && +v > 0 && +v <= 36e5 ? +v : null);
  const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  function make(o) { // o: { p, s, t, id, n } for a challenge; { r, p, s, t, f, n } for a result. Returns the part after the address: '#duel?…'
    const q = new URLSearchParams();
    if (o.r) q.set('r', o.r);
    q.set('p', o.p); q.set('s', o.s); q.set('t', String(Math.round(o.t)));
    if (o.r) q.set('f', o.f === 'dnf' ? 'dnf' : String(Math.round(o.f)));
    else q.set('id', o.id);
    const n = cleanName(o.n);
    if (n) q.set('n', n);
    return '#duel?' + q.toString();
  }
  function read(hash) { // null: not a challenge link at all; { bad: true }: one that cannot be read
    hash = String(hash || '');
    const old = /^#duel=(\d{1,10})(?:-(\d{1,8}))?$/.exec(hash);
    if (old) return { kind: 'challenge', old: true, seed: parseInt(old[1], 10), p: '3x3', t: old[2] ? time(old[2]) : null, id: 'o' + old[1] + '-' + (old[2] || '0'), n: '' };
    if (/^#duel=/.test(hash)) return { bad: true };
    if (!/^#duel\?/.test(hash)) return null;
    let q;
    try { q = new URLSearchParams(hash.slice(6)); } catch (e) { return { bad: true }; }
    const p = q.get('p'), s = (q.get('s') || '').replace(/\r/g, ''), t = time(q.get('t')), n = cleanName(q.get('n'));
    if (!PUZ.includes(p) || !SCR.test(s) || !t) return { bad: true };
    const id = /^[a-z0-9-]{4,24}$/.test(q.get('r') || q.get('id') || '') ? q.get('r') || q.get('id') : null;
    if (!id) return { bad: true };
    if (q.get('r')) {
      const f = q.get('f') === 'dnf' ? 'dnf' : time(q.get('f'));
      if (!f) return { bad: true };
      return { kind: 'result', id, p, s, t, f, n };
    }
    return { kind: 'challenge', id, p, s, t, n };
  }
  // who won: 'won', 'lost' or 'tie', seen by the one with the time a (b: the other time; 'dnf' never wins)
  const outcome = (a, b) => (a === 'dnf' && b === 'dnf' ? 'tie' : a === 'dnf' ? 'lost' : b === 'dnf' ? 'won' : a < b ? 'won' : a > b ? 'lost' : 'tie');
  root.Duel = { make, read, outcome, newId, cleanName, PUZ };
})(typeof window !== 'undefined' ? window : globalThis);

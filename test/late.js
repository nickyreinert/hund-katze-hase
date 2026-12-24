// Checks the rules from level 61 on: chain letters, trial CDs, ad windows, ISDN, heat pipes, the last boss. Usage: node test/late.js
import * as E from '../js/engine.js';
import { build, newTileAt, isBonus, isBoss, bonusKind } from '../js/levels.js';
import assert from 'node:assert';

const { FROM, W, N, MAIL, CD } = E, PICK = E.TOOLS[0];
const quiet = S => { S.grid = S.grid.map((c, i) => ({ id: c.id, t: i % 2 + (i / W | 0) % 2 * 2 })); return S; };   // board without matches
const bare = (n, change = {}) => quiet({ ...build(n, 5, []), dir: 'down', back: undefined, flip: false, spark: 0, wild: 0, cable: undefined, mail: 0, popups: undefined, isdn: 0, pipe: undefined, floor: Array(N).fill(0), goals: [{ k: 'collect', t: 0, have: 0, need: 99 }], heat: 50, energy: 20, ...change });
const step = (turn, k) => turn.steps.find(q => q.k === k);
const pair = [58, 59];   // swapping these two makes a match of three in the lowest row
const ready = S => { for (const i of [56, 57, 59]) S.grid[i].t = E.BAT; S.grid[60].t = 0; return S; };

// Calendar: every new thing comes alone, never more than two hazards and one helper
const parts = S => ({ hazards: [S.flip, S.spark, S.grid.some(c => c?.lock), S.mail, S.popups].filter(Boolean).length, helpers: [S.cable, S.grid.some(c => c?.t === CD), S.isdn, S.pipe].filter(Boolean).length });
for (let n = 1; n <= 140; n++) for (let seed = 0; seed < 30; seed++) {
  const S = build(n, seed, []), { hazards, helpers } = parts(S), calm = !!newTileAt(n), first = n >= FROM.mail && Object.values(FROM).includes(n);
  for (const [k, on] of [['mail', S.mail], ['popup', S.popups], ['isdn', S.isdn], ['pipe', S.pipe], ['trial', S.grid.some(c => c?.t === CD)]]) {
    if (n < FROM[k]) assert(!on, `${k} too early in level ${n}`);
    if (n === FROM[k]) assert(on, `${k} missing in level ${n}`);
  }
  if (n >= FROM.mail && !isBonus(n)) assert(hazards <= 2 && helpers <= 1 && (!first || hazards + helpers === (calm ? 0 : 1)), `level ${n} seed ${seed}: ${hazards} hazards, ${helpers} helpers`);
  if (S.mail) assert(!S.flip && !S.back && !E.tray(S).some(i => S.grid[i].t === MAIL), 'letters start away from the tray');
  if (S.pipe) assert(new Set(S.pipe.cells).size === E.PIPE && S.pipe.cells.every((c, i, l) => !i || E.adjacent(c, l[i - 1])), 'pipe is one tube');
  if (!isBonus(n)) assert(E.moves(S).length && !E.won(S) && !E.groups(S.grid).length, 'playable');
}
assert.deepEqual([7, 17, 27, 37, 47, 57, 67, 77, 87, 97, 107, 117, 127].map(bonusKind), ['bonus', 'bonus', 'puzzle', 'defrag', 'bonus', 'scan', 'chain', 'bonus', 'puzzle', 'defrag', 'scan', 'chain', 'bonus']);

// Three letters in a line are delivered from anywhere, and a swap may bring them together
{
  const S = bare(FROM.mail, { mail: 1 }), put = (S, ...cells) => ({ ...S, grid: S.grid.map((c, i) => cells.includes(i) ? { id: 900 + i, t: MAIL } : c) });
  for (const from of [put(S, 16, 17, 26), put(S, 16, 17, 26, 19)]) {
    const n = from.grid.filter(c => c.t === MAIL).length;
    assert(E.legal(from, 18, 26));
    const turn = E.move(from, 18, 26), first = step(turn, 'clear');
    assert.equal(first.gone.filter(g => g.t === MAIL).length, n);
    assert.equal(first.cool, n * E.MAIL_COOL, 'each one cools');
    assert(!turn.S.grid.some(c => c.t === MAIL || c.s), 'no special tile comes out of it');
  }
  assert(!E.legal(put(S, 16, 26), 18, 26), 'two are not enough');
  assert.deepEqual(E.groups([MAIL, E.TEE, MAIL, MAIL].map(t => ({ t }))), [], 'the ball does not stand in for a letter');
}
// Chain letters
{
  const S = bare(FROM.mail, { mail: 1 });
  S.grid[48] = { id: 900, t: MAIL };
  const sent = E.use(S, PICK, 56);
  assert(!sent.S.grid.some(c => c.id === 900) && step(sent, 'clear').S.grid[48].id === 900, 'a letter that reaches the tray is delivered');
  assert(sent.S.heat <= 50 - E.MAIL_COOL, 'and cools');
  const torn = E.use({ ...S, heat: 50 }, PICK, 48);
  assert(!torn.S.grid.some(c => c.t === MAIL) && step(torn, 'clear').S.heat === 50, 'a letter removed before gives nothing');
  const near = bare(FROM.mail, { mail: 1 });
  near.grid[20] = { id: 900, t: MAIL }; near.grid[29].s = 'bomb';
  assert(E.use(near, PICK, 29).S.grid.some(c => c.t === MAIL), 'a blast does not remove it');
  const T = ready(bare(FROM.mail, { mail: 1, moves: E.COPY - 1 }));
  T.grid[3] = { id: 901, t: MAIL };
  assert.equal(E.move(T, ...pair).S.grid.filter(c => c.t === MAIL).length, 2, 'it copies itself');
  assert.equal(E.move({ ...T, moves: 1 }, ...pair).S.grid.filter(c => c.t === MAIL).length, 1);
}
// Trial CD
{
  const S = bare(FROM.trial);
  S.grid[20] = { id: 900, t: CD };
  assert(E.legal(S, 20, 21), 'a CD can be swapped with any neighbour');
  const on = E.move(S, 20, 21).S;
  assert.equal(E.trialLeft(on), E.TRIAL);
  const three = trial => step(E.move(ready(bare(FROM.trial, { moves: 7, trial })), ...pair), 'clear').S.grid.filter(c => c?.s).length;
  assert.deepEqual([three(0), three(8), three(7)], [0, 1, 0], 'matches of three leave a read head until the trial is over');
}
// Ad windows
{
  const S = bare(FROM.popup, { popups: [0] });
  S.grid[1].s = 'row';
  assert(!E.legal(S, 1, 2) && !E.legal(S, 9, 10) && E.legal({ ...S, popups: [] }, 1, 2), 'tiles below a window cannot be swapped');
  assert.equal(E.use(S, PICK, 11).S.popups.length, 1);
  assert.equal(E.use(S, PICK, 10).S.popups.length, 0, 'clearing next to it closes it');
  const bang = bare(FROM.popup, { popups: [0] });
  bang.grid[10].s = 'row';
  assert.equal(step(E.use(bang, PICK, 10), 'clear').gone.some(g => g.i === 9), false, 'blasts do not reach the tiles below');
  assert.equal(E.move(ready(bare(FROM.popup, { popups: [46], moves: E.POPUP - 1 })), ...pair).S.popups.length, 2, 'an open window opens another one');
  assert.equal(E.move(ready(bare(FROM.popup, { popups: [], moves: E.POPUP - 1 })), ...pair).S.popups.length, 0, 'none open, none new');
}
// ISDN
{
  const S = bare(FROM.isdn, { isdn: 1, energy: 10 });
  S.grid[33].s = 'row';
  const both = E.use(S, PICK, 33);
  assert(step(both, 'bundle') && both.S.heat <= 50 - E.BUNDLE_COOL, 'a read head reaches both channels');
  assert(!step(E.use(bare(FROM.isdn, { isdn: 1 }), PICK, 0), 'bundle'));
}
// Heat pipe
{
  const pipe = { cells: [0, 1, 2, 3, 4, 5], open: [0, 1, 2, 3, 4] };
  const S = bare(FROM.pipe, { pipe, rng: 1 });   // new tiles that make no match
  assert(step(E.use(S, PICK, 5), 'flush'), 'the last piece opens the pipe');
  assert.equal(step(E.use(S, PICK, 5), 'flush').S.heat, 50 - E.PIPE_COOL);
  assert(!step(E.use(S, PICK, 4), 'flush') && E.use(bare(FROM.pipe, { pipe: { ...pipe, open: [] } }), PICK, 3).S.pipe.open.includes(3), 'pieces stay open');
}
// The last boss: three parts, none can be skipped, only the last one can be won
for (let seed = 0; seed < 40; seed++) {
  let S = build(FROM.finale, seed, []), seen = [0];
  for (let k = 0; k < 400 && !E.won(S); k++) {
    const before = E.phase(S), turn = E.move({ ...S, heat: 0 }, ...E.moves(S)[k % E.moves(S).length]);
    S = turn.S;
    if (E.phase(S) !== before) { seen.push(E.phase(S)); assert(step(turn, 'phase') && !E.won(S), 'announced'); assert.deepEqual(S.boss.acts, E.FINALE[E.phase(S)].acts); }
    assert.equal(S.grid.filter(Boolean).length, N);
  }
  assert.deepEqual([E.won(S), ...seen], [true, 0, 1, 2]);
}
{
  const S = { ...build(FROM.finale, 1, []), heat: 99 };
  S.grid[20] = { id: 900, t: E.MAGNET }; S.grid[21] = { id: 901, t: E.MAGNET };
  S.boss.hp = S.boss.max * 2 / 3 + 1;
  const all = E.move(S, 20, 21).S;
  assert(E.phase(all) === 1 && !E.crashed(all) && all.popups.length === 2, 'even a huge blast only leads to the next part, and the heat drops');
  assert(!build(110, 1, []).boss.finale);
}
// A board full of viruses is no dead end
{
  const S = bare(95, { popups: [0, 20] });
  S.grid = S.grid.map((c, i) => i < 60 ? { id: c.id, t: E.VIRUS } : c); S.grid[63].s = 'bomb';
  assert(E.moves(E.use({ ...S, target: 0 }, PICK, 63).S).length, 'there is always a move');
}
// Games saved before these rules existed go on
{
  const { finale, ...boss } = build(FROM.finale, 3, []).boss, S = { ...build(FROM.finale, 3, []), boss: { ...boss, hp: 1 }, mail: undefined };
  assert(E.won(E.move(S, ...E.moves(S)[0]).S), 'an old boss is beaten as before');
}
console.log('Letters, trial CDs, ad windows, ISDN, heat pipes and the last boss work.');

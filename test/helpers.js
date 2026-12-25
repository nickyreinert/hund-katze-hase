// The late helpers: rewind and the AI with its three programs. Usage: node test/helpers.js
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { build } from '../js/levels.js';
import { derive, history, fromCode } from '../js/progress.js';
import { STAGES, strong } from '../js/workshop.js';
import { AI, FULL, PROGRAMS, charge, hasAI, mess, program, ready } from '../js/ai.js';
import { LENGTH, REWIND_FROM, hasRewind, onTape, rewind, taped } from '../js/rewind.js';

const ALL = STAGES.map(q => q[0].id), json = S => JSON.parse(JSON.stringify(S));
const level = (n, seed) => build(n, seed, derive(history(n, true, seed)).cards, ALL);
const play = S => onTape(S, E.move(S, ...strong(S).m).S), over = S => E.won(S) || E.crashed(S);
const bare = ({ tape, rewound, used, ...S }) => json(S);

// ---------- Rewind ----------
assert(!hasRewind(level(REWIND_FROM - 1, 1)) && hasRewind(level(REWIND_FROM, 1)));
assert.equal(onTape(level(20, 1), play(level(20, 1))).tape, undefined, 'no tape before the tape drive is found');
let longest = 0;
for (const n of [48, 49, 51, 61, 66, 71, 76, 81, 90, 91, 100]) for (let seed = 1; seed <= 6; seed++) {
  let S = level(n, seed);
  const seen = [S];
  assert.equal(taped(S), 0);
  for (let k = 0; k < 5 && !over(S); k++) seen.push(S = json(play(S)));   // json: as after a reload
  if (over(S)) continue;
  longest = Math.max(longest, JSON.stringify(S.tape).length);
  assert.equal(taped(S), LENGTH);
  const { S: back, steps } = rewind(S);
  assert.deepEqual(bare(back), bare(seen.at(-1 - LENGTH)), `level ${n}: board, heat, goals, boss and random numbers are back`);
  assert.deepEqual([back.rewound, back.tape, taped(back), steps.length, steps.at(-1).k], [1, undefined, 0, LENGTH + 1, 'end']);
  assert.deepEqual(bare(E.move(back, ...strong(back).m).S), bare(E.move(seen.at(-1 - LENGTH), ...strong(seen.at(-1 - LENGTH)).m).S), 'the same move has the same result again');
  assert.equal(taped(onTape(back, play(back))), 0, 'once per level');
}
assert(longest < 5000, `the tape stays small: ${longest}`);
{   // a tool is taken back together with the move before it, one before the first move stays
  const S = { ...level(60, 3), energy: 20, heat: 50 }, spray = E.TOOLS[2], cooled = onTape(S, E.use(S, spray).S), moved = play(cooled), again = onTape(moved, E.use({ ...moved, energy: 20 }, spray).S);
  assert.deepEqual([taped(cooled), taped(moved), taped(again)], [0, 1, 1]);
  assert.deepEqual(bare(rewind(again).S), bare(cooled));
}

// ---------- AI ----------
for (const bad of [{}, { chips: FULL - 1 }, { chips: FULL, mind: 1 }, { chips: FULL, built: ALL.filter(id => id !== AI.id) }]) assert(!ready({ ...level(94, 1), ...bad }));
assert(ready({ ...level(94, 1), chips: FULL }) && charge({ chips: 500 }) === FULL && !hasAI(build(97, 1, [], ALL)));
for (const { id } of PROGRAMS) for (const n of [82, 86, 88, 90, 92, 94, 96, 99, 100, 130]) for (let seed = 1; seed <= 5; seed++) {
  let S = level(n, seed);
  for (let k = 0; k < 2 && !over(S); k++) S = play(S);
  if (over(S)) continue;
  S = { ...S, chips: FULL, heat: 60 };
  const before = json(S), { S: after, steps } = program(S, id), kinds = steps.map(q => q.k), at = `${id} ${n}/${seed}`;
  assert.deepEqual(json(S), before, 'the old state is not touched');
  assert.deepEqual(json(program(before, id).S), json(after), 'the same board gives the same result, also after a reload');
  assert.deepEqual([after.mind, after.used, ready(after), kinds[0], kinds.at(-1)], [1, S.used + 1, false, 'mind', 'end'], at);
  assert.equal(new Set(after.grid.map(c => c.id)).size, 64, at);
  assert(!E.groups(after.grid).length && (E.won(after) || E.moves(after).length), `${at}: a tidy board with a move left`);
  // It is one move: five steps, but one turn for the boss.
  assert.equal(after.moves - S.moves, id === 'build' ? 0 : 1, at);
  assert(kinds.filter(k => ['boss', 'stagger', 'phase'].includes(k)).length <= 1, at);
  if (S.boss && !kinds.includes('boss') && !kinds.includes('phase')) assert(after.boss.plan.in >= S.boss.plan.in - 1, `${at}: the boss counts down by one`);
  if (S.boss?.finale) assert(E.phase(after) - E.phase(S) <= 1, `${at}: one part of the last boss at most`);
  if (id === 'chain') assert(kinds.filter(k => k === 'surge').length <= 6 && (kinds.includes('boss') || after.heat <= 60), `${at}: no heat of its own`);
  if (id === 'clean') {
    const swept = steps.find(q => q.k === 'sweep').S;
    assert(!mess(swept).some(i => swept.grid[i].t !== E.VIRUS) && !swept.popups?.length && !swept.floor.some(Boolean), at);
  }
  if (id === 'build') {
    const pairs = steps.filter(q => q.k === 'build').map(q => q.cells);
    assert(pairs.length && pairs.every(([a, b]) => E.legal(after, a, b)), `${at}: every pair can be swapped`);
    assert.deepEqual([E.lasts(after, 'still'), after.heat, E.heatPerMove(after)], [E.lasts(S, 'still') + 2, 60, 0], at);
  }
}
{   // abilities in stock are still there after a program
  const S = { ...level(94, 2), chips: FULL }; S.twice = S.moves + 1;
  assert.equal(E.lasts(program(S, 'chain').S, 'twice'), E.lasts(S, 'twice'));
}

// ---------- Save codes ----------
const load = log => fromCode('PFOTEN1.' + btoa(JSON.stringify([7, log, 2, 5, []])));
for (const met of ['rewind', 'mind']) assert.deepEqual(load([{ win: 1 }, { met }]).game.log, [{ win: 1 }, { met }]);
for (const met of ['robot', 'chain', '', 1, null, ['rewind'], { rewind: 1 }]) assert.equal(load([{ win: 1 }, { met }]), null);
assert.deepEqual(derive(load(ALL.map(build => ({ build }))).game.log).built, ALL);
for (const ids of [[...ALL.slice(0, -2), 'mind'], [...ALL, 'mind'], ['mind']]) assert.equal(load(ids.map(build => ({ build }))), null);
console.log(`Rewind (tape up to ${longest} characters) and all programs of the AI: ok`);

// Relief: each crash in a level cools the next try by at least 1°, up to a limit. Winning resets it.
{
  const { begin } = await import('../js/replay.js'), { history } = await import('../js/progress.js'), log = history(34, false, 7);
  const heat = [0, 1, 2, 6, 9].map(n => begin(7, [...log, ...Array(n).fill({ crash: 1 })]).heatStep);
  if (!(heat[0] > heat[1] && heat[1] > heat[2] && heat[2] > heat[3] && heat[3] === heat[4])) throw Error(`relief: ${heat}`);
  // The settings turn it off or change how much it helps
  const at = (n, relief) => begin(7, [...log, ...Array(n).fill({ crash: 1 })], undefined, undefined, relief).heatStep;
  if (at(3, 0) !== at(0, 0) || !(at(3, 0.3) < at(3, 0.15) && at(3, 0.15) < at(3, 0.05))) throw Error('relief from the settings');
}

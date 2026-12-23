// Achievements, save codes and closing scene. Usage: node test/awards.js
import assert from 'node:assert/strict';
import { AWARDS } from '../js/awards.js';
import { card } from '../js/cards.js';
import { build } from '../js/levels.js';
import { FROM, use, move, moves, won, TOOLS, PAIRS } from '../js/engine.js';
import { WARES, CHARGE, refused } from '../js/map.js';
import { begin } from '../js/replay.js';
import { BACKUPS, derive, fallBack, history, played, toCode, fromCode, FINAL } from '../js/progress.js';

const wins = n => Array.from({ length: n }, () => ({ win: 10 }));
const got = (s, steps = [], log = []) => AWARDS.filter(a => a.test({ s, steps, won: !!s && won(s), p: derive(log), log })).map(a => a.id);
const level = (n, change = {}) => ({ ...build(n, 5, []), goals: [], ...change });
const has = (list, ...ids) => ids.forEach(id => assert(list.includes(id), `${id} missing in ${list}`));
const not = (list, ...ids) => ids.forEach(id => assert(!list.includes(id), `${id} must not be earned`));

assert.equal(new Set(AWARDS.map(a => a.id)).size, AWARDS.length);
assert.deepEqual(got(null), []);

// Moves
const clear = (chain, amount, t = 0, made = []) => ({ k: 'clear', chain, made, gone: Array(amount).fill({ i: 0, t }) });
has(got(null, [clear(1, 4, 0, [3])]), 'spark');
has(got(null, [clear(4, 3)]), 'steps'); not(got(null, [clear(3, 3)]), 'steps');
has(got(null, [clear(8, 3)]), 'slide');
has(got(null, [clear(1, 30), clear(2, 30)]), 'sweep'); not(got(null, [clear(1, 59)]), 'sweep');
has(got(null, [clear(1, 4, 'v')]), 'virus'); not(got(null, [clear(1, 3, 'v')]), 'virus');
{
  const s = build(20, 5, []);
  s.grid[0] = { id: 900, t: 0, s: 'row' }; s.grid[1] = { id: 901, t: 'm' };
  has(got(null, move(s, 0, 1).steps), 'pair');
  s.grid[1] = { id: 901, t: 1 };
  not(got(null, move(s, 0, 1).steps), 'pair');
}

// Cleared levels
not(got(build(12, 5, [])), 'breeze');
has(got(level(12, { heat: 5 })), 'breeze'); not(got(level(2)), 'breeze'); not(got(level(12, { heat: 10 })), 'breeze');
has(got(level(12, { heat: 95 })), 'close'); not(got(level(12, { heat: 89 })), 'close');
has(got(level(31, { heat: 19 })), 'chill'); not(got(level(30, { heat: 5 })), 'chill'); not(got(level(37)), 'chill');
has(got(level(FROM.flip)), 'dizzy');
has(got(level(7)), 'stack');
has(got(level(10)), 'boss', 'hands');
{
  const s = build(10, 5, []); s.energy = 20;
  const after = use(s, TOOLS.find(t => t.id === 'spray')).S;
  not(got({ ...after, goals: [] }), 'hands');
  has(got({ ...move(s, ...moves(s)[0]).S, goals: [] }), 'hands');
  const { used, ...old } = s;   // level saved before tools were counted
  not(got({ ...old, goals: [] }), 'hands');
}

// Progress
has(got(null, [], wins(10)), 'boss'); not(got(null, [], wins(9)), 'boss');
has(got(null, [], wins(20)), 'steady'); not(got(null, [], [...wins(10), { crash: 1 }, ...wins(19)]), 'steady');
has(got(null, [], wins(99)), 'hundred'); not(got(null, [], wins(98)), 'hundred');
for (const ids of Object.values(PAIRS)) {
  const full = ids.flatMap(id => Array(card(id).max).fill({ card: id }));
  has(got(null, [], full), 'match'); not(got(null, [], full.slice(1)), 'match');
}

// A game started from a later level: the given part earns nothing and shows no closing scene
{
  const given = [...wins(FINAL)], log = [{ start: given.length }, ...given];
  assert.deepEqual([derive(log).level, derive(log).ending, played(log).length], [FINAL + 1, false, 0]);
  not(got(null, [], played(log)), 'steady', 'match');
  const from96 = [{ start: 95 }, ...wins(95)];
  assert.deepEqual([derive([...from96, ...wins(5)]).ending, derive(fallBack([...from96, { crash: 1 }])).level], [true, 96]);
}

// All hearts gone: they come back, the level, stickers and stars stay
{
  const crash = { crash: 1 }, log = [...Array.from({ length: 6 }, () => ({ win: 100 })), { card: 'joy' }, ...Array(BACKUPS).fill(crash)], a = derive(log), b = derive([...log, { rested: 1 }]);
  assert.deepEqual([a.backups, b.backups, b.level, b.score, b.cards, b.choosing], [0, BACKUPS, 7, 600, ['joy'], false]);
  assert(fromCode(toCode({ game: { seed: 1, log: [...log, { rested: 1 }] }, best: { level: 7, score: 600 }, awards: [] })), 'a save code can hold it');
}
// Falling back to the save point keeps the number of crashes
{
  const crash = { crash: 1 }, lost = Array(BACKUPS).fill(crash);
  let log = fallBack([...wins(5), { skip: 1 }, ...wins(1), ...lost]);
  assert.deepEqual([derive(log).level, derive(log).backups, derive(log).allCrashes, derive(log).choosing], [6, BACKUPS, BACKUPS, false]);
  log = fallBack([...log, ...lost]);
  assert.deepEqual([derive(log).level, derive(log).allCrashes, log.length], [6, 2 * BACKUPS, 6]);
  assert.equal(derive(fallBack([...wins(10), { card: 'fan' }, crash])).choosing, true);
}

// Closing scene: after level 100, until it was marked as shown, also after falling back to that save point
{
  const log = history(FINAL, true, 3);
  assert.equal(derive(log).ending, false);
  log.push({ win: 1 });
  assert.equal(derive(log).ending, true);
  log.at(-1).end = 1;
  assert.deepEqual([derive(log).ending, derive(log).choosing], [false, true]);
  assert.equal(derive(fallBack([...log, { card: 'fan' }, { crash: 1 }])).ending, false);
}

// Save codes
{
  const code = v => 'PFOTEN1.' + btoa(JSON.stringify(v)), log = [{ win: 5, prize: 1, end: 1 }, { card: 'fan', out: 'sink' }, { skip: 1 }, { crash: 1 }, { lost: 3 }, { buy: 900 }];
  const save = { game: { seed: 7, log, run: null }, best: { level: 2, score: 5 }, awards: ['spark', 'boss'] };
  assert.deepEqual(fromCode(toCode(save)), save);
  assert.deepEqual(fromCode(code([7, log, 2, 5])).awards, []);   // code from before achievements
  for (const bad of [['x'], ['<img>'], [1], [null], 'spark', { 0: 'spark' }, 5, null, ['constructor']]) assert.equal(fromCode(code([7, log, 2, 5, bad])), null, JSON.stringify(bad));
  for (const e of [{}, null, 'win', { lost: '3' }, { lost: -1 }, { skip: 1, win: '<img>' }, { end: 1 }, { buy: 0 }, { start: '1' }, { win: 1, end: '<b>' }, { win: 1, x: 1 }, { win: 1, constructor: 1 }, { card: 'nope' }]) assert.equal(fromCode(code([7, [e], 2, 5])), null, JSON.stringify(e));
}
// Learning stars: apart from the score, they change no board and no open choice of a sticker, and buy only what is used up.
{
  const p = log => derive(log), base = [...wins(11), { crash: 1 }], stars = [...base, { earn: 25 }];
  assert(p(stars).stars === 25 && p(stars).score === p(base).score && p(stars).level === 12);
  const spent = [...stars, { fee: WARES.fix.fee, fix: 1 }, { fee: WARES.charge.fee, charge: 1 }, { fee: WARES.runner.fee }];
  assert(p(spent).stars === 2 && p(spent).backups === p(base).backups + 1 && p(spent).charged && p(spent).cards.length === 0);
  assert.equal(derive([{ win: 1 }, { win: 1 }, { win: 1 }, { win: 1 }, { earn: 3 }]).choosing, derive(wins(4)).choosing);
  assert.deepEqual(begin(7, spent).grid, begin(7, base).grid, 'the same board as without');
  assert.equal(begin(7, spent).energy, begin(7, base).energy + CHARGE);
  assert(!p([...spent, { win: 1 }]).charged, 'the bones are for one level');
  const code = log => fromCode(toCode({ game: { seed: 1, log }, best: { level: 12, score: 1 }, awards: [] }));
  assert.deepEqual(code(spent).game.log, spent);
  for (const bad of [{ earn: 0 }, { earn: -1 }, { fee: 1 }, { fee: WARES.runner.fee, fix: 1 }, { fee: WARES.fix.fee }, { fee: WARES.fix.fee, card: 'fan' }, { fix: 1 }]) assert.equal(code([...base, bad]), null, JSON.stringify(bad));
  assert(!refused('fix', p(base)) && refused('fix', p(wins(11))) && refused('charge', p(wins(3))) && !refused('charge', p(base)) && refused('charge', p(spent)) && refused('runner', p(base), true) && !refused('runner', p(base), false));
}
console.log(`${AWARDS.length} achievements, save codes and closing scene: ok`);

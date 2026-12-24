// Checks the tiles that join later: their worlds, their first levels and every ability. Usage: node test/tiles.js
import * as E from '../js/engine.js';
import { build, kinds, world, newTileAt, isBonus, isBoss, small } from '../js/levels.js';
import { WORLDS } from '../js/worlds.js';
import { derive, fallBack, toCode, fromCode } from '../js/progress.js';
import assert from 'node:assert/strict';
// guide.js draws its pictures when it loads: a stand-in for the canvas is enough here
const pen = new Proxy({}, { get: (_, k) => k === 'getImageData' ? () => ({ data: [] }) : () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen }) };
globalThis.Path2D ??= class {};
const { TILE, strangers, tour } = await import('../js/guide.js');

const { FROM, NEW, KIN, W, N, DISK, CHIP, JOY, TAPE, FAN, BAT, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, TEE, STAMP, MAIL, VIRUS } = E, PICK = E.TOOLS[0];
const FAMILIES = [DISK, CHIP, JOY, TAPE];

// Worlds: at most six kinds, one per family, fans where there is heat, energy where there are tools
for (let n = 1; n <= 160; n++) {
  const list = kinds(n), family = list.map(E.kin);
  assert(list.length <= 6 && new Set(family).size === list.length && FAMILIES.every(t => family.includes(t) || t === CHIP && small(n) && n >= FROM.heat), `level ${n}: ${list}`);
  if (isBonus(n)) { assert.deepEqual(list, FAMILIES); continue; }
  if (n >= FROM.heat) assert(list.includes(FAN), `fans in level ${n}`);
  if (n >= FROM.tools) assert(family.includes(BAT), `energy in level ${n}`);
  for (const [k, t] of Object.entries(NEW)) if (n < FROM[k]) assert(!world(n).includes(t), `${k} too early in level ${n}`);
  for (let seed = 0; seed < 8; seed++) {
    const S = build(n, seed, []);
    assert(E.moves(S).length && !E.groups(S.grid).length && !E.won(S), `level ${n} is playable`);
    assert(S.grid.every(c => typeof c.t !== 'number' || S.types.includes(c.t) || (c.t === TEE && S.wild)), `level ${n} holds only its own tiles`);
    assert(!S.boss || list.includes(S.boss.weak));
  }
}
assert.deepEqual([kinds(4), kinds(5), kinds(10), kinds(11), kinds(15).length], [FAMILIES, [DISK, JOY, TAPE, FAN], [DISK, JOY, TAPE, FAN], [DISK, JOY, TAPE, FAN, BAT], 6], 'four kinds until level 10');
assert.equal(new Set(WORLDS.map((_, i) => kinds(i * 10 + 10) + world(i * 10 + 10))).size, WORLDS.length, 'every world has its own mix');

// First levels: alone, calm, in the world of the table, with an explanation of at most two sentences
for (const [k, t] of Object.entries(NEW)) {
  const n = FROM[k], home = WORLDS[Math.floor((n - 1) / 10)];
  assert(newTileAt(n) === t && Object.values(FROM).filter(v => v === n).length === 1 && !isBonus(n) && !isBoss(n), k);
  assert(home.news.some(q => q.t === t && q.first === n) && home.tiles.includes(t), `${k} lives in ${home.name}`);
  assert(TILE[t].split(/[.!?](?: |$)/).filter(q => q.length > 20).length <= 2 && !tour({ level: n }).length, k);
  for (let seed = 0; seed < 20; seed++) {
    const S = build(n, seed, []);
    assert(S.grid.some(c => c.t === t) && S.goals.every(g => g.k === 'collect') && !S.flip && !S.spark && !S.cable && S.dir === 'down' && !S.grid.some(c => c.lock), k);
    assert(t === LASER || t === TEE || S.goals.some(g => g.t === t), `${k} is wanted`);
    assert(strangers(S, []).includes(t) && strangers(S, []).length <= 2 && !strangers(S, Object.values(NEW)).length);
  }
}
assert(Math.max(...Object.entries(NEW).filter(([k]) => k !== 'ram').map(([k]) => FROM[k])) >= 70, 'something new until level 75');

// Board without matches. put: { cell: tile }
const bare = (change = {}, put = {}) => {
  const S = { ...build(60, 5, []), types: [0, 1, 2, 3, 4, 5], wild: 0, dir: 'down', back: undefined, flip: false, spark: 0, cable: undefined, boss: null, floor: Array(N).fill(0), goals: [{ k: 'collect', t: 0, have: 0, need: 99 }], heat: 50, energy: 5, ...change };
  S.grid = S.grid.map((c, i) => ({ id: c.id, t: i % 2 + (i / W | 0) % 2 * 2 }));
  for (const i in put) S.grid[i] = { id: S.grid[i].id, ...(put[i].t === undefined ? { t: put[i] } : put[i]) };
  return S;
};
// Three of kind t in the lowest row at 56, 57, 58: the third comes from above, where tile up was swapped away.
const line = (t, change, put) => { const S = bare(change, { 56: t, 57: t, 50: t, 58: 0, ...put }); assert(E.legal(S, 50, 58)); return E.move(S, 50, 58); };
const clear = turn => turn.steps.find(q => q.k === 'clear'), did = (turn, t) => clear(turn).did.find(d => d.t === t);

// T-pieces
{
  const g = (...row) => E.groups(row.map(t => ({ t }))).map(q => [q.t, q.cells.join('')]);
  assert.deepEqual(g(1, TEE, 1, 0, 0, 2, 0, 0), [[1, '012']]);
  assert.deepEqual(g(1, 1, TEE, 0, 0, 2, 0, 1), [[1, '012'], [0, '234']]);
  assert.deepEqual(g(TEE, TEE, 1, 0, 2, 0, 2, 0), [[1, '012']]);
  assert.deepEqual(g(1, TEE, 0, 2, 0, 1, 0, 1), []);
  assert.deepEqual(g(1, TEE, 1, 1, 1, 0, 2, 0), [[1, '01234']]);
  const S = bare({}, { 56: DISK, 57: TEE, 58: 1, 50: DISK });
  assert.equal(E.move(S, 50, 58).S.goals[0].have >= 3, true, 'it counts as the kind of its line');
}
// Mouse: free swaps
{
  const S = line(MOUSE).S, pair = [0, 1];
  assert.equal(S.free, 1);
  const free = bare({ free: 1 });
  assert(!E.legal(free, ...pair) && E.canSlide(free, ...pair) && !E.canSlide({ ...free, free: 0 }, ...pair) && !E.canSlide(free, 0, 2));
  const after = E.slide(free, ...pair).S;
  assert.deepEqual([after.free, after.heat, after.moves, after.grid[0].t, after.grid[1].t], [0, 50, free.moves, 1, 0]);
  assert(!E.canSlide(bare({ free: 1 }, { 0: { t: 0, lock: 1 } }), 0, 1) && !E.canSlide(bare({ free: 1, popups: [0] }), 0, 1), 'locked and covered tiles stay');
  assert.equal(line(MOUSE, { free: E.MAX_FREE }).S.free, E.MAX_FREE);
}
// Modem: the other side of the same row
{
  const turn = line(MODEM);
  assert.deepEqual(did(turn, MODEM).cells, [63, 62, 61]);
  assert([61, 62, 63].every(i => clear(turn).gone.some(g => g.i === i)));
  assert(!clear(line(MODEM, { mail: 1, dir: 'up' }, { 62: { t: MAIL } })).gone.some(g => g.i === 62), 'letters stay');
}
// Printer: copies the tile it was swapped with, only by hand
{
  const turn = line(PRINTER, {}, { 58: FAN }), { cells } = did(turn, PRINTER);
  assert.equal(cells.length, E.PRINTS);
  assert(cells.every(i => clear(turn).S.grid[i].t === FAN));
  assert.equal(did(line(PRINTER, {}, { 58: { t: 0, s: 'row' } }), PRINTER)?.cells.length || 0, 0, 'special tiles cannot be copied');
}
// Monitor: dark, then warm, then a blast
{
  const S = clear(line(MONITOR)).S;
  assert.deepEqual(S.grid.filter(c => c?.full).map(c => c.t), [MONITOR]);
  const bang = clear(line(MONITOR, {}, { 56: { t: MONITOR, full: 1 } })).S;
  assert.deepEqual([bang.grid.filter(c => c?.full).length, bang.grid.filter(c => c?.s === 'bomb').length], [0, 1]);
}
// Pager and memory: only for the next move
{
  const calm = line(PAGER).S;
  assert.deepEqual([E.lasts(calm, 'still'), E.heatPerMove(calm), E.heatPerMove({ ...calm, moves: calm.moves + 1 }) > 0], [1, 0, true]);
  const boss = { hp: 500, max: 500, rank: 3, weak: BAT, name: 'x', acts: ['heat'], plan: { act: 'heat', in: 1 } };
  const go = still => line(DISK, { moves: 4, still, boss, goals: [{ k: 'boss' }] });
  assert.deepEqual([go(5), go(4)].map(q => q.steps.some(s => s.k === 'boss')), [false, true], 'nobody attacks');
  const have = twice => clear(line(DISK, { moves: 4, twice })).S.goals[0].have;
  assert.deepEqual([have(5), have(4)], [6, 3]);
  assert.equal(E.lasts(line(RAM).S, 'twice'), 1);
  assert.equal(clear(line(FAN, { moves: 4, twice: 5, heatStep: 0 })).S.heat, 50 - 12);
}
// Laser: charges next to clears, gives what it holds
{
  const near = clear(line(DISK, {}, { 48: LASER, 59: { t: LASER, n: 3 }, 0: LASER })).S.grid;
  assert.deepEqual([near[48].n, near[59].n, near[0].n], [1, 3, undefined]);
  const energy = (...n) => clear(line(LASER, {}, { 56: { t: LASER, n: n[0] }, 57: { t: LASER, n: n[1] }, 50: { t: LASER, n: n[2] } })).S.energy;
  assert.deepEqual([energy(0, 0, 0), energy(1, 2, 3)], [5, 11]);
}
// Stamp: one nuisance, letters first
{
  const post = line(STAMP, { mail: 1, heatStep: 0 }, { 3: { t: MAIL }, 5: { t: VIRUS } });
  assert(!clear(post).S.grid.some(c => c?.t === MAIL) && clear(post).S.heat === 50 - E.MAIL_COOL && clear(post).S.grid.some(c => c?.t === VIRUS));
  assert(!clear(line(STAMP, {}, { 5: { t: VIRUS } })).S.grid.some(c => c?.t === VIRUS));
  assert.equal(clear(line(STAMP, { popups: [0] })).S.popups.length, 0);
  assert.equal(clear(line(STAMP, {}, { 5: { t: 1, lock: 2 } })).S.grid[5].lock, 0);
  assert.equal(clear(line(STAMP, {}, { 5: { t: 1, hot: 1 } })).S.grid[5].hot, 0);
  assert.deepEqual(did(line(STAMP), STAMP).cells, []);
}
// Families: workshop and cards count the later tiles too
assert.equal(line(RAM, { chips: 0 }).S.chips >= 3, true);
assert.equal(clear(line(MODEM, { cards: ['tape'] })).S.energy >= 6, true);
// Cards
{
  const S = build(80, 3, ['pad', 'pad', 'himem', 'tees']);
  assert.deepEqual([S.free, E.lasts(S, 'twice')], [2, 1]);
  assert(build(64, 3, ['tees', 'tees']).grid.filter(c => c.t === TEE).length === 2);
}
// Log: a tile is explained once, also after falling back and in save codes
{
  const log = [{ win: 1 }, { win: 1 }, { win: 1 }, { win: 1 }, { win: 1 }, { met: MOUSE }, { win: 1 }];
  assert.deepEqual([derive(log).met, derive(fallBack(log)).met, derive(log).choosing], [[MOUSE], [MOUSE], true]);
  assert.equal(derive([...log.slice(0, 4), { met: MOUSE }]).choosing, true);
  const save = { game: { seed: 1, log, run: null }, best: { level: 7, score: 6 }, awards: [] };
  assert.deepEqual(fromCode(toCode(save)), save);
  for (const met of [0, 99, '7', null]) assert.equal(fromCode(toCode({ ...save, game: { seed: 1, log: [{ met }] } })), null);
}
// A game saved before the new tiles goes on with its own ones
{
  const { free, twice, wild, ...old } = build(14, 3, []);
  old.types = [0, 1, 2, 3, 4, 5]; old.grid = old.grid.map((c, i) => ({ id: c.id, t: [0, 1, 2, 3, 4, 5][(i + (i >> 3) * 2) % 6] }));
  E.settle(old);
  let S = old;
  for (let k = 0; k < 12 && !E.won(S) && E.moves(S).length; k++) S = E.move({ ...S, heat: 0 }, ...E.moves(S)[0]).S;
  assert(S.moves > 0 && S.grid.every(c => c.t < 6 || typeof c.t === 'string') && !E.canSlide(S, 0, 1) && S.heat >= 0);
}
console.log('Worlds, first levels and all abilities of the new tiles work.');

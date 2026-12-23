// The map: every node reachable, no dead end, traces that do not cross, places where they meet, choices, rewards, old saves and save codes. Usage: node test/map.js
import assert from 'node:assert/strict';
import { FROM } from '../js/engine.js';
import { build, isBoss, isBonus, SECTOR } from '../js/levels.js';
import { derive, fallBack, history, toCode, fromCode, BACKUPS } from '../js/progress.js';
import { STAGES, MAX_CHIPS, TYPICAL } from '../js/workshop.js';
import { area, stepAt, single, route, choices, ahead, nodeAt, reward, spoils, deals, trading, KINDS, MAP_FROM, FORK_FROM, MAX_NODES, EXTRA, TRADE } from '../js/map.js';

const SEEDS = 400, wins = n => Array.from({ length: n }, () => ({ win: 10 }));
const kinds = {}, forks = [];
for (let seed = 0; seed < SEEDS; seed++) for (let a = 1; a <= 12; a++) {
  const steps = area(seed, a);
  assert.deepEqual(steps, area(seed, a), 'the same seed gives the same map');
  assert.equal(steps.length, SECTOR);
  steps.forEach((s, i) => {
    assert.equal(s.n, (a - 1) * SECTOR + i + 1);
    const meet = s.n < FORK_FROM || Object.values(FROM).includes(s.n) || isBonus(s.n) || isBoss(s.n), list = s.nodes.map(q => q.kind);
    assert.equal(s.nodes.length === 1, meet, `level ${s.n}`);
    assert(s.nodes.length <= MAX_NODES && new Set(list).size === list.length, 'no kind twice');
    if (!meet) { assert.equal(s.nodes[s.plain].kind, 'normal'); assert(!(s.n % 5 === 0 && list.includes('repair')), 'no repair shop where backups fill up anyway'); forks.push(s.nodes.length); }
    for (const q of s.nodes) { kinds[q.kind] = (kinds[q.kind] || 0) + 1; if (q.kind !== 'mystery') assert.equal(q.tilt, KINDS[q.kind]?.tilt || 0); }
    if (i === SECTOR - 1) return assert.equal(s.nodes[0].kind, 'boss');
    const next = steps[i + 1];
    s.nodes.forEach((_, k) => assert(s.links.some(([p]) => p === k), 'no dead end'));
    next.nodes.forEach((_, k) => assert(s.links.some(([, q]) => q === k), 'every node can be reached'));
    assert(s.links.some(([p, q]) => p === s.plain && q === next.plain), 'the normal nodes are connected');
    for (const [p, q] of s.links) for (const [u, v] of s.links) assert(!(p < u && q > v), 'traces never cross');
    if (s.nodes.length === 3 && next.nodes.length > 1) assert(s.nodes.some((_, k) => s.links.filter(([p]) => p === k).length < next.nodes.length), 'a choice limits the next one');
  });
}
for (const k of Object.keys(KINDS)) assert(kinds[k] > SEEDS, `${k} is not rare`);
assert(!('new' in KINDS) && single(MAP_FROM) && !single(FORK_FROM) && !stepAt(3, FORK_FROM).nodes.some(q => q.kind === 'mystery'));

// Saves without choices: always the normal node. A choice counts only where a trace leads.
for (let seed = 0; seed < SEEDS; seed += 4) {
  const old = history(61, true, seed), way = route(seed, old);
  assert.deepEqual(way, Array.from({ length: 60 }, (_, i) => stepAt(seed, i + 1).plain));
  const log = wins(20);   // walk to level 100 at random, looking at the map before each step
  let S = seed;
  for (let n = 21; n <= 100; n++) {
    const open = choices(seed, log, n), k = open[(S = (S * 16807 + 7) % 2147483647) % open.length];
    assert(open.length && open.every(q => stepAt(seed, n).nodes[q]));
    assert.deepEqual(ahead(seed, n, open).at(-1), [0], 'every way ends at the boss');
    if (!single(n)) log.push({ node: k });
    assert.equal(nodeAt(seed, log, n).seed, stepAt(seed, n).nodes[k].seed);
    log.push({ win: 5 });
    for (let j = 0; j < MAX_NODES; j++) {   // a choice that this map does not allow counts as the normal node
      if (single(n + 1) || n === 100) break;
      const at = route(seed, [...log, { node: j }])[n];
      assert.equal(at, choices(seed, log, n + 1).includes(j) ? j : stepAt(seed, n + 1).plain);
    }
  }
}

// The map keeps its word: goals, hazards and the boss do not change with the board
for (let seed = 0; seed < 60; seed++) for (const n of [6, 11, 14, 22, 36, 48, 59, 64, 79, 85, 90, 99, 100]) for (const q of stepAt(seed, n).nodes) {
  const about = S => [S.goals.map(g => [g.k, g.t, g.need]), S.dir, !!S.back, !!S.flip, !!S.spark, !!S.cable, !!S.mail, !!S.popups, !!S.isdn, !!S.pipe, S.heatStep, S.boss?.acts, S.boss?.weak, S.boss?.name, S.boss?.face];
  assert.deepEqual(about(build(n, 1, [], [], q)), about(build(n, 99, ['fan'], ['sand'], q)), `level ${n}`);
}
{   // harder and easier
  const heat = tilt => build(38, 5, [], [], { seed: 5, tilt }).heatStep, need = tilt => build(38, 5, [], [], { seed: 5, tilt }).goals.find(g => g.k === 'collect')?.need ?? tilt;
  assert(heat(-1) < heat(0) && heat(0) < heat(1) && need(-1) < need(0) && need(0) < need(1));
}

// Rewards
{
  const p = { built: ['sand'] }, all = { built: STAGES.map(q => q[0].id) }, of = (kind, n, q = p) => reward({ kind }, n, q);
  assert.deepEqual([of('normal', 28).cards, of('hot', 28).cards, of('cool', 28).cards, of('normal', 29).cards, of('new', 24).cards, of('bonus', 27).cards], [3, 5, 2, 0, 3, 3]);
  assert.deepEqual([of('hot', 29).extra, of('hot', 29, all).extra, of('hot', 29, all).charge, of('hot', 15).charge], [EXTRA, 0, true, true]);
  const S = { score: 100, level: 29, chips: 30 }, win = kind => spoils({ kind }, S, 1000, p);
  assert.deepEqual([win('normal'), win('cool'), win('repair'), win('hot')], [{ win: 1100, chips: 30 }, { win: 1100, chips: 15 }, { win: 100, chips: 0, fix: 1 }, { win: 1100, chips: 30 + EXTRA }]);
  assert.equal(spoils({ kind: 'hot' }, { ...S, chips: 99 }, 0, p).chips, MAX_CHIPS);
  assert.deepEqual(spoils({ kind: 'mystery', gift: 'cards' }, S, 0, p), { win: 100, chips: 30, prize: 1 });
  assert.equal(spoils({ kind: 'mystery', gift: 'chips' }, S, 0, all).charge, 1);
}
// Backups: a repair shop brings one back, never more than there were
{
  const crash = { crash: 1 }, fixed = { win: 1, fix: 1 };
  assert.deepEqual([derive([...wins(11), crash, crash, fixed]).backups, derive([...wins(11), crash, fixed, fixed]).backups, derive([...wins(11), fixed, crash]).backups], [BACKUPS - 1, BACKUPS, BACKUPS - 1]);
  assert.deepEqual([derive([...wins(11), { win: 1, charge: 1 }]).charged, derive([...wins(11), { win: 1, charge: 1 }, crash]).charged, derive([...wins(11), { win: 1, charge: 1 }, ...wins(1)]).charged], [true, true, false]);
}
// Trader: one deal, only right after his level, paid with points
{
  let seed = 0;
  const way = () => { const log = wins(23), k = stepAt(seed, 24).nodes.findIndex(q => q.kind === 'trader'); return [...log, ...(choices(seed, log, 24).includes(k) ? [{ node: k }] : []), { win: 90000 }]; };
  while (nodeAt(seed, way(), 24).kind !== 'trader') seed++;
  const log = [...way(), { card: 'fan' }], offers = deals(seed, derive(log));
  assert(trading(seed, log) && !trading(seed, wins(24)) && offers.map(d => d.id).join() === 'card,charge');
  for (const more of [{ pay: 5, charge: 1 }, { node: 0 }, { crash: 1 }, { win: 1 }]) assert(!trading(seed, [...log, more]));
  assert(deals(seed, { ...derive(log), level: 30, built: ['sand'] }).some(d => d.chips === TRADE));
  const after = derive([...log, { pay: 500, card: 'fan' }]);
  assert.deepEqual([after.cards, after.score, after.choosing], [['fan', 'fan'], derive(log).score - 500, false]);
  assert.equal(derive([...wins(25), { pay: 5, chips: TRADE }]).chips, derive(wins(25)).chips + TRADE);
}
// Falling back to the save point: the choices after it are open again, the ones before stay
{
  const seed = 9, log = [...wins(20), { node: 0 }, ...wins(5), { card: 'fan' }, { node: 2 }, { crash: 1 }], back = fallBack([...log, { crash: 1 }, { crash: 1 }]);
  assert.deepEqual([derive(log).started, derive(back).level, derive(back).started, back.filter(e => 'node' in e)], [true, 26, false, [{ node: 0 }]]);
  assert.deepEqual(choices(seed, back, 26), choices(seed, wins(25), 26));
}
// Save codes
{
  const code = v => 'PFOTEN1.' + btoa(JSON.stringify(v)), ok = log => fromCode(code([7, log, 2, 5, []]));
  const log = [...wins(10), { node: 2 }, { crash: 1 }, { win: 5, chips: 60, fix: 1, charge: 1, prize: 1 }, { card: 'fan' }, { pay: 900, charge: 1 }, { node: 0 }, { win: 5 }, { pay: 900, card: 'fan' }, ...wins(1), { pay: 9, chips: TRADE }];
  const save = { game: { seed: 7, log, run: null }, best: { level: 2, score: 5 }, awards: [] };
  assert.deepEqual(fromCode(toCode(save)), save);
  assert(ok(history(80, true, 3)));   // from before the map
  const at = e => [...wins(12), ...[e].flat()];
  for (const e of [{ node: 3 }, { node: -1 }, { node: '1' }, { node: 0.5 }, { node: null }, { node: '<img>' }, { node: 1, win: 5 }, { node: 1, kind: 'hot' }, [{ node: 1 }, { node: 1 }], [{ node: 1 }, { crash: 1 }, { node: 0 }],
    { fix: 1 }, { crash: 1, fix: 1 }, { win: 1, fix: 2 }, { charge: 1 }, { win: 1, charge: '1' }, { pay: 5 }, { pay: 0, charge: 1 }, { pay: -5, charge: 1 }, { pay: 5, chips: 100 }, { pay: 5, chips: TRADE, charge: 1 }, { pay: 5, card: 'nope' }, { pay: 5, fix: 1 }, { pay: 5, win: 9 }]) assert.equal(ok(at(e)), null, JSON.stringify(e));
  assert.equal(ok([...wins(5), { node: 0 }]), null, 'no choice before the traces split');
}
console.log(`Map: ${SEEDS} seeds, ${forks.length} steps with a choice, ${(100 * forks.filter(k => k > 2).length / forks.length).toFixed(0)} % with three nodes. Per area: ${Object.entries(kinds).map(([k, v]) => `${k} ${(v / SEEDS / 12).toFixed(1)}`).join(', ')}`);

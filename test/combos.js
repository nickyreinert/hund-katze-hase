// Checks every card combo against the same board without it. Usage: node test/combos.js
import * as E from '../js/engine.js';
import { build, GROWN } from '../js/levels.js';
import { CARDS, COMBOS, comboOf } from '../js/cards.js';
import assert from 'node:assert';

const on = k => ({ cards: E.PAIRS[k] });
const board = (n, cards = []) => build(n, 5, cards);
assert.deepEqual(Object.keys(COMBOS), Object.keys(E.PAIRS));
assert.equal(new Set(Object.values(E.PAIRS).flat()).size, 22);
for (const id of Object.values(E.PAIRS).flat()) assert(CARDS.some(c => c.id === id), id);
for (const k in E.PAIRS) assert(!E.active([E.PAIRS[k][0]], k) && E.active(E.PAIRS[k], k), k);
assert.equal(comboOf('gone', []), undefined);

const S = board(12);
assert.equal(E.heatPerMove({ ...S, ...on('water'), moves: 4 }), 0);
assert(E.heatPerMove({ ...S, ...on('water'), moves: 3 }) > 0);
assert.equal(E.heatPerMove({ ...S, ...on('sprint'), moves: 1 }), 0);
assert(E.heatPerMove({ ...S, ...on('sprint'), moves: 2 }) > 0);
assert.equal(board(12, E.PAIRS.plant).energy, 12);
assert.equal(board(19, E.PAIRS.overkill).grid.filter(c => c.t === E.MAGNET).length, 1);
assert.equal(board(E.FROM.sector, E.PAIRS.clean).floor.filter(Boolean).length, board(E.FROM.sector, ['boot']).floor.filter(Boolean).length - Math.floor(board(E.FROM.sector, ['boot']).floor.filter(Boolean).length / 3));

// Combos inside a move: compare the same boards with one card and with both.
const total = (n, cards, value) => { let sum = 0; for (let r = 0; r < 60; r++) { const B = { ...build(n, r, []), cards, energy: 0, heat: 90 }; for (const m of E.moves(B)) sum += value(B, E.move(B, ...m)); } return sum; };
const gone = (B, m) => m.steps.filter(q => q.k === 'clear')[0].gone.length;
assert(total(12, E.PAIRS.volley, gone) > total(12, ['joy'], gone), 'volley');
assert(total(12, E.PAIRS.mixtape, (B, m) => m.S.energy) > total(12, ['tape'], (B, m) => m.S.energy), 'mixtape');
assert(total(12, E.PAIRS.drive, (B, m) => m.S.heat) < total(12, ['box'], (B, m) => m.S.heat), 'drive');
const viruses = (B, m) => m.S.grid.filter(c => c.t === E.VIRUS).length;
assert(total(E.FROM.virus, E.PAIRS.quarantine, viruses) < total(E.FROM.virus, ['wall'], viruses), 'quarantine');
{   // drag and drop, bypass
  const m = E.moves(board(60)).length && [...Array(63).keys()].map(i => [i, i + 1]), S = { ...board(60), heat: 50, free: 1 }, swap = m.find(q => E.canSlide(S, ...q));
  assert.deepEqual([[], E.PAIRS.drag].map(cards => E.slide({ ...S, cards }, ...swap).S.heat), [50, 50 - E.DRAG_COOL], 'drag');
  assert.deepEqual([['ups'], E.PAIRS.bypass].map(cards => E.slide({ ...S, cards, heat: 120 }, ...swap).S.heat), [60, 30], 'bypass');
}
{   // no card talks about something the player has not met yet
  const { FROM } = E;
  const words = { Trubel: FROM.heat, Kissen: FROM.heat, Holz: GROWN, Knochen: FROM.tools, Helfer: FROM.tools, 'Pfütze': FROM.sector, Klette: FROM.virus, Flitzer: FROM.special, Wirbler: FROM.special, 'Hüpfer': FROM.mouse, Ball: FROM.tee, 'Bälle': FROM.tee, Frechdachs: FROM.boss - 1 };
  for (const c of CARDS) for (const w in words) assert(!c.text(1).includes(w) || c.from >= words[w], `${c.name} comes in level ${c.from}, but ${w} in ${words[w]}`);
}
console.log('All combos work.');

// The map: every area (ten levels) is a small circuit with one step per level. On most steps the trace splits, and the player picks a node.
// The map follows from the seed of the game, the way through it from the log: { node: k } is the choice for the level that comes next.
import { FROM, CD, rnd } from './engine.js';
import { SECTOR, isBoss, isBonus, picksCard, hash } from './levels.js';
import { offers, card, levelOf } from './cards.js';
import { holdsTrainer } from './trainer.js';
import { SWEEP, MAX_CHIPS, nextStage } from './workshop.js';

export const MAP_FROM = 6, FORK_FROM = 21;   // first level with a map, first level with a choice
export const MAX_NODES = 3;
export const EXTRA = 40, TRADE = 60, CHARGE = 8;   // chips of an overclocked node, of a deal; extra energy at the start of a charged level

// tilt: how much harder (1) or easier (-1) a level is, see build() in levels.js. The kinds below only exist where traces split.
export const KINDS = {
  normal: { name: 'Weg', short: 'Normal', text: 'Ein Level wie immer.' },
  hot: { name: 'Steiler Weg', short: 'Schwer', text: 'Schwerer. Dafür bekommst du mehr.', tilt: 1 },
  cool: { name: 'Schattenweg', short: 'Leicht', text: 'Leichter. Dafür bekommst du weniger.', tilt: -1 },
  repair: { name: 'Kuschelecke', short: 'Ein Herz', text: 'Danach hast du ein Herz mehr.' },
  trader: { name: 'Tauschmaus', short: 'Tauschen', text: 'Sie tauscht Sterne gegen Sachen.' },
  mystery: { name: 'Überraschung', short: 'Geheim', text: 'Leicht oder schwer? Schau nach!' },
};
const GIFTS = ['cards', 'chips', 'charge', 'fix'];   // what a mystery node can hold

// Steps without a choice: everything new, bonus games and bosses. All traces meet there.
const NOVEL = new Set(Object.values(FROM));
export const isNew = n => NOVEL.has(n);
export const single = n => n < FORK_FROM || isNew(n) || isBonus(n) || isBoss(n);

// The special nodes of an area come from this list, blocks and their order shuffled, so each area has some of everything.
const DECK = [['hot', 'cool', 'repair'], ['trader', 'hot', 'mystery'], ['cool', 'hot', 'repair'], ['trader', 'mystery', 'cool']];
const areaOf = n => Math.ceil(n / SECTOR);
// Ten steps: { n, nodes: [{ kind, seed, tilt, gift }], plain: index of the normal node, links: [[from, to], ...] to the next step }.
const areas = new Map();   // an area follows from seed and number alone, so each one is made once
export function area(seed, a) {
  const id = `${seed},${a}`;
  if (!areas.has(id)) areas.set(id, makeArea(seed, a));
  return areas.get(id);
}
function makeArea(seed, a) {
  const R = { rng: hash(seed, a, 31) }, any = k => Math.floor(rnd(R) * k), deck = [];
  const shuffled = list => list.map(v => ({ v, r: rnd(R) })).sort((p, q) => p.r - q.r).map(p => p.v);
  const draw = (n, taken) => {   // no two of a kind on one step, no repair shop where the backups fill up anyway
    for (;;) {
      const at = deck.findIndex(k => !taken.includes(k) && !(k === 'repair' && n % 5 === 0));
      if (at >= 0) return deck.splice(at, 1)[0];
      deck.push(...shuffled(DECK).flatMap(shuffled));
    }
  };
  const steps = Array.from({ length: SECTOR }, (_, i) => {
    const n = (a - 1) * SECTOR + i + 1, make = (kind, k) => ({ kind, seed: hash(seed, n, k, 53) >>> 1, tilt: kind === 'mystery' ? any(3) - 1 : KINDS[kind]?.tilt || 0, ...(kind === 'mystery' && { gift: GIFTS[any(GIFTS.length)] }) });
    if (single(n)) return { n, nodes: [make(isBoss(n) ? 'boss' : isBonus(n) ? 'bonus' : isNew(n) && n >= FORK_FROM ? 'new' : 'normal', 0)], plain: 0 };
    if (n === FORK_FROM) return { n, nodes: ['cool', 'normal', 'hot'].map(make), plain: 1 };   // the first choice is a clear one
    const kinds = [];
    for (let k = rnd(R) < 0.7 ? MAX_NODES - 1 : 1; k > 0; k--) kinds.push(draw(n, kinds));
    const plain = any(kinds.length + 1);
    kinds.splice(plain, 0, 'normal');
    return { n, nodes: kinds.map(make), plain };
  });
  // Traces never cross: they climb like a staircase from the first pair of nodes to the last, and always join the two normal ones.
  steps.forEach((s, i) => {
    const next = steps[i + 1] || { nodes: [0], plain: 0 };   // the step after a boss: entry() below
    s.links = [[0, 0]];
    for (const [p, q] of [[s.plain, next.plain], [s.nodes.length - 1, next.nodes.length - 1]]) for (let [a, b] = s.links.at(-1); a < p || b < q; s.links.push([a, b])) {
      const both = a < p && b < q && s.nodes.length > 1 && next.nodes.length > 1, r = both ? any(3) : a < p ? 0 : 1;
      if (r !== 1) a++;
      if (r !== 0) b++;
    }
  });
  return steps;
}
export const stepAt = (seed, n) => area(seed, areaOf(n))[(n - 1) % SECTOR];
// Nodes of step n that can be reached from node k of the step before. A new area starts with a free choice.
const ways = (seed, n, k) => n % SECTOR === 1 ? stepAt(seed, n).nodes.map((_, i) => i) : stepAt(seed, n - 1).links.filter(([from]) => from === k).map(([, to]) => to);

// The way so far: one node index per level that was won, plus the one chosen for the current level.
// Levels without an entry (older saves, no choice) count as the normal node, and so does an entry that this map does not have:
// new features move the places where traces meet, and nobody should lose a game over that.
export function route(seed, log) {
  const picks = [undefined], out = [];
  for (const e of log) if ('win' in e) picks.push(undefined); else if ('node' in e) picks[picks.length - 1] = e.node;
  if (picks.at(-1) === undefined) picks.pop();
  let steps;
  picks.forEach((k, i) => {
    if (i % SECTOR === 0) steps = area(seed, i / SECTOR + 1);
    const at = i % SECTOR, open = at ? steps[at - 1].links.filter(([from]) => from === out[i - 1]).map(([, to]) => to) : steps[0].nodes.map((_, j) => j);
    out.push(open.includes(k) ? k : steps[at].plain);
  });
  return out;
}
export const nodeAt = (seed, log, n) => { const { nodes, plain } = stepAt(seed, n); return nodes[route(seed, log)[n - 1] ?? plain]; };
export const choices = (seed, log, n) => ways(seed, n, n > 1 ? route(seed, log)[n - 2] : 0);
// Everything that can still be reached in the area of level n: one list of node indexes per step from n on.
export function ahead(seed, n, open) {
  const out = [open];
  for (; n % SECTOR; n++) out.push([...new Set(out.at(-1).flatMap(k => ways(seed, n + 1, k)))]);
  return out;
}

// ---------- Rewards ----------
// What a node gives on top of points and chips. p is the derived progress. cards: how many to pick from, 0 for none.
export function reward(node, n, p) {
  const due = picksCard(n), open = n >= SWEEP && !!nextStage(p.built), gift = holdsTrainer(node, n) ? 'trainer' : node.kind === 'hot' ? due ? 'cards' : open ? 'chips' : 'charge' : node.gift === 'chips' && !open ? 'charge' : node.gift;
  return {
    cards: gift === 'cards' ? due ? 5 : 3 : node.kind === 'bonus' ? 3 : due ? node.kind === 'cool' ? 2 : 3 : 0,
    chips: node.kind === 'cool' ? 0.5 : node.kind === 'repair' ? 0 : 1,   // share of the cleared chips that reach the workshop
    points: node.kind === 'repair' ? 0 : 1,                               // share of the cooling bonus
    extra: gift === 'chips' ? EXTRA : 0,
    charge: gift === 'charge', fix: node.kind === 'repair' || gift === 'fix', trainer: gift === 'trainer',
  };
}
// The entry in the log for a level that was won. points: bonus for a cool PC.
export function spoils(node, S, points, p) {
  const r = reward(node, S.level, p);
  return { win: S.score + Math.round(points * r.points), ...(S.chips >= 0 && { chips: Math.min(MAX_CHIPS, Math.floor(S.chips * r.chips) + r.extra) }),
    ...(r.cards && !picksCard(S.level) && { prize: 1 }), ...(r.fix && { fix: 1 }), ...(r.charge && { charge: 1 }), ...(r.trainer && { trainer: 1 }) };
}

// ---------- Trader ----------
// One deal per visit: { pay: points } together with what was bought.
export function deals(seed, p) {
  const n = p.level - 1, up = offers(n, p.cards, hash(seed, n, 71), Infinity).find(c => p.cards.includes(c.id));
  return [
    ...(up ? [{ id: 'card', pay: 2500 * n, card: up.id, name: `${card(up.id).name}, Stufe ${levelOf(p.cards, up.id) + 1}`, text: card(up.id).text(levelOf(p.cards, up.id) + 1) }] : []),
    { id: 'charge', pay: 500 * n, charge: 1, name: 'Knochentüte', text: `Du startest mit ${CHARGE} Knochen mehr.` },
    ...(p.built.length && nextStage(p.built) ? [{ id: 'chips', pay: 1200 * n, chips: TRADE, name: `${TRADE} Holz`, text: `Zum Bauen: ${nextStage(p.built).map(q => q.name).join(' oder ')}.` }] : []),
  ];
}
// What learning stars buy: { fee: stars } in the log. Only things that are used up, so nobody gets stronger for good and the levels stay as hard as they are.
export const WARES = {
  runner: { fee: 5, name: 'Flitzer', text: 'Er wartet im nächsten Level auf dich.' },
  charge: { fee: 8, name: 'Knochentüte', text: `Du bekommst ${CHARGE} Knochen für die Helfer.` },
  fix: { fee: 10, name: 'Herz', text: 'Du hast gleich ein Herz mehr.' },
};
// Why a thing cannot be had now, or nothing. waiting: no room for one more runner.
export const refused = (id, p, waiting) => id === 'runner' ? waiting && 'Es warten schon genug.' : id === 'charge' ? p.level < FROM.tools ? `Ab Level ${FROM.tools}.` : isBonus(p.level) ? 'Erst im nächsten Level.' : p.charged && 'Du hast schon eine.' : p.backups >= p.hearts && 'Du hast schon alle Herzen.';
// Is the player still standing at a trader without a deal?
export function trading(seed, log) {
  const at = log.findLastIndex(e => 'win' in e);
  return at >= 0 && !log.slice(at).some(e => e.pay || e.crash || e.lost || 'node' in e) && nodeAt(seed, log, log.filter(e => 'win' in e).length).kind === 'trader';
}

// What a level brings, read from its board. Named after the keys in FROM.
export function traits(S) {
  const has = t => S.grid.some(c => c?.t === t), locks = Math.max(0, ...S.grid.map(c => c?.lock || 0));
  return [['flip', S.flip], ['hot', S.spark], ['lock', locks === 1], ['twin', locks > 1], ['popup', S.popups], ['cable', S.cable], ['trial', has(CD)], ['isdn', S.isdn], ['pipe', S.pipe]].flatMap(([k, on]) => on ? [k] : []);
}

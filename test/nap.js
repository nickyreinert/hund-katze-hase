// Time limit: when the animals get tired, how long they sleep, and what counts as a break. Usage: node test/nap.js
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ data: [] }), set: () => true }) }) };
const { FRESH, wakesAt, asleep, dusk, tired, spend, lieDown, LIMITS, RESTS, TASKS, offers, stayUp, night, sleeping, EARLY, LATE, EXTRA, DIM } = await import('../js/nap.js');
const MIN = 60000, noon = +new Date(2026, 5, 10, 12), on = { ...FRESH, limit: 10, rest: 10 };

const never = { ...FRESH, played: 999 * MIN, from: noon };
assert(!tired(never, true) && !asleep(never, noon) && dusk(never) === 0, 'off: nothing ever happens');
let n = on, now = noon;
for (let s = 0; s < 599; s++) n = spend(n, now += 1000, 1000);
assert(!tired(n, true)); n = spend(n, now += 1000, 1000);
assert(tired(n, true) && !tired(n, false), 'after 10 minutes only between two levels');
assert(tired({ ...n, played: 13 * MIN }, false), 'three minutes later in any case');
assert.deepEqual([0, 8, 9, 10, 12].map(m => dusk({ ...on, played: m * MIN })), [0, 0, 0.5, 1, 1]);
n = lieDown(n, now);
assert(asleep(n, now) && asleep(n, now + 10 * MIN - 1) && !asleep(n, now + 10 * MIN) && n.played === 0);
assert.equal(spend({ ...on, played: 8 * MIN, seen: noon }, noon + 9 * MIN, 1000).played, 8 * MIN + 1000, 'a short break does not count');
assert.equal(spend({ ...on, played: 8 * MIN, seen: noon }, noon + 10 * MIN, 1000).played, 1000, 'a break as long as a nap does');
assert.equal(wakesAt(noon, 0), +new Date(2026, 5, 11, 6), 'until the next morning');
assert.equal(wakesAt(+new Date(2026, 5, 10, 2), 0), +new Date(2026, 5, 10, 6), 'in the night: the same morning');
assert(LIMITS.includes(FRESH.limit) && RESTS.includes(FRESH.rest));
assert(TASKS.includes(FRESH.tasks) && offers(on) && !offers({ ...on, tasks: 0 }));
const more = stayUp({ ...on, played: 13 * MIN }, noon);
assert(!tired(more, true) && !offers(more) && tired({ ...more, played: more.played + 5 * MIN }, true), 'five minutes more, only once');
assert(offers(lieDown(more, noon)) && offers(spend(more, noon + 10 * MIN, 1000)), 'after a nap or a break again');
// Night by the clock.
const day = { ...FRESH, early: 8, late: 20 }, clock = (h, m = 0, d = 10) => +new Date(2026, 5, d, h, m);
assert(!night(FRESH, clock(3)) && !night(FRESH, clock(23)), 'off: open at any time');
assert.deepEqual([[0], [7, 59], [8], [19, 59], [20], [23, 59]].map(t => night(day, clock(...t))?.why), ['early', 'early', undefined, undefined, 'dark', 'dark']);
assert(night(day, clock(7)).to === clock(8) && night(day, clock(21)).to === clock(8, 0, 11), 'awake at the set hour');
assert(!night(day, clock(20, 2), false) && night(day, clock(20) + EXTRA, false), 'a level may be finished, three minutes at most');
assert(night({ ...day, early: 0 }, clock(1)).to === clock(6) && !night({ ...day, late: 0 }, clock(23)), 'only one of the two is set');
assert(!night({ ...day, up: clock(8, 0, 11) }, clock(21)) && night({ ...day, up: clock(8, 0, 11) }, clock(20, 0, 11)), 'woken by a parent: for this night only');
assert.deepEqual([clock(20) - DIM, clock(20) - DIM / 2, clock(20, 1)].map(t => dusk(day, t)), [0, 0.5, 1]);
const long = lieDown({ ...day, limit: 10, rest: 480 }, clock(14));
assert.deepEqual([clock(19), clock(21)].map(t => sleeping(long, t).why), ['nap', 'dark']);
assert([60, 120, 240, 480].every(r => RESTS.includes(r)) && EARLY.includes(8) && LATE.includes(20));
console.log('Nap: limit, evening light, sleep, breaks, mornings and the night by the clock ok');

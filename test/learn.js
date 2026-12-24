// Tasks and steps: sums stay in range, every letter can be traced in any direction and written freely, walking counts, running and a phone at rest do not. Usage: node test/learn.js
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ toDataURL: () => '', getContext: () => new Proxy({}, { get: () => () => ({ data: [] }), set: () => true }) }) };
globalThis.Path2D ??= class {};
const { sum, READ, WORDS, LETTERS, path, follow, written, blank, points, rate, hint, GOOD, REACH, mixed } = await import('../js/learn.js');
const quiz = await import('../js/quiz.js');
const { counter, turned } = await import('../js/walk.js');
const kinds = new Set();
for (const max of [10, 20, 100, 1000]) for (let k = 0; k < 5000; k++) {
  const q = sum(max), top = q.all ?? (q.plus ? q.end : q.a), want = { times: q.a * q.b, share: q.all / q.b, gap: Math.abs(q.end - q.a), plain: q.plus ? q.a + q.b : q.a - q.b }[q.kind], [text, rows] = hint(q);
  kinds.add(`${max} ${q.kind}`);
  assert(q.right === want && q.right >= 0 && top <= max && q.a >= 1 && q.b >= 1, JSON.stringify(q));
  assert(text && rows.every(([n]) => n <= 20) && rows.length <= 5, 'not too many animals to count');
  assert(q.choices.length === 4 && new Set(q.choices).size === 4 && q.choices.includes(q.right) && q.choices.every(v => v >= 0 && v <= max), JSON.stringify(q));
}
assert.deepEqual([...kinds].sort(), ['10 plain', '100 gap', '100 plain', '100 share', '100 times', '1000 gap', '1000 plain', '1000 share', '1000 times', '20 gap', '20 plain']);
assert(Array.from({ length: 200 }, () => mixed(9)).every(l => !l.includes('turn')), 'turning only on purpose');
for (let k = 0; k < 3000; k++) for (const max of [10, 20, 100, 1000]) {   // one right answer among different ones, things to order are all different numbers
  for (const q of [quiz.count(), quiz.series(), quiz.clock(max), quiz.initial(WORDS)]) { const ids = q.list.map(([v]) => String(v)); assert(new Set(ids).size === ids.length && ids.length > 2 && ids.includes(String(q.right)), JSON.stringify(q)); }
  const { line } = quiz.order(max);
  assert(line.length === 5 && line.every((v, i) => v >= 1 && v <= max && (!i || v > line[i - 1])));
}
assert.equal(new Set(READ.map(([t]) => t)).size, READ.length, 'one picture, one sentence');
for (const [word] of WORDS) for (const c of word) assert(LETTERS[c], c);
const turns = { 'as shown': p => p, backwards: p => [...p].reverse().map(s => [...s].reverse()) };
for (const c in LETTERS) {
  for (const [how, way] of Object.entries(turns)) {
    let at = blank(c);
    for (const s of way(path(c))) { let last = s[0]; for (const [x, y] of s) { const to = [x + 4, y - 4]; at = follow(c, at, last, to); last = to; } }   // a bit beside the line
    assert(written(c, at), `${c} can be written ${how}`);
  }
  let at = blank(c);
  for (const s of path(c)) for (const [x, y] of s) { const to = [x + REACH * 2.5, y + REACH * 2.5]; at = follow(c, at, to, to); }
  assert(!written(c, at), `${c}: far beside the line is not enough`);
  assert(!written(c, follow(c, blank(c), path(c)[0][0], path(c)[0][0])), `${c}: one tap is not enough`);
  if (path(c).length > 1) { at = blank(c); for (const p of path(c)[0]) at = follow(c, at, p, p); assert(!written(c, at), `${c}: one stroke is not enough`); }
}
// Free writing: a child's hand trembles, writes larger, smaller, wider or leaning. Another letter does not pass, unless they look alike.
let seed = 1;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const hand = (c, shake) => { const size = 0.6 + rnd() * 0.6, wide = size * (0.8 + rnd() * 0.4), lean = (rnd() - 0.5) * 0.24, dx = rnd() * 20, dy = rnd() * 20, wave = [rnd() * 6, rnd() * 6]; return path(c).map(s => s.map(([x, y], k) => [dx + (x + lean * (50 - y) + shake * Math.sin(k / 3 + wave[0])) * wide, dy + (y + shake * Math.sin(k / 4 + wave[1])) * size])); };
const alike = [], low = {};
for (const c in LETTERS) {
  assert(rate(c, path(c)) >= 97, `${c}: perfect is ${rate(c, path(c))}`);
  const tries = Array.from({ length: 60 }, () => rate(c, turns.backwards(hand(c, 3))));
  low[c] = tries.filter(n => n >= GOOD).length / tries.length;
  for (const d in LETTERS) if (d !== c && rate(c, path(d)) >= GOOD) alike.push(`${d} for ${c}: ${rate(c, path(d))}`);
  assert(rate(c, [[[0, 0], [100, 100], [0, 100], [100, 0], [50, 0], [50, 100], [0, 50], [100, 50], [20, 0], [20, 100], [80, 0], [80, 100]]]) < GOOD, `${c}: scribbling is not enough`);
  assert(rate(c, [[[50, 50]]]) < GOOD, `${c}: a dot is not enough`);
}
if (process.argv[2] === 'alle') console.log(low, alike);
for (const c in low) assert(low[c] >= 0.95, `${c}: a child's hand passes only ${low[c]}`);
assert.deepEqual(alike.map(v => v.split(':')[0]).sort(), ['M for H', 'M for N', 'N for H', 'a for o', 'i for l', 'o for a'], 'only these look alike');
const run = (seconds, wave) => { const c = counter(); let n = 0; for (let t = 0; t < seconds * 1000; t += 16) n = c(...wave(t / 1000), t).steps; return n; };
const near = (n, want) => assert(Math.abs(n - want) <= want * 0.08, `${n} steps, expected ${want}`);
near(run(50, t => [0, 3, 9.3 + 2.5 * Math.sin(t * 2 * Math.PI * 2)]), 100);     // a normal walk, two steps a second
near(run(50, t => [0, 3, 9.3 + 1.8 * Math.sin(t * 2 * Math.PI * 1.5)]), 75);    // slow and soft
assert.equal(run(60, () => [Math.random() * 0.4, 0, 9.8 + Math.random() * 0.4]), 0, 'at rest');
assert.equal(run(60, t => [9.8 * Math.sin(t / 3), 0, 9.8 * Math.cos(t / 3)]), 0, 'only turned');
assert.equal(run(10, t => [0, 0, 9.8 + (t > 3 && t < 3.3 ? 6 : 0)]), 0, 'one jolt');
assert(run(50, t => [0, 3, 9.3 + 7 * Math.sin(t * 2 * Math.PI * 2.9)]) < 10, 'running does not count');
{ const c = counter(); let q; for (let t = 0; t < 8000; t += 16) q = c(0, 3, 9.3 + 7 * Math.sin(t / 1000 * 2 * Math.PI * 2.9), t); assert(q.fast, 'running is noticed'); for (let t = 8000; t < 20000; t += 16) q = c(0, 3, 9.3 + 2.5 * Math.sin(t / 1000 * 2 * Math.PI * 1.8), t); assert(!q.fast && q.steps > 12, 'then walking counts again'); }
const round = (...angles) => { const t = turned(); return angles.map(t).at(-1); };
assert.deepEqual([round(10, 350), round(350, 10), round(0, 270, 180, 90, 0), round(0, 90, 180, 270, 0), round(40, 20, 40)], [20, -20, 360, -360, 0], 'right and left, across north, a whole round');
console.log(`Tasks: sums, ${READ.length} sentences, ${Object.keys(LETTERS).length} letters and steps ok`);

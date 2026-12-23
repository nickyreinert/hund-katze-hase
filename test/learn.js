// Tasks and steps: sums stay in range, every letter can be traced and only in its order, walking counts and a phone at rest does not. Usage: node test/learn.js
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ toDataURL: () => '', getContext: () => new Proxy({}, { get: () => () => ({ data: [] }), set: () => true }) }) };
const { sum, READ, WORDS, LETTERS, path, follow, written, REACH, TURN } = await import('../js/learn.js');
const quiz = await import('../js/quiz.js');
const { counter, pointer } = await import('../js/walk.js');
for (const max of [10, 20, 100]) for (let k = 0; k < 5000; k++) {
  const q = sum(max), top = q.plus ? q.right : q.a;
  assert(q.right === (q.plus ? q.a + q.b : q.a - q.b) && q.right >= 0 && top <= max && q.a >= 1 && q.b >= 1, JSON.stringify(q));
  assert(q.choices.length === 4 && new Set(q.choices).size === 4 && q.choices.includes(q.right) && q.choices.every(v => v >= 0 && v <= max), JSON.stringify(q));
}
for (let k = 0; k < 3000; k++) for (const max of [10, 20, 100]) {   // one right answer among different ones, things to order are all different numbers
  for (const q of [quiz.count(), quiz.series(), quiz.clock(max), quiz.initial(WORDS)]) { const ids = q.list.map(([v]) => String(v)); assert(new Set(ids).size === ids.length && ids.length > 2 && ids.includes(String(q.right)), JSON.stringify(q)); }
  const { line } = quiz.order(max);
  assert(line.length === 5 && line.every((v, i) => v >= 1 && v <= max && (!i || v > line[i - 1])));
}
assert.equal(new Set(READ.map(([t]) => t)).size, READ.length, 'one picture, one sentence');
for (const [word] of WORDS) for (const c of word) assert(LETTERS[c], c);
const start = { stroke: 0, dot: 0 };
for (const c in LETTERS) {
  let at = start;
  for (const s of path(c)) { let last = s[0]; for (const [x, y] of s) { const to = [x + 4, y - 4]; at = follow(c, at, last, to); last = to; } }   // a bit beside the line
  assert(written(c, at), `${c} can be written`);
  at = start;
  for (const s of path(c)) { let last = s[0]; for (const [x, y] of s) { const to = [x + REACH * 2.5, y + REACH * 2.5]; at = follow(c, at, to, to); last = to; } }
  assert(!written(c, at), `${c}: far beside the line is not enough`);
  assert(!written(c, follow(c, start, path(c)[0][0], path(c)[0][0])), `${c}: one tap is not enough`);
}
const run = (seconds, wave) => { const c = counter(); let n = 0; for (let t = 0; t < seconds * 1000; t += 16) n = c(...wave(t / 1000), t); return n; };
const near = (n, want) => assert(Math.abs(n - want) <= want * 0.08, `${n} steps, expected ${want}`);
near(run(50, t => [0, 3, 9.3 + 2.5 * Math.sin(t * 2 * Math.PI * 2)]), 100);     // a normal walk, two steps a second
near(run(50, t => [0, 3, 9.3 + 1.8 * Math.sin(t * 2 * Math.PI * 1.5)]), 75);    // slow and soft
assert.equal(run(60, () => [Math.random() * 0.4, 0, 9.8 + Math.random() * 0.4]), 0, 'at rest');
assert.equal(run(60, t => [9.8 * Math.sin(t / 3), 0, 9.8 * Math.cos(t / 3)]), 0, 'only turned');
assert.equal(run(10, t => [0, 0, 9.8 + (t > 3 && t < 3.3 ? 6 : 0)]), 0, 'one jolt');
const p = pointer(), turn = (...to) => p(...to).map(v => Math.round(v * 10) / 10 + 0);
turn(0, 90, 0);   // upright in front of you
assert.deepEqual(turn(350, 90, 0), [10, 0], 'turned to the right');
assert.deepEqual(turn(350, 100, 0), [0, 10], 'tilted up');
const wide = pointer(); wide(0, 90, 0);
assert.deepEqual(wide(350, 90, 0, 90).map(v => Math.round(v) + 0), [0, 10], 'screen on its side: its right edge is up');
const flip = pointer(); flip(0, 89, 0);
assert(Math.hypot(...flip(180, 89, 180).map((v, k) => v - [0, 2][k])) < 0.1, 'the angles jump in upright position, the pen does not');
for (const c in LETTERS) {   // a hand that sees the pen and steers it along the letter
  const move = pointer();
  let at = start, pen = path(c)[0][0], a = 0, b = 70;
  move(a, b, 0);
  for (const [x, y] of path(c).flat()) for (let k = 0; k < 9; k++) {
    const slow = v => Math.max(-4, Math.min(4, v / TURN)), [right, up] = move(a -= slow(x - pen[0]), b -= slow(y - pen[1]), 0), to = [pen[0] + right * TURN, pen[1] - up * TURN];
    at = follow(c, at, pen, to); pen = to;
  }
  assert(written(c, at), `${c} can be written in the air`);
}
console.log(`Tasks: sums, ${READ.length} sentences, ${Object.keys(LETTERS).length} letters and steps ok`);

// The pace of news: something new every two to four levels, never two in a row, bonus games and bosses keep their places. Usage: node test/pace.js
import assert from 'node:assert/strict';
import { FROM, VIRUS } from '../js/engine.js';
import { build, isBonus, isBoss, bonusKind } from '../js/levels.js';
import { REWIND_FROM } from '../js/rewind.js';
import { FORK_FROM, single } from '../js/map.js';
import { TRAINER_FROM } from '../js/trainer.js';

const news = Object.entries({ ...FROM, fork: FORK_FROM, rewind: REWIND_FROM, trainer: TRAINER_FROM }).filter(([, n]) => n >= FORK_FROM).sort((a, b) => a[1] - b[1]), at = news.map(([, n]) => n), gaps = at.slice(1).map((n, i) => n - at[i]);
assert(Math.min(...gaps) >= 2, 'never two in a row');
assert(gaps.reduce((a, b) => a + b) / gaps.length >= 2.5, 'two to three levels on average');
assert(gaps.slice(0, -1).every((g, i) => i + 2 >= gaps.length || g + gaps[i + 1] >= 4) && !gaps.some((g, i) => at[i] >= 30 && gaps.slice(i - 3, i + 1).every(q => q === 2)), 'no rush');   // the slow start until level 20 makes the levels before 30 a little denser
for (const [k, n] of news) {
  assert(!isBoss(n) || k === 'finale', `${k} shares its level with a boss`);
  assert(isBonus(n) === ['puzzle', 'defrag', 'scan', 'chain'].includes(k) && (!isBonus(n) || bonusKind(n) === k), k);
  assert(['fork', 'rewind', 'trainer'].includes(k) || single(n), `traces meet at ${k}`);
}
// Nothing shows up before its first level. Viruses: never in two levels in a row, few at first
const seen = { sector: S => S.floor.some(Boolean), virus: S => S.grid.some(c => c?.t === VIRUS), lock: S => S.grid.some(c => c?.lock), depth: S => S.back, flip: S => S.flip, cable: S => S.cable, hot: S => S.spark, side: S => ['left', 'right', 'up'].includes(S.dir) };
for (let seed = 0; seed < 40; seed++) {
  let last = false;
  for (let n = 1; n <= 110; n++) {
    const S = build(n, seed, []);
    if (!isBonus(n)) for (const k in seen) { if (n < FROM[k]) assert(!seen[k](S), `${k} too early in level ${n}`); if (n === FROM[k]) assert(seen[k](S), `${k} missing in level ${n}`); }
    const now = !!seen.virus(S);
    assert(!(now && last), `viruses in level ${n - 1} and ${n}`);
    if (now && n < 60) assert(S.grid.filter(c => c.t === VIRUS).length <= 5);
    last = now;
  }
}
console.log(`Pace: ${news.map(([k, n]) => `${n} ${k}`).join(', ')}`);

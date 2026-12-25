// Level generator: same number + same seed = same level.
import { CALM_VIRUS, NEW, KIN, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, TEE, STAMP, N, W, DISK, CHIP, JOY, TAPE, FAN, BAT, VIRUS, MAGNET, TERM, MAIL, CD, STONE, FINALE, newTile, settle, aimVirus, nextIntent, pick, rnd, count, groups, clusters, newPiece, FROM, ATTACKS, MAX_ENERGY, active, lettersFit, openPopup, layPipe } from './engine.js';
import { generate } from './puzzle.js';
import { MINIS } from './minis.js';
import { WORLDS } from './worlds.js';

export const SECTOR = 10;
export const isBonus = n => n >= FROM.bonus && n % 10 === FROM.bonus;
// Bonus games, named after their key in FROM: each new one gets its own first level, module drops fill the gap, after the last one they take turns.
const BONUS = ['bonus', 'puzzle', 'defrag', 'scan', 'chain'];
export const bonusKind = n => !isBonus(n) ? null : n < FROM.puzzle ? 'bonus' : BONUS.find(k => FROM[k] === n) || (n < FROM.chain ? 'bonus' : BONUS[((n - FROM.chain) / 10 - 1) % BONUS.length]);
export const isPuzzle = n => bonusKind(n) === 'puzzle';
export const picksCard = n => n >= FROM.cards && n % 2 === 0;
// Difficulty comes in waves: each block of ten starts easier than the last one ended, then climbs to the boss.
const WAVE = [0, 1, 1, 2, 1, 2, 0, 3, 4, 3];
const block = n => Math.floor((n - 1) / 10), wave = n => WAVE[(n - 1) % 10], late = n => Math.max(0, block(n) - 4), extra = n => n > 100 || newTileAt(n) ? 1 : 1 + Math.max(0, block(n) - 7) * 0.2;   // extra: more to do from level 81 to 100, where abilities pile up. late: from level 51 on, extra heat and stronger bosses to match the workshop
// The abilities of the later tiles cool and clear more than the first six, so the PC runs hotter where the player knows many of them.
const hotter = n => n <= 60 || n > 100 || newTileAt(n) ? 1 : n <= 80 ? 1.1 : n === FROM.finale ? 1.5 : n % 10 ? 1.4 : 1.45;
// Overclocked (tilt 1) and cool (-1) nodes of the map. Levels 81 to 100 are hot enough already, so there an overclocked node only wants more.
const full = n => n > 80 && n <= 100;
const heatTilt = (n, tilt) => tilt > 0 ? (full(n) ? 0 : 2 + block(n) * 0.35) : tilt * (1.8 + block(n) * 0.3);
const goalTilt = (n, tilt) => 1 + tilt * (tilt < 0 ? 0.15 : full(n) ? 0.7 : 0.2);
export const isBoss = n => n % SECTOR === 0;
export const sectorOf = n => Math.ceil(n / SECTOR);
export const hash = (...v) => v.reduce((h, k) => Math.imul(h ^ (k + 0x9E3779B9), 0x5BD1E995) ^ (h >>> 13), 0x2F0B4C47) | 0;

export const sectorKind = s => WORLDS[(s - 1) % WORLDS.length].name;   // look and jingle of each kind: themes.js
export const sectorName = s => sectorKind(s) + (s > WORLDS.length ? ` ${Math.ceil(s / WORLDS.length)}` : '');
const FRONT = ['Grummel', 'Brumm', 'Murr', 'Schmoll', 'Knurr', 'Trotz', 'Mecker', 'Schnauf'];
const BACK = ['dachs', 'mops', 'frosch', 'hahn', 'biber', 'bär', 'gans', 'fuchs'];   // in the order of the pictures in sprites.js

const RAB = 2 ** 30;   // faces from here on are the raccoon, see RABATZ in sprites.js
const FINALE_HP = 1980;   // three parts of the same size, so it must divide by three
const FAMILIES = [[DISK, MONITOR], [CHIP, RAM], [JOY, MOUSE, PRINTER, PAGER], [TAPE, MODEM, STAMP], [BAT, LASER]];
const since = t => FROM[Object.keys(NEW).find(k => NEW[k] === t)] || 0;
export const newTileAt = n => NEW[Object.keys(NEW).find(k => FROM[k] === n)];
export function world(n) {   // tiles next to the fans. After the last world every block of ten draws its own mix
  const S = { rng: hash(block(n), 64) };
  return (WORLDS[block(n)]?.tiles || [...FAMILIES.map(f => pick(S, f)), ...(rnd(S) < 0.5 ? [TEE] : [])]).map(t => n < since(t) ? KIN[t] : t).filter(t => t !== undefined);
}
export const kinds = n => {   // normal types on the board, never more than six
  const [a, b, c, d, e] = isBonus(n) ? WORLDS[0].tiles : world(n);
  return [a, b, c, d, ...(n >= FROM.heat && !isBonus(n) ? [FAN] : []), ...(n >= FROM.tools && !isBonus(n) ? [e] : [])].filter(t => t !== CHIP || !small(n) || n < FROM.heat);   // the pillows take the place of the wood at first
};
// The first levels have a small board: six by six, a ring of fixed tiles around it that nobody sees.
export const GROWN = 15;   // from here on the board is large and wood is back
export const small = n => n < GROWN && !isBonus(n);
const outside = i => [0, W - 1].includes(i % W) || i < W || i >= N - W;
const WILD = 0.03;   // share of T-pieces among new tiles
const virusTurn = n => (n - FROM.virus) % 3 === 0;   // viruses only every third level, so never several in a row
const isFirst = n => Object.values(FROM).includes(n);   // something is new here

// Later features of a level. A new one comes alone. From the mailbox on there are at most two hazards and one helper, those of the same sector more often.
const HAZARDS = ['flip', 'hot', 'lock', 'virus', 'mail', 'popup'], HELPERS = ['cable', 'trial', 'isdn', 'pipe'];
const some = (S, n, list, amount) => list.filter(k => FROM[k] <= n && (k !== 'virus' || virusTurn(n))).map(k => ({ k, r: rnd(S) + (block(FROM[k]) === block(n) ? 0.5 : 0) })).sort((a, b) => b.r - a.r).slice(0, amount).map(q => q.k);
function mix(S, n) {
  if (newTileAt(n)) return [];
  const odds = { flip: 0.35, hot: 0.5, cable: isBoss(n) || isFirst(n) ? 0 : 0.33 };
  if (n < FROM.mail) return Object.keys(odds).filter(k => n === FROM[k] || (n > FROM[k] && rnd(S) < odds[k]));
  if (isFirst(n)) return n === FROM.twin ? ['lock'] : Object.keys(FROM).filter(k => FROM[k] === n);
  return [...some(S, n, isBoss(n) ? ['flip', 'hot'] : HAZARDS, isBoss(n) || wave(n) < 1 ? 1 : 2), ...some(S, n, isBoss(n) ? HELPERS.slice(1) : HELPERS, rnd(S) < 0.6 ? 1 : 0)];
}

// node: from the map, see map.js. Its seed decides what the level is about (goals, hazards, direction, boss), so the map can show it in advance.
// seed fills the board and changes with every try. tilt: 1 for a harder level, -1 for an easier one.
// crashes: how often this level crashed already. Each one makes the PC run a little cooler, so nobody is stuck for good. relief: how much of the heat each crash takes away, 0 for nothing. The settings change it.
export const RELIEF = 0.15, MAX_RELIEF = 6;
// People do not play like the bot: how much of the heat above they get, per block of ten levels, and in the boss fight at its end. Tuned with test/human.js and KIND=1, a younger child.
const GENTLE = [[0.65, 0.65], [0.62, 0.7], [0.73, 0.94], [0.6, 0.68], [0.68, 0.86], [0.59, 0.73], [0.4, 0.38], [0.37, 0.38], [0.39, 0.37], [0.44, 0.39], [0.36, 0.33]];
const SNUG = 1.05;   // the same for the small board once there are tools: with so few kinds on it, trouble hardly rose
const gentle = n => n >= FROM.tools && small(n) ? SNUG : GENTLE[Math.min(block(n), GENTLE.length - 1)][+isBoss(n)];
export function build(n, seed, cards, built = [], { seed: plan = seed, tilt = 0 } = {}, crashes = 0, relief = RELIEF) {
  const D = { rng: hash(plan, n, 3) };
  const S = { level: n, rng: hash(seed, n), next: 1, cards, built, types: kinds(n),
    grid: Array(N).fill(null), floor: Array(N).fill(0), heat: 0, energy: n === FROM.tools ? 9 : 4, moves: 0, used: 0, chips: 0, score: 0, goals: [], boss: null, target: 0,
    heatStep: n < FROM.heat ? 0 : Math.round((hotter(n) * gentle(n) * (6 + block(n) * 1.9 + block(n) ** 2 * 0.15 + Math.min(0, block(n) - 5) * 0.4 + late(n) * 0.4 + late(n) ** 2 * 0.25 + wave(n) * (1 + block(n) * 0.12)) + heatTilt(n, tilt))) };
  const again = Math.min(MAX_RELIEF, crashes);
  if (S.heatStep && relief) S.heatStep = Math.max(2, S.heatStep - Math.max(again, Math.round(S.heatStep * relief * again)));   // at least 1° for each crash
  if (isPuzzle(n)) {
    const r = Math.round((n - FROM.puzzle) / 50), swaps = r ? Math.min(6, 3 + r) : 2;   // r: how many puzzles came before. The first one is a warm-up
    S.dir = 'down'; S.heatStep = 0; S.cards = [];   // cards have no effect here
    S.puzzle = { left: swaps, prev: null };
    S.grid = generate(S, { swaps, kinds: [DISK, CHIP, JOY, TAPE, BAT, FAN].slice(0, Math.min(6, 4 + (r >> 1))), wide: Math.min(6, 4 + r), target: Math.max(0.02, 0.3 * 0.6 ** r) }).map(c => c && { id: S.next++, ...c });
    S.goals.push({ k: 'clear', have: 0, need: S.grid.filter(Boolean).length });
    return S;
  }
  if (MINIS[bonusKind(n)]) {
    const k = bonusKind(n);
    S.heatStep = 0; S.cards = [];
    S.mini = MINIS[k].make(() => rnd(S), Math.round((n - FROM[k]) / 50));   // one step harder each time it comes back
    S.goals.push({ k: 'mini' });
    return S;
  }
  if (isBonus(n)) {
    S.dir = 'down'; S.heatStep = 0;
    S.stack = { left: 16, piece: newPiece(S), next: newPiece(S) };
    S.goals.push({ k: 'clear', have: 0, need: Math.min(50, 24 + Math.round(block(n) * 2.5)) });
    do for (let i = N - 16; i < N; i++) S.grid[i] = newTile(S); while (clusters(S.grid).length);
    return S;
  }
  for (let i = 0; i < N; i++) S.grid[i] = newTile(S);
  for (let g; (g = groups(S.grid)).length;) for (const r of g) S.grid[r.cells[1]] = newTile(S);
  if (small(n)) S.grid = S.grid.map((c, i) => outside(i) ? { id: c.id, t: STONE, out: 1 } : c);

  const parts = mix(D, n), has = k => parts.includes(k), flat = (n >= FROM.mail && wave(n) > 2) || ['mail', 'flip', 'popup', 'pipe'].some(has);   // too much to read on two layers
  // Where new tiles come from: sideways and from behind each have a first level, from any side after that
  const dir = { [FROM.side]: 'right', [FROM.depth]: 'back' }[n] || (n < FROM.side || isFirst(n) ? 'down' : n < FROM.depth ? pick(D, ['down', 'right']) : pick(D, ['down', 'up', 'left', 'right', ...(flat ? [] : ['back'])]));
  if (has('flip') && !has('mail')) S.flip = true;   // letters need a tray that stays where it is
  if (has('hot')) S.spark = Math.min(0.08, 0.03 + (n - FROM.hot) / 1000);
  if (dir === 'back') S.back = S.grid.map(() => newTile(S)); else S.dir = dir;

  if (has('cable')) {
    const at = 2 + Math.floor(rnd(S) * 4);
    S.cable = n === FROM.cable || rnd(S) < 0.5 ? [at * W, at * W + W - 1] : [at, N - W + at];
    for (const i of S.cable) S.grid[i] = { id: S.grid[i].id, t: TERM };
  }

  const place = (amount, fn) => {
    for (; amount > 0; amount--) fn(pick(S, S.grid.flatMap((c, i) => typeof c.t === 'number' && !c.s && !c.lock ? [i] : [])));
  };
  if (has('mail')) {
    S.mail = 1;
    S.goals.push({ k: 'mail' });
    for (let k = isFirst(n) ? 3 : 4 + (wave(n) >> 1); k > 0; k--) {   // never three in a line at the start
      const put = i => S.grid.map((c, j) => i === j ? { id: c.id, t: MAIL } : c);
      S.grid = put(pick(S, lettersFit(S).filter(i => !groups(put(i)).some(g => g.t === MAIL))));
    }
  }
  if (has('popup')) { S.popups = []; for (let k = isFirst(n) ? 1 : 2; k > 0; k--) openPopup(S); }
  if (has('trial')) place(2, i => { S.grid[i] = { id: S.grid[i].id, t: CD }; });
  if (has('isdn')) S.isdn = 1;
  if (has('pipe')) S.pipe = layPipe(S);
  if (isBoss(n)) {
    const rank = sectorOf(n);
    const hp = Math.round(110 + 58 * (rank - 1) + late(n) * 45 + (rank > 10 ? 160 : rank > 8 ? 680 : 0));
    // Each boss knows up to three attacks: always the newest one the player has met, the others at random.
    const known = Object.keys(ATTACKS).filter(a => ATTACKS[a] <= n && !(a === 'turn' && S.back)), acts = known.splice(-1);
    if (rank > 8) acts.push(...known.splice(known.indexOf('drain'), 1));   // the strongest ones go for the tools
    while (acts.length < 3 && known.length) acts.push(...known.splice(Math.floor(rnd(D) * known.length), 1));
    S.boss = { acts, hp, max: hp, rank, weak: pick(D, S.types), name: pick(D, FRONT) + BACK[hash(plan, n, 7) & 7], face: hash(plan, n, 7) & (RAB - 1), plan: nextIntent(S, acts) };
    if (n === FROM.finale) {
      Object.assign(S.boss, { finale: 1, face: RAB, hp: FINALE_HP, max: FINALE_HP, name: 'Rabatz', acts: FINALE[0].acts, plan: nextIntent(S, FINALE[0].acts) });
      S.mail = 1;
    }
    S.goals.push({ k: 'boss' });
  } else {
    const calm = newTileAt(n) || (n >= FROM.mail && isFirst(n));   // plain goals next to a new rule
    const kinds = ['collect', 'collect', ...(n >= FROM.sector && !calm && !S.pipe ? ['sector', 'sector'] : []), ...(n >= FROM.virus && n < FROM.mail && virusTurn(n) ? ['virus', 'virus'] : [])];
    const fresh = has('virus') ? 'virus' : { [FROM.sector]: 'sector', [FROM.virus]: 'virus' }[n];   // a new mechanic is guaranteed the first time
    const want = Math.min(3, n < 12 ? 1 : n < 45 || calm ? 2 : n >= FROM.mail ? 2 + (wave(n) > 0) : 2 + Math.round(rnd(D)));
    const colours = S.types.filter(t => t !== FAN && t !== BAT && t !== LASER);
    for (let k = S.goals.length; k < want; k++) {
      const kind = calm && !fresh ? 'collect' : !S.goals.some(g => g.k === fresh) && fresh ? fresh : pick(D, kinds.filter(q => q === 'collect' || !S.goals.some(g => g.k === q)));
      if (kind === 'collect') {
        const t = colours.includes(newTileAt(n)) ? newTileAt(n) : pick(D, colours);   // a new tile is wanted in its first level
        colours.splice(colours.indexOf(t), 1);
        S.goals.push({ k: 'collect', t, have: 0, need: Math.round(extra(n) * Math.min(95, 12 + Math.min(n, 12) * 1.1 + block(n) * 4 + wave(n) * (n < FROM.mail ? 2 : 6) + (n > FROM.trial && !calm ? 10 : 0)) / (want > 1 ? 1.25 : 1) * goalTilt(n, tilt)) });
      } else S.goals.push({ k: kind });
      if (kind === 'sector') {
        const free = [...Array(N).keys()].filter(i => !S.cable?.includes(i));
        for (let a = Math.min(40, 6 + block(n) * 3 + wave(n) * 2); a > 0; a--) S.floor[free.splice(Math.floor(rnd(S) * free.length), 1)[0]] = n >= 34 && rnd(S) < (n < FROM.mail ? 0.35 : 0.5) ? 2 : 1;
      }
      if (kind === 'virus') place(Math.min(9, n > CALM_VIRUS ? 1 + block(n) : block(n)), i => { S.grid[i] = { id: S.grid[i].id, t: VIRUS }; });
    }
    if (has('lock') || n === FROM.lock || (!isFirst(n) && n > FROM.lock && n < FROM.mail && rnd(D) < 0.5)) place(Math.min(16, 4 + block(n)), i => { S.grid[i].lock = n >= FROM.twin && (n === FROM.twin || rnd(S) < 0.4) ? 2 : 1; });
  }
  S.free = count(S, 'pad'); S.twice = count(S, 'himem');
  for (const c of S.grid) if (c.t === LASER) c.n = Math.floor(rnd(S) * 3);   // some charge to start with
  if (world(n).includes(TEE)) S.wild = WILD;
  if (active(cards, 'plant')) S.energy = Math.min(MAX_ENERGY, S.energy + 8);
  if (active(cards, 'clean')) {
    const bad = S.floor.flatMap((f, i) => f ? [i] : []);
    for (let k = Math.floor(bad.length / 3); k > 0; k--) S.floor[bad.splice(Math.floor(rnd(S) * bad.length), 1)[0]] = 0;
  }
  if (active(cards, 'overkill')) place(1, i => { S.grid[i] = { id: S.grid[i].id, t: MAGNET }; });
  place(count(S, 'boot'), i => { S.grid[i].s = pick(S, ['row', 'col', 'bomb']); });
  if (n === FROM.hot) place(4, i => { S.grid[i].hot = 1; });
  if (n === FROM.special) place(1, i => { S.grid[i].s = 'row'; });   // one to try out
  settle(S);
  for (let k = count(S, 'tees') + (n === FROM.tee ? 4 : S.wild ? 1 : 0); k > 0; k--) {   // T-pieces fit anywhere, so they go where they do not match at once
    const put = i => S.grid.map((c, j) => i === j ? { id: c.id, t: TEE } : c), spots = lettersFit(S).filter(i => S.grid[i].t !== TEE && !groups(put(i)).length);
    if (spots.length) S.grid = put(pick(S, spots));
  }
  aimVirus(S);
  return S;
}

export const source = S => S.back ? 'von hinten' : { up: 'von unten', left: 'von rechts', right: 'von links' }[S.dir] || 'von oben';

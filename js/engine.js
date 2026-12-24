// Pure game logic: no DOM, no sound. State S is JSON, randomness lives in S.rng.
// Win, crash and open goals are derived from S, not stored.
import { MINIS, lostMini } from './minis.js';
export const W = 8, N = 64, MAX_ENERGY = 20, STAGGER = 16;
export const DISK = 0, CHIP = 1, JOY = 2, TAPE = 3, FAN = 4, BAT = 5, VIRUS = 'v', MAGNET = 'm', TERM = 't', MAIL = 'l', CD = 'c', STONE = 'x', OFF = 6;   // bolted block and off switch: only in the puzzle book
// Tiles that join later. Each stands in for an older one (KIN): same family, so cards, workshop and tools count both. The T-piece has no family.
export const MOUSE = 7, MONITOR = 8, MODEM = 9, RAM = 10, PRINTER = 11, LASER = 12, PAGER = 13, TEE = 14, STAMP = 15;
export const NEW = { mouse: MOUSE, modem: MODEM, printer: PRINTER, monitor: MONITOR, tee: TEE, pager: PAGER, stamp: STAMP, laser: LASER, ram: RAM };   // by key in FROM
export const KIN = { [MOUSE]: JOY, [PRINTER]: JOY, [PAGER]: JOY, [MONITOR]: DISK, [MODEM]: TAPE, [STAMP]: TAPE, [RAM]: CHIP, [LASER]: BAT };
export const kin = t => KIN[t] ?? t;
export const MAX_FREE = 3, PRINTS = 3, MAX_CHARGE = 3, DRAG_COOL = 4;   // free swaps you can keep, tiles a printer match turns, charge of a laser
// Level at which each feature unlocks. Logic, level generator, display and Atto all derive from this.
// From level 11 on something new comes every two to four levels, never two in a row (see test/pace.js). Bonus games keep the levels ending in 7, bosses the tens.
export const FROM = { special: 3, cards: 4, heat: 5, bonus: 7, tools: 11, boss: 10, mouse: 13, sector: 16, workshop: 19, side: 23, printer: 25, puzzle: 27, lock: 29, depth: 32, virus: 48, defrag: 37, monitor: 39, tee: 42, cable: 45, pager: 54, scan: 57, modem: 59, mail: 62, stamp: 64, chain: 67, hot: 69, trial: 72, laser: 74, popup: 78, isdn: 82, twin: 85, flip: 88, pipe: 92, ram: 94, finale: 100 };
export const CALM_VIRUS = 60, SLOW = 2;   // up to this level viruses need that many moves to spread, later only one
export const FLIP = 4;   // gravity turns every so many moves
export const LINK_COOL = 2, LINK_HEAT = 3;   // coax cable: cooling per cleared tile while up, extra heat per move while down
export const COPY = 5, MAIL_COOL = 6, MAX_MAIL = 8;   // chain letters: one copies itself every so many moves; cooling for each delivered one
export const TRIAL = 5;   // moves a trial CD lasts
export const POPUP = 4, MAX_POPUPS = 4;   // an open ad window opens another one every so many moves
export const CHANNEL = 4, BUNDLE_COOL = 8, BUNDLE_ENERGY = 1;   // ISDN: tiles needed on each half in one move, and the reward
export const PIPE = 6, PIPE_COOL = 35;   // heat pipe: length, cooling once all of it is open
export const PICK_MORE = 2;   // the tweezers get dearer with each use in a level, so they help out but do not replace a plan
export const TOOLS = [
  { id: 'pick', name: 'Schubkarre', short: 'Karre', cost: 5, aim: true, text: `Fährt ein Feld weg. Danach kostet sie ${PICK_MORE} mehr.` },
  { id: 'solder', name: 'Kitzelfeder', short: 'Feder', cost: 9, aim: true, text: 'Kitzelt ein Tier. Dann wirbelt es herum.' },
  { id: 'spray', name: 'Schlaflied', short: 'Lied', cost: 12, aim: false, text: 'Macht alle ruhig: 25 weniger Trubel.' },
];
export const ROBOT = { id: 'robot', name: 'Flitz', cost: 0, aim: false, text: 'Macht einen guten Zug für dich. Einmal pro Level.' };
export const POCKET_COST = 6;   // energy for the solder iron with the pocket board
export const owns = (S, id) => !!S.built?.includes(id);   // stages from the workshop, see workshop.js

// Manual copy instead of structuredClone: called many times per move.
export const clone = S => ({ ...S, grid: S.grid.map(c => c && { ...c }), floor: S.floor.slice(), back: S.back?.map(c => ({ ...c })), goals: S.goals.map(g => ({ ...g })),
  boss: S.boss && { ...S.boss, plan: { ...S.boss.plan } }, stack: S.stack && { ...S.stack } });

export function rnd(S) {
  S.rng = (S.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = (S, list) => list[Math.floor(rnd(S) * list.length)];
export const count = (S, id) => S.cards.filter(c => c === id).length;
const helped = (S, turn, id) => { if (S.cards.includes(id)) turn.helped.add(id); };   // remembers which cards did something in this move, only for the display

// Two cards that work together. A combo is active while both are installed. Names and texts are in cards.js.
export const PAIRS = { water: ['sink', 'fan'], volley: ['packer', 'joy'], plant: ['akku', 'psu'], quarantine: ['scan', 'wall'], overkill: ['gfx', 'board'], mixtape: ['sound', 'tape'], sprint: ['cache', 'overclock'], clean: ['defrag', 'boot'], drive: ['turbo', 'box'], drag: ['pad', 'himem'], bypass: ['ups', 'tees'] };
export const active = (cards, pair) => PAIRS[pair].every(id => cards.includes(id));

const x = i => i % W, y = i => Math.floor(i / W);
const inside = (cx, cy) => cx >= 0 && cy >= 0 && cx < W && cy < W;
export const adjacent = (a, b) => Math.abs(x(a) - x(b)) + Math.abs(y(a) - y(b)) === 1;
const neighbours = i => [[1, 0], [-1, 0], [0, 1], [0, -1]]
  .filter(([dx, dy]) => inside(x(i) + dx, y(i) + dy)).map(([dx, dy]) => i + dx + dy * W);
export const area = (i, r) => [...Array(N).keys()].filter(j => Math.abs(x(i) - x(j)) <= r && Math.abs(y(i) - y(j)) <= r);
export const row = (i, r = 0) => [...Array(N).keys()].filter(j => Math.abs(y(i) - y(j)) <= r);
export const col = (i, r = 0) => [...Array(N).keys()].filter(j => Math.abs(x(i) - x(j)) <= r);
export const plain = c => c && typeof c.t === 'number' && !c.s && !c.lock;

// Coax cable: S.cable holds its two end cells. The network is up while a terminator sits on both.
// Terminators never move. A blast knocks them off; clearing the tile on an open end screws a new one on.
export const linkUp = S => S.cable.every(i => S.grid[i]?.t === TERM);
export const cableCells = S => S.cable ? (S.cable[1] - S.cable[0] < W ? row : col)(S.cable[0]) : [];
const linkDown = S => !!S.cable && !linkUp(S);

// Chain letters are delivered at the edge where tiles come to rest.
export const tray = S => lanes(S).map(lane => lane[0]);
const letters = S => S.grid.flatMap((c, i) => c?.t === MAIL ? [i] : []);
export const lettersFit = S => S.grid.flatMap((c, i) => plain(c) && !tray(S).includes(i) ? [i] : []);   // tiles that can turn into a letter

// Trial CD: S.trial is the number of the last move it is good for.
export const trialLeft = S => Math.max(0, (S.trial || 0) - S.moves);

// Pager and memory: S.still and S.twice are the numbers of the last move they are good for, S.free counts swaps that need no match.
export const lasts = (S, k) => Math.max(0, (S[k] || 0) - S.moves);

// Ad windows: S.popups holds the top left cell of each. Tiles below stay in play, they only cannot be swapped.
export const covered = p => [p, p + 1, p + W, p + W + 1];
export const blocked = (S, i) => !!S.popups && S.popups.some(p => covered(p).includes(i));
export function openPopup(S) {
  const taken = S.popups.flatMap(covered), spots = [...Array(N).keys()].filter(i => x(i) < W - 1 && y(i) < W - 1 && !covered(i).some(c => taken.includes(c)));
  const i = pick(S, spots);
  S.popups = [...S.popups, i];
  return i;
}

const across = i => i - x(i) + W - 1 - x(i);   // same row, other side

// ISDN: the left and the right half of the board are the two channels.
const channel = i => x(i) < W / 2 ? 0 : 1;

// Heat pipe: { cells, open }. A bent tube that never touches itself.
export function layPipe(S) {
  for (;;) {
    const cells = [Math.floor(rnd(S) * N)];
    while (cells.length < PIPE) {
      const free = neighbours(cells.at(-1)).filter(i => !cells.includes(i) && neighbours(i).filter(j => cells.includes(j)).length === 1);
      if (!free.length) break;
      cells.push(pick(S, free));
    }
    if (cells.length === PIPE) return { cells, open: [] };
  }
}

// The last boss has three parts. Each brings back things the player has met before. The part follows from its energy.
export const FINALE = [
  { name: 'Küken-Alarm', acts: ['mail', 'lock', 'virus'] },
  { name: 'Regenwetter', acts: ['popup', 'drain', 'turn'] },
  { name: 'Ameisen-Party', acts: ['fire', 'heat'] },
];
export const RETURN = 12;   // damage of a letter that goes back to the last boss
export const phase = S => S.boss?.finale ? Math.min(FINALE.length - 1, Math.floor((S.boss.max - S.boss.hp) * FINALE.length / S.boss.max)) : 0;

// Heat of the next move. Water cooling: every 5th move is free. Sprint: the first two moves are free.
const freeMove = S => (active(S.cards, 'water') && S.moves % 5 === 4) || (active(S.cards, 'sprint') && S.moves < 2) || lasts(S, 'still') > 0;
export const heatPerMove = S => freeMove(S) || S.cheat === 'cool' ? 0 : S.heatStep && Math.max(2, S.heatStep - count(S, 'sink') + count(S, 'overclock')) + S.grid.filter(c => c?.hot).length + (linkDown(S) ? LINK_HEAT : 0);
export const toolCost = (S, tool) => !tool.cost || S.cheat === 'energy' ? 0 : Math.max(2, (tool.id === 'solder' && owns(S, 'pocket') ? POCKET_COST : tool.cost + (tool.id === 'pick' ? PICK_MORE * (S.picked || 0) : 0)) - 2 * count(S, 'psu'));
export const left = (S, g) => ({
  collect: () => Math.max(0, g.need - g.have),
  sector: () => S.floor.reduce((a, b) => a + b, 0),
  virus: () => S.grid.filter(c => c?.t === VIRUS).length,
  mail: () => letters(S).length,
  boss: () => Math.max(0, S.boss.hp),
  clear: () => Math.max(0, g.need - g.have),
  mini: () => MINIS[S.mini.k].left(S.mini),
})[g.k]();
export const won = S => S.goals.every(g => left(S, g) === 0);
export const bonus = S => !!(S.stack || S.puzzle || S.mini);   // bonus games: no heat, no refill, no special tiles
export const crashed = S => S.heat >= 100 && !won(S);

// During a level with heat, new tiles are more often fans while the board holds only a few, so cooling never runs dry. The help fades out by level 50.
const FEW_FANS = 8;
const fanShort = S => S.moves > 0 && S.heatStep > 0 && S.types.includes(FAN) && S.grid.filter(c => c?.t === FAN).length < FEW_FANS;
export function newTile(S) { return { id: S.next++, t: S.wild && rnd(S) < S.wild ? TEE : fanShort(S) && rnd(S) < 0.3 - S.level * 0.006 ? FAN : pick(S, S.types), ...(S.spark && rnd(S) < S.spark && { hot: 1 }) }; }

// Off switches only clear once nothing else is left (bolted blocks do not count).
const waiting = grid => grid.some(c => c && c.t !== OFF && c.t !== STONE);
// Runs of 3 or more; crossing runs of the same kind become one group. A T-piece takes the kind of its run and can belong to two. Letters match too, but only each other.
export function groups(grid) {
  const runs = [], wait = grid.some(c => c?.t === OFF) && waiting(grid);
  for (const [step, startOk] of [[1, i => x(i)], [W, i => y(i)]]) {
    for (let i = 0; i < N; i++) {
      let t = grid[i]?.t;
      const before = startOk(i) ? grid[i - step]?.t : undefined;
      if ((typeof t !== 'number' && t !== MAIL) || (wait && t === OFF) || before === t || (before === TEE && t !== MAIL)) continue;
      const cells = [i];
      for (let p = startOk(i) + 1, j = i + step; p < W; p++, j += step) {
        const u = grid[j]?.t;
        if (t === TEE && typeof u === 'number') t = u; else if (u !== t && (u !== TEE || t === MAIL)) break;
        cells.push(j);
      }
      if (cells.length >= 3 && !(grid[i].t === TEE && before === t)) runs.push({ t, cells, dirs: [step], long: cells.length });
    }
  }
  const out = [];
  for (const r of runs) {
    const hit = out.filter(g => g.t === r.t && g.cells.some(c => r.cells.includes(c)));
    for (const g of hit) {
      out.splice(out.indexOf(g), 1);
      r.cells = [...new Set([...r.cells, ...g.cells])];
      r.dirs = [...new Set([...r.dirs, ...g.dirs])];
      r.long = Math.max(r.long, g.long);
    }
    out.push(r);
  }
  return out;
}

// Lanes per fall direction; each lane starts where the tiles come to rest.
const LINE = [...Array(W).keys()], REV = LINE.slice().reverse();
const LANES = {
  down: LINE.map(a => REV.map(b => b * W + a)), up: LINE.map(a => LINE.map(b => b * W + a)),
  right: LINE.map(a => REV.map(b => a * W + b)), left: LINE.map(a => LINE.map(b => a * W + b)),
};
const TURN = { down: 'left', left: 'up', up: 'right', right: 'down' };
export const lanes = S => LANES[S.dir] || LANES.down;
// Cells of a lane that tiles can fall through. Tiles pass terminators, but pile up on bolted blocks.
const parts = (S, lane) => lane.reduce((out, i) => { if (S.grid[i]?.t === STONE) out.push([]); else if (S.grid[i]?.t !== TERM) out.at(-1).push(i); return out; }, [[]]);

// Bonus game rule: three or more of a kind that touch side by side count in any shape, corners included.
export function clusters(grid) {
  const seen = new Set(), out = [];
  for (let i = 0; i < N; i++) {
    if (!grid[i] || seen.has(i)) continue;
    const cells = [i];
    seen.add(i);
    for (const c of cells) for (const n of neighbours(c)) if (!seen.has(n) && grid[n]?.t === grid[i].t) { seen.add(n); cells.push(n); }
    if (cells.length >= 3) out.push({ t: grid[i].t, cells, dirs: [], long: 0 });
  }
  return out;
}

const swapped = (grid, a, b) => { const g = grid.slice(); [g[a], g[b]] = [g[b], g[a]]; return g; };
const movable = c => c && !c.lock && c.t !== VIRUS && c.t !== TERM && c.t !== STONE;
export function legal(S, a, b) {
  const A = S.grid[a], B = S.grid[b];
  if (S.puzzle?.left === 0 || !adjacent(a, b) || !movable(A) || !movable(B) || blocked(S, a) || blocked(S, b)) return false;
  return !!(A.s || B.s || [A.t, B.t].some(t => t === MAGNET || t === CD)) || groups(swapped(S.grid, a, b)).length > 0;
}
// A free swap from a mouse match: any two neighbours, even without a match.
export const canSlide = (S, a, b) => S.free > 0 && !bonus(S) && adjacent(a, b) && movable(S.grid[a]) && movable(S.grid[b]) && !blocked(S, a) && !blocked(S, b) && !legal(S, a, b);
export function slide(from, a, b) {   // costs no move and no heat
  const S = clone(from), turn = newTurn(from);
  S.free--;
  if (active(S.cards, 'drag')) S.heat = Math.max(0, S.heat - DRAG_COOL);
  S.grid = swapped(S.grid, a, b);
  snap(S, turn, { k: 'slide', a, b });
  return finish(S, turn);
}
export function moves(S) {
  const out = [];
  for (let i = 0; i < N; i++) for (const j of [i + 1, i + W]) if (j < N && legal(S, i, j)) out.push([i, j]);
  return out;
}

export function settle(S) {   // shuffles until there is no ready match but at least one move
  for (let tries = 0; tries < 200; tries++) {
    if (!groups(S.grid).length && moves(S).length) return;
    if (tries === 100) {   // hardly a free tile left: a board without any move would be a dead end, so everything that blocks goes
      if (S.popups) S.popups = [];
      S.grid = S.grid.map(c => [VIRUS, MAIL].includes(c?.t) ? { id: c.id, t: pick(S, S.types) } : c?.lock ? { ...c, lock: 0 } : c);
    }
    const idx = S.grid.map((c, i) => i).filter(i => plain(S.grid[i]));
    for (let k = idx.length - 1; k > 0; k--) {
      const j = Math.floor(rnd(S) * (k + 1));
      [S.grid[idx[k]], S.grid[idx[j]]] = [S.grid[idx[j]], S.grid[idx[k]]];
    }
    if (tries > 40) for (const i of idx) S.grid[i].t = pick(S, S.types);
  }
}
const pace = S => S.level <= CALM_VIRUS ? SLOW : 1;
export const untilSpread = S => pace(S) - S.moves % pace(S);   // moves until the marked tile is infected
export function aimVirus(S) {
  const spots = S.grid.flatMap((c, i) => c?.t === VIRUS ? neighbours(i).filter(j => plain(S.grid[j])) : []);
  S.target = spots.length ? S.grid[pick(S, spots)].id : 0;
}
// Attacks a boss may know, with the level from which the player has seen the effect.
const PRANKS = 20;   // the first boss only wants to laugh, it has no attacks
export const ATTACKS = { heat: PRANKS, drain: PRANKS, virus: FROM.virus, lock: FROM.lock, turn: FROM.flip, fire: FROM.hot, popup: FROM.popup };
// How strong an attack is: degrees, energy or number of tiles.
export const force = (S, act) => act === 'heat' ? 10 + Math.min(12, S.boss.rank * 2) : act === 'drain' ? S.boss.rank > 8 ? 10 : 6
  : act === 'popup' ? 2 : act === 'mail' ? 3 : (act === 'virus' ? 1 : 3) + Math.min(3, Math.ceil(S.boss.rank / 2));
export const nextIntent = (S, acts) => ({ act: pick(S, acts), in: 3 });

function blastOf(S, i, c) {
  if (c.t === MAGNET) {
    const t = pick(S, S.types);
    return S.grid.flatMap((d, j) => d?.t === t ? [j] : []);
  }
  if (c.s === 'row') return row(i, count(S, 'gfx'));
  if (c.s === 'col') return col(i, count(S, 'gfx'));
  return area(i, 1 + count(S, 'board'));
}

function hurt(S, turn, dmg) {   // the last boss always goes through all of its parts
  const B = S.boss, floor = B.finale ? B.max * (FINALE.length - 1 - turn.phase) / FINALE.length : -Infinity;
  B.hp = Math.max(floor, B.hp - dmg); turn.dealt += dmg;
}

export function deliver(S, turn) {   // a letter reaches its reader
  S.heat = Math.max(0, S.heat - MAIL_COOL);
  if (S.boss) hurt(S, turn, RETURN);
}

function removeTile(S, turn, i, c, home) {   // home: letters that matched, they are delivered from anywhere
  if (S.floor[i]) S.floor[i]--;
  if (c.t === VIRUS) { turn.killed++; return; }
  if (c.t === TERM) return;
  if (c.t === CD) { S.trial = S.moves + TRIAL; return; }
  if (c.t === MAIL) {
    if (!home.includes(i) && !tray(S).includes(i)) return;   // taken out before: gone, but nobody says thanks
    deliver(S, turn);
    return;
  }
  if (kin(c.t) === CHIP) S.chips = (S.chips || 0) + 1;
  for (const g of S.goals) if (g.k === 'clear') g.have++;
  const m = turn.twice ? 2 : 1, twice = m * (rnd(S) < 0.2 * count(S, 'packer') ? 2 : 1);
  if (twice > m && S.goals.some(g => g.k === 'collect' && g.t === c.t && g.have < g.need)) helped(S, turn, 'packer');
  for (const g of S.goals) if (g.k === 'collect' && g.t === c.t) g.have = Math.min(g.need, g.have + twice);
  if (c.t === FAN) helped(S, turn, 'fan');
  if (c.t === BAT) helped(S, turn, 'akku');
  if (c.t === FAN) S.heat = Math.max(0, S.heat - m * (2 + count(S, 'fan')));
  if (c.t === BAT) S.energy = Math.min(MAX_ENERGY, S.energy + m * (1 + 0.5 * count(S, 'akku')));
  if (c.t === LASER && c.n) S.energy = Math.min(MAX_ENERGY, S.energy + m * (c.n + 0.5 * count(S, 'akku')));
  if (S.boss) {
    const dmg = m * (c.t === S.boss.weak ? 3 : 1) * (1 + 0.5 * count(S, 'overclock')) * (turn.soft ? 0.5 : 1);   // soft: a program of the AI
    hurt(S, turn, dmg);
    helped(S, turn, 'overclock');
  }
}

export function snap(S, turn, step) { turn.steps.push({ ...step, S: clone(S) }); }

// Removes hits (including chained special tiles) and places new special tiles.
export function clear(S, turn, hits, made = [], start = [], did = []) {   // did: abilities of the tiles matched, for the display
  const queue = [...hits], done = new Set(), gone = [], blasts = [...start];
  const home = did.flatMap(d => d.t === MAIL ? d.cells : []), wait = waiting(S.grid), heat = S.heat, score = S.score, cable = S.cable && linkUp(S) ? cableCells(S) : [];
  for (let i; (i = queue.shift()) !== undefined;) {
    const c = S.grid[i];
    if (!c || done.has(i)) continue;
    if (c.t === TERM && !blasts.some(b => b.cells.includes(i))) continue;   // only a blast is strong enough
    if ((c.t === MAIL || blocked(S, i)) && !(c.t === MAIL && S.mail && tray(S).includes(i)) && blasts.some(b => b.k !== 'magnet' && b.cells.includes(i))) continue;   // letters and tiles below an ad window survive blasts
    if (c.t === STONE || (c.t === OFF && wait)) continue;
    done.add(i);
    if (c.lock) { S.grid[i] = { ...c, lock: c.lock - 1 }; gone.push({ i, t: 'lock' }); continue; }
    gone.push({ i, t: c.t });
    if (c.s || c.t === MAGNET) {
      const cells = blastOf(S, i, c);
      blasts.push({ k: c.s || 'magnet', i, cells });
      queue.push(...cells);
      if (c.s) helped(S, turn, c.s === 'bomb' ? 'board' : 'gfx');
      if (S.floor.some(Boolean)) helped(S, turn, 'defrag');
      for (let n = count(S, 'defrag'); n > 0; n--) {
        const bad = S.floor.flatMap((f, j) => f ? [j] : []);
        if (bad.length) S.floor[pick(S, bad)]--;
      }
    }
    removeTile(S, turn, i, c, home);
    if (cable.includes(i) && c.t !== TERM) S.heat = Math.max(0, S.heat - LINK_COOL);
    S.grid[i] = S.cable?.includes(i) && c.t !== TERM ? { id: S.next++, t: TERM } : null;
  }
  for (const m of made) if (!S.grid[m.i]) S.grid[m.i] = { id: S.next++, t: m.t, ...(m.s && { s: m.s }), ...(m.full && { full: 1 }) };
  const hit = gone.filter(g => g.t !== 'lock').map(g => g.i);
  for (const i of new Set(hit.flatMap(neighbours))) if (S.grid[i]?.t === LASER) S.grid[i].n = Math.min(MAX_CHARGE, (S.grid[i].n || 0) + 1);
  for (const i of hit) turn.lines[channel(i)]++;
  if (S.popups) S.popups = S.popups.filter(p => !hit.some(i => covered(p).some(c => c === i || adjacent(c, i))));
  const open = S.pipe?.cells.filter(i => S.pipe.open.includes(i) || hit.includes(i)), flushed = open?.length === PIPE;
  if (open) S.pipe = { cells: S.pipe.cells, open };
  if (turn.chain >= 3) {
    helped(S, turn, 'sound');
    S.heat = Math.max(0, S.heat - 3 * count(S, 'sound'));
    if (active(S.cards, 'mixtape')) S.energy = Math.min(MAX_ENERGY, S.energy + 2);
  }
  S.score += 10 * gone.length * turn.chain;
  snap(S, turn, { k: 'clear', gone, blasts, made: made.map(m => m.i), chain: turn.chain, pts: S.score - score, cool: heat - S.heat, lines: turn.lines.slice(), did });
  if (flushed) {
    S.heat = Math.max(0, S.heat - PIPE_COOL); S.pipe = { cells: S.pipe.cells, open: [] };
    snap(S, turn, { k: 'flush' });
  }
  if (S.back) {   // depth: the tile behind moves forward
    for (let i = 0; i < N; i++) if (!S.grid[i]) { S.grid[i] = S.back[i]; S.back[i] = newTile(S); }
  } else for (const free of lanes(S).flatMap(lane => parts(S, lane))) {
    const stack = free.map(i => S.grid[i]).filter(Boolean);
    for (const i of free) S.grid[i] = stack.shift() || (bonus(S) ? null : newTile(S));
  }
  snap(S, turn, { k: 'fall' });
}

export function cascade(S, turn, hot = []) {
  const sent = () => S.mail ? tray(S).filter(i => S.grid[i]?.t === MAIL) : [];   // letters that have reached the tray
  for (let found; ((found = (S.stack ? clusters : groups)(S.grid)).length || sent().length) && turn.chain < 40; hot = []) {
    turn.chain++;
    const hits = sent(), made = [], did = [];
    for (const g of found) {
      if (g.t === MAIL) { hits.unshift(...g.cells); did.push({ t: MAIL, i: g.cells[1], cells: g.cells }); continue; }   // first, before a blast can shield them
      hits.push(...g.cells);
      for (const c of g.cells) if (S.grid[c].t === TEE && g.t !== TEE) { S.grid[c].t = g.t; did.push({ t: TEE, i: c }); }
      for (const c of g.cells) for (const n of neighbours(c)) if (S.grid[n]?.t === VIRUS) hits.push(n);
      const spots = g.cells.filter(c => !S.cable?.includes(c));   // the ends of a cable are for terminators
      const at = spots.find(c => hot.includes(c)) ?? spots[Math.floor(spots.length / 2)];
      if (S.level < FROM.special || bonus(S)) { /* special tiles are not unlocked yet */ }
      else if (g.long >= 5) made.push({ i: at, t: MAGNET });
      else if (g.cells.some(c => S.grid[c].full)) made.push({ i: at, t: g.t, s: 'bomb' });
      else if (g.dirs.length > 1) made.push({ i: at, t: g.t, s: 'bomb' });
      else if (g.long === 4) made.push({ i: at, t: g.t, s: g.dirs[0] === 1 ? 'row' : 'col' });
      else if (turn.chain === 1 && S.moves <= S.trial) made.push({ i: at, t: g.t, s: g.dirs[0] === 1 ? 'row' : 'col' });   // trial CD: the player's own matches of three count as four
      else if (g.t === MONITOR) made.push({ i: at, t: MONITOR, full: 1 });
      if (g.t === MONITOR) did.push({ t: MONITOR, i: at });
      if (g.t === LASER) did.push({ t: LASER, i: at, n: g.cells.reduce((a, c) => a + (S.grid[c].n || 0), 0) });
      if (g.t === MOUSE) { S.free = Math.min(MAX_FREE, (S.free || 0) + 1); did.push({ t: MOUSE, i: at }); }
      if (g.t === RAM) { S.twice = Math.max(S.twice || 0, S.moves + 1); did.push({ t: RAM, i: at }); }
      if (g.t === PAGER) { S.still = S.moves + 1; did.push({ t: PAGER, i: at }); }
      if (g.t === MODEM) {   // straight across, never a letter or a tile below an ad window
        const cells = g.cells.map(across).filter(i => !g.cells.includes(i) && S.grid[i].t !== MAIL && S.grid[i].t !== TERM && !blocked(S, i));
        hits.push(...cells); did.push({ t: MODEM, i: at, cells });
      }
      if (g.t === STAMP) sendOff(S, turn, hits, did, at);
      if (g.t === PRINTER && hot.length) did.push({ t: PRINTER, i: at, g });
      for (const [id, on] of [['turbo', g.cells.length >= 4], ['tape', kin(g.t) === TAPE], ['box', kin(g.t) === DISK && g.cells.length >= 4], ['cache', kin(g.t) === CHIP]]) if (on) helped(S, turn, id);
      if (g.cells.length >= 4) S.energy = Math.min(MAX_ENERGY, S.energy + count(S, 'turbo'));
      if (kin(g.t) === TAPE) S.energy = Math.min(MAX_ENERGY, S.energy + count(S, 'tape'));
      if (kin(g.t) === DISK && g.cells.length >= 4) S.heat = Math.max(0, S.heat - 6 * count(S, 'box'));
      if (g.cells.length >= 5 && active(S.cards, 'drive')) S.heat = Math.max(0, S.heat - 12);
      if (kin(g.t) === CHIP) turn.chip = true;
      if (kin(g.t) === JOY) for (let n = count(S, 'joy') + (active(S.cards, 'volley') ? 3 : 0); n > 0; n--) {   // one more of this family comes along, from anywhere
        const more = S.grid.flatMap((c, i) => c && kin(c.t) === JOY && !c.lock && !blocked(S, i) && !hits.includes(i) && !g.cells.includes(i) ? [i] : []);
        if (more.length) { const i = pick(S, more); hits.push(i); did.push({ t: JOY, i }); helped(S, turn, 'joy'); }
      }
    }
    for (const d of did.filter(q => q.g)) print(S, d, hot, hits);
    clear(S, turn, hits, made, [], did);
  }
}
// A stamp sends one nuisance away: a letter, a virus, an ad window, a lock or a fire, in this order.
const TROUBLE = [c => c.t === MAIL, c => c.t === VIRUS, (c, i, S) => blocked(S, i), c => c.lock, c => c.hot];
function sendOff(S, turn, hits, did, at) {
  const found = TROUBLE.map(t => S.grid.flatMap((c, i) => !hits.includes(i) && t(c, i, S) ? [i] : [])).find(l => l.length), i = found && pick(S, found);
  did.push({ t: STAMP, i: at, cells: found ? [i] : [] });
  if (!found) return;
  const c = S.grid[i];
  if (blocked(S, i)) S.popups = S.popups.filter(p => !covered(p).includes(i));
  else if (c.t === MAIL) { deliver(S, turn); S.grid[i] = { id: c.id, t: pick(S, S.types) }; }
  else if (c.t === VIRUS) hits.push(i);
  else if (c.lock) S.grid[i] = { ...c, lock: 0 };
  else S.grid[i] = { ...c, hot: 0 };
}
// Printers lined up by hand: tiles around them turn into the kind they were swapped with.
function print(S, d, hot, hits) {
  const other = S.grid[hot.find(i => !d.g.cells.includes(i))], free = [...new Set(d.g.cells.flatMap(neighbours))].filter(i => plain(S.grid[i]) && !hits.includes(i) && !blocked(S, i) && S.grid[i].t !== other?.t);
  d.cells = [];
  if (plain(other)) while (free.length && d.cells.length < PRINTS) d.cells.push(...free.splice(Math.floor(rnd(S) * free.length), 1));
  for (const i of d.cells) S.grid[i] = { id: S.grid[i].id, t: other.t, ...(S.grid[i].hot && { hot: 1 }) };
  delete d.g;
}

// Two special tiles swapped with each other: bigger effect.
function combo(S, a, b) {
  const A = S.grid[a], B = S.grid[b], all = [...Array(N).keys()];
  const mag = [A, B].filter(c => c.t === MAGNET).length;
  if (mag === 2) return { hits: all, blasts: [{ k: 'magnet', i: b, cells: all }] };
  if (mag === 1) {
    const other = A.t === MAGNET ? B : A, cells = S.grid.flatMap((c, i) => c?.t === other.t ? [i] : []);
    if (other.s) for (const i of cells) if (plain(S.grid[i])) S.grid[i].s = other.s;
    return { hits: cells, blasts: [{ k: 'magnet', i: b, cells }], spent: A.t === MAGNET ? a : b };
  }
  if (A.s && B.s) {
    const bombs = [A, B].filter(c => c.s === 'bomb').length;
    const cells = bombs === 2 ? area(b, 2 + count(S, 'board')) : [...row(b, bombs), ...col(b, bombs)];
    return { hits: cells, blasts: [{ k: bombs === 2 ? 'bomb' : 'cross', i: b, cells }] };
  }
  return null;
}

function bossTurn(S, turn) {
  const B = S.boss;
  if (!B || B.hp <= 0 || B.acts?.length === 0 || turn.still || S.cheat === 'calm') return;
  if (turn.dealt >= STAGGER) { snap(S, turn, { k: 'stagger' }); return; }
  B.plan.in--;
  if (B.plan.in > 0) return;
  const { act } = B.plan, cells = [], acts = B.acts || ['virus', 'lock', 'heat'];
  if (act === 'heat') S.heat += force(S, act);
  else if (act === 'drain') S.energy = Math.max(0, S.energy - force(S, act));
  else if (act === 'turn') S.dir = TURN[S.dir] || 'left';
  else if (act === 'popup') { S.popups ||= []; for (let n = force(S, act); n > 0 && S.popups.length < MAX_POPUPS; n--) cells.push(openPopup(S)); }
  else if (act === 'mail') for (let n = Math.min(force(S, act), MAX_MAIL - letters(S).length); n > 0; n--) cells.push(post(S, pick(S, lettersFit(S))));
  else for (let n = force(S, act); n > 0; n--) {
    const free = S.grid.flatMap((c, i) => plain(c) ? [i] : []);
    const i = pick(S, free), c = S.grid[i];
    S.grid[i] = act === 'virus' ? { id: c.id, t: VIRUS } : act === 'fire' ? { ...c, hot: 1 } : { ...c, lock: 1 };
    cells.push(i);
  }
  B.weak = pick(S, S.types.filter(t => t !== B.weak));
  B.plan = nextIntent(S, acts);
  snap(S, turn, { k: 'boss', act, cells });
}

const post = (S, i) => { S.grid[i] = { id: S.grid[i].id, t: MAIL }; return i; };
// The last boss lost a third of its energy: it sweeps up its mess and starts over with new tricks. The PC gets a short rest.
function change(S, turn) {
  const n = phase(S), B = S.boss;
  if (n === turn.phase) return false;
  turn.phase = n;
  S.heat = Math.min(S.heat, 20); S.popups = []; S.mail = 0; S.target = 0;
  S.grid = S.grid.map(c => [MAIL, VIRUS].includes(c.t) ? { id: c.id, t: pick(S, S.types) } : c.lock ? { ...c, lock: 0 } : c);
  const place = (amount, made) => { for (; amount > 0; amount--) { const i = pick(S, lettersFit(S)); S.grid[i] = made(S.grid[i]); } };
  if (n === 1) { openPopup(S); openPopup(S); place(2, c => ({ id: c.id, t: CD })); }
  if (n === 2) { S.isdn = 1; S.pipe = layPipe(S); place(3, c => ({ ...c, hot: 1 })); }
  if (groups(S.grid).length) settle(S);
  B.weak = pick(S, S.types.filter(t => t !== B.weak));
  B.acts = FINALE[n].acts; B.plan = nextIntent(S, B.acts);
  snap(S, turn, { k: 'phase', n });
  return true;
}

// Letters copy themselves, open ad windows open more.
function pester(S, turn) {
  if (turn.still) return;
  if (S.mail && S.moves % COPY === 0 && letters(S).length < MAX_MAIL) {
    const free = lettersFit(S), spots = letters(S).flatMap(from => neighbours(from).filter(i => free.includes(i)).map(i => [from, i]));
    if (spots.length) snap(S, turn, { k: 'copy', cells: [post(S, pick(S, spots)[1])] });
  }
  if (S.popups?.length && S.moves % POPUP === 0 && S.popups.length < MAX_POPUPS) snap(S, turn, { k: 'popup', cells: covered(openPopup(S)) });
}

function spread(S, turn) {
  const viruses = () => S.grid.flatMap((c, i) => c?.t === VIRUS ? [i] : []);
  if (turn.killed && viruses().length && active(S.cards, 'quarantine')) {
    clear(S, turn, [pick(S, viruses())]);
    cascade(S, turn);
  }
  if (count(S, 'scan') && S.moves % (6 - count(S, 'scan')) === 0 && viruses().length) {
    turn.chain ||= 1; helped(S, turn, 'scan');
    clear(S, turn, [pick(S, viruses())], [], []);
    cascade(S, turn);
  }
  const i = S.grid.findIndex(c => c.id === S.target);
  if (turn.still) return;
  if (viruses().length && !turn.killed && i >= 0 && untilSpread(S) === pace(S) && plain(S.grid[i]) && rnd(S) >= 0.25 * count(S, 'wall')) {
    S.grid[i] = { id: S.grid[i].id, t: VIRUS };
    snap(S, turn, { k: 'spread', i });
    aimVirus(S);
  } else if (i < 0 || !viruses().length || !plain(S.grid[i])) aimVirus(S);
}

export function finish(S, turn) {
  if (S.cheat === 'cool') S.heat = 0;   // cheat: from a trainer module, see trainer.js
  if (S.isdn && Math.min(...turn.lines) >= CHANNEL) {
    S.heat = Math.max(0, S.heat - BUNDLE_COOL); S.energy = Math.min(MAX_ENERGY, S.energy + BUNDLE_ENERGY);
    snap(S, turn, { k: 'bundle' });
  }
  if (!won(S) && S.heat >= 100 && count(S, 'ups') && !S.upsUsed) {
    helped(S, turn, 'ups');
    S.upsUsed = true; S.heat = active(S.cards, 'bypass') ? 30 : 60; snap(S, turn, { k: 'ups' });
  }
  if (!won(S) && !moves(S).length) { settle(S); snap(S, turn, { k: 'shuffle' }); }
  snap(S, turn, { k: 'end', helped: [...turn.helped] });
  return { S, steps: turn.steps };
}
function setOff(S, turn, a, b) {   // a special tile that was swapped but is not part of a match
  const loose = [a, b].filter(i => (S.grid[i].s || S.grid[i].t === CD) && !groups(S.grid).some(g => g.cells.includes(i)));
  if (loose.length) { turn.chain = 1; clear(S, turn, loose); }
}
export const newTurn = S => ({ steps: [], chain: 0, killed: 0, dealt: 0, chip: false, lines: [0, 0], phase: phase(S), helped: new Set() });   // lines: tiles cleared per ISDN channel

export function move(from, a, b, free = false) {
  const S = clone(from), turn = newTurn(from);
  const cost = free ? 0 : heatPerMove(S);
  turn.twice = lasts(S, 'twice') > 0; turn.still = lasts(S, 'still') > 0;
  S.moves++;
  S.heat += cost;
  if (cost) helped(S, turn, 'sink');
  perform(S, turn, a, b);
  if (turn.chip) S.heat = Math.max(0, S.heat - Math.round(cost * 0.5 * count(S, 'cache')));
  answer(S, turn);
  return finish(S, turn);
}
export function perform(S, turn, a, b) {   // the swap and everything it sets off
  const two = combo(S, a, b);
  S.grid = swapped(S.grid, a, b);
  snap(S, turn, { k: 'swap', a, b });
  if (two) {
    turn.chain = 1;
    // positions refer to the board after the swap
    const map = i => i === a ? b : i === b ? a : i;
    const isMagnet = two.spent !== undefined;
    const spent = isMagnet ? map(two.spent) : -1;
    if (isMagnet) { S.grid[spent] = null; }
    else for (const i of [a, b]) S.grid[i] = { id: S.grid[i].id, t: S.grid[i].t === MAGNET ? DISK : S.grid[i].t };
    clear(S, turn, isMagnet ? two.hits.map(map) : [a, b, ...two.hits], [], two.blasts);
  } else {
    setOff(S, turn, a, b);
  }
  cascade(S, turn, [a, b]);
}
export function answer(S, turn) {   // what the boss, viruses, letters and gravity do after a move
  if (won(S)) return;
  if (!change(S, turn)) { bossTurn(S, turn); spread(S, turn); pester(S, turn); }
  if (groups(S.grid).length) { cascade(S, turn); if (!won(S)) change(S, turn); }   // a new letter may complete a line
  if (S.flip && S.moves % FLIP === 0) { S.dir = TURN[S.dir]; snap(S, turn, { k: 'flip' }); }
}

// Tiles the solder iron changes when it is used on tile i. The workshop makes the first use in a level bigger.
export function reach(S, i) {
  const right = x(i) < W - 1 ? 1 : -1, below = y(i) < W - 1 ? W : -W, block = [i, i + right, i + below, i + right + below];
  const cells = S.soldered ? [i] : owns(S, 'pc') ? owns(S, 'pocket') ? row(i) : [...new Set([...row(i), ...col(i)])]
    : owns(S, 'pocket') ? block : owns(S, 'board') ? row(i) : owns(S, 'chip') ? block : owns(S, 'silicon') ? [i, i + right] : [i];
  return cells.filter(j => plain(S.grid[j]) && !blocked(S, j));
}
export function canUse(S, tool, i) {
  if (tool.id === 'robot') return owns(S, 'robot') && !S.robot;
  if (S.energy < toolCost(S, tool)) return false;
  return !tool.aim || (tool.id === 'pick' ? !!S.grid[i] && S.grid[i].t !== TERM : reach(S, i).length > 0);
}
export function use(from, tool, i) {   // tools cost energy but no move
  const S = clone(from), turn = newTurn(from);
  S.energy -= toolCost(S, tool); S.used++;
  if (tool.cost) helped(S, turn, 'psu');
  if (tool.id === 'spray') { S.heat = Math.max(0, S.heat - 25); snap(S, turn, { k: 'spray' }); }
  if (tool.id === 'solder') { const cells = reach(S, i); for (const j of cells) S.grid[j].s = 'bomb'; S.soldered = 1; snap(S, turn, { k: 'solder', cells }); }
  if (tool.id === 'pick') { S.picked = (S.picked || 0) + 1; turn.chain = 1; clear(S, turn, [i]); cascade(S, turn); change(S, turn); }
  return finish(S, turn);
}

// Bonus game: no swaps, no heat. Straight modules of three tiles drop in from above.
// A piece is { cells: [[column, row], ...], t: [kind, ...] }. Every tile falls on its own until it lands.
const turned = p => {   // a quarter turn, shifted back to the top left corner
  const c = p.cells.map(([a, b]) => [-b, a]), x0 = Math.min(...c.map(q => q[0])), y0 = Math.min(...c.map(q => q[1]));
  return { cells: c.map(([a, b]) => [a - x0, b - y0]), t: p.t };
};
export const newPiece = S => {
  let p = { cells: [[0, 0], [1, 0], [2, 0]], t: [0, 0, 0].map(() => pick(S, S.types)) };
  for (let n = Math.floor(rnd(S) * 4); n > 0; n--) p = turned(p);
  return p;
};
export const width = p => Math.max(...p.cells.map(c => c[0])) + 1;
export const landing = (S, at) => {   // board index for each tile of the piece, -1 if the column is full
  const { cells } = S.stack.piece;
  return cells.map(([a, b]) => LANES.down[at + a].filter(i => !S.grid[i])[cells.filter(q => q[0] === a && q[1] > b).length] ?? -1);
};
export const canDrop = (S, at) => at >= 0 && at + width(S.stack.piece) <= W && !landing(S, at).includes(-1);
export function turnPiece(from) {
  const S = clone(from);
  S.stack.piece = turned(S.stack.piece);
  return S;
}
// The best column for the piece: where most tiles go, else where it lands deepest. gone: how many tiles go.
export const bestDrop = S => LINE.filter(at => canDrop(S, at)).map(at => ({ at, gone: drop(S, at).steps.reduce((n, q) => n + (q.gone?.length || 0), 0), deep: Math.min(...landing(S, at)) })).sort((a, b) => b.gone - a.gone || b.deep - a.deep)[0];
export function bonusOver(S) {
  if (S.mini) return won(S) || lostMini(S.mini);
  if (S.puzzle) return won(S);   // stuck is not over: undo and restart always help
  if (won(S) || S.stack.left === 0) return true;
  for (let n = 0; n < 4; n++, S = turnPiece(S)) if (LINE.some(at => canDrop(S, at))) return false;
  return true;
}
export function drop(from, at) {
  const S = clone(from), turn = newTurn(from);
  S.moves++; S.stack.left--;
  landing(S, at).forEach((i, k) => { S.grid[i] = { id: S.next++, t: S.stack.piece.t[k] }; });
  S.stack.piece = S.stack.next; S.stack.next = newPiece(S);
  snap(S, turn, { k: 'fall' });
  cascade(S, turn);
  snap(S, turn, { k: 'end' });
  return { S, steps: turn.steps };
}

// Puzzle bonus game: a few tiles, a fixed number of swaps. Each state links to the one before, so undo just steps back.
export function solveMove(from, a, b) {
  const S = clone(from), turn = newTurn(from);
  S.moves++; S.puzzle = { ...S.puzzle, left: S.puzzle.left - 1, prev: from };
  S.grid = swapped(S.grid, a, b);
  snap(S, turn, { k: 'swap', a, b });
  setOff(S, turn, a, b);
  cascade(S, turn);
  snap(S, turn, { k: 'end' });
  return { S, steps: turn.steps };
}
export const undo = S => S.puzzle.prev || S;
export const restart = S => S.puzzle.prev ? restart(S.puzzle.prev) : S;

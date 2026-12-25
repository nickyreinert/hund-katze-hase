// Board canvas: tiles, animations, particles. Logical resolution 208×208.
import { DISK, JOY, TAPE, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, TEE, STAMP, CHIP, W, N, VIRUS, MAGNET, TERM, MAIL, CD, FAN, STONE, CHANNEL, BUNDLE_COOL, PIPE_COOL, FINALE, force, lanes, landing, canDrop, linkUp, cableCells, tray, blocked, trialLeft, width } from './engine.js';
import { createTable } from './table.js';
import { createBooms } from './boom.js';
import { createDuel } from './duel.js';
import { ant, tiles, face, outline, attackArt, locked, grey, popup, sector, COLOUR, put } from './sprites.js';
import { theme } from './themes.js';
import { sectorOf } from './levels.js';
import { PROGRAMS } from './ai.js';
const CELL = 26, SIZE = CELL * W;
const px = i => (i % W) * CELL, py = i => Math.floor(i / W) * CELL;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Short vibration on devices that can do it.
export const canBuzz = 'vibrate' in navigator && matchMedia('(any-pointer: coarse)').matches;
export const buzz = (opts, pattern) => canBuzz && opts.vibrate && navigator.vibrate(pattern);

// Abilities of matched tiles: sound, and a short text where the tile leaves something behind.
const SOUND = { [MOUSE]: 'click', [MONITOR]: 'tube', [MODEM]: 'dial', [RAM]: 'memory', [PRINTER]: 'print', [LASER]: 'laser', [PAGER]: 'beep', [TEE]: 'snap', [STAMP]: 'stamp', [MAIL]: 'mail' };
const GIFT = { [JOY]: () => 'Ich auch!', [MOUSE]: () => 'Freier Hüpfer!', [RAM]: () => 'Doppelt!', [PAGER]: () => 'Psst!', [LASER]: d => d.n && `+${d.n} Knochen` };

// covered: a full screen menu hides the board, so there is nothing to draw.
// own: only for two players, see duo.js. flip: the board is upside down, counted: where a collected tile flies to.
export function createView(canvas, audio, opts, covered, own) {
  const g = canvas.getContext('2d');
  const sprites = new Map();   // tile id -> display position
  let S = null, parts = [], floats = [], beams = [], shake = 0, k = 1, last = 0, lines = [0, 0];   // lines: tiles cleared on each ISDN channel in the last move
  const ui = { sel: -1, cursor: -1, hint: null, aim: false, look: null, ghost: -1, goal: -1, best: null, mark: false, drag: null };   // mark, drag: mini-games
  const table = createTable(g, ui, calm), booms = createBooms(g, CELL, W, calm);
  const duel = createDuel(canvas, document.getElementById('goals'), calm, () => speed(), () => !!own?.flip(), () => opts.cheers);
  // Calm on purpose, for people with epilepsy: the board never flashes and hardly moves, nothing blinks faster than once a second. node tools/ruhe.cjs measures it.
  const nudge = v => { if (!calm.matches) shake = Math.max(shake, Math.min(2, v / 5)); };

  const fit = () => { k = Math.max(1, Math.ceil(canvas.clientWidth * devicePixelRatio / SIZE)); canvas.width = canvas.height = SIZE * k; };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  // While the AI runs: prog = { n: step, pace, damage, cool, shots, skipped }. Its steps are squeezed into a fixed time, and one sum is shown at the end instead of a number for each match.
  let prog = null, veil = 0, scan = -1, tape = 0;   // veil: how dark the board is, scan: height of the line that looks at it, tape: arrows while going back
  let rush = false;   // somebody wants to go on: the rest of the animation runs in no time
  const waits = new Set();
  const speed = () => rush ? 0.02 : 100 / (opts.tempo ?? 100) * (prog?.pace ?? 1);
  const wait = ms => new Promise(r => { const done = () => { waits.delete(done); clearTimeout(id); r(); }, id = setTimeout(done, ms * speed()); waits.add(done); });
  const hurry = () => { rush = true; for (const done of waits) done(); };

  function show(state) {   // adopt without animation
    S = state; lines = [0, 0]; sprites.clear();
    canvas.parentElement.classList.toggle('small', !!S.grid[0]?.out);
    S.grid.forEach((c, i) => c && sprites.set(c.id, { x: px(i), y: py(i), z: 1 }));
  }
  function burst(i, t, n = 7, [x, y] = [px(i) + 13, py(i) + 13]) {
    n = calm.matches ? 2 : Math.ceil(n / 2);
    for (; n > 0; n--) {
      const a = Math.random() * 6.3, v = 30 + Math.random() * 95;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 45, s: 1 + Math.random() * 3 | 0, c: COLOUR[t], life: 0.35 + Math.random() * 0.4 });
    }
  }
  const say = (text, x, y, c = '#fff8e6', size = 16) => floats.push({ text, x, y, c, size: S.grid[0]?.out ? size * 0.75 : size, life: 1 });   // a small board is shown larger
  const cheer = (...text) => { if (opts.cheers) say(...text); };   // praise, points and sums: nobody needs them to play, so they are off until somebody turns them on

  function tween(ms, ease, items) {
    return new Promise(done => {
      const from = items.map(({ sp }) => ({ x: sp.x, y: sp.y, z: sp.z })), t0 = performance.now(), len = Math.max(1, ms * speed());
      const frame = now => {
        const t = rush ? 1 : Math.min(1, Math.max(0, (now - t0) / len));
        items.forEach(({ sp, to }, n) => { for (const key in to) sp[key] = from[n][key] + (to[key] - from[n][key]) * ease(t); });
        t < 1 ? requestAnimationFrame(frame) : done();
      };
      requestAnimationFrame(frame);
    });
  }
  const smooth = t => t * t * (3 - 2 * t);
  const drop = t => t < 0.8 ? (t / 0.8) ** 2 : 1 - Math.sin((t - 0.8) / 0.2 * Math.PI) * 0.035;

  async function swapTween(a, b) {
    const A = sprites.get(S.grid[a].id), B = sprites.get(S.grid[b].id);
    await tween(120, smooth, [{ sp: A, to: { x: px(b), y: py(b) } }, { sp: B, to: { x: px(a), y: py(a) } }]);
  }
  const q3 = i => [i - W, i - 1, i, i + 1, i + W].filter(j => j >= 0 && j < N);
  const NAMES = Object.fromEntries(PROGRAMS.map(p => [p.id, p.name]));
  // Runners: each one hops on the spot, runs to the near edge, turns around and runs to the other end. A tile goes when a runner gets there, and a special tile on the way starts at that moment.
  const READY = 320, STEP = 90, GONE = 160;   // ms: hop before the start, one cell, a tile that goes
  let runners = [];
  // Where a cleared tile is counted: at a goal that collects its kind, or pillows at the bar of trouble.
  const countedAt = own?.counted || (t => { const n = S.goals.findIndex(g => g.k === 'collect' && g.t === t); return n >= 0 ? `#goals > :nth-child(${n + 1}) img` : t === FAN && S.heat > 0 && !S.boss ? '#heat ol' : ''; });
  function carry(gone) {
    const to = new Map();
    for (const { i, t } of gone) { const at = countedAt(t); if (at) to.set(at, [...(to.get(at) || []), { i, art: tiles[t] }]); }
    for (const [at, shots] of to) duel.collect(shots, () => document.querySelector(at));
  }
  async function race(q) {
    const at = new Map(), reach = (i, t) => { if (!(at.get(i) <= t)) at.set(i, t); }, runs = [], starts = new Map();
    for (const b of q.blasts) {
      const t0 = at.get(b.i) || 0;
      starts.set(b, t0);
      for (const flat of { row: [true], col: [false], cross: [true, false] }[b.k] || []) {
        const pos = i => flat ? i % W : Math.floor(i / W), here = pos(b.i), way = here < W / 2 ? -1 : 1, near = way < 0 ? here : W - 1 - here, back = t0 + READY + near * STEP * 1.5;
        const when = i => { const d = (pos(i) - here) * way; return d >= 0 ? t0 + READY + d * STEP : back - d * STEP; };
        for (const i of b.cells) if (b.k !== 'cross' || Math.abs((flat ? Math.floor(i / W) : i % W) - (flat ? Math.floor(b.i / W) : b.i % W)) <= 1) reach(i, when(i));
        runs.push({ b, art: face(S.grid[b.i]), t0, end: back + (W - near + 0.5) * STEP, where: t => {
          const run = t - t0 - READY, d = run < 0 ? 0 : run < near * STEP ? run / STEP : t < back ? near - (run - near * STEP) / STEP * 2 : -(t - back) / STEP;
          return [px(b.i) + 13 + (flat ? d * way * CELL : 0), py(b.i) + 13 + (flat ? 0 : d * way * CELL)];
        } });
      }
      if (b.k === 'bomb' || b.k === 'magnet') for (const i of b.cells) reach(i, t0 + READY);
    }
    const own = new Set(runs.map(({ b }) => b.i)), full = Math.max(...runs.map(o => o.end), ...at.values()) + GONE, len = Math.min(full, 2600) * speed(), begun = performance.now(), left = new Set(q.gone), burstAt = new Set();
    await new Promise(done => {
      const frame = now => {
        const t = rush ? full : Math.max(0, now - begun) / len * full;
        for (const [b, t0] of starts) if (t >= t0) { starts.delete(b); beams.push({ ...b, life: 1 }); audio.play(b.k === 'bomb' || b.k === 'magnet' ? b.k : 'line', { power: 1 }); }
        runners = runs.filter(o => t >= o.t0 && t < o.end).map(o => ({ art: o.art, at: o.where(t), hop: Math.abs(Math.sin((t - o.t0) / (t - o.t0 < READY ? READY : 180) * Math.PI)) * (t - o.t0 < READY ? 8 : 4) }));
        for (const c of left) {
          const gone = own.has(c.i) ? runs.find(o => o.b.i === c.i).t0 : at.get(c.i) || 0, sp = sprites.get(S.grid[c.i]?.id);
          if (t < gone) continue;
          if (c.t !== 'lock' && sp) sp.z = own.has(c.i) ? 0 : Math.max(0, 1 - (t - gone) / GONE);
          if (!burstAt.has(c)) { burstAt.add(c); burst(c.i, c.t, q.gone.length > 24 ? 4 : 7); if (burstAt.size < 20) carry([c]); }
          if (t >= gone + GONE) left.delete(c);
        }
        t < full ? requestAnimationFrame(frame) : done();
      };
      requestAnimationFrame(frame);
    });
    runners = [];
  }
  const act = {
    async slide({ a, b }) { audio.play('click'); await swapTween(a, b); },
    async swap({ a, b }) { audio.play('swap'); await swapTween(a, b); },
    async clear(q, next) {
      const power = Math.min(6, q.blasts.length + q.gone.length / 12 + (q.chain - 1) / 2) + (prog && q.blasts.length ? prog.n * 0.7 : 0), from = q.blasts[0]?.i, raced = !prog && !calm.matches && q.blasts.some(b => ['row', 'col', 'cross'].includes(b.k));
      if (raced) await race(q);
      if (!raced) q.blasts.forEach((b, n) => {
        const late = Math.min(0.35, n * 0.07);
        audio.play({ row: 'line', col: 'line', cross: 'line', bomb: 'bomb', magnet: 'magnet' }[b.k], { power, late });
        beams.push({ ...b, life: 1 });
        booms.add(b, power, late);
      });
      if (!raced) { booms.run(q.gone.filter(c => prog || !countedAt(c.t))); if (!prog) carry(q.gone); }
      if (q.blasts.length) {
        if (!raced) nudge(5 + power * 1.5);
        if (power > 2) { if (!prog) cheer(booms.word(), SIZE / 2, SIZE / 2 - 24, '#ffd447', 20 + power * 3); }
        const hit = new Set(q.gone.map(c => c.i));
        if (!raced) S.grid.forEach((c, i) => { if (c && !hit.has(i) && sprites.has(c.id)) booms.kick(sprites.get(c.id), i, from, power); });
      }
      const damage = S.boss && S.boss.hp - next.boss.hp;
      if (damage > 0) {
        const weak = q.gone.filter(c => c.t === S.boss.weak), rest = q.gone.filter(c => tiles[c.t] && c.t !== S.boss.weak), shots = [...weak, ...rest].map(({ i, t }) => ({ i, art: tiles[t] }));
        if (prog) { prog.damage += damage; prog.shots = shots; }
        else {
          duel.hit(shots, Math.round(damage), weak.length > 0);
          if (weak.length) audio.play('hurt');
        }
      }
      if (q.blasts.length || q.gone.length >= 8) buzz(opts, q.gone.length >= 20 ? 40 : 20);
      audio.play('match', { chain: q.chain, size: q.gone.length });
      if (q.gone.some(c => c.t === CHIP)) audio.play('wood');
      if (q.made.length) audio.play('made');
      if (S.cable && linkUp(S) !== linkUp(next)) {
        const up = linkUp(next);
        audio.play(up ? 'plug' : 'unplug');
        say(up ? 'Leine fest!' : 'Leine los!', SIZE / 2, SIZE / 2 + 30, up ? '#a5f0c5' : '#ff6b75', 22);
      }
      if (prog) prog.cool += q.cool; else if (q.cool > 0) audio.play('cool');
      if (q.gone.some(({ i, t }) => t === MAIL && tray(S).includes(i))) audio.play('mail');
      for (const d of new Map((q.did || []).filter(d => d.t !== LASER || d.n).map(d => [d.t, d])).values()) audio.play(SOUND[d.t]);   // each sound once
      for (const d of q.did || []) {
        const text = GIFT[d.t]?.(d);
        if (text && !prog) cheer(text, px(d.i) + 13, py(d.i) - 6, COLOUR[d.t], 18);
        if (d.t === MODEM && d.cells.length) beams.push({ k: 'row', cells: d.cells, life: 1 });
        if (d.t === PRINTER || d.t === STAMP) for (const i of d.cells) burst(i, d.t, 9);
      }
      if (next.popups?.length < S.popups?.length) audio.play('close');
      if (trialLeft(next) > trialLeft(S)) { audio.play('trial'); cheer('Das Windrad dreht sich!', SIZE / 2, SIZE / 2 + 30, '#e79bf2', 22); }
      if (next.isdn) { if (Math.min(...q.lines) >= CHANNEL && Math.min(...lines) < CHANNEL) audio.play('plug'); lines = q.lines; }
      if (!raced) for (const { i, t } of q.gone) burst(i, t, q.gone.length > 24 ? 4 : 7);
      if (q.gone.length && !prog) {
        const m = q.gone[Math.floor(q.gone.length / 2)].i;
        cheer(`+${q.pts}`, px(m) + 13, py(m) + 10);
        if (q.chain > 1) cheer(`Kette ${q.chain}!`, SIZE / 2, 60 + (q.chain % 3) * 14, '#ffd447', 14 + Math.min(12, q.chain * 2));
        if (q.cool > 0) cheer(`${q.cool} ruhiger`, px(m) + 13, py(m) + 26, '#8df1fb');
      }
      const dying = q.gone.flatMap(({ i, t }) => t === 'lock' || !S.grid[i] ? [] : [{ sp: sprites.get(S.grid[i].id), to: { z: 0 } }]).filter(d => d.sp && d.sp.z > 0);
      await tween(raced ? 60 : q.blasts.length ? 340 + power * 20 : 190, t => t < 0.3 ? -t * 0.7 : (t - 0.3) / 0.7 * 1.21 - 0.21, dying);
      next.grid.forEach((c, i) => { if (c && !sprites.has(c.id)) sprites.set(c.id, { x: px(i), y: py(i), z: 1 }); });
      S = next;
      await wait(40);
    },
    async fall(q, next) {
      const items = [];
      for (const lane of lanes(next)) {
        for (const i of lane) {
          const c = next.grid[i];
          if (!c) continue;
          if (!sprites.has(c.id)) {
            const x = px(i), y = py(i);
            sprites.set(c.id, next.back ? { x, y, z: 0.45 }   // new tiles grow while they glide in over a short way: a long fall through the board flickers
              : { up: { x, y: y + CELL, z: 0.2 }, left: { x: x + CELL, y, z: 0.2 }, right: { x: x - CELL, y, z: 0.2 } }[next.dir] || { x, y: y - CELL, z: 0.2 });
          }
          const sp = sprites.get(c.id);
          if (sp.y !== py(i) || sp.x !== px(i) || sp.z !== 1) items.push({ sp, to: { x: px(i), y: py(i), z: 1 } });
        }
      }
      S = next;
      const far = Math.max(0, ...items.map(({ sp, to }) => Math.abs(to.y - sp.y) + Math.abs(to.x - sp.x))) / CELL;
      await tween(220 + 45 * far, drop, items);
      audio.play('land');
    },
    async spread(q) { audio.play('spread'); burst(q.i, VIRUS, 12); await wait(260); },
    async boss(q, next) {
      audio.play('boss'); buzz(opts, [40, 50, 40]);
      const n = q.cells.length;
      cheer(`${next.boss.name}: Hihi!`, SIZE / 2, 40, '#ff6b75', 22);
      await duel.strike(attackArt[q.act], q.cells, { heat: 'heat', drain: 'tools' }[q.act]);
      S = next;
      nudge(8);
      say({ virus: 'Kletten!', lock: 'Körbe zu!', heat: `Krach! +${force(next, 'heat')}`, drain: `−${force(next, 'drain')} Knochen!`, turn: 'Der Wind dreht sich!', fire: 'Ameisen!', mail: 'Küken!', popup: 'Regen!' }[q.act], SIZE / 2, SIZE / 2, '#ff6b75', 26);
      for (const i of q.cells) burst(i, q.act === 'virus' ? VIRUS : 'lock', 12);
      await wait(650);
    },
    async copy(q) { audio.play('copy'); for (const i of q.cells) burst(i, MAIL, 10); await wait(200); },
    async popup(q, next) { audio.play('popup'); S = next; for (const i of q.cells) burst(i, 'lock', 3); await wait(220); },
    async flush(q, next) {
      audio.play('flush'); buzz(opts, 30);
      booms.add({ k: 'cross', i: next.pipe.cells.at(-1), cells: next.pipe.cells }, 3, 0);
      for (const i of next.pipe.cells) burst(i, FAN, 8);
      cheer(`Ausgeruht! −${PIPE_COOL}`, SIZE / 2, SIZE / 2, '#8df1fb', 26);
      S = next; await wait(420);
    },
    async bundle() { audio.play('digital'); cheer(`Hui! −${BUNDLE_COOL}`, SIZE / 2, SIZE / 2 - 20, '#a5f0c5', 24); await wait(350); },
    async phase(q, next) {
      audio.play('phase'); buzz(opts, [60, 40, 120]);
      nudge(12);
      const all = [...Array(N).keys()];
      [[27, 6, 0], [9, 4, 0.18], [54, 5, 0.34]].forEach(([i, power, late]) => { booms.add({ k: 'bomb', i, cells: all }, power, late); audio.play('bomb', { power, late }); });
      show(next);
      all.forEach(i => booms.kick(sprites.get(next.grid[i].id), i, 27, 6));
      say(`${q.n + 1}: ${FINALE[q.n].name}`, SIZE / 2, SIZE / 2, '#ffd447', 30);
      for (let i = 0; i < N; i += 5) burst(i, MAGNET, 3);
      await wait(1100);
    },
    async stagger() { audio.play('stagger'); cheer('Er muss lachen!', SIZE / 2, SIZE / 2, '#8df1fb', 22); await wait(400); },
    async ups() { audio.play('spray'); cheer('Ab in die Hängematte!', SIZE / 2, SIZE / 2, '#ffd447', 26); await wait(600); },
    async shuffle(q, next) { audio.play('swap'); say('Alle durcheinander!', SIZE / 2, SIZE / 2, '#fff8e6', 22); await act.fall(q, next); },
    async spray() { audio.play('spray'); cheer('Psst … −25', SIZE / 2, SIZE / 2, '#8df1fb', 30); await wait(250); },
    async solder(q) { audio.play('solder'); for (const i of q.cells) burst(i, MAGNET, q.cells.length > 4 ? 5 : 10); await wait(150); },
    async robot(q) { audio.play('robot'); ui.best = q.cells; cheer('Flitz hilft!', SIZE / 2, SIZE / 2, '#8df1fb', 26); await wait(550); ui.best = null; },
    async rewind(q, next) {   // tiles run back to where they were
      audio.play('rewind'); tape = 1;
      const alive = new Set(next.grid.map(c => c.id)), items = [];
      S.grid.forEach(c => { const sp = sprites.get(c.id); if (sp && !alive.has(c.id)) items.push({ sp, to: { z: 0 } }); });
      if (items.length) await tween(90, smooth, items.splice(0));
      next.grid.forEach((c, i) => {
        if (!sprites.has(c.id)) sprites.set(c.id, { x: px(i), y: py(i), z: 0 });
        items.push({ sp: sprites.get(c.id), to: { x: px(i), y: py(i), z: 1 } });
      });
      S = next;
      await tween(240, smooth, items);
      await wait(60);
    },
    async mind({ id }) {   // the AI looks at the board
      audio.play('mind'); buzz(opts, 30);
      veil = 0.55;
      cheer(NAMES[id], SIZE / 2, 40, '#8df1fb', 26);
      const line = { x: 0, y: 0, z: 0 }, t = tween(420, smooth, [{ sp: line, to: { y: SIZE } }]);
      if (!calm.matches) { const watch = () => { scan = line.y < SIZE ? line.y : -1; if (scan >= 0) requestAnimationFrame(watch); }; watch(); }
      await t;
      scan = -1; veil = id === 'chain' ? 0.25 : 0;
    },
    async surge({ n, of, cells }) {   // one step of a program. The step after the last one sets off all special tiles
      prog.n = n;
      const end = n > of, [x, y] = end ? [SIZE / 2, SIZE / 2] : [px(cells[0]) + 13, py(cells[0]) + 13];
      audio.play('surge', { n, end });
      if (end) {
        veil = 0.7;
        if (!calm.matches) for (const i of cells) booms.pull(i, 27);
        ui.look = cells; await wait(420); ui.look = null;
        veil = 0; booms.nova(9); buzz(opts, [60, 30, 160]);
        for (const late of [0, 0.16, 0.32]) audio.play('bomb', { power: 6, late });
        nudge(18);
        cheer('HURRA!', SIZE / 2, SIZE / 2, '#ffd447', 44);
        return;
      }
      ui.best = cells;
      if (of > 2) { cheer(`${n}`, x, Math.max(y - 4, n === 1 ? 90 : 0), ['#8df1fb', '#a5f0c5', '#ffd447', '#ff9a4a', '#ff6b75'][n - 1], 24 + n * 7); veil = 0.1 + n * 0.08; }
      await wait(110); ui.best = null;
      if (of > 2) { booms.add({ k: 'bomb', i: cells[1], cells: q3(cells[1]) }, n + 1, 0.05); nudge(2 + n * 2); }
    },
    async sweep({ cells }, next) {   // column by column
      audio.play('sweep');
      for (let x = 0; x < W; x++) { for (const i of cells) if (i % W === x) burst(i, S.grid[i].lock ? 'lock' : S.grid[i].t, 8); await wait(45); }
      S = next; await wait(120);
    },
    async build({ cells }, next) { audio.play('made'); S = next; show(next); for (const i of cells) burst(i, MAGNET, 12); await wait(420); },
    async flip() { audio.play('flip'); say('Der Wind dreht sich!', SIZE / 2, SIZE / 2, '#ffd447', 24); await wait(300); },
    async end() {},
  };
  // How long a step of the AI takes on its own, and how long the AI may take for all steps up to the next one: about 7 seconds in total.
  const LONG = { swap: 120, clear: 420, fall: 420, flush: 420, shuffle: 420 }, FAST = ['mind', 'surge', 'sweep', 'build', ...Object.keys(LONG)];
  const pace = (steps, at) => {
    let sum = 0;
    for (let k = at + 1; LONG[steps[k]?.k]; k++) sum += LONG[steps[k].k];
    return Math.min(1, (steps[at].n > steps[at].of ? 1300 : 900) / sum);
  };
  function sumUp() {   // what the program did, once it is over
    const { damage, cool, shots, skipped } = prog;
    prog = null; veil = 0; scan = -1; ui.best = ui.look = null;
    if (skipped) { show(S); booms.nova(6); audio.play('bomb', { power: 5 }); }
    if (damage > 0) { duel.hit(shots, Math.round(damage), true); audio.play('hurt'); }
    if (cool > 0) { cheer(`−${Math.round(cool)}`, SIZE / 2, SIZE - 30, '#8df1fb', 30); audio.play('cool'); }
  }
  async function play(steps, onStep) {
    lines = [0, 0];
    const skip = () => { if (prog && performance.now() - prog.since > 500) prog.skipped = true; };   // the tap that started it does not count
    if (steps[0].k === 'mind') { prog = { n: 0, damage: 0, cool: 0, since: performance.now() }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, skip); }
    for (const [at, q] of steps.entries()) {
      if (prog && !FAST.includes(q.k)) sumUp();
      if (prog?.skipped) { S = q.S; continue; }
      if (prog && q.k === 'surge') prog.pace = 1;
      onStep(q);
      await act[q.k](q, q.S);
      if (prog && q.k === 'surge') prog.pace = pace(steps, at);
      S = q.S;
    }
    for (const e of ['pointerdown', 'keydown']) removeEventListener(e, skip);
    if (S.trial && S.moves === S.trial && steps.some(q => q.k === 'swap')) { audio.play('expire'); say('Windrad steht still', SIZE / 2, SIZE / 2, '#c9d3d8', 22); }
    const alive = new Set(S.grid.map(c => c?.id));
    for (const id of sprites.keys()) if (!alive.has(id)) sprites.delete(id);
    rush = false;
  }
  async function refuse(a, b) {
    if (!S.grid[a] || !S.grid[b] || S.grid[a].lock || S.grid[b].lock || S.grid[a].t === STONE || S.grid[b].t === STONE) { audio.play('nope'); return; }
    audio.play('swap');
    await swapTween(a, b);
    audio.play('nope');
    const A = sprites.get(S.grid[a].id), B = sprites.get(S.grid[b].id);
    await tween(120, smooth, [{ sp: A, to: { x: px(a), y: py(a) } }, { sp: B, to: { x: px(b), y: py(b) } }]);
    rush = false;
  }

  function bracket(i, c, grow) {
    const x = px(i) - grow + 1, y = py(i) - grow + 1, e = CELL - 2 + grow * 2;
    for (const [col, o] of [['#3a2418', 1], [c, 0]]) {   // dark edge: the ground is light
      g.fillStyle = col;
      for (const [a, b, w, h] of [[0, 0, 7, 2], [0, 0, 2, 7], [e - 7, 0, 7, 2], [e - 2, 0, 2, 7], [0, e - 2, 7, 2], [0, e - 7, 2, 7], [e - 7, e - 2, 7, 2], [e - 2, e - 7, 2, 7]]) g.fillRect(x + a - o, y + b - o, w + o * 2, h + o * 2);
    }
  }
  // Special animals: arrows on both sides for a runner, a ring of stars for a whirler. quiet: no ring, when whole lines were tickled.
  function special(c, x, y, now, quiet) {
    const on = Math.floor(now / 300) % 4, out = on > 1 && !calm.matches ? 1 : 0;
    if (c.s === 'row' || c.s === 'col') for (const way of [-1, 1]) for (const [col, o] of [['#ffffff', 1], ['#e8394a', 0]]) {
      g.fillStyle = col;
      for (let k = 0; k < 5; k++) {
        const far = 12 + way * (12 + out - k), half = k + 1 + o, thick = 1 + o;
        c.s === 'row' ? g.fillRect(x + far - (way > 0 ? thick : 0), y + 12 - half, thick, half * 2) : g.fillRect(x + 12 - half, y + far - (way > 0 ? thick : 0), half * 2, thick);
      }
    }
    if (c.s === 'bomb' && !quiet) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + (calm.matches ? 0 : now / 2000), u = Math.round(x + 12 + Math.cos(a) * 12), v = Math.round(y + 12 + Math.sin(a) * 12);
      g.fillStyle = '#3a2418'; g.fillRect(u - 3, v - 2, 6, 4); g.fillRect(u - 2, v - 3, 4, 6);
      g.fillStyle = k % 2 ? '#ffd23f' : '#ff7ab0'; g.fillRect(u - 2, v - 1, 4, 2); g.fillRect(u - 1, v - 2, 2, 4);
    }
  }
  function cable(now) {   // a lead on both sides of the line, with small steps running along it while both posts stand
    const up = linkUp(S), flat = S.cable[1] - S.cable[0] < W, x = px(S.cable[0]), y = py(S.cable[0]);
    const bar = (at, side, len, wide) => flat ? g.fillRect(at, y + side, len, wide) : g.fillRect(x + side, at, wide, len);
    for (const side of [0, CELL - 3]) {
      g.fillStyle = '#7a1522'; bar(0, side, SIZE, 3);
      g.fillStyle = up ? '#e8394a' : '#c9a090';
      for (let at = 0; at < SIZE; at += up ? SIZE : 8) bar(at, side + 1, up ? SIZE : 4, 1);
      if (up) { g.fillStyle = '#ffffff'; for (let n = 0; n < 4; n++) bar(Math.floor(((calm.matches ? 0 : now / 14) + n * SIZE / 4) % SIZE), side, 6, 3); }
    }
    for (const i of S.cable) if (S.grid[i]?.t !== TERM) bracket(i, '#ffd447', 0);
  }
  function heatPipe({ cells, open }) {   // walls of the burrow: earth while closed, white where a piece is open
    cells.forEach((i, n) => {
      const joined = [cells[n - 1], cells[n + 1]], x = px(i), y = py(i);
      g.fillStyle = open.includes(i) ? '#ffffff' : '#8a5a34';
      for (const [j, a, b, w, h] of [[i - W, 0, 0, CELL, 2], [i + W, 0, CELL - 2, CELL, 2], [i - 1, 0, 0, 2, CELL], [i + 1, CELL - 2, 0, 2, CELL]]) if (!joined.includes(j)) g.fillRect(x + a, y + b, w, h);
    });
  }
  function letterTray() {   // the nest: one place per lane, bright where a chick is on its way
    const flat = !['left', 'right'].includes(S.dir);
    lanes(S).forEach(lane => {
      const i = lane[0], far = ['up', 'left'].includes(S.dir) ? 0 : CELL - 2;
      g.fillStyle = lane.some(j => S.grid[j]?.t === MAIL) ? '#e8394a' : '#c98443';
      if (flat) g.fillRect(px(i) + 3, py(i) + far, CELL - 6, 2); else g.fillRect(px(i) + far, py(i) + 3, 2, CELL - 6);
    });
  }
  function channels() {   // a seam between the halves and four lamps for each
    g.fillStyle = '#a8642e';
    for (let y = 0; y < SIZE; y += 8) g.fillRect(SIZE / 2 - 1, y, 2, 4);
    for (const n of [0, 1]) for (let k = 0; k < CHANNEL; k++) { g.fillStyle = '#3a2418'; g.fillRect(n * SIZE / 2 + 32 + k * 10, 0, 9, 5); g.fillStyle = k < lines[n] ? '#ffd23f' : '#fffaf0'; g.fillRect(n * SIZE / 2 + 33 + k * 10, 1, 7, 3); }
  }
  function flame(now) {   // ants that run along the lower edge of a tile
    const x = calm.matches ? 4 : Math.floor(now / 80) % 24, step = calm.matches ? 0 : Math.floor(now / 160) % 2;
    g.drawImage(ant[step], x - 6, 15); g.drawImage(ant[1 - step], (x + 13) % 25 - 6, 16);
  }
  function draw(now) {
    requestAnimationFrame(draw);
    if (covered() || now - last < 10) return;   // screens with 120 pictures a second get every other one
    const dt = Math.min(0.05, (now - last) / 1000) * (opts.tempo ?? 100) / 100; last = now;
    if (!S) return;
    g.imageSmoothingEnabled = false;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = '#3a2418'; g.fillRect(0, 0, SIZE, SIZE);
    const { cells } = theme(sectorOf(S.level));
    if (shake > 0) { g.translate(0, Math.round(shake)); shake -= dt * 6; }   // one soft bounce, no trembling
    for (let i = 0; i < N; i++) {
      g.drawImage(cells[1 - (i + Math.floor(i / W)) % 2], px(i), py(i));
      if (S.floor[i]) g.drawImage(sector[S.floor[i] - 1], px(i), py(i));
      if (S.puzzle && ['left', 'right'].includes(S.dir) && !S.grid[i] && (i + Math.floor(i / W)) % 2) {   // small arrow: tiles slide this way
        g.fillStyle = 'rgba(58,36,24,.35)';
        for (let n = 0; n < 4; n++) g.fillRect(px(i) + (S.dir === 'left' ? 11 + n : 14 - n), py(i) + 12 - n, 2, 1 + n * 2);
      }
    }
    g.globalAlpha = 0.5;   // back layer: smaller, pale, looks out at the top right
    S.back?.forEach((c, i) => put(g, face(c), px(i) + 11, py(i), 15));
    g.globalAlpha = 1;
    const crowded = S.grid.filter(c => c?.s === 'bomb').length > 4;
    S.grid.forEach((c, i) => {
      const sp = c && sprites.get(c.id);
      if (!sp || sp.z <= 0 || c.out) return;
      if (sp.kx || sp.ky) { const slow = Math.exp(-dt * 11); sp.kx = Math.abs(sp.kx) < 0.2 ? 0 : sp.kx * slow; sp.ky = Math.abs(sp.ky) < 0.2 ? 0 : sp.ky * slow; }
      let x = Math.round(sp.x + (sp.kx || 0)) + 1, y = Math.round(sp.y + (sp.ky || 0)) + 1;
      if (c.t === VIRUS && !calm.matches) y += Math.round(Math.sin(now / 220 + i));
      if (ui.hint?.includes(i) && !calm.matches) y -= Math.abs(Math.round(Math.sin(now / 320) * 3));
      const d = Math.round(PX_ * sp.z), o = (PX_ - d) / 2;
      g.save();
      g.translate(x, y);
      if (S.back) { g.translate(0, 5); g.scale(0.79, 0.79); }
      const shut = blocked(S, i);
      if (c.t === CD && !shut && !calm.matches) { g.translate(12, 12); g.rotate(Math.floor(now / 400) % 4 * Math.PI / 2); g.translate(-12, -12); }
      if (S.boss?.weak === c.t && !c.lock && !shut && sp.z === 1) {   // weak spot of the boss
        const out = calm.matches ? 1 : Math.floor(now / 900) % 2;   // it pulses between narrow and wide, never fades
        put(g, outline[c.t][out], -4, -4, 32);
      }
      put(g, c.lock ? locked[c.t][c.lock - 1] : shut ? grey[c.t] : face(c), o, o, d);
      if (sp.z > 0.99 && !shut) { special(c, 0, 0, now, crowded); if (c.hot) flame(now + i * 90); }
      g.restore();
      if (c.id === S.target) bracket(i, '#4d7d0c', Math.floor(now / 700) % 2);
    });
    if (veil > 0) { g.fillStyle = `rgba(58,36,24,${veil * 0.7})`; g.fillRect(0, 0, SIZE, SIZE); }
    if (S.cable) cable(now);
    if (S.pipe) heatPipe(S.pipe);
    if (S.mail) letterTray();
    if (S.isdn) channels();
    for (const i of S.popups || []) g.drawImage(popup, px(i), py(i));
    if (S.stack && ui.goal >= 0) {   // first time: the piece belongs here
      const w = width(S.stack.piece) * CELL;
      g.fillStyle = `rgba(255,228,120,${0.45 + 0.12 * Math.sin(now / 500)})`; g.fillRect(px(ui.goal), 0, w, SIZE);
      g.strokeStyle = '#e09a1a'; g.lineWidth = 2; g.strokeRect(px(ui.goal) + 1, 1, w - 2, SIZE - 2);
    }
    if (S.stack && canDrop(S, ui.ghost)) landing(S, ui.ghost).forEach((i, n) => {
      g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(px(i), 0, CELL, SIZE);
      g.globalAlpha = 0.65; put(g, tiles[S.stack.piece.t[n]], px(i) + 1, py(i) + 1); g.globalAlpha = 1;
      bracket(i, '#8df1fb', 0);
    });
    if (S.stack && ui.ghost >= 0) S.stack.piece.cells.forEach(([a, b], n) => put(g, tiles[S.stack.piece.t[n]], px(ui.ghost + a) + 1, py(b * W) + 1));   // the piece waits at the top
    if (ui.look) {   // Bello points at tiles: dim everything else
      g.fillStyle = 'rgba(58,36,24,.66)';
      for (let i = 0; i < N; i++) if (!ui.look.includes(i)) g.fillRect(px(i), py(i), CELL, CELL);
      for (const i of ui.look) bracket(i, '#ffd447', Math.floor(now / 600) % 2);
    }
    if (ui.best) {   // move chosen by the AI or the robot: one small link between the two tiles
      const [x, y] = [px, py].map(f => (f(ui.best[0]) + f(ui.best[1])) / 2 + 13), flat = px(ui.best[0]) !== px(ui.best[1]), [w, h] = flat ? [10, 4] : [4, 10];
      g.fillStyle = '#3a2418'; g.fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
      g.fillStyle = '#8df1fb'; g.fillRect(x - w / 2, y - h / 2, w, h);
    }
    if (ui.cursor >= 0) bracket(ui.cursor, ui.aim ? '#ff6b75' : '#3fa8e0', 1);
    if (ui.sel >= 0) bracket(ui.sel, '#ff5f9c', Math.floor(now / 600) % 2);
    if (S.mini) table.draw(S.mini, now, dt);
    const glow = new Map();   // soft light on the cells of a burst. Each cell is lit once, however many bursts cross there
    for (const b of beams) { for (const i of b.cells) glow.set(i, Math.max(glow.get(i) || 0, Math.sin(Math.max(0, b.life) * Math.PI))); b.life -= dt * 2; }
    g.fillStyle = '#fff3c4';
    for (const [i, v] of glow) { g.globalAlpha = v * 0.2; g.fillRect(px(i), py(i), CELL, CELL); }
    g.globalAlpha = 1;
    beams = beams.filter(b => b.life > 0);
    for (const { art, at: [x, y], hop } of runners) put(g, art, Math.round(x - 16), Math.round(y - 18 - hop), 32);
    booms.draw(dt);
    for (const p of parts) { p.vy += 330 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    parts = parts.filter(p => p.life > 0);
    g.textAlign = 'center';
    for (const f of floats) {
      f.life -= dt * 1.1; f.y -= dt * 18;
      g.font = `${f.size + 4}px Fredoka, sans-serif`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#3a2418';
      const half = g.measureText(f.text).width / 2 + 2 + (S.grid[0]?.out ? CELL : 0), x = Math.max(half, Math.min(SIZE - half, f.x));
      const y = Math.max(f.size, f.y);
      g.strokeText(f.text, x, y); g.fillStyle = f.c; g.fillText(f.text, x, y);
    }
    floats = floats.filter(f => f.life > 0);
    if (scan >= 0) { g.fillStyle = 'rgba(255,210,63,.35)'; g.fillRect(0, scan - 18, SIZE, 18); g.fillStyle = '#ff8a1f'; g.fillRect(0, scan, SIZE, 2); }
    if (tape > 0) {   // going back: two arrows
      tape -= dt * 3;
      for (const x of [SIZE / 2 - 30, SIZE / 2]) for (let k = 0; k < 15; k++) { g.fillStyle = '#ffd447'; g.fillRect(x + k * 2, SIZE / 2 - k, 2, k * 2 + 2); }
    }
  }
  const PX_ = 24;
  requestAnimationFrame(draw);
  const pointAt = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * SIZE, y: (e.clientY - r.top) / r.height * SIZE }; };
  const cellAt = e => { const at = spotAt(e), i = at >= 0 && own?.flip() ? N - 1 - at : at; return S.grid[i]?.out ? -1 : i; };
  const spotAt = e => {
    if (S.mini) { const { x, y } = pointAt(e); return table.spotAt(S.mini, x, y); }
    const r = canvas.getBoundingClientRect(), cx = Math.floor((e.clientX - r.left) / r.width * W), cy = Math.floor((e.clientY - r.top) / r.height * W);
    return cx >= 0 && cy >= 0 && cx < W && cy < W ? cy * W + cx : -1;
  };
  function yawn() {   // one animal stretches slowly
    const list = S.grid.flatMap((c, i) => c && [DISK, JOY, TAPE].includes(c.t) && !c.lock && c.t !== S.boss?.weak ? [i] : []), i = list[Math.floor(Math.random() * list.length)];
    if (i === undefined) return;
    cheer('Uaah …', px(i) + 13, py(i) + 2, '#fff8e6', 14);
    if (!calm.matches) tween(1400, t => Math.sin(t * Math.PI), [{ sp: sprites.get(S.grid[i].id), to: { z: 1.15 } }]);
  }
  const pop = (i, t) => burst(i, t, 9, table.middle(S.mini, i));
  return { ui, pop, yawn, pointAt, show, play, hurry, refuse, cellAt, announce: text => say(text, SIZE / 2, SIZE / 2, '#ffd447', 24) };
}

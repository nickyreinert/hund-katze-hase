// Small tasks to learn with: sums, sentences, letters to trace and to write. Shown by nap.js.
import { DISK, CHIP, TAPE, FAN, BAT, MOUSE, MODEM, MONITOR, PRINTER, LASER, TEE, STAMP, MAIL } from './engine.js';
import { tiles, cardArt, url } from './sprites.js';
import { turning } from './walk.js';
import * as quiz from './quiz.js';
import { any, shuffled } from './quiz.js';

export const GAMES = { sum: 'Rechnen', read: 'Lesen', write: 'Schreiben', free: 'Frei schreiben', count: 'Zählen', series: 'Reihen', clock: 'Uhrzeit', initial: 'Anfänge', build: 'Wörter bauen', order: 'Zahlen ordnen', turn: 'Drehen' };
const MIX = Object.keys(GAMES).filter(k => k !== 'turn');   // turning needs a sensor and room, so it is only played on purpose
export const AMOUNT = 5, mixed = n => shuffled(MIX).slice(0, n);   // tasks for a runner

// ---------- Sums ----------
// kind: plain, gap (one number is missing), times or share. From 20 on with gaps, from 100 on with times tables.
export function sum(max) {
  const kind = max < 20 ? 'plain' : max < 100 ? any(4) ? 'plain' : 'gap' : ['times', 'share', 'gap', 'plain', 'plain'][any(5)];
  const options = (right, by) => shuffled([right, ...shuffled([...new Set(by.map(d => right + d))].filter(v => v >= 0 && v <= max && v !== right)).slice(0, 3)]);
  if (kind === 'times' || kind === 'share') {
    const a = 2 + any(9), b = 2 + any(9), all = a * b, times = kind === 'times', right = times ? all : a;
    return { kind, a, b, all, right, text: times ? `${a} · ${b}` : `${all} : ${b}`, choices: options(right, times ? [1, -1, -2, a, -a, b, -b] : [1, -1, 2, -2, 3]) };
  }
  const plus = any(2) === 1, big = max > 20, few = 1 + any(big ? 10 : max / 2);
  const b = max > 100 && any(2) ? any(2) ? 10 * (1 + any(40)) : 1 + any(99) : big && any(2) ? few * 10 % 60 || 10 : few;   // above 20: small steps or whole tens, above 100 also larger ones
  const low = 1 + any(max - b), a = plus ? low : low + b, end = plus ? a + b : a - b, right = kind === 'gap' ? b : end, sign = plus ? '+' : '−';
  return { kind, a, b, plus, end, right, text: kind === 'gap' ? `${a} ${sign} ? = ${end}` : `${a} ${sign} ${b}`, choices: options(right, [1, -1, 2, -2, 10, -10]) };
}
// What Bello says after a wrong answer, and animals to count: rows of [how many, how many of them are cats, how many went away].
export function hint({ kind, a, b, all, plus, end }) {
  if (kind === 'times') return a > 5 ? [`Rechne erst 5 · ${b} = ${5 * b}. Dann kommt noch ${a - 5} · ${b} dazu.`, []] : [`Das sind ${a} Reihen mit je ${b} Hunden.`, Array(a).fill([b, 0, 0])];
  if (kind === 'share') return a > 5 ? [`Denk an die Malaufgabe: ? · ${b} = ${all}.`, []] : [`Wie oft passt ${b} in ${all}? Zähle die Reihen!`, Array(a).fill([b, 0, 0])];
  const way = plus ? 'weiter' : 'zurück', count = plus ? end : a;
  const text = kind === 'gap' ? `Zähle von ${a} ${way} bis ${end}.` : b > 10 && b % 10 ? `Rechne in zwei Schritten: erst ${b - b % 10}, dann ${b % 10}.` : b > 10 ? `Fang bei ${a} an. Zähle in Zehnern ${way}.` : `Fang bei ${a} an. Zähle ${b} ${way}.`;
  return [text, count <= 20 ? [[count, plus ? b : 0, plus ? 0 : b]] : []];
}

// ---------- Sentences ----------
export const READ = [[DISK, 'Der Hund streckt die Zunge raus.'], [MONITOR, 'Der Hund trägt eine blaue Mütze.'], [MOUSE, 'Das Kaninchen hüpft ganz weit.'], [PRINTER, 'Das Kaninchen sitzt im Blumentopf.'], [MODEM, 'Die schwarze Katze singt laut.'],
  [STAMP, 'Die Katze trägt ein rotes Tuch.'], [BAT, 'Hier liegt ein gelber Knochen.'], [FAN, 'Das Kissen ist weich und blau.'], [TEE, 'Der Ball ist rot, weiß und blau.'], [CHIP, 'Das Holz liegt auf einem Haufen.'], [MAIL, 'Das Küken ist klein und gelb.'], [LASER, 'Der rote Napf ist leer.']];

// ---------- Letters ----------
// Strokes in the order they are written, in a square of 100. arc: middle, radii, from and to in degrees, 0 is right and 90 is down.
const arc = (x, y, rx, ry, from, to) => Array.from({ length: 25 }, (_, k) => { const a = (from + (to - from) * k / 24) * Math.PI / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const post = [[22, 5], [22, 95]];
const low = arc(50, 70, 24, 25, -45, -405);
export const LETTERS = {
  B: [post, [[22, 5], ...arc(48, 27, 26, 22, -90, 90), [22, 49]], [[22, 49], ...arc(50, 72, 30, 23, -90, 90), [22, 95]]],
  H: [post, [[78, 5], [78, 95]], [[22, 50], [78, 50]]],
  K: [post, [[78, 5], [22, 55]], [[38, 42], [80, 95]]],
  M: [[[14, 5], [14, 95]], [[14, 5], [50, 60], [86, 5], [86, 95]]],
  N: [post, [[22, 5], [78, 95], [78, 5]]],
  a: [low, [[74, 45], [74, 95]]],
  c: [arc(52, 70, 27, 25, -45, -315)],
  d: [low, [[74, 5], [74, 95]]],
  e: [[[26, 70], ...arc(50, 70, 24, 25, 0, -310)]],
  f: [[...arc(62, 24, 18, 19, -40, -180), [44, 95]], [[26, 45], [66, 45]]],
  h: [[[26, 5], [26, 95]], [...arc(50, 69, 24, 24, 180, 360), [74, 95]]],
  i: [[[50, 45], [50, 95]], [[50, 18], [50, 22]]],
  l: [[[50, 5], [50, 95]]],
  m: [[[12, 45], [12, 95]], [...arc(31, 64, 19, 19, 180, 360), [50, 95]], [...arc(69, 64, 19, 19, 180, 360), [88, 95]]],
  n: [[[26, 45], [26, 95]], [...arc(50, 69, 24, 24, 180, 360), [74, 95]]],
  o: [arc(50, 70, 25, 25, -90, -450)],
  p: [[[26, 5], [26, 95]], arc(50, 30, 24, 25, -180, 180)],
  t: [[[48, 15], ...arc(62, 80, 14, 15, 180, 60)], [[28, 45], [70, 45]]],
  u: [[[26, 45], ...arc(50, 71, 24, 24, 180, 0), [74, 45]], [[74, 45], [74, 95]]],
  z: [[[28, 46], [72, 46], [28, 94], [72, 94]]],
};
const lines = c => c === 'p' ? [5, 55] : c === c.toUpperCase() ? [5, 95] : [45, 95];   // where the paper has its lines. A small p hangs below them
export const WORDS = [['Hund', () => tiles[DISK]], ['Katze', () => tiles[TAPE]], ['Ball', () => tiles[TEE]], ['Holz', () => tiles[CHIP]], ['Napf', () => tiles[LASER]], ['Klee', () => cardArt.packer], ['Milch', () => cardArt.tape], ['Helm', () => cardArt.cache]];
export const REACH = 13, END = 9;   // how far from the line a finger may be, and from both ends of a stroke: the round part of an a runs along its other stroke, but not to the ends
// Points along a stroke, close together.
export const points = stroke => stroke.slice(1).flatMap(([x, y], i) => { const [u, v] = stroke[i], n = Math.max(1, Math.round(Math.hypot(x - u, y - v) / 4)); return Array.from({ length: n }, (_, k) => [u + (x - u) * (k + 1) / n, v + (y - v) * (k + 1) / n]); });
const PATHS = Object.fromEntries(Object.entries(LETTERS).map(([c, strokes]) => [c, strokes.map(s => [s[0], ...points(s)])]));
export const path = c => PATHS[c];
// How far the letter is: for each stroke the dots done from its front and from its back. So every order and both directions are fine, the dots of a stroke count only one after another.
export const blank = c => path(c).map(() => [0, 0]);
export const whole = (c, at, k) => at[k][0] + at[k][1] >= path(c)[k].length;
export const written = (c, at) => at.every((_, k) => whole(c, at, k));
export function follow(c, at, from, to) {   // the finger went from one point to the next
  const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 3));
  return at.map(([front, back], s) => {
    const dots = path(c)[s];
    for (let k = 0; k <= n; k++) {
      const x = from[0] + (to[0] - from[0]) * k / n, y = from[1] + (to[1] - from[1]) * k / n, near = i => Math.hypot(dots[i][0] - x, dots[i][1] - y) < (i && i < dots.length - 1 ? REACH : END);
      while (front + back < dots.length && near(front)) front++;
      while (front + back < dots.length && near(dots.length - 1 - back)) back++;
    }
    return [front, back];
  });
}

// ---------- Writing without a model ----------
export const GOOD = 55;   // so many points of 100 are enough
const PIECE = 5;   // dots in a piece
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const frameOf = dots => { const [x, y] = [0, 1].map(k => dots.map(p => p[k])).map(l => [Math.min(...l), Math.max(...l)]); return { x: (x[0] + x[1]) / 2, y: (y[0] + y[1]) / 2, w: x[1] - x[0], h: y[1] - y[0] }; };
// Compares free strokes with the letter, 0 to 100. Place and size do not matter, a bit wider or narrower neither. Each part of the letter has to be there, and nothing far beside it.
export function rate(c, ink) {
  const drawn = ink.flatMap(s => s.length > 1 ? [s[0], ...points(s)] : s), goal = frameOf(path(c).flat()), mine = frameOf(drawn);
  const tall = clamp(goal.h / Math.max(1, mine.h), 0.5, 3), wide = goal.w < 20 ? tall : clamp(goal.w / Math.max(1, mine.w), tall * 0.6, tall * 1.6);
  const placed = drawn.map(([x, y]) => [goal.x + (x - mine.x) * wide, goal.y + (y - mine.y) * tall]);
  const width = 3 + goal.h / 11;   // how far beside the letter still counts half, less for small ones
  const near = (from, to) => from.map(p => clamp(1.5 - Math.min(...to.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))) / width, 0, 1)), mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  const close = (from, to) => { const l = near(from, to), worst = Math.min(...l.map((_, k) => mean(l.slice(Math.max(0, Math.min(k, l.length - PIECE)), k + PIECE)))); return (mean(l) + worst) / 2; };   // the worst piece counts as much as all together, so a gap or a line too many is seen
  const parts = path(c).map(s => s.length < 4 && ink.length < 2 ? 0 : close(s, placed));   // the dot of an i needs a touch of its own
  return Math.round(100 * Math.min(...parts, close(placed, path(c).flat())));
}

// ---------- Screens ----------
// show(look, html, handlers) puts a screen up, box holds it. max: highest number in sums. done: all tasks are solved, stop: the child does not want to go on, star: one more task is solved.
export function lessons({ show, box, audio, max, done, stop, star = () => {}, order: plan = mixed(AMOUNT) }) {
  const reads = shuffled(READ), words = shuffled(WORDS);
  const pic = (c, more = '') => `<img src="${url(c)}" alt="" ${more}>`;
  const order = [...plan];
  let solved = 0;
  const frame = (html, handlers) => show('task', `<i class="dots" aria-label="${solved} von ${order.length} geschafft">${order.map((_, k) => `<i${k < solved ? ' class="on"' : ''}></i>`).join('')}</i>${html}<div class="row"><button class="stop" data-do="skip">Überspringen</button><button class="stop" data-do="stop">Aufhören</button></div>`, { stop, skip, ...handlers });
  function skip() {   // another task instead, in a mixture of another kind
    const rest = MIX.filter(k => !order.includes(k));
    if (new Set(order).size > 1 && rest.length) order[solved] = rest[any(rest.length)];
    ask();
  }
  function next(clean = true) {   // a task with a mistake is not lost, there is just another one
    if (clean) { solved++; star(); }
    audio.play('right');
    solved < order.length ? ask() : done();
  }
  // Tapping the right answer: a wrong one goes away, and Bello helps.
  function choose(html, list, right, help) {
    let clean = true;
    frame(`${html}<div class="answers">${list.map(([id, label]) => `<button data-do="answer" data-id="${id}">${label}</button>`).join('')}</div><p class="help" role="status"></p>`, { answer: id => {
      if (id === String(right)) return next(clean);
      clean = false;
      audio.play('nope');
      box.querySelector(`[data-id="${id}"]`).disabled = true;
      box.querySelector('.help').innerHTML = `Fast! ${help}`;
    } });
  }
  // Tapping things one after another: they move up into the row.
  function inOrder({ html, line, help }) {
    let clean = true, at = 0;
    frame(`${html}<div class="word">${line.map(() => '<b>_</b>').join('')}</div><div class="answers">${shuffled(line).map(v => `<button data-do="answer" data-id="${v}">${v}</button>`).join('')}</div><p class="help" role="status"></p>`, { answer: id => {
      if (id !== String(line[at])) { clean = false; audio.play('nope'); box.querySelector('.help').textContent = `Fast! ${help}`; return; }
      const slot = box.querySelectorAll('.word b')[at++];
      slot.textContent = id; slot.className = 'on';
      box.querySelector(`.answers [data-id="${id}"]:enabled`).disabled = true;
      box.querySelector('.help').textContent = '';
      audio.play('select');
      if (at === line.length) setTimeout(() => { if (slot.isConnected) next(clean); }, 700);
    } });
  }
  const pick = q => choose(q.html, q.list, q.right, q.help);
  const ask = () => ({
    count: () => pick(quiz.count()), series: () => pick(quiz.series()), clock: () => pick(quiz.clock(max)), initial: () => pick(quiz.initial(WORDS)), build: () => inOrder(quiz.build(WORDS)), order: () => inOrder(quiz.order(max)),
    sum() {
      const q = sum(max), [text, rows] = hint(q);
      const herd = rows.map(([n, cats, away]) => `<span class="herd">${Array.from({ length: n }, (_, k) => pic(tiles[k >= n - cats ? TAPE : DISK], k >= n - away ? 'class="away"' : '')).join('')}</span>`).join('');
      choose(`<h2 class="big">${q.text}</h2>`, q.choices.map(v => [v, v]), q.right, text + herd);
    },
    read() {
      const [t, text] = reads.pop(), others = shuffled(READ.filter(([k]) => k !== t)).slice(0, 2);
      if (!reads.length) reads.push(...shuffled(READ));
      choose(`<p>Welches Bild passt?</p><h2>${text}</h2>`, shuffled([t, ...others.map(([k]) => k)]).map(k => [k, pic(tiles[k])]), t, 'Lies noch mal ganz langsam.');
    },
    free() { compose(shuffled(Object.keys(LETTERS))[0]); },
    turn() { spin(); },
    write() { const [word, art] = words.pop(); if (!words.length) words.push(...shuffled(WORDS)); trace(word, art(), 0); },
  })[order[solved]]();
  // The paper: lines to write on, and a pen for strokes in the square of 100.
  function paper(c) {
    const canvas = box.querySelector('canvas'), g = canvas.getContext('2d');
    const line = (dots, colour, wide) => { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); dots.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](60 + x * 4.8, 60 + y * 4.8)); if (dots.length === 1) g.lineTo(60 + dots[0][0] * 4.8, 60 + dots[0][1] * 4.8); g.stroke(); };
    const clear = () => { g.clearRect(0, 0, 600, 600); g.lineCap = g.lineJoin = 'round'; for (const y of lines(c)) line([[-8, y], [108, y]], '#c9dcea', 4); };
    const spot = e => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * 600 - 60) / 4.8, ((e.clientY - r.top) / r.height * 600 - 60) / 4.8]; };
    const pen = (down, move, up = () => {}) => {
      let on = false;
      canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); on = true; down(spot(e)); };
      canvas.onpointermove = e => { if (on) move(spot(e)); };
      canvas.onpointerup = canvas.onpointercancel = () => { if (on) up(); on = false; };
    };
    return { canvas, g, line, clear, pen };
  }
  function trace(word, art, n) {
    const c = word[n];
    frame(`<div class="word">${pic(art)}${[...word].map((q, k) => `<b class="${k < n ? 'on' : k === n ? 'at' : ''}">${q}</b>`).join('')}</div><canvas width="600" height="600" role="img" aria-label="Buchstabe ${c} zum Nachfahren"></canvas><p role="status">Fahr die Linien mit dem Finger nach!</p>`);
    const { canvas, g, line, clear, pen } = paper(c);
    let at = blank(c), finger;
    const draw = () => {
      clear();
      for (const s of path(c)) line(s, '#ecd3a4', 74);
      path(c).forEach((s, k) => { const [front, back] = at[k]; if (whole(c, at, k)) line(s, '#3fa85a', 50); else { if (front) line(s.slice(0, front), '#3fa85a', 50); if (back) line(s.slice(-back), '#3fa85a', 50); } });
      const k = at.findIndex((_, i) => !whole(c, at, i));   // a stroke to go on with. Any other one is fine, too
      if (k < 0) return;
      const [front, back] = at[k], left = path(c)[k].slice(front, path(c)[k].length - back);
      g.setLineDash([2, 22]); line(left, '#ffffff', 8); g.setLineDash([]);
      const [x, y] = left.at(back > front ? -1 : 0);
      g.fillStyle = '#c8263c'; g.beginPath(); g.arc(60 + x * 4.8, 60 + y * 4.8, 26, 0, 7); g.fill();
    };
    const go = to => {
      if (written(c, at)) return;
      const was = at, ready = q => q.filter((_, k) => whole(c, q, k)).length;
      at = follow(c, at, finger, to); finger = to; draw();
      if (ready(at) > ready(was)) audio.play('select');
      if (written(c, at)) setTimeout(() => { if (canvas.isConnected) n + 1 < word.length ? trace(word, art, n + 1) : next(); }, 500);
    };
    pen(p => go(finger = p), go);
    draw();
  }
  // Writing without a model: the child draws, then the real letter appears behind it with the points.
  function compose(c) {
    const ink = [];
    let judged = false;
    frame(`<h2>Schreibe ein ${c === c.toUpperCase() ? 'großes' : 'kleines'} <b class="model">${c}</b></h2><canvas width="600" height="600" role="img" aria-label="Papier für den Buchstaben ${c}"></canvas><p role="status">Male mit dem Finger, so wie du es kennst!</p><div class="row"><button data-do="again">Neu</button><button class="go" data-do="check">Fertig</button></div>`, {
      again: () => compose(c),
      check: () => {
        if (judged) return next();
        if (!ink.length) return;
        const n = rate(c, ink);
        judged = n >= GOOD;
        draw(true);
        audio.play(judged ? 'select' : 'nope');
        box.querySelector('[role=status]').textContent = `${n >= 85 ? 'Wunderschön!' : judged ? 'Gut gemacht!' : 'Fast! Probier es noch mal.'} ${n} von 100 Punkten.`;
        const [again, go] = box.querySelectorAll('[data-do=again], [data-do=check]');
        go.hidden = !judged; go.textContent = 'Weiter'; again.textContent = 'Noch mal';
        canvas.style.pointerEvents = 'none';
      },
    });
    const { canvas, line, clear, pen } = paper(c);
    const draw = model => { clear(); if (model) for (const s of path(c)) line(s, '#ffd98a', 60); for (const s of ink) line(s, '#2f6fc0', 24); };
    pen(p => { ink.push([p]); draw(); }, p => { ink.at(-1).push(p); draw(); });
    draw();
  }
  // Turning the phone, flat on the table or on the hand. The arrow keeps pointing to where the turn began.
  function spin() {
    const [name, size] = [['eine Vierteldrehung', 90], ['eine halbe Drehung', 180], ['eine ganze Drehung', 360]][any(3)], side = any(2) ? 1 : -1;
    frame(`<h2>Mach ${name} nach ${side > 0 ? 'rechts' : 'links'}!</h2><svg class="compass" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><path d="M50 10 L64 34 H55 V84 H45 V34 H36 Z"/></svg><p role="status">Lege das Handy flach hin. Tippe auf Los. Dann drehe das Handy!</p><button class="go" data-do="go">Los!</button>`, { go: () => {
      const arrow = box.querySelector('.compass'), status = box.querySelector('[role=status]');
      let since = 0;
      box.querySelector('.go').hidden = true;
      status.textContent = 'Drehe langsam. Dann halte still!';
      const stop = turning(right => {
        if (!arrow.isConnected) return stop();
        arrow.style.rotate = `${-right}deg`;
        const now = performance.now();
        if (Math.abs(right - side * size) > 20) since = 0; else since ||= now;
        if (since && now - since > 600) { stop(); next(); }
      }, () => { if (arrow.isConnected) status.textContent = 'Hier merke ich leider nicht, wie du drehst.'; });
    } });
  }
  ask();
}

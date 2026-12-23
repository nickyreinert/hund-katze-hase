// Small tasks that keep the animals awake a little longer: sums, sentences and letters to trace. Shown by nap.js.
import { DISK, CHIP, TAPE, FAN, BAT, MOUSE, MODEM, MONITOR, PRINTER, LASER, TEE, STAMP, MAIL } from './engine.js';
import { tiles, cardArt, url } from './sprites.js';
import { point, canWalk } from './walk.js';
import * as quiz from './quiz.js';
import { any, shuffled } from './quiz.js';

export const GAMES = { sum: 'Rechnen', read: 'Lesen', write: 'Schreiben', count: 'Zählen', series: 'Reihen', clock: 'Uhrzeit', initial: 'Anfänge', build: 'Wörter bauen', order: 'Zahlen ordnen' };
export const AMOUNT = 5, mixed = n => shuffled(Object.keys(GAMES)).slice(0, n);   // tasks for a few minutes more

// ---------- Sums ----------
export function sum(max) {
  const plus = any(2) === 1, big = max > 20, b = 1 + any(big ? 10 : max / 2), step = big && any(2) ? b * 10 % 60 || 10 : b;   // above 20: small steps or whole tens
  const low = 1 + any(max - step), a = plus ? low : low + step, right = plus ? a + step : a - step;
  const near = shuffled([1, -1, 2, -2, 10, -10].map(d => right + d).filter(v => v >= 0 && v <= max));
  return { a, b: step, plus, right, choices: shuffled([right, ...near.slice(0, 3)]) };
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
export const TURN = 2.2;   // how far the pen goes for one degree of the phone
export const REACH = 13;   // how far from the line a finger may be
// Points along a stroke, close together.
export const points = stroke => stroke.slice(1).flatMap(([x, y], i) => { const [u, v] = stroke[i], n = Math.max(1, Math.round(Math.hypot(x - u, y - v) / 4)); return Array.from({ length: n }, (_, k) => [u + (x - u) * (k + 1) / n, v + (y - v) * (k + 1) / n]); });
const PATHS = Object.fromEntries(Object.entries(LETTERS).map(([c, strokes]) => [c, strokes.map(s => [s[0], ...points(s)])]));
export const path = c => PATHS[c];
// How far the letter is after the finger went from one point to the next. at: { stroke, dot }. The dots count only in their order.
export function follow(c, at, from, to) {
  let { stroke, dot } = at;
  const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 3));
  for (let k = 0; k <= n; k++) {
    const x = from[0] + (to[0] - from[0]) * k / n, y = from[1] + (to[1] - from[1]) * k / n;
    for (let p; (p = path(c)[stroke]?.[dot]) && Math.hypot(p[0] - x, p[1] - y) < REACH;) if (++dot === path(c)[stroke].length) { stroke++; dot = 0; }
  }
  return { stroke, dot };
}
export const written = (c, at) => at.stroke >= LETTERS[c].length;

// ---------- Screens ----------
// show(look, html, handlers) puts a screen up, box holds it. max: highest number in sums. done: all tasks are solved, stop: the child does not want to go on.
export function lessons({ show, box, audio, max, done, stop, order = mixed(AMOUNT) }) {
  const reads = shuffled(READ), words = shuffled(WORDS);
  const pic = (c, more = '') => `<img src="${url(c)}" alt="" ${more}>`;
  let solved = 0, air = false;   // air: the phone writes instead of the finger
  const frame = (html, handlers) => show('task', `<i class="dots" aria-label="${solved} von ${order.length} geschafft">${order.map((_, k) => `<i${k < solved ? ' class="on"' : ''}></i>`).join('')}</i>${html}<button class="stop" data-do="stop">Aufhören</button>`, { stop, ...handlers });
  function next(clean = true) {   // a task with a mistake is not lost, there is just another one
    if (clean) solved++;
    audio.play('made');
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
      const q = sum(max), count = q.plus ? q.a + q.b : q.a, few = count <= 20;
      const herd = few ? `<span class="herd">${Array.from({ length: count }, (_, k) => pic(tiles[q.plus && k >= q.a ? TAPE : DISK], !q.plus && k >= q.right ? 'class="away"' : '')).join('')}</span>` : '';
      choose(`<h2 class="big">${q.a} ${q.plus ? '+' : '−'} ${q.b}</h2>`, q.choices.map(v => [v, v]), q.right, `Fang bei ${q.a} an. Zähle ${q.b} ${q.plus ? 'weiter' : 'zurück'}.${herd}`);
    },
    read() {
      const [t, text] = reads.pop(), others = shuffled(READ.filter(([k]) => k !== t)).slice(0, 2);
      if (!reads.length) reads.push(...shuffled(READ));
      choose(`<p>Welches Bild passt?</p><h2>${text}</h2>`, shuffled([t, ...others.map(([k]) => k)]).map(k => [k, pic(tiles[k])]), t, 'Lies noch mal ganz langsam.');
    },
    write() { const [word, art] = words.pop(); if (!words.length) words.push(...shuffled(WORDS)); trace(word, art(), 0); },
  })[order[solved]]();
  function trace(word, art, n) {
    const c = word[n];
    frame(`<div class="word">${pic(art)}${[...word].map((q, k) => `<b class="${k < n ? 'on' : k === n ? 'at' : ''}">${q}</b>`).join('')}</div><canvas width="600" height="600" role="img" aria-label="Buchstabe ${c} zum Nachfahren"></canvas><p role="status"></p>${canWalk() ? '<button data-do="air"></button>' : ''}`, { air: () => { air = !air; mode(); } });
    const canvas = box.querySelector('canvas'), g = canvas.getContext('2d');
    let at = { stroke: 0, dot: 0 }, finger, still = () => {};   // still: stops the sensor
    const line = (dots, colour, wide) => { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); dots.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](60 + x * 4.8, 60 + y * 4.8)); g.stroke(); };
    const draw = () => {
      g.clearRect(0, 0, 600, 600); g.lineCap = g.lineJoin = 'round';
      for (const y of lines(c)) line([[-8, y], [108, y]], '#c9dcea', 4);
      for (const s of path(c)) line(s, '#ecd3a4', 74);
      path(c).forEach((s, k) => { if (k < at.stroke) line(s, '#3fa85a', 50); else if (k === at.stroke && at.dot) line(s.slice(0, at.dot), '#3fa85a', 50); });
      const s = path(c)[at.stroke];
      if (!s) return;
      g.setLineDash([2, 22]); line(s.slice(at.dot), '#ffffff', 8); g.setLineDash([]);
      const [x, y] = s[at.dot];
      g.fillStyle = '#c8263c'; g.beginPath(); g.arc(60 + x * 4.8, 60 + y * 4.8, 26, 0, 7); g.fill();
      if (air && finger) { g.strokeStyle = '#2f6fc0'; g.lineWidth = 10; g.beginPath(); g.arc(60 + finger[0] * 4.8, 60 + finger[1] * 4.8, 34, 0, 7); g.stroke(); }
    };
    const spot = e => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * 600 - 60) / 4.8, ((e.clientY - r.top) / r.height * 600 - 60) / 4.8]; };
    const go = to => {
      if (!finger || written(c, at)) return;
      const was = at.stroke;
      at = follow(c, at, finger, to); finger = to; draw();
      if (written(c, at)) { still(); audio.play('tick', { size: 8 }); setTimeout(() => { if (canvas.isConnected) n + 1 < word.length ? trace(word, art, n + 1) : next(); }, 500); } else if (at.stroke > was) audio.play('select');
    };
    canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); if (!air) go(finger = spot(e)); };
    canvas.onpointermove = e => { if (!air) go(spot(e)); };
    canvas.onpointerup = canvas.onpointercancel = () => { if (!air) finger = null; };
    const mode = lost => {
      still(); finger = null;
      if (air) {
        finger = [...path(c)[at.stroke][at.dot]];
        still = point((x, y) => canvas.isConnected ? go([finger[0] + x * TURN, finger[1] - y * TURN].map(v => Math.max(-10, Math.min(110, v)))) : still(), () => { air = false; if (canvas.isConnected) mode(true); });
      }
      box.querySelector('[role=status]').textContent = lost ? 'In der Luft klappt es hier leider nicht. Nimm den Finger!' : air ? 'Halte das Handy aufrecht vor dich. Male damit in die Luft!' : 'Fahr mit dem Finger nach. Fang beim roten Punkt an!';
      const swap = box.querySelector('[data-do=air]');
      if (swap) { swap.textContent = air ? 'Mit dem Finger' : 'In der Luft'; swap.hidden = !!lost; }
      draw();
    };
    mode();
  }
  ask();
}

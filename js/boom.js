// Party effects: rings, confetti and paw prints, and the animals that run off happily. Every burst picks its look at random.
// Few and soft on purpose: one colour family per burst, pale rings, never many at once.
import { tiles, sheet, oval, put, PX } from './sprites.js';

const LOOKS = [   // colours from the middle outwards, shape of the wave
  { c: ['#fffaf0', '#ffd23f', '#ff9a3c', '#e8394a'], wave: 'ring' },
  { c: ['#ffffff', '#a8e8ff', '#3fa8e0', '#8f6fe0'], wave: 'star' },
  { c: ['#fffaf0', '#ffb3d1', '#ff5f9c', '#b04ac4'], wave: 'ring' },
  { c: ['#fffaf0', '#c8f08a', '#3fb854', '#2f7fe0'], wave: 'star' },
];
const WORDS = ['Juhu!', 'Hurra!', 'Super!', 'Toll!', 'Hui!'];
const PAWS = ['#e8394a', '#2f7fe0', '#8f6fe0', '#ff8a1f'].map(c => sheet(9, p => { oval(p, c, 4.5, 6, 2.6, 2); for (const [x, y] of [[0, 2], [2, 0], [5, 0], [7, 2]]) p(c, x, y, 2, 2); }));
const pick = list => list[Math.floor(Math.random() * list.length)];
const spread = v => (Math.random() - 0.5) * 2 * v;

export function createBooms(g, CELL, W, calm) {
  const SIZE = CELL * W, mid = i => [(i % W) * CELL + CELL / 2, Math.floor(i / W) * CELL + CELL / 2];
  let waves = [], bits = [];
  const bit = (x, y, vx, vy, more) => { if (bits.length < 90) bits.push({ x, y, vx, vy, fall: 330, s: 2, life: 0.6, ...more }); };

  // b: burst from the engine, power: 1 to 6, late: seconds until it goes off
  function add(b, power, late) {
    if (calm.matches) return;
    const look = pick(LOOKS), [x, y] = mid(b.i), line = b.k === 'row' || b.k === 'col' || b.k === 'cross';
    if (waves.length < 2) waves.push({ ...look, wave: line ? 'star' : look.wave, x, y, r: 26 + power * 13, t: -late, len: 0.6 + power * 0.04, turn: Math.random() * 6.3 });
    for (let n = 4 + power; n > 0; n--) {   // confetti: along the line for runners, all around otherwise
      const a = Math.random() * 6.3, v = 60 + Math.random() * (70 + power * 12), flat = b.k === 'row' || (b.k === 'cross' && n % 2);
      const [vx, vy] = line ? flat ? [spread(v * 2), spread(35)] : [spread(35), spread(v * 2)] : [Math.cos(a) * v, Math.sin(a) * v - 40];
      bit(x, y, vx, vy, { c: pick(look.c), s: 2 + Math.random() * 3 | 0, life: 0.5 + Math.random() * 0.5, wait: late, fall: line ? 60 : 260 });
    }
    for (let n = 1 + power / 2; n > 0; n--) { const [sx, sy] = mid(pick(b.cells)); bit(sx + spread(8), sy + spread(8), 0, -10, { img: pick(PAWS), life: 0.5 + Math.random() * 0.5, wait: late + 0.06, fall: 0 }); }
  }
  // The biggest one: two wide, slow rings one after the other, and a rain of confetti.
  function nova(power) {
    if (calm.matches) return;
    const c = SIZE / 2;
    LOOKS.slice(0, 2).forEach((look, n) => waves.push({ ...look, wave: 'ring', x: c, y: c, r: 110 + n * 40, t: -n * 0.35, len: 1.1, turn: 0 }));
    for (let n = power * 5; n > 0; n--) { const a = Math.random() * 6.3, v = 60 + Math.random() * 150; bit(c, c, Math.cos(a) * v, Math.sin(a) * v - 60, { c: pick(pick(LOOKS).c), s: 2 + Math.random() * 3 | 0, life: 0.5 + Math.random() * 0.7, wait: Math.random() * 0.15 }); }
  }
  // Confetti that rushes from one cell to another before a big burst.
  function pull(i, to) {
    const [x, y] = mid(i), [tx, ty] = mid(to);
    for (let n = 0; n < 5; n++) { const life = 0.25 + Math.random() * 0.2; bit(x + spread(10), y + spread(10), (tx + 13 - x) / life, (ty + 13 - y) / life, { c: pick(LOOKS[1].c), s: 2, life, fall: 0 }); }
  }
  // Matched animals hop away to the nearer side.
  function run(gone) {
    if (calm.matches) return;
    for (const { i, t } of gone.filter(q => tiles[q.t]).slice(0, 8)) {
      const [x, y] = mid(i), way = x < SIZE / 2 ? -1 : 1;
      bit(x, y, way * (110 + Math.random() * 60), 0, { img: tiles[t], hop: y, step: Math.random() * 2, life: 0.8, fall: 0 });
    }
  }
  // Pushes a tile that stays away from the burst. The view lets it spring back.
  function kick(sp, i, from, power) {
    if (calm.matches) return;
    const [x, y] = mid(i), [cx, cy] = mid(from), far = Math.hypot(x - cx, y - cy);
    if (far > 1 && far < 40 + power * 14) { const v = (1 + power * 0.4) * (1 - far / (40 + power * 14)); sp.kx = (sp.kx || 0) + (x - cx) / far * v; sp.ky = (sp.ky || 0) + (y - cy) / far * v; }
  }
  function draw(dt) {
    for (const w of waves) {
      w.t += dt;
      const p = w.t / w.len;
      if (p < 0) continue;
      const r = w.r * (1 - (1 - p) ** 3), dot = Math.max(1, Math.round((1 - p) * 6));
      g.globalAlpha = 0.6 * (1 - p);
      g.fillStyle = w.c[Math.min(3, 1 + p * 3 | 0)];
      if (w.wave === 'star') for (let k = 0; k < 10; k++) { const a = w.turn + k * 0.628; for (let q = r * 0.45; q < r; q += dot + 1) g.fillRect(Math.round(w.x + Math.cos(a) * q), Math.round(w.y + Math.sin(a) * q), dot, dot); }
      else for (let a = 0; a < 6.28; a += 2.2 / Math.max(6, r / 2)) g.fillRect(Math.round(w.x + Math.cos(a) * r), Math.round(w.y + Math.sin(a) * r), dot, dot);
    }
    waves = waves.filter(w => w.t < w.len);
    for (const p of bits) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.vy += p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.hop) { p.step += dt * 13; p.y = p.hop - Math.abs(Math.sin(p.step)) * 10; }
      g.globalAlpha = Math.min(1, p.life * 4);
      if (p.img) { const w = p.hop ? PX : p.img.width, h = p.hop ? PX : p.img.height; put(g, p.img, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h); }
      else { g.fillStyle = p.c; g.fillRect(Math.round(p.x - p.s / 2), Math.round(p.y - p.s / 2), p.s, p.s); }
    }
    bits = bits.filter(p => p.life > 0 && p.y < SIZE + 20);
    g.globalAlpha = 1;
  }
  return { add, nova, pull, run, kick, draw, word: () => pick(WORDS) };
}

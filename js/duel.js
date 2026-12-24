// Where tiles go: collected ones fly to the goal. Cheering up a boss made visible: cleared tiles fly from the board to the boss, its pranks fly from the boss to the board.
import { W } from './engine.js';
import { url } from './sprites.js';

export function createDuel(board, goals, calm, speed, flip, words) {   // flip: the board is upside down, words: numbers may fly
  const middle = r => [r.left + r.width / 2, r.top + r.height / 2];
  const cell = at => { const i = flip() ? W * W - 1 - at : at; const r = board.getBoundingClientRect(), c = r.width / W; return [r.left + (i % W + 0.5) * c, r.top + (Math.floor(i / W) + 0.5) * c]; };
  const portrait = () => goals.querySelector('.boss > img');
  const move = (el, frames, ms, more) => el.animate(frames, { duration: calm.matches ? 1 : ms * speed(), ...more }).finished.catch(() => {});

  async function fly(art, [x, y], [tx, ty], ms, delay, size) {
    if (calm.matches) return;
    const img = document.createElement('img');
    img.className = 'shot'; img.alt = ''; img.src = url(art); if (flip()) img.style.rotate = '180deg';
    img.style.width = `${size}px`; img.style.left = `${x - size / 2}px`; img.style.top = `${y - size / 2}px`;
    document.body.append(img);
    const high = Math.min(0, (ty - y) / 2) - 50;
    await move(img, [{ transform: 'none' }, { transform: `translate(${(tx - x) / 2}px, ${high}px) scale(1.15)` }, { transform: `translate(${tx - x}px, ${ty - y}px) scale(.6)` }], ms, { delay, easing: 'ease-in', fill: 'both' });
    img.remove();
  }
  function pop(text, big) {
    const face = portrait();
    if (!face) return;
    const [x, y] = middle(face.getBoundingClientRect()), b = document.createElement('b');
    b.className = `damage${big ? ' big' : ''}`; b.textContent = text; b.style.left = `${x}px`; b.style.top = `${y}px`;
    document.body.append(b);
    b.animate([{ transform: 'translate(-50%, -50%) scale(.6)' }, { transform: 'translate(-50%, -110%) scale(1.1)', offset: 0.25 }, { transform: 'translate(-50%, -190%)', opacity: 0 }], { duration: 1000, fill: 'both' }).finished.catch(() => {}).then(() => b.remove());
  }
  // shots: pictures and cells of cleared tiles, weak ones first. damage: what they did together.
  async function hit(shots, damage, weak) {
    const face = portrait();
    if (!face) return;
    const to = middle(face.getBoundingClientRect());
    await Promise.all(shots.slice(0, 9).map(({ art, i }, n) => fly(art, cell(i), to, 380, n * 28, 30)));
    if (words()) pop(`+${damage}`, weak);
    const now = portrait(), d = weak ? 7 : 3;
    if (now) move(now, [0, -d, 0, -d, 0].map((y, k) => ({ transform: `translateY(${y}px) rotate(${y && weak ? k % 4 === 1 ? 9 : -9 : 0}deg)` })), 260);
  }
  // The boss jumps, then its prank flies to the cells, or to the part of the screen it is aimed at.
  async function strike(art, cells, aim) {
    const face = portrait();
    if (!face) return;
    await move(face, [{ transform: 'none' }, { transform: 'translateY(6px) scale(.85)' }, { transform: 'translateY(-14px) scale(1.5)' }, { transform: 'none' }], 420);
    const from = middle(face.getBoundingClientRect()), to = cells.length ? cells.map(cell) : [middle((document.getElementById(aim) || board).getBoundingClientRect())];
    await Promise.all(to.map((t, n) => fly(art, from, t, 420, n * 60, cells.length ? 32 : 52)));
  }
  // Collected tiles fly to the place where they are counted. target: finds it, because it is drawn anew after each step.
  async function collect(shots, target) {
    if (!target() || !shots.length) return;
    const to = middle(target().getBoundingClientRect());
    await Promise.all(shots.slice(0, 9).map(({ art, i }, n) => fly(art, cell(i), to, 650, n * 60, 38)));
    const now = target();
    if (now) move(now, [{ transform: 'none' }, { transform: 'scale(1.35)' }, { transform: 'none' }], 300);
  }
  return { hit, strike, collect };
}

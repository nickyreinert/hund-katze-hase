// Draws the mini-games on the board canvas and tells which spot was hit. A spot is a cell, or a column of Daisy Chain (COLS and up: spare cards).
import { cells as diskCells, isDone, files } from './defrag.js';
import { number, lost } from './scan.js';
import { state } from './chain.js';
import { tiles, minis, oval, COLOUR, put } from './sprites.js';

const SIZE = 208, INK = '#3a2418', CREAM = '#ffffff';
const FILE = [['#3f6df0', '#142a72', '#8fb0ff'], ['#f08a2c', '#7a3a05', '#ffc98a'], ['#1fa35a', '#0c4a2c', '#7deba8'], ['#e8394a', '#6d0f1c', '#ff9b98'], ['#b04ac4', '#4b1654', '#e79bf2'], ['#d9b01f', '#6b4c05', '#fff0a3'], ['#2a9fb5', '#0b4d5c', '#8df1fb'], ['#8d9ab8', '#39435c', '#d9e2f5']];
const DIGIT = ['', '#1d4f9c', '#22682f', '#a8321c', '#6a2fa0', '#7a3a05', '#0b4d5c', '#3a2418', '#3a2418'];
const FUR = [['#c9803c', '#8a4a22', '#f0b878'], ['#6a4630', '#3a2418', '#a87850'], ['#f0c070', '#b07a30', '#ffe4b0'], ['#8d8a96', '#54525e', '#c4c2cc']];   // middle, dark, light
const COLS = 6, CARD = 32, TALL = 42, STEP = 17, LOW = 160;   // Daisy Chain: card size, overlap, top of the lower row

export function createTable(g, ui, calm) {
  const shown = new Map();   // part or card -> display position
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const text = (t, x, y, size, c, edge = INK) => {
    g.font = `700 ${size}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    if (edge) { g.lineWidth = 3; g.strokeStyle = edge; g.strokeText(t, x, y); }
    g.fillStyle = c; g.fillText(t, x, y);
  };
  const grid = m => {
    const h = m.h || m.disk.length / m.w, c = Math.floor(SIZE / Math.max(m.w, h));
    return { c, h, x0: (SIZE - c * m.w) >> 1, y0: (SIZE - c * h) >> 1 };
  };
  const cell = (m, i) => { const { c, x0, y0 } = grid(m); return { x: x0 + i % m.w * c, y: y0 + Math.floor(i / m.w) * c, w: c, h: c }; };
  const column = (n, i) => ({ x: 3 + i * 34, y: 4 + Math.max(0, n - 1) * STEP, w: CARD, h: TALL });
  const SPARE = { x: 173, y: LOW, w: CARD, h: TALL };
  const spot = (m, i) => m.k !== 'chain' ? cell(m, i) : i >= COLS || i < 0 ? SPARE : column(state(m).cols[i].length, i);
  const middle = (m, i) => { const r = spot(m, i); return [r.x + r.w / 2, r.y + r.h / 2]; };
  function spotAt(m, x, y) {   // -1: nothing there
    if (m.k === 'chain') return y > LOW - 12 ? x > 150 ? COLS : -1 : Math.max(0, Math.min(COLS - 1, Math.floor((x - 2) / 34)));
    const { c, h, x0, y0 } = grid(m), a = Math.floor((x - x0) / c), b = Math.floor((y - y0) / c);
    return a >= 0 && b >= 0 && a < m.w && b < h ? b * m.w + a : -1;
  }
  function glide(key, x, y, dt, from) {   // moves the display position towards x, y
    let p = shown.get(key);
    if (!p) shown.set(key, p = from || { x, y });
    const f = calm.matches ? 1 : Math.min(1, dt * 13);
    p.x += (x - p.x) * f; p.y += (y - p.y) * f;
    p.far = Math.abs(x - p.x) + Math.abs(y - p.y);
    if (p.far < 0.6) { p.x = x; p.y = y; p.far = 0; }
    return p;
  }
  function bracket({ x, y, w, h }, c, grow) {
    x -= grow; y -= grow; w += grow * 2; h += grow * 2;
    for (const [a, b, q, r] of [[0, 0, 9, 2], [0, 0, 2, 9], [w - 9, 0, 9, 2], [w - 2, 0, 2, 9], [0, h - 2, 9, 2], [0, h - 9, 2, 9], [w - 9, h - 2, 9, 2], [w - 2, h - 9, 2, 9]]) box(c, x + a, y + b, q, r);
  }

  // A piece of a dachshund that looks to the left: head, belly or bottom. The jumper has a colour and a pattern of its own, the number says the place.
  function dachshund(q, x, y, c, ok) {
    const [fur, dark, light] = FUR[q.f % FUR.length], [mid, deep, pale] = FILE[q.f % FILE.length], first = !q.p, last = q.p === q.of - 1;
    const top = y + Math.round(c * 0.36), h = Math.round(c * 0.4), a = x + (first ? Math.round(c * 0.42) : 0), b = x + c - (last ? Math.round(c * 0.2) : 0);
    const put = (col, px, py, w, t) => box(col, px, py, w, t), leg = lx => { put(INK, lx - 1, top + h - 2, 8, c * 0.2 + 2 | 0); put(dark, lx, top + h - 2, 6, c * 0.2 | 0); };
    if (first) leg(x + c - 12); if (last) leg(x + 5);
    if (last) { put(INK, b - 1, y + 5, 6, h); put(dark, b, y + 6, 4, h); }   // tail
    put(INK, a - (first ? 1 : 0), top - 1, b - a + 1 + (last ? 1 : 0), h + 2);
    put(fur, a, top, b - a, h); put(light, a, top, b - a, 2);
    const s = first ? a + 9 : a, e = last ? b - 8 : b;   // jumper
    put(mid, s, top - 1, e - s, h + 2); put(deep, s, top + h - 1, e - s, 2);
    for (let k = s + 2; k < e - 3; k += 7) q.f % 4 === 0 ? put(pale, k, top - 1, 2, h) : q.f % 4 === 1 ? put(pale, k, top + 2 + (k & 1) * 6, 3, 3) : q.f % 4 === 2 && k === s + 2 ? (put(pale, s, top + 1, e - s, 2), put(pale, s, top + h - 5, e - s, 2)) : q.f % 4 === 3 && put(pale, k, top + h - 5, 4, 4);
    if (first) {   // head
      const m = y + Math.round(c * 0.36);
      oval(put, INK, x + c * 0.36, m, c * 0.27, c * 0.25); oval(put, INK, x + c * 0.2, m + 4, c * 0.2, c * 0.13);
      oval(put, fur, x + c * 0.36, m, c * 0.27 - 1, c * 0.25 - 1); oval(put, light, x + c * 0.2, m + 4, c * 0.2 - 1, c * 0.13 - 1);
      put(INK, x + 1, m + 1, 4, 4); put(INK, x + Math.round(c * 0.28), m - 4, 3, 4); if (ok) put('#e8394a', x + 7, m + 7, 4, 4);
      oval(put, dark, x + c * 0.52, m + 3, c * 0.11, c * 0.22);
    }
    const nx = first ? x + c * 0.78 : last ? x + c * 0.36 : x + c / 2;
    text(q.p + 1, Math.round(nx), top + h / 2 + 7 | 0, c > 36 ? 20 : 18, CREAM, INK);
  }
  function defrag(m, now, dt) {
    const d = diskCells(m), { c } = grid(m), done = new Set(files(m).filter(f => isDone(m, f, d)));
    const late = [];
    d.forEach((q, i) => {
      const r = cell(m, i);
      box((i + Math.floor(i / m.w)) % 2 ? '#c8e89a' : '#b8de88', r.x, r.y, c, c);
      if (!q) { oval(box, '#a4cf74', r.x + c / 2, r.y + c / 2, 4, 3); if (ui.sel >= 0) bracket({ x: r.x + 3, y: r.y + 3, w: c - 6, h: c - 6 }, '#ffffff', 0); }
      if (q?.fix) g.drawImage(tiles.stone, r.x + (c - 32 >> 1), r.y + (c - 32 >> 1), 32, 32);
      else if (q) {
        const p = ui.drag && ui.sel === i ? Object.assign(shown.get(q.f * 9 + q.p) || {}, { x: ui.drag.x - c / 2, y: ui.drag.y - c / 2, far: 99 }) : glide(q.f * 9 + q.p, r.x, r.y, dt);
        late.push([p, q, i]);
      }
    });
    for (const [p, q, i] of late.sort((a, b) => a[0].far - b[0].far)) {   // parts on the move lie on top
      const x = Math.round(p.x), y = Math.round(p.y);
      dachshund(q, x, y, c, done.has(q.f));
      if (ui.sel === i) bracket({ x, y, w: c, h: c }, '#e8394a', Math.floor(now / 600) % 2);
    }
  }

  function scan(m) {
    const over = lost(m);
    for (let i = 0; i < m.w * m.h; i++) {
      const { x, y, w: c } = cell(m, i), bad = m.bad?.includes(i), mid = [x + c / 2, y + c / 2];
      if (m.open.includes(i) || (over && bad)) {
        box('#e8c890', x, y, c, c); box('#d4ac6c', x, y + c - 1, c, 1); box('#d4ac6c', x + c - 1, y, 1, c);
        if (bad) g.drawImage(minis.mole, x + 1, y + 1, c - 2, c - 2);
        else { const n = number(m, i); if (n) text(n, x + c / 2, y + c / 2 + 8, 24, DIGIT[n], '#fff6df'); }
        continue;
      }
      box((i + Math.floor(i / m.w)) % 2 ? '#8ecb5e' : '#7fbf50', x, y, c, c); box('#6aa83e', x, y + c - 1, c, 1); box('#6aa83e', x + c - 1, y, 1, c);
      oval(box, '#7a4a28', mid[0], mid[1] + 4, c * 0.34, c * 0.22); oval(box, '#a06a3c', mid[0], mid[1] + 2, c * 0.28, c * 0.17); oval(box, '#c08a54', mid[0] - 2, mid[1], c * 0.14, c * 0.08);   // a hill of earth
      if (m.marks.includes(i)) {   // little flag
        const a = Math.round(mid[0]) - 5, b = y + 4;
        box(INK, a - 1, b - 1, 4, c * 0.6 | 0); box('#ffffff', a, b, 2, (c * 0.6 | 0) - 2); for (let k = 0; k < 6; k++) { box(INK, a + 2, b + k * 2 - 1, 13 - Math.abs(k - 2.5) * 4 + 2 | 0, 4); } for (let k = 0; k < 6; k++) box('#e8394a', a + 2, b + k * 2, 13 - Math.abs(k - 2.5) * 4 | 0, 2);
      }
    }
  }

  function card(q, x, y) {
    x = Math.round(x); y = Math.round(y);
    box(INK, x - 1, y - 1, CARD + 2, TALL + 2); box('#e2d3bd', x, y, CARD, TALL); box('#fffaf0', x, y, CARD - 1, TALL - 2);
    box(COLOUR[q.t], x + 1, y + 1, CARD - 3, 14);
    text(q.n, x + CARD / 2, y + 14, 16, CREAM, INK);
    put(g, tiles[q.t], x + 4, y + 16);
  }
  function chain(m, dt) {
    const s = state(m), key = q => q.t * 9 + q.n;
    box('#9bd070', 0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 8) for (let x = y % 16 ? 4 : 0; x < SIZE; x += 8) box('#a9da80', x, y, 2, 2);
    for (let c = 0; c < COLS; c++) { const r = column(1, c); box('#83b85a', r.x, r.y, CARD, TALL); }
    box('#d9a45c', 0, LOW - 8, SIZE, SIZE - LOW + 8); box('#a8642e', 0, LOW - 8, SIZE, 2);
    // spare cards: own back, a paw
    box('#c08a44', SPARE.x, SPARE.y, CARD, TALL);
    s.spare.forEach((q, k) => {
      const x = SPARE.x - k * 2, y = SPARE.y - k;
      box(INK, x - 1, y - 1, CARD + 2, TALL + 2); box('#2f7fe0', x, y, CARD, TALL); box('#a8d0ff', x, y, CARD, 1);
      oval(box, '#ffffff', x + 16, y + 25, 7, 5.5); for (const [a, b] of [[7, 18], [13, 13], [19, 13], [25, 18]]) oval(box, '#ffffff', x + a, y + b, 2.4, 3);
    });
    const late = [];
    s.cols.forEach((col, c) => col.forEach((q, k) => { const r = column(k + 1, c); late.push([glide(key(q), r.x, r.y, dt, { ...SPARE }), q]); }));
    const tail = s.chain.slice(-7);   // the newest card on the right, earlier ones behind it
    const lead = 96 - (tail.length - 1) * 15;
    box('#e8394a', 0, LOW + 20, lead, 3); box('#a8202e', 0, LOW + 23, lead, 1);
    tail.forEach((q, k) => late.push([glide(key(q), 96 - (tail.length - 1 - k) * 15, LOW, dt, { ...SPARE }), q, k + 1]));
    late.sort((a, b) => (a[2] || 0) - (b[2] || 0) || a[0].far - b[0].far);
    for (const [p, q] of late) card(q, p.x, p.y);
    bracket({ x: 96, y: LOW, w: CARD, h: TALL }, '#e8394a', 1);
  }

  let deal = null;
  function draw(m, now, dt) {
    if (deal !== (m.disk || m.table)) { deal = m.disk || m.table; shown.clear(); }   // another game
    box('#a4cf74', 0, 0, SIZE, SIZE);
    if (m.k === 'defrag') defrag(m, now, dt); else if (m.k === 'scan') scan(m); else chain(m, dt);
    const on = Math.floor(now / 600) % 2;
    for (const i of ui.hint || []) bracket(spot(m, i), '#e8394a', on);
    for (const i of ui.look || []) bracket(spot(m, i), '#e8394a', on);
    if (ui.cursor >= 0) bracket(spot(m, ui.cursor), '#1d4f9c', 1);
  }
  return { draw, spotAt, middle };
}

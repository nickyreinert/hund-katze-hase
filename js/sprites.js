// All graphics are drawn from rectangles on 24×24 pixel sheets, no image files. Only the three friends and their relatives are drawn by hand, see drawn.js: their sheets have FINE times as many pixels.
import { NEW, MAX_CHARGE, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, TEE, STAMP, DISK, CHIP, JOY, TAPE, FAN, BAT, VIRUS, MAGNET, TERM, MAIL, CD, STONE, OFF } from './engine.js';
import { AWARDS } from './awards.js';
import { drawn } from './drawn.js';
export const PX = 24, FINE = 8;

export function sheet(size, draw, height = size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = height;
  const g = c.getContext('2d', { willReadFrequently: true });   // stays out of the graphics memory: reading it back for url() is slow on phones
  draw((col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, g);
  return c;
}
// A fine sheet is still addressed in 24×24 steps, but holds smooth lines.
export const fine = (size, draw, height = size) => sheet(size * FINE, (p, g) => { g.scale(FINE, FINE); draw(p, g); }, height * FINE);
const isFine = img => img.width >= PX * FINE;   // no pixel sheet is that wide
// Puts a tile of either sort on a canvas: pixels stay sharp, hand drawn lines stay smooth.
export function put(g, img, x, y, w = PX, h = w) {
  const was = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = isFine(img); g.drawImage(img, x, y, w, h); g.imageSmoothingEnabled = was;
}
// The sheet for something made out of this tile: as fine as the tile itself.
const like = (img, ...rest) => (isFine(img) ? fine : sheet)(...rest);
export const O = '#3a2418';   // outline: dark brown
// The same with a dark line around everything drawn, so shapes stand out on any ground. Leave one pixel free at the edge.
export function inked(size, draw, height = size) {
  const art = sheet(size, draw, height), edge = sheet(size, (p, g) => { g.drawImage(art, 0, 0); g.globalCompositeOperation = 'source-in'; p(O, 0, 0, size, height); }, height);
  return sheet(size, (p, g) => { for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) g.drawImage(edge, x, y); g.drawImage(art, 0, 0); }, height);
}
// Round shapes without soft edges: middle and radius.
export const oval = (p, c, x, y, rx, ry = rx) => { for (let v = Math.ceil(y - ry); v < y + ry; v++) { const d = rx * Math.sqrt(Math.max(0, 1 - ((v + 0.5 - y) / ry) ** 2)), a = Math.round(x - d), b = Math.round(x + d); if (b > a) p(c, a, v, b - a, 1); } };
const star = (p, c, x, y) => { p(c, x, y - 2, 1, 5); p(c, x - 2, y, 5, 1); };
const both = (p, c, x, y, w = 1, h = 1) => { p(c, x, y, w, h); p(c, PX - x - w, y, w, h); };   // the same on the other side
const ear = (p, c, x, y, n) => { for (let k = 0; k < n; k++) both(p, c, x, y + k, 1 + k * 0.8 | 0, 1); };   // pointed, for cats

// The three friends. mood: 0 awake, 1 asleep, 2 wild.
const eyes = (p, y, x, mood, c = O) => {
  if (mood === 1) { both(p, c, x, y + 2, 4, 1); both(p, c, x - 1, y + 1); both(p, c, x + 4, y + 1); return; }
  if (mood === 2) { both(p, '#fffaf0', x - 1, y - 1, 5, 5); both(p, c, x, y, 3, 3); both(p, '#fffaf0', x + 1, y + 1); return; }
  both(p, c, x, y, 3, 4); p('#fffaf0', x, y, 1, 2); p('#fffaf0', PX - x - 3, y, 1, 2);
};
const dog = (p, mood = 0) => {
  oval(p, '#f4a340', 12, 12, 8.5, 9); p('#ffc676', 8, 4, 8, 1); oval(p, '#fff0d8', 12, 17, 5.6, 4.6);
  oval(p, '#8a4a22', 4.2, 11, 3.2, 7.5); oval(p, '#8a4a22', 19.8, 11, 3.2, 7.5); p('#a9632f', 3, 6, 2, 6); p('#a9632f', 18, 6, 2, 6);
  eyes(p, 9, 7, mood); p(O, 10, 14, 4, 2); p(O, 11, 16, 2, 2);
  if (mood !== 1) { p('#f0566a', 10, 18, 4, 4); p('#c93a50', 12, 18, 1, 3); }
};
const cat = (p, mood = 0, [col, light, dark, eye] = ['#8f88d0', '#b9b3ee', '#655da8', '#e8f06a']) => {
  ear(p, col, 2, 1, 11); ear(p, '#ffb3c4', 3, 4, 6); oval(p, col, 12, 14, 10.4, 8);
  p(dark, 11, 6, 2, 4); both(p, dark, 7, 7, 2, 3); p(light, 7, 18, 10, 3); p(light, 8, 17, 8, 1);
  if (mood) eyes(p, 11, 5, mood); else { both(p, eye, 5, 11, 4, 4); both(p, O, 7, 11, 1, 4); }
  p('#f0566a', 11, 16, 2, 1); p(O, 11, 17, 2, 1); both(p, O, 9, 18, 2, 1); both(p, O, 8, 17); both(p, '#fffaf0', 1, 15, 4, 1); both(p, '#fffaf0', 2, 18, 3, 1);
};
const rabbit = (p, mood = 0, [col, inner] = ['#fff6ec', '#ff9fb6']) => {
  oval(p, col, 7.5, 7, 3, 6.5); oval(p, col, 16.5, 7, 3, 6.5); both(p, inner, 7, 3, 2, 8);
  oval(p, col, 12, 16, 8.6, 6.8); both(p, inner, 5, 17, 2, 2); eyes(p, 13, 7, mood); p('#f0566a', 11, 17, 2, 1); p(O, 11, 18, 2, 1); p('#ffffff', 10, 19, 4, 3); p('#d9c4b4', 12, 19, 1, 3);
};
const ART = {
  [CHIP](p) {   // three logs
    for (const [x, y] of [[7, 17], [17, 17], [12, 8]]) { oval(p, '#7d4420', x, y, 5, 5); oval(p, '#f2c078', x, y, 3.8, 3.8); oval(p, '#c98443', x, y, 2.4, 2.4); oval(p, '#f2c078', x, y, 1.4, 1.4); }
  },
  [FAN](p) {   // pillow with a heart
    p('#1f9aa3', 4, 4, 17, 17); p('#35c4c8', 4, 4, 16, 15); p('#8be9e6', 5, 4, 14, 1); for (const [x, y] of [[2, 2], [18, 2], [2, 18], [18, 18]]) p('#35c4c8', x, y, 4, 4); p('#1f9aa3', 18, 21, 4, 1); p('#1f9aa3', 2, 21, 4, 1);
    p('#fffaf0', 8, 9, 3, 4); p('#fffaf0', 13, 9, 3, 4); p('#fffaf0', 9, 10, 6, 4); p('#fffaf0', 10, 14, 4, 1); p('#fffaf0', 11, 15, 2, 1);
  },
  [BAT](p) {   // biscuit in the shape of a bone
    for (const [x, y] of [[5, 8], [5, 15], [19, 8], [19, 15]]) { oval(p, '#d9930f', x, y + 0.6, 4, 4); oval(p, '#ffd23f', x, y, 3.8, 3.8); } p('#d9930f', 5, 9, 14, 7); p('#ffd23f', 5, 8, 14, 6); p('#fff0a8', 4, 5, 3, 1); p('#fff0a8', 8, 8, 8, 1); for (const x of [8, 12, 16]) p('#b5760a', x, 11);
  },
  [LASER](p) {   // bowl: three paw marks show how full it is
    p('#c22436', 3, 12, 18, 9); p('#e8394a', 3, 11, 18, 8); p('#e8394a', 2, 14, 20, 7); p('#ff8f8f', 3, 11, 18, 1); oval(p, '#7a1522', 12, 11, 9, 2.4); for (const x of [4, 10, 16]) p('#7a1522', x, 15, 4, 4);
  },
  [TEE](p) {   // beach ball: joins any line
    oval(p, '#fffaf0', 12, 12, 10.5); for (let y = 2; y < 22; y++) { const d = Math.sqrt(Math.max(0, 110 - (y + 0.5 - 12) ** 2)); p('#e8394a', Math.round(12 - d), y, Math.round(d * 0.62), 1); p('#2f7fe0', Math.round(12 + d * 0.38), y, Math.round(d * 0.62), 1); } p('#ffd23f', 10, 9, 4, 6); p('#ffd23f', 9, 10, 6, 4); p('#ffffff', 6, 5, 3, 2);
  },
  [VIRUS](p) {   // burr with hooks and a sleepy face
    for (const [x, y] of [[11, 0], [11, 21], [0, 11], [21, 11], [3, 3], [18, 3], [3, 18], [18, 18]]) p('#7c8a2a', x + 0, y, 3, 3); p('#7c8a2a', 10, 2, 5, 20); p('#7c8a2a', 2, 10, 20, 5); oval(p, '#a8b545', 12.5, 12.5, 7.6); oval(p, '#c8d46a', 11.5, 10.5, 5, 4);
    p(O, 8, 11, 3, 1); p(O, 14, 11, 3, 1); p(O, 9, 12, 2, 2); p(O, 14, 12, 2, 2); p(O, 11, 16, 3, 1); p('#f0a0a0', 7, 15, 2, 1); p('#f0a0a0', 16, 15, 2, 1);
  },
  [MAGNET](p) {   // whistle
    p('#e0408a', 8, 8, 14, 6); p('#ff8fc0', 8, 8, 14, 1); oval(p, '#e0408a', 9, 14, 7, 7); oval(p, '#ff8fc0', 8, 12, 3, 2.4); oval(p, O, 10, 15, 2.6); p('#fffaf0', 9, 14); p(O, 14, 8, 2, 3); for (const [x, y] of [[4, 2], [9, 1], [14, 3]]) p('#ffb200', x, y, 2, 4);
  },
  [TERM](p) {   // post with the lead around it
    p('#a8642e', 7, 2, 10, 20); p('#d08c4c', 7, 2, 3, 20); p('#f2c078', 7, 2, 10, 2); p('#e8394a', 1, 11, 22, 4); p('#ff8f8f', 1, 11, 22, 1); p('#c22436', 6, 10, 12, 6); p('#e8394a', 6, 10, 12, 4);
  },
  [MAIL](p) {   // chick in half an egg
    oval(p, '#ffe04a', 12, 11, 8, 9); p('#ffe04a', 11, 1, 2, 2); p('#fff4a8', 7, 6, 4, 2); both(p, O, 7, 9, 3, 3); p('#fffaf0', 7, 9); p('#fffaf0', 14, 9); p('#f08020', 10, 12, 4, 3); p('#d06010', 10, 14, 4, 1);
    oval(p, '#fffaf0', 12, 17, 9, 5.5); for (let x = 3; x < 21; x += 6) { p('#ffe04a', x, 13, 3, 3); p('#fffaf0', x + 3, 14, 3, 3); } p('#e2d3bd', 5, 20, 14, 1);
  },
  [CD](p) {   // pinwheel
    for (const [c, l, f] of [['#e8394a', '#ff8f8f', (a, b) => [12 + a, 11 - b]], ['#2f7fe0', '#8fc0ff', (a, b) => [12 + b, 12 + a]], ['#f0a000', '#ffe08a', (a, b) => [11 - a, 12 + b]], ['#2fa84a', '#9be8a8', (a, b) => [11 - b, 11 - a]]]) for (let b = 0; b < 10; b++) for (let a = 0; a < 10 - b * 0.6; a++) if (a >= b * 0.35 - 1) p(a > 7 - b * 0.6 ? l : c, ...f(a, b));
    oval(p, '#fffaf0', 12, 12, 2.4);
  },
  [STONE](p) { oval(p, '#7b8791', 12, 14, 10.5, 8); oval(p, '#a7b3bc', 11, 12, 9, 6.5); p('#d3dce3', 6, 7, 7, 2); p('#7b8791', 14, 11, 4, 1); p('#7b8791', 6, 14, 3, 1); p('#5fae3c', 2, 19, 4, 2); p('#5fae3c', 17, 20, 5, 1); },
  [OFF](p) {   // snail: always comes last
    p('#f2c078', 2, 18, 20, 3); p('#f2c078', 18, 9, 4, 11); both(p, '#f2c078', 21, 5, 1, 4); p('#f2c078', 18, 5, 1, 4); p('#d99a50', 2, 20, 20, 1); p(O, 20, 11, 1, 2); oval(p, '#b0559c', 10, 12, 8, 8); oval(p, '#dc8cc8', 10, 12, 6, 6); oval(p, '#b0559c', 10, 12, 4, 4); oval(p, '#dc8cc8', 10, 12, 2, 2);
  },
};
// Their relatives with a talent: the same drawings, with something added that shows the talent.
const pen = g => (path, fill, line = 0.95) => { const q = new Path2D(path); g.lineCap = g.lineJoin = 'round'; if (fill) { g.fillStyle = fill; g.fill(q); } if (line) { g.lineWidth = line; g.strokeStyle = O; g.stroke(q); } };
const ring = (x, y, rx, ry = rx) => `M${x - rx},${y}a${rx},${ry} 0 1,0 ${rx * 2},0a${rx},${ry} 0 1,0 ${-rx * 2},0Z`;
const GREY = { bold: 1.35, col: '#b4c1d0', ear: '#66758a' };
const KINDRED = {
  [MOUSE](g, draw) {   // rabbit in the middle of a jump
    draw(ring(2.6, 14.4, 2), '#ffffff'); draw('M9,19.5C6,23.6 2.2,23.4 1.4,21.8C1.2,20.4 3.6,19.8 5.4,18.6Z', '#fff6ec'); draw('M15,18.6C18.5,20.4 22,20.4 22.8,18.8C22.8,17.2 19,16.8 16.4,15.4Z', '#fff6ec');
    draw('M3.4,17.4C2.6,12.4 7.4,9.8 12,11.4C17,13 18.6,16.6 16.4,19C13.6,21.8 4.6,22 3.4,17.4Z', '#fff6ec'); drawn(g, 'rabbit', 6.4, -0.2, 17.6, { bold: 1.8 });
  },
  [PRINTER](g, draw) {   // rabbit that digs in a flower pot
    drawn(g, 'rabbit', 2.6, -0.3, 18.8, { bold: 1.7 });
    draw('M4.4,18.6H19.6L18.2,23.4H5.8Z', '#8f6fd8'); draw('M3,17H21V19.6H3Z', '#b49cf0'); draw('M12,20.4L13.6,20.7L12.4,22.6Z', '#ff8a2a', 0.5);
  },
  [PAGER](g, draw) {   // blue rabbit that listens
    drawn(g, 'rabbit', 0, 0, PX, { bold: 1.35, col: '#a9c6e6' }); g.save(); g.lineWidth = 1.3; g.strokeStyle = '#d95f00'; g.stroke(new Path2D('M4.6,2.6C3.2,4.8 3.2,7.2 4.6,9.4M1.9,1.2C-0.2,4.4 -0.2,7.8 1.9,11')); g.restore();
  },
  [MONITOR](g, draw) {   // grey dog, asleep in a nightcap
    drawn(g, 'dog', 0, 3, PX, { ...GREY, eyes: false }); draw('M8.6,13.2C9.4,14.4 10.8,14.4 11.6,13.3M13.8,14.2C14.6,15.4 16,15.4 16.8,14.3', '');
    draw('M6.4,9.6C7,3.4 12.4,0.6 18,2.2C20.6,3 21.8,5 21.6,7.4C19.8,5.6 18.4,5.6 17.6,6L18.2,10Z', '#4f86ea'); draw('M5.8,8.4C10,6.8 14.6,6.8 18.6,8.8L18.2,11.6C14,9.8 10,9.8 6,11.2Z', '#fffaf0'); draw(ring(21.4, 8.4, 1.7), '#fffaf0');
  },
  [MODEM](g, draw) {   // black cat that calls
    drawn(g, 'cat', 0, 0, PX, { bold: 1.35, col: '#6a5f9c', eyes: false }); draw(ring(9.7, 18.3, 2.3, 2.1), '#c9203f', 0.8); draw(ring(9.7, 19.3, 1.3, 0.8), '#ff9fb0', 0);
    g.lineWidth = 1.2; g.strokeStyle = '#fffaf0'; g.stroke(new Path2D('M6.4,12.4C7.2,10.9 8.8,10.9 9.6,12.4M12.8,13.2C13.6,11.7 15.2,11.7 16,13.2'));
  },
  [STAMP](g, draw) {   // cream cat with a headscarf and soap bubbles
    drawn(g, 'cat', 0, 0, PX, { bold: 1.35, col: '#f8e3b6' }); draw('M4.6,7.2C9,4.6 15,4.8 20.4,7.6L19.8,10.6C15,8 9.4,7.6 5,10Z', '#e8394a'); for (const [x, y] of [[7.6, 7.7], [11, 6.7], [14.6, 7.1], [17.8, 8.4]]) draw(ring(x, y, 0.7), '#fffaf0', 0);
    draw(ring(20.2, 20.4, 2.6), '#c5f1ff', 0.7); draw(ring(19.4, 19.5, 0.7), '#ffffff', 0); draw(ring(3, 21, 1.9), '#c5f1ff', 0.7);
  },
  [RAM](g, draw) {   // brown dog with a helmet
    drawn(g, 'dog', 0, 3.4, PX, { bold: 1.35, col: '#c98652', ear: '#74391a' });
    draw('M6,10.2C6,1.6 18.6,1.4 18.8,10.8Z', '#ffd23f'); draw('M10.6,3.8C10.6,2 14.4,2 14.4,3.9L14.2,8.6H10.8Z', '#ffe88a', 0.7); draw('M4.4,9.6C9,8.2 15.6,8.4 20.4,10.2L20.2,12.2C15.4,10.6 9.4,10.4 4.6,11.6Z', '#f0b020');
  },
};
const related = paint => fine(PX, (p, g) => paint(g, pen(g)));
const FRIENDS = { [DISK]: 'dog', [JOY]: 'rabbit', [TAPE]: 'cat' };
export const tiles = Object.fromEntries([...Object.entries(ART).map(([k, draw]) => [k, inked(PX, draw)]), ...Object.entries(FRIENDS).map(([k, id]) => [k, fine(PX, (p, g) => drawn(g, id, 0, 0, PX, { bold: 1.35 }))]), ...Object.entries(KINDRED).map(([k, paint]) => [k, related(paint)])]);
// Tiles that show a state: a dog that has woken up, and bowls with one to three portions.
export const warm = related((g, draw) => { drawn(g, 'dog', 0, 3, PX, GREY); for (const [x, y] of [[4, 4.4], [12, 3], [20, 4.4]]) draw(`M${x},${y - 3}L${x + 0.9},${y - 0.9}L${x + 3},${y}L${x + 0.9},${y + 0.9}L${x},${y + 3}L${x - 0.9},${y + 0.9}L${x - 3},${y}L${x - 0.9},${y - 0.9}Z`, '#ffe04a', 0.7); });
export const charged = Array.from({ length: MAX_CHARGE + 1 }, (_, n) => inked(PX, (p, g) => { if (n) { oval(p, '#a8642e', 12, 11, 8, 2 + n * 2); for (let k = 0; k < n * 3; k++) p('#e0a050', 6 + k * 5 % 12, 10 - k % (n * 2), 2, 1); p('#e8394a', 3, 12, 18, 9); } g.drawImage(sheet(PX, q => { ART[LASER](q); if (n) q('#e8394a', 3, 12, 18, 2); }), 0, n ? 12 : 0, 24, 12, 0, n ? 12 : 0, 24, 12); if (!n) g.drawImage(tiles[LASER], 0, 0); for (let k = 0; k < n; k++) { p('#ffd23f', 4 + k * 6, 15, 4, 4); p('#fff0a8', 4 + k * 6, 15, 4, 1); } }));
export const face = c => c.full ? warm : c.t === LASER ? charged[c.n || 0] : tiles[c.t];
export const COLOUR = { [DISK]: '#ffb550', [CHIP]: '#d99a5a', [JOY]: '#ffd9e2', [TAPE]: '#b9b3ee', [FAN]: '#5fe0e0', [BAT]: '#ffd23f', [MOUSE]: '#f2c8a0', [MODEM]: '#a79ccc', [PRINTER]: '#b8a8ff', [MONITOR]: '#b9c6d8', [TEE]: '#ff8f8f', [PAGER]: '#c0d8ee', [STAMP]: '#ffe6bc', [LASER]: '#ff9b98', [RAM]: '#f0b070', [VIRUS]: '#c8d46a', [MAGNET]: '#ff8fc0', [TERM]: '#f2c078', [MAIL]: '#ffe04a', [CD]: '#8fc0ff', [OFF]: '#dc8cc8', lock: '#ffe0a8' };
export const NAME = { [DISK]: 'Hunde', [CHIP]: 'Holz', [JOY]: 'Kaninchen', [TAPE]: 'Katzen', [FAN]: 'Kissen', [BAT]: 'Knochen', [MOUSE]: 'Hüpfer', [MODEM]: 'Miaukatzen', [PRINTER]: 'Buddler', [MONITOR]: 'Schlafmützen', [TEE]: 'Bälle', [PAGER]: 'Lauscher', [STAMP]: 'Putzkatzen', [LASER]: 'Näpfe', [RAM]: 'Bauhunde', [OFF]: 'Schnecken' };

// Tiles the player cannot move are drawn in grey.
export const grey = Object.fromEntries(Object.keys(tiles).map(t => [t, like(tiles[t], PX, (p, g) => {
  put(g, tiles[t], 0, 0);
  const pixels = g.getImageData(0, 0, tiles[t].width, tiles[t].width), d = pixels.data;
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 70 + (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.55;
  g.putImageData(pixels, 0, 0);
})]));
// Locked tiles sit in a closed basket. One bow means one match, two bows mean two.
const bow = (p, x) => { p(O, x - 1, 14, 9, 7); p('#e8394a', x, 15, 3, 5); p('#e8394a', x + 4, 15, 3, 5); p('#ffd23f', x + 2, 16, 3, 3); };
export const locked = Object.fromEntries([DISK, CHIP, JOY, TAPE, FAN, BAT, TERM, ...Object.values(NEW)].map(t => [t, [1, 2].map(n => like(tiles[t], PX, (p, g) => {
  put(g, tiles[t], 0, -1);
  p(O, 0, 11, 24, 13); p('#d9a45c', 1, 12, 22, 11); for (let y = 0; y < 4; y++) for (let x = y % 2 * 3; x < 22; x += 6) p('#a8703a', 1 + x, 13 + y * 3, Math.min(3, 22 - x), 1); p('#f2cf96', 1, 12, 22, 1);
  for (const x of n > 1 ? [3, 14] : [8]) bow(p, x);
}))]));
export const headArt = like(tiles[DISK], PX, (p, g) => { put(g, tiles[DISK], 0, 0); for (const [c, o] of [['#ffffff', 1], ['#e8394a', 0]]) for (let k = 0; k < 5; k++) for (const x of [k, 23 - k]) p(c, x, 11 - k - o, 1 + o, k * 2 + 2 + o * 2); });   // animal that runs along its line, for the rules
export const tiltArt = inked(PX, p => { for (const [y, w] of [[6, 13], [11, 18], [16, 11]]) { p('#5fb8e8', 2, y, w, 2); p('#5fb8e8', 1 + w, y - 3, 2, 4); p('#5fb8e8', w - 1, y - 4, 3, 2); } });   // wind
// Puddles: a shallow one, and a deep one that needs two matches.
export const sector = [1, 2].map(n => sheet(26, p => {
  oval(p, n === 2 ? '#1d5f9c' : '#4a9fd4', 13, 13, 12.6, 12); oval(p, n === 2 ? '#2f7fc0' : '#86cdf0', 13, 12.5, 11, 10.4); if (n === 2) oval(p, '#1d5f9c', 13, 13, 8, 7);
  p('#e4f7ff', 5, 6, 5, 1); p('#e4f7ff', 3, 9, 2, 1); p('#e4f7ff', 18, 20, 4, 1);
}));
// Rain cloud over four tiles.
export const popup = sheet(52, p => {
  for (let k = 0; k < 14; k++) { const x = 4 + k * 13 % 46, y = 26 + k * 7 % 20; p('#2f7fc0', x, y, 2, 5); }
  for (const [c, d] of [[O, 1], ['#e6eef4', 0]]) { oval(p, c, 14, 16, 12 + d, 9 + d); oval(p, c, 28, 12, 13 + d, 11 + d); oval(p, c, 40, 17, 10 + d, 8 + d); p(c, 6 - d, 16, 40 + d * 2, 9 + d); }
  p('#b9c9d6', 6, 22, 40, 3); p('#ffffff', 21, 4, 12, 2); for (const x of [20, 31]) { p(O, x, 13, 2, 3); p('#f0a0b0', x - 2 + (x > 25 ? 4 : 0), 17, 2, 1); } p(O, 24, 18, 5, 1);
});
// Pictures for the rules: a seesaw, a bent burrow.
export const rules = {
  isdn: inked(PX, p => { for (let k = 0; k < 5; k++) p('#e8394a', 12 - k, 13 + k * 2, k * 2 + 1, 2); p('#ffb200', 1, 11, 22, 3); p('#ffe08a', 1, 11, 22, 1); oval(p, '#f4a340', 4, 8, 3); oval(p, '#8f88d0', 20, 8, 3); }),
  pipe: inked(PX, p => { p('#a8642e', 1, 4, 17, 9); p('#a8642e', 9, 4, 9, 19); p('#5a3018', 1, 6, 15, 5); p('#5a3018', 11, 6, 5, 17); oval(p, '#fff6ec', 13.5, 17, 2.4); p('#fff6ec', 12, 12, 1, 3); p('#fff6ec', 14, 12, 1, 3); }),
};
// Icons of the mini-games: dachshund, closed molehill, mole, flag, two linked cards, back of a card, a piece of the meadow.
export const minis = {
  defrag: inked(PX, p => { oval(p, '#a8582c', 7, 9, 5); p('#a8582c', 2, 9, 5, 4); oval(p, '#7a3b1a', 9, 11, 2, 5); p(O, 1, 10, 2, 2); p(O, 5, 7, 1, 2); p('#2f7fe0', 11, 10, 7, 7); p('#a8582c', 9, 12, 13, 6); p('#2f7fe0', 11, 11, 6, 7); for (const x of [9, 18]) p('#7a3b1a', x, 18, 3, 4); p('#a8582c', 21, 7, 1, 6); }),
  plate: inked(PX, p => { oval(p, '#8a5a34', 12, 19, 10, 10); p('#a87444', 6, 13, 6, 2); p('#a87444', 12, 17, 5, 1); p('#6ec04a', 1, 19, 22, 4); p('#9be070', 1, 19, 22, 1); }),
  mole: inked(PX, p => { oval(p, '#5b5470', 12, 13, 9, 9); oval(p, '#ffb3c4', 12, 14, 3, 2); both(p, O, 6, 10, 4, 1); both(p, '#ffb3c4', 2, 18, 5, 4); p(O, 10, 18, 4, 1); }),
  scan: inked(PX, p => { p('#d08c4c', 6, 2, 2, 20); p('#e8394a', 8, 3, 12, 9); p('#ff8f8f', 8, 3, 12, 1); p('#fffaf0', 12, 6, 4, 3); }),
  chain: sheet(PX, p => { p('#5fae3c', 0, 11, 24, 3); for (const [x, y, c] of [[2, 2, '#ffb550'], [11, 5, '#b9b3ee']]) { p(O, x, y, 12, 17); p('#fffaf0', x + 1, y + 1, 10, 15); p(c, x + 1, y + 1, 10, 5); p('#e0408a', x + 4, y + 9, 4, 4); p('#ffd23f', x + 5, y + 10, 2, 2); } }),
  spare: sheet(PX, p => { p(O, 4, 2, 16, 21); p('#2f7fe0', 5, 3, 14, 19); oval(p, '#fffaf0', 12, 16, 4, 3); for (const [x, y] of [[7, 11], [10, 8], [14, 8], [17, 11]]) oval(p, '#fffaf0', x, y, 1.5, 2); }),
  meadow: inked(PX, p => { p('#8ecb5e', 2, 2, 20, 20); p('#b8ea88', 2, 2, 20, 2); p('#6aa83e', 2, 20, 20, 2); for (const [x, y] of [[5, 8], [16, 15], [6, 17]]) { p('#4f9a34', x, y, 1, 3); p('#4f9a34', x + 2, y + 1, 1, 2); } for (const [a, b] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) oval(p, '#fffaf0', 14 + a, 8 + b, 2); oval(p, '#ffd23f', 14, 8, 1.8); }),
};
export const tools = {
  pick: inked(PX, p => { p('#a8642e', 14, 9, 9, 2); p('#a8642e', 13, 17, 2, 5); p('#2fa84a', 2, 6, 14, 3); p('#2fa84a', 3, 9, 12, 4); p('#2fa84a', 5, 13, 9, 3); p('#8be08a', 2, 6, 14, 1); oval(p, O, 6, 18, 4); oval(p, '#ffd23f', 6, 18, 2); oval(p, '#f2c078', 7, 5, 3, 2); oval(p, '#c98443', 11, 5, 3, 2); }),
  solder: inked(PX, p => { for (let k = 0; k < 15; k++) { const w = k < 3 ? 2 + k * 2 : k > 11 ? 6 - (k - 11) : 8; p(k % 4 === 3 ? '#ffb3d1' : '#ff7ab0', 19 - k - (w >> 1), 3 + k, w, 1); } for (let k = 0; k < 19; k++) p('#fffaf0', 20 - k, 3 + k, 1, 1); p('#fffaf0', 2, 20, 2, 2); }),
  spray: inked(PX, p => { oval(p, '#ffd23f', 9, 12, 8, 9); g2(p); }),
};
function g2(p) { p('#8f6fe0', 14, 3, 7, 2); p('#8f6fe0', 14, 3, 2, 10); p('#8f6fe0', 20, 3, 2, 8); oval(p, '#8f6fe0', 13, 14, 2.6, 2); oval(p, '#8f6fe0', 19, 12, 2.6, 2); p(O, 4, 11, 4, 1); p(O, 3, 10); p(O, 8, 10); p(O, 5, 15, 3, 1); p('#ff9f6a', 3, 13, 2, 1); }
tools.rewind = inked(PX, p => {   // crab: walks backwards
  oval(p, '#f06a3c', 12, 14, 7.5, 5.5); p('#ff9f78', 8, 9, 8, 1); both(p, '#f06a3c', 9, 6, 1, 4); both(p, '#fffaf0', 8, 4, 3, 3); both(p, O, 9, 5); both(p, '#f06a3c', 2, 11, 4, 2); both(p, '#f06a3c', 1, 5, 2, 7); both(p, '#f06a3c', 4, 4, 2, 5); both(p, '#f06a3c', 1, 8, 5, 2);
  for (const y of [17, 20]) both(p, '#c94820', 2 + (y > 18), y, 4, 1); p(O, 10, 15, 4, 1); p(O, 9, 14); p(O, 14, 14);
});
// Games at the fair: a race, a broom, coloured paper with a star.
export const programs = {
  chain: inked(PX, p => { p('#a8642e', 3, 2, 2, 21); for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) p((x + y) % 2 ? O : '#fffaf0', 5 + x * 3, 3 + y * 3, 3, 3); }),
  clean: inked(PX, p => { for (let k = 0; k < 11; k++) p('#d08c4c', 20 - k, 1 + k, 3, 2); p('#e8394a', 7, 11, 6, 3); for (let k = 0; k < 7; k++) p('#ffd23f', 6 - k * 0.6 | 0, 14 + k, 9, 1); for (const x of [6, 9, 12]) p('#d9930f', x, 16, 1, 5); for (const [x, y] of [[17, 17], [20, 13]]) p('#7fd0f0', x, y, 2, 2); }),
  build: inked(PX, p => { p('#2f7fe0', 2, 10, 13, 12); p('#ff7ab0', 6, 6, 13, 12); p('#fffaf0', 6, 6, 13, 1); for (const [x, y, w, h] of [[12, 8, 2, 8], [9, 11, 8, 2], [10, 9, 6, 6]]) p('#ffd23f', x, y, w, h); }),
};
export const swaps = sheet(PX, p => {   // two arrows, one each way
  for (const [c, d] of [[O, 1], ['#ff8a1f', 0]]) { p(c, 3 + d, 7 + d, 13, 3); p(c, 8 + d, 15 + d, 13, 3); for (let k = 0; k < 5; k++) { p(c, 16 + k + d, 4 + k + d, 1, 9 - k * 2); p(c, 7 - k + d, 12 + k + d, 1, 9 - k * 2); } }
});

// Two steps of a running ant.
export const ant = [0, 1].map(n => inked(13, p => { oval(p, '#a8321c', 3, 5, 2, 2); oval(p, '#a8321c', 6.5, 5, 1.4, 1.4); oval(p, '#a8321c', 10, 4.5, 2, 2); for (const x of [4, 6, 8]) p('#a8321c', x + (n && x % 4 ? 1 : 0), 7, 1, 2); p('#a8321c', 11, 1, 1, 2); p('#ffffff', 10, 4); }, 10));

// A paw that points up at things.
export const pointer = inked(PX, p => { p('#fff6ec', 7, 10, 10, 13); p('#e9d3b4', 15, 12, 2, 11); oval(p, '#fff6ec', 12, 8, 8, 6); for (const x of [6, 12, 18]) oval(p, '#fff6ec', x, 5, 3, 4); for (const x of [6, 12, 18]) oval(p, '#ff9fb6', x, 4.6, 1.4, 1.8); oval(p, '#ff9fb6', 12, 10, 4, 2.6); });
export const heart = inked(PX, p => { both(p, '#ff4f6d', 4, 4, 7, 6); p('#ff4f6d', 3, 6, 18, 6); for (let k = 0; k < 8; k++) p('#ff4f6d', 4 + k, 12 + k, 16 - k * 2, 1); p('#ffc0cc', 5, 6, 4, 2); });
// Buttons that are always there: album, map, music, menu.
export const icons = {
  slots: inked(PX, p => { p('#2f7fe0', 3, 3, 17, 18); p('#8fc0ff', 3, 3, 17, 1); p('#1d4f9c', 3, 3, 3, 18); p('#fffaf0', 8, 6, 9, 9); oval(p, '#ffb550', 12.5, 10.5, 3); p('#fffaf0', 9, 17, 7, 2); }),
  map: inked(PX, p => { p('#9be070', 2, 4, 7, 16); p('#6ec04a', 9, 3, 6, 18); p('#9be070', 15, 4, 7, 16); for (const [x, y] of [[4, 16], [7, 14], [10, 12], [13, 11], [16, 9]]) p('#fffaf0', x, y, 2, 2); p('#e8394a', 17, 5, 3, 3); }),
  tune: inked(PX, p => { p('#8b3fc8', 9, 3, 11, 4); p('#8b3fc8', 9, 3, 3, 14); p('#8b3fc8', 17, 3, 3, 12); oval(p, '#8b3fc8', 8, 18, 4, 3); oval(p, '#8b3fc8', 16, 16, 4, 3); p('#d3a8f5', 9, 3, 11, 1); }),
  menu: inked(PX, p => { for (const [y, c] of [[4, '#e8394a'], [10, '#ffb200'], [16, '#2f7fe0']]) p(c, 3, y, 18, 4); }),
};

// Grumpy animals on the way. The last three bits of the seed pick the animal (see BACK in levels.js), the rest its colours and what it wears. RABATZ is the raccoon at the end.
export const RABATZ = 2 ** 30;
const brows = (p, y, c = O) => { for (let k = 0; k < 4; k++) both(p, c, 5 + k, y + (k >> 1), 1, 2); };
const look = (p, y) => { both(p, '#fffaf0', 6, y, 4, 4); both(p, O, 8, y + 1, 2, 3); };
const pout = (p, y) => { p(O, 10, y, 4, 1); p(O, 9, y + 1); p(O, 14, y + 1); };
const BEASTS = [
  (p, c) => { both(p, '#4a4550', 4, 3, 4, 4); oval(p, '#fffaf0', 12, 13, 9, 9); both(p, '#4a4550', 6, 5, 4, 15); both(p, '#4a4550', 5, 8, 6, 8); look(p, 10); brows(p, 7, '#fffaf0'); p(O, 10, 16, 4, 3); pout(p, 20); },   // badger
  (p, c) => { both(p, O, 3, 3, 5, 5); oval(p, '#e8c890', 12, 12, 9.6, 8.8); oval(p, '#4a3a3a', 12, 16, 6.4, 5); both(p, '#c9a468', 9, 4, 2, 2); p('#c9a468', 10, 6, 4, 1); look(p, 8); brows(p, 5); p(O, 10, 12, 4, 2); pout(p, 17); p(c, 6, 21, 12, 2); p('#ffd23f', 11, 21, 2, 2); },   // pug
  (p, c) => { oval(p, '#5fae3c', 6.5, 6, 4.4); oval(p, '#5fae3c', 17.5, 6, 4.4); oval(p, '#5fae3c', 12, 14, 10.5, 7.5); oval(p, '#c5ec9a', 12, 18, 7, 3.6); look(p, 5); brows(p, 2); p(O, 5, 14, 14, 1); p(O, 4, 15); p(O, 19, 15); },   // frog
  (p, c) => { for (const x of [7, 11, 15]) oval(p, '#e8394a', x + 1, 4, 2.4, 3); oval(p, '#fff6ec', 12, 13, 8, 8.6); oval(p, c, 12, 20, 9, 3); look(p, 9); brows(p, 6); p('#ffb200', 9, 14, 6, 3); p('#d9930f', 9, 16, 6, 1); p('#e8394a', 10, 17, 4, 4); },   // rooster
  (p, c) => { oval(p, '#8a5a34', 5, 6, 3); oval(p, '#8a5a34', 19, 6, 3); oval(p, '#a87444', 12, 12.5, 9, 8.5); oval(p, '#d9a878', 12, 16, 6, 3.6); look(p, 8); brows(p, 5); p(O, 10, 13, 4, 2); p('#ffffff', 9, 18, 6, 5); p(O, 12, 18, 1, 4); },   // beaver
  (p, c) => { oval(p, '#7a4a2a', 4.6, 5.4, 3.8); oval(p, '#7a4a2a', 19.4, 5.4, 3.8); oval(p, '#94603a', 12, 13, 10, 9); oval(p, '#e8c49a', 12, 17, 5.6, 4.4); look(p, 9); brows(p, 6); p(O, 9, 14, 6, 3); pout(p, 19); },   // bear
  (p, c) => { oval(p, '#fffaf0', 12, 10, 7, 8.4); p('#fffaf0', 8, 15, 8, 8); p(c, 7, 19, 10, 3); look(p, 7); brows(p, 4); p('#ff8a1f', 7, 12, 10, 4); p('#d9661a', 7, 14, 10, 1); p('#ffb86a', 7, 12, 10, 1); },   // goose
  (p, c) => { ear(p, '#e8702a', 2, 1, 10); ear(p, '#4a3020', 2, 1, 4); oval(p, '#e8702a', 12, 12.5, 9.5, 8); both(p, '#fffaf0', 3, 14, 7, 4); oval(p, '#fffaf0', 12, 18, 5, 4.4); look(p, 9); brows(p, 6); p(O, 10, 18, 4, 3); },   // fox
];
const raccoon = p => {
  oval(p, '#7f8a96', 4.6, 6, 3.4); oval(p, '#7f8a96', 19.4, 6, 3.4); oval(p, '#a9b5c0', 12, 13, 10, 8.6); both(p, '#3f4652', 3, 9, 8, 6); both(p, '#fffaf0', 4, 7, 7, 2); look(p, 10); oval(p, '#fffaf0', 12, 18, 4.6, 3.4); p(O, 10, 15, 4, 2);
};
export function boss(seed) {
  const n = seed >>> 3, last = seed >= RABATZ, c = ['#e0408a', '#2f7fe0', '#f0a000', '#8f6fe0'][n % 4], wear = (n >> 2) % 4;
  return inked(PX, p => {
    if (last) {   // a crown and another face in each part
      raccoon(p); p('#ffd23f', 7, 3, 10, 3); for (const x of [7, 11, 15]) p('#ffd23f', x, 1, 2, 2); p('#e8394a', 11, 4, 2, 1);
      [() => { brows(p, 7); pout(p, 20); }, () => { p('#7fd0f0', 5, 15, 2, 4); pout(p, 20); }, () => { p('#a81f3c', 9, 19, 6, 3); p('#fffaf0', 9, 19, 6, 1); }][Math.min(2, Math.floor((seed - RABATZ) / 104729))]();
      return;
    }
    BEASTS[seed & 7](p, c);
    if (wear === 1) { p(c, 6, 1, 12, 3); p('#fffaf0', 6, 3, 12, 1); p(c, 10, 0, 4, 1); } else if (wear === 2) { p(c, 9, 21, 6, 2); p(c, 6, 20, 4, 3); p(c, 14, 20, 4, 3); } else if (wear === 3) { p('#5fae3c', 15, 1, 1, 4); oval(p, c, 15.5, 2, 2); p('#ffd23f', 15, 1, 1, 1); }
  });
}

// Mascot: the dog. Its face follows the fuss on the board (0-100).
export const machine = heat => sheet(48, (p, g) => {
  g.imageSmoothingEnabled = false;
  g.drawImage(inked(PX, q => { dog(q, heat >= 70 ? 2 : 0); if (heat < 40) { both(q, '#f4a340', 7, 9, 3, 4); both(q, O, 7, 10, 3, 1); both(q, O, 6, 11); both(q, O, 10, 11); q('#fff0d8', 10, 18, 4, 4); q(O, 10, 18); q(O, 13, 18); q(O, 11, 19, 2, 1); } if (heat >= 70) for (const [x, y] of [[4, 3], [20, 2]]) star(q, '#e8394a', x, y); }), 0, 0, 48, 48);
});
// All three friends together. mood: 0 awake, 1 asleep.
export const team = (mood = 0) => mood ? asleep() : fine(66, (p, g) => {
  for (const [id, x, y, s] of [['cat', 0, 4, 25], ['rabbit', 40, 0, 26], ['dog', 20.5, 13, 23]]) drawn(g, id, x, y, s, { whole: true });
}, 36);
const asleep = () => sheet(66, (p, g) => {
  for (const [draw, x, y] of [[cat, 0, 6], [rabbit, 42, 4], [dog, 21, 12]]) g.drawImage(inked(PX, q => draw(q, 1)), x, y);
  for (const [x, y, n] of [[25, 6, 3], [30, 1, 4]]) { p(O, x, y, n, 1); p(O, x, y + n, n, 1); for (let k = 1; k < n; k++) p(O, x + n - k, y + k); }
}, 36);
// Bello: a small white dog with a brown patch and a red scarf, next to the players all the time. Two frames side by side: quiet, and a small hop while talking.
const bello = (p, talk) => {
  oval(p, '#fffaf0', 12, 11, 8, 8.4); oval(p, '#a8582c', 16.6, 8.6, 3.8, 4.4); oval(p, '#fffaf0', 4, 6, 3, 3.6); p('#fffaf0', 2, 1, 3, 5); p('#ffc0c8', 3, 3, 1, 4); oval(p, '#7a3b1a', 20, 8, 2.8, 5);
  eyes(p, 8, 7, 0); oval(p, '#ffffff', 12, 15, 4.6, 3.4); p(O, 10, 12, 4, 2); if (talk) { p('#a81f3c', 10, 15, 4, 4); p('#ff8fa3', 11, 17, 2, 2); } else { p(O, 11, 14, 2, 2); p(O, 9, 16, 2, 1); p(O, 13, 16, 2, 1); }
  p('#e8394a', 5, 19, 14, 3); p('#ff8f8f', 5, 19, 14, 1); p('#c22436', 14, 20, 4, 3);
};
export const atto = (() => {
  const F = 48;
  return sheet(F * 2, (p, g) => { g.imageSmoothingEnabled = false; for (const talk of [0, 1]) g.drawImage(inked(PX, q => bello(q, talk)), talk * F, talk * -2, F, F); }, F);
})();

// Achievement badges: a metal plate (bronze, silver, gold) with one symbol each, drawn inside x and y 4 to 19.
const METAL = [['#7a4218', '#d98a4a', '#ffd2a0'], ['#5a6b7a', '#b9c9d6', '#ffffff'], ['#a86a00', '#ffc928', '#fff2b0']];
const BADGE = {
  spark(p) { p('#ffd23f', 11, 4, 2, 16); p('#ffd23f', 4, 11, 16, 2); for (const k of [7, 8, 9, 14, 15, 16]) { p('#ff9a3c', k, k); p('#ff9a3c', k, 23 - k); } p('#fffaf0', 10, 10, 4, 4); },
  steps(p) { for (let k = 0; k < 4; k++) { p('#5fe0e0', 4 + k * 4, 7 + k * 3, 4, 13 - k * 3); p('#d8ffff', 4 + k * 4, 7 + k * 3, 4, 1); } oval(p, '#ff8f8f', 14, 7, 2.6); },
  breeze(p) { oval(p, '#fffaf0', 9, 13, 5, 3.6); oval(p, '#fffaf0', 14, 11, 5, 4.6); p('#fffaf0', 5, 13, 14, 4); p(O, 9, 13, 2, 1); p(O, 13, 13, 2, 1); },
  stack(p) { for (const [c, l, x, y] of [['#2f7fe0', '#8fc0ff', 4, 15], ['#2fa84a', '#9be8a8', 9, 15], ['#8f6fe0', '#c8b4ff', 14, 15], ['#e8394a', '#ffb3b0', 4, 10], ['#ffc928', '#fff0a3', 9, 10], ['#35c4c8', '#c9f6fb', 4, 5]]) { p(c, x, y, 5, 5); p(l, x, y, 4, 1); p(O, x + 4, y, 1, 5); p(O, x, y + 4, 5, 1); } },
  pair(p) { for (const [c, l, x, y] of [['#ff7ab0', '#ffd0e4', 4, 5], ['#5fb8e8', '#c8ecff', 11, 11]]) { p(c, x, y, 8, 8); p(l, x, y, 8, 1); p(l, x, y, 1, 8); } p('#ffd23f', 14, 5, 5, 2); p('#ffd23f', 17, 5, 2, 4); p('#ffd23f', 5, 16, 5, 2); p('#ffd23f', 5, 14, 2, 4); },
  boss(p) { oval(p, '#ffd23f', 12, 12, 7.4); both(p, O, 8, 9, 2, 3); p(O, 7, 14, 10, 1); p(O, 8, 15, 8, 2); p('#ff8f8f', 10, 16, 4, 1); },
  close(p) { for (const [r, c] of [[7.4, '#ff8f8f'], [5.4, O], [4, '#ffd23f'], [2, O]]) oval(p, c, 12, 12, r); p('#ff8f8f', 17, 5, 2, 3); p('#ffd23f', 5, 17, 2, 2); },
  hands(p) { oval(p, '#ffe0a8', 12, 15.5, 5, 4); for (const [x, y] of [[6, 11], [9.6, 7], [14.4, 7], [18, 11]]) oval(p, '#ffe0a8', x, y, 1.9, 2.4); },
  steady(p) { both(p, '#ff5f7a', 5, 6, 6, 5); p('#ff5f7a', 4, 7, 16, 4); for (let k = 0; k < 8; k++) p('#ff5f7a', 4 + k, 11 + k, 16 - k * 2, 1); p('#ffd0d8', 6, 7, 3, 2); },
  virus(p) { for (const [x, y, r] of [[8, 14, 4], [15, 10, 5], [9, 7, 2.6], [17, 18, 2]]) { oval(p, '#5fb8e8', x, y, r); oval(p, '#d8f4ff', x, y, r - 1); p('#ffffff', x - 1, y - 2 + (r < 3), 1, 1); } },
  sweep(p) { for (let k = 0; k < 8; k++) p('#e0a050', 17 - k, 4 + k, 3, 2); p('#e8394a', 8, 11, 5, 3); for (let k = 0; k < 5; k++) p(k % 2 ? '#d9940f' : '#ffc928', 4 + k * 2, 13 + k % 2, 2, 6); p('#fffaf0', 15, 16, 2, 2); p('#fffaf0', 18, 13, 1, 1); },
  slide(p) { for (let k = 0; k < 14; k += 2) p('#6ec04a', 4, 6 + k, 3 + k, 2); for (const [x, y, r, c] of [[10, 6, 2.4, '#ff8f8f'], [14.5, 10, 2.8, '#ffd23f'], [17.6, 16, 2.2, '#8fc0ff']]) oval(p, c, x, y, r); },
  dizzy(p) { p('#ffd23f', 5, 5, 13, 2); p('#ffd23f', 17, 5, 2, 13); p('#ffd23f', 7, 17, 12, 2); p('#ffd23f', 6, 9, 2, 10); p('#ffd23f', 6, 9, 9, 2); p('#ffd23f', 13, 9, 2, 6); p('#ffd23f', 10, 13, 5, 2); },
  chill(p) { oval(p, '#ffe98a', 11, 12, 7); oval(p, '#1f5a66', 14.5, 10.5, 6); star(p, '#fffaf0', 16, 8); p('#fffaf0', 18, 14); },
  match(p) { p('#2fa84a', 4, 7, 7, 10); p('#9be8a8', 4, 7, 7, 1); p('#8f6fe0', 13, 7, 7, 10); p('#c8b4ff', 13, 7, 7, 1); p(O, 11, 7, 2, 3); p(O, 11, 14, 2, 3); p('#2fa84a', 11, 10, 4, 4); p('#9be8a8', 11, 10, 4, 1); },
  robot(p) { for (const [x, y] of [[6, 8], [6, 14], [18, 8], [18, 14]]) oval(p, '#ffe0a8', x, y + 1, 2.4); p('#ffe0a8', 6, 9, 12, 6); p('#fffaf0', 7, 9, 10, 1); },
  hundred(p) { p('#ffd23f', 5, 7, 2, 10); p('#ffd23f', 4, 8, 1, 1); for (const x of [9, 15]) { p('#ffd23f', x, 7, 5, 10); p('#1f5a66', x + 2, 9, 1, 6); p('#fff2b0', x, 7, 5, 1); } },
};
export const badge = Object.fromEntries(AWARDS.map(({ id, metal }) => [id, sheet(PX, p => {
  const [dark, mid, light] = METAL[metal];
  p(dark, 1, 0, 22, 24); p(dark, 0, 1, 24, 22); p(mid, 1, 1, 22, 22); p(light, 1, 1, 21, 1); p(light, 1, 1, 1, 21);
  p(dark, 3, 3, 18, 18); p('#1f5a66', 4, 4, 16, 16);
  BADGE[id](p);
})]));

// Cards: every card has its own picture, none looks like a tile on the board.
const CARD = {
  sink(p) { p('#e0408a', 2, 5, 20, 16); for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) p(y % 2 ? '#ffd23f' : '#ff9fc8', 2 + x * 4, 5 + y * 4, 4, 4); p('#fffaf0', 2, 5, 20, 1); p('#fffaf0', 13, 16, 9, 5); p('#ffd0e4', 14, 17, 8, 1); },
  fan(p) { oval(p, '#8f6fe0', 12, 16, 10.5, 5.6); oval(p, '#b39cff', 12, 14, 10, 5); p('#e4daff', 6, 11, 9, 1); oval(p, '#35c4c8', 12, 7, 8, 4.4); p('#a8f0ee', 7, 4, 8, 1); },
  akku(p) { p('#5fb8e8', 4, 8, 16, 14); p('#c8ecff', 4, 8, 3, 14); p('#e8394a', 3, 3, 18, 5); p('#ff8f8f', 3, 3, 18, 1); p('#fffaf0', 7, 12, 10, 7); p('#e0a050', 9, 14, 6, 3); p('#e0a050', 8, 13, 2, 5); p('#e0a050', 14, 13, 2, 5); },
  packer(p) { p('#2f8a3c', 12, 13, 1, 9); p('#2f8a3c', 13, 20, 2, 1); for (const [x, y] of [[8, 7], [16, 7], [8, 14], [16, 14]]) { oval(p, '#3fb854', x, y, 4); p('#9be8a8', x - 2, y - 2, 2, 1); } p('#2f8a3c', 11, 10, 2, 2); },
  boot(p) { oval(p, '#e8394a', 12, 13, 8.6); oval(p, '#fffaf0', 12, 13, 6.4); p(O, 11, 8, 2, 6); p(O, 12, 12, 4, 2); both(p, '#ffb200', 3, 2, 5, 4); both(p, '#ffb200', 4, 1, 3, 1); both(p, '#7a1522', 5, 20, 3, 2); },
  cache(p) { oval(p, '#ffb200', 12, 12, 9, 8); p('#ffe08a', 7, 6, 4, 2); p('#ffb200', 1, 14, 22, 4); p('#d9930f', 1, 17, 22, 1); p('#d9930f', 11, 4, 3, 10); },
  sound(p) { p('#b0559c', 3, 10, 18, 12); p('#dc8cc8', 3, 10, 18, 2); p('#ffd23f', 11, 15, 3, 3); p('#a8642e', 21, 13, 2, 5); p('#fffaf0', 8, 2, 7, 2); p('#fffaf0', 8, 2, 1, 6); p('#fffaf0', 14, 2, 1, 5); oval(p, '#fffaf0', 7, 8, 2); oval(p, '#fffaf0', 13, 7, 2); },
  joy(p) { for (let k = 0; k < 13; k++) { const w = Math.max(1, 8 - k * 0.6 | 0); p(k % 4 === 2 ? '#d9661a' : '#ff8a1f', 14 - k, 8 + k, w, 1); } for (const [x, y] of [[15, 2], [18, 4], [19, 8]]) oval(p, '#3fb854', x, y + 1, 2.6, 2.6); },
  tape(p) { p('#c8ecff', 6, 7, 12, 15); p('#ffffff', 7, 10, 10, 11); p('#c8ecff', 8, 3, 8, 4); p('#2f7fe0', 8, 1, 8, 3); p('#8fc0ff', 8, 1, 8, 1); p('#ffb3c4', 9, 13, 6, 4); p(O, 10, 14); p(O, 13, 14); },
  turbo(p) { p('#a8642e', 5, 6, 2, 7); p('#a8642e', 17, 6, 2, 7); p('#a8642e', 5, 5, 14, 2); p('#d9a45c', 2, 11, 20, 11); for (let y = 0; y < 3; y++) for (let x = y % 2 * 3; x < 20; x += 6) p('#a8703a', 2 + x, 13 + y * 3, Math.min(3, 20 - x), 1); p('#e8394a', 2, 11, 20, 2); for (let x = 2; x < 22; x += 4) p('#fffaf0', x, 11, 2, 2); },
  scan(p) { p('#ff7ab0', 2, 4, 20, 6); p('#ffd0e4', 2, 4, 20, 1); for (let x = 3; x < 22; x += 3) p('#e0408a', x, 10, 2, 11); },
  wall(p) { p('#ffc928', 7, 4, 10, 18); p('#ffc928', 3, 7, 18, 6); p('#ffc928', 5, 12, 14, 10); oval(p, '#ffc928', 12, 5, 5, 4); oval(p, '#d9930f', 12, 5.6, 3, 2.6); p('#d9930f', 12, 10, 1, 12); for (const y of [12, 16, 20]) p('#fffaf0', 9, y, 2, 2); },
  box(p) { oval(p, '#a8642e', 12, 15, 10.6, 7); oval(p, '#8fc0ff', 12, 13, 8.6, 4.4); oval(p, '#c8e4ff', 12, 13, 6, 2.6); p('#d08c4c', 3, 17, 18, 1); p('#fffaf0', 10, 18, 4, 2); p('#fffaf0', 9, 17, 2, 4); p('#fffaf0', 13, 17, 2, 4); },
  defrag(p) { for (const [x, y] of [[2, 2], [11, 4]]) { p('#2fa84a', x, y, 7, 15); p('#2fa84a', x, y + 11, 10, 6); p('#9be8a8', x, y, 7, 2); p('#1f7a34', x, y + 16, 10, 2); } },
  psu(p) { oval(p, '#ff9fb6', 11, 13, 9, 7); oval(p, '#ff9fb6', 19, 13, 3, 3); both(p, '#e0708c', 5, 18, 3, 4); p('#ffd0d8', 6, 7, 7, 1); p(O, 9, 6, 5, 1); p('#ffd23f', 9, 1, 5, 4); p(O, 16, 10, 2, 2); p('#e0708c', 19, 12, 1, 2); p('#e0708c', 13, 5, 3, 3); },
  overclock(p) { oval(p, '#e8394a', 12, 13, 8); oval(p, '#ff8f8f', 9.6, 10, 3, 2.6); p('#ffd23f', 2, 2, 3, 3); p('#2f7fe0', 18, 1, 3, 3); p('#3fb854', 20, 18, 2, 3); p('#8f6fe0', 2, 19, 3, 2); },
  gfx(p) { for (const [x, y] of [[2, 3], [11, 1]]) { p('#5fb8e8', x, y, 6, 12); p('#5fb8e8', x, y + 7, 10, 7); p('#c8ecff', x, y, 6, 1); p('#fffaf0', x + 5, y + 6, 3, 1); p('#e8394a', x, y + 14, 10, 1); for (const q of [1, 7]) oval(p, '#ffc928', x + q + 1, y + 17, 2); } },
  board(p) { p('#e8394a', 3, 8, 18, 12); p('#c22436', 3, 18, 18, 3); oval(p, '#fffaf0', 12, 8, 9, 3.4); for (let x = 4; x < 20; x += 4) { p('#ffd23f', x, 12, 1, 3); p('#ffd23f', x + 1, 15, 1, 3); p('#ffd23f', x + 2, 12, 1, 3); } for (let k = 0; k < 7; k++) both(p, '#d08c4c', 3 + k, 1 + k, 2, 1); },
  pad(p) { oval(p, '#2f7fe0', 12, 13, 10.6, 5); oval(p, '#3a3558', 12, 12.6, 8.4, 3.4); for (const x of [4, 11, 18]) p('#8a98a6', x, 16, 2, 6); p('#ffd23f', 11, 1, 2, 7); p('#ffd23f', 9, 3, 6, 2); p('#ffd23f', 8, 4, 2, 2); p('#ffd23f', 14, 4, 2, 2); },
  himem(p) { p('#2f7fe0', 6, 1, 5, 10); p('#e8394a', 13, 1, 5, 10); p('#fffaf0', 11, 1, 2, 9); oval(p, '#ffc928', 12, 15, 7); oval(p, '#fff0a3', 12, 15, 5); p('#d9930f', 9, 12, 6, 1); p('#d9930f', 14, 13, 1, 2); p('#d9930f', 11, 15, 3, 1); p('#d9930f', 9, 16, 2, 2); p('#d9930f', 9, 18, 6, 1); },
  tees(p) { for (const [x, y, c] of [[8, 14, '#e8394a'], [16, 14, '#ffd23f'], [12, 8, '#2f7fe0'], [12, 18, '#3fb854']]) oval(p, c, x, y, 4.4); p('#fffaf0', 11, 1, 2, 4); for (let k = 0; k < 5; k++) { p('#fffaf0', 4 + k * 4, 6 + (k % 2), 1, 15); p('#fffaf0', 3, 6 + k * 4, 18, 1); } },
  ups(p) { p('#a8642e', 2, 3, 2, 19); p('#a8642e', 20, 3, 2, 19); for (let x = 4; x < 20; x++) { const y = 9 + Math.round(6 * Math.sin((x - 4) / 16 * Math.PI)); p(x % 4 < 2 ? '#ff8a1f' : '#fffaf0', x, y, 1, 4); } p('#8f6fe0', 9, 3, 4, 1); p('#8f6fe0', 11, 4); p('#8f6fe0', 10, 5); p('#8f6fe0', 9, 6, 4, 1); },
};
export const cardArt = Object.fromEntries(Object.entries(CARD).map(([id, draw]) => [id, inked(PX, draw)]));

// Buildings of the home for animals. Each has a shape of its own on an empty ground, so none looks like a tile or a card.
const roof = (p, c, l, x, y, n) => { for (let k = 0; k < n; k++) p(k % 3 ? c : l, x - k * 1.4 | 0, y + k, (k * 1.4 | 0) * 2 + 2, 1); };
const both32 = (p, c, x, y, w, h) => { p(c, x, y, w, h); p(c, 32 - x - w, y, w, h); };
const planks = (p, x, y, w, h, c = '#e0a868', d = '#b87a40') => { p(c, x, y, w, h); for (let k = 3; k < h; k += 4) p(d, x, y + k, w, 1); };
const paw = (p, c, x, y) => { oval(p, c, x + 2.5, y + 4, 2.4, 1.8); for (const [a, b] of [[0, 2], [1, 0], [3, 0], [5, 2]]) p(c, x + a, y + b, 1, 2); };
const collie = p => {
  oval(p, '#2f2f42', 5, 6, 3, 4.4); oval(p, '#2f2f42', 19, 6, 3, 4.4); oval(p, '#2f2f42', 12, 11, 8.6, 8.6); p('#fffaf0', 10, 3, 4, 12); oval(p, '#fffaf0', 12, 16, 5.4, 4.4); both(p, '#fffaf0', 5, 8, 5, 5); both(p, '#3f8fe0', 6, 9, 3, 3); both(p, O, 7, 10, 2, 2); p(O, 10, 13, 4, 2); p('#f0566a', 10, 17, 4, 3);
  p('#2fa84a', 5, 20, 14, 2); p('#ffd23f', 11, 20, 3, 3);
};
const STAGE = {
  sand(p) { planks(p, 6, 15, 20, 14); roof(p, '#3fb854', '#9be8a8', 15, 4, 12); p('#5a3018', 13, 20, 6, 9); p('#c8ecff', 21, 18, 3, 4); },   // hut
  silicon(p) { planks(p, 5, 15, 22, 14, '#f4a868', '#c97a3c'); roof(p, '#e8394a', '#ff8f8f', 15, 3, 13); oval(p, '#5a3018', 16, 23, 5, 6); p('#5a3018', 11, 23, 10, 6); paw(p, '#fffaf0', 13, 10); },   // kennel
  chip(p) { planks(p, 3, 9, 26, 19); p('#ffe98a', 6, 12, 9, 7); p('#a8642e', 10, 12, 1, 7); p('#ff7ab0', 5, 19, 11, 2); p('#2f7fe0', 2, 6, 28, 4); p('#8fc0ff', 2, 6, 28, 1); p('#5a3018', 19, 14, 7, 14); p('#fff6ec', 20, 17, 2, 5); p('#fff6ec', 23, 17, 2, 5); oval(p, '#fff6ec', 22.5, 24, 3.4); p(O, 21, 23); p(O, 24, 23); p('#a8642e', 4, 28, 3, 3); p('#a8642e', 25, 28, 3, 3); },   // house of the rabbits, with a window and an open door
  board(p) { for (const x of [4, 24]) p('#a8642e', x, 17, 3, 13); p('#2f7fe0', 9, 13, 14, 3); p('#8fc0ff', 9, 13, 14, 1); for (let k = 0; k < 7; k++) { both32(p, k % 3 ? '#e8394a' : '#fffaf0', 8 - k, 14 + k * 2, 3, 2); } for (let x = 7; x < 25; x++) { const y = 25 - Math.round(5 * Math.sin((x - 7) / 18 * Math.PI)); p(x % 4 < 2 ? '#ffd23f' : '#ff8a1f', x, y, 1, 3); } oval(p, '#f4a340', 15, 9, 6, 3.4); oval(p, '#f4a340', 22, 6, 3.6); oval(p, '#8a4a22', 20, 7, 1.6, 3); p(O, 23, 5, 1, 2); p('#f4a340', 7, 4, 2, 5); p('#f4a340', 10, 11, 2, 3); p('#f4a340', 19, 11, 2, 3); },   // dog course
  pocket(p) { p('#a8642e', 14, 18, 5, 12); oval(p, '#3fb854', 7, 20, 6, 5); oval(p, '#3fb854', 25, 20, 5.6, 5); oval(p, '#5fd074', 6, 18, 3, 2); planks(p, 8, 10, 17, 11); roof(p, '#8f6fe0', '#c8b4ff', 15, 1, 9); p('#5a3018', 11, 13, 5, 8); p('#ffe98a', 19, 13, 4, 4); },   // small tree house
  pc(p) { planks(p, 2, 13, 28, 16, '#e8604a', '#c03a2a'); roof(p, '#8a5a34', '#c98f5e', 15, 2, 11); p('#fffaf0', 10, 17, 12, 12); p('#c03a2a', 11, 18, 10, 11); for (let k = 0; k < 10; k++) { p('#fffaf0', 11 + k, 18 + k, 1, 2); p('#fffaf0', 20 - k, 18 + k, 1, 2); } p('#ffe98a', 14, 9, 4, 3); for (const x of [4, 24]) p('#ffe98a', x, 17, 4, 4); },   // barn
  ai(p) { planks(p, 1, 23, 30, 7); p('#7a4a2a', 1, 22, 30, 1); oval(p, '#c98443', 16, 13, 9, 9.6); oval(p, '#7a3b1a', 6.4, 15, 3.4, 9); oval(p, '#7a3b1a', 25.6, 15, 3.4, 9); oval(p, '#f0d0a0', 16, 19, 6, 5); for (const x of [11, 18]) { p(O, x, 10, 3, 4); p('#fffaf0', x, 10, 1, 2); } oval(p, O, 16, 16, 3, 2.2); p('#fffaf0', 14, 15, 2, 1); p(O, 15, 20, 2, 1); for (const [x, y] of [[4, 4], [27, 5], [22, 1]]) star(p, '#5fd0e8', x, y); },   // sniffer dog
  mind(p) { for (const x of [3, 27]) p('#a8642e', x, 5, 2, 25); for (let x = 5; x < 27; x += 4) { const y = 5 + Math.round(4 * Math.sin((x - 5) / 22 * Math.PI)); p(['#e8394a', '#ffd23f', '#2f7fe0'][x % 3], x, y, 3, 4); } p('#fffaf0', 6, 20, 20, 2); p('#ffc0d8', 6, 22, 20, 5); p('#8a5a34', 8, 27, 2, 3); p('#8a5a34', 22, 27, 2, 3); p('#ff7ab0', 12, 14, 8, 6); p('#fff0d8', 12, 14, 8, 2); p('#ffd23f', 15, 11, 2, 3); },   // party table with a cake
  robot: collie,
};
export const stages = Object.fromEntries(Object.entries(STAGE).map(([id, draw]) => [id, inked(id === 'robot' ? PX : 32, draw)]));
tools.robot = stages.robot; tools.mind = stages.mind;

// Pictures of the pranks, and a pink outline with a white edge for the favourite of a grumpy animal.
const ants = p => { for (const [x, y] of [[2, 6], [11, 12], [3, 18]]) { p('#5a2414', x, y - 1, 3, 3); p('#5a2414', x + 4, y - 1, 2, 2); p('#5a2414', x + 7, y - 2, 3, 3); p('#8a3a20', x, y - 1, 2, 1); for (const k of [2, 4, 6]) p('#5a2414', x + k, y + 1, 1, 2); p('#5a2414', x + 3, y, 5, 1); p('#fffaf0', x + 8, y - 1); } };
export const attackArt = {
  virus: tiles[VIRUS], mail: tiles[MAIL], popup,
  heat: inked(PX, p => { p('#ffc928', 2, 9, 5, 7); for (let k = 0; k < 8; k++) p('#ffc928', 7 + k, 9 - k * 0.7 | 0, 1, 7 + (k * 1.4 | 0)); p('#fff0a3', 2, 9, 5, 1); for (const [x, y, h] of [[17, 9, 6], [20, 6, 12]]) p('#e8394a', x, y, 2, h); }),
  drain: inked(PX, (p, g) => { g.drawImage(sheet(PX, ART[BAT]), 1, 0, 24, 24, 1, 1, 17, 17); p('#6b7480', 12, 14, 11, 8); for (const x of [10, 14, 18]) p('#6b7480', x, 11, 3, 5); p('#a9b5c0', 13, 15, 8, 1); }),
  lock: inked(PX, p => { p('#d9a45c', 2, 9, 20, 13); for (let y = 0; y < 4; y++) for (let x = y % 2 * 3; x < 20; x += 6) p('#a8703a', 2 + x, 11 + y * 3, Math.min(3, 20 - x), 1); p('#a8703a', 7, 3, 10, 2); both(p, '#a8703a', 6, 4, 2, 6); bow(p, 8); }),
  turn: inked(PX, p => { p('#5fb8e8', 4, 4, 14, 3); p('#5fb8e8', 17, 4, 3, 12); p('#5fb8e8', 13, 13, 10, 2); p('#5fb8e8', 15, 15, 6, 2); p('#5fb8e8', 17, 17, 2, 3); p('#5fb8e8', 4, 4, 3, 12); p('#c8ecff', 4, 4, 14, 1); }),
  fire: inked(PX, ants),
};
const grown = (img, c, r) => like(img, PX + 8, (p, g) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) < r * 1.7) put(g, img, 4 + x, 4 + y); g.globalCompositeOperation = 'source-in'; p(c, 0, 0, PX + 8, PX + 8); });
export const outline = Object.fromEntries([DISK, CHIP, JOY, TAPE, FAN, BAT, ...Object.values(NEW)].map(t => [t, [2, 3].map(r => like(tiles[t], PX + 8, (p, g) => { put(g, grown(tiles[t], '#ffffff', r + 1), 0, 0, PX + 8); put(g, grown(tiles[t], '#e0005a', r), 0, 0, PX + 8); }))]));

// Closing scene: night on the hill after the fair, everybody sleeps, Rabatz in the middle of them.
export const closing = () => sheet(144, (p, g) => {
  p('#27306b', 0, 0, 144, 78); p('#36418a', 0, 28, 144, 30); oval(p, '#ffe98a', 118, 15, 9); oval(p, '#27306b', 122, 12, 8); for (let k = 0; k < 16; k++) p('#fffaf0', k * 37 % 140 + 2, k * 13 % 26 + 2);
  oval(p, '#2f7a48', 72, 92, 96, 44); oval(p, '#3a9458', 72, 96, 90, 42);
  for (let x = 0; x < 144; x += 9) { const y = 12 + Math.round(6 * Math.sin(x / 144 * Math.PI)); p('#c8b4ff', x, y, 9, 1); p(['#e8394a', '#ffd23f', '#5fb8e8', '#ff7ab0'][x / 9 % 4], x + 2, y + 1, 5, 5); }
  g.drawImage(stages.mind, 6, 26); g.drawImage(stages.pc, 106, 26);
  [[cat, 26, 50], [dog, 45, 46], [rabbit, 80, 46], [cat, 101, 51, ['#4a4263', '#6d6390', '#332c49']]].forEach(([draw, x, y, col]) => g.drawImage(inked(PX, q => draw(q, 1, col)), x, y));
  g.drawImage(inked(PX, q => { raccoon(q); both(q, '#3f4652', 6, 10, 4, 4); both(q, '#fffaf0', 6, 12, 4, 1); q(O, 10, 20, 4, 1); q(O, 9, 19); q(O, 14, 19); }), 62, 51);
  g.drawImage(atto, 0, 0, 48, 48, 122, 54, 20, 20);
  p('#fffaf0', 90, 38, 5, 1); p('#fffaf0', 93, 39); p('#fffaf0', 92, 40); p('#fffaf0', 90, 41, 5, 1); p('#fffaf0', 98, 30, 6, 1); p('#fffaf0', 102, 31); p('#fffaf0', 101, 32); p('#fffaf0', 100, 33); p('#fffaf0', 98, 34, 6, 1);
}, 78);
const urls = new WeakMap();
export function url(c) { if (!urls.has(c)) urls.set(c, c.toDataURL() + (isFine(c) ? '#fine' : '')); return urls.get(c); }

// Pictures of the map: nodes, the token of the player, the ten places in the order of the worlds, and the ground that nodes sit on.
import { sheet, fine, put, inked, oval, tiles, O } from './sprites.js';

const plate = (p, col, lit, dark) => { p(O, 1, 0, 18, 20); p(O, 0, 1, 20, 18); p(col, 1, 1, 18, 18); p(lit, 1, 1, 18, 1); p(lit, 1, 1, 1, 18); p(dark, 1, 18, 18, 1); p(dark, 18, 1, 1, 18); };
const paw = (p, c, x, y) => { oval(p, c, x + 5, y + 8, 4, 3); for (const [a, b] of [[0, 4], [3, 0], [7, 0], [10, 4]]) oval(p, c, x + a, y + b + 1, 1.5, 2); };
const NODE = {
  normal(p) { oval(p, O, 10, 10, 9.4); oval(p, '#fff0d0', 10, 10, 8.4); paw(p, '#a8642e', 5, 5); },
  hot(p) { plate(p, '#e8604a', '#ffb0a0', '#a83420'); for (let k = 0; k < 6; k++) p('#ffffff', 4 + k, 14 - k * 2, 12 - k * 2, 2); p('#a83420', 9, 8, 2, 7); },   // steep hill
  cool(p) { plate(p, '#2f8a5a', '#8be0b0', '#14583a'); oval(p, '#d8ffd0', 10, 8, 6, 4.6); p('#f2c078', 9, 11, 2, 5); },   // shady tree
  repair(p) { plate(p, '#ffb0c4', '#ffe0e8', '#d9708c'); for (const x of [4, 10]) p('#d9223f', x, 5, 6, 5); p('#d9223f', 3, 6, 14, 3); for (let k = 0; k < 7; k++) p('#d9223f', 3 + k, 9 + k, 14 - k * 2, 1); },
  trader(p) { plate(p, '#8f6fe0', '#cdb8ff', '#5a3fa8'); for (const x of [6, 14]) { oval(p, '#d9d3e8', x, 6, 3); oval(p, '#ffb3c4', x, 6, 1.6); } oval(p, '#d9d3e8', 10, 11, 5.4, 5); p(O, 7, 10, 2, 2); p(O, 11, 10, 2, 2); p('#f0566a', 9, 14, 2, 1); },   // mouse
  mystery(p) { plate(p, '#ffc928', '#fff0a3', '#b87f00'); p('#e8394a', 3, 8, 14, 9); p('#c22436', 3, 15, 14, 2); p('#ff8f8f', 3, 7, 14, 2); p('#ffffff', 9, 7, 2, 10); p('#ffffff', 5, 4, 4, 3); p('#ffffff', 11, 4, 4, 3); },   // present
  bonus(p) { plate(p, '#2f7fe0', '#a8d0ff', '#1a4f98'); oval(p, '#ffffff', 10, 10, 6.6); oval(p, '#e8394a', 7, 8, 3, 3); oval(p, '#ffd23f', 13, 9, 2.6, 3); oval(p, '#3fb854', 9, 14, 3, 2); },   // ball
  new(p) { plate(p, '#fff6df', '#ffffff', '#d9b98a'); p('#d9223f', 8, 4, 4, 8); p('#d9223f', 8, 14, 4, 3); },
};
export const nodes = Object.fromEntries(Object.entries(NODE).map(([k, draw]) => [k, sheet(20, draw)]));
// The player: a small dog that walks along the way.
export const token = inked(16, p => {
  oval(p, '#f4a340', 7, 9, 5, 3); p('#f4a340', 1, 4, 2, 5); for (const x of [3, 5, 8, 10]) p('#d9822a', x, 11, 2, 4); oval(p, '#f4a340', 11.5, 5.5, 3.4); p('#fff0d8', 13, 6, 2, 2); p(O, 14, 6); p(O, 12, 4, 1, 2); p('#8a4a22', 8, 3, 2, 5); p('#e8394a', 9, 8, 4, 1);
});
export const tick = sheet(10, p => { for (const [c, d] of [[O, 1], ['#ffffff', 0]]) for (const [x, y] of [[1, 4], [2, 5], [3, 6], [4, 5], [5, 4], [6, 3], [7, 2]]) p(c, x - d, y - d, 1 + d * 2, 2 + d * 2); });   // a clean win
export const layers = fine(24, (p, g) => { g.globalAlpha = 0.5; put(g, tiles[3], 8, 0, 16); g.globalAlpha = 1; put(g, tiles[0], 0, 6, 18); });   // one animal behind another

const grass = p => { oval(p, '#6ec04a', 22, 27, 21, 5); p('#6ec04a', 4, 25, 36, 2); };
export const PLACE_W = 44, PLACE_H = 28;
export const places = [
  p => { grass(p); for (const x of [6, 34]) p('#a8642e', x, 6, 4, 20); for (const x of [11, 16, 21, 26]) { p('#ffffff', x, 9, 4, 16); p('#e2d3bd', x + 3, 9, 1, 16); } p('#e0a868', 10, 12, 24, 2); p('#e0a868', 10, 20, 24, 2); p('#3fa04a', 4, 2, 36, 5); for (const x of [6, 14, 22, 30, 37]) p(x % 4 ? '#ff7ab0' : '#ffd23f', x, 3, 3, 3); },   // garden gate
  p => { grass(p); for (const [x, y, c] of [[9, 9, '#ff7ab0'], [22, 6, '#ffd23f'], [35, 10, '#8f6fe0']]) { p('#3fa04a', x - 1, y + 4, 2, 17 - y + 4); for (const [a, b] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) oval(p, c, x + a, y + b, 3); oval(p, '#fffaf0', x, y, 2.4); } },   // flowers
  p => { grass(p); for (const y of [15, 21]) { p('#9a6238', 3, y + 2, 38, 4); p('#b87a48', 3, y + 2, 38, 1); for (let x = 5; x < 39; x += 7) { p('#3fa04a', x, y - 3, 4, 3); p('#6ec04a', x + 1, y - 5, 2, 4); p('#ff8a2a', x, y, 4, 3); } } p('#7fa8e8', 28, 4, 9, 7); p('#5f86c8', 28, 9, 9, 2); p('#7fa8e8', 25, 4, 4, 2); p('#7fa8e8', 37, 5, 3, 1); p('#7fa8e8', 39, 5, 1, 4); p('#c5f1ff', 23, 6, 1, 2); p('#c5f1ff', 21, 8, 1, 2); oval(p, '#fff6ec', 10, 8, 5, 4); p('#fff6ec', 7, 1, 2, 6); p('#fff6ec', 11, 1, 2, 6); p(O, 8, 7, 1, 2); p(O, 12, 7, 1, 2); },   // vegetable garden with a rabbit and a watering can
  p => { grass(p); p('#c9563c', 8, 12, 28, 13); for (let k = 0; k < 9; k++) p(k % 3 ? '#8a5a34' : '#a87444', 19 - k * 1.8 | 0, 3 + k, 6 + (k * 1.8 | 0) * 2, 1); p('#ffe08a', 15, 13, 14, 12); p('#e0b040', 15, 17, 14, 1); p('#e0b040', 15, 21, 14, 1); p('#fff0a3', 18, 7, 8, 4); },   // hay loft
  p => { grass(p); oval(p, '#e8394a', 33, 19, 6); oval(p, '#ff9f9f', 31, 17, 2); oval(p, '#f4a340', 15, 17, 8, 4.6); for (const x of [8, 12, 17, 21]) p('#d9822a', x, 20, 3, 6); oval(p, '#f4a340', 23, 11, 5); p('#8a4a22', 18, 8, 3, 7); p(O, 27, 11, 2, 2); p(O, 24, 9, 1, 2); p('#f4a340', 5, 8, 3, 8); },   // dog with its ball
  p => { for (const [x, w, y] of [[2, 18, 12], [20, 22, 8]]) { p('#ffe0b8', x + 1, y + 6, w - 2, 20 - y); for (let k = 0; k < 7; k++) p(k % 2 ? '#c9563c' : '#e8795c', x + 7 - k, y + k, w - 14 + k * 2, 1); } p('#5fb8e8', 6, 21, 4, 4); p('#5fb8e8', 25, 18, 4, 5); p('#5fb8e8', 33, 18, 4, 5); oval(p, '#4a4263', 31, 5, 4, 3); p('#4a4263', 27, 1, 2, 3); p('#4a4263', 31, 1, 2, 3); oval(p, '#4a4263', 29.5, 4, 2.6); oval(p, '#fff0a3', 8, 5, 4); },   // roofs with a cat
  p => { grass(p); p('#d9a45c', 6, 13, 18, 12); for (let k = 0; k < 7; k++) p('#e8394a', 14 - k * 1.6 | 0, 6 + k, 2 + (k * 1.6 | 0) * 2, 1); p('#5a3018', 11, 17, 7, 8); for (const [x, y] of [[29, 20], [37, 22]]) { oval(p, '#ffe04a', x, y, 4, 4); p(O, x + 1, y - 2, 1, 2); p('#f08020', x + 3, y, 2, 2); } },   // hen house
  p => { grass(p); for (let k = 0; k < 18; k++) p(k % 6 ? '#fff0d8' : '#e2d3bd', 18 - (k >> 2), 8 + k, 8 + (k >> 2) * 2, 1); p('#e8394a', 17, 5, 10, 4); p('#7a3b1a', 20, 19, 4, 7); for (let k = 2; k < 13; k++) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) p('#a8642e', 21 + a * k, 9 + b * k * 0.6 | 0, 3, 2); oval(p, '#ffd23f', 22, 9, 2); },   // windmill
  p => { grass(p); for (let k = 0; k < 6; k++) p('#e8394a', 13 - k, 14 + k * 2, 2 + k * 2, 2); for (let k = 0; k < 24; k++) p('#2f7fe0', 2 + k, 17 - (k >> 2), 2, 3); p('#a8642e', 28, 3, 2, 23); p('#a8642e', 40, 3, 2, 23); p('#a8642e', 27, 2, 16, 3); p('#8a98a6', 32, 5, 1, 13); p('#8a98a6', 37, 5, 1, 13); p('#ffb200', 31, 18, 8, 2); },   // seesaw and swing
  p => { oval(p, '#6ec04a', 22, 26, 21, 12); p('#a8642e', 5, 4, 2, 20); p('#a8642e', 37, 4, 2, 20); for (let x = 7; x < 37; x += 5) { const y = 4 + Math.round(4 * Math.sin((x - 7) / 30 * Math.PI)); p(['#e8394a', '#ffd23f', '#2f7fe0'][x % 3], x, y, 4, 4); } p('#fffaf0', 10, 16, 24, 3); p('#ffc0d8', 10, 18, 24, 5); p('#ff7ab0', 19, 10, 7, 6); p('#fff0d8', 19, 10, 7, 2); p('#e8394a', 22, 8, 2, 2); p('#8a5a34', 12, 23, 2, 4); p('#8a5a34', 30, 23, 2, 4); oval(p, '#f4a340', 14, 14, 2.4, 2); oval(p, '#5fd074', 30, 14, 2.4, 2); },   // party table under a garland
].map(draw => inked(PLACE_W, draw, PLACE_H));

// Wishing stones: the stone, also the mark of a level that was won with one, the hollow tree on the map, and the inside of it.
const stone = (p, x, y) => { oval(p, '#b04ac4', x + 8, y + 9, 6, 5); oval(p, '#e79bf2', x + 6, y + 7, 3, 2); p('#ffffff', x + 5, y + 6, 2, 1); p('#ffd23f', x + 9, y + 9, 1, 3); p('#ffd23f', x + 8, y + 10, 3, 1); };
export const cartridge = inked(16, p => stone(p, 0, 0));
export const hatch = lit => inked(30, p => { p('#a8642e', 9, 1, 12, 15); p('#d08c4c', 9, 1, 3, 15); oval(p, '#3a2418', 15, 9, 4, 5); oval(p, '#3fa04a', 5, 4, 5, 4); oval(p, '#3fa04a', 25, 4, 5, 4); if (lit) { oval(p, '#e79bf2', 15, 11, 2.4, 2); p('#ffffff', 14, 6, 1, 1); } }, 16);
export const attic = full => sheet(96, p => {
  p('#8a5a34', 0, 0, 96, 64); for (let x = 0; x < 96; x += 9) p('#7a4a28', x, 0, 2, 64); oval(p, '#5a3820', 48, 36, 40, 27); oval(p, '#6e4628', 48, 38, 36, 24);
  oval(p, '#7fc05a', 48, 60, 40, 11); oval(p, '#9bdc70', 48, 62, 34, 9); for (const [x, y] of [[20, 52], [74, 53], [66, 56]]) { p('#fff0d8', x, y, 3, 5); oval(p, '#e8394a', x + 1.5, y, 4, 2.6); p('#ffffff', x, y - 1); }
  for (const [x, y] of [[30, 22], [60, 18], [70, 32], [24, 36]]) p('#ffe98a', x, y, 2, 2);   // fireflies
  if (full) { stone(p, 40, 42); for (const [x, y] of [[37, 42], [58, 46], [48, 38]]) p('#ffffff', x, y, 2, 2); }
}, 64);

// What nodes sit on: something that belongs to the place, a bit wider than the node. Quiet colours, the node is what counts.
export const SOCKET_W = 34, SOCKET_H = 20;
const flat = (c, l, more) => p => { oval(p, O, 17, 10, 16.8, 9.8); oval(p, c, 17, 10, 15.8, 8.8); oval(p, l, 17, 9, 14, 7); more?.(p); };
const dots = (c, w = 2) => p => { for (const x of [3, 31 - w]) for (const y of [7, 11]) p(c, x, y, w, 2); };
export const sockets = [
  flat('#c98f5e', '#e8c08a'), flat('#6fb84c', '#9be070', dots('#ff7ab0')), flat('#9a6238', '#d9a878', dots('#ff8a2a')), flat('#cfa030', '#f0cc60', dots('#a87a1c', 3)), flat('#4fa85a', '#7fd088', dots('#ffffff')),
  flat('#a8452e', '#d9775c', dots('#ffb89c', 3)), flat('#c9983c', '#f0cc7a', dots('#fffaf0')), flat('#4a9fc4', '#9bd8f0', dots('#ffffff')), flat('#d9a84a', '#f5d58a', dots('#2f7fe0')), flat('#6a4fb8', '#a88ae8', dots('#ffd23f')),
].map(draw => sheet(SOCKET_W, draw, SOCKET_H));

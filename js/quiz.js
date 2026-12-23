// More small tasks for learn.js. Each one is a question with answers to tap (html, list, right, help) or things to tap one after another (html, line, help).
import { DISK, CHIP, JOY, TAPE, FAN } from './engine.js';
import { tiles, url } from './sprites.js';

export const any = n => Math.floor(Math.random() * n), shuffled = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const img = (art, more = '') => `<img src="${url(art)}" alt="" ${more}>`;
const MANY = [[DISK, 'Hunde'], [TAPE, 'Katzen'], [JOY, 'Kaninchen']];
const near = (right, low, max) => shuffled([right, ...shuffled([1, -1, 2, -2, 3].map(d => right + d).filter(v => v >= low && v <= max)).slice(0, 3)]);

export function count() {
  const [[t, name], [other]] = shuffled(MANY), right = 3 + any(7), all = shuffled([...Array(right).fill(t), ...Array(4 + any(5)).fill(other)]);
  return { html: `<h2>Wie viele ${name} siehst du?</h2><span class="herd wide">${all.map(k => img(tiles[k])).join('')}</span>`, list: near(right, 1, 12).map(v => [v, v]), right, help: 'Tippe beim Zählen auf jedes Tier.' };
}
const PATTERNS = ['ab', 'aab', 'abb', 'abc'];
export function series() {
  const kinds = shuffled([DISK, CHIP, JOY, TAPE, FAN]).slice(0, 3), p = PATTERNS[any(PATTERNS.length)], len = p.length * 2 + any(p.length), at = k => kinds['abc'.indexOf(p[k % p.length])];
  return { html: `<h2>Wer kommt als Nächstes?</h2><span class="series">${Array.from({ length: len }, (_, k) => img(tiles[at(k)])).join('')}<b>?</b></span>`, list: shuffled(kinds).map(k => [k, img(tiles[k])]), right: at(len), help: 'Sag die Reihe laut von vorn auf.' };
}
const time = (h, half) => half ? `halb ${h % 12 + 1}` : `${h} Uhr`;
export function clock(max) {   // half hours only for those who count further than ten
  const h = 1 + any(12), half = max > 10 && any(2), right = time(h, half), turn = (deg, len, wide, colour) => `<line stroke="${colour}" x1="50" y1="50" x2="50" y2="${50 - len}" stroke-width="${wide}" transform="rotate(${deg} 50 50)"/>`;
  const wrong = shuffled([time(h % 12 + 1, half), time((h + 5) % 12 + 1, half), max > 10 ? time(h, !half) : time((h + 2) % 12 + 1, half)]);
  const numbers = Array.from({ length: 12 }, (_, k) => { const a = (k + 1) * Math.PI / 6; return `<text x="${50 + 37 * Math.sin(a)}" y="${54 - 37 * Math.cos(a)}">${k + 1}</text>`; }).join('');
  return { html: `<h2>Wie spät ist es?</h2><svg class="clock" viewBox="0 0 100 100" role="img" aria-label="Eine Uhr"><circle cx="50" cy="50" r="47"/>${numbers}${turn((h + (half ? 0.5 : 0)) * 30, 19, 4.5, '#c8263c')}${turn(half ? 180 : 0, 29, 2.5, '#2f6fc0')}</svg>`,
    list: shuffled([right, ...wrong]).map(v => [v, v]), right, help: half ? 'Der lange blaue Zeiger steht unten. Dann ist es halb.' : 'Der lange blaue Zeiger steht oben. Schau auf den kurzen roten!' };
}
export function initial(words) {
  const [word, art] = words[any(words.length)], letters = [...new Set(words.map(([w]) => w[0]))].filter(c => c !== word[0]);
  return { html: `<h2>Womit fängt es an?</h2>${img(art(), 'class="prize"')}`, list: shuffled([word[0], ...shuffled(letters).slice(0, 3)]).map(c => [c, c]), right: word[0], help: `Sag es laut: ${word}.` };
}
export function build(words) {
  const [word, art] = words[any(words.length)];
  return { html: `<h2>Baue das Wort!</h2>${img(art(), 'class="prize"')}`, line: [...word], help: `Sag es laut: ${word}.` };
}
export function order(max) {
  const line = shuffled(Array.from({ length: max }, (_, k) => k + 1)).slice(0, 5).sort((a, b) => a - b);
  return { html: '<h2>Tippe die Zahlen der Reihe nach an!</h2><p>Fang mit der kleinsten an.</p>', line, help: 'Welche Zahl ist jetzt die kleinste?' };
}

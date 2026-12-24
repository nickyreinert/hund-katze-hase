// Makes test sounds for every effect in js/sounds.js that has no file in audio/ yet. Existing files, above all the real recordings, are never touched.
// Everything is calculated here, nothing is sampled. Needs ffmpeg. Usage: node tools/klang.js && node test/audio.js liste
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { SOUNDS } from '../js/sounds.js';

const RATE = 44100, TAU = Math.PI * 2;
let seed = 1;
const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, noise = () => rnd() * 2 - 1;
const note = n => 440 * 2 ** ((n - 69) / 12);   // MIDI number to Hz, 60 is middle C
// A curve through points: line([0, 300], [0.5, 800]) is a function of time from 0 to 1.
const line = (...p) => x => { const k = p.findIndex(q => q[0] >= x); if (k < 1) return p[k < 0 ? p.length - 1 : 0][1]; const [a, b] = [p[k - 1], p[k]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
const at = v => typeof v === 'function' ? v : () => v;

// ---------- Building blocks: each gives a list of samples ----------
const make = (len, f) => { const out = new Float32Array(Math.ceil(len * RATE)); for (let i = 0; i < out.length; i++) out[i] = f(i / RATE, i / out.length); return out; };
const fade = (t, x, attack = 0.004) => Math.min(1, t / attack) * Math.min(1, (1 - x) * 12);
// Resonant filter whose frequency may move. mode: low, band or high.
function filter(input, freq, q = 1, mode = 'band') {
  let a = 0, b = 0; freq = at(freq);
  return input.map((v, i) => {
    const g = Math.tan(Math.PI * Math.min(0.45, freq(i / input.length) / RATE)), k = 1 / q, h = 1 / (1 + g * (g + k)), v3 = v - b, v1 = h * a + g * h * v3, v2 = b + g * h * a + g * g * h * v3;
    a = 2 * v1 - a; b = 2 * v2 - b;
    return mode === 'low' ? v2 : mode === 'band' ? k * v1 : v - k * v1 - v2;
  });
}
// A struck bar: partials [ratio, loudness, decay in seconds].
const strike = (f, len, partials, click = 0) => make(len, (t, x) => fade(t, x, 0.0015) * (partials.reduce((s, [r, v, d]) => s + (f * r < 16000 ? v * Math.sin(TAU * f * r * t) * Math.exp(-t / d) : 0), 0) + click * noise() * Math.exp(-t / 0.004)));
const marimba = (n, len = 0.5) => strike(note(n), len, [[1, 1, 0.16], [3.93, 0.28, 0.05], [9.3, 0.08, 0.02]], 0.12);
const glocke = (n, len = 1) => strike(note(n), len, [[1, 1, 0.4], [2.76, 0.35, 0.18], [5.4, 0.15, 0.07]], 0.04);
const kalimba = (n, len = 0.9) => strike(note(n), len, [[1, 1, 0.35], [2, 0.18, 0.2], [6.27, 0.12, 0.03]], 0.06);
const holz = (f, len = 0.12) => strike(f, len, [[1, 1, 0.03], [2.57, 0.6, 0.018], [4.95, 0.3, 0.01]], 0.4);
// A gliding tone, for example a bubble that pops upwards.
const glide = (len, f, { shape = x => (1 - x) ** 2, attack = 0.004, over = 0 } = {}) => { let p = 0; f = at(f); return make(len, (t, x) => { p += TAU * f(x) / RATE; return fade(t, x, attack) * shape(x) * (Math.sin(p) + over * Math.sin(2 * p)); }); };
const pop = (from, to, len = 0.09) => glide(len, line([0, from], [0.6, to], [1, to]), { over: 0.15 });
const thud = (f, len = 0.14) => glide(len, line([0, f * 1.8], [0.25, f], [1, f * 0.8]), { attack: 0.002 });
const air = (len, freq, q, shape = x => Math.sin(Math.PI * x)) => filter(make(len, noise), freq, q).map((v, i, l) => v * shape(i / l.length));
// A voice: buzzing vocal cords plus breath, shaped by a mouth. f0 is the pitch, mouth holds up to four moving resonances.
function voice(len, f0, mouth, { breath = 0.15, shape = x => Math.sin(Math.PI * Math.sqrt(x)), rough = 0, vib = 0, bright = 1 } = {}) {
  let p = 0, wob = 0; f0 = at(f0);
  const cords = make(len, (t, x) => {
    wob += (noise() - wob) * 0.004;
    const f = f0(x) * (1 + wob * rough + vib * Math.sin(TAU * 7 * t)), top = Math.min(24, Math.floor(9000 / f)); p += TAU * f / RATE;
    let s = 0; for (let h = 1; h <= top; h++) s += Math.sin(p * h) / h ** (1.35 / bright);
    return s * (1 + rough * 0.8 * Math.sin(p / 2)) + noise() * breath * 2;
  });
  return mix(...mouth.map(([freq, vol, q = 6]) => [filter(cords, freq, q), 0, vol])).map((v, i, l) => v * shape(i / l.length) * fade(i / RATE, i / l.length, 0.006));
}
// Puts sounds together: mix([samples, start in seconds, loudness], ...).
function mix(...parts) {
  const out = new Float32Array(Math.max(...parts.map(([s, t = 0]) => Math.ceil(t * RATE) + s.length)));
  for (const [s, t = 0, v = 1] of parts) { const o = Math.ceil(t * RATE); for (let i = 0; i < s.length; i++) out[i + o] += s[i] * v; }
  return out;
}
const row = (play, notes, gap, vol = 1, start = 0) => notes.map((n, k) => [play(n), start + k * gap, vol]);
// A little garden around the sound: a few short, dull echoes.
const room = (s, wet = 0.16) => { const soft = filter(s, 2600, 0.6, 'low'); return mix([s], ...[0.019, 0.031, 0.047, 0.071, 0.103].map((t, k) => [soft, t, wet * 0.72 ** k])); };

// ---------- Animals ----------
const bark = (f, size, len = 0.17) => {   // size: length of the head, large is deep
  const s = voice(len, line([0, f * 0.75], [0.18, f * 1.25], [0.5, f], [1, f * 0.55]), [[line([0, 480 / size], [0.3, 1050 / size], [1, 480 / size]), 1.1, 4], [line([0, 1000 / size], [0.3, 1750 / size], [1, 950 / size]), 0.9, 5], [2900 / size, 0.4, 5], [4300 / size, 0.15, 5]],
    { breath: 0.5, rough: 0.5, shape: x => Math.min(1, x * 14) * (1 - x) ** 1.3 });
  return mix([s.map(v => Math.tanh(v * 1.8))], [thud(f * 0.45, 0.09), 0, 0.35]);
};
const mumble = (f, tune) => mix(...tune.map(([up, len, open], k) => [voice(len, line([0, f * up * 0.9], [0.4, f * up * 1.1], [1, f * up * 0.85]), [[line([0, 350], [0.45, open], [1, 350]), 1, 4], [line([0, 900], [0.45, open * 1.8], [1, 900]), 0.6, 5], [2700, 0.2, 5]], { breath: 0.2, rough: 0.25 }), tune.slice(0, k).reduce((s, q) => s + q[1] * 0.92, 0)]));
const miau = (f, len, tilt = 1) => voice(len, line([0, f * 0.8], [0.25, f * 1.25], [0.55, f * 1.15 * tilt], [1, f * 0.72]), [[line([0, 320], [0.2, 420], [0.5, 1050], [1, 420]), 1, 5], [line([0, 2300], [0.2, 2500], [0.5, 1700], [1, 900]), 0.8, 7], [3500, 0.3, 6]],
  { breath: 0.06, rough: 0.06, vib: 0.012, shape: x => Math.min(1, x * 6) * Math.min(1, (1 - x) * 2.2) });
const giggle = (f, times, gap) => mix(...Array.from({ length: times }, (_, k) => [voice(0.095, line([0, f * 1.12], [1, f * 0.88]), [[430, 0.7, 5], [2300, 0.8, 6], [3100, 0.35, 6]], { breath: 0.55, rough: 0.12, shape: x => Math.min(1, x * 7) * (1 - x) }), k * gap, 1 - Math.abs(k - times / 3) * 0.13]));
const cheep = (f, up = 1.35) => glide(0.085, line([0, f], [0.35, f * up], [1, f * 0.82]), { shape: x => Math.sin(Math.PI * x), over: 0.25 });
const paws = (n, gap, f = 190, start = 0) => Array.from({ length: n }, (_, k) => [mix([thud(f * (k % 2 ? 1.18 : 1), 0.06)], [air(0.035, 1500, 1, x => (1 - x) ** 2), 0, 0.35]), start + k * gap, 0.55 + 0.45 * Math.sin(Math.PI * (k + 1) / (n + 1))]);
const whistle = (len, f) => mix([glide(len, f, { shape: x => Math.min(1, x * 9) * Math.min(1, (1 - x) * 6), over: 0.05 })], [air(len, f, 9), 0, 0.5]);
const puff = (f, len = 0.35) => mix([air(len, line([0, f * 1.6], [1, f * 0.5]), 0.8, x => Math.min(1, x * 12) * (1 - x) ** 2.2), 0, 1.2], [thud(110, 0.16), 0, 0.6]);

// ---------- The sounds: one function per variant ----------
const S = {
  bellen: [() => bark(560, 0.85), () => bark(400, 1.05, 0.2), () => mix([bark(850, 0.68, 0.12)], [bark(930, 0.68, 0.11), 0.17, 0.85])],
  treffer: [() => mix([marimba(72)], [marimba(79), 0.035, 0.7], [pop(420, 1050), 0, 0.55]), () => mix([marimba(72)], [marimba(76), 0.035, 0.7], [pop(500, 1250, 0.08), 0, 0.5]), () => mix([marimba(72)], [marimba(84), 0.04, 0.45], [pop(380, 900), 0, 0.6])],
  tausch: [() => mix([air(0.16, line([0, 700], [1, 2200]), 1.2), 0, 0.9], [holz(620, 0.08), 0.1, 0.4]), () => mix([air(0.16, line([0, 2000], [1, 800]), 1.2), 0, 0.9], [holz(700, 0.08), 0.1, 0.4])],
  tippen: [() => mix([pop(620, 940, 0.06)], [holz(1100, 0.05), 0, 0.3])],
  nein: [() => mix([marimba(55, 0.25)], [marimba(51, 0.3), 0.12], [thud(120, 0.1), 0.12, 0.4])],
  richtig: [() => mix(...row(n => marimba(n, 0.38), [55, 60], 0.1))],
  bello: [() => mumble(330, [[1, 0.17, 750], [1.2, 0.2, 950], [0.9, 0.26, 700]]), () => mumble(330, [[1.1, 0.22, 900], [0.95, 0.14, 650], [1.35, 0.27, 980]]), () => mix([bark(400, 0.95, 0.15), 0, 0.5], [mumble(340, [[1.15, 0.18, 800], [1, 0.28, 900]]), 0.22])],
  geschafft: [() => mix(...row(marimba, [72, 76, 79, 84], 0.11), ...[72, 76, 79, 84].map(n => [kalimba(n, 1.6), 0.5, 0.45]), [glocke(96, 1.5), 0.5, 0.3], ...row(glocke, [88, 91, 96, 100], 0.07, 0.18, 0.75), [bark(560, 0.85), 0.62, 0.45], [bark(850, 0.68, 0.12), 0.86, 0.35])],
  pause: [() => mix(...row(kalimba, [79, 76, 72, 67], 0.2, 0.8), [voice(0.9, line([0, 420], [0.3, 520], [1, 240]), [[line([0, 400], [0.4, 900], [1, 400]), 1, 4], [line([0, 1100], [0.4, 1500], [1, 900]), 0.4, 5]], { breath: 0.7, rough: 0.05 }), 0.55, 0.35], [puff(700), 1.35, 0.5])],
  sticker: [() => mix([air(0.18, line([0, 1500], [1, 4200]), 2, x => x ** 1.5), 0, 0.5], [thud(200, 0.08), 0.18, 0.8], [holz(900, 0.06), 0.18, 0.5], ...row(glocke, [79, 84, 91], 0.06, 0.4, 0.2))],
  flitzer: [1, 1.12].map(k => () => mix([air(0.55, line([0, 500 * k], [0.5, 2600 * k], [1, 700 * k]), 1.4), 0, 1.1], ...paws(8, 0.055, 200 * k, 0.03), [glide(0.4, line([0, 380 * k], [1, 980 * k]), { shape: x => Math.sin(Math.PI * x) }), 0.03, 0.22])),
  wirbler: [[60, 64, 67, 72, 76, 79], [62, 65, 69, 74, 77, 81]].map(notes => () => mix([thud(75, 0.32), 0, 1.5], [puff(900, 0.45), 0, 0.9], ...row(marimba, notes, 0.045, 0.55, 0.05), ...row(n => pop(note(n), note(n) * 1.7, 0.07), notes, 0.06, 0.35, 0.09))),
  pfeife: [() => mix([whistle(0.22, line([0, 1500], [0.5, 2100], [1, 2050]))], [whistle(0.36, line([0, 1450], [0.45, 2500], [1, 1850])), 0.28])],
  kissen: [() => mix([puff(800)], [kalimba(67, 0.5), 0.05, 0.4], [kalimba(72, 0.5), 0.12, 0.35]), () => mix([puff(650, 0.4)], [kalimba(64, 0.5), 0.05, 0.4], [kalimba(72, 0.5), 0.12, 0.35])],
  landen: [() => mix([thud(150, 0.1)], [air(0.08, 1300, 0.9, x => (1 - x) ** 2), 0, 0.35]), () => mix([thud(170, 0.09)], [air(0.08, 1600, 0.9, x => (1 - x) ** 2), 0, 0.3], [thud(190, 0.07), 0.05, 0.5])],
  schlaflied: [() => mix(...row(n => glocke(n, 1.1), [79, 76, 81, 79, 76, 72], 0.24, 0.6), ...row(n => kalimba(n, 1), [60, 65, 60], 0.48, 0.45))],
  frechdachs: [() => mix(...[[48, 0], [51, 0.16], [50, 0.32], [54, 0.48]].map(([n, t]) => [voice(0.13, note(n) * 1.5, [[500, 1, 4], [1300, 0.5, 5]], { breath: 0.1, shape: x => 1 - x }), t, 0.9]), [giggle(420, 4, 0.085), 0.6, 0.9]), () => mix([glide(0.4, line([0, 240], [0.7, 620], [1, 560]), { over: 0.4, shape: x => Math.sin(Math.PI * x) }), 0, 0.6], [giggle(380, 5, 0.09), 0.42, 1])],
  lachen: [() => giggle(620, 6, 0.105), () => giggle(520, 5, 0.12), () => mix([giggle(700, 4, 0.09)], [giggle(780, 4, 0.085), 0.42, 0.8])],
  bauen: [() => mix(...[0, 0.17, 0.34].flatMap((t, k) => [[holz(420 + k * 60, 0.12), t], [thud(130, 0.09), t, 0.6]]), [air(0.22, 1900, 2.5, x => Math.sin(Math.PI * x) * (Math.sin(x * 60) > 0 ? 1 : 0.4)), 0.52, 0.5], ...row(marimba, [67, 72, 76, 79], 0.09, 0.8, 0.8), ...[72, 76, 84].map(n => [kalimba(n, 1), 1.18, 0.45]), [bark(560, 0.85), 1.25, 0.4])],
  abzeichen: [() => mix(...row(glocke, [79, 84, 83, 88], 0.11, 0.6), ...[72, 79, 84].map(n => [kalimba(n, 1), 0.44, 0.45]), ...row(glocke, [91, 96, 100, 103], 0.05, 0.15, 0.55))],
  huepfer: [1, 1.15].map(k => () => mix([glide(0.2, line([0, 230 * k], [0.5, 560 * k], [1, 720 * k]), { over: 0.3, shape: x => 1 - x * 0.7 })], [thud(170, 0.08), 0.22, 0.6], [pop(500 * k, 900 * k, 0.07), 0.22, 0.4])),
  miau: [() => miau(560, 0.6), () => miau(680, 0.45, 1.15), () => mix([miau(500, 0.68, 0.95)])],
  aufwachen: [() => mix([voice(0.55, line([0, 200], [0.5, 480], [1, 330]), [[line([0, 350], [0.5, 950], [1, 450]), 1, 4], [line([0, 900], [0.5, 1500], [1, 900]), 0.6, 5]], { breath: 0.4, rough: 0.15 }), 0, 0.8], [bark(560, 0.9, 0.14), 0.62])],
  napf: [() => mix(...Array.from({ length: 9 }, (_, k) => [strike(1500 + rnd() * 1500, 0.09, [[1, 1, 0.02], [2.3, 0.5, 0.012]], 0.3), k * 0.045 + rnd() * 0.02, 0.4 + rnd() * 0.5]), [marimba(76, 0.3), 0.38, 0.5])],
  ball: [() => mix(...[0, 0.16, 0.27].map((t, k) => [mix([glide(0.1, line([0, 420], [0.3, 260], [1, 230]), { over: 0.3 })], [thud(120, 0.07), 0, 0.5]), t, 0.6 ** k]))],
  wind: [() => mix([air(1.1, line([0, 400], [0.4, 1300], [0.7, 800], [1, 450]), 1.8)], [air(1.1, line([0, 900], [0.5, 2300], [1, 900]), 5), 0, 0.5], ...row(glocke, [84, 88, 91], 0.13, 0.16, 0.35))],
  klette: [() => mix([pop(900, 260, 0.08)], [air(0.14, 2600, 1.5, x => (1 - x) * (Math.sin(x * 90) > 0 ? 1 : 0.15)), 0.05, 0.7], [pop(300, 520, 0.06), 0.2, 0.6])],
  kueken: [() => mix([cheep(3100)], [cheep(3400), 0.13, 0.9], [cheep(3000, 1.5), 0.3]), () => mix([cheep(3500)], [cheep(3200, 1.45), 0.17])],
  regen: [() => mix([air(0.9, 3800, 0.6), 0, 0.5], ...Array.from({ length: 14 }, () => [pop(900 + rnd() * 900, 1500 + rnd() * 900, 0.04), rnd() * 0.8, 0.25 + rnd() * 0.35]))],
  leine: [() => mix([holz(330, 0.15)], [thud(110, 0.13), 0, 0.8], [glide(0.18, line([0, 300], [1, 380]), { over: 0.4, shape: x => (1 - x) * (0.6 + 0.4 * Math.sin(x * 40)) }), 0.06, 0.3])],
  fegen: [() => mix(...[0, 0.24, 0.46].map((t, k) => [air(0.24, k % 2 ? line([0, 3800], [1, 2000]) : line([0, 2000], [1, 3800]), 0.9), t, 0.9 - k * 0.15]))],
  krebs: [() => mix(...Array.from({ length: 6 }, (_, k) => [holz(k % 2 ? 1250 : 980, 0.07), k * 0.075, 0.8]), ...row(n => marimba(n, 0.3), [84, 81, 79, 76, 72], 0.08, 0.55, 0.3))],
  flitz: [() => mix([bark(480, 0.95, 0.16)], [bark(520, 0.95, 0.15), 0.21, 0.95], ...paws(6, 0.055, 200, 0.42))],
  fest: [() => mix(...row(marimba, [72, 72, 79, 76, 84], 0.12, 0.8), ...[72, 76, 79].map(n => [kalimba(n, 0.9), 0.6, 0.45]), ...paws(5, 0.12, 110), [giggle(620, 5, 0.1), 0.62, 0.35], ...row(glocke, [96, 91, 100], 0.08, 0.16, 0.65))],
  ende: [() => mix(...row(marimba, [72, 76, 79, 76, 77, 81, 84, 81, 79, 83, 86, 83, 84, 88, 91], 0.16, 0.6), ...[[48, 0], [53, 0.64], [55, 1.28], [48, 1.92]].flatMap(([n, t]) => [0, 12, 16, 19].map(up => [kalimba(n + up, 1.3), t, 0.35])), ...[72, 76, 79, 84, 88].map(n => [glocke(n, 2.2), 2.5, 0.28]), [bark(560, 0.85), 2.6, 0.5], [miau(600, 0.5), 2.95, 0.4], [bark(850, 0.68, 0.12), 3.4, 0.45], [bark(400, 1.05, 0.2), 3.6, 0.45], ...row(glocke, [96, 100, 103, 108], 0.09, 0.15, 2.7))],
};

// ---------- Same loudness for all, then MP3 ----------
function level(s) {   // the loudest 50 ms decide, and nothing may clip
  const win = RATE / 20 | 0; let peak = 0, loud = 0;
  for (let i = 0, sum = 0; i < s.length; i++) { sum += s[i] ** 2 - (i >= win ? s[i - win] ** 2 : 0); loud = Math.max(loud, sum / win); peak = Math.max(peak, Math.abs(s[i])); }
  const g = Math.min(0.24 / Math.sqrt(loud), 0.85 / peak), end = 0.03 * RATE;
  return s.map((v, i) => v * g * Math.min(1, (s.length - i) / end));
}
for (const [id, { variants }] of Object.entries(SOUNDS)) S[id]?.slice(0, variants || 1).forEach((build, k) => {
  const file = new URL(`../audio/${id}${variants ? `-${k + 1}` : ''}.mp3`, import.meta.url).pathname;
  if (existsSync(file)) return;
  seed = 1000 + k;
  const s = level(filter(room(build()), 60, 0.7, 'high'));
  const { status, stderr } = spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 'f32le', '-ar', RATE, '-ac', 1, '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', file], { input: Buffer.from(s.buffer) });
  if (status) throw new Error(String(stderr));
  console.log(file.split('/').pop(), (s.length / RATE).toFixed(2), 's');
});

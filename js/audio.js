// Plays real sounds from audio/ (table: sounds.js). A missing file never breaks anything: effects fall back to quiet generated tones, music stays silent.
// Loading: nothing before the first tap, then the effects, then only the piece of music that is needed. Each file is decoded once. MP3 plays in every browser.
import { SOUNDS, MUSIC, pieceFor, fileOf, vary } from './sounds.js';

const VOICES = 8;      // sounds at the same time
const GAP = 0.05;      // the same sound not twice within this time
const OVERLAP = 1.5;   // seconds at the end of a piece in which it already starts again
const SCALE = [0, 2, 4, 7, 9];   // pentatonic: the generated tones always fit together
const OF = Object.fromEntries(Object.entries(SOUNDS).flatMap(([id, s]) => s.on.map(name => [name, id])));

export function createAudio(opts) {
  let ctx, music, duck, sfx, noise, piece = 'musik-start', level = piece, chosen, playing = null, loop;   // chosen: by the player, instead of the piece of the level
  const effects = {}, names = {};   // id -> decoded variants, id -> file of a piece
  const last = {}, voices = new Set();

  function start() {   // only allowed after user input
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' });   // a larger buffer: phones drop out with the smallest one
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.connect(ctx.destination);
    duck = ctx.createGain(); duck.connect(comp);
    music = ctx.createGain(); music.connect(duck);
    sfx = ctx.createGain(); sfx.connect(comp);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply();
    fetchAll();
  }
  const decode = file => fetch(`audio/${file}`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ctx.decodeAudioData(b));
  async function fetchAll() {
    try {
      const list = await (await fetch('audio/liste.json')).json(), found = list.map(file => ({ file, ...fileOf(file) }));
      for (const { file, id, music } of found) if (music) names[id] = file;
      await Promise.all(found.filter(f => f.id && !f.music).map(({ file, id }) => decode(file).then(b => { (effects[id] ||= []).push(b); }, () => { /* the generated sound stays */ })));
      scene(piece);
    } catch { /* no list: everything is generated */ }
  }

  // ---------- Music ----------
  function apply() {
    if (!ctx) return;
    music.gain.setTargetAtTime(opts.music ? opts.musicVol / 70 : 0, ctx.currentTime, 0.05);
    sfx.gain.setTargetAtTime(opts.sfx ? opts.sfxVol / 70 : 0, ctx.currentTime, 0.05);
    if (opts.music) scene(piece); else hush();
  }
  function hush() {
    clearTimeout(loop);
    if (playing) { playing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3); for (const n of playing.nodes) n.stop(ctx.currentTime + 1.5); }
    playing = null;
  }
  async function scene(name = chosen || level) {   // start: title and map. Without a name: the piece of the level on the screen
    piece = MUSIC[name] ? name : 'musik-start';
    if (!ctx || !opts.music || !names[piece] || playing?.id === piece) return;
    hush();
    const mine = playing = { id: piece, nodes: [], gain: ctx.createGain() };
    mine.gain.gain.value = MUSIC[piece].vol; mine.gain.connect(music);
    try {
      const buffer = await decode(names[mine.id]);
      if (playing === mine) turn(mine, buffer, ctx.currentTime + 0.05);
    } catch { if (playing === mine) playing = null; delete names[mine.id]; }
  }
  function turn(mine, buffer, at) {   // plays the piece once and plans the next round, which fades in over the end of this one
    const n = ctx.createBufferSource(), g = ctx.createGain(), over = Math.min(OVERLAP, buffer.duration / 4), end = at + buffer.duration;
    n.buffer = buffer; n.connect(g).connect(mine.gain);
    g.gain.setValueAtTime(mine.nodes.length ? 0 : 1, at); g.gain.linearRampToValueAtTime(1, at + over);
    g.gain.setValueAtTime(1, end - over); g.gain.linearRampToValueAtTime(0, end);
    n.start(at); mine.nodes = [...mine.nodes.slice(-1), n];
    const plan = () => { if (playing !== mine) return; if (ctx.currentTime > end - over - 1.2) turn(mine, buffer, Math.max(ctx.currentTime, end - over)); else loop = setTimeout(plan, 400); };   // the clock of the sound stands still while the page is hidden
    loop = setTimeout(plan, 400);
  }
  const step = (late = 0, len = 0.5) => { const t = ctx.currentTime + late; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(0.4, t, 0.03); duck.gain.setTargetAtTime(1, t + len, 0.25); };

  // ---------- Effects ----------
  function play(name, arg = {}) {
    if (ctx?.state !== 'running' || !opts.sfx) return;
    const id = OF[name], { vol, duck: quiet, rise } = SOUNDS[id] || {}, late = arg.late || 0, at = ctx.currentTime + late, list = effects[id];
    if (!id || at - (last[id] ?? -1) < GAP || voices.size >= VOICES) return;
    last[id] = at;
    if (quiet) step(late);
    if (!list) return tones[name in tones ? name : SOFT[id] || 'made'](arg);
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = vary(list);
    n.playbackRate.value = rise ? 2 ** (Math.min(9, (arg.chain || 1) - 1) / 12) : 0.97 + Math.random() * 0.06;
    g.gain.value = vol;
    n.connect(g).connect(sfx); n.start(at);
    voices.add(n); n.onended = () => voices.delete(n);
  }

  // Generated stand-ins, soft and short.
  const freq = (deg, oct = 0) => 262 * 2 ** ((SCALE[(deg % 5 + 5) % 5] + 12 * (Math.floor(deg / 5) + oct)) / 12);
  function tone(f, { to, t = 0, len = 0.12, vol = 0.12, wave = 'triangle' } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t;
    o.type = wave; o.frequency.setValueAtTime(f, s);
    if (to) o.frequency.exponentialRampToValueAtTime(to, s + len);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, s + len);
    o.connect(g).connect(sfx); o.start(s); o.stop(s + len + 0.02);
  }
  function breath(f, { to, t = 0, len = 0.15, vol = 0.1 } = {}) {
    const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), s = ctx.currentTime + t;
    n.buffer = noise; b.type = 'bandpass'; b.frequency.setValueAtTime(f, s);
    if (to) b.frequency.exponentialRampToValueAtTime(to, s + len);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0008, s + len);
    n.connect(b).connect(g).connect(sfx); n.start(s, Math.random() * 0.5); n.stop(s + len + 0.02);
  }
  const run = (list, gap = 0.08, len = 0.18, vol) => list.forEach((d, k) => tone(freq(d), { t: k * gap, len, vol }));
  const woof = (t = 0) => { tone(330, { to: 170, t, len: 0.11, vol: 0.16 }); breath(900, { to: 400, t, len: 0.08, vol: 0.12 }); };
  const tones = {
    select: () => tone(freq(7), { len: 0.05, vol: 0.07 }),
    swap: () => tone(300, { to: 460, len: 0.08, vol: 0.1 }),
    nope: () => tone(220, { to: 160, len: 0.16, vol: 0.1 }),
    match: ({ chain = 1, size = 3 }) => run(Array.from({ length: Math.min(5, 1 + Math.ceil(size / 2)) }, (_, k) => chain - 1 + k), 0.045, 0.18, 0.11),
    land: () => tone(140, { to: 90, len: 0.06, vol: 0.1 }),
    made: () => woof(),
    right: () => { tone(196, { len: 0.18, vol: 0.12 }); tone(262, { t: 0.09, len: 0.28, vol: 0.12 }); },
    talk: () => { woof(); woof(0.16); },
    line: ({ late = 0 }) => breath(700, { to: 3000, t: late, len: 0.3, vol: 0.18 }),
    bomb: ({ late = 0 }) => { for (let k = 0; k < 5; k++) tone(freq(k * 2), { t: late + k * 0.04, len: 0.14, vol: 0.1 }); },
    magnet: () => { tone(900, { to: 1500, len: 0.18, vol: 0.07, wave: 'sine' }); tone(900, { to: 1700, t: 0.22, len: 0.24, vol: 0.07, wave: 'sine' }); },
    cool: () => breath(1200, { to: 500, len: 0.3, vol: 0.08 }),
    spray: () => run([7, 5, 4, 2, 0], 0.16, 0.4),
    win: () => run([0, 2, 3, 5, 7, 10], 0.1, 0.3, 0.14),
    crash: () => tone(420, { to: 190, len: 0.7, vol: 0.12, wave: 'sine' }),
    card: () => run([2, 5, 7], 0.07, 0.25),
    build: () => { for (const t of [0, 0.18, 0.36]) breath(500, { t, len: 0.05, vol: 0.3 }); run([0, 2, 5, 7], 0.08, 0.3); },
    award: () => run([5, 7, 6, 10], 0.08, 0.3),
    boss: () => { tone(200, { to: 280, len: 0.14, vol: 0.12 }); tone(230, { to: 310, t: 0.16, len: 0.16, vol: 0.12 }); },
    hurt: () => { for (let k = 0; k < 3; k++) tone(520 - k * 30, { to: 620, t: k * 0.09, len: 0.07, vol: 0.09 }); },
    sector: ({ jingle }) => run(jingle, 0.11, 0.24, 0.13),
    popup: () => breath(2500, { len: 0.4, vol: 0.05 }),
    ending: () => run([10, 7, 8, 5, 6, 3, 0], 0.22, 0.7),
  };
  // What stands in for sounds without a tone of their own.
  const SOFT = { holz: 'land', fressen: 'land', huepfer: 'swap', miau: 'magnet', wind: 'line', klette: 'nope', regen: 'popup', leine: 'land', fegen: 'cool', krebs: 'swap', lachen: 'hurt', schlaflied: 'spray', kissen: 'cool', napf: 'land', ball: 'select', fest: 'award', kueken: 'magnet', wirbler: 'bomb' };

  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  return {
    start, apply, play, scene,
    get title() { return MUSIC[piece].title; },
    next() { const all = Object.keys(MUSIC); chosen = all[(all.indexOf(piece) + 1) % all.length]; scene(); },
    compose(boss, n) { level = pieceFor(n, boss); scene(); },   // the piece that belongs to a level
  };
}

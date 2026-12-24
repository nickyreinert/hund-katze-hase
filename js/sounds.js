// Every sound the game can play. Real files lie in audio/ and are named after the id: bellen.mp3, or bellen-1.mp3, bellen-2.mp3 ... for variants.
// audio/liste.json names the files that exist (write it with: node test/audio.js liste). Without a file an effect falls back to a quiet generated sound, and music stays off.
// on: names of the moments in the game, see audio.play(). len: length in seconds to aim for. vol: loudness next to the others, 1 is normal.
// duck: the music steps back. rise: the pitch climbs with each step of a chain. The order is the order of importance, see SOUNDS.md.
export const SOUNDS = {
  bellen: { on: ['made'], len: 0.6, vol: 0.9, variants: 3 },
  treffer: { on: ['match'], len: 0.4, vol: 0.7, variants: 3, rise: true },
  holz: { on: ['wood'], len: 0.45, vol: 0.6, variants: 3 },
  tausch: { on: ['swap'], len: 0.3, vol: 0.5, variants: 2 },
  tippen: { on: ['select'], len: 0.15, vol: 0.35 },
  nein: { on: ['nope'], len: 0.4, vol: 0.5 },
  richtig: { on: ['right'], len: 0.5, vol: 0.6 },
  bello: { on: ['talk'], len: 0.8, vol: 0.7, variants: 3 },
  geschafft: { on: ['win'], len: 2.5, vol: 1, duck: true },
  pause: { on: ['crash'], len: 2, vol: 0.8, duck: true },
  sticker: { on: ['card'], len: 0.8, vol: 0.8 },
  flitzer: { on: ['line'], len: 0.7, vol: 0.8, variants: 2 },
  wirbler: { on: ['bomb', 'solder'], len: 0.9, vol: 0.9, variants: 2, duck: true },
  pfeife: { on: ['magnet'], len: 0.8, vol: 0.7 },
  kissen: { on: ['cool', 'beep'], len: 0.6, vol: 0.5, variants: 2 },
  landen: { on: ['land'], len: 0.25, vol: 0.35, variants: 2 },
  schlaflied: { on: ['spray', 'still'], len: 2, vol: 0.8, duck: true },
  frechdachs: { on: ['boss'], len: 1, vol: 0.9, variants: 2, duck: true },
  lachen: { on: ['hurt', 'stagger'], len: 0.9, vol: 0.7, variants: 3 },
  bauen: { on: ['build'], len: 2.2, vol: 0.9, duck: true },
  abzeichen: { on: ['award', 'sector'], len: 1.5, vol: 0.8, duck: true },
  huepfer: { on: ['click', 'print'], len: 0.5, vol: 0.7, variants: 2 },
  miau: { on: ['dial', 'stamp'], len: 0.7, vol: 0.7, variants: 4 },
  aufwachen: { on: ['tube'], len: 0.9, vol: 0.7 },
  fressen: { on: ['laser'], len: 1, vol: 0.7, variants: 3 },
  napf: { on: ['tick'], len: 0.6, vol: 0.7 },
  ball: { on: ['snap', 'memory', 'boot'], len: 0.4, vol: 0.6 },
  wind: { on: ['flip', 'trial', 'expire', 'digital'], len: 1.2, vol: 0.7 },
  klette: { on: ['spread'], len: 0.5, vol: 0.5 },
  kueken: { on: ['mail', 'copy'], len: 0.7, vol: 0.7, variants: 2 },
  regen: { on: ['popup', 'close'], len: 1, vol: 0.5 },
  leine: { on: ['plug', 'unplug'], len: 0.4, vol: 0.6 },
  fegen: { on: ['sweep', 'seek'], len: 0.8, vol: 0.6 },
  krebs: { on: ['rewind'], len: 0.9, vol: 0.7 },
  flitz: { on: ['robot'], len: 0.8, vol: 0.8 },
  fest: { on: ['mind', 'surge', 'flush', 'phase', 'trainer'], len: 1.5, vol: 0.9, duck: true },
  ende: { on: ['ending'], len: 5, vol: 1, duck: true },
};
// Music: worlds are numbers from 1 to 10. Pieces overlap a little at the end, so every file loops without a gap.
export const MUSIC = {
  'musik-start': { len: 60, vol: 0.5, where: 'start' },
  'musik-wiese': { len: 90, vol: 0.45, worlds: [1, 2, 5] },
  'musik-boss': { len: 60, vol: 0.5, where: 'boss' },
  'musik-fest': { len: 90, vol: 0.45, worlds: [3, 9, 10] },
  'musik-traum': { len: 90, vol: 0.45, worlds: [4, 6] },
  'musik-hof': { len: 90, vol: 0.45, worlds: [7, 8] },
  'musik-ende': { len: 45, vol: 0.5, where: 'end' },
};
export const pieceFor = (level, boss) => boss ? 'musik-boss' : Object.keys(MUSIC).find(id => MUSIC[id].worlds?.includes((Math.ceil(level / 10) - 1) % 10 + 1));
// The id and variant that a file name stands for, or nothing.
export function fileOf(name) {
  const [, id, n] = name.match(/^([a-z-]+?)(?:-(\d+))?\.mp3$/) || [];
  return SOUNDS[id] ? { id, n: +n || 1 } : MUSIC[id] && !n ? { id, music: true } : undefined;
}

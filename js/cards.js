// Expansion cards (perks). from = first level they are offered, max = highest rank, tile = the kind they work with.
import { DISK, CHIP, JOY, TAPE, BAT, PAIRS, FROM, DRAG_COOL, active, rnd } from './engine.js';

const OFTEN = ['Manchmal', 'Oft', 'Meistens'];
export const CARDS = [
  { id: 'sink', name: 'Picknickdecke', from: FROM.heat, max: 3, text: n => `Jeder Zug macht ${n} Trubel weniger.` },
  { id: 'fan', name: 'Kuschelkissen', from: FROM.heat, max: 3, text: n => `Jedes Kissen beruhigt um ${2 + n} statt 2.` },
  { id: 'akku', name: 'Knochendose', from: FROM.tools, max: 2, tile: BAT, text: n => n === 1 ? 'Zwei Knochen zählen wie drei.' : 'Jeder Knochen zählt doppelt.' },
  { id: 'packer', name: 'Glücksklee', from: 1, max: 3, text: n => `${OFTEN[n - 1]} zählt ein Tier doppelt fürs Ziel.` },
  { id: 'boot', name: 'Wecker', from: FROM.special, max: 3, text: n => n === 1 ? 'Am Anfang wartet schon ein Flitzer oder ein Wirbler.' : `Am Anfang warten schon ${n} Flitzer oder Wirbler.` },
  { id: 'cache', name: 'Bauhelm', from: 15, max: 2, tile: CHIP, text: n => n === 1 ? 'Holz macht nur halb so viel Trubel.' : 'Holz macht gar keinen Trubel.' },
  { id: 'sound', name: 'Spieldose', from: 6, max: 3, text: n => `Ab Kette 3: jedes Mal ${3 * n} weniger Trubel.` },
  { id: 'joy', name: 'Möhre', from: 1, max: 3, tile: JOY, text: n => `Drei Kaninchen in einer Reihe? ${n === 1 ? 'Noch eins hüpft' : `Noch ${n} hüpfen`} mit.` },
  { id: 'tape', name: 'Milch', from: FROM.tools, max: 3, tile: TAPE, text: n => `Eine Katzenreihe bringt ${n} Knochen.` },
  { id: 'turbo', name: 'Picknickkorb', from: FROM.tools, max: 3, text: n => `Vier auf einmal bringen ${n} Knochen.` },
  { id: 'scan', name: 'Kamm', from: FROM.virus, max: 3, text: n => `Kämmt alle ${6 - n} Züge eine Klette weg.` },
  { id: 'wall', name: 'Regenjacke', from: FROM.virus, max: 3, text: n => `${OFTEN[n - 1]} bleiben Kletten nicht hängen.` },
  { id: 'box', name: 'Hundekorb', from: 6, max: 2, tile: DISK, text: n => `Vier Hunde auf einmal: ${6 * n} weniger Trubel.` },
  { id: 'defrag', name: 'Gummistiefel', from: FROM.sector, max: 3, text: n => `Besondere Tiere trocknen ${n === 1 ? 'eine Pfütze' : `${n} Pfützen`}.` },
  { id: 'psu', name: 'Sparschwein', from: 12, max: 2, text: n => `Helfer kosten ${2 * n} Knochen weniger.` },
  { id: 'overclock', name: 'Clownsnase', from: FROM.boss, max: 2, text: n => `Der Frechdachs lacht ${n === 1 ? 'mehr' : 'doppelt so viel'}. Aber: ${n} Trubel mehr.` },
  { id: 'gfx', name: 'Rollschuhe', from: 12, max: 1, text: () => 'Flitzer rennen durch drei Reihen.' },
  { id: 'board', name: 'Trommel', from: 18, max: 1, text: () => 'Wirbler wirbeln noch viel weiter.' },
  { id: 'ups', name: 'Hängematte', from: 16, max: 1, text: () => 'Zu viel Trubel? Sie rettet dich einmal.' },
  { id: 'pad', name: 'Trampolin', from: FROM.mouse, max: 3, text: n => `Du startest mit ${n === 1 ? 'einem freien Hüpfer' : `${n} freien Hüpfern`}.` },
  { id: 'himem', name: 'Goldmedaille', from: 36, max: 3, text: n => n === 1 ? 'Dein erster Zug zählt doppelt.' : `Deine ersten ${n} Züge zählen doppelt.` },
  { id: 'tees', name: 'Ballnetz', from: FROM.tee, max: 3, text: n => `Du startest mit ${n === 1 ? 'einem Ball' : `${n} Bällen`}.` },
];
// What a card is good for, in a few words. The same group has the same colour and picture everywhere.
export const GROUPS = {
  calm: { name: 'Weniger Trubel', ids: ['sink', 'fan', 'cache', 'sound', 'box', 'ups'] },
  goal: { name: 'Schneller am Ziel', ids: ['packer', 'joy', 'overclock'] },
  bone: { name: 'Mehr Knochen', ids: ['akku', 'tape', 'turbo', 'psu'] },
  begin: { name: 'Guter Start', ids: ['boot', 'pad', 'himem', 'tees'] },
  power: { name: 'Mehr Wirbel', ids: ['gfx', 'board'] },
  clean: { name: 'Räumt auf', ids: ['scan', 'wall', 'defrag'] },
};
export const groupOf = id => Object.keys(GROUPS).find(k => GROUPS[k].ids.includes(id));
export const COMBOS = {
  water: { name: 'Kuschelteam', text: 'Jeder 5. Zug macht keinen Trubel.' },
  volley: { name: 'Möhrenfest', text: 'Es hüpfen noch 3 Kaninchen mehr mit.' },
  plant: { name: 'Volle Dosen', text: 'Du startest mit 8 Knochen mehr.' },
  quarantine: { name: 'Glattes Fell', text: 'Mit jeder Klette geht eine zweite weg.' },
  overkill: { name: 'Großer Auftritt', text: 'Du startest mit einer Pfeife.' },
  mixtape: { name: 'Tanzmusik', text: 'Ab Kette 3: jedes Mal 2 Knochen.' },
  sprint: { name: 'Guter Start', text: 'Zwei Züge am Anfang machen keinen Trubel.' },
  clean: { name: 'Trockene Pfoten', text: 'Ein paar Pfützen sind schon trocken.' },
  drive: { name: 'Großes Picknick', text: 'Fünf auf einmal: 12 weniger Trubel.' },
  drag: { name: 'Hoch hinaus', text: `Jeder freie Hüpfer: ${DRAG_COOL} weniger Trubel.` },
  bypass: { name: 'Tiefer Schlaf', text: 'Die Hängematte macht alle noch ruhiger.' },
};
// The combo a card belongs to: its name and text, the partner card, and whether it is active with these cards.
export function comboOf(id, cards) {
  const key = Object.keys(PAIRS).find(k => PAIRS[k].includes(id));
  return key && { ...COMBOS[key], partner: PAIRS[key].find(c => c !== id), on: active(cards, key) };
}
export const card = id => CARDS.find(c => c.id === id);
export const levelOf = (cards, id) => cards.filter(c => c === id).length;

// full: all slots are taken. Then at least one offer is an upgrade, as long as there is one.
export function offers(level, cards, seed, amount = 3, full = false) {
  const S = { rng: seed }, own = c => cards.includes(c.id);
  const list = CARDS.filter(c => c.from <= level && levelOf(cards, c.id) < c.max)
    .map(c => ({ c, r: rnd(S) + (cards.includes(c.id) ? 0.15 : cards.includes(comboOf(c.id, cards)?.partner) ? 0.2 : 0) }))
    .sort((a, b) => b.r - a.r).map(o => o.c), top = list.slice(0, amount), up = list.find(own);
  return full && up && !top.some(own) ? [...top.slice(0, -1), up] : top;
}

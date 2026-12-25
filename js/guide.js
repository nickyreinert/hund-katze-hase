// Bello, the helper: a small dog with a red scarf. In the code he is called atto, like the helper on main. Explains each feature in the level where it unlocks.
import { DISK, JOY, TAPE, CHIP, NEW, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, TEE, STAMP, PRINTS, FROM, FAN, BAT, VIRUS, MAGNET, TERM, MAIL, CD, LINK_COOL, LINK_HEAT, COPY, MAIL_COOL, TRIAL, POPUP, CHANNEL, BUNDLE_COOL, PIPE, PIPE_COOL, FINALE, blocked, phase, TOOLS, STAGGER, SLOW, FLIP, cableCells, moves, canUse, undo, solveMove, move, plain, ROBOT } from './engine.js';
import { strong } from './workshop.js';
import { REWIND_FROM } from './rewind.js';
import { source, isBonus, bonusKind, GROWN, SECTOR } from './levels.js';
import { MINIS } from './minis.js';
import { cells as diskCells } from './defrag.js';
import { solve as provable } from './scan.js';
import { moves as fitting } from './chain.js';
import { solve } from './puzzle.js';
import { bookTour } from './book.js';
import { NAME, tiles, headArt, heart, pointer, stages, cardArt, tools as toolArt, url } from './sprites.js';

const cells = (S, test) => S.grid.flatMap((c, i) => test(c, i) ? [i] : []);
const kind = t => S => cells(S, c => c.t === t);
const special = S => cells(S, c => c.s || c.t === MAGNET);

// The examples show what this level looks for, and once somebody else. first: a swap that collects it at once.
const wanted = S => S.goals.find(q => q.k === 'collect')?.t ?? DISK;
const same = (n, t) => S => Array(n).fill(tiles[t ? t(S) : wanted(S)]);
const other = S => S.grid.find(c => plain(c) && c.t !== wanted(S)).t;
const rowOf = (S, t) => moves(S).find(m => { const q = move(S, ...m).steps.find(q => q.k === 'clear'); return q && !q.blasts.length && q.gone.some(g => g.t === t); });
const first = S => rowOf(S, wanted(S)) || moves(S)[0];
export const pillows = S => rowOf(S, FAN);   // a swap that makes a row of pillows
export const FULL_SOON = 60;   // from here on trouble comes first
// What a sticker has just done, said the first time. The alarm clock did it before the level, so its tiles are shown.
export const sticker = (S, c, text) => ({ text: `${c.name}: Dein Sticker hilft dir! ${text}`, art: [cardArt[c.id]], ...(c.id === 'boot' ? { look: special } : { point: 'slots' }) });
// Said once, as soon as the trouble gets high and there is something to do about it.
export const alarm = S => S.heatStep && S.heat >= FULL_SOON && pillows(S) ? [
  { text: 'Achtung! Der Trubel ist bald voll.', point: 'heat' },
  { text: 'Mach hier eine Reihe aus Kissen! Dann werden alle ruhig.', art: Array(3).fill(tiles[FAN]), look: pillows, hush: true },
] : [];

// The helper that gets the player out of trouble now, or nothing. Never the feather: it does not calm anybody and eats the bones for the lullaby.
export const rescue = S => S.level >= FROM.tools && S.heatStep && S.heat >= FULL_SOON ? [[TOOLS.find(t => t.id === 'spray'), 'Es wird eng! Nimm das Schlaflied.'], [ROBOT, 'Es wird eng! Flitz hilft dir.']].find(([t]) => canUse(S, t)) : undefined;

// One step: text, plus what to point at (point = page element, look = board tiles).
// art: large pictures above the text. text, look and art can depend on the level.
const TOUR = {
  1: [
    { text: 'Wuff! Ich bin Bello.' },
    { text: 'Heute ist Tierfest! Alle Tiere wollen mit.', art: [tiles[DISK], tiles[TAPE], tiles[JOY]] },
    { text: 'Hier steht, was du sammelst.', point: 'goals' },
    { text: 'Bring drei Gleiche in eine Reihe!', art: same(3) },
    { text: 'Du darfst auch andere nehmen! Dann kommen neue nach.', art: same(3, other) },
    { text: 'Tausche diese zwei. Jetzt du!', look: first },
  ],
  2: [{ text: 'Super! Oft fallen gleich noch mehr zusammen. Das ist eine Kette.' }, { text: 'Findest du nichts für dein Ziel? Nimm einfach andere!', art: same(3, other) }],
  [FROM.heat]: [
    { text: 'Hier klebt dein Sticker. Er hilft dir ganz von allein!', point: 'slots' },
    { text: 'Neu: Das ist der Trubel.', point: 'heat' },
    { text: 'Jeder Zug macht mehr Trubel.', point: 'heat' },
    { text: 'Ist alles voll? Dann machen wir Pause. Das kostet ein Herz.', point: 'heat', art: [heart] },
    { text: 'Kissen machen alle wieder ruhig. Sammle sie!', look: kind(FAN), art: [tiles[FAN]] },
  ],
  [FROM.special]: [
    { text: 'Vier Gleiche in einer Reihe! Daraus wird ein Flitzer.', art: same(4) },
    { text: 'Das ist ein Flitzer.', look: special, art: [headArt] },
    { text: 'Tausche ihn. Dann rennt er durch die ganze Reihe!', look: special },
  ],
  [FROM.bonus]: [
    { text: 'Pausenspiel! Hier kann nichts schiefgehen.' },   // the rest is shown while playing, see teach in main.js
    { text: 'Drei Gleiche müssen sich nur berühren.', art: [tiles[TAPE], tiles[TAPE], tiles[TAPE]] },
  ],
  [FROM.tools]: [
    { text: 'Neu: Knochen! Sammle sie.', look: kind(BAT), art: [tiles[BAT]] },
    { text: 'Mit Knochen rufst du diese drei Helfer.', point: 'tools' },
    { text: 'Tippe einen Helfer an, wenn du ihn brauchst.', point: 'tools' },
  ],
  [GROWN]: [{ text: 'Die Wiese ist jetzt größer! Und es gibt wieder Holz.', art: [tiles[CHIP]] }],
  [FROM.boss]: [
    { text: 'Oh, ein Frechdachs! Er hat schlechte Laune.', point: 'goals' },
    { text: 'Bring ihn zum Lachen! Jedes Tier hilft dabei.', point: 'goals .life' },
    { text: 'Diese hier mag er am liebsten. Nimm sie oft!', look: S => kind(S.boss?.weak)(S) },
  ],
  [2 * SECTOR]: [{ text: 'Dieser Frechdachs spielt Streiche! Hier siehst du, wann.', point: 'goals .foe' }],
  [FROM.sector]: [{ text: 'Pfützen! Mach darauf eine Dreierreihe. Dann sind sie trocken.', look: S => cells(S, (c, i) => S.floor[i]) }],
  [FROM.side]: [{ text: 'Hui, der Wind! Jetzt kommen alle von links.' }],
  [FROM.virus]: [
    { text: 'Kletten! Mach daneben eine Dreierreihe. Dann fallen sie ab.', look: kind(VIRUS) },
    { text: `Alle ${SLOW} Züge klebt eine neue. Hier kommt sie hin.`, look: S => cells(S, c => c.id === S.target) },
  ],
  [FROM.lock]: [{ text: 'Diese Tiere sitzen im Korb. Eine Dreierreihe macht ihn auf.', look: S => cells(S, c => c.lock) }],
  [FROM.puzzle]: [
    { text: 'Ein Rätsel! Räume alle Felder leer.', point: 'goals' },
    { text: 'Du hast nur wenige Züge. Überlege gut!', point: 'goals' },
    { text: 'Du darfst immer zurück. Und ich helfe dir!', point: 'tools' },
  ],
  [FROM.puzzle + 1]: [{ text: 'Magst du Rätsel? Im Menü ist ein ganzes Buch!', point: 'menu' }],
  [FROM.depth]: [
    { text: 'Verstecken! Hinter jedem Tier wartet schon das nächste.' },
    { text: 'Ab jetzt kommen Tiere von allen Seiten.' },
  ],
  [FROM.defrag]: [
    { text: 'Oje, Dackelsalat! Kopf, Bauch und Po sind vertauscht.', look: S => diskCells(S.mini).flatMap((c, i) => c?.f === 0 ? [i] : []) },
    { text: 'Schiebe die Stücke auf leere Felder. Achte auf die Zahlen: 1, 2, 3.', point: 'goals' },
    { text: 'Du darfst immer zurück. Und ich helfe dir!', point: 'tools' },
  ],
  [FROM.flip]: [{ text: `Hier dreht sich der Wind. Das passiert alle ${FLIP} Züge.`, point: 'msg' }],
  [FROM.cable]: [
    { text: 'Eine Leine! Hier werden alle ruhiger.', look: cableCells },
    { text: 'Aber beide Pfosten müssen stehen. Pass gut auf sie auf!', look: kind(TERM) },
  ],
  [FROM.scan]: [
    { text: 'Psst! Hier schlafen Maulwürfe. Weck sie nicht!', point: 'goals' },
    { text: 'Tippe auf einen Hügel. Die Zahl zählt die Maulwürfe ringsum.' },
    { text: 'Hier schläft einer? Dann stelle eine Fahne hin.', point: 'tools' },
  ],
  [FROM.hot]: [{ text: 'Ameisen! Sie kitzeln und machen Trubel. Räume sie weg.', look: S => cells(S, c => c.hot) }],
  [FROM.chain]: [
    { text: 'Jetzt spielen wir Karten! Lege alle Karten an.', point: 'goals' },
    { text: 'Gleiches Bild oder Nachbarzahl: Dann passt die Karte.', look: S => fitting(S.mini) },
    { text: 'Nichts passt? Nimm eine Karte vom Stapel.' },
  ],
  [FROM.twin]: [{ text: 'Zwei Schleifen! Hier brauchst du zwei Dreierreihen.', look: S => cells(S, c => c.lock > 1) }],
  [FROM.mail]: [
    { text: 'Küken! Sie wollen ins Nest am Rand.', look: kind(MAIL) },
    { text: 'Räume den Weg unter ihnen frei. Oder bring drei Küken in eine Reihe!' },
    { text: `Alle ${COPY} Züge ruft ein Küken ein neues.` },
  ],
  [FROM.trial]: [
    { text: 'Windräder! Tausche eins, dann dreht es sich.', look: kind(CD) },
    { text: `Dann macht jede Dreierreihe einen Flitzer. ${TRIAL} Züge lang!` },
  ],
  [FROM.popup]: [
    { text: 'Regen! Unter der Wolke will keiner tauschen.', look: S => cells(S, (c, i) => blocked(S, i)) },
    { text: 'Mach daneben eine Dreierreihe. Dann zieht sie weg.' },
  ],
  [FROM.isdn]: [
    { text: 'Eine Wippe! Links und rechts müssen alle mitmachen.' },
    { text: `Räume ${CHANNEL} links und ${CHANNEL} rechts in einem Zug. Das macht ruhig!` },
  ],
  [FROM.pipe]: [
    { text: 'Ein Kaninchenbau! Räume jedes Feld auf dem Gang.', look: S => S.pipe?.cells || [] },
    { text: 'Ist der Gang offen? Dann ruhen sich alle aus!' },
  ],
  [FROM.finale]: [
    { text: 'Da ist das Fest! Aber wer macht so viel Krach?', point: 'goals' },
    { text: 'Das ist Rabatz! Er denkt, er darf nicht mitfeiern.', point: 'goals' },
    { text: 'Zeig ihm: Alle sind eingeladen! Bring die Küken ins Nest.' },
  ],
  101: [{ text: 'Das Fest war schön! Und jetzt? Noch ein Spaziergang!' }],
};
// What Atto says about each later tile the first time the player meets it. The same words are in the rules.
export const TILE = {
  [MOUSE]: 'Hüpfkaninchen! Drei davon schenken dir einen freien Hüpfer. Dann darfst du zwei Nachbarn einfach tauschen.',
  [MONITOR]: 'Schlafmützen! Drei machen einen wach. Mit ihm in der Reihe wirbeln alle ringsum los.',
  [MODEM]: 'Miaukatzen rufen quer über die Wiese. Gegenüber laufen auch alle los.',
  [RAM]: 'Bauhunde! Danach zählt dein nächster Zug doppelt.',
  [PRINTER]: `Kaninchen im Topf! Sie buddeln ${PRINTS} Felder um.`,
  [LASER]: 'Näpfe füllen sich, wenn daneben etwas losläuft. Volle Näpfe geben viele Knochen.',
  [PAGER]: 'Lauschkaninchen! Danach macht dein nächster Zug keinen Trubel.',
  [STAMP]: 'Putzkatzen! Drei davon räumen etwas Störendes weg.',
  [TEE]: 'Bälle passen in jede Reihe! Mit dem Ball spielen alle.',
};
// New tiles on this board that were not explained yet: at most two at once, the latest first, and none next to another new thing.
// Tools that join late, explained once.
export const HELPER = {
  rewind: { text: 'Ein Krebs! Er läuft drei Züge zurück. Einmal pro Level.', point: 'tools' },
  mind: { text: 'Der Festplatz ist offen! Sammle Holz. Dann tippe ihn an.', point: 'tools' },
};
export const strangers = (S, met) => tour(S).length ? [] : Object.values(NEW).reverse().filter(t => !met.includes(t) && S.grid.some(c => c?.t === t)).slice(0, 2);
export const meet = t => {   // short bites: at most two sentences per step
  const said = TILE[t].match(/[^.!?]+[.!?]+/g);
  return Array.from({ length: Math.ceil(said.length / 2) }, (_, k) => ({ text: said.slice(k * 2, k * 2 + 2).join('').trim(), look: kind(t), art: [tiles[t]] }));
};
const kindOf = S => S.mini?.k || (S.puzzle ? 'puzzle' : 'bonus');
// The last boss changes in the middle of the level.
const PARTS = [[], [
  { text: 'Er lacht schon ein bisschen! Jetzt macht er Regen.', look: S => cells(S, (c, i) => c.t === CD || blocked(S, i)) },
], [
  { text: 'Gleich lacht er richtig! Öffne den Kaninchenbau.', look: S => S.pipe.cells },
]];
export const partTour = S => PARTS[phase(S)];
export const tour = S => S.puzzle?.n ? bookTour(S) : isBonus(S.level) && kindOf(S) !== bonusKind(S.level) ? [] : (TOUR[S.level] || []).map(q => ({ ...q, text: q.text.call ? q.text(S) : q.text, art: q.art?.call ? q.art(S) : q.art }));   // older saves can hold another bonus game than this level has now

// Shown once, in the first level from FROM.workshop on. Players who were already further get it too.
export const WORKSHOP = [
  { text: 'Du hast viel Holz gesammelt!', art: [tiles[CHIP], tiles[CHIP], tiles[CHIP]] },
  { text: 'Daraus baue ich Häuser. Das erste ist schon fertig!', art: [stages.sand] },
  { text: 'Neue Häuser machen deine Helfer stärker.', art: [stages.silicon, toolArt.solder] },
  { text: 'Den Bauplatz findest du im Menü.', point: 'menu' },
];
// The story before the very first sticker is chosen.
export const STICKERS = [
  { text: 'Du bekommst einen Sticker!', art: [cardArt.fan, cardArt.joy, cardArt.boot] },
  { text: 'Er hilft dir in jedem Level. Ganz von allein!', art: [cardArt.joy, tiles[JOY], tiles[JOY]] },
  { text: 'Such dir einen aus!', art: [pointer] },
];

// A hint for the current board.
// step: puzzles have levels of help: 1 where to start, 2 the next swap. more: [label, what the next button does].
export function advice(S, step = 1) {
  if (S.mini) return miniAdvice(S.mini);
  if (S.puzzle) {
    const ways = s => solve(s.grid, s.puzzle.left, s.dir), m = ways(S);
    if (m && step === 1) {
      const { gone, blasts } = solveMove(S, ...m).steps.find(q => q.k === 'clear');
      return { text: `Du schaffst das! ${S.puzzle.prev ? 'Mach weiter' : 'Fang an'} mit: ${blasts.length ? 'Flitzer' : NAME[gone.find(q => q.t !== 'lock').t]}.`, point: 'goals', more: ['Zeig es mir', 'swap'] };
    }
    if (m) return { more: S.puzzle.n ? ['Mach du es', 'play'] : null, text: 'Tausche diese zwei.', look: () => m };
    let back = 1;
    for (let s = undo(S); !ways(s); s = undo(s)) back++;
    return { text: `So geht es nicht. Geh ${back === 1 ? 'einen Zug' : `${back} Züge`} zurück.`, point: 'tools', more: ['Mach du es', 'back'] };
  }
  if (S.stack) return { text: 'Such zwei Gleiche. Lass das dritte daneben purzeln.' };
  const spray = TOOLS.find(t => t.id === 'spray');
  if (S.level >= FROM.tools && S.heat >= 70 && canUse(S, spray)) return { text: 'So viel Trubel! Nimm das Schlaflied.', point: 'tools' };
  const best = strong(S);
  const why = best.gain > 0 ? S.boss ? 'Das bringt ihn zum Lachen.' : 'Das hilft dir beim Ziel.' : best.cool > 0 ? 'Das macht alle ruhiger.' : 'Dann kommen neue Tiere.';
  const more = S.boss ? ` Am liebsten mag er: ${NAME[S.boss.weak]}.` : '';
  return { text: `Tausche diese zwei! ${why}${more}`, look: () => best.m };
}
function miniAdvice(m) {
  if (m.k === 'scan') {
    const i = provable(m).safe[0];
    return { text: !m.bad ? 'Fang hier an! Der erste Hügel ist immer frei.' : m.marks.includes(i) ? 'Hier schläft keiner. Nimm die Fahne weg.' : 'Hier schläft keiner. Schau auf die Zahlen daneben.', look: () => [i] };
  }
  const { hint } = MINIS[m.k], next = hint(m);
  if (next === undefined) {
    let back = 1;
    while (hint({ ...m, log: m.log.slice(0, -back) }) === undefined) back++;
    return { text: `So geht es nicht. Geh ${back === 1 ? 'einen Zug' : `${back} Züge`} zurück.`, point: 'tools' };
  }
  if (m.k === 'defrag') return { text: 'Schiebe dieses Stück auf das leere Feld.', look: () => next };
  return { text: next < 0 ? 'Nimm eine Karte vom Stapel.' : 'Nimm diese Karte.', look: () => [next] };
}
export const upcoming = level => [['Besondere Tiere', FROM.special], ['Trubel und Kissen', FROM.heat], ['Pausenspiele', FROM.bonus], ['Helfer', FROM.tools], ['Ein Frechdachs', FROM.boss], ['Pfützen', FROM.sector], ['Wind', FROM.side], ['Kletten', FROM.virus], ['Der Bauplatz', FROM.workshop], ...Object.keys(NEW).map(k => [NAME[NEW[k]], FROM[k]]), ['Körbe', FROM.lock], ['Rätsel', FROM.puzzle], ['Verstecken', FROM.depth], ['Dackelsalat', FROM.defrag], ['Drehwind', FROM.flip], ['Die Leine', FROM.cable], ['Maulwürfe', FROM.scan], ['Der Krebs', REWIND_FROM], ['Ameisen', FROM.hot], ['Kartenkette', FROM.chain], ['Küken', FROM.mail], ['Windräder', FROM.trial], ['Regenwolken', FROM.popup], ['Die Wippe', FROM.isdn], ['Zwei Schleifen', FROM.twin], ['Der Kaninchenbau', FROM.pipe]].sort((a, b) => a[1] - b[1]).find(([, n]) => n > level);

const pictures = art => art ? `<div class="art">${art.map(c => `<img src="${url(c)}" alt="">`).join('')}</div>` : '';
export const dots = (n, all) => all > 1 ? `<i class="dots" aria-hidden="true">${Array.from({ length: all }, (_, k) => `<i${k === n ? ' class="on"' : ''}></i>`).join('')}</i>` : '';
export const page = (q, n, all) => `${pictures(q.art)}<p>${q.text}</p>${dots(n, all)}`;

// Everything gets dark but the thing Bello talks about, and a paw points at it. veil: the hole in the dark, see style.css.
export function createGuide(box, view, audio) {
  const veil = document.createElement('i'), hand = document.createElement('img'), words = document.createElement('p'), board = document.getElementById('board');
  let place = () => {};   // puts hole and paw where they belong, again after the window has changed
  veil.id = 'veil'; hand.id = 'paw'; hand.src = url(pointer); hand.alt = '';
  veil.hidden = hand.hidden = true;
  words.id = 'words'; words.hidden = true;
  box.before(veil, hand, words);
  addEventListener('resize', () => { if (!box.hidden) place(); });
  function aim(el, spots, mini) {
    el?.scrollIntoView({ block: 'nearest' });
    place = () => {
      const home = box.parentElement.getBoundingClientRect(), edge = box.parentElement.clientLeft, r = (el || board).getBoundingClientRect(), all = el || spots.length, low = el && r.top + r.height / 2 > innerHeight * 0.55;
      const at = (node, x, y) => { node.style.left = `${x - home.left - edge}px`; node.style.top = `${y - home.top - edge}px`; };
      at(veil, all ? r.left - 5 : r.left + r.width / 2, all ? r.top - 5 : r.top + r.height / 2);
      veil.style.width = all ? `${r.width + 10}px` : 0; veil.style.height = all ? `${r.height + 10}px` : 0;
      veil.hidden = false;
      veil.classList.toggle('none', !all);
      hand.hidden = !all || !el && mini;
      const cell = r.width / 8, spot = i => [r.left + (i % 8 + 0.5) * cell, r.top + (Math.floor(i / 8) + 0.85) * cell], [a, b] = spots.map(spot);
      hand.className = el ? low ? 'down' : '' : spots.length === 2 ? 'slide' : '';
      if (el) at(hand, r.left + r.width / 2, low ? r.top - 8 : r.bottom + 6);
      else if (a) at(hand, ...a);
      if (b) { hand.style.setProperty('--x', `${b[0] - a[0]}px`); hand.style.setProperty('--y', `${b[1] - a[1]}px`); }
      return low;
    };
    return place();
  }
  // Only the paw and a few words, nothing is blocked. They go with the next touch. el: a button instead of cells.
  function wave(spots, text = '', el) {
    hand.hidden = true; words.hidden = !text; words.textContent = text;
    if (spots) { aim(el, spots); veil.hidden = true; }
  }
  addEventListener('pointerdown', () => { if (box.hidden) wave(); }, true);
  function close() { words.hidden = box.hidden = veil.hidden = hand.hidden = true; view.ui.look = null; }
  // buttons: extra [label, action] shown on the last step
  function show(S, steps, done, extra) {
    words.hidden = true;
    const step = n => {
      const q = steps[n], last = n === steps.length - 1, spots = q.look?.(S) || [];
      view.ui.look = spots.length ? spots : null;
      const under = spots.filter(i => S.mini ? S.mini.k === 'chain' ? i < 0 : i >= S.mini.w * (S.mini.h || S.mini.disk.length / S.mini.w) / 2 : i >= 32).length > spots.length / 2;
      box.innerHTML = `<i class="atto"></i><div>${page(q, n, steps.length)}${q.hush ? '<label class="hush"><input type="checkbox">Nicht wieder zeigen</label>' : ''}<div class="row"><button class="go" data-go="next">${last ? 'Alles klar!' : 'Weiter'}</button>${last && extra ? `<button data-go="extra">${extra[0]}</button>` : ''}</div></div>`;
      box.hidden = false;
      const el = q.point ? document.querySelector(`#${q.point}`) : null, low = aim(el, spots, !!S.mini);
      box.className = low || under ? 'top' : el || spots.length ? '' : 'mid';
      box.style.transform = '';
      const { bottom } = box.getBoundingClientRect(), { top } = box.firstChild.getBoundingClientRect();   // never leaves the window
      box.style.transform = `translateY(${bottom > innerHeight - 6 ? innerHeight - 6 - bottom : Math.max(0, 4 - top)}px)`;
      audio.play('talk', { size: q.text.length });
      box.onclick = e => {
        const go = e.target.closest('button')?.dataset.go;
        if (!go) return;
        if (go === 'next' && !last) return step(n + 1);
        close();
        go === 'extra' ? extra[1]() : done(go === 'next' ? spots : [], !!box.querySelector('input')?.checked);
      };
      box.querySelector('button').focus({ preventScroll: true });
    };
    step(0);
  }
  return { show, close, wave, get open() { return !box.hidden; } };
}

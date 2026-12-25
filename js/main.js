// Connects logic, display, sound and storage.
import * as E from './engine.js';
import { isBonus, isBoss, sectorOf, sectorName, hash, source, SECTOR } from './levels.js';
import { GROUPS, groupOf, card, offers, levelOf, comboOf } from './cards.js';
import { derive, aside, fresh, history, played, load, store, toCode, fromCode, FINAL, MAX_SLOTS, BACKUPS, SAVE_POINT, GOD, DAILY, DAILY_FROM, BOOK } from './progress.js';
import { tiles, stages, locked as lockedArt, headArt, tiltArt, tools as toolArt, sector, boss as bossArt, attackArt, machine, atto, badge, cardArt, closing, team, heart, url, NAME, swaps, minis, popup, rules, programs, icons } from './sprites.js';
import { theme } from './themes.js';
import { createAudio } from './audio.js';
import { MUSIC } from './sounds.js';
import { solve } from './puzzle.js';
import { make, notes, isMaster, CHAPTER, TWISTS } from './book.js';
import { createView, buzz, canBuzz } from './view.js';
import { MINI_NAME } from './minis.js';
import { createMini, facts, buttons } from './minigame.js';
import { createGuide, pillows, alarm, sticker, FULL_SOON, TILE, HELPER, strangers, rescue, meet, tour, WORKSHOP, STICKERS, page, partTour, advice, upcoming } from './guide.js';
import { AWARDS } from './awards.js';
import { nodeAt, stepAt, reward, spoils, deals, trading, single, refused, WARES, CHARGE, KINDS, MAP_FROM, FORK_FROM } from './map.js';
import { begin, before, startReplay, canReplay, resultKey, record, clean, resultText } from './replay.js';
import { nodes as nodeArt, cartridge } from './mapart.js';
import { createAtlas, quip } from './atlas.js';
import { STAGES, part, nextStage, filled, assemble, solderText, typical, strong, robotMove } from './workshop.js';
import { AI, PROGRAMS, FULL, hasAI, charge, ready, mess, program } from './ai.js';
import { createAttic } from './attic.js';
import { cheatName, options } from './trainer.js';
import { createNap } from './nap.js';
import { createDuo } from './duo.js';
import { REWIND, REWIND_FROM, hasRewind, taped, onTape, rewind } from './rewind.js';

const $ = id => document.getElementById(id);
const save = load(), { opts } = save;
const relief = () => opts.ease ? opts.easeBy / 100 : 0;   // how much easier each pause makes a level
const audio = createAudio(opts), view = createView($('board'), audio, opts, () => !$('over').hidden);
const guide = createGuide($('guide'), view, audio);
document.documentElement.style.setProperty('--atto', `url(${url(atto)})`);
const faces = [0, 20, 40, 55, 70, 90].map(machine);
const num = n => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const pic = c => `<img src="${url(c)}" alt="">`;
let god = null, later, install = null, busy = false, wish = null, reading = null, tool = null, down = -1, idle, bossPics = {};

// The level on the screen: the running one, or a replay of an earlier one next to it. A replay sees the log of its time.
const slot = () => save.game.replay || save.game;
const S = () => slot().run;
const past = () => save.game.replay ? before(save.game.log, save.game.replay.level) : save.game.log;
const progress = () => derive(past());
const built = p => DAILY ? typical(p.level) : p.built;   // daily level: the same workshop for everybody
const toolsOf = s => [...E.TOOLS, ...(hasRewind(s) ? [REWIND] : []), ...(E.owns(s, 'robot') && !E.bonus(s) ? [E.ROBOT] : []), ...(hasAI(s) ? [AI] : [])];
const toolText = (s, t) => t.id === 'solder' ? solderText(s) : t.text;
const node = p => DAILY || BOOK ? undefined : save.game.replay?.k !== undefined ? stepAt(save.game.seed, p.level).nodes[save.game.replay.k] : nodeAt(save.game.seed, past(), p.level);   // where the player is on the map
const locked = () => busy || guide.open || !$('over').hidden || !S();

// ---------- Display ----------
// Tools for once per level say how far they are, the others what they cost.
const usable = (s, t) => t === AI ? ready(s) : t === REWIND ? taped(s) > 0 : t === E.ROBOT ? !s.robot : s.energy >= E.toolCost(s, t);
const priced = t => ![AI, REWIND, E.ROBOT].includes(t);
const stateOf = (s, t) => t === AI ? s.mind ? 'Fertig' : ready(s) ? 'Los!' : `${charge(s)}/${FULL}` : t === REWIND ? s.rewound ? 'Fertig' : taped(s) ? `−${taped(s)}` : 'Bald' : s.robot ? 'Fertig' : 'Los!';
const PUZZLE = [['undo', 'Zurück'], ['restart', 'Neu'], ['quit', BOOK ? 'Weiter' : 'Aufhören']];   // buttons of the puzzle
const piece = p => `<span class="piece">${p.cells.map(([x, y], k) => `<img src="${url(tiles[p.t[k]])}" alt="" style="grid-area:${y + 1}/${x + 1}">`).join('')}</span>`;
// Pranks of a boss: name, and what they do with strength n.
const ATTACK = {
  virus: ['Kletten', n => `Er wirft ${n === 1 ? 'eine Klette' : `${n} Kletten`}.`], lock: ['Körbe', n => `Er macht ${n === 1 ? 'einen Korb' : `${n} Körbe`} zu.`], heat: ['Krach', n => `Er macht Krach: ${n} mehr Trubel.`],
  drain: ['Knochenklau', n => `Er mopst dir ${n} Knochen.`], turn: ['Wind', () => 'Er dreht den Wind.'], fire: ['Ameisen', () => 'Er lockt Ameisen an.'],
  mail: ['Küken', () => 'Er ruft Küken herbei.'], popup: ['Wolken', () => 'Er macht Regenwolken.'],
};
function hud(s, chain = 0) {
  const heat = Math.min(100, Math.round(s.heat)), p = progress();
  const face = url(faces[[0, 20, 40, 55, 70, 90].findLastIndex(v => heat >= v)]);
  if ($('face').src !== face) for (const icon of document.querySelectorAll('link[rel=icon]')) icon.href = face;   // the browser tab shows how hot it is
  $('face').src = face;
  const look = theme(sectorOf(s.level));
  $('screen').style.backgroundImage = `url(${look.frame})`;
  const spot = node(p), { replay: r, results = {} } = save.game, best = r && results[resultKey(r.level, r.k)], place = sectorName(sectorOf(s.level));
  const special = KINDS[spot?.kind]?.tilt || ['repair', 'trader', 'mystery'].includes(spot?.kind);
  const [name, detail] = r ? [`${r.k === undefined ? 'Noch mal' : 'Üben'}: Level ${s.level}`, s.cheat ? 'Mit Wunschstein' : best ? `Rekord: ${resultText(best, s)}` : 'Nur zum Spaß'] : BOOK ? [`${isMaster(s.puzzle.n) ? 'Knobel-Rätsel' : 'Rätsel'} ${s.puzzle.n}`, 'Rätselbuch'] : DAILY ? ['Level des Tages', save.game.day.split('-').reverse().join('.')] : [`Level ${s.level}`, special ? pic(nodeArt[spot.kind]) + KINDS[spot.kind].name : place];
  $('where').innerHTML = `<b>${name}</b><span>${detail}</span>`;
  $('points').innerHTML = BOOK ? `<b>${book().solved.size}</b>gelöst` : `<b>${num(p.score + s.score)}</b>Sterne`;
  $('mhz').innerHTML = chain > 1 ? `Kette ${chain}` : DAILY || BOOK || r ? '' : pic(heart) + Math.max(0, p.backups);   // the hearts, and the length of a chain while it runs
  $('mhz').classList.toggle('idle', chain < 2);
  const add = E.heatPerMove(s), tooled = s.level >= E.FROM.tools && !E.bonus(s);
  $('heat').hidden = !s.heatStep;
  $('tools').hidden = !tooled && !E.bonus(s);
  $('heat').className = heat >= 70 ? 'hot' : '';
  $('heat').title = `Jeder Zug: ${add} mehr Trubel. Bei 100 ist Pause.`;
  $('heat').innerHTML = `<ol aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<li class="${heat > i * 5 ? 'on' : heat + add > i * 5 ? 'next' : ''}" style="--c:${i < 8 ? '#4fc98a' : i < 14 ? '#ffc928' : '#ff4b2e'}"></li>`).join('')}</ol><b>${heat}</b><span aria-label="Nächster Zug: plus ${add}">+${add}</span>${tooled ? `<b class="stock" title="Knochen für die Helfer" aria-label="${num(s.energy)} Knochen">${pic(tiles[E.BAT])}${num(s.energy)}</b>` : ''}`;
  $('case').classList.toggle('boss', !!s.boss);
  $('goals').innerHTML = s.mini ? facts(s.mini).map(([img, n, label], k) => `<div class="${!k && E.won(s) ? 'done' : ''}">${pic(img)}<span><b>${!k && E.won(s) ? 'Fertig' : n}</b><br>${label}</span></div>`).join('') : s.goals.map(g => {
    const n = E.left(s, g), done = n === 0 ? 'done' : '';
    if (g.k === 'boss') {
      const b = s.boss;
      const face = b.face + E.phase(s) * 104729;   // the last boss looks different in each part
      bossPics = bossPics.seed === face ? bossPics : { seed: face, img: bossArt(face) };
      const part = b.finale ? ` ${E.phase(s) + 1}/${E.FINALE.length}` : '', { act, in: left } = b.plan, [what] = ATTACK[act] || [];
      return `<div class="boss ${done}">${pic(bossPics.img)}<div><p><span>${b.name}${part}</span><span>${Math.floor((1 - n / b.max) * 100)} %</span></p><div class="life ${b.finale ? 'parts' : ''}"><i style="width:${(1 - n / b.max) * 100}%"></i></div></div>
        <p class="you">${pic(tiles[b.weak])}<span><b>${NAME[b.weak]}</b><br>mag er sehr</span></p>
        ${b.acts?.length === 0 ? '' : s.cheat === 'calm' ? `<p class="foe">${pic(cartridge)}<span><b>Er schläft</b><br>dank Wunschstein</span></p>` : `<p class="foe ${left === 1 ? 'soon' : ''}">${pic(attackArt[act])}<span><b>${what}</b><br>${left === 1 ? 'kommt gleich!' : `in ${left} Zügen`}</span></p>`}</div>`;
    }
    const [img, label] = { collect: () => [tiles[g.t], NAME[g.t]], sector: () => [sector[0], 'Pfützen'], virus: () => [tiles[E.VIRUS], 'Kletten'], mail: () => [tiles[E.MAIL], 'Küken ins Nest'], clear: () => [minis.meadow, 'Felder'] }[g.k]();
    return `<div class="${done}">${pic(img)}<span><b>${done ? 'Fertig' : n}</b><br>${label}</span></div>`;
  }).join('') + (s.puzzle ? `<div>${pic(swaps)}<span><b>${s.puzzle.left}</b><br>${s.puzzle.left === 1 ? 'Zug' : 'Züge'}</span></div>` : '');
  if (s.mini) $('tools').innerHTML = buttons(s.mini).map(([id, name]) => `<button data-tool="${id}" ${s.mini.k === 'scan' && id !== 'quit' ? `aria-pressed="${view.ui.mark === (id === 'mark')}"` : ''} ${s.mini.log?.length === 0 && id !== 'quit' ? 'disabled' : ''}>${id === 'mark' ? pic(minis.scan) : ''}<b>${name}</b></button>`).join('');
  else if (s.puzzle) $('tools').innerHTML = PUZZLE.map(([id, name]) => `<button data-tool="${id}" ${id !== 'quit' && !s.puzzle.prev ? 'disabled' : ''}><b>${name}</b></button>`).join('');
  else if (s.stack) $('tools').innerHTML = `<button data-tool="turn"><b>Drehen</b>${piece(s.stack.piece)}</button><div><b>Dann</b>${piece(s.stack.next)}</div><div>Noch ${s.stack.left}</div>`;
  else $('tools').innerHTML = toolsOf(s).map((t, k, list) => `<button data-tool="${t.id}" aria-pressed="${tool === t}" title="${toolText(s, t)}" ${usable(s, t) ? '' : 'disabled'} aria-label="${t.name}, ${priced(t) ? `kostet ${E.toolCost(s, t)} Knochen` : stateOf(s, t)}">${pic(toolArt[t.id])}<span>${priced(t) ? pic(tiles[E.BAT]) + E.toolCost(s, t) : stateOf(s, t)}</span><b>${list.length > 3 && t.short || t.name}</b></button>`).join('');
  $('tools').className = ['', 'five', 'six'][Math.max(0, $('tools').children.length - 4)];
  if (!busy) point();   // while tiles are moving it waits for rest()
  $('held').innerHTML = held(s).map(([t, n, text]) => `<span title="${text}">${pic(tiles[t])}<b>${n}</b></span>`).join('');
}
const slots = () => { $('slots').hidden = progress().level <= E.FROM.cards; };
function hand() {   // the installed cards, only to read
  const { cards, slots: room, level } = progress(), have = [...new Set(cards)];
  const li = id => { const c = comboOf(id, cards); return `<li>${pic(cardArt[id])}<b>${card(id).name}, Stufe ${levelOf(cards, id)}</b>${goodFor(id)}<span>${cardText(id, levelOf(cards, id))}</span>${c ? c.on ? `<em class="hit">${c.name}: ${c.text}</em>` : !teams(cards) ? '' : `<em>Passt zu: ${card(c.partner).name}.</em>` : ''}</li>`; };
  screen(`<h2>Deine Sticker</h2><p>Sie helfen dir immer, ganz von allein.</p><p>${have.length} von ${room} Plätzen sind voll.${room < MAX_SLOTS ? ` In Level ${sectorOf(level) * SECTOR} gibt es noch einen.` : ''}</p><ul class="cards">${have.map(li).join('')}</ul>
    <div class="bar"><button class="go" data-do="back">Zurück</button></div>`, { back: () => { close(); rest(); } });
}
// Cards for a tile also work with the later ones of its family. Named once the player knows them.
const cardText = (id, n) => {
  const also = Object.keys(E.NEW).filter(k => card(id).tile !== undefined && E.KIN[E.NEW[k]] === card(id).tile && progress().level >= E.FROM[k]).map(k => NAME[E.NEW[k]]);
  return card(id).text(n) + (also.length ? ` Auch: ${also.join(' und ')}.` : '');
};
// kind: messages that come again and again can be turned off, each kind for itself. The hint is turned off with its slider.
const say = (text, kind = '') => { $('msg').textContent = text; $('hush').hidden = !kind; $('hush').dataset.kind = kind; $('hush').firstChild.checked = false; };
function hush(kind) { if (kind === 'hint') opts.hint = NEVER; else if (kind === 'rescue') opts.rescue = false; else opts.hush.push(kind); store(save); rest(); }
$('hush').addEventListener('change', () => { hush($('hush').dataset.kind); say('Gut! Du kannst es in den Einstellungen wieder anmachen.'); $('board').focus({ preventScroll: true }); });
const note = text => `<div class="note"><i class="atto"></i><p>${text}</p></div>`;
const puzzleTip = s => E.won(s) ? 'Geschafft!' : s.puzzle.left === 0 ? 'Keine Züge mehr. Tippe auf Zurück.' : solve(s.grid, s.puzzle.left, s.dir) ? s.puzzle.prev ? 'Gut! Es geht noch.' : `Räume alles weg. Du hast ${s.puzzle.left} ${s.puzzle.left === 1 ? 'Zug' : 'Züge'}.${['left', 'right'].includes(s.dir) ? ` Alle rutschen nach ${s.dir === 'left' ? 'links' : 'rechts'}.` : ''}` : 'So geht es nicht weiter. Tippe auf Zurück.';
// Abilities waiting to be used: picture, amount, and what they do.
const held = s => [
  s.free > 0 && [E.MOUSE, s.free, 'Freier Hüpfer: Tausche zwei Nachbarn, wie du willst.'],
  E.lasts(s, 'twice') && [E.RAM, '×2', 'Dein nächster Zug zählt doppelt.'],
  E.lasts(s, 'still') && [E.PAGER, '0', 'Alle lauschen: Der nächste Zug macht keinen Trubel.'],
].filter(Boolean);
const inMoves = (every, s) => { const n = every - s.moves % every; return n === 1 ? 'im nächsten Zug' : `in ${n} Zügen`; };
const virusTip = s => s.grid.some(c => c?.t === E.VIRUS) && !s.boss ? s.target && E.untilSpread(s) < 2 ? 'Gleich kommt eine Klette dazu!' : 'Mach eine Dreierreihe neben einer Klette.' : '';
// The most urgent of the later rules, if one applies.
const lateTip = s => E.trialLeft(s) ? `Das Windrad dreht sich noch ${E.trialLeft(s)} ${E.trialLeft(s) === 1 ? 'Zug' : 'Züge'}.`
  : s.popups?.length ? 'Mach eine Dreierreihe neben der Wolke.'
  : s.mail && s.grid.some(c => c.t === E.MAIL) ? `Bring die Küken ins Nest. Ein neues kommt ${inMoves(E.COPY, s)}.`
  : s.pipe ? `Kaninchenbau: ${s.pipe.open.length} von ${E.PIPE} Feldern sind offen.` : s.isdn ? `Wippe: ${E.CHANNEL} links und ${E.CHANNEL} rechts in einem Zug!` : '';
const attackTip = s => s.boss.acts?.length === 0 ? 'Bring den Frechdachs zum Lachen! Jede Reihe hilft.' : `${ATTACK[s.boss.plan.act][1](E.force(s, s.boss.plan.act))} Bring ihn schnell zum Lachen!`;
// Empty when there is nothing new to say.
const defaultTip = s => s.mini ? mini.tip(s.mini) : s.puzzle ? puzzleTip(s) : s.stack ? 'Zieh nach links oder rechts. Lass los, dann purzelt es.' : held(s).length ? held(s).at(-1)[2] : s.boss?.plan.in === 1 ? attackTip(s) : s.cable && !E.linkUp(s) ? 'Die Leine ist los! Räume das gelbe Feld.' : s.flip ? `Der Wind dreht sich ${inMoves(E.FLIP, s)}.` : lateTip(s) || virusTip(s) || (s.boss ? attackTip(s) : '') || (s.level < E.FROM.special && s.moves && s.goals[0]?.t !== undefined ? `Du darfst alle nehmen. Dein Ziel: ${NAME[s.goals[0].t]}.` : s.level < E.FROM.special ? 'Tausche zwei Nachbarn. Bring drei Gleiche in eine Reihe!' : source(s) === 'von oben' ? '' : `Neue Tiere kommen ${source(s)}.`);
function screen(html, handlers, look = '') {
  const o = $('over');
  o.className = look;
  o.innerHTML = html; o.hidden = false; o.scrollTop = 0;
  o.onclick = e => { const b = e.target.closest('button'); if (b) { audio.start(); handlers[b.dataset.do]?.(b.dataset.id); } };
  (o.querySelector('.go:enabled') || o.querySelector('button'))?.focus({ preventScroll: true });
}
const close = () => { audio.scene(); $('over').hidden = true; $('board').focus({ preventScroll: true }); };

// The part in the works and how many chips it has, as a button that opens the workshop. Empty before Atto has explained it, once everything is finished, and in a replay.
function shopButton(small) {
  const p = progress(), stage = nextStage(p.built);
  if (DAILY || BOOK || save.game.replay || !p.built.length || !stage) return '';
  const { cost } = stage[0], name = stage.map(q => q.name).join(' oder '), has = `${num(Math.min(cost, p.chips))} von ${cost}`;
  return `<button class="shop" data-do="shop" ${small ? `aria-label="Bauplatz. ${name}: ${has} Holz"` : ''}>${pic(stages[stage[0].id])}<span>${small ? `${stage[0].name}<br>${has}` : `Bauplatz: ${name}<br>${has} Holz`}</span><i class="life"><i style="width:${Math.min(1, p.chips / cost) * 100}%"></i></i></button>`;
}

// ---------- Flow ----------
// What comes next after a level. It waits while the player reads about an achievement.
const soon = (fn, ms) => { later = setTimeout(() => { if (reading) reading = fn; else fn(); }, ms); };
function startLevel(mapped) {
  const p = progress();
  save.game.run = begin(save.game.seed, save.game.log, DAILY && { built: built(p) }, undefined, relief());
  store(save);
  enter(mapped === true);
}
// Between two levels: a trader, then the map. A level that was started once, also before a crash, just starts again.
function onward() {
  const p = progress();
  !DAILY && p.level >= MAP_FROM && !p.started ? atlas.open() : startLevel();
}
const visit = () => !DAILY && trading(save.game.seed, save.game.log) ? trader() : onward();
let seen = null;
const atlas = createAtlas($('over'), {
  screen, audio, opts, attacks: ATTACK, note, menu: title, deal: trader, replay, shop: workshop, shopButton,
  state: () => {   // drawing a map asks for this many times: the progress is worked out once per redraw
    const { seed, log, run, results = {} } = save.game;
    if (seen?.log !== log || seen.size !== log.length) { seen = { log, size: log.length, p: derive(log) }; queueMicrotask(() => { seen = null; }); }
    return { seed, log, p: seen.p, results, settled: !!run || seen.p.started };
  },   // of the real game, also during a replay
  attic: back => attic.open(back),
  trainer: ({ n, k, again, missed, choice }, back) => attic.menu(n, again, id => again ? replay(n, id, missed ? k : undefined) : plugIn(id, choice ? k : undefined), back),
  start: k => { if (k !== undefined) save.game.log.push({ node: k }); startLevel(true); },
});
const attic = createAttic({ screen, select, audio, note, log: () => save.game.log, stock: () => derive(save.game.log), take: a => { save.game.log.push({ find: a }); store(save); } });
function plugIn(id, k) {   // a trainer module goes in, and the level starts
  if (k !== undefined) save.game.log.push({ node: k });
  save.game.log.push({ plug: id }); audio.play('card');
  startLevel(true);
}
function trader() {
  const { seed, log } = save.game, p = progress(), list = deals(seed, p);
  select(`<h2>Tauschmaus</h2>${note(quip(nodeAt(seed, log, p.level - 1)))}<p>Du hast ${num(p.score)} Sterne. Such dir eine Sache aus.</p>`, list.map(d => `<button data-do="take" data-id="${d.id}" ${d.pay > p.score ? 'disabled' : ''}>${pic(d.card ? cardArt[d.card] : d.chips ? tiles[E.CHIP] : tiles[E.BAT])}<b>${d.name}</b><span>${d.text}</span><em>${num(d.pay)} Sterne</em></button>`).join(''), '<button data-do="back">Nichts tauschen</button>', id => {
    const { pay, card, chips, charge } = list.find(d => d.id === id);
    log.push({ pay, ...(card && { card }), ...(chips && { chips }), ...(charge && { charge }) });
    store(save); slots(); show(earn(), 900); audio.play('card');
    next();
  }, onward);
}
// Company: a raccoon can be cheered up by two, and halfway to it there is a race. Asked before the first move, and again after a break. Alone is always fine.
const company = s => DAILY || BOOK || save.game.replay || s.moves || s.level < E.FROM.boss || s.level === E.FROM.finale || past().slice(past().findLastIndex(e => 'win' in e || e.crash) + 1).some(e => e.duo) ? '' : s.boss ? 'together' : s.level % SECTOR === SECTOR / 2 ? 'against' : '';
function invite(s, mode) {
  const together = mode === 'together', asked = () => { save.game.log.push({ duo: 1 }); store(save); };
  screen(`<h2>${together ? 'Hol dir Verstärkung!' : 'Zeit für ein Wettrennen!'}</h2>${together ? `<img class="big" src="${url(bossArt(s.boss.face))}" alt="">` : `<img class="big" src="${url(team())}" alt="">`}<p>${together ? `${s.boss.name} hat schlechte Laune. Zu zweit bringt ihr ihn leichter zum Lachen!` : 'Such dir jemanden zum Mitspielen! Danach bekommst du einen Flitzer.'}</p><p>Legt das Handy flach zwischen euch.</p>
    <div class="bar"><button class="go" data-do="two">Wir sind zu zweit!</button><button data-do="one">${together ? 'Ich schaffe das allein' : 'Heute nicht'}</button></div>`, {
    one: () => { asked(); enter(); },
    two: () => duo.start(mode, finished => {
      if (!finished) return invite(s, mode);
      asked();
      if (!together) { nap.treat(); return enter(); }
      close(); s.boss.hp = 0; hud(s); finish();   // cheered up together, so the level is done
    }, { face: s.boss?.face }),
  });
}
function enter(mapped) {   // show the current level, new or loaded
  stay('go');
  if (lesson() === 'tumble' && !S().moves) {   // the first piece fits somewhere, or it is three of a kind
    for (let n = 0; n < 8 && (!E.bestDrop(S()).gone || n < 4 && E.width(S().stack.piece) < 3); n++) slot().run = E.turnPiece(S());
    if (!E.bestDrop(S()).gone) { const { stack } = S(); slot().run = { ...S(), stack: { ...stack, piece: { ...stack.piece, t: stack.piece.t.map(() => stack.piece.t[0]) } } }; }
    store(save);
  }
  const s = S();
  reading = null; tool = null; view.ui.sel = -1; view.ui.ghost = -1; view.ui.hint = null; view.ui.mark = false; view.ui.best = null; view.ui.drag = null;
  audio.compose(isBoss(s.level) && !BOOK, s.level);
  thanked.clear(); $('helped').hidden = true;
  view.show(s); hud(s); slots(); say(defaultTip(s)); close(); rest();
  banner();
  if (save.game.replay) { audio.play('boot'); return view.announce(s.cheat ? `${cheatName(s.cheat)}!` : save.game.replay.k === undefined ? 'Noch mal!' : 'Üben!'); }   // no explanations, nothing new to unlock
  if (company(s)) return invite(s, company(s));
  const opening = !BOOK && !s.moves && s.level % SECTOR === 1 && theme(sectorOf(s.level));   // first level of a sector
  audio.play(opening && !mapped ? 'sector' : 'boot', opening || {});   // the map has already played the jingle
  const strange = s.moves || E.bonus(s) || DAILY ? [] : strangers(s, progress().met);
  const intro = s.moves || (BOOK && book().solved.has(s.puzzle.n)) ? [] : [...newCombo(), ...(opening?.hello ? [{ text: opening.hello }] : []), ...tour(s), ...strange.flatMap(meet)];
  const helper = DAILY || intro.length ? undefined : toolsOf(s).map(t => t.id).find(id => HELPER[id] && !progress().met.includes(id));   // also in a level that is already running
  if (helper) { intro.push(HELPER[helper]); strange.push(helper); }
  const awake = !s.moves && !E.bonus(s) && !DAILY && s.cards.includes('boot');   // the alarm clock: show whom it has woken
  if (awake && !progress().met.includes('boot')) { intro.push(sticker(s, card('boot'), cardText('boot', levelOf(s.cards, 'boot')))); strange.push('boot'); }
  else if (awake) { thank(['boot']); view.ui.hint = s.grid.flatMap((c, i) => c.s ? [i] : []); }
  const opens = !E.bonus(s) && !DAILY && progress().level >= E.FROM.workshop && !progress().built.length && (s.moves || !tour(s).length);   // one new thing at a time
  if (intro.length) guide.show(s, intro, spots => {
    if (strange.length) { save.game.log.push(...strange.map(t => ({ met: t }))); store(save); }
    if (opens) return openWorkshop(s);
    if (s.level === 1 && spots.length) view.ui.hint = spots;
    rest(); $('board').focus({ preventScroll: true });
  });
  else if (opens) openWorkshop(s);
  else if (E.bonus(s)) view.announce(s.mini ? MINI_NAME[s.mini.k] : s.puzzle ? BOOK ? `${isMaster(s.puzzle.n) ? 'Knobel-Rätsel' : 'Rätsel'} ${s.puzzle.n}` : 'Rätsel' : 'Purzelspiel');
  else if (s.cheat) view.announce(`${cheatName(s.cheat)}!`);
  else if (s.level >= E.FROM.side) view.announce(`Alle kommen ${source(s)}!`);
}
// ---------- Replay ----------
const pause = () => busy || guide.open || !$('over').hidden || !S();   // no other screen may open now
function openMap() {   // only looking: the level on the screen stays as it is
  if (DAILY || BOOK || pause()) return;
  clearTimeout(idle);
  atlas.open(() => { close(); rest(); });
}
function replay(n, cheat, k) {
  if (!canReplay(save.game, n, k)) return;
  clearTimeout(later); guide.close();
  startReplay(save.game, n, cheat, k, relief()); store(save); enter();
}
function backToGame() {
  clearTimeout(later); guide.close();
  delete save.game.replay; store(save); banner(); slots(); next();
}
function banner() {   // tells during the whole replay that it is one
  const { replay: r, log } = save.game;
  $('replay').hidden = !r;
  $('case').classList.toggle('again', !!r);
  if (r) $('replay').innerHTML = `<button>Zu Level ${derive(log).level}</button>`;
}
function replayMenu() {
  const { replay: { level, k }, log } = save.game;
  screen(`<h2>${k === undefined ? 'Noch mal' : 'Üben'}: Level ${level}</h2><p>Das ist nur zum Spaß. Dein Spiel wartet in Level ${derive(log).level}.</p>
    <div class="bar"><button class="go" data-do="go">Weiter</button><button data-do="again">Von vorn</button><button data-do="map">Karte</button><button data-do="help">So geht es</button><button data-do="leave">Zu Level ${derive(log).level}</button></div>`,
  { go: () => enter(), again: () => replay(level, S()?.cheat, k), map: () => atlas.open(title), help: () => help(title), leave: backToGame });
}
function replayOver(s) {
  const { replay: r, results = {}, log } = save.game, key = resultKey(s.level, r.k), old = results[key], won = E.won(s);
  record(save.game, s); r.run = null; store(save); clearTimeout(idle); audio.play(won ? 'win' : 'crash');
  const best = save.game.results?.[key], better = won && old && (best[0] < old[0] || best[1] < old[1]);
  const done = () => screen(`<h2>${won ? `Level ${s.level} geschafft!` : E.crashed(s) ? 'Kurze Pause' : 'Fast geschafft!'}</h2>
    <p>${won ? `${resultText([s.moves, Math.floor(s.heat)], s)}. ${better ? 'Neuer Rekord!' : ''}` : 'Das war nur zum Üben. Du behältst alle Herzen.'}</p>${best ? `<p>Rekord: ${resultText(best, s)}${clean(best) ? ', ganz ruhig' : ''}.</p>` : ''}
    <div class="bar"><button class="go" data-do="leave">Zu Level ${derive(log).level}</button><button data-do="again">Noch mal</button><button data-do="map">Karte</button></div>`,
  { leave: backToGame, again: () => replay(s.level, s.cheat, r.k), map: () => atlas.open(done) });
  soon(done, 1100);
}

// Atto opens the workshop once, with the circuit board as the first part. Its entry in the log says that the workshop is open.
function openWorkshop(s) {
  guide.show(s, WORKSHOP, () => { save.game.log.push({ build: STAGES[0][0].id }); finishParts(() => { close(); rest(); }); });
}
// Did the card installed last complete a combo? Read from the log, so nothing extra is stored.
function newCombo() {
  const { log } = save.game, at = log.findLastIndex(e => !aside(e) && !('node' in e)), last = log[at];
  if (!last?.card) return [];
  const c = comboOf(last.card, progress().cards);
  if (!c?.on || derive(log.slice(0, at)).cards.includes(last.card)) return [];
  return [{ text: `Ein Team! ${card(last.card).name} und ${card(c.partner).name} helfen sich. ${c.text}`, point: 'slots' }];
}
// A stop for learning before every other level. It is offered once, whatever the child answers.
const schoolTime = () => { const n = progress().level - 1, { log } = save.game; return !DAILY && !save.game.replay && !S() && n > 2 && n % 2 === 1 && !isBonus(n) && !log.slice(log.findLastIndex(e => 'win' in e)).some(e => e.learn); };
const learnt = () => { save.game.log.push({ learn: 1 }); store(save); };
function next() { BOOK ? S() ? enter() : openPuzzle(book().next) : DAILY && save.game.result ? dailyResult() : progress().backups <= 0 ? outOfBackups() : progress().ending ? ending() : !save.game.replay && progress().built.length && filled(progress()) ? finishParts(next) : progress().choosing ? choose() : schoolTime() && nap.school(next) ? learnt() : S() ? enter() : visit(); }

// All backups used: everybody rests, then the same level again. Nothing is taken away, this game is for children.
function outOfBackups() {
  screen(`<img class="big" src="${url(team(1))}" alt=""><h2>Große Pause</h2>
    <p>Alle haben sich ausgeruht. Deine Herzen sind wieder voll!</p><p class="hearts" aria-label="${BACKUPS} Herzen">${pic(heart).repeat(BACKUPS)}</p><p>Du behältst alles und bleibst in Level ${progress().level}.${opts.ease ? ' Es wird jetzt leichter.' : ''}</p>
    <div class="bar"><button class="go" data-do="go">Noch mal!</button></div>`, { go: () => { save.game.log.push({ rested: 1 }); audio.play('card'); startLevel(); } });
}

// ---------- Daily level ----------
// Which button of the start screen led here, so that a reload comes back to it. The browser forgets it with the tab.
const PLACE = `pfotentrubel.place${location.hash}`, PLACES = ['go', 'map', 'shop', 'pair', 'learn', 'help', 'awards', 'settings', 'code'];
const stay = id => { try { sessionStorage.setItem(PLACE, id); } catch { /* a reload opens the start screen */ } };
const cameFrom = (() => { try { return sessionStorage.getItem(PLACE); } catch { return ''; } })();   // before the start screen clears it
const goTo = hash => { location.hash = hash; };
function dailyTitle() {
  screen(`<img class="big" src="${url(team())}" alt=""><h2>Level des Tages</h2><p>Heute spielen alle das gleiche Level. Du hast einen Versuch.</p>
    <div class="bar"><button class="go" data-do="go">${S() ? 'Weiter' : 'Los!'}</button><button data-do="leave">Zum Spiel</button></div>`, { go: next, leave: () => goTo('') });
}
function dailyResult() {
  const { won, moves, score } = save.game.result;
  screen(`<img class="big" src="${url(team(won ? 0 : 1))}" alt=""><h2>${won ? 'Geschafft!' : 'Kurze Pause'}</h2><p>${moves} ${moves === 1 ? 'Zug' : 'Züge'} und ${num(score)} Sterne. Morgen gibt es ein neues Level.</p>
    <div class="bar"><button class="go" data-do="leave">Zum Spiel</button></div>`, { leave: () => goTo('') });
}
async function copy() {
  $('code').select();
  try { await navigator.clipboard.writeText($('code').value); $('result').textContent = 'Kopiert.'; }
  catch { $('result').textContent = 'Das geht hier nicht. Der Text ist markiert.'; }
}

// ---------- Puzzle book ----------
const book = () => notes(save.game.log);
function openPuzzle(n) { save.game.run = make(n); store(save); enter(); }
function bookTitle(chapter) {
  const { solved, clean, next: first } = book(), n = S()?.puzzle.n || first, k = Math.max(0, +(chapter ?? Math.floor((n - 1) / CHAPTER))), all = location.hash === '#god-puzzles';
  const cell = i => { const what = clean.has(i) ? 'solved without help' : solved.has(i) ? 'solved' : i < first ? 'open' : 'new', name = { solved: 'gelöst', open: 'offen', new: 'neu' }[what] || 'ohne Hilfe gelöst'; return `<button data-do="pick" data-id="${i}" class="${what}" aria-label="Rätsel ${i}, ${name}" ${i > first && !all ? 'disabled' : ''}>${i}</button>`; };
  const turn = (to, sign, label, on) => `<button data-do="turn" data-id="${to}" aria-label="${label}" ${on ? '' : 'disabled'}>${sign}</button>`;
  screen(`<h2>Rätselbuch</h2><p>${solved.size ? `${solved.size} gelöst, ${clean.size} ohne Hilfe.` : 'Räume alles weg. Du hast viel Zeit.'}</p>
    <div class="row chapter">${turn(k - 1, '&lt;', 'Frühere Rätsel', k)}<b>${k * CHAPTER + 1} bis ${(k + 1) * CHAPTER}</b>${turn(k + 1, '&gt;', 'Spätere Rätsel', all || first > (k + 1) * CHAPTER)}</div>
    <div class="book">${Array.from({ length: CHAPTER }, (_, i) => cell(k * CHAPTER + i + 1)).join('')}</div>
    <p class="key"><i class="solved without help"></i> ohne Hilfe <i class="solved"></i> gelöst <i class="open"></i> offen</p>
    <div class="bar"><button data-do="rules">So geht es</button><button data-do="leave">Zum Spiel</button><button class="go" data-do="go">Rätsel ${n}</button></div>`, {
    go: next, turn: bookTitle, rules: bookRules, leave: () => goTo(all ? 'god' : ''),
    pick: id => +id === S()?.puzzle.n ? enter() : openPuzzle(+id),
  });
}
function bookRules() {
  const pics = { stones: tiles[E.STONE], side: tiltArt, locks: lockedArt[E.TAPE][0], off: tiles[E.OFF], head: headArt }, reached = Math.max(book().next, S()?.puzzle.n || 0);
  screen(`<h2>So geht es</h2><ul><li>${pic(swaps)}<span>Räume alles weg. Jeder Tausch braucht drei Gleiche. Der Rest fällt nach unten.</span></li>
    ${Object.entries(TWISTS).filter(([, t]) => t.from <= reached).map(([k, t]) => `<li>${pic(pics[k])}<span>${t.text}</span></li>`).join('')}</ul>
    <p>Bello hilft dir. Gold heißt: ohne Hilfe gelöst.</p><div class="bar"><button class="go" data-do="back">Zurück</button></div>`, { back: () => bookTitle() });
}
function bookResult(n) {
  const { clean } = book();
  screen(`<img class="big" src="${url(machine(0))}" alt=""><h2>Gelöst!</h2><p>${isMaster(n) ? 'Knobel-Rätsel' : 'Rätsel'} ${n}${clean.has(n) ? ', ganz ohne Hilfe' : ''}. Super!</p>
    <div class="bar"><button class="go" data-do="on">Rätsel ${n + 1}</button><button data-do="list">Alle Rätsel</button></div>`, { on: () => openPuzzle(n + 1), list: () => bookTitle() });
}
// Atto's help for puzzles, one level at a time. The book remembers that he was asked.
function puzzleHelp(step) {
  const q = advice(S(), step), { n } = S().puzzle;
  if (BOOK && !book().helped.has(n)) { save.game.log.push({ help: n }); store(save); }
  const more = { swap: () => puzzleHelp(2), play: playOut, back: () => { while (S().puzzle.prev && !solve(S().grid, S().puzzle.left, S().dir)) slot().run = E.undo(S()); showPuzzle(); } };
  guide.show(S(), [q], spots => { view.ui.hint = spots.length ? spots : null; }, q.more ? [q.more[0], more[q.more[1]]] : ['Alle Regeln', () => help(close)]);
}
async function playOut() {
  for (let m; S() && $('over').hidden && !guide.open && (m = solve(S().grid, S().puzzle.left, S().dir));) {
    busy = true; view.ui.hint = m;
    await new Promise(r => setTimeout(r, 800 * 100 / opts.tempo));
    await run(E.solveMove(S(), ...m));
  }
}

// ---------- Achievements ----------
const notices = [];
let noticed;
function notice() {   // one at a time, over the name of the level. A tap opens the list at this entry
  const a = notices[0];
  if (!a) return;
  $('earned').innerHTML = `<button data-id="${a.id}">${pic(badge[a.id])}<span><b>${a.name}</b><br>Neues Abzeichen!</span></button>`;
  audio.play('award');
  noticed = setTimeout(noticeOver, 3500);
}
function noticeOver() { clearTimeout(noticed); $('earned').innerHTML = ''; notices.shift(); setTimeout(notice, 300); }
function readAbout(id) {   // whatever is on the screen comes back afterwards, just as it was
  const o = $('over'), { hidden, className, onclick, scrollTop } = o, kept = [...o.childNodes];
  if (!reading) reading = hidden ? () => { close(); if (S()) rest(); } : () => { o.className = className; o.replaceChildren(...kept); o.onclick = onclick; o.scrollTop = scrollTop; };
  collection(() => { const go = reading; reading = null; go(); }, id);
}
// Stores new achievements at once and returns them, so that the notice can wait for the animation.
function earn(s, steps = []) {
  if (GOD || DAILY || BOOK || save.game.replay) return [];
  if (s?.cheat) return earn();   // nothing on a board with a trainer counts
  const { log } = save.game, facts = { s, steps, won: !!s && E.won(s), p: progress(), log: played(log) };
  const got = AWARDS.filter(a => !save.awards.includes(a.id) && a.test(facts));
  if (got.length) { save.awards.push(...got.map(a => a.id)); store(save); }
  return got;
}
function show(got, wait = 0) {
  if (!got.length) return;
  notices.push(...got);
  if (notices.length === got.length) setTimeout(notice, wait);
}
function collection(back = title, id) {
  const has = a => save.awards.includes(a.id);
  screen(`<h2>Abzeichen</h2><p>Du hast ${save.awards.length} von ${AWARDS.length}.</p>
    <ul class="awards">${AWARDS.map(a => `<li class="${has(a) ? '' : 'open'} ${a.id === id ? 'mark' : ''}">${pic(badge[a.id])}<span><b>${a.name}</b>${has(a) ? '' : ' (noch offen)'}<br>${a.text}</span></li>`).join('')}</ul><div class="bar"><button class="go" data-do="back">Zurück</button></div>`, { back });
  $('over').querySelector('.mark')?.scrollIntoView({ block: 'center' });
}

// ---------- Ending ----------
function ending() {
  const p = progress(), ranks = [...new Set(p.cards)].map(id => [id, levelOf(p.cards, id)]).sort((a, b) => b[1] - a[1]), top = ranks[0], scene = closing();
  audio.scene('musik-ende'); audio.play('ending');
  const stats = [['Geschaffte Level', num(p.level - 1)], ['Sterne', num(p.score)], ['Lieblingssticker', top ? card(top[0]).name : 'Keine'], ['Abzeichen', `${save.awards.length} von ${AWARDS.length}`]];
  const lines = ['Psst! Alle schlafen. Rabatz auch.', 'Er wollte nur mitfeiern. Jetzt hat er viele Freunde.', 'Das hast du geschafft! Wuff, danke!'];
  const talk = n => {
    screen(`<img class="scene" src="${url(scene)}" alt="Nacht auf dem Festhügel. Alle Tiere schlafen, und Rabatz liegt mitten unter ihnen."><h2>Gute Nacht!</h2>${note(lines[n])}<div class="bar"><button class="go" data-do="on">Weiter</button></div>`, { on: () => lines[n + 1] ? talk(n + 1) : report() });
    audio.play('talk', { size: lines[n].length });
  };
  const report = () => screen(`<h2>Das hast du geschafft</h2><dl>${stats.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><div class="bar"><button class="go" data-do="go">Weiterspielen</button></div>`, {
    go: () => { save.game.log.findLast(e => 'win' in e).end = 1; store(save); next(); },
  });
  talk(0);
}

// ---------- Settings ----------
// The licence of the music asks for titles, author, licence and a note about changes.
const TUNES = Object.values(MUSIC).map(m => m.title);
const tunes = () => screen(`<h2>Musik</h2><p>${TUNES.map(t => `„${t}“`).join('<br>')}</p><p>Kevin MacLeod (incompetech.com)</p><p class="credits">Lizenz: Creative Commons, Namensnennung 4.0<br>creativecommons.org/licenses/by/4.0<br>Die Stücke sind leicht bearbeitet.</p><div class="bar"><button class="go" data-do="back">Zurück</button></div>`, { back: settings });
const VERSION = '1.14';   // goes up with every change that is pushed, see CLAUDE.md
const TAPS = 9;     // on the version number open the test mode, which has its own saves
const NEVER = 35;   // seconds without a move until the hint comes: the right end of the slider turns it off
function settings() {
  const row = (id, name, what) => `<label for="${what ? id : `${id}Vol`}">${name}</label>${what ? `<span>${what}</span>` : `<input id="${id}Vol" type="range" min="0" max="100" step="5" value="${opts[`${id}Vol`]}" aria-label="${name}, Lautstärke">`}<button id="${id}" data-do="flip" data-id="${id}" aria-label="${name}"></button>`;
  const show = id => { $(id).setAttribute('aria-pressed', opts[id]); $(id).textContent = !opts[id] ? 'Aus' : id === 'ease' ? `${opts.easeBy} %` : 'An'; };
  const pace = () => opts.tempo < 90 ? 'langsam' : opts.tempo > 110 ? 'schnell' : 'normal';
  const after = () => opts.hint < NEVER ? `${opts.hint} s` : 'nie';
  let taps = 0;
  const ids = ['music', 'sfx', 'ease', 'rescue', 'cheers', ...(canBuzz ? ['vibrate'] : [])];
  screen(`<h2>Einstellungen</h2><div class="options">${row('music', 'Musik')}${row('sfx', 'Geräusche')}<label for="tempo">Tempo</label><input id="tempo" type="range" min="50" max="150" step="10" value="${opts.tempo}" aria-label="Tempo der Bewegungen"><output for="tempo">${pace()}</output><label for="hint">Tipp kommt</label><input id="hint" type="range" min="5" max="${NEVER}" step="5" value="${opts.hint}" aria-label="Wartezeit, bis ein Tipp kommt"><output for="hint">${after()}</output>${opts.hush.length ? '<button id="unhush" data-do="unhush">Alle Hinweise wieder zeigen</button>' : ''}<label for="easeBy">Leichter nach Pause</label><input id="easeBy" type="range" min="5" max="30" step="5" value="${opts.easeBy}" aria-label="Wie viel leichter ein Level nach jeder Pause wird"><button id="ease" data-do="flip" data-id="ease" aria-label="Leichter nach Pause"></button>${row('rescue', 'Rettung', 'Zeigt, was jetzt hilft')}${row('cheers', 'Sprüche', 'Lob und Punkte fliegen')}${canBuzz ? row('vibrate', 'Brummen', 'Das Gerät brummt mit') : ''}</div><button data-do="nap">Für Eltern: Spielzeit</button><div class="bar"><button class="go" data-do="back">Zurück</button></div><p class="credits"><button class="plain" data-do="version">Version ${VERSION}</button>· Artwork: Anne · <button data-do="tunes">Musik</button></p>`, {
    back: title, nap: nap.parents, tunes, version: () => { if (++taps === TAPS) goTo('god'); }, unhush: () => { opts.hush = []; store(save); settings(); },
    flip: id => { opts[id] = !opts[id]; audio.apply(); store(save); show(id); if (id === 'vibrate') buzz(opts, 30); },
  });
  ids.forEach(show);
  $('tempo').addEventListener('input', e => { opts.tempo = +e.target.value; e.target.nextElementSibling.textContent = pace(); store(save); });
  $('hint').addEventListener('input', e => { opts.hint = +e.target.value; e.target.nextElementSibling.textContent = after(); store(save); });
  $('easeBy').addEventListener('input', e => { opts.easeBy = +e.target.value; opts.ease = true; show('ease'); store(save); });
  for (const id of ['music', 'sfx']) {
    const el = $(`${id}Vol`);
    el.addEventListener('input', () => {   // moving a slider also turns its sound on
      opts[el.id] = +el.value; opts[id] = true;
      audio.start(); audio.apply(); show(id);
    });
    el.addEventListener('change', () => { store(save); if (id === 'sfx') audio.play('made'); });
  }
}

// Levels a new game may start from: 1 and the level after every save point reached so far.
const starts = () => Array.from({ length: Math.floor((save.best.level - 1) / SAVE_POINT) + 1 }, (_, i) => i * SAVE_POINT + 1);
function title() {
  stay('');
  if (DAILY) return save.game.result ? dailyResult() : dailyTitle();
  if (BOOK) return bookTitle();
  if (save.game.replay) return replayMenu();
  audio.scene('musik-start');
  const p = progress(), going = save.game.log.length || S();
  const entry = (on, id, name) => on ? `<button data-do="${id}">${name}</button>` : '';
  screen(`<p class="logo">Pfotentrubel</p><img class="big" src="${url(team())}" alt="Eine Katze, ein Hund und ein Kaninchen"><h2>${going ? `Level ${p.level}` : 'Heute ist Tierfest!'}</h2>
    <p>${going ? `${sectorName(sectorOf(p.level))} · ${num(p.score)} Sterne · ${p.backups} ${p.backups === 1 ? 'Herz' : 'Herzen'}` : 'Bring alle Tiere zum Fest.'}</p>
    <div class="title"><button class="go" data-do="go">${going ? 'Weiter' : 'Los geht’s!'}</button></div>${shopButton()}
    <div class="grid">${entry(going, 'map', 'Karte')}${entry(p.level >= DAILY_FROM, 'daily', 'Level des Tages')}${entry(Math.max(p.level, save.best.level) >= E.FROM.puzzle, 'book', 'Rätselbuch')}${entry(p.level >= E.FROM.workshop && !shopButton(), 'shop', 'Bauplatz')}${entry(1, 'pair', 'Zu zweit')}${entry(1, 'learn', 'Lernspiele')}${entry(1, 'help', 'So geht es')}${entry(1, 'awards', 'Abzeichen')}${entry(1, 'settings', 'Einstellungen')}</div>
    <div class="rare">${entry(1, 'code', 'Spielstand')}${entry(going, 'reset', 'Neues Spiel')}${entry(install, 'install', 'Aufs Gerät holen')}</div>`,
  { go: next, pair, learn: () => nap.games(), help: () => help(title), awards: () => collection(), shop: () => workshop(title), map: () => atlas.open(title), settings, code: saveCode, daily: () => goTo('daily'), book: () => goTo(GOD ? 'god-puzzles' : 'puzzles'), install: () => { install.prompt(); install = null; title(); }, reset: () => screen(`<h2>Neu anfangen?</h2><p>Level, Sticker und Sterne sind dann weg. Deine Abzeichen und Lernsterne bleiben.</p>${starts().length > 1 ? `<p><label for="start">Start in Level</label> <select id="start">${starts().map(n => `<option>${n}</option>`).join('')}</select></p>` : ''}<div class="bar"><button data-do="yes">Neu anfangen</button><button class="go" data-do="no">Nein, behalten</button></div>`, { no: title, yes: () => { const game = fresh(); const given = history(+($('start')?.value || 1), true, game.seed), earn = p.stars; save.game = { ...game, log: [...(given.length ? [{ start: given.length }, ...given] : []), ...(earn ? [{ earn }] : [])] }; store(save); next(); } }) });
}
function saveCode() {
  screen(`<h2>Spielstand</h2><p>Für Erwachsene: Mit diesem Code zieht das Spiel auf ein anderes Gerät um.</p>
    <textarea id="code" readonly aria-label="Dein Code"></textarea><button class="go" data-do="copy">Code kopieren</button>
    <p id="result" role="status">Oder füge hier einen Code ein. Er ersetzt dieses Spiel.</p>
    <textarea id="paste" aria-label="Code einfügen" spellcheck="false"></textarea><div class="bar"><button data-do="back">Zurück</button><button data-do="load">Code laden</button></div>`, {
    back: title,
    copy,
    load: () => {
      const got = fromCode($('paste').value);
      if (!got) { $('result').textContent = 'Der Code passt nicht. Dein Spiel bleibt, wie es ist.'; return; }
      const awards = [...new Set([...save.awards, ...got.awards])];   // achievements only ever add up
      Object.assign(save, got, { awards }); store(save); show(earn()); next();
    },
  });
  $('code').value = toCode(save);
}
function help(back) {
  const { level } = progress(), soon = upcoming(level);
  const li = (img, text) => `<li>${pic(img)}<span>${text}</span></li>`;
  const way = (img, name, text) => `<li>${pic(img)}<b>${name}</b><span>${text}</span></li>`;
  screen(`<h2>So geht es</h2>${level <= E.FROM.cards ? '' : `<h3>Wer hilft dir?</h3><ul class="ways">${way(cardArt.joy, 'Sticker', 'Helfen immer, ganz von allein.')}${level < E.FROM.tools ? '' : way(toolArt.spray, 'Helfer', 'Kosten Knochen. Tippe sie an.')}${progress().built.length ? way(stages.silicon, 'Häuser', 'Baust du aus Holz. Sie machen Helfer stärker.') : ''}</ul>`}<ul>
    ${li(tiles[E.DISK], 'Tausche zwei Nachbarn. Bring drei Gleiche in eine Reihe. Alle gehen, auch wenn du andere suchst.')}
    ${level < E.FROM.special ? '' : li(headArt, 'Vier in einer Reihe: ein Flitzer. Er rennt durch die ganze Reihe.') + li(tiles[E.TAPE], 'Eine Ecke aus fünf: ein Wirbler. Er wirbelt alle ringsum auf.') + li(tiles[E.MAGNET], 'Fünf in einer Reihe: eine Pfeife. Sie ruft alle einer Sorte.')}
    ${level < E.FROM.heat ? '' : li(machine(100), 'Jeder Zug macht Trubel. Bei 100 machen alle eine Pause.') + li(tiles[E.FAN], 'Kissen machen alle ruhiger.') + li(heart, `Eine Pause kostet ein Herz. Alle ${SAVE_POINT} Level sind die Herzen wieder voll.`)}
    ${level <= E.FROM.cards ? '' : li(cardArt.packer, `Nach jedem zweiten Level bekommst du einen Sticker.${teams(progress().cards) ? ' Manche Sticker sind ein Team.' : ''}`)}
    ${level < E.FROM.tools ? '' : li(tiles[E.BAT], 'Sammle Knochen. Dafür kommen deine Helfer.') + E.TOOLS.map(t => li(toolArt[t.id], `${t.name}: ${t.text}`)).join('')}
    ${level < E.FROM.boss ? '' : li(bossArt(1), 'Ein Frechdachs hat schlechte Laune. Muntere ihn auf! Sein Liebling zählt dreifach.')}
    ${level < E.FROM.sector ? '' : li(sector[0], 'Pfützen: Mach darauf eine Dreierreihe. Dann sind sie trocken.')}
    ${Object.keys(E.NEW).filter(k => level >= E.FROM[k]).map(k => li(tiles[E.NEW[k]], TILE[E.NEW[k]])).join('')}
    ${level < E.FROM.side ? '' : li(tiltArt, 'Der Wind weht. Dann kommen alle von einer anderen Seite.')}
    ${level < E.FROM.virus ? '' : li(tiles[E.VIRUS], 'Kletten kleben. Mach daneben eine Dreierreihe, dann fallen sie ab.')}
    ${level < E.FROM.workshop ? '' : li(stages.pc, 'Bauplatz: Aus deinem Holz wird ein Hundehof. Jedes Haus hilft dir.')}
    ${level < E.FROM.lock ? '' : li(lockedArt[E.TAPE][0], 'Manche Tiere sitzen im Korb. Eine Dreierreihe macht ihn auf.')}
    ${level < E.FROM.twin ? '' : li(lockedArt[E.DISK][1], 'Zwei Schleifen? Dann brauchst du zwei Dreierreihen.')}
    ${level < E.FROM.flip ? '' : li(attackArt.turn, `Manchmal dreht sich der Wind. Das passiert alle ${E.FLIP} Züge.`)}
    ${level < E.FROM.cable ? '' : li(tiles[E.TERM], 'Leine: An der Leine werden alle ruhiger. Dafür müssen beide Pfosten stehen.')}
    ${level < REWIND_FROM ? '' : li(toolArt.rewind, `Krebs: ${REWIND.text}`)}
    ${level < E.FROM.hot ? '' : li(attackArt.fire, 'Ameisen kitzeln. Räume sie weg, sonst wächst der Trubel.')}
    ${level < E.FROM.mail ? '' : li(tiles[E.MAIL], 'Küken wollen ins Nest am Rand. Räume den Weg frei. Drei in einer Reihe laufen sofort hin.')}
    ${level < E.FROM.trial ? '' : li(tiles[E.CD], `Windrad: Tausche es. Dann entstehen ${E.TRIAL} Züge lang Flitzer.`)}
    ${level < E.FROM.popup ? '' : li(popup, 'Regenwolke: Mach daneben eine Dreierreihe. Dann zieht sie weg.')}
    ${level < E.FROM.isdn ? '' : li(rules.isdn, `Wippe: ${E.CHANNEL} links und ${E.CHANNEL} rechts in einem Zug. Das macht ruhig.`)}
    ${level < E.FROM.pipe ? '' : li(rules.pipe, 'Kaninchenbau: Räume jedes Feld auf dem Gang. Dann ruhen sich alle aus.')}
    ${progress().found ? li(cartridge, 'Wunschstein: Benutze ihn auf der Karte vor einem Level.') : ''}
    ${progress().built.includes(AI.id) ? li(toolArt.mind, `Festplatz: Sammle ${FULL} Holz. Dann such dir ein Spiel aus.`) : ''}
    ${level < E.FROM.bonus ? '' : li(nodeArt.bonus, 'Pausenspiele: Hier kann nichts schiefgehen. Du kannst einen Sticker gewinnen.')}
    ${level < E.FROM.defrag ? '' : li(minis.defrag, 'Dackelsalat: Setze die Dackel wieder zusammen.')}
    ${level < E.FROM.scan ? '' : li(minis.mole, 'Maulwürfe: Die Zahl sagt, wie viele ringsum schlafen.')}
    ${level < E.FROM.chain ? '' : li(minis.chain, 'Kartenkette: Lege das gleiche Bild oder die Nachbarzahl an.')}
    ${level < FORK_FROM ? '' : li(nodeArt.hot, 'Auf der Karte suchst du dir deinen Weg aus.')}
    </ul>${soon ? `<p>Neu in Level ${soon[1]}: ${soon[0]}.</p>` : ''}<div class="bar"><button class="go" data-do="back">Zurück</button></div>`, { back });
}
// A short story in pictures over the whole screen, one thought per page.
function story(pages, then, n = 0) {
  audio.play('talk', { size: pages[n].text.length });
  screen(`<i class="atto"></i>${page(pages[n], n, pages.length)}<div class="bar"><button class="go" data-do="go">Weiter</button></div>`, { go: () => n + 1 < pages.length ? story(pages, then, n + 1) : then() }, 'story');
}
const GROUP_ART = { calm: tiles[E.FAN], goal: tiles[E.DISK], bone: tiles[E.BAT], begin: cardArt.boot, power: headArt, clean: tiles[E.VIRUS] };
const teams = cards => cards.some(id => comboOf(id, cards)?.on);   // what fits together is only told after the first team
const goodFor = id => { const k = groupOf(id); return `<i class="group ${k}">${pic(GROUP_ART[k])}${GROUPS[k].name}</i>`; };
// Shows that a sticker has just done something, each one once per level.
const thanked = new Set();
function thank(ids) {
  const id = ids.find(q => !thanked.has(q));
  if (!id) return;
  thanked.add(id);
  $('helped').innerHTML = `${pic(cardArt[id])}<span><b>${card(id).name}</b> hilft!</span>`;
  $('helped').hidden = true; void $('helped').offsetWidth; $('helped').hidden = false;   // starts the animation again
}
$('helped').addEventListener('animationend', () => { $('helped').hidden = true; });
// A tap only marks a card. Confirm installs it, so a quick tap meant for the board changes nothing.
function select(head, cards, more, done, back = choose) {
  let marked;
  const mark = id => {
    marked = id;
    for (const b of $('over').querySelectorAll('.cards button')) b.setAttribute('aria-pressed', b.dataset.id === id);
    $('confirm').disabled = false;
    audio.play('select');
  };
  screen(`${head}<div class="cards">${cards}</div><div class="bar"><button id="confirm" class="go" data-do="ok" disabled>Nehmen</button>${more}</div>`, { take: mark, swap: mark, back, shop: () => workshop(back), ok: () => done(marked) });
}
// ---------- Workshop ----------
// Parts are finished as soon as they have all their chips, nobody has to buy them. Only a choice asks. then: what comes after, done: parts finished just now.
function finishParts(then, done = []) {
  const { log } = save.game, all = [...done, ...assemble(log)], p = progress(), go = filled(p) ? () => pickPart(then) : then;
  if (S()) S().built = p.built;   // works at once in the running level
  store(save); show(earn(), 900); if (S()) hud(S());
  all.length ? finished(all, go) : go();
}
const effect = (q, own) => q.text(own);
const ladder = own => `<ol class="stages">${STAGES.map((q, i) => { const it = q.find(v => own.includes(v.id)) || q[0]; return `<li class="${i < own.length ? 'done' : i === own.length ? 'next' : ''}">${pic(stages[it.id])}${it.name}</li>`; }).join('')}</ol>`;
// What was finished and what it does from now on. Several at once only when many chips were waiting, as in older saves.
function finished(ids, then) {
  const own = progress().built, last = part(ids.at(-1)), others = ids.slice(0, -1).map(id => part(id).name);
  screen(`<h2>${last.name}: fertig!</h2><div class="ready">${pic(stages[last.id])}</div><p>${others.length ? `Auch fertig: ${others.join(', ')}.` : last.from}</p>
    <div class="now"><b>Ab jetzt</b>${(others.length ? ids.map(part).filter(q => !q.solder || q.id === ids.findLast(id => part(id).solder)) : [last]).map(q => `<span>${effect(q, own)}</span>`).join('')}</div>${ladder(own)}
    <div class="bar"><button class="go" data-do="go">Weiter</button></div>`, { go: then });
  audio.play('build', { n: own.length - 1 }); buzz(opts, [40, 60, 80]);
}
function pickPart(then) {
  const own = progress().built, list = nextStage(own);
  select(`<h2>Was bauen wir?</h2>${ladder(own)}<p>Du hast genug Holz. Such dir eins aus!</p>`, list.map(q => `<button data-do="take" data-id="${q.id}">${pic(stages[q.id])}<b>${q.name}</b><span>${q.from}</span><em>${effect(q, own)}</em></button>`).join(''), '', id => { save.game.log.push({ build: id }); finishParts(then, [id]); });
}
// The workshop itself: only to look at. back: what happens on leaving.
function workshop(back) {
  const { log } = save.game;
  if (!derive(log).built.length) log.push({ build: STAGES[0][0].id });   // opened from the menu before Atto explained it
  if (filled(derive(log))) return finishParts(() => workshop(back));
  const p = progress(), stage = nextStage(p.built), solder = p.built.findLast(id => part(id).solder);
  store(save);
  screen(`<h2>Bauplatz</h2>${stage ? `<div class="work">${stage.map(q => pic(stages[q.id])).join('')}<div><b>Als Nächstes: ${stage.map(q => q.name).join(' oder ')}</b><i class="life"><i style="width:${p.chips / stage[0].cost * 100}%"></i></i>${pic(tiles[E.CHIP])}${num(p.chips)} von ${stage[0].cost} Holz</div></div>
    <p>${p.level <= E.FROM.workshop + 2 ? 'Sammle Holz im Level. Daraus bauen wir!' : stage.length > 1 ? 'Du darfst dir eins aussuchen.' : 'Sammle Holz im Level.'}</p>` : '<p>Alles ist fertig! Was für ein schöner Hof!</p>'}${ladder(p.built)}
    <ul class="parts">${p.built.filter(id => !part(id).solder || id === solder).map(id => `<li>${pic(stages[id])}<span><b>${part(id).name}</b><br>${effect(part(id), p.built)}</span></li>`).join('')}</ul><div class="bar"><button class="go" data-do="back">Zurück</button></div>`, { back });
}
// After a win: the chips fly from the board into the part in the works, and its bar fills.
function flow(chips) {
  const p = progress(), stage = nextStage(p.built);
  if (!chips || !p.built.length || !stage) return;
  const { id, cost } = stage[0], box = document.createElement('div'), to = Math.min(1, p.chips / cost);
  box.className = `flow${to === 1 ? ' full' : ''}`;
  box.innerHTML = `${pic(stages[id])}<span>${stage.map(q => q.name).join(' oder ')}<b>+${chips}</b></span><i class="life"><i style="width:${Math.max(0, p.chips - chips) / cost * 100}%"></i></i>${Array.from({ length: Math.min(12, Math.ceil(chips / 3)) }, (_, k) => `<img class="chip" src="${url(tiles[E.CHIP])}" alt="" style="--x:${(k * 37 % 80)}vmin;--y:${-15 - k * 23 % 60}vmin;--t:${k * 50}ms">`).join('')}`;
  $('screen').append(box);
  setTimeout(() => { box.querySelector('.life i').style.width = `${to * 100}%`; audio.play('tick', { size: 8 }); }, 450);
  setTimeout(() => box.remove(), 2200);
}
function choose(told) {
  if (told !== true && !save.game.log.some(e => 'card' in e || e.skip)) return story(STICKERS, () => choose(true));
  const p = progress(), have = [...new Set(p.cards)], full = have.length >= p.slots;
  const list = offers(p.level - 1, p.cards, hash(save.game.seed, p.level, 99), reward(nodeAt(save.game.seed, save.game.log, p.level - 1), p.level - 1, p).cards || 3, new Set(p.cards).size >= p.slots);
  const put = (id, out) => { save.game.log.push({ card: id, ...(out && { out }) }); audio.play('card'); show(earn(), 900); next(); };
  const pairing = (id, action) => {
    const c = comboOf(id, p.cards);
    if (!c || !p.cards.length) return '';   // the first choice stays simple
    if (action === 'swap') return c.on ? `<em>Gehört zum Team „${c.name}“.</em>` : '';
    return c.on ? `<em>Im Team „${c.name}“.</em>` : have.includes(c.partner) ? `<em class="hit">Team mit ${card(c.partner).name}!${teams(p.cards) ? ` ${c.text}` : ''}</em>` : teams(p.cards) ? `<em>Passt zu: ${card(c.partner).name}.</em>` : '';
  };
  // What taking it means is on every offer: a better card you own, a new one, or one that needs the place of another.
  const tag = (id, n) => have.includes(id) ? `<i class="tag up">Wird besser: Stufe ${n}</i>` : full ? '<i class="tag swap">Tauschen</i>' : '<i class="tag">Neu</i>';
  const btn = (id, action, n) => `<button data-do="${action}" data-id="${id}">${pic(cardArt[id])}<b>${card(id).name}${action === 'take' ? tag(id, n) : `, Stufe ${n}`}</b>${goodFor(id)}<span>${cardText(id, n)}</span>${pairing(id, action)}</button>`;
  slots();
  select(`<h2>${isBoss(p.level - 1) ? 'Er lacht wieder!' : `Level ${p.level - 1} geschafft!`}</h2>${shopButton()}<p>${(p.level - 1) % SAVE_POINT === 0 ? 'Deine Herzen sind wieder voll. ' : ''}Such dir einen Sticker aus!${full ? ' Alle Plätze sind voll. Ein neuer ersetzt einen alten.' : ''}</p>
    ${p.cards.length ? '' : note('Tippe einen an. Dann tippe auf Nehmen.')}`,
  `${list.map(c => btn(c.id, 'take', levelOf(p.cards, c.id) + 1)).join('')}<button class="none" data-do="take" data-id="">Kein Sticker</button>`, '', id => {
    if (!id) { save.game.log.push({ skip: 1 }); return next(); }
    if (!full || have.includes(id)) return put(id);
    select(`<h2>Alle Plätze sind voll</h2><p>Welchen Sticker tauschst du gegen: ${card(id).name}?</p>`, have.map(h => btn(h, 'swap', levelOf(p.cards, h))).join(''), '<button data-do="back">Zurück</button>', out => put(id, out));
  });
}
function finish() {
  const s = S();
  if (BOOK) {
    save.game.log.push({ solve: s.puzzle.n });
    save.game.run = null; store(save); hud(s); audio.play('win');
    soon(() => bookResult(s.puzzle.n), 1100);
    return;
  }
  if (DAILY) {
    const won = E.won(s), score = s.score + (won ? Math.round((100 - s.heat) * 5 * s.level) : 0);
    save.game.result = { won, moves: s.moves, heat: Math.round(s.heat), score };
    save.game.run = null; store(save); audio.play(won ? 'win' : 'crash');
    soon(dailyResult, 1100);
    return;
  }
  if (save.game.replay) return replayOver(s);
  save.game.run = null; record(save.game, s);
  if (E.won(s) || E.bonus(s)) {   // a bonus game never costs a backup
    const extra = E.bonus(s), bonus = s.mini ? E.won(s) ? 1000 : 0 : s.puzzle ? E.won(s) ? s.moves * 200 : 0 : s.stack ? s.stack.left * 100 : s.cheat ? 0 : Math.round((100 - s.heat) * 5 * s.level);
    save.game.log.push(extra ? { win: s.score + bonus, ...(s.chips >= 0 && { chips: s.chips }), ...(E.won(s) && { prize: 1 }) } : spoils(node(progress()), s, bonus, progress()));
    const p = progress();
    save.best = { level: Math.max(save.best.level, p.level), score: Math.max(save.best.score, p.score) };
    store(save); show(earn(), 900); audio.play(extra && !E.won(s) ? 'nope' : 'win');
    say(extra ? E.won(s) ? 'Super! Du bekommst einen Sticker.' : 'Macht nichts! Weiter geht es.' : s.cheat || !s.heatStep || node({ level: s.level }).kind === 'repair' ? 'Geschafft!' : `So schön ruhig: ${num(bonus)} Sterne extra!`);
    const chips = p.built.length ? save.game.log.at(-1).chips : 0;
    flow(chips);
    if (!p.choosing) view.announce(extra && !E.won(s) ? 'Weiter geht es!' : `Level ${s.level} geschafft!`);
    soon(next, chips ? 1900 : p.choosing ? 1100 : 1700);
    return;
  }
  save.game.log.push({ crash: 1 });
  const p = progress();
  store(save); audio.play('crash'); buzz(opts, [80, 60, 120]);
  soon(() => p.backups <= 0 ? outOfBackups() : screen(`<img class="big" src="${url(team(1))}" alt=""><h2>Kurze Pause!</h2><p>Das war viel Trubel.${opts.ease ? ' Jetzt wird es leichter.' : ''}</p><p class="hearts" aria-label="Noch ${p.backups} ${p.backups === 1 ? 'Herz' : 'Herzen'}">${pic(heart).repeat(p.backups)}</p>${save.game.log.filter(e => e.crash).length === 1 ? note('Das ist nicht schlimm. Wir versuchen es noch mal!') : ''}<div class="bar"><button class="go" data-do="go">Noch mal!</button>${p.trainers && !p.cheat && options(p.level).length ? '<button data-do="trainer">Wunschstein</button>' : ''}</div>`, { go: next, trainer: () => attic.menu(p.level, false, plugIn, next) }), 1100);
}
// A button below the board that was tapped while tiles were moving works as soon as they are still. Not after a level: then the next screen comes anyway.
function granted() {
  const b = S() && wish;
  wish = null; b?.click();
  return !!b;
}
async function run({ S: after, steps }) {
  busy = true; clearTimeout(idle); guide.wave(); view.ui.hint = null; view.ui.best = null; view.ui.sel = -1; tool = null; view.ui.aim = false;
  if (god?.safe && after.heat >= 100) after.heat = 99;
  slot().run = after = onTape(S(), after); store(save);   // save at once, reloading does not undo a move
  const got = earn(after, steps[0].k === 'mind' ? [] : steps), changed = steps.some(q => q.k === 'phase');
  await view.play(steps, q => hud(q.S, q.chain));
  thank(steps.at(-1).helped || []);
  hud(after); say(steps.some(q => q.k === 'boss') && !E.won(after) ? `Jetzt mag er am liebsten: ${NAME[after.boss.weak]}.` : defaultTip(after));
  if (E.bonus(after) ? E.bonusOver(after) : E.won(after) || E.crashed(after)) finish(); else rest();
  show(got, S() ? 0 : 900);
  busy = false;
  if (changed && S()) {
    wish = null;
    guide.show(after, partTour(after), () => { rest(); $('board').focus({ preventScroll: true }); });
  } else if (granted()) return;
  else if (S() && !locked()) meetSticker(steps.at(-1).helped || []) || warn();
}
// The tumbling game is played with help at first: pull the piece to the bright columns and let go, then turn one.
const lesson = () => !S()?.stack || DAILY || save.game.replay ? '' : ['tumble', 'turn'].find(k => !progress().met.includes(k)) || '';
const learned = k => { if (lesson() === k) { save.game.log.push({ met: k }); store(save); } };
function teach() {
  if (guide.open) return;
  const s = S(), what = lesson(), first = what === 'tumble' && !E.bonusOver(s);
  view.ui.goal = first ? E.bestDrop(s).at : -1;
  if (s?.stack && view.ui.ghost < 0) view.ui.ghost = !first ? aimAt(3) : view.ui.goal < 3 ? E.W - E.width(s.stack.piece) : 0;
  if (first) {
    const mid = E.width(s.stack.piece) >> 1, there = view.ui.ghost === view.ui.goal;
    if (down >= 0) guide.wave(null, there ? 'Super! Jetzt lass los.' : 'Zieh weiter bis zum gelben Streifen!');
    else guide.wave([view.ui.ghost + mid, view.ui.goal + mid], 'Leg den Finger hierhin. Zieh ihn zum gelben Streifen!');
  } else if (what && down < 0) guide.wave([], 'Tippe auf Drehen! Dann liegt es anders.', $('tools').querySelector('[data-tool=turn]'));
  else guide.wave();
}
function meetSticker(ids) {   // the first time a sticker does something
  const id = DAILY || save.game.replay ? undefined : ids.find(q => !progress().met.includes(q) && progress().cards.includes(q));
  if (!id) return false;
  save.game.log.push({ met: id }); store(save);
  guide.show(S(), [sticker(S(), card(id), cardText(id, levelOf(progress().cards, id)))], () => { rest(); $('board').focus({ preventScroll: true }); });
  return true;
}
function warn() {
  const steps = DAILY || locked() || E.bonus(S()) || opts.hush.includes('alarm') || thanked.has('alarm') ? [] : alarm(S());
  if (!steps.length) return;
  thanked.add('alarm');   // once per level
  guide.show(S(), steps, (spots, never) => { if (never) hush('alarm'); rest(); view.ui.hint = spots; $('board').focus({ preventScroll: true }); });
}
function point() {   // a helper that gets out of trouble stands out until the next move
  const [tool, text] = opts.rescue && S() && !E.bonus(S()) && rescue(S()) || [];
  for (const b of $('tools').children) b.classList.toggle('rescue', b.dataset.tool === tool?.id);
  return text;
}
function rest() {   // hint at a move after some idle seconds, the assistant marks a strong one right away
  clearTimeout(idle); teach();
  const text = point();
  if (text && !thanked.has('rescue')) { thanked.add('rescue'); say(text, 'rescue'); }   // in words only once per level
  if (S() && !E.bonus(S()) && E.owns(S(), 'ai')) view.ui.best = strong(S()).m;
  if (opts.hint < NEVER) idle = setTimeout(() => {
    if (locked() || S().mini || S().puzzle || lesson()) return;
    if (S().stack) {
      const best = E.bestDrop(S());
      if (best) { guide.wave(Array(2).fill(best.at + E.W + (E.width(S().stack.piece) >> 1))); say('Schau mal hier! Oder nimm einen anderen Platz.', 'hint'); }
      return;
    }
    const calm = S().heat >= FULL_SOON && pillows(S());
    guide.wave(view.ui.hint = calm || strong(S()).m);
    say(calm ? 'Viel Trubel! Nimm diese Kissen.' : 'Schau mal hier! Oder nimm etwas anderes.', 'hint');
  }, opts.hint * 1000);
}

// ---------- Input ----------
const mini = createMini(view, audio, say, after => {
  slot().run = { ...S(), mini: after, moves: S().moves + 1 }; store(save);
  view.show(S()); hud(S()); say(defaultTip(S()));
  if (E.bonusOver(S())) finish();
});
const NO_THREE = 'So werden es keine drei.';
const whyNot = (...two) => two.some(c => c?.t === E.STONE) ? 'Der Stein bleibt liegen.' : two.some(c => c?.lock) ? 'Der Korb ist zu. Eine Dreierreihe macht ihn auf.' : two.some(c => c?.t === E.OFF) ? 'Schnecken kommen als Letzte.' : NO_THREE;
async function trySwap(a, b) {
  if (S().puzzle && E.legal(S(), a, b)) return run(E.solveMove(S(), a, b));
  if (E.legal(S(), a, b)) return run(E.move(S(), a, b));
  if (E.canSlide(S(), a, b)) return run(E.slide(S(), a, b));
  busy = true; view.ui.sel = -1;
  await view.refuse(a, b);
  if (S().puzzle) say(S().puzzle.left ? whyNot(S().grid[a], S().grid[b]) : defaultTip(S()));
  else if (!opts.hush.includes('three')) {   // say why, or it looks as if the game did not listen
    const why = [a, b].some(i => E.blocked(S(), i)) ? 'Unter der Wolke will keiner tauschen.' : whyNot(S().grid[a], S().grid[b]);
    if (why !== NO_THREE) say(why);
    else { say('Nicht vergessen: immer drei Gleiche in eine Reihe!', 'three'); view.announce('Immer drei!'); }
  }
  busy = false;
  granted();
}
function tap(i) {
  if (tool) {
    if (E.canUse(S(), tool, i)) run(E.use(S(), tool, i)); else { audio.play('nope'); say('Das geht hier nicht.'); }
    return;
  }
  if (!S().grid[i]) { view.ui.sel = -1; return; }   // empty cell in a puzzle
  const { sel } = view.ui;
  if (sel < 0 && S().grid[i].t === E.STONE) { audio.play('nope'); return say(whyNot(S().grid[i])); }
  if (sel >= 0 && E.adjacent(sel, i)) trySwap(sel, i);
  else { view.ui.sel = sel === i ? -1 : i; audio.play('select'); }
}
function turnModule() {
  if (lesson() === 'tumble') return;   // one thing at a time
  learned('turn');
  slot().run = E.turnPiece(S()); store(save);
  if (view.ui.ghost >= 0) view.ui.ghost = Math.min(view.ui.ghost, E.W - E.width(S().stack.piece));
  view.show(S()); hud(S()); audio.play('select'); rest(); }
const aimAt = i => { const w = E.width(S().stack.piece), at = Math.max(0, Math.min(E.W - w, i % E.W - (w >> 1))); return Math.abs(at - view.ui.goal) < 2 && view.ui.goal >= 0 ? view.ui.goal : at; };   // close is good enough at first
function release() {
  if (view.ui.goal >= 0) {
    if (view.ui.ghost !== view.ui.goal) { down = -1; view.ui.ghost = -1; return teach(); }   // nothing falls, just try again
    learned('tumble'); view.ui.goal = -1;
  }
  if (E.canDrop(S(), view.ui.ghost)) { const at = view.ui.ghost; view.ui.ghost = -1; run(E.drop(S(), at)); } else audio.play('nope');
}
function showPuzzle() {   // after undo or restart
  store(save);
  view.ui.sel = -1; view.ui.hint = null;
  view.show(S()); hud(S()); say(defaultTip(S())); audio.play('swap');
}
function puzzleButton(id) {
  if (id === 'quit' && BOOK) {   // a skipped puzzle stays open
    const { n } = S().puzzle;
    if (n >= book().next) save.game.log.push({ skip: n });
    return openPuzzle(n + 1);
  }
  if (id === 'quit') return screen(`<h2>Aufhören?</h2><p>${save.game.replay ? 'Du kannst es später noch mal spielen.' : 'Dann geht es ohne Sticker weiter. Du verlierst kein Herz.'}</p><div class="bar"><button class="go" data-do="no">Weiter probieren</button><button data-do="yes">Aufhören</button></div>`, { no: close, yes: () => { close(); finish(); } });
  if (S().mini) { mini.button(S().mini, id); if (S()) hud(S()); return; }
  if (!S().puzzle.prev) return;
  slot().run = E[id](S());
  showPuzzle();
}
// Both helpers work once per level, so they ask first.
function askRewind() {
  const s = S(), n = taped(s), then = rewind(s).S, list = [['Trubel', Math.round(s.heat), Math.round(then.heat)], ...(s.boss ? [[s.boss.name, `${Math.floor((1 - s.boss.hp / s.boss.max) * 100)} %`, `${Math.floor((1 - then.boss.hp / then.boss.max) * 100)} %`]] : [])];
  audio.play('select');
  screen(`<h2>Krebs</h2><p>Der Krebs läuft ${n === 1 ? 'einen Zug' : `${n} Züge`} zurück. Das geht einmal pro Level.</p>
    <dl>${list.map(([k, a, b]) => `<dt>${k}</dt><dd>${a}, dann ${b}</dd>`).join('')}</dl><div class="bar"><button data-do="back">Nein</button><button class="go" data-do="ok">Ja, zurück!</button></div>`, { back: () => { close(); rest(); }, ok: () => { close(); run(rewind(S())); } });
}
function askAI() {
  const s = S(), idle = q => q.id === 'clean' && !mess(s).length;
  audio.play('select');
  select(`<h2>Was spielen wir?</h2>`, PROGRAMS.map(q => `<button data-do="take" data-id="${q.id}" ${idle(q) ? 'disabled' : ''}>${pic(programs[q.id])}<b>${q.name}</b><span>${q.text}</span>${idle(q) ? '<em>Hier ist schon alles sauber.</em>' : ''}</button>`).join(''), '<button data-do="back">Zurück</button>', id => { close(); run(program(S(), id)); }, () => { close(); rest(); });
}
function arm(id) {
  if (S()?.puzzle || S()?.mini) { if (!locked()) puzzleButton(id); return; }
  if (S()?.stack) { if (!locked() && id === 'turn') turnModule(); return; }
  const t = S() && toolsOf(S()).find(q => q.id === id);
  if (!t || locked() || !E.canUse(S(), { ...t, aim: false })) return;
  if (!usable(S(), t)) return;
  if (t === REWIND) return askRewind();
  if (t === AI) return askAI();
  if (t === E.ROBOT) return run(robotMove(S()));
  if (!t.aim) return run(E.use(S(), t));
  tool = tool === t ? null : t;
  view.ui.aim = !!tool; view.ui.sel = -1;
  hud(S()); say(tool ? `${toolText(S(), t)} Tippe ein Feld an.` : defaultTip(S())); audio.play('select');
}
$('board').addEventListener('pointerdown', e => {
  audio.start();
  if (locked()) return;
  rest(); view.ui.hint = null; view.ui.cursor = -1;
  down = view.cellAt(e);
  $('board').setPointerCapture(e.pointerId);
  if (S().stack) { if (down >= 0) view.ui.ghost = aimAt(down); teach(); return; }
  if (S().mini) { if (down >= 0) mini.tap(S().mini, down, view.ui.mark || e.button === 2); return; }
  if (down >= 0) tap(down);
});
$('board').addEventListener('pointermove', e => {
  if (down < 0 || locked() || tool) return;
  if (S().mini) return mini.drag(S().mini, down, e);
  const i = view.cellAt(e);
  if (S().stack) { if (i >= 0) view.ui.ghost = aimAt(i); if (view.ui.goal >= 0) teach(); return; }
  if (i >= 0 && i !== down && E.adjacent(down, i)) { const a = down; down = -1; trySwap(a, i); }
});
for (const t of ['pointerup', 'pointercancel']) $('board').addEventListener(t, e => {
  if (t === 'pointerup' && down >= 0 && !locked() && S().stack) release();
  if (down >= 0 && !locked() && S().mini) mini.drop(S().mini, e);
  down = -1;
});
$('board').addEventListener('contextmenu', e => { if (S()?.mini) e.preventDefault(); });   // right button: put a label on a sector
$('board').addEventListener('keydown', e => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -E.W, ArrowDown: E.W }[e.key];
  if (locked()) return;
  audio.start();
  if (S().stack) {
    const g = view.ui.ghost < 0 ? 2 : view.ui.ghost;
    if (step) e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') view.ui.ghost = Math.max(0, Math.min(E.W - E.width(S().stack.piece), g + step));
    else if (e.key === 'ArrowUp') turnModule();
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); release(); }
    return;
  }
  if (S().mini && !'123'.includes(e.key)) return mini.key(S().mini, e);
  if (step) {
    e.preventDefault();
    const c = Math.max(0, view.ui.cursor), n = c + step;
    view.ui.cursor = view.ui.cursor < 0 ? S().grid.findIndex(c => !c?.out) : S().grid[n]?.out ? c : n >= 0 && n < E.N && E.adjacent(c, n) ? n : c;
  } else if ((e.key === ' ' || e.key === 'Enter') && view.ui.cursor >= 0) { e.preventDefault(); view.ui.hint = null; rest(); tap(view.ui.cursor); }
  else if (toolsOf(S())['123456'.indexOf(e.key)]) arm(S().mini ? buttons(S().mini)['123'.indexOf(e.key)]?.[0] : S().puzzle ? PUZZLE['123'.indexOf(e.key)]?.[0] : toolsOf(S())['123456'.indexOf(e.key)].id);
});
$('tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) { audio.start(); arm(b.dataset.tool); } });
$('slots').addEventListener('click', () => { if (!pause()) hand(); });
for (const [id, art] of Object.entries(icons)) $(id).insertAdjacentHTML('afterbegin', pic(art));
$('help').addEventListener('click', () => {
  audio.start();
  if (locked()) return;
  view.ui.sel = -1;
  if (S().puzzle) return puzzleHelp(1);
  guide.show(S(), [advice(S())], spots => { view.ui.hint = spots.length ? spots : null; rest(); }, ['Alle Regeln', () => help(() => { close(); rest(); })]);
});
$('menu').addEventListener('click', () => { if (!busy && !guide.open && $('over').hidden) title(); });
document.querySelector('nav').addEventListener('click', e => {
  const b = e.target.closest('nav > button:not(#tune)');
  if (!b || !busy) return;
  e.stopPropagation(); wish = b; view.hurry();
}, true);
$('map').hidden = DAILY || BOOK;
$('map').addEventListener('click', openMap);
$('earned').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { noticeOver(); readAbout(b.dataset.id); } });
$('replay').addEventListener('click', e => { if (e.target.closest('button') && !pause()) backToGame(); });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea, select') && !$('over').contains(e.target)) openMap(); });

// ---------- Music on the board ----------
const player = $('player');
function tuner(open = true) {
  player.hidden = !open; $('tune').setAttribute('aria-expanded', open);
  if (open) player.innerHTML = `<b>${opts.music ? audio.title : 'Musik ist aus'}</b><button data-do="flip" aria-pressed="${opts.music}">${opts.music ? 'An' : 'Aus'}</button>
    <input type="range" min="0" max="100" step="5" value="${opts.musicVol}" aria-label="Wie laut die Musik ist"><button class="next" data-do="next">Nächstes Lied</button>`;
}
$('tune').addEventListener('click', () => { audio.start(); tuner(player.hidden); });
player.addEventListener('click', e => {
  const what = e.target.closest('button')?.dataset.do;
  if (!what) return;
  opts.music = what === 'next' || !opts.music;
  if (what === 'next') audio.next();
  audio.apply(); store(save); tuner();
  player.querySelector(`[data-do=${what}]`).focus();
});
player.addEventListener('input', e => {   // moving the slider also turns the music on
  opts.musicVol = +e.target.value; opts.music = true;
  audio.apply(); store(save);
  player.querySelector('b').textContent = audio.title;
  const b = player.querySelector('[data-do=flip]'); b.setAttribute('aria-pressed', true); b.textContent = 'An';
});
player.addEventListener('keydown', e => { if (e.key !== 'Escape') return e.stopPropagation(); tuner(false); $('tune').focus(); });
addEventListener('pointerdown', e => { if (!player.hidden && !e.target.closest('#player, #tune')) tuner(false); }, true);

// ---------- App ----------
const tapped = on => document.documentElement.classList.toggle('tap', on);
tapped(matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', () => tapped(true), true);
addEventListener('keydown', () => tapped(false), true);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if ($('over').querySelector('[data-do=code]')) title(); });
if (self === top && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works without offline mode */ });
// An installed game stays open in the background for days. Coming back to it looks for a new version, and every move is saved already.
{
  const stamp = () => fetch('./', { method: 'HEAD', cache: 'no-cache' }).then(r => r.headers.get('etag')).catch(() => null), first = stamp();
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return;
    const [was, now] = await Promise.all([first, stamp()]);
    if (was && now && was !== now && !busy && !duo.open && $('nap').hidden) location.reload();
  });
}

// ---------- God mode ----------
addEventListener('hashchange', () => { if ((location.hash === '#god') !== GOD || (location.hash === '#daily') !== DAILY || BOOK || location.hash.endsWith('puzzles')) location.reload(); });
if (GOD) {
  const { createGod } = await import('./god.js');
  const ready = fn => () => { if (!busy && S()) { guide.close(); close(); fn(S()); } };
  const game = {
    level: () => progress().level,
    jump: log => { if (busy) return; clearTimeout(later); guide.close(); save.game = { ...fresh(), log: log || save.game.log }; startLevel(); },
    map: () => { if (busy || derive(save.game.log).level < MAP_FROM) return; delete save.game.replay; banner(); clearTimeout(later); guide.close(); save.game.log = save.game.log.filter((e, i, l) => i <= l.findLastIndex(q => 'win' in q) || !('node' in e || e.crash || e.plug)); save.game.run = null; store(save); atlas.open(); },
    // The next level from here on that has such a node. The seed is tried until one is within reach.
    kind: kind => {
      if (busy) return;
      let n = Math.max(FORK_FROM, progress().level);
      while (single(n)) n++;
      let log = history(n, true, n);
      for (let seed = 1; ; seed++) {
        if (seed > 300) { do n++; while (single(n)); log = history(n, true, n); seed = 1; }   // never comes in this level
        const at = stepAt(seed, n).nodes.findIndex(q => q.kind === kind);
        if (at < 0 || nodeAt(seed, [...log, { node: at }], n).kind !== kind) continue;
        clearTimeout(later); guide.close(); save.game = { ...fresh(), seed, log: [...log, { node: at }] }; return startLevel();
      }
    },
    card: id => { const { log } = save.game; if (levelOf(derive(log).cards, id) < card(id).max) game.jump([...log, { card: id }]); },
    nap: () => nap.test,
    duo: mode => { screen('', {}); duo.start(mode, title); },
    alone: () => { if (duo.open) duo.leave(); },
    gift: () => {   // needs a board with animals
      nap.treat();
      if (!S() || E.bonus(S())) return game.jump(history(progress().level + (S() ? 1 : 0), true, save.game.seed));
      guide.close(); close(); rest();
    },
    change: fn => ready(s => { fn(s); store(save); hud(s); rest(); warn(); })(),
    win: ready(s => { s.goals = []; finish(); }),
    crash: ready(s => { s.heat = 100; finish(); }),
  };
  god = createGod($('god'), game);
}

// ---------- Back gesture ----------
// It presses the way out of whatever is on top. The start screen has none, so from there a second one leaves the game.
// Browsers only count an entry in the history after a tap, so every tap makes sure that there is one.
const HERE = location.hash, OUT = ['god=close', 'do=back', 'do=stop', 'do=menu', 'do=no', 'do=stay', 'do=done', 'do=skip', 'do=leave'];
const holdBack = () => { if (!window.history.state?.back) window.history.pushState({ back: true }, ''); };
addEventListener('click', e => {
  if (e.isTrusted) holdBack();
  const id = e.target.closest?.('#over:has(.logo) button')?.dataset.do;
  if (PLACES.includes(id)) stay(id);
}, true);
addEventListener('popstate', () => {
  if (location.hash !== HERE) return;   // another mode, the page loads again
  const top = [$('god'), $('nap'), $('duo'), $('over')].find(el => el && !el.hidden);
  if (!top && !player.hidden) { tuner(false); return holdBack(); }
  if (top === $('over') && top.querySelector('.logo')) return;
  const asks = top === $('duo') && top.querySelector('.out:not([hidden])');
  const way = !top ? $('menu') : asks || OUT.map(q => top.querySelector(`[data-${q}]:enabled:not([hidden])`)).find(Boolean);
  way?.click();
  if (location.hash === HERE) holdBack();
});

// ---------- Start ----------
{
  const p = progress(), s = S() || (BOOK ? make(book().next) : begin(save.game.seed, save.game.log, DAILY && { built: built(p) }, undefined, relief()));
  slots(); view.show(s); hud(s); say(defaultTip(s));
  audio.compose(isBoss(s.level) && !BOOK, s.level);
  banner(); title(); show(earn(), 900);
}
// Between: a menu is open, or a level has not begun.
const duo = createDuo({ audio, opts, never: NEVER });
function pair() {
  screen(`<h2>Zu zweit</h2><img class="big" src="${url(team())}" alt=""><p>Hol dir jemanden dazu! Legt das Handy flach zwischen euch.</p>
    <div class="cards pair"><button data-do="play" data-id="together">${pic(bossArt(1))}<b>Zusammen</b><span>Macht den Frechdachs froh! Er hat drei Wünsche.</span></button><button data-do="play" data-id="against">${pic(tiles[E.DISK])}<b>Gegeneinander</b><span>Jeder sammelt ein Tier. Wer ist zuerst fertig?</span></button></div>
    <div class="bar"><button data-do="back">Zurück</button></div>`, { back: title, play: mode => duo.start(mode, pair) });
}
const nap = createNap({ audio, home: title, busy: () => busy, between: () => !duo.open && !guide.open && (!$('over').hidden || !!S() && !S().moves), yawn: () => { if (!locked()) view.yawn(); }, purse: {
  art: { runner: headArt, charge: tiles[E.BAT], fix: heart },
  count: () => derive(save.game.log).stars,
  refused: (id, full) => refused(id, derive(save.game.log), full),
  earn: n => { const { log } = save.game, last = log.at(-1); if (last?.earn) last.earn += n; else log.push({ earn: n }); store(save); },
  buy: id => {
    const { log, run } = save.game;
    log.push({ fee: WARES[id].fee, ...(id !== 'runner' && { [id]: 1 }) });
    if (id === 'charge' && run) run.energy = Math.min(E.MAX_ENERGY, run.energy + CHARGE);   // a level that waits gets them at once
    store(save); if (S()) hud(S());
    title();
  },
}, gift: () => {   // bought with learning stars, or from the tasks between two levels
  const s = S(), free = DAILY || BOOK || locked() || E.bonus(s) ? [] : s.grid.flatMap((c, i) => c && E.plain(c) && !c.s ? [i] : []);
  if (!free.length) return false;
  s.grid[free[Math.floor(Math.random() * free.length)]].s = 'row';
  store(save); view.show(s); view.announce('Ein Flitzer!'); audio.play('made');
  return true;
} });
if (PLACES.includes(cameFrom)) $('over').querySelector(`[data-do=${cameFrom}]`)?.click();   // last, because the screens need everything above

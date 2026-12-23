// Two players at one screen: each has a small board of their own, the upper one is upside down, so they sit face to face. On a wide screen they sit side by side.
// against: who is first to collect their animal. together: both fill the wishes of one raccoon.
import { DISK, JOY, TAPE, adjacent, legal, move, moves } from './engine.js';
import { build } from './levels.js';
import { createView } from './view.js';
import { NAME, boss as bossArt, tiles, url } from './sprites.js';
import { shuffled } from './quiz.js';

export const NEED = 30, MORE = 6, WISHES = 3, WISH = 24;   // tiles to collect, more for each round won ahead of the other, wishes of the raccoon, tiles for one wish
export const goals = lead => [0, 1].map(k => NEED + MORE * Math.max(0, k ? -lead : lead));   // lead: rounds won by the first player minus those of the second. So everybody wins now and then

export function createDuo({ audio, opts, never }) {
  const box = document.createElement('section'), upright = matchMedia('(orientation: portrait)');
  box.id = 'duo'; box.hidden = true;
  box.innerHTML = [1, 0].map(k => `<div class="half" data-k="${k}"><div class="aim"></div><div class="field"><canvas role="img" aria-label="Spielfeld ${k + 1}"></canvas></div><div class="say" hidden></div></div>`).join('<button class="out" aria-label="Aufhören">Aufhören</button>');
  document.body.append(box);
  const $ = (k, what) => box.querySelector(`[data-k="${k}"] ${what}`);
  let game = null, lead = 0, back, story;   // back(finished): what comes afterwards. story: part of the way through the levels, { face } of the raccoon there
  // game: { mode, face, wants: [animal of each player], left: [how many each still needs], wish, ready, over }

  const sides = [0, 1].map(k => {
    const canvas = $(k, 'canvas'), side = { S: null, busy: false, idle: 0 }, flip = () => k === 1 && upright.matches;
    const view = side.view = createView(canvas, audio, opts, () => box.hidden || !side.S, { flip, counted: t => game && t === game.wants[k] ? `#duo [data-k="${k}"] .aim .want` : '' });
    side.rest = () => { clearTimeout(side.idle); view.ui.hint = null; if (opts.hint < never) side.idle = setTimeout(() => { if (free()) view.ui.hint = moves(side.S)[0]; }, opts.hint * 1000); };
    const free = () => game && game.ready.size === 2 && !game.over && !side.busy;
    async function swap(a, b) {
      const now = game;
      side.busy = true; view.ui.sel = -1; view.ui.hint = null; clearTimeout(side.idle);
      if (legal(side.S, a, b)) {
        const { S, steps } = move(side.S, a, b);
        side.S = S;
        await view.play(steps, q => { if (q.k === 'clear' && game === now) count(k, q.gone); });
      } else { await view.refuse(a, b); view.announce('Immer drei!'); }
      side.busy = false;
      if (game === now) side.rest();
    }
    let down = -1;
    canvas.onpointerdown = e => {
      audio.start();
      if (!free()) return;
      side.rest();
      const i = down = view.cellAt(e), { sel } = view.ui;
      canvas.setPointerCapture(e.pointerId);
      if (i < 0) return;
      if (sel >= 0 && adjacent(sel, i)) { down = -1; swap(sel, i); } else { view.ui.sel = sel === i ? -1 : i; audio.play('select'); }
    };
    canvas.onpointermove = e => { const i = down < 0 || !free() ? -1 : view.cellAt(e); if (i >= 0 && adjacent(down, i)) { const a = down; down = -1; swap(a, i); } };
    canvas.onpointerup = canvas.onpointercancel = () => { down = -1; };
    return side;
  });

  const pic = (art, more = '') => `<img src="${url(art)}" alt="" ${more}>`;
  function aim(k) {
    const { mode, wants, left, all, wish, face } = game, together = mode === 'together', done = together ? (wish * WISH + WISH - left[k]) / (WISHES * WISH) : 1 - left[k] / all[k];
    $(k, '.aim').innerHTML = `${together ? pic(bossArt(face)) : ''}${pic(tiles[wants[k]], 'class="want"')}<b>${left[k]}</b><i class="life"><i style="width:${100 * done}%"></i></i>`;
  }
  function count(k, gone) {
    if (game.over) return;
    const n = gone.filter(g => g.t === game.wants[k]).length, both = game.mode === 'together' ? [0, 1] : [k];
    if (!n) return;
    for (const q of both) game.left[q] = Math.max(0, game.left[q] - n);
    if (game.left[k] === 0 && game.mode === 'together' && game.wish + 1 < WISHES) {
      game.wish++; game.left = [WISH, WISH];
      game.wants = Array(2).fill(game.order[game.wish]);
      audio.play('made');
      for (const { view } of sides) view.announce(`Jetzt ${NAME[game.wants[0]]}!`);
    }
    both.forEach(aim);
    if (game.left[k] === 0) end(k);
  }
  const tell = (k, html, act) => { const el = $(k, '.say'); el.innerHTML = html; el.hidden = !html; el.onclick = e => { const b = e.target.closest('button'); if (b) { audio.start(); act(b.dataset.do, b); } }; };
  function end(k) {
    const now = game, together = game.mode === 'together';
    game.over = true;
    if (!together) lead += k ? -1 : 1;
    for (const { idle, view } of sides) { clearTimeout(idle); view.ui.hint = null; view.ui.sel = -1; }
    setTimeout(() => {
      if (game !== now) return;
      audio.play('win');
      for (const q of [0, 1]) tell(q, `<h2>${together ? 'Er lacht! Ihr seid ein tolles Team!' : q === k ? 'Du hast gewonnen!' : 'Fast! Toll gespielt!'}</h2>${together ? '' : `<p>${q === k ? story ? 'Das war ein tolles Rennen!' : 'Beim nächsten Mal sammelst du ein paar mehr.' : story ? 'Danke fürs Mitspielen!' : 'Magst du noch eine Runde?'}</p>`}<button class="go" data-do="again">${story ? 'Weiter' : 'Noch mal!'}</button>`, () => story ? leave(true) : start(now.mode));
    }, 1100);
  }
  function start(mode) {
    box.querySelector('.out').hidden = false;
    const order = shuffled([DISK, TAPE, JOY]), together = mode === 'together', all = together ? [WISH, WISH] : goals(lead);
    game = { mode, order, wants: together ? Array(2).fill(order[0]) : order.slice(0, 2), all, left: [...all], wish: 0, face: story?.face ?? Math.floor(Math.random() * 2 ** 29), ready: new Set(), over: false };
    const now = game;
    sides.forEach((side, k) => {
      side.S = { ...build(4, Math.floor(Math.random() * 2 ** 30), []), goals: [{ k: 'collect', t: null, have: 0, need: Infinity }] };   // counting is done here, so the board itself never ends
      side.busy = false; side.view.ui.sel = -1; side.view.show(side.S); aim(k);
      tell(k, `<h2>${together ? 'Der Frechdachs hat drei Wünsche!' : `Sammle ${all[k]} ${NAME[game.wants[k]]}!`}</h2><p>${together ? `Sammelt zusammen! Zuerst will er ${NAME[game.wants[k]]}.` : 'Wer ist zuerst fertig?'}</p><button class="go" data-do="ready">Ich bin bereit!</button>`, () => {
        now.ready.add(k); audio.play('select');
        if (now.ready.size === 2) { [0, 1].forEach(q => tell(q, '')); sides.forEach(q => q.rest()); } else tell(k, '<h2>Gleich geht es los!</h2>');
      });
    });
  }
  function leave(finished = false) { game = null; box.hidden = true; for (const side of sides) clearTimeout(side.idle); back(finished); }
  box.querySelector('.out').onclick = () => {   // a finger may slip, so ask first
    box.querySelector('.out').hidden = true;   // both halves ask now, the button would only ask again
    const now = game, held = [0, 1].map(k => { const el = $(k, '.say'); return [el.hidden ? '' : el.innerHTML, el.onclick]; });
    for (const k of [0, 1]) tell(k, '<h2>Aufhören?</h2><button class="go" data-do="stay">Weiter spielen</button><button data-do="leave">Aufhören</button>', what => {
      if (what === 'leave') return leave();
      box.querySelector('.out').hidden = false;
      held.forEach(([html, act], q) => { tell(q, html, () => {}); $(q, '.say').onclick = act; });
      if (game === now && now.ready.size === 2 && !now.over) sides.forEach(q => q.rest());
    });
  };
  return { get open() { return !box.hidden; }, leave, start(mode, then, way) { back = then; story = way; box.hidden = false; start(mode); } };
}

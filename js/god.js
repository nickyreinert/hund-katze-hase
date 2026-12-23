// God mode for testing. Open the game with #god at the end of the address. Uses its own saved game, never the real one.
import { GAMES } from './learn.js';
import { FROM, MAX_ENERGY } from './engine.js';
import { history } from './progress.js';
import { STAGES, part } from './workshop.js';
import { FULL } from './ai.js';
import { REWIND_FROM } from './rewind.js';
import { TRAINER_FROM } from './trainer.js';
import { KINDS } from './map.js';
import { CARDS } from './cards.js';

const LABEL = { rewind: 'Krebs', attic: 'Baumhöhle mit Wunschstein', special: 'Besondere Tiere', cards: 'Erster Sticker', heat: 'Trubel und Kissen', bonus: 'Purzelspiel', tools: 'Helfer', boss: 'Erster Frechdachs', mouse: 'Hüpfkaninchen', modem: 'Miaukatze', printer: 'Buddler', monitor: 'Schlafmütze', tee: 'Ball', pager: 'Lauschkaninchen', stamp: 'Putzkatze', laser: 'Futternapf', ram: 'Bauhund', sector: 'Pfützen', side: 'Wind', virus: 'Kletten', workshop: 'Bauplatz', lock: 'Körbe', puzzle: 'Rätsel', defrag: 'Dackelsalat', scan: 'Maulwürfe', chain: 'Kartenkette', depth: 'Versteckspiel', flip: 'Wind dreht sich', cable: 'Leine', hot: 'Ameisen', mail: 'Küken', trial: 'Windrad', popup: 'Regenwolken', isdn: 'Wippe', twin: 'Zwei Schleifen', pipe: 'Kaninchenbau', finale: 'Rabatz, der letzte Frechdachs' };

// Every way through the workshop, one stage longer each time. The two boards lead to two versions of all later stages.
const WAYS = [0, 1].flatMap(v => STAGES.map((_, i) => STAGES.slice(0, i + 1).map(q => (q[v] || q[0]).id).join())).filter((w, i, all) => all.indexOf(w) === i);
const wayName = w => { const ids = w.split(','); return part(ids.at(-1)).name + (ids.includes('pocket') && ids.at(-1) !== 'pocket' ? ' (mit Baumhaus)' : ''); };

// game: { level(), jump(log), change(fn), win(), crash(), map(), kind(k), card(id), nap(), gift(), duo(mode), alone() } supplied by main.js
// The panel lies above everything. A button at the top opens it, every action closes it.
export function createGod(box, game) {
  const pick = (id, name, list) => `<div class="row"><label for="god-${id}">${name}</label><select id="god-${id}"><option value="">Wähle</option>${list.map(([v, text]) => `<option value="${v}">${text}</option>`).join('')}</select></div>`;
  const buttons = list => `<div class="row">${Object.entries(list).map(([k, name]) => `<button data-god="${k}">${name}</button>`).join('')}</div>`;
  box.innerHTML = `<h2>Testmodus</h2><p>Eigener Spielstand. Das echte Spiel bleibt, wie es ist.</p>
    <h3>Level</h3>
    <div class="row"><label for="god-level">Level</label><input id="god-level" type="number" min="1" max="999" inputmode="numeric"><button data-god="go">Los</button><button data-god="prev">−1</button><button data-god="next">+1</button></div>
    ${pick('from', 'Neues', Object.entries({ ...FROM, rewind: REWIND_FROM, attic: TRAINER_FROM }).sort((a, b) => a[1] - b[1]).map(([k, n]) => [n, `${n}: ${LABEL[k]}`]))}
    ${pick('kind', 'Ort', Object.entries(KINDS).map(([k, { name }]) => [k, name]))}
    ${pick('stage', 'Bauplatz', WAYS.map(w => [w, wayName(w)]))}
    ${pick('card', 'Sticker', CARDS.map(c => [c.id, `${c.name}: ${c.text(1)}`]))}
    <div class="row"><label><input id="god-cards" type="checkbox" checked> Passende Sticker</label><label><input id="god-safe" type="checkbox"> Nie Pause</label></div>
    ${buttons({ win: 'Gewinnen', crash: 'Pause', again: 'Neues Feld', energy: 'Alle Helfer voll', cool: 'Trubel 0', hot: 'Trubel 90', map: 'Karte', book: 'Alle Rätsel' })}
    <h3>Nickerchen</h3>
    ${buttons({ dusk: 'Abendlicht', sleep: 'Einschlafen', dark: 'Abends dunkel', early: 'Zu früh', wake: 'Aufwachen' })}
    <h3>Lernen und bewegen</h3>
    ${buttons({ ...GAMES, walk: 'Gassi gehen', hunt: 'Farben suchen', gift: 'Flitzer aufs Feld' })}
    <h3>Zu zweit</h3>
    ${buttons({ together: 'Zusammen', against: 'Gegeneinander' })}
    ${buttons({ close: 'Schließen', leave: 'Testmodus verlassen' })}`;
  const open = document.createElement('button');
  open.id = 'god-open'; open.textContent = 'Test';
  open.addEventListener('click', () => { box.hidden = !box.hidden; $('god-level').value = game.level(); });
  document.body.append(open);
  const $ = id => document.getElementById(id);
  const jump = n => game.jump([...history(Math.max(1, Math.min(999, Math.floor(n) || 1)), $('god-cards').checked, Math.floor(Math.random() * 2 ** 31)), ...$('god-stage').value.split(',').filter(Boolean).map(id => ({ build: id }))]);
  const act = {
    go: () => jump($('god-level').value),
    prev: () => jump(game.level() - 1),
    next: () => jump(game.level() + 1),
    win: game.win,
    crash: game.crash,
    map: game.map,
    again: () => game.jump(null),
    energy: () => game.change(s => { s.energy = MAX_ENERGY; s.chips = Math.max(s.chips || 0, FULL); s.robot = s.mind = s.rewound = 0; }),
    cool: () => game.change(s => { s.heat = 0; }),
    hot: () => game.change(s => { s.heat = 90; }),
    book: () => { location.hash = 'god-puzzles'; },
    together: () => game.duo('together'), against: () => game.duo('against'),
    gift: game.gift,
    leave: () => { location.hash = ''; },
  };
  const study = kind => () => game.nap().study(Array(kind === 'write' ? 8 : 5).fill(kind));   // 8: every word once
  const run = fn => { box.hidden = true; game.nap().quit(); game.alone(); fn(); };
  box.addEventListener('click', e => {
    const id = e.target.closest('[data-god]')?.dataset.god;
    if (id === 'close') box.hidden = true;
    else if (id) run(act[id] || game.nap()[id] || study(id));
  });
  $('god-level').addEventListener('keydown', e => { if (e.key === 'Enter') run(act.go); });
  $('god-from').addEventListener('change', e => { const n = e.target.value; if (n) run(() => jump(n)); e.target.value = ''; });
  $('god-kind').addEventListener('change', e => { const k = e.target.value; if (k) run(() => game.kind(k)); e.target.value = ''; });
  $('god-stage').addEventListener('change', () => run(() => jump(Math.max(FROM.workshop, game.level()))));   // new board with that stage
  $('god-card').addEventListener('change', e => { const id = e.target.value; if (id) run(() => game.card(id)); e.target.value = ''; });
  return { get safe() { return $('god-safe').checked; } };
}

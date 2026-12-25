// Time limit for parents: after a while of play the animals get tired and take a nap. Off until a parent sets it.
// One record for all modes, also the level of the day and the puzzle book: { limit, rest, tasks, played, seen, from, gift, camera, early, late, up }. gift: runners to put on the next boards. Everything else is derived from it.
import { atto, team, headArt, tiles, url } from './sprites.js';
import { DISK } from './engine.js';
import { lessons, AMOUNT, GAMES, mixed } from './learn.js';
import { walk, canWalk, STEPS } from './walk.js';
import { hunt, canHunt, FINDS } from './hunt.js';
import { GOD } from './progress.js';
import { WARES } from './map.js';

const KEY = globalThis.location?.hash?.startsWith('#god') ? 'pfotentrubel.god-nap' : 'pfotentrubel.nap', MIN = 60000;
export const LIMITS = [0, 10, 15, 20, 30], RESTS = [5, 10, 30, 60, 120, 240, 480, 0], TASKS = [0, 10, 20, 100, 1000], EARLY = [0, 6, 7, 8, 9], LATE = [0, 18, 19, 20, 21];   // minutes. limit 0: off, rest 0: until the next morning. tasks: highest number in sums, 0: no tasks. early, late: hours between which the animals are awake, 0: any time
export const DUSK = 2 * MIN, EXTRA = 3 * MIN, MORNING = 6, DIM = 5 * MIN;   // evening light before the nap, time to finish a level after the limit, hour of waking up, evening light before the night
const STOP = 3;   // tasks between two levels
const GIFTS = 3;   // runners that may wait
const IDLE = MIN;   // without a tap for so long nobody plays

export const FRESH = { limit: 0, rest: 10, tasks: 20, played: 0, seen: 0, from: 0, gift: 0, camera: 0, early: 0, late: 0, up: 0 };   // camera: off until a parent allows it. up: a parent woke them, no night until then
export function wakesAt(from, rest) {
  if (rest) return from + rest * MIN;
  const d = new Date(from);
  if (d.getHours() >= MORNING) d.setDate(d.getDate() + 1);
  return d.setHours(MORNING, 0, 0, 0);
}
export const asleep = (n, now) => !!n.limit && !!n.from && now < wakesAt(n.from, n.rest);
const at = (now, hour, day = 0) => { const d = new Date(now); d.setDate(d.getDate() + day); return d.setHours(hour, 0, 0, 0); };
// The night by the clock: { why, from, to }, or undefined by day. between: as below, a level may be finished in the evening.
export function night(n, now, between = true) {
  const early = n.early || (n.late ? MORNING : 0);
  if (now < n.up) return;
  if (early && now < at(now, early)) return { why: 'early', from: at(now, n.late || 20, -1), to: at(now, early) };
  if (n.late && now >= at(now, n.late) + (between ? 0 : EXTRA)) return { why: 'dark', from: at(now, n.late), to: at(now, early, 1) };
}
// Night or nap, whatever keeps them asleep now.
export const sleeping = (n, now, between) => night(n, now, between) || (asleep(n, now) ? { why: 'nap', from: n.from, to: wakesAt(n.from, n.rest) } : undefined);
export const dusk = (n, now = 0) => Math.max(0, Math.min(1, Math.max(n.limit ? (n.played - n.limit * MIN) / DUSK + 1 : 0, n.late && now >= n.up ? (now - at(now, n.late)) / DIM + 1 : 0)));   // 0 day, 1 evening
export const tired = (n, between) => !!n.limit && n.played >= n.limit * MIN + (between ? 0 : EXTRA);   // between: no level is interrupted
// dt milliseconds of play. A break as long as a nap counts as one.
export const spend = (n, now, dt) => ({ ...n, ...(n.seen && now >= wakesAt(n.seen, n.rest) && { played: 0 }), seen: now, played: (n.seen && now >= wakesAt(n.seen, n.rest) ? 0 : n.played) + dt });
export const lieDown = (n, now) => ({ ...n, played: 0, seen: now, from: now });
export const given = n => ({ ...n, gift: Math.min(GIFTS, Number(n.gift) + 1) });   // a runner more. Older records say true or false

// home: opens the start screen, busy: tiles are moving, between: nothing would be interrupted now, yawn: one animal on the board yawns, gift: puts a runner on the board, false when there is no board for it now. purse: the learning stars, { count(), earn(n), refused(id, full), buy(id), art }.
export function createNap({ audio, busy, between, yawn, gift, purse, home }) {
  let memory = FRESH, last = Date.now(), touched = last, yawned = 0, shift = 0;   // memory: stands in when the browser does not store anything. shift: the test mode moves the clock
  const clock = () => Date.now() + shift;
  const read = () => { try { return { ...FRESH, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return memory; } };
  const write = n => { memory = n; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* memory has it */ } };
  const box = document.createElement('section'), light = document.createElement('div');
  box.id = 'nap'; box.hidden = true; light.id = 'dusk';
  document.body.append(light, box);
  const others = () => [...document.body.children].filter(el => el !== box && el !== light && !el.id.startsWith('god'));

  function show(look, html, handlers) {
    box.className = look; box.innerHTML = html; box.hidden = false;
    for (const el of others()) el.inert = true;
    box.onclick = e => { const b = e.target.closest('button'); if (b) handlers[b.dataset.do]?.(b.dataset.id); };
    box.onsubmit = e => { e.preventDefault(); handlers.submit(); };
    box.querySelector('input, .go')?.focus({ preventScroll: true });
  }
  function close() { box.hidden = true; for (const el of others()) el.inert = false; }
  const bed = (mood, title, text) => `<i class="moon"></i><h2>${title}</h2><img class="friends" src="${url(team(mood))}" alt="Eine Katze, ein Hund und ein Kaninchen"><p class="bello"><i style="background-image:url(${url(atto)})"></i>${text}</p>`;
  function sleep() {
    const { why, to } = sleeping(read(), clock()), hour = new Date(to).getHours();
    const [title, text] = {
      nap: ['Alle machen ein Nickerchen', read().rest ? 'Wir sind müde. Spiel du doch mal ohne uns weiter!' : 'Wir sind müde. Gute Nacht! Bis morgen!'],
      dark: ['Draußen ist es dunkel', `Wir sehen den Ball nicht mehr. Gute Nacht! Bis morgen um ${hour} Uhr!`],
      early: ['Pst! Alle schlafen noch', `Kuschle dich noch mal ein! Um ${hour} Uhr wachen wir auf.`],
    }[why];
    show('night', `${bed(1, title, text)}<button class="quiet" data-do="parents">Für Eltern</button>`, { parents: () => parents(awake) });
    box.dataset.why = why;
    moon();
  }
  const moon = () => { const { from, to } = sleeping(read(), clock()); box.style.setProperty('--way', Math.min(1, Math.max(0, (clock() - from) / (to - from)))); };
  function wake() {
    show('day', `${bed(0, 'Alle sind wieder wach!', 'Wuff! Schön, dass du da bist.')}<button class="go" data-do="go">Weiter</button>`, { go: () => { close(); audio.start(); audio.scene(); audio.play('made'); } });
  }

  const bello = text => `<p class="bello"><i style="background-image:url(${url(atto)})"></i>${text}</p>`;
  function goToBed() { write(lieDown(read(), clock())); audio.scene('musik-traum'); audio.play('spray'); sleep(); }
  const study = (stop, done, order, star) => lessons({ show, box, audio, max: read().tasks || 20, stop, done, order, star });
  function thanks(text, then, art = '') {
    audio.play('win');
    show('ask', `<h2>Super gemacht!</h2>${art || `<img class="friends" src="${url(team(0))}" alt="">`}${bello(text)}<button class="go" data-do="go">Weiter</button>`, { go: then });
  }
  // A stop between two levels: a few tasks for a runner. False when the parents do not want tasks.
  function school(then) {
    if (!read().tasks) return false;
    show('ask', `<h2>Bello braucht dich!</h2><img class="friends" src="${url(team(0))}" alt="Eine Katze, ein Hund und ein Kaninchen">${bello(`Hilfst du mir bei ${STOP} Aufgaben? Dann schenke ich dir einen Flitzer!`)}<button class="go" data-do="go">Ja, ich helfe!</button><button data-do="skip">Nicht jetzt</button>`, {
      skip: () => { close(); then(); },
      go: () => study(() => { close(); then(); }, () => { write(given(read())); thanks('Danke! Im nächsten Level wartet ein Flitzer auf dich.', () => { close(); then(); }, `<img class="prize" src="${url(headArt)}" alt="">`); }, mixed(STOP)),
    });
    return true;
  }
  const counted = n => `${n} ${n === 1 ? 'Lernstern' : 'Lernsterne'}`;
  function games() {   // the time to play stands still in here, like on every screen of this box
    const list = Object.entries(GAMES).filter(([id]) => id !== 'turn' || canWalk());
    show('ask', `<h2>Lernspiele</h2><p>Du hast <b>${counted(purse.count())}</b>.</p><div class="games"><button data-do="shop">Sterne eintauschen</button>${list.map(([id, name]) => `<button data-do="play" data-id="${id}">${name}</button>`).join('')}${canWalk() ? '<button data-do="walk">Gassi gehen</button>' : ''}${read().camera && canHunt() ? '<button data-do="hunt">Farben suchen</button>' : ''}<button class="go" data-do="play" data-id="">Gemischt</button></div><button class="stop" data-do="back">Zurück</button>`,
      { back: () => { close(); home(); }, shop, walk: () => stroll(games, true), hunt: () => search(games, true), play: id => study(games, () => thanks(`Alles geschafft! Du hast jetzt ${counted(purse.count())}.`, games), id ? Array(AMOUNT).fill(id) : undefined, () => purse.earn(1)) });   // each task counts at once, so stopping loses nothing
  }
  function shop() {
    const has = purse.count(), full = Number(read().gift) >= GIFTS;
    show('ask', `<h2>Eintauschen</h2><p>Du hast <b>${counted(has)}</b>. Jede richtige Aufgabe bringt einen.</p><div class="wares">${Object.entries(WARES).map(([id, { fee, name, text }]) => { const no = purse.refused(id, full); return `<button data-do="buy" data-id="${id}" ${no || has < fee ? 'disabled' : ''}><img src="${url(purse.art[id])}" alt=""><b>${name}</b><span>${no || text}</span><em>${counted(fee)}</em></button>`; }).join('')}</div><button data-do="back">Zurück</button>`,
      { back: games, buy: id => { purse.buy(id); if (id === 'runner') write(given(read())); audio.play('card'); shop(); } });
  }
  const awake = () => sleeping(read(), clock()) ? sleep() : wake();
  function reward(back, real, stars) {
    if (real) purse.earn(stars);
    thanks(real ? `Das war schön! Du hast jetzt ${counted(purse.count())}.` : 'Das war schön!', back);
  }
  const sorry = (title, text, back) => show('ask', `<h2>${title}</h2>${bello(text)}<button class="go" data-do="back">Zurück</button>`, { back });
  // No room to walk or nothing to look for, on a train for example: other tasks instead, for as many stars.
  const instead = (back, real, stars) => study(back, () => thanks(real ? `Alles geschafft! Du hast jetzt ${counted(purse.count())}.` : 'Alle Aufgaben sind geschafft!', back), mixed(stars), real ? () => purse.earn(1) : undefined);
  const search = (back, real) => hunt({ show: (html, handlers) => show('ask hunt', html, handlers), box, audio, bello, stop: back, swap: () => instead(back, real, FINDS), done: () => reward(back, real, FINDS), fail: () => box.querySelector('.lens') && sorry('Farben suchen', 'Hier darf ich leider nicht durch die Kamera schauen.', back) });
  // A walk: real steps for as many stars as a round of tasks. The screen is black while the child walks, so there is nothing to look at. It comes back when the child stands still.
  function stroll(back, real) {
    show('ask walk', `<h2>Gassi gehen</h2><div class="way"><img src="${url(tiles[DISK])}" alt=""></div><p class="big" role="status"><b>0</b> von ${STEPS} Schritten</p>${bello('Geh langsam mit mir spazieren! Lass das Handy an und steck es ein. Ich belle, wenn wir da sind.')}<p class="dark"></p><div class="row"><button data-do="swap">Geht gerade nicht</button><button data-do="back">Zurück</button></div>`, { back: () => { end(); back(); }, swap: () => { end(); instead(back, real, AMOUNT); } });
    let still, warned = 0;
    const end = () => { clearTimeout(still); stop(); };
    const stop = walk((n, fast) => {
      if (!box.querySelector('.way')) return end();
      box.classList.add('pocket');
      clearTimeout(still); still = setTimeout(() => box.classList.remove('pocket'), 3000);
      box.querySelector('.dark').textContent = fast ? 'Langsam! Beim Rennen zähle ich nicht.' : 'Schau nach vorn! Zum Gucken bleib stehen.';
      if (fast && clock() - warned > 2500) { warned = clock(); audio.play('nope'); }
      if (Math.floor(n / 10) > Math.floor(+box.querySelector('b').textContent / 10)) audio.play('tick', { size: 8 });
      box.querySelector('b').textContent = Math.min(STEPS, n);
      box.style.setProperty('--walk', Math.min(1, n / STEPS));
      if (n < STEPS) return;
      end();
      reward(back, real, AMOUNT);
    }, () => box.querySelector('.way') && sorry('Gassi gehen', 'Hier kann ich deine Schritte leider nicht zählen.', back));
    box.style.setProperty('--walk', 0);
  }

  // A sum keeps small children out of the settings.
  function parents(back, wrong) {
    const a = 12 + Math.floor(Math.random() * 8), b = 3 + Math.floor(Math.random() * 7);
    show('sheet', `<h2>Für Eltern</h2><p>${wrong ? 'Das stimmt nicht. Neue Aufgabe:' : 'Bitte kurz rechnen:'}</p><form><label for="sum">${a} × ${b} =</label><input id="sum" inputmode="numeric" autocomplete="off" maxlength="4"><button class="go">Prüfen</button></form><button data-do="back">Zurück</button>`,
      { back, submit: () => +box.querySelector('#sum').value === a * b ? setUp(back) : parents(back, true) });
  }
  function setUp(back) {
    const n = read(), name = (id, v) => id === 'camera' && v ? 'An' : !v ? id === 'rest' ? 'Bis morgen' : 'Aus' : id === 'early' || id === 'late' ? `${v} Uhr` : id !== 'rest' ? v : v < 60 ? `${v} Min.` : `${v / 60} Std.`;
    const row = (id, list, title) => `<div class="row" role="group" aria-label="${title}">${list.map(v => `<button data-do="${id}" data-id="${v}" aria-pressed="${n[id] === v}">${name(id, v)}</button>`).join('')}</div>`;
    const set = change => { write({ ...n, ...change, played: 0, from: asleep(n, clock()) ? n.from : 0 }); setUp(back); };   // counts from now on. A nap that is over must not come back when naps get longer
    show('sheet', `<h2>Zeit für ein Nickerchen</h2><p>Nach der Spielzeit werden die Tiere müde. Das Level darf noch fertig werden, höchstens ${EXTRA / MIN} Minuten lang.</p>
      <h3>Spielzeit in Minuten</h3>${row('limit', LIMITS, 'Spielzeit')}${n.limit ? `<h3>So lange schlafen sie</h3>${row('rest', RESTS, 'Nickerchen')}` : ''}
      <h3>Morgens wach ab</h3>${row('early', EARLY, 'Morgens wach ab')}<h3>Abends wach bis</h3>${row('late', LATE, 'Abends wach bis')}<p>Kurz vorher wird es langsam dunkel.</p>
      <h3>Aufgaben: Rechnen bis</h3>${row('tasks', TASKS, 'Aufgaben')}<p>Ab 100 auch mit Malnehmen und Teilen.</p>
      ${canHunt() ? `<h3>Kamera für die Farbensuche</h3>${row('camera', [0, 1], 'Kamera')}<p>Das Bild bleibt auf diesem Gerät. Es wird nicht gespeichert.</p>` : ''}
      <h3>Ausprobieren</h3><div class="row"><button data-do="study">Aufgaben</button>${canWalk() ? '<button data-do="walk">Gassi gehen</button>' : ''}${n.camera && canHunt() ? '<button data-do="hunt">Farben suchen</button>' : ''}${GOD ? '' : '<button data-do="god">Testmodus</button>'}</div>
      ${sleeping(n, clock()) ? '<button data-do="wake">Jetzt aufwecken</button>' : ''}<button class="go" data-do="done">Fertig</button>`,
    { limit: v => set({ limit: +v }), rest: v => set({ rest: +v }), early: v => set({ early: +v }), late: v => set({ late: +v }), tasks: v => set({ tasks: +v }), study: () => study(() => setUp(back), () => thanks('Alle Aufgaben sind geschafft!', () => setUp(back))), walk: () => stroll(() => setUp(back)), camera: v => { write({ ...n, camera: +v }); setUp(back); }, hunt: () => search(() => setUp(back)), god: () => { location.hash = 'god'; }, wake: () => { write({ ...read(), from: 0, up: night(read(), clock())?.to || 0 }); wake(); }, done: () => sleeping(read(), clock()) ? sleep() : back === awake ? wake() : back() });
  }

  function tick() {
    const now = clock(), dt = Math.max(0, Math.min(2000, now - last)), n = read(), open = !box.hidden, bed = open && box.className === 'night', rest = sleeping(n, now, bed || between());
    last = now;
    light.style.opacity = rest ? 0 : dusk(n, now) * 0.5;
    if (rest && open) { if (bed) box.dataset.why === rest.why ? moon() : sleep(); return; }
    if (rest) { if (busy()) return; if (rest.why !== 'nap') audio.scene('musik-traum'); return sleep(); }
    if (bed) return wake();
    if (!open && n.gift && !busy() && gift()) return write({ ...n, gift: Number(n.gift) - 1 });
    if (open || !(n.limit || n.late) || document.hidden || now - touched > IDLE) return;
    const next = spend(n, now, dt), quiet = !busy();
    if (quiet && tired(next, between())) { write(next); return goToBed(); }
    write(next);
    if (quiet && dusk(next, now) > 0 && now - yawned > 15000) { yawned = now; yawn(); }
  }
  for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { touched = clock(); }, true);
  setInterval(tick, 1000); tick();
  const set = change => write({ ...read(), limit: read().limit || LIMITS[1], from: 0, ...change });
  const test = {   // for god mode
    quit: () => { shift = 0; if (box.hidden) return; write({ ...read(), limit: 0, seen: 0, from: 0, early: 0, late: 0 }); box.innerHTML = ''; close(); },
    dusk: () => set({ played: (read().limit || LIMITS[1]) * MIN - DUSK / 4, seen: clock() }),
    sleep: () => { set({}); goToBed(); },
    dark: () => { shift = at(Date.now(), 22) - Date.now(); write({ ...read(), late: read().late || 20, up: 0 }); sleep(); },   // as if it was that late
    early: () => { shift = at(Date.now(), 5) - Date.now(); write({ ...read(), early: read().early || MORNING, up: 0 }); sleep(); },
    wake: () => { write({ ...read(), limit: 0, from: 0, early: 0, late: 0 }); wake(); },
    study: order => study(close, () => thanks('Alle Aufgaben sind geschafft!', close), order),
    walk: () => stroll(close), hunt: () => search(close),
  };
  return { parents: () => parents(close), treat: () => write(given(read())), school, games, test };
}

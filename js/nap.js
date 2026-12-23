// Time limit for parents: after a while of play the animals get tired and take a nap. Off until a parent sets it.
// One record for all modes, also the level of the day and the puzzle book: { limit, rest, tasks, played, extra, seen, from, walked, gift, camera, early, late, up }. walked: start of the nap with the last walk or hunt. Everything else is derived from it.
import { atto, team, headArt, tiles, url } from './sprites.js';
import { DISK } from './engine.js';
import { lessons, AMOUNT, GAMES, mixed } from './learn.js';
import { walk, canWalk, STEPS } from './walk.js';
import { hunt, canHunt } from './hunt.js';
import { GOD } from './progress.js';

const KEY = GOD ? 'pfotentrubel.god-nap' : 'pfotentrubel.nap', MIN = 60000;
export const LIMITS = [0, 10, 15, 20, 30], RESTS = [5, 10, 30, 60, 120, 240, 480, 0], TASKS = [0, 10, 20, 100], EARLY = [0, 6, 7, 8, 9], LATE = [0, 18, 19, 20, 21];   // minutes. limit 0: off, rest 0: until the next morning. tasks: highest number in sums, 0: no tasks. early, late: hours between which the animals are awake, 0: any time
export const DUSK = 2 * MIN, EXTRA = 3 * MIN, MORE = 5 * MIN, MORNING = 6, DIM = 5 * MIN;   // evening light before the nap, time to finish a level after the limit, time won with tasks, hour of waking up, evening light before the night
const STOP = 3;   // tasks between two levels
const IDLE = MIN;   // without a tap for so long nobody plays

export const FRESH = { limit: 0, rest: 10, tasks: 20, played: 0, extra: false, seen: 0, from: 0, walked: 0, gift: false, camera: 0, early: 0, late: 0, up: 0 };   // camera: off until a parent allows it. up: a parent woke them, no night until then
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
export const spend = (n, now, dt) => ({ ...n, ...(n.seen && now >= wakesAt(n.seen, n.rest) && { played: 0, extra: false }), seen: now, played: (n.seen && now >= wakesAt(n.seen, n.rest) ? 0 : n.played) + dt });
export const lieDown = (n, now) => ({ ...n, played: 0, extra: false, seen: now, from: now });
export const offers = n => !!n.tasks && !n.extra;   // tasks help once per round, so the nap comes in any case
export const stayUp = (n, now) => ({ ...n, played: n.limit * MIN - MORE, extra: true, seen: now });

// busy: tiles are moving, between: nothing would be interrupted now, yawn: one animal on the board yawns, gift: puts a runner on the board, false when there is no board for it now.
export function createNap({ audio, busy, between, yawn, gift }) {
  let memory = FRESH, last = Date.now(), touched = last, yawned = 0;   // memory: stands in when the browser does not store anything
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
    const { why, to } = sleeping(read(), Date.now()), hour = new Date(to).getHours();
    const [title, text] = {
      nap: ['Alle machen ein Nickerchen', read().rest ? 'Wir sind müde. Spiel du doch mal ohne uns weiter!' : 'Wir sind müde. Gute Nacht! Bis morgen!'],
      dark: ['Draußen ist es dunkel', `Wir sehen den Ball nicht mehr. Gute Nacht! Bis morgen um ${hour} Uhr!`],
      early: ['Pst! Alle schlafen noch', `Kuschle dich noch mal ein! Um ${hour} Uhr wachen wir auf.`],
    }[why];
    show('night', `${bed(1, title, text)}${why !== 'nap' || read().walked === read().from ? '' : `${canWalk() ? '<button class="go" data-do="walk">Mit Bello Gassi gehen</button>' : ''}${read().camera && canHunt() ? '<button class="go" data-do="hunt">Farben suchen</button>' : ''}`}<button class="quiet" data-do="parents">Für Eltern</button>`, { parents: () => parents(awake), walk: () => stroll(awake, true), hunt: () => search(awake, true) });
    box.dataset.why = why;
    moon();
  }
  const moon = () => { const { from, to } = sleeping(read(), Date.now()); box.style.setProperty('--way', Math.min(1, Math.max(0, (Date.now() - from) / (to - from)))); };
  function wake() {
    show('day', `${bed(0, 'Alle sind wieder wach!', 'Wuff! Schön, dass du da bist.')}<button class="go" data-do="go">Weiter</button>`, { go: () => { close(); audio.start(); audio.scene(); audio.play('made'); } });
  }

  const bello = text => `<p class="bello"><i style="background-image:url(${url(atto)})"></i>${text}</p>`;
  function goToBed() { write(lieDown(read(), Date.now())); audio.scene('musik-traum'); audio.play('spray'); sleep(); }
  // The last chance to stay up. As long as it is open, nothing counts.
  function offer() {
    show('ask tired', `<h2>Alle werden müde</h2><img class="friends" src="${url(team(1))}" alt="Eine Katze, ein Hund und ein Kaninchen">${bello(`Hilfst du uns? Schaffst du ${AMOUNT} Aufgaben? Dann bleiben wir noch ${MORE / MIN} Minuten wach!`)}<button class="go" data-do="go">Ja, ich helfe!</button><button data-do="bed">Nein, gute Nacht!</button>`,
      { bed: goToBed, go: () => study(goToBed, () => { write(stayUp(read(), Date.now())); thanks(`Danke! Jetzt sind wir noch ${MORE / MIN} Minuten wach.`, close); }) });
  }
  const study = (stop, done, order) => lessons({ show, box, audio, max: read().tasks || 20, stop, done, order });
  function thanks(text, then, art = '') {
    audio.play('win');
    show('ask', `<h2>Super gemacht!</h2>${art || `<img class="friends" src="${url(team(0))}" alt="">`}${bello(text)}<button class="go" data-do="go">Weiter</button>`, { go: then });
  }
  // A stop between two levels: a few tasks for a runner. False when the parents do not want tasks.
  function school(then) {
    if (!read().tasks) return false;
    show('ask', `<h2>Bello braucht dich!</h2><img class="friends" src="${url(team(0))}" alt="Eine Katze, ein Hund und ein Kaninchen">${bello(`Hilfst du mir bei ${STOP} Aufgaben? Dann schenke ich dir einen Flitzer!`)}<button class="go" data-do="go">Ja, ich helfe!</button><button data-do="skip">Nicht jetzt</button>`, {
      skip: () => { close(); then(); },
      go: () => study(() => { close(); then(); }, () => { write({ ...read(), gift: true }); thanks('Danke! Im nächsten Level wartet ein Flitzer auf dich.', () => { close(); then(); }, `<img class="prize" src="${url(headArt)}" alt="">`); }, mixed(STOP)),
    });
    return true;
  }
  function games() {
    show('ask', `<h2>Lernspiele</h2><div class="games">${Object.entries(GAMES).map(([id, name]) => `<button data-do="play" data-id="${id}">${name}</button>`).join('')}<button class="go" data-do="play" data-id="">Gemischt</button></div><button class="stop" data-do="back">Zurück</button>`,
      { back: close, play: id => study(games, () => thanks('Du hast alle Aufgaben geschafft!', games), id ? Array(AMOUNT).fill(id) : undefined) });
  }
  const awake = () => sleeping(read(), Date.now()) ? sleep() : wake();
  function reward(back, real) {
    if (real) write({ ...read(), walked: read().from, gift: true });
    thanks('Das war schön! Nachher wartet ein Flitzer auf dich.', back, `<img class="prize" src="${url(headArt)}" alt="">`);
  }
  const sorry = (title, text, back) => show('ask', `<h2>${title}</h2>${bello(text)}<button class="go" data-do="back">Zurück</button>`, { back });
  const search = (back, real) => hunt({ show: (html, handlers) => show('ask hunt', html, handlers), box, audio, bello, stop: back, done: () => reward(back, real), fail: () => box.querySelector('.lens') && sorry('Farben suchen', 'Hier darf ich leider nicht durch die Kamera schauen.', back) });
  // A walk in the nap: real steps, and a runner waits on the board afterwards.
  function stroll(back, real) {
    show('ask walk', `<h2>Gassi gehen</h2><div class="way"><img src="${url(tiles[DISK])}" alt=""></div><p class="big" role="status"><b>0</b> von ${STEPS} Schritten</p>${bello('Geh mit mir spazieren! Halte das Handy gut fest. Schau nach vorn, nicht aufs Handy.')}<button data-do="back">Zurück</button>`, { back: () => { stop(); back(); } });
    const stop = walk(n => {
      if (!box.querySelector('.way')) return stop();
      if (Math.floor(n / 10) > Math.floor(+box.querySelector('b').textContent / 10)) audio.play('tick', { size: 8 });
      box.querySelector('b').textContent = Math.min(STEPS, n);
      box.style.setProperty('--walk', Math.min(1, n / STEPS));
      if (n < STEPS) return;
      stop();
      reward(back, real);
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
    const set = change => { write({ ...n, ...change, played: 0, extra: false, from: asleep(n, Date.now()) ? n.from : 0 }); setUp(back); };   // counts from now on. A nap that is over must not come back when naps get longer
    show('sheet', `<h2>Zeit für ein Nickerchen</h2><p>Nach der Spielzeit werden die Tiere müde. Das Level darf noch fertig werden, höchstens ${EXTRA / MIN} Minuten lang.</p>
      <h3>Spielzeit in Minuten</h3>${row('limit', LIMITS, 'Spielzeit')}${n.limit ? `<h3>So lange schlafen sie</h3>${row('rest', RESTS, 'Nickerchen')}` : ''}
      <h3>Morgens wach ab</h3>${row('early', EARLY, 'Morgens wach ab')}<h3>Abends wach bis</h3>${row('late', LATE, 'Abends wach bis')}<p>Kurz vorher wird es langsam dunkel.</p>
      <h3>Aufgaben: Rechnen bis</h3>${row('tasks', TASKS, 'Aufgaben')}
      ${canHunt() ? `<h3>Kamera für die Farbensuche</h3>${row('camera', [0, 1], 'Kamera')}<p>Das Bild bleibt auf diesem Gerät. Es wird nicht gespeichert.</p>` : ''}
      <h3>Ausprobieren</h3><div class="row"><button data-do="study">Aufgaben</button>${canWalk() ? '<button data-do="walk">Gassi gehen</button>' : ''}${n.camera && canHunt() ? '<button data-do="hunt">Farben suchen</button>' : ''}${GOD ? '' : '<button data-do="god">Testmodus</button>'}</div>
      ${sleeping(n, Date.now()) ? '<button data-do="wake">Jetzt aufwecken</button>' : ''}<button class="go" data-do="done">Fertig</button>`,
    { limit: v => set({ limit: +v }), rest: v => set({ rest: +v }), early: v => set({ early: +v }), late: v => set({ late: +v }), tasks: v => set({ tasks: +v }), study: () => study(() => setUp(back), () => thanks('Alle Aufgaben sind geschafft!', () => setUp(back))), walk: () => stroll(() => setUp(back)), camera: v => { write({ ...n, camera: +v }); setUp(back); }, hunt: () => search(() => setUp(back)), god: () => { location.hash = 'god'; }, wake: () => { write({ ...read(), from: 0, up: night(read(), Date.now())?.to || 0 }); wake(); }, done: () => sleeping(read(), Date.now()) ? sleep() : back === awake ? wake() : back() });
  }

  function tick() {
    const now = Date.now(), dt = Math.max(0, Math.min(2000, now - last)), n = read(), open = !box.hidden, bed = open && box.className === 'night', rest = sleeping(n, now, bed || between());
    last = now;
    light.style.opacity = rest ? 0 : dusk(n, now) * 0.5;
    if (rest && open) { if (bed) box.dataset.why === rest.why ? moon() : sleep(); return; }
    if (rest) { if (busy()) return; if (rest.why !== 'nap') audio.scene('musik-traum'); return sleep(); }
    if (bed) return wake();
    if (box.className === 'ask tired' && open && n.limit && now >= wakesAt(n.seen, n.rest)) return close();   // the question was left alone for a whole nap
    if (!open && n.gift && !busy() && gift()) return write({ ...n, gift: false });
    if (open || !(n.limit || n.late) || document.hidden || now - touched > IDLE) return;
    const next = spend(n, now, dt), quiet = !busy();
    if (quiet && tired(next, between())) { write(next); return offers(next) ? offer() : goToBed(); }
    write(next);
    if (quiet && dusk(next, now) > 0 && now - yawned > 15000) { yawned = now; yawn(); }
  }
  for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { touched = Date.now(); }, true);
  setInterval(tick, 1000); tick();
  const set = change => write({ ...read(), limit: read().limit || LIMITS[1], extra: false, from: 0, ...change });
  const test = {   // for god mode
    quit: () => { if (box.hidden) return; write({ ...read(), limit: 0, from: 0, early: 0, late: 0 }); box.innerHTML = ''; close(); },
    dusk: () => set({ played: (read().limit || LIMITS[1]) * MIN - DUSK / 4, seen: Date.now() }),
    tired: () => { set({ seen: Date.now() }); offer(); },
    sleep: () => { set({}); goToBed(); },
    dark: () => { write({ ...read(), early: 0, late: new Date().getHours(), up: 0 }); awake(); },
    early: () => { write({ ...read(), early: new Date().getHours() + 1, late: 0, up: 0 }); sleep(); },
    wake: () => { write({ ...read(), limit: 0, from: 0, early: 0, late: 0 }); wake(); },
    study: order => study(close, () => thanks('Alle Aufgaben sind geschafft!', close), order),
    walk: () => stroll(close), hunt: () => search(close), gift: () => write({ ...read(), gift: true }),
  };
  return { parents: () => parents(close), treat: () => write({ ...read(), gift: true }), school, games, test };
}

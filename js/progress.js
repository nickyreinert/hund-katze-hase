// Saved game as a log (stack of events). Level, cards, slots,
// backups and a pending card choice are derived from it.
import { SECTOR, picksCard, hash } from './levels.js';
import { card, offers } from './cards.js';
import { pick, FROM, NEW } from './engine.js';
import { AWARDS } from './awards.js';
import { shop, inOrder, part, MAX_CHIPS } from './workshop.js';
import { stock, allowed, CHEATS } from './trainer.js';
import { MAX_NODES, TRADE, WARES } from './map.js';
const OLD_FORK = 11;   // older saves had choices on the map from here on
const HELPERS = ['rewind', 'mind', 'tumble', 'turn'];   // late tools and the two moves of the tumbling game, explained once
export const GOD = globalThis.location?.hash === '#god';   // test mode, see god.js
export const DAILY = globalThis.location?.hash === '#daily';
export const BOOK = ['#puzzles', '#god-puzzles'].includes(globalThis.location?.hash);   // puzzle book, see book.js. The second one is for testing: all puzzles open
const MAIN = 'pfotentrubel.v1', KEY = GOD ? 'pfotentrubel.god' : DAILY ? 'pfotentrubel.daily' : BOOK ? `pfotentrubel.${location.hash.slice(1)}` : MAIN;
export const FINAL = 100, BACKUPS = 5, MAX_SLOTS = 12, SAVE_POINT = 5;   // backups refill every SAVE_POINT levels

// start: a new game from a later level begins with that many events nobody played.
export const played = log => log[0]?.start ? log.slice(log[0].start + 1) : log;
export const aside = e => !!(e.build || e.met || e.find || e.plug || e.learn || e.duo || e.earn || e.fee);   // can happen at any time and changes no board
export function derive(log) {
  const wins = log.filter(e => 'win' in e).length;
  let nth = 0;
  const point = log.reduce((at, e, i) => 'win' in e && ++nth % SAVE_POINT === 0 ? i + 1 : at, 0);
  const last = log.filter(e => !e.crash && !e.lost && !e.rested && !aside(e)).at(-1) || {};
  const cards = log.reduce((c, e) => e.card ? [...c.filter(id => id !== e.out), e.card] : c, []);
  const refill = Math.max(point, log.findLastIndex(e => e.buy || e.rested) + 1);   // rested: all backups were gone and came back. buy: older saves
  const { built, mined, chips } = shop(log), lastWin = log.findLastIndex(e => 'win' in e);
  const since = log.slice(refill), crashes = since.filter(e => e.crash).length;
  return {
    level: wins + 1, cards, checkpoint: point, crashes,
    slots: Math.min(MAX_SLOTS, 3 + Math.floor(wins / SECTOR)),
    backups: since.reduce((b, e) => e.crash ? b - 1 : e.fix ? Math.min(BACKUPS, b + 1) : b, BACKUPS),   // fix: a repair shop brought one back
    allCrashes: log.reduce((s, e) => s + (e.crash || e.lost || 0), 0),   // lost: crashes from before a fall back to the save point
    score: log.reduce((s, e) => s + (e.win || 0) - (e.buy || 0) - (e.pay || 0), 0),   // pay: a deal with the trader
    stars: log.reduce((s, e) => s + (e.earn || 0) - (e.fee || 0), 0), hearts: BACKUPS,   // learning stars: earn for tasks, fee for what they bought. Apart from the score, which grows with the levels
    choosing: 'win' in last && (picksCard(wins) || !!last.prize),   // prize: bonus game won
    built, mined, chips, ...stock(log),
    met: log.flatMap(e => e.met || []),   // tiles, late tools and stickers Atto has explained
    charged: lastWin >= 0 && log.slice(lastWin).some(e => e.charge),   // the current level starts with more energy
    started: log.slice(lastWin + 1).some(e => 'node' in e || e.crash),   // the node of the current level is settled
    ending: wins === FINAL && played(log).filter(e => 'win' in e).slice(-1).some(e => !e.end),   // end: closing scene was shown
  };
}
// Not used here, only in Disk Fever and in older saves (lost). All backups gone: forget everything since the save point, except how often it crashed, the parts built, their chips and what was in the attic.
export function fallBack(log) {
  const { checkpoint, allCrashes, mined } = derive(log), kept = log.slice(0, checkpoint), then = derive(kept);
  return [...kept, ...log.slice(checkpoint).filter(e => e.build || e.met || e.find), { lost: allCrashes - then.allCrashes, chips: mined - then.mined }];
}
export const fresh = () => ({ seed: Math.floor(Math.random() * 2 ** 31), log: [], run: null });

// A believable history up to a level: every card pick a player would have had by then, chosen from the seed.
export function history(level, withCards, seed) {
  const log = [], S = { rng: seed };
  for (let n = 1; n < level; n++) {
    log.push({ win: 100 * n });
    const p = derive(log);
    if (!p.choosing) continue;
    const own = new Set(p.cards);
    const list = withCards ? offers(n, p.cards, S.rng + n).filter(c => own.has(c.id) || own.size < p.slots) : [];
    log.push(list.length ? { card: pick(S, list).id } : { skip: 1 });
  }
  return log;
}

// Daily level: same board and cards for everybody on that date. It gets harder from Monday to Sunday.
export const DAILY_FROM = FROM.workshop + 1;   // unlocks once every feature it can contain has been explained
export function daily(date = new Date()) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()], seed = Math.abs(hash(...day));
  const level = [20, 14, 15, 16, 18, 19, 19][date.getDay()];
  return { day: day.map(v => String(v).padStart(2, '0')).join('-'), seed, log: history(level, true, seed), run: null, result: null };
}

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };   // blocked or broken storage: start over
export function load() {
  const own = read(KEY), today = DAILY && daily();
  const save = own?.game?.log && (!DAILY || own.game.day === today.day) ? own : { game: today || fresh(), best: { level: 1, score: 0 }, opts: { music: true, sfx: true } };
  save.awards ||= [];
  if (!save.game.replay?.run) delete save.game.replay;   // a replay that was over when the page closed
  if (KEY !== MAIN) save.opts = read(MAIN)?.opts || save.opts;   // sound settings follow the main game
  save.opts = { musicVol: 70, sfxVol: 70, vibrate: true, cheers: false, tempo: 100, hint: 10, rescue: true, ease: true, easeBy: 15, hush: [], ...save.opts };
  if (Array.isArray(save.game.run?.stack?.piece)) save.game.run = null;   // bonus game from before bent modules existed
  return save;
}
export function store(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: the game runs without saving */ }
}

// Save code: seed, log, best score, achievements and best results as text. The board of a running level is left out to keep it short.
const PREFIX = 'PFOTEN1.';
export const toCode = ({ game, best, awards }) => PREFIX + btoa(JSON.stringify([game.seed, game.log, best.level, best.score, awards, ...(game.results ? [game.results] : [])]));
export function fromCode(text) {   // returns null unless every part is valid
  const whole = v => Number.isSafeInteger(v) && v >= 0;
  const one = v => v === 1, known = v => !!card(v);
  const kinds = { win: whole, skip: one, crash: one, rested: one, learn: one, duo: one, earn: v => whole(v) && v > 0, fee: v => Object.values(WARES).some(w => w.fee === v), card: known, lost: whole, start: whole, buy: v => whole(v) && v > 0, pay: v => whole(v) && v > 0, node: v => whole(v) && v < MAX_NODES, build: v => !!part(v), find: v => whole(v) && v > 0, plug: v => CHEATS.some(c => c.id === v), met: v => [...Object.values(NEW), ...HELPERS].includes(v) || known(v) }, extras = { prize: one, end: one, fix: one, charge: one, trainer: one, out: known, chips: whole };
  const valid = { ...kinds, ...extras };
  const amount = e => e.chips === undefined || 'lost' in e || ('win' in e && e.chips <= MAX_CHIPS) || ('pay' in e && e.chips === TRADE);
  const deal = e => (!('fix' in e) || 'win' in e || e.fee === WARES.fix.fee) && (!('charge' in e) || 'win' in e || 'pay' in e || e.fee === WARES.charge.fee) && (!('fee' in e) || (e.fee === WARES.runner.fee ? Object.keys(e).length === 1 : Object.keys(e).length === 2 && ('fix' in e || 'charge' in e))) && (!('pay' in e) || Object.keys(e).length === 2 && ['card', 'chips', 'charge'].some(k => k in e));
  // Choices on the map: one per level, none before the traces split. Whether the node exists is up to route() in map.js, because the map may change with new features.
  const once = log => log.every((e, i) => {
    if (!('node' in e)) return true;
    const before = log.slice(0, i), current = before.slice(before.findLastIndex(q => 'win' in q) + 1);
    return Object.keys(e).length === 1 && before.filter(q => 'win' in q).length + 1 >= OLD_FORK && !current.some(q => 'node' in q);
  });
  const event = e => e && Object.keys(e).some(k => Object.hasOwn(kinds, k)) && Object.entries(e).every(([k, v]) => Object.hasOwn(valid, k) && valid[k](v)) && amount(e) && deal(e);
  // Best results: { level: [moves, heat] }, only for levels below the highest one reached. 'level.k' is a node that was not taken.
  const scores = (v, top) => v === undefined || (!!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([n, q]) => /^[1-9]\d{0,5}(\.[0-2])?$/.test(n) && Math.floor(n) < top && (!n.includes('.') || n >= OLD_FORK) && Array.isArray(q) && q.length === 2 && q.every(whole) && q[0] < 1e5 && q[1] < 100));
  try {
    const clean = text.replace(/\s/g, '');
    if (!clean.startsWith(PREFIX)) return null;
    const [seed, log, level, score, awards = [], results] = JSON.parse(atob(clean.slice(PREFIX.length)));
    return whole(seed) && Array.isArray(log) && log.every(event) && once(log) && log.every((_, i) => allowed(log, i)) && inOrder(log.flatMap(e => e.build || [])) && whole(level) && whole(score) && Array.isArray(awards) && awards.every(id => AWARDS.some(a => a.id === id)) && scores(results, level) ? { game: { seed, log, run: null, ...(results && { results }) }, best: { level, score }, awards } : null;
  } catch { return null; }
}

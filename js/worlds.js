// The worlds: every block of ten levels is a place in the PC, and what lives there comes from there. The levels, the look (themes.js) and the map read this table.
// name: also the key of its look in themes.js. tiles: normal tiles next to the fans, one per family (see KIN in engine.js), plus T-pieces in some worlds.
// news: tiles the player meets here for the first time, with the level. Before that level the older tile of the family fills in.
import { FROM, DISK, CHIP, JOY, TAPE, BAT, FAN, MOUSE, MONITOR, MODEM, RAM, PRINTER, LASER, PAGER, STAMP, TEE } from './engine.js';

const now = (key, t) => ({ t, first: FROM[key] });
export const WORLDS = [
  { name: 'Gartentor', tiles: [DISK, CHIP, JOY, TAPE, BAT], news: [now('heat', FAN)] },
  { name: 'Blumenwiese', tiles: [DISK, CHIP, MOUSE, TAPE, BAT], news: [now('tools', BAT), now('mouse', MOUSE)] },
  { name: 'Möhrengarten', tiles: [DISK, CHIP, PRINTER, TAPE, BAT], news: [now('printer', PRINTER)] },
  { name: 'Heuboden', tiles: [MONITOR, CHIP, MOUSE, TAPE, BAT], news: [now('monitor', MONITOR)] },
  { name: 'Hundewiese', tiles: [MONITOR, CHIP, PRINTER, TAPE, BAT, TEE], news: [now('tee', TEE)] },
  { name: 'Dächer', tiles: [DISK, CHIP, PAGER, MODEM, BAT], news: [now('pager', PAGER), now('modem', MODEM)] },
  { name: 'Hühnerhof', tiles: [DISK, CHIP, MOUSE, STAMP, BAT], news: [now('stamp', STAMP)] },
  { name: 'Windmühle', tiles: [MONITOR, CHIP, JOY, TAPE, LASER], news: [now('laser', LASER)] },
  { name: 'Spielplatz', tiles: [DISK, CHIP, PAGER, STAMP, LASER, TEE], news: [] },
  { name: 'Festhügel', tiles: [MONITOR, RAM, PRINTER, MODEM, BAT, TEE], news: [now('ram', RAM)] },
];

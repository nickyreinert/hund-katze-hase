// The table of sounds, the files in audio/ and SOUNDS.md fit together. Usage: node test/audio.js [liste: writes audio/liste.json from the files that are there]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { SOUNDS, MUSIC, fileOf, pieceFor, vary } from '../js/sounds.js';

const at = f => new URL(`../${f}`, import.meta.url), files = readdirSync(at('audio')).filter(f => f.endsWith('.mp3')).sort();
if (process.argv[2] === 'liste') writeFileSync(at('audio/liste.json'), JSON.stringify(files) + '\n');

const names = Object.values(SOUNDS).flatMap(s => s.on), order = readFileSync(at('SOUNDS.md'), 'utf8');
assert.equal(new Set(names).size, names.length, 'every moment has one sound');
const played = new Set(readdirSync(at('js')).flatMap(f => { const t = readFileSync(at(`js/${f}`), 'utf8'); return [...t.matchAll(/play\((?:[^()'"]*\? )?'([a-z]+)'(?: : '([a-z]+)')?/g)].flatMap(m => [m[1], m[2]]).filter(Boolean); }));
for (const name of played) assert(names.includes(name), `no sound for ${name}`);
for (const [id, s] of Object.entries(SOUNDS)) for (let n = 1; n <= (s.variants || 1); n++) { const file = s.variants ? `${id}-${n}.mp3` : `${id}.mp3`; assert.equal(fileOf(file).id, id); assert(order.includes(`\`${file}\``), `${file} is missing in SOUNDS.md`); }
for (const id in MUSIC) { assert.deepEqual(fileOf(`${id}.mp3`), { id, music: true }); assert(order.includes(`\`${id}.mp3\``), `${id} is missing in SOUNDS.md`); }
for (let n = 1; n <= 200; n++) assert(MUSIC[pieceFor(n)], `no music for level ${n}`);
for (const n of [1, 2, 3, 8]) { const list = [...Array(n).keys()], heard = Array.from({ length: 500 }, () => vary(list)); assert(n === 1 || heard.every((v, i) => v !== heard[i + 1]), `${n} variants: one came twice in a row`); assert.equal(new Set(heard).size, n, 'every variant is heard'); }
for (const f of files) assert(fileOf(f), `${f}: no sound of that name`);
assert.deepEqual(JSON.parse(readFileSync(at('audio/liste.json'))), files, 'audio/liste.json is out of date: node test/audio.js liste');
console.log(`Sounds: ${Object.keys(SOUNDS).length} effects, ${Object.keys(MUSIC).length} pieces of music, ${files.length} files there`);

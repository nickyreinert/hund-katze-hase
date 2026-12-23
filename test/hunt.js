// Colours: things of one colour are found in light and shade, and skin, wood, walls and the other colours do not count. Usage: node test/hunt.js
import assert from 'node:assert/strict';
const { COLOURS, share, FINDS, ENOUGH } = await import('../js/hunt.js');
const full = c => Uint8ClampedArray.from({ length: 24 * 24 * 4 }, (_, i) => i % 4 === 3 ? 255 : c[i % 4]), found = c => COLOURS.filter(k => share(full(c), k) >= ENOUGH).map(k => k.name).join();
for (const [name, ...list] of [
  ['Rotes', [200, 30, 40], [120, 20, 25], [235, 70, 70]], ['Gelbes', [250, 210, 50], [180, 150, 40], [235, 170, 60], [200, 185, 115], [130, 110, 40]], ['Grünes', [60, 160, 70], [40, 80, 45], [120, 190, 80]], ['Blaues', [40, 90, 190], [25, 40, 90], [90, 160, 220]],
  ['', [225, 180, 155], [170, 120, 90], [140, 90, 50], [255, 255, 255], [128, 128, 130], [10, 10, 12], [235, 225, 205], [0, 0, 0]],
]) for (const c of list) assert.equal(found(c), name, c.join());
const part = full([200, 30, 40]); part.fill(120, 0, 24 * 24 * 4 * 0.8);
assert(share(part, COLOURS[0]) < ENOUGH, 'a little of it is not enough');
assert(FINDS <= COLOURS.length);
console.log(`Hunt: ${COLOURS.length} colours ok`);

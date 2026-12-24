// Offline mode: network first, so updates arrive at once; the cache answers when there is no connection.
// New files that the game needs at start must be added to FILES.
const CACHE = 'pfotentrubel-1';
const FILES = ['./', 'style.css', 'manifest.json',
  ...['main', 'engine', 'levels', 'cards', 'progress', 'sprites', 'drawn', 'audio', 'sounds', 'view', 'boom', 'duel', 'guide', 'god', 'awards', 'workshop', 'ai', 'rewind', 'trainer', 'attic', 'puzzle', 'book', 'themes', 'worlds', 'world', 'minis', 'defrag', 'scan', 'chain', 'table', 'minigame', 'map', 'mapart', 'atlas', 'replay', 'nap', 'learn', 'quiz', 'duo', 'walk', 'hunt'].map(f => `js/${f}.js`),
  'fonts/fredoka-latin-500-normal.woff2', 'fonts/fredoka-latin-700-normal.woff2', 'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2', 'icons/favicon-32.png', 'icons/icon-192.png', 'audio/liste.json'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(async c => {
    await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    const sounds = await (await c.match('audio/liste.json')).json();   // one by one: a missing sound must not stop the rest. Music comes when it is first played
    await Promise.all(sounds.filter(f => !f.startsWith('musik-')).map(f => c.add(`audio/${f}`).catch(() => { /* the game has a stand-in */ })));
  }).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('pfotentrubel-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const answer = await fetch(request, request.mode === 'navigate' ? {} : { cache: 'no-cache' });
      if (answer.ok) e.waitUntil(cache.put(request, answer.clone()));
      return answer;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      throw error;
    }
  })());
});

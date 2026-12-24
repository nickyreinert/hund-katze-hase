// Hunt for colours with the camera. The picture stays in this page: it is only looked at, never stored or sent.
export const COLOURS = [   // hue: from and to in degrees, sat and val: at least, so that skin, wood and shadows do not count. Wide, because cameras shift colours in lamplight
  { name: 'Rotes', c: '#e02f3c', hue: [335, 13], sat: 0.48, val: 0.22 },
  { name: 'Gelbes', c: '#ffd23f', hue: [35, 72], sat: 0.33, val: 0.38 },
  { name: 'Grünes', c: '#3fa85a', hue: [73, 172], sat: 0.2, val: 0.15 },
  { name: 'Blaues', c: '#2f7fe0', hue: [180, 258], sat: 0.28, val: 0.15 },
];
export const FINDS = 3;
export const ENOUGH = 0.3;   // share of the circle
const SIDE = 24, HOLD = 700;   // looked at in small, ms to hold still
export const canHunt = () => !!navigator.mediaDevices?.getUserMedia;
// Share of the points in the circle that have the colour. data: SIDE x SIDE points, 4 values each.
export function share(data, { hue: [from, to], sat, val }) {
  let all = 0, hits = 0;
  for (let i = 0; i < SIDE * SIDE; i++) {
    if (Math.hypot(i % SIDE - SIDE / 2 + 0.5, Math.floor(i / SIDE) - SIDE / 2 + 0.5) > SIDE / 2) continue;
    const [r, g, b] = data.slice(i * 4, i * 4 + 3), max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    const h = !d ? 0 : ((max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360;
    all++;
    if (max / 255 >= val && d / max >= sat && (from < to ? h >= from && h <= to : h >= from || h <= to)) hits++;
  }
  return hits / all;
}

// show(html, handlers) puts a screen up, box holds it. Has to be called from a tap. stop: back without a find, swap: other tasks instead, done: all found, fail: no camera.
export function hunt({ show, box, audio, bello, stop, swap, done, fail }) {
  const wanted = COLOURS.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(([, c]) => c);   // the first FINDS count, the rest is spare
  let found = 0, held = 0, last = 0, stream, timer, over = false;
  const end = then => { over = true; clearInterval(timer); removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', leave); stream?.getTracks().forEach(t => t.stop()); then(); };
  const leave = e => { if (e.type === 'pagehide' || document.hidden) end(stop); };   // the camera never runs unseen
  show(`<i class="dots"></i><h2></h2><div class="lens"><video autoplay muted playsinline></video></div>${bello('Halte die Kamera ganz nah dran. Dann ruhig halten!')}<div class="row"><button data-do="other">Andere Farbe</button><button data-do="swap">Geht gerade nicht</button><button data-do="back">Zurück</button></div>`, { back: () => end(stop), swap: () => end(swap), other: () => { wanted.push(...wanted.splice(found, 1)); next(); } });
  const video = box.querySelector('video'), lens = box.querySelector('.lens');
  const small = document.createElement('canvas'), g = small.getContext('2d', { willReadFrequently: true });
  small.width = small.height = SIDE;
  const next = () => {
    held = 0;
    box.querySelector('.dots').innerHTML = wanted.slice(0, FINDS).map((_, k) => `<i${k < found ? ' class="on"' : ''}></i>`).join('');
    box.querySelector('h2').textContent = `Finde etwas ${wanted[found].name}!`;
    box.style.setProperty('--want', wanted[found].c);
  };
  const look = () => {
    if (!video.isConnected) return end(() => { /* another screen is up already */ });
    const now = performance.now(), dt = Math.min(300, now - last), { videoWidth: w, videoHeight: h } = video, part = Math.min(w, h) / 2;   // the circle on the screen shows this part, too
    last = now;
    if (!part) return;
    g.drawImage(video, (w - part) / 2, (h - part) / 2, part, part, 0, 0, SIDE, SIDE);
    held = Math.max(0, held + (share(g.getImageData(0, 0, SIDE, SIDE).data, wanted[found]) >= ENOUGH ? dt : -dt / 2));
    lens.style.setProperty('--held', Math.min(1, held / HOLD));
    if (held < HOLD) return;
    if (++found === FINDS) return end(done);
    audio.play('right');
    next();
  };
  next();
  addEventListener('pagehide', leave); document.addEventListener('visibilitychange', leave);
  (async () => {
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (over) return got.getTracks().forEach(t => t.stop());
      stream = got;
      video.srcObject = stream;
      timer = setInterval(look, 100);
    } catch { if (!over) end(fail); }
  })();
}

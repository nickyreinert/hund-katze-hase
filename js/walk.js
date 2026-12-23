// Motion sensors: counts steps for a walk with Bello, and measures how far the phone is turned. Nothing is stored or sent.
export const STEPS = 100;
const RHYTHM = 4;   // so many steps in a row before they count: picking the phone up is no walk
const RUN = 380;   // ms from step to step, on average: faster than this is running, and running does not count

// Feed it the acceleration with gravity (m/s²) and the time (ms), it returns { steps, fast }: the steps so far, and whether the child runs.
export function counter() {
  let last, base, wave = 0, low = true, step = -Infinity, row = 0, steps = 0, pace = 600;
  return (x, y, z, now) => {
    const m = Math.hypot(x, y, z), dt = last === undefined ? 0 : Math.min(200, now - last);
    last = now; base ??= m;
    base += (m - base) * (1 - Math.exp(-dt / 800));             // gravity, slowly
    wave += (m - base - wave) * (1 - Math.exp(-dt / 60));       // the bounce of each step, without the trembling
    if (wave < 0.2) low = true;
    if (low && wave > 0.9 && now - step > 280) {
      low = false;
      if (now - step < 1500) { row++; pace += (now - step - pace) * 0.3; } else { row = 1; pace = 600; }
      step = now;
      if (row >= RHYTHM && pace >= RUN) steps += row === RHYTHM ? RHYTHM : 1;
    }
    return { steps, fast: pace < RUN && now - step < 1500 };
  };
}
export const canWalk = () => 'DeviceMotionEvent' in window && matchMedia('(pointer: coarse)').matches;
// Starts counting, has to be called from a tap: iPhones ask for permission. onStep(steps, fast) for each change, fail() when there is no sensor. Returns a function that stops it.
export function walk(onStep, fail) {
  const count = counter();
  let steps = 0, fast = false, alive = false, over = false, lock;
  const listen = ({ accelerationIncludingGravity: a, timeStamp }) => {
    if (a?.x == null) return;
    alive = true;
    const n = count(a.x, a.y, a.z, timeStamp);
    if (n.steps !== steps || n.fast !== fast) { ({ steps, fast } = n); onStep(steps, fast); }
  };
  const hold = async () => { if (over || document.hidden) return; try { lock = await navigator.wakeLock.request('screen'); if (over) lock.release(); } catch { /* the screen may go dark, then the walk waits */ } };   // the browser lets go when the page is hidden, so ask again afterwards
  const stop = () => { over = true; removeEventListener('devicemotion', listen); document.removeEventListener('visibilitychange', hold); lock?.release(); };
  (async () => {
    try { if (await (DeviceMotionEvent.requestPermission?.() ?? 'granted') !== 'granted') throw 0; } catch { if (!over) fail(); return; }
    if (over) return;
    addEventListener('devicemotion', listen);
    setTimeout(() => { if (!alive && !over) { stop(); fail(); } }, 2500);
    document.addEventListener('visibilitychange', hold);
    hold();
  })();
  return stop;
}

// ---------- Turning ----------
// Feed it the compass angle of the phone, it returns how far it was turned to the right since the start, in degrees. More than one round counts on.
export function turned() {
  let old, right = 0;
  return angle => { right += ((old ?? angle) - angle + 540) % 360 - 180; old = angle; return right; };
}
// Like walk: call it from a tap. onTurn(right) in degrees. Returns a function that stops it.
export function turning(onTurn, fail) {
  const sum = turned();
  let alive = false, over = false;
  const listen = ({ alpha }) => { if (alpha === null) return; alive = true; onTurn(sum(alpha)); };
  const stop = () => { over = true; removeEventListener('deviceorientation', listen); };
  (async () => {
    try { if (await (DeviceOrientationEvent.requestPermission?.() ?? 'granted') !== 'granted') throw 0; } catch { if (!over) fail(); return; }
    if (over) return;
    addEventListener('deviceorientation', listen);
    setTimeout(() => { if (!alive && !over) { stop(); fail(); } }, 2500);
  })();
  return stop;
}

// Draws the map and handles its input. What the map looks like and what is allowed on it: map.js. Pictures: mapart.js.
import { FROM, heatPerMove, left, CHIP, TERM, CD, VIRUS, MAIL } from './engine.js';
import { build, bonusKind, kinds, sectorOf, sectorName, source, hash, SECTOR } from './levels.js';
import { area, stepAt, route, choices, ahead, reward, traits, trading, KINDS, MAP_FROM } from './map.js';
import { nodes as nodeArt, places, sockets, layers, token, tick, hatch, cartridge, PLACE_W, PLACE_H, SOCKET_W, SOCKET_H } from './mapart.js';
import { world, meadow, placeAt, levelAt, WORLD_W, WORLD_H, HOLLOW } from './world.js';
import { derive } from './progress.js';
import { before, resultKey, clean, resultText, CLEAN } from './replay.js';
import { waiting, helped, options, TRAINER_FROM } from './trainer.js';
import { theme, WORLDS } from './themes.js';
import { MINI_NAME } from './minis.js';
import { tiles, sector, boss as bossArt, attackArt, rules, popup, tiltArt, headArt, swaps, minis, stages, tools, locked, url, NAME } from './sprites.js';

// One line about each place, in the order of the worlds.
const PLACES = [
  'Hier geht die Reise los. Bello wartet schon am Tor.',
  'Überall Blumen! Kaninchen hüpfen durch das hohe Gras.',
  'Hier wachsen Möhren! Kaninchen buddeln und naschen.',
  'Das Heu ist weich. Ein paar Hunde schlafen noch.',
  'Hier toben alle Hunde. Der rote Ball rollt über das Gras.',
  'Hoch oben sitzen die Katzen und singen.',
  'Die Küken sind aus dem Nest gehüpft. Wer hilft ihnen?',
  'Der Wind weht. Alle Windräder drehen sich.',
  'Wippen, rutschen, schaukeln! Alle dürfen mitmachen.',
  'Da oben ist das Fest! Aber wer macht so viel Krach?',
];
const placeOf = a => (a - 1) % PLACES.length;
const QUIPS = {   // picked by the seed of the node
  trader: ['Piep! Möchtest du tauschen?', 'Piep! Heute habe ich schöne Sachen.', 'Piep! Ein Käsebrot habe ich leider nicht.'],
  mystery: ['Was ist wohl in der Kiste?', 'Pssst! Da raschelt etwas.', 'Ein Geschenk mit roter Schleife!'],
};
export const quip = node => QUIPS[node.kind]?.[node.seed % QUIPS[node.kind].length] || '';
// Features by their key in FROM: name and picture.
const FEATURE = {
  special: ['Besondere Tiere', headArt], bonus: ['Pausenspiel', nodeArt.bonus], tools: ['Helfer', tools.pick], sector: ['Pfützen', sector[0]], side: ['Wind', tiltArt], virus: ['Kletten', tiles[VIRUS]], workshop: ['Bauplatz', stages.sand],
  lock: ['Körbe', attackArt.lock], puzzle: ['Rätsel', swaps], depth: ['Verstecken', layers], defrag: ['Dackelsalat', minis.defrag], flip: ['Drehwind', attackArt.turn], cable: ['Leine', tiles[TERM]], hot: ['Ameisen', attackArt.fire],
  scan: ['Maulwürfe', minis.mole], mail: ['Küken', tiles[MAIL]], chain: ['Kartenkette', minis.chain], trial: ['Windräder', tiles[CD]], popup: ['Regenwolken', popup], isdn: ['Wippe', rules.isdn], twin: ['Zwei Schleifen', locked[CHIP][1]], pipe: ['Kaninchenbau', rules.pipe],
};
const HELPS = ['cable', 'trial', 'isdn', 'pipe'];
// Everything the player meets for the first time in an area: [first level, name, picture].
const news = a => [...(a > SECTOR ? [] : WORLDS[a - 1]?.news || []).map(q => [q.first, NAME[q.t], tiles[q.t]]), ...Object.entries(FEATURE).filter(([k]) => sectorOf(FROM[k]) === a).map(([k, [name, art]]) => [FROM[k], name, art])].sort((p, q) => p[0] - q[0]);
const NEWS = places.flatMap((_, i) => news(i + 1));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pic = (c, more = '') => `<img src="${url(c)}" alt="" ${more}>`;
const nameOf = (node, n) => node.kind === 'bonus' ? { bonus: 'Purzelspiel', puzzle: 'Rätsel' }[bonusKind(n)] || MINI_NAME[bonusKind(n)] : KINDS[node.kind]?.name || { new: 'Etwas Neues', boss: 'Frechdachs' }[node.kind];
const bosses = new Map();   // building a boss level is work, and the map asks for all ten
const bossOf = (seed, a) => { const id = `${seed},${a}`; if (!bosses.has(id)) bosses.set(id, build(a * SECTOR, 1, [], [], stepAt(seed, a * SECTOR).nodes[0]).boss); return bosses.get(id); };

// game, from main.js: screen(), audio, opts, attacks (names), note(), start(node), menu(), deal(), replay(level, cheat, k), attic(back), trainer({ n, k, again, missed, choice }, back), shop(back), shopButton(),
// state(): seed, log, progress p, best results, and settled: is the current level already chosen or running?
export function createAtlas(over, game) {
  let look, page, round = 0, marked, layout, moved, going;   // look: what happens on leaving when the player only looks. page: area on show, 0 for the whole PC. round: the PC starts over after ten areas. marked: { n, k }. moved: the token has arrived
  const state = game.state, $ = q => over.querySelector(q), all = q => [...over.querySelectorAll(q)];
  const swift = () => calm.matches;

  // ---------- Details ----------
  const seen = first => first < state().p.level || (first === state().p.level && state().settled);
  const tag = (art, text) => { const hidden = art && NEWS.some(([first, , c]) => c === art && !seen(first)); return `<span ${hidden ? 'class="secret"' : ''}>${art ? pic(art) : ''}${hidden ? 'Etwas Neues' : text}</span>`; };
  const newsList = a => { const list = news(a).filter(([first]) => seen(first)); return list.length ? `<b>Neu hier</b>${list.map(([, name, art]) => `<span>${pic(art)}${name}</span>`).join('')}` : ''; };
  function rewards(node, n, p) {
    if (node.kind === 'boss') return ['Ein Sticker', 'alle Herzen', ...(n < 100 ? ['ein Stickerplatz'] : [])];
    if (node.kind === 'bonus') return ['Ein Sticker'];
    const r = reward({ ...node, gift: undefined }, n, p);
    const out = [r.cards && `Ein Sticker, ${r.cards} zur Wahl`, r.extra && `${r.extra} Holz extra`, r.charge && 'Knochen fürs nächste Level', r.fix && 'Ein Herz',
      node.kind === 'trader' && 'Tauschen mit der Maus', node.kind === 'mystery' && 'Eine Überraschung', n % 5 === 0 && 'Alle Herzen', n >= FROM.workshop && r.chips < 1 && (r.chips ? 'halbes Holz' : 'kein Holz')].filter(Boolean);
    return out.length ? out : ['Sterne'];
  }
  function facts(node, n, p) {
    const gift = ['Dafür gibt es', `<span>${rewards(node, n, p).join(', ')}</span>`];
    if (node.kind === 'mystery') return [['Ziel', '<span>Geheim!</span>'], gift];
    if (node.kind === 'bonus') return [['Pause', '<span>Kein Trubel</span>'], gift];
    const S = build(n, node.seed, p.cards, p.built, node), found = traits(S), list = helps => found.filter(k => HELPS.includes(k) === helps).map(k => tag(FEATURE[k][1], FEATURE[k][0])).join('');
    if (S.boss) return [['Streiche', S.boss.acts.map(a => tag(attackArt[a], game.attacks[a][0])).join('') || 'Keine'], ['Mag gern', `${tag(tiles[S.boss.weak], NAME[S.boss.weak])}`], gift];
    const goal = { collect: g => tag(tiles[g.t], `${left(S, g)} ${NAME[g.t]}`), sector: () => tag(sector[0], 'Pfützen'), virus: () => tag(tiles[VIRUS], 'Kletten'), mail: () => tag(tiles[MAIL], 'Küken') };
    const way = S.back ? tag(layers, 'Verstecken') : source(S) === 'von oben' ? '' : tag(tiltArt, `Wind ${source(S)}`);
    return [['Ziel', S.goals.map(g => goal[g.k](g)).join('')], ['Trubel', `<span>${heatPerMove({ ...S, moves: 2 })} pro Zug</span>${list(false)}${way}`], ...(list(true) ? [['Hilft dir', list(true)]] : []), gift];
  }
  const won = (n, k) => n < state().p.level && here(n) === k;
  const missed = (n, k) => n < state().p.level && here(n) !== k;   // not taken, can be played for practice
  const result = (n, k) => state().results[resultKey(n, missed(n, k) ? k : undefined)];
  // A won level, or a node beside it: what it was like at that time, the best result, and the tiles there.
  function memory(node, n, k) {
    const { log } = state(), best = result(n, k), heat = node.kind !== 'bonus' && n >= FROM.heat;
    return [...facts(node, n, derive(before(log, n))).slice(0, -1), ['Rekord', best ? `<span>${resultText(best, { heatStep: heat })}</span>${clean(best) ? `<span>${pic(tick)}Ganz ruhig</span>` : ''}` : won(n, k) && helped(log).has(n) ? `<span>${pic(cartridge)}Mit Wunschstein</span>` : '<span>Noch keiner</span>'],
      ...(node.kind === 'bonus' ? [] : [['Tiere', kinds(n).map(t => `<img src="${url(tiles[t])}" alt="${NAME[t]}" title="${NAME[t]}">`).join('')]])];
  }
  function details() {
    const { p, seed, log, settled } = state(), box = $('.info'), { n, k } = marked || {}, open = choices(seed, log, p.level), next = n === p.level && open.includes(k);
    const last = p.level > 1 && stepAt(seed, p.level - 1).nodes[here(p.level - 1)], gain = log.findLast(e => 'win' in e);
    const got = look || last?.kind !== 'mystery' ? '' : `In der Überraschung war: ${gain.fix ? 'ein Herz' : gain.trainer ? 'ein Wunschstein' : gain.charge ? 'eine Knochentüte' : last.gift === 'cards' ? 'mehr Sticker' : 'Holz'}! `;
    const split = open.length > 1 && !settled && !look && page === sectorOf(p.level), ahead = !!marked && n === p.level && next && !settled && !look;
    if (split && (!marked || ahead) || ahead) {   // what to do now, in a few large words. Everything else can wait
      const node = marked && stepAt(seed, n).nodes[k], boss = node?.kind === 'boss' && bossOf(seed, page), what = node && facts(node, n, p);
      const goal = !node ? 'Tippe auf ein Feld!' : boss ? `Bring ${boss.name} zum Lachen!` : node.kind === 'bonus' ? 'Ein Pausenspiel! Hier kann nichts schiefgehen.' : `Dein Ziel: ${what[0][1]}`;
      box.innerHTML = `${n === MAP_FROM && !split ? '<h3>Das ist unser Weg zum Fest!</h3>' : `<h3>${split ? 'Welchen Weg gehen wir?' : `${pic(boss ? bossArt(boss.face) : nodeArt[node.kind])}Level ${n}`}</h3>`}
        ${split ? `<div class="paths">${open.map(q => { const { kind } = stepAt(seed, p.level).nodes[q]; return `<button data-do="mark" data-id="${p.level},${q}" aria-pressed="${ahead && k === q}">${pic(nodeArt[kind])}<b>${KINDS[kind].short}</b></button>`; }).join('')}</div>` : ''}
        <p class="do">${goal}</p>${what ? `<p>${got}Dafür gibt es: ${rewards(node, n, p).join(', ')}.</p>` : got ? `<p>${got}</p>` : ''}`;
    } else if (!marked) {
      box.innerHTML = look || page !== sectorOf(p.level) ? `<p>${PLACES[placeOf(page)]}</p>` : log.some(e => 'node' in e) ? `<p>${got}Such dir deinen Weg aus.</p>` : game.note('Hier teilt sich der Weg! Tippe ein Feld an. Dann tippe auf Los!');
      box.innerHTML += `<ul class="legend">${['hot', 'cool', 'repair', 'trader', 'mystery'].map(q => `<li>${pic(nodeArt[q])}${KINDS[q].name}</li>`).join('')}</ul>`;
    } else {
      const node = stepAt(seed, n).nodes[k], boss = node.kind === 'boss' && build(n, 1, [], [], node).boss, fresh = news(sectorOf(n)).find(([first]) => first === n);
      const text = boss ? `${boss.name} hat schlechte Laune.` : node.kind === 'new' ? seen(n) && fresh ? `Neu war hier: ${fresh[1]}.` : 'Hier treffen sich alle Wege.' : node.kind === 'bonus' ? 'Zeit für ein Spiel!' : quip(node) || (KINDS[node.kind].text);
      const again = n < p.level, hidden = boss && page > sectorOf(p.level), where = won(n, k) ? 'Geschafft! Du kannst es noch mal spielen.' : again ? 'Hier warst du nicht. Probier es aus!' : n === p.level && settled ? 'Hier bist du.' : next ? '' : !reachable(n).includes(k) ? 'Dein Weg führt nicht dorthin.' : '';
      const intro = n === MAP_FROM && next && !look;
      if (hidden) box.innerHTML = `<h3>Level ${n}: Frechdachs</h3><p>Wer sitzt da wohl auf dem Weg?</p>`;
      else box.innerHTML = `${intro ? game.note('Das ist unser Weg zum Fest! Am Ende sitzt ein Frechdachs.') : ''}<h3>${pic(boss ? bossArt(boss.face) : nodeArt[node.kind])}Level ${n}: ${nameOf(node, n)}</h3>
        ${intro ? '' : `<p>${next ? got : ''}${where} ${again && !boss ? '' : text}</p>`}<dl>${(again ? memory(node, n, k) : facts(node, n, p)).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
    }
    box.scrollTop = 0;
    const go = $('[data-do=ok]'), done = !!marked && n < p.level;
    $('[data-do=again]').hidden = !done;
    $('[data-do=again]').textContent = done && missed(n, k) ? 'Üben' : 'Noch mal';
    $('[data-do=trainer]').hidden = !(done ? p.found : next && !settled && !look && p.trainers) || !options(marked.n).length;
    if (go) { go.hidden = done; go.disabled = !next; go.textContent = 'Los!'; }
  }
  // Nodes of step n that are still possible. A marked next node narrows them down, so the player sees where it leads.
  function reachable(n) {
    const { p, seed, log, settled } = state(), open = choices(seed, log, p.level), now = settled ? [here(p.level)] : marked?.n === p.level && open.includes(marked.k) ? [marked.k] : open;
    return n < p.level || sectorOf(n) !== sectorOf(p.level) ? [] : n === p.level && !settled ? open : ahead(seed, p.level, now)[n - p.level] || [];
  }
  const here = n => { const { seed, log } = state(); return route(seed, log)[n - 1] ?? stepAt(seed, n).plain; };   // node index on level n

  // ---------- Drawing ----------
  const at = (n, k) => { const m = layout.steps[(n - 1) % SECTOR].nodes.length; return [Math.round(layout.w * (m === 1 ? 0.55 + 0.24 * Math.sin(n * 1.9) : (m === 2 ? [0.36, 0.74][k] : [0.25, 0.55, 0.85][k]) + (m === 2 ? 0.09 : 0.03) * Math.sin(n * 2.3))), Math.round(layout.h - 24 - ((n - 1) % SECTOR + 0.5) * layout.pitch)]; };
  const entry = () => [Math.round(layout.w * 0.55), layout.h - 12], bend = t => t * t * (3 - 2 * t);
  function line(g, [x, y], [u, v], colour, wide, edge = '#8a5a34', curve = t => t) {   // pixel line with a dark edge. curve: how it goes to the side on its way up
    const n = Math.max(1, Math.max(Math.abs(u - x), Math.abs(v - y)));
    for (const [c, r] of [[edge, wide + 2], [colour, wide]]) { g.fillStyle = c; for (let k = 0; k <= n; k++) g.fillRect(Math.round((x + (u - x) * curve(k / n) - r) / 2), Math.round((y + (v - y) * k / n - r) / 2), r, r); }
  }
  function canvas(w, h) {
    const c = $('canvas');
    c.width = w / 2; c.height = h / 2; c.style.width = `${w}px`; c.style.height = `${h}px`;
    return c.getContext('2d');
  }
  function drawArea() {
    const { p, seed, log, settled } = state(), { steps, w, h } = layout, way = route(seed, log), first = steps[0].n, g = canvas(w, h);
    const lines = steps[0].nodes.map((_, k) => ({ from: entry(), to: at(first, k), rank: way[first - 1] === k && first < p.level + settled ? 2 : reachable(first).includes(k) && (!marked || marked.n !== first || marked.k === k) ? 1 : 0 }));
    steps.slice(0, -1).forEach(s => s.links.forEach(([a, b]) => {
      const done = way[s.n - 1] === a && way[s.n] === b && s.n + 1 < p.level + settled, from = s.n + 1 === p.level ? here(s.n) === a : reachable(s.n).includes(a) && (s.n > p.level || settled || marked?.n !== p.level || marked.k === a);
      lines.push({ from: at(s.n, a), to: at(s.n + 1, b), rank: done ? 2 : from && reachable(s.n + 1).includes(b) ? 1 : 0 });
    }));
    const near = (x, y, r) => x * 2 > 44 + r * 2 && !steps.some(s => s.nodes.some((_, k) => { const [u, v] = at(s.n, k); return Math.abs(u / 2 - x) < r + 15 && Math.abs(v / 2 - y) < r + 11; }))
      && !lines.some(({ from: [a, b], to: [u, v] }) => [0.15, 0.3, 0.5, 0.7, 0.85].some(t => Math.abs((a + (u - a) * bend(t)) / 2 - x) < r + 4 && Math.abs((b + (v - b) * t) / 2 - y) < r + 4));
    meadow(g, w / 2, h / 2, placeOf(page), page * 7, near);
    for (const { from, to, rank } of lines.sort((a, b) => a.rank - b.rank)) { g.globalAlpha = rank ? 1 : 0.3; line(g, from, to, ['#f2cf96', '#f2cf96', '#ffffff'][rank], rank ? 3 : 2, undefined, bend); }
    g.globalAlpha = 1;
    for (const b of all('.node')) {
      const n = +b.dataset.n, k = +b.dataset.k, [x, y] = at(n, k), done = n < p.level + settled && here(n) === k, next = n === p.level && !settled && reachable(n).includes(k), shut = !done && !next && !reachable(n).includes(k);
      g.globalAlpha = shut ? 0.35 : 1; g.drawImage(sockets[placeOf(page)], Math.round((x - SOCKET_W) / 2), Math.round((y - SOCKET_H) / 2)); g.globalAlpha = 1;
      b.className = `node ${b.classList.contains('veiled') ? 'veiled ' : ''}${done ? 'done' : next && page === sectorOf(p.level) ? 'open' : n < p.level && !done ? 'missed' : shut ? 'shut' : n > p.level ? 'later-on' : ''}`;
      b.setAttribute('aria-pressed', marked?.n === n && marked.k === k);
      b.style.left = `${x}px`; b.style.top = `${y}px`;
    }
  }
  // The whole world: every level is a stone on the way, and where the way splits there is more than one.
  function drawPC(w, room) {
    const { p, seed, log, settled } = state(), way = route(seed, log), g = canvas(WORLD_W * 2, WORLD_H * 2), twice = ([x, y]) => [x * 2, y * 2], done = (n, k) => n < p.level + settled && here(n) === k;
    g.drawImage(world(), 0, 0);
    const steps = places.flatMap((_, i) => area(seed, round * SECTOR + i + 1)), spot = (s, k) => twice(levelAt(sectorOf(s.n) - 1 - round * SECTOR, (s.n - 1) % SECTOR, k, s.nodes.length));
    const lines = steps.slice(1).flatMap((s, i) => (s.n % SECTOR === 1 ? s.nodes.map((_, k) => [0, k]) : steps[i].links).map(([a, b]) => ({ from: spot(steps[i], a), to: spot(s, b), gone: done(s.n - 1, a) && done(s.n, b) })));
    for (const { from, to, gone } of lines.sort((a, b) => a.gone - b.gone)) line(g, from, to, gone ? '#ffffff' : '#ecc88e', gone ? 5 : 3);
    for (const s of steps) s.nodes.forEach((_, k) => { const [x, y] = spot(s, k).map(v => v / 2), r = s.n % SECTOR ? 3 : 4; for (const [c, q] of [['#8a5a34', r + 1], [done(s.n, k) ? '#ffc928' : '#fff6df', r]]) { g.fillStyle = c; g.fillRect(x - q | 0, y - q + 1 | 0, q * 2, q * 2 - 2); g.fillRect(x - q + 1 | 0, y - q | 0, q * 2 - 2, q * 2); } });
    const put = (b, [x, y]) => { b.style.left = `${x}px`; b.style.top = `${y}px`; };
    all('.place').forEach((b, i) => put(b, twice(placeAt(i))));
    if ($('.attic')) put($('.attic'), twice(HOLLOW));
    const last = steps.find(s => s.n === p.level), to = last ? spot(last, settled ? way[p.level - 1] ?? last.plain : last.plain) : twice(placeAt(0));
    if (last) put($('.token'), to); else $('.token').hidden = true;
    $('.board').scrollTo(to[0] - w / 2, to[1] - room / 2);
  }
  function place() {   // measures the free space and puts everything where it belongs
    const box = $('.board'), w = box.clientWidth, room = box.clientHeight, { p, seed, settled } = state();
    if (!page) return drawPC(w, room);
    const pitch = Math.max(48, Math.min(66, Math.floor((room - 28) / SECTOR)));
    layout = { steps: area(seed, page), w, h: Math.max(room, pitch * SECTOR + 28) & ~1, pitch };
    drawArea();
    all('.num').forEach((b, i) => { b.style.top = `${at(layout.steps[i].n, 0)[1]}px`; });
    const t = $('.token'), n = settled ? p.level : p.level - 1, spot = m => m > 0 && sectorOf(m) === page ? at(m, here(m)) : entry();
    box.scrollTop = (t ? spot(n)[1] : layout.h) - room * 0.7;
    if (!t) return;
    const to = spot(n);
    t.style.left = `${to[0]}px`; t.style.top = `${to[1]}px`;
    if (!moved && !look) hop(t, spot(n - 1), to, 350);
    moved = true;
  }
  const hop = (t, [x, y], [u, v], ms) => swift() ? null : t.animate([{ transform: `translate(${x - u}px, ${y - v}px) translate(-50%, -50%)` }, { transform: 'translate(-50%, -50%)' }], { duration: ms, easing: 'steps(9)' }).finished.catch(() => {});

  // A new part of the PC: the token arrives through the cable. Short, and any tap or key ends it.
  function arrive() {
    const box = document.createElement('button');
    box.className = 'arrive'; box.dataset.do = 'none';
    box.innerHTML = `${pic(places[placeOf(page)])}<span class="wire">${pic(token)}</span><b>${sectorName(page)}</b><span class="news">${newsList(page)}</span>`;
    const end = () => { box.remove(); (marked ? $('[data-do=ok]') : $('.node.open'))?.focus({ preventScroll: true }); };
    box.onclick = e => { e.stopPropagation(); end(); };
    over.append(box); box.focus({ preventScroll: true });
    game.audio.play('sector', theme(page));
    setTimeout(() => { if (box.isConnected) end(); }, 2400 * 100 / game.opts.tempo);
  }

  // ---------- Screens ----------
  const PC = () => {
    const { p, seed } = state(), now = sectorOf(p.level);
    return places.map((art, i) => {
      const a = round * SECTOR + i + 1, where = a < now ? 'done' : a === now ? 'open' : 'later';
      return `<button class="place ${where}" data-do="place" data-id="${a}" aria-label="${sectorName(a)}, Level ${a * SECTOR - 9} bis ${a * SECTOR}, ${{ done: 'geschafft', open: 'hier bist du', later: 'kommt noch' }[where]}">${pic(art, `width="${PLACE_W * 2}" height="${PLACE_H * 2}"`)}${pic(bossArt(bossOf(seed, a).face), 'class="guard"')}<b>${sectorName(a)}</b></button>`;
    }).join('');
  };
  const cleanIn = a => Array.from({ length: SECTOR }, (_, i) => state().results[(a - 1) * SECTOR + i + 1]).filter(clean).length;
  function tell(a) {   // a place on the overview was tapped
    const { p, seed } = state(), now = sectorOf(p.level), { name } = bossOf(seed, a);
    for (const b of all('.place')) b.setAttribute('aria-pressed', +b.dataset.id === a);
    $('.info').innerHTML = `<h3>${sectorName(a)}</h3><p>${PLACES[placeOf(a)]}</p><p class="news">${newsList(a)}</p><p class="small">Level ${a * SECTOR - 9} bis ${a * SECTOR}. ${a < now ? `${name} lacht wieder. Ganz ruhig geschafft: ${cleanIn(a)} von ${SECTOR}.` : a === now ? `Am Ende wartet: ${name}.` : 'Wer wartet wohl am Ende?'}</p>`;
    $('.inside').innerHTML = `<button ${look ? 'class="go"' : ''} data-do="page" data-id="${a}">Zeigen</button>`;
  }
  function open(to, only, turn) {
    const { p, seed, log, settled } = state(), now = sectorOf(p.level);
    game.audio.scene('musik-start');
    round = turn ?? Math.floor(((to || page || now) - 1) / SECTOR); look = only; page = to; marked = null;
    const mine = page === now, ways = choices(seed, log, p.level), used = helped(log), steps = page ? area(seed, page) : [];
    if (mine && (settled || ways.length === 1)) marked = { n: p.level, k: settled ? here(p.level) : ways[0] };
    const node = (s, q, k) => `<button class="node${page > now && q.kind === 'boss' ? ' veiled' : ''}" data-do="mark" data-id="${s.n},${k}" data-n="${s.n}" data-k="${k}" aria-label="Level ${s.n}, ${nameOf(q, s.n)}${won(s.n, k) ? `, geschafft${!clean(result(s.n, k)) && used.has(s.n) ? ', mit Wunschstein' : ''}` : missed(s.n, k) ? ', ausgelassen' : ''}${result(s.n, k) ? `, Rekord ${resultText(result(s.n, k))}` : ''}${clean(result(s.n, k)) ? ', ganz ruhig' : ''}">${clean(result(s.n, k)) ? pic(tick, 'class="tick"') : won(s.n, k) && used.has(s.n) ? pic(cartridge, 'class="tick"') : ''}${q.kind === 'boss' ? pic(bossArt(build(s.n, 1, [], [], q).boss.face), 'class="face"') : pic(nodeArt[q.kind])}</button>`;
    game.screen(`<div class="top">${page ? pic(places[placeOf(page)]) : ''}<h2>${page ? sectorName(page) : 'Unsere große Welt'}</h2>${page ? `<button class="chief${page > now ? ' veiled' : ''}" data-do="chief" aria-label="Frechdachs an diesem Ort">${pic(bossArt(bossOf(seed, page).face))}</button>` : ''}${page ? '<button data-do="page" data-id="0">Große Welt</button>' : now > SECTOR ? `<button data-do="round">Level ${round ? '1 bis 100' : 'ab 101'}</button>` : ''}</div>
      ${page && news(page).length ? `<p class="news">${newsList(page)}</p>` : '<p></p>'}
      <div class="board"><canvas aria-hidden="true"></canvas>${page ? steps.map(s => `<i class="num" aria-hidden="true">${s.n}</i>${s.nodes.map((q, k) => node(s, q, k)).join('')}`).join('') : PC() + (p.level >= TRAINER_FROM ? `<button class="attic" data-do="attic" aria-label="Eine Baumhöhle">${pic(hatch(waiting(log).length))}</button>` : '')}${mine || !page ? pic(token, 'class="token"') : ''}</div>
      <div class="side"><div class="info" aria-live="polite"></div><div class="bar"><button data-do="menu">${look ? 'Zurück' : 'Menü'}</button>${page ? '<button class="go" data-do="again" hidden>Noch mal</button><button data-do="trainer" hidden>Wunschstein</button>' : '<span class="inside"></span>'}${game.shopButton(true)}${!look && mine && trading(seed, log) ? '<button data-do="deal">Tauschmaus</button>' : ''}${look ? '' : mine ? '<button class="go" data-do="ok" disabled>Los!</button>' : `<button class="go" data-do="page" data-id="${now}">Zu Level ${p.level}</button>`}</div></div>`, {
      menu: leave, deal: game.deal, shop: () => game.shop(() => open(page, look, round)), ok, again: () => game.replay(marked.n, undefined, missed(marked.n, marked.k) ? marked.k : undefined), attic: () => game.attic(() => open(0, look)), trainer: () => { const m = marked; game.trainer({ ...m, again: m.n < p.level, missed: missed(m.n, m.k), choice: ways.length > 1 }, () => { open(sectorOf(m.n), look); marked = m; drawArea(); details(); }); }, round: () => { game.audio.play('select'); open(0, look, round ? 0 : Math.floor((now - 1) / SECTOR)); },
      page: id => { game.audio.play('select'); open(+id, look); }, place: id => { game.audio.play('select'); $(`.place[data-id="${id}"]`).ariaPressed === 'true' ? open(+id, look) : tell(+id); },   // a second tap goes inside
      chief: () => { marked = { n: page * SECTOR, k: 0 }; game.audio.play('select'); $('.board').scrollTop = 0; drawArea(); details(); },   // on small screens the boss can be out of sight
      mark: id => { const [n, k] = id.split(',').map(Number); marked = { n, k }; game.audio.play('select'); drawArea(); details(); },
    }, page ? 'map' : 'map pc');
    const landing = !look && !moved && mine && p.level % SECTOR === 1;
    place();
    page ? details() : tell(round === Math.floor((now - 1) / SECTOR) ? now : round * SECTOR + 1);
    $(!page ? '.place[aria-pressed=true]' : marked && !look ? '[data-do=ok]' : '.node.open')?.focus({ preventScroll: true });
    if (landing) arrive();
  }
  function leave() { moved = false; look ? look() : game.menu(); }
  async function ok() {
    const { p, seed, log } = state(), { n, k } = marked, t = $('.token'), from = [parseInt(t.style.left), parseInt(t.style.top)], to = at(n, k);
    if (going) return;
    going = true;
    t.style.left = `${to[0]}px`; t.style.top = `${to[1]}px`;
    game.audio.play('swap');
    await hop(t, from, to, 260);
    going = moved = false;
    game.start(choices(seed, log, p.level).length > 1 ? k : undefined);
  }
  // The world is larger than the screen. Fingers push it anyway, a mouse has to be told. A push is not a tap.
  let grab;
  over.addEventListener('pointerdown', e => { const b = e.target.closest('.board'); grab = b && !page && e.pointerType === 'mouse' && { b, x: e.clientX + b.scrollLeft, y: e.clientY + b.scrollTop, from: [e.clientX, e.clientY] }; });
  addEventListener('pointermove', e => { if (!grab || !e.buttons) return; grab.far ||= Math.hypot(e.clientX - grab.from[0], e.clientY - grab.from[1]) > 6; if (grab.far) grab.b.scrollTo(grab.x - e.clientX, grab.y - e.clientY); });
  over.addEventListener('click', e => { if (grab?.far) { e.stopPropagation(); e.preventDefault(); } grab = null; }, true);
  addEventListener('resize', () => { if (!over.hidden && over.classList.contains('map')) place(); });
  addEventListener('keydown', e => {   // M and Escape close the map when it was opened to look around
    if (over.hidden || !over.classList.contains('map') || !look || !(e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey || e.key === 'Escape')) return;
    e.preventDefault(); e.stopImmediatePropagation(); leave();
  });
  over.addEventListener('keydown', e => {   // arrows go from node to node and on into the next area, up is the way to the boss. On the whole PC they go from place to place.
    const b = e.target.closest?.('.node, .place'), dir = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!b || !dir) return;
    e.preventDefault();
    if (!page) {   // the nearest place in that direction
      const pos = q => [parseInt(q.style.left), parseInt(q.style.top)], [x, y] = pos(b), far = q => { const [u, v] = pos(q), along = dir[0] ? (y - v) * dir[0] : (u - x) * dir[1], off = dir[0] ? u - x : v - y; return along > 4 ? along + Math.abs(off) * 3 : Infinity; };
      const to = all('.place').filter(q => far(q) < Infinity).sort((p, q) => far(p) - far(q))[0];
      to?.focus();
      return;
    }
    const n = +b.dataset.n + dir[0];
    if (sectorOf(n) !== page) { if (n > 0) { open(sectorOf(n), look); $(`.node[data-n="${n}"]`)?.focus(); } return; }
    const row = all(`.node[data-n="${n}"]`);
    row[Math.max(0, Math.min(row.length - 1, +b.dataset.k + dir[1]))]?.focus();
  });
  // leave: only looking, called when the player goes back. Without it the map is the step between two levels.
  return { open: leave => { page = 0; open(sectorOf(state().p.level), leave); } };
}

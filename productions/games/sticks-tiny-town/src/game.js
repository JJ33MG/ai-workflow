'use strict';
// The Sticks: Tiny Town — the simulation, the little stories, the render loop and the UI.

// ---------- settings, state, saving
const Q = new URLSearchParams(location.search);
const CLIP = Q.has('clip');               // clip mode: lots of visible moments in 15-30 s, for videos
const KEY = 'sticks-tiny-town-v1';
const FPS = 30;                            // it runs all day: 30 frames a second is plenty
const OFFLINE_CAP = 8 * 3600;              // at most 8 hours of offline progress
const PEOPLE = ['rob', 'lena', 'mia', 'finn', 'oma'];
const NAMES = { rob: 'Rob', lena: 'Lena', mia: 'Mia', finn: 'Finn', oma: 'Oma', biscuit: 'Biscuit', pickle: 'Pickle' };

function defaultState() {
  return { v: 1, blocks: 0, total: 0, built: {}, floors: 0, members: ['rob', 'lena', 'biscuit'], tod: 0.33, weather: 'clear', wTime: 150,
    savedAt: Date.now(), sound: false, speed: 1, pumpkin: 0.1, clicks: 0, view: null };
}
const S = defaultState();
function loadState() {
  try { const raw = localStorage.getItem(KEY); if (raw) Object.assign(S, JSON.parse(raw)); } catch (e) { /* private window: start fresh */ }
  if (CLIP) {
    // a town in full swing: café about to be built, afternoon turning to evening, rain on the way
    Object.assign(S, { blocks: 655, total: 900, built: { house: true, garden: true, workshop: true }, floors: 0, members: ['rob', 'lena', 'biscuit', 'finn', 'mia'], tod: 0.45, weather: 'clear', wTime: 6, pumpkin: 0.55, speed: 1 });
  }
  if (Q.get('speed')) S.speed = Number(Q.get('speed')) || 1;
}
function saveState() {
  if (CLIP) return;
  S.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked: the town still plays */ }
}

// ---------- economy
const clipBoost = CLIP ? 3 : 1;
function passiveRate() {
  let r = 0;
  for (const b of BUILDINGS) if (S.built[b.id]) r += b.rate;
  for (let i = 0; i < S.floors; i++) r += 3 + i * 2;
  return r * clipBoost;
}
const tripMult = () => (S.built.workshop ? 2 : 1) * (1 + S.floors * 0.25) * clipBoost;
function offlineRate() { return passiveRate() + chars.filter((c) => c.kind === 'person').length * 0.18 * tripMult(); }
function nextGoal() {
  for (const b of BUILDINGS) if (!S.built[b.id]) return { id: b.id, name: b.name, cost: b.cost, b };
  const n = S.floors;
  return { id: 'floor', name: `Tower floor ${n + 2}`, cost: floorCost(n), room: ROOMS[n % ROOMS.length] };
}
let incomeEMA = -1, incomeAcc = 0;
function gain(n, x, y, opts = {}) {
  S.blocks += n; S.total += n; incomeAcc += n;
  if (x != null) floatText(x, y, `+${fmt(n)}`, opts.col || P.gold);
  hudBump();
}

// ---------- world layout
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const strip = document.getElementById('strip');
const Y0 = 24; // the top of the sky is cropped: the town is the star
let W = WORLD_MIN, ox = 0, scale = 1, dpr = 1, viewW = 1, viewH = 1, vw = 1, camX = 0;
let trees = [], stars = [], clouds = [], tufts = [];
const pebble = { x: 300, z: 5, sq: 0 };
const pile = { sq: 0 };
const bstate = {}; // per building: wob, pop
for (const b of BUILDINGS) bstate[b.id] = { wob: 0, pop: S.built[b.id] ? 1 : 0, doorOpen: 0 };
const bx = (id) => ox + BUILDINGS.find((b) => b.id === id).x;
const pileX = () => ox + 232;
const benchX = () => ox + 404;
const lampX = () => ox + 522;
const homeX = () => (S.built.house ? bx('house') : ox + 286);
const tentX = () => ox + 286;

function layoutWorld() {
  const oldOx = ox;
  W = Math.max(WORLD_MIN, vw);
  ox = Math.round((W - WORLD_MIN) / 2);
  const d = ox - oldOx;
  for (const c of chars) c.x += d;
  pebble.x += d;
  trees = [];
  const spots = [[22, -3, 'pine'], [64, -1, 'round'], [110, -2, 'round'], [156, -1, 'apple'], [196, -3, 'round'], [984, -2, 'round'], [1012, -1, 'pine'], [1036, -3, 'round']];
  spots.forEach(([x, z, k], i) => trees.push(makeTree(ox + x, z, k, i * 31 + 7)));
  for (let x = ox - 34; x > -30; x -= 38 + (x % 7)) trees.push(makeTree(x, -3 + (x % 3), (x | 0) % 3 ? 'round' : 'pine', (x | 0) + 999));
  for (let x = ox + 1068; x < W + 30; x += 38 + (x % 5)) trees.push(makeTree(x, -3 + (x % 3), (x | 0) % 3 ? 'pine' : 'round', (x | 0) + 555));
  trees.sort((a, b) => a.z - b.z);
  const r = seeded(42);
  stars = []; for (let i = 0; i < vw / 9; i++) stars.push([r() * vw, 26 + r() * 44, r() * 6, 0.4 + r() * 0.8]);
  tufts = []; for (let x = 0; x < W; x += 9 + r() * 14) tufts.push([x, 147 + r() * 9, r() < 0.18 ? pick(['#FFFFFF', '#FFD34E', '#E86A7A', '#B48FD6']) : null, 0.7 + r() * 0.6]);
  if (!clouds.length) for (let i = 0; i < 7; i++) clouds.push(makeCloud(r() * 1.2));
}
function makeCloud(u) {
  const n = 3 + ((Math.random() * 3) | 0), parts = [];
  for (let i = 0; i < n; i++) parts.push([i * 7 - n * 3.5, -Math.random() * 4 - (i % 2) * 3, 5 + Math.random() * 4]);
  return { u, y: 34 + Math.random() * 24, s: 0.7 + Math.random() * 0.6, parts, sp: 0.6 + Math.random() * 0.8 };
}

function resize() {
  const r = strip.getBoundingClientRect();
  viewW = Math.max(1, r.width); viewH = Math.max(1, r.height);
  dpr = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.round(viewW * dpr); cv.height = Math.round(viewH * dpr);
  scale = viewH / (WH - Y0);
  vw = viewW / scale;
  layoutWorld();
  camX = clamp(camX, 0, Math.max(0, W - vw));
  if (!camInit) { camInit = true; camX = clamp(ox + 330 - vw / 2, 0, Math.max(0, W - vw)); }
}
let camInit = false;

// ---------- characters
const chars = [];
function makeChar(who, x) {
  const kind = who === 'biscuit' ? 'dog' : who === 'pickle' ? 'cat' : 'person';
  return { who, kind, x, z: rand(2, 9), zT: rand(2, 9), dir: Math.random() < 0.5 ? -1 : 1, act: 'idle', actT: 0, mood: 'neutral', blink: rand(0, 4), seed: rand(0, 9),
    walkPh: 0, moving: 0, script: null, busy: false, hidden: false, tool: null, carry: null, rot: 0, sq: 0, sqV: 0, caffeine: 0, bubble: null, front: false,
    lastChat: 0, yOff: 0, arrived: true, wag: false };
}
const person = (who) => chars.find((c) => c.who === who);
const people = () => chars.filter((c) => c.kind === 'person');
const isFree = (c) => c && !c.busy && !c.hidden && c.arrived && !c.sleeping;
const freePeople = () => people().filter(isFree);

// ---------- scripting with generators: each yield waits one frame
let DT = 0, T = 0, realT = 0;
function* wait(s) { while (s > 0) { s -= DT; yield; } }
function* par(...gs) { let live = gs.filter(Boolean); while (live.length) { live = live.filter((g) => !g.next().done); if (live.length) yield; } }
function* act(c, a, dur, tool) { c.act = a; c.actT = 0; if (tool !== undefined) c.tool = tool; yield* wait(dur); }
let lastTrip = -99;
function* walkTo(c, x, run = false) {
  x = clamp(x, 6, W - 6);
  c.act = 'idle';
  while (Math.abs(c.x - x) > 0.6) {
    const d = Math.sign(x - c.x);
    c.dir = d;
    const sp = (c.kind === 'dog' ? (run ? 44 : 20) : c.kind === 'cat' ? 15 : (run ? 40 : 19) * (c.who === 'finn' ? 1.05 : c.who === 'oma' ? 0.7 : 1)) * (c.caffeine > 0 ? 1.45 : 1);
    const before = c.x;
    c.x += d * Math.min(sp * DT, Math.abs(x - c.x));
    c.moving = run ? 2 : 1;
    // the pebble. It is always the pebble.
    if (c.kind === 'person' && !c.carryBig && (before - pebble.x) * (c.x - pebble.x) <= 0 && Math.abs(c.z - pebble.z) < 2.6 && T - lastTrip > (CLIP ? 7 : 45) && Math.random() < (CLIP ? 0.9 : 0.4)) {
      yield* tripFall(c);
    }
    yield;
  }
  c.moving = 0;
}
function say(c, text, life) {
  if (!text) return;
  c.bubble = { text, t: 0, life: life || clamp(1.7 + text.length * 0.065, 2.2, 4.6) };
  if (inView(c.x)) sfx.babble(c.who, Math.min(8, Math.ceil(text.length / 4)));
}
function* sayW(c, text, life) { say(c, text, life); yield* wait(c.bubble ? c.bubble.life * 0.85 : 1); }
function lineFor(group, who) { const g = LINES[group]; if (!g) return null; if (Array.isArray(g)) return pick(g); return g[who] ? pick(g[who]) : null; }
function faceTo(c, o) { c.dir = o.x >= c.x ? 1 : -1; }
function reset(c) { c.tool = null; c.carry = null; c.act = 'idle'; c.moving = 0; c.rot = 0; c.mood = 'neutral'; c.front = false; c.flipped = false; c.carryBig = false; c.yOff = 0; c.onTower = false; c.wag = false; c.showDrawing = false; c.flash = false; }

// scenes drive several characters at once
const scenes = [];
function startScene(gen, cast) {
  for (const c of cast) { c.busy = true; c.script = null; c.sleeping = false; reset(c); }
  scenes.push({ gen, cast });
}

// ---------- particles, floating numbers, flying blocks
const parts = [], floats = [];
function emit(o) { if (parts.length < 260) parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, t: 0, kind: 'dot', size: 1, col: '#fff', rot: 0, vr: 0 }, o)); }
function floatText(x, y, text, col) { floats.push({ x, y, text, col, t: 0 }); }
function puff(x, y, n = 6, col = 'rgba(255,255,255,0.9)') { for (let i = 0; i < n; i++) emit({ kind: 'dust', x: x + rand(-3, 3), y: y - rand(0, 2), vx: rand(-10, 10), vy: rand(-8, -2), life: rand(0.4, 0.7), size: rand(1.5, 3), col }); }
function stars3(x, y) { for (let i = 0; i < 3; i++) emit({ kind: 'orbit', x, y, life: 1.1, size: 1.3, rot: (i * Math.PI * 2) / 3 }); }
function sparkle(x, y, n = 5) { for (let i = 0; i < n; i++) emit({ kind: 'star', x, y, vx: rand(-22, 22), vy: rand(-30, -8), g: 40, life: rand(0.5, 0.8), size: rand(1.2, 2), col: P.gold }); }
function confetti(x, y, n = 30) { for (let i = 0; i < n; i++) emit({ kind: 'confetti', x: x + rand(-10, 10), y, vx: rand(-35, 35), vy: rand(-70, -30), g: 70, life: rand(1.2, 2), size: rand(1.4, 2.2), col: pick(['#E2557A', '#FFD34E', '#6FA0C8', '#7DBE6A', '#B48FD6', '#F08028']), rot: rand(0, 6), vr: rand(-10, 10) }); }
function hearts(x, y, n = 3) { for (let i = 0; i < n; i++) emit({ kind: 'heart', x: x + rand(-3, 3), y, vx: rand(-4, 4), vy: rand(-14, -8), life: 1.2, size: 1.6, col: '#E2557A' }); }
// a block flies in an arc to the pile and is counted when it lands
function throwBlock(fromX, fromY, amount, size = 4.5) {
  const tx = pileX() + rand(-3, 3), ty = GROUND - pileHeight() - 2;
  const dur = 0.55;
  emit({ kind: 'block', x: fromX, y: fromY, sx: fromX, sy: fromY, tx, ty, life: dur, size, amount });
}
function pileHeight() { const n = pileCount(); let h = 0, row = 6, left = n; while (left > 0) { left -= row; row = Math.max(1, row - 1); h += 4.6; } return 9 + h; }
function pileCount() { return Math.min(21, Math.ceil(Math.sqrt(Math.max(0, S.blocks)) * 0.9)); }

// ---------- activities (what a Stick does when nobody is directing them)
function* gather(c) {
  const opts = trees.filter((t) => t.x > ox && t.x < ox + 1050);
  const near = opts.filter((t) => Math.abs(t.x - pileX()) < 140);
  const tr = Math.random() < 0.75 && near.length ? pick(near) : pick(opts);
  c.zT = rand(1, 4);
  yield* walkTo(c, tr.x + (c.x < tr.x ? -7 : 7));
  faceTo(c, tr);
  c.tool = 'axe'; c.act = 'chop'; c.actT = 0;
  const hits = irand(3, 5);
  for (let i = 0; i < hits; i++) {
    yield* wait(c.who === 'finn' ? 0.62 : 0.55);
    tr.shake = 1;
    if (inView(c.x)) sfx.chop();
    for (let k = 0; k < 3; k++) emit({ kind: 'chip', x: tr.x - c.dir * 2, y: GROUND - 8 + rand(-2, 2), vx: -c.dir * rand(8, 25), vy: rand(-30, -12), g: 90, life: 0.7, size: 1.2, col: '#D9A56B', rot: rand(0, 6), vr: rand(-12, 12) });
    if (Math.random() < 0.3) emit({ kind: 'leaf', x: tr.x + rand(-8, 8), y: GROUND - 30 * tr.size, vx: rand(-6, 6), vy: rand(2, 8), life: 2.5, size: 1.6, col: tr.col, rot: rand(0, 6), vr: rand(-3, 3) });
    if (i === 1 && Math.random() < 0.18) say(c, lineFor('chop', c.who));
  }
  c.act = 'idle'; c.tool = null;
  const amt = c.who === 'finn' ? 1 : c.who === 'oma' ? 3 : 2;
  c.carry = c.who === 'finn' ? 'small' : c.who === 'oma' ? 'stack' : 'block';
  c.zT = rand(2, 9);
  yield* walkTo(c, pileX() + (c.x < pileX() ? -9 : 9) + rand(-3, 3));
  if (!c.carry) return; // dropped it on the way (the pebble)
  faceTo(c, { x: pileX() });
  c.carry = null; c.act = 'throw'; c.actT = 0;
  throwBlock(c.x, GROUND + c.z - 30 * PERSON[c.who].size, amt * tripMult(), c.who === 'finn' ? 3.6 : 4.5);
  yield* wait(0.35);
  c.act = 'idle';
  if (Math.random() < (c.who === 'finn' ? 0.35 : 0.12)) { c.mood = 'happy'; yield* sayW(c, lineFor('deliver', c.who)); c.mood = 'neutral'; }
}
function* gardenWork(c) {
  const g = bx('garden');
  yield* walkTo(c, g + rand(-26, 8));
  c.tool = 'can'; c.act = 'water'; c.actT = 0; c.dir = 1;
  for (let i = 0; i < 14; i++) { emit({ kind: 'drop', x: c.x + 7 * c.dir, y: GROUND + c.z - 16, vx: c.dir * rand(4, 10), vy: rand(0, 6), g: 120, life: 0.4, size: 0.8, col: '#7FC3E8' }); yield* wait(0.18); }
  S.pumpkin = Math.min(1, S.pumpkin + 0.01);
  c.tool = null; yield* act(c, 'pick', 0.9);
  c.act = 'idle'; c.carry = 'veg';
  yield* walkTo(c, pileX() + 9);
  faceTo(c, { x: pileX() }); c.carry = null; c.act = 'throw'; c.actT = 0;
  throwBlock(c.x, GROUND + c.z - 30, 4 * tripMult());
  yield* wait(0.4);
}
function* hammerWork(c) {
  const w = bx('workshop') + 32;
  yield* walkTo(c, w - 9);
  c.dir = 1; c.tool = 'hammer'; c.act = 'hammer'; c.actT = 0;
  const n = irand(6, 10);
  for (let i = 0; i < n; i++) {
    yield* wait(0.42);
    if (inView(c.x)) sfx.tok();
    emit({ kind: 'star', x: w - 2, y: GROUND - 11, vx: rand(-10, 10), vy: rand(-18, -8), g: 50, life: 0.3, size: 0.9, col: '#FFE39A' });
  }
  c.tool = null; c.act = 'idle';
  gain(Math.round(3 * tripMult()), bx('workshop'), GROUND - 44);
  if (Math.random() < 0.2) yield* sayW(c, pick(['Masterpiece.', 'It\'s a birdhouse. Or a boat.', 'Measure once, cut twice.']));
}
function* coffeeBreak(c) {
  const x = bx('cafe');
  yield* walkTo(c, x + rand(-6, 6));
  c.dir = -1; yield* wait(0.6); c.dir = 1;
  c.tool = 'cup'; c.act = 'drink'; c.actT = 0; c.mood = 'bliss';
  for (let i = 0; i < 6; i++) { emit({ kind: 'steam', x: c.x + 5 * c.dir, y: GROUND + c.z - 30, vx: rand(-1, 1), vy: -6, life: 1.4, size: 1.2, col: 'rgba(255,255,255,0.8)' }); yield* wait(0.45); }
  if (Math.random() < 0.4) yield* sayW(c, pick(LINES.coffee));
  c.mood = 'neutral'; c.tool = null; c.caffeine = 40;
  gain(Math.round(2 * clipBoost), x, GROUND - 40, { col: '#F6C7CF' });
}
function* napTime(c) {
  const x = Math.random() < 0.5 && S.built.house ? benchX() + rand(-30, 30) : c.x + rand(-60, 60);
  yield* walkTo(c, x);
  c.act = 'idle'; c.mood = 'sleep';
  for (let k = 0; k < 20; k++) { c.rot = -1.5 * easeOutCubic(k / 20); yield; }
  c.yOff = 0;
  const n = irand(8, 14);
  for (let i = 0; i < n; i++) { emit({ kind: 'z', x: c.x - 9 * c.dir, y: GROUND + c.z - 8, vx: rand(2, 5), vy: -7, life: 1.8, size: 4 }); yield* wait(0.8); }
  for (let k = 0; k < 10; k++) { c.rot = -1.5 * (1 - k / 10); yield; }
  c.rot = 0; c.mood = 'neutral'; c.sqV = 6;
  if (Math.random() < 0.3) yield* sayW(c, pick(['That was a power nap.', 'I\'m refreshed.', 'Did I miss anything?']));
}
function* wander(c) {
  c.zT = rand(1, 9);
  yield* walkTo(c, clamp(c.x + rand(-120, 120), ox + 210, ox + 960));
  c.dir *= -1; yield* wait(rand(0.6, 1.4)); c.dir *= -1; yield* wait(rand(0.3, 0.8));
  if (Math.random() < 0.25) yield* sayW(c, lineFor('idle', c.who));
  else if (Math.random() < 0.2) { for (let i = 0; i < 3; i++) { emit({ kind: 'note', x: c.x + 3 * c.dir, y: GROUND + c.z - 34, vx: rand(2, 6) * c.dir, vy: -8, life: 1.4, size: 3.4 }); yield* wait(0.5); } }
}
function* waveAtYou(c) {
  c.front = true; c.act = 'wave'; c.actT = 0; c.mood = 'happy';
  yield* sayW(c, pick(LINES.wave));
  c.front = false; c.act = 'idle'; c.mood = 'neutral';
}
function* phoneTime(c) {
  c.tool = 'phone'; c.act = 'phone'; c.actT = 0; c.mood = 'meh';
  yield* wait(rand(3, 6));
  if (Math.random() < 0.5) { c.mood = 'happy'; yield* sayW(c, pick(['lol', 'omg', 'brb', 'No way.', 'Literally same.', 'Posting this.', 'ok but WHY'])); }
  c.mood = 'neutral'; c.tool = null; c.act = 'idle';
}
function* drawTime(c) {
  yield* walkTo(c, benchX() + rand(-4, 4));
  c.act = 'sit'; c.tool = 'sketch'; c.yOff = -2.6; c.dir = 1;
  yield* wait(rand(4, 6));
  const target = freePeople().find((o) => o !== c);
  c.showDrawing = true; c.front = true;
  if (target && Math.random() < 0.5) {
    yield* sayW(c, `Drew you, ${target.who === 'rob' ? 'Dad' : target.who === 'lena' ? 'Mum' : NAMES[target.who]}.`);
    yield* sayW(target, target.who === 'rob' ? 'Why is my head so big?' : target.who === 'finn' ? 'I look SO cool!' : 'It\'s... lovely, sweetie.');
    if (target.who === 'rob') yield* sayW(c, 'It\'s accurate.');
  } else yield* wait(2);
  c.showDrawing = false; c.front = false; c.tool = null; c.act = 'idle'; c.yOff = 0;
}
function* knitTime(c) {
  yield* walkTo(c, benchX() + rand(-4, 4));
  c.act = 'knit'; c.tool = 'needles'; c.yOff = -2.6;
  yield* wait(rand(6, 10));
  if (Math.random() < 0.4) yield* sayW(c, pick(['One more row.', 'This one is for Biscuit.', 'A scarf for the tower.']));
  c.tool = null; c.act = 'idle'; c.yOff = 0;
}
function* benchSit(c) {
  yield* walkTo(c, benchX() + rand(-5, 5));
  c.act = 'sit'; c.yOff = -2.6; c.dir = Math.random() < 0.5 ? 1 : -1;
  yield* wait(rand(4, 7));
  if (c.who === 'lena' && Math.random() < 0.5) { c.mood = 'bliss'; yield* sayW(c, 'Ahh. One moment for myself.'); }
  c.act = 'idle'; c.yOff = 0; c.mood = 'neutral';
}
function* treehouseVisit(c) {
  const x = bx('treehouse') - 12;
  yield* walkTo(c, x);
  c.hidden = true; bstate.treehouse.peek = true;
  yield* wait(rand(5, 9));
  if (Math.random() < 0.5) { c.hidden = false; c.x = x; say(c, pick(['No grown-ups allowed!', 'Password? ...WRONG.', 'This is my office.'])); c.hidden = true; yield* wait(2.5); }
  bstate.treehouse.peek = false; c.hidden = false; c.x = x;
}
function* towerVisit(c) {
  const x = bx('tower');
  yield* walkTo(c, x);
  c.hidden = true; yield* wait(1.5);
  c.hidden = false; c.onTower = true; c.act = 'wave'; c.front = true;
  yield* sayW(c, c.who === 'rob' ? pick(['I\'m not scared of heights.', 'I can see my house!', 'Told you I could build it.']) : pick(['I can see everything!', 'Is it swaying?', 'Hello down there!']));
  yield* wait(2);
  c.onTower = false; c.front = false; c.act = 'idle'; c.hidden = true; yield* wait(1); c.hidden = false; c.x = x;
}
function* goSleep(c) {
  c.sleeping = true;
  const hx = homeX();
  yield* walkTo(c, hx + rand(-2, 2));
  c.hidden = true; c.inside = true;
  if (bstate.house) bstate.house.doorOpen = 1;
  while (isNight()) yield* wait(1);
  yield* wait(rand(0, 4));
  c.hidden = false; c.inside = false; c.sleeping = false; c.x = hx + rand(-3, 3);
  c.act = 'cheer'; c.actT = 0;
  if (Math.random() < 0.35) say(c, lineFor('morning', c.who) || pick(LINES.morning));
  yield* wait(0.8); c.act = 'idle';
}
const WEIGHTS = {
  rob: { gather: 5, garden: 0.3, hammer: 4, coffee: 2, nap: 1.5, wander: 1.2, wave: 0.4, tower: 1.2, bench: 0.3 },
  lena: { gather: 3.5, garden: 5, coffee: 1, nap: 0.3, wander: 1, wave: 0.3, bench: 1.5, tower: 0.4 },
  mia: { gather: 1.5, coffee: 2, wander: 1, phone: 4, draw: 2.5, wave: 0.3, tower: 0.6 },
  finn: { gather: 3.5, wander: 2, tree: 3, wave: 0.6, nap: 0.4, tower: 0.8 },
  oma: { gather: 1, garden: 2, coffee: 2, knit: 4, wander: 0.8, wave: 0.4 },
};
function brain(c) {
  if (c.kind === 'dog') return dogBrain(c);
  if (c.kind === 'cat') return catBrain(c);
  if (isNight()) return goSleep(c);
  const w = WEIGHTS[c.who], opts = [];
  const add = (k, fn, ok = true) => { if (ok && w[k]) opts.push([w[k], fn]); };
  add('gather', gather); add('garden', gardenWork, S.built.garden); add('hammer', hammerWork, S.built.workshop); add('coffee', coffeeBreak, S.built.cafe);
  add('tree', treehouseVisit, S.built.treehouse); add('tower', towerVisit, S.built.tower); add('nap', napTime); add('wander', wander); add('wave', waveAtYou);
  add('phone', phoneTime); add('draw', drawTime); add('knit', knitTime); add('bench', benchSit);
  let tot = 0; for (const o of opts) tot += o[0];
  let r = Math.random() * tot;
  for (const o of opts) { r -= o[0]; if (r <= 0) return o[1](c); }
  return wander(c);
}
function* dogBrain(c) {
  const r = Math.random();
  if (r < 0.4 || isNight()) {
    yield* walkTo(c, (S.built.house ? bx('house') + 34 : tentX()) + rand(-4, 4));
    c.act = 'sleep'; c.mood = 'sleep';
    yield* wait(rand(8, 16) * (isNight() ? 3 : 1));
    c.act = 'idle'; c.mood = 'neutral'; c.sqV = 5;
  } else if (r < 0.75) {
    const buddy = pick(freePeople().length ? freePeople() : people());
    if (!buddy) return;
    c.wag = true;
    yield* walkTo(c, buddy.x - 9 * buddy.dir, true);
    c.act = 'sit'; faceTo(c, buddy);
    yield* wait(rand(3, 6)); c.act = 'idle'; c.wag = false;
  } else {
    yield* walkTo(c, clamp(c.x + rand(-80, 80), ox + 200, ox + 960));
    c.act = 'sit'; yield* wait(rand(1, 3)); c.act = 'idle';
  }
}
function* catBrain(c) {
  const r = Math.random();
  if (r < 0.35) { yield* walkTo(c, pileX()); c.yOff = -pileHeight() + 1; c.act = 'sleep'; c.mood = 'sleep'; yield* wait(rand(10, 20)); c.yOff = 0; c.act = 'idle'; c.mood = 'neutral'; }
  else if (r < 0.6) { yield* walkTo(c, bx('cafe') + 34); c.act = 'sit'; yield* wait(rand(5, 10)); c.act = 'idle'; }
  else { yield* walkTo(c, clamp(c.x + rand(-100, 100), ox + 200, ox + 960)); c.act = 'lick'; yield* wait(rand(3, 6)); c.act = 'idle'; }
}

// ---------- the funny bits
let gulls = [], birds = [];
function* tripFall(c) {
  lastTrip = T;
  const carried = c.carry; c.carry = null; c.moving = 0; c.act = 'idle'; c.mood = 'shock';
  focusOn(c.x);
  if (carried) throwBlock(c.x + c.dir * 4, GROUND + c.z - 28, (carried === 'small' ? 1 : carried === 'stack' ? 3 : carried === 'veg' ? 4 : 2) * tripMult());
  for (let k = 0; k <= 7; k++) { c.rot = 1.5 * easeOutCubic(k / 7); yield; }
  if (inView(c.x)) sfx.thud();
  puff(c.x + c.dir * 18, GROUND + c.z, 7, 'rgba(235,213,164,0.95)');
  pebble.x += c.dir * 6; pebble.sq = 1;
  c.mood = 'dizzy'; stars3(c.x + c.dir * 20, GROUND + c.z - 4);
  yield* wait(1.0);
  const watcher = freePeople().find((o) => o !== c && Math.abs(o.x - c.x) < 90);
  if (watcher) { faceTo(watcher, c); say(watcher, pick(LINES.tripWatch)); }
  for (let k = 0; k <= 8; k++) { c.rot = 1.5 * (1 - easeOutCubic(k / 8)); yield; }
  c.rot = 0; c.sqV = 9; c.mood = 'proud';
  yield* sayW(c, pick(LINES.trip));
  c.mood = 'neutral';
}

const EVENTS = [
  { id: 'bump', w: 3, ok: () => freePeople().length >= 2, run() {
    const [a, b] = shuffle(freePeople()).slice(0, 2);
    startScene((function* () {
      const mid = clamp((a.x + b.x) / 2, ox + 220, ox + 960);
      a.zT = b.zT = 5;
      a.x = Math.min(a.x, mid - 30); b.x = Math.max(b.x, mid + 30);
      if (Math.abs(a.x - b.x) > 140) { a.x = mid - 50; b.x = mid + 50; }
      a.mood = 'neutral'; b.mood = 'neutral';
      if (a.who === 'mia') a.tool = 'phone'; if (b.who === 'mia') b.tool = 'phone';
      a.act = a.tool ? 'phone' : 'idle'; b.act = b.tool ? 'phone' : 'idle';
      focusOn(mid);
      yield* par(walkTo(a, mid - 4.5), walkTo(b, mid + 4.5));
      if (inView(mid)) sfx.boing();
      a.act = b.act = 'stagger'; a.mood = b.mood = 'shock'; a.tool = b.tool = null;
      stars3(mid, GROUND + 5 - 40);
      for (let k = 0; k < 12; k++) { a.x -= 0.9; b.x += 0.9; a.sq = b.sq = 0.4 * (1 - k / 12); yield; }
      yield* wait(0.4);
      a.act = b.act = 'idle'; a.mood = b.mood = 'happy';
      yield* sayW(a, pick(LINES.bumpA)); yield* sayW(b, pick(LINES.bumpB));
    })(), [a, b]);
    return true;
  } },
  { id: 'gull', w: 2.5, ok: () => freePeople().length >= 1 && !gulls.length && !isRaining(), run() {
    const v = pick(freePeople());
    const spot = S.built.cafe ? bx('cafe') + 34 : benchX();
    startScene((function* () {
      yield* walkTo(v, spot);
      v.dir = -1; v.act = 'eat'; v.tool = 'sandwich'; v.mood = 'bliss'; focusOn(spot);
      yield* sayW(v, pick(['Finally. Lunch.', 'Ooh, a sandwich.', 'Nobody touch this.']));
      const g = { x: camX + vw + 20, y: 30, dir: -1, state: 'in', t: 0 };
      gulls.push(g);
      if (inView(v.x)) sfx.gull();
      // swoop in, grab, leave
      const tx = v.x - 6, ty = GROUND + v.z - 24;
      while (Math.abs(g.x - tx) > 2) { g.x += (tx - g.x) * Math.min(1, DT * 4) - 30 * DT; g.y += (ty - g.y) * Math.min(1, DT * 4); yield; }
      g.carry = true; v.tool = null; v.mood = 'shock'; v.act = 'idle';
      yield* wait(0.25);
      g.state = 'out';
      v.act = 'fist'; v.mood = 'angry'; v.dir = -1;
      yield* sayW(v, pick(['MY SANDWICH!', 'That was artisanal!', 'Come back here, you!', 'Not again!']));
      const laugher = freePeople().find((o) => o !== v && Math.abs(o.x - v.x) < 150);
      if (laugher) { faceTo(laugher, v); laugher.mood = 'happy'; say(laugher, pick(['HA!', 'Third one this week.', 'The seagulls are winning.'])); }
      v.act = 'idle'; v.mood = 'sad';
      yield* wait(1.2);
    })(), [v]);
    return true;
  } },
  { id: 'doze', w: 2, ok: () => freePeople().length >= 2, run() {
    const [a, b] = shuffle(freePeople()).slice(0, 2);
    startScene((function* () {
      yield* walkTo(a, clamp(a.x, ox + 230, ox + 990));
      a.act = 'doze'; a.mood = 'sleep'; focusOn(a.x);
      for (let i = 0; i < 5; i++) { emit({ kind: 'z', x: a.x + 4, y: GROUND + a.z - 40, vx: 4, vy: -7, life: 1.8, size: 4 }); yield* wait(0.8); }
      if (Math.random() < 0.5) { birds.push({ x: a.x + 60, y: 20, dir: -1, state: 'in', host: a, t: 0 }); yield* wait(2.5); }
      yield* walkTo(b, a.x + (b.x < a.x ? -9 : 9));
      faceTo(b, a); b.act = 'poke'; b.actT = 0;
      yield* wait(0.3);
      a.sqV = 14; a.mood = 'shock'; a.act = 'idle'; if (inView(a.x)) sfx.boing();
      const bird = birds.find((x) => x.host === a); if (bird) { bird.state = 'out'; bird.host = null; }
      yield* wait(0.3);
      a.mood = 'proud'; yield* sayW(a, pick(LINES.wakeUp));
      b.act = 'idle'; b.mood = 'meh'; yield* sayW(b, pick(['Sure you were.', 'You were snoring.', 'Mm-hm.']));
    })(), [a, b]);
    return true;
  } },
  { id: 'cat', w: 2, ok: () => person('pickle') && isFree(person('pickle')) && freePeople().length >= 1, run() {
    const cat = person('pickle'), v = pick(freePeople());
    startScene((function* () {
      yield* walkTo(cat, clamp(cat.x, ox + 230, ox + 960));
      cat.act = 'sit'; focusOn(cat.x);
      yield* walkTo(v, cat.x + (v.x < cat.x ? -12 : 12));
      faceTo(v, cat); v.act = 'crouch'; v.mood = 'happy';
      yield* sayW(v, pick(['Here, kitty kitty!', 'Who\'s a good cat?', 'Pspspsps.']));
      faceTo(cat, v); yield* wait(0.8);
      cat.dir = -cat.dir; cat.act = 'lick';
      yield* wait(1.2);
      v.act = 'idle'; v.mood = 'meh';
      yield* sayW(v, pick(['Rude.', 'Fine. Be like that.', 'I bought your food!', 'She loves me. Deep down.']));
      if (Math.random() < 0.6) { cat.act = 'idle'; yield* walkTo(cat, pileX()); cat.yOff = -pileHeight() + 1; cat.act = 'sleep'; cat.mood = 'sleep'; yield* wait(3); }
    })(), [cat, v]);
    return true;
  } },
  { id: 'thumb', w: 1.5, ok: () => S.built.workshop && isFree(person('rob')), run() {
    const r = person('rob');
    startScene((function* () {
      const w = bx('workshop') + 32;
      yield* walkTo(r, w - 9);
      r.dir = 1; r.tool = 'hammer'; r.act = 'hammer'; r.actT = 0; focusOn(w);
      for (let i = 0; i < 4; i++) { yield* wait(0.42); sfx.tok(); }
      r.tool = null; r.act = 'hop'; r.actT = 0; r.mood = 'yell'; if (inView(r.x)) sfx.boing();
      yield* sayW(r, 'OW! OW OW OW.');
      r.act = 'idle'; r.mood = 'proud';
      yield* sayW(r, pick(['Totally fine. Meant to do that.', 'The hammer slipped. Not me.', 'That was a test. It passed.']));
    })(), [r]);
    return true;
  } },
  { id: 'steal', w: 1.6, ok: () => isFree(person('biscuit')) && isFree(person('finn')) && S.blocks > 5, run() {
    const d = person('biscuit'), f = person('finn');
    startScene((function* () {
      d.wag = true;
      yield* walkTo(d, pileX() + 8, true);
      d.dir = -1; d.carry = 'block'; S.blocks -= 1; floatText(pileX(), GROUND - pileHeight() - 6, '-1', '#E2557A'); focusOn(pileX());
      yield* wait(0.3);
      faceTo(f, d); f.mood = 'yell';
      say(f, pick(['BISCUIT! NO!', 'Biscuit! That\'s ours!', 'BISCUIT. DROP IT.']));
      yield* par(walkTo(d, pileX() + 150, true), (function* () { yield* wait(0.6); yield* walkTo(f, pileX() + 120, true); })());
      yield* par(walkTo(d, pileX() + 30, true), (function* () { yield* wait(0.5); f.dir = -1; yield* walkTo(f, pileX() + 60, true); })());
      d.act = 'sit'; faceTo(d, f);
      f.mood = 'happy'; faceTo(f, d);
      yield* sayW(f, 'Good boy! ...wait.');
      d.carry = null; d.act = 'idle';
      gain(2, pileX(), GROUND - pileHeight() - 4); sparkle(pileX(), GROUND - pileHeight());
      yield* sayW(f, 'He brought back TWO?!');
    })(), [d, f]);
    return true;
  } },
  { id: 'apple', w: 1.2, ok: () => freePeople().length >= 1, run() {
    const v = pick(freePeople());
    const tr = trees.find((t) => t.kind === 'apple');
    startScene((function* () {
      yield* walkTo(v, tr.x + 2); focusOn(tr.x);
      v.act = 'idle'; v.dir = 1; v.mood = 'bliss';
      yield* sayW(v, pick(['What a nice shady spot.', 'Ahh. Peace and quiet.']));
      let y = GROUND - 34 * tr.size;
      const headY = GROUND + v.z - 34 * PERSON[v.who].size;
      const ap = { kind: 'appleFall', x: v.x, y, life: 9, t: 0 };
      parts.push(ap);
      while (ap.y < headY) { ap.y += 120 * DT; yield; }
      ap.life = 0; tr.shake = 0.6;
      if (inView(v.x)) sfx.boing();
      v.sqV = 12; v.mood = 'dizzy'; stars3(v.x, headY);
      emit({ kind: 'apple', x: v.x, y: headY, vx: 18, vy: -25, g: 120, life: 0.7, size: 1.5, floor: GROUND + v.z });
      yield* wait(1.1);
      v.mood = 'neutral';
      yield* sayW(v, v.who === 'finn' ? 'Free snack!' : pick(['...gravity. Huh.', 'I have a new idea about gravity.', 'Who threw that?']));
    })(), [v]);
    return true;
  } },
  { id: 'lift', w: 1.4, ok: () => isFree(person('rob')) && isFree(person('lena')), run() {
    const r = person('rob'), l = person('lena');
    startScene((function* () {
      const x = clamp(pileX() + 80, ox + 240, ox + 960);
      yield* walkTo(r, x); r.dir = -1; focusOn(x);
      r.act = 'strain'; r.carry = null; r.mood = 'angry';
      const big = { kind: 'bigblock', x: x - 14, y: GROUND + r.z, life: 99, t: 0 };
      parts.push(big);
      say(r, 'I\'ve got it.');
      for (let i = 0; i < 6; i++) { emit({ kind: 'drop', x: r.x + rand(-3, 3), y: GROUND + r.z - 38, vx: rand(-8, 8), vy: rand(-12, -6), g: 60, life: 0.5, size: 0.8, col: '#7FC3E8' }); yield* wait(0.35); }
      yield* sayW(r, 'I\'ve GOT it.');
      yield* walkTo(l, x - 26); l.dir = 1;
      big.life = 0; l.carry = 'big'; l.carryBig = true; l.act = 'carry'; l.mood = 'meh';
      r.act = 'idle'; r.mood = 'shock';
      yield* wait(0.6);
      yield* sayW(r, pick(['I loosened it for you.', 'I was just about to do that.', 'It was heavier when I had it.']));
      l.act = 'idle';
      yield* walkTo(l, pileX() + 10);
      l.carry = null; l.carryBig = false; l.act = 'throw'; l.actT = 0;
      throwBlock(l.x, GROUND + l.z - 34, 8 * tripMult(), 6);
      yield* wait(0.5); l.act = 'idle';
    })(), [r, l]);
    return true;
  } },
  { id: 'selfie', w: 1.6, ok: () => isFree(person('mia')) && freePeople().length >= 3, run() {
    const m = person('mia'), others = shuffle(freePeople().filter((o) => o !== m)).slice(0, 2);
    startScene((function* () {
      const x = clamp(m.x, ox + 260, ox + 960);
      yield* walkTo(m, x); m.dir = 1; m.front = true; focusOn(x);
      m.tool = 'selfie'; m.act = 'selfie'; m.mood = 'happy';
      yield* sayW(m, pick(['Okay. Cute selfie.', 'Golden hour. Perfect.', 'Don\'t. Anyone. Move.']));
      yield* par(...others.map((o, i) => walkTo(o, x - 9 - i * 7, true)));
      for (const o of others) { o.front = true; o.mood = pick(['happy', 'shock', 'yell']); o.act = pick(['wave', 'cheer']); o.actT = 0; }
      yield* wait(0.4);
      m.flash = true; emit({ kind: 'flash', x, y: 0, life: 0.25 }); if (inView(x)) sfx.pop();
      yield* wait(0.3); m.flash = false;
      m.mood = 'angry'; m.front = false; m.dir = -1;
      yield* sayW(m, pick(['MUM. DAD.', 'Seriously?!', 'Deleting. DELETING.']));
      const o = others.find((p) => p.who === 'rob') || others[0];
      o.act = 'idle';
      yield* sayW(o, o.who === 'rob' ? 'Tag me!' : o.who === 'finn' ? 'I look AMAZING.' : 'Send me that one.');
    })(), [m, ...others]);
    return true;
  } },
  { id: 'why', w: 1.2, ok: () => isFree(person('finn')) && (isFree(person('rob')) || isFree(person('lena'))), run() {
    const f = person('finn'), p = isFree(person('rob')) ? person('rob') : person('lena');
    startScene((function* () {
      yield* walkTo(f, p.x + (f.x < p.x ? -10 : 10)); faceTo(f, p); faceTo(p, f); focusOn(p.x);
      const q = pick([['Why is the sky up?', 'Because... it is.'], ['Why are blocks square?', 'So they stack.'], ['Why do we sleep?', 'So we can wake up.'], ['Where do clouds go?', 'Somewhere... else.']]);
      yield* sayW(f, q[0]); yield* sayW(p, q[1]);
      yield* sayW(f, 'Why?');
      p.mood = 'meh'; yield* sayW(p, p.who === 'rob' ? 'Ask your mother.' : 'Ask your father.');
      f.mood = 'happy';
    })(), [f, p]);
    return true;
  } },
  { id: 'scarecrow', w: 1, ok: () => S.built.garden && isFree(person('rob')) && isFree(person('lena')), run() {
    const r = person('rob'), l = person('lena');
    startScene((function* () {
      const sx = bx('garden') + 31;
      yield* par(walkTo(r, sx + 12), walkTo(l, sx + 24)); r.dir = -1; l.dir = -1; focusOn(sx);
      yield* sayW(r, 'Is that scarecrow supposed to be me?');
      faceTo(l, r); yield* sayW(l, 'It works hard and never complains.');
      r.mood = 'meh'; yield* sayW(r, '...fair.');
    })(), [r, l]);
    return true;
  } },
  { id: 'cap', w: 1.5, ok: () => S.weather === 'wind' && isFree(person('rob')), run() {
    const r = person('rob'), d = isFree(person('biscuit')) ? person('biscuit') : null;
    startScene((function* () {
      focusOn(r.x);
      r.noCap = true; r.mood = 'shock';
      const cap = { kind: 'cap', x: r.x, y: GROUND + r.z - 40, vx: 40, vy: -16, g: 10, life: 2.2, t: 0, rot: 0, vr: 9, size: 1 };
      parts.push(cap);
      yield* sayW(r, 'My cap!');
      if (d) {
        d.wag = true;
        yield* par(walkTo(r, r.x + 60, true), walkTo(d, r.x + 90, true));
        d.carry = 'cap'; d.dir = -1;
        yield* walkTo(d, r.x + 10, true); d.act = 'sit';
        r.dir = 1; r.act = 'crouch';
        yield* wait(0.5);
        d.carry = null; r.noCap = false; r.act = 'idle';
        yield* sayW(r, 'Thanks, buddy.');
        r.mood = 'meh'; yield* sayW(r, '...it\'s wet.');
      } else {
        yield* walkTo(r, r.x + 80, true);
        r.noCap = false; yield* sayW(r, 'Got it. Totally planned.');
      }
    })(), d ? [r, d] : [r]);
    return true;
  } },
  { id: 'puddle', w: 2.5, ok: () => isRaining() && isFree(person('finn')) && freePeople().length >= 2, run() {
    const f = person('finn'), v = shuffle(freePeople().filter((o) => o !== f))[0];
    startScene((function* () {
      const px = puddles[0] ? ox + puddles[0][0] : v.x;
      yield* walkTo(v, px + 10); v.dir = -1; v.zT = 5; focusOn(px);
      yield* walkTo(f, px - 30);
      f.mood = 'happy'; yield* sayW(f, 'PUDDLE!');
      f.act = 'hop'; f.actT = 0;
      yield* walkTo(f, px, true);
      if (inView(px)) sfx.splash();
      for (let i = 0; i < 18; i++) emit({ kind: 'drop', x: px + rand(-3, 3), y: GROUND + 5, vx: rand(-30, 30), vy: rand(-45, -20), g: 120, life: 0.6, size: 1, col: '#7FC3E8' });
      f.act = 'idle'; v.mood = 'meh'; v.wet = 6;
      yield* wait(0.6);
      yield* sayW(v, pick(['...thanks.', 'I just dried off.', 'Finn. FINN.']));
    })(), [f, v]);
    return true;
  } },
  { id: 'umbrella', w: 1.6, ok: () => isRaining() && freePeople().length >= 1, run() {
    const v = pick(freePeople());
    startScene((function* () {
      v.tool = 'umbrella'; v.act = 'umbrella'; focusOn(v.x);
      yield* walkTo(v, clamp(v.x + rand(-50, 50), ox + 230, ox + 960));
      v.act = 'umbrella'; v.flipped = true; v.mood = 'shock';
      if (inView(v.x)) sfx.boing();
      yield* wait(0.6);
      v.mood = 'meh'; yield* sayW(v, pick(['Of course.', 'Great. Just great.', 'This is fine.']));
      v.flipped = false; v.tool = null; v.act = 'idle';
    })(), [v]);
    return true;
  } },
  { id: 'snowball', w: 3, ok: () => S.weather === 'snow' && freePeople().length >= 2, run() {
    const list = shuffle(freePeople()).slice(0, 3);
    const a = list.find((x) => x.who === 'finn') || list[0], b = list.find((x) => x !== a && x.who === 'rob') || list.find((x) => x !== a);
    startScene((function* () {
      const x = clamp((a.x + b.x) / 2, ox + 260, ox + 960);
      a.zT = b.zT = 5;
      yield* par(walkTo(a, x - 30), walkTo(b, x + 30)); faceTo(a, b); faceTo(b, a); focusOn(x);
      say(a, 'SNOWBALL FIGHT!');
      for (let i = 0; i < 3; i++) {
        const [t1, t2] = i % 2 ? [b, a] : [a, b];
        t1.act = 'crouch'; yield* wait(0.5); t1.act = 'throw'; t1.actT = 0;
        const sb = { kind: 'snowball', x: t1.x, y: GROUND + t1.z - 30, sx: t1.x, sy: GROUND + t1.z - 30, tx: t2.x, ty: GROUND + t2.z - 32, life: 0.5, t: 0 };
        parts.push(sb);
        yield* wait(0.5);
        puff(t2.x, GROUND + t2.z - 30, 6); t2.sqV = 10; t2.mood = 'shock';
        yield* wait(0.3); t1.act = 'idle'; t2.mood = 'happy';
      }
      if (b.who === 'rob') {
        b.mood = 'sleep';
        for (let k = 0; k <= 10; k++) { b.rot = -1.5 * easeOutCubic(k / 10); yield; }
        yield* sayW(b, 'Tell my cap... I loved it.');
        a.mood = 'happy'; yield* sayW(a, 'Direct hit!');
        for (let k = 0; k <= 8; k++) { b.rot = -1.5 * (1 - k / 8); yield; }
      } else yield* sayW(a, 'I WIN!');
    })(), [a, b]);
    return true;
  } },
  { id: 'wave', w: 1.2, ok: () => freePeople().length >= 1, run() {
    const v = pick(freePeople());
    startScene((function* () { focusOn(v.x); yield* waveAtYou(v); })(), [v]);
    return true;
  } },
  { id: 'chat', w: 3, ok: () => freePeople().length >= 2, run() {
    const free = freePeople().map((c) => c.who);
    const ok = LINES.chat.filter(([a, b]) => free.includes(a) && free.includes(b));
    if (!ok.length) return false;
    const [wa, wb, la, lb] = pick(ok);
    const a = person(wa), b = person(wb);
    startScene((function* () {
      yield* walkTo(a, b.x + (a.x < b.x ? -11 : 11)); faceTo(a, b); faceTo(b, a); focusOn(b.x);
      if (b.tool === 'phone') b.tool = null;
      yield* sayW(a, la); b.mood = 'meh'; yield* sayW(b, lb);
      if (Math.random() < 0.3) { a.mood = 'happy'; hearts(a.x, GROUND + a.z - 40, 1); }
    })(), [a, b]);
    return true;
  } },
  { id: 'zoomies', w: 1, ok: () => S.built.cafe && freePeople().some((c) => c.who === 'rob'), run() {
    const r = person('rob');
    startScene((function* () {
      r.caffeine = 20; r.mood = 'shock'; focusOn(r.x);
      say(r, 'I CAN SEE SOUNDS!');
      for (let i = 0; i < 3; i++) yield* walkTo(r, clamp(r.x + (i % 2 ? -70 : 70), ox + 220, ox + 960), true);
      r.mood = 'happy';
      const m = isFree(person('mia')) ? person('mia') : null;
      if (m) { faceTo(m, r); yield* sayW(m, 'Dad. That was your fourth coffee.'); } else yield* sayW(r, 'Who wants to build a tower?!');
    })(), [r]);
    return true;
  } },
  { id: 'oma', w: 1.2, ok: () => isFree(person('oma')) && isFree(person('rob')), run() {
    const o = person('oma'), r = person('rob');
    startScene((function* () {
      yield* walkTo(o, pileX() + 14); focusOn(o.x);
      o.carry = 'stack'; o.act = 'carry';
      yield* walkTo(r, pileX() + 40); faceTo(r, o);
      yield* sayW(o, 'In my day, blocks were heavier.');
      r.mood = 'meh'; yield* sayW(r, 'She\'s showing off.');
      o.act = 'throw'; o.actT = 0; o.carry = null; throwBlock(o.x, GROUND + o.z - 34, 6 * tripMult()); yield* wait(0.4);
    })(), [o, r]);
    return true;
  } },
  // nights: everyone has gone to bed, and then...
  { id: 'tea', w: 3, night: true, ok: () => person('lena') && !person('lena').busy, run() {
    const l = person('lena'), f = person('finn'), d = person('biscuit');
    const cast = [l]; if (f && !f.busy) cast.push(f); if (d && !d.busy) cast.push(d);
    startScene((function* () {
      for (const c of cast) { c.hidden = true; c.x = homeX(); }
      l.hidden = false; focusOn(benchX());
      yield* walkTo(l, benchX() - 3);
      l.act = 'sit'; l.tool = 'cup'; l.yOff = -2.6; l.dir = 1; l.mood = 'bliss';
      yield* sayW(l, 'Finally. One moment for myself.');
      yield* wait(2.5);
      if (cast.includes(f)) {
        f.hidden = false; f.x = homeX();
        yield* walkTo(f, benchX() + 5);
        f.dir = -1;
        yield* sayW(f, 'Mum? I\'m not scared.');
        yield* sayW(f, 'I\'m just... checking.');
        l.mood = 'happy'; l.dir = 1;
        f.act = 'sit'; f.yOff = -2.6;
        hearts(benchX(), GROUND - 34, 2);
        if (cast.includes(d)) { d.hidden = false; d.x = homeX(); yield* walkTo(d, benchX() + 13); d.act = 'sleep'; d.mood = 'sleep'; d.dir = -1; }
        yield* wait(5);
      } else yield* wait(4);
      for (const c of cast) { c.act = 'idle'; c.yOff = 0; c.tool = null; }
      yield* par(...cast.map((c) => walkTo(c, homeX())));
      for (const c of cast) { c.hidden = true; }
      yield* wait(0.1);
    })(), cast);
    return true;
  } },
  { id: 'flashlight', w: 2, night: true, ok: () => person('finn') && !person('finn').busy, run() {
    const f = person('finn');
    startScene((function* () {
      f.hidden = false; f.x = homeX(); f.tool = 'flashlight'; f.torch = true; focusOn(homeX() + 40);
      yield* walkTo(f, homeX() + 50);
      yield* sayW(f, 'I\'m not scared of the dark.');
      f.dir = -f.dir; yield* wait(0.8); f.dir = -f.dir;
      yield* sayW(f, 'The dark is scared of ME.');
      f.torch = false; f.mood = 'shock'; yield* wait(0.9);
      f.mood = 'yell'; say(f, 'MUUUM!');
      yield* walkTo(f, homeX(), true);
      f.hidden = true; f.tool = null;
    })(), [f]);
    return true;
  } },
  { id: 'stars', w: 2.5, night: true, ok: () => people().filter((c) => !c.busy).length >= 2, run() {
    const pair = shuffle(people().filter((c) => !c.busy)).slice(0, 2);
    const [a, b] = pair;
    startScene((function* () {
      for (const c of pair) { c.hidden = false; c.x = homeX(); }
      const x = clamp(homeX() + 70, ox + 200, ox + 960); focusOn(x);
      yield* par(walkTo(a, x), walkTo(b, x + 16));
      for (let k = 0; k <= 12; k++) { a.rot = b.rot = -1.5 * easeOutCubic(k / 12); yield; }
      a.dir = 1; b.dir = -1; a.mood = b.mood = 'happy';
      yield* wait(1.5);
      shootingStar();
      yield* wait(0.6);
      yield* sayW(a, 'Shooting star! Make a wish!');
      const wish = { rob: 'I wish for a bigger tower.', lena: 'I wish for five quiet minutes.', mia: 'I wish for wifi up here.', finn: 'I wish I was as big as Mia.', oma: 'I wish Robbie would wear a coat.' };
      yield* sayW(b, wish[b.who]);
      yield* sayW(a, a.who === 'lena' ? '...this is nice.' : wish[a.who]);
      yield* wait(1.5);
      for (let k = 0; k <= 8; k++) { a.rot = b.rot = -1.5 * (1 - k / 8); yield; }
      yield* par(walkTo(a, homeX()), walkTo(b, homeX()));
      a.hidden = b.hidden = true;
    })(), pair);
    return true;
  } },
];
const recent = [];
let nextEventAt = CLIP ? 1.5 : 8;
function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; }
function scheduleEvents() {
  if (T < nextEventAt) return;
  const night = isNight();
  if (night && scenes.length) { nextEventAt = T + 2; return; }
  const night2 = night && (S.tod > 0.88 || S.tod < 0.18); // give everyone a moment to get to bed first
  const pool = EVENTS.filter((e) => (night ? e.night && night2 : !e.night) && !recent.includes(e.id) && e.ok());
  let tot = 0; for (const e of pool) tot += e.w;
  let r = Math.random() * tot, ran = false;
  for (const e of pool) { r -= e.w; if (r <= 0) { ran = e.run(); if (ran) { recent.push(e.id); if (recent.length > (CLIP ? 6 : 5)) recent.shift(); } break; } }
  nextEventAt = T + (CLIP ? rand(2.2, 3.4) : night ? rand(25, 45) : rand(12, 24));
}

// ---------- weather and time
const DAY_LEN = CLIP ? 64 : 720; // a day is 12 minutes; in clip mode about a minute
const isNight = () => S.tod > 0.86 || S.tod < 0.22;
const isRaining = () => S.weather === 'rain' && wInt > 0.4;
let wInt = 0, snowCover = 0, wet = 0;
let puddles = [[300, 6, 9], [520, 4, 7], [770, 7, 10], [930, 5, 8]];
const CLIP_WEATHER = [['clear', 7], ['rain', 11], ['clear', 5], ['wind', 9], ['snow', 14], ['clear', 99]];
let clipW = 0;
function updateWeather(dt) {
  S.wTime -= dt;
  if (S.wTime <= 0) {
    if (CLIP) { const [w, d] = CLIP_WEATHER[Math.min(clipW++, CLIP_WEATHER.length - 1)]; S.weather = w; S.wTime = d; }
    else {
      const r = Math.random();
      S.weather = S.weather !== 'clear' ? 'clear' : r < 0.35 ? 'rain' : r < 0.55 ? 'snow' : r < 0.75 ? 'wind' : 'cloudy';
      S.wTime = S.weather === 'clear' ? rand(240, 480) : rand(90, 200);
    }
    if (S.weather !== 'clear') {
      const v = pick(freePeople()); if (v) say(v, S.weather === 'rain' ? pick(LINES.rain) : S.weather === 'snow' ? pick(LINES.snow) : S.weather === 'wind' ? pick(['Windy!', 'Hold onto your hats!', 'Whoa, that\'s some wind.']) : pick(['Looks like rain.', 'Clouds. Hm.']));
    }
  }
  const target = S.weather === 'clear' ? 0 : 1;
  wInt += (target - wInt) * Math.min(1, dt * (CLIP ? 0.8 : 0.25));
  snowCover = clamp(snowCover + (S.weather === 'snow' ? 0.08 : -0.03) * dt * (CLIP ? 4 : 1), 0, 1);
  wet = clamp(wet + (S.weather === 'rain' ? 0.1 : -0.02) * dt * (CLIP ? 4 : 1), 0, 1);
}
const windNow = () => (S.weather === 'wind' ? wInt : 0) + (S.weather === 'rain' ? wInt * 0.3 : 0);

// sky colours through the day
const SKY = [
  [0.0, '#141A3E', '#2D2E63'], [0.2, '#1D2350', '#3D3A73'], [0.25, '#7D7BC2', '#F7B27F'], [0.32, '#6EC1EC', '#CBEBF7'],
  [0.7, '#6EC1EC', '#D4EEF7'], [0.78, '#6B5BA6', '#F59A72'], [0.84, '#2B2A62', '#7B5A8A'], [0.9, '#141A3E', '#2D2E63'], [1.0, '#141A3E', '#2D2E63'],
];
function skyAt(t) {
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < t) i++;
  const a = SKY[i], b = SKY[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  let top = mixRGB(a[1], b[1], k), bot = mixRGB(a[2], b[2], k);
  const grey = wInt * (S.weather === 'rain' ? 0.55 : S.weather === 'snow' ? 0.4 : S.weather === 'cloudy' ? 0.35 : 0.1);
  top = mixArr(top, rgb('#8C98A8'), grey * (1 - darkness() * 0.7)); bot = mixArr(bot, rgb('#B8C0CC'), grey * (1 - darkness() * 0.7));
  return [top, bot];
}
function darkness() { const t = S.tod; if (t < 0.2 || t > 0.86) return 1; if (t < 0.3) return 1 - (t - 0.2) / 0.1; if (t > 0.76) return (t - 0.76) / 0.1; return 0; }
function dusk() { const t = S.tod; return Math.max(0, 1 - Math.abs(t - 0.255) / 0.05) * 0.8 + Math.max(0, 1 - Math.abs(t - 0.79) / 0.06); }

// ---------- buying
function buy(id) {
  const g = nextGoal();
  if (id === 'floor' ? g.id !== 'floor' : g.id !== id) return;
  if (S.blocks < g.cost) return;
  S.blocks -= g.cost;
  let x;
  if (id === 'floor') { S.floors++; x = bx('tower'); bstate.tower.pop = 0.2; toast(`New floor: ${ROOM_NAMES[g.room]}!`); }
  else { S.built[id] = true; x = bx(id); bstate[id].pop = 0; toast(`${g.name} built!`); }
  focusOn(x);
  sfx.build();
  confetti(x, GROUND - 40, 36); puff(x, GROUND, 14, 'rgba(235,213,164,0.95)');
  // everybody cheers
  for (const c of freePeople()) { c.script = null; c.busy = true; c.cheerT = 1.6; reset(c); c.act = 'cheer'; c.actT = 0; c.mood = 'happy'; faceTo(c, { x }); }
  const voice = pick(freePeople()); if (voice) say(voice, pick(LINES.built));
  const b = BUILDINGS.find((q) => q.id === id);
  if (b && b.unlock && !S.members.includes(b.unlock)) setTimeout(() => arrive(b.unlock), 2200);
  if (id === 'floor' && S.floors === 2 && !S.members.includes('oma')) setTimeout(() => arrive('oma'), 2200);
  saveState(); renderBuild(); updateHud(true);
}
function arrive(who) {
  if (S.members.includes(who)) return;
  S.members.push(who); saveState();
  const fromLeft = Math.random() < 0.5;
  const c = makeChar(who, fromLeft ? Math.max(4, camX - 10) : Math.min(W - 4, camX + vw + 10));
  c.z = c.zT = 5;
  chars.push(c);
  toast(`${NAMES[who]} ${who === 'pickle' ? 'moved in. She ignores everyone.' : who === 'oma' ? 'came to stay!' : 'moved in!'}`);
  startScene((function* () {
    const x = pileX() + 40;
    focusOn(x);
    yield* walkTo(c, x);
    c.front = true; c.act = c.kind === 'person' ? 'wave' : 'sit'; c.mood = 'happy';
    yield* sayW(c, LINES.arrive[who]);
    const greeter = freePeople().find((o) => o !== c);
    if (greeter) { faceTo(greeter, c); greeter.mood = 'happy'; yield* sayW(greeter, pick(LINES.arriveReact[who])); }
    hearts(c.x, GROUND - 30, 3);
    c.front = false;
  })(), [c]);
}

// ---------- input
let pointer = null, lastUser = -99, focusX = null;
function focusOn(x) { focusX = x; }
function inView(x) { return x > camX - 20 && x < camX + vw + 20; }
cv.addEventListener('pointerdown', (e) => { pointer = { x: e.clientX, y: e.clientY, cam: camX, moved: false, id: e.pointerId }; audioWake(); });
cv.addEventListener('pointermove', (e) => {
  if (!pointer) { cv.style.cursor = hitTest(e) ? 'pointer' : 'default'; return; }
  const dx = e.clientX - pointer.x;
  if (Math.abs(dx) > 6) pointer.moved = true;
  if (pointer.moved && W > vw) { camX = clamp(pointer.cam - dx / scale, 0, W - vw); lastUser = realT; }
});
window.addEventListener('pointerup', (e) => {
  if (!pointer) return;
  if (!pointer.moved && e.target === cv) click(e);
  pointer = null;
});
function toWorld(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / scale + camX, (e.clientY - r.top) / scale + Y0]; }
function hitTest(e) {
  const [wx, wy] = toWorld(e);
  let best = null, bd = 1e9;
  for (const c of chars) {
    if (c.hidden) continue;
    const cy = GROUND + c.z + c.yOff - (c.onTower ? towerTopOffset() : 0);
    const cx = c.onTower ? bstate.tower.topX || c.x : c.x;
    const h = c.kind === 'person' ? 38 * PERSON[c.who].size : 14;
    const dx = Math.abs(wx - cx);
    if (dx < (c.kind === 'person' ? 7 : 10) && wy < cy + 3 && wy > cy - h - 3 && dx < bd) { best = { type: 'char', c }; bd = dx; }
  }
  if (best) return best;
  if (Math.abs(wx - pebble.x) < 4 && Math.abs(wy - (GROUND + pebble.z)) < 4) return { type: 'pebble' };
  if (Math.abs(wx - pileX()) < 14 && wy > GROUND - pileHeight() - 4 && wy < GROUND + 4) return { type: 'pile' };
  for (const b of BUILDINGS) if (S.built[b.id] && Math.abs(wx - bx(b.id)) < b.w / 2 && wy < GROUND && wy > GROUND - 70) return { type: 'building', b };
  for (const t of trees) if (Math.abs(wx - t.x) < 10 * t.size && wy < GROUND && wy > GROUND - 44 * t.size) return { type: 'tree', t };
  return null;
}
let clickCombo = 0, lastClick = 0;
function click(e) {
  const h = hitTest(e);
  if (!h) return;
  lastUser = realT - 3;
  const [wx, wy] = toWorld(e);
  clickCombo = realT - lastClick < 1.2 ? clickCombo + 1 : 0; lastClick = realT;
  const bonus = Math.max(1, Math.round((passiveRate() + 0.5) * 1.5));
  S.clicks++;
  if (h.type === 'char') {
    const c = h.c;
    c.sqV = 12; sfx.boing();
    gain(bonus, c.x, wy - 6);
    sparkle(c.x, wy, 4);
    if (!c.bubble || c.bubble.t > 0.8) {
      if (clickCombo >= 4 && c.kind === 'person') say(c, pick(['OKAY, okay! I\'m working!', 'Stop it! Hehehe!', 'I\'m telling Mum!', 'That\'s a LOT of poking.']));
      else say(c, pick(LINES.click[c.who]));
    }
    if (c.kind === 'dog') { c.wag = true; hearts(c.x, GROUND + c.z - 12, 2); setTimeout(() => { c.wag = false; }, 2000); }
    if (c.kind === 'cat') { c.dir = -c.dir; }
    if (!c.busy && c.kind === 'person' && !c.hidden && Math.random() < 0.5) { reset(c); c.script = (function* () { c.front = true; c.mood = 'happy'; c.act = 'wave'; c.actT = 0; yield* wait(1.2); c.front = false; c.act = 'idle'; c.mood = 'neutral'; })(); }
  } else if (h.type === 'tree') {
    h.t.shake = 1; sfx.pop();
    gain(1, h.t.x, wy - 4);
    for (let k = 0; k < 4; k++) emit({ kind: 'leaf', x: h.t.x + rand(-9, 9), y: GROUND - 30 * h.t.size + rand(-6, 6), vx: rand(-8, 8), vy: rand(0, 6), life: 2.4, size: 1.6, col: h.t.col, rot: rand(0, 6), vr: rand(-3, 3) });
  } else if (h.type === 'pile') {
    pile.sq = 1; sfx.pop(); gain(bonus, pileX(), GROUND - pileHeight() - 4); sparkle(pileX(), GROUND - pileHeight());
  } else if (h.type === 'pebble') {
    pebble.sq = 1; sfx.pop(); gain(1, pebble.x, GROUND - 6);
    const v = freePeople()[0]; if (v && Math.random() < 0.6) say(v, pick(['Careful, that pebble is evil.', 'Don\'t touch the pebble.', 'The pebble knows what it did.']));
  } else if (h.type === 'building') {
    bstate[h.b.id].wob = 1; sfx.pop(); gain(bonus, bx(h.b.id), wy - 4);
  }
}
function towerTopOffset() { return GROUND - (bstate.tower.topY || GROUND - 40); }

// ---------- update
let hudTick = 0, saveTick = 0;
function update(dt, rdt) {
  realT += rdt;
  S.tod = (S.tod + dt / DAY_LEN) % 1;
  updateWeather(dt);
  scheduleEvents();
  // passive income pops up from the buildings that make it
  for (const b of BUILDINGS) {
    if (!S.built[b.id]) continue;
    const st = bstate[b.id];
    st.acc = (st.acc || 0) + (b.rate + (b.id === 'tower' ? S.floors * 3 + S.floors * (S.floors - 1) : 0)) * clipBoost * dt;
    const chunk = Math.max(1, Math.round(b.rate * clipBoost * 5));
    if (st.acc >= chunk) { st.acc -= chunk; gain(chunk, bx(b.id) + rand(-8, 8), GROUND - 50 - (b.id === 'tower' ? S.floors * 15 : 0), { col: '#FFE39A' }); }
    st.wob *= Math.pow(0.02, dt); st.pop = Math.min(1, st.pop + dt * 0.9);
    if (st.doorOpen) st.doorOpen = Math.max(0, st.doorOpen - dt * 2);
  }
  S.pumpkin = Math.min(1, S.pumpkin + dt * 0.0004);
  if (incomeEMA < 0) incomeEMA = offlineRate();
  incomeEMA += (incomeAcc / Math.max(dt, 1e-3) - incomeEMA) * Math.min(1, dt / 20); incomeAcc = 0;
  // characters
  for (const c of chars) {
    c.blink -= dt; if (c.blink < 0) c.blink = rand(2.5, 5.5);
    c.actT += dt;
    if (c.moving) c.walkPh += dt * (c.moving === 2 ? 15 : 9.5);
    if (c.caffeine > 0) c.caffeine -= dt;
    if (c.wet > 0) { c.wet -= dt; if (Math.random() < dt * 6) emit({ kind: 'drop', x: c.x + rand(-3, 3), y: GROUND + c.z - 20, vy: 10, g: 100, life: 0.4, size: 0.7, col: '#7FC3E8' }); }
    if (c.moving) c.z += clamp(c.zT - c.z, -3 * dt, 3 * dt);
    c.zScale = 0.95 + c.z * 0.008;
    // squash and stretch spring
    c.sqV += (-170 * c.sq - 9 * c.sqV) * dt; c.sq += c.sqV * dt;
    if (Math.abs(c.sq) < 0.001 && Math.abs(c.sqV) < 0.01) c.sq = c.sqV = 0;
    if (c.bubble) { c.bubble.t += dt; if (c.bubble.t > c.bubble.life) c.bubble = null; }
    if (c.cheerT > 0) { c.cheerT -= dt; if (c.cheerT <= 0) { c.busy = false; reset(c); } continue; }
    if (c.busy) continue;
    if (!c.script) c.script = brain(c);
    if (c.script && c.script.next().done) c.script = null;
  }
  for (let i = scenes.length - 1; i >= 0; i--) {
    const s = scenes[i];
    if (s.gen.next().done) {
      scenes.splice(i, 1);
      for (const c of s.cast) { c.busy = false; reset(c); c.torch = false; }
    }
  }
  // ambient: birds, gulls, puddles
  for (const g of gulls) { g.t += dt; if (g.state === 'out') { g.x -= 60 * dt; g.y -= 22 * dt; } }
  gulls = gulls.filter((g) => g.x > camX - 40 && g.y > -30);
  for (const b of birds) {
    b.t += dt;
    if (b.state === 'in' && b.host) { const tx = b.host.x + 1, ty = GROUND + b.host.z - 40 * PERSON[b.host.who].size; b.x += (tx - b.x) * Math.min(1, dt * 3); b.y += (ty - b.y) * Math.min(1, dt * 3); if (Math.abs(b.x - tx) < 1) b.state = 'perch'; }
    else if (b.state === 'perch' && b.host) { b.x = b.host.x + 1; b.y = GROUND + b.host.z - 40 * PERSON[b.host.who].size; }
    else { b.state = 'out'; b.x += 50 * dt; b.y -= 30 * dt; }
  }
  birds = birds.filter((b) => b.y > -20);
  // fireflies on summer nights, leaves in the wind
  if (windNow() > 0.3 && Math.random() < dt * 4 * windNow()) emit({ kind: 'leaf', x: camX - 5, y: rand(40, 120), vx: rand(40, 70), vy: rand(-5, 8), life: vw / 50, size: 1.6, col: pick([P.leaf, '#E9A43A', '#7DBE6A']), rot: rand(0, 6), vr: rand(-4, 4) });
  if (darkness() > 0.7 && S.weather === 'clear' && Math.random() < dt * 1.5) emit({ kind: 'firefly', x: camX + rand(0, vw), y: rand(95, 135), vx: rand(-3, 3), vy: rand(-3, 3), life: rand(3, 6), size: 1, glow: true });
  for (const t of trees) t.shake *= Math.pow(0.05, dt);
  pile.sq *= Math.pow(0.01, dt); pebble.sq *= Math.pow(0.01, dt);
  for (const p of parts) {
    p.t += dt;
    if (p.kind === 'block' || p.kind === 'snowball') {
      const k = clamp(p.t / p.life, 0, 1);
      p.x = lerp(p.sx, p.tx, k); p.y = lerp(p.sy, p.ty, k) - Math.sin(k * Math.PI) * 18;
      if (p.kind === 'block' && k >= 1 && !p.done) { p.done = true; pile.sq = 1; gain(Math.round(p.amount), p.tx, p.ty - 4); if (inView(p.tx)) sfx.coin(); sparkle(p.tx, p.ty, 3); }
      continue;
    }
    if (p.kind === 'orbit' || p.kind === 'appleFall' || p.kind === 'bigblock' || p.kind === 'flash') continue;
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.kind === 'leaf') { p.vx += Math.sin(p.t * 3 + p.size) * 6 * dt; p.vy = Math.min(p.vy, 9); if (p.y > GROUND + 6) { p.vy = 0; p.vx *= 0.9; p.g = 0; } }
    if (p.kind === 'firefly') { p.vx += rand(-8, 8) * dt; p.vy += rand(-8, 8) * dt; }
    if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -0.4; p.vx *= 0.6; }
  }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1);
  for (const f of floats) f.t += dt;
  while (floats.length && floats[0].t > 1.3) floats.shift();
  // camera follows the action when you're not dragging it
  const maxC = Math.max(0, W - vw);
  if (!pointer && realT - lastUser > 6 && focusX != null && maxC > 0) camX += (clamp(focusX - vw / 2, 0, maxC) - camX) * Math.min(1, rdt * 1.2);
  camX = clamp(camX, 0, maxC);
  // clip mode builds things on its own so the clip shows the town growing
  if (CLIP) { const g = nextGoal(); if (S.blocks >= g.cost && !buyPending) { buyPending = true; setTimeout(() => { buyPending = false; buy(g.id); }, 900); } }
  if (++hudTick % 4 === 0) updateHud();
  saveTick += rdt; if (saveTick > 10) { saveTick = 0; saveState(); }
}
let buyPending = false;

// ---------- render
function render() {
  const k = scale * dpr;
  const [top, bot] = skyAt(S.tod);
  const dk = darkness();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sg = ctx.createLinearGradient(0, 0, 0, cv.height * 0.75);
  sg.addColorStop(0, css(top)); sg.addColorStop(1, css(bot));
  ctx.fillStyle = sg; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // sun (screen space, units)
  ctx.setTransform(k, 0, 0, k, 0, -Y0 * k);
  const u = (S.tod - 0.2) / 0.68;
  if (u > 0 && u < 1 && dk < 0.95) {
    const sx = vw * (0.12 + 0.76 * u), sy = 96 - Math.sin(u * Math.PI) * 62;
    ctx.globalAlpha = 1 - wInt * 0.7;
    const sun = ctx.createRadialGradient(sx, sy, 2, sx, sy, 26);
    sun.addColorStop(0, 'rgba(255,240,190,0.55)'); sun.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = sun; ctx.fillRect(sx - 26, sy - 26, 52, 52);
    circle(ctx, sx, sy, 8, dusk() > 0.3 ? '#FFC07A' : '#FFE68A', null);
    ctx.globalAlpha = 1;
  }
  // clouds drift (slow parallax)
  const dark = wInt * (S.weather === 'rain' ? 0.8 : S.weather === 'snow' ? 0.35 : S.weather === 'cloudy' ? 0.45 : 0.1);
  const nClouds = 4 + Math.round(wInt * (S.weather === 'clear' ? 0 : 5));
  for (let i = 0; i < Math.min(nClouds, clouds.length); i++) {
    const cl = clouds[i];
    cl.u += (0.002 + windNow() * 0.012) * cl.sp * DT * 2;
    const span = vw + 120;
    cl.x = ((cl.u * span - camX * 0.1) % span + span) % span - 60;
    drawCloud(ctx, cl, dark);
  }
  // hills with parallax and a touch of haze
  const haze = css(bot);
  drawHill(0.25, (x) => 96 - (Math.sin(x * 0.0042 + 1) * 13 + Math.sin(x * 0.011 + 2) * 6 + Math.sin(x * 0.027) * 2.5), mix('#9DC4A9', '#9DC4A9', 0), 0.5, bot);
  drawHill(0.5, (x) => 114 - (Math.sin(x * 0.0072 + 4) * 7 + Math.sin(x * 0.017 + 1) * 4.5 + Math.sin(x * 0.033) * 2), '#7DB66C', 0.22, bot, true);
  void haze;
  // the world
  ctx.setTransform(k, 0, 0, k, -camX * k, -Y0 * k);
  drawGround();
  const tAnim = T;
  const wind = windNow();
  for (const t of trees) if (t.x > camX - 40 && t.x < camX + vw + 40) drawTree(ctx, t, tAnim, wind, snowCover);
  drawBench();
  drawLamp();
  const lights = dk > 0.35;
  const occupied = chars.some((c) => c.hidden && c.inside);
  const st = (id) => Object.assign(bstate[id], { snow: snowCover, lights: id === 'house' ? lights && occupied && S.tod > 0.7 && S.tod < 0.97 : lights, grow: 0.5 + 0.5 * Math.min(1, S.total / 400), pumpkin: S.pumpkin, floors: 1 + S.floors, wind });
  if (!S.built.house || true) drawTent(ctx, tentX(), tAnim, lights && !S.built.house && occupied);
  const ghost = BUILDINGS.find((b) => !S.built[b.id]);
  for (const b of BUILDINGS) {
    const x = ox + b.x;
    if (x < camX - 120 || x > camX + vw + 120) continue;
    if (!S.built[b.id]) { if (b === ghost) drawGhost(ctx, b, x, tAnim); continue; }
    const s = st(b.id);
    const pop = easeOutBack(clamp(s.pop, 0, 1));
    ctx.save(); ctx.translate(x, GROUND);
    const w = s.wob * Math.sin(realT * 30) * 0.05;
    ctx.scale((0.4 + 0.6 * pop) * (1 + w), pop * (1 - w)); ctx.translate(-x, -GROUND);
    ({ house: drawHouse, garden: drawGarden, workshop: drawWorkshop, cafe: drawCafe, treehouse: drawTreehouse, tower: drawTower })[b.id](ctx, x, tAnim, s);
    ctx.restore();
  }
  drawPile();
  // pebble
  ctx.save(); ctx.translate(pebble.x, GROUND + pebble.z); ctx.scale(1 + pebble.sq * 0.3, 1 - pebble.sq * 0.3);
  ctx.fillStyle = '#9A93A3'; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(0, -1, 2, 1.4, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  // characters, back to front
  const vis = chars.filter((c) => !c.hidden).sort((a, b) => a.z - b.z);
  for (const c of vis) {
    if (c.x < camX - 30 || c.x > camX + vw + 30) continue;
    let x = c.x, y = GROUND + c.z + c.yOff;
    if (c.onTower) { x = bstate.tower.topX || bx('tower'); y = bstate.tower.topY || GROUND - 40; }
    if (!c.onTower && !c.rot) shadow(ctx, x, GROUND + c.z, c.kind === 'person' ? 6 : 7, 0.18);
    const umb = isRaining() && c.kind === 'person' && !c.tool && !c.carry && !c.rot && c.act !== 'sit' && c.act !== 'chop' && !c.onTower;
    if (umb) { c.tool = 'umbrella'; c.act = c.moving ? c.act : 'umbrella'; }
    if (c.kind === 'person') drawPerson(ctx, c, x, y, T);
    else if (c.kind === 'dog') drawDog(ctx, c, x, y, T);
    else drawCat(ctx, c, x, y, T);
    if (umb) { c.tool = null; if (c.act === 'umbrella') c.act = 'idle'; }
  }
  for (const b of birds) drawBird(ctx, b, T);
  for (const g of gulls) drawGull(ctx, g, T);
  drawParts(false);
  // foreground grass tufts
  for (const [x, y, flower, s] of tufts) {
    if (x < camX - 5 || x > camX + vw + 5) continue;
    const sw = Math.sin(T * 2 + x) * 0.6 + wind * 1.5;
    ctx.strokeStyle = snowCover > 0.5 ? '#E6EEF8' : P.grassDark; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(x - 1.5 * s, y); ctx.lineTo(x - 2.4 * s + sw, y - 3.5 * s); ctx.moveTo(x, y); ctx.lineTo(x + sw, y - 4.5 * s); ctx.moveTo(x + 1.5 * s, y); ctx.lineTo(x + 2.4 * s + sw, y - 3.2 * s); ctx.stroke();
    if (flower && snowCover < 0.5) circle(ctx, x + sw, y - 4.8 * s, 1.1, flower, P.ink, 0.4);
  }
  drawWeather();
  // night falls: tint everything, then let the lights glow
  const tint = mixArr(mixArr([255, 255, 255], [96, 96, 170], dk * 0.82), [255, 196, 160], dusk() * 0.35);
  const rainT = isRaining() ? 0.12 : 0;
  if (dk > 0.01 || dusk() > 0.01 || rainT) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = css(mixArr(tint, [200, 205, 215], rainT)); ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (dk > 0.05) {
    ctx.setTransform(k, 0, 0, k, 0, -Y0 * k);
    // stars and moon
    for (const [x, y, ph, s] of stars) { const a = dk * (0.5 + 0.5 * Math.sin(T * 1.5 + ph)) * (1 - wInt * 0.8); if (a > 0.05) { ctx.fillStyle = `rgba(255,250,230,${a})`; ctx.fillRect(x, y, s, s); } }
    const mu = ((S.tod + 0.14) % 1) / 0.36;
    if (mu > 0 && mu < 1) { const mx = vw * (0.15 + 0.7 * mu), my = 74 - Math.sin(mu * Math.PI) * 40; ctx.globalAlpha = dk * (1 - wInt * 0.6); circle(ctx, mx, my, 6.5, '#FFF4CF', null); circle(ctx, mx + 2.6, my - 1.6, 5.6, css(top), null); ctx.globalAlpha = 1; }
    ctx.setTransform(k, 0, 0, k, -camX * k, -Y0 * k);
    ctx.globalCompositeOperation = 'lighter';
    drawGlows(dk);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.setTransform(k, 0, 0, k, -camX * k, -Y0 * k);
  drawParts(true);
  drawBubbles();
  for (const f of floats) {
    const a = 1 - Math.max(0, f.t - 0.8) / 0.5, y = f.y - easeOutCubic(Math.min(1, f.t)) * 14;
    ctx.font = '700 8px Fredoka, ui-rounded, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = a; ctx.lineWidth = 2.4; ctx.strokeStyle = P.ink; ctx.strokeText(f.text, f.x, y); ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, y); ctx.globalAlpha = 1;
  }
}

function drawHill(par, fn, col, hazeK, bot, pines) {
  const k = scale * dpr;
  const off = camX * par;
  ctx.setTransform(k, 0, 0, k, 0, -Y0 * k);
  ctx.beginPath(); ctx.moveTo(-2, WH);
  for (let x = -2; x <= vw + 8; x += 6) ctx.lineTo(x, fn(x + off));
  ctx.lineTo(vw + 8, WH); ctx.closePath();
  ctx.fillStyle = css(mixArr(rgb(col), bot, hazeK)); ctx.fill();
  if (pines) {
    ctx.fillStyle = css(mixArr(rgb('#5E9A5C'), bot, hazeK));
    const s0 = Math.floor(off / 23) * 23;
    for (let wx = s0; wx < off + vw + 23; wx += 23) {
      const h = (Math.sin(wx * 12.9898) * 43758.5453) % 1;
      if (Math.abs(h) < 0.45) continue;
      const x = wx - off, y = fn(wx) + 1.5, s = 3 + Math.abs(h) * 3;
      ctx.beginPath(); ctx.moveTo(x - s * 0.55, y); ctx.lineTo(x, y - s * 1.9); ctx.lineTo(x + s * 0.55, y); ctx.fill();
    }
  }
  if (snowCover > 0.1) { ctx.globalAlpha = snowCover * 0.6; ctx.strokeStyle = '#F4F8FF'; ctx.lineWidth = 2.2; ctx.beginPath(); for (let x = -2; x <= vw + 8; x += 6) ctx.lineTo(x, fn(x + off) + 0.8); ctx.stroke(); ctx.globalAlpha = 1; }
}

function drawGround() {
  const x0 = camX - 4, x1 = camX + vw + 4;
  ctx.fillStyle = P.grass; ctx.fillRect(x0, GROUND - 3, x1 - x0, WH - GROUND + 3);
  // a soft back edge
  ctx.fillStyle = P.grass2; ctx.fillRect(x0, GROUND - 3, x1 - x0, 1.6);
  // path
  ctx.fillStyle = P.path;
  ctx.beginPath(); ctx.moveTo(x0, GROUND + 1.2);
  for (let x = Math.floor(x0 / 10) * 10; x <= x1 + 10; x += 10) ctx.lineTo(x, GROUND + 1.2 + Math.sin(x * 0.13) * 0.5);
  for (let x = Math.ceil(x1 / 10) * 10; x >= x0 - 10; x -= 10) ctx.lineTo(x, GROUND + 11 + Math.sin(x * 0.09 + 2) * 0.8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.path2;
  for (let x = Math.floor(x0 / 17) * 17; x < x1; x += 17) { const h = Math.abs(Math.sin(x * 7.1)); if (h > 0.5) { ctx.beginPath(); ctx.ellipse(x, GROUND + 4 + h * 5, 1.2 + h, 0.6, 0, 0, 7); ctx.fill(); } }
  // puddles
  if (wet > 0.05) for (const [px, pz, pw] of puddles) {
    const x = ox + px; if (x < x0 - 20 || x > x1 + 20) continue;
    ctx.globalAlpha = wet * 0.8; ctx.fillStyle = '#9DBFD6'; ctx.beginPath(); ctx.ellipse(x, GROUND + pz, pw * wet, 1.6 * wet, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - pw * 0.3 * wet, GROUND + pz - 0.5, pw * 0.4 * wet, 0.4); ctx.globalAlpha = 1;
  }
  // front soil band
  ctx.fillStyle = P.soil; ctx.fillRect(x0, 150, x1 - x0, 12);
  ctx.fillStyle = P.grass; ctx.beginPath(); ctx.moveTo(x0, 149);
  for (let x = Math.floor(x0 / 6) * 6; x <= x1 + 6; x += 6) ctx.quadraticCurveTo(x + 3, 153.5, x + 6, 150);
  ctx.lineTo(x1 + 6, 140); ctx.lineTo(x0, 140); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.soil2;
  for (let x = Math.floor(x0 / 13) * 13; x < x1; x += 13) { const h = Math.abs(Math.sin(x * 3.7)); ctx.beginPath(); ctx.ellipse(x + h * 6, 155 + h * 3, 1.3 + h, 0.8, 0, 0, 7); ctx.fill(); }
  if (snowCover > 0.02) { ctx.fillStyle = `rgba(246,250,255,${snowCover * 0.85})`; ctx.fillRect(x0, GROUND - 3, x1 - x0, 24); }
}
function drawBench() {
  const x = benchX(), y = GROUND + 3;
  shadow(ctx, x, y + 1, 11, 0.12);
  rrect(ctx, x - 10, y - 12, 20, 2.4, 0.6, P.wood, P.ink, 0.9);
  rrect(ctx, x - 11, y - 7, 22, 2, 0.6, P.wood, P.ink, 0.9);
  for (const d of [-8, 8]) line(ctx, x + d, y - 5, x + d, y, 1.1);
  line(ctx, x - 9, y - 9.6, x - 9, y - 7, 1); line(ctx, x + 9, y - 9.6, x + 9, y - 7, 1);
}
function drawLamp() {
  const x = lampX();
  line(ctx, x, GROUND, x, GROUND - 32, 1.4, '#3E3350');
  rrect(ctx, x - 2.6, GROUND - 38, 5.2, 6, 1, darkness() > 0.35 ? '#FFE39A' : '#E8EEF2', P.ink, 1);
  poly(ctx, [x - 3.6, GROUND - 38, x, GROUND - 41.5, x + 3.6, GROUND - 38], '#3E3350', P.ink, 0.8);
}
function drawPile() {
  const x = pileX(), y = GROUND + 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(1 + pile.sq * 0.12, 1 - pile.sq * 0.12); ctx.translate(-x, -y);
  shadow(ctx, x, y, 16);
  // crate
  rrect(ctx, x - 13, y - 9, 26, 9, 1, '#B58A62', P.ink, 1.1);
  line(ctx, x - 13, y - 4.5, x + 13, y - 4.5, 0.6, 'rgba(0,0,0,0.25)');
  line(ctx, x - 13, y - 9, x + 13, y, 0.7, 'rgba(0,0,0,0.2)');
  // the blocks, stacked: more blocks, bigger pile
  let n = pileCount(), row = 6, yy = y - 9;
  while (n > 0) {
    const inRow = Math.min(row, n);
    const w = inRow * 4.4;
    for (let i = 0; i < inRow; i++) cube(ctx, x - w / 2 + i * 4.4 - 1, yy, 4);
    n -= inRow; row = Math.max(1, row - 1); yy -= 4.6;
  }
  ctx.restore();
}
function drawWeather() {
  if (S.weather === 'rain' && wInt > 0.05) {
    ctx.strokeStyle = 'rgba(170,200,230,0.55)'; ctx.lineWidth = 0.6; ctx.beginPath();
    const n = Math.floor(vw / 5 * wInt), w = windNow();
    for (let i = 0; i < n; i++) {
      const sx = (i * 73.13) % 1, sy = (i * 31.7) % 1;
      const x = camX + ((sx * (vw + 20) + T * 30 * w + i) % (vw + 20)) - 10;
      const y = ((sy * 170 + T * 190) % 170) - 10;
      ctx.moveTo(x, y); ctx.lineTo(x - 1.5 - w * 3, y + 5);
    }
    ctx.stroke();
  }
  if (S.weather === 'snow' && wInt > 0.05) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const n = Math.floor(vw / 7 * wInt);
    for (let i = 0; i < n; i++) {
      const sx = (i * 73.13) % 1, sy = (i * 31.7) % 1;
      const x = camX + ((sx * (vw + 20) + Math.sin(T + i) * 6) % (vw + 20)) - 10;
      const y = ((sy * 170 + T * (12 + (i % 5) * 3)) % 170) - 10;
      ctx.beginPath(); ctx.arc(x, y, 0.7 + (i % 3) * 0.35, 0, 7); ctx.fill();
    }
  }
}
function glow(x, y, r, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,200,110,${a})`); g.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function drawGlows(dk) {
  const a = dk * 0.55;
  glow(lampX(), GROUND - 35, 26, a);
  if (S.built.house && bstate.house.lights) { const x = bx('house'); glow(x - 16.5, GROUND - 21, 16, a); glow(x + 16.5, GROUND - 21, 16, a); glow(x, GROUND - 42, 9, a * 0.7); }
  if (!S.built.house && chars.some((c) => c.hidden && c.inside)) glow(tentX(), GROUND - 6, 14, a * 0.8);
  if (S.built.workshop) glow(bx('workshop') - 4, GROUND - 11, 14, a * 0.6);
  if (S.built.cafe) { const x = bx('cafe'); glow(x, GROUND - 16, 18, a * 0.8); for (const [bx_, by] of bstate.cafe.bulbs || []) glow(bx_, by, 5, a); }
  if (S.built.treehouse) glow(bx('treehouse') + 6, GROUND - 59, 10, a * 0.7);
  if (S.built.tower) { const x = bstate.tower.topX || bx('tower'); for (let i = 0; i < 1 + S.floors; i++) glow(x, GROUND - 7 - i * 15, 12, a * 0.5); }
  const f = person('finn');
  if (f && f.torch && !f.hidden) {
    const x = f.x + f.dir * 6, y = GROUND + f.z - 16;
    const g = ctx.createRadialGradient(x, y, 0, x + f.dir * 22, y + 6, 30);
    g.addColorStop(0, 'rgba(255,240,180,0.55)'); g.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + f.dir * 44, y - 10); ctx.lineTo(x + f.dir * 44, y + 14); ctx.closePath(); ctx.fill();
  }
}
function shootingStar() { emit({ kind: 'shoot', x: camX + vw * rand(0.2, 0.6), y: rand(8, 24), vx: rand(110, 150), vy: rand(30, 45), life: 0.9, glow: true }); }
function drawParts(glowLayer) {
  for (const p of parts) {
    if (!!p.glow !== glowLayer) continue;
    const a = clamp(1 - p.t / p.life, 0, 1);
    switch (p.kind) {
      case 'chip': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.restore(); break;
      case 'leaf': ctx.save(); ctx.globalAlpha = Math.min(1, a * 3); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, 7); ctx.fill(); ctx.restore(); break;
      case 'dust': ctx.globalAlpha = a * 0.9; circle(ctx, p.x, p.y, p.size * (1 + p.t * 2), p.col, null); ctx.globalAlpha = 1; break;
      case 'star': ctx.globalAlpha = a; starShape(p.x, p.y, p.size, p.col); ctx.globalAlpha = 1; break;
      case 'orbit': { for (let i = 0; i < 1; i++) { const ang = p.rot + p.t * 7; starShape(p.x + Math.cos(ang) * 6, p.y - 4 + Math.sin(ang) * 2, 1.3, P.gold); } break; }
      case 'confetti': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.globalAlpha = Math.min(1, a * 2); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); break;
      case 'heart': ctx.globalAlpha = a; heartShape(p.x, p.y, p.size); ctx.globalAlpha = 1; break;
      case 'z': ctx.globalAlpha = a; ctx.font = `600 ${p.size + p.t * 1.5}px Fredoka, ui-rounded, sans-serif`; ctx.fillStyle = '#fff'; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.strokeText('z', p.x, p.y); ctx.fillText('z', p.x, p.y); ctx.globalAlpha = 1; break;
      case 'note': ctx.globalAlpha = a; ctx.font = `600 ${p.size + 2}px Fredoka, ui-rounded, sans-serif`; ctx.fillStyle = P.ink; ctx.fillText('♪', p.x, p.y); ctx.globalAlpha = 1; break;
      case 'drop': ctx.fillStyle = p.col; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.7, 0, 7); ctx.fill(); ctx.globalAlpha = 1; break;
      case 'steam': ctx.globalAlpha = a * 0.7; circle(ctx, p.x + Math.sin(p.t * 4) * 1.2, p.y, p.size * (1 + p.t), '#fff', null); ctx.globalAlpha = 1; break;
      case 'block': cube(ctx, p.x - p.size / 2, p.y, p.size); break;
      case 'snowball': circle(ctx, p.x, p.y, 1.6, '#fff', P.ink, 0.6); break;
      case 'apple': case 'appleFall': circle(ctx, p.x, p.y, 1.6, '#D9473C', P.ink, 0.5); break;
      case 'bigblock': cube(ctx, p.x - 6, p.y, 12); break;
      case 'cap': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.t * 9); ctx.beginPath(); ctx.arc(0, 0, 4, Math.PI, 0); ctx.closePath(); ctx.fillStyle = P.rob; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke(); rrect(ctx, 1, -1.2, 5, 1.6, 0.6, P.rob, P.ink, 0.7); ctx.restore(); break;
      case 'flash': ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#fff'; ctx.fillRect(camX - 5, Y0, vw + 10, WH); ctx.globalAlpha = 1; break;
      case 'firefly': { const fa = Math.sin(p.t * 3) * 0.5 + 0.5; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 4); g.addColorStop(0, `rgba(230,255,140,${fa * a})`); g.addColorStop(1, 'rgba(230,255,140,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); break; }
      case 'shoot': { ctx.strokeStyle = `rgba(255,250,220,${a})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.15, p.y - p.vy * 0.15); ctx.stroke(); break; }
      default: break;
    }
  }
}
function starShape(x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.42 : s * 1.3, a = (i * Math.PI) / 4; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
}
function heartShape(x, y, s) {
  ctx.fillStyle = '#E2557A'; ctx.beginPath(); ctx.moveTo(x, y + s);
  ctx.bezierCurveTo(x - s * 2, y - s * 0.4, x - s * 0.8, y - s * 1.8, x, y - s * 0.6);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.8, x + s * 2, y - s * 0.4, x, y + s); ctx.fill();
}
// speech bubbles: never on top of each other, always readable
function drawBubbles() {
  const list = [];
  for (const c of chars) {
    if (!c.bubble || (c.hidden && !c.onTower)) continue;
    const size = c.kind === 'person' ? PERSON[c.who].size : 0.5;
    let x = c.x, headY = GROUND + c.z + c.yOff - 40 * size - 4;
    if (c.onTower) { x = bstate.tower.topX || x; headY = (bstate.tower.topY || 80) - 42; }
    if (c.rot) headY = GROUND + c.z - 14;
    if (c.hidden && c.who === 'finn' && S.built.treehouse) { x = bx('treehouse') + 6; headY = GROUND - 72; }
    list.push({ c, x, y: headY });
  }
  list.sort((a, b) => b.c.bubble.t - a.c.bubble.t);
  ctx.font = '600 9.2px Fredoka, ui-rounded, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const placed = [];
  for (const it of list) {
    const b = it.c.bubble;
    const w = ctx.measureText(b.text).width + 10, h = 14;
    let x = clamp(it.x, camX + w / 2 + 2, camX + vw - w / 2 - 2), y = Math.max(Y0 + h / 2 + 6, it.y - h / 2);
    // stack upwards; when there is no room left, the newest line waits (never covers a face)
    let blocked = false;
    for (let tries = 0; tries < 4; tries++) {
      const hit = placed.find((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 2 && Math.abs(p.y - y) < h + 1);
      if (!hit) break;
      y = hit.y - h - 3;
      if (y < Y0 + h / 2 + 2) { blocked = true; break; }
    }
    if (blocked) continue;
    placed.push({ x, y, w });
    const appear = easeOutBack(clamp(b.t / 0.2, 0, 1));
    const a = clamp((b.life - b.t) / 0.25, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + h / 2); ctx.scale(appear, appear); ctx.translate(-x, -(y + h / 2));
    // tail towards the speaker
    const tx = clamp(it.x, x - w / 2 + 4, x + w / 2 - 4);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = P.ink; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 5.5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx - 2.6, y + h / 2 - 0.6); ctx.lineTo(tx + (it.x - x > 0 ? 1.5 : -1.5), y + h / 2 + 3.6); ctx.lineTo(tx + 2.6, y + h / 2 - 0.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx - 2.6, y + h / 2); ctx.lineTo(tx + (it.x - x > 0 ? 1.5 : -1.5), y + h / 2 + 3.6); ctx.lineTo(tx + 2.6, y + h / 2); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.fillText(b.text, x, y + 0.4);
    ctx.restore();
  }
}

// ---------- sound: tiny synth blips, off until you turn them on
const AU = { ctx: null, master: null, lastBabble: 0 };
function audio() {
  if (!S.sound) return null;
  try {
    if (!AU.ctx) { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.2; AU.master.connect(AU.ctx.destination); }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
  } catch (e) { return null; }
  return AU.ctx;
}
function audioWake() { if (S.sound) audio(); }
function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.03);
}
function noise(dur, vol, freq) {
  const a = audio(); if (!a) return;
  const len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(AU.master); src.start();
}
const VOICE = { rob: 190, lena: 300, mia: 340, finn: 470, oma: 260, biscuit: 150, pickle: 600 };
const sfx = {
  pop: () => tone(620, 0.09, 'sine', 0.22, 1.6),
  coin: () => { tone(988, 0.06, 'triangle', 0.08); tone(1480, 0.1, 'triangle', 0.07, 0, 0.05); },
  chop: () => noise(0.07, 0.35, 700),
  tok: () => tone(820, 0.04, 'square', 0.04, 0.6),
  thud: () => { tone(110, 0.2, 'sine', 0.35, 0.5); noise(0.08, 0.2, 300); },
  boing: () => tone(260, 0.22, 'sine', 0.2, 2.3),
  build: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.14, 0, i * 0.09)),
  gull: () => { tone(1500, 0.18, 'sawtooth', 0.03, 0.6); tone(1400, 0.2, 'sawtooth', 0.03, 0.55, 0.22); },
  splash: () => noise(0.25, 0.3, 1600),
  babble: (who, n) => {
    if (!S.sound || realT - AU.lastBabble < 0.35) return; AU.lastBabble = realT;
    const p = VOICE[who] || 300;
    if (who === 'biscuit' || who === 'pickle') return;
    for (let i = 0; i < n; i++) tone(p * rand(0.85, 1.3), 0.055, 'triangle', 0.05, rand(0.9, 1.15), i * 0.075);
  },
};

// ---------- HUD and menus (plain DOM over the canvas)
const $ = (id) => document.getElementById(id);
const hud = { num: $('num'), rate: $('rate'), goal: $('goalName'), bar: $('goalBar'), badge: $('buildBadge'), counter: $('counter') };
function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k']];
  for (const [v, s] of u) if (n >= v) return (n / v).toFixed(n / v < 100 ? 1 : 0).replace(/\.0$/, '') + s;
  return String(n);
}
let lastNum = -1, bumpAt = 0;
function hudBump() { bumpAt = realT; }
function updateHud(force) {
  const n = Math.floor(S.blocks);
  if (n !== lastNum || force) { hud.num.textContent = fmt(n); lastNum = n; }
  hud.rate.textContent = `+${incomeEMA < 10 ? incomeEMA.toFixed(1) : fmt(incomeEMA)}/s`;
  const g = nextGoal();
  const goalText = `Next: ${g.name}`;
  if (hud.goal.textContent !== goalText) hud.goal.textContent = goalText;
  hud.bar.style.transform = `scaleX(${clamp(S.blocks / g.cost, 0, 1).toFixed(3)})`;
  const can = S.blocks >= g.cost;
  hud.badge.hidden = !can;
  $('bBuild').classList.toggle('ready', can);
  if (realT - bumpAt < 0.12) { hud.counter.classList.remove('bump'); void hud.counter.offsetWidth; hud.counter.classList.add('bump'); bumpAt = -1; }
  if (!$('buildPanel').hidden) updateBuildRows();
}
let toastTimer = 0;
function toast(text) {
  const el = $('toast'); el.textContent = text; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
}
function renderBuild() {
  const list = $('buildList');
  list.replaceChildren();
  const g = nextGoal();
  const rows = [];
  for (const b of BUILDINGS) {
    if (S.built[b.id]) rows.push({ id: b.id, name: b.name, desc: b.desc, done: true });
    else if (b.id === g.id) rows.push({ id: b.id, name: b.name, desc: b.desc, cost: b.cost });
    else rows.push({ id: b.id, name: '???', desc: 'Build the one before it first.', locked: true, cost: b.cost });
  }
  if (S.built.tower) rows.push({ id: 'floor', name: g.name, desc: `Adds ${ROOM_NAMES[g.room]}. Yes, really.`, cost: g.cost, thumb: 'floor' });
  for (const r of rows) {
    const li = document.createElement('li');
    li.className = 'row' + (r.done ? ' done' : '') + (r.locked ? ' locked' : '');
    li.dataset.id = r.id;
    const th = document.createElement('canvas'); th.className = 'thumb';
    li.append(th);
    const txt = document.createElement('div'); txt.className = 'txt';
    const nm = document.createElement('b'); nm.textContent = r.name;
    const ds = document.createElement('span'); ds.textContent = r.desc;
    txt.append(nm, ds); li.append(txt);
    if (r.done) { const ok = document.createElement('i'); ok.className = 'built'; ok.textContent = 'Built'; li.append(ok); }
    else if (!r.locked) {
      const btn = document.createElement('button'); btn.className = 'buy'; btn.dataset.cost = r.cost;
      const ic = document.createElement('i'); ic.className = 'blk';
      btn.append(ic, document.createTextNode(fmt(r.cost)));
      btn.addEventListener('click', () => buy(r.id));
      li.append(btn);
    } else { const lk = document.createElement('i'); lk.className = 'built'; lk.textContent = fmt(r.cost); li.append(lk); }
    list.append(li);
    requestAnimationFrame(() => { if (!r.locked) drawThumb(th, r.thumb || r.id); else drawLockedThumb(th); });
  }
  updateBuildRows();
}
function drawLockedThumb(cv2) {
  const c2 = cv2.getContext('2d'); const d = Math.min(2, window.devicePixelRatio || 1);
  cv2.width = 56 * d; cv2.height = 42 * d; c2.setTransform(d, 0, 0, d, 0, 0);
  c2.fillStyle = 'rgba(34,30,38,0.08)'; c2.beginPath(); c2.roundRect(8, 6, 40, 32, 6); c2.fill();
  c2.fillStyle = 'rgba(34,30,38,0.35)'; c2.font = '700 18px Fredoka, sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('?', 28, 23);
}
function updateBuildRows() {
  for (const btn of document.querySelectorAll('#buildList .buy')) btn.disabled = S.blocks < Number(btn.dataset.cost);
}
function togglePanel(id, force) {
  for (const pid of ['buildPanel', 'menuPanel']) {
    const el = $(pid);
    const open = pid === id ? (force !== undefined ? force : el.hidden) : false;
    el.hidden = !open;
    $(pid === 'buildPanel' ? 'bBuild' : 'bMenu').setAttribute('aria-expanded', String(open));
  }
  if (!$('buildPanel').hidden) renderBuild();
  if (!$('menuPanel').hidden) renderMenu();
}
function renderMenu() {
  $('optSound').checked = S.sound;
  for (const b of document.querySelectorAll('[data-speed]')) b.classList.toggle('on', Number(b.dataset.speed) === S.speed);
  for (const b of document.querySelectorAll('[data-view]')) b.classList.toggle('on', b.dataset.view === currentView);
  $('optClip').textContent = CLIP ? 'Leave clip mode' : 'Clip mode (for videos)';
}
$('bBuild').addEventListener('click', () => togglePanel('buildPanel'));
$('bMenu').addEventListener('click', () => togglePanel('menuPanel'));
$('bSound').addEventListener('click', () => setSound(!S.sound));
$('optSound').addEventListener('change', (e) => setSound(e.target.checked));
function setSound(on) {
  S.sound = on; saveState();
  $('bSound').classList.toggle('on', on); $('bSound').setAttribute('aria-pressed', String(on));
  $('bSound').setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
  if (on) { audio(); sfx.pop(); }
  renderMenu();
}
for (const b of document.querySelectorAll('[data-speed]')) b.addEventListener('click', () => { S.speed = Number(b.dataset.speed); saveState(); renderMenu(); });
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => setView(b.dataset.view));
$('optClip').addEventListener('click', () => { const u = new URL(location.href); if (CLIP) u.searchParams.delete('clip'); else u.searchParams.set('clip', '1'); location.href = u.toString(); });
let resetArmed = false;
$('optReset').addEventListener('click', () => {
  if (!resetArmed) { resetArmed = true; $('optReset').textContent = 'Tap again to start over'; setTimeout(() => { resetArmed = false; $('optReset').textContent = 'Start a new town'; }, 3000); return; }
  try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved */ }
  location.reload();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') togglePanel(null); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pop') && !e.target.closest('.hbtn')) togglePanel(null); });

let currentView = 'desk';
function setView(v) {
  currentView = v; S.view = v; saveState();
  document.body.dataset.view = v;
  requestAnimationFrame(resize);
  renderMenu();
}

// ---------- start, loop, offline progress
function spawnFamily() {
  const order = ['rob', 'lena', 'finn', 'mia', 'oma', 'biscuit', 'pickle'];
  let i = 0;
  for (const who of order) if (S.members.includes(who)) chars.push(makeChar(who, ox + 250 + (i++) * 26 + rand(-6, 6)));
}
function applyOffline(seconds, label) {
  const s = Math.min(OFFLINE_CAP, seconds);
  if (s < 20) return;
  const got = Math.floor(offlineRate() * s * 0.4);
  if (got <= 0) return;
  S.blocks += got; S.total += got;
  const hrs = Math.floor(s / 3600), mins = Math.round((s % 3600) / 60);
  const span = hrs ? `${hrs}h ${mins}m` : `${mins} min`;
  toast(`${label} ${span}: +${fmt(got)} blocks`);
  setTimeout(() => { const l = person('lena') || person('rob'); if (l && !l.busy) say(l, pick([`We made ${fmt(got)} blocks. Rob "helped".`, `You were gone ${span}. We managed.`, `Welcome back! ${fmt(got)} blocks while you were out.`])); }, 1200);
}
let last = 0, hiddenAt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const el = now - last;
  if (el < 1000 / FPS - 2) return;
  const rdt = Math.min(0.1, el / 1000); last = now;
  DT = rdt * S.speed; T += DT;
  update(DT, rdt);
  render();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); saveState(); }
  else if (hiddenAt) { applyOffline((Date.now() - hiddenAt) / 1000, 'Away for'); hiddenAt = 0; last = performance.now(); }
});
window.addEventListener('pagehide', saveState);
window.addEventListener('resize', resize);

function boot() {
  loadState();
  for (const b of BUILDINGS) bstate[b.id].pop = S.built[b.id] ? 1 : 0;
  const v = Q.get('view') || (Q.has('strip') ? 'strip' : S.view || 'desk');
  currentView = v; document.body.dataset.view = v;
  resize();
  pebble.x = ox + 300;
  spawnFamily();
  if (!CLIP && S.savedAt) applyOffline((Date.now() - S.savedAt) / 1000, 'While you were away');
  $('bSound').classList.toggle('on', S.sound); $('bSound').setAttribute('aria-pressed', String(S.sound));
  updateHud(true);
  if (S.total === 0 && !CLIP) setTimeout(() => { const r = person('rob'); if (r) { focusOn(r.x); say(r, 'Right! Let\'s build a town.'); } setTimeout(() => { const l = person('lena'); if (l) say(l, 'We have a tent and a dog.'); }, 2600); }, 1200);
  requestAnimationFrame(frame);
}
// clock in the mock taskbar
function tick() { const d = new Date(); const el = $('clock'); if (el) el.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
tick(); setInterval(tick, 20000);
// test hook for screenshots and checks
window.__town = { S, chars, scenes, buy, arrive, nextGoal, EVENTS, setSpeed: (v) => { S.speed = v; }, run: (id) => { const e = EVENTS.find((x) => x.id === id); return e && e.ok() ? e.run() : false; }, get T() { return T; } };
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('600 10px Fredoka'), document.fonts.load('700 10px Fredoka')]).catch(() => {}) : Promise.resolve()).then(boot);

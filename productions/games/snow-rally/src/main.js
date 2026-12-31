// Nordlight Rally (working title): twelve courses in four worlds against four rivals, three levels, your own ghost.
import * as THREE from "three";
import { rng, dayKey, dailySeed, untilNextDay, stageName, medalTimes, medalFor, nextMedal, formatTime, formatDelta, GhostRecorder, validGhost, ghostAt, ghostTimeAt, betterGhost, LEVELS as TIERS, LEVEL_KEYS } from "./logic.js";
import { makeTrack, smooth, DS, HALF } from "./track.js";
import { Thumbs } from "./thumbs.js";
import { STEP, makeCar, stepCar, makeDriver, helpSteer, referenceRun, dailyTrack, makeRivals, stepRivals, collide, resetField, respawn } from "./physics.js";
import { U, light, setTime, setWorld, isNight } from "./shade.js";
import { snowNoise } from "./textures.js";
import { buildWorld, makeSky, LAYER_MIRROR, SNOW } from "./world.js";
import { makeCarModel, LIVERIES } from "./car.js";
import { Spray, makeSnowfall, Tracks, Mirror, Post } from "./fx.js";
import { audio } from "./audio.js";
import { platform } from "./platform.js";
import { LABEL } from "./scenery.js";
import { rolled } from "./contact.js";
import { COURSES, ORDER, WORLDS, courseOf } from "./courses.js";
import { openSave } from "./save.js";
import { makeCareerUI, CSS as CAREER_CSS } from "./career-ui.js";
import { standings, eventOf } from "./career.js";
import { newGarage, cleanGarage, specOf, liveryOf, award, countMedals, hasNew, carOf, nextGoal } from "./garage.js";
import { garageSpot } from "./bay.js";
import { makeFrontUI, CSS as FRONT_CSS } from "./front.js";
import { makeMinimap, CSS as MAP_CSS } from "./minimap.js";
import { qualyEnd, qualyRuns, timeAt, gridOf, placesOf } from "./qualify.js";
import { makeGarageUI, CSS as GARAGE_CSS } from "./garage-ui.js";
import { carModel } from "./bodies.js";

const $ = (id) => document.getElementById(id), body = document.body, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const q = new URLSearchParams(location.search), dev = q.has("dev");
const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const svg = (html) => { const t = document.createElement("template"); t.innerHTML = html; return t.content.firstChild; }; // only for the fixed drawings below

// ---------------------------------------------------------------- saves
const load = (k, d) => { try { return JSON.parse(platform.load("rally." + k)) ?? d; } catch { return d; } }, save = (k, v) => platform.save("rally." + k, JSON.stringify(v));

// ---------------------------------------------------------------- quality: starts sensible, steps down on its own when frames take too long
const LEVELS = [
  { dpr: 1, msaa: 0, shadow: 512, trees: false, mirror: 0, bloom: false, shafts: false, blur: 1, lod: 34, spray: 0.45, range: 32 },
  { dpr: 1.4, msaa: 2, shadow: 1024, trees: true, mirror: 0, bloom: true, shafts: false, blur: 4, lod: 48, spray: 0.7, range: 38 },
  { dpr: 1.75, msaa: 4, shadow: 1536, trees: true, mirror: 384, bloom: true, shafts: true, blur: 6, lod: 66, spray: 1, range: 46 },
  { dpr: 2, msaa: 4, shadow: 2048, trees: true, mirror: 640, bloom: true, shafts: true, blur: 8, lod: 88, spray: 1.15, range: 54 },
];
const phone = matchMedia("(pointer:coarse)").matches;
const Q = { level: 3, bad: 0, n: 0, sum: 0, failed: 9 };

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setClearColor(0x8fa6c4, 1); renderer.info.autoReset = false;
$("game").append(renderer.domElement);
{ // software or very weak graphics start at the lowest level
  const gl = renderer.getContext(), e = gl.getExtension("WEBGL_debug_renderer_info"), name = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "";
  Q.level = /swiftshader|llvmpipe|software|basic render/i.test(name) ? 0 : phone ? 1 : 3;
}
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.25, 2400);
const sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), head = new THREE.SpotLight(0xffd9a6, 0, 95, 0.40, 0.85, 1.15);
sun.castShadow = true; sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.09; sun.shadow.camera.near = 1; sun.shadow.camera.far = 330; sun.shadow.radius = 1.8;
for (const l of [sun, hemi, head]) l.layers.enable(LAYER_MIRROR);
scene.add(sun, sun.target, hemi, head, head.target);
U.uNoise.value = snowNoise(); const sky = makeSky(); scene.add(sky);
const spray = new Spray(), snowfall = makeSnowfall(), tracks = new Tracks(renderer), mirror = new Mirror(), post = new Post(renderer);
scene.add(spray.mesh, snowfall);

function applyQuality() {
  const l = LEVELS[Q.level], w = innerWidth, hh = innerHeight, dpr = Math.min(l.dpr, window.devicePixelRatio || 1, Math.sqrt(3.4e6 / (w * hh)));
  renderer.setPixelRatio(Q.level === 0 ? dpr * 0.8 : dpr); renderer.setSize(w, hh, false);
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()); post.setup(s.x, s.y, l); mirror.size(l.mirror);
  if (sun.shadow.mapSize.x !== l.shadow) { sun.shadow.mapSize.set(l.shadow, l.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  const c = sun.shadow.camera; c.left = c.bottom = -l.range; c.right = c.top = l.range; c.updateProjectionMatrix();
  camera.aspect = w / hh; camera.updateProjectionMatrix(); world?.root.traverse((o) => { if (o.isInstancedMesh && o.material.alphaTest) o.castShadow = l.trees; });
  U_detail(l); snowfall.geometry.setDrawRange(0, Q.level ? 1100 : 450);
}
function U_detail(l) { if (world) world.shared.uDetail.value = l.msaa ? 1 : 0.5; }
function watchFrames(ms) {
  if (dev || document.hidden || ms > 400) return;
  Q.sum += ms; if (++Q.n < 60) return; const avg = Q.sum / Q.n; Q.sum = Q.n = 0;
  if (avg > 21.5) { if ((Q.bad += avg > 34 ? 2 : 1) >= 2 && Q.level > 0) { Q.failed = Q.level; Q.level--; Q.bad = 0; applyQuality(); save("quality", Q.level); } }
  else { Q.bad = 0; if (state === "title" && avg < 17.2 && Q.level + 1 < Q.failed && Q.level < (phone ? 2 : 3)) { Q.level++; applyQuality(); save("quality", Q.level); } }
}

// ---------------------------------------------------------------- the stage
let T = null, world = null, stage = null, state = "load", envs = [], envsOf = {}, weather = { fog: 1, snow: 0.5 }, driver = null, corners = [], envTex = null;
// the career and the garage live in one save; `tour` is the career round that is on the road now (null = a single race)
let app = null, garage = newGarage(), tour = null, careerUI = null, garageUI = null, front = null, mini = null;
const cars = LIVERIES.map((l) => makeCarModel(l)), dressed = LIVERIES.map((l) => JSON.stringify(l)); cars.forEach((c) => scene.add(c.root));
/** Puts another body or paint on car i, only when it really changes. */
function dress(i, l) {
  const k = JSON.stringify(l); if (dressed[i] === k) return; dressed[i] = k; const old = cars[i]; scene.remove(old.root); old.free();
  cars[i] = carModel(l); scene.add(cars[i].root);
}
const dressAll = () => { dress(0, liveryOf(garage)); for (let i = 1; i < 5; i++) dress(i, tour?.drivers[i - 1]?.livery ?? LIVERIES[i]); dots.forEach((d, i) => { d.style.background = (tour?.drivers[i]?.livery ?? LIVERIES[i + 1]).paint; }); mini?.colors([0, 1, 2, 3].map((i) => (tour?.drivers[i]?.livery ?? LIVERIES[i + 1]).paint)); };
let ghostCar = makeCarModel(LIVERIES[0], { ghost: true }), ghostBody; scene.add(ghostCar.root); ghostCar.root.visible = false;
/** The ghost drives the car its time was set with. */
function dressGhost(car) { if (car === "pikko") car = undefined; if (car === ghostBody) return; ghostBody = car; scene.remove(ghostCar.root); ghostCar.free(); ghostCar = carModel({ ...LIVERIES[0], car }, { ghost: true }); scene.add(ghostCar.root); ghostCar.root.visible = false; }
let level = "beginner", chosen = "aurora";
// each world's look is a small file of its own, fetched the first time it is chosen (the literal paths let the build split them)
const KITS = { snow: async () => SNOW, desert: async () => (await import("./desert.js")).DESERT, autumn: async () => (await import("./autumn.js")).AUTUMN, volcano: async () => (await import("./volcano.js")).VOLCANO };
/** Does this course have something moments.js draws? */
const special = (T) => T.tunnels.length > 0 || T.bridges.some((b) => b.high) || T.gaps.some((g) => g.floor) || !!T.sea || !!T.pool || !!T.slide;
const TUNNEL_NOTE = { ice: "Ice tunnel", fall: "Waterfall", tree: "Hollow tree" };
const nextFrame = () => new Promise((r) => (dev && document.hidden ? r() : setTimeout(r, 0)));
const progress = (p) => ($("bar").firstChild.style.width = p * 100 + "%");

const todAt = (s) => T.todAt(s, stage.tod); // place on the stage → time of day
function makeEnvs(world) {
  if (envsOf[world]) { envs = envsOf[world]; return; } envs = envsOf[world] = []; const gen = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), g = new THREE.Mesh(new THREE.CircleGeometry(900, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); g.position.y = -2; g.renderOrder = -5; g.material.depthTest = false; const s2 = sky.clone(); s2.position.set(0, 0, 0); sc.add(s2, g);
  for (const t of [0.03, 0.34, 0.5, 0.6, 0.85]) { setTime(t); g.material.color.copy(U.uSkyAmb.value).multiplyScalar(1.1); g.material.color.r += U.uSunCol.value.r * 0.05; g.material.color.g += U.uSunCol.value.g * 0.05; g.material.color.b += U.uSunCol.value.b * 0.05; envs.push({ t, tex: gen.fromScene(sc, 0, 0.5, 2000).texture }); }
  gen.dispose();
}
function stageInfo(kind) {
  if (kind === "daily") { const seed = dailySeed(), r = rng(seed ^ 0xda11), world = r() < 0.4 ? "desert" : "snow"; return { kind, key: "daily-" + dayKey(), seed, world, name: stageName(seed), note: world === "desert" ? "Desert" : "Snow", tod: r() * 0.2, fog: 0.85 + r() * 0.75, snow: world === "desert" ? 0.05 : r() < 0.4 ? 1 : 0.25 + r() * 0.4 }; }
  const c = COURSES[kind]; return { ...courseOf(kind), kind, key: kind + "-2", tod: 0, note: c.moment };
}
async function openStage(kind) {
  quali = grid = null; // they belong to the course before
  const info = stageInfo(kind); if (stage?.key === info.key) return;
  const was = state; $("load").classList.remove("off"); state = "load"; progress(0.08); await nextFrame(); await nextFrame();
  let kit, next, ref, extra = null;
  try {
    kit = await KITS[info.world]();
    if (kind === "daily") { const day = dailyTrack(info.seed, info.world, makeTrack); next = day.T; ref = day.ref.time; } else { next = makeTrack(courseOf(kind)); ref = referenceRun(next).time; }
    if (special(next)) extra = await import("./moments.js");
  } catch (e) { if (!stage) throw e; state = was; chosen = stage.kind; save("chosen", chosen); $("load").classList.add("off"); return false; } // connection lost: stay on the course we have
  if (world) { scene.remove(world.root); world.dispose(); }
  stage = info; weather = info; setWorld(info.world); T = next; stage.ref = ref; stage.medals = medalTimes(ref, level);
  const n = { trees: 0.3, road: 0.45, land: 0.65, props: 0.8 };
  world = await buildWorld(T, renderer, async (k) => { progress(n[k] ?? 0.6); await nextFrame(); }, kit, extra); scene.add(world.root); world.shared.uTracks.value = tracks.rt.texture;
  // corner list for the pace notes
  corners = []; for (let i = 6; i < T.span / DS - 8; i++) { const k = Math.abs(T.K[i]); if (k > 0.0075 && k >= Math.abs(T.K[i - 1]) && k > Math.abs(T.K[i + 1]) && i * DS < T.finish) corners.push({ s: i * DS, dir: Math.sign(T.K[i]), grade: clamp(Math.round((1 / k - 18) / 11) + 1, 1, 6), ice: T.lakeHalf(i * DS) > 10 }); }
  for (const j of T.jumps) corners.push({ s: j.s, jump: true, big: j.through ? "Into the barn" : undefined }); for (const g of T.gaps) corners.push({ s: g.a, jump: true, big: { rail: "Over the train, full gas", lava: "Lava jump, full gas" }[g.floor] ?? "Canyon jump, full gas" }); for (const d of T.drops) corners.push({ s: d.s, jump: true, big: "Giant leap, full gas" });
  for (const b of T.bridges) corners.push({ s: b.a, warn: "bridge", text: b.over ? "Bridge" : b.high ? "Rope bridge" : "Icy bridge" }); for (const t of T.tunnels) if (TUNNEL_NOTE[t.kind]) corners.push({ s: t.a, warn: "tunnel", text: TUNNEL_NOTE[t.kind] }); if (T.slide) corners.push({ s: T.slide.a, warn: "slide", text: "Avalanche, go!" });
  for (const n of T.scenery.notes) corners.push(n.cut ? { s: n.s, warn: "cut", left: n.side > 0, text: `Shortcut ${n.side > 0 ? "left" : "right"}` } : { s: n.s, warn: n.warn, text: LABEL[n.warn], skip: n.skip });
  corners.sort((a, b) => a.s - b.s); if (T.loop) { const one = corners; corners = []; for (let l = 0; l <= T.laps; l++) for (const c of one) if (c.s + l * T.loop < T.finish) corners.push({ ...c, s: c.s + l * T.loop }); }
  progress(0.88); await nextFrame(); makeEnvs(info.world); applyQuality(); reset(); frame(1 / 60, true);
  try { await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 6000))]); } catch { /* compiles on first use */ }
  progress(1); await nextFrame(); $("load").classList.add("off");
}

// ---------------------------------------------------------------- race state
let me, prev, rivals = [], prevR = [], time = 0, count = 0, countShown = 0, acc = 0, adWait = false, rec = null, best = null, place = 5, clock = 0, result = null, overAt = 0, hit = 0, lastPlace = 5, noteI = 0, flashT = 0, shownOver = false, fade = 0, lapShown = 1, lastAd = 0, races = 0;
const cam = { a: 0, x: 0, y: 0, z: 0, fov: 62, shake: 0, roll: 0, lookY: 0, init: false };
const bestKey = (key = stage.key, lv = level) => `best.${key}.${lv}`, medalKey = (key, lv = level) => `medal.${key}.${lv}`;
/** Qualifying: { end, runs } while the player drives alone against the clock; grid: the start order it gave ({ order, times }). */
let quali = null, grid = null;
const rivalId = (i) => tour?.drivers[i]?.id ?? "r" + i, rivalLook = (id) => { const i = [0, 1, 2, 3].findIndex((k) => rivalId(k) === id), d = tour?.drivers[i]; return { name: d?.name ?? LIVERIES[i + 1].name[0] + LIVERIES[i + 1].name.slice(1).toLowerCase(), num: d?.num ?? LIVERIES[i + 1].num, paint: d?.livery.paint ?? LIVERIES[i + 1].paint, second: d?.livery.second }; };
/** The rivals of a single race: as fast as the last races on this level made them (follow.js). */
const field = () => app?.field(level) ?? [];
function newQuali() { const end = qualyEnd(T, stage.ref); return { end, runs: qualyRuns(T, stage.ref, tour ? tour.seed : stage.seed, level, tour ? tour.drivers : field(), end), done: false }; }
const wantsQuali = () => load("qualify", false) === true;
function reset() {
  resetField(T, level); world.items.reset(level); world.moments?.reset(); wet = 0; dressAll(); me = makeCar(T, T.start, 2.1, specOf(garage, stage.world)); me.ground = undefined; prev = { ...me }; rivals = quali ? [] : makeRivals(T, stage.ref, tour ? tour.seed : stage.seed, level, 4, tour ? tour.drivers : field(), grid && placesOf(grid, [0, 1, 2, 3].map(rivalId))); if (quali) quali.done = false; world.qualyGate(quali?.end ?? 0, !!quali); mini?.set(T, quali ? quali.end : T.finish); body.classList.toggle("quali", !!quali); rivals.forEach((a) => (a.v = 0)); driver = makeDriver(T, { mu: 15.5, skill: 0.95, far: 0.7, gain: 4, damp: 0.3, list: rivals }); time = 0; stepRivals(rivals, me, T, 0, 0); prevR = rivals.map((a) => ({ ...a }));
  rec = new GhostRecorder(); best = load(bestKey(), null); if (!validGhost(best)) best = null; dressGhost(best?.car); place = lastPlace = quali || !grid ? 5 : placesOf(grid, []).player; fade = 0; lapShown = 1; result = null; hit = 0; noteI = 0; acc = 0; shownOver = false; body.classList.remove("over");
  spray.clear(); tracks.reset(); cam.init = false; $("delta").className = ""; $("flash").className = "sh"; $("note").className = "sh";
}
function begin() { if (adWait) return; unhalt(); audio.start(); reset(); state = "count"; count = 2.1; countShown = 4; front.hide(); body.className = body.className.replace(/\b(title|over)\b/g, "").trim(); body.classList.add("race"); platform.gameplay(false); hudLevel(); }
async function play(kind) { audio.start(); single(); chosen = kind; save("chosen", kind); if (stage?.key !== stageInfo(kind).key) { if ((await openStage(kind)) === false) { toTitle(); return; } } grid = null; quali = kind !== "daily" && wantsQuali() ? newQuali() : null; begin(); }
/** Back to the front page from anywhere. On the road the first tap only stops the game and asks; the grid and the result are saved already.
 *  halt: "menu" while that question is open, then the seconds of the 3-2-1, null while the game runs. */
let halt = null, haltN = 0;
const portal = () => !!window.CrazyGames || !!document.querySelector('script[src*="crazygames"]'); // Escape leaves full screen there: it is not ours
function unhalt() { if (halt === null) return; halt = null; body.classList.remove("halt"); audio.pause(paused); }
function menu() {
  if (state === "load" || state === "title" || adWait || platform.adPlaying || halt === "menu") return;
  if (state === "done") { toTitle(); return; }
  halt = "menu"; keys.clear(); touches.clear(); platform.gameplay(false); audio.pause(true); body.classList.add("halt");
  $("pauseP").textContent = quali ? (tour ? "Your season is saved. Next time you drive this qualifying again." : "Leaving ends this qualifying.") : tour ? "Your season is saved. Next time you start this race again from the same grid place." : "Leaving ends this race.";
  $("stay").focus({ preventScroll: true });
}
/** Keep driving: a short 3-2-1, then the same step of the same race. In the countdown of the start that countdown simply begins again. */
function resume() { if (halt !== "menu") return; body.classList.remove("halt"); document.activeElement?.blur?.(); audio.pause(paused); if (state === "count") { halt = null; count = 2.1; countShown = 4; } else { halt = 1.8; haltN = 0; goOn(0); } last = performance.now(); }
function goOn(dt) { halt -= dt; const n = Math.ceil(halt / 0.6); if (halt <= 1e-9) { halt = null; platform.gameplay(true); call("GO"); audio.beep(true); } else if (n !== haltN) { haltN = n; call(String(n)); audio.beep(false); } }
/** The front page; where = "single": its list of courses. */
function toTitle(where) { unhalt(); state = "title"; single(); quali = grid = null; platform.gameplay(false); front.show(where); reset(); }
/** The order on the road and a time for everybody: who is still driving gets the time their own pace gives. */
function tourResult(t) {
  const est = (a) => Math.max(t + 0.01, time + Math.max(0.02, (T.finish - a.s) / Math.max(8, (a.s - T.start) / Math.max(1, time)))), order = [];
  for (const a of [...rivals].sort((x, y) => y.s - x.s)) order.push({ who: a.who, time: a.finished ?? est(a), est: a.finished == null, crashes: a.crashes, hits: a.hits, airBest: a.airBest });
  const before = order.filter((c) => !c.est).sort((x, y) => x.time - y.time), after = order.filter((c) => c.est).sort((x, y) => x.time - y.time);
  const cars = [...before, { who: "player", time: t, est: false, crashes: me.crashes, hits: me.hits, airBest: me.airBest }, ...after].map((c, i) => ({ ...c, place: i + 1 }));
  return { course: stage.kind, level, seed: tour?.seed ?? stage.seed, playerTime: t, playerPlace: before.length + 1, cars };
}
/** Where the car stands while the garage is open. */
let bay = null;
const medals = () => countMedals(load, ORDER, LEVEL_KEYS), ownLevel = () => (TIERS[load("level", "")] ? load("level", "") : "beginner");
/** Drives the next round of the career; a new player starts one by pressing Race. */
async function playTour() {
  if (state === "load") return; audio.start(); if (!app.career) app.start(ownLevel()); if (app.career.phase === "end") { careerUI.show(); return; } app.proceed(); await toRound(app.nextRace());
}
async function toRound(r) {
  tour = r; level = r.level; if (stage?.key !== stageInfo(r.course).key) { if ((await openStage(r.course)) === false) { single(); toTitle(); return; } } else stage.medals = medalTimes(stage.ref, level); grid = r.grid; quali = grid ? null : newQuali(); begin();
}
/** Over the line of the qualifying: the time counts, the start order is saved at once. */
function qualyDone() {
  const t = Math.round((time - (me.s - quali.end) / Math.max(5, me.speed)) * 1000) / 1000; quali.done = true; quali.time = t; setGrid(gridOf(quali.runs, t));
  state = "done"; overAt = 1.1; place = placesOf(grid, []).player; audio.finish(null); call(NTH[place - 1], place === 1 ? "gold" : null); platform.gameplay(false); hudT = 0; hud(0);
}
const NTH = ["1st", "2nd", "3rd", "4th", "5th"];
function setGrid(g) { grid = g; if (tour) app.setGrid(g); }
/** Without qualifying: from the last place, behind the four in the order of their own times. */
function skipQuali() { if (!quali || quali.done || adWait) return; platform.gameplay(false); setGrid(gridOf(quali.runs, null)); toGrid(); }
function toGrid() { quali = null; begin(); }
/** The start order on one screen, with one button. */
function showGrid() {
  shownOver = true; const cars = Object.fromEntries([0, 1, 2, 3].map((i) => { const l = rivalLook(rivalId(i)); return [rivalId(i), { name: l.name, color: l.paint, number: l.num }]; })), v = liveryOf(garage); cars.player = { color: v.paint, number: v.num };
  front.showGrid({ grid, title: tour ? `Round ${tour.round + 1} of ${tour.rounds}, ${eventOf(tour.course).name}` : `${stage.name}, ${TIERS[level].name}`, cars, onStart: toGrid });
}
/** Leaves the career round: a single race goes at the player's own level. */
function single() { if (!tour) return; tour = null; level = ownLevel(); if (stage?.ref) stage.medals = medalTimes(stage.ref, level); }
function finish() {
  const t = time - (me.s - T.finish) / Math.max(5, me.speed), medal = medalFor(t, stage.medals), run = { ...rec.pack(t), car: garage.car }, old = best, isBest = !old || t < old.time;
  result = { t, medal, isBest, old: old?.time ?? null, place }; save(bestKey(), betterGhost(old, run));
  if (stage.kind === "daily") { const o = load("lastDaily", null); if (o && o !== stage.key) for (const l of LEVEL_KEYS) { platform.clear("rally." + bestKey(o, l)); platform.clear("rally." + medalKey(o, l)); } save("lastDaily", stage.key); }
  if (isBest) save(medalKey(stage.key), medal);
  // everything that counts is saved here, at the line, before any screen or ad
  const cars = tourResult(t); if (tour) app.finishRace({ ...cars, medal }); else app.finishSingle(level, { times: cars.cars.map((c) => c.time), at: cars.playerPlace - 1 });
  const won = award(garage, medals()); result.unlocked = won.unlocked.map((k) => carOf(k).name); if (won.unlocked.length) app.setGarage((garage = won.garage));
  state = "done"; overAt = 1.5; audio.finish(medal); call(medal ? medal.toUpperCase() : "FINISH", medal); platform.gameplay(false); if (medal) platform.happytime();
}

function simulate() {
  if (halt) return;
  prev = { ...me }; prevR = rivals.map((a) => ({ s: a.s, x: a.x, y: a.y, z: a.z, h: a.h, tum: a.tum }));
  if (state === "count") { count -= STEP; const n = Math.ceil(count / 0.7); if (n !== countShown) { countShown = n; if (n > 0) { call(String(n)); audio.beep(false); } else { state = "race"; platform.gameplay(true); call("GO"); audio.beep(true); } } me.rpm = lerp(me.rpm, input().gas ? 0.75 : 0.25, 0.08); return; }
  const racing = state === "race"; if (racing) time += STEP;
  const over = quali ? quali.end : T.finish, i = racing ? input() : { ...driver(me), gas: me.s < over + 120 && me.speed < 20 ? 0.5 : 0, brake: me.speed > 16 || me.s > over + 120 ? 0.8 : 0 };
  if (me.s > over + 150) { i.brake = me.speed > 1 ? 1 : 0; i.gas = 0; i.steer = 0; }
  const wasAir = me.air, gear = me.gear; stepCar(me, i, T); me.gas = i.gas;
  if (gear < me.gear) audio.shift();
  if (me.respawned) { prev = { ...me }; cam.init = false; fade = 1; tracks.last.delete("me"); }
  while (T.knocked.length) world.items.knock(T.knocked.shift());
  if (racing || rivals.some((a) => a.s < T.finish + 170)) stepRivals(rivals, me, T, time);
  for (const a of rivals) if (a.s > T.finish + 90) a.v = Math.max(0, a.v - 16 * STEP), (a.s = Math.min(a.s, T.finish + 190 - a.id * 9));
  const hc = racing ? collide(me, rivals, T) : 0; if (hc > 0.12) { audio.crash(hc); cam.shake = Math.max(cam.shake, hc * 0.5); hit = Math.max(hit, hc * 0.5); spray.burst(me.x, me.y, me.z, me.vx, me.vz, 8); }
  const ev = me.event; if (ev) {
    const n = clamp(ev.n / 16, 0.1, 1), solid = ev.kind !== "bank" && ev.kind !== "pole"; if (ev.kind !== "pole") { solid && ev.grade !== "scrape" ? audio.crash(ev.grade === "crash" ? 1 : 0.35 + n * 0.5) : audio.bank(Math.max(0.2, n)); }
    cam.shake = Math.max(cam.shake, ev.grade === "crash" ? 1.3 : ev.grade === "hit" ? 0.75 : n * 0.5); hit = Math.max(hit, ev.grade === "crash" ? 1 : n * 0.7); spray.burst(ev.x, me.y + 0.3, ev.z, me.vx, me.vz, ev.grade === "crash" ? 60 : 8 + 26 * n | 0);
    if (racing && ev.grade === "crash") call("Crash");
  }
  for (const a of rivals) if (a.event && Math.abs(a.s - me.s) < 140) spray.burst(a.x, a.y + 0.3, a.z, Math.sin(a.h) * a.v, Math.cos(a.h) * a.v, a.event.grade === "crash" ? 40 : 18);
  if (wasAir && !me.air && !me.respawned && !(me.down > 0) && prev.airTime > 0.15) { audio.land(clamp(me.landed, 0.3, 1)); cam.shake = Math.max(cam.shake, 0.25 + me.landed * 0.3); spray.burst(me.x, me.y - 0.1, me.z, me.vx, me.vz, 16 + 40 * clamp(prev.airTime - 0.4, 0, 1) | 0); }
  if (racing && me.land && me.land.time > 0.7) flash(`${me.land.time.toFixed(1)} s air${me.land.grade === "clean" ? ", clean landing" : me.land.grade === "rough" ? ", rough landing" : ""}`);
  if (!racing) return;
  rec.push(time, me.s, me.d, me.y - T.yAt(me.s), wrap(me.h - T.at(me.s).h));
  place = quali ? 1 + quali.runs.filter((r) => timeAt(r, me.s, T.start) <= time).length : 1 + rivals.filter((a) => a.s > me.s).length;
  if (quali) lastPlace = place; else if (place < lastPlace && time > 1) { audio.pass(); flash(place === 1 ? "You lead" : `Up to ${place}${["st", "nd", "rd"][place - 1] ?? "th"}`); } lastPlace = place;
  // turned right round: back on the road without a menu
  const wrong = !(me.down > 0) && Math.cos(me.h - T.at(me.s).h) < -0.25; me.wrong = wrong ? (me.wrong ?? 0) + STEP : 0; if (me.wrong > 2.2) { respawn(me, T); me.wrong = 0; prev = { ...me }; cam.init = false; fade = 1; }
  if (T.loop && !quali) { const lap = clamp(Math.floor((me.s - T.marks.line) / T.loop) + 1, 1, T.laps); if (lap > lapShown) { lapShown = lap; call(lap === T.laps ? "Last lap" : `Lap ${lap}`); audio.beep(false); } }
  if (quali) { if (me.s >= quali.end) qualyDone(); } else if (me.s >= T.finish) finish();
}

// ---------------------------------------------------------------- input: keys, or two thumbs
const keys = new Set(), touches = new Thumbs(); let touchSeen = false, auto = q.get("dev") === "auto";
function input() {
  if (auto) return typeof auto === "function" ? auto(me, driver, T) : driver(me);
  const L = keys.has("ArrowLeft") || keys.has("KeyA"), R = keys.has("ArrowRight") || keys.has("KeyD"), up = keys.has("ArrowUp") || keys.has("KeyW"), dn = keys.has("ArrowDown") || keys.has("KeyS"), sp = keys.has("Space");
  let steer = (L ? 1 : 0) - (R ? 1 : 0), gas = up ? 1 : 0, brake = dn ? 1 : 0, hand = sp;
  if (touchSeen && !L && !R && !up && !dn) { const t = touches.read(); gas = t.gas; brake = t.brake; steer = t.steer; hand = sp || t.hand; }
  return { steer: helpSteer(me, steer, T, hand), gas, brake, hand };
}
/** Restart. Before the line of the qualifying as often as you like; after it the time counts and the race follows. */
const again = () => { if (!quali?.done) begin(); else if (shownOver) toGrid(); };
addEventListener("keydown", (e) => { // first in line: while the question is open no other key reaches the game
  if (e.code === "Escape" && !portal() && !e.repeat) { if (halt === "menu") resume(); else menu(); return; }
  if (halt !== "menu" || e.code === "KeyM" || e.code === "Tab" || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.repeat) { e.preventDefault(); return; }
  const on = document.activeElement, own = on === $("stay") || on === $("leave"); if (e.code.startsWith("Arrow")) { e.preventDefault(); (on === $("stay") ? $("leave") : $("stay")).focus(); } else if (["Space", "Enter", "NumpadEnter"].includes(e.code) && !own && on !== $("mute")) { e.preventDefault(); resume(); }
}, true);
addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; keys.add(e.code);
  if (e.code === "KeyM") toggleMute(); else if (state === "load" || body.classList.contains("career") || body.classList.contains("garage")) return;
  else if (state === "title") return;
  else if ((e.code === "KeyR" && !(tour && state === "done" && !quali)) || (state === "done" && shownOver && (e.code === "Space" || (e.code === "Enter" && document.activeElement === body)))) again();
});
addEventListener("keyup", (e) => keys.delete(e.code)); addEventListener("blur", () => { keys.clear(); touches.clear(); }); addEventListener("contextmenu", (e) => e.preventDefault());
const cv = renderer.domElement, side = (e) => (e.clientX < innerWidth / 2 ? 1 : -1);
/** Which brake pedal is under this thumb: the pedals are only drawn, the picture behind them takes every touch, so a thumb can slide on and off. The corner around a pedal belongs to it. */
/** Lights what is pressed, at the touch itself and not at the next turn of the numbers. */
const showThumbs = () => { const t = touches.read(); [["tl", t.left], ["tr", t.right], ["bl", t.pads[0]], ["br", t.pads[1]]].forEach(([k, on]) => $(k).classList.toggle("on", on)); };
let pedals = []; const findPedals = () => { pedals = ["bl", "br"].map((k) => $(k).getBoundingClientRect()); };
const pad = (e) => (state !== "race" && state !== "count" ? -1 : pedals.findIndex((r, n) => r.width && e.clientY > r.top - 4 && (n ? e.clientX > r.left - 4 : e.clientX < r.right + 4)));
cv.addEventListener("pointerdown", (e) => { audio.start(); if (e.pointerType === "mouse") return; touchSeen = true; body.classList.add("touch"); if (state === "title") return; findPedals(); touches.down(e.pointerId, side(e), pad(e)); showThumbs(); });
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => { if (touches.up(e.pointerId)) showThumbs(); });
cv.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" && touches.move(e.pointerId, side(e), pad(e))) showThumbs(); });
for (const n of ["touchstart", "touchmove"]) cv.addEventListener(n, (e) => e.preventDefault(), { passive: false });

// ---------------------------------------------------------------- screens
const MEDAL = { gold: "#ffc94d", silver: "#dfe7ee", bronze: "#e39a63" };
const medalIcon = (m) => svg(`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 1h14l-4 10h-6z" fill="${m ? "#f2553d" : "#2a4152"}"/><circle cx="16" cy="20" r="10.5" fill="${m ? MEDAL[m] : "#2a4152"}"/><path d="m16 13.4 2 4.2 4.6.6-3.4 3.1.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.1 4.6-.6z" fill="rgba(11,26,36,${m ? 0.55 : 0.35})"/></svg>`);
const button = (cls, title, sub, fn, icon) => { const b = h("button", { className: "go " + cls, type: "button" }, h("div", {}, h("b", { textContent: title }), h("span", { textContent: sub }))); if (icon) b.append(h("div", { className: "md" }, icon)); b.onclick = () => { b.blur(); fn(); }; return b; };
const left = () => { const m = Math.floor(untilNextDay() / 60000); return `${Math.floor(m / 60)} h ${m % 60} min`; };
function setLevel(k) { single(); level = k; save("level", k); if (front.box.classList.contains("fr-home") && app.career && !app.career.results.length && !app.career.grid && app.career.season === 1) app.start(k); if (stage?.ref) { stage.medals = medalTimes(stage.ref, level); reset(); } }
/** The letters the player sees on the driving keys: WASD here, ZQSD on a French keyboard (the keys themselves go by position). */
let letters = "W A S D"; navigator.keyboard?.getLayoutMap?.().then((m) => { const l = ["KeyW", "KeyA", "KeyS", "KeyD"].map((k) => m.get(k)?.toUpperCase()); if (l.every(Boolean)) { letters = l.join(" "); front?.refresh(); } }).catch(() => {});
async function choose(kind) { audio.start(); single(); chosen = kind; save("chosen", kind); await openStage(kind); toTitle(); }
/** What opens the next car: "Next car: 2 more medals". */
const goalLine = () => { const g = nextGoal(garage, medals()); return g ? `Next car: ${g.text}` : null; };
function showOver() {
  if (tour) { shownOver = true; body.classList.remove("race"); careerUI.show({ time: result.t, medal: result.medal, isBest: result.isBest, unlocked: result.unlocked, next: goalLine() }); return; }
  const r = result, m = stage.medals, nx = nextMedal(r.t, m), nth = ["1st", "2nd", "3rd", "4th", "5th"][r.place - 1]; shownOver = true;
  const a = r.old == null ? "First time on the board." : r.isBest ? `New best, ${(r.old - r.t).toFixed(2)} s faster.` : `${(r.t - r.old).toFixed(2)} s behind your best.`, b = nx ? `${nx.missing.toFixed(2)} s to ${nx.medal}.` : "Gold. Beat your own ghost.";
  const up = app.tooEasy(level), list = ORDER, nextC = list[(list.indexOf(stage.kind) + 1) % list.length];
  // two clear wins in a row: the next level is offered, never forced
  const again = (cls) => button(cls, "Again", r.isBest ? "Race your new ghost" : "Chase your ghost", begin), climb = (cls) => button(cls, `Too easy? Try ${TIERS[up].name}`, "Faster rivals, fewer mistakes", () => { play(((k) => { setLevel(up); return k; })(stage.kind)); });
  const first = again("main"), second = up ? climb("") : button("", COURSES[nextC].name, COURSES[nextC].moment, () => play(nextC));
  $("card").replaceChildren(h("h2", { textContent: `${stage.name}, ${TIERS[level].name}, ${nth} of 5` }), h("div", { id: "rt", className: "sh", textContent: formatTime(r.t) }), h("div", { id: "rl", textContent: `${result.unlocked.length ? `New car: ${result.unlocked.join(", ")}. ` : ""}${a} ${b}${!result.unlocked.length && goalLine() ? ` ${goalLine()}.` : ""}` }),
    h("div", { id: "medals" }, ...["gold", "silver", "bronze"].map((k) => h("div", { className: r.t <= m[k] ? "got" : "" }, medalIcon(k), formatTime(m[k])))),
    h("div", { className: "row" }, first, second, button("small", "Courses", "12 courses in 4 worlds", () => toTitle("single"))));
  body.classList.remove("race"); body.classList.add("over");
}
/** After a race, before its card: at most one ad every four minutes and never after the first two races. Without ads, or
 *  when one fails, the card is simply there. The buttons do not exist yet while an ad is asked for or plays. */
function afterRace() {
  if (quali) { showGrid(); return; }
  races++; const now = performance.now(); if (races < 3 || now - lastAd < 240000) { showOver(); return; }
  lastAd = now; adWait = true; platform.midgameAd(() => { adWait = false; last = performance.now(); showOver(); });
}
const hudLevel = () => { $("lvl").textContent = TIERS[level].name; };
let callTimer = 0; function call(t, medal) { const c = $("call"); c.textContent = t; c.classList.toggle("word", t.length > 2); c.style.color = medal ? MEDAL[medal] : ""; c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); callTimer = 1; }
function flash(t) { $("flash").textContent = t; $("flash").classList.add("on"); flashT = 1.3; }
const icon = { on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" stroke="none"/><path d="M16 8.5a5 5 0 0 1 0 7M18.7 5.8a9 9 0 0 1 0 12.4"/></svg>', off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" stroke="none"/><path d="m16 9 6 6m0-6-6 6"/></svg>' };
const drawMute = () => $("mute").replaceChildren(svg(audio.muted ? icon.off : icon.on)); function toggleMute() { audio.setMuted(!audio.muted); save("muted", audio.muted); drawMute(); }
$("home").onclick = () => { $("home").blur(); menu(); }; $("stay").onclick = resume; $("leave").onclick = () => { if (halt === "menu") toTitle(); }; $("skip").onclick = () => { $("skip").blur(); skipQuali(); }; $("mute").onclick = () => { $("mute").blur(); toggleMute(); }; $("again").onclick = () => { $("again").blur(); if (state !== "load" && !(tour && state === "done" && !quali)) again(); };

for (let i = 0; i < 14; i++) $("rev").append(h("i", { className: i > 11 ? "r" : i > 8 ? "h" : "" }));
const dots = LIVERIES.slice(1).map(() => h("b")), gDot = h("b", { className: "g" }); $("line").append(...dots, gDot);
const SIGN = { cut: '<path d="M24 4 44 24 24 44 4 24Z" fill="#ffc94d"/><path d="m18 14 10 10-10 10" fill="none" stroke="#20262d" stroke-width="5"/>', other: '<path d="M24 5 45 42H3Z" fill="#ffc94d"/><path d="M24 17v12M24 33v5" stroke="#20262d" stroke-width="5"/>' };
const NOTE = (c) => { const g = c.warn ? (c.left ? `<g transform="matrix(-1 0 0 1 48 0)">${SIGN.cut}</g>` : SIGN[c.warn] ?? SIGN.other) : c.jump ? '<path d="M6 36 24 14l18 22" fill="none" stroke="#f8f1e2" stroke-width="6"/>' : (() => { const a = [150, 128, 105, 82, 58, 36][c.grade - 1] * Math.PI / 180, x = 24 + Math.sin(a) * 17, y = 22 - Math.cos(a) * 17, ax = Math.atan2(x - 24, 22 - y), p = (da, l) => `${(x - Math.sin(ax + da) * l).toFixed(1)} ${(y + Math.cos(ax + da) * l).toFixed(1)}`; return `<g ${c.dir > 0 ? 'transform="matrix(-1 0 0 1 48 0)"' : ""}><path d="M24 44V26Q24 22 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${c.grade < 3 ? "#ff8a6b" : "#f8f1e2"}" stroke-width="6"/><path d="M${p(0.75, 13)} L${x.toFixed(1)} ${y.toFixed(1)} L${p(-0.75, 13)}" fill="none" stroke="${c.grade < 3 ? "#ff8a6b" : "#f8f1e2"}" stroke-width="5"/></g>`; })(); return svg(`<svg viewBox="0 0 48 48">${g}</svg>`); };
let noteShown = null, hudT = 0;
function hud(dt) {
  const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  if (flashT > 0 && (flashT -= dt) <= 0) $("flash").classList.remove("on");
  if (state !== "race" && state !== "count") return; mini.draw(me, rivals); if ((hudT -= dt) > 0) return; hudT = 0.045;
  set("p", String(place)); set("time", formatTime(time)); set("lap", quali ? "Qualifying" : T.loop ? `Lap ${lapShown}/${T.laps}` : ""); set("v", String(Math.round(me.speed * 3.6)));
  const on = Math.round(clamp(me.rpm, 0, 1.06) * 14); [...$("rev").children].forEach((e, i) => e.classList.toggle("on", i < on));
  if (state === "race" && !phone && !touchSeen && time > 1.5 && time < 20 && !me.gas && me.speed < 0.5 && flashT < 0.3) flash(`Hold the up arrow or ${letters[0]} to drive`); // clicked Season without reading the keys
  const at = (s) => clamp((s - T.start) / ((quali ? quali.end : T.finish) - T.start), 0, 1) * 100 + "%"; dots.forEach((d) => { d.style.display = quali ? "none" : ""; }); $("line").firstElementChild.style.width = at(me.s); rivals.forEach((a, i) => (dots[i].style.left = at(a.s)));
  if (quali) { // the time to beat for one place better, and how far off you are here
    const l = [...quali.runs].sort((a, b) => a.time - b.time), aim = l[Math.max(0, place - 2)], e = $("delta"), d = time - timeAt(aim, me.s, T.start); set("beat", `${place > 1 ? "To beat" : "Next best"} ${formatTime(aim.time)}`); if (time > 2) { set("delta", formatDelta(d)); e.className = "on " + (d < 0 ? "up" : "down"); }
  }
  gDot.style.display = best && !quali ? "" : "none"; if (best) gDot.style.left = at(ghostAt(best, time).s);
  if (best && !quali && time > 2) { const g = ghostTimeAt(best, me.s), e = $("delta"); if (g != null) { const d = time - g; set("delta", formatDelta(d)); e.className = "on " + (d < 0 ? "up" : "down"); } }
  while (noteI < corners.length && (corners[noteI].s < me.s + 2 || (corners[noteI].skip && level === "beginner"))) noteI++; if (noteI > 0 && corners[noteI - 1]?.s > me.s + 60) noteI = 0; // after a respawn
  const c = corners[noteI], n = c && c.s - me.s < 26 + me.speed * 2.5 ? c : null; if (n !== noteShown) { noteShown = n; if (n) $("note").replaceChildren(NOTE(n), h("span", { className: "big", textContent: n.warn ? n.text : n.jump ? n.big ?? "Jump" : n.ice ? `Ice ${n.grade}` : String(n.grade) })); $("note").classList.toggle("on", !!n); }
  showThumbs();
}

// ---------------------------------------------------------------- picture
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), slope = (s, d, h2) => { const p = T.at(s), e = 1.3, rel = wrap(h2 - p.h), c = Math.cos(rel), n = Math.sin(rel), H = (ds, dd) => { const a = T.pos(s + ds, d + dd); return T.height(s + ds, d + dd, a.x, a.z, 0); }; return { pitch: -Math.atan2(H(c * e, n * e) - H(-c * e, -n * e), 2 * e), roll: Math.atan2(H(-n * 0.8, c * 0.8) - H(n * 0.8, -c * 0.8), 1.6) }; };
const looks = cars.map(() => ({ pitch: 0, roll: 0, bp: 0, br: 0, brake: 0, v: 0, gas: 1 }));
/** How much of the way from the car (x0, y0, z0) to the camera is free of rock and other solid things: 0.25 .. 1. */
function sight(x0, y0, z0, x, y, z, s) {
  const L = Math.hypot(x - x0, z - z0), n = Math.ceil(L / 0.25), a0 = Math.abs(T.locate(x0, z0, s).d); let q = s; // moving away from a wall or rock the car already touches is always open
  for (let i = 1; i <= n; i++) {
    const t = i / n, px = lerp(x0, x, t), pz = lerp(z0, z, t), py = lerp(y0, y, t), p = T.locate(px, pz, q); q = p.s; const a = Math.abs(p.d), rock = T.rockAt(p.s, p.d < 0 ? -1 : 1);
    let shut = a > Math.max(rock - 0.7, a0 + 0.02) && T.height(p.s, Math.sign(p.d) * (a + 0.7), ...(({ x, z }) => [x, z])(T.pos(p.s, Math.sign(p.d) * (a + 0.7))), 0) > py - 0.5;
    if (!shut) for (const o of T.solidsNear(px, pz)) if (o.kind !== "soft" && o.kind !== "log" && o.kind !== "bale" && o.kind !== "rail" && py < o.y + o.h + 0.3 && Math.hypot(px - o.x, pz - o.z) < Math.min(o.r + 0.45, Math.hypot(x0 - o.x, z0 - o.z) - 0.02) && !T.gone.has(o.id)) { shut = true; break; }
    if (shut) return Math.max(0.25, (i - 1) / n);
  }
  return 1;
}
let wet = 0, roarV = 0, roarF = 300, roarWas = 0;
/** What the special places of a course may do to picture and sound. */
const momentFx = { wet: (v) => (wet = Math.max(wet, v)), roar: (v, f) => { if (v > roarV) { roarV = v; roarF = f; } }, shake: (v) => (cam.shake = Math.max(cam.shake, v)), say: (t) => call(t) };
function poseCar(i, st, dt, up) {
  const L = looks[i], g = st.air ? { pitch: clamp(-(st.vy ?? 0) * 0.018, -0.12, 0.16), roll: L.roll * 0.98 } : slope(st.s, st.d, st.h), k = Math.min(1, dt * (st.air ? 3 : 14)); L.pitch += (g.pitch - L.pitch) * k; L.roll += (g.roll - L.roll) * k;
  const acc2 = dt > 0 ? clamp((st.speed - L.v) / dt, -16, 14) : 0; L.v = st.speed; L.bp += (-acc2 * 0.0036 - L.bp) * Math.min(1, dt * 6); const side = clamp(st.latG ?? 0, -1, 1); L.br += (side * 0.055 - L.br) * Math.min(1, dt * 7);
  const comp = st.comp ?? 0; const tum = st.tum ?? 0; cars[i].pose({ x: st.x, y: st.y + rolled(tum).lift, z: st.z, h: st.h, pitch: L.pitch + Math.sin(tum) * 0.12, roll: -L.roll + tum, bp: L.bp, br: L.br, heave: -comp * 0.09 + Math.sin(clock * 31 + i) * 0.004 * Math.min(1, st.speed / 20), steer: st.steer, speed: st.speed, up }, dt);
  L.brake += ((st.braking ? 1 : 0) - L.brake) * Math.min(1, dt * 14); cars[i].u.uBrake.value = L.brake; cars[i].u.uSnowed.value = 0.45 + 0.34 * clamp((st.s - T.start) / 2200, 0, 1); if (stage.world !== "snow") cars[i].u.uSnowed.value *= stage.world === "autumn" ? 0.9 : 0.55;
}
function frame(dt, still = false) {
  if (halt && !still) { if (halt !== "menu") goOn(dt); return; } // the last picture stays
  clock += dt; U.uTime.value = clock;
  if (!still && state !== "load") { acc += Math.min(dt, 0.1); while (acc >= STEP) { acc -= STEP; if (state !== "title") simulate(); } }
  const k = clamp(acc / STEP, 0, 1), P = { ...me, x: lerp(prev.x, me.x, k), y: lerp(prev.y, me.y, k), z: lerp(prev.z, me.z, k), h: prev.h + wrap(me.h - prev.h) * k, tum: me.down > 0 ? lerp(prev.tum ?? 0, me.tum, k) : 0 };
  P.latG = -me.yaw * me.speed / 22; const up = Math.max(0, me.y - (me.ground ?? me.y)); poseCar(0, P, dt, up);
  const kmh = me.speed;
  rivals.forEach((a, i) => { const o = prevR[i] ?? a, st = { x: lerp(o.x, a.x, k), y: lerp(o.y, a.y, k), z: lerp(o.z, a.z, k), h: o.h + wrap(a.h - o.h) * k, s: a.s, d: a.d, tum: a.down > 0 ? lerp(o.tum ?? 0, a.tum, k) : 0, speed: a.v, steer: clamp(T.K[clamp(Math.round(a.s / DS), 0, T.n - 1)] * 12 - a.yawOff * 1.2, -0.8, 0.8), air: a.air, vy: a.vy, latG: -T.K[clamp(Math.round(a.s / DS), 0, T.n - 1)] * a.v * a.v / 22, braking: a.v > a.base[clamp(Math.round(a.s / DS) + 6, 0, T.n - 1)] * a.factor + 1 }; if (Math.abs(st.x - o.x) + Math.abs(st.z - o.z) > 6) { st.x = a.x; st.z = a.z; st.y = a.y; } cars[i + 1].root.visible = Math.abs(a.s - me.s) < 330 && !(a.safe > 0 && Math.floor(a.safe * 9) % 2); poseCar(i + 1, st, dt, Math.max(0, a.y - (a.ground ?? a.y))); });
  const inGarage = garageUI?.open; if (inGarage) { if (bay?.key !== stage.key) bay = { ...garageSpot(T), key: stage.key }; const h = garageUI.turn(bay.a, clock); Object.assign(me, { x: bay.x, y: bay.y, z: bay.z, s: bay.s, d: 0, h }); Object.assign(P, { x: bay.x, y: bay.y, z: bay.z, s: bay.s, h }); const sl = slope(bay.s, 0, h); cars[0].pose({ x: bay.x, y: bay.y, z: bay.z, h, pitch: sl.pitch, roll: -sl.roll, steer: 0.3, speed: 0 }, dt); }
  if (inGarage) for (let i = 1; i < 5; i++) cars[i].root.visible = false; else for (let i = 1; i < 5; i++) cars[i].root.visible = !!rivals[i - 1];
  cars[0].root.visible = !(me.safe > 0 && Math.floor(me.safe * 9) % 2);
  // ghost of your own best run
  const showG = !!best && !quali && (state === "race" || state === "count") && !still; ghostCar.root.visible = false;
  if (showG) { const g = ghostAt(best, time), p = T.pos(g.s, g.d); if (Math.abs(g.s - me.s) > 1.5 && Math.abs(g.s - me.s) < 220 && time > 0.4) { const y = T.yAt(g.s) + g.up, sl = slope(g.s, g.d, p.h + g.yaw); ghostCar.root.visible = true; ghostCar.pose({ x: p.x, y, z: p.z, h: p.h + g.yaw, pitch: sl.pitch, roll: -sl.roll, steer: 0, speed: 20 }, dt); } }

  // time of day follows the road
  const tod = todAt(P.s); setTime(tod, 0, weather); hemi.color.copy(light.sky); hemi.groundColor.copy(light.gnd); hemi.intensity = light.hemi; sun.color.copy(light.sun); sun.intensity = light.si;
  let e = envs[0]; for (const v of envs) if (Math.abs(v.t - tod) < Math.abs(e.t - tod)) e = v; if (envTex !== e.tex) scene.environment = envTex = e.tex; scene.environmentIntensity = 0.95;

  // camera
  const L = LEVELS[Q.level], tall = camera.aspect < 0.8, sp = clamp(kmh / 46, 0, 1);
  if (state === "title" || state === "load") { const a = P.h + 2.42 + Math.sin(clock * 0.16) * 0.3, r = tall ? 9.6 : 7.4; const sideShift = tall ? 0 : 2.7; V.set(P.x + Math.sin(a) * r, P.y + 1.35 + Math.sin(clock * 0.21) * 0.25, P.z + Math.cos(a) * r); { const f = sight(P.x, P.y + 1.2, P.z, V.x, V.y, V.z, P.s); V.x = lerp(P.x, V.x, f); V.z = lerp(P.z, V.z, f); } camera.position.copy(V); V2.set(P.x, P.y + (tall ? 0.9 : 0.85), P.z); const rx = Math.cos(a), rz = -Math.sin(a); V2.x -= rx * sideShift; V2.z -= rz * sideShift; camera.up.set(0, 1, 0); camera.lookAt(V2); camera.fov = tall ? 58 : 44; cam.init = false; }
  else if (state === "done") { const a = cam.a + Math.min(1.9, (1.5 - overAt) * 0.42 + 0.0) , r = tall ? 10.5 : 7.2; const g = Math.max(P.y + 1.7, P.y); V.set(P.x - Math.sin(a) * r, g, P.z - Math.cos(a) * r); camera.position.lerp(V, Math.min(1, dt * 4)); { const c = camera.position, f = sight(P.x, P.y + 1.2, P.z, c.x, c.y, c.z, P.s); c.x = lerp(P.x, c.x, f); c.z = lerp(P.z, c.z, f); } V2.set(P.x, P.y + 0.9, P.z); camera.up.set(0, 1, 0); camera.lookAt(V2); if (!tall) camera.rotateY(0.20); else camera.rotateX(-0.12); camera.fov += (50 - camera.fov) * Math.min(1, dt * 2); }
  else {
    const travel = me.down > 0 ? cam.a : kmh > 4 ? Math.atan2(me.vx, me.vz) : P.h, aim = me.down > 0 ? cam.a + dt * 0.5 : P.h + clamp(wrap(travel - P.h), -0.7, 0.7) * 0.62; if (!cam.init) { cam.a = P.h; cam.y = P.y; cam.init = true; cam.fov = 60; }
    cam.a += wrap(aim - cam.a) * Math.min(1, dt * 7); cam.y += (P.y - cam.y) * Math.min(1, dt * (me.air ? 5 + 7 * smooth(0.9, 1.8, me.airTime) : 13));
    cam.out = lerp(cam.out ?? 0, me.down > 0 ? 1 : 0, Math.min(1, dt * 5)); const back = (tall ? 6.3 : 5.5) + sp * 0.15 + cam.out * 2.6, hi = (tall ? 2.65 : 2.2) - sp * 0.2 + cam.out * 0.9 + clamp((me.air ? me.airTime : 0) * 0.35, 0, 0.6), stopped = 1 - smooth(5, 9, kmh);
    // standing with its tail against a rock there is no room behind the car: the camera walks round to the nearest open side
    let turn = 0, up2 = 0; if (stopped > 0 && !(me.down > 0)) { const free = (o, u = 0) => { const r = back * (1 + (tall ? 0.65 : 0.1) * Math.min(1, Math.abs(o))) + (o ? 0.6 : 0); return sight(P.x, P.y + 1.2, P.z, P.x - Math.sin(cam.a + o) * r, cam.y + hi + u, P.z - Math.cos(cam.a + o) * r, me.s); }; if (free(0) < 0.8) { const w = Math.sign(cam.swing) || 1; let best = 0; for (const o of [0.5, 0.8, 1.1, 1.4, 1.7, 2.0, 2.4]) for (const e of [w, -w]) { const f = free(o * e); if (f > best + 0.05) { best = f; turn = o * e; } } if (best < 0.75) { up2 = 3.4; best = free(turn, up2); for (const o of [0, 0.5, 1.1, 1.7, 2.4, 3.1]) for (const e of [w, -w]) { const f = free(o * e, up2); if (f > best + 0.05) { best = f; turn = o * e; } } } } } // rock all round: look down over it
    cam.lift = (cam.lift ?? 0) + (up2 * stopped - (cam.lift ?? 0)) * Math.min(1, dt * 4);
    cam.swing = (cam.swing ?? 0) + (turn * stopped - (cam.swing ?? 0)) * Math.min(1, dt * 4); const ca = cam.a + cam.swing, wideV = 1 + (tall ? 0.65 : 0.1) * Math.min(1, Math.abs(cam.swing));
    const sx = Math.sin(ca), cz = Math.cos(ca); let x = P.x - sx * back * wideV, z = P.z - cz * back * wideV;
    { const f = sight(P.x, P.y + 1.2, P.z, x, cam.y + hi + cam.lift, z, me.s); cam.room = Math.min(f, (cam.room ?? 1) + dt * 1.6); x = lerp(P.x, x, cam.room); z = lerp(P.z, z, cam.room); } // closer to the car rather than into a rock
    const c = T.locate(x, z, me.s), gr = T.gapAt(c.s) ? -1e3 : T.height(c.s, c.d, x, z) + 0.9;
    let y = Math.max(cam.y + hi + cam.lift + (1 - cam.room) * 1.1, gr); cam.shake *= Math.exp(-dt * 6); const sh = cam.shake + sp * sp * 0.018 + (Math.abs(me.d) > HALF - 0.3 && T.lakeHalf(me.s) < 10 ? 0.05 * sp : 0); x += Math.sin(clock * 47) * sh * 0.22; y += Math.sin(clock * 61 + 1) * sh * 0.26;
    camera.position.set(x, y, z); const f = T.at(Math.min(T.length - 4, me.s + 14)); const ahead = 9 * clamp((cam.room - 0.35) / 0.5, 0.12, 1); V2.set(P.x + sx * ahead, cam.y + (tall ? 0.7 : 0.9) + clamp((f.y - me.y) * 0.35, -1.6, 1.6), P.z + cz * ahead); cam.roll += (clamp(-me.yaw * sp * 0.035, -0.05, 0.05) - cam.roll) * Math.min(1, dt * 4); camera.up.set(Math.cos(cam.a) * cam.roll, 1, -Math.sin(cam.a) * cam.roll); camera.lookAt(V2);
    cam.fov += ((tall ? 74 : 58) + sp * sp * (tall ? 14 : 20) - cam.fov) * Math.min(1, dt * 3); camera.fov = cam.fov;
  }
  if (garageUI?.open) garageUI.look(camera, P, clock, bay?.a);
  if (viewAt) { camera.position.set(...viewAt[0]); camera.up.set(0, 1, 0); camera.lookAt(...viewAt[1]); } // tools only
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sky.position.copy(camera.position); world.mountains.position.set(camera.position.x, camera.position.y * 0.55, camera.position.z);

  // sun, headlights
  const F = LEVELS[Q.level].range, dir = U.uSunDir.value, fx = state === "title" ? 0 : Math.sin(P.h) * F * 0.62, fz = state === "title" ? 0 : Math.cos(P.h) * F * 0.62, tx = 2 * F / sun.shadow.mapSize.x * 4; sun.target.position.set(Math.round((P.x + fx) / tx) * tx, Math.round(P.y / tx) * tx, Math.round((P.z + fz) / tx) * tx); sun.position.copy(sun.target.position).addScaledVector(dir, 150);
  const hs = Math.sin(P.h), hc = Math.cos(P.h), pit = looks[0].pitch; head.position.set(P.x + hs * 1.6, P.y + 1.15, P.z + hc * 1.6); head.target.position.set(P.x + hs * 24, P.y + 0.1 - Math.tan(pit) * 24, P.z + hc * 24); head.intensity = light.lamp * 430;
  for (const u of [spray.u, snowfall.u]) { u.uHead.value.set(head.position.x, head.position.y, head.position.z, 1); u.uHeadDir.value.copy(head.target.position).sub(head.position).normalize(); }
  const px = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); spray.u.uPx.value = snowfall.u.uPx.value = px; if (world.shared.uPx) world.shared.uPx.value = px; snowfall.u.uAmount.value = weather.snow;

  // snow in the air and tracks on the road
  if (state !== "title" && !still) {
    if (!(me.down > 0)) spray.car(me, dt, 1, L.spray); for (const a of rivals) if (Math.abs(a.s - me.s) < 120) { a.vx = Math.sin(a.h) * a.v; a.vz = Math.cos(a.h) * a.v; a.speed = a.v; a.gas = 1; spray.car(a, dt, 0.85, L.spray * (Math.abs(a.s - me.s) < 45 ? 1 : 0.5)); }
    if (!(me.down > 0)) tracks.car("me", me.s, me.d, wrap(me.h - T.at(me.s).h), me.slip, me.speed, me.air, me.s); for (const a of rivals) tracks.car(a.id, a.s, a.d, a.yawOff, a.yawOff, a.v, a.air, me.s);
  }
  spray.step(dt); tracks.flush(me.s); world.items.step(still ? 0 : dt); if (world.moments && !still) { roarV = 0; world.moments.step(dt, { me, spray, fx: momentFx }); if (roarV !== roarWas) { roarWas = roarV; audio.roar(state === "title" ? 0 : roarV, roarF); } wet = Math.max(0, wet - dt * 1.2); } world.shared.uPlayerS.value = T.sm(me.s); world.lod(P.x + Math.sin(P.h) * 18, P.z + Math.cos(P.h) * 18, L.lod);

  hit *= Math.exp(-dt * 5); fade = Math.max(0, fade - dt * 3.2);
  // draw
  if (!noDraw) {
  renderer.info.reset(); const lakeNear = T.hasLake && me.s > T.marks.lake0 - 190 && me.s < T.marks.lake1 + 20; if (lakeNear && L.mirror) mirror.render(renderer, scene, camera, T.lakeY, world.reflect, [world.root.userData.ice, spray.mesh, snowfall]); else world.reflect.uReflOn.value = 0;
  renderer.setRenderTarget(post.main); renderer.render(scene, camera);
  const u = post.final.uniforms; u.uExp.value = light.exposure * (state === "title" ? 1.32 : 1.06); u.uTime.value = clock % 10; u.uNight.value = isNight(tod); u.uHit.value = hit + fade * 1.2; u.uWet.value = wet; u.uSpeed.value = state === "race" ? smooth(0.32, 1, sp) : 0; V.set(P.x + Math.sin(cam.a) * 60, cam.y + 2, P.z + Math.cos(cam.a) * 60).project(camera); if (state === "race") u.uVp.value.set(clamp(V.x * 0.5 + 0.5, 0.2, 0.8), clamp(V.y * 0.5 + 0.5, 0.35, 0.75));
  V.copy(camera.position).addScaledVector(U.uGlowDir.value, 500); V2.copy(U.uGlowDir.value).transformDirection(camera.matrixWorldInverse); V.project(camera); const facing = smooth(0.35, 0.8, -V2.z); u.uShaftCol.value.copy(U.uFogSun.value); post.render({ x: V.x * 0.5 + 0.5, y: V.y * 0.5 + 0.5 }, facing * (stage.world !== "snow" ? 1 : 1 - smooth(0.5, 0.66, tod)) * 0.85);
  }

  // ears
  let nr = null; for (const a of rivals) { const d = Math.hypot(a.x - me.x, a.z - me.z); if (!nr || d < nr.dist) nr = { dist: d, pan: -((a.x - me.x) * Math.cos(me.h) - (a.z - me.z) * Math.sin(me.h)) / 9, rpm: 0.35 + 0.6 * ((a.v / 12) % 1) }; }
  audio.frame({ rpm: me.rpm, gas: me.gas ?? 0, speed: me.speed, slip: Math.abs(me.slip), ice: me.ice, air: me.air, live: state === "race" || state === "count" ? 1 : state === "done" ? 0.4 : 0, near: nr });
  if (state === "done" && !shownOver && (overAt -= dt) <= 0 && !adWait) afterRace(); else if (state === "done" && shownOver) overAt -= dt * 0.35;
  hud(dt);
}

// ---------------------------------------------------------------- go
let last = 0;
function loop(t) { requestAnimationFrame(loop); const ms = t - last; last = t; if (state === "load" || paused || platform.adPlaying) return; if (!halt) watchFrames(ms); frame(Math.min(0.1, ms / 1000)); }
let paused = false, noDraw = false, viewAt = null; document.addEventListener("visibilitychange", () => { paused = document.hidden; audio.pause(paused || halt === "menu"); if (state === "race" && !halt) platform.gameplay(!paused); last = performance.now(); if (paused) { keys.clear(); touches.clear(); } });
addEventListener("resize", () => { if (T && world) { applyQuality(); if ((dev || halt) && state !== "load") frame(0, true); } });
(async () => {
  await platform.init(); platform.loadingStart(); platform.onMute((m) => audio.setPortalMute(m)); audio.setMuted(!!load("muted", false)); drawMute(); const s = load("quality", null); if (s != null && !dev) Q.level = clamp(s, 0, phone ? 2 : 3);
  if (q.has("q")) Q.level = clamp(Number(q.get("q")), 0, 3); if (phone) body.classList.add("touch"), (touchSeen = true);
  try { await document.fonts.load('italic 700 40px "Barlow Condensed"'); await document.fonts.ready; } catch { /* system font */ }
  level = LEVEL_KEYS.includes(q.get("level")) ? q.get("level") : TIERS[load("level", "")] ? load("level", "") : "beginner"; const want = q.get("stage") ?? load("chosen", "aurora"); chosen = want === "daily" || COURSES[want] ? want : "aurora";
  document.head.append(h("style", { textContent: CAREER_CSS + GARAGE_CSS + FRONT_CSS + MAP_CSS }));
  app = openSave({ load, save }, { local: (k) => localStorage.getItem("rally." + k) }); garage = cleanGarage(app.garage); { const w = award(garage, medals()); garage = w.garage; }
  careerUI = makeCareerUI({ app, courses: COURSES, onRace: toRound, onExit: () => toTitle() }); garageUI = makeGarageUI({ get: () => garage, set: (g) => { garage = g; app.setGarage(g); }, progress: medals, onChange: (l) => dress(0, l), onExit: () => toTitle() });
  mini = makeMinimap({ root: $("hud") }); const keyOf = (k) => stageInfo(k).key;
  front = makeFrontUI({ onSeason: playTour, onSingle: play, onCalendar: () => careerUI.show(), onGarage: () => garageUI.show(), level: () => level, setLevel, qualify: wantsQuali, setQualify: (v) => save("qualify", v), career: () => app.career, nextRace: () => app.nextRace(), garage: () => garage, touch: () => phone || touchSeen, letters: () => letters,
    best: (k) => { const b = load(bestKey(keyOf(k)), null); return validGhost(b) ? b : null; }, medal: (k) => load(medalKey(keyOf(k)), null) });
  // the course of the next round is ready behind the start screen, so Race starts at once
  if (!q.has("stage")) { const r = app.nextRace(); chosen = r?.course ?? (app.career ? chosen : "aurora"); }
  await openStage(chosen); state = "title"; front.show(); platform.loadingStop(); if (!dev) requestAnimationFrame((t) => { last = t; loop(t); });
  if (dev) window.__rally = { order: ORDER, input, get app() { return app; }, get garage() { return garage; }, get bay() { return bay; }, garageUI: () => garageUI, get tour() { return tour; }, playTour, menu, get halt() { return halt; }, get quali() { return quali; }, get grid() { return grid; }, skipQuali, toGrid, get result() { return result; }, choose, setLevel, get level() { return level; }, platform, frame, begin, reset, toTitle, play, renderer, scene, camera, Q, applyQuality, get state() { return state; }, get me() { return me; }, get T() { return T; }, get time() { return time; }, get rivals() { return rivals; }, cars, get stage() { return stage; }, get place() { return place; }, set auto(v) { auto = v; }, set noDraw(v) { noDraw = v; }, set view(v) { viewAt = v; }, run(n) { for (let i = 0; i < n; i++) simulate(); }, gate: () => world.gateAt?.() ?? null, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries, prog: renderer.info.programs.length }) };
})();

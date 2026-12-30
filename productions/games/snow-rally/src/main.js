// Nordlight Rally (working title): one snow stage against four rivals, your own ghost and three medal times.
import * as THREE from "three";
import { rng, dayKey, dailySeed, untilNextDay, stageName, medalTimes, medalFor, nextMedal, formatTime, formatDelta, GhostRecorder, validGhost, ghostAt, ghostTimeAt, betterGhost } from "./logic.js";
import { makeTrack, smooth, DS, HALF } from "./track.js";
import { STEP, makeCar, stepCar, makeDriver, helpSteer, referenceRun, makeRivals, stepRivals, collide } from "./physics.js";
import { U, light, setTime } from "./shade.js";
import { snowNoise } from "./textures.js";
import { buildWorld, makeSky, LAYER_MIRROR } from "./world.js";
import { makeCarModel, LIVERIES } from "./car.js";
import { Spray, makeSnowfall, Tracks, Mirror, Post } from "./fx.js";
import { audio } from "./audio.js";
import { platform } from "./platform.js";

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
let T = null, world = null, stage = null, state = "load", envs = [], weather = { fog: 1, snow: 0.5 }, driver = null, corners = [], envTex = null;
const cars = LIVERIES.map((l) => makeCarModel(l)); cars.forEach((c) => scene.add(c.root));
const ghostCar = makeCarModel(LIVERIES[0], { ghost: true }); scene.add(ghostCar.root); ghostCar.root.visible = false;
const CLASSIC = 29;
const nextFrame = () => new Promise((r) => (dev && document.hidden ? r() : setTimeout(r, 0)));
const progress = (p) => ($("bar").firstChild.style.width = p * 100 + "%");

const todAt = (s) => { // place on the stage → time of day: late sun, sunset on the climb, dusk on the lake, northern lights at the end
  const m = T.marks, k = [[0, stage.tod], [m.climb, 0.2 + stage.tod * 0.5], [m.crest, 0.43], [m.lake0, 0.505], [(m.lake0 + m.lake1) / 2, 0.565], [m.lake1, 0.65], [m.lake1 + 190, 0.80], [T.finish, 1]];
  let i = 0; while (i < k.length - 2 && s > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], clamp((s - k[i][0]) / (k[i + 1][0] - k[i][0]), 0, 1));
};
function makeEnvs() {
  if (envs.length) return; const gen = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), g = new THREE.Mesh(new THREE.CircleGeometry(900, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); g.position.y = -2; g.renderOrder = -5; g.material.depthTest = false; const s2 = sky.clone(); s2.position.set(0, 0, 0); sc.add(s2, g);
  for (const t of [0.03, 0.34, 0.5, 0.6, 0.85]) { setTime(t); g.material.color.copy(U.uSkyAmb.value).multiplyScalar(1.1); g.material.color.r += U.uSunCol.value.r * 0.05; g.material.color.g += U.uSunCol.value.g * 0.05; g.material.color.b += U.uSunCol.value.b * 0.05; envs.push({ t, tex: gen.fromScene(sc, 0, 0.5, 2000).texture }); }
  gen.dispose();
}
function stageInfo(kind) {
  if (kind === "daily") { const seed = dailySeed(), r = rng(seed ^ 0xda11); return { kind, key: "daily-" + dayKey(), seed, name: stageName(seed), tod: r() * 0.2, fog: 0.85 + r() * 0.75, snow: r() < 0.4 ? 1 : 0.25 + r() * 0.4 }; }
  return { kind: "classic", key: "classic-1", seed: CLASSIC, name: "Aurora Pass", tod: 0, fog: 1, snow: 0.4 };
}
async function openStage(kind) {
  const info = stageInfo(kind); if (stage?.key === info.key) return;
  $("load").classList.remove("off"); state = "load"; progress(0.08); await nextFrame(); await nextFrame();
  if (world) { scene.remove(world.root); world.dispose(); }
  stage = info; weather = info; T = makeTrack(info.seed); const ref = referenceRun(T); stage.ref = ref.time; stage.medals = medalTimes(ref.time); driver = makeDriver(T, { mu: 15.5, skill: 0.95 });
  const n = { trees: 0.3, road: 0.45, land: 0.65, props: 0.8 };
  world = await buildWorld(T, renderer, async (k) => { progress(n[k] ?? 0.6); await nextFrame(); }); scene.add(world.root); world.shared.uTracks.value = tracks.rt.texture;
  // corner list for the pace notes
  corners = []; for (let i = 6; i < T.n - 8; i++) { const k = Math.abs(T.K[i]); if (k > 0.0075 && k >= Math.abs(T.K[i - 1]) && k > Math.abs(T.K[i + 1]) && i * DS < T.finish) corners.push({ s: i * DS, dir: Math.sign(T.K[i]), grade: clamp(Math.round((1 / k - 18) / 11) + 1, 1, 6), ice: T.lakeHalf(i * DS) > 10 }); }
  for (const j of T.jumps) corners.push({ s: j, jump: true }); corners.sort((a, b) => a.s - b.s);
  progress(0.88); await nextFrame(); makeEnvs(); applyQuality(); reset(); frame(1 / 60, true);
  try { await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 6000))]); } catch { /* compiles on first use */ }
  progress(1); await nextFrame(); $("load").classList.add("off");
}

// ---------------------------------------------------------------- race state
let me, prev, rivals = [], prevR = [], time = 0, count = 0, countShown = 0, acc = 0, rec = null, best = null, place = 5, clock = 0, tIdle = 0, stuck = 0, result = null, overAt = 0, hit = 0, lastPlace = 5, noteI = 0, flashT = 0, shownOver = false;
const cam = { a: 0, x: 0, y: 0, z: 0, fov: 62, shake: 0, roll: 0, lookY: 0, init: false };
const bestKey = () => "best." + stage.key;
function reset() {
  me = makeCar(T, T.start, 2.1); me.ground = undefined; prev = { ...me }; rivals = makeRivals(T, stage.ref, stage.seed); rivals.forEach((a) => (a.v = 0)); time = 0; stepRivals(rivals, me, T, 0, 0); prevR = rivals.map((a) => ({ ...a }));
  rec = new GhostRecorder(); best = load(bestKey(), null); if (!validGhost(best)) best = null; place = lastPlace = 5; stuck = 0; result = null; hit = 0; noteI = 0; acc = 0; shownOver = false; body.classList.remove("over");
  spray.clear(); tracks.reset(); cam.init = false; $("delta").className = ""; $("flash").className = "sh"; $("note").className = "sh";
}
function begin() { audio.start(); reset(); state = "count"; count = 2.1; countShown = 4; body.className = body.className.replace(/\b(title|over)\b/g, "").trim(); body.classList.add("race"); platform.gameplay(true); }
async function play(kind) { audio.start(); if (stage?.key !== stageInfo(kind).key) { await openStage(kind); } begin(); }
function toTitle() { state = "title"; body.classList.add("title"); body.classList.remove("race", "over"); platform.gameplay(false); drawTitle(); reset(); }
function finish() {
  const t = time - (me.s - T.finish) / Math.max(5, me.speed), medal = medalFor(t, stage.medals), run = rec.pack(t), old = best, isBest = !old || t < old.time;
  result = { t, medal, isBest, old: old?.time ?? null, place }; save(bestKey(), betterGhost(old, run));
  if (stage.kind === "daily") { const o = load("lastDaily", null); if (o && o !== bestKey()) platform.clear("rally." + o); save("lastDaily", bestKey()); }
  state = "done"; overAt = 1.5; audio.finish(medal); call(medal ? medal.toUpperCase() : "FINISH", medal); platform.gameplay(false); if (medal) platform.happytime();
}

function simulate() {
  prev = { ...me }; prevR = rivals.map((a) => ({ s: a.s, x: a.x, y: a.y, z: a.z, h: a.h }));
  if (state === "count") { count -= STEP; const n = Math.ceil(count / 0.7); if (n !== countShown) { countShown = n; if (n > 0) { call(String(n)); audio.beep(false); } else { state = "race"; call("GO"); audio.beep(true); } } me.rpm = lerp(me.rpm, input().gas ? 0.75 : 0.25, 0.08); return; }
  const racing = state === "race"; if (racing) time += STEP;
  const i = racing ? input() : { ...driver(me), gas: me.s < T.finish + 120 && me.speed < 20 ? 0.5 : 0, brake: me.speed > 16 || me.s > T.finish + 120 ? 0.8 : 0 };
  if (me.s > T.finish + 150) { i.brake = me.speed > 1 ? 1 : 0; i.gas = 0; i.steer = 0; }
  const wasAir = me.air, gear = me.gear; stepCar(me, i, T); me.gas = i.gas;
  if (gear < me.gear) audio.shift();
  if (racing || rivals.some((a) => a.s < T.finish + 170)) stepRivals(rivals, me, T, time);
  for (const a of rivals) if (a.s > T.finish + 90) a.v = Math.max(0, a.v - 16 * STEP), (a.s = Math.min(a.s, T.finish + 190 - a.id * 9));
  const hc = racing ? collide(me, rivals, T) : 0; if (hc > 0.12) { audio.crash(hc); cam.shake = Math.max(cam.shake, hc * 0.5); hit = Math.max(hit, hc * 0.5); spray.burst(me.x, me.y, me.z, me.vx, me.vz, 8); }
  if (me.wall >= 0.2 && prev.wall < me.wall) { audio.bank(me.wall); cam.shake = Math.max(cam.shake, me.wall * 0.55); hit = Math.max(hit, me.wall * 0.8); const p = T.pos(me.s, Math.sign(me.d) * (Math.abs(me.d) + 0.9)); spray.burst(p.x, me.y + 0.3, p.z, me.vx, me.vz, 12 + 26 * me.wall | 0); }
  if (wasAir && !me.air && prev.airTime > 0.15) { audio.land(clamp(me.landed, 0.3, 1)); cam.shake = Math.max(cam.shake, 0.25 + me.landed * 0.3); spray.burst(me.x, me.y - 0.1, me.z, me.vx, me.vz, 16); }
  if (!racing) return;
  rec.push(time, me.s, me.d, Math.max(0, me.y - me.ground), wrap(me.h - T.at(me.s).h));
  place = 1 + rivals.filter((a) => a.s > me.s).length;
  if (place < lastPlace && time > 1) { audio.pass(); flash(place === 1 ? "You lead" : `Up to ${place}${["st", "nd", "rd"][place - 1] ?? "th"}`); } lastPlace = place;
  // hopelessly stuck or turned round: back on the road without a menu
  const wrong = Math.cos(me.h - T.at(me.s).h) < -0.25; stuck = (me.speed < 2 && i.gas) || wrong ? stuck + STEP : 0; if (stuck > 1.8) { const p = T.pos(me.s, 0); Object.assign(me, { x: p.x, z: p.z, h: p.h, vx: Math.sin(p.h) * 6, vz: Math.cos(p.h) * 6, yaw: 0, steer: 0, d: 0 }); stuck = 0; }
  if (me.s >= T.finish) finish();
}

// ---------------------------------------------------------------- input: keys, or two thumbs
const keys = new Set(), touches = new Map(); let touchSeen = false, auto = q.get("dev") === "auto", lastSide = 0;
function input() {
  if (auto) return typeof auto === "function" ? auto(me, driver, T) : driver(me);
  const L = keys.has("ArrowLeft") || keys.has("KeyA"), R = keys.has("ArrowRight") || keys.has("KeyD"), up = keys.has("ArrowUp") || keys.has("KeyW"), dn = keys.has("ArrowDown") || keys.has("KeyS"), sp = keys.has("Space");
  let steer = (L ? 1 : 0) - (R ? 1 : 0), gas = up ? 1 : 0, brake = dn ? 1 : 0, hand = sp;
  if (touchSeen && !L && !R && !up && !dn) { const s = [...touches.values()], l = s.includes(1), r = s.includes(-1); gas = 1; if (l && r) { hand = true; brake = 0.35; steer = lastSide * 0.85; } else steer = l ? 1 : r ? -1 : 0; }
  return { steer: helpSteer(me, steer, T, hand), gas, brake, hand };
}
addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  if (e.code === "KeyM") toggleMute(); else if (state === "load") return;
  else if (state === "title") { if (["ArrowUp", "KeyW", "Space"].includes(e.code) || (e.code === "Enter" && document.activeElement === body)) begin(); }
  else if (e.code === "KeyR" || (state === "done" && shownOver && (e.code === "Space" || (e.code === "Enter" && document.activeElement === body)))) begin(); else if (e.code === "Escape" && state === "done") toTitle();
});
addEventListener("keyup", (e) => keys.delete(e.code)); addEventListener("blur", () => { keys.clear(); touches.clear(); }); addEventListener("contextmenu", (e) => e.preventDefault());
const cv = renderer.domElement;
cv.addEventListener("pointerdown", (e) => { audio.start(); if (e.pointerType === "mouse") { if (state === "title") begin(); return; } touchSeen = true; body.classList.add("touch"); if (state === "title") { begin(); return; } const s = e.clientX < innerWidth / 2 ? 1 : -1; if (![...touches.values()].length) lastSide = s; touches.set(e.pointerId, s); });
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, (e) => { touches.delete(e.pointerId); const l = [...touches.values()]; if (l.length === 1) lastSide = l[0]; });
cv.addEventListener("pointermove", (e) => { if (touches.has(e.pointerId)) { const s = e.clientX < innerWidth / 2 ? 1 : -1; if (touches.size === 1) lastSide = s; touches.set(e.pointerId, s); } });
for (const n of ["touchstart", "touchmove"]) cv.addEventListener(n, (e) => e.preventDefault(), { passive: false });

// ---------------------------------------------------------------- screens
const MEDAL = { gold: "#ffc94d", silver: "#dfe7ee", bronze: "#e39a63" };
const medalIcon = (m) => svg(`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 1h14l-4 10h-6z" fill="${m ? "#f2553d" : "#2a4152"}"/><circle cx="16" cy="20" r="10.5" fill="${m ? MEDAL[m] : "#2a4152"}"/><path d="m16 13.4 2 4.2 4.6.6-3.4 3.1.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.1 4.6-.6z" fill="rgba(11,26,36,${m ? 0.55 : 0.35})"/></svg>`);
const button = (cls, title, sub, fn, icon) => { const b = h("button", { className: "go " + cls, type: "button" }, h("div", {}, h("b", { textContent: title }), h("span", { textContent: sub }))); if (icon) b.append(h("div", { className: "md" }, icon)); b.onclick = () => { b.blur(); fn(); }; return b; };
const left = () => { const m = Math.floor(untilNextDay() / 60000); return `${Math.floor(m / 60)} h ${m % 60} min`; };
function drawTitle() {
  const c = load("best.classic-1", null), d = stageInfo("daily"), b = load("best." + d.key, null), cm = validGhost(c) && stage?.kind === "classic" ? medalFor(c.time, stage.medals) : load("medal.classic-1", null);
  const drive = phone || touchSeen ? h("div", { id: "keys", textContent: "Hold left or right to steer. Hold both to slide." }) : h("div", { id: "keys" }, h("kbd", { textContent: "↑ ← →" }), " or ", h("kbd", { textContent: "W A D" }), " drive   ", h("kbd", { textContent: "↓" }), " brake   ", h("kbd", { textContent: "Space" }), " handbrake   ", h("kbd", { textContent: "R" }), " restart");
  $("menu").replaceChildren(button("main", "Race", c ? `Aurora Pass, your best ${formatTime(c.time)}` : "Aurora Pass, 4 rivals", () => play("classic"), medalIcon(cm)), button("", "Today’s stage", b ? `${d.name}, your best ${formatTime(b.time)}` : `${d.name}, new in ${left()}`, () => play("daily"), medalIcon(b ? load("medal." + d.key, null) : null)), drive);
}
function showOver() {
  const r = result, m = stage.medals, nx = nextMedal(r.t, m), nth = ["1st", "2nd", "3rd", "4th", "5th"][r.place - 1]; shownOver = true;
  if (r.isBest) save("medal." + stage.key, r.medal);
  const a = r.old == null ? "First time on the board." : r.isBest ? `New best, ${(r.old - r.t).toFixed(2)} s faster.` : `${(r.t - r.old).toFixed(2)} s behind your best.`, b = nx ? `${nx.missing.toFixed(2)} s to ${nx.medal}.` : "Gold. Beat your own ghost.";
  $("card").replaceChildren(h("h2", { textContent: `${stage.name}, ${nth} of 5` }), h("div", { id: "rt", className: "sh", textContent: formatTime(r.t) }), h("div", { id: "rl", textContent: `${a} ${b}` }),
    h("div", { id: "medals" }, ...["gold", "silver", "bronze"].map((k) => h("div", { className: r.t <= m[k] ? "got" : "" }, medalIcon(k), formatTime(m[k])))),
    h("div", { className: "row" }, button("main", "Again", r.isBest ? "Race your new ghost" : "Chase your ghost", begin), stage.kind === "daily" ? button("", "Aurora Pass", "The classic stage", () => play("classic")) : button("", "Today’s stage", `${stageName(dailySeed())}, new in ${left()}`, () => play("daily"))));
  body.classList.remove("race"); body.classList.add("over");
}
let callTimer = 0; function call(t, medal) { const c = $("call"); c.textContent = t; c.style.color = medal ? MEDAL[medal] : ""; c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); callTimer = 1; }
function flash(t) { $("flash").textContent = t; $("flash").classList.add("on"); flashT = 1.3; }
const icon = { on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" stroke="none"/><path d="M16 8.5a5 5 0 0 1 0 7M18.7 5.8a9 9 0 0 1 0 12.4"/></svg>', off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" stroke="none"/><path d="m16 9 6 6m0-6-6 6"/></svg>' };
const drawMute = () => $("mute").replaceChildren(svg(audio.muted ? icon.off : icon.on)); function toggleMute() { audio.setMuted(!audio.muted); save("muted", audio.muted); drawMute(); }
$("mute").onclick = () => { $("mute").blur(); toggleMute(); }; $("again").onclick = () => { $("again").blur(); if (state !== "load") begin(); };

for (let i = 0; i < 14; i++) $("rev").append(h("i", { className: i > 11 ? "r" : i > 8 ? "h" : "" }));
const dots = LIVERIES.slice(1).map(() => h("b")), gDot = h("b", { className: "g" }); $("line").append(...dots, gDot);
const NOTE = (c) => { const g = c.jump ? '<path d="M6 36 24 14l18 22" fill="none" stroke="#f8f1e2" stroke-width="6"/>' : (() => { const a = [150, 128, 105, 82, 58, 36][c.grade - 1] * Math.PI / 180, x = 24 + Math.sin(a) * 17, y = 22 - Math.cos(a) * 17, ax = Math.atan2(x - 24, 22 - y), p = (da, l) => `${(x - Math.sin(ax + da) * l).toFixed(1)} ${(y + Math.cos(ax + da) * l).toFixed(1)}`; return `<g ${c.dir > 0 ? 'transform="matrix(-1 0 0 1 48 0)"' : ""}><path d="M24 44V26Q24 22 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${c.grade < 3 ? "#ff8a6b" : "#f8f1e2"}" stroke-width="6"/><path d="M${p(0.75, 13)} L${x.toFixed(1)} ${y.toFixed(1)} L${p(-0.75, 13)}" fill="none" stroke="${c.grade < 3 ? "#ff8a6b" : "#f8f1e2"}" stroke-width="5"/></g>`; })(); return svg(`<svg viewBox="0 0 48 48">${g}</svg>`); };
let noteShown = null, hudT = 0;
function hud(dt) {
  const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  if (flashT > 0 && (flashT -= dt) <= 0) $("flash").classList.remove("on");
  if (state !== "race" && state !== "count") return; if ((hudT -= dt) > 0) return; hudT = 0.045;
  set("p", String(place)); set("time", formatTime(time)); set("v", String(Math.round(me.speed * 3.6)));
  const on = Math.round(clamp(me.rpm, 0, 1.06) * 14); [...$("rev").children].forEach((e, i) => e.classList.toggle("on", i < on));
  const at = (s) => clamp((s - T.start) / (T.finish - T.start), 0, 1) * 100 + "%"; $("line").firstElementChild.style.width = at(me.s); rivals.forEach((a, i) => (dots[i].style.left = at(a.s)));
  gDot.style.display = best ? "" : "none"; if (best) gDot.style.left = at(ghostAt(best, time).s);
  if (best && time > 2) { const g = ghostTimeAt(best, me.s), e = $("delta"); if (g != null) { const d = time - g; set("delta", formatDelta(d)); e.className = "on " + (d < 0 ? "up" : "down"); } }
  while (noteI < corners.length && corners[noteI].s < me.s + 2) noteI++;
  const c = corners[noteI], n = c && c.s - me.s < 26 + me.speed * 2.5 ? c : null; if (n !== noteShown) { noteShown = n; if (n) $("note").replaceChildren(NOTE(n), h("span", { className: "big", textContent: n.jump ? "Jump" : n.ice ? `Ice ${n.grade}` : String(n.grade) })); $("note").classList.toggle("on", !!n); }
  $("tl").classList.toggle("on", [...touches.values()].includes(1)); $("tr").classList.toggle("on", [...touches.values()].includes(-1));
}

// ---------------------------------------------------------------- picture
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), slope = (s, d, h2) => { const p = T.at(s), e = 1.3, rel = wrap(h2 - p.h), c = Math.cos(rel), n = Math.sin(rel), H = (ds, dd) => { const a = T.pos(s + ds, d + dd); return T.height(s + ds, d + dd, a.x, a.z, 0); }; return { pitch: -Math.atan2(H(c * e, n * e) - H(-c * e, -n * e), 2 * e), roll: Math.atan2(H(-n * 0.8, c * 0.8) - H(n * 0.8, -c * 0.8), 1.6) }; };
const looks = cars.map(() => ({ pitch: 0, roll: 0, bp: 0, br: 0, brake: 0, v: 0, gas: 1 }));
function poseCar(i, st, dt, up) {
  const L = looks[i], g = st.air ? { pitch: clamp(-(st.vy ?? 0) * 0.018, -0.12, 0.16), roll: L.roll * 0.98 } : slope(st.s, st.d, st.h), k = Math.min(1, dt * (st.air ? 3 : 14)); L.pitch += (g.pitch - L.pitch) * k; L.roll += (g.roll - L.roll) * k;
  const acc2 = dt > 0 ? clamp((st.speed - L.v) / dt, -16, 14) : 0; L.v = st.speed; L.bp += (-acc2 * 0.0036 - L.bp) * Math.min(1, dt * 6); const side = clamp(st.latG ?? 0, -1, 1); L.br += (side * 0.055 - L.br) * Math.min(1, dt * 7);
  const comp = st.comp ?? 0; cars[i].pose({ x: st.x, y: st.y, z: st.z, h: st.h, pitch: L.pitch, roll: -L.roll, bp: L.bp, br: L.br, heave: -comp * 0.09 + Math.sin(clock * 31 + i) * 0.004 * Math.min(1, st.speed / 20), steer: st.steer, speed: st.speed, up }, dt);
  L.brake += ((st.braking ? 1 : 0) - L.brake) * Math.min(1, dt * 14); cars[i].u.uBrake.value = L.brake; cars[i].u.uSnowed.value = 0.45 + 0.34 * clamp((st.s - T.start) / 2200, 0, 1);
}
function frame(dt, still = false) {
  clock += dt; U.uTime.value = clock;
  if (!still && state !== "load") { acc += Math.min(dt, 0.1); while (acc >= STEP) { acc -= STEP; if (state !== "title") simulate(); } }
  const k = clamp(acc / STEP, 0, 1), P = { ...me, x: lerp(prev.x, me.x, k), y: lerp(prev.y, me.y, k), z: lerp(prev.z, me.z, k), h: prev.h + wrap(me.h - prev.h) * k };
  P.latG = -me.yaw * me.speed / 22; const up = Math.max(0, me.y - (me.ground ?? me.y)); poseCar(0, P, dt, up);
  const kmh = me.speed;
  rivals.forEach((a, i) => { const o = prevR[i] ?? a, st = { x: lerp(o.x, a.x, k), y: lerp(o.y, a.y, k), z: lerp(o.z, a.z, k), h: o.h + wrap(a.h - o.h) * k, s: a.s, d: a.d, speed: a.v, steer: clamp(T.K[clamp(Math.round(a.s / DS), 0, T.n - 1)] * 12 - a.yawOff * 1.2, -0.8, 0.8), air: a.air, vy: a.vy, latG: -T.K[clamp(Math.round(a.s / DS), 0, T.n - 1)] * a.v * a.v / 22, braking: a.v > a.base[clamp(Math.round(a.s / DS) + 6, 0, T.n - 1)] * a.factor + 1 }; cars[i + 1].root.visible = Math.abs(a.s - me.s) < 330; poseCar(i + 1, st, dt, Math.max(0, a.y - (a.ground ?? a.y))); });
  // ghost of your own best run
  const showG = !!best && (state === "race" || state === "count") && !still; ghostCar.root.visible = false;
  if (showG) { const g = ghostAt(best, time), p = T.pos(g.s, g.d); if (Math.abs(g.s - me.s) > 1.5 && Math.abs(g.s - me.s) < 220 && time > 0.4) { const y = T.height(g.s, g.d, p.x, p.z, 0) + g.up, sl = slope(g.s, g.d, p.h + g.yaw); ghostCar.root.visible = true; ghostCar.pose({ x: p.x, y, z: p.z, h: p.h + g.yaw, pitch: sl.pitch, roll: -sl.roll, steer: 0, speed: 20 }, dt); } }

  // time of day follows the road
  const tod = todAt(P.s); setTime(tod, 0, weather); hemi.color.copy(light.sky); hemi.groundColor.copy(light.gnd); hemi.intensity = light.hemi; sun.color.copy(light.sun); sun.intensity = light.si;
  let e = envs[0]; for (const v of envs) if (Math.abs(v.t - tod) < Math.abs(e.t - tod)) e = v; if (envTex !== e.tex) scene.environment = envTex = e.tex; scene.environmentIntensity = 0.95;

  // camera
  const L = LEVELS[Q.level], tall = camera.aspect < 0.8, sp = clamp(kmh / 46, 0, 1);
  if (state === "title" || state === "load") { const a = P.h + 2.42 + Math.sin(clock * 0.16) * 0.3, r = tall ? 8.2 : 6.2; const sideShift = tall ? 0 : 1.7; V.set(P.x + Math.sin(a) * r, P.y + 1.35 + Math.sin(clock * 0.21) * 0.25, P.z + Math.cos(a) * r); camera.position.copy(V); V2.set(P.x, P.y + (tall ? 0.9 : 0.85), P.z); const rx = Math.cos(a), rz = -Math.sin(a); V2.x -= rx * sideShift; V2.z -= rz * sideShift; camera.up.set(0, 1, 0); camera.lookAt(V2); camera.fov = tall ? 58 : 44; cam.init = false; }
  else if (state === "done") { const a = cam.a + Math.min(1.9, (1.5 - overAt) * 0.42 + 0.0) , r = 7.2; const g = Math.max(P.y + 1.7, P.y); V.set(P.x - Math.sin(a) * r, g, P.z - Math.cos(a) * r); camera.position.lerp(V, Math.min(1, dt * 4)); V2.set(P.x, P.y + 0.9, P.z); camera.up.set(0, 1, 0); camera.lookAt(V2); if (!tall) camera.rotateY(0.20); else camera.rotateX(-0.12); camera.fov += (50 - camera.fov) * Math.min(1, dt * 2); }
  else {
    const travel = kmh > 4 ? Math.atan2(me.vx, me.vz) : P.h, aim = P.h + clamp(wrap(travel - P.h), -0.7, 0.7) * 0.62; if (!cam.init) { cam.a = P.h; cam.y = P.y; cam.init = true; cam.fov = 60; }
    cam.a += wrap(aim - cam.a) * Math.min(1, dt * 7); cam.y += (P.y - cam.y) * Math.min(1, dt * (me.air ? 5 : 13));
    const back = (tall ? 6.3 : 5.5) + sp * 0.15, hi = (tall ? 2.65 : 2.2) - sp * 0.2, sx = Math.sin(cam.a), cz = Math.cos(cam.a); let x = P.x - sx * back, z = P.z - cz * back; const c = T.locate(x, z, me.s), gr = T.height(c.s, c.d, x, z) + 0.9;
    let y = Math.max(cam.y + hi, gr); cam.shake *= Math.exp(-dt * 6); const sh = cam.shake + sp * sp * 0.018 + (Math.abs(me.d) > HALF - 0.3 && T.lakeHalf(me.s) < 10 ? 0.05 * sp : 0); x += Math.sin(clock * 47) * sh * 0.22; y += Math.sin(clock * 61 + 1) * sh * 0.26;
    camera.position.set(x, y, z); const f = T.at(Math.min(T.length - 4, me.s + 14)); V2.set(P.x + sx * 9, cam.y + (tall ? 0.7 : 0.9) + clamp((f.y - me.y) * 0.35, -1.6, 1.6), P.z + cz * 9); cam.roll += (clamp(-me.yaw * sp * 0.035, -0.05, 0.05) - cam.roll) * Math.min(1, dt * 4); camera.up.set(Math.cos(cam.a) * cam.roll, 1, -Math.sin(cam.a) * cam.roll); camera.lookAt(V2);
    cam.fov += ((tall ? 74 : 58) + sp * sp * (tall ? 14 : 20) - cam.fov) * Math.min(1, dt * 3); camera.fov = cam.fov;
  }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sky.position.copy(camera.position); world.mountains.position.set(camera.position.x, camera.position.y * 0.55, camera.position.z);

  // sun, headlights
  const F = LEVELS[Q.level].range, dir = U.uSunDir.value, fx = state === "title" ? 0 : Math.sin(P.h) * F * 0.62, fz = state === "title" ? 0 : Math.cos(P.h) * F * 0.62, tx = 2 * F / sun.shadow.mapSize.x * 4; sun.target.position.set(Math.round((P.x + fx) / tx) * tx, Math.round(P.y / tx) * tx, Math.round((P.z + fz) / tx) * tx); sun.position.copy(sun.target.position).addScaledVector(dir, 150);
  const hs = Math.sin(P.h), hc = Math.cos(P.h), pit = looks[0].pitch; head.position.set(P.x + hs * 1.6, P.y + 1.15, P.z + hc * 1.6); head.target.position.set(P.x + hs * 24, P.y + 0.1 - Math.tan(pit) * 24, P.z + hc * 24); head.intensity = light.lamp * 430;
  for (const u of [spray.u, snowfall.u]) { u.uHead.value.set(head.position.x, head.position.y, head.position.z, 1); u.uHeadDir.value.copy(head.target.position).sub(head.position).normalize(); }
  const px = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); spray.u.uPx.value = snowfall.u.uPx.value = px; if (world.shared.uPx) world.shared.uPx.value = px; snowfall.u.uAmount.value = weather.snow;

  // snow in the air and tracks on the road
  if (state !== "title" && !still) {
    spray.car(me, dt, 1, L.spray); for (const a of rivals) if (Math.abs(a.s - me.s) < 120) { a.vx = Math.sin(a.h) * a.v; a.vz = Math.cos(a.h) * a.v; a.speed = a.v; a.gas = 1; spray.car(a, dt, 0.85, L.spray * (Math.abs(a.s - me.s) < 45 ? 1 : 0.5)); }
    tracks.car("me", me.s, me.d, wrap(me.h - T.at(me.s).h), me.slip, me.speed, me.air, me.s); for (const a of rivals) tracks.car(a.id, a.s, a.d, a.yawOff, a.yawOff, a.v, a.air, me.s);
  }
  spray.step(dt); tracks.flush(me.s); world.shared.uPlayerS.value = me.s; world.lod(P.x + Math.sin(P.h) * 18, P.z + Math.cos(P.h) * 18, L.lod);

  // draw
  if (!noDraw) {
  renderer.info.reset(); const lakeNear = me.s > T.marks.lake0 - 190 && me.s < T.marks.lake1 + 20; if (lakeNear && L.mirror) mirror.render(renderer, scene, camera, T.lakeY, world.reflect, [world.root.userData.ice, spray.mesh, snowfall]); else world.reflect.uReflOn.value = 0;
  renderer.setRenderTarget(post.main); renderer.render(scene, camera);
  const u = post.final.uniforms; u.uExp.value = light.exposure * (state === "title" ? 1.32 : 1.06); u.uTime.value = clock % 10; u.uNight.value = smooth(0.55, 0.78, tod); hit *= Math.exp(-dt * 5); u.uHit.value = hit; u.uSpeed.value = state === "race" ? smooth(0.32, 1, sp) : 0; V.set(P.x + Math.sin(cam.a) * 60, cam.y + 2, P.z + Math.cos(cam.a) * 60).project(camera); if (state === "race") u.uVp.value.set(clamp(V.x * 0.5 + 0.5, 0.2, 0.8), clamp(V.y * 0.5 + 0.5, 0.35, 0.75));
  V.copy(camera.position).addScaledVector(U.uGlowDir.value, 500); V2.copy(U.uGlowDir.value).transformDirection(camera.matrixWorldInverse); V.project(camera); const facing = smooth(0.35, 0.8, -V2.z); u.uShaftCol.value.copy(U.uFogSun.value); post.render({ x: V.x * 0.5 + 0.5, y: V.y * 0.5 + 0.5 }, facing * (1 - smooth(0.5, 0.66, tod)) * 0.85);
  }

  // ears
  let nr = null; for (const a of rivals) { const d = Math.hypot(a.x - me.x, a.z - me.z); if (!nr || d < nr.dist) nr = { dist: d, pan: -((a.x - me.x) * Math.cos(me.h) - (a.z - me.z) * Math.sin(me.h)) / 9, rpm: 0.35 + 0.6 * ((a.v / 12) % 1) }; }
  audio.frame({ rpm: me.rpm, gas: me.gas ?? 0, speed: me.speed, slip: Math.abs(me.slip), ice: me.ice, air: me.air, live: state === "race" || state === "count" ? 1 : state === "done" ? 0.4 : 0, near: nr });
  if (state === "done" && !shownOver && (overAt -= dt) <= 0) showOver(); else if (state === "done" && shownOver) overAt -= dt * 0.35;
  hud(dt);
}

// ---------------------------------------------------------------- go
let last = 0;
function loop(t) { requestAnimationFrame(loop); const ms = t - last; last = t; if (state === "load" || paused) return; watchFrames(ms); frame(Math.min(0.1, ms / 1000)); }
let paused = false, noDraw = false; document.addEventListener("visibilitychange", () => { paused = document.hidden; audio.pause(paused); last = performance.now(); if (paused) { keys.clear(); touches.clear(); } });
addEventListener("resize", () => { if (T) { applyQuality(); if (dev && state !== "load") frame(0, true); } });
(async () => {
  await platform.init(); platform.loadingStart(); platform.onMute((m) => audio.setPortalMute(m)); audio.setMuted(!!load("muted", false)); drawMute(); const s = load("quality", null); if (s != null && !dev) Q.level = clamp(s, 0, phone ? 2 : 3);
  if (q.has("q")) Q.level = clamp(Number(q.get("q")), 0, 3); if (phone) body.classList.add("touch"), (touchSeen = true);
  try { await document.fonts.load('italic 700 40px "Barlow Condensed"'); await document.fonts.ready; } catch { /* system font */ }
  await openStage(q.get("stage") === "daily" ? "daily" : "classic"); state = "title"; drawTitle(); platform.loadingStop(); if (!dev) requestAnimationFrame((t) => { last = t; loop(t); });
  if (dev) window.__rally = { frame, begin, reset, toTitle, play, renderer, scene, camera, Q, applyQuality, get state() { return state; }, get me() { return me; }, get T() { return T; }, get time() { return time; }, get rivals() { return rivals; }, get stage() { return stage; }, get place() { return place; }, set auto(v) { auto = v; }, set noDraw(v) { noDraw = v; }, run(n) { for (let i = 0; i < n; i++) simulate(); }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries, prog: renderer.info.programs.length }) };
})();

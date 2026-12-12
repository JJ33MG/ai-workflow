// Plank to Paradise — chapter 1 "On the raft" and chapter 2 "Sailing" (first person, blocky voxel style).
// Story: the plane went down, you wake on one plank, a radio speaks of survivors. Chapter 1: survive two days on a
// growing raft with a shark circling, hunger and thirst, then a crate with a sail and a map fragment ends the chapter.
// Chapter 2: build a sail and a rudder, steer across the sea (wreckage, a sandbank, a dog or cat on a door, a storm)
// until the raft touches the island's beach.
// The raft is the frame of reference: raft blocks, objects, the player on the raft, the shark and the fish use
// raft-local coordinates. `F` (frame) says where the raft is in the world; world things are drawn through it.
import * as THREE from "three";
import { tex, mat } from "./textures.js";
import { waveH, raftRect, look, setDayPhase, makeOcean, makeSky, makeSun, makeMoon, makeClouds, makeRain, frame, setFrame, toWorld, toLocal } from "./world.js";
import { startAudio, sfx, setRain, setWind } from "./audio.js";
import { Shark } from "./shark.js";
import { makeFish, makeSpear, makeKnife, makeCup, makeBottle, makeScrap, makeCampfire, animateCampfire, makeCatcher, setCatcherLevel, makeChest, makeTail,
  makeSail, setSailShape, makeRudder, makeDoor, makePet, animatePet, makeSandbank, sandbankTop, COCONUT_SPOTS, makeWing, makeWreckCrate, makeCoconut, makeNails, makeRod, makeClothRoll } from "./props.js";
import { makeIsland, ISLE_HALF, islandLandAt, groundTop } from "./island.js";
import { drawMap } from "./map.js";
import { iconURL, ICONS } from "./icons.js";
import { tr, raw, fillKeys, getLang, setLang, applyStatic } from "./i18n.js";

const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");
const MANUAL = params.has("manual");
const CH2_START = params.get("chapter") === "2"; // start a prepared chapter 2 (tests, screenshots, a quick look) // recordings: the page only advances when told to (fixed frame rate)
const SAVE_KEY = DEBUG ? "ptp3d.save.debug" : "ptp3d.save.v2";
const LEGACY_KEY = "ptp3d.save.v1"; // chapter-1 saves (format version 1) are migrated on load
const SAVE_V = 2;

// ---------- tuning ----------
const DAY = 360;              // seconds per in-game day
const START_PHASE = 0.06;     // the game starts in the morning of day 1
const SURVIVE_PHASE = 1.6;    // sunset of day 2 (phases counted from the first sunrise)
const FOOD_RATE = 100 / 430, WATER_RATE = 100 / 310;
const COOK_T = { fish: 8, cup: 10 };
const LOST_LIFE = 180;        // the barrel with your things floats for 3 minutes
// chapter 2
const CH2_PHASE = 2.04;       // chapter 2 starts at dawn of day 3
const ISLE_W = { x: -1080, z: -330 };                 // the island's centre in the world (the raft starts at 0,0)
const ISLE_YAW = Math.atan2(-ISLE_W.x, -ISLE_W.z);    // the island's beach (+z) faces the way you come from
const TRIP0 = Math.hypot(ISLE_W.x, ISLE_W.z);
const WIND_BASE = ISLE_YAW - 0.8;                     // the wind blows across your way, a little behind (a broad reach)
const VMAX = 3.3;             // top speed (m/s) with a full sail running before the wind (the trip takes ~1-1.5 days)
const BANK_R = [4.3, 3.2];    // sandbank radii
const STORM_WARN = 40, STORM_ON = 80;

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: DEBUG });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById("game").appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, look.fogNear, look.fogFar);
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 1500);
camera.rotation.order = "YXZ";
scene.add(camera);

const hemi = new THREE.HemisphereLight(0xffffff, 0x3399aa, 1);
const sunLight = new THREE.DirectionalLight(0xffffff, 2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
Object.assign(sunLight.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 90 });
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.03;
scene.add(hemi, sunLight, sunLight.target);
const fireLight = new THREE.PointLight(0xff9a4a, 0, 11, 1.4); // the campfire's glow (one light, created up front)
scene.add(fireLight);

const sky = makeSky(); scene.add(sky);
const sun = makeSun(); scene.add(sun);
const moon = makeMoon(); scene.add(moon);
const clouds = makeClouds(); scene.add(clouds);
const ocean = makeOcean(); scene.add(ocean);
const rainMesh = makeRain(); scene.add(rainMesh);
// Chapter 1: no land anywhere. island.js stays for chapter 2; its lagoon map is moved far out of the sea.
ocean.material.uniforms.uIsleC.value.set(1e5, 1e5);
const _white = new THREE.Color(0xffffff);

// ---------- game state ----------
const INV0 = { hook: 1, plank: 0, leaf: 0, rope: 0, scrap: 0, spear: 0, knife: 0, campfire: 0, catcher: 0, chest: 0, fish: 0, cooked: 0, cup: 0, cupWater: 0, bottle: 0,
  sail: 0, rudder: 0, nails: 0, coconut: 0, cloth: 0 };
function freshCh2() {
  return {
    frame: { x: 0, z: 0, h: 0 }, v: 0, omega: 0, level: 0, sailT: 0, dist: 0, trail: [], started: G.time,
    wind: { yaw: WIND_BASE, s: 1 }, storm: { phase: "none", t: 0, k: 0 },
    pet: { kind: null, state: "none", x: 0, z: 0, food: 80 }, door: null, wrecks: [], bank: null, seen: {},
  };
}
function freshState() {
  return {
    v: SAVE_V, chapter: 1,
    time: 0, stats: { hp: 100, food: 85, water: 78 }, inv: { ...INV0 },
    flags: {}, goals: { raft: false, spear: false, scared: false, cooked: false, survive: false, sail: false, rudder: false, pet: false, storm: false, island: false },
    count: { fish: 0, scared: 0, deaths: 0, cooked: 0, caught: 0, crafted: 0, barks: 0 },
    rain: { k: 0, until: -1, next: 105 }, ch2: null,
  };
}
let G = freshState();
let inv = G.inv;
let t = 0; // animation clock (seconds)
const phaseAbs = () => START_PHASE + G.time / DAY;
const dayNum = () => Math.floor(phaseAbs()) + 1;
const dayPhase = () => phaseAbs() % 1;

let rainK = 0, stormK = 0, flash = 0;
// The sky and the light are world things: the sun, moon and stars turn around you when the raft turns.
const sunL = new THREE.Vector3(), moonL = new THREE.Vector3(), lightL = new THREE.Vector3();
ocean.material.uniforms.uSunDir.value = lightL;
const toLocalDir = (v, out) => out.set(frame.c * v.x - frame.s * v.z, v.y, frame.s * v.x + frame.c * v.z);
function applyLook() {
  setDayPhase(dayPhase(), Math.min(1, rainK), stormK);
  toLocalDir(look.sunPos, sunL); toLocalDir(look.moonPos, moonL); toLocalDir(look.sunDir, lightL);
  sky.rotation.y = -frame.h; clouds.rotation.y = -frame.h;
  const f2 = flash * flash; // the sky lights up only for the first instant of a strike
  if (flash > 0) { look.horizon.lerp(_white, f2 * 0.3); look.zenith.lerp(_white, f2 * 0.2); }
  scene.fog.color.copy(look.horizon);
  hemi.color.copy(look.hemiSky); hemi.groundColor.copy(look.hemiGround); hemi.intensity = look.hemi + f2 * 1.8;
  sunLight.color.copy(look.sun); sunLight.intensity = look.light;
  sky.material.uniforms.uGlow.value = look.glow;
  sky.material.uniforms.uNight.value = look.night * (1 - stormK);
  ocean.material.uniforms.uFogColor.value.copy(look.horizon);
  ocean.material.uniforms.uLight.value = look.light / 2.4;
  sun.userData.core.material.color.copy(look.sun).lerp(new THREE.Color(0xffffff), 0.55);
  sun.visible = look.sunUp > 0.02;
  sun.userData.halo.material.color.copy(look.sun);
  sun.userData.halo.material.opacity = (0.18 + look.glow * 0.2) * look.sunUp;
  moon.visible = look.moonUp > 0.02;
  moon.traverse((o) => { if (o.material) o.material.opacity = (o.material.userData.base ??= o.material.opacity) * look.moonUp; });
  clouds.children[0].children[0].material.emissive.copy(look.horizon).lerp(_white, Math.max(0, 0.45 - 0.3 * look.night - 0.4 * stormK));
  updateIslandHaze();
}

// ---------- raft ----------
const blockGeo = new THREE.BoxGeometry(1, 1, 1);
const plankMat = mat("planks");
const crackGeo = new THREE.BoxGeometry(1.006, 1.006, 1.006);
const raft = new THREE.Group(); scene.add(raft);
const cells = new Map(); // "x,z" -> mesh
const key = (x, z) => `${x},${z}`;
const BLOCK_Y = -0.15, RAFT_TOP = 0.35;
function addBlock(x, z) {
  const m = new THREE.Mesh(blockGeo, plankMat);
  m.position.set(x, BLOCK_Y, z);
  m.castShadow = m.receiveShadow = true;
  m.userData = { cell: [x, z], shake: 0, crack: null };
  raft.add(m); cells.set(key(x, z), m);
  updateRaftRect();
  return m;
}
function removeBlock(x, z) {
  const m = cells.get(key(x, z));
  if (!m) return;
  raft.remove(m); cells.delete(key(x, z));
  updateRaftRect();
}
function crackBlock(m, stage) {
  if (!m.userData.crack) {
    const c = new THREE.Mesh(crackGeo, new THREE.MeshBasicMaterial({ map: tex("crack"), transparent: true, depthWrite: false }));
    m.add(c); m.userData.crack = c;
  }
  m.userData.crack.material.opacity = [0, 0.55, 0.85, 1][stage] ?? 1;
  m.userData.crack.rotation.y = stage * Math.PI / 2;
}
const raftCenter = { x: 0, z: 0, half: 0.5 };
function updateRaftRect() {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (const m of cells.values()) { const [x, z] = m.userData.cell; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
  Object.assign(raftRect, { minX: a - 0.5, maxX: b + 0.5, minZ: c - 0.5, maxZ: d + 0.5 });
  Object.assign(raftCenter, { x: (a + b) / 2, z: (c + d) / 2, half: Math.max(b - a, d - c) / 2 + 0.5 });
  ocean.material.uniforms.uRaft.value.set(raftRect.minX, raftRect.minZ, raftRect.maxX, raftRect.maxZ);
}
function has3x3() {
  for (const m of cells.values()) {
    const [x0, z0] = m.userData.cell;
    let ok = true;
    for (let x = 0; x < 3 && ok; x++) for (let z = 0; z < 3 && ok; z++) if (!cells.has(key(x0 + x, z0 + z))) ok = false;
    if (ok) return true;
  }
  return false;
}

// ---------- objects on raft cells: campfire, water catcher, chest ----------
const OBJ_TYPES = new Set(["campfire", "catcher", "chest", "sail", "rudder"]);
const OBJ_TOP = { campfire: 0.62, catcher: 0.95, chest: 0.7, sail: 4.4 };
const NAILS = new THREE.BoxGeometry(0.06, 0.03, 0.06);
const objs = new Map();
const hitGeo = new THREE.BoxGeometry(0.9, 1.0, 0.9);
function addObj(type, x, z, data) {
  const mesh = type === "campfire" ? makeCampfire() : type === "catcher" ? makeCatcher() : type === "chest" ? makeChest() : type === "sail" ? makeSail() : makeRudder();
  mesh.position.set(x, RAFT_TOP, z);
  mesh.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  const hit = new THREE.Mesh(hitGeo); hit.visible = false; hit.position.set(x, RAFT_TOP + 0.5, z);
  if (type === "sail") hit.scale.set(0.6, 2.2, 0.6);
  raft.add(mesh, hit);
  const o = { type, x, z, mesh, hit, data: data ?? (type === "campfire" ? { grill: [null, null] } : type === "catcher" ? { water: 0 } : type === "chest" ? { items: {} } : {}) };
  hit.userData.obj = o;
  if (type === "campfire") for (let i = 0; i < 2; i++) if (o.data.grill[i]) grillMesh(o, i);
  if (o.data.nailed) nailMesh(o);
  objs.set(key(x, z), o);
  return o;
}
function nailMesh(o) { // four nail heads at the foot of a nailed-down object
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = new THREE.Mesh(NAILS, metalMat); n.position.set(a * 0.36, 0.015, b * 0.36); o.mesh.add(n); }
}
function grillMesh(o, i) {
  const s = o.mesh.userData.slots[i], g = o.data.grill[i];
  s.clear();
  if (!g) return;
  const done = g.t >= COOK_T[g.kind];
  if (g.kind === "fish") { const f = makeFish(done, 0.8), w = new THREE.Group(); f.rotation.x = Math.PI / 2; w.rotation.y = Math.PI / 2; w.position.y = 0.02; w.add(f); s.add(w); }
  else { const c = makeCup(true); c.position.y = 0.06; s.add(c); }
  s.userData.done = done;
}

// ---------- player ----------
const P = { pos: new THREE.Vector3(0, RAFT_TOP, 0), vel: new THREE.Vector3(), yaw: 0.35, pitch: -0.15, onGround: true, inWater: false, wall: false, walkT: 0, stepT: 0, waterT: 0 };
const lookTarget = { yaw: P.yaw, pitch: P.pitch };
const EYE = 1.62, RAD = 0.3, HEIGHT = 1.8;
let bob = 0, shakeK = 0, groundKind = null;

function collides(px, py, pz) {
  const x0 = Math.floor(px - RAD + 0.5), x1 = Math.floor(px + RAD + 0.5), z0 = Math.floor(pz - RAD + 0.5), z1 = Math.floor(pz + RAD + 0.5);
  const yb = bob + BLOCK_Y - 0.5, yt = bob + RAFT_TOP;
  groundKind = null;
  if (py < yt && py + HEIGHT > yb)
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (cells.has(key(x, z))) { groundKind = "raft"; return yt; }
  for (const o of objs.values()) {
    if (o.type === "rudder") continue;
    const r = o.type === "sail" ? 0.22 : 0.38;
    const st = bob + RAFT_TOP + OBJ_TOP[o.type];
    if (Math.abs(px - o.x) < RAD + r && Math.abs(pz - o.z) < RAD + r && py < st && py + HEIGHT > bob + RAFT_TOP) { groundKind = "obj"; return st; }
  }
  // land (chapter 2): the sandbank and the island, in world coordinates
  if (G.ch2 && (G.ch2.bank || island)) {
    let best = null;
    for (const [a, b] of [[-RAD, -RAD], [RAD, -RAD], [-RAD, RAD], [RAD, RAD]]) {
      const w = toWorld(px + a, pz + b, _wv), lt = landTopW(w.x, w.z);
      if (lt !== null && py < lt && py + HEIGHT > lt - 3 && (best === null || lt > best)) best = lt;
    }
    if (best !== null) { groundKind = "land"; return best; }
  }
  return null;
}

// ---------- first-person hands and held items ----------
const view = new THREE.Group();
camera.add(view);
const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.42), mat("sleeve"));
arm.position.set(0.035, -0.07, 0.13); arm.rotation.x = 0.28;
const hand = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.105, 0.11), mat("skin"));
hand.position.set(0.035, -0.005, -0.1); hand.rotation.x = 0.28;
view.add(arm, hand);
const held = new THREE.Group(); held.position.set(0.03, 0.03, -0.13); view.add(held);
const tip = new THREE.Object3D(); view.add(tip);

const metalMat = mat("metal");
function hookShape(s) { // a J made of little cubes
  const g = new THREE.Group(), c = new THREE.BoxGeometry(s, s, s);
  for (const [x, y] of [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, -1], [1, -2], [2, -2], [3, -1], [3, 0], [2, 1]]) {
    const b = new THREE.Mesh(c, metalMat); b.position.set(x * s, y * s, 0); b.castShadow = true; g.add(b);
  }
  return g;
}
const ropeMat = mat("rope", { emissive: 0x3a2e18, emissiveIntensity: 0.6 });
const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.15, 0.024), ropeMat); handle.position.set(0, 0.05, 0);
const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), metalMat); wrap.position.set(0, 0.13, 0);
const heldHook = hookShape(0.015); heldHook.position.set(0, 0.14, 0); heldHook.rotation.set(0, 0.35, 0);
const coil = new THREE.Group(); coil.add(handle, wrap); coil.rotation.set(-0.25, 0, -0.15);

const barrelMats = [mat("barrel"), mat("barrel"), mat("barrelTop"), mat("barrelTop"), mat("barrel"), mat("barrel")];
const heldModels = {};
function heldModel(id) {
  if (heldModels[id]) return heldModels[id];
  let g;
  const sc = (o, s) => { o.scale.setScalar(s); return o; };
  switch (id) {
    case "spear": g = makeSpear(); g.position.set(0.02, 0.03, -0.12); g.rotation.set(0.22, -0.06, 0); g.scale.setScalar(0.5); break;
    case "knife": g = makeKnife(); g.position.set(0, 0.05, -0.04); g.rotation.set(0.35, 0, 0); break;
    case "plank": g = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), plankMat); g.position.set(0, 0.05, -0.04); g.rotation.set(0.2, 0.6, 0); break;
    case "campfire": g = sc(makeCampfire(), 0.16); g.position.set(0, 0.0, -0.05); break;
    case "catcher": g = sc(makeCatcher(), 0.13); g.position.set(0, 0.0, -0.05); break;
    case "chest": g = sc(makeChest(), 0.15); g.position.set(0, 0.01, -0.05); g.rotation.y = 0.5; break;
    case "fish": case "cooked": g = makeFish(id === "cooked", 0.55); g.position.set(0, 0.06, -0.06); g.rotation.set(0, 1.2, 0.3); break;
    case "cup": case "cupWater": g = sc(makeCup(id === "cupWater"), 0.55); g.position.set(0, 0.06, -0.04); break;
    case "bottle": g = sc(makeBottle(), 0.5); g.position.set(0, 0.07, -0.04); break;
    case "sail": g = sc(makeSail(), 0.07); g.position.set(0, -0.02, -0.06); break;
    case "rudder": g = sc(makeRudder(), 0.16); g.position.set(0, 0.0, -0.08); g.rotation.y = 0.6; break;
    case "nails": g = makeNails(); g.position.set(0, 0.07, -0.05); g.rotation.set(0.3, 0.4, 0); break;
    case "coconut": g = makeCoconut(); g.position.set(0, 0.07, -0.05); g.rotation.y = 0.4; break;
    default: g = new THREE.Group();
  }
  return (heldModels[id] = g);
}

// ---------- items, hotbar ----------
const HOTBAR = ["hook", "spear", "knife", "plank", "campfire", "catcher", "chest", "sail", "rudder", "nails", "fish", "cooked", "coconut", "cup", "cupWater", "bottle"];
const MATERIALS = ["leaf", "rope", "scrap", "cloth"];
const mats = () => (G.chapter === 2 ? MATERIALS : MATERIALS.slice(0, 3));
let sel = "hook";
const owned = () => HOTBAR.filter((k) => k === "hook" || inv[k] > 0);
const name = (k) => tr("it_" + (k === "hook" && G.flags.rod ? "rod" : k));

const rod = makeRod(); rod.rotation.x = 0.55; rod.position.set(0, 0.02, 0);
const rodTip = new THREE.Object3D(); rodTip.position.set(0, 0.02, -0.85); rod.add(rodTip);
function setHeld() {
  held.clear();
  if (sel === "hook") {
    held.add(coil);
    if (G.flags.rod) held.add(rod);
    if (hook.state === "held" || hook.state === "charging") coil.add(heldHook); else coil.remove(heldHook);
  } else if (inv[sel] > 0) held.add(heldModel(sel));
}
function ensureSel() { if (sel !== "hook" && !(inv[sel] > 0)) sel = "hook"; }

// ---------- hook + rope ----------
const hook = { state: "held", pos: new THREE.Vector3(), vel: new THREE.Vector3(), charge: 0, reeling: false, carry: [], biteT: Infinity, fish: false, nibble: 0, aimed: null };
const hookObj = hookShape(0.065); hookObj.visible = false; scene.add(hookObj);
const hookFish = makeFish(false, 1.1); hookFish.position.set(0.05, -0.35, 0); hookFish.rotation.z = -1.2; hookFish.visible = false; hookObj.add(hookFish);
const ROPE_N = 32;
const ropeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ropeMat, ROPE_N);
ropeMesh.visible = false; ropeMesh.frustumCulled = false; ropeMesh.castShadow = true; scene.add(ropeMesh);

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(0, 0, 1);
function updateRope(from, to, sag) {
  let prev = null;
  for (let i = 0; i <= ROPE_N; i++) {
    const k = i / ROPE_N;
    const p = new THREE.Vector3().lerpVectors(from, to, k);
    p.y -= Math.sin(k * Math.PI) * sag;
    if (k > 0.85 && hook.state !== "flying") p.y = Math.max(p.y, waveH(p.x, p.z, t) + 0.02);
    if (prev) {
      _v.subVectors(p, prev); const len = _v.length();
      _q.setFromUnitVectors(_u, _v.normalize());
      _w.addVectors(p, prev).multiplyScalar(0.5);
      const th = 0.008 + 0.026 * Math.min(1, _w.distanceTo(from) / 2.5);
      _m.compose(_w, _q, _s.set(th, th, len + 0.01));
      ropeMesh.setMatrixAt(i - 1, _m);
    }
    prev = p;
  }
  ropeMesh.instanceMatrix.needsUpdate = true;
}

// ---------- particles (splashes, wood chips) ----------
const PARTS = [];
const partGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })); m.visible = false; scene.add(m); PARTS.push({ m, v: new THREE.Vector3(), life: 0 }); }
function burst(x, y, z, color, n = 10, sp = 2.5, size = 1) {
  for (let i = 0; i < n; i++) {
    const p = PARTS.find((q) => q.life <= 0); if (!p) return;
    p.life = 0.6 + Math.random() * 0.5; p.m.visible = true; p.m.position.set(x, y, z); p.m.material.color.set(color);
    p.m.scale.setScalar(size * (0.6 + Math.random() * 0.8));
    p.v.set((Math.random() - 0.5) * sp, 1.5 + Math.random() * sp, (Math.random() - 0.5) * sp);
  }
}
function updateParts(dt) {
  for (const p of PARTS) {
    if (p.life <= 0) continue;
    p.life -= dt; p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt);
    p.m.material.opacity = Math.min(1, p.life * 2);
    if (p.life <= 0) p.m.visible = false;
  }
}
const splashAt = (x, z, n = 10, sp = 2) => burst(x, waveH(x, z, t) + 0.05, z, 0xeaf7ff, n, sp);

// ---------- debris ----------
const debris = [];
const CURRENT = new THREE.Vector3(0.75, 0, 0.12);
let spawnT = 0;
const DEB = {
  plank: { geo: new THREE.BoxGeometry(1.0, 0.12, 0.36), mat: plankMat, sink: 0 },
  leaf: { geo: new THREE.PlaneGeometry(1.1, 1.1), mat: mat("frond", { transparent: false, alphaTest: 0.5, side: THREE.DoubleSide }), sink: -0.03 },
  scrap: { make: makeScrap, sink: 0.0 },
  barrel: { geo: new THREE.BoxGeometry(0.62, 0.8, 0.62), mat: barrelMats, sink: 0.12 },
  crate: { geo: new THREE.BoxGeometry(0.66, 0.66, 0.66), mat: mat("crate"), sink: 0.18 },
  lost: { make: makeLostBarrel, sink: 0.1 },
  sail: { make: makeSailCrate, sink: 0.25 },
  wreck: { make: makeWreckCrate, sink: 0.22 },
  obj: { make: (e) => makeObjMesh(e.objType), sink: 0.15 },
};
function makeObjMesh(type) { const m = type === "campfire" ? makeCampfire() : type === "catcher" ? makeCatcher() : makeChest(); if (type === "campfire") { m.userData.flames.forEach((f) => { f.m.visible = false; }); m.userData.glow.visible = false; m.userData.embers.forEach((e) => { e.visible = false; }); } return m; }
function makeLostBarrel() { // your own barrel: a little red flag so you know it is yours
  const g = new THREE.Group();
  const b = new THREE.Mesh(DEB.barrel.geo, barrelMats); b.castShadow = true; g.add(b);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.04), mat("stick")); pole.position.set(0, 0.8, 0); g.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.34), new THREE.MeshLambertMaterial({ color: 0xe8484f, emissive: 0x501010 })); flag.position.set(0, 1.12, 0.17); g.add(flag);
  return g;
}
function makeSailCrate() { // the end-of-chapter crate: big, with rolled-up sail cloth on top
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), mat("crate")); c.castShadow = true; g.add(c);
  const roll = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.32, 0.32), mat("cloth")); roll.position.set(0, 0.6, 0); g.add(roll);
  for (const x of [-0.35, 0.35]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.36), mat("rope")); r.position.set(x, 0.6, 0); g.add(r); }
  return g;
}
const hullGeos = {};
function spawnDebris(type, x, z, extra = {}) {
  const it = DEB[type];
  const m = it.make ? it.make(extra) : new THREE.Mesh(it.geo, it.mat);
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  if (type === "leaf") m.rotation.x = -Math.PI / 2;
  const hk = type === "obj" ? "obj_" + extra.objType : type;
  if (!hullGeos[hk] && type !== "leaf") {
    if (it.geo) hullGeos[hk] = it.geo;
    else { const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); hullGeos[hk] = new THREE.BoxGeometry(s.x, s.y, s.z); }
  }
  const d = { type, mesh: m, x, z, spin: (Math.random() - 0.5) * 0.4, yaw: Math.random() * 6, caught: false, sink: it.sink, off: new THREE.Vector3(), ...extra };
  scene.add(m); debris.push(d);
  return d;
}
const TYPES = ["plank", "plank", "plank", "plank", "leaf", "leaf", "leaf", "scrap", "scrap", "barrel"];
function barrelLoot() {
  const pool = [{ plank: 2 }, { scrap: 2 }, { rope: 1 }, { leaf: 2 }, { fish: 1 }, { bottle: 1 }, { plank: 1, scrap: 1 }, { bottle: 1 }];
  const out = {};
  for (let i = 0; i < 2; i++) for (const [k, n] of Object.entries(pool[Math.floor(Math.random() * pool.length)])) out[k] = (out[k] || 0) + n;
  return out;
}
function removeDebris(d) { scene.remove(d.mesh); const i = debris.indexOf(d); if (i >= 0) debris.splice(i, 1); }

// the plane's tail section floats nearby at the start and slowly sinks
const tail = makeTail(); scene.add(tail);
const tailState = { x: 10, z: -15, age: 0 };

// ---------- fish swimming around the raft ----------
const rippleMat = new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
const fishes = [];
for (let i = 0; i < 4; i++) {
  const mesh = makeFish(false, 1.5); scene.add(mesh);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 4).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), rippleMat.clone()); scene.add(ripple);
  fishes.push({ mesh, ripple, a: (i / 4) * Math.PI * 2 + Math.random(), r: 1.6 + Math.random() * 2.6, w: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.3), jumpT: 3 + Math.random() * 8, jump: 0, away: 0, x: 0, z: 0, y: 0 });
}
function updateFish(dt) {
  for (const f of fishes) {
    if (f.away > 0) { f.away -= dt; f.mesh.visible = f.ripple.visible = false; continue; }
    f.mesh.visible = true; f.ripple.visible = false;
    const R = raftCenter.half + f.r;
    f.a += (f.w * dt * 1.6) / R;
    f.x = raftCenter.x + Math.cos(f.a) * R; f.z = raftCenter.z + Math.sin(f.a) * R;
    const w = waveH(f.x, f.z, t);
    f.jumpT -= dt;
    if (f.jumpT <= 0 && f.jump <= 0) { f.jump = 1; splashAt(f.x, f.z, 5, 1.2); }
    let y = w - 0.07, pitch = 0;
    if (f.jump > 0) {
      const k = 1 - f.jump; f.jump -= dt / 0.9;
      y += Math.sin(k * Math.PI) * 0.9; pitch = (0.5 - k) * 1.6;
      if (f.jump <= 0) { f.jumpT = 6 + Math.random() * 9; splashAt(f.x, f.z, 6, 1.4); }
    }
    f.y = y;
    f.mesh.position.set(f.x, y, f.z);
    f.mesh.rotation.set(0, -f.a - Math.PI / 2 + (f.w > 0 ? 0 : Math.PI), pitch, "YZX");
    f.mesh.userData.tail.rotation.y = Math.sin(t * 9 + f.a * 5) * 0.5;
    f.ripple.position.set(f.x, w + 0.03, f.z);
    const rk = (t * 0.6 + f.a) % 1; f.ripple.scale.setScalar(0.7 + rk * 0.9); f.ripple.material.opacity = 0.35 * (1 - rk);
  }
}

// ---------- the shark ----------
const shark = new Shark(scene);
function pickBlock(from) {
  let best = null, bestD = Infinity;
  for (const m of cells.values()) {
    const [x, z] = m.userData.cell;
    if ((x === 0 && z === 0) || objs.has(key(x, z))) continue; // the first plank and blocks under objects are safe
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (cells.has(key(x + nx, z + nz))) continue;
      const d = Math.hypot(x + nx * 1.75 - from.x, z + nz * 1.75 - from.z);
      if (d < bestD) { bestD = d; best = { x, z, nx, nz }; }
    }
  }
  return best;
}
const sharkCtx = {
  t: 0, center: raftCenter, radius: 1, swimmer: null, pickBlock,
  blockAt: (x, z) => cells.has(key(x, z)),
  onApproach: () => {
    sfx.sharkPulse(3); toast(tr("sharkComing"), 2.2);
    if (!G.flags.firstApproach) { G.flags.firstApproach = true; say("diary", "dSharkBite"); }
  },
  onChomp: (c, n) => {
    const m = cells.get(key(c.x, c.z)); if (!m) return;
    m.userData.shake = 1; crackBlock(m, n); sfx.chomp(); if (n >= 2) sfx.crack();
    const wp = raft.localToWorld(new THREE.Vector3(c.x + c.nx * 0.5, RAFT_TOP, c.z + c.nz * 0.5));
    burst(wp.x, wp.y, wp.z, 0xcf9b5c, 8, 2.2);
    splashAt(c.x + c.nx * 1.2, c.z + c.nz * 1.2, 8, 2.5);
    const d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z);
    shakeK = Math.max(shakeK, d < 3 ? 0.5 : 0.25);
    if (n === 1) toast(tr("sharkBiting"), 2);
  },
  onBreak: (c) => {
    removeBlock(c.x, c.z); sfx.crack(); sfx.splash(1.3);
    burst(c.x, bob + RAFT_TOP, c.z, 0xb9834a, 16, 3.5, 1.4);
    spawnDebris("plank", c.x + c.nx * 1.4, c.z + c.nz * 1.4);
    toast(tr("blockLost"), 2.4); G.count.lostBlocks = (G.count.lostBlocks || 0) + 1;
  },
  onLunge: () => { sfx.chomp(); },
  onBitePlayer: () => {
    // Jarne: swimming should not be instantly deadly. The first bite is a warning: half damage and a clear message.
    const first = !G.flags.swimBit;
    damage(first ? 15 : 30); splashAt(P.pos.x, P.pos.z, 14, 3);
    if (first) { G.flags.swimBit = true; toast(tr("sharkSwimWarn"), 3.6); hurtK = 1.4; }
  },
};

// ---------- chapter 2: the world around the raft ----------
// Fr is the raft's pose in the world. World-fixed meshes (island, sandbank, door, wing pieces) live in worldRoot,
// which carries the inverse of that pose; the water shader and waveH get it through setFrame.
const worldRoot = new THREE.Group(); scene.add(worldRoot);
let Fr = { x: 0, z: 0, h: 0 };
function applyFrame() {
  setFrame(Fr.x, Fr.z, Fr.h);
  worldRoot.rotation.y = -Fr.h;
  worldRoot.position.set(-(frame.c * Fr.x - frame.s * Fr.z), 0, -(frame.s * Fr.x + frame.c * Fr.z));
  ocean.material.uniforms.uFrame.value.set(Fr.x, Fr.z, frame.c, frame.s);
}
const _wv = {}, _lv = {}, _il = {};
const isleLocal = (wx, wz, o = {}) => { const dx = wx - ISLE_W.x, dz = wz - ISLE_W.z, c = Math.cos(ISLE_YAW), s = Math.sin(ISLE_YAW); o.x = c * dx - s * dz; o.z = s * dx + c * dz; return o; };
const CAMP_L = { x: -4, z: 9 }; // the camp on the map: on the beach that faces you (island-local)
const islandDist = () => Math.hypot(ISLE_W.x - Fr.x, ISLE_W.z - Fr.z);
const progress = () => (G.ch2 ? Math.max(0, Math.min(1, 1 - (islandDist() - 30) / (TRIP0 - 30))) : 0);

let island = null;
// a column of smoke from the survivors' camp fire: the first thing you see of the island, from far away
const smoke = new THREE.Group();
const smokeMat = new THREE.MeshBasicMaterial({ color: 0xe6eaee, transparent: true, depthWrite: false, fog: false });
for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), smokeMat.clone()); m.userData.k = i / 26; m.userData.r = Math.random() * 6; smoke.add(m); }
smoke.visible = false; worldRoot.add(smoke);
function updateSmoke(dt) {
  if (!island) { smoke.visible = false; return; }
  smoke.visible = true;
  const c = Math.cos(ISLE_YAW), s = Math.sin(ISLE_YAW);
  smoke.position.set(ISLE_W.x + c * CAMP_L.x + s * CAMP_L.z, 0.5, ISLE_W.z - s * CAMP_L.x + c * CAMP_L.z);
  const d = islandDist(), haze = THREE.MathUtils.smoothstep(d, 300, 1500);
  const wx = -Math.sin(G.ch2.wind.yaw), wz = -Math.cos(G.ch2.wind.yaw), lightK = Math.max(0.35, Math.min(1, look.light / 2.2 + 0.25));
  for (const m of smoke.children) {
    const u = m.userData; u.k = (u.k + dt * 0.018) % 1;
    const k = u.k, sz = 1.4 + k * 7;
    m.position.set(wx * k * k * 30 + Math.sin(u.r + k * 5) * 1.5, k * 75, wz * k * k * 30 + Math.cos(u.r + k * 4) * 1.5);
    m.scale.setScalar(sz); m.rotation.y = u.r + k;
    m.material.color.setRGB(0.9 * lightK, 0.92 * lightK, 0.94 * lightK).lerp(look.horizon, haze * 0.8);
    m.material.opacity = 0.5 * (1 - k) * Math.min(1, k * 10) * (1 - haze * 0.75) * (1 - stormK * 0.7);
  }
}
function ensureIsland() {
  if (!island) {
    island = makeIsland();
    island.position.set(ISLE_W.x, 0, ISLE_W.z); island.rotation.y = ISLE_YAW;
    for (const m of island.children) { m.material.fog = false; m.material.emissive = new THREE.Color(0); m.material.needsUpdate = true; m.castShadow = false; m.receiveShadow = true; }
    worldRoot.add(island);
  }
  island.visible = true;
  const u = ocean.material.uniforms;
  u.uIsleC.value.set(ISLE_W.x, ISLE_W.z); u.uIsleRot.value.set(Math.cos(ISLE_YAW), Math.sin(ISLE_YAW));
}
// The island has its own distance haze: hidden far away, a pale silhouette that sharpens as you come closer.
function updateIslandHaze() {
  if (!island) return;
  // hidden by distance, and by fog (a storm or the night hides it sooner)
  const f = THREE.MathUtils.smoothstep(islandDist() - 30, 150, Math.max(380, Math.min(1060, look.fogFar * 2.1)));
  island.visible = f < 0.995;
  for (const m of island.children) { m.material.color.setScalar(1 - f); m.material.emissive.copy(look.horizon).multiplyScalar(f * 0.97); }
}
// ground height of land (sandbank, island) at a world spot, or null for water
function landTopW(wx, wz) {
  const c2 = G.ch2;
  if (!c2) return null;
  if (c2.bank) { const tp = sandbankTop(wx - c2.bank.x, wz - c2.bank.z, BANK_R[0], BANK_R[1]); if (tp !== null) return tp; }
  if (island) { const il = isleLocal(wx, wz, _il); if (islandLandAt(il.x, il.z)) return Math.max(0.15, groundTop(il.x, il.z)); }
  return null;
}
function landKindW(wx, wz) {
  const c2 = G.ch2;
  if (c2?.bank && sandbankTop(wx - c2.bank.x, wz - c2.bank.z, BANK_R[0], BANK_R[1]) !== null) return "bank";
  if (island) { const il = isleLocal(wx, wz, _il); if (islandLandAt(il.x, il.z)) return "island"; }
  return null;
}
// a spot ahead on the way: half along your heading, half toward the island, `side` metres to one side
function aheadW(dist, side) {
  const fx = -Math.sin(Fr.h), fz = -Math.cos(Fr.h), ix = ISLE_W.x - Fr.x, iz = ISLE_W.z - Fr.z, il = Math.hypot(ix, iz) || 1;
  let dx = fx * 0.5 + (ix / il) * 0.5, dz = fz * 0.5 + (iz / il) * 0.5;
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  return { x: Fr.x + dx * dist - dz * side, z: Fr.z + dz * dist + dx * side };
}

// ---- points of interest ----
let bankMesh = null, doorMesh = null;
const wingMeshes = [];
function showBank() {
  const b = G.ch2.bank;
  if (bankMesh) worldRoot.remove(bankMesh);
  bankMesh = makeSandbank(BANK_R[0], BANK_R[1]);
  bankMesh.position.set(b.x, 0, b.z); worldRoot.add(bankMesh);
  bankMesh.userData.coconuts.forEach((c, i) => { c.visible = !!b.coco[i]; c.userData.idx = i; });
  ocean.material.uniforms.uBank.value.set(b.x, b.z, BANK_R[0] + 0.6, BANK_R[1] + 0.6);
}
function showDoor() {
  if (doorMesh) worldRoot.remove(doorMesh);
  doorMesh = makeDoor(); worldRoot.add(doorMesh);
  const pet = G.ch2.pet;
  if (pet.kind && pet.state === "door") { buildPet(pet.kind); PET.mesh.position.set(0, 0.06, 0.25); PET.mesh.rotation.y = 0; doorMesh.add(PET.mesh); }
}
function showWing(w) { const m = makeWing(); m.position.set(w.x + 2, -0.05, w.z - 1.5); m.rotation.y = w.x * 0.37; m.userData.w = w; worldRoot.add(m); wingMeshes.push(m); }
function spawnWreckLoot(w) {
  const l = toLocal(w.x, w.z, _lv);
  spawnDebris("wreck", l.x, l.z, { special: true, slow: true, loot: w.kind });
}
function bobWorld(m, wx, wz, k = 1, sink = 0) {
  const l = toLocal(wx, wz, _lv);
  const h = waveH(l.x, l.z, t);
  m.position.y = h - sink;
  m.rotation.x = (waveH(l.x, l.z + 0.6, t) - waveH(l.x, l.z - 0.6, t)) * 0.6 * k;
  m.rotation.z = -(waveH(l.x + 0.6, l.z, t) - waveH(l.x - 0.6, l.z, t)) * 0.6 * k;
}
function updatePOIs(dt) {
  const c2 = G.ch2;
  if (!c2) return;
  const p = progress(), st = c2.sailT, sailing = !!G.flags.setSail;
  // wreck sites, the door with the pet and the sandbank appear ahead so nobody sails past them
  if (sailing && !c2.wrecks.some((w) => w.kind === "A") && (p > 0.16 || st > 70)) { const w = { kind: "A", ...aheadW(70, 9), looted: false }; c2.wrecks.push(w); showWing(w); spawnWreckLoot(w); say("diary", "dWreck"); }
  if (sailing && !c2.door && (p > 0.3 || st > 125)) { c2.door = aheadW(85, -11); showDoor(); }
  if (sailing && !c2.bank && (p > 0.43 || st > 190)) { c2.bank = { ...aheadW(95, 16), coco: [1, 1, 1, 1] }; c2.bank.x = Math.round(c2.bank.x); c2.bank.z = Math.round(c2.bank.z); showBank(); }
  if (sailing && !c2.wrecks.some((w) => w.kind === "B") && (p > 0.72 || st > 360)) { const w = { kind: "B", ...aheadW(70, -8), looted: false }; c2.wrecks.push(w); showWing(w); spawnWreckLoot(w); }
  // the door: if it falls far behind before the rescue, it drifts back onto your way
  if (c2.door && doorMesh) {
    const l = toLocal(c2.door.x, c2.door.z, _lv), d = Math.hypot(l.x, l.z);
    if (c2.pet.state !== "raft" && d > 170 && l.z > 0) { Object.assign(c2.door, aheadW(90, -10)); }
    doorMesh.position.x = c2.door.x; doorMesh.position.z = c2.door.z; doorMesh.rotation.y = 0.4;
    bobWorld(doorMesh, c2.door.x, c2.door.z, 1, 0.02);
    if (!c2.pet.kind && d < 60 && !card.open) openChoice();
    if (!c2.seen.door && d < 200) c2.seen.door = true;
  }
  for (const m of wingMeshes) { const w = m.userData.w; bobWorld(m, w.x + 2, w.z - 1.5, 0.5, 0.06); if (!c2.seen["w" + w.kind] && Math.hypot(w.x - Fr.x, w.z - Fr.z) < 160) c2.seen["w" + w.kind] = true; }
  if (c2.bank) {
    const d = Math.hypot(c2.bank.x - Fr.x, c2.bank.z - Fr.z);
    if (!c2.seen.bank && d < 120) { c2.seen.bank = true; say("diary", "dBank"); }
  }
  if (!c2.seen.island && islandDist() < 760) { c2.seen.island = true; say("diary", "dIslandSeen"); say("radio", "rIsland"); sfx.goal(); }
}

// ---- wind and sailing ----
let P_steer = null; // the rudder object you hold, or null
const steerIn = { turn: 0, tiller: 0 };
function windNow() { // world yaw the wind blows toward, and its strength
  const c2 = G.ch2, w = c2.wind, T = G.time;
  let yaw = WIND_BASE + 0.45 * Math.sin(T / 95) + 0.2 * Math.sin(T / 33 + 1);
  let s = 0.9 + 0.12 * Math.sin(T / 51);
  const k = stormK;
  if (k > 0) { yaw += k * (1.1 * Math.sin(T / 6.5) + 0.5 * Math.sin(T * 0.9)); s += k * (0.8 + 0.35 * Math.sin(T * 1.7)); }
  w.yaw = yaw; w.s = s;
  return w;
}
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const objOf = (type) => [...objs.values()].find((o) => o.type === type);
let creakT = 0, wakeT = 0;
const _fo = { x: 0, z: 0, c: 1, s: 0 }, _fn = { x: 0, z: 0, c: 1, s: 0 };
function updateSail(dt) {
  const c2 = G.ch2;
  if (!c2) return;
  const w = windNow();
  const sail = objOf("sail"), rudder = objOf("rudder");
  // controls at the tiller
  let turn = 0;
  if (P_steer && !ui.panel && !dead) {
    turn = (down("KeyA", "ArrowLeft") ? 1 : 0) - (down("KeyD", "ArrowRight") ? 1 : 0);
    if (down("KeyW", "ArrowUp") && sail) { if (c2.levelT !== 1) { c2.levelT = 1; sfx.flap(); toast(tr("sailUp"), 1.2); } }
    if (down("KeyS", "ArrowDown") && sail) { if (c2.levelT !== 0) { c2.levelT = 0; sfx.flap(); toast(tr("sailDown"), 1.2); } }
    if (down("KeyW", "ArrowUp") && !sail && !c2.noSailToast) { c2.noSailToast = true; toast(tr("noSailYet"), 2); }
  }
  if (!sail) c2.levelT = 0;
  c2.level += Math.sign((c2.levelT || 0) - c2.level) * Math.min(Math.abs((c2.levelT || 0) - c2.level), dt * 0.6);
  steerIn.turn += (turn - steerIn.turn) * Math.min(1, dt * 4);
  // speed: sail level x how well the wind fills it x wind strength; slow to build and slow to fade (momentum)
  const rel = angDiff(Fr.h, w.yaw);
  const fill = Math.max(0.14, 0.5 + 0.5 * Math.cos(rel));
  const aboard = !(P.inWater || P.onLand);
  let vt = c2.level * fill * w.s * VMAX;
  if (!aboard) vt = 0; // nobody aboard: the raft turns into the wind and stops
  c2.v += (vt - c2.v) * Math.min(1, dt * (vt < c2.v && !aboard ? 0.6 : 0.3));
  if (c2.v < 0.01 && vt === 0) c2.v = 0;
  // turning: needs the rudder; faster when moving; angular momentum
  const wantW = rudder ? steerIn.turn * 0.2 * (0.5 + 0.5 * Math.min(1, Math.abs(c2.v) / 2.5)) : 0;
  c2.omega += (wantW - c2.omega) * Math.min(1, dt * 1.4);
  if (Math.abs(turn) > 0 && Math.abs(c2.omega) > 0.05) { creakT -= dt; if (creakT <= 0) { sfx.creak(); creakT = 1.4 + Math.random(); } }
  // move the raft in the world: its centre goes forward, the whole raft turns about the centre
  const C = raftCenter;
  Object.assign(_fo, { x: Fr.x, z: Fr.z, c: Math.cos(Fr.h), s: Math.sin(Fr.h) });
  const cwx = Fr.x + _fo.c * C.x + _fo.s * C.z, cwz = Fr.z - _fo.s * C.x + _fo.c * C.z;
  const step = c2.v * dt, nh = Fr.h + c2.omega * dt;
  const ncx = cwx - Math.sin(Fr.h) * step, ncz = cwz - Math.cos(Fr.h) * step;
  const nc = Math.cos(nh), ns = Math.sin(nh);
  const nx = ncx - (nc * C.x + ns * C.z), nz = ncz - (-ns * C.x + nc * C.z);
  // running aground: any raft block over land stops the raft (the island ends the chapter)
  let hit = null;
  if (step > 0 || c2.omega !== 0) for (const m of cells.values()) {
    const [x, z] = m.userData.cell;
    for (const [ox, oz] of [[0, 0], [0, -0.5], [0.45, 0], [-0.45, 0], [0, 0.5]]) {
      const lx = x + ox, lz = z + oz;
      const k = landKindW(nx + nc * lx + ns * lz, nz - ns * lx + nc * lz);
      if (k) { hit = k; break; }
    }
    if (hit) break;
  }
  if (hit) {
    if (hit === "island") { if (c2.v > 0.4 && !G.flags.chapter2Done) { sfx.bump(); shakeK = Math.max(shakeK, 0.45); } c2.v = 0; c2.omega = 0; reachIsland(); return; }
    // the sandbank: the raft bumps and backs off a little, so you can always turn and sail on
    if (c2.v > 0.4) { sfx.bump(); shakeK = Math.max(shakeK, 0.45); toast(tr("bumpSand"), 2); }
    c2.v = step > 0 ? -0.7 : 0.7;
    // turning alone may still be possible: try it without moving
    const hc = Math.cos(nh), hs = Math.sin(nh), px0 = cwx - (hc * C.x + hs * C.z), pz0 = cwz - (-hs * C.x + hc * C.z);
    let ok = true;
    for (const m of cells.values()) { const [x, z] = m.userData.cell; if (landKindW(px0 + hc * x + hs * z, pz0 - hs * x + hc * z)) { ok = false; break; } }
    if (ok) { Fr.x = px0; Fr.z = pz0; Fr.h = nh; applyFrame(); } else c2.omega = 0;
    return;
  }
  Fr.x = nx; Fr.z = nz; Fr.h = nh;
  Object.assign(_fn, { x: Fr.x, z: Fr.z, c: nc, s: ns });
  applyFrame();
  c2.dist += Math.abs(step);
  if (c2.v > 0.6) c2.sailT += dt;
  if (c2.level > 0.5 && c2.v > 0.8 && !G.flags.setSail) { G.flags.setSail = true; say("diary", "dSetSail"); }
  // world things in raft coordinates fall behind: debris, a hook in the water, a swimmer, someone on the sandbank
  const carry = (o, yawToo) => {
    const wx = _fo.x + _fo.c * o.x + _fo.s * o.z, wz = _fo.z - _fo.s * o.x + _fo.c * o.z;
    const dx = wx - _fn.x, dz = wz - _fn.z;
    o.x = _fn.c * dx - _fn.s * dz; o.z = _fn.s * dx + _fn.c * dz;
  };
  for (const d of debris) if (!d.caught) carry(d);
  if (hook.state === "water") carry(hook.pos);
  if (P.inWater || P.onLand) { carry(P.pos); P.yaw -= c2.omega * dt; lookTarget.yaw -= c2.omega * dt; }
  // track for the map
  if (!c2.trailT || G.time - c2.trailT > 6) { c2.trailT = G.time; c2.trail.push([Math.round(Fr.x), Math.round(Fr.z)]); if (c2.trail.length > 500) c2.trail.splice(0, 1); }
  // wake behind the raft and spray at the bow
  wakeT -= dt * c2.v;
  if (wakeT <= 0 && c2.v > 0.4) { wakeT = 0.35; for (let i = 0; i < 2; i++) wakeAt(raftRect.minX + Math.random() * (raftRect.maxX - raftRect.minX), raftRect.maxZ + 0.3); }
  if (c2.v > 2.2 && Math.random() < dt * c2.v * 0.5) splashAt(raftRect.minX + Math.random() * (raftRect.maxX - raftRect.minX), raftRect.minZ - 0.3, 4, 1.4);
}
// foam left behind on the water (stored in world coordinates, so it stays where the raft was)
const WAKE = [];
const wakeMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, depthWrite: false });
for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.22), wakeMat.clone()); m.visible = false; scene.add(m); WAKE.push({ m, wx: 0, wz: 0, age: 9 }); }
function wakeAt(lx, lz) {
  const w = WAKE.find((q) => q.age > 2.6); if (!w) return;
  const p = toWorld(lx, lz, _wv); w.wx = p.x; w.wz = p.z; w.age = 0; w.m.visible = true; w.m.rotation.y = Math.random();
}
function updateWake(dt) {
  for (const w of WAKE) {
    if (w.age > 2.6) { w.m.visible = false; continue; }
    w.age += dt;
    const l = toLocal(w.wx, w.wz, _lv);
    w.m.position.set(l.x, waveH(l.x, l.z, t) + 0.03, l.z);
    w.m.scale.setScalar(1 + w.age * 0.7);
    w.m.material.opacity = 0.55 * (1 - w.age / 2.6);
  }
}
function startSteer(o) {
  P_steer = o; G.flags.steered = true;
  keys.clear();
  lookTarget.yaw = Math.round(lookTarget.yaw / (Math.PI * 2)) * Math.PI * 2; lookTarget.pitch = -0.12;
  toast(tr("steerOn"), 1.4); sfx.creak();
}
function stopSteer(quiet) { if (!P_steer) return; P_steer = null; keys.clear(); if (!quiet) toast(tr("steerOff"), 1.2); }

// ---- the storm ----
const bolt = new THREE.Group();
{
  const bm = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, fog: false }), gm = new THREE.MeshBasicMaterial({ color: 0xb8ccff, fog: false, transparent: true, opacity: 0.35, depthWrite: false });
  const seg = (x, y, nx, ny, w) => { const len = Math.hypot(nx - x, ny - y), r = Math.atan2(-(nx - x), ny - y);
    for (const [m, k] of [[bm, 1], [gm, 3.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w * k, len, w * k), m); b.position.set((x + nx) / 2, (y + ny) / 2, 0); b.rotation.z = r; bolt.add(b); } };
  let x = 0, y = 75;
  while (y > 0) { const ny = Math.max(0, y - 6 - Math.random() * 6), nx = x + (Math.random() - 0.5) * 10; seg(x, y, nx, ny, 1.1); if (y < 55 && y > 30 && Math.random() < 0.4) seg(x, y, x + (Math.random() < 0.5 ? -1 : 1) * 12, y - 14, 0.6); x = nx; y = ny; }
  bolt.visible = false; scene.add(bolt);
}
let boltT = 0, slideT = 0;
const slides = [];
function updateStorm(dt) {
  const c2 = G.ch2;
  if (!c2) { stormK = 0; return; }
  const S = c2.storm;
  if (S.phase === "none" && G.flags.setSail && (progress() > 0.52 || c2.sailT > 245)) {
    S.phase = "warn"; S.t = 0; sfx.thunder(1); say("diary", "dStormWarn"); say("radio", "rStorm"); toast(tr("stormWarn"), 3);
  }
  if (S.phase !== "none" && S.phase !== "done") S.t += dt;
  if (S.phase === "warn" && S.t > STORM_WARN) { S.phase = "on"; S.t = 0; }
  if (S.phase === "on" && S.t > STORM_ON) { S.phase = "after"; S.t = 0; goalDone("storm"); say("diary", "dStormOver"); toast(tr("stormOver"), 2.4); }
  if (S.phase === "after" && S.t > 18) S.phase = "done";
  const want = S.phase === "warn" ? 0.35 + 0.15 * Math.min(1, S.t / STORM_WARN) : S.phase === "on" ? 1 : 0;
  S.k += (want - S.k) * Math.min(1, dt / 5);
  stormK = S.k;
  frame.amp = 1 + 1.7 * stormK;
  ocean.material.uniforms.uAmp.value = frame.amp;
  // lightning: a bright flash, a jagged bolt far away, thunder a moment later
  flash = Math.max(0, flash - dt * 4);
  bolt.visible = flash > 0.2;
  if (S.phase === "on" || (S.phase === "warn" && S.t > STORM_WARN * 0.6)) {
    boltT -= dt;
    if (boltT <= 0) {
      boltT = S.phase === "on" ? 3 + Math.random() * 5 : 9;
      flash = 1;
      const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 90;
      bolt.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); bolt.rotation.y = -a + Math.PI / 2; bolt.scale.setScalar(0.8 + Math.random() * 0.5);
      sfx.thunder(d / 160);
      c2.storm.bolts = (c2.storm.bolts || 0) + 1;
    }
  }
  // the raft tips: loose things (not nailed down) slide toward the low side and can go over the edge
  if (S.phase === "on") {
    slideT -= dt;
    if (slideT <= 0) { slideT = 7 + Math.random() * 5; slideSomething(); }
  }
  for (let i = slides.length - 1; i >= 0; i--) {
    const sl = slides[i]; sl.t += dt / 0.6;
    const k = Math.min(1, sl.t);
    sl.mesh.position.x = sl.fx + (sl.tx - sl.fx) * k; sl.mesh.position.z = sl.fz + (sl.tz - sl.fz) * k;
    if (sl.off) { sl.mesh.position.y = RAFT_TOP - k * k * 1.2; sl.mesh.rotation.z = k * 0.9; }
    if (k >= 1) { if (sl.off) raft.remove(sl.mesh); slides.splice(i, 1); }
  }
}
function slideSomething(force) {
  const loose = [...objs.values()].filter((o) => (o.type === "campfire" || o.type === "catcher" || o.type === "chest") && !o.data.nailed);
  if (!loose.length) return null;
  const o = loose[Math.floor(Math.random() * loose.length)];
  // the low side of the raft right now
  const tz = raft.rotation.z, tx = raft.rotation.x;
  const dirs = [[1, 0, -tz], [-1, 0, tz], [0, 1, tx], [0, -1, -tx]].sort((a, b) => a[2] - b[2]);
  const [dx, dz] = force ? [force[0], force[1]] : dirs[0].slice(0, 2);
  const nx = o.x + dx, nz = o.z + dz, k2 = key(nx, nz);
  sfx.scrape(); shakeK = Math.max(shakeK, 0.25);
  if (cells.has(k2) && !objs.has(k2)) {
    objs.delete(key(o.x, o.z)); o.x = nx; o.z = nz; objs.set(k2, o);
    slides.push({ mesh: o.mesh, fx: o.mesh.position.x, fz: o.mesh.position.z, tx: nx, tz: nz, t: 0 });
    o.hit.position.set(nx, RAFT_TOP + 0.5, nz);
    toast(tr("slid", { x: tr("the_obj_" + o.type) }), 2);
    return "slid";
  }
  if (!cells.has(k2)) { // over the edge: it splashes in and floats as a crate you can hook back
    objs.delete(key(o.x, o.z)); raft.remove(o.hit);
    slides.push({ mesh: o.mesh, fx: o.mesh.position.x, fz: o.mesh.position.z, tx: nx, tz: nz, t: 0, off: true });
    setTimeout(() => splashAt(nx, nz, 12, 2.5), 400);
    spawnDebris("obj", nx + dx * 1.2, nz + dz * 1.2, { objType: o.type, objData: o.data, slow: true, special: true });
    toast(tr("slidOff", { x: tr("the_obj_" + o.type) }), 3);
    G.count.slidOff = (G.count.slidOff || 0) + 1;
    return "off";
  }
  return null;
}

// ---- the pet ----
const PET = { mesh: null, hit: null, speed: 0, still: 0, happyT: 0, barkT: 0, warnT: 0, warned: false, whineT: 20, callT: 0, jump: null, eatT: 0, yaw: 0, huntT: 0 };
const petName = () => tr("pet_" + (G.ch2?.pet.kind || "animal"));
function buildPet(kind) {
  if (PET.mesh && PET.mesh.parent) PET.mesh.parent.remove(PET.mesh);
  PET.mesh = makePet(kind);
  PET.hit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.75, 0.9)); PET.hit.visible = false; PET.hit.position.set(0, 0.38, 0.05); PET.mesh.add(PET.hit);
  PET.mesh.traverse((o) => { o.castShadow = true; });
}
const heartTex = new THREE.CanvasTexture(ICONS.heart); heartTex.magFilter = THREE.NearestFilter; heartTex.colorSpace = THREE.SRGBColorSpace;
const HEARTS = [];
for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false })); s.scale.setScalar(0.22); s.visible = false; raft.add(s); HEARTS.push({ s, age: 9 }); }
function hearts(n = 3) {
  if (!PET.mesh) return;
  for (let i = 0; i < n; i++) { const h = HEARTS.find((q) => q.age > 1.4); if (!h) return; h.age = -i * 0.18; h.s.position.set(PET.mesh.position.x + (Math.random() - 0.5) * 0.3, RAFT_TOP + 0.7, PET.mesh.position.z + (Math.random() - 0.5) * 0.3); }
}
function chooseChoice(kind) {
  const pet = G.ch2.pet;
  pet.kind = kind; pet.state = "door";
  closeCard();
  showDoor();
  say("diary", kind === "dog" ? "dDoorDog" : "dDoorCat");
  kind === "dog" ? sfx.bark(3) : sfx.meow();
  renderGoals(); saveSoon();
}
function rescuePet() {
  const c2 = G.ch2, pet = c2.pet;
  if (pet.state !== "door") return;
  pet.state = "raft"; goalDone("pet");
  const dl = toLocal(c2.door.x, c2.door.z, _lv);
  // land on the raft cell nearest to the door
  let best = null, bd = Infinity;
  for (const m of cells.values()) { const [x, z] = m.userData.cell; if (objs.has(key(x, z)) && objs.get(key(x, z)).type !== "rudder") continue; const d = Math.hypot(x - dl.x, z - dl.z); if (d < bd) { bd = d; best = [x, z]; } }
  doorMesh.remove(PET.mesh); raft.add(PET.mesh);
  PET.jump = { t: 0, fx: dl.x, fz: dl.z, tx: best[0], tz: best[1] };
  pet.x = best[0]; pet.z = best[1]; pet.food = Math.min(pet.food, 60);
  sfx.splash(0.6); pet.kind === "dog" ? sfx.bark(2) : sfx.meow();
  toast(tr("petRescued", { x: petName() }), 2.6); say("diary", "dPetSaved"); sfx.goal();
  checkGoals(); saveSoon();
}
function petFeed(k) {
  const pet = G.ch2.pet;
  inv[k]--; pet.food = 100; PET.eatT = 1.4; PET.happyT = 2.5; hearts(3); sfx.eat();
  toast(tr("petFed", { x: petName() }), 2); renderHotbar(); setHeld(); saveSoon();
}
function petPet() { PET.happyT = 2.5; hearts(2); sfx.happy(G.ch2.pet.kind === "cat"); toast(tr("petPetted", { x: petName() }), 1.6); G.count.petted = (G.count.petted || 0) + 1; }
const raftFree = (x, z) => { if (!cells.has(key(Math.round(x), Math.round(z)))) return false; for (const o of objs.values()) if (o.type !== "rudder" && Math.abs(x - o.x) < 0.42 && Math.abs(z - o.z) < 0.42) return false; return true; };
function edgeToward(px, pz) { // the free raft spot nearest to a point outside
  let best = null, bd = Infinity;
  for (const m of cells.values()) { const [x, z] = m.userData.cell; if (!raftFree(x, z)) continue; const d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = { x, z }; } }
  if (best) { const dx = px - best.x, dz = pz - best.z, l = Math.hypot(dx, dz) || 1; const ex = best.x + (dx / l) * 0.32, ez = best.z + (dz / l) * 0.32; if (raftFree(ex, ez)) { best.x = ex; best.z = ez; } }
  return best;
}
function updatePet(dt) {
  const c2 = G.ch2;
  for (const h of HEARTS) { h.age += dt; h.s.visible = h.age >= 0 && h.age < 1.4; if (h.s.visible) { h.s.position.y += dt * 0.6; h.s.material.opacity = 1 - h.age / 1.4; } }
  if (!c2 || !PET.mesh) return;
  const pet = c2.pet;
  PET.barkT = Math.max(0, PET.barkT - dt); PET.happyT = Math.max(0, PET.happyT - dt); PET.eatT = Math.max(0, PET.eatT - dt);
  const barkOpen = PET.barkT > 0 ? Math.max(0, Math.sin(PET.barkT * 24)) : 0;
  const voice = (n = 2) => { pet.kind === "dog" ? sfx.bark(n) : n > 2 ? sfx.hiss() : sfx.meow(); PET.barkT = 0.3 * n; };
  if (pet.state === "door") {
    const l = toLocal(c2.door.x, c2.door.z, _lv), d = Math.hypot(l.x, l.z);
    PET.callT -= dt;
    if (PET.callT <= 0 && d < 90) { PET.callT = 2.6 + Math.random() * 2; voice(2); }
    animatePet(PET.mesh, { speed: 0, sit: true, bark: barkOpen, headYaw: Math.sin(t * 0.8) * 0.4 }, t, dt);
    return;
  }
  if (pet.state !== "raft") return;
  if (PET.jump) { // the leap from the door onto the raft
    const j = PET.jump; j.t += dt / 0.7;
    const k = Math.min(1, j.t);
    PET.mesh.position.set(j.fx + (j.tx - j.fx) * k, RAFT_TOP - 0.3 + Math.sin(k * Math.PI) * 1.4 + k * 0.3, j.fz + (j.tz - j.fz) * k);
    PET.mesh.rotation.y = Math.atan2(j.tx - j.fx, j.tz - j.fz);
    animatePet(PET.mesh, { speed: 2, sit: false, bark: 0 }, t, dt);
    if (k >= 1) { PET.jump = null; splashAt(j.tx, j.tz, 8, 1.5); hearts(3); PET.happyT = 3; }
    return;
  }
  // hunger: slowly; never dies, gets sad
  pet.food = Math.max(0, pet.food - dt * (100 / 640));
  const sad = pet.food < 30;
  if (sad) { PET.whineT -= dt; if (PET.whineT <= 0) { PET.whineT = 22; sfx.whine(); if (!c2.hungryToast) { c2.hungryToast = true; toast(tr("petHungry", { x: petName() }), 2.6); } } }
  else c2.hungryToast = false;
  // early warning: it smells the shark coming before it turns for the raft
  if (shark.state === "circle" && shark.biteT < 5 && shark.biteT > 0 && !PET.warned) {
    PET.warned = true; PET.warnT = 5; voice(3); G.count.barks++;
    toast(tr(pet.kind === "dog" ? "petWarnDog" : "petWarnCat"), 2.8); sfx.sharkPulse(1);
  }
  if (shark.state === "circle" && shark.biteT > 9) PET.warned = false;
  PET.warnT = Math.max(0, PET.warnT - dt);
  if (shark.state === "approach" || shark.state === "bite") PET.warnT = Math.max(PET.warnT, 0.5);
  if (shark.state === "hunt") { PET.huntT -= dt; if (PET.huntT <= 0) { PET.huntT = 1.6; voice(2); G.count.barks++; } }
  // where to be
  const px = P.pos.x, pz = P.pos.z, offRaft = P.inWater || P.onLand || dead;
  const fire = objOf("campfire");
  let tx = pet.x, tz = pet.z, face = null, sitHere = false;
  if (PET.warnT > 0) {
    const e = edgeToward(shark.pos.x, shark.pos.z); if (e) { tx = e.x; tz = e.z; }
    face = Math.atan2(shark.pos.x - pet.x, shark.pos.z - pet.z);
    if (PET.barkT <= 0 && Math.random() < dt * 2.5) voice(1);
  } else if (offRaft) {
    const e = edgeToward(px, pz); if (e) { tx = e.x; tz = e.z; }
    face = Math.atan2(px - pet.x, pz - pet.z);
    PET.callT -= dt; if (PET.callT <= 0) { PET.callT = 4 + Math.random() * 2; voice(1); }
  } else if (fire && (P_steer || look.night > 0.5 || PET.still > 6)) {
    // by the fire: on the side toward you
    const ax = px - fire.x, az = pz - fire.z, l = Math.hypot(ax, az) || 1;
    for (const k of [0, 0.7, -0.7, 1.5, -1.5, Math.PI]) {
      const a = Math.atan2(az, ax) + k, cx = fire.x + Math.cos(a) * 0.72, cz = fire.z + Math.sin(a) * 0.72;
      if (raftFree(cx, cz) && Math.hypot(cx - px, cz - pz) > 0.5) { tx = cx; tz = cz; break; }
    }
    face = Math.atan2(px - tx, pz - tz) + 0.5; sitHere = true; // by the fire, looking at you
  } else {
    const d = Math.hypot(px - pet.x, pz - pet.z);
    if (d > 1.7) { tx = px - ((px - pet.x) / d) * 1.1; tz = pz - ((pz - pet.z) / d) * 1.1; }
    face = Math.atan2(px - pet.x, pz - pet.z);
  }
  if (PET.eatT > 0) { tx = pet.x; tz = pet.z; }
  // the block under it is gone (the shark): it hops to the nearest free block
  if (!cells.has(key(Math.round(pet.x), Math.round(pet.z)))) { const e = edgeToward(pet.x, pet.z); if (e) { pet.x = e.x; pet.z = e.z; sfx.splash(0.4); } }
  const dx = tx - pet.x, dz = tz - pet.z, dist = Math.hypot(dx, dz);
  let sp = 0;
  if (dist > 0.12) {
    sitHere = false;
    const v = Math.min(dist * 4, PET.warnT > 0 || offRaft ? 3.2 : 2.3), mx = (dx / dist) * v * dt, mz = (dz / dist) * v * dt;
    if (raftFree(pet.x + mx, pet.z + mz)) { pet.x += mx; pet.z += mz; }
    else if (raftFree(pet.x + mx, pet.z)) pet.x += mx;
    else if (raftFree(pet.x, pet.z + mz)) pet.z += mz;
    sp = v; face = Math.atan2(dx, dz);
  }
  // keep a little space from your feet
  const fd = Math.hypot(pet.x - px, pet.z - pz);
  if (!offRaft && fd < 0.45 && fd > 0.001) { const nx = pet.x + ((pet.x - px) / fd) * dt * 1.5, nz = pet.z + ((pet.z - pz) / fd) * dt * 1.5; if (raftFree(nx, nz)) { pet.x = nx; pet.z = nz; } }
  PET.speed += (sp - PET.speed) * Math.min(1, dt * 8);
  PET.still = PET.speed < 0.2 ? PET.still + dt : 0;
  if (face !== null) PET.yaw += angDiff(PET.yaw, face) * Math.min(1, dt * 7);
  PET.mesh.position.set(pet.x, RAFT_TOP, pet.z);
  PET.mesh.rotation.y = PET.yaw;
  animatePet(PET.mesh, {
    speed: PET.speed, sit: (PET.still > 0.6 && !PET.warnT) || (sitHere && PET.speed < 0.2), bark: barkOpen, sad: sad && !PET.happyT,
    happy: PET.happyT > 0, pant: !sad && PET.speed > 1, lookUp: PET.happyT > 0 ? 1 : 0,
  }, t, dt);
  if (PET.eatT > 0) PET.mesh.userData.head.rotation.x = 0.7 + Math.sin(t * 16) * 0.15;
}

// ---------- building: "+" markers on free spots ----------
const PICK_ANGLE = THREE.MathUtils.degToRad(26), PICK_REACH = 8.5;
function plusTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(4, 4, 56, 56);
  g.strokeStyle = "#fff"; g.lineWidth = 5; g.strokeRect(6, 6, 52, 52);
  g.fillStyle = "#fff"; g.fillRect(28, 16, 8, 32); g.fillRect(16, 28, 32, 8);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}
const markerTex = plusTexture();
const markerGeo = new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2);
const markers = [];
function marker(i) {
  if (!markers[i]) {
    const m = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ map: markerTex, transparent: true, depthWrite: false, fog: false, color: 0xffffff }));
    m.renderOrder = 4; raft.add(m); markers[i] = m;
  }
  return markers[i];
}
const ghost = new THREE.Group();
const ghostBox = new THREE.Mesh(new THREE.BoxGeometry(1.002, 1.002, 1.002), new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
const ghostEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xffd37a, transparent: true, opacity: 0.95, fog: false }));
ghost.add(ghostBox, ghostEdge); ghost.visible = false; ghost.renderOrder = 5; raft.add(ghost);
const aimEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)), new THREE.LineBasicMaterial({ color: 0xff6a5a, transparent: true, opacity: 0.9, fog: false }));
aimEdge.visible = false; raft.add(aimEdge);
const ray = new THREE.Raycaster();
let aim = { place: null, spots: [], remove: null, obj: null, onTop: false };
function freeSpots() { // water next to the raft
  const out = new Map();
  for (const m of cells.values()) {
    const [x, z] = m.userData.cell;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(key(x + a, z + b))) out.set(key(x + a, z + b), [x + a, z + b]);
  }
  return [...out.values()];
}
function freeCells() { // raft blocks without an object (the rudder only goes on the back edge: +z is the back)
  return [...cells.values()].map((m) => m.userData.cell).filter(([x, z]) => !objs.has(key(x, z)) && (sel !== "rudder" || !cells.has(key(x, z + 1))));
}
const _fw = new THREE.Vector3(), _mp = new THREE.Vector3();
function computeAim() {
  aim = { place: null, spots: [], remove: null, obj: null, onTop: false, pet: false, door: false, coco: null };
  camera.updateMatrixWorld(true); raft.updateMatrixWorld(true);
  camera.getWorldDirection(_fw);
  const placeBlock = sel === "plank" && inv.plank > 0, placeObj = OBJ_TYPES.has(sel) && inv[sel] > 0;
  if (placeBlock || placeObj) {
    aim.onTop = placeObj;
    const y = placeObj ? RAFT_TOP + 0.02 : 0.12;
    let best = null, bestA = PICK_ANGLE;
    for (const [x, z] of placeBlock ? freeSpots() : freeCells()) {
      raft.localToWorld(_mp.set(x, y, z));
      const under = Math.abs(P.pos.x - x) < 0.5 + RAD && Math.abs(P.pos.z - z) < 0.5 + RAD;
      const blocked = placeBlock ? under && P.pos.y < bob + RAFT_TOP - 0.05 : under;
      const spot = { x, z, blocked, angle: 0, y };
      _mp.sub(camera.position); const dist = _mp.length();
      spot.angle = _fw.angleTo(_mp);
      if (!blocked && dist < PICK_REACH && spot.angle < bestA) { bestA = spot.angle; best = spot; }
      aim.spots.push(spot);
    }
    if (best) aim.place = [best.x, best.z];
  }
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  ray.far = 4.2;
  const oh = ray.intersectObjects([...objs.values()].map((o) => o.hit), false);
  if (oh.length) aim.obj = oh[0].object.userData.obj;
  ray.far = 5.5;
  const hits = ray.intersectObjects([...cells.values()], false);
  if (hits.length) aim.remove = hits[0].object.userData.cell;
  // chapter 2: the pet, the door it sits on, coconuts on the sandbank
  const c2 = G.ch2;
  if (c2) {
    if (PET.mesh && c2.pet.state === "raft" && !PET.jump) { ray.far = 3.6; if (ray.intersectObject(PET.hit, false).length) aim.pet = true; }
    if (c2.pet.state === "door" && c2.door) {
      const l = toLocal(c2.door.x, c2.door.z, _lv);
      _mp.set(l.x, waveH(l.x, l.z, t) + 0.3, l.z).sub(camera.position);
      if (_mp.length() < 6.5 && _fw.angleTo(_mp) < 0.5) aim.door = true;
    }
    if (bankMesh && c2.bank) {
      ray.far = 3.4;
      const cs = bankMesh.userData.coconuts.filter((c) => c.visible);
      worldRoot.updateMatrixWorld(true);
      const ch = ray.intersectObjects(cs, false);
      if (ch.length) aim.coco = { mesh: ch[0].object, idx: ch[0].object.userData.idx };
    }
    if (aim.pet || aim.door || aim.coco) aim.obj = null;
  }
}
function petAction() {
  const c2 = G.ch2;
  if (!c2) return null;
  const nm = raw("pet_" + (c2.pet.kind || "animal"));
  if (aim.coco) { const a = aim.coco; return { label: raw("actCoconut"), run: () => { c2.bank.coco[a.idx] = 0; a.mesh.visible = false; give({ coconut: 1 }); sfx.pop(); } }; }
  if (aim.door) return { label: raw("actRescue", { x: nm }), run: rescuePet };
  if (aim.pet) {
    if ((sel === "fish" || sel === "cooked") && inv[sel] > 0) { const k = sel; return { label: raw("actFeed", { x: nm }), run: () => petFeed(k) }; }
    return { label: raw("actPet", { x: nm }), run: petPet };
  }
  return null;
}
function showMarkers(on) {
  let i = 0;
  if (on) for (const sp of aim.spots) {
    const m = marker(i++), s = aim.place && aim.place[0] === sp.x && aim.place[1] === sp.z;
    m.visible = true;
    m.position.set(sp.x, sp.y + (s ? 0.04 : 0), sp.z);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + sp.x + sp.z);
    m.scale.setScalar(s ? 1.04 + pulse * 0.06 : 0.92);
    m.material.color.set(sp.blocked ? 0xff8a7a : s ? 0xffd37a : 0xffffff);
    m.material.opacity = sp.blocked ? 0.35 : s ? 1 : 0.5 + pulse * 0.2;
  }
  for (; i < markers.length; i++) markers[i].visible = false;
}
const removeHold = { cell: null, t: 0, done: false };
const REMOVE_TIME = 1.0;

// ---------- hook aim assist ----------
const ASSIST_ANGLE = THREE.MathUtils.degToRad(20), ASSIST_RANGE = 30, CATCH_R = 2.3;
let target = null;
const hlRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.2, 4, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4),
  new THREE.MeshBasicMaterial({ color: 0xffd37a, transparent: true, opacity: 0.9, depthWrite: false, fog: false, side: THREE.DoubleSide }));
hlRing.renderOrder = 4;
const hlArrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4).rotateX(Math.PI).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffd37a, fog: false }));
const hullMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, side: THREE.BackSide, fog: false });
const hull = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), hullMat);
const hl = new THREE.Group(); hl.add(hlRing, hlArrow); hl.visible = false; scene.add(hl);
// a beacon arrow that always floats over story crates and your own barrel
const beacon = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4).rotateX(Math.PI).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xffd37a, fog: false }));
beacon.visible = false; scene.add(beacon);
function findTarget() {
  if (sel !== "hook" || !(hook.state === "held" || hook.state === "charging")) return null;
  camera.getWorldDirection(_fw);
  let best = null, bestS = Infinity;
  for (const d of debris) {
    if (d.caught) continue;
    _mp.set(d.x, waveH(d.x, d.z, t), d.z).sub(camera.position);
    const dist = _mp.length();
    if (dist > ASSIST_RANGE || dist < 1.2) continue;
    const a = _fw.angleTo(_mp);
    if (a > ASSIST_ANGLE * (d.special ? 1.4 : 1)) continue;
    const sc = a + dist * 0.003 - (d.special ? 0.1 : 0);
    if (sc < bestS) { bestS = sc; best = d; }
  }
  return best;
}
function showTarget() {
  if (hull.parent && (!target || hull.parent !== target.mesh)) hull.parent.remove(hull);
  hl.visible = !!target;
  if (!target) return;
  const d = target;
  if (d.type !== "leaf" && hull.parent !== d.mesh) { hull.geometry = hullGeos[d.type === "obj" ? "obj_" + d.objType : d.type]; hull.scale.setScalar(1.14); d.mesh.add(hull); }
  const pulse = 0.5 + 0.5 * Math.sin(t * 6);
  hl.position.set(d.x, waveH(d.x, d.z, t) + 0.04, d.z);
  hlRing.scale.setScalar((d.type === "sail" ? 1.4 : 1) + pulse * 0.12);
  hlArrow.position.y = 1.3 + pulse * 0.18;
  hlArrow.rotation.y = t * 1.5;
  hullMat.color.setRGB(1, 0.86 + pulse * 0.1, 0.45 + pulse * 0.2);
}

// ---------- UI helpers ----------
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const img = (k) => { const i = document.createElement("img"); i.src = iconURL(k); i.alt = ""; return i; };
let toastT = 0;
function toast(txt, dur = 1.8) { const e = $("toast"); e.textContent = txt; e.classList.add("show"); toastT = dur; }

// radio / diary lines: one at a time, typed out
const msgQ = [];
let msg = null;
function say(kind, k, vars) { msgQ.push({ kind, text: tr(k, vars), key: k }); }
function updateMsg(dt) {
  const box = $("radio");
  if (!msg && msgQ.length) {
    msg = { ...msgQ.shift(), t: 0 };
    box.replaceChildren(img(msg.kind === "radio" ? "radio" : "diary"), el("span", "txt", ""));
    box.classList.toggle("isradio", msg.kind === "radio");
    box.classList.add("show");
    if (msg.kind === "radio") sfx.radio(); else sfx.pop();
    G.flags.lastMsg = msg.key;
  }
  if (!msg) return;
  msg.t += dt;
  const n = Math.min(msg.text.length, Math.floor(msg.t * 38));
  const span = box.querySelector(".txt");
  if (span.textContent.length !== n) span.textContent = msg.text.slice(0, n);
  const hold = 3.2 + msg.text.length * 0.045;
  if (msg.t > msg.text.length / 38 + hold) { box.classList.remove("show"); msg = null; }
}

// hotbar + materials
const hotbar = $("hotbar"), bag = $("bag");
function renderHotbar() {
  ensureSel();
  hotbar.replaceChildren();
  owned().forEach((it, i) => {
    const s = el("div", "slot" + (it === sel ? " sel" : ""));
    s.append(img(it), el("span", "count", it === "hook" ? "" : String(inv[it])), el("span", "key", String(i + 1)));
    s.addEventListener("click", () => selectItem(it));
    hotbar.appendChild(s);
  });
  bag.replaceChildren();
  for (const k of mats()) {
    const s = el("div", "mat" + (inv[k] ? "" : " empty")); s.title = name(k);
    s.append(img(k), el("span", "count", String(inv[k] || 0)));
    bag.appendChild(s);
  }
}
function showItemName() {
  const e = $("itemname");
  e.textContent = name(sel);
  e.classList.remove("show"); void e.offsetWidth; e.classList.add("show");
}
function selectItem(it) { sel = it; ensureSel(); setHeld(); renderHotbar(); showItemName(); }
function selectIndex(i) { const o = owned(); if (!o.length) return; selectItem(o[((i % o.length) + o.length) % o.length]); }
const selIndex = () => owned().indexOf(sel);
function give(o, quiet) {
  for (const [k, n] of Object.entries(o)) inv[k] = (inv[k] || 0) + n;
  renderHotbar(); setHeld();
  if (!quiet) toast(Object.entries(o).map(([k, n]) => `+${n} ${name(k)}`).join("   "));
}

// stat bars and day badge
function renderStats() {
  const s = G.stats;
  for (const [id, v] of [["hp", s.hp], ["food", s.food], ["water", s.water]]) {
    const b = $("bar_" + id);
    b.querySelector(".track i").style.width = `${Math.max(0, Math.min(100, v))}%`;
    b.classList.toggle("low", v < 25);
  }
  const night = dayPhase() > 0.7;
  const d = $("day");
  const txt = tr("dayN", { n: Math.min(dayNum(), 9) });
  if (d.dataset.txt !== txt + night) {
    d.dataset.txt = txt + night;
    d.replaceChildren(img(night ? "moon" : "sun"), el("span", "", txt), el("i", "track", ""));
    d.lastChild.append(el("b"));
  }
  d.querySelector(".track b").style.width = `${Math.round(dayPhase() * 100)}%`;
}

// goals + tip line
const GOALS = ["survive", "raft", "spear", "scared", "cooked"];
const GOALS2 = ["sail", "rudder", "pet", "storm", "island"];
const goalList = () => (G.chapter === 2 ? GOALS2 : GOALS);
function goalText(g) {
  if (g === "survive") return tr("gSurvive", { d: Math.min(2, dayNum()) });
  if (g === "raft") return tr("gRaft", { n: Math.min(9, cells.size) });
  if (g === "pet") return tr("g_pet", { x: petName() });
  if (g === "island") return G.goals.island || !G.ch2 ? tr("g_island") : tr("g_islandD", { d: Math.round(Math.max(0, islandDist() - 25) / 10) * 10 });
  return tr("g_" + g);
}
function renderGoals() {
  const ul = $("goal");
  ul.replaceChildren();
  $("goalhead").textContent = G.chapter === 2 ? tr("goalsCh2") : G.flags.radio ? tr("goalsCh1") : tr("goalsStart");
  if (!G.flags.radio) {
    const li = el("li", "", tr("gCrate")); ul.appendChild(li);
  } else for (const g of goalList()) { const li = el("li", G.goals[g] ? "done" : "", goalText(g)); ul.appendChild(li); }
  fillKeys($("keys"), raw(G.chapter === 2 ? "keysHud2" : "keysHud"));
  document.body.classList.toggle("ch2", G.chapter === 2);
  lastTip = null; updateTip();
}
let lastTip = null;
function updateTip() { const tt = tipText(); if (tt !== lastTip) { lastTip = tt; fillKeys($("tip"), tt); } }
function tipText2() {
  const c2 = G.ch2, s = G.stats, sail = objOf("sail"), rudder = objOf("rudder");
  const S = c2.storm.phase;
  if (G.flags.chapter2Done) return "";
  if (s.water < 25 && !(inv.bottle || inv.cupWater || inv.coconut)) return objsOf("catcher").length ? raw("tipRain") : inv.cup ? raw("tipBoil") : raw("tipThirst");
  if (s.food < 25 && !(inv.fish || inv.cooked || inv.coconut)) return raw("tipHungry");
  if (!sail && !inv.sail) return (inv.plank >= 3 && inv.rope >= 2) || G.goals.sail ? raw("tipCraftSail") : raw("tipMoreMats");
  if (!rudder && !inv.rudder) return (inv.plank >= 3 && inv.rope >= 1) ? raw("tipCraftRudder") : raw("tipMoreMats");
  if (!sail) return raw("tipPlaceSail");
  if (!rudder) return raw("tipPlaceRudder");
  if (S === "warn") return raw("tipStormPrep");
  if (S === "on") return raw("tipStorm");
  if (!G.flags.steered) return raw("tipSteer");
  if (!G.flags.setSail) return P_steer ? raw("tipSailUp") : raw("tipSteer");
  if (c2.pet.state === "door") return raw("tipDoor");
  if (c2.pet.state === "raft" && c2.pet.food < 30) return raw("tipPetHungry", { x: raw("pet_" + c2.pet.kind) });
  if (islandDist() < 140) return raw("tipLand");
  const wr = c2.wrecks.find((w) => !w.looted && Math.hypot(w.x - Fr.x, w.z - Fr.z) < 90);
  if (wr) return raw("tipWreck");
  if (c2.bank && c2.bank.coco.some((x) => x) && Math.hypot(c2.bank.x - Fr.x, c2.bank.z - Fr.z) < 60) return raw("tipBank");
  return raw("tipFollow");
}
function tipText() {
  const f = G.flags, s = G.stats;
  if (G.chapter === 2 && G.ch2) return tipText2();
  if (!f.radio) return raw("tipCrate");
  if (G.goals.survive && !G.flags.chapterDone) return f.sailOut ? raw("tipSail") : raw("tipFinish", { list: GOALS.filter((g) => !G.goals[g]).map((g) => raw("g_" + g + "_s")).join(", ") });
  if (s.water < 30 && !(inv.bottle || inv.cupWater)) return objsOf("catcher").length ? raw("tipRain") : inv.cup ? raw("tipBoil") : raw("tipThirst");
  if (s.food < 30 && !(inv.fish || inv.cooked)) return raw("tipHungry");
  if (cells.size < 4) return raw("tipBuild");
  if (!inv.knife && !inv.spear && !G.goals.spear) return raw("tipKnife");
  if (!G.goals.spear) return raw("tipSpear");
  if (!G.goals.raft) return raw("tipRaft");
  if (!objsOf("campfire").length) return raw("tipFire");
  if (!G.goals.cooked) return raw("tipCook");
  if (!G.goals.scared) return raw("tipScare");
  if (!objsOf("catcher").length) return raw("tipCatcher");
  if (!objsOf("chest").length) return raw("tipChest");
  return raw("tipSurvive");
}
const objsOf = (type) => [...objs.values()].filter((o) => o.type === type);
function goalDone(k) {
  if (G.goals[k]) return;
  G.goals[k] = true; sfx.goal(); toast(tr("goalDone", { g: tr("g_" + k + "_s") }), 2.4); renderGoals();
}
function checkGoals() {
  const g = G.goals;
  const before = { ...g };
  if (cells.size >= 9 && has3x3()) g.raft = true;
  if (phaseAbs() >= SURVIVE_PHASE) g.survive = true;
  for (const k of goalList()) if (g[k] && !before[k]) { sfx.goal(); toast(tr("goalDone", { g: tr("g_" + k + "_s") }), 2.4); }
  renderGoals();
}

// ---------- crafting ----------
const RECIPES = [
  { id: "rope", gives: { rope: 1 }, cost: { leaf: 2 } },
  { id: "knife", gives: { knife: 1 }, cost: { scrap: 1, plank: 1 } },
  { id: "spear", gives: { spear: 1 }, cost: { plank: 2, scrap: 1, rope: 1 }, needs: "knife" },
  { id: "campfire", gives: { campfire: 1 }, cost: { plank: 2, leaf: 2, scrap: 1 } },
  { id: "cup", gives: { cup: 1 }, cost: { scrap: 2 } },
  { id: "catcher", gives: { catcher: 1 }, cost: { plank: 2, leaf: 3, rope: 1 } },
  { id: "chest", gives: { chest: 1 }, cost: { plank: 4, rope: 1 } },
  { id: "sail", gives: { sail: 1 }, cost: { cloth: 1, rope: 2, plank: 3 }, ch: 2, one: true },
  { id: "rudder", gives: { rudder: 1 }, cost: { plank: 3, rope: 1 }, ch: 2, one: true },
];
const recipes = () => RECIPES.filter((r) => !r.ch || G.chapter >= r.ch);
const haveOne = (id) => (inv[id] || 0) > 0 || !!objOf(id);
const canCraft = (r) => Object.entries(r.cost).every(([k, n]) => (inv[k] || 0) >= n) && (!r.needs || inv[r.needs] > 0 || (r.needs === "knife" && inv.spear > 0)) && !(r.one && haveOne(r.id));
function craft(id) {
  const r = RECIPES.find((x) => x.id === id);
  if (!r || !canCraft(r)) { sfx.denied(); flashPanel(); return false; }
  for (const [k, n] of Object.entries(r.cost)) inv[k] -= n;
  give(r.gives, true);
  sfx.craft(); G.count.crafted++;
  toast(tr("crafted", { x: name(Object.keys(r.gives)[0]) }));
  if (id === "spear") G.goals.spear = true;
  if (id === "sail") goalDone("sail");
  if (id === "rudder") goalDone("rudder");
  if (!G.flags["made_" + id]) { G.flags["made_" + id] = true; if (["spear", "campfire", "catcher", "chest", "sail", "rudder"].includes(id)) selectItem(id); }
  checkGoals(); renderPanel(); saveSoon();
  return true;
}
const ui = { panel: null, row: 0, my: 0, chest: null };
function flashPanel() { const p = $("panel"); p.classList.remove("nope"); void p.offsetWidth; p.classList.add("nope"); }
function openPanel(kind, chest) {
  ui.panel = kind; ui.row = 0; ui.my = 0; ui.chest = chest || null;
  keys.clear(); btn.l = btn.r = false; endCharge(false); hook.reeling = false;
  if (kind === "chest" && chest) chest.mesh.userData.lid.rotation.x = -0.9;
  $("panel").classList.add("open"); document.body.classList.add("inpanel"); renderPanel(); sfx.pop();
}
function closePanel() {
  if (ui.chest) ui.chest.mesh.userData.lid.rotation.x = 0;
  ui.panel = null; ui.chest = null; $("panel").classList.remove("open"); document.body.classList.remove("inpanel"); sfx.pop();
}
function chestRows() {
  const items = ui.chest.data.items;
  return [...HOTBAR.filter((k) => k !== "hook"), ...MATERIALS].filter((k) => (inv[k] || 0) > 0 || (items[k] || 0) > 0);
}
function renderPanel() {
  if (!ui.panel) return;
  const p = $("panel"), list = el("div", "rows");
  if (ui.panel === "craft") {
    const RS = recipes();
    ui.row = Math.max(0, Math.min(RS.length - 1, ui.row));
    RS.forEach((r, i) => {
      const ok = canCraft(r);
      const row = el("div", "row" + (i === ui.row ? " sel" : "") + (ok ? " ok" : ""));
      const cost = el("div", "cost");
      for (const [k, n] of Object.entries(r.cost)) { const c = el("span", (inv[k] || 0) >= n ? "have" : "lack"); c.append(img(k), document.createTextNode(`${inv[k] || 0}/${n}`)); cost.appendChild(c); }
      if (r.needs) { const c = el("span", inv[r.needs] || inv.spear ? "have" : "lack"); c.append(img(r.needs), document.createTextNode(tr("needs"))); cost.appendChild(c); }
      if (r.one && haveOne(r.id)) { const c = el("span", "have"); c.append(img(r.id), document.createTextNode("✓")); cost.appendChild(c); }
      const txt = el("div", "txt"); txt.append(el("b", "", name(r.id)), el("small", "", tr("d_" + r.id)));
      row.append(el("span", "num", String(i + 1)), img(r.id), txt, cost);
      row.addEventListener("click", () => { ui.row = i; craft(r.id); });
      list.appendChild(row);
    });
    const foot = el("div", "foot"); fillKeys(foot, raw("craftKeys"));
    p.replaceChildren(el("h2", "", tr("craftTitle")), list, foot);
  } else {
    const rows = chestRows(), items = ui.chest.data.items;
    ui.row = Math.max(0, Math.min(rows.length - 1, ui.row));
    const head = el("div", "row head"); head.append(el("span"), el("span", "c", tr("chestYou")), el("span", "c", tr("chestIn")));
    list.appendChild(head);
    if (!rows.length) list.appendChild(el("div", "row empty", tr("chestEmpty")));
    rows.forEach((k, i) => {
      const row = el("div", "row two" + (i === ui.row ? " sel" : ""));
      const n = el("span", "nm"); n.append(img(k), document.createTextNode(name(k)));
      row.append(n, el("span", "c", String(inv[k] || 0)), el("span", "c", String(items[k] || 0)));
      row.addEventListener("click", () => { ui.row = i; chestMove(k, (inv[k] || 0) > 0 ? "store" : "take"); });
      list.appendChild(row);
    });
    const foot = el("div", "foot"); fillKeys(foot, raw("chestKeys"));
    p.replaceChildren(el("h2", "", tr("chestTitle")), list, foot);
  }
}
function chestMove(k, dir) {
  const items = ui.chest.data.items;
  if (dir === "store" && inv[k] > 0) { items[k] = (items[k] || 0) + inv[k]; inv[k] = 0; }
  else if (dir === "take" && items[k] > 0) { inv[k] = (inv[k] || 0) + items[k]; delete items[k]; }
  else { sfx.denied(); return; }
  sfx.knock(); renderHotbar(); setHeld(); renderPanel(); saveSoon();
}
function chestAll(dir) {
  const items = ui.chest.data.items;
  for (const k of [...HOTBAR, ...MATERIALS]) {
    if (k === "hook") continue;
    if (dir === "store" && inv[k] > 0) { items[k] = (items[k] || 0) + inv[k]; inv[k] = 0; }
    if (dir === "take" && items[k] > 0) { inv[k] = (inv[k] || 0) + items[k]; delete items[k]; }
  }
  sfx.knock(); renderHotbar(); setHeld(); renderPanel(); saveSoon();
}
function panelKey(code) {
  const up = code === "KeyW" || code === "ArrowUp", down = code === "KeyS" || code === "ArrowDown";
  if (up) ui.row--; if (down) ui.row++;
  if (code === "KeyC" || code === "KeyR" || code === "Tab") { closePanel(); return; }
  if (ui.panel === "craft") {
    const RS = recipes();
    if (code === "Enter" || code === "Space" || code === "KeyF") craft(RS[Math.max(0, Math.min(RS.length - 1, ui.row))].id);
    const dm = /^Digit([1-9])$/.exec(code); if (dm && RS[+dm[1] - 1]) { ui.row = +dm[1] - 1; craft(RS[ui.row].id); }
  } else {
    const rows = chestRows(), k = rows[Math.max(0, Math.min(rows.length - 1, ui.row))];
    if (k && ["KeyD", "KeyE", "ArrowRight"].includes(code)) chestMove(k, "store");
    if (k && ["KeyA", "KeyQ", "ArrowLeft"].includes(code)) chestMove(k, "take");
    if (k && ["Enter", "Space", "KeyF"].includes(code)) chestMove(k, (inv[k] || 0) > 0 ? "store" : "take");
    if (code === "Digit1") chestAll("store");
    if (code === "Digit2") chestAll("take");
  }
  renderPanel();
}

// ---------- input ----------
const keys = new Set();
const btn = { l: false, r: false };
let locked = false, started = false;
const overlay = $("overlay");
function lockPointer() {
  startAudio();
  showSettings(false);
  let r;
  try { r = renderer.domElement.requestPointerLock?.({ unadjustedMovement: true }); } catch { r = null; }
  if (r && r.catch) r.catch(() => { const r2 = renderer.domElement.requestPointerLock?.(); if (r2 && r2.catch) r2.catch(() => {}); });
}

// settings: mouse sensitivity, smoothing, invert Y, language
const BASE_SENS = 0.0014;
const settings = { sens: 1.0, smooth: true, invertY: false };
const STORE = !DEBUG;
try { if (STORE) Object.assign(settings, JSON.parse(localStorage.getItem("p3d.settings") || "{}")); } catch {}
if (settings.lang) setLang(settings.lang);
function saveSettings() { try { if (STORE) localStorage.setItem("p3d.settings", JSON.stringify(settings)); } catch {} }
const sensEl = $("sens"), sensVal = $("sensval"), smoothEl = $("smooth"), invEl = $("invy"), panel = $("settings");
function syncSettingsUI() {
  sensEl.value = String(settings.sens); sensVal.textContent = settings.sens.toFixed(2) + "×"; smoothEl.checked = settings.smooth; invEl.checked = settings.invertY;
  for (const b of document.querySelectorAll("[data-lang]")) b.classList.toggle("on", b.dataset.lang === getLang());
}
sensEl.addEventListener("input", () => { settings.sens = Number(sensEl.value); syncSettingsUI(); saveSettings(); });
smoothEl.addEventListener("change", () => { settings.smooth = smoothEl.checked; saveSettings(); });
invEl.addEventListener("change", () => { settings.invertY = invEl.checked; saveSettings(); });
for (const b of document.querySelectorAll("[data-lang]")) b.addEventListener("click", (e) => { e.stopPropagation(); switchLang(b.dataset.lang); });
function switchLang(l) {
  setLang(l); settings.lang = l; saveSettings(); syncSettingsUI(); applyStatic(); renderMenu();
  renderHotbar(); renderGoals(); renderPanel(); renderStats();
}
function showSettings(on) { panel.classList.toggle("open", on); if (on && locked) document.exitPointerLock?.(); }
$("gear").addEventListener("click", (e) => { e.stopPropagation(); showSettings(!panel.classList.contains("open")); });
$("closeset").addEventListener("click", (e) => { e.stopPropagation(); showSettings(false); });
panel.addEventListener("click", (e) => e.stopPropagation());
syncSettingsUI();

document.addEventListener("pointerlockchange", () => {
  locked = document.pointerLockElement === renderer.domElement;
  overlay.classList.toggle("hidden", locked || card.open);
  document.body.classList.toggle("paused", !locked);
  if (!locked) { keys.clear(); btn.l = btn.r = false; endCharge(false); hook.reeling = false; if (ui.panel) closePanel(); renderMenu(); saveGame(); }
});
document.addEventListener("mousemove", (e) => {
  if (!locked) return;
  const mx = Math.max(-180, Math.min(180, e.movementX)), my = Math.max(-180, Math.min(180, e.movementY));
  if (ui.panel) { // the mouse moves the selection in a menu
    ui.my += my;
    if (Math.abs(ui.my) > 38) { ui.row += Math.sign(ui.my); ui.my = 0; renderPanel(); }
    return;
  }
  const k = BASE_SENS * settings.sens;
  lookTarget.yaw -= mx * k;
  lookTarget.pitch = Math.max(-1.5, Math.min(1.5, lookTarget.pitch - my * k * (settings.invertY ? -1 : 1)));
});
renderer.domElement.addEventListener("mousedown", (e) => {
  if (!locked) return;
  if (ui.panel) {
    if (e.button === 0) panelKey(ui.panel === "craft" ? "Enter" : "KeyD");
    if (e.button === 2) { if (ui.panel === "craft") closePanel(); else panelKey("KeyA"); }
    return;
  }
  if (e.button === 0) { btn.l = true; primaryDown(); }
  if (e.button === 2) { btn.r = true; secondaryDown(); }
});
document.addEventListener("mouseup", (e) => { if (e.button === 0) { btn.l = false; primaryUp(); } if (e.button === 2) secondaryUp(); if (!btn.l && !btn.r) hook.reeling = false; });
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("wheel", (e) => { if (!locked) return; if (ui.panel) { ui.row += e.deltaY > 0 ? 1 : -1; renderPanel(); } else selectIndex(selIndex() + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
document.addEventListener("keydown", (e) => {
  if (["Space", "Tab", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
  if (intro.on) { skipIntro(); return; }
  if (card.open) { if (card.keys) card.keys[e.code]?.(); else if (["Enter", "Space", "KeyF"].includes(e.code)) $("cardGo")?.click(); return; }
  if (e.code === "KeyP") { showSettings(!panel.classList.contains("open")); return; }
  if (!locked) return;
  if (ui.panel) { if (!e.repeat || /Arrow|Key[WS]/.test(e.code)) panelKey(e.code); return; }
  keys.add(e.code);
  if (/^Digit[1-9]$/.test(e.code) && Number(e.code.slice(5)) <= owned().length) selectIndex(Number(e.code.slice(5)) - 1);
  // Q/E (AZERTY: A/E, same physical keys) walk the hotbar left/right without a mouse wheel.
  if (e.code === "KeyQ" && !e.repeat) selectIndex(selIndex() - 1);
  if (e.code === "KeyE" && !e.repeat) selectIndex(selIndex() + 1);
  if (e.code === "KeyC" && !e.repeat && !dead) openPanel("craft");
  if (e.code === "KeyM" && !e.repeat) toggleMap();
  if (e.code === "KeyF" && !e.repeat) { btn.l = true; primaryDown(); }
  if (e.code === "KeyR" && !e.repeat) { btn.r = true; secondaryDown(); }
  if (DEBUG && e.code === "KeyT") G.time += 30;
});
document.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "KeyF") { btn.l = false; primaryUp(); }
  if (e.code === "KeyR") secondaryUp();
  if (!btn.l && !btn.r) hook.reeling = false;
});
const down = (...c) => c.some((k) => keys.has(k));

// ---------- actions ----------
let swing = 0, thrustT = 0, thrustHit = false;
function objAction(o, it) { // what a click does on this object with this item: { label, run } (run null = info only)
  if (!o) return null;
  if (it === "nails" && (o.type === "campfire" || o.type === "catcher" || o.type === "chest")) {
    if (o.data.nailed) return { label: raw("actNailed", { x: raw("the_obj_" + o.type) }), run: null };
    return { label: raw("actNail", { x: raw("the_obj_" + o.type) }), run: () => { o.data.nailed = true; inv.nails--; nailMesh(o); sfx.knock(); setTimeout(() => sfx.knock(), 120); toast(tr("nailed"), 2.2); renderHotbar(); setHeld(); } };
  }
  if (o.type === "campfire") {
    const g = o.data.grill;
    const done = g.findIndex((x) => x && x.t >= COOK_T[x.kind]);
    if (done >= 0) return { label: raw(g[done].kind === "fish" ? "actTakeFish" : "actTakeCup"), run: () => takeFromGrill(o, done) };
    const free = g.findIndex((x) => !x);
    const busy = g.find((x) => x);
    const prog = busy ? raw("actCooking", { p: Math.floor((100 * busy.t) / COOK_T[busy.kind]) }) : "";
    const plus = prog ? ` · ${prog}` : "";
    if (it === "fish" && free >= 0) return { label: raw("actGrill") + plus, run: () => putOnGrill(o, free, "fish") };
    if (it === "cup" && free >= 0) return { label: raw("actBoil") + plus, run: () => putOnGrill(o, free, "cup") };
    if (busy) return { label: prog, run: null };
    return { label: raw("actFireIdle"), run: null };
  }
  if (o.type === "catcher") {
    if (o.data.water >= 1) return it === "cup" ? { label: raw("actFillCup"), run: () => { o.data.water -= 1; inv.cup--; inv.cupWater++; sfx.drink(); renderHotbar(); setHeld(); } }
      : { label: raw("actDrinkCatcher"), run: () => { o.data.water -= 1; drinkAmount(30); } };
    return { label: raw("actCatcherEmpty", { p: Math.floor(o.data.water * 100) }), run: null };
  }
  if (o.type === "chest") return { label: raw("actChest"), run: () => openPanel("chest", o) };
  if (o.type === "rudder") return { label: raw("actSteer"), run: () => startSteer(o) };
  return null;
}
function putOnGrill(o, i, kind) {
  inv[kind]--; o.data.grill[i] = { kind, t: 0 }; grillMesh(o, i); sfx.sizzle(); renderHotbar(); setHeld();
  if (!G.flags.grilled) { G.flags.grilled = true; toast(tr(kind === "fish" ? "grillTip" : "boilTip"), 2.4); }
}
function takeFromGrill(o, i) {
  const g = o.data.grill[i];
  o.data.grill[i] = null; grillMesh(o, i);
  give(g.kind === "fish" ? { cooked: 1 } : { cupWater: 1 });
  sfx.pop();
}
function primaryDown() {
  if (dead || !started) return;
  if (P_steer) { stopSteer(); return; }
  const o = aim.obj ? objAction(aim.obj, sel) : null;
  if (o && o.run && hook.state === "held") { o.run(); swing = 1; saveSoon(); return; }
  const pa = petAction();
  if (pa && pa.run && hook.state === "held") { pa.run(); swing = 1; saveSoon(); return; }
  switch (sel) {
    case "hook":
      if (hook.state === "held") { hook.state = "charging"; hook.charge = 0; }
      else if (hook.state === "water") hook.reeling = true;
      break;
    case "spear": case "knife": thrust(); break;
    case "plank": placeBlock(); break;
    case "campfire": case "catcher": case "chest": placeObj(sel); break;
    case "fish": case "cooked": eat(sel); break;
    case "cupWater": case "bottle": drink(sel); break;
    case "coconut": eat("coconut"); break;
    case "nails": toast(tr("hNails"), 2.2); sfx.denied(); break;
    case "sail": case "rudder": placeObj(sel); break;
    case "cup": toast(tr("cupHint"), 2.2); sfx.denied(); break;
  }
}
function primaryUp() { if (hook.state === "charging") endCharge(true); }
function secondaryDown() {
  btn.r = true;
  if (sel === "hook" && hook.state === "water") hook.reeling = true;
  removeHold.t = 0; removeHold.done = false; removeHold.cell = null;
}
function secondaryUp() { btn.r = false; removeHold.cell = null; removeHold.t = 0; removeHold.done = false; }
function eat(k) {
  if (!(inv[k] > 0)) return;
  inv[k]--; sfx.eat(); swing = 1;
  const s = G.stats;
  if (k === "cooked") { s.food = Math.min(100, s.food + 38); s.water = Math.min(100, s.water + 4); toast(tr("ateCooked")); }
  else if (k === "coconut") { s.food = Math.min(100, s.food + 16); s.water = Math.min(100, s.water + 24); sfx.drink(); toast(tr("ateCoco")); }
  else { s.food = Math.min(100, s.food + 12); s.water = Math.max(0, s.water - 5); toast(tr("ateRaw"), 2.4); }
  renderHotbar(); setHeld(); renderStats();
}
function drinkAmount(n) { G.stats.water = Math.min(100, G.stats.water + n); sfx.drink(); toast(tr("drank")); renderStats(); }
function drink(k) {
  if (!(inv[k] > 0)) return;
  inv[k]--; if (k === "cupWater") inv.cup++;
  drinkAmount(k === "bottle" ? 35 : 40); swing = 1;
  renderHotbar(); setHeld();
}
function thrust() {
  if (thrustT > 0) return;
  thrustT = 0.4; thrustHit = false; sfx.stab();
}
const _h = new THREE.Vector3(), _c = new THREE.Vector3();
function resolveThrust() {
  const reach = sel === "spear" ? 4.8 : 2.7, cone = THREE.MathUtils.degToRad(sel === "spear" ? 22 : 30);
  camera.getWorldDirection(_fw);
  // the shark: head, middle and fin count
  if (shark.state !== "flee") {
    const pts = [shark.head(_h).clone(), _c.set(shark.pos.x, shark.mesh.position.y + 0.3, shark.pos.z).clone(), new THREE.Vector3(shark.pos.x, shark.mesh.position.y + 1.0, shark.pos.z)];
    for (const p of pts) {
      const v = p.sub(camera.position), d = v.length();
      if (d < reach + 0.6 && (_fw.angleTo(v) < cone || d < 1.6)) { hitShark(); return; }
    }
  }
  // a fish near the raft
  let best = null, bd = Infinity;
  for (const f of fishes) {
    if (f.away > 0) continue;
    const v = new THREE.Vector3(f.x, f.y + 0.1, f.z).sub(camera.position), d = v.length();
    if (d < reach + 0.3 && _fw.angleTo(v) < cone && d < bd) { bd = d; best = f; }
  }
  if (best) {
    best.away = 12 + Math.random() * 10; splashAt(best.x, best.z, 10, 2);
    G.count.fish++; give({ fish: 1 }); sfx.pop(); sfx.splash(0.6);
    if (!G.flags.spearFish) { G.flags.spearFish = true; toast(tr("spearFish"), 2.4); }
    return;
  }
  // into the water: just a splash
  const tx = camera.position.x + _fw.x * reach, tz = camera.position.z + _fw.z * reach;
  if (_fw.y < -0.2 && !cells.has(key(Math.round(tx), Math.round(tz)))) { splashAt(tx, tz, 5, 1.2); sfx.splash(0.3); }
}
function hitShark() {
  if (!shark.hit()) return;
  sfx.sharkHit(); splashAt(shark.pos.x, shark.pos.z, 18, 3.5);
  burst(shark.pos.x, shark.mesh.position.y + 0.6, shark.pos.z, 0xd9474f, 6, 2, 0.8);
  shakeK = Math.max(shakeK, 0.35);
  G.count.scared++;
  if (!G.goals.scared) { G.goals.scared = true; }
  toast(tr("sharkFled"), 2.4);
  if (!G.flags.scaredOnce) { G.flags.scaredOnce = true; say("diary", "dScared"); }
  checkGoals(); saveSoon();
}
function placeBlock() {
  computeAim();
  if (!aim.place) { if (!inv.plank) toast(tr("noPlanks")); return false; }
  addBlock(aim.place[0], aim.place[1]);
  inv.plank--; sfx.knock(); sfx.splash(0.35); swing = 1;
  G.flags.built = true;
  renderHotbar(); setHeld(); checkGoals(); saveSoon();
  return true;
}
function placeObj(type) {
  computeAim();
  if (!aim.place) { toast(tr("placeWhere")); sfx.denied(); return false; }
  addObj(type, aim.place[0], aim.place[1]);
  inv[type]--; sfx.knock(); swing = 1;
  if (type === "campfire" && !G.flags.fireTip) { G.flags.fireTip = true; say("diary", "dFire"); }
  if (type === "sail" && !G.flags.sailPlaced) { G.flags.sailPlaced = true; say("diary", objOf("rudder") ? "dRudderPlaced" : "dSailPlaced"); }
  if (type === "rudder" && !G.flags.rudderPlaced) { G.flags.rudderPlaced = true; say("diary", objOf("sail") ? "dRudderPlaced" : "dSailPlaced"); }
  renderHotbar(); setHeld(); renderGoals(); saveSoon();
  return true;
}
// right button / R held for a second on a raft block removes it
function updateRemove(dt) {
  const ringEl = $("ring");
  const active = btn.r && sel === "plank" && !removeHold.done;
  let cell = active ? aim.remove : null;
  if (cell && ((cell[0] === 0 && cell[1] === 0) || objs.has(key(cell[0], cell[1])))) cell = null;
  if (!cell || cells.size <= 1) { if (!removeHold.done) removeHold.t = 0; removeHold.cell = null; ringEl.style.opacity = "0"; aimEdge.visible = false; return; }
  if (!removeHold.cell || removeHold.cell[0] !== cell[0] || removeHold.cell[1] !== cell[1]) { removeHold.cell = cell; removeHold.t = 0; }
  removeHold.t += dt;
  const k = Math.min(1, removeHold.t / REMOVE_TIME);
  ringEl.style.opacity = "1";
  ringEl.querySelector(".fg").style.strokeDashoffset = String(113.1 * (1 - k));
  aimEdge.visible = true; aimEdge.position.set(cell[0], BLOCK_Y, cell[1]);
  aimEdge.material.opacity = 0.5 + 0.5 * k;
  if (k >= 1) {
    removeBlock(cell[0], cell[1]); inv.plank++; sfx.knock(); swing = 1; renderHotbar(); setHeld();
    removeHold.done = true; removeHold.cell = null; ringEl.style.opacity = "0"; aimEdge.visible = false;
  }
}
function endCharge(doThrow) {
  if (hook.state !== "charging") return;
  if (!doThrow) { hook.state = "held"; return; }
  const c = Math.max(0.15, hook.charge);
  camera.updateMatrixWorld(true);
  tip.getWorldPosition(hook.pos);
  const tg = target ?? findTarget();
  if (tg) {
    const dist = Math.hypot(tg.x - hook.pos.x, tg.z - hook.pos.z);
    const T = THREE.MathUtils.clamp(0.45 + dist * 0.035, 0.5, 1.5);
    const drift = tg.slow ? 0.25 : 1;
    const tx = tg.x + CURRENT.x * T * drift, tz = tg.z + CURRENT.z * T * drift;
    hook.vel.set((tx - hook.pos.x) / T, (0 - hook.pos.y) / T + 6 * T, (tz - hook.pos.z) / T);
    hook.aimed = tg;
  } else {
    const pitch = Math.min(1.2, P.pitch + 0.4);
    const dir = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(P.yaw) * Math.cos(pitch));
    hook.vel.copy(dir).multiplyScalar(6 + 14 * c);
    hook.aimed = null;
  }
  hook.state = "flying"; hook.carry = []; hook.fish = false; hook.biteT = Infinity; hookFish.visible = false;
  hookObj.visible = true; ropeMesh.visible = true;
  sfx.whoosh(c); swing = 1;
  setHeld();
}

// ---------- survival ----------
let dead = null, hurtK = 0, warnT = 0, beatT = 0;
function damage(n) {
  if (dead) return;
  G.stats.hp -= n; hurtK = 1; shakeK = Math.max(shakeK, 0.6); sfx.hurt();
  renderStats();
}
function updateStats(dt) {
  const s = G.stats;
  s.food = Math.max(0, s.food - dt * FOOD_RATE);
  s.water = Math.max(0, s.water - dt * WATER_RATE * (P.inWater ? 0.6 : 1));
  if (s.food <= 0) s.hp -= dt * 1.0;
  if (s.water <= 0) s.hp -= dt * 1.3;
  if (s.food > 40 && s.water > 40 && s.hp < 100) s.hp = Math.min(100, s.hp + dt * 0.5);
  warnT -= dt;
  if (warnT <= 0) {
    if (s.water < 20) { toast(tr("thirsty"), 2); warnT = 25; }
    else if (s.food < 20) { toast(tr("hungry"), 2); warnT = 25; }
  }
  beatT -= dt;
  if (s.hp < 30 && beatT <= 0) { sfx.heartbeat(); beatT = 1.1; }
  if (s.hp <= 0 && !dead) die();
}
function die() {
  stopSteer(true);
  dead = { t: 0, x: P.pos.x, z: P.pos.z };
  G.count.deaths++;
  endCharge(false); hook.reeling = false; if (ui.panel) closePanel();
  $("death").classList.add("show");
  $("deathTxt").textContent = tr("deathTxt");
  sfx.hurt();
}
function respawn() {
  // everything you carried (not the hook) goes into a barrel near the raft
  const items = {};
  for (const [k, n] of Object.entries(inv)) if (k !== "hook" && n > 0) { items[k] = n; inv[k] = 0; }
  const old = debris.find((d) => d.type === "lost");
  if (old) { for (const [k, n] of Object.entries(old.items)) items[k] = (items[k] || 0) + n; removeDebris(old); }
  if (Object.keys(items).length) {
    let ax = dead.x - raftCenter.x, az = dead.z - raftCenter.z;
    const l = Math.hypot(ax, az);
    if (l < 0.5) { ax = 1; az = 0.3; }
    const dist = raftCenter.half + 3.5, n = Math.hypot(ax, az);
    spawnDebris("lost", raftCenter.x + (ax / n) * dist, raftCenter.z + (az / n) * dist, { items, life: LOST_LIFE, slow: true, special: true });
  }
  P.pos.set(0, bob + RAFT_TOP + 0.05, 0); P.vel.set(0, 0, 0); P.onGround = false; P.inWater = false; P.waterT = 0;
  const s = G.stats; s.hp = 70; s.food = Math.max(s.food, 45); s.water = Math.max(s.water, 45);
  if (shark.state === "hunt" || shark.state === "bite") { shark.hit(); shark.flash = 0; }
  dead = null;
  $("death").classList.remove("show");
  sel = "hook"; setHeld(); renderHotbar(); renderStats(); renderGoals();
  say("diary", Object.keys(items).length ? "dRespawn" : "dRespawnEmpty");
  saveGame();
}

// ---------- weather ----------
function updateRain(dt) {
  const r = G.rain;
  if (G.time >= r.next && r.until < G.time) {
    r.until = G.time + 40 + Math.random() * 20; r.next = r.until + 150 + Math.random() * 110;
    if (!G.flags.rain1) { G.flags.rain1 = true; say("diary", "dRain"); } else toast(tr("rainStarts"), 2);
  }
  const want = Math.max(G.time < r.until ? 1 : 0, stormK > 0.3 ? 2 * stormK : 0);
  rainK += (want - rainK) * Math.min(1, dt / 4);
  r.k = rainK;
  setRain(Math.min(1.8, rainK));
  rainMesh.userData.update(dt, camera.position, rainK);
  for (const o of objs.values()) if (o.type === "catcher") { if (rainK > 0.3) o.data.water = Math.min(4, o.data.water + (dt / 9) * rainK); setCatcherLevel(o.mesh, o.data.water / 4); }
}

// ---------- chapter 2: rig, HUD (compass, wind, map, pet) ----------
function updateRig(dt) {
  const c2 = G.ch2, w = c2.wind, sail = objOf("sail"), rudder = objOf("rudder");
  const rel = angDiff(Fr.h, w.yaw), fill = Math.max(0, Math.cos(rel)) * 0.7 + 0.3;
  if (sail) {
    const billow = Math.min(1, fill * w.s) * (0.85 + 0.15 * Math.sin(t * 2.3)) * (1 + stormK * 0.2 * Math.sin(t * 11));
    setSailShape(sail.mesh, c2.level, billow, THREE.MathUtils.clamp(rel * 0.45, -0.8, 0.8), w.yaw - Fr.h, t);
    sail.mesh.rotation.z = Math.sin(t * 1.3) * 0.02 * (1 + stormK * 3); sail.mesh.rotation.x = Math.sin(t * 1.1 + 1) * 0.015 * (1 + stormK * 3);
  }
  if (rudder) rudder.mesh.userData.pivot.rotation.y = -steerIn.turn * 0.45;
  // stepping onto the island's sand also ends the chapter
  if (P.onLand && !G.flags.chapter2Done) { const pw = toWorld(P.pos.x, P.pos.z, _wv); if (landKindW(pw.x, pw.z) === "island") reachIsland(); }
}
const hud2 = { marks: null, mapOpen: false };
const CARD_DIRS = [["cN", 0], ["cE", 90], ["cS", 180], ["cW", 270]];
function buildCompass() {
  const strip = $("compass").querySelector(".strip");
  strip.replaceChildren();
  hud2.marks = [];
  for (let d = 0; d < 360; d += 15) {
    const c = CARD_DIRS.find((x) => x[1] === d);
    const m = el("span", c ? "card" : d % 45 ? "tick" : "tick big", c ? tr(c[0]) : "");
    m.dataset.deg = String(d); strip.appendChild(m); hud2.marks.push(m);
  }
  const isle = el("span", "isle"); isle.append(img("map")); strip.appendChild(isle); hud2.isle = isle;
}
function updateHud2(dt) {
  const c2 = G.ch2;
  setWind(c2 ? 0.2 + (c2.v / VMAX) * 0.6 + stormK * 1.7 : 0);
  if (!c2) return;
  if (!hud2.marks) buildCompass();
  // compass: bearings clockwise from north (-z); your view yaw in the world is P.yaw + Fr.h
  const view = P.yaw + Fr.h, W = $("compass").clientWidth || 360, ppr = W / 2.2;
  const place = (m, yawW) => { const d = angDiff(view, yawW), x = W / 2 - d * ppr; m.style.transform = `translateX(${x.toFixed(1)}px)`; m.style.opacity = Math.abs(d) < 1.05 ? "1" : "0"; };
  for (const m of hud2.marks) place(m, -(+m.dataset.deg) * Math.PI / 180);
  place(hud2.isle, Math.atan2(-(ISLE_W.x - Fr.x), -(ISLE_W.z - Fr.z)));
  // wind arrow: up = blowing the way you look
  const w = c2.wind, wa = $("windbox");
  wa.querySelector(".arrow").style.transform = `rotate(${(-(w.yaw - view) * 180 / Math.PI).toFixed(1)}deg)`;
  const kn = Math.round(c2.v * 1.94 * 10) / 10;
  const lbl = kn > 0.05 ? `${tr("wind")} · ${tr("speed")} ${tr("knots", { v: kn.toFixed(1) })}` : tr("wind");
  const lab = wa.querySelector(".lbl"); if (lab.textContent !== lbl) lab.textContent = lbl;
  wa.querySelector(".fill").style.width = `${Math.round(Math.min(1, w.s / 1.6) * 100)}%`;
  wa.classList.toggle("sailing", !!P_steer || c2.v > 0.3);
  // the pet's food bar
  const pb = $("bar_pet");
  const on = c2.pet.state === "raft";
  pb.style.display = on ? "" : "none";
  if (on) {
    if (pb.dataset.kind !== c2.pet.kind) { pb.dataset.kind = c2.pet.kind; pb.querySelector("img").src = iconURL(c2.pet.kind); }
    pb.querySelector(".track i").style.width = `${Math.round(c2.pet.food)}%`;
    pb.classList.toggle("low", c2.pet.food < 30);
  }
  if (hud2.mapOpen) renderMap();
}
function renderMap() {
  const c2 = G.ch2, pois = [];
  for (const w of c2.wrecks) if (c2.seen["w" + w.kind]) pois.push({ kind: "wreck", x: w.x, z: w.z });
  if (c2.bank && c2.seen.bank) pois.push({ kind: "bank", x: c2.bank.x, z: c2.bank.z });
  if (c2.door && c2.seen.door && c2.pet.state !== "raft") pois.push({ kind: "door", x: c2.door.x, z: c2.door.z });
  drawMap($("mapc"), { tr, isle: { x: ISLE_W.x, z: ISLE_W.z, yaw: ISLE_YAW }, landAt: islandLandAt, half: ISLE_HALF, pos: { x: Fr.x, z: Fr.z, h: Fr.h }, trail: c2.trail, campL: CAMP_L, pois, t });
}
function toggleMap(on = !hud2.mapOpen) {
  if (!G.ch2) return;
  hud2.mapOpen = on;
  $("mapbox").classList.toggle("open", on);
  if (on) { fillKeys($("mapbox").querySelector(".foot"), raw("mapClose")); renderMap(); }
  sfx.pop();
}

// ---------- story ----------
function updateStory(dt) {
  const f = G.flags, ph = phaseAbs();
  if (G.chapter === 2) {
    if (!f.night3 && ph >= 2.74) { f.night3 = true; say("diary", "dNight3"); }
    return;
  }
  if (f.radio && !f.fin && G.time > (f.radioAt || 0) + 14) { f.fin = true; say("diary", "dFin"); }
  if (!f.dusk1 && ph >= 0.6) { f.dusk1 = true; say("diary", "dDusk"); }
  if (!f.night1 && ph >= 0.74) { f.night1 = true; say("diary", "dNight"); }
  if (!f.morning2 && ph >= 1.04) { f.morning2 = true; say("radio", "rMorning"); say("diary", "dMorning"); }
  if (!G.goals.survive && ph >= SURVIVE_PHASE) { checkGoals(); say("diary", "dSurvived"); }
  // the end crate comes once two days are survived and every other goal is done
  if (G.goals.survive && GOALS.every((g) => G.goals[g]) && !f.sailOut && !f.chapterDone) {
    f.sailOut = true;
    const a = Math.atan2(-0.3, -1);
    spawnDebris("sail", raftCenter.x + Math.cos(a) * 16, raftCenter.z + Math.sin(a) * 16, { special: true, slow: true });
    sfx.goal(); say("diary", "dSail"); renderGoals();
  }
  if (f.sailOut && !f.chapterDone && !debris.some((d) => d.type === "sail") && !hook.carry.some((d) => d.type === "sail")) {
    spawnDebris("sail", raftCenter.x - 14, raftCenter.z - 4, { special: true, slow: true });
  }
  // the shark shows its fin early on: a first warning
  if (f.radio && !f.sharkSeen && G.time > (f.radioAt || 0) + 6) { f.sharkSeen = true; sfx.sharkPulse(2); }
}

// ---------- cards: chapter complete, the pet choice ----------
const card = { open: false, kind: null, keys: null };
function closeCard() {
  card.open = false; card.kind = null; card.keys = null; $("card").classList.remove("show", "choice");
  overlay.classList.toggle("hidden", locked); if (!locked && started) lockPointer();
}
function showCard(kind, parts, keys) {
  card.open = true; card.kind = kind; card.keys = keys || null;
  toastT = 0; $("toast").classList.remove("show");
  const c = $("card");
  c.querySelector(".inner").replaceChildren(...parts);
  c.classList.toggle("choice", kind === "choice");
  c.classList.add("show");
  if (locked && !DEBUG) document.exitPointerLock?.();
}
function statList(stats) {
  const ul = el("ul", "stats");
  for (const [a, b] of stats) { const li = el("li"); li.append(el("span", "", a), el("b", "", b)); ul.appendChild(li); }
  return ul;
}
function completeChapter() {
  G.flags.chapterDone = true;
  $("radio").classList.remove("show"); msgQ.length = 0; msg = null;
  sfx.jingle();
  const stats = [[tr("stDays"), String(Math.min(dayNum(), 9))], [tr("stRaft"), String(cells.size)], [tr("stFish"), String(G.count.fish)], [tr("stScared"), String(G.count.scared)], [tr("stDeaths"), String(G.count.deaths)]];
  const teaser = el("div", "teaser"); teaser.append(el("b", "", tr("teaserHead")), el("p", "", tr("teaserTxt")));
  const go = el("button", "btn", tr("cardGo")); go.id = "cardGo";
  const neu = el("button", "btn ghost", tr("newGame"));
  go.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); startChapter2(true); });
  neu.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); newGame(true); });
  const btns = el("div", "btns"); btns.append(go, neu);
  showCard("ch1", [el("small", "", tr("cardKicker")), el("h1", "", tr("cardTitle")), el("p", "lead", tr("cardLead")), statList(stats), teaser, btns]);
  saveGame();
}
function completeChapter2() {
  if (G.flags.chapter2Done) return;
  G.flags.chapter2Done = true; G.goals.island = true;
  stopSteer(true);
  $("radio").classList.remove("show"); msgQ.length = 0; msg = null;
  sfx.jingle();
  const c2 = G.ch2, kind = c2.pet.state === "raft" ? c2.pet.kind : null;
  const stats = [[tr("stDays"), String(Math.min(dayNum(), 9))], [tr("stDist"), String(Math.round(c2.dist))], [tr("stFish"), String(G.count.fish)],
    [tr("stCrew"), kind ? tr(kind === "dog" ? "crewDog" : "crewCat") : tr("crewNone")], [tr("stDeaths"), String(G.count.deaths)]];
  const teaser = el("div", "teaser"); teaser.append(el("b", "", tr("teaserHead2")), el("p", "", tr("teaserTxt2")));
  const go = el("button", "btn", tr("cardGo2")); go.id = "cardGo";
  const neu = el("button", "btn ghost", tr("newGame"));
  go.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); });
  neu.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); newGame(true); });
  const btns = el("div", "btns"); btns.append(go, neu);
  showCard("ch2", [el("small", "", tr("cardKicker")), el("h1", "", tr("cardTitle2")), el("p", "lead", tr("cardLead2")), statList(stats), teaser, btns]);
  renderGoals(); saveGame();
}
function reachIsland() { if (!G.flags.chapter2Done) completeChapter2(); }
// the pet choice: a dog or a cat on the door
let choiceSel = 0;
function openChoice() {
  choiceSel = 0;
  const opts = [["dog", "choiceDog"], ["cat", "choiceCat"]];
  const row = el("div", "choices");
  const btns = opts.map(([k, label], i) => {
    const b = el("button", "pick" + (i === choiceSel ? " sel" : "")); b.dataset.kind = k;
    const ic = img(k); b.append(ic, el("b", "", tr(label)), el("kbd", "", String(i + 1)));
    b.addEventListener("click", (e) => { e.stopPropagation(); chooseChoice(k); });
    row.appendChild(b); return b;
  });
  const mark = () => btns.forEach((b, i) => b.classList.toggle("sel", i === choiceSel));
  const foot = el("p", "foot"); fillKeys(foot, raw("choiceKeys"));
  const move = (d) => { choiceSel = (choiceSel + d + 2) % 2; mark(); };
  showCard("choice", [el("small", "", tr("choiceKicker")), el("h1", "", tr("choiceTitle")), el("p", "lead", tr("choiceLead")), row, foot], {
    Digit1: () => chooseChoice("dog"), Digit2: () => chooseChoice("cat"), Numpad1: () => chooseChoice("dog"), Numpad2: () => chooseChoice("cat"),
    ArrowLeft: () => move(-1), ArrowRight: () => move(1), KeyA: () => move(-1), KeyD: () => move(1), KeyQ: () => move(-1), KeyE: () => move(1),
    Enter: () => chooseChoice(opts[choiceSel][0]), Space: () => chooseChoice(opts[choiceSel][0]), KeyF: () => chooseChoice(opts[choiceSel][0]),
  });
  sfx.pop();
}

// ---------- chapter 2 start ----------
function startChapter2(withIntro) {
  G.chapter = 2;
  G.ch2 = freshCh2();
  Fr = G.ch2.frame; applyFrame();
  G.flags.map = true;
  if (!inv.cloth) inv.cloth = 1;
  G.time = Math.max(G.time, (CH2_PHASE - START_PHASE) * DAY);
  G.rain.until = -1; G.rain.next = G.time + 200; rainK = 0;
  for (const d of [...debris]) if (d.type !== "lost") removeDebris(d);
  tail.visible = false;
  for (const g of ["sail", "rudder", "pet", "storm", "island"]) G.goals[g] = false;
  ensureIsland();
  document.body.classList.add("ch2");
  setHeld(); renderHotbar(); renderGoals(); renderStats(); applyLook();
  const after = () => { say("diary", "dCh2Start"); say("radio", "rCh2"); say("diary", "dMapLook"); };
  if (withIntro) startIntro(["intro2_1", "intro2_2", "intro2_3"], after); else after();
  saveGame();
}

// ---------- update ----------
function updatePlayer(dt, prevBob) {
  if (P.onGround && !P.onLand) P.pos.y += bob - prevBob;
  if (P_steer) { // at the tiller: you stand on the rudder block, the keys steer the raft
    P.pos.x = P_steer.x; P.pos.z = P_steer.z + 0.08; P.pos.y = bob + RAFT_TOP; P.vel.set(0, 0, 0); P.onGround = true; P.inWater = false; P.onLand = false;
    if (!objs.has(key(P_steer.x, P_steer.z))) stopSteer(true);
    return;
  }
  const frozen = ui.panel || dead;
  const f = frozen ? 0 : (down("KeyW", "ArrowUp") ? 1 : 0) - (down("KeyS", "ArrowDown") ? 1 : 0);
  const s = frozen ? 0 : (down("KeyD", "ArrowRight") ? 1 : 0) - (down("KeyA", "ArrowLeft") ? 1 : 0);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const wx = fx * f + Math.cos(P.yaw) * s, wz = fz * f - Math.sin(P.yaw) * s;
  const len = Math.hypot(wx, wz) || 1;
  const water = waveH(P.pos.x, P.pos.z, t);
  P.inWater = !P.onGround && P.pos.y < water - 0.35;
  P.waterT = P.inWater ? P.waterT + dt : 0;
  const speed = P.inWater ? 2.3 : 3.9;
  const accel = P.onGround ? 14 : P.inWater ? 5 : 4;
  P.vel.x += ((wx / len) * speed * (f || s ? 1 : 0) - P.vel.x) * Math.min(1, accel * dt);
  P.vel.z += ((wz / len) * speed * (f || s ? 1 : 0) - P.vel.z) * Math.min(1, accel * dt);
  const jump = !frozen && down("Space");
  if (P.inWater) {
    const tgt = water - 1.3;
    P.vel.y += (tgt - P.pos.y) * 9 * dt - P.vel.y * 2.5 * dt;
    if (jump) P.vel.y += 9 * dt;
  } else {
    P.vel.y -= 20 * dt;
    if (P.onGround && jump) { P.vel.y = 6.4; P.onGround = false; }
  }
  if (P.wall && (f > 0 || jump) && !P.onGround && P.pos.y < bob + RAFT_TOP + 0.05 && P.pos.y > bob + RAFT_TOP - 2.4) P.vel.y = 4.2;
  const wasAbove = P.pos.y > water - 0.2;
  P.wall = false;
  // walking: small ledges (sand steps, raft <-> sandbank) are stepped up automatically
  const stepTo = (x, z) => {
    const c = collides(x, P.pos.y, z);
    if (c === null) return true;
    if (P.onGround && c - P.pos.y < 0.52 && c - P.pos.y > 0 && collides(x, c + 0.001, z) === null) { P.pos.y = c; return true; }
    return false;
  };
  const nx = P.pos.x + P.vel.x * dt;
  if (stepTo(nx, P.pos.z)) P.pos.x = nx; else { P.vel.x = 0; P.wall = true; }
  const nz = P.pos.z + P.vel.z * dt;
  if (stepTo(P.pos.x, nz)) P.pos.z = nz; else { P.vel.z = 0; P.wall = true; }
  const ny = P.pos.y + P.vel.y * dt;
  const top = collides(P.pos.x, ny, P.pos.z);
  if (top === null) { P.pos.y = ny; P.onGround = false; }
  else if (P.vel.y <= 0 && P.pos.y >= top - 0.45) { P.pos.y = top; P.vel.y = 0; P.onGround = true; }
  else { P.vel.y = Math.min(0, P.vel.y); }
  if (P.onGround && collides(P.pos.x, P.pos.y + 0.001, P.pos.z) !== null) P.pos.y = collides(P.pos.x, P.pos.y, P.pos.z);
  if (P.onGround && collides(P.pos.x, P.pos.y - 0.06, P.pos.z) === null) P.onGround = false;
  if (P.onGround) P.onLand = groundKind === "land";
  if (P.inWater) P.onLand = false;
  if (wasAbove && P.pos.y < water - 0.2 && P.vel.y < -2) {
    sfx.splash(1.2); splashAt(P.pos.x, P.pos.z, 14, 3);
    toast(shark.state === "flee" ? tr("splashSafe") : tr("splashShark"), 2.4);
    if (shark.state !== "flee") sfx.sharkPulse(3);
  }
  const moving = (f || s) && (P.onGround || P.inWater);
  if (moving) { P.walkT += dt * (P.inWater ? 5 : 9); P.stepT -= dt; if (P.stepT <= 0 && P.onGround) { sfx.step(); P.stepT = 0.42; } }
  if (!P.onLand) { P.pos.x = THREE.MathUtils.clamp(P.pos.x, -60, 60); P.pos.z = THREE.MathUtils.clamp(P.pos.z, -60, 60); }
}

let reelSnd = 0;
function updateHook(dt) {
  const tipW = new THREE.Vector3();
  camera.updateMatrixWorld(true);
  if (hook.state === "water" && (btn.l || btn.r) && sel === "hook") hook.reeling = true;
  (G.flags.rod && sel === "hook" ? rodTip : tip).getWorldPosition(tipW);
  if (hook.state === "charging") hook.charge = Math.min(1, hook.charge + dt / 1.1);
  if (hook.state === "flying") {
    hook.vel.y -= 12 * dt;
    hook.pos.addScaledVector(hook.vel, dt);
    const w = waveH(hook.pos.x, hook.pos.z, t);
    const onRaft = cells.has(key(Math.round(hook.pos.x), Math.round(hook.pos.z))) && hook.pos.y < bob + RAFT_TOP + 0.05;
    if (hook.pos.y < w || onRaft) {
      hook.state = "water";
      if (!onRaft) { sfx.splash(0.7); splashAt(hook.pos.x, hook.pos.z, 6, 1.4); } else sfx.knock();
      // open water: a fish may bite if you wait
      const far = !onRaft && rectGap(hook.pos.x, hook.pos.z) > 2.2;
      const rodK = G.flags.rod; // the fishing rod: a bite every cast, and sooner
      hook.biteT = far && (cfg.alwaysBite || rodK || Math.random() < 0.7) ? (cfg.alwaysBite ? 1.2 : rodK ? 1 + Math.random() * 1.6 : 2 + Math.random() * 3.5) : Infinity;
    }
    hookObj.rotation.set(-Math.atan2(hook.vel.y, Math.hypot(hook.vel.x, hook.vel.z)), Math.atan2(hook.vel.x, hook.vel.z), 0);
  }
  if (hook.state === "water") {
    const w = waveH(hook.pos.x, hook.pos.z, t);
    hook.pos.y = w + 0.02;
    if (hook.carry.length || hook.reeling) hook.biteT = hook.fish ? hook.biteT : Infinity;
    if (!hook.fish && hook.biteT < Infinity) {
      hook.biteT -= dt;
      if (hook.biteT < 1.0) hook.pos.y -= Math.max(0, Math.sin(hook.biteT * 18)) * 0.12; // nibbles
      if (hook.biteT <= 0) { hook.fish = true; hookFish.visible = true; sfx.splash(0.6); sfx.pop(); splashAt(hook.pos.x, hook.pos.z, 8, 1.6); toast(tr("fishBite"), 2); }
    }
    if (hook.reeling) {
      _v.set(P.pos.x - hook.pos.x, 0, P.pos.z - hook.pos.z);
      const d = _v.length();
      hook.pos.addScaledVector(_v.normalize(), Math.min(d, (G.flags.rod ? 9 : 6.5) * dt));
      reelSnd -= dt; if (reelSnd <= 0) { sfx.reel(); reelSnd = 0.14; }
    } else hook.pos.addScaledVector(CURRENT, dt * 0.4 * currentK());
    if (Math.hypot(hook.pos.x - P.pos.x, hook.pos.z - P.pos.z) > 42) hook.reeling = true; // the line runs out: it reels itself in
    hookObj.rotation.set(0.3 * Math.sin(t * 2), hookObj.rotation.y, 0.2 * Math.sin(t * 1.6));
    if (hook.fish) hookFish.rotation.y = Math.sin(t * 14) * 0.5;
    if (!hook.fish) for (const d of debris) if (!d.caught && Math.hypot(d.x - hook.pos.x, d.z - hook.pos.z) < CATCH_R * (d.type === "sail" || d.type === "wreck" ? 1.3 : 1)) {
      d.caught = true; d.off.set(d.x - hook.pos.x, 0, d.z - hook.pos.z).multiplyScalar(0.5); hook.carry.push(d); sfx.pop();
    }
    const onRaft = cells.has(key(Math.round(hook.pos.x), Math.round(hook.pos.z)));
    if (Math.hypot(P.pos.x - hook.pos.x, P.pos.z - hook.pos.z) < 1.4 || (onRaft && hook.reeling)) collectHook();
  }
  for (const d of hook.carry) { d.x = hook.pos.x + d.off.x; d.z = hook.pos.z + d.off.z; }
  hookObj.position.copy(hook.pos);
  if (hook.state === "flying" || hook.state === "water") {
    const dist = tipW.distanceTo(hook.pos);
    const sag = hook.state === "flying" ? 0.05 * dist : hook.reeling ? 0.02 * dist : 0.12 * dist;
    updateRope(tipW, hook.pos, sag);
  }
}
function rectGap(x, z) {
  const dx = Math.max(raftRect.minX - x, 0, x - raftRect.maxX), dz = Math.max(raftRect.minZ - z, 0, z - raftRect.maxZ);
  return Math.hypot(dx, dz);
}
const GIVES = { plank: { plank: 1 }, leaf: { leaf: 1 }, scrap: { scrap: 1 } };
function collectHook() {
  const got = {};
  let chapter = false;
  const add = (o) => { for (const [k, n] of Object.entries(o)) got[k] = (got[k] || 0) + n; };
  for (const d of hook.carry) {
    removeDebris(d);
    G.count.caught++;
    if (d.type === "barrel") add(barrelLoot());
    else if (d.type === "crate") { add({ plank: 2, rope: 1, bottle: 1 }); if (!G.flags.radio) storyRadio(); }
    else if (d.type === "lost") { add(d.items); say("diary", "dGotBarrel"); }
    else if (d.type === "sail") chapter = true;
    else if (d.type === "wreck") {
      const w = G.ch2?.wrecks.find((x) => x.kind === d.loot); if (w) w.looted = true;
      if (d.loot === "A") { add({ nails: 6, scrap: 2, plank: 2, rope: 1 }); if (!G.flags.rod) { G.flags.rod = true; setTimeout(() => { toast(tr("gotRod"), 2.8); say("diary", "dRod"); }, 900); } }
      else add({ nails: 4, plank: 3, rope: 2, scrap: 2, bottle: 1 });
    }
    else if (d.type === "obj") { add({ [d.objType]: 1 }); if (d.objType === "chest" && d.objData?.items) add(d.objData.items); }
    else add(GIVES[d.type]);
  }
  if (hook.fish) { add({ fish: 1 }); G.count.fish++; }
  if (Object.keys(got).length) { sfx.pop(); setTimeout(() => sfx.pop(), 90); give(got); }
  hook.carry = []; hook.state = "held"; hook.reeling = false; hook.fish = false; hook.biteT = Infinity; hookFish.visible = false;
  hookObj.visible = false; ropeMesh.visible = false;
  setHeld(); renderHotbar(); renderGoals();
  if (chapter) { say("diary", "dMap"); completeChapter(); }
  saveSoon();
}
function storyRadio() {
  G.flags.radio = true; G.flags.radioAt = G.time;
  say("radio", "rCrash"); say("diary", "dGoal");
  renderGoals();
}

const currentK = () => (G.chapter === 2 ? 0.06 : 1); // chapter 2: the current has died down
const TYPES2 = ["plank", "plank", "plank", "leaf", "leaf", "scrap", "barrel"];
function updateDebris(dt) {
  spawnT -= dt;
  const free = debris.filter((d) => !d.caught && !d.special).length;
  if (G.chapter === 2) {
    // before the raft can sail, a few pieces still float around (so the sail and rudder can always be made);
    // while sailing, a straggler now and then shows up ahead
    const rigged = objOf("sail") && objOf("rudder");
    if (spawnT <= 0 && !rigged && free < 7) {
      const a = Math.random() * Math.PI * 2, r = 13 + Math.random() * 9;
      spawnDebris(TYPES2[Math.floor(Math.random() * TYPES2.length)], raftCenter.x + Math.cos(a) * r, raftCenter.z + Math.sin(a) * r); spawnT = 5 + Math.random() * 3;
    } else if (spawnT <= 0 && rigged && G.ch2.v > 1 && free < 4) {
      spawnDebris(TYPES2[Math.floor(Math.random() * TYPES2.length)], raftCenter.x + (Math.random() - 0.5) * 24, raftCenter.z - 45 - Math.random() * 15); spawnT = 18 + Math.random() * 14;
    } else if (spawnT <= 0) spawnT = 3;
  } else if (spawnT <= 0 && free < 11 && G.flags.radio) { spawnDebris(TYPES[Math.floor(Math.random() * TYPES.length)], -38 - Math.random() * 6, -16 + Math.random() * 26); spawnT = 2.6 + Math.random() * 2.2; }
  beacon.visible = false;
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    const k = (d.slow ? 0.22 : 1) * currentK();
    if (!d.caught) { d.x += CURRENT.x * dt * k; d.z += CURRENT.z * dt * k + Math.sin(t * 0.3 + d.yaw) * 0.05 * dt; d.yaw += d.spin * dt; }
    if (!d.caught && d.x > raftRect.minX - 0.6 && d.x < raftRect.maxX + 0.6 && d.z > raftRect.minZ - 0.6 && d.z < raftRect.maxZ + 0.6)
      d.z += (d.z < (raftRect.minZ + raftRect.maxZ) / 2 ? -1 : 1) * 1.2 * dt;
    const h = waveH(d.x, d.z, t);
    const hx = waveH(d.x + 0.5, d.z, t) - waveH(d.x - 0.5, d.z, t), hz = waveH(d.x, d.z + 0.5, t) - waveH(d.x, d.z - 0.5, t);
    let sink = d.sink;
    if (d.type === "lost" && !d.caught) { d.life -= dt; if (d.life < 20) sink += (20 - d.life) * 0.05; if (d.life <= 0) { removeDebris(d); toast(tr("barrelSank"), 2.4); continue; } }
    d.mesh.position.set(d.x, h - sink, d.z);
    if (d.type === "leaf") d.mesh.rotation.set(-Math.PI / 2 + hz * 0.6, 0, d.yaw);
    else d.mesh.rotation.set(hz * 0.8, d.yaw, -hx * 0.8);
    if (d.special && !d.caught && !beacon.visible && d !== target) { beacon.visible = true; beacon.position.set(d.x, h + 2.2 + Math.sin(t * 3) * 0.2, d.z); beacon.rotation.y = t * 2; }
    if (G.chapter === 2 ? !d.special && Math.hypot(d.x, d.z) > 160 : d.x > 45) removeDebris(d);
  }
  // the tail slowly goes under
  if (tail.visible) {
    tailState.age += dt; tailState.x += 0.12 * dt;
    const y = -0.6 - Math.max(0, tailState.age - 40) * 0.05;
    tail.position.set(tailState.x, waveH(tailState.x, tailState.z, t) * 0.5 + y, tailState.z);
    tail.rotation.set(0.1 + Math.sin(t * 0.5) * 0.03, 0.98, 0.32 + Math.sin(t * 0.4) * 0.02); // broadside to the raft, leaning over
    if (y < -6) tail.visible = false;
  }
}

// hint under the crosshair: what F / a click does right now
let hintTxt = "";
function setHint() {
  let h = "";
  const o = aim.obj ? objAction(aim.obj, sel) : null;
  const pa = !o ? petAction() : null;
  if (dead || !started) h = "";
  else if (P_steer) h = objOf("sail") ? raw("hSteer") : raw("hSteerNoSail");
  else if ((shark.state === "bite" || shark.state === "hunt") && sel !== "spear" && sel !== "knife" && hook.state === "held") h = inv.spear || inv.knife ? raw("hSwitchWeapon") : raw("hNoWeapon");
  else if (o && hook.state === "held") h = o.run ? raw("clickDo", { a: o.label }) : o.label;
  else if (pa && hook.state === "held") h = raw("clickDo", { a: pa.label });
  else if (sel === "hook") {
    const nm = target ? raw("the_" + (target.type === "obj" ? "obj_" + target.objType : target.type)) : "";
    if (hook.state === "charging") h = target ? raw("hReleaseTo", { x: nm }) : raw("hRelease");
    else if (hook.state === "held") h = target ? raw("hHookTo", { x: nm }) : G.count.caught < 3 ? raw("hAim") : "";
    else if (hook.state === "flying") h = "";
    else if (hook.fish) h = raw("hFishOn");
    else if (hook.reeling) h = hook.carry.length ? raw("hReeling", { n: hook.carry.length }) : raw("hReelingEmpty");
    else if (hook.biteT < Infinity) h = raw("hWait");
    else h = hook.carry.length ? raw("hGotSome") : raw("hReel");
  } else if (sel === "plank") {
    if (btn.r && removeHold.cell) h = raw("hRemoving");
    else if (aim.place) h = G.flags.built ? "" : raw("hPlace");
    else h = raw("hLookPlus");
  } else if (OBJ_TYPES.has(sel)) h = aim.place ? (sel === "rudder" ? raw("hPlaceRudder") : raw("hPlaceObj", { x: name(sel) })) : sel === "rudder" ? raw("hLookBack") : raw("hLookCell");
  else if (sel === "coconut") h = raw("hEatCoco");
  else if (sel === "nails") h = raw("hNails");
  else if (sel === "spear" || sel === "knife") h = sharkNear() ? raw("hStabShark") : fishNear() ? raw("hStabFish") : "";
  else if (sel === "fish") h = raw("hEatRaw");
  else if (sel === "cooked") h = raw("hEat");
  else if (sel === "cupWater" || sel === "bottle") h = raw("hDrink");
  else if (sel === "cup") h = raw("cupHint");
  if (h !== hintTxt) { hintTxt = h; fillKeys($("reelhint"), h); }
  $("reelhint").style.opacity = h ? "1" : "0";
}
function sharkNear() { return shark.state !== "flee" && shark.head(_h).distanceTo(camera.position) < (sel === "spear" ? 5.3 : 3.3); }
function fishNear() { camera.getWorldDirection(_fw); return fishes.some((f) => f.away <= 0 && _mp.set(f.x, f.y, f.z).sub(camera.position).length() < 5 && _fw.angleTo(_mp) < 0.4); }

// an arrow at the screen edge points to the shark while it attacks
function updateSharkArrow() {
  const a = $("sharkarrow");
  const on = started && (shark.state === "approach" || shark.state === "bite" || shark.state === "hunt");
  if (!on) { a.style.opacity = "0"; return; }
  const v = shark.head(_h).clone().project(camera);
  const onScreen = v.z < 1 && Math.abs(v.x) < 0.85 && Math.abs(v.y) < 0.85;
  const dx = shark.pos.x - P.pos.x, dz = shark.pos.z - P.pos.z;
  const ang = Math.atan2(dx, dz) - Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw));
  a.style.opacity = onScreen ? "0" : "1";
  const r = Math.min(innerWidth, innerHeight) * 0.3;
  a.style.transform = `translate(${-Math.sin(ang) * r}px, ${-Math.cos(ang) * r}px) rotate(${-ang}rad)`;
}

// ---------- main loop ----------
let last = performance.now();
const tmp = new THREE.Vector3();
const intro = { on: false, t: 0 };
function loop(now) {
  let rem = Math.min(DEBUG ? 0.3 : 0.1, (now - last) / 1000); last = now;
  if (MANUAL) { requestAnimationFrame(loop); return; }
  if (intro.on) updateIntro();
  const running = started && (locked || DEBUG) && !card.open && !(intro.on && intro.t < 6.4);
  if (running) while (rem > 1e-4) { const d = Math.min(rem, 1 / 30); step(d); rem -= d; }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
let saveT = 0, saveSoonT = -1;
function step(dt) {
  t += dt;
  if (!dead && !card.open) G.time += dt;
  sharkCtx.t = t;
  if (G.ch2) { updateStorm(dt); updateSail(dt); }
  applyLook();
  const prevBob = bob;
  bob = waveH(0, 0, t) * 0.9;
  raft.position.y = bob;
  raft.rotation.z = (waveH(1.5, 0, t) - waveH(-1.5, 0, t)) * 0.12;
  raft.rotation.x = -(waveH(0, 1.5, t) - waveH(0, -1.5, t)) * 0.12;
  updatePlayer(dt, prevBob);
  if (settings.smooth) { const k = 1 - Math.exp(-dt * 24); P.yaw += (lookTarget.yaw - P.yaw) * k; P.pitch += (lookTarget.pitch - P.pitch) * k; }
  else { P.yaw = lookTarget.yaw; P.pitch = lookTarget.pitch; }
  shakeK = Math.max(0, shakeK - dt * 1.6);
  const sh = shakeK * shakeK * 0.08;
  camera.position.set(P.pos.x + (Math.random() - 0.5) * sh, P.pos.y + EYE + (P.onGround ? Math.sin(P.walkT * 2) * 0.03 : 0) + (Math.random() - 0.5) * sh, P.pos.z);
  camera.rotation.set(P.pitch, P.yaw, raft.rotation.z * 0.5 + Math.sin(t * 0.8) * 0.004);
  // hands
  const charge = hook.state === "charging" ? hook.charge : 0;
  swing = Math.max(0, swing - dt * 4);
  let th = 0;
  if (thrustT > 0) {
    thrustT -= dt; const k = 1 - thrustT / 0.4; th = Math.sin(Math.min(1, k) * Math.PI);
    if (!thrustHit && k > 0.35) { thrustHit = true; resolveThrust(); }
  }
  view.position.set(0.3 + Math.sin(P.walkT) * 0.01, -0.3 + Math.abs(Math.cos(P.walkT)) * 0.01 - charge * 0.04 + Math.sin(t * 1.3) * 0.003 + th * 0.06, -0.5 + charge * 0.12 - swing * 0.1 - th * (sel === "spear" ? 0.75 : 0.35));
  view.rotation.set(charge * 0.6 - swing * 0.5 - th * 0.15, 0.08 - th * 0.08, 0);
  tip.position.set(0.03, 0.16, -0.15);
  view.visible = started && !P_steer; // at the tiller both hands are on the rudder
  updateHook(dt);
  updateDebris(dt);
  updateFish(dt);
  updateParts(dt);
  // the shark: a swimmer is prey once they have been in the water a moment
  sharkCtx.radius = raftCenter.half;
  sharkCtx.swimmer = P.inWater && P.waterT > 0.6 && !dead ? P.pos : null;
  // the shark is bolder at night and in the storm: it comes for the raft sooner and hunts faster
  const night = look.night > 0.5 ? 1 : 0;
  if (shark.state === "circle") shark.biteT -= dt * (0.6 * night + 1.2 * stormK);
  sharkCtx.aggro = 1 + 0.2 * night + 0.25 * stormK;
  shark.update(dt, sharkCtx);
  if (G.ch2) { updatePet(dt); updatePOIs(dt); updateWake(dt); updateRig(dt); updateSmoke(dt); }
  for (const m of cells.values()) {
    const u = m.userData;
    if (u.shake > 0) { u.shake = Math.max(0, u.shake - dt * 2.2); m.position.x = u.cell[0] + (Math.random() - 0.5) * 0.1 * u.shake; m.position.z = u.cell[1] + (Math.random() - 0.5) * 0.1 * u.shake; m.position.y = BLOCK_Y + (Math.random() - 0.5) * 0.06 * u.shake; }
  }
  // objects: fire, cooking, catcher water
  let fire = null;
  for (const o of objs.values()) {
    if (o.type !== "campfire") continue;
    animateCampfire(o.mesh, t, dt, Math.max(look.night, stormK * 0.6));
    fire = fire || o;
    o.data.grill.forEach((g, i) => {
      if (!g) return;
      const wasDone = g.t >= COOK_T[g.kind];
      g.t += dt;
      if (!wasDone && g.t >= COOK_T[g.kind]) {
        grillMesh(o, i); sfx.sizzle(); sfx.pop();
        if (g.kind === "fish") { G.count.cooked++; if (!G.goals.cooked) G.goals.cooked = true; checkGoals(); toast(tr("fishDone"), 2); }
        else toast(tr("cupDone"), 2);
      }
    });
    if (Math.random() < dt * 3 && o.mesh.getWorldPosition(tmp).distanceTo(camera.position) < 8) sfx.crackle();
  }
  if (fire) { fire.mesh.getWorldPosition(fireLight.position); fireLight.position.y += 0.6; fireLight.intensity = (1.2 + look.night * 5) * (0.85 + 0.15 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29)); }
  else fireLight.intensity = 0;
  updateRain(dt);
  // building and aiming
  computeAim();
  const placing = (sel === "plank" || OBJ_TYPES.has(sel)) && inv[sel] > 0;
  showMarkers(placing && !btn.r && !aim.obj);
  ghost.visible = placing && !!aim.place && !btn.r && !aim.obj;
  if (ghost.visible) {
    const top = OBJ_TYPES.has(sel);
    ghost.scale.set(top ? 0.8 : 1, top ? 0.8 : 1, top ? 0.8 : 1);
    ghost.position.set(aim.place[0], top ? RAFT_TOP + 0.4 : BLOCK_Y, aim.place[1]);
    ghostBox.material.opacity = 0.26 + Math.sin(t * 5) * 0.08;
  }
  updateRemove(dt);
  target = findTarget();
  showTarget();
  // survival, story, sky
  if (!dead) updateStats(dt);
  else { dead.t += dt; if (dead.t > 2.8) respawn(); }
  hurtK = Math.max(0, hurtK - dt * 1.5);
  $("hurt").style.opacity = String(Math.max(hurtK, G.stats.hp < 30 ? 0.25 + 0.1 * Math.sin(t * 5) : 0));
  updateStory(dt);
  updateMsg(dt);
  sky.position.copy(camera.position);
  sun.position.copy(camera.position).addScaledVector(look.sunPos, 800); sun.lookAt(camera.position);
  moon.position.copy(camera.position).addScaledVector(look.moonPos, 800); moon.lookAt(camera.position);
  sunLight.position.copy(tmp.set(P.pos.x, 0, P.pos.z)).addScaledVector(look.sunDir, 40);
  sunLight.target.position.set(P.pos.x, 0, P.pos.z);
  // clouds drift with the wind and slide past when you sail (they live in world directions)
  const cv = G.ch2 ? G.ch2.v * 0.35 : 0;
  for (const c of clouds.children) {
    c.position.x += (1.4 + Math.sin(Fr.h) * cv) * dt; c.position.z += Math.cos(Fr.h) * cv * dt;
    if (c.position.x > 420) c.position.x -= 840; if (c.position.x < -420) c.position.x += 840;
    if (c.position.z > 420) c.position.z -= 840; if (c.position.z < -420) c.position.z += 840;
  }
  const ou = ocean.material.uniforms;
  ou.uTime.value = t;
  const under = camera.position.y < waveH(camera.position.x, camera.position.z, t) - 0.02;
  ou.uUnder.value = under ? 1 : 0;
  document.body.classList.toggle("under", under);
  if (under) { scene.fog.near = 0.5; scene.fog.far = 22; scene.fog.color.copy(look.deep).multiplyScalar(1.4); ou.uFogNear.value = 0.5; ou.uFogFar.value = 22; ou.uFogColor.value.copy(scene.fog.color); }
  else { scene.fog.near = look.fogNear; scene.fog.far = look.fogFar; scene.fog.color.copy(look.horizon); ou.uFogNear.value = look.fogNear; ou.uFogFar.value = look.fogFar; ou.uFogColor.value.copy(look.horizon); }
  // HUD
  const cb = $("charge");
  cb.style.opacity = charge > 0 ? "1" : "0";
  cb.firstElementChild.style.width = `${Math.round(charge * 100)}%`;
  setHint();
  updateSharkArrow();
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $("toast").classList.remove("show"); }
  renderStats();
  updateTip(); // every frame (cheap: the DOM is only touched when the text changes)
  if (Math.floor(G.time) !== Math.floor(G.time - dt) && G.flags.radio) {
    const lis = $("goal").children, gl = goalList();
    for (let i = 0; i < gl.length && i < lis.length; i++) { const tx = goalText(gl[i]); if (lis[i].textContent !== tx) lis[i].textContent = tx; }
  }
  updateHud2(dt);
  // autosave
  saveT += dt;
  if (saveSoonT >= 0) { saveSoonT -= dt; if (saveSoonT < 0) saveGame(); }
  if (saveT > 15) saveGame();
}

// ---------- save / load ----------
// Format version 2 (chapter 2). A version-1 save (chapter 1, also under the old key) is migrated when it is read.
function saveSoon() { if (saveSoonT < 0) saveSoonT = 0.5; }
function serialize() {
  const lost = debris.find((d) => d.type === "lost") || hook.carry.find((d) => d.type === "lost");
  const floating = debris.filter((d) => d.type === "obj").map((d) => ({ type: d.objType, data: d.objData, ...toWorld(d.x, d.z, {}) }));
  return {
    v: SAVE_V, chapter: G.chapter, time: G.time, stats: G.stats, inv, flags: G.flags, goals: G.goals, count: G.count, rain: { until: G.rain.until, next: G.rain.next },
    cells: [...cells.values()].map((m) => m.userData.cell),
    objs: [...objs.values()].map((o) => ({ type: o.type, x: o.x, z: o.z, data: o.data })),
    pos: [P.pos.x, P.pos.z], yaw: P.yaw, sel, tail: tail.visible ? tailState : null,
    lost: lost ? { x: lost.x, z: lost.z, items: lost.items, life: lost.life } : null,
    shark: { biteT: shark.biteT },
    ch2: G.ch2 ? { ...G.ch2, frame: { ...Fr }, floating } : null,
  };
}
function saveGame() {
  saveT = 0; saveSoonT = -1;
  if (!started) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize())); } catch {}
}
// v1 -> v2: chapter 1, no chapter-2 state; everything else has the same shape
function migrate(s) {
  if (!s || !Array.isArray(s.cells)) return null;
  if (s.v === 1) return { ...s, v: 2, chapter: 1, ch2: null, migratedFrom: 1 };
  if (s.v === 2) return s;
  return null;
}
function readSave() {
  try {
    let raw0 = localStorage.getItem(SAVE_KEY);
    if (!raw0 && !DEBUG) raw0 = localStorage.getItem(LEGACY_KEY);
    return migrate(JSON.parse(raw0 || "null"));
  } catch { return null; }
}
function clearWorld() {
  for (const m of [...cells.values()]) raft.remove(m);
  cells.clear();
  for (const o of objs.values()) raft.remove(o.mesh, o.hit);
  objs.clear();
  for (const d of [...debris]) removeDebris(d);
  hook.carry = []; hook.state = "held"; hook.reeling = false; hook.fish = false; hook.biteT = Infinity; hookObj.visible = ropeMesh.visible = hookFish.visible = false;
  msgQ.length = 0; msg = null; $("radio").classList.remove("show");
  dead = null; $("death").classList.remove("show");
  if (ui.panel) closePanel();
  card.open = false; card.keys = null; $("card").classList.remove("show", "choice");
  Object.assign(shark, { state: "circle", biteT: 60, flash: 0, target: null, y: -0.55 });
  shark.pos.set(-8, 0, 5);
  for (const f of fishes) f.away = 0;
  rainK = 0;
  intro.on = false; $("intro").classList.remove("show", "fade");
  // chapter 2 things
  P_steer = null; steerIn.turn = 0; P.onLand = false;
  if (PET.mesh && PET.mesh.parent) PET.mesh.parent.remove(PET.mesh);
  PET.mesh = null; PET.jump = null; PET.warned = false; PET.warnT = 0;
  if (bankMesh) { worldRoot.remove(bankMesh); bankMesh = null; }
  if (doorMesh) { worldRoot.remove(doorMesh); doorMesh = null; }
  for (const m of wingMeshes) worldRoot.remove(m);
  wingMeshes.length = 0;
  for (const sl of slides) if (sl.off) raft.remove(sl.mesh);
  slides.length = 0;
  ocean.material.uniforms.uBank.value.set(1e5, 1e5, 4, 3);
  Fr = { x: 0, z: 0, h: 0 }; applyFrame();
  stormK = 0; flash = 0; frame.amp = 1; ocean.material.uniforms.uAmp.value = 1;
  if (island) island.visible = false;
  smoke.visible = false;
  ocean.material.uniforms.uIsleC.value.set(1e5, 1e5);
  if (hud2.mapOpen) toggleMap(false);
  document.body.classList.remove("ch2");
}
function newGame(withIntro) {
  clearWorld();
  G = freshState(); inv = G.inv; sel = "hook";
  addBlock(0, 0);
  P.pos.set(0, RAFT_TOP + bob, 0); P.vel.set(0, 0, 0); lookTarget.yaw = P.yaw = 0.35; lookTarget.pitch = P.pitch = -0.15;
  Object.assign(tailState, { x: 10, z: -15, age: 0 }); tail.visible = true;
  // the radio crate floats right in front of you, more wreckage around
  spawnDebris("crate", -2.2, -6.5, { special: true, slow: true });
  spawnDebris("plank", 4, -8); spawnDebris("scrap", 7, -11); spawnDebris("leaf", -7, -4); spawnDebris("plank", -10, -9);
  spawnDebris("scrap", 12, -6); spawnDebris("leaf", 3, 6); spawnDebris("plank", -5, 8); spawnDebris("barrel", -14, -2);
  started = true; view.visible = true; document.body.classList.remove("menu");
  setHeld(); renderHotbar(); renderGoals(); renderStats(); applyLook();
  if (withIntro) startIntro(); else say("diary", "dWake");
  saveGame();
}
// ?chapter=2 (tests, screenshots, a quick look): a finished chapter 1 with a sensible raft, then chapter 2 begins
function newChapter2Game(withIntro) {
  newGame(false);
  msgQ.length = 0; msg = null;
  for (const d of [...debris]) removeDebris(d);
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 2; z++) if (x || z) addBlock(x, z);
  addObj("campfire", -1, -1); addObj("chest", 1, -1); addObj("catcher", 1, 0);
  Object.assign(G.inv, { spear: 1, knife: 1, plank: 7, rope: 3, leaf: 2, scrap: 2, fish: 2, cup: 1, bottle: 1 });
  Object.assign(G.flags, { radio: true, radioAt: -100, fin: true, sharkSeen: true, built: true, dusk1: true, night1: true, morning2: true, firstApproach: true, scaredOnce: true, fireTip: true, chapterDone: true, sailOut: true });
  Object.assign(G.goals, { raft: true, spear: true, scared: true, cooked: true, survive: true });
  Object.assign(G.count, { fish: 4, scared: 1, cooked: 2, caught: 30, crafted: 6 });
  G.time = (1.62 - START_PHASE) * DAY;
  tail.visible = false;
  startChapter2(withIntro);
}
function loadGame(s = readSave()) {
  if (!s) return false;
  try {
    clearWorld();
    G = freshState();
    Object.assign(G.stats, s.stats); Object.assign(G.inv, s.inv); Object.assign(G.flags, s.flags); Object.assign(G.goals, s.goals); Object.assign(G.count, s.count);
    Object.assign(G.rain, s.rain || {}); G.time = s.time || 0; inv = G.inv;
    G.chapter = s.chapter === 2 && s.ch2 ? 2 : 1;
    for (const [x, z] of s.cells) addBlock(x, z);
    if (!cells.has("0,0")) addBlock(0, 0);
    for (const o of s.objs || []) if (cells.has(key(o.x, o.z)) && OBJ_TYPES.has(o.type)) addObj(o.type, o.x, o.z, o.data);
    if (s.tail && G.chapter === 1) { Object.assign(tailState, s.tail); tail.visible = true; } else tail.visible = false;
    if (G.chapter === 2) {
      const c2 = Object.assign(freshCh2(), s.ch2);
      c2.pet = Object.assign(freshCh2().pet, s.ch2.pet || {});
      c2.storm = Object.assign({ phase: "none", t: 0, k: 0 }, s.ch2.storm || {});
      G.ch2 = c2; Fr = c2.frame; applyFrame();
      stormK = c2.storm.k || 0;
      ensureIsland();
      if (c2.bank) showBank();
      for (const w of c2.wrecks) { showWing(w); if (!w.looted) spawnWreckLoot(w); }
      if (c2.door) showDoor();
      if (c2.pet.state === "raft" && c2.pet.kind) { buildPet(c2.pet.kind); raft.add(PET.mesh); if (!cells.has(key(Math.round(c2.pet.x), Math.round(c2.pet.z)))) { c2.pet.x = 0; c2.pet.z = 0; } }
      for (const f of c2.floating || []) { const l = toLocal(f.x, f.z, {}); spawnDebris("obj", l.x, l.z, { objType: f.type, objData: f.data, slow: true, special: true }); }
      delete c2.floating;
    }
    if (s.lost) spawnDebris("lost", s.lost.x, s.lost.z, { items: s.lost.items, life: s.lost.life, slow: true, special: true });
    if (!G.flags.radio) spawnDebris("crate", -2.2, -6.5, { special: true, slow: true });
    if (G.chapter === 1 && G.flags.sailOut && !G.flags.chapterDone) spawnDebris("sail", -12, -4, { special: true, slow: true });
    shark.biteT = s.shark?.biteT ?? 60;
    const [px, pz] = s.pos || [0, 0];
    const onRaft = cells.has(key(Math.round(px), Math.round(pz)));
    P.pos.set(onRaft ? px : 0, RAFT_TOP + bob + 0.05, onRaft ? pz : 0); P.vel.set(0, 0, 0);
    lookTarget.yaw = P.yaw = s.yaw ?? 0.35; lookTarget.pitch = P.pitch = -0.15;
    sel = s.sel || "hook";
    rainK = G.time < G.rain.until ? 1 : 0;
    started = true; view.visible = true; document.body.classList.remove("menu");
    setHeld(); renderHotbar(); renderGoals(); renderStats(); applyLook();
    say("diary", G.chapter === 2 ? "dWelcomeBack2" : "dWelcomeBack", { d: dayNum() });
    // a finished chapter 1 (also from an old save): offer chapter 2 right away
    if (G.chapter === 1 && G.flags.chapterDone && !DEBUG) setTimeout(() => { if (G.chapter === 1 && !card.open) completeChapter(); }, 600);
    return true;
  } catch (e) {
    console.warn("save could not be loaded, starting fresh", e && e.message);
    return false;
  }
}
window.addEventListener("pagehide", saveGame);
document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });

// ---------- intro (prologue) ----------
function startIntro(lines = ["intro1", "intro2", "intro3"], after = () => say("diary", "dWake")) {
  intro.on = true; intro.t = 0; intro.start = performance.now(); intro.after = after; intro.crash = lines[0] === "intro1";
  const box = $("intro");
  box.classList.add("show"); box.classList.remove("fade");
  box.querySelector(".lines").replaceChildren(...lines.map((k, i) => el("p", i === 0 && !intro.crash ? "title" : "", tr(k))));
  $("introSkip").textContent = tr("introSkip");
  intro.sounds = 0;
}
function updateIntro() {
  intro.t = (performance.now() - intro.start) / 1000; // wall clock: the prologue keeps its pace on slow machines
  const ps = $("intro").querySelectorAll(".lines p");
  ps.forEach((p, i) => p.classList.toggle("on", intro.t > 0.4 + i * 2.1));
  if (intro.sounds === 0 && intro.t > 2.4) { intro.sounds = 1; if (intro.crash) sfx.rumble(); else sfx.goal(); }
  if (intro.t > 6.3) $("intro").classList.add("fade");
  if (intro.t > 7.4) { intro.on = false; $("intro").classList.remove("show"); intro.after?.(); }
}
function skipIntro() { if (intro.t < 6.3) intro.start = performance.now() - 6300; }

// ---------- start menu ----------
let confirmNew = false;
function renderMenu() {
  const save = readSave();
  const cont = $("btnContinue"), neu = $("btnNew");
  cont.style.display = started || save ? "" : "none";
  cont.textContent = started ? tr("resume") : tr("continue");
  neu.textContent = confirmNew ? tr("newConfirm") : tr("newGame");
  neu.classList.toggle("primary", !started && !save);
  $("menuSub").textContent = save && !started ? `${tr(save.chapter === 2 ? "menuSub2" : "menuSub")} · ${tr("menuSave", { d: Math.floor(START_PHASE + (save.time || 0) / DAY) + 1 })}` : tr(G.chapter === 2 ? "menuSub2" : "menuSub");
}
$("btnContinue").addEventListener("click", (e) => {
  e.stopPropagation(); startAudio();
  if (!started && !loadGame()) (CH2_START ? newChapter2Game(true) : newGame(true));
  lockPointer();
});
$("btnNew").addEventListener("click", (e) => {
  e.stopPropagation(); startAudio();
  if ((started || readSave()) && !confirmNew) { confirmNew = true; renderMenu(); return; }
  confirmNew = false; CH2_START ? newChapter2Game(true) : newGame(true); lockPointer(); renderMenu();
});
overlay.addEventListener("click", () => { if (started) lockPointer(); });

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// first frame: the raft as a backdrop behind the menu
const cfg = { alwaysBite: false };
view.visible = false; document.body.classList.add("menu");
applyStatic();
for (const [id, ic] of [["hp", "heart"], ["food", "food"], ["water", "drop"]]) $("ic_" + id).src = iconURL(ic);
$("sharkarrow").replaceChildren(img("shark"));
addBlock(0, 0);
for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [1, 1]]) addBlock(x, z);
applyFrame(); applyLook();
setHeld(); renderHotbar(); renderGoals(); renderStats(); renderMenu();
$("loading").remove();
requestAnimationFrame(loop);
// the menu backdrop animates without the game clock running
(function idle() { if (!started) { t += 1 / 60; sharkCtx.t = t; bob = waveH(0, 0, t) * 0.9; raft.position.y = bob; P.pos.y = bob + RAFT_TOP; camera.position.set(-3.2, bob + 2.4, 4.6); camera.rotation.set(-0.22, -0.55, 0); shark.update(1 / 60, { ...sharkCtx, swimmer: null, pickBlock: () => null }); ocean.material.uniforms.uTime.value = t; updateFish(1 / 60); if (!MANUAL) requestAnimationFrame(idle); } })();

// ---------- debug hooks (tests, screenshots, recording: ?debug) ----------
if (DEBUG) {
  overlay.classList.add("hidden");
  if (!params.has("menu")) { if (!(params.has("continue") && loadGame())) (CH2_START ? newChapter2Game(params.has("intro")) : newGame(params.has("intro"))); }
  window.__p3d = {
    P, hook, debris, cells, objs, keys, shark, fishes, cfg, RECIPES,
    get G() { return G; }, get inv() { return inv; },
    look: (yaw, pitch) => { P.yaw = lookTarget.yaw = yaw; P.pitch = lookTarget.pitch = pitch; },
    fov: (f) => { camera.fov = f; camera.updateProjectionMatrix(); },
    hideItemName: () => $("itemname").classList.remove("show"),
    hints: (on) => { $("reelhint").style.visibility = on ? "" : "hidden"; },
    forceLock: (on) => { locked = on; overlay.classList.toggle("hidden", true); document.body.classList.toggle("paused", !on); },
    settings, showSettings, switchLang, lang: getLang,
    mouseMove: (dx, dy) => document.dispatchEvent(new MouseEvent("mousemove", { movementX: dx, movementY: dy })),
    markers: () => { camera.updateMatrixWorld(true); return aim.spots.map((sp) => { const v = raft.localToWorld(new THREE.Vector3(sp.x, sp.y, sp.z)).project(camera);
      return { x: sp.x, z: sp.z, sx: (v.x + 1) / 2 * innerWidth, sy: (1 - v.y) / 2 * innerHeight, visible: !!markers.find((m) => m.visible && m.position.x === sp.x && m.position.z === sp.z), selected: !!aim.place && aim.place[0] === sp.x && aim.place[1] === sp.z, deg: sp.angle * 180 / Math.PI }; }); },
    target: () => (target ? { type: target.type, x: target.x, z: target.z, idx: debris.indexOf(target) } : null),
    hint: () => ({ hint: $("reelhint").textContent, tip: $("tip").textContent }),
    select: (it) => (typeof it === "number" ? selectIndex(it) : selectItem(it)), sel: () => sel, owned,
    give: (o) => give(o, true), craft, panel: () => ui.panel, panelRow: () => ui.row, openPanel, closePanel,
    charge: () => { btn.l = true; primaryDown(); }, release: () => { btn.l = false; primaryUp(); },
    reel: (on) => { hook.reeling = on; },
    place: () => (sel === "plank" ? placeBlock() : placeObj(sel)), use: () => primaryDown(),
    spawn: (type, x, z, extra) => spawnDebris(type, x, z, extra),
    clearDebris: () => { for (const d of [...debris]) removeDebris(d); },
    addBlock: (x, z) => { addBlock(x, z); checkGoals(); }, addObj: (type, x, z) => addObj(type, x, z),
    audio: () => startAudio(),
    advance: (dt) => { let r = dt; while (r > 1e-4) { const d = Math.min(r, 1 / 30); step(d); r -= d; } renderer.render(scene, camera); },
    fast: (dt) => { let r = dt; while (r > 1e-4) { const d = Math.min(r, 1 / 10); step(d); r -= d; } renderer.render(scene, camera); },
    render: () => renderer.render(scene, camera),
    key: (code, on) => (on ? keys.add(code) : keys.delete(code)),
    setTime: (sec) => { G.time = sec; applyLook(); },
    setPhase: (p) => { G.time = (p - START_PHASE) * DAY; applyLook(); },
    rain: (on) => { G.rain.until = on ? G.time + 60 : -1; rainK = on ? 1 : 0; },
    save: () => { saveGame(); return localStorage.getItem(SAVE_KEY); }, clearSave: () => localStorage.removeItem(SAVE_KEY),
    newGame, loadGame: () => loadGame(), card: () => card.open, completeChapter,
    sharkTo: (x, z, state) => { shark.pos.set(x, 0, z); if (state) shark.state = state; },
    sharkBite: () => { shark.biteT = 0; shark.state = "circle"; },
    isleMap: () => ocean.material.uniforms.uIsleC.value.toArray(),
    farMeshes: () => { const out = []; scene.traverse((o) => { if (o.isMesh && o.visible && o !== ocean && o !== sky) { const p = o.getWorldPosition(new THREE.Vector3()); if (Math.hypot(p.x, p.z) > 46 && Math.hypot(p.x, p.z) < 400 && p.y > -2 && p.y < 40) out.push(o.geometry?.type || o.type); } }); return out; },
    quiet: () => { msgQ.length = 0; msg = null; $("radio").classList.remove("show"); toastT = 0; $("toast").classList.remove("show"); },
    checkGoals,
    // chapter 2
    ch2Game: (intro) => newChapter2Game(!!intro), endIntro: () => { if (intro.on) { intro.start = performance.now() - 8000; updateIntro(); } }, startChapter2, get ch2() { return G.ch2; }, get Fr() { return Fr; }, PET, objOf,
    steering: () => !!P_steer, steer: (on) => { if (on) startSteer(objOf("rudder")); else stopSteer(true); },
    sail: () => ({ v: G.ch2.v, level: G.ch2.level, h: Fr.h, x: Fr.x, z: Fr.z, omega: G.ch2.omega, wind: { ...G.ch2.wind }, progress: progress(), isle: islandDist() }),
    setFrame: (x, z, h) => { Fr.x = x; Fr.z = z; if (h !== undefined) Fr.h = h; applyFrame(); },
    toIslandFront: (d, side = -4) => { const c = Math.cos(ISLE_YAW), s = Math.sin(ISLE_YAW); Fr.x = ISLE_W.x + c * side + s * d; Fr.z = ISLE_W.z - s * side + c * d; Fr.h = ISLE_YAW; applyFrame(); }, // in front of the beach that faces the sea you came from, heading for it
    toIsland: (d) => { const ux = (Fr.x - ISLE_W.x) / islandDist(), uz = (Fr.z - ISLE_W.z) / islandDist(); Fr.x = ISLE_W.x + ux * d; Fr.z = ISLE_W.z + uz * d; Fr.h = Math.atan2(ux, uz); applyFrame(); },
    stormPhase: (ph, tt = 0) => { G.ch2.storm.phase = ph; G.ch2.storm.t = tt; }, storm: () => ({ ...G.ch2.storm, stormK, amp: frame.amp, rainK, flash, bolts: G.ch2.storm.bolts || 0 }),
    slide: (dir) => slideSomething(dir),
    lightning: (x, z) => { flash = 1; bolt.position.set(x, 0, z); bolt.rotation.y = Math.atan2(x, z); bolt.visible = true; },
    placeDoor: (dist, side = 0) => { G.ch2.door = aheadW(dist, side); showDoor(); }, choose: (k) => chooseChoice(k), choiceOpen: () => card.open && card.kind === "choice",
    rescue: rescuePet, pet: () => (G.ch2 ? { ...G.ch2.pet, mesh: !!PET.mesh, onRaft: PET.mesh?.parent === raft, jump: !!PET.jump, warnT: PET.warnT, still: PET.still } : null),
    placeBank: (dist, side = 0) => { G.ch2.bank = { ...aheadW(dist, side), coco: [1, 1, 1, 1] }; showBank(); }, bankLocal: () => toLocal(G.ch2.bank.x, G.ch2.bank.z, {}),
    placeWreck: (kind, dist) => { const w = { kind, ...aheadW(dist, 0), looted: false }; G.ch2.wrecks.push(w); showWing(w); spawnWreckLoot(w); },
    toLocalW: (x, z) => toLocal(x, z, {}), toWorldL: (x, z) => toWorld(x, z, {}),
    map: (on) => toggleMap(on), mapOpen: () => hud2.mapOpen, aim: () => ({ pet: aim.pet, door: aim.door, coco: !!aim.coco, obj: aim.obj ? aim.obj.type : null }),
    islandVisible: () => !!island && island.visible, islandHaze: () => (island ? 1 - island.children[0].material.color.r : 1),
    compass: () => ({ isle: hud2.isle?.style.transform, op: hud2.isle?.style.opacity }),
    msg: () => (msg ? msg.key : null), msgs: () => msgQ.map((m) => m.key),
    state: () => ({ chapter: G.chapter, hook: hook.state, carry: hook.carry.length, carryTypes: hook.carry.map((d) => d.type), fishOn: hook.fish, inv: { ...inv }, blocks: cells.size, cells: [...cells.keys()], pos: P.pos.toArray(), place: aim.place, remove: aim.remove, removeT: removeHold.t, t, stats: { ...G.stats }, shark: shark.state, day: dayNum(), phase: dayPhase(), goals: { ...G.goals }, obj: aim.obj ? aim.obj.type : null, dead: !!dead, sel }),
  };
}

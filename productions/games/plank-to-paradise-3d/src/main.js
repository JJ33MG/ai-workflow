// Plank to Paradise — chapter 1 "On the raft", chapter 2 "Sailing", chapter 3 "The island" and chapter 4 "Paradise"
// (first person, blocky voxel style).
// Story: the plane went down, you wake on one plank, a radio speaks of survivors. Chapter 1: survive two days on a
// growing raft with a shark circling, hunger and thirst, then a crate with a sail and a map fragment ends the chapter.
// Chapter 2: build a sail and a rudder, steer across the sea (wreckage, a sandbank, a dog or cat on a door, a storm)
// until the raft touches the island's beach. Chapter 3: live on the island — gather, craft, build a camp, farm,
// hunt, and raise an antenna on the hill so the radio finds the other survivors. Chapter 4: sail out to the three
// survivors' islets, rescue them, build a village together, and make the final choice when a ship comes.
// The raft is the frame of reference: raft blocks, objects, the player on the raft, the shark and the fish use
// raft-local coordinates. `F` (frame) says where the raft is in the world; world things are drawn through it.
import * as THREE from "three";
import { tex, mat } from "./textures.js";
import { waveH, raftRect, look, setDayPhase, makeOcean, makeSky, makeSun, makeMoon, makeClouds, makeRain, frame, setFrame, toWorld, toLocal } from "./world.js";
import { startAudio, sfx, setRain, setWind, setMuted, isMuted } from "./audio.js";
import { Shark } from "./shark.js";
import { makeFish, makeSpear, makeKnife, makeCup, makeBottle, makeScrap, makeCampfire, animateCampfire, makeCatcher, setCatcherLevel, makeChest, makeTail,
  makeSail, setSailShape, makeRudder, makeDoor, makePet, animatePet, makeSandbank, sandbankTop, COCONUT_SPOTS, makeWing, makeWreckCrate, makeCoconut, makeNails, makeRod, makeClothRoll } from "./props.js";
import { makeIsland, ISLE_HALF, islandLandAt, groundTop, landMats, cellAt, topAt, floorAt, setCell, MAXY, resetCells, rebuildProps, cellEdits, applyEdits,
  PROPS, PROP_INFO, POOL, LAGOON, SUMMIT, CAMP, LANDING, CLIFF, bedTop, animateWater, setCells } from "./island.js";
import { makeAxe, makePickaxe, makeBow, setBowDraw, makeArrow, makeTorch, animateTorch, makeWorkbench, makeBed, makePlanter, setCrop, makeAntenna, makeBag,
  makeBlockItem, makeBanana, makePotato, makeMeat, makeSeed, makeCrab, animateCrab, makeBoar, animateBoar, makeGull, animateGull } from "./props3.js";
import { makePerson, animatePerson, makeIsletLand, makeCrowbar, makeGangwayItem, makeGangway, makeShip, glowSprite } from "./props4.js";
import { ISLETS, isletTop, isletBed, isletNear, ROCK_TOP } from "./islets.js";
import { FIRE as VFIRE, BENCHES, CHEST_SPOT, HUTS, DOCK, BUILDS, BUILD_COST, buildSpot, hutOps, dockOps, benchOps } from "./village.js";
import { drawMap, drawIslandMap } from "./map.js";
import { iconURL, ICONS } from "./icons.js";
import { tr, raw, fillKeys, getLang, setLang, applyStatic } from "./i18n.js";
import { platform } from "./platform.js";

// CrazyGames SDK when the portal build loaded it (no-op on our own site): init before saves and settings are read.
await platform.init();
platform.loadingStart();
platform.onMute(setMuted);

const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");
const MANUAL = params.has("manual");
const CH2_START = params.get("chapter") === "2";
const CH3_START = params.get("chapter") === "3"; // a prepared chapter 3 (tests, screenshots, a quick look)
const CH4_START = params.get("chapter") === "4"; // a prepared chapter 4
const SAVE_KEY = DEBUG ? "ptp3d.save.debug" : "ptp3d.save.v2";
const LEGACY_KEY = "ptp3d.save.v1"; // chapter-1 saves (format version 1) are migrated on load
const SAVE_V = 4;

// ---------- tuning ----------
const DAY = 360;              // seconds per in-game day
const START_PHASE = 0.06;     // the game starts in the morning of day 1
const SURVIVE_PHASE = 1.6;    // sunset of day 2 (phases counted from the first sunrise)
const FOOD_RATE = 100 / 430, WATER_RATE = 100 / 310;
const COOK_T = { fish: 8, cup: 10, meat: 10, potato: 9 };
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
  sail: 0, rudder: 0, nails: 0, coconut: 0, cloth: 0,
  axe: 0, pickaxe: 0, bow: 0, arrow: 0, torch: 0, stone: 0, sand: 0, thatch: 0, clay: 0, workbench: 0, bed: 0, planter: 0, antenna: 0,
  seedCoco: 0, seedBanana: 0, seedPotato: 0, banana: 0, potato: 0, bakedPotato: 0, meat: 0, cookedMeat: 0, crowbar: 0, gangway: 0 };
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
    flags: {}, goals: { raft: false, spear: false, scared: false, cooked: false, survive: false, sail: false, rudder: false, pet: false, storm: false, island: false,
      shelter: false, water: false, bow: false, crop: false, antenna: false, lena: false, omar: false, vos: false, village: false, fire: false },
    count: { fish: 0, scared: 0, deaths: 0, cooked: 0, caught: 0, crafted: 0, barks: 0 },
    rain: { k: 0, until: -1, next: 105 }, ch2: null, ch3: null, ch4: null,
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
  else if (g.kind === "meat") { const m = makeMeat(done); m.scale.setScalar(1.3); m.position.y = 0.04; s.add(m); }
  else if (g.kind === "potato") { const m = makePotato(done); m.position.y = 0.05; s.add(m); }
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
    case "axe": g = makeAxe(); g.position.set(0, 0.04, -0.02); g.rotation.set(0.5, 0, 0); g.scale.setScalar(0.75); break;
    case "pickaxe": g = makePickaxe(); g.position.set(0, 0.04, -0.02); g.rotation.set(0.5, 0, 0); g.scale.setScalar(0.72); break;
    case "bow": g = makeBow(); g.position.set(-0.05, 0.06, -0.06); g.rotation.set(0, 0, 0.2); g.scale.setScalar(0.62); break;
    case "torch": g = makeTorch(); g.position.set(0, -0.08, -0.06); g.rotation.set(-0.25, 0, 0); g.scale.setScalar(0.42); break;
    case "stone": g = makeBlockItem("rock"); g.position.set(0, 0.05, -0.04); g.rotation.set(0.2, 0.6, 0); g.scale.set(0.9, 0.7, 0.8); break;
    case "sand": case "thatch": case "clay": g = makeBlockItem(id); g.position.set(0, 0.05, -0.04); g.rotation.set(0.2, 0.6, 0); break;
    case "workbench": g = sc(makeWorkbench(), 0.13); g.position.set(0, -0.02, -0.05); g.rotation.y = 0.5; break;
    case "bed": g = sc(makeBed(), 0.16); g.position.set(0, 0.02, -0.05); g.rotation.y = 0.5; break;
    case "planter": g = sc(makePlanter(), 0.15); g.position.set(0, 0.0, -0.05); g.rotation.y = 0.5; break;
    case "antenna": g = sc(makeAntenna(), 0.045); g.position.set(0, -0.06, -0.05); break;
    case "banana": g = makeBanana(); g.position.set(0, 0.07, -0.05); g.rotation.set(0.3, 0.4, 0.3); break;
    case "potato": case "bakedPotato": g = makePotato(id === "bakedPotato"); g.position.set(0, 0.07, -0.05); break;
    case "meat": case "cookedMeat": g = makeMeat(id === "cookedMeat"); g.position.set(0, 0.07, -0.05); g.rotation.y = 0.6; break;
    case "seedCoco": case "seedBanana": case "seedPotato": g = makeSeed(id); g.position.set(0, 0.07, -0.05); break;
    case "crowbar": g = makeCrowbar(); g.position.set(0, 0.04, -0.02); g.rotation.set(0.45, 0, 0); g.scale.setScalar(0.7); break;
    case "gangway": g = makeGangwayItem(); g.position.set(0, 0.05, -0.06); g.rotation.set(0.3, 0.5, 0); g.scale.setScalar(0.9); break;
    default: g = new THREE.Group();
  }
  return (heldModels[id] = g);
}

// ---------- items, hotbar ----------
// The hotbar is grouped: tools, things to build, food and other items. Up to FLAT_MAX items it is one plain row; with
// more, it shows category tabs and only the current category (Q/E still walk through everything, Tab switches).
const CATS = [
  ["hook", "spear", "knife", "axe", "pickaxe", "bow", "torch", "crowbar"],
  ["plank", "stone", "sand", "thatch", "campfire", "workbench", "chest", "bed", "planter", "catcher", "antenna", "sail", "rudder", "nails", "gangway"],
  ["seedCoco", "seedBanana", "seedPotato", "fish", "cooked", "meat", "cookedMeat", "potato", "bakedPotato", "banana", "coconut", "cup", "cupWater", "bottle"],
];
const CAT_ICON = ["axe", "plank", "banana"], FLAT_MAX = 10;
const HOTBAR = CATS.flat();
const CAT_OF = Object.fromEntries(CATS.flatMap((c, i) => c.map((k) => [k, i])));
const MATERIALS = ["leaf", "rope", "scrap", "cloth", "clay", "arrow"];
const mats = () => (G.chapter >= 3 ? MATERIALS : G.chapter === 2 ? MATERIALS.slice(0, 4) : MATERIALS.slice(0, 3));
let sel = "hook";
const owned = () => HOTBAR.filter((k) => k === "hook" || inv[k] > 0);
const tabbed = () => owned().length > FLAT_MAX;
const shownSlots = () => (tabbed() ? owned().filter((k) => CAT_OF[k] === CAT_OF[sel]) : owned());
const lastInCat = {};
function nextCat(d = 1) { // Tab: the next category that has something in it
  const o = owned();
  for (let i = 1; i <= 3; i++) {
    const c = (((CAT_OF[sel] + d * i) % 3) + 3) % 3, list = o.filter((k) => CAT_OF[k] === c);
    if (list.length) { selectItem(list.includes(lastInCat[c]) ? lastInCat[c] : list[0]); toast(tr("cat" + c), 1.1); return; }
  }
}
const name = (k) => tr("it_" + (k === "hook" && G.flags.rod ? "rod" : k));

const rod = makeRod(); rod.rotation.x = 0.55; rod.position.set(0, 0.02, 0);
const rodTip = new THREE.Object3D(); rodTip.position.set(0, 0.02, -0.85); rod.add(rodTip);
function setHeld() {
  held.clear();
  if (sel === "bow" && heldModels.bow) setBowDraw(heldModels.bow, 0, inv.arrow > 0);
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
const LAGOON_C = { x: LAGOON.x + 1, z: LAGOON.z, half: 0.3 };
function updateFish(dt) {
  const C = isCh3() ? LAGOON_C : raftCenter;
  for (const f of fishes) {
    if (f.away > 0) { f.away -= dt; f.mesh.visible = f.ripple.visible = false; continue; }
    f.mesh.visible = true; f.ripple.visible = false;
    const R = C.half + f.r;
    f.a += (f.w * dt * 1.6) / R;
    f.x = C.x + Math.cos(f.a) * R; f.z = C.z + Math.sin(f.a) * R;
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
const ISLE_C = { x: 0, z: 0, half: 27 }, noBlock = () => null;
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
  }
  if (island.parent !== worldRoot) {
    worldRoot.add(island);
    island.position.set(ISLE_W.x, 0, ISLE_W.z); island.rotation.y = ISLE_YAW;
    for (const m of landMats()) { m.fog = false; m.needsUpdate = true; }
    island.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  }
  island.visible = true;
  const u = ocean.material.uniforms;
  u.uIsleC.value.set(ISLE_W.x, ISLE_W.z); u.uIsleRot.value.set(Math.cos(ISLE_YAW), Math.sin(ISLE_YAW));
}
// The island has its own distance haze: hidden far away, a pale silhouette that sharpens as you come closer.
function updateIslandHaze() {
  if (!island || isCh3()) return;
  // hidden by distance, and by fog (a storm or the night hides it sooner)
  const f = THREE.MathUtils.smoothstep(islandDist() - 30, 150, Math.max(380, Math.min(1060, look.fogFar * 2.1)));
  island.visible = f < 0.995;
  for (const m of landMats()) { m.color.setScalar(1 - f); m.emissive.copy(look.horizon).multiplyScalar(f * 0.97); }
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
  for (let i = 0; i < n; i++) { const h = HEARTS.find((q) => q.age > 1.4); if (!h) return; h.age = -i * 0.18; h.s.position.set(PET.mesh.position.x + (Math.random() - 0.5) * 0.3, PET.mesh.parent === scene ? PET.mesh.position.y + 0.7 : RAFT_TOP + 0.7, PET.mesh.position.z + (Math.random() - 0.5) * 0.3); }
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
    box.replaceChildren(img(msg.kind === "radio" ? "radio" : ICONS[msg.kind] ? msg.kind : "diary"), el("span", "txt", ""));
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
  lastInCat[CAT_OF[sel]] = sel;
  const tabs = tabbed();
  hotbar.classList.toggle("tabbed", tabs);
  if (tabs) {
    const o = owned(), box = el("div", "tabs");
    CAT_ICON.forEach((ic, c) => {
      const n = o.filter((k) => CAT_OF[k] === c).length;
      const b = el("div", "tab" + (c === CAT_OF[sel] ? " sel" : "") + (n ? "" : " empty")); b.title = tr("cat" + c);
      b.append(img(ic), el("span", "", String(n)));
      b.addEventListener("click", () => { const list = o.filter((k) => CAT_OF[k] === c); if (list.length) selectItem(list.includes(lastInCat[c]) ? lastInCat[c] : list[0]); });
      box.appendChild(b);
    });
    box.appendChild(el("kbd", "tabkey", "Tab"));
    hotbar.appendChild(box);
  }
  shownSlots().forEach((it, i) => {
    const s = el("div", "slot" + (it === sel ? " sel" : ""));
    s.append(img(it), el("span", "count", it === "hook" ? "" : String(inv[it])), el("span", "key", i < 9 ? String(i + 1) : ""));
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
const goalList = () => (G.chapter === 4 ? GOALS4 : G.chapter === 3 ? GOALS3 : G.chapter === 2 ? GOALS2 : GOALS);
const goalKey = (k) => (G.chapter === 4 ? "g4_" : G.chapter === 3 ? "g3_" : "g_") + k + "_s";
function goalText(g) {
  if (g === "survive") return tr("gSurvive", { d: Math.min(2, dayNum()) });
  if (g === "raft") return tr("gRaft", { n: Math.min(9, cells.size) });
  if (g === "pet") return tr("g_pet", { x: petName() });
  if (G.chapter === 4) return goalText4(g);
  if (G.chapter === 3) return goalText3(g);
  if (g === "island") return G.goals.island || !G.ch2 ? tr("g_island") : tr("g_islandD", { d: Math.round(Math.max(0, islandDist() - 25) / 10) * 10 });
  return tr("g_" + g);
}
function renderGoals() {
  const ul = $("goal");
  ul.replaceChildren();
  $("goalhead").textContent = G.chapter === 4 ? tr("goalsCh4") : G.chapter === 3 ? tr("goalsCh3") : G.chapter === 2 ? tr("goalsCh2") : G.flags.radio ? tr("goalsCh1") : tr("goalsStart");
  if (!G.flags.radio) {
    const li = el("li", "", tr("gCrate")); ul.appendChild(li);
  } else for (const g of goalList()) { const li = el("li", G.goals[g] ? "done" : "", goalText(g)); ul.appendChild(li); }
  fillKeys($("keys"), raw(G.chapter === 4 ? "keysHud4" : G.chapter === 3 ? "keysHud3" : G.chapter === 2 ? "keysHud2" : "keysHud"));
  document.body.classList.toggle("ch2", G.chapter === 2);
  document.body.classList.toggle("ch3", G.chapter >= 3);
  document.body.classList.toggle("ch4", G.chapter === 4);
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
  if (G.chapter === 4 && G.ch4) return tipText4();
  if (G.chapter === 3 && G.ch3) return tipText3();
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
  G.goals[k] = true; sfx.goal(); toast(tr("goalDone", { g: tr(goalKey(k)) }), 2.4); renderGoals();
}
function checkGoals() {
  const g = G.goals;
  const before = { ...g };
  if (cells.size >= 9 && has3x3()) g.raft = true;
  if (phaseAbs() >= SURVIVE_PHASE) g.survive = true;
  for (const k of goalList()) if (g[k] && !before[k]) { sfx.goal(); toast(tr("goalDone", { g: tr(goalKey(k)) }), 2.4); }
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
  // chapter 3 (bench: needs a workbench close by)
  { id: "axe", gives: { axe: 1 }, cost: { plank: 1, stone: 2, rope: 1 }, ch: 3 },
  { id: "workbench", gives: { workbench: 1 }, cost: { plank: 4, stone: 2 }, ch: 3 },
  { id: "thatch", gives: { thatch: 2 }, cost: { leaf: 3 }, ch: 3 },
  { id: "torch", gives: { torch: 2 }, cost: { plank: 1, leaf: 1, rope: 1 }, ch: 3 },
  { id: "bed", gives: { bed: 1 }, cost: { leaf: 6, rope: 2, plank: 2 }, ch: 3 },
  { id: "pickaxe", gives: { pickaxe: 1 }, cost: { plank: 2, stone: 3, rope: 1 }, ch: 3, bench: true },
  { id: "planter", gives: { planter: 1 }, cost: { plank: 3, clay: 2 }, ch: 3, bench: true },
  { id: "bow", gives: { bow: 1 }, cost: { plank: 2, rope: 2 }, ch: 3, bench: true },
  { id: "arrow", gives: { arrow: 4 }, cost: { plank: 1, stone: 1, leaf: 1 }, ch: 3, bench: true },
  { id: "antenna", gives: { antenna: 1 }, cost: { scrap: 4, rope: 3, plank: 4 }, ch: 3, bench: true, one: true },
  // chapter 4
  { id: "crowbar", gives: { crowbar: 1 }, cost: { scrap: 2, plank: 1 }, ch: 4, bench: true },
  { id: "gangway", gives: { gangway: 1 }, cost: { plank: 6, rope: 2 }, ch: 4, bench: true },
];
const ORDER3 = ["rope", "knife", "spear", "axe", "workbench", "thatch", "campfire", "torch", "bed", "chest", "cup", "catcher", "pickaxe", "planter", "bow", "arrow", "antenna"];
const ORDER4 = ["crowbar", "gangway", ...ORDER3];
const recipes = () => (G.chapter >= 3 ? (G.chapter === 4 ? ORDER4 : ORDER3).map((id) => RECIPES.find((r) => r.id === id)) : RECIPES.filter((r) => !r.ch || r.ch === G.chapter || (r.ch === 2 && G.chapter === 2)));
const haveOne = (id) => (inv[id] || 0) > 0 || !!objOf(id) || landObjsOf(id).length > 0;
const canCraft = (r) => Object.entries(r.cost).every(([k, n]) => (inv[k] || 0) >= n) && (!r.needs || inv[r.needs] > 0 || (r.needs === "knife" && inv.spear > 0)) && !(r.one && haveOne(r.id)) && (!r.bench || (isCh3() && nearBench()));
function craft(id) {
  const r = RECIPES.find((x) => x.id === id);
  if (!r || !canCraft(r)) { sfx.denied(); flashPanel(); if (r && r.bench && !nearBench() && Object.entries(r.cost).every(([k, n]) => (inv[k] || 0) >= n)) toast(tr("needBench"), 2.4); return false; }
  for (const [k, n] of Object.entries(r.cost)) inv[k] -= n;
  give(r.gives, true);
  sfx.craft(); G.count.crafted++;
  toast(tr("crafted", { x: name(Object.keys(r.gives)[0]) }));
  if (id === "spear") G.goals.spear = true;
  if (id === "sail") goalDone("sail");
  if (id === "rudder") goalDone("rudder");
  if (id === "bow" && G.chapter === 3 && isCh3()) { goalDone("bow"); say("diary", "dBow"); checkCh3End(); }
  if (id === "crowbar" && !G.flags.crowbarTip) { G.flags.crowbarTip = true; say("diary", "dCrowbar"); }
  if (id === "gangway" && !G.flags.gangwayTip) { G.flags.gangwayTip = true; say("diary", "dGangway"); }
  if (!G.flags["made_" + id]) { G.flags["made_" + id] = true; if (["spear", "campfire", "catcher", "chest", "sail", "rudder", "axe", "pickaxe", "bow", "workbench", "bed", "planter", "antenna", "torch", "crowbar", "gangway"].includes(id)) selectItem(id); }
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
  if (ui.panel === "village") { renderVillagePanel(p, list); return; }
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
      if (r.bench) { const ok = isCh3() && nearBench(); const c = el("span", ok ? "have" : "lack"); c.append(img("workbench"), document.createTextNode(ok ? "✓" : tr("needsBench"))); cost.appendChild(c); }
      const txt = el("div", "txt"); txt.append(el("b", "", name(r.id)), el("small", "", tr("d_" + r.id)));
      row.append(el("span", "num", String(i + 1)), img(r.id), txt, cost);
      row.addEventListener("click", () => { ui.row = i; craft(r.id); });
      list.appendChild(row);
    });
    const foot = el("div", "foot"); fillKeys(foot, raw("craftKeys"));
    p.replaceChildren(el("h2", "", tr("craftTitle")), list, foot);
    list.querySelector(".sel")?.scrollIntoView?.({ block: "nearest" });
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
    p.replaceChildren(el("h2", "", tr(ui.chest.data.shared ? "chestVillage" : "chestTitle")), list, foot);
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
  if (code === "KeyC" || code === "KeyR" || code === "Tab" || code === "KeyV") { closePanel(); return; }
  if (ui.panel === "village") { villageKey(code); renderPanel(); return; }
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
  // the clicked menu button keeps the keyboard focus and Enter/Space would press it again while playing (New game:
  // "sure?" on the first Enter, a wiped game on the second); Enter/Space are game keys (craft, build, cards)
  if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur();
  let r;
  try { r = renderer.domElement.requestPointerLock?.({ unadjustedMovement: true }); } catch { r = null; }
  if (r && r.catch) r.catch(() => { const r2 = renderer.domElement.requestPointerLock?.(); if (r2 && r2.catch) r2.catch(() => {}); });
}

// settings: mouse sensitivity, smoothing, invert Y, language
const BASE_SENS = 0.0014;
const settings = { sens: 1.0, smooth: true, invertY: false };
const STORE = !DEBUG;
try { if (STORE) Object.assign(settings, JSON.parse(platform.load("p3d.settings") || "{}")); } catch {}
// the player's own pick first, then the portal's language (CrazyGames: systemInfo.locale), else the browser's
if (settings.lang) setLang(settings.lang); else if (platform.locale()) setLang(/^nl/i.test(platform.locale()) ? "nl" : "en");
function saveSettings() { if (STORE) platform.save("p3d.settings", JSON.stringify(settings)); }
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
  if (locked && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur();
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
    if (e.button === 0) panelKey(ui.panel === "chest" ? "KeyD" : "Enter");
    if (e.button === 2) { if (ui.panel !== "chest") closePanel(); else panelKey("KeyA"); }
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
  if (/^Digit[1-9]$/.test(e.code)) { const list = shownSlots(), n = Number(e.code.slice(5)); if (n <= list.length) selectItem(list[n - 1]); }
  if (e.code === "Tab" && !e.repeat && tabbed()) nextCat(e.shiftKey ? -1 : 1);
  if (e.code === "KeyV" && !e.repeat && isCh4() && !dead) openPanel("village");
  // Q/E (AZERTY: A/E, same physical keys) walk the hotbar left/right without a mouse wheel.
  if (e.code === "KeyQ" && !e.repeat) selectIndex(selIndex() - 1);
  if (e.code === "KeyE" && !e.repeat) selectIndex(selIndex() + 1);
  if (e.code === "KeyC" && !e.repeat && !dead && !P_steer4 && !ending4) openPanel("craft");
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
    if (done >= 0) return { label: raw(g[done].kind === "fish" ? "actTakeFish" : g[done].kind === "cup" ? "actTakeCup" : g[done].kind === "meat" ? "actTakeMeat" : "actTakePotato"), run: () => takeFromGrill(o, done) };
    const free = g.findIndex((x) => !x);
    const busy = g.find((x) => x);
    const prog = busy ? raw("actCooking", { p: Math.floor((100 * busy.t) / COOK_T[busy.kind]) }) : "";
    const plus = prog ? ` · ${prog}` : "";
    if (it === "fish" && free >= 0) return { label: raw("actGrill") + plus, run: () => putOnGrill(o, free, "fish") };
    if ((it === "meat" || it === "potato") && free >= 0) return { label: raw(it === "meat" ? "actGrillMeat" : "actGrillPotato") + plus, run: () => putOnGrill(o, free, it) };
    if (it === "cup" && free >= 0) return { label: raw("actBoil") + plus, run: () => putOnGrill(o, free, "cup") };
    if (busy) return { label: prog, run: null };
    return { label: raw(isCh3() ? "actFireIdle3" : "actFireIdle"), run: null };
  }
  if (o.type === "catcher") {
    if (o.data.water >= 1) return it === "cup" ? { label: raw("actFillCup"), run: () => { o.data.water -= 1; inv.cup--; inv.cupWater++; sfx.drink(); renderHotbar(); setHeld(); } }
      : { label: raw("actDrinkCatcher"), run: () => { o.data.water -= 1; drinkAmount(30); } };
    return { label: raw("actCatcherEmpty", { p: Math.floor(o.data.water * 100) }), run: null };
  }
  if (o.type === "chest") return { label: raw("actChest"), run: () => openPanel("chest", o) };
  if (o.type === "rudder") return isCh4() ? (P_steer4 ? null : { label: raw("actSteer4"), run: () => startSteer4(o) }) : isCh3() ? null : { label: raw("actSteer"), run: () => startSteer(o) };
  if (o.type === "sail" && isCh4()) return { label: raw("actSail4"), run: null };
  return null;
}
function putOnGrill(o, i, kind) {
  inv[kind]--; o.data.grill[i] = { kind, t: 0 }; grillMesh(o, i); sfx.sizzle(); renderHotbar(); setHeld();
  if (!G.flags.grilled) { G.flags.grilled = true; toast(tr(kind === "fish" ? "grillTip" : "boilTip"), 2.4); }
}
function takeFromGrill(o, i) {
  const g = o.data.grill[i];
  o.data.grill[i] = null; grillMesh(o, i);
  give({ [DONE_OF[g.kind]]: 1 });
  sfx.pop();
}
function primaryDown() {
  if (dead || !started) return;
  if (isCh3()) { primary3(); return; }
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
function primaryUp() { if (hook.state === "charging") endCharge(true); if (bow.drawing) releaseBow(); }
function secondaryDown() {
  btn.r = true; digHold.done = false; digHold.key = null; digHold.why = null;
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
  else if (FOOD3[k]) { const [fd, wt, msgK] = FOOD3[k]; s.food = Math.min(100, s.food + fd); s.water = Math.max(0, Math.min(100, s.water + wt)); toast(tr(msgK), 2.2); if (k === "meat") G.stats.hp = Math.max(1, G.stats.hp - 3); }
  else { s.food = Math.min(100, s.food + 12); s.water = Math.max(0, s.water - 5); toast(tr("ateRaw"), 2.4); }
  renderHotbar(); setHeld(); renderStats();
}
const FOOD3 = { banana: [14, 5, "ateBanana"], potato: [9, 0, "atePotato"], bakedPotato: [28, 0, "ateBaked"], meat: [10, -4, "ateMeat"], cookedMeat: [42, 0, "ateCookedMeat"] };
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
  stopSteer(true); if (P_steer4) stopSteer4(true);
  dead = { t: 0, x: P.pos.x, z: P.pos.z, y: P.pos.y };
  if (sleeping) { sleeping = null; $("fade").classList.remove("on"); }
  G.count.deaths++;
  endCharge(false); hook.reeling = false; if (ui.panel) closePanel();
  $("death").classList.add("show");
  $("deathTxt").textContent = tr("deathTxt");
  sfx.hurt();
}
function respawn() {
  if (isCh3()) { respawn3(); return; }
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
  for (const o of allObjs()) if (o.type === "catcher") { if (rainK > 0.3) o.data.water = Math.min(4, o.data.water + (dt / 9) * rainK); setCatcherLevel(o.mesh, o.data.water / 4); }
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
  const c2 = G.ch2, c4 = isCh4() ? G.ch4 : null;
  setWind(c4 ? 0.18 + Math.min(1, c4.sail.v / VMAX4) * 0.5 : isCh3() ? 0.18 : c2 ? 0.2 + (c2.v / VMAX) * 0.6 + stormK * 1.7 : 0);
  if (!c2) return;
  if (!hud2.marks) buildCompass();
  // compass: bearings clockwise from north (-z); your view yaw in the world is P.yaw + Fr.h
  const view = P.yaw + Fr.h, W = $("compass").clientWidth || 360, ppr = W / 2.2;
  const place = (m, yawW) => { const d = angDiff(view, yawW), x = W / 2 - d * ppr; m.style.transform = `translateX(${x.toFixed(1)}px)`; m.style.opacity = Math.abs(d) < 1.05 ? "1" : "0"; };
  for (const m of hud2.marks) place(m, -(+m.dataset.deg) * Math.PI / 180);
  if (c4) { const tg = sailTarget4(); if (tg) place(hud2.isle, Math.atan2(-(tg.x - P.pos.x), -(tg.z - P.pos.z)) + Fr.h); else hud2.isle.style.opacity = "0"; }
  else place(hud2.isle, Math.atan2(-(ISLE_W.x - Fr.x), -(ISLE_W.z - Fr.z)));
  // wind arrow: up = blowing the way you look
  const w = c4 ? c4.wind : c2.wind, wa = $("windbox"), vNow = c4 ? c4.sail.v : c2.v;
  wa.querySelector(".arrow").style.transform = `rotate(${(-(w.yaw - view) * 180 / Math.PI).toFixed(1)}deg)`;
  const kn = Math.round(vNow * 1.94 * 10) / 10;
  const lbl = kn > 0.05 ? `${tr("wind")} · ${tr("speed")} ${tr("knots", { v: kn.toFixed(1) })}` : tr("wind");
  const lab = wa.querySelector(".lbl"); if (lab.textContent !== lbl) lab.textContent = lbl;
  wa.querySelector(".fill").style.width = `${Math.round(Math.min(1, w.s / 1.6) * 100)}%`;
  wa.classList.toggle("sailing", !!P_steer || !!P_steer4 || vNow > 0.3);
  // the pet's food bar
  const pb = $("bar_pet");
  const on = c2.pet.state === "raft" || (c2.pet.state === "land" && isCh3());
  pb.style.display = on ? "" : "none";
  if (on) {
    if (pb.dataset.kind !== c2.pet.kind) { pb.dataset.kind = c2.pet.kind; pb.querySelector("img").src = iconURL(c2.pet.kind); }
    pb.querySelector(".track i").style.width = `${Math.round(c2.pet.food)}%`;
    pb.classList.toggle("low", c2.pet.food < 30);
  }
  if (hud2.mapOpen) renderMap();
}
function renderMap() {
  if (isCh3()) { renderMap3(); return; }
  const c2 = G.ch2, pois = [];
  for (const w of c2.wrecks) if (c2.seen["w" + w.kind]) pois.push({ kind: "wreck", x: w.x, z: w.z });
  if (c2.bank && c2.seen.bank) pois.push({ kind: "bank", x: c2.bank.x, z: c2.bank.z });
  if (c2.door && c2.seen.door && c2.pet.state !== "raft") pois.push({ kind: "door", x: c2.door.x, z: c2.door.z });
  drawMap($("mapc"), { tr, isle: { x: ISLE_W.x, z: ISLE_W.z, yaw: ISLE_YAW }, landAt: islandLandAt, half: ISLE_HALF, pos: { x: Fr.x, z: Fr.z, h: Fr.h }, trail: c2.trail, campL: CAMP_L, pois, t });
}
function toggleMap(on = !hud2.mapOpen) {
  if (!G.ch2 && !G.ch3) return;
  hud2.mapOpen = on;
  $("mapbox").classList.toggle("open", on);
  if (on) { fillKeys($("mapbox").querySelector(".foot"), raw("mapClose")); renderMap(); }
  sfx.pop();
}

// ---------- story ----------
function updateStory(dt) {
  const f = G.flags, ph = phaseAbs();
  if (isCh3()) return;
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
// A chapter card's "next chapter" button: a midgame ad at this natural break (portal only; Basic Launch has none),
// the card stays up and blocks input until the ad finished or failed.
let adBusy = false;
function adBreak(then) {
  if (adBusy) return;
  adBusy = true;
  platform.midgameAd(() => { adBusy = false; then(); });
}
function closeCard() {
  card.open = false; card.kind = null; card.keys = null; $("card").classList.remove("show", "choice");
  overlay.classList.toggle("hidden", locked); if (!locked && started) lockPointer();
}
function showCard(kind, parts, keys) {
  card.open = true; card.kind = kind; card.keys = keys || null;
  toastT = 0; $("toast").classList.remove("show");
  const c = $("card");
  c.querySelector(".inner").replaceChildren(...parts);
  c.classList.toggle("choice", kind === "choice" || kind === "choice4");
  c.classList.add("show");
  if (locked && !DEBUG) document.exitPointerLock?.();
}
function statList(stats) {
  const ul = el("ul", "stats");
  for (const [a, b] of stats) { const li = el("li"); li.append(el("span", "", a), el("b", "", b)); ul.appendChild(li); }
  return ul;
}
function completeChapter() {
  G.flags.chapterDone = true; platform.progress(25);
  $("radio").classList.remove("show"); msgQ.length = 0; msg = null;
  sfx.jingle();
  const stats = [[tr("stDays"), String(Math.min(dayNum(), 9))], [tr("stRaft"), String(cells.size)], [tr("stFish"), String(G.count.fish)], [tr("stScared"), String(G.count.scared)], [tr("stDeaths"), String(G.count.deaths)]];
  const teaser = el("div", "teaser"); teaser.append(el("b", "", tr("teaserHead")), el("p", "", tr("teaserTxt")));
  const go = el("button", "btn", tr("cardGo")); go.id = "cardGo";
  const neu = el("button", "btn ghost", tr("newGame"));
  go.addEventListener("click", (e) => { e.stopPropagation(); adBreak(() => { closeCard(); startChapter2(true); }); });
  neu.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); newGame(true); });
  const btns = el("div", "btns"); btns.append(go, neu);
  showCard("ch1", [el("small", "", tr("cardKicker")), el("h1", "", tr("cardTitle")), el("p", "lead", tr("cardLead")), statList(stats), teaser, btns]);
  saveGame();
}
function completeChapter2() {
  if (G.flags.chapter2Done) return;
  G.flags.chapter2Done = true; G.goals.island = true; platform.progress(50);
  stopSteer(true);
  $("radio").classList.remove("show"); msgQ.length = 0; msg = null;
  sfx.jingle();
  const c2 = G.ch2, kind = c2.pet.state === "raft" ? c2.pet.kind : null;
  const stats = [[tr("stDays"), String(Math.min(dayNum(), 9))], [tr("stDist"), String(Math.round(c2.dist))], [tr("stFish"), String(G.count.fish)],
    [tr("stCrew"), kind ? tr(kind === "dog" ? "crewDog" : "crewCat") : tr("crewNone")], [tr("stDeaths"), String(G.count.deaths)]];
  const teaser = el("div", "teaser"); teaser.append(el("b", "", tr("teaserHead2")), el("p", "", tr("teaserTxt2")));
  const go = el("button", "btn", tr("cardGo2")); go.id = "cardGo";
  const neu = el("button", "btn ghost", tr("newGame"));
  go.addEventListener("click", (e) => { e.stopPropagation(); adBreak(() => { closeCard(); startChapter3(true); }); });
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

// =====================================================================================================
// ---------- chapter 3: the island ----------
// The frame is set to the island's own pose, so scene coordinates are island coordinates (one block = one metre).
// =====================================================================================================
const CH3_PHASE = 3.05;       // chapter 3 starts on the morning of day 4
const REACH3 = 5.2;           // how far you can place and dig
const BLOCK_OF = { plank: "wood", stone: "stone", sand: "sand", thatch: "thatch" };   // hotbar item -> block type
const ITEM_OF = { wood: "plank", stone: "stone", sand: "sand", thatch: "thatch", clay: "clay", grass: "clay", dirt: "clay", rock: "stone" };
const DIG_T = { sand: 0.45, clay: 0.6, grass: 0.65, dirt: 0.6, wood: 0.55, thatch: 0.45, rock: 1.2, stone: 1.1 };
const LAND_OBJ = new Set(["campfire", "catcher", "chest", "workbench", "bed", "planter", "torch", "antenna"]);
const LOBJ_TOP = { campfire: 0.62, catcher: 0.95, chest: 0.7, workbench: 0.92, bed: 0.24, planter: 0.47, torch: 0, antenna: 0 };
const SEED_KIND = { seedCoco: "coconut", seedBanana: "banana", seedPotato: "potato" };
const GROW_DAYS = { potato: 1.0, banana: 1.5, coconut: 2.0 };
const HARVEST = { potato: { potato: 3, seedPotato: 1 }, banana: { banana: 3, seedBanana: 1 }, coconut: { coconut: 2, seedCoco: 1 } };
const REGROW = { palm: 1.5, bush: 0.5, rock: 2, pebble: 0.75, wildPotato: 1, wildBanana: 1, wreck: 1e9 };
const SURVIVORS = [{ id: "lena", x: 120, z: -150 }, { id: "omar", x: -190, z: -45 }, { id: "vos", x: 150, z: 120 }];
const GOALS3 = ["shelter", "water", "bow", "crop", "antenna"];
const WEAPON_REACH = { spear: 4.2, knife: 2.6, axe: 2.7, pickaxe: 2.7 };
function freshCh3() {
  return { edits: [], gone: {}, objs: [], bags: [], spawn: null, raft: { x: LANDING.x, z: LANDING.z, yaw: 0.35 }, pet: { x: LANDING.x + 1.2, z: LANDING.z - 4 },
    revealed: false, salvage: 0, seen: {}, chopped: {} };
}
const landObjs = new Map(); // "x,y,z" (the block the object stands in) -> { type, x, y, z, base, mesh, hit, data }
const lkey = (x, y, z) => `${x},${y},${z}`;
const allObjs = () => (landObjs.size ? [...objs.values(), ...landObjs.values()] : [...objs.values()]);
const landObjsOf = (type) => [...landObjs.values()].filter((o) => o.type === type);
const isCh3 = () => (G.chapter === 3 || G.chapter === 4) && !!G.ch3; // on the island: chapters 3 and 4
const isCh4 = () => G.chapter === 4 && !!G.ch4 && !!G.ch3;

// ---- entering the island (new chapter or a load) ----
const islets = [];
function ensureIslets() {
  if (islets.length) return;
  SURVIVORS.forEach((s, i) => {
    const g = makeIsletLand(i); scene.add(g);
    const spot = g.userData.spot;
    // signal smoke: a tall, dark column, so it can be seen from the island (Jarne: it has to stand out)
    const sm = new THREE.Group(); sm.position.set(spot.fire.x, s.id === "vos" ? ROCK_TOP : 0.8, spot.fire.z); scene.add(sm);
    for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), smokeMat.clone()); m.userData.k = k / 24; m.userData.r = k * 1.3; sm.add(m); }
    islets.push({ g, sm, s, spot });
  });
}
const smokeOn = (i) => !!G.ch3?.revealed && (!isCh4() || ["trapped", "sick", "rock"].includes(G.ch4.surv[i.s.id]?.state));
function showIslets(on) { for (const i of islets) { i.g.visible = on; i.sm.visible = on && smokeOn(i); } }
function enterIsland() {
  Fr = { x: ISLE_W.x, z: ISLE_W.z, h: ISLE_YAW }; if (G.ch2) G.ch2.frame = Fr;
  applyFrame();
  ensureIsland();
  scene.add(island); island.position.set(0, 0, 0); island.rotation.y = 0; island.visible = true;
  for (const m of landMats()) { m.fog = true; m.color.setScalar(1); m.emissive.setScalar(0); m.needsUpdate = true; }
  island.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  Object.assign(raftRect, { minX: 1e4, maxX: 1e4 + 1, minZ: 1e4, maxZ: 1e4 + 1 });
  ocean.material.uniforms.uRaft.value.set(1e4, 1e4, 1e4 + 1, 1e4 + 1);
  ocean.material.uniforms.uBank.value.set(1e5, 1e5, 4, 3);
  stormK = 0; frame.amp = 1; ocean.material.uniforms.uAmp.value = 1;
  const r = G.ch3.raft; raft.position.set(r.x, -0.12, r.z); raft.rotation.set(0, r.yaw, 0);
  tail.visible = false; smoke.visible = false;
  for (const m of [bankMesh, doorMesh, ...wingMeshes]) if (m) m.visible = false;
  ensureIslets(); showIslets(true);
  spawnAnimals();
  if (isCh4()) enter4();
  for (const h of HEARTS) scene.add(h.s);
  document.body.classList.add("ch3"); document.body.classList.remove("ch2");
}
function leaveIsland() {
  for (const o of landObjs.values()) scene.remove(o.mesh, o.hit);
  landObjs.clear();
  for (const b of bags3) scene.remove(b.mesh);
  bags3.length = 0;
  for (const a of arrows3) scene.remove(a.mesh);
  arrows3.length = 0;
  for (const a of [...crabs, ...boars, ...gulls]) scene.remove(a.mesh);
  crabs.length = boars.length = gulls.length = 0;
  if (voxDirty) { resetCells(); voxDirty = false; }
  if (propsDirty) { rebuildProps(); propsDirty = false; }
  showIslets(false);
  leave4();
  raft.position.set(0, 0, 0); raft.rotation.set(0, 0, 0);
  ghost3.visible = plus3.visible = aimEdge3.visible = false;
  for (const l of torchLights) l.intensity = 0;
  sleeping = null; $("fade").classList.remove("on");
  document.body.classList.remove("ch3");
}
let voxDirty = false, propsDirty = false;
const goneSet = () => new Set(Object.keys(G.ch3.gone).map(Number));
function refreshProps() { rebuildProps(goneSet()); propsDirty = true; }

function startChapter3(withIntro) {
  G.chapter = 3;
  G.ch3 = freshCh3();
  // everything on the raft comes ashore with you (the sail and the rudder stay on the beached raft)
  const got = {};
  for (const o of [...objs.values()]) {
    if (o.type === "sail" || o.type === "rudder") continue;
    got[o.type] = (got[o.type] || 0) + 1;
    if (o.type === "chest") for (const [k, n] of Object.entries(o.data.items || {})) got[k] = (got[k] || 0) + n;
    if (o.type === "campfire") for (const g of o.data.grill || []) if (g) { const k = g.t >= COOK_T[g.kind] ? DONE_OF[g.kind] : g.kind; got[k] = (got[k] || 0) + 1; }
    raft.remove(o.mesh, o.hit); objs.delete(key(o.x, o.z));
  }
  for (const [k, n] of Object.entries(got)) inv[k] = (inv[k] || 0) + n;
  for (const d of [...debris]) removeDebris(d);
  stopSteer(true);
  if (G.ch2?.pet.kind && G.ch2.pet.state === "raft") G.ch2.pet.state = "land";
  G.time = Math.max(G.time, (CH3_PHASE - START_PHASE) * DAY);
  G.rain.until = -1; G.rain.next = G.time + 260; rainK = 0;
  for (const g of GOALS3) G.goals[g] = false;
  resetCells(); voxDirty = false; rebuildProps(); propsDirty = false;
  enterIsland();
  placePetLand();
  const sy = topAt(LANDING.x, LANDING.z - 3.5) ?? 0.5;
  P.pos.set(LANDING.x, sy + 0.05, LANDING.z - 3.5); P.vel.set(0, 0, 0); P.onGround = false; P.inWater = false;
  lookTarget.yaw = P.yaw = 0.15; lookTarget.pitch = P.pitch = -0.05;
  sel = "hook";
  setHeld(); renderHotbar(); renderGoals(); renderStats(); applyLook();
  const after = () => { say("diary", "dCh3Start"); say("radio", "rCh3"); say("diary", "dCh3Plan"); };
  if (withIntro) startIntro(["intro3_1", "intro3_2", "intro3_3"], after); else after();
  saveGame();
}
const DONE_OF = { fish: "cooked", cup: "cupWater", meat: "cookedMeat", potato: "bakedPotato" };

// ---- collision on land: blocks, the seabed in the shallows, palm trunks, rocks, objects, the wreck ----
const deepAt = (x, z) => { const ib = isletBed(x, z); if (ib !== null) return ib < -2.2; return !islandLandAt(x, z) && bedTop(x, z) < -2.2; };
function propSolid(px, py, pz) {
  let best = null;
  for (const p of PROPS) {
    if (Math.abs(p.x - px) > 4 || Math.abs(p.z - pz) > 4) continue;
    if (G.ch3.gone[p.id] !== undefined && p.kind !== "palm") continue;
    const g = groundTop(p.x, p.z);
    if (p.kind === "palm") {
      const stump = G.ch3.gone[p.id] !== undefined, top = stump ? g + 0.5 : g + 30;
      if (Math.hypot(px - p.x, pz - p.z) < RAD + (stump ? 0.3 : 0.3) && py < top && py + HEIGHT > g) best = Math.max(best ?? -1e9, top);
    } else if (p.kind === "rock") {
      const top = g + p.s * (0.85 - p.sink * 0.9);
      if (Math.hypot(px - p.x, pz - p.z) < RAD + p.s * 0.5 && py < top && py + HEIGHT > g - 0.5) best = Math.max(best ?? -1e9, top);
    } else if (p.kind === "wreck") {
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = px - p.x, dz = pz - p.z;
      const lx = c * dx - s * dz, lz = s * dx + c * dz, top = g + 1.15;
      if (Math.abs(lx) < 2.8 + RAD && Math.abs(lz) < 0.8 + RAD && py < top && py + HEIGHT > g) best = Math.max(best ?? -1e9, top);
    }
  }
  return best;
}
function collides3(px, py, pz) {
  let best = null;
  const x0 = Math.round(px - RAD), x1 = Math.round(px + RAD), z0 = Math.round(pz - RAD), z1 = Math.round(pz + RAD);
  const y0 = Math.round(py - 0.5), y1 = Math.round(py + HEIGHT + 0.5);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    for (let y = Math.max(-1, y0); y <= y1; y++) {
      const c = cellAt(x, y, z); if (!c) continue;
      const bot = y - 0.5, top = bot + c.h;
      if (bot < py + HEIGHT && top > py) best = Math.max(best ?? -1e9, top);
    }
    if (!islandLandAt(x, z)) { const b = bedTop(x, z); if (b >= -1.6 && b > py && b < py + HEIGHT) best = Math.max(best ?? -1e9, b); }
  }
  for (const o of landObjs.values()) {
    if (Math.abs(px - o.x) > 1.2 || Math.abs(pz - o.z) > 1.2) continue;
    if (o.type === "antenna") { if (Math.hypot(px - o.x, pz - o.z) < RAD + 0.12 && py < o.base + 6) best = Math.max(best ?? -1e9, o.base + 6.2); continue; }
    const top = o.base + LOBJ_TOP[o.type];
    if (!LOBJ_TOP[o.type]) continue;
    if (Math.abs(px - o.x) < RAD + 0.42 && Math.abs(pz - o.z) < RAD + 0.42 && py < top && py + HEIGHT > o.base) best = Math.max(best ?? -1e9, top);
  }
  const ps = propSolid(px, py, pz);
  if (ps !== null) best = Math.max(best ?? -1e9, ps);
  if (G.chapter === 4) { // the raft you can walk on, and the islets' sand, rock and shallows
    const rt = raftTopUnder(px, pz);
    if (rt !== null && py < rt && py + HEIGHT > rt - 1.0) best = Math.max(best ?? -1e9, rt);
    if (isletNear(px, pz, 3)) for (const [a, b] of [[-RAD, -RAD], [RAD, -RAD], [-RAD, RAD], [RAD, RAD], [0, 0]]) {
      const tp = isletTop(px + a, pz + b) ?? isletBed(px + a, pz + b);
      if (tp !== null && tp >= -1.6 && py < tp && py + HEIGHT > tp - 3) best = Math.max(best ?? -1e9, tp);
    }
  }
  return best;
}
// the solid top under a point (hooks and arrows landing)
function solidTopAt(x, y, z) {
  const c = cellAt(Math.round(x), Math.round(y), Math.round(z));
  if (c) { const top = Math.round(y) - 0.5 + c.h; if (y < top) return top; }
  if (G.chapter === 4) { const it = isletTop(x, z); if (it !== null && y < it) return it; }
  if (!islandLandAt(x, z)) { const b = bedTop(x, z); if (y < b) return b; }
  return null;
}

// ---- walking on the island ----
let eyeOff = 0;
function updatePlayer3(dt) {
  const frozen = ui.panel || dead || sleeping;
  const f = frozen ? 0 : (down("KeyW", "ArrowUp") ? 1 : 0) - (down("KeyS", "ArrowDown") ? 1 : 0);
  const s = frozen ? 0 : (down("KeyD", "ArrowRight") ? 1 : 0) - (down("KeyA", "ArrowLeft") ? 1 : 0);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const wx = fx * f + Math.cos(P.yaw) * s, wz = fz * f - Math.sin(P.yaw) * s;
  const len = Math.hypot(wx, wz) || 1;
  const water = waveH(P.pos.x, P.pos.z, t);
  P.inWater = !P.onGround && P.pos.y < water - 0.35;
  P.waterT = P.inWater ? P.waterT + dt : 0;
  const wading = P.onGround && P.pos.y < water - 0.25;
  const speed = P.inWater ? 2.3 : wading ? 2.8 : 4.1;
  const accel = P.onGround ? 14 : P.inWater ? 5 : 4;
  P.vel.x += ((wx / len) * speed * (f || s ? 1 : 0) - P.vel.x) * Math.min(1, accel * dt);
  P.vel.z += ((wz / len) * speed * (f || s ? 1 : 0) - P.vel.z) * Math.min(1, accel * dt);
  const jump = !frozen && down("Space");
  if (P.inWater) {
    P.vel.y += (water - 1.3 - P.pos.y) * 9 * dt - P.vel.y * 2.5 * dt;
    if (jump) P.vel.y += 9 * dt;
  } else {
    P.vel.y -= 20 * dt;
    if (P.onGround && jump) { P.vel.y = 6.6; P.onGround = false; }
  }
  const wasAbove = P.pos.y > water - 0.2;
  P.wall = false;
  let climb = false;
  // half-block steps are walked up by themselves; a whole block makes you hop up (auto-jump) while you keep walking
  const stepTo = (x, z) => {
    const c = collides3(x, P.pos.y, z);
    if (c === null) return true;
    const up = c - P.pos.y;
    if ((P.onGround || P.inWater) && up > 0 && up < 0.56 && collides3(x, c + 0.001, z) === null) { P.pos.y = c; eyeOff -= up; return true; }
    if (up > 0 && up < 1.12 && collides3(x, c + 0.001, z) === null) climb = true;
    return false;
  };
  const nx = P.pos.x + P.vel.x * dt;
  if (stepTo(nx, P.pos.z)) P.pos.x = nx; else { P.vel.x = 0; P.wall = true; }
  const nz = P.pos.z + P.vel.z * dt;
  if (stepTo(P.pos.x, nz)) P.pos.z = nz; else { P.vel.z = 0; P.wall = true; }
  if (climb && (f || s) && !frozen) {
    if (P.onGround) { P.vel.y = 6.9; P.onGround = false; }
    else if (P.inWater) P.vel.y = Math.max(P.vel.y, 4.6); // climbing out of the water onto a ledge
  }
  const ny = P.pos.y + P.vel.y * dt;
  const top = collides3(P.pos.x, ny, P.pos.z);
  if (top === null) { P.pos.y = ny; P.onGround = false; }
  else if (P.vel.y <= 0 && P.pos.y >= top - 0.45) { P.pos.y = top; P.vel.y = 0; P.onGround = true; }
  else { P.vel.y = Math.min(0, P.vel.y); }
  if (P.onGround && collides3(P.pos.x, P.pos.y + 0.001, P.pos.z) !== null) P.pos.y = collides3(P.pos.x, P.pos.y, P.pos.z);
  if (P.onGround && collides3(P.pos.x, P.pos.y - 0.06, P.pos.z) === null) P.onGround = false;
  P.onLand = P.onGround;
  if (P.inWater) P.onLand = false;
  if (wasAbove && P.pos.y < water - 0.2 && P.vel.y < -2 && !P.onGround) {
    sfx.splash(1.2); splashAt(P.pos.x, P.pos.z, 14, 3);
    if (deepAt(P.pos.x, P.pos.z)) toast(tr("deepWater"), 2.4);
  }
  if (P.inWater && deepAt(P.pos.x, P.pos.z) && !G.flags.deepWarn) { G.flags.deepWarn = true; toast(tr("deepWater"), 3); sfx.sharkPulse(2); }
  eyeOff += (0 - eyeOff) * Math.min(1, dt * 12);
  const moving = (f || s) && (P.onGround || P.inWater);
  if (moving) { P.walkT += dt * (P.inWater ? 5 : 9); P.stepT -= dt; if (P.stepT <= 0 && P.onGround) { sfx.step(); P.stepT = 0.4; } }
  const LIM = G.chapter === 4 ? 420 : 90; // chapter 4: the sea out to the islets
  P.pos.x = THREE.MathUtils.clamp(P.pos.x, -LIM, LIM); P.pos.z = THREE.MathUtils.clamp(P.pos.z, -LIM, LIM);
  if (P.pos.y < -12) { P.pos.y = 2; P.vel.set(0, 0, 0); }
}

// ---- aiming on land: blocks (DDA ray), objects, plants, animals, the pet, bags, arrows, the pool ----
let a3 = { kind: null };
function voxRay(o, d, maxT) {
  let x = Math.round(o.x), y = Math.round(o.y), z = Math.round(o.z);
  const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = sx ? Math.abs(1 / d.x) : Infinity, tdy = sy ? Math.abs(1 / d.y) : Infinity, tdz = sz ? Math.abs(1 / d.z) : Infinity;
  let tmx = sx ? (x + 0.5 * sx - o.x) / d.x : Infinity, tmy = sy ? (y + 0.5 * sy - o.y) / d.y : Infinity, tmz = sz ? (z + 0.5 * sz - o.z) / d.z : Infinity;
  let nx = 0, ny = 0, nz = 0, tc = 0;
  for (let i = 0; i < 80; i++) {
    const c = y >= -1 && y <= MAXY ? cellAt(x, y, z) : null;
    if (c) {
      if (c.h >= 1) return { x, y, z, nx, ny, nz, t: tc, c };
      const topY = y - 0.5 + c.h, yc = o.y + d.y * tc;
      if (yc <= topY + 1e-6) return { x, y, z, nx, ny, nz, t: tc, c };
      if (d.y < 0) { const tt = (topY - o.y) / d.y, tExit = Math.min(tmx, tmy, tmz); if (tt <= tExit) return { x, y, z, nx: 0, ny: 1, nz: 0, t: tt, c }; }
    }
    if (tmx < tmy && tmx < tmz) { if (tmx > maxT) break; x += sx; tc = tmx; tmx += tdx; nx = -sx; ny = 0; nz = 0; }
    else if (tmy < tmz) { if (tmy > maxT) break; y += sy; tc = tmy; tmy += tdy; nx = 0; ny = -sy; nz = 0; }
    else { if (tmz > maxT) break; z += sz; tc = tmz; tmz += tdz; nx = 0; ny = 0; nz = -sz; }
  }
  return null;
}
function raySphere(o, d, cx, cy, cz, r) {
  const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz;
  const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - c;
  if (disc < 0) return null;
  const t0 = -b - Math.sqrt(disc);
  return t0 > 0 ? t0 : c < 0 ? 0 : null;
}
function rayCyl(o, d, cx, cz, y0, y1, r) { // vertical cylinder
  const ox = o.x - cx, oz = o.z - cz, a = d.x * d.x + d.z * d.z;
  if (a < 1e-6) return null;
  const b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r, disc = b * b - a * c;
  if (disc < 0) return null;
  const tt = (-b - Math.sqrt(disc)) / a, tq = tt > 0 ? tt : c < 0 ? 0 : null;
  if (tq === null) return null;
  const y = o.y + d.y * tq;
  return y >= y0 && y <= y1 ? tq : null;
}
const PROP_RAY = {
  palm: (o, d, p, g) => rayCyl(o, d, p.x, p.z, g - 0.2, g + 3.2, 0.45),
  bush: (o, d, p, g) => raySphere(o, d, p.x, g + 0.45 * p.s, p.z, 0.62 * p.s),
  rock: (o, d, p, g) => raySphere(o, d, p.x, g + 0.35 * p.s, p.z, 0.62 * p.s),
  pebble: (o, d, p, g) => raySphere(o, d, p.x + 0.08, g + 0.12, p.z + 0.05, 0.36),
  wildPotato: (o, d, p, g) => raySphere(o, d, p.x, g + 0.2, p.z, 0.42),
  wildBanana: (o, d, p, g) => rayCyl(o, d, p.x, p.z, g, g + 1.7, 0.5),
  wreck: (o, d, p, g) => raySphere(o, d, p.x, g + 0.8, p.z, 1.6),
};
const _o3 = new THREE.Vector3(), _d3 = new THREE.Vector3();
function computeAim3() {
  aim = { place: null, spots: [], remove: null, obj: null, onTop: false, pet: false, door: false, coco: null };
  a3 = { kind: null, t: Infinity, block: null, place: null, placeObj: null };
  camera.updateMatrixWorld(true);
  camera.getWorldDirection(_d3); _o3.copy(camera.position);
  const o = _o3, d = _d3;
  const near = (kind, tt, extra) => { if (tt !== null && tt < a3.t) { a3.t = tt; a3.kind = kind; Object.assign(a3, extra); } };
  const vh = voxRay(o, d, 7);
  if (vh) near("block", vh.t, { block: vh });
  ray.setFromCamera({ x: 0, y: 0 }, camera); ray.far = 4.5;
  const oh = ray.intersectObjects([...landObjs.values()].map((q) => q.hit), false);
  if (oh.length) near("obj", oh[0].distance, { obj: oh[0].object.userData.obj });
  for (const p of PROPS) {
    if (Math.abs(p.x - o.x) > 7 || Math.abs(p.z - o.z) > 7) continue;
    if (G.ch3.gone[p.id] !== undefined) continue;
    const tt = PROP_RAY[p.kind](o, d, p, groundTop(p.x, p.z));
    if (tt !== null && tt < 4.2) near("prop", tt, { prop: p });
  }
  for (const c of crabs) if (!c.dead) near("crab", raySphere(o, d, c.x, c.y + 0.15, c.z, 0.38), { animal: c });
  for (const b of boars) if (!b.dead) near("boar", raySphere(o, d, b.x, b.y + 0.55, b.z, 0.7), { animal: b });
  for (const b of bags3) { const tt = raySphere(o, d, b.x, b.y + 0.35, b.z, 0.5); if (tt !== null && tt < 4) near("bag", tt, { bag: b }); }
  for (const a of arrows3) if (a.stuck) { const tt = raySphere(o, d, a.mesh.position.x, a.mesh.position.y, a.mesh.position.z, 0.32); if (tt !== null && tt < 4) near("arrow", tt, { arrow: a }); }
  if (PET.mesh && PET.mesh.parent === scene && !BLOCK_OF[sel] && !LAND_OBJ.has(sel)) { ray.far = 3.6; const ph = ray.intersectObject(PET.hit, false); if (ph.length) near("pet", ph[0].distance, {}); }
  // fresh water: the pool's surface, or the falling water
  if (d.y < 0) { const tt = (POOL.y - o.y) / d.y; if (tt < 4.5 && Math.hypot(o.x + d.x * tt - POOL.x, o.z + d.z * tt - POOL.z) < POOL.r + 0.55) near("pool", tt - 0.01, {}); }
  if (Math.abs(d.x) > 1e-4) { const tt = (CLIFF.face + 0.1 - o.x) / d.x, yy = o.y + d.y * tt, zz = o.z + d.z * tt; if (tt > 0 && tt < 4.5 && Math.abs(zz - POOL.z) < 0.85 && yy > POOL.y && yy < CLIFF.top) near("pool", tt, {}); }
  if (isCh4()) aim4(o, d, near);
  if (a3.kind === "obj") aim.obj = a3.obj;
  if (a3.kind === "pet") aim.pet = true;
  // where a block or an object would go (only when nothing else is in front of the block)
  const hb = a3.kind === "block" && vh && vh.t < REACH3 ? vh : null;
  if (hb && BLOCK_OF[sel] && inv[sel] > 0) {
    let p = null;
    if (hb.c.h < 1 && hb.ny === 1) p = [hb.x, hb.y, hb.z]; // building onto a half block fills it up
    else { const q = [hb.x + hb.nx, hb.y + hb.ny, hb.z + hb.nz]; if (!cellAt(...q) && q[1] >= -1 && q[1] <= MAXY) p = q; }
    if (p && placeFree(p[0], p[1], p[2])) a3.place = p;
  }
  if (hb && LAND_OBJ.has(sel) && inv[sel] > 0 && hb.ny === 1) {
    const base = hb.y - 0.5 + hb.c.h, cy = hb.c.h < 1 ? hb.y : hb.y + 1;
    if ((hb.c.h < 1 || !cellAt(hb.x, cy, hb.z)) && !cellAt(hb.x, cy + (hb.c.h < 1 ? 1 : 0), hb.z) && !landObjs.has(lkey(hb.x, cy, hb.z)) && !playerIn(hb.x, base, hb.z, sel === "torch" ? 0.2 : 0.45) && !propAt(hb.x, hb.z)) a3.placeObj = { x: hb.x, y: cy, z: hb.z, base };
  }
}
const playerIn = (x, y0, z, r = 0.5) => Math.abs(P.pos.x - x) < r + RAD && Math.abs(P.pos.z - z) < r + RAD && P.pos.y < y0 + 1 && P.pos.y + HEIGHT > y0;
const propAt = (x, z) => PROPS.some((p) => (p.kind === "palm" || p.kind === "rock") && Math.hypot(p.x - x, p.z - z) < (p.kind === "rock" ? p.s * 0.55 + 0.4 : 0.6));
function placeFree(x, y, z) {
  if (playerIn(x, y - 0.5, z)) return false;
  if (landObjs.has(lkey(x, y, z))) return false;
  if (propAt(x, z) && y - 0.5 < groundTop(x, z) + 3) return false;
  if (PET.mesh && PET.mesh.parent === scene && Math.abs(PET.mesh.position.x - x) < 0.6 && Math.abs(PET.mesh.position.z - z) < 0.6 && Math.abs(PET.mesh.position.y - (y - 0.5)) < 0.6) return false;
  return true;
}

// the ghost block / "+" on land
const ghost3 = new THREE.Group();
ghost3.add(new THREE.Mesh(ghostBox.geometry, ghostBox.material), new THREE.LineSegments(ghostEdge.geometry, ghostEdge.material));
ghost3.visible = false; ghost3.renderOrder = 5; scene.add(ghost3);
const plus3 = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), new THREE.MeshBasicMaterial({ map: markerTex, transparent: true, depthWrite: false, fog: false, color: 0xffd37a, side: THREE.DoubleSide }));
plus3.visible = false; plus3.renderOrder = 6; scene.add(plus3);
const aimEdge3 = new THREE.LineSegments(aimEdge.geometry, aimEdge.material); aimEdge3.visible = false; scene.add(aimEdge3);
function showPlace3() {
  const block = !!a3.place && !btn.r, obj = !!a3.placeObj && !btn.r;
  ghost3.visible = block || obj; plus3.visible = block || obj;
  if (!ghost3.visible) return;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  if (block) {
    const [x, y, z] = a3.place, c = cellAt(x, y, z);
    ghost3.scale.set(1, c ? 1 - c.h + 0.002 : 1, 1); ghost3.position.set(x, c ? y - 0.5 + c.h + (1 - c.h) / 2 : y, z);
    const hb = a3.block; // the + lies on the face you look at
    plus3.position.set(hb.x + hb.nx * 0.505, hb.ny ? hb.y - 0.5 + hb.c.h + 0.01 : hb.y, hb.z + hb.nz * 0.505);
    plus3.lookAt(plus3.position.x + hb.nx, plus3.position.y + (hb.ny || 0), plus3.position.z + hb.nz);
  } else {
    const p = a3.placeObj;
    ghost3.scale.set(0.8, sel === "antenna" ? 3 : 0.8, 0.8); ghost3.position.set(p.x, p.base + (sel === "antenna" ? 1.2 : 0.4), p.z);
    plus3.position.set(p.x, p.base + 0.01, p.z); plus3.lookAt(p.x, p.base + 1, p.z);
  }
  plus3.scale.setScalar(1 + pulse * 0.06);
  ghostBox.material.opacity = 0.26 + Math.sin(t * 5) * 0.08;
}

// ---- land objects ----
function makeLandObjMesh(type) {
  switch (type) {
    case "campfire": return makeCampfire(); case "catcher": return makeCatcher(); case "chest": return makeChest();
    case "workbench": return makeWorkbench(); case "bed": return makeBed(); case "planter": return makePlanter();
    case "torch": return makeTorch(); default: return makeAntenna();
  }
}
function addLandObj(type, x, y, z, base, data) {
  const mesh = makeLandObjMesh(type);
  mesh.position.set(x, base, z);
  mesh.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const hit = new THREE.Mesh(hitGeo); hit.visible = false; hit.position.set(x, base + 0.5, z);
  if (type === "antenna") { hit.scale.set(0.5, 3, 0.5); hit.position.y = base + 1.5; }
  if (type === "torch") hit.scale.set(0.4, 1, 0.4);
  if (type === "bed") { hit.scale.set(1, 0.4, 1); hit.position.y = base + 0.2; }
  scene.add(mesh, hit);
  const o = { type, x, y, z, base, mesh, hit, data: data ?? (type === "campfire" ? { grill: [null, null] } : type === "catcher" ? { water: 0 } : type === "chest" ? { items: {} } : type === "planter" ? { crop: null, g: 0, wetUntil: -1 } : {}) };
  mesh.rotation.y = o.data.rot || 0;
  if (o.data.village) { mesh.scale.setScalar(type === "campfire" ? 1.6 : 1.2); hit.scale.set(1.4, 1.2, 1.4); }
  if (type === "antenna") { const h = glowSprite("255,70,60"); h.position.set(0, 6.35, 0); mesh.add(h); mesh.userData.halo = h; }
  hit.userData.obj = o;
  if (type === "campfire") for (let i = 0; i < 2; i++) if (o.data.grill[i]) grillMesh(o, i);
  if (type === "planter") updatePlanter(o, 0);
  landObjs.set(lkey(x, y, z), o);
  return o;
}
function removeLandObj(o) { scene.remove(o.mesh, o.hit); landObjs.delete(lkey(o.x, o.y, o.z)); }
const objsOn = (x, y, z) => [...landObjs.values()].filter((o) => o.x === x && o.z === z && (o.y === y + 1 || o.y === y));
function nearBench(r = 4.2) { return landObjsOf("workbench").some((o) => Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < r && Math.abs(o.base - P.pos.y) < 3); }
const bedObj = () => landObjsOf("bed")[0] || null;

// ---- placing and digging ----
function placeBlock3() {
  computeAim3();
  if (!a3.place) { toast(tr("placeWhere3")); sfx.denied(); return false; }
  const [x, y, z] = a3.place;
  setCell(x, y, z, { t: BLOCK_OF[sel], h: 1, p: true }); voxDirty = true;
  inv[sel]--; sfx.knock(); swing = 1;
  G.count.placed = (G.count.placed || 0) + 1;
  if (!G.flags.built3) { G.flags.built3 = true; toast(tr("built3Tip"), 3); }
  renderHotbar(); setHeld(); checkShelter(); saveSoon();
  return true;
}
function placeObj3(type) {
  computeAim3();
  const p = a3.placeObj;
  if (!p) { toast(tr("placeWhere3")); sfx.denied(); return false; }
  if (type === "antenna" && p.base < SUMMIT.h - 1.05) { toast(tr("antennaHill"), 3); sfx.denied(); return false; }
  if (type === "bed" && bedObj()) { const old = bedObj(); removeLandObj(old); inv.bed = (inv.bed || 0) + 1; toast(tr("bedMoved"), 2.4); }
  const rot = Math.round((P.yaw + Math.PI) / (Math.PI / 2)) * (Math.PI / 2);
  const o = addLandObj(type, p.x, p.y, p.z, p.base, undefined);
  o.data.rot = rot; o.mesh.rotation.y = rot;
  inv[type]--; sfx.knock(); swing = 1;
  if (type === "bed") { G.ch3.spawn = { x: o.x, z: o.z, y: o.base + LOBJ_TOP.bed }; toast(tr("spawnSet"), 2.6); if (!G.flags.bedTip) { G.flags.bedTip = true; say("diary", "dBed"); } }
  if (type === "campfire" && !G.flags.fire3) { G.flags.fire3 = true; say("diary", "dFire3"); }
  if (type === "workbench" && !G.flags.bench) { G.flags.bench = true; say("diary", "dBench"); }
  if (type === "planter" && !G.flags.planterTip) { G.flags.planterTip = true; toast(tr("planterTip"), 3); }
  if (type === "antenna") antennaUp();
  renderHotbar(); setHeld(); renderGoals(); checkShelter(); saveSoon();
  return true;
}
const digHold = { key: null, t: 0, done: false };
function digTarget() { // what R would remove now: a land object or a block, or why not
  if (a3.kind === "obj" && a3.obj) return { obj: a3.obj, time: 0.6 };
  if (a3.kind !== "block" || !a3.block || a3.block.t > REACH3) return null;
  const b = a3.block;
  if (b.y <= -1) return { why: "digBottom" };
  if (objsOn(b.x, b.y, b.z).length) return { why: "digUnder" };
  const hard = b.c.t === "rock" || b.c.t === "stone";
  if (hard && sel !== "pickaxe" && !(b.c.p && b.c.t === "stone")) return { why: "needPick", block: b };
  return { block: b, time: (DIG_T[b.c.t] ?? 0.6) * (sel === "pickaxe" && hard ? 0.8 : sel === "axe" && (b.c.t === "wood" || b.c.t === "thatch") ? 0.6 : 1) * (b.c.h < 1 ? 0.6 : 1) };
}
function updateRemove3(dt) {
  const ringEl = $("ring");
  const tg = btn.r && !digHold.done && !ui.panel && !dead ? digTarget() : null;
  const id = tg ? (tg.obj ? "o" + lkey(tg.obj.x, tg.obj.y, tg.obj.z) : tg.block ? `b${tg.block.x},${tg.block.y},${tg.block.z}` : null) : null;
  if (tg && tg.why && digHold.why !== tg.why) { digHold.why = tg.why; toast(tr(tg.why), 2); sfx.denied(); }
  if (!tg || !tg.time) { digHold.t = 0; digHold.key = null; ringEl.style.opacity = "0"; aimEdge3.visible = false; return; }
  if (digHold.key !== id) { digHold.key = id; digHold.t = 0; }
  digHold.t += dt;
  const k = Math.min(1, digHold.t / tg.time);
  ringEl.style.opacity = "1";
  ringEl.querySelector(".fg").style.strokeDashoffset = String(113.1 * (1 - k));
  aimEdge3.visible = true;
  if (tg.obj) { aimEdge3.position.set(tg.obj.x, tg.obj.base + 0.5, tg.obj.z); aimEdge3.scale.set(0.9, tg.obj.type === "antenna" ? 6 : 1, 0.9); }
  else { const b = tg.block; aimEdge3.position.set(b.x, b.y - 0.5 + b.c.h / 2, b.z); aimEdge3.scale.set(1, b.c.h, 1); }
  aimEdge3.material.opacity = 0.5 + 0.5 * k;
  if (Math.random() < dt * 8 && tg.block) { const b = tg.block; burst(b.x + (Math.random() - 0.5) * 0.6, b.y - 0.5 + b.c.h, b.z + (Math.random() - 0.5) * 0.6, DIG_COL[b.c.t] || 0xcfb07a, 2, 1.2, 0.7); }
  if (k < 1) return;
  digHold.done = true; digHold.key = null; ringEl.style.opacity = "0"; aimEdge3.visible = false; swing = 1;
  if (tg.obj) { pickUpObj(tg.obj); return; }
  const b = tg.block;
  setCell(b.x, b.y, b.z, null); voxDirty = true;
  const item = ITEM_OF[b.c.t], got = { [item]: 1 };
  if (!b.c.p && b.c.t === "grass" && (Math.random() < 0.15 || !G.flags.potatoDug)) { G.flags.potatoDug = true; got.seedPotato = 1; }
  give(got);
  (b.c.t === "rock" || b.c.t === "stone" ? sfx.mine : sfx.dig).call(sfx);
  burst(b.x, b.y, b.z, DIG_COL[b.c.t] || 0xcfb07a, 12, 2.4, 1.2);
  G.count.dug = (G.count.dug || 0) + 1;
  checkShelter(); saveSoon();
}
const DIG_COL = { sand: 0xf0d79a, clay: 0xb5764f, grass: 0x6dbd45, dirt: 0xa0744b, rock: 0x9a988f, stone: 0x9a988f, wood: 0xcf9b5c, thatch: 0xd4b95e };
function pickUpObj(o) {
  const got = { [o.type]: 1 };
  if (o.type === "chest") for (const [k, n] of Object.entries(o.data.items || {})) got[k] = (got[k] || 0) + n;
  if (o.type === "planter" && o.data.crop) { const sk = Object.keys(SEED_KIND).find((k) => SEED_KIND[k] === o.data.crop); got[sk] = (got[sk] || 0) + 1; }
  if (o.type === "campfire") for (const g of o.data.grill) if (g) { const k = g.t >= COOK_T[g.kind] ? DONE_OF[g.kind] : g.kind; got[k] = (got[k] || 0) + 1; }
  if (o.type === "bed") G.ch3.spawn = null;
  if (o.type === "antenna") { toast(tr("antennaKeep"), 2); return; }
  removeLandObj(o); give(got); sfx.knock();
  checkShelter(); saveSoon();
}

// ---- object actions on land (the raft's campfire, catcher and chest actions, plus the new ones) ----
function objAction3(o, it) {
  if (o.type === "workbench") return { label: raw("actBench"), run: () => openPanel("craft") };
  if (o.type === "bed") {
    const night = isNightNow();
    return { label: raw(night ? "actSleep" : "actBedDay"), run: () => useBed(o) };
  }
  if (o.type === "torch") return { label: raw("actTorch"), run: null };
  if (o.type === "antenna") return { label: raw("actAntenna"), run: () => toggleMap(true) };
  if (o.type === "planter") {
    const d = o.data;
    if (!d.crop) {
      if (SEED_KIND[it] && inv[it] > 0) return { label: raw("actPlant", { x: raw("it_" + it) }), run: () => plant(o, it) };
      return { label: raw("actPlanterEmpty"), run: null };
    }
    if (d.g >= 1) return { label: raw("actHarvest", { x: raw("crop_" + d.crop) }), run: () => harvest(o) };
    const wet = G.time < d.wetUntil;
    if (it === "cupWater" && inv.cupWater > 0) return { label: raw("actWater"), run: () => waterPlanter(o) };
    return { label: raw(wet ? "actGrowing" : "actDry", { p: Math.floor(d.g * 100), x: raw("crop_" + d.crop) }), run: null };
  }
  return objAction(o, it);
}
const isNightNow = () => { const ph = dayPhase(); return ph > 0.66 || ph < 0.02; };
function plant(o, it) {
  inv[it]--; o.data.crop = SEED_KIND[it]; o.data.g = 0; o.data.wetUntil = Math.max(o.data.wetUntil, -1);
  sfx.dig(); updatePlanter(o, 0); renderHotbar(); setHeld();
  toast(tr("planted", { x: tr("crop_" + o.data.crop) }), 2.6);
  if (!G.flags.planted) { G.flags.planted = true; say("diary", "dPlanted"); }
}
function waterPlanter(o) {
  inv.cupWater--; inv.cup = (inv.cup || 0) + 1;
  o.data.wetUntil = G.time + DAY * 1.02;
  sfx.splash(0.4); burst(o.x, o.base + 0.6, o.z, 0x7fd7ea, 8, 1.2, 0.7);
  updatePlanter(o, 0); toast(tr("watered"), 2.2); renderHotbar(); setHeld();
}
function harvest(o) {
  const kind = o.data.crop, got = { ...HARVEST[kind] };
  if (isHome("lena")) { const food = Object.keys(got)[0]; got[food]++; G.count.lenaExtra = (G.count.lenaExtra || 0) + 1; }
  give(got); sfx.pop(); setTimeout(() => sfx.pop(), 90);
  burst(o.x, o.base + 0.7, o.z, 0x6fc046, 10, 1.8, 0.8);
  o.data.crop = null; o.data.g = 0; updatePlanter(o, 0);
  G.count.harvested = (G.count.harvested || 0) + 1;
  if (!G.goals.crop) { goalDone("crop"); say("diary", "dCrop"); }
  saveSoon();
}
function updatePlanter(o, dt) {
  const d = o.data;
  if (rainK > 0.3) d.wetUntil = Math.max(d.wetUntil, G.time + DAY * 0.4);
  const lena = isHome("lena"); // the gardener: everything stays watered and grows faster
  if (lena && d.crop) d.wetUntil = Math.max(d.wetUntil, G.time + DAY * 0.3);
  const wet = G.time < d.wetUntil;
  if (d.crop && d.g < 1 && wet && dt > 0) {
    const was = d.g;
    d.g = Math.min(1, d.g + (dt * (lena ? LENA_GROW : 1)) / (GROW_DAYS[d.crop] * DAY));
    if (was < 1 && d.g >= 1) { toast(tr("ripe", { x: tr("crop_" + d.crop) }), 2.6); sfx.goal(); }
  }
  const stage = !d.crop ? 0 : d.g >= 1 ? 3 : d.g < 0.04 ? 0 : d.g < 0.5 ? 1 : 2;
  setCrop(o.mesh, d.crop, stage, wet);
}
function growAll(sec) { // crops while you sleep
  for (const o of landObjsOf("planter")) {
    const d = o.data; if (!d.crop || d.g >= 1) continue;
    const wetLeft = Math.max(0, d.wetUntil - G.time);
    const lena = isHome("lena");
    d.g = Math.min(1, d.g + (lena ? sec * LENA_GROW : Math.min(sec, wetLeft)) / (GROW_DAYS[d.crop] * DAY));
    d.wetUntil -= 0; updatePlanter(o, 0);
  }
}

// ---- the bed: respawn point and sleeping through the night ----
let sleeping = null;
function useBed(o) {
  G.ch3.spawn = { x: o.x, z: o.z, y: o.base + LOBJ_TOP.bed };
  if (!isNightNow()) { toast(tr("spawnSet"), 2.4); sfx.pop(); return; }
  sleeping = { t: 0, done: false };
  $("fade").classList.add("on"); sfx.snore();
  P.pos.set(o.x, o.base + LOBJ_TOP.bed + 0.02, o.z); P.vel.set(0, 0, 0);
}
function updateSleep(dt) {
  if (!sleeping) return;
  sleeping.t += dt;
  if (!sleeping.done && sleeping.t > 1.3) {
    sleeping.done = true;
    const abs = phaseAbs(), target = (dayPhase() > 0.5 ? Math.floor(abs) + 1 : Math.floor(abs)) + 0.03;
    const skip = Math.max(0, (target - abs) * DAY);
    growAll(skip);
    G.time += skip;
    const s = G.stats; s.food = Math.max(5, s.food - 12); s.water = Math.max(5, s.water - 15); s.hp = Math.min(100, s.hp + 35);
    if (G.ch2?.pet) G.ch2.pet.food = Math.max(10, G.ch2.pet.food - 10);
    G.count.nights = (G.count.nights || 0) + 1;
    applyLook(); renderStats();
    say("diary", G.count.nights === 1 ? "dSlept1" : "dSlept");
  }
  if (sleeping.t > 2.2) { $("fade").classList.remove("on"); sleeping = null; saveSoon(); }
}

// ---- shelter: a placed floor under the bed, a placed roof 2-4 blocks above it, walls on 3 of 4 sides ----
function shelterState() {
  const bed = bedObj();
  if (!bed) return { bed: false };
  const { x, y, z } = bed;
  const same = cellAt(x, y, z), below = cellAt(x, y - 1, z);
  const floor = !!((same && same.p) || (below && below.p));
  let roof = false;
  for (let yy = y + 2; yy <= y + 4; yy++) if (cellAt(x, yy, z)?.p) roof = true;
  let walls = 0;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= 4; k++) if (cellAt(x + dx * k, y, z + dz * k) || cellAt(x + dx * k, y + 1, z + dz * k)) { walls++; break; }
  return { bed: true, floor, roof, walls, ok: floor && roof && walls >= 3 };
}
function checkShelter() {
  if (!isCh3() || G.goals.shelter) return;
  if (shelterState().ok) { goalDone("shelter"); say("diary", "dShelter"); checkCh3End(); }
}

// ---- gathering: palms, bushes, rocks, stones, wild plants, the wreck ----
const PROP_HITS = { palm: 4, bush: 2, rock: 5 };
const chops = {}; // prop id -> hits so far
function gatherProp(p, tool) {
  const g = groundTop(p.x, p.z);
  if (p.kind === "pebble") { G.ch3.gone[p.id] = G.time; refreshProps(); give({ stone: 1 }); sfx.mine(); burst(p.x, g + 0.2, p.z, 0x9a988f, 6, 1.2, 0.7); return true; }
  if (p.kind === "wildPotato") { G.ch3.gone[p.id] = G.time; refreshProps(); give({ seedPotato: 2, potato: 1 }); sfx.dig(); burst(p.x, g + 0.2, p.z, 0xa0744b, 10, 1.6, 0.8); seedFound(); return true; }
  if (p.kind === "wildBanana") { G.ch3.gone[p.id] = G.time; refreshProps(); give({ seedBanana: 1, banana: 2 }); sfx.rustle(); burst(p.x, g + 1, p.z, 0x6fc046, 10, 1.6, 0.8); seedFound(); return true; }
  if (p.kind === "wreck") {
    if (G.ch3.salvage >= 4) { toast(tr("wreckEmpty"), 2); sfx.denied(); return false; }
    G.ch3.salvage++; give(G.ch3.salvage === 1 ? { scrap: 3, rope: 1, nails: 2 } : { scrap: 2, rope: 1 }); sfx.knock(); sfx.scrape();
    burst(p.x, g + 0.8, p.z, 0xad9c84, 10, 2, 0.9);
    if (G.ch3.salvage === 1) say("diary", "dWreck3");
    return true;
  }
  if (p.kind === "palm" && tool !== "axe" && tool !== "knife") { toast(tr("needAxe"), 2.2); sfx.denied(); return false; }
  if (p.kind === "rock" && tool !== "pickaxe") { toast(tr("needPick"), 2.2); sfx.denied(); return false; }
  chops[p.id] = (chops[p.id] || 0) + (p.kind === "palm" ? (tool === "axe" ? 1 : 0.55) : 1);
  const info = PROP_INFO.get(p.id);
  if (p.kind === "palm") { sfx.chop(); burst(p.x, g + 1.2, p.z, 0xb9834a, 8, 2.2, 0.9); shakeK = Math.max(shakeK, 0.12); if (info) burst(info.tx, info.top, info.tz, 0x6fc046, 5, 1.5, 1.2); }
  else if (p.kind === "bush") { sfx.rustle(); burst(p.x, g + 0.6, p.z, 0x5c9c35, 10, 2, 0.9); }
  else { sfx.mine(); burst(p.x, g + 0.6, p.z, 0xd8dde0, 8, 2.6, 0.6); give({ stone: 1 }); }
  if (chops[p.id] + 1e-6 < PROP_HITS[p.kind]) return true;
  chops[p.id] = 0;
  G.ch3.gone[p.id] = G.time; refreshProps();
  if (p.kind === "palm") {
    const got = { plank: 4, leaf: 3, coconut: 1 };
    if (!G.flags.palmSeed || Math.random() < 0.35) { G.flags.palmSeed = true; got.seedCoco = 1; }
    give(got); fallingPalm(p, info); G.count.palms = (G.count.palms || 0) + 1;
    if (!G.flags.chop1) { G.flags.chop1 = true; say("diary", "dChop"); }
  } else if (p.kind === "bush") {
    const got = { leaf: 2 };
    if (!G.flags.bushSeed || Math.random() < 0.3) { G.flags.bushSeed = true; got.seedBanana = 1; }
    give(got);
  } else { give({ stone: 1 }); }
  if (got1Seed()) seedFound();
  saveSoon();
  return true;
}
const got1Seed = () => inv.seedCoco > 0 || inv.seedBanana > 0 || inv.seedPotato > 0;
function seedFound() { if (!G.flags.seedTip) { G.flags.seedTip = true; say("diary", "dSeeds"); } }
// a palm crashing down (a quick animation of a trunk and a crown)
const fallers = [];
function fallingPalm(p, info) {
  const g = new THREE.Group(), h = info ? info.top - groundTop(p.x, p.z) : 6;
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.5, h, 0.5), mat("log")); trunk.position.y = h / 2; g.add(trunk);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 2.4), mat("palmLeaf")); crown.position.y = h; g.add(crown);
  g.position.set(p.x, groundTop(p.x, p.z), p.z);
  const a = Math.atan2(P.pos.x - p.x, P.pos.z - p.z) + Math.PI / 2 + 0.6; g.rotation.y = a;
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  scene.add(g); fallers.push({ g, t: 0, h }); sfx.fall();
}
function updateFallers(dt) {
  for (let i = fallers.length - 1; i >= 0; i--) {
    const f = fallers[i]; f.t += dt;
    const k = Math.min(1, f.t / 1.1);
    f.g.rotation.z = k * k * 1.45;
    if (f.t > 1.1 && !f.boom) { f.boom = true; shakeK = Math.max(shakeK, 0.3); const c = f.g.localToWorld(new THREE.Vector3(0, f.h * 0.8, 0)); burst(c.x, c.y + 0.3, c.z, 0x6fc046, 16, 3, 1.3); sfx.thud(); }
    if (f.t > 1.9) { scene.remove(f.g); fallers.splice(i, 1); }
  }
}
let regrowT = 0;
function updateRegrow(dt) {
  regrowT -= dt; if (regrowT > 0) return; regrowT = 3;
  let changed = false;
  for (const [id, when] of Object.entries(G.ch3.gone)) {
    const p = PROPS[+id]; if (!p) continue;
    if (G.time - when > REGROW[p.kind] * DAY && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) > 2.5) { delete G.ch3.gone[id]; changed = true; }
  }
  if (changed) refreshProps();
}

// ---- bags with your things (death on land) ----
const bags3 = [];
function addBag(x, y, z, items) {
  const mesh = makeBag(); mesh.position.set(x, y, z); mesh.rotation.y = Math.random() * 6; scene.add(mesh);
  const b = { x, y, z, items, mesh }; bags3.push(b); return b;
}
function takeBag(b) {
  give(b.items); scene.remove(b.mesh); bags3.splice(bags3.indexOf(b), 1);
  sfx.pop(); setTimeout(() => sfx.pop(), 90); say("diary", "dGotBag"); saveSoon();
}
function bagSpot(x, z, y) { // where you fell, or the nearest beach if you drowned
  const top = floorAt(x, z, y + 0.6);
  if (top !== null && top > 0.1 && islandLandAt(x, z)) return { x, y: top, z };
  const l = Math.hypot(x, z) || 1;
  for (let d = l; d > 0; d -= 0.5) { const px = (x / l) * d, pz = (z / l) * d, tp = topAt(px, pz); if (tp !== null && tp > 0.1) return { x: px, y: tp, z: pz }; }
  return { x: LANDING.x, y: topAt(LANDING.x, LANDING.z - 4) ?? 0.5, z: LANDING.z - 4 };
}
function respawn3() {
  const items = {};
  for (const [k, n] of Object.entries(inv)) if (k !== "hook" && n > 0) { items[k] = n; inv[k] = 0; }
  if (Object.keys(items).length) { const s = bagSpot(dead.x, dead.z, dead.y); addBag(s.x, s.y, s.z, items); }
  const sp = G.ch3.spawn && bedObj() ? G.ch3.spawn : null;
  if (sp) P.pos.set(sp.x, sp.y + 0.05, sp.z);
  else { const y = topAt(LANDING.x, LANDING.z - 4) ?? 0.5; P.pos.set(LANDING.x, y + 0.05, LANDING.z - 4); }
  P.vel.set(0, 0, 0); P.onGround = false; P.inWater = false; P.waterT = 0;
  if (isCh4()) raftHomeIfLost();
  const s = G.stats; s.hp = 70; s.food = Math.max(s.food, 45); s.water = Math.max(s.water, 45);
  if (shark.state === "hunt" || shark.state === "bite") { shark.hit(); shark.flash = 0; }
  dead = null; $("death").classList.remove("show");
  sel = "hook"; setHeld(); renderHotbar(); renderStats(); renderGoals();
  say("diary", Object.keys(items).length ? (sp ? "dRespawnBed" : "dRespawnBeach") : "dRespawnEmpty");
  saveGame();
}

// ---- the bow and arrows ----
const bow = { draw: 0, drawing: false, sndT: 0 };
const arrows3 = [];
function startDraw() {
  if (!(inv.arrow > 0)) { toast(tr("noArrows"), 2.4); sfx.denied(); return; }
  bow.drawing = true; bow.draw = 0; sfx.bowDraw();
}
function releaseBow() {
  if (!bow.drawing) return;
  bow.drawing = false;
  if (bow.draw < 0.12 || !(inv.arrow > 0)) { bow.draw = 0; return; }
  inv.arrow--;
  camera.updateMatrixWorld(true); camera.getWorldDirection(_fw);
  const mesh = makeArrow(); scene.add(mesh);
  const pos = camera.position.clone().addScaledVector(_fw, 0.6); pos.y -= 0.08;
  const a = { mesh, pos, vel: _fw.clone().multiplyScalar(13 + 25 * bow.draw), stuck: false, power: bow.draw, age: 0 };
  arrows3.push(a);
  if (arrows3.length > 24) { const old = arrows3.find((q) => q.stuck); if (old) { scene.remove(old.mesh); arrows3.splice(arrows3.indexOf(old), 1); } }
  sfx.bowShot(); bow.draw = 0; swing = 0.6;
  G.count.arrows = (G.count.arrows || 0) + 1;
  renderHotbar();
}
const _ap = new THREE.Vector3();
function segHit(a, b, cx, cy, cz, r) { // segment a->b against a sphere
  _ap.subVectors(b, a); const l2 = _ap.lengthSq() || 1;
  const k = Math.max(0, Math.min(1, ((cx - a.x) * _ap.x + (cy - a.y) * _ap.y + (cz - a.z) * _ap.z) / l2));
  return Math.hypot(a.x + _ap.x * k - cx, a.y + _ap.y * k - cy, a.z + _ap.z * k - cz) < r;
}
function updateArrows(dt) {
  if (bow.drawing) {
    if (!btn.l || sel !== "bow") releaseBow();
    else bow.draw = Math.min(1, bow.draw + dt / 0.75);
  }
  for (let i = arrows3.length - 1; i >= 0; i--) {
    const a = arrows3[i];
    if (a.stuck) {
      if (Math.hypot(a.mesh.position.x - P.pos.x, a.mesh.position.z - P.pos.z) < 0.9 && Math.abs(a.mesh.position.y - P.pos.y) < 1.6) { pickArrow(a); }
      continue;
    }
    a.age += dt;
    const prev = a.pos.clone();
    a.vel.y -= 9.8 * dt;
    a.pos.addScaledVector(a.vel, dt);
    a.mesh.position.copy(a.pos); a.mesh.lookAt(_ap.copy(a.pos).add(a.vel)); // the arrow's +z points along its flight
    let hit = null;
    for (const b of boars) if (!b.dead && segHit(prev, a.pos, b.x, b.y + 0.55, b.z, 0.62)) hit = b;
    for (const c of crabs) if (!c.dead && segHit(prev, a.pos, c.x, c.y + 0.15, c.z, 0.35)) hit = c;
    if (hit) { hurtAnimal(hit, a.power > 0.75 ? 2 : 1, a.vel); sfx.thud(); dropArrow(a, hit.x, hit.y + 0.05, hit.z, Math.random() < 0.7); arrows3.splice(arrows3.indexOf(a), 1); continue; }
    if (isCh4() && shark.state !== "flee") { const h = shark.head(_h); if (segHit(prev, a.pos, h.x, h.y, h.z, 1.0)) { hitShark(); splashAt(a.pos.x, a.pos.z, 6, 1.4); scene.remove(a.mesh); arrows3.splice(i, 1); continue; } }
    const top = solidTopAt(a.pos.x, a.pos.y, a.pos.z);
    if (top !== null) { a.stuck = true; a.pos.addScaledVector(a.vel, -0.25 * dt); a.mesh.position.copy(a.pos); sfx.thud(); continue; }
    if (a.pos.y < waveH(a.pos.x, a.pos.z, t) && !islandLandAt(a.pos.x, a.pos.z)) { splashAt(a.pos.x, a.pos.z, 5, 1.2); sfx.splash(0.3); scene.remove(a.mesh); arrows3.splice(i, 1); continue; }
    if (a.age > 8) { scene.remove(a.mesh); arrows3.splice(i, 1); }
  }
}
function dropArrow(a, x, y, z, keep) {
  if (!keep) { scene.remove(a.mesh); return; }
  const n = { mesh: a.mesh, pos: new THREE.Vector3(x, y, z), vel: new THREE.Vector3(), stuck: true, power: 0, age: 0 };
  a.mesh.position.set(x + 0.3, (topAt(x, z) ?? y) + 0.05, z); a.mesh.rotation.set(0, Math.random() * 6, 0); a.mesh.rotateX(-1.5);
  arrows3.push(n);
}
function pickArrow(a) { scene.remove(a.mesh); arrows3.splice(arrows3.indexOf(a), 1); inv.arrow = (inv.arrow || 0) + 1; sfx.pop(); renderHotbar(); }

// ---- wildlife ----
const crabs = [], boars = [], gulls = [];
const CRAB_SPOTS = [[-6, 14], [2, 13], [8, 10.5], [-12, 10], [14, 9.5], [-17, 2], [12, -9], [-3, -14]];
const BOAR_HOMES = [[-9, -6], [3, -4], [-12, 2]];
function beachSpot() { // a random sand spot near the water
  for (let i = 0; i < 40; i++) {
    const [x, z] = CRAB_SPOTS[Math.floor(Math.random() * CRAB_SPOTS.length)], px = x + (Math.random() - 0.5) * 3, pz = z + (Math.random() - 0.5) * 3;
    const tp = topAt(px, pz); if (tp !== null && tp <= 1.05 && tp > 0.1) return { x: px, z: pz, y: tp };
  }
  return { x: CRAB_SPOTS[0][0], z: CRAB_SPOTS[0][1], y: topAt(CRAB_SPOTS[0][0], CRAB_SPOTS[0][1]) ?? 0.5 };
}
function spawnAnimals() {
  if (crabs.length) return;
  for (let i = 0; i < 5; i++) { const s = beachSpot(); const c = { kind: "crab", mesh: makeCrab(), x: s.x, z: s.z, y: s.y, yaw: Math.random() * 6, dir: 1, t: Math.random() * 3, walk: 0, moving: false, pinchT: 0, pinchK: 0, hp: 1, dead: false, respawnAt: 0 }; scene.add(c.mesh); crabs.push(c); }
  BOAR_HOMES.forEach(([x, z], i) => { const y = topAt(x, z) ?? 1; const b = { kind: "boar", mesh: makeBoar(), x, z, y, home: { x, z }, yaw: i * 2, speed: 0, state: "wander", t: Math.random() * 3, tx: x, tz: z, hp: 3, brave: i === 1, dead: false, deadT: 0, respawnAt: 0, cd: 0 }; scene.add(b.mesh); boars.push(b); });
  for (let i = 0; i < 7; i++) {
    const sit = i >= 5, s = beachSpot();
    const gl = { kind: "gull", mesh: makeGull(), a: Math.random() * 6, r: 9 + Math.random() * 9, h: 9 + Math.random() * 6, w: (0.25 + Math.random() * 0.2) * (i % 2 ? 1 : -1), cx: (Math.random() - 0.5) * 16, cz: 4 + Math.random() * 8, flap: Math.random() * 6, sit, x: s.x, z: s.z, y: s.y, vy: 0, t: 0 };
    gl.mesh.scale.setScalar(1.2); scene.add(gl.mesh); gulls.push(gl);
  }
}
const groundFor = (x, z, y) => { const f = floorAt(x, z, y + 1.05); return f; };
function moveAnimal(a, dx, dz, dt, minH = 0.4, maxStep = 1.05) {
  const nx = a.x + dx * dt, nz = a.z + dz * dt;
  const g = groundFor(nx, nz, a.y);
  if (g === null || g < minH || g - a.y > maxStep || a.y - g > 2.5 || !islandLandAt(nx, nz)) return false;
  if (propSolid(nx, a.y + 0.2, nz) !== null) return false;
  for (const o of landObjs.values()) if (Math.abs(o.x - nx) < 0.6 && Math.abs(o.z - nz) < 0.6 && LOBJ_TOP[o.type] > 0.3) return false;
  a.x = nx; a.z = nz; a.y += (g - a.y) * Math.min(1, dt * 14);
  if (Math.abs(g - a.y) < 0.02) a.y = g;
  return true;
}
function hurtAnimal(a, dmg, dir) {
  if (a.dead) return;
  a.hp -= dmg;
  burst(a.x, a.y + (a.kind === "boar" ? 0.7 : 0.2), a.z, 0xd9474f, 6, 2, 0.7);
  if (a.kind === "crab") {
    a.dead = true; a.respawnAt = G.time + DAY * 0.4; a.mesh.visible = false; give({ meat: 1 }); sfx.pop(); G.count.crabs = (G.count.crabs || 0) + 1;
    burst(a.x, a.y + 0.15, a.z, 0xe0553a, 10, 2, 0.8); return;
  }
  sfx.squeal();
  if (a.hp <= 0) { a.dead = true; a.deadT = 0; a.speed = 0; G.count.boars = (G.count.boars || 0) + 1; a.respawnAt = G.time + DAY * 0.8; if (!G.flags.boar1) { G.flags.boar1 = true; say("diary", "dBoarDown"); } return; }
  a.state = a.brave || Math.random() < 0.4 ? "charge" : "flee"; a.t = a.state === "charge" ? 5 : 4;
  if (dir) { a.x += dir.x * 0.02; a.z += dir.z * 0.02; }
}
let crabToastT = 0, petGrowlT = 0;
function updateAnimals(dt) {
  crabToastT -= dt;
  const px = P.pos.x, pz = P.pos.z, onLandP = !P.inWater && !dead && !sleeping;
  for (const c of crabs) {
    if (c.dead) { if (G.time > c.respawnAt && Math.hypot(px - c.x, pz - c.z) > 12) { const s = beachSpot(); Object.assign(c, { x: s.x, z: s.z, y: s.y, dead: false, hp: 1 }); c.mesh.visible = true; } continue; }
    const d = Math.hypot(px - c.x, pz - c.z);
    c.t -= dt; c.pinchT -= dt; c.pinchK = Math.max(0, c.pinchK - dt * 3);
    let vx = 0, vz = 0;
    c.shy = (c.shy || 0) - dt;
    if (c.shy > 0 && d < 7) { // after a pinch it scuttles off for a while (a nuisance, not a danger)
      vx = ((c.x - px) / (d || 1)) * 1.1; vz = ((c.z - pz) / (d || 1)) * 1.1;
      c.yaw = Math.atan2(px - c.x, pz - c.z) + Math.PI / 2;
    } else if (d < 4.5 && onLandP && Math.abs(P.pos.y - c.y) < 1.2 && c.shy <= 0) { // curious: it scuttles up to your feet, sideways
      if (d > 0.75) { vx = ((px - c.x) / d) * 0.9; vz = ((pz - c.z) / d) * 0.9; }
      c.yaw = Math.atan2(px - c.x, pz - c.z) + Math.PI / 2;
      if (d < 1.0 && c.pinchT <= 0) {
        c.pinchT = 2.4; c.pinchK = 1; c.shy = 7 + Math.random() * 5; sfx.pinch(); damage(3); hurtK = 0.5;
        if (crabToastT <= 0) { crabToastT = 8; toast(tr("crabPinch"), 2.2); }
        if (!G.flags.crab1) { G.flags.crab1 = true; say("diary", "dCrab"); }
      }
    } else {
      if (c.t <= 0) { c.t = 1.5 + Math.random() * 2.5; c.moving = Math.random() < 0.65; c.dir = Math.random() < 0.5 ? 1 : -1; if (Math.random() < 0.3) c.yaw += (Math.random() - 0.5) * 1.5; }
      if (c.moving) { vx = Math.sin(c.yaw - Math.PI / 2) * c.dir * 0.7; vz = Math.cos(c.yaw - Math.PI / 2) * c.dir * 0.7; } // it walks along its body (sideways)
    }
    if (vx || vz) { if (!moveAnimal(c, vx, vz, dt, 0.05, 0.6)) { c.dir *= -1; c.t = Math.min(c.t, 0.5); } else c.walk += dt; }
    c.mesh.position.set(c.x, c.y, c.z); c.mesh.rotation.y = c.yaw;
    animateCrab(c.mesh, c.walk, c.pinchK, t);
  }
  for (const b of boars) {
    if (b.dead) {
      b.deadT += dt;
      if (b.deadT < 1.4) { animateBoar(b.mesh, 0, t, dt, Math.min(1, b.deadT * 2)); b.mesh.position.set(b.x, b.y, b.z); }
      else if (b.mesh.visible) { b.mesh.visible = false; burst(b.x, b.y + 0.4, b.z, 0xffffff, 12, 2, 1.2); give({ meat: 2 }); sfx.pop(); }
      if (G.time > b.respawnAt && Math.hypot(px - b.home.x, pz - b.home.z) > 14) { Object.assign(b, { x: b.home.x, z: b.home.z, y: topAt(b.home.x, b.home.z) ?? 1, dead: false, hp: 3, state: "wander", deadT: 0 }); b.mesh.visible = true; b.mesh.rotation.z = 0; }
      continue;
    }
    const d = Math.hypot(px - b.x, pz - b.z);
    b.t -= dt; b.cd -= dt;
    if (b.state === "wander" && onLandP && d < 9 && Math.abs(P.pos.y - b.y) < 3) {
      if (!G.flags.boarSeen) { G.flags.boarSeen = true; say("diary", "dBoar"); }
      if (b.brave && d < 6.5 && b.cd <= 0) { b.state = "charge"; b.t = 5; sfx.grunt(); }
      else if (!b.brave && d < 6) { b.state = "flee"; b.t = 3.5; sfx.grunt(); }
    }
    let sp = 0, dirx = 0, dirz = 0;
    if (b.state === "wander") {
      const dd = Math.hypot(b.tx - b.x, b.tz - b.z);
      if (b.t <= 0 || dd < 0.3) { b.t = 3 + Math.random() * 4; const a = Math.random() * 6.3, r = Math.random() * 5; b.tx = b.home.x + Math.cos(a) * r; b.tz = b.home.z + Math.sin(a) * r; b.pause = Math.random() < 0.4; }
      if (!b.pause && dd > 0.3) { sp = 1.1; dirx = (b.tx - b.x) / dd; dirz = (b.tz - b.z) / dd; }
    } else if (b.state === "flee") {
      sp = 4.6; dirx = (b.x - px) / (d || 1); dirz = (b.z - pz) / (d || 1);
      if (b.t <= 0 || d > 14) { b.state = "wander"; b.t = 0; }
    } else if (b.state === "charge") {
      sp = 5.4; dirx = (px - b.x) / (d || 1); dirz = (pz - b.z) / (d || 1);
      if (d < 1.15 && onLandP) { // the hit: it knocks you back and trots off
        damage(12); P.vel.x += dirx * 7; P.vel.z += dirz * 7; P.vel.y = 3.5; P.onGround = false; shakeK = Math.max(shakeK, 0.6);
        sfx.grunt(); toast(tr("boarHit"), 2.4); b.state = "retreat"; b.t = 3; b.cd = 7;
      }
      if (b.t <= 0 || !onLandP || d > 16) { b.state = "retreat"; b.t = 2; b.cd = 5; }
    } else if (b.state === "retreat") {
      sp = 2.2; dirx = (b.x - px) / (d || 1); dirz = (b.z - pz) / (d || 1);
      if (b.t <= 0) { b.state = "wander"; b.t = 0; }
    }
    if (sp > 0) {
      if (!moveAnimal(b, dirx * sp, dirz * sp, dt, 0.4, 1.05)) {
        // blocked: slide along one axis, else give up and wander
        if (!moveAnimal(b, dirx * sp, 0, dt) && !moveAnimal(b, 0, dirz * sp, dt)) { if (b.state === "wander") b.t = 0; else if (b.state !== "charge") b.state = "wander"; sp = 0; }
      }
      const want = Math.atan2(dirx, dirz);
      b.yaw += angDiff(b.yaw, want) * Math.min(1, dt * (sp > 3 ? 10 : 4));
    }
    b.speed += (sp - b.speed) * Math.min(1, dt * 6);
    if (Math.random() < dt * 0.06 && d < 18) sfx.grunt();
    b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.y = b.yaw;
    animateBoar(b.mesh, b.speed, t, dt, 0);
  }
  for (const g of gulls) {
    if (g.sit) {
      const d = Math.hypot(px - g.x, pz - g.z);
      g.mesh.position.set(g.x, g.y, g.z); animateGull(g.mesh, 0, t, true);
      g.mesh.rotation.y += Math.sin(t * 0.7 + g.a) * dt * 0.5;
      if (d < 4.5 && onLandP) { g.sit = false; g.t = 0; g.vy = 3; sfx.gull(); g.cx = g.x; g.cz = g.z; g.a = Math.atan2(g.z - g.cz, g.x - g.cx); }
      continue;
    }
    g.t += dt;
    if (g.vy > 0) { g.y += g.vy * dt; g.vy -= dt * 0.3; g.x += Math.sin(g.mesh.rotation.y) * 3 * dt; g.z += Math.cos(g.mesh.rotation.y) * 3 * dt; if (g.y > g.h) g.vy = 0; g.flap += dt * 16; }
    else {
      g.a += g.w * dt; g.flap += dt * (Math.sin(g.a * 3) > 0.3 ? 10 : 0.5);
      const tx = g.cx + Math.cos(g.a) * g.r, tz = g.cz + Math.sin(g.a) * g.r;
      g.x += (tx - g.x) * Math.min(1, dt * 1.5); g.z += (tz - g.z) * Math.min(1, dt * 1.5); g.y += (g.h + Math.sin(g.t * 0.5) - g.y) * dt;
      g.mesh.rotation.y = Math.atan2(-Math.sin(g.a) * Math.sign(g.w), Math.cos(g.a) * Math.sign(g.w));
      if (Math.random() < dt * 0.04 && Math.hypot(px - g.x, pz - g.z) < 30) sfx.gull();
      // the ones that were sitting land again after a while
      if (g.t > 25 && gulls.indexOf(g) >= 5) { const s = beachSpot(); if (Math.hypot(px - s.x, pz - s.z) > 8) { Object.assign(g, { sit: true, x: s.x, z: s.z, y: s.y }); } }
    }
    g.mesh.position.set(g.x, g.y, g.z); animateGull(g.mesh, g.flap, t, false);
  }
}

// ---- the pet on land ----
const zzz = (() => { const c = document.createElement("canvas"); c.width = 32; c.height = 16; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.font = "bold 14px system-ui"; g.fillText("z", 2, 14); g.font = "bold 10px system-ui"; g.fillText("z", 14, 9); g.font = "bold 7px system-ui"; g.fillText("z", 23, 6); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); s.scale.set(0.5, 0.25, 1); s.visible = false; scene.add(s); return s; })();
const DIG_LOOT = [{ stone: 1 }, { seedPotato: 1 }, { clay: 1 }, { scrap: 1 }, { rope: 1 }, { seedBanana: 1 }, { coconut: 1 }, { stone: 2 }, { scrap: 1 }, { seedCoco: 1 }];
function placePetLand() {
  const c2 = G.ch2;
  if (!c2?.pet.kind || c2.pet.state !== "land") return;
  if (!PET.mesh || PET.mesh.userData.kind !== c2.pet.kind) buildPet(c2.pet.kind);
  scene.add(PET.mesh);
  const p = G.ch3.pet; p.y = topAt(p.x, p.z) ?? 0.5;
  PET.mesh.position.set(p.x, p.y, p.z);
  PET.digNext = 50 + Math.random() * 30; PET.digT = 0;
}
function updatePet3(dt) {
  for (const h of HEARTS) { h.age += dt; h.s.visible = h.age >= 0 && h.age < 1.4; if (h.s.visible) { h.s.position.y += dt * 0.6; h.s.material.opacity = 1 - h.age / 1.4; } }
  const c2 = G.ch2;
  zzz.visible = false;
  if (!c2 || c2.pet.state !== "land" || !PET.mesh) return;
  const pet = c2.pet, p = G.ch3.pet;
  if (p.y === undefined) p.y = topAt(p.x, p.z) ?? 0.5;
  PET.barkT = Math.max(0, PET.barkT - dt); PET.happyT = Math.max(0, PET.happyT - dt); PET.eatT = Math.max(0, PET.eatT - dt);
  const barkOpen = PET.barkT > 0 ? Math.max(0, Math.sin(PET.barkT * 24)) : 0;
  const voice = (n = 2) => { pet.kind === "dog" ? sfx.bark(n) : n > 2 ? sfx.hiss() : sfx.meow(); PET.barkT = 0.3 * n; };
  pet.food = Math.max(0, pet.food - dt * (100 / 900));
  const sad = pet.food < 30;
  const px = P.pos.x, pz = P.pos.z, d = Math.hypot(px - p.x, pz - p.z);
  let tx = p.x, tz = p.z, face = null, sitHere = false, sleep = false, dig = false;
  petGrowlT -= dt;
  const boar = boars.find((b) => !b.dead && Math.hypot(b.x - p.x, b.z - p.z) < 9);
  const bed = bedObj();
  if (boar) { // it plants its feet between you and the boar and growls
    face = Math.atan2(boar.x - p.x, boar.z - p.z);
    if (petGrowlT <= 0) { petGrowlT = 2.6; if (pet.kind === "dog") { sfx.growl(); setTimeout(() => voice(2), 500); } else voice(3); if (!G.flags.growl) { G.flags.growl = true; toast(tr(pet.kind === "dog" ? "petGrowlDog" : "petGrowlCat"), 2.6); } G.count.growls = (G.count.growls || 0) + 1; }
    if (d > 2.5) { tx = px + (boar.x - px) * 0.15; tz = pz + (boar.z - pz) * 0.15; }
  } else if (bed && (look.night > 0.55 || sleeping) && Math.hypot(bed.x - px, bed.z - pz) < 14) { // by the bed at night
    const a = (bed.data.rot || 0) + Math.PI / 2;
    tx = bed.x + Math.sin(a) * 0.75; tz = bed.z + Math.cos(a) * 0.75;
    if (Math.hypot(tx - p.x, tz - p.z) < 0.25) { sleep = true; face = (bed.data.rot || 0); }
  } else if (PET.digT > 0) {
    PET.digT -= dt; dig = true; face = PET.yaw;
    if (Math.random() < dt * 10) burst(p.x + Math.sin(PET.yaw) * 0.35, p.y + 0.05, p.z + Math.cos(PET.yaw) * 0.35, 0xd8b884, 2, 1.4, 0.6);
    if (PET.digT <= 0) {
      const got = DIG_LOOT[Math.floor(Math.random() * DIG_LOOT.length)];
      give(got, true); const k = Object.keys(got)[0];
      toast(tr("petDug", { x: petName(), y: name(k) }), 2.8); voice(2); PET.happyT = 2; hearts(2);
      G.count.petDigs = (G.count.petDigs || 0) + 1;
      if (!G.flags.petDig) { G.flags.petDig = true; say("diary", "dPetDig"); }
    }
  } else {
    if (d > 2.2) { tx = px - ((px - p.x) / d) * 1.5; tz = pz - ((pz - p.z) / d) * 1.5; }
    else { // close by: it doesn't sit right in front of you (where you look and work), it moves to your side
      const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      if (((p.x - px) * fx + (p.z - pz) * fz) > 0.6 * d && d < 3) { tx = px + Math.cos(P.yaw) * 1.3 - fx * 0.3; tz = pz - Math.sin(P.yaw) * 1.3 - fz * 0.3; }
    }
    face = Math.atan2(px - p.x, pz - p.z);
    PET.digNext = (PET.digNext ?? 60) - dt;
    if (PET.digNext <= 0 && d < 8 && PET.speed < 0.3) { PET.digNext = 80 + Math.random() * 50; PET.digT = 2.4; }
  }
  if (d > 18 && !sleep) { // far behind: it catches up (runs in from behind you)
    const bx = px + Math.sin(P.yaw) * 2, bz = pz + Math.cos(P.yaw) * 2, by = topAt(bx, bz);
    if (by !== null && by > 0.1) { p.x = bx; p.z = bz; p.y = by; }
  }
  if (PET.eatT > 0) { tx = p.x; tz = p.z; }
  const dx = tx - p.x, dz = tz - p.z, dist = Math.hypot(dx, dz);
  let sp = 0;
  if (dist > 0.15 && !dig) {
    const v = Math.min(dist * 3, d > 6 ? 5 : 3), a = { x: p.x, z: p.z, y: p.y };
    if (moveAnimal(a, (dx / dist) * v, (dz / dist) * v, dt, 0.05, 1.1) || moveAnimal(a, (dx / dist) * v, 0, dt, 0.05, 1.1) || moveAnimal(a, 0, (dz / dist) * v, dt, 0.05, 1.1)) { p.x = a.x; p.z = a.z; p.y = a.y; sp = v; face = Math.atan2(dx, dz); PET.stuck = 0; }
    else { PET.stuck = (PET.stuck || 0) + dt; if (PET.stuck > 2.5) { const by = topAt(px, pz); if (by !== null) { p.x = px + 0.8; p.z = pz; p.y = topAt(p.x, p.z) ?? by; } PET.stuck = 0; } }
  }
  const gy = floorAt(p.x, p.z, p.y + 0.3); if (gy !== null) p.y += (gy - p.y) * Math.min(1, dt * 10);
  // keep a little space from your feet
  const fd = Math.hypot(p.x - px, p.z - pz);
  if (fd < 0.5 && fd > 0.001) { const a = { x: p.x, z: p.z, y: p.y }; if (moveAnimal(a, ((p.x - px) / fd) * 1.5, ((p.z - pz) / fd) * 1.5, dt, 0.05, 1.1)) { p.x = a.x; p.z = a.z; p.y = a.y; } }
  PET.speed += (sp - PET.speed) * Math.min(1, dt * 8);
  PET.still = PET.speed < 0.2 ? PET.still + dt : 0;
  if (face !== null) PET.yaw += angDiff(PET.yaw, face) * Math.min(1, dt * 7);
  PET.mesh.position.set(p.x, p.y, p.z); PET.mesh.rotation.y = PET.yaw;
  animatePet(PET.mesh, {
    speed: dig ? 3 : PET.speed, sit: sleep || (PET.still > 0.6 && !boar && !dig) || sitHere, bark: barkOpen, sad: (sad && !PET.happyT) || sleep,
    happy: PET.happyT > 0, pant: !sad && PET.speed > 1, lookUp: PET.happyT > 0 ? 1 : 0,
  }, t, dt);
  if (dig) { PET.mesh.userData.head.rotation.x = 0.8 + Math.sin(t * 20) * 0.1; }
  if (boar) PET.mesh.userData.head.rotation.x = 0.25;
  if (sleep) { PET.mesh.userData.head.rotation.x = 0.9; zzz.visible = true; zzz.position.set(p.x, p.y + 0.85 + Math.sin(t * 1.5) * 0.06, p.z); zzz.material.opacity = 0.6 + 0.4 * Math.sin(t * 2); }
}
function petAction3() {
  const c2 = G.ch2;
  if (!c2 || a3.kind !== "pet") return null;
  const nm = raw("pet_" + (c2.pet.kind || "animal"));
  if (["fish", "cooked", "meat", "cookedMeat"].includes(sel) && inv[sel] > 0) { const k = sel; return { label: raw("actFeed3", { x: nm }), run: () => petFeed(k) }; }
  return { label: raw("actPet", { x: nm }), run: petPet };
}

// ---- torches and fire light: a small pool of point lights given to the nearest flames ----
const torchLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffa04a, 0, 10, 1.5); scene.add(l); return l; });
function updateLights3() {
  const night = Math.max(look.night, stormK * 0.6);
  const torches = landObjsOf("torch").sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
  let i = 0;
  if (sel === "torch" && inv.torch > 0 && night > 0.2) { const l = torchLights[i++]; l.position.copy(camera.position).add(_v.set(0.25, -0.2, 0).applyQuaternion(camera.quaternion)); l.intensity = (0.8 + night * 3) * (0.9 + 0.1 * Math.sin(t * 17)); }
  for (const o of torches) { animateTorch(o.mesh, t, o.x * 3 + o.z); if (i < torchLights.length) { const l = torchLights[i++]; l.position.set(o.x, o.base + 1, o.z); l.intensity = (0.6 + night * 3.4) * (0.9 + 0.1 * Math.sin(t * 13 + o.x)); } }
  for (; i < torchLights.length; i++) torchLights[i].intensity = 0;
  const heldT = heldModels.torch; if (heldT) animateTorch(heldT, t, 1);
}

// ---- fresh water, the antenna and the survivors ----
function drinkPool() {
  if (sel === "cup" && inv.cup > 0) { inv.cup--; inv.cupWater = (inv.cupWater || 0) + 1; sfx.drink(); toast(tr("cupFilled"), 2); renderHotbar(); setHeld(); }
  else { drinkAmount(35); }
  burst(POOL.x + (Math.random() - 0.5), POOL.y + 0.1, POOL.z + (Math.random() - 0.5), 0x7fd7ea, 8, 1.4, 0.7);
  if (!G.goals.water) { goalDone("water"); say("diary", "dWater"); checkCh3End(); }
}
function antennaUp() {
  if (G.ch3.revealed) return;
  G.ch3.revealed = true;
  goalDone("antenna");
  showIslets(true);
  sfx.radio();
  say("radio", "rAntenna1"); say("radio", "rAntenna2"); say("diary", "dAntenna");
  toast(tr("survivorsFound"), 3.4);
  checkCh3End();
}
function updateIslets(dt) {
  for (const i of islets) {
    i.sm.visible = i.g.visible && smokeOn(i);
    if (!i.sm.visible) continue;
    const near = Math.hypot(i.sm.position.x - P.pos.x, i.sm.position.z - P.pos.z) < 40 ? 0.35 : 1; // up close it is a thinner plume
    for (const m of i.sm.children) {
      const u = m.userData; u.k = (u.k + dt * 0.022) % 1;
      const k = u.k, sz = (1.2 + k * 11) * (0.5 + 0.5 * near);
      m.position.set(k * k * 26 + Math.sin(u.r + k * 5) * 2, 1 + k * 85 * (0.6 + 0.4 * near), Math.cos(u.r + k * 4) * 2);
      m.scale.setScalar(sz); m.rotation.y = u.r + k;
      m.material.color.setScalar(0.62 * Math.max(0.4, Math.min(1, look.light / 2.2 + 0.3)));
      m.material.opacity = 0.78 * (1 - k) * Math.min(1, k * 8);
    }
  }
}
function renderMap3() {
  const c3 = G.ch3;
  drawIslandMap($("mapc"), {
    tr, topAt, typeAt: (x, z) => { for (let y = MAXY; y >= -1; y--) { const c = cellAt(x, y, z); if (c) return c; } return null; }, half: ISLE_HALF,
    pos: { x: P.pos.x, z: P.pos.z, yaw: P.yaw }, pool: POOL, lagoon: LAGOON, summit: SUMMIT,
    bed: bedObj(), antenna: landObjsOf("antenna")[0] || null, bags: bags3, fires: landObjsOf("campfire"),
    survivors: c3.revealed ? SURVIVORS.map((s) => ({ ...s, name: tr("surv_" + s.id), done: isCh4() && G.ch4.surv[s.id].state !== "trapped" && G.ch4.surv[s.id].state !== "sick" && G.ch4.surv[s.id].state !== "rock" })) : [], t,
    north: ISLE_YAW, // the island is turned in the world: the rose points to true north
    raft: isCh4() ? { ...G.ch3.raft } : null, title: isCh4() ? tr("mapTitle4") : null,
  });
}

// ---- story, goals and the end of chapter 3 ----
function updateStory3() {
  const f = G.flags, ph = phaseAbs();
  if (!f.oldFire && Math.hypot(P.pos.x - CAMP.x, P.pos.z - CAMP.z) < 3.2) { f.oldFire = true; say("diary", "dOldFire"); say("radio", "rOldFire"); }
  if (!f.night4 && ph >= 3.66) { f.night4 = true; say("diary", bedObj() ? "dNight4Bed" : "dNight4"); }
  if (!f.ch3Bow && G.goals.bow) f.ch3Bow = true;
  if (f.ch3EndAt && !f.chapter3Done && G.time > f.ch3EndAt) completeChapter3();
}
function checkCh3End() {
  if (G.chapter !== 3 || !isCh3() || G.flags.ch3EndAt || G.flags.chapter3Done) return;
  if (GOALS3.every((g) => G.goals[g])) { G.flags.ch3EndAt = G.time + 9; say("radio", "rCh3End"); }
}
function completeChapter3(again) {
  if (G.flags.chapter3Done && !again) return;
  G.flags.chapter3Done = true; platform.progress(75);
  $("radio").classList.remove("show"); msgQ.length = 0; msg = null;
  sfx.jingle();
  const kind = G.ch2?.pet.kind && G.ch2.pet.state === "land" ? G.ch2.pet.kind : null;
  const stats = [[tr("stDays"), String(Math.min(dayNum(), 99))], [tr("stBlocks"), String(G.count.placed || 0)], [tr("stCrops"), String(G.count.harvested || 0)],
    [tr("stBoars"), String(G.count.boars || 0)], [tr("stDeaths"), String(G.count.deaths)], [tr("stCrew"), kind ? tr(kind === "dog" ? "crewDog" : "crewCat") : tr("crewNone")]];
  const teaser = el("div", "teaser"); teaser.append(el("b", "", tr("teaserHead3")), el("p", "", tr("teaserTxt3")));
  const go = el("button", "btn", tr("cardGo3")); go.id = "cardGo";
  const neu = el("button", "btn ghost", tr("newGame"));
  go.addEventListener("click", (e) => { e.stopPropagation(); adBreak(() => { closeCard(); startChapter4(true); }); });
  neu.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); newGame(true); });
  const btns = el("div", "btns"); btns.append(go, neu);
  showCard("ch3", [el("small", "", tr("cardKicker")), el("h1", "", tr("cardTitle3")), el("p", "lead", tr("cardLead3")), statList(stats), teaser, btns]);
  renderGoals(); saveGame();
}
function goalText3(g) { return tr("g3_" + g); }
function tipText3() {
  const s = G.stats, gl = G.goals;
  if (G.flags.chapter3Done) return "";
  if (bags3.length && !G.flags.bagTip) return raw("tipBag");
  if (s.water < 30 && !(inv.bottle || inv.cupWater || inv.coconut)) return gl.water ? raw("tipDrinkPool") : raw("tipFindWater");
  if (s.food < 30 && !["fish", "cooked", "coconut", "banana", "potato", "bakedPotato", "cookedMeat", "meat"].some((k) => inv[k] > 0)) return raw("tipFood3");
  if (!(inv.axe > 0) && !(G.count.palms > 0)) return inv.stone >= 2 && inv.rope >= 1 && inv.plank >= 1 ? raw("tipCraftAxe") : raw("tipGather");
  if (!landObjsOf("workbench").length && !(inv.workbench > 0)) return raw("tipBench");
  if (inv.workbench > 0 && !landObjsOf("workbench").length) return raw("tipPlaceBench");
  if (!gl.water) return raw("tipFindWater");
  if (!gl.bow) return raw("tipBow");
  if (!gl.shelter) {
    const sh = shelterState();
    if (!sh.bed) return inv.bed > 0 ? raw("tipPlaceBed") : raw("tipBed");
    if (!sh.floor) return raw("tipFloor");
    if (sh.walls < 3) return raw("tipWalls", { n: sh.walls });
    if (!sh.roof) return raw("tipRoof");
  }
  if (!gl.crop) {
    const pl = landObjsOf("planter");
    if (!pl.length) return inv.planter > 0 ? raw("tipPlacePlanter") : raw("tipPlanter");
    if (!pl.some((o) => o.data.crop)) return got1Seed() ? raw("tipPlant") : raw("tipSeeds");
    if (pl.some((o) => o.data.crop && o.data.g >= 1)) return raw("tipHarvest");
    if (pl.some((o) => o.data.crop && G.time >= o.data.wetUntil)) return raw("tipWaterCrop");
    return raw("tipWait");
  }
  if (!gl.antenna) return inv.antenna > 0 ? raw("tipPlaceAntenna") : raw("tipAntenna");
  return raw("tipCh3Done");
}
function hint3() {
  if (dead || !started || sleeping) return "";
  if (isCh4()) { const h4 = hint4(); if (h4 !== null) return h4; }
  if (btn.r && digHold.key) return raw("hDigging");
  const k = a3.kind;
  if (k === "obj") { const o = objAction3(a3.obj, sel); if (o) return o.run ? raw("clickDo", { a: o.label }) : o.label; }
  if (k === "pet") { const pa = petAction3(); if (pa) return raw("clickDo", { a: pa.label }); }
  if (k === "bag") return raw("clickDo", { a: raw("actBag") });
  if (k === "arrow") return raw("clickDo", { a: raw("actArrow") });
  if (k === "pool") return raw("clickDo", { a: raw(sel === "cup" && inv.cup > 0 ? "actFillPool" : "actDrinkPool") });
  if (k === "prop") {
    const p = a3.prop;
    if (p.kind === "palm") return sel === "axe" || sel === "knife" ? raw("clickDo", { a: raw("actChop") }) : raw("needAxe");
    if (p.kind === "rock") return sel === "pickaxe" ? raw("clickDo", { a: raw("actMine") }) : raw("needPick");
    return raw("clickDo", { a: raw("act_" + p.kind) });
  }
  if ((k === "crab" || k === "boar") && WEAPON_REACH[sel]) return raw("clickDo", { a: raw(k === "crab" ? "actHitCrab" : "actHitBoar") });
  if (sel === "bow") return inv.arrow > 0 ? (bow.drawing ? raw("hBowRelease") : raw("hBow")) : raw("noArrows");
  if (BLOCK_OF[sel]) return a3.place ? (G.flags.built3 ? raw("hPlace3Short") : raw("hPlace3")) : raw("hLookGround");
  if (LAND_OBJ.has(sel) && inv[sel] > 0) return a3.placeObj ? raw(sel === "antenna" ? "hPlaceAntenna" : "hPlaceObj", { x: name(sel) }) : raw("hLookGround");
  if (SEED_KIND[sel]) return raw("hSeed");
  if (sel === "cupWater") return raw("hCupWater");
  if (sel === "cup") return raw("hCup3");
  if (["banana", "potato", "bakedPotato", "cookedMeat", "cooked", "coconut"].includes(sel)) return raw("hEat");
  if (sel === "meat" || sel === "fish") return raw("hEatRaw3");
  if (k === "block" && a3.block.t < REACH3) {
    const dt = digTarget();
    if (dt?.why === "needPick") return raw("needPick");
    if (dt?.block) return raw("hDig", { x: raw("blk_" + dt.block.c.t) });
  }
  return "";
}
function resolveThrust3() {
  const tool = sel, reach = WEAPON_REACH[tool] ?? 2.5, cone = THREE.MathUtils.degToRad(tool === "spear" ? 20 : 28);
  camera.getWorldDirection(_fw);
  // animals first
  let best = null, bd = Infinity;
  for (const a of [...crabs, ...boars]) {
    if (a.dead) continue;
    const v = _v.set(a.x, a.y + (a.kind === "boar" ? 0.55 : 0.15), a.z).sub(camera.position), d = v.length();
    if (d < reach + (a.kind === "boar" ? 0.6 : 0.3) && _fw.angleTo(v) < cone + (d < 1.4 ? 0.5 : 0) && d < bd) { bd = d; best = a; }
  }
  if (best) { hurtAnimal(best, 1, _fw); sfx.stab(); return; }
  if ((P.inWater || onRaft4()) && shark.state !== "flee" && shark.head(_h).distanceTo(camera.position) < reach + 0.6) { hitShark(); return; }
  // fish in the lagoon
  for (const f of fishes) {
    if (f.away > 0 || (tool !== "spear" && tool !== "knife")) continue;
    const v = new THREE.Vector3(f.x, f.y + 0.1, f.z).sub(camera.position), d = v.length();
    if (d < reach + 0.3 && _fw.angleTo(v) < cone) { f.away = 12 + Math.random() * 10; splashAt(f.x, f.z, 10, 2); G.count.fish++; give({ fish: 1 }); sfx.pop(); return; }
  }
  if (a3.kind === "prop" && a3.t < reach + 0.4) gatherProp(a3.prop, tool);
}
function primary3() {
  if (dead || !started || sleeping) return;
  if (isCh4() && primary4()) return;
  computeAim3();
  if (a3.kind === "obj" && hook.state === "held") { const o = objAction3(a3.obj, sel); if (o && o.run) { o.run(); swing = 1; saveSoon(); return; } }
  if (a3.kind === "pet" && hook.state === "held") { const pa = petAction3(); if (pa) { pa.run(); swing = 1; saveSoon(); return; } }
  if (a3.kind === "bag") { takeBag(a3.bag); swing = 1; G.flags.bagTip = true; return; }
  if (a3.kind === "arrow") { pickArrow(a3.arrow); swing = 1; return; }
  if (a3.kind === "pool" && hook.state === "held") { drinkPool(); swing = 1; saveSoon(); return; }
  if (a3.kind === "prop" && ["pebble", "wildPotato", "wildBanana", "wreck"].includes(a3.prop.kind) && hook.state === "held") { gatherProp(a3.prop, sel); swing = 1; saveSoon(); return; }
  if (a3.kind === "prop" && a3.prop.kind === "bush" && !WEAPON_REACH[sel] && hook.state === "held" && sel !== "bow") { gatherProp(a3.prop, "hand"); swing = 1; return; }
  if (BLOCK_OF[sel] && inv[sel] > 0) { placeBlock3(); return; }
  if (LAND_OBJ.has(sel) && inv[sel] > 0) { placeObj3(sel); return; }
  switch (sel) {
    case "hook":
      if (hook.state === "held") { hook.state = "charging"; hook.charge = 0; }
      else if (hook.state === "water") hook.reeling = true;
      break;
    case "spear": case "knife": case "axe": case "pickaxe": thrust(); break;
    case "bow": startDraw(); break;
    case "fish": case "cooked": case "coconut": case "banana": case "potato": case "bakedPotato": case "meat": case "cookedMeat": eat(sel); break;
    case "cupWater": case "bottle": drink(sel); break;
    case "nails": toast(tr("hNails3"), 2.2); sfx.denied(); break;
    case "cup": toast(tr("hCup3"), 2.2); sfx.denied(); break;
    default: if (SEED_KIND[sel]) { toast(tr("hSeed"), 2.4); sfx.denied(); }
  }
}
// everything chapter 3 does in a frame (after the player moved)
function updateCh3(dt) {
  updateSleep(dt);
  updateAnimals(dt);
  updatePet3(dt);
  updateArrows(dt);
  updateFallers(dt);
  updateRegrow(dt);
  updateLights3();
  updateIslets(dt);
  animateWater(t);
  for (const o of landObjsOf("planter")) updatePlanter(o, dt);
  for (const o of landObjsOf("antenna")) { // a blinking beacon whose glow keeps its size far away
    const on = Math.sin(t * 4) > 0, u = o.mesh.userData;
    u.light.visible = on;
    if (u.halo) { u.halo.visible = on; u.halo.scale.setScalar(Math.max(1.4, camera.position.distanceTo(o.mesh.position) * 0.05) * (0.8 + 0.4 * look.night)); }
  }
  if (G.chapter === 3) { updateStory3(); if (Math.random() < dt * 0.5) checkShelter(); checkCh3End(); }
  if (isCh4()) updateCh4(dt);
}

// =====================================================================================================
// ---------- chapter 4: paradise ----------
// Still the island's frame, but the raft is a boat again: it moves and turns in island coordinates, you can walk on
// it, and at the rudder you sail it out to the three survivors' islets. Back home they help you build a village.
// =====================================================================================================
const CH4_PHASE = 5.08;           // chapter 4 starts on the morning of day 6
const GOALS4 = ["lena", "omar", "vos", "village", "fire"];
const SURV_IDS = ["lena", "omar", "vos"];
const VMAX4 = 4.2;                // top speed of the raft in chapter 4 (a trip to an islet takes about a minute)
const BUILD_T = 90, VOS_SPEED = 3.5, LENA_GROW = 1.6, FISH_EVERY = 45;
const HOME_R = 34;                // the raft counts as home this close to the island's centre
const BOARD_R = 26;               // a freed survivor walks to the raft when it is this close
const BONFIRE = { x: 6, z: 13 };  // the signal fire on the beach (one ending)
const SHIP0 = { x: 70, z: 230 };  // where the ship first shows up on the horizon
const BUILD_ICON = { hut_lena: "hut", hut_omar: "hut", hut_vos: "hut", chest: "chest", dock: "dock", fire: "villageFire" };
const FOODS4 = ["cooked", "cookedMeat", "bakedPotato"], WATERS4 = ["cupWater", "bottle"];
function freshCh4() {
  return { surv: { lena: { state: "trapped" }, omar: { state: "sick", fed: false, drank: false }, vos: { state: "rock", bridge: null } },
    builds: {}, sail: { level: 0, levelT: 0, v: 0, omega: 0, turn: 0 }, wind: { yaw: 0.9, s: 1 }, fishT: 0, fish: 0, omarFish: 0,
    talk: {}, fireNight: false, chatT: 0, shipAt: null, shipSeen: false, choiceAt: null, ending: null, dist: 0 };
}
const NPC = {};
let P_steer4 = null, ending4 = null, gangMesh = null, shipMesh = null, bonfireMesh = null, shipSmoke = null;
const surv4 = (id) => G.ch4.surv[id];
const isHome = (id) => isCh4() && surv4(id).state === "home";
const homeCount = () => SURV_IDS.filter((id) => surv4(id).state === "home").length;
const built4 = (id) => G.ch4?.builds[id]?.state === "done";
const builtCount = () => BUILDS.filter(built4).length;
const isletOf = (id) => islets[SURV_IDS.indexOf(id)];
const sharedChest = () => landObjsOf("chest").find((o) => o.data.shared) || null;

// ---- the raft as a boat in island coordinates ----
const _rl = {}, RAFT_C = { x: 0, z: 0 }, ROCK_C = { x: ISLETS[2].x, z: ISLETS[2].z };
function raftToScene(lx, lz, out = {}) { const r = G.ch3.raft, c = Math.cos(r.yaw), s = Math.sin(r.yaw); out.x = r.x + c * lx + s * lz; out.z = r.z - s * lx + c * lz; return out; }
function sceneToRaft(x, z, out = {}) { const r = G.ch3.raft, c = Math.cos(r.yaw), s = Math.sin(r.yaw), dx = x - r.x, dz = z - r.z; out.x = c * dx - s * dz; out.z = s * dx + c * dz; return out; }
function raftTopUnder(px, pz) {
  if (!G.ch3) return null;
  for (const [a, b] of [[0, 0], [-RAD, -RAD], [RAD, -RAD], [-RAD, RAD], [RAD, RAD]]) {
    const l = sceneToRaft(px + a, pz + b, _rl);
    if (cells.has(key(Math.round(l.x), Math.round(l.z)))) return raft.position.y + RAFT_TOP;
  }
  return null;
}
const onRaft4 = () => isCh4() && P.onGround && !P.inWater && raftTopUnder(P.pos.x, P.pos.z) !== null && Math.abs(P.pos.y - (raft.position.y + RAFT_TOP)) < 0.15;
// ground or sea floor under a point (land counts as its top)
function seaFloor4(x, z) {
  if (islandLandAt(x, z)) return topAt(x, z) ?? 0.5;
  if (Math.abs(x) < ISLE_HALF && Math.abs(z) < ISLE_HALF) { if (cellAt(Math.round(x), 0, Math.round(z))) return 0.5; return bedTop(x, z); }
  const ib = isletBed(x, z);
  return ib !== null ? ib : -20;
}
function raftBlocked(px, pz, yaw) { // how deep the raft's probe points would sit in sand, rock or the dock (0 = afloat)
  const c = Math.cos(yaw), s = Math.sin(yaw);
  let n = 0;
  for (const m of cells.values()) {
    const [x, z] = m.userData.cell;
    for (const [ox, oz] of [[0, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) { const lx = x + ox, lz = z + oz; n += Math.max(0, seaFloor4(px + c * lx + s * lz, pz - s * lx + c * lz) + 0.35); }
  }
  return n;
}
function moveRaftTo(x, z, yaw) {
  const r = G.ch3.raft, dyaw = yaw - r.yaw, carry = !P_steer4 && onRaft4();
  const l = carry ? sceneToRaft(P.pos.x, P.pos.z, {}) : null;
  r.x = x; r.z = z; r.yaw = yaw;
  raft.position.x = x; raft.position.z = z; raft.rotation.y = yaw;
  if (carry) { const p = raftToScene(l.x, l.z, {}); P.pos.x = p.x; P.pos.z = p.z; }
  if (carry || P_steer4) { P.yaw += dyaw; lookTarget.yaw += dyaw; }
}
let creak4 = 0;
function updateRaft4(dt) {
  const c4 = G.ch4, S = c4.sail, r = G.ch3.raft, w = c4.wind;
  w.yaw = 0.9 + 0.4 * Math.sin(G.time / 130) + 0.15 * Math.sin(G.time / 37); w.s = 1;
  const sail = objOf("sail"), rudder = objOf("rudder");
  let turn = 0;
  if (P_steer4 && !ui.panel && !dead) {
    turn = (down("KeyA", "ArrowLeft") ? 1 : 0) - (down("KeyD", "ArrowRight") ? 1 : 0);
    if (down("KeyW", "ArrowUp") && sail && S.levelT !== 1) { S.levelT = 1; sfx.flap(); toast(tr("sailUp"), 1.2); }
    if (down("KeyS", "ArrowDown") && sail && S.levelT !== 0) { S.levelT = 0; sfx.flap(); toast(tr("sailDown"), 1.2); }
  }
  if (!sail) S.levelT = 0;
  S.level += Math.sign(S.levelT - S.level) * Math.min(Math.abs(S.levelT - S.level), dt * 0.6);
  S.turn += (turn - S.turn) * Math.min(1, dt * 4);
  const headW = r.yaw + Fr.h, rel = angDiff(headW, w.yaw), fill = Math.max(0.4, 0.6 + 0.4 * Math.cos(rel));
  const aboard = !!P_steer4 || onRaft4();
  const vt = aboard ? S.level * fill * VMAX4 : 0;
  S.v += (vt - S.v) * Math.min(1, dt * 0.7); if (S.v < 0.01 && vt === 0) S.v = 0;
  const wantW = rudder ? S.turn * 0.34 * (0.45 + 0.55 * Math.min(1, S.v / 2.5)) : 0;
  S.omega += (wantW - S.omega) * Math.min(1, dt * 2);
  if (Math.abs(turn) > 0 && Math.abs(S.omega) > 0.05) { creak4 -= dt; if (creak4 <= 0) { sfx.creak(); creak4 = 1.4 + Math.random(); } }
  // forward about the raft's centre, turning about it too; sand, rock and the dock stop it (turning in place still works)
  const C = raftCenter, cs = raftToScene(C.x, C.z, {});
  const stepL = S.v * dt, ny = r.yaw + S.omega * dt, c = Math.cos(ny), s = Math.sin(ny);
  if (stepL !== 0 || S.omega !== 0) {
    const ncx = cs.x - Math.sin(r.yaw) * stepL, ncz = cs.z - Math.cos(r.yaw) * stepL;
    const nx = ncx - (c * C.x + s * C.z), nz = ncz - (-s * C.x + c * C.z);
    // moving is fine while it doesn't push the raft further onto the ground (so a beached raft can always get off);
    // a little scraping over the sand is fine too
    const now = raftBlocked(r.x, r.z, r.yaw), nb = raftBlocked(nx, nz, ny);
    if (nb <= now + 1e-6 || nb < 0.6) { moveRaftTo(nx, nz, ny); c4.dist += Math.abs(stepL); c4.aground = nb > 0.05 && stepL === 0 ? c4.aground : false; }
    else {
      if (S.v > 0.6) { sfx.bump(); shakeK = Math.max(shakeK, 0.45); toast(tr("aground4"), 2.2); }
      S.v = 0; c4.aground = true;
      const px0 = cs.x - (c * C.x + s * C.z), pz0 = cs.z - (-s * C.x + c * C.z);
      if (S.omega !== 0) moveRaftTo(px0, pz0, ny); // turning on the spot always works
    }
  }
  // afloat it bobs on the waves; aground it barely moves
  const standing = !P_steer4 && onRaft4();
  const floor = seaFloor4(cs.x, cs.z), afloat = floor < -0.7, wv = waveH(r.x, r.z, t), y0 = raft.position.y;
  raft.position.y = afloat ? wv * 0.85 : -0.12 + wv * 0.25;
  if (standing) P.pos.y += raft.position.y - y0;
  bob = 0;
  raft.rotation.x = afloat ? -(waveH(r.x, r.z + 1.5, t) - waveH(r.x, r.z - 1.5, t)) * 0.1 : 0;
  raft.rotation.z = afloat ? (waveH(r.x + 1.5, r.z, t) - waveH(r.x - 1.5, r.z, t)) * 0.1 : 0;
  // the water calms down around the raft (waves and the shader use its box in island coordinates)
  let a = Infinity, b = -Infinity, e = Infinity, f = -Infinity;
  for (const [lx, lz] of [[raftRect0.minX, raftRect0.minZ], [raftRect0.maxX, raftRect0.minZ], [raftRect0.minX, raftRect0.maxZ], [raftRect0.maxX, raftRect0.maxZ]]) { const p = raftToScene(lx, lz, _rl); a = Math.min(a, p.x); b = Math.max(b, p.x); e = Math.min(e, p.z); f = Math.max(f, p.z); }
  Object.assign(raftRect, { minX: a, maxX: b, minZ: e, maxZ: f });
  ocean.material.uniforms.uRaft.value.set(a, e, b, f);
  // the sail and the rudder
  if (sail) {
    const billow = Math.min(1, fill * w.s) * (0.85 + 0.15 * Math.sin(t * 2.3));
    setSailShape(sail.mesh, S.level, billow, THREE.MathUtils.clamp(rel * 0.45, -0.8, 0.8), w.yaw - headW, t);
  }
  if (rudder) rudder.mesh.userData.pivot.rotation.y = -S.turn * 0.45;
  if (S.v > 1.8 && Math.random() < dt * S.v * 0.6) { const p = raftToScene(raftRect0.minX + Math.random() * (raftRect0.maxX - raftRect0.minX), raftRect0.minZ - 0.3, _rl); splashAt(p.x, p.z, 4, 1.4); }
  if (S.level > 0.5 && S.v > 1 && !G.flags.setSail4) { G.flags.setSail4 = true; say("diary", "dSetSail4"); }
}
const raftRect0 = { minX: -1.5, maxX: 1.5, minZ: -1.5, maxZ: 1.5 }; // the raft's own box (raft-local), from its blocks
function measureRaft() {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (const m of cells.values()) { const [x, z] = m.userData.cell; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
  Object.assign(raftRect0, { minX: a - 0.5, maxX: b + 0.5, minZ: c - 0.5, maxZ: d + 0.5 });
}
function lockAtRudder() {
  const o = P_steer4;
  if (!objs.has(key(o.x, o.z))) { stopSteer4(true); return; }
  const p = raftToScene(o.x, o.z + 0.08, _rl);
  P.pos.set(p.x, raft.position.y + RAFT_TOP, p.z); P.vel.set(0, 0, 0); P.onGround = true; P.inWater = false; P.onLand = false; P.waterT = 0;
}
function startSteer4(o) {
  P_steer4 = o; keys.clear(); G.flags.steered4 = true;
  lookTarget.yaw = G.ch3.raft.yaw; lookTarget.pitch = -0.08;
  document.body.classList.add("sail4"); toast(tr("steerOn4"), 3); sfx.creak();
}
function stopSteer4(quiet) {
  if (!P_steer4) return;
  P_steer4 = null; keys.clear(); document.body.classList.remove("sail4");
  if (!quiet) toast(tr("steerOff4"), 1.6);
}
// after a death far out (or a load with the raft lost at sea) the current brings the raft back to the beach
function raftHomeIfLost() {
  const r = G.ch3.raft;
  if (Math.hypot(r.x, r.z) < 60) return;
  moveRaftTo(LANDING.x, LANDING.z + 0.5, Math.PI + 0.35); G.ch4.sail.v = 0; G.ch4.sail.level = G.ch4.sail.levelT = 0;
  toast(tr("raftHome"), 3);
}
// where the compass points while you sail: the next survivor, or home with someone aboard
function sailTarget4() {
  if (SURV_IDS.some((id) => surv4(id).state === "raft" || surv4(id).state === "free")) return { x: LANDING.x, z: LANDING.z };
  const id = SURV_IDS.find((k) => ["trapped", "sick", "rock"].includes(surv4(k).state));
  if (id) { const I = ISLETS[SURV_IDS.indexOf(id)]; return { x: I.x, z: I.z }; }
  return Math.hypot(P.pos.x, P.pos.z) > 45 ? { x: LANDING.x, z: LANDING.z } : null;
}
// the shark: around the island, following the raft far out, and circling the captain's rock
function sharkPlace4() {
  const nearRock = surv4("vos").state === "rock" && Math.hypot(P.pos.x - ROCK_C.x, P.pos.z - ROCK_C.z) < 50;
  if (nearRock) {
    if (shark.state !== "flee" && Math.hypot(shark.pos.x - ROCK_C.x, shark.pos.z - ROCK_C.z) > 40) { shark.pos.set(ROCK_C.x + 7, 0, ROCK_C.z); shark.state = "circle"; }
    sharkCtx.center = ROCK_C; sharkCtx.radius = 1.6; return;
  }
  if (Math.hypot(P.pos.x, P.pos.z) > 50) { const p = raftToScene(raftCenter.x, raftCenter.z, RAFT_C); RAFT_C.x = p.x; RAFT_C.z = p.z; sharkCtx.center = RAFT_C; sharkCtx.radius = 3.5; }
}

// ---- the survivors ----
function seatCells() { // free raft blocks for passengers, the bow first
  const rud = objOf("rudder");
  return [...cells.values()].map((m) => m.userData.cell).filter(([x, z]) => !objs.has(key(x, z)))
    .sort((p, q) => Math.hypot(q[0] - (rud?.x ?? 0), q[1] - (rud?.z ?? 2)) - Math.hypot(p[0] - (rud?.x ?? 0), p[1] - (rud?.z ?? 2)));
}
function groundY4(x, z, y = 10) {
  const it = isletTop(x, z); if (it !== null) return it;
  const ib = isletBed(x, z); if (ib !== null) return Math.max(ib, -0.9);
  const f = floorAt(x, z, y + 1.1); if (f !== null) return f;
  return topAt(x, z) ?? -0.9;
}
function placeNPC(id) {
  const st = surv4(id);
  let n = NPC[id];
  if (!n) { n = NPC[id] = { id, mesh: makePerson(id), x: 0, y: 0, z: 0, yaw: 0, speed: 0, stuck: 0, mode: "idle", walkT: 0 }; }
  if (n.mesh.parent) n.mesh.parent.remove(n.mesh);
  const I = isletOf(id);
  if (["trapped", "sick", "rock"].includes(st.state)) {
    const sp = I.spot.person; n.x = sp.x; n.z = sp.z; n.yaw = sp.yaw;
    n.y = id === "vos" ? ROCK_TOP : isletTop(sp.x, sp.z) + (id === "omar" ? 0.08 : 0);
    scene.add(n.mesh);
  } else if (st.state === "raft") {
    const seats = seatCells(), seat = seats[st.seat ?? 0] || seats[0] || [0, 0];
    n.mesh.position.set(seat[0], RAFT_TOP, seat[1]); n.mesh.rotation.y = Math.PI; raft.add(n.mesh);
  } else {
    n.x = st.x ?? VFIRE.x + 1; n.z = st.z ?? VFIRE.z + 1; n.y = groundY4(n.x, n.z, 8); n.yaw = 0;
    scene.add(n.mesh);
  }
  if (id === "lena" && I.spot.panel) I.spot.panel.rotation.z = st.state === "trapped" ? 0 : 0.9;
}
function boardRaft(id) {
  const st = surv4(id), used = SURV_IDS.filter((k) => k !== id && surv4(k).state === "raft").map((k) => surv4(k).seat);
  let seat = 0; while (used.includes(seat)) seat++;
  st.state = "raft"; st.seat = seat;
  placeNPC(id); sfx.knock(); hearts4(id);
  toast(tr("aboard", { x: tr("surv_" + id) }), 2.4);
  if (!G.flags.aboardTip) { G.flags.aboardTip = true; say("diary", "dAboard"); }
  renderGoals(); saveSoon();
}
function hearts4(id) { const n = NPC[id]; if (!n) return; const p = n.mesh.getWorldPosition(new THREE.Vector3()); burst(p.x, p.y + 2, p.z, 0xff7a8a, 8, 1.4, 0.8); }
function talkLine(id, k, vars) {
  if (msg && SURV_IDS.includes(msg.kind)) { msg = null; $("radio").classList.remove("show"); }
  for (let i = msgQ.length - 1; i >= 0; i--) if (SURV_IDS.includes(msgQ[i].kind)) msgQ.splice(i, 1);
  msgQ.push({ kind: id, text: `${tr("surv_" + id)}: ${tr(k, vars)}`, key: k });
  if (NPC[id]) NPC[id].talkT = 2.5;
}
function freeLena() {
  const st = surv4("lena"); if (st.state !== "trapped") return;
  st.state = "free"; const n = NPC.lena; st.x = n.x; st.z = n.z;
  const panel = isletOf("lena").spot.panel; if (panel) panel.userData.lift = 0.001;
  sfx.scrape(); sfx.knock(); shakeK = Math.max(shakeK, 0.3); burst(n.x, n.y + 0.5, n.z, 0xd8dde0, 12, 2, 0.9);
  talkLine("lena", "r_lena"); say("diary", "dLenaFree"); saveSoon();
}
function giveOmar(k) {
  const st = surv4("omar"); if (st.state !== "sick" || !(inv[k] > 0)) return;
  inv[k]--; if (k === "cupWater") inv.cup = (inv.cup || 0) + 1;
  if (FOODS4.includes(k)) { st.fed = true; sfx.eat(); talkLine("omar", "r_omar_food"); } else { st.drank = true; sfx.drink(); talkLine("omar", "r_omar_water"); }
  renderHotbar(); setHeld();
  if (st.fed && st.drank) { st.state = "free"; const n = NPC.omar; st.x = n.x; st.z = n.z; setTimeout(() => talkLine("omar", "r_omar"), 1800); say("diary", "dOmarUp"); }
  saveSoon();
}
function layGangway() {
  const st = surv4("vos"); if (st.state !== "rock" || !(inv.gangway > 0)) return false;
  // the raft must lie right next to the rock
  let best = null, bd = Infinity;
  for (const m of cells.values()) { const [x, z] = m.userData.cell, p = raftToScene(x, z, {}), d = Math.hypot(p.x - ROCK_C.x, p.z - ROCK_C.z); if (d < bd) { bd = d; best = p; } }
  if (!best || bd > 7.5) { toast(tr("raftTooFar"), 2.6); sfx.denied(); return false; }
  if (shark.state !== "flee") { toast(tr("sharkStill"), 3); sfx.denied(); sfx.sharkPulse(2); return false; }
  inv.gangway--; renderHotbar(); setHeld();
  const dx = ROCK_C.x - best.x, dz = ROCK_C.z - best.z, d = Math.hypot(dx, dz);
  st.bridge = { x0: best.x, z0: best.z, x1: best.x + dx / d * (d - 1.2), z1: best.z + dz / d * (d - 1.2) };
  showGangway(); st.state = "free"; st.walk = 0;
  sfx.knock(); setTimeout(() => sfx.knock(), 150); toast(tr("bridgeLaid"), 2.4); talkLine("vos", "r_vos");
  saveSoon();
  return true;
}
function showGangway() {
  const b = surv4("vos").bridge;
  if (gangMesh) { scene.remove(gangMesh); gangMesh = null; }
  if (!b || surv4("vos").state === "home") return;
  const len = Math.hypot(b.x1 - b.x0, b.z1 - b.z0);
  gangMesh = makeGangway(len); gangMesh.position.set(b.x0, 0.3, b.z0);
  gangMesh.rotation.y = Math.atan2(b.x1 - b.x0, b.z1 - b.z0);
  gangMesh.rotation.x = -Math.atan2(ROCK_TOP - 0.3, len); scene.add(gangMesh);
}
// the raft is back at the island: passengers step ashore and go home
function arriveHome() {
  const aboard = SURV_IDS.filter((id) => surv4(id).state === "raft");
  if (!aboard.length) return;
  const cs = raftToScene(raftCenter.x, raftCenter.z, {});
  const l = Math.hypot(cs.x, cs.z) || 1;
  let spot = { x: LANDING.x, z: LANDING.z - 4 };
  for (let d = l; d > 0; d -= 0.5) { const px = (cs.x / l) * d, pz = (cs.z / l) * d, tp = topAt(px, pz); if (tp !== null && tp > 0.1) { spot = { x: px, z: pz }; break; } }
  aboard.forEach((id, i) => {
    const st = surv4(id); st.state = "home"; st.x = spot.x + i * 0.9 - 0.9; st.z = spot.z;
    placeNPC(id); hearts4(id);
    goalDone(id); say("diary", "dHome_" + id);
    toast(tr("passengersHome", { x: tr("surv_" + id) }), 2.8);
  });
  if (gangMesh && surv4("vos").state === "home") { scene.remove(gangMesh); gangMesh = null; }
  if (homeCount() === 1 && !G.flags.villageTip) { G.flags.villageTip = true; setTimeout(() => say("diary", "dVillagePlan"), 2500); }
  renderGoals(); checkEnd4(); saveSoon();
}
// a villager's place in the day and at night
function villagerTarget(id) {
  const night = isNightNow() || (ending4 && ending4.kind === "stay");
  const i = SURV_IDS.indexOf(id);
  if (night) {
    if (built4("fire")) { const [bx, bz] = BENCHES[i]; return { x: bx, z: bz, mode: "sit", face: VFIRE }; }
    if (built4("hut_" + id)) { const sp = buildSpot("hut_" + id); return { x: sp.x, z: sp.z, mode: "sit" }; }
    return { x: VFIRE.x + [1.6, -1.6, 0][i], z: VFIRE.z + [0.8, 0.8, -1.6][i], mode: "sit", face: VFIRE };
  }
  if (id === "omar") return built4("dock") ? { x: 2.5, z: DOCK.z1, mode: "fish", face: { x: 2.5, z: 60 } } : { x: 1.5, z: 14.4, mode: "fish", face: { x: 1.5, z: 60 } };
  if (id === "lena") {
    const n = NPC.lena, pl = landObjsOf("planter").sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z))[0];
    if (pl) return { x: pl.x + 0.95, z: pl.z + 0.2, mode: "work", face: pl };
    return { x: -9.5, z: 12.5, mode: "idle" };
  }
  const b = BUILDS.find((k) => G.ch4.builds[k]?.state === "building");
  if (b) { const sp = buildSpot(b); return { x: sp.x + 2.6, z: sp.z + 2.2, mode: "work", face: sp }; }
  if (built4("hut_vos")) { const sp = buildSpot("hut_vos"); return { x: sp.door.x, z: sp.door.z, mode: "idle" }; }
  return { x: -2.5, z: 12, mode: "idle" };
}
function walkNPC(n, tx, tz, dt, sp = 1.7) {
  const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
  if (d < 0.12) { n.speed = 0; return true; }
  const v = Math.min(sp, d * 2.5), nx = n.x + (dx / d) * v * dt, nz = n.z + (dz / d) * v * dt;
  const g = groundY4(nx, nz, n.y);
  const blocked = g === null || g - n.y > 1.1 || propSolid(nx, n.y + 0.2, nz) !== null || [...landObjs.values()].some((o) => LOBJ_TOP[o.type] > 0.3 && Math.abs(o.x - nx) < 0.55 && Math.abs(o.z - nz) < 0.55);
  if (!blocked) { n.x = nx; n.z = nz; n.y += (g - n.y) * Math.min(1, dt * 12); n.stuck = 0; n.speed = v; }
  else {
    n.speed = 0; n.stuck += dt;
    if (n.stuck > 1.6) { const k = Math.min(1, 1.3 / d); n.x += dx * k; n.z += dz * k; n.y = groundY4(n.x, n.z, n.y + 3); n.stuck = 0; } // a hop over the obstacle
  }
  n.yaw += angDiff(n.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
  return false;
}
function updateNPCs(dt) {
  for (const id of SURV_IDS) {
    const n = NPC[id], st = surv4(id);
    if (!n) continue;
    n.talkT = Math.max(0, (n.talkT || 0) - dt);
    const dp = Math.hypot(P.pos.x - n.x, P.pos.z - n.z), toP = Math.atan2(P.pos.x - n.x, P.pos.z - n.z);
    const pose = { talk: n.talkT > 0 };
    if (st.state === "raft") { pose.sit = true; animatePerson(n.mesh, pose, t, dt); continue; }
    if (st.state === "trapped") { pose.lie = true; pose.wave = dp < 14; }
    else if (st.state === "sick") { pose.lie = true; pose.sick = true; }
    else if (st.state === "rock") { pose.wave = dp < 60; n.yaw += angDiff(n.yaw, toP) * Math.min(1, dt * 3); }
    else if (st.state === "free") {
      if (id === "vos" && st.bridge) { // across the gangway to the raft
        st.walk = Math.min(1, (st.walk || 0) + dt / 3.2);
        const b = st.bridge, k = st.walk, seats = seatCells(), seat = raftToScene(...(seats[0] || [0, 0]), {});
        const pts = [[ROCK_C.x, ROCK_C.z, ROCK_TOP], [b.x1, b.z1, ROCK_TOP], [b.x0, b.z0, raft.position.y + RAFT_TOP], [seat.x, seat.z, raft.position.y + RAFT_TOP]];
        const seg = Math.min(2, Math.floor(k * 3)), kk = k * 3 - seg, A = pts[seg], Bp = pts[seg + 1];
        n.x = A[0] + (Bp[0] - A[0]) * kk; n.z = A[1] + (Bp[1] - A[1]) * kk; n.y = A[2] + (Bp[2] - A[2]) * kk;
        n.yaw = Math.atan2(Bp[0] - A[0], Bp[1] - A[1]); n.speed = 1.6;
        if (k >= 1) { boardRaft("vos"); continue; }
      } else { // walk down to the raft and climb aboard
        const seats = seatCells(), target = raftToScene(...(seats[0] || [0, 0]), {});
        const dr = Math.hypot(target.x - n.x, target.z - n.z);
        if (dr > BOARD_R) { n.speed = 0; n.yaw += angDiff(n.yaw, Math.atan2(target.x - n.x, target.z - n.z)) * Math.min(1, dt * 3); pose.wave = true; if (!n.waitTip) { n.waitTip = true; toast(tr("boardWait", { x: tr("surv_" + id) }), 3); } }
        else if (dr < 1.5) { boardRaft(id); continue; }
        else {
          const v = Math.min(1.8, dr * 2), dx = target.x - n.x, dz = target.z - n.z;
          n.x += (dx / dr) * v * dt; n.z += (dz / dr) * v * dt; n.speed = v; n.yaw = Math.atan2(dx, dz);
          const onR = raftTopUnder(n.x, n.z); n.y += ((onR ?? groundY4(n.x, n.z, n.y)) - n.y) * Math.min(1, dt * 10);
        }
        st.x = n.x; st.z = n.z;
      }
      pose.speed = n.speed;
    } else if (st.state === "home") {
      const tg = villagerTarget(id), arrived = walkNPC(n, tg.x, tg.z, dt, ending4 ? 6 : 1.7);
      pose.speed = n.speed;
      if (arrived) {
        if (tg.face) n.yaw += angDiff(n.yaw, Math.atan2(tg.face.x - n.x, tg.face.z - n.z)) * Math.min(1, dt * 6);
        pose.sit = tg.mode === "sit"; pose.fish = tg.mode === "fish"; pose.work = tg.mode === "work" && (id === "vos" || Math.sin(t * 0.7) > 0.3);
        if (tg.mode === "sit") { const f = floorAt(n.x, n.z, n.y + 0.6); if (f !== null) n.y = f; }
      }
      if (dp < 2.6 && n.talkT > 0) { n.yaw += angDiff(n.yaw, toP) * Math.min(1, dt * 6); pose.sit = false; pose.fish = false; pose.work = false; }
      st.x = n.x; st.z = n.z;
      if (pose.work && id === "vos" && dp < 14 && Math.random() < dt * 2.2) sfx.knock();
    }
    n.mesh.position.set(n.x, n.y, n.z); n.mesh.rotation.y = n.yaw;
    animatePerson(n.mesh, pose, t, dt);
  }
  // Lena's panel swings up once she is free
  const panel = isletOf("lena")?.spot.panel;
  if (panel && panel.userData.lift) { panel.userData.lift = Math.min(1, panel.userData.lift + dt * 1.2); panel.rotation.z = 0.9 * Math.sin(panel.userData.lift * Math.PI / 2); }
}
// a villager's words (F)
const LINES = { lena: ["t_lena_1", "t_lena_2", "t_lena_3"], omar: ["t_omar_1", "t_omar_2", "t_omar_3"], vos: ["t_vos_1", "t_vos_2", "t_vos_3"] };
function talkTo(id) {
  const c4 = G.ch4, st = surv4(id);
  if (st.state === "trapped" || st.state === "sick" || st.state === "rock") { talkLine(id, "s_" + id); return; }
  if (id === "omar" && c4.omarFish > 0) { const n = c4.omarFish; c4.omarFish = 0; give({ fish: n }, true); talkLine("omar", "t_omar_fish", { n }); toast(tr("omarFishHand", { n }), 2.4); return; }
  if (isNightNow()) { talkLine(id, "n_" + id); return; }
  c4.talk[id] = ((c4.talk[id] ?? -1) + 1) % LINES[id].length;
  talkLine(id, LINES[id][c4.talk[id]]);
}

// ---- the village: plan, building, skills ----
function canBuild(id) {
  const b = G.ch4.builds[id], who = HUTS[id]?.who;
  return !b && (!who || isHome(who)) && Object.entries(BUILD_COST[id]).every(([k, n]) => (inv[k] || 0) >= n);
}
function startBuild(id) {
  const c4 = G.ch4;
  if (c4.builds[id]) { sfx.denied(); return false; }
  const who = HUTS[id]?.who;
  if (who && !isHome(who)) { toast(tr("vNeedHome", { x: tr("surv_" + who) }), 2.4); sfx.denied(); flashPanel(); return false; }
  if (!canBuild(id)) { toast(tr("vNeedMats"), 2.2); sfx.denied(); flashPanel(); return false; }
  for (const [k, n] of Object.entries(BUILD_COST[id])) inv[k] -= n;
  const ops = HUTS[id] ? hutOps(id, cellAt) : id === "dock" ? dockOps(cellAt) : id === "fire" ? benchOps(cellAt) : [];
  c4.builds[id] = { state: "building", t: 0, i: 0, ops };
  sfx.craft(); toast(tr("vStarted", { x: tr("b_" + id) }), 2.6);
  if (!G.flags.buildTip4) { G.flags.buildTip4 = true; say("diary", isHome("vos") ? "dBuildVos" : "dBuildAlone"); }
  renderHotbar(); setHeld(); renderGoals(); saveSoon();
  return true;
}
function applyOps(ops) {
  const list = [];
  for (const [x, y, z, ty, h] of ops) {
    const c = cellAt(x, y, z);
    if (c && c.p) continue;                  // never touch the player's own blocks
    if (landObjs.has(lkey(x, y, z))) continue;
    if (!ty && !c) continue;
    list.push([x, y, z, ty ? { t: ty, h, p: true } : null]);
  }
  if (list.length) { setCells(list); voxDirty = true; }
}
function putLandObj(type, x, z, data) { // on top of the ground at (x, z), or the nearest free spot
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) {
    const px = x + dx, pz = z + dz, y0 = topAt(px, pz); if (y0 === null) continue;
    const c = cellAt(px, Math.round(y0 - 0.5 + 0.01), pz), cy = c && c.h < 1 ? Math.round(y0 - 0.5 + 0.01) : Math.round(y0 + 0.5);
    if (landObjs.has(lkey(px, cy, pz))) continue;
    return addLandObj(type, px, cy, pz, y0, data);
  }
  return null;
}
let knockT4 = 0;
function updateBuilds(dt) {
  const c4 = G.ch4;
  knockT4 -= dt;
  for (const id of BUILDS) {
    const b = c4.builds[id];
    if (!b || b.state !== "building") continue;
    b.t = Math.min(BUILD_T, b.t + dt * (isHome("vos") ? VOS_SPEED : 1));
    const want = Math.ceil(b.ops.length * (b.t / BUILD_T)), batch = [];
    while (b.i < want) {
      const op = b.ops[b.i];
      if (op[3] && playerIn(op[0], op[1] - 0.5, op[2], 0.5)) { if (!b.waitTip) { b.waitTip = true; toast(tr("buildBlocked"), 2.4); } break; }
      batch.push(op); b.i++;
    }
    if (batch.length) {
      applyOps(batch);
      const [x, y, z] = batch[batch.length - 1];
      if (Math.hypot(P.pos.x - x, P.pos.z - z) < 22 && knockT4 <= 0) { sfx.knock(); knockT4 = 0.25; burst(x, y, z, 0xcf9b5c, 4, 1.2, 0.6); }
    }
    if (b.t >= BUILD_T && b.i >= b.ops.length) finishBuild(id);
  }
}
function finishBuild(id) {
  const c4 = G.ch4, b = c4.builds[id];
  b.state = "done"; delete b.ops;
  if (id === "fire") putLandObj("campfire", VFIRE.x, VFIRE.z, { grill: [null, null], village: true });
  if (id === "chest") putLandObj("chest", CHEST_SPOT.x, CHEST_SPOT.z, { items: {}, shared: true });
  sfx.goal(); toast(tr("vFinished", { x: tr("b_" + id) }), 2.8);
  say("diary", "dBuilt_" + id);
  if (builtCount() === BUILDS.length && !G.goals.village) { goalDone("village"); say("diary", "dVillage"); }
  renderGoals(); checkEnd4(); saveSoon();
}
function renderVillagePanel(p, list) {
  const c4 = G.ch4;
  ui.row = Math.max(0, Math.min(BUILDS.length - 1, ui.row));
  BUILDS.forEach((id, i) => {
    const b = c4.builds[id], who = HUTS[id]?.who, ok = canBuild(id);
    const row = el("div", "row" + (i === ui.row ? " sel" : "") + (ok ? " ok" : ""));
    const cost = el("div", "cost");
    if (b?.state === "done") { const c = el("span", "have"); c.append(img(BUILD_ICON[id]), document.createTextNode("✓ " + tr("vDone"))); cost.appendChild(c); }
    else if (b) { const c = el("span", "have"); c.append(img(isHome("vos") ? "vos" : BUILD_ICON[id]), document.createTextNode(tr("vBuilding", { p: Math.floor((100 * b.t) / BUILD_T) }))); cost.appendChild(c); }
    else {
      for (const [k, n] of Object.entries(BUILD_COST[id])) { const c = el("span", (inv[k] || 0) >= n ? "have" : "lack"); c.append(img(k), document.createTextNode(`${inv[k] || 0}/${n}`)); cost.appendChild(c); }
      if (who && !isHome(who)) { const c = el("span", "lack"); c.append(img(who), document.createTextNode(tr("vHome"))); cost.appendChild(c); }
    }
    const txt = el("div", "txt"); txt.append(el("b", "", tr("b_" + id)), el("small", "", tr("vd_" + id)));
    row.append(el("span", "num", String(i + 1)), img(BUILD_ICON[id]), txt, cost);
    row.addEventListener("click", () => { ui.row = i; startBuild(id); renderPanel(); });
    list.appendChild(row);
  });
  const foot = el("div", "foot"); fillKeys(foot, raw(isHome("vos") ? "vKeysVos" : "vKeys"));
  p.replaceChildren(el("h2", "", tr("vTitle")), list, foot);
}
function villageKey(code) {
  if (["Enter", "Space", "KeyF"].includes(code)) startBuild(BUILDS[ui.row]);
  const dm = /^Digit([1-6])$/.exec(code); if (dm) { ui.row = +dm[1] - 1; startBuild(BUILDS[ui.row]); }
}
function updateSkills(dt) {
  const c4 = G.ch4;
  if (isHome("omar") && !isNightNow()) {
    c4.fishT += dt;
    if (c4.fishT >= FISH_EVERY) {
      c4.fishT = 0;
      const chest = sharedChest();
      if (chest) { const it = chest.data.items; if ((it.fish || 0) < 24) { it.fish = (it.fish || 0) + 1; c4.fish++; if (!G.flags.omarChest) { G.flags.omarChest = true; toast(tr("omarFishTip"), 2.8); } } }
      else if (c4.omarFish < 4) { c4.omarFish++; c4.fish++; if (c4.omarFish === 1 && !G.flags.omarHand) { G.flags.omarHand = true; toast(tr("omarHasFish"), 2.8); } }
    }
  }
  if (isHome("lena") && landObjsOf("planter").some((o) => o.data.crop) && !G.flags.lenaWater) { G.flags.lenaWater = true; toast(tr("lenaWater"), 2.8); }
}

// ---- evenings at the fire, the ship and the two endings ----
function updateFire4(dt) {
  const c4 = G.ch4, nearFire = Math.hypot(P.pos.x - VFIRE.x, P.pos.z - VFIRE.z) < 6.5;
  if (!G.goals.fire && built4("fire") && homeCount() === 3 && isNightNow() && nearFire && !sleeping) {
    for (const id of SURV_IDS) { const n = NPC[id], [bx, bz] = BENCHES[SURV_IDS.indexOf(id)]; if (Math.hypot(n.x - bx, n.z - bz) > 3) { n.x = bx; n.z = bz; n.y = groundY4(bx, bz, 6); } }
    c4.fireNight = true; c4.chatT = 40;
    talkLine("lena", "f1"); msgQ.push({ kind: "omar", text: `${tr("surv_omar")}: ${tr("f2")}`, key: "f2" }, { kind: "vos", text: `${tr("surv_vos")}: ${tr("f3")}`, key: "f3" }, { kind: "lena", text: `${tr("surv_lena")}: ${tr("f4")}`, key: "f4" });
    say("diary", "dFireNight");
    goalDone("fire"); checkEnd4(); saveSoon();
    return;
  }
  // later evenings: now and then somebody says something
  if (G.goals.fire && isNightNow() && nearFire && homeCount() === 3 && !msg && !msgQ.length) {
    c4.chatT -= dt;
    if (c4.chatT <= 0) { c4.chatT = 35 + Math.random() * 20; const id = SURV_IDS[Math.floor(Math.random() * 3)]; talkLine(id, "n_" + id); }
  }
}
function checkEnd4() {
  const c4 = G.ch4;
  if (!isCh4() || c4.shipAt || c4.ending || !GOALS4.every((g) => G.goals[g])) return;
  c4.shipAt = G.time + (isNightNow() ? Math.max(15, ((1.08 - dayPhase()) % 1) * DAY) : 20); // the next morning
}
function showShip(on) {
  if (!shipMesh) {
    shipMesh = makeShip(); scene.add(shipMesh);
    shipSmoke = new THREE.Group(); shipMesh.add(shipSmoke); shipSmoke.position.set(0, 11, -11.5);
    for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), smokeMat.clone()); m.userData.k = k / 18; m.userData.r = k * 1.7; shipSmoke.add(m); }
  }
  shipMesh.visible = on;
}
function updateShip(dt) {
  if (!shipMesh || !shipMesh.visible) return;
  if (!ending4) { shipMesh.position.x -= dt * 1.2; shipMesh.position.y = waveH(shipMesh.position.x, shipMesh.position.z, t) * 0.4 - 0.2; }
  for (const m of shipSmoke.children) {
    const u = m.userData; u.k = (u.k + dt * 0.05) % 1;
    const k = u.k; m.position.set(Math.sin(u.r + k * 4), k * 26, -k * k * 16); m.scale.setScalar(1.2 + k * 7);
    m.material.color.setScalar(0.32 + k * 0.25); m.material.opacity = 0.75 * (1 - k) * Math.min(1, k * 8);
  }
}
let choiceSel4 = 0;
function openFinalChoice() {
  choiceSel4 = 0; stopSteer4(true); if (ui.panel) closePanel();
  const opts = [["stay", "choiceStay", "stay"], ["signal", "choiceSignal", "villageFire"]];
  const row = el("div", "choices");
  const btns = opts.map(([k, label, ic], i) => {
    const b = el("button", "pick" + (i === choiceSel4 ? " sel" : "")); b.dataset.kind = k;
    b.append(img(ic), el("b", "", tr(label)), el("kbd", "", String(i + 1)));
    b.addEventListener("click", (e) => { e.stopPropagation(); startEnding4(k); });
    row.appendChild(b); return b;
  });
  const mark = () => btns.forEach((b, i) => b.classList.toggle("sel", i === choiceSel4));
  const move = (d) => { choiceSel4 = (choiceSel4 + d + 2) % 2; mark(); };
  const foot = el("p", "foot"); fillKeys(foot, raw("choiceKeys"));
  showCard("choice4", [el("small", "", tr("finalKicker")), el("h1", "", tr("finalTitle")), el("p", "lead", tr("finalLead")), row, foot], {
    Digit1: () => startEnding4("stay"), Digit2: () => startEnding4("signal"), Numpad1: () => startEnding4("stay"), Numpad2: () => startEnding4("signal"),
    ArrowLeft: () => move(-1), ArrowRight: () => move(1), KeyA: () => move(-1), KeyD: () => move(1), KeyQ: () => move(-1), KeyE: () => move(1),
    Enter: () => startEnding4(opts[choiceSel4][0]), Space: () => startEnding4(opts[choiceSel4][0]), KeyF: () => startEnding4(opts[choiceSel4][0]),
  });
  sfx.pop();
}
function startEnding4(kind) {
  const c4 = G.ch4;
  if (card.open) closeCard();
  stopSteer4(true); if (ui.panel) closePanel();
  c4.ending = kind; c4.choiceAt = null;
  ending4 = { kind, t: 0, carded: false };
  document.body.classList.add("cinema");
  $("radio").classList.remove("show"); msgQ.length = 0; msg = null;
  showShip(true);
  if (kind === "signal") {
    if (!bonfireMesh) { bonfireMesh = makeCampfire(); bonfireMesh.scale.setScalar(3.2); scene.add(bonfireMesh); }
    bonfireMesh.position.set(BONFIRE.x, topAt(BONFIRE.x, BONFIRE.z) ?? 0.5, BONFIRE.z); bonfireMesh.visible = true;
    shipMesh.position.set(70, 0, 260); shipMesh.rotation.y = Math.PI;
    sfx.crackle(); sfx.whoosh(1.4);
  } else {
    const ph = dayPhase(); if (ph < 0.6 || ph > 0.9) G.time += (((0.62 - ph) % 1) + 1) % 1 * DAY; // that evening
    shipMesh.position.set(SHIP0.x, 0, SHIP0.z); shipMesh.rotation.y = -Math.PI / 2;
    for (const id of SURV_IDS) { const n = NPC[id], [bx, bz] = BENCHES[SURV_IDS.indexOf(id)]; if (n && surv4(id).state === "home") { n.x = bx; n.z = bz; n.y = groundY4(bx, bz, 6); } }
  }
  sfx.jingle(); applyLook();
  saveGame();
}
const _ce = new THREE.Vector3();
function updateEnding4(dt) {
  const e = ending4; e.t += dt;
  const ease = (x) => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  if (e.kind === "stay") { // on the hill at sunset: the village, the fire, and the ship sailing away
    const k = ease(Math.min(1, e.t / 8)), h = (topAt(-7, 1) ?? 4) + 3.2;
    camera.position.set(lerp(-9, -6, k), h + k * 0.8, lerp(0.5, 2.5, k));
    _ce.set(lerp(VFIRE.x, 60, k * 0.75), lerp(1.2, 6, k), lerp(VFIRE.z, 300, k * 0.75));
    camera.lookAt(_ce);
    shipMesh.position.x -= dt * 4;
  } else if (e.t < 3.6) { // the bonfire roars, the ship turns toward the island
    const k = ease(e.t / 3.6);
    shipMesh.position.set(lerp(70, 34, k), 0, lerp(260, 120, k));
    camera.position.set(BONFIRE.x - 4.5, (topAt(BONFIRE.x, BONFIRE.z) ?? 0.5) + 2.4, BONFIRE.z - 5);
    _ce.set(lerp(BONFIRE.x, shipMesh.position.x, 0.55), 3, lerp(BONFIRE.z, shipMesh.position.z, 0.55)); camera.lookAt(_ce);
    if (bonfireMesh) animateCampfire(bonfireMesh, t, dt, 1);
  } else { // from the ship's deck: a last look back at the island
    const k = (e.t - 3.6) / 5;
    shipMesh.rotation.y = 0; shipMesh.position.set(34, waveH(34, 120, t) * 0.3 - 0.2, 120 + k * 45);
    camera.position.set(shipMesh.position.x + 1.2, shipMesh.position.y + 4.3, shipMesh.position.z - 13.4);
    _ce.set(lerp(20, 0, k), -2, 0); camera.lookAt(_ce);
    if (bonfireMesh) animateCampfire(bonfireMesh, t, dt, 1);
  }
  if (e.t > 8.6 && !e.carded) { e.carded = true; showEndCard(e.kind); }
}
function showEndCard(kind) {
  if (!G.flags.gameDone) platform.happytime(); // the story's end: the portal celebrates once
  G.flags.gameDone = true; platform.progress(100);
  sfx.jingle();
  const stats = [[tr("stDays"), String(Math.min(dayNum(), 99))], [tr("stRescued"), `${homeCount()}/3`], [tr("stBuildings"), String(builtCount())],
    [tr("stFishOmar"), String(G.ch4.fish || 0)], [tr("stCrops"), String(G.count.harvested || 0)], [tr("stDeaths"), String(G.count.deaths)]];
  const thanks = el("div", "teaser"); thanks.append(el("b", "", tr("endThanks")), el("p", "", tr("endThanksTxt")));
  const go = el("button", "btn", tr("endKeep")); go.id = "cardGo";
  const neu = el("button", "btn ghost", tr("newGame"));
  go.addEventListener("click", (e) => { e.stopPropagation(); keepPlaying(); });
  neu.addEventListener("click", (e) => { e.stopPropagation(); closeCard(); newGame(true); });
  const btns = el("div", "btns"); btns.append(go, neu);
  showCard("end", [el("small", "", tr("endKicker")), el("h1", "", tr(kind === "stay" ? "endStayTitle" : "endSignalTitle")), el("p", "lead", tr(kind === "stay" ? "endStayLead" : "endSignalLead")), statList(stats), thanks, btns]);
  saveGame();
}
function keepPlaying() {
  closeCard();
  ending4 = null; document.body.classList.remove("cinema");
  G.flags.sandbox = true;
  if (shipMesh) shipMesh.visible = false;
  renderGoals(); say("diary", G.ch4.ending === "stay" ? "dSandboxStay" : "dSandboxSignal");
  saveGame();
}

// ---- entering chapter 4, and leaving it (a load or a new game) ----
function ensureRaftRig() { // the beached raft gets its sail and rudder back if they went missing
  if (!objOf("sail")) { const free = [...cells.values()].map((m) => m.userData.cell).find(([x, z]) => !objs.has(key(x, z)) && cells.has(key(x, z + 1))); if (free) addObj("sail", free[0], free[1]); }
  if (!objOf("rudder")) { const back = [...cells.values()].map((m) => m.userData.cell).filter(([x, z]) => !objs.has(key(x, z)) && !cells.has(key(x, z + 1))).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0]; if (back) addObj("rudder", back[0], back[1]); }
}
function enter4() {
  measureRaft();
  const r = G.ch3.raft; raft.position.set(r.x, 0, r.z); raft.rotation.set(0, r.yaw, 0);
  for (const id of SURV_IDS) placeNPC(id);
  showGangway();
  showShip(!!G.ch4.shipSeen && !G.ch4.ending);
  if (G.ch4.ending === "signal") { if (!bonfireMesh) { bonfireMesh = makeCampfire(); bonfireMesh.scale.setScalar(3.2); scene.add(bonfireMesh); } bonfireMesh.position.set(BONFIRE.x, topAt(BONFIRE.x, BONFIRE.z) ?? 0.5, BONFIRE.z); bonfireMesh.visible = true; }
  if (shipMesh && G.ch4.shipSeen && !G.ch4.ending) { shipMesh.position.set(SHIP0.x, 0, SHIP0.z); shipMesh.rotation.y = -Math.PI / 2; }
  document.body.classList.add("ch4");
}
function leave4() {
  for (const id of SURV_IDS) { const n = NPC[id]; if (n && n.mesh.parent) n.mesh.parent.remove(n.mesh); }
  if (gangMesh) { scene.remove(gangMesh); gangMesh = null; }
  if (shipMesh) shipMesh.visible = false;
  if (bonfireMesh) bonfireMesh.visible = false;
  for (const i of islets) if (i.spot.panel) { i.spot.panel.rotation.z = 0; i.spot.panel.userData.lift = 0; }
  P_steer4 = null; ending4 = null;
  document.body.classList.remove("ch4", "sail4", "cinema");
}
function startChapter4(withIntro) {
  G.chapter = 4;
  G.ch4 = freshCh4();
  G.flags.chapter3Done = true;
  G.ch3.revealed = true; G.ch3.salvage = 0; // the tide uncovered more of the wreck: scrap for a crowbar
  for (const g of GOALS4) G.goals[g] = false;
  G.time = Math.max(G.time, (CH4_PHASE - START_PHASE) * DAY);
  G.rain.until = -1; G.rain.next = G.time + 300; rainK = 0;
  ensureRaftRig();
  // the raft is pushed back into the water and turned to face the sea
  G.ch3.raft = { x: LANDING.x, z: LANDING.z + 0.5, yaw: Math.PI + 0.35 };
  enter4();
  showIslets(true);
  sel = "hook"; setHeld(); renderHotbar(); renderGoals(); renderStats(); applyLook();
  const after = () => { say("diary", "dCh4Start"); say("radio", "rCh4"); say("diary", "dCh4Plan"); };
  if (withIntro) startIntro(["intro4_1", "intro4_2", "intro4_3"], after); else after();
  saveGame();
}
// everything chapter 4 does in a frame (after chapter 3's island update)
function updateCh4(dt) {
  const c4 = G.ch4;
  updateNPCs(dt);
  // passengers step ashore once the raft is back
  const cs = raftToScene(raftCenter.x, raftCenter.z, _rl);
  if (Math.hypot(cs.x, cs.z) < HOME_R) arriveHome();
  updateBuilds(dt);
  updateSkills(dt);
  updateFire4(dt);
  if (c4.shipAt && G.time >= c4.shipAt && !c4.shipSeen) {
    c4.shipSeen = true; showShip(true); shipMesh.position.set(SHIP0.x, 0, SHIP0.z); shipMesh.rotation.y = -Math.PI / 2;
    sfx.radio(); say("radio", "rShip"); say("diary", "dShip"); c4.choiceAt = G.time + 14;
  }
  updateShip(dt);
  if (c4.choiceAt && G.time >= c4.choiceAt && !c4.ending && !card.open && !ui.panel && !sleeping && !dead) { c4.choiceAt = null; openFinalChoice(); }
}

// ---- aiming and actions in chapter 4 ----
function aim4(o, d, near) {
  ray.far = 4.5;
  const rh = ray.intersectObjects([...objs.values()].map((q) => q.hit), false);
  if (rh.length) near("raftobj", rh[0].distance, { obj: rh[0].object.userData.obj });
  for (const id of SURV_IDS) {
    const n = NPC[id], st = surv4(id); if (!n || st.state === "raft") continue;
    const p = n.mesh.getWorldPosition(_v);
    if (st.state === "trapped") { const tt = raySphere(o, d, p.x, p.y + 0.5, p.z, 1.15); if (tt !== null && tt < 4.5) near("lena4", tt, {}); continue; }
    if (st.state === "sick") { const tt = raySphere(o, d, p.x, p.y + 0.3, p.z, 1.0); if (tt !== null && tt < 4.5) near("omar4", tt, {}); continue; }
    if (st.state === "rock") { const tt = raySphere(o, d, ROCK_C.x, ROCK_TOP * 0.6, ROCK_C.z, 3.6); if (tt !== null && tt < 11) near("rock4", tt, {}); continue; }
    const tt = raySphere(o, d, p.x, p.y + 1.1, p.z, 0.55); if (tt !== null && tt < 4) near("villager", tt, { npc: id });
  }
}
function act4() { // { label, run } for what F does now (run null = just information)
  const k = a3.kind;
  if (k === "raftobj") return objAction(a3.obj, sel);
  if (k === "lena4") return sel === "crowbar" && inv.crowbar > 0 ? { label: raw("actPry"), run: freeLena } : { label: raw(inv.crowbar > 0 ? "actPickCrowbar" : "actNeedCrowbar"), run: null };
  if (k === "omar4") {
    const st = surv4("omar");
    if (FOODS4.includes(sel) && inv[sel] > 0 && !st.fed) return { label: raw("actGiveOmar", { x: raw("it_" + sel) }), run: () => giveOmar(sel) };
    if (WATERS4.includes(sel) && inv[sel] > 0 && !st.drank) return { label: raw("actGiveOmar", { x: raw("it_" + sel) }), run: () => giveOmar(sel) };
    return { label: raw("actOmarNeeds", { a: st.fed ? "✓" : "✗", b: st.drank ? "✓" : "✗" }), run: () => talkLine("omar", "s_omar") };
  }
  if (k === "rock4") return sel === "gangway" && inv.gangway > 0 ? { label: raw("actGangway"), run: layGangway } : { label: raw(inv.gangway > 0 ? "actPickGangway" : "actNeedGangway"), run: () => talkLine("vos", "s_vos") };
  if (k === "villager") return { label: raw("actTalk", { x: raw("surv_" + a3.npc) }), run: () => talkTo(a3.npc) };
  return null;
}
function primary4() { // true: chapter 4 handled the F press
  if (ending4) return true;
  if (P_steer4) { stopSteer4(); return true; }
  computeAim3();
  const a = act4();
  if (a && a.run && hook.state === "held") { a.run(); swing = 1; saveSoon(); return true; }
  if (a && !a.run) { toast(a.label.replace(/\[|\]/g, ""), 2.2); sfx.denied(); return true; }
  return false;
}
function hint4() {
  if (ending4) return "";
  if (P_steer4) return raw("hSteer4");
  const a = act4();
  if (a) return a.run ? raw("clickDo", { a: a.label }) : a.label;
  if (onRaft4() && (sel === "spear" || sel === "knife") && shark.state !== "flee" && shark.head(_h).distanceTo(camera.position) < 6) return raw("hStabShark");
  return null;
}
function goalText4(g) {
  if (g === "village") return tr("g4_village", { n: builtCount() });
  const st = G.ch4 && SURV_IDS.includes(g) ? surv4(g).state : null;
  if (st === "raft" || st === "free") return tr("g4_" + g) + " — " + tr("g4OnWay");
  return tr("g4_" + g);
}
function tipText4() {
  const c4 = G.ch4, s = G.stats, gl = G.goals;
  if (c4.ending || G.flags.sandbox) return raw("tipFree4");
  if (P_steer4) return raw("tipSteer4");
  if (s.water < 30 && !(inv.bottle || inv.cupWater || inv.coconut)) return raw("tipDrinkPool");
  if (s.food < 30 && !["fish", "cooked", "coconut", "banana", "potato", "bakedPotato", "cookedMeat", "meat"].some((k) => inv[k] > 0)) return raw("tipFood3");
  if (SURV_IDS.some((id) => surv4(id).state === "raft")) return raw("tipSailHome");
  const wait = SURV_IDS.find((id) => surv4(id).state === "free");
  if (wait) return raw("tipBoard", { x: raw("surv_" + wait) });
  const away = (id) => { const I = ISLETS[SURV_IDS.indexOf(id)]; return Math.hypot(P.pos.x - I.x, P.pos.z - I.z) > 30; };
  const sailTo = (id) => raw(onRaft4() ? "tipSteerTo" : "tipSailTo", { x: raw("surv_" + id) });
  if (surv4("lena").state === "trapped") {
    if (!(inv.crowbar > 0)) return inv.scrap >= 2 && inv.plank >= 1 ? raw("tipCrowbar") : raw("tipScrap4");
    return away("lena") ? sailTo("lena") : raw("tipPry");
  }
  if (surv4("omar").state === "sick") {
    const st = surv4("omar");
    if (!st.fed && !FOODS4.some((k) => inv[k] > 0)) return raw("tipOmarFood");
    if (!st.drank && !WATERS4.some((k) => inv[k] > 0)) return raw("tipOmarWater");
    return away("omar") ? sailTo("omar") : raw("tipOmarGive");
  }
  if (surv4("vos").state === "rock") {
    if (!(inv.gangway > 0)) return raw("tipGangway");
    if (away("vos")) return sailTo("vos");
    return shark.state === "flee" ? raw("tipLayGangway") : raw("tipDriveShark");
  }
  if (!gl.village) return BUILDS.some((k) => c4.builds[k]?.state === "building") ? raw("tipBuilding", { n: builtCount() }) : raw("tipVillage", { n: builtCount() });
  if (!gl.fire) return raw("tipFireNight");
  return raw("tipShip");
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
    const onRaft = !isCh3() && cells.has(key(Math.round(hook.pos.x), Math.round(hook.pos.z))) && hook.pos.y < bob + RAFT_TOP + 0.05;
    const onLand3 = isCh3() && solidTopAt(hook.pos.x, hook.pos.y, hook.pos.z) !== null;
    if (hook.pos.y < w || onRaft || onLand3) {
      hook.state = "water";
      if (!onRaft && !onLand3) { sfx.splash(0.7); splashAt(hook.pos.x, hook.pos.z, 6, 1.4); } else sfx.knock();
      // open water: a fish may bite if you wait
      const far = isCh3() ? !onLand3 && !islandLandAt(hook.pos.x, hook.pos.z) && bedTop(hook.pos.x, hook.pos.z) < -0.4 : !onRaft && rectGap(hook.pos.x, hook.pos.z) > 2.2;
      const rodK = G.flags.rod; // the fishing rod: a bite every cast, and sooner
      hook.biteT = far && (cfg.alwaysBite || rodK || Math.random() < 0.7) ? (cfg.alwaysBite ? 1.2 : rodK ? 1 + Math.random() * 1.6 : 2 + Math.random() * 3.5) : Infinity;
    }
    hookObj.rotation.set(-Math.atan2(hook.vel.y, Math.hypot(hook.vel.x, hook.vel.z)), Math.atan2(hook.vel.x, hook.vel.z), 0);
  }
  if (hook.state === "water") {
    const w = waveH(hook.pos.x, hook.pos.z, t);
    hook.pos.y = w + 0.02;
    if (isCh3()) { const lt = topAt(hook.pos.x, hook.pos.z); if (lt !== null && lt > hook.pos.y - 0.02) hook.pos.y = lt + 0.02; }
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
    const onRaft = !isCh3() && cells.has(key(Math.round(hook.pos.x), Math.round(hook.pos.z)));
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

const currentK = () => (G.chapter >= 2 ? 0.06 : 1); // chapter 2: the current has died down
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
  } else if (spawnT <= 0 && free < 11 && G.flags.radio && G.chapter === 1) { spawnDebris(TYPES[Math.floor(Math.random() * TYPES.length)], -38 - Math.random() * 6, -16 + Math.random() * 26); spawnT = 2.6 + Math.random() * 2.2; }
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
  if (isCh3()) { h = hint3(); if (h !== hintTxt) { hintTxt = h; fillKeys($("reelhint"), h); } $("reelhint").style.opacity = h ? "1" : "0"; return; }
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
  platform.gameplay(running); // gameplayStart/Stop on the portal: menus, pause, chapter cards and the prologue are breaks
  if (running) while (rem > 1e-4) { const d = Math.min(rem, 1 / 30); step(d); rem -= d; }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
let saveT = 0, saveSoonT = -1;
function step(dt) {
  t += dt;
  if (!dead && !card.open) G.time += dt;
  sharkCtx.t = t;
  const ch3 = isCh3();
  if (G.chapter === 2 && G.ch2) { updateStorm(dt); updateSail(dt); }
  applyLook();
  const prevBob = bob;
  if (isCh4()) { // the raft is a boat again: it floats, sails and carries you
    updateRaft4(dt);
    if (P_steer4) lockAtRudder(); else if (!ending4) updatePlayer3(dt);
  } else if (ch3) { // the raft lies beached in the shallows; you walk the island
    bob = 0; raft.position.y = -0.12 + waveH(raft.position.x, raft.position.z, t) * 0.25; raft.rotation.z = 0; raft.rotation.x = 0;
    updatePlayer3(dt);
  } else {
    bob = waveH(0, 0, t) * 0.9;
    raft.position.y = bob;
    raft.rotation.z = (waveH(1.5, 0, t) - waveH(-1.5, 0, t)) * 0.12;
    raft.rotation.x = -(waveH(0, 1.5, t) - waveH(0, -1.5, t)) * 0.12;
    updatePlayer(dt, prevBob);
  }
  if (settings.smooth) { const k = 1 - Math.exp(-dt * 24); P.yaw += (lookTarget.yaw - P.yaw) * k; P.pitch += (lookTarget.pitch - P.pitch) * k; }
  else { P.yaw = lookTarget.yaw; P.pitch = lookTarget.pitch; }
  shakeK = Math.max(0, shakeK - dt * 1.6);
  const sh = shakeK * shakeK * 0.08;
  camera.position.set(P.pos.x + (Math.random() - 0.5) * sh, P.pos.y + EYE + (ch3 ? eyeOff : 0) + (P.onGround ? Math.sin(P.walkT * 2) * 0.03 : 0) + (Math.random() - 0.5) * sh, P.pos.z);
  camera.rotation.set(P.pitch, P.yaw, (isCh4() ? 0 : raft.rotation.z * 0.5) + Math.sin(t * 0.8) * 0.004);
  if (ending4) updateEnding4(dt); // the closing shots take the camera
  // hands
  const charge = hook.state === "charging" ? hook.charge : 0;
  swing = Math.max(0, swing - dt * 4);
  let th = 0;
  if (thrustT > 0) {
    thrustT -= dt; const k = 1 - thrustT / 0.4; th = Math.sin(Math.min(1, k) * Math.PI);
    if (!thrustHit && k > 0.35) { thrustHit = true; ch3 ? resolveThrust3() : resolveThrust(); }
  }
  const chop = sel === "axe" || sel === "pickaxe"; // tools swing down instead of stabbing
  const bd = sel === "bow" ? bow.draw : 0;
  view.position.set(0.3 + Math.sin(P.walkT) * 0.01 - bd * 0.12, -0.3 + Math.abs(Math.cos(P.walkT)) * 0.01 - charge * 0.04 + Math.sin(t * 1.3) * 0.003 + th * (chop ? -0.04 : 0.06) + bd * 0.08, -0.5 + charge * 0.12 - swing * 0.1 - th * (sel === "spear" ? 0.75 : chop ? 0.15 : 0.35) + bd * 0.08);
  view.rotation.set(charge * 0.6 - swing * 0.5 - th * (chop ? -0.9 : 0.15) + (chop ? 0.5 * (1 - th) - 0.3 : 0), 0.08 - th * 0.08 + bd * 0.1, 0);
  if (sel === "bow" && heldModels.bow) setBowDraw(heldModels.bow, bd, inv.arrow > 0);
  tip.position.set(0.03, 0.16, -0.15);
  view.visible = started && !P_steer && !P_steer4 && !ending4; // at the tiller both hands are on the rudder
  updateHook(dt);
  updateDebris(dt);
  updateFish(dt);
  updateParts(dt);
  // the shark: a swimmer is prey once they have been in the water a moment
  sharkCtx.radius = ch3 ? 27 : raftCenter.half;
  sharkCtx.center = ch3 ? ISLE_C : raftCenter;
  if (isCh4()) sharkPlace4();
  sharkCtx.pickBlock = ch3 ? noBlock : pickBlock;
  // the opening (chapter 1, before the radio crate): on the single plank the first W is a splash, so the shark only
  // circles then; swimming becomes deadly once the story has started
  const opening = G.chapter === 1 && !G.flags.radio;
  sharkCtx.swimmer = P.inWater && P.waterT > 0.6 && !dead && !opening && (!ch3 || deepAt(P.pos.x, P.pos.z)) ? P.pos : null;
  // the shark is bolder at night and in the storm: it comes for the raft sooner and hunts faster
  const night = look.night > 0.5 ? 1 : 0;
  if (shark.state === "circle") shark.biteT -= dt * (0.6 * night + 1.2 * stormK);
  sharkCtx.aggro = 1 + 0.2 * night + 0.25 * stormK;
  shark.update(dt, sharkCtx);
  if (G.chapter === 2 && G.ch2) { updatePet(dt); updatePOIs(dt); updateWake(dt); updateRig(dt); updateSmoke(dt); }
  if (ch3) updateCh3(dt);
  for (const m of cells.values()) {
    const u = m.userData;
    if (u.shake > 0) { u.shake = Math.max(0, u.shake - dt * 2.2); m.position.x = u.cell[0] + (Math.random() - 0.5) * 0.1 * u.shake; m.position.z = u.cell[1] + (Math.random() - 0.5) * 0.1 * u.shake; m.position.y = BLOCK_Y + (Math.random() - 0.5) * 0.06 * u.shake; }
  }
  // objects: fire, cooking, catcher water
  let fire = null, fireD = Infinity;
  for (const o of allObjs()) {
    if (o.type !== "campfire") continue;
    animateCampfire(o.mesh, t, dt, Math.max(look.night, stormK * 0.6));
    const fd = Math.hypot(o.mesh.position.x - P.pos.x, o.mesh.position.z - P.pos.z) + (landObjs.size && o.mesh.parent === raft ? 1e3 : 0);
    if (fd < fireD) { fireD = fd; fire = o; }
    o.data.grill.forEach((g, i) => {
      if (!g) return;
      const wasDone = g.t >= COOK_T[g.kind];
      g.t += dt;
      if (!wasDone && g.t >= COOK_T[g.kind]) {
        grillMesh(o, i); sfx.sizzle(); sfx.pop();
        if (g.kind === "fish") { G.count.cooked++; if (!G.goals.cooked) G.goals.cooked = true; checkGoals(); toast(tr("fishDone"), 2); }
        else toast(tr(g.kind === "cup" ? "cupDone" : "foodDone"), 2);
      }
    });
    if (Math.random() < dt * 3 && o.mesh.getWorldPosition(tmp).distanceTo(camera.position) < 8) sfx.crackle();
  }
  if (fire) { fire.mesh.getWorldPosition(fireLight.position); fireLight.position.y += 0.6; fireLight.intensity = (1.2 + look.night * 5) * (0.85 + 0.15 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29)); }
  else fireLight.intensity = 0;
  updateRain(dt);
  // building and aiming
  if (ch3) { computeAim3(); showMarkers(false); ghost.visible = false; showPlace3(); updateRemove3(dt); }
  else computeAim();
  const placing = !ch3 && (sel === "plank" || OBJ_TYPES.has(sel)) && inv[sel] > 0;
  if (!ch3) showMarkers(placing && !btn.r && !aim.obj);
  ghost.visible = placing && !!aim.place && !btn.r && !aim.obj;
  if (ghost.visible) {
    const top = OBJ_TYPES.has(sel);
    ghost.scale.set(top ? 0.8 : 1, top ? 0.8 : 1, top ? 0.8 : 1);
    ghost.position.set(aim.place[0], top ? RAFT_TOP + 0.4 : BLOCK_Y, aim.place[1]);
    ghostBox.material.opacity = 0.26 + Math.sin(t * 5) * 0.08;
  }
  if (!ch3) updateRemove(dt);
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
// Format version 3 (chapter 3). Version-1 (chapter 1, also under the old key) and version-2 (chapter 2) saves are
// migrated when they are read: nothing in them changes meaning, chapter 3 adds its own `ch3` block.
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
    ch3: isCh3() ? {
      ...G.ch3, edits: cellEdits(), pos3: [P.pos.x, P.pos.y, P.pos.z],
      objs: [...landObjs.values()].map((o) => ({ type: o.type, x: o.x, y: o.y, z: o.z, base: o.base, data: o.data })),
      bags: bags3.map((b) => ({ x: b.x, y: b.y, z: b.z, items: b.items })),
      arrows: arrows3.filter((a) => a.stuck).map((a) => a.mesh.position.toArray().map((v) => +v.toFixed(2))),
    } : null,
    ch4: isCh4() ? { ...G.ch4, sail: { ...G.ch4.sail, v: 0, omega: 0, turn: 0 } } : null,
  };
}
function saveGame() {
  saveT = 0; saveSoonT = -1;
  if (!started) return;
  try { platform.save(SAVE_KEY, JSON.stringify(serialize())); } catch {}
}
// v1 -> v4: chapter 1, no chapter-2/3/4 state; v2 -> v4: chapter 1 or 2; v3 -> v4: chapters 1-3, no chapter-4 state.
// The rest keeps its shape.
function migrate(s) {
  if (!s || !Array.isArray(s.cells)) return null;
  if (s.v === 1) return { ...s, v: SAVE_V, chapter: 1, ch2: null, ch3: null, ch4: null, migratedFrom: 1 };
  if (s.v === 2) return { ...s, v: SAVE_V, chapter: s.chapter === 2 ? 2 : 1, ch3: null, ch4: null, migratedFrom: 2 };
  if (s.v === 3) return { ...s, v: SAVE_V, chapter: Math.min(3, s.chapter || 1), ch4: null, migratedFrom: 3 };
  if (s.v === 4) return s;
  return null;
}
function readSave() {
  try {
    let raw0 = platform.load(SAVE_KEY);
    if (!raw0 && !DEBUG) raw0 = platform.load(LEGACY_KEY);
    return migrate(JSON.parse(raw0 || "null"));
  } catch { return null; }
}
function clearWorld() {
  leaveIsland();
  if (PET.mesh && PET.mesh.parent) PET.mesh.parent.remove(PET.mesh);
  for (const h of HEARTS) raft.add(h.s);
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
// ?chapter=4 (tests, screenshots, a quick look): chapter 3 done (a small camp, the antenna on the hill), then chapter 4
function newChapter4Game(withIntro) {
  newChapter3Game(false);
  msgQ.length = 0; msg = null;
  const put = (type, x, z) => putLandObj(type, x, z);
  put("antenna", SUMMIT.x, SUMMIT.z); put("workbench", -1, 11); put("campfire", 1, 12); put("chest", 3, 11);
  const bed = put("bed", -2, 12); G.ch3.spawn = { x: bed.x, z: bed.z, y: bed.base + LOBJ_TOP.bed };
  const pl = put("planter", -12, 10); pl.data.crop = "potato"; pl.data.g = 0.3; pl.data.wetUntil = G.time + 200; updatePlanter(pl, 0);
  put("planter", -12, 11);
  G.ch3.revealed = true;
  Object.assign(G.goals, { shelter: true, water: true, bow: true, crop: true, antenna: true });
  Object.assign(G.flags, { chapter3Done: true, oldFire: true, night4: true, built3: true, bedTip: true, fire3: true, bench: true, planterTip: true, chop1: true, seedTip: true, planted: true });
  Object.assign(G.count, { placed: 40, harvested: 2, boars: 1, palms: 3 });
  Object.assign(G.inv, { axe: 1, pickaxe: 1, bow: 1, arrow: 6, torch: 2, plank: 14, stone: 8, rope: 4, leaf: 4, scrap: 2, thatch: 4, cup: 1, cupWater: 1, bakedPotato: 1, banana: 2, seedPotato: 1 });
  G.time = Math.max(G.time, (CH4_PHASE - 0.2 - START_PHASE) * DAY);
  startChapter4(withIntro);
}
// ?chapter=3 (tests, screenshots, a quick look): chapters 1 and 2 done, with a dog, then chapter 3 begins on the beach
function newChapter3Game(withIntro) {
  newChapter2Game(false);
  msgQ.length = 0; msg = null;
  Object.assign(G.ch2.pet, { kind: "dog", state: "raft", x: 0, z: 0, food: 85 });
  Object.assign(G.flags, { setSail: true, steered: true, sailPlaced: true, rudderPlaced: true, chapter2Done: true, rod: true });
  for (const g of ["sail", "rudder", "pet", "storm", "island"]) G.goals[g] = true;
  addObj("sail", 0, 1); addObj("rudder", 0, 2);
  Object.assign(G.inv, { cloth: 0, plank: 6, rope: 3, leaf: 2, scrap: 1, fish: 1, coconut: 2, nails: 2 });
  G.ch2.dist = 1150; G.count.deaths = 0;
  G.time = (2.95 - START_PHASE) * DAY;
  startChapter3(withIntro);
}
function loadGame(s = readSave()) {
  if (!s) return false;
  try {
    clearWorld();
    G = freshState();
    Object.assign(G.stats, s.stats); Object.assign(G.inv, s.inv); Object.assign(G.flags, s.flags); Object.assign(G.goals, s.goals); Object.assign(G.count, s.count);
    Object.assign(G.rain, s.rain || {}); G.time = s.time || 0; inv = G.inv;
    G.chapter = s.chapter === 4 && s.ch4 && s.ch3 && s.ch2 ? 4 : s.chapter >= 3 && s.ch3 && s.ch2 ? 3 : s.chapter >= 2 && s.ch2 ? 2 : 1;
    for (const [x, z] of s.cells) addBlock(x, z);
    if (!cells.has("0,0")) addBlock(0, 0);
    for (const o of s.objs || []) if (cells.has(key(o.x, o.z)) && OBJ_TYPES.has(o.type)) addObj(o.type, o.x, o.z, o.data);
    if (s.tail && G.chapter === 1) { Object.assign(tailState, s.tail); tail.visible = true; } else tail.visible = false;
    if (G.chapter >= 2) {
      const c2 = Object.assign(freshCh2(), s.ch2);
      c2.pet = Object.assign(freshCh2().pet, s.ch2.pet || {});
      c2.storm = Object.assign({ phase: "none", t: 0, k: 0 }, s.ch2.storm || {});
      G.ch2 = c2; Fr = c2.frame; applyFrame();
      stormK = c2.storm.k || 0;
      ensureIsland();
      if (c2.bank) showBank();
      for (const w of c2.wrecks) { showWing(w); if (!w.looted && G.chapter === 2) spawnWreckLoot(w); }
      if (c2.door) showDoor();
      if (G.chapter === 4) G.ch4 = load4(s);
      if (G.chapter >= 3) load3(s);
      else if (c2.pet.state === "raft" && c2.pet.kind) { buildPet(c2.pet.kind); raft.add(PET.mesh); if (!cells.has(key(Math.round(c2.pet.x), Math.round(c2.pet.z)))) { c2.pet.x = 0; c2.pet.z = 0; } }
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
    if (G.chapter >= 3) { const [x, y, z] = s.ch3.pos3 || [LANDING.x, 1, LANDING.z - 4]; P.pos.set(x, (topAt(x, z) ?? y) > y + 0.6 ? topAt(x, z) + 0.05 : y + 0.05, z); P.onGround = false; }
    if (G.chapter === 4) { if (G.ch4.ending) G.flags.sandbox = true; raftHomeIfLost(); }
    lookTarget.yaw = P.yaw = s.yaw ?? 0.35; lookTarget.pitch = P.pitch = -0.15;
    sel = s.sel || "hook";
    rainK = G.time < G.rain.until ? 1 : 0;
    started = true; view.visible = true; document.body.classList.remove("menu");
    setHeld(); renderHotbar(); renderGoals(); renderStats(); applyLook();
    say("diary", G.chapter === 4 ? "dWelcomeBack4" : G.chapter === 3 ? "dWelcomeBack3" : G.chapter === 2 ? "dWelcomeBack2" : "dWelcomeBack", { d: dayNum() });
    // a finished chapter 1 (also from an old save): offer chapter 2 right away
    if (G.chapter === 1 && G.flags.chapterDone && !DEBUG) setTimeout(() => { if (G.chapter === 1 && !card.open) completeChapter(); }, 600);
    // a finished chapter 3 (saved before chapter 4 existed): offer chapter 4 right away
    if (G.chapter === 3 && G.flags.chapter3Done && !DEBUG) setTimeout(() => { if (G.chapter === 3 && !card.open) completeChapter3(true); }, 600);
    return true;
  } catch (e) {
    console.warn("save could not be loaded, starting fresh", e && e.message);
    return false;
  }
}
// chapter 4 from a save: survivors, buildings, the raft's sail and the story so far
function load4(s) {
  const f = freshCh4(), c4 = Object.assign(f, s.ch4);
  c4.surv = { lena: { ...freshCh4().surv.lena, ...(s.ch4.surv?.lena || {}) }, omar: { ...freshCh4().surv.omar, ...(s.ch4.surv?.omar || {}) }, vos: { ...freshCh4().surv.vos, ...(s.ch4.surv?.vos || {}) } };
  c4.sail = { ...freshCh4().sail, ...(s.ch4.sail || {}), v: 0, omega: 0, turn: 0 };
  c4.builds = s.ch4.builds || {}; c4.wind = { ...freshCh4().wind, ...(s.ch4.wind || {}) };
  for (const g of GOALS4) G.goals[g] = !!s.goals?.[g];
  return c4;
}
// chapter 3 from a save: the island with your changes, your camp, your bags and the pet
function load3(s) {
  const c3 = Object.assign(freshCh3(), s.ch3);
  G.ch3 = c3;
  for (const g of GOALS3) G.goals[g] = !!s.goals?.[g];
  applyEdits(c3.edits || []); voxDirty = (c3.edits || []).length > 0;
  rebuildProps(goneSet()); propsDirty = true;
  enterIsland();
  for (const o of c3.objs || []) if (LAND_OBJ.has(o.type)) addLandObj(o.type, o.x, o.y, o.z, o.base, o.data);
  for (const b of c3.bags || []) addBag(b.x, b.y, b.z, b.items);
  for (const [x, y, z] of c3.arrows || []) { const m = makeArrow(); m.position.set(x, y, z); m.rotation.x = -1.5; scene.add(m); arrows3.push({ mesh: m, pos: m.position.clone(), vel: new THREE.Vector3(), stuck: true, power: 0, age: 0 }); }
  delete c3.objs; delete c3.bags; delete c3.arrows; delete c3.edits; delete c3.pos3;
  placePetLand();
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
  const sub = (c) => tr(c === 4 ? "menuSub4" : c === 3 ? "menuSub3" : c === 2 ? "menuSub2" : "menuSub");
  $("menuSub").textContent = save && !started ? `${sub(save.chapter)} · ${tr("menuSave", { d: Math.floor(START_PHASE + (save.time || 0) / DAY) + 1 })}` : sub(G.chapter);
}
$("btnContinue").addEventListener("click", (e) => {
  e.stopPropagation(); startAudio();
  if (!started && !loadGame()) (CH4_START ? newChapter4Game(true) : CH3_START ? newChapter3Game(true) : CH2_START ? newChapter2Game(true) : newGame(true));
  lockPointer();
});
$("btnNew").addEventListener("click", (e) => {
  e.stopPropagation(); startAudio();
  if ((started || readSave()) && !confirmNew) { confirmNew = true; renderMenu(); return; }
  confirmNew = false; CH4_START ? newChapter4Game(true) : CH3_START ? newChapter3Game(true) : CH2_START ? newChapter2Game(true) : newGame(true); lockPointer(); renderMenu();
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
platform.loadingStop();
requestAnimationFrame(loop);
// the menu backdrop animates without the game clock running
(function idle() { if (!started) { t += 1 / 60; sharkCtx.t = t; bob = waveH(0, 0, t) * 0.9; raft.position.y = bob; P.pos.y = bob + RAFT_TOP; camera.position.set(-3.2, bob + 2.4, 4.6); camera.rotation.set(-0.22, -0.55, 0); shark.update(1 / 60, { ...sharkCtx, swimmer: null, pickBlock: () => null }); ocean.material.uniforms.uTime.value = t; updateFish(1 / 60); if (!MANUAL) requestAnimationFrame(idle); } })();

// ---------- debug hooks (tests, screenshots, recording: ?debug) ----------
if (DEBUG) {
  overlay.classList.add("hidden");
  if (!params.has("menu")) { if (!(params.has("continue") && loadGame())) (CH4_START ? newChapter4Game(params.has("intro")) : CH3_START ? newChapter3Game(params.has("intro")) : CH2_START ? newChapter2Game(params.has("intro")) : newGame(params.has("intro"))); }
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
    audio: () => startAudio(), muted: () => isMuted(), gameplay: () => platform.playing, adBreak,
    advance: (dt) => { let r = dt; while (r > 1e-4) { const d = Math.min(r, 1 / 30); step(d); r -= d; } renderer.render(scene, camera); },
    fast: (dt) => { let r = dt; while (r > 1e-4) { const d = Math.min(r, 1 / 10); step(d); r -= d; } renderer.render(scene, camera); },
    render: () => renderer.render(scene, camera),
    key: (code, on) => (on ? keys.add(code) : keys.delete(code)),
    setTime: (sec) => { G.time = sec; applyLook(); },
    setPhase: (p) => { G.time = (p - START_PHASE) * DAY; applyLook(); },
    rain: (on) => { G.rain.until = on ? G.time + 60 : -1; rainK = on ? 1 : 0; },
    save: () => { saveGame(); return platform.load(SAVE_KEY); }, clearSave: () => platform.clear(SAVE_KEY),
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
    islandVisible: () => !!island && island.visible, islandHaze: () => (island ? 1 - landMats()[0].color.r : 1),
    compass: () => ({ isle: hud2.isle?.style.transform, op: hud2.isle?.style.opacity }),
    msg: () => (msg ? msg.key : null), msgs: () => msgQ.map((m) => m.key),
    // chapter 3
    ch3Game: (intro) => newChapter3Game(!!intro), startChapter3, get ch3() { return G.ch3; }, landObjs, bags3, arrows3, crabs, boars, gulls, PROPS, POOL, SUMMIT, LANDING, CAMP, LAGOON, SURVIVORS,
    cellAt, topAt, setCellAt: (x, y, z, t) => { setCell(x, y, z, t ? { t, h: 1, p: true } : null); voxDirty = true; checkShelter(); },
    aim3: () => { computeAim3(); return { kind: a3.kind, npc: a3.npc ?? null, t: a3.t, place: a3.place, placeObj: a3.placeObj ? { ...a3.placeObj } : null, prop: a3.prop ? { kind: a3.prop.kind, id: a3.prop.id } : null, block: a3.block ? { x: a3.block.x, y: a3.block.y, z: a3.block.z, t: a3.block.c.t } : null, obj: a3.obj?.type ?? null }; },
    addLandObj: (type, x, z) => { const y0 = topAt(x, z); const c = cellAt(x, Math.round(y0 - 0.5 + 0.01), z); const cy = c && c.h < 1 ? Math.round(y0 - 0.5 + 0.01) : Math.round(y0 + 0.5); return addLandObj(type, x, cy, z, y0); },
    refreshProps, shelter: shelterState, gone: (id) => G.ch3.gone[id] !== undefined, bow, pet3: () => (G.ch3 ? { ...G.ch3.pet, kind: G.ch2?.pet.kind, state: G.ch2?.pet.state, digT: PET.digT, digNext: PET.digNext, sleeping: zzz.visible, onScene: PET.mesh?.parent === scene } : null),
    eye: () => eyeOff, voxRay: (o, d, m) => { const r = voxRay(o, d, m); return r && { x: r.x, y: r.y, z: r.z, nx: r.nx, ny: r.ny, nz: r.nz, t: r.t }; }, cam: () => ({ p: camera.position.toArray(), d: camera.getWorldDirection(new THREE.Vector3()).toArray() }), sleeping: () => !!sleeping, nearBench, isNight: isNightNow, completeChapter3, deep: (x, z) => deepAt(x, z),
    // chapter 4
    ch4Game: (intro) => newChapter4Game(!!intro), startChapter4, get ch4() { return G.ch4; }, NPC, ISLETS, ROCK_C, VFIRE, BENCHES, HUTS, DOCK, BUILDS,
    raft4: () => ({ ...G.ch3.raft, y: raft.position.y, v: G.ch4.sail.v, level: G.ch4.sail.level, aground: !!G.ch4.aground, onRaft: onRaft4(), steering: !!P_steer4 }),
    moveRaft: (x, z, yaw) => { moveRaftTo(x, z, yaw ?? G.ch3.raft.yaw); }, raftScene: (lx, lz) => raftToScene(lx, lz, {}), seats: () => seatCells(),
    steer4: (on) => { if (on) startSteer4(objOf("rudder")); else stopSteer4(true); }, act4: () => { computeAim3(); const a = act4(); return a ? { label: a.label, run: !!a.run, kind: a3.kind } : { kind: a3.kind }; },
    surv: (id) => ({ ...G.ch4.surv[id], pos: NPC[id] ? NPC[id].mesh.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) : null, onRaft: NPC[id]?.mesh.parent === raft }),
    startBuild, finishBuilds: () => { for (const id of BUILDS) { const b = G.ch4.builds[id]; if (b && b.state === "building") { b.t = BUILD_T; applyOps(b.ops.slice(b.i)); b.i = b.ops.length; finishBuild(id); } } },
    builds: () => Object.fromEntries(Object.entries(G.ch4.builds).map(([k, b]) => [k, { state: b.state, t: b.t, i: b.i, n: b.ops?.length }])),
    sharedChest: () => sharedChest()?.data.items ?? null, sailTarget: () => sailTarget4(), checkEnd4, openFinalChoice, startEnding: startEnding4, keepPlaying,
    ending: () => (ending4 ? { kind: ending4.kind, t: ending4.t, carded: ending4.carded } : null), skipEnding: () => { if (ending4) ending4.t = 8.5; }, endingT: (v) => { if (ending4) ending4.t = v; },
    ship: () => !!shipMesh?.visible, shipPos: () => (shipMesh ? shipMesh.position.toArray() : null), tabbed, shownSlots, nextCat, isNightNow, VMAX4,
    setSurv: (id, state, x, z) => { Object.assign(G.ch4.surv[id], { state, x, z }); if (state === "home") G.goals[id] = true; placeNPC(id); renderGoals(); },
    talkTo, layGangway, hitShark, npcPose: (id) => { const n = NPC[id]; return n ? { x: n.x, y: n.y, z: n.z, speed: n.speed, parent: n.mesh.parent === raft ? "raft" : n.mesh.parent === scene ? "scene" : null } : null; },
    mapNorth: () => { const a = toLocal(Fr.x, Fr.z - 100, {}); return { want: Math.atan2(a.x, -a.z), drawn: ISLE_YAW }; },
    islet: (id) => { const i = islets[SURV_IDS.indexOf(id)]; return { x: i.s.x, z: i.s.z, person: { ...i.spot.person }, smoke: i.sm.visible }; }, isletTop, isletBed,
    state: () => ({ chapter: G.chapter, hook: hook.state, carry: hook.carry.length, carryTypes: hook.carry.map((d) => d.type), fishOn: hook.fish, inv: { ...inv }, blocks: cells.size, cells: [...cells.keys()], pos: P.pos.toArray(), place: aim.place, remove: aim.remove, removeT: removeHold.t, t, stats: { ...G.stats }, shark: shark.state, day: dayNum(), phase: dayPhase(), goals: { ...G.goals }, obj: aim.obj ? aim.obj.type : null, dead: !!dead, sel }),
  };
}

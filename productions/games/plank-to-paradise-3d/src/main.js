// Plank to Paradise — chapter 1 "On the raft" (first person, blocky voxel style).
// Story: the plane went down, you wake on one plank, a radio speaks of survivors. Survive two days on a growing raft
// with a shark circling, hunger and thirst, then a crate with a sail and a map fragment ends the chapter.
import * as THREE from "three";
import { tex, mat } from "./textures.js";
import { waveH, raftRect, look, setDayPhase, makeOcean, makeSky, makeSun, makeMoon, makeClouds, makeRain } from "./world.js";
import { startAudio, sfx, setRain } from "./audio.js";
import { Shark } from "./shark.js";
import { makeFish, makeSpear, makeKnife, makeCup, makeBottle, makeScrap, makeCampfire, animateCampfire, makeCatcher, setCatcherLevel, makeChest, makeTail } from "./props.js";
import { iconURL } from "./icons.js";
import { tr, raw, fillKeys, getLang, setLang, applyStatic } from "./i18n.js";

const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");
const MANUAL = params.has("manual"); // recordings: the page only advances when told to (fixed frame rate)
const SAVE_KEY = DEBUG ? "ptp3d.save.debug" : "ptp3d.save.v1";

// ---------- tuning ----------
const DAY = 360;              // seconds per in-game day
const START_PHASE = 0.06;     // the game starts in the morning of day 1
const SURVIVE_PHASE = 1.6;    // sunset of day 2 (phases counted from the first sunrise)
const FOOD_RATE = 100 / 430, WATER_RATE = 100 / 310;
const COOK_T = { fish: 8, cup: 10 };
const LOST_LIFE = 180;        // the barrel with your things floats for 3 minutes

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
ocean.material.uniforms.uIsleMin.value.set(1e5, 1e5);

// ---------- game state ----------
const INV0 = { hook: 1, plank: 0, leaf: 0, rope: 0, scrap: 0, spear: 0, knife: 0, campfire: 0, catcher: 0, chest: 0, fish: 0, cooked: 0, cup: 0, cupWater: 0, bottle: 0 };
function freshState() {
  return {
    time: 0, stats: { hp: 100, food: 85, water: 78 }, inv: { ...INV0 },
    flags: {}, goals: { raft: false, spear: false, scared: false, cooked: false, survive: false },
    count: { fish: 0, scared: 0, deaths: 0, cooked: 0, caught: 0, crafted: 0 },
    rain: { k: 0, until: -1, next: 105 },
  };
}
let G = freshState();
let inv = G.inv;
let t = 0; // animation clock (seconds)
const phaseAbs = () => START_PHASE + G.time / DAY;
const dayNum = () => Math.floor(phaseAbs()) + 1;
const dayPhase = () => phaseAbs() % 1;

let rainK = 0;
function applyLook() {
  setDayPhase(dayPhase(), rainK);
  scene.fog.color.copy(look.horizon);
  hemi.color.copy(look.hemiSky); hemi.groundColor.copy(look.hemiGround); hemi.intensity = look.hemi;
  sunLight.color.copy(look.sun); sunLight.intensity = look.light;
  sky.material.uniforms.uGlow.value = look.glow;
  sky.material.uniforms.uNight.value = look.night;
  ocean.material.uniforms.uFogColor.value.copy(look.horizon);
  ocean.material.uniforms.uLight.value = look.light / 2.4;
  sun.userData.core.material.color.copy(look.sun).lerp(new THREE.Color(0xffffff), 0.55);
  sun.visible = look.sunUp > 0.02;
  sun.userData.halo.material.color.copy(look.sun);
  sun.userData.halo.material.opacity = (0.18 + look.glow * 0.2) * look.sunUp;
  moon.visible = look.moonUp > 0.02;
  moon.traverse((o) => { if (o.material) o.material.opacity = (o.material.userData.base ??= o.material.opacity) * look.moonUp; });
  clouds.children[0].children[0].material.emissive.copy(look.horizon).lerp(new THREE.Color(0xffffff), 0.45 - 0.3 * look.night);
}
applyLook();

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
const OBJ_TYPES = new Set(["campfire", "catcher", "chest"]);
const OBJ_TOP = { campfire: 0.62, catcher: 0.95, chest: 0.7 };
const objs = new Map();
const hitGeo = new THREE.BoxGeometry(0.9, 1.0, 0.9);
function addObj(type, x, z, data) {
  const mesh = type === "campfire" ? makeCampfire() : type === "catcher" ? makeCatcher() : makeChest();
  mesh.position.set(x, RAFT_TOP, z);
  const hit = new THREE.Mesh(hitGeo); hit.visible = false; hit.position.set(x, RAFT_TOP + 0.5, z);
  raft.add(mesh, hit);
  const o = { type, x, z, mesh, hit, data: data ?? (type === "campfire" ? { grill: [null, null] } : type === "catcher" ? { water: 0 } : { items: {} }) };
  hit.userData.obj = o;
  if (type === "campfire") for (let i = 0; i < 2; i++) if (o.data.grill[i]) grillMesh(o, i);
  objs.set(key(x, z), o);
  return o;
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
let bob = 0, shakeK = 0;

function collides(px, py, pz) {
  const x0 = Math.floor(px - RAD + 0.5), x1 = Math.floor(px + RAD + 0.5), z0 = Math.floor(pz - RAD + 0.5), z1 = Math.floor(pz + RAD + 0.5);
  const yb = bob + BLOCK_Y - 0.5, yt = bob + RAFT_TOP;
  if (py < yt && py + HEIGHT > yb)
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (cells.has(key(x, z))) return yt;
  for (const o of objs.values()) {
    const st = bob + RAFT_TOP + OBJ_TOP[o.type];
    if (Math.abs(px - o.x) < RAD + 0.38 && Math.abs(pz - o.z) < RAD + 0.38 && py < st && py + HEIGHT > bob + RAFT_TOP) return st;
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
    default: g = new THREE.Group();
  }
  return (heldModels[id] = g);
}

// ---------- items, hotbar ----------
const HOTBAR = ["hook", "spear", "knife", "plank", "campfire", "catcher", "chest", "fish", "cooked", "cup", "cupWater", "bottle"];
const MATERIALS = ["leaf", "rope", "scrap"];
let sel = "hook";
const owned = () => HOTBAR.filter((k) => k === "hook" || inv[k] > 0);
const name = (k) => tr("it_" + k);

function setHeld() {
  held.clear();
  if (sel === "hook") {
    held.add(coil);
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
};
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
  const m = it.make ? it.make() : new THREE.Mesh(it.geo, it.mat);
  m.traverse((o) => { o.castShadow = true; });
  if (type === "leaf") m.rotation.x = -Math.PI / 2;
  if (!hullGeos[type] && type !== "leaf") {
    if (it.geo) hullGeos[type] = it.geo;
    else { const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); hullGeos[type] = new THREE.BoxGeometry(s.x, s.y, s.z); }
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
  onBitePlayer: () => { damage(30); splashAt(P.pos.x, P.pos.z, 14, 3); },
};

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
function freeCells() { // raft blocks without an object
  return [...cells.values()].map((m) => m.userData.cell).filter(([x, z]) => !objs.has(key(x, z)));
}
const _fw = new THREE.Vector3(), _mp = new THREE.Vector3();
function computeAim() {
  aim = { place: null, spots: [], remove: null, obj: null, onTop: false };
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
  if (d.type !== "leaf" && hull.parent !== d.mesh) { hull.geometry = hullGeos[d.type]; hull.scale.setScalar(1.14); d.mesh.add(hull); }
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
  for (const k of MATERIALS) {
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
function goalText(g) {
  if (g === "survive") return tr("gSurvive", { d: Math.min(2, dayNum()) });
  if (g === "raft") return tr("gRaft", { n: Math.min(9, cells.size) });
  return tr("g_" + g);
}
function renderGoals() {
  const ul = $("goal");
  ul.replaceChildren();
  $("goalhead").textContent = G.flags.radio ? tr("goalsCh1") : tr("goalsStart");
  if (!G.flags.radio) {
    const li = el("li", "", tr("gCrate")); ul.appendChild(li);
  } else for (const g of GOALS) { const li = el("li", G.goals[g] ? "done" : "", goalText(g)); ul.appendChild(li); }
  fillKeys($("tip"), tipText());
}
function tipText() {
  const f = G.flags, s = G.stats;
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
function checkGoals() {
  const g = G.goals;
  const before = { ...g };
  if (cells.size >= 9 && has3x3()) g.raft = true;
  if (phaseAbs() >= SURVIVE_PHASE) g.survive = true;
  for (const k of GOALS) if (g[k] && !before[k]) { sfx.goal(); toast(tr("goalDone", { g: tr("g_" + k + "_s") }), 2.4); }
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
];
const canCraft = (r) => Object.entries(r.cost).every(([k, n]) => (inv[k] || 0) >= n) && (!r.needs || inv[r.needs] > 0 || (r.needs === "knife" && inv.spear > 0));
function craft(id) {
  const r = RECIPES.find((x) => x.id === id);
  if (!r || !canCraft(r)) { sfx.denied(); flashPanel(); return false; }
  for (const [k, n] of Object.entries(r.cost)) inv[k] -= n;
  give(r.gives, true);
  sfx.craft(); G.count.crafted++;
  toast(tr("crafted", { x: name(Object.keys(r.gives)[0]) }));
  if (id === "spear") G.goals.spear = true;
  if (!G.flags["made_" + id]) { G.flags["made_" + id] = true; if (["spear", "campfire", "catcher", "chest"].includes(id)) selectItem(id); }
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
    ui.row = Math.max(0, Math.min(RECIPES.length - 1, ui.row));
    RECIPES.forEach((r, i) => {
      const ok = canCraft(r);
      const row = el("div", "row" + (i === ui.row ? " sel" : "") + (ok ? " ok" : ""));
      const cost = el("div", "cost");
      for (const [k, n] of Object.entries(r.cost)) { const c = el("span", (inv[k] || 0) >= n ? "have" : "lack"); c.append(img(k), document.createTextNode(`${inv[k] || 0}/${n}`)); cost.appendChild(c); }
      if (r.needs) { const c = el("span", inv[r.needs] || inv.spear ? "have" : "lack"); c.append(img(r.needs), document.createTextNode(tr("needs"))); cost.appendChild(c); }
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
    if (code === "Enter" || code === "Space" || code === "KeyF") craft(RECIPES[Math.max(0, Math.min(RECIPES.length - 1, ui.row))].id);
    const dm = /^Digit([1-9])$/.exec(code); if (dm && RECIPES[+dm[1] - 1]) { ui.row = +dm[1] - 1; craft(RECIPES[ui.row].id); }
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
  if (card.open) { if (["Enter", "Space", "KeyF"].includes(e.code)) $("cardGo").click(); return; }
  if (e.code === "KeyP") { showSettings(!panel.classList.contains("open")); return; }
  if (!locked) return;
  if (ui.panel) { if (!e.repeat || /Arrow|Key[WS]/.test(e.code)) panelKey(e.code); return; }
  keys.add(e.code);
  if (/^Digit[1-9]$/.test(e.code) && Number(e.code.slice(5)) <= owned().length) selectIndex(Number(e.code.slice(5)) - 1);
  // Q/E (AZERTY: A/E, same physical keys) walk the hotbar left/right without a mouse wheel.
  if (e.code === "KeyQ" && !e.repeat) selectIndex(selIndex() - 1);
  if (e.code === "KeyE" && !e.repeat) selectIndex(selIndex() + 1);
  if (e.code === "KeyC" && !e.repeat && !dead) openPanel("craft");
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
  const o = aim.obj ? objAction(aim.obj, sel) : null;
  if (o && o.run && hook.state === "held") { o.run(); swing = 1; saveSoon(); return; }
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
  const want = G.time < r.until ? 1 : 0;
  rainK += (want - rainK) * Math.min(1, dt / 4);
  r.k = rainK;
  setRain(rainK);
  rainMesh.userData.update(dt, camera.position, rainK);
  for (const o of objs.values()) if (o.type === "catcher") { if (rainK > 0.3) o.data.water = Math.min(4, o.data.water + (dt / 9) * rainK); setCatcherLevel(o.mesh, o.data.water / 4); }
}

// ---------- story ----------
function updateStory(dt) {
  const f = G.flags, ph = phaseAbs();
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

// ---------- chapter complete ----------
const card = { open: false };
function completeChapter() {
  G.flags.chapterDone = true;
  card.open = true;
  toastT = 0; $("toast").classList.remove("show"); $("radio").classList.remove("show"); msgQ.length = 0; msg = null;
  sfx.jingle();
  const c = $("card");
  const stats = [[tr("stDays"), String(Math.min(dayNum(), 9))], [tr("stRaft"), String(cells.size)], [tr("stFish"), String(G.count.fish)], [tr("stScared"), String(G.count.scared)], [tr("stDeaths"), String(G.count.deaths)]];
  const ul = el("ul", "stats");
  for (const [a, b] of stats) { const li = el("li"); li.append(el("span", "", a), el("b", "", b)); ul.appendChild(li); }
  const teaser = el("div", "teaser"); teaser.append(el("b", "", tr("teaserHead")), el("p", "", tr("teaserTxt")));
  const go = el("button", "btn", tr("cardGo")); go.id = "cardGo";
  const neu = el("button", "btn ghost", tr("newGame"));
  go.addEventListener("click", (e) => { e.stopPropagation(); card.open = false; c.classList.remove("show"); overlay.classList.toggle("hidden", locked); if (!locked) lockPointer(); });
  neu.addEventListener("click", (e) => { e.stopPropagation(); card.open = false; c.classList.remove("show"); newGame(true); lockPointer(); });
  const btns = el("div", "btns"); btns.append(go, neu);
  c.querySelector(".inner").replaceChildren(el("small", "", tr("cardKicker")), el("h1", "", tr("cardTitle")), el("p", "lead", tr("cardLead")), ul, teaser, btns);
  c.classList.add("show");
  saveGame();
  if (locked && !DEBUG) document.exitPointerLock?.();
}

// ---------- update ----------
function updatePlayer(dt, prevBob) {
  if (P.onGround) P.pos.y += bob - prevBob;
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
  const nx = P.pos.x + P.vel.x * dt;
  if (collides(nx, P.pos.y, P.pos.z) === null) P.pos.x = nx; else { P.vel.x = 0; P.wall = true; }
  const nz = P.pos.z + P.vel.z * dt;
  if (collides(P.pos.x, P.pos.y, nz) === null) P.pos.z = nz; else { P.vel.z = 0; P.wall = true; }
  const ny = P.pos.y + P.vel.y * dt;
  const top = collides(P.pos.x, ny, P.pos.z);
  if (top === null) { P.pos.y = ny; P.onGround = false; }
  else if (P.vel.y <= 0 && P.pos.y >= top - 0.45) { P.pos.y = top; P.vel.y = 0; P.onGround = true; }
  else { P.vel.y = Math.min(0, P.vel.y); }
  if (P.onGround && collides(P.pos.x, P.pos.y + 0.001, P.pos.z) !== null) P.pos.y = collides(P.pos.x, P.pos.y, P.pos.z);
  if (P.onGround && collides(P.pos.x, P.pos.y - 0.06, P.pos.z) === null) P.onGround = false;
  if (wasAbove && P.pos.y < water - 0.2 && P.vel.y < -2) {
    sfx.splash(1.2); splashAt(P.pos.x, P.pos.z, 14, 3);
    toast(shark.state === "flee" ? tr("splashSafe") : tr("splashShark"), 2.4);
    if (shark.state !== "flee") sfx.sharkPulse(3);
  }
  const moving = (f || s) && (P.onGround || P.inWater);
  if (moving) { P.walkT += dt * (P.inWater ? 5 : 9); P.stepT -= dt; if (P.stepT <= 0 && P.onGround) { sfx.step(); P.stepT = 0.42; } }
  P.pos.x = THREE.MathUtils.clamp(P.pos.x, -60, 60); P.pos.z = THREE.MathUtils.clamp(P.pos.z, -60, 60);
}

let reelSnd = 0;
function updateHook(dt) {
  const tipW = new THREE.Vector3();
  camera.updateMatrixWorld(true);
  if (hook.state === "water" && (btn.l || btn.r) && sel === "hook") hook.reeling = true;
  tip.getWorldPosition(tipW);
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
      hook.biteT = far && (cfg.alwaysBite || Math.random() < 0.7) ? (cfg.alwaysBite ? 1.2 : 2 + Math.random() * 3.5) : Infinity;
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
      hook.pos.addScaledVector(_v.normalize(), Math.min(d, 6.5 * dt));
      reelSnd -= dt; if (reelSnd <= 0) { sfx.reel(); reelSnd = 0.14; }
    } else hook.pos.addScaledVector(CURRENT, dt * 0.4);
    hookObj.rotation.set(0.3 * Math.sin(t * 2), hookObj.rotation.y, 0.2 * Math.sin(t * 1.6));
    if (hook.fish) hookFish.rotation.y = Math.sin(t * 14) * 0.5;
    if (!hook.fish) for (const d of debris) if (!d.caught && Math.hypot(d.x - hook.pos.x, d.z - hook.pos.z) < CATCH_R * (d.type === "sail" ? 1.3 : 1)) {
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

function updateDebris(dt) {
  spawnT -= dt;
  const free = debris.filter((d) => !d.caught && !d.special).length;
  if (spawnT <= 0 && free < 11 && G.flags.radio) { spawnDebris(TYPES[Math.floor(Math.random() * TYPES.length)], -38 - Math.random() * 6, -16 + Math.random() * 26); spawnT = 2.6 + Math.random() * 2.2; }
  beacon.visible = false;
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    const k = d.slow ? 0.22 : 1;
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
    if (d.x > 45) removeDebris(d);
  }
  // the tail slowly goes under
  if (tail.visible) {
    tailState.age += dt; tailState.x += 0.12 * dt;
    const y = -0.6 - Math.max(0, tailState.age - 40) * 0.05;
    tail.position.set(tailState.x, waveH(tailState.x, tailState.z, t) * 0.5 + y, tailState.z);
    tail.rotation.set(0.12 + Math.sin(t * 0.5) * 0.03, -0.9, 0.18 + Math.sin(t * 0.4) * 0.02);
    if (y < -6) tail.visible = false;
  }
}

// hint under the crosshair: what F / a click does right now
let hintTxt = "";
function setHint() {
  let h = "";
  const o = aim.obj ? objAction(aim.obj, sel) : null;
  if (dead || !started) h = "";
  else if ((shark.state === "bite" || shark.state === "hunt") && sel !== "spear" && sel !== "knife" && hook.state === "held") h = inv.spear || inv.knife ? raw("hSwitchWeapon") : raw("hNoWeapon");
  else if (o && hook.state === "held") h = o.run ? raw("clickDo", { a: o.label }) : o.label;
  else if (sel === "hook") {
    const nm = target ? raw("the_" + target.type) : "";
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
  } else if (OBJ_TYPES.has(sel)) h = aim.place ? raw("hPlaceObj", { x: name(sel) }) : raw("hLookCell");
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
function frame(now) {
  let rem = Math.min(DEBUG ? 0.3 : 0.1, (now - last) / 1000); last = now;
  if (MANUAL) { requestAnimationFrame(frame); return; }
  if (intro.on) updateIntro();
  const running = started && (locked || DEBUG) && !card.open && !(intro.on && intro.t < 6.4);
  if (running) while (rem > 1e-4) { const d = Math.min(rem, 1 / 30); step(d); rem -= d; }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
let saveT = 0, saveSoonT = -1;
function step(dt) {
  t += dt;
  if (!dead && !card.open) G.time += dt;
  sharkCtx.t = t;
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
  updateHook(dt);
  updateDebris(dt);
  updateFish(dt);
  updateParts(dt);
  // the shark: a swimmer is prey once they have been in the water a moment
  sharkCtx.radius = raftCenter.half;
  sharkCtx.swimmer = P.inWater && P.waterT > 0.6 && !dead ? P.pos : null;
  shark.update(dt, sharkCtx);
  for (const m of cells.values()) {
    const u = m.userData;
    if (u.shake > 0) { u.shake = Math.max(0, u.shake - dt * 2.2); m.position.x = u.cell[0] + (Math.random() - 0.5) * 0.1 * u.shake; m.position.z = u.cell[1] + (Math.random() - 0.5) * 0.1 * u.shake; m.position.y = BLOCK_Y + (Math.random() - 0.5) * 0.06 * u.shake; }
  }
  // objects: fire, cooking, catcher water
  let fire = null;
  for (const o of objs.values()) {
    if (o.type !== "campfire") continue;
    animateCampfire(o.mesh, t, dt);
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
  for (const c of clouds.children) { c.position.x += 1.4 * dt; if (c.position.x > 420) c.position.x = -420; }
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
  if (Math.floor(G.time) % 5 === 0) fillKeys($("tip"), tipText());
  if (Math.floor(G.time / 2) !== Math.floor((G.time - dt) / 2)) { const ul = $("goal"); if (ul.firstChild && G.flags.radio) ul.firstChild.textContent = goalText("survive"); }
  // autosave
  saveT += dt;
  if (saveSoonT >= 0) { saveSoonT -= dt; if (saveSoonT < 0) saveGame(); }
  if (saveT > 15) saveGame();
}

// ---------- save / load ----------
function saveSoon() { if (saveSoonT < 0) saveSoonT = 0.5; }
function serialize() {
  const lost = debris.find((d) => d.type === "lost") || hook.carry.find((d) => d.type === "lost");
  return {
    v: 1, time: G.time, stats: G.stats, inv, flags: G.flags, goals: G.goals, count: G.count, rain: { until: G.rain.until, next: G.rain.next },
    cells: [...cells.values()].map((m) => m.userData.cell),
    objs: [...objs.values()].map((o) => ({ type: o.type, x: o.x, z: o.z, data: o.data })),
    pos: [P.pos.x, P.pos.z], yaw: P.yaw, sel, tail: tail.visible ? tailState : null,
    lost: lost ? { x: lost.x, z: lost.z, items: lost.items, life: lost.life } : null,
    shark: { biteT: shark.biteT },
  };
}
function saveGame() {
  saveT = 0; saveSoonT = -1;
  if (!started) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize())); } catch {}
}
function readSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); return s && s.v === 1 && Array.isArray(s.cells) ? s : null; } catch { return null; } }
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
  card.open = false; $("card").classList.remove("show");
  Object.assign(shark, { state: "circle", biteT: 60, flash: 0, target: null, y: -0.55 });
  shark.pos.set(-8, 0, 5);
  for (const f of fishes) f.away = 0;
  rainK = 0;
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
function loadGame(s = readSave()) {
  if (!s) return false;
  try {
    clearWorld();
    G = freshState();
    Object.assign(G.stats, s.stats); Object.assign(G.inv, s.inv); Object.assign(G.flags, s.flags); Object.assign(G.goals, s.goals); Object.assign(G.count, s.count);
    Object.assign(G.rain, s.rain || {}); G.time = s.time || 0; inv = G.inv;
    for (const [x, z] of s.cells) addBlock(x, z);
    if (!cells.has("0,0")) addBlock(0, 0);
    for (const o of s.objs || []) if (cells.has(key(o.x, o.z)) && OBJ_TYPES.has(o.type)) addObj(o.type, o.x, o.z, o.data);
    if (s.tail) { Object.assign(tailState, s.tail); tail.visible = true; } else tail.visible = false;
    if (s.lost) spawnDebris("lost", s.lost.x, s.lost.z, { items: s.lost.items, life: s.lost.life, slow: true, special: true });
    if (!G.flags.radio) spawnDebris("crate", -2.2, -6.5, { special: true, slow: true });
    if (G.flags.sailOut && !G.flags.chapterDone) spawnDebris("sail", -12, -4, { special: true, slow: true });
    shark.biteT = s.shark?.biteT ?? 60;
    const [px, pz] = s.pos || [0, 0];
    const onRaft = cells.has(key(Math.round(px), Math.round(pz)));
    P.pos.set(onRaft ? px : 0, RAFT_TOP + bob + 0.05, onRaft ? pz : 0); P.vel.set(0, 0, 0);
    lookTarget.yaw = P.yaw = s.yaw ?? 0.35; lookTarget.pitch = P.pitch = -0.15;
    sel = s.sel || "hook";
    rainK = G.time < G.rain.until ? 1 : 0;
    started = true; view.visible = true; document.body.classList.remove("menu");
    setHeld(); renderHotbar(); renderGoals(); renderStats(); applyLook();
    say("diary", "dWelcomeBack", { d: dayNum() });
    return true;
  } catch (e) {
    console.warn("save could not be loaded, starting fresh", e && e.message);
    return false;
  }
}
window.addEventListener("pagehide", saveGame);
document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });

// ---------- intro (prologue) ----------
function startIntro() {
  intro.on = true; intro.t = 0; intro.start = performance.now();
  const box = $("intro");
  box.classList.add("show"); box.classList.remove("fade");
  box.querySelector(".lines").replaceChildren(...["intro1", "intro2", "intro3"].map((k) => el("p", "", tr(k))));
  $("introSkip").textContent = tr("introSkip");
  intro.sounds = 0;
}
function updateIntro() {
  intro.t = (performance.now() - intro.start) / 1000; // wall clock: the prologue keeps its pace on slow machines
  const ps = $("intro").querySelectorAll(".lines p");
  ps.forEach((p, i) => p.classList.toggle("on", intro.t > 0.4 + i * 2.1));
  if (intro.sounds === 0 && intro.t > 2.4) { intro.sounds = 1; sfx.rumble(); }
  if (intro.t > 6.3) $("intro").classList.add("fade");
  if (intro.t > 7.4) { intro.on = false; $("intro").classList.remove("show"); say("diary", "dWake"); }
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
  $("menuSub").textContent = save && !started ? tr("menuSave", { d: Math.floor(START_PHASE + (save.time || 0) / DAY) + 1 }) : tr("menuSub");
}
$("btnContinue").addEventListener("click", (e) => {
  e.stopPropagation(); startAudio();
  if (!started && !loadGame()) newGame(true);
  lockPointer();
});
$("btnNew").addEventListener("click", (e) => {
  e.stopPropagation(); startAudio();
  if ((started || readSave()) && !confirmNew) { confirmNew = true; renderMenu(); return; }
  confirmNew = false; newGame(true); lockPointer(); renderMenu();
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
setHeld(); renderHotbar(); renderGoals(); renderStats(); renderMenu();
$("loading").remove();
requestAnimationFrame(frame);
// the menu backdrop animates without the game clock running
(function idle() { if (!started) { t += 1 / 60; sharkCtx.t = t; bob = waveH(0, 0, t) * 0.9; raft.position.y = bob; P.pos.y = bob + RAFT_TOP; camera.position.set(-3.2, bob + 2.4, 4.6); camera.rotation.set(-0.22, -0.55, 0); shark.update(1 / 60, { ...sharkCtx, swimmer: null, pickBlock: () => null }); ocean.material.uniforms.uTime.value = t; updateFish(1 / 60); if (!MANUAL) requestAnimationFrame(idle); } })();

// ---------- debug hooks (tests, screenshots, recording: ?debug) ----------
if (DEBUG) {
  overlay.classList.add("hidden");
  if (!params.has("menu")) { if (!(params.has("continue") && loadGame())) newGame(params.has("intro")); }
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
    isleMap: () => ocean.material.uniforms.uIsleMin.value.toArray(),
    farMeshes: () => { const out = []; scene.traverse((o) => { if (o.isMesh && o.visible && o !== ocean && o !== sky) { const p = o.getWorldPosition(new THREE.Vector3()); if (Math.hypot(p.x, p.z) > 46 && Math.hypot(p.x, p.z) < 400 && p.y > -2 && p.y < 40) out.push(o.geometry?.type || o.type); } }); return out; },
    quiet: () => { msgQ.length = 0; msg = null; $("radio").classList.remove("show"); toastT = 0; $("toast").classList.remove("show"); },
    checkGoals,
    msg: () => (msg ? msg.key : null), msgs: () => msgQ.map((m) => m.key),
    state: () => ({ hook: hook.state, carry: hook.carry.length, carryTypes: hook.carry.map((d) => d.type), fishOn: hook.fish, inv: { ...inv }, blocks: cells.size, cells: [...cells.keys()], pos: P.pos.toArray(), place: aim.place, remove: aim.remove, removeT: removeHold.t, t, stats: { ...G.stats }, shark: shark.state, day: dayNum(), phase: dayPhase(), goals: { ...G.goals }, obj: aim.obj ? aim.obj.type : null, dead: !!dead, sel }),
  };
}

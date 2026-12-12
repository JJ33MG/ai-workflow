// Plank to Paradise — 3D look spike (first person, blocky style). Throwaway prototype.
import * as THREE from "three";
import { tex, mat, CANVAS, PAL } from "./textures.js";
import { waveH, raftRect, look, setTimeOfDay, makeOcean, makeSky, makeSun, makeClouds, makeIsland } from "./world.js";
import { startAudio, sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");
const MANUAL = params.has("manual"); // recordings: the page only advances when told to (fixed frame rate)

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

const sky = makeSky(); scene.add(sky);
const sun = makeSun(); scene.add(sun);
const clouds = makeClouds(); scene.add(clouds);
const ocean = makeOcean(); scene.add(ocean);
const island = makeIsland(); scene.add(island);

let timeK = Number(params.get("time") ?? 0), timeTarget = timeK;
function applyLook() {
  setTimeOfDay(timeK);
  scene.fog.color.copy(look.horizon);
  hemi.color.copy(look.hemiSky); hemi.groundColor.copy(look.hemiGround); hemi.intensity = look.hemi;
  sunLight.color.copy(look.sun); sunLight.intensity = look.light;
  sky.material.uniforms.uGlow.value = look.glow;
  ocean.material.uniforms.uFogColor.value.copy(look.horizon);
  sun.userData.core.material.color.copy(look.sun).lerp(new THREE.Color(0xffffff), 0.55);
  clouds.children[0].children[0].material.emissive.copy(look.horizon).lerp(new THREE.Color(0xffffff), 0.45);
  sun.userData.halo.material.color.copy(look.sun);
  sun.userData.halo.material.opacity = 0.18 + look.glow * 0.2;
}
applyLook();

// ---------- raft ----------
const blockGeo = new THREE.BoxGeometry(1, 1, 1);
const plankMat = mat("planks");
const raft = new THREE.Group(); scene.add(raft);
const cells = new Map(); // "x,z" -> mesh
const key = (x, z) => `${x},${z}`;
const BLOCK_Y = -0.15, RAFT_TOP = 0.35;
function addBlock(x, z) {
  const m = new THREE.Mesh(blockGeo, plankMat);
  m.position.set(x, BLOCK_Y, z);
  m.castShadow = m.receiveShadow = true;
  m.userData.cell = [x, z];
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
function updateRaftRect() {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (const m of cells.values()) { const [x, z] = m.userData.cell; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
  Object.assign(raftRect, { minX: a - 0.5, maxX: b + 0.5, minZ: c - 0.5, maxZ: d + 0.5 });
  ocean.material.uniforms.uRaft.value.set(raftRect.minX, raftRect.minZ, raftRect.maxX, raftRect.maxZ);
}
for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) addBlock(x, z);
// a little barrel and crate standing on the raft for scale and charm
const barrelMats = [mat("barrel"), mat("barrel"), mat("barrelTop"), mat("barrelTop"), mat("barrel"), mat("barrel")];
const deco = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.62), barrelMats);
deco.position.set(1.18, RAFT_TOP + 0.4, 1.18); deco.rotation.y = 0.3; deco.castShadow = deco.receiveShadow = true;
raft.add(deco);
const decoBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), mat("crate"));
decoBox.position.set(-1.2, RAFT_TOP + 0.275, -1.18); decoBox.rotation.y = -0.2; decoBox.castShadow = decoBox.receiveShadow = true;
raft.add(decoBox);
const solids = [ // small props you can't walk through: [x, z, halfSize, height]
  { o: deco, h: 0.31, top: 0.8 }, { o: decoBox, h: 0.28, top: 0.55 },
];

// ---------- player ----------
const P = { pos: new THREE.Vector3(0, RAFT_TOP, 0.4), vel: new THREE.Vector3(), yaw: 0.25, pitch: -0.12, onGround: true, inWater: false, wall: false, walkT: 0, stepT: 0 };
const EYE = 1.62, RAD = 0.3, HEIGHT = 1.8;
let bob = 0, t = 0;

function collides(px, py, pz) {
  const x0 = Math.floor(px - RAD + 0.5), x1 = Math.floor(px + RAD + 0.5), z0 = Math.floor(pz - RAD + 0.5), z1 = Math.floor(pz + RAD + 0.5);
  const yb = bob + BLOCK_Y - 0.5, yt = bob + RAFT_TOP;
  if (py < yt && py + HEIGHT > yb)
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (cells.has(key(x, z))) return yt;
  for (const s of solids) {
    const sx = s.o.position.x, sz = s.o.position.z, st = bob + RAFT_TOP + s.top;
    if (Math.abs(px - sx) < RAD + s.h && Math.abs(pz - sz) < RAD + s.h && py < st && py + HEIGHT > bob + RAFT_TOP) return st;
  }
  return null;
}

// ---------- first-person hands ----------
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
// held hook: a short wooden handle with the metal hook on top and a few turns of rope
const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.15, 0.024), ropeMat);
handle.position.set(0, 0.05, 0);
const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), metalMat); wrap.position.set(0, 0.13, 0);
const heldHook = hookShape(0.015); heldHook.position.set(0, 0.14, 0); heldHook.rotation.set(0, 0.35, 0);
const coil = new THREE.Group(); coil.add(handle, wrap); coil.rotation.set(-0.25, 0, -0.15);

const ITEMS = {
  hook: { name: "Haak" },
  plank: { name: "Plank", geo: new THREE.BoxGeometry(1.0, 0.12, 0.36), mat: plankMat },
  stick: { name: "Stok", geo: new THREE.BoxGeometry(0.95, 0.09, 0.09), mat: mat("stick") },
  leaf: { name: "Palmblad", geo: new THREE.PlaneGeometry(1.1, 1.1), mat: mat("frond", { transparent: false, alphaTest: 0.5, side: THREE.DoubleSide }) },
  barrel: { name: "Ton", geo: new THREE.BoxGeometry(0.62, 0.8, 0.62), mat: barrelMats },
  crate: { name: "Kist", geo: new THREE.BoxGeometry(0.66, 0.66, 0.66), mat: mat("crate") },
  rope: { name: "Touw" },
};
const SLOTS = ["hook", "plank", "stick", "leaf", "rope", "barrel"];
const inv = { hook: 1, plank: 2, stick: 0, leaf: 0, rope: 0, barrel: 0 };
let slot = 0;

function setHeld() {
  held.clear();
  const it = SLOTS[slot];
  if (it === "hook") {
    held.add(coil);
    if (hook.state === "held" || hook.state === "charging") coil.add(heldHook); else coil.remove(heldHook);
  } else if (it === "plank" && inv.plank > 0) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), plankMat); b.position.set(0, 0.05, -0.04); b.rotation.set(0.2, 0.6, 0); held.add(b);
  } else if (inv[it] > 0 && ITEMS[it].geo) {
    const m = new THREE.Mesh(ITEMS[it].geo, ITEMS[it].mat); m.scale.setScalar(0.15); m.position.set(0, 0.06, -0.03); m.rotation.set(0.3, 0.7, 0); held.add(m);
  } else if (it === "rope" && inv.rope > 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), ropeMat); m.position.set(0, 0.06, -0.03); held.add(m);
  }
}

// ---------- hook + rope ----------
const hook = { state: "held", pos: new THREE.Vector3(), vel: new THREE.Vector3(), charge: 0, reeling: false, carry: [] };
const hookObj = hookShape(0.065); hookObj.visible = false; scene.add(hookObj);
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

// ---------- debris ----------
const debris = [];
const CURRENT = new THREE.Vector3(0.75, 0, 0.12);
let spawnT = 0;
function spawnDebris(type, x, z) {
  const it = ITEMS[type];
  const m = new THREE.Mesh(it.geo, it.mat);
  m.castShadow = true;
  if (type === "leaf") m.rotation.x = -Math.PI / 2;
  const d = { type, mesh: m, x, z, spin: (Math.random() - 0.5) * 0.4, yaw: Math.random() * 6, caught: false,
    sink: type === "barrel" ? 0.12 : type === "crate" ? 0.18 : type === "leaf" ? -0.03 : 0.0, off: new THREE.Vector3() };
  scene.add(m); debris.push(d);
  return d;
}
const TYPES = ["plank", "plank", "plank", "stick", "stick", "leaf", "leaf", "barrel", "crate"];
function randomType() { return TYPES[Math.floor(Math.random() * TYPES.length)]; }
// starting debris spread across the view (one plank close by, in front, to invite the first throw)
spawnDebris("plank", -4.5, -5.5);
spawnDebris("crate", -9, -8);
spawnDebris("stick", 2.5, -7);
spawnDebris("leaf", -14, -4);
spawnDebris("barrel", 6, -12);
spawnDebris("plank", -20, -10);
spawnDebris("leaf", 9, 5);
spawnDebris("stick", -6, 7);

// ---------- ghost block for building ----------
const ghost = new THREE.Group();
const ghostBox = new THREE.Mesh(new THREE.BoxGeometry(1.002, 1.002, 1.002), new THREE.MeshBasicMaterial({ color: 0xfff4dc, transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
const ghostEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false }));
ghost.add(ghostBox, ghostEdge); ghost.visible = false; raft.add(ghost);
const aimEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)), new THREE.LineBasicMaterial({ color: 0x1b2a33, transparent: true, opacity: 0.7 }));
aimEdge.visible = false; raft.add(aimEdge);
const ray = new THREE.Raycaster();
let aim = { place: null, remove: null, valid: false };
function computeAim() {
  aim = { place: null, remove: null, valid: false };
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  ray.far = 5.5;
  const hits = ray.intersectObjects([...cells.values()], false);
  if (hits.length) {
    const h = hits[0], [cx, cz] = h.object.userData.cell, n = h.face.normal;
    aim.remove = [cx, cz];
    if (Math.abs(n.y) < 0.5) aim.place = [cx + Math.round(n.x), cz + Math.round(n.z)];
  } else {
    const o = ray.ray.origin, d = ray.ray.direction, yTop = bob + RAFT_TOP;
    if (d.y < -0.05) {
      const k = (yTop - o.y) / d.y;
      if (k > 0 && k < 6.5) aim.place = [Math.round(o.x + d.x * k), Math.round(o.z + d.z * k)];
    }
  }
  if (aim.place) {
    const [x, z] = aim.place;
    const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => cells.has(key(x + a, z + b)));
    const overlapsMe = Math.abs(P.pos.x - x) < 0.5 + RAD && Math.abs(P.pos.z - z) < 0.5 + RAD && P.pos.y < bob + RAFT_TOP - 0.05;
    aim.valid = !cells.has(key(x, z)) && adj && !overlapsMe && inv.plank > 0;
    if (cells.has(key(x, z)) || !adj) aim.place = null;
  }
}

// ---------- UI ----------
const $ = (id) => document.getElementById(id);
const hotbar = $("hotbar");
const iconCanvas = {
  hook: drawIcon((px) => { for (const [x, y] of [[9, 1], [9, 2], [9, 3], [9, 4], [9, 5], [9, 6], [9, 7], [9, 8], [9, 9], [9, 10], [8, 11], [7, 12], [6, 12], [5, 12], [4, 11], [3, 10], [3, 9], [4, 8], [8, 1], [10, 1]]) { px(x, y, PAL.metal[1]); px(x + 1, y, PAL.metal[3]); } for (let y = 0; y < 3; y++) px(9, y, PAL.rope[1]); }),
  plank: CANVAS.planks,
  stick: drawIcon((px) => { for (let i = 2; i < 14; i++) { px(i, 15 - i, PAL.wood[3]); px(i + 1, 15 - i, PAL.wood[4]); } px(6, 8, PAL.wood[2]); px(7, 9, PAL.wood[2]); }),
  leaf: CANVAS.frond,
  rope: drawIcon((px) => { for (let a = 0; a < 64; a++) { const r = 5 + (a % 3 === 0 ? 1 : 0); const x = Math.round(8 + Math.cos(a / 10) * r), y = Math.round(8 + Math.sin(a / 10) * r); px(x, y, a % 4 < 2 ? PAL.rope[1] : PAL.rope[2]); } for (let a = 0; a < 40; a++) { const x = Math.round(8 + Math.cos(a / 6.4) * 3), y = Math.round(8 + Math.sin(a / 6.4) * 3); px(x, y, PAL.rope[3]); } }),
  barrel: CANVAS.barrel,
};
function drawIcon(fn) {
  const c = document.createElement("canvas"); c.width = c.height = 16;
  const g = c.getContext("2d");
  fn((x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); });
  return c;
}
const slotEls = SLOTS.map((it, i) => {
  const el = document.createElement("div"); el.className = "slot";
  const img = document.createElement("img"); img.src = iconCanvas[it].toDataURL(); img.alt = ITEMS[it].name;
  const n = document.createElement("span"); n.className = "count";
  const k = document.createElement("span"); k.className = "key"; k.textContent = String(i + 1);
  el.append(img, n, k); hotbar.appendChild(el);
  el.addEventListener("click", () => select(i));
  return el;
});
function renderHotbar() {
  slotEls.forEach((el, i) => {
    const it = SLOTS[i];
    el.classList.toggle("sel", i === slot);
    el.classList.toggle("empty", it !== "hook" && !inv[it]);
    el.querySelector(".count").textContent = it === "hook" ? "" : inv[it] ? String(inv[it]) : "";
  });
  $("itemname").textContent = ITEMS[SLOTS[slot]].name + (SLOTS[slot] === "plank" ? " — rechtsklik op het water naast het vlot" : SLOTS[slot] === "hook" ? " — houd linksklik in, laat los om te gooien" : "");
  $("itemname").classList.remove("show"); void $("itemname").offsetWidth; $("itemname").classList.add("show");
}
function select(i) { slot = (i + SLOTS.length) % SLOTS.length; setHeld(); renderHotbar(); }
let toastT = 0;
function toast(txt) { const el = $("toast"); el.textContent = txt; el.classList.add("show"); toastT = 1.6; }
let caught = 0, placed = 0, islandSeen = false;
function renderGoal() {
  const g = $("goal");
  g.replaceChildren();
  const rows = [
    [`Haak drijfhout uit de zee (${Math.min(caught, 5)}/5)`, caught >= 5],
    [`Bouw je vlot groter met planken (${Math.min(placed, 3)}/3)`, placed >= 3],
    [islandSeen ? "Een eiland! Daar wil je naartoe" : "Zie je het eiland aan de horizon?", islandSeen],
  ];
  for (const [txt, done] of rows) { const li = document.createElement("li"); li.textContent = txt; if (done) li.className = "done"; g.appendChild(li); }
}

// ---------- input ----------
const keys = new Set();
let locked = false;
const overlay = $("overlay");
function lockPointer() {
  startAudio();
  const r = renderer.domElement.requestPointerLock?.();
  if (r && r.catch) r.catch(() => {});
}
overlay.addEventListener("click", lockPointer);
document.addEventListener("pointerlockchange", () => {
  locked = document.pointerLockElement === renderer.domElement;
  overlay.classList.toggle("hidden", locked);
  if (!locked) { keys.clear(); mouse.l = mouse.r = false; endCharge(false); hook.reeling = false; $("start").textContent = "Klik om verder te spelen"; }
});
document.addEventListener("mousemove", (e) => {
  if (!locked) return;
  P.yaw -= e.movementX * 0.0022;
  P.pitch = Math.max(-1.55, Math.min(1.55, P.pitch - e.movementY * 0.0022));
});
const mouse = { l: false, r: false };
renderer.domElement.addEventListener("mousedown", (e) => { if (!locked) return; if (e.button === 0) { mouse.l = true; primaryDown(); } if (e.button === 2) { mouse.r = true; secondaryDown(); } });
document.addEventListener("mouseup", (e) => { if (e.button === 0) { mouse.l = false; primaryUp(); } if (e.button === 2) mouse.r = false; if (!mouse.l && !mouse.r) hook.reeling = false; });
document.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("wheel", (e) => { if (locked) select(slot + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
document.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (/^Digit[1-6]$/.test(e.code)) select(Number(e.code.slice(5)) - 1);
  if (e.code === "KeyT") { timeTarget = timeTarget > 0.5 ? 0 : 1; toast(timeTarget ? "Zonsondergang" : "Overdag"); }
  if (e.code === "Space") e.preventDefault();
});
document.addEventListener("keyup", (e) => keys.delete(e.code));
const down = (...c) => c.some((k) => keys.has(k));

let swing = 0;
function primaryDown() {
  const it = SLOTS[slot];
  if (it === "hook") {
    if (hook.state === "held") { hook.state = "charging"; hook.charge = 0; }
    else if (hook.state === "water") hook.reeling = true;
  } else if (it === "plank" && aim.remove && cells.size > 1) {
    const [x, z] = aim.remove;
    removeBlock(x, z); inv.plank++; sfx.knock(); swing = 1; renderHotbar(); setHeld();
  }
}
function primaryUp() { if (hook.state === "charging") endCharge(true); }
function secondaryDown() {
  const it = SLOTS[slot];
  if (it === "hook" && hook.state === "water") hook.reeling = true;
  if (it === "plank") placeBlock();
}
function placeBlock() {
  computeAim();
  if (!aim.place || !aim.valid) return false;
  addBlock(aim.place[0], aim.place[1]);
  inv.plank--; placed++; sfx.knock(); sfx.splash(0.35); swing = 1;
  renderHotbar(); setHeld(); renderGoal();
  return true;
}
function endCharge(doThrow) {
  if (hook.state !== "charging") return;
  if (!doThrow) { hook.state = "held"; return; }
  const c = Math.max(0.15, hook.charge);
  camera.updateMatrixWorld(true);
  tip.getWorldPosition(hook.pos);
  const pitch = Math.min(1.2, P.pitch + 0.4); // throw a little above the crosshair so it arcs out
  const dir = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(P.yaw) * Math.cos(pitch));
  hook.vel.copy(dir).multiplyScalar(6 + 14 * c);
  hook.state = "flying"; hook.carry = [];
  hookObj.visible = true; ropeMesh.visible = true;
  sfx.whoosh(c); swing = 1;
  setHeld();
}

// ---------- update ----------
function updatePlayer(dt, prevBob) {
  if (P.onGround) P.pos.y += bob - prevBob;
  const f = (down("KeyW", "ArrowUp") ? 1 : 0) - (down("KeyS", "ArrowDown") ? 1 : 0);
  const s = (down("KeyD", "ArrowRight") ? 1 : 0) - (down("KeyA", "ArrowLeft") ? 1 : 0);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const wx = fx * f + Math.cos(P.yaw) * s, wz = fz * f - Math.sin(P.yaw) * s;
  const len = Math.hypot(wx, wz) || 1;
  const water = waveH(P.pos.x, P.pos.z, t);
  P.inWater = !P.onGround && P.pos.y < water - 0.35;
  const speed = P.inWater ? 2.3 : 3.9;
  const accel = P.onGround ? 14 : P.inWater ? 5 : 4;
  P.vel.x += ((wx / len) * speed * (f || s ? 1 : 0) - P.vel.x) * Math.min(1, accel * dt);
  P.vel.z += ((wz / len) * speed * (f || s ? 1 : 0) - P.vel.z) * Math.min(1, accel * dt);
  if (P.inWater) {
    const target = water - 1.3;
    P.vel.y += (target - P.pos.y) * 9 * dt - P.vel.y * 2.5 * dt;
    if (down("Space")) P.vel.y += 9 * dt;
  } else {
    P.vel.y -= 20 * dt;
    if (P.onGround && down("Space")) { P.vel.y = 6.4; P.onGround = false; }
  }
  // climb back onto the raft: push against its side (forward or space) and you pull yourself up
  if (P.wall && (f > 0 || down("Space")) && !P.onGround && P.pos.y < bob + RAFT_TOP + 0.05 && P.pos.y > bob + RAFT_TOP - 2.4) P.vel.y = 4.2;
  const wasAbove = P.pos.y > water - 0.2;
  P.wall = false;
  // x
  let nx = P.pos.x + P.vel.x * dt;
  if (collides(nx, P.pos.y, P.pos.z) === null) P.pos.x = nx; else { P.vel.x = 0; P.wall = true; }
  let nz = P.pos.z + P.vel.z * dt;
  if (collides(P.pos.x, P.pos.y, nz) === null) P.pos.z = nz; else { P.vel.z = 0; P.wall = true; }
  const ny = P.pos.y + P.vel.y * dt;
  const top = collides(P.pos.x, ny, P.pos.z);
  if (top === null) { P.pos.y = ny; P.onGround = false; }
  else if (P.vel.y <= 0 && P.pos.y >= top - 0.45) { P.pos.y = top; P.vel.y = 0; P.onGround = true; }
  else { P.vel.y = Math.min(0, P.vel.y); }
  // stay on top when the raft rises under us
  if (P.onGround && collides(P.pos.x, P.pos.y + 0.001, P.pos.z) !== null) P.pos.y = collides(P.pos.x, P.pos.y, P.pos.z);
  if (P.onGround && collides(P.pos.x, P.pos.y - 0.06, P.pos.z) === null) P.onGround = false;
  if (wasAbove && P.pos.y < water - 0.2 && P.vel.y < -2) { sfx.splash(1.2); toast("Plons! Zwem terug en klim op het vlot"); }
  // footsteps + walk bob
  const moving = (f || s) && (P.onGround || P.inWater);
  if (moving) { P.walkT += dt * (P.inWater ? 5 : 9); P.stepT -= dt; if (P.stepT <= 0 && P.onGround) { sfx.step(); P.stepT = 0.42; } }
  // keep within the playable sea
  P.pos.x = THREE.MathUtils.clamp(P.pos.x, -60, 60); P.pos.z = THREE.MathUtils.clamp(P.pos.z, -60, 60);
}

let reelSnd = 0;
function updateHook(dt) {
  const tipW = new THREE.Vector3();
  camera.updateMatrixWorld(true);
  tip.getWorldPosition(tipW);
  if (hook.state === "charging") hook.charge = Math.min(1, hook.charge + dt / 1.1);
  if (hook.state === "flying") {
    hook.vel.y -= 12 * dt;
    hook.pos.addScaledVector(hook.vel, dt);
    const w = waveH(hook.pos.x, hook.pos.z, t);
    const onRaft = cells.has(key(Math.round(hook.pos.x), Math.round(hook.pos.z))) && hook.pos.y < bob + RAFT_TOP + 0.05;
    if (hook.pos.y < w || onRaft) {
      hook.state = "water";
      if (!onRaft) sfx.splash(0.7); else sfx.knock();
    }
    hookObj.rotation.set(-Math.atan2(hook.vel.y, Math.hypot(hook.vel.x, hook.vel.z)), Math.atan2(hook.vel.x, hook.vel.z), 0);
  }
  if (hook.state === "water") {
    const w = waveH(hook.pos.x, hook.pos.z, t);
    hook.pos.y = w + 0.02;
    if (hook.reeling) {
      _v.set(P.pos.x - hook.pos.x, 0, P.pos.z - hook.pos.z);
      const d = _v.length();
      hook.pos.addScaledVector(_v.normalize(), Math.min(d, 5.2 * dt));
      reelSnd -= dt; if (reelSnd <= 0) { sfx.reel(); reelSnd = 0.14; }
    } else hook.pos.addScaledVector(CURRENT, dt * 0.4);
    hookObj.rotation.set(0.3 * Math.sin(t * 2), hookObj.rotation.y, 0.2 * Math.sin(t * 1.6));
    // anything near the hook comes along
    for (const d of debris) if (!d.caught && Math.hypot(d.x - hook.pos.x, d.z - hook.pos.z) < 1.6) {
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
const GIVES = { plank: { plank: 1 }, stick: { stick: 1 }, leaf: { leaf: 1 }, barrel: { barrel: 1 }, crate: { plank: 2, rope: 1 } };
function collectHook() {
  const got = {};
  for (const d of hook.carry) {
    scene.remove(d.mesh); debris.splice(debris.indexOf(d), 1);
    for (const [k, n] of Object.entries(GIVES[d.type])) { inv[k] += n; got[k] = (got[k] || 0) + n; }
    caught++;
  }
  if (hook.carry.length) {
    sfx.pop(); setTimeout(() => sfx.pop(), 90);
    toast(Object.entries(got).map(([k, n]) => `+${n} ${ITEMS[k].name}`).join("   "));
  }
  hook.carry = []; hook.state = "held"; hook.reeling = false;
  hookObj.visible = false; ropeMesh.visible = false;
  setHeld(); renderHotbar(); renderGoal();
}

function updateDebris(dt) {
  spawnT -= dt;
  const free = debris.filter((d) => !d.caught).length;
  if (spawnT <= 0 && free < 12) { spawnDebris(randomType(), -38 - Math.random() * 6, -16 + Math.random() * 26); spawnT = 2.2 + Math.random() * 2; }
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    if (!d.caught) { d.x += CURRENT.x * dt; d.z += CURRENT.z * dt + Math.sin(t * 0.3 + d.yaw) * 0.05 * dt; d.yaw += d.spin * dt; }
    // drift around the raft instead of through it
    if (!d.caught && d.x > raftRect.minX - 0.6 && d.x < raftRect.maxX + 0.6 && d.z > raftRect.minZ - 0.6 && d.z < raftRect.maxZ + 0.6)
      d.z += (d.z < (raftRect.minZ + raftRect.maxZ) / 2 ? -1 : 1) * 1.2 * dt;
    const h = waveH(d.x, d.z, t);
    const hx = waveH(d.x + 0.5, d.z, t) - waveH(d.x - 0.5, d.z, t), hz = waveH(d.x, d.z + 0.5, t) - waveH(d.x, d.z - 0.5, t);
    d.mesh.position.set(d.x, h - d.sink, d.z);
    if (d.type === "leaf") d.mesh.rotation.set(-Math.PI / 2 + hz * 0.6, 0, d.yaw);
    else d.mesh.rotation.set(hz * 0.8, d.yaw, -hx * 0.8);
    if (d.x > 45) { scene.remove(d.mesh); debris.splice(i, 1); }
  }
}

// ---------- main loop ----------
let last = performance.now();
const tmp = new THREE.Vector3();
function frame(now) {
  // fixed small substeps keep the physics stable even on a slow machine
  let rem = Math.min(DEBUG ? 0.3 : 0.1, (now - last) / 1000); last = now;
  if (MANUAL) { requestAnimationFrame(frame); return; }
  while (rem > 1e-4) { const d = Math.min(rem, 1 / 30); step(d); rem -= d; }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function step(dt) {
  t += dt;
  if (Math.abs(timeTarget - timeK) > 0.001) { timeK += Math.sign(timeTarget - timeK) * Math.min(Math.abs(timeTarget - timeK), dt / 3); applyLook(); }
  const prevBob = bob;
  bob = waveH(0, 0, t) * 0.9;
  raft.position.y = bob;
  raft.rotation.z = (waveH(1.5, 0, t) - waveH(-1.5, 0, t)) * 0.12;
  raft.rotation.x = -(waveH(0, 1.5, t) - waveH(0, -1.5, t)) * 0.12;
  updatePlayer(dt, prevBob);
  // camera
  camera.position.set(P.pos.x, P.pos.y + EYE + (P.onGround ? Math.sin(P.walkT * 2) * 0.03 : 0), P.pos.z);
  camera.rotation.set(P.pitch, P.yaw, raft.rotation.z * 0.5 + Math.sin(t * 0.8) * 0.004);
  // hands
  const charge = hook.state === "charging" ? hook.charge : 0;
  swing = Math.max(0, swing - dt * 4);
  view.position.set(0.3 + Math.sin(P.walkT) * 0.01, -0.3 + Math.abs(Math.cos(P.walkT)) * 0.01 - charge * 0.04 + Math.sin(t * 1.3) * 0.003, -0.5 + charge * 0.12 - swing * 0.1);
  view.rotation.set(charge * 0.6 - swing * 0.5, 0.08, 0);
  tip.position.set(0.03, 0.16, -0.15);
  updateHook(dt);
  updateDebris(dt);
  // build preview
  const building = SLOTS[slot] === "plank";
  if (building) computeAim();
  ghost.visible = building && !!aim.place;
  if (ghost.visible) {
    ghost.position.set(aim.place[0], BLOCK_Y, aim.place[1]);
    ghostEdge.material.color.set(aim.valid ? 0xffffff : 0xff6a5a);
    ghostBox.material.color.set(aim.valid ? 0xfff4dc : 0xff8a7a);
    ghostBox.material.opacity = 0.36 + Math.sin(t * 5) * 0.1;
  }
  aimEdge.visible = building && !!aim.remove && !ghost.visible;
  if (aimEdge.visible) aimEdge.position.set(aim.remove[0], BLOCK_Y, aim.remove[1]);
  // sky, sun, light follow the camera
  sky.position.copy(camera.position);
  sun.position.copy(camera.position).addScaledVector(look.sunDir, 800);
  sun.lookAt(camera.position);
  sunLight.position.copy(tmp.set(P.pos.x, 0, P.pos.z)).addScaledVector(look.sunDir, 40);
  sunLight.target.position.set(P.pos.x, 0, P.pos.z);
  for (const c of clouds.children) { c.position.x += 1.4 * dt; if (c.position.x > 420) c.position.x = -420; }
  const ou = ocean.material.uniforms;
  ou.uTime.value = t;
  // under water?
  const under = camera.position.y < waveH(camera.position.x, camera.position.z, t) - 0.02;
  ou.uUnder.value = under ? 1 : 0;
  document.body.classList.toggle("under", under);
  if (under) { scene.fog.near = 0.5; scene.fog.far = 22; scene.fog.color.copy(look.deep).multiplyScalar(1.4); ou.uFogNear.value = 0.5; ou.uFogFar.value = 22; ou.uFogColor.value.copy(scene.fog.color); }
  else { scene.fog.near = look.fogNear; scene.fog.far = look.fogFar; scene.fog.color.copy(look.horizon); ou.uFogNear.value = look.fogNear; ou.uFogFar.value = look.fogFar; ou.uFogColor.value.copy(look.horizon); }
  // goal 3: looking at the island
  if (!islandSeen) {
    const dir = camera.getWorldDirection(tmp), ix = island.position.x - camera.position.x, iz = island.position.z - camera.position.z;
    if ((dir.x * ix + dir.z * iz) / (Math.hypot(ix, iz) * Math.hypot(dir.x, dir.z) + 1e-6) > 0.985 && Math.abs(P.pitch) < 0.3 && t > 3) { islandSeen = true; renderGoal(); toast("Land in zicht!"); sfx.pop(); }
  }
  // HUD
  const cb = $("charge");
  cb.style.opacity = charge > 0 ? "1" : "0";
  cb.firstElementChild.style.width = `${Math.round(charge * 100)}%`;
  $("reelhint").style.opacity = hook.state === "water" && !hook.reeling ? "1" : "0";
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $("toast").classList.remove("show"); }
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

setHeld(); renderHotbar(); renderGoal();
$("loading").remove();
requestAnimationFrame(frame);

// ---------- debug hooks (screenshots/recording, ?debug) ----------
if (DEBUG) {
  overlay.classList.add("hidden");
  window.__p3d = {
    P, inv, hook, debris, cells, keys, ITEMS,
    look: (yaw, pitch) => { P.yaw = yaw; P.pitch = pitch; },
    setTime: (k) => { timeK = timeTarget = k; applyLook(); },
    select, give: (o) => { for (const [k, n] of Object.entries(o)) inv[k] += n; setHeld(); renderHotbar(); },
    charge: () => primaryDown(), release: () => primaryUp(),
    reel: (on) => { hook.reeling = on; },
    place: () => placeBlock(), remove: () => primaryDown(),
    spawn: (type, x, z) => spawnDebris(type, x, z),
    clearDebris: () => { for (const d of debris.splice(0)) scene.remove(d.mesh); },
    audio: () => startAudio(),
    advance: (dt) => { let r = dt; while (r > 1e-4) { const d = Math.min(r, 1 / 30); step(d); r -= d; } renderer.render(scene, camera); },
    key: (code, on) => (on ? keys.add(code) : keys.delete(code)),
    state: () => ({ hook: hook.state, carry: hook.carry.length, inv: { ...inv }, blocks: cells.size, pos: P.pos.toArray(), aim, t }),
  };
}

// Records a ~30 s clip frame by frame (?debug&manual: the page advances exactly 1/FPS per frame, so the clip is smooth
// even on a software GPU), then muxes the ocean music under it.
// Serve build/ first: python3 -m http.server 8766 --directory build.
// Usage: node tools/record.mjs [out.mp4]   (chapter 1)   |   node tools/record.mjs ch2|ch3|ch4 [out.mp4]
import { chromium } from "./pw.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const CH2 = process.argv[2] === "ch2", CH3 = process.argv[2] === "ch3", CH4 = process.argv[2] === "ch4";
const out = (CH2 || CH3 || CH4 ? process.argv[3] : process.argv[2]) ?? path.join(here, CH4 ? "../store/preview_ch4_1280x720.mp4" : CH3 ? "../store/preview_ch3_1280x720.mp4" : CH2 ? "../store/preview_ch2_1280x720.mp4" : "../store/preview_ch1_1280x720.mp4");
// Store-preview cuts (store/make_previews.mjs): W/H set the viewport, FPS the frame rate, FROM/TO (seconds) keep only that
// window of the clip (the director still runs from 0 so every scene is set up) and give a silent clip.
const FPS = Number(process.env.FPS ?? 24), DUR = 30, W = Number(process.env.W ?? 1280), H = Number(process.env.H ?? 720);
const FROM = Number(process.env.FROM ?? 0), TO = Number(process.env.TO ?? DUR), CUT = process.env.FROM !== undefined || process.env.TO !== undefined;
const dir = mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "p3d-rec-"));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: process.env.LANG_UI ?? "en-US" });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await p.goto("http://localhost:8766/index.html?debug&manual");
await p.waitForFunction(() => window.__p3d);

// The director runs inside the page: scenes, each with a setup and a camera path; actions fire once at their time.
if (!CH2 && !CH3 && !CH4) await p.evaluate(() => {
  const a = window.__p3d;
  const ease = (x) => x * x * (3 - 2 * x);
  const lerp = (u, v, k) => u + (v - u) * Math.min(1, Math.max(0, k));
  const yawTo = (x, z) => Math.atan2(-(x - a.P.pos.x), -(z - a.P.pos.z));
  const done = new Set();
  const once = (id, fn) => { if (!done.has(id)) { done.add(id); fn(); } };
  const calm = () => { a.G.rain.next = 1e9; a.rain(false); a.quiet(); };
  let base = null;
  window.__rec = (t) => {
    // 0-5 s: waking on one plank, the crate with the radio, the tail of the plane sinking behind
    if (t < 5) {
      once("s0", () => { a.newGame(false); a.forceLock(true); calm(); a.setPhase(0.12); a.P.pos.set(0, 0.35, 0);
        const c = a.debris.find((d) => d.type === "crate"); c.x = -1.6; c.z = -6.2; a.select("hook"); });
      const c = a.debris.find((d) => d.type === "crate");
      const k = ease(t / 1.8);
      const cy = c ? yawTo(c.x, c.z) : 0.25;
      a.look(lerp(0.9, cy, k), lerp(-0.05, -0.22, k));
      if (t > 1.9) once("throw", () => a.charge());
      if (t > 2.3) once("rel", () => a.release());
      if (t > 3.2) once("reel", () => a.reel(true));
      return;
    }
    // 5-9.5 s: build the raft out to 3x3 with + markers
    if (t < 9.5) {
      once("s1", () => { a.reel(false); a.quiet(); a.give({ plank: 8 }); a.select("plank"); for (const [x, z] of [[1, 0], [0, 1], [1, 1], [-1, 0]]) a.addBlock(x, z); a.P.pos.set(0.4, 0.35, 0.4); a.setBuilt?.(true); });
      const k = (t - 5) / 4.5;
      a.look(lerp(Math.PI * 0.75, Math.PI * 1.25, ease(k)), -0.85);
      for (const [i, at] of [[0, 5.8], [1, 6.7], [2, 7.6], [3, 8.5]]) if (t > at) once("place" + i, () => a.place());
      return;
    }
    // 9.5-16 s: the shark's fin circles in, it rears up and bites a block; a spear stab and it flees
    if (t < 16) {
      once("s2", () => { a.quiet(); for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (!a.cells.has(`${x},${z}`)) a.addBlock(x, z); a.give({ spear: 1 }); a.select("spear");
        a.P.pos.set(-0.2, 0.35, 0.3); a.sharkTo(9, 6, "circle"); a.shark.biteT = 2.2; a.shark.circleA = 0.5; a.G.flags.firstApproach = true; });
      const h = a.shark.head();
      const want = yawTo(h.x, h.z);
      base = base ?? want;
      base += Math.atan2(Math.sin(want - base), Math.cos(want - base)) * 0.08;
      a.look(base, a.shark.state === "bite" ? -0.42 : -0.2);
      if (a.shark.state === "bite" && a.shark.chomps >= 1) once("walk", () => { const c = a.shark.target; const px = -c.nz, pz = c.nx; const sx = Math.abs(c.x + px) <= 1 && Math.abs(c.z + pz) <= 1 ? 1 : -1; a.P.pos.set(c.x - c.nx * 0.5 + px * sx * 0.9, 0.35, c.z - c.nz * 0.5 + pz * sx * 0.9); });
      if (a.shark.state === "bite" && a.shark.chomps >= 2) once("stab", () => a.use());
      return;
    }
    // 16-22.5 s: sunset, fish on the campfire
    if (t < 22.5) {
      once("s3", () => { a.quiet(); a.setPhase(0.6); calm(); a.addObj("campfire", -1, -1); a.addObj("catcher", 1, -1); a.give({ fish: 2 }); a.select("fish"); a.P.pos.set(0.25, 0.35, 0.2); a.sharkTo(14, -10, "circle"); a.shark.biteT = 999; });
      const k = (t - 16) / 6.5;
      const f = [...a.objs.values()].find((o) => o.type === "campfire");
      a.look(lerp(yawTo(f.x, f.z) - 0.25, yawTo(f.x, f.z) + 0.1, ease(k)), lerp(-0.55, -0.68, ease(k)));
      a.setPhase(0.6 + 0.06 * k);
      if (t > 16.6) once("grill1", () => a.use());
      if (t > 17.4) once("grill2", () => a.use());
      return;
    }
    // 22.5-26 s: night: moon, stars, firelight
    if (t < 26) {
      once("s4", () => { a.quiet(); a.hints(false); a.setPhase(0.83); a.P.pos.set(1.0, 0.35, 1.1); a.select("spear"); });
      const k = (t - 22.5) / 3.5;
      a.look(lerp(-0.5, 0.05, ease(k)), lerp(0.05, 0.22, ease(k)));
      return;
    }
    // 26-30 s: day 2 evening, the crate with the sail; hooked, the chapter ends
    once("s5", () => { a.quiet(); a.hints(true); a.setPhase(1.55); Object.assign(a.G.goals, { spear: true, scared: true, cooked: true, raft: true }); a.checkGoals();
      a.select("hook"); a.P.pos.set(0, 0.35, 0); a.spawn("sail", -6.5, -3.2, { special: true, slow: true }); a.G.flags.sailOut = true; });
    const d = a.debris.find((x) => x.type === "sail");
    if (d) a.look(yawTo(d.x, d.z), -0.2);
    if (t > 26.6) once("cthrow", () => a.charge());
    if (t > 27.0) once("crel", () => a.release());
    if (t > 27.8) once("creel", () => a.reel(true));
  };
});

// chapter 2: set sail, turn, rescue the dog from its door, the storm, sunset with the island's smoke, arrival
if (CH2) await p.evaluate(() => {
  const a = window.__p3d;
  const ease = (x) => x * x * (3 - 2 * x);
  const lerp = (u, v, k) => u + (v - u) * Math.min(1, Math.max(0, k));
  const done = new Set();
  const once = (id, fn) => { if (!done.has(id)) { done.add(id); fn(); } };
  const far = () => { a.G.ch2.bank = { x: 1e4, z: 1e4, coco: [0, 0, 0, 0] }; a.G.ch2.wrecks = [{ kind: "A", x: 1e4, z: 1e4, looted: true }, { kind: "B", x: 1e4, z: 1e4, looted: true }]; };
  const yawTo = (x, z) => Math.atan2(-(x - a.P.pos.x), -(z - a.P.pos.z));
  window.__rec = (t) => {
    // 0-6 s: at the tiller, the sail goes up and fills, the raft gathers speed
    if (t < 6) {
      once("s0", () => {
        a.ch2Game(false); a.forceLock(true); a.clearDebris(); a.quiet(); a.hints(true);
        a.addBlock(2, 0); a.addBlock(2, 1); a.addBlock(-2, 1); a.addObj("sail", 0, 0); a.addObj("rudder", 0, 2);
        Object.assign(a.G.goals, { sail: true, rudder: true }); a.checkGoals();
        Object.assign(a.G.flags, { steered: true }); far(); a.G.ch2.door = { x: 1e4, z: 1e4 }; a.G.ch2.pet.kind = "dog";
        a.setFrame(0, 0, a.G.ch2.wind.yaw + 0.3); a.setPhase(2.12); a.rain(false); a.G.rain.next = 1e9;
        a.shark.biteT = 999; a.sharkTo(-7, 6, "circle"); a.steer(true); a.quiet();
      });
      if (t > 0.6) once("up", () => { a.G.ch2.levelT = 1; a.audio(); });
      a.look(lerp(0.05, -0.25, ease(t / 6)), lerp(0.25, 0.0, ease(t / 6)));
      return;
    }
    // 6-11 s: a long turn to port: sun, horizon and wake swing round; looking back over the rudder at the wake
    if (t < 11) {
      once("s1", () => { a.quiet(); a.G.ch2.v = Math.max(a.G.ch2.v, 3.2); a.key("KeyA", true); });
      const k = (t - 6) / 5;
      a.look(lerp(-0.25, Math.PI * 0.82, ease(k)), lerp(0, -0.18, ease(k)));
      if (t > 9.5) once("a-up", () => a.key("KeyA", false));
      return;
    }
    // 11-16 s: a dog on a drifting door; sail close, F, it jumps aboard
    if (t < 16) {
      once("s2", () => {
        a.key("KeyA", false); a.steer(false); a.quiet(); a.hints(true);
        Object.assign(a.G.ch2.pet, { kind: "dog", state: "door" }); a.placeDoor(16, 0.8); const w = a.toWorldL(1.4, -10.5); a.ch2.door.x = w.x; a.ch2.door.z = w.z; a.G.ch2.v = 1.7; a.G.ch2.levelT = 0.5;
        a.P.pos.set(0.6, 0.35, -1.2); a.select("hook");
        const d = a.toLocalW(a.ch2.door.x, a.ch2.door.z); a.look(yawTo(d.x, d.z), -0.3);
      });
      const d = a.toLocalW(a.ch2.door.x, a.ch2.door.z);
      if (a.pet().state === "door") a.look(yawTo(d.x, d.z), -0.3);
      if (a.pet().state === "door" && Math.hypot(d.x - a.P.pos.x, d.z - a.P.pos.z) < 5.2) once("rescue", () => { a.G.ch2.v = 0.3; a.rescue(); });
      if (a.pet().state === "raft") { const q = a.pet(); a.look(yawTo(q.x, q.z), -0.75); }
      return;
    }
    // 16-21.5 s: the storm: dark sky, high waves, rain, lightning; the chest slides
    if (t < 21.5) {
      once("s3", () => { a.quiet(); a.hints(false); a.G.ch2.storm.phase = "on"; a.G.ch2.storm.k = 0.95; a.G.ch2.storm.t = 10; a.setPhase(2.5); a.P.pos.set(1.3, 0.35, 1.3); a.G.ch2.levelT = 1; a.G.ch2.v = 4; a.sharkTo(6, -4, "circle"); });
      const k = (t - 16) / 5.5;
      a.look(lerp(-Math.PI / 2 - 0.9, -Math.PI / 2 - 0.3, ease(k)), lerp(0.05, 0.12, k));
      if (t > 17.2) once("bolt1", () => a.lightning(40, 34));
      if (t > 19.6) once("slide", () => a.slide([1, 0]));
      if (t > 20.4) once("bolt2", () => a.lightning(30, -12));
      return;
    }
    // 21.5-25.5 s: evening calm; the dog by the fire, the island's smoke on the horizon
    if (t < 25.5) {
      once("s4", () => { a.quiet(); a.G.ch2.storm.phase = "done"; a.G.ch2.storm.k = 0; a.setPhase(2.64); a.rain(false); a.toIsland(430); a.setFrame(a.Fr.x, a.Fr.z, a.Fr.h + 0.25); a.steer(true); a.G.ch2.levelT = 1; a.G.ch2.v = 3.4; a.G.ch2.pet.x = -0.3; a.G.ch2.pet.z = -0.6; a.hints(false); });
      const k = (t - 21.5) / 4;
      a.look(lerp(0.3, -0.12, ease(k)), lerp(-0.42, 0.02, ease(k)));
      return;
    }
    // 25.5-30 s: the beach: the raft runs onto the sand, chapter 2 complete
    once("s5", () => { a.quiet(); a.steer(false); a.G.flags.night3 = true; a.setPhase(3.22); a.toIslandFront(30); a.G.ch2.levelT = 1; a.G.ch2.level = 1; a.G.ch2.v = 3.6; a.hints(false); a.P.pos.set(0, 0.35, -1.3); a.G.ch2.pet.x = 0.5; a.G.ch2.pet.z = -0.9; });
    a.look(0.05, -0.08);
  };
});

// Chapter 3: landing, felling a palm, building the hut, fresh water, the bow, the antenna at sunset.
if (CH3) await p.evaluate(() => {
  const a = window.__p3d;
  const ease = (x) => x * x * (3 - 2 * x);
  const lerp = (u, v, k) => u + (v - u) * Math.min(1, Math.max(0, k));
  const yawTo = (x, z) => Math.atan2(-(x - a.P.pos.x), -(z - a.P.pos.z));
  const pitchTo = (x, y, z) => Math.atan2(y - (a.P.pos.y + 1.62), Math.hypot(x - a.P.pos.x, z - a.P.pos.z));
  const done = new Set();
  const once = (id, fn) => { if (!done.has(id)) { done.add(id); fn(); } };
  const stand = (x, z) => { a.P.pos.set(x, a.topAt(x, z) + 0.02, z); a.P.vel.set(0, 0, 0); };
  window.__rec = (t) => {
    // 0-5 s: on the beach by the raft; the dog bounds ahead; look up at the island
    if (t < 5) {
      once("s0", () => { a.ch3Game(false); a.forceLock(true); a.quiet(); a.G.rain.next = 1e9; a.setPhase(3.1); a.shark.biteT = 1e9; a.hints(false); stand(-2, 13.4); a.ch3.pet.x = -1; a.ch3.pet.z = 12.5; });
      a.look(lerp(Math.PI - 0.3, 0.1, ease(t / 2.6)), lerp(-0.15, 0.08, ease(t / 2.6)));
      if (t > 2.6) once("w-down", () => a.key("KeyW", true));
      if (t > 4.4) once("w-up", () => a.key("KeyW", false));
      return;
    }
    // 5-10 s: chop a palm with the stone axe; it crashes down
    if (t < 10) {
      once("s1", () => { a.key("KeyW", false); a.quiet(); a.give({ axe: 1 }); a.select("axe"); const q = a.PROPS.find((p) => p.kind === "palm" && p.x === 5 && p.z === 4); stand(q.x + 1.5, q.z + 0.6); window.__palm = q; });
      const q = window.__palm, gy = a.topAt(q.x, q.z);
      if (!a.gone(q.id)) a.look(yawTo(q.x, q.z), pitchTo(q.x, gy + 1.1, q.z));
      else a.look(lerp(yawTo(q.x, q.z), yawTo(q.x, q.z) + 0.9, (t - 8) / 1.5), lerp(pitchTo(q.x, gy + 1.1, q.z), 0.2, (t - 8) / 1.5));
      for (const [i, at] of [[0, 5.6], [1, 6.3], [2, 7.0], [3, 7.7]]) if (t > at) once("chop" + i, () => a.use());
      return;
    }
    // 10-15 s: building the hut: walls go up block by block, then a thatch roof
    if (t < 15) {
      once("s2", () => {
        a.quiet(); a.hints(true); a.give({ plank: 30, stone: 20, thatch: 20 });
        for (let x = -4; x <= 1; x++) for (let z = 8; z <= 12; z++) a.setCellAt(x, 1, z, "wood");
        a.addLandObj("bed", -3, 9); a.addLandObj("campfire", -1, 15); a.addLandObj("torch", 0, 13);
        for (let x = -4; x <= 1; x++) for (const z of [8]) for (let y = 2; y <= 3; y++) a.setCellAt(x, y, z, "stone");
        for (let z = 9; z <= 11; z++) for (let y = 2; y <= 3; y++) a.setCellAt(-4, y, z, "stone");
        stand(6.5, 15.2); a.select("stone");
        window.__walls = []; for (let z = 9; z <= 12; z++) for (let y = 2; y <= 3; y++) window.__walls.push([1, y, z]);
        for (const x of [0, -3, -4]) for (let y = 2; y <= 3; y++) window.__walls.push([x, y, 12]);
      });
      const k = (t - 10) / 3.6, n = Math.floor(k * window.__walls.length);
      for (let i = 0; i < Math.min(n, window.__walls.length); i++) once("wall" + i, () => { const [x, y, z] = window.__walls[i]; a.setCellAt(x, y, z, "stone"); });
      const w = window.__walls[Math.min(window.__walls.length - 1, n)];
      a.look(lerp(a.P.yaw, yawTo(w[0], w[2]), 0.15), lerp(a.P.pitch, pitchTo(w[0], w[1], w[2]), 0.15));
      if (t > 13.8) once("roof", () => { a.select("thatch"); for (let x = -5; x <= 2; x++) for (let z = 7; z <= 13; z++) a.setCellAt(x, 4, z, "thatch"); for (let x = -4; x <= 1; x++) for (let z = 8; z <= 12; z++) a.setCellAt(x, 5, z, "thatch"); });
      return;
    }
    // 15-19.5 s: the waterfall: walk up to the pool and drink
    if (t < 19.5) {
      once("s3", () => { a.quiet(); a.hints(true); a.select("hook"); a.G.stats.water = 35; stand(a.POOL.x + 3.2, a.POOL.z + 0.6); });
      const k = (t - 15) / 2.6;
      a.look(lerp(yawTo(a.POOL.x - 2, a.POOL.z), yawTo(a.POOL.x, a.POOL.z), ease(k)), lerp(0.3, pitchTo(a.POOL.x, a.POOL.y, a.POOL.z), ease(k)));
      if (t > 17.8 && a.aim3().kind === "pool") once("drink", () => a.use());
      return;
    }
    // 19.5-24.5 s: the bow: draw, release, the arrow hits the boar
    if (t < 24.5) {
      once("s4", () => { a.key("KeyW", false); a.quiet(); a.hints(false); a.give({ bow: 1, arrow: 6 }); a.select("bow"); a.setPhase(3.42);
        const b = a.boars[0]; b.x = -4; b.z = 7.4; b.y = a.topAt(-4, 7.4); b.state = "test"; b.yaw = 2; a.boars[1].x = 40; a.boars[2].x = 40;
        for (let x = -5; x <= 2; x++) for (let z = 7; z <= 13; z++) for (let y = 1; y <= 5; y++) { const c = a.cellAt(x, y, z); if (c && c.p) a.setCellAt(x, y, z, null); }
        stand(2.4, 12.8); a.ch3.pet.x = 1.4; a.ch3.pet.z = 11.6; });
      const b = a.boars[0];
      if (!b.dead) a.look(yawTo(b.x, b.z) + 0.02, pitchTo(b.x, b.y + 0.95, b.z));
      if (t > 20.2) once("draw1", () => a.charge());
      if (t > 21.2) once("rel1", () => a.release());
      if (t > 21.8) once("draw2", () => { b.state = "test"; a.charge(); });
      if (t > 22.8) once("rel2", () => a.release());
      return;
    }
    // 24.5-30 s: the antenna on the hilltop at sunset; the survivors' smoke on the horizon
    once("s5", () => { a.quiet(); a.hints(false); a.select("hook"); a.setPhase(3.64); a.addLandObj("antenna", a.SUMMIT.x, a.SUMMIT.z); a.ch3.revealed = true; stand(a.SUMMIT.x + 7, a.SUMMIT.z + 2.5); });
    const k = (t - 24.5) / 5.5;
    a.look(lerp(yawTo(a.SUMMIT.x, a.SUMMIT.z) + 0.1, yawTo(-190, -45) - 0.1, ease(k)), lerp(0.25, 0.08, ease(k)));
  };
});


// chapter 4: sail out, free Lena, drive the shark off the captain's rock, the village goes up, the fire at night, the last look back
if (CH4) await p.evaluate(() => {
  const a = window.__p3d;
  const ease = (x) => x * x * (3 - 2 * x);
  const lerp = (u, v, k) => u + (v - u) * Math.min(1, Math.max(0, k));
  const done = new Set();
  const once = (id, fn) => { if (!done.has(id)) { done.add(id); fn(); } };
  const lookAt = (x, y, z) => { const e = a.P.pos.y + 1.62; a.look(Math.atan2(-(x - a.P.pos.x), -(z - a.P.pos.z)), Math.atan2(y - e, Math.hypot(x - a.P.pos.x, z - a.P.pos.z))); };
  const fresh = (ph) => { a.ch4Game(false); a.forceLock(true); a.quiet(); a.G.rain.next = 1e9; a.rain(false); a.shark.biteT = 1e9; a.setPhase(ph); a.give({ crowbar: 1, gangway: 1 });
    for (const b of a.boars) { b.x = 40; b.z = 40; b.home = { x: 40, z: 40 }; } for (const c of a.crabs) { c.x = 30; c.z = 30; c.dead = true; c.respawnAt = 1e9; c.mesh.visible = false; } };
  const still = () => Object.assign(a.ch4.sail, { levelT: 0, level: 0, v: 0, omega: 0 });
  let base = 0;
  window.__rec = (t) => {
    // 0-6 s: at the rudder, the sail full, the raft running for Lena's islet and its smoke
    if (t < 6) {
      once("s0", () => { fresh(5.22); a.hints(true); a.moveRaft(78, -97, -0.67); a.steer4(true); Object.assign(a.ch4.sail, { levelT: 1, level: 1, v: 3.6 }); a.quiet(); });
      if (t < 0.1) base = a.P.yaw;
      a.look(base + Math.sin(t * 0.5) * 0.12, lerp(0.02, -0.06, t / 6));
      return;
    }
    // 6-11 s: on her islet: the crowbar lifts the panel, Lena gets up and walks to the beached raft
    if (t < 11) {
      const L = a.islet("lena");
      once("s1", () => { a.steer4(false); still(); a.quiet(); a.moveRaft(L.x - 7.5, L.z + 8.4, -0.67); a.select("crowbar"); a.hideItemName(); const x = L.person.x + 3.2, z = L.person.z + 1.4; a.P.pos.set(x, a.isletTop(x, z) + 0.02, z); a.P.vel.set(0, 0, 0); });
      const p = a.npcPose("lena");
      if (t < 7.2) lookAt(L.person.x - 0.1, 0.7, L.person.z); else lookAt(p.x, p.y + 1.1, p.z);
      if (t > 6.8) once("pry", () => a.use());
      return;
    }
    // 11-16.5 s: the captain's rock; the shark circles; a spear thrust from the raft, then the gangway, and he walks across
    if (t < 16.5) {
      const R = a.ROCK_C;
      once("s2", () => { a.quiet(); still(); a.moveRaft(R.x, R.z + 6.5, 0); a.setSurv("lena", "raft"); /* Lena rides along */ a.select("spear"); a.hideItemName(); const p = a.raftScene(0.3, -0.9); a.P.pos.set(p.x, a.raft4().y + 0.37, p.z); a.P.vel.set(0, 0, 0); a.sharkTo(R.x + 5, R.z + 3, "circle"); });
      const P = a.P.pos;
      if (t < 12.3) { const h = a.shark.head(); lookAt(lerp(R.x, h.x, (t - 11) / 1.3), lerp(2, -0.4, (t - 11) / 1.3), lerp(R.z, h.z, (t - 11) / 1.3)); }
      if (t > 12.3 && t < 13.6) { once("near", () => { a.sharkTo(P.x + 0.4, P.z - 2.2, "circle"); a.shark.heading = Math.PI / 2; }); lookAt(P.x + 0.4, -0.6, P.z - 2.2); }
      if (t > 12.5) once("stab", () => a.use());
      if (t > 13.6) { once("gw", () => { a.select("gangway"); a.hideItemName(); }); const p = a.npcPose("vos"); lookAt(lerp(R.x, p.x, (t - 13.6) * 2), lerp(1.6, p.y + 1.2, (t - 13.6) * 2), lerp(R.z, p.z, (t - 13.6) * 2)); }
      if (t > 13.8) once("lay", () => { lookAt(R.x, 1.4, R.z); a.use(); });
      return;
    }
    // 16.5-22 s: the village goes up: Captain Vos hammers, Omar's hut rises block by block; Omar fishes off the dock
    if (t < 22) {
      once("s3", () => { fresh(5.32); a.hints(false); ["lena", "omar", "vos"].forEach((id, i) => a.setSurv(id, "home", -5 + i, 13)); a.give({ plank: 60, thatch: 30, stone: 30, rope: 8 });
        for (const id of ["hut_lena", "hut_vos", "chest", "dock", "fire"]) a.startBuild(id); a.finishBuilds(); a.startBuild("hut_omar"); a.ch4.builds.hut_omar.t = 18;
        a.NPC.vos.x = 9.5; a.NPC.vos.z = 9.5; a.NPC.omar.x = 2.5; a.NPC.omar.z = 21; a.NPC.lena.x = -11; a.NPC.lena.z = 10.4; a.select("axe"); a.hideItemName();
        a.P.pos.set(3.2, 0.52, 20.5); a.quiet(); });
      const k = ease((t - 16.5) / 5.5);
      lookAt(lerp(7.5, -3, k), lerp(2.4, 1.6, k), lerp(7.5, 8, k));
      return;
    }
    // 22-26.5 s: night at the village fire; they talk
    if (t < 26.5) {
      once("s4", () => { a.setPhase(5.79); a.finishBuilds(); a.quiet(); a.select("hook"); a.hideItemName(); const by = a.topAt(-4, 11); a.P.pos.set(-4, by + 0.02, 11.25); a.P.vel.set(0, 0, 0); a.G.goals.fire = false; });
      lookAt(lerp(-5, -3, (t - 22) / 4.5), 1.7, 8.6);
      return;
    }
    // 26.5-30 s: the signal fire was lit; from the ship's deck, a last look back at the island
    once("s5", () => { a.quiet(); a.setPhase(5.4); a.startEnding("signal"); a.endingT(4.2); });
  };
});

let kept = 0;
for (let f = 0; f < Math.round(FPS * TO); f++) {
  const t = f / FPS;
  await p.evaluate(([t, dt]) => { window.__rec(t); window.__p3d.advance(dt); }, [t, 1 / FPS]);
  if (t >= FROM - 1e-6) await p.screenshot({ path: path.join(dir, `f${String(kept++).padStart(4, "0")}.png`) });
  if (f % 48 === 0) console.log("frame", f, JSON.stringify(await p.evaluate(() => { const s = window.__p3d.state(); return { hook: s.hook, blocks: s.blocks, shark: s.shark, card: window.__p3d.card(), pet: window.__p3d.pet()?.state }; })));
}
await b.close();
const music = path.join(here, "../assets/music_ocean.mp3");
if (CUT) execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "medium", out]);
else execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-i", music,
  "-filter_complex", `[1:a]atrim=0:${DUR},afade=t=in:d=1.5,afade=t=out:st=${DUR - 2}:d=2,volume=0.9[a]`,
  "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "128k", "-shortest", out]);
rmSync(dir, { recursive: true, force: true });
console.log("clip", out, errors.length ? "errors: " + errors.join(" | ") : "no page errors");

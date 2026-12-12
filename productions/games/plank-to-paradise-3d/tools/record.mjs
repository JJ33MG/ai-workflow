// Records a ~30 s clip frame by frame (?debug&manual: the page advances exactly 1/FPS per frame, so the clip is smooth
// even on a software GPU), then muxes the ocean music under it.
// Serve build/ first: python3 -m http.server 8766 --directory build.
// Usage: node tools/record.mjs [out.mp4]   (chapter 1)   |   node tools/record.mjs ch2 [out.mp4]   (chapter 2)
import { chromium } from "./pw.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const CH2 = process.argv[2] === "ch2";
const out = (CH2 ? process.argv[3] : process.argv[2]) ?? path.join(here, CH2 ? "../store/preview_ch2_1280x720.mp4" : "../store/preview_ch1_1280x720.mp4");
const FPS = 24, DUR = 30;
const dir = mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "p3d-rec-"));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: process.env.LANG_UI ?? "en-US" });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await p.goto("http://localhost:8766/index.html?debug&manual");
await p.waitForFunction(() => window.__p3d);

// The director runs inside the page: scenes, each with a setup and a camera path; actions fire once at their time.
if (!CH2) await p.evaluate(() => {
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

for (let f = 0; f < FPS * DUR; f++) {
  const t = f / FPS;
  await p.evaluate(([t, dt]) => { window.__rec(t); window.__p3d.advance(dt); }, [t, 1 / FPS]);
  await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, "0")}.png`) });
  if (f % 48 === 0) console.log("frame", f, JSON.stringify(await p.evaluate(() => { const s = window.__p3d.state(); return { hook: s.hook, blocks: s.blocks, shark: s.shark, card: window.__p3d.card(), pet: window.__p3d.pet()?.state }; })));
}
await b.close();
const music = path.join(here, "../assets/music_ocean.mp3");
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-i", music,
  "-filter_complex", `[1:a]atrim=0:${DUR},afade=t=in:d=1.5,afade=t=out:st=${DUR - 2}:d=2,volume=0.9[a]`,
  "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "128k", "-shortest", out]);
rmSync(dir, { recursive: true, force: true });
console.log("clip", out, errors.length ? "errors: " + errors.join(" | ") : "no page errors");

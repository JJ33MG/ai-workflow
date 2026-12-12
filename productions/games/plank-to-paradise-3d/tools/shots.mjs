// Screenshots from the player's view. Serve build/ first: (cd build && python3 -m http.server 8766)
// Usage: node tools/shots.mjs [outDir]
import { chromium } from "./pw.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const out = process.argv[2] ?? path.join(here, "../store");
const URL0 = process.env.URL ?? "http://localhost:8766/index.html?debug";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const errors = [];
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`); });
p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await p.goto(URL0);
await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
const ev = (fn, a) => p.evaluate(fn, a);
const wait = (ms) => p.waitForTimeout(ms);
const shot = async (name) => { await p.screenshot({ path: path.join(out, name) }); console.log("shot", name); };
const ISLAND_YAW = Math.atan2(55, 120);

await wait(2500);
// 1 raft and ocean in daylight
await ev(() => { const a = window.__p3d; a.P.pos.set(0.2, 0.35, 0.9); a.look(0.35, -0.32); });
await wait(1500);
await shot("screenshot_1_raft_day.png");

// 2 hooking debris with the rope
await ev(() => { const a = window.__p3d; a.clearDebris(); a.P.pos.set(0, 0.35, 0.6); a.look(0.15, -0.28); a.select(0);
  a.spawn("plank", -2.2, -12.5); a.spawn("crate", -0.2, -13.2); a.spawn("leaf", -4, -6); a.spawn("barrel", 4.5, -13); a.spawn("stick", -7, -11); });
await wait(300);
await ev(() => window.__p3d.charge());
await wait(900);
await ev(() => window.__p3d.release());
await p.waitForFunction(() => window.__p3d.hook.state === "water", null, { timeout: 8000 });
console.log("hook landed", await ev(() => window.__p3d.state()));
await ev(() => window.__p3d.reel(true));
await p.waitForFunction(() => window.__p3d.hook.carry.length > 0 || window.__p3d.hook.state === "held", null, { timeout: 8000 });
await ev(() => window.__p3d.reel(false));
await ev(() => window.__p3d.look(0.1, -0.2));
await wait(300);
await shot("screenshot_2_hooking.png");
await ev(() => window.__p3d.reel(true));
await p.waitForFunction(() => window.__p3d.hook.state === "held", null, { timeout: 15000 });
console.log("after reel", await ev(() => window.__p3d.state()));
await wait(400);

// 3 placing a block with the preview
await ev(() => { const a = window.__p3d; a.give({ plank: 4 }); a.select(1); a.P.pos.set(-0.3, 0.35, 0.2); a.look(Math.PI / 2, -0.78); });
await wait(400);
await ev(() => window.__p3d.place());
await wait(300);
await ev(() => window.__p3d.look(Math.PI / 2 + 0.4, -0.6));
await wait(500);
console.log("aim", JSON.stringify((await ev(() => window.__p3d.state())).aim));
await shot("screenshot_3_building.png");

// 4 island on the horizon
await ev(([y]) => { const a = window.__p3d; a.select(0); a.P.pos.set(0.9, 0.35, 0.9); a.look(y, -0.12); }, [ISLAND_YAW]);
await wait(800);
await shot("screenshot_4_island.png");

// 5 sunset
await ev(([y]) => { const a = window.__p3d; a.setTime(1); a.P.pos.set(0.6, 0.35, 0.9); a.look(y + 0.15, -0.1); }, [ISLAND_YAW]);
await wait(1200);
await shot("screenshot_5_sunset.png");

// 6 in the water, looking back at the raft
await ev(() => { const a = window.__p3d; a.setTime(0.0); a.P.pos.set(3.6, -1.2, 3.2); a.P.onGround = false; a.look(0.85, -0.05); });
await wait(900);
await shot("screenshot_6_swimming.png");

console.log("fps probe", await ev(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); })));
errors.splice(0, errors.length, ...errors.filter((e) => !/GPU stall due to ReadPixels/.test(e))); // swiftshader screenshot noise
console.log(errors.length ? "CONSOLE:\n" + errors.join("\n") : "no console errors/warnings");
await b.close();

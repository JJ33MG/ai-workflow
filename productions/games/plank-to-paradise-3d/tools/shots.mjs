// Store screenshots from the player's view (1280x720 at 2x). Serve build/ first: (cd build && python3 -m http.server 8766)
// Usage: node tools/shots.mjs [outDir]
import { chromium } from "./pw.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const out = process.argv[2] ?? path.join(here, "../store");
const URL0 = process.env.URL ?? "http://localhost:8766/index.html?debug&manual";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const errors = [];
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`); });
p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await p.goto(URL0);
await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
const ev = (fn, a) => p.evaluate(fn, a);
const adv = (s) => ev((s) => window.__p3d.advance(s), s);
const shot = async (name) => { await p.screenshot({ path: path.join(out, name) }); console.log("shot", name); };
await ev(() => window.__p3d.forceLock(true));
await adv(2);

// 1 the island, seen from the front corner of the raft
await ev(() => { const a = window.__p3d; a.clearDebris(); a.spawn("plank", -9, -14); a.spawn("leaf", -3, -9); a.spawn("barrel", -16, -22);
  a.setBuilt(true); a.P.pos.set(-0.9, 0.35, -0.9); a.look(a.islandYaw + 0.05, -0.1); });
await adv(4.2);
await ev(() => { window.__p3d.hideItemName(); window.__p3d.hints(false); });
await shot("screenshot_1_island.png");
await ev(() => window.__p3d.hints(true));

// 2 building: the plank selected, + markers around the raft, the picked one in yellow with the block preview
await ev(() => { const a = window.__p3d; a.clearDebris(); a.setBuilt(false); a.give({ plank: 4 }); a.select(1); a.P.pos.set(0.5, 0.35, 0.6); a.look(Math.PI / 2 + 0.55, -0.72); });
await adv(0.6);
console.log("markers", JSON.stringify((await ev(() => window.__p3d.markers())).filter((m) => m.selected)));
await shot("screenshot_2_building.png");

// 3 hooking: the plank near the crosshair is highlighted, the throw is charging toward it
await ev(() => { const a = window.__p3d; a.clearDebris(); a.setBuilt(true); a.select(0); a.P.pos.set(0, 0.35, -0.6); a.look(0.12, -0.2);
  a.spawn("plank", -3.4, -12.5); a.spawn("crate", 3.6, -15); a.spawn("leaf", -8, -8); a.spawn("barrel", 7, -10); a.spawn("stick", -10, -16); });
await adv(3.5);
await ev(() => window.__p3d.charge());
await adv(0.35);
await ev(() => window.__p3d.hideItemName());
console.log("target", JSON.stringify(await ev(() => window.__p3d.target())), JSON.stringify(await ev(() => window.__p3d.hint())));
await shot("screenshot_3_hooking.png");
await ev(() => window.__p3d.release());
await adv(2);
await ev(() => window.__p3d.reel(true));
for (let i = 0; i < 20 && (await ev(() => window.__p3d.hook.state)) !== "held"; i++) await adv(0.5);

// 4 sunset behind the island
await ev(() => { const a = window.__p3d; a.clearDebris(); a.spawn("plank", 6, -12); a.setTime(1); a.select(0); a.P.pos.set(-0.6, 0.35, -0.6); a.look(a.islandYaw - 0.12, -0.06); });
await adv(3); // let the catch toast fade
await ev(() => { window.__p3d.hideItemName(); window.__p3d.hints(false); });
await shot("screenshot_4_sunset.png");

errors.splice(0, errors.length, ...errors.filter((e) => !/GPU stall due to ReadPixels/.test(e))); // swiftshader screenshot noise
console.log(errors.length ? "CONSOLE:\n" + errors.join("\n") : "no console errors/warnings");
await b.close();

// Headless check of the simple controls, with real mouse events on the canvas (?debug, pointer lock faked).
// Serve build/ first: (cd build && python3 -m http.server 8766). Usage: node tools/test.mjs
import { chromium } from "./pw.mjs";

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !/GPU stall due to ReadPixels/.test(m.text())) errors.push(`${m.type()}: ${m.text()}`); });
p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await p.goto("http://localhost:8766/index.html?debug&manual");
await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
const ev = (fn, a) => p.evaluate(fn, a);
const adv = (s) => ev((s) => window.__p3d.advance(s), s);
let fails = 0;
const check = (ok, msg, extra) => { console.log(`${ok ? "PASS" : "FAIL"} ${msg}${extra !== undefined ? "  " + JSON.stringify(extra) : ""}`); if (!ok) fails++; };

await ev(() => { const a = window.__p3d; a.forceLock(true); a.clearDebris(); a.P.pos.set(0, 0.35, 0); });
await adv(0.2);

// 1 building: + markers on every free spot next to the 3x3 raft when the plank is selected
await ev(() => { const a = window.__p3d; a.select(1); a.look(Math.PI / 2 + 0.25, -0.62); }); // look left-ish down at the water
await adv(0.3);
let m = await ev(() => window.__p3d.markers());
check(m.length === 12 && m.every((s) => s.visible), "12 markers shown around a 3x3 raft", m.length);
const sel = m.find((s) => s.selected);
check(!!sel, "a marker is picked near the crosshair", sel && { x: sel.x, z: sel.z, deg: +sel.deg.toFixed(1) });
check(sel && sel.deg > 3, "the crosshair is not exactly on it (assist does the rest)", sel && +sel.deg.toFixed(1));
check(!(await ev(() => window.__p3d.markers())).length || (await ev(() => window.__p3d.hint())).hint.length > 0, "a hint tells what a click does", await ev(() => window.__p3d.hint()));
// hook selected: no markers
await ev(() => window.__p3d.select(0)); await adv(0.05);
check((await ev(() => window.__p3d.markers())).length === 0, "no markers while holding the hook");
check((await ev(() => window.__p3d.hint())).buildShown, "first-time build hint is shown", (await ev(() => window.__p3d.hint())).build);
await ev(() => window.__p3d.select(1)); await adv(0.05);
// real click at the screen centre
const before = await ev(() => window.__p3d.state().blocks);
await p.mouse.click(640, 360);
await adv(0.05);
let st = await ev(() => window.__p3d.state());
check(st.blocks === before + 1 && st.cells.includes(`${sel.x},${sel.z}`), "left click placed the block on the picked marker", { before, after: st.blocks });
check(!(await ev(() => window.__p3d.hint())).buildShown, "build hint gone after the first block");
// looking far away from every marker: nothing is picked, a click does nothing
await ev(() => window.__p3d.look(0.3, 0.4)); await adv(0.05);
check(!(await ev(() => window.__p3d.markers())).some((s) => s.selected), "looking at the sky picks nothing");
await p.mouse.click(640, 360); await adv(0.05);
check((await ev(() => window.__p3d.state().blocks)) === before + 1, "click at the sky places nothing");

// 2 removing: right button held 1 s on a raft block (with a short hold doing nothing)
await ev(() => { window.__p3d.P.pos.set(0, 0.35, 0.9); window.__p3d.look(0, -1.1); }); await adv(0.1);
st = await ev(() => window.__p3d.state());
check(!!st.remove, "aiming at a raft block", st.remove);
await p.mouse.down({ button: "right" });
for (let i = 0; i < 6; i++) await adv(0.08); // 0.48 s
await p.mouse.up({ button: "right" }); await adv(0.05);
check((await ev(() => window.__p3d.state().blocks)) === before + 1, "a short right hold removes nothing");
await p.mouse.down({ button: "right" });
for (let i = 0; i < 9; i++) await adv(0.08); // 0.72 s
const mid = await ev(() => ({ ring: getComputedStyle(document.getElementById("ring")).opacity, ...window.__p3d.state() }));
check(mid.blocks === before + 1 && mid.ring === "1", "progress ring shows during the hold", { t: mid.removeT.toFixed(2) });
for (let i = 0; i < 5; i++) await adv(0.08); // past 1 s
await p.mouse.up({ button: "right" }); await adv(0.05);
st = await ev(() => window.__p3d.state());
check(st.blocks === before && st.inv.plank >= 1, "holding 1 s removes the block and gives the plank back", { blocks: st.blocks, plank: st.inv.plank });

// 3 hook aim assist: the plank ~10 degrees off the crosshair is picked over a crate ~35 degrees off
await ev(() => { const a = window.__p3d; a.select(0); a.P.pos.set(0, 0.35, 0); a.look(0, -0.2); a.clearDebris();
  const yaw = 0, d = 11; // straight ahead is -z
  const at = (deg, dist) => [-Math.sin(yaw + deg * Math.PI / 180) * dist, -Math.cos(yaw + deg * Math.PI / 180) * dist];
  const [px, pz] = at(10, d), [cx, cz] = at(-35, 8);
  a.spawn("plank", px, pz); a.spawn("crate", cx, cz); });
await adv(0.1);
const tg = await ev(() => window.__p3d.target());
check(tg && tg.type === "plank", "aim assist highlights the plank near the crosshair", tg);
const hint1 = (await ev(() => window.__p3d.hint())).hint;
check(/haak naar de plank/i.test(hint1), "hint names the item", hint1);
await p.mouse.down(); await adv(0.2); await p.mouse.up();
let landed = false;
for (let i = 0; i < 60 && !landed; i++) { await adv(1 / 30); landed = (await ev(() => window.__p3d.state().hook)) === "water"; }
st = await ev(() => window.__p3d.state());
check(landed && st.carryTypes.includes("plank"), "the throw homed onto the plank and hooked it", { hook: st.hook, carry: st.carryTypes });
check(!st.carryTypes.includes("crate"), "the crate far off to the side was not taken");
check(/ingedrukt/.test((await ev(() => window.__p3d.hint())).hint), "hint says to hold the button to reel", (await ev(() => window.__p3d.hint())).hint);
const plankBefore = st.inv.plank;
await p.mouse.down();
let home = false;
for (let i = 0; i < 160 && !home; i++) { await adv(1 / 30); home = (await ev(() => window.__p3d.state().hook)) === "held"; }
await p.mouse.up();
st = await ev(() => window.__p3d.state());
check(home && st.inv.plank === plankBefore + 1, "holding the button reeled it in", { hook: st.hook, plank: st.inv.plank });

// 4 settings: P opens the panel, slider changes sensitivity, invert Y flips the mouse
await p.keyboard.press("KeyP");
check(await ev(() => document.getElementById("settings").classList.contains("open")), "P opens the settings panel");
await p.locator("#sens").fill("0.5");
check((await ev(() => window.__p3d.settings.sens)) === 0.5, "slider sets the sensitivity");
await p.click("#closeset");
await ev(() => { const a = window.__p3d; a.forceLock(true); a.look(0, 0); a.settings.smooth = false; a.mouseMove(100, 0); a.advance(0.05); });
const yaw1 = await ev(() => window.__p3d.P.yaw);
check(Math.abs(yaw1 + 100 * 0.0014 * 0.5) < 1e-6, "mouse turns by sensitivity × pixels", yaw1);
await ev(() => { const a = window.__p3d; a.settings.invertY = true; a.look(0, 0); a.mouseMove(0, 50); a.advance(0.05); });
check((await ev(() => window.__p3d.P.pitch)) > 0, "invert Y: moving the mouse down looks up");
await ev(() => { const a = window.__p3d; a.settings.invertY = false; a.settings.smooth = true; a.look(0, 0); a.mouseMove(200, 0); a.advance(1 / 60); });
const ys = await ev(() => window.__p3d.P.yaw);
check(ys < 0 && ys > -200 * 0.0014 * 0.5 * 0.9, "smoothing: the camera glides toward the target", ys);

check(errors.length === 0, "no console errors or warnings", errors);
await b.close();
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);

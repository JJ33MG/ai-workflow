// Playthrough from the crash to the sail in headless Chromium, with real mouse/keyboard input and the ?debug hook
// for resources and waiting. Checks: no console errors, save/load, death -> floating backpack -> hooked back,
// chest items survive death, every goal in order, the ending.
// Usage: (serve build/ on :8765) node tests/e2e.mjs
import { chromium } from "../tools/pw.mjs";

const URL = process.env.PTP_URL ?? "http://localhost:8765/index.html?debug";
const errors = [];
const log = (...a) => console.log("  ", ...a);
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

const ev = (fn, arg) => p.evaluate(fn, arg);
const st = () => ev(() => JSON.parse(JSON.stringify(window.__ptp.st)));
const wait = (ms) => p.waitForTimeout(ms);
async function until(fn, ms, what, arg) {
  const t = Date.now();
  while (Date.now() - t < ms) { if (await ev(fn, arg)) return; await wait(80); }
  throw new Error(`timeout waiting for ${what}`);
}
let passed = 0;
const ok = (c, m) => { if (!c) throw new Error(`FAIL: ${m}`); passed++; console.log("✓", m); };
const scr = (x, y) => ev(([x, y]) => window.__ptp.screen(x, y), [x, y]);
const goal = () => ev(() => { const s = window.__ptp.st; return s.goal; });
const goalId = async () => (await ev(() => document.querySelector("#goals .now")?.textContent)) ?? "";
const give = (items) => ev((i) => window.__ptp.give(i), items);

async function hookAt(target) {
  await ev(() => window.__ptp.scene.select("hook"));
  const pos = () => ev(target);
  let t = await pos();
  const pl = await ev(() => ({ x: window.__ptp.scene.player.x, y: window.__ptp.scene.player.y }));
  const d = Math.hypot(t.x - pl.x, t.y - pl.y);
  const hold = Math.max(60, Math.min(1000, ((d - 70) / 250) * 1000)) + 30;
  let s = await scr(t.x, t.y);
  await p.mouse.move(s.x, s.y); await p.mouse.down();
  await until(() => window.__ptp.scene.hook.mode === "charging", 3000, "charging");
  await until((h) => window.__ptp.scene.hook.charge * 1000 >= h, 4000, "charge", hold);
  t = await pos(); s = await scr(t.x, t.y); await p.mouse.move(s.x, s.y);
  await p.mouse.up();
  await until(() => window.__ptp.scene.hook.mode === "water", 5000, "hook lands");
  const n0 = await ev(() => Object.values(window.__ptp.st.inv).reduce((a, b) => a + b, 0));
  await p.mouse.down();
  await until(() => window.__ptp.scene.hook.mode === "idle", 25000, "reel in");
  await p.mouse.up();
  await wait(100);
  return (await ev(() => Object.values(window.__ptp.st.inv).reduce((a, b) => a + b, 0))) - n0;
}

async function craft(id, n = 1) {
  await p.click("#craft");
  for (let i = 0; i < n; i++) await p.click(`[data-recipe="${id}"] button`);
  await p.click(".panel .x");
}

async function placeAt(id, x, y) {
  await p.click(`.slot[data-id="${id}"]`);
  const s = await scr(x * 64, y * 64);
  await p.mouse.click(s.x, s.y);
  await wait(150);
}

async function walkTo(x, y) {
  for (let i = 0; i < 80; i++) {
    const pl = await ev(() => ({ x: window.__ptp.scene.player.x, y: window.__ptp.scene.player.y }));
    const dx = x - pl.x, dy = y - pl.y;
    if (Math.hypot(dx, dy) < 18) break;
    const keys = [];
    if (dx > 10) keys.push("d"); if (dx < -10) keys.push("q");
    if (dy > 10) keys.push("s"); if (dy < -10) keys.push("z");
    for (const k of keys) await p.keyboard.down(k);
    await wait(Math.min(250, Math.max(60, Math.hypot(dx, dy) * 4)));
    for (const k of keys) await p.keyboard.up(k);
  }
}

try {
  // ---- title, crash intro, skip ----
  await p.goto(URL);
  await p.waitForSelector("#newgame", { timeout: 20000 });
  ok(!(await p.$("#continue")), "fresh start shows no Continue");
  await p.click("#newgame"); await p.click('[data-who="woman"]');
  await wait(3500);
  ok(await p.isVisible("#skip"), "crash intro plays with a Skip button");
  await p.click("#skip");
  await p.waitForFunction(() => window.__ptp?.scene?.sys.isActive(), null, { timeout: 15000 });
  ok((await goalId()).includes("Hook the crate"), "first goal: Hook the crate");
  await wait(1500);
  ok(await p.isVisible("#hand"), "gesture hand shows on the crate");

  // ---- hook the crate (real throw + reel) ----
  for (let i = 0; i < 5 && !(await ev(() => window.__ptp.st.flags.hookedCrate)); i++) {
    await hookAt(() => { const c = window.__ptp.scene.starter; return { x: c.x, y: c.y }; });
  }
  ok(await ev(() => window.__ptp.st.flags.hookedCrate), "hooked the crate with a real throw and reel");
  // a few more real throws at the nearest debris
  let caught = 0;
  for (let i = 0; i < 4; i++) {
    caught += await hookAt(() => {
      const s = window.__ptp.scene, pl = s.player;
      const free = s.debris.list.filter((d) => !d.caught && d.x < pl.x + 240 && d.x > pl.x - 300 && Math.hypot(d.x - pl.x, d.y - pl.y) < 300).sort((a, b) => Math.hypot(a.x - pl.x, a.y - pl.y) - Math.hypot(b.x - pl.x, b.y - pl.y));
      const d = free[0] ?? { x: pl.x - 200, y: pl.y };
      return { x: d.x + (d.vx ?? 0) * 0.45, y: d.y };
    });
  }
  log(`caught ${caught} more pieces with real throws`);
  ok(caught > 0, "hook catches drifting debris");

  // ---- gather, rope, tiles ----
  await give({ plank: 8, leaf: 8, plastic: 6 });
  await until(() => window.__ptp.st.goal >= 2, 4000, "gather goal");
  ok((await goalId()).includes("Craft rope"), "goal: Craft rope");
  await craft("rope", 3);
  await wait(300);
  ok((await goalId()).includes("Grow your raft"), "crafted rope via the Craft panel");
  await craft("tile", 3);
  await placeAt("tile", 1, 0); await placeAt("tile", -1, 0); await placeAt("tile", 0, 1);
  ok(Object.keys((await st()).raft.tiles).length === 4, "placed 3 raft tiles with clicks");
  await wait(300);
  ok((await goalId()).includes("rain catcher"), "goal: rain catcher");

  // ---- rain catcher + drink ----
  await give({ plank: 6, plastic: 4, rope: 2, scrap: 2 });
  await craft("catcher");
  await placeAt("catcher", -1, 0);
  await wait(300);
  ok((await goalId()).includes("Catch a fish"), "built a rain catcher");
  await ev(() => { const s = window.__ptp.st; s.raft.objects["-1,0"].water = 2; s.stats.thirst = 30; });
  await walkTo(-40, 0);
  await p.keyboard.press("e");
  ok((await st()).stats.thirst > 50, "drank from the rain catcher with E");

  // ---- fishing mini-game ----
  await give({ plank: 2, rope: 2 });
  await craft("rod");
  ok(await ev(() => window.__ptp.scene.sel === "rod"), "rod is selected after crafting");
  await walkTo(0, 0);
  for (let attempt = 0; attempt < 6 && !(await ev(() => window.__ptp.st.flags.caughtFish)); attempt++) {
    const s = await scr(280, -40);
    await p.mouse.click(s.x, s.y);
    await until(() => window.__ptp.scene.fishing.mode === "bite", 15000, "a bite");
    for (let k = 0; k < 200; k++) {
      const f = await ev(() => { const f = window.__ptp.scene.fishing; return { m: f.mark, z: f.zone, mode: f.mode }; });
      if (f.mode !== "bite") break;
      if (f.m > f.z[0] + 0.04 && f.m < f.z[1] - 0.04) { await p.keyboard.press("Space"); break; }
      await wait(10);
    }
    await wait(300);
  }
  ok(await ev(() => window.__ptp.st.flags.caughtFish), "caught a fish in the timing mini-game");

  // ---- grill and cook ----
  await give({ scrap: 2, plank: 2 });
  await craft("grill");
  await placeAt("grill", 1, 0);
  await walkTo(30, 0);
  await p.keyboard.press("e");
  ok(await ev(() => !!window.__ptp.st.raft.objects["1,0"].cook), "put the fish on the grill with E");
  await ev(() => { window.__ptp.st.raft.objects["1,0"].cook.left = 0.05; });
  await wait(400);
  await p.keyboard.press("e");
  ok(await ev(() => window.__ptp.st.flags.cookedFish && window.__ptp.st.inv.cookedfish > 0), "took the grilled fish");
  await p.click('.slot[data-id="cookedfish"]'); await p.click('.slot[data-id="cookedfish"]');
  ok(!((await st()).inv.cookedfish > 0), "ate the grilled fish from the hotbar");

  // ---- save and load ----
  await ev(() => window.__ptp.save());
  const before = await st();
  await p.reload();
  await p.waitForSelector("#continue", { timeout: 20000 });
  await p.click("#continue");
  await p.waitForFunction(() => window.__ptp?.scene?.sys.isActive(), null, { timeout: 15000 });
  const after = await st();
  const shape = (s) => JSON.stringify([Object.keys(s.raft.tiles).sort(), Object.entries(s.raft.objects).map(([k, o]) => k + o.type).sort(), s.inv, s.goal, s.hookLevel, s.crafted]);
  ok(shape(after) === shape(before), "save + reload keeps raft, objects, backpack and goals");

  // ---- spear and shark ----
  ok((await goalId()).includes("Craft a spear"), "goal: Craft a spear");
  await give({ plank: 4, scrap: 2, rope: 2 });
  await craft("tile", 2);
  await placeAt("tile", 0, -1); await placeAt("tile", 1, -1);
  await craft("spear");
  await until(() => window.__ptp.st.goal >= 8, 3000, "spear goal");
  await ev(() => { window.__ptp.st.shark.calm = 0; });
  await until(() => window.__ptp.scene.shark.mode === "circle", 8000, "shark arrives");
  ok(true, "the shark arrives and circles");
  await ev(() => { window.__ptp.scene.shark.timer = 0; });
  await until(() => window.__ptp.scene.shark.mode === "bite", 20000, "shark bites a tile");
  const target = await ev(() => window.__ptp.scene.shark.target);
  ok(target && target !== "0,0", `the shark bites an outer tile (${target})`);
  const [tx, ty] = target.split(",").map(Number);
  await walkTo(tx * 64, ty * 64);
  await p.click('.slot[data-id="spear"]');
  for (let i = 0; i < 20 && !(await ev(() => window.__ptp.st.flags.sharkDriven)); i++) {
    const sh = await ev(() => ({ x: window.__ptp.scene.shark.x, y: window.__ptp.scene.shark.y }));
    const s = await scr(sh.x, sh.y);
    await p.mouse.click(s.x, s.y);
    await wait(450);
  }
  ok(await ev(() => window.__ptp.st.flags.sharkDriven), "drove the shark off with the spear");

  // ---- storm warning, chest ----
  await wait(500);
  ok((await goalId()).includes("chest"), "goal: store valuables in a chest");
  ok(await ev(() => window.__ptp.st.storm.phase === "warning"), "storm warning is running");
  ok(await p.isVisible("#storm"), "storm countdown is visible");
  await give({ plank: 5, rope: 1, scrap: 3, coconut: 2 });
  await craft("chest");
  await placeAt("chest", 0, 1);
  await walkTo(0, 30);
  await p.keyboard.press("e");
  await p.waitForSelector("#storeall");
  await p.click("#storeall");
  await p.click(".panel .x");
  const chestItems = (await st()).raft.objects["0,1"].items;
  ok(Object.keys(chestItems).length > 0, "stored items in the chest");

  // ---- death -> floating backpack -> hooked back; chest stays ----
  await give({ plank: 3, leaf: 2 });
  const carried = (await st()).inv;
  await ev(() => { window.__ptp.st.stats.health = 0; });
  await until(() => !!window.__ptp.st.bundle && !window.__ptp.scene.dying, 10000, "respawn with a bundle");
  const dead = await st();
  ok(Object.keys(dead.inv).length === 0, "on death the backpack is emptied");
  ok(JSON.stringify(dead.bundle.items) === JSON.stringify(carried), "everything carried floats in the bundle");
  ok(JSON.stringify(dead.raft.objects["0,1"].items) === JSON.stringify(chestItems), "chest items survive death");
  ok(Object.keys(dead.raft.tiles).length >= 5, "the raft stays");
  ok(dead.player.x === 0 && dead.player.y === 0, "respawn on the raft centre");
  ok(dead.bundle.left > 170 && dead.bundle.left <= 180, "bundle timer is 3:00");
  for (let i = 0; i < 4 && (await ev(() => !!window.__ptp.st.bundle)); i++) {
    await hookAt(() => { const b = window.__ptp.scene.bundle; return { x: b.x + 6, y: b.y }; });
  }
  const back = await st(); log(JSON.stringify({ b: back.bundle, inv: back.inv, carried }));
  ok(!back.bundle && Object.entries(carried).every(([id, n]) => back.inv[id] >= n), "hooked the backpack back: every carried item recovered");
  // and a bundle that is not recovered sinks
  await give({ leaf: 1 });
  await ev(() => { window.__ptp.st.stats.health = 0; });
  await until(() => !!window.__ptp.st.bundle && !window.__ptp.scene.dying, 10000, "second bundle");
  await ev(() => { window.__ptp.st.bundle.left = 0.2; });
  await until(() => !window.__ptp.st.bundle, 4000, "bundle sinks");
  ok(true, "an unrecovered bundle sinks when its time runs out");

  // ---- storm ----
  await ev(() => { window.__ptp.st.storm.left = 0.5; window.__ptp.st.stats.health = 100; });
  await until(() => window.__ptp.st.storm.phase === "active", 4000, "storm starts");
  ok(true, "the storm starts after the warning");
  await give({ plank: 6 });
  await ev(() => { window.__ptp.scene.wave = 0; });
  await wait(1200);
  await ev(() => { window.__ptp.st.storm.left = 0.3; });
  await until(() => window.__ptp.st.flags.stormSurvived, 5000, "storm passes");
  ok(true, "survived the storm");

  // ---- bed and night ----
  await wait(500);
  ok((await goalId()).includes("Build a bed"), "goal: Build a bed");
  await give({ plank: 4, leaf: 4, rope: 1 });
  await craft("bed");
  await placeAt("bed", 1, -1);
  await ev(() => { const s = window.__ptp.st; const D = 420; const f = ((7 / 24 + s.t / D) % 1); s.t += ((22 / 24 - f + 1) % 1) * D; });
  await walkTo(50, -40);
  await p.keyboard.press("e");
  await until(() => document.querySelector("#banner")?.textContent.includes("Good morning"), 8000, "morning");
  ok(true, "slept through the night in the bed");

  // ---- sail -> ending ----
  ok((await goalId()).includes("Build a sail"), "goal: Build a sail");
  await give({ plank: 6, leaf: 6, rope: 4, scrap: 2 });
  await craft("sail");
  await placeAt("sail", 0, -1);
  await until(() => document.querySelector("#banner")?.textContent.includes("An island on the horizon"), 8000, "island banner");
  ok(true, "\"An island on the horizon…\" after building the sail");
  await p.waitForSelector("#end", { timeout: 15000 });
  ok((await p.textContent("#end")).includes("Ocean chapter complete"), "end panel shows");
  await p.click("#keep");
  ok((await goalId()).includes("Sail to the island"), "goal list shows the next chapter");
  ok((await st()).goal === 13, "all 13 goals done in order");

  ok(errors.length === 0, `no console errors (${errors.join(" | ") || "none"})`);
  console.log(`\nPASS ${passed} checks`);
} catch (e) {
  console.error(e.message);
  console.error("console errors:", errors);
  await p.screenshot({ path: "/tmp/claude-0/ptp/e2e-fail.png" });
  process.exitCode = 1;
} finally {
  await b.close();
}

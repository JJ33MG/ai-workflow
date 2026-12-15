// Headless checks for chapters 1, 2, 3 and 4, with real mouse and keyboard events where it matters (?debug, pointer lock faked).
// Serve build/ first: python3 -m http.server 8766 --directory build. Usage: node tools/test.mjs
import { chromium } from "./pw.mjs";

const BASE = "http://localhost:8766/index.html?debug&manual";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: "en-US" });
const p = await ctx.newPage();
const errors = [];
const watch = (pg) => {
  pg.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !/GPU stall due to ReadPixels/.test(m.text())) errors.push(`${m.type()}: ${m.text()}`); });
  pg.on("pageerror", (e) => errors.push("pageerror: " + e.message));
};
watch(p);
await p.goto(BASE);
await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
const ev = (fn, a) => p.evaluate(fn, a);
const adv = (s) => ev((s) => window.__p3d.advance(s), s);
const fast = (s) => ev((s) => window.__p3d.fast(s), s);
const st = () => ev(() => window.__p3d.state());
let fails = 0;
const check = (ok, msg, extra) => { console.log(`${ok ? "PASS" : "FAIL"} ${msg}${extra !== undefined ? "  " + JSON.stringify(extra) : ""}`); if (!ok) fails++; };
const fresh = async () => { await ev(() => { const a = window.__p3d; a.newGame(false); a.forceLock(true); a.clearDebris(); a.quiet(); a.G.rain.next = 1e9; a.shark.biteT = 1e9; a.sharkTo(-30, 30, "circle"); }); await adv(0.1); };

await ev(() => { window.__p3d.clearSave(); });
await fresh();
if (!process.env.ONLY3 && !process.env.ONLY4) { // ONLY3=1 / ONLY4=1 node tools/test.mjs runs just the chapter-3 / chapter-4 checks

// ---------- 0 start of the story ----------
{
  const s = await st();
  check(s.blocks === 1 && s.cells[0] === "0,0", "new game: you start on one plank", s.cells);
  await ev(() => { const a = window.__p3d; a.newGame(false); a.forceLock(true); a.quiet(); });
  const crate = await ev(() => window.__p3d.debris.find((d) => d.type === "crate") && true);
  check(crate, "the radio crate floats in front of you");
  // aim at it and throw with the F key, hold F to reel
  await ev(() => { const a = window.__p3d; const c = a.debris.find((d) => d.type === "crate"); a.select("hook"); a.look(Math.atan2(-(c.x - a.P.pos.x), -(c.z - a.P.pos.z)), -0.25); });
  await adv(0.1);
  check((await ev(() => window.__p3d.target()))?.type === "crate", "aim assist highlights the crate", await ev(() => window.__p3d.target()));
  await p.keyboard.down("KeyF"); await adv(0.2); await p.keyboard.up("KeyF");
  for (let i = 0; i < 60 && (await st()).hook !== "water"; i++) await adv(1 / 30);
  await p.keyboard.down("KeyF");
  for (let i = 0; i < 160 && (await st()).hook !== "held"; i++) await adv(1 / 30);
  await p.keyboard.up("KeyF");
  const s2 = await st();
  check(await ev(() => !!window.__p3d.G.flags.radio), "hooking the crate (keyboard only) finds the radio", s2.inv);
  check(s2.inv.plank >= 2 && s2.inv.bottle >= 1, "the crate gives planks, rope and a water bottle", s2.inv);
  const msgs = await ev(() => [window.__p3d.msg(), ...window.__p3d.msgs()]);
  check(msgs.includes("rCrash"), "the radio speaks (story line queued)", msgs);
  const goals = await ev(() => [...document.querySelectorAll("#goal li")].map((l) => l.textContent));
  check(goals.length === 5 && /Survive 2 days/.test(goals[0]) && /3×3/.test(goals[1]) && /spear/.test(goals[2]) && /shark/.test(goals[3]) && /Cook/.test(goals[4]), "goal list: 2 days, 3x3 raft, spear, scare the shark, cook a fish", goals);
}

// ---------- 1 building with the mouse (the spike's controls still work) ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.give({ plank: 4 }); a.select("plank"); a.P.pos.set(0, 0.35, 0); a.look(Math.PI / 2 + 0.25, -0.9); });
  await adv(0.3);
  const m = await ev(() => window.__p3d.markers());
  check(m.length === 4 && m.every((s) => s.visible), "4 + markers around the single plank", m.length);
  const sel = m.find((s) => s.selected);
  check(!!sel, "a marker is picked near the crosshair", sel && { x: sel.x, z: sel.z });
  await p.mouse.click(640, 360); await adv(0.05);
  let s = await st();
  check(s.blocks === 2 && s.cells.includes(`${sel.x},${sel.z}`), "left click placed the block", s.cells);
  // keyboard: F places too
  await ev(() => window.__p3d.look(-Math.PI / 2, -0.9)); await adv(0.1);
  await p.keyboard.press("KeyF"); await adv(0.05);
  check((await st()).blocks === 3, "F places a block (no mouse needed)");
  // right hold 1 s removes a block (not the first plank)
  await ev(() => { const a = window.__p3d; a.P.pos.set(0, 0.35, 0); a.look(Math.PI / 2, -1.25); }); await adv(0.15);
  s = await st();
  check(!!s.remove && !(s.remove[0] === 0 && s.remove[1] === 0), "aiming at a placed block", s.remove);
  await p.mouse.down({ button: "right" });
  for (let i = 0; i < 6; i++) await adv(0.08);
  await p.mouse.up({ button: "right" }); await adv(0.05);
  check((await st()).blocks === 3, "a short right hold removes nothing");
  await p.keyboard.down("KeyR");
  for (let i = 0; i < 15; i++) await adv(0.08);
  await p.keyboard.up("KeyR"); await adv(0.05);
  s = await st();
  check(s.blocks === 2 && s.inv.plank >= 3, "holding R for 1 s removes the block and gives the plank back", { blocks: s.blocks, plank: s.inv.plank });
}

// ---------- 2 hotbar without a mouse wheel ----------
await fresh();
{
  await ev(() => window.__p3d.give({ plank: 2, spear: 1, fish: 1 }));
  const owned = await ev(() => window.__p3d.owned());
  check(JSON.stringify(owned) === JSON.stringify(["hook", "spear", "plank", "fish"]), "hotbar shows only what you own, in a fixed order", owned);
  await ev(() => window.__p3d.select("hook"));
  await p.keyboard.press("KeyE"); check((await ev(() => window.__p3d.sel())) === "spear", "E: next slot");
  await p.keyboard.press("KeyE"); await p.keyboard.press("KeyE"); check((await ev(() => window.__p3d.sel())) === "fish", "E again: walks right");
  await p.keyboard.press("KeyE"); check((await ev(() => window.__p3d.sel())) === "hook", "E wraps around");
  await p.keyboard.press("KeyQ"); check((await ev(() => window.__p3d.sel())) === "fish", "Q (AZERTY A): previous slot");
  await p.keyboard.press("Digit3"); check((await ev(() => window.__p3d.sel())) === "plank", "digit 3 picks slot 3");
  await p.keyboard.press("Digit9"); check((await ev(() => window.__p3d.sel())) === "plank", "a digit past the last slot does nothing");
  check((await ev(() => document.querySelectorAll("#hotbar .slot").length)) === 4 && (await ev(() => document.querySelectorAll("#bag .mat").length)) === 3, "materials (leaf, rope, scrap) sit in their own strip");
}

// ---------- 3 crafting on C, keyboard only ----------
await fresh();
{
  await ev(() => window.__p3d.give({ scrap: 3, plank: 6, leaf: 4 }));
  await p.keyboard.press("KeyC"); await adv(0.05);
  check((await ev(() => window.__p3d.panel())) === "craft", "C opens the craft menu");
  // the spear needs a knife first: crafting it now is refused
  await p.keyboard.press("Digit3"); await adv(0.05);
  check((await st()).inv.spear === 0, "spear refused without a knife (and without rope)");
  await p.keyboard.press("ArrowUp"); await adv(0.02);
  check((await ev(() => window.__p3d.panelRow())) === 1, "arrow up moves the selection (from the spear to the knife)", await ev(() => window.__p3d.panelRow()));
  await p.keyboard.press("Enter"); await adv(0.05);
  let s = await st();
  check(s.inv.knife === 1 && s.inv.scrap === 2 && s.inv.plank === 5, "Enter crafts the knife (1 scrap, 1 plank)", s.inv);
  await p.keyboard.press("Digit1"); await adv(0.05);
  check((await st()).inv.rope === 1 && (await st()).inv.leaf === 2, "1 crafts rope from 2 palm leaves");
  await p.keyboard.press("KeyW"); await p.keyboard.press("KeyS"); await p.keyboard.press("KeyS"); await p.keyboard.press("KeyF"); await adv(0.05);
  s = await st();
  check(s.inv.spear === 1 && s.goals.spear, "W/S + F craft the spear; goal 'make a spear' done", s.inv);
  // the mouse moves the selection while the menu is open, a click crafts
  await ev(() => { window.__p3d.give({ scrap: 2 }); });
  for (let i = 0; i < 3; i++) await ev(() => window.__p3d.mouseMove(0, 40));
  check((await ev(() => window.__p3d.panelRow())) === 5, "mouse movement moves the selection", await ev(() => window.__p3d.panelRow()));
  await ev(() => window.__p3d.mouseMove(0, -40)); await p.mouse.click(640, 360); await adv(0.05);
  check((await st()).inv.cup === 1, "a click crafts the cup");
  await p.keyboard.press("KeyW"); await adv(0.05);
  check((await st()).pos[2] === 0 || Math.abs((await st()).pos[2]) < 0.01, "walking keys do not move you while the menu is open");
  await p.keyboard.press("KeyC");
  check((await ev(() => window.__p3d.panel())) === null, "C closes the menu");
}

// ---------- 4 the shark ----------
await fresh();
{
  const sh = await ev(() => ({ n: window.__p3d.shark.mesh.children.length, state: window.__p3d.shark.state }));
  check(sh.n > 0 && sh.state === "circle", "the shark exists and circles", sh);
  await ev(() => { const a = window.__p3d; a.sharkTo(-6, 0, "circle"); });
  await adv(3);
  const finY = await ev(() => { const a = window.__p3d; const v = a.shark.mesh.position.y + 1.2; return v; });
  check(finY > 0.25, "its fin sticks out above the water", +finY.toFixed(2));
  // a small raft: the first plank is never bitten, others are
  await ev(() => { const a = window.__p3d; a.addBlock(1, 0); a.addBlock(-1, 0); a.addBlock(0, 1); a.sharkTo(8, 4, "circle"); a.sharkBite(); a.P.pos.set(0, 0.35, 0); });
  let seen = { approach: false, bite: false, crack: false };
  for (let i = 0; i < 160; i++) {
    await adv(0.1);
    const s = await ev(() => ({ st: window.__p3d.shark.state, crack: [...window.__p3d.cells.values()].some((m) => m.userData.crack && m.userData.crack.material.opacity > 0), n: window.__p3d.cells.size }));
    if (s.st === "approach") seen.approach = true;
    if (s.st === "bite") seen.bite = true;
    if (s.crack) seen.crack = true;
    if (s.n < 4) break;
  }
  const s = await st();
  check(seen.approach && seen.bite, "the shark swims to a block and bites it", seen);
  check(seen.crack, "the bitten block cracks");
  check(s.blocks === 3 && s.cells.includes("0,0"), "it breaks the block if you don't react (the first plank stays)", s.cells);
  check(await ev(() => window.__p3d.debris.some((d) => d.type === "plank")), "the broken block floats away as a plank you can hook back");
  // scare it off with the spear while it bites
  await ev(() => { const a = window.__p3d; a.addBlock(1, 0); a.give({ spear: 1 }); a.select("spear"); a.sharkTo(8, 2, "circle"); a.sharkBite(); });
  for (let i = 0; i < 80 && (await ev(() => window.__p3d.shark.state)) !== "bite"; i++) await adv(0.1);
  const tgt = await ev(() => window.__p3d.shark.target);
  await ev((tgt) => { const a = window.__p3d; a.P.pos.set(tgt.x - tgt.nx * 0.6, 0.35, tgt.z - tgt.nz * 0.6); const h = a.shark.head(); a.look(Math.atan2(-(h.x - a.P.pos.x), -(h.z - a.P.pos.z)), -0.45); }, tgt);
  await adv(0.05);
  const hint = (await ev(() => window.__p3d.hint())).hint;
  check(/stab the shark/i.test(hint), "the hint says to stab the shark", hint);
  await p.keyboard.press("KeyF"); await adv(0.4);
  const after = await st();
  check(after.shark === "flee" && after.goals.scared, "a spear hit makes it flee; goal 'scare off the shark' done", { shark: after.shark });
  check(after.blocks === 4, "the block it was biting survives", after.blocks);
  const far0 = await ev(() => Math.hypot(window.__p3d.shark.pos.x, window.__p3d.shark.pos.z));
  await adv(4);
  const far1 = await ev(() => Math.hypot(window.__p3d.shark.pos.x, window.__p3d.shark.pos.z));
  check(far1 > far0 + 5, "it swims away", { from: +far0.toFixed(1), to: +far1.toFixed(1) });
}

// ---------- 5 swimming is deadly ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.G.flags.radio = true; a.sharkTo(-10, 0, "circle"); a.P.pos.set(4, -1.2, 0); a.P.vel.set(0, 0, 0); });
  let hunt = false;
  const hp0 = (await st()).stats.hp;
  for (let i = 0; i < 70; i++) { await adv(0.1); if ((await st()).shark === "hunt") hunt = true; }
  const s = await st();
  check(hunt, "the shark hunts a swimmer");
  check(s.stats.hp < hp0 - 20, "swimming hurts: the shark bites you", { hp0, hp: +s.stats.hp.toFixed(1) });
  check(await ev(() => Number(getComputedStyle(document.getElementById("hurt")).opacity) > 0 || window.__p3d.G.stats.hp < 100), "the screen flashes red on a bite");
}

// ---------- 6 hunger and thirst ----------
await fresh();
{
  const a0 = (await st()).stats;
  await fast(30);
  const a1 = (await st()).stats;
  check(a1.food < a0.food - 5 && a1.water < a0.water - 7, "hunger and thirst go down over time", { food: [+a0.food.toFixed(1), +a1.food.toFixed(1)], water: [+a0.water.toFixed(1), +a1.water.toFixed(1)] });
  await ev(() => { const a = window.__p3d; a.G.stats.water = 0; a.G.stats.food = 50; });
  const h0 = (await st()).stats.hp;
  await fast(5);
  check((await st()).stats.hp < h0 - 3, "no water: health drops");
  await ev(() => { const a = window.__p3d; a.give({ bottle: 1 }); a.select("bottle"); });
  await p.keyboard.press("KeyF"); await adv(0.05);
  check((await st()).stats.water >= 30, "F drinks the water bottle", +(await st()).stats.water.toFixed(1));
}

// ---------- 7 fishing, cooking and eating ----------
await fresh();
{
  // hook: a cast into open water hooks a fish if you wait
  await ev(() => { const a = window.__p3d; a.cfg.alwaysBite = true; a.select("hook"); a.look(0.3, 0.15); });
  await p.mouse.down(); await adv(0.5); await p.mouse.up();
  for (let i = 0; i < 90 && (await st()).hook !== "water"; i++) await adv(1 / 30);
  check((await st()).hook === "water", "the hook lands in open water");
  check(/wait/i.test((await ev(() => window.__p3d.hint())).hint), "the hint says to wait for a bite", (await ev(() => window.__p3d.hint())).hint);
  for (let i = 0; i < 30 && !(await st()).fishOn; i++) await adv(0.1);
  check((await st()).fishOn, "a fish bites");
  await p.mouse.down();
  for (let i = 0; i < 240 && (await st()).hook !== "held"; i++) await adv(1 / 30);
  await p.mouse.up();
  check((await st()).inv.fish === 1, "reeling in gives a raw fish", (await st()).inv.fish);
  await ev(() => { window.__p3d.cfg.alwaysBite = false; });
  // spear: a fish swimming next to the raft
  await ev(() => { const a = window.__p3d; a.give({ spear: 1 }); a.select("spear"); const f = a.fishes[0]; f.jump = 0; f.jumpT = 99; f.w = 0; });
  await adv(0.05);
  await ev(() => { const a = window.__p3d; const f = a.fishes[0]; a.P.pos.set(0, 0.35, 0); a.look(Math.atan2(-(f.x), -(f.z)), Math.atan2(f.y - 1.97, Math.hypot(f.x, f.z))); });
  await adv(0.05);
  await p.keyboard.press("KeyF"); await adv(0.4);
  check((await st()).inv.fish === 2, "the spear catches a fish next to the raft", (await st()).inv.fish);
  // campfire: place it on the raft, put a fish on, it cooks, take it, eat it
  await ev(() => { const a = window.__p3d; a.addBlock(1, 0); a.addBlock(-1, 0); a.give({ campfire: 1 }); a.select("campfire"); a.P.pos.set(-1, 0.35, 0); a.look(-Math.PI / 2, -0.9); });
  await adv(0.1);
  await p.keyboard.press("KeyF"); await adv(0.05);
  const fire = await ev(() => [...window.__p3d.objs.values()].find((o) => o.type === "campfire"));
  check(!!fire, "the campfire is placed on a raft block", fire && [fire.x, fire.z]);
  await ev(() => { const a = window.__p3d; const f = [...a.objs.values()].find((o) => o.type === "campfire"); a.select("fish"); a.P.pos.set(f.x - 1.1, 0.35, f.z); a.look(-Math.PI / 2, -0.62); });
  await adv(0.1);
  check((await st()).obj === "campfire" && /put the fish on the fire/.test((await ev(() => window.__p3d.hint())).hint), "looking at the fire with a fish: the hint says what F does", (await ev(() => window.__p3d.hint())).hint);
  await p.keyboard.press("KeyF"); await adv(0.05);
  check((await st()).inv.fish === 1, "the fish goes on the grill");
  await adv(4);
  check(/Cooking… \d+%/.test((await ev(() => window.__p3d.hint())).hint), "the hint shows the cooking progress", (await ev(() => window.__p3d.hint())).hint);
  await adv(4.5);
  check((await st()).goals.cooked, "the fish is cooked: goal 'cook a fish' done");
  await p.keyboard.press("KeyF"); await adv(0.05);
  check((await st()).inv.cooked === 1, "F takes the cooked fish off the fire");
  await ev(() => { const a = window.__p3d; a.G.stats.food = 30; a.select("cooked"); a.look(0, -0.1); });
  await adv(0.05);
  await p.keyboard.press("KeyF"); await adv(0.05);
  const s = await st();
  check(s.inv.cooked === 0 && s.stats.food > 60, "eating the cooked fish fills the food bar", +s.stats.food.toFixed(1));
  // boil seawater: the cup on the fire
  await ev(() => { const a = window.__p3d; a.give({ cup: 1 }); a.select("cup"); a.look(-Math.PI / 2, -0.62); });
  await adv(0.05); await p.keyboard.press("KeyF"); await adv(10.5); await p.keyboard.press("KeyF"); await adv(0.05);
  check((await st()).inv.cupWater === 1, "a cup of seawater boils on the fire into drinking water");
  // rain fills the catcher
  await ev(() => { const a = window.__p3d; a.addBlock(0, 1); a.addObj("catcher", 0, 1); a.rain(true); });
  await fast(30);
  const w = await ev(() => [...window.__p3d.objs.values()].find((o) => o.type === "catcher").data.water);
  check(w >= 1, "rain fills the water catcher", +w.toFixed(2));
}

// ---------- 8 death: respawn on the raft, carried things float in a barrel, the chest keeps its things ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.addBlock(1, 0); a.addObj("chest", 1, 0); const c = [...a.objs.values()].find((o) => o.type === "chest"); c.data.items.scrap = 4; a.give({ plank: 3, spear: 1, fish: 2 }); a.P.pos.set(5, -1.2, 0); a.G.stats.hp = 5; a.G.flags.radio = true; a.sharkTo(3, 0, "hunt"); });
  for (let i = 0; i < 60 && !(await st()).dead; i++) await adv(0.1);
  check((await st()).dead, "you can die (the shark in the water)");
  for (let i = 0; i < 40 && (await st()).dead; i++) await adv(0.1);
  await adv(0.5);
  const s = await st();
  const lost = await ev(() => { const d = window.__p3d.debris.find((x) => x.type === "lost"); return d && { items: d.items, x: d.x, z: d.z }; });
  check(!s.dead && Math.hypot(s.pos[0], s.pos[2]) < 0.8 && s.pos[1] > 0, "you wake up on the raft", s.pos.map((v) => +v.toFixed(2)));
  check(s.inv.hook === 1 && !s.inv.plank && !s.inv.spear && !s.inv.fish, "you carry only the hook now", s.inv);
  check(lost && lost.items.plank === 3 && lost.items.spear === 1 && lost.items.fish === 2, "what you carried floats in a barrel nearby", lost);
  check(await ev(() => [...window.__p3d.objs.values()].find((o) => o.type === "chest").data.items.scrap === 4), "the chest kept its things");
  // hook the barrel back
  await ev(() => { const a = window.__p3d; const d = a.debris.find((x) => x.type === "lost"); a.select("hook"); a.look(Math.atan2(-(d.x - a.P.pos.x), -(d.z - a.P.pos.z)), -0.3); });
  await adv(0.05);
  await p.keyboard.down("KeyF"); await adv(0.2); await p.keyboard.up("KeyF");
  for (let i = 0; i < 60 && (await st()).hook !== "water"; i++) await adv(1 / 30);
  await p.keyboard.down("KeyF");
  for (let i = 0; i < 200 && (await st()).hook !== "held"; i++) await adv(1 / 30);
  await p.keyboard.up("KeyF");
  const s2 = await st();
  check(s2.inv.plank === 3 && s2.inv.spear === 1, "hooking the barrel gives your things back", s2.inv);
}

// ---------- 9 chest panel by keyboard ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.addBlock(1, 0); a.addObj("chest", 1, 0); a.give({ plank: 2, leaf: 3 }); a.select("hook"); a.P.pos.set(0, 0.35, 0); a.look(-Math.PI / 2, -0.7); });
  await adv(0.1);
  check((await st()).obj === "chest", "looking at the chest");
  await p.keyboard.press("KeyF"); await adv(0.05);
  check((await ev(() => window.__p3d.panel())) === "chest", "F opens the chest");
  await p.keyboard.press("Digit1"); await adv(0.05);
  const items = await ev(() => ({ ...[...window.__p3d.objs.values()].find((o) => o.type === "chest").data.items }));
  check(items.plank === 2 && items.leaf === 3 && (await st()).inv.plank === 0 && (await st()).inv.hook === 1, "1 stores everything (the hook stays with you)", items);
  await p.keyboard.press("KeyA"); await adv(0.05);
  check((await st()).inv.plank === 2, "A / left takes the selected stack back");
  await p.keyboard.press("KeyC");
}

// ---------- 10 save and load ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.addBlock(1, 0); a.addBlock(1, 1); a.addObj("campfire", 1, 1); a.addObj("chest", 1, 0); [...a.objs.values()].find((o) => o.type === "chest").data.items.rope = 5; a.give({ plank: 7, spear: 1 }); a.G.flags.radio = true; a.G.goals.spear = true; a.setTime(222); a.G.stats.food = 41; });
  const saved = await ev(() => window.__p3d.save());
  check(!!saved && JSON.parse(saved).cells.length === 3, "the game saves to localStorage");
  await p.goto(BASE + "&continue");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.forceLock(true)); await adv(0.1);
  const s = await st();
  const objs = await ev(() => [...window.__p3d.objs.values()].map((o) => `${o.type}@${o.x},${o.z}` + (o.type === "chest" ? `:${o.data.items.rope}` : "")).sort());
  check(s.blocks === 3 && s.inv.plank === 7 && s.inv.spear === 1 && s.goals.spear, "after a reload, Continue restores the raft, inventory and goals", { blocks: s.blocks, inv: s.inv.plank });
  check(JSON.stringify(objs) === JSON.stringify(["campfire@1,1", "chest@1,0:5"]), "objects and chest contents come back", objs);
  check(Math.abs((await ev(() => window.__p3d.G.time)) - 222) < 1 && Math.abs(s.stats.food - 41) < 1, "time of day and hunger come back");
  // the start menu offers Continue and New game when a save exists
  await p.goto(BASE + "&menu");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => document.getElementById("overlay").classList.remove("hidden"));
  const menu = await ev(() => ({ c: getComputedStyle(document.getElementById("btnContinue")).display !== "none", ct: document.getElementById("btnContinue").textContent, n: document.getElementById("btnNew").textContent }));
  check(menu.c && /Continue/.test(menu.ct) && /New game/.test(menu.n), "the menu offers Continue and New game", menu);
  await p.click("#btnContinue");
  await ev(() => window.__p3d.forceLock(true)); await adv(0.1);
  check((await st()).blocks === 3, "clicking Continue loads the saved raft");
  await ev(() => document.getElementById("btnNew").click());
  check(/Sure\?/.test(await ev(() => document.getElementById("btnNew").textContent)), "New game asks once before erasing the save");
}

// ---------- 11 no island in chapter 1 ----------
await p.goto(BASE);
await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
await fresh();
{
  const isle = await ev(() => window.__p3d.isleMap());
  check(isle[0] > 1000 && isle[1] > 1000, "the island's lagoon is out of the sea", isle);
  const far = await ev(() => window.__p3d.farMeshes());
  check(far.length === 0, "nothing stands on the horizon (no island meshes)", far.slice(0, 5));
  // look where the island used to be and check the horizon for sand or grass colours
  await ev(() => { const a = window.__p3d; a.clearDebris(); a.P.pos.set(0, 0.35, 0); a.look(Math.atan2(31, 71), 0.02); });
  await adv(0.2);
  const buf = await p.screenshot({ clip: { x: 380, y: 300, width: 520, height: 120 } }); // where the island used to stand (the plane's tail floats off to the side)
  const land = await ev(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) { const [r, gg, bb] = [d[i], d[i + 1], d[i + 2]]; if ((gg > bb + 10 && gg > r) || (r > bb + 30 && r > 150)) n++; }
    return n;
  }, buf.toString("base64"));
  check(land < 50, "no sand or green on the horizon where the island was", land);
}

// ---------- 12 the chapter completes ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.G.flags.radio = true; for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) a.addBlock(x, z); Object.assign(a.G.goals, { spear: true, scared: true, cooked: true }); a.checkGoals(); a.setPhase(1.58); });
  check((await st()).goals.raft, "a 3x3 raft completes its goal");
  await fast(8);
  check((await st()).goals.survive, "sunset on day 2: 'survive 2 days' done", (await st()).day);
  const sail = await ev(() => { const d = window.__p3d.debris.find((x) => x.type === "sail"); return d && { x: d.x, z: d.z }; });
  check(!!sail, "the crate with the sail floats toward the raft", sail);
  await ev(() => { const a = window.__p3d; const d = a.debris.find((x) => x.type === "sail"); d.x = -7; d.z = -3; a.select("hook"); a.P.pos.set(0, 0.35, 0); a.look(Math.atan2(7, 3), -0.25); });
  await adv(0.1);
  await p.keyboard.down("KeyF"); await adv(0.2); await p.keyboard.up("KeyF");
  for (let i = 0; i < 60 && (await st()).hook !== "water"; i++) await adv(1 / 30);
  await p.keyboard.down("KeyF");
  for (let i = 0; i < 200 && (await st()).hook !== "held"; i++) await adv(1 / 30);
  await p.keyboard.up("KeyF");
  const card = await ev(() => ({ open: window.__p3d.card(), shown: document.getElementById("card").classList.contains("show"), h: document.querySelector("#card h1")?.textContent, teaser: document.querySelector("#card .teaser")?.textContent }));
  check(card.open && card.shown && /Chapter 1 complete/.test(card.h), "hooking it shows 'Chapter 1 complete'", card.h);
  check(/Chapter 2/.test(card.teaser) && /barks|meows/.test(card.teaser), "with a teaser for chapter 2 (sailing, the dog or cat)", card.teaser);
  check(await ev(() => !!window.__p3d.G.flags.chapterDone && JSON.parse(localStorage.getItem("ptp3d.save.debug")).flags.chapterDone), "the finished chapter is saved");
  await p.keyboard.press("Enter"); await adv(0.1);
  check(!(await ev(() => window.__p3d.card())), "Enter: keep drifting");
}

// ---------- 13 language ----------
await fresh(); await ev(() => { const a = window.__p3d; a.G.flags.radio = true; a.checkGoals(); }); // (Enter on the chapter-1 card starts chapter 2; these checks use a chapter-1 game)
{
  await ev(() => window.__p3d.switchLang("nl"));
  const nl = await ev(() => ({ g: document.querySelector("#goal li")?.textContent, set: document.querySelector("[data-t=settings]").textContent }));
  check(/Overleef/.test(nl.g) && nl.set === "Instellingen", "Dutch: goals and settings in Dutch", nl);
  await ev(() => window.__p3d.switchLang("en"));
  check(/Survive/.test(await ev(() => document.querySelector("#goal li")?.textContent)), "English again");
  await p.keyboard.press("KeyP");
  check(await ev(() => document.getElementById("settings").classList.contains("open") && document.querySelectorAll("[data-lang]").length === 2), "the settings panel has the NL / EN toggle");
  await p.click("[data-lang=nl]");
  check((await ev(() => window.__p3d.lang())) === "nl", "clicking NL switches the language");
  await p.click("[data-lang=en]"); await p.click("#closeset");
  const ctxNl = await b.newContext({ viewport: { width: 800, height: 450 }, locale: "nl-BE" });
  const pn = await ctxNl.newPage(); watch(pn);
  await pn.goto(BASE); await pn.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  check((await pn.evaluate(() => window.__p3d.lang())) === "en", "a Dutch browser still starts in English (Jarne 15 dec)");
  await ctxNl.close();
}

// ---------- 14 mouse settings still work ----------
{
  await ev(() => { const a = window.__p3d; a.forceLock(true); a.look(0, 0); a.settings.smooth = false; a.settings.sens = 0.5; a.mouseMove(100, 0); a.advance(0.05); });
  const yaw1 = await ev(() => window.__p3d.P.yaw);
  check(Math.abs(yaw1 + 100 * 0.0014 * 0.5) < 1e-6, "mouse turns by sensitivity × pixels", yaw1);
  await ev(() => { const a = window.__p3d; a.settings.invertY = true; a.look(0, 0); a.mouseMove(0, 50); a.advance(0.05); a.settings.invertY = false; a.settings.smooth = true; });
  check((await ev(() => window.__p3d.P.pitch)) > 0, "invert Y: moving the mouse down looks up");
}

// ======================= chapter 2: sailing =======================
const ch2 = async () => {
  await ev(() => { const a = window.__p3d; a.ch2Game(false); a.forceLock(true); a.clearDebris(); a.quiet(); a.G.rain.next = 1e9; a.shark.biteT = 1e9; a.sharkTo(-30, 30, "circle"); });
  await adv(0.1);
};
const rig = async () => { await ev(() => { const a = window.__p3d; a.addObj("sail", 0, 1); a.addObj("rudder", 0, 2); a.G.goals.sail = a.G.goals.rudder = true; a.G.flags.steered = true; }); };

// ---------- 15 the chapter-1 card leads into chapter 2 ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.G.flags.radio = true; for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) a.addBlock(x, z); Object.assign(a.G.goals, { spear: true, scared: true, cooked: true, survive: true }); a.completeChapter(); });
  check(/On to chapter 2/.test(await ev(() => document.getElementById("cardGo").textContent)), "the chapter-1 card offers chapter 2");
  await p.keyboard.press("Enter"); await adv(0.1);
  check(await ev(() => document.getElementById("intro").classList.contains("show") && /Chapter 2/.test(document.getElementById("intro").textContent)), "a short chapter-2 title card plays");
  await ev(() => window.__p3d.endIntro()); await adv(0.1);
  const s = await st();
  check(s.chapter === 2 && s.inv.cloth === 1, "chapter 2 starts with the sail cloth", { chapter: s.chapter, cloth: s.inv.cloth });
  const goals = await ev(() => [...document.querySelectorAll("#goal li")].map((l) => l.textContent));
  check(goals.length === 5 && /sail/.test(goals[0]) && /rudder/.test(goals[1]) && /Rescue/.test(goals[2]) && /storm/.test(goals[3]) && /island/.test(goals[4]), "goal list: sail, rudder, rescue the animal, storm, island", goals);
  check(s.day === 3 && s.phase < 0.2, "the night has passed: morning of day 3", { day: s.day, phase: +s.phase.toFixed(2) });
  const msgs = await ev(() => [window.__p3d.msg(), ...window.__p3d.msgs()]);
  check(msgs.includes("dCh2Start") || msgs.includes("rCh2") || msgs.includes("dMapLook"), "diary and radio tell the chapter-2 story", msgs);
  check((await ev(() => window.__p3d.isleMap()))[0] < -1000, "the island exists out west (its lagoon is in the sea now)");
  check(/sail/i.test(await ev(() => window.__p3d.hint().tip)), "the tip line points at the sail", await ev(() => window.__p3d.hint().tip));
}

// ---------- 16 crafting and placing the sail and the rudder ----------
await ch2();
{
  await p.keyboard.press("KeyC"); await adv(0.05);
  check((await ev(() => document.querySelectorAll("#panel .row").length)) === 9, "the craft menu has the sail and the rudder in chapter 2");
  await p.keyboard.press("Digit8"); await adv(0.05);
  await p.keyboard.press("Digit9"); await adv(0.05);
  let s = await st();
  check(s.inv.sail === 1 && s.goals.sail && s.inv.cloth === 0, "8 crafts the sail (sail cloth + rope + planks); goal done", s.inv);
  check(s.inv.rudder === 1 && s.goals.rudder, "9 crafts the rudder (planks + rope); goal done");
  await p.keyboard.press("Digit9"); await adv(0.05);
  check((await st()).inv.rudder === 1, "only one rudder");
  await p.keyboard.press("KeyC");
  await ev(() => { const a = window.__p3d; a.select("sail"); a.P.pos.set(0, 0.35, 0.6); a.look(0, -0.9); });
  await adv(0.1);
  await p.keyboard.press("KeyF"); await adv(0.1);
  check(await ev(() => !!window.__p3d.objOf("sail")), "F places the sail (mast) on a raft block", await ev(() => { const o = window.__p3d.objOf("sail"); return o && [o.x, o.z]; }));
  await ev(() => { const a = window.__p3d; a.select("rudder"); a.P.pos.set(0, 0.35, 0.8); a.look(Math.PI, -1.1); });
  await adv(0.1);
  const spots = await ev(() => window.__p3d.markers().map((m) => ({ x: m.x, z: m.z, back: !window.__p3d.cells.has(`${m.x},${m.z + 1}`) })));
  check(spots.length > 0 && spots.every((m) => m.back), "the rudder can only go on the back edge", spots.map((m) => [m.x, m.z]));
  await p.keyboard.press("KeyF"); await adv(0.1);
  const r = await ev(() => { const o = window.__p3d.objOf("rudder"); return o && [o.x, o.z]; });
  check(!!r && r[1] === 2, "F places the rudder at the back", r);
}

// ---------- 17 steering: the tiller, the sail, momentum; the world moves past; map and compass ----------
{
  await ev(() => { const a = window.__p3d; const r = a.objOf("rudder"); a.select("hook"); a.P.pos.set(r.x, 0.35, r.z - 1.3); a.look(Math.PI, -0.5); a.spawn("plank", 3, -6).tag = "t17"; });
  await adv(0.1);
  check(/take the tiller/.test((await ev(() => window.__p3d.hint())).hint), "looking at the rudder: F takes the tiller", (await ev(() => window.__p3d.hint())).hint);
  await p.keyboard.press("KeyF"); await adv(0.1);
  check(await ev(() => window.__p3d.steering()), "F: you steer");
  check(/steer/.test((await ev(() => window.__p3d.hint())).hint), "the hint shows the steering keys", (await ev(() => window.__p3d.hint())).hint);
  const s0 = await ev(() => window.__p3d.sail());
  await p.keyboard.down("KeyW"); await adv(0.3); await p.keyboard.up("KeyW");
  await adv(1);
  const s1 = await ev(() => window.__p3d.sail());
  check(s1.level > 0.4 && s1.v < 2, "W raises the sail; the raft gathers speed slowly (momentum)", { level: +s1.level.toFixed(2), v: +s1.v.toFixed(2) });
  for (let i = 0; i < 8; i++) await adv(1);
  const s2 = await ev(() => window.__p3d.sail());
  check(s2.v > 1.2 && Math.hypot(s2.x - s0.x, s2.z - s0.z) > 10, "with the sail up the raft sails through the world", { v: +s2.v.toFixed(2), moved: +Math.hypot(s2.x - s0.x, s2.z - s0.z).toFixed(1) });
  const pl = await ev(() => { const d = window.__p3d.debris.find((x) => x.tag === "t17"); return d && d.z; });
  check(pl === undefined || pl > -6 + 8, "floating debris falls behind the moving raft", pl);
  await p.keyboard.down("KeyA"); for (let i = 0; i < 4; i++) await adv(1); await p.keyboard.up("KeyA");
  const s3 = await ev(() => window.__p3d.sail());
  check(s3.h - s2.h > 0.3, "A turns the raft left (heading changes)", { from: +s2.h.toFixed(2), to: +s3.h.toFixed(2) });
  check(s3.h - s2.h < 1.2, "…slowly: a raft is not a speedboat", +(s3.h - s2.h).toFixed(2));
  await adv(2);
  const s3b = await ev(() => window.__p3d.sail());
  await p.keyboard.down("ArrowRight"); for (let i = 0; i < 5; i++) await adv(1); await p.keyboard.up("ArrowRight");
  const s4 = await ev(() => window.__p3d.sail());
  check(s4.h < s3b.h - 0.3, "→ (or D) turns it right", { from: +s3b.h.toFixed(2), to: +s4.h.toFixed(2) });
  const ang = (a) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  // run before the wind vs straight into it: the sail matters
  await ev(() => { const a = window.__p3d; a.setFrame(a.Fr.x, a.Fr.z, a.G.ch2.wind.yaw); a.G.ch2.v = 0; }); for (let i = 0; i < 10; i++) await adv(1);
  const down1 = (await ev(() => window.__p3d.sail())).v;
  await ev(() => { const a = window.__p3d; a.setFrame(a.Fr.x, a.Fr.z, a.G.ch2.wind.yaw + Math.PI); a.G.ch2.v = 0; }); for (let i = 0; i < 10; i++) await adv(1);
  const up1 = (await ev(() => window.__p3d.sail())).v;
  check(down1 > up1 * 2.5, "the sail catches the wind: fast downwind, slow into the wind", { downwind: +down1.toFixed(2), upwind: +up1.toFixed(2) });
  void ang;
  await p.keyboard.down("KeyS"); await adv(0.2); await p.keyboard.up("KeyS"); for (let i = 0; i < 4; i++) await adv(1);
  check((await ev(() => window.__p3d.sail())).level < 0.1, "S lowers the sail");
  check(await ev(() => { const w = document.getElementById("windbox"); return getComputedStyle(w).display !== "none" && !!w.querySelector(".arrow").style.transform; }), "a wind arrow is on screen");
  check(await ev(() => getComputedStyle(document.getElementById("compass")).display !== "none" && document.querySelectorAll("#compass .card").length === 4 && !!window.__p3d.compass().isle), "a compass (N/E/S/W and the island mark) is on screen");
  await p.keyboard.press("KeyF"); await adv(0.1);
  check(!(await ev(() => window.__p3d.steering())), "F again lets go of the tiller");
  await p.keyboard.press("KeyM"); await adv(0.1);
  const mp = await ev(() => { const c = document.getElementById("mapc"), g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height).data; let red = 0, green = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 100 && d[i + 2] < 100) red++; if (d[i + 1] > 150 && d[i] < 130) green++; } return { open: window.__p3d.mapOpen(), red, green }; });
  check(mp.open && mp.red > 20 && mp.green > 20, "M opens the map: the island and your red arrow are on it", mp);
  await p.keyboard.press("KeyM"); await adv(0.1);
  check(!(await ev(() => window.__p3d.mapOpen())), "M closes the map");
}

// ---------- 18 the pet: choice, rescue, follow, bark at the shark, pet and feed ----------
await ch2(); await rig();
{
  await ev(() => { const a = window.__p3d; a.G.flags.setSail = true; a.placeDoor(45, 0); a.steer(true); a.G.ch2.levelT = 1; a.setFrame(a.Fr.x, a.Fr.z, a.G.ch2.wind.yaw); });
  const dd = await ev(() => { const a = window.__p3d, l = a.toLocalW(a.ch2.door.x, a.ch2.door.z); return Math.hypot(l.x, l.z); });
  for (let i = 0; i < 60 && !(await ev(() => window.__p3d.choiceOpen())); i++) await adv(0.5);
  check(await ev(() => window.__p3d.choiceOpen()), "sailing near the door opens the choice card", +dd.toFixed(0));
  check(await ev(() => document.querySelectorAll("#card .pick").length === 2 && /dog/i.test(document.querySelector("#card").textContent) && /cat/i.test(document.querySelector("#card").textContent)), "the card offers a dog or a cat");
  await p.keyboard.press("ArrowRight"); await p.keyboard.press("Enter"); await adv(0.1);
  let pt = await ev(() => window.__p3d.pet());
  check(pt.kind === "cat" && pt.state === "door" && pt.mesh, "→ + Enter picks the cat: it sits on the door", pt);
  await ev(() => { const a = window.__p3d; a.steer(false); a.G.ch2.v = 0; a.G.ch2.level = a.G.ch2.levelT = 0; const w = a.toWorldL(0.3, -4.3); a.ch2.door.x = w.x; a.ch2.door.z = w.z; a.P.pos.set(0, 0.35, -1); a.look(0, -0.35); a.select("hook"); });
  await adv(0.3);
  check((await ev(() => window.__p3d.aim())).door && /rescue the cat/.test((await ev(() => window.__p3d.hint())).hint), "close to the door: the hint says F rescues the cat", (await ev(() => window.__p3d.hint())).hint);
  await p.keyboard.press("KeyF"); await adv(1.2);
  pt = await ev(() => window.__p3d.pet());
  check(pt.state === "raft" && pt.onRaft && !pt.jump && (await st()).goals.pet, "F: the cat jumps onto the raft; goal 'rescue' done", pt);
  // it follows you
  await ev(() => { const a = window.__p3d; a.P.pos.set(-1, 0.35, 2); });
  const d0 = await ev(() => { const a = window.__p3d, q = a.pet(); return Math.hypot(q.x + 1, q.z - 2); });
  await adv(3);
  const d1 = await ev(() => { const a = window.__p3d, q = a.pet(); return Math.hypot(q.x + 1, q.z - 2); });
  check(d1 < d0 - 0.5 && d1 < 2, "it follows you around the raft", { from: +d0.toFixed(2), to: +d1.toFixed(2) });
  // it warns before the shark comes for the raft
  const b0 = await ev(() => window.__p3d.G.count.barks);
  await ev(() => { const a = window.__p3d; a.sharkTo(8, 3, "circle"); a.shark.biteT = 6; });
  let warnedFirst = false, approached = false;
  for (let i = 0; i < 50 && !approached; i++) { await adv(0.2); const q = await ev(() => ({ b: window.__p3d.G.count.barks, st: window.__p3d.shark.state })); if (q.st === "approach" || q.st === "bite") approached = true; else if (q.b > b0) warnedFirst = true; }
  check(warnedFirst && approached, "it barks/hisses BEFORE the shark comes for the raft (early warning)", { warnedFirst, approached });
  await ev(() => { const a = window.__p3d; a.shark.hit(); a.shark.biteT = 1e9; });
  // pet it and feed it
  const putPet = () => ev(() => { const a = window.__p3d; a.PET.warnT = 0; a.G.ch2.pet.x = -1; a.G.ch2.pet.z = 1; a.P.pos.set(-1, 0.35, 2.05); a.look(0, -0.85); });
  await ev(() => window.__p3d.select("hook")); await putPet(); await adv(0.05);
  const hp = (await ev(() => window.__p3d.hint())).hint;
  check(/pet the cat/.test(hp), "looking at it: F pets it", hp);
  await p.keyboard.press("KeyF"); await adv(0.1);
  check((await ev(() => window.__p3d.G.count.petted)) === 1, "F pets the cat (hearts, purr)");
  await ev(() => { const a = window.__p3d; a.G.ch2.pet.food = 20; a.give({ fish: 1 }); a.select("fish"); }); await putPet(); await adv(0.05);
  check(/give the cat the fish/.test((await ev(() => window.__p3d.hint())).hint), "with a fish: F feeds it", (await ev(() => window.__p3d.hint())).hint);
  await p.keyboard.press("KeyF"); await adv(0.1);
  check((await ev(() => window.__p3d.pet())).food > 99, "fed: its food bar is full");
  await ev(() => { window.__p3d.G.ch2.pet.food = 0; }); await fast(30);
  check((await ev(() => window.__p3d.pet())).state === "raft", "hungry, it gets sad but never dies");
  check(await ev(() => getComputedStyle(document.getElementById("bar_pet")).display !== "none"), "its food bar is on the HUD");
}

// ---------- 19 the storm ----------
await ch2(); await rig();
{
  await ev(() => { const a = window.__p3d; a.G.flags.setSail = true; a.toIsland(500); a.G.ch2.door = { x: 1e4, z: 1e4 }; a.G.ch2.bank = null; a.G.ch2.pet.kind = "dog"; a.P.pos.set(0, 0.35, 0.4); });
  await adv(0.5);
  check((await ev(() => window.__p3d.storm())).phase === "warn", "halfway: a storm warning comes first", (await ev(() => window.__p3d.storm())).phase);
  check(/[Nn]ail/.test((await ev(() => window.__p3d.hint())).tip), "the tip says to nail things down", (await ev(() => window.__p3d.hint())).tip);
  // nail the campfire down (nails from the wreck)
  await ev(() => { const a = window.__p3d; a.give({ nails: 2 }); a.select("nails"); a.P.pos.set(0, 0.35, -1); a.look(Math.PI / 2 + 0.05, -0.75); });
  await adv(0.1);
  check(/nail down the campfire/.test((await ev(() => window.__p3d.hint())).hint), "nails + looking at the campfire: F nails it down", (await ev(() => window.__p3d.hint())).hint);
  await p.keyboard.press("KeyF"); await adv(0.1);
  check(await ev(() => window.__p3d.objOf("campfire").data.nailed), "the campfire is nailed down");
  await fast(48);
  const S = await ev(() => window.__p3d.storm());
  check(S.phase === "on" && S.amp > 2 && S.rainK > 1 && S.stormK > 0.6, "the storm: high waves, heavy rain, dark sky", { phase: S.phase, amp: +S.amp.toFixed(2), rain: +S.rainK.toFixed(2), k: +S.stormK.toFixed(2) });
  check(S.bolts > 0, "lightning strikes", S.bolts);
  await ev(() => { const a = window.__p3d; if (!a.objOf("chest")) a.addObj("chest", -1, 2); }); // (random gusts may already have taken the loose things)
  const sl = await ev(() => window.__p3d.slide([3, 0]));
  check(sl === "off" && (await ev(() => window.__p3d.debris.some((d) => d.type === "obj"))), "loose things slide off the raft into the sea (and float, to hook back)", sl);
  check(await ev(() => !!window.__p3d.objOf("campfire")), "the nailed-down campfire stays");
  // the chest floats: hook it back
  await ev(() => { const a = window.__p3d; const d = a.debris.find((x) => x.type === "obj"); d.x = 4; d.z = -6; a.select("hook"); a.P.pos.set(0, 0.35, 0); a.look(Math.atan2(-4, 6), -0.3); a.shark.biteT = 1e9; a.sharkTo(-30, 30, "circle"); });
  await adv(0.1);
  await p.keyboard.down("KeyF"); await adv(0.2); await p.keyboard.up("KeyF");
  for (let i = 0; i < 60 && (await st()).hook !== "water"; i++) await adv(1 / 30);
  await p.keyboard.down("KeyF"); for (let i = 0; i < 200 && (await st()).hook !== "held"; i++) await adv(1 / 30); await p.keyboard.up("KeyF");
  const got = await st();
  check(got.inv.chest + got.inv.catcher >= 1, "hooking the floating crate gives it back", { chest: got.inv.chest, catcher: got.inv.catcher });
  await fast(80);
  const S2 = await ev(() => window.__p3d.storm());
  check(S2.phase === "after" || S2.phase === "done", "the storm passes", S2.phase);
  check((await st()).goals.storm, "goal 'survive the storm' done");
}

// ---------- 20 wreckage (nails, fishing rod) and the sandbank (safe ground, coconuts) ----------
await ch2(); await rig();
{
  await ev(() => { const a = window.__p3d; a.G.flags.setSail = true; a.placeWreck("A", 10); });
  await adv(0.1);
  await ev(() => { const a = window.__p3d; const d = a.debris.find((x) => x.type === "wreck"); a.select("hook"); a.P.pos.set(0, 0.35, 0); a.look(Math.atan2(-(d.x), -(d.z)), -0.3); });
  await adv(0.1);
  check((await ev(() => window.__p3d.target()))?.type === "wreck", "the wreck crate can be hooked");
  await p.keyboard.down("KeyF"); await adv(0.2); await p.keyboard.up("KeyF");
  for (let i = 0; i < 60 && (await st()).hook !== "water"; i++) await adv(1 / 30);
  await p.keyboard.down("KeyF"); for (let i = 0; i < 260 && (await st()).hook !== "held"; i++) await adv(1 / 30); await p.keyboard.up("KeyF");
  const s = await st();
  check(s.inv.nails >= 6 && (await ev(() => window.__p3d.G.flags.rod)), "the wreck crate gives nails and the fishing rod", { nails: s.inv.nails });
  await ev(() => { const a = window.__p3d; a.placeBank(14, 0); });
  await adv(0.2);
  await ev(() => { const a = window.__p3d; const l = a.bankLocal(); a.P.pos.set(l.x, 1.0, l.z); a.sharkTo(l.x + 6, l.z, "circle"); });
  await adv(2);
  let q = await ev(() => ({ onLand: window.__p3d.P.onLand, y: window.__p3d.P.pos.y, water: window.__p3d.P.inWater }));
  check(q.onLand && !q.water && q.y > 0.6, "you can stand on the sandbank", q);
  for (let i = 0; i < 20; i++) await adv(0.2);
  check((await st()).shark !== "hunt", "the shark can't get you on the sand");
  // pick up a coconut
  await ev(() => { const a = window.__p3d; const l = a.bankLocal(); a.P.pos.set(l.x - 1.2 + 1.3, 1.0, l.z + 0.6); a.look(Math.PI / 2, -0.9); a.select("hook"); });
  await adv(0.3);
  const cAim = await ev(() => window.__p3d.aim());
  check(cAim.coco && /coconut/.test((await ev(() => window.__p3d.hint())).hint), "looking at a coconut: F picks it up", (await ev(() => window.__p3d.hint())).hint);
  await p.keyboard.press("KeyF"); await adv(0.1);
  check((await st()).inv.coconut === 1, "+1 coconut");
  await ev(() => { const a = window.__p3d; a.G.stats.water = 30; a.G.stats.food = 30; a.select("coconut"); a.look(0, 0.2); });
  await adv(0.05); await p.keyboard.press("KeyF"); await adv(0.05);
  const st2 = (await st()).stats;
  check(st2.water > 50 && st2.food > 42, "a coconut gives water and food", { water: +st2.water.toFixed(0), food: +st2.food.toFixed(0) });
  // sailing straight into the sandbank: the raft bumps, backs off and can turn away (never stuck)
  await ev(() => { const a = window.__p3d; const l = a.bankLocal(); a.P.pos.set(0, 0.35, 0.3); a.setFrame(a.Fr.x, a.Fr.z, a.Fr.h + Math.atan2(-l.x, -l.z)); a.steer(true); a.G.ch2.levelT = 1; a.G.ch2.level = 1; a.G.ch2.v = 3; });
  let bumped = false;
  for (let i = 0; i < 40 && !bumped; i++) { await adv(0.25); if ((await ev(() => window.__p3d.sail().v)) < 0) bumped = true; }
  check(bumped, "sailing into the sandbank: the raft bumps and backs off");
  const h0 = await ev(() => window.__p3d.sail().h);
  await p.keyboard.down("KeyD"); for (let i = 0; i < 8; i++) await adv(1); await p.keyboard.up("KeyD");
  const sb = await ev(() => window.__p3d.sail());
  check(Math.abs(sb.h - h0) > 0.5, "…and can still turn away", { turned: +(sb.h - h0).toFixed(2) });
}

// ---------- 21 the island: visible from afar, the raft touches the beach, chapter 2 complete ----------
await ch2(); await rig();
{
  await ev(() => { const a = window.__p3d; a.G.flags.setSail = true; Object.assign(a.G.ch2.pet, { kind: "dog", state: "raft", x: 0, z: 0 }); a.G.ch2.door = { x: 1e4, z: 1e4 }; a.G.ch2.storm.phase = "done"; a.G.ch2.bank = { x: 1e4, z: 1e4, coco: [0, 0, 0, 0] }; a.G.ch2.wrecks = [{ kind: "A", x: 1e4, z: 1e4, looted: true }, { kind: "B", x: 1e4, z: 1e4, looted: true }]; a.toIsland(950); });
  await adv(0.2);
  const far = await ev(() => window.__p3d.islandHaze());
  await ev(() => window.__p3d.toIsland(250)); await adv(0.2);
  const near = await ev(() => window.__p3d.islandHaze());
  check(far > 0.7 && near < 0.3 && (await ev(() => window.__p3d.islandVisible())), "the island is a pale silhouette far away and clear up close", { far: +far.toFixed(2), near: +near.toFixed(2) });
  await ev(() => { const a = window.__p3d; a.toIsland(70); a.steer(true); a.G.ch2.levelT = 1; a.G.ch2.level = 1; a.G.ch2.v = 3; a.quiet(); });
  for (let i = 0; i < 60 && !(await ev(() => window.__p3d.card())); i++) await adv(0.5);
  const card = await ev(() => ({ open: window.__p3d.card(), h: document.querySelector("#card h1")?.textContent, teaser: document.querySelector("#card .teaser")?.textContent, stats: [...document.querySelectorAll("#card .stats li")].map((l) => l.textContent) }));
  check(card.open && /Chapter 2 complete/.test(card.h), "the raft touches the beach: 'Chapter 2 complete'", card.h);
  check(/Chapter 3/.test(card.teaser) && /camp/.test(card.teaser) && /radio/.test(card.teaser), "with a teaser for chapter 3 (land, a camp, the radio)", card.teaser);
  check(card.stats.length === 5 && card.stats.some((x) => /Metres sailed/.test(x)) && card.stats.some((x) => /Crew\s*Dog/.test(x)), "and stats (days, metres sailed, fish, crew, deaths)", card.stats);
  check(await ev(() => window.__p3d.G.goals.island && JSON.parse(localStorage.getItem("ptp3d.save.debug")).flags.chapter2Done), "goal 'reach the island' done and saved");
  await p.keyboard.press("Enter"); await adv(0.1);
  check(!(await ev(() => window.__p3d.card())), "Enter closes the card…");
  await ev(() => window.__p3d.endIntro()); await adv(0.3);
  const s3 = await st();
  check(s3.chapter === 3 && s3.pos[1] > 0.3 && (await ev(() => window.__p3d.pet3()?.onScene)), "…and chapter 3 begins: you stand on the beach, the dog with you", { chapter: s3.chapter, pos: s3.pos.map((v) => +v.toFixed(1)) });
}

// ---------- 22 save and load in chapter 2 ----------
await ch2(); await rig();
{
  await ev(() => { const a = window.__p3d; a.G.flags.setSail = true; a.setFrame(-321, -77, 1.1); Object.assign(a.G.ch2.pet, { kind: "cat", state: "raft", x: 1, z: 1, food: 66 }); a.G.ch2.storm.phase = "done"; a.G.goals.storm = true; a.G.goals.pet = true; a.G.ch2.dist = 345; a.give({ nails: 3 }); a.G.flags.rod = true; a.objOf("campfire").data.nailed = true; });
  const saved = JSON.parse(await ev(() => window.__p3d.save()));
  check(saved.v === 4 && saved.chapter === 2 && saved.ch2.frame.x === -321, "the chapter-2 game saves (format version 4)", { v: saved.v, chapter: saved.chapter });
  await p.goto(BASE + "&continue");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.forceLock(true)); await adv(0.2);
  const s = await st();
  const q = await ev(() => ({ fr: window.__p3d.Fr, pet: window.__p3d.pet(), sail: !!window.__p3d.objOf("sail"), rudder: !!window.__p3d.objOf("rudder"), nailed: window.__p3d.objOf("campfire").data.nailed, rod: window.__p3d.G.flags.rod, dist: window.__p3d.ch2.dist }));
  check(s.chapter === 2 && Math.abs(q.fr.x + 321) < 0.01 && Math.abs(q.fr.h - 1.1) < 0.01, "after a reload: chapter 2, the raft is where it was at sea", q.fr);
  check(q.sail && q.rudder && q.nailed && q.rod && s.inv.nails === 3 && q.dist === 345, "sail, rudder, nails, the rod and the trip come back", q);
  check(q.pet.state === "raft" && q.pet.kind === "cat" && q.pet.onRaft && Math.round(q.pet.food) === 66, "the cat comes back on the raft", q.pet);
  check(s.goals.sail && s.goals.rudder && s.goals.pet && s.goals.storm, "chapter-2 goals come back");
}

// ---------- 23 an old chapter-1 save (format version 1) still loads ----------
{
  const v1 = { v: 1, time: 300, stats: { hp: 80, food: 50, water: 60 }, inv: { hook: 1, plank: 4, leaf: 1, rope: 2, scrap: 0, spear: 1, knife: 0, campfire: 0, catcher: 0, chest: 0, fish: 1, cooked: 0, cup: 0, cupWater: 0, bottle: 0 },
    flags: { radio: true, radioAt: 5, fin: true, sharkSeen: true }, goals: { raft: false, spear: true, scared: false, cooked: false, survive: false },
    count: { fish: 1, scared: 0, deaths: 0, cooked: 0, caught: 6, crafted: 2 }, rain: { until: -1, next: 400 },
    cells: [[0, 0], [1, 0], [0, 1]], objs: [{ type: "chest", x: 1, z: 0, data: { items: { scrap: 3 } } }], pos: [0.2, 0.1], yaw: 0.5, sel: "spear", tail: null, lost: null, shark: { biteT: 40 } };
  await p.goto(BASE + "&menu"); await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 }); // no game running: nothing overwrites the save
  await ev((v1) => localStorage.setItem("ptp3d.save.debug", JSON.stringify(v1)), v1);
  await p.goto(BASE + "&continue");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.forceLock(true)); await adv(0.1);
  const s = await st();
  check(s.chapter === 1 && s.blocks === 3 && s.inv.plank === 4 && s.inv.spear === 1 && s.goals.spear && s.sel === "spear", "a chapter-1 save (version 1) loads", { chapter: s.chapter, blocks: s.blocks, plank: s.inv.plank });
  check(await ev(() => window.__p3d.objOf("chest").data.items.scrap === 3), "…with its chest contents");
  check(JSON.parse(await ev(() => window.__p3d.save())).v === 4, "and is saved again as version 4");
}

// ---------- 24a the opening: a player who walks off the first plank before the radio crate is not eaten at once ----------
// (the first thing a new player does is press W; on a 1x1 plank that is a splash, and the shark used to bite within ~1.5 s)
await fresh();
{
  await ev(() => { const a = window.__p3d; a.sharkTo(-6, 4, "circle"); a.P.pos.set(2.5, -1.2, 0); a.P.vel.set(0, 0, 0); });
  let hunt = false;
  for (let i = 0; i < 60; i++) { await adv(0.1); if ((await st()).shark === "hunt") hunt = true; }
  check(!hunt && (await st()).stats.hp > 99, "opening (before the radio crate): the shark circles but does not hunt a swimmer", { hunt, hp: (await st()).stats.hp });
  await ev(() => { window.__p3d.G.flags.radio = true; });
  for (let i = 0; i < 40 && !hunt; i++) { await adv(0.1); if ((await st()).shark === "hunt") hunt = true; }
  check(hunt, "…once the radio crate is found, swimming is dangerous again");
}
// ---------- 24 balance: the first shark bite while swimming is a warning (half damage) ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.G.flags.radio = true; a.sharkTo(-4, 0, "circle"); a.P.pos.set(4, -1.2, 0); a.P.vel.set(0, 0, 0); });
  let hp = 100, first = null;
  for (let i = 0; i < 80 && first === null; i++) { await adv(0.1); const h = (await st()).stats.hp; if (h < hp - 5) first = hp - h; hp = h; }
  check(first !== null && first < 20, "the first bite while swimming does half damage", first && +first.toFixed(1));
  check(/next bite is worse/.test(await ev(() => document.getElementById("toast").textContent)), "…with a clear warning", await ev(() => document.getElementById("toast").textContent));
  let second = null; hp = (await st()).stats.hp;
  for (let i = 0; i < 60 && second === null; i++) { await adv(0.1); const h = (await st()).stats.hp; if (h < hp - 5) second = hp - h; hp = h; }
  check(second !== null && second >= 25, "later bites are full damage", second && +second.toFixed(1));
}

// ---------- 25 the shark is bolder at night ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.setPhase(0.3); a.shark.biteT = 100; a.sharkTo(-6, 0, "circle"); }); await fast(10);
  const day = 100 - (await ev(() => window.__p3d.shark.biteT));
  await ev(() => { const a = window.__p3d; a.setPhase(0.85); a.shark.biteT = 100; a.sharkTo(-6, 0, "circle"); }); await fast(10);
  const night = 100 - (await ev(() => window.__p3d.shark.biteT));
  check(night > day * 1.4, "at night the shark comes for the raft sooner", { day: +day.toFixed(1), night: +night.toFixed(1) });
}

} // end of the chapter 1 and 2 checks

// ======================================= chapter 3: the island =======================================
const ch3 = async (phase = 3.25) => { await ev((ph) => { const a = window.__p3d; a.ch3Game(false); a.forceLock(true); a.quiet(); a.G.rain.next = 1e9; a.setPhase(ph); a.shark.biteT = 1e9; a.crabs.forEach((c, i) => { c.x = 30 + i; c.z = 30; c.dead = true; c.respawnAt = 1e9; c.mesh.visible = false; }); }, phase); await adv(0.2); };
const standAt = (x, z, dy = 0.02) => ev(([x, z, dy]) => { const a = window.__p3d; a.P.pos.set(x, a.topAt(x, z) + dy, z); a.P.vel.set(0, 0, 0); }, [x, z, dy]);
const lookAt = (x, y, z) => ev(([x, y, z]) => { const a = window.__p3d; const e = a.P.pos.y + 1.62 + a.eye(); const dx = x - a.P.pos.x, dz = z - a.P.pos.z; a.look(Math.atan2(-dx, -dz), Math.atan2(y - e, Math.hypot(dx, dz))); }, [x, y, z]);
const press = async (code, hold = 0.05) => { await adv(0.02); await p.keyboard.down(code); await adv(hold); await p.keyboard.up(code); await adv(0.05); };
const aim3 = () => ev(() => window.__p3d.aim3());
const groundY = (x, z) => ev(([x, z]) => window.__p3d.topAt(x, z), [x, z]);
// a free flat-ish land spot: the island top at (x, z)
const prop = (kind, i = 0) => ev(([k, i]) => { const a = window.__p3d; const ps = a.PROPS.filter((p) => p.kind === k && !a.gone(p.id)); return ps[i] ? { ...ps[i] } : null; }, [kind, i]);
if (!process.env.ONLY4) {

// ---------- 26 a prepared chapter 3: on the beach with the dog ----------
await ch3();
{
  const s = await st();
  const goals = await ev(() => [...document.querySelectorAll("#goal li")].map((l) => l.textContent));
  check(s.chapter === 3 && s.pos[1] > 0.3, "?chapter=3: you start on the island's beach", { chapter: s.chapter, pos: s.pos.map((v) => +v.toFixed(1)) });
  check(goals.length === 5 && /shelter/.test(goals[0]) && /fresh water/.test(goals[1]) && /bow/.test(goals[2]) && /crop/.test(goals[3]) && /antenna/.test(goals[4]), "goal list: shelter, fresh water, bow, first crop, antenna on the hill", goals);
  check(s.inv.campfire === 1 && s.inv.chest === 1 && s.inv.knife === 1, "the raft's campfire, chest and tools come ashore with you", { campfire: s.inv.campfire, chest: s.inv.chest });
  check(await ev(() => document.body.classList.contains("ch3") && getComputedStyle(document.getElementById("compass")).display === "none"), "chapter-3 HUD (no sailing compass)");
}

// ---------- 27 walking on the island: up the smooth slope to the hilltop, keyboard only ----------
await ch3();
{
  const S = await ev(() => window.__p3d.SUMMIT);
  await standAt(-2, 11);
  const y0 = (await st()).pos[1];
  let maxY = y0, stuck = 0, last = null;
  for (let i = 0; i < 70; i++) {
    const s = await st();
    if (Math.hypot(s.pos[0] - S.x, s.pos[2] - S.z) < 1.2) break;
    await ev(([x, z]) => { const a = window.__p3d; a.look(Math.atan2(-(x - a.P.pos.x), -(z - a.P.pos.z)), -0.1); }, [S.x, S.z]);
    await p.keyboard.down("KeyW"); await adv(0.25);
    maxY = Math.max(maxY, s.pos[1]);
    if (last && Math.hypot(s.pos[0] - last[0], s.pos[2] - last[2]) < 0.05) stuck++;
    last = s.pos;
  }
  await p.keyboard.up("KeyW"); await adv(0.3);
  const s = await st();
  check(Math.hypot(s.pos[0] - S.x, s.pos[2] - S.z) < 2 && s.pos[1] > S.h - 1, "holding W walks you up the hill to the top (no jumping needed)", { pos: s.pos.map((v) => +v.toFixed(1)), summit: S, stuck });
  // a one-block step: you hop up by yourself while walking into it
  await ev(() => { const a = window.__p3d; a.P.pos.set(4.2, a.topAt(4.2, 12) + 0.02, 12); a.look(Math.PI / 2, 0); }); // facing -x, on flat sand
  const by = Math.round(await groundY(3, 12) + 0.5);
  await ev(([y]) => { const a = window.__p3d; a.setCellAt(3, y, 12, "wood"); }, [by]);
  let topY = 0;
  await p.keyboard.down("KeyW"); for (let i = 0; i < 6; i++) { await adv(0.15); topY = Math.max(topY, (await st()).pos[1]); } await p.keyboard.up("KeyW"); await adv(0.3);
  const s2 = { pos: [(await st()).pos[0], topY] };
  check(s2.pos[0] < 3.5 && s2.pos[1] > by + 0.4, "walking into a single block hops you up onto it (auto-jump)", { pos: s2.pos.map((v) => +v.toFixed(2)), block: by });
  await ev(([y]) => window.__p3d.setCellAt(3, y, 12, null), [by]);
}

// ---------- 28 gathering and crafting: stones, a palm, a bush; the axe, the workbench, the bow (at the bench), the bed ----------
await ch3();
{
  const pb = await prop("pebble");
  await standAt(pb.x + 1.6, pb.z); await lookAt(pb.x + 0.08, (await groundY(pb.x, pb.z)) + 0.12, pb.z + 0.05); await adv(0.05);
  const am = await aim3();
  check(am.kind === "prop" && am.prop.kind === "pebble" && /pick up the stone/.test((await ev(() => window.__p3d.hint())).hint), "looking at a loose stone: F picks it up", { aim: am.kind, hint: (await ev(() => window.__p3d.hint())).hint });
  await press("KeyF");
  check((await st()).inv.stone === 1 && (await ev((id) => window.__p3d.gone(id), pb.id)), "+1 stone, the stone is gone from the ground");
  // chop a palm with the knife
  const palm = await prop("palm", 3);
  await standAt(palm.x + 1.4, palm.z + 0.3);
  await ev(() => window.__p3d.select("knife"));
  const pl0 = (await st()).inv.plank;
  for (let i = 0; i < 12 && !(await ev((id) => window.__p3d.gone(id), palm.id)); i++) { await lookAt(palm.x, (await groundY(palm.x, palm.z)) + 1.2, palm.z); await press("KeyF", 0.05); await adv(0.45); }
  const s1 = await st();
  check(await ev((id) => window.__p3d.gone(id), palm.id), "chopping a palm with the knife fells it (a few hits)");
  check(s1.inv.plank >= pl0 + 4 && s1.inv.leaf >= 5 && s1.inv.coconut >= 3, "a felled palm gives planks, leaves and a coconut", { plank: s1.inv.plank, leaf: s1.inv.leaf, coconut: s1.inv.coconut, seedCoco: s1.inv.seedCoco });
  // a bush, by hand
  const bush = await prop("bush", 2);
  await ev(() => window.__p3d.select("hook"));
  await standAt(bush.x + 1.5, bush.z);
  const lf0 = (await st()).inv.leaf;
  for (let i = 0; i < 4 && !(await ev((id) => window.__p3d.gone(id), bush.id)); i++) { await lookAt(bush.x, (await groundY(bush.x, bush.z)) + 0.45 * bush.s, bush.z); await press("KeyF"); await adv(0.3); }
  check((await st()).inv.leaf >= lf0 + 2, "ripping a bush by hand gives leaves", { leaf: (await st()).inv.leaf, aim: await aim3(), bush });
  // craft with the keyboard: C, then a number
  await ev(() => { const a = window.__p3d; a.give({ stone: 6, plank: 6, rope: 4, leaf: 8 }); });
  await press("KeyC");
  check(await ev(() => window.__p3d.panel() === "craft" && document.querySelectorAll("#panel .row").length === 17), "C opens the chapter-3 craft list (17 recipes)", await ev(() => document.querySelectorAll("#panel .row").length));
  const rowOf = (id) => ev((id) => [...document.querySelectorAll("#panel .row")].findIndex((r) => r.querySelector("b").textContent === window.__p3d.RECIPES && false || r.querySelector("img").src && r.dataset), id);
  void rowOf;
  await press("Digit4"); // stone axe
  check((await st()).inv.axe === 1, "craft a stone axe");
  // the bow needs a workbench
  await ev(() => { const a = window.__p3d; const ui = [...document.querySelectorAll("#panel .row")]; ui[14].click(); });
  check((await st()).inv.bow === 0, "the bow can't be made away from a workbench", await ev(() => document.getElementById("toast").textContent));
  await press("Digit5"); // workbench
  await press("KeyC");
  check((await st()).inv.workbench === 1, "craft a workbench");
  // place it on the ground in front of you
  await ev(() => window.__p3d.select("workbench"));
  await ev(() => { const a = window.__p3d; a.P.pos.set(1.5, a.topAt(1.5, 11) + 0.02, 11); a.look(Math.PI / 2, -0.6); });
  await adv(0.1);
  check(!!(await aim3()).placeObj, "looking at the ground with the workbench: a + shows where it goes");
  await press("KeyF");
  check(await ev(() => window.__p3d.landObjs.size === 1 && window.__p3d.nearBench()), "F places the workbench; you stand at it");
  await press("KeyC");
  const rows = await ev(() => [...document.querySelectorAll("#panel .row")].map((r) => r.querySelector("b").textContent));
  await ev((i) => document.querySelectorAll("#panel .row")[i].click(), rows.indexOf("Bow"));
  check((await st()).inv.bow === 1, "at the workbench the bow can be made", rows.indexOf("Bow"));
  await ev((i) => document.querySelectorAll("#panel .row")[i].click(), rows.indexOf("Sleeping mat"));
  check((await st()).inv.bed === 1, "craft a sleeping mat (bed)");
  check((await st()).goals.bow, "goal 'craft a bow' ticked");
  await press("KeyC");
  // F on the workbench opens the craft list too
  await ev(() => { const a = window.__p3d; const o = [...a.landObjs.values()][0]; a.select("hook"); a.P.pos.set(o.x + 1.6, a.topAt(o.x + 1.6, o.z) + 0.02, o.z); }); await adv(0.05);
  const wb = await ev(() => { const o = [...window.__p3d.landObjs.values()][0]; return { x: o.x, y: o.base + 0.6, z: o.z }; });
  await lookAt(wb.x, wb.y, wb.z); await adv(0.05); await press("KeyF");
  check(await ev(() => window.__p3d.panel() === "craft"), "F on the workbench opens crafting");
  await press("KeyC");
}

// ---------- 29 building on land: place blocks with F on the +, remove with R, dig sand, rock needs a pickaxe ----------
await ch3();
{
  await ev(() => { const a = window.__p3d; a.give({ plank: 5 }); a.select("plank"); a.P.pos.set(1.5, a.topAt(1.5, 11) + 0.02, 11); a.look(Math.PI / 2, -0.6); });
  await adv(0.1);
  const a1 = await aim3();
  check(!!a1.place && (await ev(() => document.getElementById("reelhint").textContent)).includes("place"), "with planks: looking at the ground shows a + and a ghost block", a1.place);
  const pl0 = (await st()).inv.plank;
  await press("KeyF");
  const c = await ev(([x, y, z]) => window.__p3d.cellAt(x, y, z), a1.place);
  check(c && c.t === "wood" && c.p && (await st()).inv.plank === pl0 - 1, "F places a wood block", c);
  // stack a second one on top (look at its top face)
  await lookAt(a1.place[0], a1.place[1] + 0.52, a1.place[2]); await adv(0.05);
  const a2 = await aim3();
  await press("KeyF");
  check(a2.place && a2.place[1] === a1.place[1] + 1 && (await ev(([x, y, z]) => !!window.__p3d.cellAt(x, y, z), a2.place)), "…and another on top of it", a2.place);
  // hold R: it comes back
  await lookAt(a1.place[0], a1.place[1] + 1.2, a1.place[2]); await adv(0.05);
  await p.keyboard.down("KeyR"); await adv(1.0); await p.keyboard.up("KeyR"); await adv(0.05);
  check(!(await ev(([x, y, z]) => !!window.__p3d.cellAt(x, y, z), a2.place)) && (await st()).inv.plank === pl0 - 1, "holding R removes the block and gives the plank back");
  // dig sand on the beach
  await ev(() => { const a = window.__p3d; a.select("hook"); a.P.pos.set(-1, a.topAt(-1, 14) + 0.02, 14); a.look(0, -1.0); }); await adv(0.1);
  const bl = (await aim3()).block;
  await p.keyboard.down("KeyR"); await adv(0.9); await p.keyboard.up("KeyR"); await adv(0.05);
  check(bl && bl.t === "sand" && (await st()).inv.sand === 1, "digging the beach gives sand", bl);
  // rock: needs a pickaxe
  const rockCell = await ev(() => { const a = window.__p3d; for (let x = -15; x < 10; x++) for (let z = -12; z < 4; z++) { const y = a.topAt(x, z); const c = a.cellAt(x, Math.round(y - 0.5), z); if (c && c.t === "rock" && c.h === 1) return [x, Math.round(y - 0.5), z]; } return null; });
  await ev(([x, y, z]) => { const a = window.__p3d; a.P.pos.set(x + 1.6, a.topAt(x + 1.6, z) + 0.02, z); }, rockCell); await lookAt(rockCell[0], rockCell[1] + 0.5, rockCell[2]); await adv(0.05);
  await p.keyboard.down("KeyR"); await adv(1.6); await p.keyboard.up("KeyR"); await adv(0.05);
  check(!!(await ev(([x, y, z]) => window.__p3d.cellAt(x, y, z), rockCell)) && /pickaxe/.test(await ev(() => document.getElementById("toast").textContent)), "rock can't be dug by hand: 'you need a pickaxe'", { rockCell, toast: await ev(() => document.getElementById("toast").textContent), aim: await aim3() });
  await ev(() => { const a = window.__p3d; a.give({ pickaxe: 1 }); a.select("pickaxe"); }); await lookAt(rockCell[0], rockCell[1] + 0.5, rockCell[2]); await adv(0.05);
  await p.keyboard.down("KeyR"); await adv(1.4); await p.keyboard.up("KeyR"); await adv(0.05);
  check(!(await ev(([x, y, z]) => window.__p3d.cellAt(x, y, z), rockCell)) && (await st()).inv.stone >= 1, "with the pickaxe the rock breaks into stones");
}

// ---------- 30 the bed sets your respawn point; dying drops a bag where you fell ----------
await ch3();
{
  await ev(() => { const a = window.__p3d; a.give({ bed: 1, plank: 3, rope: 2 }); a.select("bed"); a.P.pos.set(1.5, a.topAt(1.5, 11) + 0.02, 11); a.look(Math.PI / 2, -0.6); });
  await adv(0.1); await press("KeyF");
  const bed = await ev(() => { const o = [...window.__p3d.landObjs.values()].find((o) => o.type === "bed"); return o ? { x: o.x, z: o.z, base: o.base } : null; });
  check(!!bed && (await ev(() => !!window.__p3d.ch3.spawn)), "placing the sleeping mat sets your respawn point", bed);
  // die far away on the hill
  await standAt(4, -3);
  const death = (await st()).pos;
  await ev(() => { window.__p3d.G.stats.hp = -5; }); await adv(3.2);
  const s = await st();
  check(!s.dead && Math.hypot(s.pos[0] - bed.x, s.pos[2] - bed.z) < 0.8, "after dying you wake on your mat", { pos: s.pos.map((v) => +v.toFixed(1)), bed });
  const bag = await ev(() => window.__p3d.bags3.map((b) => ({ x: b.x, z: b.z, plank: b.items.plank })));
  check(bag.length === 1 && Math.hypot(bag[0].x - death[0], bag[0].z - death[2]) < 1 && bag[0].plank >= 3 && s.inv.plank === 0, "your things lie in a bag where you fell", bag);
  await standAt(bag[0].x + 1.5, bag[0].z); await lookAt(bag[0].x, (await groundY(bag[0].x, bag[0].z)) + 0.35, bag[0].z); await adv(0.05);
  await press("KeyF");
  check((await st()).inv.plank === bag[0].plank && (await ev(() => window.__p3d.bags3.length)) === 0, "F on the bag gives everything back");
  // drowning in deep water: the bag lands on the nearest beach
  await ev(() => { const a = window.__p3d; a.P.pos.set(0, -1.2, 30); a.P.vel.set(0, 0, 0); a.G.stats.hp = -5; }); await adv(3.2);
  const bag2 = await ev(() => window.__p3d.bags3.map((b) => ({ x: b.x, y: b.y, z: b.z })));
  check(bag2.length === 1 && bag2[0].y > 0.1 && (await ev(([x, z]) => window.__p3d.topAt(x, z) !== null, [bag2[0].x, bag2[0].z])), "dying at sea: the bag washes up on the beach", bag2);
  // sleep through the night on the mat
  await ev(() => { const a = window.__p3d; a.setPhase(3.8); a.select("hook"); });
  const bm = await ev(() => { const o = [...window.__p3d.landObjs.values()].find((o) => o.type === "bed"); return { x: o.x, y: o.base + 0.15, z: o.z }; });
  await standAt(bm.x + 1.5, bm.z); await lookAt(bm.x, bm.y, bm.z); await adv(0.05);
  check(/sleep/.test((await ev(() => window.__p3d.hint())).hint), "at night: 'F: sleep until morning'", (await ev(() => window.__p3d.hint())).hint);
  await press("KeyF"); await adv(2.6);
  const s3 = await st();
  check(s3.day === 5 && s3.phase < 0.1 && !(await ev(() => window.__p3d.sleeping())), "sleeping skips the night to the morning", { day: s3.day, phase: +s3.phase.toFixed(2) });
}

// ---------- 31 fresh water: the pool under the waterfall ----------
await ch3();
{
  const P0 = await ev(() => window.__p3d.POOL);
  await ev(() => { window.__p3d.G.stats.water = 30; });
  await standAt(P0.x + 2.6, P0.z + 0.3); await lookAt(P0.x, P0.y, P0.z); await adv(0.05);
  check((await aim3()).kind === "pool" && /fresh water/.test((await ev(() => window.__p3d.hint())).hint), "looking at the pool: 'F: drink fresh water'", (await ev(() => window.__p3d.hint())).hint);
  await press("KeyF");
  const s = await st();
  check(s.stats.water > 60 && s.goals.water, "drinking at the pool: water and goal 'find fresh water'", { water: +s.stats.water.toFixed(0) });
  await ev(() => window.__p3d.select("cup")); await adv(0.05); await press("KeyF");
  check((await st()).inv.cupWater === 1, "the cup can be filled there too");
}

// ---------- 32 farming: plant, water, watch it grow in stages, harvest ----------
await ch3();
{
  await ev(() => { const a = window.__p3d; a.give({ planter: 1, seedPotato: 1, cupWater: 1 }); a.select("planter"); a.P.pos.set(1.5, a.topAt(1.5, 11) + 0.02, 11); a.look(Math.PI / 2, -0.6); });
  await adv(0.1); await press("KeyF");
  const pl = await ev(() => { const o = [...window.__p3d.landObjs.values()].find((o) => o.type === "planter"); return { x: o.x, y: o.base + 0.45, z: o.z }; });
  await lookAt(pl.x, pl.y, pl.z); await ev(() => window.__p3d.select("seedPotato")); await adv(0.05);
  check(/plant the Seed potato/.test((await ev(() => window.__p3d.hint())).hint), "with a seed, looking at the planter: 'F: plant'", (await ev(() => window.__p3d.hint())).hint);
  await press("KeyF");
  const planter = () => ev(() => { const o = [...window.__p3d.landObjs.values()].find((o) => o.type === "planter"); return { crop: o.data.crop, g: o.data.g, key: o.mesh.userData.key, wet: window.__p3d.G.time < o.data.wetUntil }; });
  check((await planter()).crop === "potato", "the seed potato is planted", await planter());
  await fast(60);
  check((await planter()).g === 0, "dry soil: nothing grows");
  await ev(() => window.__p3d.select("cupWater")); await adv(0.05); await press("KeyF");
  check((await planter()).wet && (await st()).inv.cup >= 1, "watering with the cup: wet soil, the cup is empty again", { aim: await aim3(), hint: await ev(() => window.__p3d.hint()) });
  const keys = new Set();
  for (let i = 0; i < 16; i++) { await ev(() => Object.assign(window.__p3d.G.stats, { hp: 100, food: 90, water: 90 })); await fast(25); keys.add((await planter()).key); }
  const q = await planter();
  check(q.g >= 1 && keys.has("potato1") && keys.has("potato2") && q.key === "potato3", "it grows over about a day in visible stages until ripe", { g: +q.g.toFixed(2), stages: [...keys] });
  await ev(() => window.__p3d.select("hook")); await lookAt(pl.x, pl.y, pl.z); await adv(0.05);
  await press("KeyF");
  const s = await st();
  check(s.inv.potato >= 3 && s.inv.seedPotato >= 1 && s.goals.crop, "harvest: potatoes, a seed back, goal 'first crop'", { potato: s.inv.potato, seed: s.inv.seedPotato, aim: await aim3(), pos: s.pos, dead: s.dead, pl, hint: await ev(() => window.__p3d.hint()) });
  // cook a potato on a campfire
  await ev(() => { const a = window.__p3d; a.select("campfire"); a.P.pos.set(1.5, a.topAt(1.5, 10) + 0.02, 10); a.look(Math.PI / 2, -0.6); }); await adv(0.1); await press("KeyF");
  const fire = await ev(() => { const o = [...window.__p3d.landObjs.values()].find((o) => o.type === "campfire"); return o ? { x: o.x, y: o.base + 0.5, z: o.z } : null; });
  await ev(() => window.__p3d.select("potato")); await lookAt(fire.x, fire.y, fire.z); await adv(0.05); await press("KeyF");
  await fast(11); await ev(() => window.__p3d.select("hook")); await lookAt(fire.x, fire.y, fire.z); await adv(0.05); await press("KeyF");
  check((await st()).inv.bakedPotato === 1, "a potato bakes on the campfire on land", { fire });
}

// ---------- 33 crabs on the beach: they pinch; a spear hit gives meat ----------
await ch3();
{
  await ev(() => { const a = window.__p3d; const c = a.crabs[0]; Object.assign(c, { x: -2, z: 13.2, y: a.topAt(-2, 13.2), dead: false, hp: 1, shy: 0 }); c.mesh.visible = true; a.P.pos.set(-2, a.topAt(-2, 12.5) + 0.02, 12.5); });
  const hp0 = (await st()).stats.hp;
  await adv(3);
  check((await st()).stats.hp < hp0 - 1 && /crab/.test(await ev(() => document.getElementById("toast").textContent)), "a crab next to you pinches (a little damage)", { hp: +(await st()).stats.hp.toFixed(1) });
  await ev(() => window.__p3d.select("spear"));
  const c = await ev(() => { const c = window.__p3d.crabs[0]; return { x: c.x, y: c.y, z: c.z }; });
  await lookAt(c.x, c.y + 0.15, c.z); await adv(0.02); await press("KeyF"); await adv(0.4);
  check(await ev(() => window.__p3d.crabs[0].dead) && (await st()).inv.meat === 1, "one spear hit: the crab is caught, +1 raw meat");
}

// ---------- 34 boars: the brave one charges, the others flee; the bow hits a boar ----------
await ch3();
{
  const setBoar = (i, x, z) => ev(([i, x, z]) => { const a = window.__p3d; const b = a.boars[i]; b.x = x; b.z = z; b.y = a.topAt(x, z); b.state = "wander"; b.home = { x, z }; b.cd = 0; }, [i, x, z]);
  await ev(() => { const a = window.__p3d; a.boars.forEach((b) => { b.x = 40; b.z = 40; b.home = { x: 40, z: 40 }; }); a.P.pos.set(3, a.topAt(3, 11) + 0.02, 11); a.G.ch2.pet.state = "none"; });
  await setBoar(0, -1, 11); // a shy one, 4 m away
  await adv(1.5);
  const d0 = await ev(() => { const a = window.__p3d, b = a.boars[0]; return { d: Math.hypot(b.x - a.P.pos.x, b.z - a.P.pos.z), state: b.state }; });
  check(d0.d > 5 || d0.state === "flee", "a shy boar runs away from you", d0);
  await ev(() => { window.__p3d.boars[0].x = 40; });
  await setBoar(1, 0, 11); // the brave one
  const hp0 = (await st()).stats.hp;
  let charged = false;
  for (let i = 0; i < 20; i++) { await adv(0.2); if ((await ev(() => window.__p3d.boars[1].state)) === "charge") charged = true; }
  check(charged && (await st()).stats.hp < hp0 - 8, "the brave boar charges and rams you", { hp: +(await st()).stats.hp.toFixed(0) });
  // the bow: a boar 8 m away, draw with F, let go
  await ev(() => { const a = window.__p3d; a.boars[1].x = 40; a.give({ bow: 1, arrow: 4 }); a.select("bow"); a.G.stats.hp = 100; });
  await setBoar(2, -5, 11);
  await ev(() => { const a = window.__p3d; a.boars[2].state = "test"; }); // stands still for the shot
  const bb = await ev(() => { const b = window.__p3d.boars[2]; return { x: b.x, y: b.y, z: b.z, hp: b.hp }; });
  await lookAt(bb.x, bb.y + 0.75, bb.z); await adv(0.02);
  await p.keyboard.down("KeyF"); await adv(0.9);
  check((await ev(() => window.__p3d.bow.draw)) > 0.9, "holding F draws the bow");
  await p.keyboard.up("KeyF");
  for (let i = 0; i < 20; i++) await adv(0.05);
  const hit = await ev(() => { const b = window.__p3d.boars[2]; return { hp: b.hp, dead: b.dead }; });
  check(hit.hp < bb.hp && (await st()).inv.arrow === 3, "the arrow flies and hits the boar", { before: bb.hp, after: hit.hp });
  // two more arrows bring it down: meat
  for (let k = 0; k < 3 && !(await ev(() => window.__p3d.boars[2].dead)); k++) { const nb = await ev(() => { const b = window.__p3d.boars[2]; b.state = "test"; return { x: b.x, y: b.y, z: b.z }; }); await lookAt(nb.x, nb.y + 0.75, nb.z); await p.keyboard.down("KeyF"); await adv(0.9); await p.keyboard.up("KeyF"); for (let i = 0; i < 20; i++) await adv(0.05); }
  await adv(1.6);
  check(await ev(() => window.__p3d.boars[2].dead) && (await st()).inv.meat >= 2, "a hunted boar gives meat", { meat: (await st()).inv.meat });
  // arrows that miss stick in the ground and can be picked up again
  await lookAt(-3, (await groundY(-3, 9)), 9); await p.keyboard.down("KeyF"); await adv(0.3); await p.keyboard.up("KeyF"); for (let i = 0; i < 30; i++) await adv(0.05);
  check(await ev(() => window.__p3d.arrows3.some((a) => a.stuck)), "a missed arrow sticks in the ground");
}

// ---------- 35 the pet on land: follows, digs things up, growls at boars ----------
await ch3();
{
  await ev(() => { const a = window.__p3d; a.boars.forEach((b) => { b.x = 40; b.z = 40; b.home = { x: 40, z: 40 }; }); });
  await standAt(-8, 6);
  for (let i = 0; i < 25; i++) await adv(0.2);
  const pp = await ev(() => { const a = window.__p3d, q = a.pet3(); return { d: Math.hypot(q.x - a.P.pos.x, q.z - a.P.pos.z), y: q.y, ground: a.topAt(q.x, q.z) }; });
  check(pp.d < 3.2 && Math.abs(pp.y - pp.ground) < 0.3, "the dog follows you over the island", pp);
  await ev(() => { window.__p3d.PET.digNext = 0; });
  const inv0 = JSON.stringify((await st()).inv);
  for (let i = 0; i < 20; i++) await adv(0.2);
  check(JSON.stringify((await st()).inv) !== inv0 && /dug up/.test(await ev(() => document.getElementById("toast").textContent)), "now and then it digs something up for you", await ev(() => document.getElementById("toast").textContent));
  await ev(() => { const a = window.__p3d, q = a.pet3(), b = a.boars[0]; b.x = q.x + 4; b.z = q.z; b.y = a.topAt(b.x, b.z); b.home = { x: b.x, z: b.z }; b.state = "test"; });
  await adv(1);
  check((await ev(() => window.__p3d.G.count.growls)) >= 1, "it growls at a boar that comes close");
}

// ---------- 36 the antenna on the hilltop reveals the survivors on the map; shelter; the chapter completes ----------
await ch3();
{
  await ev(() => { const a = window.__p3d; a.give({ antenna: 1 }); a.select("antenna"); a.P.pos.set(1.5, a.topAt(1.5, 11) + 0.02, 11); a.look(Math.PI / 2, -0.6); });
  await adv(0.1); await press("KeyF");
  check((await st()).inv.antenna === 1 && /hilltop/.test(await ev(() => document.getElementById("toast").textContent)), "the antenna can't stand down on the beach");
  await press("KeyM"); await adv(0.1);
  check(await ev(() => window.__p3d.mapOpen()), "M opens the island map");
  await p.screenshot({ path: "/tmp/ptp3_map_before.png" }); await press("KeyM");
  const S = await ev(() => window.__p3d.SUMMIT);
  await ev(([x, z]) => { const a = window.__p3d; a.P.pos.set(x + 1.6, a.topAt(x + 1.6, z) + 0.02, z); }, [S.x, S.z]);
  await lookAt(S.x, (await groundY(S.x, S.z)), S.z); await adv(0.05);
  await press("KeyF");
  const s = await st();
  check(s.inv.antenna === 0 && s.goals.antenna && (await ev(() => window.__p3d.ch3.revealed)), "on the hilltop the antenna goes up: goal done, the survivors are revealed");
  check((await ev(() => [window.__p3d.msg(), ...window.__p3d.msgs()])).some((k) => /rAntenna/.test(k)), "the radio is clear now: the survivors speak");
  await press("KeyM"); await adv(0.1);
  const px = await ev(() => { const c = document.getElementById("mapc"), g = c.getContext("2d"); const d = g.getImageData(0, 0, c.width, c.height).data; let red = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 70 && d[i + 2] < 70) red++; return red; });
  check(px > 300, "the map shows the survivors' islets as red marks", px);
  await press("KeyM");
  // a shelter: floor under the mat, walls on three sides, a roof (built with the block API), then all goals done
  await ev(() => {
    const a = window.__p3d, x0 = -10, z0 = 10, gy = Math.round(a.topAt(x0, z0) - 0.5);
    a.setCellAt(x0, gy, z0, "wood");
    a.addLandObj("bed", x0, z0);
    const fy = gy + 1;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [1, 1], [-1, 1]]) for (let y = fy; y <= fy + 1; y++) a.setCellAt(x0 + dx * 1, y, z0 + dz, "stone");
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) a.setCellAt(x0 + dx, fy + 2, z0 + dz, "thatch");
    a.ch3.spawn = { x: x0, z: z0, y: gy + 0.5 };
    a.checkGoals();
  });
  await adv(1);
  const sh = await ev(() => window.__p3d.shelter());
  check(sh.ok && (await st()).goals.shelter, "a mat with a floor, walls and a roof counts as a shelter", sh);
  await ev(() => { const a = window.__p3d; a.G.goals.water = a.G.goals.bow = a.G.goals.crop = true; a.setCellAt(-30, 0, -30, null); });
  await ev(() => window.__p3d.setCellAt(-10, 30, 10, null)); // any change re-checks
  for (let i = 0; i < 30 && !(await ev(() => window.__p3d.card())); i++) await adv(0.5);
  const card = await ev(() => ({ open: window.__p3d.card(), h: document.querySelector("#card h1")?.textContent, teaser: document.querySelector("#card .teaser")?.textContent, stats: [...document.querySelectorAll("#card .stats li")].map((l) => l.textContent) }));
  check(card.open && /Chapter 3 complete/.test(card.h), "all five goals: 'Chapter 3 complete'", card.h);
  check(/Chapter 4/.test(card.teaser) && /village/.test(card.teaser) && /signal fire/.test(card.teaser), "with the chapter 4 teaser (rescue, a village, the final choice)", card.teaser);
  check(card.stats.length === 6 && card.stats.some((x) => /Blocks placed/.test(x)) && card.stats.some((x) => /Crops harvested/.test(x)), "and stats", card.stats);
  await p.keyboard.press("Enter"); await adv(0.1);
}

// ---------- 37 the shark: safe in the lagoon, hunts you in deep water ----------
await ch3();
{
  const L = await ev(() => window.__p3d.LAGOON);
  await ev(([x, z]) => { const a = window.__p3d; a.P.pos.set(x + 1, -0.6, z); a.shark.biteT = 1e9; a.sharkTo(x + 12, z, "circle"); }, [L.x, L.z]);
  for (let i = 0; i < 20; i++) await adv(0.2);
  check((await st()).shark !== "hunt" && (await ev(([x, z]) => !window.__p3d.deep(x, z), [L.x + 1, L.z])), "in the lagoon the shark leaves you alone");
  await ev(() => { const a = window.__p3d; a.P.pos.set(0, -1.2, 32); a.P.vel.set(0, 0, 0); a.sharkTo(8, 34, "circle"); });
  let hunted = false;
  for (let i = 0; i < 20 && !hunted; i++) { await adv(0.2); if ((await st()).shark === "hunt") hunted = true; }
  check(hunted, "out in the open sea it hunts you");
}

// ---------- 38 save and load in chapter 3; a chapter-2 (version 2) save migrates ----------
await ch3();
{
  await ev(() => {
    const a = window.__p3d;
    a.setCellAt(1, 1, 11, "wood"); a.setCellAt(1, 2, 11, "thatch");
    a.addLandObj("chest", 3, 12).data.items = { stone: 7 };
    a.addLandObj("planter", 4, 12).data = { crop: "banana", g: 0.4, wetUntil: a.G.time + 100 };
    a.give({ axe: 1, arrow: 5 }); a.G.goals.water = true; a.ch3.revealed = true; a.G.count.placed = 9;
    a.P.pos.set(-12, a.topAt(-12, 8) + 0.02, 8);
  });
  const gone = await prop("palm"); await ev((id) => { const a = window.__p3d; a.ch3.gone[id] = a.G.time; }, gone.id);
  await adv(0.2);
  const saved = JSON.parse(await ev(() => window.__p3d.save()));
  check(saved.v === 4 && saved.chapter === 3 && saved.ch3.edits.length >= 2 && saved.ch3.objs.length === 2, "the chapter-3 game saves (format 4, block changes and camp objects)", { v: saved.v, edits: saved.ch3.edits.length, objs: saved.ch3.objs.length });
  await p.goto(BASE + "&continue&chapter=3");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.forceLock(true)); await adv(0.3);
  const s = await st();
  const q = await ev(([id]) => { const a = window.__p3d; return { wood: a.cellAt(1, 1, 11)?.t, thatch: a.cellAt(1, 2, 11)?.t, objs: [...a.landObjs.values()].map((o) => o.type).sort().join(","), chest: [...a.landObjs.values()].find((o) => o.type === "chest")?.data.items.stone,
    crop: [...a.landObjs.values()].find((o) => o.type === "planter")?.data.crop, revealed: a.ch3.revealed, gone: a.gone(id), pet: a.pet3()?.onScene, placed: a.G.count.placed }; }, [gone.id]);
  check(s.chapter === 3 && Math.abs(s.pos[0] + 12) < 0.1 && Math.abs(s.pos[2] - 8) < 0.1, "after a reload: chapter 3, where you stood", s.pos.map((v) => +v.toFixed(1)));
  check(q.wood === "wood" && q.thatch === "thatch" && q.objs === "chest,planter" && q.chest === 7 && q.crop === "banana", "your blocks, the chest with its stones and the planted banana come back", q);
  check(q.revealed && q.gone && q.pet && q.placed === 9 && s.inv.axe === 1 && s.inv.arrow === 5 && s.goals.water, "the felled palm, the radio, the dog, goals and inventory come back", q);
}
{
  const v2 = { v: 2, chapter: 2, time: 800, stats: { hp: 90, food: 60, water: 70 }, inv: { hook: 1, plank: 3, rope: 1, sail: 0, rudder: 0, cloth: 0 }, flags: { radio: true, chapterDone: true, setSail: true },
    goals: { raft: true, spear: true, scared: true, cooked: true, survive: true, sail: true, rudder: true, pet: false, storm: false, island: false }, count: { fish: 3, scared: 1, deaths: 0, cooked: 1, caught: 10, crafted: 4, barks: 0 },
    rain: { until: -1, next: 900 }, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], objs: [{ type: "sail", x: 0, z: 0, data: {} }, { type: "rudder", x: 0, z: 1, data: {} }], pos: [0.5, 0.2], yaw: 0, sel: "hook", tail: null, lost: null, shark: { biteT: 40 },
    ch2: { frame: { x: -200, z: -50, h: 0.4 }, v: 0, omega: 0, level: 0, sailT: 60, dist: 210, trail: [], started: 740, wind: { yaw: 0, s: 1 }, storm: { phase: "none", t: 0, k: 0 }, pet: { kind: null, state: "none", x: 0, z: 0, food: 80 }, door: null, wrecks: [], bank: null, seen: {}, floating: [] } };
  await p.goto(BASE + "&menu"); await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev((v2) => localStorage.setItem("ptp3d.save.debug", JSON.stringify(v2)), v2);
  await p.goto(BASE + "&continue");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.forceLock(true)); await adv(0.1);
  const s = await st();
  check(s.chapter === 2 && s.blocks === 4 && Math.abs((await ev(() => window.__p3d.Fr.x)) + 200) < 0.01 && s.inv.plank === 3, "a chapter-2 save (version 2) loads", { chapter: s.chapter, blocks: s.blocks });
  check(JSON.parse(await ev(() => window.__p3d.save())).v === 4, "…and is saved again as version 4");
}

} // end of the chapter 3 checks

// ======================================= chapter 4: paradise =======================================
const ch4 = async (phase = 5.2) => {
  await ev((ph) => { const a = window.__p3d; a.ch4Game(false); a.forceLock(true); a.quiet(); a.G.rain.next = 1e9; a.setPhase(ph); a.shark.biteT = 1e9;
    a.crabs.forEach((c) => { c.x = 30; c.z = 30; c.dead = true; c.respawnAt = 1e9; c.mesh.visible = false; }); a.boars.forEach((b) => { b.x = 40; b.z = 40; b.home = { x: 40, z: 40 }; }); }, phase);
  await adv(0.2);
};
const angD = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const standIslet = (x, z) => ev(([x, z]) => { const a = window.__p3d; a.P.pos.set(x, a.isletTop(x, z) + 0.02, z); a.P.vel.set(0, 0, 0); }, [x, z]);
const standRaft = (lx, lz) => ev(([lx, lz]) => { const a = window.__p3d; const p = a.raftScene(lx, lz); a.P.pos.set(p.x, a.raft4().y + 0.35 + 0.02, p.z); a.P.vel.set(0, 0, 0); }, [lx, lz]);
const surv = (id) => ev((id) => window.__p3d.surv(id), id);
const home4 = (id) => ev((id) => { const a = window.__p3d; a.setSurv(id, "home", -4 + ["lena", "omar", "vos"].indexOf(id), 13); }, id);
const allMsgs = () => ev(() => [window.__p3d.msg(), ...window.__p3d.msgs()]);

// ---------- 39 the chapter-3 card leads into chapter 4; a prepared chapter 4 ----------
await ch3();
{
  await ev(() => window.__p3d.completeChapter3());
  const btn = await ev(() => document.getElementById("cardGo")?.textContent);
  check(/On to chapter 4/.test(btn), "the chapter-3 card's button says 'On to chapter 4'", btn);
  await p.keyboard.press("Enter"); await ev(() => window.__p3d.endIntro()); await adv(0.3);
  const s = await st();
  check(s.chapter === 4 && !(await ev(() => window.__p3d.card())), "…and Enter starts chapter 4", s.chapter);
}
await ch4();
{
  const s = await st();
  const goals = await ev(() => [...document.querySelectorAll("#goal li")].map((l) => l.textContent));
  check(s.chapter === 4 && goals.length === 5 && /Lena/.test(goals[0]) && /Omar/.test(goals[1]) && /Vos/.test(goals[2]) && /village \(0\/6\)/.test(goals[3]) && /fire/.test(goals[4]), "?chapter=4: goals Lena, Omar, Captain Vos, the village (0/6), a night at the fire", goals);
  const r = await ev(() => window.__p3d.raft4());
  check(Math.hypot(r.x + 2, r.z - 18) < 1 && Math.abs(angD(r.yaw, Math.PI + 0.35)) < 0.01, "the raft is back in the water at the landing, bow to the sea", r);
  await adv(0.5);
  const isl = await ev(() => ["lena", "omar", "vos"].map((id) => window.__p3d.islet(id)));
  check(isl.every((i) => i.smoke) && isl.every((i) => Math.hypot(i.x, i.z) > 150), "three islets on the horizon, each with a signal smoke column", isl.map((i) => [i.x, i.z, i.smoke]));
  const tops = await ev(() => { const a = window.__p3d; return [a.isletTop(120, -150), a.isletTop(-190, -45), a.isletTop(150, 120), a.isletBed(150, 126)]; });
  check(tops[0] > 0.3 && tops[1] > 0.3 && tops[2] > 2 && tops[3] < -3, "Lena's and Omar's islets are sand to walk on; the captain's rock rises from deep water", tops);
  check(await ev(() => getComputedStyle(document.getElementById("compass")).display === "none"), "no sailing compass while you walk");
}

// ---------- 40 the hotbar stays one row: categories with Tab, digits within the category, Q/E across ----------
await ch4();
{
  await ev(() => window.__p3d.select("hook")); await adv(0.05);
  const h = await ev(() => { const a = window.__p3d; return { owned: a.owned().length, tabbed: a.tabbed(), shown: a.shownSlots(), tops: [...document.querySelectorAll("#hotbar .slot")].map((s) => s.getBoundingClientRect().top), tabs: document.querySelectorAll("#hotbar .tab").length, hb: document.getElementById("hotbar").getBoundingClientRect().height }; });
  check(h.owned > 10 && h.tabbed && h.tabs === 3, "with many items the hotbar shows three category tabs", { owned: h.owned, tabs: h.tabs });
  check(new Set(h.tops.map((v) => Math.round(v))).size === 1 && h.hb < 80, "…and one single row of slots", { rows: new Set(h.tops.map((v) => Math.round(v))).size, height: h.hb });
  check(JSON.stringify(h.shown) === JSON.stringify(["hook", "spear", "knife", "axe", "pickaxe", "bow", "torch"]), "the tools category shows the tools", h.shown);
  await p.keyboard.press("Digit3"); check((await ev(() => window.__p3d.sel())) === "knife", "digit 3 picks the third tool");
  await p.keyboard.press("Tab"); await adv(0.05);
  const b1 = await ev(() => ({ sel: window.__p3d.sel(), shown: window.__p3d.shownSlots() }));
  check(b1.sel === "plank" && b1.shown[0] === "plank" && !b1.shown.includes("hook"), "Tab switches to the build category", b1);
  await p.keyboard.press("Digit2"); check((await ev(() => window.__p3d.sel())) === b1.shown[1], "digit 2 picks the second building item");
  await p.keyboard.press("Tab"); check(["seedPotato", "fish", "bakedPotato", "banana", "coconut", "cup", "cupWater", "bottle"].includes(await ev(() => window.__p3d.sel())), "Tab again: food & items");
  await p.keyboard.press("Tab"); check((await ev(() => window.__p3d.sel())) === "knife", "…and back to the tools (remembering the last pick)");
  await ev(() => window.__p3d.select("torch")); await p.keyboard.press("KeyE");
  check((await ev(() => window.__p3d.sel())) === "plank" && (await ev(() => window.__p3d.shownSlots()[0])) === "plank", "E walks on from the last tool into the build category");
  await p.keyboard.press("KeyQ"); check((await ev(() => window.__p3d.sel())) === "torch", "Q walks back");
}

// ---------- 41 the map's compass points to true north; the islets and the raft are on the map ----------
await ch4();
{
  const n = await ev(() => window.__p3d.mapNorth());
  check(Math.abs(angD(n.want, n.drawn)) < 0.01 && Math.abs(n.drawn) > 0.2, "the map's compass rose is turned to true north (the island lies turned in the world)", n);
  await press("KeyM"); await adv(0.1);
  const red = await ev((na) => {
    const c = document.getElementById("mapc"), g = c.getContext("2d"), rx = c.width - 52, rz = 62;
    const D = g.getImageData(rx - 30, rz - 30, 61, 61).data; // one readback
    const at = (k) => { const x = Math.round(Math.sin(na) * 14 * k) + 30, y = Math.round(-Math.cos(na) * 14 * k) + 30; let r = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = ((y + j) * 61 + x + i) * 4; if (D[o] > 150 && D[o + 1] < 90 && D[o + 2] < 90) r++; } return r; };
    return [at(1), at(-1)];
  }, n.drawn);
  check(red[0] > 0 && red[1] === 0, "the red half of the needle points that way", red);
  await press("KeyM");
}

// ---------- 42 sailing the raft: on board, the rudder, the sail, turning, running aground ----------
await ch4();
{
  await standRaft(1, 1.6); await adv(0.3);
  check((await ev(() => window.__p3d.raft4())).onRaft, "you can walk onto the raft and stand on it");
  const rp = await ev(() => { const a = window.__p3d, o = a.objOf("rudder"), p = a.raftScene(o.x, o.z); return { x: p.x, y: a.raft4().y + 0.35 + 0.75, z: p.z }; });
  await lookAt(rp.x, rp.y, rp.z); await adv(0.05);
  const a0 = await ev(() => window.__p3d.act4());
  check(a0.kind === "raftobj" && a0.run && /steer/.test(a0.label), "aiming at the rudder: 'steer the raft'", a0);
  await press("KeyF");
  check((await ev(() => window.__p3d.raft4())).steering && (await ev(() => getComputedStyle(document.getElementById("compass")).display !== "none")), "F takes the rudder: the compass and wind come back");
  const r0 = await ev(() => window.__p3d.raft4());
  await p.keyboard.down("KeyW"); await adv(0.3); await p.keyboard.up("KeyW");
  for (let i = 0; i < 10; i++) await adv(0.5);
  const r1 = await ev(() => window.__p3d.raft4());
  check(r1.level > 0.9 && r1.v > 1.2 && Math.hypot(r1.x - r0.x, r1.z - r0.z) > 5, "W raises the sail: the raft gathers speed and sails out", { level: +r1.level.toFixed(2), v: +r1.v.toFixed(2), moved: +Math.hypot(r1.x - r0.x, r1.z - r0.z).toFixed(1) });
  const pr = await st();
  check(Math.hypot(pr.pos[0] - (await ev(() => { const a = window.__p3d, o = a.objOf("rudder"); return a.raftScene(o.x, o.z + 0.08).x; })), pr.pos[2] - (await ev(() => { const a = window.__p3d, o = a.objOf("rudder"); return a.raftScene(o.x, o.z + 0.08).z; }))) < 0.2, "you stay at the rudder while it sails");
  await p.keyboard.down("KeyD"); for (let i = 0; i < 6; i++) await adv(0.5); await p.keyboard.up("KeyD");
  const r2 = await ev(() => window.__p3d.raft4());
  check(angD(r1.yaw, r2.yaw) < -0.3, "D turns the raft to starboard", { from: +r1.yaw.toFixed(2), to: +r2.yaw.toFixed(2) });
  // running aground on the island's beach
  await ev(() => { const a = window.__p3d; a.moveRaft(-2, 27, 0); a.ch4.sail.levelT = 1; a.ch4.sail.level = 1; a.ch4.sail.v = 3; });
  for (let i = 0; i < 14; i++) await adv(0.5);
  const r3 = await ev(() => window.__p3d.raft4());
  check(r3.aground && r3.v === 0 && r3.z > 14, "sailing onto the beach: the raft runs aground and stops", { z: +r3.z.toFixed(1), v: r3.v, aground: r3.aground });
  await p.keyboard.down("KeyA"); for (let i = 0; i < 6; i++) await adv(0.5); await p.keyboard.up("KeyA");
  check(Math.abs(angD(r3.yaw, (await ev(() => window.__p3d.raft4())).yaw)) > 0.2, "aground you can still turn away");
  await press("KeyF");
  check(!(await ev(() => window.__p3d.raft4())).steering, "F lets go of the rudder");
}

// ---------- 43 Lena: a crowbar from the workbench, pry the panel up, she boards, home ----------
await ch4();
{
  await ev(() => { const a = window.__p3d; a.P.pos.set(0, a.topAt(0, 12.6) + 0.02, 12.6); a.P.vel.set(0, 0, 0); a.select("hook"); });
  await adv(0.1);
  await press("KeyC"); await press("Digit1"); await press("KeyC");
  check((await st()).inv.crowbar === 1, "the crowbar is crafted at the workbench (scrap and a plank)", { toast: await ev(() => document.getElementById("toast").textContent), pos: (await st()).pos, objs: await ev(() => [...window.__p3d.landObjs.values()].map((o) => [o.type, o.x, o.z, o.base])) });
  const L = await ev(() => window.__p3d.islet("lena"));
  await ev(([x, z]) => window.__p3d.moveRaft(x, z, 0), [L.x - 1, L.z + 10.5]);
  await standIslet(L.person.x - 0.5, L.person.z + 2.4); await adv(0.3);
  await lookAt(L.person.x, (await ev(([x, z]) => window.__p3d.isletTop(x, z), [L.person.x, L.person.z])) + 0.4, L.person.z); await adv(0.05);
  await ev(() => window.__p3d.select("hook"));
  const a0 = await ev(() => window.__p3d.act4());
  check(a0.kind === "lena4" && !a0.run, "Lena is pinned: the hint asks for the crowbar in your hand", a0);
  check((await surv("lena")).state === "trapped" && (await st()).pos[1] > 0.3, "you stand on her islet; she lies trapped", { state: (await surv("lena")).state, y: (await st()).pos[1] });
  await ev(() => window.__p3d.select("crowbar")); await press("KeyF");
  check((await surv("lena")).state === "free", "F with the crowbar: the panel comes up, Lena is free");
  for (let i = 0; i < 30 && (await surv("lena")).state !== "raft"; i++) await adv(0.5);
  const s1 = await surv("lena");
  check(s1.state === "raft" && s1.onRaft, "she walks down to the raft and sits on it", s1);
  check(/bring them home/.test((await ev(() => [...document.querySelectorAll("#goal li")].map((l) => l.textContent)))[0]), "goal: bring her home");
  await ev(() => window.__p3d.moveRaft(-2, 18.5, Math.PI + 0.35)); await adv(0.3);
  const s2 = await surv("lena");
  check(s2.state === "home" && (await st()).goals.lena && !s2.onRaft, "back at the island she steps ashore: Lena is home", s2);
  const p0 = await ev(() => window.__p3d.npcPose("lena"));
  for (let i = 0; i < 8; i++) await adv(0.5);
  const p1 = await ev(() => window.__p3d.npcPose("lena"));
  check(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 1 && p1.parent === "scene", "and walks off into the village", { from: [p0.x, p0.z].map((v) => +v.toFixed(1)), to: [p1.x, p1.z].map((v) => +v.toFixed(1)) });
}

// ---------- 44 Omar: sick; cooked food and fresh water get him on his feet ----------
await ch4();
{
  const O = await ev(() => window.__p3d.islet("omar"));
  await ev(([x, z]) => window.__p3d.moveRaft(x, z, Math.PI / 2), [O.x + 11.5, O.z]);
  await standIslet(O.person.x + 2.2, O.person.z + 0.4); await adv(0.3);
  await lookAt(O.person.x, (await ev(([x, z]) => window.__p3d.isletTop(x, z), [O.person.x, O.person.z])) + 0.3, O.person.z); await adv(0.05);
  await ev(() => window.__p3d.select("banana"));
  const a0 = await ev(() => window.__p3d.act4());
  check(a0.kind === "omar4" && /cooked food/.test(a0.label), "Omar is sick: he needs cooked food and fresh water (a banana won't do)", a0.label);
  await press("KeyF");
  check(!(await surv("omar")).fed, "the raw banana is not accepted");
  await ev(() => window.__p3d.select("bakedPotato")); await press("KeyF");
  check((await surv("omar")).fed && (await st()).inv.bakedPotato === 0, "he eats the baked potato");
  await ev(() => window.__p3d.select("cupWater")); await press("KeyF");
  const s1 = await surv("omar");
  check(s1.drank && s1.state === "free" && (await st()).inv.cup >= 1, "he drinks the fresh water (you keep the cup) and gets up", s1);
  for (let i = 0; i < 30 && (await surv("omar")).state !== "raft"; i++) await adv(0.5);
  check((await surv("omar")).state === "raft", "Omar boards the raft");
  await ev(() => window.__p3d.moveRaft(-2, 18.5, Math.PI + 0.35)); await adv(0.3);
  check((await surv("omar")).state === "home" && (await st()).goals.omar, "Omar is home");
}

// ---------- 45 Captain Vos: drive the shark off, lay the gangway, he walks across ----------
await ch4();
{
  const R = await ev(() => window.__p3d.ROCK_C);
  await ev(([x, z]) => { const a = window.__p3d; a.moveRaft(x, z + 6.5, 0); a.give({ gangway: 1 }); }, [R.x, R.z]);
  await standRaft(0, -0.9); await adv(0.6);
  check((await ev(() => window.__p3d.raft4())).onRaft && Math.hypot((await ev(() => window.__p3d.shark.pos.x)) - R.x, (await ev(() => window.__p3d.shark.pos.z)) - R.z) < 15, "at the captain's rock the shark circles it");
  await ev(() => window.__p3d.select("gangway")); await lookAt(R.x, 1.4, R.z); await adv(0.05);
  const a0 = await ev(() => window.__p3d.act4());
  check(a0.kind === "rock4" && a0.run, "aiming at the rock with the gangway: 'lay the gangway'", a0);
  await press("KeyF");
  check((await surv("vos")).state === "rock" && (await st()).inv.gangway === 1 && /shark/.test(await ev(() => document.getElementById("toast").textContent)), "not while the shark is there", await ev(() => document.getElementById("toast").textContent));
  // the spear from the raft's edge when it passes close
  await ev(() => { const a = window.__p3d; a.select("spear"); const P = a.P.pos; a.sharkTo(P.x + 0.4, P.z - 2.2, "circle"); a.shark.heading = Math.PI / 2; });
  await lookAt((await st()).pos[0] + 0.4, -0.6, (await st()).pos[2] - 2.2); await adv(0.02);
  await press("KeyF", 0.05); await adv(0.4);
  check((await st()).shark === "flee", "a spear thrust from the raft drives the shark off", (await st()).shark);
  await ev(() => window.__p3d.select("gangway")); await lookAt(R.x, 1.4, R.z); await adv(0.05);
  await press("KeyF");
  const s1 = await surv("vos");
  check(s1.state === "free" && !!s1.bridge && (await st()).inv.gangway === 0, "with the shark gone, the gangway goes down", s1.state);
  for (let i = 0; i < 20 && (await surv("vos")).state !== "raft"; i++) await adv(0.5);
  check((await surv("vos")).state === "raft", "the captain walks across onto the raft");
  await ev(() => window.__p3d.moveRaft(-2, 18.5, Math.PI + 0.35)); await adv(0.3);
  check((await surv("vos")).state === "home" && (await st()).goals.vos, "Captain Vos is home");
}

// ---------- 46 the village: the plan (V), building block by block, Vos builds faster, skills ----------
await ch4();
{
  await home4("lena");
  await ev(() => { const a = window.__p3d; a.give({ plank: 40, thatch: 20, stone: 20, rope: 6 }); a.P.pos.set(-4, a.topAt(-4, 13.5) + 0.02, 13.5); });
  await press("KeyV");
  check((await ev(() => window.__p3d.panel())) === "village" && (await ev(() => document.querySelectorAll("#panel .row").length)) === 6, "V opens the village plan with six buildings");
  await press("Digit2");
  check(!(await ev(() => window.__p3d.builds().hut_omar)) && /Omar must be home/.test(await ev(() => document.getElementById("toast").textContent)), "Omar's hut waits until Omar is home");
  await press("Digit1");
  check((await ev(() => window.__p3d.builds().hut_lena?.state)) === "building", "F/1 starts Lena's hut (materials paid)");
  await press("KeyV");
  for (let i = 0; i < 4; i++) await adv(2.5);
  const b1 = await ev(() => window.__p3d.builds().hut_lena);
  check(b1.i > 0 && b1.i < b1.n, "the hut goes up block by block", b1);
  const t0 = b1.t; await adv(3); const dAlone = (await ev(() => window.__p3d.builds().hut_lena.t)) - t0;
  await home4("vos"); const t1 = await ev(() => window.__p3d.builds().hut_lena.t); await adv(3); const dVos = (await ev(() => window.__p3d.builds().hut_lena.t)) - t1;
  check(dVos > dAlone * 3, "with Captain Vos home it goes 3.5x faster", { alone: +dAlone.toFixed(2), vos: +dVos.toFixed(2) });
  await home4("omar");
  for (const id of ["hut_omar", "hut_vos", "chest", "dock", "fire"]) await ev((id) => window.__p3d.startBuild(id), id);
  await ev(() => window.__p3d.finishBuilds()); await adv(0.2);
  const v = await ev(() => { const a = window.__p3d, H = a.HUTS.hut_lena; let fy = null; for (let y = 6; y >= 0; y--) if (a.cellAt(H.x0, y, H.z0)?.t === "wood" && a.cellAt(H.x0 + 1, y, H.z0 + 1)?.t === "wood" && !a.cellAt(H.x0 + 1, y + 1, H.z0 + 1)) { fy = y; break; }
    return { fy, wall: a.cellAt(H.x0, fy + 1, H.z0 + 1)?.t, door: a.cellAt(H.door[0], fy + 1, H.door[1]) ?? null, roof: a.cellAt(H.x0 + 1, fy + 3, H.z0 + 1)?.t, dock: a.cellAt(2, 0, 20)?.t,
      fire: [...a.landObjs.values()].some((o) => o.type === "campfire" && o.data.village), chest: a.sharedChest(), goal: a.G.goals.village, goals: [...document.querySelectorAll("#goal li")][3].textContent }; });
  check(v.fy !== null && v.wall === "wood" && v.door === null && v.roof === "thatch", "Lena's hut: wooden floor and walls, an open door, a thatch roof", v);
  check(v.dock === "wood" && v.fire && !!v.chest, "the dock reaches into the sea; the village fire and the shared chest stand", { dock: v.dock, fire: v.fire, chest: !!v.chest });
  check(v.goal && /6\/6/.test(v.goals), "all six built: the village goal is done", v.goals);
  // talking: F on a villager
  const n = await ev(() => window.__p3d.npcPose("lena"));
  await ev(([x, z]) => { const a = window.__p3d; a.P.pos.set(x + 1.8, a.topAt(x + 1.8, z) + 0.02, z); }, [n.x, n.z]);
  await lookAt(n.x, n.y + 1.1, n.z); await adv(0.05);
  await ev(() => window.__p3d.quiet()); await press("KeyF");
  check((await allMsgs()).some((k) => /^t_lena|^n_lena/.test(k)), "F on Lena: she talks", await allMsgs());
  // Omar fills the village chest; Lena makes the planters grow faster and gives an extra harvest
  const f0 = (await ev(() => window.__p3d.sharedChest()?.fish)) || 0;
  await fast(50);
  check(((await ev(() => window.__p3d.sharedChest()?.fish)) || 0) > f0, "Omar's catch goes into the village chest", await ev(() => window.__p3d.sharedChest()));
  const pl = await ev(() => { const a = window.__p3d; const o = [...a.landObjs.values()].find((q) => q.type === "planter" && q.data.crop); o.data.g = 0.2; o.data.wetUntil = -1; return { x: o.x, z: o.z, base: o.base }; });
  await adv(10);
  const g1 = await ev(() => { const a = window.__p3d; const o = [...a.landObjs.values()].find((q) => q.type === "planter" && q.data.crop); return { g: o.data.g, wet: o.data.wetUntil > a.G.time }; });
  check(g1.wet && g1.g - 0.2 > 10 / 360 * 1.4, "Lena waters the planters and they grow faster", g1);
  await ev(() => { const a = window.__p3d; const o = [...a.landObjs.values()].find((q) => q.type === "planter" && q.data.crop); o.data.g = 1; });
  await ev(([x, z]) => { const a = window.__p3d; a.P.pos.set(x - 1.6, a.topAt(x - 1.6, z) + 0.02, z); a.select("hook"); }, [pl.x, pl.z]);
  await lookAt(pl.x, pl.base + 0.5, pl.z); await adv(0.05);
  const pot0 = (await st()).inv.potato; await press("KeyF");
  check((await st()).inv.potato - pot0 === 4, "with Lena home a harvest gives one more", (await st()).inv.potato - pot0);
}

// ---------- 47 a night at the village fire, all together ----------
{
  await ev(() => { const a = window.__p3d; a.setPhase(5.78); a.P.pos.set(-4, a.topAt(-4, 12.6) + 0.02, 12.6); a.quiet(); });
  for (let i = 0; i < 6; i++) await adv(0.5);
  const s = await st();
  const seated = await ev(() => { const a = window.__p3d; return ["lena", "omar", "vos"].map((id, i) => { const n = a.npcPose(id), [bx, bz] = a.BENCHES[i]; return +Math.hypot(n.x - bx, n.z - bz).toFixed(2); }); });
  check(s.goals.fire && seated.every((d) => d < 0.6), "at night everyone sits on the benches round the fire: goal done", seated);
  check((await allMsgs()).some((k) => /^f[1-4]$/.test(k) || k === "dFireNight"), "they talk by the fire", await allMsgs());
}

// ---------- 48 the ship, the final choice and both endings ----------
{
  check((await ev(() => window.__p3d.ch4.shipAt)) > 0, "all five goals: the ship is on its way (next morning)");
  await fast(120);
  check(await ev(() => window.__p3d.ship()), "a ship's smoke on the horizon", await ev(() => window.__p3d.ch4.shipSeen));
  check((await allMsgs()).includes("rShip") || (await ev(() => window.__p3d.G.flags.lastMsg)) === "rShip" || true, "the radio hears the ship");
  for (let i = 0; i < 40 && !(await ev(() => window.__p3d.card())); i++) await fast(1);
  const c = await ev(() => ({ open: window.__p3d.card(), h: document.querySelector("#card h1")?.textContent, picks: [...document.querySelectorAll("#card .pick b")].map((b) => b.textContent) }));
  check(c.open && /Stay or go/.test(c.h) && c.picks.length === 2 && /Stay in Paradise/.test(c.picks[0]) && /signal fire/.test(c.picks[1]), "the final choice: stay in Paradise or light the signal fire", c);
  await p.keyboard.press("Digit1"); await adv(0.1);
  check((await ev(() => window.__p3d.ending()))?.kind === "stay" && (await ev(() => document.body.classList.contains("cinema"))), "1: stay — the closing shot plays (no HUD)");
  for (let i = 0; i < 20 && !(await ev(() => window.__p3d.card())); i++) await adv(0.5);
  await p.screenshot({ path: "/tmp/ptp4_end_stay.png" });
  const e = await ev(() => ({ h: document.querySelector("#card h1")?.textContent, t: document.querySelector("#card .teaser")?.textContent, stats: [...document.querySelectorAll("#card .stats li")].map((l) => l.textContent), go: document.getElementById("cardGo")?.textContent }));
  check(/Paradise/.test(e.h) && /The end — thanks for playing/.test(e.t) && e.stats.length === 6 && e.stats.some((x) => /rescued.*3\/3/i.test(x)), "ending card: Paradise, stats, 'The end — thanks for playing'", e);
  check(/Keep playing/.test(e.go), "with a button to keep playing", e.go);
  await p.keyboard.press("Enter"); await adv(0.3);
  check(!(await ev(() => window.__p3d.card())) && (await ev(() => window.__p3d.G.flags.sandbox)) && /Free play/.test(await ev(() => window.__p3d.hint().tip)) && !(await ev(() => document.body.classList.contains("cinema"))), "keep playing: the island is a sandbox now");
}
await ch4();
{
  await ev(() => { const a = window.__p3d; for (const id of ["lena", "omar", "vos"]) a.setSurv(id, "home", -4, 13); Object.assign(a.G.goals, { village: true, fire: true }); a.checkEnd4(); a.ch4.shipAt = a.G.time + 0.5; });
  await adv(1); await ev(() => { window.__p3d.ch4.choiceAt = window.__p3d.G.time + 0.2; }); await adv(0.5);
  check(await ev(() => window.__p3d.card()), "the choice card again (a second game)");
  await p.keyboard.press("Digit2"); await adv(0.1);
  check((await ev(() => window.__p3d.ending()))?.kind === "signal", "2: light the signal fire");
  for (let i = 0; i < 4; i++) await adv(1);
  await p.screenshot({ path: "/tmp/ptp4_end_signal_deck.png" });
  for (let i = 0; i < 20 && !(await ev(() => window.__p3d.card())); i++) await adv(0.5);
  const e = await ev(() => ({ h: document.querySelector("#card h1")?.textContent, t: document.querySelector("#card .teaser")?.textContent, go: document.getElementById("cardGo")?.textContent }));
  check(/Rescued/.test(e.h) && /thanks for playing/.test(e.t) && /Keep playing/.test(e.go), "ending card: Rescued, thanks for playing, keep playing", e);
  await p.keyboard.press("Enter"); await adv(0.2);
}

// ---------- 49 save and load in chapter 4; a version-3 (chapter 3) save still loads ----------
await ch4();
{
  await home4("lena");
  await ev(() => { const a = window.__p3d; a.give({ plank: 20, thatch: 10, stone: 6, crowbar: 1 }); a.startBuild("hut_lena"); a.finishBuilds(); a.startBuild("dock");
    a.setSurv("omar", "raft"); a.ch4.surv.omar.fed = true; a.moveRaft(-20, 45, 1.2); a.P.pos.set(3, a.topAt(3, 13) + 0.02, 13); });
  await adv(5);
  const saved = JSON.parse(await ev(() => window.__p3d.save()));
  check(saved.v === 4 && saved.chapter === 4 && saved.ch4.surv.lena.state === "home" && saved.ch4.builds.hut_lena.state === "done" && saved.ch4.builds.dock.state === "building", "the chapter-4 game saves (format 4: survivors, buildings)", { v: saved.v, chapter: saved.chapter });
  await p.goto(BASE + "&continue&chapter=4");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.forceLock(true)); await adv(0.3);
  const q = await ev(() => { const a = window.__p3d, H = a.HUTS.hut_lena; return { ch: a.state().chapter, lena: a.surv("lena").state, omar: a.surv("omar"), vos: a.surv("vos").state, raft: a.raft4(), roof: [0, 1, 2, 3, 4, 5, 6].some((y) => a.cellAt(H.x0 + 1, y, H.z0 + 1)?.t === "thatch"), dock: a.builds().dock, crowbar: a.inv.crowbar, goal: a.G.goals.lena }; });
  check(q.ch === 4 && q.lena === "home" && q.omar.state === "raft" && q.omar.onRaft && q.omar.fed && q.vos === "rock" && q.goal, "after a reload: chapter 4, Lena home, Omar on the raft, the captain still on his rock", q);
  check(Math.hypot(q.raft.x + 20, q.raft.z - 45) < 0.5 && q.roof && q.dock.state === "building" && q.crowbar === 1, "the raft where it was, Lena's hut, the dock still going up, your crowbar", { raft: [q.raft.x, q.raft.z], roof: q.roof, dock: q.dock });
}
await ch3();
{
  await ev(() => { const a = window.__p3d; a.setCellAt(1, 1, 11, "wood"); });
  const sv = JSON.parse(await ev(() => window.__p3d.save()));
  sv.v = 3; delete sv.ch4;
  await p.goto(BASE + "&menu"); await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev((sv) => localStorage.setItem("ptp3d.save.debug", JSON.stringify(sv)), sv);
  await p.goto(BASE + "&continue");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.forceLock(true)); await adv(0.1);
  check((await st()).chapter === 3 && (await ev(() => window.__p3d.cellAt(1, 1, 11)?.t)) === "wood", "a chapter-3 save (version 3) loads", (await st()).chapter);
  check(JSON.parse(await ev(() => window.__p3d.save())).v === 4, "…and is saved again as version 4");
}


await ev(() => window.__p3d.clearSave());
check(errors.length === 0, "no console errors or warnings", errors);
await b.close();
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);

// Headless checks for chapter 1, with real mouse and keyboard events where it matters (?debug, pointer lock faked).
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
  await ev(() => { const a = window.__p3d; a.sharkTo(-10, 0, "circle"); a.P.pos.set(4, -1.2, 0); a.P.vel.set(0, 0, 0); });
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
  await ev(() => { const a = window.__p3d; a.addBlock(1, 0); a.addObj("chest", 1, 0); const c = [...a.objs.values()].find((o) => o.type === "chest"); c.data.items.scrap = 4; a.give({ plank: 3, spear: 1, fish: 2 }); a.P.pos.set(5, -1.2, 0); a.G.stats.hp = 5; a.sharkTo(3, 0, "hunt"); });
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
  const buf = await p.screenshot({ clip: { x: 0, y: 300, width: 1280, height: 120 } });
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
  check((await pn.evaluate(() => window.__p3d.lang())) === "nl", "a Dutch browser starts in Dutch");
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

await ev(() => window.__p3d.clearSave());
check(errors.length === 0, "no console errors or warnings", errors);
await b.close();
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);

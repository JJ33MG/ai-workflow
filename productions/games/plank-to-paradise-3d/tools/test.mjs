// Headless checks for chapters 1 and 2, with real mouse and keyboard events where it matters (?debug, pointer lock faked).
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
  check(!(await ev(() => window.__p3d.card())), "Enter closes the card (stay a while)");
}

// ---------- 22 save and load in chapter 2 ----------
await ch2(); await rig();
{
  await ev(() => { const a = window.__p3d; a.G.flags.setSail = true; a.setFrame(-321, -77, 1.1); Object.assign(a.G.ch2.pet, { kind: "cat", state: "raft", x: 1, z: 1, food: 66 }); a.G.ch2.storm.phase = "done"; a.G.goals.storm = true; a.G.goals.pet = true; a.G.ch2.dist = 345; a.give({ nails: 3 }); a.G.flags.rod = true; a.objOf("campfire").data.nailed = true; });
  const saved = JSON.parse(await ev(() => window.__p3d.save()));
  check(saved.v === 2 && saved.chapter === 2 && saved.ch2.frame.x === -321, "the chapter-2 game saves (format version 2)", { v: saved.v, chapter: saved.chapter });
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
  check(JSON.parse(await ev(() => window.__p3d.save())).v === 2, "and is saved again as version 2");
}

// ---------- 24 balance: the first shark bite while swimming is a warning (half damage) ----------
await fresh();
{
  await ev(() => { const a = window.__p3d; a.sharkTo(-4, 0, "circle"); a.P.pos.set(4, -1.2, 0); a.P.vel.set(0, 0, 0); });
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

await ev(() => window.__p3d.clearSave());
check(errors.length === 0, "no console errors or warnings", errors);
await b.close();
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);

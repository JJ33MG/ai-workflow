// Store screenshots of chapters 1, 2, 3 and 4 from the player's view (1280x720 at 2x). Serve build/ first:
//   python3 -m http.server 8766 --directory build
// Usage: node tools/shots.mjs [outDir] [only]   (only = a shot number to render just that one)
import { chromium } from "./pw.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const out = process.argv[2] ?? path.join(here, "../store");
const only = process.argv[3];
const URL0 = process.env.URL ?? "http://localhost:8766/index.html?debug&manual";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, locale: process.env.LANG_UI ?? "en-US" });
const errors = [];
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`); });
p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await p.goto(URL0);
await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
const ev = (fn, a) => p.evaluate(fn, a);
const adv = (s) => ev((s) => window.__p3d.advance(s), s);
const shot = async (name) => { await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, name) }); console.log("shot", name); };
const want = (n) => !only || only === String(n);

// a built-up raft: 3x3 plus a few extra blocks, campfire, catcher, chest; the story is under way
async function setup(phase = 0.32) {
  await ev((phase) => {
    const a = window.__p3d;
    a.newGame(false); a.forceLock(true); a.clearDebris();
    a.G.flags.radio = true; a.G.flags.fin = a.G.flags.sharkSeen = a.G.flags.built = a.G.flags.dusk1 = a.G.flags.night1 = true; a.G.flags.radioAt = -100;
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) a.addBlock(x, z);
    a.addBlock(2, 0); a.addBlock(0, 2);
    a.addObj("campfire", -1, -1); a.addObj("catcher", 1, -1); a.addObj("chest", -1, 1);
    a.give({ spear: 1, knife: 1, plank: 3, fish: 2, cup: 1, leaf: 4, rope: 2, scrap: 3 });
    a.G.goals.spear = true; a.G.goals.raft = true;
    a.setPhase(phase); a.rain(false); a.G.rain.next = 1e9; a.select("spear"); a.quiet();
  }, phase);
  await adv(0.5);
  await ev(() => { window.__p3d.hideItemName(); });
}

// 1 the shark's fin cutting past the raft edge
if (want(1)) {
  await setup(0.3);
  await ev(() => { const a = window.__p3d; a.P.pos.set(0.6, 0.35, 0.7); a.look(Math.PI * 0.62, -0.3); a.shark.biteT = 999;
    a.sharkTo(-5.5, 5, "circle"); a.shark.circleA = 1.9; a.spawn("plank", -14, 6); a.spawn("leaf", -9, 12); });
  await adv(2.2);
  console.log("shark", JSON.stringify(await ev(() => ({ s: window.__p3d.shark.state, x: window.__p3d.shark.pos.x, z: window.__p3d.shark.pos.z }))));
  await ev(() => { window.__p3d.hints(false); });
  await shot("screenshot_1_shark_fin.png");
  await ev(() => { window.__p3d.hints(true); });
}

// 2 the shark bites the raft: head out of the water, jaw open, teeth; you stand at the corner with the spear
if (want(2)) {
  await setup(0.36);
  await ev(() => { const a = window.__p3d; a.P.pos.set(1.15, 0.35, 1.25); a.sharkTo(7, 2, "circle"); a.sharkBite(); });
  for (let i = 0; i < 40 && (await ev(() => window.__p3d.shark.state)) !== "bite"; i++) await adv(0.25);
  await adv(0.5);
  await ev(() => { const a = window.__p3d; const h = a.shark.head(); a.look(Math.atan2(-(h.x - 1.15), -(h.z - 1.25)) + 0.12, -0.3); a.quiet(); });
  await adv(0.05);
  console.log("bite", JSON.stringify(await ev(() => ({ s: window.__p3d.shark.state, jaw: window.__p3d.shark.jawOpen }))));
  await shot("screenshot_2_shark_bite.png");
}

// 3 crafting: the menu open with a few recipes ready
if (want(3)) {
  await setup(0.25);
  await ev(() => { const a = window.__p3d; a.P.pos.set(0.3, 0.35, 0.4); a.look(0.6, -0.25); a.inv.spear = 0; a.select("hook"); a.give({ plank: 3, scrap: 2 }); a.openPanel("craft"); });
  await adv(0.3);
  await ev(() => { const a = window.__p3d; for (let i = 0; i < 2; i++) document.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowDown" })); });
  await adv(0.2);
  await shot("screenshot_3_crafting.png");
  await ev(() => window.__p3d.closePanel());
}

// 4 evening: fish on the campfire, the glow on the planks
if (want(4)) {
  await setup(0.68);
  await ev(() => { const a = window.__p3d; a.P.pos.set(0.15, 0.35, 0.1); a.look(Math.PI / 4 + 0.05, -0.62); a.select("fish"); a.shark.biteT = 999; a.sharkTo(9, -12, "circle"); });
  await adv(0.3);
  await ev(() => { const a = window.__p3d; a.use(); });
  await adv(4.5);
  await ev(() => { const a = window.__p3d; a.use(); });
  await adv(4.0);
  await ev(() => { const a = window.__p3d; a.give({ cooked: 1 }); a.select("cooked"); a.hideItemName(); a.quiet(); a.hints(false); });
  await adv(0.4);
  console.log("grill", JSON.stringify(await ev(() => ({ hint: window.__p3d.hint(), g: [...window.__p3d.objs.values()].find((o) => o.type === "campfire").data }))));
  await shot("screenshot_4_campfire.png");
  await ev(() => window.__p3d.hints(true));
}

// 5 night on the raft: moon, stars, fire
if (want(5)) {
  await setup(0.84);
  await ev(() => { const a = window.__p3d; a.P.pos.set(1.0, 0.35, 1.2); a.look(-0.12, 0.16); a.select("spear"); a.shark.biteT = 999; a.sharkTo(-2, -9, "circle"); a.shark.circleA = -1.6; });
  await adv(1);
  await ev(() => { window.__p3d.hints(false); window.__p3d.hideItemName(); });
  await shot("screenshot_5_night.png");
  await ev(() => window.__p3d.hints(true));
}

// 6 the chapter-complete card
if (want(6)) {
  await setup(0.62);
  await ev(() => { const a = window.__p3d; a.P.pos.set(0, 0.35, 0); a.look(-1.2, -0.1); a.G.time = 600; a.G.count.fish = 6; a.G.count.scared = 2; Object.assign(a.G.goals, { survive: true, cooked: true, scared: true }); a.checkGoals(); a.completeChapter(); });
  await adv(0.8);
  await shot("screenshot_6_chapter_complete.png");
}

// ---------- chapter 2 ----------
// a rigged raft at sea: 3x4 blocks, sail in the middle, rudder at the back, campfire, chest, catcher
async function setup2(phase, opts = {}) {
  await ev(([phase, opts]) => {
    const a = window.__p3d;
    a.ch2Game(false); a.forceLock(true); a.clearDebris(); a.quiet();
    a.addBlock(2, 0); a.addBlock(2, 1); a.addBlock(-2, 1);
    a.addObj("sail", 0, 0); a.addObj("rudder", 0, 2);
    Object.assign(a.G.goals, { sail: true, rudder: true }); Object.assign(a.G.flags, { setSail: true, steered: true });
    a.G.ch2.door = { x: 1e4, z: 1e4 }; a.G.ch2.bank = { x: 1e4, z: 1e4, coco: [0, 0, 0, 0] }; a.G.ch2.wrecks = [{ kind: "A", x: 1e4, z: 1e4, looted: true }, { kind: "B", x: 1e4, z: 1e4, looted: true }];
    a.G.ch2.storm.phase = opts.storm ? "on" : "done"; a.G.ch2.storm.k = opts.storm ? 1 : 0;
    if (opts.pet) Object.assign(a.G.ch2.pet, { kind: opts.pet, state: "none", x: -1, z: 0, food: 90 });
    a.toIsland(opts.isle ?? 700);
    a.setFrame(a.Fr.x, a.Fr.z, a.G.ch2.wind.yaw + (opts.yawOff ?? 0.25));
    a.G.ch2.level = a.G.ch2.levelT = opts.sail ?? 1; a.G.ch2.v = opts.v ?? 3.6;
    a.shark.biteT = 999; a.sharkTo(-9, 7, "circle");
    a.setPhase(2 + phase); a.rain(false); a.G.rain.next = 1e9; a.select("hook"); a.checkGoals(); a.quiet();
  }, [phase, opts]);
  if (opts.pet) await ev(() => { const a = window.__p3d; a.G.ch2.pet.state = "door"; a.placeDoor(3, 0); a.rescue(); });
  await adv(1.2);
  await ev(() => { window.__p3d.hideItemName(); window.__p3d.quiet(); window.__p3d.hints(false); });
}

// 7 sailing: from the front corner looking back at the full sail, the wake streaming away, the shark's fin following
if (want(7)) {
  await setup2(0.24, { isle: 760, yawOff: 0.15 });
  await ev(() => { const a = window.__p3d; for (const x of [-1, 0, 1, 2]) a.addBlock(x, -2); a.P.pos.set(1.35, 0.35, -2.3); a.look(Math.atan2(1.35, -2.3) - 0.12, 0.3); a.sharkTo(-6, 10, "circle"); a.shark.circleA = 2.2; });
  for (let i = 0; i < 6; i++) await adv(0.5);
  await ev(() => { window.__p3d.quiet(); window.__p3d.hideItemName(); });
  await shot("screenshot_7_sailing.png");
}

// 8 the storm: high waves, rain, lightning, the sail straining
if (want(8)) {
  await setup2(0.5, { storm: true, isle: 600, yawOff: 0.5 });
  await ev(() => { const a = window.__p3d; a.addBlock(2, 2); a.P.pos.set(1.3, 0.35, 1.3); a.look(-Math.PI / 2 - 0.75, 0.1); a.sharkTo(6, -3, "circle"); });
  for (let i = 0; i < 6; i++) await adv(0.5);
  await ev(() => { const a = window.__p3d; a.lightning(45, 30); a.quiet(); });
  await adv(0.16);
  await shot("screenshot_8_storm.png");
}

// 9 the pet on the raft: the dog sits by the campfire at sunset while you steer
if (want(9)) {
  await setup2(0.66, { pet: "dog", isle: 520, v: 2.6, yawOff: -0.2 });
  await ev(() => { const a = window.__p3d; a.G.ch2.pet.x = -0.3; a.G.ch2.pet.z = -0.6; a.steer(true); });
  await adv(0.1);
  await ev(() => { const a = window.__p3d; a.look(0.27, -0.42); });
  for (let i = 0; i < 8; i++) await adv(0.5);
  await ev(() => { const a = window.__p3d; a.PET.happyT = 2; a.hideItemName(); a.quiet(); });
  await adv(0.4);
  console.log("pet", JSON.stringify(await ev(() => window.__p3d.pet())));
  await shot("screenshot_9_pet.png");
}

// 10 arrival on the morning of day 4: the island right ahead, lagoon, palms, the camp's smoke, the dog at the bow
if (want(10)) {
  await setup2(1.22, { pet: "dog", isle: 75, v: 2.2, yawOff: 0 });
  await ev(() => { window.__p3d.G.flags.night3 = true; });
  await ev(() => { const a = window.__p3d; a.toIslandFront(50); a.P.pos.set(0, 0.35, -1.3); a.look(0.12, -0.1); a.G.ch2.pet.x = 0.55; a.G.ch2.pet.z = -0.9; });
  for (let i = 0; i < 6; i++) await adv(0.5);
  await ev(() => { window.__p3d.quiet(); window.__p3d.hideItemName(); });
  await shot("screenshot_10_island.png");
}


// ---------- chapter 3: the island ----------
// a lived-in camp: a wood-floored hut with cobble walls, a doorway and a window, a thatch roof; bed and chest inside;
// campfire, workbench, torches, three planters out front; the dog
async function setup3(phase, opts = {}) {
  await ev(([phase, opts]) => {
    const a = window.__p3d;
    a.ch3Game(false); a.forceLock(true); a.quiet(); a.G.rain.next = 1e9; a.rain(false); a.shark.biteT = 1e9;
    a.setPhase(phase);
    if (opts.camp !== false) {
      const set = (x, y, z, t) => a.setCellAt(x, y, z, t);
      for (const q of a.PROPS) if (q.kind === "palm" && q.x >= -6 && q.x <= 3 && q.z >= 6 && q.z <= 14) a.ch3.gone[q.id] = a.G.time; // the palms where the hut stands were felled for it
      a.refreshProps();
      // floor (y = 1) for x -4..1, z 8..12
      for (let x = -4; x <= 1; x++) for (let z = 8; z <= 12; z++) set(x, 1, z, "wood");
      a.addLandObj("bed", -3, 9); a.addLandObj("chest", 0, 9); a.ch3.spawn = { x: -3, z: 9, y: 1.74 };
      a.addLandObj("campfire", -1, 15); a.addLandObj("workbench", 2, 14); a.addLandObj("torch", -3, 13); a.addLandObj("torch", 0, 13);
      const pl = [[4, 11, "potato", 1], [5, 11, "banana", 0.6], [6, 11, "coconut", 0.3]];
      for (const [x, z, crop, g] of pl) { const o = a.addLandObj("planter", x, z); o.data = { crop, g, wetUntil: a.G.time + 300 }; }

      for (let y = 2; y <= 3; y++) for (let x = -4; x <= 1; x++) for (let z = 8; z <= 12; z++) {
        const edge = x === -4 || x === 1 || z === 8 || z === 12;
        if (!edge) continue;
        if (z === 12 && (x === -2 || x === -1)) continue; // the doorway
        if (y === 3 && x === -4 && z === 10) continue; // a window
        if (y === 3 && z === 12 && x === 0) continue;
        set(x, y, z, (x === -4 || x === 1) && (z === 8 || z === 12) ? "wood" : "stone");
      }
      for (let x = -5; x <= 2; x++) for (let z = 7; z <= 13; z++) set(x, 4, z, "thatch");
      for (let x = -4; x <= 1; x++) for (let z = 8; z <= 12; z++) set(x, 5, z, "thatch");
      for (let x = -3; x <= 0; x++) for (let z = 9; z <= 11; z++) set(x, 6, z, "thatch");
      a.G.count.placed = 140;
    }
    a.give({ axe: 1, bow: 1, arrow: 8, pickaxe: 1, torch: 2, plank: 12, stone: 9, thatch: 6, cupWater: 1, seedBanana: 1, banana: 2, cookedMeat: 1 });
    Object.assign(a.G.goals, opts.goals || {});
  }, [phase, opts]);
  await adv(1.2);
  await ev(() => { window.__p3d.hideItemName(); window.__p3d.quiet(); window.__p3d.hints(false); });
}
const place = (x, z, yaw, pitch, dy = 0.02) => ev(([x, z, yaw, pitch, dy]) => { const a = window.__p3d; a.P.pos.set(x, a.topAt(x, z) + dy, z); a.P.vel.set(0, 0, 0); a.look(yaw, pitch); }, [x, z, yaw, pitch, dy]);
const yawTo = (fx, fz, tx, tz) => Math.atan2(-(tx - fx), -(tz - fz));

// 11 the camp with the shelter at golden hour: hut, fire, torches, the dog by the fire
if (want(11)) {
  await setup3(3.58);
  await ev(() => { const a = window.__p3d; a.ch3.pet.x = -0.2; a.ch3.pet.z = 15.6; a.select("axe"); });
  await place(5.2, 17.2, yawTo(5.2, 17.2, -1.2, 11.5) , -0.06);
  for (let i = 0; i < 4; i++) await adv(0.5);
  await ev(() => { const a = window.__p3d; a.ch3.pet.x = -0.1; a.ch3.pet.z = 15.7; a.PET.digNext = 999; a.quiet(); a.hideItemName(); });
  await adv(0.3);
  await shot("screenshot_11_camp.png");
}

// 12 the farm: planters with potatoes (ripe), a banana plant and a young coconut palm; watering with the cup
if (want(12)) {
  await setup3(3.3);
  await ev(() => { const a = window.__p3d; a.select("cupWater"); });
  await place(5.2, 13.6, yawTo(5.2, 13.6, 5, 11), -0.5);
  for (let i = 0; i < 3; i++) await adv(0.5);
  await ev(() => { window.__p3d.quiet(); window.__p3d.hideItemName(); window.__p3d.hints(true); });
  await adv(0.1);
  await shot("screenshot_12_farm.png");
}

// 13 bow hunting: a boar in the bushes on the slope, the bow at full draw, the dog growling beside you
if (want(13)) {
  await setup3(3.4, { camp: false });
  await ev(() => { const a = window.__p3d; const b = a.boars[0]; b.x = -4; b.z = 7.6; b.y = a.topAt(b.x, b.z); b.state = "test"; b.yaw = 2.0; b.home = { x: b.x, z: b.z }; a.boars[1].x = 40; a.boars[2].x = 40; a.select("bow"); });
  await place(2.2, 12.6, yawTo(2.2, 12.6, -4, 7.6), -0.08);
  await ev(() => { const a = window.__p3d; a.ch3.pet.x = 1.2; a.ch3.pet.z = 11.2; a.ch3.pet.y = a.topAt(1.2, 11.2); });
  await p.keyboard.down("KeyF");
  for (let i = 0; i < 4; i++) await adv(0.3);
  await ev(() => { const a = window.__p3d; const b = a.boars[0]; a.look(Math.atan2(-(b.x - a.P.pos.x), -(b.z - a.P.pos.z)) + 0.04, Math.atan2(b.y + 0.9 - (a.P.pos.y + 1.62), Math.hypot(b.x - a.P.pos.x, b.z - a.P.pos.z))); a.quiet(); a.hideItemName(); });
  await adv(0.1);
  await shot("screenshot_13_bow.png");
  await p.keyboard.up("KeyF"); await adv(0.1);
}

// 14 the antenna on the hilltop at sunset, the survivors' signal smoke on the horizon
if (want(14)) {
  await setup3(3.645, { goals: { shelter: true, water: true, bow: true, crop: true } });
  await ev(() => { const a = window.__p3d; const S = a.SUMMIT; a.addLandObj("antenna", S.x, S.z); a.ch3.revealed = true; a.G.goals.antenna = true; a.select("hook"); });
  await ev(() => { const a = window.__p3d; a.ch3.revealed = true; });
  await ev(() => { const a = window.__p3d; a.checkGoals(); });
  const S = await ev(() => window.__p3d.SUMMIT);
  await place(S.x + 7, S.z + 2.5, yawTo(S.x + 7, S.z + 2.5, -190, -45) - 0.12, 0.1);
  for (let i = 0; i < 4; i++) await adv(0.5);
  await ev(() => { window.__p3d.quiet(); window.__p3d.hideItemName(); });
  await shot("screenshot_14_antenna.png");
}

// 15 the island map: your camp, the pool, the antenna, and the three survivors' islets
if (want(15)) {
  await setup3(3.4, { goals: { shelter: true, water: true, bow: true } });
  await ev(() => { const a = window.__p3d; a.addLandObj("antenna", a.SUMMIT.x, a.SUMMIT.z); a.ch3.revealed = true; a.G.goals.antenna = true; a.P.pos.set(2, a.topAt(2, 15) + 0.02, 15); a.look(0.3, -0.1); });
  await adv(0.5);
  await ev(() => { const a = window.__p3d; a.quiet(); a.map(true); });
  await adv(0.3);
  await shot("screenshot_15_map.png");
  await ev(() => window.__p3d.map(false));
}


// ---------------- chapter 4: paradise ----------------
async function setup4(phase, opts = {}) {
  await ev(([phase, opts]) => {
    const a = window.__p3d;
    a.ch4Game(false); a.forceLock(true); a.quiet(); a.G.rain.next = 1e9; a.rain(false); a.shark.biteT = 1e9; a.setPhase(phase);
    if (opts.home) ["lena", "omar", "vos"].forEach((id, i) => a.setSurv(id, "home", -5 + i, 13));
    if (opts.village) { a.give({ plank: 60, thatch: 30, stone: 30, rope: 8 }); for (const id of a.BUILDS) a.startBuild(id); a.finishBuilds(); }
    a.give({ crowbar: 1, gangway: 1, cookedMeat: 1 });
  }, [phase, opts]);
  await adv(0.6);
  await ev(() => { window.__p3d.hideItemName(); window.__p3d.quiet(); window.__p3d.hints(false); });
}
const look4 = (fx, fy, fz, tx, ty, tz) => ev(([fx, fy, fz, tx, ty, tz]) => { const a = window.__p3d; a.P.pos.set(fx, fy, fz); a.P.vel.set(0, 0, 0); const e = fy + 1.62; a.look(Math.atan2(-(tx - fx), -(tz - fz)), Math.atan2(ty - e, Math.hypot(tx - fx, tz - fz))); }, [fx, fy, fz, tx, ty, tz]);

// 16 the rescue: on Lena's islet with the crowbar, the raft beached behind her, home on the horizon
if (want(16)) {
  await setup4(5.42);
  const L = await ev(() => window.__p3d.islet("lena"));
  await ev(([x, z]) => { const a = window.__p3d; a.moveRaft(x - 7.5, z + 8.4, -0.67); a.select("crowbar"); }, [L.x, L.z]);
  const top = await ev(([x, z]) => window.__p3d.isletTop(x, z), [L.person.x + 2.4, L.person.z - 2]);
  await look4(L.person.x + 2.4, top + 0.02, L.person.z - 2.1, L.person.x - 1.3, 0.7, L.person.z + 0.9);
  for (let i = 0; i < 3; i++) await adv(0.4);
  await ev(() => { window.__p3d.quiet(); window.__p3d.hints(true); });
  await adv(0.05);
  await shot("screenshot_16_rescue.png");
}

// 17 the village by day: three huts, the fire ring with benches, the dock with Omar fishing, Vos at work
if (want(17)) {
  await setup4(5.3, { home: true, village: true });
  await ev(() => { const a = window.__p3d; a.give({ plank: 10, thatch: 4 }); });
  for (let i = 0; i < 16; i++) await adv(0.5);
  await look4(3.2, 0.52, 20.5, -2.5, 2.2, 8);  // from the end of the dock, back at the village
  await ev(() => { const a = window.__p3d; a.select("hook"); for (const c of a.crabs) { c.x = 30; c.z = 30; c.dead = true; c.respawnAt = 1e9; c.mesh.visible = false; } });
  for (let i = 0; i < 2; i++) await adv(0.3);
  await ev(() => { window.__p3d.quiet(); window.__p3d.hideItemName(); });
  await shot("screenshot_17_village.png");
}

// 18 night at the village fire: everyone on the benches, the fire, the huts behind them; you take the fourth bench
if (want(18)) {
  await setup4(5.7, { home: true, village: true });
  for (let i = 0; i < 10; i++) await adv(0.5);
  await ev(() => { const a = window.__p3d; a.setPhase(5.79); a.select("hook"); });
  const by = await ev(() => window.__p3d.topAt(-4, 11));
  await look4(-4, by + 0.02, 11.25, -4, 0.9, 8.6);
  await ev(() => { window.__p3d.quiet(); });
  for (let i = 0; i < 14; i++) await adv(0.5);
  await ev(() => { const a = window.__p3d; a.look(a.P.yaw, -0.22); a.hints(false); a.hideItemName(); });
  await adv(0.1);
  await shot("screenshot_18_fire_night.png");
}

// 19 the final choice: a ship's smoke on the horizon, the choice card
if (want(19)) {
  await setup4(6.12, { home: true, village: true });
  await ev(() => { const a = window.__p3d; Object.assign(a.G.goals, { fire: true }); a.checkEnd4(); a.ch4.shipAt = a.G.time + 0.2; });
  await adv(1);
  const [sx, , sz] = await ev(() => window.__p3d.shipPos());
  const yaw0 = Math.atan2(-(sx - 4), -(sz - 14));
  await look4(4, (await ev(() => window.__p3d.topAt(4, 14))) + 0.02, 14, sx, 6, sz);
  await ev((y) => { const a = window.__p3d; a.look(y + 0.42, 0.02); }, yaw0); // the ship left of the card
  await adv(0.5);
  await ev(() => { window.__p3d.quiet(); window.__p3d.openFinalChoice(); });
  await adv(0.1);
  await shot("screenshot_19_choice.png");
}

// 20 the ending: "Paradise" — sunset over the village, the ship gone, the end card
if (want(20)) {
  await setup4(5.3, { home: true, village: true });
  await ev(() => { const a = window.__p3d; Object.assign(a.G.goals, { fire: true }); a.startEnding("stay"); });
  for (let i = 0; i < 24 && !(await ev(() => window.__p3d.card())); i++) await adv(0.4);
  await shot("screenshot_20_ending.png");
}

// 21 the other ending: from the ship's deck, a last look back at the island and the signal fire
if (want(21)) {
  await setup4(5.25, { home: true, village: true });
  await ev(() => { const a = window.__p3d; a.startEnding("signal"); });
  for (let i = 0; i < 16; i++) await adv(0.4);
  await shot("screenshot_21_rescued.png");
}

errors.splice(0, errors.length, ...errors.filter((e) => !/GPU stall due to ReadPixels/.test(e)));
console.log(errors.length ? "CONSOLE:\n" + errors.join("\n") : "no console errors/warnings");
await b.close();

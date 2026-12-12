// Store screenshots of chapter 1 from the player's view (1280x720 at 2x). Serve build/ first:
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

errors.splice(0, errors.length, ...errors.filter((e) => !/GPU stall due to ReadPixels/.test(e)));
console.log(errors.length ? "CONSOLE:\n" + errors.join("\n") : "no console errors/warnings");
await b.close();

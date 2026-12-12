// Store screenshots at deviceScaleFactor 2 (1280x720 CSS -> 2560x1440): crash, onboarding, a grown raft by day,
// night storm, shark, crafting menu, the floating backpack. Prepared saves set the scene; the ?debug hook freezes moments.
// Usage: (serve build/ on :8765) node tests/shots.mjs [outdir]
import { chromium } from "../tools/pw.mjs";
import { newState, serialize, SAVE_KEY } from "../src/logic/save.js";
import { placeTile, placeObject } from "../src/logic/raft.js";
import { DAY_SECONDS } from "../src/logic/clock.js";

const OUT = process.argv[2] ?? new globalThis.URL("../store/", import.meta.url).pathname;
const URL = "http://localhost:8765/index.html?debug";
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const errors = [];

function grown({ hour = 12, goal = 7 } = {}) {
  const s = newState("woman");
  s.introSeen = true; s.goal = goal;
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [2, 1], [-2, 0], [0, 2], [1, 2]]) placeTile(s.raft, x, y);
  placeObject(s.raft, -1, -1, "catcher"); s.raft.objects["-1,-1"].water = 3;
  placeObject(s.raft, 1, -1, "grill"); s.raft.objects["1,-1"].cook = { left: 4 };
  placeObject(s.raft, -1, 1, "chest");
  placeObject(s.raft, 2, 1, "bed");
  s.inv = { plank: 7, leaf: 5, rope: 3, plastic: 4, scrap: 3, coconut: 2, fish: 2, rod: 1, spear: 1, tile: 2 };
  s.crafted = { rope: 4, tile: 6, catcher: 1, rod: 1, grill: 1, chest: 1, bed: 1 };
  s.flags = { hookedCrate: true, caughtFish: true, cookedFish: true, firstRain: true };
  s.t = ((hour / 24 - 7 / 24 + 1) % 1) * DAY_SECONDS;
  s.rain = { left: 0, next: 999 };
  s.player = { x: 20, y: 6 };
  return s;
}

async function page(save) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(URL);
  await p.evaluate(([k, v]) => { if (v) localStorage.setItem(k, v); else localStorage.clear(); }, [SAVE_KEY, save ? serialize(save) : null]);
  await p.reload();
  return p;
}
const shot = async (p, name) => { await p.screenshot({ path: `${OUT}${name}.png` }); console.log("saved", name); };
const start = async (p) => {
  await p.waitForSelector("#continue", { timeout: 30000 }); await p.click("#continue");
  await p.waitForFunction(() => window.__ptp?.scene?.sys.isActive(), null, { timeout: 30000 });
  await p.waitForTimeout(3000);
};

// 1. crash
{
  const p = await page(null);
  await p.waitForSelector("#newgame", { timeout: 30000 });
  await p.click("#newgame"); await p.click('[data-who="man"]');
  await p.waitForFunction(() => { const s = window.__ptpGame.scene.getScene("intro"); return s.time.now > 0 && s.children.list.some((c) => c.texture?.key === "plane" && c.x > -260); }, null, { timeout: 60000, polling: 100 });
  await shot(p, "screenshot_1_crash");
  await p.close();
}
// 2. onboarding: the hand on the first crate
{
  const s = newState("woman"); s.introSeen = true;
  const p = await page(s);
  await start(p);
  await p.evaluate(() => { const sc = window.__ptp.scene; sc.starter.x = -230; sc.starter.y = 60; sc.starter.vx = 0; sc.hud.banner("", null, 1); });
  await p.waitForTimeout(2500);
  await shot(p, "screenshot_2_onboarding");
  await p.close();
}
// 3. grown raft by day, hook out with a catch
{
  const p = await page(grown({ hour: 11 }));
  await start(p);
  await p.evaluate(() => {
    const sc = window.__ptp.scene; sc.select("hook");
    const h = sc.hook; h.level = 1; h.mode = "water"; h.x = -250; h.y = -60; h.img.setVisible(true);
    const d = sc.debris.spawn("barrel", -250, -60); d.caught = true; h.carry.push(d);
    sc.player.want = Math.PI + 0.2;
  });
  await p.waitForTimeout(2500);
  await shot(p, "screenshot_3_raft_day");
  // 6. crafting menu over the same raft
  await p.evaluate(() => window.__ptp.scene.action("craft"));
  await p.waitForTimeout(800);
  await shot(p, "screenshot_6_crafting");
  await p.close();
}
// 4. night storm
{
  const s = grown({ hour: 21.3, goal: 10 }); s.storm = { phase: "active", left: 50 }; s.raft.objects["1,-1"].cook = { left: 6 };
  const p = await page(s);
  await start(p);
  await p.evaluate(() => { const sc = window.__ptp.scene; sc.weather.storm = 1; sc.weather.rainAmt = 1; sc.wave = 99; sc.bolt = 99; });
  await p.waitForTimeout(1500);
  await shot(p, "screenshot_4_night_storm");
  await p.close();
}
// 5. shark biting an outer tile, player with the spear
{
  const s = grown({ hour: 15.5, goal: 8 }); s.shark = { active: true, calm: 0, seen: true };
  delete s.raft.tiles["1,2"];
  s.player = { x: 70, y: 110 };
  const p = await page(s);
  await start(p);
  await p.evaluate(() => {
    const sc = window.__ptp.scene, sh = sc.shark;
    sh.mode = "bite"; sh.target = "0,2"; sh.side = { dx: 1, dy: 0 }; sh.x = 100; sh.y = 128; sh.dir = Math.PI; sh.biteT = 0.2;
    window.__ptp.st.raft.tiles["0,2"].hp = 45;
    sc.select("spear"); sc.player.want = 0.9; sc.player.x = 40; sc.player.y = 100;
    sc.updateHints = () => { sc.hud.hand(null); sc.hud.pulse(null); };
  });
  await p.waitForTimeout(2200);
  await shot(p, "screenshot_5_shark");
  await p.close();
}
// 7. the floating backpack after passing out
{
  const s = grown({ hour: 17.5, goal: 10 }); s.bundle = { items: { plank: 5, rope: 2, spear: 1 }, x: 230, y: -150, left: 151 };
  s.inv = {};
  const p = await page(s);
  await start(p);
  await p.waitForTimeout(1500);
  await shot(p, "screenshot_7_backpack");
  await p.close();
}
// 8. phone, touch layout (portrait 390x844)
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(URL);
  await p.evaluate(([k, v]) => localStorage.setItem(k, v), [SAVE_KEY, serialize(grown({ hour: 9.5 }))]);
  await p.reload();
  await p.waitForSelector("#continue", { timeout: 30000 }); await p.tap("#continue");
  await p.waitForFunction(() => window.__ptp?.scene?.sys.isActive(), null, { timeout: 30000 });
  await p.waitForTimeout(3000);
  await shot(p, "screenshot_8_phone");
  await ctx.close();
}
console.log(errors.length ? `console errors: ${errors.join(" | ")}` : "no console errors");
await b.close();

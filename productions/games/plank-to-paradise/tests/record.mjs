// Records a ~40 s gameplay clip (crash, hooking, crafting, building, shark, storm) with Playwright's video,
// then muxes the game's ocean music under it (Playwright video has no sound).
// Usage: (serve build/ on :8765) node tests/record.mjs [out.mp4]
import { chromium } from "../tools/pw.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new globalThis.URL(import.meta.url).pathname);
const out = process.argv[2] ?? path.join(here, "../store/preview_gameplay_1280x720.mp4");
const dir = mkdtempSync("/tmp/claude-0/ptp-rec-");
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir, size: { width: 1280, height: 720 } } });
const p = await ctx.newPage();
const t0 = Date.now();
const ev = (fn, a) => p.evaluate(fn, a);
const wait = (ms) => p.waitForTimeout(ms);
const scr = (x, y) => ev(([x, y]) => window.__ptp.screen(x, y), [x, y]);
async function until(fn, ms, a) { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(fn, a)) return true; await wait(60); } return false; }

async function hookAt(target, hold) {
  await ev(() => window.__ptp.scene.select("hook"));
  let t = await ev(target), s = await scr(t.x, t.y);
  await p.mouse.move(s.x, s.y, { steps: 6 }); await p.mouse.down();
  const pl = await ev(() => ({ x: window.__ptp.scene.player.x, y: window.__ptp.scene.player.y }));
  const h = hold ?? Math.max(80, ((Math.hypot(t.x - pl.x, t.y - pl.y) - 70) / 250) * 1000) + 30;
  await until((h) => window.__ptp.scene.hook.charge * 1000 >= h, 3000, h);
  t = await ev(target); s = await scr(t.x, t.y); await p.mouse.move(s.x, s.y);
  await p.mouse.up();
  await until(() => window.__ptp.scene.hook.mode === "water", 4000);
  await wait(250);
  await p.mouse.down(); await until(() => window.__ptp.scene.hook.mode === "idle", 12000); await p.mouse.up();
}
const nearest = () => {
  const s = window.__ptp.scene, pl = s.player;
  const d = s.debris.list.filter((d) => !d.caught && Math.hypot(d.x - pl.x, d.y - pl.y) < 300 && d.x < pl.x + 200).sort((a, b) => Math.hypot(a.x - pl.x, a.y - pl.y) - Math.hypot(b.x - pl.x, b.y - pl.y))[0];
  return d ? { x: d.x + d.vx * 0.45, y: d.y } : { x: pl.x - 220, y: pl.y + 40 };
};

await p.goto("http://localhost:8765/index.html?debug");
await ev(() => localStorage.clear());
await p.reload();
await p.waitForSelector("#newgame", { timeout: 30000 });
await wait(1200);
await p.click("#newgame"); await wait(700); await p.click('[data-who="woman"]');
await wait(9600);
await p.click("#skip");
await p.waitForFunction(() => window.__ptp?.scene?.sys.isActive(), null, { timeout: 15000 });
const tGame = Date.now() - t0;
await wait(1800);
await hookAt(() => { const c = window.__ptp.scene.starter; return { x: c.x, y: c.y }; });
await hookAt(nearest);
await ev(() => window.__ptp.give({ plank: 6, leaf: 6, plastic: 4, scrap: 4 }));
await p.click("#craft"); await wait(500);
await p.click('[data-recipe="rope"] button'); await wait(250);
await p.click('[data-recipe="tile"] button'); await wait(200); await p.click('[data-recipe="tile"] button'); await wait(200); await p.click('[data-recipe="tile"] button');
await wait(350); await p.click(".panel .x");
for (const [x, y] of [[1, 0], [-1, 0], [0, 1]]) { const s = await scr(x * 64, y * 64); await p.mouse.move(s.x, s.y, { steps: 4 }); await wait(120); await p.mouse.click(s.x, s.y); await wait(250); }
await ev(() => window.__ptp.give({ plank: 4, plastic: 3, rope: 2, scrap: 2 }));
await p.click("#craft"); await wait(400); await p.click('[data-recipe="grill"] button'); await wait(300); await p.click(".panel .x");
{ const s = await scr(64, 0); await p.mouse.move(s.x, s.y, { steps: 4 }); await wait(150); await p.mouse.click(s.x, s.y); }
await wait(500);
// shark
await ev(() => { const st = window.__ptp.st; st.goal = 8; st.crafted.spear = 1; st.inv.spear = 1; st.shark.active = true; st.shark.calm = 0; st.shark.seen = true; });
await until(() => window.__ptp.scene.shark.mode === "circle", 5000);
await wait(1500);
await ev(() => { window.__ptp.scene.shark.timer = 0; });
await until(() => window.__ptp.scene.shark.mode === "approach", 3000);
await ev(() => { const sh = window.__ptp.scene.shark; const [x, y] = sh.target.split(",").map(Number); sh.x = x * 64 + sh.side.dx * 230 + sh.side.dy * 60; sh.y = y * 64 + sh.side.dy * 230 + sh.side.dx * 60; });
await until(() => window.__ptp.scene.shark.mode === "bite", 12000);
const target = await ev(() => window.__ptp.scene.shark.target);
await ev((t) => { const [x, y] = t.split(",").map(Number); window.__ptp.scene.player.teleport(x * 64 * 0.6, y * 64 * 0.6); }, target);
await ev(() => window.__ptp.scene.select("spear"));
await wait(800);
for (let i = 0; i < 10 && !(await ev(() => window.__ptp.st.flags.sharkDriven)); i++) {
  const sh = await ev(() => ({ x: window.__ptp.scene.shark.x, y: window.__ptp.scene.shark.y }));
  const s = await scr(sh.x, sh.y); await p.mouse.move(s.x, s.y, { steps: 3 }); await p.mouse.click(s.x, s.y); await wait(500);
}
await wait(1000);
// storm at dusk
await ev(() => { const st = window.__ptp.st; st.t = 420 * ((19.6 / 24) - (7 / 24)); st.storm = { phase: "warning", left: 1.5 }; window.__ptp.scene.select("hook"); });
await wait(1800);
await ev(() => { window.__ptp.scene.wave = 0.5; window.__ptp.scene.bolt = 1.2; });
await wait(5000);
const tEnd = Date.now() - t0;
await ctx.close(); await b.close();

const webm = path.join(dir, readdirSync(dir).find((f) => f.endsWith(".webm")));
const music = path.join(here, "../assets/music/ocean.mp3");
const start = Math.max(0, tGame / 1000 - 6.5);  // keep the plane going down, the splash and the plank
const dur = Math.min(45, tEnd / 1000 - start);
execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(start), "-t", String(dur), "-i", webm, "-i", music,
  "-filter_complex", `[1:a]atrim=0:${dur},afade=t=in:d=1,afade=t=out:st=${dur - 2}:d=2,loudnorm=I=-16:TP=-1.5[a]`,
  "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-r", "30", "-c:a", "aac", "-b:a", "128k", "-shortest", out]);
console.log("clip", out, `${dur.toFixed(1)} s`);

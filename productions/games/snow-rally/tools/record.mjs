// Records real play (automatic driver that also pulls the handbrake) frame by frame: works at any speed of the machine.
// node tools/record.mjs outDir fps w h q "from:seconds,from:seconds" [every]   (from = metres along the stage)
import { launch, serve } from "./pw.mjs";
import { mkdirSync } from "node:fs";
const [out, fps = "30", w = "1280", hh = "720", qu = "3", plan = "30:6", every = "1"] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const S = await serve(), b = await launch(), p = await b.newPage({ viewport: { width: +w, height: +hh } }); p.on("pageerror", (e) => console.log("PAGE", e)); await p.goto(`${S.url}index.html?dev=1&q=${qu}`); await p.waitForFunction(() => window.__rally?.state === "title", null, { timeout: 240000 });
await p.evaluate(() => { let hold = 0; const R = __rally; R.auto = (me, drive, T) => { const i = drive(me), k = T.K[Math.min(T.n - 1, Math.round((me.s + me.speed * 0.35) / 2))]; if (Math.abs(k) > 0.017 && me.speed > 25 && hold <= 0) hold = 34; hold--; if (hold > 12) { i.hand = true; i.brake = 0; i.steer = Math.sign(k); } return i; }; });
let n = 0; const t0 = Date.now();
for (const part of plan.split(",")) { const [from, sec] = part.split(":").map(Number);
  await p.evaluate((from) => { const R = __rally; if (R.state === "title" || R.me.s > from) R.begin(); R.noDraw = true; if (from > 30) { while (R.me.s < from - 60 && R.state !== "done") R.run(1); while (R.me.s < from && R.state !== "done") R.frame(1 / 60); } R.noDraw = false; }, from);
  for (let f = 0; f < sec * fps; f++) { const draw = f % +every === 0; await p.evaluate(([dt, draw]) => { const R = __rally; R.noDraw = !draw; R.frame(dt); for (const a of document.getAnimations()) { a.pause(); a.currentTime = (a.currentTime ?? 0) + dt * 1000; } }, [1 / fps, draw]); if (draw) await p.screenshot({ path: `${out}/${String(n++).padStart(4, "0")}.jpg`, type: "jpeg", quality: 93 }); } console.log(part, n, Date.now() - t0, "ms"); }
await b.close(); S.close();

// Screenshots at places on the stage. node tools/shots.mjs outDir [q=3] [w=1280] [h=720] [stage=aurora|canyon|ring|daily] s1 s2 ... ("title" also works)
import { launch, serve } from "./pw.mjs";
import { mkdirSync } from "node:fs";
const [out, qu = "3", w = "1280", hh = "720", stage = "aurora", ...at] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const S = await serve(), b = await launch(), p = await b.newPage({ viewport: { width: +w, height: +hh } }); const log = []; p.on("console", (m) => { if (process.env.V) console.log(m.text().slice(0, 1500)); if (m.type() !== "log") log.push(m.type() + " " + m.text().slice(0, 900)); }); p.on("pageerror", (e) => log.push("PAGE " + (e.stack || e).slice(0, 900)));
await p.addInitScript(() => addEventListener('unhandledrejection', () => (window.__err = 1))); const t0 = Date.now(); await p.goto(`${S.url}index.html?dev=auto&q=${qu}&stage=${stage}`);
try { await p.waitForFunction(() => window.__rally || window.__err, null, { timeout: 240000 }); } catch (e) { console.log("NOT READY", log.join("\n")); await b.close(); S.close(); process.exit(1); }
console.log("ready after", Date.now() - t0, "ms");
for (const a of at) {
  const info = await p.evaluate(async (a) => { const R = window.__rally; if (a === "title") { R.toTitle(); R.frame(1 / 60); R.frame(1 / 60); document.getElementById("load").style.display = "none"; return R.info(); } document.getElementById("load").style.display = "none"; const s = Number(a); if (R.state === "title" || R.me.s > s) { R.begin(); } while (R.me.s < s - 330 && R.state !== "done") R.run(1); R.noDraw = true; for (let i = 0; i < 1500 && R.me.s < s - 2.5 && R.state !== "done"; i++) R.frame(1 / 30); R.noDraw = false; for (let i = 0; i < 2; i++) R.frame(1 / 30); return { ...R.info(), s: R.me.s | 0, v: (R.me.speed * 3.6) | 0, t: +R.time.toFixed(1), place: R.place, crashes: R.me.crashes }; }, a);
  await p.screenshot({ path: `${out}/${a}_${w}x${hh}.png` }); console.log(a, JSON.stringify(info), Date.now() - t0);
}
console.log(log.slice(0, 12).join("\n")); await b.close(); S.close();

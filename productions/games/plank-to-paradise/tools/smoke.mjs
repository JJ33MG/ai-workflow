// Quick look: title -> new game -> skip intro -> a few seconds of play. Usage: node tools/smoke.mjs [url]
import { chromium } from "./pw.mjs";
const url = process.argv[2] ?? "http://localhost:8765/index.html?debug";
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const errs = [];
p.on("pageerror", (e) => errs.push("pageerror " + e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto(url); await p.waitForTimeout(1500);
await p.screenshot({ path: "/tmp/claude-0/ptp/s1-title.png" });
await p.click("#newgame"); await p.click('[data-who="woman"]'); await p.waitForTimeout(5000);
await p.screenshot({ path: "/tmp/claude-0/ptp/s2-crash.png" });
await p.click("#skip"); await p.waitForTimeout(2500);
await p.screenshot({ path: "/tmp/claude-0/ptp/s3-game.png" });
console.log(errs);
await b.close();

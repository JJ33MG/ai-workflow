// The screenshots on the dashboard's Games page (store/screenshot_*.png), taken from real play. node tools/store_shots.mjs [names...]
import { launch, serve } from "./pw.mjs";
import { mkdirSync } from "node:fs";
import path from "node:path";
const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../store"), only = process.argv.slice(2); mkdirSync(out, { recursive: true });
const S = await serve(), b = await launch(), shot = async (p, name) => { await p.evaluate(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 100000; } }); await p.screenshot({ path: `${out}/screenshot_${name}.png` }); console.log(name, await p.evaluate(() => JSON.stringify({ s: __rally.me.s | 0, t: +__rally.time.toFixed(1), slip: +__rally.me.slip.toFixed(2), place: __rally.place, ...__rally.info() }))); };
const open = async (w, h, q, extra = {}) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, ...extra })).newPage(); p.on("pageerror", (e) => console.log("PAGE", e)); await p.goto(`${S.url}index.html?dev=auto&stage=aurora&q=${q}`); await p.waitForFunction(() => window.__rally?.state === "title", null, { timeout: 200000 }); await p.addStyleTag({ content: "#load{display:none!important}" }); return p; };
// drive until `until` (metres), as a player who slides through the corners, then draw one picture
const go = (p, until, drift = 0) => p.evaluate(([until, drift]) => { const R = __rally; R.auto = (m, d) => { const i = d(m); return drift && m.s > until - 20 ? { ...i, hand: true, steer: Math.sign(R.T.at(m.s + 14).k), brake: 0 } : m.s > 500 && m.s < 2900 ? { ...i, gas: m.speed > 39.5 ? 0 : i.gas } : i; }; if (R.state === "title" || R.me.s > until) R.begin(); R.noDraw = true; while (R.me.s < until && R.state !== "done") R.frame(1 / 60); R.noDraw = false; R.frame(1 / 60); }, [until, drift]);
const want = (n) => !only.length || only.includes(n);
const p = await open(1280, 720, 3);
if (want("1_title")) { await p.evaluate(() => { __rally.toTitle(); __rally.frame(1 / 60); }); await shot(p, "1_title"); }
// one finished run first, so the ghost and the split are there
await p.evaluate(() => { const R = __rally; R.auto = true; R.begin(); while (R.state !== "done") R.run(1); });
for (const [n, s, d] of [["3_drift", 1052, 1], ["4_lake", 1900, 0]]) if (want(n)) { await go(p, s, d); await shot(p, n); }
// among the rivals: Professional, a car's length behind the next one
const pack = async (kind, until, name, near = 11) => { if (!want(name)) return; await p.evaluate(async ([kind, until, near]) => { const R = __rally; if (R.stage.kind !== kind) await R.play(kind); R.setLevel("professional"); R.auto = (m, d) => { const i = d(m), g = Math.min(...R.rivals.map((a) => a.s - m.s).filter((x) => x > 0), 99); return { ...i, gas: g < near ? 0 : i.gas }; }; R.begin(); R.noDraw = true; while (R.me.s < until && R.state !== "done") R.frame(1 / 60); R.noDraw = false; R.frame(1 / 60); }, [kind, until, near]); await shot(p, name); };
await pack("aurora", 330, "2_forest"); await pack("canyon", 960, "7_canyon"); await pack("canyon", 1544, "8_jump", 16); await pack("ring", 2560, "5_night");
if (want("6_phone")) { const f = await open(390, 844, 1, { deviceScaleFactor: 2, hasTouch: true, isMobile: true }); await go(f, 700, 0); await shot(f, "6_phone"); }
await b.close(); S.close();

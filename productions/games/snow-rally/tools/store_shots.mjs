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
// among the rivals: Professional, a car's length behind the next one
const pack = async (kind, until, name, near = 11) => { if (!want(name)) return; await p.evaluate(async ([kind, until, near]) => { const R = __rally; if (R.stage.kind !== kind) await R.play(kind); R.setLevel("professional"); R.auto = (m, d) => { const i = d(m), g = Math.min(...R.rivals.map((a) => a.s - m.s).filter((x) => x > 0), 99); return { ...i, gas: g < near ? 0 : i.gas }; }; R.begin(); R.noDraw = true; while (R.me.s < until && R.state !== "done") R.frame(1 / 60); R.noDraw = false; R.frame(1 / 60); }, [kind, until, near]); await shot(p, name); };
const ALL = [["train", 1600, "2_train", 14], ["crater", 626, "3_lava", 12], ["falls", 1388, "4_waterfall", 14], ["slope", 1500, "5_avalanche", 14], ["leap", 1452, "6_leap", 14], ["gorge", 1540, "7_bridge", 12], ["aurora", 330, "8_forest", 11]];
for (const [k, s, n, near] of ALL) await pack(k, s, n, near);
if (want("9_phone")) { const f = await open(390, 844, 2, { deviceScaleFactor: 2, hasTouch: true, isMobile: true }); await f.evaluate(() => __rally.play("falls")); await go(f, 640, 0); await shot(f, "9_phone"); }
await b.close(); S.close();

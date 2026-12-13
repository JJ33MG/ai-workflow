// Clean in-game frames for the store covers (no HUD, no text): the shark rearing up at the raft at golden hour, the
// spear in your hand. Optional argument: one shape (landscape|portrait|square). One frame per cover shape, rendered at 2x. Serve build/ first:
//   python3 -m http.server 8766 --directory build
// Usage: node tools/cover_shots.mjs   -> store/frame_{landscape,portrait,square}.png (inputs of cover_template.html)
import { chromium } from "./pw.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const store = path.join(here, "../store");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];
for (const [name, w, h, fov, yawOff] of [["landscape", 1920, 1080, 64, -0.3], ["portrait", 800, 1200, 74, -0.1], ["square", 800, 800, 66, -0.2]].filter(([n]) => !process.argv[2] || n === process.argv[2])) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: "en-US" });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:8766/index.html?debug&manual");
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  const ev = (fn, a) => p.evaluate(fn, a);
  await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" });
  await ev(() => {
    const a = window.__p3d;
    a.newGame(false); a.forceLock(true); a.clearDebris();
    a.G.flags.radio = true; a.G.flags.fin = a.G.flags.sharkSeen = a.G.flags.built = a.G.flags.dusk1 = a.G.flags.night1 = true; a.G.flags.radioAt = -100;
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) a.addBlock(x, z);
    a.addBlock(2, 0); a.addBlock(0, 2); a.addBlock(-2, 0);
    a.addObj("campfire", -1, -1); a.addObj("chest", -1, 1);
    a.give({ spear: 1 }); a.select("spear");
    a.setPhase(0.66); a.rain(false); a.G.rain.next = 1e9; a.quiet();
    a.spawn("plank", -9, 10); a.spawn("barrel", 12, 9); a.spawn("leaf", 6, 14);
    a.P.pos.set(0.2, 0.35, 0.3);
    a.sharkTo(7, 2, "circle"); a.sharkBite();
  });
  for (let i = 0; i < 40 && (await ev(() => window.__p3d.shark.state)) !== "bite"; i++) await ev(() => window.__p3d.advance(0.25));
  await ev(() => window.__p3d.advance(0.55));
  await ev(([fov, yawOff]) => {
    const a = window.__p3d; const s = a.shark.head();
    a.fov(fov); a.hideItemName(); a.quiet();
    a.look(Math.atan2(-(s.x - a.P.pos.x), -(s.z - a.P.pos.z)) + yawOff, -0.3);
  }, [fov, yawOff]);
  await ev(() => window.__p3d.advance(0.04));
  console.log(name, JSON.stringify(await ev(() => ({ s: window.__p3d.shark.state, jaw: window.__p3d.shark.jawOpen }))));
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(store, `frame_${name}.png`) });
  await p.close();
}
await b.close();
console.log(errors.length ? "errors: " + errors.join(" | ") : "no page errors");

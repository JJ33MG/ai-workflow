// Records a ~26 s clip frame by frame (?debug&manual: the page advances exactly 1/FPS per frame, so the clip is smooth
// even on a software GPU), then muxes the ocean music under it.
// Serve build/ first: (cd build && python3 -m http.server 8766). Usage: node tools/record.mjs [out.mp4]
import { chromium } from "./pw.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const out = process.argv[2] ?? path.join(here, "../store/preview_spike_1280x720.mp4");
const FPS = 24, DUR = 26;
const dir = mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "p3d-rec-"));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await p.goto("http://localhost:8766/index.html?debug&manual");
await p.waitForFunction(() => window.__p3d);
const ev = (fn, a) => p.evaluate(fn, a);
await ev(() => window.__p3d.forceLock(true));
await ev(() => { const a = window.__p3d; a.clearDebris(); a.P.pos.set(0.2, 0.35, 0.9);
  a.spawn("plank", -5.5, -10.3); a.spawn("crate", -4.0, -11.2); a.spawn("leaf", -20, -6); a.spawn("stick", -6, -14); a.spawn("barrel", -26, -3); a.spawn("plank", -30, -12); });

const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
const ISLAND = await ev(() => window.__p3d.islandYaw);
// timeline: [t0, t1, fn(k)] where k runs 0..1 over the segment; actions fire once at their time
const look = [];
const seg = (t0, t1, y0, y1, p0, p1) => look.push({ t0, t1, y0, y1, p0, p1 });
seg(0, 3.5, 0.75, 0.15, -0.18, -0.24);    // look around the raft and the sea
seg(3.5, 5.0, 0.15, 0.1, -0.24, -0.2);     // aim at the floating plank + crate
seg(5.0, 9.0, 0.1, 0.05, -0.2, -0.3);      // follow the hook, reel in
seg(9.0, 10.2, 0.05, Math.PI / 2, -0.3, -0.78); // turn to the water next to the raft
seg(10.2, 13.6, Math.PI / 2, Math.PI / 2 + 0.6, -0.78, -0.62);
seg(13.6, 15.2, Math.PI / 2 + 0.6, Math.PI / 2, -0.62, -0.15); // walk off the edge
seg(15.2, 16.9, Math.PI / 2, Math.PI / 2 + Math.PI, -0.15, -0.05); // in the water: turn back to the raft
seg(16.9, 20, Math.PI * 1.5, Math.PI * 1.5, -0.05, -0.1);           // swim back and climb on
seg(20, 23, Math.PI * 1.5, ISLAND + Math.PI * 2, -0.1, 0.0);   // look to the island as the sun sets
seg(23, 26, ISLAND + Math.PI * 2, ISLAND + Math.PI * 2 + 0.12, 0.0, -0.04);
const acts = [
  [3.6, (a) => a.select(0)], [4.45, (a) => a.charge()], [5.0, (a) => a.release()],
  [6.6, (a) => a.reel(true)],
  [9.4, (a) => { a.reel(false); a.give({ plank: 3 }); a.select(1); }],
  [10.6, (a) => a.place()], [11.8, (a) => a.place()], [13.0, (a) => a.place()],
  [13.8, (a) => a.key("KeyW", true)], [15.0, (a) => a.key("KeyW", false)],
  [17.0, (a) => a.key("KeyW", true)], [18.35, (a) => a.key("KeyW", false)],
  [20.3, (a) => a.select(0)],
];
let ai = 0;
for (let f = 0; f < FPS * DUR; f++) {
  const t = f / FPS;
  const s = look.find((s) => t >= s.t0 && t < s.t1) ?? look[look.length - 1];
  const k = ease((t - s.t0) / (s.t1 - s.t0));
  const fire = [];
  while (ai < acts.length && acts[ai][0] <= t) fire.push(acts[ai++][1].toString());
  await ev(([yaw, pitch, fire, sunset, dt]) => {
    const a = window.__p3d;
    for (const src of fire) (0, eval)(src)(a);
    a.look(yaw, pitch);
    if (sunset >= 0) a.setTime(sunset);
    a.advance(dt);
  }, [lerp(s.y0, s.y1, k), lerp(s.p0, s.p1, k), fire, t > 19.5 ? ease(Math.min(1, (t - 19.5) / 5)) : -1, 1 / FPS]);
  await p.screenshot({ path: path.join(dir, `f${String(f).padStart(4, "0")}.png`) });
  if (f % 12 === 0 && f > 400) console.log("frame", f, JSON.stringify(await ev(() => { const s = window.__p3d.state(); return { hook: s.hook, inv: s.inv, blocks: s.blocks, y: s.pos[1].toFixed(2) }; })));
}
await b.close();
const music = path.join(here, "../assets/music_ocean.mp3");
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-i", music,
  "-filter_complex", `[1:a]atrim=0:${DUR},afade=t=in:d=1.5,afade=t=out:st=${DUR - 2}:d=2,volume=0.9[a]`,
  "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "128k", "-shortest", out]);
rmSync(dir, { recursive: true, force: true });
console.log("clip", out, errors.length ? "errors: " + errors.join(" | ") : "no page errors");

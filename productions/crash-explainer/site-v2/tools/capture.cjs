// Renders the posters and the short muted loops for the lite experience from the live 3D scene, so the still,
// the loop and the scroll scene are always the same picture.  Needs the site served, e.g.
//   (cd productions/crash-explainer && python3 -m http.server 8731)
//   node productions/crash-explainer/site-v2/tools/capture.cjs [http://127.0.0.1:8731/site-v2/]
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path"), os = require("os");

const BASE = process.argv[2] || "http://127.0.0.1:8731/site-v2/";
const MEDIA = path.join(__dirname, "..", "media");
const POSTER_P = 0.261;                      // T -0.9 s: both cars in view, camera halfway down to top
const LOOP = { from: 0.11, to: 0.35, fps: 24, seconds: 6.5, hold: 1.5 };   // the real-time phase, 1:1

async function page(browser, w, h) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto(BASE + "index.html?mode=3d&capture=1");
  await p.waitForFunction(() => window.__story && window.__story.ready, null, { timeout: 30000 });
  return p;
}

async function shot(p, prog, file) {
  await p.evaluate((v) => window.__story.set(v), prog);
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.screenshot({ path: file, type: "png" });
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [name, w, h] of [["desktop", 1600, 1000], ["phone", 780, 975]]) {
    const p = await page(browser, w, h);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "crash-cap-"));
    await shot(p, POSTER_P, path.join(tmp, "poster.png"));
    execFileSync("python3", ["-c", `from PIL import Image; Image.open('${tmp}/poster.png').convert('RGB').save('${MEDIA}/poster-${name}.webp', quality=78, method=6)`]);
    const [lw, lh] = name === "desktop" ? [1280, 800] : [720, 900];
    await p.setViewportSize({ width: lw, height: lh });
    await p.waitForTimeout(300);
    const n = Math.round(LOOP.fps * LOOP.seconds), hold = Math.round(LOOP.fps * LOOP.hold);
    for (let i = 0; i < n + hold; i++) {
      const k = Math.min(1, i / n);
      await shot(p, LOOP.from + (LOOP.to - LOOP.from) * k, path.join(tmp, `f${String(i).padStart(4, "0")}.png`));
    }
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(LOOP.fps), "-i", path.join(tmp, "f%04d.png"),
      "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
      path.join(MEDIA, `loop-${name}.mp4`)]);
    fs.rmSync(tmp, { recursive: true, force: true });
    await p.close();
    console.log(name, "done");
  }
  await browser.close();
  for (const f of fs.readdirSync(MEDIA)) console.log(f, fs.statSync(path.join(MEDIA, f)).size);
})();

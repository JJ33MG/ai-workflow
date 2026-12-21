// Renders the SAMPLE product-failure exhibit (a fictional bracket) for crashexplainer.com/product-failure-exhibits:
// the exhibit board (media/pf-sample-board.webp, plus a full-size PNG copy when a path is given) and the 16-second
// fly-through (media/pf-sample-flythrough.mp4 and its poster). Needs Chromium (playwright) and ffmpeg, and a three.js
// package folder with examples/jsm (only for rendering; nothing from it is served by the site):
//   node productions/crash-explainer/site-v2/tools/pf-sample.cjs <path/to/node_modules/three> [board.png copy]
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");

const THREE_DIR = path.resolve(process.argv[2] || "node_modules/three");
const COPY = process.argv[3] || null;
const TOOLS = __dirname, SITE = path.join(__dirname, ".."), MEDIA = path.join(SITE, "media");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".woff2": "font/woff2" };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  const file = u === "/" ? path.join(TOOLS, "pf-sample.html")
    : u.startsWith("/three/") ? path.join(THREE_DIR, u.slice(7))
    : u.startsWith("/fonts/") ? path.join(SITE, "fonts", path.basename(u)) : null;
  if (!file || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pf-sample-"));
  try {
    // the board: 1600 x 1000 CSS px at 2x
    const b = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
    b.on("pageerror", (e) => console.error("board:", e.message));
    await b.goto(base + "?mode=board");
    await b.waitForFunction(() => window.__pf && window.__pf.ready, null, { timeout: 60000 });
    const png = path.join(tmp, "board.png");
    await b.screenshot({ path: png, type: "png" });
    execFileSync("python3", ["-c", `from PIL import Image; im=Image.open('${png}').convert('RGB'); im.resize((1600,1000), Image.LANCZOS).save('${MEDIA}/pf-sample-board.webp', quality=86, method=6)`]);
    if (COPY) fs.copyFileSync(png, COPY);
    await b.close();

    // the fly-through: 16 s at 24 fps, 1280 x 720
    const f = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    f.on("pageerror", (e) => console.error("fly:", e.message));
    await f.goto(base + "?mode=fly");
    await f.waitForFunction(() => window.__pf && window.__pf.ready, null, { timeout: 60000 });
    const FPS = 24, N = 16 * FPS;
    for (let i = 0; i < N; i++) {
      await f.evaluate((t) => window.__pf.set(t), Math.min(1, i / (N - FPS)));   // the last second holds the end
      await f.screenshot({ path: path.join(tmp, `f${String(i).padStart(4, "0")}.png`), type: "png" });
    }
    await f.close();
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(tmp, "f%04d.png"),
      "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
      path.join(MEDIA, "pf-sample-flythrough.mp4")]);
    const poster = path.join(tmp, `f${String(Math.round(N * 0.76)).padStart(4, "0")}.png`);
    execFileSync("python3", ["-c", `from PIL import Image; Image.open('${poster}').convert('RGB').save('${MEDIA}/pf-sample-flythrough.webp', quality=80, method=6)`]);
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  for (const n of ["pf-sample-board.webp", "pf-sample-flythrough.mp4", "pf-sample-flythrough.webp"]) console.log(n, fs.statSync(path.join(MEDIA, n)).size);
})();

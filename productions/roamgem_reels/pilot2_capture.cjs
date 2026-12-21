// Pilot 2 helper: renders pilot2_stage.html frame by frame (30 fps, 1080x1920) with Playwright.
// node pilot2_capture.cjs <url> <outDir> <t0> <t1> [fps]   (NODE_PATH must reach playwright)
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [url, out, t0, t1, fpsArg] = process.argv.slice(2);
  const fps = Number(fpsArg || 30);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 })).newPage();
  p.on('console', (m) => { if (m.type() === 'error') console.error('page:', m.text()); });
  await p.goto(url);
  await p.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
  await p.evaluate(() => document.fonts.ready);
  const n0 = Math.round(Number(t0) * fps), n1 = Math.round(Number(t1) * fps);
  for (let n = n0; n < n1; n++) {
    await p.evaluate((t) => window.setT(t), n / fps);
    await p.screenshot({ path: `${out}/${String(n).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
    if (n % 60 === 0) console.log('frame', n, '/', n1);
  }
  await b.close();
})();

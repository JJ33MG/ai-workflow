// Records a preview: real gameplay in the build, driven frame by frame on the game's own clock (#rec), 30 fps.
const { chromium } = require('playwright');
// Usage: node tools/record_preview.cjs 1920 1080 land /tmp/somewhere  (then ffmpeg -framerate 30 -i frames_land/f_%04d.png -c:v libx264 -crf 20 -pix_fmt yuv420p out.mp4)
const [W, H, name, SP] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], process.argv[5]];
const fs = require('fs'); const dir = `${SP}/frames_${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W / 2, height: H / 2 }, deviceScaleFactor: 2 });
  await p.goto('file://' + require('path').join(__dirname, '..', 'build', 'index.html') + '#rec'); await p.waitForTimeout(600);
  let f = 0; const FPS = 30, TOTAL = 18 * FPS;
  const frame = async () => { await p.evaluate(() => window.__tg.step(1000 / 30)); await p.screenshot({ path: `${dir}/f_${String(f).padStart(4, '0')}.png` }); f++; };
  const hold = async (s) => { for (let k = 0; k < Math.round(s * FPS) && f < TOTAL; k++) await frame(); };
  const solveLevel = async (lv, gap) => {
    await p.evaluate((i) => window.__tg.go(i, false), lv);
    await hold(0.5);
    // tap along the route the water will take, so the stream grows tile by tile
    const taps = await p.evaluate(() => {
      const t = window.__tg, L = t.S.L, fl = t.flow(L, L.sol), out = [];
      const order = [...fl.wet.values()].sort((a, b) => a.depth - b.depth).map((w) => w.i);
      for (const i of [...new Set(order)]) { const c = L.cells[i]; if ('ELTI'.includes(c.t) && !c.fx) { const n = c.t === 'I' ? 2 : 4; const k = ((L.sol[i] - t.S.R[i]) % n + n) % n; for (let q = 0; q < k; q++) out.push(i); } }
      return out;
    });
    for (const i of taps) {
      await p.evaluate((i) => { const t = window.__tg, c = t.cellXY(i); t.finger(c.x, c.y); t.tapCell(i); }, i);
      await hold(gap);
    }
  };
  await solveLevel(11, 0.3); await hold(3.0);
  await solveLevel(26, 0.27); await hold(18);
  await b.close();
  console.log(name, f, 'frames');
})();

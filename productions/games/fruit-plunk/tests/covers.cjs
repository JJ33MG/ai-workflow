// Renders the three store covers from store/cover_template.html (the game's #cover mode).
const { chromium } = require('playwright');
const path = require('path');
const store = path.resolve(__dirname, '..', 'store');
(async () => { const b = await chromium.launch();
  for (const [n, w, h] of [['landscape_1920x1080', 1920, 1080], ['portrait_800x1200', 800, 1200], ['square_800x800', 800, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto('file://' + store + '/cover_template.html'); await p.waitForTimeout(900);
    await p.screenshot({ path: `${store}/cover_${n}.png` }); await p.close(); }
  await b.close(); })();

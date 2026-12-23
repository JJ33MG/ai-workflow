// Pilot B (23 Dec): the live roamgem.com trip page as any visitor sees it on a laptop (1280x720 CSS px at 1.5x = 1920 px
// wide), for the "real page on screen" parts of the search video. Nothing is signed up or bought: the trip planned earlier
// is opened with ?rg_internal=1 (own traffic, kept out of RoamGem's numbers), the cookie banner is answered "Only
// necessary", the page is scrolled once so photos load, and the full page is saved with the boxes (CSS px) of the texts
// the video points at. Usage: node captureB.cjs <trip_id> <out_dir>
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const TARGETS = {
  title: 'Munich to Cortina', whole: 'Whole trip', drive: 'Drive#0', toll: 'Skip the toll roads',
  petrol: 'Petrol', tolls: 'Tolls#0', vignette: 'Austrian 10-day vignette', hotel: 'Hotel tonight', daytotal: 'Day total',
  gemcard: 'Real place, rated', gems: 'Gems on the way',
};
(async () => {
  const [id, out] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })).newPage();
  await p.goto(`https://roamgem.com/trips/${id}?rg_internal=1`, { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(2000);
  const c = p.getByRole('button', { name: 'Only necessary' });
  if (await c.count()) { await c.first().click(); await p.waitForTimeout(600); }
  for (let y = 0; y < 12000; y += 400) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(200); }
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/full.png`, fullPage: true });
  const boxes = {};
  for (const [k, t] of Object.entries(TARGETS)) {
    const [text, nth] = t.split('#');
    const loc = p.getByText(text, { exact: false }).nth(Number(nth || 0));
    if (!(await loc.count())) { boxes[k] = null; console.error('missing', k); continue; }
    boxes[k] = await loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; });
  }
  // the map and the yellow chip as whole elements
  boxes.map = await p.evaluate(() => { const e = document.querySelector('.maplibregl-map, .leaflet-container, canvas'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; });
  fs.writeFileSync(`${out}/boxes.json`, JSON.stringify(boxes, null, 1));
  console.log(JSON.stringify(boxes));
  await b.close();
})();

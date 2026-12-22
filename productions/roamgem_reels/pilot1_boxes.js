// Full-page screenshots of the generated trip per day, plus page-coordinate boxes of the parts the video zooms into.
// Daily use (mix v4): node pilot1_boxes.js <spec.json>  (after pilot1_capture.js; reads <work>/cap/url.txt).
// 21 Dec: also the toll chip (.toll-chip) and each line of "Costs today" (costrows), so no position is hand-placed.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SPEC = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'specs', 'pilot1_app_plans_garda.json'), 'utf8'));
const OUT = `${SPEC.work}/cap`;
// ?rg_internal=1 (22 Dec): our own visit, kept out of RoamGem's numbers.
const URL = fs.readFileSync(`${OUT}/url.txt`, 'utf8').trim().split('?')[0] + '?rg_internal=1';
const DAYS = Number(SPEC.plan.days);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.goto(URL, { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(4000);
  const box = async (loc) => { try { const l = loc.first(); await l.waitFor({ timeout: 4000 }); return await l.evaluate(e => { const r = e.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height]; }); } catch { return null; } };
  const res = {};
  for (let d = 1; d <= DAYS; d++) {
    await p.getByRole('button', { name: `Day ${d}`, exact: true }).first().click(); await p.waitForTimeout(3000);
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(800);
    await p.screenshot({ path: `${OUT}/d${d}.png`, fullPage: true });
    const r = {};
    r.banner = await box(p.getByText('Skip the toll roads', { exact: false }));
    r.whole = await box(p.getByText('Whole trip', { exact: true }).locator('..'));
    r.map = await box(p.locator('.maplibregl-map, canvas'));
    r.title = await box(p.getByRole('heading', { level: 1 }));
    r.dayhead = await box(p.getByText(new RegExp(`^Day ${d}, `)));
    r.costs = await box(p.getByText('Costs today', { exact: true }).locator('xpath=ancestor::*[contains(., "Day total")][1]'));
    r.daytotal = await box(p.getByText('Day total', { exact: true }));
    r.gemsec = await box(p.getByText('Gems on the way', { exact: true }));
    r.gemname = await box(p.getByText(/Real place, rated/));
    r.gemimg = await box(p.locator('img[src*="/api/photos/"]'));
    r.sleep = await box(p.getByText(/^Sleep in /));
    r.locked = await box(p.getByText(/more gems are waiting/));
    r.chip = await box(p.locator('.toll-chip'));
    r.costrows = await p.evaluate(() => [...document.querySelectorAll('.day-block.kind-cost .day-block-body > div:first-child > div')]
      .map((e) => { const q = e.getBoundingClientRect(); return [q.x, q.y + scrollY, q.width, q.height]; }));
    r.H = await p.evaluate(() => document.documentElement.scrollHeight);
    res[d] = r;
  }
  fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res));
  fs.writeFileSync(`${OUT}/trip_text.txt`, await p.innerText('body'));
  await b.close();
})();

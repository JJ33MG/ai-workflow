// Screens for ad1_split_one_tap.py: the live roamgem.com as an ad visitor sees it (always ?rg_internal=1, plans nothing).
//   node ad1_split_capture.cjs <out_dir>
// ready = the trip the ad lands on; result = the trip that one real tap on "Plan my trip to Split" gave (28 Dec 2026).
// Mobile 360x640 at 3x (360x800 for the toll chip, so the page's sticky bar stays under it). Writes <name>.png and boxes.json (CSS px on the page).
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const OUT = process.argv[2];
const READY = 'cmxxgbyzl0004jjh8e0vmgscx', RESULT = 'cmy7iux3s004hy5u7jz9ww0wt';
const SHOTS = [
  { name: 'hero', url: `${READY}?from_ad=story-split&`, view: true, targets: { cta: '.ad-hero-cta', from: '.ad-hero-from' } },
  { name: 'chip', url: `${READY}?`, height: 800, targets: { chip: 'text=Skip the toll roads and save about €27', longer: 'text=About 50 min longer.' } },
  { name: 'road', url: `${READY}?`, day: 2, targets: { d1: 'text=via D1 toward Knin' } },
  ...[1, 2, 3].map((d) => ({ name: `day${d}`, url: `${RESULT}?`, day: d, targets: { tabs: '.trip-tabs' } })),
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), boxes = {};
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  for (const s of SHOTS) {
    await p.setViewportSize({ width: 360, height: s.height || 640 });
    await p.goto(`https://roamgem.com/trips/${s.url}rg_internal=1`, { waitUntil: 'networkidle', timeout: 60000 });
    await p.waitForTimeout(5500);
    const c = p.getByRole('button', { name: 'Only necessary' });
    if (await c.count()) { await c.first().click(); await p.waitForTimeout(600); }
    if (s.day) { await p.getByRole('button', { name: `Day ${s.day}`, exact: true }).first().click(); await p.waitForTimeout(2500); }
    if (!s.view) for (let y = 0; y < 6000; y += 400) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(150); }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/${s.name}.png`, fullPage: !s.view });
    boxes[s.name] = {};
    for (const [k, sel] of Object.entries(s.targets)) {
      const l = p.locator(sel).first();
      boxes[s.name][k] = (await l.count()) ? await l.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; }) : null;
    }
    console.log(s.name, JSON.stringify(boxes[s.name]));
  }
  fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1));
  await b.close();
})();

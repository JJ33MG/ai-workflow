// Screens for ad2_split_all_sorted.py: the live roamgem.com as a free visitor sees it (?rg_internal=1, plans nothing).
//   node ad2_split_capture.cjs <out_dir>
// hero = the landing of the ad; day1-3 = the plan a real tap on that landing gave (28 Dec 2026, June dates, hotels).
// 360 px wide at 3x, full page. boxes.json holds the y and size (CSS px) of what the video points at.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const OUT = process.argv[2];
const AT = {
  hero: { title: '#ad-hero-title', from: '.ad-hero-from', cta: '.ad-hero-cta' },
  day: { tabs: '#trip-days', cost: '#day-cost', total: '#day-cost >> text=Day total', night: '#day-cost >> text=Hotel tonight', gemphoto: '#day-gems img', gemtext: '#day-gems >> text=Real place',
    start: 'a.btn-day', sleep: '#day-sleep', hotel: '#day-sleep >> text=Check prices' },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), boxes = {};
  const p = await (await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 })).newPage();
  const shoot = async (name, at) => {
    for (let y = 0; y < 7000; y += 400) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(150); }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: true, clip: { x: 0, y: 0, width: 360, height: 6400 } });
    boxes[name] = {};
    for (const [k, sel] of Object.entries(at)) {
      const l = p.locator(sel).first();
      boxes[name][k] = (await l.count()) ? await l.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; }) : null;
    }
    console.log(name, JSON.stringify(boxes[name]));
  };
  const open = async (path) => {
    await p.goto(`https://roamgem.com/trips/${path}rg_internal=1`, { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(5500);
    const c = p.getByRole('button', { name: 'Only necessary' });
    if (await c.count()) { await c.first().click(); await p.waitForTimeout(600); }
  };
  await open('cmxxgbyzl0004jjh8e0vmgscx?from_ad=story-split&'); await shoot('hero', AT.hero);
  await open('cmy7jis3r000513egncwwhnzq?');
  for (const d of [1, 2, 3]) { await p.getByRole('button', { name: `Day ${d}`, exact: true }).first().click(); await p.waitForTimeout(2000); await shoot(`day${d}`, AT.day); }
  fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1));
  await b.close();
})();

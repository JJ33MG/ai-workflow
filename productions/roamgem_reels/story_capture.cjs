// RoamGem story pilots (22 Dec): screenshots of the live roamgem.com as any visitor sees it, for the "app as helper"
// moments of story1_*.py / story2_*.py. Nothing is generated, signed up or bought: a real trip planned earlier is opened,
// the cookie banner is answered "Only necessary", a day tab may be tapped, and the full page is saved with the boxes of
// the texts the video points at.
// Mobile viewport 360x640 at deviceScaleFactor 3 (= 1080 px wide). Usage:
//   node story_capture.cjs <out_dir> <spec.json>
// spec: { "trip_id": "...", "shots": [ { "name": "day2", "day": 2, "targets": { "gem": "Vorderer Gosausee", ... } } ] }
// A target is a text; "text#n" takes its n-th match (0-based). Writes <name>_full.png and <name>_boxes.json (CSS px).
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');

const OUT = process.argv[2];
const SPEC = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
// ?rg_internal=1 (22 Dec): marks this browser as ours, so RoamGem keeps its trips and visits out of the numbers.
const TRIP = `https://roamgem.com/trips/${SPEC.trip_id}?rg_internal=1`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  for (const shot of SPEC.shots) {
    await p.goto(TRIP, { waitUntil: 'networkidle', timeout: 60000 });
    await p.waitForTimeout(2000);
    const cookie = p.getByRole('button', { name: 'Only necessary' });
    if (await cookie.count()) { await cookie.first().click(); await p.waitForTimeout(600); }
    if (shot.day && shot.day > 1) {
      await p.getByRole('button', { name: `Day ${shot.day}`, exact: true }).first().click();
      await p.waitForTimeout(2500);
    }
    // Scroll through once so lazy photos load, then back to the top.
    for (let y = 0; y < 9000; y += 400) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(200); }
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/${shot.name}_full.png`, fullPage: true });
    const boxes = {};
    for (const [key, target] of Object.entries(shot.targets || {})) {
      const [text, nth] = target.split('#');
      const loc = p.getByText(text).nth(Number(nth || 0));
      if (!(await loc.count())) { boxes[key] = null; console.error(`missing: ${key} = ${target}`); continue; }
      const h = await loc.elementHandle();
      boxes[key] = await p.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; }, h);
    }
    fs.writeFileSync(`${OUT}/${shot.name}_boxes.json`, JSON.stringify(boxes, null, 1));
    console.log(shot.name, JSON.stringify(boxes));
  }
  await b.close();
})();

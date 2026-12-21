// RoamGem pilot 3 (21 Dec): screenshots of the live roamgem.com for "Everyone goes to Hallstatt".
// Mobile viewport 360x640 at deviceScaleFactor 3 (= 1080x1920 px). Nothing is generated, signed up or bought:
// the plan form is only typed into (never submitted; place suggestions are answered empty so no Google lookups run),
// and the trip is a real trip planned on 11 Dec (cmxig7imo002sa4agvsmeqnlz), opened as any visitor sees it.
// Writes into OUT (argv[2]): typing/tNNN.png + typing/meta.json, day1_full.png, day2_full.png, boxes.json.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/pilot3/cap';
const TRIP = 'https://roamgem.com/trips/cmxig7imo002sa4agvsmeqnlz';

(async () => {
  fs.mkdirSync(`${OUT}/typing`, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  await p.route('**/api/destinations/suggestions**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));

  // 1. The plan form: From Munich, To Hallstatt, 3 days (typed, not sent).
  await p.goto('https://roamgem.com/plan', { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.scrollTo(0, 230));
  await p.waitForTimeout(600);
  let n = 0; const meta = [];
  const shot = async (tap) => { await p.screenshot({ path: `${OUT}/typing/t${String(n).padStart(3, '0')}.png` }); meta.push({ f: n++, tap }); };
  const at = async (l) => { const bb = await l.boundingBox(); return [bb.x + bb.width * 0.3, bb.y + bb.height / 2]; };
  const from = p.locator('input[placeholder="Madrid"]'), to = p.locator('input[placeholder="Brussels"]');
  const days = p.locator('input[type=number]').first();
  await shot(null);
  let c = await at(from); await from.click(); await shot(c);
  for (const ch of 'Munich') { await from.type(ch); await p.waitForTimeout(60); await shot(null); }
  c = await at(to); await to.click(); await shot(c);
  for (const ch of 'Hallstatt') { await to.type(ch); await p.waitForTimeout(60); await shot(null); }
  c = await at(days); await days.click(); await days.fill('3'); await p.waitForTimeout(150); await shot(c);
  fs.writeFileSync(`${OUT}/typing/meta.json`, JSON.stringify(meta));

  // 2. The real trip, day 1 (as it opens) and day 2 (after the Day 2 tab), full page.
  await p.goto(TRIP, { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(2500);
  const box = async (loc) => {
    const h = await loc.elementHandle();
    return p.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; }, h);
  };
  const out = {};
  out.title = await box(p.getByText('Munich to Hallstatt').first());
  out.day2tab = await box(p.getByRole('button', { name: 'Day 2' }).first());
  await p.screenshot({ path: `${OUT}/day1_full.png`, fullPage: true });
  await p.getByRole('button', { name: 'Day 2' }).first().click();
  await p.waitForTimeout(3000);
  for (let y = 0; y < 6000; y += 400) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(250); }
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/day2_full.png`, fullPage: true });
  out.tlGem = await box(p.getByText('Vorderer Gosausee').first());
  out.cardGem = await box(p.getByText('Vorderer Gosausee').nth(1));
  out.cardRated = await box(p.getByText('Real place, rated 4.9').first());
  out.maps = await box(p.getByText('Open in Google Maps').first());
  out.gemsOnWay = await box(p.getByText('Gems on the way').first());
  fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
  await b.close();
})();

// RoamGem pilot 3 (21 Dec): screenshots of the live roamgem.com for "Everyone goes to Hallstatt".
// Mobile viewport 360x640 at deviceScaleFactor 3 (= 1080x1920 px). Nothing is generated, signed up or bought:
// the plan form is only typed into (never submitted; place suggestions are answered empty so no Google lookups run),
// and the trip is a real trip planned on 11 Dec (cmxig7imo002sa4agvsmeqnlz), opened as any visitor sees it.
// Writes into OUT (argv[2]): typing/tNNN.png + typing/meta.json, day1_full.png, day<N>_full.png, boxes.json.
// Daily use (mix v4): node pilot3_capture.cjs <work>/cap <spec.json>  -- the spec names the trip, the typed route, the
// gem's day, the gem's name and its "Real place, rated x" line (specs/pilot3_hallstatt_gem.json is the pilot).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] || '/tmp/claude-0/pilot3/cap';
const SPEC = JSON.parse(fs.readFileSync(process.argv[3] || path.join(__dirname, 'specs', 'pilot3_hallstatt_gem.json'), 'utf8'));
// ?rg_internal=1 (22 Dec): marks this browser as ours, so RoamGem keeps its trips and visits out of the numbers.
const TRIP = `https://roamgem.com/trips/${SPEC.trip_id}?rg_internal=1`;
const DAY = `Day ${SPEC.gem_day}`;
if (SPEC.gem_day < 2) throw new Error('gem_day must be 2 or later: the video taps from day 1 to the gem\'s day');

(async () => {
  fs.mkdirSync(`${OUT}/typing`, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  await p.route('**/api/destinations/suggestions**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));

  // 1. The plan form: From, To, days (typed, not sent).
  await p.goto('https://roamgem.com/plan?rg_internal=1', { waitUntil: 'networkidle', timeout: 60000 });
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
  for (const ch of SPEC.plan_typing.from) { await from.type(ch); await p.waitForTimeout(60); await shot(null); }
  c = await at(to); await to.click(); await shot(c);
  for (const ch of SPEC.plan_typing.to) { await to.type(ch); await p.waitForTimeout(60); await shot(null); }
  c = await at(days); await days.click(); await days.fill(String(SPEC.plan_typing.days)); await p.waitForTimeout(150); await shot(c);
  fs.writeFileSync(`${OUT}/typing/meta.json`, JSON.stringify(meta));

  // 2. The real trip, day 1 (as it opens) and the gem's day (after its tab), full page.
  await p.goto(TRIP, { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(2500);
  const box = async (loc) => {
    const h = await loc.elementHandle();
    return p.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; }, h);
  };
  const out = {};
  out.title = await box(p.getByText(SPEC.trip_title).first());
  out.daytab = await box(p.getByRole('button', { name: DAY, exact: true }).first());
  await p.screenshot({ path: `${OUT}/day1_full.png`, fullPage: true });
  await p.getByRole('button', { name: DAY, exact: true }).first().click();
  await p.waitForTimeout(3000);
  for (let y = 0; y < 6000; y += 400) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(250); }
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/day${SPEC.gem_day}_full.png`, fullPage: true });
  out.tlGem = await box(p.getByText(SPEC.gem_name).first());
  out.cardGem = await box(p.getByText(SPEC.gem_name).nth(1));
  out.cardRated = await box(p.getByText(SPEC.gem_rated_text).first());
  out.maps = await box(p.getByText('Open in Google Maps').first());
  out.gemsOnWay = await box(p.getByText('Gems on the way').first());
  fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
  await b.close();
})();

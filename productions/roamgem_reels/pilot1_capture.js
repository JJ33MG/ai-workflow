// Capture the live roamgem.com planner step by step (screenshots at 3x) for pilot 1. It plans the trip the way any visitor
// does (no account, nothing bought). Daily use (mix v4): node pilot1_capture.js <spec.json>  (spec.plan: from, to, pick =
// a word of the suggestion to choose for "to", days, date; spec.work/cap is where the screenshots go).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SPEC = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'specs', 'pilot1_app_plans_garda.json'), 'utf8'));
const OUT = `${SPEC.work}/cap`;
fs.mkdirSync(OUT, { recursive: true });
const { from, to, pick, days, date } = SPEC.plan;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  let n = 0; const log = [];
  const shot = async (tag) => { const f = `${OUT}/${String(n++).padStart(4,'0')}_${tag}.png`; await p.screenshot({ path: f }); log.push([f, Date.now(), tag]); };
  // ?rg_internal=1 (22 Dec): marks this browser as ours, so RoamGem keeps its trips and visits out of the numbers.
  await p.goto('https://roamgem.com/plan?rg_internal=1', { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(1500);
  await shot('empty');
  const inputs = p.locator('input'); const opts = p.locator('[role=option]:visible');
  await inputs.nth(0).click(); await shot('focus1');
  for (const ch of from) { await inputs.nth(0).type(ch); await shot('type1'); }
  await p.waitForTimeout(1200); await shot('ac1'); await opts.first().click(); await shot('picked1');
  await inputs.nth(1).click();
  for (const ch of to) { await inputs.nth(1).type(ch); await shot('type2'); }
  await p.waitForTimeout(1500); await shot('ac2');
  await opts.filter({ hasText: pick }).first().click(); await shot('picked2');
  await inputs.nth(2).fill(days); await inputs.nth(3).fill(date); await shot('filled');
  const btn = p.getByRole('button', { name: 'Plan my trip' });
  await btn.scrollIntoViewIfNeeded(); await shot('button');
  await btn.click();
  const t0 = Date.now();
  while (!/\/trips\//.test(p.url()) && Date.now() - t0 < 180000) { await shot('planning'); await p.waitForTimeout(150); }
  for (let i = 0; i < 25; i++) { await shot('arrive'); await p.waitForTimeout(250); }
  fs.writeFileSync(`${OUT}/url.txt`, p.url());
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/result_full.png`, fullPage: true });
  for (let d = 1; d <= Number(days); d++) {
    await p.getByRole('button', { name: `Day ${d}`, exact: true }).first().click(); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/day${d}_full.png`, fullPage: true });
  }
  fs.writeFileSync(`${OUT}/log.json`, JSON.stringify(log));
  console.log('planning secs', (Date.now() - t0) / 1000, p.url(), n);
  await b.close();
})();

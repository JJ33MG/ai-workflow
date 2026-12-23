// Quick look at a live trip page as any visitor (desktop 1280 wide), full page, cookie banner answered "Only necessary".
// Usage: node peek.cjs <trip_id> <out.png> [width]
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const [id, out, w] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: Number(w || 1280), height: 720 }, deviceScaleFactor: 1 })).newPage();
  await p.goto(`https://roamgem.com/trips/${id}?rg_internal=1`, { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(2000);
  const c = p.getByRole('button', { name: 'Only necessary' });
  if (await c.count()) { await c.first().click(); await p.waitForTimeout(600); }
  for (let y = 0; y < 12000; y += 500) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(150); }
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500);
  await p.screenshot({ path: out, fullPage: true });
  console.log(await p.evaluate(() => document.body.scrollHeight));
  await b.close();
})();

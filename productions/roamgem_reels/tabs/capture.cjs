// NODE_PATH=/opt/node-tools/node_modules node capture.cjs <out dir> <name> <tripId> [days]
// The live trip page of every day as a 3x picture (1080 px wide) plus its texts with y and x in css px, as our own traffic (?rg_internal=1).
const { chromium } = require('playwright'), fs = require('fs'); const [out, n, id, nd = 3] = process.argv.slice(2);
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 360, height: 900 }, deviceScaleFactor: 3 })).newPage();
  await p.goto(`https://roamgem.com/trips/${id}?rg_internal=1`, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(2500); const k = p.getByRole('button', { name: 'Only necessary' }); if (await k.count()) await k.first().click();
  await p.addStyleTag({ content: '.pass-bar{display:none!important}' }); // only .pass-bar: the page's root carries has-pass-bar
  for (let d = 1; d <= +nd; d++) { await p.locator('button,[role=tab]').filter({ hasText: new RegExp('^\\s*Day\\s*' + d + '\\b') }).first().click(); await p.waitForTimeout(1500);
    const H = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < H; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(120); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${n}_d${d}.png`, fullPage: true });
    fs.writeFileSync(`${out}/${n}_d${d}.txt`, await p.evaluate(() => { const o = [], w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) { const s = x.textContent.trim(); if (!s) continue; const r = document.createRange(); r.selectNodeContents(x); const q = r.getBoundingClientRect(); if (q.height) o.push(Math.round(q.top + scrollY) + ' ' + Math.round(q.left) + ' ' + s.slice(0, 150)); } return o.join('\n'); })); }
  await b.close(); })();

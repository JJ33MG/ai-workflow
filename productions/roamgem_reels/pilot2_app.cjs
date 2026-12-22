// Pilot 2 helper: the REAL trip page on roamgem.com (a free visitor, nothing clicked or bought), phone-sized.
// node pilot2_app.cjs <tripId> <outDir>  -> scroll frames sNNN.png (1080x1920), hi.png (dsf 5 still at the end) and chip.json
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [trip, out] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
  const shoot = async (dsf) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: dsf, locale: 'en-GB', isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    // ?rg_internal=1 (22 Dec): our own visit, kept out of RoamGem's numbers.
    await p.goto(`https://roamgem.com/trips/${trip}?rg_internal=1`, { waitUntil: 'networkidle', timeout: 120000 });
    await p.waitForSelector('.toll-chip', { timeout: 60000 });
    await p.waitForTimeout(5000);
    return p;
  };
  // Where the chip sits: scroll so it lands at about 55% of the screen.
  let p = await shoot(3);
  const top = await p.evaluate(() => document.querySelector('.toll-chip').getBoundingClientRect().top + window.scrollY);
  const target = 0; // at the top the map and the chip are both on screen (scrolled, the map's lower half stays dark)
  const N = 0;
  for (let i = 0; i <= N; i++) {
    const k = i / N, e = k * k * (3 - 2 * k);
    await p.evaluate((y) => window.scrollTo(0, y), Math.round(target * e));
    await p.waitForTimeout(60);
    await p.screenshot({ path: `${out}/s${String(i).padStart(3, '0')}.png` });
  }
  const chip = await p.evaluate(() => { const r = document.querySelector('.toll-chip').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, text: document.querySelector('.toll-chip').innerText }; });
  fs.writeFileSync(`${out}/chip.json`, JSON.stringify({ ...chip, target }));
  await p.context().close();
  p = await shoot(5);
  await p.evaluate((y) => window.scrollTo(0, y), target);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/hi.png` });
  await b.close();
  console.log(JSON.stringify(chip));
})();

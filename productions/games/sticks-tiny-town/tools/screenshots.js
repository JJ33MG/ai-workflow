// Screenshots for review: desktop, build menu, golden hour, night, phone, strip only. Usage: node tools/final.js [outdir]
const { chromium } = require('playwright');
const G = 'file://' + require('path').resolve(__dirname, '../build/index.html');
const OUT = process.argv[2] || '/tmp/tiny-town-shots';
require('fs').mkdirSync(OUT, { recursive: true });
const full = (tod, weather) => ({ v: 1, blocks: 2300, total: 9000, built: { house: true, garden: true, workshop: true, cafe: true, treehouse: true, tower: true }, floors: 4, members: ['rob', 'lena', 'biscuit', 'finn', 'mia', 'pickle', 'oma'], tod, weather, wTime: 999, savedAt: Date.now(), sound: false, speed: 1, pumpkin: 0.8 });
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const page = async (w, h, dsf, state, q = '') => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
    p.on('pageerror', e => errs.push(e.message));
    if (state) await p.addInitScript((s) => localStorage.setItem('sticks-tiny-town-v1', JSON.stringify(s)), state);
    await p.goto(G + q); return p;
  };
  // 1: the pitch, a desktop with the town below, clip mode mid-moment
  let p = await page(1440, 900, 1, null, '?clip=1');
  await p.waitForTimeout(9500); await p.screenshot({ path: `${OUT}/1_desktop_1440.png` });
  // 2: build menu open over a young town
  p = await page(1440, 900, 1, { v: 1, blocks: 120, total: 160, built: { house: true }, floors: 0, members: ['rob', 'lena', 'biscuit', 'finn'], tod: 0.4, weather: 'clear', wTime: 999, savedAt: Date.now() });
  await p.waitForTimeout(2500); await p.click('#bBuild'); await p.waitForTimeout(800); await p.screenshot({ path: `${OUT}/2_build_menu_1440.png` });
  // 3: whole town, golden hour, a selfie being photobombed
  p = await page(1440, 900, 2, full(0.74, 'clear'));
  await p.waitForTimeout(2000); await p.evaluate(() => window.__town.run('selfie'));
  const box = await p.locator('#strip').boundingBox();
  await p.waitForTimeout(5200); await p.screenshot({ path: `${OUT}/3_town_golden_hour.png`, clip: { x: 0, y: box.y - 20, width: 1440, height: box.height + 20 } });
  // 4: night, Lena's moment for herself
  p = await page(1440, 900, 2, full(0.93, 'clear'));
  await p.waitForTimeout(1500); await p.evaluate(() => window.__town.run('tea'));
  await p.waitForTimeout(3200); await p.screenshot({ path: `${OUT}/4_night_tea.png`, clip: { x: 0, y: box.y - 20, width: 1440, height: box.height + 20 } });
  await p.waitForTimeout(6000); await p.screenshot({ path: `${OUT}/4b_night_tea.png`, clip: { x: 0, y: box.y - 20, width: 1440, height: box.height + 20 } });
  // 5: phone
  p = await page(390, 844, 3, null, '?clip=1');
  await p.waitForTimeout(7000); await p.screenshot({ path: `${OUT}/5_phone.png` });
  // 6: strip only
  p = await page(1280, 200, 2, full(0.5, 'snow'), '?view=strip');
  await p.waitForTimeout(1500); await p.evaluate(() => window.__town.run('snowball'));
  await p.waitForTimeout(4500); await p.screenshot({ path: `${OUT}/6_strip_only_snow.png` });
  // performance: frame cost
  const cost = await p.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); function f() { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(n); } requestAnimationFrame(f); }));
  console.log('rAF callbacks in 3s', cost, 'errors', errs);
  await b.close();
})();

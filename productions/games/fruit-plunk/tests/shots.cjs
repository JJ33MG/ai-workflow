// Screenshots of title, aiming, a win, a bonk, a near miss and several places at a phone and a laptop size.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp/claude-0/fp';
const file = 'file://' + path.resolve(__dirname, '..', 'build/index.html');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [tag, w, h] of [['laptop', 1366, 768], ['phone', 390, 844], ['phoneland', 844, 390]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: tag !== 'laptop' });
    p.on('pageerror', e => errs.push(tag + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(tag + ': ' + m.text()); });
    await p.goto(file); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${tag}_title.png` });
    await p.goto('about:blank'); await p.goto(file + '#test'); await p.waitForTimeout(300);
    const shot = async (name, lvl, fn, wait) => { await p.evaluate(i => window.__fp.go(i), lvl); await p.waitForTimeout(250); await p.evaluate(fn); await p.waitForTimeout(wait); await p.screenshot({ path: `${out}/${tag}_${name}.png` }); };
    await shot('l1_tut', 0, () => {}, 400);
    await shot('aim', 2, () => { window.__fp.S.aim = { ang: 0.5, p: 0.8 }; }, 200);
    await shot('win', 0, () => { const F = window.__fp, s = F.solve(0, F.S.clock); F.fire(s.best.deg, s.best.p); }, 1100);
    await shot('wincard', 0, () => { const F = window.__fp, s = F.solve(0, F.S.clock); F.fire(s.best.deg, s.best.p); }, 2600);
    await shot('bonk', 1, () => { const F = window.__fp; for (let a = 0; a < 40; a += 0.5) for (let q = 0.3; q <= 1; q += 0.01) { const h = F.simulate(F.LV(), a * Math.PI / 180, q, F.S.clock); if (h.kind === 'head') { F.fire(a, q); return; } } }, 1500);
    await shot('near', 4, () => { const F = window.__fp; for (let a = 0; a < 40; a += 0.5) for (let q = 0.3; q <= 1; q += 0.01) { const h = F.simulate(F.LV(), a * Math.PI / 180, q, F.S.clock); if (h.kind === 'hat') { F.fire(a, q); return; } } }, 1300);
    for (const L of [7, 8, 10, 12, 14, 16, 17, 19, 21]) await shot('lvl' + (L + 1), L, () => { window.__fp.S.aim = { ang: 0.45, p: 0.7 }; }, 300);
    await p.evaluate(() => window.__fp.go(5)); await p.click('#levels'); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${tag}_levels.png` });
    await p.close();
  }
  console.log('errors:', errs.join(' | ') || 'none'); await b.close();
})();

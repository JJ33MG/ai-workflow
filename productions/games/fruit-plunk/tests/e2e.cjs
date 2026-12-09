// Real input and packaging checks: mouse drag (1366x768) and touch drag (390x844) win levels; title, levels, mute;
// the source saves progress and locks levels, the CG build saves nothing and opens every level; no network requests; no errors.
const { chromium } = require('playwright');
const path = require('path');
const root = path.resolve(__dirname, '..'), build = 'file://' + root + '/build/index.html', src = 'file://' + root + '/index.html';
const res = []; const ok = (name, cond) => { res.push(`${cond ? 'PASS' : 'FAIL'} ${name}`); };
(async () => {
  const b = await chromium.launch(); const errs = [], reqs = [];
  const watch = (p, tag) => { p.on('pageerror', e => errs.push(tag + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(tag + ': ' + m.text()); });
    p.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('about:')) reqs.push(tag + ': ' + u); }); };
  // solve in page, then drag for real
  const aimFor = (p, i) => p.evaluate(i => { const F = window.__fp; F.go(i); const s = F.solve(i, 0); return F.dragFor(s.best.deg, s.best.p); }, i);
  // 1. mouse, laptop, build
  { const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p = await ctx.newPage(); watch(p, 'mouse');
    await p.goto(build + '#test'); await p.waitForTimeout(400);
    for (const i of [0, 2, 5]) {
      const [sx, sy, ex, ey] = await aimFor(p, i);
      await p.mouse.move(sx, sy); await p.mouse.down(); for (let k = 1; k <= 12; k++) await p.mouse.move(sx + (ex - sx) * k / 12, sy + (ey - sy) * k / 12);
      await p.mouse.up(); await p.waitForFunction(() => window.__fp.S.state === 'done', null, { timeout: 6000 }).catch(() => {});
      const st = await p.evaluate(i => window.__fp.S.stars[i] || 0, i); ok(`mouse drag wins level ${i + 1} (${st} stars)`, st === 3);
    }
    await ctx.close(); }
  // 2. touch, phone portrait, build (real touch events through CDP)
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); const p = await ctx.newPage(); watch(p, 'touch');
    const cdp = await ctx.newCDPSession(p);
    await p.goto(build + '#test'); await p.waitForTimeout(400);
    for (const i of [1, 3]) {
      const [sx, sy, ex, ey] = await aimFor(p, i);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
      for (let k = 1; k <= 12; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + (ex - sx) * k / 12, y: sy + (ey - sy) * k / 12 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForFunction(() => window.__fp.S.state === 'done', null, { timeout: 6000 }).catch(() => {});
      const st = await p.evaluate(i => window.__fp.S.stars[i] || 0, i); ok(`touch drag wins level ${i + 1} (${st} stars)`, st === 3);
    }
    // rotate the phone mid-level
    await p.evaluate(() => window.__fp.go(7)); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(300); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
    ok('rotate mid-level keeps running', await p.evaluate(() => window.__fp.S.state === 'aim'));
    await ctx.close(); }
  // 3. CG build: title, play, levels all open, mute, nothing saved
  { const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p = await ctx.newPage(); watch(p, 'cg');
    await p.goto(build); await p.waitForTimeout(500);
    ok('title card shows', await p.isVisible('text=Fruit Plunk'));
    await p.click('text=Play'); await p.waitForTimeout(200);
    ok('Play hides the card', await p.evaluate(() => document.getElementById('card').hidden));
    await p.click('#mute'); ok('mute toggles', (await p.getAttribute('#mute', 'aria-pressed')) === 'true'); await p.click('#mute');
    await p.click('#levels'); await p.waitForTimeout(200);
    const locked = await p.$$eval('.grid button', bs => bs.filter(x => x.disabled).length), count = await p.$$eval('.grid button', bs => bs.length);
    ok(`CG: all ${count} levels open`, locked === 0 && count === 22);
    await p.click('.grid button >> text=17'); await p.waitForTimeout(200);
    ok('level 17 starts from the level grid', (await p.textContent('#levels')).includes('Level 17/22'));
    ok('CG: nothing in localStorage', await p.evaluate(() => localStorage.length === 0));
    await ctx.close(); }
  // 4. source (non-CG): progress saved, later levels locked, survives a reload
  { const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p = await ctx.newPage(); watch(p, 'src');
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(src + '#test'); await p.waitForTimeout(400);
    await p.evaluate(() => { const F = window.__fp; F.go(0); const s = F.solve(0, F.S.clock); F.fire(s.best.deg, s.best.p); });
    await p.waitForFunction(() => window.__fp.S.state === 'done', null, { timeout: 6000 });
    const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('fruit-plunk') || '{}'));
    ok('source saves stars', stored.stars && stored.stars[0] === 3);
    await p.goto('about:blank'); await p.goto(src); await p.waitForTimeout(400);
    await p.click('text=Levels'); await p.waitForTimeout(200);
    const open = await p.$$eval('.grid button', bs => bs.filter(x => !x.disabled).map(x => x.firstChild.nodeValue));
    ok(`source: after reload levels ${open.join(',')} open`, open.join(',') === '1,2');
    await ctx.close(); }
  ok('no network requests from the build: ' + (reqs.filter(r => !r.startsWith('src')).join(' ') || 'none'), reqs.filter(r => !r.startsWith('src')).length === 0);
  ok('no console or page errors: ' + (errs.filter(e => !/net::ERR_FAILED|ERR_BLOCKED|Failed to load resource/.test(e)).join(' | ') || 'none'), errs.filter(e => !/net::ERR_FAILED|ERR_BLOCKED|Failed to load resource/.test(e)).length === 0);
  console.log(res.join('\n')); await b.close(); process.exit(res.some(r => r.startsWith('FAIL')) ? 1 : 0);
})();

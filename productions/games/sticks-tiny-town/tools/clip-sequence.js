// 60 seconds of clip mode: a frame every 4 s and every line the Sticks say. Usage: node tools/seq.js [outdir]
const { chromium } = require('playwright');
const G = require('path').resolve(__dirname, '../build/index.html');
const OUT = process.argv[2] || '/tmp/tiny-town-shots';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + G + '?clip=1');
  const box = await p.locator('#strip').boundingBox();
  const said = new Set(); const log = [];
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(1000);
    const st = await p.evaluate(() => ({ b: Math.floor(window.__town.S.blocks), built: Object.keys(window.__town.S.built).length, tod: window.__town.S.tod.toFixed(2), w: window.__town.S.weather, m: window.__town.S.members.length, say: window.__town.chars.filter(c => c.bubble).map(c => c.who + ': ' + c.bubble.text) }));
    for (const s of st.say) if (!said.has(s)) { said.add(s); log.push(`${i}s ${s}`); }
    if (i % 4 === 3) await p.screenshot({ path: `${OUT}/f${String(i + 1).padStart(2, '0')}.png`, clip: { x: 0, y: box.y - 10, width: 1440, height: box.height + 10 } });
    if (i === 59) console.log(JSON.stringify(st));
  }
  console.log(log.join('\n'));
  console.log('errors', errs);
  await b.close();
})();

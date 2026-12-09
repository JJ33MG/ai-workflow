// Renders store/cover_*.png from store/cover_template.html (Fredoka 600 inlined). Usage: node tools/render_covers.cjs
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const store = path.join(__dirname, '..', 'store');
const font = fs.readFileSync('/tmp/claude-0/fs/fredoka/package/files/fredoka-latin-600-normal.woff2').toString('base64');
const tmp = path.join(os.tmpdir(), 'dewlines_cover.html');
fs.writeFileSync(tmp, fs.readFileSync(path.join(store, 'cover_template.html'), 'utf8').replace('__FONT__', font));
(async () => { const b = await chromium.launch();
  for (const [n, w, h] of [['landscape_1920x1080', 1920, 1080], ['portrait_800x1200', 800, 1200], ['square_800x800', 800, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto('file://' + tmp); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(store, `cover_${n}.png`) }); await p.close(); }
  await b.close(); })();

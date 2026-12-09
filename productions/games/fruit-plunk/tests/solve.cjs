// Every level must be winnable: the in-page solver searches angle x power for a first-shot win, fires it in the real game,
// and the win card must appear. Also reports how forgiving each level is. Usage: node tests/solve.cjs [build|src]
const { chromium } = require('playwright');
const path = require('path');
const which = process.argv[2] || 'build';
const file = 'file://' + path.resolve(__dirname, '..', which === 'src' ? 'index.html' : 'build/index.html') + '#test';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  if (which === 'src') await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(file); await p.waitForTimeout(400);
  const n = await p.evaluate(() => window.__fp.LEVELS.length); let ok = 0;
  for (let i = 0; i < n; i++) {
    await p.evaluate(i => window.__fp.go(i), i); await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const F = window.__fp, t0 = F.S.clock, s = F.solve(F.S.level, t0); if (s.best) F.fire(s.best.deg, s.best.p); return { ...s, t0 }; });
    // phases: for moving levels, how often a winning shot exists across launch times
    const ph = await p.evaluate(i => { const F = window.__fp, l = F.LEVELS[i]; if (!l.move && !l.birds && !l.bounce) return null; let c = 0; const N = 8; for (let k = 0; k < N; k++) if (F.solve(i, 0.37 + k * 0.53, 1, 0.02).wins) c++; return `${c}/${N}`; }, i);
    await p.waitForFunction(() => window.__fp.S.state === 'done', null, { timeout: 8000 }).catch(() => {});
    const card = await p.evaluate(() => document.getElementById('card').hidden ? '' : document.querySelector('#card h2').textContent);
    const st = await p.evaluate(i => window.__fp.S.stars[i] || 0, i);
    const won = st === 3 && !/Bonk|Out/.test(card);
    if (won) ok++;
    console.log(`L${String(i + 1).padStart(2)} ${won ? 'WIN ' : 'FAIL'} ${card.padEnd(18)} wins ${String(r.wins).padStart(4)}/${r.tried} best ${r.best ? r.best.deg + '° ' + (r.best.p * 100).toFixed(0) + '% nb ' + r.best.nb + '/25' : '-'}${ph ? ' phases ' + ph : ''}`);
  }
  console.log(`${ok}/${n} levels won; errors: ${errs.join(' | ') || 'none'}`);
  await b.close(); process.exit(ok === n && !errs.length ? 0 : 1);
})();

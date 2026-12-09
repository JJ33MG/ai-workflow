// Checks for Dewlines. Usage: node tools/test.cjs [build]
// 1. Node: every level parses, is not already solved, its stored solution waters every flower, and the solver
//    independently proves the 3-star par is the fewest taps possible (exhaustive branch and bound).
// 2. Browser (Playwright): no console errors; at 390x844 and 1366x768 level 1 is solved by real mouse clicks from
//    the title screen; hints alone finish a later level; undo works; the CrazyGames build opens every level.
const path = require("path");
const { parseLevel, flow, solve, levelCost, turns } = require("./load.cjs");
const html = require("fs").readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const block = html.slice(html.indexOf("// LEVELS-BEGIN"), html.indexOf("// LEVELS-END"));
const { LEVELS, GARDENS } = new Function(block + "\nreturn { LEVELS, GARDENS };")();
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; console.log("FAIL", msg); } };
console.log(`${LEVELS.length} levels in ${GARDENS.length} gardens`);
LEVELS.forEach((d, i) => {
  const L = parseLevel(d), t0 = Date.now();
  ok(!flow(L, L.rot).win, `L${i + 1} starts solved`);
  ok(flow(L, L.sol).win, `L${i + 1} stored solution does not win`);
  ok(levelCost(L, L.rot, L.sol) === L.par, `L${i + 1} par does not match its stored solution`);
  const r = solve(L, L.rot, L.par, 5e7);
  ok(r && r.R && r.exact && r.cost === L.par, `L${i + 1} solver did not prove par ${L.par} (${r && r.cost})`);
  const lower = r && r.cost > 0 ? solve(L, L.rot, L.par - 1, 5e7) : null;
  ok(!lower || (!lower.R && lower.cost !== -1), `L${i + 1} a cheaper solution exists or search aborted`);
  const tw = [L.cells.some((c) => c.fx) && "stone", L.cells.filter((c) => c.t === "F").length > 1 && "2 flowers", L.cells.some((c) => c.t === "B") && "bridge", L.ns && "no-spill"].filter(Boolean);
  console.log(`L${String(i + 1).padStart(2)} ${L.n}x${L.n} par ${String(L.par).padStart(2)} tiles ${L.cells.filter(turns).length} ${tw.join(", ")} (${Date.now() - t0} ms)`);
});

(async () => {
  const { chromium } = require("playwright");
  const b = await chromium.launch();
  const files = [path.join(__dirname, "..", "index.html")];
  if (process.argv[2] === "build") files.push(path.join(__dirname, "..", "build", "index.html"));
  for (const file of files) {
    const isBuild = file.includes("build");
    for (const [w, h] of [[390, 844], [1366, 768], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900 });
      const p = await ctx.newPage(), errs = [];
      p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text()); });
      p.on("pageerror", (e) => errs.push(String(e)));
      if (isBuild) await p.route(/^https?:/, (r) => { errs.push("network request: " + r.request().url()); r.abort(); });
      await p.goto("file://" + file + "#qa");
      await p.waitForTimeout(500);
      await p.click("text=Play");
      await p.waitForTimeout(300);
      // solve level 1 with real clicks: read the needed taps from the page, then click the tile centres
      const plan = await p.evaluate(() => {
        const L = window.__dl.L(), n = L.n, out = [];
        L.cells.forEach((c, i) => { const k = window.__dl.need(i); for (let q = 0; q < k; q++) out.push(window.__dl.center(i)); });
        return out;
      });
      for (const pt of plan) { if (w < 900) await p.touchscreen.tap(pt.x, pt.y); else await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(220); }
      await p.waitForTimeout(2600);
      const txt = await p.textContent("#card");
      ok(/move/.test(txt || "") && !(await p.isHidden("#card")), `${w}x${h} level 1 not solved by clicks: ${txt}`);
      const shot = `/tmp/claude-0/-home-user/b7a0801b-66eb-5c17-bd44-8ed2dc2d6785/scratchpad/t_${isBuild ? "b" : "d"}_${w}x${h}.png`;
      await p.screenshot({ path: shot });
      if (w === 1366) {
        // next level: undo puts a tile back, then hints alone finish it
        await p.click("text=Next level"); await p.waitForTimeout(300);
        const before = await p.evaluate(() => window.__dl.R().join(""));
        const c0 = await p.evaluate(() => { const L = window.__dl.L(); const i = L.cells.findIndex((c, i) => window.__dl.need(i) > 0); return window.__dl.center(i); });
        await p.mouse.click(c0.x, c0.y); await p.waitForTimeout(250); await p.click("#undo"); await p.waitForTimeout(250);
        ok(before === (await p.evaluate(() => window.__dl.R().join(""))), "undo did not restore the board");
        for (let k = 0; k < 40 && (await p.isHidden("#card")); k++) { await p.click("#hint"); await p.waitForTimeout(300); }
        await p.waitForTimeout(2600);
        ok(/hint/.test((await p.textContent("#card")) || ""), "hints did not finish level 2");
        // hints on a no-spill level with two flowers
        await p.evaluate(() => window.__dl.go(46)); await p.waitForTimeout(200);
        for (let k = 0; k < 80 && (await p.isHidden("#card")); k++) { await p.click("#hint"); await p.waitForTimeout(220); }
        await p.waitForTimeout(2600);
        ok(!(await p.isHidden("#card")), "hints did not finish level 47");
        await p.screenshot({ path: shot.replace(".png", "_l47.png") });
        // level picker: CG build has every level open, the normal build only what was reached
        await p.evaluate(() => window.__dl.go(3)); await p.waitForTimeout(100);
        await p.click("#lvl"); await p.waitForTimeout(300);
        const open = await p.$$eval(".grid button:not([disabled])", (bs) => bs.length);
        ok(isBuild ? open === LEVELS.length : open < LEVELS.length, `level picker opens ${open} of ${LEVELS.length} levels`);
        await p.screenshot({ path: shot.replace(".png", "_levels.png") });
        const store = await p.evaluate(() => { try { return localStorage.getItem("dewlines"); } catch { return "x"; } });
        ok(isBuild ? store === null : !!store, `localStorage ${isBuild ? "written in CG build" : "not written"}: ${store}`);
      }
      // the biggest board keeps every tile a comfortable tap target (at least 40 px)
      const big = LEVELS.reduce((m, d, i) => (parseLevel(d).n > parseLevel(LEVELS[m]).n ? i : m), 0);
      await p.evaluate((i) => window.__dl.go(i, false), big); await p.waitForTimeout(150);
      const tile = await p.evaluate(() => { const a = window.__dl.center(0), b = window.__dl.center(1); return b.x - a.x; });
      ok(tile >= 40, `${w}x${h} level ${big + 1} tiles are ${tile.toFixed(1)} px`);
      console.log(`  ${w}x${h}: level ${big + 1} (${parseLevel(LEVELS[big]).n}x${parseLevel(LEVELS[big]).n}) tiles ${tile.toFixed(1)} px`);
      if (!isBuild) await p.screenshot({ path: shot.replace(".png", `_l${big + 1}.png`) });
      ok(errs.length === 0, `${path.basename(path.dirname(file))} ${w}x${h} console: ${errs.join(" | ")}`);
      console.log(`${isBuild ? "build" : "dev"} ${w}x${h}: level 1 by clicks ok, ${errs.length} console errors`);
      await ctx.close();
    }
  }
  await b.close();
  console.log(fail ? `${fail} FAILED` : "ALL PASSED");
  process.exit(fail ? 1 : 0);
})();

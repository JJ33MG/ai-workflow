// Renders store/cover_*.png from store/cover_template.html + store/frame_*.png (tools/cover_shots.mjs) with the
// Baloo 2 ExtraBold title font (SIL OFL 1.1, tools/fonts/). Sizes: CrazyGames' 3 mandatory covers.
// Usage: node tools/render_covers.mjs
import { chromium } from "./pw.mjs";
import { copyFileSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import http from "node:http";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const store = path.join(here, "../store");
const dir = mkdtempSync(path.join(os.tmpdir(), "p3d-cover-"));
copyFileSync(path.join(here, "fonts/baloo-2-latin-800-normal.woff2"), path.join(dir, "title.woff2"));
const tpl = readFileSync(path.join(store, "cover_template.html"), "utf8").replaceAll("__FONT__", "title.woff2");
// served over http (Chromium refuses web fonts from file:// pages)
const srv = http.createServer((q, r) => { const f = path.join(dir, path.basename(decodeURIComponent(q.url.split("?")[0]))); let body; try { body = readFileSync(f); } catch { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html" : f.endsWith(".png") ? "image/png" : "font/woff2" }); r.end(body); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch();
for (const [shape, w, h] of [["landscape", 1920, 1080], ["portrait", 800, 1200], ["square", 800, 800]]) {
  const html = path.join(dir, `${shape}.html`);
  copyFileSync(path.join(store, `frame_${shape}.png`), path.join(dir, `${shape}.png`));
  writeFileSync(html, tpl.replaceAll("__SHOT__", `${shape}.png`));
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(base + path.basename(html));
  await p.evaluate(async () => { await document.fonts.load("800 50px T"); await document.fonts.ready; await document.querySelector("img").decode(); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(store, `cover_${shape}_${w}x${h}.png`) });
  await p.close();
  console.log("cover", `cover_${shape}_${w}x${h}.png`);
}
await b.close();
srv.close();
rmSync(dir, { recursive: true, force: true });

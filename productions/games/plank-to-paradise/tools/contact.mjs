// Renders every texture on one page (DPR 2) so the style can be checked by eye. Usage: node tools/contact.mjs out.png
import { build } from "esbuild";
import { chromium } from "./pw.mjs";
import { writeFileSync } from "node:fs";
const out = process.argv[2] ?? "/tmp/claude-0/ptp/contact.png";
const r = await build({ stdin: { contents: `import { DRAW } from "./src/art/textures.js";
  const wrap = document.body; wrap.style.cssText = "margin:0;background:#2a8cab;display:flex;flex-wrap:wrap;gap:10px;padding:10px;font:12px sans-serif;color:#fff";
  for (const [k, f] of Object.entries(DRAW)) { const c = f(); const d = document.createElement("div"); d.style.cssText="text-align:center"; c.style.width = c.width/2+"px"; c.style.height = c.height/2+"px"; c.style.background = k==="water"||k==="sparkle"?"":"rgba(0,0,0,0.08)"; d.append(c, document.createElement("br"), k); wrap.append(d); }`, resolveDir: process.cwd() }, bundle: true, write: false, format: "iife" });
const html = `<!doctype html><body><script>${r.outputFiles[0].text}</script></body>`;
writeFileSync("/tmp/claude-0/ptp/contact.html", html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 2 });
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto("file:///tmp/claude-0/ptp/contact.html"); await p.screenshot({ path: out, fullPage: true }); await b.close();
console.log(out, errs);

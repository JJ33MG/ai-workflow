// Playwright is preinstalled globally (not a dependency of the game).
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require(execSync("npm root -g").toString().trim() + "/playwright"); }
export const { chromium } = pw;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../build"), types = { ".html": "text/html", ".js": "text/javascript", ".woff2": "font/woff2", ".txt": "text/plain" };
export async function serve() { const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html").replace(/^\/games\/x/, "")); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { "content-type": types[path.extname(f)] ?? "application/octet-stream" }).end(readFileSync(f)); }); await new Promise((k) => s.listen(0, "127.0.0.1", k)); return { url: `http://127.0.0.1:${s.address().port}/games/x/`, close: () => s.close() }; }
export const launch = () => chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"] });

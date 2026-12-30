// Builds build/ (index.html, game.js, fonts, CREDITS.txt), a static folder with relative paths. Usage: node build.mjs [--zip]
// --zip also writes store/snow-rally.zip with the CrazyGames SDK v3 tag (src/platform.js uses it when present).
import { build } from "esbuild";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, "build");
rmSync(out, { recursive: true, force: true }); mkdirSync(path.join(out, "fonts"), { recursive: true });
// splitting: another world's code is its own small file, fetched only when a course there is chosen
await build({ entryPoints: { game: path.join(here, "src/main.js") }, bundle: true, splitting: true, minify: true, format: "esm", target: "es2022", outdir: out, chunkNames: "part-[hash]", legalComments: "none" });
for (const f of ["index.html", "CREDITS.txt"]) cpSync(path.join(here, f), path.join(out, f));
for (const f of readdirSync(path.join(here, "assets"))) cpSync(path.join(here, "assets", f), path.join(out, "fonts", f));
const size = (d) => readdirSync(d).reduce((s, f) => { const p = path.join(d, f); return s + (statSync(p).isDirectory() ? size(p) : statSync(p).size); }, 0);
console.log(`build ${(size(out) / 1024).toFixed(0)} KB, game.js ${(statSync(path.join(out, "game.js")).size / 1024).toFixed(0)} KB`);

if (process.argv.includes("--zip")) {
  const SDK = '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>', tag = '<script type="module" src="game.js"></script>', stage = mkdtempSync(path.join(os.tmpdir(), "rally-zip-"));
  cpSync(out, stage, { recursive: true }); const html = readFileSync(path.join(stage, "index.html"), "utf8"); if (!html.includes(tag)) throw new Error("index.html: game.js script tag not found");
  writeFileSync(path.join(stage, "index.html"), html.replace(tag, `${SDK}\n${tag}`)); mkdirSync(path.join(here, "store"), { recursive: true }); const zip = path.join(here, "store/snow-rally.zip"); rmSync(zip, { force: true });
  execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: stage }); rmSync(stage, { recursive: true, force: true }); console.log(`zip ${(statSync(zip).size / 1024).toFixed(0)} KB`);
}

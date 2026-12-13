// Builds build/ (index.html, game.js, audio): our own site, no portal SDK. Usage: node build.mjs
// node build.mjs --zip also writes store/plank-to-paradise-3d.zip for CrazyGames: the same files, with the CrazyGames
// SDK v3 script tag added to index.html (src/platform.js uses it when present; it is the only outside request).
import { build } from "esbuild";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, "build");
rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, "audio"), { recursive: true });
await build({
  entryPoints: [path.join(here, "src/main.js")], bundle: true, minify: true, format: "esm", target: "es2022",
  outfile: path.join(out, "game.js"), legalComments: "none",
});
cpSync(path.join(here, "index.html"), path.join(out, "index.html"));
cpSync(path.join(here, "assets/music_ocean.mp3"), path.join(out, "audio/music_ocean.mp3"));
cpSync(path.join(here, "CREDITS.txt"), path.join(out, "CREDITS.txt"));
const size = (d) => readdirSync(d).reduce((s, f) => { const p = path.join(d, f); return s + (statSync(p).isDirectory() ? size(p) : statSync(p).size); }, 0);
console.log(`build ${(size(out) / 1024 / 1024).toFixed(2)} MB, game.js ${(statSync(path.join(out, "game.js")).size / 1024).toFixed(0)} KB`);

if (process.argv.includes("--zip")) {
  const SDK = '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>';
  const stage = mkdtempSync(path.join(os.tmpdir(), "p3d-zip-"));
  cpSync(out, stage, { recursive: true });
  const html = readFileSync(path.join(stage, "index.html"), "utf8");
  const tag = '<script type="module" src="game.js"></script>';
  if (!html.includes(tag)) throw new Error("index.html: game.js script tag not found");
  writeFileSync(path.join(stage, "index.html"), html.replace(tag, `${SDK}\n${tag}`));
  const zip = path.join(here, "store/plank-to-paradise-3d.zip");
  rmSync(zip, { force: true });
  execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: stage });
  rmSync(stage, { recursive: true, force: true });
  console.log(`zip ${(statSync(zip).size / 1024 / 1024).toFixed(2)} MB -> store/plank-to-paradise-3d.zip`);
}

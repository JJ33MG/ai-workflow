// Builds build/ (index.html, game.js, audio). Usage: node build.mjs
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, readdirSync, statSync } from "node:fs";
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

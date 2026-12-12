// Builds build/ (index.html, game.js, game.css, fonts, audio, CREDITS.txt).
// Usage: node build.mjs   (run tools/sfx.py first if the sounds changed)
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, readdirSync, statSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, "build");
rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, "fonts"), { recursive: true });
mkdirSync(path.join(out, "audio"), { recursive: true });

await build({
  entryPoints: [path.join(here, "src/main.js")], bundle: true, minify: true, format: "esm", target: "es2022",
  outfile: path.join(out, "game.js"), loader: { ".woff2": "file" }, external: ["fonts/*"], legalComments: "none",
});
cpSync(path.join(here, "index.html"), path.join(out, "index.html"));
for (const w of [500, 600, 700]) cpSync(path.join(here, `node_modules/@fontsource/fredoka/files/fredoka-latin-${w}-normal.woff2`), path.join(out, `fonts/fredoka-${w}.woff2`));
for (const f of readdirSync(path.join(here, "assets/sfx"))) cpSync(path.join(here, "assets/sfx", f), path.join(out, "audio", f));
for (const f of readdirSync(path.join(here, "assets/music"))) cpSync(path.join(here, "assets/music", f), path.join(out, "audio", `music_${f}`));
cpSync(path.join(here, "CREDITS.txt"), path.join(out, "CREDITS.txt"));

const js = readFileSync(path.join(out, "game.js"), "utf8");
const urls = (js.match(/https?:\/\/[^\s"'`)]+/g) ?? []).filter((u) => !/w3\.org|phaser\.io|github\.com\/photonstorm|crazygames/.test(u));
if (urls.length) console.warn("note: URLs inside the bundle (not fetched at runtime):", [...new Set(urls)].slice(0, 5));

const size = (d) => readdirSync(d).reduce((s, f) => { const p = path.join(d, f); return s + (statSync(p).isDirectory() ? size(p) : statSync(p).size); }, 0);
// The CrazyGames zip only on request (milestone 3): `node build.mjs --zip`.
const zip = path.join(here, "plank-to-paradise.zip");
rmSync(zip, { force: true });
if (process.argv.includes("--zip")) execFileSync("zip", ["-qr", zip, "."], { cwd: out });
console.log(`build ${(size(out) / 1024 / 1024).toFixed(2)} MB, game.js ${(statSync(path.join(out, "game.js")).size / 1024).toFixed(0)} KB${process.argv.includes("--zip") ? `, zip ${(statSync(zip).size / 1024 / 1024).toFixed(2)} MB` : ""}`);

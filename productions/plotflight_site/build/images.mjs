// Makes every landscape image of the site from one master per example (build/masters/<slug>.jpg, card-free, 3200x1800,
// never under 1920; the HERO's must be 3200). Run after adding or replacing a master:
//   node build/images.mjs && node build/build.mjs
// Per example it writes into site/img/ex/: <slug>-<w>.jpg (16:9, never wider than the master: no upscaling; the 3200
// size only for HERO, whose first screen on a 1440x900 laptop at 2x is 3200 px wide),
// <slug>-p<w>.jpg (portrait crop for the phone hero, around the example's `focus`; only for HERO), <slug>-og.jpg
// (1200x630, the share image), and for
// a master named <slug>-poster.jpg / <slug>-poster-tall.jpg / <slug>-poster-nl.jpg (the Dutch film) the video posters. The sizes that exist are written to
// build/images.json, which build.mjs reads for srcset and width/height. No file is larger than MAX bytes (the 2560 size: MAX_2560, the hero's 3200: MAX_3200).
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { EXAMPLES, HERO, HERO_NL } from './config.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const MASTERS = join(HERE, 'masters');
// PF_SITE + PF_ALL_EXAMPLES=1: the site with every example on, in another folder, to look at it before it goes live.
const SITE_DIR = process.env.PF_SITE || join(HERE, '..', 'site');
const OUT = join(SITE_DIR, 'img', 'ex');
const MAX = 350_000;
const MAX_2560 = 600_000;        // only the 2560 px size (2x laptops) may be heavier
const MAX_3200 = 900_000;        // the hero only
const WIDE = [640, 960, 1280, 1920, 2560];
const HERO_WIDE = 3200;
const HEROES = [HERO, HERO_NL];     // the first pictures of / and /nl
const TALL = [585, 780, 1170];      // phone hero: 390 css px at 1.5x, 2x, 3x
const TALL_RATIO = 39 / 46;         // the phone hero box (see .hero picture in site.css)
mkdirSync(OUT, { recursive: true });

async function save(img, file, max = MAX) {
  for (let q = 82; q >= 50; q -= 4) {
    await img.clone().jpeg({ quality: q, mozjpeg: true }).toFile(file);
    if (statSync(file).size <= max) return;
  }
  throw new Error(`${file} stays above ${max} bytes`);
}

for (const f of readdirSync(OUT)) rmSync(join(OUT, f)); // start clean: no stale sizes of an older master
const manifest = {};
for (const e of EXAMPLES) {
  const src = join(MASTERS, `${e.slug}.jpg`);
  if (!existsSync(src)) throw new Error(`missing master ${src} for example "${e.slug}"`);
  const { width: W, height: H } = await sharp(src).metadata();
  if (W < 1920 || Math.abs(W / H - 16 / 9) > 0.01) throw new Error(`${src}: a master is 16:9 and at least 1920 wide (is ${W}x${H})`);
  if (HEROES.includes(e.slug) && W < HERO_WIDE) throw new Error(`${src}: the hero's master must be ${HERO_WIDE} wide (is ${W}), or a 2x laptop enlarges it`);
  const m = (manifest[e.slug] = { master: [W, H], wide: [], tall: [], og: `/img/ex/${e.slug}-og.jpg` });
  for (const w of [...WIDE, ...(HEROES.includes(e.slug) ? [HERO_WIDE] : [])].filter((x) => x <= W)) {
    await save(sharp(src).resize({ width: w }), join(OUT, `${e.slug}-${w}.jpg`), w >= 3200 ? MAX_3200 : w >= 2560 ? MAX_2560 : MAX);
    m.wide.push([w, Math.round((w * H) / W)]);
  }
  // portrait crop: full height, centred on focus x (0..1), clamped to the frame
  const cw = Math.round(H * TALL_RATIO), fx = e.focus?.[0] ?? 0.5;
  const left = Math.max(0, Math.min(W - cw, Math.round(fx * W - cw / 2)));
  const crop = () => sharp(src).extract({ left, top: 0, width: cw, height: H });
  // only a hero is shown as a portrait (phone home page)
  for (const w of !HEROES.includes(e.slug) ? [] : [...new Set([...TALL.filter((x) => x < cw), Math.min(cw, TALL[TALL.length - 1])])]) {
    const buf = await crop().toBuffer();
    await save(sharp(buf).resize({ width: w }), join(OUT, `${e.slug}-p${w}.jpg`));
    m.tall.push([w, Math.round(w / TALL_RATIO)]);
  }
  await save(sharp(src).resize({ width: 1200, height: 630, fit: 'cover' }), join(OUT, `${e.slug}-og.jpg`));
  for (const [suffix, key, width] of [['-poster', 'poster', 1920], ['-poster-tall', 'posterTall', 1080], ['-poster-nl', 'posterNl', 1920]]) {
    const p = join(MASTERS, `${e.slug}${suffix}.jpg`);
    if (!existsSync(p)) continue;
    const meta = await sharp(p).metadata();
    const w = Math.min(width, meta.width);
    await save(sharp(p).resize({ width: w }), join(OUT, `${e.slug}${suffix}.jpg`));
    m[key] = [`/img/ex/${e.slug}${suffix}.jpg`, w, Math.round((w * meta.height) / meta.width)];
  }
}
writeFileSync(process.env.PF_SITE ? join(SITE_DIR, '..', 'images.json') : join(HERE, 'images.json'), JSON.stringify(manifest, null, 1) + '\n');
const files = readdirSync(OUT);
console.log(`images: ${files.length} files in site/img/ex, largest ${Math.max(...files.map((f) => statSync(join(OUT, f)).size))} bytes`);

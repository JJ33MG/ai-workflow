// The inline pictures of PlotFlight's cold mail (lib/plotStills.ts): cut from the examples' own card-free masters, so
// that no building is in view, 960 px wide (480 shown, sharp on a 2x screen) and light enough for a mail.
// Run after an example's master changed, and look at every picture: npx tsx src/scripts/plotMailStills.ts
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const ROOT = new URL("../../", import.meta.url).pathname;
const OUT = `${ROOT}src/plotflight/mail`;
/** left, top, width, height in the 3200 px master. */
const CROPS: Record<string, [number, number, number, number]> = {
  blanco: [345, 368, 2005, 1312],
  watauga: [924, 330, 2079, 1010],
  bridger: [529, 248, 2256, 1269],
  brewster: [388, 212, 2256, 1269],
  hale: [600, 248, 2256, 1269],
};
const MAX = 62_000;

await mkdir(OUT, { recursive: true });
for (const [slug, [left, top, width, height]] of Object.entries(CROPS)) {
  const small = await sharp(`${ROOT}productions/plotflight_site/build/masters/${slug}.jpg`).extract({ left, top, width, height }).resize({ width: 960, kernel: "lanczos3" }).toBuffer();
  let file: Buffer | null = null, used = "";
  // A little softening saves more than a lower quality, but shows: so as little as possible.
  for (const blur of [0, 0.4, 0.55, 0.7, 0.85]) {
    for (let q = 78; q >= 42 && !file; q -= 2) {
      const f = await (blur ? sharp(small).blur(blur) : sharp(small)).jpeg({ quality: q, mozjpeg: true }).toBuffer();
      if (f.length <= MAX) { file = f; used = `q${q} blur ${blur}`; }
    }
    if (file) break;
  }
  if (!file) throw new Error(`${slug}: does not fit in ${MAX} bytes`);
  await writeFile(`${OUT}/${slug}.jpg`, file);
  console.log(slug, file.length, used);
}

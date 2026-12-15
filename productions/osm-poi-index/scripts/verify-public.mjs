// After an upload: reads manifest.json and one tile back through the public URL and checks they are the new build.
// Usage: node scripts/verify-public.mjs <public-base-url> <local manifest.json>
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const [base, local] = process.argv.slice(2);
const want = JSON.parse(readFileSync(local, "utf8"));
const url = (p) => `${base.replace(/\/+$/, "")}/${p}`;
const get = async (p) => {
  const res = await fetch(url(p), { headers: { "User-Agent": "osm-poi-index-verify" }, cache: "no-store" });
  if (!res.ok) throw new Error(`${url(p)}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
};
const live = JSON.parse((await get(`manifest.json?v=${Date.now()}`)).toString("utf8"));
if (live.builtAt !== want.builtAt) throw new Error(`public manifest is ${live.builtAt}, expected ${want.builtAt} (cache?)`);
const tile = Object.values(want.tiles).flatMap((cells) => Object.values(cells))[0];
if (tile) {
  const sha = createHash("sha256").update(await get(tile.key)).digest("hex");
  if (sha !== tile.sha256) throw new Error(`${tile.key}: checksum differs`);
}
console.log(`Public URL serves the new build (${live.builtAt}).`);

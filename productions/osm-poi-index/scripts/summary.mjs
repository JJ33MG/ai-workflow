// Markdown summary of a build for the GitHub run page. Usage: node scripts/summary.mjs out/manifest.json
import { readFileSync } from "node:fs";

const m = JSON.parse(readFileSync(process.argv[2], "utf8"));
const mb = (b) => (b / 1e6).toFixed(1);
const t = m.totals;
console.log(`### Index built\n\nData as of ${m.dataAsOf}: ${t.objects} objects in ${t.tiles} tiles (${mb(t.bytes)} MB), ${t.duplicatesRemoved} border duplicates removed.\n`);
console.log("| group | objects | tiles | MB |\n|---|---|---|---|");
for (const [g, i] of Object.entries(m.groups)) console.log(`| ${g} | ${i.objects} | ${i.tiles} | ${mb(i.bytes)} |`);
console.log("\n| region | objects | data as of |\n|---|---|---|");
for (const r of m.regions) console.log(`| ${r.region} | ${r.objects} | ${r.dataAsOf ?? "?"} |`);

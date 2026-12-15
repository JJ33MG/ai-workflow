// The Datawinkel Store study by hand (Jarne, 15 Dec): reads the public Apify Store (read only, polite) and writes the
// market map and our Actors' post-mortems as JSON to the given file. No database, no Claude, no writes to Apify.
// Usage: npx tsx src/scripts/datawinkelStudy.ts <out.json>
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { crawlStore, marketMap, postMortem, revenueBand, clusterOf, per1000 } from "../lib/datawinkel.js";
import { ownActors } from "../agents/datawinkel.js";

const out = process.argv[2];
if (!out) throw new Error("Geef een uitvoerbestand");
const crawl = await crawlStore({ delayMs: 1500, stopBelowUsers30d: 3 });
const map = marketMap(crawl.actors, { total: crawl.total });
const own = await ownActors(path.resolve("."), {});
const pm = own.map((o) => postMortem(o, map, crawl.actors));
const top = [...crawl.actors].sort((a, b) => revenueBand(b).high - revenueBand(a).high).slice(0, 60)
  .map((a) => ({ title: a.title, url: a.url, cluster: clusterOf(a), users30d: a.users30d, users90d: a.users90d, totalUsers: a.totalUsers, runs: a.totalRuns, rating: a.rating, reviews: a.reviews, model: a.pricingModel, per1000: per1000(a), band: revenueBand(a) }));
await writeFile(out, JSON.stringify({ crawl: { total: crawl.total, pages: crawl.pages, read: crawl.actors.length, retries: crawl.retries, stoppedBecause: crawl.stoppedBecause }, map, postMortems: pm, top }, null, 1));
await writeFile(`${out}.actors.json`, JSON.stringify(crawl.actors));
console.log(`${crawl.actors.length} Actors gelezen (${crawl.pages} pagina's, ${crawl.stoppedBecause}); ${map.clusters.length} clusters`);

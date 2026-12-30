// Copies the figures the site may print from each example's facts.json (productions/land_flyover/out/, not in git) into
// build/facts/<slug>.json, which test/plotflight.test.ts compares with every page. Run after an order was made again:
//   node build/facts.mjs
// Never a coordinate, legal description, value or property id; for a home no road or school name either.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_EXAMPLES } from './config.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', '..', 'land_flyover', 'out');
export function siteFacts(f, type) {
  const home = type === 'home', s = f.slope || {}, fl = f.flood || {};
  return {
    county: f.county, acres: f.gis_acres, deeded_acres: f.legal_acres || null, area_m2: f.kad_area_m2 ?? f.area_m2 ?? null,
    frontage_m: f.frontage_m ?? 0, ...(home ? {} : { access_roads: f.access_roads ?? (f.access_road ? [f.access_road] : []), frontage_end: f.frontage_end ?? [] }),
    elev_ft: f.elev_ft, slope: { median_pct: s.median_pct, acres_lt15: s.acres_lt15, acres_ge30: s.acres_ge30 },
    flood: { status: fl.status, zones: fl.zones ?? null, sfha_share: fl.sfha_share ?? null }, year_built: f.year_built ?? null,
    town: home ? null : f.near?.town ? { name: f.near.town.spot || f.near.town.name, drive_mi: f.near.town.drive_mi } : null,
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(HERE, 'facts'), { recursive: true });
  for (const e of ALL_EXAMPLES) {
    const src = join(OUT, e.order, 'facts.json');
    if (!existsSync(src)) { console.log(`${e.slug}: no ${src}, kept as it was`); continue; }
    writeFileSync(join(HERE, 'facts', `${e.slug}.json`), JSON.stringify(siteFacts(JSON.parse(readFileSync(src, 'utf8')), e.type), null, 1) + '\n');
  }
}

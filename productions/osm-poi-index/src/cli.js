#!/usr/bin/env node
// Command line for the build (called from scripts/*.sh and the GitHub workflow). Every error exits non-zero.
//   node src/cli.js filter-args                      osmium tags-filter expressions, one per line
//   node src/cli.js reduce --region R --out F.ndjson.gz [--data-as-of T] [--bbox "w,s,e,n"] < export.geojsonseq
//   node src/cli.js tiles --rows-dir D --out O [--previous P.json] [--max-shrink 0.1] [--allow-shrink] [--source URL]
//   node src/cli.js check-age --previous P.json [--min-days 6] [--force]
//   node src/cli.js stale --listing L.json --next O/manifest.json [--previous P.json] --out-dir B
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { loadConfig, osmiumExpressions } from "./categories.js";
import { reduceStream } from "./reduce.js";
import { buildTiles, shrinkProblems, staleKeys } from "./tiles.js";

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) out._.push(a);
    else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) out[a.slice(2)] = argv[++i];
    else out[a.slice(2)] = true;
  }
  return out;
}

const readJson = (f) => JSON.parse(readFileSync(f, "utf8"));
/** A previous manifest file, or null when it is missing/empty (first build). */
const previous = (f) => (f && existsSync(f) && readFileSync(f, "utf8").trim() ? readJson(f) : null);

function parseBbox(text) {
  if (!text) return null;
  const n = String(text).match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  return n.length >= 4 && n.every(Number.isFinite) ? n.slice(0, 4) : null;
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const a = args(rest);
  const cfg = loadConfig();
  switch (cmd) {
    case "filter-args":
      console.log(osmiumExpressions(cfg).join("\n"));
      return;
    case "reduce": {
      if (!a.region || !a.out) throw new Error("reduce needs --region and --out");
      const gz = createGzip();
      const file = createWriteStream(a.out);
      const done = pipeline(gz, file);
      const stats = await reduceStream(process.stdin, cfg, async (row) => {
        if (!gz.write(JSON.stringify(row) + "\n")) await new Promise((r) => gz.once("drain", r));
      });
      gz.end();
      await done;
      const meta = { region: a.region, dataAsOf: a["data-as-of"] || null, bbox: parseBbox(a.bbox) ?? stats.bbox, features: stats.features, objects: stats.rows };
      writeFileSync(`${a.out}.meta.json`, JSON.stringify(meta, null, 2));
      console.error(`${a.region}: ${stats.features} features read, ${stats.rows} objects kept`);
      if (stats.rows === 0) throw new Error(`${a.region}: no objects kept; the extract or the filter is broken`);
      return;
    }
    case "tiles": {
      if (!a["rows-dir"] || !a.out) throw new Error("tiles needs --rows-dir and --out");
      const metas = readdirSync(a["rows-dir"]).filter((f) => f.endsWith(".meta.json")).sort();
      if (!metas.length) throw new Error(`no rows in ${a["rows-dir"]}`);
      const inputs = metas.map((f) => {
        const m = readJson(path.join(a["rows-dir"], f));
        return { ...m, rowsFile: path.join(a["rows-dir"], f.slice(0, -".meta.json".length)) };
      });
      // largest regions first: with "first wins" dedup the bigger extract supplies the border objects
      inputs.sort((x, y) => y.objects - x.objects || x.region.localeCompare(y.region));
      mkdirSync(a.out, { recursive: true });
      const manifest = await buildTiles({ inputs, cfg, outDir: a.out, workDir: path.join(a.out, "..", "spool"), source: a.source || null, log: (m) => console.error(m) });
      const prev = previous(a.previous);
      const problems = shrinkProblems(manifest, prev, Number(a["max-shrink"] ?? 0.1));
      writeFileSync(path.join(a.out, "manifest.json"), JSON.stringify(manifest));
      const t = manifest.totals;
      console.error(`Built ${t.tiles} tiles, ${t.objects} objects, ${(t.bytes / 1e6).toFixed(1)} MB; data as of ${manifest.dataAsOf}`);
      for (const [g, info] of Object.entries(manifest.groups)) console.error(`  ${g}: ${info.objects} objects in ${info.tiles} tiles, ${(info.bytes / 1e6).toFixed(1)} MB`);
      if (problems.length) {
        const msg = `This build looks incomplete compared with the current one:\n- ${problems.join("\n- ")}`;
        if (a["allow-shrink"]) console.error(`WARNING (allowed by --allow-shrink): ${msg}`);
        else throw new Error(`${msg}\nNothing is uploaded. If the drop is real, run the workflow by hand with allow_shrink.`);
      }
      return;
    }
    case "check-age": {
      const prev = previous(a.previous);
      const minDays = Number(a["min-days"] ?? 6);
      if (!prev) return console.error("No current index: first build.");
      const ageDays = (Date.now() - Date.parse(prev.builtAt)) / 86_400_000;
      console.error(`Current index built ${prev.builtAt} (${ageDays.toFixed(1)} days ago).`);
      if (ageDays < minDays && !a.force) {
        throw new Error(`The index was built less than ${minDays} days ago. Geofabrik asks for one download per extract per week; run with force only after a failed or broken build.`);
      }
      return;
    }
    case "stale": {
      if (!a.listing || !a.next || !a["out-dir"]) throw new Error("stale needs --listing, --next and --out-dir");
      const listing = readFileSync(a.listing, "utf8").trim();
      const keys = listing ? JSON.parse(listing) ?? [] : [];
      const stale = staleKeys(keys, readJson(a.next), previous(a.previous));
      mkdirSync(a["out-dir"], { recursive: true });
      for (let i = 0; i < stale.length; i += 1000) {
        const batch = { Objects: stale.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true };
        writeFileSync(path.join(a["out-dir"], `delete-${String(i / 1000).padStart(4, "0")}.json`), JSON.stringify(batch));
      }
      console.error(`${stale.length} old tiles to delete.`);
      return;
    }
    default:
      throw new Error(`Unknown command "${cmd}". See the top of src/cli.js.`);
  }
}

main().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
});

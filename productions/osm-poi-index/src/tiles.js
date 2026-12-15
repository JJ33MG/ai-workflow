// Rows from all extracts -> deduplicated 0.5° tiles per group (gzipped NDJSON) + manifest.json.
//
// Tile cell: the 0.5° x 0.5° square whose south-west corner is (lat, lon) = (floor(lat*2)/2, floor(lon*2)/2); it holds
// points with lat0 <= lat < lat0+0.5 and lon0 <= lon < lon0+0.5. Cell id "<lat0>_<lon0>" with one decimal, e.g.
// "47.5_11.0", "-33.5_-70.5". Object key in the bucket (content-addressed, so a key never changes its content):
//   tiles/<group>/<cellId>.<first 12 hex of sha256>.ndjson.gz
import { createHash } from "node:crypto";
import { appendFileSync, createReadStream, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { createGunzip, gzipSync } from "node:zlib";
import { groupsOf } from "./categories.js";

export const TILE_DEG = 0.5;
export const ATTRIBUTION = "© OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright)";
export const LICENSE = { name: "ODbL-1.0", url: "https://opendatacommons.org/licenses/odbl/1-0/" };
export const MANIFEST_SCHEMA = 1;

/** Cell id of a point, e.g. cellId(47.7, 11.2) -> "47.5_11.0". */
export function cellId(lat, lon) {
  const la = Math.min(90 - TILE_DEG, Math.floor(lat / TILE_DEG) * TILE_DEG);
  let lo = Math.floor(lon / TILE_DEG) * TILE_DEG;
  if (lo >= 180) lo -= 360;
  const fmt = (v) => (Object.is(v, -0) ? 0 : v).toFixed(1);
  return `${fmt(la)}_${fmt(lo)}`;
}

export const tileKey = (group, cell, sha256) => `tiles/${group}/${cell}.${sha256.slice(0, 12)}.ndjson.gz`;

const TYPE_CODE = { node: 0, way: 1, relation: 2 };
const TYPE_ORDER = TYPE_CODE;

/** Remembers which objects were seen (by type and id) across overlapping extracts. Sharded: one JS Set holds < 2^24 entries. */
export class SeenSet {
  constructor(shards = 64) {
    this.sets = Array.from({ length: shards }, () => new Set());
  }
  /** true the first time an object is added, false for a duplicate. */
  add(type, id) {
    const key = id * 3 + TYPE_CODE[type];
    const set = this.sets[id % this.sets.length];
    if (set.has(key)) return false;
    set.add(key);
    return true;
  }
}

async function* readRows(file) {
  const stream = createReadStream(file);
  const input = file.endsWith(".gz") ? stream.pipe(createGunzip()) : stream;
  for await (const line of createInterface({ input, crlfDelay: Infinity })) if (line.trim()) yield line;
}

/**
 * Builds the tiles. `inputs`: [{ region, rowsFile, dataAsOf, bbox }]. Writes `<outDir>/tiles/...` and returns the
 * manifest object (not yet written). Spools rows to `<workDir>` per group and cell so memory stays small.
 */
export async function buildTiles({ inputs, cfg, outDir, workDir, builtAt = new Date().toISOString(), source = null, flushBytes = 64 * 1024 * 1024, log = () => {} }) {
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });
  const seen = new SeenSet();
  const buffers = new Map(); // "group/cell" -> string[]
  let buffered = 0;
  const flush = () => {
    for (const [k, lines] of buffers) {
      const [group] = k.split("/");
      mkdirSync(path.join(workDir, group), { recursive: true });
      appendFileSync(path.join(workDir, `${k}.ndjson`), lines.join("\n") + "\n");
    }
    buffers.clear();
    buffered = 0;
  };
  const stats = { rows: 0, duplicates: 0, uncategorised: 0 };
  const regions = [];
  for (const inp of inputs) {
    let rows = 0;
    for await (const line of readRows(inp.rowsFile)) {
      const row = JSON.parse(line);
      if (!seen.add(row.type, row.id)) {
        stats.duplicates++;
        continue;
      }
      const groups = groupsOf(row.tags, cfg);
      if (!groups.length) {
        stats.uncategorised++;
        continue;
      }
      const text = JSON.stringify({ type: row.type, id: row.id, lat: row.lat, lon: row.lon, tags: row.tags });
      const cell = cellId(row.lat, row.lon);
      for (const g of groups) {
        const k = `${g}/${cell}`;
        if (!buffers.has(k)) buffers.set(k, []);
        buffers.get(k).push(text);
        buffered += text.length;
      }
      rows++;
      if (buffered > flushBytes) flush();
    }
    stats.rows += rows;
    regions.push({ region: inp.region, dataAsOf: inp.dataAsOf ?? null, bbox: inp.bbox ?? null, objects: rows });
    log(`${inp.region}: ${rows} new objects`);
  }
  flush();

  const tiles = {};
  const groups = {};
  for (const g of Object.keys(cfg.groups)) {
    tiles[g] = {};
    groups[g] = { description: cfg.groups[g], categories: Object.keys(cfg.categories).filter((id) => cfg.categories[id].group === g), tiles: 0, objects: 0, bytes: 0 };
    let files = [];
    try {
      files = readdirSync(path.join(workDir, g)).filter((f) => f.endsWith(".ndjson")).sort();
    } catch {}
    for (const f of files) {
      const cell = f.slice(0, -".ndjson".length);
      const lines = readFileSync(path.join(workDir, g, f), "utf8").split("\n").filter(Boolean);
      // stable order (type, id) so that an unchanged tile gives the same bytes and the same key every week
      const sorted = lines
        .map((l) => ({ l, o: JSON.parse(l) }))
        .sort((a, b) => TYPE_ORDER[a.o.type] - TYPE_ORDER[b.o.type] || a.o.id - b.o.id)
        .map((x) => x.l);
      const gz = gzipSync(Buffer.from(sorted.join("\n") + "\n"), { level: 9 });
      const sha256 = createHash("sha256").update(gz).digest("hex");
      const key = tileKey(g, cell, sha256);
      mkdirSync(path.join(outDir, path.dirname(key)), { recursive: true });
      writeFileSync(path.join(outDir, key), gz);
      tiles[g][cell] = { key, count: sorted.length, bytes: gz.length, sha256 };
      groups[g].tiles++;
      groups[g].objects += sorted.length;
      groups[g].bytes += gz.length;
    }
  }
  rmSync(workDir, { recursive: true, force: true });

  const stamps = regions.map((r) => r.dataAsOf).filter(Boolean).sort();
  return {
    schema: MANIFEST_SCHEMA,
    name: "osm-poi-index",
    dataAsOf: stamps[0] ?? builtAt, // the oldest extract: every object is at least this fresh
    builtAt,
    source,
    tileSizeDeg: TILE_DEG,
    cellId: "south-west corner '<lat>_<lon>' with one decimal; a tile holds lat0 <= lat < lat0+0.5, lon0 <= lon < lon0+0.5",
    rowFormat: '{"type":"node|way|relation","id":123,"lat":50.1,"lon":4.3,"tags":{...}} per line; ways/relations: area centroid or middle of the line',
    attribution: ATTRIBUTION,
    license: LICENSE,
    categories: cfg.categories,
    groups,
    regions,
    totals: { objects: stats.rows, duplicatesRemoved: stats.duplicates, tiles: Object.values(groups).reduce((s, g) => s + g.tiles, 0), bytes: Object.values(groups).reduce((s, g) => s + g.bytes, 0) },
    tiles,
  };
}

/** Every bucket key a manifest refers to. */
export function manifestKeys(manifest) {
  const keys = new Set();
  for (const cells of Object.values(manifest?.tiles ?? {})) for (const t of Object.values(cells)) keys.add(t.key);
  return keys;
}

/**
 * Refuses a build that is much smaller than the one before it (a broken extract or a partial download would
 * otherwise replace good data). Returns a list of problems; empty means fine.
 */
export function shrinkProblems(next, prev, maxShrink = 0.1) {
  if (!prev) return [];
  const problems = [];
  for (const [g, info] of Object.entries(prev.groups ?? {})) {
    const now = next.groups?.[g]?.objects ?? 0;
    if (info.objects > 0 && now < info.objects * (1 - maxShrink)) problems.push(`group ${g}: ${now} objects, previous build had ${info.objects} (more than ${Math.round(maxShrink * 100)}% fewer)`);
  }
  const prevRegions = new Set((prev.regions ?? []).map((r) => r.region));
  for (const r of next.regions ?? []) if (r.objects === 0 && prevRegions.has(r.region)) problems.push(`region ${r.region}: no objects`);
  return problems;
}

/** Keys under tiles/ in the bucket that neither the new nor the previous manifest uses (safe to delete). */
export function staleKeys(bucketKeys, next, prev) {
  const keep = new Set([...manifestKeys(next), ...manifestKeys(prev)]);
  return [...bucketKeys].filter((k) => k.startsWith("tiles/") && !keep.has(k)).sort();
}

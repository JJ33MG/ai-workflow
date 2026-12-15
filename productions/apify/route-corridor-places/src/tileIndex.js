// Reads the weekly OpenStreetMap index (github.com/JJ33MG/osm-poi-index) from a public URL (Cloudflare R2):
// manifest.json, then only the 0.5° tiles that the route corridor touches. Read-only public GET, no secret needed.
// Tile format: gzipped NDJSON, one {"type","id","lat","lon","tags"} object per line (the shape of an Overpass element
// with a point), so the same categorise/toItem code handles both sources.
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { USER_AGENT } from "./net.js";

export const INDEX_SOURCE = "OpenStreetMap (weekly index)";
export const LIVE_SOURCE = "OpenStreetMap (live Overpass)";
export const TILE_DEG = 0.5;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (v) => (Object.is(v, -0) ? 0 : v).toFixed(1);

/** Cell id "<lat0>_<lon0>" of the 0.5° tile holding a point (south-west corner, one decimal), as the index builds it. */
export function cellId(lat, lon) {
  const la = Math.min(90 - TILE_DEG, Math.floor(lat / TILE_DEG) * TILE_DEG);
  let lo = Math.floor(lon / TILE_DEG) * TILE_DEG;
  if (lo >= 180) lo -= 360;
  return `${fmt(la)}_${fmt(lo)}`;
}

/** Every cell a box ([south, west, north, east]) touches. */
export function cellsOfBox([s, w, n, e]) {
  const out = [];
  for (let la = Math.floor(s / TILE_DEG); la <= Math.floor(n / TILE_DEG); la++) {
    for (let lo = Math.floor(w / TILE_DEG); lo <= Math.floor(e / TILE_DEG); lo++) out.push(cellId(la * TILE_DEG, lo * TILE_DEG));
  }
  return out;
}

/** GET a URL as bytes, with a timeout and a few retries on network errors, 429 and 5xx. */
async function getBytes(fetchFn, url, { retries = 2, timeoutMs = 30_000, wait = sleep } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchFn(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      lastErr = new Error(`HTTP ${res.status}`);
      if (res.status !== 429 && res.status < 500) throw Object.assign(lastErr, { fatal: true });
    } catch (err) {
      if (err.fatal) throw err;
      lastErr = err;
    }
    if (attempt < retries) await wait(1000 * 2 ** attempt);
  }
  throw lastErr;
}

const join = (base, key) => `${base.replace(/\/+$/, "")}/${key}`;

/** Loads and checks manifest.json. Throws with a readable reason when the index cannot be used. */
export async function loadManifest(fetchFn, baseUrl, { wait } = {}) {
  const bytes = await getBytes(fetchFn, join(baseUrl, "manifest.json"), { wait });
  let m;
  try {
    m = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new Error("manifest.json is not JSON");
  }
  if (m?.schema !== 1 || m.tileSizeDeg !== TILE_DEG || !m.tiles || !m.categories) throw new Error("manifest.json has an unknown format");
  return m;
}

const isRegex = (v) => typeof v === "string" && v.startsWith("^");
const alternatives = (v) => (isRegex(v) ? (/^\^\((.*)\)\$$/.exec(v)?.[1].split("|") ?? []) : [v]);

/**
 * Which of the wanted categories the index serves, as Map(categoryId -> group). A built-in category is served when the
 * index has it with exactly the same filters (so a category that changed in the Actor but not yet in the index goes
 * to Overpass). A custom key=value tag is served when an index category holds every object with that tag.
 */
export function servedCategories(manifest, categories) {
  const served = new Map();
  for (const c of categories) {
    const m = manifest.categories[c.id];
    if (m && JSON.stringify(m.filters) === JSON.stringify(c.filters)) {
      served.set(c.id, m.group);
      continue;
    }
    if (c.id.startsWith("custom:") && c.filters.length === 1 && c.filters[0].length === 2) {
      const [key, value] = c.filters[0];
      for (const ic of Object.values(manifest.categories)) {
        if (ic.filters.some((f) => f[0] === key && f.length === 2 && alternatives(f[1]).includes(value))) {
          served.set(c.id, ic.group);
          break;
        }
      }
    }
  }
  return served;
}

/** Cells that the index covers: every cell with a tile in any group (cells with no data at all go to Overpass). */
export function coveredCells(manifest) {
  const cells = new Set();
  for (const group of Object.values(manifest.tiles)) for (const cell of Object.keys(group)) cells.add(cell);
  return cells;
}

/**
 * Fetches tiles ([{ group, cell }]) and hands each tile's elements to `onElements` (tiles are not kept in memory).
 * A tile that fails (network, checksum) is reported in `failed`, the others still count.
 */
export async function readTiles(fetchFn, baseUrl, manifest, wanted, { onElements, concurrency = 4, wait, progress = async () => {} } = {}) {
  const out = { read: 0, bytes: 0, failed: [] };
  let next = 0;
  async function worker() {
    while (next < wanted.length) {
      const { group, cell } = wanted[next++];
      const tile = manifest.tiles[group]?.[cell];
      if (!tile) continue;
      try {
        let gz = await getBytes(fetchFn, join(baseUrl, tile.key), { wait });
        if (tile.sha256 && createHash("sha256").update(gz).digest("hex") !== tile.sha256) {
          gz = await getBytes(fetchFn, join(baseUrl, tile.key), { wait }); // a cut-off download: try once more
          if (createHash("sha256").update(gz).digest("hex") !== tile.sha256) throw new Error("checksum differs");
        }
        const elements = [];
        for (const line of gunzipSync(gz).toString("utf8").split("\n")) if (line) elements.push(JSON.parse(line));
        onElements(elements, { group, cell });
        out.read++;
        out.bytes += gz.length;
      } catch (err) {
        out.failed.push({ group, cell, reason: `${tile.key}: ${err.message}` });
      }
      await progress(out.read + out.failed.length);
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  return out;
}

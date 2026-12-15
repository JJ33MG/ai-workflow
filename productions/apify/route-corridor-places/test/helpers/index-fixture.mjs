// A small weekly index in memory, built the way github.com/JJ33MG/osm-poi-index builds it (0.5° cells, one gzipped
// NDJSON file per group and cell, content-addressed keys, manifest.json), from the recorded Overpass fixture.
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { CATEGORIES } from "../../src/categories.js";
import { cellId } from "../../src/tileIndex.js";
import { fixture } from "./fake-fetch.mjs";

export const INDEX_HOST = "index.test";
export const INDEX_URL = `https://${INDEX_HOST}`;
export const DATA_AS_OF = "2026-12-13T21:21:02Z";

export const GROUP_OF = {
  fuel: "core", ev_charging: "core", rest_area: "core", truck_parking: "core", toilets: "core", drinking_water: "core", campsite: "core",
  parking: "parking",
  hotel: "services", restaurant: "services", fast_food: "services", cafe: "services", supermarket: "services", pharmacy: "services", hospital: "services", atm: "services", car_repair: "services",
  viewpoint: "sights", attraction: "sights", picnic_site: "sights",
};

const categoryConfig = () => Object.fromEntries(Object.entries(CATEGORIES).map(([id, c]) => [id, { group: GROUP_OF[id], filters: c.filters }]));

/** Index rows from the Overpass fixture (ways get their centre as point; elements without a point are dropped). */
export function fixtureRows() {
  return fixture("overpass-e40.json").elements
    .map((e) => ({ type: e.type, id: e.id, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, tags: e.tags }))
    .filter((r) => Number.isFinite(r.lat));
}

const matches = (tags, [key, value, extra]) =>
  key in tags && (value === undefined || (value.startsWith("^") ? new RegExp(value).test(tags[key]) : tags[key] === value)) && Object.entries(extra ?? {}).every(([k, v]) => k in tags && new RegExp(v).test(tags[k]));

/** { manifest, files: Map(key -> Buffer) }. `extraCells` adds empty-group cells (coverage) without places. */
export function buildIndex(rows = fixtureRows(), { categories = categoryConfig(), extraCells = [] } = {}) {
  const byTile = new Map();
  for (const r of rows) {
    const groups = new Set(Object.values(categories).filter((c) => c.filters.some((f) => matches(r.tags, f))).map((c) => c.group));
    for (const g of groups) {
      const k = `${g}|${cellId(r.lat, r.lon)}`;
      if (!byTile.has(k)) byTile.set(k, []);
      byTile.get(k).push(r);
    }
  }
  for (const c of extraCells) if (!byTile.has(`parking|${c}`)) byTile.set(`parking|${c}`, []);
  const tiles = {};
  const files = new Map();
  for (const [k, list] of byTile) {
    const [g, cell] = k.split("|");
    const gz = gzipSync(Buffer.from(list.map((r) => JSON.stringify(r)).join("\n") + (list.length ? "\n" : "")));
    const sha256 = createHash("sha256").update(gz).digest("hex");
    const key = `tiles/${g}/${cell}.${sha256.slice(0, 12)}.ndjson.gz`;
    (tiles[g] ??= {})[cell] = { key, count: list.length, bytes: gz.length, sha256 };
    files.set(key, gz);
  }
  const manifest = { schema: 1, name: "osm-poi-index", dataAsOf: DATA_AS_OF, builtAt: "2026-12-14T03:00:00Z", tileSizeDeg: 0.5, categories, tiles };
  return { manifest, files };
}

/** A fakeFetch route that serves an index (manifest + tiles) on INDEX_HOST. */
export function indexRoute({ manifest, files }, { manifestStatus = 200, corrupt = new Set() } = {}) {
  return {
    match: (url) => new URL(url).host === INDEX_HOST,
    body: (url) => {
      const key = new URL(url).pathname.slice(1);
      if (key === "manifest.json") return manifestStatus === 200 ? manifest : "not found";
      if (corrupt.has(key)) return Buffer.from("garbage");
      return files.get(key) ?? "no such key";
    },
    status: manifestStatus,
  };
}

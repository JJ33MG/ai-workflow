// The weekly index path: tiles instead of Overpass for built-in categories, Overpass only for what the index cannot serve.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CATEGORIES, resolveCategories } from "../src/categories.js";
import { normaliseInput, runSearch } from "../src/run.js";
import { INDEX_SOURCE, LIVE_SOURCE, cellId, cellsOfBox, servedCategories } from "../src/tileIndex.js";
import { fakeFetch, fixture, host, noWait, queryOf, quietLog } from "./helpers/fake-fetch.mjs";
import { DATA_AS_OF, GROUP_OF, INDEX_URL, buildIndex, fixtureRows, indexRoute } from "./helpers/index-fixture.mjs";

const LINE = { type: "LineString", coordinates: [[4.3999, 50.8466], [4.7005, 50.8798]] };
const LONG = { type: "LineString", coordinates: [[4.3999, 50.8466], [4.4702, 50.8701], [4.5698, 50.8866], [4.7005, 50.8798], [5.6, 50.85]] };
const CATS = ["fuel", "ev_charging", "rest_area", "toilets"];
const osm = () => ({ match: host("overpass-api.de"), body: fixture("overpass-e40.json") });
const ENV = { INDEX_BASE_URL: `${INDEX_URL}/` };

async function run(raw, routes, env = ENV) {
  const items = [];
  const fetchFn = fakeFetch(routes);
  const summary = await runSearch(normaliseInput(raw, env), { fetchFn, push: async (i) => (items.push(i), true), log: quietLog, wait: noWait });
  const hosts = fetchFn.calls.map((c) => new URL(c.url).host);
  return { items, summary, fetchFn, hosts, overpassCalls: fetchFn.calls.filter((c) => new URL(c.url).host === "overpass-api.de") };
}

test("cells: same ids as the index builder; a box lists every cell it touches", () => {
  assert.equal(cellId(50.87, 4.47), "50.5_4.0");
  assert.equal(cellId(-0.2, -0.1), "-0.5_-0.5");
  assert.deepEqual(cellsOfBox([50.4, 4.4, 50.6, 4.6]).sort(), ["50.0_4.0", "50.0_4.5", "50.5_4.0", "50.5_4.5"]);
});

test("built-in categories come from the index: same places as Overpass, no Overpass query, labelled and dated", async () => {
  const live = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500 }, [osm()], {});
  const idx = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500 }, [indexRoute(buildIndex()), osm()]);
  assert.ok(idx.items.length >= 3);
  assert.deepEqual(idx.items.map((i) => [i.osmId, i.category, i.kmFromStart, i.distanceFromRouteM]), live.items.map((i) => [i.osmId, i.category, i.kmFromStart, i.distanceFromRouteM]));
  assert.equal(idx.overpassCalls.length, 0);
  assert.ok(idx.items.every((i) => i.source === INDEX_SOURCE && i.dataAsOf === DATA_AS_OF));
  assert.ok(live.items.every((i) => i.source === LIVE_SOURCE && i.dataAsOf === "2026-12-15T10:00:00Z"));
  assert.deepEqual(idx.items[0].fuelTypes, live.items[0].fuelTypes);
  assert.equal(idx.summary.index.used, true);
  assert.equal(idx.summary.index.dataAsOf, DATA_AS_OF);
  assert.ok(idx.summary.index.tiles >= 1);
  assert.equal(idx.summary.queries, 0);
  assert.equal(idx.summary.complete, true);
  assert.equal(live.summary.index.used, false);
  // only the core group was read
  assert.ok(idx.fetchFn.calls.filter((c) => /\/tiles\//.test(c.url)).every((c) => /\/tiles\/core\//.test(c.url)));
});

test("a custom tag the index does not hold goes to Overpass alone, labelled live", async () => {
  const { items, overpassCalls, summary } = await run({ geoJson: LINE, categories: ["fuel"], customTags: ["amenity=bench"], maxDistanceFromRouteM: 2500 }, [indexRoute(buildIndex()), osm()]);
  assert.ok(overpassCalls.length >= 1);
  for (const c of overpassCalls) {
    assert.match(queryOf(c), /"amenity"="bench"/);
    assert.doesNotMatch(queryOf(c), /fuel/);
  }
  const bench = items.find((i) => i.osmId === 1005);
  assert.equal(bench.category, "custom:amenity=bench");
  assert.equal(bench.source, LIVE_SOURCE);
  assert.equal(items.find((i) => i.osmId === 1001).source, INDEX_SOURCE);
  assert.equal(summary.index.used, true);
});

test("a custom tag that an index category holds is served from the index", async () => {
  const { items, overpassCalls } = await run({ geoJson: LINE, categories: ["fuel"], customTags: ["amenity=toilets"], maxDistanceFromRouteM: 2500 }, [indexRoute(buildIndex()), osm()]);
  assert.equal(overpassCalls.length, 0);
  assert.equal(items.find((i) => i.osmId === 1006).category, "custom:amenity=toilets");
});

test("liveData forces Overpass and the index is not read", async () => {
  const { hosts, items } = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500, liveData: true }, [indexRoute(buildIndex()), osm()]);
  assert.ok(!hosts.includes("index.test"));
  assert.ok(items.every((i) => i.source === LIVE_SOURCE));
});

test("without INDEX_BASE_URL the Actor uses Overpass, as before", async () => {
  const { hosts, summary } = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500 }, [osm()], {});
  assert.deepEqual([...new Set(hosts)], ["overpass-api.de"]);
  assert.equal(summary.index.used, false);
  assert.equal(normaliseInput({ geoJson: LINE }, { INDEX_BASE_URL: "not a url" }).indexBaseUrl, null);
});

test("an unreachable index falls back to Overpass", async () => {
  const { items, summary } = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500 }, [indexRoute(buildIndex(), { manifestStatus: 404 }), osm()]);
  assert.ok(items.length >= 3);
  assert.ok(items.every((i) => i.source === LIVE_SOURCE));
  assert.equal(summary.index.used, false);
  assert.match(summary.index.note, /HTTP 404/);
});

test("parts of the route outside the index go to Overpass; the rest comes from tiles", async () => {
  // the index covers only the Brussels end (cells around lon 4.0-4.5); the line runs on to lon 5.6
  const all = buildIndex();
  const keep = (cell) => cell.endsWith("_4.0") || cell.endsWith("_4.5");
  const tiles = Object.fromEntries(Object.entries(all.manifest.tiles).map(([g, cells]) => [g, Object.fromEntries(Object.entries(cells).filter(([c]) => keep(c)))]));
  const small = { manifest: { ...all.manifest, tiles }, files: all.files };
  const { items, summary, overpassCalls } = await run({ geoJson: LONG, categories: ["fuel", "toilets"], maxDistanceFromRouteM: 3000 }, [indexRoute(small), osm()]);
  assert.equal(summary.index.used, true);
  assert.ok(overpassCalls.length >= 1);
  assert.ok(summary.parts >= 1);
  assert.equal(new Set(items.map((i) => i.osmId)).size, items.length);
  assert.ok(items.some((i) => i.source === INDEX_SOURCE));
});

test("a broken tile is retried, then its stretch goes to Overpass", async () => {
  const idx = buildIndex();
  const coreKeys = new Set(Object.values(idx.manifest.tiles.core).map((t) => t.key));
  const { items, summary, overpassCalls } = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500 }, [indexRoute(idx, { corrupt: coreKeys }), osm()]);
  assert.ok(summary.index.failedTiles >= 1);
  assert.ok(overpassCalls.length >= 1);
  assert.ok(items.length >= 3);
  assert.equal(summary.complete, true);
});

test("a category whose definition differs in the index is not taken from it", () => {
  const { manifest } = buildIndex();
  const changed = { ...manifest, categories: { ...manifest.categories, fuel: { group: "core", filters: [["amenity", "fuel"], ["shop", "fuel"]] } } };
  const served = servedCategories(changed, resolveCategories(["fuel", "toilets"]));
  assert.deepEqual([...served.keys()], ["toilets"]);
});

// When this Actor sits next to the index project (the ai-workflow repository), check both agree.
const indexProject = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../osm-poi-index");
const haveIndexProject = existsSync(path.join(indexProject, "categories.json"));

test("the index project defines exactly the Actor's categories and groups", { skip: haveIndexProject ? false : "osm-poi-index not next to this Actor" }, async () => {
  const { loadConfig } = await import(pathToFileURL(path.join(indexProject, "src/categories.js")));
  const cfg = loadConfig();
  assert.deepEqual(Object.keys(cfg.categories).sort(), Object.keys(CATEGORIES).sort());
  for (const [id, c] of Object.entries(CATEGORIES)) {
    assert.deepEqual(cfg.categories[id].filters, c.filters, id);
    assert.equal(cfg.categories[id].group, GROUP_OF[id], id);
  }
});

test("tiles made by the index project's own builder are read correctly", { skip: haveIndexProject ? false : "osm-poi-index not next to this Actor" }, async () => {
  const { loadConfig } = await import(pathToFileURL(path.join(indexProject, "src/categories.js")));
  const { buildTiles } = await import(pathToFileURL(path.join(indexProject, "src/tiles.js")));
  const { readFileSync } = await import("node:fs");
  const { gzipSync } = await import("node:zlib");
  const dir = mkdtempSync(path.join(tmpdir(), "rcp-index-"));
  const rowsFile = path.join(dir, "rows.ndjson.gz");
  writeFileSync(rowsFile, gzipSync(fixtureRows().map((r) => JSON.stringify(r)).join("\n")));
  const out = path.join(dir, "out");
  const manifest = await buildTiles({ inputs: [{ region: "test", rowsFile, dataAsOf: DATA_AS_OF, objects: 1 }], cfg: loadConfig(), outDir: out, workDir: path.join(dir, "spool") });
  const files = new Map();
  for (const cells of Object.values(manifest.tiles)) for (const t of Object.values(cells)) files.set(t.key, readFileSync(path.join(out, t.key)));
  const real = JSON.parse(JSON.stringify(manifest));
  const viaBuilder = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500 }, [indexRoute({ manifest: real, files }), osm()]);
  const live = await run({ geoJson: LINE, categories: CATS, maxDistanceFromRouteM: 2500 }, [osm()], {});
  assert.equal(viaBuilder.overpassCalls.length, 0);
  assert.deepEqual(viaBuilder.items.map((i) => [i.osmId, i.category]), live.items.map((i) => [i.osmId, i.category]));
});

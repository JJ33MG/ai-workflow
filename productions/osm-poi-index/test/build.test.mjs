import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createReadStream, mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { categoriesOf, groupsOf, loadConfig, osmiumExpressions, valuesOf } from "../src/categories.js";
import { representativePoint } from "../src/geometry.js";
import { decodeId, reduceStream } from "../src/reduce.js";
import { SeenSet, buildTiles, cellId, manifestKeys, shrinkProblems, staleKeys } from "../src/tiles.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = (f) => path.join(root, "test/fixtures", f);
const cfg = loadConfig();
const tmp = () => mkdtempSync(path.join(tmpdir(), "osm-poi-index-"));
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

async function reduceFixture() {
  const rows = [];
  const stats = await reduceStream(createReadStream(fixture("sample.geojsonseq")), cfg, async (r) => rows.push(r));
  return { rows, stats };
}

test("categories: matching, groups and the osmium filter", () => {
  assert.deepEqual(categoriesOf({ amenity: "parking", hgv: "yes" }, cfg), ["truck_parking", "parking"]);
  assert.deepEqual(groupsOf({ amenity: "parking", hgv: "yes" }, cfg), ["core", "parking"]);
  assert.deepEqual(groupsOf({ amenity: "parking", hgv: "no" }, cfg), ["parking"]);
  assert.deepEqual(groupsOf({ tourism: "motel" }, cfg), ["services"]);
  assert.deepEqual(groupsOf({ amenity: "bench" }, cfg), []);
  assert.deepEqual(valuesOf(["tourism", "^(hotel|motel)$"]), ["hotel", "motel"]);
  const expr = osmiumExpressions(cfg);
  assert.ok(expr.includes("nwr/highway=rest_area,services"));
  assert.ok(expr.some((e) => e.startsWith("nwr/amenity=") && e.includes("charging_station") && e.includes("parking")));
  // every category is reachable through the filter
  for (const [id, c] of Object.entries(cfg.categories)) {
    for (const f of c.filters) {
      const vals = valuesOf(f);
      assert.ok(expr.some((e) => e === `nwr/${f[0]}` || (e.startsWith(`nwr/${f[0]}=`) && vals.every((v) => e.split("=")[1].split(",").includes(v)))), id);
    }
  }
});

test("centroids: point, open line, closed line, polygon with hole", () => {
  assert.deepEqual(representativePoint({ type: "Point", coordinates: [4, 50] }), [4, 50]);
  const mid = representativePoint({ type: "LineString", coordinates: [[4, 50], [4, 50.2]] });
  near(mid[0], 4);
  near(mid[1], 50.1);
  const sq = representativePoint({ type: "LineString", coordinates: [[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]] });
  near(sq[0], 1, 1e-4);
  near(sq[1], 1, 1e-4);
  const holed = representativePoint({ type: "MultiPolygon", coordinates: [[[[4, 50], [4.2, 50], [4.2, 50.2], [4, 50.2], [4, 50]], [[4, 50], [4.1, 50], [4.1, 50.1], [4, 50.1], [4, 50]]]] });
  near(holed[0], 4.116667, 1e-3);
  near(holed[1], 50.116667, 1e-3);
  const degenerate = representativePoint({ type: "Polygon", coordinates: [[[1, 1], [1, 1], [1, 1], [1, 1]]] });
  assert.deepEqual(degenerate, [1, 1]);
});

test("osmium ids decode to OSM type and id", () => {
  assert.deepEqual(decodeId("n5"), { type: "node", id: 5, area: false });
  assert.deepEqual(decodeId("w7"), { type: "way", id: 7, area: false });
  assert.deepEqual(decodeId("a200"), { type: "way", id: 100, area: true });
  assert.deepEqual(decodeId("a1001"), { type: "relation", id: 500, area: true });
  assert.equal(decodeId("x1"), null);
});

test("reduce: keeps category objects only, one row per object, area wins over its closed line", async () => {
  const { rows, stats } = await reduceFixture();
  assert.equal(stats.features, 9);
  const keys = rows.map((r) => `${r.type}/${r.id}`).sort();
  assert.deepEqual(keys, ["node/1", "node/3", "node/4", "relation/500", "way/100", "way/101", "way/102"]);
  const parking = rows.find((r) => r.id === 100);
  near(parking.lat, 50.885, 1e-4);
  near(parking.lon, 4.515, 1e-4);
  const cafe = rows.find((r) => r.id === 102);
  near(cafe.lon, 4.605, 1e-4);
  const camp = rows.find((r) => r.type === "relation");
  near(camp.lon, 4.11667, 1e-3);
  assert.deepEqual(rows.find((r) => r.id === 1).tags, { amenity: "fuel", name: "Q8", brand: "Q8", "fuel:diesel": "yes", opening_hours: "24/7" });
  assert.deepEqual(stats.bbox.map((v) => Math.round(v * 10) / 10), [-0.1, -0.2, 11.3, 50.9]);
});

test("tile cells: south-west corner ids, negatives, edges", () => {
  assert.equal(cellId(47.75, 11.25), "47.5_11.0");
  assert.equal(cellId(50.0, 4.0), "50.0_4.0");
  assert.equal(cellId(49.9999, 3.9999), "49.5_3.5");
  assert.equal(cellId(-0.2, -0.1), "-0.5_-0.5");
  assert.equal(cellId(-0.0, 0.2), "0.0_0.0");
  assert.equal(cellId(90, 180), "89.5_-180.0");
});

test("SeenSet drops duplicates by type and id", () => {
  const s = new SeenSet(4);
  assert.equal(s.add("node", 1), true);
  assert.equal(s.add("node", 1), false);
  assert.equal(s.add("way", 1), true);
  assert.equal(s.add("relation", 1), true);
});

async function writeRows(dir, name, rows, meta) {
  const file = path.join(dir, `${name}.ndjson.gz`);
  writeFileSync(file, gzipSync(rows.map((r) => JSON.stringify(r)).join("\n") + "\n"));
  return { region: name, rowsFile: file, objects: rows.length, ...meta };
}

test("tiles: dedup across overlapping extracts, groups, content-addressed keys, manifest", async () => {
  const { rows } = await reduceFixture();
  const dir = tmp();
  // a second "extract" overlapping the first: same fuel station and charger again, plus one new object
  const extra = [rows.find((r) => r.id === 1), rows.find((r) => r.id === 3), { type: "node", id: 9, lat: 50.86, lon: 4.48, tags: { amenity: "atm" } }];
  const inputs = [await writeRows(dir, "a", rows, { dataAsOf: "2026-12-14T20:21:00Z" }), await writeRows(dir, "b", extra, { dataAsOf: "2026-12-13T20:21:00Z" })];
  const out = path.join(dir, "out");
  const m = await buildTiles({ inputs, cfg, outDir: out, workDir: path.join(dir, "spool"), builtAt: "2026-12-15T03:00:00Z", flushBytes: 10 });
  assert.equal(m.totals.objects, 8);
  assert.equal(m.totals.duplicatesRemoved, 2);
  assert.equal(m.dataAsOf, "2026-12-13T20:21:00Z"); // the oldest extract
  assert.match(m.attribution, /OpenStreetMap contributors/);
  assert.equal(m.license.name, "ODbL-1.0");
  assert.equal(m.categories.fuel.group, "core");
  assert.deepEqual(Object.keys(m.tiles).sort(), ["core", "parking", "services", "sights"]);
  // truck parking (also in the parking group) and services in the 50.5_4.5 core tile; the fuel station (lon 4.47) in
  // 50.5_4.0; the charger in 47.5_11.0
  const core = m.tiles.core["50.5_4.5"];
  assert.ok(core, JSON.stringify(Object.keys(m.tiles.core)));
  assert.equal(core.count, 2);
  assert.match(core.key, /^tiles\/core\/50\.5_4\.5\.[0-9a-f]{12}\.ndjson\.gz$/);
  const gz = readFileSync(path.join(out, core.key));
  assert.equal(gz.length, core.bytes);
  assert.equal(createHash("sha256").update(gz).digest("hex"), core.sha256);
  const lines = gunzipSync(gz).toString().trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(lines.map((l) => `${l.type}/${l.id}`), ["way/100", "way/101"]); // sorted by type, id
  assert.deepEqual(Object.keys(lines[0]), ["type", "id", "lat", "lon", "tags"]);
  assert.equal(m.tiles.core["50.5_4.0"].count, 1);
  assert.equal(m.tiles.parking["50.5_4.5"].count, 1);
  assert.equal(m.tiles.services["50.5_4.5"].count, 1); // cafe
  assert.equal(m.tiles.services["50.5_4.0"].count, 1); // atm from the second extract
  assert.equal(m.tiles.core["47.5_11.0"].count, 1);
  assert.equal(m.tiles.core["-0.5_-0.5"].count, 1);
  assert.equal(m.tiles.sights["50.0_4.0"], undefined);
  assert.equal(m.tiles.core["50.0_4.0"].count, 1); // campsite relation
  assert.equal(m.groups.core.objects, 6);
  assert.equal(m.regions.length, 2);
  assert.deepEqual(m.regions.map((r) => r.objects), [7, 1]);
  // the same input gives the same keys (only changed tiles are uploaded)
  const m2 = await buildTiles({ inputs, cfg, outDir: path.join(dir, "out2"), workDir: path.join(dir, "spool2"), builtAt: "2026-12-22T03:00:00Z" });
  assert.deepEqual([...manifestKeys(m2)].sort(), [...manifestKeys(m)].sort());
});

test("a much smaller build is refused; stale keys keep the previous build", () => {
  const prev = { groups: { core: { objects: 1000 } }, regions: [{ region: "europe/france", objects: 10 }], tiles: { core: { "1.0_1.0": { key: "tiles/core/1.0_1.0.aaa.ndjson.gz" } } } };
  const next = { groups: { core: { objects: 950 } }, regions: [{ region: "europe/france", objects: 10 }], tiles: { core: { "1.0_1.0": { key: "tiles/core/1.0_1.0.bbb.ndjson.gz" } } } };
  assert.deepEqual(shrinkProblems(next, prev), []);
  assert.equal(shrinkProblems({ ...next, groups: { core: { objects: 800 } } }, prev).length, 1);
  assert.equal(shrinkProblems({ ...next, regions: [{ region: "europe/france", objects: 0 }] }, prev).length, 1);
  assert.deepEqual(shrinkProblems(next, null), []);
  const bucket = ["tiles/core/1.0_1.0.aaa.ndjson.gz", "tiles/core/1.0_1.0.bbb.ndjson.gz", "tiles/core/1.0_1.0.old.ndjson.gz", "manifest.json"];
  assert.deepEqual(staleKeys(bucket, next, prev), ["tiles/core/1.0_1.0.old.ndjson.gz"]);
});

const hasOsmium = spawnSync("osmium", ["--version"]).status === 0;

test("end to end with osmium: a tiny .osm.pbf through extract.sh and the tiles command", { skip: hasOsmium ? false : "osmium-tool not installed" }, () => {
  const dir = tmp();
  const dl = path.join(dir, "download/test");
  mkdirSync(dl, { recursive: true });
  execFileSync("osmium", ["cat", fixture("tiny.osm"), "-o", path.join(dl, "tiny-latest.osm.pbf"), "--output-header=osmosis_replication_timestamp=2026-12-13T21:21:02Z"]);
  const regions = path.join(dir, "regions.txt");
  writeFileSync(regions, "# test\ntest/tiny\n");
  const rowsDir = path.join(dir, "rows");
  execFileSync("bash", [path.join(root, "scripts/extract.sh"), "0", "1", rowsDir, regions], { env: { ...process.env, DOWNLOAD_BASE: `file://${path.join(dir, "download")}`, PACE_SECONDS: "0" }, stdio: "pipe" });
  const meta = JSON.parse(readFileSync(path.join(rowsDir, "test__tiny.ndjson.gz.meta.json"), "utf8"));
  assert.equal(meta.dataAsOf, "2026-12-13T21:21:02Z");
  assert.equal(meta.objects, 4); // fuel node, parking way (as area), services way, campsite relation; not the bench or gate
  assert.equal(readdirSync(dir).some((f) => f.endsWith(".pbf")), false);
  const out = path.join(dir, "out");
  execFileSync(process.execPath, [path.join(root, "src/cli.js"), "tiles", "--rows-dir", rowsDir, "--out", out, "--previous", path.join(dir, "none.json")], { stdio: "pipe" });
  const m = JSON.parse(readFileSync(path.join(out, "manifest.json"), "utf8"));
  assert.equal(m.totals.objects, 4);
  assert.equal(m.dataAsOf, "2026-12-13T21:21:02Z");
  const core = gunzipSync(readFileSync(path.join(out, m.tiles.core["50.5_4.5"].key))).toString().trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(core.map((r) => `${r.type}/${r.id}`), ["way/100", "way/101", "relation/500"]);
  assert.equal(m.tiles.core["50.5_4.0"].count, 1);
  assert.equal(m.tiles.parking["50.5_4.5"].count, 1);
  // a build that lost most objects is refused before anything is written as current
  const bigPrev = path.join(dir, "prev.json");
  writeFileSync(bigPrev, JSON.stringify({ ...m, groups: { core: { objects: 100 } } }));
  const r = spawnSync(process.execPath, [path.join(root, "src/cli.js"), "tiles", "--rows-dir", rowsDir, "--out", path.join(dir, "out2"), "--previous", bigPrev]);
  assert.equal(r.status, 1);
  assert.match(r.stderr.toString(), /looks incomplete/);
});

test("check-age refuses a second build in the same week unless forced", () => {
  const dir = tmp();
  const prev = path.join(dir, "prev.json");
  writeFileSync(prev, JSON.stringify({ builtAt: new Date(Date.now() - 2 * 86_400_000).toISOString() }));
  const cli = path.join(root, "src/cli.js");
  assert.equal(spawnSync(process.execPath, [cli, "check-age", "--previous", prev]).status, 1);
  assert.equal(spawnSync(process.execPath, [cli, "check-age", "--previous", prev, "--force"]).status, 0);
  writeFileSync(prev, "");
  assert.equal(spawnSync(process.execPath, [cli, "check-age", "--previous", prev]).status, 0);
});

test("upload.sh: new tiles first, manifest last, then only unused old tiles are deleted (aws stubbed)", () => {
  const dir = tmp();
  const bin = path.join(dir, "bin");
  mkdirSync(bin);
  const log = path.join(dir, "aws.log");
  // a fake aws: records each call; the bucket listing holds a live tile, the previous build's tile and an old one
  writeFileSync(path.join(bin, "aws"), `#!/usr/bin/env bash
echo "$*" >> "${log}"
case "$*" in
  *list-objects-v2*) echo '["tiles/core/1.0_1.0.new.ndjson.gz","tiles/core/1.0_1.0.prev.ndjson.gz","tiles/core/1.0_1.0.old.ndjson.gz"]' ;;
  *delete-objects*) f="\${@: -1}"; cat "\${f#file://}" >> "${log}" ;;
esac
`, { mode: 0o755 });
  const out = path.join(dir, "out");
  mkdirSync(path.join(out, "tiles/core"), { recursive: true });
  writeFileSync(path.join(out, "manifest.json"), JSON.stringify({ tiles: { core: { "1.0_1.0": { key: "tiles/core/1.0_1.0.new.ndjson.gz" } } } }));
  const prev = path.join(dir, "prev.json");
  writeFileSync(prev, JSON.stringify({ tiles: { core: { "1.0_1.0": { key: "tiles/core/1.0_1.0.prev.ndjson.gz" } } } }));
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, R2_ACCOUNT_ID: "acc", R2_ACCESS_KEY_ID: "id", R2_SECRET_ACCESS_KEY: "secret", R2_BUCKET: "osm-poi-index" };
  execFileSync("bash", [path.join(root, "scripts/upload.sh"), out, prev], { env, stdio: "pipe" });
  const calls = readFileSync(log, "utf8").trim().split("\n");
  assert.match(calls[0], /--endpoint-url https:\/\/acc\.r2\.cloudflarestorage\.com s3 sync .*\/tiles s3:\/\/osm-poi-index\/tiles --size-only/);
  assert.match(calls[1], /s3 cp .*manifest\.json s3:\/\/osm-poi-index\/manifest\.json/);
  assert.match(calls[2], /list-objects-v2/);
  assert.match(calls[3], /delete-objects/);
  assert.deepEqual(JSON.parse(calls[4]).Objects, [{ Key: "tiles/core/1.0_1.0.old.ndjson.gz" }]);
  // without secrets nothing runs
  const r = spawnSync("bash", [path.join(root, "scripts/upload.sh"), out, prev], { env: { ...env, R2_BUCKET: "" } });
  assert.equal(r.status, 1);
  assert.match(r.stderr.toString(), /R2_BUCKET is not set/);
});

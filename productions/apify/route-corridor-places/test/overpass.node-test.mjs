// Overpass failure handling: XML/HTML error documents, splitting heavy parts, server fallback, partial results.
import assert from "node:assert/strict";
import { test } from "node:test";
import { corridorBoxes, cumulative, densify, haversine, projectOnRoute, simplify } from "../src/geo.js";
import { OverpassError, classifyOverpass, overpass, overpassErrorText } from "../src/net.js";
import { normaliseInput, queryPlan, runSearch } from "../src/run.js";
import { fakeFetch, fixture, host, noWait, queryOf, quietLog } from "./helpers/fake-fetch.mjs";

// Error documents in the formats Overpass really sends (XML for runtime errors in a query, HTML from the dispatcher).
const XML_TIMEOUT = `<?xml version="1.0" encoding="UTF-8"?>
<osm version="0.6" generator="Overpass API 0.7.62.4 2390de5a">
<note>The data included in this document is from www.openstreetmap.org. The data is made available under ODbL.</note>
<meta osm_base="2026-12-15T10:21:03Z"/>
<remark> runtime error: Query timed out in "query" at line 3 after 26 seconds. </remark>
</osm>`;
const XML_MEMORY = XML_TIMEOUT.replace(/runtime error: .*?<\/remark>/, 'runtime error: Query run out of memory using about 64 MB of RAM. </remark>');
const HTML_RATE_LIMITED = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en" lang="en"><head>
  <meta http-equiv="content-type" content="text/html; charset=utf-8" lang="en"/>
  <title>OSM3S Response</title>
</head>
<body>
<p>The data included in this document is from www.openstreetmap.org. The data is made available under ODbL.</p>
<p><strong style="color:#FF0000">Error</strong>: runtime error: open64: 0 Success /osm3s_osm_base Dispatcher_Client::request_read_and_idx::rate_limited. Please check /api/status for the quota of your IP address. </p>
</body>
</html>`;
const HTML_GATEWAY_TIMEOUT = HTML_RATE_LIMITED.replace("rate_limited. Please check /api/status for the quota of your IP address.", "timeout. The server is probably too busy to handle your request.");

const OVERPASS_HOSTS = ["overpass-api.de", "overpass.kumi.systems", "overpass.private.coffee"];
const isOverpass = (u) => OVERPASS_HOSTS.includes(new URL(u).host);
const boxesOf = (call) => [...queryOf(call).matchAll(/\((-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\);/g)].map((m) => m.slice(1, 5).map(Number));
const westOf = (call) => Math.min(...boxesOf(call).map((b) => b[1]));
const eastOf = (call) => Math.max(...boxesOf(call).map((b) => b[3]));

// Brussels -> Leuven (one query part) and a straight ~90 km line east of Brussels (several parts).
const SHORT = { type: "LineString", coordinates: [[4.3999, 50.8466], [4.7005, 50.8798]] };
const LONG = { type: "LineString", coordinates: [[4.3999, 50.8466], [4.4702, 50.8701], [4.5698, 50.8866], [4.7005, 50.8798], [5.6, 50.85]] };

async function run(input, routes, opts = {}) {
  const items = [];
  const fetchFn = fakeFetch(routes);
  const summary = await runSearch(normaliseInput(input), { fetchFn, push: async (i) => (items.push(i), true), log: quietLog, wait: noWait, ...opts });
  return { items, summary, fetchFn };
}

test("error text is read from Overpass XML and HTML documents and classified", () => {
  assert.match(overpassErrorText(XML_TIMEOUT), /^runtime error: Query timed out in "query" at line 3/);
  assert.match(overpassErrorText(HTML_RATE_LIMITED), /rate_limited/);
  assert.equal(classifyOverpass(overpassErrorText(XML_TIMEOUT)), "split");
  assert.equal(classifyOverpass(overpassErrorText(XML_MEMORY)), "split");
  assert.equal(classifyOverpass(overpassErrorText(HTML_RATE_LIMITED), 429), "busy");
  assert.equal(classifyOverpass(overpassErrorText(HTML_GATEWAY_TIMEOUT), 504), "busy");
  assert.equal(classifyOverpass("parse error: Unknown type", 400), "bad");
});

test("an XML timeout (HTTP 200, not JSON) splits the part in two and both halves succeed", async () => {
  const { items, summary, fetchFn } = await run(
    { geoJson: SHORT, categories: ["fuel", "ev_charging", "rest_area", "toilets"], maxDistanceFromRouteM: 2500 },
    [
      { match: host("overpass-api.de"), body: XML_TIMEOUT, times: 1 },
      { match: host("overpass-api.de"), body: fixture("overpass-e40.json") },
    ],
    { concurrency: 1 },
  );
  assert.equal(summary.parts, 2);
  assert.equal(summary.queries, 4); // part 1, its two halves, part 2
  assert.equal(summary.complete, true);
  assert.deepEqual(items.map((i) => i.osmId), [1001, 2002, 1003, 1006]);
  const [whole, first, second] = fetchFn.calls;
  assert.ok(westOf(first) <= westOf(whole) + 1e-9 && eastOf(first) < eastOf(whole));
  assert.ok(westOf(second) > westOf(whole) && eastOf(second) >= eastOf(whole) - 1e-9);
});

test("a part that still times out after splitting down to the limit is reported, not fatal", async () => {
  // every query reaching east of 5.3 degrees times out, however small
  const { items, summary } = await run({ geoJson: LONG, categories: ["fuel", "toilets"] }, [
    { match: (u, init) => isOverpass(u) && eastOf({ init }) > 5.3, body: XML_MEMORY },
    { match: host("overpass-api.de"), body: fixture("overpass-e40.json") },
  ]);
  assert.equal(summary.complete, false);
  assert.ok(summary.failedParts.length >= 1);
  assert.ok(summary.failedParts.every((f) => f.toKm > 55 && /out of memory/.test(f.reason)), JSON.stringify(summary.failedParts));
  assert.match(summary.warning, /^Incomplete: .*km \d+(\.\d)?-\d+(\.\d)?/);
  assert.ok(items.length > 0);
});

test("429 rate limiting moves on to the next server after a backoff with jitter", async () => {
  const waits = [];
  const { items, summary, fetchFn } = await run(
    { geoJson: SHORT, categories: ["toilets"], maxDistanceFromRouteM: 2500 },
    [
      { match: host("overpass-api.de"), status: 429, body: HTML_RATE_LIMITED },
      { match: host("overpass.kumi.systems"), body: fixture("overpass-e40.json") },
    ],
    { wait: async (ms) => waits.push(ms), concurrency: 1, pauseMs: 0 },
  );
  assert.deepEqual(items.map((i) => i.osmId), [1006]);
  assert.deepEqual(fetchFn.calls.map((c) => new URL(c.url).host), ["overpass-api.de", "overpass.kumi.systems", "overpass-api.de", "overpass.kumi.systems"]);
  assert.equal(summary.complete, true);
  assert.ok(waits[0] >= 500 && waits[0] <= 1500, String(waits));
  assert.equal(summary.queries, 4); // backoff with jitter before the next server
});

test("one part failing on every server: the run keeps the other parts and warns", async () => {
  const { items, summary } = await run({ geoJson: LONG, categories: ["fuel", "toilets"] }, [
    { match: (u, init) => isOverpass(u) && westOf({ init }) > 5.0, status: 504, body: HTML_GATEWAY_TIMEOUT },
    { match: host("overpass-api.de"), body: fixture("overpass-e40.json") },
  ]);
  assert.ok(summary.parts >= 3, String(summary.parts));
  assert.equal(summary.complete, false);
  assert.ok(summary.failedParts.length >= 1);
  assert.ok(summary.failedParts.every((f) => /every OpenStreetMap \(Overpass\) server failed/.test(f.reason) && /too busy/.test(f.reason)));
  assert.ok(items.some((i) => i.osmId === 1001));
  assert.equal(summary.saved, items.length);
});

test("every part failing ends the run with one clear error", async () => {
  await assert.rejects(
    run({ geoJson: LONG, categories: ["fuel"] }, [{ match: isOverpass, status: 429, body: HTML_RATE_LIMITED }]),
    (err) => /did not answer for any part of the route/.test(err.message) && /rate_limited/.test(err.message) && !/Unexpected token/.test(err.message),
  );
});

test("network errors and a custom endpoint: the user's server first, then the public ones", async () => {
  const { items, fetchFn } = await run({ geoJson: SHORT, categories: ["toilets"], maxDistanceFromRouteM: 2500, overpassUrl: "https://overpass.example.org/api/interpreter" }, [
    { match: host("overpass.example.org"), body: new TypeError("fetch failed") },
    { match: host("overpass-api.de"), body: fixture("overpass-e40.json") },
  ], { concurrency: 1 });
  assert.deepEqual(fetchFn.calls.map((c) => new URL(c.url).host), ["overpass.example.org", "overpass-api.de", "overpass.example.org", "overpass-api.de"]);
  assert.deepEqual(items.map((i) => i.osmId), [1006]);
});

test("a JSON answer with a runtime-error remark is not taken as a complete result", async () => {
  const fetchFn = fakeFetch([{ match: isOverpass, body: { elements: [{ type: "node", id: 1, lat: 1, lon: 1 }], remark: "runtime error: Query timed out in \"query\" at line 3 after 25 seconds." } }]);
  await assert.rejects(overpass(fetchFn, "[out:json];", { wait: noWait }), (err) => err instanceof OverpassError && err.kind === "split");
});

test("simplified query geometry still covers the whole corridor of the full route", async () => {
  // a winding 60 km road: 400 m wiggles that the simplification (tolerance = half the corridor) removes
  const base = densify([[47.0, 11.0], [47.3, 11.5]], 200);
  const full = base.map(([lat, lon], i) => [lat + Math.sin(i / 3) * 0.0036, lon]);
  const bufferM = 1000;
  const plan = queryPlan(bufferM);
  const simple = simplify(full, plan.toleranceM);
  assert.ok(simple.length < full.length / 5, `${simple.length} of ${full.length}`);
  // candidate places on a grid around the road; the fake Overpass answers only those inside the queried boxes
  const cum = cumulative(full);
  const nodes = [];
  let id = 1;
  for (let lat = 46.98; lat <= 47.32; lat += 0.004) for (let lon = 10.98; lon <= 11.52; lon += 0.006) nodes.push({ type: "node", id: id++, lat, lon, tags: { amenity: "fuel" } });
  const inside = (n, [s, w, nn, e]) => n.lat >= s && n.lat <= nn && n.lon >= w && n.lon <= e;
  const fetchFn = fakeFetch([{ match: isOverpass, body: (u, init) => ({ elements: nodes.filter((n) => boxesOf({ init }).some((b) => inside(n, b))) }) }]);
  const items = [];
  const summary = await runSearch(normaliseInput({ geoJson: { type: "LineString", coordinates: full.map(([a, b]) => [b, a]) }, categories: ["fuel"], maxDistanceFromRouteM: bufferM }), {
    fetchFn,
    push: async (i) => (items.push(i), true),
    log: quietLog,
    wait: noWait,
  });
  const expected = nodes.filter((n) => projectOnRoute([n.lat, n.lon], full, cum).distance <= bufferM + 1).map((n) => n.id).sort((a, b) => a - b);
  assert.ok(expected.length > 100);
  assert.deepEqual(items.map((i) => i.osmId).sort((a, b) => a - b), expected);
  assert.ok(items.every((i) => i.distanceFromRouteM <= bufferM));
  assert.equal(summary.parts, 2); // ~60 km at 30 km per part
  for (const call of fetchFn.calls) assert.doesNotMatch(queryOf(call), /around:/);
});

test("boxes are small: none much bigger than a stretch plus the corridor", () => {
  const line = densify([[48.14, 11.58], [45.44, 10.99]], 500); // Munich -> Verona as the crow flies
  const plan = queryPlan(1000);
  const boxes = corridorBoxes(line, plan.boxM, plan.padM);
  for (const [s, w, n, e] of boxes) {
    const diag = haversine([s, w], [n, e]);
    assert.ok(diag <= plan.boxM + 2 * plan.padM * Math.SQRT2 + 50, String(diag));
  }
});

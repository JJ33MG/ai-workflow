import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError, normaliseInput, runSearch } from "../src/run.js";
import { fakeFetch, fixture, host, noWait, quietLog } from "./helpers/fake-fetch.mjs";

const osm = () => ({ match: host("overpass-api.de"), body: fixture("overpass-e40.json") });

async function collect(input, routes) {
  const items = [];
  const fetchFn = fakeFetch(routes);
  const summary = await runSearch(normaliseInput(input), { fetchFn, push: async (i) => (items.push(i), true), log: quietLog, wait: noWait });
  return { items, summary, fetchFn };
}

test("waypoint names are geocoded, routed with OSRM and places come back in route order", async () => {
  const { items, summary, fetchFn } = await collect(
    { waypoints: ["Brussels", "Leuven"], categories: ["fuel", "ev_charging", "rest_area", "toilets"] },
    [
      { match: (u) => host("nominatim.openstreetmap.org")(u) && /Leuven/.test(u), body: fixture("nominatim-leuven.json") },
      { match: host("nominatim.openstreetmap.org"), body: fixture("nominatim-brussels.json") },
      { match: host("router.project-osrm.org"), body: fixture("osrm-route.json") },
      osm(),
    ],
  );
  assert.deepEqual(items.map((i) => [i.osmId, i.category]), [[1001, "fuel"], [2002, "rest_area"], [1003, "ev_charging"], [1006, "toilets"]]);
  assert.ok(items.every((i, k) => k === 0 || i.kmFromStart >= items[k - 1].kmFromStart));
  assert.ok(items.every((i) => i.distanceFromRouteM <= 1000));
  const q8 = items[0];
  assert.equal(q8.name, "Q8 Zaventem");
  assert.deepEqual(q8.fuelTypes, ["diesel", "octane_95"]);
  assert.equal(q8.address.city, "Zaventem");
  assert.equal(q8.osmUrl, "https://www.openstreetmap.org/node/1001");
  assert.match(q8.attribution, /OpenStreetMap contributors/);
  assert.equal(q8.tags, undefined);
  assert.deepEqual(items[2].chargingSockets, [{ type: "type2_combo", count: 4, output: "350 kW" }]);
  assert.equal(items[2].name, "Ionity"); // unnamed charger falls back to its operator
  assert.equal(summary.found, 4);
  assert.equal(summary.saved, 4);
  assert.ok(summary.routeKm > 20 && summary.routeKm < 26, String(summary.routeKm));
  const calls = fetchFn.calls.map((c) => new URL(c.url).host);
  assert.deepEqual(calls, ["nominatim.openstreetmap.org", "nominatim.openstreetmap.org", "router.project-osrm.org", "overpass-api.de"]);
  assert.match(fetchFn.calls[0].init.headers["User-Agent"], /route-corridor-places/);
  const body = new URLSearchParams(fetchFn.calls[3].init.body).get("data");
  assert.doesNotMatch(body, /around:/);
  assert.match(body, /nwr\["amenity"~"\^\(fuel\|charging_station\|toilets\)\$"\]\(50\.83/);
  assert.equal(summary.complete, true);
  assert.deepEqual(summary.failedParts, []);
});

test("a polyline needs no geocoding or routing; duplicates across chunks are saved once", async () => {
  // straight 90 km line -> several Overpass chunks, each answering the same elements
  const { items, summary, fetchFn } = await collect(
    { geoJson: { type: "LineString", coordinates: [[4.3999, 50.8466], [4.4702, 50.8701], [4.5698, 50.8866], [4.7005, 50.8798], [5.6, 50.85]] }, categories: ["fuel", "toilets"], maxDistanceFromRouteM: 3000 },
    [osm()],
  );
  assert.ok(summary.queries >= 2, String(summary.queries));
  assert.equal(fetchFn.calls.length, summary.queries);
  assert.equal(new Set(items.map((i) => i.osmId)).size, items.length);
  assert.ok(items.some((i) => i.osmId === 1001));
});

test("stops when the user's budget is spent and respects maxResults", async () => {
  const items = [];
  let left = 2;
  const summary = await runSearch(normaliseInput({ encodedPolyline: "", geoJson: { type: "LineString", coordinates: [[4.3999, 50.8466], [4.7005, 50.8798]] }, categories: ["fuel", "ev_charging", "rest_area", "toilets"], maxDistanceFromRouteM: 2500 }), {
    fetchFn: fakeFetch([osm()]),
    push: async (i) => (left-- > 0 ? (items.push(i), true) : false),
    log: quietLog,
    wait: noWait,
  });
  assert.equal(items.length, 2);
  assert.equal(summary.stoppedByBudget, true);
  const capped = await collect({ geoJson: { type: "LineString", coordinates: [[4.3999, 50.8466], [4.7005, 50.8798]] }, maxDistanceFromRouteM: 2500, maxResults: 1 }, [osm()]);
  assert.equal(capped.items.length, 1);
  assert.equal(capped.summary.stoppedByMaxResults, true);
});

test("retries a busy Overpass server, then falls back to the second server", async () => {
  const { items } = await collect({ geoJson: { type: "LineString", coordinates: [[4.3999, 50.8466], [4.7005, 50.8798]] }, categories: ["toilets"], maxDistanceFromRouteM: 2500 }, [
    { match: host("overpass-api.de"), status: 429, body: {} },
    { match: host("overpass.private.coffee"), body: fixture("overpass-e40.json") },
  ]);
  assert.deepEqual(items.map((i) => i.osmId), [1006]);
});

test("includeAllTags adds the raw tags", async () => {
  const { items } = await collect({ geoJson: { type: "LineString", coordinates: [[4.3999, 50.8466], [4.7005, 50.8798]] }, categories: ["toilets"], includeAllTags: true, maxDistanceFromRouteM: 2500 }, [osm()]);
  assert.deepEqual(items[0].tags, { amenity: "toilets", fee: "no", wheelchair: "yes" });
});

test("input problems are explained, not crashed on", () => {
  assert.throws(() => normaliseInput({}), InputError);
  assert.throws(() => normaliseInput({ waypoints: ["Brussels"] }), /between 2 and 25/);
  assert.throws(() => normaliseInput({ encodedPolyline: "abc", gpx: "<gpx/>" }), /one way only/);
  assert.throws(() => normaliseInput({ waypoints: ["a", "b"], maxDistanceFromRouteM: 9000 }), /between 25 and 5000/);
  assert.throws(() => normaliseInput({ waypoints: ["a", "b"], categories: ["spaceport"] }), /Unknown category/);
  assert.throws(() => normaliseInput({ waypoints: ["a", "b"], routing: "flying" }), /routing/);
  // an explicit route wins over the prefilled waypoints
  assert.equal(normaliseInput({ waypoints: ["Munich", "Verona"], gpx: "<gpx/>" }).source, "gpx");
});

test("too long routes are refused before querying OpenStreetMap", async () => {
  const fetchFn = fakeFetch([osm()]);
  await assert.rejects(
    runSearch(normaliseInput({ geoJson: { type: "LineString", coordinates: [[-9, 38.7], [30, 60]] } }), { fetchFn, push: async () => true, log: quietLog, wait: noWait }),
    /limit is 3000 km/,
  );
  assert.equal(fetchFn.calls.length, 0);
});

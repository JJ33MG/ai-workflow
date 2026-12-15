import assert from "node:assert/strict";
import { test } from "node:test";
import { categorize, parseCustomTag, resolveCategories, selector } from "../src/categories.js";
import { buildOverpassQuery, overpassSelectors } from "../src/net.js";

test("selectors for exact, regex, bare key and extra conditions", () => {
  assert.equal(selector(["amenity", "fuel"]), '["amenity"="fuel"]');
  assert.equal(selector(["tourism", "^(hotel|motel)$"]), '["tourism"~"^(hotel|motel)$"]');
  assert.equal(selector(["shop"]), '["shop"]');
  assert.equal(selector(["amenity", "parking", { hgv: "^(yes|designated)$" }]), '["amenity"="parking"]["hgv"~"^(yes|designated)$"]');
});

test("custom tags are validated (no query injection)", () => {
  assert.deepEqual(parseCustomTag("amenity=bicycle_repair_station"), ["amenity", "bicycle_repair_station"]);
  assert.deepEqual(parseCustomTag(" shop "), ["shop"]);
  for (const bad of ['amenity="x"];out;', "Amenity=x", "a]b=c", "x=y\\z", ""]) assert.throws(() => parseCustomTag(bad), /not valid/);
});

test("categorize picks the first wanted category that matches", () => {
  const wanted = resolveCategories(["truck_parking", "parking"], ["shop=bicycle"]);
  assert.equal(categorize({ amenity: "parking", hgv: "designated" }, wanted), "truck_parking");
  assert.equal(categorize({ amenity: "parking" }, wanted), "parking");
  assert.equal(categorize({ shop: "bicycle" }, wanted), "custom:shop=bicycle");
  assert.equal(categorize({ amenity: "bench" }, wanted), null);
  assert.throws(() => resolveCategories(["spaceport"]), /Unknown category/);
  assert.throws(() => resolveCategories([], []), /at least one/);
});

test("Overpass query: small bbox statements, merged selectors, no around:", () => {
  const q = buildOverpassQuery([[50.1, 4.1, 50.2, 4.2], [50.2, 4.2, 50.3, 4.3]], resolveCategories(["fuel", "campsite", "toilets", "truck_parking"]));
  assert.match(q, /^\[out:json\]\[timeout:25\]\[maxsize:\d+\];/);
  assert.doesNotMatch(q, /around/);
  assert.match(q, /nwr\["amenity"~"\^\(fuel\|toilets\)\$"\]\(50\.10000,4\.10000,50\.20000,4\.20000\);/);
  assert.match(q, /nwr\["tourism"~"\^\(camp_site\|caravan_site\)\$"\]\(50\.20000,4\.20000,50\.30000,4\.30000\);/);
  assert.match(q, /nwr\["amenity"="parking"\]\["hgv"~"\^\(yes\|designated\)\$"\]\(50\.10000/);
  assert.match(q, /out center tags qt;$/);
  assert.deepEqual(overpassSelectors(resolveCategories(["hotel"], ["shop=bicycle", "tourism"])), ['["shop"="bicycle"]', '["tourism"~"^(hotel|motel|guest_house|hostel)$"]', '["tourism"]']);
});

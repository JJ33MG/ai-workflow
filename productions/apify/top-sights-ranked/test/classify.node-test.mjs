import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { CATEGORIES, HIERARCHY_CLASSES, classify, isSight } from "../src/classify.js";
import { coverCircles, distanceKm } from "../src/run.js";

const SCHEMA_CATEGORIES = JSON.parse(readFileSync(new URL("../.actor/dataset_schema.json", import.meta.url), "utf8")).fields.properties.category.enum;

test("classifies by Wikidata class; a sight class beats a non-sight class", () => {
  assert.equal(classify(["Q23413"]), "castle_palace");
  assert.equal(classify(["Q16831714", "Q16560"]), "castle_palace"); // government building that is a palace
  assert.equal(classify(["Q55488"]), "infrastructure");
  assert.equal(classify(["Q999999999"]), "other");
  assert.equal(classify([]), "other");
  assert.equal(isSight("other"), false); // unclassified is no longer a sight by default
  assert.equal(isSight("settlement"), false);
});

test("the class hierarchy decides: specific sight > not a sight > generic building > other", () => {
  // 25 de Abril Bridge: suspension bridge, reaching bridge and architectural structure through P279*
  assert.equal(classify(["Q12570"], ["Q12280", "Q811979"]), "landmark");
  assert.equal(classify(["Q12570"]), "other"); // without the hierarchy an unmapped class stays unclassified
  // a railway station that is also a building is never a sight
  assert.equal(classify(["Q55488", "Q41176"], ["Q55488", "Q41176", "Q811979"]), "infrastructure");
  assert.equal(classify(["Q41176"], ["Q41176"]), "landmark");
  // historical states and regimes
  assert.equal(classify(["Q3024240"], ["Q3024240", "Q7275"]), "state_organisation");
  assert.equal(classify(["Q999001"], ["Q1307214"]), "state_organisation");
  assert.equal(isSight("state_organisation"), false);
  // a museum is an organisation too, and stays a museum
  assert.equal(classify(["Q33506"], ["Q33506", "Q43229", "Q41176"]), "museum");
  // a football stadium (unmapped subclass of stadium)
  assert.equal(classify(["Q1154710"], ["Q483110", "Q41176"]), "entertainment");
  // "facility" counts only as a direct type, never through the hierarchy
  assert.equal(classify(["Q999002"], ["Q13226383"]), "other");
  assert.equal(classify(["Q13226383"]), "infrastructure");
  assert.ok(!HIERARCHY_CLASSES.includes("Q13226383"));
  // every category of the dataset schema
  assert.deepEqual([...CATEGORIES].sort(), [...SCHEMA_CATEGORIES].sort());
});

test("large radii are covered by 10 km circles that reach the edge", () => {
  const c = { lat: 48.8566, lon: 2.3522 };
  assert.equal(coverCircles(c, 8).length, 1);
  const circles = coverCircles(c, 30);
  assert.ok(circles.length > 9 && circles.length < 60, String(circles.length));
  // every point on the 30 km edge is within 10 km of some circle centre
  for (let a = 0; a < 360; a += 15) {
    const edge = { lat: c.lat + (30 / 111.32) * Math.cos((a * Math.PI) / 180), lon: c.lon + (30 / (111.32 * Math.cos((c.lat * Math.PI) / 180))) * Math.sin((a * Math.PI) / 180) };
    assert.ok(circles.some((k) => distanceKm(k.center, edge) <= 10.01), `uncovered at ${a}°`);
  }
});

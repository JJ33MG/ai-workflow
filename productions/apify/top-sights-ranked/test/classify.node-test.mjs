import assert from "node:assert/strict";
import { test } from "node:test";
import { classify, isSight } from "../src/classify.js";
import { coverCircles, distanceKm } from "../src/run.js";

test("classifies by Wikidata class; a sight class beats a non-sight class", () => {
  assert.equal(classify(["Q23413"]), "castle_palace");
  assert.equal(classify(["Q16831714", "Q16560"]), "castle_palace"); // government building that is a palace
  assert.equal(classify(["Q55488"]), "infrastructure");
  assert.equal(classify(["Q999999999"]), "other");
  assert.equal(classify([]), "other");
  assert.equal(isSight("other"), true);
  assert.equal(isSight("settlement"), false);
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

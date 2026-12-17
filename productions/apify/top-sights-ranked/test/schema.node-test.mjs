// Apify's daily automated test runs the input schema's prefill and must finish with results within 5 minutes
// (docs: publishing/testing). Keep the example input small, valid and cheap; keep memory low and consistent
// (a run up to 1 GB is charged one start event, each extra GB one more).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { normaliseInput } from "../src/run.js";

const read = (f) => JSON.parse(readFileSync(new URL(`../.actor/${f}`, import.meta.url), "utf8"));
const schema = read("input_schema.json");
const actor = read("actor.json");

test("the prefill is one city and 10 sights, and passes the Actor's own input checks", () => {
  const p = schema.properties;
  assert.deepEqual(p.places.prefill, ["Lisbon"]);
  assert.equal(p.maxResultsPerPlace.prefill, 10);
  assert.ok(p.maxResultsPerPlace.prefill >= p.maxResultsPerPlace.minimum && p.maxResultsPerPlace.prefill <= p.maxResultsPerPlace.maximum);
  const input = normaliseInput({ places: p.places.prefill, maxResultsPerPlace: p.maxResultsPerPlace.prefill });
  assert.equal(input.places.length * input.maxPerPlace, 10);
});

test("memory: min <= default <= max, default 256 MB, never above 1 GB (one start event)", () => {
  assert.ok(actor.minMemoryMbytes <= actor.defaultMemoryMbytes && actor.defaultMemoryMbytes <= actor.maxMemoryMbytes);
  assert.equal(actor.defaultMemoryMbytes, 256);
  assert.ok(actor.maxMemoryMbytes <= 1024);
});

test("Store title and description fit Apify's limits and say what buyers search for", () => {
  assert.ok(actor.title.length >= 40 && actor.title.length <= 50, actor.title);
  assert.ok(actor.description.length <= 300);
  assert.match(actor.title, /Tourist Attractions/);
  assert.match(actor.description, /things to do/);
});

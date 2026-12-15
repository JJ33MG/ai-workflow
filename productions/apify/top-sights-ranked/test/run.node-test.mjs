import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError, normaliseInput, runSights } from "../src/run.js";
import { fakeFetch, fixture, noWait, quietLog } from "./helpers/fake-fetch.mjs";
import { wikiRoute } from "./helpers/routes.mjs";

async function collect(raw, routes = [wikiRoute]) {
  const items = [];
  const fetchFn = fakeFetch(routes);
  const summary = await runSights(normaliseInput(raw), { fetchFn, push: async (i) => (items.push(i), true), log: quietLog, wait: noWait });
  return { items, summary, fetchFn };
}

test("ranks the sights of a place by 60-day pageviews and leaves out non-sights", async () => {
  const { items, summary, fetchFn } = await collect({ places: ["Lisbon"], radiusKm: 5 });
  assert.deepEqual(items.map((i) => [i.rank, i.title, i.category, i.pageviews60d]), [
    [1, "São Jorge Castle", "castle_palace", 2000],
    [2, "Lisbon Cathedral", "religious", 850],
    [3, "Small Statue", "monument", 25],
  ]);
  const castle = items[0];
  assert.equal(castle.place, "Lisbon");
  assert.equal(castle.heritage, true);
  assert.equal(castle.wikidataUrl, "https://www.wikidata.org/wiki/Q900101");
  assert.equal(castle.imageUrl, "https://upload.wikimedia.org/castle-640.jpg");
  assert.match(castle.imageFile, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:Castelo/);
  assert.equal(castle.summary, "São Jorge Castle is a historic castle overlooking the historic centre of Lisbon.");
  assert.equal(castle.avgDailyViews, 1000);
  assert.ok(castle.distanceKm > 1.5 && castle.distanceKm < 2.5);
  assert.match(castle.license, /CC BY-SA 4\.0/);
  assert.equal(items[2].summary, null);
  assert.equal(summary.saved, 3);
  assert.equal(summary.places[0].articlesConsidered, 6); // Lisbon itself and Belém Tower (6.8 km) are out
  // every call identifies itself (Wikimedia policy)
  assert.ok(fetchFn.calls.every((c) => /top-sights-ranked/.test(c.init.headers["User-Agent"])));
});

test("onlySights off keeps stations, districts and companies; minPageviews filters; max per place cuts", async () => {
  const all = await collect({ places: ["Lisbon"], onlySights: false, includeSummary: false });
  assert.deepEqual(all.items.map((i) => i.title).slice(0, 2), ["Rossio railway station", "Alfama"]);
  assert.equal(all.items.length, 6);
  const popular = await collect({ places: ["Lisbon"], minPageviews60d: 100, includeSummary: false });
  assert.deepEqual(popular.items.map((i) => i.title), ["São Jorge Castle", "Lisbon Cathedral"]);
  const top1 = await collect({ places: ["38.7253,-9.15"], maxResultsPerPlace: 1, includeSummary: false });
  assert.deepEqual(top1.items.map((i) => i.title), ["São Jorge Castle"]);
  assert.equal(top1.fetchFn.calls.some((c) => /prop=coordinates&titles/.test(c.url)), false); // coordinates need no lookup
});

test("a place that cannot be found is skipped, the others still run", async () => {
  const { items, summary } = await collect({ places: ["Nowhereville", "Lisbon"], includeSummary: false });
  assert.match(summary.places[0].error, /No Wikipedia article with coordinates/);
  assert.equal(summary.places[1].saved, 3);
  assert.equal(items.length, 3);
});

test("stops when the budget is spent", async () => {
  const items = [];
  let left = 2;
  const summary = await runSights(normaliseInput({ places: ["Lisbon", "Lisbon"], includeSummary: false }), {
    fetchFn: fakeFetch([wikiRoute]),
    push: async (i) => (left-- > 0 ? (items.push(i), true) : false),
    log: quietLog,
    wait: noWait,
  });
  assert.equal(items.length, 2);
  assert.equal(summary.stoppedByBudget, true);
  assert.equal(summary.places.length, 1);
});

test("Wikidata down: untyped articles are not sights, unless includeUnclassified asks for them", async () => {
  const down = [{ match: (u) => new URL(u).host === "query.wikidata.org", status: 503, body: {} }, wikiRoute];
  const strict = await collect({ places: ["Lisbon"], includeSummary: false }, down);
  assert.equal(strict.items.length, 0);
  // hierarchy query, then the direct fallback, each with its retries; nothing more for the following batches
  assert.ok(strict.fetchFn.calls.filter((c) => /wikidata/.test(c.url)).length <= 5);
  const { items } = await collect({ places: ["Lisbon"], includeSummary: false, includeUnclassified: true }, down);
  assert.equal(items[0].title, "Rossio railway station");
  assert.ok(items.every((i) => i.category === "other" && i.isSight === false));
});

test("retries on 429 from Wikipedia", async () => {
  const { items } = await collect({ places: ["Lisbon"], includeSummary: false }, [{ match: (u) => /list=geosearch/.test(u), status: 429, body: {}, times: 1 }, wikiRoute]);
  assert.equal(items.length, 3);
});

test("input problems are explained", () => {
  assert.throws(() => normaliseInput({}), InputError);
  assert.throws(() => normaliseInput({ places: ["x"], radiusKm: 50 }), /radiusKm/);
  assert.throws(() => normaliseInput({ places: ["x"], language: "english" }), /language/);
  assert.throws(() => normaliseInput({ places: ["x"], maxResultsPerPlace: 0 }), /maxResultsPerPlace/);
  assert.equal(fixture("geosearch-lisbon.json").query.geosearch.length, 8);
});

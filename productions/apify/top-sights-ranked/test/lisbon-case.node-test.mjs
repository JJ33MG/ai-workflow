// The first real run (15 Dec 2026): Lisbon's top "sights" were historical states and a regime, and 2 places took
// more than 4.5 minutes. These tests pin both fixes: classification through the Wikidata class hierarchy, and a
// bounded number of sequential round trips.
import assert from "node:assert/strict";
import { test } from "node:test";
import { normaliseInput, runSights } from "../src/run.js";
import { fakeFetch, fixture, noWait, quietLog } from "./helpers/fake-fetch.mjs";

const params = (u) => new URL(u).searchParams;
const isHierarchy = (init) => /P279/.test(decodeURIComponent(String(init?.body ?? "")));
const directOnly = () => {
  const wd = fixture("lisbon-case-wikidata.json");
  wd.results.bindings = wd.results.bindings.filter((b) => b.p.value !== "class");
  return wd;
};
const lisbonRoutes = (wikidata = [{ match: (u) => new URL(u).host === "query.wikidata.org", body: () => fixture("lisbon-case-wikidata.json") }]) => [
  ...wikidata,
  { match: (u) => params(u).get("list") === "geosearch", body: () => fixture("lisbon-case-geosearch.json") },
  { match: (u) => params(u).get("prop") === "coordinates", body: () => fixture("resolve-lisbon.json") },
  { match: (u) => params(u).get("prop")?.startsWith("pageviews"), body: () => fixture("lisbon-case-details.json") },
  { match: (u) => params(u).get("prop") === "extracts", body: () => fixture("extracts.json") },
];

async function run(raw, routes) {
  const items = [];
  const warnings = [];
  const fetchFn = fakeFetch(routes);
  const log = { ...quietLog, warning: (m) => warnings.push(m) };
  const summary = await runSights(normaliseInput(raw), { fetchFn, push: async (i) => (items.push(i), true), log, wait: noWait });
  return { items, summary, warnings, fetchFn };
}

test("Lisbon: states, a regime and a station are left out; the bridge is a landmark", async () => {
  const { items, warnings, fetchFn } = await run({ places: ["Lisbon"], radiusKm: 8, includeSummary: false }, lisbonRoutes());
  assert.deepEqual(items.map((i) => [i.title, i.category]), [
    ["Estádio da Luz", "entertainment"],
    ["25 de Abril Bridge", "landmark"],
    ["National Tile Museum", "museum"],
    ["Lisbon Oceanarium", "nature_park"],
  ]);
  assert.deepEqual(items.find((i) => i.title === "25 de Abril Bridge").instanceOf, ["Q12570"]); // output keeps direct P31
  assert.deepEqual(warnings, []);
  // one hierarchy query (POST, identifying User-Agent) typed all 8 articles
  const wd = fetchFn.calls.filter((c) => /wikidata/.test(c.url));
  assert.equal(wd.length, 1);
  assert.ok(isHierarchy(wd[0].init) && wd[0].init.method === "POST");
  assert.match(wd[0].init.headers["User-Agent"], /top-sights-ranked/);
});

test("with onlySights off, the states come back with their own category", async () => {
  const { items } = await run({ places: ["Lisbon"], radiusKm: 8, includeSummary: false, onlySights: false }, lisbonRoutes());
  assert.deepEqual(items.slice(0, 2).map((i) => [i.title, i.category, i.isSight]), [
    ["Estado Novo (Portugal)", "state_organisation", false],
    ["Kingdom of Portugal", "state_organisation", false],
  ]);
  assert.equal(items.find((i) => i.title === "Rossio railway station").category, "infrastructure");
});

test("hierarchy query fails: direct P31 for that batch, with a warning; states still out", async () => {
  const routes = lisbonRoutes([
    { match: (u, init) => new URL(u).host === "query.wikidata.org" && isHierarchy(init), status: 500, body: {} },
    { match: (u) => new URL(u).host === "query.wikidata.org", body: directOnly },
  ]);
  const { items, warnings } = await run({ places: ["Lisbon"], radiusKm: 8, includeSummary: false }, routes);
  // direct types only: the suspension bridge and football stadium are unmapped classes, so not shown by default
  assert.deepEqual(items.map((i) => i.title), ["National Tile Museum", "Lisbon Oceanarium"]);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /hierarchy unavailable.*direct types/);
  const loose = await run({ places: ["Lisbon"], radiusKm: 8, includeSummary: false, includeUnclassified: true }, lisbonRoutes([
    { match: (u, init) => new URL(u).host === "query.wikidata.org" && isHierarchy(init), status: 500, body: {} },
    { match: (u) => new URL(u).host === "query.wikidata.org", body: directOnly },
  ]));
  assert.deepEqual(loose.items.map((i) => [i.title, i.category]).slice(0, 2), [["Estádio da Luz", "other"], ["25 de Abril Bridge", "other"]]);
});

/** A fake fetch where every answer takes `ms` of real time; records the critical path and the peak concurrency. */
function slowFetch(inner, ms) {
  const done = [];
  let inFlight = 0;
  const stats = { peak: 0, depth: 0 };
  const fn = async (url, init) => {
    // depth = 1 + the deepest call that had already finished when this one started
    const depth = 1 + done.reduce((m, d) => Math.max(m, d), 0);
    inFlight++;
    stats.peak = Math.max(stats.peak, inFlight);
    await new Promise((r) => setTimeout(r, ms));
    inFlight--;
    done.push(depth);
    stats.depth = Math.max(stats.depth, depth);
    return inner(url, init);
  };
  fn.calls = inner.calls;
  fn.stats = stats;
  return fn;
}

/** A dense place: 600 candidate articles near the centre (one full-ish geosearch), every one a museum. */
function denseRoutes() {
  const pages = Array.from({ length: 480 }, (_, i) => ({ pageid: 5000 + i, title: `Sight ${i}`, lat: 38.7253 + (i % 20) * 0.001, lon: -9.15 + Math.floor(i / 20) * 0.001 }));
  const byId = new Map(pages.map((p) => [p.pageid, p]));
  return [
    { match: (u) => params(u).get("list") === "geosearch", body: () => ({ query: { geosearch: [{ pageid: 18091, title: "Lisbon", lat: 38.7253, lon: -9.15 }, ...pages] } }) },
    { match: (u) => params(u).get("prop") === "coordinates", body: () => fixture("resolve-lisbon.json") },
    {
      match: (u) => params(u).get("prop")?.startsWith("pageviews"),
      body: (u) => ({ query: { pages: params(u).get("pageids").split("|").map(Number).map((id) => ({ pageid: id, title: byId.get(id).title, pageprops: { wikibase_item: `Q${id}` }, pageviews: { "2026-10-16": 10_000 - id } })) } }),
    },
    {
      match: (u) => new URL(u).host === "query.wikidata.org",
      body: (u, init) => {
        const ids = [...decodeURIComponent(String(init.body)).matchAll(/wd:Q(\d{4})\b/g)].map((m) => m[1]);
        return { results: { bindings: [...new Set(ids)].map((id) => ({ item: { value: `http://www.wikidata.org/entity/Q${id}` }, p: { value: "http://www.wikidata.org/prop/direct/P31" }, v: { value: "http://www.wikidata.org/entity/Q33506" } })) } };
      },
    },
    { match: (u) => params(u).get("prop") === "extracts", body: (u) => ({ query: { pages: params(u).get("pageids").split("|").map((id) => ({ pageid: Number(id), title: "x", extract: "A museum." })) } }) },
  ];
}

test("Wikidata unreachable: a dense place stops asking after two failed batches", async () => {
  const routes = denseRoutes();
  routes.splice(3, 1, { match: (u) => new URL(u).host === "query.wikidata.org", status: 503, body: {} });
  const { items, warnings, fetchFn } = await run({ places: ["Lisbon", "Lisbon"], includeSummary: false }, routes);
  assert.equal(items.length, 0);
  // 2 batches x (hierarchy 2 tries + direct 3 tries), then nothing more in this run
  assert.equal(fetchFn.calls.filter((c) => /wikidata/.test(c.url)).length, 10);
  assert.ok(warnings.some((w) => /left unclassified/.test(w)));
});

test("speed: 2 dense places with default input need few sequential round trips, at most 4 requests at once", async () => {
  const fetchFn = slowFetch(fakeFetch(denseRoutes()), 15);
  const items = [];
  const started = Date.now();
  await runSights(normaliseInput({ places: ["Lisbon", "Lisbon"] }), { fetchFn, push: async (i) => (items.push(i), true), log: quietLog, wait: noWait });
  assert.equal(items.length, 100);
  // per place 7: resolve, geosearch, details (10 batches = 3 waves of 4), Wikidata (1 wave), extracts (3 batches =
  // 1 wave); one round of slack. The old code made every request in turn: ~17 per place here, and 5 per details batch on the real API (coordinates).
  assert.ok(fetchFn.stats.depth <= 2 * 8, `sequential round trips: ${fetchFn.stats.depth}`);
  assert.ok(fetchFn.stats.peak <= 4, `peak concurrency: ${fetchFn.stats.peak}`);
  // only the most viewed articles are typed: 100 of 480 per place, in one wave of 2 queries
  assert.equal(fetchFn.calls.filter((c) => /wikidata/.test(c.url)).length, 4);
  // with ~0.5 s per request on the real APIs this is ~7 s of waiting; the old code needed 21+ details rounds per place
  assert.ok(Date.now() - started < 2000);
});

test("demolished or dissolved places (Wikidata P576) are not sights", async () => {
  const withGone = () => {
    const wd = fixture("lisbon-case-wikidata.json");
    wd.results.bindings.push({ item: { type: "uri", value: "http://www.wikidata.org/entity/Q910003" }, p: { type: "uri", value: "http://www.wikidata.org/prop/direct/P576" }, v: { type: "literal", value: "2003-01-01T00:00:00Z" } });
    return wd;
  };
  const routes = lisbonRoutes([{ match: (u) => new URL(u).host === "query.wikidata.org", body: withGone }]);
  const { items } = await run({ places: ["Lisbon"], radiusKm: 8, includeSummary: false }, routes);
  assert.ok(!items.some((i) => i.title === "Estádio da Luz"), "the demolished stadium is left out");
  assert.ok(items.some((i) => i.title === "25 de Abril Bridge"));
  const all = await run({ places: ["Lisbon"], radiusKm: 8, includeSummary: false, onlySights: false }, routes);
  assert.equal(all.items.find((i) => i.title === "Estádio da Luz").demolished, true);
});

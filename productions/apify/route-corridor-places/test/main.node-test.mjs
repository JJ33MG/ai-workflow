// End to end: the real Actor with the Apify SDK and local storage; OpenStreetMap services answer from fixtures.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function runActor(input, extraEnv = {}) {
  const storage = mkdtempSync(path.join(tmpdir(), "rcp-"));
  mkdirSync(path.join(storage, "key_value_stores/default"), { recursive: true });
  writeFileSync(path.join(storage, "key_value_stores/default/INPUT.json"), JSON.stringify(input));
  let code = 0;
  try {
    execFileSync(process.execPath, ["--import", "./test/helpers/preload-mock-fetch.mjs", "src/main.js"], {
      cwd: root,
      env: { ...process.env, APIFY_LOCAL_STORAGE_DIR: storage, CRAWLEE_STORAGE_DIR: storage, APIFY_TOKEN: "", APIFY_IS_AT_HOME: "", ...extraEnv },
      stdio: "pipe",
    });
  } catch (err) {
    code = err.status;
  }
  const dsDir = path.join(storage, "datasets/default");
  const items = (() => {
    try {
      return readdirSync(dsDir).filter((f) => /^\d+\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(path.join(dsDir, f), "utf8")));
    } catch {
      return [];
    }
  })();
  let summary = null;
  try {
    summary = JSON.parse(readFileSync(path.join(storage, "key_value_stores/default/SUMMARY.json"), "utf8"));
  } catch {}
  return { code, items, summary };
}

test("the Actor runs with the SDK, saves places to the dataset and a SUMMARY record", () => {
  const { code, items, summary } = runActor({ waypoints: ["Brussels", "Leuven"], categories: ["fuel", "ev_charging", "rest_area", "toilets"] });
  assert.equal(code, 0);
  assert.deepEqual(items.map((i) => i.osmId), [1001, 2002, 1003, 1006]);
  assert.equal(summary.saved, 4);
});

test("with INDEX_BASE_URL the Actor reads the weekly index and says so in every item and the SUMMARY", () => {
  const { code, items, summary } = runActor({ waypoints: ["Brussels", "Leuven"], categories: ["fuel", "ev_charging", "rest_area", "toilets"] }, { INDEX_BASE_URL: "https://index.test" });
  assert.equal(code, 0);
  assert.deepEqual(items.map((i) => i.osmId), [1001, 2002, 1003, 1006]);
  assert.ok(items.every((i) => i.source === "OpenStreetMap (weekly index)" && i.dataAsOf === "2026-12-13T21:21:02Z"));
  assert.equal(summary.index.used, true);
  assert.ok(summary.index.tiles >= 1);
  assert.equal(summary.queries, 0);
});

test("bad input fails the run with exit code 1 and saves nothing", () => {
  const { code, items } = runActor({ waypoints: ["only one"] });
  assert.equal(code, 1);
  assert.equal(items.length, 0);
});

// Pay per event, simulated locally the way the platform passes it in. Outside the platform the SDK counts every
// event as $1 (so a budget can be reached in tests): a max of $2 per run means 2 places.
const PPE_ENV = {
  APIFY_ACTOR_PRICING_INFO: JSON.stringify({ pricingModel: "PAY_PER_EVENT", pricingPerEvent: { actorChargeEvents: { "apify-default-dataset-item": { eventPriceUsd: 0.002, eventTitle: "Place" } } } }),
  APIFY_CHARGED_ACTOR_EVENT_COUNTS: "{}",
  ACTOR_MAX_TOTAL_CHARGE_USD: "2",
};

test("with pay per event, the run stops at the user's max cost per run", () => {
  const { code, items, summary } = runActor({ waypoints: ["Brussels", "Leuven"], categories: ["fuel", "ev_charging", "rest_area", "toilets"] }, PPE_ENV);
  assert.equal(code, 0);
  assert.equal(items.length, 2);
  assert.equal(summary.stoppedByBudget, true);
});

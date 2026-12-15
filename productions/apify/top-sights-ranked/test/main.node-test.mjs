// End to end: the real Actor with the Apify SDK and local storage; Wikimedia APIs answer from fixtures.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function runActor(input, extraEnv = {}) {
  const storage = mkdtempSync(path.join(tmpdir(), "tsr-"));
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

test("the Actor runs with the SDK, saves ranked sights to the dataset and a SUMMARY record", () => {
  const { code, items, summary } = runActor({ places: ["Lisbon"], radiusKm: 5 });
  assert.equal(code, 0);
  assert.deepEqual(items.map((i) => i.title), ["São Jorge Castle", "Lisbon Cathedral", "Small Statue"]);
  assert.equal(summary.saved, 3);
});

test("bad input fails the run with exit code 1 and saves nothing", () => {
  const { code, items } = runActor({ places: [] });
  assert.equal(code, 1);
  assert.equal(items.length, 0);
});

test("with pay per event, the run stops at the user's max cost per run", () => {
  const env = {
    APIFY_ACTOR_PRICING_INFO: JSON.stringify({ pricingModel: "PAY_PER_EVENT", pricingPerEvent: { actorChargeEvents: { "apify-default-dataset-item": { eventPriceUsd: 0.003, eventTitle: "Sight" } } } }),
    APIFY_CHARGED_ACTOR_EVENT_COUNTS: "{}",
    ACTOR_MAX_TOTAL_CHARGE_USD: "2" // locally the SDK counts each event as $1,
  };
  const { code, items, summary } = runActor({ places: ["Lisbon"] }, env);
  assert.equal(code, 0);
  assert.equal(items.length, 2);
  assert.equal(summary.stoppedByBudget, true);
});

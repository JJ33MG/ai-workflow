// Apify entry point. Pricing is pay per event: each saved place is one `apify-default-dataset-item` event (charged by
// the platform when it lands in the default dataset). We stop as soon as the user's max cost per run is reached.
import { Actor, log } from "apify";
import { InputError, normaliseInput, runSearch } from "./run.js";

const DATASET_ITEM_EVENT = "apify-default-dataset-item";

await Actor.init();
try {
  // INDEX_BASE_URL (Actor environment variable): public URL of the weekly OpenStreetMap index; unset = live Overpass only.
  const input = normaliseInput((await Actor.getInput()) ?? {}, process.env);
  const charging = Actor.getChargingManager();
  // How many results the user's "max cost per run" allows. Checked once up front (outside the platform the SDK cannot
  // see writes to the default dataset) and again before every result (on the platform it tracks each write).
  const allowed = charging.calculateMaxEventChargeCountWithinLimit(DATASET_ITEM_EVENT);
  let saved = 0;
  const summary = await runSearch(input, {
    log,
    status: (msg) => Actor.setStatusMessage(msg),
    push: async (item) => {
      if (saved >= allowed || charging.calculateMaxEventChargeCountWithinLimit(DATASET_ITEM_EVENT) < 1) return false;
      await Actor.pushData(item);
      saved++;
      return true;
    },
  });
  await Actor.setValue("SUMMARY", summary);
  const msg = (summary.stoppedByBudget
    ? `Saved ${summary.saved} of ${summary.found} places: your maximum cost per run was reached. Raise it to get the rest.`
    : `Saved ${summary.saved} places along ${summary.routeKm} km${summary.stoppedByMaxResults ? ` (maxResults reached; ${summary.found} found)` : ""}.`) + (summary.warning ? ` ${summary.warning}` : "");
  await Actor.exit(msg);
} catch (err) {
  if (err instanceof InputError) await Actor.fail(`Input problem: ${err.message}`);
  else {
    log.exception(err, "Run failed");
    await Actor.fail(`Run failed: ${err.message}`);
  }
}

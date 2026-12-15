// Apify entry point. Pricing is pay per event: each saved sight is one `apify-default-dataset-item` event (charged by
// the platform when it lands in the default dataset). We stop as soon as the user's max cost per run is reached.
import { Actor, log } from "apify";
import { InputError, normaliseInput, runSights } from "./run.js";

const DATASET_ITEM_EVENT = "apify-default-dataset-item";

await Actor.init();
try {
  const input = normaliseInput((await Actor.getInput()) ?? {});
  const charging = Actor.getChargingManager();
  // How many results the user's "max cost per run" allows. Checked once up front (outside the platform the SDK cannot
  // see writes to the default dataset) and again before every result (on the platform it tracks each write).
  const allowed = charging.calculateMaxEventChargeCountWithinLimit(DATASET_ITEM_EVENT);
  let saved = 0;
  const summary = await runSights(input, {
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
  const failed = summary.places.filter((p) => p.error);
  if (failed.length === summary.places.length) {
    await Actor.fail(`No place could be searched: ${failed.map((p) => `${p.place}: ${p.error}`).join("; ")}`);
  } else {
    const note = summary.stoppedByBudget ? " Your maximum cost per run was reached; raise it to get the rest." : "";
    const skipped = failed.length ? ` Skipped ${failed.length} place(s): ${failed.map((p) => p.place).join(", ")}.` : "";
    await Actor.exit(`Saved ${summary.saved} ranked sights for ${summary.places.length - failed.length} place(s).${note}${skipped}`);
  }
} catch (err) {
  if (err instanceof InputError) await Actor.fail(`Input problem: ${err.message}`);
  else {
    log.exception(err, "Run failed");
    await Actor.fail(`Run failed: ${err.message}`);
  }
}

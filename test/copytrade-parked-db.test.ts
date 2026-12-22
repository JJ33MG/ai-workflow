// Jarne, 22 Dec: the memecoin/Hyperliquid copytrader is parked as money manager. While parked, real money must stay off:
// a stale "live on" setting is switched off at start, and an off setting is left alone.
import { describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("parked copytrader keeps real money off", async () => {
  const { getSetting, setSetting } = await import("../src/db.js");
  const { keepLiveOff } = await import("../src/agents/copytrade.js");
  const { isActiveBusiness } = await import("../src/businesses.js");

  it("is parked, and switches a stale live setting off", async () => {
    expect(isActiveBusiness("copy-trade")).toBe(false);
    await setSetting("copytrade.live", { on: true });
    expect(await keepLiveOff()).toBe(true);
    expect((await getSetting<{ on: boolean }>("copytrade.live"))?.on).toBe(false);
    expect(await keepLiveOff()).toBe(false); // already off: nothing to do
  });
});

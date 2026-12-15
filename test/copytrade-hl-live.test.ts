// Real money on Hyperliquid (30 Nov) against a real PostgreSQL with a fake exchange (skipped without TEST_DATABASE_URL).
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("Hyperliquid live", async () => {
  const { db } = await import("../src/db.js");
  const { hlLiveOpen, hlLiveClose, hlRetryCloses, hlPnlEur } = await import("../src/agents/copytradeHl.js");
  const calls: string[] = [];
  let fail = false;
  const exec = {
    account: "0x1",
    equityUsd: async () => 110,
    open: async (coin: string, side: string, usd: number) => { calls.push(`open ${side} ${coin} ${usd.toFixed(2)}`); return { size: "0.001", avgPx: 100, oid: "1" }; },
    close: async (coin: string, side: string, size: string) => { if (fail) throw new Error("netwerk"); calls.push(`close ${side} ${coin} ${size}`); return { avgPx: 90, oid: "2" }; },
  };
  const deps = { eur: async () => 0.9, on: async () => true, dryRun: false };
  const paper = (id: string) => ({ id, handle: "hl 0xab", token: "BTC", side: "short" });

  beforeEach(async () => {
    calls.length = 0;
    fail = false;
    await db.copyHlTrade.deleteMany();
    await db.setting.deleteMany({ where: { key: "copytrade.hlDay" } });
  });

  it("never opens while DRY_RUN is on, even with live switched on (15 Dec review)", async () => {
    expect(await hlLiveOpen(paper("d1"), exec, { ...deps, dryRun: true })).toBe("DRY_RUN");
    expect(await hlLiveOpen(paper("d2"), exec, { eur: deps.eur, on: deps.on })).toBe("DRY_RUN");
    expect(calls).toEqual([]);
  });

  it("opens with the stake from the account in euro, 1x, and closes when the paper trade closes", async () => {
    // $110 × 0.9 = €99 → €10 on the first €50 + €4.90 above = €14.90, sent as dollars
    expect(await hlLiveOpen(paper("h1"), exec, deps)).toBe("gekocht: short BTC €14.90");
    expect(calls).toEqual(["open short BTC 16.56"]);
    expect(await hlLiveClose(["h1"], exec)).toBe(1);
    const t = await db.copyHlTrade.findFirstOrThrow();
    expect(t.status).toBe("closed");
    expect(hlPnlEur(t, t.exitPx!)).toBeCloseTo(1.49); // short from 100 to 90: +10%
  });

  it("does nothing while live is off, and stops at the day limit of 18%", async () => {
    expect(await hlLiveOpen(paper("h2"), exec, { ...deps, on: async () => false })).toBe("live staat uit");
    await db.copyHlTrade.create({ data: { paperPositionId: "old", handle: "x", coin: "ETH", side: "long", stakeEur: 40, size: "1", entryPx: 100, oidIn: "a", eurPerUsd: 0.9, exitPx: 50, status: "closed", closedAt: new Date() } });
    expect(await hlLiveOpen(paper("h3"), exec, deps)).toMatch(/daglimiet/);
    expect(calls).toEqual([]);
  });

  it("keeps a failed close open and tries again later", async () => {
    await hlLiveOpen(paper("h4"), exec, deps);
    fail = true;
    expect(await hlLiveClose(["h4"], exec)).toBe(0);
    expect((await db.copyHlTrade.findFirstOrThrow()).status).toBe("open");
    fail = false;
    await db.copyPosition.create({ data: { id: "h4", strategy: "patterns", userId: "u", handle: "x", token: "BTC", tokenAddress: "BTC", chain: "hyperliquid", side: "short", entryPrice: 100, closedAt: new Date(), exitPrice: 90 } });
    expect(await hlRetryCloses(exec)).toBe(1);
    await db.copyPosition.delete({ where: { id: "h4" } });
  });
});

// Live copy-trade with a fake wallet: no real swap happens in tests.
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("live copy-trade with real money (fake wallet here)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const live = await import("../src/agents/copytradeLive.js");

  const calls: string[] = [];
  let solEur = 10; // wallet value in EUR
  const exec = {
    address: "Wallet111",
    walletEur: async () => solEur,
    buy: async (mint: string, eur: number) => { calls.push(`buy ${mint} ${eur}`); solEur -= eur; return { tx: "txin", solIn: "10000000", tokens: "5000" }; },
    sell: async (mint: string) => { calls.push(`sell ${mint}`); solEur += 3; return { tx: "txout", solOut: "15000000" }; },
    solToEur: (lamports: string) => (Number(lamports) / 1e9) * 200,
  };
  const pos = (id: string, mint = "Mint1") => ({ id, strategy: "smart", handle: "heat", token: "PONS", tokenAddress: mint, chain: "solana" });

  beforeEach(async () => {
    calls.length = 0;
    solEur = 10;
    await db.copyLiveTrade.deleteMany();
    await db.setting.deleteMany({ where: { key: "copytrade.liveDay" } });
    await setSetting("copytrade.live", { on: true });
  });

  it("never buys while DRY_RUN is on, even with live switched on (15 Dec review)", async () => {
    expect(await live.liveOpen(pos("dry1"), exec, true)).toBe("DRY_RUN");
    expect(await live.liveOpen(pos("dry2"), exec)).toBe("DRY_RUN"); // the default follows the config, which is DRY_RUN in tests
    expect(calls).toEqual([]);
    expect(await db.copyLiveTrade.count()).toBe(0);
  });

  it("buys €2 when live is on and closes the same trade when the paper position closes", async () => {
    expect(await live.liveOpen(pos("p1"), exec, false)).toMatch(/gekocht/);
    expect(calls).toEqual(["buy Mint1 2"]);
    await live.liveClose(["p1"], exec);
    expect(calls).toEqual(["buy Mint1 2", "sell Mint1"]);
    const t = await db.copyLiveTrade.findFirstOrThrow();
    expect(t).toMatchObject({ status: "closed", txIn: "txin", txOut: "txout", solIn: "10000000", solOut: "15000000" });
  });

  it("never buys when live is off, on another chain, or the wallet would drop under the floor", async () => {
    await setSetting("copytrade.live", { on: false });
    expect(await live.liveOpen(pos("p1"), exec, false)).toBe("live staat uit");
    await setSetting("copytrade.live", { on: true });
    expect(await live.liveOpen({ ...pos("p2"), chain: "base" }, exec, false)).toBe("alleen Solana");
    solEur = 6;
    expect(await live.liveOpen(pos("p3"), exec, false)).toMatch(/wallet onder/);
    expect(calls).toEqual([]);
  });

  it("stops at 4 open trades and after €4 loss in a day", async () => {
    for (const i of [1, 2, 3, 4]) await live.liveOpen(pos(`p${i}`, `M${i}`), { ...exec, walletEur: async () => 50 }, false);
    expect(await live.liveOpen(pos("p5", "M5"), { ...exec, walletEur: async () => 50 }, false)).toBe("al 4 open trades");
    await db.copyLiveTrade.deleteMany();
    await db.copyLiveTrade.create({ data: { paperPositionId: "x", handle: "h", token: "T", mint: "M", stakeEur: 10, solIn: "100000000", tokens: "1", txIn: "a", solOut: "10000000", txOut: "b", status: "closed", closedAt: new Date() } });
    // spent 0.1 SOL (€20), got 0.01 back (€2): €18 lost today, over 18% of the €50 the wallet started the day with
    expect(await live.liveOpen(pos("p6"), { ...exec, walletEur: async () => 50 }, false)).toBe("daglimiet van €9 verlies bereikt");
  });

  it("a sell that fails is tried again at once with more slippage: 3%, then 6%, then 12% (30 Nov)", async () => {
    await live.liveOpen(pos("p1"), exec, false);
    const tried: number[] = [];
    const flaky = { ...exec, sell: async (mint: string, bps?: number) => { tried.push(bps ?? 0); if (tried.length < 3) throw new Error("slippage"); return exec.sell(mint); } };
    expect(await live.liveClose(["p1"], flaky)).toBe(1);
    expect(tried).toEqual([300, 600, 1200]);
    expect((await db.copyLiveTrade.findFirstOrThrow()).status).toBe("closed");
  });

  it("keeps an unsold trade open with the reason when even 12% does not work", async () => {
    await live.liveOpen(pos("p1"), exec, false);
    const stuck = { ...exec, sell: async () => { throw new Error("geen route"); } };
    expect(await live.liveClose(["p1"], stuck)).toBe(0);
    expect(await db.copyLiveTrade.findFirstOrThrow()).toMatchObject({ status: "open", note: expect.stringMatching(/12%.*geen route/) });
  });

  it("the stop command turns live off at once", async () => {
    expect(await live.stopLive()).toMatch(/gestopt/);
    expect(await live.liveOpen(pos("p1"), exec, false)).toBe("live staat uit");
  });

  it("records a failed buy without crashing and without a position", async () => {
    const bad = { ...exec, buy: async () => { throw new Error("Jupiter gaf geen route: No route"); } };
    expect(await live.liveOpen(pos("p1"), bad, false)).toMatch(/mislukt: Jupiter gaf geen route/);
    expect(await db.copyLiveTrade.count({ where: { status: "open" } })).toBe(0);
  });
});

describe.skipIf(!process.env.TEST_DATABASE_URL)("noodknop in Telegram", () => {
  it("/stoptrading turns live off at once", async () => {
    const { setSetting, getSetting } = await import("../src/db.js");
    const { handleCommand } = await import("../src/commands.js");
    await setSetting("copytrade.live", { on: true });
    expect(await handleCommand("stoptrading", [])).toMatch(/gestopt/);
    expect((await getSetting<{ on: boolean }>("copytrade.live"))?.on).toBe(false);
  });
});

describe.skipIf(!process.env.TEST_DATABASE_URL)("geld terugstorten", () => {
  it("/terugstorten asks for approval first and refuses a wrong address", async () => {
    const { db } = await import("../src/db.js");
    const { handleCommand } = await import("../src/commands.js");
    expect(await handleCommand("terugstorten", ["niet-een-adres"])).toMatch(/geen geldig Solana-adres/);
    await db.approval.deleteMany({ where: { kind: "copytrade_withdraw" } });
    expect(await handleCommand("terugstorten", ["So11111111111111111111111111111111111111112"])).toMatch(/keur het terugstorten goed/);
    const a = await db.approval.findFirstOrThrow({ where: { kind: "copytrade_withdraw" } });
    expect(a.status).toBe("pending");
    expect(a.payload).toEqual({ to: "So11111111111111111111111111111111111111112" });
  });
});


describe.skipIf(!process.env.TEST_DATABASE_URL)("fast check every 20 seconds", () => {
  it("sells the live trade as soon as take-profit is hit", async () => {
    const { db } = await import("../src/db.js");
    const { fastLiveCheck } = await import("../src/agents/copytrade.js");
    await db.copyLiveTrade.deleteMany();
    const paper = await db.copyPosition.create({ data: { strategy: "smart", userId: "u", handle: "h", token: "PONS", tokenAddress: "MintFast", chain: "solana", entryPrice: 1.03 } });
    await db.copyLiveTrade.create({ data: { paperPositionId: paper.id, handle: "h", token: "PONS", mint: "MintFast", stakeEur: 2, solIn: "10000000", tokens: "5", txIn: "t" } });
    const sold: string[] = [];
    const exec = { address: "W", walletEur: async () => 10, buy: async () => ({ tx: "", solIn: "0", tokens: "0" }),
      sell: async (m: string) => { sold.push(m); return { tx: "tx2", solOut: "14000000" }; }, solToEur: (l: string) => Number(l) / 1e9 * 200 };
    const r = await fastLiveCheck({ prices: async () => new Map([["mintfast", { priceUsd: 1.45, liquidityUsd: 1e6 }]]), live: exec });
    expect(r).toMatchObject({ checked: 1, closed: 1, sold: 1 });
    expect(sold).toEqual(["MintFast"]);
    expect((await db.copyPosition.findUniqueOrThrow({ where: { id: paper.id } })).exitReason).toBe("winst genomen (+40%)");
    await db.copyPosition.delete({ where: { id: paper.id } });
  });
});

describe.skipIf(!url)("the wallet key, encrypted (30 Nov)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const live = await import("../src/agents/copytradeLive.js");
  const { Keypair } = await import("@solana/web3.js");
  const bs58 = (await import("bs58")).default;

  it("encrypts the stored key once the Railway key is set, and the wallet address stays the same", async () => {
    const kp = Keypair.generate();
    await setSetting("copytrade.walletSecret", bs58.encode(kp.secretKey));
    delete process.env.COPYTRADE_SECRET_KEY;
    expect((await live.realExec())!.address).toBe(kp.publicKey.toBase58());
    expect(await live.walletKeyStatus()).toMatch(/COPYTRADE_SECRET_KEY/); // the Brain says it is missing
    process.env.COPYTRADE_SECRET_KEY = "a long random phrase only Railway knows 1234";
    expect((await live.realExec())!.address).toBe(kp.publicKey.toBase58());
    const stored = await getSetting<unknown>("copytrade.walletSecret");
    expect(typeof stored).toBe("object");
    expect(JSON.stringify(stored)).not.toContain(bs58.encode(kp.secretKey));
    expect((await live.realExec())!.address).toBe(kp.publicKey.toBase58());
    expect(await live.walletKeyStatus()).toBe("versleuteld");
    delete process.env.COPYTRADE_SECRET_KEY;
    await db.setting.deleteMany({ where: { key: "copytrade.walletSecret" } });
  });
});

// The paper portfolio of €100 and its helpers (Jarne, 12 Dec): stake by confidence within the limits, real costs, the
// ways of selling (live and on past candles, chosen out-of-sample), the safety check per coin, the run-up and the good
// wallets as features, Jupiter's quote and GeckoTerminal's candles. Pure: every network call is a mock.
import { describe, expect, it, vi } from "vitest";
import { DEAD_RET, LIMITS_TEXT, LIQ_FLOOR_USD, PAPER, SCAM_RE, dailyMessage, paperGate, scamExit, sellPart, sideCost, stakeFor, takesSlot, valuation, type PaperPos } from "../src/lib/paperPortfolio.js";
import { MIN_RULE_TRADES, RULE_PARAMS, chooseRule, netReturn, planPaperExit, simulatePaperExit, type RuleRow } from "../src/lib/paperExits.js";
import { confirmFeature, goodBuyers, neverEnter, parseGoPlus, parseRugFull, runUpFeatures, safetyFeatures, type SafetyReport } from "../src/lib/tokenSafety.js";
import { parseQuote, quoteRoundTrip } from "../src/integrations/jupiter.js";
import { parseOhlcv, parsePools, tokenCandles } from "../src/integrations/geckoterminal.js";
import { checkToken, clearSafetyCache } from "../src/integrations/tokenSafety.js";
import { valueLabel } from "../src/lib/copytradePatterns.js";
import { lessonLabel } from "../src/lib/lessons.js";
import { COST, HL_COST } from "../src/lib/copytrade.js";

const H = 3600_000;
const json = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body }) as Response;

describe("stake, limits and costs", () => {
  it("stakes €2 at score 60 up to €5, never more than 5% of the equity, nothing under €1", () => {
    expect(stakeFor(60, 100)).toBe(2);
    expect(stakeFor(75, 100)).toBe(3.5);
    expect(stakeFor(99, 100)).toBe(5);
    expect(stakeFor(99, 60)).toBe(3);
    expect(stakeFor(60, 15)).toBe(0);
  });
  it("refuses a 6th position, a day past −€10, a coin already held, and too little cash", () => {
    const ok = { open: 4, dayResultEur: -9.99, cashEur: 50, stakeEur: 3, already: false };
    expect(paperGate(ok)).toBeNull();
    expect(paperGate({ ...ok, open: 5 })).toMatch(/5 posities/);
    expect(paperGate({ ...ok, dayResultEur: -10 })).toMatch(/daglimiet/);
    expect(paperGate({ ...ok, already: true })).toBe("zit er al in");
    expect(paperGate({ ...ok, cashEur: 2 })).toMatch(/cash/);
    expect(paperGate({ ...ok, stakeEur: 0 })).toMatch(/minstens €1/);
    // A warning on X in the last 24 hours: never bought (before any other limit but "already in").
    expect(paperGate({ ...ok, xWarning: "dev sold" })).toBe("waarschuwing op X in de laatste 24 uur: dev sold");
    expect(paperGate({ ...ok, xWarning: null })).toBeNull();
    expect(valueLabel("xwaarschuwing=ja")).toBe("waarschuwing op X (24 u ervoor)");
  });
  it("costs: Hyperliquid 0.1%, Solana half Jupiter's round trip plus 1%, else 3% each way", () => {
    expect(sideCost("hyperliquid")).toEqual({ cost: HL_COST, basis: "hyperliquid" });
    expect(sideCost("solana", { roundTrip: 0.02, buyImpact: 0.004, sellImpact: 0.005, route: ["Raydium"] }).cost).toBeCloseTo(0.02, 9);
    expect(sideCost("solana", null)).toEqual({ cost: COST, basis: "vast" });
    expect(sideCost("base")).toEqual({ cost: COST, basis: "vast" });
  });
  it("values cash and open positions, with a half sold at a profit", () => {
    const pos = (o: Partial<PaperPos>): PaperPos => ({ side: "long", stakeEur: 4, entryPx: 1, cost: 0.03, soldShare: 0, realizedEur: 0, lastPx: 1, closedAt: null, pnlEur: null, openedAt: new Date(0), ...o });
    const half = sellPart(pos({}), 0.5, 2);
    expect(half.pnlEur).toBeCloseTo(2 * ((2 * 0.97) / 1.03 - 1), 9);
    const v = valuation([
      pos({ closedAt: new Date(1), pnlEur: -1 }),
      pos({ soldShare: 0.5, realizedEur: half.pnlEur, lastPx: 2 }),
    ]);
    // 100 − 1 (closed) − 4 (open stake) + 2 + profit of the half sold; the other half worth 2 × its return.
    expect(Math.abs(v.cashEur - (100 - 1 - 4 + 2 + half.pnlEur))).toBeLessThanOrEqual(0.0051);
    expect(Math.abs(v.openEur - 2 * (1 + ((2 * 0.97) / 1.03 - 1)))).toBeLessThanOrEqual(0.0051);
    expect(Math.abs(v.equityEur - (v.cashEur + v.openEur))).toBeLessThanOrEqual(0.011);
    expect(v.openCount).toBe(1);
  });
  it("writes one short Dutch message with value, today, open, best and worst, and BTC", () => {
    const text = dailyMessage({ day: "2026-12-13", startDay: "2026-12-12", equityEur: 101.5, dayResultEur: 1.25, btcSinceStart: 0.004, btcToday: -0.01, opened: 3,
      closed: [{ label: "WIF", pnlEur: 1.4, exitReason: "trader verkocht" }, { label: "PEPE", pnlEur: -0.35, exitReason: "max 7 dagen" }],
      open: [{ label: "BONK", stakeEur: 3, pct: 0.12 }], stoppedToday: false });
    expect(text).toContain("Waarde: €101,50 (+1,5% sinds de start; BTC +0,4%)");
    expect(text).toContain("Vandaag: +€1,25, 3 gekocht, 2 verkocht; BTC vandaag −1,0%");
    expect(text).toContain("Open (1): BONK €3,00 +12,0%");
    expect(text).toContain("Beste: WIF +€1,40 · slechtste: PEPE −€0,35");
    expect(text.split("\n").length).toBeLessThanOrEqual(7);
    expect(text).not.toMatch(/undefined|NaN/);
    expect(LIMITS_TEXT.join(" ")).toContain(`hoogstens ${PAPER.maxOpen} posities`.replace("hoogstens", "Hoogstens"));
  });
});

describe("ways of selling", () => {
  const p = RULE_PARAMS.chain;
  const s = { side: "long", entry: 1, openedAt: new Date(0) };
  it("ladder: half at +100%, the rest when the trader sells", () => {
    expect(planPaperExit("ladder", p, s, 2.05, new Date(H), false).action).toBe("half");
    expect(planPaperExit("ladder", p, { ...s, soldShare: 0.5 }, 2.5, new Date(H), false).action).toBe("none");
    expect(planPaperExit("ladder", p, { ...s, soldShare: 0.5 }, 1.5, new Date(H), true)).toMatchObject({ action: "close", reason: "trader verkocht" });
  });
  it("trailing stop: 30% under the best price, ignoring the trader", () => {
    expect(planPaperExit("trail", p, { ...s, best: 3 }, 2.2, new Date(H), true).action).toBe("none");
    expect(planPaperExit("trail", p, { ...s, best: 3 }, 2.05, new Date(H), false).action).toBe("close");
    expect(planPaperExit("trail", p, { ...s, best: 3 }, 3.5, new Date(H), false).best).toBe(3.5);
  });
  it("time stop after 24 hours, and every way stops after 7 days", () => {
    expect(planPaperExit("time24", p, s, 1, new Date(23 * H), false).action).toBe("none");
    expect(planPaperExit("time24", p, s, 1, new Date(24 * H), false).reason).toBe("24 uur verstreken");
    expect(planPaperExit("trail", p, s, 1, new Date(7 * 24 * H), false).reason).toBe("max 7 dagen");
    expect(planPaperExit("follow", p, s, 5, new Date(H), false).action).toBe("none");
  });
  const candles = (closes: number[], wick = 0) => closes.map((c, i) => ({ t: (i + 1) * H, o: c, h: c * (1 + wick), l: c * (1 - wick), c }));
  const trade = { side: "long", entry: 1, openedAt: new Date(0), traderAt: new Date(10 * H), traderPx: 0.8 };
  it("replays past trades after costs: the ladder keeps half of a spike the trader gave back", () => {
    const c = candles([1.2, 2.2, 1.5, 1.0, 0.9, 0.85, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8]);
    expect(simulatePaperExit("follow", p, trade, c, COST)).toBeCloseTo(netReturn("long", 1, 0.8, COST), 9);
    expect(simulatePaperExit("ladder", p, trade, c, COST)).toBeCloseTo(0.5 * netReturn("long", 1, 2, COST) + 0.5 * netReturn("long", 1, 0.8, COST), 9);
    // Trailing stop: best 2.2, stop at 1.54; the 1.5 candle opens under it and sells at its open.
    expect(simulatePaperExit("trail", p, trade, c, COST)).toBeCloseTo(netReturn("long", 1, 1.5, COST), 9);
    expect(simulatePaperExit("time24", p, trade, c, COST)).toBeCloseTo(netReturn("long", 1, 0.8, COST), 9);
    expect(simulatePaperExit("follow", p, trade, [], COST)).toBeNull();
  });
  const rows = (n: number, f: (i: number) => Partial<RuleRow>): RuleRow[] =>
    Array.from({ length: n }, (_, i) => ({ at: new Date(i * H), follow: -0.05, ladder: null, ladder_trail: null, trail: null, time24: null, ...f(i) }));
  it("keeps a way only when it beats the trader's sell on the newest third it was not chosen on", () => {
    const good = chooseRule(rows(60, () => ({ trail: 0.02, ladder: 0.0 })));
    expect(good).toMatchObject({ plan: "trail", picked: "trail", confirmed: true });
    const fades = chooseRule(rows(60, (i) => ({ trail: i < 40 ? 0.05 : -0.2 })));
    expect(fades).toMatchObject({ plan: "follow", picked: "trail", confirmed: false });
    expect(fades.note).toMatch(/niet beter op de nieuwste/);
    const few = chooseRule(rows(MIN_RULE_TRADES - 1, () => ({ trail: 0.5 })));
    expect(few.plan).toBe("follow");
    expect(few.note).toMatch(/te weinig/);
  });
});

describe("safety check per coin", () => {
  const goplus = {
    code: 1,
    result: {
      "0xabc": {
        is_honeypot: "0", cannot_sell_all: "0", is_mintable: "1", owner_change_balance: "0", hidden_owner: "0", buy_tax: "0.02", sell_tax: "0.15", holder_count: "850",
        dex: [{ pair: "0xpool" }],
        holders: [{ address: "0xpool", percent: "0.5" }, { address: "0x000000000000000000000000000000000000dead", percent: "0.2" }, { address: "0xw1", percent: "0.3" }, { address: "0xw2", percent: "0.25" }],
        lp_holders: [{ address: "0x000000000000000000000000000000000000dead", percent: "0.95", is_locked: "0" }, { address: "0xl", percent: "0.05", is_locked: "0" }],
      },
    },
  };
  it("reads GoPlus: taxes, holders, top-10 without the pool and burned tokens, LP burned", () => {
    const r = parseGoPlus(goplus, "0xABC")!;
    expect(r).toMatchObject({ source: "goplus", honeypot: false, mintable: true, ownerCanChange: false, buyTax: 0.02, sellTax: 0.15, holders: 850 });
    expect(r.top10).toBeCloseTo(0.55, 9);
    expect(r.lpLocked).toBeCloseTo(0.95, 9);
    expect(neverEnter(r, "base")).toBe("verkooptaks 15%");
    expect(safetyFeatures(r, "base")).toEqual({ veilig: "gevaar", top10: "30-60%", lp: "vast", houders: "100-1000", taks: "hoog" });
    expect(parseGoPlus({ code: 1, result: {} }, "0x1")).toBeNull();
  });
  const rug = {
    mint: "M1", mintAuthority: "Auth", freezeAuthority: null, totalHolders: 4200, score_normalised: 40,
    knownAccounts: { POOL: { type: "AMM", name: "Raydium" } },
    topHolders: [{ address: "POOL", owner: "POOL", pct: 60 }, ...Array.from({ length: 11 }, (_, i) => ({ address: `H${i}`, owner: `O${i}`, pct: 9 }))],
    markets: [{ lp: { lpLockedPct: 100 } }],
    risks: [{ name: "Mint Authority still enabled", level: "danger" }, { name: "Low liquidity", level: "warn" }],
  };
  it("reads RugCheck: mint authority, top-10 without the pool, LP locked; blocks an active mint and a top-10 above 80%", () => {
    const r = parseRugFull(rug)!;
    expect(r).toMatchObject({ source: "rugcheck", mintable: true, freezable: false, holders: 4200, lpLocked: 1, dangers: ["Mint Authority still enabled"] });
    expect(r.top10).toBeCloseTo(0.9, 9);
    expect(neverEnter(r, "solana")).toBe("mint-autoriteit staat nog aan, top-10 houders hebben 90%");
    const clean = parseRugFull({ ...rug, mintAuthority: null, risks: [], topHolders: [{ address: "H", pct: 12 }] })!;
    expect(neverEnter(clean, "solana")).toBeNull();
    expect(safetyFeatures(clean, "solana")).toMatchObject({ veilig: "schoon", top10: "<30%", lp: "vast", houders: "1000+" });
    expect(neverEnter(null, "solana")).toBeNull();
    expect(safetyFeatures(null, "solana")).toEqual({});
  });
  it("a honeypot or an owner who can change balances is never entered", () => {
    const base: SafetyReport = { source: "goplus", honeypot: true, mintable: false, freezable: null, ownerCanChange: true, buyTax: 0, sellTax: 0, holders: 10, top10: 0.1, lpLocked: null, dangers: [] };
    expect(neverEnter(base, "eth")).toBe("honeypot (verkopen kan niet), eigenaar kan saldi wijzigen");
  });
  it("calls GoPlus for EVM and RugCheck for Solana, only with a fetch passed in during tests, and caches answers", async () => {
    clearSafetyCache();
    expect(await checkToken("solana", "M1")).toBeNull();
    const f = vi.fn(async (url: string) => json(url.includes("rugcheck") ? rug : goplus));
    expect((await checkToken("solana", "M1", f as unknown as typeof fetch))?.source).toBe("rugcheck");
    expect((await checkToken("base", "0xabc", f as unknown as typeof fetch))?.source).toBe("goplus");
    await checkToken("solana", "M1", f as unknown as typeof fetch);
    expect(f).toHaveBeenCalledTimes(2);
    expect(String(f.mock.calls[1][0])).toBe("https://api.gopluslabs.io/api/v1/token_security/8453?contract_addresses=0xabc");
    expect(await checkToken("monad", "0x1", f as unknown as typeof fetch)).toBeNull();
    const down = vi.fn(async () => { throw new Error("offline"); });
    expect(await checkToken("solana", "M2", down as unknown as typeof fetch)).toBeNull();
  });
});

describe("late entry and confirmation", () => {
  it("buckets the run-up of the hour and the 6 hours before our entry", () => {
    expect(runUpFeatures(-3, 10)).toEqual({ voorloop: "gedaald", voorloop6u: "<50%" });
    expect(runUpFeatures(150, 250)).toEqual({ voorloop: "100%+", voorloop6u: "200%+" });
    expect(runUpFeatures(undefined, null)).toEqual({});
  });
  it("counts the good wallets that bought the coin within 30 minutes, this buy included", () => {
    const at = new Date(60 * 60_000);
    const good = new Set(["w1", "w2", "w3"]);
    const buys = [{ userId: "w1", receivedAt: new Date(40 * 60_000) }, { userId: "w2", receivedAt: new Date(20 * 60_000) }, { userId: "x", receivedAt: new Date(50 * 60_000) }, { userId: "w1", receivedAt: new Date(55 * 60_000) }];
    expect(goodBuyers(buys, { userId: "w3", at }, good)).toBe(2);
    expect(goodBuyers(buys, { userId: "x", at }, good)).toBe(1);
    expect(confirmFeature(0)).toEqual({ goedekopers: "0" });
    expect(confirmFeature(3)).toEqual({ goedekopers: "2+" });
  });
  it("gives the new features Dutch labels in the model's reasons and the lessons", () => {
    expect(valueLabel("veilig=schoon")).toBe("veiligheidscheck schoon");
    expect(lessonLabel("goedekopers=2+&voorloop=100%+")).toBe("2 of meer goede wallets kochten binnen 30 min + meer dan verdubbeld het uur vóór ons");
  });
});

describe("Jupiter quote and GeckoTerminal candles", () => {
  it("asks for a buy and the sell straight after, and reports the round trip, impact and route", async () => {
    expect(parseQuote({ inAmount: "0", outAmount: "1" })).toBeNull();
    const f = vi.fn(async (url: string) => (url.includes(`inputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`)
      ? json({ inAmount: "4000000", outAmount: "123456789", priceImpactPct: "0.004", routePlan: [{ swapInfo: { label: "Raydium CLMM" } }] })
      : json({ inAmount: "123456789", outAmount: "3900000", priceImpactPct: "0.006", routePlan: [{ swapInfo: { label: "Meteora" } }] })));
    const r = await quoteRoundTrip("MINT", 4, f as unknown as typeof fetch);
    expect(r).toMatchObject({ buyImpact: 0.004, sellImpact: 0.006, route: ["Raydium CLMM"], usd: 4 });
    expect(r!.roundTrip).toBeCloseTo(0.025, 9);
    expect(String(f.mock.calls[1][0])).toContain("inputMint=MINT&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=123456789");
    expect(await quoteRoundTrip("MINT", 4)).toBeNull();
    expect(await quoteRoundTrip("MINT", 4, (async () => json({}, 400)) as unknown as typeof fetch)).toBeNull();
  });
  it("finds the coin's top pool and reads its hourly candles oldest first", async () => {
    expect(parsePools({ data: [{ attributes: { address: "P1" } }] })).toBe("P1");
    expect(parseOhlcv({ data: { attributes: { ohlcv_list: [[7200, 2, 3, 1, 2.5, 10], [3600, 1, 2, 0.5, 1.5, 5], [0, "x"]] } } }).map((c) => c.t)).toEqual([3600_000, 7200_000]);
    const f = vi.fn(async (url: string) => (url.includes("/pools?") ? json({ data: [{ attributes: { address: "P1" } }] }) : json({ data: { attributes: { ohlcv_list: [[7200, 2, 3, 1, 2.5, 10], [3600, 1, 2, 0.5, 1.5, 5]] } } })));
    const c = await tokenCandles("solana", "TOK", new Date(3600_000), new Date(7200_000), f as unknown as typeof fetch);
    expect(c).toHaveLength(2);
    expect(String(f.mock.calls[1][0])).toContain("/networks/solana/pools/P1/ohlcv/hour?");
    expect(await tokenCandles("monad", "TOK", new Date(0), new Date(1), f as unknown as typeof fetch)).toEqual([]);
  });
});

// 21 Dec (Jarne, after BROK): a credible scam call sells, a lone one on a position that holds does not; dead positions
// free their slot; the limits text says so.
describe("scam exit and dead positions (21 Dec)", () => {
  const x = (reason: string, url: string | null = "https://x.com/a/status/1") => ({ reason, url, source: "x" as const });
  it("sells on a scam call the price confirms, two sources, or our own confirmed research; not on a lone call while the price holds", () => {
    expect(scamExit({ warnings: [x("Another scam by @dev. $BROK")], ret: -0.91, chain: "solana" })).toBe("scambewijs: Another scam by @dev. $BROK (koers bevestigt (-91%))");
    expect(scamExit({ warnings: [x("Another scam by @dev. $BROK")], ret: 0.05, chain: "solana" })).toBeNull();
    expect(scamExit({ warnings: [x("rug pull incoming", "u1"), x("dev drained the LP", "u2")], ret: 0.1, chain: "solana" })).toMatch(/\(2 bronnen\)$/);
    expect(scamExit({ warnings: [{ reason: "team drained the treasury", url: null, source: "onderzoek" }], ret: 0, chain: "solana" })).toMatch(/bevestigd door eigen onderzoek/);
    // "dump" talk is no scam call.
    expect(scamExit({ warnings: [x("big holders dumping")], ret: -0.5, chain: "solana" })).toBeNull();
    expect(SCAM_RE.test("Another scam by @tetsuoai . $Brok up ya asssss")).toBe(true);
  });
  it("sells when an on-chain pool is nearly empty, but not on unknown liquidity or on Hyperliquid", () => {
    expect(scamExit({ warnings: [], ret: 0, liquidityUsd: 300, chain: "solana" })).toBe("liquiditeit ingestort: nog $300 in de pool");
    expect(scamExit({ warnings: [], ret: 0, liquidityUsd: 0, chain: "solana" })).toBeNull();
    expect(scamExit({ warnings: [], ret: 0, liquidityUsd: null, chain: "solana" })).toBeNull();
    expect(scamExit({ warnings: [], ret: 0, liquidityUsd: 300, chain: "hyperliquid" })).toBeNull();
    expect(scamExit({ warnings: [], ret: 0, liquidityUsd: LIQ_FLOOR_USD * 50, chain: "solana" })).toBeNull();
  });
  it("a dead position (−80% or worse) takes no slot; the gate says why an entry is refused on scam evidence", () => {
    expect(takesSlot(-0.79)).toBe(true);
    expect(takesSlot(DEAD_RET)).toBe(false);
    expect(takesSlot(null)).toBe(true);
    expect(paperGate({ open: 0, dayResultEur: 0, cashEur: 50, stakeEur: 5, already: false, scam: "scam-/rugmelding op X in de laatste 7 dagen: rug" })).toBe("scam-/rugmelding op X in de laatste 7 dagen: rug");
    expect(LIMITS_TEXT.join(" ")).toMatch(/Verkopen bij geloofwaardig scambewijs/);
    expect(LIMITS_TEXT.join(" ")).toMatch(/dode posities blokkeren geen nieuwe trades/);
    expect(LIMITS_TEXT.join(" ")).not.toMatch(/nooit gedwongen verkocht/);
  });
});

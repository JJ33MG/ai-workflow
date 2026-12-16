// The learning trader's own research and mini-brain (Jarne, 16 Dec) against a real PostgreSQL (skipped without
// TEST_DATABASE_URL): the €1 cap holds, only findings two independent sites confirm become a feature, a lesson or an
// Overleg share, one question per hour, one new method a day judged after 7 days on unseen signals, and the faster free
// sources skip unchanged lists and rest after a 429. The web search is faked; nothing leaves the machine.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const DAY = 86_400_000;

describe.skipIf(!url)("learning trader research and methods", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const research = await import("../src/agents/learnerResearch.js");
  const methods = await import("../src/agents/learnerMethods.js");
  const sources = await import("../src/agents/learnerSources.js");
  const { recordCost } = await import("../src/lib/budget.js");
  const { SCHEDULE } = await import("../src/scheduler.js");
  const reset = async () => {
    await db.marketSignal.deleteMany();
    await db.journalEntry.deleteMany();
    await db.paperTrade.deleteMany();
    await db.lesson.deleteMany();
    await db.councilMessage.deleteMany({ where: { thread: { participants: { has: "learner" } } } });
    await db.councilThread.deleteMany({ where: { participants: { has: "learner" } } });
    await db.cost.deleteMany({ where: { agentId: "learner" } });
    await db.setting.deleteMany({ where: { key: { startsWith: "learner." } } });
    await db.log.deleteMany({ where: { agentId: "learner" } });
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  // 10:05 in Prague.
  const now = new Date("2026-12-16T09:05:00Z");
  const answer = (findings: object[]) => "Notes.\n```json\n" + JSON.stringify({ findings }) + "\n```";
  /** A fake web search that records its cost like askResearch does (EUR, for easy sums). */
  const fakeAsk = (text: string, urls: string[], costCents = 4) => vi.fn(async (o: { purpose: string }) => {
    await recordCost({ agentId: "learner", category: "claude_api", amountCents: costCents, currency: "EUR", note: o.purpose, occurredAt: now });
    return { text, sources: urls.map((u) => ({ url: u, title: u })) };
  });

  it("asks one question an hour, keeps two-source findings as confirmed and single-source ones as onbevestigd", async () => {
    await db.paperTrade.create({ data: { journalId: "j1", label: "PEPE2", symbol: "PEPE2", chain: "hyperliquid", source: "learner", stakeEur: 20, entryPx: 1, cost: 0.001, costBasis: "hyperliquid", score: 80, reason: "test", features: {}, exitRule: "trader", openedAt: new Date(now.getTime() - 3600_000) } });
    const ask = fakeAsk(answer([
      { claim: "PEPE2 deployer sold 40% of supply", coin: "PEPE2", type: "warning", urls: ["https://www.coindesk.com/a", "https://www.theblock.co/b"], testableAs: "xwaarschuwing=ja:lose" },
      { claim: "PEPE2 listed on a big exchange soon", coin: "PEPE2", type: "positive", urls: ["https://rumors.example.com/x", "https://invented.example.org/y"], testableAs: "xwaarschuwing=nee:win" },
    ]), ["https://www.coindesk.com/a", "https://www.theblock.co/b", "https://rumors.example.com/x"]);
    const r = await research.runResearch({ now, ask });
    expect(r).toMatchObject({ status: "ok", focus: "positie", confirmed: 1, unconfirmed: 1, proposed: 1 });
    const rows = await db.marketSignal.findMany({ where: { kind: { startsWith: "research_" } }, orderBy: { kind: "asc" } });
    expect(rows.map((x) => x.kind)).toEqual(["research_confirmed", "research_unconfirmed"]);
    expect((rows[0].value as { sources: string[] }).sources).toEqual(["https://www.coindesk.com/a", "https://www.theblock.co/b"]);
    expect(rows[0].coins).toEqual(["PEPE2"]);
    // Only the confirmed finding becomes a candidate lesson; the unconfirmed one never does.
    const lessons = await db.lesson.findMany();
    expect(lessons.map((l) => [l.key, l.origin, l.direction])).toEqual([["xwaarschuwing=ja", "onderzoek", "lose"]]);
    // ... and a feature at entry, only after it was known.
    expect(await sources.outsideAt({ symbol: "PEPE2", chain: "hyperliquid" }, new Date(now.getTime() + 60_000))).toMatchObject({ onderzoek: "waarschuwing" });
    expect((await sources.outsideAt({ symbol: "PEPE2", chain: "hyperliquid" }, new Date(now.getTime() - 60_000))).onderzoek).toBeUndefined();
    // Shared with the colleagues in Overleg.
    const share = await db.councilThread.findFirst({ where: { dedupeKey: { startsWith: "research:learner:" } } });
    expect(share?.topic).toContain("PEPE2 deployer sold");
    // The same hour again: nothing asked.
    expect((await research.runResearch({ now: new Date(now.getTime() + 20 * 60_000), ask })).status).toBe("done_this_hour");
    expect(ask).toHaveBeenCalledTimes(1);
    // At night: not due.
    expect((await research.runResearch({ now: new Date("2026-12-16T02:00:00Z"), ask })).status).toBe("not_due");
    // The dashboard: spend today and the findings with their sources.
    const v = await research.researchView(new Date(now.getTime() + 60_000));
    expect(v).toMatchObject({ spentTodayCents: 4, questionsToday: 1, last24h: { confirmed: 1, unconfirmed: 1 } });
    expect(v.findings.find((f) => !f.confirmed)?.sources).toEqual(["https://rumors.example.com/x"]);
  });

  it("never goes over its own daily cap: a question runs only when it surely still fits", async () => {
    await recordCost({ agentId: "learner", category: "claude_api", amountCents: 93, currency: "EUR", note: "learner_research: bronnen", occurredAt: new Date(now.getTime() - 3600_000) });
    const ask = fakeAsk(answer([]), []);
    const r = await research.runResearch({ now, ask });
    expect(r.status).toBe("cap");
    expect(ask).not.toHaveBeenCalled();
    // Lower spend, but the most expensive recent question (60 c) is the reserve: 60 + 60 does not fit in 100.
    await db.cost.updateMany({ where: { agentId: "learner" }, data: { amountCents: 60 } });
    expect((await research.runResearch({ now, ask })).status).toBe("cap");
    // A cap of 0 turns it off entirely.
    await db.cost.deleteMany({ where: { agentId: "learner" } });
    await db.setting.create({ data: { key: "learner.research", value: { capCents: 0 } } });
    expect((await research.runResearch({ now, ask })).status).toBe("cap");
    expect(ask).not.toHaveBeenCalled();
  });

  it("starts one new method a day and judges it after 7 days on signals it had not seen", async () => {
    // A confirmed finding that maps to a feature: research goes first.
    await db.marketSignal.create({ data: { uid: "research:x:0", source: "claude-web", kind: "research_confirmed", coins: [], at: now, knownAt: now,
      value: { claim: "Coins with negative news dump", type: "warning", confirmed: true, sources: ["https://a.com/1", "https://b.org/2"], testableAs: "nieuwstoon=negatief:lose" } } });
    const r = await methods.runMethods({ now });
    expect(r.started).toMatchObject({ key: "nieuwstoon=negatief", mode: "skip_when", origin: "onderzoek", status: "running" });
    // Same day again: no second method.
    expect((await methods.runMethods({ now: new Date(now.getTime() + 3600_000) })).started).toBeNull();
    // Signals during the trial: entries with negative news lose, the rest win.
    const data = Array.from({ length: 14 }, (_, i) => ({
      key: `sig:t${i}`, domain: "trade", kind: "signal", symbol: `C${i}`, at: new Date(now.getTime() + (i + 1) * 3600_000), closedAt: new Date(now.getTime() + (i + 3) * 3600_000),
      features: i % 3 === 0 ? { nieuwstoon: "negatief" } : { nieuwstoon: "positief" }, decision: i % 4 === 3 ? "skip" : "enter", ret: i % 3 === 0 ? -0.2 : 0.05,
    }));
    await db.journalEntry.createMany({ data });
    const later = await methods.runMethods({ now: new Date(now.getTime() + 7 * DAY + 60_000) });
    expect(later.decided.map((t) => t.status)).toEqual(["kept"]);
    expect(later.decided[0].result).toMatchObject({ n: 14 });
    expect(later.decided[0].result!.diff).toBeGreaterThan(0);
    expect((await db.lesson.findFirst({ where: { key: "nieuwstoon=negatief" } }))?.origin).toBe("methode");
    const v = await methods.methodsView();
    expect(v.counts.kept).toBe(1);
    // The next method started the same morning (its own gaps, a different rule).
    expect(later.started?.key).not.toBe("nieuwstoon=negatief");
  });

  it("free sources: an unchanged list is not stored again within the hour, a 429 rests the source", async () => {
    const body: Record<string, unknown> = {
      "https://api.coingecko.com/api/v3/search/trending": { coins: [{ item: { id: "pepe", name: "Pepe", symbol: "pepe" } }] },
      "https://api.coingecko.com/api/v3/global": { data: { market_cap_change_percentage_24h_usd: 1, market_cap_percentage: { btc: 55 } } },
      "https://api.dexscreener.com/token-boosts/latest/v1": 429,
      "https://api.dexscreener.com/token-boosts/top/v1": [],
      "https://api.dexscreener.com/token-profiles/latest/v1": [],
    };
    const f = vi.fn(async (u: string | URL) => {
      const k = Object.keys(body).find((x) => String(u).startsWith(x));
      const b = k ? body[k] : 404;
      return typeof b === "number" ? new Response("no", { status: b }) : new Response(JSON.stringify(b), { status: 200 });
    }) as unknown as typeof fetch;
    await sources.collectFast({ fetchImpl: f, now, pauseMs: 0 });
    const r2 = await sources.collectFast({ fetchImpl: f, now: new Date(now.getTime() + 5 * 60_000), pauseMs: 0 });
    expect(r2.unchanged).toBeGreaterThanOrEqual(2);
    expect(await db.marketSignal.count({ where: { kind: "cg_trending" } })).toBe(1);
    // The resting source was not called the second time.
    const boostCalls = (f as unknown as { mock: { calls: unknown[][] } }).mock.calls.filter((c) => String(c[0]).includes("token-boosts/latest")).length;
    expect(boostCalls).toBe(1);
    // After an hour the same list is stored again (the source stays "watched" for the features).
    await sources.collectFast({ fetchImpl: f, now: new Date(now.getTime() + 61 * 60_000), pauseMs: 0 });
    expect(await db.marketSignal.count({ where: { kind: "cg_trending" } })).toBe(2);
  });

  it("schedules the faster sources, the hourly research and the daily methods", () => {
    const at = (type: string) => SCHEDULE.find((s) => s.agentId === "learner" && s.type === type)?.cron;
    expect(at("sources_fast")).toBe("2-59/5 * * * *");
    expect(at("sources_news")).toBe("9-59/15 * * * *");
    expect(at("research_web")).toBe("27 7-23 * * *");
    expect(at("methods")).toBe("37 8 * * *");
  });
});

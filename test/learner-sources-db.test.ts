// The learning trader's outside sources (Jarne, 12 Dec) against a real PostgreSQL (skipped without TEST_DATABASE_URL):
// snapshots of CoinGecko trending and DexScreener boosts/profiles, crypto news headlines, features at entry that only
// use what was known before it, honest enrichment of older journal entries, and the dashboard view. Fetch is mocked.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const H = 3600_000;
const rss = (items: { title: string; link: string; at: string }[]) =>
  `<rss><channel>${items.map((i) => `<item><title>${i.title}</title><link>${i.link}</link><pubDate>${new Date(i.at).toUTCString()}</pubDate></item>`).join("")}</channel></rss>`;

/** A fetch that answers per URL; a URL mapped to a number answers with that HTTP status. */
function fakeFetch(map: Record<string, unknown>) {
  return vi.fn(async (u: string | URL) => {
    const key = Object.keys(map).find((k) => String(u).startsWith(k));
    const body = key ? map[key] : 404;
    if (typeof body === "number") return new Response("no", { status: body });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200 });
  }) as unknown as typeof fetch;
}

describe.skipIf(!url)("learning trader outside sources", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const src = await import("../src/agents/learnerSources.js");
  const { chainSignalFeatures, resetJournalCache } = await import("../src/agents/learnerJournal.js");
  const reset = async () => {
    await db.marketSignal.deleteMany();
    await db.journalEntry.deleteMany();
    await db.paperTrade.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "learner." } } });
    await db.log.deleteMany({ where: { agentId: "learner" } });
    resetJournalCache();
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  const now = new Date("2026-12-12T12:00:00Z");
  const fast = (over: Record<string, unknown> = {}) => fakeFetch({
    "https://api.coingecko.com/api/v3/search/trending": { coins: [{ item: { id: "pepe", name: "Pepe", symbol: "pepe", market_cap_rank: 30 } }, { item: { id: "bonk", name: "Bonk", symbol: "bonk" } }] },
    "https://api.coingecko.com/api/v3/global": { data: { market_cap_change_percentage_24h_usd: 2.5, market_cap_percentage: { btc: 56 } } },
    "https://api.dexscreener.com/token-boosts/latest/v1": [{ chainId: "solana", tokenAddress: "MintBoosted111111111111111", amount: 10, totalAmount: 10 }],
    "https://api.dexscreener.com/token-boosts/top/v1": [{ chainId: "solana", tokenAddress: "MintTop1111111111111111111", totalAmount: 500 }],
    "https://api.dexscreener.com/token-profiles/latest/v1": [{ chainId: "solana", tokenAddress: "MintBoosted111111111111111", links: [{}] }],
    ...over,
  });

  it("stores one snapshot per list, and keeps going when one source fails", async () => {
    const r = await src.collectFast({ fetchImpl: fast({ "https://api.dexscreener.com/token-boosts/top/v1": 500 }), now, pauseMs: 0 });
    expect(r.errors).toHaveLength(1);
    const rows = await db.marketSignal.findMany({ orderBy: { kind: "asc" } });
    expect(rows.map((x) => x.kind)).toEqual(["cg_global", "cg_trending", "dex_boosts_latest", "dex_profiles"]);
    const tr = rows.find((x) => x.kind === "cg_trending")!;
    expect(tr.coins).toEqual(["PEPE", "BONK"]);
    expect(tr.knownAt).toEqual(now);
    expect(rows.find((x) => x.kind === "dex_boosts_latest")!.coins).toEqual(["mintboosted111111111111111"]);
    const status = await src.loadSourceStatus();
    expect(status["dex-boosts-top"]).toMatchObject({ ok: false });
    expect(status["coingecko-trending"]).toMatchObject({ ok: true, count: 2 });
    // The same moment twice stores nothing new.
    await src.collectFast({ fetchImpl: fast(), now, pauseMs: 0 });
    expect(await db.marketSignal.count({ where: { kind: "cg_trending" } })).toBe(1);
    expect((await src.loadSourceStatus())["dex-boosts-top"]).toMatchObject({ ok: true });
    // A source that starts failing is logged once (not every 20 minutes).
    const warns = await db.log.count({ where: { agentId: "learner", level: "warn", message: { contains: "DexScreener boosts (top)" } } });
    expect(warns).toBe(1);
  });

  it("stores each headline once with its tone and coins, and prunes old rows", async () => {
    const feed = rss([
      { title: "Bitcoin surges to record high", link: "https://n.test/1", at: "2026-12-12T10:00:00Z" },
      { title: "PEPE plunges after exploit", link: "https://n.test/2", at: "2026-12-12T11:00:00Z" },
    ]);
    const f = fakeFetch({ "https://www.coindesk.com": feed, "https://cointelegraph.com": feed, "https://www.theblock.co": 503, "https://decrypt.co": "<html/>" });
    const r = await src.collectNews({ fetchImpl: f, now, pauseMs: 0 });
    expect(r.added).toBe(2);
    expect(r.errors).toHaveLength(2);
    const rows = await db.marketSignal.findMany({ where: { kind: "news" }, orderBy: { at: "asc" } });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ source: "coindesk", coins: ["BTC"], knownAt: now, at: new Date("2026-12-12T10:00:00Z") });
    expect((rows[0].value as { sentiment: number }).sentiment).toBeGreaterThan(0);
    expect((rows[1].value as { sentiment: number }).sentiment).toBeLessThan(0);
    await db.marketSignal.create({ data: { uid: "old", source: "coingecko", kind: "cg_trending", coins: [], value: {}, at: new Date(now.getTime() - 90 * 86_400_000), knownAt: new Date(now.getTime() - 90 * 86_400_000) } });
    await src.pruneSignals(now);
    expect(await db.marketSignal.count({ where: { uid: "old" } })).toBe(0);
    expect(await db.marketSignal.count({ where: { kind: "news" } })).toBe(2);
  });

  it("gives a signal only what was known before it (no look-ahead), plus the pair's own facts", async () => {
    // Snapshots from before the entry: PEPE trending, the mint boosted.
    await src.collectFast({ fetchImpl: fast(), now: new Date(now.getTime() - H), pauseMs: 0 });
    // A snapshot after the entry where BONK trends: must not count for an entry at `now`.
    await src.collectFast({ fetchImpl: fast({ "https://api.coingecko.com/api/v3/search/trending": { coins: [{ item: { id: "x", name: "Wif", symbol: "wif" } }] } }), now: new Date(now.getTime() + 10 * 60_000), pauseMs: 0 });
    const early = await src.outsideAt({ symbol: "MintBoosted111111111111111", label: "PEPE", chain: "solana" }, now);
    expect(early).toMatchObject({ cg: "trending", dexboost: "ja", dexprofiel: "ja", markt24u: "op" });
    const wif = await src.outsideAt({ symbol: "MintOther11111111111111111", label: "WIF", chain: "solana" }, now);
    expect(wif).toMatchObject({ cg: "niet", dexboost: "nee", dexprofiel: "nee" });
    // Before any snapshot: nothing is claimed.
    expect(await src.outsideAt({ symbol: "PEPE", chain: "hyperliquid" }, new Date(now.getTime() - 5 * H))).toEqual({});

    const { features, info } = await chainSignalFeatures({
      eventId: "e1", userId: "u1", traderKey: "u1", chain: "solana", tokenAddress: "MintBoosted111111111111111", label: "PEPE", at: now, source: "fomo",
      price: { priceUsd: 1, liquidityUsd: 50_000, ageHours: 3, pair: { address: null, createdAt: now.getTime() - 3 * H, liquidityUsd: 50_000, volume24h: 400_000, volume1h: 1, buysH1: 90, sellsH1: 30, buysH24: 1, sellsH24: 1, change1h: 5, change24h: 50, websites: 1, socials: 0, boosts: 0, fdv: null } },
    });
    expect(features).toMatchObject({ market: "solana", cg: "trending", dexboost: "ja", socials: "ja", kopers: "kopers", omloop: "hoog" });
    expect(info).toMatchObject({ buysH1: 90, sellsH1: 30, volume24h: 400_000, websites: 1, socials: 0 });
  });

  it("enriches older journal entries only from rows known before each entry, never overwriting", async () => {
    await src.collectFast({ fetchImpl: fast(), now: new Date(now.getTime() - H), pauseMs: 0 });
    const base = { domain: "trade", kind: "signal", market: "solana", side: "long" };
    await db.journalEntry.create({ data: { ...base, key: "sig:a", symbol: "MintBoosted111111111111111", label: "PEPE", at: now, features: { market: "solana" } } });
    await db.journalEntry.create({ data: { ...base, key: "sig:b", symbol: "MintBoosted111111111111111", label: "PEPE", at: new Date(now.getTime() - 2 * H), features: { market: "solana" } } });
    await db.journalEntry.create({ data: { ...base, key: "sig:c", symbol: "MintBoosted111111111111111", label: "PEPE", at: now, features: { market: "solana", cg: "niet" } } });
    const r = await src.enrichJournal({ now, days: 30 });
    expect(r.enriched).toBe(2);
    const get = async (key: string) => (await db.journalEntry.findUniqueOrThrow({ where: { key } })).features as Record<string, string>;
    expect(await get("sig:a")).toMatchObject({ cg: "trending", dexboost: "ja" });
    // Entered before the first snapshot: unchanged.
    expect(await get("sig:b")).toEqual({ market: "solana" });
    // Its own value from entry is kept.
    expect((await get("sig:c")).cg).toBe("niet");
  });

  it("shows the sources on the dashboard: connected, last fetch, counts, headlines, trending", async () => {
    await src.collectFast({ fetchImpl: fast(), now, pauseMs: 0 });
    const feed = rss([{ title: "Solana rallies as $BONK soars", link: "https://n.test/9", at: "2026-12-12T11:30:00Z" }]);
    await src.collectNews({ fetchImpl: fakeFetch({ "https://": feed }), now, pauseMs: 0 });
    const v = await src.sourcesView(now);
    expect(v.sources.map((s) => s.id)).toEqual(expect.arrayContaining(["coindesk", "cointelegraph", "theblock", "decrypt", "coingecko-trending", "coingecko-global", "dex-boosts-latest", "dex-boosts-top", "dex-profiles"]));
    expect(v.sources.find((s) => s.id === "coindesk")).toMatchObject({ ok: true, at: now.toISOString() });
    expect(v.headlines[0]).toMatchObject({ title: "Solana rallies as $BONK soars", tone: "positief", coins: ["BONK", "SOL"] });
    expect(v.trending.map((t) => t.symbol)).toEqual(["PEPE", "BONK"]);
    expect(v.boosts[0]).toMatchObject({ chain: "solana" });
    expect(v.counts.news).toBe(1);
    expect(v.market).toMatchObject({ mcapChange24h: 2.5 });
  });

  it("counts Reddit and Telegram mentions; Reddit refusing is soft; no channels by default", async () => {
    const listing = (sub: string, posts: { id: string; title: string; ago: number }[]) => ({ data: { children: posts.map((p) => ({ data: { id: p.id, title: p.title, subreddit: sub, created_utc: (now.getTime() - p.ago) / 1000 } })) } });
    const f = fakeFetch({
      "https://www.reddit.com/r/CryptoCurrency/": listing("CryptoCurrency", [{ id: "a", title: "$PEPE is back", ago: 20 * 60_000 }]),
      "https://www.reddit.com/r/SolanaMemeCoins/": 429,
      "https://www.reddit.com/r/CryptoMoonShots/": listing("CryptoMoonShots", [{ id: "b", title: "PEPE 100x", ago: 3 * H }]),
    });
    const r = await src.collectSocial({ fetchImpl: f, now, pauseMs: 0 });
    expect(r.added).toBe(2);
    expect(r.errors.join()).toMatch(/429/);
    // No Telegram channel set: nothing asked.
    expect((f as unknown as { mock: { calls: unknown[][] } }).mock.calls.some((c) => String(c[0]).includes("t.me"))).toBe(false);
    const call = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect(String((call[1].headers as Record<string, string>)["user-agent"])).toMatch(/^web:brain-market-reader/);
    expect(await src.outsideAt({ symbol: "PEPE", chain: "hyperliquid" }, new Date(now.getTime() + 60_000))).toMatchObject({ reddit: "1u" });

    const { setSetting } = await import("../src/db.js");
    await setSetting("learner.telegramChannels", ["alphacalls"]);
    const tg = `<div class="tgme_widget_message js-widget_message" data-post="alphacalls/5"><div class="tgme_widget_message_text js-message_text">aping $WIF now</div><time datetime="${new Date(now.getTime() - 10 * 60_000).toISOString()}"></time></div>`;
    await src.collectSocial({ fetchImpl: fakeFetch({ "https://t.me/s/alphacalls": tg, "https://www.reddit.com": 403 }), now: new Date(now.getTime() + 2 * 60_000), pauseMs: 0 });
    const f2 = await src.outsideAt({ symbol: "WIF", chain: "hyperliquid" }, new Date(now.getTime() + 3 * 60_000));
    expect(f2).toMatchObject({ telegram: "genoemd", reddit: "geen" });
  });

  it("keeps Grok dormant without a key; with a key asks when due, stores mentions, warnings and web findings without look-ahead, and stops at the cap", async () => {
    const { config } = await import("../src/config.js");
    const key = config.grok.apiKey;
    const f = fakeFetch({});
    // 10:14 Prague (winter time, UTC+1): a market question is due.
    const due = new Date("2026-12-12T09:14:00Z");
    const answer = (text: string, ticks = 5e8) => ({ output: [{ type: "message", content: [{ type: "output_text", text }] }], usage: { cost_in_usd_ticks: ticks } });
    try {
      (config.grok as { apiKey: string }).apiKey = "";
      expect(await src.collectX({ fetchImpl: f, now: due })).toMatchObject({ status: "no_key" });
      expect((f as unknown as { mock: { calls: unknown[] } }).mock.calls).toHaveLength(0);
      expect((await src.sourcesView(due)).sources.find((x) => x.id === "x-grok")).toMatchObject({ note: "wacht op xAI-sleutel", every: "3× per dag, max €0,35/dag" });

      (config.grok as { apiKey: string }).apiKey = "test-key";
      await db.cost.deleteMany({ where: { category: "grok_x" } });
      await db.paperTrade.deleteMany({ where: { journalId: "LSX1" } });
      // An open paper position and a coin judged "twijfel" an hour ago: both watched.
      await db.paperTrade.create({ data: { journalId: "LSX1", label: "WIF", symbol: "WifMint1111111111111111111", chain: "solana", source: "fomo", stakeEur: 3, entryPx: 1, cost: 0.03, costBasis: "vast", score: 70, reason: "x", features: {}, exitRule: "follow", openedAt: new Date(due.getTime() - 5 * H) } });
      await db.journalEntry.create({ data: { key: "sig:LSXPEPE", domain: "trade", kind: "signal", trader: "t", symbol: "PEPE", label: "PEPE", market: "hyperliquid", side: "long", at: new Date(due.getTime() - H), features: {}, decision: "doubt", scoredAt: new Date(due.getTime() - H) } });
      expect(await src.watchList(due)).toEqual([{ ticker: "WIF", contract: "WifMint1111111111111111111" }, { ticker: "PEPE", contract: null }]);

      // Not due at 11:14 Prague: nothing asked.
      const idle = fakeFetch({});
      expect(await src.collectX({ fetchImpl: idle, now: new Date(due.getTime() + H) })).toMatchObject({ status: "not_due" });
      expect((idle as unknown as { mock: { calls: unknown[] } }).mock.calls).toHaveLength(0);

      const text = JSON.stringify({
        posts: [{ account: "whale", followers: 250000, likes: 900, paid: true, ticker: "PEPE", contract: null, postedAt: new Date(due.getTime() - 5 * 60_000).toISOString(), url: "https://x.com/whale/status/1", sources: [] }],
        warnings: [{ ticker: "WIF", contract: "WifMint1111111111111111111", reason: "dev sold", url: "https://x.com/s/status/2", postedAt: new Date(due.getTime() - 2 * H).toISOString(), sources: ["https://x.com/s/status/2"] }],
        findings: [{ ticker: "WIF", contract: "WifMint1111111111111111111", type: "unlock", finding: "Unlock on 20 Dec", url: "https://wif.example/news", publishedAt: "2026-12-11T09:00:00Z", sources: [] }],
      });
      const grok = fakeFetch({ "https://api.x.ai/v1/responses": answer(text) });
      const r = await src.collectX({ fetchImpl: grok, now: due });
      expect(r).toMatchObject({ status: "ok", kind: "market", added: 3, warnings: 1, findings: 1, noted: 1 });
      const sent = JSON.parse(String(((grok as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0][1]).body));
      expect(sent.model).toBe(config.grok.sourcesModel);
      expect(sent.tools.map((t: { type: string }) => t.type)).toEqual(["x_search", "web_search"]);
      // The learning trader's Grok questions are copy-trade's costs (13 Dec), named on the row itself.
      expect(await db.cost.findFirst({ where: { category: "grok_x" } })).toMatchObject({ data: { kind: "market" }, businessId: "copy-trade" });
      const post = await db.marketSignal.findFirstOrThrow({ where: { kind: "x_post" } });
      expect(post.value).toMatchObject({ likes: 900, paid: true, followers: 250000 });
      const w = await db.marketSignal.findFirstOrThrow({ where: { kind: "x_warning" } });
      expect(w).toMatchObject({ source: "x", at: new Date(due.getTime() - 2 * H), knownAt: due });
      expect(await db.marketSignal.findFirstOrThrow({ where: { kind: "web_finding" } })).toMatchObject({ source: "web", at: new Date("2026-12-11T09:00:00Z"), knownAt: due });
      expect((await db.paperTrade.findUniqueOrThrow({ where: { journalId: "LSX1" } })).xWarnings).toHaveLength(1);
      // Features: the warning was posted 2 hours before but only known at the fetch, so an entry an hour before it sees nothing.
      const wif = { symbol: "WifMint1111111111111111111", label: "WIF", chain: "solana" };
      expect((await src.outsideAt(wif, new Date(due.getTime() - H))).xwaarschuwing).toBeUndefined();
      expect(await src.outsideAt(wif, new Date(due.getTime() + 60_000))).toMatchObject({ xwaarschuwing: "ja" });
      expect(await src.outsideAt({ symbol: "PEPE", chain: "hyperliquid" }, new Date(due.getTime() + 60_000))).toMatchObject({ x: "groot", xwaarschuwing: "nee" });
      // Hours later (before the next question) X still counts as watched.
      expect(await src.outsideAt({ symbol: "PEPE", chain: "hyperliquid" }, new Date(due.getTime() + 6 * H))).toMatchObject({ x: "groot" });
      // The same hour again: nothing asked twice.
      expect(await src.collectX({ fetchImpl: grok, now: new Date(due.getTime() + 5 * 60_000) })).toMatchObject({ status: "not_due" });

      const view = await src.sourcesView(new Date(due.getTime() + 60_000));
      expect(view.grok).toMatchObject({ text: "Grok: 3 marktvragen + 1 onderzoeksvraag per dag, max €0,35/dag, X + hele web", marketHours: [2, 10, 18], researchHours: [12] });
      expect(view.grok.spentTodayCents).toBeGreaterThan(0);
      expect(view.warnings.map((x) => x.kind).sort()).toEqual(["web_finding", "x_warning"]);

      // Research at 12:31 Prague: ideas stored for review; one that maps to a feature becomes a candidate lesson (origin grok).
      await db.lesson.deleteMany({ where: { origin: "grok" } });
      const research = new Date("2026-12-12T11:31:00Z");
      const ideas = JSON.stringify({ ideas: [{ idea: "Long boosts dump", why: "study", evidence_url: "https://example.com/s", testable_as: "promotijd=>6u:lose" }, { idea: "Read LP locks", why: "", evidence_url: null, testable_as: "lplock=ja:win" }] });
      const rr = await src.collectResearch({ fetchImpl: fakeFetch({ "https://api.x.ai/v1/responses": answer(ideas) }), now: research });
      expect(rr).toMatchObject({ status: "ok", ideas: 2, proposed: 1 });
      expect(await db.cost.findFirst({ where: { category: "grok_x", data: { path: ["kind"], equals: "research" } } })).toMatchObject({ businessId: "copy-trade" });
      expect(await db.lesson.findFirst({ where: { origin: "grok" } })).toMatchObject({ key: "promotijd=>6u", direction: "lose", status: "candidate" });
      expect(await db.marketSignal.count({ where: { kind: "grok_research" } })).toBe(2);
      expect((await src.sourcesView(research)).ideas[0]).toMatchObject({ testableAs: expect.any(String) });

      // Over the cap: no question asked, and research leaves room for the market questions still to come.
      await db.cost.create({ data: { agentId: "learner", category: "grok_x", amountCents: 40, currency: "EUR" } });
      const g2 = fakeFetch({});
      expect(await src.collectX({ fetchImpl: g2, now: new Date("2026-12-12T17:14:00Z") })).toMatchObject({ status: "cap" });
      expect((g2 as unknown as { mock: { calls: unknown[] } }).mock.calls).toHaveLength(0);
      expect((await src.sourcesView(new Date("2026-12-12T17:15:00Z"))).sources.find((x) => x.id === "x-grok")?.note).toMatch(/daglimiet bereikt .* van €0,35/);
    } finally {
      (config.grok as { apiKey: string }).apiKey = key;
      await db.cost.deleteMany({ where: { category: "grok_x" } });
      await db.paperTrade.deleteMany({ where: { journalId: "LSX1" } });
      await db.lesson.deleteMany({ where: { origin: "grok" } });
    }
  });

  it("honors a raised cap and more questions a day from the admin setting; the Brain itself never writes it", async () => {
    const { config } = await import("../src/config.js");
    const g = await import("../src/integrations/grokX.js");
    const key = config.grok.apiKey;
    try {
      (config.grok as { apiKey: string }).apiKey = "test-key";
      await db.cost.deleteMany({ where: { category: "grok_x" } });
      expect(await g.loadGrokSettings()).toEqual({ capCents: 35, marketPerDay: 3, researchPerDay: 1 });
      await db.cost.create({ data: { agentId: "learner", category: "grok_x", amountCents: 40, currency: "EUR", occurredAt: new Date("2026-12-12T06:00:00Z") } });
      // 14:14 Prague: not due at 3 a day, and over the default cap anyway.
      const t = new Date("2026-12-12T13:14:00Z");
      const none = fakeFetch({});
      expect(await src.collectX({ fetchImpl: none, now: t })).toMatchObject({ status: "not_due" });
      await expect(g.saveGrokSettings({ capCents: 5000 })).rejects.toThrow(/capCents/);
      await expect(g.saveGrokSettings({ marketPerDay: 2.5 })).rejects.toThrow(/marketPerDay/);
      expect(await g.saveGrokSettings({ capCents: 100, marketPerDay: 6 })).toEqual({ capCents: 100, marketPerDay: 6, researchPerDay: 1 });
      const grok = fakeFetch({ "https://api.x.ai/v1/responses": { output: [{ type: "message", content: [{ type: "output_text", text: "{\"posts\":[]}" }] }], usage: { cost_in_usd_ticks: 5e8 } } });
      expect(await src.collectX({ fetchImpl: grok, now: t })).toMatchObject({ status: "ok", kind: "market" });
      const sent = JSON.parse(String(((grok as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0][1]).body));
      expect(sent.input.at(-1).content).toContain(`${new Date(t.getTime() - 4 * H).toISOString().slice(0, 16)}Z`);
      expect((await src.sourcesView(t)).grok.text).toBe("Grok: 6 marktvragen + 1 onderzoeksvraag per dag, max €1,00/dag, X + hele web");
    } finally {
      (config.grok as { apiKey: string }).apiKey = key;
      await db.cost.deleteMany({ where: { category: "grok_x" } });
      await db.setting.deleteMany({ where: { key: "learner.grok" } });
    }
  });
});

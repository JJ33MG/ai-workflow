// Outside information for the learning trader (Jarne, 12 Dec): free public news headlines (RSS), CoinGecko trending and
// DexScreener boosts/profiles/pairs, turned into features known at entry. Pure: parsers, sentiment, features, retro study.
import { describe, expect, it } from "vitest";
import {
  NEWS_FEEDS, type OutsideRows, coinKeys, extractTickers, headlineSentiment, mentions, outsideFeatures, pairFeatures, parseCgGlobal, parseCgTrending,
  parseDexBoosts, parseDexProfiles, parsePairInfo, parseRss, retroStudy, sentimentBucket,
} from "../src/lib/outside.js";

const H = 3600_000;

describe("news feeds", () => {
  it("lists the four free crypto news feeds as config", () => {
    expect(NEWS_FEEDS.map((f) => f.id)).toEqual(["coindesk", "cointelegraph", "theblock", "decrypt"]);
    for (const f of NEWS_FEEDS) expect(f.url).toMatch(/^https:\/\//);
  });

  it("parses RSS 2.0 items with CDATA, entities and pubDate", () => {
    const xml = `<?xml version="1.0"?><rss><channel><title>X</title>
      <item><title><![CDATA[Bitcoin Surges Past $100K as ETF Inflows Soar]]></title><link>https://x.test/a?utm=1</link><pubDate>Fri, 11 Dec 2026 10:00:00 +0000</pubDate></item>
      <item><title>Solana DEX &amp; $BONK hit by exploit</title><link><![CDATA[https://x.test/b]]></link><pubDate>Fri, 11 Dec 2026 11:30:00 GMT</pubDate></item>
      <item><title></title><link>https://x.test/c</link></item>
    </channel></rss>`;
    const items = parseRss(xml);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({ title: "Bitcoin Surges Past $100K as ETF Inflows Soar", link: "https://x.test/a?utm=1", at: new Date("2026-12-11T10:00:00Z") });
    expect(items[1].title).toBe("Solana DEX & $BONK hit by exploit");
    expect(items[1].link).toBe("https://x.test/b");
  });

  it("parses Atom entries and survives garbage", () => {
    const xml = `<feed><entry><title type="html">Ethereum upgrade goes live</title><link rel="alternate" href="https://y.test/e"/><published>2026-12-11T08:00:00Z</published></entry></feed>`;
    expect(parseRss(xml)).toEqual([{ title: "Ethereum upgrade goes live", link: "https://y.test/e", at: new Date("2026-12-11T08:00:00Z") }]);
    expect(parseRss("<html>nope</html>")).toEqual([]);
    expect(parseRss(undefined as unknown as string)).toEqual([]);
  });

  it("finds tickers: cashtags, big coin names and known symbols", () => {
    expect(extractTickers("Bitcoin and Ethereum rally while $BONK and SOL slip", ["PEPE"])).toEqual(["BONK", "BTC", "ETH", "SOL"]);
    expect(extractTickers("PEPE whales return", ["PEPE"])).toEqual(["PEPE"]);
    expect(extractTickers("The SEC and the IRS meet", [])).toEqual([]);
  });

  it("scores sentiment with a small lexicon", () => {
    expect(headlineSentiment("Bitcoin surges to record high on ETF approval")).toBeGreaterThan(0);
    expect(headlineSentiment("Exchange hacked, token plunges after exploit")).toBeLessThan(0);
    expect(headlineSentiment("Bitcoin trades sideways")).toBe(0);
    expect(sentimentBucket(0.3)).toBe("positief");
    expect(sentimentBucket(-0.3)).toBe("negatief");
    expect(sentimentBucket(0)).toBe("neutraal");
  });

  it("matches a coin in a headline by cashtag, symbol or name, not inside other words", () => {
    expect(mentions("$WIF pumps", { symbol: "WIF" })).toBe(true);
    expect(mentions("WIF holders cheer", { symbol: "WIF" })).toBe(true);
    expect(mentions("Wifi routers", { symbol: "WIF" })).toBe(false);
    expect(mentions("Dogwifhat rallies", { symbol: "WIF", name: "dogwifhat" })).toBe(true);
    // Common words are never matched as a bare symbol, only as a cashtag.
    expect(mentions("THE market today", { symbol: "THE" })).toBe(false);
    expect(mentions("$THE pumps", { symbol: "THE" })).toBe(true);
  });
});

describe("CoinGecko and DexScreener parsers", () => {
  it("reads trending coins and the global market", () => {
    const t = parseCgTrending({ coins: [{ item: { id: "pepe", name: "Pepe", symbol: "pepe", market_cap_rank: 30, score: 0 } }, { item: {} }] });
    expect(t).toEqual([{ id: "pepe", name: "Pepe", symbol: "PEPE", rank: 30, pos: 1 }]);
    expect(parseCgTrending(null)).toEqual([]);
    expect(parseCgGlobal({ data: { market_cap_change_percentage_24h_usd: -3.2, market_cap_percentage: { btc: 55.1 }, total_market_cap: { usd: 3e12 } } }))
      .toEqual({ mcapChange24h: -3.2, btcDominance: 55.1, totalMcapUsd: 3e12 });
    expect(parseCgGlobal({})).toBeNull();
  });

  it("reads boosts and profiles (array or wrapped), addresses lower-case", () => {
    const b = parseDexBoosts([{ chainId: "solana", tokenAddress: "AbC", amount: 10, totalAmount: 50 }, { chainId: "solana" }]);
    expect(b).toEqual([{ chain: "solana", address: "abc", amount: 10, total: 50 }]);
    expect(parseDexBoosts({ data: [{ chainId: "base", tokenAddress: "0xAA", totalAmount: 5 }] })).toEqual([{ chain: "base", address: "0xaa", amount: null, total: 5 }]);
    expect(parseDexProfiles([{ chainId: "solana", tokenAddress: "Q", links: [{ type: "twitter" }, { label: "Website" }] }])).toEqual([{ chain: "solana", address: "q", links: 2 }]);
  });

  it("reads a pair's facts and turns them into features", () => {
    const now = Date.parse("2026-12-12T12:00:00Z");
    const p = parsePairInfo({
      pairCreatedAt: now - 5 * H, liquidity: { usd: 50_000 }, volume: { h24: 400_000, h1: 20_000 }, txns: { h1: { buys: 90, sells: 30 }, h24: { buys: 900, sells: 700 } },
      priceChange: { h1: 12, h24: 80 }, info: { websites: [{ url: "x" }], socials: [{ type: "twitter" }] }, boosts: { active: 3 },
    });
    expect(p).toMatchObject({ createdAt: now - 5 * H, liquidityUsd: 50_000, volume24h: 400_000, buysH1: 90, sellsH1: 30, websites: 1, socials: 1, boosts: 3, change1h: 12 });
    expect(pairFeatures(p!)).toEqual({ socials: "ja", kopers: "kopers", omloop: "hoog", dexboost: "ja" });
    expect(pairFeatures(parsePairInfo({ liquidity: { usd: 100_000 }, volume: { h24: 10_000 }, txns: { h1: { buys: 1, sells: 1 }, h24: { buys: 10, sells: 30 } }, info: {} })!))
      .toEqual({ socials: "nee", kopers: "verkopers", omloop: "laag" });
    expect(parsePairInfo(null)).toBeNull();
  });

  it("knows a coin by its address and its symbol", () => {
    expect(coinKeys({ symbol: "So1aNaMint1111111111111111111111", label: "BONK" })).toEqual(["so1anamint1111111111111111111111", "BONK"]);
    expect(coinKeys({ symbol: "ETH" })).toEqual(["ETH"]);
  });
});

describe("outside features at entry (no look-ahead)", () => {
  const at = new Date("2026-12-12T12:00:00Z");
  const snap = (kind: string, knownAt: Date, items: unknown[]) => ({ kind, knownAt, value: { items } });
  const rows = (extra: Partial<OutsideRows> = {}): OutsideRows => ({
    covered: { cg_trending: true, dex_boosts_latest: true, dex_boosts_top: true, dex_profiles: true },
    hits: [snap("cg_trending", new Date(at.getTime() - 2 * H), [{ symbol: "PEPE" }]), snap("dex_boosts_top", new Date(at.getTime() - H), [{ address: "mint1" }])],
    news: [
      ...Array.from({ length: 10 }, (_, i) => ({ knownAt: new Date(at.getTime() - (i + 1) * H), value: { title: `Market headline ${i} rally`, sentiment: 0.5 } })),
      { knownAt: new Date(at.getTime() - 3 * H), value: { title: "PEPE plunges after whale dump", sentiment: -1 } },
    ],
    global: { knownAt: new Date(at.getTime() - 10 * 60_000), value: { mcapChange24h: 3.1 } },
    ...extra,
  });

  it("uses trending, boosts, news and the market from before the entry", () => {
    const f = outsideFeatures(rows(), { symbol: "mint1", label: "PEPE", chain: "solana" }, at);
    expect(f).toEqual({ cg: "trending", dexboost: "ja", dexprofiel: "nee", promotijd: "1-6u", nieuws: "1-2", nieuwstoon: "negatief", marktnieuws: "positief", markt24u: "op" });
  });

  it("ignores everything known after the entry, even when it is passed in", () => {
    const later = new Date(at.getTime() + 60_000);
    const f = outsideFeatures(rows({
      hits: [snap("cg_trending", later, [{ symbol: "PEPE" }]), snap("dex_boosts_top", later, [{ address: "mint1" }])],
      news: [...rows().news, { knownAt: later, value: { title: "PEPE PEPE PEPE soars", sentiment: 1 } }],
      global: { knownAt: later, value: { mcapChange24h: -9 } },
    }), { symbol: "mint1", label: "PEPE", chain: "solana" }, at);
    expect(f.cg).toBe("niet");
    expect(f.dexboost).toBe("nee");
    expect(f.nieuws).toBe("1-2");
    expect(f.markt24u).toBeUndefined();
  });

  it("says nothing about a source it had no recent snapshot of", () => {
    const f = outsideFeatures(rows({ covered: { cg_trending: false, dex_boosts_latest: false, dex_boosts_top: false, dex_profiles: false }, news: [], global: null }), { symbol: "X", label: "PEPE" }, at);
    expect(f).toEqual({});
  });

  it("leaves DexScreener features out for Hyperliquid coins", () => {
    const f = outsideFeatures(rows(), { symbol: "PEPE", chain: "hyperliquid" }, at);
    expect(f.dexboost).toBeUndefined();
    expect(f.cg).toBe("trending");
  });
});

describe("retro study of skipped winners and losers", () => {
  const at = new Date("2026-12-01T12:00:00Z");
  const trade = (id: string, ret: number, then: Record<string, string>, now: Record<string, string> = {}) =>
    ({ id, label: id, market: "solana", ret, at: at.toISOString(), then, now, facts: [] as string[] });

  it("separates 'known then' from 'only known now' and proposes only known-then differences", () => {
    const winners = [1, 2, 3, 4].map((i) => trade(`w${i}`, 2 + i, { market: "solana", dexboost: "ja", src: "wallet" }, { socials: "ja" }));
    const losers = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => trade(`l${i}`, -0.5, { market: "solana", dexboost: i <= 1 ? "ja" : "nee", src: "wallet" }, { socials: "nee" }));
    const r = retroStudy({ winners, losers, days: 30 });
    expect(r.then[0]).toMatchObject({ key: "dexboost=ja", winners: 4, losers: 1 });
    expect(r.then.map((x) => x.key)).not.toContain("src=wallet");
    expect(r.now[0]).toMatchObject({ key: "socials=ja", winners: 4, losers: 0 });
    expect(r.candidates.map((c) => c.key)).toEqual(["dexboost=ja&market=solana"]);
    expect(r.candidates[0].direction).toBe("win");
    expect(r.candidates.map((c) => c.key).join()).not.toContain("socials");
    expect(r.conclusion).toMatch(/bekend bij instap/i);
    expect(r.conclusion).toMatch(/walk-forward|latere trades/);
  });

  it("says so honestly when nothing known then separates them", () => {
    const winners = [trade("w1", 3, { market: "solana" })];
    const losers = [trade("l1", -0.4, { market: "solana" }), trade("l2", -0.4, { market: "solana" })];
    const r = retroStudy({ winners, losers, days: 30 });
    expect(r.candidates).toEqual([]);
    expect(r.conclusion).toMatch(/geen|te weinig/i);
  });
});

describe("cross-reference in the pattern search", async () => {
  const { findPatterns } = await import("../src/lib/copytradePatterns.js");
  it("tests outside features in threes with the market or the trader's record, not with everything", () => {
    const s = Array.from({ length: 60 }, (_, i) => ({
      ret: i % 2 ? 0.1 : -0.1, openedAt: new Date(i * H), closedAt: new Date(i * H + 1), trader: "t",
      f: { market: "solana", dexboost: "ja", kopers: "kopers", trader: "nieuw", hour: "nacht" },
    }));
    const keys = new Set(findPatterns(s).patterns.map((p) => p.key));
    expect(keys.has("dexboost=ja&kopers=kopers&trader=nieuw")).toBe(true);
    expect(keys.has("dexboost=ja&market=solana&kopers=kopers") || keys.has("dexboost=ja&kopers=kopers&market=solana")).toBe(true);
    expect([...keys].some((k) => k.split("&").length === 3 && k.includes("dexboost") && k.includes("hour") && !k.includes("market") && !k.includes("trader="))).toBe(false);
    // Without outside information every three is still searched.
    expect(keys.has("hour=nacht&market=solana&trader=nieuw")).toBe(true);
  });
});

describe("promotion and social signals (Jarne, 12 Dec)", async () => {
  const o = await import("../src/lib/outside.js");
  const at = new Date("2026-12-12T12:00:00Z");

  it("reads Reddit's public listing and fails soft on garbage", () => {
    const j = { data: { children: [{ data: { id: "a1", title: "$PEPE to the moon", subreddit: "CryptoMoonShots", created_utc: at.getTime() / 1000 - 600, selftext: "x" } }, { data: {} }] } };
    expect(o.parseRedditListing(j)).toEqual([{ id: "a1", title: "$PEPE to the moon", sub: "CryptoMoonShots", at: new Date(at.getTime() - 600_000) }]);
    expect(o.parseRedditListing(null)).toEqual([]);
    expect(o.REDDIT_SUBS).toEqual(["CryptoCurrency", "SolanaMemeCoins", "CryptoMoonShots"]);
  });

  it("reads a public Telegram channel preview", () => {
    const html = `<div class="tgme_widget_message" data-post="alpha/12"><div class="tgme_widget_message_text js-message_text">New gem: <b>$WIF</b> &amp; more</div>
      <a class="tgme_widget_message_date"><time datetime="2026-12-12T11:00:00+00:00">11:00</time></a></div>
      <div class="tgme_widget_message" data-post="alpha/13"><div class="tgme_widget_message_text">gm</div><time datetime="2026-12-12T11:30:00+00:00"></time></div>`;
    expect(o.parseTelegramPreview(html)).toEqual([
      { id: "alpha/12", text: "New gem: $WIF & more", at: new Date("2026-12-12T11:00:00Z") },
      { id: "alpha/13", text: "gm", at: new Date("2026-12-12T11:30:00Z") },
    ]);
    expect(o.parseTelegramPreview("<html></html>")).toEqual([]);
  });

  it("gives promotion age, Reddit, Telegram and X features, only from rows known before the entry", () => {
    const snap = (kind: string, ago: number, items: unknown[]) => ({ kind, knownAt: new Date(at.getTime() - ago), value: { items } });
    const post = (kind: string, ago: number, value: unknown, coins: string[] = []) => ({ kind, knownAt: new Date(at.getTime() - ago), value, coins });
    const rows = {
      covered: { dex_boosts_latest: true, reddit_fetch: true, telegram_fetch: true, x_fetch: true },
      hits: [snap("dex_boosts_latest", 3 * H, [{ address: "mint1" }]), snap("dex_boosts_latest", 20 * 60_000, [{ address: "mint1" }])],
      news: [], global: null,
      social: [
        post("reddit", 30 * 60_000, { title: "Is $PEPE the next 100x?" }), post("reddit", 5 * H, { title: "PEPE again" }),
        post("telegram", 2 * H, { text: "aping PEPE" }),
        post("x_post", H, { account: "big", followers: 250_000, ticker: "PEPE" }, ["PEPE"]),
        post("x_post", -60_000, { account: "late", followers: 10, ticker: "PEPE" }, ["PEPE"]),
        post("reddit", -60_000, { title: "$PEPE after the entry" }),
      ],
    };
    const f = o.outsideFeatures(rows as never, { symbol: "mint1", label: "PEPE", chain: "solana" }, at);
    expect(f).toMatchObject({ dexboost: "ja", promotijd: "1-6u", reddit: "1u", telegram: "genoemd", x: "groot" });
    const g = o.outsideFeatures({ ...rows, social: [] } as never, { symbol: "mint2", label: "WIF", chain: "solana" }, at);
    expect(g).toMatchObject({ dexboost: "nee", reddit: "geen", telegram: "geen", x: "geen" });
    expect(g.promotijd).toBeUndefined();
  });

  it("says xwaarschuwing only from warnings known before the entry (24 h), and \"nee\" only for a coin Grok was asked about", () => {
    const row = (kind: string, ago: number, value: unknown) => ({ kind, knownAt: new Date(at.getTime() - ago), value, coins: [] });
    const coin = { symbol: "Mint1111111111111111111111", label: "PEPE", chain: "solana" };
    const watch = row("x_watch", 3 * H, { watch: [{ ticker: "PEPE", contract: "Mint1111111111111111111111" }] });
    const base = { covered: { x_fetch: true, x_watch: true }, hits: [], news: [], global: null };
    // Known an hour before the entry: counts.
    expect(o.outsideFeatures({ ...base, social: [watch, row("x_warning", H, { ticker: "PEPE", contract: "Mint1111111111111111111111", reason: "rug" })] } as never, coin, at).xwaarschuwing).toBe("ja");
    // Known only after the entry (even if posted before): never used.
    expect(o.outsideFeatures({ ...base, social: [watch, row("x_warning", -60_000, { ticker: "PEPE", contract: "Mint1111111111111111111111", reason: "rug" })] } as never, coin, at).xwaarschuwing).toBe("nee");
    // Older than 24 hours: not counted.
    expect(o.outsideFeatures({ ...base, social: [watch, row("x_warning", 25 * H, { ticker: "PEPE", reason: "rug" })] } as never, coin, at).xwaarschuwing).toBe("nee");
    // Another coin with the same ticker but a different contract: no match.
    expect(o.outsideFeatures({ ...base, social: [watch, row("x_warning", H, { ticker: "PEPE", contract: "Other222222222222222222222", reason: "rug" })] } as never, coin, at).xwaarschuwing).toBe("nee");
    // Never asked about this coin: nothing said.
    expect(o.outsideFeatures({ ...base, social: [] } as never, coin, at).xwaarschuwing).toBeUndefined();
    expect(o.warningMatches({ ticker: "BTC" }, { symbol: "BTC", chain: "hyperliquid" })).toBe(true);
    expect(o.SNAPSHOT_DIMS.has("xwaarschuwing")).toBe(true);
    expect(o.OUTSIDE_DIMS.has("xwaarschuwing")).toBe(true);
  });

  it("reads GeckoTerminal hourly candles and the price 1 and 24 hours later", () => {
    const t0 = Date.parse("2026-12-01T10:00:00Z") / 1000;
    const list = Array.from({ length: 30 }, (_, i) => [t0 + (29 - i) * 3600, 1, 1, 1, 1 + (29 - i) * 0.1, 5]);
    const c = o.parseGeckoOhlcv({ data: { attributes: { ohlcv_list: list } } });
    expect(c[0].t).toBe(t0 * 1000);
    expect(c.at(-1)!.c).toBeCloseTo(3.9, 6);
    const entry = new Date(t0 * 1000 + 10 * 60_000);
    // 1 hour after 10:10 → the candle 10:00-11:00 closed at 11:00 (within half an hour of 11:10).
    expect(o.priceAfter(c, entry, 1)).toBeCloseTo(1, 6);
    expect(o.priceAfter(c, entry, 24)).toBeCloseTo(1 + 23 * 0.1, 6);
    expect(o.priceAfter(c, new Date(entry.getTime() + 40 * 86_400_000), 1)).toBeNull();
    expect(o.parseGeckoOhlcv({})).toEqual([]);
    expect(o.geckoNetwork("solana")).toBe("solana");
    expect(o.geckoNetwork("ethereum")).toBe("eth");
  });

  it("answers per source: rising after 1 hour, still rising after 24, or dumped", () => {
    const rows = [
      { groups: ["DexScreener-boost"], r1: 0.2, r24: 0.5 }, { groups: ["DexScreener-boost"], r1: 0.1, r24: -0.6 }, { groups: ["DexScreener-boost"], r1: -0.1, r24: -0.5 },
      { groups: ["geen promotie of vermelding"], r1: 0, r24: 0.05 }, { groups: ["geen promotie of vermelding"], r1: null, r24: null },
    ];
    const r = o.afterStudy(rows);
    const b = r.find((x) => x.group === "DexScreener-boost")!;
    expect(b).toMatchObject({ n: 3, up1: 2, keptRising: 1, dumped: 2 });
    expect(b.median1).toBeCloseTo(0.1, 6);
    expect(b.verdict).toMatch(/dumpt|zakt/);
    expect(r.find((x) => x.group === "geen promotie of vermelding")).toMatchObject({ n: 1 });
  });
});

describe("Grok source: X and the whole web (dormant without a key)", async () => {
  const g = await import("../src/integrations/grokX.js");
  type Body = { tools: { type: string; from_date?: string; allowed_x_handles?: string[] }[]; input: { content: string }[]; max_turns: number };
  const now = new Date("2026-12-12T12:00:00Z");

  it("asks about the last 8 hours with X search and web search: warnings about the watched coins first, then at most 15 mentions", () => {
    const b = g.marketBody({ model: "m", accounts: ["a", "b"], now, watch: [{ ticker: "PEPE", contract: null }, { ticker: "WIF", contract: "So1Mint111" }] }) as unknown as Body;
    expect(b.tools.map((t) => t.type)).toEqual(["x_search", "web_search"]);
    expect(b.tools[0]).toMatchObject({ from_date: "2026-12-12" });
    // Warnings may come from anyone: the account list is only a filter when no coin is watched.
    expect(b.tools[0].allowed_x_handles).toBeUndefined();
    const q = b.input.at(-1)!.content;
    expect(q).toContain("2026-12-12T04:00Z");
    expect(q).toMatch(/\$PEPE; \$WIF \/ contract So1Mint111/);
    expect(q).toMatch(/rug pull, scam, hack, exploit or honeypot/);
    expect(q).toMatch(/hacks, delistings, team news, listings, unlock dates/);
    expect(q).toMatch(/at most 15 posts, the most important first/);
    expect(q).toMatch(/#ad/);
    expect(q.indexOf("Warnings")).toBeLessThan(q.indexOf("Mentions"));
    expect(b.input[0].content).toMatch(/Never guess.*JSON only/);
    const plain = g.marketBody({ model: "m", accounts: ["a"], now }) as unknown as Body;
    expect(plain.tools[0].allowed_x_handles).toEqual(["a"]);
    expect(plain.input.at(-1)!.content).not.toMatch(/warnings/);
    // Only the warnings (when the full question does not fit the cap): no mentions asked.
    expect((g.marketBody({ model: "m", accounts: [], now, watch: [{ ticker: "PEPE", contract: null }], mentions: false }) as unknown as Body).input.at(-1)!.content).not.toMatch(/Mentions/);
    expect(g.WINDOW_MIN).toBe(360 + 120);
  });

  it("parses posts with likes and paid, warnings and web findings with their sources, and drops junk", () => {
    const text = "```json\n" + JSON.stringify({
      posts: [
        { account: "@whale", followers: 120000, likes: "1,234", paid: true, ticker: "$pepe", contract: "So1Mint", postedAt: "2026-12-12T11:45:00Z", url: "https://x.com/whale/status/1", sources: ["https://x.com/whale/status/1", "javascript:x"] },
        { account: "small", followers: null, likes: null, paid: "unknown", ticker: "WIF", contract: null, postedAt: "2026-12-12T11:00:00Z", url: "https://evil.com/x" },
        { account: "" },
      ],
      warnings: [
        { ticker: "PEPE", contract: null, reason: "  dev sold   everything ", url: "https://x.com/sleuth/status/2", postedAt: "2026-12-12T10:00:00Z", sources: ["https://x.com/sleuth/status/2"] },
        { ticker: null, contract: null, reason: "no coin", postedAt: "2026-12-12T10:00:00Z" },
        { ticker: "WIF", reason: "", postedAt: "2026-12-12T10:00:00Z" },
      ],
      findings: [{ ticker: "WIF", contract: "So1Mint111", type: "unlock", finding: "Unlock of 5% on 20 Dec", url: "https://wif.example/news", publishedAt: "2026-12-11T09:00:00Z", sources: [] },
        { ticker: "WIF", type: "rumour", finding: "something", publishedAt: "not a date" }],
    }) + "\n```";
    const a = g.parseMarketAnswer(text);
    expect(a.posts).toEqual([
      { account: "whale", followers: 120000, likes: 1234, paid: true, ticker: "PEPE", contract: "So1Mint", postedAt: new Date("2026-12-12T11:45:00Z"), url: "https://x.com/whale/status/1", sources: ["https://x.com/whale/status/1"] },
      { account: "small", followers: null, likes: null, paid: null, ticker: "WIF", contract: null, postedAt: new Date("2026-12-12T11:00:00Z"), url: null, sources: [] },
    ]);
    expect(a.warnings).toEqual([{ ticker: "PEPE", contract: null, reason: "dev sold everything", url: "https://x.com/sleuth/status/2", postedAt: new Date("2026-12-12T10:00:00Z"), sources: ["https://x.com/sleuth/status/2"] }]);
    expect(a.findings).toEqual([
      { ticker: "WIF", contract: "So1Mint111", type: "unlock", finding: "Unlock of 5% on 20 Dec", url: "https://wif.example/news", publishedAt: new Date("2026-12-11T09:00:00Z"), sources: [] },
      { ticker: "WIF", contract: null, type: "other", finding: "something", url: null, publishedAt: null, sources: [] },
    ]);
    expect(g.parseXPosts("geen idee")).toEqual([]);
    expect(g.parseMarketAnswer("{broken")).toEqual({ posts: [], warnings: [], findings: [] });
    const many = JSON.stringify({ posts: Array.from({ length: 20 }, (_, i) => ({ account: `a${i}`, ticker: "PEPE", postedAt: "2026-12-12T11:00:00Z" })) });
    expect(g.parseXPosts(many)).toHaveLength(15);
  });

  it("parses research ideas; testable_as only in the form feature=value:win|lose", () => {
    const ideas = g.parseIdeas(JSON.stringify({ ideas: [
      { idea: "Boosted coins dump after 6 hours", why: "study", evidence_url: "https://example.com/study", testable_as: "promotijd=>6u:lose" },
      { idea: "Watch LP unlocks", why: "", evidence_url: null, testable_as: "something vague" },
      { idea: "" },
    ] }));
    expect(ideas).toEqual([
      { idea: "Boosted coins dump after 6 hours", why: "study", evidenceUrl: "https://example.com/study", testableAs: "promotijd=>6u:lose" },
      { idea: "Watch LP unlocks", why: "", evidenceUrl: null, testableAs: null },
    ]);
    const b = g.researchBody({ model: "m", now, features: ["dexboost=ja", "x=groot"] }) as unknown as Body;
    expect(b.tools.map((t) => t.type)).toEqual(["x_search", "web_search"]);
    expect(b.input.at(-1)!.content).toMatch(/at most 10 posts/);
    expect(b.input.at(-1)!.content).toContain("dexboost=ja, x=groot");
  });

  it("plans within the cap: warnings first, then mentions, research only with room for the market questions still to come", () => {
    const expected = { market: 8, warnings: 4, research: 6 };
    expect(g.planQuestion({ want: "market", spentCents: 0, expected, watched: 3, marketLeft: 0 })).toBe("market");
    expect(g.planQuestion({ want: "market", spentCents: 29, expected, watched: 3, marketLeft: 0 })).toBe("warnings");
    expect(g.planQuestion({ want: "market", spentCents: 29, expected, watched: 0, marketLeft: 0 })).toBeNull();
    expect(g.planQuestion({ want: "market", spentCents: 32, expected, watched: 3, marketLeft: 0 })).toBeNull();
    expect(g.planQuestion({ want: "research", spentCents: 16, expected, watched: 0, marketLeft: 1 })).toBe("research");
    expect(g.planQuestion({ want: "research", spentCents: 22, expected, watched: 0, marketLeft: 1 })).toBeNull();
    expect(g.planQuestion({ want: "research", spentCents: 22, expected, watched: 0, marketLeft: 0 })).toBe("research");
    // A raised cap is honored.
    expect(g.planQuestion({ want: "market", spentCents: 40, expected, watched: 0, marketLeft: 0, capCents: 100 })).toBe("market");
  });

  it("spreads the questions evenly over the day (Prague): by default 02, 10, 18 and research at 12; the default cap stays €0.35", () => {
    expect(g.GROK_DEFAULTS).toEqual({ capCents: 35, marketPerDay: 3, researchPerDay: 1 });
    expect(g.GROK_X_DAILY_CAP_CENTS).toBe(35);
    expect(g.GROK_SCHEDULE_TEXT).toBe("Grok: 3 marktvragen + 1 onderzoeksvraag per dag, max €0,35/dag, X + hele web");
    expect(g.slotHours(3, g.MARKET_OFFSET_H)).toEqual([2, 10, 18]);
    expect(g.slotHours(1, g.RESEARCH_OFFSET_H)).toEqual([12]);
    expect(g.slotHours(6, g.MARKET_OFFSET_H)).toEqual([2, 6, 10, 14, 18, 22]);
    expect(g.slotHours(0, 2)).toEqual([]);
    expect(g.windowMin(3)).toBe(480);
    expect(g.windowMin(6)).toBe(240);
    // 2026-12-12 is winter time: Prague = UTC+1.
    expect(g.isDue(new Date("2026-12-12T09:14:00Z"), 3, g.MARKET_OFFSET_H)).toBe(true);
    expect(g.isDue(new Date("2026-12-12T10:14:00Z"), 3, g.MARKET_OFFSET_H)).toBe(false);
    expect(g.isDue(new Date("2026-12-12T10:14:00Z"), 6, g.MARKET_OFFSET_H)).toBe(false);
    expect(g.isDue(new Date("2026-12-12T13:14:00Z"), 6, g.MARKET_OFFSET_H)).toBe(true);
    expect(g.isDue(new Date("2026-12-12T11:31:00Z"), 1, g.RESEARCH_OFFSET_H)).toBe(true);
    expect(g.marketQuestionsLeft(new Date("2026-12-12T11:31:00Z"))).toBe(1);
    expect(g.scheduleText({ capCents: 100, marketPerDay: 6, researchPerDay: 2 })).toBe("Grok: 6 marktvragen + 2 onderzoeksvragen per dag, max €1,00/dag, X + hele web");
  });
});

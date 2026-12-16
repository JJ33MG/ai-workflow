// Outside information for the learning trader (Jarne, 12 Dec): free, public sources without a key (crypto news RSS,
// CoinGecko's public API, DexScreener's public API), turned into features known at entry and into a retro study of the
// big winners it skipped. Pure: parsers, a small sentiment lexicon, the features and the study. No database, no network.
//
// No look-ahead: a feature only uses rows the Brain had already fetched (knownAt) at or before the entry moment, inside
// the 24 hours before it. A source without a recent snapshot says nothing (the feature is left out, not "no").
import { EXPLAIN_ONLY, zFor } from "./copytradePatterns.js";
import { condKey, lessonLabel } from "./lessons.js";

const HOUR = 3600_000;
/** News and snapshots of the 24 hours before the entry count. */
export const WINDOW_MS = 24 * HOUR;
/** A source counts as "watched" at the entry only with a snapshot in the 2 hours before it. */
export const COVER_MS = 2 * HOUR;
/** Fewer headlines than this in the window: no news features (too little coverage to say "geen nieuws"). */
export const MIN_NEWS = 10;

export interface NewsFeed { id: string; name: string; url: string }
/** The free crypto news feeds (RSS/Atom, no key). Change the list here. */
export const NEWS_FEEDS: NewsFeed[] = [
  { id: "coindesk", name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
  { id: "cointelegraph", name: "Cointelegraph", url: "https://cointelegraph.com/rss" },
  { id: "theblock", name: "The Block", url: "https://www.theblock.co/rss.xml" },
  { id: "decrypt", name: "Decrypt", url: "https://decrypt.co/feed" },
];

/** CoinGecko's public API (no key; about 5–30 calls a minute) and DexScreener's (60 a minute for boosts/profiles). */
export const SOURCE_URLS = {
  cgTrending: "https://api.coingecko.com/api/v3/search/trending",
  cgGlobal: "https://api.coingecko.com/api/v3/global",
  dexBoostsLatest: "https://api.dexscreener.com/token-boosts/latest/v1",
  dexBoostsTop: "https://api.dexscreener.com/token-boosts/top/v1",
  dexProfiles: "https://api.dexscreener.com/token-profiles/latest/v1",
  dexTokens: "https://api.dexscreener.com/tokens/v1",
} as const;

export const SNAP_KINDS = ["cg_trending", "dex_boosts_latest", "dex_boosts_top", "dex_profiles"] as const;
export type SnapKind = (typeof SNAP_KINDS)[number];
export const BOOST_KINDS: SnapKind[] = ["dex_boosts_latest", "dex_boosts_top"];
/** One marker row per fetch of a social source: without a recent fetch, its feature says nothing. */
export const MARKER_KINDS = ["reddit_fetch", "telegram_fetch", "x_fetch", "x_watch"] as const;
export type MarkerKind = (typeof MARKER_KINDS)[number];
export const SOCIAL_KINDS = ["reddit", "telegram", "x_post"] as const;
/**
 * Grok's warnings (Jarne, 12 Dec): x_warning = an X post warning about a watched coin (rug, scam, hack, …); x_watch = the
 * marker of one question, its coins the ones asked about (so "no warning" is only said of a coin that was asked about).
 */
export const WARN_KINDS = ["x_warning", "x_watch"] as const;
/** Grok asks about X 3 times a day: an X question within the last 24 hours counts as watched. */
export const X_COVER_MS = 24 * 3600_000;

// ---------- news ----------

export interface NewsItem { title: string; link: string; at: Date | null }

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}
const tag = (block: string, name: string) => block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"))?.[1];

/** RSS 2.0 items and Atom entries: title, link and publication time. Anything unreadable is left out. */
export function parseRss(xml: string): NewsItem[] {
  if (typeof xml !== "string") return [];
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>|<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  const out: NewsItem[] = [];
  for (const b of blocks) {
    const title = decode(tag(b, "title") ?? "").slice(0, 300);
    let link = decode(tag(b, "link") ?? "");
    if (!link) {
      const links = [...b.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1]);
      const alt = links.find((a) => /rel=["']alternate["']/i.test(a)) ?? links.find((a) => !/rel=/i.test(a)) ?? links[0];
      link = alt?.match(/href=["']([^"']+)["']/i)?.[1] ?? "";
    }
    const raw = decode(tag(b, "pubDate") ?? tag(b, "published") ?? tag(b, "updated") ?? tag(b, "dc:date") ?? "");
    const t = raw ? Date.parse(raw) : NaN;
    if (!title || !/^https?:\/\//.test(link)) continue;
    out.push({ title, link, at: Number.isFinite(t) ? new Date(t) : null });
  }
  return out;
}

/** The big coins by their names in headlines. */
const NAMES: Record<string, string> = {
  bitcoin: "BTC", ethereum: "ETH", ether: "ETH", solana: "SOL", ripple: "XRP", xrp: "XRP", dogecoin: "DOGE", cardano: "ADA", binance: "BNB", bnb: "BNB",
  avalanche: "AVAX", chainlink: "LINK", polkadot: "DOT", tron: "TRX", litecoin: "LTC", toncoin: "TON", polygon: "POL", hyperliquid: "HYPE", sui: "SUI",
  aptos: "APT", arbitrum: "ARB", optimism: "OP", shiba: "SHIB", pepe: "PEPE", bonk: "BONK", dogwifhat: "WIF", uniswap: "UNI", aave: "AAVE", near: "NEAR",
};
/** The first (main) name per symbol: "ethereum" for ETH, not "ether". */
const COIN_NAME: Record<string, string> = {};
for (const [n, s] of Object.entries(NAMES)) if (n.length >= 4 && !COIN_NAME[s]) COIN_NAME[s] = n;
const BASE_SYMBOLS = new Set(["BTC", "ETH", "SOL", "XRP", "DOGE", "ADA", "BNB", "AVAX", "LINK", "DOT", "TRX", "LTC", "TON", "POL", "HYPE", "SUI", "APT", "ARB", "SHIB", "PEPE", "BONK", "WIF", "UNI", "AAVE", "NEAR", "USDT", "USDC"]);
/** Short words that are also coin symbols: only matched as a cashtag ($THE), never bare. */
const STOP = new Set(["THE", "AND", "FOR", "ARE", "BUT", "NOT", "YOU", "ALL", "NEW", "ONE", "NOW", "TOP", "BIG", "WIN", "SEC", "ETF", "CEO", "USD", "EUR", "API", "DAO", "NFT", "DEX", "CEX", "IRS", "FED", "GDP", "CPI", "AI", "OP", "IT", "GO", "UP", "ON", "IN", "AT", "BY", "TO"]);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The coins a headline names: cashtags, big coin names and known symbols (upper-case), sorted. */
export function extractTickers(title: string, known: Iterable<string> = []): string[] {
  const out = new Set<string>();
  for (const m of title.matchAll(/\$([A-Za-z][A-Za-z0-9]{1,9})\b/g)) out.add(m[1].toUpperCase());
  for (const w of title.toLowerCase().match(/[a-z]+/g) ?? []) if (NAMES[w] && w.length >= 4) out.add(NAMES[w]);
  const syms = new Set([...BASE_SYMBOLS, ...[...known].map((k) => k.toUpperCase())]);
  for (const w of title.match(/\b[A-Z][A-Z0-9]{1,9}\b/g) ?? []) if (syms.has(w) && !STOP.has(w)) out.add(w);
  return [...out].sort();
}

/** Does a headline name this coin: as a cashtag, as its symbol (upper-case, not a common word) or by its name. */
export function mentions(title: string, coin: { symbol: string; name?: string | null }): boolean {
  const sym = coin.symbol.toUpperCase();
  if (!/^[A-Z0-9]{2,12}$/.test(sym)) return false;
  if (new RegExp(`\\$${esc(sym)}\\b`, "i").test(title)) return true;
  if (sym.length >= 3 && !STOP.has(sym) && new RegExp(`(^|[^A-Za-z0-9])${esc(sym)}([^A-Za-z0-9]|$)`).test(title)) return true;
  const name = (coin.name ?? COIN_NAME[sym] ?? "").trim();
  return name.length >= 4 && new RegExp(`\\b${esc(name)}\\b`, "i").test(title);
}

const POS = ["surg", "soar", "rall", "jump", "gain", "bull", "record", "high", "approv", "adopt", "launch", "partner", "upgrad", "inflow", "rise", "rises", "rising", "rebound", "breakout", "boost", "win", "milestone", "all-time"];
const NEG = ["crash", "plung", "drop", "fall", "slump", "bear", "hack", "exploit", "lawsuit", "sue", "ban", "fraud", "scam", "rug", "outflow", "sell-off", "selloff", "liquidat", "declin", "warn", "probe", "charg", "delist", "bankrupt", "loss", "tumbl", "sink", "fear", "attack", "stolen", "drain", "collaps", "halt"];

/** A cheap sentiment score of one headline from a small keyword list: −1 (only bad words) to +1 (only good words), 0 = none. */
export function headlineSentiment(title: string): number {
  const words = title.toLowerCase().match(/[a-z][a-z-]*/g) ?? [];
  let p = 0, n = 0;
  for (const w of words) {
    if (NEG.some((s) => w.startsWith(s))) n++;
    else if (POS.some((s) => w.startsWith(s))) p++;
  }
  return p + n ? (p - n) / (p + n) : 0;
}
export const sentimentBucket = (s: number) => (s > 0.1 ? "positief" : s < -0.1 ? "negatief" : "neutraal");

// ---------- CoinGecko and DexScreener ----------

const num = (v: unknown) => (v == null || v === "" ? NaN : Number(v));
const fin = (v: unknown): number | null => (Number.isFinite(num(v)) ? num(v) : null);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export interface TrendingCoin { id: string; name: string; symbol: string; rank: number | null; pos: number }
/** /search/trending: { coins: [{ item: { id, name, symbol, market_cap_rank } }] }. */
export function parseCgTrending(raw: unknown): TrendingCoin[] {
  const coins = obj(raw).coins;
  if (!Array.isArray(coins)) return [];
  return coins.flatMap((c, i) => {
    const it = obj(obj(c).item);
    if (typeof it.id !== "string" || typeof it.symbol !== "string" || !it.symbol) return [];
    return [{ id: it.id, name: String(it.name ?? it.id), symbol: it.symbol.toUpperCase(), rank: fin(it.market_cap_rank), pos: i + 1 }];
  });
}

export interface GlobalMarket { mcapChange24h: number; btcDominance: number | null; totalMcapUsd: number | null }
/** /global: the whole crypto market's change over 24 hours and BTC's share. */
export function parseCgGlobal(raw: unknown): GlobalMarket | null {
  const d = obj(obj(raw).data);
  const ch = fin(d.market_cap_change_percentage_24h_usd);
  if (ch == null) return null;
  return { mcapChange24h: ch, btcDominance: fin(obj(d.market_cap_percentage).btc), totalMcapUsd: fin(obj(d.total_market_cap).usd) };
}

const listOf = (raw: unknown): unknown[] => {
  if (Array.isArray(raw)) return raw;
  const o = obj(raw);
  if (typeof o.tokenAddress === "string") return [o];
  return (Object.values(o).find(Array.isArray) as unknown[] | undefined) ?? [];
};

export interface Boost { chain: string; address: string; amount: number | null; total: number | null }
/** /token-boosts/latest|top/v1: paid promotion of a token on DexScreener. */
export function parseDexBoosts(raw: unknown): Boost[] {
  return listOf(raw).flatMap((x) => {
    const o = obj(x);
    if (typeof o.chainId !== "string" || typeof o.tokenAddress !== "string" || !o.tokenAddress) return [];
    return [{ chain: o.chainId, address: o.tokenAddress.toLowerCase(), amount: fin(o.amount), total: fin(o.totalAmount) }];
  });
}

export interface Profile { chain: string; address: string; links: number }
/** /token-profiles/latest/v1: tokens that (paid to) set up a profile with links. */
export function parseDexProfiles(raw: unknown): Profile[] {
  return listOf(raw).flatMap((x) => {
    const o = obj(x);
    if (typeof o.chainId !== "string" || typeof o.tokenAddress !== "string" || !o.tokenAddress) return [];
    return [{ chain: o.chainId, address: o.tokenAddress.toLowerCase(), links: Array.isArray(o.links) ? o.links.length : 0 }];
  });
}

export interface PairInfo {
  /** The pair's own address (for price history at GeckoTerminal) */
  address: string | null;
  createdAt: number | null;
  liquidityUsd: number | null;
  volume24h: number | null;
  volume1h: number | null;
  buysH1: number | null; sellsH1: number | null; buysH24: number | null; sellsH24: number | null;
  change1h: number | null; change24h: number | null;
  websites: number; socials: number; boosts: number;
  fdv: number | null;
}

/** One DexScreener pair (tokens/v1 or latest/dex/pairs): the facts the learning trader uses. */
export function parsePairInfo(raw: unknown): PairInfo | null {
  if (!raw || typeof raw !== "object") return null;
  const p = obj(raw);
  const tx = obj(p.txns);
  const info = obj(p.info);
  return {
    address: typeof p.pairAddress === "string" && p.pairAddress ? p.pairAddress : null,
    createdAt: fin(p.pairCreatedAt), liquidityUsd: fin(obj(p.liquidity).usd), volume24h: fin(obj(p.volume).h24), volume1h: fin(obj(p.volume).h1),
    buysH1: fin(obj(tx.h1).buys), sellsH1: fin(obj(tx.h1).sells), buysH24: fin(obj(tx.h24).buys), sellsH24: fin(obj(tx.h24).sells),
    change1h: fin(obj(p.priceChange).h1), change24h: fin(obj(p.priceChange).h24),
    websites: Array.isArray(info.websites) ? info.websites.length : 0, socials: Array.isArray(info.socials) ? info.socials.length : 0,
    boosts: fin(obj(p.boosts).active) ?? 0, fdv: fin(p.fdv),
  };
}

/** Buyers against sellers: more buys than sells by 30%, more sells, or about even (the last hour, else the last day). */
export function buySellBucket(p: Pick<PairInfo, "buysH1" | "sellsH1" | "buysH24" | "sellsH24">): string | undefined {
  const pick = (b: number | null, s: number | null) => (b != null && s != null && b + s >= 10 ? [b, s] : null);
  const bs = pick(p.buysH1, p.sellsH1) ?? pick(p.buysH24, p.sellsH24);
  if (!bs) return undefined;
  const r = bs[0] / Math.max(1, bs[1]);
  return r > 1.3 ? "kopers" : r < 1 / 1.3 ? "verkopers" : "gelijk";
}

/** A pair's features at the moment it is priced for a signal (the same response that gives the entry price). */
export function pairFeatures(p: PairInfo): Record<string, string> {
  const out: Record<string, string> = { socials: p.websites + p.socials > 0 ? "ja" : "nee" };
  const k = buySellBucket(p);
  if (k) out.kopers = k;
  if (p.liquidityUsd && p.liquidityUsd > 0 && p.volume24h != null) {
    const r = p.volume24h / p.liquidityUsd;
    out.omloop = r < 0.5 ? "laag" : r <= 3 ? "normaal" : "hoog";
  }
  if (p.boosts > 0) out.dexboost = "ja";
  return out;
}

/** A coin's searchable keys: its token address (lower-case) and its symbol (upper-case). */
export function coinKeys(c: { symbol: string; label?: string | null }): string[] {
  const out: string[] = [];
  if (/^[0-9A-Za-z]{20,}$/.test(c.symbol)) out.push(c.symbol.toLowerCase());
  const sym = (c.label ?? (c.symbol.length <= 12 ? c.symbol : "")).toUpperCase();
  if (/^[A-Z0-9]{2,12}$/.test(sym)) out.push(sym);
  return out;
}

// ---------- features at entry ----------

/**
 * Does a warning (or a watch marker) name this coin? An on-chain coin by its contract when the warning has one, else by
 * its ticker; a Hyperliquid coin by its ticker.
 */
export function warningMatches(w: { ticker?: unknown; contract?: unknown }, coin: { symbol: string; label?: string | null; chain?: string | null }): boolean {
  const onChain = coin.chain !== "hyperliquid" && /^[0-9A-Za-z]{20,}$/.test(coin.symbol);
  const contract = typeof w.contract === "string" && w.contract ? w.contract.toLowerCase() : null;
  if (onChain && contract) return contract === coin.symbol.toLowerCase();
  const sym = (coin.label ?? (onChain ? "" : coin.symbol)).toUpperCase();
  return Boolean(sym) && typeof w.ticker === "string" && w.ticker.toUpperCase() === sym;
}

export interface SignalRow { kind?: string; knownAt: Date; value: unknown }
export interface OutsideRows {
  /** Per snapshot source (and per social fetch marker): was there one in the 2 hours before the entry */
  covered: Partial<Record<SnapKind | MarkerKind, boolean>>;
  /** Snapshots of the 24 hours before the entry that name this coin */
  hits: SignalRow[];
  /** Headlines of the 24 hours before the entry */
  news: SignalRow[];
  /** The latest global-market snapshot before the entry */
  global: SignalRow | null;
  /** Reddit posts, Telegram channel posts, X mentions, X warnings and Grok's watch markers of the 24 hours before the entry */
  social?: (SignalRow & { coins?: string[] })[];
  /** The trader's own confirmed web findings (two independent sites) of the 24 hours before the entry (16 Dec) */
  research?: (SignalRow & { coins?: string[] })[];
}
export interface CoinRef { symbol: string; label?: string | null; chain?: string | null; name?: string | null }

const known = (r: { knownAt: Date }, at: number, span: number) => r.knownAt.getTime() <= at && r.knownAt.getTime() >= at - span;
const items = (v: unknown) => (Array.isArray(obj(v).items) ? (obj(v).items as Record<string, unknown>[]) : []);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/**
 * The outside features of a coin at `at`, only from rows known before it (rows known later are ignored even when passed):
 * cg (CoinGecko trending), dexboost / dexprofiel (DexScreener), nieuws / nieuwstoon (headlines naming the coin and their
 * tone), marktnieuws (the tone of all headlines), markt24u (the whole market over 24 hours).
 */
export function outsideFeatures(rows: OutsideRows, coin: CoinRef, at: Date): Record<string, string> {
  const t = at.getTime();
  const out: Record<string, string> = {};
  const sym = (coin.label ?? coin.symbol).toUpperCase();
  const onChain = coin.chain !== "hyperliquid" && /^[0-9A-Za-z]{2,}$/.test(coin.symbol);
  const addr = coin.symbol.toLowerCase();
  const hits = rows.hits.filter((r) => known(r, t, WINDOW_MS));
  const hitIn = (kinds: SnapKind[], match: (it: Record<string, unknown>) => boolean) => hits.some((r) => kinds.includes(r.kind as SnapKind) && items(r.value).some(match));
  if (rows.covered.cg_trending) out.cg = hitIn(["cg_trending"], (it) => String(it.symbol ?? "").toUpperCase() === sym) ? "trending" : "niet";
  if (onChain && coin.chain !== undefined) {
    if (rows.covered.dex_boosts_latest || rows.covered.dex_boosts_top) out.dexboost = hitIn(BOOST_KINDS, (it) => String(it.address ?? "") === addr) ? "ja" : "nee";
    if (rows.covered.dex_profiles) out.dexprofiel = hitIn(["dex_profiles"], (it) => String(it.address ?? "") === addr) ? "ja" : "nee";
  }
  const news = rows.news.filter((r) => known(r, t, WINDOW_MS)).map((r) => obj(r.value)).filter((v) => typeof v.title === "string");
  if (news.length >= MIN_NEWS) {
    const tone = (v: Record<string, unknown>) => (Number.isFinite(Number(v.sentiment)) ? Number(v.sentiment) : headlineSentiment(String(v.title)));
    const mine = news.filter((v) => mentions(String(v.title), { symbol: sym, name: coin.name }));
    out.nieuws = mine.length === 0 ? "geen" : mine.length <= 2 ? "1-2" : "3+";
    if (mine.length) out.nieuwstoon = sentimentBucket(mean(mine.map(tone)));
    out.marktnieuws = sentimentBucket(mean(news.map(tone)));
  }
  const g = rows.global && known(rows.global, t, COVER_MS) ? fin(obj(rows.global.value).mcapChange24h) : null;
  if (g != null) out.markt24u = g > 2 ? "op" : g < -2 ? "af" : "vlak";
  // How long it has been paid-promoted (boost or profile): since the first snapshot that showed it, within the window.
  if (onChain) {
    const promo = hits.filter((r) => [...BOOST_KINDS, "dex_profiles"].includes(r.kind as SnapKind) && items(r.value).some((it) => String(it.address ?? "") === addr));
    if (promo.length) {
      const h = (t - Math.min(...promo.map((r) => r.knownAt.getTime()))) / HOUR;
      out.promotijd = h < 1 ? "<1u" : h <= 6 ? "1-6u" : ">6u";
    }
  }
  // Social mentions: Reddit (last hour or last day), public Telegram channels, X accounts found by Grok.
  const social = (rows.social ?? []).filter((r) => known(r, t, WINDOW_MS));
  const said = (kind: string, field: string) => social.filter((r) => r.kind === kind && mentions(String(obj(r.value)[field] ?? ""), { symbol: sym, name: coin.name }));
  if (rows.covered.reddit_fetch) {
    const red = said("reddit", "title");
    out.reddit = red.some((r) => r.knownAt.getTime() >= t - HOUR) ? "1u" : red.length ? "24u" : "geen";
  }
  if (rows.covered.telegram_fetch) out.telegram = said("telegram", "text").length ? "genoemd" : "geen";
  if (rows.covered.x_fetch) {
    const xs = social.filter((r) => r.kind === "x_post" && ((r.coins ?? []).includes(sym) || (onChain && (r.coins ?? []).includes(addr)) || String(obj(r.value).ticker ?? "").toUpperCase() === sym));
    out.x = !xs.length ? "geen" : xs.some((r) => Number(obj(r.value).followers ?? 0) >= 100_000) ? "groot" : "genoemd";
  }
  // A warning on X about this coin known before the entry (24 hours); "nee" only when Grok was asked about this coin.
  const ref = { symbol: coin.symbol, label: coin.label, chain: coin.chain };
  if (social.some((r) => r.kind === "x_warning" && warningMatches(obj(r.value), ref))) out.xwaarschuwing = "ja";
  else if (social.some((r) => r.kind === "x_watch" && ((obj(r.value).watch as unknown[] | undefined) ?? []).some((w) => warningMatches(obj(w), ref)))) out.xwaarschuwing = "nee";
  // The trader's own web research (16 Dec): only findings two independent sites confirmed; a warning outweighs good news.
  // Research covers only the coins it asked about, so no finding says nothing (no "nee").
  const mine = (rows.research ?? []).filter((r) => known(r, t, WINDOW_MS) && ((r.coins ?? []).includes(sym) || (onChain && (r.coins ?? []).includes(addr))));
  if (mine.some((r) => obj(r.value).type === "warning")) out.onderzoek = "waarschuwing";
  else if (mine.some((r) => obj(r.value).type === "positive")) out.onderzoek = "positief";
  return out;
}

// ---------- Reddit, Telegram, prices afterwards ----------

/** The public subreddits read for mentions (Reddit's public JSON, no key; it may answer 403/429, then we skip). */
export const REDDIT_SUBS = ["CryptoCurrency", "SolanaMemeCoins", "CryptoMoonShots"];

export interface RedditPost { id: string; title: string; sub: string; at: Date }
/** /r/<sub>/new.json: { data: { children: [{ data: { id, title, subreddit, created_utc } }] } }. */
export function parseRedditListing(raw: unknown): RedditPost[] {
  const kids = obj(obj(raw).data).children;
  if (!Array.isArray(kids)) return [];
  return kids.flatMap((k) => {
    const d = obj(obj(k).data);
    const ts = fin(d.created_utc);
    if (typeof d.id !== "string" || typeof d.title !== "string" || ts == null) return [];
    return [{ id: d.id, title: d.title.slice(0, 300), sub: String(d.subreddit ?? ""), at: new Date(ts * 1000) }];
  });
}

export interface TelegramPost { id: string; text: string; at: Date }
/** A public channel's web preview (t.me/s/<channel>): each message's id, text and time. */
export function parseTelegramPreview(html: string): TelegramPost[] {
  if (typeof html !== "string") return [];
  const parts = html.split(/(?=<div class="tgme_widget_message\b[^"]*" data-post=")/).filter((p) => p.includes("data-post="));
  return parts.flatMap((p) => {
    const id = p.match(/data-post="([^"]+)"/)?.[1];
    const body = p.match(/<div class="tgme_widget_message_text[^"]*">([\s\S]*?)<\/div>/)?.[1];
    const when = Date.parse(p.match(/<time[^>]*datetime="([^"]+)"/)?.[1] ?? "");
    if (!id || body == null || !Number.isFinite(when)) return [];
    return [{ id, text: decode(body).slice(0, 500), at: new Date(when) }];
  });
}

export interface HourCandle { t: number; o: number; h: number; l: number; c: number }
/** GeckoTerminal /ohlcv/hour: { data: { attributes: { ohlcv_list: [[ts sec, o, h, l, c, v]] } } }, newest first. */
export function parseGeckoOhlcv(raw: unknown): HourCandle[] {
  const list = obj(obj(obj(raw).data).attributes).ohlcv_list;
  if (!Array.isArray(list)) return [];
  return list.flatMap((x) => {
    if (!Array.isArray(x)) return [];
    const [t, o, h, l, c] = x.map(Number);
    return [t, o, h, l, c].every(Number.isFinite) && c > 0 ? [{ t: t * 1000, o, h, l, c }] : [];
  }).sort((a, b) => a.t - b.t);
}

/** GeckoTerminal's network id for a DexScreener chain id. */
const GECKO: Record<string, string> = { solana: "solana", ethereum: "eth", base: "base", bsc: "bsc", arbitrum: "arbitrum", polygon: "polygon_pos", avalanche: "avax", optimism: "optimism" };
export const geckoNetwork = (dexChainId: string) => GECKO[dexChainId] ?? null;

/** The price `hours` after `at`: the close of the hourly candle that closed nearest to that moment (within half an hour). */
export function priceAfter(candles: { t: number; c: number }[], at: Date, hours: number): number | null {
  const target = at.getTime() + hours * HOUR;
  let best: { d: number; c: number } | null = null;
  for (const k of candles) {
    const d = Math.abs(k.t + HOUR - target);
    if (d <= HOUR / 2 && (!best || d < best.d)) best = { d, c: k.c };
  }
  return best?.c ?? null;
}

export interface AfterRow { groups: string[]; r1: number | null; r24: number | null }
export interface AfterGroup { group: string; n: number; up1: number; median1: number | null; n24: number; median24: number | null; keptRising: number; dumped: number; verdict: string }
/** A dump: 30% or more below the entry price after 24 hours. */
export const DUMP = -0.3;
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const v = [...xs].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

/**
 * Per source (promotion or mention at entry): how the coin moved 1 and 24 hours after the signal (market price, before
 * costs). Do promoted or mentioned coins keep rising after the first hour, or dump?
 */
export function afterStudy(rows: AfterRow[]): AfterGroup[] {
  const names = [...new Set(rows.flatMap((r) => r.groups))];
  return names.map((group) => {
    const g = rows.filter((r) => r.groups.includes(group) && r.r1 != null);
    const with24 = g.filter((r) => r.r24 != null);
    const up = g.filter((r) => r.r1! > 0);
    const kept = up.filter((r) => r.r24 != null && r.r24 > r.r1!).length;
    const dumped = with24.filter((r) => r.r24! <= DUMP).length;
    const m1 = median(g.map((r) => r.r1!));
    const m24 = median(with24.map((r) => r.r24!));
    const p = (x: number | null) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(Math.round(x * 100))}%`);
    const verdict = `na 1 uur ${up.length} van de ${g.length} hoger (mediaan ${p(m1)}); daarvan ${kept} na 24 uur nog hoger; ${dumped} van de ${with24.length} dumpt na 24 uur (−30% of meer, mediaan ${p(m24)})` +
      (g.length < 10 ? " — te weinig om iets te besluiten" : "");
    return { group, n: g.length, up1: up.length, median1: m1, n24: with24.length, median24: m24, keptRising: kept, dumped, verdict };
  }).sort((a, b) => b.n - a.n);
}

/** The groups a journaled signal belongs to, by what promoted or mentioned it at entry. */
export function promoGroups(f: Record<string, string>): string[] {
  const g: string[] = [];
  if (f.dexboost === "ja") g.push("DexScreener-boost");
  if (f.dexprofiel === "ja") g.push("DexScreener-profiel");
  if (f.cg === "trending") g.push("CoinGecko trending");
  if (f.nieuws && f.nieuws !== "geen") g.push("in het nieuws");
  if (f.reddit && f.reddit !== "geen") g.push("genoemd op Reddit");
  if (f.telegram === "genoemd") g.push("genoemd op Telegram");
  if (f.x && f.x !== "geen") g.push("genoemd op X");
  const watched = ["dexboost", "cg", "nieuws", "reddit", "telegram", "x"].some((k) => k in f);
  return g.length ? g : watched ? ["geen promotie of vermelding"] : [];
}

/** The outside features: the scoring model and the lessons use them like any other feature known at entry. */
export { OUTSIDE_DIMS } from "./copytradePatterns.js";
/** Features that a snapshot recomputes honestly afterwards (rows known before the entry); pair features cannot be. */
export const SNAPSHOT_DIMS = new Set(["cg", "dexboost", "dexprofiel", "nieuws", "nieuwstoon", "marktnieuws", "markt24u", "promotijd", "reddit", "telegram", "x", "xwaarschuwing", "onderzoek"]);

// ---------- retro study ----------

export interface RetroTrade {
  id: string;
  label: string;
  market: string | null;
  ret: number;
  at: string;
  /** Features known at the time of entry (journal + snapshots known before the entry + pair age) */
  then: Record<string, string>;
  /** Facts only known now (fetched today): never usable as a lesson */
  now: Record<string, string>;
  /** Readable lines for the dashboard */
  facts: string[];
}
export interface RetroDiff { key: string; label: string; winners: number; losers: number; wShare: number; lShare: number; diff: number; sure: boolean }
export interface RetroResult {
  days: number;
  winners: number;
  losers: number;
  then: RetroDiff[];
  now: RetroDiff[];
  candidates: { key: string; direction: "win" | "lose"; why: string }[];
  conclusion: string;
}

/** Feature values that differ by at least this share between skipped winners and skipped losers are reported. */
export const RETRO_MIN_DIFF = 0.2;
const MAX_CANDIDATES = 5;

function diffs(winners: RetroTrade[], losers: RetroTrade[], pick: (t: RetroTrade) => Record<string, string>): RetroDiff[] {
  const count = (list: RetroTrade[]) => {
    const m = new Map<string, number>();
    for (const t of list) for (const [k, v] of Object.entries(pick(t))) if (!EXPLAIN_ONLY.has(k) && v) m.set(`${k}=${v}`, (m.get(`${k}=${v}`) ?? 0) + 1);
    return m;
  };
  const w = count(winners), l = count(losers);
  const keys = new Set([...w.keys(), ...l.keys()]);
  // Against luck over every value compared (Bonferroni), as the pattern study does.
  const z = zFor(0.05 / Math.max(1, keys.size));
  const nw = winners.length, nl = losers.length;
  return [...keys].map((key) => {
    const a = w.get(key) ?? 0, b = l.get(key) ?? 0;
    const pw = nw ? a / nw : 0, pl = nl ? b / nl : 0;
    const p = (a + b) / Math.max(1, nw + nl);
    const se = Math.sqrt(p * (1 - p) * (1 / Math.max(1, nw) + 1 / Math.max(1, nl)));
    return { key, label: retroLabel(key), winners: a, losers: b, wShare: pw, lShare: pl, diff: pw - pl, sure: se > 0 && Math.abs(pw - pl) / se >= z };
  })
    .filter((d) => Math.abs(d.diff) >= RETRO_MIN_DIFF && (d.diff > 0 ? d.winners : d.losers) >= Math.min(2, d.diff > 0 ? nw : nl))
    .sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff) || y.diff - x.diff || x.key.localeCompare(y.key));
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Facts only known now carry "_nu" in their name ("socials_nu=ja"): labelled like the feature, with "(nu)". */
export const NOW_SUFFIX = "_nu";
export function retroLabel(key: string): string {
  const [dim, value] = key.split("=");
  if (!dim.endsWith(NOW_SUFFIX)) return lessonLabel(key);
  const base = dim.slice(0, -NOW_SUFFIX.length);
  return `${lessonLabel(`${base === "boost" ? "dexboost" : base}=${value}`)} (nu)`;
}

/**
 * Skipped big winners against skipped losers (both judged out-of-sample): which values known at the time set them apart,
 * and which only show now. Only the known-then differences become candidate lessons; the walk-forward test decides.
 */
export function retroStudy(i: { winners: RetroTrade[]; losers: RetroTrade[]; days: number }): RetroResult {
  const { winners, losers } = i;
  const then = diffs(winners, losers, (t) => t.then);
  const thenKeys = new Set(then.map((d) => d.key));
  const now = diffs(winners, losers, (t) => t.now).filter((d) => !thenKeys.has(d.key));
  const enough = winners.length >= 3 && losers.length >= 3;
  const candidates: RetroResult["candidates"] = [];
  if (enough) {
    const usedDims = new Set<string>();
    for (const d of then) {
      const [dim, value] = d.key.split("=");
      if (dim === "market" || usedDims.has(dim) || (d.diff > 0 ? d.winners : d.losers) < 3) continue;
      const group = (d.diff > 0 ? winners : losers).filter((t) => t.then[dim] === value);
      const markets = new Set(group.map((t) => t.then.market ?? t.market ?? ""));
      const m = markets.size === 1 ? [...markets][0] : "";
      const key = condKey([{ dim, value }, ...(m ? [{ dim: "market", value: m }] : [])]);
      usedDims.add(dim);
      candidates.push({ key, direction: d.diff > 0 ? "win" : "lose", why: `retro-studie: ${d.label} bij ${d.winners} van de ${winners.length} gemiste winnaars tegen ${d.losers} van de ${losers.length} overgeslagen verliezers` });
      if (candidates.length >= MAX_CANDIDATES) break;
    }
  }
  const line = (d: RetroDiff) => `${d.label} (${d.winners} van ${winners.length} tegen ${d.losers} van ${losers.length}${d.sure ? "" : ", kan toeval zijn"})`;
  const nowNote = now.length ? ` Alleen nu bekend, dus niet bruikbaar als les: ${now.slice(0, 3).map(line).join("; ")}.` : "";
  const tail = " Kandidaat-lessen tellen pas als ze op latere trades standhouden (walk-forward, met de valbeveiliging).";
  let conclusion: string;
  if (!winners.length) conclusion = `Geen overgeslagen winnaar boven +50% in de laatste ${i.days} dagen: niets te bestuderen.`;
  else if (!enough) conclusion = `Te weinig om iets te besluiten: ${winners.length} gemiste winnaar(s) en ${losers.length} overgeslagen verliezer(s) (minstens 3 van elk nodig).${nowNote}`;
  else if (!then.length) conclusion = `Niets dat bij instap bekend was, onderscheidde de ${winners.length} gemiste winnaars van de ${losers.length} overgeslagen verliezers: dat lijkt geluk, of de informatie ontbrak toen.${nowNote}`;
  else {
    const up = then.filter((d) => d.diff > 0).slice(0, 3), down = then.filter((d) => d.diff < 0).slice(0, 3);
    conclusion = `Bekend bij instap en vaker bij de gemiste winnaars: ${up.map(line).join("; ") || "niets"}.` +
      ` Vaker bij de overgeslagen verliezers: ${down.map(line).join("; ") || "niets"}.${nowNote}${tail}`;
  }
  return { days: i.days, winners: winners.length, losers: losers.length, then, now, candidates, conclusion };
}

/** Readable share, for the dashboard and the log. */
export const shareText = (d: RetroDiff) => `${pct(d.wShare)} tegen ${pct(d.lShare)}`;

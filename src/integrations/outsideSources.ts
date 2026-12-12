// Free public outside information for the learning trader (Jarne, 12 Dec): crypto news RSS (CoinDesk, Cointelegraph,
// The Block, Decrypt), CoinGecko's public API and DexScreener's public API. No account, no key, no money. Read-only.
// Each call has a timeout; HTTP 429 says "te veel aanvragen" so callers can back off.
import {
  type HourCandle, parseGeckoOhlcv, parseRedditListing, parseTelegramPreview, type RedditPost, type TelegramPost,
  type Boost, type GlobalMarket, type NewsFeed, type NewsItem, type PairInfo, type Profile, SOURCE_URLS, type TrendingCoin,
  parseCgGlobal, parseCgTrending, parseDexBoosts, parseDexProfiles, parsePairInfo, parseRss,
} from "../lib/outside.js";

const UA = { "user-agent": "Mozilla/5.0 (compatible; BrainReader/1.0)", accept: "application/json, application/rss+xml, application/xml;q=0.9, */*;q=0.8" };

async function get(url: string, what: string, fetchImpl: typeof fetch, timeoutMs = 20_000): Promise<Response> {
  const res = await fetchImpl(url, { headers: UA, signal: AbortSignal.timeout(timeoutMs) });
  if (res.status === 429) throw new Error(`${what}: te veel aanvragen (429), later opnieuw.`);
  if (!res.ok) throw new Error(`${what} ophalen mislukt (HTTP ${res.status}).`);
  return res;
}
const json = async (res: Response) => res.json().catch(() => null);

export async function fetchNewsFeed(feed: NewsFeed, fetchImpl: typeof fetch = fetch): Promise<NewsItem[]> {
  const res = await get(feed.url, `Nieuws ${feed.name}`, fetchImpl);
  const items = parseRss(await res.text());
  if (!items.length) throw new Error(`Nieuws ${feed.name}: geen berichten in de feed (formaat veranderd?).`);
  return items;
}

export async function fetchCgTrending(fetchImpl: typeof fetch = fetch): Promise<TrendingCoin[]> {
  const list = parseCgTrending(await json(await get(SOURCE_URLS.cgTrending, "CoinGecko trending", fetchImpl)));
  if (!list.length) throw new Error("CoinGecko trending: onverwacht antwoord (geen coins).");
  return list;
}

export async function fetchCgGlobal(fetchImpl: typeof fetch = fetch): Promise<GlobalMarket> {
  const g = parseCgGlobal(await json(await get(SOURCE_URLS.cgGlobal, "CoinGecko markt", fetchImpl)));
  if (!g) throw new Error("CoinGecko markt: onverwacht antwoord.");
  return g;
}

export async function fetchDexBoosts(which: "latest" | "top", fetchImpl: typeof fetch = fetch): Promise<Boost[]> {
  return parseDexBoosts(await json(await get(which === "latest" ? SOURCE_URLS.dexBoostsLatest : SOURCE_URLS.dexBoostsTop, `DexScreener boosts (${which})`, fetchImpl)));
}

export async function fetchDexProfiles(fetchImpl: typeof fetch = fetch): Promise<Profile[]> {
  return parseDexProfiles(await json(await get(SOURCE_URLS.dexProfiles, "DexScreener profielen", fetchImpl)));
}

/** The most liquid pair per token (up to 30 tokens of one chain), keyed by lower-case address. Unknown tokens are absent. */
export async function fetchDexPairs(dexChainId: string, addresses: string[], fetchImpl: typeof fetch = fetch): Promise<Map<string, PairInfo>> {
  const out = new Map<string, PairInfo>();
  if (!addresses.length) return out;
  const raw = await json(await get(`${SOURCE_URLS.dexTokens}/${dexChainId}/${addresses.slice(0, 30).join(",")}`, "DexScreener paren", fetchImpl));
  for (const p of Array.isArray(raw) ? raw : []) {
    const addr = (p as { baseToken?: { address?: string } })?.baseToken?.address?.toLowerCase();
    const info = parsePairInfo(p);
    if (!addr || !info) continue;
    const seen = out.get(addr);
    if (!seen || (info.liquidityUsd ?? 0) > (seen.liquidityUsd ?? 0)) out.set(addr, info);
  }
  return out;
}

/** A generic, polite User-Agent for Reddit (it asks for a descriptive one); never anything personal. */
const REDDIT_UA = "web:brain-market-reader:v1.0 (read-only research bot)";

/** The newest posts of a public subreddit (Reddit's public JSON). 403/429 fail softly at the caller. */
export async function fetchRedditNew(sub: string, fetchImpl: typeof fetch = fetch): Promise<RedditPost[]> {
  const res = await fetchImpl(`https://www.reddit.com/r/${encodeURIComponent(sub)}/new.json?limit=100&raw_json=1`, { headers: { "user-agent": REDDIT_UA, accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (res.status === 403 || res.status === 429) throw new Error(`Reddit r/${sub}: geweigerd of te veel aanvragen (HTTP ${res.status}), later opnieuw.`);
  if (!res.ok) throw new Error(`Reddit r/${sub} ophalen mislukt (HTTP ${res.status}).`);
  return parseRedditListing(await json(res));
}

/** A public Telegram channel's web preview (t.me/s/<channel>): its latest messages. */
export async function fetchTelegramPreview(channel: string, fetchImpl: typeof fetch = fetch): Promise<TelegramPost[]> {
  const name = channel.replace(/^@/, "").replace(/^https?:\/\/t\.me\/(s\/)?/, "");
  if (!/^\w{4,64}$/.test(name)) throw new Error(`Telegram-kanaal "${channel}" is geen geldige naam.`);
  const res = await get(`https://t.me/s/${name}`, `Telegram ${name}`, fetchImpl);
  return parseTelegramPreview(await res.text());
}

/** Hourly candles of a pool at GeckoTerminal (free, no key, about 30 calls a minute), up to `before`. */
export async function fetchGeckoCandles(network: string, pool: string, before: Date, fetchImpl: typeof fetch = fetch): Promise<HourCandle[]> {
  const ts = Math.floor(before.getTime() / 1000);
  const res = await get(`https://api.geckoterminal.com/api/v2/networks/${network}/pools/${pool}/ohlcv/hour?aggregate=1&limit=40&before_timestamp=${ts}&currency=usd`, "GeckoTerminal koersen", fetchImpl);
  return parseGeckoOhlcv(await json(res));
}

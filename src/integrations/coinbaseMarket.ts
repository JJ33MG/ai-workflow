// Coinbase public market data (Jarne, 9 Dec): prices and daily candles for the crypto report. No key, no account:
// only the public Advanced Trade endpoints are read. Nothing here can place an order.
// Shapes checked against docs.cdp.coinbase.com (List Public Products, Get Public Product Candles), 9 Dec 2026:
// products[] { product_id, price, volume_24h (base), approximate_quote_24h_volume, price_percentage_change_24h,
// base_currency_id, quote_currency_id, status, is_disabled, trading_disabled, view_only };
// candles[] { start (unix seconds), low, high, open, close, volume } as strings, newest first, at most 350 per call.
const BASE = "https://api.coinbase.com/api/v3/brokerage/market";
const DAY_MS = 86_400_000;
/** Candles per call: Coinbase allows 350; stay under it. */
export const CANDLES_PER_CALL = 300;

export interface MarketProduct { productId: string; base: string; quote: string; price: number; volumeEur: number; change24h: number | null }
export interface Candle { day: string; open: number; high: number; low: number; close: number; volume: number }

/** Coins pegged to a currency: their "trend" says nothing, so they are left out of the ranking. */
export const STABLECOINS = new Set(["USDC", "USDT", "EURC", "DAI", "PYUSD", "GUSD", "PAX", "USDP", "TUSD", "EURT", "USDS", "FDUSD", "RLUSD"]);

const num = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace("%", ""));
  return Number.isFinite(n) ? n : null;
};

export const dayOfUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The EUR spot products that trade now, biggest 24h euro volume first. Anything odd is skipped, never thrown. */
export function parseProducts(json: unknown): MarketProduct[] {
  const list = (json as { products?: unknown[] } | null)?.products;
  if (!Array.isArray(list)) return [];
  const out: MarketProduct[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const p = raw as Record<string, unknown>;
    const productId = String(p.product_id ?? "");
    const [b, q] = productId.split("-");
    const base = String(p.base_currency_id ?? b ?? "").toUpperCase();
    const quote = String(p.quote_currency_id ?? q ?? "").toUpperCase();
    if (!productId || quote !== "EUR" || !base) continue;
    if (p.is_disabled === true || p.trading_disabled === true || p.view_only === true) continue;
    if (p.status != null && String(p.status).toLowerCase() !== "online") continue;
    const price = num(p.price);
    if (price == null || price <= 0) continue;
    const quoteVol = num(p.approximate_quote_24h_volume);
    const baseVol = num(p.volume_24h);
    const volumeEur = quoteVol ?? (baseVol != null ? baseVol * price : 0);
    const ch = num(p.price_percentage_change_24h);
    out.push({ productId, base, quote, price, volumeEur, change24h: ch == null ? null : ch / 100 });
  }
  return out.sort((a, b) => b.volumeEur - a.volumeEur);
}

/** Which coins to follow: the top by euro volume (no stablecoins), always BTC and ETH, and every coin Jarne holds. */
export function pickUniverse(products: MarketProduct[], held: string[] = [], top = 25): string[] {
  const ids = new Set(products.map((p) => p.productId));
  const chosen: string[] = [];
  const add = (id: string) => { if (ids.has(id) && !chosen.includes(id)) chosen.push(id); };
  add("BTC-EUR");
  add("ETH-EUR");
  for (const p of products) if (chosen.length < top && !STABLECOINS.has(p.base)) add(p.productId);
  for (const a of held) if (!STABLECOINS.has(a.toUpperCase())) add(`${a.toUpperCase()}-EUR`);
  return chosen;
}

/** Daily candles, oldest first, one per UTC day. Accepts the documented objects and the older [t, l, h, o, c, v] arrays. */
export function parseCandles(json: unknown): Candle[] {
  const list = (json as { candles?: unknown[] } | null)?.candles;
  if (!Array.isArray(list)) return [];
  const byDay = new Map<string, Candle>();
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    let t: number | null, low: number | null, high: number | null, open: number | null, close: number | null, volume: number | null;
    if (Array.isArray(raw)) [t, low, high, open, close, volume] = raw.map(num) as (number | null)[];
    else {
      const c = raw as Record<string, unknown>;
      [t, low, high, open, close, volume] = [c.start, c.low, c.high, c.open, c.close, c.volume].map(num);
    }
    if (t == null || close == null || close <= 0) continue;
    const ms = t > 1e12 ? t : t * 1000; // seconds per the docs; milliseconds tolerated
    const day = dayOfUtc(ms);
    byDay.set(day, { day, open: open ?? close, high: high ?? close, low: low ?? close, close, volume: volume ?? 0 });
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}

export interface MarketDeps { fetchImpl?: typeof fetch; sleep?: (ms: number) => Promise<void>; delayMs?: number }
const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** GET with a polite pause before each call and a few retries on 429 and 5xx (waiting longer each time). */
async function getJson(url: string, deps: MarketDeps): Promise<unknown> {
  const f = deps.fetchImpl ?? fetch;
  const sleep = deps.sleep ?? realSleep;
  await sleep(deps.delayMs ?? 250);
  for (let attempt = 0; ; attempt++) {
    const res = await f(url, { headers: { accept: "application/json" } });
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      const ra = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 2000 * 2 ** attempt);
      continue;
    }
    throw new Error(`Coinbase markt ${res.status}: ${(await res.text()).slice(0, 160)}`);
  }
}

export async function fetchProducts(deps: MarketDeps = {}): Promise<MarketProduct[]> {
  return parseProducts(await getJson(`${BASE}/products?product_type=SPOT`, deps));
}

/** Closed daily candles for [fromDay, toDay] (inclusive, UTC), in windows of 300 days. Days before the coin existed are simply empty. */
export async function fetchDailyCandles(productId: string, fromDay: string, toDay: string, deps: MarketDeps = {}): Promise<Candle[]> {
  const out = new Map<string, Candle>();
  const end = Date.parse(`${toDay}T00:00:00Z`);
  for (let s = Date.parse(`${fromDay}T00:00:00Z`); s <= end; s += CANDLES_PER_CALL * DAY_MS) {
    const e = Math.min(end, s + (CANDLES_PER_CALL - 1) * DAY_MS);
    const url = `${BASE}/products/${encodeURIComponent(productId)}/candles?granularity=ONE_DAY&start=${Math.floor(s / 1000)}&end=${Math.floor(e / 1000) + 86_399}&limit=350`;
    for (const c of parseCandles(await getJson(url, deps))) if (c.day >= fromDay && c.day <= toDay) out.set(c.day, c);
  }
  return [...out.values()].sort((a, b) => a.day.localeCompare(b.day));
}

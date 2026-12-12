// The learning trader's journal (Jarne, 12 Dec): every priced signal from the copy-trade sources goes in with what was
// known at that moment, and is closed when the trader sells (or after 7 days). Trades from before the journal existed
// are backfilled from the pattern study's samples. Paper only: nothing here moves money.
import { db, getSetting, setSetting } from "../db.js";
import { fetchPrices, type Price } from "../integrations/fomo.js";
import { fetchHlMids } from "../integrations/hyperliquid.js";
import { dexChain } from "../lib/copytrade.js";
import { chainFeatures, crowdOf, hlFeatures, traderFeatures } from "../lib/copytradePatterns.js";
import { MAX_OPEN_DAYS, cleanFeatures, historyKey, marketOf, signalEntry, signalReturn } from "../lib/journal.js";
import { contextFeatures } from "../lib/marketContext.js";
import { pairFeatures } from "../lib/outside.js";
import { loadContext } from "./copytradeContext.js";
import { outsideAt } from "./learnerSources.js";
import { buildSamples, storedPatterns, tradeFeatures } from "./copytradePatterns.js";

const START_KEY = "learner.journalStart";
let startCache: Date | null = null;

/** When the journal started: trades before this moment are backfilled, later ones are journaled live. */
export async function journalStart(now = new Date()): Promise<Date> {
  if (startCache) return startCache;
  const s = await getSetting<string>(START_KEY);
  if (s) return (startCache = new Date(s));
  await setSetting(START_KEY, now.toISOString());
  return (startCache = now);
}
/** Tests reset the setting; they also reset this cache. */
export const resetJournalCache = () => { startCache = null; };

export interface SignalInput {
  eventId: string;
  chain: string;
  side: string;
  /** Token address or Hyperliquid coin */
  symbol: string;
  label: string;
  /** The trader's id (FOMO user id, sol:<wallet>, hl:<address>) and the name the pattern study knows him by */
  trader: string;
  traderKey: string;
  source: string;
  priceUsd: number;
  at: Date;
  features: Record<string, string>;
  info: Record<string, unknown>;
}

/**
 * What an on-chain buy is known by when it comes in: the coin, the crowd, the market, the trader's record, and the
 * outside information (12 Dec): trending/boosts/news known before the buy, and the pair's own facts from the same
 * DexScreener response that gives the entry price (socials, buyers against sellers, volume against liquidity).
 */
export async function chainSignalFeatures(o: { eventId: string; userId: string; traderKey: string; chain: string; tokenAddress: string; label?: string; price: Price; at: Date; source: string }) {
  const since = new Date(o.at.getTime() - 6 * 3600_000);
  const earlier = await db.copyAlert.findMany({
    where: { tokenAddress: o.tokenAddress, side: "buy", receivedAt: { gte: since }, NOT: { eventId: o.eventId } },
    select: { userId: true, priceUsd: true, receivedAt: true },
  });
  const crowd = crowdOf(earlier, { userId: o.userId, priceUsd: o.price.priceUsd, receivedAt: o.at });
  const base = chainFeatures({ chain: o.chain, liquidityUsd: o.price.liquidityUsd, ageHours: o.price.ageHours ?? null, ...crowd });
  const stored = await storedPatterns().catch(() => null);
  const ctx = await loadContext().catch(() => null);
  const outside = await outsideAt({ symbol: o.tokenAddress, label: o.label, chain: o.chain }, o.at);
  const pair = o.price.pair;
  // The pair's boost ("ja") wins over a snapshot's "nee": both were known at entry.
  const features = { ...tradeFeatures(base, o.traderKey, o.at, stored?.traders ?? {}), ...(ctx ? contextFeatures(ctx, o.at) : {}), ...outside, ...(pair ? pairFeatures(pair) : {}), src: o.source };
  const info = {
    chain: o.chain, priceUsd: o.price.priceUsd, liquidityUsd: o.price.liquidityUsd, ageHours: o.price.ageHours ?? null, buyers: crowd.buyers, runUp: crowd.runUp,
    ...(pair ? { buysH1: pair.buysH1, sellsH1: pair.sellsH1, buysH24: pair.buysH24, sellsH24: pair.sellsH24, volume24h: pair.volume24h, change1h: pair.change1h, socials: pair.socials, websites: pair.websites, boosts: pair.boosts, pairCreatedAt: pair.createdAt } : {}),
  };
  return { features, info };
}

/** What a Hyperliquid open is known by: coin, side, market, funding, and the trader's conviction and form. */
export async function hlSignalFeatures(o: { coin: string; side: string; traderKey: string; at: Date; usd: number; prior: { ret: number; usd?: number; closedAt: Date }[]; traderWinRate?: number }) {
  const stored = await storedPatterns().catch(() => null);
  const ctx = await loadContext().catch(() => null);
  const features = {
    ...tradeFeatures(hlFeatures(o.coin, o.side), o.traderKey, o.at, stored?.traders ?? {}),
    ...(ctx ? contextFeatures(ctx, o.at, { coin: o.coin, side: o.side }) : {}),
    ...traderFeatures(o.prior, o.usd, o.at),
    ...(await outsideAt({ symbol: o.coin, chain: "hyperliquid" }, o.at)),
    src: "hyperliquid",
  };
  return { features, info: { usd: Math.round(o.usd), traderWinRate: o.traderWinRate ?? null, priorTrades: o.prior.length } };
}

/** One signal into the journal (once per event). Returns the entry. */
export async function journalSignal(s: SignalInput) {
  await journalStart(s.at);
  const key = `sig:${s.eventId}`;
  const found = await db.journalEntry.findUnique({ where: { key } });
  if (found) return found;
  return db.journalEntry.create({
    data: {
      key, domain: "trade", kind: "signal", source: s.source, market: marketOf(s.chain), symbol: s.symbol, label: s.label, trader: s.trader, side: s.side,
      at: s.at, features: cleanFeatures(s.features), info: { ...s.info, priceUsd: s.priceUsd } as object, entryPrice: signalEntry(s.chain, s.side, s.priceUsd),
    },
  });
}

/** The trader sold (or closed his Hyperliquid position): every open signal of his in this coin closes at this price. */
export async function closeSignals(o: { trader: string; symbol: string; side?: string; priceUsd: number; at: Date; reason?: string }) {
  const open = await db.journalEntry.findMany({ where: { domain: "trade", kind: "signal", trader: o.trader, symbol: o.symbol, closedAt: null, ...(o.side ? { side: o.side } : {}) } });
  for (const e of open) {
    if (e.entryPrice == null) continue;
    await db.journalEntry.update({
      where: { id: e.id },
      data: {
        closedAt: o.at, exitPrice: o.priceUsd, exitReason: o.reason ?? "trader verkocht",
        ret: signalReturn({ chain: e.market ?? "solana", side: e.side, entryPrice: e.entryPrice }, o.priceUsd),
        durationMin: (o.at.getTime() - e.at.getTime()) / 60_000,
      },
    });
  }
  return open.length;
}

type PriceFn = (dexChainId: string, addresses: string[]) => Promise<Map<string, Price>>;

/** Signals still open after 7 days close at the price of now; one without any price closes without a result. */
export async function sweepJournal(deps: { prices?: PriceFn; fetchImpl?: typeof fetch; now?: Date } = {}) {
  const now = deps.now ?? new Date();
  const old = await db.journalEntry.findMany({ where: { domain: "trade", kind: "signal", closedAt: null, at: { lt: new Date(now.getTime() - MAX_OPEN_DAYS * 86_400_000) } } });
  if (!old.length) return { closed: 0, unpriced: 0 };
  const known = new Map<string, number>();
  const hl = old.filter((e) => e.market === "hyperliquid");
  if (hl.length) for (const [k, v] of await fetchHlMids(deps.fetchImpl).catch(() => new Map<string, number>())) known.set(`hyperliquid|${k}`, v);
  const prices = deps.prices ?? fetchPrices;
  const byChain = new Map<string, Set<string>>();
  for (const e of old.filter((x) => x.market !== "hyperliquid")) {
    const c = dexChain((e.info as { chain?: string } | null)?.chain ?? (e.market === "solana" ? "solana" : ""));
    if (c) byChain.set(c, (byChain.get(c) ?? new Set()).add(e.symbol));
  }
  for (const [c, set] of byChain) {
    const list = [...set];
    for (let i = 0; i < list.length; i += 30) {
      try { for (const [k, v] of await prices(c, list.slice(i, i + 30))) known.set(`chain|${k}`, v.priceUsd); } catch { /* stays unpriced */ }
    }
  }
  let closed = 0;
  let unpriced = 0;
  for (const e of old) {
    const px = known.get(e.market === "hyperliquid" ? `hyperliquid|${e.symbol}` : `chain|${e.symbol.toLowerCase()}`);
    const data = px != null && e.entryPrice != null
      ? { exitPrice: px, ret: signalReturn({ chain: e.market ?? "solana", side: e.side, entryPrice: e.entryPrice }, px), exitReason: `max ${MAX_OPEN_DAYS} dagen` }
      : { exitReason: "geen prijs na 7 dagen: telt niet mee" };
    if (px == null) unpriced++;
    else closed++;
    await db.journalEntry.update({ where: { id: e.id }, data: { ...data, closedAt: now, durationMin: (now.getTime() - e.at.getTime()) / 60_000 } });
  }
  return { closed, unpriced };
}

/**
 * The trades from before the journal (the backtest of the good wallets and Hyperliquid traders, and the FOMO feed),
 * with the same features the pattern study gives them. Safe to run again: each trade is imported once.
 */
export async function backfillJournal(deps: { samples?: Awaited<ReturnType<typeof buildSamples>>; now?: Date } = {}) {
  const start = await journalStart(deps.now ?? new Date());
  const s = deps.samples ?? (await buildSamples());
  const old = s.samples.filter((x) => x.openedAt.getTime() < start.getTime());
  let added = 0;
  for (let i = 0; i < old.length; i += 500) {
    const r = await db.journalEntry.createMany({
      skipDuplicates: true,
      data: old.slice(i, i + 500).map((x) => ({
        key: historyKey(x), domain: "trade", kind: "history", source: x.f.market === "hyperliquid" ? "hyperliquid" : "historie", market: x.f.market ?? null,
        symbol: x.symbol ?? x.f.coin ?? x.f.market ?? "?", label: x.label ?? null, trader: x.trader, side: x.f.side ?? "long", at: x.openedAt, features: x.f, closedAt: x.closedAt, ret: x.ret,
        durationMin: (x.closedAt.getTime() - x.openedAt.getTime()) / 60_000, exitReason: "trader verkocht",
      })),
    });
    added += r.count;
  }
  // Rows imported before the coin was carried over (12 Dec) show "solana" instead of the coin: fill in what is known
  // now. Only rows without a name are touched, and only with a coin from the samples.
  let named = 0;
  const known = new Map(old.filter((x) => x.symbol || x.label).map((x) => [historyKey(x), x]));
  if (known.size) {
    const bare = await db.journalEntry.findMany({ where: { kind: "history", label: null }, select: { id: true, key: true, symbol: true } });
    for (const e of bare) {
      const x = known.get(e.key);
      if (!x || (!x.label && (x.symbol ?? e.symbol) === e.symbol)) continue;
      await db.journalEntry.update({ where: { id: e.id }, data: { label: x.label ?? null, symbol: x.symbol ?? e.symbol } });
      named++;
    }
  }
  return { samples: old.length, added, named };
}


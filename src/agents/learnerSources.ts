// The learning trader's outside sources (Jarne, 12 Dec): free, public, no key. Every 20 minutes a snapshot of CoinGecko
// trending, the global market and DexScreener's boosts and profiles; every hour the crypto news headlines. Stored in
// MarketSignal with the moment the Brain knew them (knownAt), so a signal's features only use what was known before it.
// Paper only: nothing here trades or spends money.
import { db, getSetting, setSetting } from "../db.js";
import { fetchXMentions, GROK_X_DAILY_CAP_CENTS, grokXSpentToday, isGrokXConfigured } from "../integrations/grokX.js";
import { fetchCgGlobal, fetchCgTrending, fetchDexBoosts, fetchDexProfiles, fetchNewsFeed, fetchRedditNew, fetchTelegramPreview } from "../integrations/outsideSources.js";
import { agentLogger } from "../lib/logger.js";
import {
  COVER_MS, type CoinRef, MARKER_KINDS, type MarkerKind, NEWS_FEEDS, REDDIT_SUBS, SOCIAL_KINDS, type OutsideRows, SNAP_KINDS, SNAPSHOT_DIMS, SOURCE_URLS, type SnapKind, WINDOW_MS, coinKeys, extractTickers,
  headlineSentiment, outsideFeatures, sentimentBucket,
} from "../lib/outside.js";
import { LEARNER_ID, recordRun } from "./learnerActivity.js";

const STATUS_KEY = "learner.sources";
const DAY = 86_400_000;
/** Retention: headlines 60 days, snapshots 45 days (the retro study looks 30 days back plus a day before each entry). */
export const KEEP_NEWS_DAYS = 60;
export const KEEP_SNAP_DAYS = 45;
/** A "Bronnen" line in the activity log at most this often (the jobs run every 20 minutes and every hour). */
const LOG_EVERY_MS = 6 * 3600_000;

/** ok null = not tried (or waiting, e.g. for a key); note says why. */
export interface SourceStatus { at: string; ok: boolean | null; count: number; error?: string; okAt?: string; note?: string }
type StatusMap = Record<string, SourceStatus> & { _loggedAt?: SourceStatus };

export const loadSourceStatus = async () => (await getSetting<StatusMap>(STATUS_KEY)) ?? ({} as StatusMap);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The sources as the dashboard names them. */
export const SOURCES: { id: string; name: string; url: string; every: string }[] = [
  ...NEWS_FEEDS.map((f) => ({ id: f.id, name: `${f.name} (nieuws)`, url: f.url, every: "elk uur" })),
  { id: "coingecko-trending", name: "CoinGecko trending", url: SOURCE_URLS.cgTrending, every: "elke 20 min" },
  { id: "coingecko-global", name: "CoinGecko hele markt", url: SOURCE_URLS.cgGlobal, every: "elke 20 min" },
  { id: "dex-boosts-latest", name: "DexScreener boosts (nieuw)", url: SOURCE_URLS.dexBoostsLatest, every: "elke 20 min" },
  { id: "dex-boosts-top", name: "DexScreener boosts (top)", url: SOURCE_URLS.dexBoostsTop, every: "elke 20 min" },
  { id: "dex-profiles", name: "DexScreener profielen", url: SOURCE_URLS.dexProfiles, every: "elke 20 min" },
  ...REDDIT_SUBS.map((sub) => ({ id: `reddit-${sub}`, name: `Reddit r/${sub}`, url: `https://www.reddit.com/r/${sub}/new/`, every: "elk uur" })),
  { id: "telegram", name: "Telegram-kanalen (openbare preview)", url: "https://t.me/s/", every: "elk uur" },
  { id: "x-grok", name: "X via Grok (xAI)", url: "https://x.ai/api", every: "elk half uur" },
];
/** Public Telegram channels to read (a setting; empty by default) and X accounts for Grok (empty = big crypto accounts). */
export const TELEGRAM_KEY = "learner.telegramChannels";
export const X_ACCOUNTS_KEY = "learner.xAccounts";
const nameOf = (id: string) => SOURCES.find((s) => s.id === id)?.name ?? id;

/** Remembers each source's result; a source that starts failing (or comes back) is logged once, not every run. */
async function saveStatus(results: { id: string; ok: boolean | null; count: number; error?: string; note?: string }[], now: Date, taskId?: string) {
  const prev = await loadSourceStatus();
  const next: StatusMap = { ...prev };
  const log = agentLogger(LEARNER_ID);
  for (const r of results) {
    const was = prev[r.id];
    next[r.id] = { at: now.toISOString(), ok: r.ok, count: r.count, ...(r.error ? { error: r.error.slice(0, 200) } : {}), ...(r.note ? { note: r.note } : {}), okAt: r.ok ? now.toISOString() : was?.okAt };
    if (r.ok === null) continue;
    if (r.ok === false && (!was || was.ok !== false)) await log.warn(`Bron ${nameOf(r.id)} niet bereikbaar: ${(r.error ?? "").slice(0, 200)} (de andere bronnen gaan door)`, undefined, taskId);
    if (r.ok && was && was.ok === false) await log.info(`Bron ${nameOf(r.id)} werkt weer (${r.count} items)`, undefined, taskId);
  }
  await setSetting(STATUS_KEY, next);
  return next;
}

async function attempt<T>(id: string, call: () => Promise<T>, size: (x: T) => number, results: { id: string; ok: boolean | null; count: number; error?: string; note?: string }[]): Promise<T | null> {
  try {
    const x = await call();
    results.push({ id, ok: true, count: size(x) });
    return x;
  } catch (e) {
    results.push({ id, ok: false, count: 0, error: (e as Error).message });
    return null;
  }
}

/** Every 20 minutes: CoinGecko trending and global market, DexScreener boosts (latest, top) and profiles. One row each. */
export async function collectFast(deps: { fetchImpl?: typeof fetch; now?: Date; pauseMs?: number; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const f = deps.fetchImpl ?? fetch;
  const pause = deps.pauseMs ?? 1500;
  const results: { id: string; ok: boolean; count: number; error?: string }[] = [];
  const rows: { uid: string; source: string; kind: string; coins: string[]; value: object; at: Date; knownAt: Date }[] = [];
  const snap = (kind: string, source: string, coins: string[], value: object) => rows.push({ uid: `${kind}:${now.toISOString()}`, source, kind, coins: [...new Set(coins)], value, at: now, knownAt: now });

  const trending = await attempt("coingecko-trending", () => fetchCgTrending(f), (x) => x.length, results);
  if (trending) snap("cg_trending", "coingecko", trending.map((t) => t.symbol), { items: trending });
  await sleep(pause);
  const global = await attempt("coingecko-global", () => fetchCgGlobal(f), () => 1, results);
  if (global) snap("cg_global", "coingecko", [], global);
  for (const which of ["latest", "top"] as const) {
    await sleep(pause);
    const b = await attempt(`dex-boosts-${which}`, () => fetchDexBoosts(which, f), (x) => x.length, results);
    if (b) snap(`dex_boosts_${which}`, "dexscreener", b.map((x) => x.address), { items: b });
  }
  await sleep(pause);
  const p = await attempt("dex-profiles", () => fetchDexProfiles(f), (x) => x.length, results);
  if (p) snap("dex_profiles", "dexscreener", p.map((x) => x.address), { items: p });

  const stored = rows.length ? (await db.marketSignal.createMany({ data: rows, skipDuplicates: true })).count : 0;
  await saveStatus(results, now, deps.taskId);
  const errors = results.filter((r) => !r.ok).map((r) => `${nameOf(r.id)}: ${r.error}`);
  const summary = `Bronnen (snel): ${trending ? `${trending.length} trending op CoinGecko (${trending.slice(0, 5).map((t) => t.symbol).join(", ")})` : "CoinGecko trending niet bereikbaar"}, ` +
    `${results.filter((r) => r.id.startsWith("dex-") && r.ok).reduce((a, r) => a + r.count, 0)} DexScreener-boosts/profielen` +
    `${global ? `, hele markt ${global.mcapChange24h >= 0 ? "+" : "−"}${Math.abs(global.mcapChange24h).toFixed(1)}% (24 u)` : ""}${errors.length ? `; ${errors.length} bron(nen) niet bereikbaar` : ""}`;
  await recordRun("sources_fast", summary, now);
  return { stored, errors, summary };
}

/** Every hour: the headlines of the news feeds, each stored once with its tone and the coins it names. */
export async function collectNews(deps: { fetchImpl?: typeof fetch; now?: Date; pauseMs?: number; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const f = deps.fetchImpl ?? fetch;
  const results: { id: string; ok: boolean; count: number; error?: string }[] = [];
  // Symbols trending now help recognise small coins in headlines.
  const lastTrend = await db.marketSignal.findFirst({ where: { kind: "cg_trending", knownAt: { lte: now } }, orderBy: { knownAt: "desc" }, select: { coins: true } });
  const known = lastTrend?.coins ?? [];
  let added = 0;
  for (const [i, feed] of NEWS_FEEDS.entries()) {
    if (i) await sleep(deps.pauseMs ?? 1000);
    const items = await attempt(feed.id, () => fetchNewsFeed(feed, f), (x) => x.length, results);
    if (!items) continue;
    const data = items.slice(0, 100).map((it) => {
      const sentiment = headlineSentiment(it.title);
      const at = it.at && it.at.getTime() <= now.getTime() ? it.at : now;
      return { uid: `news:${it.link.slice(0, 500)}`, source: feed.id, kind: "news", coins: extractTickers(it.title, known), value: { title: it.title, link: it.link, feed: feed.name, sentiment }, at, knownAt: now };
    });
    added += (await db.marketSignal.createMany({ data, skipDuplicates: true })).count;
  }
  const status = await saveStatus(results, now, deps.taskId);
  await pruneSignals(now);
  const errors = results.filter((r) => !r.ok).map((r) => `${nameOf(r.id)}: ${r.error}`);
  const day = await db.marketSignal.findMany({ where: { kind: "news", knownAt: { gte: new Date(now.getTime() - DAY), lte: now } }, select: { value: true } });
  const tones = day.map((d) => Number((d.value as { sentiment?: number }).sentiment ?? 0));
  const avg = tones.length ? tones.reduce((a, b) => a + b, 0) / tones.length : 0;
  const summary = `Nieuws: ${added} nieuwe kop(pen) van ${results.filter((r) => r.ok).length} van de ${NEWS_FEEDS.length} feeds; laatste 24 uur ${day.length} koppen, toon ${sentimentBucket(avg)}` +
    `${errors.length ? `; niet bereikbaar: ${errors.map((e) => e.split(":")[0]).join(", ")}` : ""}`;
  await recordRun("sources_news", summary, now);
  // A line in the activity log every few hours, so the feed shows the sources working without drowning the rest.
  const last = status._loggedAt?.at ? Date.parse(status._loggedAt.at) : 0;
  if (now.getTime() - last >= LOG_EVERY_MS) {
    const fast = await loadSourceStatus();
    const ok = SOURCES.filter((s) => fast[s.id]?.ok).length;
    await agentLogger(LEARNER_ID).info(`Bronnen: ${ok} van de ${SOURCES.length} bereikbaar. ${summary}`, { added, errors }, deps.taskId);
    await setSetting(STATUS_KEY, { ...fast, _loggedAt: { at: now.toISOString(), ok: true, count: 0 } });
  }
  return { added, errors, summary };
}

const marker = (kind: MarkerKind, now: Date, count: number) => ({ uid: `${kind}:${now.toISOString()}`, source: kind.split("_")[0], kind, coins: [] as string[], value: { count }, at: now, knownAt: now });

/**
 * Every hour: the newest posts of three public subreddits and of the public Telegram channels in the setting (none by
 * default). Each post once, with the coins it names; a marker row per fetch tells the features the source was watched.
 */
export async function collectSocial(deps: { fetchImpl?: typeof fetch; now?: Date; pauseMs?: number; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const f = deps.fetchImpl ?? fetch;
  const results: { id: string; ok: boolean | null; count: number; error?: string; note?: string }[] = [];
  const lastTrend = await db.marketSignal.findFirst({ where: { kind: "cg_trending", knownAt: { lte: now } }, orderBy: { knownAt: "desc" }, select: { coins: true } });
  const known = lastTrend?.coins ?? [];
  let added = 0, redditOk = 0;
  for (const [i, sub] of REDDIT_SUBS.entries()) {
    if (i) await sleep(deps.pauseMs ?? 2000);
    const posts = await attempt(`reddit-${sub}`, () => fetchRedditNew(sub, f), (x) => x.length, results);
    if (!posts) continue;
    redditOk++;
    const data = posts.map((p) => ({ uid: `reddit:${p.id}`, source: "reddit", kind: "reddit", coins: extractTickers(p.title, known), value: { title: p.title, sub: p.sub }, at: p.at.getTime() <= now.getTime() ? p.at : now, knownAt: now }));
    added += (await db.marketSignal.createMany({ data, skipDuplicates: true })).count;
  }
  const channels = ((await getSetting<string[]>(TELEGRAM_KEY)) ?? []).filter((c) => typeof c === "string" && c).slice(0, 20);
  let tgOk = 0;
  if (!channels.length) results.push({ id: "telegram", ok: null, count: 0, note: `geen kanalen ingesteld (instelling ${TELEGRAM_KEY})` });
  else {
    let n = 0;
    const errs: string[] = [];
    for (const ch of channels) {
      await sleep(deps.pauseMs ?? 2000);
      try {
        const posts = await fetchTelegramPreview(ch, f);
        tgOk++;
        n += posts.length;
        const data = posts.map((p) => ({ uid: `tg:${p.id}`, source: "telegram", kind: "telegram", coins: extractTickers(p.text, known), value: { text: p.text, channel: ch }, at: p.at.getTime() <= now.getTime() ? p.at : now, knownAt: now }));
        added += (await db.marketSignal.createMany({ data, skipDuplicates: true })).count;
      } catch (e) { errs.push((e as Error).message); }
    }
    results.push(tgOk ? { id: "telegram", ok: true, count: n, ...(errs.length ? { note: `${errs.length} kanaal/kanalen niet bereikbaar` } : {}) } : { id: "telegram", ok: false, count: 0, error: errs[0] ?? "geen antwoord" });
  }
  const markers = [...(redditOk ? [marker("reddit_fetch", now, redditOk)] : []), ...(tgOk ? [marker("telegram_fetch", now, tgOk)] : [])];
  if (markers.length) await db.marketSignal.createMany({ data: markers, skipDuplicates: true });
  await saveStatus(results, now, deps.taskId);
  const errors = results.filter((r) => r.ok === false).map((r) => `${nameOf(r.id)}: ${r.error}`);
  const summary = `Reddit/Telegram: ${added} nieuwe bericht(en) van ${redditOk} van de ${REDDIT_SUBS.length} subreddits${channels.length ? ` en ${tgOk} van de ${channels.length} Telegram-kanalen` : ""}${errors.length ? `; niet bereikbaar: ${errors.map((e) => e.split(":")[0]).join(", ")}` : ""}`;
  await recordRun("sources_social", summary, now);
  return { added, errors, summary };
}

/**
 * Every 30 minutes, only with an xAI key: Grok's X search for crypto tickers mentioned in the last 30 minutes, within the
 * daily cap (€0.35). Without a key nothing happens and the dashboard says it waits for the key.
 */
export async function collectX(deps: { fetchImpl?: typeof fetch; now?: Date; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  if (!isGrokXConfigured()) {
    await saveStatus([{ id: "x-grok", ok: null, count: 0, note: "wacht op xAI-sleutel" }], now, deps.taskId);
    return { status: "no_key" as const, added: 0 };
  }
  const accounts = ((await getSetting<string[]>(X_ACCOUNTS_KEY)) ?? []).filter((a) => typeof a === "string" && /^@?\w{1,30}$/.test(a));
  let r: Awaited<ReturnType<typeof fetchXMentions>>;
  try {
    r = await fetchXMentions({ agentId: LEARNER_ID, accounts, now, fetchImpl: deps.fetchImpl });
  } catch (e) {
    await saveStatus([{ id: "x-grok", ok: false, count: 0, error: (e as Error).message }], now, deps.taskId);
    return { status: "error" as const, added: 0 };
  }
  if (r.status === "cap") {
    await saveStatus([{ id: "x-grok", ok: null, count: 0, note: `daglimiet bereikt (€${(r.spentCents / 100).toFixed(2).replace(".", ",")} van €${(GROK_X_DAILY_CAP_CENTS / 100).toFixed(2).replace(".", ",")}); morgen weer` }], now, deps.taskId);
    return { status: "cap" as const, added: 0 };
  }
  if (r.status !== "ok") return { status: r.status, added: 0 };
  const data = r.posts.map((p) => ({
    uid: `x:${p.account}:${p.ticker}:${p.postedAt.toISOString()}`, source: "x", kind: "x_post", coins: [p.ticker, ...(p.contract ? [p.contract.toLowerCase()] : [])],
    value: { account: p.account, followers: p.followers, ticker: p.ticker, contract: p.contract, url: p.url }, at: p.postedAt.getTime() <= now.getTime() ? p.postedAt : now, knownAt: now,
  }));
  const added = data.length ? (await db.marketSignal.createMany({ data, skipDuplicates: true })).count : 0;
  await db.marketSignal.createMany({ data: [marker("x_fetch", now, r.posts.length)], skipDuplicates: true });
  const spent = await grokXSpentToday(now);
  await saveStatus([{ id: "x-grok", ok: true, count: r.posts.length, note: `vandaag €${(spent / 100).toFixed(2).replace(".", ",")} van €${(GROK_X_DAILY_CAP_CENTS / 100).toFixed(2).replace(".", ",")}` }], now, deps.taskId);
  await recordRun("sources_x", `X via Grok: ${r.posts.length} vermelding(en) (${[...new Set(r.posts.map((p) => p.ticker))].slice(0, 6).join(", ") || "geen"})`, now);
  return { status: "ok" as const, added };
}

/** Old rows out: headlines after 60 days, snapshots after 45. */
export async function pruneSignals(now = new Date()) {
  const a = await db.marketSignal.deleteMany({ where: { kind: "news", knownAt: { lt: new Date(now.getTime() - KEEP_NEWS_DAYS * DAY) } } });
  const b = await db.marketSignal.deleteMany({ where: { kind: { not: "news" }, knownAt: { lt: new Date(now.getTime() - KEEP_SNAP_DAYS * DAY) } } });
  return a.count + b.count;
}

/** The rows a coin's features at `at` may use: only those known at or before `at` (the database query enforces it). */
export async function outsideRowsAt(coin: CoinRef, at: Date): Promise<OutsideRows> {
  const t = at.getTime();
  const from = new Date(t - WINDOW_MS);
  const cover = await db.marketSignal.groupBy({ by: ["kind"], where: { kind: { in: [...SNAP_KINDS, ...MARKER_KINDS] }, knownAt: { gte: new Date(t - COVER_MS), lte: at } }, _count: true });
  const covered = Object.fromEntries(cover.map((c) => [c.kind, c._count > 0])) as Partial<Record<SnapKind | MarkerKind, boolean>>;
  const keys = coin.chain === "hyperliquid" ? coinKeys({ symbol: coin.symbol, label: coin.label ?? coin.symbol }).filter((k) => k === k.toUpperCase()) : coinKeys(coin);
  const snapCovered = cover.some((c) => (SNAP_KINDS as readonly string[]).includes(c.kind));
  const hits = keys.length && snapCovered
    ? await db.marketSignal.findMany({ where: { kind: { in: [...SNAP_KINDS] }, coins: { hasSome: keys }, knownAt: { gte: from, lte: at } }, select: { kind: true, knownAt: true, value: true } })
    : [];
  const news = await db.marketSignal.findMany({ where: { kind: "news", knownAt: { gte: from, lte: at } }, select: { knownAt: true, value: true }, take: 2000 });
  const global = await db.marketSignal.findFirst({ where: { kind: "cg_global", knownAt: { gte: new Date(t - COVER_MS), lte: at } }, orderBy: { knownAt: "desc" }, select: { knownAt: true, value: true } });
  const social = cover.some((c) => (MARKER_KINDS as readonly string[]).includes(c.kind))
    ? await db.marketSignal.findMany({ where: { kind: { in: [...SOCIAL_KINDS] }, knownAt: { gte: from, lte: at } }, select: { kind: true, knownAt: true, value: true, coins: true }, take: 5000 })
    : [];
  return { covered, hits, news, global, social };
}

/** A coin's outside features at `at`. Never throws: without data (or on a database hiccup) it says nothing. */
export async function outsideAt(coin: CoinRef, at: Date): Promise<Record<string, string>> {
  try {
    return outsideFeatures(await outsideRowsAt(coin, at), coin, at);
  } catch {
    return {};
  }
}

/**
 * Older journal entries (the last `days`) get the snapshot features they lack, computed from rows known before each
 * entry: honest, because the Brain had that information before the trade. A value set at entry is never overwritten,
 * and entries from before the first snapshot are left alone.
 */
export async function enrichJournal(deps: { now?: Date; days?: number } = {}) {
  const now = deps.now ?? new Date();
  const first = await db.marketSignal.findFirst({ orderBy: { knownAt: "asc" }, select: { knownAt: true } });
  if (!first) return { checked: 0, enriched: 0 };
  const since = new Date(Math.max(first.knownAt.getTime(), now.getTime() - (deps.days ?? 30) * DAY));
  const rows = await db.journalEntry.findMany({ where: { domain: "trade", at: { gte: since, lte: now } }, select: { id: true, at: true, symbol: true, label: true, market: true, features: true } });
  let enriched = 0;
  for (const e of rows) {
    const f = (e.features ?? {}) as Record<string, string>;
    if ([...SNAPSHOT_DIMS].every((d) => d in f)) continue;
    const add = await outsideAt({ symbol: e.symbol, label: e.label, chain: e.market }, e.at);
    const missing = Object.fromEntries(Object.entries(add).filter(([k]) => SNAPSHOT_DIMS.has(k) && !(k in f)));
    if (!Object.keys(missing).length) continue;
    await db.journalEntry.update({ where: { id: e.id }, data: { features: { ...f, ...missing } } });
    enriched++;
  }
  return { checked: rows.length, enriched };
}

/** The "Bronnen" block: each source with its last fetch, the counts, the latest headlines and what trends now. */
export async function sourcesView(now = new Date()) {
  const status = await loadSourceStatus();
  const latest = async (kind: string) => db.marketSignal.findFirst({ where: { kind, knownAt: { lte: now } }, orderBy: { knownAt: "desc" } });
  const [trend, global, boostsTop, boostsNew] = await Promise.all([latest("cg_trending"), latest("cg_global"), latest("dex_boosts_top"), latest("dex_boosts_latest")]);
  const items = (v: unknown) => ((v as { items?: Record<string, unknown>[] } | null)?.items ?? []);
  const heads = await db.marketSignal.findMany({ where: { kind: "news", knownAt: { lte: now } }, orderBy: [{ at: "desc" }], take: 12 });
  const counts = await db.marketSignal.groupBy({ by: ["kind"], _count: true });
  const day = await db.marketSignal.count({ where: { kind: "news", knownAt: { gte: new Date(now.getTime() - DAY), lte: now } } });
  return {
    sources: SOURCES.map((s) => ({ ...s, ok: status[s.id]?.ok ?? null, at: status[s.id]?.at ?? null, okAt: status[s.id]?.okAt ?? null, count: status[s.id]?.count ?? 0, error: status[s.id]?.error ?? null,
      note: status[s.id]?.note ?? (s.id === "x-grok" && !isGrokXConfigured() ? "wacht op xAI-sleutel" : null) })),
    counts: { ...Object.fromEntries(counts.map((c) => [c.kind, c._count])), news: counts.find((c) => c.kind === "news")?._count ?? 0, news24h: day } as Record<string, number>,
    headlines: heads.map((r) => {
      const v = r.value as { title?: string; link?: string; feed?: string; sentiment?: number };
      return { at: r.at.toISOString(), title: v.title ?? "", link: v.link ?? "", feed: v.feed ?? r.source, tone: sentimentBucket(Number(v.sentiment ?? 0)), coins: r.coins };
    }),
    trending: items(trend?.value).map((t) => ({ symbol: String(t.symbol ?? ""), name: String(t.name ?? ""), rank: t.rank == null ? null : Number(t.rank) })),
    trendingAt: trend?.knownAt.toISOString() ?? null,
    boosts: [...items(boostsTop?.value).slice(0, 5), ...items(boostsNew?.value).slice(0, 5)].map((b) => ({ chain: String(b.chain ?? ""), address: String(b.address ?? ""), total: b.total == null ? null : Number(b.total) })),
    market: global ? { ...(global.value as object), at: global.knownAt.toISOString() } as { mcapChange24h?: number; btcDominance?: number | null; at: string } : null,
  };
}

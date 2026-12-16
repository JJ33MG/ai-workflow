// The learning trader's outside sources (Jarne, 12 Dec): free, public, no key. Every 5 minutes (16 Dec, was 20) a snapshot
// of CoinGecko trending, the global market and DexScreener's boosts and profiles; every 15 minutes (was hourly) the crypto
// news headlines. Within each source's published limits (CoinGecko's public API about 5-30 calls a minute, DexScreener 60
// a minute for these lists): a source that answers 429 rests 15 minutes, and a list that did not change is not stored again. Stored in
// MarketSignal with the moment the Brain knew them (knownAt), so a signal's features only use what was known before it.
// Paper only: nothing here trades or spends money.
import { db, getSetting, setSetting } from "../db.js";
import {
  type XWatch, fetchMarket, fetchResearch, grokXSpentToday, isGrokXConfigured, loadGrokSettings, MAX_WATCH, scheduleText, slotHours, MARKET_OFFSET_H, RESEARCH_OFFSET_H,
} from "../integrations/grokX.js";
import { isKnownFeatureValue, knownFeatureValues } from "../lib/copytradePatterns.js";
import { noteXWarnings } from "./paperPortfolio.js";
import { proposeLessons } from "./learnerLessons.js";
import { fetchCgGlobal, fetchCgTrending, fetchDexBoosts, fetchDexProfiles, fetchNewsFeed, fetchRedditNew, fetchTelegramPreview } from "../integrations/outsideSources.js";
import { agentLogger } from "../lib/logger.js";
import {
  COVER_MS, type CoinRef, MARKER_KINDS, WARN_KINDS, X_COVER_MS, type MarkerKind, NEWS_FEEDS, REDDIT_SUBS, SOCIAL_KINDS, type OutsideRows, SNAP_KINDS, SNAPSHOT_DIMS, SOURCE_URLS, type SnapKind, WINDOW_MS, coinKeys, extractTickers,
  headlineSentiment, outsideFeatures, sentimentBucket,
} from "../lib/outside.js";
import { LEARNER_ID, recordRun } from "./learnerActivity.js";
import { RESEARCH_CONFIRMED } from "../lib/traderResearch.js";

const STATUS_KEY = "learner.sources";
/** The Grok questions are about the crypto coins the learning trader follows: copy-trade's costs (13 Dec). */
const TRADER_BUSINESS = "copy-trade";
const DAY = 86_400_000;
/** Retention: headlines 60 days, snapshots 45 days (the retro study looks 30 days back plus a day before each entry). */
export const KEEP_NEWS_DAYS = 60;
export const KEEP_SNAP_DAYS = 45;
/** A "Bronnen" line in the activity log at most this often (the jobs run every 5 and every 15 minutes). */
const LOG_EVERY_MS = 6 * 3600_000;

/** ok null = not tried (or waiting, e.g. for a key); note says why. restUntil: after a 429 the source rests until then. */
export interface SourceStatus { at: string; ok: boolean | null; count: number; error?: string; okAt?: string; note?: string; restUntil?: string }
/** After "too many requests" (HTTP 429) a source is left alone this long. */
export const REST_AFTER_429_MS = 15 * 60_000;
/** An unchanged list is stored again after this long anyway, so a feature still sees the source as watched (COVER_MS 2 h). */
export const RESTORE_UNCHANGED_MS = 60 * 60_000;
type StatusMap = Record<string, SourceStatus> & { _loggedAt?: SourceStatus };

export const loadSourceStatus = async () => (await getSetting<StatusMap>(STATUS_KEY)) ?? ({} as StatusMap);

/** JSON with sorted keys: a list read back from the database (jsonb reorders keys) compares equal to the same list fetched now. */
export const stableJson = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, (x as Record<string, unknown>)[k]])) : x));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The sources as the dashboard names them. */
export const SOURCES: { id: string; name: string; url: string; every: string }[] = [
  ...NEWS_FEEDS.map((f) => ({ id: f.id, name: `${f.name} (nieuws)`, url: f.url, every: "elk kwartier" })),
  { id: "coingecko-trending", name: "CoinGecko trending", url: SOURCE_URLS.cgTrending, every: "elke 5 min" },
  { id: "coingecko-global", name: "CoinGecko hele markt", url: SOURCE_URLS.cgGlobal, every: "elke 5 min" },
  { id: "dex-boosts-latest", name: "DexScreener boosts (nieuw)", url: SOURCE_URLS.dexBoostsLatest, every: "elke 5 min" },
  { id: "dex-boosts-top", name: "DexScreener boosts (top)", url: SOURCE_URLS.dexBoostsTop, every: "elke 5 min" },
  { id: "dex-profiles", name: "DexScreener profielen", url: SOURCE_URLS.dexProfiles, every: "elke 5 min" },
  ...REDDIT_SUBS.map((sub) => ({ id: `reddit-${sub}`, name: `Reddit r/${sub}`, url: `https://www.reddit.com/r/${sub}/new/`, every: "elk uur" })),
  { id: "telegram", name: "Telegram-kanalen (openbare preview)", url: "https://t.me/s/", every: "elk uur" },
  { id: "x-grok", name: "Grok: X + hele web (xAI)", url: "https://x.ai/api", every: "marktvragen per dag (instelling learner.grok)" },
  { id: "grok-research", name: "Grok-onderzoeksvraag (xAI)", url: "https://x.ai/api", every: "onderzoeksvragen per dag (instelling learner.grok)" },
];
/** Public Telegram channels to read (a setting; empty by default) and X accounts for Grok (empty = big crypto accounts). */
export const TELEGRAM_KEY = "learner.telegramChannels";
export const X_ACCOUNTS_KEY = "learner.xAccounts";
const nameOf = (id: string) => SOURCES.find((s) => s.id === id)?.name ?? id;

/** Remembers each source's result; a source that starts failing (or comes back) is logged once, not every run. */
type Result = { id: string; ok: boolean | null; count: number; error?: string; note?: string };
async function saveStatus(results: Result[], now: Date, taskId?: string) {
  const prev = await loadSourceStatus();
  const next: StatusMap = { ...prev };
  const log = agentLogger(LEARNER_ID);
  for (const r of results) {
    const was = prev[r.id];
    const rest = r.ok === false && /\b429\b/.test(r.error ?? "") ? new Date(now.getTime() + REST_AFTER_429_MS).toISOString() : undefined;
    next[r.id] = { at: now.toISOString(), ok: r.ok, count: r.count, ...(r.error ? { error: r.error.slice(0, 200) } : {}), ...(r.note ? { note: r.note } : {}), okAt: r.ok ? now.toISOString() : was?.okAt, ...(rest ? { restUntil: rest } : {}) };
    if (r.ok === null) continue;
    if (r.ok === false && (!was || was.ok !== false)) await log.warn(`Bron ${nameOf(r.id)} niet bereikbaar: ${(r.error ?? "").slice(0, 200)} (de andere bronnen gaan door)`, undefined, taskId);
    if (r.ok && was && was.ok === false) await log.info(`Bron ${nameOf(r.id)} werkt weer (${r.count} items)`, undefined, taskId);
  }
  await setSetting(STATUS_KEY, next);
  return next;
}

async function attempt<T>(id: string, call: () => Promise<T>, size: (x: T) => number, results: Result[]): Promise<T | null> {
  try {
    const x = await call();
    results.push({ id, ok: true, count: size(x) });
    return x;
  } catch (e) {
    results.push({ id, ok: false, count: 0, error: (e as Error).message });
    return null;
  }
}

/** A source still resting after a 429 (not called this run; its status stays as it was). */
const resting = (prev: StatusMap, id: string, now: Date) => Boolean(prev[id]?.restUntil && Date.parse(prev[id].restUntil!) > now.getTime());

/**
 * Every 5 minutes: CoinGecko trending and global market, DexScreener boosts (latest, top) and profiles. One row each, but
 * a list identical to the last stored one is stored again only after an hour (skip unchanged); a source resting after a
 * 429 is skipped.
 */
export async function collectFast(deps: { fetchImpl?: typeof fetch; now?: Date; pauseMs?: number; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const f = deps.fetchImpl ?? fetch;
  const pause = deps.pauseMs ?? 1500;
  const prev = await loadSourceStatus();
  const results: Result[] = [];
  const rows: { uid: string; source: string; kind: string; coins: string[]; value: object; at: Date; knownAt: Date }[] = [];
  let unchanged = 0;
  const snap = async (kind: string, source: string, coins: string[], value: object) => {
    const last = await db.marketSignal.findFirst({ where: { kind, knownAt: { lte: now } }, orderBy: { knownAt: "desc" }, select: { value: true, knownAt: true } });
    if (last && now.getTime() - last.knownAt.getTime() < RESTORE_UNCHANGED_MS && stableJson(last.value) === stableJson(value)) { unchanged++; return; }
    rows.push({ uid: `${kind}:${now.toISOString()}`, source, kind, coins: [...new Set(coins)], value, at: now, knownAt: now });
  };
  const run = async <T>(id: string, call: () => Promise<T>, size: (x: T) => number) => (resting(prev, id, now) ? null : attempt(id, call, size, results));

  const trending = await run("coingecko-trending", () => fetchCgTrending(f), (x) => x.length);
  if (trending) await snap("cg_trending", "coingecko", trending.map((t) => t.symbol), { items: trending });
  await sleep(pause);
  const global = await run("coingecko-global", () => fetchCgGlobal(f), () => 1);
  if (global) await snap("cg_global", "coingecko", [], global);
  for (const which of ["latest", "top"] as const) {
    await sleep(pause);
    const b = await run(`dex-boosts-${which}`, () => fetchDexBoosts(which, f), (x) => x.length);
    if (b) await snap(`dex_boosts_${which}`, "dexscreener", b.map((x) => x.address), { items: b });
  }
  await sleep(pause);
  const p = await run("dex-profiles", () => fetchDexProfiles(f), (x) => x.length);
  if (p) await snap("dex_profiles", "dexscreener", p.map((x) => x.address), { items: p });

  const stored = rows.length ? (await db.marketSignal.createMany({ data: rows, skipDuplicates: true })).count : 0;
  await saveStatus(results, now, deps.taskId);
  const errors = results.filter((r) => !r.ok).map((r) => `${nameOf(r.id)}: ${r.error}`);
  const rested = SOURCES.filter((s) => resting(prev, s.id, now)).length;
  const summary = `Bronnen (snel): ${trending ? `${trending.length} trending op CoinGecko (${trending.slice(0, 5).map((t) => t.symbol).join(", ")})` : "CoinGecko trending niet opgehaald"}, ` +
    `${results.filter((r) => r.id.startsWith("dex-") && r.ok).reduce((a, r) => a + r.count, 0)} DexScreener-boosts/profielen` +
    `${global ? `, hele markt ${global.mcapChange24h >= 0 ? "+" : "−"}${Math.abs(global.mcapChange24h).toFixed(1)}% (24 u)` : ""}${unchanged ? `; ${unchanged} lijst(en) onveranderd (niet opnieuw bewaard)` : ""}` +
    `${rested ? `; ${rested} bron(nen) rusten na te veel aanvragen` : ""}${errors.length ? `; ${errors.length} bron(nen) niet bereikbaar` : ""}`;
  await recordRun("sources_fast", summary, now);
  return { stored, unchanged, errors, summary };
}

/** Every 15 minutes: the headlines of the news feeds, each stored once with its tone and the coins it names (a headline
 * already stored is skipped by its link; a feed resting after a 429 is not asked). */
export async function collectNews(deps: { fetchImpl?: typeof fetch; now?: Date; pauseMs?: number; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const f = deps.fetchImpl ?? fetch;
  const results: Result[] = [];
  const prev = await loadSourceStatus();
  // Symbols trending now help recognise small coins in headlines.
  const lastTrend = await db.marketSignal.findFirst({ where: { kind: "cg_trending", knownAt: { lte: now } }, orderBy: { knownAt: "desc" }, select: { coins: true } });
  const known = lastTrend?.coins ?? [];
  let added = 0;
  for (const [i, feed] of NEWS_FEEDS.entries()) {
    if (resting(prev, feed.id, now)) continue;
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

const euro = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;

/**
 * The coins Grok is asked about for warnings, at most 10: first the paper portfolio's open positions, then the coins the
 * trader judged "instappen" or "twijfel" in the last 24 hours (newest first).
 */
export async function watchList(now: Date): Promise<XWatch[]> {
  const open = await db.paperTrade.findMany({ where: { closedAt: null }, orderBy: { openedAt: "desc" }, select: { symbol: true, label: true, chain: true } });
  const judged = await db.journalEntry.findMany({
    where: { domain: "trade", decision: { in: ["enter", "doubt"] }, scoredAt: { gte: new Date(now.getTime() - DAY), lte: now } },
    orderBy: { scoredAt: "desc" }, select: { symbol: true, label: true, market: true }, take: 100,
  });
  const out: XWatch[] = [];
  const seen = new Set<string>();
  for (const c of [...open.map((o) => ({ symbol: o.symbol, label: o.label, hl: o.chain === "hyperliquid" })), ...judged.map((j) => ({ symbol: j.symbol, label: j.label, hl: j.market === "hyperliquid" }))]) {
    const contract = !c.hl && /^[0-9A-Za-z]{20,64}$/.test(c.symbol) ? c.symbol : null;
    const t = (c.hl ? c.symbol : c.label ?? "").replace(/^\$/, "").toUpperCase();
    const ticker = /^[A-Z0-9]{2,12}$/.test(t) ? t : null;
    const key = contract?.toLowerCase() ?? ticker;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ ticker, contract });
    if (out.length >= MAX_WATCH) break;
  }
  return out;
}

const keysOf = (w: { ticker: string | null; contract: string | null }) => [...(w.ticker ? [w.ticker] : []), ...(w.contract ? [w.contract.toLowerCase()] : [])];
const atOf = (d: Date | null, now: Date) => (d && d.getTime() <= now.getTime() ? d : now);

/**
 * Every hour at :14, only with an xAI key and only when due (by default 3 times a day, 02:14, 10:14 and 18:14 Prague):
 * one Grok question with X search and web search about the last 8 hours. Warnings first (the watched coins on X and the
 * web), then the mentions; within the daily cap of the setting "learner.grok". Without a key nothing happens.
 */
export async function collectX(deps: { fetchImpl?: typeof fetch; now?: Date; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  if (!isGrokXConfigured()) {
    await saveStatus([{ id: "x-grok", ok: null, count: 0, note: "wacht op xAI-sleutel" }, { id: "grok-research", ok: null, count: 0, note: "wacht op xAI-sleutel" }], now, deps.taskId);
    return { status: "no_key" as const, added: 0, warnings: 0 };
  }
  const settings = await loadGrokSettings();
  const accounts = ((await getSetting<string[]>(X_ACCOUNTS_KEY)) ?? []).filter((a) => typeof a === "string" && /^@?\w{1,30}$/.test(a));
  const watch = await watchList(now);
  let r: Awaited<ReturnType<typeof fetchMarket>>;
  try {
    r = await fetchMarket({ agentId: LEARNER_ID, businessId: TRADER_BUSINESS, accounts, watch, now, fetchImpl: deps.fetchImpl, settings });
  } catch (e) {
    await saveStatus([{ id: "x-grok", ok: false, count: 0, error: (e as Error).message }], now, deps.taskId);
    return { status: "error" as const, added: 0, warnings: 0 };
  }
  if (r.status === "not_due") return { status: "not_due" as const, added: 0, warnings: 0 };
  if (r.status === "cap") {
    await saveStatus([{ id: "x-grok", ok: null, count: 0, note: `daglimiet bereikt (${euro(r.spentCents)} van ${euro(r.capCents)}); morgen weer` }], now, deps.taskId);
    return { status: "cap" as const, added: 0, warnings: 0 };
  }
  if (r.status !== "ok") return { status: r.status, added: 0, warnings: 0 };
  const posts = r.posts.map((p) => ({
    uid: `x:${p.account}:${p.ticker}:${p.postedAt.toISOString()}`, source: "x", kind: "x_post", coins: [p.ticker, ...(p.contract ? [p.contract.toLowerCase()] : [])],
    value: { account: p.account, followers: p.followers, likes: p.likes, paid: p.paid, ticker: p.ticker, contract: p.contract, url: p.url, sources: p.sources }, at: atOf(p.postedAt, now), knownAt: now,
  }));
  // No look-ahead: `at` is when it was posted or published, `knownAt` when the Brain learned it (now).
  const warnings = r.warnings.map((w) => ({
    uid: `xw:${keysOf(w).join(":")}:${w.postedAt.toISOString()}:${(w.url ?? w.reason).slice(0, 200)}`, source: "x", kind: "x_warning", coins: keysOf(w),
    value: { ticker: w.ticker, contract: w.contract, reason: w.reason, url: w.url, sources: w.sources }, at: atOf(w.postedAt, now), knownAt: now,
  }));
  const findings = r.findings.map((f) => ({
    uid: `web:${keysOf(f).join(":")}:${(f.url ?? f.finding).slice(0, 300)}`, source: "web", kind: "web_finding", coins: keysOf(f),
    value: { ticker: f.ticker, contract: f.contract, type: f.type, finding: f.finding, url: f.url, publishedAt: f.publishedAt?.toISOString() ?? null, sources: f.sources }, at: atOf(f.publishedAt, now), knownAt: now,
  }));
  const data = [...posts, ...warnings, ...findings];
  const added = data.length ? (await db.marketSignal.createMany({ data, skipDuplicates: true })).count : 0;
  // Markers: x_watch names the coins asked about for warnings; x_fetch only when the mentions were asked too.
  const markers = [
    ...(watch.length ? [{ uid: `x_watch:${now.toISOString()}`, source: "x", kind: "x_watch", coins: watch.flatMap(keysOf), value: { count: r.warnings.length, watch: watch.map((w) => ({ ticker: w.ticker, contract: w.contract })) } as object, at: now, knownAt: now }] : []),
    ...(r.kind === "market" ? [marker("x_fetch", now, r.posts.length)] : []),
  ];
  if (markers.length) await db.marketSignal.createMany({ data: markers, skipDuplicates: true });
  const noted = await noteXWarnings(r.warnings, now);
  const spent = await grokXSpentToday(now);
  await saveStatus([{ id: "x-grok", ok: true, count: r.posts.length + r.warnings.length + r.findings.length, note: `vandaag ${euro(spent)} van ${euro(settings.capCents)}${r.kind === "warnings" ? "; alleen waarschuwingen (krap binnen de daglimiet)" : ""}` }], now, deps.taskId);
  if (r.warnings.length) await agentLogger(LEARNER_ID).warn(`Grok: ${r.warnings.length} waarschuwing(en) op X: ${r.warnings.slice(0, 3).map((w) => `${w.ticker ?? w.contract}: ${w.reason}`).join("; ")}${noted ? ` (genoteerd bij ${noted} open positie(s))` : ""}`, undefined, deps.taskId);
  await recordRun("sources_x", `Grok (X + web): ${r.posts.length} vermelding(en) (${[...new Set(r.posts.map((p) => p.ticker))].slice(0, 6).join(", ") || "geen"}), ` +
    `${r.warnings.length} waarschuwing(en) en ${r.findings.length} webbericht(en) over ${watch.length} gevolgde coin(s); vandaag ${euro(spent)} van ${euro(settings.capCents)}`, now);
  return { status: "ok" as const, kind: r.kind, added, warnings: r.warnings.length, findings: r.findings.length, noted };
}

/**
 * Every hour at :31, only with an xAI key and only when due (by default once a day at 12:31 Prague): Grok's research
 * question. Ideas are stored for review only; an idea that maps to an existing feature becomes a candidate lesson
 * (origin "grok") that the walk-forward test judges on trades after today. Nothing is applied automatically.
 */
export async function collectResearch(deps: { fetchImpl?: typeof fetch; now?: Date; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  if (!isGrokXConfigured()) {
    await saveStatus([{ id: "grok-research", ok: null, count: 0, note: "wacht op xAI-sleutel" }], now, deps.taskId);
    return { status: "no_key" as const, ideas: 0, proposed: 0 };
  }
  const settings = await loadGrokSettings();
  let r: Awaited<ReturnType<typeof fetchResearch>>;
  try {
    r = await fetchResearch({ agentId: LEARNER_ID, businessId: TRADER_BUSINESS, features: knownFeatureValues(), now, fetchImpl: deps.fetchImpl, settings });
  } catch (e) {
    await saveStatus([{ id: "grok-research", ok: false, count: 0, error: (e as Error).message }], now, deps.taskId);
    return { status: "error" as const, ideas: 0, proposed: 0 };
  }
  if (r.status === "not_due") return { status: "not_due" as const, ideas: 0, proposed: 0 };
  if (r.status === "cap") {
    await saveStatus([{ id: "grok-research", ok: null, count: 0, note: `overgeslagen: ruimte binnen de daglimiet blijft voor de marktvragen (${euro(r.spentCents)} van ${euro(r.capCents)})` }], now, deps.taskId);
    return { status: "cap" as const, ideas: 0, proposed: 0 };
  }
  if (r.status !== "ok") return { status: r.status, ideas: 0, proposed: 0 };
  const day = now.toISOString().slice(0, 13);
  const rows = r.ideas.map((x, i) => ({
    uid: `grok_research:${day}:${i}`, source: "grok", kind: "grok_research", coins: [] as string[],
    value: { idea: x.idea, why: x.why, evidenceUrl: x.evidenceUrl, testableAs: x.testableAs, tested: Boolean(x.testableAs && isKnownFeatureValue(x.testableAs.split(":")[0])) }, at: now, knownAt: now,
  }));
  if (rows.length) await db.marketSignal.createMany({ data: rows, skipDuplicates: true });
  const cands = r.ideas.flatMap((x) => {
    if (!x.testableAs) return [];
    const [key, dir] = x.testableAs.split(":");
    return isKnownFeatureValue(key) ? [{ key, direction: dir as "win" | "lose", testFrom: now, why: `Idee van Grok: ${x.idea}${x.evidenceUrl ? ` (${x.evidenceUrl})` : ""}` }] : [];
  });
  const proposed = cands.length ? await proposeLessons("trade", cands, "grok") : 0;
  const spent = await grokXSpentToday(now);
  await saveStatus([{ id: "grok-research", ok: true, count: r.ideas.length, note: `vandaag ${euro(spent)} van ${euro(settings.capCents)}` }], now, deps.taskId);
  await recordRun("sources_research", `Grok-onderzoek: ${r.ideas.length} idee(ën), ${proposed} als kandidaat-les in de walk-forward-test (nooit vanzelf toegepast)`, now);
  return { status: "ok" as const, ideas: r.ideas.length, proposed };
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
  // Snapshots and Reddit/Telegram must be within 2 hours; Grok asks only a few times a day, so its markers within 24 hours.
  const X_MARKERS = ["x_fetch", "x_watch"];
  const cover = [
    ...(await db.marketSignal.groupBy({ by: ["kind"], where: { kind: { in: [...SNAP_KINDS, ...MARKER_KINDS].filter((k) => !X_MARKERS.includes(k)) }, knownAt: { gte: new Date(t - COVER_MS), lte: at } }, _count: true })),
    ...(await db.marketSignal.groupBy({ by: ["kind"], where: { kind: { in: X_MARKERS }, knownAt: { gte: new Date(t - X_COVER_MS), lte: at } }, _count: true })),
  ];
  const covered = Object.fromEntries(cover.map((c) => [c.kind, c._count > 0])) as Partial<Record<SnapKind | MarkerKind, boolean>>;
  const keys = coin.chain === "hyperliquid" ? coinKeys({ symbol: coin.symbol, label: coin.label ?? coin.symbol }).filter((k) => k === k.toUpperCase()) : coinKeys(coin);
  const snapCovered = cover.some((c) => (SNAP_KINDS as readonly string[]).includes(c.kind));
  const hits = keys.length && snapCovered
    ? await db.marketSignal.findMany({ where: { kind: { in: [...SNAP_KINDS] }, coins: { hasSome: keys }, knownAt: { gte: from, lte: at } }, select: { kind: true, knownAt: true, value: true } })
    : [];
  const news = await db.marketSignal.findMany({ where: { kind: "news", knownAt: { gte: from, lte: at } }, select: { knownAt: true, value: true }, take: 2000 });
  const global = await db.marketSignal.findFirst({ where: { kind: "cg_global", knownAt: { gte: new Date(t - COVER_MS), lte: at } }, orderBy: { knownAt: "desc" }, select: { knownAt: true, value: true } });
  const social = cover.some((c) => (MARKER_KINDS as readonly string[]).includes(c.kind))
    ? await db.marketSignal.findMany({ where: { kind: { in: [...SOCIAL_KINDS, ...WARN_KINDS] }, knownAt: { gte: from, lte: at } }, select: { kind: true, knownAt: true, value: true, coins: true }, take: 5000 })
    : [];
  const research = await db.marketSignal.findMany({ where: { kind: RESEARCH_CONFIRMED, ...(keys.length ? { coins: { hasSome: keys } } : { id: "-" }), knownAt: { gte: from, lte: at } }, select: { kind: true, knownAt: true, value: true, coins: true }, take: 200 });
  return { covered, hits, news, global, social, research };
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
  const grok = await loadGrokSettings();
  const warned = await db.marketSignal.findMany({ where: { kind: { in: ["x_warning", "web_finding"] }, knownAt: { lte: now } }, orderBy: { knownAt: "desc" }, take: 12 });
  const ideas = await db.marketSignal.findMany({ where: { kind: "grok_research", knownAt: { lte: now } }, orderBy: { knownAt: "desc" }, take: 10 });
  return {
    grok: {
      settings: grok, text: scheduleText(grok), configured: isGrokXConfigured(), spentTodayCents: await grokXSpentToday(now),
      marketHours: slotHours(grok.marketPerDay, MARKET_OFFSET_H), researchHours: slotHours(grok.researchPerDay, RESEARCH_OFFSET_H),
    },
    warnings: warned.map((r) => {
      const v = r.value as { ticker?: string | null; contract?: string | null; reason?: string; finding?: string; type?: string; url?: string | null };
      return { kind: r.kind, at: r.at.toISOString(), knownAt: r.knownAt.toISOString(), coin: v.ticker ?? v.contract ?? "?", text: v.reason ?? v.finding ?? "", type: v.type ?? null, url: v.url ?? null };
    }),
    ideas: ideas.map((r) => {
      const v = r.value as { idea?: string; why?: string; evidenceUrl?: string | null; testableAs?: string | null; tested?: boolean };
      return { at: r.knownAt.toISOString(), idea: v.idea ?? "", why: v.why ?? "", url: v.evidenceUrl ?? null, testableAs: v.testableAs ?? null, tested: Boolean(v.tested) };
    }),
    sources: SOURCES.map((s) => ({ ...s,
      every: s.id === "x-grok" ? `${grok.marketPerDay}× per dag, max ${euro(grok.capCents)}/dag` : s.id === "grok-research" ? `${grok.researchPerDay}× per dag (binnen dezelfde daglimiet)` : s.every, ok: status[s.id]?.ok ?? null, at: status[s.id]?.at ?? null, okAt: status[s.id]?.okAt ?? null, count: status[s.id]?.count ?? 0, error: status[s.id]?.error ?? null,
      note: status[s.id]?.note ?? ((s.id === "x-grok" || s.id === "grok-research") && !isGrokXConfigured() ? "wacht op xAI-sleutel" : null) })),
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

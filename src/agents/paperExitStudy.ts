// Which way of selling the paper portfolio uses (Jarne, 12 Dec, idea 5): every morning the closed trades of the
// learning trader's journal (last 45 days) are replayed on hourly candles (Hyperliquid's own, GeckoTerminal's for
// on-chain coins; free, no key) under each way of selling, after the journal's costs. Per source the way that did best on
// the older trades is used only when it also beat selling with the trader on the newest trades it was not chosen on.
import { db, getSetting, setSetting } from "../db.js";
import { tokenCandles } from "../integrations/geckoterminal.js";
import { fetchHlCandles } from "../integrations/hyperliquid.js";
import type { Candle } from "../lib/marketContext.js";
import { PAPER_RULES, type PaperRuleId, type RuleChoice, type RuleRow, type StudyTrade, chooseRule, paramsFor, ruleLabel, simulatePaperExit, MIN_RULE_TRADES } from "../lib/paperExits.js";
import { FETCH_LIMIT, mergeFetch, planFetch, sourceOf } from "../lib/priceSeries.js";
import { busy, done } from "./learnerActivity.js";
import { chainOf, coinKey, journalPath, loadSeries, pruneStore, realCoin, saveSeries, storeStats } from "./priceStore.js";

const KEY = "learner.paperExits";
const DAY = 86_400_000;
export const STUDY_DAYS = 45;
/** 17 Dec: with candles kept per coin (src/agents/priceStore.ts) a morning asks only coins with a trade not covered yet;
 * the fetch budget, not these caps, decides how many (GeckoTerminal about 100 in 8 min, Hyperliquid many more). */
const MAX_CHAIN_COINS = 150;
const MAX_HL_COINS = 150;
/** 17 Dec: the study timed out after 15 min (4282 closed trades, 60 coins asked every morning, GeckoTerminal's 429
 * waits of 20-60 s). Asking for candles now stops starting new coins after this budget; the study runs on what it has
 * (the paths kept from earlier mornings included) and the rest is asked the next morning. */
export const FETCH_BUDGET_MS = 8 * 60_000;
/** GeckoTerminal allows about 30 calls a minute and a coin is two calls: one coin per 4.5 s stays near 22. */
export const GECKO_PAUSE_MS = 4_500;
export const HL_PAUSE_MS = 500;
/** A coin that gave no candles (no pool, unknown) is not asked again for this long. */
const NO_DATA_DAYS = 7;
const NO_DATA_KEY = "learner.paperExits.noData";
export const GROUPS = ["fomo", "wallet", "hyperliquid", "onchain"] as const;
export type Group = (typeof GROUPS)[number];
export const GROUP_LABEL: Record<Group, string> = { fomo: "FOMO-traders", wallet: "goede wallets", hyperliquid: "Hyperliquid", onchain: "alle on-chain trades samen" };

export interface PaperExitStudy {
  at: string;
  /** Closed trades studied (their coin's candles cover them) */
  trades: number;
  /** Closed trades of the window on a real coin: what could be studied */
  available?: number;
  /** Coins asked for candles this morning */
  fetched?: number;
  coins: number;
  groups: Partial<Record<Group, RuleChoice & { labels: Record<PaperRuleId, string> }>>;
  /** The way of selling per source of a new paper position */
  plan: Record<"fomo" | "wallet" | "hyperliquid", { rule: PaperRuleId; basis: Group }>;
  errors: string[];
}

export const loadPaperExits = () => getSetting<PaperExitStudy>(KEY);

/** The way of selling for a new paper position of this source (selling with the trader until the study chose otherwise). */
export async function exitRuleFor(source: string): Promise<PaperRuleId> {
  const s = await loadPaperExits().catch(() => null);
  const key = source === "hyperliquid" ? "hyperliquid" : source === "wallet" ? "wallet" : "fomo";
  return s?.plan?.[key]?.rule ?? "follow";
}

type CandleFn = (chain: string, symbol: string, start: Date, end: Date, deadline?: number) => Promise<Candle[]>;
interface StudyDeps {
  now?: Date; candles?: CandleFn; fetchImpl?: typeof fetch; taskId?: string;
  /** Pause after each GeckoTerminal coin / each Hyperliquid coin (none when left out, as in tests). */
  pauseMs?: number; hlPauseMs?: number;
  /** Time for asking candles (default FETCH_BUDGET_MS), measured on `clock` (default Date.now). */
  budgetMs?: number; clock?: () => number; sleep?: (ms: number) => Promise<void>;
}

export async function runPaperExitStudy(deps: StudyDeps = {}) {
  const now = deps.now ?? new Date();
  const clock = deps.clock ?? Date.now;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const stopAt = clock() + (deps.budgetMs ?? FETCH_BUDGET_MS);
  await busy("manieren van verkopen testen op de gesloten trades van het dagboek (na kosten)", now);
  const rows = await db.journalEntry.findMany({
    where: { domain: "trade", closedAt: { gte: new Date(now.getTime() - STUDY_DAYS * DAY) }, ret: { not: null } },
    select: { id: true, at: true, closedAt: true, ret: true, symbol: true, market: true, info: true, side: true, source: true, entryPrice: true, exitPrice: true },
  });
  const usable = rows.filter((e) => realCoin(e) && Number.isFinite(e.ret));
  // 17 Dec: candles are kept per coin with the range they cover (src/agents/priceStore.ts); only coins with a trade not
  // covered yet are asked, and only for the missing start or end.
  const byCoin = new Map<string, typeof usable>();
  for (const e of usable) {
    const k = coinKey(chainOf(e)!, e.symbol);
    byCoin.set(k, [...(byCoin.get(k) ?? []), e]);
  }
  const series = await loadSeries([...byCoin.keys()]);
  const plans = new Map([...byCoin].map(([k, list]) => [k, planFetch(series.get(k), list.map((e) => ({ at: e.at.getTime(), traderAt: e.closedAt!.getTime() })), now.getTime())]));
  const count = new Map<string, number>();
  for (const [k, list] of byCoin) {
    if (!plans.get(k)!.length) continue;
    const s = series.get(k);
    count.set(k, s ? list.filter((e) => !journalPath(e, series, now)).length : list.length);
  }
  const noData = Object.fromEntries(Object.entries((await getSetting<Record<string, number>>(NO_DATA_KEY).catch(() => null)) ?? {})
    .filter(([, t]) => t > now.getTime() - NO_DATA_DAYS * DAY));
  const ranked = [...count.entries()].filter(([k]) => !(k in noData)).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  // Hyperliquid first: one quick call a coin, and a GeckoTerminal 429 no longer costs these.
  const coins = [...ranked.filter((k) => k.startsWith("hyperliquid|")).slice(0, MAX_HL_COINS), ...ranked.filter((k) => !k.startsWith("hyperliquid|")).slice(0, MAX_CHAIN_COINS)];
  const fetchCandles: CandleFn = deps.candles ?? ((chain, sym, s, e, deadline) => (chain === "hyperliquid" ? fetchHlCandles(sym, s, e, "1h", deps.fetchImpl) : tokenCandles(chain, sym, s, e, deps.fetchImpl, undefined, deadline)));
  const errors: string[] = [];
  let asked = 0;
  let geckoBlocked = false;
  coinsLoop: for (const k of coins) {
    const hl = k.startsWith("hyperliquid|");
    if (!hl && geckoBlocked) continue;
    const [chain, sym] = [k.slice(0, k.indexOf("|")), k.slice(k.indexOf("|") + 1)];
    let first = true;
    for (const req of plans.get(k)!) {
      if (clock() >= stopAt) {
        errors.push(`tijd op: ${asked} van ${coins.length} coins gevraagd, de rest volgende ochtend`);
        break coinsLoop;
      }
      if (first) asked++;
      first = false;
      try {
        const c = await fetchCandles(chain, sym, new Date(req.start), new Date(req.end), Date.now() + (stopAt - clock()));
        const merged = mergeFetch(series.get(k), req, c, FETCH_LIMIT[sourceOf(chain)]);
        if (merged) {
          series.set(k, merged);
          // Saved at once: a time-out later this morning keeps what was asked.
          await saveSeries(k, merged);
        } else noData[k] = now.getTime();
      } catch (err) {
        errors.push(`${sym.slice(0, 10)}: ${(err as Error).message.slice(0, 80)}`);
        // GeckoTerminal says stop: no more on-chain coins this morning (Hyperliquid was asked first).
        if (/429/.test((err as Error).message) && !hl) geckoBlocked = true;
      }
      const pause = hl ? deps.hlPauseMs : deps.pauseMs;
      if (pause) await sleep(pause);
      if (geckoBlocked && !hl) break;
    }
  }
  await setSetting(NO_DATA_KEY, noData).catch(() => undefined);
  const byGroup = new Map<Group, RuleRow[]>(GROUPS.map((g) => [g, []]));
  const used = new Set<string>();
  for (const e of usable) {
    const chain = chainOf(e)!;
    const path = journalPath(e, series, now);
    if (!path) continue;
    used.add(coinKey(chain, e.symbol));
    const t: StudyTrade = { side: path.side, entry: path.entry, openedAt: e.at, traderAt: e.closedAt!, traderPx: path.traderPx };
    const p = paramsFor(chain);
    const row = { at: e.at, ...Object.fromEntries(PAPER_RULES.map((id) => [id, simulatePaperExit(id, p, t, path.candles, path.cost)])) } as RuleRow;
    const groups: Group[] = chain === "hyperliquid" ? ["hyperliquid"] : ["onchain", ...(e.source === "fomo" ? (["fomo"] as Group[]) : e.source === "wallet" ? (["wallet"] as Group[]) : [])];
    for (const g of groups) byGroup.get(g)!.push(row);
  }
  const result: PaperExitStudy["groups"] = {};
  for (const g of GROUPS) {
    const list = byGroup.get(g)!;
    if (!list.length) continue;
    const p = paramsFor(g === "hyperliquid" ? "hyperliquid" : "solana");
    result[g] = { ...chooseRule(list, p), labels: Object.fromEntries(PAPER_RULES.map((id) => [id, ruleLabel(id, p)])) as Record<PaperRuleId, string> };
  }
  const pick = (g: Group): { rule: PaperRuleId; basis: Group } => {
    const own = result[g];
    if (own && own.n >= MIN_RULE_TRADES) return { rule: own.plan, basis: g };
    if (g !== "hyperliquid" && result.onchain) return { rule: result.onchain.plan, basis: "onchain" };
    return { rule: "follow", basis: g };
  };
  const study: PaperExitStudy = {
    at: now.toISOString(), trades: byGroup.get("onchain")!.length + byGroup.get("hyperliquid")!.length, available: usable.length, fetched: asked,
    coins: used.size, groups: result, plan: { fomo: pick("fomo"), wallet: pick("wallet"), hyperliquid: pick("hyperliquid") }, errors,
  };
  await setSetting(KEY, study);
  await pruneStore(now).catch((err: Error) => { errors.push(`koersverloop opruimen: ${err.message.slice(0, 80)}`); });
  // The per-trade cache before 17 Dec (newest 400 trades only), replaced by the series per coin.
  await db.setting.deleteMany({ where: { key: "learner.exitPaths" } }).catch(() => undefined);
  const store = await storeStats().catch(() => null);
  const say = (k: "fomo" | "wallet" | "hyperliquid") => `${GROUP_LABEL[k]}: ${ruleLabel(study.plan[k].rule, paramsFor(k === "hyperliquid" ? "hyperliquid" : "solana"))}`;
  await done("paper_exits", `Verkoopmanieren getest op ${study.trades} van ${study.available} gesloten trades (${study.coins} coins met koersdata, ${asked} gevraagd${store ? `; bewaard: ${store.coins} coins, ${store.candles} uurkaarsen` : ""}). Papieren portefeuille verkoopt nu: ${say("fomo")}; ${say("wallet")}; ${say("hyperliquid")}.` +
    (errors.length ? ` Problemen: ${errors.slice(0, 3).join(" · ")}` : ""), { plan: study.plan }, deps.taskId, now);
  return { trades: study.trades, available: usable.length, fetched: asked, coins: study.coins, plan: study.plan, errors };
}

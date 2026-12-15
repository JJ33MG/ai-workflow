// The self-improvement loop of the learning trader (Jarne, 14 Dec): every night the last weeks of the journal are
// replayed through the paper portfolio's rules for each candidate value of each lever (one lever at a time against the
// current settings, plus a small random search over combinations), and a candidate replaces the current value only when
// it wins honestly. Pure: no database, no network.
//
// Against look-ahead:
// - a trade's score is the one it got before its outcome was known: the live score, or a walk-forward model trained only
//   on trades closed before the trade's week (src/lib/learnerSim.ts judgeOutOfSample); filters read only entry features;
// - the replay walks forward in time: a position frees its slot, its cash and its result only at the moment it was
//   sold; the stake and the daily loss stop see only what was sold before the new entry;
// - other ways of selling run on hourly candles from after the entry only, a stop before a take-profit within an hour.
// Against overfitting:
// - a few hand-picked values per lever, no fitted numbers;
// - the window is split in time: the older two thirds choose (only trades sold before the split, "purged"), the newest
//   third, never seen by that choice, must confirm: more net profit, a drawdown not deeper than the margin, at least 30
//   trades, and a luck check on the day-by-day difference (z-test and bootstrap, Bonferroni over the levers tested);
// - one change a night, one per lever a week, and a change is undone after a week that went worse with it.
import { dayOf as pragueDay } from "./calendar.js";
import { zFor } from "./copytradePatterns.js";
import type { Candle } from "./marketContext.js";
import { simulatePaperExitAt } from "./paperExits.js";
import { stakeFor } from "./paperPortfolio.js";
import { EXIT_LEVERS, LEVERS, type LeverKey, type LeverValue, type LeverValues, entryBlock, exitParamsOf, exitRuleOf, limitsOf, sellsWithTrader } from "./levers.js";

const DAY = 86_400_000;
export const START_EUR = 100;

export const RULES = {
  /** The candidate needs this many trades in the newest third */
  minTrades: 30,
  /** Its drawdown may be at most this much deeper than the current value's (share, plus euros) */
  ddShare: 0.25,
  ddEur: 1,
  /** One-sided chance of luck over all levers tested together (Bonferroni) */
  alpha: 0.05,
  /** One change per lever per this many days; a change is reviewed after the same period */
  lockDays: 7,
  /** At most this many changes a night */
  perNight: 1,
  /** Random combinations tried a night (reported, never promoted) */
  combos: 24,
  bootstrap: 2000,
} as const;

/** The price path after the entry of one journal trade (saved by the exit study), for the other ways of selling. */
export interface TradePath { side: string; entry: number; traderAt: number; traderPx: number; cost: number; candles: Candle[] }

export interface ReplayTrade {
  id: string;
  at: Date;
  closedAt: Date;
  /** Return after costs when sold with the trader (the journal's outcome) */
  ret: number;
  symbol: string;
  source: string | null;
  market: string | null;
  side: string;
  f: Record<string, string>;
  /** The score it got without knowing its outcome (live or walk-forward), or null when there is none */
  score: number | null;
  path?: TradePath | null;
}

export interface Metrics {
  n: number;
  netEur: number;
  winRate: number | null;
  /** Deepest fall of the realized value from its top, in € */
  maxDdEur: number;
  /** Trades sold "with the trader" because no price path was known for the chosen way of selling */
  approx: number;
  /** Profit per Prague day of the sale (for the luck check) */
  byDay: Record<string, number>;
}

const cents = (x: number) => Math.round(x * 100) / 100;
// The Prague day of a moment, per quarter hour (every time zone offset is a whole quarter hour): toLocaleDateString is slow.
const days = new Map<number, string>();
function dayOf(d: Date): string {
  const k = Math.floor(d.getTime() / 900_000);
  let v = days.get(k);
  if (!v) { if (days.size > 50_000) days.clear(); v = pragueDay(new Date(k * 900_000)); days.set(k, v); }
  return v;
}
export type ExitCache = Map<string, { ret: number; at: number; approx: boolean }>;

/** A trade's return and sale moment under these values: the journal's when selling with the trader, else simulated. */
export function exitOf(t: ReplayTrade, v: LeverValues, cache?: ExitCache): { ret: number; at: number; approx: boolean } {
  if (sellsWithTrader(v, t.source)) return { ret: t.ret, at: t.closedAt.getTime(), approx: false };
  const fallback = { ret: t.ret, at: t.closedAt.getTime(), approx: true };
  if (!t.path) return fallback;
  const rule = exitRuleOf(v, t.source);
  const p = exitParamsOf(v, t.market);
  const key = `${t.id}|${rule}|${p.tp}|${p.trail}|${p.sl}|${p.maxHoldH}`;
  const hit = cache?.get(key);
  if (hit) return hit;
  const r = simulatePaperExitAt(rule, p, { side: t.path.side, entry: t.path.entry, openedAt: t.at, traderAt: new Date(t.path.traderAt), traderPx: t.path.traderPx }, t.path.candles, t.path.cost);
  const out = r ? { ret: r.ret, at: r.at, approx: false } : fallback;
  cache?.set(key, out);
  return out;
}

export interface Window { from: number; to: number; purgeAt?: number; onlyPaths?: boolean }

/**
 * The paper portfolio of €100 replayed on the trades opened in [from, to) under these values: score cut-off and
 * filters, then in time order the stake by confidence, open positions, cash, the daily loss stop and trades per day.
 * With `purgeAt`, only trades sold before it count (their outcome was known by then).
 */
export function replay(trades: ReplayTrade[], v: LeverValues, w: Window, cache?: ExitCache): Metrics {
  const limits = limitsOf(v);
  const enterAt = Number(v.enterAt);
  const list = trades
    .filter((t) => t.at.getTime() >= w.from && t.at.getTime() < w.to && t.score != null && t.score >= enterAt && (!w.onlyPaths || t.path) && !entryBlock(v, t))
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  let cash = START_EUR, realized = START_EUR, peak = START_EUR, dd = 0, n = 0, wins = 0, approx = 0;
  const open: { exitAt: number; stake: number; pnl: number; symbol: string }[] = [];
  const dayPnl = new Map<string, number>();
  const dayCount = new Map<string, number>();
  const settle = (until: number) => {
    open.sort((a, b) => a.exitAt - b.exitAt);
    while (open.length && open[0].exitAt <= until) {
      const p = open.shift()!;
      cash += p.stake + p.pnl;
      realized += p.pnl;
      peak = Math.max(peak, realized);
      dd = Math.max(dd, peak - realized);
      const d = dayOf(new Date(p.exitAt));
      dayPnl.set(d, (dayPnl.get(d) ?? 0) + p.pnl);
    }
  };
  for (const t of list) {
    const ex = exitOf(t, v, cache);
    if (w.purgeAt != null && ex.at >= w.purgeAt) continue;
    const now = t.at.getTime();
    settle(now);
    const day = dayOf(t.at);
    const equity = cash + open.reduce((a, p) => a + p.stake, 0);
    const stake = stakeFor(t.score!, equity, limits);
    if (open.length >= limits.maxOpen || (dayPnl.get(day) ?? 0) <= -limits.dayLossEur) continue;
    if (limits.maxPerDay > 0 && (dayCount.get(day) ?? 0) >= limits.maxPerDay) continue;
    if (!(stake > 0) || cash < stake || open.some((p) => p.symbol === t.symbol)) continue;
    cash -= stake;
    open.push({ exitAt: Math.max(ex.at, now), stake, pnl: stake * ex.ret, symbol: t.symbol });
    dayCount.set(day, (dayCount.get(day) ?? 0) + 1);
    n++;
    if (ex.ret > 0) wins++;
    if (ex.approx) approx++;
  }
  settle(Infinity);
  return { n, netEur: cents(realized - START_EUR), winRate: n ? wins / n : null, maxDdEur: cents(dd), approx, byDay: Object.fromEntries([...dayPnl].map(([d, x]) => [d, cents(x)])) };
}

/** Deterministic random numbers (mulberry32): the same night gives the same draws. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Luck { days: number; meanEur: number; z: number; need: number; bootLowEur: number; pass: boolean }

/**
 * Against luck: the day-by-day difference in profit (candidate minus current, 0 on days without sales) must be above
 * zero by a z-test at the widened level and its bootstrap lower bound (same level) must be above zero too.
 */
export function luckCheck(cand: Record<string, number>, cur: Record<string, number>, windowDays: string[], alpha: number, seed = 1): Luck {
  const days = [...new Set([...windowDays, ...Object.keys(cand), ...Object.keys(cur)])].sort();
  const d = days.map((x) => (cand[x] ?? 0) - (cur[x] ?? 0));
  const n = d.length;
  const need = zFor(alpha);
  const mean = n ? d.reduce((a, b) => a + b, 0) / n : 0;
  if (n < 5) return { days: n, meanEur: cents(mean), z: 0, need, bootLowEur: 0, pass: false };
  const sd = Math.sqrt(d.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1));
  const z = sd > 0 ? mean / (sd / Math.sqrt(n)) : mean > 0 ? Infinity : 0;
  const r = rng(seed);
  const means: number[] = [];
  for (let b = 0; b < RULES.bootstrap; b++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += d[Math.floor(r() * n)];
    means.push(s / n);
  }
  means.sort((a, b) => a - b);
  const low = means[Math.min(means.length - 1, Math.floor(alpha * means.length))];
  return { days: n, meanEur: cents(mean), z: Number.isFinite(z) ? Math.round(z * 100) / 100 : 99, need: Math.round(need * 100) / 100, bootLowEur: cents(low), pass: z > need && low > 0 };
}

export interface Pair { sel: Metrics; conf: Metrics }

const sgnEur = (x: number) => `${x >= 0 ? "+" : "−"}€${Math.abs(x).toFixed(2).replace(".", ",")}`;

/** The parts of the promotion rule a strategy may set for itself (the swing test, 15 Dec: fewer, longer trades). */
export interface JudgeRules { minTrades: number; ddShare: number; ddEur: number }

/** The promotion rule (Jarne, 14 Dec): better on the unseen newest third, not deeper, enough trades, not luck. */
export function judgeCandidate(cur: Pair, cand: Pair, luck: Luck | null, rules: JudgeRules = RULES): { passes: boolean; verdict: string } {
  const no = (verdict: string) => ({ passes: false, verdict });
  if (!(cand.sel.netEur > cur.sel.netEur)) return no(`niet beter op de oudere trades (${sgnEur(cand.sel.netEur)} tegen ${sgnEur(cur.sel.netEur)})`);
  if (cand.conf.n < rules.minTrades) return no(`te weinig trades in de nieuwste periode (${cand.conf.n} van de ${rules.minTrades})`);
  if (!(cand.conf.netEur > cur.conf.netEur)) return no(`beter op de oudere trades, niet op de nieuwste (${sgnEur(cand.conf.netEur)} tegen ${sgnEur(cur.conf.netEur)})`);
  const limit = cur.conf.maxDdEur * (1 + rules.ddShare) + rules.ddEur;
  if (cand.conf.maxDdEur > limit) return no(`diepere daling op de nieuwste trades (€${cand.conf.maxDdEur.toFixed(2)} tegen hoogstens €${limit.toFixed(2)})`);
  if (!luck?.pass) return no(`beter, maar kan toeval zijn (z ${luck?.z ?? 0} van ${luck?.need ?? "?"} nodig, ${luck?.days ?? 0} dagen)`);
  return { passes: true, verdict: `beter op de nieuwste trades: ${sgnEur(cand.conf.netEur)} tegen ${sgnEur(cur.conf.netEur)} over ${cand.conf.n} trades, daling €${cand.conf.maxDdEur.toFixed(2)} tegen €${cur.conf.maxDdEur.toFixed(2)}` };
}

export type Slim = Omit<Metrics, "byDay">;
export const slim = (m: Metrics): Slim => ({ n: m.n, netEur: m.netEur, winRate: m.winRate, maxDdEur: m.maxDdEur, approx: m.approx });

export interface CandidateResult { value: LeverValue; sel: Slim; conf: Slim; chosen: boolean; passes: boolean; verdict: string; luck: Luck | null }
export interface LeverResult { key: LeverKey; current: LeverValue; onlyPaths: boolean; cur: { sel: Slim; conf: Slim }; candidates: CandidateResult[]; locked: boolean; verdict: string }
export interface ComboResult { changes: Partial<Record<LeverKey, LeverValue>>; sel: Slim; conf: Slim; passes: boolean; verdict: string }
export interface Promotion { key: LeverKey; from: LeverValue; to: LeverValue; before: Slim; after: Slim; verdict: string }
export interface Experiment {
  at: string; days: number; from: string; split: string; to: string;
  /** Trades in the window with a score known before their outcome, and how many of them have a price path */
  trades: number; withPaths: number;
  base: { sel: Slim; conf: Slim };
  levers: LeverResult[];
  combos: ComboResult[];
  promote: Promotion | null;
  alpha: number;
}

/** The Prague days from `from` up to `to`. */
export function daysIn(from: number, to: number): string[] {
  const out = new Set<string>();
  for (let t = from; t < to; t += 6 * 3600_000) out.add(dayOf(new Date(t)));
  if (to > from) out.add(dayOf(new Date(to - 1)));
  return [...out].sort();
}

/** One lever as the generic search sees it: its key, every allowed value and how a value reads. */
export interface SearchDef<K extends string> { key: K; values: LeverValue[]; text: (v: LeverValue) => string }

export interface SearchOptions<K extends string> {
  /** End of the window (ms): a lever changed less than `lockDays` before it is locked */
  to: number;
  /** The Prague days of the confirming period, for the luck check */
  confDays: string[];
  lastChange?: Partial<Record<K, string>>;
  seed: number;
  combos: number;
  lockDays: number;
  rules?: JudgeRules;
  /** Why a lever cannot be judged at all yet (e.g. no price paths), or null */
  noData?: (key: K, cur: Pair) => string | null;
  /** An extra condition a winning candidate must meet (e.g. folds of the confirming period), or null when it does */
  extra?: (cur: Pair, cand: Pair) => string | null;
}

export interface SearchResult<K extends string> {
  levers: { key: K; current: LeverValue; cur: { sel: Slim; conf: Slim }; candidates: CandidateResult[]; locked: boolean; verdict: string }[];
  combos: { changes: Partial<Record<K, LeverValue>>; sel: Slim; conf: Slim; passes: boolean; verdict: string }[];
  promote: { key: K; from: LeverValue; to: LeverValue; before: Slim; after: Slim; verdict: string } | null;
  base: { sel: Slim; conf: Slim };
  alpha: number;
}

/**
 * The search shared by the learning trader and the swing test (15 Dec): every candidate of every lever against the
 * current values, the best on the older part confirmed on the newest part (Bonferroni over the levers tested, luck
 * check, the promotion rule), a lock per lever, at most one promotion (the passing one that adds most), plus a fixed
 * budget of random combinations of 2-3 levers (shown, never promoted). `pair` replays the older and newest parts.
 */
export function searchLevers<K extends string>(defs: SearchDef<K>[], values: Record<K, LeverValue>, pair: (v: Record<K, LeverValue>, key: K | null) => Pair, o: SearchOptions<K>): SearchResult<K> {
  const cands = (key: K, current: LeverValue) => defs.find((d) => d.key === key)!.values.filter((v) => v !== current);
  const judge = (cur: Pair, cand: Pair, luck: Luck | null) => {
    const j = judgeCandidate(cur, cand, luck, o.rules ?? RULES);
    if (!j.passes || !o.extra) return j;
    const why = o.extra(cur, cand);
    return why ? { passes: false, verdict: why } : j;
  };
  const raw = defs.map((d) => {
    const cur = pair(values, d.key);
    const list = cands(d.key, values[d.key]).map((value) => ({ value, ...pair({ ...values, [d.key]: value }, d.key) }));
    const best = list.filter((c) => c.sel.netEur > cur.sel.netEur).sort((a, b) => b.sel.netEur - a.sel.netEur)[0] ?? null;
    return { d, cur, cands: list, best };
  });
  const tested = raw.filter((r) => r.best).length;
  const alpha = RULES.alpha / Math.max(1, tested);
  const lockMs = o.lockDays * DAY;
  let promote: (NonNullable<SearchResult<K>["promote"]> & { gain: number }) | null = null;

  const levers = raw.map(({ d, cur, cands: list, best }) => {
    const last = o.lastChange?.[d.key];
    const locked = Boolean(last && o.to - Date.parse(last) < lockMs);
    const candidates: CandidateResult[] = list.map((c) => {
      const chosen = c === best;
      const luck = chosen ? luckCheck(c.conf.byDay, cur.conf.byDay, o.confDays, alpha, o.seed) : null;
      const j = chosen ? judge(cur, c, luck) : { passes: false, verdict: c.sel.netEur > cur.sel.netEur ? "niet de beste op de oudere trades" : judgeCandidate(cur, c, null, o.rules ?? RULES).verdict };
      return { value: c.value, sel: slim(c.sel), conf: slim(c.conf), chosen, passes: j.passes, verdict: j.verdict, luck };
    });
    const win = candidates.find((c) => c.chosen);
    const nothing = o.noData?.(d.key, cur) ?? null;
    let verdict: string;
    if (nothing) verdict = nothing;
    else if (!win) verdict = "de huidige waarde blijft: geen kandidaat beter op de oudere trades";
    else if (!win.passes) verdict = `${d.text(win.value)}: ${win.verdict}`;
    else if (locked) verdict = `${d.text(win.value)} slaagt, maar deze hefboom veranderde de laatste ${o.lockDays} dagen al`;
    else verdict = `${d.text(win.value)} slaagt: ${win.verdict}`;
    if (win?.passes && !locked) {
      const gain = win.conf.netEur - cur.conf.netEur;
      if (!promote || gain > promote.gain) promote = { key: d.key, from: values[d.key], to: win.value, before: slim(cur.conf), after: win.conf, verdict: win.verdict, gain };
    }
    return { key: d.key, current: values[d.key], cur: { sel: slim(cur.sel), conf: slim(cur.conf) }, candidates, locked, verdict };
  });

  // Random search: a fixed budget of combinations of 2-3 levers, judged by the same rule at a level widened for the budget.
  const base = pair(values, null);
  const r = rng(o.seed ^ 0x9e3779b9);
  const budget = o.combos;
  const seen = new Set<string>();
  const combos: SearchResult<K>["combos"] = [];
  for (let i = 0; i < budget * 3 && combos.length < budget; i++) {
    const all = defs.map((d) => d.key);
    for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; }
    const keys = all.slice(0, 2 + Math.floor(r() * 2));
    const changes: Partial<Record<K, LeverValue>> = {};
    for (const k of keys) {
      const c = cands(k, values[k]);
      changes[k] = c[Math.floor(r() * c.length)];
    }
    const sig = Object.entries(changes).sort().map(([k, x]) => `${k}=${x}`).join("&");
    if (seen.has(sig)) continue;
    seen.add(sig);
    const p = pair({ ...values, ...changes }, null);
    const luck = p.sel.netEur > base.sel.netEur ? luckCheck(p.conf.byDay, base.conf.byDay, o.confDays, RULES.alpha / budget, o.seed + i) : null;
    const j = judge(base, p, luck);
    combos.push({ changes, sel: slim(p.sel), conf: slim(p.conf), passes: j.passes, verdict: j.verdict });
  }
  combos.sort((a, b) => b.conf.netEur - a.conf.netEur);
  const p = promote as (NonNullable<SearchResult<K>["promote"]> & { gain: number }) | null;
  return {
    levers, combos: combos.slice(0, 5), base: { sel: slim(base.sel), conf: slim(base.conf) }, alpha,
    promote: p ? { key: p.key, from: p.from, to: p.to, before: p.before, after: p.after, verdict: p.verdict } : null,
  };
}

/**
 * One night's experiment on the journal: every candidate of every lever against the current values, the best on the
 * older two thirds confirmed on the newest third, plus a fixed budget of random combinations (shown, never promoted).
 * `lastChange` locks a lever for a week after its last change. At most one promotion: the passing one that adds most.
 */
export function runExperiment(trades: ReplayTrade[], values: LeverValues, o: { now: Date; days: number; lastChange?: Partial<Record<LeverKey, string>>; seed?: number; combos?: number }): Experiment {
  const to = o.now.getTime();
  const from = to - o.days * DAY;
  const split = Math.round(from + ((to - from) * 2) / 3);
  const cache: ExitCache = new Map();
  const pairOf = (v: LeverValues, onlyPaths: boolean) => ({
    sel: replay(trades, v, { from, to: split, purgeAt: split, onlyPaths }, cache),
    conf: replay(trades, v, { from: split, to, onlyPaths }, cache),
  });
  const inWindow = trades.filter((t) => t.at.getTime() >= from && t.at.getTime() < to && t.score != null);
  const x = searchLevers<LeverKey>(LEVERS, values, (v, key) => pairOf(v, key != null && EXIT_LEVERS.has(key)), {
    to, confDays: daysIn(split, to), lastChange: o.lastChange, seed: o.seed ?? 1, combos: o.combos ?? RULES.combos, lockDays: RULES.lockDays,
    noData: (key, cur) => (EXIT_LEVERS.has(key) && !cur.sel.n && !cur.conf.n ? "nog geen koersverloop na de instap bekend (de verkoopstudie verzamelt het elke ochtend)" : null),
  });
  return {
    at: o.now.toISOString(), days: o.days, from: new Date(from).toISOString(), split: new Date(split).toISOString(), to: o.now.toISOString(),
    trades: inWindow.length, withPaths: inWindow.filter((t) => t.path).length,
    base: x.base, levers: x.levers.map((l) => ({ ...l, onlyPaths: EXIT_LEVERS.has(l.key) })), combos: x.combos,
    promote: x.promote,
    alpha: x.alpha,
  };
}

export interface Change {
  at: string;
  key: LeverKey;
  from: LeverValue;
  to: LeverValue;
  kind: "promote" | "revert";
  /** The current and the new value on the newest third of the experiment that made the change */
  before: Slim | null;
  after: Slim | null;
  verdict: string;
  /** After a week: the week with the new value against the same week with the old one (trades opened in that week) */
  reviewedAt?: string;
  review?: { newV: Slim; oldV: Slim; worse: boolean } | null;
  /** Since the change, up to the last night: new against old */
  effect?: { at: string; newV: Slim; oldV: Slim } | null;
}

/**
 * The new value against the old one on the trades opened since the change (up to `until`), with all other levers as
 * they are now. Only trades opened after the change count, so this is out-of-sample for the change.
 */
export function compareSince(trades: ReplayTrade[], values: LeverValues, c: Pick<Change, "at" | "key" | "from" | "to">, until: Date, cache?: ExitCache) {
  const w: Window = { from: Date.parse(c.at), to: until.getTime(), onlyPaths: EXIT_LEVERS.has(c.key) };
  const newV = replay(trades, { ...values, [c.key]: c.to }, w, cache);
  const oldV = replay(trades, { ...values, [c.key]: c.from }, w, cache);
  return { newV: slim(newV), oldV: slim(oldV), worse: newV.netEur < oldV.netEur };
}

/** A promotion is due for its review a week after it was made, once. */
export const reviewDue = (c: Change, now: Date) => c.kind === "promote" && !c.reviewedAt && now.getTime() - Date.parse(c.at) >= RULES.lockDays * DAY;

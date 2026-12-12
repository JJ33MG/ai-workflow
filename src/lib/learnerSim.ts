// "Wat als je had ingezet?" (Jarne, 12 Dec): what a fixed stake per trade would have made over the last 7, 30 or 90 days
// with three choices: only the learning trader's own "instappen", blindly copying every journaled trade, or the same
// money in BTC at the start. Returns are the journal's, after our realistic costs. Pure: no database, no network.
//
// Honesty rule: a trade only counts as one of the trader's picks when it was judged out-of-sample, i.e. without knowing
// its outcome. Either the live score the model gave when the signal came in (before the trade closed), or a walk-forward
// score from a model trained only on trades that had closed before the start of the trade's week (so never on the trade
// itself, nor on anything that closed after it opened). Too few such judgments in the period: no line, and it says so.
import type { Sample } from "./copytradePatterns.js";
import { MIN_TRAIN, NOT_READY_REASON, type StoredModel, judge, trainLogistic } from "./learnerModel.js";
import { dayOf } from "./calendar.js";
import { entryFeatures } from "./journal.js";
import { lessonLabel } from "./lessons.js";
import { pragueMidnight } from "./scoreboard.js";

const DAY = 86_400_000;
/** The walk-forward model is retrained at the start of every block of this many days (from the period's start). */
const BLOCK_DAYS = 7;
export const SIM_DAYS = [7, 30, 90] as const;
export const STAKE_MIN = 1;
export const STAKE_MAX = 1000;
/** Fewer out-of-sample judgments than this in the period: no "Keuzes van de trader" line. */
export const MIN_JUDGED = 20;

export const BUCKETS = ["< −50%", "−50 tot −10%", "−10 tot 0%", "0 tot +10%", "+10 tot +50%", "> +50%"] as const;
const bucketOf = (r: number) => (r < -0.5 ? 0 : r < -0.1 ? 1 : r < 0 ? 2 : r < 0.1 ? 3 : r <= 0.5 ? 4 : 5);

/** What older backfilled rows carried instead of the coin: the chain, the kind of coin, or nothing. */
const PLACEHOLDERS = new Set(["solana", "evm", "hyperliquid", "groot", "ander", "?", ""]);

/**
 * The coin as people know it: the token's name when the journal has one, else the Hyperliquid coin or a short token
 * address, and only when nothing is known "onbekende coin (solana)".
 */
export function coinLabel(e: { label: string | null; symbol: string; market: string | null }): string {
  if (e.label && !PLACEHOLDERS.has(e.label)) return e.label;
  const sym = e.symbol ?? "";
  if (!PLACEHOLDERS.has(sym) && sym !== e.market) {
    if (/^0x[0-9a-fA-F]{20,}$/.test(sym)) return `${sym.slice(0, 6)}…${sym.slice(-4)}`;
    if (sym.length > 20) return `${sym.slice(0, 4)}…${sym.slice(-4)}`;
    return sym;
  }
  return e.market ? `onbekende coin (${e.market})` : "onbekende coin";
}

export type SimParams = { ok: true; stake: number; days: number } | { ok: false; error: string };

/** ?stake=10&days=30 → checked numbers (defaults €10 and 30 days). */
export function parseSimParams(q: { stake?: unknown; days?: unknown }): SimParams {
  const days = q.days == null || q.days === "" ? 30 : Number(q.days);
  if (!(SIM_DAYS as readonly number[]).includes(days)) return { ok: false, error: `Kies 7, 30 of 90 dagen.` };
  const stake = q.stake == null || q.stake === "" ? 10 : Number(String(q.stake).replace(",", "."));
  if (!Number.isFinite(stake) || stake < STAKE_MIN || stake > STAKE_MAX) return { ok: false, error: `De inzet per trade moet tussen €${STAKE_MIN} en €${STAKE_MAX} liggen.` };
  return { ok: true, stake: Math.round(stake * 100) / 100, days };
}

export interface SimTrade {
  id: string;
  at: Date;
  closedAt: Date;
  /** Return after costs: 0.1 = +10% */
  ret: number;
  label: string;
  source: string | null;
  market: string | null;
  side: string;
  trader: string;
  f: Record<string, string>;
  /** The score the model gave when the signal came in, if any. */
  live?: { decision: string; score: number | null; reason: string | null; scoredAt: Date } | null;
}

export interface Judged { decision: string; score: number | null; reason: string; by: "live" | "walk-forward" }

const cache = new Map<string, Pick<StoredModel, "bias" | "w">>();

function trainedOn(train: SimTrade[], blockStart: number) {
  // The key covers which trades and which outcomes: a corrected outcome gives a new model.
  let h = 0;
  for (let i = 0; i < train.length; i++) h = (h + train[i].ret * ((i % 97) + 1)) % 1e9;
  const key = `${blockStart}|${train.length}|${h.toFixed(6)}`;
  let m = cache.get(key);
  if (!m) {
    const samples: Sample[] = train.map((t) => ({ ret: t.ret, openedAt: t.at, closedAt: t.closedAt, trader: t.trader, f: t.f }));
    m = trainLogistic(samples);
    if (cache.size > 64) cache.clear();
    cache.set(key, m);
  }
  return m;
}

/**
 * The out-of-sample judgment of each target trade, or null when there is none: the live score when it was given before
 * the trade closed by a trained model, else a walk-forward score from a model fitted on the trades closed before the
 * start of the trade's block (blocks of 7 days counted from `anchor`). Lessons are left out of walk-forward scores.
 */
export function judgeOutOfSample(trades: SimTrade[], targets: SimTrade[], anchor: Date): Map<string, Judged | null> {
  const closed = [...trades].sort((a, b) => a.closedAt.getTime() - b.closedAt.getTime());
  const models = new Map<number, Pick<StoredModel, "bias" | "w"> | null>();
  const out = new Map<string, Judged | null>();
  for (const t of targets) {
    const l = t.live;
    if (l && l.scoredAt.getTime() < t.closedAt.getTime() && !(l.reason ?? "").startsWith(NOT_READY_REASON)) {
      out.set(t.id, { decision: l.decision, score: l.score, reason: l.reason ?? "", by: "live" });
      continue;
    }
    const block = anchor.getTime() + Math.floor((t.at.getTime() - anchor.getTime()) / (BLOCK_DAYS * DAY)) * BLOCK_DAYS * DAY;
    if (!models.has(block)) {
      const train = closed.filter((x) => x.closedAt.getTime() < block);
      models.set(block, train.length >= MIN_TRAIN ? trainedOn(train, block) : null);
    }
    const m = models.get(block);
    if (!m) { out.set(t.id, null); continue; }
    const j = judge({ at: "", n: MIN_TRAIN, ready: true, test: null, from: null, to: null, ...m }, [], t.f);
    out.set(t.id, { decision: j.decision, score: j.score, reason: j.reason, by: "walk-forward" });
  }
  return out;
}

export interface TradeRef { id: string; label: string; source: string | null; market: string | null; side: string; at: string; day: string; ret: number; eur: number }
export interface Line {
  n: number;
  invested: number;
  profit: number;
  /** Profit on the money put in */
  pct: number | null;
  winRate: number | null;
  /** The biggest fall of the running total from its highest point so far, in € (0 = never went down) */
  maxDrawdown: number;
  best: TradeRef | null;
  worst: TradeRef | null;
}
export interface PickRow extends TradeRef { score: number | null; reason: string; by: "live" | "walk-forward" }
export interface SimResult {
  stake: number;
  days: number;
  from: string;
  to: string;
  picks: { enough: boolean; judged: number; live: number; walkForward: number; total: number; minJudged: number; note: string | null };
  brain: Line | null;
  all: Line;
  btc: Line | null;
  /** Whose money went into BTC: the trader's (stake × his trades), or copying everything's when the trader has no line. */
  btcBasis: "brain" | "all" | null;
  /**
   * Per day the return so far, comparable between the lines: profit on the money put in so far (the trades closed so
   * far × stake; 0 when nothing closed yet), and for BTC its change since the start. The € amounts next to it.
   */
  series: { day: string; brain: number | null; all: number; btc: number | null; brainEur: number | null; allEur: number; btcEur: number | null }[];
  winners: PickRow[];
  losers: PickRow[];
  histogram: { buckets: string[]; brain: number[] | null; all: number[] };
  notes: string[];
}

const cents = (x: number) => Math.round(x * 100) / 100;

function ref(t: SimTrade, stake: number): TradeRef {
  return { id: t.id, label: t.label, source: t.source, market: t.market, side: t.side, at: t.at.toISOString(), day: dayOf(t.closedAt), ret: t.ret, eur: cents(stake * t.ret) };
}

/** The biggest fall of a running total from its highest point so far: how deep, and between which points (−1 = the start). */
function drawdownSpan(values: number[]): { dd: number; peak: number; trough: number } {
  let top = 0, topAt = -1, dd = 0, peak = -1, trough = -1;
  values.forEach((v, i) => {
    if (v > top) { top = v; topAt = i; }
    if (top - v > dd) { dd = top - v; peak = topAt; trough = i; }
  });
  return { dd, peak, trough };
}

const drawdown = (values: number[]) => cents(drawdownSpan(values).dd);

/** One line: stake per trade, in the order the trades closed; its running total and its return so far at the end of every day. */
function lineOf(list: SimTrade[], stake: number, days: string[]): { line: Line; curve: number[]; pctCurve: number[] } {
  const sorted = [...list].sort((a, b) => a.closedAt.getTime() - b.closedAt.getTime());
  let run = 0;
  const running = sorted.map((t) => (run += stake * t.ret));
  const profit = run;
  const invested = stake * sorted.length;
  const byRet = [...sorted].sort((a, b) => b.ret - a.ret);
  const curve: number[] = [];
  const pctCurve: number[] = [];
  let i = 0, total = 0;
  for (const d of days) {
    while (i < sorted.length && dayOf(sorted[i].closedAt) <= d) total += stake * sorted[i++].ret;
    curve.push(cents(total));
    pctCurve.push(i ? total / (stake * i) : 0);
  }
  return {
    line: {
      n: sorted.length, invested: cents(invested), profit: cents(profit), pct: invested ? profit / invested : null,
      winRate: sorted.length ? sorted.filter((t) => t.ret > 0).length / sorted.length : null, maxDrawdown: drawdown(running),
      best: byRet[0] ? ref(byRet[0], stake) : null, worst: byRet.at(-1) ? ref(byRet.at(-1)!, stake) : null,
    },
    curve,
    pctCurve,
  };
}

const hist = (list: SimTrade[]) => {
  const b = BUCKETS.map(() => 0);
  for (const t of list) b[bucketOf(t.ret)]++;
  return b;
};

/** BTC bought with `invested` at the close of the day before the period (UTC daily closes), valued every day. */
function btcLine(btc: { day: string; close: number }[], invested: number, days: string[]): { line: Line; curve: number[]; pctCurve: number[] } | null {
  const c = [...btc].sort((a, b) => a.day.localeCompare(b.day));
  const start = c.filter((x) => x.day < days[0]).at(-1);
  if (!start || !invested) return null;
  let j = 0, px = start.close;
  const pctCurve = days.map((d) => {
    while (j < c.length && c[j].day <= d) px = c[j++].close;
    return px / start.close - 1;
  });
  const curve = pctCurve.map((p) => cents(invested * p));
  const profit = curve.at(-1)!;
  return { line: { n: 1, invested: cents(invested), profit, pct: pctCurve.at(-1)!, winRate: null, maxDrawdown: drawdown(curve), best: null, worst: null }, curve, pctCurve };
}

/** The period's days, its trades, their out-of-sample judgments and the trader's own picks ("instappen"). */
function brainWindow(trades: SimTrade[], nDays: number, now: Date, minJudged: number) {
  const days: string[] = [];
  for (let k = nDays - 1; k >= 0; k--) days.push(dayOf(new Date(now.getTime() - k * DAY)));
  const from = pragueMidnight(days[0]);
  const inPeriod = trades.filter((t) => t.closedAt.getTime() >= from.getTime() && t.closedAt.getTime() <= now.getTime() && Number.isFinite(t.ret));
  const judged = judgeOutOfSample(trades, inPeriod, from);
  const counted = inPeriod.filter((t) => judged.get(t.id));
  const picks = inPeriod.filter((t) => judged.get(t.id)?.decision === "enter");
  return { days, from, inPeriod, judged, counted, enough: counted.length >= minJudged, picks };
}

/** How often a feature value occurs in a group against a comparison group. */
export interface FeatureShare { key: string; label: string; count: number; share: number; baseCount: number; baseShare: number }

/**
 * The feature values (known at entry) a group has clearly more often than the comparison group: at least twice in the
 * group (once when the group is a single trade), sorted by how much more often.
 */
export function featureShares(group: SimTrade[], base: SimTrade[], max = 5): FeatureShare[] {
  if (!group.length) return [];
  const counts = (list: SimTrade[]) => {
    const m = new Map<string, number>();
    for (const t of list) for (const [k, v] of Object.entries(entryFeatures(t.f))) m.set(`${k}=${v}`, (m.get(`${k}=${v}`) ?? 0) + 1);
    return m;
  };
  const g = counts(group);
  const b = counts(base);
  const minCount = Math.min(2, group.length);
  return [...g.entries()]
    .map(([key, count]) => ({ key, label: lessonLabel(key), count, share: count / group.length, baseCount: b.get(key) ?? 0, baseShare: base.length ? (b.get(key) ?? 0) / base.length : 0 }))
    .filter((x) => x.count >= minCount && x.share > x.baseShare)
    .sort((x, y) => y.share - y.baseShare - (x.share - x.baseShare) || y.count - x.count || x.key.localeCompare(y.key))
    .slice(0, max);
}

export interface WorstMoment {
  days: number;
  /** When the first trade of the fall closed, and when the lowest point was reached */
  from: string;
  to: string;
  /** The fall of the running total in €, at the stake per trade */
  drop: number;
  /** Trades in the fall, how many of them lost, and all own picks in the period */
  n: number;
  losers: number;
  picks: number;
  /** The trades of the fall, biggest losses first (at most 12) */
  trades: TradeRef[];
  /** What the trades of the fall had more often than all own picks in the period */
  common: FeatureShare[];
}

/**
 * The trader's worst moment in the last `days` (Jarne, 12 Dec: understand why it happened): the biggest fall of the
 * running total of its own out-of-sample picks (the same equity line as the sim), the trades that made it, and what they
 * had in common against all its picks of the period. Null without enough out-of-sample judgments or without any fall.
 */
export function worstMoment(i: { trades: SimTrade[]; stake: number; days: number; now: Date; minJudged?: number; max?: number }): WorstMoment | null {
  const w = brainWindow(i.trades, i.days, i.now, i.minJudged ?? MIN_JUDGED);
  if (!w.enough || !w.picks.length) return null;
  const sorted = [...w.picks].sort((a, b) => a.closedAt.getTime() - b.closedAt.getTime());
  let run = 0;
  const span = drawdownSpan(sorted.map((t) => (run += i.stake * t.ret)));
  if (!(span.dd > 0)) return null;
  const fall = sorted.slice(span.peak + 1, span.trough + 1);
  return {
    days: i.days, from: fall[0].closedAt.toISOString(), to: fall.at(-1)!.closedAt.toISOString(), drop: cents(span.dd),
    n: fall.length, losers: fall.filter((t) => t.ret < 0).length, picks: sorted.length,
    trades: [...fall].sort((a, b) => a.ret - b.ret).slice(0, i.max ?? 12).map((t) => ref(t, i.stake)),
    common: featureShares(fall, sorted),
  };
}

/** A big winner after costs: more than +50% (Jarne, 12 Dec). */
export const BIG_WIN = 0.5;

export interface MissedRow extends PickRow { decision: string }
export interface MissedWinners {
  days: number;
  /** Trades judged "overslaan" or "twijfel" out-of-sample in the period, the big winners among them and the losers */
  skipped: number;
  winners: number;
  losers: number;
  /** The biggest skipped winners, with the reason the model gave */
  top: MissedRow[];
  /** What the skipped big winners had more often than the skipped losers (visible at entry) */
  distinguishing: FeatureShare[];
}

/**
 * The big winners the trader did not take (Jarne, 12 Dec): trades it judged "overslaan" or "twijfel" without knowing
 * the outcome that closed above +50% after costs, why it skipped them, and what set them apart from the many skipped
 * losers. Null without enough out-of-sample judgments.
 */
export function missedWinners(i: { trades: SimTrade[]; days: number; now: Date; stake?: number; minJudged?: number; minRet?: number; max?: number }): MissedWinners | null {
  const w = brainWindow(i.trades, i.days, i.now, i.minJudged ?? MIN_JUDGED);
  if (!w.enough) return null;
  const skipped = w.inPeriod.filter((t) => ["skip", "doubt"].includes(w.judged.get(t.id)?.decision ?? ""));
  const big = skipped.filter((t) => t.ret > (i.minRet ?? BIG_WIN)).sort((a, b) => b.ret - a.ret);
  const losers = skipped.filter((t) => t.ret < 0);
  return {
    days: i.days, skipped: skipped.length, winners: big.length, losers: losers.length,
    top: big.slice(0, i.max ?? 3).map((t) => {
      const j = w.judged.get(t.id)!;
      return { ...ref(t, i.stake ?? 10), score: j.score, reason: j.reason, by: j.by, decision: j.decision };
    }),
    distinguishing: featureShares(big, losers),
  };
}

/** The whole "wat als" for one stake and period. `trades` are all closed journal trades (older ones train the model). */
export function simulate(i: { trades: SimTrade[]; btc: { day: string; close: number }[]; stake: number; days: number; now: Date; minJudged?: number }): SimResult {
  const minJudged = i.minJudged ?? MIN_JUDGED;
  const { days, from, inPeriod, judged, counted, enough, picks } = brainWindow(i.trades, i.days, i.now, minJudged);
  const nLive = counted.filter((t) => judged.get(t.id)!.by === "live").length;
  const notes: string[] = [];

  let note: string | null = null;
  if (!enough) {
    note = `Te weinig trades die de trader vooraf, zonder de uitkomst te kennen, kon beoordelen: ${counted.length} van de ${inPeriod.length} in deze periode (minstens ${minJudged} nodig). ` +
      "Daarom geen lijn \"Keuzes van de trader\": liever niets dan een verzonnen cijfer.";
  } else if (counted.length < inPeriod.length) {
    note = `De trader kon ${counted.length} van de ${inPeriod.length} trades vooraf beoordelen; alleen daaruit kiest hij.`;
  }

  const all = lineOf(inPeriod, i.stake, days);
  const brain = enough ? lineOf(picks, i.stake, days) : null;
  // BTC gets the same money the trader put in; without a trader line (or without picks), that of copying everything.
  const btcBasis = brain && brain.line.n ? "brain" : "all";
  const btc = btcLine(i.btc, btcBasis === "brain" ? brain!.line.invested : all.line.invested, days);
  if (!inPeriod.length) notes.push("Geen gesloten trades in deze periode.");
  if (!btc) notes.push(inPeriod.length ? "Geen BTC-koers van vóór de periode gevonden: de BTC-lijn ontbreekt." : "Zonder trades geen bedrag om in BTC te steken.");

  const row = (t: SimTrade): PickRow => {
    const j = judged.get(t.id)!;
    return { ...ref(t, i.stake), score: j.score, reason: j.reason, by: j.by };
  };
  return {
    stake: i.stake, days: i.days, from: from.toISOString(), to: i.now.toISOString(),
    picks: { enough, judged: counted.length, live: nLive, walkForward: counted.length - nLive, total: inPeriod.length, minJudged, note },
    brain: brain?.line ?? null,
    all: all.line,
    btc: btc?.line ?? null,
    btcBasis: btc ? btcBasis : null,
    series: days.map((day, k) => ({
      day, brain: brain ? brain.pctCurve[k] : null, all: all.pctCurve[k], btc: btc ? btc.pctCurve[k] : null,
      brainEur: brain ? brain.curve[k] : null, allEur: all.curve[k], btcEur: btc ? btc.curve[k] : null,
    })),
    winners: enough ? picks.filter((t) => t.ret > 0).sort((a, b) => b.ret - a.ret).slice(0, 10).map(row) : [],
    losers: enough ? picks.filter((t) => t.ret < 0).sort((a, b) => a.ret - b.ret).slice(0, 10).map(row) : [],
    histogram: { buckets: [...BUCKETS], brain: enough ? hist(picks) : null, all: hist(inPeriod) },
    notes,
  };
}

/**
 * Every trade it skipped (or doubted) out-of-sample in the last `days`, split into big winners (above +50% after costs)
 * and losers, each with the judgment it had: the input of the retro study (Jarne, 12 Dec). Null without enough
 * out-of-sample judgments.
 */
export function skippedOutcomes(i: { trades: SimTrade[]; days: number; now: Date; minJudged?: number; minRet?: number }) {
  const w = brainWindow(i.trades, i.days, i.now, i.minJudged ?? MIN_JUDGED);
  if (!w.enough) return null;
  const skipped = w.inPeriod.filter((t) => ["skip", "doubt"].includes(w.judged.get(t.id)?.decision ?? ""));
  const withJ = (t: SimTrade) => ({ t, j: w.judged.get(t.id)! });
  return {
    skipped: skipped.length,
    winners: skipped.filter((t) => t.ret > (i.minRet ?? BIG_WIN)).sort((a, b) => b.ret - a.ret).map(withJ),
    losers: skipped.filter((t) => t.ret < 0).sort((a, b) => a.ret - b.ret).map(withJ),
  };
}

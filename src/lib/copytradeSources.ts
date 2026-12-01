// Copy-trade, more and better sources (30 Nov): pure rules to read Hyperliquid and Solana wallets, pair their trades
// into returns, judge a trader by what copying them would have given after our own costs, check a coin with
// RugCheck, and group sold trades for the certainty filter. Network calls live in src/integrations.
import { COST, HL_COST } from "./copytrade.js";
export { HL_COST };

// ---------- trader quality ----------

/** What a trader's return becomes for us: we buy after them and sell after them, paying `cost` each way. */
export const copyReturn = (ret: number, cost = COST) => (1 + ret) * (1 - cost) / (1 + cost) - 1;

export interface ClosedTrade { ret: number; openedAt: Date; closedAt: Date }
export interface Quality { trades: number; winRate: number; median: number; mean: number; worst: number; perDay: number; days: number }

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** A trader's record as we would have copied it: returns after our costs, per trade. */
export function quality(trades: ClosedTrade[], cost = COST): Quality {
  if (!trades.length) return { trades: 0, winRate: 0, median: 0, mean: 0, worst: 0, perDay: 0, days: 0 };
  const rets = trades.map((t) => copyReturn(t.ret, cost));
  const first = Math.min(...trades.map((t) => t.openedAt.getTime()));
  const last = Math.max(...trades.map((t) => t.closedAt.getTime()));
  const days = Math.max(1, Math.ceil((last - first) / 86_400_000));
  return {
    trades: trades.length,
    winRate: rets.filter((r) => r > 0).length / rets.length,
    median: median(rets),
    mean: rets.reduce((a, b) => a + b, 0) / rets.length,
    worst: Math.min(...rets),
    perDay: trades.length / days,
    days,
  };
}

/** Worth copying: enough trades to not be luck, positive after our costs, and slow enough to copy (no bots). */
export const GOOD = { minTrades: 10, maxPerDay: 15, minWinRate: 0.4, minMean: 0 };
export const isGoodTrader = (q: Quality) =>
  q.trades >= GOOD.minTrades && q.perDay <= GOOD.maxPerDay && q.winRate >= GOOD.minWinRate && q.mean > GOOD.minMean && q.median > -0.05;

// ---------- Solana swaps from parsed transactions ----------

const SOL_MINTS = new Set(["So11111111111111111111111111111111111111112"]);
export interface Swap { sig: string; time: Date; mint: string; side: "buy" | "sell"; tokens: number; sol: number }

type ParsedTx = {
  blockTime?: number | null;
  transaction?: { signatures?: string[]; message?: { accountKeys?: ({ pubkey: unknown } | string)[] } };
  meta?: {
    err?: unknown; fee?: number; preBalances?: number[]; postBalances?: number[];
    preTokenBalances?: { owner?: string; mint?: string; uiTokenAmount?: { uiAmount?: number | null } }[] | null;
    postTokenBalances?: { owner?: string; mint?: string; uiTokenAmount?: { uiAmount?: number | null } }[] | null;
  } | null;
} | null;

/** One wallet's swap in a transaction: SOL out and a token in is a buy, the reverse a sell. Anything else: null. */
export function parseSwap(tx: ParsedTx, owner: string): Swap | null {
  if (!tx?.meta || tx.meta.err || !tx.blockTime) return null;
  const keys = (tx.transaction?.message?.accountKeys ?? []).map((k) => String(typeof k === "string" ? k : k.pubkey));
  const i = keys.indexOf(owner);
  if (i < 0) return null;
  // The fee is part of what the wallet paid; it stays in (it is a real cost of the trade).
  let sol = ((tx.meta.postBalances?.[i] ?? 0) - (tx.meta.preBalances?.[i] ?? 0)) / 1e9;
  const delta = new Map<string, number>();
  for (const [list, sign] of [[tx.meta.preTokenBalances, -1], [tx.meta.postTokenBalances, 1]] as const) {
    for (const b of list ?? []) {
      if (b.owner !== owner || !b.mint) continue;
      delta.set(b.mint, (delta.get(b.mint) ?? 0) + sign * (b.uiTokenAmount?.uiAmount ?? 0));
    }
  }
  // Wrapped SOL counts as SOL.
  for (const m of SOL_MINTS) { sol += delta.get(m) ?? 0; delta.delete(m); }
  const moved = [...delta.entries()].filter(([, d]) => Math.abs(d) > 1e-12);
  if (moved.length !== 1) return null;
  const [mint, d] = moved[0];
  const side = d > 0 && sol < 0 ? "buy" : d < 0 && sol > 0 ? "sell" : null;
  if (!side) return null;
  return { sig: tx.transaction?.signatures?.[0] ?? "", time: new Date(tx.blockTime * 1000), mint, side, tokens: Math.abs(d), sol: Math.abs(sol) };
}

/** Buys and sells per coin into closed trades, at average cost; a sell of a coin never bought here is skipped. */
export function pairSwaps(swaps: Swap[]): (ClosedTrade & { mint: string })[] {
  const pos = new Map<string, { tokens: number; cost: number; openedAt: Date }>();
  const out: (ClosedTrade & { mint: string })[] = [];
  for (const s of [...swaps].sort((a, b) => a.time.getTime() - b.time.getTime())) {
    const p = pos.get(s.mint);
    if (s.side === "buy") {
      if (p) { p.tokens += s.tokens; p.cost += s.sol; } else pos.set(s.mint, { tokens: s.tokens, cost: s.sol, openedAt: s.time });
      continue;
    }
    if (!p || p.tokens <= 0) continue;
    const sold = Math.min(s.tokens, p.tokens);
    const cost = (p.cost / p.tokens) * sold;
    if (cost > 0) out.push({ mint: s.mint, ret: (s.sol * (sold / s.tokens)) / cost - 1, openedAt: p.openedAt, closedAt: s.time });
    p.tokens -= sold;
    p.cost -= cost;
    if (p.tokens <= 1e-9) pos.delete(s.mint);
  }
  return out;
}

// ---------- Hyperliquid ----------

export interface HlWindow { pnl: number; roi: number; vlm: number }
export interface HlRow { address: string; name: string | null; accountValue: number; day: HlWindow; week: HlWindow; month: HlWindow; allTime: HlWindow }
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const win = (v: unknown): HlWindow => { const o = (v ?? {}) as Record<string, unknown>; return { pnl: num(o.pnl), roi: num(o.roi), vlm: num(o.vlm) }; };

/** The stats-data leaderboard: { leaderboardRows: [{ ethAddress, accountValue, windowPerformances: [["week", {pnl, roi, vlm}], …] }] }. */
export function parseHlLeaderboard(raw: unknown): HlRow[] {
  const rows = (raw as { leaderboardRows?: unknown })?.leaderboardRows;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r) => {
    const o = r as { ethAddress?: unknown; displayName?: unknown; accountValue?: unknown; windowPerformances?: unknown };
    if (typeof o.ethAddress !== "string" || !Array.isArray(o.windowPerformances)) return [];
    const w = Object.fromEntries((o.windowPerformances as unknown[]).filter(Array.isArray).map((x) => [String((x as unknown[])[0]), win((x as unknown[])[1])]));
    return [{ address: o.ethAddress.toLowerCase(), name: typeof o.displayName === "string" ? o.displayName : null, accountValue: num(o.accountValue), day: w.day ?? win(null), week: w.week ?? win(null), month: w.month ?? win(null), allTime: w.allTime ?? win(null) }];
  });
}

/** Consistent winners: profit this week, this month and over all time, with at least $1M traded this month; best month ROI first. */
export const HL_PICK = { minMonthVolume: 1_000_000 };
export function pickHlTraders(rows: HlRow[], max = 25): HlRow[] {
  return rows
    .filter((r) => r.week.pnl > 0 && r.month.pnl > 0 && r.allTime.pnl > 0 && r.month.vlm >= HL_PICK.minMonthVolume)
    .sort((a, b) => b.month.roi - a.month.roi)
    .slice(0, max);
}

export interface HlFill { coin: string; px: number; sz: number; time: Date; dir: string; tid: string }
export function parseHlFills(raw: unknown): HlFill[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((f) => {
    const o = f as Record<string, unknown>;
    if (typeof o.coin !== "string" || typeof o.dir !== "string" || !(num(o.px) > 0) || !(num(o.sz) > 0) || !o.time) return [];
    return [{ coin: o.coin, px: num(o.px), sz: num(o.sz), time: new Date(num(o.time)), dir: o.dir, tid: String(o.tid ?? `${o.coin}-${o.time}`) }];
  });
}

export const isOpen = (dir: string) => /^Open (Long|Short)$/.test(dir);
export const isClose = (dir: string) => /^Close (Long|Short)$/.test(dir);
export const sideOf = (dir: string): "long" | "short" => (/Short/.test(dir) ? "short" : "long");

/** Opens and closes per coin into trades (average entry, partial closes), as a return on the money put in: no leverage. */
export type HlTrade = ClosedTrade & { coin: string; side: "long" | "short"; entry: number; exit: number; usd: number };
export function pairHlFills(fills: HlFill[]): HlTrade[] {
  const pos = new Map<string, { side: "long" | "short"; sz: number; entry: number; openedAt: Date; usd: number }>();
  const out: HlTrade[] = [];
  for (const f of [...fills].sort((a, b) => a.time.getTime() - b.time.getTime())) {
    const key = `${f.coin}|${sideOf(f.dir)}`;
    const p = pos.get(key);
    if (isOpen(f.dir)) {
      if (p) { p.entry = (p.entry * p.sz + f.px * f.sz) / (p.sz + f.sz); p.sz += f.sz; p.usd = Math.max(p.usd, p.entry * p.sz); } else pos.set(key, { side: sideOf(f.dir), sz: f.sz, entry: f.px, openedAt: f.time, usd: f.px * f.sz });
    } else if (isClose(f.dir) && p) {
      const ret = p.side === "long" ? f.px / p.entry - 1 : 1 - f.px / p.entry;
      out.push({ coin: f.coin, side: p.side, ret, openedAt: p.openedAt, closedAt: f.time, entry: p.entry, exit: f.px, usd: p.usd });
      p.sz -= f.sz;
      if (p.sz <= 1e-12) pos.delete(key);
    }
  }
  return out;
}


// ---------- RugCheck ----------

export interface RugVerdict { ok: boolean; reasons: string[]; score: number | null; unknown?: true }
/** RugCheck's summary: a "danger" risk (mint or freeze authority on, a few wallets own most, flagged) means no buy. */
export function parseRugReport(raw: unknown): RugVerdict {
  const o = raw as { score_normalised?: unknown; risks?: unknown } | null;
  if (!o || typeof o !== "object") return { ok: true, reasons: [], score: null, unknown: true };
  const risks = Array.isArray(o.risks) ? (o.risks as { name?: unknown; level?: unknown }[]) : [];
  const reasons = risks.filter((r) => r.level === "danger").map((r) => String(r.name ?? "risico"));
  return { ok: reasons.length === 0, reasons, score: o.score_normalised == null ? null : num(o.score_normalised) };
}

// ---------- certainty filter ----------

export const CERTAINTY_MIN = 100;
type Feat = { buyers?: number; liquidityUsd?: number; source?: string; ageHours?: number | null };
const groupKeys = (f: Feat): string[] => {
  const keys: string[] = [];
  if (typeof f.buyers === "number") keys.push(f.buyers >= 2 ? "buyers:2+" : "buyers:1");
  if (typeof f.liquidityUsd === "number") keys.push(f.liquidityUsd >= 1_000_000 ? "liq:>1M" : f.liquidityUsd >= 100_000 ? "liq:100k-1M" : "liq:<100k");
  if (f.source) keys.push(`source:${f.source}`);
  if (typeof f.ageHours === "number") keys.push(f.ageHours >= 24 * 7 ? "age:>week" : f.ageHours >= 24 ? "age:1-7d" : "age:<1d");
  return keys;
};
export const GROUP_LABEL: Record<string, string> = {
  "buyers:1": "1 goede koper", "buyers:2+": "2 of meer goede kopers",
  "liq:<100k": "liquiditeit onder $100k", "liq:100k-1M": "liquiditeit $100k–$1M", "liq:>1M": "liquiditeit boven $1M",
  "source:fomo": "uit FOMO", "source:wallet": "uit de wallets (Kolscan/FOMO)", "source:hyperliquid": "Hyperliquid", "source:backtest": "backtest",
  "age:<1d": "coin jonger dan een dag", "age:1-7d": "coin 1–7 dagen oud", "age:>week": "coin ouder dan een week",
};

/** Sold trades grouped by what the buy decision rested on: per group how many, how often a win, and the median. */
export function certaintyGroups(closed: { ret: number; features?: Feat | null }[]) {
  const by = new Map<string, number[]>();
  for (const c of closed) for (const k of groupKeys(c.features ?? {})) by.set(k, [...(by.get(k) ?? []), c.ret]);
  const groups = [...by.entries()]
    .map(([key, rets]) => ({ key, label: GROUP_LABEL[key] ?? key, n: rets.length, winRate: rets.filter((r) => r > 0).length / rets.length, median: median(rets) }))
    .sort((a, b) => a.key.localeCompare(b.key));
  return { total: closed.length, enough: closed.length >= CERTAINTY_MIN, groups };
}

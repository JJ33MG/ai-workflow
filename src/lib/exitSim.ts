// When to sell (Jarne, 1 Dec). The pattern study showed trades held longer than a day did far better than trades
// sold within minutes, so the agent tests several ways of selling on the same past trades, on hourly candles from
// after the entry only, and the patterns strategy uses the one that beats "follow the trader" in the older AND the
// newest trades. planExit applies the chosen way to open paper (and later live) positions.
import type { Candle } from "./marketContext.js";

export type ExitId = "follow" | "tp_sl" | "trail" | "min24" | "max4";
export const EXITS: Record<ExitId, { label: string; tp?: number; sl?: number; trail?: number; minH?: number; maxH?: number }> = {
  follow: { label: "verkopen wanneer de trader verkoopt" },
  tp_sl: { label: "winstdoel +3% of stop-loss −1,5% (hoogstens 72 uur)", tp: 0.03, sl: -0.015, maxH: 72 },
  trail: { label: "meeschuivende stop 2% onder de beste koers (hoogstens 72 uur)", trail: 0.02, maxH: 72 },
  min24: { label: "minstens 24 uur vasthouden, daarna mee met de trader", minH: 24 },
  max4: { label: "hoogstens 4 uur vasthouden", maxH: 4 },
};
export const EXIT_IDS = Object.keys(EXITS) as ExitId[];

const H = 3600_000;
export interface PastTrade { side: string; entry: number; exit: number; openedAt: Date; closedAt: Date }

const retAt = (side: string, entry: number, px: number) => (side === "short" ? 1 - px / entry : px / entry - 1);

/** The price at a moment: the open of the first candle that starts then or later (the last close if none). */
function priceAt(candles: Candle[], t: number): number | null {
  const c = candles.find((x) => x.t >= t);
  return c ? c.o : candles.at(-1)?.c ?? null;
}

/** The return (before costs) of one past trade under one way of selling, or null without price data. */
export function simulateExit(id: ExitId, tr: PastTrade, all: Candle[]): number | null {
  const open = tr.openedAt.getTime();
  const close = tr.closedAt.getTime();
  const r = (px: number) => retAt(tr.side, tr.entry, px);
  if (id === "follow") return r(tr.exit);
  const after = all.filter((c) => c.t >= open);
  if (!after.length) return null;
  const x = EXITS[id];
  if (id === "min24") {
    if (close >= open + x.minH! * H) return r(tr.exit);
    const px = priceAt(after, open + x.minH! * H);
    return px == null ? null : r(px);
  }
  if (id === "max4") {
    if (close <= open + x.maxH! * H) return r(tr.exit);
    const px = priceAt(after, open + x.maxH! * H);
    return px == null ? null : r(px);
  }
  const win = after.filter((c) => c.t < open + x.maxH! * H);
  if (!win.length) return null;
  const long = tr.side !== "short";
  if (id === "tp_sl") {
    for (const c of win) {
      // Within one hour the order of high and low is unknown: the stop counts first (the careful assumption).
      if (r(long ? c.l : c.h) <= x.sl!) return x.sl!;
      if (r(long ? c.h : c.l) >= x.tp!) return x.tp!;
    }
    return r(win.at(-1)!.c);
  }
  // Trailing stop: checked against the best price before this hour, then the best price moves up.
  let best = tr.entry;
  for (const c of win) {
    const stop = long ? best * (1 - x.trail!) : best * (1 + x.trail!);
    if (long ? c.l <= stop : c.h >= stop) return r(stop);
    best = long ? Math.max(best, c.h) : Math.min(best, c.l);
  }
  return r(win.at(-1)!.c);
}

export type ExitRow = Record<ExitId, number | null>;
export interface ExitStat { n: number; mean: number; winRate: number; older: number; newest: number }
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const MIN_EXIT_TRADES = 40;

/**
 * Per way of selling: how it did over the same trades (in time order), split in the older two thirds and the newest
 * third. Another way than following the trader is chosen only when it beats following in both, on enough trades.
 */
export function chooseExit(rows: ExitRow[]): { plan: ExitId; stats: Record<ExitId, ExitStat> } {
  const cut = Math.floor((rows.length * 2) / 3);
  const stats = {} as Record<ExitId, ExitStat>;
  const pair = (id: ExitId, part: ExitRow[]) => part.filter((x) => x[id] != null && x.follow != null);
  for (const id of EXIT_IDS) {
    const ok = rows.filter((x) => x[id] != null);
    const vals = ok.map((x) => x[id]!);
    stats[id] = { n: vals.length, mean: mean(vals), winRate: vals.length ? vals.filter((v) => v > 0).length / vals.length : 0,
      older: mean(rows.slice(0, cut).filter((x) => x[id] != null).map((x) => x[id]!)), newest: mean(rows.slice(cut).filter((x) => x[id] != null).map((x) => x[id]!)) };
  }
  let plan: ExitId = "follow";
  let bestMean = stats.follow.mean;
  for (const id of EXIT_IDS) {
    if (id === "follow") continue;
    const [o, nw] = [pair(id, rows.slice(0, cut)), pair(id, rows.slice(cut))];
    if (o.length + nw.length < MIN_EXIT_TRADES || o.length < 10 || nw.length < 10) continue;
    const beats = (part: ExitRow[]) => mean(part.map((x) => x[id]!)) > mean(part.map((x) => x.follow!));
    if (beats(o) && beats(nw) && stats[id].mean > bestMean) { plan = id; bestMean = stats[id].mean; }
  }
  return { plan, stats };
}

/** Under the chosen way of selling: should this open position close now, at price px? (best: the best price so far) */
export function planExit(plan: ExitId, p: { side: string; entry: number; openedAt: Date }, px: number, now: Date, s: { traderClosed?: boolean; best?: number }) {
  const x = EXITS[plan];
  const age = (now.getTime() - p.openedAt.getTime()) / H;
  const long = p.side !== "short";
  const r = retAt(p.side, p.entry, px);
  const done = (reason: string) => ({ close: true, reason, best: s.best });
  if (plan === "follow") return s.traderClosed ? done("trader sloot") : { close: false, reason: "", best: s.best };
  if (plan === "min24") return s.traderClosed && age >= x.minH! ? done(`trader sloot, ${x.minH} uur gehouden`) : { close: false, reason: "", best: s.best };
  if (plan === "max4") return s.traderClosed ? done("trader sloot") : age >= x.maxH! ? done(`${x.maxH} uur verstreken`) : { close: false, reason: "", best: s.best };
  if (plan === "tp_sl") {
    if (r >= x.tp!) return done("winstdoel bereikt");
    if (r <= x.sl!) return done("stop-loss");
    return age >= x.maxH! ? done(`${x.maxH} uur verstreken`) : { close: false, reason: "", best: s.best };
  }
  const prev = s.best ?? p.entry;
  const stop = long ? prev * (1 - x.trail!) : prev * (1 + x.trail!);
  if (long ? px <= stop : px >= stop) return done("meeschuivende stop");
  const best = long ? Math.max(prev, px) : Math.min(prev, px);
  return age >= x.maxH! ? { ...done(`${x.maxH} uur verstreken`), best } : { close: false, reason: "", best };
}

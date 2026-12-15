// Copy-trade with real money on Hyperliquid (Jarne, 30 Nov: "ja" to Hyperliquid, 18% day limit, the agent trades on
// its own and he looks at the end of the day). Follows only the pattern strategy's Hyperliquid paper trades, and only
// once that strategy has proven itself on paper (checked by the caller). Same switch, limits and /stoptrading as Solana.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { type HlExec, eurPerUsd } from "../integrations/hyperliquidTrade.js";
import { dayLossLimit, liveStake } from "../lib/copytrade.js";
import { hlGate } from "../lib/hlOrders.js";
import { urgent } from "../lib/notify.js";
import { isLive } from "./copytradeLive.js";

const DAY_KEY = "copytrade.hlDay";
type Paper = { id: string; handle: string; token: string; side: string };
type Deps = { eur?: () => Promise<number>; on?: () => Promise<boolean>; dryRun?: boolean };

/** Result in euro of a Hyperliquid trade: stake times the move, the right way round for a short. */
export const hlPnlEur = (t: { side: string; stakeEur: number; entryPx: number }, exitPx: number) =>
  t.stakeEur * (t.side === "short" ? 1 - exitPx / t.entryPx : exitPx / t.entryPx - 1);

async function lossToday(): Promise<number> {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  const closed = await db.copyHlTrade.findMany({ where: { status: "closed", closedAt: { gte: day } } });
  const net = closed.reduce((s, t) => s + (t.exitPx ? hlPnlEur(t, t.exitPx) : 0), 0);
  return net < 0 ? -net : 0;
}

/** Opens the real trade for a pattern paper trade on Hyperliquid, if every limit allows it. Returns what happened. */
export async function hlLiveOpen(p: Paper, exec: HlExec, deps: Deps = {}): Promise<string> {
  if (deps.dryRun ?? config.dryRun) return "DRY_RUN"; // the freeze switch stops real orders too
  const on = await (deps.on ?? isLive)();
  if (!on) return "live staat uit";
  const side = p.side === "short" ? "short" : "long";
  const eur = await (deps.eur ?? eurPerUsd)();
  const equityEur = (await exec.equityUsd()) * eur;
  const today = new Date().toISOString().slice(0, 10);
  let dayStart = await getSetting<{ day: string; equityEur: number }>(DAY_KEY);
  if (dayStart?.day !== today) {
    dayStart = { day: today, equityEur };
    await setSetting(DAY_KEY, dayStart);
  }
  const stake = liveStake(equityEur);
  const open = await db.copyHlTrade.count({ where: { status: "open" } });
  const why = hlGate({ on, open, dayLossEur: await lossToday(), dayLimitEur: dayLossLimit(dayStart.equityEur), equityEur, stakeEur: stake });
  if (why) return why;
  try {
    const r = await exec.open(p.token, side, stake / eur);
    await db.copyHlTrade.create({ data: { paperPositionId: p.id, handle: p.handle, coin: p.token, side, stakeEur: stake, size: r.size, entryPx: r.avgPx, oidIn: r.oid, eurPerUsd: eur } });
    await urgent(`💸 Echt geld (Hyperliquid): ${side} ${p.token} voor €${stake.toFixed(2)} (na ${p.handle}), zonder hefboom.`, { kind: "live_trade" }).catch(() => undefined);
    return `gekocht: ${side} ${p.token} €${stake.toFixed(2)}`;
  } catch (err) {
    const msg = (err as Error).message;
    await db.copyHlTrade.create({ data: { paperPositionId: p.id, handle: p.handle, coin: p.token, side, stakeEur: 0, size: "0", entryPx: 0, oidIn: "", eurPerUsd: eur, status: "failed", note: msg.slice(0, 300) } });
    return `openen mislukt: ${msg}`;
  }
}

/** Closes the real trades of paper positions that just closed. A close that fails stays open and is tried again. */
export async function hlLiveClose(paperIds: string[], exec: HlExec): Promise<number> {
  if (!paperIds.length) return 0;
  const trades = await db.copyHlTrade.findMany({ where: { status: "open", paperPositionId: { in: paperIds } } });
  let closed = 0;
  for (const t of trades) {
    try {
      const r = await exec.close(t.coin, t.side === "short" ? "short" : "long", t.size);
      await db.copyHlTrade.update({ where: { id: t.id }, data: { status: "closed", exitPx: r.avgPx, oidOut: r.oid, closedAt: new Date() } });
      const eur = hlPnlEur(t, r.avgPx);
      await urgent(`💸 Echt geld (Hyperliquid): ${t.side} ${t.coin} gesloten, ${eur >= 0 ? "+" : "−"}€${Math.abs(eur).toFixed(2)}.`, { kind: "live_trade" }).catch(() => undefined);
      closed++;
    } catch (err) {
      await db.copyHlTrade.update({ where: { id: t.id }, data: { note: `sluiten mislukt: ${(err as Error).message}`.slice(0, 300) } });
    }
  }
  return closed;
}

/** Real trades whose paper position closed but whose close failed earlier: try again (every Hyperliquid round). */
export async function hlRetryCloses(exec: HlExec): Promise<number> {
  const open = await db.copyHlTrade.findMany({ where: { status: "open" }, select: { paperPositionId: true } });
  if (!open.length) return 0;
  const done = await db.copyPosition.findMany({ where: { id: { in: open.map((o) => o.paperPositionId) }, closedAt: { not: null } }, select: { id: true } });
  return hlLiveClose(done.map((d) => d.id), exec);
}

/** For the dashboard and the evening report. */
export async function hlLiveSummary() {
  const trades = await db.copyHlTrade.findMany({ orderBy: { openedAt: "desc" }, take: 30 });
  return trades.map((t) => ({ openedAt: t.openedAt, coin: t.coin, side: t.side, handle: t.handle, status: t.status, note: t.note,
    eur: t.status === "closed" && t.exitPx ? hlPnlEur(t, t.exitPx) : null, stakeEur: t.stakeEur }));
}

// The swing test on the Beleggen and Copy-trade pages (Jarne, 15 Dec: "zet de vergelijking ernaast"): the learning
// trader (short-term), the swing test and simply holding BTC from the same start date (the swing portfolio's start),
// all on paper and after costs: return, deepest fall, trades, win rate, average hold and fees; one chart with the three;
// the swing positions with their exit plan and status; the replay on the history; the levers; the retro and lessons;
// the weekly scoreboard. Read-only.
import { db } from "../db.js";
import { COST as HL_SIDE, addDays, daysBetween, fmtPx } from "../lib/swing.js";
import type { Plan } from "../lib/swing.js";
import { loadSwingActivity } from "./swingActivity.js";
import { loadSwingPostmortems, swingLeversView } from "./swingLearn.js";
import { loadSwingPaper, loadSwingReplay } from "./swingPaper.js";

const utcDay = (d: Date) => d.toISOString().slice(0, 10);

export interface Line { label: string; retPct: number | null; maxDdPct: number | null; trades: number; winRate: number | null; avgHoldDays: number | null; feesEur: number | null; equityEur: number | null; note: string }

function maxDd(values: number[]): number | null {
  if (!values.length) return null;
  let peak = values[0], dd = 0;
  for (const v of values) { peak = Math.max(peak, v); dd = Math.max(dd, peak > 0 ? 1 - v / peak : 0); }
  return dd;
}

/** ISO week key of a UTC day, e.g. 2026-W51. */
export function isoWeek(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  const wd = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - wd + 3);
  const y = d.getUTCFullYear();
  const w = 1 + Math.floor((d.getTime() - Date.UTC(y, 0, 1)) / 86_400_000 / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}

/** The three lines from the swing start (day close = 0%), per UTC day. */
export async function comparison(now = new Date()) {
  const paper = await loadSwingPaper();
  if (!paper) return null;
  const start = paper.start.day;
  const today = utcDay(now);
  const swingRows = await db.swingEquity.findMany({ where: { day: { gte: start } }, orderBy: { day: "asc" } });
  const btcRows = await db.swingCandle.findMany({ where: { coin: "BTC", day: { gte: start } }, orderBy: { day: "asc" }, select: { day: true, close: true } });
  const learnerPts = await db.paperEquity.findMany({ where: { at: { gte: new Date(`${start}T00:00:00Z`) } }, orderBy: { at: "asc" }, select: { at: true, equityEur: true } });
  const learnerBase = (await db.paperEquity.findFirst({ where: { at: { lt: new Date(`${addDays(start, 1)}T00:00:00Z`) } }, orderBy: { at: "desc" }, select: { equityEur: true } }))?.equityEur ?? null;
  const learnerByDay = new Map<string, number>();
  for (const p of learnerPts) learnerByDay.set(utcDay(p.at), p.equityEur);
  const btc0 = btcRows[0]?.close ?? paper.start.btcUsd ?? null;
  const days = [...new Set([...swingRows.map((r) => r.day), ...btcRows.map((r) => r.day)])].sort();
  let lLast: number | null = learnerBase;
  const series = days.map((day) => {
    const s = swingRows.find((r) => r.day === day);
    const b = btcRows.find((r) => r.day === day);
    lLast = learnerByDay.get(day) ?? lLast;
    return { day, swing: s ? s.equityEur / paper.start.startEur - 1 : null, learner: lLast != null && learnerBase ? lLast / learnerBase - 1 : null, btc: b && btc0 ? b.close / btc0 - 1 : null };
  });

  // Swing: its own trades and fees since the start.
  const swingTrades = await db.swingTrade.findMany({ where: { openDay: { gte: start } } });
  const sClosed = swingTrades.filter((t) => t.closeDay);
  const swingEq = swingRows.map((r) => r.equityEur);
  const swing: Line = {
    label: "Swing (papier)", retPct: swingEq.length ? swingEq.at(-1)! / paper.start.startEur - 1 : 0, maxDdPct: maxDd([paper.start.startEur, ...swingEq]), trades: swingTrades.length,
    winRate: sClosed.length ? sClosed.filter((t) => (t.pnlEur ?? 0) > 0).length / sClosed.length : null,
    avgHoldDays: swingTrades.length ? swingTrades.reduce((a, t) => a + daysBetween(t.openDay, t.closeDay ?? today), 0) / swingTrades.length : null,
    feesEur: paper.state.feesEur, equityEur: swingEq.at(-1) ?? paper.start.startEur, note: "dagkaarsen, 2 weken tot 12 maanden, winst deels naar BTC",
  };
  // Learner: its paper trades opened since the same day; fees = the cost paid on each side.
  const lt = await db.paperTrade.findMany({ where: { openedAt: { gte: new Date(`${start}T00:00:00Z`) } } });
  const lClosed = lt.filter((t) => t.closedAt);
  const lVals = [learnerBase ?? 0, ...learnerPts.map((p) => p.equityEur)].filter((x) => x > 0);
  const learner: Line = {
    label: "Lerende trader (papier)", retPct: learnerBase && lVals.length ? lVals.at(-1)! / learnerBase - 1 : null, maxDdPct: maxDd(lVals), trades: lt.length,
    winRate: lClosed.length ? lClosed.filter((t) => (t.pnlEur ?? 0) > 0).length / lClosed.length : null,
    avgHoldDays: lt.length ? lt.reduce((a, t) => a + ((t.closedAt ?? now).getTime() - t.openedAt.getTime()), 0) / lt.length / 86_400_000 : null,
    feesEur: lt.reduce((a, t) => a + t.stakeEur * t.cost * (1 + t.soldShare), 0), equityEur: lVals.at(-1) ?? null, note: "uren tot dagen, alleen zijn eigen \"instappen\"",
  };
  const bVals = btcRows.map((r) => r.close);
  const btcLine: Line = {
    label: "Gewoon BTC houden", retPct: bVals.length && btc0 ? bVals.at(-1)! / btc0 - 1 : null, maxDdPct: maxDd(bVals), trades: 1, winRate: null, avgHoldDays: daysBetween(start, today), feesEur: 100 * HL_SIDE,
    equityEur: bVals.length && btc0 ? 100 * (1 - HL_SIDE) * (bVals.at(-1)! / btc0) * (1 - HL_SIDE) : null, note: "€100 gekocht bij de start, met de kosten van kopen en verkopen",
  };
  // Weekly scoreboard: each line's return per ISO week.
  const weeks = new Map<string, { swing: number | null; learner: number | null; btc: number | null }>();
  let prev = { swing: 0, learner: 0, btc: 0 } as Record<"swing" | "learner" | "btc", number>;
  const lastOf = new Map<string, (typeof series)[number]>();
  for (const x of series) lastOf.set(isoWeek(x.day), x);
  for (const [w, x] of lastOf) {
    const r = (k: "swing" | "learner" | "btc") => (x[k] == null ? null : (1 + x[k]!) / (1 + prev[k]) - 1);
    weeks.set(w, { swing: r("swing"), learner: r("learner"), btc: r("btc") });
    prev = { swing: x.swing ?? prev.swing, learner: x.learner ?? prev.learner, btc: x.btc ?? prev.btc };
  }
  return { start, lines: [learner, swing, btcLine], series, weeks: [...weeks].map(([week, v]) => ({ week, ...v })) };
}

type TradeRow = Awaited<ReturnType<typeof db.swingTrade.findMany>>[number];
const planOf = (t: TradeRow) => t.plan as unknown as Plan;
function trade(t: TradeRow, today: string) {
  const plan = planOf(t);
  const open = !t.closeDay;
  const value = t.stakeEur * (1 - t.soldShare) * ((t.lastPx * (1 - HL_SIDE)) / (t.entryPx * (1 + HL_SIDE)));
  const pnl = open ? t.realizedEur + value - t.stakeEur * (1 - t.soldShare) : t.pnlEur ?? 0;
  const status = open
    ? [`stop nu ${fmtPx(t.stop)} (${((t.stop / t.lastPx - 1) * 100).toFixed(1).replace(".", ",")}% van de koers)`, plan.tp ? (t.tpDone ? "helft al verkocht" : `winstname op ${fmtPx(plan.tp)}`) : null, `tijdstop over ${Math.max(0, daysBetween(today, plan.timeDay))} dagen`].filter(Boolean).join(" · ")
    : t.exitReason ?? "verkocht";
  return {
    id: t.id, coin: t.coin, setup: t.setup, openDay: t.openDay, closeDay: t.closeDay, entryPx: t.entryPx, lastPx: t.lastPx, stakeEur: t.stakeEur, pnlEur: Math.round(pnl * 100) / 100, pct: pnl / t.stakeEur,
    holdDays: daysBetween(t.openDay, t.closeDay ?? today), plan: plan.text, status, reason: t.reason, feesEur: t.feesEur + t.fundingEur, rotatedEur: t.rotatedEur,
  };
}

/** Everything the dashboard shows of the swing test, in one call. */
export async function swingReport(now = new Date()) {
  const today = utcDay(now);
  const paper = await loadSwingPaper();
  const rows = await db.swingTrade.findMany({ orderBy: { openDay: "desc" }, take: 200 });
  const lastEq = await db.swingEquity.findFirst({ orderBy: { day: "desc" } });
  const lessons = await db.lesson.findMany({ where: { domain: "swing", OR: [{ status: "kept" }, { droppedAt: { gte: new Date(now.getTime() - 14 * 86_400_000) } }] }, orderBy: [{ status: "desc" }, { n: "desc" }], take: 20 });
  const counts = await db.lesson.groupBy({ by: ["status"], where: { domain: "swing" }, _count: true });
  return {
    activity: await loadSwingActivity(),
    start: paper?.start ?? null,
    lastDay: paper?.lastDay ?? null,
    universe: paper?.universe ?? [],
    now: lastEq ? { day: lastEq.day, equityEur: lastEq.equityEur, cashEur: lastEq.cashEur, openEur: lastEq.openEur, btcEur: lastEq.btcEur, open: lastEq.open } : null,
    rotatedEur: paper?.state.rotatedEur ?? 0,
    pending: (paper?.state.pending ?? []).map((o) => ({ coin: o.coin, setup: o.setup, signalDay: o.signalDay, reason: o.reason })),
    open: rows.filter((t) => !t.closeDay).map((t) => trade(t, today)),
    closed: rows.filter((t) => t.closeDay).slice(0, 50).map((t) => trade(t, today)),
    comparison: await comparison(now),
    replay: await loadSwingReplay(),
    levers: await swingLeversView(),
    postmortem: (await loadSwingPostmortems())[0] ?? null,
    lessons: lessons.map((l) => ({ label: l.label, status: l.status, direction: l.direction, n: l.n, winRate: l.winRate, mean: l.mean, baseMean: l.baseMean, verdict: l.verdict, keptAt: l.keptAt, droppedAt: l.droppedAt })),
    lessonCounts: counts.map((c) => ({ status: c.status, n: c._count })),
  };
}

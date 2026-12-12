// The learning trader's weekly scoreboard (Jarne, 12 Dec): own decisions (the brain strategy's closed paper trades)
// against copying every signal and against holding BTC, per ISO week in Prague time. When its own decisions first beat
// BTC three completed weeks in a row, Jarne gets one line in the evening digest (12 Dec). It never trades: the €100 start
// is his decision and his action.
import { db, getSetting, setSetting } from "../db.js";
import { pnlEur } from "../lib/copytrade.js";
import { type Price, type WeekRow, readiness, readyLine, weeklyScores } from "../lib/scoreboard.js";
import { toDigest } from "../lib/notify.js";
import { loadContext } from "./copytradeContext.js";
import { busy, done } from "./learnerActivity.js";
import { BRAIN } from "./learnerBrain.js";

const KEY = "learner.scoreboard";
const NOTIFIED_KEY = "learner.readyNotified";

export interface StoredScoreboard { at: string; weeks: WeekRow[]; readiness: ReturnType<typeof readiness>; notifiedAt: string | null }
export const loadScoreboard = () => getSetting<StoredScoreboard>(KEY);

/** BTC prices: the hourly candles of the market context, else the stored daily Coinbase closes. */
async function btcPrices(): Promise<Price[]> {
  const ctx = await loadContext().catch(() => null);
  const hourly = (ctx?.btc ?? []).map((c) => ({ t: c.t + 3600_000, c: c.c }));
  const daily = (await db.cryptoCandle.findMany({ where: { product: "BTC-EUR" }, orderBy: { day: "asc" }, select: { day: true, close: true } }))
    .map((r) => ({ t: Date.parse(`${r.day}T00:00:00Z`) + 86_400_000, c: r.close }));
  // Daily closes for the older weeks, hourly ones wherever they exist.
  const firstHour = hourly[0]?.t ?? Infinity;
  return [...daily.filter((d) => d.t < firstHour), ...hourly].sort((a, b) => a.t - b.t);
}

export async function computeScoreboard(now = new Date()) {
  const brain = (await db.copyPosition.findMany({ where: { strategy: BRAIN, closedAt: { not: null }, exitPrice: { not: null } } }))
    .map((p) => ({ closedAt: p.closedAt!, ret: pnlEur(p, p.exitPrice!) / p.stakeEur }));
  const copyAll = (await db.journalEntry.findMany({ where: { domain: "trade", kind: "signal", closedAt: { not: null }, ret: { not: null } }, select: { closedAt: true, ret: true } }))
    .map((e) => ({ closedAt: e.closedAt!, ret: e.ret! }));
  const weeks = weeklyScores(brain, copyAll, await btcPrices(), now);
  return { weeks, readiness: readiness(weeks) };
}

/** Daily: the scoreboard for the dashboard, and the one message when the readiness rule is first met. */
export async function runScoreboard(deps: { now?: Date; send?: (text: string) => Promise<void>; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  await busy("het weekscorebord bijwerken: eigen oordeel tegen alles kopiëren en BTC", now);
  const s = await computeScoreboard(now);
  let notifiedAt = (await getSetting<string>(NOTIFIED_KEY)) ?? null;
  if (s.readiness.ready && !notifiedAt) {
    await (deps.send ?? ((t: string) => toDigest("trader", t, { kind: "learner_ready", now })))(readyLine(s.readiness.weeks.slice(-3)));
    notifiedAt = now.toISOString();
    await setSetting(NOTIFIED_KEY, notifiedAt);
  }
  await setSetting(KEY, { at: now.toISOString(), ...s, notifiedAt } satisfies StoredScoreboard);
  const last = s.weeks.filter((w) => w.complete).at(-1);
  const pc = (x: number | null | undefined) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)}%`);
  await done("scoreboard", `Scorebord: ${s.readiness.streak} van ${s.readiness.needed} weken op rij beter dan BTC${last ? `; vorige week (${last.key}) eigen oordeel ${pc(last.brain.ret)} over ${last.brain.n} trades, alles kopiëren ${pc(last.copyAll.ret)}, BTC ${pc(last.btc)}` : ""}${s.readiness.ready ? "; KLAAR voor de €100 (Jarne beslist)" : ""}`, undefined, deps.taskId, now);
  return { weeks: s.weeks.length, streak: s.readiness.streak, ready: s.readiness.ready, notified: Boolean(notifiedAt) };
}

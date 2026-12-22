// The learning trader's weekly scoreboard and readiness rule (Jarne, 12 Dec): per ISO week (Prague time) its own paper
// decisions after costs against blindly copying every signal and against holding BTC that week. Ready for Jarne's €100
// when its own decisions beat BTC three completed weeks in a row. A week counts only with enough closed trades of its
// own, so sitting in cash while BTC falls is not "beating" it. Pure: no database, no network.

export const READY_WEEKS = 3;
/** A week counts towards readiness only with at least this many closed trades of its own. */
export const MIN_WEEK_TRADES = 5;
const TZ = "Europe/Prague";
const DAY = 86_400_000;

/** The wall-clock offset of Prague at this instant, in minutes (60 in winter, 120 in summer). */
export function pragueOffsetMin(at: Date): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(at).map((x) => [x.type, x.value]));
  const wall = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return Math.round((wall - Math.floor(at.getTime() / 1000) * 1000) / 60_000);
}

/** Midnight in Prague at the start of this Prague date (YYYY-MM-DD), as an instant. */
export function pragueMidnight(day: string): Date {
  const guess = Date.parse(`${day}T00:00:00Z`);
  const off = pragueOffsetMin(new Date(guess - 60 * 60_000));
  return new Date(guess - off * 60_000);
}

export interface Week { key: string; start: Date; end: Date }

/** The ISO week (Monday to Sunday, Prague time) of an instant, e.g. 2026-W50. */
export function isoWeek(at: Date): Week {
  const day = at.toLocaleDateString("en-CA", { timeZone: TZ });
  const d = new Date(`${day}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // Monday 0
  const monday = new Date(d.getTime() - dow * DAY);
  const thursday = new Date(monday.getTime() + 3 * DAY);
  const year = thursday.getUTCFullYear();
  const jan4 = new Date(Date.UTC(year, 0, 4, 12));
  const week1 = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * DAY);
  const nr = Math.round((monday.getTime() - week1.getTime()) / (7 * DAY)) + 1;
  const start = pragueMidnight(monday.toISOString().slice(0, 10));
  const end = pragueMidnight(new Date(monday.getTime() + 7 * DAY).toISOString().slice(0, 10));
  return { key: `${year}-W${String(nr).padStart(2, "0")}`, start, end };
}

export interface Price { t: number; c: number }
/** BTC's move from the start of the week to its end (or to now for the running week), from closes sorted by time. */
export function btcReturn(prices: Price[], start: Date, end: Date): number | null {
  const before = (t: number) => { let x: Price | undefined; for (const p of prices) { if (p.t <= t) x = p; else break; } return x; };
  const a = before(start.getTime());
  const b = before(end.getTime() - 1);
  return a && b && b.t > a.t ? b.c / a.c - 1 : null;
}

export interface Closed { closedAt: Date; ret: number }
export interface WeekRow {
  key: string; start: string; end: string; complete: boolean;
  brain: { n: number; ret: number | null; wins: number };
  copyAll: { n: number; ret: number | null };
  btc: number | null;
  /** Completed, enough trades of its own, and a higher return than BTC that week. */
  beat: boolean | null;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
/**
 * A result above 100x is a mispriced memecoin, not a trade (22 Dec audit: one signal made copy-everything +808% for the
 * week). Left out of both columns, the same bound as the copy-trade what-if (MAX_WHATIF_X in lib/copytrade.ts).
 */
export const MAX_TRADE_RET = 99;
const priced = (x: Closed) => Number.isFinite(x.ret) && x.ret <= MAX_TRADE_RET;

/** Every week from the first trade (of either kind) up to now: own decisions, copy-everything and BTC side by side. */
export function weeklyScores(brain: Closed[], copyAll: Closed[], btc: Price[], now: Date): WeekRow[] {
  const all = [...brain, ...copyAll];
  if (!all.length) return [];
  const first = isoWeek(new Date(Math.min(...all.map((x) => x.closedAt.getTime()))));
  const rows: WeekRow[] = [];
  for (let w = first; w.start.getTime() <= now.getTime(); w = isoWeek(new Date(w.end.getTime() + 3600_000))) {
    const inW = (x: Closed) => x.closedAt.getTime() >= w.start.getTime() && x.closedAt.getTime() < w.end.getTime();
    const b = brain.filter((x) => inW(x) && priced(x)).map((x) => x.ret);
    const c = copyAll.filter((x) => inW(x) && priced(x)).map((x) => x.ret);
    const complete = w.end.getTime() <= now.getTime();
    const bt = btcReturn(btc, w.start, complete ? w.end : now);
    const br = mean(b);
    rows.push({
      key: w.key, start: w.start.toISOString(), end: w.end.toISOString(), complete,
      brain: { n: b.length, ret: br, wins: b.filter((r) => r > 0).length }, copyAll: { n: c.length, ret: mean(c) }, btc: bt,
      beat: !complete ? null : b.length >= MIN_WEEK_TRADES && br != null && bt != null && br > bt,
    });
  }
  return rows;
}

/** Jarne's rule: ready when the own decisions beat BTC in the last 3 completed weeks in a row. */
export function readiness(rows: WeekRow[]) {
  const done = rows.filter((r) => r.complete);
  let streak = 0;
  for (let i = done.length - 1; i >= 0 && done[i].beat; i--) streak++;
  return { streak: Math.min(streak, READY_WEEKS), weeksInRow: streak, needed: READY_WEEKS, ready: streak >= READY_WEEKS, weeks: done.slice(-Math.max(READY_WEEKS, streak)) };
}

const pc = (x: number | null) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1).replace(".", ",")}%`);

/** The one digest line when the rule is first met (12 Dec: in the evening digest, not a message of its own). */
export function readyLine(weeks: WeekRow[]): string {
  return `🏁 ${weeks.length} weken op rij beter dan BTC (na kosten, op papier): klaar voor de €100 — jij beslist → Beleggen`;
}

/** The full text when the rule is first met (dashboard and log). */
export function readyMessage(weeks: WeekRow[]): string {
  return [
    `🧠 Lerende trader: ${weeks.length} weken op rij beter dan BTC, na kosten, op papier.`,
    ...weeks.map((w) => `• ${w.key}: eigen oordeel ${pc(w.brain.ret)} per trade (${w.brain.n} trades, ${w.brain.wins} met winst) tegen BTC ${pc(w.btc)}; alles kopiëren ${pc(w.copyAll.ret)}`),
    "",
    "Klaar voor de €100 — jij beslist. De Brain handelt nooit zelf met echt geld: live starten en geld storten doe jij. Alles staat op het dashboard (Beleggen en Copy-trade).",
  ].join("\n");
}

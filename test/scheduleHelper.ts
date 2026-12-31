// Shared by the learning agents' tests: a night job runs between 02:00 and 05:30 Prague and never at the same minute as
// another job (cron fields expanded: *, */n, a-b, a-b/n and lists).
import type { ScheduleEntry } from "../src/scheduler.js";
import { STEADY_LANE } from "../src/lib/tasks.js";

export function expand(field: string, lo: number, hi: number): Set<number> {
  const out = new Set<number>();
  for (const part of field.split(",")) {
    const [range, stepS] = part.split("/");
    const step = stepS ? Number(stepS) : 1;
    const [a, b] = range === "*" ? [lo, hi] : range.includes("-") ? range.split("-").map(Number) : [Number(range), stepS ? hi : Number(range)];
    for (let x = a; x <= b; x += step) out.add(x);
  }
  return out;
}

/** Fixed minute and hour, between 02:00 and 05:30. */
export function nightTimes(cron: string): boolean {
  const [m, h] = cron.split(" ");
  if (!/^\d+$/.test(m) || !/^\d+$/.test(h)) return false;
  const t = Number(h) * 60 + Number(m);
  return t >= 120 && t <= 330;
}

/** Other jobs that would start at the same minute on an overlapping day (the job's own minute and hour may be lists). */
export function clashes(e: ScheduleEntry, all: ScheduleEntry[]): string[] {
  const [m, h, , , dw] = e.cron.split(" ");
  const days = expand(dw, 0, 6);
  const mins = [...expand(m, 0, 59)];
  const hours = [...expand(h, 0, 23)];
  // The two that are always at work (31 Dec) run in a lane of their own and hold up nobody.
  return all.filter((o) => o !== e && !STEADY_LANE.has(`${o.agentId}:${o.type}`)).filter((o) => {
    const [om, oh, , , odw] = o.cron.split(" ");
    const oms = expand(om, 0, 59);
    const ohs = expand(oh, 0, 23);
    return mins.some((x) => oms.has(x)) && hours.some((x) => ohs.has(x)) && [...expand(odw, 0, 6)].some((d) => days.has(d));
  }).map((o) => `${o.agentId}:${o.type} ${o.cron}`);
}

/** How many times a day a job runs (on the days it runs at all). */
export function runsPerDay(cron: string): number {
  const [m, h] = cron.split(" ");
  return expand(m, 0, 59).size * expand(h, 0, 23).size;
}

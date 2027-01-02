// Always at work (Jarne, 31 Dec: "het is heel belangrijk dat de onderzoeker nooit uitvalt of nooit stilvalt of nooit
// vastloopt. Hij moet constant aan het werk zijn. En de onafhankelijke helper … ook constant … gewoon die twee moeten
// constant bezig zijn met geld verdienen"). A tick every 20 minutes starts the next round as soon as the day's budget has
// room for it (spread over 24 hours, so it is never gone by noon). A failed round never ends the work: it waits a little
// longer each time and goes on. `watchSteady` (health check, every 30 minutes) restarts what went quiet and tells Jarne.
import { config } from "../config.js";
import { db, getSetting, updateSetting } from "../db.js";
import { BudgetExceededError, assertApiBudget } from "./budget.js";
import { startOfDay } from "./money.js";
import { enqueueOnce } from "./tasks.js";

const MIN = 60_000, DAY = 86_400_000;
export const STEADY_KEY = "steady.beats";
export const TICK_MIN = 20;
/** Who must always be at work: the job, its own money a day, and how long without a finished round is too long. */
export const STEADY = [
  { agentId: "researcher", type: "improve_round", name: "Onderzoeker", capCents: 100, quietHours: 16 },
  { agentId: "barrier", type: "barrier_round", name: "Drempelzoeker", capCents: 50, quietHours: 8 },
  // Jarne, 1 Jan: "iets dat constant moet aan het lopen zijn, constant zichzelf slimmer maakt". Small and for years.
  { agentId: "vastgoed", type: "learn_round", name: "Vastgoedagent", capCents: 30, quietHours: 48 },
  // Jarne, 2 Jan: the new investment agent works the same way.
  { agentId: "belegger", type: "learn_round", name: "Beleggingsagent", capCents: 30, quietHours: 48 },
] as const;
export type SteadyId = (typeof STEADY)[number]["agentId"];

export interface Beat { tickAt?: string; startedAt?: string | null; okAt?: string; failAt?: string; fails: number; reason?: string; nextAt?: string | null; alertedOn?: string }
type Beats = Record<string, Beat>;

/** 10, 20, 40, 80 minutes, then every 2 hours: never "stop". */
export const backoffMs = (fails: number) => (fails <= 0 ? 0 : Math.min(10 * 2 ** (fails - 1), 120) * MIN);

/** When the next paid round may start: the money of the day is spread evenly over the day. */
export function nextRoomAt(spentCents: number, capCents: number, dayStart: Date): Date {
  return new Date(dayStart.getTime() + Math.min(1, spentCents / capCents) * DAY);
}

export const readBeats = async () => (await getSetting<Beats>(STEADY_KEY)) ?? {};
const beat = (id: string, f: (b: Beat) => Beat) => updateSetting<Beats>(STEADY_KEY, (all) => ({ ...(all ?? {}), [id]: f(all?.[id] ?? { fails: 0 }) }));

export async function spentSince(agentId: string, since: Date): Promise<number> {
  const rows = await db.cost.findMany({ where: { agentId, occurredAt: { gte: since } }, select: { amountCents: true, currency: true } });
  return rows.reduce((n, r) => n + r.amountCents * (r.currency.toUpperCase() === "USD" ? config.budget.usdToEur : 1), 0);
}

/** One tick: starts a round when it is time, and never throws: a failure is written down and tried again later. */
export async function steadyRound<T extends object>(id: SteadyId, round: () => Promise<T>, warn: (m: string) => Promise<unknown> = async () => undefined, now = new Date()): Promise<T | { waits: string } | { failed: string }> {
  const w = STEADY.find((s) => s.agentId === id)!;
  const at = now.toISOString();
  let b = (await readBeats())[id] ?? { fails: 0 };
  // Started and never finished: a deploy or a hang cut it off. It counts as one failure and the work goes on.
  if (b.startedAt) b = { ...b, startedAt: null, fails: b.fails + 1, failAt: b.startedAt, reason: "onderbroken" };
  const wait = async (until: Date | null, reason: string) => { await beat(id, () => ({ ...b, tickAt: at, reason, nextAt: until?.toISOString() ?? null })); return { waits: reason }; };
  const again = b.failAt ? Date.parse(b.failAt) + backoffMs(b.fails) : 0;
  if (b.fails && again > now.getTime()) return wait(new Date(again), "na een fout even wachten, dan opnieuw");
  const start = startOfDay(now, config.timezone);
  const room = nextRoomAt(await spentSince(id, start), w.capCents, start);
  if (room.getTime() > now.getTime()) return wait(room, "budget is over de dag verdeeld");
  try { await assertApiBudget(); } catch (err) {
    if (err instanceof BudgetExceededError) return wait(new Date(start.getTime() + DAY), "het dagbudget van alle agents samen is op");
    throw err;
  }
  await beat(id, () => ({ ...b, tickAt: at, startedAt: at, reason: "bezig", nextAt: null }));
  try {
    const r = await round();
    await beat(id, (x) => ({ tickAt: x.tickAt, startedAt: null, okAt: new Date().toISOString(), fails: 0, reason: "klaar", nextAt: null, alertedOn: x.alertedOn }));
    return r;
  } catch (err) {
    const failed = (err as Error).message.slice(0, 300);
    await beat(id, (x) => ({ ...x, startedAt: null, failAt: new Date().toISOString(), fails: x.fails + 1, reason: failed }));
    await warn(`Ronde mislukt, hij probeert het straks opnieuw: ${failed}`);
    return { failed };
  }
}

/** Why an agent counts as fallen silent, or null. */
export function quietWhy(b: Beat | undefined, quietHours: number, now: Date): string | null {
  if (!b?.tickAt) return "nog niet gestart";
  const age = (s?: string) => (s ? now.getTime() - Date.parse(s) : Infinity);
  if (age(b.tickAt) > 3 * TICK_MIN * MIN) return "de klok tikt niet meer";
  if (b.fails >= 4) return `${b.fails} rondes na elkaar mislukt: ${b.reason ?? "onbekend"}`;
  if (b.okAt && age(b.okAt) > quietHours * 60 * MIN) return `al ${Math.floor(age(b.okAt) / (60 * MIN))} uur geen afgewerkte ronde: ${b.reason ?? "onbekend"}`;
  return null;
}

/** Restarts what fell silent; Jarne hears it at most once a day per agent, and only when it was running before. */
export async function watchSteady(tell: (line: string, key: string) => Promise<unknown>, now = new Date()): Promise<{ agentId: string; why: string }[]> {
  const beats = await readBeats(), out: { agentId: string; why: string }[] = [];
  const today = now.toISOString().slice(0, 10);
  for (const s of STEADY) {
    const agent = await db.agent.findUnique({ where: { id: s.agentId }, select: { enabled: true } });
    if (!agent) continue;
    const b = beats[s.agentId];
    const why = agent.enabled ? quietWhy(b, s.quietHours, now) : "staat op pauze";
    if (!why) continue;
    out.push({ agentId: s.agentId, why });
    if (agent.enabled) await enqueueOnce(s.agentId, s.type, {}, { maxAttempts: 1 });
    if (b?.tickAt && b.alertedOn !== today) {
      await beat(s.agentId, (x) => ({ ...x, alertedOn: today }));
      await tell(`${s.name} viel stil (${why})${agent.enabled ? ", opnieuw gestart" : ""}`, `steady:${s.agentId}`);
    }
  }
  return out;
}

/** For the page: is each at work, and when does the next round start. */
export async function steadyView(now = new Date()) {
  const beats = await readBeats(), start = startOfDay(now, config.timezone);
  return Promise.all(STEADY.map(async (s) => {
    const b = beats[s.agentId];
    return { agentId: s.agentId, name: s.name, capCents: s.capCents, spentCents: await spentSince(s.agentId, start), busy: Boolean(b?.startedAt), okAt: b?.okAt ?? null, nextAt: b?.nextAt ?? null, reason: b?.reason ?? null, quiet: b?.tickAt ? quietWhy(b, s.quietHours, now) : null, started: Boolean(b?.tickAt) };
  }));
}

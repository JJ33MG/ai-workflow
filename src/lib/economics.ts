// Costs vs. revenue per business per ISO week (Europe/Prague), and a verdict per business over the last 4 complete
// weeks (backlog, 12 Dec: "elke week kosten vs. opbrengst per bedrijf, stoppen wat niets oplevert").
// Only recorded rows count: Cost and Sale, tied to a business through the agent's businessId (as on the dashboard).
// A cost row that names its own business (Cost.businessId, 13 Dec: e.g. marketing's work for one YouTube channel)
// counts for that business. Other costs of company-wide agents (marketing, ceo, scout …) go to the row "algemeen".
// The Brain never stops anything on this: the weekly task only puts a line in the morning digest; Jarne decides.
import { BUSINESSES, statusLine, type BusinessDefinition } from "../businesses.js";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { formatEur, startOfDay, toEurCents } from "./money.js";
import { toDigest } from "./notify.js";

export type CostGroup = "claude" | "grok" | "imagine" | "other";
/** gestopt / geparkeerd: Jarne stopped or parked it (businesses.ts status, 15 Dec); its numbers stay, it is never a stop candidate. */
export type Verdict = "verdient" | "investering" | "stopkandidaat" | "verlies" | "stil" | "algemeen" | "gestopt" | "geparkeerd";

/** The row for costs of company-wide agents. */
export const GENERAL_ID = "algemeen";
export const VERDICT_WEEKS = 4;
const EARLY_DAYS = 30;
const DAY = 86_400_000;

export function costGroup(category: string): CostGroup {
  if (category === "claude_api") return "claude";
  if (category === "grok_api" || category === "grok_x") return "grok";
  if (category === "grok_imagine") return "imagine";
  return "other";
}

const ymdIn = (d: Date, tz: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** ISO year and week of a calendar date (y, m 1-12, d), plus the date of its Monday. */
function isoParts(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  const dow = date.getUTCDay() || 7; // Mon 1 … Sun 7
  const monday = new Date(date.getTime() - (dow - 1) * DAY);
  const thursday = new Date(date.getTime() + (4 - dow) * DAY);
  const year = thursday.getUTCFullYear();
  const week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / DAY / 7) + 1;
  return { key: `${year}-W${String(week).padStart(2, "0")}`, monday };
}

/** "2026-W50": the ISO week the moment falls in, on the Prague calendar. */
export function isoWeek(d: Date, tz = config.timezone): string {
  const [y, m, day] = ymdIn(d, tz).split("-").map(Number);
  return isoParts(y, m, day).key;
}

export interface WeekWindow {
  key: string;
  /** Monday 00:00 local time, as UTC. */
  start: Date;
  /** The next Monday 00:00 local time (exclusive). */
  end: Date;
  /** Monday's date, YYYY-MM-DD. */
  monday: string;
  /** The week is over (the current week is not). */
  complete: boolean;
}

/** N weeks ending with the current one, oldest first; each from Monday 00:00 to Monday 00:00 local time. */
export function weekWindows(now: Date, n: number, tz = config.timezone): WeekWindow[] {
  const [y, m, d] = ymdIn(now, tz).split("-").map(Number);
  const { monday } = isoParts(y, m, d);
  const out: WeekWindow[] = [];
  for (let i = n - 1; i >= 0; i--) {
    // Noon UTC on a calendar date is that same date in Prague; startOfDay gives its local midnight (DST-safe).
    const mon = new Date(monday.getTime() - i * 7 * DAY);
    const next = new Date(mon.getTime() + 7 * DAY);
    const start = startOfDay(new Date(mon.getTime() + 12 * 3600_000), tz);
    const end = startOfDay(new Date(next.getTime() + 12 * 3600_000), tz);
    const md = mon.toISOString().slice(0, 10);
    out.push({ key: isoParts(mon.getUTCFullYear(), mon.getUTCMonth() + 1, mon.getUTCDate()).key, start, end, monday: md, complete: i > 0 });
  }
  return out;
}

export interface MoneyRow { agentId: string; amountCents: number; currency: string; occurredAt: Date }
export interface CostRow extends MoneyRow {
  category: string;
  /** The business the cost was spent for, when recorded; wins over the agent's business. */
  businessId?: string | null;
}

export interface EconomicsInput {
  now: Date;
  /** Weeks to show, ending with the current week. */
  weeks: number;
  timezone: string;
  businesses: Pick<BusinessDefinition, "id" | "name" | "liveSince" | "launching" | "status" | "statusSince" | "statusReason">[];
  /** agentId → businessId (null = company-wide). Agents missing here count as company-wide. */
  agentBusiness: Record<string, string | null>;
  /** First recorded cost or sale per business, ever (how long it has been running when it has no liveSince). */
  firstSeen: Record<string, Date | undefined>;
  costs: CostRow[];
  sales: MoneyRow[];
}

export interface WeekCell {
  week: string;
  /** EUR cents; costs are fractional (an API call costs less than a cent). */
  costs: Record<CostGroup, number> & { total: number };
  revenue: number;
  net: number;
}

export interface BusinessEconomics {
  id: string;
  name: string;
  weeks: WeekCell[];
  /** Over the shown weeks. */
  totals: { costs: number; revenue: number; net: number };
  /** Over the last 4 complete weeks (the verdict's window). */
  last4: { costs: number; revenue: number; net: number; weeksWithCosts: number };
  verdict: Verdict;
  /** Dutch, one sentence: why this verdict. */
  reason: string;
}

export interface Economics {
  generatedAt: string;
  timezone: string;
  weeks: { key: string; monday: string; start: string; end: string; complete: boolean }[];
  verdictWeeks: string[];
  businesses: BusinessEconomics[];
}

const r2 = (cents: number) => Math.round(cents * 100) / 100;
const emptyCell = (week: string): WeekCell => ({ week, costs: { claude: 0, grok: 0, imagine: 0, other: 0, total: 0 }, revenue: 0, net: 0 });

/** Pure: sums the recorded rows per business per week and gives each business its verdict. */
export function buildEconomics(input: EconomicsInput): Economics {
  const { now, timezone: tz } = input;
  const shown = weekWindows(now, Math.max(1, input.weeks), tz);
  const all = weekWindows(now, Math.max(input.weeks, VERDICT_WEEKS + 1), tz);
  const verdictWeeks = all.filter((w) => w.complete).slice(-VERDICT_WEEKS);
  const ids = [...input.businesses.map((b) => b.id), GENERAL_ID];
  const known = new Set(input.businesses.map((b) => b.id));
  const cells = new Map<string, Map<string, WeekCell>>(ids.map((id) => [id, new Map(all.map((w) => [w.key, emptyCell(w.key)]))]));

  const ownerOf = (agentId: string) => {
    const b = input.agentBusiness[agentId];
    return b && known.has(b) ? b : GENERAL_ID;
  };
  const costOwner = (c: CostRow) => (c.businessId && known.has(c.businessId) ? c.businessId : ownerOf(c.agentId));
  const weekOf = (d: Date) => all.find((w) => d >= w.start && d < w.end)?.key;

  for (const c of input.costs) {
    const cell = cells.get(costOwner(c))!.get(weekOf(c.occurredAt) ?? "");
    if (!cell) continue;
    const eur = toEurCents(c.amountCents, c.currency);
    cell.costs[costGroup(c.category)] += eur;
    cell.costs.total += eur;
  }
  for (const s of input.sales) {
    const cell = cells.get(ownerOf(s.agentId))!.get(weekOf(s.occurredAt) ?? "");
    if (cell) cell.revenue += toEurCents(s.amountCents, s.currency);
  }

  const defs = new Map(input.businesses.map((b) => [b.id, b]));
  const businesses = ids.map((id): BusinessEconomics => {
    const byWeek = cells.get(id)!;
    const round = (c: WeekCell): WeekCell => ({
      week: c.week,
      costs: { claude: r2(c.costs.claude), grok: r2(c.costs.grok), imagine: r2(c.costs.imagine), other: r2(c.costs.other), total: r2(c.costs.total) },
      revenue: r2(c.revenue),
      net: r2(c.revenue - c.costs.total),
    });
    const weeks = shown.map((w) => round(byWeek.get(w.key)!));
    const sum = (list: WeekCell[], f: (c: WeekCell) => number) => list.reduce((n, c) => n + f(c), 0);
    const win = verdictWeeks.map((w) => byWeek.get(w.key)!);
    const last4 = {
      costs: r2(sum(win, (c) => c.costs.total)),
      revenue: r2(sum(win, (c) => c.revenue)),
      net: r2(sum(win, (c) => c.revenue - c.costs.total)),
      weeksWithCosts: win.filter((c) => c.costs.total > 0).length,
    };
    const totals = { costs: r2(sum(weeks, (c) => c.costs.total)), revenue: r2(sum(weeks, (c) => c.revenue)), net: r2(sum(weeks, (c) => c.net)) };
    const def = defs.get(id);
    const { verdict, reason } = def ? judge(def, last4, input.firstSeen[id], now) : { verdict: "algemeen" as const, reason: "Kosten van de agents voor het hele bedrijf (CEO, marketing, scout, debug …); niet aan één bedrijf toe te wijzen." };
    return { id, name: def?.name ?? "Algemeen (hele Brain)", weeks, totals, last4, verdict, reason };
  });

  return {
    generatedAt: now.toISOString(),
    timezone: tz,
    weeks: shown.map((w) => ({ key: w.key, monday: w.monday, start: w.start.toISOString(), end: w.end.toISOString(), complete: w.complete })),
    verdictWeeks: verdictWeeks.map((w) => w.key),
    businesses,
  };
}

function judge(def: EconomicsInput["businesses"][number], last4: BusinessEconomics["last4"], firstSeen: Date | undefined, now: Date): { verdict: Verdict; reason: string } {
  // Stopped or parked by Jarne: already decided, so no verdict that asks him to decide again (no stop-candidate line).
  if (def.status === "stopped" || def.status === "parked") return { verdict: def.status === "stopped" ? "gestopt" : "geparkeerd", reason: statusLine(def) };
  const money = `${formatEur(last4.costs)} kosten, ${formatEur(last4.revenue)} opbrengst in ${VERDICT_WEEKS} weken`;
  if (last4.net > 0) return { verdict: "verdient", reason: `${formatEur(last4.net)} netto in ${VERDICT_WEEKS} weken (${money}).` };
  if (last4.costs === 0 && last4.revenue === 0) return { verdict: "stil", reason: `Geen kosten en geen opbrengst in ${VERDICT_WEEKS} weken.` };
  if (def.launching) return { verdict: "investering", reason: `In lancering: ${def.launching} (${money}).` };
  const start = def.liveSince ? new Date(`${def.liveSince}T00:00:00Z`) : firstSeen;
  const days = start ? Math.floor((now.getTime() - start.getTime()) / DAY) : undefined;
  if (days !== undefined && days < EARLY_DAYS) return { verdict: "investering", reason: `Pas ${days} dagen bezig (${money}).` };
  if (last4.revenue === 0 && last4.weeksWithCosts >= VERDICT_WEEKS) return { verdict: "stopkandidaat", reason: `${formatEur(last4.costs)} kosten in ${VERDICT_WEEKS} weken, elke week, en €0 opbrengst.` };
  return { verdict: "verlies", reason: `Kost meer dan het opbrengt (${money}).` };
}

/** The digest line for a stop candidate. */
export const stopLine = (b: Pick<BusinessEconomics, "name" | "last4">) =>
  `Stopkandidaat: ${b.name} kostte ${formatEur(b.last4.costs)} in ${VERDICT_WEEKS} weken, ${b.last4.revenue === 0 ? "€0" : formatEur(b.last4.revenue)} opbrengst`;

/** Loads the recorded costs and sales for the shown weeks (and the verdict window) and builds the table. */
export async function loadEconomics(now = new Date(), weeks = 8): Promise<Economics> {
  const n = Math.min(52, Math.max(1, Math.floor(weeks) || 8));
  const tz = config.timezone;
  const from = weekWindows(now, Math.max(n, VERDICT_WEEKS + 1), tz)[0].start;
  // Imported here: the agent registry imports the CEO agent, which imports this file.
  const { agents } = await import("../agents/index.js");
  const agentBusiness: Record<string, string | null> = {};
  for (const [id, a] of agents) agentBusiness[id] = a.businessId;
  const [costs, sales, firstCost, firstSale] = await Promise.all([
    db.cost.findMany({ where: { occurredAt: { gte: from, lte: now } }, select: { agentId: true, businessId: true, category: true, amountCents: true, currency: true, occurredAt: true } }),
    db.sale.findMany({ where: { occurredAt: { gte: from, lte: now } }, select: { agentId: true, amountCents: true, currency: true, occurredAt: true } }),
    db.cost.groupBy({ by: ["agentId", "businessId"], _min: { occurredAt: true } }),
    db.sale.groupBy({ by: ["agentId"], _min: { occurredAt: true } }),
  ]);
  const firstSeen: Record<string, Date | undefined> = {};
  for (const row of [...firstCost, ...firstSale]) {
    const own = "businessId" in row ? row.businessId : null;
    const b = (typeof own === "string" && own) || agentBusiness[row.agentId];
    const t = row._min.occurredAt;
    if (!b || !t) continue;
    if (!firstSeen[b] || t < firstSeen[b]!) firstSeen[b] = t;
  }
  return buildEconomics({ now, weeks: n, timezone: tz, businesses: BUSINESSES, agentBusiness, firstSeen, costs, sales });
}

const SENT_KEY = "economics.weekly";

/**
 * Monday 08:40 Prague, before the 08:45 digest: one digest line per stop candidate. Never stops or pauses anything.
 * Safe to re-run: each business gets its line at most once per week (remembered in a setting; the digest key also
 * keeps a single line if it runs twice before the digest goes out).
 */
export async function weeklyEconomicsTask(now = new Date()): Promise<{ week: string; stopCandidates: string[]; queued: string[] }> {
  const e = await loadEconomics(now, VERDICT_WEEKS);
  const week = e.verdictWeeks[e.verdictWeeks.length - 1];
  const sent = (await getSetting<Record<string, string[]>>(SENT_KEY)) ?? {};
  const already = new Set(sent[week] ?? []);
  const candidates = e.businesses.filter((b) => b.verdict === "stopkandidaat");
  const queued: string[] = [];
  for (const b of candidates) {
    if (already.has(b.id)) continue;
    await toDigest("focus", stopLine(b), { kind: "economics_stop", key: `economics-${week}-${b.id}`, now });
    already.add(b.id);
    queued.push(b.id);
  }
  // Keep the last 8 weeks of bookkeeping.
  const entries: [string, string[]][] = [...Object.entries(sent).filter(([k]) => k !== week), [week, [...already]]];
  const next = Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)).slice(-8));
  await setSetting(SENT_KEY, next);
  return { week, stopCandidates: candidates.map((b) => b.id), queued };
}

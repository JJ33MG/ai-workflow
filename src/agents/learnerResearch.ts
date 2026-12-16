// The learning trader's own web research (Jarne, 16 Dec: €1 a day, every hour, cross-check every finding). Every hour
// from 07:00 to 23:00 Prague one focused question about what it is unsure of right now (its open paper positions, the
// strongest new signals, a lesson near the threshold, or new free sources and methods), answered with Claude's web search.
// A finding counts only when two independent sites state it (both URLs kept, and only URLs the search really returned);
// a single-source finding is stored as "onbevestigd" and never becomes a feature, lesson, method or paper trade.
// Confirmed findings feed the learner (feature "onderzoek" at entry, a candidate lesson when it maps to a feature) and
// are shared in Overleg with the trading and markets colleagues. A hard daily cap of its own (setting learner.research,
// at most €1) inside the Brain's overall Claude budget: a question runs only when today's research spend plus the most
// expensive recent question still fits. Paper only: it never trades, posts or spends beyond the cap.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { BudgetExceededError } from "../lib/budget.js";
import { type ResearchResult, askResearch, isClaudeConfigured } from "../lib/claude.js";
import { isKnownFeatureValue, knownFeatureValues } from "../lib/copytradePatterns.js";
import { agentLogger } from "../lib/logger.js";
import { startOfDay, toEurCents } from "../lib/money.js";
import { shareToCouncil } from "../lib/overleg.js";
import {
  type CheckedFinding, type Uncertainty, RESEARCH_CONFIRMED, RESEARCH_KEY, RESEARCH_PURPOSE, RESEARCH_SYSTEM, RESEARCH_UNCONFIRMED, canAfford, crossCheck, parseFindings, pickQuestion,
  researchSettings, reserveCents,
} from "../lib/traderResearch.js";
import { LEARNER_ID, recordRun } from "./learnerActivity.js";
import { proposeLessons } from "./learnerLessons.js";

const TRADER_BUSINESS = "copy-trade";
const STATE_KEY = "learner.researchState";
const DAY = 86_400_000;

export const loadResearchSettings = async () => researchSettings(await getSetting(RESEARCH_KEY));

const hourIn = (d: Date) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: config.timezone, hour: "2-digit", hourCycle: "h23" }).format(d));
const hourKey = (d: Date) => `${new Intl.DateTimeFormat("en-CA", { timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d)}T${String(hourIn(d)).padStart(2, "0")}`;
const euro = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;

/** The trader's research spend today (EUR cents): every cost row it recorded under "learner_research". */
export async function researchSpentToday(now = new Date()): Promise<number> {
  const rows = await db.cost.findMany({ where: { agentId: LEARNER_ID, note: { startsWith: RESEARCH_PURPOSE }, occurredAt: { gte: startOfDay(now, config.timezone) } }, select: { amountCents: true, currency: true } });
  return rows.reduce((s, r) => s + toEurCents(r.amountCents, r.currency), 0);
}
/** The cost of each of the last questions (EUR cents), for the reserve one more question needs. */
async function recentCallCents(): Promise<number[]> {
  const rows = await db.cost.findMany({ where: { agentId: LEARNER_ID, note: { startsWith: RESEARCH_PURPOSE } }, orderBy: { occurredAt: "desc" }, take: 10, select: { amountCents: true, currency: true } });
  return rows.map((r) => toEurCents(r.amountCents, r.currency));
}

/** What the trader is unsure of now: open paper positions, the strongest signals of the last 6 hours, lessons near the threshold. */
export async function uncertainty(now: Date): Promise<Uncertainty> {
  const positions = await db.paperTrade.findMany({ where: { closedAt: null }, orderBy: { openedAt: "desc" }, take: 5, select: { symbol: true, label: true, chain: true } });
  const signals = await db.journalEntry.findMany({
    where: { domain: "trade", decision: { in: ["enter", "doubt"] }, scoredAt: { gte: new Date(now.getTime() - 6 * 3600_000), lte: now } },
    orderBy: [{ score: "desc" }], take: 5, select: { symbol: true, label: true, market: true, score: true, decision: true },
  });
  const lessons = await db.lesson.findMany({ where: { domain: "trade", status: "candidate", n: { gte: 10 } }, orderBy: { n: "desc" }, take: 3, select: { key: true, label: true, n: true, winRate: true } });
  return { positions, signals, lessons };
}

type Ask = (o: { system: string; prompt: string; model: string; maxSearches: number; purpose: string }) => Promise<ResearchResult>;
const realAsk: Ask = (o) => askResearch({ agentId: LEARNER_ID, businessId: TRADER_BUSINESS, purpose: o.purpose, system: o.system, prompt: o.prompt, model: o.model, effort: "low", maxTokens: 3000, maxSearches: o.maxSearches });

/** A finding's coin as the features name it: an on-chain contract in lower case, a ticker in upper case. */
function coinKeysOf(f: CheckedFinding, fallback: string[]): string[] {
  const c = (f.coin ?? "").trim().replace(/^\$/, "");
  if (/^[0-9A-Za-z]{20,64}$/.test(c)) return [c.toLowerCase()];
  if (/^[A-Za-z0-9]{2,12}$/.test(c)) return [c.toUpperCase()];
  return fallback.length === 1 ? fallback : [];
}

/** "dim=value" (optionally ":win" / ":lose") when it is a feature value lessons can name. */
export function testableKey(t: string | null | undefined): { key: string; dir: "win" | "lose" | null } | null {
  if (!t) return null;
  const [key, dir] = t.trim().split(":");
  return isKnownFeatureValue(key) ? { key, dir: dir === "win" || dir === "lose" ? dir : null } : null;
}

export type ResearchStatus = "ok" | "disabled" | "not_due" | "done_this_hour" | "no_key" | "cap" | "budget" | "error";

/** One research question (the hourly job). Safe to re-run: one question per Prague hour. */
export async function runResearch(deps: { now?: Date; ask?: Ask; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const s = await loadResearchSettings();
  const done = (status: ResearchStatus, summary?: string, extra: Record<string, unknown> = {}) => (summary ? recordRun("research_web", summary, now) : Promise.resolve()).then(() => ({ status, confirmed: 0, unconfirmed: 0, ...extra }));
  if (!s.enabled) return done("disabled", "Eigen webonderzoek staat uit (instelling learner.research)");
  const hour = hourIn(now);
  if (hour < s.fromHour || hour > s.toHour) return done("not_due");
  const state = (await getSetting<{ lastHour?: string }>(STATE_KEY)) ?? {};
  if (state.lastHour === hourKey(now)) return done("done_this_hour");
  if (!deps.ask && !isClaudeConfigured()) return done("no_key", "Eigen webonderzoek wacht op de Claude-sleutel");
  const spent = await researchSpentToday(now);
  const reserve = reserveCents(await recentCallCents());
  if (!canAfford(spent, reserve, s.capCents)) {
    return done("cap", `Eigen webonderzoek: daglimiet bereikt (${euro(spent)} van ${euro(s.capCents)}; een vraag kost tot ${euro(reserve)}), morgen weer`);
  }

  const q = pickQuestion(await uncertainty(now), hour);
  const features = knownFeatureValues().slice(0, 80).join(", ");
  const prompt = `${q.prompt}\n\nFeature values a finding may map to (testableAs, add ":win" or ":lose"): ${features}`;
  await setSetting(STATE_KEY, { ...state, lastHour: hourKey(now) });
  let r: ResearchResult;
  try {
    r = await (deps.ask ?? realAsk)({ system: RESEARCH_SYSTEM, prompt, model: s.model, maxSearches: s.maxSearches, purpose: `${RESEARCH_PURPOSE}: ${q.focus}` });
  } catch (e) {
    if (e instanceof BudgetExceededError) return done("budget", "Eigen webonderzoek overgeslagen: het dagbudget van de hele Brain is op");
    await agentLogger(LEARNER_ID).warn(`Eigen webonderzoek mislukte: ${(e as Error).message.slice(0, 200)}`, undefined, deps.taskId);
    return done("error", `Eigen webonderzoek mislukte: ${(e as Error).message.slice(0, 160)}`);
  }

  const searched = r.sources.map((x) => x.url);
  const checked = parseFindings(r.text).map((f) => crossCheck(f, searched));
  const hk = hourKey(now);
  const rows = checked.map((f, i) => ({
    uid: `research:${hk}:${i}`, source: "claude-web", kind: f.confirmed ? RESEARCH_CONFIRMED : RESEARCH_UNCONFIRMED, coins: coinKeysOf(f, q.coins),
    value: { claim: f.claim, type: f.type, coin: f.coin ?? null, confirmed: f.confirmed, sources: f.sources, sites: f.sites, focus: q.focus, subject: q.subject, testableAs: f.testableAs ?? null },
    at: now, knownAt: now,
  }));
  if (rows.length) await db.marketSignal.createMany({ data: rows, skipDuplicates: true });
  const confirmed = checked.filter((f) => f.confirmed);

  // Only confirmed findings become a candidate lesson (tested walk-forward on trades after today, never applied by itself).
  const cands = confirmed.flatMap((f) => {
    const t = testableKey(f.testableAs);
    if (!t) return [];
    const direction = t.dir ?? (f.type === "warning" ? "lose" : "win");
    return [{ key: t.key, direction, testFrom: now, why: `Eigen webonderzoek (2 bronnen): ${f.claim} (${f.sources.slice(0, 2).join(" ; ")})` }];
  });
  const proposed = cands.length ? await proposeLessons("trade", cands, "onderzoek") : 0;
  if (confirmed.length) {
    await shareToCouncil({
      agentId: LEARNER_ID, now, importance: confirmed.some((f) => f.type === "warning") ? 3 : 2, dedupeKey: `research:${LEARNER_ID}:${hk}`,
      topic: `Bevestigd onderzoek: ${confirmed[0].claim}`,
      text: confirmed.slice(0, 3).map((f) => `${f.claim} (2 bronnen: ${f.sites.slice(0, 2).join(", ")})`).join(" · "),
      links: confirmed.slice(0, 3).flatMap((f) => f.sources.slice(0, 2).map((u) => ({ type: "evidence" as const, agentId: LEARNER_ID, ref: u, url: u, label: f.claim.slice(0, 120) }))),
    });
    await agentLogger(LEARNER_ID).info(`Eigen webonderzoek (${q.focus}: ${q.subject}): ${confirmed.length} bevestigd door 2 bronnen: ${confirmed.slice(0, 2).map((f) => f.claim).join("; ")}`, { proposed }, deps.taskId);
  }
  const after = await researchSpentToday(now);
  await done("ok", `Eigen webonderzoek (${q.focus}: ${q.subject}): ${confirmed.length} bevestigd (2 bronnen), ${checked.length - confirmed.length} onbevestigd` +
    `${proposed ? `, ${proposed} kandidaat-les(sen)` : ""}; vandaag ${euro(after)} van ${euro(s.capCents)}`);
  return { status: "ok" as const, focus: q.focus, confirmed: confirmed.length, unconfirmed: checked.length - confirmed.length, proposed, spentCents: after };
}

/** The dashboard block: budget used today, the last findings with their two sources or "onbevestigd". */
export async function researchView(now = new Date()) {
  const s = await loadResearchSettings();
  const rows = await db.marketSignal.findMany({ where: { kind: { in: [RESEARCH_CONFIRMED, RESEARCH_UNCONFIRMED] }, knownAt: { lte: now } }, orderBy: { knownAt: "desc" }, take: 15 });
  const day = await db.marketSignal.groupBy({ by: ["kind"], where: { kind: { in: [RESEARCH_CONFIRMED, RESEARCH_UNCONFIRMED] }, knownAt: { gte: new Date(now.getTime() - DAY), lte: now } }, _count: true });
  const questions = await db.cost.count({ where: { agentId: LEARNER_ID, note: { startsWith: RESEARCH_PURPOSE }, occurredAt: { gte: startOfDay(now, config.timezone) } } });
  return {
    settings: s, spentTodayCents: await researchSpentToday(now), questionsToday: questions, configured: isClaudeConfigured(),
    last24h: { confirmed: day.find((d) => d.kind === RESEARCH_CONFIRMED)?._count ?? 0, unconfirmed: day.find((d) => d.kind === RESEARCH_UNCONFIRMED)?._count ?? 0 },
    findings: rows.map((r) => {
      const v = r.value as { claim?: string; type?: string; coin?: string | null; confirmed?: boolean; sources?: string[]; focus?: string; subject?: string; testableAs?: string | null };
      return { at: r.knownAt.toISOString(), claim: v.claim ?? "", type: v.type ?? "context", coin: v.coin ?? null, confirmed: r.kind === RESEARCH_CONFIRMED, sources: (v.sources ?? []).slice(0, 2), focus: v.focus ?? null, subject: v.subject ?? null, testableAs: v.testableAs ?? null };
    }),
  };
}

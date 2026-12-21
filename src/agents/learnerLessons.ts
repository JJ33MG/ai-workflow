// The learning trader's lesson store (Jarne, 12 Dec): candidates from the pattern search and the post-mortems, each
// re-tested on every run on the trades it was not found on. Kept while it holds, dropped when it stops holding, and it
// may come back. Nothing is kept on an explanation alone.
import { db } from "../db.js";
import { type Sample, zFor } from "../lib/copytradePatterns.js";
import { type Candidate, lessonLabel, patternCandidates, testLesson } from "../lib/lessons.js";
import { toSamples } from "../lib/journal.js";
import { type RvTrade, testRiskLesson } from "../lib/portfolioReview.js";
import { registerCouncilMember, shareLessonChange } from "../lib/overleg.js";
import { LEARNER_ID } from "./learnerActivity.js";

// Overleg (16 Dec): the trader is a colleague of the crypto radar (role "markets"); its lessons live in its own table.
registerCouncilMember({
  id: LEARNER_ID, name: "Lerende trader (papier)", businessId: "copy-trade", roles: ["markets", "trading"],
  about: "a paper-only trader that studies other traders and market signals and keeps lessons only when they hold on unseen trades (€100 paper portfolio, never real money)",
  brief: async () => {
    const kept = await db.lesson.findMany({ where: { status: "kept" }, orderBy: { n: "desc" }, take: 8 });
    return `Own kept lessons (tested on unseen paper trades):\n${kept.map((l) => `- [${l.domain}] ${l.label}: ${l.direction}, n ${l.n ?? "?"}, win ${l.winRate ?? "?"}`).join("\n") || "- none yet"}`;
  },
});

/** "portfolio": the paper portfolio's risk lessons from its own review (16 Dec), tested on paper trades, not on features. */
export type Domain = "trade" | "crypto" | "stock" | "swing" | "portfolio";

/** The closed journal entries of a domain as samples (oldest first). */
export async function domainSamples(domain: Domain): Promise<Sample[]> {
  const rows = await db.journalEntry.findMany({ where: { domain, closedAt: { not: null }, ret: { not: null } }, select: { at: true, closedAt: true, ret: true, trader: true, symbol: true, features: true } });
  return toSamples(rows);
}

/** New candidates in; a key already known keeps its own test start (its unseen period never shrinks). */
export async function proposeLessons(domain: Domain, cands: (Candidate & { label?: string })[], origin: "patroon" | "post-mortem" | "retro" | "grok" | "onderzoek" | "methode"): Promise<number> {
  let added = 0;
  for (const c of cands) {
    const found = await db.lesson.findUnique({ where: { domain_key: { domain, key: c.key } } });
    if (found) {
      if (c.why && !found.why) await db.lesson.update({ where: { id: found.id }, data: { why: c.why.slice(0, 400) } });
      continue;
    }
    await db.lesson.create({ data: { domain, key: c.key, label: c.label ?? lessonLabel(c.key), origin, direction: c.direction, why: c.why?.slice(0, 400) ?? null, testFrom: c.testFrom } });
    added++;
  }
  return added;
}

/**
 * Every lesson of the domain tested again on its unseen trades. The bar for "sure" is raised for the number of lessons
 * tested together (Bonferroni). Returns what changed: kept (new or back) and dropped.
 */
export async function testLessons(domain: Domain, samples: Sample[], now = new Date()) {
  const all = await db.lesson.findMany({ where: { domain } });
  const z = zFor(0.05 / Math.max(1, all.length));
  const kept: string[] = [];
  const dropped: string[] = [];
  for (const l of all) {
    const t = testLesson(samples, l.key, l.direction as "win" | "lose", l.testFrom, z);
    const status = !t.enough ? l.status : t.holds ? "kept" : l.status === "candidate" || l.status === "kept" ? "dropped" : l.status;
    if (status === "kept" && l.status !== "kept") kept.push(l.key);
    if (status === "dropped" && l.status === "kept") dropped.push(l.key);
    await db.lesson.update({
      where: { id: l.id },
      data: {
        status, n: t.n, winRate: t.winRate, median: t.median, mean: t.mean, baseWinRate: t.baseWinRate, baseMean: t.baseMean, trainN: t.trainN, trainMean: t.trainMean,
        periodTo: t.periodTo, verdict: t.verdict, runs: l.runs + 1, heldRuns: l.heldRuns + (t.holds ? 1 : 0), testedAt: now,
        ...(status === "kept" && l.status !== "kept" ? { keptAt: now } : {}),
        ...(status === "dropped" && l.status !== "dropped" ? { droppedAt: now } : {}),
      },
    });
  }
  // Candidates that failed and were never kept are forgotten after 30 days (the pattern search may find them again).
  await db.lesson.deleteMany({ where: { domain, status: "dropped", keptAt: null, createdAt: { lt: new Date(now.getTime() - 30 * 86_400_000) } } });
  // Overleg: what now holds (or stopped holding) is news for the colleagues.
  for (const key of kept) await shareLessonChange(LEARNER_ID, { key: `${domain}:${key}`, to: "kept", rule: `${domain}: ${lessonLabel(key)}` }, now);
  for (const key of dropped) await shareLessonChange(LEARNER_ID, { key: `${domain}:${key}`, to: "dropped", rule: `${domain}: ${lessonLabel(key)}` }, now);
  return { tested: all.length, kept, dropped, holding: await db.lesson.count({ where: { domain, status: "kept" } }) };
}

/** One run: new candidates from the pattern search on the older trades, then every lesson tested on the newer ones. */
export async function learnLessons(domain: Domain, deps: { samples?: Sample[]; now?: Date } = {}) {
  const samples = deps.samples ?? (await domainSamples(domain));
  const proposed = await proposeLessons(domain, patternCandidates(samples), "patroon");
  const r = await testLessons(domain, samples, deps.now ?? new Date());
  return { samples: samples.length, proposed, ...r };
}

/** The lessons that hold now, for the model and the dashboard. */
export const keptLessons = (domain?: Domain) => db.lesson.findMany({ where: { status: "kept", ...(domain ? { domain } : {}) }, orderBy: [{ domain: "asc" }, { n: "desc" }] });

/**
 * The portfolio's risk lessons (16 Dec) tested again on the paper trades opened since each was learned: kept while it
 * holds, dropped when it stops holding, like the other lessons. Paper only.
 */
export async function testRiskLessons(trades: RvTrade[], now = new Date()) {
  const all = await db.lesson.findMany({ where: { domain: "portfolio" } });
  const kept: string[] = [];
  const dropped: string[] = [];
  for (const l of all) {
    const t = testRiskLesson(l.key, trades, l.testFrom, now);
    const status = !t.enough ? l.status : t.holds ? "kept" : l.status === "candidate" || l.status === "kept" ? "dropped" : l.status;
    if (status === "kept" && l.status !== "kept") kept.push(l.key);
    if (status === "dropped" && l.status === "kept") dropped.push(l.key);
    await db.lesson.update({
      where: { id: l.id },
      data: {
        status, n: t.n, winRate: t.winRate, mean: t.mean, baseMean: t.baseMean, verdict: t.verdict, periodTo: trades.length ? trades.reduce((a, x) => (x.openedAt > a ? x.openedAt : a), trades[0].openedAt) : null,
        runs: l.runs + 1, heldRuns: l.heldRuns + (t.holds ? 1 : 0), testedAt: now,
        ...(status === "kept" && l.status !== "kept" ? { keptAt: now } : {}),
        ...(status === "dropped" && l.status !== "dropped" ? { droppedAt: now } : {}),
      },
    });
  }
  return { tested: all.length, kept, dropped };
}

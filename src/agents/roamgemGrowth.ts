// The RoamGem growth strategist (Jarne, 15 Dec), the first agent on the shared learning loop (lib/learningLoop.ts):
//   daily 05:23    growth_daily    RoamGem's KPIs from the numbers the Brain already reads (stats endpoint, YouTube incl.
//                                  traffic sources, Instagram/Facebook) -> scoreboard; Jarne's decisions on tests, approved
//                                  organic tests started, due tests measured; one research lens (cheap web search, only
//                                  returned URLs kept); the living strategy rewritten from evidence + our numbers
//   Mon+Thu 06:13  growth_propose  generator -> hard gates -> critic -> at most 1 test per run, 2 a week, to Jarne via
//                                  requestApproval (organic first; a paid test only with an exact budget, never started here)
//   Sun 06:33      growth_retro    lessons from measured tests (guarded), coach notes (versioned), STRATEGY.md export,
//                                  one digest line for the week
// Nothing is spent or posted by this agent. Claude spend capped per day (learn.roamgem-growth.settings, default €0.15, max €0.50).
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { db, getSetting } from "../db.js";
import { isoWeek } from "../lib/economics.js";
import { normalizeUrl } from "../lib/ideaLab.js";
import {
  LoopCapReached, type LoopAgent, type LoopDeps, advanceExperiments, assertLoopCap, currentDoc, docHistory, keepExperimenting, loopGuidance, loopView, realLoopDeps,
  recordMetrics, registerLoopAgent, registerLoopExecutor, runLoopProposals, runLoopResearch, runLoopRetro, saveDoc, scoreboardOf, seedLoopLessons,
  JSON_ROOM,
} from "../lib/learningLoop.js";
import { toDigest } from "../lib/notify.js";
import {
  ABOUT, GROWTH_AGENT, GROWTH_BUSINESS, GROWTH_HARD_LESSONS, GROWTH_KPIS, GROWTH_LENSES, SEED_EVIDENCE, SEED_STRATEGY, type SocialStatsLike, type Strategy,
  StrategySchema, type RoutifyStatsLike, type YoutubeStatsLike, cleanStrategy, growthMetrics, strategyMarkdown, topVideos,
} from "../lib/roamgemGrowth.js";
import type { AgentDefinition, TaskContext } from "./types.js";

export const GROWTH_LOOP: LoopAgent = registerLoopAgent({
  id: GROWTH_AGENT, businessId: GROWTH_BUSINESS, name: "RoamGem-groeistrateeg", about: ABOUT,
  kpis: GROWTH_KPIS, lenses: GROWTH_LENSES, hardLessons: GROWTH_HARD_LESSONS, roles: ["marketing", "growth"],
});
registerLoopExecutor();

export const STRATEGY_FILE = "docs/roamgem-growth/STRATEGY.md";
const ROOT = path.resolve(".");

/** The numbers the dashboard already has (set by the routify, YouTube and social stats tasks). */
async function sources() {
  const [app, yt, social] = await Promise.all([getSetting<RoutifyStatsLike>("routify.stats"), getSetting<YoutubeStatsLike>("youtube.stats"), getSetting<SocialStatsLike>("social.stats")]);
  return { app, yt, social };
}

/** RoamGem's own lessons from productions/LEARNINGS.md (the last part of its section), for prompts. */
export async function ownLearnings(root = ROOT, max = 2500): Promise<string> {
  const f = path.join(root, "productions/LEARNINGS.md");
  if (!existsSync(f)) return "";
  const t = await readFile(f, "utf8");
  const i = t.indexOf("## RoamGem");
  if (i < 0) return "";
  const rest = t.slice(i + 10);
  const end = rest.search(/\n## /);
  const sec = end >= 0 ? rest.slice(0, end) : rest;
  return sec.slice(-max).trim();
}

/** First run: the hard rules, the evidence found while building the agent, and the seed strategy (version 1). */
export async function seedGrowth() {
  await seedLoopLessons(GROWTH_LOOP);
  for (const e of SEED_EVIDENCE) {
    const url = normalizeUrl(e.url)!;
    await db.learnEvidence.upsert({ where: { agentId_url: { agentId: GROWTH_AGENT, url } }, create: { agentId: GROWTH_AGENT, url, claim: e.claim, numbers: e.numbers, topic: e.topic, dated: "2025-2026", source: "seed-2026-12-15" }, update: {} });
  }
  if (!(await currentDoc(GROWTH_AGENT, "strategy"))) await saveDoc(GROWTH_AGENT, "strategy", SEED_STRATEGY, "startversie uit onze cijfers (LEARNINGS) en het eerste onderzoek");
}

async function context(now: Date, yt: YoutubeStatsLike | null) {
  const board = await scoreboardOf(GROWTH_LOOP, now);
  const strat = await currentDoc<Strategy>(GROWTH_AGENT, "strategy");
  return [
    `Our numbers (scoreboard, last 7 days vs 7 before):\n${board.map((k) => `- ${k.label}: ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}${k.changePct != null ? ` (${k.changePct}%)` : ""}`).join("\n")}`,
    `Top RoamGem videos:\n${topVideos(yt).map((l) => `- ${l}`).join("\n") || "- none"}`,
    `Our own learnings (LEARNINGS.md):\n${(await ownLearnings()).slice(-1800) || "-"}`,
    strat ? `Current strategy (v${strat.version}): ${strat.body.summary}` : "",
    await (await import("../moneyChain.js")).topicBlock(GROWTH_BUSINESS, now),
  ].filter(Boolean).join("\n\n");
}

/** The daily step. Safe to re-run: metrics are one per KPI per day, evidence one per URL, the strategy a new version. */
export async function runGrowthDaily(o: { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  await seedGrowth();
  const { app, yt, social } = await sources();
  const metrics = growthMetrics(app, yt, social);
  const recorded = await recordMetrics(GROWTH_AGENT, metrics, { now, source: "routify.stats, youtube.stats, social.stats" });
  const tests = await advanceExperiments(GROWTH_AGENT, now);
  // Experiment without asking (Jarne, 22 Dec): always one test running, designed from its own numbers.
  const experiment = await keepExperimenting(GROWTH_LOOP, { now, deps, context: await context(now, yt), log: o.log, taskId: o.taskId });
  const research = await runLoopResearch(GROWTH_LOOP, { now, deps, log: o.log, taskId: o.taskId });
  let strategyVersion: number | null = null;
  try {
    await assertLoopCap(GROWTH_AGENT, "de strategie", now, deps);
    const prev = await currentDoc<Strategy>(GROWTH_AGENT, "strategy");
    const bank = await db.learnEvidence.findMany({ where: { agentId: GROWTH_AGENT }, orderBy: { createdAt: "desc" }, take: 40 });
    const guide = await loopGuidance(GROWTH_AGENT);
    const tested = await db.learnExperiment.findMany({ where: { agentId: GROWTH_AGENT, status: { in: ["running", "kept", "dropped"] } }, orderBy: { updatedAt: "desc" }, take: 10 });
    const next = await deps.json({ agentId: GROWTH_AGENT, businessId: GROWTH_BUSINESS, purpose: `${GROWTH_AGENT}_strategy`, model: config.models.cheap, effort: "low", schema: StrategySchema, maxTokens: JSON_ROOM.strategy,
      system: `You are RoamGem's growth strategist. ${ABOUT}\nUpdate the living strategy from the evidence and OUR numbers (our numbers beat benchmarks). Never invent numbers; ` +
        `expected results as honest ranges with the source or "own data". Organic first; paid only as a measured test. Write in Dutch.\n\n${guide.generator}`,
      prompt: `${await context(now, yt)}\n\nTests:\n${tested.map((t) => `- [${t.status}] ${t.title}: ${t.metric} ${t.baseline ?? "?"} -> ${t.result ?? "?"}`).join("\n") || "- none yet"}\n\n` +
        `Evidence bank:\n${bank.map((b) => `- ${b.claim}${b.numbers ? ` [${b.numbers}]` : ""} ${b.url}`).join("\n")}\n\nPrevious strategy (JSON):\n${JSON.stringify(prev?.body ?? SEED_STRATEGY).slice(0, 6000)}\n\n` +
        "Return the full updated strategy: summary, audiences, positioning, channels (sharePct adds to 100, kpi = one scoreboard key), budgets for exactly eurPerDay 0, 5 and 20 " +
        "(plan, expected with numbers and source, measure), creative angles, a 2-week testPlan, openQuestions, sources (URLs from the evidence bank only). Change only what the new evidence or numbers justify." });
    const clean = cleanStrategy(next, { bankUrls: new Set(bank.map((b) => b.url)), prev: prev?.body ?? null });
    strategyVersion = await saveDoc(GROWTH_AGENT, "strategy", clean, `dagelijks: ${research.added} nieuw bewijs, ${recorded} KPI's`);
  } catch (err) {
    if (!(err instanceof LoopCapReached)) throw err;
    await o.log?.warn(`RoamGem-groei: strategie niet bijgewerkt, ${err.message}`, undefined, o.taskId);
  }
  const result = { recorded, tests, experiment, research: { lens: research.lens.slice(0, 80), added: research.added }, strategyVersion };
  await o.log?.info(`RoamGem-groei: ${recorded} KPI's, ${research.added} nieuw bewijs, tests ${JSON.stringify(tests)}${strategyVersion ? `, strategie v${strategyVersion}` : ""}`, result, o.taskId);
  return result;
}

/** Monday and Thursday: at most one test proposal per run, two a week, to Jarne with its evidence. */
export async function runGrowthPropose(o: { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  await seedGrowth();
  const { yt } = await sources();
  return runLoopProposals(GROWTH_LOOP, { now, deps: o.deps, context: await context(now, yt), log: o.log, taskId: o.taskId });
}

/** Writes the current strategy to docs/roamgem-growth/STRATEGY.md (a local file; nothing leaves the server). */
export async function exportStrategy(root = ROOT) {
  const s = await currentDoc<Strategy>(GROWTH_AGENT, "strategy");
  if (!s) return null;
  const ev = await db.learnEvidence.findMany({ where: { agentId: GROWTH_AGENT }, orderBy: { createdAt: "desc" }, take: 15, select: { url: true, claim: true, numbers: true } });
  const file = path.join(root, STRATEGY_FILE);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, strategyMarkdown(s.body, { version: s.version, at: s.at.toISOString(), reason: s.reason, evidence: ev }));
  return { file, version: s.version };
}

/** Sunday: the retro, the export and one line in the digest. */
export async function runGrowthRetro(o: { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string; root?: string } = {}) {
  const now = o.now ?? new Date();
  await seedGrowth();
  const { yt } = await sources();
  const r = await runLoopRetro(GROWTH_LOOP, { now, deps: o.deps, context: await context(now, yt), log: o.log, taskId: o.taskId });
  const exp = await exportStrategy(o.root ?? ROOT);
  const board = await scoreboardOf(GROWTH_LOOP, now);
  const pick = (k: string) => board.find((b) => b.key === k);
  const yv = pick("yt_views_day");
  const users = pick("users_new_7d");
  const running = await db.learnExperiment.count({ where: { agentId: GROWTH_AGENT, status: "running" } });
  const evidence = await db.learnEvidence.count({ where: { agentId: GROWTH_AGENT, createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } } });
  const line = `RoamGem-groei: YouTube ${yv?.last7 != null ? Math.round(yv.last7) : "?"} views/dag${yv?.changePct != null ? ` (${yv.changePct > 0 ? "+" : ""}${yv.changePct}%)` : ""}, ` +
    `${users?.latest ?? "?"} nieuwe gebruikers; ${running} test(s) lopen, ${evidence} nieuw bewijs; strategie v${exp?.version ?? "?"}${r.accepted.length ? `; nieuwe les: ${r.accepted.join(", ")}` : ""}`;
  await toDigest("roamgem", line, { kind: "roamgem_growth", key: `rg-growth-${isoWeek(now)}`, now });
  await o.log?.info(line, { ...r, export: exp }, o.taskId);
  return { ...r, exported: exp?.version ?? null };
}

/** The dashboard: the loop's block plus the strategy and its versions. */
export async function growthView(now = new Date()) {
  await seedGrowth();
  const [loop, strategy, history] = await Promise.all([loopView(GROWTH_LOOP, now), currentDoc<Strategy>(GROWTH_AGENT, "strategy"), docHistory(GROWTH_AGENT, "strategy")]);
  return { ...loop, strategy: strategy ? { version: strategy.version, at: strategy.at, reason: strategy.reason, body: strategy.body, history } : null, strategyFile: STRATEGY_FILE };
}

export const roamgemGrowthAgent: AgentDefinition = {
  id: GROWTH_AGENT,
  name: "RoamGem-groeistrateeg",
  phase: 5,
  businessId: GROWTH_BUSINESS,
  description:
    "Zoekt elke dag nieuw bewijs over hoe reis-apps groeien (Roadtrippers, Wanderlog, Polarsteps, Komoot; Shorts, Reels, TikTok, Pinterest, Reddit, SEO, partners; advertentieprijzen met bronnen), " +
    "legt het naast de cijfers van RoamGem (gebruikers, trips, YouTube-views en -bronnen, Instagram) en houdt een levende strategie bij met budgetscenario's (€0, €5, €20 per dag). " +
    "Stelt hoogstens 2 tests per week voor; betaalde tests alleen als voorstel met exact budget dat jij goedkeurt en zelf aanzet. Geeft niets uit en post niets. Max €0,15 per dag.",
  // Not "claude": without a key the model steps are skipped (metrics still count), so RoamGem itself never shows a problem.
  dependsOn: ["database"],
  handlers: {
    growth_daily: (_p, ctx) => runGrowthDaily({ log: ctx.log, taskId: ctx.taskId }),
    growth_propose: (_p, ctx) => runGrowthPropose({ log: ctx.log, taskId: ctx.taskId }),
    growth_retro: (_p, ctx) => runGrowthRetro({ log: ctx.log, taskId: ctx.taskId }),
  },
  taskInfo: {
    growth_daily: "Elke dag om 05:23: KPI's van RoamGem, tests bijwerken, één onderzoeksvraag met bronnen, strategie bijwerken",
    growth_propose: "Maandag en donderdag om 06:13: hoogstens één testvoorstel (criticus eerst), max 2 per week, naar jou ter goedkeuring",
    growth_retro: "Elke zondag om 06:33: lessen uit gemeten tests, richtlijnen bijwerken, STRATEGY.md exporteren, één regel in het overzicht",
  },
  chatTasks: [],
  maxAttempts: { growth_daily: 1, growth_propose: 1, growth_retro: 2 },
};

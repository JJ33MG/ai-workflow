// The YouTube coaches (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 1): one learning agent per
// channel (What If, The Sticks, RoamGem YouTube) on the shared learning loop (lib/learningLoop.ts), like roamgem-growth:
//   coach_daily    KPIs of its own channel from youtube.stats (no new YouTube calls) -> scoreboard; Jarne's decisions on
//                  tests, approved tests measured; one research lens (cheap web search, only returned URLs kept); the paper
//                  study on its own videos (title, length, upload time; no model) as a versioned doc when it changed
//   coach_propose  Tue+Fri: generator -> hard gates -> critic -> at most 1 test per run, 2 a week, framed as the choice for
//                  the next videos (title, first frame, length, topic, upload time), to Jarne via requestApproval
//   coach_retro    Sun: the paper study's clear winners become lesson signals (only with 2+ new videos that week), the
//                  loop's retro (guarded taste lessons, coach notes), one digest line
// It never uploads or posts: a test video goes through the video check and the autonomy toggle or Jarne's Approve like any
// video. Claude spend capped per coach per day (learn.<id>.settings, default €0.15, max €0.50).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { db, getSetting } from "../db.js";
import { isoWeek } from "../lib/economics.js";
import {
  type LoopAgent, type LoopDeps, advanceExperiments, currentDoc, keepExperimenting, learnSignals, loopView, recordMetrics, registerLoopAgent, registerLoopExecutor,
  runLoopProposals, runLoopResearch, runLoopRetro, saveDoc, scoreboardOf, seedLoopLessons,
} from "../lib/learningLoop.js";
import { toDigest } from "../lib/notify.js";
import { type PaperStudy, findingSignals, sameStudy } from "../lib/paperStudy.js";
import { videoLibrary } from "../lib/videoPosts.js";
import { STATS_KEY } from "../lib/youtubeStats.js";
import { ROTATION_KEY, ROTATION_ON } from "../lib/whatifOptimiser.js";
import { leversFor } from "../lib/experiments.js";
import {
  COACH_CHANNELS, type CoachChannel, YT_HARD_LESSONS, type YtStatsLike, kpisFor, channelOf, learningsSection, videoLines, waitingVideos, ytMetrics, ytStudy,
} from "../lib/youtubeCoach.js";
import { COACH_NICHE, coachOutlierLines } from "../lib/ytOutliers.js";
import type { AgentDefinition, TaskContext } from "./types.js";
import { outlierStudy, scoreProposals } from "./ytOutliers.js";

export const COACH_LOOPS: Record<string, LoopAgent> = Object.fromEntries(COACH_CHANNELS.map((c) => [c.slug, registerLoopAgent({
  id: c.agentId, businessId: c.businessId, name: c.name, about: c.about, kpis: kpisFor(c.slug), lenses: c.lenses, hardLessons: [...YT_HARD_LESSONS, ...c.hardLessons], roles: ["youtube", "video"],
})]));
registerLoopExecutor();

const ROOT = path.resolve(".");
type Opts = { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string; root?: string };

async function ownLearnings(c: CoachChannel, root = ROOT): Promise<string> {
  try { return learningsSection(await readFile(path.join(root, "productions/LEARNINGS.md"), "utf8"), c.heading, 1800); } catch { return ""; }
}

/** The prompt context: scoreboard, best and worst videos, the paper study, ready videos and our own learnings. */
async function context(c: CoachChannel, now: Date, root?: string) {
  const ch = channelOf(await getSetting<YtStatsLike>(STATS_KEY), c);
  const board = await scoreboardOf(COACH_LOOPS[c.slug], now);
  const lines = videoLines(ch, now);
  const study = ytStudy(ch, now, config.timezone);
  const ready = waitingVideos(await videoLibrary(), c);
  // 16 Dec: the niche's outliers at other channels (agents/ytOutliers.ts), as hypotheses next to our own numbers.
  const outliers = coachOutlierLines((await outlierStudy())?.body.niches?.[COACH_NICHE[c.slug]]);
  return [
    `Our numbers (last 7 days vs 7 before):\n${board.map((k) => `- ${k.label}: ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}${k.changePct != null ? ` (${k.changePct}%)` : ""}`).join("\n")}`,
    `Best videos:\n${lines.top.map((l) => `- ${l}`).join("\n") || "- none"}`,
    `Weakest videos (3+ days old):\n${lines.bottom.map((l) => `- ${l}`).join("\n") || "- none"}`,
    `Paper study on our own videos (${study.sample}):\n${study.findings.map((f) => `- ${f.question} ${f.a} ${f.valueA ?? "?"} vs ${f.b} ${f.valueB ?? "?"} (n ${f.nA}/${f.nB}): ${f.why}`).join("\n")}`,
    `Ready in the library, not online yet (candidates for the next uploads):\n${ready.map((t) => `- ${t}`).join("\n") || "- none"}`,
    ...(outliers ? [outliers] : []),
    // 29 Dec: the same topic list as the SEO strategist (a cost page people search for gets a Short, and the other way round).
    ...[await (await import("../moneyChain.js")).topicBlock(c.businessId, now)].filter(Boolean),
    ...(c.slug === "whatif" ? [await (await import("./whatifOptimiser.js")).optimiserLines()].filter(Boolean) : []),
    `Our own learnings (LEARNINGS.md):\n${(await ownLearnings(c, root)) || "-"}`,
    "Every experiment is a concrete choice for the next 3-7 videos of this channel (title style, first second/thumbnail, length, topic, upload time). " +
      "It never uploads or posts by itself: videos still go through the video check and the autonomy toggle or Jarne's Approve.",
  ].join("\n\n");
}

/** The daily step. Safe to re-run: metrics one per KPI per day, evidence one per URL, a study version only when it changed. */
export async function runCoachDaily(c: CoachChannel, o: Opts = {}) {
  const now = o.now ?? new Date();
  const loop = COACH_LOOPS[c.slug];
  await seedLoopLessons(loop);
  const ch = channelOf(await getSetting<YtStatsLike>(STATS_KEY), c);
  const recorded = await recordMetrics(loop.id, ytMetrics(ch, now), { now, source: STATS_KEY });
  const tests = await advanceExperiments(loop.id, now);
  // Experiment without asking (Jarne, 22 Dec): always one test running, designed from its own numbers.
  // What If (22 Dec): the optimiser's upload-time rotation is its own running test; the coach keeps one more test of
  // its own on the other levers (never a second upload-hour test next to the rotation).
  const rotating = c.slug === "whatif" && ROTATION_ON && Boolean(await getSetting(ROTATION_KEY));
  const experiment = await keepExperimenting(loop, { now, deps: o.deps, context: await context(c, now, o.root), log: o.log, taskId: o.taskId,
    ...(rotating ? { keep: 2 } : {}),
    // What If never tests an upload hour itself (Jarne, 25 Dec: its two fixed hours stay).
    ...(c.slug === "whatif" ? { levers: leversFor(loop.id).filter((l) => l !== "upload_hour") } : {}) });
  const research = await runLoopResearch(loop, { now, deps: o.deps, log: o.log, taskId: o.taskId });
  const study = ytStudy(ch, now, config.timezone);
  const prev = await currentDoc<PaperStudy>(loop.id, "study");
  const studyVersion = sameStudy(prev?.body, study) ? null : await saveDoc(loop.id, "study", study, `papierstudie: ${study.sample}`);
  const result = { recorded, tests, experiment, research: { lens: research.lens.slice(0, 80), added: research.added }, studyVersion, channel: ch?.title ?? null };
  await o.log?.info(`${c.name}: ${recorded} KPI's${ch ? "" : " (kanaal niet in de YouTube-cijfers)"}, ${research.added} nieuw bewijs, tests ${JSON.stringify(tests)}${studyVersion ? `, papierstudie v${studyVersion}` : ""}`, result, o.taskId);
  return result;
}

/** Tuesday and Friday: at most one test proposal per run, two a week, to Jarne with its evidence. */
export async function runCoachPropose(c: CoachChannel, o: Opts = {}) {
  const now = o.now ?? new Date();
  const r = await runLoopProposals(COACH_LOOPS[c.slug], { now, deps: o.deps, context: await context(c, now, o.root), log: o.log, taskId: o.taskId });
  // 16 Dec: each new proposal gets 5 hooks and 10 titles scored against the niche's outliers and our learnings.
  const made = r.proposed.length
    ? await db.learnExperiment.findMany({ where: { agentId: COACH_LOOPS[c.slug].id, proposedAt: now, title: { in: r.proposed.map((t) => t.slice(0, 160)) } }, select: { id: true, title: true, action: true } })
    : [];
  const hooks = await scoreProposals(c.slug, made, { now, deps: o.deps, root: o.root, log: o.log, taskId: o.taskId });
  return { ...r, hooks };
}

/** Sunday: paper-study lessons (only with new videos this week), the loop's retro and one digest line. */
export async function runCoachRetro(c: CoachChannel, o: Opts = {}) {
  const now = o.now ?? new Date();
  const loop = COACH_LOOPS[c.slug];
  await seedLoopLessons(loop);
  const ch = channelOf(await getSetting<YtStatsLike>(STATS_KEY), c);
  const fresh = (ch?.list ?? []).filter((v) => v.publishedAt && now.getTime() - Date.parse(v.publishedAt) <= 7 * 86_400_000 && (!v.privacy || v.privacy === "public")).length;
  // Without new videos the study holds the same rows as last week: no second vote from the same data.
  const signals = fresh >= 2 ? findingSignals(ytStudy(ch, now, config.timezone).findings, `week ${isoWeek(now)}`) : [];
  const paper = await learnSignals(loop.id, signals, "paper", now);
  const r = await runLoopRetro(loop, { now, deps: o.deps, context: await context(c, now, o.root), log: o.log, taskId: o.taskId });
  const board = await scoreboardOf(loop, now);
  const pick = (k: string) => board.find((b) => b.key === k);
  const v = pick("views_day"), subs = pick("subscribers");
  const running = await db.learnExperiment.count({ where: { agentId: loop.id, status: "running" } });
  const kept = paper.filter((x) => x.to === "kept").map((x) => x.key);
  const line = `${c.name}: ${v?.last7 != null ? Math.round(v.last7) : "?"} views/dag${v?.changePct != null ? ` (${v.changePct > 0 ? "+" : ""}${v.changePct}%)` : ""}, ` +
    `${subs?.latest ?? "?"} abonnees; ${running} test(s) lopen${kept.length || r.accepted.length ? `; nieuwe les: ${[...kept, ...r.accepted].join(", ")}` : ""}`;
  await toDigest("video", line, { kind: "yt_coach", key: `${loop.id}-${isoWeek(now)}`, now });
  await o.log?.info(line, { ...r, paper, fresh }, o.taskId);
  return { ...r, paper, fresh };
}

export const coachView = (c: CoachChannel, now = new Date()) => loopView(COACH_LOOPS[c.slug], now);

function coachAgent(c: CoachChannel): AgentDefinition {
  return {
    id: c.agentId,
    name: c.name,
    phase: 5,
    businessId: c.businessId,
    description:
      `Leert elke dag uit de eigen YouTube-cijfers van het kanaal (views, % bekeken, kijkduur, Shorts-feed, abonnees) en een papierstudie op de eigen video's ` +
      "(vraagtitels, titellengte, videolengte, uploaduur), zoekt bewijs met bronnen en stelt hoogstens 2 tests per week voor als keuze voor de volgende video's. " +
      "Uploadt en post nooit zelf; geeft niets uit. Max €0,15 per dag.",
    dependsOn: ["database"],
    handlers: {
      coach_daily: (_p, ctx) => runCoachDaily(c, { log: ctx.log, taskId: ctx.taskId }),
      coach_propose: (_p, ctx) => runCoachPropose(c, { log: ctx.log, taskId: ctx.taskId }),
      coach_retro: (_p, ctx) => runCoachRetro(c, { log: ctx.log, taskId: ctx.taskId }),
      ...(c.slug === "whatif" ? { whatif_optimiser: async (_p: Record<string, unknown>, ctx: TaskContext) => (await import("./whatifOptimiser.js")).runWhatifOptimiser({ log: ctx.log, taskId: ctx.taskId }) } : {}),
    },
    taskInfo: {
      coach_daily: "Elke nacht: KPI's van het kanaal, tests bijwerken, één onderzoeksvraag met bronnen, papierstudie op de eigen video's",
      coach_propose: "Dinsdag en vrijdag 's nachts: hoogstens één testvoorstel voor de volgende video's (criticus eerst), max 2 per week, naar jou ter goedkeuring",
      coach_retro: "Elke zondagnacht: lessen uit de papierstudie en gemeten tests, richtlijnen bijwerken, één regel in het overzicht",
      ...(c.slug === "whatif" ? { whatif_optimiser: "Elk uur na de YouTube-cijfers: views na 1/6/24/48 u per Short, kijkcijfers per land, uploaduur-rotatie en de winnaars per factor (alleen lezen)" } : {}),
    },
    chatTasks: [],
    maxAttempts: { coach_daily: 1, coach_propose: 1, coach_retro: 2, ...(c.slug === "whatif" ? { whatif_optimiser: 1 } : {}) },
    learningOnly: true,
  };
}

export const youtubeCoachAgents: AgentDefinition[] = COACH_CHANNELS.map(coachAgent);

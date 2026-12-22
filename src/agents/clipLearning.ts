// Clipping learns (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 2) on the shared loop
// (lib/learningLoop.ts), under the clipping agent itself (its handlers learn_*), like Crash Explainer:
//   learn_daily    KPIs from what the clipping agent stores (clipping.posted, the video library, youtube.stats for clipzss,
//                  social.stats for its reels; no new calls) -> scoreboard; Jarne's decisions on tests, due tests measured;
//                  one research lens (cheap web search, only returned URLs kept); the paper study on our own clips (hook,
//                  length, podcast vs gameplay, live moment, platform; per campaign and opening type) as a doc
//   learn_propose  Tue+Fri: generator -> hard gates -> critic -> at most 1 test per run, 2 a week, framed as what to cut
//                  next (campaign mix, opening type, length, hook, which of the posting moments), to Jarne
//   learn_retro    Sun: the study's clear winners and campaign/opening lessons (only with 2+ clips gone live that week),
//                  the loop's retro, one digest line
// It never makes, posts, publishes or submits a clip and never changes the clips per day. Its daily cap counts only its
// own calls (ownCostsOnly), not the clip picking.
import { db, getSetting } from "../db.js";
import { config } from "../config.js";
import { isoWeek } from "../lib/economics.js";
import { CLIP_ABOUT, CLIP_AGENT, CLIP_HARD_LESSONS, CLIP_KPIS, CLIP_LENSES, type IgPostLike, clipGroupSignals, clipLines, clipMetrics, clipRows, clipStudy, freshClips } from "../lib/clipLearning.js";
import { loadCampaigns, loadPosted } from "../lib/clipping.js";
import {
  type LoopAgent, type LoopDeps, advanceExperiments, currentDoc, keepExperimenting, learnSignals, recordMetrics, registerLoopAgent, registerLoopExecutor,
  runLoopProposals, runLoopResearch, runLoopRetro, saveDoc, scoreboardOf, seedLoopLessons,
} from "../lib/learningLoop.js";
import { toDigest } from "../lib/notify.js";
import { type PaperStudy, findingSignals, sameStudy } from "../lib/paperStudy.js";
import { SOCIAL_KEY } from "../lib/socialStats.js";
import { videoLibrary } from "../lib/videoPosts.js";
import { type YtStatsLike, channelOf } from "../lib/youtubeCoach.js";
import { STATS_KEY } from "../lib/youtubeStats.js";
import type { TaskContext } from "./types.js";

export const CLIP_LOOP: LoopAgent = registerLoopAgent({
  id: CLIP_AGENT, businessId: "clipping", name: "Clipping (clipzss)", about: CLIP_ABOUT, kpis: CLIP_KPIS, lenses: CLIP_LENSES, hardLessons: CLIP_HARD_LESSONS, ownCostsOnly: true, roles: ["video", "clips"],
});
registerLoopExecutor();

type Opts = { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string };
interface SocialLike { pages?: { business?: string; instagram?: { posts?: IgPostLike[] } | null }[] }

/** Our own clips and their numbers, read only. */
async function load() {
  const [posted, campaigns, library, yt, social] = await Promise.all([loadPosted(), loadCampaigns(), videoLibrary(), getSetting<YtStatsLike>(STATS_KEY), getSetting<SocialLike>(SOCIAL_KEY)]);
  const ch = channelOf(yt, { channelKeys: ["clipping"], titleRe: /clip/i });
  const ig = social?.pages?.find((p) => p.business === "clipping")?.instagram?.posts ?? [];
  return { rows: clipRows(posted, campaigns, library.filter((v) => v.business === "clipping"), ch, ig, config.timezone), campaigns };
}

async function context(now: Date) {
  const { rows, campaigns } = await load();
  const board = await scoreboardOf(CLIP_LOOP, now);
  const study = clipStudy(rows, now);
  const lines = clipLines(rows, now);
  const active = campaigns.filter((c) => c.active);
  return [
    `Our numbers (last 7 days vs 7 before):\n${board.map((k) => `- ${k.label}: ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}${k.changePct != null ? ` (${k.changePct}%)` : ""}`).join("\n")}`,
    `Paper study (${study.sample}):\n${study.findings.map((f) => `- ${f.question} ${f.a} ${f.valueA ?? "?"} vs ${f.b} ${f.valueB ?? "?"} (n ${f.nA}/${f.nB}): ${f.why}`).join("\n")}`,
    ...study.groups.map((g) => `${g.title} (${g.columns.join(" | ")}):\n${g.rows.map((r) => `- ${r.join(" | ")}`).join("\n") || "- none"}`),
    `Best clips:\n${lines.top.map((l) => `- ${l}`).join("\n") || "- none"}`,
    `Weakest clips:\n${lines.bottom.map((l) => `- ${l}`).join("\n") || "- none"}`,
    `Active campaigns:\n${active.map((c) => `- ${c.name} (${c.kind}, ${c.minSec}-${c.maxSec} s; types: ${c.types.map((t) => t.name).join(", ") || "-"})`).join("\n") || "- none"}`,
    "Fixed by Jarne (never part of a test): the number of clips per day, the 3 Instagram moments (12:50, 17:50, 20:50 Prague), the campaign rules, never the same moment twice. " +
      "Tests are about what to cut next: which campaign gets the next clips, which opening type and hook, which length inside the campaign's limits, podcast vs gameplay moments, " +
      "and which of the existing moments a reel goes out. The agent never makes, posts, publishes or submits; Jarne does.",
  ].join("\n\n");
}

/** The daily step. Safe to re-run: metrics one per KPI per day, evidence one per URL, a study version only when it changed. */
export async function runClipLearnDaily(o: Opts = {}) {
  const now = o.now ?? new Date();
  await seedLoopLessons(CLIP_LOOP);
  const { rows } = await load();
  const recorded = await recordMetrics(CLIP_LOOP.id, clipMetrics(rows, now), { now, source: "clipping.posted, youtube.stats, social.stats" });
  const tests = await advanceExperiments(CLIP_LOOP.id, now);
  // Experiment without asking (Jarne, 22 Dec): always one test running, designed from its own numbers.
  const experiment = await keepExperimenting(CLIP_LOOP, { now, deps: o.deps, context: await context(now), log: o.log, taskId: o.taskId });
  const research = await runLoopResearch(CLIP_LOOP, { now, deps: o.deps, log: o.log, taskId: o.taskId });
  const study = clipStudy(rows, now);
  const prev = await currentDoc<PaperStudy>(CLIP_LOOP.id, "study");
  const studyVersion = sameStudy(prev?.body, study) ? null : await saveDoc(CLIP_LOOP.id, "study", study, `papierstudie: ${study.sample}`);
  const result = { recorded, tests, experiment, research: { lens: research.lens.slice(0, 80), added: research.added }, studyVersion, clips: rows.length };
  await o.log?.info(`Clipping leert: ${recorded} KPI's, ${research.added} nieuw bewijs, tests ${JSON.stringify(tests)}${studyVersion ? `, papierstudie v${studyVersion}` : ""}`, result, o.taskId);
  return result;
}

/** Tuesday and Friday: at most one test proposal per run, two a week, to Jarne with its evidence. */
export async function runClipLearnPropose(o: Opts = {}) {
  const now = o.now ?? new Date();
  return runLoopProposals(CLIP_LOOP, { now, deps: o.deps, context: await context(now), log: o.log, taskId: o.taskId });
}

/** Sunday: lessons from the study and per campaign/opening (only with 2+ clips gone live this week), the retro, one digest line. */
export async function runClipLearnRetro(o: Opts = {}) {
  const now = o.now ?? new Date();
  await seedLoopLessons(CLIP_LOOP);
  const { rows } = await load();
  const fresh = freshClips(rows, now);
  const week = `week ${isoWeek(now)}`;
  // Without new live clips the study holds last week's rows: no second vote from the same data.
  const signals = fresh >= 2 ? [...findingSignals(clipStudy(rows, now).findings, week), ...clipGroupSignals(rows, now, week)] : [];
  const paper = await learnSignals(CLIP_LOOP.id, signals, "paper", now);
  const r = await runLoopRetro(CLIP_LOOP, { now, deps: o.deps, context: await context(now), log: o.log, taskId: o.taskId });
  const m = clipMetrics(rows, now);
  const running = await db.learnExperiment.count({ where: { agentId: CLIP_LOOP.id, status: "running" } });
  const kept = paper.filter((x) => x.to === "kept").map((x) => x.key);
  const line = `Clipping leert: ${m.clips_7d ?? 0} clips (7 d), ${m.live_pct_14d ?? "?"}% live, mediaan ${m.views_median_30d ?? "?"} views per clip; ` +
    `${running} test(s) lopen${kept.length || r.accepted.length ? `; nieuwe les: ${[...kept, ...r.accepted].join(", ")}` : ""}`;
  await toDigest("clipzss", line, { kind: "clip_learning", key: `clip-learn-${isoWeek(now)}`, now });
  await o.log?.info(line, { ...r, paper, fresh }, o.taskId);
  return { ...r, paper, fresh };
}

// RoamGem reports in: every 10 minutes and when Jarne looks (23 Dec; hourly since 21 Dec, once a day before) the Brain reads the app's numbers so the dashboard and the
// morning briefing show users, trips, Plus members and affiliate clicks next to the shops.
import { z } from "zod";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { runPrizeRound } from "./routifyPrize.js";
import { askJson, askResearch } from "../lib/claude.js";
import { askGrok, isGrokConfigured } from "../lib/grok.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { toDigest, urgent } from "../lib/notify.js";
import { syncCustomers } from "../customers.js";
import { enqueueOnce } from "../lib/tasks.js";
import { PLAYBOOK_KEY, PlaybookSchema, VideoPlanSchema, formatVideoPlan, launchPhase, type Playbook } from "../lib/routifyVideos.js";
import { fetchRoutifyStats, isRoutifyConfigured, routifyLine, type RoutifyConfig, type RoutifyStats } from "../integrations/routify.js";
import { runAdsWatch } from "./roamgemAds.js";
import { runPlannerWatch } from "./plannerWatch.js";
import { addMissingAds, onlyTheseAds, pauseAdsTest, retryPendingPause, startAdsTest, updateAdLinks, verifyAdsLive } from "./roamgemAdsManager.js";
import { buildRetargeting } from "./roamgemRetarget.js";
import type { AgentDefinition, TaskContext } from "./types.js";

export const ROUTIFY_STATS_KEY = "routify.stats";

export async function syncRoutifyStats({ log }: Pick<TaskContext, "log">, c: RoutifyConfig = config.routify, fetchImpl: typeof fetch = fetch) {
  // Not set up yet: nothing to read, and not a failure for the Debug Agent to chase.
  if (!isRoutifyConfigured(c)) return { skipped: "RoamGem is niet ingesteld" };
  const stats = await fetchRoutifyStats(c, fetchImpl);
  const before = await getSetting<RoutifyStats>(ROUTIFY_STATS_KEY);
  await setSetting(ROUTIFY_STATS_KEY, stats);
  // 24 Dec: the planner/credit watch looks at the fresh `planner` block right away (no wait for its 5-minute round).
  await enqueueOnce("routify", "customers", {}, { maxAttempts: 3 }).catch(() => undefined);
  await enqueueOnce("routify", "planner_watch", {}, { maxAttempts: 2 }).catch(() => undefined);
  // hourly since 21 Dec: log only when the line changed (the briefing reads the log)
  if (!before || routifyLine(before) !== routifyLine(stats)) await log.info(routifyLine(stats));
  return stats;
}

const ABOUT =
  "RoamGem is a road-trip planner for Europe (car, electric car, campervan, caravan). It plans the route in seconds, shows real costs per day " +
  "(fuel, tolls, vignettes, low-emission zones), places to sleep, and 'gems' on the way that are checked on Google (real place, rating, photo), " +
  "plus experiences for families, couples and friends. Core message: AI suggests, RoamGem checks. Free plan, Plus (EUR 9/month or 59/year), Trip pass (EUR 4.99). " +
  "Soft launch mid-December 2026. Accounts are in RoamGem's name, never the founder's.";

/** Once a week: what goes viral now on TikTok, Reels and Shorts for travel and apps (Grok on X, Claude on the web). */
async function viralResearch({ log, taskId }: TaskContext) {
  let xNotes = "";
  if (isGrokConfigured()) {
    try {
      const g = await askGrok({
        agentId: "routify",
        purpose: "routify_viral_x",
        xDays: 7,
        system: "You scan X for a small app's marketing. Report concrete examples, numbers and dates. Be brief.",
        prompt:
          "Which short videos about road trips, travel planning, vanlife, travel hacks and travel apps went viral this week? " +
          "Give the formats, hooks (first seconds), lengths, sounds and what made them spread. Also what travel-app launch teasers worked.",
      });
      xNotes = g.text;
    } catch (err) {
      await log.warn(`Grok niet gelukt, verder zonder X: ${(err as Error).message.slice(0, 200)}`, undefined, taskId);
    }
  }
  const web = await askResearch({
    agentId: "routify",
    purpose: "routify_viral_web",
    effort: "low",
    maxSearches: 4,
    system: "You research short-form video marketing (TikTok, Instagram Reels, YouTube Shorts). Prefer sources from the last 3 months.",
    prompt: `${ABOUT}\n\n${xNotes ? `What Grok found on X this week:\n${xNotes}\n\n` : ""}Research what makes travel, road-trip and app videos go viral right now: formats, hooks, length, captions, posting times, trends, and what app launch teasers did well.`,
  });
  const playbook = await askJson({
    agentId: "routify",
    purpose: "routify_playbook",
    effort: "medium",
    schema: PlaybookSchema,
    system: `You are the head of short-video marketing for RoamGem. ${ABOUT} Turn research into a practical playbook in English. No fake reviews, fake accounts, bots or misleading claims.`,
    prompt: `Research notes:\n${web.text}\n\n${xNotes ? `X notes:\n${xNotes}` : ""}\n\nWrite the playbook: 5-8 formats that fit RoamGem (with why, a real example and how RoamGem does it), 10 hooks, do's, don'ts, best posting times (Europe), current trends.`,
  });
  await setSetting(PLAYBOOK_KEY, { ...playbook, at: new Date().toISOString() });
  await toDigest("roamgem", `Viral-playbook bijgewerkt (${playbook.formats.length} formats) → RoamGem`, { kind: "viral_research", key: "routify-playbook" });
  await log.info(`Viral-playbook: ${playbook.formats.length} formats, ${playbook.hooks.length} hooks`, undefined, taskId);
  return { formats: playbook.formats.length };
}

/** Three video plans in the playbook's formats; each waits for Jarne's approval before anything is made. */
async function videoPlans({ log, taskId }: TaskContext, count = 3) {
  const playbook = await getSetting<Playbook>(PLAYBOOK_KEY);
  const phase = launchPhase();
  const { plans } = await askJson({
    agentId: "routify",
    purpose: "routify_video_plans",
    effort: "medium",
    schema: z.object({ plans: z.array(VideoPlanSchema) }),
    system:
      `You are RoamGem's short-video director. ${ABOUT} Plan vertical videos (9:16, 12-30 s) that look premium: clean motion, ` +
      "screen recordings of the real app (the globe that draws the route, the day blocks, costs, checked gems), real places and real numbers, " +
      "bold short on-screen text, no talking head needed. Every claim must be true. Hook in the first 1-2 seconds. English on screen. " +
      "Every video has sound: name a fitting royalty-free track (mood and tempo) or a trending in-app sound in 'sound'; never silent. " +
      "Show the community too: travellers share their own gems and photos, and the gems people love rise for everyone.",
    prompt:
      (playbook ? `This week's playbook:\n${JSON.stringify(playbook).slice(0, 6000)}\n\n` : "") +
      (phase === "teaser"
        ? "Phase: TEASER. RoamGem is not public yet (soft launch mid-December). Announce it: build curiosity, show the app, ask people to follow for the launch. At least one plan uses series 'teaser'."
        : "Phase: LIVE. Send people to plan their trip on RoamGem.") +
      `\nWrite ${count} different plans, each from a different series (teaser, cost, gems, route, ai-checks, community, behind); about one in three plans uses 'community'.`,
  });
  const made = plans.slice(0, count);
  // Jarne, 30 Nov: only finished videos go to him for approval. Scripts are kept for making and announced in one line.
  const kept = (await getSetting<unknown[]>("routify.scripts")) ?? [];
  await setSetting("routify.scripts", [...kept, ...made.map((p) => ({ ...p, madeAt: new Date().toISOString() }))].slice(-30));
  await toDigest("roamgem", `${made.length} nieuwe videoscripts (video's komen apart ter goedkeuring)`, { kind: "video_plans", key: "routify-plans" }).catch(() => undefined);
  await log.info(`RoamGem-video's: ${made.map((p) => p.title).join(" · ")}`, undefined, taskId);
  return { plans: made.length, phase };
}

export const routifyAgent: AgentDefinition = {
  id: "routify",
  name: "RoamGem",
  phase: 5,
  businessId: "roadgem",
  description: "Leest elke 10 minuten de cijfers van RoamGem, bewaakt of de planner werkt en of het tegoed niet op is, en volgt de advertenties in Meta binnen het budget dat jij gaf (zet een advertentie die niets oplevert zelf uit, verhoogt nooit iets). De verhaalvideo's maakt Claude 's nachts; die gaan na controle vanzelf online.",
  dependsOn: ["routify"],
  handlers: {
    sync_stats: (_p, ctx) => syncRoutifyStats(ctx),
    // 29 Dec (Jarne: a message for every customer): payments, orders, a check per step; Telegram on a new one.
    customers: () => syncCustomers({ send: (text) => urgent(text, { kind: "customer" }) }),
    // 22 Dec: the paid traction test (€8/day, 21 days): Meta's numbers + RoamGem's, stop rules, read-only.
    ads_watch: (_p, ctx) => runAdsWatch(ctx),
    // 23 Dec (Jarne: "zo goed als elke refresh nieuwe gegevens"): the same numbers every 30 minutes and when Jarne looks,
    // read-only: pauses nothing, sends nothing, no digest line (the stop rules keep ads_watch's rhythm).
    ads_read: (_p, ctx) => runAdsWatch(ctx, undefined, "read"),
    // 22 Dec (Jarne: set Meta up once, then the Brain runs it): build + start the test, or pause it (dashboard buttons).
    ads_start: (p, ctx) => startAdsTest(ctx, undefined, { requestedAt: typeof p.requestedAt === "string" ? p.requestedAt : undefined }),
    ads_pause: (p, ctx) => pauseAdsTest(ctx, undefined, typeof p.reason === "string" && p.reason ? p.reason : undefined),
    // 24 Dec (Jarne: "dit mag echt niet nog eens gebeuren"): the planner/credit watch (agents/plannerWatch.ts). No Claude.
    planner_watch: async (_p, ctx) => { await retryPendingPause(ctx); return runPlannerWatch(ctx); },
    // Rule "Ad videos first" (22 Dec): read the live campaign back from Meta, check it against what Jarne approved,
    // pause what differs. After every start, once a day from the watcher, and from the dashboard.
    ads_verify: (_p, ctx) => verifyAdsLive(ctx),
    // 23 Dec (Jarne: "puntje 1 moet je aanpassen"): the running ads land on the planner with their video's route.
    ads_links: (_p, ctx) => updateAdLinks(ctx),
    // 24 Dec (Jarne: "Ja, dat is goed. Doe maar."): RoamGem 48-50 join the running test, same €8/day and €168.
    ads_add: (_p, ctx) => addMissingAds(ctx),
    ads_only: (p, ctx) => onlyTheseAds(Array.isArray(p.names) ? p.names.map(String) : [], ctx),
    // 24 Dec (Jarne: "doe alles maar ja", marketing point 4): retargeting inside the same campaign and the same €168.
    ads_retarget: (_p, ctx) => buildRetargeting(ctx),
    viral_research: (_p, ctx) => viralResearch(ctx),
    video_plans: (_p, ctx) => videoPlans(ctx),
    community_prize: async (_p, ctx) => {
      const r = await runPrizeRound();
      await ctx.log.info(r.asked ? `RoamGem: explorer van ${r.month} ter goedkeuring gestuurd` : `RoamGem: geen prijsvraag voor ${r.month} (${r.reason})`, undefined, ctx.taskId);
      return r;
    },
  },
  taskInfo: {
    customers: "Na elke cijferronde en meteen na een betaling: klanten van RoamGem, Crash Explainer en PlotFlight nakijken (gratis); een nieuwe betaling of een fout gaat meteen naar jou.",
    sync_stats: "Elke 10 minuten en als je kijkt: de cijfers van RoamGem ophalen (eigen API, gratis).",
    ads_watch: "3× per dag: de reclametest (€8 per dag, 21 dagen, €168): uitgaven en klikken bij Meta naast trips, aanmeldingen en aankopen bij RoamGem; past de stopregels zelf toe (zet een verliezende advertentie uit; verhoogt nooit budget of limiet)",
    ads_read: "Elke 30 minuten en als je kijkt: dezelfde reclamecijfers bij Meta ophalen voor het dashboard (alleen lezen: zet niets uit, stuurt niets, geen regel in het overzicht)",
    ads_start: "Start de reclametest (knop op het dashboard): campagne roamgem-test-jan met €8 per dag en een harde limiet van €168, één advertentie per mixvideo (RoamGem 39-43), daarna aan",
    ads_pause: "Pauzeert de hele reclametest (knop op het dashboard, of de planner-wacht als het Anthropic-tegoed op is)",
    planner_watch: "Elke 5 minuten en na elke cijferronde: plant RoamGem nog trips en heeft Claude tegoed? Bij een storing 1 dringend bericht, reclame zelf op pauze, en na herstel weer aan (alleen als deze wacht ze pauzeerde); waarschuwt ook als het geschatte tegoed onder 3 dagen zakt",
    ads_links: "Geeft de lopende advertenties hun eigen link: de kant-en-klare trip uit hun video (/trips/<id>?from_ad=<naam>, 24 dec), anders de planner met de route van hun video ingevuld (nieuwe creative per gewijzigde advertentie, Meta keurt opnieuw); zet niets aan of uit, raakt budget en doelgroep niet",
    ads_only: "Laat alleen de genoemde advertenties over (29 dec): de andere gaan op pauze en blijven uit bij een nieuwe start; de stopregels voor trips tellen alleen de nieuwe ronde. Zet zelf niets aan.",
    ads_add: "Voegt goedgekeurde video's die nog geen advertentie hebben toe aan de lopende test (zelfde advertentieset, €8 per dag en €168): video, creative met de trip uit de video, advertentie; zet alleen die nieuwe aan als de test loopt; raakt campagne, budget, doelgroep en de bestaande advertenties niet; daarna nakijken in Meta",
    ads_retarget: "Retargeting binnen dezelfde campagne en dezelfde €168: bezoekers van roamgem.com (14 dagen) zonder geplande trip zien story-dolomites opnieuw; max €2 van de €8 per dag; gaat pas aan als Meta de doelgroep groot genoeg vindt (~100 mensen)",
    ads_verify: "Na elke start en 1× per dag: leest de live campagne terug bij Meta (plaatsingen, landen, leeftijd, budget, limiet, teksten, knop, link, UTM, pixel) en vergelijkt met wat Jarne goedkeurde; pauzeert wat afwijkt, zet nooit iets aan",
    viral_research: "Elke maandag: wat gaat nu viraal op TikTok, Reels en Shorts (Grok op X, Claude op het web) en maakt er een playbook van",
    video_plans: "Ma, wo, vr: 3 videoscripts (hook, scènes per seconde, tekst, caption, hashtags); de afgewerkte video's komen apart naar jou ter goedkeuring",
    community_prize: "De 1e van de maand: de beste ontdekker van vorige maand; met jouw Goedkeuren krijgt die een jaar Plus",
  },
  chatTasks: ["sync_stats", "ads_watch", "viral_research", "video_plans"],
  maxAttempts: { planner_watch: 2, viral_research: 2, video_plans: 2, ads_start: 4, ads_pause: 3, ads_verify: 2, ads_links: 3, ads_add: 3, ads_only: 3, ads_retarget: 3 },
};

/** An approved script is kept for making; the finished video comes back to Jarne on its own, with sound, to approve. */
registerApprovalExecutor("routify_video", async (p) => {
  const list = (await getSetting<unknown[]>("routify.approvedScripts")) ?? [];
  await setSetting("routify.approvedScripts", [...list, { ...(p.plan as object), approvedAt: new Date().toISOString() }]);
  return "Script goedgekeurd. De video wordt gemaakt en komt apart naar je, om te bekijken en dan pas goed te keuren.";
});

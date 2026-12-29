// Marketing Agent: one strategy per business, small experiments ("plays") to get more visitors
// and sales, measured against the untouched part of the business. What works in one business is
// offered to the others. Anything that costs money becomes a to-do for Jarne, never an action.
import { z } from "zod";
import { businessById, isActiveBusiness, statusLine } from "../businesses.js";
import { config } from "../config.js";
import { db } from "../db.js";
import * as etsy from "../integrations/etsy.js";
import { askJson } from "../lib/claude.js";
import { latestStatsBrief } from "../lib/etsyStats.js";
import {
  MEASURE_AFTER_DAYS,
  addCampaign,
  businessMetrics,
  campaignBrief,
  computeLift,
  getStrategy,
  marketedBusinesses,
  provenElsewhere,
  saveStrategy,
  signalByEtsyListing,
  tacticsFor,
  todayIso,
  verdictFor,
  type ViewSnapshot,
} from "../lib/marketing.js";
import { toDigest } from "../lib/notify.js";
import { enqueue, enqueueOnce } from "../lib/tasks.js";
import { captionsTask, linkShortsTask, statsTask, syncPostedTask, uploadTask } from "./youtubeUpload.js";
import { publishVideoTask } from "../lib/socialVideo.js";
import { socialStatsTask } from "../lib/socialStats.js";
import { refreshYoutubeGrowth } from "../lib/youtubeGrowth.js";
import { autopostTask, dailyOverviewTask } from "../lib/autopost.js";
import { checkVideo, type Target } from "../lib/videoCheck.js";
import { runCheck } from "./aiVisibility.js";
import type { AgentDefinition, TaskContext } from "./types.js";
import { newcomersNightly, newcomersTask } from "./ytNewcomers.js";
import { oddsQuickTask, oddsTask } from "./ytOdds.js";
import { outlierScanTask } from "./ytOutliers.js";

// The Etsy shop's own marketing (title/tag rewrites, the Etsy plays, Pinterest pins, Facebook/Instagram posts of its
// listings) stopped with the shop on 15 Dec and is in archive/src/agents/marketing.ts; see archive/README.md.
const ID = "marketing";
const DAY = 24 * 60 * 60 * 1000;
const MAX_NEW_PLAYS = 3;

const ReviewSchema = z.object({
  strategy: z.object({
    summary: z.string(),
    focus: z.array(z.string()),
    channels: z.array(z.object({ name: z.string(), role: z.string(), when: z.enum(["now", "later"]) })),
  }),
  plays: z.array(
    z.object({
      tactic: z.string(),
      title: z.string(),
      why: z.string(),
      instructions: z.string(),
      listingCount: z.number().int().nullable(),
      niches: z.array(z.string()),
      campaign: z.object({ name: z.string(), direction: z.string(), from: z.string(), until: z.string() }).nullable(),
      copiedFrom: z.string().nullable(),
    }),
  ),
  verdicts: z.array(z.object({ playId: z.string(), verdict: z.enum(["worked", "no_effect", "worse", "unclear"]), note: z.string() })),
});

/** Agents that work for a business, keyed by business id. Imported lazily to avoid an import cycle. */
async function teams(): Promise<Map<string, string[]>> {
  const { agents } = await import("./index.js");
  const map = new Map<string, string[]>();
  for (const a of agents.values()) {
    if (!a.businessId) continue;
    map.set(a.businessId, [...(map.get(a.businessId) ?? []), a.id]);
  }
  return map;
}

// ---------- weekly review ----------

async function marketingReview(payload: Record<string, unknown>, ctx: TaskContext) {
  const { log, taskId } = ctx;
  const measured = await measurePlays({}, ctx);
  const team = await teams();
  const only = typeof payload.businessId === "string" ? payload.businessId : null;
  const instructions = typeof payload.instructions === "string" ? payload.instructions.slice(0, 500) : "";
  const businesses = marketedBusinesses([...team.keys()]).filter((b) => !only || b.id === only);

  const summaries: string[] = [];
  for (const b of businesses) {
    const tactics = tacticsFor(b.id);
    const [strategy, metrics, history, proven] = await Promise.all([
      getStrategy(b.id),
      businessMetrics(b.id, team.get(b.id) ?? []),
      db.marketingPlay.findMany({ where: { businessId: b.id }, orderBy: { createdAt: "desc" }, take: 20 }),
      provenElsewhere(b.id),
    ]);
    const open = history.filter((p) => p.status === "running" || p.status === "todo");
    const toJudge = history.filter(
      (p) => p.status === "running" && p.tactic !== "etsy_seo_refresh" && p.startedAt && Date.now() - p.startedAt.getTime() > MEASURE_AFTER_DAYS * DAY,
    );

    const review = await askJson({
      agentId: ID,
      businessId: b.id,
      purpose: "marketing_review",
      effort: "medium",
      maxTokens: 12000,
      schema: ReviewSchema,
      system:
        "You are the marketing lead of a small online company run by AI agents for its owner, Jarne. Each business gets its own strategy, " +
        "fitted to where it sells and how far along it is. You grow visitors and sales with small, measurable experiments (plays), " +
        "learn from the results, and reuse what worked in another business when it fits. Be concrete and honest: a new Etsy shop with few " +
        "listings mostly needs more good listings and better search terms; don't promise quick wins. Etsy's API gives no visit counts: " +
        "judge Etsy listings by favourites and orders, and ask Jarne (manual play) for visits and Etsy Ads clicks when you need them. " +
        "Never propose anything against a " +
        "platform's rules (fake reviews, keyword stuffing, trademarks, spam). Only use tactics from the list for this business. Anything " +
        "that costs money must be a 'manual' play with the cost stated, so Jarne decides. Write strategy, titles, reasons and instructions " +
        "in Dutch for Jarne; listing texts stay in the shop's language.",
      prompt: [
        `Today: ${todayIso()}. Business: ${b.name} (${b.kind}). ${b.description} Sells on: ${b.channels.join(", ")}.`,
        await campaignBrief(b.id),
        `Current strategy: ${strategy ? JSON.stringify(strategy) : "none yet: write the first one."}`,
        b.channels.some((c) => /etsy/i.test(c)) ? `${await latestStatsBrief()} These numbers beat anything older in the strategy.` : "",
        `Numbers: ${JSON.stringify(metrics)}`,
        `Tactics you can use here: ${JSON.stringify(tactics.map((t) => ({ id: t.id, auto: t.auto, description: t.description })))}`,
        `Plays so far (newest first): ${JSON.stringify(
          history.map((p) => ({ id: p.id, tactic: p.tactic, title: p.title, status: p.status, verdict: p.verdict, liftPct: p.liftPct, note: p.note })),
        )}`,
        `Worked in other businesses (adapt only if it fits; set copiedFrom to its id): ${JSON.stringify(proven)}`,
        toJudge.length
          ? `Judge these running plays from the numbers (verdicts): ${JSON.stringify(toJudge.map((p) => ({ id: p.id, title: p.title, why: p.why })))}`
          : "No plays to judge (verdicts: []).",
        instructions ? `Jarne's direction for this review: ${instructions}` : "",
        `Propose at most ${MAX_NEW_PLAYS} new plays; ${open.length} are still open, so propose fewer if that is plenty. ` +
          "listingCount only for etsy_seo_refresh (else null); niches only for etsy_niche_focus (else []); campaign only for the campaign tactic (else null).",
      ].join("\n\n"),
    });

    await saveStrategy(b.id, { ...review.strategy, updatedAt: new Date().toISOString() });

    for (const v of review.verdicts) {
      const play = toJudge.find((p) => p.id === v.playId);
      if (!play) continue;
      await db.marketingPlay.update({
        where: { id: play.id },
        data: { status: "measured", verdict: v.verdict, note: v.note, measuredAt: new Date() },
      });
    }

    const allowed = new Map(tactics.map((t) => [t.id, t]));
    let created = 0;
    for (const p of review.plays.slice(0, MAX_NEW_PLAYS)) {
      const tactic = allowed.get(p.tactic);
      if (!tactic) continue; // Claude picked a tactic this business doesn't have
      const play = await db.marketingPlay.create({
        data: {
          businessId: b.id,
          tactic: tactic.id,
          title: p.title,
          why: p.why,
          instructions: p.instructions,
          status: tactic.auto ? "proposed" : "todo",
          input: { listingCount: p.listingCount, niches: p.niches, campaign: p.campaign },
          copiedFrom: p.copiedFrom && proven.some((x) => x.id === p.copiedFrom) ? p.copiedFrom : null,
        },
      });
      if (tactic.auto) await enqueue(ID, "run_play", { playId: play.id });
      created++;
    }
    summaries.push(`${b.name}: ${review.strategy.focus.slice(0, 2).join("; ")} (${created} nieuwe actie(s))`);
    await log.info(`Marketing ${b.name}: strategie bijgewerkt, ${created} nieuwe actie(s)`, { focus: review.strategy.focus }, taskId);
  }

  if (summaries.length) await toDigest("etsy", `Marketing-review van de week: ${summaries.length} bedrijf/bedrijven bijgewerkt → Bedrijven`, { kind: "marketing_review", key: "marketing-review" });
  return { businesses: businesses.map((b) => b.id), measured };
}

// ---------- carrying out a play ----------

async function runPlay(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const play = await db.marketingPlay.findUniqueOrThrow({ where: { id: String(payload.playId) } });
  if (play.status !== "proposed") return { skipped: `play is ${play.status}` }; // safe to re-run
  const input = (play.input ?? {}) as {
    listingCount?: number | null;
    niches?: string[];
    campaign?: { name: string; direction: string; from: string; until: string } | null;
  };
  const skip = async (note: string) => {
    await db.marketingPlay.update({ where: { id: play.id }, data: { status: "skipped", note } });
    await log.info(`Marketing-actie overgeslagen: ${play.title} (${note})`, undefined, taskId);
    return { skipped: note };
  };

  // Jarne stopped or parked this business (15 Dec): its plays (Etsy SEO tests, niche focus, campaigns) no longer run.
  if (!isActiveBusiness(play.businessId)) return skip(statusLine(businessById(play.businessId)!));

  if (play.tactic === "campaign") {
    if (!input.campaign) return skip("geen campagne opgegeven");
    const c = await addCampaign({ businessId: play.businessId, ...input.campaign });
    await db.marketingPlay.update({ where: { id: play.id }, data: { status: "running", startedAt: new Date(), baseline: c as unknown as object } });
    await log.info(`Campagne gestart: ${c.name} (${c.from} t/m ${c.until})`, c, taskId);
    return { campaign: c.id };
  }

  // etsy_seo_refresh and etsy_niche_focus exist only for the Etsy shop, stopped since 15 Dec (archive/src/agents/marketing.ts).
  return skip(`tactiek ${play.tactic} doet de agent niet zelf`);
}

// ---------- measuring ----------

/** Measures SEO plays after MEASURE_AFTER_DAYS. Worse than the control: the old titles and tags go back. */
async function measurePlays(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  // Plays of a business Jarne stopped (15 Dec: the Etsy shop) are left as they are: no measuring, no titles put back.
  const due = (
    await db.marketingPlay.findMany({
      where: { tactic: "etsy_seo_refresh", status: "running", startedAt: { lt: new Date(Date.now() - MEASURE_AFTER_DAYS * DAY) } },
    })
  ).filter((p) => isActiveBusiness(p.businessId));
  for (const play of due) {
    const base = play.baseline as unknown as {
      target: ViewSnapshot[];
      control: ViewSnapshot[];
      previous: { listingId: string; oldTitle: string; oldTags: string[] }[];
    };
    const ids = [...base.target, ...base.control].map((s) => s.listingId);
    const viewsNow = await signalByEtsyListing(ids);
    const daysSince = (Date.now() - play.startedAt!.getTime()) / DAY;
    const lift = computeLift({ before: base.target, viewsNow }, { before: base.control, viewsNow }, daysSince);
    const verdict = verdictFor(lift.liftPct, lift.targetViewsAfter);

    let note = `${lift.targetViewsAfter} favorieten/bestellingen (gewogen) op de aangepaste listings, ${lift.controlViewsAfter} op de rest`;
    if (verdict === "worse" && !config.dryRun) {
      for (const p of base.previous) {
        await etsy.updateListingSeo(p.listingId, p.oldTitle, p.oldTags).catch(() => undefined);
        await db.listing.updateMany({ where: { etsyListingId: p.listingId }, data: { title: p.oldTitle, tags: p.oldTags } });
      }
      note += "; oude titels en tags teruggezet";
    }
    await db.marketingPlay.update({
      where: { id: play.id },
      data: { status: "measured", verdict, liftPct: lift.liftPct, result: lift, note, measuredAt: new Date() },
    });
    if (verdict === "worked") {
      // The shared brain: other agents and the next reviews read this.
      await db.knowledge.create({
        data: {
          agentId: ID,
          kind: "lesson",
          title: `Marketing werkt: ${play.title}`,
          body: `${businessById(play.businessId)?.name}: ${play.why} Resultaat: +${lift.liftPct}% favorieten en bestellingen t.o.v. de rest.`,
          tags: ["marketing", play.businessId, play.tactic],
          score: Math.min(5, (lift.liftPct ?? 0) / 20),
        },
      });
    }
    await log.info(`Marketing gemeten: ${play.title}: ${verdict}${lift.liftPct !== null ? ` (${lift.liftPct}%)` : ""}`, lift, taskId);
  }
  return { measured: due.length };
}

export const marketingAgent: AgentDefinition = {
  id: ID,
  name: "Marketing-agent",
  phase: 1,
  businessId: null,
  description:
    "Maakt per bedrijf een eigen marketingstrategie, voert kleine experimenten uit, meet ze en neemt over wat werkt naar de andere bedrijven.",
  dependsOn: ["database", "claude"],
  chatTasks: ["marketing_review", "measure_plays"],
  taskInfo: {
    marketing_review: "Per bedrijf de cijfers bekijken, de strategie bijwerken en nieuwe marketingacties kiezen (elke maandag)",
    run_play: "Een marketingactie uitvoeren: een seizoenscampagne starten (gratis)",
    measure_plays: "Marketingacties na 14 dagen meten tegen de rest; wat slechter doet wordt teruggedraaid",
    ai_visibility: "Elke maandag: aan ChatGPT, Perplexity en Claude de vragen stellen die mensen stellen, en kijken of RoamGem, de YouTube-kanalen en de Etsy-winkel genoemd worden (hoogstens €3 per maand)",
    youtube_captions: "Ondertitels (uit het script) zetten bij een video die al op YouTube staat (Jarne klikt in Video's)",
    youtube_sync: "Om de 6 uur: op de gekoppelde YouTube-kanalen kijken welke video's uit de bibliotheek al online staan, ze als geplaatst markeren en hun ondertitels erbij zetten",
    social_stats: "Om de 2 uur: volgers en per post de likes, reacties en weergaven op Instagram en Facebook ophalen voor het dashboard (alleen lezen)",
    youtube_link_shorts: "Na elke sync: elke Black Box-Short die online staat, krijgt de link van zijn lange video in de beschrijving (één keer per Short)",
    youtube_outliers: "Elke nacht om 03:33: de referentiekanalen per niche lezen (officiële YouTube-API, alleen lezen), per video views ÷ kanaalmediaan, de top-uitschieters per niche bewaren en de bewezen aan de YouTube-coaches geven",
    youtube_odds: "Elke dag om 09:24: studie naar het beste onderwerp voor Black Box: jonge kanalen volgen, ook de mislukte, en na 30 dagen nalezen (officiële API, alleen lezen; een paar cent)",
    youtube_learn: "Elke nacht om 02:44: jonge kanalen zoeken die nu doorbreken en de beste per kanaal van ons als voorbeeld zetten, zodat de YouTube-agents ervan leren (officiële API, alleen lezen; een fractie van een cent)",
    youtube_newcomers: "Jonge YouTube-kanalen zoeken die nu veel bekeken worden (officiële YouTube-API, alleen lezen; op vraag van Claude)",
    youtube_stats: "Elk uur: de cijfers van de gekoppelde YouTube-kanalen en elke video ophalen voor het dashboard (alleen lezen); groei per 24 u en 7 dagen gemeten tegen de meting van precies toen",
    video_publish: "Een goedgekeurde video online zetten: Instagram Reel en Facebook Reel op de eigen pagina van het bedrijf, YouTube Short op het eigen kanaal (alleen na Jarnes Approve, op het ingeplande uur)",
    youtube_upload: "Een video uit de bibliotheek op YouTube zetten met titel, beschrijving, tags en thumbnail (alleen na Jarnes Approve op Telegram)",
    video_check: "Eén video uit de bibliotheek controleren (tweede agent): geluid, loudness, geen piep, formaat, lengte, en of titel, beschrijving en hashtags kloppen met de notitie (een fractie van een cent)",
    video_autopost: "Elk uur om :50 (niet 01:00-06:30): video's van kanalen die zelf mogen plaatsen controleren; goed = ingepland zoals na Jarnes Approve, niet goed = naar Jarne met de redenen",
    video_overview: "Elke dag om 20:55: wat vandaag zelf online ging en wat de controle naar Jarne terugstuurde, als regels in het avondoverzicht (21:05)",
  },
  handlers: { marketing_review: marketingReview, youtube_newcomers: (p, ctx) => newcomersTask(p, ctx), youtube_learn: (p, ctx) => newcomersNightly(p, ctx), youtube_odds: (p, ctx) => oddsTask(p, ctx), youtube_odds_quick: (p, ctx) => oddsQuickTask(p, ctx), run_play: runPlay, measure_plays: measurePlays, youtube_upload: (p, ctx) => uploadTask(p, ctx), ai_visibility: (_p, ctx) => runCheck(ctx), youtube_captions: (p, ctx) => captionsTask(p, ctx), youtube_sync: (p, ctx) => syncPostedTask(p, ctx), video_publish: (p, ctx) => publishVideoTask(p, ctx), youtube_stats: async (p, ctx) => { const r = await statsTask(p, ctx); const growth = await refreshYoutubeGrowth(); await enqueueOnce("yt-whatif", "whatif_optimiser", {}, { maxAttempts: 1 }).catch(() => undefined); return { ...r, growth }; }, youtube_outliers: (p, ctx) => outlierScanTask(p, ctx), youtube_link_shorts: (p, ctx) => linkShortsTask(p, ctx), social_stats: (p, ctx) => socialStatsTask(p, ctx),
    video_autopost: (p, ctx) => autopostTask(p, ctx), video_overview: (p, ctx) => dailyOverviewTask(p, ctx),
    video_check: async (p, { log, taskId }) => {
      const r = await checkVideo(String(p.videoUrl ?? ""), { target: (p.target as Target) ?? "youtube", caption: typeof p.caption === "string" ? p.caption : undefined, force: p.force === true });
      await log.info(`Videocontrole ${r.ok ? "✓" : "✗"} ${String(p.videoUrl)}${r.reasons.length ? `: ${r.reasons.join("; ")}` : ""}`, r, taskId);
      return r;
    } },
};

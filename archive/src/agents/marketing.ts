// Marketing Agent: one strategy per business, small experiments ("plays") to get more visitors
// and sales, measured against the untouched part of the business. What works in one business is
// offered to the others. Anything that costs money becomes a to-do for Jarne, never an action.
import { z } from "zod";
import { businessById, isActiveBusiness, statusLine } from "../businesses.js";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import * as etsy from "../integrations/etsy.js";
import * as meta from "../integrations/meta.js";
import * as pinterest from "../integrations/pinterest.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { BudgetExceededError } from "../lib/budget.js";
import { askJson } from "../lib/claude.js";
import { latestStatsBrief } from "../lib/etsyStats.js";
import { SEARCH_PATTERNS, cleanSeo, seoBatches } from "../lib/seo.js";
import {
  MEASURE_AFTER_DAYS,
  addCampaign,
  businessMetrics,
  campaignBrief,
  computeLift,
  getStrategy,
  liveListingStats,
  marketedBusinesses,
  provenElsewhere,
  saveStrategy,
  signalByEtsyListing,
  tacticsFor,
  todayIso,
  verdictFor,
  type ViewSnapshot,
} from "../lib/marketing.js";
import sharp from "sharp";
import * as printify from "../integrations/printify.js";
import { designUrl, saveDesign } from "../lib/design.js";
import { COLLECTIONS, collectionLabel, collectionOf, leadPhotos, weeklyPostKind, type PostKind } from "../lib/etsyStrategy.js";
import { toDigest } from "../lib/notify.js";
import { shopId as printifyShopId } from "./printifyFlow.js";
import { enqueue } from "../lib/tasks.js";
import { captionsTask, linkShortsTask, statsTask, syncPostedTask, uploadTask } from "./youtubeUpload.js";
import { platformPauses, publishVideoTask } from "../lib/socialVideo.js";
import { socialStatsTask } from "../lib/socialStats.js";
import { autopostTask, dailyOverviewTask } from "../lib/autopost.js";
import { checkVideo, type Target } from "../lib/videoCheck.js";
import { runCheck } from "./aiVisibility.js";
import type { AgentDefinition, TaskContext } from "./types.js";

const ID = "marketing";
/** The Etsy shop (All You Can Wish): SEO, Pinterest pins and Meta posts of its listings are its costs (13 Dec). */
const ETSY_BUSINESS = "etsy-pod";
const DAY = 24 * 60 * 60 * 1000;
const MAX_NEW_PLAYS = 3;
const MIN_LISTING_AGE_DAYS = 7;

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

const SeoSchema = z.object({
  listings: z.array(z.object({ etsyListingId: z.string(), title: z.string(), tags: z.array(z.string()) })),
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

  if (play.tactic === "etsy_niche_focus") {
    const niches = (input.niches ?? []).slice(0, 5);
    if (!niches.length) return skip("geen niches opgegeven");
    for (const niche of niches) {
      await db.knowledge.create({
        data: { agentId: ID, kind: "niche", title: niche, body: `Marketing: maak hier meer mokken voor. ${play.why}`, tags: ["marketing", play.id], score: 2 },
      });
    }
    await db.marketingPlay.update({ where: { id: play.id }, data: { status: "running", startedAt: new Date(), baseline: { niches } } });
    await log.info(`Marketing: de Etsy-agent ontwerpt voortaan meer voor ${niches.join(", ")}`, undefined, taskId);
    return { niches };
  }

  if (play.tactic === "etsy_seo_refresh") {
    if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return skip("dry run of Etsy niet gekoppeld");
    const eligible = (await liveListingStats()).filter((s) => s.ageDays >= MIN_LISTING_AGE_DAYS);
    const count = Math.min(10, Math.max(3, input.listingCount ?? 5));
    if (eligible.length < count + 3) return skip(`te weinig listings ouder dan ${MIN_LISTING_AGE_DAYS} dagen om te meten`);
    // Never touch a listing that is already part of a running SEO play.
    const busy = new Set(
      (await db.marketingPlay.findMany({ where: { tactic: "etsy_seo_refresh", status: "running" }, select: { baseline: true } })).flatMap(
        (p) => ((p.baseline as { target?: ViewSnapshot[] } | null)?.target ?? []).map((t) => t.listingId),
      ),
    );
    const free = eligible.filter((s) => !busy.has(s.etsyListingId));
    const targets = free.slice(0, count);
    const control = free.slice(count);
    if (targets.length < 3 || control.length < 3) return skip("te weinig vrije listings om te meten");

    const { listings } = await askJson({
      agentId: ID,
      businessId: play.businessId,
      purpose: "marketing_seo",
      effort: "medium",
      schema: SeoSchema,
      system:
        "You improve Etsy search visibility for print-on-demand gift mugs. For each listing write a new title and exactly 13 tags. " +
        "Title: at most 140 characters, the main search phrase a buyer types first, then gift occasion and recipient, natural and readable, " +
        "no keyword lists, no repeated words, no ALL CAPS, no trademarks. Tags: 13, each at most 20 characters, multi-word phrases buyers search, " +
        "no repeats of each other, no trademarks. Keep it truthful to the product. Write in the language of the current title. " +
        `How buyers search on Etsy:\n- ${SEARCH_PATTERNS.join("\n- ")}`,
      prompt: `${await campaignBrief(play.businessId)}\nIf a campaign runs, work its seasonal search terms into titles and tags where they fit.\n\nListings with the weakest signal (current title, tags, niche):\n${JSON.stringify(
        targets.map((t) => ({ etsyListingId: t.etsyListingId, title: t.title, tags: t.tags, niche: t.niche })),
      )}`,
    });

    const changed: { listingId: string; oldTitle: string; oldTags: string[] }[] = [];
    for (const t of targets) {
      const next = listings.find((l) => l.etsyListingId === t.etsyListingId);
      if (!next) continue;
      const title = next.title.replace(/\s+/g, " ").trim().slice(0, 140);
      const tags = [...new Set(next.tags.map((x) => x.trim().toLowerCase()).filter((x) => x && x.length <= 20))].slice(0, 13);
      if (!title || tags.length < 5) continue;
      await etsy.updateListingSeo(t.etsyListingId, title, tags);
      await db.listing.update({ where: { id: t.id }, data: { title, tags } });
      changed.push({ listingId: t.etsyListingId, oldTitle: t.title, oldTags: t.tags });
    }
    if (!changed.length) return skip("Claude gaf geen bruikbare nieuwe titels");
    const snap = (s: { etsyListingId: string; signal: number; ageDays: number }): ViewSnapshot => ({
      listingId: s.etsyListingId,
      views: s.signal,
      ageDays: s.ageDays,
    });
    const changedIds = new Set(changed.map((c) => c.listingId));
    await db.marketingPlay.update({
      where: { id: play.id },
      data: {
        status: "running",
        startedAt: new Date(),
        baseline: {
          target: targets.filter((t) => changedIds.has(t.etsyListingId)).map(snap),
          control: control.map(snap),
          previous: changed,
        },
      },
    });
    await log.info(`Marketing: titels en tags vernieuwd voor ${changed.length} listing(s); meting over ${MEASURE_AFTER_DAYS} dagen`, { listings: [...changedIds] }, taskId);
    return { changed: changed.length };
  }

  return skip(`tactiek ${play.tactic} doet de agent niet zelf`);
}

// ---------- measuring ----------

/** Measures SEO plays after MEASURE_AFTER_DAYS. Worse than the control: the old titles and tags go back. */
const SEO_DONE = "seo.v2.done";
const SEO_PREVIOUS = "seo.v2.previous";
const SEO_BATCH = 10;
const SEO_BATCHES_PER_RUN = 4;

/**
 * Rewrites the title and 13 tags of every live Etsy listing around what buyers actually type
 * (SEARCH_PATTERNS). Runs in rounds of 40 listings, remembers what is done (safe to re-run) and
 * keeps the old title and tags so they can be put back.
 */
async function seoRewriteAll(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (config.dryRun || !etsy.isEtsyConfigured() || !(await etsy.isEtsyConnected())) return { skipped: "dry run of Etsy niet gekoppeld" };
  const rows = await db.listing.findMany({ where: { status: "active", etsyListingId: { not: null } }, orderBy: { createdAt: "desc" } });
  const done = new Set((await getSetting<string[]>(SEO_DONE)) ?? []);
  const previous = (await getSetting<Record<string, { title: string; tags: string[] }>>(SEO_PREVIOUS)) ?? {};
  // Listings in a running marketing test (an SEO play, or the short-title test) are left alone so the test stays clean.
  const inTest = new Set([
    ...(await db.marketingPlay.findMany({ where: { tactic: "etsy_seo_refresh", status: "running" }, select: { baseline: true } })).flatMap(
      (p) => ((p.baseline as { target?: { listingId: string }[] } | null)?.target ?? []).map((t) => t.listingId),
    ),
    ...Object.keys((await getSetting<Record<string, unknown>>("etsy.titleTest.before")) ?? {}),
  ]);
  const free = rows.filter((r) => !inTest.has(r.etsyListingId!));
  const batches = seoBatches(free.map((r) => r.id), done, SEO_BATCH, SEO_BATCHES_PER_RUN);
  if (!batches.length) return { done: done.size };

  let changed = 0;
  for (const batch of batches) {
    const items = batch.map((id) => free.find((r) => r.id === id)!);
    let result;
    try {
      result = await askJson({
        agentId: ID,
        businessId: ETSY_BUSINESS,
        purpose: "marketing_seo_rewrite",
        effort: "medium",
        schema: SeoSchema,
        system:
          "You rewrite Etsy titles and tags so print-on-demand gifts show up in Etsy search. The shop sells funny and personalized " +
          "gifts for specific jobs and hobbies (mugs, t-shirts, hoodies, sweatshirts, tote bags, posters, Christmas ornaments, printable downloads).\n" +
          `How buyers search on Etsy:\n- ${SEARCH_PATTERNS.join("\n- ")}\n\n` +
          "Title (at most 140 characters, aim for 70-110): start with the phrase a buyer types, '<Job> Gift' or '<Job> Christmas Gift', " +
          "then the product type, then who it is for (for men, for her, for coworker) or 'Personalized with Name' when the listing is personalized. " +
          "Put the slogan last and short, or leave it out. Natural and readable, comma-separated phrases, no keyword stuffing, no word more than twice, " +
          "no ALL CAPS, no trademarks, no claims that are not true. English.\n" +
          "Tags: exactly 13, each at most 20 characters including spaces, multi-word phrases buyers type, all different: the job + gift, " +
          "job + product type, job + christmas, gift for + job, recipient phrases (for men / for her / coworker), the product type + funny, " +
          "personalized phrases only for personalized listings, retirement or graduation only when the design is about it. No single generic words, no trademarks.",
        prompt: `Rewrite these listings (keep each etsyListingId):\n${JSON.stringify(
          items.map((r) => ({
            etsyListingId: r.etsyListingId,
            title: r.title,
            tags: r.tags,
            niche: r.niche,
            product: r.productType,
            personalized: r.personalized,
            about: r.description.slice(0, 300),
          })),
        )}`,
      });
    } catch (err) {
      if (err instanceof BudgetExceededError) {
        await enqueue(ID, "seo_rewrite_all", {}, { runAfter: new Date(Date.now() + 6 * 60 * 60 * 1000) });
        await log.info(`SEO-herschrijving gepauzeerd: dagbudget op. ${done.size} van ${rows.length} klaar; gaat later verder.`, undefined, taskId);
        return { paused: "budget", done: done.size };
      }
      throw err;
    }
    for (const r of items) {
      const next = result.listings.find((l) => l.etsyListingId === r.etsyListingId);
      const clean = next && cleanSeo(next.title, next.tags);
      if (!clean) continue;
      await etsy.updateListingSeo(r.etsyListingId!, clean.title, clean.tags);
      previous[r.id] ??= { title: r.title, tags: r.tags };
      await db.listing.update({ where: { id: r.id }, data: { title: clean.title, tags: clean.tags } });
      done.add(r.id);
      changed++;
    }
    await setSetting(SEO_PREVIOUS, previous);
    await setSetting(SEO_DONE, [...done]);
  }

  const left = free.filter((r) => !done.has(r.id)).length;
  if (left > 0 && changed > 0) await enqueue(ID, "seo_rewrite_all", {}, { runAfter: new Date(Date.now() + 10 * 60 * 1000) });
  await log.info(
    `SEO herschreven: ${changed} listing(s) deze ronde, ${done.size} van ${rows.length} klaar${left ? `, nog ${left} te gaan` : ", alles klaar"}.`,
    undefined,
    taskId,
  );
  return { changed, done: done.size, left };
}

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

// ---------- Pinterest ----------

const PinSchema = z.object({
  pins: z.array(
    z.object({
      listingId: z.string(),
      board: z.string(),
      title: z.string(),
      description: z.string(),
      altText: z.string(),
    }),
  ),
});

const MAX_BOARDS = 20;

/**
 * A new platform needs Jarne's go-ahead once (company rule). Returns true when it is given; otherwise
 * asks for it (once) and returns false. Approving starts `task` right away.
 */
async function platformApproved(platform: string, label: string, details: string, task: string): Promise<boolean> {
  if (await getSetting<boolean>(`social.approved.${platform}`)) return true;
  const pending = await db.approval.findMany({ where: { kind: "social_start", status: "pending" }, select: { payload: true } });
  if (!pending.some((a) => (a.payload as { platform?: string } | null)?.platform === platform)) {
    await requestApproval({ agentId: ID, kind: "social_start", title: `Marketing-agent laten posten op ${label}`, details, payload: { platform, task } });
  }
  return false;
}

registerApprovalExecutor("social_start", async (p) => {
  const platform = String(p.platform);
  await setSetting(`social.approved.${platform}`, true);
  await enqueue(ID, String(p.task));
  return `${platform} staat aan: de eerste posts worden nu geplaatst, daarna elke dag.`;
});

/**
 * Pins a few live Etsy listings a day, each linking to its listing. Never pins a listing twice.
 */
async function pinterestPins(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  if (!pinterest.isPinterestConfigured() || !(await pinterest.isPinterestConnected())) return { skipped: "Pinterest niet gekoppeld" };
  if (config.dryRun) return { skipped: "dry run" };
  const approved = await platformApproved(
    "pinterest",
    "Pinterest",
    `Elke dag ${config.pinterest.pinsPerDay} pins van je live Etsy-listings, met een link naar de listing. Gratis.`,
    "pinterest_pins",
  );
  if (!approved) return { skipped: "wacht op akkoord" };

  const pinned = new Set((await db.socialPost.findMany({ where: { platform: "pinterest" }, select: { refId: true } })).map((p) => p.refId));
  const count = Math.min(10, Math.max(1, Number(payload.count) || config.pinterest.pinsPerDay));
  // Most-favourited first: proven interest; then the newest.
  const candidates = (await db.listing.findMany({ where: { status: "active", etsyListingId: { not: null } }, orderBy: [{ favorites: "desc" }, { createdAt: "desc" }] }))
    .filter((l) => !pinned.has(l.id))
    .slice(0, count);
  if (!candidates.length) return { pinned: 0, note: "alle live listings zijn al gepind" };

  const boards = await pinterest.listBoards();
  const { pins } = await askJson({
    agentId: ID,
    businessId: ETSY_BUSINESS,
    purpose: "pinterest_pins",
    effort: "low",
    schema: PinSchema,
    system:
      "You write Pinterest pins that send people to Etsy gift products. Pinterest is a search engine: people search for gift ideas. " +
      "Title: at most 100 characters, the search phrase first (e.g. 'Funny Gift for Nurses'), no clickbait, no ALL CAPS. " +
      "Description: 2-3 natural sentences with the phrases people search (recipient, occasion, product), at most 450 characters, 2-4 hashtags at the end. " +
      "Alt text: what the photo shows, for people who can't see it. Board: a short searchable board name grouping similar gifts " +
      "(e.g. 'Gifts for Nurses', 'Funny Coffee Mugs'); reuse an existing board when it fits. Write in the language of the listing.",
    prompt: `Existing boards: ${JSON.stringify(boards.map((b) => b.name))}
Listings:
${JSON.stringify(
      candidates.map((l) => ({ listingId: l.id, title: l.title, niche: l.niche, tags: l.tags })),
    )}`,
  });

  let done = 0;
  for (const l of candidates) {
    const pin = pins.find((p) => p.listingId === l.id);
    if (!pin) continue;
    const imageUrl = await etsy.getLargeImageUrl(l.etsyListingId!).catch(() => null);
    if (!imageUrl) continue;
    let board = boards.find((b) => pinterest.sameBoard(b.name, pin.board));
    if (!board) {
      if (boards.length >= MAX_BOARDS) board = boards[0];
      else {
        board = await pinterest.createBoard(pin.board.slice(0, 50), `${pin.board}: gift ideas from our shop.`);
        boards.push(board);
      }
    }
    const link = `https://www.etsy.com/listing/${l.etsyListingId}`;
    const created = await pinterest.createPin({ boardId: board.id, title: pin.title, description: pin.description, altText: pin.altText, link, imageUrl });
    await db.socialPost.create({
      data: { platform: "pinterest", businessId: ETSY_BUSINESS, refId: l.id, externalId: created.id, board: board.name, title: pin.title, link },
    });
    done++;
  }
  await log.info(`Pinterest: ${done} pin(s) geplaatst`, undefined, taskId);
  return { pinned: done };
}

// ---------- Instagram + Facebook ----------

const MetaSchema = z.object({
  posts: z.array(z.object({ listingId: z.string(), facebook: z.string(), instagram: z.string() })),
});

type MetaListing = { id: string; title: string; niche: string; tags: string[]; etsyListingId: string | null; printifyProductId?: string | null };

/** The lifestyle mockup from Printify (a person wearing it) when there is one, else the listing's main photo on Etsy. */
async function lifestylePhoto(l: MetaListing): Promise<{ lifestyle: string | null; flat: string | null }> {
  if (l.printifyProductId && printify.isPrintifyConfigured()) {
    const p = await printify.getProduct(await printifyShopId(), l.printifyProductId).catch(() => null);
    const lead = p ? leadPhotos(p.images) : null;
    if (lead?.lifestyle) return lead;
  }
  const main = l.etsyListingId ? await etsy.getLargeImageUrl(l.etsyListingId).catch(() => null) : null;
  return { lifestyle: main, flat: main };
}

const fetchImage = (url: string) => fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then((b) => (b ? Buffer.from(b) : null));

/** "Detail" post: a square close-up of the print, cut from the flat mockup (the print sits in its middle). */
export async function detailPhoto(mockup: Buffer): Promise<Buffer> {
  const { width = 1000, height = 1000 } = await sharp(mockup).metadata();
  const side = Math.round(Math.min(width, height) * 0.5);
  return sharp(mockup)
    .extract({ left: Math.round((width - side) / 2), top: Math.round(height * 0.24), width: side, height: Math.min(side, height - Math.round(height * 0.24)) })
    .resize(1080, 1080, { fit: "cover" })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 90 })
    .toBuffer();
}

/** "Which one would you pick?" post: two products side by side with a 1 and a 2. */
export async function choicePhoto(a: Buffer, b: Buffer): Promise<Buffer> {
  const tiles = await Promise.all([a, b].map((x) => sharp(x).resize(540, 1080, { fit: "cover" }).toBuffer()));
  const badge = (n: number) =>
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><circle cx="60" cy="60" r="54" fill="#ffffff" stroke="#191526" stroke-width="6"/><text x="60" y="80" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="60" fill="#191526">${n}</text></svg>`);
  return sharp({ create: { width: 1080, height: 1080, channels: 3, background: "#ffffff" } })
    .composite([
      { input: tiles[0], left: 0, top: 0 },
      { input: tiles[1], left: 540, top: 0 },
      { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="6" height="1080"><rect width="6" height="1080" fill="#ffffff"/></svg>`), left: 537, top: 0 },
      { input: badge(1), left: 30, top: 30 },
      { input: badge(2), left: 570, top: 30 },
    ])
    .jpeg({ quality: 90 })
    .toBuffer();
}

const KIND_BRIEF: Record<PostKind, string> = {
  product: "A product post: the item itself on a person (lifestyle photo), what it is, the illustration, and who would love it.",
  detail: "A detail post: the photo is a close-up of the print. Talk about the illustration's details, the colours and the print quality; one line on what the product is.",
  choice:
    "A 'which one would you pick?' post: the photo shows two products, 1 on the left and 2 on the right. Name both briefly and ask readers to answer 1 or 2 in the comments. " +
    "Facebook: give both links (1: …, 2: …). Use the first listing's id as listingId.",
};

/**
 * Instagram and Facebook of the shop (Jarne, 29 Nov): only the three collections (mountains, ocean, dogs and cats),
 * with the lifestyle photo, on a weekly plan of 5 posts that take turns: product, detail, "which one would you pick?".
 * Every post still goes to Jarne first (photo, captions, platforms) and goes online only after his Approve.
 */
async function metaPosts(payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const c = await meta.metaConnection();
  if (!meta.isMetaConfigured() || !c) return { skipped: "Instagram/Facebook niet gekoppeld" };
  // Jarne, 14 Dec: Etsy fully off for now. With both of the shop's platforms paused, write nothing (no cost, no card).
  const pauses = await platformPauses();
  const fbPause = pauses[`${ETSY_BUSINESS}:facebook`];
  if (fbPause && (!c.instagramId || pauses[`${ETSY_BUSINESS}:instagram`])) return { skipped: `Facebook/Instagram van de winkel gepauzeerd: ${fbPause}` };
  // Preview: the posts exactly as they would go out, without approval and without posting (so also in dry run).
  const preview = payload.preview === true;
  if (config.dryRun && !preview) return { skipped: "dry run" };
  const platforms = c.instagramId ? "Facebook en Instagram" : "Facebook";
  const approved = preview || await platformApproved(
    "meta",
    platforms,
    `Vijf posts per week op ${platforms} over de collecties (bergen, oceaan, honden en katten), met de lifestylefoto. Elke post eerst naar jou. Gratis.`,
    "meta_posts",
  );
  if (!approved) return { skipped: "wacht op akkoord" };
  const forced = ["product", "detail", "choice"].includes(String(payload.kind)) ? (payload.kind as PostKind) : null;
  const kind = forced ?? (preview ? "product" : weeklyPostKind());
  if (!kind) return { skipped: "rustdag in het weekplan (posts op ma, di, do, vr en za)" };

  const wanted = ["facebook", ...(c.instagramId ? ["instagram"] : [])];
  const posted = await db.socialPost.findMany({ where: { platform: { in: wanted } }, select: { platform: true, refId: true } });
  const refOf = (ids: string[]) => (kind === "product" ? ids[0] : `${kind}:${ids.join("+")}`);
  const done = (platform: string, ref: string) => posted.some((p) => p.platform === platform && p.refId === ref);
  const inChoice = new Set(posted.filter((p) => p.refId.startsWith("choice:")).flatMap((p) => p.refId.slice(7).split("+")));
  const waiting = new Set((await db.approval.findMany({ where: { kind: "social_post", status: "pending" }, select: { payload: true } }))
    .flatMap((a) => {
      const p = (a.payload ?? {}) as { postListings?: string[]; listingId?: string };
      return p.postListings ?? [p.listingId];
    }));
  // The collections take turns by day; within one, the most favourited and newest first.
  const lead = COLLECTIONS[Math.floor(Date.now() / 86_400_000) % COLLECTIONS.length].id;
  const live = (await db.listing.findMany({ where: { status: "active", etsyListingId: { not: null } }, orderBy: [{ favorites: "desc" }, { createdAt: "desc" }] }))
    .filter((l) => collectionOf(l) && !waiting.has(l.id))
    .sort((a, b) => Number(collectionOf(b) === lead) - Number(collectionOf(a) === lead));
  let groups: MetaListing[][];
  if (kind === "choice") {
    const free = live.filter((l) => !inChoice.has(l.id));
    const col = COLLECTIONS.map((x) => free.filter((l) => collectionOf(l) === x.id)).find((g) => g.length >= 2) ?? free;
    groups = col.length >= 2 ? [[col[0], col[1]]] : [];
  } else {
    const count = kind === "product" ? Math.min(5, Math.max(1, Number(payload.count) || config.meta.postsPerDay)) : 1;
    groups = live.filter((l) => wanted.some((w) => !done(w, refOf([l.id])))).slice(0, count).map((l) => [l]);
  }
  if (!groups.length) return { posted: 0, note: `geen collectielisting meer om te delen als ${kind}` };

  const { posts } = await askJson({
    agentId: ID,
    businessId: ETSY_BUSINESS,
    purpose: "meta_posts",
    effort: "low",
    schema: MetaSchema,
    system:
      "You write social posts for a small Etsy shop with illustrated clothing and gifts in three collections: mountains and hiking, ocean and beach, dogs and cats. " +
      "Warm, short, human; a relatable line about the hiker, beach lover or dog/cat person, then the product. No fake urgency, no ALL CAPS, at most 2 emoji. " +
      "Facebook: 2-4 sentences and end with the listing link given to you. Instagram: 2-4 sentences, then 'Link in bio', then 8-12 relevant " +
      "hashtags on one line; never a URL, never a brand name as hashtag. Write in the language of the listing. " +
      `${KIND_BRIEF[kind]} ` +
      `Today is ${new Date().toISOString().slice(0, 10)}: when a gift occasion is near (Christmas, Valentine's, Mother's Day, Father's Day, ` +
      "graduation), mention it; never mention an occasion or awareness week that is more than 6 weeks away.",
    prompt: JSON.stringify(
      groups.map((g) => g.map((l) => ({ listingId: l.id, title: l.title, niche: l.niche, tags: l.tags, collection: collectionLabel(collectionOf(l)!), link: `https://www.etsy.com/listing/${l.etsyListingId}` }))),
    ),
  });

  let asked = 0;
  const drafts: { title: string; imageUrl: string; link: string; facebook: string; instagram: string }[] = [];
  for (const g of groups) {
    const l = g[0];
    const text = posts.find((p) => p.listingId === l.id);
    if (!text) continue;
    const photos = await Promise.all(g.map(lifestylePhoto));
    let imageUrl: string | null = photos[0].lifestyle;
    if (kind === "detail") {
      const flat = photos[0].flat ? await fetchImage(photos[0].flat) : null;
      imageUrl = flat ? designUrl(await saveDesign(await detailPhoto(flat), `social-detail-${l.id}`, "jpg")) : null;
    } else if (kind === "choice") {
      const [a, b] = await Promise.all(photos.map((p) => (p.lifestyle ? fetchImage(p.lifestyle) : null)));
      imageUrl = a && b ? designUrl(await saveDesign(await choicePhoto(a, b), `social-choice-${g.map((x) => x.id).join("-")}`, "jpg")) : null;
    }
    if (!imageUrl) continue;
    const link = `https://www.etsy.com/listing/${l.etsyListingId}`;
    const title = kind === "choice" ? `Welke kies jij? ${g.map((x) => x.title.slice(0, 40)).join(" / ")}` : `${kind === "detail" ? "Detail: " : ""}${l.title}`;
    if (preview) {
      drafts.push({ title, imageUrl, link, facebook: text.facebook, instagram: text.instagram });
      continue;
    }
    // Rule (Jarne, 27 Nov): every post goes to him first with the photo, the captions and the platforms.
    const ref = refOf(g.map((x) => x.id));
    const todo = wanted.filter((w) => !done(w, ref));
    await requestApproval({
      agentId: ID,
      kind: "social_post",
      title: `Post op ${todo.map((w) => (w === "facebook" ? "Facebook" : "Instagram")).join(" en ")}: ${title}`,
      details: `${todo.includes("facebook") ? `Facebook:\n${text.facebook}\n\n` : ""}${todo.includes("instagram") ? `Instagram:\n${text.instagram}` : ""}`.trim(),
      payload: { listingId: l.id, postListings: g.map((x) => x.id), refId: ref, postKind: kind, title, link, photoUrl: imageUrl, facebook: text.facebook, instagram: text.instagram, platforms: todo },
    });
    asked++;
  }
  if (preview) {
    await log.info(`Voorbeeld van ${drafts.length} post(s) voor ${platforms} (niets geplaatst)`, { preview: drafts }, taskId);
    return { preview: drafts };
  }
  await log.info(`${platforms}: ${asked} ${kind}-post(s) ter goedkeuring naar Jarne gestuurd`, undefined, taskId);
  return { asked, kind };
}

/** After Jarne's Approve: the post goes online on each platform it was asked for. */
registerApprovalExecutor("social_post", async (p) => {
  if (config.dryRun) return "DRY_RUN: niets geplaatst.";
  const c = await meta.metaConnection();
  if (!c) throw new Error("Instagram/Facebook is niet meer gekoppeld.");
  // A detail or "which one" post has its own reference, so the same listing can still get a product post.
  const listingId = String(p.refId ?? p.listingId);
  const already = await db.socialPost.findMany({ where: { refId: listingId }, select: { platform: true } });
  let made = 0;
  const errors: string[] = [];
  for (const platform of (p.platforms as string[]) ?? []) {
    if (already.some((a) => a.platform === platform)) continue;
    try {
      const externalId = platform === "facebook"
        ? await meta.postToFacebook(c, String(p.photoUrl), String(p.facebook))
        : await meta.postToInstagram(c, String(p.photoUrl), String(p.instagram));
      await db.socialPost.create({ data: { platform, businessId: ETSY_BUSINESS, refId: listingId, externalId, title: String(p.title), link: String(p.link) } });
      made++;
    } catch (err) {
      // One platform failing (e.g. Instagram refusing the photo's shape) must not stop the other.
      errors.push(`${platform}: ${(err as Error).message}`);
    }
  }
  return `${made} post(s) geplaatst${errors.length ? `; mislukt: ${errors.join("; ")}` : ""}.`;
});

export const marketingAgent: AgentDefinition = {
  id: ID,
  name: "Marketing-agent",
  phase: 1,
  businessId: null,
  description:
    "Maakt per bedrijf een eigen marketingstrategie, voert kleine experimenten uit, meet ze en neemt over wat werkt naar de andere bedrijven.",
  dependsOn: ["database", "claude"],
  // meta_posts only asks approval per post, so chat may start it; pinterest_pins posts directly and stays out.
  chatTasks: ["marketing_review", "measure_plays", "meta_posts"],
  taskInfo: {
    marketing_review: "Per bedrijf de cijfers bekijken, de strategie bijwerken en nieuwe marketingacties kiezen (elke maandag)",
    run_play: "Een marketingactie uitvoeren: titels en tags vernieuwen of de Etsy-agent op niches richten (gratis)",
    measure_plays: "Marketingacties na 14 dagen meten tegen de rest; wat slechter doet wordt teruggedraaid",
    pinterest_pins: "Elke dag een paar live Etsy-listings pinnen op Pinterest, met een link naar de listing (gratis)",
    meta_posts: "Weekplan: 5 posts per week op Facebook en Instagram uit de drie collecties met de lifestylefoto, om de beurt product, detail en 'welke kies jij?' (elke post eerst naar Jarne; gratis)",
    ai_visibility: "Elke maandag: aan ChatGPT, Perplexity en Claude de vragen stellen die mensen stellen, en kijken of RoamGem, de YouTube-kanalen en de Etsy-winkel genoemd worden (hoogstens €3 per maand)",
    youtube_captions: "Ondertitels (uit het script) zetten bij een video die al op YouTube staat (Jarne klikt in Video's)",
    youtube_sync: "Om de 6 uur: op de gekoppelde YouTube-kanalen kijken welke video's uit de bibliotheek al online staan, ze als geplaatst markeren en hun ondertitels erbij zetten",
    social_stats: "Om de 6 uur: volgers en per post de likes, reacties en weergaven op Instagram en Facebook ophalen voor het dashboard (alleen lezen)",
    youtube_link_shorts: "Na elke sync: elke Black Box-Short die online staat, krijgt de link van zijn lange video in de beschrijving (één keer per Short)",
    youtube_stats: "Om de 6 uur: de cijfers van de gekoppelde YouTube-kanalen en elke video ophalen voor het dashboard (alleen lezen)",
    video_publish: "Een goedgekeurde video online zetten: Instagram Reel en Facebook Reel op de eigen pagina van het bedrijf, YouTube Short op het eigen kanaal (alleen na Jarnes Approve, op het ingeplande uur)",
    youtube_upload: "Een video uit de bibliotheek op YouTube zetten met titel, beschrijving, tags en thumbnail (alleen na Jarnes Approve op Telegram)",
    video_check: "Eén video uit de bibliotheek controleren (tweede agent): geluid, loudness, geen piep, formaat, lengte, en of titel, beschrijving en hashtags kloppen met de notitie (een fractie van een cent)",
    video_autopost: "Elk uur om :50 (niet 01:00-06:30): video's van kanalen die zelf mogen plaatsen controleren; goed = ingepland zoals na Jarnes Approve, niet goed = naar Jarne met de redenen",
    video_overview: "Elke dag om 20:55: wat vandaag zelf online ging en wat de controle naar Jarne terugstuurde, als regels in het avondoverzicht (21:05)",
    seo_rewrite_all: "Alle Etsy-titels en tags herschrijven naar hoe kopers zoeken ('<beroep> gifts', 'for men', 'christmas sweatshirt'), in rondes van 40",
  },
  handlers: { marketing_review: marketingReview, run_play: runPlay, measure_plays: measurePlays, pinterest_pins: pinterestPins, meta_posts: metaPosts, seo_rewrite_all: seoRewriteAll, youtube_upload: (p, ctx) => uploadTask(p, ctx), ai_visibility: (_p, ctx) => runCheck(ctx), youtube_captions: (p, ctx) => captionsTask(p, ctx), youtube_sync: (p, ctx) => syncPostedTask(p, ctx), video_publish: (p, ctx) => publishVideoTask(p, ctx), youtube_stats: (p, ctx) => statsTask(p, ctx), youtube_link_shorts: (p, ctx) => linkShortsTask(p, ctx), social_stats: (p, ctx) => socialStatsTask(p, ctx),
    video_autopost: (p, ctx) => autopostTask(p, ctx), video_overview: (p, ctx) => dailyOverviewTask(p, ctx),
    video_check: async (p, { log, taskId }) => {
      const r = await checkVideo(String(p.videoUrl ?? ""), { target: (p.target as Target) ?? "youtube", caption: typeof p.caption === "string" ? p.caption : undefined, force: p.force === true });
      await log.info(`Videocontrole ${r.ok ? "✓" : "✗"} ${String(p.videoUrl)}${r.reasons.length ? `: ${r.reasons.join("; ")}` : ""}`, r, taskId);
      return r;
    } },
};

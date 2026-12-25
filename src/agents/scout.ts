// Scout: every day three new business ideas (Jarne, 30 Nov: only those), unrelated to what already runs,
// researched on the live web and shaped by Jarne's earlier votes. It never spends money and never
// changes code: "Build it" marks an idea for Claude Code to build in a session.
import { z } from "zod";
import { BUSINESSES } from "../businesses.js";
import { planWithStatus } from "../brain.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { askJson, askResearch } from "../lib/claude.js";
import { askGrok, isGrokConfigured } from "../lib/grok.js";
import { IDEA_KINDS, tasteDigest } from "../lib/ideas.js";
import { queueIdea } from "../lib/notify.js";
import { collectBriefingData, formatBriefing } from "./ceo.js";
import { rebuildSteer, runCalibration, runLab, runResearch, runRetro, runTrendScout, runUntil } from "./ideaLab.js";
import { analyseInbox } from "./ideaInbox.js";
import type { AgentDefinition, TaskContext } from "./types.js";

const ID = "scout";

const IdeasSchema = z.object({
  ideas: z.array(
    z.object({
      kind: z.enum(IDEA_KINDS),
      title: z.string(),
      summary: z.string(),
      whyNow: z.string(),
      money: z.string(),
      cost: z.string(),
      effort: z.string(),
      firstStep: z.string(),
      risks: z.string(),
      outsideBox: z.boolean(),
      sourceUrls: z.array(z.string()),
    }),
  ),
});

/** Jarne, 15 Dec ("Waarom geef je mij ideeën over België?"): every idea is broad and international, English-first. */
export const IDEA_AUDIENCE_RULE =
  "Audience rule (Jarne, 15 Dec): every idea is broad and international, English-first, for a large global audience " +
  "(English-speaking buyers worldwide, findable through Google, AI search or a big marketplace or app store). Never an idea " +
  "for Belgium/Flanders, the Netherlands, Czechia or any one small country or language only; no local laws, exams, " +
  "associations or local-language services as the core of the product.";

export const ABOUT_JARNE =
  "Jarne is a solo founder based in Europe. He runs an 'AI Agency Brain': Claude agents that run online businesses for him. " +
  "He has little time and a small budget, wants passive income that agents can run, and does not want his personal identity linked " +
  "to the shops. He does no sales work himself: no cold emails, calls or approaching customers (5 Dec). Rules: no fake reviews, fake users, spam, trademark copying or anything that risks an account ban; spending money " +
  "always needs his approval. " + IDEA_AUDIENCE_RULE;

/** What the Brain does today, for the researcher: businesses, numbers, open steps and the last ideas. */
async function brainSnapshot(): Promise<string> {
  const [briefing, plan, recent] = await Promise.all([
    collectBriefingData(),
    planWithStatus(),
    db.idea.findMany({ orderBy: { createdAt: "desc" }, take: 30, select: { title: true } }),
  ]);
  const businesses = BUSINESSES.map((b) => `- ${b.name} (${b.kind}${b.status === "stopped" ? ", stopped" : b.status === "parked" ? ", parked" : ""}): ${b.description}`).join("\n");
  const open = plan.filter((p) => p.status !== "done" && p.status !== "parked").map((p) => `- [${p.owner}] ${p.phase}: ${p.title}`).join("\n");
  return [
    `Businesses:\n${businesses}`,
    `Today's numbers and agents:\n${formatBriefing(briefing)}`,
    `Open steps in the plan:\n${open}`,
    `Ideas already proposed (do not repeat):\n${recent.map((r) => `- ${r.title}`).join("\n") || "- none yet"}`,
  ].join("\n\n");
}

async function decidedTaste(): Promise<string> {
  const decided = await db.idea.findMany({
    where: { status: { in: ["build", "later", "no", "done"] } },
    orderBy: { decidedAt: "desc" },
    take: 30,
    select: { title: true, status: true, feedback: true },
  });
  return tasteDigest(decided);
}

type Mode = { origin: "daily" | "weekly" | "topic"; count: number; focus: string };

async function scout(mode: Mode, { log, taskId }: TaskContext) {
  const [snapshot, taste] = await Promise.all([brainSnapshot(), decidedTaste()]);
  const today = new Date().toISOString().slice(0, 10);

  // Grok first: what people on X say right now (Claude cannot search X). Optional: Scout works without it.
  let xPulse = "";
  let xSources: string[] = [];
  if (isGrokConfigured()) {
    try {
      const g = await askGrok({
        agentId: ID,
        purpose: `scout_x_${mode.origin}`,
        xDays: 7,
        system: "You scan X (Twitter) for a small online company's owner. Report concrete posts, numbers and dates; say what is rising now. Be brief.",
        prompt: mode.origin === "daily"
          ? `Today: ${today}. Look at X posts from the last 7 days for new ways solo founders and small teams make money: new business models, ` +
            `niches that are rising, services people ask for, products that sell out, B2B gaps AI makes possible. Report concrete examples ` +
            `with numbers and dates, from any sector, in international English-speaking markets (not one small country). Leave out print-on-demand, Etsy, eBay, travel, crypto and YouTube.`
          : `Today: ${today}. The company: print-on-demand gifts on Etsy (shirts, hoodies, mugs, ornaments, printables), a road-trip planner app ` +
          `(RoamGem, Europe), eBay, and maybe coloring books on Amazon KDP. Look at X posts from the last 7 days and report: ` +
          `(1) gift and design trends, sayings and memes people want on shirts and mugs right now; (2) what Etsy and print-on-demand sellers ` +
          `say works (marketing, Etsy Ads, SEO, prices); (3) new tools, platforms or ways to earn money solo founders talk about; ` +
          `(4) one surprising opportunity. Focus on: ${mode.focus}`,
      });
      xPulse = g.text;
      xSources = g.sources;
    } catch (err) {
      await log.warn(`Grok (X) niet gelukt, Scout gaat verder zonder: ${(err as Error).message.slice(0, 200)}`, undefined, taskId);
    }
  }

  const research = await askResearch({
    agentId: ID,
    purpose: `scout_research_${mode.origin}`,
    // Reading the web is the costly part (~120k tokens): the mid model; the ideas keep the top model.
    model: config.models.mid,
    effort: "low",
    maxSearches: 4, // costs: 8 searches read ~170k tokens a run; Grok covers X now
    system:
      `You are Scout, the opportunity researcher of Jarne's AI Agency Brain. ${ABOUT_JARNE} ` +
      "Research on the live web and write concise notes with facts, numbers and dates. Prefer recent sources (last 3 months).",
    prompt:
      `Today: ${today}.\n\n${snapshot}\n\nJarne's earlier votes (learn his taste from them):\n${taste}\n\n` +
      (xPulse ? `What Grok found on X this week (check it, build on it):\n${xPulse}\n\n` : "") +
      `Research task: ${mode.focus}`,
  });

  const { ideas } = await askJson({
    agentId: ID,
    purpose: `scout_ideas_${mode.origin}`,
    effort: "medium",
    schema: IdeasSchema,
    system:
      `You are Scout. ${ABOUT_JARNE} Turn research notes into concrete, honest ideas Jarne can act on. ` +
      "Kinds: new_business (a new business the agents could run), grow (earn more from an existing business), " +
      "brain (make the Brain itself better: automate something manual, fix what keeps failing, a new agent or integration), " +
      "trend (a timely trend or season to ride). Be specific and realistic about money (a range), cost, effort (low/medium/high) " +
      "and risks; never promise income. The first step is something Jarne or the agents can do this week. " +
      "Write the idea text in Dutch for Jarne, short sentences; the product itself is English and international. sourceUrls only from the research notes. Jarne reads each idea on his phone in six lines " +
      "(12 Dec), so keep these fields short: summary one sentence (max 20 words); money a realistic amount per month and where " +
      "that number comes from (max 20 words); cost the euros and Jarne's own hours (max 12 words); risks one sentence (max 15 words). " +
      "Put longer detail in whyNow and firstStep.",
    prompt:
      `Research notes:\n${research.text}\n\nSources found:\n${research.sources.map((s) => `- ${s.title}: ${s.url}`).join("\n")}\n\n` +
      `Write exactly ${mode.count} ideas. ${mode.origin === "daily" ? "All of kind new_business, in three different sectors, none related to his current businesses; exactly one has outsideBox=true: something Jarne would not think of himself. " +
        // Jarne, 10 Dec: out of the box, what is coming up now, small gaps in the market; the first euro matters most.
        "Look for what is only now emerging (a new platform, rule, tool or habit of the last weeks), small gaps nobody serves well, " +
        "and things an AI agent team can build and run at near-zero cost. No generic ideas (dropshipping, a newsletter, an AI wrapper) " +
        "unless the notes show a specific, dated opening. For each idea say in whyNow what changed recently, and in money how many " +
        "days to the FIRST euro and through which exact payer; rank the ideas by the shortest honest time to the first euro." : ""}` +
      `\nJarne's votes so far:\n${taste}`,
  });

  for (const url of xSources) if (!research.sources.some((s) => s.url === url)) research.sources.push({ url, title: "X / Grok" });
  const known = new Set(research.sources.map((s) => s.url));
  const created = [];
  for (const raw of ideas.slice(0, mode.count)) {
    const i = mode.origin === "daily" ? asNewBusiness(raw) : raw;
    const sources = i.sourceUrls
      .filter((u) => known.has(u))
      .slice(0, 5)
      .map((url) => ({ url, title: research.sources.find((s) => s.url === url)?.title ?? "" }));
    created.push(
      await db.idea.create({
        data: {
          kind: i.kind,
          title: i.title,
          summary: i.summary,
          whyNow: i.whyNow,
          money: i.money,
          cost: i.cost,
          effort: i.effort,
          firstStep: i.firstStep,
          risks: i.risks,
          outsideBox: i.outsideBox,
          sources,
          origin: mode.origin,
        },
      }),
    );
  }

  // 12 Dec: no header message; each idea goes out in the short format with Ja / Nee / Later (lib/notify.ts), after the
  // quiet hours and within the daily cap; what does not fit waits as a line in the next digest and on the Ideeën page.
  for (const idea of created) await queueIdea(idea.id);
  await log.info(`Scout: ${created.length} idee(ën) (${mode.origin}): ${created.map((c) => c.title).join(" · ")}`, undefined, taskId);
  return { ideas: created.length };
}

/** Jarne, 30 Nov: the daily ideas are only new businesses, so every one is filed as such. */
export const asNewBusiness = <T extends { kind: string }>(i: T): T => ({ ...i, kind: "new_business" });

export const DAILY_FOCUS =
  "Three new businesses (Jarne, 30 Nov: only new business ideas). Jarne, 5 Dec: each one must be a website or web app like " +
  "RoamGem (the road-trip planner the Brain built): a small online product Claude can build in days to a few weeks, that then " +
  "runs itself, where people sign up and pay (subscription, one-off pass or credits; affiliate income only as an extra). " +
  "Goal: 50 to 100 paying users each, so 2 or 3 of them together give Jarne a living. Each must have nothing to do with what " +
  "already runs (not print-on-demand, Etsy, eBay, travel or road trips, copy-trading or crypto, YouTube cartoons or aviation " +
  "documentaries), and the three must be in different themes. Users must find it on their own: search engines and AI search " +
  "(ChatGPT, Perplexity), app/tool directories, shareable results, SEO pages per topic or city, communities where the product " +
  "itself is the post. No cold email, no cold outreach, no calls, no sales work by Jarne, no influencer deals he must negotiate. " +
  "Prefer: a clear painful problem people already search for, an existing competitor that proves people pay (and what it costs), " +
  "something AI makes much cheaper or better, low running cost per user, legal and honest, no account-ban risk, runnable by a solo founder anywhere " +
  "in the EU. Every idea is broad and international, English-first, for a large global audience; never for Belgium/Flanders " +
  "or one small country or language only. For each: what the site does in one sentence, who pays and how much, proof of demand (searches, competitors and their " +
  "prices, with sources), how users find it without Jarne, the build time and running cost, a realistic path to 50-100 paying " +
  "users, and the first step. Mark the most unusual one outsideBox=true.";

export const WEEKLY_FOCUS =
  "Review the Brain itself. From the numbers, agents, failures and open steps above: what is slow, what keeps failing, what does " +
  "Jarne still do by hand, which agent or integration is missing? Look on the web for tools, APIs or practices that would fix it. " +
  "Propose the 3 improvements with the biggest effect (kind 'brain' mostly). Any new business or growth idea in it is broad " +
  "and international, English-first, never for one small country.";

export const scoutAgent: AgentDefinition = {
  id: ID,
  name: "Ideeënlab (Scout)",
  phase: 1,
  businessId: null,
  description:
    "Het ideeënlab (15 dec): zoekt elke nacht op het web en op X naar bewijs van ongewone dingen die geld opbrachten, bedenkt elke ochtend ~20 ruwe ideeën, laat een criticus en een rechter met jouw smaak ze aanvallen, debatteert over de besten en pitcht er hoogstens 2. Leert elke dag van jouw stemmen en redenen (lessen: kandidaat, gehouden, vervallen), elke zondag een retro. Max €0,40 per dag.",
  dependsOn: ["database", "claude", "telegram"],
  handlers: {
    idea_research: (_p, ctx) => runResearch({ log: ctx.log, taskId: ctx.taskId }),
    idea_lab: (_p, ctx) => runLab({ origin: "daily", log: ctx.log, taskId: ctx.taskId }),
    // Jarne, 23 Dec: "blijf nadenken totdat ze mij op zijn minst 5 ideeën geven die erdoor geraken".
    // From chat only "instructions" arrive ("tot er 5 door zijn"): the first number there is the target.
    // `manual` comes only from the Ideeën page's "Start één run" (POST /api/idea-lab/run-once); the chat passes instructions only.
    idea_until: (p, ctx) => runUntil({ target: p.target ?? (typeof p.instructions === "string" ? p.instructions.match(/\d+/)?.[0] : undefined), maxRounds: p.maxRounds,
      manual: p.manual === true, budgetCents: p.budgetCents, log: ctx.log, taskId: ctx.taskId }),
    idea_retro: (_p, ctx) => runRetro({ log: ctx.log, taskId: ctx.taskId }),
    // Jarne's feedback (22 Dec) becomes "Jarne wil / wil niet" for the generator and the critic.
    idea_feedback_learn: (_p, ctx) => rebuildSteer({ log: ctx.log, taskId: ctx.taskId }),
    // Trend scouting and Jarne's lab inbox (22 Dec).
    trend_scout: (_p, ctx) => runTrendScout({ force: true, log: ctx.log, taskId: ctx.taskId }),
    idea_inbox: (p, ctx) => analyseInbox(String(p.id ?? ""), { log: ctx.log, taskId: ctx.taskId }),
    idea_calibrate: (p, ctx) => runCalibration({ legacy: p.legacy === true, reason: typeof p.reason === "string" ? p.reason.slice(0, 60) : undefined, log: ctx.log, taskId: ctx.taskId }),
    // From chat: the lab's daily run, or a run on Jarne's own direction ("instructions").
    daily_ideas: (p, ctx) => {
      const topic = typeof p.instructions === "string" ? p.instructions.trim().slice(0, 500) : "";
      return runLab({ origin: topic ? "topic" : "daily", topic: topic || undefined, log: ctx.log, taskId: ctx.taskId });
    },
    weekly_review: (_p, ctx) => scout({ origin: "weekly", count: 3, focus: WEEKLY_FOCUS }, ctx),
    think_about: (p, ctx) => {
      const raw = typeof p.topic === "string" ? p.topic : typeof p.instructions === "string" ? p.instructions : "";
      const topic = raw.trim().slice(0, 500);
      if (!topic) return Promise.resolve({ skipped: "geen onderwerp" });
      return runLab({ origin: "topic", topic, log: ctx.log, taskId: ctx.taskId });
    },
  },
  taskInfo: {
    idea_research: "Elke nacht om 04:17: eerst zoekvraag (gratis: wat veel mensen zoeken of vragen met weinig goede antwoorden), dan bewijsbank aanvullen (web + X): ongewone producten en bedrijven die geld opbrachten, met bedrag en bron",
    idea_lab: "Elke ochtend om 06:37: ~20 ruwe ideeën, criticus + jouw smaak, debat over de top 5, hoogstens 2 pitches (na 08:00 op Telegram)",
    idea_retro: "Elke zondag om 05:23: wat gepitcht werd tegen wat jij koos; lessen en richtlijnen bijwerken, scorebord",
    idea_until: "Op jouw vraag: ronde na ronde nieuwe ideeën uit telkens andere markten (hoogstens 1 juridisch per ronde), elke ronde leert van waarom de vorige faalden en zoekt voor de beste ideeën die alleen bewijs missen gericht wie al betaalt (max 5 per ronde), tot er 5 (of het gevraagde aantal) door alle poorten en het debat zijn; stopt na 12 rondes, bij €2 extra labbudget of als het dagbudget van de Brain bijna op is",
    idea_calibrate: "Elke zondag om 05:53 en na elke retro: de criticus op de ijkset (Crash Explainer en de Datawinkel moeten slagen, jouw afgewezen ideeën falen); waarschuwt en zet slechte richtlijnen terug",
    trend_scout: "Elke nacht (met het onderzoek) en vóór elk lab: gratis kijken wat nu doorbreekt op Product Hunt, Hacker News, Reddit en YouTube populair; de sterkste trends gaan in de bewijsbank",
    idea_inbox: "Een video of link die jij naar het lab stuurt (Ideeën-pagina of Telegram): beelden, gesproken tekst of pagina bekijken en een oordeel tegen de ideeënlat; antwoord in Telegram",
    idea_feedback_learn: "Na elke feedback van jou (getypt of ingesproken op Ideeën, of /waarom): \"Jarne wil / Jarne wil niet\" opnieuw samenvatten voor de bedenker en de criticus",
    daily_ideas: "Het ideeënlab nu draaien (in chat: optioneel een richting); hoogstens 2 pitches per dag",
    weekly_review: "Op vraag: wat is traag, gaat mis of doe je nog met de hand, en de 3 beste verbeteringen aan de Brain",
    think_about: "Op jouw vraag over één onderwerp: eerst bewijs zoeken, dan het lab (kandidaten, criticus, debat), hoogstens 2 pitches",
  },
  // idea_until spends only within the lab's extra cap (max €3) and stops at 80% of the Brain's daily API budget.
  chatTasks: ["daily_ideas", "think_about", "idea_until"],
  maxAttempts: { daily_ideas: 2, weekly_review: 2, think_about: 2, idea_research: 2, idea_lab: 2, idea_retro: 2, idea_calibrate: 2, idea_feedback_learn: 2, trend_scout: 2, idea_inbox: 2, idea_until: 2 },
};

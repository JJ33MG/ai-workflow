// The marketing & SEO strategists (Jarne, 15 Dec: "voor elk bedrijf een marketingstrategie ... altijd zichzelf blijven
// verbeteren ... altijd de SEO upgraden"): one learning agent per business with a site or store listing, derived from
// src/businesses.ts (lib/siteMarketing.ts), on the shared learning loop (lib/learningLoop.ts):
//   mkt_daily    the site's technical SEO for free (robots, sitemap, a capped sample of its own pages, broken internal links;
//                for the Datawinkel its public Store listings) -> scoreboard (+ the business's own numbers from the agent that
//                measures them) and an audit snapshot when it changed; Jarne's decisions on proposals; one research lens;
//                the first strategy draft (cheap model) when there is none
//   mkt_propose  Wed+Sat: generator -> hard gates -> critic -> at most 3 concrete, testable improvements with exact texts;
//                since 22 Dec (Autonomy widened) every one is approved "after check" on every site and listing and
//                waits in the queue for the work blocks (GET /api/marketing/queue), which execute it flawlessly (tests,
//                screenshots, live check, rollback); only proposals stored before then can still wait for Jarne's tap
//   mkt_retro    Sun: implemented proposals measured against the week before (KPI average), lessons only from real results
//                and at most one signal per lesson per week (so a lesson needs two separate weeks), the loop's retro, the
//                strategy revised only when the critic passes it, one digest line
// It never edits a site or listing, never posts, never spends. RoamGem's strategy stays with roamgem-growth (SHARED_STRATEGY):
// this agent adds the site and SEO work beside it. Claude spend capped per agent per day (learn.<id>.settings, €0.15).
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { SiteDef } from "../businesses.js";
import { businessById, statusLine } from "../businesses.js";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { isoWeek } from "../lib/economics.js";
import type { Signal } from "../lib/ideaLab.js";
import {
  LoopCapReached, type LoopAgent, type LoopDeps, type DesignExtra, type ExperimentIn, advanceExperiments, markApplied, assertLoopCap, keepExperimenting, currentDoc, dayKey, docHistory, learnSignals, loopGuidance, loopLessons, loopView, metricAverage,
  realLoopDeps, recordMetrics, registerLoopAgent, registerLoopExecutor, runLoopResearch, runLoopRetro, saveDoc, scoreboardOf, seedLoopLessons, spentToday, verdictOf,
  JSON_ROOM,
} from "../lib/learningLoop.js";
import { type BingSnapshot, bingKey, bingKeyOf, bingLines, bingMetrics, fetchBingSite, snapshotOf } from "../lib/bingWebmaster.js";
import { toDigest } from "../lib/notify.js";
import { colleagueNotes, onPitchApproval, openPitch, pitchesToTeam, shareProposal } from "../lib/overleg.js";
import { type ListingAudit, type PageAudit, type SiteSummary, ISSUE_NL, auditFingerprint, auditMetrics, siteSummary } from "../lib/siteAudit.js";
import { auditListings, crawlSite, fetchListings } from "../lib/siteFetch.js";
import {
  CRITIC_MIN, CandidateSchema, EXPERIMENT_HINTS, KIND_NL, MKT_KEEP_RUNNING, ROUTIFY_STATS_SETTING, type ChannelStatsLike, channelMetrics, MKT_APPROVAL_KIND, MKT_PREFIX, type MarketingStrategy, NUMBERS_FROM, PER_RUN, ProposalCriticSchema, SHARED_STRATEGY,
  type SiteBusiness, type SiteProposal, StrategyCriticSchema, StrategySchema, aboutFor, cleanStrategy, hardLessonsFor, hostOf, kpisFor, lensesFor, proposalGates,
  shapeProposal, siteBusinesses, PLOTFLIGHT_ORDERS_SETTING, plotflightNumbers,
} from "../lib/siteMarketing.js";
import type { AgentDefinition, TaskContext } from "./types.js";

export const SITES: SiteBusiness[] = siteBusinesses();
export const MKT_LOOPS: Record<string, LoopAgent> = Object.fromEntries(SITES.map((s) => [s.agentId, registerLoopAgent({
  id: s.agentId, businessId: s.businessId, name: `Marketing & SEO ${s.name}`, about: aboutFor(s), kpis: kpisFor(s), lenses: lensesFor(s), hardLessons: hardLessonsFor(s), roles: ["marketing", "seo"],
})]));
registerLoopExecutor();

const ROOT = path.resolve(".");
const DAY = 86_400_000;
/** At most this many new proposals per agent in 7 days (two runs of PER_RUN). */
export const PER_WEEK = 6;
export type Opts = { now?: Date; deps?: LoopDeps; fetchFn?: typeof fetch; log?: TaskContext["log"]; taskId?: string; root?: string; team?: boolean };

export const siteOf = (agentId: string) => SITES.find((s) => s.agentId === agentId) ?? null;

// ---------- the proposal store (one setting per agent) ----------

export const proposalsKey = (agentId: string) => `mkt.${agentId}.proposals`;
export const loadProposals = async (agentId: string) => (await getSetting<SiteProposal[]>(proposalsKey(agentId))) ?? [];
const saveProposals = (agentId: string, list: SiteProposal[]) => setSetting(proposalsKey(agentId), list.slice(-200));

/** Changes one proposal by id (ids are "<agentId>~<random>"); throws when it is not there or the move is not allowed. */
export async function updateProposal(id: string, change: (p: SiteProposal) => SiteProposal | string): Promise<SiteProposal> {
  const agentId = id.split("~")[0];
  if (!siteOf(agentId)) throw new Error("Voorstel niet gevonden");
  const list = await loadProposals(agentId);
  const i = list.findIndex((p) => p.id === id);
  if (i < 0) throw new Error("Voorstel niet gevonden");
  const next = change(list[i]);
  if (typeof next === "string") throw new Error(next);
  list[i] = next;
  await saveProposals(agentId, list);
  return next;
}

export const approveProposal = (id: string, by: string, now = new Date()) =>
  updateProposal(id, (p) => (p.status !== "proposed" ? `Voorstel staat op "${p.status}"` : { ...p, status: "approved", approvedAt: now.toISOString(), approvedBy: by.slice(0, 40) }));

export async function rejectProposal(id: string, by: string, now = new Date()) {
  const p = await updateProposal(id, (x) => (x.status !== "proposed" && x.status !== "approved" ? `Voorstel staat op "${x.status}"` : { ...x, status: "rejected", approvedBy: by.slice(0, 40), measuredAt: now.toISOString() }));
  await learnSignals(p.agentId, [{ key: p.lessonKey, dir: "against", why: `Jarne wees "${p.proposed.slice(0, 60)}" af` }], "votes", now);
  return p;
}

/**
 * The work block (or Jarne) marks an approved proposal as implemented; the retro measures it from then on. A proposal made
 * for a running experiment starts that experiment's clock instead (baseline, end date: markApplied); the experiment measures it.
 */
export async function markDone(id: string, note: string, now = new Date()) {
  const p = await updateProposal(id, (x) => (x.status !== "approved" ? `Alleen een goedgekeurd voorstel kan klaar zijn (nu "${x.status}")` : { ...x, status: "done", doneAt: now.toISOString(), doneNote: note.trim().slice(0, 300) || null }));
  if (p.experimentId) {
    try { await markApplied(p.experimentId, note.trim() || `voorstel ${p.id} uitgevoerd`, now); } catch { /* the test already ended: the proposal stays done */ }
  }
  return p;
}

/**
 * A page-text test of a marketer goes to the work block as a proposal with the exact text, approved "after check"
 * (Autonomy widened, 22 Dec: perfect, tested, screenshots, live check, rollback), never as a silent change. Its experiment
 * measures it once the work block marks it done. Other levers (prompt, sources: the code; caption: the video work blocks)
 * need no site proposal. Safe to re-run: one proposal per experiment.
 */
export async function proposalForExperiment(s: SiteBusiness, exp: { id: string }, e: ExperimentIn, extra: DesignExtra, now: Date): Promise<SiteProposal | null> {
  if (e.lever !== "page_text") return null;
  const list = await loadProposals(s.agentId);
  const had = list.find((p) => p.experimentId === exp.id);
  if (had) return had;
  const host = hostOf(s.site);
  let onSite = false;
  try { const h = new URL(extra.page ?? "").hostname; onSite = h === host || h.endsWith(`.${host}`); } catch { onSite = false; }
  const page = onSite ? extra.page! : s.site.url;
  const p: SiteProposal = {
    id: `${s.agentId}~x${exp.id.slice(-10)}`, agentId: s.agentId, businessId: s.businessId, kind: "content", page, current: extra.current?.slice(0, 2000) ?? null,
    proposed: `${(e.variants ?? [])[0] ?? e.action}\n\n(Test: ${e.action})`.slice(0, 4000), targetQuery: null,
    why: `${e.hypothesis} Test "${e.title}" meet ${e.metric}; de klok start pas als dit voorstel klaar is gemeld.`.slice(0, 600), metric: e.metric, size: "small",
    evidenceUrls: [], lessonKey: e.lessonKey ?? `taste-exp-${exp.id.slice(-8)}`, lessonRule: e.lessonRule ?? "", critic: "", score: 0, autonomy: "after-check",
    status: "approved", createdAt: now.toISOString(), approvalId: null, approvedAt: now.toISOString(), approvedBy: "autonomie (test, na controle)",
    doneAt: null, doneNote: null, measuredAt: null, baseline: null, result: null, liftPct: null, verdict: null, experimentId: exp.id,
  };
  await saveProposals(s.agentId, [...list, p]);
  return p;
}

/** Jarne's taps on Telegram: the batch approval decides every proposal in it that still waits. */
async function syncDecisions(agentId: string, now: Date) {
  const list = await loadProposals(agentId);
  const out = { approved: 0, rejected: 0 };
  const signals: Signal[] = [];
  for (const p of list.filter((x) => x.status === "proposed" && x.approvalId)) {
    const a = await db.approval.findUnique({ where: { id: p.approvalId! }, select: { status: true } });
    if (a?.status === "rejected") { p.status = "rejected"; p.approvedBy = "telegram"; out.rejected++; signals.push({ key: p.lessonKey, dir: "against", why: `Jarne wees "${p.proposed.slice(0, 60)}" af` }); }
    else if (a && ["approved", "executed"].includes(a.status)) { p.status = "approved"; p.approvedAt = now.toISOString(); p.approvedBy = "telegram"; out.approved++; }
  }
  if (out.approved || out.rejected) await saveProposals(agentId, list);
  await learnSignals(agentId, signals, "votes", now);
  return out;
}

let executorOn = false;
/** Jarne's Approve tap on the batch: every proposal in it that still waits is approved (nothing is changed on a site). */
export function registerMarketingExecutor() {
  if (executorOn) return;
  executorOn = true;
  registerApprovalExecutor(MKT_APPROVAL_KIND, async (payload) => {
    const ids = Array.isArray(payload.ids) ? payload.ids.map(String) : [];
    let n = 0;
    for (const id of ids) { try { await approveProposal(id, "telegram"); n++; } catch { /* already decided */ } }
    return `${n} voorstel(len) goedgekeurd; de werkblokken voeren ze uit (wachtrij op het dashboard, Marketing & SEO).`;
  });
}
registerMarketingExecutor();

// A batch that went through the team: the approval made from the revised plan is tied to the proposals that still wait,
// so Jarne's reject on Telegram reaches them at the next nightly step; nothing is sent when he decided them all already.
onPitchApproval(MKT_APPROVAL_KIND, {
  stillOpen: async (p) => {
    const ids = Array.isArray(p.ids) ? p.ids.map(String) : [];
    const list = ids.length ? await loadProposals(ids[0].split("~")[0]) : [];
    return list.some((x) => ids.includes(x.id) && x.status === "proposed");
  },
  attach: async (approvalId, p) => {
    const ids = Array.isArray(p.ids) ? p.ids.map(String) : [];
    if (!ids.length) return;
    const agentId = ids[0].split("~")[0];
    const list = await loadProposals(agentId);
    let n = 0;
    for (const x of list) if (ids.includes(x.id) && x.status === "proposed" && !x.approvalId) { x.approvalId = approvalId; n++; }
    if (n) await saveProposals(agentId, list);
  },
});

// ---------- evidence: the site's technical SEO ----------

interface ActorEntry { slug?: string }
const readmeOf = (root: string) => (slug: string) => {
  const f = path.join(root, "productions/apify", slug, "README.md");
  try { return existsSync(f) ? readFileSync(f, "utf8") : null; } catch { return null; }
};

/** Keywords a listing should carry: the strategy's target queries, else the words of its title. */
const keywordsOf = (strategy: MarketingStrategy | null, fallback: string) =>
  strategy?.seo.targetQueries.length ? strategy.seo.targetQueries : fallback.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3).slice(0, 6);

export interface Audit {
  at: string; site: SiteDef; summary: SiteSummary; pages: (PageAudit | ListingAudit)[]; broken: { url: string; status: number; from: string }[];
  linksChecked: number; listings?: { slug: string; url: string; users30d: number | null; runs: number | null }[]; errors?: string[];
}

export async function runAudit(s: SiteBusiness, o: { now: Date; fetchFn?: typeof fetch; root?: string }): Promise<{ audit: Audit; extra: Record<string, number | null> }> {
  if (s.site.kind === "store-listing") {
    const root = o.root ?? ROOT;
    let slugs: string[] = [];
    try { slugs = (JSON.parse(readFileSync(path.join(root, "productions/apify/actors.json"), "utf8")) as ActorEntry[]).map((e) => e.slug ?? "").filter(Boolean); } catch { slugs = []; }
    const { listings, errors } = await fetchListings(s.site.owner ?? "", slugs, { fetchFn: o.fetchFn });
    const strat = (await currentDoc<MarketingStrategy>(s.agentId, "strategy"))?.body ?? null;
    const pages = listings.map((l) => auditListings([l], readmeOf(root), keywordsOf(strat, l.title))[0]);
    const summary = siteSummary(pages, { sitemapPages: null, broken: [], siteIssues: listings.length ? [] : [{ code: "listing-missing", severity: "high" }] });
    const sum = (k: "users30d" | "runs") => (listings.some((l) => l[k] != null) ? listings.reduce((a, l) => a + (l[k] ?? 0), 0) : null);
    return {
      audit: { at: o.now.toISOString(), site: s.site, summary, pages, broken: [], linksChecked: 0, listings: listings.map((l) => ({ slug: l.slug, url: l.url, users30d: l.users30d, runs: l.runs })), errors },
      extra: { listings_public: errors.length && !listings.length ? null : listings.length, users_30d: sum("users30d"), runs_total: sum("runs") },
    };
  }
  const r = await crawlSite(s.site, { fetchFn: o.fetchFn, maxPages: 25, maxLinkChecks: 40 });
  const summary = siteSummary(r.pages, { sitemapPages: r.sitemapPages, broken: r.broken, siteIssues: r.siteIssues });
  return { audit: { at: o.now.toISOString(), site: s.site, summary, pages: r.pages, broken: r.broken.slice(0, 50), linksChecked: r.linksChecked }, extra: {} };
}

/** The business's own numbers, the latest value (last 3 days) the measuring agent recorded. */
async function ownNumbers(s: SiteBusiness, now: Date): Promise<Record<string, number | null>> {
  // PlotFlight: its own order list (setting plotflight.orders); real requests only, never our example.com checks.
  if (s.businessId === "plotflight") return plotflightNumbers(await getSetting<unknown>(PLOTFLIGHT_ORDERS_SETTING), now);
  const from = NUMBERS_FROM[s.businessId];
  if (!from) return {};
  // RoamGem: visits and trips per source from its own /api/stats (stored hourly by the routify agent), what tests move.
  const out: Record<string, number | null> = s.businessId === "roadgem" ? channelMetrics(await getSetting<ChannelStatsLike>(ROUTIFY_STATS_SETTING), now) : {};
  for (const k of from.kpis) {
    const row = await db.learnMetric.findFirst({ where: { agentId: from.agentId, kpi: k.key, day: { gte: dayKey(new Date(now.getTime() - 3 * DAY)), lte: dayKey(now) } }, orderBy: { day: "desc" } });
    out[k.key] = row?.value ?? null;
  }
  return out;
}

// ---------- the strategy ----------

/** The strategy this business is marketed by: its own, or the one another agent keeps (RoamGem: roamgem-growth). */
export async function strategyOf(s: SiteBusiness) {
  const from = SHARED_STRATEGY[s.businessId] ?? s.agentId;
  const d = await currentDoc<Record<string, unknown>>(from, "strategy");
  return d ? { ...d, from, shared: from !== s.agentId } : null;
}

function strategyText(st: Awaited<ReturnType<typeof strategyOf>>): string {
  if (!st) return "No strategy yet.";
  const b = st.body as Partial<MarketingStrategy> & { channels?: { name: string; why?: string; role?: string }[] };
  return [`Strategy v${st.version}${st.shared ? ` (kept by ${st.from})` : ""}: ${String(b.summary ?? "").slice(0, 800)}`,
    b.positioning ? `Positioning: ${b.positioning}` : "",
    b.channels?.length ? `Channels: ${b.channels.map((c) => c.name).join(", ")}` : "",
    b.seo ? `Target queries: ${b.seo.targetQueries.join("; ")}\nPage ideas: ${b.seo.pageIdeas.join("; ")}` : ""].filter(Boolean).join("\n");
}

async function draftStrategy(s: SiteBusiness, o: { now: Date; deps: LoopDeps; reason: string; prev: MarketingStrategy | null; context: string }) {
  const loop = MKT_LOOPS[s.agentId];
  const bank = await db.learnEvidence.findMany({ where: { agentId: s.agentId }, orderBy: { createdAt: "desc" }, take: 40 });
  const guide = await loopGuidance(s.agentId);
  await assertLoopCap(s.agentId, "de strategie", o.now, o.deps);
  const next = await o.deps.json({ agentId: s.agentId, businessId: s.businessId, purpose: `${s.agentId}_strategy`, model: config.models.cheap, effort: "low", schema: StrategySchema, maxTokens: JSON_ROOM.strategy,
    system: `You are the marketing and SEO strategist of ONE business: ${loop.about}\nWrite the marketing strategy for THIS business only: who buys, where they look, ` +
      "how to position it, the channels ranked for this business (search/SEO first where people search for it), target search queries, page ideas and technical SEO. " +
      `Broad and international, English-first. Never invent numbers; our own numbers beat benchmarks. Organic first. Write in Dutch, queries in English.\n\n${guide.generator}`,
    prompt: `${o.context}\n\nEvidence bank:\n${bank.map((b) => `- ${b.claim}${b.numbers ? ` [${b.numbers}]` : ""} ${b.url}`).join("\n") || "- empty"}\n\n` +
      `Previous strategy (JSON):\n${o.prev ? JSON.stringify(o.prev).slice(0, 5000) : "none: write the first version"}\n\n` +
      `Return the full strategy. channels: rank 1 = most important, kpi = one of ${loop.kpis.map((k) => k.key).join(", ")} or "". sources: URLs from the evidence bank only. ` +
      "Change only what the evidence or numbers justify." });
  return cleanStrategy(next, { bankUrls: new Set(bank.map((b) => b.url)), kpis: loop.kpis });
}

// ---------- context for the prompts ----------

async function context(s: SiteBusiness, now: Date) {
  const board = await scoreboardOf(MKT_LOOPS[s.agentId], now);
  const audit = (await currentDoc<Audit>(s.agentId, "seo"))?.body ?? null;
  const st = await strategyOf(s);
  const worst = audit ? [...audit.pages].sort((a, b) => a.score - b.score).slice(0, 12) : [];
  const done = (await loadProposals(s.agentId)).filter((p) => ["done", "kept", "dropped"].includes(p.status)).slice(-8);
  let dwFixes = "";
  if (s.businessId === "apify-store") {
    const pm = await getSetting<{ items?: { slug: string; fixes: string[] }[] }>("datawinkel.postmortem");
    dwFixes = (pm?.items ?? []).map((p) => `- ${p.slug}: ${p.fixes.join(" | ")}`).join("\n");
  }
  return [
    `Business: ${aboutFor(s)}\nSite: ${s.site.url} (${s.site.kind}); money pages: ${(s.site.moneyPaths ?? []).join(", ") || "-"}`,
    strategyText(st),
    `Our numbers (last 7 days vs 7 before):\n${board.map((k) => `- ${k.key} (${k.label}): ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}`).join("\n")}`,
    audit ? `Last SEO check (${audit.at.slice(0, 10)}): score ${audit.summary.score ?? "?"}, basics ok ${audit.summary.basicsOkPct ?? "?"}%, ${audit.summary.brokenLinks} broken links, ` +
      `sitemap ${audit.summary.sitemapPages ?? "none"} pages.\nSite issues: ${audit.summary.siteIssues.map((i) => i.code).join(", ") || "none"}\n` +
      `Most common issues: ${audit.summary.topIssues.map((i) => `${i.code} x${i.count}`).join(", ") || "none"}\nWeakest pages:\n` +
      worst.map((p) => `- ${p.url} (score ${p.score}) title: "${p.title ?? ""}" | description: "${(p.description ?? "").slice(0, 170)}" | h1: "${p.h1 ?? ""}" | issues: ${p.issues.map((i) => `${i.code}${i.detail ? ` (${i.detail})` : ""}`).join(", ") || "none"}`).join("\n") +
      (audit.broken.length ? `\nBroken links: ${audit.broken.slice(0, 8).map((b) => `${b.url} (${b.status}, from ${b.from})`).join("; ")}` : "")
      : "No SEO check yet.",
    bingLines(await bingOf(s)),
    // 29 Dec: the same topic list as the RoamGem YouTube coach (a route that scores there gets a cost page).
    await (await import("../moneyChain.js")).topicBlock(s.businessId, now),
    dwFixes ? `The Datawinkel agent's weekly post-mortem against the Store leaders:\n${dwFixes}` : "",
    done.length ? `Implemented proposals and what they did:\n${done.map((p) => `- [${p.status}] ${KIND_NL[p.kind] ?? p.kind} ${p.page ?? ""}: ${p.proposed.slice(0, 100)}${p.verdict ? ` (${p.verdict})` : ""}`).join("\n")}` : "",
  ].filter(Boolean).join("\n\n");
}

// ---------- the three jobs ----------

/** When the free check last ran for this agent (the audit doc only gets a new version when something changed). */
export const checkedKey = (agentId: string) => `mkt.${agentId}.checkedAt`;

/**
 * The free part of the nightly step (Jarne, 21 Dec: "alle cijfers minstens 2-3 keer per dag"): the SEO check of our own
 * pages or listings and the KPIs, no model, no research. Runs at night inside mkt_daily and by itself as mkt_check at
 * 11:xx and 17:xx. Safe to re-run: metrics one per KPI per day, the audit a new version only when it changed.
 */
export async function runSiteCheck(s: SiteBusiness, o: Opts & { env?: Record<string, string | undefined>; bingFetch?: typeof fetch } = {}) {
  const now = o.now ?? new Date();
  const { audit, extra } = await runAudit(s, { now, fetchFn: o.fetchFn, root: o.root });
  const bing = await refreshBing(s, { now, env: o.env, fetchFn: o.bingFetch });
  const recorded = await recordMetrics(s.agentId, { ...auditMetrics(audit.summary), ...extra, ...(await ownNumbers(s, now)), ...(bing?.summary ? bingMetrics(bing.summary) : {}) },
    { now, source: s.site.kind === "website" ? hostOf(s.site) : "Apify public API" });
  const prev = await currentDoc<Audit>(s.agentId, "seo");
  const changed = !prev || auditFingerprint(prev.body.summary, prev.body.pages) !== auditFingerprint(audit.summary, audit.pages);
  const auditVersion = changed ? await saveDoc(s.agentId, "seo", audit, `SEO-check: score ${audit.summary.score ?? "?"}, ${audit.summary.checked} pagina's`) : null;
  await setSetting(checkedKey(s.agentId), now.toISOString());
  return { audit, recorded, auditVersion };
}

/** The site's last Bing numbers (setting seo.bing.<host>), or null without a key or a website. */
export const bingOf = async (s: SiteBusiness) => (s.site.kind === "website" ? getSetting<BingSnapshot>(bingKeyOf(hostOf(s.site))) : null);

/**
 * Real search data (22 Dec): Bing Webmaster Tools for a website, with the check (3 times a day: the night step, 11:xx and
 * 17:xx). Without a key nothing runs. A failure (site not in the account, network) is stored as such, never the key, and
 * never fails the check; the last good numbers stay in the scoreboard.
 */
export async function refreshBing(s: SiteBusiness, o: { now: Date; env?: Record<string, string | undefined>; fetchFn?: typeof fetch }): Promise<BingSnapshot | null> {
  const k = bingKey(o.env ?? process.env);
  if (!k || s.site.kind !== "website") return null;
  const host = hostOf(s.site);
  let snap: BingSnapshot;
  try {
    snap = snapshotOf(host, k.name, o.now, { data: await fetchBingSite(host, k.key, o.fetchFn ?? fetch) });
  } catch (err) {
    snap = snapshotOf(host, k.name, o.now, { error: String((err as Error).message ?? err).split(k.key).join("***") });
  }
  await setSetting(bingKeyOf(host), snap);
  return snap;
}

/** The nightly step: the free check, then decisions, research and (once) the first strategy. Safe to re-run. */
export async function runSiteDaily(s: SiteBusiness, o: Opts = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  const loop = MKT_LOOPS[s.agentId];
  await seedLoopLessons(loop);
  const { audit, recorded, auditVersion } = await runSiteCheck(s, { ...o, now });
  const decisions = await syncDecisions(s.agentId, now);
  // Experiment without asking (Jarne, 22 Dec): always one test running (page texts via a work block, prompts, sources).
  const tests = await advanceExperiments(s.agentId, now);
  // 22 Dec: three at once (each on its own metric), a page-text test handed to the work block as an exact proposal.
  const hint = EXPERIMENT_HINTS[s.businessId];
  const experiment = await keepExperimenting(loop, { now, deps, context: `${await context(s, now)}${hint ? `\n\n${hint}` : ""}`, log: o.log, taskId: o.taskId,
    keep: MKT_KEEP_RUNNING, onStart: async (exp, e, extra) => { await proposalForExperiment(s, exp, e, extra, now); } });
  const research = await runLoopResearch(loop, { now, deps, log: o.log, taskId: o.taskId });
  let strategyVersion: number | null = null;
  if (!SHARED_STRATEGY[s.businessId] && !(await currentDoc(s.agentId, "strategy"))) {
    try {
      const first = await draftStrategy(s, { now, deps, reason: "eerste versie", prev: null, context: await context(s, now) });
      strategyVersion = await saveDoc(s.agentId, "strategy", first, "eerste versie uit de bedrijfsdefinitie, de SEO-check en het eerste bewijs");
    } catch (err) {
      if (!(err instanceof LoopCapReached)) throw err;
      await o.log?.warn(`${loop.name}: geen strategie, ${err.message}`, undefined, o.taskId);
    }
  }
  const result = { recorded, score: audit.summary.score, checked: audit.summary.checked, auditVersion, decisions, tests, experiment, research: { lens: research.lens.slice(0, 80), added: research.added }, strategyVersion };
  await o.log?.info(`${loop.name}: SEO-score ${audit.summary.score ?? "?"} over ${audit.summary.checked} pagina's, ${audit.summary.brokenLinks} kapotte links, ${research.added} nieuw bewijs${auditVersion ? `, check v${auditVersion}` : ""}${strategyVersion ? `, strategie v${strategyVersion}` : ""}`, result, o.taskId);
  return result;
}

/** Wednesday and Saturday: at most PER_RUN improvements (PER_WEEK a week), all to the work-block queue after the check. */
export async function runSitePropose(s: SiteBusiness, o: Opts = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  const loop = MKT_LOOPS[s.agentId];
  await seedLoopLessons(loop);
  const all = await loadProposals(s.agentId);
  const left = Math.min(PER_RUN, PER_WEEK - all.filter((p) => !p.experimentId && Date.parse(p.createdAt) >= now.getTime() - 7 * DAY).length);
  if (left <= 0) return { proposed: [] as string[], skipped: "weeklimiet voorstellen bereikt" };
  try {
    await assertLoopCap(s.agentId, "het bedenken van verbeteringen", now, deps);
    const lessons = await loopLessons(s.agentId);
    const guide = await loopGuidance(s.agentId);
    const bank = await db.learnEvidence.findMany({ where: { agentId: s.agentId }, orderBy: { createdAt: "desc" }, take: 30 });
    const bankUrls = new Set(bank.map((b) => b.url));
    const colleagues = await colleagueNotes(s.agentId, now);
    const ctx = `${await context(s, now)}${colleagues ? `\n\n${colleagues}` : ""}`;
    const listing = s.site.kind === "store-listing";
    const kinds = listing ? "listing-title, listing-description, readme, new-page (a use-case page or tutorial elsewhere that links to the listing)" :
      "title, meta-description, h1, internal-link, structured-data, new-page, content, technical";
    const gen = await deps.json({ agentId: s.agentId, businessId: s.businessId, purpose: `${s.agentId}_propose`, model: config.models.cheap, effort: "medium", schema: CandidateSchema, maxTokens: JSON_ROOM.propose,
      system: `You improve ONE business's ${listing ? "store listings" : "website"} for search and buyers: ${loop.about}\nConcrete, small, testable changes with the EXACT new text ` +
        `(a title is the full new title, a meta description the full text, a new page its URL path, target query and outline). Honest, no tricks. English texts.\n\n${guide.generator}`,
      prompt: `${ctx}\n\nEvidence bank:\n${bank.map((b) => `- ${b.claim}${b.numbers ? ` [${b.numbers}]` : ""} ${b.url}`).join("\n") || "- empty"}\n\n` +
        `Open and past proposals (never repeat):\n${all.slice(-30).map((p) => `- [${p.status}] ${p.kind} ${p.page ?? ""}: ${p.proposed.slice(0, 90)}`).join("\n") || "- none"}\n\n` +
        `Propose 5 improvements. kind: one of ${kinds}. page: the full URL it changes (${listing ? "the listing's apify.com URL" : `on ${hostOf(s.site)}`}), or for new-page the new URL. ` +
        `current: the text now (from the check), proposed: the exact new text or the change. metric: one of ${loop.kpis.map((k) => k.key).join(", ")}. ` +
        `size: small (a text or a link) or big (a visible design or structure change). evidenceUrls only from the evidence bank. lessonKey "taste-<slug>" and lessonRule (Dutch) = what we learn if it works.` });
    const open = all.filter((p) => ["proposed", "approved", "done"].includes(p.status));
    const cands = gen.proposals.slice(0, 6).map((c, i) => ({ i, c, gates: [] as string[], score: 0, attack: "" }));
    for (const x of cands) x.gates = proposalGates(x.c, { sb: s, kpis: loop.kpis, open: [...open, ...cands.filter((y) => y.i < x.i && !y.gates.length).map((y) => ({ kind: y.c.kind, page: y.c.page.trim() || null, proposed: y.c.proposed }))], lessons });
    const alive = cands.filter((x) => !x.gates.length);
    if (alive.length) {
      await assertLoopCap(s.agentId, "de criticus", now, deps);
      const crit = await deps.json({ agentId: s.agentId, businessId: s.businessId, purpose: `${s.agentId}_critic`, model: config.models.cheap, effort: "medium", schema: ProposalCriticSchema, maxTokens: JSON_ROOM.critic,
        system: `You are the harsh critic of SEO and site changes. Most changes do nothing measurable. Attack: does it help a searcher or buyer of THIS business, does it match what people search, is the text honest and better than now, can we measure it, does it break a rule?\n\n${guide.critic}`,
        prompt: `${ctx.slice(0, 4000)}\n\nCandidates:\n${alive.map((x) => `#${x.i} ${JSON.stringify(x.c)}`).join("\n")}\n\nFor each index: attack (one Dutch sentence), score 0-10, verdict pass/fail.` });
      for (const x of alive) {
        const r = crit.reviews.find((y) => y.index === x.i);
        if (!r) { x.gates.push("niet beoordeeld"); continue; }
        x.score = r.score; x.attack = r.attack.slice(0, 400);
        if (r.verdict === "fail" || r.score < CRITIC_MIN) x.gates.push("verloor van de criticus");
      }
    }
    const chosen = cands.filter((x) => !x.gates.length).sort((a, b) => b.score - a.score).slice(0, left);
    const made = chosen.map((x) => shapeProposal(x.c, { id: `${s.agentId}~${randomUUID().slice(0, 8)}`, agentId: s.agentId, businessId: s.businessId, critic: x.attack, score: x.score, now, bankUrls }));
    const forJarne = made.filter((p) => p.status === "proposed");
    // Big proposals go through the team first (Overleg pitch: colleagues and the CEO agent give their opinion, the
    // strategist revises, then ONE approval with the revised plan and the thread link; 24 hours without the team: the
    // original). Since 22 Dec autonomyOf sends every proposal to the queue after the check, so this path stays empty
    // unless the rule narrows again; after-check proposals are only shared.
    const team = o.team ?? (deps === realLoopDeps && (await pitchesToTeam()));
    let threadId: string | null = null;
    if (forJarne.length) {
      const title = `${loop.name}: ${forJarne.length} verbetering(en) voor ${s.site.kind === "website" ? hostOf(s.site) : "de Store-listings"}`.slice(0, 120);
      const details = forJarne.map((p, n) => `${n + 1}. ${KIND_NL[p.kind] ?? p.kind}${p.page ? ` op ${p.page}` : ""}: ${p.proposed.slice(0, 160)}${p.targetQuery ? ` (zoekvraag: ${p.targetQuery})` : ""}`).join("\n").slice(0, 900) +
        "\nNiets wordt zelf veranderd: na je akkoord voert een werkblok het uit, de agent meet het effect.";
      const payload = { agentId: s.agentId, ids: forJarne.map((p) => p.id) };
      if (team) {
        const plan = forJarne.map((p, n) => `${n + 1}. ${KIND_NL[p.kind] ?? p.kind}${p.page ? ` op ${p.page}` : ""}\nNu: ${(p.current ?? "").slice(0, 200) || "-"}\nNieuw: ${p.proposed.slice(0, 400)}` +
          `${p.targetQuery ? `\nZoekvraag: ${p.targetQuery}` : ""}${p.why ? `\nWaarom: ${p.why.slice(0, 200)}` : ""}${p.critic ? `\nCriticus: ${p.critic.slice(0, 160)}` : ""}`).join("\n\n").slice(0, 3600);
        const t = await openPitch({ from: s.agentId, topic: `${forJarne.length} verbetering(en) voor ${s.site.kind === "website" ? hostOf(s.site) : "de Store-listings"}`, plan, finisher: "approval",
          dedupeKey: `pitch:mkt:${forJarne[0].id}`, now,
          payload: { agentId: s.agentId, kind: MKT_APPROVAL_KIND, title, details, facts: [`Wat het werkblok uitvoert:\n${details}`], payload } });
        threadId = t.id;
      } else {
        const a = await requestApproval({ agentId: s.agentId, kind: MKT_APPROVAL_KIND, title, details, payload });
        for (const p of forJarne) p.approvalId = a.id;
      }
    }
    await saveProposals(s.agentId, [...all, ...made]);
    // Overleg: the colleagues (same business, other marketing strategists) hear what this strategist proposes; what went
    // to the team as a pitch they already see there.
    for (const p of made.filter((x) => !threadId || x.status !== "proposed")) await shareProposal(s.agentId, { ref: p.id, title: `${KIND_NL[p.kind] ?? p.kind}${p.page ? ` op ${p.page}` : ""}: ${p.proposed.slice(0, 100)}`, why: p.why?.slice(0, 200), urls: p.evidenceUrls, auto: p.autonomy === "after-check" }, now);
    const auto = made.filter((p) => p.autonomy === "after-check");
    if (auto.length) await toDigest(s.businessId === "roadgem" ? "roamgem" : "focus", `${loop.name}: ${auto.length} verbetering(en) gaan na controle zonder jou naar de werkblokken: ${auto.map((p) => `${KIND_NL[p.kind] ?? p.kind} ${p.page ?? ""}`.trim()).join("; ")}`, { kind: "mkt_auto", now });
    await o.log?.info(`${loop.name}: ${cands.length} ideeën, ${chosen.length} door poorten en criticus (${forJarne.length} naar jou, ${auto.length} na controle zonder jou)`, { gates: cands.map((x) => ({ kind: x.c.kind, page: x.c.page, gates: x.gates })) }, o.taskId);
    return { proposed: made.map((p) => p.id), forJarne: forJarne.length, auto: auto.length, candidates: cands.length, threadId };
  } catch (err) {
    if (!(err instanceof LoopCapReached)) throw err;
    await o.log?.warn(`${loop.name}: voorstellen overgeslagen, ${err.message}`, undefined, o.taskId);
    return { proposed: [] as string[], skipped: err.message };
  }
}

/** Implemented proposals measured a week after: the KPI's average since then against the 7 days before. */
export async function measureDone(s: SiteBusiness, now: Date) {
  const loop = MKT_LOOPS[s.agentId];
  const list = await loadProposals(s.agentId);
  // A proposal made for an experiment is measured by that experiment (one verdict, one lesson signal).
  const due = list.filter((p) => p.status === "done" && !p.experimentId && p.doneAt && Date.parse(p.doneAt) <= now.getTime() - 7 * DAY);
  const signals = new Map<string, Signal>();
  for (const p of due) {
    const doneAt = new Date(p.doneAt!);
    const baseline = await metricAverage(s.agentId, p.metric, new Date(doneAt.getTime() - 7 * DAY), doneAt);
    const result = await metricAverage(s.agentId, p.metric, doneAt, new Date(now.getTime() + DAY));
    const better = loop.kpis.find((k) => k.key === p.metric)?.better ?? "up";
    const v = verdictOf({ baseline, result, better, minLiftPct: 5 });
    Object.assign(p, { status: v.verdict, measuredAt: now.toISOString(), baseline, result, liftPct: v.liftPct, verdict: v.why });
    // One signal per lesson per week: a lesson is kept only after real results in two separate weeks.
    if (!signals.has(p.lessonKey)) signals.set(p.lessonKey, { key: p.lessonKey, dir: v.verdict === "kept" ? "support" : "against", ...(p.lessonRule ? { rule: p.lessonRule, polarity: "prefer" as const } : {}), why: `${KIND_NL[p.kind] ?? p.kind} ${p.page ?? ""}: ${v.why}`.slice(0, 200) });
  }
  if (due.length) await saveProposals(s.agentId, list);
  const changes = await learnSignals(s.agentId, [...signals.values()], "outcome", now);
  return { measured: due.length, kept: due.filter((p) => p.status === "kept").length, changes };
}

/** Sunday: measure, learn, revise the strategy (only when the critic passes it), one digest line. */
export async function runSiteRetro(s: SiteBusiness, o: Opts = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  const loop = MKT_LOOPS[s.agentId];
  await seedLoopLessons(loop);
  const m = await measureDone(s, now);
  const ctx = await context(s, now);
  const r = await runLoopRetro(loop, { now, deps, context: ctx, log: o.log, taskId: o.taskId });
  let strategyVersion: number | null = null;
  let strategyVerdict: string | null = null;
  if (!SHARED_STRATEGY[s.businessId]) {
    try {
      const prev = (await currentDoc<MarketingStrategy>(s.agentId, "strategy"))?.body ?? null;
      const next = await draftStrategy(s, { now, deps, reason: "retro", prev, context: ctx });
      await assertLoopCap(s.agentId, "de criticus van de strategie", now, deps);
      const c = await deps.json({ agentId: s.agentId, businessId: s.businessId, purpose: `${s.agentId}_strategy_critic`, model: config.models.cheap, effort: "low", schema: StrategyCriticSchema, maxTokens: JSON_ROOM.small,
        system: "You are the harsh critic of a marketing strategy for one small business. Fail it when it is generic (could be any business), invents numbers, ignores our own results, or targets one small country.",
        prompt: `${ctx.slice(0, 3000)}\n\nPrevious:\n${JSON.stringify(prev ?? {}).slice(0, 2500)}\n\nNew:\n${JSON.stringify(next).slice(0, 3500)}\n\nattack (one Dutch sentence), score 0-10, verdict pass/fail.` });
      strategyVerdict = `${c.verdict} (${c.score}): ${c.attack.slice(0, 200)}`;
      if (c.verdict === "pass" && c.score >= CRITIC_MIN) strategyVersion = await saveDoc(s.agentId, "strategy", next, `retro: ${c.attack.slice(0, 200)}`);
    } catch (err) {
      if (!(err instanceof LoopCapReached)) throw err;
      await o.log?.warn(`${loop.name}: strategie niet herzien, ${err.message}`, undefined, o.taskId);
    }
  }
  const board = await scoreboardOf(loop, now);
  const score = board.find((k) => k.key === "seo_score");
  const basics = board.find((k) => k.key === "seo_basics_ok_pct");
  const list = await loadProposals(s.agentId);
  const open = list.filter((p) => p.status === "proposed" || p.status === "approved").length;
  const line = `${loop.name}: SEO-score ${score?.latest ?? "?"}${score?.changePct != null ? ` (${score.changePct > 0 ? "+" : ""}${score.changePct}%)` : ""}, basis ok ${basics?.latest ?? "?"}%; ` +
    `${open} voorstel(len) open, ${m.measured} gemeten (${m.kept} behouden)${strategyVersion ? `; strategie v${strategyVersion}` : ""}${r.accepted.length ? `; nieuwe les: ${r.accepted.join(", ")}` : ""}`;
  await toDigest(s.businessId === "roadgem" ? "roamgem" : "focus", line, { kind: "mkt_retro", key: `${s.agentId}-${isoWeek(now)}`, now });
  await o.log?.info(line, { ...r, measured: m, strategyVerdict }, o.taskId);
  return { ...r, measured: m.measured, kept: m.kept, strategyVersion, strategyVerdict };
}

// ---------- views for the dashboard and the work blocks ----------

const OPEN_ORDER: Record<string, number> = { proposed: 0, approved: 1, done: 2, kept: 3, dropped: 4, rejected: 5 };

export async function siteView(s: SiteBusiness, now = new Date()) {
  const loop = MKT_LOOPS[s.agentId];
  const [base, st, history, audit, auditHistory, proposals] = await Promise.all([
    loopView(loop, now), strategyOf(s), docHistory(SHARED_STRATEGY[s.businessId] ?? s.agentId, "strategy"), currentDoc<Audit>(s.agentId, "seo"), docHistory(s.agentId, "seo", 10), loadProposals(s.agentId),
  ]);
  const b = businessById(s.businessId);
  return {
    ...base,
    business: { id: s.businessId, name: s.name, active: s.active, status: b ? statusLine(b) : "" },
    site: s.site,
    marketingStrategy: st ? { version: st.version, at: st.at, reason: st.reason, body: st.body, from: st.from, shared: st.shared, history } : null,
    audit: audit ? { version: audit.version, at: audit.at, body: audit.body, history: auditHistory } : null,
    /** When the SEO check last ran (also when nothing changed and the audit kept its version). */
    checkedAt: (await getSetting<string>(checkedKey(s.agentId))) ?? audit?.body.at ?? null,
    /** Bing Webmaster Tools (22 Dec): queries, clicks, impressions, position; null without a key. Never the key. */
    search: await bingOf(s),
    issueLabels: ISSUE_NL,
    proposals: [...proposals].sort((a, b2) => (OPEN_ORDER[a.status] ?? 9) - (OPEN_ORDER[b2.status] ?? 9) || b2.createdAt.localeCompare(a.createdAt)).slice(0, 40),
  };
}

export async function sitesList(now = new Date()) {
  return Promise.all(SITES.map(async (s) => {
    const loop = MKT_LOOPS[s.agentId];
    const [board, proposals, spent, search] = await Promise.all([scoreboardOf(loop, now), loadProposals(s.agentId), spentToday(s.agentId, now), bingOf(s)]);
    const score = board.find((k) => k.key === "seo_score");
    const b = businessById(s.businessId);
    return {
      agentId: s.agentId, businessId: s.businessId, name: s.name, site: s.site, active: s.active, status: b ? statusLine(b) : "",
      score: score?.latest ?? null, scoreChangePct: score?.changePct ?? null,
      open: proposals.filter((p) => p.status === "proposed").length, queued: proposals.filter((p) => p.status === "approved").length,
      spentTodayCents: Math.round(spent * 100) / 100,
      search: search ? { at: search.at, ok: search.ok, error: search.error, keyName: search.keyName, summary: search.summary } : null,
    };
  }));
}

/** For Claude's work blocks: every approved proposal that is not implemented yet, oldest first, with what to do. */
export async function marketingQueue() {
  const out: (SiteProposal & { business: string; site: string; howToFinish: string })[] = [];
  for (const s of SITES.filter((x) => x.active)) {
    for (const p of (await loadProposals(s.agentId)).filter((x) => x.status === "approved")) {
      out.push({ ...p, business: s.name, site: s.site.url,
        howToFinish: `${p.autonomy === "after-check" ? "Mag zonder Jarne (Autonomy widened, 22 Dec), alleen perfect uitgevoerd: tekst, feiten en links nagekeken, alle tests groen, screenshots vóór/na nagekeken, live-check na de deploy, meteen terugdraaien bij een fout. " : "Jarne keurde goed. "}` +
          `Na uitvoeren: POST /api/marketing/proposals/${encodeURIComponent(p.id)}/done met { note }.` });
    }
  }
  return out.sort((a, b) => (a.approvedAt ?? a.createdAt).localeCompare(b.approvedAt ?? b.createdAt));
}

// ---------- the agents ----------

function siteAgent(s: SiteBusiness): AgentDefinition {
  const where = s.site.kind === "website" ? hostOf(s.site) : "de Store-listings";
  return {
    id: s.agentId,
    name: `Marketing & SEO: ${s.name}`,
    phase: 5,
    businessId: s.businessId,
    description:
      `Houdt de marketingstrategie van ${s.name} bij${SHARED_STRATEGY[s.businessId] ? " (samen met de groeistrateeg)" : ""} en controleert elke nacht gratis de SEO van ${where} ` +
      "(titels, beschrijvingen, h1, canonical, hreflang, gestructureerde data, links naar de betaalpagina, kapotte links, sitemap). Stelt hoogstens 6 concrete verbeteringen per week voor, " +
      "met de exacte tekst; meet na uitvoering of ze werkten en leert alleen van echte resultaten. Verandert zelf nooit een site, post niets, geeft niets uit. Max €0,15 per dag.",
    dependsOn: ["database"],
    handlers: {
      mkt_daily: (_p, ctx) => runSiteDaily(s, { log: ctx.log, taskId: ctx.taskId }),
      mkt_propose: (_p, ctx) => runSitePropose(s, { log: ctx.log, taskId: ctx.taskId }),
      mkt_retro: (_p, ctx) => runSiteRetro(s, { log: ctx.log, taskId: ctx.taskId }),
      mkt_check: async (_p, ctx) => {
        const r = await runSiteCheck(s);
        await ctx.log.info(`${MKT_LOOPS[s.agentId].name}: SEO-check overdag, score ${r.audit.summary.score ?? "?"} over ${r.audit.summary.checked} pagina's, ${r.audit.summary.brokenLinks} kapotte links${r.auditVersion ? `, check v${r.auditVersion}` : ""}`, { recorded: r.recorded }, ctx.taskId);
        return { score: r.audit.summary.score, checked: r.audit.summary.checked, auditVersion: r.auditVersion };
      },
    },
    taskInfo: {
      mkt_daily: `Elke nacht: SEO-check van ${where}, KPI's, jouw beslissingen verwerken, één onderzoeksvraag met bronnen`,
      mkt_propose: "Woensdag en zaterdag 's nachts: hoogstens 3 verbeteringen met exacte tekst (criticus eerst); kleine RoamGem-teksten na controle, de rest in één goedkeuring naar jou",
      mkt_check: `Om 11 en 17 uur: dezelfde gratis SEO-check van ${where} en de KPI's opnieuw (geen model, geen onderzoek), zodat de cijfers vers zijn`,
      mkt_retro: "Elke zondagnacht: uitgevoerde verbeteringen meten, lessen, strategie herzien (alleen als de criticus akkoord is), één regel in het overzicht",
    },
    chatTasks: [],
    maxAttempts: { mkt_daily: 1, mkt_propose: 1, mkt_retro: 2, mkt_check: 2 },
    learningOnly: true,
  };
}

export const siteMarketingAgents: AgentDefinition[] = SITES.map(siteAgent);
export const isMarketingAgent = (id: string) => id.startsWith(MKT_PREFIX) && Boolean(siteOf(id));

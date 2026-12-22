// Product failure outreach every day (Jarne, 22 Dec: "vanaf nu elke dag mails sturen naar potentiële klanten, zowel voor
// Crash Explainer als voor de product failure exhibits; ik weet niet hoe je het verdeelt"). The review card for the PF
// drafts (same flow as the injury card, its own title) and the numbers for the dashboard block. The drafting, the split
// and the gate live in lib/productFailure.ts, the sending in lib/crashSending.ts (sendTick).
import { config } from "../config.js";
import { db } from "../db.js";
import { AGENT_ID, PF_REVIEW_KIND, PF_SOURCE, complianceIssues, loadSettings } from "./crashExplainer.js";
import { budgetToday, sendGate } from "./crashSending.js";
import { PF_FOUND_OSM } from "./pfLeads.js";
import { loadPfSettings, pfFirstReviewApproved, pfOutreachGate } from "./productFailure.js";

type Ask = (a: { agentId: string; kind: string; title: string; details: string; payload: Record<string, unknown> }) => Promise<{ id: string }>;
type Card = (c: { title: string; details: string }) => Promise<string>;

/**
 * The open PF drafts (at most 10) to Jarne as ONE approval with a picture card per e-mail, exactly like the injury
 * review but marked as the product failure mail. Approve (same executor, approveReviewed) = they join the send queue;
 * reject = they are written again (redraftRejected puts the lead back on "pf_new"). Nothing is sent here.
 */
export async function requestPfReview(o: { ask: Ask; card: Card; max?: number }): Promise<{ approvalId: string; count: number } | null> {
  const open = await db.crashEmail.findMany({ where: { status: "pf_draft", lead: { source: PF_SOURCE } }, include: { lead: true }, orderBy: { createdAt: "asc" }, take: Math.min(10, o.max ?? 10) });
  if (!open.length) return null;
  const s = await loadSettings();
  const first = !(await pfFirstReviewApproved());
  const photos: { url: string; caption: string }[] = [];
  for (const e of open) {
    const issues = complianceIssues(e, s, e.lead.country);
    photos.push({
      url: await o.card({ title: `Product failure · ${e.lead.firmName} · ${e.lead.email}`, details: `Onderwerp: ${e.subject}\n\n${e.body}${issues.length ? `\n\nLet op: ${issues.join("; ")}` : ""}` }),
      caption: `Product failure · ${e.lead.firmName}: ${e.subject}`.slice(0, 200),
    });
  }
  const a = await o.ask({
    agentId: AGENT_ID, kind: PF_REVIEW_KIND,
    title: `Product failure exhibits: ${open.length} e-mails nakijken`,
    details: `${open.length} conceptmails aan verdedigers in productaansprakelijkheid (product-liability defense, VS), niet aan letselschadekantoren. ${first ? "Dit is de eerste reeks: na je goedkeuring worden goede concepten vanzelf goedgekeurd. " : "Deze concepten haalden een controle niet. "}Goedkeuren = ze gaan in de verzendrij (max. de daglimiet per dag, binnen de opwarming; adrescontrole vlak voor verzenden). Afwijzen = ik herschrijf ze.`,
    payload: { emailIds: open.map((e) => e.id), photos, productFailure: true },
  });
  await db.crashEmail.updateMany({ where: { id: { in: open.map((e) => e.id) } }, data: { status: "in_review", approvalId: a.id } });
  await db.crashLead.updateMany({ where: { id: { in: open.map((e) => e.leadId) } }, data: { status: "in_review" } });
  return { approvalId: a.id, count: open.length };
}

const DAY = 86_400_000;
const utcDayStart = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

/** The dashboard block's numbers, derived from the data (leads, drafts, sent, today's split) with the time they were read. */
export async function pfOutreachView(now = new Date()) {
  const [pfs, gate] = await Promise.all([loadPfSettings(), sendGate()]);
  const pfGate = pfOutreachGate(pfs, { dryRun: config.dryRun, crashSending: gate.ok });
  const pf = { lead: { source: PF_SOURCE } };
  const [byStatus, byOrigin, draftsWaiting, approvedWaiting, sentToday, sent7d, firstReviewDone, split] = await Promise.all([
    db.crashLead.groupBy({ by: ["status"], where: { source: PF_SOURCE }, _count: { _all: true } }),
    db.crashLead.groupBy({ by: ["foundVia"], where: { source: PF_SOURCE }, _count: { _all: true } }),
    db.crashEmail.count({ where: { ...pf, status: { in: ["pf_draft", "in_review"] } } }),
    db.crashEmail.count({ where: { ...pf, status: "approved" } }),
    db.crashEmail.count({ where: { ...pf, sentAt: { gte: utcDayStart(now) } } }),
    db.crashEmail.count({ where: { ...pf, sentAt: { gte: new Date(now.getTime() - 7 * DAY) } } }),
    pfFirstReviewApproved(),
    budgetToday(now, { pfOpen: pfGate.ok, dailyLimit: pfs.dailyLimit }),
  ]);
  const leads = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all]));
  // 22 Dec: where the PF leads came from: OpenStreetMap (task pf_gather_osm, or the injury search) or sites fed by hand
  // (POST .../product-failure/leads; leads from before foundVia existed count as hand-fed, that was the only way then).
  const openstreetmap = byOrigin.filter((r) => r.foundVia === PF_FOUND_OSM).reduce((a, r) => a + r._count._all, 0);
  const sources = { openstreetmap, handFed: byOrigin.reduce((a, r) => a + r._count._all, 0) - openstreetmap };
  return {
    gate: pfGate,
    leads: { total: Object.values(leads).reduce((a, b) => a + b, 0), byStatus: leads },
    sources,
    draftsWaiting, approvedWaiting, sentToday, sent7d, firstReviewDone,
    split,
    updatedAt: now.toISOString(),
  };
}

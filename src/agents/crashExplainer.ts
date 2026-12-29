// Crash Explainer agent (Jarne, 15 Dec). Finds personal-injury firms in the countries the country table allows (public
// data, role addresses only), drafts e-mails (each passes every check, or is rewritten once and else held for Claude's
// work block; since 22 Dec no review card to Jarne, rule "Autonomy widened"), and sends in small warm-up steps. Nothing leaves while DRY_RUN is on or the send gate is closed (lib/crashSending.ts).
import { registerApprovalExecutor } from "../lib/approvals.js";
import { AGENT_ID, BUSINESS_ID, PF_REVIEW_KIND, REVIEW_KIND, approveReviewed, draftEmails, gatherFromSites, gatherLeads, pfGatherOsmTick, realLeadDeps, usInjuryFirms } from "../lib/crashExplainer.js";
import { tickSampleAb } from "../lib/crashAbTest.js";
import { draftPfEmails, gatherPfLeads, loadPfSettings } from "../lib/productFailure.js";
import { db } from "../db.js";
import { fetchCaseFiles, purgeDueCases } from "../lib/crashFiles.js";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { askText } from "../lib/claude.js";
import { inboxSummary, processInboxes, type ReplyInfo, replyAlert } from "../lib/crashIntake.js";
import { draftFollowUps, nightlyTargets, sendTick, stuckSending } from "../lib/crashSending.js";
import { toDigest, urgent } from "../lib/notify.js";
import { runCrashLearnDaily, runCrashLearnPropose, runCrashLearnRetro } from "./crashLearning.js";
import type { AgentDefinition } from "./types.js";

registerApprovalExecutor(REVIEW_KIND, approveReviewed);
// 22 Dec: the product failure card has its own kind (and title) but the same effect: its drafts join the send queue.
registerApprovalExecutor(PF_REVIEW_KIND, approveReviewed);

/** A short draft answer to a firm's reply (cheap model): only shown to Jarne, never sent by itself. */
export async function draftReply(r: ReplyInfo): Promise<string> {
  return askText({
    agentId: AGENT_ID, purpose: "Crash Explainer: conceptantwoord op een kantoor", model: config.models.cheap, effort: "low", maxTokens: 600,
    system: "You draft a short, plain reply (max 90 words) from Jarne of Crash Explainer, who makes illustrative crash animations for personal-injury law firms, to a firm that answered his cold e-mail. Answer what they asked; never invent prices, dates or facts you were not given (write [price] or [date] where Jarne must fill one in). No sign-off beyond 'Jarne'.",
    prompt: `Firm: ${r.firm}\nSubject: ${r.subject}\n\nTheir reply:\n${r.text.slice(0, 3000)}`,
  });
}

const STUCK_FLAGGED_KEY = "crashExplainer.stuckFlagged";

export const crashExplainerAgent: AgentDefinition = {
  id: AGENT_ID,
  name: "Crash Explainer",
  phase: 4,
  businessId: BUSINESS_ID,
  description: "Illustratieve ongevalsanimaties voor Amerikaanse letselschadekantoren: zoekt elke nacht kantoren in openbare bronnen, schrijft de mails, laat ze controleren (Claude leest ze na) en verstuurt ze op werkdagen in hun werkuren, rustig opgebouwd en met een automatische pauze bij klachten of foute adressen. Mailt ook kantoren die fabrikanten verdedigen (Failure Exhibit Boards), leest de antwoorden en verwerkt bestellingen.",
  dependsOn: [],
  handlers: {
    // 17 Dec: without an explicit max, the night does what tomorrow's warm-up needs (lib/crashSending.ts nightlyTargets).
    gather_leads: async (p, { log }) => {
      const max = Number(p.max) || (await nightlyTargets()).gather;
      const r = await gatherLeads({ max, firms: usInjuryFirms() });
      await log.info(`Leads: ${r.added} nieuw${r.pfAdded ? ` (+${r.pfAdded} product failure-verdediger(s))` : ""}, ${r.checked} sites bekeken (doel ${max})`, r);
      return r;
    },
    draft_emails: async (p, { log }) => {
      const max = Number(p.max) || (await nightlyTargets()).draft;
      // 22 Dec (Verbeterlijst crash:no-replies): the first-e-mail A/B (A = v2, B = v3 free preview up front) starts here
      // once and closes itself when its rule decides (lib/crashAb.ts); draftEmails reads it per lead.
      const ab = await tickSampleAb().catch((err: Error) => ({ concluded: false, why: `A/B: ${err.message.slice(0, 120)}` }));
      if (ab.concluded) await log.info(`Mailtest A/B beslist: ${ab.why}`, ab);
      const r = await draftEmails({ max, deps: realLeadDeps });
      // 17 Dec (Verbeterlijst #1): one polite follow-up 4 business days after a first e-mail nobody answered (no model
      // cost: a fixed, honest text); same queue, same warm-up caps, same checks.
      const f = await draftFollowUps();
      // Autonomy widened (Jarne, 22 Dec): no review card to Jarne. A draft that passed every check is approved; one that
      // still failed after its one rewrite is held for Claude's work block (Verbeterlijst "crash:held-drafts").
      await log.info(`Concepten: ${r.drafted} geschreven (doel ${max}${r.invalid ? `, ${r.invalid} adres(sen) afgekeurd door de controle` : ""}), ${r.autoApproved} goedgekeurd na alle controles${r.held ? `, ${r.held} vastgehouden (controle niet gehaald na herschrijven)` : ""}, ${f.drafted} opvolgmail(s)`, { ...r, followUps: f });
      return { ...r, followUps: f };
    },
    // Second lead source: firm websites from a lawful list, checked like OpenStreetMap firms (own site only).
    gather_sites: async (p, { log }) => {
      const sites = Array.isArray(p.sites) ? p.sites.map(String) : [];
      const r = await gatherFromSites({ sites, country: String(p.country ?? "US"), region: p.region ? String(p.region) : null, max: Number(p.max ?? 50) || 50 });
      await log.info(`Leads uit websitelijst: ${r.added} nieuw, ${r.checked} sites bekeken`, r);
      return r;
    },
    // The warm-up pacer (every 5 minutes): nothing leaves while DRY_RUN or the gate is closed. Only a pause goes to
    // Telegram at once (account risk); what was sent goes to the digest.
    send_tick: async (_p, { log }) => {
      // 22 Dec: an address-bounce pause that lifts itself is one digest line, never an urgent message.
      const r = await sendTick({ notify: (text) => urgent(text, { kind: "crash_send_pause" }), digest: (text) => toDigest("focus", text, { kind: "crash_resume" }) });
      // Review (16 Dec): an e-mail still "sending" 15 minutes after its claim may or may not have left: flagged once as a
      // problem for Jarne (an error in the log), never resent.
      const stuck = await stuckSending();
      const flagged = new Set((await getSetting<string[]>(STUCK_FLAGGED_KEY)) ?? []);
      const fresh = stuck.filter((e) => !flagged.has(e.id));
      if (fresh.length) {
        await log.error(`Crash Explainer: ${fresh.length} e-mail(s) blijven op "sending" staan (meer dan 15 min): onbekend of ze vertrokken zijn, niet opnieuw verstuurd. Kijk in de verzonden map van de mailbox.`,
          { emails: fresh.map((e) => ({ id: e.id, to: e.lead.email, firm: e.lead.firmName, mailbox: e.mailbox, claimedAt: e.claimedAt })) });
        await setSetting(STUCK_FLAGGED_KEY, [...stuck.map((e) => e.id)]);
      }
      if (r.sent) {
        await log.info(`Crash Explainer: ${r.sent} e-mail(s) verstuurd`, r);
        await toDigest("focus", `Crash Explainer: ${r.sent} koude mail(s) verstuurd.`, { kind: "crash_sent", key: "crash_sent" });
      }
      return r;
    },
    // Product failure exhibits (Jarne, 22 Dec: "elke dag mails ... ook voor de product failure exhibits"): defense firms
    // from a list of firm websites Claude found (POST /api/crash-explainer/product-failure/leads); nothing while off.
    pf_gather_sites: async (p, { log }) => {
      const sites = Array.isArray(p.sites) ? p.sites.map(String) : [];
      const r = await gatherPfLeads({ sites, deps: realLeadDeps, max: Number(p.max ?? 50) || 50 });
      await log.info(r.off ? "Product failure: mails naar verdedigers staan uit, geen sites nagekeken" : `Product failure-leads: ${r.added} nieuw, ${r.checked} sites bekeken`, r);
      return r;
    },
    // 22 Dec (werklijst): a steady, free source of PF leads: OpenStreetMap law offices (same states and Overpass fetch as
    // the injury search), defense firms only, up to 15, when outreach is on and fewer than 10 PF leads wait. Gathering is
    // reading public pages, not an external write, so it runs under DRY_RUN too.
    pf_gather_osm: async (_p, { log }) => {
      const r = await pfGatherOsmTick();
      if ("idle" in r) { await log.info(r.idle, r); return r; }
      const why = Object.entries(r.skipped).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}: ${n}`).join(", ");
      await log.info(`Product failure-leads uit OpenStreetMap: ${r.pfAdded} nieuw (${r.waiting} wachtten al), ${r.checked} sites bekeken${r.added ? `, ${r.added} letselschadekantoor/-kantoren meegenomen` : ""}${why ? `; overgeslagen: ${why}` : ""}`, r);
      return r;
    },
    // Every weekday night: up to dailyLimit x 2 PF drafts (cheap model), then open PF drafts as one review card.
    pf_draft_emails: async (_p, { log }) => {
      const s = await loadPfSettings();
      if (!s.outreach || !s.page) return { skipped: "product failure: outreach of pagina staat uit" };
      const waiting = await db.crashLead.count({ where: { status: "pf_new" } });
      const r = waiting ? await draftPfEmails({ max: Math.max(1, s.dailyLimit * 2), fetchText: realLeadDeps.fetchText }) : null;
      // Autonomy widened (22 Dec): no "first 10 to Jarne"; held drafts wait for Claude's work block (Verbeterlijst).
      await log.info(`Product failure: ${r?.drafted ?? 0} concept(en) (${r?.autoApproved ?? 0} vanzelf goedgekeurd${r?.held ? `, ${r.held} vastgehouden` : ""}), ${waiting} lead(s) wachtten`, { ...r });
      return { ...r, waiting };
    },
    process_inbox: async (_p, { log }) => {
      // Review (16 Dec): a firm's reply is time-critical money: to Jarne at once with a draft that is never sent by itself.
      const r = await processInboxes({ onReply: (reply) => replyAlert(reply, { draft: draftReply, send: (text) => urgent(text, { kind: "crash_reply" }) }) });
      // 22 Dec (audit): only a run that processed something is logged (it runs every 20 minutes).
      const line = inboxSummary(r);
      if (line) await log.info(line, r);
      return r;
    },
    // Case files (Jarne, 15 Dec): copy the firm's file into encrypted storage, and purge 30 days after delivery.
    fetch_order_files: async (p, { log }) => {
      // Per case since packages; a task queued before then carries the order id, which is its migrated case's id.
      const caseId = String(p.caseId ?? p.orderId ?? "");
      const r = await fetchCaseFiles(caseId, { who: "Brain (download task)" });
      await log.info(r.ok ? `Dossierbestand ${r.name} versleuteld bewaard` : `Dossierbestand niet opgehaald: ${r.error}`, { caseId });
      return r;
    },
    purge_files: async (_p, { log }) => {
      const r = await purgeDueCases();
      if (r.purged) await log.info(`Dossierbestanden van ${r.purged} zaak/zaken gewist (30 dagen na levering)`, r);
      return r;
    },
    // Every agent learns (Jarne, 15 Dec): the shared learning loop (agents/crashLearning.ts). Proposes only.
    learn_daily: (_p, ctx) => runCrashLearnDaily({ log: ctx.log, taskId: ctx.taskId }),
    learn_propose: (_p, ctx) => runCrashLearnPropose({ log: ctx.log, taskId: ctx.taskId }),
    learn_retro: (_p, ctx) => runCrashLearnRetro({ log: ctx.log, taskId: ctx.taskId }),
  },
  taskInfo: {
    gather_leads: "Zoekt letselschadekantoren in de VS (OpenStreetMap + hun eigen site, alleen algemene adressen zoals intake@/contact@/info@, nooit een persoon; robots.txt gerespecteerd).",
    draft_emails: "Schrijft korte conceptmails (goedkoop model, 50-80 woorden, geen link, één vraag) volgens de landentabel, plus één opvolgmail 4 werkdagen na een mail zonder antwoord; de eerste 10 gingen als één goedkeuring naar Jarne, daarna worden goede concepten vanzelf goedgekeurd. Verstuurt niets.",
    gather_sites: "Controleert een lijst kantoorsites (tweede leadbron) zoals bij OpenStreetMap: robots.txt, alleen info@/intake@ op de eigen site, bewijs per land.",
    send_tick: "Elke 5 minuten: verstuurt hoogstens 1 mail per mailbox volgens de opwarmcurve, alleen op werkdagen in de werkuren van de ontvanger; pauzeert bij slechte cijfers. Niets zolang DRY_RUN of de poort dicht is.",
    pf_gather_sites: "Product failure: controleert een lijst kantoorsites van verdedigers (eigen site, robots.txt, 'product liability defense' op de site, alleen een algemeen adres, adrescontrole). Niets zolang outreach uit staat.",
    pf_gather_osm: "Werkdagen 02:32: product failure-leads uit OpenStreetMap (dezelfde staten als de letselschadezoektocht): kantoren waarvan de eigen site zegt dat ze fabrikanten verdedigen (product liability defense), alleen een algemeen adres, robots.txt, adrescontrole; tot 15, alleen als outreach aan staat en minder dan 10 leads wachten.",
    pf_draft_emails: "Werkdagen 02:52: product failure-concepten (goedkoop model, tot 2x de daglimiet), zelfde voet en controles als de letselschademails; de eerste reeks gaat als één goedkeuring naar Jarne, daarna worden goede concepten vanzelf goedgekeurd. Verstuurt niets.",
    process_inbox: "Leest bounces, antwoorden en klachten via IMAP (alleen als de variabelen bestaan) en zet ze in de cijfers; een antwoord van een kantoor gaat meteen naar Jarne met een concept dat nooit vanzelf verstuurd wordt.",
    fetch_order_files: "Haalt het bestand achter de deellink van een zaak op en bewaart het versleuteld (AES-256-GCM); weigert zonder CRASH_FILES_KEY.",
    purge_files: "Wist elke nacht de dossierbestanden en werkmap van zaken die 30 dagen geleden geleverd of geannuleerd zijn (gelogd).",
    learn_daily: "Elke nacht om 03:03: KPI's uit de eigen mails (antwoorden, bounces, afmeldingen, klachten, bestellingen), tests bijwerken, één onderzoeksvraag met bronnen, papierstudie per onderwerp, staat en soort kantoor.",
    learn_propose: "Dinsdag en vrijdag om 03:08: hoogstens één testvoorstel (criticus eerst), max 2 per week, naar jou ter goedkeuring. Verstuurt niets en verandert geen instellingen.",
    learn_retro: "Elke zondag om 03:13: lessen uit de papierstudie en gemeten tests, richtlijnen bijwerken, één regel in het overzicht.",
  },
  chatTasks: [],
  maxAttempts: { draft_emails: 1, gather_leads: 2, fetch_order_files: 2, send_tick: 1, process_inbox: 1, gather_sites: 1, pf_gather_sites: 1, pf_gather_osm: 1, pf_draft_emails: 1, learn_daily: 1, learn_propose: 1, learn_retro: 2 },
};

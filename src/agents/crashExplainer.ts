// Crash Explainer agent (Jarne, 15 Dec). Phase 1, started by hand from the dashboard: find US personal-injury firms
// (public data, role addresses only), draft the first e-mails and put them before Jarne as one visual approval.
// It never sends anything: sending stays off behind the setting, a sending domain and DRY_RUN (lib/crashExplainer.ts).
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { saveCard } from "../lib/approvalCard.js";
import { AGENT_ID, BUSINESS_ID, REVIEW_KIND, approveReviewed, draftEmails, gatherLeads, requestReview } from "../lib/crashExplainer.js";
import { fetchOrderFiles, purgeDueOrders } from "../lib/crashFiles.js";
import { toDigest } from "../lib/notify.js";
import type { AgentDefinition } from "./types.js";

registerApprovalExecutor(REVIEW_KIND, approveReviewed);

export const crashExplainerAgent: AgentDefinition = {
  id: AGENT_ID,
  name: "Crash Explainer",
  phase: 4,
  businessId: BUSINESS_ID,
  description: "Illustratieve ongevalsanimaties voor Amerikaanse letselschadekantoren: leads uit openbare bronnen, conceptmails ter controle, bestellingen van de aanbodpagina. Verstuurt niets in fase 1.",
  dependsOn: [],
  handlers: {
    gather_leads: async (p, { log }) => {
      const r = await gatherLeads({ max: Number(p.max ?? 25) || 25 });
      await log.info(`Leads: ${r.added} nieuw, ${r.checked} sites bekeken`, r);
      return r;
    },
    draft_emails: async (p, { log }) => {
      const r = await draftEmails({ max: Number(p.max ?? 10) || 10 });
      const review = await requestReview({ ask: requestApproval, card: saveCard });
      await log.info(`Concepten: ${r.drafted} geschreven${review ? `, ${review.count} naar Jarne ter controle` : ""}`, { ...r, review });
      if (review) await toDigest("focus", `Crash Explainer: ${review.count} conceptmails wachten op je controle (er wordt niets verstuurd).`, { kind: "crash_review" });
      return { ...r, review };
    },
    // Case files (Jarne, 15 Dec): copy the firm's file into encrypted storage, and purge 30 days after delivery.
    fetch_order_files: async (p, { log }) => {
      const r = await fetchOrderFiles(String(p.orderId ?? ""), { who: "Brain (download task)" });
      await log.info(r.ok ? `Dossierbestand ${r.name} versleuteld bewaard` : `Dossierbestand niet opgehaald: ${r.error}`, { orderId: p.orderId });
      return r;
    },
    purge_files: async (_p, { log }) => {
      const r = await purgeDueOrders();
      if (r.purged) await log.info(`Dossierbestanden van ${r.purged} bestelling(en) gewist (30 dagen na levering)`, r);
      return r;
    },
  },
  taskInfo: {
    gather_leads: "Zoekt letselschadekantoren in de VS (OpenStreetMap + hun eigen site, alleen info@/intake@, robots.txt gerespecteerd).",
    draft_emails: "Schrijft korte conceptmails (goedkoop model) en stuurt de eerste 10 als één goedkeuring naar Jarne. Verstuurt niets.",
    fetch_order_files: "Haalt het bestand achter de deellink van een bestelling op en bewaart het versleuteld (AES-256-GCM); weigert zonder CRASH_FILES_KEY.",
    purge_files: "Wist elke nacht de dossierbestanden en werkmap van bestellingen die 30 dagen geleden geleverd of geannuleerd zijn (gelogd).",
  },
  chatTasks: [],
  maxAttempts: { draft_emails: 1, gather_leads: 2, fetch_order_files: 2 },
};

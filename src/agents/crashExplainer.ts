// Crash Explainer agent (Jarne, 15 Dec). Phase 1, started by hand from the dashboard: find US personal-injury firms
// (public data, role addresses only), draft the first e-mails and put them before Jarne as one visual approval.
// It never sends anything: sending stays off behind the setting, a sending domain and DRY_RUN (lib/crashExplainer.ts).
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { saveCard } from "../lib/approvalCard.js";
import { AGENT_ID, BUSINESS_ID, REVIEW_KIND, approveReviewed, draftEmails, gatherLeads, requestReview } from "../lib/crashExplainer.js";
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
  },
  taskInfo: {
    gather_leads: "Zoekt letselschadekantoren in de VS (OpenStreetMap + hun eigen site, alleen info@/intake@, robots.txt gerespecteerd).",
    draft_emails: "Schrijft korte conceptmails (goedkoop model) en stuurt de eerste 10 als één goedkeuring naar Jarne. Verstuurt niets.",
  },
  chatTasks: [],
  maxAttempts: { draft_emails: 1, gather_leads: 2 },
};

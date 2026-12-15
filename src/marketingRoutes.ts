// Marketing & SEO per business (Jarne, 15 Dec): the dashboard API of the strategists (agents/siteMarketing.ts) and the
// queue Claude's work blocks read. Jarne (admin) approves or rejects proposals here; the work block marks one done after
// implementing it (with a note). Nothing here edits a site, posts or spends.
import type { Express, NextFunction, Request, Response } from "express";
import { approveProposal, markDone, marketingQueue, rejectProposal, siteOf, siteView, sitesList } from "./agents/siteMarketing.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function marketingRoutes(app: Express, requireAdmin: Mw) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      res.json(await fn(req));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  /** Every strategist, one per business with a site (derived): a new business shows up here without edits. */
  app.get("/api/marketing/sites", requireAdmin, run(async () => ({ sites: await sitesList() })));

  app.get("/api/marketing/sites/:agentId", requireAdmin, run(async (req) => {
    const s = siteOf(String(req.params.agentId));
    if (!s) throw new Error("Onbekende marketing-agent");
    return siteView(s);
  }));

  /** For the work blocks: approved proposals not implemented yet, oldest first, each with how to finish it. */
  app.get("/api/marketing/queue", requireAdmin, run(async () => ({ queue: await marketingQueue() })));

  app.post("/api/marketing/proposals/:id/approve", requireAdmin, run(async (req) => { await approveProposal(String(req.params.id), "dashboard"); return { message: "Goedgekeurd; een werkblok voert het uit" }; }));
  app.post("/api/marketing/proposals/:id/reject", requireAdmin, run(async (req) => { await rejectProposal(String(req.params.id), "dashboard"); return { message: "Afgewezen" }; }));
  app.post("/api/marketing/proposals/:id/done", requireAdmin, run(async (req) => {
    const note = String((req.body as { note?: unknown } | undefined)?.note ?? "");
    await markDone(String(req.params.id), note);
    return { message: "Klaar; de agent meet het effect na een week" };
  }));
}

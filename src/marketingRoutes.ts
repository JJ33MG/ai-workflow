// Marketing & SEO per business (Jarne, 15 Dec): the dashboard API of the strategists (agents/siteMarketing.ts) and the
// queue Claude's work blocks read. Jarne (admin) approves or rejects proposals here; the work block marks one done after
// implementing it (with a note). Nothing here edits a site, posts or spends. Since 16 Dec (out of server.ts) also the
// marketing agent's campaigns, Jarne's marketing to-dos and the AI visibility check.
import type { Express, NextFunction, Request, Response } from "express";
import { loadAiVisibility } from "./agents/aiVisibility.js";
import { businessById } from "./businesses.js";
import { CRASH_HOSTS } from "./crashHost.js";
import { db, setSetting } from "./db.js";
import { connectBingSite } from "./lib/bingConnect.js";
import { bingKey } from "./lib/bingWebmaster.js";
import { PLOTFLIGHT_HOSTS } from "./plotflightHost.js";
import { agentLogger } from "./lib/logger.js";
import { addCampaign } from "./lib/marketing.js";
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

  /** Add, prove and hand over the sitemap of one of the sites the Brain serves itself (28 Dec, lib/bingConnect.ts). */
  app.post("/api/marketing/bing/:host/connect", requireAdmin, run(async (req) => {
    const host = String(req.params.host).toLowerCase(), k = bingKey();
    // roamgem.com runs on its own server, but Bing already has its proof: for it this only sends the sitemap again.
    if (![...CRASH_HOSTS, ...PLOTFLIGHT_HOSTS, "roamgem.com"].includes(host)) throw new Error("Alleen voor onze eigen sites");
    if (!k) throw new Error("Geen Bing-sleutel in Railway");
    return connectBingSite(host, k.key, { save: setSetting });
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

  // AI visibility (2 Dec): does ChatGPT, Perplexity or Claude name the businesses, and which sites do they lean on.
  app.get("/api/aivis", requireAdmin, async (_req, res) => {
    res.json(await loadAiVisibility());
  });

  // A seasonal campaign started by hand (the marketing agent starts its own through plays).
  app.post("/api/marketing/campaigns", requireAdmin, async (req, res) => {
    const b = req.body as { businessId?: string; name?: string; direction?: string; from?: string; until?: string };
    if (!b.businessId || !businessById(b.businessId) || !b.name || !b.direction || !b.from || !b.until) {
      res.status(400).json({ error: "businessId, name, direction, from en until zijn verplicht" });
      return;
    }
    try {
      const c = await addCampaign({ businessId: b.businessId, name: b.name.slice(0, 80), direction: b.direction.slice(0, 1500), from: b.from, until: b.until });
      await agentLogger("marketing").info(`Campagne gestart: ${c.name} (${c.from} t/m ${c.until})`, c);
      res.json({ message: `Campagne gestart: ${c.name}`, campaign: c });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Jarne's marketing to-dos: "done" starts the clock (judged at a later review), "skip" drops it.
  app.post("/api/marketing/plays/:id", requireAdmin, async (req, res) => {
    const action = String((req.body as { action?: string }).action ?? "");
    const play = await db.marketingPlay.findUnique({ where: { id: String(req.params.id) } });
    if (!play || play.status !== "todo" || !["done", "skip"].includes(action)) {
      res.status(400).json({ error: "Deze actie kan niet (meer) worden aangepast" });
      return;
    }
    await db.marketingPlay.update({
      where: { id: play.id },
      data: action === "done" ? { status: "running", startedAt: new Date() } : { status: "skipped", note: "Overgeslagen door Jarne" },
    });
    res.json({ message: action === "done" ? `Gedaan: ${play.title}. Wordt bij een volgende review beoordeeld.` : `Overgeslagen: ${play.title}` });
  });
}

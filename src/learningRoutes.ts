// Every agent learns (Jarne, 15 Dec): the dashboard API of the shared learning loop (lib/learningLoop.ts), for any agent
// on it. Jarne (admin) approves, rejects or starts tests here, sets the daily cap and undoes doc versions. Nothing here
// spends money or posts: starting a paid test only records that Jarne turned it on himself.
import type { Express, NextFunction, Request, Response } from "express";
import { growthView } from "./agents/roamgemGrowth.js";
import { db } from "./db.js";
import { approveExperiment, experimentsOverview, loopAgent, loopAgents, loopView, markApplied, rejectExperiment, revertDoc, saveLoopSettings, spentToday, startExperiment } from "./lib/learningLoop.js";
import { GROWTH_AGENT } from "./lib/roamgemGrowth.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const DOC_KINDS = new Set(["guidance", "strategy"]);

export function learningRoutes(app: Express, requireAdmin: Mw) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      res.json(await fn(req));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
  const agentOf = (req: Request) => {
    const a = loopAgent(String(req.params.agentId));
    if (!a) throw new Error("Onbekende lerende agent");
    return a;
  };
  /** The test must belong to the agent in the URL. */
  const own = async (req: Request) => {
    const a = agentOf(req);
    const e = await db.learnExperiment.findUnique({ where: { id: String(req.params.id) }, select: { agentId: true } });
    if (!e || e.agentId !== a.id) throw new Error("Test niet gevonden");
    return String(req.params.id);
  };

  // Experiment without asking (Jarne, 22 Dec): the weekly overview of every learning agent's tests (dashboard "Experimenten").
  app.get("/api/experiments", requireAdmin, run(async () => experimentsOverview()));
  // A work block applied a manual lever (title, hook, page text, schedule): the test's clock starts now.
  app.post("/api/experiments/:id/applied", requireAdmin, run(async (req) => {
    const note = String((req.body as { note?: unknown } | undefined)?.note ?? "").trim();
    const e = await markApplied(String(req.params.id), note);
    return { message: `Uitgevoerd; meten tot ${e.measureAfter?.toISOString().slice(0, 10) ?? "?"}`, id: e.id };
  }));

  app.get("/api/learning", requireAdmin, run(async () => ({
    agents: await Promise.all(loopAgents().map(async (a) => ({ id: a.id, name: a.name, businessId: a.businessId, spentTodayCents: Math.round((await spentToday(a.id)) * 100) / 100 }))),
  })));

  app.get("/api/learning/:agentId", requireAdmin, run(async (req) => {
    const a = agentOf(req);
    return a.id === GROWTH_AGENT ? growthView() : loopView(a);
  }));

  app.post("/api/learning/:agentId/settings", requireAdmin, run(async (req) => {
    const s = await saveLoopSettings(agentOf(req).id, (req.body ?? {}) as Record<string, unknown>);
    return { message: `Max €${(s.capCents / 100).toFixed(2)} per dag, ${s.proposalsPerWeek} voorstel(len) per week`, settings: s };
  }));

  app.post("/api/learning/:agentId/experiments/:id/approve", requireAdmin, run(async (req) => { await approveExperiment(await own(req), "dashboard"); return { message: "Test goedgekeurd" }; }));
  app.post("/api/learning/:agentId/experiments/:id/reject", requireAdmin, run(async (req) => { await rejectExperiment(await own(req), "dashboard"); return { message: "Test afgewezen" }; }));
  app.post("/api/learning/:agentId/experiments/:id/start", requireAdmin, run(async (req) => {
    const cost = Number((req.body as { costCents?: unknown } | undefined)?.costCents);
    await startExperiment(await own(req), { byJarne: true, ...(Number.isFinite(cost) && cost >= 0 ? { costCents: cost } : {}) });
    return { message: "Test gestart; de agent meet hem" };
  }));

  app.post("/api/learning/:agentId/docs/:kind/revert", requireAdmin, run(async (req) => {
    const kind = String(req.params.kind);
    if (!DOC_KINDS.has(kind)) throw new Error("Onbekend document");
    const v = await revertDoc(agentOf(req).id, kind, Number((req.body as { version?: unknown } | undefined)?.version));
    return { message: `Teruggezet (nu versie ${v})` };
  }));
}

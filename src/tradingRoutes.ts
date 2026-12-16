// The paper traders on the dashboard (split out of server.ts, 16 Dec): copy-trade, the learning trader with its
// simulation, paper portfolio and Grok settings, and the swing test.
import type { Express, NextFunction, Request, Response } from "express";
import { db } from "./db.js";
import { agentLogger } from "./lib/logger.js";
import { copyTradeReport, listReports } from "./agents/copytrade.js";
import { learnerReport } from "./agents/learnerView.js";
import { learnerSim } from "./agents/learnerSim.js";
import { swingReport } from "./agents/swingView.js";
import { loadGrokSettings, saveGrokSettings, scheduleText } from "./integrations/grokX.js";
import { paperView } from "./agents/paperPortfolio.js";
import { parseSimParams } from "./lib/learnerSim.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function tradingRoutes(app: Express, requireAdmin: Mw) {
  app.get("/api/copytrade", requireAdmin, async (_req, res) => {
    res.json(await copyTradeReport());
  });

  // The learning trader (Jarne, 12 Dec): scoreboard, readiness, lessons, post-mortems, scored signals and activity.
  app.get("/api/learner", requireAdmin, async (_req, res) => {
    res.json(await learnerReport());
  });

  // "Wat als je had ingezet?" (Jarne, 12 Dec): a stake per trade over 7/30/90 days, the trader's out-of-sample picks
  // against copying everything and plain BTC.
  app.get("/api/learner/sim", requireAdmin, async (req, res) => {
    const p = parseSimParams({ stake: req.query.stake, days: req.query.days });
    if (!p.ok) {
      res.status(400).json({ error: p.error });
      return;
    }
    res.json(await learnerSim({ stake: p.stake, days: p.days }));
  });

  // The paper portfolio of €100 (Jarne, 12 Dec): value, against BTC, the curve, open positions, every trade and the exits.
  app.get("/api/learner/paper", requireAdmin, async (_req, res) => {
    res.json(await paperView());
  });

  // The swing test on paper (Jarne, 15 Dec): next to the learner and BTC from the same start, positions with their exit plan.
  app.get("/api/swing", requireAdmin, async (_req, res) => {
    res.json(await swingReport());
  });

  // Grok's cap and questions per day (Jarne, 12 Dec): one setting, read at run time. Only this admin request changes it;
  // the Brain never raises its own cap.
  app.get("/api/learner/grok", requireAdmin, async (_req, res) => {
    const settings = await loadGrokSettings();
    res.json({ settings, text: scheduleText(settings) });
  });

  app.post("/api/learner/grok", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { capCents?: unknown; marketPerDay?: unknown; researchPerDay?: unknown };
    try {
      const settings = await saveGrokSettings({ capCents: b.capCents, marketPerDay: b.marketPerDay, researchPerDay: b.researchPerDay });
      await agentLogger("learner").info(`Grok-instelling gewijzigd door de beheerder: ${scheduleText(settings)}`);
      res.json({ settings, text: scheduleText(settings) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get("/api/copytrade/reports", requireAdmin, async (_req, res) => {
    res.json(await listReports());
  });

  app.get("/api/copytrade/reports/:id", requireAdmin, async (req, res) => {
    const r = await db.copyReport.findUnique({ where: { id: String(req.params.id) } });
    if (!r) {
      res.status(404).json({ error: "No such report" });
      return;
    }
    res.json(r);
  });
}

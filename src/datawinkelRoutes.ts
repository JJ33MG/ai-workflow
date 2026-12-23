// Datawinkel agent (Jarne, 15 Dec): the dashboard API for the market study, proposals, our Actors against the leaders,
// lessons and the daily cap. Read-only towards Apify; the only writes are the agent's own settings and guidance undo.
import { freshnessView, kickRefresh } from "./lib/freshRefresh.js";
import type { Express, NextFunction, Request, Response } from "express";
import { SETTINGS_KEY, datawinkelView, revertGuidance } from "./agents/datawinkel.js";
import { getSetting, setSetting } from "./db.js";
import { dwSettings } from "./lib/datawinkel.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function datawinkelRoutes(app: Express, requireAdmin: Mw) {
  app.get("/api/datawinkel", requireAdmin, async (_req, res) => {
    try {
      kickRefresh(["apify-visibility"]);
      res.json({ ...(await datawinkelView()), freshness: await freshnessView(["apify-visibility"]) });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post("/api/datawinkel/settings", requireAdmin, async (req, res) => {
    const prev = (await getSetting<Record<string, unknown>>(SETTINGS_KEY)) ?? {};
    const next = dwSettings({ ...prev, ...(req.body as Record<string, unknown>) });
    await setSetting(SETTINGS_KEY, next);
    res.json({ message: `Datawinkel: max €${(next.capCents / 100).toFixed(2)} per dag, ${next.proposalsPerWeek} voorstel(len) per week`, settings: next });
  });

  app.post("/api/datawinkel/guidance/revert", requireAdmin, async (req, res) => {
    try {
      const v = await revertGuidance(Number((req.body as { version?: unknown }).version));
      res.json({ message: `Richtlijnen teruggezet (nu versie ${v})` });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });
}

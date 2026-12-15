// The idea lab on the dashboard's Ideeën page (Jarne, 15 Dec): its view, its settings (cap and pitches a day, within
// bounds), undoing a guidance version, and linking a built idea to the business it became (for its outcome).
import type { Express, NextFunction, Request, Response } from "express";
import { BUSINESSES } from "./businesses.js";
import { LAB_KEY, labView, revertGuidance } from "./agents/ideaLab.js";
import { db, getSetting, setSetting } from "./db.js";
import { labSettings } from "./lib/ideaLab.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function ideaLabRoutes(app: Express, requireAdmin: Mw) {
  app.get("/api/idea-lab", requireAdmin, async (_req, res) => {
    res.json(await labView());
  });

  app.post("/api/idea-lab/settings", requireAdmin, async (req, res) => {
    const prev = (await getSetting<Record<string, unknown>>(LAB_KEY)) ?? {};
    const next = labSettings({ ...prev, ...(req.body as Record<string, unknown>) });
    await setSetting(LAB_KEY, next);
    res.json({ message: `Ideeënlab: max €${(next.capCents / 100).toFixed(2)} per dag, ${next.pitchesPerDay} pitch(es)`, settings: next });
  });

  app.post("/api/idea-lab/guidance/revert", requireAdmin, async (req, res) => {
    try {
      const v = await revertGuidance(Number((req.body as { version?: unknown }).version));
      res.json({ message: `Richtlijnen teruggezet (nu versie ${v})` });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/idea-lab/ideas/:id/business", requireAdmin, async (req, res) => {
    const raw = String((req.body as { businessId?: unknown }).businessId ?? "");
    const businessId = raw ? (BUSINESSES.find((b) => b.id === raw)?.id ?? null) : null;
    if (raw && !businessId) {
      res.status(400).json({ error: "Onbekend bedrijf" });
      return;
    }
    const idea = await db.idea.findUnique({ where: { id: String(req.params.id) } });
    if (!idea) {
      res.status(404).json({ error: "Idee niet gevonden" });
      return;
    }
    await db.idea.update({ where: { id: idea.id }, data: { businessId } });
    res.json({ message: businessId ? `${idea.title} telt nu bij ${businessId}` : `${idea.title}: geen bedrijf meer` });
  });
}

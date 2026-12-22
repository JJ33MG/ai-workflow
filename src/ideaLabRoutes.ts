// The idea lab on the dashboard's Ideeën page (Jarne, 15 Dec): its view, its settings (cap and pitches a day, within
// bounds), undoing a guidance version, and linking a built idea to the business it became (for its outcome).
import type { Express, NextFunction, Request, Response } from "express";
import { BUSINESSES } from "./businesses.js";
import { LAB_KEY, labView, rebuildSteer, resendOpenPitches, revertGuidance } from "./agents/ideaLab.js";
import { db, getSetting, setSetting } from "./db.js";
import { labSettings } from "./lib/ideaLab.js";
import { parseFeedback } from "./lib/ideaFeedback.js";
import { recordFeedback } from "./lib/ideaVotes.js";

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

  // Jarne's feedback on one idea (22 Dec): typed or dictated, with an optional vote (through the normal vote path).
  app.get("/api/idea-lab/ideas/:id/feedback", requireAdmin, async (req, res) => {
    const idea = await db.idea.findUnique({ where: { id: String(req.params.id) } });
    if (!idea) {
      res.status(404).json({ error: "Idee niet gevonden" });
      return;
    }
    const feedback = await db.ideaFeedback.findMany({ where: { ideaId: idea.id }, orderBy: { createdAt: "desc" } });
    res.json({ idea, feedback });
  });

  app.post("/api/idea-lab/ideas/:id/feedback", requireAdmin, async (req, res) => {
    let f;
    try {
      f = parseFeedback(req.body);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }
    try {
      const row = await recordFeedback({ ideaId: String(req.params.id), ...f });
      const VOTE: Record<string, string> = { build: "bouwen", later: "later", no: "nee" };
      res.json({ id: row.id, message: `Genoteerd${f.vote ? ` (${VOTE[f.vote]})` : ""}: het lab past zich aan` });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // General feedback: "Wat voor ideeën wil je meer/minder?"
  app.get("/api/idea-lab/feedback", requireAdmin, async (_req, res) => {
    res.json({ feedback: await db.ideaFeedback.findMany({ orderBy: { createdAt: "desc" }, take: 100 }) });
  });

  app.post("/api/idea-lab/feedback", requireAdmin, async (req, res) => {
    let f;
    try {
      f = parseFeedback({ ...(req.body as object), vote: null });
      if (!f.text) throw new Error("Schrijf of spreek kort in wat je wil");
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }
    const row = await recordFeedback({ ideaId: null, text: f.text, source: f.source });
    res.json({ id: row.id, message: "Genoteerd: het lab past zich aan" });
  });

  /** Rebuild "Jarne wil / wil niet" now (normally a task after each feedback). */
  app.post("/api/idea-lab/feedback/learn", requireAdmin, async (_req, res) => {
    const steer = await rebuildSteer({ force: true });
    res.json({ message: steer ? `Bijgewerkt: ${steer.wants.length} wil, ${steer.wantsNot.length} wil niet` : "Nog geen feedback", steer });
  });

  // Jarne, 22 Dec: "stuur mij de pitches nog eens door".
  app.post("/api/idea-lab/pitches/resend", requireAdmin, async (_req, res) => {
    const r = await resendOpenPitches();
    res.json({ message: r.count ? `${r.count} open pitch(es) opnieuw in de wachtrij voor Telegram (binnen de daglimiet, buiten de stille uren)` : "Geen open pitches", ...r });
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

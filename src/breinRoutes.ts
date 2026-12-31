// The API of "Tweede brein" (src/breinPage.ts); every route is for the owner only.
import type { Express, NextFunction, Request, Response } from "express";
import { BreinError, about, askBrein, fullRule, moveThought, places, removeThought, saveThought, summarise, thoughts, toRule, toTask } from "./breinPage.js";
import { barrierView } from "./agents/barrier.js";
import { readGaps } from "./agents/gaps.js";
import { FoundError, openFound, settleFound } from "./agents/found.js";
import { steadyView } from "./lib/steady.js";
import { ResearchError, askResearcher, removeResearch, researchView } from "./agents/researcher.js";
import { CeoTalkError } from "./ceoTalk.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function breinRoutes(app: Express, requireAdmin: Mw) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      res.json(await fn(req));
    } catch (err) {
      res.status(err instanceof BreinError || err instanceof ResearchError || err instanceof FoundError || err instanceof CeoTalkError ? 400 : 500).json({ error: (err as Error).message });
    }
  };
  const body = (req: Request) => (req.body ?? {}) as Record<string, unknown>;
  const q = (req: Request, k: string) => (typeof req.query[k] === "string" ? String(req.query[k]) : "");
  const id = (req: Request) => String(req.params.id);

  app.get("/api/brein", requireAdmin, run(async () => ({ ...(await places()), thoughts: await thoughts() })));
  app.get("/api/brein/ask", requireAdmin, run(async (req) => ({ answers: await askBrein(q(req, "q")) })));
  app.post("/api/brein/summary", requireAdmin, run(async (req) => summarise(String(body(req).q ?? ""))));
  app.get("/api/brein/research", requireAdmin, run(async () => researchView()));
  // The two that are always at work (31 Dec): are they, and what stands in the way of a payment now.
  app.get("/api/brein/steady", requireAdmin, run(async () => ({ agents: await steadyView(), barriers: await barrierView(), gaps: await readGaps() })));
  // Everything the two found that nobody solved yet, at once (31 Dec: "mogen ze die gewoon zelf oplossen"): the work blocks
  // take it from here instead of waiting for the list of 05:43 and 20:43, and say here what came of it.
  app.get("/api/brein/found", requireAdmin, run(async () => ({ found: await openFound() })));
  app.post("/api/brein/found/:key/outcome", requireAdmin, run(async (req) => settleFound(String(req.params.key), String(body(req).status), String(body(req).note ?? ""))));
  app.post("/api/brein/research", requireAdmin, run(async (req) => askResearcher(String(body(req).q ?? ""))));
  app.delete("/api/brein/research/:id", requireAdmin, run(async (req) => { await removeResearch(id(req)); return { message: "Onderzoek verwijderd" }; }));
  app.get("/api/brein/about", requireAdmin, run(async (req) => about(q(req, "id"))));
  app.get("/api/brein/rule", requireAdmin, run(async (req) => fullRule(q(req, "note"), q(req, "name"))));
  app.post("/api/brein/thoughts", requireAdmin, run(async (req) => saveThought(String(body(req).text ?? ""))));
  app.post("/api/brein/thoughts/:id/business", requireAdmin, run(async (req) => { const b = body(req).businessId; return moveThought(id(req), typeof b === "string" && b ? b : null); }));
  app.post("/api/brein/thoughts/:id/rule", requireAdmin, run(async (req) => toRule(id(req))));
  app.post("/api/brein/thoughts/:id/task", requireAdmin, run(async (req) => toTask(id(req))));
  app.delete("/api/brein/thoughts/:id", requireAdmin, run(async (req) => { await removeThought(id(req)); return { message: "Gedachte verwijderd" }; }));
}

// Overleg (Jarne, 16 Dec): the dashboard API of the agents' conversations (lib/overleg.ts). Jarne reads every thread, filters
// by agent, business and status, asks the agents a question (answered by the day tick) and sets the daily cap.
// Nothing here spends, posts or changes a live setting; his verdict on an escalation goes through the normal approval.
import type { Express, NextFunction, Request, Response } from "express";
import { listThreads, liveConversations, openQuestion, overlegSummary, saveOverlegSettings, threadView } from "./lib/overleg.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const STATUSES = new Set(["open", "decided", "escalated"]);
const KINDS = new Set(["share", "question", "pitch", "debate", "decision"]);

export function overlegRoutes(app: Express, requireAdmin: Mw) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      res.json(await fn(req));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
  const q = (req: Request, k: string) => (typeof req.query[k] === "string" && req.query[k] ? String(req.query[k]).slice(0, 80) : undefined);

  app.get("/api/overleg", requireAdmin, run(async (req) => {
    const status = q(req, "status"), kind = q(req, "kind");
    if (status && !STATUSES.has(status)) throw new Error("Onbekende status");
    if (kind && !KINDS.has(kind)) throw new Error("Onbekende soort");
    const [summary, threads] = await Promise.all([overlegSummary(), listThreads({ agent: q(req, "agent"), business: q(req, "business"), status, kind })]);
    return { ...summary, threads };
  }));

  // For the village (island): who is talking to whom right now. Shape documented at liveConversations (lib/overleg.ts).
  app.get("/api/overleg/live", requireAdmin, run(async (req) => liveConversations(new Date(), Number(q(req, "minutes") ?? 30))));

  app.get("/api/overleg/threads/:id", requireAdmin, run(async (req) => {
    const t = await threadView(String(req.params.id));
    if (!t) throw new Error("Gesprek niet gevonden");
    return t;
  }));

  app.post("/api/overleg/questions", requireAdmin, run(async (req) => {
    const b = (req.body ?? {}) as { topic?: unknown; agentIds?: unknown; businessId?: unknown };
    const t = await openQuestion({ topic: String(b.topic ?? ""), agentIds: Array.isArray(b.agentIds) ? b.agentIds.map(String).slice(0, 4) : undefined, businessId: typeof b.businessId === "string" ? b.businessId : null });
    return { message: "Vraag gesteld: de agents antwoorden in de komende 20-minutenrondes (07:00-23:00), de CEO-agent vat samen", id: t.id };
  }));

  app.post("/api/overleg/settings", requireAdmin, run(async (req) => {
    const s = await saveOverlegSettings((req.body ?? {}) as Record<string, unknown>);
    return { message: `Overleg: max €${(s.capCents / 100).toFixed(2)} per dag, ${s.maxThreads} onderwerp(en) per nacht, ${s.tickSteps} stap(pen) per 20 minuten, ${s.perAgentHour} bericht(en) per agent per uur`, settings: s };
  }));
}

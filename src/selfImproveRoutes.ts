// The Verbeterlijst (Jarne, 17 Dec: "improve yourself, don't ask"): the list Claude's work blocks read first, and the
// dashboard page. GET the ranked open items with what Jarne said before; POST a status with a note (the work block marks
// what it fixed). "Wat zei Jarne al?" is open to any question via GET /api/self-improve/precedent?q=…
import type { Express, NextFunction, Request, Response } from "express";
import { selfImproveView, setItemStatus } from "./agents/selfImprove.js";
import { whatJarneSaid } from "./lib/jarneSaid.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function selfImproveRoutes(app: Express, requireAdmin: Mw) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      res.json(await fn(req));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  app.get("/api/self-improve", requireAdmin, run(() => selfImproveView()));

  app.get("/api/self-improve/precedent", requireAdmin, run(async (req) => {
    const q = String(req.query.q ?? "").trim().slice(0, 500);
    if (!q) throw new Error("q is verplicht");
    return { query: q, matches: await whatJarneSaid(q, { k: 5 }) };
  }));

  app.post("/api/self-improve/:id/status", requireAdmin, run(async (req) => {
    const b = (req.body ?? {}) as { status?: unknown; note?: unknown; by?: unknown };
    const it = await setItemStatus(String(req.params.id), String(b.status ?? ""), String(b.note ?? ""), typeof b.by === "string" ? b.by : "claude");
    return { message: `Werkpunt staat op "${it.status}"`, item: it };
  }));
}

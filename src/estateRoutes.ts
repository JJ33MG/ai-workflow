// The page of the real estate agent (Jarne, 1 Jan: "dan maak ik gewoon een nieuw blad voor deze agent"); for the owner only.
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import type { Express, NextFunction, Request, Response } from "express";
import { VASTGOED, budgetView, cityPlan, estateView } from "./agents/vastgoed.js";
import { steadyView } from "./lib/steady.js";
import { type Deal, dealModel, stressTests } from "./lib/vastgoed.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const LIMITS: Record<string, [number, number, number]> = {
  price: [5000, 5_000_000, 150_000], monthlyRent: [0, 50_000, 0], buyerCostsPct: [0, 30, 8], renovation: [0, 2_000_000, 0], ltvPct: [0, 90, 0], ratePct: [0, 30, 4], loanYears: [5, 35, 25], years: [1, 30, 10],
  growthPct: [-5, 8, 0], rentGrowthPct: [-5, 8, 0], sellerCostsPct: [0, 15, 4], rentalTaxPct: [0, 60, 20], cgtPct: [0, 60, 15], monthsUntilLet: [0, 12, 2],
};
const pack = promisify(gzip);
export class DealError extends Error {}
/** Only numbers, each within what can be true; nothing filled in stays at the value the page shows. */
export function readDeal(b: Record<string, unknown>): Deal {
  const out: Record<string, number> = {};
  for (const [k, [lo, hi, std]] of Object.entries(LIMITS)) {
    const raw = b[k], v = raw === undefined || raw === null || raw === "" ? std : Number(String(raw).replace(",", "."));
    if (!Number.isFinite(v) || v < lo || v > hi) throw new DealError(`${k}: vul een getal in tussen ${lo} en ${hi}`);
    out[k] = v;
  }
  if (!out.monthlyRent) throw new DealError("Vul de huur per maand in");
  return out as unknown as Deal;
}

export function estateRoutes(app: Express, requireAdmin: Mw) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      const out = JSON.stringify(await fn(req));
      // Two megabytes of figures with their sources: packed it is a tenth of that on his phone.
      if (out.length > 50_000 && req.acceptsEncodings("gzip")) { res.set({ "Content-Type": "application/json; charset=utf-8", "Content-Encoding": "gzip", Vary: "Accept-Encoding" }).end(await pack(out)); return; }
      res.type("json").send(out);
    } catch (err) { res.status(err instanceof DealError ? 400 : 500).json({ error: (err as Error).message }); }
  };
  app.get("/api/estate", requireAdmin, run(async () => ({ ...(await estateView()), steady: (await steadyView()).find((s) => s.agentId === VASTGOED) })));
  app.get("/api/estate/plan", requireAdmin, run(async (req) => { const p = await cityPlan(String(req.query.city ?? "")); if (!p) throw new DealError("Die stad ken ik niet"); return p; }));
  app.get("/api/estate/budget", requireAdmin, run(async (req) => { const own = Number(req.query.own); if (!Number.isFinite(own) || own < 20_000 || own > 2_000_000) throw new DealError("Geef een bedrag tussen 20.000 en 2.000.000 euro"); return budgetView(own); }));
  app.post("/api/estate/deal", requireAdmin, run(async (req) => { const d = readDeal((req.body ?? {}) as Record<string, unknown>); return { ...dealModel(d), stress: stressTests(d) }; }));
}

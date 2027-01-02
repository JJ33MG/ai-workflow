// The page of the investment agent (Jarne, 2 Jan); for the owner only. His amounts live in the database and nowhere else.
import type { Express, NextFunction, Request, Response } from "express";
import { MAX_ASKS, PROFILE_KEY, WEALTH, holdingsOf, wealthView, research } from "./agents/wealth.js";
import { config } from "./config.js";
import { db, getSetting, setSetting } from "./db.js";
import { startOfDay } from "./lib/money.js";
import { steadyView } from "./lib/steady.js";
import { enqueue } from "./lib/tasks.js";
import { type Kind, compareHabits, lumpVsSpread, project, returnsOf } from "./lib/wealthMath.js";
import { MODELS, kindsOf, windows } from "./lib/wealthMixes.js";
import { type Investor, ProfileError, advise, monthlyBuys, readInvestor } from "./lib/wealthProfile.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const field = (b: Record<string, unknown>, k: string, label: string, lo: number, hi: number, std: number) => { const r = b[k]; if (r === undefined || r === null || r === "") return std; const v = Number(String(r).replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); if (!Number.isFinite(v) || v < lo || v > hi) throw new ProfileError(`${label}: vul een getal in tussen ${lo.toLocaleString("nl-BE")} en ${hi.toLocaleString("nl-BE")}`); return v; };
export function readPlan(b: Record<string, unknown>) {
  return { initial: field(b, "initial", "Beginbedrag", 0, 10_000_000, 0), monthly: field(b, "monthly", "Per maand", 0, 100_000, 500), annualPct: field(b, "annualPct", "Rendement", -20, 20, 6), years: Math.round(field(b, "years", "Jaren", 1, 50, 20)), feePct: field(b, "feePct", "Kosten", 0, 5, 0.2), inflationPct: field(b, "inflationPct", "Inflatie", 0, 20, 2), taxPct: field(b, "taxPct", "Belasting", 0, 50, 0) };
}

export function wealthRoutes(app: Express, requireAdmin: Mw) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => { try { res.json(await fn(req)); } catch (err) { res.status(err instanceof ProfileError ? 400 : 500).json({ error: (err as Error).message }); } };
  const body = (req: Request) => (req.body ?? {}) as Record<string, unknown>;
  app.get("/api/wealth", requireAdmin, run(async () => ({ ...(await wealthView()), steady: (await steadyView()).find((s) => s.agentId === WEALTH) })));
  app.post("/api/wealth/profile", requireAdmin, run(async (req) => { const p = { ...readInvestor(body(req)), savedAt: new Date().toISOString() }; await setSetting(PROFILE_KEY, p); return { ok: true }; }));
  app.delete("/api/wealth/profile", requireAdmin, run(async () => { await setSetting(PROFILE_KEY, {}); return { ok: true }; }));
  app.post("/api/wealth/project", requireAdmin, run(async (req) => { const p = readPlan(body(req)); return { plan: p, chosen: project(p), rates: [3, 5, 7, 8, 10, 12].map((annualPct) => ({ annualPct, ...project({ ...p, annualPct }) })), path: Array.from({ length: p.years + 1 }, (_, y) => ({ year: y, ...(y ? project({ ...p, years: y }) : { contributed: p.initial, final: p.initial }) })) }; }));
  app.post("/api/wealth/month", requireAdmin, run(async (req) => {
    const b = body(req), amount = field(b, "amount", "Bedrag", 25, 100_000, 500), p = (await getSetting<Investor>(PROFILE_KEY)) ?? {}, a = advise(p), m = MODELS.find((x) => x.id === b.model);
    if (!a && !m) throw new ProfileError("Kies een voorbeeld, of vul eerst je situatie in");
    const mix = m ? kindsOf(m.weights) : a!.mix, holdings = (await holdingsOf(p)).map((h) => ({ kind: h.kind as Kind, valueEur: h.valueEur }));
    return { ...monthlyBuys(amount, mix, holdings), mix, personal: !m, counted: holdings.length };
  }));
  app.get("/api/wealth/timing", requireAdmin, run(async () => { const h = research().h, w = windows(h).long, r = returnsOf(h.series.world, w.from, w.to), cash = returnsOf(h.series.cash, w.from, w.to); return { from: w.from, to: w.to, spread: [3, 6, 12].map((m) => lumpVsSpread(r, cash, m)), habits: compareHabits(r, cash, 10) }; }));
  app.get("/api/wealth/report/:id", requireAdmin, run(async (req) => { const r = await db.wealthReport.findUnique({ where: { id: String(req.params.id) } }); if (!r || r.kind === "scan") throw new ProfileError("Dit verslag bestaat niet"); return r; }));
  app.post("/api/wealth/ask", requireAdmin, run(async (req) => {
    const question = String(body(req).question ?? "").trim(); if (question.length < 8 || question.length > 400) throw new ProfileError("Schrijf je idee in één of twee zinnen");
    const today = startOfDay(new Date(), config.timezone); if ((await db.task.count({ where: { agentId: WEALTH, type: "opinion", createdAt: { gte: today } } })) >= MAX_ASKS) throw new ProfileError(`Hoogstens ${MAX_ASKS} vragen per dag; morgen kan het weer`);
    await enqueue(WEALTH, "opinion", { question }); return { ok: true };
  }));
}

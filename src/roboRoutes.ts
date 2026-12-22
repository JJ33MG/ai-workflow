// The calm robo-investor on the dashboard (Jarne, 22 Dec): its state, journal, paper value and the historical test.
// Real money is not a setting here: "echt" is refused; it stays Jarne's decision outside this code.
import { readFileSync } from "node:fs";
import type { Express, NextFunction, Request, Response } from "express";
import { addDeposit, loadSettings, resume, roboView, saveSettings, type Mode } from "./agents/robo.js";
import { DESIGN_RULES, TAX_NOTE } from "./lib/robo.js";
import { backtestReport, type Report } from "./lib/roboBacktest.js";
import { SOURCES, type HistoryRow } from "./lib/roboData.js";
import { enqueue } from "./lib/tasks.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

let report: Report | null = null;
/** The backtest on the committed history: computed once per process (it only changes with a new build of the data). */
export function roboReport(): Report {
  if (!report) {
    const h = JSON.parse(readFileSync(new URL("./data/roboHistory.json", import.meta.url), "utf8")) as { rows: HistoryRow[] };
    report = backtestReport(h.rows, DESIGN_RULES);
  }
  return report;
}

export function roboRoutes(app: Express, requireAdmin: Mw) {
  app.get("/api/robo", requireAdmin, async (_req, res) => {
    const r = roboReport();
    res.json({
      ...(await roboView()),
      taxNote: TAX_NOTE,
      backtest: { data: r.data, windows: r.windows, robo: r.robo, benchmarks: r.benchmarks, rules: r.rules.map(({ rule, label, keep, why }) => ({ rule, label, keep, why })), pass: r.pass, profiles: r.profiles, outlooks: r.outlooks, outlook6040: r.outlook6040, curve: r.curve, sources: SOURCES },
    });
  });

  app.get("/api/robo/backtest", requireAdmin, (_req, res) => {
    res.json({ ...roboReport(), sources: SOURCES });
  });

  app.post("/api/robo/settings", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { profile?: string; startEur?: number; mode?: string; cryptoShare?: number };
    if (b.mode != null && b.mode !== "papier" && b.mode !== "demo") {
      res.status(400).json({ error: "Alleen papier of demo. Echt geld is Jarnes beslissing en bestaat niet als instelling." });
      return;
    }
    const before = await loadSettings();
    const after = await saveSettings({ profile: b.profile as never, startEur: b.startEur, mode: b.mode as Mode | undefined, cryptoShare: b.cryptoShare });
    res.json({ before, after });
  });

  app.post("/api/robo/deposit", requireAdmin, async (req, res) => {
    const amount = Number((req.body as { amount?: number } | undefined)?.amount);
    if (!Number.isFinite(amount) || amount < 25 || amount > 1_000_000) { res.status(400).json({ error: "een bedrag van minstens €25" }); return; }
    if ((await loadSettings()).mode !== "papier") { res.status(400).json({ error: "Stortingen hier zijn alleen voor de papieren portefeuille." }); return; }
    const s = await addDeposit(amount);
    res.json({ pending: s.pendingDeposits, message: "Wordt belegd bij de volgende ronde (werkdagen 16:47), eerst wat onder zijn doel zit." });
  });

  app.post("/api/robo/run", requireAdmin, async (_req, res) => {
    await enqueue("robo", "robo_daily", {}, { maxAttempts: 1 });
    res.json({ message: "De rustige belegger kijkt nu na; het resultaat staat zo in het logboek hieronder." });
  });

  app.post("/api/robo/resume", requireAdmin, async (req, res) => {
    const note = String((req.body as { note?: string } | undefined)?.note ?? "").trim();
    if (!note) { res.status(400).json({ error: "zeg kort wat nagekeken is" }); return; }
    res.json({ resumed: await resume((await loadSettings()).mode, note) });
  });
}

// The calm robo-investor on the dashboard (Jarne, 22 Dec): its state, journal, paper value and the historical test.
// Real money is not a setting here: "echt" is refused; it stays Jarne's decision outside this code.
import { readFileSync } from "node:fs";
import type { Express, NextFunction, Request, Response } from "express";
import { addDeposit, addMetal, loadSettings, removeMetal, resume, roboView, saveSettings, type MetalInput, type Mode } from "./agents/robo.js";
import { DESIGN_CS, TAX_NOTE } from "./lib/robo.js";
import { backtestReport, type CSReport } from "./lib/roboBacktest.js";
import { SOURCES, type HistoryRow } from "./lib/roboData.js";
import { enqueue } from "./lib/tasks.js";
import { leversView, saveLeverSettings } from "./agents/roboLearning.js";
import { buyPlan } from "./lib/roboBuyPlan.js";
import { PROFILES, type ProfileId } from "./lib/robo.js";
import { db } from "./db.js";
import { quotesDiagnostic } from "./integrations/roboQuotes.js";

/** Tax points on physical metal for the dashboard: to be checked, never advice. */
export const METALS_TAX_NOTE =
  "Geen belastingadvies, laten nakijken. Beleggingsgoud (baren en munten die aan de EU-definitie voldoen) is in de hele EU vrij van btw (richtlijn 2006/112, art. 346); zilver niet: in Tsjechië 21% btw (sommige handelaars gebruiken voor munten de margeregeling, dan minder). Of en wanneer winst op fysiek metaal belast is (als roerende zaak, niet als effect), hangt af van je fiscale woonplaats en hoe lang je het hebt: laat dat nakijken door een belastingadviseur.";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

let report: CSReport | null = null;
/** The backtest on the committed history: computed once per process (it only changes with a new build of the data). */
export function roboReport(): CSReport {
  if (!report) {
    const h = JSON.parse(readFileSync(new URL("./data/roboHistory.json", import.meta.url), "utf8")) as { rows: HistoryRow[] };
    report = backtestReport(h.rows, DESIGN_CS);
  }
  return report;
}

export function roboRoutes(app: Express, requireAdmin: Mw) {
  app.get("/api/robo", requireAdmin, async (_req, res) => {
    const r = roboReport();
    res.json({
      ...(await roboView()),
      taxNote: TAX_NOTE,
      metalsTaxNote: METALS_TAX_NOTE,
      backtest: {
        data: r.data, windows: r.windows, chosen: r.chosen, core: r.core, satellites: r.satellites, satWhy: r.satWhy, stops: r.stops, stopWhy: r.stopWhy, splits: r.splits, splitWhy: r.splitWhy,
        compare: r.compare, stats: r.stats, pass: r.pass, profiles: r.profiles, outlooks: r.outlooks, outlookCore: r.outlookCore, outlook6040: r.outlook6040, curve: r.curve, metals: r.metals, sources: SOURCES,
      },
    });
  });

  app.get("/api/robo/backtest", requireAdmin, (_req, res) => {
    res.json({ ...roboReport(), sources: SOURCES });
  });

  app.post("/api/robo/settings", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { profile?: string; startEur?: number; mode?: string; cryptoShare?: number; goldShare?: number };
    if (b.mode != null && b.mode !== "papier" && b.mode !== "demo") {
      res.status(400).json({ error: "Alleen papier of demo. Echt geld is Jarnes beslissing en bestaat niet als instelling." });
      return;
    }
    const before = await loadSettings();
    const after = await saveSettings({ profile: b.profile as never, startEur: b.startEur, mode: b.mode as Mode | undefined, cryptoShare: b.cryptoShare, goldShare: b.goldShare });
    // (22 Dec) Every settings change is journalled with where it came from, so "who set the profile?" has an answer.
    const changed = (Object.keys(after) as (keyof typeof after)[]).filter((k) => before[k] !== after[k]);
    if (changed.length) {
      const day = new Date().toISOString().slice(0, 10);
      const from = String(req.get("x-robo-source") ?? (req.get("referer") ? "dashboard" : `api (${String(req.get("user-agent") ?? "?").slice(0, 40)})`));
      const reason = `Instelling gewijzigd via ${from}: ${changed.map((k) => `${k} ${String(before[k])} → ${String(after[k])}`).join(", ")}.`;
      await db.roboDecision.create({ data: { key: `${after.mode}:${day}:instelling:${Date.now()}`, day, mode: after.mode, sleeve: "beide", kind: "instelling", action: "instelling", reason } });
    }
    res.json({ before, after });
  });

  // Slimme punten (Jarne, 22 Dec): the sourced lever list, its euro effect, the weekly report, the loop's scoreboard.
  app.get("/api/robo/levers", requireAdmin, async (_req, res) => {
    res.json(await leversView());
  });
  app.post("/api/robo/levers/settings", requireAdmin, async (req, res) => {
    res.json({ settings: await saveLeverSettings((req.body ?? {}) as Record<string, unknown>) });
  });

  // Wat koop je concreet (Jarne, 22 Dec: "waar ik echt zie waar ik moet investeren, in welke ETF's"): per pot, per position.
  app.get("/api/robo/buy-plan", requireAdmin, async (req, res) => {
    const amount = Number(req.query.amount ?? 10_000);
    if (!Number.isFinite(amount) || amount < 100 || amount > 10_000_000) { res.status(400).json({ error: "een bedrag tussen €100 en €10.000.000" }); return; }
    const v = await roboView(1);
    const profile = (String(req.query.profile ?? v.settings.profile) in PROFILES ? String(req.query.profile ?? v.settings.profile) : v.settings.profile) as ProfileId;
    const sig = v.state.sat.stopped ? null : v.state.sat.signal;
    res.json(buyPlan({
      amountEur: amount, profile, goldShare: v.settings.goldShare,
      satWeights: v.state.sat.stopped ? { equity: 0, bonds: 0, gold: 0, cash: 1, crypto: 0 } : sig?.weights ?? null,
      satLine: v.state.sat.stopped ? "de stop is actief: alles in de geldmarkt tot het signaal draait" : sig?.line ?? null,
      goldEurPerGram: v.metals.prices?.eurPerGram?.gold ?? null,
    }));
  });

  app.post("/api/robo/deposit", requireAdmin, async (req, res) => {
    const amount = Number((req.body as { amount?: number } | undefined)?.amount);
    if (!Number.isFinite(amount) || amount < 25 || amount > 1_000_000) { res.status(400).json({ error: "een bedrag van minstens €25" }); return; }
    if ((await loadSettings()).mode !== "papier") { res.status(400).json({ error: "Stortingen hier zijn alleen voor de papieren portefeuille." }); return; }
    const s = await addDeposit(amount);
    res.json({ pending: s.pendingDeposits, message: "Wordt belegd bij de volgende ronde (werkdagen 16:47), eerst wat onder zijn doel zit." });
  });

  // Jarne's physical gold and silver (22 Dec): entered by hand, never traded by the robo.
  app.post("/api/robo/metals", requireAdmin, async (req, res) => {
    const r = await addMetal((req.body ?? {}) as Partial<MetalInput>);
    if (!r.ok) { res.status(400).json({ error: r.error }); return; }
    res.json({ holding: r.row, message: "Bewaard: de volgende ronde waardeert het tegen de spotprijs en telt het mee in de Basis." });
  });

  app.delete("/api/robo/metals/:id", requireAdmin, async (req, res) => {
    const ok = await removeMetal(String(req.params.id));
    res.status(ok ? 200 : 404).json({ removed: ok });
  });

  /** Read-only: what every price source answers from this server, and the verdict of the robo's own check. */
  app.get("/api/robo/quotes-check", requireAdmin, async (_req, res) => {
    res.json(await quotesDiagnostic());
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

// The robo-investor gets smarter (Jarne, 22 Dec: "dat hij mij meer informatie geeft en zichzelf constant slimmer maakt";
// CLAUDE.md "Every agent learns"). On the shared learning loop (lib/learningLoop.ts), under the robo agent itself:
//   robo_levers_weekly   Saturday: one web-research turn over the lever list (cheap model), findings extracted against
//                        the URLs the search really returned, applied with the two-independent-sites rule
//                        (lib/roboLevers.ts applyFindings): a change or a new lever only becomes "laten nakijken" with its
//                        claim and sources; one site waits as pending. Plus the loop's own research lens (evidence bank)
//                        and the scoreboard (levers applied, euro effect, open review points, stale sources).
//   robo_weekly_report   Sunday: the plain Dutch weekly report (Basis and Speelpot result and why, decisions, levers
//                        applied and their euro effect, new levers, open "laten nakijken" points) as a versioned doc, and
//                        ONE digest line. Never a Telegram question.
// It never trades, never places or changes an order, never changes a money setting (profile, amount, mode, gold share).
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { isoWeek } from "../lib/economics.js";
import {
  type LoopAgent, type LoopDeps, LoopCapReached, assertLoopCap, currentDoc, dayKey, realLoopDeps, recordMetrics, registerLoopAgent, runLoopResearch, saveDoc, scoreboardOf, seedLoopLessons,
} from "../lib/learningLoop.js";
import { normalizeUrl } from "../lib/ideaLab.js";
import { toDigest } from "../lib/notify.js";
import {
  ASSUMPTION_LABEL, ASSUMPTIONS, applyFindings, buildWeeklyReport, type Finding, LEVER_LENSES, type Lever, leverCtx, leverRows, leverTotals, mergeWithSeed, type PendingFinding, type Residence,
  staleDays, statusFor, universeIssues, type WeeklyReport,
} from "../lib/roboLevers.js";
import type { TaskContext } from "./types.js";

const ROBO = "robo";
export const ROBO_LOOP: LoopAgent = registerLoopAgent({
  id: ROBO, businessId: "beleggen", name: "Rustige belegger (slimme punten)", ownCostsOnly: true, roles: ["markets"],
  about: "a calm robo-investor for one private person (Belgian national living in Prague; tax residence not yet confirmed) holding euro UCITS ETFs (world equity, euro government bonds, gold, money market) at Trading 212, 85% core / 15% satellite; it keeps a sourced list of LEGAL tax and cost levers (VAT on investment gold, Irish fund domicile, Czech 3-year time test and CZK 100,000 exemption, Czech DIP, TER, FX, broker fees, Belgian TOB, capital gains tax and Reynders tax) and watches for rule changes",
  lenses: LEVER_LENSES,
  kpis: [
    { key: "levers_applied", label: "Slimme punten die de robo zelf toepast", better: "up" },
    { key: "effect_applied_eur", label: "Geschat effect toegepast (€/jaar, als CZ-inwoner)", unit: "€", better: "up" },
    { key: "open_review", label: "Punten 'laten nakijken'", better: "down" },
    { key: "stale_levers", label: "Punten met een bron ouder dan 120 dagen", better: "down" },
  ],
  hardLessons: [
    { key: "hard-robo-no-trade", kind: "hard", polarity: "avoid", pattern: null, why: "CLAUDE.md Robo-investor goal / Autonomy widened: echt geld blijft Jarnes beslissing.",
      rule: "Het leren handelt nooit, plaatst of wijzigt geen orders en verandert geen geldinstelling (profiel, bedrag, modus, goudaandeel); het stelt voor en markeert 'laten nakijken'." },
    { key: "hard-robo-two-sources", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne, 21 Dec: 'alles altijd dubbel checken'.",
      rule: "Een wijziging of nieuw slim punt telt pas met twee onafhankelijke bronnen (twee verschillende sites); één bron blijft in de wachtrij." },
    { key: "hard-robo-no-advice", kind: "hard", polarity: "avoid", pattern: null, why: "Fiscale woonplaats niet bevestigd; geen belastingadvies.",
      rule: "Elk belastingpunt zegt voor welke woonplaats het geldt en is 'laten nakijken door een adviseur', nooit advies." },
  ],
});

export const LEVERS_DOC = "levers";
export const REPORT_DOC = "weekly-report";
const PENDING_KEY = `learn.${ROBO}.pendingFindings`;
const LEVER_SETTINGS_KEY = "robo.levers.settings";

/** Jarne's own inputs for the formulas (dashboard): his tax residence once confirmed, planned metal, savings buffer, DIP. */
export interface LeverSettings { residence: Residence | null; metalBuyPerYearEur: number; savingsBufferEur: number; dipContribCzk: number }
export const DEFAULT_LEVER_SETTINGS: LeverSettings = { residence: null, metalBuyPerYearEur: 0, savingsBufferEur: 0, dipContribCzk: 48_000 };
export async function loadLeverSettings(): Promise<LeverSettings> {
  return { ...DEFAULT_LEVER_SETTINGS, ...((await getSetting<Partial<LeverSettings>>(LEVER_SETTINGS_KEY)) ?? {}) };
}
export async function saveLeverSettings(patch: Partial<Record<keyof LeverSettings, unknown>>): Promise<LeverSettings> {
  const cur = await loadLeverSettings();
  const next = { ...cur };
  if (patch.residence === "cz" || patch.residence === "be" || patch.residence === null) next.residence = patch.residence;
  const n = (v: unknown, max: number) => (v != null && Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.round(Number(v)))) : null);
  const m = n(patch.metalBuyPerYearEur, 10_000_000); if (m != null) next.metalBuyPerYearEur = m;
  const s = n(patch.savingsBufferEur, 10_000_000); if (s != null) next.savingsBufferEur = s;
  const d = n(patch.dipContribCzk, 1_000_000); if (d != null) next.dipContribCzk = d;
  await setSetting(LEVER_SETTINGS_KEY, next);
  return next;
}

/** The stored lever list merged with the seed (new seed levers appear without a migration). */
export async function loadLevers(): Promise<Lever[]> {
  return mergeWithSeed((await currentDoc<{ levers: Lever[] }>(ROBO, LEVERS_DOC))?.body.levers);
}

/** The formula context from what the robo really holds and did over the last year. */
export async function leverContext(now = new Date()) {
  const settings = (await getSetting<{ mode?: string; startEur?: number }>("robo.settings")) ?? {};
  const mode = settings.mode === "demo" ? "demo" : "papier";
  const ls = await loadLeverSettings();
  const since = new Date(now.getTime() - 365 * 86_400_000).toISOString().slice(0, 10);
  const [snap, orders, metals, first] = await Promise.all([
    db.roboSnapshot.findFirst({ where: { mode }, orderBy: { day: "desc" } }),
    db.roboOrder.findMany({ where: { mode, day: { gte: since }, status: { in: ["filled", "sent"] } } }),
    db.roboMetal.findMany({ where: { removedAt: null } }),
    db.roboOrder.findFirst({ where: { mode }, orderBy: { day: "asc" }, select: { day: true } }),
  ]);
  const value = snap?.valueEur ?? settings.startEur ?? 10_000;
  const w = (snap?.weights ?? null) as Record<string, number> | null;
  const physical = ((snap?.sleeves ?? null) as { basis?: { physicalEur?: number } } | null)?.basis?.physicalEur ?? 0;
  // A full year of orders only counts as "per year" once the robo has run a year; before that, the named fallbacks.
  const fullYear = first?.day != null && first.day <= since;
  const sum = (side: string) => orders.filter((o) => o.side === side).reduce((s, o) => s + o.eur, 0);
  const goldPrice = ((await getSetting<{ metals?: { eurPerGram?: { gold?: number } } }>(`robo.state.${mode}`))?.metals?.eurPerGram?.gold) ?? null;
  return {
    settings: ls, goldPrice, mode,
    ctx: leverCtx({
      portfolioEur: value,
      blockEur: w ? { equity: (w.equity ?? 0) * value, bonds: (w.bonds ?? 0) * value, gold: (w.gold ?? 0) * value, cash: (w.cash ?? 0) * value } : null,
      physicalEur: metals.length ? physical : 0,
      sellEurPerYear: fullYear ? sum("sell") : null,
      buyEurPerYear: fullYear ? sum("buy") : null,
      ordersPerYear: fullYear ? orders.length : null,
      metalBuyPerYearEur: ls.metalBuyPerYearEur,
      savingsBufferEur: ls.savingsBufferEur,
      dipContribCzk: ls.dipContribCzk,
    }),
  };
}

/** Everything the dashboard's "Slimme punten" block shows. */
export async function leversView(now = new Date()) {
  const levers = await loadLevers();
  const { ctx, settings } = await leverContext(now);
  const rows = leverRows(levers, ctx, settings.residence).map((r) => ({ ...r, staleDays: staleDays(r, now) }));
  const report = await currentDoc<WeeklyReport>(ROBO, REPORT_DOC);
  const doc = await currentDoc<{ levers: Lever[]; at?: string }>(ROBO, LEVERS_DOC);
  return {
    settings, rows, totals: leverTotals(rows), ctx: { ...ctx, a: undefined }, assumptions: Object.entries(ASSUMPTIONS).map(([k, v]) => ({ key: k, value: v, label: ASSUMPTION_LABEL[k as keyof typeof ASSUMPTIONS] })),
    universeIssues: universeIssues(),
    report: report ? { ...report.body, at: report.at } : null,
    researchedAt: doc?.at ?? null,
    pending: ((await getSetting<PendingFinding[]>(PENDING_KEY)) ?? []).length,
    scoreboard: await scoreboardOf(ROBO_LOOP, now),
  };
}

const FindingSchema = z.object({
  items: z.array(z.object({
    leverId: z.string(), kind: z.enum(["bevestigd", "wijziging", "nieuw", "verlopen"]), claim: z.string(), url: z.string(), title: z.string(), forWhom: z.enum(["cz", "be", "beide"]),
  })),
});

type Opts = { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string };

async function recordLeverMetrics(levers: Lever[], now: Date) {
  const { ctx, settings } = await leverContext(now);
  const rows = leverRows(levers, ctx, settings.residence);
  const res = settings.residence ?? "cz";
  return recordMetrics(ROBO, {
    levers_applied: rows.filter((r) => statusFor(r, settings.residence) === "toegepast" && r.auto).length,
    effect_applied_eur: leverTotals(rows)[res].applied,
    open_review: rows.filter((r) => statusFor(r, settings.residence) === "laten nakijken").length,
    stale_levers: rows.filter((r) => staleDays(r, now) > 120).length,
  }, { now, source: "lever list + RoboOrder/RoboSnapshot" });
}

/**
 * The weekly lever research. Safe to re-run: findings are matched by URL, a change needs two sites, a new lever's id is
 * its slug. Saves a new version of the lever list only when something changed.
 */
export async function runLeverResearch(o: Opts = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  await seedLoopLessons(ROBO_LOOP);
  const levers = await loadLevers();
  let result: { changed: string[]; confirmed: string[]; added: string[]; pending: number; skipped?: string } = { changed: [], confirmed: [], added: [], pending: 0 };
  try {
    await assertLoopCap(ROBO, "het onderzoek naar slimme punten", now, deps);
    const list = levers.map((l) => `- ${l.id} [${l.forWhom}]: ${l.title}. ${l.condition}`).join("\n");
    const r = await deps.research({
      agentId: ROBO, businessId: "beleggen", purpose: `${ROBO}_levers`, model: config.models.cheap, effort: "low", maxSearches: 5,
      system: `You research legal tax and cost rules for: ${ROBO_LOOP.about}. Official sources (finance ministries, tax authorities, EU law, central banks), big-four firms and fund issuers first. Facts only, with the exact source URL and its date. Never advice.`,
      prompt: `Check these levers for anything that changed in 2026-2027 (rates, caps, conditions, fees, TERs), expired, or is still confirmed, and name up to 2 NEW legal levers of the same kind if well sourced.\n\n${list}\n\nFor every finding give the lever id (or "new"), what exactly is stated, the date, and the source URL.`,
    });
    const found = new Set(r.sources.map((s) => normalizeUrl(s.url)).filter((u): u is string => !!u));
    if (r.text.trim() && found.size) {
      await assertLoopCap(ROBO, "het uittrekken van de bevindingen", now, deps);
      const ids = levers.map((l) => l.id).join(", ");
      const { items } = await deps.json({
        agentId: ROBO, businessId: "beleggen", purpose: `${ROBO}_levers_extract`, model: config.models.cheap, effort: "low", schema: FindingSchema, maxTokens: 8000,
        system: "Extract findings from research notes. Only findings whose source URL is in the list of found URLs. Never invent a URL, a number or a rule.",
        prompt: `Notes:\n${r.text.slice(0, 12000)}\n\nFound URLs:\n${[...found].slice(0, 40).join("\n")}\n\nKnown lever ids: ${ids}\n\nEach item: leverId (a known id, or "" for a new lever), kind (bevestigd = still as stated, wijziging = a rate/cap/condition changed, verlopen = no longer exists, nieuw = a new lever), claim (one Dutch sentence with the numbers), url (exactly one of the found URLs), title (short Dutch title), forWhom (cz, be or beide).`,
      });
      const findings: Finding[] = items.map((x) => ({ leverId: x.leverId && levers.some((l) => l.id === x.leverId) ? x.leverId : null, kind: x.leverId ? x.kind : "nieuw", claim: x.claim, url: normalizeUrl(x.url) ?? "", title: x.title, forWhom: x.forWhom }));
      const pending = (await getSetting<PendingFinding[]>(PENDING_KEY)) ?? [];
      const applied = applyFindings(levers, findings, found, pending, now);
      await setSetting(PENDING_KEY, applied.pending);
      if (applied.changed.length || applied.added.length || applied.confirmed.length) {
        await saveDoc(ROBO, LEVERS_DOC, { levers: applied.levers, at: now.toISOString(), changed: applied.changed, added: applied.added },
          `onderzoek ${dayKey(now)}: ${applied.confirmed.length} bevestigd, ${applied.changed.length} mogelijk gewijzigd, ${applied.added.length} nieuw (elk met twee bronnen)`);
      }
      result = { changed: applied.changed, confirmed: applied.confirmed, added: applied.added, pending: applied.pending.length };
    }
  } catch (err) {
    if (!(err instanceof LoopCapReached)) throw err;
    result.skipped = err.message;
  }
  // The loop's own lens (evidence bank, shared with the Overleg).
  const lens = await runLoopResearch(ROBO_LOOP, { now, deps, log: o.log, taskId: o.taskId });
  const recorded = await recordLeverMetrics(await loadLevers(), now);
  await o.log?.info(`Slimme punten: ${result.confirmed.length} bevestigd, ${result.changed.length} mogelijk gewijzigd, ${result.added.length} nieuw, ${result.pending} wachten op een tweede bron${result.skipped ? ` (overgeslagen: ${result.skipped})` : ""}`, { ...result, lens: lens.added, recorded }, o.taskId);
  return { ...result, evidence: lens.added, recorded };
}

/** JSON with sorted keys (jsonb reorders them) and without undefined values. */
const stable = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v));

/** The Sunday report: built from the journal and the lever list (no model), one digest line. Same week twice = one version. */
export async function runWeeklyReport(o: Opts & { digest?: (line: string) => Promise<void> } = {}) {
  const now = o.now ?? new Date();
  const to = dayKey(now);
  const from = dayKey(new Date(now.getTime() - 6 * 86_400_000));
  const week = isoWeek(now);
  const { ctx, settings, mode } = await leverContext(now);
  const levers = await loadLevers();
  const doc = await currentDoc<{ changed?: string[]; added?: string[]; at?: string }>(ROBO, LEVERS_DOC);
  const recent = doc?.body.at && doc.body.at.slice(0, 10) >= from;
  const [snaps, decisions] = await Promise.all([
    db.roboSnapshot.findMany({ where: { mode, day: { gte: dayKey(new Date(now.getTime() - 40 * 86_400_000)) } }, orderBy: { day: "asc" } }),
    db.roboDecision.findMany({ where: { mode, day: { gte: from, lte: to }, kind: { not: "instelling" } }, orderBy: { at: "asc" } }),
  ]);
  type Sl = { basis?: { eur?: number }; speelpot?: { eur?: number } } | null;
  const report = buildWeeklyReport({
    week, from, to,
    series: snaps.map((s) => ({ day: s.day, basis: (s.sleeves as Sl)?.basis?.eur ?? null, speelpot: (s.sleeves as Sl)?.speelpot?.eur ?? null })),
    decisions: decisions.map((d) => ({ day: d.day, sleeve: d.sleeve, action: d.action, reason: d.reason })),
    rows: leverRows(levers, ctx, settings.residence), residence: settings.residence,
    added: recent ? doc?.body.added ?? [] : [], changed: recent ? doc?.body.changed ?? [] : [],
  });
  const prev = await currentDoc<WeeklyReport>(ROBO, REPORT_DOC);
  if (prev?.body.week === week && stable(prev.body) === stable(report)) return { report, saved: false };
  await saveDoc(ROBO, REPORT_DOC, report, `weekverslag ${week}`);
  await (o.digest ?? ((l: string) => toDigest("beleggen", l, { kind: "robo-week", key: `robo-week-${week}` })))(report.line);
  await o.log?.info(`Weekverslag rustige belegger ${week} bewaard`, { week, applied: report.appliedTotal, review: report.review.length }, o.taskId);
  return { report, saved: true };
}

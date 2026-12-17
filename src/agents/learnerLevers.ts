// The learning trader improves itself on every lever (Jarne, 14 Dec): every night at 03:51 Prague the last 45 days of
// the journal are replayed through the paper portfolio's rules for each candidate value of each lever, and a candidate
// replaces the current value only when it wins honestly on trades its choice never saw (src/lib/leverReplay.ts). One
// change a night, one per lever a week, every change kept with its numbers, undone after a week that went worse.
// Paper only: this changes the paper portfolio's and the learning trader's own settings, never live trading. No
// Claude or Grok calls: it costs nothing.
import { db, getSetting, setSetting } from "../db.js";
import { dayOf } from "../lib/calendar.js";
import { judgeOutOfSample } from "../lib/learnerSim.js";
import { type Change, type Experiment, type ReplayTrade, RULES, compareSince, reviewDue, runExperiment } from "../lib/leverReplay.js";
import { DEFAULT_VALUES, LEVER, LEVERS, type LeverKey, type LeverValue, type LeverValues, candidatesOf, leverText, withDefaults } from "../lib/levers.js";
import { toDigest } from "../lib/notify.js";
import { busy, done } from "./learnerActivity.js";
import { loadSimTrades } from "./learnerSim.js";
import { loadPaperExits } from "./paperExitStudy.js";
import { chainOf, coinKey, journalPath, loadSeries, realCoin } from "./priceStore.js";

const KEY = "learner.levers";
const DAY = 86_400_000;
/** The replay window: the older two thirds choose, the newest third confirms. */
export const LEVER_DAYS = 45;

export interface LeverState {
  /** Values set by the loop (promotions and reverts); every other lever has its default */
  values: Partial<Record<LeverKey, LeverValue>>;
  changes: Change[];
  lastChange: Partial<Record<LeverKey, string>>;
  last: Experiment | null;
}

export async function loadLeverState(): Promise<LeverState> {
  const s = await getSetting<Partial<LeverState>>(KEY).catch(() => null);
  return { values: s?.values ?? {}, changes: s?.changes ?? [], lastChange: s?.lastChange ?? {}, last: s?.last ?? null };
}

const EXIT_SOURCE: [LeverKey, "fomo" | "wallet" | "hyperliquid"][] = [["exitFomo", "fomo"], ["exitWallet", "wallet"], ["exitHl", "hyperliquid"]];

/**
 * The values the paper trading uses now: what the loop set, else for the ways of selling the exit study's daily choice
 * (as before 14 Dec), else the defaults. Never throws: without a database the defaults apply.
 */
export async function currentLevers(): Promise<LeverValues> {
  try {
    const st = await loadLeverState();
    const v = withDefaults(st.values);
    const study = await loadPaperExits().catch(() => null);
    for (const [k, src] of EXIT_SOURCE) {
      const rule = study?.plan?.[src]?.rule;
      if (st.values[k] == null && rule && LEVER[k].values.includes(rule)) v[k] = rule;
    }
    return v;
  } catch {
    return { ...DEFAULT_VALUES };
  }
}

/** Where a lever's current value comes from, for the dashboard. */
async function originOf(key: LeverKey, st: LeverState): Promise<string> {
  if (st.values[key] != null) return "gekozen door de zelfverbetering";
  if (EXIT_SOURCE.some(([k]) => k === key)) return "gekozen door de verkoopstudie (elke ochtend)";
  return "standaard";
}

/**
 * The closed journal trades of the last `days` with the score each got before its outcome was known (the live score,
 * or a walk-forward model trained only on trades closed before the trade's week) and their price paths when known
 * (17 Dec: cut from the coins' stored candles, src/agents/priceStore.ts, the same path the exit study uses).
 */
export async function loadReplayTrades(now: Date, days = LEVER_DAYS): Promise<ReplayTrade[]> {
  const all = await loadSimTrades(now);
  const from = new Date(now.getTime() - days * DAY);
  const targets = all.filter((t) => t.at.getTime() >= from.getTime());
  const judged = judgeOutOfSample(all, targets, from);
  const rows = new Map<string, Parameters<typeof journalPath>[0]>();
  for (let i = 0; i < targets.length; i += 1000) {
    const part = await db.journalEntry.findMany({ where: { id: { in: targets.slice(i, i + 1000).map((t) => t.id) } },
      select: { id: true, at: true, closedAt: true, ret: true, symbol: true, market: true, info: true, side: true, entryPrice: true, exitPrice: true } });
    for (const r of part) rows.set(r.id, r);
  }
  const keys = [...new Set([...rows.values()].filter(realCoin).map((r) => coinKey(chainOf(r)!, r.symbol)))];
  const series = keys.length ? await loadSeries(keys) : new Map();
  return targets.map((t) => {
    const row = rows.get(t.id);
    return {
      id: t.id, at: t.at, closedAt: t.closedAt, ret: t.ret, symbol: `${t.market ?? ""}|${t.label}`, source: t.source, market: t.market, side: t.side, f: t.f,
      score: judged.get(t.id)?.score ?? null, path: row ? journalPath(row, series, now) : null,
    };
  });
}

const sgnEur = (x: number) => `${x >= 0 ? "+" : "−"}€${Math.abs(x).toFixed(2).replace(".", ",")}`;
const changeText = (c: Pick<Change, "key" | "from" | "to">) => `${LEVER[c.key].label}: ${leverText(c.key, c.from)} → ${leverText(c.key, c.to)}`;

/** The nightly experiment: review last week's change, test every lever, apply at most one change. Safe to re-run. */
export async function runLevers(deps: { now?: Date; taskId?: string; trades?: ReplayTrade[]; send?: (line: string) => Promise<void> } = {}) {
  const now = deps.now ?? new Date();
  await busy("alle hefbomen testen op de laatste weken van het dagboek (papier)", now);
  const st = await loadLeverState();
  const values = await currentLevers();
  const trades = deps.trades ?? (await loadReplayTrades(now));
  const changes = st.changes.map((c) => ({ ...c }));
  const lastChange = { ...st.lastChange };
  const stored = { ...st.values };
  const made: string[] = [];

  // 1. Every change still in force: its effect so far; after a week once its review, undone when that week was worse.
  for (const c of changes) {
    if (c.kind !== "promote" || values[c.key] !== c.to || now.getTime() - Date.parse(c.at) > 30 * DAY) continue;
    const since = compareSince(trades, values, c, now);
    c.effect = { at: now.toISOString(), newV: since.newV, oldV: since.oldV };
    if (!reviewDue(c, now)) continue;
    const week = compareSince(trades, values, c, new Date(Date.parse(c.at) + RULES.lockDays * DAY));
    c.reviewedAt = now.toISOString();
    c.review = week;
    if (week.worse && made.length < RULES.perNight) {
      values[c.key] = c.from;
      stored[c.key] = c.from;
      lastChange[c.key] = now.toISOString();
      const verdict = `de week na de wijziging was slechter: ${sgnEur(week.newV.netEur)} met de nieuwe waarde tegen ${sgnEur(week.oldV.netEur)} met de oude (${week.newV.n} tegen ${week.oldV.n} trades)`;
      changes.push({ at: now.toISOString(), key: c.key, from: c.to, to: c.from, kind: "revert", before: week.newV, after: week.oldV, verdict });
      made.push(`${changeText({ key: c.key, from: c.to, to: c.from })} (teruggedraaid: ${verdict})`);
    }
  }

  // 2. The experiment, against the values as they are now (after a revert).
  const x = runExperiment(trades, values, { now, days: LEVER_DAYS, lastChange, seed: Math.floor(now.getTime() / DAY) });
  if (x.promote && made.length < RULES.perNight) {
    const p = x.promote;
    stored[p.key] = p.to;
    lastChange[p.key] = now.toISOString();
    changes.push({ at: now.toISOString(), key: p.key, from: p.from, to: p.to, kind: "promote", before: p.before, after: p.after, verdict: p.verdict });
    made.push(`${changeText(p)} (${p.verdict})`);
  }
  await setSetting(KEY, { values: stored, changes: changes.slice(-60), lastChange, last: x } satisfies LeverState);

  const passing = x.levers.filter((l) => l.candidates.some((c) => c.passes)).length;
  const summary = `Hefbomen getest op ${x.trades} trades van ${LEVER_DAYS} dagen (${x.withPaths} met koersverloop), ${LEVERS.length} hefbomen en ${x.combos.length} combinaties: ` +
    (made.length ? `gewijzigd: ${made.join("; ")}.` : `niets gewijzigd (${passing} kandidaat(en) slaagden${passing ? ", maar deze week al gewijzigd" : ""}).`) +
    ` Huidige instellingen op de nieuwste ${Math.round(LEVER_DAYS / 3)} dagen: ${sgnEur(x.base.conf.netEur)} over ${x.base.conf.n} trades (papier).`;
  await done("levers", summary, { promote: x.promote, made }, deps.taskId, now);
  if (made.length) {
    const line = `Zelfverbetering (papier): ${made.map((m) => m.replace(/ \(.*$/, "")).join("; ")}`;
    await (deps.send ?? ((l: string) => toDigest("trader", l, { kind: "levers", key: `levers-${dayOf(now)}`, now })))(line);
  }
  return { changed: made, promote: x.promote, trades: x.trades, withPaths: x.withPaths };
}

const slimText = (m: { n: number; netEur: number; winRate: number | null; maxDdEur: number } | null | undefined) => (m ? { ...m } : null);

/** Everything the dashboard shows of the self-improvement loop. */
export async function leversView() {
  const st = await loadLeverState();
  const values = await currentLevers();
  const last = st.last;
  return {
    rules: `Een kandidaat vervangt de huidige waarde alleen als hij op de oudste twee derde van ${LEVER_DAYS} dagen beter is én op het nieuwste derde (dat de keuze niet zag): ` +
      `meer nettowinst na kosten, een daling hoogstens ${RULES.ddShare * 100}% + €${RULES.ddEur} dieper, minstens ${RULES.minTrades} trades en geen toeval (z-toets en bootstrap per dag, gecorrigeerd voor het aantal geteste hefbomen). ` +
      `Hoogstens ${RULES.perNight} wijziging per nacht en 1 per hefboom per ${RULES.lockDays} dagen; na een week slechter dan de oude waarde: automatisch terug. Alleen papier, nooit echt geld.`,
    levers: await Promise.all(LEVERS.map(async (d) => ({
      key: d.key, label: d.label, kind: d.kind, current: leverText(d.key, values[d.key]), origin: await originOf(d.key, st),
      candidates: candidatesOf(d.key, values[d.key]).map((v) => leverText(d.key, v)), lastChange: st.lastChange[d.key] ?? null,
    }))),
    last: last ? {
      at: last.at, days: last.days, from: last.from, split: last.split, to: last.to, trades: last.trades, withPaths: last.withPaths, base: last.base,
      promote: last.promote ? { label: LEVER[last.promote.key].label, from: leverText(last.promote.key, last.promote.from), to: leverText(last.promote.key, last.promote.to), verdict: last.promote.verdict } : null,
      levers: last.levers.map((l) => {
        const best = l.candidates.find((c) => c.chosen);
        return { label: LEVER[l.key].label, current: leverText(l.key, l.current), cur: l.cur.conf, best: best ? { value: leverText(l.key, best.value), conf: best.conf, passes: best.passes } : null, verdict: l.verdict, locked: l.locked };
      }),
      combos: last.combos.map((c) => ({ text: Object.entries(c.changes).map(([k, v]) => `${LEVER[k as LeverKey].label}: ${leverText(k as LeverKey, v!)}`).join(" + "), conf: c.conf, passes: c.passes, verdict: c.verdict })),
    } : null,
    changes: [...st.changes].reverse().slice(0, 20).map((c) => ({
      at: c.at, kind: c.kind, text: changeText(c), verdict: c.verdict, before: slimText(c.before), after: slimText(c.after),
      effect: c.effect ? { at: c.effect.at, newV: c.effect.newV, oldV: c.effect.oldV } : null, reviewedAt: c.reviewedAt ?? null, worse: c.review?.worse ?? null,
    })),
  };
}

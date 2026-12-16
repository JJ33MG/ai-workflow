// The swing test learns like the learning trader (Jarne, 15 Dec): once a week (Sunday, after the learner's own nightly
// levers) every lever is tried on a walk-forward replay of the daily candles (src/lib/swingLevers.ts on the shared search
// of src/lib/leverReplay.ts) and a value changes only when it wins on the months its choice never saw; a change is
// reviewed after four weeks and undone when those weeks went worse. The weekly retro looks at every closed swing trade
// (R reached, how much it gave back, which part of the exit plan sold it) and feeds the replay's trades to the same
// lesson store as the learner (domain "swing"): candidates from the older trades, kept only while they hold on newer
// ones, dropped when they stop holding. A kept losing lesson stops matching new entries. Paper only, no Claude calls.
import { db, getSetting, setSetting } from "../db.js";
import { slim, type Slim } from "../lib/leverReplay.js";
import type { LeverValue } from "../lib/levers.js";
import { toDigest } from "../lib/notify.js";
import { BTC, type ClosedTrade, addDays, daysBetween, runSwing, toSwingSamples, tradeReview, warmup } from "../lib/swing.js";
import { SWING_LEVER, SWING_LEVERS, SWING_RULES, type SwingExperiment, type SwingKey, type SwingValues, paramsOf, runSwingExperiment, swingLeverText, swingWithDefaults } from "../lib/swingLevers.js";
import { learnLessons } from "./learnerLessons.js";
import { swingBusy, swingDone } from "./swingActivity.js";
import { timeMachineEvidence } from "./timeMachineEvidence.js";
import { loadSwingMarket, loadSwingPaper, swingUniverse } from "./swingPaper.js";

const KEY = "swing.levers";
const PM_KEY = "swing.postmortems";
const DAY = 86_400_000;

export interface SwingChange {
  at: string; key: SwingKey; from: LeverValue; to: LeverValue; kind: "promote" | "revert"; before: Slim | null; after: Slim | null; verdict: string;
  reviewedAt?: string; review?: { newV: Slim; oldV: Slim; worse: boolean } | null;
}
export interface SwingLeverState { values: Partial<Record<SwingKey, LeverValue>>; changes: SwingChange[]; lastChange: Partial<Record<SwingKey, string>>; last: SwingExperiment | null }

export async function loadSwingLeverState(): Promise<SwingLeverState> {
  const s = await getSetting<Partial<SwingLeverState>>(KEY).catch(() => null);
  return { values: s?.values ?? {}, changes: s?.changes ?? [], lastChange: s?.lastChange ?? {}, last: s?.last ?? null };
}

/** The values the swing test uses now; without a database the defaults. */
export async function currentSwingLevers(): Promise<SwingValues> {
  try { return swingWithDefaults((await loadSwingLeverState()).values); } catch { return swingWithDefaults(null); }
}

const sgnEur = (x: number) => `${x >= 0 ? "+" : "−"}€${Math.abs(x).toFixed(2).replace(".", ",")}`;
const changeText = (c: Pick<SwingChange, "key" | "from" | "to">) => `${SWING_LEVER[c.key].label}: ${swingLeverText(c.key, c.from)} → ${swingLeverText(c.key, c.to)}`;

async function market(now: Date) {
  const paper = await loadSwingPaper();
  const m = await loadSwingMarket(paper?.universe?.length ? paper.universe : await swingUniverse(now));
  const upTo = m.lastBar(BTC, new Date(now.getTime() - DAY).toISOString().slice(0, 10))?.day ?? null;
  return { m, upTo };
}

/** The weekly experiment: review changes that are four weeks old, test every lever, apply at most one change. */
export async function runSwingLevers(deps: { now?: Date; send?: (line: string) => Promise<void>; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  await swingBusy("swing: alle hefbomen testen op de dagkaarsen (papier)", now);
  const { m, upTo } = await market(now);
  if (!upTo) { await swingDone("swing_levers", "Swing-hefbomen: nog geen dagkaarsen", deps.taskId, now); return { changed: [] as string[], promote: null }; }
  const to = addDays(upTo, 1);
  const st = await loadSwingLeverState();
  const values = swingWithDefaults(st.values);
  const stored = { ...st.values };
  const lastChange = { ...st.lastChange };
  const changes = st.changes.map((c) => ({ ...c }));
  const made: string[] = [];

  // 1. A change four weeks old: the weeks since with the new value against the old one, from flat; worse = undone.
  for (const c of changes) {
    if (c.kind !== "promote" || c.reviewedAt || values[c.key] !== c.to || now.getTime() - Date.parse(c.at) < SWING_RULES.lockDays * DAY) continue;
    const from = c.at.slice(0, 10);
    const newV = runSwing(m, paramsOf(values), { from, to }).metrics;
    const oldV = runSwing(m, paramsOf({ ...values, [c.key]: c.from }), { from, to }).metrics;
    c.reviewedAt = now.toISOString();
    c.review = { newV: slim(newV), oldV: slim(oldV), worse: newV.netEur < oldV.netEur };
    if (c.review.worse && made.length < SWING_RULES.perRun) {
      values[c.key] = c.from; stored[c.key] = c.from; lastChange[c.key] = now.toISOString();
      const verdict = `de weken na de wijziging waren slechter: ${sgnEur(newV.netEur)} met de nieuwe waarde tegen ${sgnEur(oldV.netEur)} met de oude`;
      changes.push({ at: now.toISOString(), key: c.key, from: c.to, to: c.from, kind: "revert", before: slim(newV), after: slim(oldV), verdict });
      made.push(`${changeText({ key: c.key, from: c.to, to: c.from })} (teruggedraaid)`);
    }
  }

  // 2. The experiment against the values as they are now.
  const days = Math.min(SWING_RULES.days, Math.max(90, m.days.filter((d) => d < to).length - warmup(paramsOf(values))));
  const x = runSwingExperiment(m, values, { to, days, lastChange, seed: Math.floor(now.getTime() / DAY), now });
  if (x.promote && made.length < SWING_RULES.perRun) {
    const p = x.promote;
    stored[p.key] = p.to; lastChange[p.key] = now.toISOString();
    changes.push({ at: now.toISOString(), key: p.key, from: p.from, to: p.to, kind: "promote", before: p.before, after: p.after, verdict: p.verdict });
    made.push(`${changeText(p)} (${p.verdict})`);
  }
  await setSetting(KEY, { values: stored, changes: changes.slice(-40), lastChange, last: x } satisfies SwingLeverState);
  const summary = `Swing-hefbomen getest op ${x.days} dagen (${x.from} – ${upTo}), ${SWING_LEVERS.length} hefbomen en ${x.combos.length} combinaties: ` +
    (made.length ? `gewijzigd: ${made.join("; ")}.` : "niets gewijzigd.") + ` Huidige instellingen op het nieuwste derde: ${sgnEur(x.base.conf.netEur)} over ${x.base.conf.n} trades (papier).`;
  await swingDone("swing_levers", summary, deps.taskId, now);
  if (made.length) await (deps.send ?? ((l: string) => toDigest("trader", l, { kind: "swing_levers", key: `swing-levers-${upTo}`, now })))(`Swing zelfverbetering (papier): ${made.map((s) => s.replace(/ \(.*$/, "")).join("; ")}`);
  return { changed: made, promote: x.promote };
}

export interface SwingPostmortem {
  at: string; from: string; to: string;
  live: ReturnType<typeof review>[];
  replay: ReturnType<typeof review>[];
  byExit: { reason: string; n: number; avgR: number; pnlEur: number }[];
  notes: string[];
  lessons: { samples: number; proposed: number; kept: string[]; dropped: string[]; holding: number } | null;
}

function review(t: ClosedTrade) {
  const r = tradeReview(t);
  return { coin: t.coin, setup: t.setup, openDay: t.openDay, closeDay: t.closeDay, holdDays: t.holdDays, pnlEur: t.pnlEur, exitReason: t.exitReason, resultR: r.resultR, bestR: r.bestR, worstR: r.worstR, gaveBackR: r.gaveBackR, honoured: r.honoured };
}
const r1 = (x: number) => Math.round(x * 10) / 10;

export const loadSwingPostmortems = async () => (await getSetting<SwingPostmortem[]>(PM_KEY)) ?? [];

/**
 * The weekly retro (Sunday): the paper portfolio's trades closed in the last 7 days and the replay's of the last 8 weeks,
 * what sold them and how much they gave back, and the lesson store fed with the replay's trades over the whole history.
 */
export async function runSwingRetro(deps: { now?: Date; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  await swingBusy("swing: post-mortem van de gesloten trades en lessen testen", now);
  const { m, upTo } = await market(now);
  if (!upTo) { await swingDone("swing_retro", "Swing-retro: nog geen dagkaarsen", deps.taskId, now); return null; }
  const to = addDays(upTo, 1);
  const p = paramsOf(await currentSwingLevers());
  const weekAgo = addDays(upTo, -7);
  const span = (coin: string, a: string, b: string) => (m.series.get(coin) ?? []).filter((x) => x.day >= a && x.day <= b);
  const liveRows = await db.swingTrade.findMany({ where: { closeDay: { gte: weekAgo } } });
  const live = liveRows.map((r) => review({
    id: r.id, coin: r.coin, setup: r.setup as ClosedTrade["setup"], signalDay: r.signalDay, openDay: r.openDay, entry: r.entryPx, stakeEur: r.stakeEur, cost: 0, plan: r.plan as unknown as ClosedTrade["plan"],
    stop: r.stop, best: r.lastPx, tpDone: r.tpDone, soldShare: r.soldShare, realizedEur: r.realizedEur, fundingEur: r.fundingEur, feesEur: r.feesEur, rotatedEur: r.rotatedEur, lastPx: r.lastPx,
    hi: Math.max(r.entryPx, ...span(r.coin, r.openDay, r.closeDay!).map((b) => b.h)), lo: Math.min(r.entryPx, ...span(r.coin, r.openDay, r.closeDay!).map((b) => b.l)), features: r.features as Record<string, string>, reason: r.reason, sales: [],
    closeDay: r.closeDay!, exitPx: r.exitPx ?? r.lastPx, exitReason: r.exitReason ?? "", pnlEur: r.pnlEur ?? 0, ret: (r.pnlEur ?? 0) / r.stakeEur, holdDays: daysBetween(r.openDay, r.closeDay!),
  }));
  const first = m.series.get(BTC)?.[0]?.day ?? upTo;
  const all = runSwing(m, p, { from: addDays(first, warmup(p)), to }).trades;
  const recent = all.filter((t) => t.closeDay >= addDays(upTo, -56)).map(review);
  const byExit = new Map<string, { n: number; r: number; pnl: number }>();
  for (const t of all.filter((x) => x.closeDay >= addDays(upTo, -365))) {
    const k = t.exitReason.replace(/\(.*\)/, "").trim();
    const v = byExit.get(k) ?? { n: 0, r: 0, pnl: 0 };
    v.n++; v.r += tradeReview(t).resultR; v.pnl += t.pnlEur;
    byExit.set(k, v);
  }
  const year = all.filter((x) => x.closeDay >= addDays(upTo, -365)).map((t) => ({ t, r: tradeReview(t) }));
  const notes: string[] = [];
  if (year.length) {
    const quick = year.filter((x) => x.t.holdDays <= 5 && /stop-loss/.test(x.t.exitReason)).length;
    const winners = year.filter((x) => x.r.bestR >= 2);
    notes.push(`${year.length} trades in een jaar terugblik; ${Math.round((100 * quick) / year.length)}% binnen 5 dagen uitgestopt (stop mogelijk te krap als dit hoog is).`);
    if (winners.length) notes.push(`${winners.length} trades kwamen ooit op +2R of meer; gemiddeld gaven ze ${r1(winners.reduce((a, x) => a + x.r.gaveBackR, 0) / winners.length)}R terug voor de verkoop (meeschuivende stop mogelijk te ruim als dit hoog is).`);
    const broken = year.filter((x) => !x.r.honoured).length;
    notes.push(broken ? `${broken} trades week af van hun verkoopplan: nakijken.` : "Elk verkoopplan is gevolgd (stop nooit verlaagd, tijdstop gerespecteerd).");
  }
  // 16 Dec: the time machine's weekly study for the swing trades (evidence for a hypothesis; changes nothing by itself).
  const tm = await timeMachineEvidence("swing").catch(() => null);
  if (tm) notes.push(tm);
  let lessons: SwingPostmortem["lessons"] = null;
  try {
    const r = await learnLessons("swing", { samples: toSwingSamples(all), now });
    lessons = { samples: r.samples, proposed: r.proposed, kept: r.kept, dropped: r.dropped, holding: r.holding };
  } catch { lessons = null; }
  const pm: SwingPostmortem = {
    at: now.toISOString(), from: weekAgo, to: upTo, live, replay: recent.slice(-20).reverse(),
    byExit: [...byExit].map(([reason, v]) => ({ reason, n: v.n, avgR: r1(v.r / v.n), pnlEur: Math.round(v.pnl * 100) / 100 })).sort((a, b) => b.n - a.n),
    notes, lessons,
  };
  await setSetting(PM_KEY, [pm, ...(await loadSwingPostmortems())].slice(0, 12));
  await swingDone("swing_retro", `Swing-retro: ${live.length} papieren trades deze week gesloten, ${recent.length} in de terugblik van 8 weken. ${notes[0] ?? ""}${lessons ? ` Lessen: ${lessons.proposed} nieuw, ${lessons.kept.length} behouden, ${lessons.dropped.length} geschrapt, ${lessons.holding} houden stand.` : ""}`, deps.taskId, now);
  return pm;
}

/** Everything the dashboard shows of the swing levers. */
export async function swingLeversView() {
  const st = await loadSwingLeverState();
  const values = swingWithDefaults(st.values);
  const l = st.last;
  return {
    rules: `Zoals bij de lerende trader: een kandidaat vervangt de huidige waarde alleen als hij op de oudste twee derde van ${SWING_RULES.days} dagen dagkaarsen beter is én op het nieuwste derde (dat de keuze niet zag): ` +
      `meer nettowinst na kosten en funding, een daling hoogstens ${SWING_RULES.judge.ddShare * 100}% + €${SWING_RULES.judge.ddEur} dieper, minstens ${SWING_RULES.judge.minTrades} trades, voor in ${SWING_RULES.foldsNeeded} van de ${SWING_RULES.folds} delen en geen toeval (z-toets en bootstrap per dag, gecorrigeerd voor het aantal geteste hefbomen). ` +
      `Elke zondag hoogstens ${SWING_RULES.perRun} wijziging, 1 per hefboom per ${SWING_RULES.lockDays} dagen; na ${SWING_RULES.lockDays} dagen slechter dan de oude waarde: automatisch terug. Alleen papier.`,
    levers: SWING_LEVERS.map((d) => ({ key: d.key, label: d.label, current: swingLeverText(d.key, values[d.key]), origin: st.values[d.key] != null ? "gekozen door de zelfverbetering" : "standaard", candidates: d.values.filter((v) => v !== values[d.key]).map((v) => swingLeverText(d.key, v)), lastChange: st.lastChange[d.key] ?? null })),
    last: l ? {
      at: l.at, days: l.days, from: l.from, split: l.split, to: l.to, base: l.base,
      promote: l.promote ? { label: SWING_LEVER[l.promote.key].label, from: swingLeverText(l.promote.key, l.promote.from), to: swingLeverText(l.promote.key, l.promote.to), verdict: l.promote.verdict } : null,
      levers: l.levers.map((x) => { const best = x.candidates.find((c) => c.chosen); return { label: SWING_LEVER[x.key].label, current: swingLeverText(x.key, x.current), cur: x.cur.conf, best: best ? { value: swingLeverText(x.key, best.value), conf: best.conf, passes: best.passes } : null, verdict: x.verdict }; }),
      combos: l.combos.map((c) => ({ text: Object.entries(c.changes).map(([k, v]) => `${SWING_LEVER[k as SwingKey].label}: ${swingLeverText(k as SwingKey, v as LeverValue)}`).join(" + "), conf: c.conf, passes: c.passes, verdict: c.verdict })),
    } : null,
    changes: [...st.changes].reverse().slice(0, 20).map((c) => ({ at: c.at, kind: c.kind, text: changeText(c), verdict: c.verdict, before: c.before, after: c.after, reviewedAt: c.reviewedAt ?? null, worse: c.review?.worse ?? null })),
  };
}

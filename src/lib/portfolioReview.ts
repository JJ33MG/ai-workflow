// The paper portfolio's own review (Jarne, 16 Dec): on 16 Dec BROK was bought five times in one second (three followed
// traders bought at once and parallel entries all passed the checks; fixed the same day), €25 in one coin, the day-loss
// stop hit and 9 positions open of 5. Jarne: "the trader must keep learning from its mistakes, understand why it was
// wrong and why it may not happen again", but also "not take less risk: a big bet when it is very sure is fine; calculated
// risks". So this review looks at the portfolio's own decisions over the last days and judges each, with numbers:
// - concentration: an accident (a system fault), a calculated bet (strong conviction, sized once, no chased run-up) or
//   careless (a big bet on a weak signal or after a big run-up); a calculated bet that won is no mistake at all;
// - limit breaches (more open than allowed, a stake above the limits), the day-loss stop and what caused it;
// - many entries within a minute, run-ups chased that lost, and the opposite mistake: strong signals that came true with
//   a small stake (profit left on the table), so it learns to size up when the evidence is strong.
// A finding caused by a system fault is labelled so: no market lesson is learned from a bug, only the guard.
// Every finding names its lesson (tested like the others) and the paper levers it touches. Pure: no database, no network.
// Nothing here trades or moves money.
import { pragueMidnight } from "./scoreboard.js";
import { dayOf } from "./calendar.js";
import type { LeverKey } from "./levers.js";
import { CONVICTION_SCORE, DEAD_RET, type PaperLimits, SCAM_RE, posReturn, stakeFor } from "./paperPortfolio.js";

/** Entries of the same coin within this time from different signals: the 16 Dec race (handled one at a time since). */
export const RACE_MS = 1000;
/** Entries this close together count as one cluster. */
export const CLUSTER_MS = 60_000;
/** One coin above this share of the value is looked at (never forbidden: a calculated big bet is allowed). */
export const SHARE_LOOK = 0.15;
/** A strong signal that came true with less than this share of the value was sized too small… */
export const SMALL_SHARE = 0.1;
/** …and this is the bigger, still calculated bet it is compared with. */
export const BIG_REF = 0.15;
/** A winner this big counts as "came true". */
export const BIG_WIN = 0.3;
/** Fewer than this many trades per group cannot test a risk lesson. */
export const MIN_RISK = 5;
/** The guard is judged after this many entries since it was learned. */
export const MIN_GUARD = 10;
export const FIXED_ON = "16 dec";

export interface RvTrade {
  id: string;
  journalId: string;
  label: string;
  symbol: string;
  side: string;
  source: string;
  stakeEur: number;
  entryPx: number;
  cost: number;
  soldShare: number;
  realizedEur: number;
  lastPx: number | null;
  closedAt: Date | null;
  pnlEur: number | null;
  openedAt: Date;
  score: number;
  features: unknown;
  /** Since 21 Dec, for the scam-exit lesson: why it closed, and the warnings on X noted while it was open */
  exitReason?: string | null;
  xWarnings?: unknown;
}
export interface RvEquity { at: Date; equityEur: number }

export type FindingKind = "concentratie" | "te_veel_open" | "inzet_boven_limiet" | "dagverlies" | "instap_cluster" | "na_stijging" | "te_klein";
export type Cause = "systeemfout (opgelost)" | "systeemfout" | "berekend risico" | "eigen oordeel";

export interface LessonRef { domain: "portfolio" | "trade"; key: string; label: string; direction: "win" | "lose"; why: string }
export interface Finding {
  id: string;
  kind: FindingKind;
  at: string;
  title: string;
  facts: string[];
  /** Why it was wrong (plain Dutch) */
  why: string;
  /** What prevents it */
  prevent: string;
  cause: Cause;
  /** A system fault: no market lesson is learned from it */
  system: boolean;
  coins: string[];
  numbers: Record<string, number>;
  lesson: LessonRef | null;
  levers: LeverKey[];
}

/** The two risk lessons of the portfolio domain: size by evidence, and the guard against the fault of 16 Dec. */
export const RISK_LESSON = { sizing: "inzet=naar_overtuiging", guard: "systeem=een_positie_per_munt", scamExit: "systeem=scam_exit" } as const;
export const RISK_LABEL: Record<string, string> = {
  [RISK_LESSON.sizing]: `Inzet naar bewijs: groot bij sterke overtuiging (score ${CONVICTION_SCORE}+), klein bij zwak bewijs`,
  [RISK_LESSON.guard]: "Elke instap één voor één getoetst: nooit per ongeluk twee keer dezelfde munt",
  // 21 Dec (BROK): a scam call on X was only noted, and dead positions held every slot for 5 days.
  [RISK_LESSON.scamExit]: "Verkopen bij geloofwaardig scambewijs; dode posities blokkeren nooit nieuwe trades",
};
/** A scam call still open this long after it was known means the exit did not work. */
export const SCAM_EXIT_GRACE_MS = 2 * 3600_000;

const cents = (x: number) => Math.round(x * 100) / 100;
const eur = (x: number) => `${x < 0 ? "−" : ""}€${Math.abs(x).toFixed(2).replace(".", ",")}`;
const sgnEur = (x: number) => `${x >= 0 ? "+" : "−"}€${Math.abs(x).toFixed(2).replace(".", ",")}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const sgnPct = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(Math.round(x * 100))}%`;
const secs = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
const hm = (d: Date) => d.toISOString().slice(11, 16);
const coinKey = (t: RvTrade) => `${t.symbol}|${t.side}`;
const feat = (t: RvTrade) => ((t.features ?? {}) as Record<string, unknown>);

/** The result so far of a position in €: closed at its pnl, else what was sold plus the open part at its last price. */
export function pnlOf(t: RvTrade): number {
  if (t.closedAt && t.pnlEur != null) return t.pnlEur;
  return t.realizedEur + t.stakeEur * (1 - t.soldShare) * posReturn(t, t.lastPx ?? t.entryPx);
}
export const retOf = (t: RvTrade) => (t.stakeEur > 0 ? pnlOf(t) / t.stakeEur : 0);

/** The entries that were the second, third, … buy of the same coin within RACE_MS from another signal: the race of 16 Dec. */
export function raceExtras(trades: RvTrade[]): Set<string> {
  const out = new Set<string>();
  const by = new Map<string, RvTrade[]>();
  for (const t of [...trades].sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime())) by.set(coinKey(t), [...(by.get(coinKey(t)) ?? []), t]);
  for (const list of by.values()) {
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      if (list[i].openedAt.getTime() - prev.openedAt.getTime() <= RACE_MS && list[i].journalId !== prev.journalId) out.add(list[i].id);
    }
  }
  return out;
}

const isOpenAt = (t: RvTrade, at: number) => t.openedAt.getTime() <= at && (!t.closedAt || t.closedAt.getTime() > at);

/** The portfolio's value just before a moment: the last hourly point before it, else the start. */
function equityBefore(equity: RvEquity[], at: number, startEur: number): number {
  let v = startEur, best = -Infinity;
  for (const e of equity) if (e.at.getTime() < at && e.at.getTime() > best) { best = e.at.getTime(); v = e.equityEur; }
  return v;
}

/** What other strong signals of the same source did in the window: the evidence behind that signal type. */
function sourceRecord(trades: RvTrade[], source: string, except: Set<string>) {
  const xs = trades.filter((t) => t.source === source && t.score >= CONVICTION_SCORE && !except.has(t.id));
  const rets = xs.map(retOf);
  return { n: xs.length, mean: rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : null, wins: rets.filter((r) => r > 0).length };
}

const sizing = (direction: "win" | "lose", why: string): LessonRef => ({ domain: "portfolio", key: RISK_LESSON.sizing, label: RISK_LABEL[RISK_LESSON.sizing], direction, why });
const guard = (why: string): LessonRef => ({ domain: "portfolio", key: RISK_LESSON.guard, label: RISK_LABEL[RISK_LESSON.guard], direction: "win", why });

export interface ReviewInput {
  trades: RvTrade[];
  equity: RvEquity[];
  limits: PaperLimits;
  startEur: number;
  now: Date;
  /** The value now (open positions at their last price) */
  equityNow: number;
  /** Days looked back (default 7) */
  days?: number;
}

/** Every mistake of the portfolio's own decisions in the last days, with numbers, why it was wrong and what prevents it. */
export function reviewPortfolio(i: ReviewInput): Finding[] {
  const days = i.days ?? 7;
  const from = i.now.getTime() - days * 86_400_000;
  const all = [...i.trades].sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime() || a.id.localeCompare(b.id));
  const recent = all.filter((t) => t.openedAt.getTime() >= from && t.openedAt.getTime() <= i.now.getTime());
  const extras = raceExtras(all);
  const out: Finding[] = [];

  // 1. Concentration: per coin the moment it weighed most, judged as accident, calculated bet or careless.
  const heaviest = new Map<string, { t: RvTrade; same: RvTrade[]; eq: number; stake: number; share: number }>();
  for (const t of recent) {
    const at = t.openedAt.getTime();
    const same = all.filter((x) => coinKey(x) === coinKey(t) && isOpenAt(x, at));
    const eq = equityBefore(i.equity, at, i.startEur);
    const stake = same.reduce((a, x) => a + x.stakeEur, 0);
    const share = eq > 0 ? stake / eq : 0;
    if (same.length < 2 && share <= SHARE_LOOK) continue;
    // Each coin once per episode (from its first open position), at its heaviest moment.
    const key = `${coinKey(t)}|${same[0].id}`;
    const prev = heaviest.get(key);
    if (!prev || stake > prev.stake) heaviest.set(key, { t, same, eq, stake, share });
  }
  for (const { t, same, eq, stake, share } of heaviest.values()) {
    const dup = same.length >= 2;
    const pnl = cents(same.reduce((a, x) => a + pnlOf(x), 0));
    const ret = stake > 0 ? pnl / stake : 0;
    const score = Math.max(...same.map((x) => x.score));
    const runup = String(feat(t).runup ?? "");
    const race = same.filter((x) => extras.has(x.id));
    const label = t.label;
    const within = same.at(-1)!.openedAt.getTime() - same[0].openedAt.getTime();
    const signals = new Set(same.map((x) => x.journalId)).size;
    const rec = sourceRecord(recent, t.source, new Set(same.map((x) => x.id)));
    const evidence = rec.n ? `andere sterke signalen (score ${CONVICTION_SCORE}+) van dezelfde bron deze periode: ${rec.n}, gemiddeld ${sgnPct(rec.mean!)} (${rec.wins} winst)` : `geen andere sterke signalen van dezelfde bron in deze periode om het aan te toetsen`;
    const facts = [
      dup ? `${label}: ${same.length} posities tegelijk, samen ${eur(stake)} (${pct(share)} van de portefeuille van ${eur(eq)})` : `${label}: ${eur(stake)} in één positie (${pct(share)} van de portefeuille van ${eur(eq)})`,
      dup ? `${same.length} instappen binnen ${secs(within)} uit ${signals} verschillende signalen (${hm(same[0].openedAt)} UTC)` : null,
      `overtuiging: score ${Math.round(score)}${runup ? `, instap ${runup === "eerste" ? "bij de eerste koper" : runup === "30%+" ? "na meer dan 30% stijging" : "na een kleine stijging"}` : ""}, bron ${t.source}`,
      `resultaat op ${label}: ${sgnEur(pnl)} (${sgnPct(ret)})`,
      evidence,
    ].filter(Boolean) as string[];
    const numbers = { positions: same.length, stakeEur: cents(stake), share: Math.round(share * 1000) / 1000, equityEur: eq, pnlEur: pnl, ret: Math.round(ret * 1000) / 1000, score, withinMs: within, signals };
    const base = { id: `concentratie:${t.symbol}:${same[0].openedAt.toISOString().slice(0, 16)}`, kind: "concentratie" as const, at: t.openedAt.toISOString(), coins: [label], numbers };
    if (race.length) {
      const single = same.find((x) => !extras.has(x.id))!;
      const strong = score >= CONVICTION_SCORE;
      out.push({ ...base, cause: "systeemfout (opgelost)", system: true, facts,
        title: `${label} ${same.length}× gekocht binnen ${secs(within)}: ${pct(share)} van de portefeuille in één munt`,
        why: `Dit was geen keuze maar een fout in het systeem: ${signals} traders kochten ${label} tegelijk en elke instap werd los getoetst, dus kwam dezelfde munt ${same.length} keer binnen ` +
          `(de regel "hoogstens één positie per munt" en de ${i.limits.maxOpen} open posities werden omzeild). Zonder de fout was het één positie van ${eur(single.stakeEur)} (${pct(eq > 0 ? single.stakeEur / eq : 0)}). ` +
          (strong ? `Met score ${Math.round(score)} kon een grote inzet op zich verantwoord zijn, maar dan bewust en één keer, met een inzet die bij het bewijs past, niet per ongeluk vijf keer de gewone inzet. ` : `Met score ${Math.round(score)} rechtvaardigde het bewijs geen grote inzet. `) +
          `De uitkomst (${sgnPct(ret)}) zegt dat dit signaal ondanks de score fout zat; het telt als één sterk signaal dat verloor in de toets "inzet naar bewijs", geen marktles uit een bug.`,
        prevent: `Opgelost op ${FIXED_ON}: instappen worden één voor één behandeld, dus elke instap ziet de vorige en de limieten. Een grote gok blijft mogelijk, maar alleen bewust: via de hefboom "inzet bij grote overtuiging", die op papier getest wordt.`,
        lesson: guard(`Uit een systeemfout (opgelost, ${FIXED_ON}): ${label} ${same.length}× binnen ${secs(within)}, ${pct(share)} van de portefeuille. Geen marktles; de bewaking moet blijven houden.`),
        levers: ["bigStake", "maxOpen"] });
      continue;
    }
    if (ret >= 0) continue; // a big bet that worked is no mistake
    const calculated = score >= CONVICTION_SCORE && runup !== "30%+" && !dup;
    if (calculated) {
      out.push({ ...base, cause: "berekend risico", system: false, facts,
        title: `${label}: berekende grote gok (${pct(share)}) die verloor`,
        why: `Een berekende gok: score ${Math.round(score)}, één instap, geen achtervolgde stijging, en de inzet paste bij de overtuiging. Hij verloor (${sgnPct(ret)}); één verlies bewijst niet dat groot inzetten fout is. ` +
          `Wat telt is of sterke signalen gemiddeld beter doen dan zwakke: dat toetst de les "inzet naar bewijs" op de volgende trades.`,
        prevent: `Niets verbieden: blijven toetsen of de score het bewijs waard is. Houdt de les "inzet naar bewijs" niet, dan zakt de hefboom "inzet bij grote overtuiging" vanzelf terug op papier.`,
        lesson: sizing("win", `Berekende grote gok op ${label} (score ${Math.round(score)}, ${pct(share)}) verloor ${sgnPct(ret)}: telt mee in de toets of sterke signalen grote inzet waard zijn.`),
        levers: ["bigStake", "enterAt"] });
    } else {
      const reason = runup === "30%+" ? "na meer dan 30% stijging (achter de koers aan)" : dup ? "dezelfde munt meer dan eens" : `bij score ${Math.round(score)} (zwak bewijs)`;
      out.push({ ...base, cause: "eigen oordeel", system: false, facts,
        title: `${label}: ${pct(share)} van de portefeuille ${reason}`,
        why: `Een grote inzet zonder het bewijs om ze te dragen: score ${Math.round(score)}${runup === "30%+" ? ", instap na meer dan 30% stijging" : ""}. Groot inzetten mag, maar alleen waar het bewijs sterk is; hier was het zwak en het kostte ${eur(Math.abs(pnl))}.`,
        prevent: `Inzet naar bewijs: groot alleen bij score ${CONVICTION_SCORE}+ en zonder achtervolgde stijging, klein bij zwak bewijs.`,
        lesson: sizing("win", `${label}: ${pct(share)} bij score ${Math.round(score)} verloor ${sgnPct(ret)}: grote inzet hoort bij sterk bewijs.`),
        levers: ["bigStake", "stakeMax"] });
    }
  }

  // 2. More positions open than allowed.
  let worst: { t: RvTrade; open: number; race: number } | null = null;
  for (const t of recent) {
    const open = all.filter((x) => isOpenAt(x, t.openedAt.getTime()));
    if (open.length > i.limits.maxOpen && (!worst || open.length > worst.open)) worst = { t, open: open.length, race: open.filter((x) => extras.has(x.id)).length };
  }
  if (worst) {
    const fixed = worst.open - worst.race <= i.limits.maxOpen;
    out.push({ id: `te_veel_open:${worst.t.openedAt.toISOString().slice(0, 16)}`, kind: "te_veel_open", at: worst.t.openedAt.toISOString(), coins: [worst.t.label],
      title: `${worst.open} posities open terwijl hoogstens ${i.limits.maxOpen} mag`,
      facts: [`${worst.open} open om ${hm(worst.t.openedAt)} UTC, limiet ${i.limits.maxOpen}`, worst.race ? `${worst.race} daarvan waren dubbele instappen van dezelfde munt binnen 1 s` : "geen dubbele instappen erbij"],
      numbers: { open: worst.open, maxOpen: i.limits.maxOpen, race: worst.race },
      why: fixed ? `De limiet werd niet bewust overschreden: de dubbele instappen glipten tegelijk door de controle. Zonder die fout waren het er ${worst.open - worst.race}.` : `De limiet van ${i.limits.maxOpen} werd overschreden zonder dat de dubbele-instapfout het verklaart: de controle moet nagekeken worden.`,
      prevent: fixed ? `Opgelost op ${FIXED_ON}: instappen één voor één, elke instap telt de vorige mee.` : "Nakijken waarom de controle op open posities faalde (of de limiet sindsdien verlaagd werd).",
      cause: fixed ? "systeemfout (opgelost)" : "systeemfout", system: true,
      lesson: guard(`Uit een systeemfout: ${worst.open} open van ${i.limits.maxOpen}.`), levers: ["maxOpen"] });
  }

  // 3. A stake above what the limits allow at that moment (with the current limits).
  for (const t of recent) {
    const eq = equityBefore(i.equity, t.openedAt.getTime(), i.startEur);
    const allowed = Math.max(stakeFor(Math.max(t.score, 0), eq, i.limits), i.limits.maxStake);
    if (t.stakeEur <= allowed + 0.01) continue;
    out.push({ id: `inzet:${t.id}`, kind: "inzet_boven_limiet", at: t.openedAt.toISOString(), coins: [t.label],
      title: `${t.label}: inzet ${eur(t.stakeEur)} boven de limiet (${eur(allowed)})`,
      facts: [`inzet ${eur(t.stakeEur)} bij score ${Math.round(t.score)} en een waarde van ${eur(eq)}; volgens de huidige limieten hoogstens ${eur(allowed)}`],
      numbers: { stakeEur: t.stakeEur, allowedEur: cents(allowed), score: t.score },
      why: "Een inzet groter dan de regels toelaten is geen berekend risico: de grootte werd niet gekozen maar glipte door (of de limiet is sindsdien verlaagd).",
      prevent: `De inzet komt altijd uit de regel "inzet naar overtuiging"; een grotere inzet alleen via de hefboom "inzet bij grote overtuiging" (op papier getest).`,
      cause: "systeemfout", system: true, lesson: null, levers: ["stakeMax", "bigStake"] });
  }

  // 4. The day-loss stop: which positions caused it, how much each, and the result without the system fault.
  const daysSeen = [...new Set(recent.map((t) => dayOf(t.openedAt)).concat(all.filter((t) => t.closedAt && t.closedAt.getTime() >= from).map((t) => dayOf(t.closedAt!))))].sort();
  for (const d of daysSeen) {
    const mid = pragueMidnight(d).getTime();
    const next = mid + 26 * 3600_000;
    const nextMid = pragueMidnight(dayOf(new Date(next))).getTime();
    const startV = equityBefore(i.equity, mid, i.startEur);
    const endV = d === dayOf(i.now) ? i.equityNow : equityBefore(i.equity, nextMid, i.startEur);
    const result = cents(endV - startV);
    if (result > -i.limits.dayLossEur) continue;
    const involved = all.filter((t) => dayOf(t.openedAt) === d || (t.closedAt && dayOf(t.closedAt) === d));
    const byCoin = new Map<string, { label: string; n: number; pnl: number; race: number }>();
    for (const t of involved) {
      const c = byCoin.get(coinKey(t)) ?? { label: t.label, n: 0, pnl: 0, race: 0 };
      c.n++; c.pnl += pnlOf(t); if (extras.has(t.id)) c.race += pnlOf(t);
      byCoin.set(coinKey(t), c);
    }
    const coins = [...byCoin.values()].sort((a, b) => a.pnl - b.pnl);
    const raceLoss = cents(coins.reduce((a, c) => a + c.race, 0));
    const without = cents(result - raceLoss);
    const top = coins[0];
    const topShare = top && result < 0 && top.pnl < 0 ? top.pnl / result : 0;
    const fault = raceLoss < 0 && without > -i.limits.dayLossEur;
    out.push({ id: `dagverlies:${d}`, kind: "dagverlies", at: new Date(mid).toISOString(), coins: coins.filter((c) => c.pnl < 0).map((c) => c.label),
      title: `Dagverlies-stop geraakt op ${d}: ${sgnEur(result)} (stop bij ${eur(i.limits.dayLossEur)})`,
      facts: [
        `dag ${sgnEur(result)}: van ${eur(startV)} naar ${eur(endV)}`,
        ...coins.filter((c) => c.pnl < 0).slice(0, 5).map((c) => `${c.label}${c.n > 1 ? ` (${c.n} posities)` : ""}: ${sgnEur(cents(c.pnl))} (${pct(c.pnl / result)} van het verlies)`),
        raceLoss < 0 ? `zonder de dubbele instappen: ${sgnEur(without)}` : null,
      ].filter(Boolean) as string[],
      numbers: { dayResultEur: result, dayLossEur: i.limits.dayLossEur, raceLossEur: raceLoss, withoutFaultEur: without, topShare: Math.round(topShare * 1000) / 1000 },
      why: fault
        ? `De stop deed zijn werk, maar het verlies kwam vooral uit de dubbele instappen (${sgnEur(raceLoss)}): zonder die fout was het ${sgnEur(without)} geweest, onder de stop.`
        : topShare >= 0.5
          ? `De stop deed zijn werk; ${pct(topShare)} van het verlies kwam uit ${top.label}. Was dat een bewuste, berekende gok, dan is dit de prijs van groot inzetten; anders was de inzet te groot voor het bewijs.`
          : "De stop deed zijn werk; het verlies was gespreid over meerdere posities: een slechte dag voor de gevolgde signalen, geen fout in de grootte.",
      prevent: fault ? `Opgelost op ${FIXED_ON} (instappen één voor één). De dagverlies-stop zelf blijft een hefboom die op papier getest wordt.` : `De hoogte van de stop wordt op papier getest (hefboom "Dagverlies-stop"); de inzet volgt het bewijs.`,
      cause: fault ? "systeemfout (opgelost)" : "eigen oordeel", system: fault,
      lesson: fault ? guard(`Dagverlies ${sgnEur(result)} op ${d}, waarvan ${sgnEur(raceLoss)} uit dubbele instappen.`) : topShare >= 0.5 ? sizing("win", `Dagverlies ${sgnEur(result)}: ${pct(topShare)} uit ${top.label}.`) : null,
      levers: ["dayLoss"] });
  }

  // 5. Many entries within a minute (the duplicates of the race are reported above, not again here).
  const own = recent.filter((t) => !extras.has(t.id));
  for (let a = 0; a < own.length;) {
    let b = a;
    while (b + 1 < own.length && own[b + 1].openedAt.getTime() - own[b].openedAt.getTime() <= CLUSTER_MS) b++;
    const group = own.slice(a, b + 1);
    a = b + 1;
    if (group.length < 3) continue;
    const pnl = cents(group.reduce((s, t) => s + pnlOf(t), 0));
    if (pnl >= 0) continue;
    const stake = cents(group.reduce((s, t) => s + t.stakeEur, 0));
    out.push({ id: `cluster:${group[0].openedAt.toISOString().slice(0, 16)}`, kind: "instap_cluster", at: group[0].openedAt.toISOString(), coins: group.map((t) => t.label),
      title: `${group.length} instappen binnen ${secs(group.at(-1)!.openedAt.getTime() - group[0].openedAt.getTime())}: samen ${eur(stake)}`,
      facts: [`${group.map((t) => `${t.label} (score ${Math.round(t.score)})`).join(", ")}`, `samen ${eur(stake)}, resultaat ${sgnEur(pnl)}`],
      numbers: { entries: group.length, stakeEur: stake, pnlEur: pnl },
      why: "Instappen op hetzelfde moment volgen vaak één marktbeweging: samen werden ze één grote gok, zonder dat iemand die grootte koos op het bewijs.",
      prevent: "Gelijktijdige instappen tellen als één gok; hun samen-inzet moet passen bij de overtuiging (inzet naar bewijs).",
      cause: "eigen oordeel", system: false, lesson: sizing("win", `${group.length} instappen tegelijk verloren samen ${sgnEur(pnl)}.`), levers: ["maxPerDay", "maxOpen"] });
  }

  // 6. Run-ups chased that lost: a market lesson on an existing feature, tested like every other.
  const chased = own.filter((t) => String(feat(t).runup ?? "") === "30%+" && pnlOf(t) < 0);
  if (chased.length >= 2) {
    const pnl = cents(chased.reduce((s, t) => s + pnlOf(t), 0));
    out.push({ id: `na_stijging:${dayOf(i.now)}`, kind: "na_stijging", at: chased.at(-1)!.openedAt.toISOString(), coins: chased.map((t) => t.label),
      title: `${chased.length} instappen na meer dan 30% stijging verloren samen ${sgnEur(pnl)}`,
      facts: chased.slice(0, 6).map((t) => `${t.label}: score ${Math.round(t.score)}, ${sgnPct(retOf(t))}`),
      numbers: { trades: chased.length, pnlEur: pnl },
      why: "Achter de koers aan: wie koopt na meer dan 30% stijging betaalt de winst van de eerste kopers en draagt het risico dat zij verkopen.",
      prevent: "Een les die instappen na een grote stijging slechter laat scoren, alleen bewaard als ze op latere trades houdt.",
      cause: "eigen oordeel", system: false,
      lesson: { domain: "trade", key: "runup=30%+", label: "al meer dan 30% gestegen", direction: "lose", why: `${chased.length} papieren instappen na meer dan 30% stijging verloren samen ${sgnEur(pnl)}.` },
      levers: ["enterAt"] });
  }

  // 7. The opposite mistake: strong signals that came true with a small stake (profit left on the table).
  const small = own.filter((t) => {
    const eq = equityBefore(i.equity, t.openedAt.getTime(), i.startEur);
    return t.score >= CONVICTION_SCORE && retOf(t) >= BIG_WIN && eq > 0 && t.stakeEur / eq < SMALL_SHARE;
  });
  if (small.length >= 2) {
    const missed = cents(small.reduce((s, t) => s + (BIG_REF * equityBefore(i.equity, t.openedAt.getTime(), i.startEur) - t.stakeEur) * retOf(t), 0));
    const got = cents(small.reduce((s, t) => s + pnlOf(t), 0));
    out.push({ id: `te_klein:${dayOf(i.now)}`, kind: "te_klein", at: small.at(-1)!.openedAt.toISOString(), coins: small.map((t) => t.label),
      title: `${small.length} sterke signalen kregen gelijk met een kleine inzet: ${sgnEur(missed)} laten liggen`,
      facts: [...small.slice(0, 6).map((t) => `${t.label}: score ${Math.round(t.score)}, inzet ${eur(t.stakeEur)}, ${sgnPct(retOf(t))}`),
        `verdiend ${sgnEur(got)}; met ${pct(BIG_REF)} van de waarde per trade ${sgnEur(cents(got + missed))}`],
      numbers: { trades: small.length, gotEur: got, missedEur: missed },
      why: `Sterke signalen (score ${CONVICTION_SCORE}+) die gelijk kregen, kregen dezelfde kleine inzet als twijfelgevallen: winst laten liggen. Te klein inzetten op sterk bewijs is ook een fout.`,
      prevent: `Inzet naar bewijs: de hefboom "inzet bij grote overtuiging" wordt elke nacht op papier getest tot 50% van de waarde; hij gaat aan als groter inzetten op score ${CONVICTION_SCORE}+ eerlijk wint.`,
      cause: "eigen oordeel", system: false,
      lesson: sizing("win", `${small.length} sterke signalen met kleine inzet wonnen; ${pct(BIG_REF)} inzet had ${sgnEur(missed)} meer opgebracht.`),
      levers: ["bigStake"] });
  }
  return out;
}

export interface RiskTest { enough: boolean; holds: boolean; n: number; winRate: number | null; mean: number | null; baseMean: number | null; verdict: string }

/**
 * A risk lesson tested on the paper trades opened since it was learned (never on the trades it came from).
 * "Inzet naar bewijs" holds when the strong signals (score 85+) did better per euro than the weak ones and made money;
 * the guard holds while no coin was held twice at once.
 */
export function testRiskLesson(key: string, trades: RvTrade[], testFrom: Date, now = new Date()): RiskTest {
  const after = trades.filter((t) => t.openedAt.getTime() >= testFrom.getTime()).sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  if (key === RISK_LESSON.guard) {
    const dups = after.filter((t) => after.some((x) => x !== t && coinKey(x) === coinKey(t) && x.openedAt.getTime() <= t.openedAt.getTime() && x.id !== t.id && isOpenAt(x, t.openedAt.getTime()) && (x.openedAt.getTime() < t.openedAt.getTime() || x.id < t.id)));
    if (dups.length) return { enough: true, holds: false, n: after.length, winRate: null, mean: null, baseMean: null, verdict: `${dups.length} keer toch twee posities in dezelfde munt sinds de les: de bewaking houdt niet` };
    if (after.length < MIN_GUARD) return { enough: false, holds: false, n: after.length, winRate: null, mean: null, baseMean: null, verdict: `wacht op instappen: ${after.length} van de ${MIN_GUARD}` };
    return { enough: true, holds: true, n: after.length, winRate: null, mean: null, baseMean: null, verdict: `${after.length} instappen sinds de les, nooit twee keer dezelfde munt tegelijk` };
  }
  if (key === RISK_LESSON.sizing) {
    const hi = after.filter((t) => t.score >= CONVICTION_SCORE).map(retOf);
    const lo = after.filter((t) => t.score < CONVICTION_SCORE).map(retOf);
    const mh = mean(hi), ml = mean(lo);
    const base = { n: hi.length, winRate: hi.length ? hi.filter((r) => r > 0).length / hi.length : null, mean: mh, baseMean: ml };
    if (hi.length < MIN_RISK || lo.length < MIN_RISK) return { ...base, enough: false, holds: false, verdict: `wacht op trades: ${hi.length} sterke en ${lo.length} zwakke van de ${MIN_RISK} elk` };
    const holds = mh! > ml! && mh! > 0;
    return { ...base, enough: true, holds, verdict: `sterke signalen ${sgnPct(mh!)} gemiddeld (${hi.length}) tegen zwakke ${sgnPct(ml!)} (${lo.length}): ${holds ? "groter inzetten op sterk bewijs is verdiend" : "de score onderscheidt nog niet genoeg om groter in te zetten"}` };
  }
  if (key === RISK_LESSON.scamExit) {
    // Every scam call known since the lesson on a position: was the position sold (or still alive) within the grace?
    const cases = trades.flatMap((t) => {
      const ws = (Array.isArray(t.xWarnings) ? (t.xWarnings as { knownAt?: string; at?: string; reason?: string }[]) : []).filter((w) => SCAM_RE.test(String(w.reason ?? "")));
      const known = ws.map((w) => Date.parse(w.knownAt ?? w.at ?? "")).filter((x) => Number.isFinite(x) && x >= testFrom.getTime());
      return known.length ? [{ t, known: Math.min(...known) }] : [];
    });
    const stuck = cases.filter(({ t, known }) => !t.closedAt && retOf(t) <= DEAD_RET && now.getTime() - known > SCAM_EXIT_GRACE_MS);
    const rets = cases.map(({ t }) => retOf(t));
    const base = { n: cases.length, winRate: null, mean: mean(rets), baseMean: null };
    if (stuck.length) return { ...base, enough: true, holds: false, verdict: `${stuck.length} dode positie(s) met een scammelding nog open: de scamverkoop werkt niet` };
    if (!cases.length) return { ...base, enough: false, holds: false, verdict: "wacht op een scammelding over een open positie" };
    return { ...base, enough: true, holds: true, verdict: `${cases.length} scammelding(en) sinds de les; geen dode positie bleef open` };
  }
  return { enough: false, holds: false, n: 0, winRate: null, mean: null, baseMean: null, verdict: "onbekende risicoles" };
}

/** The findings as compact lines for the post-mortem prompt. */
export function findingsSummary(fs: Finding[]): string {
  return fs.slice(0, 8).map((f) => `- [${f.cause}] ${f.title}. Feiten: ${f.facts.join("; ")}`).join("\n");
}

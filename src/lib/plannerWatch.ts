// Planner watch (Jarne, 24 Dec, after the shared Anthropic credit ran out at ~23:00 UTC on 23 Dec: roamgem.com's
// planner answered "not available" for ~13 hours while the paid Meta ads (€8/day) kept sending visitors, the Brain's
// Claude jobs stopped too, and nobody was told until a helper noticed at 03:50 UTC: "dit mag echt niet nog eens
// gebeuren… er zijn redelijk wat bezoekers bijgekomen die gewoon geen trip konden plannen; zo kunnen we ook niks meten").
// Pure rules. The agent side (agents/plannerWatch.ts, task routify:planner_watch every 5 minutes and after each RoamGem
// stats sync) feeds them RoamGem's /api/stats `planner` block and the Brain's own Claude errors and acts on the result:
// ONE urgent Telegram per incident, the RoamGem ads paused through the normal ads_pause path with reason
// PAUSE_REASON, and after recovery the ads back on ONLY when this rule paused them (never a pause by Jarne or the stop
// rules), plus one digest line. Also the early warning: an estimate of the credit left from a balance Jarne/Claude
// sets after a top-up (setting anthropic.credit) minus the spend since. The real fix is Anthropic's auto-reload.
import type { CheckStatus, HealthCheck } from "./health.js";

export const PLANNER_INCIDENT_KEY = "planner.incident";
export const ANTHROPIC_CREDIT_KEY = "anthropic.credit";
export const CREDIT_WARN_KEY = "anthropic.creditWarn";
/** The pause reason this rule gives the ads; a resume happens only while the campaign still carries exactly this note. */
export const PAUSE_REASON = "planner down: credit";
export const BILLING_URL = "https://console.anthropic.com/settings/billing";
/** Warn when the estimated credit covers fewer days than this at the average daily spend. */
export const LOW_CREDIT_DAYS = 3;
/** RoamGem failures on credit in its last 30 minutes that count as an incident even before creditExhausted is set. */
export const FAILED_CREDIT_30M = 3;
const BRAIN_CREDIT_WINDOW_MS = 6 * 60 * 60 * 1000;

/** RoamGem's /api/stats `planner` block (roadgem backend/src/utils/plannerHealth.ts). */
export interface RoamgemPlanner {
  lastOkAt: string | null;
  lastFailAt: string | null;
  failReason: string | null;
  failed24h: number;
  failedPaid24h: number;
  failedCredit30m: number;
  ok24h?: number;
  creditExhausted: boolean;
  creditExhaustedSince: string | null;
  usage?: { todayUsd: number; last7dUsd: number; last30dUsd: number; calls7d: number; byDay: { day: string; usd: number; calls: number }[] };
}

export interface PlannerSignals {
  now: Date;
  roamgem: RoamgemPlanner | null;
  /** When RoamGem's stats were made (generatedAt): the "bijgewerkt om". */
  roamgemAt: Date | null;
  /** The Brain's latest "credit balance is too low" log line, and its latest successful Claude call (a recorded cost). */
  brainCreditErrorAt: Date | null;
  brainLastOkAt: Date | null;
}

export type Source = "roamgem" | "brain";

export interface Incident {
  status: "ok" | "down";
  checkedAt: string;
  since?: string;
  sources?: Source[];
  alertedAt?: string;
  /** True when this rule paused the ads (they were active at the start of the incident). */
  adsPausedByUs?: boolean;
  adsPausedAt?: string;
  /** The most RoamGem reported as failed (all, paid) during the incident. */
  failed?: number;
  failedPaid?: number;
  recoveredAt?: string;
  /** The incident before this one, for the dashboard. */
  last?: { since: string; recoveredAt: string; failed: number; failedPaid: number; adsResumed: boolean; adsPausedByUs: boolean };
}

export type Action =
  | { kind: "urgent"; text: string }
  | { kind: "pause_ads"; reason: string }
  | { kind: "resume_ads" }
  | { kind: "digest"; text: string };

/** The ads setup as the manager stores it (agents/roamgemAdsManager.ts AdsSetup), only what matters here. */
export interface AdsState {
  status: string;
  note?: string;
}

const t = (s: string | null | undefined) => (s ? new Date(s) : null);
const latest = (...ds: (Date | null | undefined)[]) => ds.filter((d): d is Date => Boolean(d)).sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
const earliest = (...ds: (Date | null | undefined)[]) => ds.filter((d): d is Date => Boolean(d)).sort((a, b) => a.getTime() - b.getTime())[0] ?? null;

export function hhmm(d: Date | string, timeZone = "Europe/Prague"): string {
  return new Intl.DateTimeFormat("nl-BE", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(d));
}

/** The Brain's own credit is out: a credit error in the last 6 hours and no successful Claude call since (= health.ts creditOut). */
export function brainCreditOut(errorAt: Date | null, lastOk: Date | null, now: Date): boolean {
  if (!errorAt || now.getTime() - errorAt.getTime() > BRAIN_CREDIT_WINDOW_MS) return false;
  return !lastOk || lastOk < errorAt;
}

/** Is there a credit failure now? When it began (`at`), the latest known failure (`last`), and from which side. */
export function creditFailure(s: PlannerSignals): { at: Date; last: Date; sources: Source[] } | null {
  const sources: Source[] = [];
  const starts: Date[] = [];
  const lasts: Date[] = [];
  const r = s.roamgem;
  if (r && (r.creditExhausted || r.failedCredit30m >= FAILED_CREDIT_30M)) {
    sources.push("roamgem");
    const lastFail = r.failReason === "credit_exhausted" ? t(r.lastFailAt) : null;
    starts.push(t(r.creditExhaustedSince) ?? lastFail ?? s.now);
    lasts.push(latest(lastFail, t(r.creditExhaustedSince)) ?? s.now);
  }
  if (brainCreditOut(s.brainCreditErrorAt, s.brainLastOkAt, s.now)) {
    sources.push("brain");
    starts.push(s.brainCreditErrorAt!);
    lasts.push(s.brainCreditErrorAt!);
  }
  if (!sources.length) return null;
  return { at: earliest(...starts)!, last: latest(...lasts)!, sources };
}

/**
 * Healthy again: a successful trip on RoamGem, or a successful Brain Claude call, after both the incident's start and
 * the latest known credit failure (the credit is shared, so either proves it is back).
 */
export function recoveryAt(s: PlannerSignals, since: Date): Date | null {
  const r = s.roamgem;
  const roamgemCreditFail = r?.failReason === "credit_exhausted" ? t(r.lastFailAt) : null;
  const lastFail = latest(since, roamgemCreditFail, s.brainCreditErrorAt)!;
  const oks = [t(r?.lastOkAt), s.brainLastOkAt].filter((d): d is Date => Boolean(d) && d! > lastFail);
  return earliest(...oks);
}

export function incidentText(i: { since: Date; sources: Source[]; failed: number; failedPaid: number; adsPaused: boolean; adsNote: string }): string {
  const what = i.sources.includes("roamgem")
    ? `de RoamGem-planner kan geen trips maken${i.failed ? ` (${i.failed} mislukt in 24 u, ${i.failedPaid} via de reclame)` : ""}`
    : "de Brain-agents staan stil (en de RoamGem-planner gebruikt hetzelfde tegoed)";
  return [
    `🚨 Anthropic-tegoed is op sinds ${hhmm(i.since)}: ${what}.`,
    `${i.adsPaused ? "Reclame zelf gepauzeerd; ze gaat vanzelf weer aan zodra het werkt." : i.adsNote}`,
    `Fix: ${BILLING_URL} → tegoed kopen en zet automatisch bijvullen aan.`,
  ].join("\n");
}

/** The state machine: one urgent per incident, pause only active ads, resume only what this rule paused. */
export function planIncident(prev: Incident | null, s: PlannerSignals, ads: AdsState | null): { next: Incident; actions: Action[] } {
  const now = s.now.toISOString();
  const r = s.roamgem;
  if (prev?.status !== "down") {
    const fail = creditFailure(s);
    const after = prev?.recoveredAt ? new Date(prev.recoveredAt) : null;
    // A new incident needs a failure after the last recovery (RoamGem keeps creditExhausted until a trip succeeds).
    if (!fail || (after && fail.last <= after)) return { next: { ...(prev ?? {}), status: "ok", checkedAt: now }, actions: [] };
    const active = ads?.status === "active";
    const failed = r?.failed24h ?? 0;
    const failedPaid = r?.failedPaid24h ?? 0;
    const adsNote = !ads || ads.status === "idle" ? "Er loopt geen reclame." : `Reclame stond al uit (${ads.status}).`;
    const actions: Action[] = [
      { kind: "urgent", text: incidentText({ since: fail.at, sources: fail.sources, failed, failedPaid, adsPaused: active, adsNote }) },
      ...(active ? [{ kind: "pause_ads" as const, reason: PAUSE_REASON }] : []),
    ];
    return {
      next: {
        status: "down", checkedAt: now, since: fail.at.toISOString(), sources: fail.sources, alertedAt: now,
        adsPausedByUs: active, ...(active ? { adsPausedAt: now } : {}), failed, failedPaid, ...(prev?.last ? { last: prev.last } : {}),
      },
      actions,
    };
  }
  const since = new Date(prev.since ?? now);
  const failed = Math.max(prev.failed ?? 0, r?.failed24h ?? 0);
  const failedPaid = Math.max(prev.failedPaid ?? 0, r?.failedPaid24h ?? 0);
  const rec = recoveryAt(s, since);
  if (!rec) {
    const fail = creditFailure(s);
    const sources = [...new Set([...(prev.sources ?? []), ...(fail?.sources ?? [])])];
    return { next: { ...prev, checkedAt: now, failed, failedPaid, sources }, actions: [] };
  }
  const ours = Boolean(prev.adsPausedByUs) && ads?.status === "paused" && ads.note === PAUSE_REASON;
  const adsLine = prev.adsPausedByUs
    ? ours ? "reclame weer aangezet" : "reclame blijft uit (intussen door iemand anders gepauzeerd of gewijzigd)"
    : "";
  const text = `RoamGem-planner werkt weer om ${hhmm(rec)} (Anthropic-tegoed was op sinds ${hhmm(since)}; ${failed} trips mislukt, ${failedPaid} via de reclame)${adsLine ? `; ${adsLine}` : ""}`;
  return {
    next: {
      status: "ok", checkedAt: now, recoveredAt: rec.toISOString(),
      last: { since: since.toISOString(), recoveredAt: rec.toISOString(), failed, failedPaid, adsResumed: ours, adsPausedByUs: Boolean(prev.adsPausedByUs) },
    },
    actions: [...(ours ? [{ kind: "resume_ads" as const }] : []), { kind: "digest", text }],
  };
}

// ---------- the early warning: how much credit is left ----------

export interface CreditSetting {
  balanceEur: number;
  setAt: string;
  note?: string;
}

export interface CreditEstimate {
  balanceEur: number;
  setAt: string;
  spentEur: number;
  remainingEur: number;
  perDayEur: number;
  /** null when nothing is spent (no rate to divide by). */
  daysLeft: number | null;
  low: boolean;
  /** RoamGem's planner spend is in it (its /api/stats usage); the RoamGem agents' own calls are never counted. */
  roamgemCounted: boolean;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** RoamGem's planner spend (USD) since a moment, from its usage block: per day in the last 7 days, else a 30-day share. */
export function roamgemUsdSince(u: RoamgemPlanner["usage"] | undefined, setAt: Date, now: Date): number {
  if (!u) return 0;
  const daysSince = (now.getTime() - setAt.getTime()) / 86_400_000;
  if (daysSince <= 7) return u.byDay.filter((d) => d.day >= setAt.toISOString().slice(0, 10)).reduce((s, d) => s + d.usd, 0);
  return u.last30dUsd * Math.min(daysSince, 30) / 30;
}

export function creditEstimate(i: {
  setting: CreditSetting | null;
  now: Date;
  /** The Brain's Claude spend in EUR cents since setAt, and over the last 7 days. */
  brainSinceEurCents: number;
  brain7dEurCents: number;
  roamgem: RoamgemPlanner | null;
  usdToEur: number;
}): CreditEstimate | null {
  const s = i.setting;
  if (!s || !Number.isFinite(s.balanceEur)) return null;
  const setAt = new Date(s.setAt);
  const roamgemCounted = Boolean(i.roamgem?.usage);
  const rgSinceEur = roamgemUsdSince(i.roamgem?.usage, setAt, i.now) * i.usdToEur;
  const rg7dEur = (i.roamgem?.usage?.last7dUsd ?? 0) * i.usdToEur;
  const spentEur = i.brainSinceEurCents / 100 + rgSinceEur;
  const remainingEur = s.balanceEur - spentEur;
  // The average day over the last 7 days, but never over fewer days than since the balance was set (a fresh top-up
  // with one busy hour would otherwise look like a very fast day).
  const days = Math.max(1, Math.min(7, (i.now.getTime() - setAt.getTime()) / 86_400_000 || 1));
  const window7 = i.brain7dEurCents / 100 + rg7dEur;
  const perDayEur = Math.max(window7 / 7, days < 7 ? spentEur / Math.max(days, 1) : 0);
  const daysLeft = perDayEur > 0 ? Math.max(0, remainingEur) / perDayEur : null;
  return {
    balanceEur: r2(s.balanceEur), setAt: s.setAt, spentEur: r2(spentEur), remainingEur: r2(remainingEur), perDayEur: r2(perDayEur),
    daysLeft: daysLeft === null ? null : Math.round(daysLeft * 10) / 10,
    low: remainingEur <= 0 || (daysLeft !== null && daysLeft < LOW_CREDIT_DAYS),
    roamgemCounted,
  };
}

/** One warning per balance: true when the estimate is low and this balance (setAt) was not warned about yet. */
export function shouldWarnCredit(e: CreditEstimate | null, warned: { setAt: string } | null): boolean {
  return Boolean(e?.low) && warned?.setAt !== e!.setAt;
}

export function creditWarnText(e: CreditEstimate): string {
  const left = e.daysLeft === null ? "" : `, nog ±${e.daysLeft.toLocaleString("nl-BE")} dag${e.daysLeft === 1 ? "" : "en"} aan €${e.perDayEur.toFixed(2)} per dag`;
  return [
    `⚠️ Anthropic-tegoed bijna op: geschat €${Math.max(0, e.remainingEur).toFixed(2)} over${left}.`,
    "Als het op is, plant RoamGem geen trips meer en staan de agents stil.",
    `Fix: ${BILLING_URL} → tegoed bijkopen en zet automatisch bijvullen aan.`,
  ].join("\n");
}

// ---------- Systemen ----------

export function plannerChecks(i: { incident: Incident | null; roamgem: RoamgemPlanner | null; roamgemAt: Date | null; estimate: CreditEstimate | null; now: Date }): HealthCheck[] {
  const at = i.roamgemAt ? ` · bijgewerkt om ${hhmm(i.roamgemAt)}` : "";
  const out: HealthCheck[] = [];
  const inc = i.incident;
  const r = i.roamgem;
  if (inc?.status === "down") {
    out.push({
      id: "roamgem-planner", label: "RoamGem-planner", status: "error",
      detail: `Anthropic-tegoed is op sinds ${hhmm(inc.since ?? i.now)}: ${inc.failed ?? 0} trips mislukt (${inc.failedPaid ?? 0} via de reclame)${inc.adsPausedByUs ? " · reclame zelf gepauzeerd" : ""}${at}`,
      fix: `${BILLING_URL} → tegoed kopen en automatisch bijvullen aanzetten. De Brain ziet het herstel zelf en zet de reclame dan weer aan (alleen als hij ze zelf pauzeerde).`,
    });
  } else if (!r) {
    out.push({ id: "roamgem-planner", label: "RoamGem-planner", status: "off", detail: "RoamGem meldt nog geen planner-gezondheid (de nieuwe versie is nog niet live)" });
  } else {
    const failing = r.failed24h > 0 && r.ok24h === 0;
    const status: CheckStatus = failing ? "warn" : "ok";
    const last = r.lastOkAt ? `laatste trip om ${hhmm(r.lastOkAt)}` : "nog geen trip gemeten";
    const fails = r.failed24h ? ` · ${r.failed24h} mislukt in 24 u (${r.failReason ?? "onbekend"}${r.failedPaid24h ? `, ${r.failedPaid24h} via de reclame` : ""})` : "";
    const prevInc = inc?.last ? ` · vorige storing ${hhmm(inc.last.since)}-${hhmm(inc.last.recoveredAt)}` : "";
    out.push({ id: "roamgem-planner", label: "RoamGem-planner", status, detail: `Werkt · ${last}${fails}${prevInc}${at}`, ...(failing ? { fix: "Alle trips van de laatste 24 uur mislukten: kijk de RoamGem-logs na (reden hierboven)." } : {}) });
  }
  const e = i.estimate;
  if (!e) {
    out.push({ id: "anthropic-credit", label: "Anthropic-tegoed", status: "off", detail: "Geen saldo ingesteld: na een bijvulling het saldo zetten (Systemen → Anthropic-tegoed, of POST /api/anthropic/credit)", fix: `Beter nog: zet automatisch bijvullen aan op ${BILLING_URL}.` });
  } else {
    const left = e.daysLeft === null ? "" : ` · ±${e.daysLeft} dagen aan €${e.perDayEur.toFixed(2)}/dag`;
    out.push({
      id: "anthropic-credit", label: "Anthropic-tegoed", status: e.low ? "warn" : "ok",
      detail: `Geschat €${e.remainingEur.toFixed(2)} van €${e.balanceEur.toFixed(2)} over (gezet om ${hhmm(e.setAt)} op ${e.setAt.slice(0, 10)})${left}${e.roamgemCounted ? "" : " · zonder RoamGem"}`,
      ...(e.low ? { fix: `${BILLING_URL} → tegoed bijkopen en automatisch bijvullen aanzetten; daarna het nieuwe saldo zetten.` } : {}),
    });
  }
  return out;
}

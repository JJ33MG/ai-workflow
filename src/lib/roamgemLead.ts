// RoamGem, the second campaign variant (Jarne, 31 Dec: "voorlopig … niet waard ons geld"): €55.52 bought 1,279 visits, 4
// planned trips and 0 sales, because the first campaign asks Meta for page views. This one asks for a planned trip: the
// pixel event Lead (browser pixel + Conversions API, one event id, only after cookie consent). Pure part; the network is in
// src/agents/roamgemLead.ts. Same approved video, text, link, countries, ages and placements; only the goal, the ad's
// name and utm_campaign differ (else its trips cannot be told apart from the old campaign's).
//
// Checked 31 Dec 2026 in search excerpts of Meta's own pages (developers.facebook.com, reference/ad-campaign: objective
// table; reference/ad-campaign-group: spend_cap; reference/ads-pixel/stats) and in Meta's Python SDK on GitHub:
// - OUTCOME_LEADS + OFFSITE_CONVERSIONS + promoted_object { pixel_id, custom_event_type }; LEAD and WEBSITE are valid values.
// - spend_cap must be at least about $100: with less than that left Meta refuses the build, and nothing runs.
// Not confirmed: that WEBSITE goes with this exact combination, and that start_time can move while it lies in the future.
// Either way Meta refuses the call and nothing is switched on.
import { RULES, adSlug } from "./roamgemAds.js";
import {
  APPROVED_TOTAL_EUR, COUNTRIES, type AdVideo, type Fields, type LiveAdset, type LiveVariant, type ManagerSettings, type Mismatch, type VerifyLike,
  adsetFields, budgetGuard, campaignFields, creativeFields,
} from "./roamgemAdsPlan.js";

export const LEAD_SETUP_KEY = "roamgem.ads.lead";
export const LEAD_APPROVAL_KIND = "roamgem_lead_start";
/** The approved video this test runs, and its own ad name (utm_content). */
export const LEAD_SOURCE_AD = "story-split-sorted";
export const LEAD_AD_NAME = "story-split-sorted-lead";
/** Contains the first campaign's name on purpose: the watcher's name filter then counts the spend of both. */
export const leadCampaignName = (campaign: string) => `${campaign}-lead`;
export const leadUrlTags = (campaign: string) => `utm_source={{site_source_name}}&utm_medium=paid&utm_campaign=${adSlug(leadCampaignName(campaign))}&utm_content={{ad.name}}`;

/** The test: 7 days, or €25 with fewer than 3 planned trips; a planned trip above €3 is not worth more money. */
export const LEAD_TEST = { days: 7, stopSpendEur: 25, minTrips: 3, goodCostPerTripEur: 3, maxDailyCents: 800 } as const;
/** Spend of the old campaign that Meta may still book after its pause. */
export const LEAD_RESERVE_CENTS = 500;
/** An approval starts the test only within a day: an old retried task never does. */
export const LEAD_APPROVAL_MAX_AGE_MS = 24 * 3_600_000;
/** Meta's guideline for its learning phase (events per ad set per week). */
export const LEARNING_EVENTS_PER_WEEK = 50;

export interface LeadSetup {
  status: "none" | "building" | "ready" | "starting" | "active" | "paused" | "ended" | "blocked" | "dry_run";
  note?: string;
  updatedAt?: string;
  campaignId?: string;
  adsetId?: string;
  creativeId?: string;
  adId?: string;
  dailyCents?: number;
  capCents?: number;
  /** The approval that started it. */
  approvalId?: string;
  /** The test window, set once: a pause never makes it longer. */
  startsAt?: string;
  endsAt?: string;
  pausedAt?: string;
  /** Meta did not confirm the pause yet: tried again every 5 minutes. */
  pausePending?: { at: string; reason: string };
  verify?: VerifyLike;
  dryRun?: { method: string; path: string; fields: Fields }[];
}

/** It spends, or it might: then the first campaign may not start. */
export const leadRunning = (s: LeadSetup | null | undefined) => Boolean(s && (s.status === "active" || s.status === "starting" || s.pausePending));

/** Lifetime spend from an insights answer, in cents; "none" = Meta says no spend yet; null = not readable. */
export function parseSpendCents(body: unknown): number | "none" | null {
  const data = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return null;
  if (!data.length) return "none";
  let eur = 0;
  for (const r of data) {
    const s = (r as { spend?: unknown } | null)?.spend;
    if (typeof s !== "string" || !/^\d+(\.\d+)?$/.test(s)) return null;
    eur += Number(s);
  }
  return Math.ceil(eur * 100 - 1e-6);
}

/**
 * What one of the two campaigns may spend in its whole life: the approved €168 minus what the other one spent (and a
 * reserve for spend Meta books late). Never above €168 in total or €8 a day, whatever the settings say.
 */
export function sharedBudget(s: ManagerSettings, otherCents: number, ownCents = 0): { ok: true; dailyCents: number; capCents: number } | { ok: false; reason: string } {
  if (![otherCents, ownCents].every((n) => Number.isFinite(n) && n >= 0)) return { ok: false, reason: "uitgegeven bedrag niet leesbaar" };
  const b = budgetGuard(s);
  if (!b.ok) return b;
  const dailyCents = Math.min(b.dailyCents, LEAD_TEST.maxDailyCents);
  const capCents = Math.min(b.capCents, APPROVED_TOTAL_EUR * 100) - otherCents - (otherCents ? LEAD_RESERVE_CENTS : 0);
  if (capCents - ownCents < dailyCents) return { ok: false, reason: `te weinig over van de €${APPROVED_TOTAL_EUR} (samen al €${((otherCents + ownCents) / 100).toFixed(2)} uitgegeven)` };
  return { ok: true, dailyCents, capCents };
}

export const leadCampaignFields = (name: string, dailyCents: number, capCents: number): Fields =>
  ({ ...campaignFields(name, dailyCents, capCents), objective: "OUTCOME_LEADS" });

const unix = (d: Date) => String(Math.floor(d.getTime() / 1000));

/** The ad set, PAUSED and planned a month ahead: only the approved start moves it forward (a second lock on the money). */
export function leadAdsetFields(campaignId: string, s: ManagerSettings, pixelId: string, now: Date): Fields {
  const start = new Date(now.getTime() + 30 * 86_400_000);
  return {
    ...adsetFields(campaignId, s),
    name: leadCampaignName(s.campaign ?? ""),
    optimization_goal: "OFFSITE_CONVERSIONS",
    promoted_object: JSON.stringify({ pixel_id: pixelId, custom_event_type: "LEAD" }),
    ...windowFields(start),
  };
}

const windowEnd = (start: Date) => new Date(start.getTime() + LEAD_TEST.days * 86_400_000);
export const windowFields = (start: Date): Fields => ({ start_time: unix(start), end_time: unix(windowEnd(start)) });

/**
 * The next midnight of the ad account: the old campaign may have spent today, so the new one never shares a day with it
 * (together at most €8 a day). Null when Meta gave no usable time zone.
 */
export function testWindow(now: Date, offsetHours: unknown): { start: Date; end: Date } | null {
  if (typeof offsetHours !== "number" || !Number.isFinite(offsetHours) || Math.abs(offsetHours) > 14) return null;
  const off = offsetHours * 3_600_000, day = 86_400_000;
  const start = new Date((Math.floor((now.getTime() + off) / day) + 1) * day - off);
  return { start, end: windowEnd(start) };
}

export const leadCreativeFields = (v: AdVideo, ids: Parameters<typeof creativeFields>[1], campaign: string): Fields =>
  ({ ...creativeFields(v, ids), ...leadCreativeOver(campaign) });
export const leadCreativeOver = (campaign: string): Fields => ({ name: `${LEAD_AD_NAME}-creative`, url_tags: leadUrlTags(campaign) });

/** What the read-back expects where the two campaigns differ. */
export const leadVariant = (campaign: string): LiveVariant => ({
  adsetName: leadCampaignName(campaign), objective: "OUTCOME_LEADS", optimizationGoal: "OFFSITE_CONVERSIONS", urlTags: leadUrlTags(campaign), event: "LEAD",
});

/** The end of the test must stand at Meta too, so it stops even when the Brain is down. */
export function windowMismatch(setup: LeadSetup, live: LiveAdset, campaignOn: boolean): Mismatch[] {
  if (!setup.endsAt) return [];
  const end = Date.parse(live.end_time ?? "");
  if (end <= Date.parse(setup.endsAt) + 60_000) return [];
  return [{ level: "adset", id: live.id, name: "adset", field: "end_time", expected: setup.endsAt, actual: live.end_time ?? "", pause: campaignOn }];
}

/** The new campaign's own numbers in the watcher's state (part of the totals there). */
export interface LeadNumbers { campaignId: string; spendEur: number; impressions: number; linkClicks: number; ctrPct: number | null; trips: number; costPerTripEur: number | null }

const eur = (x: number) => `€${x.toFixed(2).replace(".", ",")}`;

/** Why the test has to stop now, or null. Trips are RoamGem's own: planned by real visitors, never team or test. */
export function leadStop(setup: LeadSetup, n: LeadNumbers | null | undefined, totalSpendEur: number, now: Date): string | null {
  if (setup.status !== "active") return null;
  const mine = n && n.campaignId === setup.campaignId ? n : null;
  const result = mine ? `${eur(mine.spendEur)}, ${mine.trips} geplande reizen${mine.costPerTripEur !== null ? ` (${eur(mine.costPerTripEur)} per reis)` : ""}` : "nog geen cijfers";
  if (setup.endsAt && now.getTime() >= Date.parse(setup.endsAt)) return `test klaar na ${LEAD_TEST.days} dagen: ${result}`;
  if (totalSpendEur >= APPROVED_TOTAL_EUR) return `het budget van ${eur(APPROVED_TOTAL_EUR)} is op: ${result}`;
  if (!mine) return null;
  if (mine.spendEur >= LEAD_TEST.stopSpendEur && mine.trips < LEAD_TEST.minTrips) return `minder dan ${LEAD_TEST.minTrips} geplande reizen na ${eur(LEAD_TEST.stopSpendEur)}: ${result}`;
  if (mine.spendEur >= RULES.adSpendEur && (mine.ctrPct ?? 0) < RULES.adMinCtrPct) return `link-CTR ${mine.ctrPct ?? 0}% (onder ${RULES.adMinCtrPct}%): ${result}`;
  return null;
}

/** Events Meta received on the pixel in 7 days, per side. The same Lead can be in both: Meta merges them afterwards. */
export interface PixelEvents { at: string; web: Record<string, number>; server: Record<string, number> }

/** One /{pixel}/stats?aggregation=event answer → totals per event; null when it is not readable. */
export function parsePixelStats(body: unknown): Record<string, number> | null {
  const data = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return null;
  const out: Record<string, number> = {};
  for (const b of data) {
    const rows = (b as { data?: unknown } | null)?.data;
    if (!Array.isArray(rows)) return null;
    for (const r of rows as { value?: unknown; event?: unknown; count?: unknown }[]) {
      const name = r?.value ?? r?.event, n = Number(r?.count);
      if (typeof name !== "string" || !name || !Number.isFinite(n)) return null;
      out[name] = (out[name] ?? 0) + n;
    }
  }
  return out;
}

/** All pages of that answer together; half an answer is no answer, and the error says what Meta sent. */
export async function sumPixelPages(get: (after?: string) => Promise<unknown>): Promise<Record<string, number>> {
  const sum: Record<string, number> = {};
  let after: string | undefined;
  for (let i = 0; i < 20; i++) {
    const body = await get(after), n = parsePixelStats(body);
    if (!n) throw new Error(`pixelcijfers niet leesbaar: ${JSON.stringify(body).slice(0, 140)}`);
    for (const [k, v] of Object.entries(n)) sum[k] = (sum[k] ?? 0) + v;
    const paging = (body as { paging?: { cursors?: { after?: string }; next?: string } }).paging;
    if (!paging?.next) return sum;
    const next = paging.cursors?.after ?? new URL(paging.next).searchParams.get("after") ?? undefined;
    if (!next || next === after) throw new Error("pixelcijfers: de volgende pagina is niet te vinden");
    after = next;
  }
  throw new Error("pixelcijfers: te veel pagina's");
}

/** For the approval card and the dashboard: exactly what would run. */
export function leadDetails(v: AdVideo, dailyCents: number, capCents: number): string {
  return [
    `De oude RoamGem-campagne gaat uit en deze gaat aan. Ze vraagt Meta om mensen die een reis plannen in plaats van mensen die tikken.`,
    `Geld: ${eur(dailyCents / 100)} per dag, 7 dagen, dus ongeveer ${eur((dailyCents * LEAD_TEST.days) / 100)}. Harde limiet bij Meta ${eur(capCents / 100)}; samen met wat de oude al uitgaf nooit boven ${eur(APPROVED_TOTAL_EUR)}.`,
    `Start om middernacht na je ja. Stopt vanzelf na 7 dagen, of bij ${eur(LEAD_TEST.stopSpendEur)} met minder dan ${LEAD_TEST.minTrips} geplande reizen.`,
    `Zelfde video, tekst en link als nu (${LEAD_SOURCE_AD}): "${v.primaryText}" → ${v.link}`,
    `Landen: ${COUNTRIES.join(", ")}, 25-65 jaar, Reels en Stories op Instagram en Facebook.`,
  ].join("\n");
}

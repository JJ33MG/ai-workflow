// RoamGem traction test (Jarne, 22 Dec: "ik zou €8 per dag nemen"): the ads watcher's pure part. Meta's numbers per ad
// (spend, impressions, link clicks, CTR, CPC) are joined with RoamGem's own first-party numbers per utm_content
// (/api/stats channels.campaigns30d: trips, sign-ups, purchases), and the stop rules of
// docs/roamgem-reset-en-ads-dec-2026.md are applied:
//   - an ad: off after €15 spent with a link CTR under 0.6 %;
//   - an ad set: off after €40 spent with 0 trips;
//   - the whole test: paused when, on day 10 or later, a trip costs more than €6;
//   - a day's spend above 1.75 × the daily budget (Meta may spend up to 75 % more on a day): an alert.
// The budget (€8 a day, 21 days, €168) lives in the setting `roamgem.ads`; the hard cap is the campaign spending limit
// Jarne sets in Ads Manager. Pausing needs ads_management, which the Brain does not have: until then the watcher only
// tells Jarne which ad to pause (src/agents/roamgemAds.ts).

import type { LeadNumbers, PixelEvents } from "./roamgemLead.js";

export const ADS_SETTINGS_KEY = "roamgem.ads";
export const ADS_STATE_KEY = "roamgem.ads.state";
export const ADS_CAMPAIGN = "roamgem-test-jan";

export interface AdsSettings {
  dailyEur: number;
  days: number;
  /** First day of the test (YYYY-MM-DD, Prague); null = the first day Meta reports spend. */
  start: string | null;
  /** The ad account (act_…); null = found by name ("RoamGem") among the accounts the token sees. */
  adAccountId?: string | null;
  campaign?: string;
  /** 29 Dec: the ads that run now and since when. The trip rules judge only these, so replaced ads never stop a new video. */
  round?: { start: string; ads: string[] };
}
export const DEFAULT_ADS: AdsSettings = { dailyEur: 8, days: 21, start: null, adAccountId: null, campaign: ADS_CAMPAIGN };

export const RULES = {
  adSpendEur: 15,
  adMinCtrPct: 0.6,
  adsetSpendEur: 40,
  testDay: 10,
  maxCostPerTripEur: 6,
  dayOverspend: 1.75,
} as const;

/** The settings with Jarne's defaults; a bad value falls back to the default (never above what he set). */
export function adsSettings(raw: Partial<AdsSettings> | null | undefined): AdsSettings {
  const n = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : d);
  const start = typeof raw?.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.start) ? raw.start : null;
  const acct = typeof raw?.adAccountId === "string" && /^(act_)?\d{5,20}$/.test(raw.adAccountId) ? (raw.adAccountId.startsWith("act_") ? raw.adAccountId : `act_${raw.adAccountId}`) : null;
  return { dailyEur: n(raw?.dailyEur, DEFAULT_ADS.dailyEur), days: Math.round(n(raw?.days, DEFAULT_ADS.days)), start, adAccountId: acct, campaign: typeof raw?.campaign === "string" && raw.campaign.trim() ? raw.campaign.trim() : ADS_CAMPAIGN,
    ...(raw?.round && /^\d{4}-\d{2}-\d{2}$/.test(raw.round.start) && raw.round.ads?.length ? { round: { start: raw.round.start, ads: raw.round.ads } } : {}) };
}
export const totalBudgetEur = (s: AdsSettings) => Math.round(s.dailyEur * s.days * 100) / 100;

/** utm_content as RoamGem stores it (backend/src/utils/attribution.ts `token`): the ad name as a slug. */
export function adSlug(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}

/** One row of Meta's insights (level=ad), as the Graph API returns it (numbers as strings). */
export interface MetaAdRow {
  ad_id?: string;
  ad_name?: string;
  adset_id?: string;
  adset_name?: string;
  campaign_id?: string;
  campaign_name?: string;
  spend?: string;
  impressions?: string;
  inline_link_clicks?: string;
  date_start?: string;
}
export interface MetaDayRow { date_start?: string; spend?: string; inline_link_clicks?: string }

/** One part of the campaign (a placement, a country, an age group). */
export interface SplitLine { key: string; spendEur: number; impressions: number; linkClicks: number; ctrPct: number | null; cpcEur: number | null }
export interface AdsSplit { placement: SplitLine[]; country: SplitLine[]; age: SplitLine[] }
/** Meta's `breakdowns` per part; a click there cannot be joined with a trip on RoamGem (no such id in the link). */
export const SPLITS: Record<keyof AdsSplit, string[]> = { placement: ["publisher_platform", "platform_position"], country: ["country"], age: ["age"] };

export function splitRows(rows: Record<string, string | undefined>[], by: string[]): SplitLine[] {
  const m = new Map<string, { spend: number; impressions: number; clicks: number }>();
  for (const r of rows) {
    const key = by.map((b) => r[b] ?? "?").join(" ");
    const t = m.get(key) ?? { spend: 0, impressions: 0, clicks: 0 };
    t.spend += num(r.spend);
    t.impressions += num(r.impressions);
    t.clicks += num(r.inline_link_clicks);
    m.set(key, t);
  }
  return [...m].filter(([, t]) => t.impressions > 0).sort((a, b) => b[1].spend - a[1].spend).map(([key, t]) => ({
    key, spendEur: round2(t.spend), impressions: t.impressions, linkClicks: t.clicks,
    ctrPct: round2((t.clicks / t.impressions) * 100), cpcEur: t.clicks > 0 ? round2(t.spend / t.clicks) : null,
  }));
}

export interface RoamGemCampaignRow {
  source: string;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  visits: number;
  signups: number;
  trips: number;
  purchases: number;
  revenueCents: number;
}

export interface Results { visits: number; trips: number; signups: number; purchases: number; revenueCents: number }
export interface AdLine extends Results {
  id: string;
  name: string;
  adsetId: string;
  adsetName: string;
  spendEur: number;
  impressions: number;
  linkClicks: number;
  /** Link CTR in percent (link clicks / impressions). */
  ctrPct: number | null;
  cpcEur: number | null;
  costPerTripEur: number | null;
  /** Meta's effective status when known (ACTIVE, PAUSED, ADSET_PAUSED, ...). */
  status: string | null;
}
export interface AdsetLine extends Results {
  id: string;
  name: string;
  spendEur: number;
  linkClicks: number;
  impressions: number;
  costPerTripEur: number | null;
}

const num = (v: unknown) => {
  const x = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(x) ? x : 0;
};
const round2 = (x: number) => Math.round(x * 100) / 100;
const zero = (): Results => ({ visits: 0, trips: 0, signups: 0, purchases: 0, revenueCents: 0 });

/** RoamGem's own numbers for the test campaign per utm_content (all sources: fb, ig, …, summed). */
export function resultsByContent(rows: RoamGemCampaignRow[] | null | undefined, campaign = ADS_CAMPAIGN): Map<string, Results> {
  const out = new Map<string, Results>();
  const want = adSlug(campaign);
  for (const r of rows ?? []) {
    if (!r.campaign || adSlug(r.campaign) !== want) continue;
    const key = adSlug(r.content ?? "") || "(geen)";
    const t = out.get(key) ?? zero();
    t.visits += num(r.visits);
    t.trips += num(r.trips);
    t.signups += num(r.signups);
    t.purchases += num(r.purchases);
    t.revenueCents += num(r.revenueCents);
    out.set(key, t);
  }
  return out;
}

/** Meta's ad rows (one per ad, the whole test period) joined with RoamGem's results. */
export function joinAds(rows: MetaAdRow[], results: Map<string, Results>, statuses: Record<string, string> = {}): { ads: AdLine[]; adsets: AdsetLine[]; unmatched: Results } {
  const byAd = new Map<string, AdLine>();
  for (const r of rows) {
    const id = r.ad_id ?? r.ad_name ?? "?";
    const cur = byAd.get(id) ?? { id, name: r.ad_name ?? id, adsetId: r.adset_id ?? "?", adsetName: r.adset_name ?? r.adset_id ?? "?", spendEur: 0, impressions: 0, linkClicks: 0, ctrPct: null, cpcEur: null, costPerTripEur: null, status: statuses[id] ?? null, ...zero() };
    cur.spendEur += num(r.spend);
    cur.impressions += num(r.impressions);
    cur.linkClicks += num(r.inline_link_clicks);
    byAd.set(id, cur);
  }
  const used = new Set<string>();
  const ads = [...byAd.values()].map((a) => {
    const key = adSlug(a.name);
    const res = results.get(key);
    if (res) used.add(key);
    const r = res ?? zero();
    return {
      ...a,
      ...r,
      spendEur: round2(a.spendEur),
      ctrPct: a.impressions > 0 ? round2((a.linkClicks / a.impressions) * 100) : null,
      cpcEur: a.linkClicks > 0 ? round2(a.spendEur / a.linkClicks) : null,
      costPerTripEur: r.trips > 0 ? round2(a.spendEur / r.trips) : null,
    };
  });
  const sets = new Map<string, AdsetLine>();
  for (const a of ads) {
    const s = sets.get(a.adsetId) ?? { id: a.adsetId, name: a.adsetName, spendEur: 0, linkClicks: 0, impressions: 0, costPerTripEur: null, ...zero() };
    s.spendEur = round2(s.spendEur + a.spendEur);
    s.linkClicks += a.linkClicks;
    s.impressions += a.impressions;
    s.visits += a.visits;
    s.trips += a.trips;
    s.signups += a.signups;
    s.purchases += a.purchases;
    s.revenueCents += a.revenueCents;
    sets.set(a.adsetId, s);
  }
  const adsets = [...sets.values()].map((s) => ({ ...s, costPerTripEur: s.trips > 0 ? round2(s.spendEur / s.trips) : null }));
  const unmatched = zero();
  for (const [k, r] of results) {
    if (used.has(k)) continue;
    unmatched.visits += r.visits;
    unmatched.trips += r.trips;
    unmatched.signups += r.signups;
    unmatched.purchases += r.purchases;
    unmatched.revenueCents += r.revenueCents;
  }
  return { ads: ads.sort((a, b) => b.spendEur - a.spendEur), adsets: adsets.sort((a, b) => b.spendEur - a.spendEur), unmatched };
}

export type RuleId = "ad_ctr" | "adset_no_trips" | "test_cost_per_trip" | "day_overspend" | "budget_spent" | "account";
export interface Finding {
  /** Stable key: one urgent message per key, ever. */
  key: string;
  rule: RuleId;
  /** What Jarne should do, in one plain line. */
  action: string;
  /** Whether money keeps going out until someone acts (then urgent(); otherwise the digest). */
  urgent: boolean;
}

const eur = (x: number) => `€${x.toFixed(2).replace(".", ",")}`;
const isOff = (status: string | null) => Boolean(status && status !== "ACTIVE" && status !== "IN_PROCESS" && status !== "WITH_ISSUES");

/** Day number of the test (1 on the start day), by Prague dates. */
export function testDay(start: string | null, today: string): number | null {
  if (!start) return null;
  const d = Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
  return d >= 1 ? d : null;
}

/** The stop rules, on the numbers of the whole test so far. */
export function evaluateRules(i: { /** Spend of the other campaign (31 Dec), only for the total budget. */ otherSpendEur?: number; ads: AdLine[]; adsets: AdsetLine[]; days: MetaDayRow[]; settings: AdsSettings; day: number | null; campaignOff?: boolean }): Finding[] {
  const out: Finding[] = [];
  // The trip rules on the running round only (29 Dec); the daily and total spend always count every ad.
  const round = i.settings.round;
  const now = round ? i.ads.filter((a) => round.ads.includes(a.name)) : i.ads;
  const day = round && i.day !== null ? i.day - Math.round((Date.parse(round.start) - Date.parse(i.settings.start ?? round.start)) / 86_400_000) : i.day;
  const adsetOff = (id: string) => i.ads.filter((a) => a.adsetId === id).every((a) => isOff(a.status));
  for (const a of i.ads) {
    if (isOff(a.status)) continue;
    if (a.spendEur >= RULES.adSpendEur && (a.ctrPct ?? 0) < RULES.adMinCtrPct) {
      out.push({ key: `ad_ctr:${a.id}`, rule: "ad_ctr", urgent: true, action: `Zet advertentie "${a.name}" uit (set "${a.adsetName}"): ${eur(a.spendEur)} uitgegeven, link-CTR ${a.ctrPct ?? 0}% (onder ${RULES.adMinCtrPct}%). Zet de volgende video erin.` });
    }
  }
  for (const set of i.adsets) {
    if (adsetOff(set.id)) continue;
    const mine = now.filter((a) => a.adsetId === set.id);
    const s = round ? { ...set, spendEur: round2(mine.reduce((n, a) => n + a.spendEur, 0)), trips: mine.reduce((n, a) => n + a.trips, 0) } : set;
    if (s.spendEur >= RULES.adsetSpendEur && s.trips === 0) {
      out.push({ key: `adset_no_trips:${s.id}`, rule: "adset_no_trips", urgent: true, action: `Zet advertentieset "${s.name}" uit: ${eur(s.spendEur)} uitgegeven en 0 trips.` });
    }
  }
  const spend = round2(i.ads.reduce((n, a) => n + a.spendEur, i.otherSpendEur ?? 0));
  const trips = now.reduce((n, a) => n + a.trips, 0);
  const cost = round2(now.reduce((n, a) => n + a.spendEur, 0));
  if (!i.campaignOff && day !== null && day >= RULES.testDay && cost > 0 && (trips === 0 || cost / trips > RULES.maxCostPerTripEur)) {
    out.push({ key: "test_cost_per_trip", rule: "test_cost_per_trip", urgent: true, action: `Pauzeer de hele campagne ${i.settings.campaign}: dag ${day}, ${trips ? `${eur(cost / trips)} per trip` : `${eur(cost)} en 0 trips`} (grens ${eur(RULES.maxCostPerTripEur)}). Eerst de pagina bekijken.` });
  }
  const limit = i.settings.dailyEur * RULES.dayOverspend;
  for (const d of i.days) {
    const s = num(d.spend);
    if (d.date_start && s > limit) {
      out.push({ key: `day_overspend:${d.date_start}`, rule: "day_overspend", urgent: true, action: `Op ${d.date_start} ging ${eur(s)} uit (meer dan ${RULES.dayOverspend}× ${eur(i.settings.dailyEur)}). Kijk het dagbudget en de spending limit (${eur(totalBudgetEur(i.settings))}) na in Ads Manager.` });
    }
  }
  if (spend >= totalBudgetEur(i.settings)) {
    out.push({ key: "budget_spent", rule: "budget_spent", urgent: false, action: `Het testbudget is op (${eur(spend)} van ${eur(totalBudgetEur(i.settings))}); de spending limit stopt de campagne.` });
  }
  return out;
}

export interface AdsState {
  checkedAt: string;
  /** waiting = no pixel or ad account yet; no_access = token cannot read the ad account; ok = numbers read. */
  status: "waiting" | "no_access" | "no_campaign" | "ok";
  waitingFor?: string[];
  note?: string;
  settings: AdsSettings;
  totalBudgetEur: number;
  day: number | null;
  spendEur: number;
  todayEur: number;
  impressions: number;
  linkClicks: number;
  ctrPct: number | null;
  cpcEur: number | null;
  results: Results;
  costPerTripEur: number | null;
  ads: AdLine[];
  adsets: AdsetLine[];
  /** linkClicks: since 22 Dec (older states have only spend). */
  days: { date: string; spendEur: number; linkClicks?: number }[];
  /** 26 Dec: where the spend and the clicks went; the last good reading. */
  split?: AdsSplit;
  /** (27 Dec) The ad account itself at Meta: the ads can be "active" while the account is stopped. */
  account?: { status: number | null; spentEur: number | null; capEur: number | null; detail?: AccountDetail | null };
  /** 31 Dec: the campaign that asks Meta for planned trips; its numbers are part of the totals above. */
  lead?: LeadNumbers;
  /** 31 Dec: the events Meta really received on the pixel in the last 7 days; the last good reading. */
  pixel?: PixelEvents; pixelError?: string;
  findings: Finding[];
  /** Keys already sent with urgent(), so each goes out once. */
  alerted: string[];
  /** Prague date of the last digest line. */
  digestDay?: string | null;
}

/** Meta's account_status values that stop or endanger delivery (Marketing API, AdAccount). 1 = active, 201 = any active. */
const ACCOUNT_STOP: Record<number, string> = {
  2: "Meta heeft het advertentieaccount uitgeschakeld. Vraag een herziening aan via Accountkwaliteit",
  3: "een betaling aan Meta is niet gelukt. Betaal het open bedrag of kijk de kaart na bij Facturering en betalingen",
  7: "Meta controleert het advertentieaccount. Kijk of er een bevestiging gevraagd wordt",
  8: "er staat een betaling aan Meta open. Kijk de kaart na bij Facturering en betalingen",
  9: "een betaling aan Meta is te laat (uitstelperiode). Kijk de kaart na bij Facturering en betalingen",
  100: "het advertentieaccount wordt gesloten",
  101: "het advertentieaccount is gesloten",
};
/** The account as Meta gives it (amounts in cents) → what we keep. A spend_cap of 0 means no cap. */
export function accountOf(a: { account_status?: number; amount_spent?: string; spend_cap?: string } | null | undefined): AdsState["account"] {
  if (!a) return undefined;
  const cents = (v?: string) => { const n = parseFloat(v ?? ""); return Number.isFinite(n) ? round2(n / 100) : null; };
  return { status: a.account_status ?? null, spentEur: cents(a.amount_spent), capEur: cents(a.spend_cap) || null };
}
/** 29 Dec (Jarne: "elke keer staat er dat ik niks moet doen"): which account it is, what it owes and which card it uses. */
export interface AccountDetail { id: string; name: string | null; business: string | null; businessId: string | null; openEur: number | null; card: string | null; reason: number | null; prepaid: boolean | null }
export function accountDetailOf(a: { id?: string; name?: string; balance?: string; disable_reason?: number; is_prepay_account?: boolean; business?: { id?: string; name?: string }; funding_source_details?: { display_string?: string } } | null | undefined): AccountDetail | null {
  if (!a?.id) return null;
  const n = parseFloat(a.balance ?? "");
  return {
    id: a.id.replace(/^act_/, ""), name: a.name ?? null, business: a.business?.name ?? null, businessId: a.business?.id ?? null,
    openEur: Number.isFinite(n) ? round2(n / 100) : null, card: a.funding_source_details?.display_string ?? null,
    reason: a.disable_reason ?? null, prepaid: a.is_prepay_account ?? null,
  };
}
export function accountFinding(a: AdsState["account"]): Finding | null {
  if (!a) return null;
  const why = a.status !== null ? ACCOUNT_STOP[a.status] : undefined;
  if (why) return { key: `account:${a.status}`, rule: "account", urgent: true, action: `De advertenties staan stil: ${why}.` };
  if (a.capEur !== null && a.spentEur !== null && a.spentEur >= a.capEur - 0.5) {
    return { key: "account:cap", rule: "account", urgent: true, action: `De advertenties staan stil: de limiet van het advertentieaccount is bereikt (${eur(a.spentEur)} van ${eur(a.capEur)}).` };
  }
  return null;
}

export function summarize(ads: AdLine[]): Pick<AdsState, "spendEur" | "impressions" | "linkClicks" | "ctrPct" | "cpcEur" | "results" | "costPerTripEur"> {
  const spend = round2(ads.reduce((n, a) => n + a.spendEur, 0));
  const impressions = ads.reduce((n, a) => n + a.impressions, 0);
  const linkClicks = ads.reduce((n, a) => n + a.linkClicks, 0);
  const results = ads.reduce((r, a) => ({ visits: r.visits + a.visits, trips: r.trips + a.trips, signups: r.signups + a.signups, purchases: r.purchases + a.purchases, revenueCents: r.revenueCents + a.revenueCents }), zero());
  return {
    spendEur: spend,
    impressions,
    linkClicks,
    ctrPct: impressions > 0 ? round2((linkClicks / impressions) * 100) : null,
    cpcEur: linkClicks > 0 ? round2(spend / linkClicks) : null,
    results,
    costPerTripEur: results.trips > 0 ? round2(spend / results.trips) : null,
  };
}

/** One digest line for the day. */
export function digestLine(s: AdsState): string {
  if (s.status !== "ok") return `RoamGem-reclame: ${s.status === "waiting" ? `wacht op ${s.waitingFor?.join(" en ") ?? "Jarne"}` : s.note ?? s.status}`;
  const open = s.findings.filter((f) => f.urgent).length;
  return `RoamGem-reclame dag ${s.day ?? "?"}: ${eur(s.spendEur)} van ${eur(s.totalBudgetEur)}, ${s.results.trips} trips${s.costPerTripEur !== null ? ` (${eur(s.costPerTripEur)}/trip)` : ""}, ${s.results.signups} aanmeldingen, ${s.results.purchases} aankopen${s.lead ? `; waarvan test op geplande reizen ${eur(s.lead.spendEur)}, ${s.lead.trips} trips` : ""}${open ? `, ${open} stopregel(s) open` : ""}`;
}

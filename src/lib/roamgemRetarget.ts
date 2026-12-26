// RoamGem retargeting (Jarne, 24 Dec, "doe alles maar ja" on marketing point 4): people who visited roamgem.com in the
// last 14 days but did not plan a trip see an ad again, INSIDE the approved test (campaign roamgem-test-jan, €8 a day,
// spend cap €168: never a new campaign, never a higher budget or cap). The pure part: the audience rule, the second
// ad set's payload with its share of the daily budget, the audience size gate, and the read-back check.
// Network and storage: src/agents/roamgemRetarget.ts.
//
// - Audience: a website custom audience from the RoamGem pixel (dataset): PageView in the last 14 days, MINUS everyone
//   who fired Lead (RoamGem sends Lead when a trip is planned, roadgem frontend/src/lib/pixel.ts) in that window. The
//   pixel only loads after a yes to marketing cookies, so the audience is smaller than the visitor count.
// - Budget: the campaign keeps its campaign budget (CBO, daily_budget 800 on the campaign). Inside it the retargeting
//   ad set gets a daily spend limit of at most €2 (daily_spend_cap 200) and a best-effort minimum of €1
//   (daily_min_spend_target 100); the prospecting ad set gets the rest. The total stays €8 a day and the spend cap
//   €168 covers both ad sets, because they live in the same campaign.
// - Creative: the existing approved ad story-dolomites (its creative is reused as is: no new video or text, rule
//   "Ad videos first"). The ad is named rt-story-dolomites, so RoamGem's utm_content keeps its numbers apart.
// - Delivery: Meta needs about 100 people; below that the ad set stays built and PAUSED and the watcher re-checks.
import { adsetFields, COUNTRIES, DEFAULT_PIXEL_ID, HEADLINE, isOwnLanding, URL_TAGS, type Fields, type LiveAd, type ManagerSettings, type Mismatch } from "./roamgemAdsPlan.js";

export const RETARGET_AUDIENCE_NAME = "roamgem-visitors-14d-no-trip";
export const RETARGET_ADSET_NAME = "roamgem-test-jan-retarget";
/** The approved ad whose creative is reused. */
export const RETARGET_SOURCE_AD = "story-dolomites";
/** Its own name (= utm_content), so its visits and trips are counted apart from the prospecting ad. */
export const RETARGET_AD_NAME = "rt-story-dolomites";
export const RETENTION_DAYS = 14;
/** Meta's minimum to deliver to a custom audience. */
export const MIN_AUDIENCE = 100;
/** The share of the €8: at most €2 a day, best effort at least €1 (cents). */
export const RETARGET_MAX_CENTS = 200;
export const RETARGET_MIN_CENTS = 100;

const json = (v: unknown) => JSON.stringify(v);

/** The audience rule: PageView (any page of the pixel) in 14 days, excluding everyone who fired Lead in 14 days. */
export function audienceRule(pixelId: string) {
  const src = [{ id: pixelId, type: "pixel" }];
  const retention_seconds = RETENTION_DAYS * 86_400;
  return {
    inclusions: { operator: "or", rules: [{ event_sources: src, retention_seconds, filter: { operator: "and", filters: [{ field: "event", operator: "eq", value: "PageView" }] } }] },
    exclusions: { operator: "or", rules: [{ event_sources: src, retention_seconds, filter: { operator: "and", filters: [{ field: "event", operator: "eq", value: "Lead" }] } }] },
  };
}

export function audienceFields(pixelId: string = DEFAULT_PIXEL_ID): Fields {
  return {
    name: RETARGET_AUDIENCE_NAME,
    description: `roamgem.com bezoekers (pixel) van de laatste ${RETENTION_DAYS} dagen zonder geplande trip (Lead)`,
    rule: json(audienceRule(pixelId)),
    // Include the visitors of the last 14 days already in the pixel, not only those from now on.
    prefill: "true",
  };
}

/** The share of the daily budget, never more than a quarter of it (with €8: max €2, min €1). */
export function retargetSplit(dailyCents: number): { ok: true; maxCents: number; minCents: number } | { ok: false; reason: string } {
  const maxCents = Math.min(RETARGET_MAX_CENTS, Math.floor(dailyCents / 4));
  if (maxCents < 100) return { ok: false, reason: `dagbudget ${dailyCents / 100} is te klein voor een retargeting-deel van minstens €1` };
  return { ok: true, maxCents, minCents: Math.min(RETARGET_MIN_CENTS, maxCents) };
}

/** The second ad set: the same placements, countries, ages and EU payer fields as the prospecting set, plus the audience. */
export function retargetAdsetFields(campaignId: string, audienceId: string, s: ManagerSettings, split: { maxCents: number; minCents: number }): Fields {
  const base = adsetFields(campaignId, s);
  const targeting = { ...(JSON.parse(base.targeting) as Record<string, unknown>), custom_audiences: [{ id: audienceId }] };
  return {
    ...base,
    name: RETARGET_ADSET_NAME,
    status: "PAUSED",
    targeting: json(targeting),
    // CBO: the budget stays on the campaign; these are the ad set's spend limits inside it (cents).
    daily_spend_cap: String(split.maxCents),
    daily_min_spend_target: String(split.minCents),
  };
}

export interface AudienceSize {
  lower: number | null;
  upper: number | null;
  /** Meta's delivery_status code (200 ready, 300 too small, ...). */
  code: number | null;
  text: string;
  ready: boolean;
}

/** Meta's audience read (approximate_count_lower_bound/upper_bound, delivery_status, operation_status) as a size and a yes/no. */
export function audienceSize(raw: Record<string, unknown> | null | undefined): AudienceSize {
  const n = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);
  const bound = (v: unknown) => (Number.isFinite(n(v)) && n(v) >= 0 ? n(v) : null);
  const status = (v: unknown) => (v && typeof v === "object" ? (v as { code?: unknown; description?: unknown }) : {});
  const ds = status(raw?.delivery_status);
  const os = status(raw?.operation_status);
  const code = Number.isFinite(n(ds.code)) ? n(ds.code) : null;
  const lower = bound(raw?.approximate_count_lower_bound);
  const upper = bound(raw?.approximate_count_upper_bound);
  const opCode = Number.isFinite(n(os.code)) ? n(os.code) : null;
  // Still filling (operation_status other than 200 "normal") or Meta says too small (300): not yet.
  const filling = opCode !== null && opCode !== 200;
  const big = lower !== null ? lower >= MIN_AUDIENCE : code === 200;
  const ready = !filling && code !== 300 && (code === null || code === 200) && big;
  const text = [typeof ds.description === "string" ? ds.description : "", filling && typeof os.description === "string" ? os.description : ""].filter(Boolean).join("; ").slice(0, 200);
  return { lower, upper, code, text, ready };
}

/** The size in words for the dashboard and the log. */
export function sizeWords(s: Pick<AudienceSize, "lower" | "upper"> | null | undefined): string {
  if (!s || (s.lower === null && s.upper === null)) return "grootte nog onbekend";
  if (s.lower !== null && s.upper !== null && s.upper !== s.lower) return `${s.lower.toLocaleString("nl-BE")}-${s.upper.toLocaleString("nl-BE")} mensen`;
  return `${(s.lower ?? s.upper)!.toLocaleString("nl-BE")} mensen`;
}

// ---------------------------------------------------------------------------------------------------------------------
// Read-back (rule "Ad videos first"): the retargeting ad set and its ad, against what was built.

export interface LiveRetargetAdset {
  id: string;
  status?: string;
  optimization_goal?: string;
  targeting?: unknown;
  dsa_beneficiary?: string;
  dsa_payor?: string;
  daily_spend_cap?: string | number | null;
  daily_min_spend_target?: string | number | null;
  daily_budget?: string | number | null;
}

export interface ExpectedRetarget {
  /** ACTIVE once switched on; PAUSED while the audience is too small. */
  status: "ACTIVE" | "PAUSED";
  audienceId: string;
  maxCents: number;
  dsaBeneficiary: string;
  dsaPayor: string;
  pixelId: string;
  /** The source ad's approved text and link (story-dolomites). */
  primaryText: string;
  link: string;
  /** What a stop rule paused stays paused. */
  pausedIds: string[];
}

const obj = (v: unknown): Record<string, unknown> => {
  if (typeof v === "string") {
    try { return obj(JSON.parse(v)); } catch { return {}; }
  }
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
};
const arr = (v: unknown): unknown[] => {
  if (typeof v === "string") {
    try { return arr(JSON.parse(v)); } catch { return []; }
  }
  return Array.isArray(v) ? v : [];
};
const str = (v: unknown) => (v === undefined || v === null ? "" : typeof v === "string" ? v : JSON.stringify(v)).slice(0, 300);
const num = (v: unknown) => (v === undefined || v === null || v === "" ? null : Number(v));
const sameSet = (a: unknown, b: readonly string[]) => {
  const x = arr(a).map(String).sort();
  const y = [...b].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

/**
 * Pure: every difference between the live retargeting ad set + ad and what was built. `pause` = it can spend wrongly now
 * (the campaign is on and the object is ACTIVE); the manager then pauses only the retargeting ad set or ad, never the
 * prospecting part.
 */
export function compareRetarget(e: ExpectedRetarget, live: { campaignOn: boolean; adset: LiveRetargetAdset | null; ads: LiveAd[] }): Mismatch[] {
  const out: Mismatch[] = [];
  const add = (level: Mismatch["level"], id: string | null, name: string, field: string, exp: unknown, act: unknown, pause: boolean) =>
    out.push({ level, id, name, field, expected: str(exp), actual: str(act), pause });
  const s = live.adset;
  const n = RETARGET_ADSET_NAME;
  if (!s) {
    add("adset", null, n, "ontbreekt", "de retargeting-set", "niet gevonden in Meta", false);
    return out;
  }
  const setOn = live.campaignOn && s.status === "ACTIVE";
  const ruledOff = e.pausedIds.includes(s.id);
  if (ruledOff && s.status === "ACTIVE") add("adset", s.id, n, "status", "PAUSED", s.status, live.campaignOn);
  else if (!ruledOff && e.status === "ACTIVE" && s.status !== "ACTIVE") add("adset", s.id, n, "status", "ACTIVE", s.status, false);
  else if (e.status === "PAUSED" && s.status === "ACTIVE") add("adset", s.id, n, "status", "PAUSED (doelgroep te klein)", s.status, live.campaignOn);
  if (s.optimization_goal !== "LANDING_PAGE_VIEWS") add("adset", s.id, n, "optimization_goal", "LANDING_PAGE_VIEWS", s.optimization_goal, setOn);
  // Budget split: the set has its own daily limit of at most its share; never a budget of its own (that would add to the €8).
  const cap = num(s.daily_spend_cap);
  if (cap === null || !(cap > 0) || cap > e.maxCents) add("adset", s.id, n, "daily_spend_cap", `≤ ${e.maxCents}`, s.daily_spend_cap, setOn);
  const min = num(s.daily_min_spend_target);
  if (min !== null && min > e.maxCents) add("adset", s.id, n, "daily_min_spend_target", `≤ ${e.maxCents}`, s.daily_min_spend_target, setOn);
  const own = num(s.daily_budget);
  if (own !== null && own > 0) add("adset", s.id, n, "daily_budget", "geen (budget op de campagne)", s.daily_budget, setOn);
  const t = obj(s.targeting);
  const countries = obj(t.geo_locations).countries;
  if (!sameSet(countries, COUNTRIES)) add("adset", s.id, n, "countries", COUNTRIES.join(","), arr(countries).join(","), setOn);
  if (num(t.age_min) !== 25) add("adset", s.id, n, "age_min", 25, t.age_min, setOn);
  if (num(t.age_max) !== 65) add("adset", s.id, n, "age_max", 65, t.age_max, setOn);
  const want: [string, readonly string[]][] = [["publisher_platforms", ["instagram", "facebook"]], ["instagram_positions", ["reels", "story"]], ["facebook_positions", ["facebook_reels", "story"]]];
  for (const [k, v] of want) if (!sameSet(t[k], v)) add("adset", s.id, n, k, v.join(","), arr(t[k]).join(","), setOn);
  const auds = arr(t.custom_audiences).map((a) => String(obj(a).id ?? a));
  if (!(auds.length === 1 && auds[0] === e.audienceId)) add("adset", s.id, n, "custom_audiences", e.audienceId, auds.join(","), setOn);
  if (s.dsa_beneficiary !== e.dsaBeneficiary) add("adset", s.id, n, "dsa_beneficiary", e.dsaBeneficiary, s.dsa_beneficiary, setOn);
  if (s.dsa_payor !== e.dsaPayor) add("adset", s.id, n, "dsa_payor", e.dsaPayor, s.dsa_payor, setOn);

  const a = live.ads.find((x) => x.name === RETARGET_AD_NAME);
  if (!a) add("ad", null, RETARGET_AD_NAME, "ontbreekt", "de retargeting-advertentie", "niet gevonden in Meta", false);
  else {
    const on = setOn && a.status === "ACTIVE";
    if (e.pausedIds.includes(a.id) && a.status === "ACTIVE") add("ad", a.id, a.name, "status", "PAUSED", a.status, setOn);
    if (a.effective_status === "DISAPPROVED" || a.effective_status === "WITH_ISSUES") add("ad", a.id, a.name, "review", "goedgekeurd door Meta", a.effective_status, false);
    const vd = obj(obj(a.creative?.object_story_spec).video_data);
    const cta = obj(vd.call_to_action);
    if (String(vd.message ?? "").trim() !== e.primaryText) add("ad", a.id, a.name, "message", e.primaryText, vd.message, on);
    if (vd.title !== HEADLINE) add("ad", a.id, a.name, "title", HEADLINE, vd.title, on);
    if (cta.type !== "LEARN_MORE") add("ad", a.id, a.name, "call_to_action", "LEARN_MORE", cta.type, on);
    // Our own landing (planner or trip page, 24 Dec) is reported, never paused: the source ad may have moved to its trip first.
    if (obj(cta.value).link !== e.link) add("ad", a.id, a.name, "link", e.link, obj(cta.value).link, on && !isOwnLanding(obj(cta.value).link));
    if (a.creative?.url_tags !== URL_TAGS) add("ad", a.id, a.name, "url_tags", URL_TAGS, a.creative?.url_tags, on);
    const pixel = arr(a.tracking_specs).some((x) => arr(obj(x).fb_pixel).map(String).includes(e.pixelId));
    if (!pixel) add("ad", a.id, a.name, "pixel", e.pixelId, arr(a.tracking_specs).length ? "andere pixel" : "geen", on);
  }
  // Only the one approved creative may run in this set.
  for (const x of live.ads) if (x.name !== RETARGET_AD_NAME && x.status === "ACTIVE") add("ad", x.id, x.name, "niet goedgekeurd", "uit", x.status, setOn);
  return out;
}

/** What the build should do with the set now: switch on, keep paused (too small, or the campaign/a rule is off). */
export function retargetDecision(i: { size: AudienceSize; campaignActive: boolean; ruledOff: boolean }): { on: boolean; status: "active" | "waiting_size" | "paused"; why: string } {
  if (i.ruledOff) return { on: false, status: "paused", why: "door een stopregel of controle uitgezet; blijft uit" };
  if (!i.size.ready) return { on: false, status: "waiting_size", why: `doelgroep nog te klein volgens Meta (Meta noemt nooit minder dan 1.000 mensen, ook als het er veel minder zijn); klaar en gepauzeerd, de watcher kijkt opnieuw` };
  if (!i.campaignActive) return { on: false, status: "paused", why: "de campagne staat op pauze; gaat mee aan bij de volgende start" };
  return { on: true, status: "active", why: `doelgroep ${sizeWords(i.size)}` };
}

// RoamGem traction test, the ads MANAGER's pure part (Jarne, 22 Dec: "dit 1 keer instellen en daarna doet de Brain het";
// budget "€8 per dag", 21 days, €168, already approved, so starting it needs no approval card). It builds the exact
// Marketing API payloads for the one campaign, its ad set and one ad per RoamGem mix video, guards the budget (never
// above what Jarne approved, never raised), and turns the watcher's stop-rule findings into pause actions.
// Network and storage live in src/agents/roamgemAdsManager.ts; the numbers and rules in src/lib/roamgemAds.ts.
//
// Marketing API notes (checked 22 Dec 2026 against Meta's reference, see docs/roamgem-reset-en-ads-dec-2026.md §6):
// - campaign: objective OUTCOME_TRAFFIC, special_ad_categories [], daily_budget + spend_cap in the account's minor
//   unit (cents for EUR). With the budget on the campaign, no is_adset_budget_sharing_enabled is needed (v24+ only
//   requires it when the budget sits on the ad sets).
// - ad set: optimization_goal LANDING_PAGE_VIEWS, billing_event IMPRESSIONS, destination_type WEBSITE; EU targeting
//   needs dsa_beneficiary and dsa_payor (Meta's spelling) or the ads are not delivered.
// - creative: object_story_spec.video_data with instagram_user_id (instagram_actor_id is deprecated since v22),
//   a thumbnail (image_url), CTA LEARN_MORE with the link; url_tags on the creative carries the UTM.
// - the pixel (dataset) is attached per ad with tracking_specs (offsite_conversion + fb_pixel).
import { adSlug, type AdsSettings, type Finding, type AdLine, type AdsetLine, totalBudgetEur } from "./roamgemAds.js";

export const ADS_SETUP_KEY = "roamgem.ads.setup";
/** What Jarne approved on 22 Dec ("€8 per dag", 21 days). A larger total needs a new value from him (`approvedTotalEur`). */
export const APPROVED_TOTAL_EUR = 168;
/** The RoamGem dataset (Meta Pixel) in the business portfolio "roamgem". */
export const DEFAULT_PIXEL_ID = "919801391193736";
export const LANDING_URL = "https://roamgem.com/plan";
export const HEADLINE = "Plan your road trip free";
export const URL_TAGS = "utm_source={{site_source_name}}&utm_medium=paid&utm_campaign=roamgem-test-jan&utm_content={{ad.name}}";
export const ADSET_NAME = "roamgem-test-jan-reels";
export const COUNTRIES = ["NL", "BE", "DE", "AT", "GB"] as const;

/** The 5 mix videos (21 Dec, version B without voice for Instagram/Facebook) and their ad names (utm_content). */
export const AD_VIDEOS = [
  { name: "rg39-hallstatt", libraryNo: 39 },
  { name: "rg40-garda", libraryNo: 40 },
  { name: "rg41-croatia", libraryNo: 41 },
  { name: "rg42-braies", libraryNo: 42 },
  { name: "rg43-cinque", libraryNo: 43 },
] as const;

export interface AdVideo { name: string; videoUrl: string; primaryText: string; title: string; link: string }
interface LibraryLike { title: string; business?: string; social?: { videoUrl: string; caption: string } }

/**
 * The route of an ad's video (Jarne, 23 Dec: "puntje 1 moet je aanpassen"; 56 clicks / ~80 real visits gave only 2 trips
 * on the empty planner): the ad lands on RoamGem's planner with this route filled in. RoamGem reads it with planFromQuery
 * (roadgem frontend/src/lib/tripPlan.ts): to required, days 1-30, vehicle one of VEHICLES, strings up to 120 characters.
 */
export interface AdPlan { from: string; to: string; days: number; vehicle?: string; tripId?: string }
export type ValidPlan = { from: string; to: string; days: number; vehicle: string; tripId?: string };
export const VEHICLES = ["car", "ev", "campervan", "caravan", "rental_car", "rental_campervan"] as const;
/** The ready trip shown in the ad's video (24 Dec): RoamGem trip ids are cuids. */
const TRIP_ID = /^c[a-z0-9]{20,30}$/;
export const TRIP_URL = "https://roamgem.com/trips/";

/** A plan RoamGem's planner accepts as-is, trimmed, vehicle filled in ("car"); a tripId only as a cuid; anything else null. */
export function validPlan(p: unknown): ValidPlan | null {
  if (!p || typeof p !== "object" || Array.isArray(p)) return null;
  const o = p as Record<string, unknown>;
  if (typeof o.to !== "string" || (o.from !== undefined && typeof o.from !== "string")) return null;
  const to = o.to.trim();
  const from = typeof o.from === "string" ? o.from.trim() : "";
  if (!to || to.length > 120 || from.length > 120) return null;
  const days = o.days;
  if (typeof days !== "number" || !Number.isInteger(days) || days < 1 || days > 30) return null;
  const vehicle = o.vehicle === undefined || o.vehicle === null || o.vehicle === "" ? "car" : o.vehicle;
  if (typeof vehicle !== "string" || !(VEHICLES as readonly string[]).includes(vehicle)) return null;
  if (o.tripId !== undefined && (typeof o.tripId !== "string" || !TRIP_ID.test(o.tripId))) return null;
  return { from, to, days, vehicle, ...(typeof o.tripId === "string" ? { tripId: o.tripId } : {}) };
}

/**
 * The ad's landing link. 24 Dec (Jarne, "doe alles maar ja": 6.4% CTR but ~1% of the visits planned a trip, because a
 * phone visitor still pressed plan and waited 15-60 s): with the video's trip id, the READY trip with from_ad = the ad's
 * name (RoamGem shows "This is the trip from the video" + "Plan your own version"); else the planner with the video's
 * route, or the plain planner without (or with an invalid) plan. The UTM stays in url_tags (Meta appends it).
 */
export function adLandingUrl(plan?: AdPlan | null, adName?: string): string {
  const p = validPlan(plan);
  if (!p) return LANDING_URL;
  if (p.tripId) return `${TRIP_URL}${p.tripId}${adName && adSlug(adName) === adName ? `?from_ad=${adName}` : ""}`;
  const q = new URLSearchParams();
  if (p.from) q.set("from", p.from);
  q.set("to", p.to);
  q.set("days", String(p.days));
  q.set("vehicle", p.vehicle);
  return `${LANDING_URL}?${q}`;
}

/** Still lands on our planner (the plain one or one with a route): a link mismatch that never needs a pause. */
export const isPlannerLink = (link: unknown) => typeof link === "string" && (link === LANDING_URL || link.startsWith(`${LANDING_URL}?`));
/** Our own landing: the planner, or one of our trip pages (24 Dec). A mismatch between them is fixed by ads_links, never paused. */
export const isOwnLanding = (link: unknown) =>
  isPlannerLink(link) || (typeof link === "string" && /^https:\/\/roamgem\.com\/trips\/c[a-z0-9]{20,30}(\?[^#\s]*)?$/.test(link));

/** The ad per mix video from the library ("RoamGem 39: …" … "RoamGem 43: …", their social = version B). */
/** A video Jarne approved for the ads (setting roamgem.ads.videos; 22 Dec: the story videos replace the mix videos). */
export interface ChosenAdVideo { name: string; videoUrl: string; primaryText: string; plan?: AdPlan }

export function pickAdVideos(library: LibraryLike[], chosen: ChosenAdVideo[] = []): { videos: AdVideo[]; missing: string[] } {
  const videos: AdVideo[] = [];
  const missing: string[] = [];
  if (chosen.length) {
    for (const c of chosen) {
      const ok = adSlug(c.name) === c.name && /^https:\/\//.test(c.videoUrl) && c.primaryText.trim().length > 0;
      if (ok) videos.push({ name: c.name, videoUrl: c.videoUrl, primaryText: c.primaryText.trim().slice(0, 500), title: c.name, link: adLandingUrl(c.plan, c.name) });
      else missing.push(c.name);
    }
    return { videos, missing };
  }
  for (const v of AD_VIDEOS) {
    const hit = library.find((k) => new RegExp(`^RoamGem ${v.libraryNo}(\\D|$)`).test(k.title.trim()) && k.social?.videoUrl);
    const first = hit?.social?.caption.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
    if (!hit || !first) {
      missing.push(`RoamGem ${v.libraryNo}`);
      continue;
    }
    videos.push({ name: v.name, videoUrl: hit.social!.videoUrl, primaryText: first.slice(0, 500), title: hit.title, link: LANDING_URL });
  }
  return { videos, missing };
}

/** POST /api/roamgem/ads/videos: the chosen videos as stored (a plan only when valid; an invalid one refuses the list). */
export function parseChosenVideos(list: unknown[]): { ok: true; videos: ChosenAdVideo[] } | { ok: false; error: string } {
  const out: ChosenAdVideo[] = [];
  const bad: string[] = [];
  for (const raw of list) {
    const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const base = { name: String(v.name ?? ""), videoUrl: String(v.videoUrl ?? ""), primaryText: String(v.primaryText ?? "") };
    const { videos } = pickAdVideos([], [base]);
    if (!videos.length) { bad.push(`${base.name} (naam als slug, https-link, tekst)`); continue; }
    const { name, videoUrl, primaryText } = videos[0];
    if (v.plan === undefined || v.plan === null) { out.push({ name, videoUrl, primaryText }); continue; }
    const plan = validPlan(v.plan);
    if (!plan) { bad.push(`${base.name} (plan: to verplicht, days 1-30, vehicle ${VEHICLES.join("|")}, tripId een RoamGem-trip-id)`); continue; }
    out.push({ name, videoUrl, primaryText, plan });
  }
  return bad.length ? { ok: false, error: `ongeldig: ${bad.join(", ")}` } : { ok: true, videos: out };
}

export interface ManagerSettings extends AdsSettings {
  pixelId?: string;
  dsaBeneficiary?: string;
  dsaPayor?: string;
  /** The ad videos Jarne approved; empty = the mix videos RoamGem 39-43. */
  videos?: ChosenAdVideo[];
  /** Only Jarne raises this (a new budget); never set by the Brain. */
  approvedTotalEur?: number;
}

/** The money the campaign may spend, in cents; refused when the setting's total is above what Jarne approved. */
export function budgetGuard(s: ManagerSettings): { ok: true; dailyCents: number; capCents: number } | { ok: false; reason: string } {
  const approved = typeof s.approvedTotalEur === "number" && s.approvedTotalEur > 0 ? s.approvedTotalEur : APPROVED_TOTAL_EUR;
  const total = totalBudgetEur(s);
  if (total > approved + 1e-9) return { ok: false, reason: `budget €${total} (€${s.dailyEur} × ${s.days} dagen) is meer dan Jarne goedkeurde (€${approved}); eerst een nieuw bedrag van Jarne` };
  const dailyCents = Math.round(s.dailyEur * 100);
  const capCents = Math.round(total * 100);
  if (dailyCents < 100) return { ok: false, reason: "dagbudget onder €1" };
  return { ok: true, dailyCents, capCents };
}

/** Graph form fields: nested values as JSON, as the Marketing API expects them in a POST body. */
export type Fields = Record<string, string>;
const json = (v: unknown) => JSON.stringify(v);

export function campaignFields(name: string, dailyCents: number, capCents: number): Fields {
  return {
    name,
    objective: "OUTCOME_TRAFFIC",
    status: "PAUSED",
    special_ad_categories: json([]),
    buying_type: "AUCTION",
    bid_strategy: "LOWEST_COST_WITHOUT_CAP",
    daily_budget: String(dailyCents),
    spend_cap: String(capCents),
  };
}

export function adsetFields(campaignId: string, s: ManagerSettings): Fields {
  return {
    name: ADSET_NAME,
    campaign_id: campaignId,
    status: "PAUSED",
    optimization_goal: "LANDING_PAGE_VIEWS",
    billing_event: "IMPRESSIONS",
    destination_type: "WEBSITE",
    targeting: json({
      geo_locations: { countries: [...COUNTRIES] },
      age_min: 25,
      age_max: 65,
      publisher_platforms: ["instagram", "facebook"],
      instagram_positions: ["reels", "story"],
      facebook_positions: ["facebook_reels", "story"],
      device_platforms: ["mobile"],
      // Keep Jarne's age range as a hard limit (Advantage+ audience would treat it as a suggestion).
      targeting_automation: { advantage_audience: 0 },
    }),
    dsa_beneficiary: s.dsaBeneficiary?.trim() || "RoamGem",
    dsa_payor: s.dsaPayor?.trim() || "Mignon",
  };
}

export function creativeFields(v: AdVideo, ids: { videoId: string; imageUrl: string; pageId: string; instagramId: string | null }): Fields {
  return {
    name: `${v.name}-creative`,
    object_story_spec: json({
      page_id: ids.pageId,
      ...(ids.instagramId ? { instagram_user_id: ids.instagramId } : {}),
      video_data: {
        video_id: ids.videoId,
        image_url: ids.imageUrl,
        message: v.primaryText,
        title: HEADLINE,
        call_to_action: { type: "LEARN_MORE", value: { link: v.link } },
      },
    }),
    url_tags: URL_TAGS,
  };
}

export function adFields(name: string, adsetId: string, creativeId: string, pixelId: string): Fields {
  return {
    name,
    adset_id: adsetId,
    creative: json({ creative_id: creativeId }),
    status: "PAUSED",
    tracking_specs: json([{ "action.type": ["offsite_conversion"], fb_pixel: [pixelId] }]),
  };
}

/** Never raise: only lower an existing campaign's cap or daily budget to ours (or set a missing cap). */
export function capFix(existing: { spend_cap?: string | number | null; daily_budget?: string | number | null }, dailyCents: number, capCents: number): Fields | null {
  const n = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));
  const cap = n(existing.spend_cap);
  const daily = n(existing.daily_budget);
  const out: Fields = {};
  if (cap === null || cap === 0 || cap > capCents) out.spend_cap = String(capCents);
  if (daily !== null && daily > dailyCents) out.daily_budget = String(dailyCents);
  return Object.keys(out).length ? out : null;
}

export interface PauseAction { level: "ad" | "adset" | "campaign"; id: string; key: string; reason: string }

/** The watcher's findings as pause actions the manager carries out itself (a day overspend stays an alert: the cap holds). */
export function pauseActions(findings: Finding[], ads: AdLine[], adsets: AdsetLine[], campaignId: string | null): PauseAction[] {
  const out: PauseAction[] = [];
  for (const f of findings) {
    const [, id] = f.key.split(":");
    if (f.rule === "ad_ctr" && ads.some((a) => a.id === id)) out.push({ level: "ad", id, key: f.key, reason: f.action });
    else if (f.rule === "adset_no_trips" && adsets.some((s) => s.id === id)) out.push({ level: "adset", id, key: f.key, reason: f.action });
    else if ((f.rule === "test_cost_per_trip" || f.rule === "budget_spent") && campaignId) out.push({ level: "campaign", id: campaignId, key: f.key, reason: f.action });
  }
  return out;
}

/** utm_content as RoamGem stores it equals the ad name: the ad names must already be slugs. */
export const adNamesAreSlugs = () => AD_VIDEOS.every((v) => adSlug(v.name) === v.name);

// ---------------------------------------------------------------------------------------------------------------------
// Reading the live campaign back (rule "Ad videos first", Jarne 22 Dec: "dat het nu geplaatst wordt op Instagram,
// Facebook, in Reels en Stories, dan moet jij voor zorgen"): after every start and once a day the manager GETs the live
// campaign, ad set and ads from Meta and compares them with what Jarne approved. compareLive is pure: an empty list
// means all good. `pause` says whether something could spend wrongly right now (the object, and its campaign, is ACTIVE
// in Meta); a mismatch on something already off is only reported. Meta's own review (PENDING_REVIEW) is no mismatch;
// a rejection (DISAPPROVED, WITH_ISSUES) is reported with Meta's feedback (nothing runs, so nothing to pause).

/** Where a campaign variant differs from the first one (31 Dec: lib/roamgemLead.ts asks for a planned trip). */
export interface LiveVariant { adsetName: string; objective: string; optimizationGoal: string; urlTags: string; /** The pixel event it optimises for. */ event?: string }
const TRAFFIC: LiveVariant = { adsetName: ADSET_NAME, objective: "OUTCOME_TRAFFIC", optimizationGoal: "LANDING_PAGE_VIEWS", urlTags: URL_TAGS };

/** What Jarne approved, as the read-back expects it. */
export interface ExpectedLive {
  variant?: LiveVariant;
  status: "ACTIVE" | "PAUSED";
  dailyCents: number;
  capCents: number;
  pixelId: string;
  dsaBeneficiary: string;
  dsaPayor: string;
  /** Each ad with its own landing link (23 Dec: the planner with its video's route). */
  ads: { name: string; primaryText: string; link: string }[];
  /** Ads/ad sets a stop rule (or an earlier check) paused: they must stay off. */
  pausedIds: string[];
}

export function expectedLive(input: {
  settings: ManagerSettings;
  videos: { name: string; primaryText: string; link?: string }[];
  setup: { status?: string; paused?: { level: string; id: string }[] } | null;
}): ExpectedLive {
  const s = input.settings;
  const b = budgetGuard(s);
  return {
    status: input.setup?.status === "active" ? "ACTIVE" : "PAUSED",
    dailyCents: b.ok ? b.dailyCents : Math.round(s.dailyEur * 100),
    capCents: b.ok ? b.capCents : APPROVED_TOTAL_EUR * 100,
    pixelId: s.pixelId?.trim() || DEFAULT_PIXEL_ID,
    dsaBeneficiary: s.dsaBeneficiary?.trim() || "RoamGem",
    dsaPayor: s.dsaPayor?.trim() || "Mignon",
    ads: input.videos.map((v) => ({ name: v.name, primaryText: v.primaryText.trim().slice(0, 500), link: v.link ?? LANDING_URL })),
    pausedIds: (input.setup?.paused ?? []).filter((p) => p.level !== "campaign").map((p) => p.id),
  };
}

export interface LiveCampaign { id: string; status?: string; effective_status?: string; objective?: string; daily_budget?: string | number | null; spend_cap?: string | number | null }
export interface LiveAdset { id: string; status?: string; effective_status?: string; optimization_goal?: string; targeting?: unknown; dsa_beneficiary?: string; dsa_payor?: string; promoted_object?: unknown; end_time?: string }
export interface LiveAd {
  id: string;
  name: string;
  status?: string;
  effective_status?: string;
  issues_info?: unknown;
  ad_review_feedback?: unknown;
  creative?: { object_story_spec?: unknown; url_tags?: string };
  tracking_specs?: unknown;
}
export interface LiveTree { campaign: LiveCampaign | null; adset: LiveAdset | null; ads: LiveAd[] }

export interface Mismatch {
  level: "campaign" | "adset" | "ad";
  id: string | null;
  name: string;
  field: string;
  expected: string;
  actual: string;
  /** True when it can spend wrongly now: pause the ad (ad level) or the campaign (campaign/ad set level). */
  pause: boolean;
}

/** The result of a read-back (agents/roamgemAdsManager.ts VerifyResult), as stored. */
export interface VerifyLike { at: string; ok: boolean; mismatches: Mismatch[]; review: ReviewLine[]; paused?: string[]; note?: string }

export interface ReviewLine { id: string; name: string; effectiveStatus: string; notes: string[] }

/** Graph returns nested fields as objects; the form we POST stores them as JSON strings. Read both. */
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
const sameSet = (a: unknown, b: readonly string[]) => {
  const x = arr(a).map(String).sort();
  const y = [...b].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};
const num = (v: unknown) => (v === undefined || v === null || v === "" ? null : Number(v));
const REJECTED = new Set(["DISAPPROVED", "WITH_ISSUES"]);

export function compareLive(expected: ExpectedLive, live: LiveTree): Mismatch[] {
  const out: Mismatch[] = [];
  const want = expected.variant ?? TRAFFIC;
  const c = live.campaign;
  const campaignOn = c?.status === "ACTIVE";
  const add = (level: Mismatch["level"], id: string | null, name: string, field: string, exp: unknown, act: unknown, pause: boolean) =>
    out.push({ level, id, name, field, expected: str(exp), actual: str(act), pause });

  if (!c) add("campaign", null, "campagne", "ontbreekt", "de campagne", "niet gevonden in Meta", false);
  else {
    if (c.status !== expected.status) add("campaign", c.id, "campagne", "status", expected.status, c.status, false);
    if (c.objective !== want.objective) add("campaign", c.id, "campagne", "objective", want.objective, c.objective, campaignOn);
    // Lower than approved is fine (Jarne may lower it); higher, missing or zero is not.
    const daily = num(c.daily_budget);
    if (daily === null || !(daily > 0) || daily > expected.dailyCents) add("campaign", c.id, "campagne", "daily_budget", `≤ ${expected.dailyCents}`, c.daily_budget, campaignOn);
    const cap = num(c.spend_cap);
    if (cap === null || !(cap > 0) || cap > expected.capCents) add("campaign", c.id, "campagne", "spend_cap", `≤ ${expected.capCents}`, c.spend_cap, campaignOn);
  }

  const s = live.adset;
  if (!s) add("adset", null, want.adsetName, "ontbreekt", "de advertentieset", "niet gevonden in Meta", false);
  else {
    const n = want.adsetName;
    const ruledOff = expected.pausedIds.includes(s.id);
    if (ruledOff && s.status === "ACTIVE") add("adset", s.id, n, "status", "PAUSED", s.status, campaignOn);
    else if (!ruledOff && expected.status === "ACTIVE" && s.status !== "ACTIVE") add("adset", s.id, n, "status", "ACTIVE", s.status, false);
    if (s.optimization_goal !== want.optimizationGoal) add("adset", s.id, n, "optimization_goal", want.optimizationGoal, s.optimization_goal, campaignOn);
    const po = obj(s.promoted_object);
    if (want.event && (String(po.pixel_id) !== expected.pixelId || po.custom_event_type !== want.event)) add("adset", s.id, n, "promoted_object", `${want.event} op pixel ${expected.pixelId}`, s.promoted_object, campaignOn);
    const t = obj(s.targeting);
    const countries = obj(t.geo_locations).countries;
    if (!sameSet(countries, COUNTRIES)) add("adset", s.id, n, "countries", COUNTRIES.join(","), arr(countries).join(","), campaignOn);
    if (num(t.age_min) !== 25) add("adset", s.id, n, "age_min", 25, t.age_min, campaignOn);
    if (num(t.age_max) !== 65) add("adset", s.id, n, "age_max", 65, t.age_max, campaignOn);
    const places: [string, readonly string[]][] = [["publisher_platforms", ["instagram", "facebook"]], ["instagram_positions", ["reels", "story"]], ["facebook_positions", ["facebook_reels", "story"]]];
    for (const [k, v] of places) if (!sameSet(t[k], v)) add("adset", s.id, n, k, v.join(","), arr(t[k]).join(","), campaignOn);
    if (s.dsa_beneficiary !== expected.dsaBeneficiary) add("adset", s.id, n, "dsa_beneficiary", expected.dsaBeneficiary, s.dsa_beneficiary, campaignOn);
    if (s.dsa_payor !== expected.dsaPayor) add("adset", s.id, n, "dsa_payor", expected.dsaPayor, s.dsa_payor, campaignOn);
  }

  const known = new Set(expected.ads.map((a) => a.name));
  for (const e of expected.ads) {
    const a = live.ads.find((x) => x.name === e.name);
    if (!a) {
      add("ad", null, e.name, "ontbreekt", "de advertentie", "niet gevonden in Meta", false);
      continue;
    }
    const on = campaignOn && a.status === "ACTIVE";
    const ruledOff = expected.pausedIds.includes(a.id);
    if (ruledOff && a.status === "ACTIVE") add("ad", a.id, a.name, "status", "PAUSED", a.status, campaignOn);
    else if (!ruledOff && expected.status === "ACTIVE" && a.status !== "ACTIVE") add("ad", a.id, a.name, "status", "ACTIVE", a.status, false);
    if (a.effective_status && REJECTED.has(a.effective_status)) add("ad", a.id, a.name, "review", "goedgekeurd door Meta", a.effective_status, false);
    const spec = obj(a.creative?.object_story_spec);
    const vd = obj(spec.video_data);
    const cta = obj(vd.call_to_action);
    if (String(vd.message ?? "").trim() !== e.primaryText) add("ad", a.id, a.name, "message", e.primaryText, vd.message, on);
    if (vd.title !== HEADLINE) add("ad", a.id, a.name, "title", HEADLINE, vd.title, on);
    if (cta.type !== "LEARN_MORE") add("ad", a.id, a.name, "call_to_action", "LEARN_MORE", cta.type, on);
    // 23 Dec: each ad has its own link. A planner link that is not (yet) the new one still lands on our planner: reported,
    // fixed by the link update (updateAdLinks), never paused; any other link can spend wrongly and pauses the ad.
    const link = obj(cta.value).link;
    if (link !== e.link) add("ad", a.id, a.name, "link", e.link, link, on && !isOwnLanding(link));
    if (a.creative?.url_tags !== want.urlTags) add("ad", a.id, a.name, "url_tags", want.urlTags, a.creative?.url_tags, on);
    const pixel = arr(a.tracking_specs).some((t) => arr(obj(t).fb_pixel).map(String).includes(expected.pixelId));
    if (!pixel) add("ad", a.id, a.name, "pixel", expected.pixelId, arr(a.tracking_specs).length ? "andere pixel" : "geen", on);
  }
  // An ad Jarne did not approve (an old mix ad, a copy) must not run.
  for (const a of live.ads) {
    if (!known.has(a.name) && a.status === "ACTIVE") add("ad", a.id, a.name, "niet goedgekeurd", "uit", a.status, campaignOn);
  }
  return out;
}

/** Meta's review per ad: effective_status plus its feedback and issues, as short lines. */
export function reviewOf(live: LiveTree): ReviewLine[] {
  return live.ads.map((a) => {
    const notes: string[] = [];
    const fb = obj(a.ad_review_feedback);
    for (const [k, v] of Object.entries(obj(fb.global))) notes.push(`${k}: ${str(v)}`);
    for (const [place, rules] of Object.entries(obj(fb.placement_specific))) for (const [k, v] of Object.entries(obj(rules))) notes.push(`${place}: ${k}: ${str(v)}`);
    for (const i of arr(a.issues_info)) {
      const o = obj(i);
      const t = [o.error_summary, o.error_message].filter((x) => typeof x === "string" && x).join(": ");
      if (t) notes.push(t);
    }
    return { id: a.id, name: a.name, effectiveStatus: a.effective_status ?? "", notes: notes.map((n) => n.slice(0, 300)).slice(0, 6) };
  });
}

/** 24 Dec: put plans (route + ready trip) onto the approved videos by name; text and video stay as Jarne approved them. */
export function mergeAdPlans(videos: ChosenAdVideo[], plans: Record<string, unknown>): { ok: true; videos: ChosenAdVideo[]; unknown: string[] } | { ok: false; error: string } {
  const names = new Set(videos.map((v) => v.name));
  const bad: string[] = [];
  const out = videos.map((v) => {
    if (!(v.name in plans)) return v;
    const plan = validPlan(plans[v.name]);
    if (!plan) { bad.push(v.name); return v; }
    return { ...v, plan };
  });
  if (bad.length) return { ok: false, error: `ongeldig plan: ${bad.join(", ")}` };
  return { ok: true, videos: out, unknown: Object.keys(plans).filter((k) => !names.has(k)) };
}

/**
 * 24 Dec (Jarne, "Ja, dat is goed. Doe maar.", on RoamGem 48-50 for the running campaign): add approved videos AFTER the
 * stored ones, which stay exactly as they are (no need to send their texts again). Every new entry is checked like
 * POST /api/roamgem/ads/videos (parseChosenVideos); a name already stored or twice in the request refuses the whole list.
 */
export function appendChosenVideos(existing: ChosenAdVideo[], list: unknown[]): { ok: true; videos: ChosenAdVideo[]; added: ChosenAdVideo[] } | { ok: false; error: string } {
  if (!list.length) return { ok: false, error: "videos: minstens één video" };
  const parsed = parseChosenVideos(list);
  if (!parsed.ok) return parsed;
  const have = new Set(existing.map((v) => v.name));
  const seen = new Set<string>();
  const dup: string[] = [];
  for (const v of parsed.videos) {
    if (have.has(v.name) || seen.has(v.name)) dup.push(v.name);
    seen.add(v.name);
  }
  if (dup.length) return { ok: false, error: `bestaat al: ${[...new Set(dup)].join(", ")} (gebruik /api/roamgem/ads/plans of /videos om een bestaande te wijzigen)` };
  return { ok: true, videos: [...existing, ...parsed.videos], added: parsed.videos };
}

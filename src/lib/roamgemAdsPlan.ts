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

export interface AdVideo { name: string; videoUrl: string; primaryText: string; title: string }
interface LibraryLike { title: string; business?: string; social?: { videoUrl: string; caption: string } }

/** The ad per mix video from the library ("RoamGem 39: …" … "RoamGem 43: …", their social = version B). */
/** A video Jarne approved for the ads (setting roamgem.ads.videos; 22 Dec: the story videos replace the mix videos). */
export interface ChosenAdVideo { name: string; videoUrl: string; primaryText: string }

export function pickAdVideos(library: LibraryLike[], chosen: ChosenAdVideo[] = []): { videos: AdVideo[]; missing: string[] } {
  const videos: AdVideo[] = [];
  const missing: string[] = [];
  if (chosen.length) {
    for (const c of chosen) {
      const ok = adSlug(c.name) === c.name && /^https:\/\//.test(c.videoUrl) && c.primaryText.trim().length > 0;
      if (ok) videos.push({ name: c.name, videoUrl: c.videoUrl, primaryText: c.primaryText.trim().slice(0, 500), title: c.name });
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
    videos.push({ name: v.name, videoUrl: hit.social!.videoUrl, primaryText: first.slice(0, 500), title: hit.title });
  }
  return { videos, missing };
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
        call_to_action: { type: "LEARN_MORE", value: { link: LANDING_URL } },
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

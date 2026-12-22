// "Wat live gaat" (Jarne, 22 Dec: "je moet mij wel eerst de video's tonen die je gaat uploaden"): the exact ads the
// manager would build, read from the SAME payload builders it sends to Meta (creativeFields, adsetFields, budgetGuard),
// so the preview can never show a number or text that differs from what runs. Pure; GET /api/roamgem/ads adds it.
import { adsSettings } from "./roamgemAds.js";
import {
  type ChosenAdVideo, type ManagerSettings, adsetFields, budgetGuard, creativeFields, pickAdVideos,
} from "./roamgemAdsPlan.js";

export interface PreviewAd { name: string; videoUrl: string; primaryText: string; headline: string; button: string; link: string }
export interface AdsPreview {
  /** chosen = the videos Jarne approved (setting roamgem.ads.videos); library = the mix videos RoamGem 39-43. */
  source: "chosen" | "library";
  ads: PreviewAd[];
  missing: string[];
  campaign: {
    name: string;
    countries: string[];
    ageMin: number;
    ageMax: number;
    placements: string[];
    dailyEur: number;
    days: number;
    capEur: number;
    /** false: the manager would refuse this budget (above what Jarne approved). */
    ok: boolean;
    blocked: string | null;
  };
  /** The running ads are not the chosen ones (names differ). */
  changed: boolean;
  /** Show the preview: the test is not running, or the chosen videos changed. */
  show: boolean;
}

const BUTTON: Record<string, string> = { LEARN_MORE: "Learn more", SIGN_UP: "Sign up", SHOP_NOW: "Shop now" };
const PLACEMENT: Record<string, string> = { reels: "Reels", story: "Stories", facebook_reels: "Reels" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type LibraryLike = Parameters<typeof pickAdVideos>[0];

export function buildAdsPreview(i: {
  settings: Partial<ManagerSettings> | null | undefined;
  library: LibraryLike;
  setup: { status?: string; ads?: Record<string, string> } | null | undefined;
}): AdsPreview {
  const raw = i.settings ?? {};
  // The same shape the manager reads (agents/roamgemAdsManager.ts managerSettings).
  const settings: ManagerSettings = { ...raw, ...adsSettings(raw), videos: Array.isArray(raw.videos) ? (raw.videos as ChosenAdVideo[]) : [] };
  const { videos, missing } = pickAdVideos(i.library ?? [], settings.videos ?? []);
  const ph = { videoId: "-", imageUrl: "-", pageId: "-", instagramId: null };
  const ads = videos.map((v) => {
    const spec = JSON.parse(creativeFields(v, ph).object_story_spec) as { video_data: { message: string; title: string; call_to_action: { type: string; value: { link: string } } } };
    const d = spec.video_data;
    return { name: v.name, videoUrl: v.videoUrl, primaryText: d.message, headline: d.title, button: BUTTON[d.call_to_action.type] ?? d.call_to_action.type, link: d.call_to_action.value.link };
  });
  const t = JSON.parse(adsetFields("-", settings).targeting) as {
    geo_locations: { countries: string[] }; age_min: number; age_max: number;
    publisher_platforms: string[]; instagram_positions?: string[]; facebook_positions?: string[];
  };
  const placements: string[] = [];
  for (const platform of t.publisher_platforms) {
    const positions = (platform === "instagram" ? t.instagram_positions : platform === "facebook" ? t.facebook_positions : []) ?? [];
    for (const p of positions) placements.push(`${cap(platform)} ${PLACEMENT[p] ?? p}`);
  }
  const guard = budgetGuard(settings);
  const campaign = {
    name: settings.campaign ?? "roamgem-test-jan",
    countries: t.geo_locations.countries,
    ageMin: t.age_min,
    ageMax: t.age_max,
    placements,
    dailyEur: settings.dailyEur,
    days: settings.days,
    capEur: guard.ok ? guard.capCents / 100 : Math.round(settings.dailyEur * settings.days * 100) / 100,
    ok: guard.ok,
    blocked: guard.ok ? null : guard.reason,
  };
  const runningNames = Object.keys(i.setup?.ads ?? {}).sort();
  const wanted = ads.map((a) => a.name).sort();
  const running = i.setup?.status === "active" || i.setup?.status === "building";
  const changed = runningNames.length > 0 && runningNames.join("|") !== wanted.join("|");
  return { source: settings.videos?.length ? "chosen" : "library", ads, missing, campaign, changed, show: !running || changed };
}

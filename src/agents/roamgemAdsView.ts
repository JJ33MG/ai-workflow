// What the dashboard shows of the RoamGem ads test (22 Dec): the watcher's numbers, the manager's setup and the preview
// of the ads that will run ("Wat live gaat", lib/roamgemAdsPreview.ts). Read-only; used by GET /api/roamgem/ads and
// /api/dashboard (routify.ads), so both always show the same.
import { getSetting } from "../db.js";
import { videoLibrary } from "../lib/videoPosts.js";
import { ADS_SETTINGS_KEY } from "../lib/roamgemAds.js";
import type { ManagerSettings } from "../lib/roamgemAdsPlan.js";
import { buildAdsPreview } from "../lib/roamgemAdsPreview.js";
import { adsView } from "./roamgemAds.js";
import { adsSetupView } from "./roamgemAdsManager.js";
import { leadSetupView } from "./roamgemLead.js";

export async function adsFullView(now = new Date()) {
  const [state, setup, settings, library, leadSetup] = await Promise.all([adsView(now), adsSetupView(), getSetting<Partial<ManagerSettings>>(ADS_SETTINGS_KEY), videoLibrary(), leadSetupView()]);
  return { ...state, setup, leadSetup, preview: buildAdsPreview({ settings, library, setup }) };
}

// What may go online without Jarne's Approve once the second agent (lib/videoCheck.ts) passed it (Jarne, 12 Dec, his
// checklist). Per business and platform; editable on the dashboard (Video's, "Zelf plaatsen") and via /api/autonomy.
// Everything not listed here keeps his Approve on Telegram. Spending above the limit always does (new platforms no
// longer since 22 Dec, rule "Autonomy widened").
import { isActiveBusiness } from "../businesses.js";
import { getSetting, setSetting } from "../db.js";

export const AUTONOMY_KEY = "autonomy";
export type Autonomy = Record<string, Record<string, boolean>>;

/** The rows the dashboard shows: each business with the platforms the Brain posts to itself. */
export const AUTONOMY_ROWS: { business: string; label: string; platforms: string[]; startsOff?: boolean }[] = [
  { business: "black-box-files", label: "History's Bad Endings", platforms: ["youtube"] },
  { business: "whatif", label: "What If", platforms: ["youtube"] },
  { business: "the-sticks", label: "The Sticks", platforms: ["youtube"] },
  { business: "routify", label: "RoamGem", platforms: ["youtube", "instagram", "facebook"] },
  { business: "etsy-pod", label: "All You Can Wish", platforms: ["instagram", "facebook"] },
  // 30 Dec: clipping stopped and this Instagram account is PlotFlight's now; off, and publishInstagramClip refuses.
  { business: "clipping", label: "clipzss (gestopt)", platforms: ["instagram"], startsOff: true },
  // 30 Dec: off until the channel carries PlotFlight's name and pictures and the old clips are private; then switched on once.
  { business: "plotflight", label: "PlotFlight", platforms: ["youtube", "instagram"], startsOff: true },
];

/** Jarne's decision of 12 Dec: every row above may go on its own (a new channel starts off until it is ready). */
export const DEFAULT_AUTONOMY: Autonomy = Object.fromEntries(AUTONOMY_ROWS.map((r) => [r.business, Object.fromEntries(r.platforms.map((p) => [p, !r.startsOff]))]));

/** RoamGem is called "roadgem" in older records. */
export const normBusiness = (b: string) => (b === "roadgem" ? "routify" : b);

export async function autonomy(): Promise<Autonomy> {
  const saved = (await getSetting<Autonomy>(AUTONOMY_KEY)) ?? {};
  const out: Autonomy = {};
  for (const r of AUTONOMY_ROWS) out[r.business] = Object.fromEntries(r.platforms.map((p) => [p, saved[r.business]?.[p] ?? DEFAULT_AUTONOMY[r.business][p]]));
  return out;
}

/** True when a checked video of this business may go to this platform without Jarne's Approve. Never for a business he stopped or parked (15 Dec). */
export async function isAuto(business: string, platform: string, all?: Autonomy): Promise<boolean> {
  if (!isActiveBusiness(normBusiness(business))) return false;  // ids here are the video channels (routify, the-sticks …); only etsy-pod is in businesses.ts and stopped
  return Boolean((all ?? (await autonomy()))[normBusiness(business)]?.[platform]);
}

export async function setAutonomy(business: string, platform: string, on: boolean): Promise<Autonomy> {
  const row = AUTONOMY_ROWS.find((r) => r.business === normBusiness(business));
  if (!row || !row.platforms.includes(platform)) throw new Error(`Onbekend: ${business} op ${platform}. Kan wel: ${AUTONOMY_ROWS.map((r) => `${r.business} (${r.platforms.join(", ")})`).join("; ")}`);
  const saved = (await getSetting<Autonomy>(AUTONOMY_KEY)) ?? {};
  saved[row.business] = { ...(saved[row.business] ?? {}), [platform]: on };
  await setSetting(AUTONOMY_KEY, saved);
  return autonomy();
}

// Which business a cost was spent for (13 Dec): a company-wide agent (marketing, ceo, scout) that works for one
// business passes it, so "Kosten vs. opbrengst" counts it there instead of under "algemeen".
// The video library, autonomy and production scripts use a few older names; they map to the ids in businesses.ts.
import { BUSINESSES } from "../businesses.js";

const ALIASES: Record<string, string> = {
  "the-sticks": "cartoon-content",
  routify: "roadgem",
  roamgem: "roadgem",
  etsy: "etsy-pod",
  copytrade: "copy-trade",
};

/** The business id for a name, or null when there is none or it is unknown (never a guess). */
export function costBusinessId(name: string | null | undefined): string | null {
  const key = String(name ?? "").trim().toLowerCase();
  if (!key) return null;
  const id = ALIASES[key] ?? key;
  return BUSINESSES.some((b) => b.id === id) ? id : null;
}

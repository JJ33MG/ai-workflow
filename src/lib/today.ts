// "Vandaag" (Jarne, 16 Dec: the dashboard became an archive, not a cockpit). The few numbers the start page needs that
// /api/dashboard does not carry yet: Crash Explainer's mails, replies and orders, the Datawinkel's users and runs, and
// YouTube views of the last 7 days per channel. Read-only and cheap (counts and settings); the client builds the lines.
// Also: which business a lesson or decision belongs to, so pages can fold away those of stopped or parked businesses.
import path from "node:path";
import { BUSINESSES } from "../businesses.js";
import { db, getSetting } from "../db.js";
import { apifyStoreOverview } from "./apifyStore.js";
import { STATS_KEY } from "./youtubeStats.js";

const DAY = 86_400_000;

/** A business id from a tag: its own id, or the first part of it ("etsy" for etsy-pod). */
function businessOfTag(tag: string): string | null {
  const t = tag.toLowerCase();
  return BUSINESSES.find((b) => b.id === t)?.id ?? BUSINESSES.find((b) => b.id.split("-")[0] === t && t.length > 3)?.id ?? null;
}

/** The business a shared-brain note belongs to: its agent's, else a tag that names a business. Null = company-wide. */
export function knowledgeBusiness(k: { agentId: string; tags: string[] }, agentBusiness: Map<string, string | null>): string | null {
  return agentBusiness.get(k.agentId) ?? k.tags.map(businessOfTag).find(Boolean) ?? null;
}

/** The business of a decision: the payload's business when it is one, else its agent's. */
export function approvalBusiness(a: { agentId: string; payload: unknown }, agentBusiness: Map<string, string | null>): string | null {
  const p = a.payload as { business?: unknown } | null;
  if (typeof p?.business === "string") return BUSINESSES.some((b) => b.id === p.business) ? p.business : null;
  return agentBusiness.get(a.agentId) ?? null;
}

type ApifyLike = { actors: { status: string; live: { isPublic?: boolean; users30d: number | null; totalRuns: number | null } | null }[] };
type YtStats = { at?: string | null; channels?: { business: string | null; title: string; error?: string; fetchError?: string; fetchErrorAt?: string; list?: { week?: number | null }[] }[] };

export async function todayFigures(now = new Date(), { apify = (): Promise<ApifyLike> => apifyStoreOverview(path.resolve(".")) } = {}) {
  const errors: string[] = [];
  const since7d = new Date(now.getTime() - 7 * DAY);
  const [sent7d, sentTotal, replies, orders, paidOrders] = await Promise.all([
    db.crashEmail.count({ where: { sentAt: { gte: since7d, lte: now } } }),
    db.crashEmail.count({ where: { sentAt: { not: null } } }),
    db.crashLead.count({ where: { status: "replied" } }),
    db.crashOrder.count({ where: { status: { not: "cancelled" } } }),
    db.crashOrder.count({ where: { status: { not: "cancelled" }, paidAt: { not: null } } }),
  ]);

  let datawinkel: { live: number; actors: number; users30d: number; runs: number } | null = null;
  try {
    const v = await apify();
    datawinkel = {
      live: v.actors.filter((a) => a.status === "live").length,
      actors: v.actors.length,
      users30d: v.actors.reduce((n, a) => n + (a.live?.users30d ?? 0), 0),
      runs: v.actors.reduce((n, a) => n + (a.live?.totalRuns ?? 0), 0),
    };
  } catch (err) {
    errors.push(`Datawinkel: ${(err as Error).message}`);
  }

  const yt = (await getSetting<YtStats>(STATS_KEY)) ?? {};
  const channels = (yt.channels ?? []).map((c) => {
    const weeks = (c.list ?? []).map((v) => v.week).filter((w): w is number => typeof w === "number");
    return { business: c.business ?? null, title: c.title, week: c.error ? null : weeks.reduce((n, w) => n + w, 0), error: c.error ?? null };
  });

  // 23 Dec: a channel that kept its last good numbers after a failed fetch (agents/youtubeUpload.ts statsTask) is said plainly.
  const failed = (yt.channels ?? []).filter((c) => c.fetchErrorAt).sort((a, b) => String(b.fetchErrorAt).localeCompare(String(a.fetchErrorAt)))[0];
  return { at: now, crash: { sent7d, sentTotal, replies, orders, paidOrders }, datawinkel,
    youtube: { at: yt.at ?? null, channels, ...(failed ? { fetchErrorAt: failed.fetchErrorAt, fetchError: `${failed.title}: ${failed.fetchError ?? ""}` } : {}) }, errors };
}

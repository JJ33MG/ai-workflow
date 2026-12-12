// How an approval looks on Telegram (Jarne, 12 Dec: short and visual). The media itself first (the video, the post's
// photo, the products, or else a picture card with everything on it), then at most three short lines: what it is,
// where it goes, when. The full text stays on the dashboard (Beslissingen) behind the "Meer" button.
import { db } from "../db.js";
import { config } from "../config.js";
import { formatEur, toEurCents } from "./money.js";
import { saveCard } from "./approvalCard.js";
import type { Media, Photo } from "./telegram.js";
import * as etsy from "../integrations/etsy.js";

export interface ApprovalRow {
  id: string;
  kind: string;
  title: string;
  details: string;
  amountCents?: number | null;
  currency?: string | null;
  payload?: unknown;
}

/** A photo per listing (Printify's mockup or the listing's main photo on Etsy), with its title and price. */
async function listingPhotos(ids: string[]): Promise<Photo[]> {
  const rows = await db.listing.findMany({ where: { id: { in: ids.slice(0, 20) } }, select: { title: true, priceCents: true, imageUrl: true, etsyListingId: true } });
  const out: Photo[] = [];
  for (const r of rows) {
    const url = r.imageUrl ?? (r.etsyListingId ? await etsy.getLargeImageUrl(r.etsyListingId).catch(() => null) : null);
    if (url) out.push({ url, caption: `${r.title.slice(0, 60)}${r.priceCents ? ` · €${(r.priceCents / 100).toFixed(2)}` : ""}` });
  }
  return out;
}

/** The photos an approval carries itself: payload.photos = [{ url, caption }]. */
export function photosOf(payload: Record<string, unknown> | undefined): Photo[] {
  const raw = Array.isArray(payload?.photos) ? (payload!.photos as { url?: unknown; caption?: unknown }[]) : [];
  return raw.filter((p) => typeof p?.url === "string" && p.url).map((p) => ({ url: String(p.url), ...(typeof p.caption === "string" ? { caption: p.caption } : {}) }));
}

const payloadOf = (a: ApprovalRow) => (a.payload ?? {}) as Record<string, unknown>;

export const amountText = (a: ApprovalRow) =>
  a.amountCents != null && a.currency ? formatEur(toEurCents(a.amountCents, a.currency)) : "";

/** True when the approval has its own photo or video (no picture card needed). */
export function hasOwnMedia(a: ApprovalRow): boolean {
  const p = payloadOf(a);
  return Boolean(p.photoUrl || p.videoUrl || photosOf(p).length || (Array.isArray(p.listingIds) && p.listingIds.length));
}

/**
 * Everything Jarne must see to decide, in order: the approval's own photos (or one per listing), the post's photo, the
 * video with its sound, and a picture card when there is nothing else to look at or a before/after is asked for.
 */
export async function approvalMedia(a: ApprovalRow): Promise<Media[]> {
  const p = payloadOf(a);
  const out: Media[] = [];
  const listingIds = Array.isArray(p.listingIds) ? (p.listingIds as string[]) : [];
  const photos = photosOf(p);
  if (photos.length) out.push(...photos.map((x) => ({ type: "photo" as const, ...x })));
  else if (listingIds.length) out.push(...(await listingPhotos(listingIds).catch(() => [])).map((x) => ({ type: "photo" as const, ...x })));
  if (typeof p.photoUrl === "string" && p.photoUrl) out.push({ type: "photo", url: p.photoUrl });
  if (typeof p.videoUrl === "string" && p.videoUrl) out.push({ type: "video", url: p.videoUrl });
  if (!hasOwnMedia(a) || p.card === true) {
    const card = await saveCard({ title: a.title, details: a.details, amount: amountText(a) || undefined }).catch(() => null);
    if (card) out.push({ type: "photo", url: card });
  }
  return out;
}

const PLATFORM: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", pinterest: "Pinterest", etsy: "Etsy" };
const KIND_WHERE: Record<string, string> = {
  etsy_publish: "Etsy", printful_order_confirm: "Printful-bestelling", printify_photo_order: "Printify", collection_seo: "Etsy",
  copytrade_live: "Copy-trade (echt geld)", youtube_upload: "YouTube",
};

const cut = (s: string, n: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

const prague = (iso: string) => new Date(iso).toLocaleString("nl-BE", { timeZone: config.timezone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** What it is, where it goes, when: three short lines, no ids, no long captions. */
export function approvalLines(a: ApprovalRow): { what: string; where: string; when: string } {
  const p = payloadOf(a);
  // Titles are often "Where: what" ("YouTube · whatif: What if…", "Post op Facebook en Instagram: …").
  const m = /^(.{3,48}?):\s+(.+)$/.exec(a.title);
  const platforms = Array.isArray(p.platforms) ? (p.platforms as unknown[]).map((x) => PLATFORM[String(x)] ?? String(x)) : [];
  const where = platforms.length ? platforms.join(" + ") : m ? m[1].replace(/^Post op /i, "") : KIND_WHERE[a.kind] ?? a.kind.replace(/_/g, " ");
  const what = cut((m ? m[2] : a.title).replace(/\s*#shorts?\b/gi, ""), 70);
  const reasons = Array.isArray(p.checkReasons) ? (p.checkReasons as unknown[]).map(String) : [];
  const amount = amountText(a);
  const at = typeof p.plannedAt === "string" ? p.plannedAt : typeof p.at === "string" && /^\d{4}-/.test(p.at) ? p.at : null;
  const whenParts = [at ? prague(at) : "na jouw akkoord", amount && `kost ${amount}`, reasons[0] && `⚠️ ${cut(reasons[0].replace(/\s*\(.*\)$/, ""), 40)}`].filter(Boolean);
  return { what, where: cut(where, 50), when: whenParts.join(" · ") };
}

/** The caption under one approval's media: at most three short lines. */
export function approvalCaption(a: ApprovalRow): string {
  const l = approvalLines(a);
  return [`🟡 ${l.what}`, `📍 ${l.where}`, `🕒 ${l.when}`].join("\n");
}

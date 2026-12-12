import { db } from "../db.js";
import { formatEur, toEurCents } from "./money.js";
import { approvalButtons, notify, notifyPhotos, notifyVideo, type Photo } from "./telegram.js";
import { saveCard } from "./approvalCard.js";
import * as etsy from "../integrations/etsy.js";

const STATUS_NL: Record<string, string> = {
  approved: "goedgekeurd",
  rejected: "afgewezen",
  executed: "uitgevoerd",
  failed: "mislukt",
};

export type ApprovalExecutor = (payload: Record<string, unknown>) => Promise<string>;

const executors = new Map<string, ApprovalExecutor>();

/** Agents register what should happen when Jarne approves a given kind. */
export function registerApprovalExecutor(kind: string, fn: ApprovalExecutor) {
  executors.set(kind, fn);
}

/** A photo per listing (Printify's mockup or the listing's main photo on Etsy), with its title and price. */
async function listingPhotos(ids: string[]): Promise<Photo[]> {
  const rows = await db.listing.findMany({ where: { id: { in: ids.slice(0, 20) } }, select: { title: true, priceCents: true, imageUrl: true, etsyListingId: true } });
  const out: Photo[] = [];
  for (const r of rows) {
    const url = r.imageUrl ?? (r.etsyListingId ? await etsy.getLargeImageUrl(r.etsyListingId).catch(() => null) : null);
    if (url) out.push({ url, caption: `${r.title}${r.priceCents ? ` · €${(r.priceCents / 100).toFixed(2)}` : ""}` });
  }
  return out;
}

/** The photos an approval carries itself: payload.photos = [{ url, caption }]. */
function photosOf(payload: Record<string, unknown> | undefined): Photo[] {
  const raw = Array.isArray(payload?.photos) ? (payload!.photos as { url?: unknown; caption?: unknown }[]) : [];
  return raw.filter((p) => typeof p?.url === "string" && p.url).map((p) => ({ url: String(p.url), ...(typeof p.caption === "string" ? { caption: p.caption } : {}) }));
}

export async function requestApproval(input: {
  agentId: string;
  kind: string;
  title: string;
  details: string;
  amountCents?: number;
  currency?: string;
  payload?: Record<string, unknown>;
  /** 12 Dec: not shown on Telegram yet. The autopost check (lib/autopost.ts) decides it, or shows it to Jarne with its reasons. */
  quiet?: boolean;
}) {
  const { quiet, ...data } = input;
  const approval = await db.approval.create({
    data: { ...data, payload: (data.payload ?? {}) as object },
  });
  if (!quiet) await announce({ ...data, id: approval.id });
  return approval;
}


/** Shows an approval on Telegram: what it is about (photo, video or a picture card), then the question and the buttons. */
export async function announce(a: { id: string; kind: string; title: string; details: string; amountCents?: number | null; currency?: string | null; payload?: unknown }) {
  const input = { ...a, payload: (a.payload ?? {}) as Record<string, unknown> };
  const approval = a;
  const amount =
    input.amountCents != null && input.currency
      ? ` (${formatEur(toEurCents(input.amountCents, input.currency))})`
      : "";
  // Jarne, 27 Nov: an approval about listings first shows the products themselves, then the buttons.
  const listingIds = Array.isArray(input.payload?.listingIds) ? (input.payload!.listingIds as string[]) : [];
  // Its own photos (e.g. the lifestyle and the flat mockup of each product) replace the one photo per listing.
  const photos = photosOf(input.payload);
  if (photos.length) await notifyPhotos(photos).catch(() => undefined);
  else if (listingIds.length) await notifyPhotos(await listingPhotos(listingIds)).catch(() => undefined);
  // A post to approve shows the photo exactly as it would go out.
  const photoUrl = typeof input.payload?.photoUrl === "string" ? input.payload.photoUrl : null;
  if (photoUrl) await notifyPhotos([{ url: photoUrl, caption: input.title.slice(0, 200) }]).catch(() => undefined);
  // A video to approve: the video itself, with its sound, exactly as it would go out.
  const videoUrl = typeof input.payload?.videoUrl === "string" ? input.payload.videoUrl : null;
  if (videoUrl) await notifyVideo(videoUrl, input.title.slice(0, 200)).catch(() => undefined);
  // Jarne, 30 Nov: everything to approve must be visible on Telegram. Without its own photo or video: a picture card.
  // A before/after (payload.card) is drawn as a card too, next to the photos of the products it changes.
  if ((!listingIds.length && !photos.length && !photoUrl && !videoUrl) || input.payload.card === true) {
    const card = await saveCard({ title: input.title, details: input.details, amount: amount.replace(/^ \((.*)\)$/, "$1") || undefined }).catch(() => null);
    if (card) await notifyPhotos([{ url: card, caption: input.title.slice(0, 200) }]).catch(() => undefined);
  }
  await notify(`🟡 Jouw akkoord nodig${amount}: ${input.title}\n${input.details}`, approvalButtons(approval.id, input.kind));
}

/** Sends the open approvals that went out as text only again, now with their picture card (30 Nov). */
/** Sends text-only pending approvals again (or just the given ones), e.g. when Jarne can't find a card on Telegram. */
export async function resendPending(ids?: string[]): Promise<number> {
  const open = await db.approval.findMany({ where: { status: "pending", ...(ids?.length ? { id: { in: ids } } : {}) }, orderBy: { createdAt: "asc" } });
  const textOnly = open.filter((a) => {
    const p = (a.payload ?? {}) as Record<string, unknown>;
    return !p.photoUrl && !p.videoUrl && !photosOf(p).length && !(Array.isArray(p.listingIds) && p.listingIds.length);
  });
  for (const a of textOnly) await announce(a);
  return textOnly.length;
}

export async function decide(id: string, approve: boolean): Promise<string> {
  // Claim the pending row atomically so a double tap can't run it twice.
  const claimed = await db.approval.updateMany({
    where: { id, status: "pending" },
    data: { status: approve ? "approved" : "rejected", decidedAt: new Date() },
  });
  if (claimed.count !== 1) {
    const existing = await db.approval.findUnique({ where: { id } });
    return existing ? `Al ${STATUS_NL[existing.status] ?? existing.status}: ${existing.title}` : `Geen beslissing met id ${id}`;
  }
  const approval = await db.approval.findUniqueOrThrow({ where: { id } });
  if (!approve) return `Afgewezen: ${approval.title}`;

  const executor = executors.get(approval.kind);
  if (!executor) return `Goedgekeurd: ${approval.title} (er hoeft niets uitgevoerd te worden)`;
  try {
    const outcome = await executor(approval.payload as Record<string, unknown>);
    await db.approval.update({ where: { id }, data: { status: "executed" } });
    return `Goedgekeurd en uitgevoerd: ${approval.title}\n${outcome}`;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.approval.update({ where: { id }, data: { status: "failed" } });
    return `Goedgekeurd, maar uitvoeren mislukte: ${message}`;
  }
}

/** Approves every pending decision of one kind in one go (e.g. all "publish listings" requests). */
export async function decideAll(kind: string): Promise<string> {
  const pending = await db.approval.findMany({ where: { kind, status: "pending" }, orderBy: { createdAt: "asc" } });
  if (!pending.length) return "Er wacht niets van deze soort.";
  const results: string[] = [];
  for (const a of pending) results.push(await decide(a.id, true));
  const failed = results.filter((r) => /mislukt/i.test(r)).length;
  return `${pending.length} goedgekeurd${failed ? `, ${failed} mislukt (zie Problemen)` : ""}.`;
}

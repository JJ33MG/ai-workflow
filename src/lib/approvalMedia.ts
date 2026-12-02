// What an approval is about, for the dashboard's Decisions page (Jarne, 2 Dec): the same video and
// photos Telegram shows, plus the before/after of listing changes, so he can decide from the page itself.

export type ListingRow = { id: string; title: string; priceCents: number | null; imageUrl: string | null };
export type MediaPhoto = { url: string; caption?: string };
export type MediaChange = { beforeTitle: string; afterTitle: string; added: string[]; removed: string[]; photo: string | null };
export type ApprovalMedia = { videoUrl: string | null; photos: MediaPhoto[]; changes: MediaChange[]; caption: string | null; platforms: string[] };

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** The listing ids an approval touches, so the caller can load their rows. */
export function listingIdsOf(payload: unknown): string[] {
  const p = obj(payload);
  const ids = strings(p.listingIds);
  for (const c of Array.isArray(p.changes) ? p.changes : []) {
    const id = str(obj(c).listingId);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids.slice(0, 20);
}

export function approvalMedia(payload: unknown, listings: ListingRow[]): ApprovalMedia {
  const p = obj(payload);
  const byId = new Map(listings.map((l) => [l.id, l]));
  const photos: MediaPhoto[] = [];
  const photoUrl = str(p.photoUrl);
  if (photoUrl) photos.push({ url: photoUrl });
  for (const raw of Array.isArray(p.photos) ? p.photos : []) {
    const url = str(obj(raw).url);
    const caption = str(obj(raw).caption);
    if (url) photos.push(caption ? { url, caption } : { url });
  }
  for (const id of strings(p.listingIds)) {
    const l = byId.get(id);
    if (l?.imageUrl) photos.push({ url: l.imageUrl, caption: `${l.title}${l.priceCents ? ` · €${(l.priceCents / 100).toFixed(2)}` : ""}` });
  }
  const changes: MediaChange[] = [];
  for (const raw of Array.isArray(p.changes) ? p.changes : []) {
    const c = obj(raw);
    const before = obj(c.before);
    const after = obj(c.after);
    if (!str(after.title) && !strings(after.tags).length) continue;
    const was = strings(before.tags);
    const now = strings(after.tags);
    changes.push({
      beforeTitle: str(before.title) ?? "",
      afterTitle: str(after.title) ?? "",
      added: now.filter((t) => !was.includes(t)),
      removed: was.filter((t) => !now.includes(t)),
      photo: byId.get(str(c.listingId) ?? "")?.imageUrl ?? null,
    });
  }
  return { videoUrl: str(p.videoUrl), photos, changes, caption: str(p.caption), platforms: strings(p.platforms) };
}

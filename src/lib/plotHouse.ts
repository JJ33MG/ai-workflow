// PlotFlight's house film "Home, outside and inside" (Jarne, 29 Dec: "Buitenkant, binnenkant, alles"; "de enige dat
// verplicht zijn het adres, foto's per kamer en van het huis"; the floor plan is optional). Pure rules: what an order
// needs, who may upload, the limits, and when the customer's photos go. The switch and the price stand in
// src/data/plotflightHouse.json, read by the server and by the site's build: live false = not visible and not orderable.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import house from "../data/plotflightHouse.json" with { type: "json" };

export const HOUSE = house;
export const HOUSE_PACKAGE = "home_inside";

const MB = 1024 * 1024, H = 3_600_000, DAY = 24 * H;
export const LIMITS = {
  fileBytes: 12 * MB, orderFiles: 60, orderBytes: 250 * MB,
  /** Everything all customers send in 24 hours together, and one visitor's uploads in an hour. */
  dayBytes: 2048 * MB, visitorPerHour: 200,
  /** Files the server takes in at the same moment (each may be 12 MB in memory). */
  atOnce: 10, pixels: 60_000_000, minSide: 300, maxSide: 3000,
};
/** How long the photo link works, unfinished uploads stay, and photos stay after delivery (said on the site and in the mails). */
export const LINK_DAYS = 30, UNFINISHED_HOURS = 48, KEEP_DAYS = 60;

export const KINDS = ["room", "outside", "plan"] as const;
export type Kind = (typeof KINDS)[number];
export interface HouseFile { id: string; kind: Kind; room?: string; type: "jpg" | "pdf"; bytes: number; sum?: string; w?: number; h?: number; at: string }
export interface HousePhotos { nonce: string; files: HouseFile[]; doneAt?: string; mails?: number; deletedAt?: string }
/** The part of a stored order these rules read. */
export interface HouseOrder { id: string; at: string; status: string; package: string; listing?: string; deliveredAt?: string; house?: HousePhotos }

export const ORDER_ID = /^pf_[a-z0-9]{6,24}$/, FILE_ID = /^f_[a-f0-9]{16}$/;
export const newHouse = (): HousePhotos => ({ nonce: randomBytes(16).toString("hex"), files: [] });
export const newFileId = () => `f_${randomBytes(8).toString("hex")}`;

/** The secret in one order's own upload link: made from the server's key, so it is never stored and never in a backup. */
export const uploadToken = (o: { id: string; house?: HousePhotos }, key: Buffer): string =>
  createHmac("sha256", key).update(`plotflight-upload|${o.id}|${o.house?.nonce ?? ""}`).digest("base64url");
export function tokenOk(o: HouseOrder | undefined, key: Buffer | null, given: unknown): boolean {
  if (!o?.house?.nonce || !key || typeof given !== "string") return false;
  const a = Buffer.from(given), b = Buffer.from(uploadToken(o, key));
  return a.length === b.length && timingSafeEqual(a, b);
}
export const sendLink = (o: { id: string; lang?: string; house?: HousePhotos }, key: Buffer) =>
  `https://plotflight.com/${o.lang === "nl" ? "nl/fotos-sturen" : "send-photos"}#${o.id}.${uploadToken(o, key)}`;

export function uploadOpen(o: HouseOrder, now = Date.now()): boolean {
  return o.package === HOUSE_PACKAGE && ["new", "checked", "paid", "test"].includes(o.status) && now - Date.parse(o.at) < LINK_DAYS * DAY;
}

/** What we cannot start without: rooms and the outside, or a link to the photos. The floor plan is never missing. */
export function missingOf(o: Pick<HouseOrder, "listing" | "house">): ("rooms" | "outside")[] {
  if (o.listing) return [];
  const has = (k: Kind) => (o.house?.files ?? []).some((f) => f.kind === k);
  return [...(has("room") ? [] : ["rooms" as const]), ...(has("outside") ? [] : ["outside" as const])];
}
export const photosIn = (o: HouseOrder) => Boolean(o.house?.doneAt) && missingOf(o).length === 0;

/** A room's name as typed: one line, plain characters, 40 at most. */
export const roomName = (v: unknown): string => (typeof v === "string" ? v : "").normalize("NFC").replace(/[^\p{L}\p{N} .,'&()/+-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();

/** Counted per room, in the order the customer sent them: [["Kitchen", 2], ["", 1]]. */
export function perRoom(files: HouseFile[]): [string, number][] {
  const m = new Map<string, number>();
  for (const f of files) if (f.kind === "room") m.set(f.room ?? "", (m.get(f.room ?? "") ?? 0) + 1);
  return [...m];
}

/** Why this file does not fit any more; null = it fits. `all` = every order, for the day's total. */
export function full(o: HouseOrder, bytes: number, all: HouseOrder[], now = Date.now()): "files" | "order" | "day" | null {
  const mine = o.house?.files ?? [], sum = (fs: HouseFile[]) => fs.reduce((n, f) => n + f.bytes, 0);
  if (mine.length >= LIMITS.orderFiles) return "files";
  if (sum(mine) + bytes > LIMITS.orderBytes) return "order";
  const day = all.flatMap((x) => x.house?.files ?? []).filter((f) => now - Date.parse(f.at) < DAY);
  return sum(day) + bytes > LIMITS.dayBytes ? "day" : null;
}

/** Why this order's photos must go now; null = keep them. Photos of an order we are working on always stay. */
export function purgeWhy(o: HouseOrder, now = Date.now()): "unfinished" | "delivered" | "closed" | null {
  const files = o.house?.files ?? [];
  if (!files.length) return null;
  const last = Math.max(...files.map((f) => Date.parse(f.at)), Date.parse(o.house?.doneAt ?? o.at));
  if (o.status === "delivered" || o.deliveredAt) return now - Date.parse(o.deliveredAt ?? new Date(last).toISOString()) > KEEP_DAYS * DAY ? "delivered" : null;
  if (o.status === "paid") return null;
  if (o.status !== "checked" && !photosIn(o)) return now - last > UNFINISHED_HOURS * H ? "unfinished" : null;
  return now - last > KEEP_DAYS * DAY ? "closed" : null;
}

/** The confirmation leaves when the customer is done, or by itself once nothing came in for 20 minutes (closed tab). */
export const mailWaits = (o: HouseOrder & { mailHeld?: boolean; email: string }, now = Date.now()): boolean =>
  o.package === HOUSE_PACKAGE && !o.mailHeld && !o.house?.mails && ["new", "test"].includes(o.status) && !/@example\.com$/i.test(o.email)
  && now - Math.max(Date.parse(o.at), ...(o.house?.files ?? []).map((f) => Date.parse(f.at))) > 20 * 60_000 && now - Date.parse(o.at) < 2 * DAY;

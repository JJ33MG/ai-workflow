// The customer's photos and floor plan for a house film (29 Dec). Public routes, but only with the secret of that one
// order (lib/plotHouse.ts: uploadToken); the photos can only be read back by the admin. Everything a stranger sends is
// checked before it is read into memory: the token, the visitor's pace, the number of uploads at once, the free disk.
import { createHash } from "node:crypto";
import express, { type Express, type RequestHandler, type Response } from "express";
import { updateSetting } from "./db.js";
import { agentLogger } from "./lib/logger.js";
import { clientIp, rateLimiter } from "./lib/rateLimit.js";
import type { MailParts } from "./lib/plotflight.js";
import { FILE_ID, HOUSE, HOUSE_PACKAGE, type HouseFile, KINDS, type Kind, LIMITS, ORDER_ID, full, mailWaits, missingOf, newFileId, photosIn, purgeWhy, roomName, sendLink, tokenOk, uploadOpen } from "./lib/plotHouse.js";
import { houseReceivedEmail, photosInEmail } from "./lib/plotHouseMail.js";
import { type Refusal, checkFile, freeOnVolume, photosKey, readPhoto, removeOrderPhotos, removePhoto, removeStrays, roomLeft, storePhoto } from "./lib/plotPhotos.js";
import { ORDERS_KEY, type StoredOrder, noteMail, plotflightOrders, sendCustomerMail } from "./plotflightHost.js";

type Code = Refusal | "link" | "closed" | "many" | "busy" | "disk" | "files" | "order" | "day" | "large" | "kind" | "gone" | "locked";
const SAY: Record<Code, [en: string, nl: string]> = {
  heic: ["This photo is in Apple's HEIC format, which we cannot read. On the iPhone: Settings, Camera, Formats, Most Compatible. Or email the photo to yourself and send that copy.", "Deze foto staat in het HEIC-formaat van Apple, dat we niet kunnen lezen. Op de iPhone: Instellingen, Camera, Structuur, Meest compatibel. Of mail de foto naar uzelf en stuur die kopie."],
  type: ["This is not a photo we can read. Please send a JPEG, PNG or WebP.", "Deze foto kunnen we niet lezen. Stuur een JPEG, PNG of WebP."],
  pdf: ["A PDF is fine for the floor plan only. Please send the photos as JPEG.", "Een pdf kan alleen voor de plattegrond. Stuur de foto's als JPEG."],
  small: ["This photo is too small to use.", "Deze foto is te klein om te gebruiken."],
  huge: ["This picture has too many pixels. Please send it smaller.", "Deze foto heeft te veel pixels. Stuur hem kleiner."],
  broken: ["This file is damaged. Please choose the photo again.", "Dit bestand is beschadigd. Kies de foto opnieuw."],
  large: ["This file is larger than 12 MB.", "Dit bestand is groter dan 12 MB."],
  link: ["This link is not valid. Use the link in our email, or email hello@plotflight.com.", "Deze link klopt niet. Gebruik de link in onze mail, of mail hello@plotflight.com."],
  closed: ["This order no longer takes photos. Please reply to our email.", "Deze bestelling neemt geen foto's meer aan. Antwoord op onze mail."],
  locked: ["We already checked this photo. Please reply to our email if it should go.", "We hebben deze foto al nagekeken. Antwoord op onze mail als hij weg moet."],
  many: ["That is a lot at once. Please try again in an hour, or email hello@plotflight.com.", "Dat is veel tegelijk. Probeer het over een uur opnieuw, of mail hello@plotflight.com."],
  busy: ["Busy for a moment. We try again.", "Even druk. We proberen het opnieuw."],
  disk: ["We cannot take photos right now. Reply to our email with a link to your photos.", "We kunnen nu geen foto's aannemen. Antwoord op onze mail met een link naar uw foto's."],
  files: [`That is the maximum of ${LIMITS.orderFiles} files for one order.`, `Dat is het maximum van ${LIMITS.orderFiles} bestanden voor één bestelling.`],
  order: ["That is the maximum of 250 MB for one order.", "Dat is het maximum van 250 MB voor één bestelling."],
  day: ["We cannot take more photos today. Reply to our email with a link to your photos.", "We kunnen vandaag geen foto's meer aannemen. Antwoord op onze mail met een link naar uw foto's."],
  kind: ["Please say what this photo shows.", "Zeg wat er op deze foto staat."],
  gone: ["This photo is no longer here.", "Deze foto is er niet meer."],
};
const STATUS: Partial<Record<Code, number>> = { link: 403, closed: 409, locked: 409, many: 429, busy: 503, disk: 503, day: 503, files: 409, order: 409, large: 413, gone: 404, heic: 415, type: 415, pdf: 415 };
const no = (res: Response, code: Code, nl = false) => { res.status(STATUS[code] ?? 400).json({ ok: false, code, error: SAY[code][nl ? 1 : 0] }); };

const change = (id: string, f: (o: StoredOrder, all: StoredOrder[]) => StoredOrder) =>
  updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => (cur ?? []).map((o) => (o.id === id && o.house ? f(o, cur!) : o))).then((l) => l.find((o) => o.id === id));
/** What the customer's page may know: never the photos themselves. */
const view = (o: StoredOrder) => ({ ok: true, id: o.id, lang: o.lang ?? "en", listing: Boolean(o.listing), files: o.house!.files.map(({ id, kind, room }) => ({ id, kind, room: room ?? "" })), missing: missingOf(o), done: photosIn(o), open: uploadOpen(o), limits: { files: LIMITS.orderFiles, fileBytes: LIMITS.fileBytes } });

async function mailCustomer(o: StoredOrder, m: MailParts, kind: "received" | "photos") {
  const r = await sendCustomerMail(o.email, m).catch((e: Error) => ({ sent: false, reason: e.message, id: undefined }));
  await noteMail(o.id, kind, r);
  if (!r.sent) await agentLogger("marketing").warn(`PlotFlight: mail over de foto's van ${o.id} niet verstuurd (${r.reason}); Claude mailt de klant`);
}
const noMail = (o: StoredOrder) => o.mailHeld || /@example\.com$/i.test(o.email);
const link = (o: StoredOrder) => { const k = photosKey(); return k ? sendLink(o, k) : null; };

export interface PhotoOpts { houseLive?: boolean; free?: () => Promise<number>; visitorPerHour?: number }
export function plotflightPhotoRoutes(app: Express, requireAdmin: RequestHandler, opts: PhotoOpts = {}) {
  const live = opts.houseLive ?? HOUSE.live, free = opts.free ?? freeOnVolume;
  const uploads = rateLimiter(opts.visitorPerHour ?? LIMITS.visitorPerHour, 3_600_000), calls = rateLimiter(600, 3_600_000);
  let busy = 0;

  type Locals = { order: StoredOrder; nl: boolean };
  const mine: RequestHandler = async (req, res, next) => {
    if (!live) { res.status(404).json({ ok: false }); return; }
    if (!calls(clientIp(req))) return no(res, "many");
    const id = String(req.params.id);
    const o = ORDER_ID.test(id) ? (await plotflightOrders()).find((x) => x.id === id) : undefined;
    // An unknown order and a wrong secret get the same answer.
    if (!tokenOk(o, photosKey(), req.header("x-upload-token"))) return no(res, "link");
    res.setHeader("Cache-Control", "no-store");
    (res.locals as Locals).order = o!; (res.locals as Locals).nl = o!.lang === "nl";
    next();
  };
  const open: RequestHandler = (_req, res, next) => { const { order, nl } = res.locals as Locals; if (uploadOpen(order)) next(); else no(res, "closed", nl); };
  const gate: RequestHandler = async (req, res, next) => {
    const { nl } = res.locals as Locals, size = Number(req.header("content-length") ?? 0);
    if (size > LIMITS.fileBytes) return no(res, "large", nl);
    if (!uploads(clientIp(req))) return no(res, "many", nl);
    if (busy >= LIMITS.atOnce) { res.setHeader("Retry-After", "2"); return no(res, "busy", nl); }
    busy++;
    res.once("close", () => { busy--; });
    if (!roomLeft(await free(), LIMITS.fileBytes)) {
      await agentLogger("marketing").warn("PlotFlight: de opslag is bijna vol, klanten kunnen geen foto's opladen (minstens 5 GB vrij nodig)");
      return no(res, "disk", nl);
    }
    next();
  };
  const raw = express.raw({ type: () => true, limit: LIMITS.fileBytes, inflate: false });
  const body: RequestHandler = (req, res, next) => raw(req, res, (err?: unknown) => {
    if (!err) return next();
    no(res, (err as { type?: string }).type === "entity.too.large" ? "large" : "broken", (res.locals as Locals).nl);
  });

  app.get("/api/plotflight/orders/:id/photos", mine, (_req, res) => { res.json(view((res.locals as Locals).order)); });

  app.post("/api/plotflight/orders/:id/photos", mine, open, gate, body, async (req, res) => {
    const { order, nl } = res.locals as Locals;
    const kind = String(req.query.kind ?? "") as Kind;
    if (!KINDS.includes(kind)) return no(res, "kind", nl);
    const data = req.body as unknown;
    if (!Buffer.isBuffer(data) || !data.length) return no(res, "type", nl);
    const early = full(order, 0, []);
    if (early) return no(res, early, nl);
    const c = await checkFile(data, kind === "plan");
    if (!c.ok) return no(res, c.why, nl);
    const room = kind === "room" ? roomName(req.query.room) : "";
    // The same picture once more (the answer got lost on a bad line, and the page sent it again): it is already here.
    const sum = createHash("sha256").update(c.data).digest("hex").slice(0, 16);
    const have = (o: StoredOrder) => o.house!.files.find((f) => f.sum === sum && f.kind === kind)?.id;
    const old = have(order);
    if (old) { res.json({ ...view(order), file: old }); return; }
    const file: HouseFile = { id: newFileId(), kind, ...(room ? { room } : {}), type: c.type, bytes: c.data.length, sum, ...(c.w ? { w: c.w, h: c.h } : {}), at: new Date().toISOString() };
    try { await storePhoto(order.id, file.id, c.data); } catch (e) {
      await agentLogger("marketing").warn(`PlotFlight: foto van ${order.id} niet bewaard (${(e as Error).message})`);
      return no(res, "disk", nl);
    }
    // The limits once more under the lock: files sent side by side must not pass them together.
    let why: Code | null = "gone", twin: string | undefined;
    const now = await change(order.id, (o, all) => {
      why = uploadOpen(o) ? full(o, file.bytes, all) : "closed";
      twin = have(o);
      return why || twin ? o : { ...o, house: { ...o.house!, files: [...o.house!.files, file] } };
    });
    if (why || !now) { await removePhoto(order.id, file.id); return no(res, why ?? "gone", nl); }
    if (twin) await removePhoto(order.id, file.id);
    res.json({ ...view(now), file: twin ?? file.id });
  });

  // "That is everything": the confirmation mail says what we have. Sent twice at most: now, and once the rest came in.
  app.post("/api/plotflight/orders/:id/photos/done", mine, open, express.json({ limit: "2kb" }), async (req, res) => {
    const { order, nl } = res.locals as Locals;
    const given = String(((req.body ?? {}) as { listing?: unknown }).listing ?? "").trim().slice(0, 500);
    const url = /^https?:\/\/[^\s]+$/i.test(given) ? given : undefined;
    let mail: "received" | "photos" | null = null;
    const now = await change(order.id, (o) => {
      const next: StoredOrder = { ...o, ...(url ? { listing: url } : {}) }, complete = !missingOf(next).length, before = photosIn(o), sent = o.house!.mails ?? 0;
      mail = noMail(o) || !["new", "test"].includes(o.status) ? null : !sent ? "received" : complete && !before && sent < 3 ? "photos" : null;
      return { ...next, house: { ...o.house!, ...(complete ? { doneAt: o.house!.doneAt ?? new Date().toISOString() } : {}), mails: sent + (mail ? 1 : 0) } };
    });
    if (!now) return no(res, "gone", nl);
    res.json(view(now));
    if (mail) await mailCustomer(now, mail === "received" ? houseReceivedEmail(now, link(now)) : photosInEmail(now), mail);
    if (photosIn(now) && !photosIn(order)) await agentLogger("marketing").info(`PlotFlight: de foto's van ${now.id} zijn binnen (${now.house!.files.length} bestanden${now.listing ? ", met link" : ""}); nakijken en de betaallink mailen`);
  });

  // Sorting afterwards: the room of a photo, or taking one back (only before we checked them).
  app.post("/api/plotflight/orders/:id/photos/:fid", mine, open, express.json({ limit: "2kb" }), async (req, res) => {
    const { nl } = res.locals as Locals, b = (req.body ?? {}) as { room?: unknown; kind?: unknown }, kind = String(b.kind ?? "") as Kind;
    let hit = false;
    const now = await change(String(req.params.id), (o) => ({ ...o, house: { ...o.house!, files: o.house!.files.map((f) => {
      // A photo may move between a room and the outside; a plan stays a plan.
      if (f.id !== req.params.fid || f.kind === "plan") return f;
      hit = true;
      const k = kind === "room" || kind === "outside" ? kind : f.kind, room = k === "room" ? roomName(b.room) : "";
      const { room: _old, ...rest } = f;
      return { ...rest, kind: k, ...(room ? { room } : {}) };
    }) } }));
    if (!hit || !now) return no(res, "gone", nl);
    res.json(view(now));
  });
  app.delete("/api/plotflight/orders/:id/photos/:fid", mine, open, async (req, res) => {
    const { order, nl } = res.locals as Locals, fid = String(req.params.fid);
    if (!FILE_ID.test(fid) || !order.house!.files.some((f) => f.id === fid)) return no(res, "gone", nl);
    if (!["new", "test"].includes(order.status)) return no(res, "locked", nl);
    const now = await change(order.id, (o) => ({ ...o, house: { ...o.house!, files: o.house!.files.filter((f) => f.id !== fid) } }));
    await removePhoto(order.id, fid);
    res.json(now ? view(now) : { ok: true });
  });

  // Only for the admin, and never on plotflight.com (that host does not let this path through).
  app.get("/api/plotflight/orders/:id/photo-files/:fid", requireAdmin, async (req, res) => {
    const id = String(req.params.id), fid = String(req.params.fid);
    const f = ORDER_ID.test(id) && FILE_ID.test(fid) ? (await plotflightOrders()).find((o) => o.id === id)?.house?.files.find((x) => x.id === fid) : undefined;
    const data = f && await readPhoto(id, fid);
    if (!f || !data) { res.status(404).json({ error: photosKey() ? "niet gevonden, of al gewist" : "CRASH_FILES_KEY ontbreekt op de server" }); return; }
    res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox", "Content-Disposition": `${f.type === "pdf" ? "attachment" : "inline"}; filename="${id}-${fid}.${f.type}"` });
    res.type(f.type === "pdf" ? "application/pdf" : "image/jpeg").send(data);
  });
}

/** Every half hour: confirms orders whose page was closed too early, and deletes photos whose time is up. Safe to re-run. */
export async function housePhotosTick(now = Date.now()): Promise<{ mailed: number; purged: number; strays: number }> {
  let mailed = 0, purged = 0;
  const orders = await plotflightOrders();
  for (const o of orders.filter((x) => x.package === HOUSE_PACKAGE && x.house)) {
    if (mailWaits(o, now)) {
      let first = false;
      const cur = await change(o.id, (x) => {
        if (x.house!.mails) return x;
        first = true;
        return { ...x, house: { ...x.house!, mails: 1, ...(missingOf(x).length ? {} : { doneAt: x.house!.doneAt ?? new Date(now).toISOString() }) } };
      });
      if (first && cur) { await mailCustomer(cur, houseReceivedEmail(cur, link(cur)), "received"); mailed++; }
    }
    const fresh = (await plotflightOrders()).find((x) => x.id === o.id), why = fresh && purgeWhy(fresh, now);
    if (!why) continue;
    // The record first: from then on nobody is shown a photo that is being deleted.
    await change(o.id, (x) => { const { doneAt: _d, ...rest } = x.house!; return { ...x, house: { ...rest, files: [], deletedAt: new Date(now).toISOString() } }; });
    await removeOrderPhotos(o.id);
    await agentLogger("plotflight").info(`PlotFlight: foto's van ${o.id} gewist (${why === "unfinished" ? "48 uur niet afgemaakt" : why === "delivered" ? "60 dagen na levering" : "60 dagen zonder bestelling"})`);
    purged++;
  }
  const strays = await removeStrays(new Map((await plotflightOrders()).map((o) => [o.id, new Set((o.house?.files ?? []).map((f) => f.id))])), now);
  return { mailed, purged, strays };
}

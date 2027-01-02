// plotflight.com (Jarne, 24 Dec: "begin maar te bouwen aan de website"; style "2 is goed": From above). The Brain serves
// the static site from productions/plotflight_site/site on that host, plus the order route and the example videos; the
// dashboard and the admin API are never reachable there. www. redirects to the bare domain. Before the domain points
// here the same site is previewable under /plotflight/ on the Brain's own host.
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import express, { type Express, type RequestHandler } from "express";
import { getSetting, updateSetting } from "./db.js";
import { agentLogger } from "./lib/logger.js";
import { urgent } from "./lib/notify.js";
import { config } from "./config.js";
import { customerHostOf } from "./crashHost.js";
import { clientIp, rateLimiter } from "./lib/rateLimit.js";
import { VISITS_KEY, type VisitLog, addVisit, readVisit, visitSummary } from "./lib/plotflightVisits.js";
import { HOUSE, HOUSE_PACKAGE, missingOf, newHouse, uploadToken } from "./lib/plotHouse.js";
import { photosKey } from "./lib/plotPhotos.js";
import { type DeliveredFile, type MailParts, type PayLinks, PAY_LINK_KEYS, confirmEmail, deliveryEmail, isDutchForm, orderReceivedEmail, payLinkFor, priceOf, sitePathFor, validateOrder, type PlotOrder } from "./lib/plotflight.js";

export const PLOTFLIGHT_HOSTS = (process.env.PLOTFLIGHT_HOSTS ?? "plotflight.com").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
export const SITE_DIR = path.resolve("productions/plotflight_site/site");
/** The customer's own photo routes; reading the photos back is another path, for the admin only, and never on this host. */
export const PHOTO_PATH = /^\/api\/plotflight\/orders\/pf_[a-z0-9]{6,24}\/photos(\/(done|f_[a-f0-9]{16}))?$/;
export const ORDERS_KEY = "plotflight.orders";

/** Preview under /plotflight/: the site's root links get that prefix (never /api/ or /files/). */
export const previewHtml = (html: string) => html
  .replace(/(href|src|action|poster)="\/(?!\/|api\/|files\/|plotflight\/)/g, '$1="/plotflight/')
  .replace(/srcset="([^"]*)"/g, (_m, v: string) => `srcset="${v.replace(/(^|,\s*)\/(?!\/|files\/|plotflight\/)/g, "$1/plotflight/")}"`);

function sendSite(urlPath: string, res: express.Response, next: express.NextFunction, preview = false) {
  const rel = sitePathFor(urlPath);
  const file = rel ? path.join(SITE_DIR, rel) : null;
  if (file && file.startsWith(SITE_DIR) && existsSync(file)) {
    if (preview && file.endsWith(".html")) { res.type("html").send(previewHtml(readFileSync(file, "utf8"))); return; }
    res.sendFile(file); return;
  }
  const notFound = path.join(SITE_DIR, "404.html");
  if (existsSync(notFound)) { res.status(404).sendFile(notFound); return; }
  if (!file) { res.status(404).type("text/plain").send("Not found"); return; }
  next();
}

export function plotflightHost(hosts: string[] = PLOTFLIGHT_HOSTS): RequestHandler {
  const set = new Set(hosts);
  return (req, res, next) => {
    const host = customerHostOf(req, set);
    if (!host) return next();
    if (!set.has(host)) { res.redirect(301, `https://${host.slice(4)}${req.originalUrl}`); return; }
    const p = req.path;
    if (p === "/api/plotflight/orders" || (p === "/api/plotflight/visit" && req.method === "POST") || p.startsWith("/files/videos/")) return next();
    // 29 Dec: a customer sends the photos for a house film with the secret of that one order (plotflightPhotoRoutes.ts).
    if (HOUSE.live && PHOTO_PATH.test(p)) return next();
    // 25 Dec: the opt-out link of our mails (GET shows a button, POST opts out; plotflightOutreachRoutes.ts).
    if (/^\/u\/[A-Za-z0-9_-]{10,64}$/.test(p)) { req.url = `/plotflight${p}`; next(); return; }
    if (req.method !== "GET" && req.method !== "HEAD") { res.status(404).type("text/plain").send("Not found"); return; }
    sendSite(p, res, () => res.status(404).type("text/plain").send("Not found"));
  };
}

export const SETTINGS_KEY = "plotflight.settings";
export interface PlotSettings { payLinks: PayLinks }
/** Free preview stills a day (each one is work; the form says so). */
export const PREVIEWS_PER_DAY = 10;
export async function plotSettings(): Promise<PlotSettings> { return (await getSetting<PlotSettings>(SETTINGS_KEY)) ?? { payLinks: {} }; }

export interface StoredOrder extends PlotOrder { id: string; at: string; status: "new" | "checked" | "paid" | "delivered" | "refused" | "test"; deliveredAt?: string; files?: DeliveredFile[]; mails?: SentMail[]; mailHeld?: true }
/** A customer mail as Resend knows it; `event` is where it ended (delivered, bounced, ...), null = not known yet. */
export interface SentMail { id: string; kind: "received" | "confirm" | "deliver" | "photos"; at: string; event: string | null }

/** At most this many automatic mails and messages for one address, and for all orders together, in 24 hours (29 Dec). */
export const MAILS_PER_ADDRESS = 5, MAILS_PER_DAY = 40;
/** Too many requests: the order is kept and shown, but no automatic mail goes to an address that may not be the sender's. */
export function tooManyMails(orders: StoredOrder[], email: string, now = Date.now()): boolean {
  const day = orders.filter((o) => !o.mailHeld && now - Date.parse(o.at) < 86_400_000 && !/@example\.com$/i.test(o.email));
  return day.length >= MAILS_PER_DAY || day.filter((o) => o.email.toLowerCase() === email.toLowerCase()).length >= MAILS_PER_ADDRESS;
}
/** Keeps the list at `max`: the oldest requests go first, never one that was checked, paid or delivered, nor the one just added. */
export function trimOrders(orders: StoredOrder[], max = 500): StoredOrder[] {
  let over = orders.length - max;
  return over <= 0 ? orders : orders.filter((o, i) => i === orders.length - 1 || ["checked", "paid", "delivered"].includes(o.status) || over-- <= 0);
}

/**
 * Customer mail through Resend (transactional only: order confirmations and deliveries, never cold mail). Needs
 * PLOTFLIGHT_RESEND_KEY in Railway and plotflight.com verified in Resend; without it nothing is sent and the order
 * still stands (Claude's work block mails by hand). Respects DRY_RUN.
 */
export async function sendCustomerMail(to: string, m: MailParts, f: typeof fetch = fetch): Promise<{ sent: boolean; reason?: string; id?: string }> {
  const key = process.env.PLOTFLIGHT_RESEND_KEY;
  if (!key) return { sent: false, reason: "PLOTFLIGHT_RESEND_KEY ontbreekt" };
  if (config.dryRun) return { sent: false, reason: "DRY_RUN" };
  const r = await f("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.PLOTFLIGHT_FROM ?? "PlotFlight <hello@plotflight.com>", to: [to], reply_to: "hello@plotflight.com", subject: m.subject, text: m.text, html: m.html }),
  });
  if (!r.ok) return { sent: false, reason: `Resend ${r.status}` };
  return { sent: true, id: ((await r.json().catch(() => ({}))) as { id?: string }).id };
}

export const noteMail = (orderId: string, kind: SentMail["kind"], r: { sent: boolean; id?: string }) => r.sent && r.id
  ? updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => (cur ?? []).map((x) => (x.id === orderId ? { ...x, mails: [...(x.mails ?? []), { id: r.id!, kind, at: new Date().toISOString(), event: null }].slice(-20) } : x)))
  : Promise.resolve();

/**
 * 29 Dec (Jarne never got the test mails while Resend had said "sent"): accepted is not arrived. Asks Resend where each
 * mail ended. A key that may only send answers 401: then the reason is said, never "arrived".
 */
export async function mailEvents(f: typeof fetch = fetch): Promise<{ checked: number; problems: string[]; reason?: string }> {
  const key = process.env.PLOTFLIGHT_RESEND_KEY, problems: string[] = [];
  if (!key) return { checked: 0, problems, reason: "PLOTFLIGHT_RESEND_KEY ontbreekt" };
  const open = (await plotflightOrders()).flatMap((o) => (o.mails ?? []).filter((m) => m.event !== "delivered" && m.event !== "bounced" && m.event !== "complained").map((m) => ({ o, m }))).slice(-20);
  const seen = new Map<string, string>();
  for (const { o, m } of open) {
    const r = await f(`https://api.resend.com/emails/${m.id}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) return { checked: seen.size, problems, reason: r.status === 401 || r.status === 403 ? "de Resend-sleutel mag alleen versturen, niet nakijken" : `Resend ${r.status}` };
    const event = ((await r.json()) as { last_event?: string }).last_event;
    if (!event) continue;
    seen.set(m.id, event);
    if (["bounced", "complained", "failed", "suppressed"].includes(event)) problems.push(`${o.id} (${m.kind}): ${event}`);
  }
  if (seen.size) await updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => (cur ?? []).map((o) => (o.mails ? { ...o, mails: o.mails.map((m) => ({ ...m, event: seen.get(m.id) ?? m.event })) } : o)));
  return { checked: seen.size, problems };
}

/** Links in a delivery mail that do not open as a file (dead, or our own 404 page): never mailed to a customer. */
export async function deadLinks(files: DeliveredFile[], f: typeof fetch = fetch): Promise<string[]> {
  const bad = await Promise.all(files.map(async (x) => {
    try {
      const r = await f(x.url, { headers: { Range: "bytes=0-0" }, signal: AbortSignal.timeout(15_000) });
      await r.body?.cancel().catch(() => undefined);
      return r.ok && !/text\/html/i.test(r.headers.get("content-type") ?? "") ? null : x.label;
    } catch { return x.label; }
  }));
  return bad.filter((x): x is string => x != null);
}

export function plotflightRoutes(app: Express, requireAdmin: RequestHandler, opts: { houseLive?: boolean } = {}) {
  // Per visitor (the address the hosting edge reports, not the proxy's own): 5 orders and 60 counted steps an hour.
  // The addresses stay in memory only, for that hour.
  const allow = rateLimiter(5, 3_600_000), allowBeacon = rateLimiter(60, 3_600_000);
  // 29 Dec: what visitors do between the click and an order (lib/plotflightVisits.ts). Always 204: the page never waits.
  app.post("/api/plotflight/visit", express.text({ type: "*/*", limit: "2kb" }), async (req, res) => {
    res.status(204).end();
    try {
      const v = readVisit(JSON.parse(String(req.body)), req.headers["user-agent"]);
      if (v && allowBeacon(clientIp(req))) await updateSetting<VisitLog>(VISITS_KEY, (cur) => addVisit(cur, v, new Date()));
    } catch { /* a broken beacon is not worth a message */ }
  });
  app.get("/api/plotflight/visits", requireAdmin, async (_req, res) => { res.json(visitSummary(await getSetting<VisitLog>(VISITS_KEY))); });
  app.get("/api/plotflight/orders", requireAdmin, async (_req, res) => { 
    // The upload link's nonce stays on the server; what is missing is worked out here, once.
    res.json({ orders: (await plotflightOrders()).slice().reverse().map((o) => (o.house ? { ...o, house: { ...o.house, nonce: undefined }, missing: missingOf(o) } : o)) });
  });
  app.post("/api/plotflight/orders/:id/status", requireAdmin, express.json(), async (req, res) => {
    const status = String((req.body as { status?: string })?.status ?? "");
    if (!["new", "checked", "paid", "delivered", "refused", "test"].includes(status)) { res.status(400).json({ error: "status: new | checked | paid | delivered | refused | test (our own trial order, never counted)" }); return; }
    let found = false;
    await updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => (cur ?? []).map((o) => (o.id === req.params.id ? ((found = true), { ...o, status: status as StoredOrder["status"] }) : o)));
    res.status(found ? 200 : 404).json({ ok: found });
  });
  app.post("/api/plotflight/mails/check", requireAdmin, async (_req, res) => { res.json(await mailEvents()); });
  // Stripe payment links per package (Jarne makes them once in Stripe; they are public URLs, no secret).
  app.get("/api/plotflight/settings", requireAdmin, async (_req, res) => { res.json({ ...(await plotSettings()), house: { live: HOUSE.live, price: HOUSE.price } }); });
  app.post("/api/plotflight/settings", requireAdmin, express.json(), async (req, res) => {
    const links = ((req.body ?? {}) as { payLinks?: Record<string, string> }).payLinks ?? {};
    const clean = Object.fromEntries(Object.entries(links).filter(([k, v]) => (PAY_LINK_KEYS as readonly string[]).includes(k) && /^https:\/\/buy\.stripe\.com\//.test(String(v))));
    await updateSetting<PlotSettings>(SETTINGS_KEY, (cur) => ({ ...(cur ?? { payLinks: {} }), payLinks: { ...(cur?.payLinks ?? {}), ...clean } }));
    res.json(await plotSettings());
  });
  // After Claude's check: "we can make it", with the package's payment link tied to this order.
  app.post("/api/plotflight/orders/:id/confirm", requireAdmin, express.json(), async (req, res) => {
    const o = (await plotflightOrders()).find((x) => x.id === req.params.id);
    if (!o) { res.status(404).json({ error: "onbekende bestelling" }); return; }
    if (o.package === HOUSE_PACKAGE && missingOf(o).length) { res.status(409).json({ error: `nog geen betaallink: ${missingOf(o).map((m) => (m === "rooms" ? "de foto's van de kamers" : "de foto's van de buitenkant")).join(" en ")} ontbreken nog` }); return; }
    const url = payLinkFor((await plotSettings()).payLinks, o);
    if (!url) { res.status(409).json({ error: o.package === HOUSE_PACKAGE ? "geen Stripe-betaallink voor de woningfilm (home_inside): plak hem op de PlotFlight-pagina bij Betaallinks; er gaat nooit een goedkopere link uit" : `geen Stripe-betaallink voor ${o.package}${o.kit ? " met kit" : ""} (POST /api/plotflight/settings)` }); return; }
    const r = await sendCustomerMail(o.email, confirmEmail(o, url, priceOf(o), String(((req.body ?? {}) as { note?: string }).note ?? "").slice(0, 1000)));
    await noteMail(o.id, "confirm", r);
    if (r.sent && o.status !== "test") await updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => (cur ?? []).map((x) => (x.id === o.id ? { ...x, status: "checked" } : x)));
    res.status(r.sent ? 200 : 503).json({ ...r, payUrl: url });
  });
  // The result to the customer's email: download links for the videos and the fact sheet.
  app.post("/api/plotflight/orders/:id/deliver", requireAdmin, express.json(), async (req, res) => {
    const b = (req.body ?? {}) as { files?: DeliveredFile[]; note?: string; mlsUrl?: string };
    const files = (b.files ?? []).filter((x) => x && /^https:\/\//.test(String(x.url)) && String(x.label ?? "").trim()).map((x) => ({ label: String(x.label).slice(0, 80), url: String(x.url) }));
    if (!files.length) { res.status(400).json({ error: "files: [{label, url}] (https)" }); return; }
    const o = (await plotflightOrders()).find((x) => x.id === req.params.id);
    if (!o) { res.status(404).json({ error: "onbekende bestelling" }); return; }
    // The house film is sold with a version without our name (many MLS databases take no branded media): never delivered without it.
    if (o.package === HOUSE_PACKAGE) {
      if (!/^https:\/\//.test(String(b.mlsUrl ?? ""))) { res.status(400).json({ error: "mlsUrl ontbreekt: bij de woningfilm hoort ook de link naar de film zonder onze naam (voor de MLS)" }); return; }
      files.push({ label: o.lang === "nl" ? "Film zonder onze naam erin" : "Film without our name, for the MLS", url: String(b.mlsUrl) });
    }
    const dead = await deadLinks(files);
    if (dead.length) { res.status(409).json({ sent: false, error: `niet verstuurd, deze links werken niet: ${dead.join(", ")}` }); return; }
    const r = await sendCustomerMail(o.email, deliveryEmail(o, files, String(b.note ?? "").slice(0, 1000)));
    await noteMail(o.id, "deliver", r);
    if (r.sent) await updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => (cur ?? []).map((x) => (x.id === o.id ? { ...x, status: o.status === "test" ? "test" : "delivered", deliveredAt: new Date().toISOString(), files } : x)));
    res.status(r.sent ? 200 : 503).json(r);
  });

  // Preview on the Brain's own host before plotflight.com points here.
  app.get(/^\/plotflight(\/.*)?$/, (req, res, next) => sendSite(req.path.replace(/^\/plotflight/, "") || "/", res, next, true));

  app.post("/api/plotflight/orders", express.json({ limit: "20kb" }), async (req, res) => {
    const check = validateOrder(req.body, opts.houseLive), nl = isDutchForm(req.body);
    if (!check.ok) { if (check.spam) { res.json({ ok: true }); return; } res.status(400).json({ ok: false, error: check.error }); return; }
    if (!allow(clientIp(req))) { res.status(429).json({ ok: false, error: nl ? "Er komen te veel aanvragen vanaf dit adres. Mail ons op hello@plotflight.com." : "Too many orders from here; please email hello@plotflight.com." }); return; }
    if (check.order.package === "preview") {
      const day = new Date().toISOString().slice(0, 10);
      const today = (await plotflightOrders()).filter((x) => x.package === "preview" && x.at.slice(0, 10) === day && !/@example\.com$/i.test(x.email)).length;
      if (today >= PREVIEWS_PER_DAY) { res.status(429).json({ ok: false, error: nl ? "De gratis filmpjes van vandaag zijn op. Probeer het morgen opnieuw, of bestel de video: u betaalt pas nadat we bevestigd hebben dat we hem kunnen maken." : "Today's free previews are taken. Please try again tomorrow, or order the video: you only pay once we confirm we can make it." }); return; }
    }
    const order: StoredOrder = { ...check.order, id: `pf_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), status: /@plotflight\.com$/i.test(check.order.email) ? "test" : "new" };
    // The secret to add photos to this one order; null when the server cannot keep photos now (then the page asks for a link).
    const house = order.package === HOUSE_PACKAGE, key = photosKey();
    if (house) order.house = newHouse();
    const extra = house ? { upload: key ? uploadToken(order, key) : null } : {};
    let firstHeld = false;
    await updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => {
      const list = cur ?? [];
      if (order.status !== "test" && tooManyMails(list, order.email)) {
        order.mailHeld = true;
        firstHeld = !list.some((o) => o.mailHeld && Date.now() - Date.parse(o.at) < 86_400_000);
      }
      return trimOrders([...list, order]);
    });
    // Our own end-to-end checks use an example.com address (reserved, never a customer): stored, but no message to
    // Jarne and no mail.
    if (/@example\.com$/i.test(order.email)) { res.json({ ok: true, id: order.id, test: true, ...extra }); return; }
    if (order.mailHeld) {
      await agentLogger("marketing").warn(`PlotFlight: ${order.id} bewaard zonder automatische mail (te veel aanvragen in 24 uur); Claude kijkt hem na`);
      if (firstHeld) await urgent("PlotFlight: ongewoon veel aanvragen in 24 uur. Nieuwe worden bewaard, maar krijgen geen automatische mail en geen bericht meer; Claude kijkt ze na op de PlotFlight-pagina.", { kind: "plotflight-order" }).catch(() => undefined);
      res.json({ ok: true, id: order.id, ...extra });
      return;
    }
    // An order from our own mailbox is our test of the real mails: it really sends, but is no order and no message.
    if (order.status !== "test") {
      await agentLogger("marketing").info(`PlotFlight: nieuwe bestelling ${order.id} (${order.package}, ${order.country})`);
      // A new order is money on its way: one short message to Jarne (no personal details beyond the place and package).
      await urgent(`PlotFlight: ${order.package === "preview" ? "gratis voorproefje gevraagd" : "nieuwe bestelling"} (${order.package}${order.kit ? " + kit" : ""}, ${order.country}${order.county ? `, ${order.county}` : ""}). Claude controleert het perceel${house ? " en de foto's" : ""} en mailt de klant${nl ? " in het Nederlands" : ""}.`, { kind: "plotflight-order" }).catch(() => undefined);
    }
    // A house film is confirmed once the photos are in, so the mail can say what we have (plotflightPhotoRoutes.ts).
    if (house) { res.json({ ok: true, id: order.id, ...extra }); return; }
    const mail = await sendCustomerMail(order.email, orderReceivedEmail(order)).catch((e: Error) => ({ sent: false, reason: e.message }));
    await noteMail(order.id, "received", mail);
    if (!mail.sent) await agentLogger("marketing").warn(`PlotFlight: bevestiging ${order.id} niet gemaild (${mail.reason}); Claude mailt de klant`);
    res.json({ ok: true, id: order.id, ...extra });
  });
}

/** For the dashboard and Claude's work blocks. */
export async function plotflightOrders(): Promise<StoredOrder[]> {
  return (await getSetting<StoredOrder[]>(ORDERS_KEY)) ?? [];
}
